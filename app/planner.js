// Tokyo Step-Free planning engine. Pure functions, no DOM, no network: the page and the tests use the same file.
// A day = the order, times, stations and entrances that let someone who can't use stairs see their places, given the lifts that are
// closed on that date. Every claim comes from the data; where the data is silent the state says so and the plan never leans on it.

export const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
const DOW = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const weekday = (date) => DOW[new Date(`${date}T00:00:00Z`).getUTCDay()];
const LUNCH = 60, CHANGE_SLACK = 2, LIMIT = 22 * 60;

const OVERRUN = 30;  // Toei warns that an inspection can run past its hours: no plan uses the lift in the first half hour after
/** Which lifts are closed on the date at one station: [{lift, from, to, refs}]; refs = null when we can't say which lift it is. */
export function closedLifts(data, slug, date) {
  const st = data.paths[slug];
  return data.closures.filter((c) => c.code === st.code && c.date === date).map((c) => {
    const refs = st.lifts.filter((l) => l.official.includes(c.key)).map((l) => l.ref);
    return { ...c, a: mins(c.from), b: mins(c.to) + OVERRUN, refs: refs.length ? refs : null };
  });
}

/** Works without an end date (blank in the official file) in the date's month. */
const longWorks = (data, slug, date) => data.closures.filter((c) => c.code === data.paths[slug].code && !c.date && c.month === date.slice(0, 7));

/** "no-path" | "not-published" | "closed" | "ok" for a station on a date. Never "ok" because something is missing. */
export function stationState(data, slug, date) {
  const st = data.paths[slug];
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
  return closedLifts(data, slug, date).filter((c) => from < c.b && to > c.a && (c.refs ? c.refs.some((r) => used.includes(r)) : c.route !== false)).sort((x, y) => y.b - x.b)[0] ?? null;
}

/** Service ids that run on the date (weekday, Saturday, Sunday and holiday timetables with their exceptions). */
export function services(tt, date) {
  const d = date.replaceAll("-", ""), i = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const on = new Set(tt.calendar.filter(([, days, a, b]) => days[i] && d >= a && d <= b).map(([s]) => s));
  for (const [s, day, type] of tt.exceptions) if (day === d) type === "1" ? on.add(s) : on.delete(s);
  return on;
}
/** The day's trains, each as [{s, p, m}] at our stations. */
export function dayTrains(tt, date) {
  const out = [];
  for (const s of services(tt, date)) for (const t of tt.trains[s] ?? []) {
    const l = []; for (let i = 0; i < t.length; i += 3) l.push({ s: tt.order[t[i]], p: String(t[i + 1]), m: t[i + 2] });
    out.push(l);
  }
  return out;
}

/** Ways by train from A to B: for each boarding and arriving platform, the next departures after `ready(platform)`. */
function rides(trains, A, B, ready, data, date) {
  const found = [];
  const from = (S, r, visit) => trains.forEach((l) => l.forEach((x, i) => { if (x.s === S && x.m >= r(x.p)) visit(l, i, x); }));
  from(A, ready, (l, i, x) => { for (let j = i + 1; j < l.length; j++) if (l[j].s === B) { found.push({ dep: x.m, arr: l[j].m, platform: x.p, out: l[j].p, change: null }); break; } });
  // one change at Tochomae, where the loop meets the line's end
  const hub = "tochomae", ch = data.paths[hub]?.change;
  if (ch && A !== hub && B !== hub) {
    const first = {};
    from(A, ready, (l, i, x) => { for (let j = i + 1; j < l.length; j++) { if (l[j].s === B) break; if (l[j].s === hub) { const k = l[j].p; if (!first[k] || l[j].m < first[k].arr) first[k] = { dep: x.m, arr: l[j].m, platform: x.p }; break; } } });
    for (const [p, a] of Object.entries(first)) for (const q of ["1", "2", "3", "4"]) {
      const w = p === q ? { min: 0, steps: [] } : ch[`${p}-${q}`]; if (!w || blocks(data, hub, date, w, a.arr, a.arr + w.min)) continue;
      const t0 = a.arr + w.min + CHANGE_SLACK; let best = null;
      for (const l of trains) for (let i = 0; i < l.length; i++) if (l[i].s === hub && l[i].p === q && l[i].m >= t0) for (let j = i + 1; j < l.length; j++) if (l[j].s === B) { if (!best || l[j].m < best.arr) best = { m: l[i].m, arr: l[j].m, out: l[j].p }; break; }
      if (best) found.push({ dep: a.dep, arr: best.arr, platform: a.platform, out: best.out, change: { at: hub, from: p, to: q, way: w, arr: a.arr, dep: best.m } });
    }
  }
  // a change that needs lifts must save at least 12 minutes to be worth it
  const cost = (r) => r.arr + (r.change?.way.steps.length ? 12 : 0);
  return found.sort((x, y) => cost(x) - cost(y) || y.dep - x.dep);
}

