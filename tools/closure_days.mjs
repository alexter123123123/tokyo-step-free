// Before a railway picks a closure day: which weekday would break the fewest day trips? Writes data/closure-days.json, which the page for railways reads.
//   node tools/closure_days.mjs [every n-th trip, 1 = all]
// Same trips as tools/impact.mjs: two of our places, from each of our stations, 09:30. For each station with a closure that blocks a way we use (if on several days, the day that blocks most), we put that
// closure (same elevators, same hours) on every weekday of the month, alone, and count the trips that no longer reach both places the same day.
import { readFileSync, writeFileSync } from "node:fs"; import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"; import { fileURLToPath } from "node:url";
import { planDay, blocks, mins } from "../app/planner.js";
const J = (n) => JSON.parse(readFileSync(new URL(`../app/data/${n}.json`, import.meta.url))), st = J("stations"), cl = J("closures"), tt = J("trains"), pl = J("places"), walks = J("walks");
const homes = Object.keys(st.paths).filter((k) => Object.keys(st.paths[k].ways).length), MONTH = "2027-01", START = "09:30", HOLIDAY = ["2027-01-01", "2027-01-11"];
export const weekdays = Array.from({ length: 31 }, (_, i) => `${MONTH}-${String(i + 1).padStart(2, "0")}`).filter((d) => d > "2027-01-04" && ![0, 6].includes(new Date(`${d}T00:00Z`).getUTCDay()) && !HOLIDAY.includes(d));
/** the station's closures that block one of our ways, by listed day, the day that blocks most first: { home: { day, list } } */
export const listed = () => { const r = {}; for (const h of homes) { const c = cl.closures.filter((x) => x.code === st.paths[h].code && x.month === MONTH && x.date), data = { paths: st.paths, far: st.far, months: cl.meta.months, closures: cl.closures }, ways = Object.values(st.paths[h].ways).flatMap((w) => Object.values(w.in)), shut = (day) => ways.filter((w) => blocks(data, h, day, w, mins("12:00"), mins("12:10"))).length, days = [...new Set(c.map((x) => x.date))].map((day) => ({ day, n: shut(day) })).filter((x) => x.n).sort((x, y) => y.n - x.n || x.day.localeCompare(y.day)); if (days.length) r[h] = days.map(({ day }) => ({ day, list: c.filter((x) => x.date === day) })); } return r; };
export function count(date, step = 1) {
  const L = listed(), out = { date, trips: 0, lost: Object.fromEntries(Object.keys(L).map((h) => [h, 0])) }; let k = 0;
  for (const home of homes) for (let i = 0; i < pl.places.length; i++) for (let j = i + 1; j < pl.places.length; j++) {
    if (k++ % step) continue; const ask = { date, start: START, home, places: [pl.places[i], pl.places[j]], walks }, base = { paths: st.paths, far: st.far, months: cl.meta.months }; if (planDay({ ...base, closures: [] }, tt, ask).stops.length < 2) continue; out.trips++;
    for (const h of Object.keys(L)) { const d = { ...base, closures: L[h][0].list.map((c) => ({ ...c, date })) }; if (planDay(d, tt, ask).stops.length < 2) out.lost[h]++; }
  }
  return out;
}
if (!isMainThread && workerData?.days) parentPort.postMessage(count(workerData.days, workerData.step));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const step = +(process.argv[2] ?? 1), rows = [], left = [...weekdays], next = async () => { for (let d; (d = left.shift());) rows.push(await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { days: d, step } }).once("message", ok).once("error", no))); };
  await Promise.all([next(), next(), next(), next()]); rows.sort((a, b) => a.date.localeCompare(b.date)); const L = listed();
  const out = { month: MONTH, start: START, step, places: pl.places.length, stations: homes.length, listed: Object.fromEntries(Object.entries(L).map(([h, x]) => [h, x.map((y) => y.day)])), days: rows };
  if (step === 1) writeFileSync(new URL("../data/closure-days.json", import.meta.url), `${JSON.stringify(out)}\n`);
  console.log(out.listed); for (const r of rows) console.log(r.date, r.trips, JSON.stringify(r.lost));
}
