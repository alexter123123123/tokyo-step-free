// Tokyo Step-Free planning engine. Pure functions, no DOM, no network: the page and the tests use the same file.
// A day = the order, times, stations and entrances that let someone who can't use stairs see their places, given the lifts that are
// closed on that date. Every claim comes from the data; where the data is silent the state says so and the plan never leans on it.

export const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
/** A station with ways inside: one of the 12 on the Oedo Line, or one reached by changing to another line (`far`). */
const at_ = (data, slug) => data.paths[slug] ?? data.far?.[slug];
const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const weekday = (date) => DOW[new Date(`${date}T00:00:00Z`).getUTCDay()];
const LUNCH = 60, CHANGE_SLACK = 2, LIMIT = 22 * 60;

const EARLY = 15;  // a train can be late: no plan counts on a lift in its last quarter of an hour before it closes
const OVERRUN = 30;  // Toei warns that an inspection can run past its hours: no plan uses the lift in the first half hour after
const SLOWER = 1.5, WALK = 45, RAMP = 10;  // "I need more time": half as long again on foot or on wheels. WALK: metres a minute inside stations, as in tools/build_data.py. RAMP: minutes for staff to bring one, our estimate
/** The data for someone who needs more time (`slow`) or a ramp onto the train (`ramp`): longer ways, twice the spare time before a closure, minutes to wait for staff. */
export function paced(data, { slow = false, ramp = false } = {}) {
  if ((!slow && !ramp) || data.paced) return data;
  return keep(data.paths, `paced ${slow} ${ramp} ${idOf(data.closures)}`, () => {
    const way = (w) => ({ ...w, min: w.min + (slow ? Math.ceil(w.steps.reduce((a, s) => a + (s.k === "walk" ? s.m : 0), 0) / WALK * (SLOWER - 1)) : 0) }), each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
    const both = (o) => each(o, (e) => ({ in: each(e.in, way), out: each(e.out, way) })), all = (o) => each(o, (st) => ({ ...st, ways: both(st.ways), ...(st.also ? { also: both(st.also), link: each(st.link, way) } : {}), ...(st.change ? { change: each(st.change, way) } : {}) }));
    return { ...data, paced: true, early: slow ? EARLY * 2 : EARLY, ramp: ramp ? RAMP : 0, paths: all(data.paths), far: all(data.far ?? {}) };
  });
}
const slowed = new WeakMap();
function slower(walks) {
  if (!walks) return walks; if (slowed.has(walks)) return slowed.get(walks); const go = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, r]) => [k, Number.isFinite(r.min) ? { ...r, min: Math.ceil(r.min * SLOWER) } : r]));
  const w = { ...walks, places: Object.fromEntries(Object.entries(walks.places ?? {}).map(([k, p]) => [k, { ...p, routes: go(p.routes) }])), between: go(walks.between) }; slowed.set(walks, w); return w;
}

/** Which lifts are closed on the date at one station: [{lift, from, to, a, b, refs}]; from and to are Toei's hours, a and b (minutes) the time no plan
 *  uses the lift, with the margins; refs = null when we can't say which lift it is. */
export function closedLifts(data, slug, date, all = false) {  // all: also the elevators that Toei lists under the station's other line
  const st = at_(data, slug), other = all ? st.lifts.flatMap((l) => l.also ?? []) : [];
  return data.closures.filter((c) => c.date === date && (c.code === st.code || other.includes(c.key))).map((c) => {
    const refs = st.lifts.filter((l) => l.official.includes(c.key) || (all && l.also?.includes(c.key))).map((l) => l.ref);
    return { ...c, a: mins(c.from) - (data.early ?? EARLY), b: mins(c.to) + OVERRUN, refs: refs.length ? refs : null };
  });
}

/** Works without an end date (blank in the official file) in the date's month. */
const longWorks = (data, slug, date) => data.closures.filter((c) => c.code === at_(data, slug).code && !c.date && c.month === date.slice(0, 7));

/** "no-path" | "not-published" | "closed" | "ok" for a station on a date. Never "ok" because something is missing. */
export function stationState(data, slug, date) {
  const st = at_(data, slug);
  if (!Object.keys(st.ways).length) return "no-path";
  if (!data.months.includes(date.slice(0, 7))) return "not-published";
  return closedLifts(data, slug, date).length || longWorks(data, slug, date).length ? "closed" : "ok";
}

const liftsOf = (way) => way.steps.filter((s) => s.k === "lift").map((s) => s.ref);
/** The closure that blocks this way between two clock times, or null. An unmatched closure on the official step-free route blocks every
 *  way at the station (we can't tell which lift it is); an unmatched one off that route only earns a warning. */
export function blocks(data, slug, date, way, from, to) {
  const used = liftsOf(way);
  if (!used.length) return null;
  const w = longWorks(data, slug, date).find((c) => c.route !== false);
  if (w) return { ...w, a: 0, b: 1440, refs: null };
  return closedLifts(data, slug, date, true).filter((c) => from < c.b && to > c.a && (c.refs ? c.refs.some((r) => used.includes(r)) : c.route !== false)).sort((x, y) => y.b - x.b)[0] ?? null;
}

