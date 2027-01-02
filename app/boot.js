// The first screen, by itself. The planner, the map and their data (app.js) wait until somebody touches the page, so the welcome is there at once on a slow phone.
// It also changes the language in place: the other language's page is fetched quietly, and its words are put into this one. Nothing reloads, no answer is lost.
import { LANGS, pre } from "./langs.js"; import { picker } from "./picker.js";
const d = document, root = d.documentElement, $ = (s) => d.querySelector(s), setup = $("#setup"), linked = root.classList.contains("linked");
const files = (root.dataset.files ?? "").split(" ").filter(Boolean);
let app = null, taken = false;

/** want: what was tapped before the planner was there: "plan", "example" or "close". app.js reads it, calls take(), and sets lang to be told about a new language. */
const boot = window.boot = { want: null, take() { taken = true; }, load, lang: null };
/** If a new version was published while this page was open, its old files are gone: start again with the new one, once. */
function load() {
  app ??= import("./app.js").catch((e) => {
    let again = "1"; try { again = sessionStorage.getItem("again"); sessionStorage.setItem("again", "1"); } catch { /* no storage: don't risk a loop */ }
    if (!again && navigator.onLine) location.reload(); throw e;
  });
  return app;
}

// ---------- the language ----------
const pages = {}, menus = [...d.querySelectorAll(".lng select")];
const other = (l) => (pages[l] ??= fetch(`${pre(l)}/`).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { delete pages[l]; throw e; }));
async function swap(l) {
  try { localStorage.setItem("lang", l); } catch { /* not kept */ }
  let n; try { n = new DOMParser().parseFromString(await other(l), "text/html"); if (!n.querySelector("#setup")) throw new Error("not our page"); } catch { location.href = `${pre(l)}/${location.hash}`; return; }
  const by = (a) => new Map([...n.querySelectorAll(`[${a}]`)].map((x) => [x.getAttribute(a), x])), words = by("data-t"), answers = by("data-q"), labels = by("data-l");
  root.lang = n.documentElement.lang; root.dir = n.documentElement.dir; d.title = n.title; const at = `${pre(l)}/`;
  for (const x of d.querySelectorAll("[data-t]")) {
    const y = words.get(x.dataset.t); if (!y) continue; x.textContent = y.textContent;
    if (x.matches("a") && y.hasAttribute("href")) x.setAttribute("href", y.getAttribute("href"));
  }
  for (const x of d.querySelectorAll("[data-q]")) x.textContent = answers.get(x.dataset.q)?.textContent ?? x.textContent;
  for (const x of d.querySelectorAll("[data-l]")) { const y = labels.get(x.dataset.l); if (y) x.setAttribute("aria-label", y.getAttribute("aria-label")); }
  $("#mt").hidden = $("#ask-mt").hidden = l === "en" || l === "ja"; $("#mt-foot").hidden = l !== "ja"; $(".brand").href = at; shown();
  history.replaceState(history.state, "", at + location.search + location.hash); await boot.lang?.(l);
}
/** Both menus show the language of the page. A browser may put back an old choice when someone returns to the page. */
const shown = () => { for (const m of menus) { m.value = root.lang; m.parentNode.querySelector("span").textContent = LANGS[root.lang].name; m.parentNode.querySelector(".fl").dataset.f = root.lang; } };
/** Opening the menu already fetches the pages a reader is likely to pick: English, Japanese and the browser's own languages. */
const likely = () => { for (const l of ["en", "ja", ...(navigator.languages ?? []).map((x) => Object.keys(LANGS).find((k) => k.toLowerCase() === x.toLowerCase().split("-")[0]))]) if (l && l !== root.lang) other(l).catch(() => {}); };
for (const b of menus.map((m) => picker(m.parentNode))) for (const e of ["pointerenter", "pointerdown", "focus"]) b.addEventListener(e, likely, { once: true, passive: true });
for (const m of menus) m.addEventListener("change", () => swap(m.value).catch(() => { location.href = `${pre(m.value)}/${location.hash}`; })); shown(); addEventListener("pageshow", shown);

// ---------- the elevator doors on the welcome: after everything that can be read or tapped ----------
let hero = null; const picture = () => { if (setup.open && setup.dataset.step === "0") (hero ??= import("./hero.js")).then((m) => m.mount(setup.querySelector(".lift"))).catch(() => {}); };
const soon = () => requestAnimationFrame(() => setTimeout(picture)); if (d.readyState === "complete") soon(); else addEventListener("load", soon);
new MutationObserver(picture).observe(setup, { attributes: true, attributeFilter: ["open", "data-step"] });

// ---------- the welcome, until app.js takes over ----------
setup.removeAttribute("open");
if (linked) load();
else {
  setup.showModal(); $("#ask-h").focus({ preventScroll: true });
  const ask = (w) => { if (taken) return; boot.want = w; $(w === "example" ? "#ask-ex" : "#ask-next")?.setAttribute("aria-busy", "true"); load(); };
  $("#setup form").addEventListener("submit", (e) => { e.preventDefault(); ask("plan"); });
  setup.addEventListener("click", (e) => { if (taken) return; if (e.target.closest("#ask-ex")) ask("example"); else if (e.target.closest("#ask-x")) setup.close(); });
  setup.addEventListener("close", () => ask("close"));
  if (history.state?.a) { boot.want = "resume"; load(); }  // a reload in the middle of the questions
  for (const e of ["pointerdown", "pointermove", "keydown", "touchstart"]) addEventListener(e, load, { once: true, passive: true, capture: true });
}

/** Fetched in a quiet moment and not run: the first tap then finds the planner on the device. Not for people who asked their browser to save data. */
function quiet() {
  if (navigator.connection?.saveData) return; other().catch(() => {}); if (linked) return;
  for (const f of files) d.head.append(Object.assign(d.createElement("link"), f.endsWith(".js") ? { rel: "prefetch", href: f } : { rel: "prefetch", as: "fetch", crossOrigin: "anonymous", href: f }));
}
const rest = () => ("requestIdleCallback" in window ? requestIdleCallback(quiet, { timeout: 3000 }) : setTimeout(quiet, 800));
if (d.readyState === "complete") rest(); else addEventListener("load", rest);