/** The level where a way meets the outside: below 0 it starts in an underground passage, and how to get there from the street isn't in the data. */
export const startLevel = (w) => { const l = Object.values(w.in)[0].steps.find((s) => s.k === "lift"); return l ? l.from : 0; };
const BELOW = 60;  // such an entrance is used only when no street-level one is open
const entrances = (data, slug) => Object.entries(data.paths[slug].ways);
/** From the street at A to the street at B, leaving at t or later. Waits out a closed lift, and says which one. */
export function leg(data, trains, date, A, B, t) {
  let now = t; const hit = [];
  for (let guard = 0; guard < 6 && now < 25 * 60; guard++) {
    const start = {}; let late = null;
    for (const [e, w] of entrances(data, A)) for (const [p, way] of Object.entries(w.in)) {
      const c = blocks(data, A, date, way, now, now + way.min);
      if (c) { if (!late || c.b < late.b) late = { ...c, at: A }; continue; }
      const rank = way.min + (startLevel(w) < 0 ? BELOW : 0); if (!start[p] || rank < start[p].rank) start[p] = { e, way, rank };
    }
    if (!Object.keys(start).length) { if (!late) return null; hit.push(late); now = late.b; continue; }
    let wall = null;
    for (const r of rides(trains, A, B, (p) => (start[p] ? now + start[p].way.min + 1 : Infinity), data, date).slice(0, 12)) {
      const outs = entrances(data, B).map(([e, w]) => ({ e, way: w.out[r.out], low: startLevel(w) < 0 ? BELOW : 0 })).filter((o) => o.way).sort((x, y) => x.way.min + x.low - y.way.min - y.low);
      const ok = outs.find((o) => { const c = blocks(data, B, date, o.way, r.arr, r.arr + o.way.min); if (c && (!wall || c.b < wall.b)) wall = { ...c, at: B, arr: r.arr }; return !c; });
      if (ok) {  // no waiting on a platform: leave the street just in time for this train, if the lifts are open then too
        const just = r.dep - start[r.platform].way.min - 1; if (just > now && !blocks(data, A, date, start[r.platform].way, just, r.dep)) now = just;
      }
      if (ok) return { from: A, to: B, leave: now, dep: r.dep, arr: r.arr, platform: r.platform, outPlatform: r.out, change: r.change, in: { entrance: start[r.platform].e, way: start[r.platform].way }, out: { entrance: ok.e, way: ok.way }, end: r.arr + ok.way.min, waited: now - t, hit };
    }
    if (!wall) return null;  // no train
    hit.push(wall); now += Math.max(5, wall.b - wall.arr);  // set off later, so the lift is back when the train arrives
  }
  return null;
}

/** The place hasn't confirmed that it opens on this date (a whole month can be given as "2027-03"). */
const unsure = (place, date) => !!place.unsureDates?.some((d) => date.startsWith(d));

/** A place's hours on a date: "HH:MM-HH:MM", null when closed. No hours on file (a street, an open park) = open; the page says they aren't confirmed. */
export function hoursOn(place, date) {
  if (place.closedDates?.includes(date) || unsure(place, date)) return null;
  if (place.openDates?.includes(date)) return Object.values(place.hours).find((x) => x !== "closed");  // open on a holiday that falls on its closed weekday
  if (!place.hours) return "00:00-24:00";
  const h = place.hours[weekday(date)]; return !h || h === "closed" ? null : h;
}

const MAX_WAIT = 60;  // never leave someone at a station for longer than this until a lift is back: another order, or one place less
/** One order of places -> a timed day, or null when it can't be done. */
function simulate(data, trains, date, home, start, order) {
  let t = start, at = home, lunch = false, wait = 0; const stops = [], hit = [];
  for (const { place, station } of order) {
    let l = null;
    if (station.id !== at) { l = leg(data, trains, date, at, station.id, t); if (!l || l.waited > MAX_WAIT) return null; wait += l.waited; hit.push(...l.hit.map((c) => ({ ...c, place: place.id }))); t = l.end; }
    const walk = station.walkMin + (l ? 0 : stops.at(-1)?.station.walkMin ?? 0); t += walk;
    if (!lunch && t >= 12 * 60 + 30 && stops.length) { lunch = true; stops.at(-1).lunch = t; t += LUNCH; }
    const h = hoursOn(place, date); if (!h) return null;
    const [o, c] = h.split("-").map(mins), close = c <= o ? c + 1440 : c, last = place.lastEntry ? mins(place.lastEntry) : 1440;
    if (t < o) { wait += o - t; t = o; }
    if (t > last || t + place.visitMin > close || t + place.visitMin > LIMIT) return null;
    stops.push({ place, station, leg: l, walk, a: t, b: t + place.visitMin });
    t += place.visitMin; at = station.id;
    if (!lunch && t >= 11 * 60 + 45 && t <= 14 * 60 && stops.length < order.length) { lunch = true; stops.at(-1).lunch = t; t += LUNCH; }
    t += station.walkMin; stops.at(-1).back = t;
  }
  const back = at === home ? null : leg(data, trains, date, at, home, t);
  if (at !== home && (!back || back.waited > MAX_WAIT)) return null;
  if (back) { wait += back.waited; hit.push(...back.hit.map((c) => ({ ...c, place: "home" }))); }
  const far = order.reduce((s, x) => s + x.station.walkMin - x.place.stations[0].walkMin, 0);
  return { stops, back, end: back ? back.end : t, cost: (back ? back.end : t) + wait * 1.2 + far * 2, hit };
}