/** Service ids that run on the date (weekday, Saturday, Sunday and holiday timetables with their exceptions). */
export function services(tt, date) {
  const d = date.replaceAll("-", ""), i = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const on = new Set(tt.calendar.filter(([, days, a, b]) => days[i] && d >= a && d <= b).map(([s]) => s));
  for (const [s, day, type] of tt.exceptions) if (day === d) type === "1" ? on.add(s) : on.delete(s);
  return on;
}
// ---------- what is worked out once and kept ----------
// Keyed by the data objects themselves: pass new objects instead of changing closures, paths or walks in place.
const kept = new WeakMap(); let ids = 0;
const store = (o) => { let m = kept.get(o); if (!m) kept.set(o, (m = new Map([["#", ++ids]]))); return m; };
const idOf = (o) => (o ? store(o).get("#") : 0);
const keep = (o, key, make, max = 4000) => { const m = store(o); let v = m.get(key); if (v === undefined) { if (m.size > max) { const n = m.get("#"); m.clear(); m.set("#", n); } m.set(key, (v = make())); } return v; };

const day2 = (o, on) => on.flatMap((s) => o[s] ?? []).sort((a, b) => a[0] - b[0]);
/** The day's trains, each as [{s, p, m}] at our stations. Days with the same timetable share one array. */
export function dayTrains(tt, date) {
  const on = [...services(tt, date)].filter((s) => tt.trains[s]).sort();
  return keep(tt, `trains ${on}`, () => Object.assign(on.flatMap((s) => tt.trains[s].map((t) => { const l = []; for (let i = 0; i < t.length; i += 3) l.push({ s: tt.order[t[i]], p: String(t[i + 1]), m: t[i + 2] }); return l; })), { far: Object.fromEntries(Object.entries(tt.far ?? {}).map(([k, f]) => [k, { hub: f.hub, there: day2(f.there, on), back: day2(f.back, on) }])) }));
}

/** Sunset in Tokyo, minutes after midnight (the usual solar formula, right to a minute or two). */
export function sunset(date) {
  const n = (Date.parse(`${date}T00:00:00Z`) - Date.UTC(+date.slice(0, 4), 0, 0)) / 864e5, r = Math.PI / 180, g = (2 * Math.PI * (n - 1 + 0.25)) / 365;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const d = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const h = Math.acos(Math.cos(90.833 * r) / (Math.cos(35.68 * r) * Math.cos(d)) - Math.tan(35.68 * r) * Math.tan(d)) / r;
  return Math.round(720 - 4 * (139.75 - h) - eq + 540);
}

/** The level where a way meets the outside: below 0 it starts in an underground passage, and how to get there from the street isn't in the data. */
export const startLevel = (w) => { const l = Object.values(w.in)[0].steps.find((s) => s.k === "lift"); return l ? l.from : 0; };
const BELOW = 60;  // such an entrance is used only when no street-level one is open
const HUB = "tochomae", PLATFORM_WAIT = 20;

/** The stations as they are on one date: every way with the times it is shut. Shared by dates with the same trains and closures. */
function network(data, trains, date, esc = null) {
  const shut = {}; let sig = "";
  for (const slug of [...Object.keys(data.paths), ...Object.keys(data.far ?? {})]) {
    const w = [...longWorks(data, slug, date).filter((c) => c.route !== false).map((c) => ({ ...c, a: 0, b: 1e5, refs: null })), ...closedLifts(data, slug, date, true).filter((c) => c.refs || c.route !== false)].map((c) => ({ ...c, at: slug }));
    shut[slug] = w; if (w.length) sig += `${date} ${slug} ${w.map((c) => `${c.a}-${c.b} ${c.refs}`)};`;
  }
  return keep(data.paths, `net ${idOf(trains)} ${idOf(esc)} ${sig}`, () => {
    const net = { trains, data, shut, sig, ins: {}, outs: {}, trips: new Map(), id: ++ids };
    for (const [slug, st] of Object.entries({ ...data.paths, ...data.far })) {
      const ins = [], outs = [], add = (list, e, p, way, low) => { const used = liftsOf(way); list.push({ e, p, way, low, lifts: used.length, rank: way.min + low, shut: used.length ? shut[slug].filter((c) => !c.refs || c.refs.some((r) => used.includes(r))) : [] }); };
      for (const [e, w] of [...Object.entries(st.ways), ...Object.entries(st.also ?? {})]) { const low = startLevel(w) < 0 ? BELOW : 0; for (const [p, x] of Object.entries(w.in)) add(ins, e, p, x, low); for (const [p, x] of Object.entries(w.out)) add(outs, e, p, x, low); }
      for (const [e, w] of Object.entries(esc?.paths?.[slug]?.ways ?? {})) { const low = w.level < 0 ? BELOW : 0; for (const [d, list] of [["in", ins], ["out", outs]]) for (const [p, l] of Object.entries(w[d] ?? {})) for (const x of l) add(list, e, p, x, low); }
      net.ins[slug] = ins.sort((x, y) => x.rank - y.rank); net.outs[slug] = outs.sort((x, y) => x.rank - y.rank);
    }
    net.usable = (s) => !!net.ins[s]?.length && !!net.outs[s]?.length;
    return net;
  }, 400);
}
const shutAt = (o, a, b) => o.shut.find((c) => a < c.b && b > c.a);

