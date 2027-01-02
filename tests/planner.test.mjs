import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closedLifts, planDay, explain, impact, swaps, repairs, nextTrains, stationState, leg, dayTrains, blocks, services, mins, clock, sunset, street, hoursOn, escape, islands } from "../app/planner.js";
const J = (n, dir = "../app/data") => JSON.parse(readFileSync(new URL(`${dir}/${n}.json`, import.meta.url)));
const st = J("stations"), cl = J("closures"), tt = J("trains"), pl = J("places"), esc = J("escalators"), walks = J("walks", "fixtures");
const data = { paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months }, by = new Map(pl.places.map((p) => [p.id, p]));
const all = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, "09:00-21:00"]));
const P = (id, stations, visitMin = 75) => ({ id, name: id, stations: stations.map(([i, w]) => ({ id: i, walkMin: w })), visitMin, hours: all, lastEntry: null });
const day = { start: "09:30", home: "shinjuku-nishiguchi", places: [P("garden", [["daimon", 10]]), P("market", [["ueno-okachimachi", 5]]), P("tower", [["akabanebashi", 6]])] };
const homes = Object.keys(st.paths).filter((k) => Object.keys(st.paths[k].ways).length), jan = Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);
const ready = (id, date, start = "09:30", home = "shinjuku-nishiguchi", more = {}) => ({ date, start, home, places: pl.days.find((d) => d.id === id).places.map((i) => by.get(i)), ...more });
const ids = (p) => p.stops.map((s) => s.place.id);

/** Everything a plan promises, checked from the outside. Lift hours are read from the closure list itself, not through the engine. */
function honest(plan, ask) {
  const tag = `${ask.date} ${ask.start} ${ask.home} ${ask.places.map((p) => p.id)}: ${plan.stops.map((s) => `${s.place.id} ${clock(s.a)}-${clock(s.b)}`)}`, legs = [...plan.stops.map((s) => s.leg), plan.back].filter(Boolean);
  assert.deepEqual([...ids(plan), ...plan.out.map((o) => o.place.id)].sort(), ask.places.map((p) => p.id).sort(), `silent deletion ${tag}`);
  for (const o of plan.out) assert.ok(["closed-day", "unsure-day", "no-path", "no-fit"].includes(o.why) && (o.why !== "no-fit" || ["lift", "hours", "time"].includes(o.because)) && (o.because !== "lift" || o.closure?.from), `no reason ${tag}`);
  for (const l of legs) if (l.mode === "train") for (const [slug, way, a] of [[l.from, l.in.way, l.leave], [l.to, l.out.way, l.arr], ...(l.change ? [[l.change.at, l.change.way, l.change.arr]] : [])]) {
    const at = st.paths[slug] ?? st.far[slug], used = way.steps.filter((s) => s.k === "lift").map((s) => at.lifts.find((x) => x.ref === s.ref));
    for (const c of cl.closures) if (c.date === ask.date && used.some((u) => [...u.official, ...(u.also ?? [])].includes(c.key))) assert.ok(a + way.min <= mins(c.from) || a >= mins(c.to) + 30, `closed lift at ${slug} ${clock(a)} ${tag}`);
    assert.ok(l.leave + l.in.way.min < l.dep && l.dep < l.arr && l.arr + l.out.way.min === l.end, `leg times ${tag}`);
  }
  let t = mins(ask.start), at = "hotel";
  plan.stops.forEach((s, i) => {
    const lunch = plan.lunch, eats = (when) => lunch?.place === s.place.id && lunch.when === when;
    if (i) assert.ok(s.a - (s.leg ? s.leg.end : t) >= 0, `order ${tag}`);
    if (eats("before")) assert.ok(lunch.at + lunch.min <= s.a, `lunch runs into the visit ${tag}`);
    if (eats("after")) assert.ok(lunch.at >= s.b, `lunch before the visit ends ${tag}`);
    const next = i + 1 < plan.stops.length ? plan.stops[i + 1].leg : plan.back, out = s.b + (eats("after") ? lunch.at - s.b + lunch.min : 0), idle = s.leaveAt - out;
    assert.ok(idle >= 0 && idle <= 60, `idle ${idle} at ${s.place.id} ${tag}`); assert.ok(s.extra <= Math.max(45, s.stay / 2), `stay ${tag}`);
    if (next?.mode === "train") assert.ok(next.leave >= s.leaveAt, `leaves before it can ${tag}`);
    assert.equal(s.b - s.a, s.stay + s.extra); t = s.b; at = s.place.id;
    const h = hoursOn(s.place, ask.date).split("-").map(mins); assert.ok(s.a >= h[0] && s.b <= (h[1] <= h[0] ? h[1] + 1440 : h[1]), `hours ${tag}`);
    if (ask.order !== "fixed" && ["park", "garden"].includes(s.place.type)) assert.ok(s.b <= plan.sunset && !s.dark, `dark ${tag}`);
  });
  const left = plan.stops.length ? (plan.late ? mins(ask.start) + plan.late : mins(ask.start)) : 0;
  if (plan.lunch) assert.ok(plan.lunch.at >= 690 && plan.lunch.at <= 840, `lunch at ${clock(plan.lunch.at)} ${tag}`);
  assert.ok(plan.end >= t, at);
  return plan.stops.length > 0 && left < 11 * 60 + 30 && plan.end > 13 * 60 + 30 && !plan.lunch;  // true = a day without lunch; leaving at 11:30 or later it may not fit, and the page says so
}

