// The way without stairs from any point in the middle of Tokyo, found on this device. The point is never sent: only the pieces of the street map around it are fetched.
//   const w = ways({ index, piece: (name) => ArrayBuffer })     await w.from([lon, lat], ends) -> Map(id -> walk), the same shape as a walk in data/walks.json, and `all`: the walk to each exit
// The pieces are made by tools/build_streets.py with the rules and costs of tools/build_walks.py; slopes and minutes are worked out here the same way as there.
const KX = Math.cos(35.68 * Math.PI / 180) * 111320, KY = 110950, CELL = .01, NO = null, SIGNAL = 40 / 60, LIFT = 3, LIFT_COST = 60;
/** How far we look: a wheelchair at our pace needs three quarters of an hour for 2 km. */
export const REACH = 2000;
const CROSS = 1, LIT = 2, LOOSE = 4, BLIND = 8, BIG = 16, BELOW = 32;
export const metres = (a, b) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);

/** One piece: see piece() in tools/build_streets.py. */
export function read(buf, name) {
  const b = new Uint8Array(buf); let at = 0; const [X, Y] = name.split("_").map((x) => x * 1e4), take = (s) => { let n = 0, k = 1, x; do { x = b[s.i++]; n += (x & 127) * k; k *= 128; } while (x > 127); return n; }, zag = (n) => (n % 2 ? -(n + 1) / 2 : n / 2), all = { i: 0 };
  const count = take(all), sizes = Array.from({ length: 7 }, () => take(all)); at = all.i; const s = sizes.map((n) => { const o = { i: at }; at += n; return o; }), ways = []; let x = 0;
  for (let i = 0; i < count; i++) {
    x += take(s[0]); let px = X + x, py = Y + take(s[1]); const line = [[px / 1e6, py / 1e6]], a = idOf(px, py); for (let k = take(s[2]) + 1; k > 0; k--) { px += zag(take(s[3])); py += zag(take(s[3])); line.push([px / 1e6, py / 1e6]); }
    const dm = take(s[4]), m = dm / 10, cost = m + take(s[4]) / 10, kind = b[s[5].i++], h = []; if (!(kind & BLIND)) { let z = 0; for (let k = Math.max(1, Math.floor((dm + 50) / 100)) + 1; k > 0; k--) { const v = take(s[6]); if (v) { z += zag(v - 1); h.push(z / 10); } else h.push(NO); } }
    ways.push({ a, b: idOf(px, py), line, m, cost, kind, h });
  }
  const tail = { i: at }, lifts = []; for (let n = take(tail); n > 0; n--) { const q = X + take(tail); lifts.push(idOf(q, Y + take(tail))); } return { ways, lifts };
}
const idOf = (x, y) => (x - 139e6) * 1e7 + (y - 35e6);

/** The nearest point on a street, never the middle of a big road or a passage underground: { gap, w, k: metres from the start of the way, at }. */
export function snap(ways, p) {
  let top = null; const cut = .0016;
  for (const w of ways) { if (w.kind & (BIG | BELOW)) continue; const l = w.line, n = l.length, lo = Math.min(l[0][0], l[n - 1][0]), hi = Math.max(l[0][0], l[n - 1][0]); if (n === 2 && (lo > p[0] + cut || hi < p[0] - cut)) continue;
    let s = 0; for (let i = 1; i < n; i++) { const a = l[i - 1], b = l[i], dx = (b[0] - a[0]) * KX, dy = (b[1] - a[1]) * KY, q = Math.hypot(dx, dy); const f = q ? Math.min(1, Math.max(0, ((p[0] - a[0]) * KX * dx + (p[1] - a[1]) * KY * dy) / (q * q))) : 0, c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], gap = metres(c, p); if (!top || gap < top.gap) top = { gap, w, s: s + q * f, at: c }; s += q; } }
  if (top) { const all = top.w.line.reduce((n, x, i, l) => (i ? n + metres(l[i - 1], x) : 0), 0); top.k = Math.min(top.w.m, all ? top.s / all * top.w.m : 0); } return top;
}