/** Rides to or from a station on another line: the Oedo Line to the hub, the elevators between the platforms, the other line; or the same way back. */
function farRides(net, A, B) {
  const F = net.trains.far, there = !!F[B], f = F[there ? B : A], H = f.hub, link = net.data.paths[H].link, out = [], spare = CHANGE_SLACK + (net.data.ramp ?? 0);
  if (there && A === H) return f.there.map(([dep, arr]) => ({ dep, arr, platform: "A2", out: "2", change: null, pen: 0, far: "there" }));
  if (!there && B === H) return f.back.map(([dep, arr]) => ({ dep, arr, platform: "1", out: "A1", change: null, pen: 0, far: "back" }));
  if (there) for (const x of rides(net, A, H)) { if (x.change) continue; const way = link[`${x.out}-A2`], n = f.there.find((y) => y[0] >= x.arr + way.min + spare); if (n) out.push({ dep: x.dep, platform: x.platform, arr: n[1], out: "2", change: { at: H, from: x.out, to: "A2", way, arr: x.arr, dep: n[0] }, pen: 0, far: "there" }); }
  else { const on = rides(net, H, B).filter((x) => !x.change); for (const [dep, a] of f.back) { let b = null; for (const x of on) { if (b && x.dep > b.arr) break; if (x.dep >= a + link[`A1-${x.platform}`].min + spare && (!b || x.arr < b.arr)) b = x; } if (b) out.push({ dep, platform: "1", arr: b.arr, out: b.out, change: { at: H, from: "A1", to: b.platform, way: link[`A1-${b.platform}`], arr: a, dep: b.dep }, pen: 0, far: "back" }); } }
  return out.sort((x, y) => x.dep - y.dep || x.arr - y.arr);
}
/** Every ride from A to B in a timetable, direct or with one change at Tochomae (where the loop meets the line's end), by departure. */
function rides(net, A, B) {
  return keep(net.trains, `rides ${idOf(net.data.paths)} ${A} ${B}`, () => {
    if (net.trains.far?.[A] || net.trains.far?.[B]) return farRides(net, A, B);
    const out = [], ch = net.data.paths[HUB]?.change, hub = {};
    if (ch && A !== HUB && B !== HUB) {
      for (const l of net.trains) for (let i = 0; i < l.length; i++) if (l[i].s === HUB) for (let j = i + 1; j < l.length; j++) if (l[j].s === B) { (hub[l[i].p] ??= []).push({ m: l[i].m, arr: l[j].m, out: l[j].p }); break; }
      for (const l of Object.values(hub)) l.sort((x, y) => x.m - y.m);
    }
    for (const l of net.trains) for (let i = 0; i < l.length; i++) if (l[i].s === A) {
      const x = l[i], base = { dep: x.m, platform: x.p }; let met = false;
      for (let j = i + 1; j < l.length; j++) {
        if (l[j].s === B) { out.push({ ...base, arr: l[j].m, out: l[j].p, change: null, pen: 0 }); break; }
        if (ch && l[j].s === HUB && !met) {
          met = true; const p = l[j].p, a = l[j].m;
          for (const [q, list] of Object.entries(hub)) {
            const w = p === q ? { min: 0, steps: [] } : ch[`${p}-${q}`]; if (!w) continue;
            let best = null; for (const n of list) { if (n.m < a + w.min + CHANGE_SLACK + (net.data.ramp ?? 0)) continue; if (best && n.m > best.arr) break; if (!best || n.arr < best.arr) best = n; }
            // a change that needs lifts must save at least 12 minutes to be worth it
            if (best) out.push({ ...base, arr: best.arr, out: best.out, change: { at: HUB, from: p, to: q, way: w, arr: a, dep: best.m }, pen: w.steps.length ? 12 : 0 });
          }
        }
      }
    }
    return out.sort((x, y) => x.dep - y.dep || x.arr - y.arr);
  });
}

/** The latest moment to go in for a train without meeting a closed lift, or -1. */
function goIn(o, dep, t, ramp = 0) {
  let L = dep - o.way.min - 1 - ramp; const last = L;
  for (let k = 0; k < 4; k++) { const c = L >= t && shutAt(o, L, L + o.way.min); if (!c) break; L = c.a - o.way.min; }
  return L < t || last - L > PLATFORM_WAIT || shutAt(o, L, L + o.way.min) ? -1 : L;
}
/** From the street at A to the street at B, leaving at t or later; goes in just in time for the train. */
function trip(net, A, B, t) {
  const key = `${A} ${B} ${t}`; let r = net.trips.get(key); if (r !== undefined) return r;
  const list = rides(net, A, B), ins = net.ins[A], outs = net.outs[B], ramp = net.data.ramp ?? 0; let best = null, lo = 0, hi = list.length; const hit = [];
  const quick = Math.min(...ins.map((o) => o.way.min)); while (lo < hi) { const m = (lo + hi) >> 1; list[m].dep < t + quick + 1 + ramp ? (lo = m + 1) : (hi = m); }
  const met = (c) => { if (!best && !hit.some((x) => x.at === c.at && x.key === c.key)) hit.push(c); };
  for (let i = lo; i < list.length; i++) {
    const x = list[i]; if (best && x.dep >= best.score) break;
    let g = null; for (const o of ins) if (o.p === x.platform) { const L = goIn(o, x.dep, t, ramp); if (L >= 0) { g = { o, L }; break; } if (x.dep - o.way.min - 1 - ramp >= t) o.shut.forEach((c) => x.dep - o.way.min - 1 < c.b && x.dep > c.a && met(c)); }
    if (!g) continue;
    if (x.change?.way.steps.length) { const used = liftsOf(x.change.way), c = net.shut[x.change.at].find((c) => x.change.arr < c.b && x.change.arr + x.change.way.min > c.a && (!c.refs || c.refs.some((r) => used.includes(r)))); if (c) { met(c); continue; } }
    let o = null; for (const q of outs) if (q.p === x.out) { const c = shutAt(q, x.arr, x.arr + q.way.min); if (!c) { o = q; break; } met(c); }
    if (!o) continue;
    const score = x.arr + o.rank + x.pen + g.o.low;
    if (!best || score < best.score || (score === best.score && g.L > best.g.L)) best = { x, g, o, score };
  }
  r = best && { mode: "train", from: A, to: B, leave: best.g.L, dep: best.x.dep, arr: best.x.arr, platform: best.x.platform, outPlatform: best.x.out, change: best.x.change, in: { entrance: best.g.o.e, way: best.g.o.way }, out: { entrance: best.o.e, way: best.o.way },
    end: best.x.arr + best.o.way.min, lifts: best.g.o.lifts + best.o.lifts + (best.x.change ? liftsOf(best.x.change.way).length : 0), waited: best.g.L - t, hit, ...(best.x.far ? { far: best.x.far } : {}) };
  if (net.trips.size > 60000) net.trips.clear();
  net.trips.set(key, r); return r;
}
/** The same for one leg on its own: `trains` from dayTrains(). null when no step-free way is left that day. */
export const leg = (data, trains, date, A, B, t) => { const net = network(data, trains, date); return A !== B && net.usable(A) && net.usable(B) ? trip(net, A, B, t) : null; };