test("states: missing data is never shown as step-free", () => {
  assert.equal(stationState(data, "shinjuku", "2026-12-20"), "ok"); assert.equal(stationState({ ...data, paths: { ...data.paths, shinjuku: { ...data.paths.shinjuku, ways: {} } } }, "shinjuku", "2026-12-20"), "no-path"); assert.equal(stationState(data, "daimon", "2027-03-01"), "not-published");
  assert.equal(stationState(data, "daimon", "2026-12-23"), "closed"); assert.equal(stationState(data, "daimon", "2026-12-22"), "ok");
  assert.equal(stationState(data, "daimon", "2027-01-25"), "closed"); assert.equal(stationState(data, "daimon", "2027-01-26"), "ok"); assert.equal(stationState(data, "ueno-okachimachi", "2027-01-19"), "closed");
});
test("both lifts at Daimon closed 23 Dec: blocked inside the hours, free outside them", () => {
  const w = st.paths.daimon.ways.B4.out["4"], at = (a, b) => blocks(data, "daimon", "2026-12-23", w, mins(a), mins(b));
  assert.ok(at("12:00", "12:09")); assert.equal(at("16:30", "16:39"), null); assert.ok(at("16:05", "16:14"), "an inspection can run over: half an hour of margin");
  assert.equal(at("09:35", "09:44"), null); assert.ok(at("09:40", "09:49"), "a late train: a quarter of an hour of margin before it closes"); assert.ok(at("09:55", "10:04"), "still inside when the lift closes");
  const c = closedLifts(data, "daimon", "2026-12-23")[0]; assert.equal(c.from, "10:00"); assert.equal(c.to, "16:00");  // what people read are Toei's hours
});
test("a closure we can't match to a lift blocks the station's step-free ways, never ignored", () => {
  const w = Object.values(st.paths["kokuritsu-kyogijo"].ways)[0].out["1"], strange = { ...cl.closures.find((c) => c.code === "E-25"), date: "2026-12-16", key: "E-25|new lift", route: true }, d = { ...data, closures: [strange] };
  const c = blocks(d, "kokuritsu-kyogijo", "2026-12-16", w, mins("11:00"), mins("11:09")); assert.ok(c); assert.equal(c.refs, null);
  const l = leg(d, dayTrains(tt, "2026-12-16"), "2026-12-16", "kokuritsu-kyogijo", "daimon", mins("11:00")); assert.ok(l.leave >= mins("16:30"));
});
test("no single leg ever uses a closed lift, on any day of the published months, between all stations", () => {
  for (const m of data.months) for (let d = 1; d <= new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(); d++) {
    const date = `${m}-${String(d).padStart(2, "0")}`, trains = dayTrains(tt, date);
    for (const A of homes) for (const B of homes) if (A !== B) for (const t of ["09:41", "10:20"]) {
      const l = leg(data, trains, date, A, B, mins(t)); assert.ok(l, `${date} ${A} ${B}`);
      assert.equal(blocks(data, A, date, l.in.way, l.leave, l.leave + l.in.way.min), null); assert.equal(blocks(data, B, date, l.out.way, l.arr, l.end), null);
      assert.ok(l.dep > l.leave + l.in.way.min - 1 && l.arr > l.dep && l.leave >= mins(t));
    }
  }
});
test("holiday timetable: 23 Nov 2026 runs the holiday service, a normal Monday doesn't", () => { assert.ok(!services(tt, "2026-11-23").has("0")); assert.ok(services(tt, "2026-11-30").has("0")); });
test("sunset is right to a few minutes (Tokyo times published by the National Astronomical Observatory of Japan)", () => { for (const [d, t] of [["2027-01-01", "16:38"], ["2027-01-13", "16:49"], ["2027-01-24", "17:00"]]) assert.ok(Math.abs(sunset(d) - mins(t)) <= 3, `${d} ${clock(sunset(d))}`); });

