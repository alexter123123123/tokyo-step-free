// The elevator on the welcome. Its doors part once, onto the reason for this site: a way through a station, the elevator that closes on it, the day in another order, and the way that works.
// First the real month on the real network, then the drawing. It plays once, in under ten seconds, and stays on its last picture. The two triangles ride on to photographs of Tokyo.
// The pictures come from tools/build_hero.py.
import { EXTRA } from "./langs.js"; import { learn } from "./learn.js";
const PLACES = [["story", "When an elevator closes", "エレベーターが止まる日"], ["tokyo-city-view", "Tokyo City View deck", "東京シティビュー"], ["hamarikyu-gardens", "Hamarikyu Gardens", "浜離宮恩賜庭園"], ["zojoji", "Zojoji Temple", "増上寺"], ["shinobazu-pond-ueno-park", "Shinobazu Pond in Ueno Park", "上野恩賜公園 不忍池"]];
const at = new URL(`${document.documentElement.dataset.a ?? "/"}img/hero/`, location.origin).href, wide = matchMedia("(min-width: 1000px)"), root = document.documentElement, wait = (ms) => new Promise((k) => setTimeout(k, ms));
const done = new WeakSet(); let n = 0, seen = false, told = false;  // told: the story has been played

const SAY = { en: { net: "elevator closures planned", street: "Street", platform: "Platform", shut: "Closed", open: "Open", day: "Your day", good: "Your new day works", a: "Tokyo Tower", b: "Shinjuku Gyoen", alt: "Drawing: the way from the street to the platform breaks at a closed elevator, so the day changes its order: Shinjuku Gyoen garden first, then Tokyo Tower. Now the elevator is open when you get there, and you reach the train." },
  ja: { net: "件のエレベーター停止予定", street: "地上", platform: "ホーム", shut: "停止中", open: "運転中", day: "一日の予定", good: "この順番なら行けます", a: "東京タワー", b: "新宿御苑", alt: "図：地上からホームへの経路が、止まっているエレベーターで途切れるため、一日の順番が変わります。先に新宿御苑、次に東京タワーへ行きます。着いたときにはエレベーターが動いていて、電車に乗れます。" } };