/** The place hasn't confirmed that it opens on this date (a whole month can be given as "2027-03"). */
const unsure = (place, date) => !!place.unsureDates?.some((d) => date.startsWith(d));

/** A place's hours on a date: "HH:MM-HH:MM", null when closed. No hours on file (a street, an open park) = open; the page says they aren't confirmed. */
export function hoursOn(place, date) {
  if (place.closedDates?.includes(date) || unsure(place, date)) return null;
  if (place.openDates?.includes(date)) return Object.values(place.hours).find((x) => x !== "closed");  // open on a holiday that falls on its closed weekday
  if (!place.hours) return "00:00-24:00";
  const h = place.hours[weekday(date)]; return !h || h === "closed" ? null : h;
}

// ---------- streets ----------
const WALK_MAX = { min: 30, m: 1500 };
/** A checked street route between two places or stations from data/walks.json, or null. Routes on which the sources disagree are never used. */
export function street(walks, a, b) { const r = anyStreet(walks, a, b); return r && r.sure !== "conflict" && Number.isFinite(r.min) ? r : null; }
const anyStreet = (walks, a, b) => walks && (walks.places?.[a]?.routes?.[b] ?? walks.places?.[b]?.routes?.[a] ?? walks.between?.[`${a}|${b}`] ?? walks.between?.[`${b}|${a}`]) || null;
/** Minutes from a station to a place: the checked route, or our estimate, never shorter than a doubtful route says. */
const toDoor = (walks, id, s) => { const r = anyStreet(walks, id, s.id); return Math.ceil(!r ? s.walkMin : r.sure === "conflict" ? Math.max(s.walkMin, r.min || 0) : r.min ?? s.walkMin); };
const TOO_STEEP = 8, tooSteep = (r) => (r?.steepest ?? 0) > TOO_STEEP || (r?.over8 ?? 0) > 0, eased = new WeakMap();
/** ask.gentle: the same streets without those known to be steeper than 8%. */
function easy(walks) {
  if (!walks) return walks; if (eased.has(walks)) return eased.get(walks);
  const keepFlat = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, r]) => !tooSteep(r)));
  const w = { ...walks, places: Object.fromEntries(Object.entries(walks.places ?? {}).map(([k, p]) => [k, { ...p, routes: keepFlat(p.routes) }])), between: keepFlat(walks.between) }; eased.set(walks, w); return w;
}
const longer = new WeakMap(), unhurried = (p) => { if (!longer.has(p)) longer.set(p, { ...p, stations: p.stations.map((s) => ({ ...s, walkMin: Math.ceil(s.walkMin * SLOWER) })) }); return longer.get(p); };
const near = (r) => r && r.min <= WALK_MAX.min && r.m <= WALK_MAX.m;
const steep = (r) => (r.over5 ?? 0) * 0.02 + (r.over8 ?? 0) * 0.1;  // minutes a steep route has to save to be chosen

// ---------- the day ----------
const MAX_WAIT = 60;              // never leave someone with more idle time than this until a lift is back
const LUNCH_FROM = 690, LUNCH_TO = 840, LUNCH_BEST = 750, LUNCH_MORE = 30;
const OUTDOOR = new Set(["park", "garden"]), DAYLIGHT = new Set(["park", "garden", "temple"]);
const moreTime = (stay) => Math.min(45, Math.round(stay / 2));  // spare time becomes a longer stay, up to half as long again
const HOME = { id: "home" };