test("demo dates, every start station, start times 08:00-13:00, all ready days: honest plans, lunch in time", () => {
  let n = 0; const hungry = [], empty = [];
  for (const date of ["2027-01-19", "2027-01-20", "2027-01-22"]) for (const home of homes) for (let h = 480; h <= 780; h += 30) for (const d of pl.days) {
    const ask = ready(d.id, date, clock(h), home), p = planDay(data, tt, ask); n++; const who = `${date} ${clock(h)} ${home} ${d.id}`;
    if (honest(p, ask)) hungry.push(who); if (!p.stops.length) empty.push(who);
    assert.ok(p.stops.length === d.places.length || p.out.length, who);
  }
  console.log(`${n} plans; without lunch ${hungry.length}, empty ${empty.length}`, hungry.slice(0, 5), empty.slice(0, 5));
  assert.equal(hungry.length, 0); assert.equal(empty.length, 0);
});
test("mixed days of 1 to 5 places on every January date stay honest", () => {
  let r = 7; const rnd = (n) => ((r = (r * 48271) % 2147483647), r % n);
  for (let i = 0; i < 400; i++) {
    const n = 1 + rnd(5), set = new Set(); while (set.size < n) set.add(pl.places[rnd(pl.places.length)]);
    const ask = { date: jan[rnd(31)], start: clock(480 + 30 * rnd(11)), home: homes[rnd(homes.length)], places: [...set], order: i % 4 ? "best" : "fixed", ...(i % 3 ? {} : { walks }), ...(i % 5 ? {} : { end: "18:00" }) }, p = planDay(data, tt, ask);
    honest(p, ask); if (ask.end) assert.ok(p.end <= mins(ask.end));
    if (ask.order === "fixed") assert.deepEqual(ids(p), ask.places.map((x) => x.id).filter((x) => ids(p).includes(x)));
  }
});
test("the demo: 20 January against 19 January keeps all three places and walks no further", () => {
  const a = planDay(data, tt, ready("tower", "2027-01-20")), ask = ready("tower", "2027-01-19"), b = planDay(data, tt, ask), ex = explain(data, tt, ask, b);
  assert.deepEqual(ids(a), ["ameyoko", "kyu-shiba-rikyu-gardens", "tokyo-tower"]); assert.deepEqual(ids(b), ["kyu-shiba-rikyu-gardens", "tokyo-tower", "ameyoko"]);
  assert.equal(b.stops[1].station.id, "akabanebashi", "never a longer street walk to burn time"); assert.ok(ex.changes.some((c) => c.place?.id === "ameyoko" && c.did === "later"));
  assert.equal(explain(data, tt, ready("tower", "2027-01-20"), a).changes.length, 0);
});
test("other changed days say why", () => {
  const ask = { ...day, date: "2026-12-23" }, b = planDay(data, tt, ask), ex = explain(data, tt, ask, b); assert.ok(ex.changes.some((c) => c.station === "daimon"));
  const eleven = { ...data, paths: { ...data.paths, shinjuku: { ...data.paths.shinjuku, ways: {} } } };  // without exit A1 at Shinjuku, so a place is really lost; with it the garden is reached from there
  assert.ok(ids(planDay(data, tt, ready("shinjuku", "2027-01-22"))).includes("shinjuku-gyoen"));
  const lost = ready("shinjuku", "2027-01-22"), p = planDay(eleven, tt, lost), o = p.out.find((x) => x.place.id === "shinjuku-gyoen"); assert.equal(o.because, "lift"); assert.equal(o.closure.at, "kokuritsu-kyogijo");
  assert.ok(explain(eleven, tt, lost, p).changes.some((c) => c.place?.id === "shinjuku-gyoen" && c.did === "dropped"));
});
test("a place's single closed dates are respected", () => {
  const shut = { ...day, date: "2027-01-26", places: day.places.map((p) => (p.id === "tower" ? { ...p, closedDates: ["2027-01-26"] } : p)) };
  assert.deepEqual(planDay(data, tt, shut).out.map((o) => [o.place.id, o.why]), [["tower", "closed-day"]]);
});
test("a fixed order is kept, and the best order is never harder", () => {
  const best = planDay(data, tt, ready("tower", "2027-01-20")), names = ["tokyo-tower", "ameyoko", "kyu-shiba-rikyu-gardens"], ask = ready("tower", "2027-01-20", "09:30", "shinjuku-nishiguchi", { order: "fixed" }); ask.places = names.map((i) => by.get(i));
  const p = planDay(data, tt, ask); assert.deepEqual(ids(p), names); honest(p, ask); assert.ok(p.cost >= best.cost);
  const no = { ...ask, date: "2027-01-19", places: ["ameyoko", "kyu-shiba-rikyu-gardens", "tokyo-tower"].map((i) => by.get(i)) }, q = planDay(data, tt, no); assert.ok(q.stops.length < 3 && q.out.every((o) => o.because === "lift"), "the open day's order can't work on the 19th, and says so");
});
test("stay times and the end time are obeyed", () => {
  const a = planDay(data, tt, ready("tower", "2027-01-20", "09:30", "shinjuku-nishiguchi", { stay: { "tokyo-tower": 150 } })), b = planDay(data, tt, ready("tower", "2027-01-20", "09:30", "shinjuku-nishiguchi", { end: "14:00" }));
  const s = a.stops.find((x) => x.place.id === "tokyo-tower"); assert.equal(s.stay, 150); assert.ok(s.b - s.a >= 150); assert.ok(b.end <= mins("14:00") && b.stops.length >= 1 && b.out.length >= 1);
});
test("walks: a checked street route replaces a detour underground, a disputed one never does", () => {
  const ask = ready("shinjuku", "2027-01-20", "09:30", "shinjuku-nishiguchi", { walks }), p = planDay(data, tt, ask); honest(p, ask);
  const l = [...p.stops.map((s) => s.leg), p.back].filter((x) => x?.mode === "walk"); assert.ok(l.length >= 1 && l.every((x) => x.m && x.min && x.sure !== "conflict"));
  assert.ok(planDay(data, tt, ready("shinjuku", "2027-01-20")).stops.every((s) => s.leg?.mode !== "walk"), "no walks file, no walks"); assert.equal(street(walks, "tokyo-tower", "daimon"), null);
  const park = { ...ready("tower", "2027-01-20", "09:30", "shinjuku-nishiguchi", { walks }), places: ["shiba-park", "zojoji"].map((i) => by.get(i)) }, q = planDay(data, tt, park); assert.equal(q.stops[1].leg.mode, "walk"); assert.equal(q.stops[1].leg.min, 9);
});
test("walks: with Daimon closed, someone staying there walks to the next station instead of waiting till 16:30", () => {
  const ask = { date: "2027-01-25", start: "11:00", home: "daimon", places: [by.get("tokyo-tower")] }, a = planDay(data, tt, ask), b = planDay(data, tt, { ...ask, walks });
  assert.ok(a.late > 60); assert.equal(b.late, 0); assert.equal(ids(b)[0], "tokyo-tower"); honest(b, ask);
});
test("impact: a month at once, unknown stays unknown", () => {
  const m = impact(data, tt, ready("tower", jan[0]), [...jan, "2027-02-10"]), s = Object.fromEntries(m.map((x) => [x.date, x.state]));
  assert.equal(s["2027-01-19"], "moved"); assert.equal(s["2027-01-20"], "same"); assert.equal(s["2027-01-25"], "lost"); assert.equal(s["2027-02-10"], "unknown"); assert.equal(s["2027-01-01"], "closed-day");
  for (const x of m) assert.equal(x.home, planDay(data, tt, ready("tower", x.date)).end);
  console.log(m.map((x) => `${x.date.slice(8)}:${x.state}`).join(" "));
});
test("swaps and repairs offer only what works", () => {
  const ask = { ...ready("shinjuku", "2027-01-22"), pool: pl.places }, l = swaps(data, tt, ask, "shinjuku-gyoen"); assert.ok(l.length && l.length <= 3); console.log("instead of Shinjuku Gyoen on the 22nd:", l.map((x) => x.place.id));
  for (const x of l) { assert.ok(ids(x.plan).includes(x.place.id) && x.plan.stops.length === 3); honest(x.plan, { ...ask, places: x.plan.stops.map((s) => s.place) }); }
  const r = repairs(data, tt, ready("ueno", "2027-01-19"), jan); assert.ok(r.date && r.date.plan.stops.length === 3); console.log("Ueno on the 19th instead:", r.start?.start, r.date.date);
});
test("next trains from a station, now", () => {
  const a = nextTrains(data, tt, "daimon", "2027-01-26", mins("11:00")); assert.equal(a.closure, null); assert.ok(a.platforms.length === 2 && a.platforms.every((p) => p.trains.length === 3 && p.trains[0].leave >= 660 && p.trains[0].dep > p.trains[0].leave));
  const b = nextTrains(data, tt, "daimon", "2027-01-25", mins("11:00")); assert.equal(b.closure.from, "10:00"); assert.equal(b.until, mins("16:30")); assert.ok(b.platforms.every((p) => p.trains[0].leave >= mins("16:30")));
  const c = nextTrains(data, tt, "roppongi", "2027-01-25", mins("11:00")); assert.ok(c.platforms.flatMap((p) => p.trains[0].stops).some((s) => s.id === "daimon" && !s.open)); assert.equal(nextTrains({ ...data, paths: { ...data.paths, shinjuku: { ...data.paths.shinjuku, ways: {} } } }, tt, "shinjuku", "2027-01-25", 660).state, "no-path");
  assert.equal(nextTrains(data, tt, "daimon", "2027-01-26", 20).date, "2027-01-25", "after midnight the evening's trains still run");
});
test("escalators: only where the file has them, never stairs, and they open what a closed lift shuts", () => {
  for (const p of Object.values(esc.paths)) for (const w of Object.values(p.ways)) for (const d of ["in", "out"]) for (const l of Object.values(w[d])) for (const x of l) assert.ok(x.steps.some((s) => s.k === "escalator") && x.steps.every((s) => ["walk", "gate", "lift", "escalator"].includes(s.k)));
  const ask = ready("tower", "2027-01-25", "09:30", "tochomae", { escalators: esc }), p = planDay(data, tt, ask); assert.equal(planDay(data, tt, { ...ask, escalators: null }).stops.length, 2); assert.equal(p.stops.length, 3, "Daimon can be used by escalator while its lifts are closed");
  for (const l of [...p.stops.map((s) => s.leg), p.back].filter(Boolean)) { assert.equal(blocks(data, l.from, ask.date, l.in.way, l.leave, l.leave + l.in.way.min), null); assert.equal(blocks(data, l.to, ask.date, l.out.way, l.arr, l.end), null); }
});
test("speed: fresh data each time, nothing kept from before", () => {
  const fresh = () => { const [s, c, t] = structuredClone([st.paths, cl.closures, tt]); return [{ paths: s, closures: c, months: data.months }, t]; }, time = (f) => { const l = []; for (let i = 0; i < 5; i++) { const [d, t] = fresh(), a = performance.now(); f(d, t); l.push(performance.now() - a); } return l.sort((x, y) => x - y)[2]; };
  const five = ["tokyo-tower", "ameyoko", "kyu-shiba-rikyu-gardens", "tmg-observatories", "tokyo-midtown"].map((i) => by.get(i)), ms = {
    three: time((d, t) => planDay(d, t, ready("tower", "2027-01-19"))), five: time((d, t) => planDay(d, t, { ...ready("tower", "2027-01-19"), places: five })), month: time((d, t) => impact(d, t, ready("tower", jan[0]), jan)), month5: time((d, t) => impact(d, t, { ...ready("tower", jan[0]), places: five }, jan)) };
  console.log("ms:", Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, Math.round(v)]))); assert.ok(ms.three < 60 && ms.five < 300 && ms.month < 700, JSON.stringify(ms));
});
test("report 6 again: 4 ready days, every start station, 09:30, 4-31 January", () => {
  let n = 0, changed = 0, lost = 0, places = 0, empty = 0;
  const then = { tower: ["kyu-shiba-rikyu-gardens", "tokyo-tower", "ameyoko"], ueno: ["shinobazu-pond-ueno-park", "kyu-iwasaki-tei-gardens", "ameyoko"], art: ["national-art-center-tokyo", "mori-art-museum", "tokyo-midtown"], shinjuku: ["tmg-observatories", "shinjuku-gyoen", "takashimaya-shinjuku"] };  // the ready days as they were in the report
  for (const home of homes) for (const l of Object.values(then)) for (const date of jan.slice(3)) { const ask = { date, start: "09:30", home, places: l.map((i) => by.get(i)) }, p = planDay(data, tt, ask), e = explain(data, tt, ask, p), k = e.open.stops.length - p.stops.length; n++; changed += e.changes.length > 0; lost += k > 0; places += Math.max(0, k); empty += !p.stops.length; honest(p, ask); }
  console.table({ "before (29 Dec engine)": { plans: 1232, changed: 53, "plans that lose a place": 42, "places lost": 66, "empty days": 12 }, now: { plans: n, changed, "plans that lose a place": lost, "places lost": places, "empty days": empty } });
  assert.equal(n, 4 * homes.length * 28); assert.equal(homes.length, 12); assert.equal(empty, 0); assert.ok(lost <= 32);
});