const cab = (x, y, c) => `<g class="${c}" transform="translate(${x} ${y})"><path class="t" d="M-13-13h26v26h-26z"/><path class="m" d="M-5.500-6.500l4.500 7h-9zM5.500 6.500l4.500-7h-9z"/></g>`;
/** The reason, drawn: 1 the way runs from the street to the platform, 2 the second elevator closes and the way breaks there, 3 the two places change order, 4 in the new order that elevator is open and the way reaches the train. It ends there, on what works. */
function story() {
  const w = SAY[root.lang] ?? EXTRA[root.lang]?.hero ?? SAY.en, e = document.createElement("div"); e.className = "story"; e.setAttribute("role", "img"); e.setAttribute("aria-label", w.alt);
  e.innerHTML = `<svg viewBox="0 0 250 176" aria-hidden="true"><path class="earth" d="M0 42h250v134H0z"/><path class="town" d="M134 42V20h18v22zM156 42V8h16v34zM176 42V26h20v16zM200 42V14h16v28zM220 42V24h22v18z"/><path class="room" d="M40 78h170v26H40zM96 138h136v26H96z"/><path class="shaft" d="M46 42h28v62H46zM176 104h28v60h-28z"/><path class="cars" d="M100 164h44M150 164h44"/>
<path class="way w1" pathLength="1" d="M12 34H60V97H176"/><path class="way gone" d="M190 118V156H146"/><path class="way w2" pathLength="1" d="M176 97H190V156H146"/><path class="metro" d="M98 141h40q9 0 9 9v12H98z"/><path class="panes" d="M103 146h8v7h-8zM116 146h8v7h-8zM129 146h8v7h-8z"/>${cab(60, 27, "cab")}<g transform="translate(190 97)"><g class="two">${cab(0, 0, "cab")}</g></g><g transform="translate(190 97)"><g class="x"><path class="t" d="M-17-17h34v34h-34z"/><path class="c" d="M-8-8l16 16M8-8L-8 8"/></g></g><circle class="me" r="7"/>
<text x="82" y="37" class="st">${w.street}</text><text x="100" y="133" class="pf">${w.platform}</text><text x="190" y="72" text-anchor="middle" class="no">${w.shut}</text><text x="190" y="72" text-anchor="middle" class="yes">${w.open}</text></svg><div class="order"><b><span class="was">${w.day}</span><span class="good">${w.good}</span></b><ol><li><i>1</i></li><li><i>2</i></li></ol><p class="a">${w.a}</p><p class="b">${w.b}</p></div>`;
  return e;
}
/** Before the drawing, once: the real thing. Every Toei subway station, and the month in three seconds: a light turns red on the day an elevator there is planned to close, and the count runs. The dates are Toei's (tools/build_hero_net.mjs). */
async function month() {
  const { NET } = await import("./heronet.js"), w = SAY[root.lang] ?? EXTRA[root.lang]?.hero ?? SAY.en, e = document.createElement("div"), name = new Intl.DateTimeFormat(root.lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(NET.month)); e.className = "netw"; e.setAttribute("role", "img"); e.setAttribute("aria-label", `${name}: ${NET.total} ${w.net}`);
  e.innerHTML = `<svg viewBox="${NET.box}" aria-hidden="true">${NET.paths.map(([c, d]) => `<path d="${d}" stroke="${c}"/>`).join("")}${NET.at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join("")}</svg><p aria-hidden="true"><span>${name}</span><b>0</b><em>${w.net}</em></p>`;
  const dots = [...e.querySelectorAll("circle")], num = e.querySelector("b"); let sum = 0;
  return { e, async play(alive) { await wait(450); for (const [n, l] of NET.days) { if (!alive()) return; sum += n; num.textContent = sum; for (const i of l) { dots[i].classList.add("hit"); dots[i].animate([{ transform: "scale(2.4)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" }); } await wait(170); } await wait(1100); } };
}
async function picture(i) {
  if (!i) return story();
  const p = document.createElement("picture"), name = `${at}${PLACES[i][0]}-${wide.matches ? "wide" : "phone"}`; p.innerHTML = `<source type="image/avif" srcset="${name}.avif"><img src="${name}.webp" alt="" decoding="async">`; await p.lastChild.decode(); return p;
}
export async function mount(lift) {
  if (!lift || done.has(lift) || !lift.offsetHeight) return; done.add(lift); const view = lift.querySelector(".view"), name = lift.querySelector(".ride span"); let busy = false;
  const words = () => { if (!n && view.firstChild && view.dataset.l !== root.lang) { view.classList.add("still"); view.replaceChildren(story()); } view.dataset.l = root.lang; name.textContent = EXTRA[root.lang]?.hero?.places[n] ?? PLACES[n][root.lang === "ja" ? 2 : 1]; }, put = (p) => { view.classList.toggle("still", !n && told); view.dataset.l = root.lang; view.replaceChildren(p); words(); if (!n) told = true; };
  await learn(root.lang).catch(() => {}); new MutationObserver(() => learn(root.lang).then(words, words)).observe(root, { attributes: true, attributeFilter: ["lang"] });
  lift.classList.remove("open", "shutting"); lift.classList.add("ready"); const first = !seen && !told && !n && !matchMedia("(prefers-reduced-motion: reduce)").matches ? await month().catch(() => null) : null;
  if (first) { view.classList.remove("still"); view.dataset.l = root.lang; view.replaceChildren(first.e); words(); first.play(() => first.e.isConnected).then(() => { if (!first.e.isConnected) return; const s = story(); s.classList.add("in"); told = false; put(s); }); } else put(await picture(n));
  if (seen) { lift.classList.add("now", "open"); requestAnimationFrame(() => requestAnimationFrame(() => lift.classList.remove("now"))); } else { await wait(250); lift.classList.add("open"); seen = true; }  // back from the questions the doors are already open
  lift.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ride]"); if (!b || busy) return; busy = true; const to = (n + +b.dataset.ride + PLACES.length) % PLACES.length, next = picture(to).catch(() => null);
    lift.classList.add("shutting"); lift.classList.remove("open"); await wait(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 520); const p = await next; if (p) { n = to; put(p); }
    lift.offsetWidth; lift.classList.remove("shutting"); lift.classList.add("open"); b.focus({ preventScroll: true }); busy = false;
  });
}
