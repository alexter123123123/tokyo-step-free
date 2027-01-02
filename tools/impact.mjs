// How much a closed elevator matters, counted and not guessed. Writes data/impact.json, which the About page reads.
//   node tools/impact.mjs            all days (about a minute)
// The question: take every day trip to two of our places, from each of our stations, on each January day with a closure at one of them. Plan it as if every
// elevator worked. How many of those plans meet a closed elevator? And for how many does the real planner still reach both places the same day?
import { readFileSync, writeFileSync } from "node:fs"; import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"; import { fileURLToPath } from "node:url";
import { planDay, explain } from "../app/planner.js";
const J = (n) => JSON.parse(readFileSync(new URL(`../app/data/${n}.json`, import.meta.url))), st = J("stations"), cl = J("closures"), tt = J("trains"), pl = J("places"), walks = J("walks");
const data = { paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months }, homes = Object.keys(st.paths).filter((k) => Object.keys(st.paths[k].ways).length), codes = new Set(homes.map((h) => st.paths[h].code));
export const MONTH = "2027-01", START = "09:30", dates = [...new Set(cl.closures.filter((c) => c.date?.startsWith(MONTH) && codes.has(c.code)).map((c) => c.date))].sort();
/** One date. trips: both places fit when every elevator works. hit: that plan meets a closed one. kept: the real plan still has both places. */
export function count(date, from = homes, step = 1) {
  const r = { date, trips: 0, hit: 0, kept: 0, sure_hit: 0, sure_kept: 0 }; let k = 0;  // sure: both places are step-free all the way, by their own pages
  for (const home of from) for (let i = 0; i < pl.places.length; i++) for (let j = i + 1; j < pl.places.length; j++) {
    if (k++ % step) continue; const ask = { date, start: START, home, places: [pl.places[i], pl.places[j]], walks }, open = planDay({ ...data, closures: [] }, tt, ask); if (open.stops.length < 2) continue; r.trips++;
    const plan = planDay(data, tt, ask); if (!explain(data, tt, ask, plan).changes.length) continue; const sure = [i, j].every((x) => pl.places[x].access.status === "step-free"), ok = plan.stops.length === 2; r.hit++; r.kept += ok; if (sure) { r.sure_hit++; r.sure_kept += ok; }
  }
  return r;
}
if (!isMainThread && workerData?.impact) parentPort.postMessage(count(workerData.impact));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = [], left = [...dates], next = async () => { for (let d; (d = left.shift());) rows.push(await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { impact: d } }).once("message", ok).once("error", no))); };
  await Promise.all([next(), next(), next()]); rows.sort((a, b) => a.date.localeCompare(b.date)); const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  const out = { month: MONTH, start: START, stations: homes.length, places: pl.places.length, days: rows, trips: sum("trips"), hit: sum("hit"), kept: sum("kept"), sure_places: pl.places.filter((p) => p.access.status === "step-free").length, sure_hit: sum("sure_hit"), sure_kept: sum("sure_kept") };
  writeFileSync(new URL("../data/impact.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`); console.log(out);
}