test("every way from the street starts with the lift that leaves the street, Aoyama-itchome exit 2 included", () => {
  const paths = JSON.parse(readFileSync(new URL("../app/data/stations.json", import.meta.url))).paths;
  const w = paths["aoyama-itchome"].ways["2"];
  for (const p of ["1", "2"]) {
    assert.equal(w.in[p].steps.find((x) => x.k === "lift").from, 0);
    assert.equal(w.out[p].steps.filter((x) => x.k === "lift").at(-1).to, 0);
  }
  for (const s of Object.values(paths)) for (const x of Object.values(s.ways)) for (const d of ["in", "out"]) for (const r of Object.values(x[d]))
    r.steps.slice(1).forEach((b, i) => assert.ok(!(b.k === "walk" && r.steps[i].k === "walk"), "two walks in a row hide a dropped lift"));
});

test("gentle days use no street known to be steeper than 8%, and say which place that costs", () => {
  const real = J("walks"), ask = { date: "2027-01-20", start: "10:00", home: "tochomae", places: ["tokyo-tower", "ameyoko", "kyu-shiba-rikyu-gardens"].map((i) => by.get(i)), walks: real };
  assert.equal(planDay(data, tt, ask).stops.length, 3);
  const g = planDay(data, tt, { ...ask, gentle: true }); assert.equal(g.stops.length, 2); assert.deepEqual(g.out.map((o) => [o.place.id, o.why]), [["tokyo-tower", "steep"]]);
  for (const s of g.stops) assert.ok(!(s.leg?.route?.over8 > 0));
});
test("a doubtful walk is never counted shorter than the longest estimate", () => {
  const real = J("walks"), p = planDay(data, tt, { date: "2027-01-20", start: "10:00", home: "tochomae", places: [by.get("mori-art-museum")], walks: real });
  assert.ok(p.stops[0].walk >= 15, String(p.stops[0].walk));
});