/** The easiest way from one point of a street to all the others. */
function spread(net, start, far = REACH * 4) {
  const cost = new Map(), via = new Map(), heap = [], put = (n, c, v) => { if (c < (cost.get(n) ?? Infinity) && c < far) { cost.set(n, c); via.set(n, v); let i = heap.push([c, n]) - 1; while (i) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } };
  const pop = () => { const t = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++; if (heap[i][0] <= heap[j][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } return t; };
  const { w, k } = start, f = k / (w.m || 1); put(w.a, w.cost * f, { w, from: k, to: 0, prev: null }); put(w.b, w.cost * (1 - f), { w, from: k, to: w.m, prev: null });
  while (heap.length) { const [c, n] = pop(); if (c > cost.get(n)) continue; const up = net.lifts.has(n) ? LIFT_COST : 0; for (const q of net.by.get(n) ?? []) { const back = q.b === n, m = back ? q.a : q.b; put(m, c + q.cost + up + (net.lifts.has(m) ? LIFT_COST : 0), { w: q, from: back ? q.m : 0, to: back ? 0 : q.m, prev: n }); } }
  return { cost, via };
}

/** A part of a way, from one of its metres to another: its line and the heights along it. */
function part({ w, from, to }) {
  const back = from > to, a = Math.min(from, to), b = Math.max(from, to), L = [0]; for (let i = 1; i < w.line.length; i++) L.push(L[i - 1] + metres(w.line[i - 1], w.line[i]));
  const g = L.at(-1) / (w.m || 1), point = (m) => { const s = m * g; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), [p, q] = [w.line[i - 1], w.line[i]]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
  const n = w.h.length - 1, height = (m) => { if (n < 1) return NO; const x = m / (w.m || 1) * n, i = Math.min(n - 1, Math.floor(x)), p = w.h[i], q = w.h[i + 1]; return p === NO || q === NO ? NO : p + (q - p) * (x - i); };
  const line = [point(a), ...w.line.filter((_, i) => L[i] > a * g + .01 && L[i] < b * g - .01), point(b)]; if (back) line.reverse(); return { kind: w.kind, m: b - a, line, height: (m) => height(back ? b - m : a + m) };
}

/** Climb, fall and steepness, exactly as slope() in tools/build_walks.py: a height every 5 m, smoothed over 20 m; too little known means "not known", never "flat". */
export function slope(parts) {
  const total = parts.reduce((n, p) => n + p.m, 0), z = [], d = []; let i = 0, s = 0, blind = [];
  for (let x = 0; ; x += 5) { const end = x >= total - 1; if (end) x = total; while (i < parts.length - 1 && s + parts[i].m < x) s += parts[i++].m; const p = parts[i]; d.push(x); const off = !p || !!(p.kind & BLIND); blind.push(off); z.push(off ? NO : p.height(Math.min(p.m, x - s))); if (end) break; }
  const n = z.length; for (let k = 0; k < n - 1; k++) if (z[k] !== NO && z[k + 1] !== NO && Math.abs(z[k] - z[k + 1]) > .15 * Math.max(3, d[k + 1] - d[k]) + .1) z[k] = z[k + 1] = NO;
  const y = z.map((v, k) => (blind.slice(Math.max(0, k - 1), k + 2).some(Boolean) ? NO : v)), sm = y.map((v, k) => { const w = y.slice(Math.max(0, k - 2), k + 3).filter((q) => q !== NO); return v === NO || (w.length < 3 && n > 3) ? NO : w.reduce((a, b) => a + b, 0) / w.length; });
  const known = sm.filter((v) => v !== NO).length / n, grades = Array(n).fill(0); let got = false;
  for (let k = 0; k < n - 4; k++) if (sm.slice(k, k + 5).every((v) => v !== NO)) { got = true; const q = Math.abs(sm[k + 4] - sm[k]) / (d[k + 4] - d[k]) * 100; for (let j = k; j < k + 4; j++) grades[j] = Math.max(grades[j], q); }
  let up = 0, down = 0, ref = null; for (const v of sm) { if (v === NO) continue; ref ??= v; if (v - ref >= .4) { up += v - ref; ref = v; } else if (ref - v >= .4) { down += ref - v; ref = v; } }
  const ok = (known >= .6 && got) || (n <= 4 && known === 1), r = (v) => (ok ? Math.round(v * 10) / 10 : null);
  return { up: r(up), down: r(down), steepest: r(Math.max(...grades)), over5: ok ? 5 * grades.filter((g) => g > 5).length : null, over8: ok ? 5 * grades.filter((g) => g > 8).length : null, profile: thin(sm.map((v, k) => [Math.round(d[k]), v === NO ? NO : Math.round(v * 10) / 10])) };
}
function thin(p) {
  const out = []; let run = [];
  const flush = () => { const cut = (a, b) => { if (b - a < 2) return []; let top = a + 1, far = -1; for (let i = a + 1; i < b; i++) { const q = Math.abs(run[i][1] - run[a][1] - (run[b][1] - run[a][1]) * (run[i][0] - run[a][0]) / (run[b][0] - run[a][0] || 1)); if (q > far) { far = q; top = i; } } return far > .25 ? [...cut(a, top), top, ...cut(top, b)] : []; }; if (run.length) out.push(...[...new Set([0, ...cut(0, run.length - 1), run.length - 1])].map((i) => run[i])); run = []; };
  for (const q of p) { if (q[1] !== NO) { run.push(q); continue; } flush(); if (!out.length || out.at(-1)[1] !== NO) out.push(q); } flush(); if (p.at(-1)[1] === NO && out.at(-1) !== p.at(-1)) out.push(p.at(-1)); return out;
}

const straight = (a, b) => ({ kind: BLIND, m: metres(a, b), line: [a, b], height: () => NO });
/** The whole walk from the start to one end. */
function walk(net, tree, start, p, end, pace) {
  const e = snap(net.ways, end.at); if (!e || e.gap > 80) return null; const w = e.w, f = e.k / (w.m || 1), ca = (tree.cost.get(w.a) ?? Infinity) + w.cost * f, cb = (tree.cost.get(w.b) ?? Infinity) + w.cost * (1 - f), same = w === start.w ? w.cost * Math.abs(e.k - start.k) / (w.m || 1) : Infinity; if (Math.min(ca, cb, same) === Infinity) return null;
  const hops = []; if (same <= ca && same <= cb) hops.push({ w, from: start.k, to: e.k }); else { let n = ca <= cb ? w.a : w.b; hops.push({ w, from: ca <= cb ? 0 : w.m, to: e.k }); while (n != null) { const v = tree.via.get(n); hops.unshift(v); n = v.prev; } }
  const parts = hops.filter((h) => h.from !== h.to).map(part), lifts = hops.slice(1).filter((h) => net.lifts.has(h.from ? h.w.b : h.w.a)).length; if (start.gap > 2) parts.unshift(straight(p, start.at)); if (e.gap > 2) parts.push(straight(e.at, end.at)); if (!parts.length) parts.push(straight(p, end.at));
  let signals = 0, crossings = 0, on = false, lit = false, loose = 0; for (const q of parts) { const c = q.kind & CROSS; if (c && !on) { crossings++; lit = false; } if (c && !lit && q.kind & LIT) { lit = true; signals++; } on = !!c; if (q.kind & LOOSE) loose += q.m; }
  const s = slope(parts); if (end.down) parts.push(straight(end.at, end.down)); const m = parts.reduce((n, q) => n + q.m, 0), line = []; for (const q of parts) for (const c of q.line) if (!line.length || metres(line.at(-1), c) > .3) line.push(c.map((x) => Math.round(x * 1e6) / 1e6)); if (line.length < 2) line.push(end.at);
  const all = lifts + (end.down ? 1 : 0), gap = Math.max(start.gap, e.gap), o = { m: Math.round(m), min: Math.max(1, Math.ceil((m + loose + (s.over5 ?? 0)) / pace + signals * SIGNAL + all * LIFT)), ...s, sure: "map-only", line, cost: Math.min(ca, cb, same) };
  if (end.e) o.exit = end.e; if (crossings) o.crossings = crossings; if (all) o.elevators = all; if (loose >= 1) o.loose = Math.round(loose); if (gap > 12) o.gap = Math.round(gap); if (end.below) o.below = true; return o;
}

export function ways({ index, piece }) {
  const got = new Map(), box = index.meta.box, load = (name) => { if (!got.has(name)) got.set(name, piece(name).then((b) => read(b, name)).catch((e) => { got.delete(name); throw e; })); return got.get(name); };
  const around = (p) => index.pieces.filter((n) => { const [x, y] = n.split("_").map((v) => v * CELL), c = [Math.min(Math.max(p[0], x), x + CELL), Math.min(Math.max(p[1], y), y + CELL)]; return metres(p, c) < REACH; });
  return {
    /** Is the point inside the part of Tokyo whose streets we have? */
    has: (p) => p[0] > box[0] && p[0] < box[2] && p[1] > box[1] && p[1] < box[3],
    /** ends: [{ id, at, e?, below?, down? }]; several ends of one id are the exits of a station: the easiest counts. */
    async from(p, ends) {
      const list = ends.filter((e) => metres(p, e.at) < REACH), out = new Map(); if (!list.length) return out;
      const all = await Promise.all(around(p).map(load)), net = { ways: all.flatMap((x) => x.ways), lifts: new Set(all.flatMap((x) => x.lifts)), by: new Map() }; for (const w of net.ways) for (const n of w.a === w.b ? [w.a] : [w.a, w.b]) (net.by.get(n) ?? net.by.set(n, []).get(n)).push(w);
      const start = snap(net.ways, p); if (!start || start.gap > 80) return out; const tree = spread(net, start);
      const rank = (r) => r.cost + (r.below ? 600 : 0);  // an elevator that starts in a passage is the last choice
      for (const e of list) { const r = walk(net, tree, start, p, e, index.meta.pace); if (!r) continue; const was = out.get(e.id), all = [...(was?.all ?? []), r]; out.set(e.id, { ...(was && rank(was) <= rank(r) ? was : r), all }); }
      for (const r of out.values()) { delete r.cost; for (const x of r.all) delete x.cost; } return out;
    },
  };
}
