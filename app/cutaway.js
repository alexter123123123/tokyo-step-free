// The station cutaway: from the street to the platform, only the visitor's way strong. Pure functions that return strings, no DOM needed.
//   cutaway(station, {way, closedRefs, lang, width, hours, id})  -> SVG string          station = shapes.json .stations[slug]
//   describe(station, same)                                      -> {title, steps:[{k, h, s, leg?, closed?, lost?}], notes:[text]}  the same way in words: step n is the number n on the drawing
//   play(svg, {ms, onEnd})                                       -> stop()                a dot follows the way; null with reduced motion
//   lonlat(station, [x, y])                                      -> [lon, lat]          any point of shapes.json on the map
// way = {exit, dir: "in" | "out", platform}; anything left out is the first exit, "in", the first platform. Draw it again when the width changes:
// text keeps its size (13 to 16 units), the station stretches. For bigger text pass a smaller width than the box; the SVG always fills its box.
// Every colour is a CSS variable (--cut-*) with a default, so the page can restyle it.

import { EXTRA, glue } from "./langs.js";
const T = {
  en: {
    title: (s, a, b) => `Inside ${s} station: ${a} to ${b}`, exit: (e) => `Exit ${e}`, platform: (p) => `Platform ${p}`, street: "Street", gates: "Gates", elevator: "Elevator",
    closed: "Closed", closedAt: (h) => `Closed ${h}`, next: (s) => `Next stop ${s}`, endOfLine: "Arrivals only", simple: "Simplified. Heights not to scale.",
    ride: (c) => `Ride in car ${c.join(" or ")}: smallest gap`, noRide: "Bigger gap at every door. Ask staff.", below: "Starts below the street", unknown: "Street to gates: unknown",
    s: { start: (e) => `Start on the street at ${e}`, startBelow: (e, f) => `Start at ${e}, on ${f}`, belowIn: "This is below the street. Toei's data does not show how to get down to it.", startPlat: (p) => `Get off the train on ${p}`, startGate: "Start at the ticket gates",
      near: (m) => (m ? `About ${m} m away.` : "Right beside you."), lift: (b, d) => `Take the elevator ${d} to ${b}`, liftClosed: (h) => `This elevator is closed${h ? ` ${h}` : ""}`, broken: (a, b) => `It goes from ${a} to ${b}. The way without stairs is broken here.`, gate: "Go through the ticket gates",
      endStreet: (e) => `You are on the street at ${e}`, endBelow: (e, f) => `You are at ${e}, on ${f}`, belowOut: "This is below the street. Toei's data does not show the way up from it.", endPlat: (p) => `Get on the train on ${p}`, liftCar: (c) => `The elevator is nearest to car ${c}.` },
    down: "down", up: "up", floor: (f) => `floor ${f}`, Floor: (f) => `Floor ${f}`, streetLevel: "the street", begin: "Start", same: (p, n) => `${p} (${n[0].toLowerCase()}${n.slice(1)}) uses the same elevator.`, own: (p, n) => `${p} (${n[0].toLowerCase()}${n.slice(1)}) has another elevator. It is not on this drawing.`,
    doors: (c, d) => `Smallest gap to the train on ${c}: ${d}. The step there is 3 cm or less and the gap 7 cm or less, says Toei's chart of March 2020.`, door: (c, d) => `car ${c}, door ${d}`, noDoors: (c) => `On ${c} no door meets Toei's target of a 3 cm step and a 7 cm gap (chart of March 2020). Ask the staff before you board.`, lift: (c, p) => `The elevator on ${p} is nearest to car ${c}.`,
    others: (l) => `Other exits, no elevator way in the data: ${l}.`, alt: (l) => `Other exits with an elevator way: ${l}.`, or: " or ", and: ", ", unlisted: "Your way uses an elevator that is not in the Toei list, so its closures are unknown.",
    twins: (e, m) => `${e} has more than one door on the street. The elevator is ${m} m from the stairs.`, noWay: "Toei's data has no way without stairs from the street to the gates here. Ask the staff, or use another station.", listed: "Toei's elevator list does name one at exit A1 (Maynds Tower) down to the gates, but its path data does not join it to them.",
  },
  ja: {
    title: (s, a, b) => `${s}駅の断面図：${a}から${b}まで`, exit: (e) => (/口$/.test(e) ? e : `${e}出口`), platform: (p) => `${p}番線`, street: "地上", gates: "改札口", elevator: "エレベーター",
    closed: "停止中", closedAt: (h) => `停止 ${h}`, next: (s) => `次は ${s}`, endOfLine: "降車専用", simple: "簡略図。高さは実際と異なります。",
    ride: (c) => `${c.join("・")}号車：すき間が最小`, noRide: "すき間が大きめ。駅係員へお申し出を", below: "地上ではなく地下にある出入口", unknown: "地上から改札口までは不明",
    s: { start: (e) => `地上の${e}から入る`, startBelow: (e, f) => `${e}（${f}）から入る`, belowIn: "この出入口は地上ではありません。地上からの行き方は都営地下鉄のデータにありません。", startPlat: (p) => `${p}で電車を降りる`, startGate: "改札口から出発",
      near: (m) => (m ? `約${m}m先です。` : "すぐ横にあります。"), lift: (b, d) => `エレベーターで${b}へ${d}`, liftClosed: (h) => `このエレベーターは停止中${h ? `（${h}）` : ""}`, broken: (a, b) => `${a}から${b}への1基です。エレベーターだけの経路は、ここで途切れます。`, gate: "改札口を通る",
      endStreet: (e) => `地上の${e}に到着`, endBelow: (e, f) => `${e}（${f}）に到着`, belowOut: "ここは地上ではありません。地上への行き方は都営地下鉄のデータにありません。", endPlat: (p) => `${p}で電車に乗る`, liftCar: (c) => `エレベーターは${c}号車付近です。` },
    down: "下りる", up: "上がる", floor: (f) => String(f).replace(/^B(\d+)$/, "地下$1階"), Floor: (f) => String(f).replace(/^B(\d+)$/, "地下$1階"), streetLevel: "地上", begin: "出発", same: (p, n) => `${p}（${n}）も同じエレベーターです。`, own: (p, n) => `${p}（${n}）は別のエレベーターです。この図にはありません。`,
    doors: (c, d) => `${c}で電車とのすき間が最も小さいドア：${d}。段差3cm以下、すき間7cm以下です（都営地下鉄の2020年3月の資料による）。`, door: (c, d) => `${c}号車${d}番ドア`, noDoors: (c) => `${c}には、都営地下鉄の目安（段差3cm、すき間7cm）を満たすドアがありません（2020年3月の資料による）。ご乗車の前に駅係員にご相談ください。`, lift: (c, p) => `${p}のエレベーターは${c}号車付近です。`,
    others: (l) => `データにエレベーター経路がない出入口：${l}。`, alt: (l) => `エレベーター経路がある別の出入口：${l}。`, or: "または", and: "、", unlisted: "この経路には都営地下鉄の一覧にないエレベーターがあり、停止日は分かりません。",
    twins: (e, m) => `${e}は地上に複数の入口があります。エレベーターは階段から${m}m離れています。`, noWay: "この駅は、地上から改札口まで段差のない経路が都営地下鉄のデータにありません。駅係員にお尋ねになるか、別の駅をご利用ください。", listed: "都営地下鉄のエレベーター一覧にはA1出口（マインズタワー口）から改札口までの1基がありますが、経路データではつながっていません。",
  },
};
const NAMED = { "中之橋口": "Nakanohashi exit", "赤羽橋口": "Akabanebashi exit" };  // the only exits with names; the others are letters and numbers

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n1 = (v) => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wide = (s, px) => [...String(s)].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e7f ? 1 : /[ilj.,:'I1 ]/.test(c) ? .33 : /[mwMW]/.test(c) ? .86 : .57), 0) * px;  // a text's width, near enough

export const lonlat = (st, [x, y]) => [st.o[0] + (x * st.ax[0] - y * st.ax[1]) / st.m[0], st.o[1] + (x * st.ax[1] + y * st.ax[0]) / st.m[1]];

/** Fills in what the caller left out and finds the legs, the closed lifts on them and the first break. */
function resolve(st, { way = {}, closedRefs = [], lang = "en", hours = "" } = {}) {
  const w = typeof way === "string" ? { exit: way } : { ...way }, t = T[lang] ?? EXTRA[lang]?.cut ?? T.en;
  const exit = st.ways[w.exit] ? w.exit : Object.keys(st.ways)[0], known = exit !== "?", dir = w.dir === "out" && known ? "out" : "in";
  const codes = Object.keys(st.ways[exit][dir]), platform = codes.includes(String(w.platform)) ? String(w.platform) : codes[0];
  const legs = st.ways[exit][dir][platform], shut = new Set(closedRefs);
  for (const [r, l] of Object.entries(st.lifts)) if (l.also?.some((a) => shut.has(a))) shut.add(r);
  const cut = legs.findIndex((s) => s.k === "lift" && shut.has(s.ref));
  const exitName = known ? (lang === "en" ? NAMED[exit] ?? t.exit(exit) : t.exit(exit)) : t.gates, name = lang === "ja" ? st.ja : st.en;
  const next = (p) => (st.platforms[p].next ? t.next(st.platforms[p].next[lang] || st.platforms[p].next.en) : t.endOfLine);
  return { st, t, lang, hours, exit, known, dir, platform, legs, shut, cut, exitName, name, next, plat: st.platforms[platform], entry: known ? st.exits[exit] : null };
}
const floorName = (r, l) => (l === 0 ? r.t.streetLevel : r.t.floor(st1(r.st.floors[l]) || `B${Math.ceil(-l)}`));
const lang_ = (r) => (r.lang === "ja" ? "　" : glue(r.lang).colon);
const st1 = (f) => f && f.replace(/F$/, "");

export function describe(station, opts) {
  let lost = false, away = null;  // lost: after the first closed lift; away: the walk to the next step
  const r = resolve(station, opts), { t, st, legs, dir, exitName, plat } = r, steps = [], P = t.platform(r.platform), below = r.entry && r.entry.level < 0, stop = glue(r.lang).full;
  const add = (k, h, more = "", x) => { steps.push({ k, h, s: [away == null ? "" : t.s.near(away), more].filter(Boolean).join(glue(r.lang).sp), ...x, ...(lost && { lost }) }); away = null; };
  if (dir === "out") add("start", t.s.startPlat(P), (plat.ok.length ? t.ride([...new Set(plat.ok.map((d) => d[0]))]) + stop + glue(r.lang).sp : "") + t.s.liftCar(plat.lift.map((d) => d[0]).join(t.or))); else if (!r.known) add("start", t.s.startGate); else if (below) add("start", t.s.startBelow(exitName, floorName(r, r.entry.level)), t.s.belowIn); else add("start", t.s.start(exitName));
  legs.forEach((s, i) => {
    if (s.k === "walk") away = s.m; else if (s.k === "gate") { if (i || r.known) add("gate", t.s.gate, "", { leg: i }); }
    else { const closed = r.shut.has(s.ref), a = floorName(r, s.from), b = floorName(r, s.to); add("lift", closed ? t.s.liftClosed(r.hours) : t.s.lift(b, s.to < s.from ? t.down : t.up), closed ? t.s.broken(a, b) : "", { leg: i, closed }); lost ||= closed; }
  });
  if (dir === "in") add("end", t.s.endPlat(P), [r.next(r.platform) + stop, plat.ok.length ? t.ride([...new Set(plat.ok.map((d) => d[0]))]) + stop : ""].join(glue(r.lang).sp)); else if (below) add("end", t.s.endBelow(exitName, floorName(r, r.entry.level)), t.s.belowOut); else add("end", t.s.endStreet(exitName));
  const notes = [], names = (f) => Object.keys(st.exits).filter(f).map((e) => (r.lang === "en" ? NAMED[e] ?? e : /口$/.test(e) && r.lang !== "ja" ? t.exit(e) : e)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join(t.and);
  if (!r.known) notes.push(t.noWay, t.listed);
  if (r.known && legs.some((s) => s.k === "lift" && !st.lifts[s.ref].listed)) notes.push(t.unlisted);
  notes.push(plat.ok.length ? t.doors(P, plat.ok.map((d) => t.door(...d)).join(t.or)) : t.noDoors(P), t.lift(plat.lift.map((d) => d[0]).join(t.or), P));
  const more = r.entry?.more?.map((m) => Math.hypot(m.p[0] - r.entry.p[0], m.p[1] - r.entry.p[1])).sort((a, b) => a - b)[0];
  if (more >= 10) notes.push(t.twins(exitName, Math.round(more / 5) * 5));
  const lastLift = (p) => { const l = st.ways[r.exit].in[p]; return l && [...l].reverse().find((s) => s.k === "lift")?.ref; };
  for (const p of Object.keys(st.platforms)) if (p !== r.platform && !st.platforms[p].end && lastLift(p)) notes.push(t[lastLift(p) === lastLift(r.platform) ? "same" : "own"](t.platform(p), r.next(p)));
  const alt = names((e) => st.exits[e].elevator && e !== r.exit), no = names((e) => !st.exits[e].elevator);
  if (alt) notes.push(t.alt(alt)); if (no) notes.push(t.others(no));
  return { title: dir === "in" ? t.title(r.name, exitName, P) : t.title(r.name, P, exitName), steps, notes };
}

const CSS = `.cut{--w:var(--cut-way,#0b57d0);--i:var(--cut-ink,var(--ink,#10233f));--s:var(--cut-soft,var(--soft,#46566f));--e:var(--cut-earth,#d9dfe9);--b:var(--cut-wall,#eef2f8);--f:var(--cut-floor,#fff);--d:var(--cut-side,#c3ccda);--q:var(--cut-faint,#9aa7ba);--x:var(--cut-closed,var(--bad,#a1161f));--y:var(--cut-sign,var(--guide,#ffd21f));--l:var(--cut-line,#cf3366);--p:var(--cut-paper,#fff);--n:var(--cut-num,#10233f);--o:var(--cut-on,#fff);display:block;width:100%;height:auto;font-family:inherit;font-size:14px;fill:var(--i)}
.cut .earth{fill:var(--e)}.cut .wall{fill:var(--b)}.cut .floor{fill:var(--f)}.cut .side{fill:var(--d)}.cut .town{fill:var(--cut-town,#e9edf4)}.cut .paving{fill:none;stroke:var(--y);stroke-width:4}
.cut .case{fill:none;stroke:var(--p);stroke-width:11;stroke-linejoin:round;stroke-linecap:round}.cut .way{fill:none;stroke:var(--w);stroke-width:7;stroke-linejoin:round;stroke-linecap:round}.cut .lost{fill:none;stroke:var(--s);stroke-width:3.5;stroke-dasharray:2 7;stroke-linecap:round}.cut .chev{fill:none;stroke:var(--p);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.cut .shaft{fill:var(--w);fill-opacity:.2;stroke:var(--w);stroke-width:2}.cut .cab{fill:var(--w);stroke:var(--p);stroke-width:2}.cut .door{fill:var(--p);stroke:var(--w);stroke-width:2.5}.cut .ico{fill:var(--p)}.cut .off .shaft{fill:var(--x);fill-opacity:.35;stroke:var(--o);stroke-dasharray:4 3}.cut .off .cab,.cut .off .door{fill:var(--x);stroke:var(--o)}.cut .off .ico{display:none}.cut .cross{fill:none;stroke:var(--o);stroke-width:4;stroke-linecap:round}.cut .no{fill:var(--n);stroke:var(--o);stroke-width:2.5}.cut .nt{fill:var(--o);font-weight:800;font-size:15px;text-anchor:middle}.cut .shut .no{fill:var(--x)}.cut .gone .no{fill:var(--p);stroke:var(--q);stroke-width:1.5}.cut .gone .nt{fill:var(--s)}
.cut .sign{fill:var(--y);stroke:var(--i);stroke-width:2}.cut .sgn{font-weight:800;font-size:16px;fill:var(--cut-sign-ink,#10233f)}.cut .tag{fill:var(--p)}.cut .bad{fill:var(--x);stroke:var(--o);stroke-width:1.5}.cut .badt{fill:var(--o);font-weight:700}
.cut .bold{font-weight:700}.cut .q{fill:var(--s);font-size:13px}.cut .gate{fill:var(--i)}.cut .car{fill:var(--p);stroke:var(--l);stroke-width:1.5}.cut .best{fill:var(--y);stroke:var(--i);stroke-width:2}.cut .num{font-size:13px;text-anchor:middle;fill:var(--s)}.cut .numb{font-weight:800;fill:var(--cut-sign-ink,#10233f)}.cut .rail{fill:var(--l)}.cut .m{text-anchor:middle}.cut .h{paint-order:stroke;stroke:var(--p);stroke-width:4;stroke-linejoin:round}.cut .e{paint-order:stroke;stroke:var(--e);stroke-width:5;stroke-linejoin:round}.cut .lv{font-weight:700;font-size:14px}
@media (forced-colors:active){.cut{--w:Highlight;--i:CanvasText;--s:CanvasText;--e:Canvas;--b:Canvas;--f:Canvas;--d:GrayText;--q:GrayText;--x:CanvasText;--y:Canvas;--l:CanvasText;--p:Canvas;--cut-town:Canvas;--cut-sign-ink:CanvasText;--n:Canvas;--o:CanvasText;forced-color-adjust:none}.cut .earth,.cut .wall{stroke:GrayText;stroke-width:1}.cut .bad{fill:CanvasText}}
@media print{.cut{print-color-adjust:exact;-webkit-print-color-adjust:exact}}`;

const D = 30, SK = 16, WALL = 54, CW = 26, CH = 34;  // a floor's depth and slant on screen, a room's height, a lift's width and height
let uid = 0;

export function cutaway(station, opts = {}) {
  const r = resolve(station, opts), { st, t, legs, dir, plat, platform, cut } = r, W = Math.round(clamp(opts.width || 360, 300, 900)), id = opts.id ?? `cut${++uid}`;
  const inside = dir === "in" ? legs : [...legs].reverse(), fl = (l) => (l === 0 ? t.street : st1(st.floors[l]) ? t.Floor(st1(st.floors[l])) : ""), own = new Set(legs.flatMap((s) => (s.k === "lift" ? [s.from, s.to] : [s.l]))), GL = Math.max(44, ...[0, ...own].map((l) => wide(fl(l), 14) + 10)), X0 = GL + 10, X1 = W - SK - 10;

  // ---- floors, top to bottom
  const levels = [...new Set([0, ...own])].sort((a, b) => b - a);
  const train = X1 - X0 > 0 && plat.train; const yf = {};  // yf = the front edge of each floor
  let y = 0; const signH = 26;
  levels.forEach((l, i) => {
    const gap = i ? 12 + 7 * Math.min(levels[i - 1] - l > 1 ? levels[i - 1] - l - 1 : 0, 3) : 0;
    y += i ? gap + WALL + D + (r.entry && l === r.entry.level ? 26 : 0) : (own.has(0) ? signH + CH - 2 : 32) + D; yf[l] = y;
    if (l === plat.l) y += 28 + 24 + 24 + 8;
  });
  const bottom = y + 10, H = bottom + 22;
  const Y = (l) => { if (yf[l] != null) return yf[l]; const i = levels.findIndex((v) => v < l); if (i < 0) return yf[levels.at(-1)]; if (!i) return yf[0] - D; const a = levels[i - 1], b = levels[i]; return yf[a] + ((a - l) / (a - b)) * (yf[b] - yf[a]); };

  // ---- left and right: true to the plan, then stretched just enough that lifts, gates and labels don't collide
  // the walk at either end: short ones are only a step beside the lift, long ones keep their own place
  const first = inside[0].k === "walk" ? inside[0] : null, last = inside.at(-1).k === "walk" ? inside.at(-1) : null, P0 = (s) => (dir === "in" ? s.p.slice(0, 2) : s.p.slice(-2)), P1 = (s) => (dir === "in" ? s.p.slice(-2) : s.p.slice(0, 2));
  const keys = [], key = (x, half, l, more) => { const k = { x, half, l, ...more }; keys.push(k); return k; };
  for (const s of legs) if (s.k === "gate") key(s.p[0], 14, [s.l], { gate: s }); else if (s.k === "lift" && !keys.some((k) => k.ref === s.ref)) key(st.lifts[s.ref].p[0], 15, [s.from, s.to], { ref: s.ref });
  if (first?.m >= 20) key(P0(first)[0], 12, [first.l], { end: "start" });
  if (last?.m >= 20) key(P1(last)[0], 12, [last.l], { end: "stop" });
  const xs = [...keys.map((k) => k.x), ...train], lo = Math.min(...xs), hi = Math.max(...xs), lin = (x) => X0 + 18 + ((x - lo) / (hi - lo || 1)) * (X1 - X0 - 36);
  // the train below keeps cars wide enough for their numbers, and stands where it really stops beside the platform's lift
  const M = 1.09, pl = keys.find((k) => k.ref === inside.findLast((s) => s.k === "lift").ref), t0 = Math.min(...train), t1 = Math.max(...train), near = pl.x > t0 - 5 && pl.x < t1 + 5;
  for (const k of keys) { k.lo = X0 + 16; k.hi = X1 - 16; } if (near) { pl.lo = Math.max(pl.lo, X0 - 4 + (pl.x - t0) * M); pl.hi = Math.min(pl.hi, X1 + 10 - (t1 - pl.x) * M); }
  keys.sort((a, b) => a.x - b.x).forEach((k) => { k.px = lin(k.x); });
  for (let n = 0; n < 500; n++) {
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j], d = (a.l.some((v) => b.l.includes(v)) ? a.half + b.half + 43 : 3) - (b.px - a.px);
      if (d > 0) { a.px -= d / 2; b.px += d / 2; }
    }
    for (const k of keys) k.px = clamp(k.px, k.lo, k.hi);
  }
  const knots = [[lo, Math.min(X0 + 8, ...keys.map((k) => k.px))], ...keys.map((k) => [k.x, k.px]), [hi, Math.max(X1 - 8, ...keys.map((k) => k.px))]].filter((k, i, a) => !i || k[0] > a[i - 1][0] + .5);
  const X = (x) => {
    if (x <= knots[0][0]) return knots[0][1] + (x - knots[0][0]) * 1.1; const e = knots.at(-1); if (x >= e[0]) return e[1] + (x - e[0]) * 1.1;
    const i = knots.findIndex((k) => k[0] > x), [a, b] = [knots[i - 1], knots[i]]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  };
  const scale = Math.max(M, Math.abs(X(t1) - X(t0)) / (t1 - t0)), anchor = near ? [pl.x, pl.px + SK / 2] : [(t0 + t1) / 2, (X(t0) + X(t1)) / 2], raw = (x) => anchor[1] + (x - anchor[0]) * scale;
  const slide = raw(t0) < GL + 6 ? GL + 6 - raw(t0) : raw(t1) > W - 8 ? W - 8 - raw(t1) : 0, onTrack = (x) => raw(x) + slide;
  const ys = legs.flatMap((s) => (s.k === "walk" ? s.p.filter((_, i) => i % 2) : [])), y0 = Math.min(...ys), y1 = Math.max(...ys, y0 + 14);
  const spot = (px, d, l) => [px + SK / 2, Y(l) - D * d], liftAt = (ref, l) => spot(keys.find((k) => k.ref === ref).px, .5, l), dep = (v) => .2 + .6 * clamp((v - y0) / (y1 - y0), -.15, 1.15), at = (x, v, l) => [X(x) + SK * dep(v), Y(l) - D * dep(v)];
  const line = (p) => p.map((q, i) => `${i ? "L" : "M"}${n1(q[0])} ${n1(q[1])}`).join("");
  const text = (x, yy, s, c = "", a = "") => `<text x="${n1(x)}" y="${n1(yy)}"${c ? ` class="${c}"` : ""}${a}>${esc(s)}</text>`;

  // ---- the way as one line on screen, leg by leg, always built from the street down. Bends inside a passage are left out; a way that turns back on
  // the same floor, or passes another lift of the way, takes the front lane so that the two lines never cover each other.
  const LOW = .08, geo = new Map(), pos = (s) => (s.k === "lift" ? keys.find((k) => k.ref === s.ref).px : keys.find((k) => k.gate === s).px);
  inside.forEach((s, i) => {
    const A = inside[i - 1], B = inside[i + 1];
    if (s.k === "lift") { const [p, q] = dir === "in" ? [s.from, s.to] : [s.to, s.from]; geo.set(s, [liftAt(s.ref, p), liftAt(s.ref, q)]); }
    else if (s.k === "gate") {
      geo.set(s, [spot(pos(s), .5, s.l)]);
    } else {
      const end = (n, other, k) => { if (n) return pos(n); const own_ = keys.find((v) => v.end === k); if (own_) return own_.px; const o_ = pos(other), side = Math.sign((k === "start" ? P0(s) : P1(s))[0] - (other.k === "lift" ? st.lifts[other.ref].p[0] : other.p[0])) || 1; return o_ + side * 28 > X1 || o_ + side * 28 < X0 ? o_ - side * 28 : o_ + side * 28; };
      const xa = end(A, B, "start"), xb = end(B, A, "stop"), passes = keys.some((k) => k.ref && k.l.includes(s.l) && k.px > Math.min(xa, xb) + 4 && k.px < Math.max(xa, xb) - 4);
      const low = passes || !A || !B, a = spot(xa, A && A.k === "lift" ? .5 : low ? LOW : .5, s.l), b = spot(xb, B && B.k === "lift" ? .5 : low ? LOW : .5, s.l);
      geo.set(s, low && A?.k === "lift" ? [a, spot(xa, LOW, s.l), b] : low && B?.k === "lift" ? [a, spot(xb, LOW, s.l), b] : [a, b]);
    }
  });
  // a gate passed on the front lane and left on the middle one, or the other way round, joins the two
  inside.forEach((s, i) => { if (s.k !== "gate") return; const a = geo.get(inside[i - 1])?.at(-1), b = geo.get(inside[i + 1])?.[0]; geo.set(s, [a ?? b, b ?? a]); });
  const pts = [], part = [];
  legs.forEach((s, i) => { const g = dir === "in" ? geo.get(s) : [...geo.get(s)].reverse(); for (const [j, p] of g.entries()) { if (!pts.length || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > .6) pts.push(p); if (!j) part[i] = [pts.length - 1]; part[i][1] = pts.length - 1; } });

  // ---- drawing, back to front
  const o = [], shaftOf = (s) => { const l = st.lifts[s.ref], hiL = Math.max(s.from, s.to), loL = Math.min(s.from, s.to), a = liftAt(s.ref, hiL), b = liftAt(s.ref, loL); return { a, b, hiL, loL, stops: l.levels.filter((v) => own.has(v) && v <= hiL && v >= loL).concat([hiL, loL]).filter((v, i, z) => z.indexOf(v) === i) }; };
  const cab = (p) => `<rect class="cab" x="${n1(p[0] - CW / 2)}" y="${n1(p[1] - CH)}" width="${CW}" height="${CH}" rx="3"/><path class="ico" d="M${n1(p[0])} ${n1(p[1] - CH + 6)}l6 8h-12zM${n1(p[0])} ${n1(p[1] - 6)}l6 -8h-12z"/>`;
  const door = (p) => `<rect class="door" x="${n1(p[0] - CW / 2)}" y="${n1(p[1] - CH)}" width="${CW}" height="${CH}" rx="3"/>`;
  const streetY = yf[0], back = streetY - D;
  // the town: pale blocks behind the street
  let town = "", tx = GL + SK + 4, k = 0; while (tx < W - 12) { const w = [26, 18, 34, 22, 30][k % 5], h = [20, 32, 14, 26, 18][k % 5] * (own.has(0) ? 1 : .7); town += `M${tx} ${n1(back)}v${-h}h${Math.min(w, W - 8 - tx)}v${h}z`; tx += w + 5; k++; }
  o.push(`<path class="town" d="${town}"/><path class="earth" d="M${GL} ${n1(streetY)}H${W}V${bottom - 10}q0 10 -10 10H${GL + 10}q-10 0 -10 -10z"/>`);
  o.push(`<path class="floor" d="M${GL} ${n1(streetY)}l${SK} ${-D}H${W}V${n1(streetY)}z"/><path class="side" d="M${GL} ${n1(streetY)}H${W}v4H${GL}z"/>`);
  o.push(`<g clip-path="url(#${id}c)">`);
  const span = {};
  for (const l of levels) {
    if (l === 0) continue;
    const [a, b] = st.rooms[l] ?? [lo, hi], need = pts.length ? legs.flatMap((s, i) => (s.k !== "lift" && s.l === l ? pts.slice(part[i][0], part[i][1] + 1).map((p) => p[0]) : s.k === "lift" && (s.from === l || s.to === l) ? [liftAt(s.ref, l)[0]] : [])) : [];
    if (l === plat.l && train) need.push(onTrack(t0) + 18, onTrack(t1) - 10);
    const x0 = Math.max(GL - 30, Math.min(X(a) - 6, ...need.map((v) => v - 24))), x1 = Math.min(W + 30, Math.max(X(b) + 6, ...need.map((v) => v + 16))), f = yf[l], bk = f - D;
    span[l] = [x0, x1];
    o.push(`<path class="wall" d="M${n1(x0)} ${n1(f)}V${n1(f - WALL)}l${SK} ${-D}H${n1(x1 + SK)}V${n1(bk)}H${n1(x0 + SK)}z"/><path class="floor" d="M${n1(x0)} ${n1(f)}l${SK} ${-D}H${n1(x1 + SK)}l${-SK} ${D}z"/><path class="side" d="M${n1(x0)} ${n1(f)}H${n1(x1)}v4H${n1(x0)}z"/>`);
    if (l === plat.l) o.push(`<path class="paving" d="M${n1(x0 + 3)} ${n1(f - 5)}H${n1(x1 - 3)}"/>`);
  }
  o.push("</g>");

  // shafts of the way
  const lifts = legs.map((s, i) => ({ s, i })).filter((v) => v.s.k === "lift").map((v) => ({ ...v, ...shaftOf(v.s), closed: r.shut.has(v.s.ref) }));
  for (const v of lifts) o.push(`<g class="${v.closed ? "off" : "on"}" data-leg="${v.i}"><rect class="shaft" x="${n1(v.a[0] - CW / 2)}" y="${n1(v.a[1] - 4)}" width="${CW}" height="${n1(v.b[1] - v.a[1] + 2)}"/>${v.stops.filter((l) => l !== v.hiL).map((l) => door(liftAt(v.s.ref, l))).join("")}${cab(v.a)}</g>`);

  // the way: whole, or strong up to the closed lift and a ghost after it
  const stopAt = cut < 0 ? pts.length - 1 : part[cut][0], good = pts.slice(0, stopAt + 1), lost = pts.slice(stopAt);
  if (cut >= 0 && good.length > 1) { const e = good.at(-1), b = good.at(-2), d = Math.hypot(e[0] - b[0], e[1] - b[1]); if (d > 24) good[good.length - 1] = [e[0] + ((b[0] - e[0]) * 22) / d, e[1] + ((b[1] - e[1]) * 22) / d]; }
  if (lost.length > 1) o.push(`<path class="lost" d="${line(lost)}"/>`);
  if (good.length > 1) o.push(`<path class="case" d="${line(good)}"/><path class="way" id="${id}w" d="${line(good)}"/>`);
  // arrowheads on the line show which way to go
  let chev = ""; for (let i = 1; i < good.length; i++) { const [a, b] = [good[i - 1], good[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 26) continue; const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n = Math.max(1, Math.floor(d / 46)); for (let j = 1; j <= n; j++) { const c = [a[0] + (b[0] - a[0]) * (j / (n + 1)), a[1] + (b[1] - a[1]) * (j / (n + 1))]; chev += `M${n1(c[0] - 2.2 * u[0] - 2.6 * u[1])} ${n1(c[1] - 2.2 * u[1] + 2.6 * u[0])}L${n1(c[0] + 1.4 * u[0])} ${n1(c[1] + 1.4 * u[1])}L${n1(c[0] - 2.2 * u[0] + 2.6 * u[1])} ${n1(c[1] - 2.2 * u[1] - 2.6 * u[0])}`; } }
  if (chev) o.push(`<path class="chev" d="${chev}"/>`);

  // what stands on the drawing already, so that words never cover it
  const boxes = [], put = (a, b, c, d) => boxes.push([a, b, c, d]), clear = (a, b, c, d) => a > GL + 2 && c < W - 2 && !boxes.some((q) => a < q[2] && c > q[0] && b < q[3] && d > q[1]);
  /** A word beside a point: right of it, left of it, above it, or not at all. */
  const word = (x, yy, s, gap = 17) => { const w = wide(s, 14); for (const a of [x + gap, x - gap - w]) if (clear(a - 2, yy - 6, a + w + 2, yy + 6)) { put(a - 3, yy - 10, a + w + 3, yy + 10); return text(a, yy + 5, s, "bold h"); } if (clear(x - w / 2, yy - 31, x + w / 2, yy - 14)) { put(x - w / 2, yy - 31, x + w / 2, yy - 14); return text(x, yy - 17, s, "bold h m"); } return ""; };
  for (const v of lifts) { put(v.a[0] - CW / 2 - 2, v.a[1] - CH - 2, v.a[0] + CW / 2 + 2, v.b[1] + 2); }
  for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i][1] - pts[i - 1][1]) < 2) put(Math.min(pts[i][0], pts[i - 1][0]), pts[i][1] - 6, Math.max(pts[i][0], pts[i - 1][0]), pts[i][1] + 6);
  const spots = [], gates = [];  // where each step's number stands, in the order of describe()
  const d = describe(station, opts);
  legs.forEach((s, i) => {
    if (s.k !== "gate") return; const g = pts.slice(part[i][0], part[i][1] + 1), mx = g.length > 1 ? (g[0][0] + g[1][0]) / 2 : g[0][0], my = g.length > 1 ? (g[0][1] + g[1][1]) / 2 + 5 : Math.max(...g.map((p) => p[1])) + 7;
    o.push(`<path class="gate" d="M${n1(mx - 14)} ${n1(my)}v-20h6v20zM${n1(mx + 8)} ${n1(my)}v-20h6v20zM${n1(mx - 8)} ${n1(my - 18)}h4v5h-4zM${n1(mx + 4)} ${n1(my - 18)}h4v5h-4z"/>`); put(mx - 15, my - 21, mx + 15, my); gates[i] = [mx, my - 36];
  });
  for (const s of d.steps) {
    const v = s.k === "lift" && lifts.find((u) => u.i === s.leg), e = s.k === "start" ? 0 : pts.length - 1, n = s.k === "start" ? legs[0] : legs.at(-1);
    spots.push(v ? [v.a[0], (v.a[1] + v.b[1] - CH) / 2] : s.k === "gate" ? gates[s.leg] : n.k === "gate" ? gates[legs.indexOf(n)] : n.k === "lift" ? [pts[e][0] + (pts[e][0] + CW / 2 + 28 < W ? 1 : -1) * (CW / 2 + 15), pts[e][1] - 4] : pts[e]);
  }
  for (const [x, yy] of spots) put(x - 14, yy - 14, x + 14, yy + 14);

  // the street end: the exit sign, in the site's own colours
  const above = (x, yTo, words) => { const right = x + 18 + wide(words, 13) < W - 4; o.push(`<path d="M${n1(x)} ${n1(yTo)}V${n1(back + D / 2 + 8)}" style="fill:none;stroke:var(--s);stroke-width:2.5;stroke-dasharray:4 4"/><circle cx="${n1(x)}" cy="${n1(back + D / 2 - 2)}" r="10" class="tag" style="stroke:var(--s);stroke-width:2"/>${text(x, back + D / 2 + 3, "?", "bold m")}${text(right ? x + 16 : Math.max(GL + 4, Math.min(x + 16, W - 4 - wide(words, 13))), back + D / 2 + 3, words, "q h")}`); };
  if (r.known) {
    const l = r.entry.level, e = dir === "in" ? pts[0] : pts.at(-1), top = inside.find((s) => s.k === "lift"), lp = liftAt(top.ref, l), by = l === 0 && Math.abs(lp[0] - e[0]) < 60 && inside.indexOf(top) <= 1;
    const w = wide(r.exitName, 16) + 18, cx = clamp(by ? lp[0] : e[0], GL + w / 2 + 4, W - w / 2 - 4), sy = by ? lp[1] - CH - signH - 3 : e[1] - D - 58;
    if (!by) o.push(`<path d="M${n1(e[0])} ${n1(sy + 20)}V${n1(e[1] - 6)}" style="stroke:var(--i);stroke-width:3"/>`);
    o.push(`<rect class="sign" x="${n1(cx - w / 2)}" y="${n1(sy)}" width="${n1(w)}" height="${signH - 2}" rx="4"/>${text(cx, sy + 17.5, r.exitName, "sgn m")}`); put(cx - w / 2, sy, cx + w / 2, sy + signH);
    if (l < 0) above(cx, sy, t.below);
  } else above(pts[0][0], yf[inside[0].l] - D - 62, t.unknown);

  // closed lifts are crossed out and say so; then the numbers and their words
  for (const v of lifts) if (v.closed) {
    const [x, y_] = spots[d.steps.findIndex((s) => s.leg === v.i)], z = 7, l = r.hours && v.i === cut ? [t.closed, r.hours] : [t.closed], w = Math.max(...l.map((q) => wide(q, 14))) + 16, h = 6 + 18 * l.length;
    o.push(`<path class="cross" d="${v.stops.map((q) => liftAt(v.s.ref, q)).map((m) => `M${n1(m[0] - z)} ${n1(m[1] - CH / 2 - z)}l${2 * z} ${2 * z}M${n1(m[0] + z)} ${n1(m[1] - CH / 2 - z)}l${-2 * z} ${2 * z}`).join("")}"/>`);
    const [a, yy] = [[0, 0], [0, 8], [0, 16], [0, 24], [26, 0], [26, 8]].flatMap(([p, q]) => [[x + 19 + p, y_ + q], [x - 19 - w - p, y_ + q]]).find(([q, m]) => clear(q, m - h / 2, q + w, m + h / 2)) ?? [x + 19 + w < W - 2 ? x + 19 : x - 19 - w, y_]; put(a, yy - h / 2, a + w, yy + h / 2);
    o.push(`<rect class="bad" x="${n1(a)}" y="${n1(yy - h / 2)}" width="${n1(w)}" height="${h}" rx="4"/>${l.map((q, i) => text(a + w / 2, yy - h / 2 + 17 + 18 * i, q, "badt m")).join("")}`);
  }
  d.steps.forEach((s, i) => { const [x, yy] = spots[i]; o.push(`<g class="${s.closed ? "shut" : s.lost ? "gone" : "here"}"><circle class="no" cx="${n1(x)}" cy="${n1(yy)}" r="12"/>${text(x, yy + 5.3, i + 1, "nt")}</g>`); });
  const says = (s) => (s.k === "gate" ? t.gates : s.k === "lift" ? (s.closed ? "" : t.elevator) : s.k === "start" ? t.begin : "");
  for (const k of ["lift", "gate", "start"]) d.steps.forEach((s, i) => { if (s.k === k && says(s)) o.push(word(...spots[i], says(s))); });

  // platforms: the train with its numbered cars, then the next stop
  {
    const [c1, c8] = plat.train.map(onTrack), dx = (c8 - c1) / 8, cw = Math.abs(dx), okCars = new Set(plat.ok.map((q) => q[0])); let yy = yf[plat.l] + 12;
    o.push(`<path class="rail" d="M${n1(Math.min(c1, c8) - 6)} ${n1(yy + 19)}h${n1(8 * cw + 12)}v2.5h${-n1(8 * cw + 12)}z"/>`);
    for (let c = 1; c <= 8; c++) { const x = Math.min(c1 + dx * (c - 1), c1 + dx * c), b = okCars.has(c); o.push(`<rect class="${b ? "best" : "car"}" x="${n1(x + 1)}" y="${n1(yy)}" width="${n1(cw - 2)}" height="18" rx="4"/>${b ? text(x + cw / 2, yy + 13.7, c, "num numb") : ""}`); }
    const p = plat, arrow = p.end ? "" : p.go > 0 ? " →" : " ←", long = `${t.platform(platform)}${lang_(r)}${r.next(platform)}${arrow}`, short = `${r.next(platform)}${arrow}`, line2 = wide(long, 14) < W - GL - 12 ? long : short;
    [okCars.size ? t.ride([...okCars]) : t.noRide, line2].forEach((q, i) => { const h = wide(q, 14) / 2; o.push(text(clamp((c1 + c8) / 2, GL + h + 6, W - h - 6), yy + 37 + 22 * i, q, i ? "m bold" : "m")); });
  }

  // the floor names
  for (const l of levels) o.push(text(4, yf[l] - D / 2 + 5, fl(l), own.has(l) ? "lv" : "lv q"));
  o.push(text(GL, H - 5, t.simple, "q"));

  const desc = [...d.steps.filter((s) => !s.lost || s.closed).map((s, i) => `${i + 1}. ${s.h}${glue(r.lang).full} ${s.s}`), ...d.notes].join(" ");
  return `<svg class="cut" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${n1(H)}" role="img" aria-labelledby="${id}t ${id}d" lang="${r.lang}"${cut >= 0 ? ' data-broken="1"' : ""}><title id="${id}t">${esc(d.title)}</title><desc id="${id}d">${esc(desc)}</desc><style>${CSS}</style><clipPath id="${id}c"><path d="M${GL} 0H${W}V${bottom}H${GL}z"/></clipPath>${o.join("")}</svg>`;
}

/** Moves a dot along the way, once, because someone asked. Returns a function that stops it, or null when motion is unwelcome or there is nothing to follow. */
export function play(svg, { ms = 7000, onEnd } = {}) {
  const way = svg?.querySelector(".way, .wy"); if (!way || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  svg._stop?.(); const L = way.getTotalLength(), dot = document.createElementNS("http://www.w3.org/2000/svg", "circle"); dot.setAttribute("r", 9); dot.setAttribute("style", "fill:var(--y);stroke:var(--i);stroke-width:3"); svg.append(dot);
  let f, t0; const stop = () => { cancelAnimationFrame(f); dot.remove(); svg._stop = null; };
  const tick = (now) => { t0 ??= now; const u = Math.min(1, (now - t0) / ms), p = way.getPointAtLength(L * u); dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y); if (u < 1) f = requestAnimationFrame(tick); else f = setTimeout(() => { stop(); onEnd?.(); }, 500); };
  f = requestAnimationFrame(tick); return (svg._stop = stop);
}
