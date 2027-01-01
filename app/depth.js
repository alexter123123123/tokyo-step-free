// The day as a strip you can read like a picture book: cards on the street, an elevator car down, a train through the tunnel, an elevator car up.
// It is also the clock: tap it, swipe it, or use the range input.
//
//   const d = mount(el, { shapes, lang, name(place), onScrub(minute), onStation(slug), onStop(placeId) })     shapes = data/shapes.json; load depth.css too
//   d.show(plan, { date, closed })
//       plan    a day from planDay()
//       closed  the date's closed elevators: { <slug>: closedLifts(data, slug, date) } or a list of { station, from: "10:00", to: "16:00" }
//   d.at(minute) moves you along and doesn't call onScrub. d.destroy() cleans up.
//
// What the drawing claims: the order and the times. Widths and the depth of the tunnel are the same everywhere, and one shaft stands for all the elevators on the way
// through a station (the directions count them). When the day is wider than the screen the strip slides, so that you stay in view.
import { EXTRA, glue } from "./langs.js";
import { T } from "./words.js";
import { clock, mins } from "./planner.js";

const WORDS = {  // short words for the drawing; whole sentences come from words.js
  en: { closed: "No elevator", lunch: "Lunch", start_at: "Start", back: "Back", lift: "Elevator", ride: (m) => `Train, ${m} min`, till: (a, b) => `${a} to ${b}`, start: ({ t, s }) => `${t}, before you leave from ${s}`, eat: ({ t, p }) => `${t}, lunch near ${p}`, past: ({ s }) => `, past ${s}, where the elevators are closed`,
    stop: ({ i, a, b, p }) => `${i}. ${p}, ${a} to ${b}`, shut: ({ s, a, b }) => `${s} Station, elevators closed ${a} to ${b}. Your train rides past.`, group: "Your day, above and below the ground" },
  ja: { closed: "EV停止", lunch: "昼食", start_at: "出発", back: "到着", lift: "エレベーター", ride: (m) => `電車 ${m}分`, till: (a, b) => `${a}～${b}`, start: ({ t, s }) => `${t}、${s}駅を出発する前`, eat: ({ t, p }) => `${t}、${p}の近くで昼食`, past: ({ s }) => `、エレベーターが停止中の${s}駅を通過`,
    stop: ({ i, a, b, p }) => `${i}. ${p}、${a}～${b}`, shut: ({ s, a, b }) => `${s}駅、エレベーター停止 ${a}～${b}。電車で通過します。`, group: "地上と地下で見る1日の予定" },
};
const WIDE = 640;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), r1 = (n) => Math.round(n * 10) / 10;
const num = (st) => +st.code.slice(2), stationsOf = (shapes) => shapes.stations ?? shapes;

