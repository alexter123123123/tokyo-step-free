import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planDay, explain, stationState, leg, dayTrains, blocks, services, mins, clock } from "../app/planner.js";
const J = (n) => JSON.parse(readFileSync(new URL(`../app/data/${n}.json`, import.meta.url)));
const st = J("stations"), cl = J("closures"), tt = J("trains");
const data = { paths: st.paths, closures: cl.closures, months: cl.meta.months };
const all = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, "09:00-21:00"]));
const P = (id, stations, visitMin = 75) => ({ id, name: id, stations: stations.map(([i, w]) => ({ id: i, walkMin: w })), visitMin, hours: all, lastEntry: null });
const day = { start: "09:30", home: "shinjuku-nishiguchi", places: [P("garden", [["daimon", 10]]), P("market", [["ueno-okachimachi", 5]]), P("tower", [["akabanebashi", 6]])] };

test("states: missing data is never shown as step-free", () => {
  assert.equal(stationState(data, "shinjuku", "2026-12-20"), "no-path");
  assert.equal(stationState(data, "daimon", "2027-03-01"), "not-published");
  assert.equal(stationState(data, "daimon", "2026-12-23"), "closed");
  assert.equal(stationState(data, "daimon", "2026-12-22"), "ok");
});
test("both lifts at Daimon closed 23 Dec: blocked inside the hours, free outside them", () => {
  const w = st.paths.daimon.ways.B4.out["4"];
  assert.ok(blocks(data, "daimon", "2026-12-23", w, mins("12:00"), mins("12:09")));
  assert.equal(blocks(data, "daimon", "2026-12-23", w, mins("16:30"), mins("16:39")), null);
  assert.ok(blocks(data, "daimon", "2026-12-23", w, mins("16:05"), mins("16:14")), "an inspection can run over: half an hour of margin");
  assert.equal(blocks(data, "daimon", "2026-12-23", w, mins("09:40"), mins("09:49")), null);
  assert.ok(blocks(data, "daimon", "2026-12-23", w, mins("09:55"), mins("10:04")), "still inside when the lift closes");
});
test("a closure we can't match to a lift blocks the station's step-free ways, never ignored", () => {
  const w = Object.values(st.paths["kokuritsu-kyogijo"].ways)[0].out["1"];
  const strange = { ...cl.closures.find((c) => c.code === "E-25"), date: "2026-12-16", key: "E-25|new lift", route: true };
  const c = blocks({ ...data, closures: [strange] }, "kokuritsu-kyogijo", "2026-12-16", w, mins("11:00"), mins("11:09"));
  assert.ok(c); assert.equal(c.refs, null);
});
test("no plan ever uses a lift while it is closed, on any day of the published months, for many trips", () => {
  const ids = Object.keys(st.paths).filter((k) => Object.keys(st.paths[k].ways).length);
  for (const m of data.months) for (let d = 1; d <= new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(); d++) {
    const date = `${m}-${String(d).padStart(2, "0")}`, trains = dayTrains(tt, date);
    for (const A of ids) for (const B of ids) if (A !== B) {
      const l = leg(data, trains, date, A, B, mins("10:20")); assert.ok(l, `${date} ${A} ${B}`);
      assert.equal(blocks(data, A, date, l.in.way, l.leave, l.leave + l.in.way.min), null);
      assert.equal(blocks(data, B, date, l.out.way, l.arr, l.end), null);
      assert.ok(l.dep > l.leave + l.in.way.min - 1 && l.arr > l.dep);
    }
  }
});
test("two dates: the closure changes the plan and says why", () => {
  const a = planDay(data, tt, { ...day, date: "2026-12-22" }), b = planDay(data, tt, { ...day, date: "2026-12-23" });
  assert.equal(a.stops.length, 3); assert.equal(explain(data, tt, { ...day, date: "2026-12-22" }, a).changes.length, 0);
  const ex = explain(data, tt, { ...day, date: "2026-12-23" }, b);
  assert.ok(ex.changes.some((c) => c.station === "daimon"), JSON.stringify(b.stops.map((s) => [s.place.id, clock(s.a)])));
  assert.notDeepEqual(a.stops.map((s) => [s.place.id, s.a]), b.stops.map((s) => [s.place.id, s.a]));
  console.log("22 Dec:", a.stops.map((s) => `${s.place.id} ${clock(s.a)}`).join(", "), "home", clock(a.end));
  console.log("23 Dec:", b.stops.map((s) => `${s.place.id} ${clock(s.a)}`).join(", "), "home", clock(b.end), ex.changes.map((c) => `${c.station}:${c.did}`), "out", b.out.map((o) => o.place.id));
});
test("holiday timetable: 23 Nov 2026 runs the holiday service, a normal Monday doesn't", () => {
  assert.ok(!services(tt, "2026-11-23").has("0")); assert.ok(services(tt, "2026-11-30").has("0"));
});
test("January, read from the PDFs: Daimon on the 25th, Ueno-okachimachi on the 19th", () => {
  assert.equal(stationState(data, "daimon", "2027-01-25"), "closed"); assert.equal(stationState(data, "daimon", "2027-01-26"), "ok");
  assert.equal(stationState(data, "ueno-okachimachi", "2027-01-19"), "closed");
  const p = planDay(data, tt, { ...day, date: "2027-01-25" }), ex = explain(data, tt, { ...day, date: "2027-01-25" }, p);
  assert.ok(ex.changes.some((c) => c.station === "daimon")); console.log("25 Jan:", p.stops.map((s) => `${s.place.id} ${clock(s.a)}`).join(", "), "home", clock(p.end));
});
test("a place's single closed dates are respected", () => {
  const shut = { ...day, date: "2027-01-26", places: day.places.map((p) => (p.id === "tower" ? { ...p, closedDates: ["2027-01-26"] } : p)) };
  assert.deepEqual(planDay(data, tt, shut).out.map((o) => [o.place.id, o.why]), [["tower", "closed-day"]]);
});
test("nobody is left waiting for hours: every start time, all demo dates, all ready days", () => {
  const pl = J("places"), by = new Map(pl.places.map((p) => [p.id, p]));
  for (const date of ["2027-01-19", "2027-01-22", "2027-01-25", "2027-01-26"]) for (let h = 8 * 60; h <= 13 * 60; h += 30) for (const d of pl.days) {
    const p = planDay(data, tt, { date, start: clock(h), home: "tochomae", places: d.places.map((i) => by.get(i)) });
    for (const l of [...p.stops.map((s) => s.leg), p.back].filter(Boolean)) assert.ok(l.waited <= 60, `${date} ${clock(h)} ${d.id} waits ${l.waited}`);
  }
});