test("no plan uses an elevator in the 15 minutes before it closes: every closure day, every start station, six start times", () => {
  const real = J("walks"), days = [...new Set(data.closures.filter((c) => c.date?.startsWith("2027-01")).map((c) => c.date))]; let used = 0;
  for (const date of days) for (const home of homes) for (const start of ["08:00", "08:30", "09:00", "09:30", "10:00", "11:00"]) for (const ids of [["shinjuku-gyoen"], ["tokyo-tower", "shinjuku-gyoen"], ["ameyoko", "tokyo-midtown"]]) {
    const p = planDay(data, tt, { date, start, home, places: ids.map((i) => by.get(i)), walks: real });
    for (const l of [...p.stops.map((s) => s.leg), p.back]) if (l && l.mode !== "walk") for (const [slug, way, a] of [[l.from, l.in.way, l.leave], [l.to, l.out.way, l.arr]]) {
      const refs = way.steps.filter((x) => x.k === "lift").map((x) => x.ref); used++;
      for (const c of closedLifts(data, slug, date)) if (c.refs ? c.refs.some((r) => refs.includes(r)) : c.route !== false) assert.ok(a + way.min <= mins(c.from) - 15 || a >= mins(c.to) + 30, `${date} ${slug} ${clock(a)}`);
    }
  }
  assert.ok(used > 3000, String(used));
});
test("22 January, 09:30 from Tochomae to Shinjuku Gyoen: nobody is brought up at 10:00, the minute the elevators close", () => {
  const p = planDay(data, tt, { date: "2027-01-22", start: "09:30", home: "tochomae", places: [by.get("shinjuku-gyoen")], walks: J("walks") }), l = p.stops[0]?.leg;
  assert.ok(!l || l.mode === "walk" || l.to !== "kokuritsu-kyogijo" || l.end <= mins("09:45") || l.arr >= mins("16:30"), l && clock(l.end));
});
test("the demo of the entry: Tokyo Tower and Shinjuku Gyoen turn round on 22 January", () => {
  const day = (date) => planDay(data, tt, { date, start: "09:00", home: "tochomae", places: ["tokyo-tower", "shinjuku-gyoen"].map((i) => by.get(i)), walks: J("walks") }), show = (p) => [...p.stops.map((s) => `${s.place.id} ${clock(s.a)}`), clock(p.end)].join();
  assert.equal(show(day("2027-01-21")), "tokyo-tower 09:56,shinjuku-gyoen 13:33,15:47"); assert.equal(show(day("2027-01-22")), "shinjuku-gyoen 09:44,tokyo-tower 13:30,15:59");
});