// ---------- the model: no DOM, tested on its own ----------
/** No file has the inside of a far station (Asakusa), nor of the other line's platforms at the hub: only their floors, from Toei's list. */
export function withFar(x, far) { for (const [k, f] of Object.entries(far ?? {})) { x.stations[k] ??= { far: true, code: f.code, en: f.en, ja: f.ja, floors: {}, exits: {}, platforms: { 1: { l: -4 }, 2: { l: -4 } } }; x.stations[f.hub].side = { A1: -1, A2: -1 }; } return x; }
/** Stations of ours that a direct train passes between two others: E-28 joins both E-27 and E-01. */
export function between(S, a, b) {
  if (S[a].far || S[b].far) return []; let from = num(S[a]), to = num(S[b]); const by = new Map(Object.entries(S).filter(([, v]) => !v.far).map(([k, v]) => [num(v), k])), path = [];
  if (from === 28 && to < 14) { path.push(28); from = 1; } const tail = to === 28 && from < 14; if (tail) to = 1;
  for (let i = from; from <= to ? i <= to : i >= to; i += from <= to ? 1 : -1) path.push(i); if (tail) path.push(28);
  return path.slice(1, -1).map((n, i) => ({ slug: by.get(n), k: (i + 1) / (path.length - 1) })).filter((x) => x.slug);
}
/** The floor of a platform. Roppongi has one platform above the other, so the next station decides which one. */
export function platformFloor(S, slug, platform, toward) {
  if (S[slug].side?.[platform] != null) return S[slug].side[platform]; const P = S[slug].platforms, l = P[platform] ?? Object.values(P).find((p) => toward && p.next?.en === S[toward]?.en) ?? Object.values(P)[0];
  return l?.l ?? null;
}
/** "closed" in either form -> Map(slug -> {from, to, a, b}). Closures off the station's official step-free route don't count. */
export function closures(closed, S) {
  const out = new Map(), list = !closed ? [] : closed instanceof Map ? [...closed].flatMap(([s, l]) => [l].flat().map((c) => ({ ...c, station: s }))) : Array.isArray(closed) ? closed : Object.entries(closed).flatMap(([s, l]) => [l].flat().map((c) => ({ ...c, station: s })));
  for (const c of list) {
    const s = c.station ?? c.slug ?? Object.keys(S).find((k) => S[k].code === c.code); if (!S[s] || c.route === false || !c.from || !c.to) continue;
    const x = { from: c.from, to: c.to, a: mins(c.from), b: mins(c.to) }, o = out.get(s); if (o) { if (x.a < o.a) Object.assign(o, { a: x.a, from: x.from }); if (x.b > o.b) Object.assign(o, { b: x.b, to: x.to }); } else out.set(s, x);
  }
  return out;
}
/** The plan as points in time: [{t, lv, k, ...}]. `k` says what happened on the way to the point; lv is the floor, 0 = the street. */
export function moments(plan, shapes, shut = new Map()) {
  const S = stationsOf(shapes), M = [], put = (t, lv, k, x = {}) => M.push({ t: Math.max(t, M.at(-1)?.t ?? t), lv, k, ...x });
  const inside = (slug, way, t0, x) => {
    const L = way.steps, len = (s) => (s.k === "walk" ? Math.max(.3, s.m / 45) : s.k === "lift" ? 2 : .3), sum = L.reduce((a, s) => a + len(s), 0) || 1, lifts = L.filter((s) => s.k === "lift").length;
    let t = t0, n = 0, lv = L.find((s) => s.k === "lift")?.from ?? 0; if (M.at(-1).lv === 0 && lv < 0 && x.dir === "in") put(t, lv, "gap", { slug, ...x });  // the way from the street to a passage isn't in the data
    for (const s of L) { t += (len(s) / sum) * way.min; if (s.k === "lift") { n++; lv = s.to; } put(t, lv, s.k === "lift" ? "lift" : "hall", { slug, ...x, mid: s.k !== "lift" && n > 0 && n < lifts, m: s.m ?? 0 }); }
    if (x.dir === "out" && lv < 0) put(t, 0, "gap", { slug, ...x });
  };
  const ride = (l, i) => {
    inside(l.from, l.in.way, l.leave, { i, dir: "in" }); const x = { i, to: l.to };
    const parts = l.change ? [[l.dep, l.change.arr, l.from, l.change.at, l.platform, l.change.from], [l.change.dep, l.arr, l.change.at, l.to, l.change.to, l.outPlatform]] : [[l.dep, l.arr, l.from, l.to, l.platform, l.outPlatform]];
    for (const [d, a, A, B, pa, pb] of parts) {
      put(d, platformFloor(S, A, pa) ?? M.at(-1).lv, "platform", { slug: A, ...x });
      const mid = between(S, A, B), route = [...mid.map((m) => m.slug), B];
      // a station that the train only passes bends the line when its elevators are closed; otherwise the tunnel simply joins two platforms
      mid.forEach((m, j) => { const t = d + (a - d) * m.k, c = shut.get(m.slug); if (c && t >= c.a - 1 && t < c.b) put(t, platformFloor(S, m.slug, null, route[j + 1]) ?? M.at(-1).lv, "pass", { slug: m.slug, ...x, shut: true }); });
      put(a, platformFloor(S, B, pb) ?? M.at(-1).lv, "arrive", { slug: B, ...x });
    }
    inside(l.to, l.out.way, l.arr, { i, dir: "out" });
  };
  const n = plan.stops.length, travel = (s) => (s.leg?.mode === "walk" ? s.leg.leave : s.leg ? s.leg.leave : null);
  put(mins(plan.start), 0, "home", { slug: plan.home });
  const first = plan.stops[0], go = first && (travel(first) ?? first.a - (first.walk ?? 0)); if (first && go > mins(plan.start)) put(go, 0, "hotel", { slug: plan.home });
  plan.stops.forEach((s, i) => {
    const early = s.lunch !== undefined && s.lunch < s.a, eat = plan.lunch?.min ?? 60;
    if (s.leg && s.leg.mode !== "walk") ride(s.leg, i);
    const here = early ? s.lunch : s.leg?.mode === "walk" ? s.leg.end : s.leg ? Math.min(s.a, s.leg.end + s.walk) : Math.min(s.a, M.at(-1).t + (s.walk ?? 0));
    put(here, 0, "walk", { i, between: M.at(-1).lv === 0 && !(s.leg && s.leg.mode !== "walk") });
    if (early) put(s.lunch + eat, 0, "lunch", { i }); if (s.a > M.at(-1).t) put(s.a, 0, "free", { i });
    put(s.b, 0, "visit", { i });
    if (s.lunch !== undefined && !early) { if (s.lunch > s.b) put(s.lunch, 0, "free", { i }); put(s.lunch + eat, 0, "lunch", { i }); }
    if (s.leaveAt > M.at(-1).t) put(s.leaveAt, 0, "free", { i });
    const next = i < n - 1 ? plan.stops[i + 1].leg : plan.back; if (next && next.mode !== "walk") put(next.leave, 0, "walk", { i, back: true });
  });
  if (plan.back?.mode === "walk") put(plan.back.end, 0, "walk", { home: true, between: true }); else if (plan.back) ride(plan.back, n);
  put(plan.end, 0, plan.back || !n ? "end" : "walk", { slug: plan.home, home: true, between: !plan.back }); return M;
}
/** What each part of the day needs to be readable, on a phone and on a wide window. */
const SIZE = { small: { home: 104, walk: 34, visit: 138, lunch: 68, free: 14, lift: 40, ride: 118, shut: 214 }, big: { home: 124, walk: 46, visit: 168, lunch: 84, free: 20, lift: 48, ride: 150, shut: 230 } };
/** The day as parts from left to right: [{ k, a, b, x, w, i, ... }], k = home | walk | visit | lunch | free | down | ride | up | end. The strip is as wide as it needs, and at least W. */
export function layout(M, W, names = () => 0) {
  const L = [];
  M.forEach((m, j) => {
    const p = M[j - 1], z = L.at(-1); if (!p) return;
    const k = m.k === "hotel" || m.k === "home" ? "home" : m.k === "pass" || m.k === "arrive" ? "ride" : m.k === "platform" ? (z?.k === "ride" && z.i === m.i ? "ride" : "down") : ["lift", "hall", "gap"].includes(m.k) ? (m.dir === "in" ? "down" : "up") : m.k;
    if (k === "end") return; if (z && z.k === k && z.i === m.i) z.b = m.t; else L.push({ k, a: p.t, b: m.t, i: m.i, shut: [], slug: m.slug });
    const n = L.at(-1); if (k === "ride") { n.slug = m.slug; if (m.shut) n.shut.push({ slug: m.slug, t: m.t }); }
  });
  const l = L.filter((q) => q.k === "visit" || q.b > q.a); if (l[0]?.k !== "home") l.unshift({ k: "home", a: M[0].t, b: M[0].t, shut: [] }); l.push({ k: "end", a: M.at(-1).t, b: M.at(-1).t, shut: [] });
  const F = SIZE[W >= WIDE ? "big" : "small"]; for (const q of l) q.w = q.k === "end" || q.k === "home" ? Math.max(F.home, names(q)) : q.k === "visit" ? Math.max(F.visit, names(q)) : (F[q.k] ?? F.lift) + q.shut.length * F.shut;
  const need = l.reduce((s, q) => s + q.w, 0), grow = l.filter((q) => q.k === "ride" || q.k === "visit"), more = grow.length ? Math.max(0, W - need) / grow.length : 0; for (const q of grow) q.w += more;
  let x = 0; for (const q of l) { q.x = x; x += q.w; } return { L: l, width: Math.max(W, x) };
}
const span = (M, t) => { let i = 1; while (i < M.length - 1 && M[i].t <= t) i++; const a = M[i - 1], b = M[i] ?? a; return { i, a, b, k: b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1 }; };
/** Places that really changed their turn: the fewest that have to move to get from the old order to the new one. */
export function movedStops(was, now) {
  const L = now.map((id) => was.indexOf(id)), best = L.map((v, i) => [i]); let keep = [];
  L.forEach((v, i) => { if (v < 0) return; for (let j = 0; j < i; j++) if (L[j] >= 0 && L[j] < v && best[j].length + 1 > best[i].length) best[i] = [...best[j], i]; const same = (r) => r.filter((k) => L[k] === k).length; if (best[i].length > keep.length || (best[i].length === keep.length && same(best[i]) > same(keep))) keep = best[i]; });  // on a tie, the stop that kept its number stays
  return new Set(now.filter((id, i) => L[i] >= 0 && !keep.includes(i)));
}
/** What is happening at a minute, in words. */
export function say(plan, M, t, S, lang) {
  const { b } = span(M, t), w = WORDS[lang] ?? EXTRA[lang].depth, c = T[lang].clock_say, tt = clock(t), sn = (s) => (lang === "ja" ? S[s]?.ja : S[s]?.en) ?? s, pn = (p) => (lang === "ja" ? p.ja : p.name), s = plan.stops[b.i];
  if (t <= M[0].t || b.k === "hotel") return w.start({ t: tt, s: sn(plan.home) });
  if (t >= M.at(-1).t || b.home) return c.back({ t: tt, s: sn(plan.home) });
  switch (b.k) {
    case "visit": return c.place({ t: tt, p: pn(s.place) }); case "lunch": return w.eat({ t: tt, p: pn(s.place) }); case "free": return c.wait({ t: tt, s: sn((s.depart ?? s.station).id) });
    case "walk": return b.back ? c.street({ t: tt, p: lang === "en" ? `${sn((s.depart ?? s.station).id)} Station` : glue(lang).station(sn((s.depart ?? s.station).id)) }) : c.street({ t: tt, p: pn(s.place) });
    case "pass": case "arrive": return c.train({ t: tt, s: sn(b.to) }) + (b.shut ? w.past({ s: sn(b.slug) }) : ""); default: return c.inside({ t: tt, s: sn(b.slug) });
  }
}

