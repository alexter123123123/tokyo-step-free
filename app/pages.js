// The pages around the map: station, closures, open data, about. Their text is already in the HTML (tools/build_pages.mjs); this file makes the
// date strip, the drawing and the copy buttons answer. The same functions write the strip and the state at build time, so nothing jumps on load.
import { F, dress, glue, isLang, loc, orig, pre, use } from "./langs.js"; import { learnPages } from "./learnpages.js"; import { picker } from "./picker.js";
import { T, day, month } from "./text.js";
import { liftWords } from "./words.js";
export { liftWords };
import { cutaway, describe } from "./cutaway.js";
import { closedLifts, blocks, clock, mins } from "./planner.js";
/** The planner starts on 1 January 2027: an earlier day opens it on its first date. */
const inSeason = (d) => (d < "2027-01-01" ? "2027-01-01" : d);

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const svg = (d, cls = "") => `<svg class="ic${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = { lift: svg("M7.5 4 12 10.500H3zM16.500 20 12 13.500h9z", " solid"), x: svg("M5 5l14 14M19 5 5 19"), go: svg("M4 12h15M13 6l6 6-6 6"), gate: svg("M5 4v16M19 4v16M5 12h5M14 12h5"), street: svg("M3 19h18M12 4v9M8 9l4 4 4-4"), end: svg("M5 5h14v10H5zM8 19h8"), q: svg("M8 8.500a4 4 0 1 1 5.500 3.700c-1 .5-1.500 1-1.500 2.300M12 19v.5"), out: svg("M8 5h11v11M19 5 6 18") };

export const plus = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Today in Tokyo, wherever the visitor is. */
export const today = (now = Date.now()) => new Date(now + 9 * 36e5).toISOString().slice(0, 10);
const monday = (iso) => plus(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
if (typeof document !== "undefined" && document.querySelector(".lng")) picker(document.querySelector(".lng"));
if (typeof document !== "undefined") document.querySelector(".lng select")?.addEventListener("change", (e) => { const o = e.currentTarget.selectedOptions[0]; try { localStorage.setItem("lang", o.dataset.l); } catch { /* not kept */ } location.href = o.value + location.hash; });
const intl = (lang, iso, o) => new Intl.DateTimeFormat(loc(lang), { timeZone: "UTC", ...o }).format(new Date(`${iso}T00:00:00Z`));

/** Four weeks from this Monday. data = { code, closures, months, paths: { slug } } of one station. */
export function strip(lang, data, slug, from, sel) {
  const t = T[lang], a = monday(from), ds = Array.from({ length: 28 }, (_, i) => plus(a, i));
  return ds.map((d, i) => {
    const pub = data.months.includes(d.slice(0, 7)), shut = pub && closedLifts(data, slug, d).length, past = d < from, first = i === 0 || d.endsWith("-01");
    const word = shut ? `${ICON.x}<span>${esc(t.pg.st_shut)}</span>` : pub ? "" : `<span>?</span>`, state = shut ? t.state.closed : pub ? t.state.ok : t.state["not-published"];
    return `<button type="button" data-d="${d}" class="${shut ? "shut" : pub ? "" : "unk"}"${past ? " disabled" : ""} aria-pressed="${d === sel}" aria-label="${esc(`${day(lang, d)}. ${state}`)}"><small>${esc(first ? intl(lang, d, { month: "short" }) : intl(lang, d, { weekday: "short" }))}</small><b>${+d.slice(8)}</b><i>${word}</i></button>`;
  }).join("");
}

/** What is true at the station on the date. ways: every elevator way in, first the one the page shows. */
export function verdict(data, slug, date) {
  const st = data.paths[slug], exits = Object.keys(st.ways), pub = data.months.includes(date.slice(0, 7)), shut = pub ? closedLifts(data, slug, date) : [];
  const way = (e) => Object.values(st.ways[e].in)[0], hit = (e) => shut.length ? blocks(data, slug, date, way(e), 0, 1440) : null;
  const e = exits[0], stop = e ? hit(e) : null, open = stop && exits.find((x) => !hit(x));
  // a closure we can't match to an elevator counts for the whole station, so every listed elevator is crossed out
  const refs = [...new Set(shut.flatMap((c) => c.refs ?? (c.route !== false ? st.lifts.filter((l) => l.official.length).map((l) => l.ref) : [])))];
  return { exit: e, kind: !e ? "no-path" : !pub ? "unknown" : shut.length ? "closed" : "ok", shut, stop, open, refs, next: data.closures.find((c) => c.date > date) };
}
export function state(lang, data, slug, date) {
  const t = T[lang], v = verdict(data, slug, date), s = data.paths[slug][F(lang)], d = day(lang, date), mo = month(lang, date), out = [];
  if (v.kind === "closed") { const { from: a, to: b } = v.shut[0]; out.push(`<b>${esc(t.st_closed({ s, d, a, b }))}</b>`, v.stop && !v.open ? t.st_blocked({ t: clock(v.stop.b) }) : v.open ? t.st_open_way({ e: v.open }) : ""); }
  else if (v.kind === "unknown") out.push(`<b>${esc(t.st_unknown({ mo }))}</b>`, t.state_more["not-published"]);
  else if (v.kind === "no-path") out.push(`<b>${esc(t.state["no-path"])}</b>`, t.state_more["no-path"]);
  else out.push(`<b>${esc(t.st_clear({ s, d }))}</b>`, v.next ? t.st_next({ d: day(lang, v.next.date), a: v.next.from, b: v.next.to }) : t.st_next_none({ mo: month(lang, data.months.at(-1)) }));
  return `<span class="tile ${v.kind}">${{ ok: ICON.lift, closed: ICON.x, unknown: ICON.q, "no-path": ICON.q }[v.kind]}</span><p>${out.filter(Boolean).map((x, i) => (i ? `<span>${esc(x)}</span>` : x)).join(" ")}</p>`;
}
const cutOpts = (lang, data, slug, date) => { const v = verdict(data, slug, date), c = v.shut[0]; return { lang, way: v.exit, closedRefs: v.refs, hours: c ? glue(lang).to(c.from, c.to) : "" }; };
export const drawing = (lang, data, shape, slug, date, width, id) => cutaway(shape, { ...cutOpts(lang, data, slug, date), width, id });
/** How to read the drawing on that day: follow it, or where it stops. */
export function follow(lang, data, shape, slug, date) { const l = describe(shape, cutOpts(lang, data, slug, date)).steps, k = l.findIndex((s) => s.closed), t = T[lang]; return k < 0 ? t.cut_follow({ n: l.length }) : t.cut_breaks({ n: k + 1 }); }
export function steps(lang, data, shape, slug, date) {
  return describe(shape, cutOpts(lang, data, slug, date)).steps.map((s, i) => `<li class="${s.k}${s.closed ? " closed" : ""}${s.lost ? " lost" : ""}"><b class="num">${i + 1}</b><span><strong>${esc(s.h)}</strong>${s.s ? `<small>${esc(s.s)}</small>` : ""}</span>${s.closed || s.k === "lift" ? `<span class="tile">${s.closed ? ICON.x : ICON.lift}</span>` : ""}</li>`).join("");
}

// ---------- in the browser ----------
const hash = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const isDate = (d) => /^\d{4}-\d\d-\d\d$/.test(d ?? "") && !Number.isNaN(Date.parse(d));

function stationPage(root, lang) {
  const { data, shape, slug } = dress(JSON.parse(document.getElementById("data").textContent)), $ = (q) => root.querySelector(q), now = today();
  let sel = isDate(hash().d) ? hash().d : now;
  const px = () => { const root16 = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; return $("#cut").clientWidth / root16; };
  const draw = () => { $("#cut").innerHTML = drawing(lang, data, shape, slug, sel, Math.max(300, px()), "cutaway"); };
  function show(d, { keep } = {}) {
    sel = d;
    if ($("#strip")) for (const b of $("#strip").children) b.setAttribute("aria-pressed", b.dataset.d === d);
    const html = state(lang, data, slug, d); if ($("#state").innerHTML !== html) $("#state").innerHTML = html;
    $("#steps").innerHTML = steps(lang, data, shape, slug, d); $("#follow").textContent = follow(lang, data, shape, slug, d); draw();
    for (const a of document.querySelectorAll("[data-day]")) { const u = new URL(a.href); const q = new URLSearchParams(u.hash.slice(1)); q.set("d", inSeason(d)); a.href = `${u.pathname}#${q}`; }
    if (!keep) history.replaceState(null, "", `#d=${d}`);
  }
  $("#strip").innerHTML = strip(lang, data, slug, now, sel);
  $("#strip").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b) show(b.dataset.d); });
  $("#strip").addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
    const all = [...$("#strip").children], to = all[all.indexOf(e.target.closest("[data-d]")) + step]; if (to && !to.disabled) { e.preventDefault(); to.focus(); }
  });
  for (const r of root.querySelectorAll("tr[data-date]")) r.hidden = r.dataset.date < now;
  show(sel, { keep: true });
  let w = px(); new ResizeObserver(() => { if (Math.abs(px() - w) > 4) { w = px(); draw(); } }).observe($("#cut"));
  addEventListener("hashchange", () => { if (isDate(hash().d)) show(hash().d, { keep: true }); });
}