test("Shinjuku: exit A1 to both platforms by elevator only, and never on the day that elevator is closed", () => {
  const w = data.paths.shinjuku.ways; assert.deepEqual(Object.keys(w), ["A1"]); assert.deepEqual(Object.keys(w.A1.in).sort(), ["6", "7"]);
  for (const x of [...Object.values(w.A1.in), ...Object.values(w.A1.out)]) assert.deepEqual(x.steps.filter((s) => s.k === "lift").map((s) => s.ref).sort(), ["L1", "L3"]);
  const c = closedLifts(data, "shinjuku", "2027-01-06"); assert.ok(c.length && c.every((x) => x.refs)); assert.equal(stationState(data, "shinjuku", "2027-01-06"), "closed");
  const p = planDay(data, tt, { date: "2027-01-06", start: "09:00", home: "shinjuku", places: [by.get("tokyo-tower")], walks: J("walks") });
  for (const l of [p.stops[0]?.leg, p.back]) if (l?.mode === "train") for (const [s, a, way] of [[l.from, l.leave, l.in.way], [l.to, l.arr, l.out.way]]) if (s === "shinjuku") assert.ok(c.every((x) => a >= x.b || a + way.min <= x.a));
});

test("more time: slower ways, twice the spare time before a closure; a ramp: ten minutes on the platform before every train", () => {
  const walks = J("walks"), ask = (o = {}) => ({ date: "2027-01-22", start: "09:00", home: "tochomae", places: ["tokyo-tower", "shinjuku-gyoen"].map((i) => by.get(i)), walks, ...o }), legs = (p) => [...p.stops.map((s) => s.leg), p.back].filter((l) => l?.mode === "train");
  const usual = planDay(data, tt, ask()), slow = planDay(data, tt, ask({ slow: true })), ramp = planDay(data, tt, ask({ ramp: true }));
  assert.ok(legs(usual).length && legs(slow).length && legs(ramp).length); assert.ok(slow.end > usual.end);
  for (const l of legs(ramp)) assert.ok(l.dep - l.leave >= l.in.way.min + 11, `${l.from} ${l.leave} ${l.dep}`);
  for (const d of ["2027-01-22", "2027-01-19", "2027-01-25", "2027-01-06"]) for (const start of ["08:00", "09:00", "09:30", "10:30"]) for (const l of legs(planDay(data, tt, ask({ slow: true, date: d, start })))) for (const [s, a, way] of [[l.from, l.leave, l.in.way], [l.to, l.arr, l.out.way]]) {
    const raw = data.closures.filter((c) => c.code === data.paths[s].code && c.date === d).map((c) => ({ a: mins(c.from), b: mins(c.to), refs: data.paths[s].lifts.filter((x) => x.official.includes(c.key)).map((x) => x.ref) }));
    for (const c of raw) if (c.refs.some((r) => way.steps.some((x) => x.ref === r))) assert.ok(a >= c.b + 30 || a + way.min <= c.a - 30, `${d} ${s} ${a}`);
  }
  assert.ok(explain(data, tt, ask({ slow: true }), slow).changes); assert.equal(planDay(data, tt, ask()).end, usual.end, "the usual plan is untouched");
});

test("stuck on a platform: the next train to another station whose way up is open, never to one with a closed elevator", () => {
  let found = 0;
  for (const date of ["2027-01-06", "2027-01-19", "2027-01-22", "2027-01-23"]) for (const from of homes) for (const m of [600, 660, 720, 900]) for (const { platforms, train: x } of escape(data, tt, from, date, m)) {
    if (!x) continue; found++; assert.ok(x.to !== from && x.dep > m && x.arr > x.dep && platforms.includes(String(x.platform)), `${date} ${from} ${m}`);
    const shut = data.closures.filter((c) => c.code === st.paths[x.to].code && c.date === date), ways = Object.values(st.paths[x.to].ways).map((w) => Object.values(w.out)[0]);
    assert.ok(ways.some((w) => shut.every((c) => { const refs = st.paths[x.to].lifts.filter((l) => l.official.includes(c.key)).map((l) => l.ref); return (refs.length && !w.steps.some((y) => refs.includes(y.ref))) || x.arr >= mins(c.to) + 30 || x.arr + w.min <= mins(c.from); })), `${date} ${from}: closed elevator at ${x.to} at ${clock(x.arr)}`);
  }
  assert.ok(found > 150, `${found}`); assert.ok(escape(data, tt, "daimon", "2027-01-22", 1500).every((g) => g.train === null), "no train after the last one");
});