/** `home` is a station, or "me": a point on the street whose walks the caller has put into walks.between ("me|<station or place>"). The day then starts and ends at that door. */
/** Finds the day with the most places, then the easiest one. Knows nothing of dates: dates that look the same share the answer. */
function solve(net, q) {
  const { places, home, walks, fixed, dusk } = q, N = places.length, limit = q.end ?? 1e4, paths = net.data.paths;
  // the stations around a place or the hotel, with the street walk to each
  const around = (x) => {
    const l = [], id = x === HOME ? home : x.id, add = (station, w, route) => net.usable(station.id) && l.push({ station, w, route });
    if (x === HOME) add({ id: home, walkMin: 0 }, 0, null); else for (const s of x.stations) { add(s, toDoor(walks, id, s), street(walks, id, s.id)); }
    if (walks) for (const s of Object.keys(paths)) if (!l.some((o) => o.station.id === s)) { const r = street(walks, id, s); if (near(r) || (r && x === HOME && !paths[home])) add({ id: s, walkMin: Math.ceil(r.min) }, Math.ceil(r.min), r); }
    return l;
  };
  const acc = new Map([HOME, ...places].map((x) => [x, around(x)])), seen = new Map(), num = new Map([HOME, ...places].map((x, i) => [x, i]));
  /** The quickest easy way from door to door, setting off at t or later. A longer street walk or more lifts must earn their place. */
  const travel = (X, Y, t) => {
    const key = (num.get(X) * 8 + num.get(Y)) * 4096 + t; let r = seen.get(key); if (r !== undefined) return r;
    r = null; const hit = [], take = (o) => { if (!r || o.score < r.score) r = o; };
    const w = street(walks, X === HOME ? home : X.id, Y === HOME ? home : Y.id);
    if (near(w)) { const min = Math.ceil(w.min), from = X === HOME ? home : X.id, to = Y === HOME ? home : Y.id; take({ leave: t, arr: t + min, walk: min, lifts: 0, score: t + min * 1.5 + steep(w), leg: { mode: "walk", from, to, leave: t, end: t + min, m: w.m, min, sure: w.sure, route: w, waited: 0, hit: [] } }); }
    for (const a of acc.get(X)) for (const b of acc.get(Y)) {
      const s = (a.w + b.w) * 0.5 + (a.route ? steep(a.route) : 0) + (b.route ? steep(b.route) : 0);
      if (a.station.id === b.station.id) { take({ leave: t, arr: t + a.w + b.w, walk: a.w + b.w, lifts: 0, score: t + a.w + b.w + s, leg: null, from: a, to: b }); continue; }
      const l = trip(net, a.station.id, b.station.id, t + a.w); if (!l) continue; hit.push(...l.hit);
      take({ leave: l.leave - a.w, arr: l.end + b.w, walk: a.w + b.w, lifts: l.lifts, score: l.end + b.w + s + l.lifts * 2, leg: l, from: a, to: b });
    }
    if (r) r.hit = r.leg?.hit?.length ? r.leg.hit : []; seen.set(key, r); return r;
  };
  let gap = 0;  // the idle time the last step would have meant
  /** One more place (or the way home) after `n`, with lunch after the last place, before this one, or not here. null = can't be done. */
  const step = (n, place, mode, extra = 0, lx = 0, relieve = true) => {
    gap = 0; let ready = n.t, lunch = null, idle = 0; const atHome = !n.place;
    if (mode === "after") { const L = Math.max(ready, LUNCH_FROM); if (L > LUNCH_TO || L - ready > 20) return null; idle = L - ready; lunch = { at: L, min: LUNCH + lx, when: "after", place: n.place }; ready = L + lunch.min; }
    let r = travel(n.place ?? HOME, place, ready); if (!r) return null;
    const [o, c, last] = place === HOME ? [0, limit, limit] : place.win;
    if (mode !== "before") for (let k = 0; k < 3 && r.arr < o; k++) { const x = travel(n.place ?? HOME, place, ready + o - r.arr + (r.leave - ready)); if (!x || x.arr > o + 15) break; r = x; }  // don't arrive before it opens
    idle += r.leave - ready; let a = r.arr;
    if (mode === "before") { const L = Math.max(a, LUNCH_FROM); if (L > LUNCH_TO || L - a > 20) return null; lunch = { at: L, min: LUNCH + lx, when: "before", place }; a = L + lunch.min; }
    const door = Math.max(0, o - a), wait = (atHome ? 0 : idle) + door; a += door;
    if (door > MAX_WAIT) return null;
    if (wait > MAX_WAIT) { gap = wait; return relieve ? stretch(n, place, mode, extra, lx) : null; }
    if (a > last) return null;
    const stay = place === HOME ? 0 : place.stay, b = a + stay + extra; if (b > c) return null;
    const late = atHome ? r.leave - n.t : n.late; let pen = n.pen + r.walk * 0.5 + r.lifts;
    if (place.dusk && b > dusk - 30) pen += (b - dusk + 30) * (b > dusk ? 1.5 : 0.7);
    if (lunch) pen += Math.max(0, Math.abs(lunch.at - LUNCH_BEST) - 45) * 0.5 + (mode === "before" ? 12 : 0);
    return { up: n, place, mode, extra, lx, r, a, b, t: b, stay, lunch, had: n.had || !!lunch, late, left: atHome ? r.leave : n.left, wait: atHome ? door : wait, idle: n.idle + (atHome ? door : wait) + extra + lx, pen, n: n.n + (place !== HOME) };
  };
  /** Turns a long idle time into a longer lunch and longer stays, from the last place back; null when that isn't enough. */
  const stretch = (n, place, mode, extra, lx) => {
    let seq = []; for (let x = n; x.place; x = x.up) seq.unshift({ place: x.place, mode: x.mode, extra: x.extra, lx: x.lx });
    const play = (s) => { let x = q.root; for (const y of s) { x = step(x, y.place, y.mode, y.extra, y.lx, false); if (!x) return null; } return x; };
    let need = gap - MAX_WAIT; const rooms = [];
    if (mode) rooms.push([seq.length, "lx", LUNCH_MORE - lx]);
    for (let i = seq.length - 1; i >= 0; i--) { rooms.push([i, "extra", moreTime(seq[i].place.stay) - seq[i].extra]); if (seq[i].mode) rooms.push([i, "lx", LUNCH_MORE - seq[i].lx]); }
    if (rooms.reduce((s, x) => s + x[2], 0) < need) return null;
    for (const [i, k, room] of rooms) for (const f of [1, 0.5, 0.25]) {
      const add = Math.ceil(Math.min(room, need) * f); if (add <= 0) break;
      const s = seq.map((x) => ({ ...x })); let l = lx; if (i === seq.length) l += add; else s[i][k] += add;
      const at = play(s); if (!at) continue; const done = step(at, place, mode, extra, l, false); if (done) return done;
      if (gap && gap - MAX_WAIT < need) { seq = s; lx = l; need = gap - MAX_WAIT; break; }
    }
    return null;
  };
  let best = null, floor = 0;
  const finish = (n) => { for (const mode of n.had ? [""] : ["", "after"]) {
    const h = step(n, HOME, mode); if (!h || h.n <= floor) continue;
    const cost = h.b + h.idle * 0.5 + h.pen + h.late * 0.3 + (!h.had && h.left - q.root.pen <= 735 && h.b > 810 ? 150 : 0);
    if (!best || h.n > best.n || (h.n === best.n && cost < best.cost - 1e-6)) best = { h, n: h.n, cost };
  } };
  const go = (n, used, at) => { for (let i = 0; i < N; i++) {
    if (used & (1 << i) || (fixed && i < at)) continue;
    for (const mode of n.had ? [""] : n.place ? ["", "after", "before"] : ["", "before"]) {
      const x = step(n, places[i], mode); if (!x) continue;
      if (best?.n === N && x.t + x.pen + x.idle * 0.5 >= best.cost) continue;
      if (!best || x.n >= best.n) finish(x);
      if (x.n < N) go(x, used | (1 << i), i + 1);
    }
  } };
  const from = (start) => { q.root = { place: null, t: start, n: 0, idle: 0, pen: start - q.start, late: 0, left: start, had: false }; go(q.root, 0, 0); };
  from(q.start);
  // a lift closure can make an early start end in a trap: leaving the hotel a little later may save a place
  if (net.sig && N) for (let s = 30; s <= 120 && (!best || best.n < N); s += 30) { floor = best?.n ?? 0; from(q.start + s); }
  return best;
}

