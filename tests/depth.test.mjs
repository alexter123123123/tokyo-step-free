// The underground day line: its model and layout, on real plans (the drawing itself is looked at in a browser).
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { planDay, closedLifts, mins } from "../app/planner.js"; import { between, closures, layout, moments, movedStops, platformFloor, say } from "../app/depth.js";
import { withFar } from "../app/depth.js";
const J = (n) => JSON.parse(readFileSync(new URL(`../app/data/${n}.json`, import.meta.url))), st = J("stations"), cl = J("closures"), tt = J("trains"), S = withFar(J("shapes"), st.far).stations, places = J("places").places, by = new Map(places.map((p) => [p.id, p]));
const data = { paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months }, walks = JSON.parse(readFileSync(new URL("./fixtures/walks.json", import.meta.url))), home = "shinjuku-nishiguchi";
const day = (date, ids, more = {}) => planDay(data, tt, { date, start: "09:30", home, places: ids.map((i) => by.get(i)), ...more }), shutOn = (date) => closures(Object.fromEntries(Object.keys(st.paths).map((s) => [s, closedLifts(data, s, date)])), S);
const tower = ["ameyoko", "kyu-shiba-rikyu-gardens", "tokyo-tower"];
// a spread of days: 1 to 5 places, several dates, hotels and starts, with and without street routes
const PLANS = []; for (let i = 0; i < 90; i++) { const n = 1 + (i % 5), ids = Array.from({ length: n }, (_, k) => places[(i * 7 + k * 5) % places.length].id), date = `2027-01-${String(12 + (i % 18)).padStart(2, "0")}`; const p = day(date, [...new Set(ids)], { home: Object.keys(S)[i % 12], start: ["09:30", "13:00", "10:15"][i % 3], ...(i % 2 ? { walks } : {}) }); if (p?.stops?.length) PLANS.push([p, shutOn(date)]); }

test("there are enough plans of every size to check", () => { assert.ok(PLANS.length > 40); for (const n of [1, 2, 3, 4]) assert.ok(PLANS.some(([p]) => p.stops.length === n), `${n} stops`); });
test("time and x never run backwards, and the line starts and ends on the street", () => {
  for (const [p, shut] of PLANS) { const M = moments(p, S, shut); assert.equal(M[0].lv, 0); assert.equal(M.at(-1).lv, 0); assert.ok(Math.abs(M.at(-1).t - p.end) < .01);
    for (const W of [358, 1068]) { const { L, width } = layout(M, W); assert.equal(L[0].k, "home"); assert.equal(L.at(-1).k, "end"); assert.ok(width >= W); for (let i = 1; i < L.length; i++) { assert.ok(L[i].a >= L[i - 1].b - .01, `${L[i - 1].k} ${L[i].k}`); assert.ok(Math.abs(L[i].x - L[i - 1].x - L[i - 1].w) < 1e-6); } assert.ok(Math.abs(L.at(-1).x + L.at(-1).w - width) < 1e-6); } }
});
test("every ride goes down by elevator, along by train and up by elevator, with the plan's own minutes", () => {
  for (const [p, shut] of PLANS) { const { L } = layout(moments(p, S, shut), 358), legs = [...p.stops.map((s) => s.leg), p.back].filter((l) => l && l.mode !== "walk"), rides = L.filter((q) => q.k === "ride"); assert.equal(rides.length, legs.length);
    rides.forEach((q, j) => { const i = L.indexOf(q); assert.equal(L[i - 1].k, "down"); assert.equal(L[i + 1].k, "up"); assert.ok(Math.abs(q.a - legs[j].dep) < 1.01 && Math.abs(q.b - legs[j].arr) < 1.01, `${q.a} ${legs[j].dep} ${q.b} ${legs[j].arr}`); assert.equal(L[i - 1].slug, legs[j].from); assert.equal(L[i + 1].slug, legs[j].to); }); assert.equal(L.filter((q) => q.k === "visit").length, p.stops.length); }
});
test("each part is wide enough to read and to press", () => { for (const [p, shut] of PLANS) for (const W of [320, 358, 1068]) for (const q of layout(moments(p, S, shut), W).L) if (q.k === "visit" || q.k === "ride") assert.ok(q.w >= 110, `${q.k} ${q.w}`); });
test("every visit is drawn at the times of the plan", () => { for (const [p, shut] of PLANS) { const M = moments(p, S, shut); p.stops.forEach((s, i) => { const j = M.findIndex((m) => m.k === "visit" && m.i === i); assert.equal(M[j].t, s.b); assert.equal(M[j - 1].t, s.a); }); } });
test("platforms are at their real floors", () => {
  assert.equal(platformFloor(S, "daimon", null), -5); assert.equal(platformFloor(S, "akabanebashi", null), -2); assert.notEqual(platformFloor(S, "roppongi", "1"), platformFloor(S, "roppongi", "2"));
  for (const [p, shut] of PLANS) for (const m of moments(p, S, shut)) if (["platform", "arrive", "pass"].includes(m.k)) assert.ok([...Object.values(S[m.slug].platforms).map((x) => x.l), ...Object.values(S[m.slug].side ?? {})].includes(m.lv), `${m.slug} ${m.lv}`);
});
test("stations between two others, over the joint at Tochomae too", () => {
  assert.deepEqual(between(S, "ueno-okachimachi", "ueno-okachimachi"), []); const a = between(S, "shinjuku-nishiguchi", "daimon").map((x) => x.slug); assert.ok(a.includes("ueno-okachimachi"), a.join()); assert.ok(!a.includes("roppongi"));
});
test("19 January: the train rides past Ueno-okachimachi while its elevators are closed, and only then", () => {
  const p = day("2027-01-19", tower), shut = shutOn("2027-01-19"), M = moments(p, S, shut), gone = M.filter((m) => m.shut); assert.ok(shut.has("ueno-okachimachi")); assert.ok(gone.some((m) => m.slug === "ueno-okachimachi"));
  for (const m of gone) assert.ok(m.t >= shut.get(m.slug).a - 1 && m.t < shut.get(m.slug).b); assert.equal(moments(day("2027-01-20", tower), S, shutOn("2027-01-20")).filter((m) => m.shut).length, 0);
});
test("closed elevators: list or map, and only those on the official route", () => {
  const c = { from: "10:00", to: "16:00" }; assert.equal(closures([{ station: "daimon", ...c }], S).get("daimon").a, mins("10:00")); assert.equal(closures({ daimon: [c, { from: "09:00", to: "11:00" }] }, S).get("daimon").from, "09:00");
  assert.equal(closures([{ station: "daimon", route: false, ...c }], S).size, 0); assert.equal(closures(null, S).size, 0);
});
test("only the stop that moved is marked", () => { assert.deepEqual([...movedStops(["a", "b", "c"], ["b", "c", "a"])], ["a"]); assert.equal(movedStops(["a", "c"], ["a", "b", "c"]).size, 0); assert.equal(movedStops(["a", "b", "c"], ["a", "c"]).size, 0); });
test("every five minutes has a sentence in both languages", () => {
  for (const [p, shut] of PLANS.slice(0, 40)) { const M = moments(p, S, shut); for (const lang of ["en", "ja"]) for (let t = M[0].t; t <= M.at(-1).t; t += 5) { const x = say(p, M, t, S, lang); assert.match(x, /\d\d:\d\d/); assert.doesNotMatch(x, /undefined|null|NaN|[–—]/); } }
});
