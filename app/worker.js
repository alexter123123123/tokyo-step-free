// The slower questions, off the screen's thread: what every date does to this day, how a day ends with another place in it, what to swap, how to make it fit.
// The same code runs without a worker (jobs()), a few answers at a time, when a browser has none.
import { planDay, impact, swaps, repairs, hoursOn } from "./planner.js";

/** run(job, reply) answers in batches; a newer job of the same kind stops the older one. */
export function jobs({ data, tt, walks, places }) {  // a job "walks" brings the walks of a start on the street
  const by = new Map(places.map((p) => [p.id, p])), turn = {}, D = { ...data, places };
  const full = (a) => ({ ...a, walks, places: a.ids.map((i) => by.get(i)), pool: places });
  const small = (p) => ({ end: p.end, spare: p.spare, order: p.stops.map((s) => s.place.id), out: p.out.map((o) => ({ id: o.place.id, why: o.why })) });
  const main = (i) => { const c = i.changes.find((x) => x.did === "dropped") ?? i.changes[0]; return { date: i.date, state: i.state, home: i.home, station: c?.station ?? null, n: i.order.length }; };
  const WORK = {
    impact: (q) => q.dates.map((date) => () => main(impact(D, tt, full({ ...q.ask, start: q.starts?.[date] ?? q.ask.start }), [date])[0])),
    ends: (q) => q.asks.map((a) => () => ({ key: a.key, shut: a.key && by.has(a.key) && !hoursOn(by.get(a.key), a.date), ...small(planDay(D, tt, full(a))) })),
    swaps: (q) => [() => swaps(D, tt, full(q.ask), q.id).map((s) => ({ id: s.place.id, ...small(s.plan) }))],
    repairs: (q) => [() => { const r = repairs(D, tt, full(q.ask), q.dates); return { start: r.start && { start: r.start.start, end: r.start.plan.end }, date: r.date && { date: r.date.date, end: r.date.plan.end } }; }],
  };
  return (q, reply) => {
    if (q.job === "walks") { walks = q.walks; return; }
    const mine = turn[q.job] = (turn[q.job] ?? 0) + 1, list = WORK[q.job](q);
    const step = () => { if (mine !== turn[q.job]) return; const t0 = performance.now(), out = []; while (list.length && performance.now() - t0 < 24) out.push(list.shift()()); reply({ job: q.job, id: q.id_, out, done: !list.length }); if (list.length) setTimeout(step, 0); };
    setTimeout(step, 0);
  };
}
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) { let run; onmessage = ({ data: q }) => { if (q.job === "start") run = jobs(q); else run(q, (r) => postMessage(r)); }; }