test("stuck on a platform: Roppongi (one above the other) and Tochomae (two islands) get an answer for each platform they can't leave", () => {
  const split = Object.fromEntries(homes.map((h) => [h, islands(data, h)]));
  assert.deepEqual(split.roppongi, [["1"], ["2"]]); assert.deepEqual(split.tochomae, [["1", "2"], ["3", "4"]]);
  for (const h of homes) if (!["roppongi", "tochomae"].includes(h)) assert.equal(split[h].length, 1, h);
  for (const h of ["roppongi", "tochomae"]) { const l = escape(data, tt, h, "2027-01-20", 660); assert.equal(l.length, 2); for (const g of l) assert.ok(!g.train || g.platforms.includes(String(g.train.platform)), `${h} ${g.platforms}`); }
  assert.equal(escape(data, tt, "tochomae", "2027-01-20", 660)[1].train, null, "platforms 3 and 4 only go on towards Hikarigaoka, where we have no elevator data"); assert.ok(escape(data, tt, "roppongi", "2027-01-20", 660).every((g) => g.train));
});

test("a place lost to a closed elevator names the station that costs it: with that station open, the place fits", () => {
  let n = 0;
  for (const date of ["2027-01-06", "2027-01-19", "2027-01-20", "2027-01-22"]) for (const home of homes.slice(0, 6)) for (const p of pl.places.slice(0, 40)) {
    const ask = { date, start: "13:00", home, places: [p] }, o = planDay(data, tt, ask).out.find((x) => x.because === "lift"); if (!o) continue; n++;
    const open = { ...data, closures: data.closures.filter((c) => c.code !== st.paths[o.closure.at].code) }; assert.ok(planDay(open, tt, ask).stops.length, `${date} ${home} ${p.id}: ${o.closure.at} is not the cause`);
  }
  assert.ok(n > 5, `${n}`);
});

test("About says for how many stations slopes are missing, and it matches the data", { skip: !homes.some((h) => st.paths[h].inside) && "the public copy has no slopes and widths" }, async () => {
  const { TEXT } = await import("../app/text.js").then((m) => ({ TEXT: m.T ?? m.default ?? Object.values(m).find((x) => x?.en) })), n = homes.filter((h) => st.paths[h].inside).length;
  assert.match(TEXT.en.ab_no.slope, new RegExp(`\\b${homes.length - n} of our ${homes.length}\\b.*\\b${n}\\b`)); assert.match(TEXT.ja.ab_no.slope, new RegExp(`${homes.length}駅のうち${homes.length - n}駅.*${n}駅`));
});

// ---------- Asakusa, reached by changing at Daimon ----------
const temple = P("temple", [["asakusa", 15]], 60), trip = (home, date, more = {}) => planDay(data, tt, { date, start: "09:30", home, places: [temple], ...more });
test("a trip to Asakusa changes at Daimon, with time for the elevators both ways", () => {
  for (const h of homes) {
    const p = trip(h, "2027-01-20"); assert.deepEqual(ids(p), ["temple"], h); const a = p.stops[0].leg, b = p.back;
    for (const l of [a, b]) { assert.ok(l.far); if (h === "daimon") { assert.equal(l.change, null); continue; } const c = l.change; assert.equal(c.at, "daimon"); assert.ok(l.dep < c.arr && c.dep >= c.arr + c.way.min && c.dep < l.arr, `${h} ${clock(c.arr)} ${clock(c.dep)}`); assert.ok(c.way.guess); }
    assert.equal(a.to, "asakusa"); assert.equal(a.outPlatform, "2"); assert.equal(b.from, "asakusa"); assert.equal(b.platform, "1");
    assert.ok(tt.far.asakusa.there["0"].some(([d, z]) => d === (a.change?.dep ?? a.dep) && z === a.arr), "a train that exists");
  }
});
test("an elevator to the Asakusa Line that is closed at Daimon keeps the change out of its hours", () => {
  let n = 0; for (const d of jan) for (const h of ["tochomae", "ueno-okachimachi", "daimon"]) {
    const shut = closedLifts(data, "daimon", d, true).filter((c) => c.refs), p = trip(h, d); if (!shut.length) continue;
    for (const l of [p.stops[0]?.leg, p.back]) if (l) for (const [w, a] of [...(l.change ? [[l.change.way, l.change.arr]] : []), ...(l.from === "daimon" ? [[l.in.way, l.leave]] : []), ...(l.to === "daimon" ? [[l.out.way, l.arr]] : [])]) for (const c of shut) if (w.steps.some((x) => c.refs.includes(x.ref))) { n++; assert.ok(a + w.min <= mins(c.from) || a >= mins(c.to), `${d} ${h} ${clock(a)} ${c.from}`); }
  }
  assert.ok(n > 0); const early = { places: [{ ...temple, hours: Object.fromEntries(Object.keys(all).map((d) => [d, "06:30-17:00"])) }] }, p = trip("tochomae", "2027-01-25", early); assert.equal(p.stops.length, 0, "25 January: the elevators at Daimon are closed until it is too late for a temple"); assert.equal(p.out[0].because, "lift");
});
test("the Asakusa Line's elevators change nothing for a day that only uses the Oedo Line", () => {
  assert.deepEqual(closedLifts(data, "daimon", "2027-01-15"), []); assert.ok(closedLifts(data, "daimon", "2027-01-15", true).length > 0);
  const a = { ...day, date: "2027-01-15" }, plain = { ...data, far: undefined }; assert.deepEqual(planDay(data, tt, a), planDay(plain, { ...tt, far: undefined }, a));
});

