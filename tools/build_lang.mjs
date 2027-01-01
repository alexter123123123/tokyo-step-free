// The names and notes of our data in every language but English and Japanese.
//   data/lang/<l>.json   { "English text": "translation" }, written by translators
//   app/lang/keys.js     every English text, once; app/lang/data-<l>.js the translations in the same order (see app/learn.js)
// node tools/build_lang.mjs           writes the files and says what is missing          node tools/build_lang.mjs --keys=<file>   only writes the list to translate
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { OTHERS, sentences } from "../app/langs.js"; import { HOLIDAYS } from "../app/words.js";
const U = (f) => new URL(`../${f}`, import.meta.url), J = (f) => JSON.parse(readFileSync(U(f), "utf8")), arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s)));
const groups = {}, put = (g, s) => { if (s && /[A-Za-z]/.test(s)) (groups[g] ??= new Set()).add(s); }, each = (g, s) => { for (const x of sentences(s)) put(g, x); };
const pl = J("app/data/places.json"), lunch = J("app/data/lunch.json"), wc = J("app/data/toilets.json"), walks = J("app/data/walks.json"), st = J("app/data/stations.json"), cl = J("app/data/closures.json"), net = J("app/data/network.json");
const app = readFileSync(U("app/app.js"), "utf8"), stage = readFileSync(U("app/stage.js"), "utf8");
for (const s of st.all) put("stations", s.en); for (const s of net.stations) put("stations", s.en); for (const m of stage.match(/const KNOWN = (\[\[.*?\]\]);/)[1].matchAll(/\["([^"]+)", "/g)) put("map names", m[1]);
for (const l of net.lines) put("lines", l.en);
for (const p of pl.places) { put("places", p.name); each("places", p.why); each("places", p.access.note); each("places", p.access.limit); each("places", p.closedNote); } for (const [, a] of app.match(/const SHORT = (\{.*?\});/)[1].matchAll(/: "([^"]+)"/g)) put("places", a);
for (const d of pl.days ?? []) put("days", d.name); for (const p of Object.values(pl.pictures ?? {})) each("pictures", p.alt);
for (const v of Object.values(lunch).flatMap((x) => (Array.isArray(x) ? x : typeof x === "object" && x ? Object.values(x).flat() : []))) if (v && typeof v === "object") for (const k of ["name", "what", "note", "tip", "building"]) (k === "name" || k === "building" ? put : each)("lunch", v[k]);
for (const r of [...Object.values(walks.places).flatMap((p) => [...Object.values(p.routes), p]), ...Object.values(walks.between)]) { each("walks", r.note); put("walks", r.entrance); }
for (const s of wc.sites) { put("restrooms", s.en); for (const x of s.toilets) { put("restrooms", x.spot); each("restrooms", x.note); } }
for (const s of st.all) for (const l of s.lifts ?? []) put("elevators", l.en); for (const c of cl.closures) put("elevators", c.whereEn);
for (const [h] of Object.values(HOLIDAYS)) put("holidays", h); for (const x of ["Toei's open data", "GSI tile list", "Restroom data", "Tokyo open data catalog"]) put("links", x);
for (const f of ["data/lift-matching.csv"]) for (const m of readFileSync(U(f), "utf8").split("\n").slice(1)) { const n = m.match(/,(?:"((?:[^"]|"")*)"|([^,]*)),(?:"(?:[^"]|"")*"|[^,]*)\r?$/); each("matching", (n?.[1] ?? n?.[2] ?? "").replaceAll('""', '"').replace(/\blift\b/g, "elevator").replace(/\blifts\b/g, "elevators")); }
const keys = [...new Set(Object.values(groups).flatMap((g) => [...g]))].sort();
if (arg.keys) { writeFileSync(arg.keys, JSON.stringify(Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, [...v].sort()])), null, 1)); console.log(Object.entries(groups).map(([k, v]) => `${k} ${v.size}`).join(", "), keys.length, `${keys.join("").length} characters`); process.exit(); }
writeFileSync(U("app/lang/keys.js"), `export default ${JSON.stringify(keys)};\n`);
/** Station names: readers of these scripts get the signs' own names; everywhere else the Roman letters of the signs are right, so a missing name is no gap. */
const roman = new Set([...groups.stations, ...groups["map names"]]);
for (const l of OTHERS) { if (!existsSync(U(`data/lang/${l}.json`))) { console.log(`${l}: no data/lang/${l}.json`); continue; } const d = J(`data/lang/${l}.json`), gone = keys.filter((k) => !d[k] && (/^(ko|zh)/.test(l) || !roman.has(k)));
  writeFileSync(U(`app/lang/data-${l}.js`), `export default ${JSON.stringify(keys.map((k) => (d[k] && d[k] !== k ? d[k] : 0)))};\n`); if (gone.length) { console.log(`${l}: ${gone.length} missing, such as ${gone.slice(0, 5).join(" | ")}`); process.exitCode = 1; } }
