// Writes every page around the map as a real HTML file, English and Japanese, from app/text.js and app/data/.
//
//     node tools/build_pages.mjs                      the pages, sitemap, headers and redirects. Draws the small maps that are missing
//     node tools/build_pages.mjs --stations=daimon    fewer station pages: the first one and the ones named (all 12 with our own steps is the default)
//     node tools/build_pages.mjs --listed=all         a page for every station on Toei's list; without it only the sample, Asakusa (founder rule: one first, the rest after a yes)
//     node tools/build_pages.mjs --pictures           draws the small maps again (after a change in basemap.js, walks.json or places.json)
//     node tools/build_pages.mjs --share              draws the share image again; --share=/ takes it from the main page instead
//     node tools/build_pages.mjs --date=2027-01-05    builds as if it were that day in Tokyo
//
// Run it after every new month of closures and after every change of app/index.html (ja/index.html is made from it). It ends with a check of every
// link, picture and script the pages name. Needs Chromium through Playwright, for the closures page and the pictures.
import { readFileSync as read, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { T, day, longDay, month, walkNote } from "../app/text.js"; import { HOLIDAYS, T as WORDS, exitName } from "../app/words.js"; import { LANGS, F, dress, glue, kanji, loc, orig, pre, rtl, tr, use } from "../app/langs.js"; import { learnPages } from "../app/learnpages.js"; import { toeiExits, toeiCodes } from "./toei_list.mjs";
import { cutaway, describe } from "../app/cutaway.js";
import { follow, esc, ICON, strip, state, steps, drawing, verdict, today, liftWords } from "../app/pages.js";
import { closedOn } from "../app/network.js";
import { browser, stationMaps, closuresHtml, share } from "./page_pictures.mjs";

const TOKYO = new URL("../", import.meta.url), APP = new URL("app/", TOKYO), SITE = "https://tokyostepfree.com", MAIL = "hello@tokyostepfree.com", REPO = "https://github.com/alexter123123123/tokyo-step-free";
const LIST = "https://www.kotsu.metro.tokyo.jp/subway/kanren/inspection.html", CC = Object.fromEntries(Object.keys(LANGS).map((l) => [l, `https://creativecommons.org/licenses/by/4.0/${{ en: "", ja: "deed.ja", ko: "deed.ko", "zh-Hant": "deed.zh-hant", "zh-Hans": "deed.zh-hans", fr: "deed.fr", es: "deed.es", de: "deed.de", it: "deed.it", uk: "deed.uk", pt: "deed.pt-br", nl: "deed.nl", tr: "deed.tr", pl: "deed.pl", id: "deed.id" }[l] ?? ""}`]));
const FIRST = ["ueno-okachimachi"], SOURCES = JSON.parse(read(new URL("../data/lifts/sources.json", import.meta.url), "utf8"));  // "open" or "pdf", by month
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s)));
const J = (f) => JSON.parse(read(new URL(`data/${f}.json`, APP)));
const [st, cl, net, places, toilets, shapes, oedo] = ["stations", "closures", "network", "places", "toilets", "shapes", "oedo"].map(J), walks = existsSync(new URL("data/walks.json", APP)) ? J("walks") : null, feed = { entity: [], ...JSON.parse(read(new URL("feed/lift-alerts.json", APP))) };
const PHOTOS = places.pictures ?? {}, photoName = (l, id) => { const p = places.places.find((x) => x.id === id); return l === "ja" ? p.ja : p.name; };
const VALID = JSON.parse(read(new URL("data/feed-validated.json", TOKYO)));  // written by tools/validate_feed.py: which file the validator read, and when
const URLS = { gsi: "https://maps.gsi.go.jp/development/ichiran.html", mlit: "https://ckan.hokonavi.go.jp/", pdl: "https://www.digital.go.jp/resources/open_data/public_data_license_v1.0", osm: "https://www.openstreetmap.org/copyright", odbl: "https://opendatacommons.org/licenses/odbl/1-0/" };
const OTHER = st.all.filter((s) => s.other);  // stations Toei's list leaves out: "no closure listed" would be false there
const NOW = arg.date ?? today(), SEASON = NOW < "2027-01-01" ? "2027-01-01" : NOW, MONTHS = cl.meta.months, LAST = MONTHS.at(-1), CLOSURES = cl.closures.filter((c) => c.date).sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code)), SOON = CLOSURES.filter((c) => c.date >= NOW);
const SLUGS = arg.stations && arg.stations !== "mapped" ? [...new Set([...FIRST, ...arg.stations.split(",")])].filter((k) => st.paths[k]) : Object.keys(st.paths);
const isPdf = (m) => SOURCES[m] === "pdf", p = (s, cls) => `<p${cls ? ` class="${cls}"` : ""}>${esc(s)}</p>`, a = (href, s, more = "") => `<a href="${esc(href)}"${more}>${esc(s)}</a>`;
const written = [], put = (path, text) => { const u = new URL(path, APP); mkdirSync(new URL("./", u), { recursive: true }); writeFileSync(u, path.startsWith("ja/") ? text.replaceAll("。 ", "。") : text); written.push(path); };
const mail = (s = MAIL) => `<!--email_off--><a href="mailto:${MAIL}">${esc(s)}</a><!--/email_off-->`;

// ---------- the frame ----------
const PAGES = { closures: "/closures/", developers: "/developers/", operators: "/operators/", about: "/about/" };
const DO = "langs" in arg ? ["en", "ja", ...arg.langs.split(",").filter(Boolean)] : Object.keys(LANGS);  // --langs=ko,de builds only these besides English and Japanese
const altern = (path) => [...Object.keys(LANGS).map((l) => [l, `${SITE}${pre(l)}${path}`]), ["x-default", `${SITE}${path}`]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}">`).join("\n");
const social = (lang, path, title, desc) => `<meta property="og:type" content="website">
<meta property="og:site_name" content="${T[lang].brand}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${pre(lang)}${path}">
<meta property="og:locale" content="${loc(lang).split("-u-")[0].replace("-", "_")}">
<meta property="og:image" content="${SITE}/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;
/** Links to the same page in every language, for readers without scripts and for search engines. */
const languages = (at) => `<ul class="langs">${Object.entries(LANGS).map(([l, x]) => `<li><a href="${pre(l)}${at}" lang="${l}" hreflang="${l}"><i class="fl" data-f="${l}"></i>${x.name}</a></li>`).join("")}</ul>`;
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1f40be" d="M0 0h24v24H0z"/><path fill="#f8f7f3" d="M7 6.5 11.200 13.900H2.800zM17 17.5 12.800 10.100h8.400z"/></svg>';

/** One page. path is the English address; data goes to pages.js; ld is structured data and says only what the page says. */
function page(lang, path, { kind, title, desc, share: say, body, ld, data, head = "", index = true }) {
  const t = T[lang], home = `${pre(lang)}/`, at = index ? path : "/", nav = [[home, t.nav_day], [`${pre(lang)}/closures/`, t.nav_closures], [`${pre(lang)}/developers/`, t.nav_dev], [`${pre(lang)}/about/`, t.nav_about]];
  const links = nav.map(([u, s]) => `<li>${a(u, s, u === `${pre(lang)}${path}` ? ' aria-current="page"' : "")}</li>`).join(""), all = ld ? [].concat(ld) : [];
  return `<!doctype html>