const perms = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
const combos = (places, usable) => places.reduce((acc, p) => acc.flatMap((a) => p.stations.filter((s) => usable(s.id)).slice(0, 2).map((s) => [...a, { place: p, station: s }])), [[]]);

/** The best day for up to 5 places: every order and station choice is tried; if all can't fit, the fewest are left out. */
export function planDay(data, tt, { date, start = "09:30", home, places }) {
  const trains = dayTrains(tt, date), usable = (id) => Object.keys(data.paths[id]?.ways ?? {}).length > 0;
  const possible = places.filter((p) => hoursOn(p, date) && p.stations.some((s) => usable(s.id)));
  const out = places.filter((p) => !possible.includes(p)).map((p) => ({ place: p, why: p.stations.some((s) => usable(s.id)) ? (unsure(p, date) ? "unsure-day" : "closed-day") : "no-path" }));
  for (let n = possible.length; n > 0; n--) {
    let best = null;
    const pick = (i, set) => {
      if (set.length === n) { for (const c of combos(set, usable)) for (const o of perms(c)) { const r = simulate(data, trains, date, home, mins(start), o); if (r && (!best || r.cost < best.cost)) best = { ...r, set }; } return; }
      for (let k = i; k < possible.length; k++) pick(k + 1, [...set, possible[k]]);
    };
    pick(0, []);
    if (best) return { ...best, date, home, start, out: [...out, ...possible.filter((p) => !best.set.includes(p)).map((p) => ({ place: p, why: "no-fit" }))] };
  }
  return { stops: [], back: null, end: mins(start), hit: [], date, home, start, out: [...out, ...possible.map((p) => ({ place: p, why: "no-fit" }))] };
}

/** The same day with every lift open: what the plan would be without the closures, to show what they changed and why. */
export function explain(data, tt, ask, plan) {
  const open = planDay({ ...data, closures: [] }, tt, ask), changes = [];
  const here = data.months.includes(ask.date.slice(0, 7)) ? open.stops.concat(open.back ? [{ leg: open.back, place: null }] : []) : [];
  const seen = new Set();
  for (const s of here) {
    if (!s.leg) continue;
    for (const [slug, way, a] of [[s.leg.from, s.leg.in.way, s.leg.leave], [s.leg.to, s.leg.out.way, s.leg.arr], ...(s.leg.change ? [[s.leg.change.at, s.leg.change.way, s.leg.change.arr]] : [])]) {
      const c = blocks(data, slug, ask.date, way, a, a + way.min), k = `${slug}`;
      if (!c || seen.has(k)) continue; seen.add(k);
      // the place this station serves in the open day
      const hitPlace = slug === s.leg.to ? s.place : open.stops[open.stops.indexOf(s) - 1]?.place ?? open.stops.at(-1)?.place ?? null;
      const now = hitPlace && plan.stops.find((x) => x.place.id === hitPlace.id), was = hitPlace && open.stops.find((x) => x.place.id === hitPlace.id);
      const did = !hitPlace ? "retimed" : !now ? "dropped" : now.station.id !== was.station.id ? "station" : plan.stops.indexOf(now) !== open.stops.indexOf(was) || Math.abs(now.a - was.a) >= 10 ? (now.a > was.a ? "later" : "earlier") : "entrance";
      changes.push({ station: slug, closure: c, place: hitPlace, did, was, now });
    }
  }
  return { open, changes };
}

/** Lifts a plan uses that are not in the Toei list (run by a building or another operator): their closures are not published there. */
export function unlisted(data, legs) {
  const out = new Set();
  for (const l of legs) for (const [slug, way] of [[l.from, l.in.way], [l.to, l.out.way], ...(l.change ? [[l.change.at, l.change.way]] : [])])
    for (const r of liftsOf(way)) if (!data.paths[slug].lifts.find((x) => x.ref === r).official.length) out.add(slug);
  return [...out];
}
