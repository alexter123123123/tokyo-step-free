import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { T, day, longDay, month, cardJa, bearing, describeMap, walkNote } from "../app/text.js";

// One value per field name described at the top of text.js. Reading a field that isn't here fails the test.
const FIELDS = { n: 2, m: 640, m2: 420, min: 75, t: "16:50", was: "10:22", a: "10:00", b: "16:00", d: "D8", mo: "MO", s: "STA", s2: "STB", p: "PLA", p2: "PLB", e: "A6", i: 0, j: 2, of: 3, up: 15, down: 4, pct: 9, days: 16, c: 5, k: "left", w: "WHERE", f: "B2",
  from: "F1", to: "F2", on: true, dir: "DIR", line: "LINE", state: "STATE", why: "WHY", list: [[4, 3], [5, 1]], places: ["PLA", "PLB"], xs: ["exit A1", "exit A2"], lo: 5, hi: 8, y: "2026", trips: "30,863", hit: "6,618", kept: "4,556", stations: 12, start: "09:30" };
const EDGE = [{}, { n: 1, min: 5, m: 1140 }, { n: 0, min: 60, m: 0 }, { n: -0.5, e: "中之橋口" }, { n: -3, i: 1, j: 1 }, { n: -1.5, i: 2, j: 0 }];
const leaves = (o, path = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? leaves(v, `${path}${k}.`) : [[`${path}${k}`, v]]));
const run = (f, extra) => {
  const read = new Set(), o = { ...FIELDS, ...extra };
  const text = f(new Proxy(o, { get: (x, k) => { if (!(k in x)) throw new Error(`unknown field "${String(k)}"`); read.add(k); return x[k]; } }));
  return { text, read: [...read].sort().join() };
};
const good = (key, text) => {
  assert.equal(typeof text, "string", key); assert.ok(text.trim(), `${key} is empty`);
  assert.doesNotMatch(text, /undefined|null|NaN|\[object|Infinity/, `${key}: ${text}`);
};
const texts = (lang) => leaves(T[lang]).flatMap(([k, v]) => (typeof v === "function" ? EDGE.map((x) => [k, run(v, x).text]) : [[k, v]]));

test("English and Japanese have the same keys, of the same kind", () => {
  const shape = (l) => leaves(T[l]).map(([k, v]) => `${k}:${typeof v}`);
  assert.deepEqual(shape("ja"), shape("en"));
});
test("every string and every function gives text, also for 0, 1 and odd values", () => { for (const l of ["en", "ja"]) for (const [k, x] of texts(l)) good(`${l}.${k}`, x); });
test("both languages use the same facts: nothing is left out of a translation", () => {
  const ja = new Map(leaves(T.ja));
  // English also needs the count for "An elevator is" / "The elevators are"; Japanese has no plural
  const drop = (r) => r.split(",").filter((x) => x !== "n").join();
  for (const [k, f] of leaves(T.en)) if (typeof f === "function") {
    const a = run(f).read, b = run(ja.get(k)).read;
    if (k.startsWith("why.")) assert.equal(drop(a), drop(b), k); else assert.equal(a, b, k);
  }
});
const SAYS_AI = new Set(["ab_ai", "pg.dev_match"]);  // "AI" is banned as a selling word; these two say plainly how the site was made
test("the wording rules of the product spec", () => {
  for (const [k, y] of texts("en")) {
    const x = SAYS_AI.has(k) ? y.replace(/\bAI\b/g, "") : y;
    assert.doesNotMatch(x, /[\u2013\u2014]| - /, `dash in ${k}: ${x}`);
    assert.doesNotMatch(x, /\b(lifts?|prams?|unreachable|barrier-free|seamless\w*|effortless\w*|discover|unlock|ultimate|world's|the only day|AI)\b/i, `${k}: ${x}`);
    if (k !== "other_lang") assert.doesNotMatch(x, /[ぁ-んァ-ヶ一-龠]/, `Japanese in ${k}`);
  }
  for (const [k, x] of texts("ja")) assert.doesNotMatch(x, /[\u2013\u2014]|到達不能|世界初|日本初/, `${k}: ${x}`);
});
test("every note on a walk has its Japanese", () => {
  const w = JSON.parse(readFileSync(new URL("../app/data/walks.json", import.meta.url))), notes = new Set([...Object.values(w.places).flatMap((p) => Object.values(p.routes)), ...Object.values(w.between)].map((r) => r.note).filter(Boolean));
  for (const n of notes) { const o = walkNote("ja", n); assert.equal(o.lang, "ja", n); assert.doesNotMatch(o.text, /[a-z]{4}/, o.text); assert.equal(walkNote("en", n).text, n); }
});
test("titles and descriptions fit a search result", () => {
  const real = { en: { s: "Shinjuku-nishiguchi", d: "Tue, Jan 19", mo: "January 2027" }, ja: { s: "国立競技場", d: "1月19日(火)", mo: "2027年1月" } };
  for (const l of ["en", "ja"]) for (const [name, x] of Object.entries(T[l].seo)) {
    const s = (v) => (typeof v === "function" ? run(v, real[l]).text : v), [tMax, dMax] = l === "en" ? [60, 165] : [36, 95];
    assert.ok(s(x.title).length <= tMax, `${l}.${name}: title ${s(x.title).length}`); assert.ok(s(x.desc).length <= dMax, `${l}.${name}: description ${s(x.desc).length}`);
  }
});
test("dates, the staff card and the map in words", () => {
  assert.equal(day("en", "2027-01-19"), "Tue, Jan 19"); assert.equal(day("ja", "2027-01-19"), "1月19日(火)");
  assert.equal(longDay("en", "2027-01-19"), "Tuesday, January 19, 2027"); assert.equal(month("en", "2027-01-19"), "January 2027"); assert.equal(month("ja", "2027-01"), "2027年1月");
  for (const id of Object.keys(T.ja.card)) assert.match(cardJa(id, FIELDS), /[ぁ-ん]/);
  assert.equal(bearing([139.7, 35.6], [139.7, 35.7]).dir, 0); assert.equal(bearing([139.7, 35.6], [139.8, 35.6]).dir, 2); assert.equal(bearing([139.7, 35.6], [139.69, 35.61]).dir, 7);
  const m = { date: "2027-01-19", from: "Shinjuku-nishiguchi", at: [139.6991, 35.6934], start: "09:30", end: "18:39", closed: [{ station: "Ueno-okachimachi", a: "10:00", b: "16:00" }],
    stops: [{ name: "Tokyo Tower", at: [139.74556, 35.65861], station: "Akabanebashi", a: "12:21", b: "13:51", walk: { m: 707, min: 11 } }, { name: "Ameyoko", at: [139.7745, 35.7095], station: "Ueno-okachimachi", a: "16:50", b: "17:50" }] };
  for (const l of ["en", "ja"]) for (const x of [m, { ...m, closed: [] }, { ...m, closed: null }, { ...m, stops: [] }]) describeMap(l, x).forEach((s) => good("describe", s));
  assert.match(describeMap("en", m).join(" "), /Stop 1 is Tokyo Tower.*southeast of your start.*Stop 2 is Ameyoko.*northeast of the stop before/);
});
test("no page may be kept by a web archive", () => {
  const app = new URL("../app/", import.meta.url), pages = readdirSync(app, { recursive: true }).filter((f) => f.endsWith(".html"));
  for (const f of pages) { const h = readFileSync(new URL(f, app), "utf8"); if (!h.includes("<title>Moved</title>")) assert.match(h, /<meta name="robots" content="(noindex, )?noarchive">/, f); }
  assert.match(readFileSync(new URL("_headers", app), "utf8"), /^\/\*\n(?:  .*\n)*  X-Robots-Tag: noarchive$/m); assert.match(readFileSync(new URL("robots.txt", app), "utf8"), /archive\.org_bot\n(?:User-agent.*\n)*Disallow: \/\n\nUser-agent: \*\nAllow: \//); assert.ok(pages.length > 30, `${pages.length}`);
});
test("the day with small children keeps its word: a changing table within 400 m of every stop", () => {
  const J = (f) => JSON.parse(readFileSync(new URL(`../app/data/${f}.json`, import.meta.url))), days = J("places").days.filter((d) => d.changing), wc = J("toilets"), by = new Map(wc.sites.map((s) => [s.id, s])); assert.equal(days.length, 1);
  for (const d of days) for (const p of d.places) assert.ok((wc.near.places[p] ?? []).some(([id, m]) => m <= 400 && by.get(id).toilets.some((x) => x.nappy)), p);
});
test("the count on the About page is the count of the planner", async () => {
  const x = JSON.parse(readFileSync(new URL("../data/impact.json", import.meta.url))), { count, dates } = await import("../tools/impact.mjs"); assert.deepEqual(x.days.map((d) => d.date), dates);
  for (const k of ["trips", "hit", "kept"]) assert.equal(x[k], x.days.reduce((n, d) => n + d[k], 0), k); assert.deepEqual(count("2027-01-19"), x.days.find((d) => d.date === "2027-01-19"), "run node tools/impact.mjs again");
});
test("your stations: closures by date, and a calendar file that calendars can read", async () => {
  const { names, upcoming, calendar } = await import("../app/mine.js"), J = (f) => JSON.parse(readFileSync(new URL(`../app/data/${f}.json`, import.meta.url))), all = J("stations").all, cl = J("closures").closures, by = names(all);
  assert.deepEqual(by.get("daimon").codes.sort(), ["A-09", "E-20"]); for (const s of all.filter((x) => x.other)) assert.ok(!by.get(by.has(s.en.toLowerCase()) ? s.en.toLowerCase() : "")?.codes.includes(s.code), s.code);
  const l = upcoming(cl, by, ["daimon", "ueno-okachimachi"], "2027-01-01"); assert.equal(new Set(l.map((c) => c.slug + c.date)).size, l.length, "one entry per station and day"); assert.equal(l.find((c) => c.slug === "daimon" && c.date === "2027-01-25").lifts.length, 4); assert.ok(l.length >= 3 && l.every((c, i) => !i || c.date >= l[i - 1].date)); assert.equal(upcoming(cl, by, ["daimon"], "2027-02-01").length, 0);
  for (const lang of ["en", "ja"]) { const f = calendar(l, by, lang, new Date("2026-12-31T00:00:00Z")); assert.equal((f.match(/BEGIN:VEVENT/g)).length, l.length); assert.equal(new Set(f.match(/UID:.*/g)).size, l.length, "own numbers"); assert.match(f, /^BEGIN:VCALENDAR\r\n[\s\S]*END:VCALENDAR\r\n$/);
    for (const x of f.split("\r\n")) assert.ok(Buffer.byteLength(x) <= 75, x); assert.match(f, /DTSTART:20270119T010000Z\r\nDTEND:20270119T070000Z/); assert.doesNotMatch(f, /undefined|NaN/); }
});