test("every sight has at least two places to eat, each with a source, hours and a distance", async () => {
  const { venues } = JSON.parse(readFileSync(new URL("../app/data/lunch.json", import.meta.url))), { places } = JSON.parse(readFileSync(new URL("../app/data/places.json", import.meta.url)));
  for (const p of places) assert.ok(venues.filter((v) => p.id in v.for).length >= 2, p.id);
  for (const v of venues) { assert.match(v.src, /^https:/, v.id); assert.match(v.url, /^https?:/, v.id); assert.ok(v.note && v.noteJa && v.name && v.ja && v.by, v.id); for (const [d, h] of Object.entries(v.hours)) assert.match(h, /^(closed|\d\d:\d\d-\d\d:\d\d)$/, `${v.id} ${d}`); for (const m of Object.values(v.for)) assert.ok(m === null || m <= 1000, v.id); }
});

// ---------- the feed and its elevator file ----------
const feedJson = JSON.parse(readFileSync(new URL("../app/feed/lift-alerts.json", import.meta.url))), liftFile = JSON.parse(readFileSync(new URL("../app/feed/elevators.json", import.meta.url)));
test("every alert has its elevator record, with the same hours, and says when it holds", () => {
  const by = new Map(liftFile.closures.map((c) => [c.alert_id, c])); assert.equal(by.size, feedJson.entity.length); assert.equal(feedJson.header.feed_version, liftFile.gtfs.feed_version);
  for (const { id, alert: a } of feedJson.entity) { const c = by.get(id); assert.ok(c, id); assert.equal(Date.parse(c.start) / 1000, +a.impact_period[0].start); assert.equal(Date.parse(c.end) / 1000, +a.impact_period[0].end); assert.deepEqual(a.active_period, a.impact_period); assert.equal(a.informed_entity[0].stop_id, c.stop_id); assert.ok(+a.communication_period[0].start <= +a.impact_period[0].start); }
});
test("two alerts for the same hours never read the same", () => {
  const seen = feedJson.entity.map(({ alert: a }) => `${a.impact_period[0].start} ${a.header_text.translation[0].text}`); assert.equal(new Set(seen).size, seen.length);
});
test("the elevator file agrees with the planner on which stations keep an elevator way", () => {
  for (const c of liftFile.closures.filter((x) => x.step_free_entrances)) { const h = homes.find((k) => st.paths[k].gtfs === c.stop_id), date = c.start.slice(0, 10), d = { ...st, closures: cl.closures, months: cl.meta.months }, left = Object.keys(st.paths[h].ways).filter((e) => Object.values(st.paths[h].ways[e].in).some((w) => !blocks(d, h, date, w, mins(c.start.slice(11, 16)), mins(c.end.slice(11, 16)))));
    if (!left.length) continue; assert.ok(c.step_free_entrances.during.length, `${h} ${date}: the planner has ${left}, the file has none`); }
});
test("nothing unknown is published as a fact", () => {
  for (const c of liftFile.closures) { if (c.match === "none") { assert.equal(c.pathway_ids, null); assert.equal(c.step_free_entrances, null); } else assert.ok(c.pathway_ids.length); assert.ok([true, false, null].includes(c.on_step_free_route)); assert.ok(["open", "pdf"].includes(c.source)); }
});
test("the count for railways is the planner's own", async () => {
  const d = JSON.parse(readFileSync(new URL("../data/closure-days.json", import.meta.url))), x = d.days.find((r) => r.date === "2027-01-19"); if (d.month !== "2027-01") return;
  assert.equal(x.lost["ueno-okachimachi"], JSON.parse(readFileSync(new URL("../data/impact.json", import.meta.url))).days.find((r) => r.date === "2027-01-19").hit - JSON.parse(readFileSync(new URL("../data/impact.json", import.meta.url))).days.find((r) => r.date === "2027-01-19").kept);
});
test("every built text is there in every language, with the same numbers to fill in", async () => {
  const { readdirSync } = await import("node:fs"), dir = new URL("../data/pages/", import.meta.url), en = JSON.parse(readFileSync(new URL("en.json", dir))), holes = (v) => [...JSON.stringify(v).matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  const files = readdirSync(dir); assert.equal(files.length, 22); for (const f of files) { const o = JSON.parse(readFileSync(new URL(f, dir))); assert.deepEqual(Object.keys(o).sort(), Object.keys(en).sort(), f); for (const k of Object.keys(en)) { assert.equal(holes(o[k]), holes(en[k]), `${f} ${k}`); if (Array.isArray(en[k])) assert.equal(o[k].length, en[k].length, `${f} ${k}`); } }
});