/** The hours in which a visit makes sense: the opening hours, daylight for parks and gardens, 10:00-19:00 for a street with no hours on file. */
function visitHours(place, hours, dusk, fixed) {
  const [o, c] = hours.split("-").map(mins), end = c <= o ? c + 1440 : c, out = OUTDOOR.has(place.type), open = !place.hours && !out;
  return [open ? 600 : o, Math.min(end, LIMIT, out && !fixed ? dusk : LIMIT, open ? (fixed ? 1260 : 1140) : LIMIT), place.lastEntry ? mins(place.lastEntry) : 1440];
}

/** The best day for up to 5 places, or the visitor's own order with order: "fixed". Nothing is left out without a reason in `out`:
 *  `gentle: true` leaves out streets known to be steeper than 8%. `slow` and `ramp` leave more time (paced). `why` is closed-day, unsure-day, no-path, steep (only with gentle) or no-fit; for no-fit `because` is lift (with the closure), hours (opening hours or daylight) or time. */
export function planDay(data_, tt, ask_) {
  const data = paced(data_, ask_), ask = ask_.slow ? { ...ask_, walks: slower(ask_.walks ?? null), places: ask_.places.map(unhurried) } : ask_;
  const { date, start = "09:30", home, order = "best", stay = {}, end, escalators = null, gentle = false } = ask, walks = gentle ? easy(ask.walks ?? null) : ask.walks ?? null;
  const places = gentle ? ask.places.map((p) => ({ ...p, stations: p.stations.filter((s) => !tooSteep(anyStreet(ask.walks, p.id, s.id))) })) : ask.places;
  const trains = dayTrains(tt, date), net = network(data, trains, date, escalators), set = sunset(date), dusk = Math.floor(set / 10) * 10, fixed = order === "fixed";
  const reach = (p) => p.stations.some((s) => net.usable(s.id)) || Object.keys(data.paths).some((s) => net.usable(s) && near(street(walks, p.id, s))) || near(street(walks, p.id, home));
  const possible = places.filter((p) => hoursOn(p, date) && reach(p)), out = places.filter((p) => !possible.includes(p)).map((p) => ({ place: p, why: !reach(p) ? (gentle && ask.places.find((q) => q.id === p.id).stations.length > p.stations.length ? "steep" : "no-path") : unsure(p, date) ? "unsure-day" : "closed-day" }));
  const run = (net, list) => {
    const x = list.map((p) => ({ id: p.id, stations: p.stations, type: p.type, stay: stay[p.id] ?? p.visitMin, dusk: DAYLIGHT.has(p.type), win: visitHours(p, hoursOn(p, date), dusk, fixed) }));
    const key = `day ${net.id} ${idOf(walks)} ${fixed} ${start} ${end} ${home} ${dusk} ${x.map((p) => `${p.id} ${p.stay} ${p.dusk} ${p.win} ${p.stations.map((s) => s.id + s.walkMin)}`).join("|")}`;
    return keep(data.paths, key, () => solve(net, { places: x, home, walks, fixed, dusk, start: mins(start), end: end && mins(end) }));
  };
  const best = run(net, possible), byId = new Map(possible.map((p) => [p.id, p])), chain = []; for (let x = best?.h; x?.place; x = x.up) chain.unshift(x);
  const stops = [], h = chain.at(-1), day = { stops, back: null, end: h ? h.b : mins(start), cost: best?.cost ?? 0, hit: [], spare: 0, lunch: null, late: 0, left: mins(start), first: null, sunset: set, date, home, start, order };
  chain.forEach((x, i) => {
    const s = stops.at(-1), r = x.r; if (!i) { day.left = r.leave; day.first = r.from?.station?.id ?? null; }
    if (s) { s.back = s.b + (x.mode === "after" ? x.lunch.at - s.b + x.lunch.min : 0) + (r.from?.w ?? 0); s.depart = r.from?.station ?? null; s.leaveAt = r.leave; s.spare = s.extra + x.wait + (x.mode === "after" ? x.lx : 0); if (x.mode === "after") s.lunch = x.lunch.at; } else if (r.leave > mins(start) + 15) day.late = r.leave - mins(start);
    if (x.lunch) day.lunch = { at: x.lunch.at, min: x.lunch.min, when: x.mode, place: x.lunch.place.id };
    day.hit.push(...r.hit.map((c) => ({ ...c, place: x.place.id }))); day.spare += x.wait + x.extra + x.lx;
    if (x.place === HOME) { day.back = r.leg; return; }
    const place = byId.get(x.place.id), st = r.to?.station ?? place.stations.find((s) => net.usable(s.id)) ?? place.stations[0];
    stops.push({ place, station: st, leg: r.leg, walk: r.walk && !r.leg ? r.walk : r.to?.w ?? r.walk, a: x.a, b: x.b, stay: x.stay, extra: x.extra, spare: 0, back: x.b, depart: null, leaveAt: x.b, ...(x.mode === "before" ? { lunch: x.lunch.at } : {}), ...(OUTDOOR.has(place.type) && x.b > set ? { dark: true } : {}) });
  });
  const lost = possible.filter((p) => !stops.some((s) => s.place === p));
  if (lost.length) {
    const free = net.sig ? run(network({ ...data, closures: NONE }, trains, date, escalators), possible) : null, kept = new Set(); for (let x = free?.h; x?.place; x = x.up) kept.add(x.place.id);
    for (const p of lost) {
      if (kept.has(p.id)) { const c = [...p.stations.map((s) => s.id), home].flatMap((s) => net.shut[s] ?? [])[0] ?? Object.values(net.shut).flat()[0]; out.push({ place: p, why: "no-fit", because: "lift", closure: c }); }
      else out.push({ place: p, why: "no-fit", because: run(net, [p]) ? "time" : "hours" });
    }
  }
  return { ...day, out };
}
const NONE = [];

