// The directions' pictures: the stops a train passes and the turns of a walk, checked against the data.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { ride, turns } from "../app/sights.js";
import { dayTrains } from "../app/planner.js";
const get = (n) => JSON.parse(readFileSync(new URL(`../app/data/${n}.json`, import.meta.url))), st = get("stations"), shapes = get("shapes").stations, walks = get("walks"), tt = get("trains"), slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-"), en = (s) => shapes[s].en;
test("a drawn ride passes the same stations as the real trains, at a believable pace", () => {
  const seen = new Set(); let n = 0;
  for (const l of dayTrains(tt, "2027-01-20")) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], k = `${a.s}${a.p}${b.s}`; if (seen.has(k) || !shapes[a.s] || !shapes[b.s] || a.s === b.s || l.slice(i + 1, j).some((x) => x.s === b.s || x.s === a.s)) continue; seen.add(k); n++;
    const next = shapes[a.s].platforms[a.p]?.next?.en, r = ride(st.all, en(a.s), en(b.s), next), names = r.map((x) => slug(x.en)); assert.ok(r.length > 1, `${k}: no way (${next})`);
    const inner = l.slice(i + 1, j).map((x) => x.s); assert.deepEqual(names.filter((x) => inner.includes(x)), inner, k); const per = (b.m - a.m) / (r.length - 1); assert.ok(per > .9 && per < 4.5, `${k}: ${per} min a stop`);
  }
  assert.ok(n > 100, `${n} rides`);
});
test("the turns of every walk add up to its length and never turn on the spot", () => {
  for (const [p, v] of Object.entries(walks.places)) for (const [s, w] of Object.entries(v.routes)) { const l = turns(w.line), sum = l.reduce((n, x) => n + x.m, 0); assert.ok(l.length && l[0].k === "go" && l[0].dir, `${p} ${s}`); assert.ok(sum > w.m * .7 && sum < w.m * 1.15 + 20, `${p} ${s}: ${sum} of ${w.m}`); }
});
test("left is left: north then west", () => { const k = 1 / 111320; assert.deepEqual(turns([[0, 0], [0, 100 * k], [-100 * k, 100 * k]]).map((x) => x.k), ["go", "left"]); assert.equal(turns([[0, 0], [100 * k, 0], [100 * k, -90 * k]])[1].k, "right"); });