async function closuresPage(el, lang) {
  const get = (f) => fetch(`${document.documentElement.dataset.a ?? "/"}data/${f}.json`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }).then(dress), now = today();
  for (const r of document.querySelectorAll("tr[data-date]")) r.hidden = r.dataset.date < now;
  const open = () => { const d = document.getElementById(location.hash.slice(1)); if (d?.matches("details")) { d.open = true; d.scrollIntoView(); } };
  addEventListener("hashchange", open); open();
  const [{ mount }, net, closures, stations] = await Promise.all([import("./network.js"), get("network"), get("closures"), get("stations")]);
  import("./mine.js").then(({ mountMine }) => mountMine(document.getElementById("my"), { all: stations.all, closures: closures.closures, months: closures.meta.months, lang, now, page: (k) => `${pre(lang)}/station/${k}/` })).catch(() => {});
  const next = closures.closures.map((c) => c.date).filter((d) => d >= now).sort()[0], built = JSON.parse(document.getElementById("data").textContent).pages;
  const link = (d) => { const a = document.getElementById("see"); if (a) a.href = `${a.pathname}${d.length > 7 ? `#d=${inSeason(d)}` : ""}`; };
  const slugOf = (c) => Object.keys(stations.paths).find((k) => stations.paths[k].code === c) ?? orig(stations.all.find((s) => s.code === c), "en").toLowerCase().replace(/[^a-z]+/g, "-");
  const date = isDate(hash().d) ? hash().d : (next ?? now).slice(0, 7), at_ = `${pre(lang)}/`;
  const m = mount(el, { net, closures, stations, lang, date, onDate: (d) => { link(d); history.replaceState(null, "", d.length > 7 ? `#d=${d}` : location.pathname); },
    onStation: (c, d) => { const s = slugOf(c), at = d.length > 7 ? `d=${d}` : ""; location.href = built.includes(s) ? `${at_}station/${s}/${at && `#${at}`}` : `${at_}#station=${s}${at && `&${at}`}`; } });
  later(el, lang, closures.meta.months); link(date);
  if (date.length === 7 && !matchMedia("(prefers-reduced-motion: reduce)").matches) new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); m.play(); } }, { threshold: .4 }).observe(el.querySelector(".nw-pic"));  // the month plays once; Stop and every tap end it
  addEventListener("hashchange", () => { if (isDate(hash().d)) { m.set(hash().d); link(hash().d); } });
}
/** The first month Toei has not published gets a button too: "not known yet" must be something you can see, not a gap. */
export function later(el, lang, months) {
  const d = new Date(`${months.at(-1)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1);
  const m = d.toISOString().slice(0, 7), b = document.createElement("button"); b.dataset.m = m; b.setAttribute("aria-pressed", "false"); b.textContent = T[lang].pg.cl_later({ mo: month(lang, m) });
  el.querySelector(".nw-play").before(b);
}

if (typeof document !== "undefined" && document.body.dataset.page) {
  const lang = isLang(document.documentElement.lang) ? document.documentElement.lang : "en", page = document.body.dataset.page; await learnPages(lang); use(lang);
  if (page === "station") stationPage(document.querySelector("main"), lang);
  if (page === "closures") closuresPage(document.getElementById("net"), lang).catch(() => {});  // the drawing and the tables in the HTML stay
  for (const b of document.querySelectorAll("[data-copy]")) {
    b.hidden = false;
    b.addEventListener("click", async () => {
      const src = document.getElementById(b.dataset.copy), text = src ? src.textContent : `${location.origin}${location.pathname}${location.hash}`, say = document.getElementById("say"), was = b.textContent;
      try { await navigator.clipboard.writeText(text); say.textContent = b.textContent = T[lang].copied; setTimeout(() => { b.textContent = was; }, 2500); }
      catch { if (src) { const r = document.createRange(); r.selectNodeContents(src); getSelection().removeAllRanges(); getSelection().addRange(r); } say.textContent = `${T[lang].copy_fail} ${text}`; }
    });
  }
}