const trainLegs = (plan) => [...plan.stops.map((s, i) => ({ l: s.leg, i })), { l: plan.back, i: plan.stops.length }].filter((x) => x.l && x.l.mode !== "walk");
/** The same day with every lift open: what the closures changed, place by place. `did`: earlier, later, station, entrance, retimed or dropped. */
export function explain(data, tt, ask, plan) {
  data = paced(data, ask);
  const open = planDay({ ...data, closures: NONE }, tt, ask), changes = [], done = new Set();
  if (!data.months.includes(ask.date.slice(0, 7))) return { open, changes };
  const add = (station, closure, was) => {
    const id = was?.place.id ?? station; if (done.has(id)) return; done.add(id);
    const now = was && plan.stops.find((x) => x.place.id === was.place.id), i = was && open.stops.indexOf(was), j = now ? plan.stops.indexOf(now) : -1;
    const did = !was ? "retimed" : !now ? "dropped" : j !== i || Math.abs(now.a - was.a) >= 10 ? (now.a > was.a ? "later" : now.a < was.a ? "earlier" : "retimed") : now.station.id !== was.station.id ? "station" : now.leg?.out?.entrance !== was.leg?.out?.entrance ? "entrance" : "retimed";
    changes.push({ station, closure, place: was?.place ?? null, did, was: was ?? null, now: now ?? null, order: was ? [i, j] : null });
  };
  for (const { l, i } of trainLegs(open)) for (const [slug, way, a, stop] of [[l.from, l.in.way, l.leave, open.stops[i - 1]], [l.to, l.out.way, l.arr, open.stops[i]], ...(l.change ? [[l.change.at, l.change.way, l.change.arr, open.stops[i]]] : [])]) {
    const c = blocks(data, slug, ask.date, way, a, a + way.min); if (!c) continue;
    // everything that used this station in the open day is affected, not only the visit that met the closed hours
    const there = open.stops.filter((s) => s === stop || s.station.id === slug); there.length ? there.forEach((s) => add(slug, c, s)) : add(slug, c, null);
  }
  if (changes.length) for (const s of open.stops) if (!plan.stops.some((x) => x.place.id === s.place.id)) add(changes[0].station, changes[0].closure, s);
  return { open, changes };
}

/** What the closures do to one day on many dates: same, moved, lost, closed-day (a place is shut that day) or unknown (dates not published). */
export function impact(data, tt, ask, dates) {
  return dates.map((date) => {
    const q = { ...ask, date }, plan = planDay(data, tt, q), known = data.months.includes(date.slice(0, 7)), { open, changes } = known ? explain(data, tt, q, plan) : { changes: [] };
    const lost = known ? open.stops.filter((s) => !plan.stops.some((x) => x.place.id === s.place.id)).map((s) => s.place.id) : [], shut = plan.out.filter((o) => o.why === "closed-day" || o.why === "unsure-day").map((o) => o.place.id);
    return { date, state: !known ? "unknown" : lost.length ? "lost" : shut.length ? "closed-day" : changes.length ? "moved" : "same", home: plan.end, late: plan.late, lost, shut, out: plan.out.map((o) => o.place.id), order: plan.stops.map((s) => s.place.id), changes };
  });
}

/** Up to 3 other places that do fit the day where `placeId` stood or was meant to stand: same kind first, then the easiest day.
 *  Candidates come from ask.pool, or data.places. */
export function swaps(data, tt, ask, placeId, max = 3) {
  const i = ask.places.findIndex((p) => p.id === placeId), old = ask.places[i], pool = ask.pool ?? data.places ?? [], found = [];
  for (const p of pool) {
    if (ask.places.some((x) => x.id === p.id) || !hoursOn(p, ask.date)) continue;
    const places = ask.places.map((x, k) => (k === i ? p : x)), plan = planDay(data, tt, { ...ask, places }); if (!plan.stops.some((s) => s.place.id === p.id)) continue;
    const others = plan.stops.length - 1, access = { "step-free": 0, partly: 25 }[p.access?.status] ?? 40;
    found.push({ place: p, plan, rank: plan.cost + access - others * 1000 - (old && p.type === old.type ? 40 : 0) });
  }
  return found.sort((x, y) => x.rank - y.rank).slice(0, max).map(({ place, plan }) => ({ place, plan }));
}