// ---------- the drawing ----------
const CAR = 26, GAP = 2;
/** A train of n cars, seen from the side; its colour stripe is the line's. */
const train = (n) => { let s = ""; for (let j = 0; j < n; j++) { const x = j * (CAR + GAP), end = j === n - 1; s += `<path class="car" d="M${x} 20V${j ? 2 : 6}q0-${j ? 2 : 6} ${j ? 2 : 6}-${j ? 2 : 6}H${x + CAR - (end ? 9 : 2)}q${end ? 7 : 2} 0 ${end ? 9 : 2} ${end ? 9 : 2}V20z"/><path class="glass" d="M${x + 4} 5h7v6h-7zM${x + 14} 5h${end ? 5 : 7}${end ? "l3 6h-8" : "v6h-7"}z"/><path class="stripe" d="M${x} 14h${CAR}v3h${-CAR}z"/>`; } return `${s}<path class="wheels" d="M4 21.500h${n * (CAR + GAP) - 10}"/>`; };
const cars = (w) => (w >= 150 ? 3 : 2), long = (n) => n * (CAR + GAP) - GAP;

export function mount(el, { shapes, lang = "en", name, onScrub, onStation, onStop }) {
  const S = stationsOf(shapes), w = WORDS[lang] ?? EXTRA[lang].depth, sn = (s) => (lang === "ja" ? S[s].ja : S[s].en), pn = name ?? ((p) => (lang === "ja" ? p.ja : p.name)), calm = matchMedia("(prefers-reduced-motion: reduce)"), wide = (s, u = 8.8) => s.length * (lang === "ja" ? 16.5 : u) + 16;
  el.classList.add("depth"); el.setAttribute("role", "group"); el.setAttribute("aria-label", w.group);
  el.innerHTML = `<input class="d-clock" type="range" step="1" aria-label="${esc(T[lang].clock)}"><div class="d-slide" tabindex="-1"><div class="d-day"><svg class="d-cut" aria-hidden="true"></svg><div class="d-text" aria-hidden="true"></div><div class="d-keys"></div><b class="d-now" aria-hidden="true"></b></div></div>`;
  const $ = (q) => el.querySelector(q), svg = $(".d-cut"), input = $(".d-clock"), slide = $(".d-slide"), box = $(".d-day"), text = $(".d-text"), keys = $(".d-keys"), now = $(".d-now");
  let plan = null, shut = new Map(), M = [], L = [], G = {}, minute = null, by = false, was = 0;
  const part = (t) => (t <= M[0].t ? L[0] : L.find((q) => t < q.b) ?? L.at(-1)), share = (q, t) => (q.b > q.a ? Math.max(0, Math.min(1, (t - q.a) / (q.b - q.a))) : t >= q.a ? 1 : 0);
  /** Where you are: on the street, in the elevator car, or in the train. */
  const spot = (t) => { const q = part(t), k = share(q, t), mid = q.x + q.w / 2; if (q.k === "home") return [mid, G.y0]; if (q.k === "end") return [mid, G.y0]; if (q.k === "down") return [mid, G.y0 + (G.floor - G.y0) * k]; if (q.k === "up") return [mid, G.floor - (G.floor - G.y0) * k]; if (q.k === "ride") return [q.x + (q.w - long(cars(q.w))) * k + long(cars(q.w)) / 2, G.floor]; return [q.x + q.w * k, G.y0]; };
  const tAt = (x) => { const q = L.find((z) => x < z.x + z.w) ?? L.at(-1); return q.a + (q.b - q.a) * Math.max(0, Math.min(1, (x - q.x) / q.w)); };

  function draw() {
    const W = el.clientWidth, H = el.clientHeight; if (!plan || !W) return; const big = W >= WIDE, rail = big ? 30 : 26, y0 = big ? 72 : 56, tube = 32, floor = H - rail - 8;
    if (M.length < 2) { L = []; svg.innerHTML = text.innerHTML = keys.innerHTML = ""; box.style.width = "100%"; return; }
    const r = layout(M, W, (q) => (q.k === "visit" ? Math.min(big ? 250 : 200, (big ? 66 : 54) + wide(pn(plan.stops[q.i].place), big ? 8.6 : 7.6) * .56) : wide(sn(plan.home)))), F = r.width; L = r.L; G = { W, H, F, big, y0, floor, rail, max: F - W, from: L[0].w / 2, to: F - L.at(-1).w / 2 }; box.style.width = `${r1(F)}px`; svg.setAttribute("viewBox", `0 0 ${r1(F)} ${H}`);
    let art = "", moving = "", words = "", btn = ""; const say_ = (k, x, y, s, width = 0) => { words += `<span class="${k}" style="left:${r1(x)}px;top:${r1(y)}px${width ? `;width:${r1(width)}px` : ""}">${esc(s)}</span>`; }, row = y0 + (floor - tube - y0) / 2 + (big ? 0 : 3);
    // evening on the street after sunset
    if (plan.sunset && plan.sunset < M.at(-1).t) { const q = part(plan.sunset), x = q.x + q.w * share(q, plan.sunset); art += `<rect class="dusk" x="${r1(x)}" y="0" width="${r1(F - x)}" height="${y0}"/>`; }
    art += `<rect class="soil" y="${y0}" width="${r1(F)}" height="${H - y0}"/>`;
    // tunnels and shafts first, so that they open into each other
    L.forEach((q, j) => {
      const mid = q.x + q.w / 2, half = 13;
      if (q.k === "down" || q.k === "up") { const d = q.k === "down", side = L[j + (d ? 1 : -1)]?.k === "ride"; art += `<path class="dug" d="M${r1(mid - half)} ${y0}h${2 * half}V${floor}h${-2 * half}z"/>${side ? `<path class="dug" d="M${r1(mid)} ${floor - tube}h${d ? r1(q.w / 2 + 1) : -r1(q.w / 2 + 1)}v${tube}H${r1(mid)}z"/>` : ""}`;
        moving += `<g class="lift" data-j="${j}"><rect width="22" height="26"/><path d="${d ? "M5 9h12l-6 8z" : "M5 17h12l-6-8z"}"/></g>`; }
      if (q.k === "ride") { const n = cars(q.w); art += `<rect class="dug" x="${r1(q.x)}" y="${floor - tube}" width="${r1(q.w)}" height="${tube}"/>`; moving += `<g class="train" data-j="${j}">${train(n)}</g>`;
        const cut = q.shut.map((z, u) => ({ ...z, x: q.x + q.w / 2 + (u - (q.shut.length - 1) / 2) * (big ? 230 : 214) })), hi = cut[0]?.x - 16 || q.x + q.w, s = w.ride(Math.round(q.b - q.a)); if (hi - q.x >= wide(s, 7.6)) say_("d-say", (q.x + hi) / 2, row, s);
        // a station the train rides past because its elevators are closed: a shaft that is crossed out, and why
        for (const z of cut) { const o = shut.get(z.slug), h = floor - tube - y0; art += `<rect class="void" x="${r1(z.x - 13)}" y="${y0}" width="26" height="${h}"/><path class="cross" d="M${r1(z.x - 7)} ${r1(y0 + h / 2 - 7)}l14 14m0-14l-14 14"/>`;
          const u = big ? 226 : 210; btn += `<button type="button" class="d-shut" data-s="${z.slug}" style="left:${r1(z.x - u / 2)}px;width:${u}px;height:${y0 - 4}px" aria-label="${esc(w.shut({ s: sn(z.slug), a: o.from, b: o.to }))}"><b>${esc(sn(z.slug))}</b><span>${esc(`${w.closed} ${w.till(o.from, o.to)}`)}</span></button>`; } }
      if (q.k === "home" || q.k === "end") words += `<div class="d-home" style="left:${r1(q.x + 4)}px;width:${r1(q.w - 8)}px;height:${y0 - 10}px"><svg viewBox="0 0 24 24"><path d="M3 12l9-8 9 8v9h-6v-6H9v6H3z"/></svg><span>${esc(q.k === "home" ? w.start_at : w.back)}<b>${clock(q.a)}</b></span></div>`;
      if (q.k === "walk") art += `<path class="foot" d="M${r1(q.x + 5)} ${y0 - 7}H${r1(q.x + q.w - 3)}"/>`;
      if (q.k === "lunch") words += `<div class="d-eat" style="left:${r1(q.x + 2)}px;width:${r1(q.w - 4)}px;height:${big ? 40 : 34}px;top:${y0 - (big ? 42 : 36)}px">${esc(w.lunch)}</div>`;
      if (q.k === "visit") { const s = plan.stops[q.i]; btn += `<button type="button" class="d-place" data-p="${esc(s.place.id)}" style="left:${r1(q.x)}px;width:${r1(q.w)}px;height:${y0 - 8}px" aria-label="${esc(w.stop({ i: q.i + 1, p: pn(s.place), a: clock(s.a), b: clock(s.b) }))}"><i>${q.i + 1}</i><span><b>${esc(pn(s.place))}</b>${clock(s.a)}</span></button>`; }
    });
    // under each stay on the street: "Elevator" beside its shaft and the station's name, which opens the station
    const lifts = L.map((q, j) => [q, j]).filter(([q]) => q.k === "down" || q.k === "up"), edges = [[null, lifts[0]?.[0]], ...lifts.flatMap(([q], j) => (q.k === "up" ? [[q, lifts[j + 1]?.[0]]] : []))];
    for (const [u, d] of edges) {
      const lo = u ? u.x + u.w / 2 + 13 : 0, hi = d ? d.x + d.w / 2 - 13 : F, room = hi - lo, e = wide(w.lift, 7.4), ty = floor - tube / 2, label = (s, x) => { const z = Math.max(44, wide(sn(s))); btn += `<button type="button" class="d-stn" data-s="${s}" style="left:${r1(x - z / 2)}px;width:${r1(z)}px;top:${r1(ty - 22)}px" aria-label="${esc(T[lang].cut_open({ s: sn(s) }))}">${esc(sn(s))}</button>`; };
      if (room >= e * (u && d ? 2 : 1)) { if (u) say_("d-say l", lo + 8, row, w.lift); if (d) say_("d-say r", hi - 8, row, w.lift); }
      const a = u?.slug, b = d?.slug; if (a && b && a !== b) { if (room >= wide(sn(a)) + wide(sn(b))) { label(a, lo + Math.max(44, wide(sn(a))) / 2); label(b, hi - Math.max(44, wide(sn(b))) / 2); } } else if (a ?? b) { const s = a ?? b; if (room >= wide(sn(s))) label(s, (lo + hi) / 2); }
    }
    // the times that matter, on the dark band: when a train leaves and when it arrives
    const at = L.flatMap((q) => (q.k === "ride" ? [[q.x + 4, q.a], [q.x + q.w - 4, q.b]] : [])); let hours = ""; for (const [x, t] of at) hours += `<text class="hour" text-anchor="middle" x="${r1(x)}" y="${H - (big ? 9 : 7)}">${clock(t)}</text>`;
    svg.innerHTML = `${art}<path class="kerb" d="M0 ${y0}H${r1(F)}"/><rect class="rail" y="${H - rail}" width="${r1(F)}" height="${rail}"/>${hours}${L.filter((q) => q.k === "ride").map((q) => `<path class="track" d="M${r1(q.x - 14)} ${floor - 3}H${r1(q.x + q.w + 14)}"/>`).join("")}${moving}<g class="you"><circle r="9"/><circle r="4.500"/></g>`;
    text.innerHTML = words; keys.innerHTML = btn; now.style.height = `${rail}px`; mark(true);
  }
  /** You, the elevator cars, the trains and the clock at this minute. */
  function mark(jump) {
    if (!plan || M.length < 2 || !G.W) return; const t = Math.max(M[0].t, Math.min(M.at(-1).t, minute ?? M[0].t)), [x, y] = spot(t), here = part(t);
    for (const g of svg.querySelectorAll("[data-j]")) { const q = L[g.dataset.j], k = share(q, t); g.classList.toggle("on", q === here); g.setAttribute("transform", q.k === "ride" ? `translate(${r1(q.x + (q.w - long(cars(q.w))) * k)} ${G.floor - 27})` : `translate(${r1(q.x + q.w / 2 - 11)} ${r1(G.y0 + 3 + (G.floor - G.y0 - 32) * (q.k === "down" ? k : 1 - k))})`); }
    const you = svg.querySelector(".you"), street = !["down", "up", "ride"].includes(here.k); you.style.display = street ? "" : "none"; you.setAttribute("transform", `translate(${r1(x)} ${y})`);
    now.textContent = clock(t); const half = G.big ? 31 : 27, c = Math.max(half, Math.min(G.F - half, x)); now.style.transform = `translateX(${r1(c - half)}px)`;
    for (const h of svg.querySelectorAll(".hour")) h.style.visibility = Math.abs(h.getAttribute("x") - c) < half + 23 ? "hidden" : "";
    if (!by && G.max > 0) { was = Math.round((x - G.from) / (G.to - G.from) * G.max); slide.scrollTo({ left: was, behavior: jump || calm.matches || Math.abs(slide.scrollLeft - was) < 60 ? "instant" : "smooth" }); }
    input.value = Math.round(t); input.setAttribute("aria-valuetext", say(plan, M, t, S, lang));
  }
  const seek = (t) => { minute = Math.max(M[0].t, Math.min(M.at(-1).t, t)); mark(); onScrub?.(Math.round(minute)); };
  const jump = (d) => { const Z = [M[0].t, ...plan.stops.map((s) => s.a), M.at(-1).t], t = minute ?? M[0].t; seek(d > 0 ? Z.find((x) => x > t + .5) ?? Z.at(-1) : Z.findLast((x) => x < t - .5) ?? Z[0]); };
  // Sliding the strip by hand moves you through the day; a tap takes you to that moment. Sliding on its own, to keep you in view, does neither.
  const hand = () => { by = true; }, free = () => { by = false; };
  slide.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) hand(); }, { passive: true }); slide.addEventListener("touchstart", hand, { passive: true });
  slide.addEventListener("scroll", () => { if (by && G.max > 0 && plan && M.length > 1) seek(tAt(G.from + slide.scrollLeft / G.max * (G.to - G.from))); }, { passive: true });
  let pulled = false;
  slide.addEventListener("click", (e) => { free(); if (pulled) { pulled = false; e.stopPropagation(); return; } const b = e.target.closest("button"); if (b?.dataset.p) return onStop?.(b.dataset.p); if (b?.dataset.s) return onStation?.(b.dataset.s); if (!plan || M.length < 2) return; seek(tAt(e.clientX - box.getBoundingClientRect().left)); input.focus({ preventScroll: true }); });
  slide.addEventListener("pointerdown", (e) => {
    pulled = false; if (e.button || e.pointerType === "touch" || !plan || M.length < 2) return; const x0 = e.clientX, s0 = slide.scrollLeft;
    const mv = (q) => { if (!pulled && Math.abs(q.clientX - x0) < 6) return; pulled = true; if (G.max > 0) { by = true; slide.scrollLeft = s0 - (q.clientX - x0); } else seek(tAt(q.clientX - box.getBoundingClientRect().left)); }, up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
  input.addEventListener("input", () => { free(); if (plan) seek(+input.value); });
  input.addEventListener("keydown", (e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key], p = { PageUp: 1, PageDown: -1 }[e.key]; if ((!d && !p) || !plan || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); free(); p ? jump(p) : seek((minute ?? M[0].t) + (e.shiftKey ? Math.sign(d) : d)); });
  let width = 0, tall = 0; const size = new ResizeObserver(() => { if (el.clientWidth !== width || el.clientHeight !== tall) { width = el.clientWidth; tall = el.clientHeight; draw(); } }); size.observe(el);

  return {
    show(p, { date = p?.date, closed = null } = {}) {
      plan = p; shut = closures(closed, S); el.dataset.date = date ?? ""; M = p?.stops.length ? moments(p, S, shut) : [];
      const focus = keys.contains(document.activeElement) ? { ...document.activeElement.dataset } : null; input.disabled = M.length < 2; now.hidden = M.length < 2;
      if (M.length > 1) { input.min = Math.floor(M[0].t); input.max = Math.ceil(M.at(-1).t); if (minute !== null) minute = Math.max(M[0].t, Math.min(M.at(-1).t, minute)); }
      draw(); if (focus) [...keys.children].find((b) => (focus.p && b.dataset.p === focus.p) || (focus.s && b.dataset.s === focus.s))?.focus({ preventScroll: true });
    },
    at(m) { by = false; minute = m; mark(); },
    destroy() { size.disconnect(); el.innerHTML = ""; el.classList.remove("depth"); el.removeAttribute("role"); el.removeAttribute("aria-label"); },
  };
}
