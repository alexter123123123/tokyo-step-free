// Is the data still good? Run each week by .github/workflows/fresh.yml; a failure sends the owner of the repository a mail.
//   node tools/fresh.mjs [address of the site]
const site = process.argv[2] ?? "https://tokyostepfree.com", j = async (p) => { const r = await fetch(site + p); if (!r.ok) throw Error(`${p}: ${r.status}`); return r.json(); };
const [feed, lifts, cl] = await Promise.all(["/feed/lift-alerts.json", "/feed/elevators.json", "/data/closures.json"].map(j)), today = new Date(Date.now() + 9 * 36e5), iso = (d) => d.toISOString().slice(0, 10), bad = [];
const next = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1)), month = iso(next).slice(0, 7);
if (!cl.meta.months.includes(iso(today).slice(0, 7))) bad.push(`no closure dates for this month, ${iso(today).slice(0, 7)}`);
if (today.getUTCDate() >= 27 && !cl.meta.months.includes(month)) bad.push(`no closure dates yet for ${month}: run the steps under "New month" in README.md`);
const ids = new Set(lifts.closures.map((c) => c.alert_id)); if (feed.entity.some((e) => !ids.has(e.id))) bad.push("the feed and the elevator file name different closures");
console.log(`${site}: months ${cl.meta.months.join(", ")}, ${feed.entity.length} alerts`); if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