/** When a place is lost: the nearest other start time today, and the nearest of `dates`, on which every place that can open fits. */
export function repairs(data, tt, ask, dates = []) {
  const n = ask.places.length, t0 = mins(ask.start ?? "09:30"), fits = (q) => { const p = planDay(data, tt, { ...ask, ...q }); return p.stops.length === n && !p.late ? p : null; }, res = { start: null, date: null };
  for (let d = 30; d <= 240 && !res.start; d += 30) for (const t of [t0 - d, t0 + d]) if (!res.start && t >= 480 && t <= 780) { const plan = fits({ start: clock(t) }); if (plan) res.start = { start: clock(t), plan }; }
  const far = (d) => Math.abs(Date.parse(d) - Date.parse(ask.date));
  for (const date of dates.filter((d) => d !== ask.date && data.months.includes(d.slice(0, 7))).sort((x, y) => far(x) - far(y))) { const plan = fits({ date }); if (plan) { res.date = { date, plan }; break; } }
  return res;
}

/** For someone at a station now: the next trains they can still reach without stairs, by platform, and which stations let them out.
 *  `closure` + `until` when no way in is open at this minute. After midnight and before 03:00 the evening's timetable still counts. */
export function nextTrains(data, tt, station, date, minute, { count = 3, escalators = null } = {}) {
  if (minute < 180) { date = new Date(Date.parse(`${date}T00:00:00Z`) - 864e5).toISOString().slice(0, 10); minute += 1440; }
  const trains = dayTrains(tt, date), net = network(data, trains, date, escalators), ins = net.ins[station] ?? [], res = { station, date, minute, state: ins.length ? stationState(data, station, date) : "no-path", closure: null, until: null, platforms: [] };
  if (!ins.length) return res;
  const now = ins.map((o) => shutAt(o, minute, minute + o.way.min)); if (now.every(Boolean)) { res.closure = now.reduce((a, b) => (b.b < a.b ? b : a)); res.until = res.closure.b < 1440 ? res.closure.b : null; }
  const by = new Map();
  for (const l of trains) l.forEach((x, i) => {
    if (x.s !== station || x.m <= minute || i === l.length - 1) return;
    let g = null; for (const o of ins) if (o.p === x.p) { const L = goIn(o, x.m, minute); if (L >= 0) { g = { o, L }; break; } } if (!g) return;
    const stops = l.slice(i + 1).map((y) => ({ id: y.s, m: y.m, platform: y.p, open: (net.outs[y.s] ?? []).some((o) => o.p === y.p && !shutAt(o, y.m, y.m + o.way.min)) }));
    (by.get(x.p) ?? by.set(x.p, []).get(x.p)).push({ dep: x.m, leave: g.L, entrance: g.o.e, way: g.o.way, stops });
  });
  res.platforms = [...by].map(([platform, l]) => ({ platform, trains: l.sort((x, y) => x.dep - y.dep).slice(0, count) })).sort((x, y) => x.platform - y.platform);
  return res;
}

/** The platforms of a station in groups you can move within on the level: two platforms belong together only when every way up starts with the same lift.
 *  Roppongi has one platform above the other and Tochomae has two islands, so there the other platform is out of reach when the lift is shut. */
export function islands(data, station) {
  const by = new Map(), ways = Object.values(data.paths[station]?.ways ?? {});
  for (const p of [...new Set(ways.flatMap((w) => Object.keys(w.out)))].sort((a, b) => a - b)) { const k = ways.map((w) => { const x = w.out[p]?.steps.find((y) => y.k === "lift"); return x ? `${x.ref} ${x.from}` : `own ${p}`; }).join("|"); (by.get(k) ?? by.set(k, []).get(k)).push(p); }
  return [...by.values()];
}

/** Someone on a platform whose elevator is shut: for each group of platforms, the first train from there to another station with an open way up. [{platforms, train: {dep, platform, to, arr} or null}] */
export function escape(data, tt, station, date, minute) {
  const trains = dayTrains(tt, date), net = network(data, trains, date);
  return islands(data, station).map((platforms) => {
    let best = null;
    for (const l of trains) { const i = l.findIndex((x) => x.s === station && x.m > minute && platforms.includes(String(x.p))); if (i < 0 || (best && l[i].m > best.arr)) continue; const y = l.slice(i + 1).find((q) => q.s !== station && (net.outs[q.s] ?? []).some((o) => o.p === q.p && !o.low && !shutAt(o, q.m, q.m + o.way.min))); if (y && (!best || y.m < best.arr)) best = { dep: l[i].m, platform: l[i].p, to: y.s, arr: y.m }; }
    return { platforms, train: best };
  });
}

/** Lifts a plan uses that are not in the Toei list (run by a building or another operator): their closures are not published there. */
export function unlisted(data, legs) {
  const out = new Set();
  for (const l of legs) if (l && l.mode !== "walk") for (const [slug, way] of [[l.from, l.in.way], [l.to, l.out.way], ...(l.change ? [[l.change.at, l.change.way]] : [])])
    for (const r of liftsOf(way)) { const l = at_(data, slug).lifts.find((x) => x.ref === r); if (!l?.official.length && !l?.also?.length) out.add(slug); }
  return [...out];
}
