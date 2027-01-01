// "Find me": ways found on the device against the ones we worked out beforehand with tools/build_walks.py
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { ways, slope, metres } from "../app/way.js"; import { planDay } from "../app/planner.js";
const U = (f) => new URL(`../app/data/${f}`, import.meta.url), J = (n) => JSON.parse(readFileSync(U(`${n}.json`)));
const index = J("streets"), walks = J("walks"), pl = J("places"), st = J("stations"), cl = J("closures"), tt = J("trains"), loaded = [];
const w = ways({ index, piece: async (n) => { loaded.push(n); const b = readFileSync(U(`streets/${n}.pbf`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } }), ends = Object.entries(index.ends).flatMap(([id, l]) => l.map((e) => ({ id, ...e })));

test("from the door of every place the ways match the checked ones", async () => {
  let n = 0, same = 0; for (const [id, p] of Object.entries(walks.places)) { const got = await w.from(p.door, ends); for (const [s, r] of Object.entries(p.routes)) { const q = got.get(s); assert.ok(q, `${id} to ${s}`); n++; assert.ok(Math.abs(q.m - r.m) < Math.max(260, r.m * .2), `${id} to ${s}: ${q.m} m, was ${r.m}`); if (Math.abs(q.m - r.m) <= r.m * .03 && (r.steepest == null || Math.abs((q.steepest ?? 0) - r.steepest) < 1)) same++; } } assert.ok(n > 40 && same / n > .8, `${same} of ${n}`);
});
test("a way has all its parts, and starts and ends where it should", async () => {
  const p = [139.7588, 35.665], r = (await w.from(p, ends)).get("daimon"); assert.ok(metres(r.line[0], p) < 1 && index.ends.daimon.some((e) => metres(r.line.at(-1), e.at) < 1)); assert.equal(r.sure, "map-only"); assert.ok(r.all.length > 1 && r.all.every((x) => x.exit && x.min >= 1)); assert.ok(r.min >= r.m / index.meta.pace); assert.ok(r.profile.length > 2 && r.profile.at(-1)[0] <= r.m + 5);
});
test("the sea, the far side of the world and a far suburb have no way", async () => {
  assert.equal(w.has([-9.14, 38.72]), false); assert.equal(w.has([139.7588, 35.665]), true); assert.equal((await w.from([139.7690, 35.6530], ends)).size, 0);
});
test("heights that are not known are never called flat", () => { const q = (height, kind = 0) => slope([{ kind, m: 200, line: [], height }]); assert.equal(q(() => null).steepest, null); assert.equal(q(() => 3, 8).steepest, null); assert.equal(q(() => 3).steepest, 0); assert.ok(Math.abs(q((m) => m * .1).steepest - 10) < .5); });
test("a day from a point on the street: leaves and comes back on foot, and stands on the walks we give", async () => {
  const p = [139.7588, 35.665], got = await w.from(p, ends), d = got.get("daimon"), by = new Map(pl.places.map((x) => [x.id, x])), ask = { date: "2027-01-22", start: "09:00", home: "me", places: ["tokyo-tower", "shinjuku-gyoen"].map((i) => by.get(i)) }, data = { paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months }, on = (x) => planDay(data, tt, { ...ask, walks: { ...walks, between: { ...walks.between, "me|daimon": x } } });
  const plan = on(d); assert.equal(plan.stops.length, 2); assert.equal(plan.first, "daimon"); assert.ok(plan.left >= 540); const l = plan.stops[0].leg; assert.equal(l.from, "daimon"); assert.ok(l.leave - plan.left >= d.min, "the walk fits before the train"); assert.ok(plan.end - (plan.back?.end ?? plan.stops.at(-1).back) >= d.min, "and after the last one");
  const long = on({ ...d, min: 45, m: 1900 }); assert.equal(long.stops.length, 2, "a long way to the first station is still a way");
});