<html lang="${lang}"${rtl(lang) ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${SITE}${pre(lang)}${path}">
${altern(path)}
${social(lang, path, title, say ?? desc)}
<meta name="robots" content="noarchive">` : '<meta name="robots" content="noindex, noarchive">'}
<meta name="theme-color" content="#f8f7f3">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="manifest" href="${pre(lang)}/app.webmanifest">
<link rel="preload" href="/fonts/big.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/pages.css">
${head}${all.map((x) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...x }).replaceAll("<", "\\u003c")}</script>\n`).join("")}</head>
<body data-page="${kind}">
<a class="skip" href="#main">${esc(t.pg.skip)}</a>
<header>
<div class="bar">
<a class="brand" href="${home}">${LOGO}<span>${t.brand}${lang === "ja" ? `<small>${esc(t.tagline)}</small>` : ""}</span></a>
<nav aria-label="${esc(t.nav)}"><ul>${links}</ul></nav>
<label class="lng"><i class="fl" data-f="${lang}"></i><span>${LANGS[lang].name}</span><svg class="down" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l9 9 9-9"/></svg><select aria-label="${esc(t.lang_label)}" data-x="${esc(WORDS[lang].ask.close)}">${Object.entries(LANGS).map(([l, x]) => `<option value="${pre(l)}${at}" data-l="${l}" lang="${l}"${l === lang ? " selected" : ""}>${x.name}</option>`).join("")}</select></label>
<details class="menu"><summary>${esc(t.pg.menu)}</summary><nav aria-label="${esc(t.nav)}"><ul>${links}</ul></nav></details>
</div>${lang === "en" || lang === "ja" ? "" : p(t.mt, "mt")}
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer>
<div>
<ul>${links}<li>${a(`${pre(lang)}/about/#sources`, t.src_link)}</li></ul>
${languages(at)}
<p>${esc(t.foot)}</p>
<p>${esc(t.unofficial)} ${esc(t.fetched({ d: longDay(lang, cl.meta.fetched) }))}${lang === "ja" ? "" : glue(lang).full} ${a("https://www.openstreetmap.org/copyright", "© OpenStreetMap")}</p>
<p>${mail()}</p>${lang === "ja" ? p(t.mt) : ""}
</div>
</footer>
<p id="say" class="sr" role="status"></p>
${data ? `<script type="application/json" id="data">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>\n` : ""}<script type="module" src="/pages.js"></script>
</body>
</html>
`;
}
const table = (cols, rows, caption) => `<table>${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
const hours = (lang, c) => T[lang].until({ a: c.from, b: c.to });
/** Where the dates come from. January came from PDFs, so it never carries the open license. */
const origin = (lang, months, more = "") => `${months.filter(isPdf).map((m) => p(T[lang].pg.pdf({ mo: month(lang, m) }))).join("")}<p class="go">${a(LIST, T[lang].proof)}${more}</p>`;

// ---------- one station ----------
const MAP = [900, 620];  // the size the maps are drawn at; the page shows their middle
/** Pixels from the middle of a map drawn at a zoom, as MapLibre counts them. */
const off = (mid, z, c) => { const k = 512 * 2 ** z, y = (v) => Math.log(Math.tan(Math.PI / 4 + (v * Math.PI) / 360)) / (2 * Math.PI); return [((c[0] - mid[0]) / 360) * k, (y(mid[1]) - y(c[1])) * k]; };
const pin = (mid, z, c, html, cls) => { const [x, y] = off(mid, z, c).map(Math.round); return Math.abs(x) > MAP[0] / 2 - 20 || Math.abs(y) > MAP[1] / 2 - 20 ? "" : `<span class="pin ${cls}" style="--x:${x}px;--y:${y}px">${html}</span>`; };
const mins = ({ walk, w }) => (sound(walk) ? walk.min : w.walkMin);
const near = (slug) => places.places.map((q) => ({ q, w: q.stations.find((s) => s.id === slug) })).filter((x) => x.w).map((x) => ({ ...x, walk: walks?.places?.[x.q.id]?.routes?.[slug] })).sort((x, y) => mins(x) - mins(y)).slice(0, 8);
/** A walk our sources disagree about is never drawn or timed like the others: its note is shown instead. */
const sound = (w) => w && w.sure !== "conflict";
function frames(slug) {  // what the two maps of a station show
  const shape = shapes.stations[slug], v = verdict({ ...st, closures: CLOSURES, months: MONTHS }, slug, NOW), exit = shape.exits[v.exit], list = near(slug), pts = [exit?.at ?? st.paths[slug].c, ...list.map((x) => x.q.coords)];
  const xs = pts.map((c) => c[0]), ys = pts.map((c) => c[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  let z = 16; while (z > 12 && pts.some((c) => { const [x, y] = off(mid, z, c); return Math.abs(x) > 140 || Math.abs(y) > 175; })) z -= 0.1;
  return { street: { mid: exit?.at ?? st.paths[slug].c, z: 16.4 }, near: { mid, z: Math.round(z * 10) / 10, lines: list.flatMap((x) => (sound(x.walk) && x.walk.line ? [x.walk.line] : [])) } };
}
const mapBox = (src, alt, pins, more = "") => `<div class="map${more}"><div class="ground"><img src="${src}" width="${MAP[0]}" height="${MAP[1]}" alt="${esc(alt)}" loading="lazy" decoding="async">${pins}</div><p class="osm">${a("https://www.openstreetmap.org/copyright", "© OpenStreetMap")}</p></div>`;

/** The ministry's slopes and widths on the way, in words. */
function insideOf(lang, slug, e) {
  const t = T[lang], x = st.paths[slug].inside, w = x?.ways[e]; if (!w) return p(t.slope_unknown, "small");
  return `<p class="ins">${esc([t.inside_slope({ lo: w.slope[0], hi: w.slope[1] }), t.inside_width({ lo: w.width[0], hi: w.width[1] }), w.step === 0 && t.inside_step, w.end && t.inside_end, slug === "shinjuku" && t.door_note].filter(Boolean).join(" "))}</p><p class="small">${esc(t.inside_src)} ${a(x.url, t.inside_link)}</p>`;
}
function station(lang, slug) {
  const dot = `${glue(lang).full}${glue(lang).sp}`, pic = kanji(lang) ? "ja" : "en", t = T[lang], g = t.pg, sp = st.paths[slug], shape = shapes.stations[slug], s = sp[F(lang)], code = sp.code, mine = CLOSURES.filter((c) => c.code === code), data = { closures: mine, months: MONTHS, paths: { [slug]: sp } };
  const v = verdict(data, slug, NOW), e = v.exit, way = e && Object.values(sp.ways[e].in)[0], n = way?.steps.filter((x) => x.k === "lift").length, f = frames(slug), path = `/station/${slug}/`, img = (k) => `/station/${slug}/${k}-${pic}.webp`;
  const say = describe(shape, { lang, way: e }), exits = Object.entries(shape.exits), others = exits.filter(([k]) => k !== e), alone = others.every(([, x]) => !x.elevator), name = (k) => (lang !== "ja" && lang !== "en" ? exitName(lang, k) : lang === "ja" ? (/口$/.test(k) ? k : `${k}出口`) : k === "中之橋口" ? "Nakanohashi exit" : k === "赤羽橋口" ? "Akabanebashi exit" : /^[A-Z]?\d/.test(k) ? `Exit ${k}` : `${k} exit`);
  const skip = describe(shape, { lang: "en", way: e }).notes.map((x) => !/car |other exits|Other exits/.test(x)), extra = say.notes.filter((x, i) => x.length && skip[i]);  // the exits and the cars have their own sections
  const cars = Object.entries(shape.platforms), key = ([, q]) => JSON.stringify([q.ok, q.lift]), same = cars.every((c) => key(c) === key(cars[0]));
  const trains = (same ? [cars[0]] : cars).map(([k, q]) => `<div class="train">${same ? "" : `<h3>${esc(q.next ? g.st_car_to({ n: k, s: q.next[F(lang)] || q.next.en }) : g.st_car_end({ n: k }))}</h3>`}<ol class="cars" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => { const d = q.ok.filter((o) => o[0] === i + 1).map((o) => o[1]), l = q.lift.some((o) => o[0] === i + 1); return `<li class="${d.length ? "best" : ""}"><b>${i + 1}</b><span class="doors">${[1, 2, 3].map((o) => `<i${d.includes(o) ? ' class="on"' : ""}></i>`).join("")}</span>${l ? ICON.lift : ""}</li>`; }).join("")}</ol><p>${q.ok.length ? `<strong>${esc(t.door({ list: q.ok }))}</strong> ${esc(g.st_car)} ${esc(t.door_why({ mo: month(lang, shapes.meta.doors.asOf) }))}` : `<strong>${esc(t.door_none({ s, mo: month(lang, shapes.meta.doors.asOf) }))}</strong>`} ${esc(g.st_car_lift({ list: q.lift }))}${same && cars.length > 1 ? ` ${esc(g.st_car_same)}` : ""}</p></div>`).join("");
  const sites = Object.fromEntries(toilets.sites.map((x) => [x.id, x])), wc = (toilets.near.stations[slug] ?? []).slice(0, 4).map(([id, m]) => {
    const x = sites[id], o = x.toilets[0], has = [[o.ostomate, t.wc_ostomy], [o.bed, t.wc_bed], [o.nappy, t.wc_baby]].filter(([y]) => y).map(([, y]) => y), hrs = o.hours ?? [], all = hrs.length && hrs.slice(0, 7).every((h) => h === "24h") ? t.wc_all : null, own = x.kind === "station" && x.line === code[0] && m <= 60;
    return `<li>${x.photo ? `<img src="/${x.photo}" alt="" width="320" height="240" loading="lazy" decoding="async">` : '<span class="nophoto"></span>'}<div><h3>${esc(x[F(lang)])}</h3><p><strong>${esc(own ? g.wc_in : t.wc_near({ m }))}</strong>${dot}${esc([g.wc_floor({ s: o.floor }), all, ...has].filter(Boolean).join(glue(lang).sep))}</p>${o.checked ? p(g.wc_checked({ mo: month(lang, o.checked) }), "small") : ""}</div></li>`;
  }).join("");
  const list = near(slug), nearHtml = list.map(({ q, w, walk }, i) => { const ok = sound(walk), note = walk?.note && walkNote(lang, walk.note); return `<li><b class="no">${i + 1}</b><div><h3>${esc(lang === "ja" ? q.ja : q.name)}</h3><p>${esc(lang === "ja" ? q.whyJa : q.why)}</p><p><strong>${esc(ok ? t.walk({ m: walk.m, min: walk.min }) : t.about({ min: w.walkMin }).replace(/^./, (c) => c.toUpperCase()))}</strong>${dot}${ok && walk.exit !== e ? `${esc(t.street_exit({ e: walk.exit }))}${dot}` : ""}${!ok ? "" : walk.up === null ? esc(g.slope_none) : `${esc(t.climb({ up: Math.round(walk.up), down: Math.round(walk.down) }))}${dot}${walk.over5 ? esc(t.steep({ pct: walk.steepest, m: walk.over5 })) : ""}`}</p>${note ? `<p class="note"${note.lang === lang ? "" : ` lang="${note.lang}"`}>${esc(note.text)}</p>` : ""}<p>${esc(t.acc[q.access.status])}${dot}${walk ? esc(t.sure[walk.sure] ?? "") : ""}</p>${a(`${pre(lang)}/#d=${SEASON}&from=${slug}&p=${q.id}`, g.add_day({ p: lang === "ja" ? q.ja : q.name }), " data-day")}</div></li>`; }).join("");
  const shut = mine.filter((c) => c.date >= NOW), rows = shut.map((c) => `<tr data-date="${c.date}"><th scope="row">${esc(day(lang, c.date))}</th><td>${esc(liftWords(c, lang))}${c.route ? `<small>${esc(t.st_onroute)}</small>` : ""}</td><td>${esc(hours(lang, c))}</td></tr>`);
  const next = plusMonth(LAST), sum = e ? t.st_answer({ e, n, min: way.min }) : t.state_more["no-path"], seo = e ? t.seo.station : t.seo.station_dates;
  const body = `<div class="first">
<div class="head">
<h1>${esc(g.st_h1({ s }))}</h1>
${e ? `<p class="answer"><strong>${esc(g.st_in({ e }))}</strong> ${esc(g.st_facts({ n, min: way.min }))}</p>` : `<p class="answer none"><strong>${esc(t.state["no-path"])}</strong> ${esc(t.state_more["no-path"])}</p>`}
</div>
<div class="stage"><div id="cut">${[[360, "narrow"], [820, "wide"]].map(([w, c]) => `<div class="${c}">${drawing(lang, data, shape, slug, NOW, w, `c${w}`)}</div>`).join("")}</div></div>
<section class="way" aria-labelledby="way-h"><h2 id="way-h">${esc(t.cut_text)}</h2><p id="follow">${esc(follow(lang, data, shape, slug, NOW))}</p><ol id="steps" class="steps">${steps(lang, data, shape, slug, NOW)}</ol>${extra.map((x) => p(x, "small")).join("")}${insideOf(lang, slug, e)}${p(t.margin({ b: "16:00", t: "16:30" }), "small")}</section>
<section class="when" aria-labelledby="when-h">
<div id="state" class="state" role="status">${state(lang, data, slug, NOW)}</div>
<h2 id="when-h">${esc(g.st_dates)}</h2>
<div id="strip" class="strip" role="group" aria-label="${esc(t.strip_h)}">${strip(lang, data, slug, NOW, NOW)}</div>
<p class="go">${e ? a(`${pre(lang)}/#d=${SEASON}&from=${slug}`, t.st_plan({ s }), ' class="btn" data-day') : a(`${pre(lang)}/#station=${slug}`, g.more_st({ s }), ' class="btn"')}${a(LIST, t.proof)}</p>
</section>
</div>
${e ? `<section class="split" aria-labelledby="street-h">
${mapBox(img("street"), g.st_street_img({ s, e }), others.map(([k, x]) => pin(f.street.mid, f.street.z, x.at, esc(k), x.elevator ? "exit lift" : "exit")).join("") + pin(f.street.mid, f.street.z, shape.exits[e].at, `${ICON.lift}<span>${esc(name(e))}</span>`, "here"))}
<div><h2 id="street-h">${esc(g.st_street_h)}</h2>${p(alone ? g.st_street({ e }) : g.st_street_more({ e }))}<p class="go">${a(`https://www.google.com/maps/search/?api=1&query=${shape.exits[e].at[1]},${shape.exits[e].at[0]}`, t.open_walk, ' class="btn line" rel="noreferrer"')}${a(`${pre(lang)}/#station=${slug}`, g.more_st({ s }))}</p></div>
</section>` : ""}
<section class="wide" aria-labelledby="car-h"><h2 id="car-h">${esc(g.st_car_h)}</h2>${trains}</section>
${wc ? `<section class="wide" aria-labelledby="wc-h"><h2 id="wc-h">${esc(g.st_wc_h)}</h2>${p(g.st_wc)}<ul class="wc">${wc}</ul><p class="small credit">${a(toilets.meta.source, toilets.meta.credit[lang] ?? toilets.meta.credit.en)}</p></section>` : ""}
${list.length ? `<section class="split near" aria-labelledby="near-h">
${mapBox(img("near"), g.st_near_img({ s }), list.map(({ q }, i) => pin(f.near.mid, f.near.z, q.coords, i + 1, "no")).join("") + pin(f.near.mid, f.near.z, shape.exits[e]?.at ?? sp.c, `${ICON.lift}<span>${esc(e ? name(e) : s)}</span>`, "here"), " tall")}
<div><h2 id="near-h">${esc(t.st_near)}</h2>${p(list.some((x) => x.walk) ? t.walk_avoid : g.st_near)}<ol class="places">${nearHtml}</ol>${list.some((x) => sound(x.walk) && x.walk.up !== null) ? `<p class="small credit">${a(URLS.gsi, t.height_src)}</p>` : ""}</div>
</section>` : ""}
<section class="wide" aria-labelledby="all-h"><h2 id="all-h">${esc(g.st_all_h)}</h2>${rows.length ? table([t.st_date, t.st_which, t.pg.hours], rows) : p(g.st_all_none)}${rows.length ? p(g.tr, "small") : ""}${OTHER.filter((x) => x.en === sp.en).map((x) => p(t.st_uncovered({ s: glue(lang).on(x[F(lang)], t.st_line[x.line]) }))).join("")}${p(g.st_soon({ mo: month(lang, next) }))}${origin(lang, [...new Set(shut.map((c) => c.month))], a(`${pre(lang)}/closures/`, t.nav_closures))}</section>
<section class="wide" aria-labelledby="q-h"><h2 id="q-h">${esc(t.st_q({ s }))}</h2>${p(e ? `${sum} ${alone ? t.st_only({ e }) : ""}` : sum)}${p(t.planned_only)}<p class="go">${a(`${pre(lang)}/closures/#my=${slug}`, t.my.link({ s }), ' class="btn"')}<button type="button" class="btn line" data-copy hidden>${esc(t.st_save)}</button></p></section>`;
  const c = shape.exits[e]?.at ?? sp.c, ld = { "@type": "SubwayStation", name: lang === "en" ? `${s} Station` : glue(lang).station(s), alternateName: lang === "ja" ? sp.en : sp.ja, identifier: code, url: `${SITE}${pre(lang)}${path}`, geo: { "@type": "GeoCoordinates", latitude: sp.c[1], longitude: sp.c[0] }, address: { "@type": "PostalAddress", addressLocality: "Tokyo", addressCountry: "JP" } };
  return page(lang, path, { kind: "station", title: seo.title({ s }), desc: seo.desc({ s, e, n }), share: seo.share({ s }), body, ld, data: { slug, shape, data } });
}
const plusMonth = (m) => { const d = new Date(`${m}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 7); };

// ---------- closures by date ----------
const uncovered = (lang) => { const t = T[lang], ja = lang === "ja"; return t.net_uncovered({ n: OTHER.length, s: OTHER.map((x) => (ja ? `${x.ja}（${t.st_line[x.line]}、${x.other.ja}）` : `${x.en} (${t.st_line[x.line]}, ${x.other.en})`)).join(glue(lang).sep) }); };
const lineTables = (lang) => net.lines.map((l) => {
  const rows = SOON.filter((c) => c.code[0] === l.id), by = Object.fromEntries(net.stations.map((s) => [s.code, s[F(lang)]])), t = T[lang], id = orig(l, "en").split(" ")[0].toLowerCase();
  return `<details id="${id}"><summary><span class="ln ${l.id}" aria-hidden="true">${l.id}</span><span>${esc(t.st_line[l.id])}</span><small>${esc(t.pg.cl_table({ n: rows.length }))}</small></summary>${table([t.st_date, `${t.pg.stn}, ${t.st_which}`.replace(/, (?=[ぁ-ん一-龠ァ-ヶ])/, lang === "ja" ? "・" : ", "), t.pg.hours], rows.map((c) => `<tr data-date="${c.date}"><td>${esc(day(lang, c.date))}</td><th scope="row">${SLUGS.some((k) => st.paths[k].code === c.code) ? a(`${pre(lang)}/station/${SLUGS.find((k) => st.paths[k].code === c.code)}/#d=${c.date}`, by[c.code]) : esc(by[c.code])} <span class="code">${c.code}</span><small>${esc(liftWords(c, lang))}</small></th><td>${esc(hours(lang, c))}</td></tr>`))}</details>`;
}).join("");
/** True only when every closure of the list is on a working day: no Saturday, Sunday or national holiday. */
const weekdays = (l) => l.length > 0 && l.every((c) => new Date(`${c.date}T00:00:00Z`).getUTCDay() % 6 && !(c.date in HOLIDAYS));
/** Three links, about a minute: the day before, the closure day, the feed. Only while the example's closure is in the data. */
const DEMO = (lang, d) => `${pre(lang)}/#d=${d}&from=tochomae&t=0900&p=tokyo-tower,shinjuku-gyoen&m=1`;
const try60 = (lang) => { const g = T[lang].pg; if (!CLOSURES.some((c) => c.date === "2027-01-22" && c.code === "E-25")) return ""; return `<section class="wide try" aria-labelledby="try60"><h2 id="try60">${esc(g.try_h)}</h2><ol>${[[DEMO(lang, "2027-01-21"), g.try_1, g.try_1p, longDay(lang, "2027-01-21")], [DEMO(lang, "2027-01-22"), g.try_2, g.try_2p, longDay(lang, "2027-01-22")], ["/feed/lift-alerts.json", g.try_3, g.try_3p, "JSON"]].map(([u, h, x, d], i) => `<li><a href="${esc(u)}"><b>${i + 1}</b><span><strong>${esc(h)}</strong><small>${esc(d)}</small><span>${esc(x)}</span></span></a></li>`).join("")}</ol></section>`; };
/** What goes in and what comes out, with every owner named. */
const mixed = (lang) => { const g = T[lang].pg, tile = ([h, x], c = "") => `<li${c}><strong>${esc(h)}</strong><small>${esc(x)}</small></li>`; return `<section class="wide" aria-labelledby="mix-h"><h2 id="mix-h">${esc(g.mix_h)}</h2><div class="mix"><div><h3>${esc(g.mix_in)}</h3><ul class="in5">${Object.values(g.mix).map((x) => tile(x)).join("")}</ul></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h16M12 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.6"/></svg><div><h3>${esc(g.mix_out)}</h3><ul class="out2">${tile([g.mix_plan, g.mix_plan_p])}${tile([g.mix_feed, g.mix_feed_p])}</ul></div></div><p>${a(`${pre(lang)}/about/#sources`, g.mix_see)}</p></section>`; };
function closures(lang, picture) {
  const t = T[lang], mo = month(lang, LAST), m = CLOSURES.filter((c) => c.month === LAST), next = SOON[0]?.date ?? NOW, count = { n: m.length, s: new Set(m.map((c) => c.code)).size, days: new Set(m.map((c) => c.date)).size }, on = weekdays(m);
  const body = `<div class="night shut-map">
<div class="in"><h1>${esc(t.net_h1)}</h1>${p(`${t.pg.cl_count({ ...count, mo, on })}${on ? "" : ""}`, "num")}</div>
<h2 class="sr">${esc(t.strip_h)}</h2>
<div id="net" class="nw">${picture.html}</div>
<p class="go in">${a(`${pre(lang)}/#d=${next < SEASON ? SEASON : next}`, t.net_plan, ' class="btn" id="see"')}${a(LIST, t.proof)}</p>
</div>
<section class="wide" id="my" aria-labelledby="my-h" hidden><h2 id="my-h">${esc(t.my.h)}</h2>${p(t.my.p)}<form><label for="my-s">${esc(t.my.pick)}</label><div><select id="my-s"></select><button class="btn">${esc(t.my.add)}</button></div></form><ul class="mys" data-out></ul><p><button type="button" class="btn" data-cal hidden></button></p>${p(t.my.note, "small")}</section>
<section class="wide" aria-labelledby="list-h"><h2 id="list-h">${esc(t.net_list)}</h2>${p(`${t.net_month({ ...count, mo })}${glue(lang).full} ${t.pg.cl_note}`)}${on ? p(t.pg.cl_weekdays({ mo }), "tip") : ""}${p(t.pg.cl_thanks)}<div class="lines">${lineTables(lang)}</div></section>
<section class="wide two"><div><h2>${esc(t.pg.dev_lim_h)}</h2>${p(uncovered(lang))}${p(t.net_scope)}${p(t.planned_only)}${p(t.unpub({ mo: month(lang, plusMonth(LAST)) }))}</div><div><h2>${esc(t.ab_src_h)}</h2>${origin(lang, [...new Set(SOON.map((c) => c.month))])}<p>${a(`${pre(lang)}/developers/`, t.dev_h)}</p></div></section>`;
  const head = `<style id="nw-css">${picture.css}</style>\n<noscript><style>.nw .nw-bar,.nw .nw-days{display:none!important}</style></noscript>\n`;
  return page(lang, "/closures/", { kind: "closures", title: t.seo.closures.title({ mo }), desc: t.seo.closures.desc({ mo }), share: t.seo.closures.share({ ...count, mo }), body, head, data: { pages: [...SLUGS, ...LISTED.map(slugOf)] } });
}

// ---------- texts that only these built pages need: data/pages/<lang>.json ----------
const X = Object.fromEntries(Object.keys(LANGS).map((l) => [l, JSON.parse(read(new URL(`data/pages/${l}.json`, TOKYO), "utf8"))])), num = (lang, v) => v.toLocaleString(kanji(lang) || lang === "en" ? "en-US" : loc(lang));
const say = (lang, k, o = {}) => X[lang][k].replace(/\{(\w+)\}/g, (_, n) => { if (o[n] == null) throw Error(`${lang} ${k}: nothing for {${n}}`); return typeof o[n] === "number" ? num(lang, o[n]) : o[n]; });
const IMPACT = JSON.parse(read(new URL("data/impact.json", TOKYO), "utf8")), DAYS = JSON.parse(read(new URL("data/closure-days.json", TOKYO), "utf8")), LIFTS = existsSync(new URL("feed/elevators.json", APP)) ? JSON.parse(read(new URL("feed/elevators.json", APP), "utf8")) : null;
const NEED = { toei: "https://www.kotsu.metro.tokyo.jp/pickup_information/news/pdf/2025/sub_i_2025120512305_h_01.pdf", mlit: "https://www.mlit.go.jp/sogoseisaku/barrierfree/content/002028273.pdf", parents: "https://www.mlit.go.jp/sogoseisaku/barrierfree/content/001973659.pdf" };
/** Why it is needed: our own count of the month, then what others have published. Only with a source beside it. */
function need(lang) {
  const c = CLOSURES.filter((x) => x.month === LAST), li = (k) => `<li><p>${esc(say(lang, `need_${k}`))}</p><p class="small">${a(NEED[k], say(lang, `need_${k}_src`))}</p></li>`;
  return `<section class="wide" id="need" aria-labelledby="need-h"><h2 id="need-h">${esc(say(lang, "need_h"))}</h2><p class="big1">${esc(say(lang, "need_route", { mo: month(lang, LAST), n: c.length, route: c.filter((x) => x.route).length }))}</p><ul class="need">${["toei", "mlit", "parents"].map(li).join("")}</ul></section>`;
}
/** For a railway: what the same closure would cost on another weekday (tools/closure_days.mjs). */
function rail(lang) {
  const nm = (h) => st.paths[h][F(lang)], pct = (h, x) => `${num(lang, at(h, x))} (${((r) => (r && r < .01 ? "<1" : Math.round(r * 100)))(at(h, x) / DAYS.days.find((y) => y.date === x).trips)}%)`, at = (h, d) => DAYS.days.find((x) => x.date === d).lost[h], hs = Object.keys(DAYS.listed).sort((x, y) => DAYS.listed[x][0].localeCompare(DAYS.listed[y][0])), all = (h) => DAYS.days.map((x) => x.lost[h]), d = (x) => day(lang, x);
  const rows = hs.map((h) => { const x = DAYS.listed[h][0], l = all(h); return `<tr><th scope="row">${esc(nm(h))}</th><td>${esc(d(x))}</td><td class="n">${esc(pct(h, x))}</td><td class="n">${num(lang, Math.min(...l))}</td><td class="n">${num(lang, Math.max(...l))}</td></tr>`; });
  const jan = DAYS.month === "2027-01", ex = (k, h, a_, b, o = {}) => `<li>${esc(say(lang, k, { s: nm(h), d1: d(a_), n1: at(h, a_), d2: d(b), n2: at(h, b), ...o }))}</li>`;  // the two reasons were looked up by hand for this month
  return `<section class="wide" id="days" aria-labelledby="rail-h"><h2 id="rail-h">${esc(say(lang, "rail_h"))}</h2>${p(say(lang, "rail", { mo: month(lang, DAYS.month), a: d(DAYS.days[0].date), b: d(DAYS.days.at(-1).date) }))}
${jan ? `<ul class="big2">${ex("rail_better", "ueno-okachimachi", "2027-01-19", "2027-01-18")}${ex("rail_good", "kokuritsu-kyogijo", "2027-01-22", "2027-01-20", { p: photoName(lang, "national-stadium-sora-no-mori") })}</ul>` : ""}
<div class="scroll" tabindex="0" role="region" aria-label="${esc(say(lang, "rail_h"))}">${table(X[lang].rail_cols, rows)}</div>${p(say(lang, "rail_more", { s: new Intl.ListFormat(lang, { type: "conjunction" }).format(["aoyama-itchome", "kokuritsu-kyogijo"].map(nm)) }), "small")}${p(`${say(lang, "rail_zero")}${glue(lang).sp}${say(lang, "rail_how", { places: DAYS.places, stations: DAYS.stations, start: DAYS.start })}`, "small")}</section>`;
}
/** The elevator file: what an alert can't say. */
function elevatorFile(lang) {
  if (!LIFTS) return ""; const c = LIFTS.closures;
  return `<section class="wide" id="elevators" aria-labelledby="el-h"><h2 id="el-h">${esc(say(lang, "el_h"))}</h2>${p(say(lang, "el"))}<ul>${X[lang].el_l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${p(say(lang, "el_cover", { n: c.filter((x) => x.pathway_ids).length, of: c.length }))}${p(say(lang, "el_assume"))}
<pre tabindex="0" role="region" aria-label="${esc(say(lang, "el_h"))}"><code>${esc(JSON.stringify(c.find((x) => x.step_free_entrances?.during.length) ?? c[0], null, 1))}</code></pre><p class="go">${a("/feed/elevators.json", say(lang, "el_btn"), ' class="btn line"')}</p>${p(say(lang, "el_ver", { v: LIFTS.gtfs.feed_version }), "small")}${p(say(lang, "feed_static"), "small")}</section>`;
}

/** The second city: only what its calendar says, counted from data/second-city. */
const YOKO = (() => { const f = new URL("data/second-city/yokohama-2027-01.csv", TOKYO); if (!existsSync(f)) return null; const [h, ...r] = read(f, "utf8").replace(/^\ufeff/, "").trim().split(/\r?\n/).map((x) => x.split(",")), k = h.indexOf("駅コード"); return { n: r.length, s: new Set(r.map((x) => x[k])).size }; })();

// ---------- open data ----------
function matching() {  // our own table, with one more column: which wording of an elevator is open data and which came from a PDF
  const parse = (text) => { const rows = [[""]]; let q = false; for (const c of text.replace(/^\ufeff/, "")) { const r = rows.at(-1); if (c === '"') q = !q; else if (c === "," && !q) r.push(""); else if (c === "\n" && !q) rows.push([""]); else if (c !== "\r") r[r.length - 1] += c; } return rows.filter((r) => r.length > 1); };
  const file = (f) => { const [h, ...rows] = parse(read(new URL(`data/${f}`, TOKYO), "utf8")); return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
  const open = new Set(readdirSync(new URL("data/lifts/", TOKYO)).filter((f) => f.endsWith(".csv") && !isPdf(f.slice(0, 7))).flatMap((f) => file(`lifts/${f}`)).map((r) => `${r["駅コード"]}|${r["停止階"]}|${r["設置場所"]}`));
  return file("lift-matching.csv").map((r) => ({ ...r, note: r.note.replace(/\blift\b/g, "elevator").replace(/\blifts\b/g, "elevators"), source: open.has(`${r.station_code}|${r.floors}|${r.location}`) ? "open" : "pdf" }));
}
function developers(lang, rows) {
  const t = T[lang], g = t.pg, url = `${SITE}/feed/lift-alerts.pb`, json = `${SITE}/feed/lift-alerts.json`, ent = feed.entity, when = (x) => new Date(x.alert.active_period[0].start * 1000 + 324e5).toISOString().slice(0, 10), stops = (x) => x.alert.informed_entity[0].stop_id;
  const slug = FIRST[0], sp = st.paths[slug], one = ent.find((x) => x.alert.informed_entity.some((i) => i.stop_id === sp.gtfs)), al = one?.alert, d = one && when(one), c = one && CLOSURES.find((x) => x.code === sp.code && x.date === d), ref = one && sp.lifts.find((l) => l.official.includes(CLOSURES.find((x) => x.code === sp.code && x.date === d && al.description_text.translation.some((y) => y.text.includes(x.where))).key)).ref;
  const l = lang === "ja" ? 1 : 0, hl = (s) => `<mark>${esc(s)}</mark>`, built = today(feed.header.timestamp * 1000), lastMo = month(lang, ent.map(when).sort().at(-1) ?? NOW), count = { n: ent.length, s: new Set(ent.map((x) => x.id.slice(0, 4))).size, days: new Set(ent.map(when)).size, mo: lastMo };
  const at = !one ? "" : glue(lang).to(c.from, c.to), cut = !one ? "" : [[360, "narrow"], [560, "wide"]].map(([w, k]) => `<div class="${k}">${cutaway(shapes.stations[slug], { lang, width: w, closedRefs: [ref], hours: at, id: `d${w}` })}</div>`).join("");
  const alert = !one ? "" : `"impact_period":
  { "start": ${hl(`"${al.impact_period[0].start}"`)},
    "end": ${hl(`"${al.impact_period[0].end}"`)} }
"informed_entity":
  { "stop_id": ${hl(`"${sp.gtfs}"`)} }
"effect": ${hl(`"${al.effect}"`)}
"header_text":
  ${hl(`"${al.header_text.translation[l].text}"`)}`;
  const js = `const { entity } = await (await fetch("${json}")).json();
const here = entity.filter((e) => e.alert.informed_entity[0].stop_id === "${sp.gtfs}");
here.forEach((e) => console.log(e.alert.header_text.translation[${l}].text));`;
  const py = `import requests
from google.transit.gtfs_realtime_pb2 import FeedMessage
for e in FeedMessage.FromString(requests.get("${url}").content).entity: print(e.alert.header_text.translation[${l}].text)`;
  const code = (id, name, text, note) => `<div class="code"><div class="codehead"><h3>${name}</h3><button type="button" data-copy="${id}" hidden>${esc(t.dev_copy)}</button></div><pre tabindex="0" role="region" aria-label="${name}"><code id="${id}">${esc(text)}</code></pre>${p(note, "small")}</div>`;
  const months = [...new Set(ent.map((x) => when(x).slice(0, 7)))], pdfs = rows.filter((r) => r.source === "pdf").length, name = Object.fromEntries(net.stations.map((s) => [s.code, s[F(lang)]]));
  const body = `<div class="night dev">
<div class="in">
<div class="lead"><h1>${esc(g.dev_h1)}</h1>${p(t.dev_lead)}
<div class="addr"><h2 id="addr-h">${esc(g.dev_addr)}</h2><p><code id="addr">${url.replace("/feed/", "/feed/<wbr>")}</code></p><p class="go"><button type="button" class="btn" data-copy="addr" hidden>${esc(t.copy)}</button>${a("/feed/lift-alerts.json", t.dev_json)}</p></div>
${ent.length ? p(g.dev_now(count)) : p(t.unpub({ mo: month(lang, plusMonth(LAST)) }))}${p(`${t.dev_effect} ${t.dev_updated({ d: longDay(lang, built) })}${glue(lang).full}`, "pale")}</div>
${one ? `<figure class="one"><h2>${esc(g.dev_one_h)}</h2><div class="cutbox">${cut}</div><pre tabindex="0" role="region" aria-label="${esc(g.dev_one_h)}"><code>${alert}</code></pre><figcaption>${esc(g.dev_one)}</figcaption></figure>` : ""}
</div></div>
${try60(lang)}
${mixed(lang)}
<section class="wide" aria-labelledby="try-h"><h2 id="try-h">${esc(t.dev_try)}</h2><div class="codes">${code("js", "JavaScript", js, g.dev_code_note({ s: sp[F(lang)] }))}${code("py", "Python", py, g.dev_code_note2)}</div>
<h3>${esc(g.api_h)}</h3>${p(g.api)}<p class="go">${a("/developers/openapi.json", g.api_open, ' class="btn line"')}${a("/developers/postman.json", g.api_post, ' class="btn line" download')}</p>${p(g.feed_tr, "small")}</section>
${elevatorFile(lang)}
<section class="wide two"><div><h2>${esc(g.dev_val_h)}</h2><p class="score"><span class="tile ok">${ICON.lift}</span><strong>${esc(g.dev_val)}</strong></p>${p(g.dev_val_why({ d: longDay(lang, VALID.date) }))}<p>${a("/developers/validator-result.json", g.dev_val_raw)}</p></div>
<div><h2>${esc(g.dev_lim_h)}</h2>${p(t.dev_limits)}${p(uncovered(lang))}${p(t.net_scope)}</div></section>
<section class="wide" aria-labelledby="found-h"><h2 id="found-h">${esc(g.found_h)}</h2>${p(g.found)}<ul>${Object.entries(g.found_l).filter(([k]) => k !== "e27" || st.paths.shinjuku).map(([, x]) => `<li>${esc(x)}</li>`).join("")}</ul><p>${a(`${pre(lang)}/operators/`, g.op_link)}</p></section>
<section class="wide" aria-labelledby="match-h"><h2 id="match-h">${esc(g.dev_match_h)}</h2>${p(g.dev_match({ n: rows.length, s: new Set(rows.map((r) => r.station_code)).size }))}${p(g.dev_match_lic({ n: pdfs, of: rows.length }))}<p>${a("/developers/elevator-matching.csv", g.dev_match_csv, ' class="btn line" download')}</p>
<div class="scroll" tabindex="0" role="region" aria-label="${esc(t.dev_match)}">${table(g.dev_cols, rows.map((r) => `<tr><th scope="row">${esc(name[r.station_code])} <span class="code">${r.station_code}</span></th><td>${esc(r.floors)}</td><td lang="ja">${esc(r.location)}</td><td class="${r.confidence}">${esc(g.dev_conf[r.confidence])}</td><td>${esc(lang === "ja" ? r.note_ja : tr(r.note))}</td><td>${esc(g.dev_from[r.source])}</td></tr>`))}</div></section>
<section class="wide two"><div><h2>${esc(g.dev_lic_h)}</h2>${p(t.dev_license)}<ul>${months.map((m) => `<li>${esc(isPdf(m) ? t.dev_month_pdf({ mo: month(lang, m) }) : t.dev_month_csv({ mo: month(lang, m) }))}</li>`).join("")}</ul>${months.length && months.every(isPdf) ? p(g.dev_all_pdf) : ""}<p>${esc(t.ab_src.toei)} ${a(CC[lang], "CC BY 4.0")}</p>${walks ? `<p>${esc(g.dev_lic_walks)} ${a("/data/walks.json", g.dev_walks)} ${a(URLS.odbl, "ODbL 1.0")}</p>` : ""}${p(g.dev_lic_code)}</div>
<div><h2>${esc(t.dev_code)}</h2><p>${a(REPO, REPO.replace("https://", ""))}</p>${p(t.dev_ask)}<p>${mail()}</p><p>${a(`${pre(lang)}/closures/`, t.nav_closures)}</p></div></section>`;
  const who = { "@type": "Organization", name: "Tokyo Step-Free", url: `${SITE}/`, email: MAIL };
  const ld = [{ "@type": "Dataset", name: t.dev_h, description: `${t.dev_lead} ${t.dev_limits} ${t.dev_license}`, url: `${SITE}${pre(lang)}/developers/`, inLanguage: ["en", "ja"], creator: who, dateModified: built, ...(ent.length && { temporalCoverage: `${ent.map(when).sort()[0]}/${ent.map(when).sort().at(-1)}` }), spatialCoverage: "Tokyo, Japan", isAccessibleForFree: true, isBasedOn: LIST, distribution: [{ "@type": "DataDownload", encodingFormat: "application/x-protobuf", contentUrl: url }, { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: json }] },
    { "@type": "Dataset", name: t.dev_match, description: g.dev_match({ n: rows.length, s: new Set(rows.map((r) => r.station_code)).size }), url: `${SITE}${pre(lang)}/developers/`, creator: who, license: CC.en, isAccessibleForFree: true, distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}/developers/elevator-matching.csv` }] }];
  return page(lang, "/developers/", { kind: "developers", title: t.seo.dev.title, desc: t.seo.dev.desc, share: t.seo.dev.share, body, ld });
}

// ---------- for other railways ----------
function operators(lang) {
  const t = T[lang], g = t.pg, head = ["駅コード", "エレベータID", "停止階", "設置場所", "点検日", "点検開始時間", "点検終了時間", "バリアフリー1ルート用"], m = Object.keys(SOURCES).filter((x) => SOURCES[x] === "open" && existsSync(new URL(`data/lifts/${x}.csv`, TOKYO))).sort().at(-1);
  const raw = read(new URL(`data/lifts/${m}.csv`, TOKYO), "utf8").replace(/^\ufeff/, "").split(/\r?\n/).map((r) => r.split(",")), at = head.map((h) => raw[0].indexOf(h)), row = raw.slice(1).find((r) => r[raw[0].indexOf("駅コード")] === "A-02"), ex = at.map((i) => row[i]), name = lang === "ja" ? row[raw[0].indexOf("駅名_日本語")] : tr(row[raw[0].indexOf("駅名_英語")]), why = Object.values(g.op_rows);
  const body = `<div class="night"><div class="in"><h1>${esc(g.op_h1)}</h1>${p(g.op_lead)}</div></div>
${rail(lang)}
<section class="wide" aria-labelledby="col-h"><h2 id="col-h">${esc(g.op_cols_h)}</h2><div class="scroll" tabindex="0" role="region" aria-label="${esc(g.op_cols_h)}">${table(g.op_cols, head.map((h, i) => `<tr><th scope="row" lang="ja">${esc(h)}</th><td lang="ja">${esc(ex[i])}</td><td>${esc(why[i])}</td></tr>`))}</div>
<h3>${esc(g.op_row_h)}</h3>${p(g.op_row({ s: lang === "ja" ? `${name}駅` : name, d: longDay(lang, ex[4].replaceAll("/", "-")) }))}<pre tabindex="0" role="region" aria-label="${esc(g.op_row_h)}"><code>${esc(head.join(","))}\n${esc(ex.join(","))}</code></pre><p>${a("https://ckan.odpt.org/dataset/train-toei", lang === "ja" ? "都営地下鉄のオープンデータ" : tr("Toei's open data"))} ${a(CC[lang], "CC BY 4.0")}</p></section>
<section class="wide two"><div><h2>${esc(g.op_rule_h)}</h2><ol class="rule">${Object.values(g.op_rule).slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${p(g.op_rule.four)}</div><div><h2>${esc(g.op_tip_h)}</h2><ul>${Object.values(g.op_tip).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></section>
${YOKO ? `<section class="wide" id="city"><h2>${esc(say(lang, "city_h"))}</h2>${p(say(lang, "city", YOKO))}<p>${a("https://www.city.yokohama.lg.jp/kotsu/sub/kouji/ev_esc.html", say(lang, "city_src"))}</p></section>` : ""}
<section class="wide"><h2>${esc(t.dev_code)}</h2>${p(g.op_free)}<p>${a(REPO, REPO.replace("https://", ""))}</p><p>${mail()}</p><p>${a(`${pre(lang)}/developers/`, t.nav_dev)}</p></section>`;
  return page(lang, "/operators/", { kind: "operators", title: `${g.op_h1} | ${t.brand}`, desc: g.op_lead, share: g.op_lead, body });
}

/** The feed and the matching table for tools: OpenAPI 3.1 and a Postman collection. The example is the first real alert, so it can't go stale. */
function api() {
  const one = { header: feed.header, entity: feed.entity.slice(0, 1) }, tr = { type: "object", properties: { translation: { type: "array", items: { type: "object", properties: { text: { type: "string" }, language: { type: "string", enum: ["en", "ja"] } } } } } };
  const get = (id, summary, type, more) => ({ get: { operationId: id, summary, responses: { 200: { description: "OK", content: { [type]: more } } } } });
  const spec = { openapi: "3.1.0", info: { title: "Tokyo Step-Free: Toei elevator closures", version: feed.header.gtfs_realtime_version, description: "Planned daytime elevator closures on the Toei subway. No key, no sign-up. Texts are in English and Japanese; the English is translated by us. Not an official Toei service.\n都営地下鉄のエレベーター停止予定。キーも登録も不要です。英語はこのサイトによる翻訳です。都営交通の公式サービスではありません。", contact: { email: MAIL, url: `${SITE}/developers/` } }, servers: [{ url: SITE }],
    paths: { "/feed/lift-alerts.json": get("getAlertsJson", "All alerts as JSON / 停止予定の一覧（JSON）", "application/json", { schema: { $ref: "#/components/schemas/Feed" }, examples: { ja: { summary: "日本語の応答例（1件に省略）", value: { ...one, entity: one.entity.map((e) => ({ ...e, alert: { ...e.alert, header_text: { translation: e.alert.header_text.translation.filter((x) => x.language === "ja") }, description_text: { translation: e.alert.description_text.translation.filter((x) => x.language === "ja") } } })) } }, both: { summary: "One alert as it is sent, in both languages", value: one } } }),
      "/feed/lift-alerts.pb": get("getAlerts", "All alerts as GTFS-Realtime / 停止予定の一覧（GTFS-Realtime）", "application/x-protobuf", { schema: { type: "string", format: "binary" } }),
      ...(LIFTS && { "/feed/elevators.json": get("getElevators", "Which elevator each alert is about, and which entrances are left / 停止するエレベーターと残る出入口", "application/json", { schema: { type: "object", properties: { gtfs: { type: "object", properties: { url: { type: "string" }, feed_version: { type: "string" }, sha256: { type: "string" } } }, closures: { type: "array", items: { type: "object", required: ["alert_id", "stop_id", "start", "end", "match"], properties: { alert_id: { type: "string", description: "id of the alert in /feed/lift-alerts" }, elevator_id: { type: ["string", "null"], description: "Toei's elevator number" }, stop_id: { type: "string" }, floors: { type: "string" }, start: { type: "string", format: "date-time" }, end: { type: "string", format: "date-time" }, on_step_free_route: { type: ["boolean", "null"], description: "null: the list does not say" }, match: { type: "string", enum: ["exact", "either", "none"] }, pathway_ids: { type: ["array", "null"], items: { type: "string" } }, step_free_entrances: { type: ["object", "null"], description: "stop_ids of entrances with a way to a platform without stairs. null: not known", properties: { before: { type: "array", items: { type: "string" } }, during: { type: "array", items: { type: "string" } }, assumed: { type: "boolean", description: "true: two elevators fit Toei's entry, so both are treated as closed" } } }, source: { type: "string", enum: ["open", "pdf"], description: "open: Toei's open data table, CC BY 4.0. pdf: read from Toei's published schedule" } } } } } }, examples: { one: { summary: "One closure", value: { gtfs: LIFTS.gtfs, closures: [LIFTS.closures.find((x) => x.step_free_entrances?.during.length) ?? LIFTS.closures[0]] } } } }) }),
      "/developers/elevator-matching.csv": get("getMatching", "Which elevator in Toei's list is which in the station path file / 対応表", "text/csv", { schema: { type: "string" }, example: [Object.keys(rows[0]), Object.values(rows[0])].map((r) => r.map(csv).join(",")).join("\n") }) },
    components: { schemas: { Feed: { type: "object", required: ["header", "entity"], properties: { header: { type: "object", properties: { gtfs_realtime_version: { type: "string" }, feed_version: { type: "string", description: "Version of Toei's static GTFS that the stop_ids belong to" }, incrementality: { type: "string" }, timestamp: { type: "string", description: "Unix time" } } }, entity: { type: "array", items: { type: "object", required: ["id", "alert"], properties: { id: { type: "string" }, alert: { type: "object", properties: { impact_period: { type: "array", description: "When the elevator is closed", items: { type: "object", properties: { start: { type: "string" }, end: { type: "string" } } } }, communication_period: { type: "array", description: "When to tell people", items: { type: "object", properties: { start: { type: "string" }, end: { type: "string" } } } }, active_period: { type: "array", items: { type: "object", properties: { start: { type: "string", description: "Unix time" }, end: { type: "string", description: "Unix time" } } } }, informed_entity: { type: "array", items: { type: "object", properties: { stop_id: { type: "string", description: "stop_id of Toei's GTFS" } } } }, cause: { type: "string" }, effect: { type: "string" }, url: tr, header_text: tr, description_text: tr } } } } } } } } } };
  const items = Object.entries(spec.paths).map(([path, x]) => ({ name: x.get.summary, request: { method: "GET", header: [], url: `{{base}}${path}` }, response: path.endsWith(".json") ? [{ name: "日本語の応答例", originalRequest: { method: "GET", header: [], url: `{{base}}${path}` }, status: "OK", code: 200, _postman_previewlanguage: "json", header: [{ key: "Content-Type", value: "application/json" }], body: JSON.stringify(Object.values(x.get.responses[200].content["application/json"].examples)[0].value, null, 2) }] : [] }));
  put("developers/openapi.json", `${JSON.stringify(spec, null, 2)}\n`); put("developers/postman.json", `${JSON.stringify({ info: { name: spec.info.title, description: spec.info.description, schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" }, variable: [{ key: "base", value: SITE }], item: items }, null, 2)}\n`);
}
/** Install as an app: names in both languages, one icon. */
function manifest(lang) { const t = T[lang]; return `${JSON.stringify({ name: lang === "ja" ? `${t.tagline} | ${t.brand}` : t.brand, short_name: lang === "ja" ? t.tagline : t.brand, description: t.seo.home.desc, lang, id: `${pre(lang)}/`, start_url: `${pre(lang)}/`, scope: "/", display: "standalone", background_color: "#f8f7f3", theme_color: "#1f40be", icons: [["any", 192], ["any", 512], ["maskable", 512]].map(([purpose, n]) => ({ src: `/icon-${purpose === "maskable" ? "mask-" : ""}${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose })) }, null, 1)}\n`; }

// ---------- a station we only have Toei's list for ----------
const slugOf = (s) => orig(s, "en").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Every other name in Toei's list gets a page (the founder's yes, 31 December). Daimon and Shinjuku stand on two lines: a name with a full page keeps that page. */
const LISTED = st.all.filter((x, i, l) => x.lifts?.length && !SLUGS.includes(slugOf(x)) && l.findIndex((y) => y.lifts?.length && y.en === x.en) === i);
function listed(lang, x) {
  const t = T[lang], g = t.pg, ja = lang === "ja", s = ja ? x.ja : x.en, path = `/station/${slugOf(x)}/`, codes = st.all.filter((y) => y.en === x.en).map((y) => y.code), mine = CLOSURES.filter((c) => codes.includes(c.code) && c.date >= NOW), exits = lang === "en" || ja ? toeiExits(st.all, codes, ja) : toeiCodes(st.all, codes).map((e) => exitName(lang, e)), up = (v) => v[0].toLocaleUpperCase(loc(lang)) + v.slice(1);
  const rows = codes.flatMap((c) => (st.all.find((y) => y.code === c).lifts ?? []).map((l) => { const off = mine.filter((q) => q.key === `${c}|${l.f.replaceAll("-", "～")}|${l.ja}`); return `<li>${ICON.lift}<span><strong${!ja && !l.en ? ' lang="ja"' : ""}>${esc(ja ? l.ja : l.en ? up(l.en) : l.ja)}</strong><small>${esc(t.st_floors({ from: l.f.split(/[-～]/)[0], to: l.f.split(/[-～]/).at(-1) }))}${codes.length > 1 ? `${glue(lang).sep}${c}` : ""}</small>${off.length ? `<ul class="off">${off.map((q) => `<li>${esc(day(lang, q.date))}, ${esc(hours(lang, q))}</li>`.replace(/, (?=[^,]*$)/, glue(lang).sep)).join("")}</ul>` : ""}</span></li>`; }));
  const other = st.all.filter((y) => codes.includes(y.code) && y.other), body = `<div class="first solo"><div class="head"><h1>${esc(g.ls_h1({ s }))}</h1><p class="answer"><strong>${esc(exits.length ? up(g.ls_exits({ xs: exits })) : t.st_toei)}</strong>${exits.length ? ` ${esc(t.st_toei)}` : ""}</p></div></div>
<section class="wide" aria-labelledby="l-h"><h2 id="l-h">${esc(t.st_lifts_h)}</h2><ol class="tlifts">${rows.join("")}</ol>${p(`${t.st_lifts_note} ${g.tr}`, "small")}${mine.length ? "" : p(g.st_all_none)}${other.map((y) => p(t.st_uncovered({ s: glue(lang).on(y[F(lang)], t.st_line[y.line]) }))).join("")}${p(g.st_soon({ mo: month(lang, plusMonth(LAST)) }))}<p class="go">${a(`${pre(lang)}/#station=${slugOf(x)}`, g.more_st({ s }), ' class="btn"')}${a(`${pre(lang)}/closures/#my=${slugOf(x)}`, t.my.link({ s }))}</p>${origin(lang, [...new Set(mine.map((c) => c.month))], a(`${pre(lang)}/closures/`, t.nav_closures))}</section>`;
  return page(lang, path, { kind: "listed", title: g.ls_title({ s }), desc: g.ls_desc({ s }), share: g.ls_desc({ s }), body });
}

// ---------- about ----------
const EITHER = [...new Set(LIFTS?.closures.filter((c) => c.match === "either").map((c) => c.start.slice(0, 10)) ?? [])].sort();  // days on which a closure could be one of two elevators
/** The count of tools/impact.mjs, rounded in words and given in full below them. */
const matters = (lang) => { const t = T[lang], x = IMPACT, n = (v) => num(lang, v), low = [...x.days].sort((u, v) => u.kept / u.hit - v.kept / v.hit)[0];
  return `<section class="wide matters" aria-labelledby="im-h"><h2 id="im-h">${esc(t.im_h)}</h2><p class="big1">${esc(say(lang, "count", { days: x.days.length, stations: x.stations, of: Math.round(x.trips / x.hit) }))}</p><p class="big1 ok">${esc(t.im_kept({ n: Math.round(x.kept / x.hit * 10) }))}</p>${p(say(lang, "day_worst", { d: day(lang, low.date), kept: low.kept, hit: low.hit }))}${p(say(lang, "count_more", { all: x.places, n: x.sure_places, hit: num(lang, x.sure_hit), kept: num(lang, x.sure_kept), d1: EITHER.slice(0, -1).map((d) => day(lang, d)).join(glue(lang).sep), d2: day(lang, EITHER.at(-1)) }), "small")}
<h3>${esc(say(lang, "day_h"))}</h3><div class="scroll" tabindex="0" role="region" aria-label="${esc(say(lang, "day_h"))}">${table(X[lang].day_cols, x.days.map((d) => `<tr><th scope="row">${esc(day(lang, d.date))}</th><td class="n">${n(d.hit)}</td><td class="n">${n(d.kept)}</td></tr>`))}</div>${p(t.im_how({ trips: n(x.trips), hit: n(x.hit), kept: n(x.kept), places: x.places, stations: x.stations, days: x.days.length, start: x.start }), "small")}</section>`; };
/** The four answers as four small shafts: whole, crossed out, dotted, missing. */
const SHAFT = (() => {
  const ground = '<path class="g" d="M0 30h160v90H0z"/><path class="e" d="M0 30h160"/><path class="r" d="M40 98h80v10H40z"/>', cab = (y) => `<path class="cab" d="M66 ${y}h28v28H66z"/><path class="ar" d="M75.5 ${y + 6}l5 7h-10zM84.500 ${y + 22}l-5-7h10z"/>`;
  const f = (x) => `<svg viewBox="0 0 160 120" aria-hidden="true">${ground}${x}</svg>`;
  return { ok: f(`<path class="sh" d="M66 30h28v68H66z"/><path class="w" d="M20 26h60v66h30"/>${cab(4)}`), closed: f('<path class="off" d="M66 30h28v68H66z"/><path class="lost" d="M80 44v50"/><path class="w" d="M20 26h38"/><path class="shut" d="M62 2h36v36H62z"/><path class="xx" d="M70 10l20 20M90 10 70 30"/>'),
    "not-published": f(`<path class="sh dot" d="M66 30h28v68H66z"/>${cab(4)}<text x="80" y="78" text-anchor="middle">?</text>`), uncovered: f('<path class="sh none" d="M66 30h28v68H66z"/><path class="cabn" d="M66 4h28v28H66z"/><path class="bar" d="M73 18h14"/>'), "no-path": f('<path class="w" d="M20 26h34"/><text x="80" y="78" text-anchor="middle">?</text>') };
})();
/** Credits given word for word. They are source names, not our copy, so they are not in text.js, whose wording test refuses "barrier-free". */
const links = (lang) => ({ toei: [["Toei GTFS", "https://ckan.odpt.org/dataset/train-toei"], ["CC BY 4.0", CC[lang]]], live: [["CC BY 4.0", CC[lang]]], streets: [["ODbL", URLS.osm]], network: [["HokoNavi", URLS.mlit], ["PDL 1.0", URLS.pdl]], height: [[lang === "ja" ? "地理院タイル一覧" : tr("GSI tile list"), URLS.gsi]], restroom: [[lang === "ja" ? "トイレのデータ" : tr("Restroom data"), toilets.meta.source]], lunch: [[lang === "ja" ? "東京都オープンデータカタログ" : tr("Tokyo open data catalog"), "https://catalog.data.metro.tokyo.lg.jp/dataset/t000012d0000000063"], ["CC BY 4.0", CC[lang]]], font: [["OFL", "/fonts/OFL.txt"]], software: [["BSD 3-Clause", "/vendor/maplibre-LICENSE.txt"]] });
const CREDIT = { en: ["Barrier-free sightseeing routes: Minato City, CC BY 4.0"], ja: ["バリアフリー観光ルート：港区、CC BY 4.0"] };
function about(lang) {
  const t = T[lang], g = t.pg, src = { ...t.ab_src }, L = links(lang); if (!walks) for (const k of ["network", "height", "daredemo"]) delete src[k];  // no credit for data that isn't on the site
  else if (lang === "en") [src.network, src.height] = walks.meta.credits.slice(1);  // word for word as the owners ask
  const body = `<div class="night ab"><div class="in"><h1>${esc(t.ab_h)}</h1>${p(t.ab_lead)}
<h2 class="sr">${esc(t.ab_states_h)}</h2><ul class="four">${["ok", "closed", "not-published", "uncovered", "no-path"].map((k) => `<li><figure class="shaft">${SHAFT[k]}</figure><h3>${esc(t.state[k])}</h3>${p(t.state_more[k])}</li>`).join("")}</ul></div></div>
<section class="wide mine" id="why"><h2>${esc(t.ab_why_h)}</h2>${t.ab_why.map((x, i) => p(i === 2 ? say(lang, "why_2") : x)).join("")}<p class="by">${esc(t.ab_why_by)}</p></section>
${need(lang)}
${matters(lang)}
${try60(lang)}
<section class="wide two"><div><h2>${esc(t.ab_who_h)}</h2>${p(t.ab_who)}${p(say(lang, "test"))}<h2>${esc(t.ab_ai_h)}</h2>${p(lang === "ja" ? t.ab_ai : `${t.ab_ai}${glue(lang).sp}${say(lang, "ai_ja")}`)}</div><div><h2>${esc(t.ab_no_h)}</h2><ul>${Object.values(t.ab_no).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${p(t.ab_safe)}</div></section>
<section class="wide" id="help"><h2>${esc(t.ab_help_h)}</h2><ul>${Object.values(t.ab_help).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
<section class="wide" id="sources" aria-labelledby="src-h"><h2 id="src-h">${esc(t.ab_src_h)}</h2><ul class="src">${Object.entries(src).map(([k, x]) => `<li>${esc(x)}${(L[k] ?? []).map(([s, u]) => ` ${a(u, s)}`).join("")}</li>`).join("")}${walks ? (CREDIT[lang] ?? CREDIT.en).map((x) => `<li>${esc(x)}</li>`).join("") : ""}</ul>${origin(lang, [...new Set(SOON.map((c) => c.month))])}</section>
${Object.keys(PHOTOS).length ? `<section class="wide" id="photos"><h2>${esc(t.ab_photo_h)}</h2>${p(t.ab_photo)}<ul class="src">${Object.entries(PHOTOS).map(([id, x]) => `<li>${esc(photoName(lang, id))}: ${a(x.page, x.by)}, ${a(x.url, x.lic)}</li>`).join("")}</ul></section>` : ""}
<section class="wide two"><div><h2>${esc(t.ab_private_h)}</h2>${p(t.ab_private)}${p(g.ab_host)}</div><div id="contact"><h2>${esc(t.ab_contact_h)}</h2>${p(`${g.ab_who_we} ${t.unofficial}`)}${p(g.ab_fix)}<p class="big">${mail()}</p>${p(g.ab_open)}<p class="go">${a(`${pre(lang)}/`, g.to_map, ' class="btn"')}${a(`${pre(lang)}/developers/`, t.nav_dev)}</p></div></section>`;
  const ld = { "@type": "AboutPage", name: t.seo.about.title, url: `${SITE}${pre(lang)}/about/`, inLanguage: lang, about: { "@type": "Organization", name: "Tokyo Step-Free", url: `${SITE}/`, email: MAIL } };
  return page(lang, "/about/", { kind: "about", title: t.seo.about.title, desc: t.seo.about.desc, share: t.seo.about.share, body, ld });
}

// ---------- 404, old addresses, the Japanese front page ----------
const notFound = (lang) => { const t = T[lang]; return page(lang, "/404.html", { kind: "404", index: false, title: `${t.nf_h} | ${t.brand}`, desc: t.nf, body: `<div class="night nf"><div class="in"><figure class="shaft">${SHAFT.closed}</figure><div><h1>${esc(t.nf_h)}</h1><p>${esc(t.pg.nf_back)} ${esc(t.nf)}</p><p class="go">${a(`${pre(lang)}/`, t.nf_btn, ' class="btn"')}${a(`${pre(lang)}/closures/`, t.nav_closures)}</p></div></div></div>` }); };
const moved = (to) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}${to}"><meta http-equiv="refresh" content="0;url=${to}"></head><body><p><a href="${to}">${SITE}${to}</a></p></body></html>\n`;

/** <language>/index.html = app/index.html with the language, the base address, the head and every sentence that text.js knows in that language. */
const NAMES = new Set([...Object.values(LANGS).map((x) => x.name), MAIL]);
const whoN = (h, lang) => h.replace(/(<span data-t="who_n">)[^<]*/, (_, x) => x + esc(say(lang, "who_n", { mo: month(lang, LAST), n: CLOSURES.filter((c) => c.month === LAST).length })));  // the month's number, on the first screen
function index_(lang) {
  let h = read(new URL("index.html", APP), "utf8"); const en = T.en, ja = T[lang], at_ = `${pre(lang)}/`, dict = new Map(), walk = (x, y) => { for (const k of Object.keys(x)) if (typeof x[k] === "object") walk(x[k], y[k]); else if (typeof x[k] === "string" && !dict.has(x[k])) dict.set(x[k], y[k]); }; walk(en, ja);
  const plain = (s) => s.replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&quot;", '"').replace(/\s+/g, " ").trim(), at = (o, k) => k.split(".").reduce((x, i) => x?.[i], o), left = [];
  h = whoN(h, lang); h = h.replace(/<html\b[^>]*>/, (x) => x.replace(/\blang="[^"]*"/, `lang="${lang}"${rtl(lang) ? ' dir="rtl"' : ""}`));
  h = h.replace('href="/app.webmanifest"', `href="${at_}app.webmanifest"`); h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(ja.seo.home.title)}</title>`).replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(ja.seo.home.desc)}">`);
  h = h.replace(/\s*<(?:link rel="(?:canonical|alternate)"|meta (?:property="og:|name="twitter:))[^>]*>/g, "");
  h = h.replace("</head>", `<link rel="canonical" href="${SITE}${at_}">\n${altern("/")}\n${social(lang, "/", ja.seo.home.title, ja.seo.home.share)}\n</head>`);
  h = h.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (_, x, y, z) => { const o = JSON.parse(y), go = (v) => (typeof v === "string" ? dict.get(v) ?? (v === "en" ? lang : v === `${SITE}/` ? `${SITE}${at_}` : v) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, go(w)])) : v); return x + JSON.stringify(Array.isArray(o) ? o.map(go) : go(o)) + z; });
  const known = Object.values(st.paths).filter((x) => Object.keys(x.ways).length), last = CLOSURES.filter((c) => c.month === LAST), say = { n: known.length, mo: month(lang, LAST), a: last.map((c) => c.from).sort()[0], b: last.map((c) => c.to).sort().at(-1) }, one = { n: known.filter((x) => Object.keys(x.ways).length === 1).length, of: known.length };
  h = h.replace(/(<p data-q="(\w+)">)[^<]*/g, (x, tag, k) => (ja.qa[k] ? tag + esc(typeof ja.qa[k].a === "function" ? ja.qa[k].a(k === "where" ? one : say) : ja.qa[k].a) : x));
  h = h.replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><p>${esc(ja.noscript)}</p><p><a href="closures/">${esc(ja.nav_closures)}</a></p></noscript>`).replace(/(<p id="mt-foot"[^>]*?) hidden>/g, "$1>");
  h = h.replace(/<([a-z0-9]+)([^>]*\bdata-t="([^"]+)"[^>]*)>[^<]*<\/\1>/g, (x, tag, attrs, k) => (typeof at(ja, k) === "string" ? `<${tag}${attrs}>${esc(at(ja, k))}</${tag}>` : x));
  const [head, body] = h.split(/(?=<body)/), parts = body.split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)>)/);
  h = head + parts.map((x, i) => i % 2 ? x : x.replace(/(aria-label|title|alt|placeholder|aria-roledescription)="([^"]+)"/g, (y, k, v) => (dict.has(plain(v)) ? `${k}="${esc(dict.get(plain(v)))}"` : (/[a-z]{3}/i.test(v) && !/[ぁ-ん]/.test(v) && left.push(v), y)))
    .replace(/>([^<>]*[A-Za-z][^<>]*)</g, (y, v) => { const s = dict.get(plain(v)); if (s) return `>${v.match(/^\s*/)[0]}${esc(s)}${v.match(/\s*$/)[0]}<`; if (!/^[\s©]*(OpenStreetMap|CC BY 4\.0|Tokyo Step-Free|JavaScript)?[\s]*$/.test(v) && !NAMES.has(plain(v)) && !/[ぁ-ん]/.test(v)) left.push(plain(v)); return y; })
    .replace(/href="(?:\.\/|\/)?(closures|developers|operators|about|station)\//g, `href="${at_}$1/`).replace(/href="(?:\.\/|\/)"/g, 'href="/JA/"').replaceAll('"/JA/"', `"${at_}"`)
    .replace(/href="\/?#/g, `href="${at_}#`)).join("");  // with a <base>, a bare #part would leave the page
  h = h.replace(/<ul class="langs">[\s\S]*?<\/ul>/, languages("/")).replaceAll(' selected>', ">").replaceAll(`<option value="${lang}" lang="${lang}">`, `<option value="${lang}" lang="${lang}" selected>`).replaceAll(`<i class="fl" data-f="en"></i><span>${LANGS.en.name}</span>`, `<i class="fl" data-f="${lang}"></i><span>${LANGS[lang].name}</span>`);
  if (left.length && /^(ja|ko|zh|th|hi|ne|he|ru)/.test(lang)) console.log(`${lang}/index.html: ${left.length} pieces of English in index.html are not in text.js:\n  ${[...new Set(left)].map((x) => x.slice(0, 90)).join("\n  ")}`);
  return h;
}

/** The logo as PNG for home screens: full square, and one with room for round masks. */
async function icons(b) {
  const jobs = [["icon-180.png", 180, 1], ["icon-192.png", 192, 1], ["icon-512.png", 512, 1], ["icon-mask-512.png", 512, .78]].filter(([f]) => !existsSync(new URL(f, APP))); if (!jobs.length) return; const pg = await b.b.newPage();
  for (const [f, n, k] of jobs) { await pg.setViewportSize({ width: n, height: n }); await pg.setContent(`<body style="margin:0;background:#1f40be;display:grid;place-items:center;height:${n}px"><svg width="${n * k}" height="${n * k}" viewBox="0 0 24 24"><path fill="#f8f7f3" d="M7 6.5 11.2 13.9H2.8zM17 17.5 12.8 10.100h8.4z"/></svg>`); writeFileSync(new URL(f, APP), await pg.screenshot()); } await pg.close();
}

// ---------- write ----------
const chrome = await browser(APP), rows = matching(), csv = (x) => (/[",\n]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x);
for (const f of ["station", "closures", "developers", "operators", "about", ...Object.keys(LANGS).slice(1).map((l) => pre(l).slice(1))]) for (const x of existsSync(new URL(`${f}/`, APP)) ? readdirSync(new URL(`${f}/`, APP), { recursive: true }) : []) if (x.endsWith(".html")) rmSync(new URL(`${f}/${x}`, APP));  // a page we no longer make must not stay online
for (const d of DO.map((l) => `${pre(l)}/station/`.slice(1))) for (const x of existsSync(new URL(d, APP)) ? readdirSync(new URL(d, APP)) : []) if (!SLUGS.includes(x) && !LISTED.some((y) => slugOf(y) === x)) rmSync(new URL(`${d}${x}`, APP), { recursive: true });
put("developers/elevator-matching.csv", [Object.keys(rows[0]), ...rows.map((r) => Object.values(r))].map((r) => r.map(csv).join(",")).join("\n") + "\n");
put("developers/validator-result.json", read(new URL("data/feed-validator-result.json", TOKYO), "utf8"));
for (const slug of SLUGS) {
  const jobs = ["en", "ja"].flatMap((lang) => Object.entries(frames(slug)).map(([k, f]) => ({ lang, ...f, file: `station/${slug}/${k}-${lang}.webp` }))).filter((j) => "pictures" in arg || !existsSync(new URL(j.file, APP)));
  mkdirSync(new URL(`station/${slug}/`, APP), { recursive: true }); if (jobs.length) await stationMaps(chrome, jobs, { size: MAP, oedo });
}
if ("share" in arg || !existsSync(new URL("share.jpg", APP))) await share(chrome, { page: arg.share, st, cl, places, oedo, walks });
for (const x of [st, cl, net, places, toilets, shapes]) dress(x);
for (const lang of [...DO.slice(1), "en"]) {
  await learnPages(lang); use(lang); const dir = `${pre(lang)}/`.slice(1); if (lang !== "en") put(`${dir}index.html`, index_(lang)); else writeFileSync(new URL("index.html", APP), whoN(read(new URL("index.html", APP), "utf8"), "en"));
  for (const slug of SLUGS) put(`${dir}station/${slug}/index.html`, station(lang, slug));
  for (const x of LISTED) put(`${dir}station/${slugOf(x)}/index.html`, listed(lang, x)); put(`${dir}operators/index.html`, operators(lang)); put(`${dir}app.webmanifest`, manifest(lang));
  put(`${dir}closures/index.html`, closures(lang, await closuresHtml(chrome, { lang, date: SOON[0]?.date ?? NOW, data: { net, closures: cl, stations: st } })));
  put(`${dir}developers/index.html`, developers(lang, rows)); put(`${dir}about/index.html`, about(lang)); put(`${dir}404.html`, notFound(lang));
}
api(); await icons(chrome); put("about.html", moved("/about/")); put("about-ja.html", moved("/ja/about/"));
const urls = ["/", ...SLUGS.map((s) => `/station/${s}/`), ...LISTED.map((x) => `/station/${slugOf(x)}/`), ...Object.values(PAGES)];
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.flatMap((u) => DO.map(pre).map((l) => `<url><loc>${SITE}${l}${u}</loc><lastmod>${cl.meta.fetched}</lastmod>${altern(u).replaceAll("<link ", "<xhtml:link ").replaceAll('">', '"/>').replaceAll("\n", "")}</url>`)).join("\n")}\n</urlset>\n`);
put("robots.txt", `User-agent: ia_archiver\nUser-agent: archive.org_bot\nUser-agent: ia_archiver-web.archive.org\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
put("_redirects", `/about.html /about/ 301\n/about-ja.html /ja/about/ 301\n/about-ja /ja/about/ 301\n/ja.html /ja/ 301\n/feed /developers/ 302\n/feed/ /developers/ 302\n`);
// Scripts only from our own files, no exceptions. Styles need 'unsafe-inline': the drawings are SVG with their own <style>. MapLibre starts its worker from a blob.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://api-public.odpt.org; worker-src 'self' blob:; child-src blob:; manifest-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
put("_headers", `/*
  Content-Security-Policy: ${CSP}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noarchive
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
/feed/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=900
/feed/lift-alerts.pb
  Content-Type: application/x-protobuf
/developers/*
  Access-Control-Allow-Origin: *
/developers/*.csv
  Content-Type: text/csv; charset=utf-8
/*.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/tiles/*
  Cache-Control: public, max-age=604800
/glyphs/*
  Cache-Control: public, max-age=604800
`);
await chrome.close();

// ---------- check: everything a page names is there ----------
const bad = [], sha = createHash("sha256").update(read(new URL("feed/lift-alerts.pb", APP))).digest("hex");
if (sha !== VALID.sha256) bad.push("the feed is not the file the validator read: run python3 tools/validate_feed.py");
for (const f of written.filter((x) => x.endsWith(".html"))) {
  const h = read(new URL(f, APP), "utf8"), ids = new Set([...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])), base = /<base href="([^"]*)"/.exec(h)?.[1] ?? `/${f.replace(/[^/]*$/, "")}`;
  for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(u, `${SITE}${base}`); if (url.origin !== SITE || !/^https/.test(url.protocol)) continue;
    const file = new URL(`.${url.pathname}${url.pathname.endsWith("/") ? "index.html" : ""}`, APP); if (!existsSync(file) || statSync(file).isDirectory()) bad.push(`${f}: ${u}`); else if (u.startsWith("#") && !ids.has(u.slice(1))) bad.push(`${f}: no ${u}`);
  }
  if (/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) bad.push(`${f}: a hole in the text`);
}
console.log(`${written.length} files for ${NOW}, stations: ${SLUGS.join(", ")}`); if (bad.length) { console.error(`BROKEN\n  ${[...new Set(bad)].join("\n  ")}`); process.exitCode = 1; }
