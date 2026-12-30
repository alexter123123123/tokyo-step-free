// The first screen, by itself. The planner, the map and their data (app.js) wait until somebody touches the page, so the welcome is there at once on a slow phone.
// It also changes the language in place: the other language's page is fetched quietly, and its words are put into this one. Nothing reloads, no answer is lost.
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
let page = null;
function other() {
  page ??= fetch(root.lang === "ja" ? "/" : "/ja/").then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { page = null; throw e; });
  return page;
}
async function swap(e) {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  try { localStorage.setItem("lang", root.lang === "ja" ? "en" : "ja"); } catch { /* not kept */ }
  e.preventDefault(); const href = e.currentTarget.href; let n;
  try { n = new DOMParser().parseFromString(await other(), "text/html"); if (!n.querySelector("#setup")) throw new Error("not our page"); } catch { location.href = href + location.hash; return; }
  const by = (a) => new Map([...n.querySelectorAll(`[${a}]`)].map((x) => [x.getAttribute(a), x])), words = by("data-t"), answers = by("data-q"), labels = by("data-l");
  root.lang = n.documentElement.lang; d.title = n.title; page = null; const ja = root.lang === "ja", at = ja ? "/ja/" : "/";
  for (const x of d.querySelectorAll("[data-t]")) {
    const y = words.get(x.dataset.t); if (!y) continue; x.textContent = y.textContent;
    if (x.matches("a")) for (const k of ["href", "lang", "hreflang"]) if (y.hasAttribute(k)) x.setAttribute(k, y.getAttribute(k));
  }
  for (const x of d.querySelectorAll("[data-q]")) x.textContent = answers.get(x.dataset.q)?.textContent ?? x.textContent;
  for (const x of d.querySelectorAll("[data-l]")) { const y = labels.get(x.dataset.l); if (y) x.setAttribute("aria-label", y.getAttribute("aria-label")); }
  $("#mt").hidden = $("#ask-mt").hidden = !ja; $(".brand").href = at;
  history.replaceState(history.state, "", at + location.search + location.hash); boot.lang?.(root.lang); other().catch(() => {});
}
for (const a of [$("#lang"), $("#ask-lang")]) { a.addEventListener("click", swap); for (const e of ["pointerenter", "focus"]) a.addEventListener(e, () => other().catch(() => {})); }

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
