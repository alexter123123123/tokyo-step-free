// The screen. One state, one plan: every change replans at once, and the map, the depth line, the list and the spoken sentence are drawn from the same plan.
import { F, dress, glue, kanji, loc, orig, pre, sentences, tr, use } from "./langs.js"; import { learn } from "./learn.js";
import { planDay, explain, closedLifts, stationState, startLevel, clock, mins, hoursOn, sunset, nextTrains, escape, street, unlisted } from "./planner.js";
import { T, day, longDay, month, dates, cardJa, HOLIDAYS, bearing, describeMap, walkNote, liftWords, exitName } from "./words.js";
import { makeStage, calm } from "./stage.js";
import { makeSetup } from "./setup.js";

/** The language can change while the page is open (setLang at the end), so nothing below keeps a sentence for later. dot and gap stand between two sentences. */
let L, ja, t, G, dot, gap;
const speak = (l) => { L = T[l] ? l : "en"; ja = L === "ja"; use(L); t = T[L]; G = glue(L); gap = G.sp; dot = G.full + gap; }; await learn(document.documentElement.lang); speak(document.documentElement.lang);
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** Where the code and the data are: "/" in the source, a folder named after the version once tools/pack.mjs has packed it. */
const A = document.documentElement.dataset.a ?? "/", home = () => `${pre(L)}/`;
const get = (n) => fetch(`${A}data/${n}.json`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); }).then(dress);
const at_ = (path) => path.split(".").reduce((o, k) => o?.[k], t);
const svg = (p, c = "") => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${p}</svg>`;
const LIFT = svg('<path d="M7.500 4 12 10.500H3zM16.500 20 12 13.500h9z"/>', "lift"), X = svg('<path d="M6 6l12 12M18 6L6 18"/>'), GO = svg('<path d="M5 12h13M12 6l6 6-6 6"/>'), BACK = svg('<path d="M19 12H6M12 6l-6 6 6 6"/>'), HOUSE = svg('<path d="M3.500 11.500 12 4l8.500 7.500M6 10v10h12V10"/>'), PLUS = svg('<path d="M12 4v16M4 12h16"/>'), WC = svg('<circle cx="10" cy="4.500" r="1.600"/><path d="M10 8v6h5l3 5M10 10.500h4M8 11a5 5 0 105.500 7.500"/>');

// ---------- words that don't wait for data ----------
const fill = () => { for (const e of $$("[data-t]")) { const x = at_(e.dataset.t); if (typeof x === "string") e.textContent = x; } for (const e of $$("[data-l]")) e.setAttribute("aria-label", at_(e.dataset.l)); $("#mt").hidden = $("#ask-mt").hidden = L === "en" || L === "ja"; $("#mt-foot").hidden = L !== "ja"; }; fill();
const announce = (s) => { const e = $("#live"); e.textContent = ""; setTimeout(() => { e.textContent = s; }, 60); };

let closing = false;  // we are going back ourselves, to close something
// ---------- the setup window: open before any data has loaded ----------
const setup = makeSetup($("#setup"), { t, on: { keep: () => { if (history.state?.setup) history.replaceState({ ...history.state, a: { ...setup.answers, at: null } }, ""); }, step: (n) => { history.pushState({ setup: n, a: { ...setup.answers, at: null }, deep: (history.state?.deep ?? 0) + 1 }, ""); if (n === 1) ahead(); }, done: planTrip, example: showExample, close: leaveSetup } });
const boot = window.boot; boot.take(); if (!document.documentElement.classList.contains("linked") && boot.want !== "close") { setup.open(0); if (boot.want && boot.want !== "resume") setup.wait(boot.want); }

const old = new URLSearchParams(location.search); if (!ja && old.get("lang") === "ja") { old.delete("lang"); location.replace(`/ja/?${old}${location.hash}`); }

// ---------- data ----------
let st, cl, tt, pl, oedo, walks, checked;
try { [st, cl, tt, pl, oedo, walks] = await Promise.all([...["stations", "closures", "trains", "places", "oedo"].map(get), get("walks").catch(() => null)]); }
catch (e) { document.body.classList.remove("booting"); document.body.classList.add("broken"); setup.fail(t.err_data, t.retry); $("#view").innerHTML = `<h2>${esc(t.err_data)}</h2><button type="button" class="big">${esc(t.retry)}</button>`; $("#view button").onclick = () => location.reload(); announce(t.err_data); throw e; }
const data = { paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months, places: pl.places }, byId = new Map(pl.places.map((p) => [p.id, p])), wide = matchMedia("(min-width: 1000px)");
checked = walks;
/** Our stations on the Oedo Line, and the ones reached by changing at Daimon. Trips start at HOMES; GOALS are all the stations a place may be near. */
const sta = (slug) => data.paths[slug] ?? data.far[slug], ways = (slug) => sta(slug)?.ways ?? {}, HOMES = Object.keys(data.paths).filter((s) => Object.keys(ways(s)).length), GOALS = [...HOMES, ...Object.keys(data.far)], slugOf = (s) => orig(s, "en").toLowerCase().replace(/[^a-z0-9]+/g, "-");
/** All 106 stations by name; a name on two lines is one station here. */
const ALL = new Map(); for (const s of st.all) { const k = slugOf(s), g = ALL.get(k) ?? { slug: k, en: orig(s, "en"), ja: s.ja, was: orig(s, "en"), codes: [] }; g.codes.push(s.code); ALL.set(k, g); } dress([...ALL.values()]);
/** English names that say what the thing is to someone who has never heard of it, short enough for the map. */
const SHORT = { ameyoko: "Ameyoko market", "tmg-observatories": "City Hall observation decks", "national-stadium-sora-no-mori": "National Stadium sky walk", "akasaka-palace": "Akasaka Palace", "national-museum-nature-science": "Museum of Nature and Science", "shinobazu-pond-ueno-park": "Shinobazu Pond in Ueno Park", "shinjuku-gyoen": "Shinjuku Gyoen garden", "national-art-center-tokyo": "National Art Center", "azabu-juban-shopping-street": "Azabu-Juban shopping street", "keio-department-store": "Keio department store", "takashimaya-shinjuku": "Takashimaya department store", "kabukicho-tower-food-hall": "Kabuki Hall food court", "teamlab-borderless": "teamLab digital art museum", "meiji-jingu": "Meiji Jingu shrine", "yushima-tenjin": "Yushima Tenjin shrine", "tokyo-city-view": "Tokyo City View deck", "azabudai-hills": "Azabudai Hills shops", "tokyo-midtown": "Tokyo Midtown shops" };
const nm = (p) => (p.me ? t.me.here : ja ? p.ja.replace(/（.*）/, "") : SHORT[p.id] ? tr(SHORT[p.id]) : p.name), sn = (slug) => (slug === "me" ? t.me.here : ja ? ALL.get(slug).ja : ALL.get(slug).en), dt = (d) => day(L, d);

// ---------- time in Tokyo ----------
const tokyo = () => { const n = new Date(Date.now() + 9 * 36e5); return { date: n.toISOString().slice(0, 10), minute: n.getUTCHours() * 60 + n.getUTCMinutes() }; };  // Japan is 9 hours ahead of UTC all year
let TODAY = tokyo().date; const NOW_DAY = TODAY, plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Every day the train timetable covers. The strip and the slow questions look at the weeks around the chosen day. */
const datesFrom = (from) => { const l = []; for (let d = from > pl.from ? from : pl.from; d <= pl.to; d = plus(d, 1)) l.push(d); return l.length ? l : [pl.to]; }, REAL_DATES = datesFrom(TODAY); let DATES = REAL_DATES;
/** The example may be a day that has passed: until the next month is published there may be no later day on which a closure turns the order round. The page then looks at the calendar from a week before it. */
function lookFrom(kind, date) { const old = kind === "example" && date <= NOW_DAY && known(date); TODAY = old ? plus(date, -7) : NOW_DAY; DATES = old ? datesFrom(TODAY) : REAL_DATES; document.body.classList.toggle("bygone", old); }
const known = (d = S.date) => data.months.includes(d.slice(0, 7));
/** The planner's own list of closures at a station, or every code of a station we have no map of. */
const shutOn = (slug, d = S.date) => (sta(slug) ? closedLifts(data, slug, d).filter((c) => c.route !== false) : []);

// ---------- state, and the link that holds it ----------
/** The example starts at Tochomae, whose elevator is on the street (Shinjuku-nishiguchi's starts below it). From 10:00 the market comes first when every elevator is open; on 19 January it has to wait until 16:30 and comes last. */
const SAMPLE = { home: "tochomae", ids: pl.days.find((d) => d.id === "tower").places }, SAMPLE_START = "10:00";
/** kind: whose trip is on the map: the visitor's "own", the "example", a "shared" link, or "none". Nobody sees a trip they didn't ask for. */
const S = { kind: "none", date: "", start: SAMPLE_START, home: SAMPLE.home, ids: [], gentle: false, slow: false, ramp: false, fixed: false, stay: {}, from: null, sel: null, minute: null, open: false };
/** A day that starts at a point on the street ("Find me", or the hotel on the map) instead of a station: from = { at, near: its station, walks: { "me|<id>": walk } }. The point is only held in memory: never stored, never in a link. */
const ME = () => ({ id: "me", me: true, coords: S.from.at, stations: [], access: {} }), ends = () => (S.from ? t.me.here : sn(S.home));
const streetTo = (to) => (S.from && to === t.me.here ? t.me.street : t.street_to({ p: to })), onward = (to) => (S.from && to === t.me.here ? t.me.toward : t.guide.toward_({ p: to })), backAt = (time = "") => (S.from ? t.me.back({ t: time }) : t.back_at({ t: time, s: sn(S.home) })).trim(), leaving = (time) => (S.from ? t.me.leave({ t: time }) : t.did.start({ t: time, s: sn(S.home) }));
/** The start and the end of such a day, in the shape of a stop, for everything that looks at "the place before" and "the place after". */
const origin = () => (S.from ? { place: ME(), leaveAt: plan.left, depart: plan.first && { id: plan.first } } : null);
function useFrom(from) { S.from = from ?? null; walks = from ? { ...checked, between: { ...checked?.between, ...from.walks } } : checked; send({ job: "walks", walks }, () => {}); impactKey = ""; }
let plan, open, changes = [], base = null, note = null, undo = null, back = null, stage = null, depth = null, drawn = null, playing = null, pristine = true, best = null, shapes = null, toilets = null, badLink = false, farDate = false;
/** The start that counts: on the day itself nobody can leave in the past. */
const startOn = (d, start = S.start) => { const n = tokyo(); return d === n.date && S.kind !== "example" && n.minute > mins(start) ? clock(Math.min(1435, Math.ceil(n.minute / 10) * 10)) : start; };
const ask = (o = {}) => { const s = { ...S, ...o }; return { date: s.date, start: startOn(s.date, s.start), home: S.from && s.home === S.home ? "me" : s.home, gentle: s.gentle, slow: s.slow, ramp: s.ramp, ids: s.ids, stay: s.stay, order: s.fixed ? "fixed" : "best" }; };
const full = (a) => ({ ...a, walks, places: a.ids.map((i) => byId.get(i)) }), planOf = (o) => planDay(data, tt, full(ask(o)));
const order = (p) => p.stops.map((s) => s.place.id);

function readLink() {
  const h = new URLSearchParams(location.hash.slice(1)), q = h.size ? h : old, o = {}, bad = (ok) => { if (!ok) badLink = true; return ok; };
  const d = q.get("d") ?? q.get("date"), from = q.get("from") ?? q.get("home"), s = (q.get("t") ?? q.get("start"))?.replace(/^(\d\d)(\d\d)$/, "$1:$2"), p = (q.get("p") ?? q.get("places"))?.split(",").filter(Boolean), stay = q.get("s");
  const real = d && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && plus(d, 0) === d;  // no February 30
  badLink = farDate = false; if (d && bad(real)) { farDate = d > pl.to || d < (q.get("station") ? data.months[0] : pl.from); if (bad(!farDate)) o.date = d; }
  if (from && bad(HOMES.includes(from))) o.home = from; if (s && bad(/^([01]\d|2[0-3]):[0-5]\d$/.test(s))) o.start = s;
  if (p) { const good = [...new Set(p)].filter((x) => byId.has(x)).slice(0, 5); bad(good.length === p.length); if (good.length || !p.length) o.ids = good; } else if (q.get("p") === "") o.ids = [];
  if (stay) o.stay = Object.fromEntries(stay.split(",").map((x) => x.split(":")).filter(([k, m]) => bad(byId.has(k) && +m >= 15 && +m <= 480)).map(([k, m]) => [k, +m]));
  o.fixed = q.get("o") === "1"; o.gentle = q.get("g") === "1"; o.slow = q.get("e") === "1"; o.ramp = q.get("r") === "1"; o.kind = q.get("x") === "1" ? "example" : q.get("m") === "1" || history.state?.mine ? "own" : "shared"; const station = q.get("station"); o.sel = station && bad(ALL.has(station)) ? { t: "station", slug: station } : q.has("now") ? { t: "now" } : null; o.given = ["date", "home", "ids", "start"].some((k) => k in o); return o;
}
const dayLink = () => `d=${S.date}&from=${S.home}&t=${S.start.replace(":", "")}&p=${S.ids.join(",")}${Object.keys(S.stay).length ? `&s=${Object.entries(S.stay).map((x) => x.join(":")).join(",")}` : ""}${S.fixed ? "&o=1" : ""}${S.gentle ? "&g=1" : ""}${S.slow ? "&e=1" : ""}${S.ramp ? "&r=1" : ""}${S.kind === "example" ? "&x=1" : ""}`;
const link = () => { const s = S.sel?.t === "station" ? `station=${S.sel.slug}` : S.sel?.t === "now" ? "now=1" : ""; return [s, pristine ? "" : dayLink()].filter(Boolean).join("&"); };
const write = (push) => { const u = link(), url = `${location.pathname}${u ? `#${u}` : ""}`; const mine = S.kind === "own", s = history.state; if (push) history.pushState({ [push]: true, list: S.open && !wide.matches, mine }, "", url); else history.replaceState({ panel: s?.panel, top: s?.top, list: s?.list, mine }, "", url); };
/** Closes what the newest history entry opened: one step back, so the Back button never has to be pressed twice. */
const stepBack = (n = 1) => { closing = true; history.go(-n); };

// ---------- planning ----------
function replan() { plan = planOf(); if (S.from) S.home = plan.stops[0]?.leg?.mode !== "walk" && plan.first && data.paths[plan.first] ? plan.first : S.from.near; const e = explain(data, tt, full(ask()), plan); open = e.open; changes = e.changes; best = null; }
const bestDay = () => (S.fixed ? (best ??= planOf({ fixed: false })) : plan);
/** The change that says most about the day: a place that is lost, then one that moved. */
const mainChange = () => changes.find((c) => c.did === "dropped") ?? changes.find((c) => c.order && c.order[0] !== c.order[1]) ?? changes[0] ?? null;
/** The hours of the closure a day was changed for, as the map writes them under the cross. */
const hoursShut = (slug) => { const c = changes.find((x) => x.station === slug)?.closure; return c?.from ? `${c.from}–${c.to}` : ""; };
/** The closed station a lost place needed. One the plan gets round is no trouble, and the map doesn't mark it. */
const trouble = () => { const c = changes.find((x) => x.did === "dropped"); return c && data.paths[c.station] ? { slug: c.station, a: c.closure.date ? mins(c.closure.from) : 0, b: c.closure.b ?? 1440 } : null; };
/** The cause, what we did about it, and what that means for the visitor. Each half sentence is said only when the plan does it. */
function whyText(c) {
  const k = c.closure, w = c.now, was = c.was, y = t.why, o = { n: Math.max(1, shutOn(c.station).length), s: sn(c.station), a: k.from, b: k.to, p: c.place && nm(c.place) }; if (!k.date) return y.long(o);
  const near_ = was?.station.id === c.station, head_ = (near_ ? y.at_place : c.station === S.home ? y.at_home : y.at_other)(o); if (c.did === "dropped") return `${head_}${gap}${y.dropped(o)}`;
  const [i, j] = c.order ?? [], leg = w && (plan.stops[j + 1]?.leg ?? plan.back), same = near_ && w?.station.id === c.station, so = same && w.a >= mins(k.to) ? y.so_after : same && (leg?.dep ?? w.b) <= mins(k.from) ? y.so_before : y.so_clear;
  const we = !w ? y.we_trains : i !== j ? (j === plan.stops.length - 1 ? y.we_last(o) : y.we_order({ ...o, j })) : w.station.id !== was.station.id ? y.we_station({ ...o, s2: sn(w.station.id) }) : c.did === "entrance" && w.leg?.out ? y.we_exit({ e: w.leg.out.entrance }) : c.did === "later" || c.did === "earlier" ? y.we_time({ ...o, t: clock(w.a) }) : y.we_trains;
  return `${head_}${gap}${we}${so(o)}`;
}
/** Closed that day, or not confirmed: the same words wherever a place is offered. */
const shutWords = (p) => (p.unsureDates?.some((x) => S.date.startsWith(x)) ? t.unsure_on : t.shut_on)({ d: dt(S.date) });
const outText = (o) => (o.why === "no-fit" && o.closure ? (o.closure.date ? t.out.closed({ s: sn(o.closure.at), b: o.closure.to }) : t.why.long({ s: sn(o.closure.at) })) : t.out[o.why]);
/** A day with no stop left. When a closed elevator is the cause, that is said first: "leave earlier" alone hides why. */
const noPlan = () => { const o = plan.out.find((x) => x.because === "lift" && x.closure); return o ? `${outText(o)}${gap}${t.noplan}` : S.date === tokyo().date ? t.noplan_late : t.noplan; };
/** What stops us from saying "elevators only": an elevator that isn't in Toei's list, or a way in that starts below the street. */
function doubts() {
  const legs = [...plan.stops.map((s) => s.leg), plan.back].filter((l) => l && l.mode !== "walk"), low = new Map(legs.flatMap((l) => [[l.from, l.in.entrance], [l.to, l.out.entrance]]).filter(([s, e]) => ways(s)[e] && startLevel(ways(s)[e]) < 0).map(([s, e]) => [s + e, `${sn(s)}: ${t.below({ e })}`]));
  return [...unlisted(data, legs).map((s) => t.unlisted({ s: sn(s) })), ...low.values()];
}
/** The longest street part of the day, when it is long for someone on wheels: said in the headline. */
const longWay = () => { const w = streets().filter(long_).sort((a, b) => b.min - a.min)[0]; return w && { m: w.m, min: Math.ceil(w.min) }; };
/** The status line: whether the trip works, and the one place that says when you are back. */
function works() {
  const n = plan.stops.length, end = clock(plan.end), o = { n, of: S.ids.length, t: base && Math.abs(base.end - plan.end) > 1 ? t.t_not({ t: end, was: clock(base.end) }) : end }; if (!n) return "";
  const far = longWay(); if (far) return `${t.ok_part(o)}${gap}${t.ok_far(far)}`;
  return n < o.of || !known() || S.date < TODAY || S.date < pl.from || S.date > pl.to ? t.ok_part(o) : doubts().length ? t.ok_day(o) : t.ok_lifts(o);
}
/** What the date does to the day. `solved`: a closed elevator the plan gets round; `cause`: one that takes a place away. */
function dateNote() {
  const c = mainChange(), shut = plan.out.find((o) => o.why === "closed-day" || o.why === "unsure-day"), lost = plan.out.find((o) => o.why === "no-fit"), o = { kind: "date" };
  const late = plan.late && plan.stops.length ? clock(plan.left) : null, on = dt(S.date);
  // A place that is closed that day, and a start later than asked, are said before anything else.
  const pre = [...plan.out.filter((x) => x.why === "closed-day" || x.why === "unsure-day").map((x) => (x.why === "closed-day" ? t.status["closed-day"]({ p: nm(x.place), d: on }) : `${nm(x.place)}: ${t.unsure_on({ d: on })}`)), ...plan.out.filter((x) => x.why === "steep").map((x) => `${nm(x.place)}: ${t.out.steep}`), late && (c || plan.hit.length ? t.late_shut({ t: late }) : t.late_open({ t: late, was: startOn(S.date) }))].filter(Boolean).join(gap);
  const first = (x) => (pre ? { ...x, text: [pre, x.text === t.status.same || (shut && !x.cause) ? "" : x.text].filter(Boolean).join(gap), fix: true } : x);
  if (!S.ids.length) return { ...o, text: t.empty }; if (!plan.stops.length) return pre ? { ...o, bad: true, text: plan.out.some((x) => x.because === "lift") ? `${pre}${gap}${noPlan()}` : pre, fix: true } : { ...o, bad: true, text: `${t.noplan_h}${dot}${noPlan()}` };
  if (S.date < TODAY) o.text = t.past({ d: dt(S.date) }); else if (S.date < pl.from || S.date > pl.to) o.text = t.range;
  else if (c) { o.text = whyText(c); o[plan.out.length ? "cause" : "solved"] = true; if (plan.out.length) o.fix = true; }
  else if (shut) { o.text = shut.why === "closed-day" ? t.status["closed-day"]({ p: nm(shut.place), d: dt(S.date) }) : `${nm(shut.place)}: ${t.unsure_on({ d: dt(S.date) })}`; o.fix = true; }
  else if (lost) { o.text = `${nm(lost.place)}: ${outText(lost)}`; o.fix = true; }
  else o.text = known() ? t.status.same : t.status.unknown({ mo: month(L, S.date) });
  if (!known() && o.text !== t.status.unknown({ mo: month(L, S.date) }) && S.date >= TODAY) o.text += ` ${t.st_unknown({ mo: month(L, S.date) })}`;
  if (S.date === tokyo().date && startOn(S.date) !== S.start) o.text += ` ${t.today_from({ t: startOn(S.date) })}`;
  if (S.date > pl.checkedTo && S.date <= pl.to) o.text += gap + t.hours_later;
  return first(o);
}
/** An order that can't work: said plainly, with the closed elevator or the closing time that stops it. */
function cant(p, id) {
  const o = p.out.find((x) => x.place.id === id) ?? p.out[0]; if (!o) return t.cant.long;
  if (o.because === "lift" && o.closure) return t.cant.closed({ s: sn(o.closure.at), b: o.closure.to }); if (o.because === "hours") return t.cant.hours({ p: nm(o.place) }); return p.end > 1380 ? t.cant.train : t.cant.long;
}
const snap = () => ({ from: S.from, kind: S.kind, date: S.date, start: S.start, home: S.home, gentle: S.gentle, slow: S.slow, ramp: S.ramp, ids: [...S.ids], fixed: S.fixed, stay: { ...S.stay } });
const poorer = (b) => b.stops.length === plan.stops.length && (plan.spare - b.spare >= 60 || plan.end - b.end >= 60);  // the visitor's order costs an hour or more
/** Every edit goes through here: plan, refuse what can't work, keep the old route as a ghost, say one sentence, draw. */
function change(patch, { must, say, spoken, bad = cant, focus } = {}) {
  const before = snap(), was = plan, dated = patch.date != null && patch.date !== S.date, first = !S.ids.length && !!patch.ids?.length; if (patch.home && !patch.from) patch = { ...patch, from: null }; if ("from" in patch) useFrom(patch.from); Object.assign(S, patch); if (!S.ids.length) { S.kind = "none"; lookFrom("none"); if (S.date < NOW_DAY) S.date = firstDate(); } else if (S.kind === "none") S.kind = "own";
  let next = planOf(); if (dated && S.fixed && next.out.length) { const b = planOf({ fixed: false }); if (b.stops.length > next.stops.length) S.fixed = false; }
  if (must && !must(next)) { const tried = ask(); if ("from" in patch) useFrom(before.from); Object.assign(S, before); note = { kind: "edit", bad: true, text: bad(next, focus), best: S.fixed && poorer(bestDay()) }; const mine = note; send({ job: "repairs", ask: tried, dates: around().filter((d) => d !== S.date) }, ([r]) => { if (note !== mine) return; note.fixes = [r.date && { label: t.fix.day({ d: dt(r.date.date) }), act: () => change({ ...patch, date: r.date.date }) }, r.start && { label: t.fix.early({ t: r.start.start }), act: () => change({ ...patch, start: r.start.start }, { say: leaving(r.start.start) }) }].filter(Boolean); sign(); }); announce(note.text); draw(); return false; }
  pristine = !S.ids.length; replan(); if (S.fixed) S.ids = [...order(plan), ...S.ids.filter((i) => !order(plan).includes(i))];
  watch(false); base = was.stops.length && (Math.abs(plan.end - was.end) > 1 || order(was).join() !== order(plan).join()) ? was : null;  // the old times are the ones the visitor just saw
  if (dated) { back = before.date; undo = null; note = tripNote(); }
  else {
    undo = before;
    note = { kind: "edit", text: say };
    if (!S.ids.length) note.text += ` ${t.empty}`; else if (plan.out.length) { const o = tripNote(); Object.assign(note, { text: o.text, cause: o.cause, fix: true }); }
    else { const b = bestDay(); if (S.fixed && poorer(b)) { note.text = [note.text, plan.spare - b.spare >= 60 && t.poor({ min: plan.spare }), t.poor_late({ t: clock(b.end) })].filter(Boolean).join(gap); note.best = true; } }
  }
  if (first) note = tripNote();
  announce(dated && S.sel?.t === "station" ? `${longDay(L, S.date)}${dot}${stationWords(S.sel.slug)}` : first ? tripWords() : dated ? tripWords(false) : note.best || plan.out.length ? `${note.text}${gap}${works()}` : spoken?.() ?? `${note.text}${gap}${works()}`);
  if (note.fix) askFixes(); write(dated && !S.sel ? "date" : null); draw({ animate: true }); return true;
}
/** The first sentence repeats what the visitor asked for, in the order they will see it. Then what is closed and what that changed, or what we can't be sure of. */
function tripNote() {
  const d = dateNote(), calm_ = d.text === t.status.same, on = dates(L, { weekday: kanji(L) ? "short" : "long", month: "long", day: "numeric" }).format(Date.parse(S.date)), o = order(plan);
  return { ...d, kind: "trip", trip: S.ids.length ? t.trip[S.kind]({ d: on, places: [...o, ...S.ids.filter((i) => !o.includes(i))].map((i) => nm(byId.get(i))), s: sn(S.home) }) : "", text: calm_ ? doubts().join(gap) : d.text };
}
const tripWords = (tip = true) => [note.trip, ...(note.solved ? [works(), note.text] : [note.text, works()]), steepStop() && t.steep_sum(steepStop()) + dot, tip && t.trip_tip].filter(Boolean).join(gap);
/** Back to the trip's own words, once an edit has been read. */
const rest = () => { note = S.ids.length ? tripNote() : null; if (note?.fix) askFixes(); };
/** A whole new trip: from the three answers, the example, or nothing at all. */
function fresh(o, kind) {
  lookFrom(kind, o.date ?? S.date); if (kind !== "example" && !o.date && S.date < NOW_DAY) S.date = firstDate();
  watch(false); if (S.sel?.t === "now") closeNow(); useFrom(o.from); Object.assign(S, { stay: {}, fixed: false, gentle: false, slow: false, ramp: false, sel: null, open: false, minute: null, ...o, kind }); pristine = kind === "none"; undo = back = null; replan(); base = null; rest();
  write(); draw({ animate: true, jump: true }); centre(undefined, false); $("#dock").focus({ preventScroll: true }); if (note) announce(tripWords());
}
async function planTrip(a) { const from = a.at ? await Promise.race([fromAt(a.at).catch(() => null), new Promise((k) => setTimeout(k, 6000, null))]) : null, stay = Object.fromEntries(Object.entries(S.stay).filter(([k]) => S.kind === "own" && a.ids.includes(k))); const { at: _, ...b } = a; fresh({ ...b, ids: [...a.ids], stay, from: from?.walks ? from : null, ...(from?.near ? { home: from.near } : {}) }, "own"); }
/** The example: two places everyone knows on a day when a closed elevator turns the order round. The button under it opens the day before, when nothing is closed. */
const EXAMPLE = { home: "tochomae", ids: ["tokyo-tower", "shinjuku-gyoen"], start: "09:00" };
function exampleDate() { const o = (d) => ({ ...EXAMPLE, date: d }), moved = (d) => { if (!known(d)) return false; const p = planOf(o(d)); return p.stops.length === EXAMPLE.ids.length && explain(data, tt, full(ask(o(d))), p).changes.length > 0; }; const pin = "2027-01-22"; return pin > NOW_DAY && moved(pin) ? pin : REAL_DATES.slice(1, 60).find(moved) ?? (moved(pin) ? pin : firstDate()); }
function showExample() { S.date = exampleDate(); fresh({ ...EXAMPLE, ids: [...EXAMPLE.ids], date: S.date }, "example"); }
function leaveSetup() { if (document.body.classList.contains("booting")) return; if (history.state?.deep) stepBack(history.state.deep); $(S.ids.length ? "#redo" : "#plan").focus({ preventScroll: true }); }
/** Asks the questions again, with today's answers filled in unless the trip was someone else's. */
function askAgain(n = 1, o = {}) { if (S.ids.length && S.kind !== "own") { fresh({ ids: [], home: SAMPLE.home, start: SAMPLE_START }, "none"); o = { ids: [], home: "?", ...o }; } else if (S.ids.length) o = { date: S.date, ids: S.ids, home: S.home, start: S.start, gentle: S.gentle, slow: S.slow, ramp: S.ramp, at: S.from?.at ?? null, ...o }; history.pushState({ setup: n, deep: 1 }, ""); setup.open(n, o, S.kind === "own"); }
const pickDate = (d) => { if (d !== S.date) change({ date: d }); };
function move(id, by) { const o = order(plan), i = o.indexOf(id), j = i + by; if (i < 0 || j < 0 || j >= o.length) return; const n = o.length; [o[i], o[j]] = [o[j], o[i]]; const p = nm(byId.get(id)); change({ ids: [...o, ...S.ids.filter((x) => !o.includes(x))], fixed: true }, { must: (q) => q.stops.length >= n, focus: id, say: t.did.moved({ p, i: j, of: n }), spoken: () => t.say.moved({ p, i: j, of: n, b: clock(plan.end) }) }); }
function stayFor(id, by) { const p = byId.get(id), min = (S.stay[id] ?? p.visitMin) + by, n = plan.stops.length; if (min < 15) return; change({ stay: { ...S.stay, [id]: min } }, { must: (q) => q.stops.length >= n, focus: id, say: t.did.stay({ p: nm(p), min }), spoken: () => t.say.stay({ p: nm(p), min, b: clock(plan.end) }) }); }
function remove(id) { const p = nm(byId.get(id)), panel = S.sel?.id === id; if (panel) { S.sel = null; trail = []; goal = null; } const o_ = order(plan), left = [...o_, ...S.ids.filter((i) => !o_.includes(i))].filter((x) => x !== id), free = planOf({ ids: left, fixed: false }), kept = planOf({ ids: left, fixed: true }); change({ ids: left, fixed: S.fixed || (order(free).join() !== order(kept).join() && kept.stops.length >= free.stops.length) }, { say: t.did.removed({ p }), spoken: () => `${t.say.removed({ p, n: S.ids.length })} ${S.ids.length ? t.home_at({ t: clock(plan.end) }) : t.empty}` }); if (panel && history.state?.panel) stepBack(); listHead(); }
/** With the visitor's own order, a new place goes where the day stays shortest. */
function withPlace(id) { const now = order(plan), n = S.ids.length + 1; if (!S.fixed) { const p = planOf({ ids: [...S.ids, id] }); return p.stops.length === n ? { ids: [...S.ids, id], p } : null; } let top = null; for (let i = 0; i <= now.length; i++) { const ids = [...now.slice(0, i), id, ...now.slice(i)], p = planOf({ ids }); if (p.stops.length === n && (!top || p.end < top.p.end)) top = { ids, p }; } return top; }
function addPlace(id) {
  const p = byId.get(id), name = nm(p); if (S.ids.length >= 5) { note = { kind: "edit", bad: true, text: t.add_full }; announce(note.text); draw(); return; }
  const w = withPlace(id);
  if (!w) { const alt = S.ids.map((x) => { const ids = S.ids.map((y) => (y === x ? id : y)), q = planOf({ ids, fixed: false }); return q.stops.length === ids.length ? { id: x, ids, end: q.end } : null; }).filter(Boolean).sort((a, b) => a.end - b.end).slice(0, 2), shut = !hoursOn(p, S.date);
    note = { kind: "edit", bad: true, text: shut ? `${name}: ${t.out[p.unsureDates?.some((d) => S.date.startsWith(d)) ? "unsure-day" : "closed-day"]}` : t.cant_add({ p: name }), fixes: shut ? [] : alt.map((a) => ({ label: t.instead({ p: nm(byId.get(a.id)), t: clock(a.end) }), act: () => swapFor(a.id, id) })) }; announce(note.text); draw(); return; }
  S.sel = { t: "stop", id }; change({ ids: w.ids }, { say: t.did.added({ p: name, i: order(w.p).indexOf(id) }), spoken: () => t.say.added({ p: name, i: order(w.p).indexOf(id), b: clock(w.p.end) }) });
}
function swapFor(id, to) { trail.length = Math.min(trail.length, 1);  const p = nm(byId.get(id)), p2 = nm(byId.get(to)), stay = { ...S.stay }; delete stay[id]; S.sel = { t: "stop", id: to }; change({ ids: S.ids.map((x) => (x === id ? to : x)), stay }, { say: t.did.swapped({ p, p2 }), spoken: () => t.say.swapped({ p, p2, b: clock(plan.end) }) }); }
function goBest() { change({ fixed: false }, { say: t.did.best, spoken: () => t.say.best({ b: clock(plan.end) }) }); }
function undoIt() { if (!undo) return; const was = plan; if (undo.from !== S.from) useFrom(undo.from); Object.assign(S, undo); undo = null; replan(); base = null; note = { kind: "edit", text: t.say.undone }; watch(false); if (S.sel?.id && !S.ids.includes(S.sel.id)) S.sel = null; announce(`${note.text}${gap}${works()}`); write(); draw({ animate: order(was).join() !== order(plan).join() }); listHead(); }

// ---------- the worker ----------
let worker = null, runHere = null, tick = 0; const waiting = new Map();
const take = (r) => { const w = waiting.get(r.job); if (w?.id === r.id) w.f(r.out, r.done); };
function send(q, f) { const id = ++tick; waiting.set(q.job, { id, f }); q = { ...q, id_: id }; worker ? worker.postMessage(q) : runHere?.(q, take); }
async function startWorker() {
  const all = { data: { paths: data.paths, far: data.far, closures: data.closures, months: data.months }, tt, walks, places: pl.places };
  try { worker = new Worker(`${A}worker.js`, { type: "module" }); worker.onmessage = (e) => take(e.data); worker.onerror = () => { worker = null; import("./worker.js").then((m) => { runHere = m.jobs(all); impactKey = ""; marks(); }); }; worker.postMessage({ job: "start", ...all }); }
  catch { runHere = (await import("./worker.js")).jobs(all); }
}
let impacts = {}, impactKey = "";
/** What every date does to this day, nearest dates first. */
function marks() {
  const a = ask({ date: DATES[0] }), k = JSON.stringify([S.ids, S.home, S.start, S.stay, S.fixed, S.gentle, S.slow, S.ramp, around()[0]]); if (k === impactKey || (!worker && !runHere)) return; impactKey = k; impacts = {}; if (!S.ids.length) { strip(); return; }
  const c = Math.max(0, around().indexOf(S.date)), near = around().map((d, i) => [Math.abs(i - c), d]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  send({ job: "impact", ask: { ...a, start: S.start }, dates: near, starts: { [TODAY]: startOn(TODAY) } }, (out, done) => { for (const x of out) impacts[x.date] = x; strip(); if (done || !tryDate) mainButton(); });
}
function askFixes() { const mine = note, k = plan.out.find((o) => o.why !== "no-path") ?? plan.out[0]; note.fixes = k ? [{ label: t.fix.swap, act: () => select({ t: "swap", id: k.place.id }) }] : []; send({ job: "repairs", ask: ask({ fixed: false }), dates: DATES.filter((d) => d !== S.date) }, ([r]) => { if (note !== mine) return; if (r.start) note.fixes.unshift({ label: t.fix.early({ t: r.start.start }), act: () => change({ start: r.start.start, fixed: false }, { say: leaving(r.start.start) }) }); if (r.date) note.fixes.unshift({ label: t.fix.day({ d: dt(r.date.date) }), act: () => pickDate(r.date.date) }); sign(); if (!S.sel) view(); }); }

// ---------- the day as a line on the map, and minute by minute ----------
const SEQ = [28, ...Array.from({ length: 27 }, (_, i) => i + 1), 28], num = (slug) => +data.paths[slug].code.slice(2), at = (slug) => slug === "me" ? S.from.at : oedo.stations[sta(slug).code] ?? sta(slug).c;
function between(i, j) {
  const c = [], d = i < j ? 1 : -1; for (let k = i; k !== j; k += d) { const [a, b] = d > 0 ? [k, k + 1] : [k - 1, k], seg = oedo.track[`${SEQ[a]}-${SEQ[b]}`]; for (const p of d > 0 ? seg : [...seg].reverse()) { const q = c.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5e-4) c.push(p); } }
  for (let i = c.length - 2; i > 0; i--) { const [a, b, e] = [c[i - 1], c[i], c[i + 1]], u = [(b[0] - a[0]) * .813, b[1] - a[1]], v = [(e[0] - b[0]) * .813, e[1] - b[1]]; if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < .2) c.splice(i, 1); }  // the pieces meet at station points a little off the track: no hooks
  return c;
}
function track(A, B, min) {
  if (data.far[A]) return data.far[A].track; if (data.far[B]) return [...data.far[B].track].reverse();  // the other line, from station to station
  const a = num(A), b = num(B); if (a !== 28 && b !== 28) return between(a, b); if (a === b) return []; const o = a === 28 ? [between(0, b), between(28, b), b] : [between(a, 0), between(a, 28), a]; return Math.abs(o[2] * 2 - min) <= Math.abs((28 - o[2]) * 2 - min) ? o[0] : o[1]; }
const spot = (p) => walks?.places?.[p.id]?.door ?? p.coords;
/** The parts of a walk that climb or fall more than 5% and more than 8%, cut out of its line by the height profile. */
function steepParts(w) {
  const q = w.profile ?? [], out = []; for (let i = 1; i < q.length; i++) { const [a, h] = q[i - 1], [b, g] = q[i]; if (h == null || g == null || b <= a) continue; const s = Math.abs(g - h) / (b - a) * 100, v = s > 8 ? 8 : s > 5 ? 5 : 0; if (v) { const p = out.at(-1); p?.v === v && p.b === a ? (p.b = b) : out.push({ v, a, b }); } }
  const L_ = len(w.line), all = L_.at(-1); return out.map((x) => { const f = x.a / w.m, t_ = Math.min(1, x.b / w.m), mid = w.line.filter((_, i) => L_[i] / all > f && L_[i] / all < t_); return { ...x, line: [along(w.line, f), ...mid, along(w.line, t_)] }; });
}
/** The street from a station's exit to a place: a checked line, or a straight one marked as not checked. */
function way(place, slug, e) { const own = place.me && e && walks.between[`me|${slug}|${e}`], w = own ? { ...own, hard: steepParts(own), known: true, min: walks.between[`me|${slug}`].min } : way_(place, slug);  // a start on the street knows the walk to each exit of a station
   return S.slow && w.min ? { ...w, min: w.min * 1.5 } : w; }  // the pace of the planner (SLOWER)
function way_(place, slug) { const r = street(walks, place.id, slug), off = r ? null : walks?.places?.[place.id]?.routes?.[slug]; return r ? { ...toward(r, spot(place)), known: true } : { known: false, sure: off?.sure ?? "none", note: off?.note, exit: off?.exit ?? null, m: null, min: place.stations.find((s) => s.id === slug)?.walkMin ?? null, line: [at(slug), spot(place)] }; }
/** A walk is stored in one direction: turned round when it has to end at `to`, so climbs, drops and the profile are the ones you meet. */
function toward(r, to) { const w = r.line && near(r.line[0], to) < near(r.line.at(-1), to) ? { ...r, line: [...r.line].reverse(), up: r.down, down: r.up, profile: (r.profile ?? []).map(([d, h]) => [r.m - d, h]).reverse() } : r; return { ...w, hard: steepParts(w) }; }
/** How you get to a stop: on foot from the last place, or from a station. */
function approach(p) { const i = plan.stops.findIndex((x) => x.place === p), q = plan.stops[i], slug = stationFor(p, q); if (q?.leg?.mode === "walk" && i > 0 && q.leg.route?.line) { const w = { ...q.leg.route, ...toward(q.leg.route, spot(p)), known: true }; return { slug, w, from: plan.stops[i - 1].place }; } return { slug, w: way(p, slug) }; }
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function pieces(p) {
  const out = [], put = (x) => out.push(x), HOME = { slug: p.home };
  const walkTo = (a, b, w, to, name) => { const line = near(w.line[0], out.at(-1)?.end ?? at(p.home)) <= near(w.line.at(-1), out.at(-1)?.end ?? at(p.home)) ? w.line : [...w.line].reverse(); put({ k: "walk", a, b, path: line, sure: w.sure, hard: w.hard, to, mine: from.place?.me, name, end: line.at(-1) }); };
  const ride = (l) => {
    put({ k: "in", a: l.leave, b: l.dep, slug: l.from, at: at(l.from), end: at(l.from) }); const leg = (a, b, x, y) => put({ k: "ride", a, b, from: x, to: y, path: track(x, y, b - a), end: at(y) });
    if (l.change) { leg(l.dep, l.change.arr, l.from, l.change.at); put({ k: "wait", a: l.change.arr, b: l.change.dep, at: at(l.change.at), slug: l.change.at, end: at(l.change.at) }); leg(l.change.dep, l.arr, l.change.at, l.to); } else leg(l.dep, l.arr, l.from, l.to);
    put({ k: "out", a: l.arr, b: l.end, slug: l.to, at: at(l.to), end: at(l.to) });
  };
  let from = p.home === "me" ? { place: ME(), free: p.left, back: p.left + Math.ceil(p.first ? way(ME(), p.first).min ?? 0 : 0), depart: p.first && { id: p.first } } : HOME;
  const travel = (l, to, arrive) => {  // from: the last place or the hotel; to: the next one
    if (l?.mode === "walk") { walkTo(l.leave, l.end, { line: l.route.line, sure: l.sure, hard: toward(l.route, l.route.line.at(-1)).hard }, to?.place, to ? nm(to.place) : sn(p.home)); return l.end; }
    if (l) { if (from.place) { const w = way(from.place, l.from, l.in.entrance), m = Math.max(1, from.back - from.free); if (l.leave - m - from.free > 12) put({ k: "free", a: from.free, b: l.leave - m, at: spot(from.place), end: spot(from.place), slug: l.from }); walkTo(l.leave - m, l.leave, w, null, sn(l.from)); } ride(l); if (to) walkTo(l.end, l.end + to.walk, way(to.place, l.to), to.place, nm(to.place)); return l.end + (to?.walk ?? 0); }
    if (from.place && from.depart) walkTo(from.free, from.back, way(from.place, from.depart.id), null, sn(from.depart.id)); if (to) walkTo(arrive - Math.max(1, Math.min(to.walk, 40)), arrive, way(to.place, to.station.id), to.place, nm(to.place)); return arrive;
  };
  p.stops.forEach((s, i) => {
    const eat = p.lunch?.when === "before" && p.lunch.place === s.place.id, arrive = eat ? p.lunch.at : s.a; travel(s.leg, s, Math.min(arrive, s.a)); if (eat) put({ k: "lunch", a: p.lunch.at, b: p.lunch.at + p.lunch.min, at: spot(s.place), end: spot(s.place), place: s.place });
    put({ k: "stay", a: s.a, b: s.b, at: spot(s.place), end: spot(s.place), place: s.place, i }); let free = s.b; if (p.lunch?.when === "after" && p.lunch.place === s.place.id) { put({ k: "lunch", a: p.lunch.at, b: p.lunch.at + p.lunch.min, at: spot(s.place), end: spot(s.place), place: s.place }); free = p.lunch.at + p.lunch.min; } from = { ...s, place: s.place, free, back: s.back, depart: s.depart };
  });
  if (p.stops.length) travel(p.back, null, p.end); if (p.home === "me" && p.stops.length && p.back?.mode !== "walk") { const slug = p.back?.to ?? p.stops.at(-1).depart?.id; if (slug) walkTo(p.back?.end ?? p.stops.at(-1).back, p.end, way(ME(), slug, p.back?.out?.entrance), ME(), t.me.here); } const l = out.filter((x) => x.b >= x.a).sort((a, b) => a.a - b.a || a.b - b.b);
  l.forEach((x, i) => { const o = x.k === "in" ? l[i - 1]?.end : x.k === "out" ? l[i + 1]?.path?.[0] : null; if (o && near(o, x.at) > 1e-5) x.path = x.k === "in" ? [o, x.at] : [x.at, o]; });  // from the door to the platform and back up: no jumps
  return l;
}
/** Which points of the rail line lie on another line than the Oedo Line: [first, last]. */
const otherLine = (ps) => { const o = []; let n = 0; for (const x of ps) if (x.k === "ride") { if (data.far[x.from] || data.far[x.to]) o.push([n, n + x.path.length - 1]); n += x.path.length; } return o; };
const rail = (ps) => ps.filter((x) => x.k === "ride").flatMap((x) => x.path);
/** Only the parts of the old line that the new one no longer uses: those stay as the ghost. */
function leftover(was, now) { const has = new Set(now.map(String)), runs = []; let run = null, prev = null; for (const p of was) { if (has.has(String(p))) { if (run) { run.push(p); runs.push(run); run = null; } prev = p; } else (run ??= prev ? [prev] : []).push(p); } if (run) runs.push(run); return runs.filter((r) => r.length > 2); }
const len = (c) => { let n = 0; const o = [0]; for (let i = 1; i < c.length; i++) { n += Math.hypot((c[i][0] - c[i - 1][0]) * .813, c[i][1] - c[i - 1][1]); o.push(n); } return o; };
function along(c, k) { const l = len(c), q = l.at(-1) * k; let i = 1; while (i < c.length - 1 && l[i] < q) i++; const f = (q - l[i - 1]) / (l[i] - l[i - 1] || 1); return c.length > 1 ? [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f] : c[0]; }
/** Where you are at a minute, what you are doing, and how much of the line is behind you. */
function moment(ps, m, x = ps.find((q) => m < q.b) ?? ps.at(-1), k = Math.min(1, Math.max(0, (m - x.a) / (x.b - x.a || 1)))) {
  const rides = ps.filter((q) => q.k === "ride"), total = rides.map((q) => len(q.path).at(-1)), sum = total.reduce((a, b) => a + b, 0) || 1;
  const done = rides.reduce((s, q, i) => s + (q === x ? total[i] * k : m >= q.b ? total[i] : 0), 0), c = t.clock_say, w = clock(m);
  const text = m < ps[0].a ? S.from ? `${w}, ${t.me.here}` : c.place({ t: w, p: sn(plan.home) }) : m >= ps.at(-1).b ? S.from ? t.me.back({ t: w }) : c.back({ t: w, s: sn(plan.home) }) : { ride: () => c.train({ t: w, s: sn(x.to) }), in: () => c.inside({ t: w, s: sn(x.slug) }), out: () => c.inside({ t: w, s: sn(x.slug) }), wait: () => c.inside({ t: w, s: sn(x.slug) }), walk: () => (x.name === t.me.here ? `${w}, ${t.me.street}` : c.street({ t: w, p: x.name })), stay: () => c.place({ t: w, p: nm(x.place) }), lunch: () => t.lunch({ t: w }), free: () => c.wait({ t: w, s: sn(x.slug) }) }[x.k]();
  return { at: x.path ? along(x.path, k) : x.at, text, share: done / sum, k: x.k };
}
/** Stops that really changed place: everything outside the longest run that kept its order. */
function movers(a, b) { const s = b.map((x) => a.indexOf(x)), run = []; s.forEach((v, i) => { let top = []; for (let j = 0; j < i; j++) if (s[j] < v && s[j] >= 0 && run[j].length > top.length) top = run[j]; run[i] = [...top, i]; }); const same = (r) => r.filter((k) => s[k] === k).length, top = [...run].sort((x, y) => y.length - x.length || same(y) - same(x))[0] ?? []; return b.filter((x, i) => s[i] >= 0 && !top.includes(i)); }
/** For the pins and the list: the old time of a stop the last edit moved, or null. */
function wasAt(id) { if (!base || !plan.stops.length) return null; const o = base.stops.find((s) => s.place.id === id), n = plan.stops.find((s) => s.place.id === id); if (!o || !n || Math.abs(o.a - n.a) < 5) return null; return movers(order(base), order(plan)).includes(id) ? clock(o.a) : null; }

// ---------- drawing ----------
const short = matchMedia("(max-height: 900px) and (max-width: 999.9px)");
/** What scrolls under the map: on a phone the whole sheet with its heading, so that a swipe works wherever it starts. */
const sheet_ = () => (getComputedStyle($("#panel")).overflowY === "visible" ? $("#dock") : $("#panel"));
const huge = () => document.body.classList.contains("huge");
function pads() {
  const m = $("#map").getBoundingClientRect(), top = $("#top").getBoundingClientRect(), dock = $("#dock").getBoundingClientRect(), blocks = $$("#full, #tools button, #osm a").filter((b) => (b.matches("#full, #osm a") || wide.matches ? b.getClientRects().length : !b.closest("#go") && b.offsetParent) && getComputedStyle(b).visibility !== "hidden").map((b) => { const r = b.getBoundingClientRect(); return [r.left - m.left, r.top - m.top, r.right - m.left, r.bottom - m.top]; }), h = m.height;
  if (document.body.classList.contains("full")) return { top: 70, bottom: 76, left: 34, right: 34, free: { left: 8, right: 8, top: 12, bottom: 12 }, blocks };
  if (document.body.classList.contains("side")) return { top: 60, bottom: 70, left: 40, right: 60, free: { left: 6, right: 6, top: 6, bottom: 6 }, blocks };
  if (huge()) return { top: 40, bottom: 30, left: 30, right: 30, free: { left: 4, right: 4, top: 4, bottom: 4 }, blocks: [] };
  const head = [...$("#top").children].filter((e) => e.getClientRects().length).reduce((b, e) => Math.max(b, e.getBoundingClientRect().bottom), top.top) - m.top;
  if (wide.matches) { const head = $("#top .bar").getBoundingClientRect().bottom - m.top, floor = m.bottom - ($("#when").getClientRects().length ? $("#when").getBoundingClientRect().top : m.bottom), L_ = dock.right - m.left; return { top: head + 40, bottom: floor + 40, left: L_ + 60, right: 170, free: { left: L_ + 14, right: 8, top: head + 8, bottom: floor + 12 }, blocks }; }
  const floor = h - (dock.top - m.top), row = S.ids.length && $("#add").offsetParent ? 66 : 34;  // the full-screen button is in the top corner, "Add a place" in the bottom one: the way stays clear of both and gets all the rest
  return { top: head + (S.ids.length ? 62 : 40), bottom: floor + row, left: 34, right: 34, free: { left: 6, right: 6, top: head + 6, bottom: floor + 6 }, blocks };
}
const panelStation = () => (S.sel?.t === "station" && data.paths[S.sel.slug] ? S.sel.slug : S.sel?.t === "now" && now.slug ? now.slug : null);
function pins() {
  const l = [], bad = trouble(), k = S.sel?.t, mini = !wide.matches && (S.open || k === "add" || k === "menu" || k === "swap"), tile = (slug, at_, shut) => l.push({ key: `s:${slug}`, at: at_, cls: `tile${shut ? " shut can" : ""}${short.matches && slug === S.home && !shut && !S.sel ? " base" : ""}`, html: `${shut ? X : ""}${short.matches && slug === S.home && !shut && !S.sel ? HOUSE : LIFT}${shut && hoursShut(slug) ? `<small>${hoursShut(slug)}</small>` : ""}` });
  const slug = panelStation(); stage.sure(here.dot && here.m ? { at: here.dot, m: here.m } : null); if (here.dot) l.push({ key: "dot", at: here.dot, cls: "me", html: "" });
  if (k === "me") { if (here.at && !(here.dot && near(here.dot, here.at) < 1e-5)) l.push({ key: "m:me", at: here.at, cls: "tile base", html: AIM }); const b = here.best; if (b) l.push({ key: `s:${b.slug}`, at: b.w.line.at(-1), tag: true, cls: "plate exit", html: `<b>${LIFT}</b><span>${esc(sn(b.slug))}<small>${esc(distOf(b.w.m))}</small></span>` }); stage.setPins(l); return; }
  if (slug) {
    const w = dayWay(slug), ex = shapes?.stations[slug]?.exits[w?.e], shut = w && blocked(slug, w).length > 0; if (ex) l.push({ key: `s:${slug}`, at: ex.at, tag: true, cls: `plate exit${shut ? " shut" : ""}`, html: `<b>${shut ? X : LIFT}</b><span>${esc(t.to_exit({ e: w.e }))}${shut ? `<small>${esc(t.until({ a: shutOn(slug)[0]?.from, b: shutOn(slug)[0]?.to }))}</small>` : ""}</span>` });
    for (const s of nearToilets("stations", slug).slice(0, 2)) l.push({ key: `w:${s.id}`, at: s.c, cls: "tile wc", html: WC });
    if (k === "now") { for (const x of now.trains) { const q = now.place?.(x, oedo); if (q) l.push({ key: `t:${x.id}`, at: q.c, cls: `train${q.bearing == null ? " still" : ""}`, turn: q.bearing ?? 0, html: '<svg viewBox="0 0 24 24"><path d="M12 2l8 18H4z"/></svg>' }); } if (now.me && !here.dot) l.push({ key: "me", at: now.me, cls: "me", html: "" }); }
    stage.setPins(l); return;
  }
  const phone = short.matches && !S.sel, tight = phone && !document.body.matches(".full, .side") && $("#dock").getBoundingClientRect().top - $("#top").getBoundingClientRect().bottom < 190;  // room for names, or only for numbers and times
  const used = new Set(S.ids.length && !S.from ? [S.home] : []); for (const s of plan.stops) for (const x of [s.leg?.from, s.leg?.to]) if (x && sta(x)) used.add(x); if (bad) used.add(bad.slug);
  if (k === "stop") { const p = byId.get(S.sel.id), { slug: sl, w, from } = approach(p); if (!from) tile(sl, w.known ? w.line[0] : at(sl), shutOn(sl).length > 0 && bad?.slug === sl); for (const s of nearToilets("places", p.id).slice(0, 2)) l.push({ key: `w:${s.id}`, at: s.c, cls: "tile wc", html: WC }); used.clear(); }
  if (S.from && short.matches && !S.sel) l.push({ key: "m:me", at: S.from.at, cls: "tile base", html: AIM, name: t.me.here });
  const shut_ = !S.sel && known() ? changes.filter((c) => c.closure.from && data.paths[c.station]).map((c) => c.station) : []; for (const x of shut_) used.add(x);
  for (const s of used) tile(s, at(s), bad?.slug === s || shut_.includes(s));
  plan.stops.forEach((s, i) => { const o = wasAt(s.place.id), n = nm(s.place), on = S.sel?.id === s.place.id; l.push({ key: `p:${s.place.id}`, at: spot(s.place), tag: true, mark: i + 1, cls: `plate${mini || phone ? " mini" : ""}${o ? " moved" : ""}${on ? " on" : ""}`, name: t.pin_place({ p: n, i, t: clock(s.a) }), html: mini ? `<b>${i + 1}</b>` : tight && !o ? `<b>${i + 1}</b><span>${clock(s.a)}</span>` : tight ? `<b>${i + 1}</b><span><span class="new">${clock(s.a)}</span></span>` : phone ? `<b>${i + 1}</b><span>${esc(n)}</span>` : `<b>${i + 1}</b><span>${esc(n)}<small>${o ? chip(clock(s.a), o) : clock(s.a)}</small></span>` }); });
  if (S.ids.length && !S.sel && !mini && !short.matches) l.push({ key: S.from ? "m:me" : `s:${S.home}`, at: S.from?.at ?? at(S.home), tag: true, mark: "", cls: "plate home", name: ends(), html: `<b>${S.from ? AIM : HOUSE}</b><span>${wide.matches ? `${esc(ends())}<small>` : ""}${clock(plan.left)}${wide.matches ? "</small>" : ""}</span>` });
  if (!S.ids.length && !S.sel) for (const id of FAMOUS.slice(0, wide.matches ? 9 : 5)) { const p = byId.get(id); l.push({ key: `p:${id}`, at: spot(p), tag: true, cls: "plate mini", name: nm(p), html: `<span>${esc(nm(p))}</span>` }); }
  if (k === "stop" && !plan.stops.some((s) => s.place.id === S.sel.id)) { const p = byId.get(S.sel.id); l.push({ key: `p:${p.id}`, at: spot(p), tag: true, cls: "plate on", name: nm(p), html: `<b>${PLUS}</b><span>${esc(nm(p))}</span>` }); }
  const seen = new Set(); stage.setPins(l.map((p) => { const key = seen.has(p.key) ? `${p.key}#` : p.key; seen.add(key); return { ...p, key }; }));  // a tile and a label of the same station are two elements
}
/** Named on the empty map, the best known first. */
const FAMOUS = ["tokyo-tower", "meiji-jingu", "ameyoko", "shinjuku-gyoen", "teamlab-borderless", "hamarikyu-gardens", "ueno-zoo", "tokyo-city-view", "tmg-observatories"];
/** The new time and, struck out, the old one. */
const chip = (t_, was) => `<span class="new">${esc(t.t_not({ t: t_, was: "@@" })).replace("@@", `<s>${was}</s>`)}</span>`;
const stationFor = (p, stop) => stop?.station?.id ?? p.stations.find((s) => GOALS.includes(s.id))?.id ?? p.stations[0].id;
let framed = "";
function frame(force, jump) {
  const s = S.sel, k = JSON.stringify([s, now.slug, !!shapes, s?.t === "me" && [here.at, here.best?.slug], S.from?.at, order(plan), S.date, S.home, document.documentElement.style.getPropertyValue("--dock"), wide.matches ? $("#when").offsetHeight : [$("#dock").offsetHeight, $("#top").offsetHeight]]); if (k === framed && !force) return; framed = k; const o = { jump }; if (!force && "watch" in document.body.dataset) { if (hands) return; if (shot) { stage.fit(shot, { maxZoom: 17.6 }); return; } } stage.near(false);
  const slug = panelStation(); stage.avoid(null); stage.ghost(!s);
  if (slug) { const w = dayWay(slug), ex = shapes?.stations[slug]?.exits[w?.e]; stage.fit([ex?.at ?? at(slug), at(slug), ...(now.me && s.t === "now" ? [now.me] : [])], { maxZoom: 16.2, ...o }); return; }
  if (s?.t === "me") { const q = here.best?.w.line; if (here.at) stage.fit(q ?? [here.at], { maxZoom: q ? 16.6 : 15.5, ...o }); else stage.fit(HOMES.map(at), { maxZoom: 14.5, ...o }); return; }
  if (s?.t === "stop") { const p = byId.get(s.id), w = approach(p).w; stage.avoid(w.line); stage.fit([...w.line, spot(p)], { maxZoom: 16.2, ...o }); return; }
  if (!S.ids.length) { stage.fit(FAMOUS.map((i) => spot(byId.get(i))), { maxZoom: 14.5, ...o }); return; }
  const all = [...(drawn?.rail ?? []), ...plan.stops.map((x) => spot(x.place)), S.from?.at ?? at(S.home)]; stage.fit(all.length > 1 ? all : between(0, 28), { maxZoom: 14.5, ...o });
}
function draw({ animate = false, jump = false } = {}) {
  sign(); head(); strip(); mainButton(); view(); if (!stage) return;
  const key = JSON.stringify([order(plan), S.date, S.home, S.from?.at, plan.end, base && base.end, S.ids]), fresh = drawn?.key !== key;
  if (fresh) {
    const ps = pieces(plan), r = rail(ps); drawn = { key, ps, rail: r }; { const was = base ?? (changes.length ? open : null); stage.day(r, [], was ? leftover(rail(pieces(was)), r) : null, otherLine(ps)); }
    showDepth(animate);
  }
  const s = S.sel, streets = drawn.ps.filter((x) => x.k === "walk" && (x.to || x.mine)).map((x) => ({ line: x.path, sure: x.sure, hard: x.hard, name: "" }));
  if (s?.t === "stop") { const p = byId.get(s.id), w = approach(p).w; if (!streets.some((x) => String(x.line) === String(w.line))) streets.push({ line: w.line, sure: w.sure, hard: w.hard }); if (!w.known) streets.find((x) => String(x.line) === String(w.line)).name = t.sure.none; } if (s?.t === "me") { streets.length = 0; if (here.best) streets.push({ line: here.best.w.line, sure: here.best.w.sure, hard: here.best.w.hard, name: "" }); } stage.walks(streets);
  const more = s?.t !== "add" ? [] : pl.places.filter((p) => !order(plan).includes(p.id) && p.stations.some((x) => GOALS.includes(x.id)));  // the other places wait until they can be added
  stage.dots(more.map((p) => ({ at: spot(p), name: nm(p), key: `p:${p.id}` })), s?.t === "add"); stage.stops(S.ids.length || s ? [] : Object.entries(oedo.stations).map(([c, at_]) => ({ at: at_, ok: Object.values(data.paths).some((x) => x.code === c) })));
  stage.targets([...more.map((p) => ({ key: `p:${p.id}`, at: spot(p) })), ...Object.keys(data.paths).map((x) => ({ key: `s:${x}`, at: at(x) })), ...(s ? [...nearToilets("places", s.id), ...nearToilets("stations", panelStation())].map((x) => ({ key: `w:${x.id}`, at: x.c })) : [])]);
  hour(); pins(); frame(false, jump); stage.solve(); marks();
}
/** The words over the map: what this is, whether it works, why it looks like this, and what you can do. What we can't promise is said before what works. */
function sign() {
  if (!note) rest(); const n = note, on = !!n && S.sel?.t !== "menu", say = $("#say"), kind = $("#kind"); kind.hidden = !S.ids.length; if (S.ids.length) { $("b", kind).textContent = TODAY === NOW_DAY ? t.kind[S.kind] : `${t.kind[S.kind]}${G.sep}${dt(S.date)}`; $("#redo").textContent = S.kind === "own" ? t.redo : t.clear; } document.body.classList.toggle("fresh", !S.ids.length); document.body.dataset.kind = S.kind;
  say.hidden = !on; $("#top").classList.toggle("told", on || !!S.sel || S.ids.length > 0); if (!on) return; say.className = `${n.bad ? "bad" : n.cause ? "cause" : n.solved ? "solved" : ""} ${n.trip ? "trip" : "edit"}${say.classList.contains("unfold") && say.dataset.was === `${n.text}${S.date}` || (badLink || farDate || S.kind === "example" && n.solved && wide.matches) && say.dataset.was !== `${n.text}${S.date}` ? " unfold" : ""}`; say.dataset.was = `${n.text}${S.date}`;
  const put = (id, text) => { const e = $(id); e.textContent = text ?? ""; e.hidden = !text; return e; }, ok = put("#works", n.bad ? "" : works()), top = $(n.solved ? "#trip" : "#cause"); if (ok.previousElementSibling !== top) top.after(ok);
  put("#trip", n.trip ?? (n.bad || !S.ids.length ? "" : tripNote().trip)); put("#cause", n.text); put("#linkp", n.link); $("#what").hidden = !(n.solved && mainChange() && plan.stops.length); if (n.text && !n.solved) { const l = n.text.match(/.+?(?:[.!?](?= )|[。।]|$)\s*/g) ?? [n.text]; if (l.length > 1 && n.text.length > (kanji(L) || L === "ko" ? 60 : 110)) $("#cause").innerHTML = `${esc(l[0])}<span class="rest">${esc(l.slice(1).join(""))}</span>`; }  // on a phone the first sentence is enough over the map; the rest is under the directions
  $("#cause").dataset.short = n.solved && mainChange() ? t.around({ s: sn(mainChange().station) }) : n.text?.startsWith(t.status.unknown({ mo: month(L, S.date) })) ? t.unknown_short : ""; $("#tip").hidden = !n.trip || !plan.stops.length; $("#undo").hidden = !undo || n.bad; const k = n.bad ? null : steepStop(), box_ = $("#steep"); box_.hidden = !k; if (k) { $("p", box_).textContent = t.steep_sum(k); const b = $("button", box_); b.textContent = t.steep_btn; b.hidden = S.gentle; b.onclick = () => change({ gentle: true }, { say: t.steep_did }); }
  { // on a phone all that is one line over the map; a tap opens the rest
    const l = [n.solved || $("#cause").dataset.short ? $("#cause").dataset.short || n.text : n.text && ($("#cause").firstChild?.textContent ?? n.text), k && t.steep_sum(k)].filter(Boolean), b = $("#notes"); if (n.link) l.splice(n.solved || n.cause ? 1 : 0, 0, n.link); if (!n.solved && !n.cause && !n.link && n.kind !== "edit" && k) l.reverse();  // a closed elevator is always said first
    b.hidden = !l.length || !!n.bad; b.className = n.cause ? "bad" : k && l[0] === t.steep_sum(k) ? "steep" : n.solved ? "ok" : ""; $("span", b).textContent = l[0] ?? ""; $("b", b).textContent = l.length > 1 ? t.more_notes({ n: l.length - 1 }) : ""; unfold_(say.classList.contains("unfold")); $("#redo").dataset.short = t.redo_short;
  }
  const f = [...(note.best ? [{ label: t.act.best, act: goBest }] : []), ...(note.fixes ?? [])], box = $("#fixes"); box.hidden = !f.length; box.replaceChildren(...f.map((x) => Object.assign(document.createElement("button"), { type: "button", textContent: x.label, onclick: x.act })));
}
/** Opened, the line shows no words of its own, so the button says what it does. */
function unfold_(on) { const b = $("#notes"); b.setAttribute("aria-expanded", on); b.setAttribute("aria-label", on ? t.notes_hide : `${[$("span", b).textContent, $("b", b).textContent].filter(Boolean).join(G.sep)}. ${t.notes_show}`); }
/** The first thing to do, with its time: under the map on a phone, before any tap. */
function firstLine() { const l = plan.stops[0].leg; if (S.from) return `${clock(plan.left)}${ja ? " " : ", "}${t.street_to({ p: l?.mode === "walk" || !plan.first ? nm(plan.stops[0].place) : sn(plan.first) })}`; return l && l.mode !== "walk" ? `${clock(l.leave)}${ja ? " " : ", "}${L === "en" ? t.in_h({ s: sn(l.from), e: l.in.entrance }).replace(/^G/, "g") : t.in_h({ s: sn(l.from), e: l.in.entrance })}` : ""; }
function head() {
  $("#first-map").textContent = t.first_map({ n: Object.keys(data.paths).length });
  goalBar(); $("#sum h2").textContent = dt(S.date); $("#sum p").textContent = plan.stops.length ? firstLine() : S.ids.length ? t.noplan_h : t.empty_h; $("#more span").textContent = S.open ? t.map_btn : t.list_btn; $("#menu").setAttribute("aria-expanded", S.sel?.t === "menu"); document.body.dataset.mode = S.sel?.t ?? (S.open ? "list" : "day"); $("#play").disabled = !plan.stops.length;
  const n = plan.stops.length; document.title = pristine || !n ? t.seo.home.title : t.seo.day.title({ d: dt(S.date) });
}
/** The one big button: the nearest date on which a closed elevator changes this day, or the way back. */
let tryDate = null;
function mainButton() {
  const b = $("#main"), here = impacts[S.date]?.state ?? (changes.length ? (plan.out.length ? "lost" : "moved") : "same"), dist = (d) => Math.abs(Date.parse(d) - Date.parse(S.date)), pick = (f) => DATES.filter((d) => d !== S.date && f(impacts[d])).sort((x, y) => dist(x) - dist(y))[0];
  const away = here === "moved" || here === "lost", d = away ? (back && back !== S.date && DATES.includes(back) ? back : pick((i) => i?.state === "same")) : pick((i) => i?.state === "moved" && i.station) ?? pick((i) => i?.state === "lost" && i.station);
  tryDate = d ?? null; $("#go").hidden = S.kind !== "example" && !(S.kind === "own" && d && (!away || back)); const label = d ? (away && !back && d === plus(S.date, -1) ? t.day_before : away ? t.back_day({ d: dt(d) }) : t.try_day({ d: dt(d) })) : t.nav_closures; b.classList.toggle("calm", away || !d); const two_ = S.kind === "example" && d, half = (x, shut) => `<span class="half${x === S.date ? " on" : ""}${shut ? " shut" : ""}" aria-hidden="true"><b>${esc(dt(x))}</b><small>${esc(shut ? t.sw.shut : t.sw.ok)}</small></span>`; b.classList.toggle("two", !!two_);
  const h = two_ ? `<span class="sr">${esc(label)}</span>${[S.date, d].sort().map((x) => half(x, (x === S.date) === away)).join("")}` : `${away && d ? BACK : ""}<span>${esc(label)}</span>${away && d ? "" : GO}`; if (b.innerHTML !== h) b.innerHTML = h;
}
/** Ten weeks around the chosen day; they stay the same while it is well inside them, so the strip does not jump. */
let weeks = [];
function around() { const i = Math.max(0, DATES.indexOf(S.date)), k = weeks.indexOf(DATES[i]); if (k < 0 || (k < 7 && weeks[0] !== DATES[0]) || (k > weeks.length - 8 && weeks.at(-1) !== DATES.at(-1))) weeks = DATES.slice(Math.max(0, i - 21), Math.max(0, i - 21) + 70); return weeks; }
/** The dates in a row; a month whose closures are not published yet is one button. */
function strip() {
  const el = $("#strip"), all = around(), days = all.filter((d, i) => known(d) || d === (S.date.slice(0, 7) === d.slice(0, 7) ? S.date : all.find((x) => x.slice(0, 7) === d.slice(0, 7)))), id = `${L}${days.join()}`; if (el.dataset.id !== id) {
    el.dataset.id = id; el.setAttribute("aria-label", t.strip_h); el.innerHTML = days.map((d, i) => !known(d) ? `<button type="button" class="mon" data-d="${d}"><b>${esc(dates(L, { month: "long" }).format(Date.parse(d)))}</b><em></em></button>` : `<button type="button" data-d="${d}"><i>${esc(d === NOW_DAY ? t.today : dates(L, { weekday: "short" }).format(Date.parse(d)))}</i><b>${+d.slice(8)}</b><em></em></button>`).join("");
    el.onclick = (e) => { const b = e.target.closest("button"); if (b) pickDate(b.dataset.d); };
    el.onkeydown = (e) => { const l = [...el.children], i = l.indexOf(e.target), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1, PageDown: i + 7, PageUp: i - 7 }[e.key]; if (i < 0 || j == null) return; e.preventDefault(); const b = l[Math.max(0, Math.min(l.length - 1, j))]; l.forEach((x) => { x.tabIndex = x === b ? 0 : -1; }); b.focus({ preventScroll: true }); centre(b); };
  }
  const on = days.includes(S.date) ? S.date : days[0];
  for (const b of el.children) { const d = b.dataset.d, i = impacts[d], s = i?.state ?? (known(d) ? "" : "unknown"), sel = d === S.date; b.setAttribute("aria-pressed", sel); if (!el.contains(document.activeElement)) b.tabIndex = d === on ? 0 : -1; b.dataset.s = s; const tag = t.strip_tag[s] ?? "", em = $("em", b), word = tag || (d.endsWith("-01") || d === days[0] ? dates(L, { month: "short" }).format(Date.parse(d)) : ""); if (em.textContent !== word) em.textContent = word; if (b.className === "mon") { b.setAttribute("aria-label", `${month(L, d)}${sel ? `, ${longDay(L, d)}` : ""}. ${t.strip_say.unknown_month}`); continue; } b.setAttribute("aria-label", `${s && t.strip_say[s] ? t.strip_say[s]({ d: longDay(L, d) }) : longDay(L, d)}${tag ? ` ${tag}` : ""}`); }
}
function centre(b = $(`#strip [data-d="${S.date}"]`), smooth = true) { const el = $("#strip"); if (b) el.scrollTo({ left: b.offsetLeft - el.clientWidth / 2 + b.offsetWidth / 2, behavior: smooth && !calm() ? "smooth" : "auto" }); }

// ---------- the clock: the depth line is the hour strip ----------
const closedMap = () => Object.fromEntries(GOALS.map((s) => [s, shutOn(s)]).filter(([, l]) => l.length));
function showDepth() { if (depth) depth.show(plan, { date: S.date, closed: known() ? closedMap() : null }); }
function hour(x, k) {
  const m = S.minute, bad = trouble(), on = m != null && plan.stops.length > 0; $("#top").classList.toggle("live", on); $("#now").hidden = !on; let me = $("#me"); if (!me) { me = Object.assign(document.createElement("div"), { id: "me" }); $("#over").append(me); }
  me.hidden = !on; if (!on) { stage.paint("day"); if (drawn?.live) { drawn.live = false; stage.upTo(1, null); } $$(".tile.can").forEach((e) => e.classList.add("shut")); return; }
  const q = moment(drawn.ps, m, x, k), set = sunset(S.date), shut = bad && m >= bad.a && m < bad.b; drawn.live = true; drawn.me = q.at; stage.upTo(q.share, true); putMe(); $$(".tile.can").forEach((e) => e.classList.toggle("shut", shut));
  stage.paint(m >= set + 25 ? "night" : m >= set - 70 ? "dusk" : "day"); const w = clock(m); const h = q.text.startsWith(w) ? `<b>${w}</b> <span>${esc(q.text.slice(w.length).replace(/^[,、]?\s*/, ""))}</span>` : esc(q.text); if ($("#now")._h !== h) $("#now").innerHTML = $("#now")._h = h;
}
function putMe() { const me = $("#me"); if (!me || me.hidden || !drawn?.me) return; const p = stage.project(drawn.me); me.style.transform = `translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
function scrub(m) { play(false); if (S.sel || S.open) { S.sel = null; S.open = false; S.minute = m; draw(); } S.minute = m; hour(); clearTimeout(settle_); settle_ = setTimeout(() => { hands = false; look(drawn.ps.find((x) => m < x.b && MOVES(x)) ?? drawn.ps.findLast(MOVES)); }, 160); }
/** The strip underground opens when it is asked for, and closes with everything that ends the show. */
function watch(on) { const b = document.body, was = "watch" in b.dataset; if (!on) { play(false); clearTimeout(settle_); S.minute = null; const far = shot || hands; shot = null; hands = false; if (was && far && stage) requestAnimationFrame(() => frame(true)); } if (was === on) return; if (on) b.dataset.watch = ""; else { delete b.dataset.watch; if (stage && drawn) hour(); } }
/** On a wide window the button stands on the map, on a phone beside "See the steps". */
/** The goal of the page, always on the screen: one button that leads through the day step by step. */
function goalBar() {
  const b = $("#start"), on_ = plan.stops.length > 0 && !(S.sel?.t === "me"); b.hidden = !on_; document.body.classList.toggle("goal", on_); if (!on_) return; const h = `<span><b>${esc(t.guide.start)}</b><small>${esc(t.guide.start_note({ n: guideSteps().length }))}</small></span><i>${GO}</i>`; if (b._h !== h) { b._h = h; b.innerHTML = h; } if (!b._on) { b._on = true; needGuide().catch(() => {}); beckon(); }
}
/** It calls for a few seconds, three times at most, and stops for good at the first use. */
let calls = 0; function beckon() { const b = $("#start"); if (b._used || calls > 2) return; calls++; b.classList.remove("call"); void b.offsetWidth; b.classList.add("call"); clearTimeout(beckon.t); beckon.t = setTimeout(beckon, 20e3); }
for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, (x) => { $("#start")?.classList.remove("call"); if (x.target?.closest?.("#start")) $("#start")._used = true; if (calls) { clearTimeout(beckon.t); beckon.t = setTimeout(beckon, 20e3); } }, { passive: true, capture: true });
/** On a wide window the whole left column is one page to scroll: what the date did stands on top of the steps. */
const placeSay = () => { const w = wide.matches && !huge(); if (!huge()) $("#foot").prepend($("#mt")); for (const e of ["#kind", "#say"]) w ? $("#view").before($(e)) : $("#now").before($(e)); document.body.classList.toggle("col", w); };
const placePlay = () => $(wide.matches ? "#here" : "#more").before($("#play"));
/** The day as a film: each part gets the time it needs to be seen, not the time it takes. A walk of 5 minutes and an hour at a temple both last a few seconds. */
const MOVES = (x) => x.k === "walk" || x.k === "ride";
function reel(ps) {
  const l = ps.map((x) => { const m = x.path?.length > 1 ? len(x.path).at(-1) * 111320 : 0; return { x, ms: x.k === "walk" ? Math.min(4500, 2200 + m * 2.5) : x.k === "ride" ? Math.min(6000, 2600 + m * .4) : { stay: 1500, lunch: 1200, free: 800 }[x.k] ?? 900 }; }), all = l.reduce((s, q) => s + q.ms, 0);
  return all > 7e4 ? l.map((q) => ({ ...q, ms: q.ms * 7e4 / all })) : l;
}
/** What the camera shows while the day plays: the walk or the ride of the moment, large enough to see yourself move. Whoever moves the map by hand keeps it. */
let shot = null, hands = false, settle_ = 0;
let part = null;
function look(x) {
  if (!x || hands || (shot && x === part)) return; part = x; const i = drawn.ps.indexOf(x), side = (q, k) => (x.k === "walk" && q?.k === k ? q.path ?? [] : []);  // a walk is shown together with the station it starts or ends at
  shot = [...side(drawn.ps[i - 1], "out"), ...x.path, ...side(drawn.ps[i + 1], "in")]; stage.avoid(shot); stage.near(true); if (stage.comfy(shot)) stage.solve(); else stage.fit(shot, { maxZoom: 17.6, ms: 950, dot: () => drawn.me ?? x.path[0] }); }
const grabbed = () => { if (shot) { shot = null; hands = true; stage.near(false); } };
function play(on) {
  const b = $("#play"); b.setAttribute("aria-pressed", !!on); $("span", b).textContent = on ? t.pause : t.play; if (playing) { playing(); playing = null; } if (!on || !plan.stops.length) return;
  if (S.sel || S.open) { S.sel = null; S.open = false; draw(); } let live = true, i = 0, k = 0, was = null; const l = reel(drawn.ps), end = plan.end; playing = () => { live = false; }; hands = false;
  if (S.minute != null && S.minute < end) { i = Math.max(0, l.findIndex(({ x }) => S.minute < x.b)); const x = l[i].x; k = Math.max(0, (S.minute - x.a) / (x.b - x.a || 1)); }
  S.minute = Math.floor(l[i].x.a + (l[i].x.b - l[i].x.a) * k); hour(l[i].x, k); look(l.slice(i).find(({ x }) => MOVES(x))?.x); let left = calm() ? 200 : 1100;
  const go = (n) => {
    if (!live) return; const step = was == null ? 0 : Math.min(250, n - was); was = n; if (left > 0) { left -= step; requestAnimationFrame(go); return; }  // the camera arrives first, then you set off
    let { x, ms } = l[i]; k += step / ms;
    while (k >= 1) { if (++i === l.length) { play(false); S.minute = end; shot = null; hands = false; hour(); frame(true); announce(moment(drawn.ps, end).text); return; } k = 0; ({ x, ms } = l[i]); if (MOVES(x)) look(x); }
    if (!MOVES(x) && (1 - k) * ms < 950) look(l.slice(i).find((q) => MOVES(q.x))?.x); S.minute = Math.floor(x.a + (x.b - x.a) * k); depth?.at(x.a + (x.b - x.a) * k); hour(x, k); requestAnimationFrame(go);
  }; requestAnimationFrame(go);
}

// ---------- stations ----------
/** The way used at a station: today's own, else the one the data ranks first (street level before a passage, then the quickest). */
function dayWay(slug) {
  const W = ways(slug), l = plan.stops.map((s) => s.leg).concat(plan.back).find((q) => q && q.mode !== "walk" && (q.from === slug || q.to === slug)), pick = S.sel?.e && W[S.sel.e] ? S.sel.e : null, dir = S.sel?.dir ?? (S.sel?.t === "now" ? "in" : null) ?? (l && l.from !== slug ? "out" : "in"), rank = (e) => { const x = Object.values(W[e].in)[0], c = blocked(slug, { way: x }).length; return (c ? 500 : 0) + (startLevel(W[e]) < 0 ? 60 : 0) + x.min; };
  const own = l ? (l.from === slug ? l.in.entrance : l.out.entrance) : null, e = pick ?? (own && W[own] ? own : Object.keys(W).sort((a, b) => rank(a) - rank(b))[0]); if (!e) return null; const p = (own === e && l ? (l.from === slug ? l.platform : l.outPlatform) : null) ?? Object.keys(W[e][dir])[0];
  return { e, p, dir, way: W[e][dir][p] ?? Object.values(W[e][dir])[0], level: startLevel(W[e]) };
}
/** Refs of the elevators on this way that are closed on the date; an unmatched closure counts for all of them. */
function blocked(slug, w, d = S.date) { const used = w.way.steps.filter((s) => s.k === "lift").map((s) => s.ref); return [...new Set(shutOn(slug, d).flatMap((c) => c.refs ?? used))].filter((r) => used.includes(r)); }
const nearToilets = (kind, id) => { if (!toilets || !id) return []; const by = toilets.by ??= new Map(toilets.sites.map((s) => [s.id, s])); return (toilets.near[kind][id] ?? []).map(([k, m]) => ({ ...by.get(k), m })).filter((s) => s.toilets); };
const lazy = {}; const need = (k, f) => (lazy[k] ??= f().then(() => draw()).catch(() => { delete lazy[k]; }));
let food = null; const needLunch = () => need("lunch", async () => { food = await get("lunch"); });
const needShapes = () => need("shapes", async () => { const [x, m] = await Promise.all([get("shapes"), import("./depth.js")]); shapes = m.withFar(x, data.far); }), needToilets = () => need("toilets", async () => { toilets = await get("toilets"); });
let cut = null, cutTries = 0; const needCut = () => need("cut", async () => { cut = await import(`${A}cutaway.js${cutTries++ ? `?again=${cutTries}` : ""}`); });

// ---------- where you are ----------
const AIM = svg('<circle cx="12" cy="12" r="5.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>');
/** dot: where the device says you are, with its doubt in metres; at: the point the walk starts from (the dot, or a tap on the map); best: the closest station we can lead you to. */
const here = { dot: null, m: 0, at: null, tapped: false, busy: false, fail: "", best: null, from: null, n: 0 }; let eyes = null, net = null;
const needStreets = () => (net ??= Promise.all([import("./way.js"), get("streets")]).then(([m, index]) => { const w = m.ways({ index, piece: (n) => fetch(`${A}data/streets/${n}.pbf`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }) }); return { ...w, index }; }).catch((e) => { net = null; throw e; }));
/** The ways from a point to the stations and places around it: { at, near, walks }, or { at, far } when none is in reach. */
async function fromAt(p) {
  const w = await needStreets(); if (!w.has(p)) return { at: p, out: true };
  const got = await w.from(p, [...HOMES.flatMap((s) => (w.index.ends[s] ?? []).map((e) => ({ id: s, ...e }))), ...pl.places.map((q) => ({ id: q.id, at: spot(q) }))]), st_ = HOMES.filter((s) => got.has(s)).sort((a, b) => got.get(a).min - got.get(b).min).slice(0, 3);
  const note = (id, r) => (id === "shinjuku" && r.exit === "A1" ? { ...r, note: "We don't know when the street door of the elevator at exit A1 is open. Ask the station staff before you rely on it." } : open.has(id) ? { ...r, note: open.get(id) } : r), open = new Map(Object.entries(checked.places).flatMap(([k, x]) => { const n = Object.values(x.routes ?? {}).find((y) => /open ground/.test(y.note ?? ""))?.note; return n ? [[k, n]] : []; })), keep = {};
  // the planner picks the exit, so it counts on the longest of a station's walks: nobody leaves too late
  for (const [id, { all, ...r }] of got) if (byId.has(id)) keep[`me|${id}`] = note(id, r); else if (st_.includes(id)) { const open_ = all.filter((x) => !x.below), l = open_.length ? open_ : all; for (const x of all) keep[`me|${id}|${x.exit}`] = note(id, x); keep[`me|${id}`] = { ...note(id, r), min: Math.max(...l.map((x) => x.min)) }; }
  return st_.length ? { at: p, near: st_[0], walks: keep } : { at: p };
}
/** The walk starts here now. */
async function standAt(p, tapped = false) {
  const n = ++here.n; Object.assign(here, { at: p, tapped, busy: true, fail: "", best: null, from: null }); draw(); let f = null; try { f = await fromAt(p); } catch { if (n === here.n) here.fail = t.offline; } if (n !== here.n) return;
  here.busy = false; here.from = f?.walks ? f : null; if (f?.out) { here.fail = tapped ? t.me.out_tap : t.me.out; here.at = null; if (!tapped) here.dot = null; } else if (f?.walks) { const r = f.walks[`me|${f.near}`]; here.best = { slug: f.near, w: { ...r, known: true, hard: steepParts(r) } }; } else if (f) { const o = HOMES.map((s) => ({ s, m: bearing(p, at(s)).m })).sort((a, b) => a.m - b.m)[0]; here.fail = t.me.none({ s: sn(o.s), m: Math.round(o.m / 100) * 100 }); here.near = o.s; }
  if (S.sel?.t !== "me") { pins(); return; } draw(); announce(meWords());
}
const meWords = () => here.fail || (here.best ? `${t.me.near({ s: sn(here.best.slug), e: here.best.w.exit })}${dot}${streetWords(here.best.w)}` : "");
/** Asked for by a tap only. The point is used on this device and sent nowhere. */
function findMe() {
  if (S.sel?.t !== "me") select({ t: "me" }); const no = (e) => { here.busy = false; here.fail = e?.code === 1 ? t.me.denied : t.me.fail; if (S.sel?.t === "me") { draw(); announce(here.fail); } }; if (!navigator.geolocation) return no();
  Object.assign(here, { busy: true, fail: "", tapped: false }); view(); const mine = ++here.n, ok = ({ coords: c }) => { const p = [c.longitude, c.latitude]; here.dot = p; here.m = Math.round(c.accuracy ?? 0); if (here.n === mine) standAt(p); follow(); };
  navigator.geolocation.getCurrentPosition(ok, (e) => (here.n !== mine ? 0 : e.code === 1 ? no(e) : navigator.geolocation.getCurrentPosition(ok, (x) => here.n === mine && no(x), { timeout: 10e3, maximumAge: 3e5 })), { enableHighAccuracy: true, timeout: 12e3, maximumAge: 15e3 });
}
/** The dot moves with you while the page is on the screen; the walk stays until you ask again. */
function follow() {
  if (eyes != null || !here.dot || document.hidden) return;
  eyes = navigator.geolocation.watchPosition(({ coords: c }) => { const p = [c.longitude, c.latitude]; if (!here.dot || bearing(here.dot, p).m < 4) return; here.dot = p; here.m = Math.round(c.accuracy ?? 0); if (stage && !$("#guide").open) { pins(); stage.solve(); } }, () => {}, { enableHighAccuracy: true, maximumAge: 5e3 });
}
document.addEventListener("visibilitychange", () => { if (document.hidden && eyes != null) { navigator.geolocation.clearWatch(eyes); eyes = null; } else if (!document.hidden) follow(); });
function startHere() {
  const f = here.from; if (!f) return; if (!S.ids.length) { const n = tokyo(); S.sel = null; if (history.state?.panel) stepBack(); setTimeout(() => askAgain(1, { home: f.near, at: f.at, ...(DATES.includes(n.date) && here.dot && !here.tapped ? { date: n.date, start: clock(Math.min(1260, Math.ceil((n.minute + 5) / 10) * 10)) } : {}) }), 60); return; }
  S.sel = null; trail = []; goal = null; change({ from: f, home: f.near }, { say: t.me.did }); if (history.state?.panel) stepBack(); sheet_().scrollTop = 0; $("#start")?.focus({ preventScroll: true });
}
function meView() {
  const b = here.best, wait = here.busy ? `<p class="state unknown">${AIM}<strong>${esc(t.me.busy)}</strong></p>` : "", mine = S.from && here.from?.at === S.from.at;
  return `${title(here.at && !here.busy ? t.me.h : t.me.btn)}${wait}${here.fail ? `<p class="warnp"><span>${esc(here.fail)}</span></p>` : ""}${b ? `<p class="far"><strong>${esc(t.me.near({ s: sn(b.slug), e: b.w.exit }))}</strong></p><p class="far">${esc(streetWords(b.w))}</p>${warn(b.w)}${b.w.below ? `<p class="fine">${esc(t.below({ e: b.w.exit }))}</p>` : ""}${mine ? `<p class="state ok">${LIFT}<strong>${esc(t.me.did)}</strong></p>` : btn("data-startme", "", { c: "startb", h: `<span><b>${esc(t.me.start)}</b><small>${esc(t.me.start_note)}</small></span>${GO}` })}${b.w.steepest == null ? `<p>${esc(t.climb_none)}</p>` : profile(b.w)}<p class="fine">${esc(t.sure[b.w.sure])} ${esc(t.walk_avoid)}</p>${mapLink(b.w.line[0], b.w.line.at(-1))}` : ""}
    ${here.fail && here.near && here.at ? btn(`data-home="${here.near}"`, t.st_plan({ s: sn(here.near) }), { c: "wideb" }) : ""}<p class="tapit">${esc(t.me.tap)}</p>${here.dot && here.m > 50 && !here.tapped ? `<p class="fine">${esc(t.me.acc({ m: here.m }))}</p>` : ""}<div class="fix">${here.busy ? "" : btn("data-find-me", here.at ? t.me.again : t.me.btn, { c: "wideb" })}${btn("data-now", t.nav_now, { c: "wideb" })}${S.from ? btn(`data-home="${S.home}"`, t.me.station, { c: "wideb" }) : ""}</div><p class="fine">${esc(t.me.keep)}</p>`;
}

// ---------- "I'm in Tokyo now" ----------
const now = { slug: null, me: null, hint: "", trains: [], live: null, place: null, words: "", busy: false }; let stopLive = null, minuteTimer = 0, tries = 0;
async function openNow() {
  now.slug ??= HOMES.includes(S.home) ? S.home : HOMES[0]; if (stopLive) return; stopLive = () => {}; clearInterval(minuteTimer); minuteTimer = setInterval(() => { if (S.sel?.t === "now") view(); }, 30e3);
  let m; try { m = now.mod ?? await import(`${A}live.js${tries ? `?again=${tries}` : ""}`); } catch { tries++; stopLive = null; now.fail = true; if (S.sel?.t === "now") { announce(t.err_live); view(); } return; }  // a new address, because a browser may remember a failed module
  now.fail = false; if (S.sel?.t !== "now") { stopLive = null; return; } let said = ""; now.place = m.place; now.credit = m.CREDIT[L] ?? m.CREDIT.en; now.mod = m; stopLive = m.watch((v) => { now.live = v; now.trains = v.trains; if (S.sel?.t === "now") { pins(); view(); if (v.state !== said) { said = v.state; announce(v.state === "off" ? t.err_live : m.summary(v, (k) => { const s = st.all.find((x) => x.code === k); return s ? (ja ? s.ja : s.en) : k; }, L)); } } });
}
function closeNow() { stopLive?.(); stopLive = null; clearInterval(minuteTimer); now.trains = []; now.live = null; }
function locate() {
  now.busy = true; view(); const no = () => { now.busy = false; now.hint = t.err_place; announce(now.hint); view(); }; if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(async ({ coords: c }) => { await needShapes(); now.busy = false; now.me = [c.longitude, c.latitude]; here.dot = now.me; here.m = Math.round(c.accuracy ?? 0); const l = HOMES.flatMap((s) => Object.keys(ways(s)).map((e) => ({ s, e, m: Math.round(bearing(now.me, shapes.stations[s].exits[e]?.at ?? at(s)).m / 10) * 10 }))).sort((a, b) => a.m - b.m)[0]; now.slug = l.s; S.sel = { t: "now", e: l.e }; now.hint = t.now_near({ s: sn(l.s), m: l.m, e: l.e }); if (l.m > 15000) now.me = null; announce(now.hint); draw(); }, no, { timeout: 12e3, maximumAge: 60e3 });
}

// ---------- the panel ----------
const btn = (attr, label, o = {}) => `<button type="button" ${attr}${o.c ? ` class="${o.c}"` : ""}${o.l ? ` aria-label="${esc(o.l)}"` : ""}${o.off ? " disabled" : ""}>${o.h ?? esc(label)}</button>`;
const stn = (slug, text = sn(slug)) => btn(`data-s="${slug}"`, "", { c: "stn", h: `${LIFT}<span>${esc(text)}</span>`, l: `${text}${dot}${t.cut_open({ s: sn(slug) })}` });
const title = (h, extra = "") => `<header>${extra}<h2 tabindex="-1">${esc(h)}</h2>${btn("data-close", "", { c: "shutx", l: t.close, h: `<span>${esc(t.close)}</span>${X}` })}</header>`;
/** A small picture beside a place in a list, or a wide one over its page with the name of whoever took it. */
const thumb = (id) => (pl.pictures?.[id] ? `<img class="th" src="${A}img/${id}-400.webp" width="96" height="72" alt="" loading="lazy" decoding="async">` : "");
const photo = (id) => { const x = pl.pictures?.[id]; return x ? `<figure><img src="${A}img/${id}-800.webp" width="800" height="600" alt="${esc(ja ? x.altJa : x.alt)}" style="background:${x.c}"><figcaption>${esc(t.photo)} <a href="${esc(x.page)}" rel="noopener">${esc(x.by)}</a>, <a href="${esc(x.url)}" rel="noopener">${esc(x.lic)}</a>${dot}${esc(t.photo_cut)}</figcaption></figure>` : ""; };
/** The steep part of a walk in one line, and what the city says about the slope at that door, whichever way you come. */
const hill = (w) => (w?.over5 > 0 && w.steepest ? t.hill({ pct: Math.round(w.steepest), m: Math.round(w.over5) }) : "");
const doorNote = (p) => { const d = walks?.places?.[p.id]; return Object.values(d?.routes ?? {}).find((r) => r.sure !== "conflict" && r.over8 > 0 && /steep/.test(r.note ?? ""))?.note; };
const warn = (w, p) => { const n = new Set([w.note, p && w.over8 > 0 && !/steep/.test(w.note ?? "") ? doorNote(p) : null].filter(Boolean).map(noteOf)); return `${hill(w) ? `<strong class="hill">${esc(hill(w))}</strong>` : ""}${[...n].map((x) => `<small class="warn">${esc(x)}</small>`).join("")}`; };
const streetWords = (w) => (w.known ? t.walk({ m: Math.round(w.m), min: Math.ceil(w.min) }) : t.walk_none({ min: w.min ?? 0 }));
const showMe = (key, what) => (key ? btn(`data-guide="${key}"`, t.guide.show, { c: "show", l: `${t.guide.show}${dot}${what}` }) : "");
/** A street part that is long on wheels: over 1.2 km or half an hour. */
const long_ = (w) => w.known && (w.m >= 1200 || Math.ceil(w.min) > 30);
const taxiTo = (to, p) => (p && !p.me && nm(p) === to ? `p:${p.id}` : `s:${[...ALL.values()].find((s) => sn(s.slug) === to || `${s.ja}駅` === to || G.station(s.en) === to)?.slug ?? S.home}`);
const taxiBtn = (w, to, p, attr = "taxi") => (long_(w) ? btn(`data-${attr}="${taxiTo(to, p)}"`, t.taxi_btn, { c: "show" }) : "");
const streetRow = (time, w, to, p, key) => `<li class="leg foot"><time>${time}</time><div><span><b>${esc(streetTo(to))}${dot}</b>${esc(streetWords(w))}</span>${warn(w, p)}${taxiBtn(w, to, p)}${showMe(key, streetTo(to))}</div></li>`;
/** One line on getting in: what is missing, or the first sentence of the official word and the first one about steps or slopes if that is another. */
const accShort = (p) => `${t.acc_short[p.access.status]}: ${ja ? p.access.limitJa : p.access.limit}`;
function accLine(p) { if (p.access.status !== "step-free") return accShort(p); const l = sentences(ja ? p.access.noteJa : orig(p.access, "note")), hard = l.find((x) => /step|stair|slope|steep|gravel|guard|段|坂|勾配|砂利|警備員/.test(x)); return [t.ask.acc[p.access.status] + G.full, l[0], hard !== l[0] && hard].filter(Boolean).map(tr).join(gap); }
/** Every street part of the day in order: to a place, back to a station, or from place to place. */
function streets() {
  const out = []; plan.stops.forEach((s, i) => { const q = plan.stops[i - 1] ?? origin(), l = s.leg; if (l?.mode === "walk") out.push({ ...toward(l.route, spot(s.place)), known: true }); else { if (q) out.push(way(q.place, l ? l.from : (q.depart?.id ?? s.station.id), l?.in?.entrance)); out.push(way(s.place, s.station.id)); } });
  const z = plan.stops.at(-1); if (z) plan.back?.mode === "walk" ? out.push({ ...plan.back.route, known: true }) : out.push(way(z.place, plan.back?.from ?? z.depart?.id ?? S.home), ...(S.from ? [way(ME(), plan.back?.to ?? z.depart?.id ?? S.home, plan.back?.out?.entrance)] : [])); return out;
}
/** The place with the steepest street of the day, when that is over 8%: said beside "it works", never only in the steps. */
function steepStop() {
  let top = null; const see = (p, w) => { if (w?.known && w.steepest > 8 && w.steepest > (top?.w ?? 0)) top = { w: w.steepest, p: nm(p), pct: Math.round(w.steepest) }; };
  plan.stops.forEach((s, i) => { const q = plan.stops[i - 1] ?? origin(), l = s.leg; if (l?.mode === "walk") see(s.place, { ...toward(l.route, spot(s.place)), known: true }); else { if (q) see(q.place, way(q.place, l ? l.from : (q.depart?.id ?? s.station.id), l?.in?.entrance)); see(s.place, way(s.place, s.station.id)); } });
  const z = plan.stops.at(-1); if (z) see(z.place, plan.back?.mode === "walk" ? { ...plan.back.route, known: true } : way(z.place, plan.back?.from ?? S.home)); return top;
}
const lifts = (w) => w.steps.filter((s) => s.k === "lift").length;
const acts = (id, i, n) => { const p = nm(byId.get(id)), a = t.act, s = t.act_say, min = S.stay[id] ?? byId.get(id).visitMin; return `<div class="acts">${btn(`data-m="${id}" data-by="-1"`, a.earlier, { l: s.earlier({ p }), off: !i })}${btn(`data-m="${id}" data-by="1"`, a.later, { l: s.later({ p }), off: i >= n - 1 })}${btn(`data-w="${id}"`, a.swap, { l: s.swap({ p }) })}${btn(`data-y="${id}" data-by="30"`, a.longer, { l: s.longer({ p, min: 30 }) })}${btn(`data-y="${id}" data-by="-30"`, a.shorter, { l: s.shorter({ p, min: 30 }), off: min <= 45 })}${btn(`data-x="${id}"`, a.remove, { l: s.remove({ p }) })}</div>`; };
/** A platform as the signs say it: "A2" is platform 2 of the Asakusa Line at a station of two lines. */
const plat = (p) => String(p).replace(/^A(?=\d)/, "");
/** Two lines on the way: each train on its own row, with the change between them. */
const trainRows = (l) => { const c = l.change, back = l.far === "back", two = c ? [[back ? "A" : "E", l.dep, c.arr, l.platform, c.at], [back ? "E" : "A", c.dep, l.arr, c.to, l.to]] : [["A", l.dep, l.arr, l.platform, l.to]];
  return two.map(([k, a, b, n, s], i) => `${i ? `<span>${esc(t.change_far({ s: sn(c.at), min: c.way.min, line: t.st_line[k] }))}</span>` : ""}<span>${esc(t.train_far({ line: t.st_line[k], a: clock(a), b: clock(b), n: plat(n), s: sn(s) }))}</span>`).join(""); };
function legRow(l, next) {  // no next: the way home
  const n_ = next ? plan.stops.indexOf(next) : plan.stops.length, last = plan.stops[n_ - 1] ?? origin(); next ??= origin();
  if (!l) { const slug = last?.depart?.id ?? next?.station?.id ?? S.home, a = last && way(last.place, slug), b = next && way(next.place, next.station?.id ?? slug), sum = [a, b].filter(Boolean), m = sum.every((w) => w.known) ? Math.round(sum.reduce((n, w) => n + w.m, 0)) : 0, min = sum.reduce((n, w) => n + Math.ceil(w.min ?? 0), 0);
    return `<li class="leg foot"><time>${last ? clock(last.leaveAt) : ""}</time><div><span><b>${esc(t.same_station({ m, min }))}</b></span></div></li>${a ? streetRow("", turn(a), sn(slug), last.place, `${n_}a`) : ""}${b ? streetRow("", b, nm(next.place), next.place, `${n_}z`) : ""}`; }
  if (l.mode === "walk") { const w = { ...(next ? toward(l.route, spot(next.place)) : l.route), known: true }; return `${streetRow(clock(l.leave), w, next ? nm(next.place) : sn(S.home), next?.place ?? last?.place, `${n_}z`).replace("</div></li>", `<small>${esc(t.sure[l.sure] ?? "")}</small></div></li>`)}`; }
  const from = last ? way(last.place, l.from, l.in.entrance) : null;
  const low = (slug, e) => (ways(slug)[e] && startLevel(ways(slug)[e]) < 0 ? `<small class="warn">${esc(t.below({ e }))}</small>` : "");
  return `${from ? streetRow(clock(l.leave - Math.ceil(from.min ?? 0)), turn(from), sn(l.from), last.place, `${n_}a`) : ""}<li class="leg"><time>${clock(l.leave)}</time><div>${stn(l.from, t.in_h({ s: sn(l.from), e: l.in.entrance }))}${low(l.from, l.in.entrance)}${l.far ? trainRows(l) : `<span>${esc(t.train({ a: clock(l.dep), b: clock(l.arr), n: l.platform }))}${l.change ? `. ${esc(t.change({ t: clock(l.change.arr), n: l.change.to }))}` : ""}</span>`}<small>${esc(t.elevators({ n: lifts(l.in.way) + lifts(l.out.way) + (l.change ? lifts(l.change.way) : 0) }))}</small>${stn(l.to, t.exit_h({ s: sn(l.to), e: l.out.entrance }))}${low(l.to, l.out.entrance)}${l.far ? `<small class="warn">${esc(t.far_guess)}</small>` : ""}${showMe(`${n_}i`, t.in_h({ s: sn(l.from), e: l.in.entrance }))}</div></li>${next ? streetRow(clock(l.end), way(next.place, l.to, l.out.entrance), nm(next.place), next.place, `${n_}z`) : ""}`;
}
/** The day as single steps for guide.js, from the same plan and the same words as the list. `key` ties a row of the list to its step: the number of the leg and which part of it. */
function guideSteps() {
  const g = t.guide, f = g.f, stop_ = (s) => G.station(sn(s)), out = []; let n = 0, goal = "";
  const put = (part, h, x) => out.push({ key: `${n}${part}`, h, to: goal, facts: [], sum: "", ...x, lines: (x.lines ?? []).filter((l) => l?.s) });
  const street = (part, w, a, b, to, p, next) => { const d = next && !ja && walks?.places?.[next.id];
    put(part, streetTo(to), { facts: [w.known && [f.far, distOf(w.m)], [f.time, durOf(Math.ceil(w.min ?? 0))], w.known && w.steepest != null && [f.steep, `${Math.round(w.steepest)}%`, w.over8 > 0]].filter(Boolean), sum: streetWords(w), see: { k: "street", ...w, a, b, entrance: d ? t.entrance({ p: d.entrance }) : "" },
      lines: [{ s: hill(w), bad: true }, ...[...new Set([w.note, p && w.over8 > 0 && !/steep/.test(w.note ?? "") ? doorNote(p) : null].filter(Boolean).map(noteOf))].map((s) => ({ s })), { s: w.crossings ? `${t.crossings({ n: w.crossings })}${G.full}` : "" }],
      more: `<p class="fine">${esc(t.sure[w.known ? w.sure : w.sure === "conflict" ? "conflict" : "none"] ?? "")}${w.known ? ` ${esc(t.walk_avoid)}` : ""}</p>${mapLink(w.line[0], w.line.at(-1))}${taxiBtn(w, to, p, "gtaxi")}` }); };
  const low = (slug, e) => ({ s: ways(slug)[e] && startLevel(ways(slug)[e]) < 0 ? t.below({ e }) : "" }), shutSay = (l) => l.map((c) => ({ s: g.shut_day({ w: liftWords(c, L), a: c.from, b: c.to }) })), shut = (slug) => shutSay(shutOn(slug)), shutHub = (slug, far) => shutSay(far ? closedLifts(data, slug, S.date, true).filter((c) => c.route !== false) : shutOn(slug)), wc = (kind, id) => { const x = nearToilets(kind, id)[0]; return x ? `<h3>${esc(g.wc_one)}</h3>${wcOne(x)}` : ""; };
  const train = (part, h, from, platform, to, outP, dep, arr, x = {}) => put(part, h, { facts: [[f.leaves, clock(dep)], [f.platform, plat(platform)], [f.arrives, clock(arr)]], sum: (x.line ? g.train_a : g.train)({ a: clock(dep), b: clock(arr), n: plat(platform), s: sn(to) }), see: { k: "train", from, platform, to, out: outP, toEn: ALL.get(to).en, ...x }, lines: [{ s: S.ramp ? t.ramp_time : x.line ? g.car_a : g.car }], at: dep, slug: from, card: "ramp" });
  const farSee = (slug, l, dir) => { const f = data.far[slug], out = dir === "out", p = plat(out ? l.outPlatform : l.platform), e = f?.exit.name; return f && { k: "change", slug, plain: true, from: out ? p : "", to: out ? "" : p, name: out ? [g.plat({ p }), exitName(L, e)] : [exitName(L, e), g.plat({ p })], floors: { 0: "1F", "-3": "B3F", "-4": "B4F" }, steps: l[dir].way.steps }; };
  const farIn = (slug, l, dir) => (data.far[slug] || (l.far && !l.change) ? [...(data.far[slug] ? [{ s: g[dir === "in" ? "far_in" : "far_out"]({ e: data.far[slug].exit.name, p: plat(l.platform) }) }] : []), { s: g.far_guess }] : []);
  const ins = (slug, e) => { const w = data.paths[slug]?.inside?.ways[e], l = w ? insideLines(w) : []; return [w?.slope[1] > 8 && { s: l[0], bad: true }, { s: w ? l.slice(w.slope[1] > 8 ? 1 : 0).join(gap) : "" }, slug === "shinjuku" && e === "A1" && { s: t.door_note }].filter(Boolean); };
  const leg = (l, last, next) => {
    last ??= origin(); next ??= origin(); goal = onward(next ? nm(next.place) : sn(S.home)); const from_ = last && nm(last.place), to_ = next && nm(next.place);
    if (!l) { const slug = last?.depart?.id ?? next?.station?.id ?? S.home; if (last) street("a", turn(way(last.place, slug)), from_, stop_(slug), stop_(slug), last.place); if (next) street("z", way(next.place, next.station?.id ?? slug), stop_(next.station?.id ?? slug), to_, to_, next.place, next.place); return; }
    if (l.mode === "walk") { street("z", { ...(next ? toward(l.route, spot(next.place)) : l.route), known: true }, from_ ?? stop_(S.home), to_ ?? stop_(S.home), to_ ?? sn(S.home), next?.place ?? last?.place, next?.place); return; }
    if (last) street("a", turn(way(last.place, l.from, l.in.entrance)), from_, stop_(l.from), stop_(l.from), last.place);
    put("i", t.in_h({ s: sn(l.from), e: l.in.entrance }), { facts: [[f.go_in, clock(l.leave)], [f.lifts, lifts(l.in.way)], [f.time, durOf(l.in.way.min)]], sum: g.down({ n: lifts(l.in.way), p: plat(l.platform) }), see: farSee(l.from, l, "in") ?? { k: "station", slug: l.from, exit: l.in.entrance, dir: "in", platform: l.platform, width: cutWidth() }, lines: [low(l.from, l.in.entrance), ...farIn(l.from, l, "in"), ...shut(l.from), ...ins(l.from, l.in.entrance)], at: l.leave, slug: l.from, e: l.in.entrance, card: "elevator" });
    const c = l.change, line1 = l.far === "back" || (l.far && !c) ? { line: "A" } : {}, line2 = l.far === "there" ? { line: "A" } : {}, A10 = st.all.find((s) => s.code === "A-10"); train("t", g.board, l.from, l.platform, c ? c.at : l.to, c ? c.from : l.outPlatform, l.dep, c ? c.arr : l.arr, { same: !!c && !lifts(c.way), ...line1 });
    if (c) { const far = c.way.steps.reduce((m, x) => m + (x.m ?? 0), 0), k = lifts(c.way); put("c", l.far ? g.change_far({ s: sn(c.at), line: t.st_line[l.far === "there" ? "A" : "E"], n: plat(c.to) }) : g.change_h({ n: c.to }), { facts: [[f.from, plat(c.from)], [f.to, plat(c.to)], [f.lifts, k]], sum: l.far ? g.change_far_say({ t: clock(c.arr), s: sn(c.at), line: t.st_line[l.far === "there" ? "A" : "E"], n: plat(c.to), min: c.way.min }) : g.change({ t: clock(c.arr), n: c.to }), see: { k: "change", slug: c.at, from: plat(c.from), to: plat(c.to), ...(l.far ? { floors: { "-1": "B1F" } } : {}), steps: c.way.steps, next: l.far === "there" ? A10 : shapes?.stations[c.at]?.platforms[c.to]?.next }, lines: [{ s: k ? g.change_lift({ n: k, m: far }) : c.from === c.to ? g.change_stay : g.change_flat({ m: far }) }, { s: l.far ? g.far_guess : "" }, ...shutHub(c.at, l.far)], slug: c.at, card: "elevator" }); train("u", g.board2, c.at, c.to, l.to, l.outPlatform, c.dep, l.arr, line2); }
    put("o", t.exit_h({ s: sn(l.to), e: l.out.entrance }), { facts: [[f.lifts, lifts(l.out.way)], [f.time, durOf(l.out.way.min)], [f.outside, clock(l.end)]], sum: g.up({ n: lifts(l.out.way) }), see: farSee(l.to, l, "out") ?? { k: "station", slug: l.to, exit: l.out.entrance, dir: "out", platform: l.outPlatform, width: cutWidth() }, lines: [low(l.to, l.out.entrance), ...farIn(l.to, l, "out"), ...shut(l.to), ...ins(l.to, l.out.entrance)], more: wc("stations", l.to), at: l.arr, slug: l.to, e: l.out.entrance, card: "exit" });
    if (next) street("z", way(next.place, l.to, l.out.entrance), stop_(l.to), to_, to_, next.place, next.place);
  };
  plan.stops.forEach((s, i) => { n = i; leg(s.leg, plan.stops[i - 1], s); const p = s.place, h = hoursOn(p, S.date), eat = plan.lunch?.place === p.id, near_ = eat ? foodAt(p.id, plan.lunch.at).slice(0, 3).map(({ v }) => (ja ? v.ja : v.name)) : [], note_ = ja ? p.access.noteJa : p.access.note; goal = ""; put("p", nm(p), { facts: [[f.until, clock(s.b)], h && [f.open, G.to(...h.split("-"))], p.priceAdultYen != null && [f.fee, p.priceAdultYen ? t.yen({ n: p.priceAdultYen }) : t.free]].filter(Boolean), sum: g.stay({ a: clock(s.a), b: clock(s.b) }), see: { k: "place", figure: photo(p.id) },
    lines: [{ s: ja ? p.whyJa : p.why }, { s: p.access.status === "step-free" ? `${t.ask.acc["step-free"]}${G.full}${gap}${note_ ?? ""}` : `${accShort(p).replace(/[.。]$/, "")}${G.full}${note_ && note_ !== (ja ? p.access.limitJa : p.access.limit) ? `${gap}${note_}` : ""}` }, { s: p.lastEntry ? g.last_in({ t: p.lastEntry }) : "" }, { s: eat ? [t.lunch({ t: "" }).trim(), ...(near_.length ? [t.food.guide({ places: near_ })] : [])].join(dot) : "" }, { s: p.toilet ? `${t.wc_place}${G.full}` : "" }],
    more: `${wc("places", p.id)}<p class="links">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(t.site)}</a>` : ""}${p.access.url ? ` <a href="${esc(p.access.url)}" target="_blank" rel="noopener noreferrer">${esc(t.acc_page)}</a>` : ""}</p>` }); });
  n = plan.stops.length; if (n) leg(plan.back, plan.stops.at(-1), null); if (out.length) out.at(-1).more = `${out.at(-1).more ?? ""}<p class="bye" data-say>${esc(g.end)}</p>`; return out;
}
const unit = (n, u, d) => new Intl.NumberFormat(loc(lang), { style: "unit", unit: u, minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const distOf = (m) => (!["en", "ja", "hi"].includes(lang) ? (m < 1000 ? unit(Math.round(m / 10) * 10, "meter", 0) : unit(m / 1000, "kilometer", 1)) : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`), durOf = (m) => G.min(m), cutWidth = () => Math.min(560, (innerWidth >= 1000 ? 600 : innerWidth) - 32) / (huge() ? 1.3 : 1);
let guideAt = { key: "", i: 0 };
/** Its code is fetched with the list, so that a tap can start the voice at once. */
let guideMod = null; const needGuide = () => (guideMod ??= Promise.all([import("./guide.js"), import("./sights.js")]).catch((e) => { guideMod = null; throw e; }));
/** The elevator is closed: first where you are, because a station further on helps nobody who is already under the ground. */
function stuck(s, where) {
  const g = t.guide, pick = `<h3>${esc(g.shut_h)}</h3><p>${esc(g.where_q)}</p><div class="pick" role="group" aria-label="${esc(g.where_q)}">${["street", "platform"].map((k) => btn(`data-gwhere="${k}" aria-pressed="${k === where}"`, g[`where_${k}`])).join("")}</div>`, tel = (n) => `<a href="tel:+81${n.slice(1).replaceAll("-", "")}">${n}</a>`;
  const card = btn('data-gcard="closed"', g.shut_ask, { c: "big" }), call = `<p>${esc(g.toei_call)}<br>${esc(g.toei_ja)}: ${tel("03-3816-5700")}<br>${esc(g.toei_en)}: ${tel("03-3816-5711")}</p><p class="fine">${esc(g.ours)} ${esc(g.shut_note)}</p>`; if (!where) return `${pick}${card}${call}`;
  const wc = nearToilets("stations", s.slug).slice(0, 2), rest_ = wc.length ? `<h3>${esc(g.wc)}</h3><ul>${wc.map((x) => `<li>${esc(ja ? x.ja ?? x.name : x.en ?? x.name)}${x.m ? `, ${Math.round(x.m)} m` : ""}</li>`).join("")}</ul>` : "";
  if (where === "platform") { const n = tokyo(), l = data.far[s.slug] ? [{ platforms: [], train: null }] : escape(data, tt, s.slug, S.date, n.date === S.date ? n.minute : s.at ?? mins(plan.start)); return `${pick}<p>${esc(g.escape_first)}</p>${card}${l.map(({ platforms, train: x }) => `${l.length > 1 ? `<h3>${esc(g.on_platform({ p: platforms.join(G.or) }))}</h3>` : ""}<p><strong>${esc(x ? g[known(S.date) ? "escape" : "escape_unk"]({ t: clock(x.dep), p: x.platform, s: sn(x.to), a: clock(x.arr) }) : g.escape_none)}</strong></p>`).join("")}${call}`; }
  const o = HOMES.filter((x) => x !== s.slug && !shutOn(x).length).map((x) => ({ s: x, m: Math.round(bearing(at(s.slug), at(x)).m / 50) * 50 })).sort((a, b) => a.m - b.m)[0];
  return `${pick}${card}${o ? `<p>${esc(g.other({ s: sn(o.s), m: o.m }))}</p>${btn(`data-gfrom="${o.s}"`, g.again({ s: sn(o.s) }), { c: "wideb" })}` : ""}${rest_}${call}`;
}
/** Offered once on a device, when the directions open for the first time. */
const offerSave = () => { try { if (localStorage.getItem("offered")) return false; localStorage.setItem("offered", "1"); return true; } catch { return false; } };
async function openGuide(part) {
  needMap(); const [m, v] = await needGuide(), key = `${drawn?.key}`; await Promise.all([needShapes(), needToilets(), needLunch()].map((x) => Promise.resolve(x).catch(() => {}))); if (guideAt.key !== key) guideAt = { key, i: 0 }; const list = guideSteps(); if ("serviceWorker" in navigator && list.length && offerSave()) list[guideAt.i].more = `${list[guideAt.i].more ?? ""}<div class="keepit"><p><strong>${esc(t.guide.keep_h)}</strong> ${esc(t.guide.keep)}</p>${btn("data-gsave", t.offline_save.save, { c: "wideb" })}<p id="g-saved" class="fine"></p></div>`; const k = list.findIndex((x) => x.key === part); if (k >= 0) guideAt.i = k;
  history.pushState({ ...history.state, guide: true }, ""); let quiet = false;
  const g = m.guide($("#guide"), { t, lang: L, steps: list, at: guideAt.i, sight: v.sights({ lang: L, t, shapes: shapes ?? { stations: {} }, all: st.all }), drop: v.drop, icon: { x: X, sound: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/>'), card: svg('<path d="M4 5h16v11H11l-4 4v-4H4z"/>') }, on: {
    left: (i) => { guideAt.i = i; }, card: (s) => openCard(s), closed_: () => { if (history.state?.guide && !quiet) stepBack(); $("[data-guide]")?.focus({ preventScroll: true }); },
    closed: (s) => stuck(s),
    act: (b) => { if (b.dataset.gsave != null) saveOffline(b, $("#g-saved")); else if (b.dataset.gwhere) $("#g-help").innerHTML = stuck(guideSteps()[guideAt.i], b.dataset.gwhere); else if (b.dataset.gtaxi) openCard({ card: "taxi", to: b.dataset.gtaxi }); else if (b.dataset.gcard) openCard({ slug: guideSteps()[guideAt.i]?.slug, card: b.dataset.gcard }); else if (b.dataset.gfrom) { quiet = true; g.close(); const n = tokyo(), today = DATES.includes(n.date); history.back(); setTimeout(() => askAgain(1, { home: b.dataset.gfrom, ...(today ? { date: n.date, start: clock(Math.min(1260, Math.ceil((n.minute + 10) / 10) * 10)) } : {}) }), 120); } },
  } });
}
/** Keeps the page, the planner and the map of this trip on the device. */
async function saveOffline(b, say = $("#saved")) {
  b.disabled = true; say.textContent = t.offline_save.busy;
  try {
    const r = document.documentElement.dataset, seen = performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.origin === location.origin && /^\/(tiles|glyphs|fonts)\/|\/data\/streets/.test(u.pathname)).map((u) => u.pathname);
    const list = [...new Set(["/", "/ja/", home(), "/icon.svg", ...(r.files ?? "").split(" "), ...(r.more ?? "").split(" "), ...plan.stops.flatMap(({ place: p }) => (pl.pictures?.[p.id] ? [`${A}img/${p.id}-800.webp`, `${A}img/${p.id}-400.webp`] : [])), ...seen].filter(Boolean))]; await navigator.serviceWorker.register("/sw.js"); const reg = await navigator.serviceWorker.ready;
    const ok = await new Promise((done, no) => { const c = new MessageChannel(); c.port1.onmessage = (e) => done(e.data === "saved"); setTimeout(no, 60000); reg.active.postMessage({ save: list }, [c.port2]); }); if (!ok) throw new Error("not saved"); say.textContent = t.offline_save.done({ d: dt(st.meta.fetched) });
  } catch { say.textContent = t.offline_save.fail; } b.disabled = false; announce(say.textContent);
}
/** The same walk the other way round: its line, its heights and its steep parts too, because the directions draw and say them in order. */
const turn = (w) => { const r = { ...w, up: w.down, down: w.up, line: w.line && [...w.line].reverse(), profile: w.profile && w.profile.map(([d, h]) => [w.m - d, h]).reverse() }; return w.known ? { ...r, hard: steepParts(r) } : r; };
const fixRow = () => { const f = note?.fixes ?? []; return f.length ? `<h3>${esc(t.fix_h)}</h3><div class="fix">${f.map((x, i) => btn(`data-fix="${i}"`, x.label, { c: "wideb" })).join("")}</div>` : ""; };
/** Places to eat near a place, the closest first. With a time: only those that are open then, for the whole hour. */
const foodAt = (id, at = null) => (food?.venues ?? []).filter((v) => v.for[id] !== undefined).map((v) => ({ v, m: v.for[id], h: hoursOn(v, S.date) })).filter(({ h }) => at === null || (h && mins(h.split("-")[0]) <= at + 15 && (mins(h.split("-")[1]) || 1440) >= at + 60)).sort((a, b) => !a.h - !b.h || !!a.v.call - !!b.v.call || (a.m ?? 0) - (b.m ?? 0));
const foodOne = ({ v, m, h }) => { const w = t.food, j = (a, b) => (ja ? b : a), stop_ = dot, where = [j(v.building, v.buildingJa), v.floor].filter(Boolean).join(ja ? " " : G.sep); return `<li><details><summary><strong>${esc(j(v.name, v.ja))}</strong><small>${esc([j(v.what, v.whatJa), m === null ? w.inside : w.away({ m }), !h && w.shut, v.call && w.call].filter(Boolean).join(stop_))}</small></summary><p>${esc([j(v.note, v.noteJa), j(v.tip, v.tipJa)].filter(Boolean).join(gap))}</p><p>${esc([where, h && t.open({ a: h.split("-")[0], b: h.split("-")[1] })].filter(Boolean).join(stop_))}</p><p class="links"><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(t.site)}</a> <a href="${esc(v.src)}" target="_blank" rel="noopener noreferrer">${esc(w.by[v.by])}</a>${v.at ? ` <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${v.ja} ${v.address}`)}" target="_blank" rel="noopener noreferrer">${esc(w.map)}</a>` : ""}</p></details></li>`; };
const foodNote = () => `<p class="fine">${esc(t.food.note({ d: dt(food.checked) }))}</p>`;
const eatRow = (p) => { const l = foodAt(p.id, plan.lunch.at).slice(0, 3); return `<li class="eat"><time>${clock(plan.lunch.at)}</time><div>${esc(t.lunch({ t: "" }).trim())}${l.length ? `<p class="fine">${esc(t.food.say)}</p><ul class="food">${l.map(foodOne).join("")}</ul>${foodNote()}` : ""}</div></li>`; };
const foodBlock = (id) => { const l = foodAt(id); return l.length ? `<section><h3>${esc(t.food.h)}</h3><p>${esc(t.food.say)}</p><ul class="food">${l.map(foodOne).join("")}</ul>${foodNote()}</section>` : ""; };
function listView() {
  if (!S.ids.length) return `<section><h2>${esc(t.ready_h)}</h2><ul class="rows">${readyRows()}</ul></section>${stationSection()}`;
  const n = plan.stops.length, c = mainChange(), miss = plan.out.length ? `<section class="miss"><h2>${esc(t.out_h)}</h2><ul>${plan.out.map((o) => `<li><strong>${esc(nm(o.place))}${dot}</strong>${esc(outText(o))}<div class="acts">${btn(`data-w="${o.place.id}"`, t.act.swap, { l: t.act_say.swap({ p: nm(o.place) }) })}${btn(`data-x="${o.place.id}"`, t.act.remove, { l: t.act_say.remove({ p: nm(o.place) }) })}</div></li>`).join("")}</ul>${fixRow()}</section>` : "";
  const turned = movers(order(open), order(plan)), col = (h, p) => `<div><h3>${esc(h)}</h3><ol>${p.stops.map((s) => `<li${turned.includes(s.place.id) ? ' class="mv"' : ""}><time>${clock(s.a)}</time> ${esc(nm(s.place))}</li>`).join("")}<li><time>${clock(p.end)}</time> ${esc(ends())}</li></ol></div>`, late = c?.closure.to && c.closure.b > mins(c.closure.to);
  const why = c && n && known() ? `<details class="both"${openWhy ?? wide.matches ? " open" : ""}><summary>${esc(t.both_h)}</summary><div class="cols">${col(t.col_open, open)}${col(t.col_day({ d: dt(S.date) }), plan)}</div>${late ? `<p>${esc(t.margin({ b: c.closure.to, t: clock(c.closure.b) }))}</p>` : ""}<p>${esc(t.planned_only)}</p><p>${esc(t.toei)}</p><p><a href="https://www.kotsu.metro.tokyo.jp/subway/kanren/inspection.html" rel="noopener">${esc(t.proof)}</a></p></details>` : "";
  const steps = n ? `<ol class="list">${plan.stops.map((s, i) => { const o = wasAt(s.place.id), eat = plan.lunch?.place === s.place.id; return `${legRow(s.leg, s)}${eat && plan.lunch.when === "before" ? eatRow(s.place) : ""}<li class="stop${o ? " mv" : ""}"><b class="n">${i + 1}</b><div>${thumb(s.place.id).replace('class="th"', 'class="th wide_"')}${btn(`data-p="${s.place.id}"`, nm(s.place), { c: "name" })}<p><strong>${esc(t.until({ a: clock(s.a), b: clock(s.b) }))}</strong>${o ? ` ${chip(clock(s.a), o)}` : ""}</p><p class="walk">${esc(accLine(s.place))}</p><details class="ch"><summary>${esc(t.redo_short)}<span class="sr">: ${esc(nm(s.place))}</span></summary>${acts(s.place.id, i, n)}</details></div></li>${eat && plan.lunch.when === "after" ? eatRow(s.place) : ""}${s.spare > 15 ? `<li class="eat"><time></time><div>${esc(t.spare({ min: s.spare, p: nm(s.place) }))}</div></li>` : ""}`; }).join("")}${legRow(plan.back)}<li class="end"><time>${clock(plan.end)}</time><div>${esc(backAt())}</div></li></ol>` : `<p class="empty">${esc(S.ids.length ? noPlan() : t.empty)}</p>`;
  if (n) { needGuide().catch(() => {}); (window.requestIdleCallback ?? setTimeout)(() => { needShapes(); needToilets(); needLunch(); }); }  // so that the directions open at once and Ctrl+P has all of them
  const D_ = dayTotal(), noLunch = n && !plan.lunch && D_.leave <= 750 && plan.end >= 840, sums = !n ? "" : `${D_.min > 540 ? `<p class="warnp"><span>${esc(t.long_day({ min: D_.min }))}</span></p>` : ""}${noLunch ? `<p class="warnp"><span>${esc(t.no_lunch)}</span></p>` : ""}<p class="total">${esc(D_.text)}${dot}${esc(steepest())}</p>`;
  const sure = n && note?.kind === "trip" && !note.solved && !note.cause ? [] : doubts();  // otherwise the words over the map already say it
  return `${miss}<section><h2 tabindex="-1" class="${wide.matches ? "" : "first"}">${esc(t.list_h)}</h2>${sums}${[S.slow && t.extra_time, S.ramp && t.ramp_time].filter(Boolean).map((x) => `<p class="fine">${esc(x)}</p>`).join("")}${sure.map((x) => `<p class="fine">${esc(x)}</p>`).join("")}${steps}${why}
    ${btn("data-add", t.act.add, { c: "big", h: `${PLUS}<span>${esc(t.act.add)}</span>` })}${S.fixed ? `<p class="fine">${esc(t.fixed)}</p>${btn("data-best", t.act.best, { c: "wideb" })}` : ""}</section>
    <details class="set"${openSet ? " open" : ""}><summary>${esc(t.settings)}<small>${esc(startOn(S.date))}, ${esc(ends())}</small></summary><div class="ask"><label>${esc(t.start_station)}<select id="home">${S.from ? `<option value="me" selected>${esc(t.me.here)}</option>` : ""}${HOMES.map((k) => `<option value="${k}"${k === S.home && !S.from ? " selected" : ""}>${esc(sn(k))}</option>`).join("")}</select></label><label>${esc(t.start_at)}<select id="startat">${[...new Set([S.start, ...Array.from({ length: 15 }, (_, i) => clock(480 + i * 30))])].sort().map((x) => `<option${x === S.start ? " selected" : ""}>${x}</option>`).join("")}</select></label><label>${esc(t.strip_other)}<input type="date" id="date" min="${DATES[0]}" max="${pl.to}" value="${S.date}"></label></div></details>
    <section class="keep"><h2>${esc(t.share)}</h2><div class="fix">${btn("data-share", t.share, { c: "wideb" })}${btn("data-copy", t.copy, { c: "wideb" })}${btn("data-print", t.print_btn, { c: "wideb" })}${"serviceWorker" in navigator ? btn("data-save", t.offline_save.save, { c: "wideb" }) : ""}${btn("data-card", t.card_btn, { c: "wideb" })}</div><p class="fine">${esc(t.share_note)}</p><p id="copied" class="fine"></p><p id="saved" class="fine"></p></section>
    <section><h2>${esc(t.ready_h)}</h2><ul class="rows">${readyRows()}</ul></section>
    ${stationSection()}
    <details class="desc"><summary>${esc(t.describe_btn)}</summary><h3>${esc(t.describe_h)}</h3>${describeDay().map((x) => `<p>${esc(x)}</p>`).join("")}${legend()}</details>`;
}
const readyRows = () => pl.days.map((d) => `<li><button type="button" data-r="${d.id}"><span>${esc(ja ? d.ja : d.name)}<small>${esc(d.places.map((i) => nm(byId.get(i))).join(G.sep))}${d.changing ? `<br>${esc(t.ready_kids)}` : ""}</small></span><em data-re="${d.id}"></em></button></li>`).join("");
const stationSection = () => `<section><h2>${esc(t.st_h)}</h2><p>${esc(t.st_lead)}</p><div class="fix">${btn("data-find", t.nav_station, { c: "wideb" })}${btn("data-now", t.nav_now, { c: "wideb" })}</div></section>`;
/** The steepest part of the day's streets, and whether all of them have height data. */
const steepest = () => { const l = streets(), k = l.filter((w) => w.known && w.steepest != null), pct = Math.round(Math.max(0, ...k.map((w) => w.steepest))); return !k.length ? t.steepest_none : k.length < l.length ? t.steepest_known({ pct }) : t.steepest({ pct }); };
const dayTotal = () => { const l = streets(), leave = plan.left; return { text: t.total({ m: l.every((w) => w.known) ? l.reduce((a, w) => a + w.m, 0) : 0, min: l.reduce((a, w) => a + Math.ceil(w.min ?? 0), 0) }), leave, min: plan.end - leave }; };
const legend = () => `<h3>${esc(t.legend_h)}</h3><ul class="key"><li><i class="k1">${LIFT}</i>${esc(t.legend.elevator)}</li><li><i class="k2">${X}</i>${esc(t.legend.closed)}</li><li><i class="k5"></i>${esc(plan?.stops.some((s) => s.leg?.far) ? t.legend.line_far : t.legend.line)}</li><li><i class="k6"></i>${esc(t.legend.walk)}</li><li><i class="k7"></i>${esc(t.steep_key)}</li><li><i class="k3"></i>${esc(t.ghost)}</li><li><i class="k4"></i>${esc(t.act.add)}</li><li><i class="k1">${WC}</i>${esc(t.legend.restroom)}</li></ul>`;
const describeDay = () => describeMap(L, { date: S.date, from: sn(S.home), at: at(S.home), start: clock(S.from ? plan.stops[0]?.leg?.leave ?? plan.left : plan.left), end: clock(S.from ? plan.back?.end ?? plan.end : plan.end), stops: plan.stops.map((s) => { const w = way(s.place, s.station.id); return { name: nm(s.place), at: spot(s.place), station: sn(s.station.id), a: clock(s.a), b: clock(s.b), walk: w.known ? { m: Math.round(w.m), min: Math.ceil(w.min) } : undefined }; }), closed: known() ? Object.entries(closedMap()).map(([s, l]) => ({ station: sn(s), a: l[0].from, b: l[0].to })) : null });
let openSet = false, openWhy = null;  // null: open on a wide window, until somebody opens or shuts it

const heights = () => `<p class="fine"><a href="https://maps.gsi.go.jp/development/ichiran.html" rel="noopener">${esc(t.height_src)}</a></p>`;
function profile(w) {
  const q = (w.profile ?? []).filter((p) => p[1] != null); if (q.length < 3) return ""; const m = w.m || q.at(-1)[0], lo = Math.min(...q.map((p) => p[1])), hi = Math.max(lo + 12, ...q.map((p) => p[1])), X_ = (d) => d / m * 300, Y_ = (h) => 52 - (h - lo) / (hi - lo) * 42, f = (p) => `${X_(p[0]).toFixed(1)} ${Y_(p[1]).toFixed(1)}`, runs = []; let r = []; for (const p of w.profile) { if (p[1] == null) { if (r.length > 1) runs.push(r); r = []; } else r.push(p); } if (r.length > 1) runs.push(r);
  const hard = (w.hard ?? []).map((x) => { const l = q.filter((p) => p[0] >= x.a && p[0] <= x.b); return l.length > 1 ? `<path class="h${x.v}" d="M${X_(l[0][0]).toFixed(1)} 60L${l.map(f).join("L")}L${X_(l.at(-1)[0]).toFixed(1)} 60z"/>` : ""; }).join("");
  return `<svg class="prof" viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="${esc(t.walk_profile({ m: Math.round(w.m), up: Math.round(w.up ?? 0) }))}"><defs><pattern id="p5" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0V7" stroke="#0f141e" stroke-width="5"/></pattern><pattern id="p8" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0V4" stroke="#d01f17" stroke-width="5"/></pattern></defs>${runs.map((l) => `<path class="a" d="M${X_(l[0][0]).toFixed(1)} 60L${l.map(f).join("L")}L${X_(l.at(-1)[0]).toFixed(1)} 60z"/>`).join("")}${hard}${runs.map((l) => `<path class="b" d="M${l.map(f).join("L")}"/>`).join("")}</svg>`;
}
const noteOf = (n) => (n ? walkNote(L, n).text : "");
const mapLink = (a, b) => `<p class="links"><a href="https://www.google.com/maps/dir/?api=1&amp;origin=${a[1]},${a[0]}&amp;destination=${b[1]},${b[0]}&amp;travelmode=walking" rel="noopener noreferrer" target="_blank">${esc(t.open_walk)}</a></p>`;
function walkBlock(p, slug, w = way(p, slug)) {
  const a = w.known ? w.line[0] : at(slug), b = spot(p), d = walks?.places?.[p.id], go = mapLink(a, b), note_ = w.note ? `<p class="warnp">${svg('<path d="M12 4 21 20H3zM12 10v4M12 17v.1"/>')}<span>${esc(noteOf(w.note))}</span></p>` : "";
  const door = d ? `${ja ? "" : `${esc(t.entrance({ p: d.entrance }))} `}${d.doorSure === "unsure" ? esc(t.entrance_unsure) : ""}`.trim() : "";
  if (!w.known) return `<p>${esc(t.walk_none({ min: w.min ?? 0 }))}</p>${w.sure === "conflict" ? `<p><strong>${esc(t.sure.conflict)}</strong></p>` : ""}${note_}${door ? `<p class="fine">${door}</p>` : ""}`;
  const flat = w.steepest == null, more = [w.crossings && t.crossings({ n: w.crossings }), w.elevators && t.street_lifts({ n: w.elevators })].filter(Boolean);
  return `<p class="far"><strong>${esc(t.walk({ m: Math.round(w.m), min: Math.ceil(w.min) }))}</strong></p>${flat ? `<p>${esc(t.climb_none)}</p>` : `<p>${esc(t.climb({ up: Math.round(w.up), down: Math.round(w.down) }))}${dot}${esc(w.over5 > 0 ? t.steep({ pct: Math.round(w.steepest), m: Math.round(w.over5) }) : t.flat_ish)}</p>${profile(w)}${heights()}`}${more.length ? `<p>${esc(more.join(G.sep))}</p>` : ""}${note_}<p class="fine">${esc(t.sure[w.sure])} ${esc(t.walk_avoid)}${door ? ` ${door}` : ""}</p>${go}`;
}
const wcHours = (x) => { const i = S.date in HOLIDAYS ? 7 : (new Date(`${S.date}T00:00:00Z`).getUTCDay() + 6) % 7, h = x.hours?.[i]; if (!h) return ""; if (h === "24h") return t.wc_all; if (h === "trains") return t.wc_trains; const m = /^(\d\d:\d\d)-(\d\d:\d\d)$/.exec(h); return m ? t.wc_hours({ a: m[1], b: m[2] }) : ""; };
/** One accessible restroom: its photo from the city's data, where, how far, when and what is in it. */
function wcOne(s) { const x = s.toilets.find((q) => q.for === "all") ?? s.toilets[0], has = [x.bed && t.wc_bed, x.ostomate && t.wc_ostomy, x.nappy && t.wc_baby].filter(Boolean); return `<div class="wc" id="w-${esc(s.id)}">${s.photo ? `<img src="${esc(s.photo)}" alt="${esc(t.photo_of({ p: ja ? s.ja : s.en }))}" loading="lazy" width="112" height="84">` : ""}<div><strong>${esc(ja ? s.ja : s.en)}</strong><span>${esc([x.floor, ja ? x.name : x.spot].filter(Boolean).join(G.sep))}</span><span>${esc(t.wc_near({ m: s.m }))}</span><span>${esc([wcHours(x), ...has, x.checked && t.wc_year({ y: x.checked.slice(0, 4) })].filter(Boolean).join(ja ? "・" : G.sep))}</span>${(ja ? x.noteJa : x.note) ? `<small>${esc(ja ? x.noteJa : x.note)}</small>` : ""}</div></div>`; }
function wcBlock(kind, id) {
  const l = nearToilets(kind, id).slice(0, 2); if (!toilets) return ""; if (!l.length) return `<section><h3>${esc(t.wc_h)}</h3><p>${esc(t.wc_none)}</p></section>`;
  return `<section class="wcs"><h3>${esc(t.wc_h)}</h3>${l.map(wcOne).join("")}<p class="fine">${esc(t.wc_busy)} ${esc(toilets.meta.credit[L] ?? toilets.meta.credit.en)}</p></section>`;
}
function stopView(id) {
  const p = byId.get(id), i = order(plan).indexOf(id), q = plan.stops[i], slug = stationFor(p, q), h = hoursOn(p, S.date), a = p.access, foot = approach(p), w = foot.w, e = w.exit ?? q?.leg?.out?.entrance, o = q && wasAt(id);
  return `${title(ja ? p.ja : p.name, q ? `<b class="n">${i + 1}</b>` : "")}${q ? `<p class="when2"><strong>${esc(t.until({ a: clock(q.a), b: clock(q.b) }))}</strong>${o ? ` ${chip(clock(q.a), o)}` : ""}</p>${acts(id, i, plan.stops.length)}` : `<p>${esc(ja ? p.whyJa : p.why)}</p>${btn(`data-a="${id}"`, "", { c: "big", h: `${PLUS}<span>${esc(t.act.add)}</span>`, l: t.act_say.add({ p: nm(p) }) })}`}
    ${photo(id)}
    <section>${foot.from ? `<h3>${esc(nm(foot.from))} → ${esc(nm(p))}</h3>` : stn(slug, e ? `${sn(slug)}, ${t.street_exit({ e }).replace(/^E/, "e")}` : sn(slug))}${walkBlock(p, slug, foot.w)}</section>
    <section><p class="acc ${a.status}">${svg(a.status === "step-free" ? '<path d="M4 12.500l5.500 5.500L20 6.500"/>' : '<circle cx="12" cy="12" r="9.500"/><path d="M12 7v6M12 16.500v.1"/>')}<span><strong>${esc(a.status === "step-free" ? t.acc[a.status] : accShort(p))}${dot}</strong>${esc((ja ? a.noteJa : a.note) ?? "")}</span></p>${q ? `<p>${esc(ja ? p.whyJa : p.why)}</p>` : ""}
    <p>${esc(!p.hours ? t.no_hours : h ? t.open(({ a: h.split("-")[0], b: h.split("-")[1] })) : shutWords(p)).replace(/[.。]$/, "")}${dot}${p.priceAdultYen == null ? "" : `${esc(p.priceAdultYen ? t.yen({ n: p.priceAdultYen }) : t.free)}${dot}`}${esc((ja ? p.closedNoteJa : p.closedNote) ?? "")}</p><p class="links"><a href="${esc(p.url)}" rel="noopener">${esc(t.site)}</a>${a.url ? ` <a href="${esc(a.url)}" rel="noopener">${esc(t.acc_page)}</a>` : ""}</p>${p.toilet ? `<p>${esc(t.wc_place)}</p>` : ""}</section>${foodBlock(id)}${wcBlock("places", id)}`;
}
const closuresAt = (slug) => data.closures.filter((c) => ALL.get(slug).codes.includes(c.code) && (c.date ?? c.month) >= TODAY.slice(0, c.date ? 10 : 7)).sort((a, b) => (a.date ?? a.month).localeCompare(b.date ?? b.month));
/** The drawing from the street to the platform, and the same way in words. */
const cutSay = (l) => { const k = l.findIndex((s) => s.closed); return k < 0 ? t.cut_follow({ n: l.length }) : t.cut_breaks({ n: k + 1 }); };
function inside(slug) {
  const w = dayWay(slug), g = shapes?.stations[slug]; if (!w || !g) return ""; if (!cut) return `<div class="cutbox wait"></div>`; const refs = blocked(slug, w), c = shutOn(slug)[0], o = { way: { exit: w.e, dir: w.dir, platform: w.p }, closedRefs: refs, lang: L, width: Math.min(560, (wide.matches ? 460 : innerWidth) - 32) / (huge() ? 1.3 : 1), hours: c ? G.to(c.from, c.to) : "", id: "cut" }, d = cut.describe(g, o), es = Object.keys(ways(slug));
  return `${es.length > 1 ? `<div class="pick" role="group" aria-label="${esc(t.st_pick_exit)}">${es.map((e) => `<button type="button" data-e="${esc(e)}" aria-pressed="${e === w.e}">${esc(t.street_exit({ e }))}</button>`).join("")}</div>` : ""}<h3>${esc(t.cut_text)}</h3><div class="pick" role="group" aria-label="${esc(t.cut_text)}">${["in", "out"].map((x) => `<button type="button" data-dir="${x}" aria-pressed="${x === w.dir}">${esc(x === "in" ? t.way_in : t.way_out)}</button>`).join("")}</div><p>${esc(cutSay(d.steps))}</p><div class="cutbox">${cut.cutaway(g, o)}</div>
    <ol class="path">${d.steps.map((s, i) => `<li class="${s.closed ? "off" : s.lost ? "gone" : ""}"><b class="no">${i + 1}</b><span><strong>${esc(s.h)}</strong>${s.s ? `<small>${esc(s.s)}</small>` : ""}</span>${s.closed ? X : s.k === "lift" ? LIFT : ""}</li>`).join("")}</ol>${d.notes.map((x) => `<p class="fine">${esc(x)}</p>`).join("")}${insideNote(slug, w.e)}`;
}
/** Stations another railway runs: not in Toei's list, so we never call them clear. Shinjuku has one such part, on the Shinjuku Line. */
const OTHER = (g) => st.all.filter((x) => x.other && g.codes.includes(x.code)), farName = (x) => (x.code === "S-01" ? G.on(ja ? "新宿" : x.en, t.st_line.S) : ja ? x.ja : x.en);
/** Elevators on Toei's list for a station we have no steps for: each with its closure on the day. */
function toeiLifts(g, shutHere) {
  const l = st.all.filter((x) => g.codes.includes(x.code)).flatMap((x) => (x.lifts ?? []).map((y) => ({ ...y, code: x.code }))); if (!l.length) return "";
  return `<section><h3>${esc(t.st_lifts_h)}</h3><ol class="tlifts">${l.map((x) => { const c = shutHere.find((c) => c.code === x.code && c.key === `${x.code}|${x.f.replaceAll("-", "～")}|${x.ja}`), en = x.en && x.en[0].toLocaleUpperCase(loc(L)) + x.en.slice(1); return `<li class="${c ? "off" : ""}">${c ? X : LIFT}<span><strong${!ja && !en ? ' lang="ja"' : ""}>${esc(ja ? x.ja : en ?? x.ja)}</strong><small>${esc(floors(x.f))}${g.codes.length > 1 ? `${G.sep}${esc(x.code)}` : ""}${c ? `. ${esc(t.st_lift_shut({ a: c.from, b: c.to }))}` : ""}</small></span></li>`; }).join("")}</ol><p class="fine">${esc(t.st_lifts_note)} ${esc(t.st_translated)}</p></section>`;
}
const floors = (f) => t.st_floors({ from: f.split(/[-～]/)[0], to: f.split(/[-～]/).at(-1) });
/** The exits with a street elevator on Toei's list, in the page's language. */
/** The exits with a street elevator on Toei's list, by the name on the sign. */
const toeiCodes = (g) => [...new Set(st.all.filter((x) => g.codes.includes(x.code)).flatMap((x) => x.lifts ?? []).map((y) => y.ja.split("～").find((z) => z.includes("地上出入口"))?.replace(/地上出入口.*/, "")).filter(Boolean))];
const toeiExits = (g) => L !== "en" && !ja ? toeiCodes(g).map((e) => exitName(L, e)) : [...new Set(st.all.filter((x) => g.codes.includes(x.code)).flatMap((x) => x.lifts ?? []).filter((y) => y.ja.includes("地上出入口")).map((y) => (ja ? y.ja.split("～").find((z) => z.includes("地上出入口")).replace(/地上出入口.*/, "出口").replace("口出口", "口") : (orig(y, "en") ?? "").split(" to ").find((z) => /exit/.test(z))?.replace("street ", "").replace(/^([A-Z][a-z].*) (street )?exit$/, "the $1 exit"))).filter(Boolean))];
function insideNote(slug, e) {
  const x = data.paths[slug]?.inside, w = x?.ways[e], door = slug === "shinjuku" && e === "A1" ? `<p class="fine">${esc(t.door_note)}</p>` : ""; if (!w) return `<p class="fine">${esc(t.slope_unknown)}</p>${door}`;
  return `<div class="ins"><p${w.slope[1] > 8 ? ' class="hill"' : ""}>${esc(insideLines(w)[0])}</p><p>${esc(insideLines(w).slice(1).join(gap))}</p></div>${door}<p class="fine">${esc(t.inside_src)} <a href="${esc(x.url)}" rel="noopener">${esc(t.inside_link)}</a></p>`;
}
const insideLines = (w) => [t.inside_slope({ lo: w.slope[0], hi: w.slope[1] }), t.inside_width({ lo: w.width[0], hi: w.width[1] }), w.step === 0 && t.inside_step, w.end && t.inside_end].filter(Boolean);
function stationView(slug) {
  const g = ALL.get(slug), P = data.paths[slug], w = P && Object.keys(P.ways).length ? dayWay(slug) : null, shutHere = data.closures.filter((c) => g.codes.includes(c.code) && c.date === S.date), refs = w ? blocked(slug, w) : [], all = closuresAt(slug), mo = month(L, S.date), next = all.find((c) => c.date > S.date);
  const state = !known() ? (w ? "not-published" : "unknown") : shutHere.length ? "closed" : w ? "ok" : P ? "no-path" : "clear", o = { s: g[F(L)], d: dt(S.date), a: shutHere[0]?.from, b: shutHere[0]?.to }, icon = shutHere.length ? X : LIFT;
  const line = state === "closed" ? t.st_closed(o) : state === "ok" || state === "clear" ? t.st_clear(o) : state === "no-path" ? t.state["no-path"] : t.st_unknown({ mo }), other = w && refs.length ? HOMES.includes(slug) && Object.keys(P.ways).find((e) => !blocked(slug, { way: Object.values(P.ways[e].in)[0] }).length) : null, un = shutOn(slug).some((c) => !c.refs);
  const far = OTHER(g), only = far.length === g.codes.length, other_ = far.map((x) => `<p class="state unknown">${LIFT}<strong>${esc(t.st_uncovered({ s: farName(x) }))}</strong></p>`).join("");
  const by = new Map(); for (const c of all) { const k = c.date ?? c.month; (by.get(k) ?? by.set(k, []).get(k)).push(c); }
  return `${title(t.st_name({ s: o.s }), `<span class="codes_">${g.codes.map((c) => `<b class="code ${c[0]}">${esc(c)}</b>`).join("")}</span>`)}${only ? other_ : `<p class="state ${shutHere.length ? "off" : state}">${icon}<strong>${esc(line)}</strong></p>`}
    ${refs.length ? `<p>${esc(other ? t.st_open_way({ e: other }) : t.st_blocked({ t: clock(Math.max(...shutOn(slug).map((c) => c.b))) }))}</p>` : ""}${un ? `<p>${esc(t.why.unmatched({ s: o.s }))}</p>` : ""}${w ? `<p>${shutHere.length ? esc(t.st_outside) : ""}${esc(t.st_answer({ e: w.e, n: lifts(w.way), min: w.way.min }))}${Object.keys(P.ways).length === 1 ? ` ${esc(t.st_only({ e: w.e }))}` : ""}${w.level < 0 ? ` ${esc(t.below({ e: w.e }))}` : ""}</p>` : (only ? "" : `<p>${esc(P ? t.state_more["no-path"] : t.st_toei)}${toeiExits(g).length ? ` ${esc(t.st_toei_exit({ xs: toeiExits(g) }))}` : ""}</p>${shutHere.length ? `<p>${esc(t.st_cant_tell)}</p>` : ""}`)}${only ? "" : other_}
    <label class="ask1">${esc(t.st_date)}<input type="date" id="date" min="${TODAY}" max="${pl.to}" value="${S.date}"></label>${inside(slug)}${w || only ? "" : toeiLifts(g, shutHere)}
    <section><h3>${esc(t.st_closures)}</h3>${all.length ? `${next ? `<p>${esc(t.st_next({ d: dt(next.date), a: next.from, b: next.to }))}</p>` : ""}<ul class="rows">${[...by].map(([d, l]) => `<li><button type="button" ${l[0].date ? `data-d="${d}"` : "disabled"} aria-pressed="${d === S.date}"><span>${esc(l[0].date ? dt(d) : month(L, d))}<small>${l.map((c) => esc(`${t.st_floors({ from: c.floors.split(/[-～]/)[0], to: c.floors.split(/[-～]/).at(-1) })}, ${ja ? c.where : c.whereEn ?? c.where}`)).join("<br>")}</small></span><em>${esc(l[0].from ? G.span(l[0].from, l[0].to) : "")}</em></button></li>`).join("")}</ul>` : `<p>${esc(t.st_none_listed)}</p>`}<p class="fine">${esc(t.planned_only)}</p><p><a href="https://www.kotsu.metro.tokyo.jp/subway/kanren/inspection.html" rel="noopener">${esc(t.proof)}</a></p></section>
    ${P ? `<section><h3>${esc(t.st_near)}</h3><ul class="rows">${pl.places.filter((p) => p.stations.some((s) => s.id === slug)).map((p) => `<li><button type="button" data-p="${p.id}"><span>${esc(nm(p))}</span>${order(plan).includes(p.id) ? `<em>${esc(t.added)}</em>` : ""}</button></li>`).join("")}</ul></section>${wcBlock("stations", slug)}` : ""}
    <div class="fix">${w && slug !== S.home ? btn(`data-home="${slug}"`, t.st_plan({ s: o.s }), { c: "wideb" }) : ""}${btn("data-copy", t.st_save, { c: "wideb" })}${btn("data-card", t.card_btn, { c: "wideb" })}${btn("data-find", t.now_other, { c: "wideb" })}</div><p id="copied" class="fine"></p>`;
}
/** Any of the 106 stations, by name in either language or by number. */
function findView() { return `${title(t.st_pick)}<label class="ask1">${esc(t.st_find)}<input type="search" id="find" autocomplete="off" spellcheck="false" value="${esc(S.sel.q ?? "")}"></label><p id="found" class="fine"></p><ul class="rows" id="hits"></ul><p class="fine">${esc(t.net_scope)}</p>`; }
function hits(q = "") {
  const k = q.trim().toLowerCase().replace(/[\s-]+/g, ""), f = (s) => s.toLowerCase().replace(/[\s-]+/g, ""), l = [...ALL.values()].filter((g) => !k || f(g.en).includes(k) || f(g.was).includes(k) || g.ja.includes(q.trim().replace(/駅$/, "")) || g.codes.some((c) => f(c).startsWith(k) || f(c).replace(/^([a-z])0/, "$1").startsWith(k))).sort((a, b) => (k ? f(b.en).startsWith(k) - f(a.en).startsWith(k) : HOMES.includes(b.slug) - HOMES.includes(a.slug)) || a.en.localeCompare(b.en));
  $("#hits").innerHTML = l.map((g) => { const c = data.closures.find((x) => g.codes.includes(x.code) && x.date === S.date); return `<li><button type="button" data-s="${g.slug}"><span>${esc(ja ? g.ja : g.en)}<small>${esc(g.codes.map((x) => `${x} ${t.st_line[x[0]]}`).join(", "))}</small></span><em class="${c ? "bad" : ""}">${c ? esc(G.span(c.from, c.to)) : ""}</em></button></li>`; }).join(""); $("#found").textContent = l.length ? t.say.found({ n: l.length }) : t.st_none; return l.length;
}
function nowView() {
  const n = tokyo(), slug = now.slug ?? S.home, w = dayWay(slug), r = nextTrains(data, tt, slug, n.date, n.minute), c = r.closure, nx = (p) => shapes?.stations[slug]?.platforms[p]?.next?.[F(L)], code = data.paths[slug].code, name = (k) => { const s = st.all.find((x) => x.code === k); return s ? (ja ? s.ja : s.en) : k; };
  const e = r.platforms[0]?.trains[0]?.entrance ?? w.e, best_ = r.platforms.flatMap((p) => p.trains).sort((a, b) => a.leave - b.leave)[0], min = (ways(slug)[e]?.in && Object.values(ways(slug)[e].in)[0].min) ?? w.way.min;
  let h = `${title(t.now_h)}<p class="nowt">${esc(t.now_time({ t: clock(n.minute) }))}</p><div class="ask one"><label>${esc(t.now_where)}<select id="nowst">${HOMES.map((k) => `<option value="${k}"${k === slug ? " selected" : ""}>${esc(sn(k))}</option>`).join("")}</select></label>${btn("data-locate", now.busy ? t.load_now : t.now_locate, { c: "wideb", off: now.busy })}</div><p class="fine">${esc(now.hint || t.now_private)}</p>`;
  if (c) { const o = HOMES.filter((s) => s !== slug && !nextTrains(data, tt, s, n.date, n.minute).closure).map((s) => ({ s, m: Math.round(bearing(now.me ?? at(slug), at(s)).m / 50) * 50 })).sort((a, b) => a.m - b.m)[0]; h += `<p class="state off">${X}<strong>${esc(c.from && r.minute < mins(c.from) ? t.now_closing({ s: sn(slug), a: c.from, t: clock(c.b) }) : t.now_closed({ s: sn(slug), b: c.to ?? clock(c.b), t: clock(c.b) }))}</strong></p>${o && o.m < 3000 ? `<p>${esc(t.now_else(o.m ? { s: sn(o.s), m: o.m } : { s: sn(o.s), m: 0 }))}</p>${btn(`data-nowst="${o.s}"`, sn(o.s), { c: "wideb" })}` : `<p>${esc(t.now_else_none)}</p>`}`; }
  else h += `<p class="state ok">${LIFT}<strong>${esc(t.now_ok({ e, min }))}</strong></p>${ways(slug)[e] && startLevel(ways(slug)[e]) < 0 ? `<p class="fine">${esc(t.below({ e }))}</p>` : ""}`;
  if (DATES[0] === n.date) h += btn("data-rest", t.now_plan, { c: "big" });
  if (c) { const l = pl.places.map((p) => ({ p, w: way(p, slug) })).filter((x) => x.w.known && x.w.min <= 30 && x.w.m <= 1500 && hoursOn(x.p, n.date)).sort((a, b) => a.w.min - b.w.min).slice(0, 6); if (l.length) h += `<section><h3>${esc(t.now_walk)}</h3><ul class="rows">${l.map(({ p, w }) => `<li><button type="button" data-p="${p.id}"><span>${esc(nm(p))}<small>${esc(accLine(p))}</small>${warn(w, p)}</span><em>${esc(streetWords(w))}</em></button></li>`).join("")}</ul></section>`; }
  h += `<section><h3>${esc(t.now_next)}</h3>${best_ ? r.platforms.map((p) => `<ul class="rows trains">${p.trains.map((x) => `<li><strong>${clock(x.dep)}</strong><span>${esc(t.now_train({ t: "", s: nx(p.platform) ?? sn(x.stops.at(-1)?.id ?? slug), n: p.platform }).trim())}</span><em>${esc(t.now_in({ min: x.dep - r.minute }))}</em></li>`).join("")}</ul>`).join("") : `<p>${esc(c ? "" : t.now_none)}</p>`}<p class="fine">${esc(t.timetable)}</p></section>`;
  const v = now.live, m = now.mod; if (!m && now.fail) h += `<section><h3>${esc(t.now_trains)}</h3><p>${esc(t.err_live)}</p></section>`; if (m) { const toward = v?.state === "live" ? m.toward(v.trains, code).slice(0, 3) : []; h += `<section><h3>${esc(t.now_trains)}</h3><p>${esc(!v ? t.load_now : v.state === "off" ? t.err_live : m.summary(v, name, L))}</p>${toward.length ? `<ul class="rows trains">${toward.map((x) => `<li><span>${esc(m.say(x, name, L))}</span></li>`).join("")}</ul>` : ""}${v?.state === "live" ? `<p class="fine">${esc(t.live_note)}</p>` : ""}<p class="fine">${esc(now.credit)}</p></section>`; }
  return `${h}${inside(slug)}${wcBlock("stations", slug)}<div class="fix">${btn("data-card", t.card_btn, { c: "wideb" })}${btn("data-find", t.nav_station, { c: "wideb" })}</div>`;
}
function addView() { const l = pl.places.filter((p) => !S.ids.includes(p.id) && p.stations.some((s) => GOALS.includes(s.id)) && (!S.sel.only || p.access.status === "step-free")); return `${title(t.add_h)}${S.ids.length >= 5 ? `<p>${esc(t.add_full)}</p>` : ""}<label class="only"><input type="checkbox" id="only"${S.sel.only ? " checked" : ""}> <span>${esc(t.add_filter)}</span></label><ul class="rows">${l.map((p) => `<li><button type="button" data-p="${p.id}">${thumb(p.id)}<span>${esc(nm(p))}<small>${esc(ja ? p.whyJa : p.why)}</small><small>${esc(accLine(p))}</small>${warn(way(p, stationFor(p)), p)}</span><em data-end="${p.id}"></em></button></li>`).join("")}</ul>`; }
function swapView(id) { const p = byId.get(id), l = S.sel.list; return `${title(t.swap_h({ p: nm(p) }))}${!l ? `<p>${esc(t.load_day)}</p>` : l.length ? `<ul class="rows">${l.map((x) => `<li><button type="button" data-to="${x.id}"><span>${esc(nm(byId.get(x.id)))}<small>${esc(ja ? byId.get(x.id).whyJa : byId.get(x.id).why)}</small></span><em>${esc(t.home_at({ t: clock(x.end) }))}</em></button></li>`).join("")}</ul>` : `<p>${esc(t.swap_none)}</p>`}${btn("data-close", t.swap_keep({ p: nm(p) }), { c: "wideb" })}`; }
const menuView = () => `${title(t.menu)}<ul class="rows menu"><li>${btn("data-close", "", { h: `<span>${esc(t.nav_day)}</span>` })}</li><li>${btn("data-now", "", { h: `<span>${esc(t.nav_now)}</span>` })}</li><li>${btn("data-find", "", { h: `<span>${esc(t.nav_station)}</span>` })}</li>${[["closures/", t.nav_closures], ["developers/", t.nav_dev], ["about/", t.nav_about]].map(([h, x]) => `<li><a href="${home()}${h}">${esc(x)}</a></li>`).join("")}</ul>${legend()}`;

let shown = "";
function view() {
  const v = $("#view"), s = S.sel, a = document.activeElement, had = a && v.contains(a) ? { ...a.dataset, id_: a.id } : null, scroll = sheet_().scrollTop;
  const h = !s ? listView() : { stop: () => stopView(s.id), station: () => stationView(s.slug), find: findView, me: meView, now: nowView, add: addView, swap: () => swapView(s.id), menu: menuView }[s.t](), key = JSON.stringify([s?.t, s?.id, s?.slug, S.open]);
  if (h !== v._h) { v._h = h; v.innerHTML = h; if (key === shown) sheet_().scrollTop = scroll; if (s?.t === "find") hits(s.q); if (s?.t === "add") estimate(); if (!s) ready(); } else if (had) return;
  $("#foot").hidden = !!s; shown = key;
  if (had) { const k = had.id_ ? `#${had.id_}` : Object.entries(had).filter(([n]) => n !== "id_").map(([n, x]) => `[data-${n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(x)}"]`).join(""), e = k && $(k, v), ch = e && e.closest(".ch"); if (ch) ch.open = true; (e && !e.disabled ? e : $("h2[tabindex]", v) ?? $("#more"))?.focus({ preventScroll: true }); }
}
/** Ends of the day with each place added: filled in as the worker answers. */
function estimate() {
  const now_ = order(plan), base_ = ask(); if (S.ids.length >= 5) return; const ids = $$("[data-end]").map((e) => e.dataset.end), top = {};
  const asks = ids.flatMap((id) => (S.fixed ? Array.from({ length: now_.length + 1 }, (_, i) => ({ ...base_, key: id, ids: [...now_.slice(0, i), id, ...now_.slice(i)] })) : [{ ...base_, key: id, ids: [...S.ids, id] }]));
  send({ job: "ends", asks }, (out) => { for (const x of out) { const ok = x.order.length >= S.ids.length + 1, o = top[x.key] ??= { end: null, shut: x.shut }; if (ok && (o.end == null || x.end < o.end)) o.end = x.end; const e = $(`[data-end="${x.key}"]`); if (e) { e.textContent = o.shut ? shutWords(byId.get(x.key)) : o.end != null ? t.home_at({ t: clock(o.end) }) : ""; e.classList.toggle("no", o.end == null); } } });
}
function ready() { const l = $$("[data-re]"); if (!l.length) return; send({ job: "ends", asks: pl.days.map((d) => ({ ...ask({ fixed: false, stay: {} }), ids: d.places, key: d.id })) }, (out) => { for (const x of out) { const e = $(`[data-re="${x.key}"]`); if (e) e.textContent = x.order.length ? t.ready_sum({ n: x.order.length, b: clock(x.end) }) : t.noplan_h; } }); }

// ---------- the card for station staff ----------
const destJa = (k) => (k.startsWith("p:") ? byId.get(k.slice(2)).ja : `${cardName(k.slice(2))}駅`), destEn = (k) => (k.startsWith("p:") ? byId.get(k.slice(2)).name : G.station(ALL.get(k.slice(2)).en));
/** Three railways call a station Asakusa: ours is named with its line. */
const cardName = (slug) => (data.far[slug] ? `都営浅草線の${ALL.get(slug).ja}` : ALL.get(slug).ja);
/** from: a step of the guide: the card starts with the question that fits it. */
function openCard(from) {
  const d = $("#card"), slug = from?.slug ?? panelStation() ?? S.home, w = data.far[slug] ? { e: data.far[slug].exit.name } : dayWay(slug), leg = [...plan.stops.map((s) => s.leg), plan.back].find((l) => l?.from === slug && l.mode !== "walk"), see = from?.see?.k === "train" ? from.see : null;
  // a day with two lines: the card names the train you take from here, not the last stop of the trip
  const to = see?.line || leg?.far ? see?.to ?? leg.change?.at ?? leg.to : leg?.to ?? plan.back?.to ?? S.home, line = see ? see.line ?? "E" : leg?.far && (!leg.change || leg.far === "back") ? "A" : "E", l = [["elevator", slug], ...(w ? [["exit", slug, w.e]] : []), ["platform", to, null, line], ["ramp", to, null, line], ["closed"], ["restroom"], ["taxi", from?.to ?? taxiTo(plan.stops[0] ? nm(plan.stops[0].place) : sn(S.home), plan.stops[0]?.place)]]; let i = Math.max(0, l.findIndex(([id]) => id === from?.card));
  const show = () => { const [id, s, e, line] = l[i], o = id === "taxi" ? { p: destJa(s) } : { s: s && cardName(s), e, line }, mean = T[L].card[id]; d.innerHTML = `<header><h2 id="card-h">${esc(id === "taxi" ? t.card_any : t.card_h)}</h2>${btn("data-x", "", { c: "shutx", l: t.close, h: `<span>${esc(t.close)}</span>${X}` })}</header><p class="jp" lang="ja">${esc(cardJa(id, o))}</p>${ja ? "" : `<p class="mean">${esc(t.card_mean)}: ${esc(typeof mean === "function" ? mean({ s: s && ALL.get(s)?.en, e, line, p: id === "taxi" ? destEn(s) : "" }) : mean)}</p>`}<div class="reply" role="group" aria-label="${esc(t.card_reply_h)}"><p lang="ja">${esc(id === "taxi" ? T.ja.card_reply_h.split("：").at(-1) : T.ja.card_reply_h)}</p>${Object.keys(T.ja.card_reply).filter((k) => id !== "taxi" || k !== "come").map((k) => `<button type="button" data-a="${k}" aria-pressed="false"><b lang="ja">${esc(T.ja.card_reply[k])}</b>${ja ? "" : `<small>${esc(t.card_reply[k])}</small>`}</button>`).join("")}</div>${btn("data-n", t.card_next, { c: "wideb" })}<p class="fine">${esc(t.card_note)}</p>`; for (const b of $$("[data-a]", d)) b.onclick = () => { for (const x of $$("[data-a]", d)) x.setAttribute("aria-pressed", x === b); announce(t.card_reply[b.dataset.a]); }; $("[data-x]", d).onclick = () => d.close(); $("[data-n]", d).onclick = () => { i = (i + 1) % l.length; show(); $("[data-n]", d).focus(); announce(T[L].card[l[i][0]] && $(".mean", d)?.textContent || $(".jp", d).textContent); }; };
  show(); d.showModal(); history.pushState({ ...history.state, panel: false, top: false, card: true }, ""); d.onclose = () => { if (history.state?.card) stepBack(); };
}
async function copy() {
  pristine = S.sel?.t === "station" ? pristine : false; write(); const url = location.href, e = $("#copied"); try { await navigator.clipboard.writeText(url); e.textContent = t.copied; } catch { e.innerHTML = `${esc(t.copy_fail)} <input class="url" readonly aria-label="${esc(t.copy_fail)}" value="${esc(url)}">`; $("input", e).select(); } announce(t.copied === e.textContent ? t.copied : t.copy_fail);
}
async function share() { pristine = false; write(); if (!navigator.share) return copy(); try { await navigator.share({ title: document.title, text: t.seo.day.share({ d: dt(S.date), places: plan.stops.map((s) => nm(s.place)) }), url: location.href }); } catch (e) { if (e.name !== "AbortError") copy(); } }

// ---------- input ----------
/** What to focus again when a panel closes: the opener, found by its data because the view is drawn anew. trail holds the panels under this one. */
const markOf = (e) => (!e || e === document.body ? null : !$("#view").contains(e) ? { e } : e.id ? { css: `#${e.id}` } : { css: Object.entries(e.dataset).map(([n, x]) => `[data-${n.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(x)}"]`).join("") });
let trail = [], goal = null;
const seen_ = (e) => e?.isConnected && e.getClientRects().length > 0 && !e.disabled;
const listHead = () => [$("#view h2[tabindex]"), $("#more"), $("#plan"), $("#dock")].find(seen_)?.focus({ preventScroll: true });
function refocus() { const g = goal; if (!g) return; const e = g.css ? $(g.css, $("#view")) : g.e; if (seen_(e)) { e.focus({ preventScroll: !g.css }); goal = null; } else if (!closing) { listHead(); goal = null; } }
const stationWords = (slug) => t.say.station({ s: sn(slug), state: OTHER(ALL.get(slug)).length === ALL.get(slug).codes.length ? t.not_listed : t.state[data.paths[slug] ? stationState(data, slug, S.date) : shutAny(slug) ? "closed" : known() ? "ok" : "not-published"] });
function select(sel, { push = true } = {}) {
  watch(false); const was = S.sel, a = document.activeElement; let under = null;
  if (sel) { if (!was) trail = [{ sel: null, from: markOf(a) }]; else if (was.t !== "menu" && push && JSON.stringify([was.t, was.id, was.slug]) !== JSON.stringify([sel.t, sel.id, sel.slug])) trail.push({ sel: was, from: markOf(a) }); }
  else if (push && trail.length > 1) { const x = trail.pop(); under = sel = x.sel; goal = x.from; } else { goal = trail[0]?.from ?? null; trail = []; }
  S.sel = sel; if (sel?.t !== "now" && was?.t === "now") closeNow(); if (sel?.t !== was?.t) { if (note && note.kind !== "trip") rest(); now.hint = ""; }
  if (sel && !wide.matches) S.open = false; if (sel?.t === "station" || sel?.t === "now") { needShapes(); needCut(); needToilets(); } if (sel?.t === "stop") { needToilets(); needLunch(); } if (sel?.t === "now") openNow();
  if (sel?.t === "swap") send({ job: "swaps", ask: ask({ fixed: false }), id: sel.id }, ([l]) => { if (S.sel === sel) { sel.list = l; view(); } });
  if (push) { if (sel && !was && !under) write("panel"); else if (!sel && was && history.state?.panel) stepBack(); else write(); }
  draw(); sheet_().scrollTop = 0; if (under) refocus(); else if (sel) { (sel.t === "find" ? $("#find") : $("#view h2"))?.focus({ preventScroll: true }); if (sel.t === "station") announce(stationWords(sel.slug)); } else { if (push) refocus(); if (was) announce(t.say.closed_panel); }
}
const shutAny = (slug) => data.closures.some((c) => ALL.get(slug).codes.includes(c.code) && c.date === S.date);
function tap(key, p) { if (S.sel?.t === "me" && p) { standAt(p, true); return; } if (!key) { if (S.sel && S.sel.t !== "add") select(null); return; } const [k, id] = key.replace("#", "").split(/:(.*)/); if (k === "m") { if (S.from && !here.at) standAt(S.from.at, true); select({ t: "me" }); } else if (k === "p") select({ t: "stop", id }); else if (k === "s") { if (S.sel?.t !== "now") select({ t: "station", slug: id }); } else if (k === "w") $(`#w-${CSS.escape(id)}`)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); }
$("#view").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if ("close" in d) select(null); else if (d.m) move(d.m, +d.by); else if (d.x) remove(d.x); else if (d.y) stayFor(d.y, +d.by); else if (d.a) addPlace(d.a); else if (d.w) select({ t: "swap", id: d.w }); else if (d.to) swapFor(S.sel.id, d.to); else if (d.p) select({ t: "stop", id: d.p }); else if (d.s) select({ t: "station", slug: d.s });
  else if (d.d) { change({ date: d.d }); centre(); } else if (d.fix) note.fixes[+d.fix].act(); else if ("best" in d) goBest(); else if ("add" in d) select({ t: "add" }); else if ("now" in d) select({ t: "now" }); else if ("rest" in d) { const n = tokyo(); askAgain(2, { date: n.date, home: now.slug ?? S.home, start: clock(Math.min(1260, Math.ceil((n.minute + 5) / 10) * 10)) }); } else if ("find" in d) select({ t: "find" }); else if ("card" in d) openCard(); else if (d.taxi) openCard({ card: "taxi", to: d.taxi }); else if ("guide" in d) openGuide(d.guide); else if ("save" in d) saveOffline(b); else if ("copy" in d) copy(); else if ("share" in d) share(); else if ("print" in d) printDay(b);
  else if (d.r) { const r = pl.days.find((x) => x.id === d.r); S.open = false; change({ ids: [...r.places], stay: {}, fixed: false }, { say: `${ja ? r.ja : r.name}.` }); sheet_().scrollTop = 0; } else if (d.home && !S.ids.length) askAgain(1, { home: d.home }); else if (d.home) { S.sel = null; change({ home: d.home, fixed: false }, { say: t.did.start({ t: startOn(S.date), s: sn(d.home) }) }); } else if ("startme" in d) startHere(); else if ("findMe" in d) findMe(); else if ("locate" in d) locate(); else if (d.nowst) { now.slug = d.nowst; S.sel = { t: "now" }; draw(); announce($("#view .state")?.textContent ?? sn(now.slug)); } else if (d.e) { S.sel = { ...S.sel, e: d.e }; draw(); } else if (d.dir) { S.sel = { ...S.sel, dir: d.dir }; draw(); }
});
$("#view").addEventListener("change", ({ target: e }) => {
  if (e.id === "home" && e.value === "me") return; if (e.id === "home") change({ home: e.value, fixed: false }, { say: t.did.start({ t: startOn(S.date), s: sn(e.value) }) }); else if (e.id === "startat") change({ start: e.value, fixed: false }, { say: leaving(startOn(S.date, e.value)) });
  else if (e.id === "date") { if (!keyed) takeDate(e); } else if (e.id === "nowst") { now.slug = e.value; now.hint = ""; S.sel = { t: "now" }; draw(); announce($("#view .state")?.textContent ?? sn(now.slug)); } else if (e.id === "only") { S.sel = { ...S.sel, only: e.checked }; draw(); }
});
/** A date that is being typed counts when the field is left or Enter is pressed; one picked in the calendar counts at once. */
let keyed = false;
function takeDate(e) { keyed = false; const v = e.value; if (v === S.date) return; if (!v || !e.validity.valid) { e.value = S.date; const m = t.range; note = { kind: "edit", bad: true, text: m }; announce(m); sign(); let p = $("#date-err"); if (!p) { p = Object.assign(document.createElement("p"), { id: "date-err", className: "warnp" }); e.closest("label").after(p); } p.textContent = m; return; } change({ date: v }); centre(); }
$("#view").addEventListener("keydown", (e) => { if (e.target.id !== "date") return; if (e.key === "Enter") { e.preventDefault(); takeDate(e.target); } else if (e.key !== "Tab" && e.key !== "Escape") keyed = true; });
$("#view").addEventListener("focusout", ({ target: e }) => { if (e.id === "date" && keyed) setTimeout(() => e.isConnected && takeDate(e)); });
let typed = 0; $("#view").addEventListener("input", ({ target: e }) => { if (e.id !== "find") return; S.sel.q = e.value; const n = hits(e.value); clearTimeout(typed); typed = setTimeout(() => announce(t.say.found({ n })), 700); });
$("#view").addEventListener("toggle", (e) => { if (e.target.matches?.(".set")) openSet = e.target.open; else if (e.target.matches?.(".both")) openWhy = e.target.open; }, true);
$("#more").onclick = () => { if (document.body.classList.contains("full")) fill_(false); S.open = !S.open; watch(false); if (S.open) write("top"); else if (history.state?.top) stepBack(); else history.replaceState({ ...history.state, list: false }, ""); draw(); sheet_().scrollTop = 0; };
$("#menu").onclick = () => select(S.sel?.t === "menu" ? null : { t: "menu" }); $("#add").onclick = () => select({ t: "add" }); $("#here").onclick = () => select({ t: "now" }); $("#locate").onclick = findMe; $("#start").onclick = () => openGuide("");
{ const roam = (on) => document.body.classList.toggle("roam", on), m = $("#map"); m.addEventListener("pointermove", (e) => e.buttons && roam(true)); for (const e of ["wheel", "dblclick", "keydown"]) m.addEventListener(e, (x) => x.key !== "Tab" && roam(true), { passive: true }); $("#whole").addEventListener("click", () => roam(false)); }
/** The map over the whole screen, inside the page: an iPhone has no full screen for a part of a page. The button that opens it closes it, and so does Back. */
function fill_(on, back = true) {
  const b = document.body; if (b.classList.contains("full") === on) return; b.classList.toggle("full", on); const x = $("#full"), k = on ? "full_close" : "full_map"; x.setAttribute("aria-pressed", on); x.dataset.l = k; x.setAttribute("aria-label", t[k]);
  if (on) { watch(false); history.pushState({ ...history.state, full: true }, ""); } else if (back) stepBack(); b.classList.remove("roam"); pins(); frame(true); stage.solve(); announce(t.say_full({ on }));
}
$("#what").onclick = () => { openWhy = true; if (!wide.matches && !S.open) $("#more").click(); else draw(); requestAnimationFrame(() => { const e = $(".both"); if (!e) return; e.open = true; e.scrollIntoView({ block: "start" }); $("summary", e).focus({ preventScroll: true }); }); };
$("#notes").onclick = () => { unfold_($("#say").classList.toggle("unfold")); };
$("#full").onclick = () => fill_(!document.body.classList.contains("full"));
$("#whole").onclick = () => { if (S.sel) select(null); watch(false); S.open = false; draw(); frame(true); }; $("#zin").onclick = () => { grabbed(); stage.zoom(1); }; $("#zout").onclick = () => { grabbed(); stage.zoom(-1); }; $("#undo").onclick = undoIt; $("#play").onclick = () => { if (!playing) { if (!("watch" in document.body.dataset)) history.pushState({ ...history.state, watch: true }, ""); watch(true); } play(!playing); }; $("#unwatch").onclick = () => { if (history.state?.watch) stepBack(); watch(false); $("#play").focus({ preventScroll: true }); };
$("#main").onclick = () => { if (tryDate) { if (S.kind === "example" && !calm()) { const c = document.body.classList; c.remove("swap"); document.body.offsetWidth; c.add("swap"); setTimeout(() => c.remove("swap"), 2200); } pickDate(tryDate); centre(); } else location.href = `${home()}closures/`; };
$("#plan").onclick = () => askAgain(1); $("#redo").onclick = () => askAgain(1); $("#example").onclick = showExample;
$(".skip").onclick = (e) => { e.preventDefault(); $("#dock").focus(); };
addEventListener("keydown", (e) => { if (e.key !== "Escape" || $("#guide").open || $("#card").open || $("#setup").open) return; if (S.sel) select(null); else if (S.open) $("#more").click(); else if (document.body.classList.contains("full")) fill_(false); else if ("watch" in document.body.dataset) $("#unwatch").click(); });
addEventListener("popstate", (e) => { const s = e.state, list = !!s?.list && !wide.matches;
  if (!closing && "watch" in document.body.dataset && !s?.watch) { watch(false); draw(); return; }  // Back ends the show, nothing more
  if ($("#guide").open && !s?.guide) { $("#guide").close(); return; }
  if (!closing && document.body.classList.contains("full") && !S.sel && !S.open) { fill_(false, false); return; }
  if (closing) { closing = false; S.open = list; write(); draw(); refocus(); return; }
  const shut = (S.sel || S.open) && !s?.setup;  // Back closes a panel or the list the way its X does: what was changed in it stays
  if ($("#card").open) { $("#card").close(); return; } if (s?.setup != null) { setup.open(s.setup, {}, S.kind === "own"); return; }
  if (setup.step > 0 && $("#setup").open && !S.ids.length && !S.sel) { setup.open(0); return; }
  setup.hide(); const o = readLink(); watch(false); const wasOpen = S.open && !S.sel; S.open = list; const left = shut && ((S.sel && !o.sel) || (wasOpen && !list)); if (o.sel || S.sel) select(o.sel, { push: false }); else draw(); refocus(); if (wasOpen && !list && !S.sel) $("#more").focus({ preventScroll: true }); if (left || (!location.hash && S.ids.length)) write();
});
addEventListener("hashchange", () => { const o = readLink(); if (o.given && `${dayLink()}` !== location.hash.slice(1)) { load(o); replan(); base = null; rest(); draw(); centre(); marks(); } });
addEventListener("offline", () => { note = { kind: "edit", text: t.offline }; announce(t.offline); draw(); }); addEventListener("online", () => { if (note?.text === t.offline) { rest(); draw(); } announce(t.online); if (!stage.map) { mapped = null; needMap(); } if (["station", "now"].includes(S.sel?.t)) { needShapes(); needCut(); needToilets(); } if (S.sel?.t === "now" && !stopLive) openNow(); });
/** The day on paper: the map, the times at a glance, then every step of the directions as on the screen, with the sentence for the staff in Japanese. `maps` are the street maps as pictures; without them the ways are drawn. */
let sheet = null, sightsMod = null, guideJs = null; needGuide().then(([m, v]) => { guideJs = m; sightsMod = v; }).catch(() => {});
function paper(maps = []) {
  const g = t.guide, o = Object.assign(document.createElement("div"), { id: "paper" }); o.innerHTML = `<h1>${esc(t.print_h({ d: longDay(L, S.date), s: sn(S.home) }))}</h1>`; o.append(stage.forPrint([...drawn.rail, ...plan.stops.map((s) => spot(s.place)), S.from?.at ?? at(S.home)], 680, 330));
  if (!plan.stops.length || !guideJs || !shapes) { o.insertAdjacentHTML("beforeend", `<p>${esc(t.print_note({ d: dt(st.meta.fetched) }))}</p>`); return o; }
  const sight = sightsMod.sights({ lang: L, t, shapes, all: st.all }), staff = (h, id, x) => `<div class="staff"><b>${esc(h)}</b><span lang="ja">${esc(cardJa(id, x))}</span>${ja ? "" : `<small>${esc(typeof t.card[id] === "function" ? t.card[id]({ ...x, s: x.en }) : t.card[id])}</small>`}</div>`; let k = 0;
  const steps = guideSteps().map((s, i) => { const see = s.see && { ...s.see, width: 340, id: `pcut${i}`, ...(s.see.k === "street" ? { shot: maps[k++] } : {}) }, a = s.card === "ramp" ? s.see.to : s.slug, more = (s.more ?? "").replaceAll('loading="lazy"', ""), say = `${s.card ? staff(g.say_staff, s.card, { s: cardName(a), en: ALL.get(a).en, e: s.e, line: s.see?.line ?? "E" }) : ""}${s.see?.k === "street" && long_(s.see) ? staff(t.taxi_btn, "taxi", { p: destJa(taxiTo(s.see.b.replace(/ station$/, ""), plan.stops.find((x) => nm(x.place) === s.see.b)?.place)) }) : ""}`; if (see?.figure) see.figure = see.figure.replaceAll('loading="lazy"', ""); return `<section class="ps">${guideJs.stepParts({ ...s, see, more: more + say }, sight, i + 1)}</section>`; });
  const row = (a, b) => `<li><span>${a}</span><span>${esc(b)}</span></li>`, sure = [dayTotal().text, steepest(), ...doubts(), ...plan.out.map((x) => `${nm(x.place)}: ${outText(x)}`)].filter(Boolean);
  o.insertAdjacentHTML("beforeend", `<ol class="glance">${row(clock(plan.left), ends())}${plan.stops.map((s, i) => row(clock(s.a), `${i + 1}. ${nm(s.place)}`)).join("")}${row(clock(plan.end), ends())}</ol>${sure.map((x) => `<p>${esc(x)}</p>`).join("")}<p>${esc(t.print_note({ d: dt(st.meta.fetched) }))}</p>${steps.join("")}<section class="ps"><div class="lead"><h2>${esc(g.shut_h)}</h2><div></div></div><div class="tell"><p>${esc(g.shut_note)}</p>${staff(g.say_shut, "closed", {})}${staff(g.say_wc, "restroom", {})}<p class="fine">${esc(toilets?.meta.credit[L] ?? "")}</p></div></section>`); return o;
}
async function printDay(b) {
  const label = b.textContent; b.disabled = true; b.textContent = t.guide.print_busy; announce(t.guide.print_busy);
  try { const [, v] = await needGuide(); await Promise.all([needShapes(), needToilets(), needLunch()].map((x) => Promise.resolve(x).catch(() => {}))); await Promise.race([Promise.resolve(needMap()).catch(() => {}), new Promise((k) => setTimeout(k, 6000))]); const maps = shapes ? await v.shots(guideSteps().filter((s) => s.see?.k === "street").map((s) => s.see), L) : [];
    sheet = { key: drawn?.key, o: paper(maps) }; await Promise.race([Promise.all([...sheet.o.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))), new Promise((k) => setTimeout(k, 5000))]); } catch { sheet = null; }
  b.disabled = false; b.textContent = label; announce(""); print();  // some browsers come back from print() before they lay the page out, so the sheet stays until it is done
}
addEventListener("beforeprint", () => { const o = sheet?.key === drawn?.key && sheet?.o; S.sel = null; draw(); $("#paper")?.remove(); $("#view").prepend(o || paper()); }); addEventListener("afterprint", () => { sheet = null; $("#paper")?.remove(); draw(); });

/** Very large text on a small screen, or a window too low for a map and a dock (a phone held sideways, a zoomed page): the page scrolls and nothing floats over anything. */
const fitText = () => { const low = innerHeight < 520, big = innerWidth / parseFloat(getComputedStyle(document.documentElement).fontSize) < 17; const side = low && !big && innerWidth >= 560 && innerWidth < 1000 && innerHeight >= 300; document.body.classList.toggle("huge", (big || low) && !side); document.body.classList.toggle("low", low && !big && !side); document.body.classList.toggle("side", side); };
wide.addEventListener("change", () => { S.open = false; placePlay(); placeSay(); });

// ---------- start ----------
const linkNote = () => (farDate ? `${t.range}${gap}` : "") + (S.ids.length ? t.err_part({ d: dt(S.date), places: S.ids.map((i) => nm(byId.get(i))), s: sn(S.home) }) : farDate ? "" : t.err_link);
function load(o) { Object.assign(S, { start: o.start ?? (o.given ? "09:30" : SAMPLE_START), home: o.home ?? SAMPLE.home, ids: o.ids ?? [], stay: o.stay ?? {}, fixed: o.fixed, gentle: !!o.gentle, slow: !!o.slow, ramp: !!o.ramp, date: o.date ?? S.date }); S.kind = S.ids.length ? o.kind : "none"; pristine = !S.ids.length; lookFrom(S.kind, S.date); }
/** The example opens on a day with every elevator open; the button then offers the nearest date that changes it. */
function firstDate() { if (TODAY <= "2027-01-19") return "2027-01-20"; for (const d of DATES.slice(1, 40)) if (known(d) && !explain(data, tt, full(ask({ ...SAMPLE, date: d })), planOf({ ...SAMPLE, date: d })).changes.length) return d; return plus(TODAY, 1) <= pl.to ? plus(TODAY, 1) : pl.to; }
/** The map's own program is big: it is fetched when the first question is on the screen and started when a trip is about to be seen. */
let mapped = null;
/** The street map is built behind the questions, in a quiet moment, so that "Show my trip" finds it ready. Not for people who asked their browser to save data. */
function ahead() { if (!stage || navigator.connection?.saveData) return; stage.ahead(); const still = () => { clearTimeout(calmly); calmly = setTimeout(() => { removeEventListener("pointerdown", still, true); removeEventListener("keydown", still, true); after(needMap); }, 900); }; addEventListener("pointerdown", still, true); addEventListener("keydown", still, true); still(); }
let calmly = 0;
const needMap = () => (mapped ??= stage.upgrade().then((up) => { if (!up) { document.body.classList.add("nomap"); const p = Object.assign(document.createElement("p"), { className: "fine", textContent: t.err_map }); $("#foot").prepend(p); } document.body.classList.add("ready"); window.ready = up ? 1 : 2; }));
const mountDepth = () => { depth = depthMod.mount($("#hours"), { shapes, lang: L, name: nm, onScrub: scrub, onStop: (id) => select({ t: "stop", id }), onStation: (slug) => select({ t: "station", slug }) }); if (drawn) showDepth(false); };
let depthMod = null;
/** The same page in the other language: the words change, the trip, the map and whatever is open stay. */
boot.lang = async (l) => {
  await learn(l); speak(l); setup.words(t); if (!stage) return; facts(); stage.setLang(L, t.map_label); $("#play span").textContent = playing ? t.pause : t.play; if (depthMod) mountDepth(); $("#view")._h = null; undo = null;
  if (note) { if (S.ids.length) rest(); else note = null; } draw(); centre(undefined, false); marks();
};
const first = readLink(); S.date = "2027-01-20"; if (!first.given && first.sel) { load(first); S.date = TODAY >= data.months[0] ? TODAY : firstDate(); } else { S.date = firstDate(); load(first); }
S.sel = first.sel; replan(); if (S.ids.length) note = tripNote(); if (badLink) note = S.ids.length ? { ...note, link: linkNote() } : { kind: "edit", bad: true, text: linkNote() };
const count = HOMES.length, one = HOMES.filter((s) => Object.keys(ways(s)).length === 1).length, lastMonth = data.months.at(-1), listed = cl.closures.filter((c) => c.month === lastMonth && c.from);
function facts() { $('[data-q="wheelchair"]').textContent = t.qa.wheelchair.a({ n: count }); $('[data-q="where"]').textContent = t.qa.where.a({ n: one, of: count }); if (listed.length) $('[data-q="closed"]').textContent = t.qa.closed.a({ mo: month(L, lastMonth), a: listed.map((c) => c.from).sort()[0], b: listed.map((c) => c.to).sort().at(-1) }); $("#fetched").textContent = t.fetched({ d: dt(st.meta.fetched) }); }
facts();
fitText(); document.body.classList.remove("booting"); placePlay(); placeSay(); $("#play span").textContent = t.play;
const later = tokyo().date === REAL_DATES[0] && tokyo().minute > 960 ? 1 : 0;  // too late to start a day today
/** The places a trip without steep streets leaves out. Each takes a plan of its own, so they are worked out one at a time in quiet moments, before the cards ask. */
const steep_ = new Map(), steep = (p) => { if (!steep_.has(p.id)) steep_.set(p.id, planDay(data, tt, full(ask({ date: "2027-01-20", ids: [p.id], home: SAMPLE.home, gentle: true }))).out[0]?.why === "steep"); return steep_.get(p.id); };
setup.data({
  dates: REAL_DATES.slice(later), places: pl.places.filter((p) => p.stations.some((s) => GOALS.includes(s.id))), homes: [...HOMES].sort((a, b) => sn(a).localeCompare(sn(b), L)), home: SAMPLE.home, times: Array.from({ length: 15 }, (_, i) => clock(480 + i * 30)),
  hotel: async (box, o) => { const [m] = await Promise.all([import("./hotel.js"), needMap(), needShapes()]); return m.hotelMap(box, { ml: window.maplibregl, lang: L, stations: HOMES.map((s) => ({ slug: s, name: sn(s), doors: Object.keys(ways(s)).map((e) => ({ e, at: shapes.stations[s].exits[e]?.at ?? at(s) })) })), ...o }); },
  dt, nm, sn, known, holiday: (d) => ja ? HOLIDAYS[d]?.[1] : tr(HOLIDAYS[d]?.[0]), weekdays_only: (m) => { const l = data.closures.filter((c) => c.date?.startsWith(m)); return l.length > 0 && l.every((c) => { const w = new Date(`${c.date}T00:00:00Z`).getUTCDay(); return w % 6 && !(c.date in HOLIDAYS); }); }, month: (d) => month(L, d), get weekdays() { return Array.from({ length: 7 }, (_, i) => dates(L, { weekday: "short" }).format(Date.UTC(2027, 7, 1 + i))); }, pic: (id) => (pl.pictures?.[id] ? { c: pl.pictures[id].c, at: `${A}img/${id}` } : null), acc: (p) => (p.access.status === "step-free" ? t.ask.acc["step-free"] : accShort(p)), why: (p) => (ja ? p.whyJa : p.why), shut: (p, d) => (hoursOn(p, d) ? "" : p.unsureDates?.some((x) => d.startsWith(x)) ? t.unsure_on({ d: dt(d) }) : t.ask.shut({ d: dt(d) })), planned: (d) => data.closures.filter((c) => c.date === d).length, closed: (s, d) => { const c = shutOn(s, d)[0]; return c?.from ? { a: c.from, b: c.to } : null; },
  get find() { return t.me; }, get tooSteep() { return pl.places.filter((p) => steep(p)).map((p) => p.id); }, noShinjuku: !HOMES.includes("shinjuku"),
  pick: (date, n) => { const l = pl.days.filter((d) => planOf({ date, ids: d.places, home: SAMPLE.home, stay: {}, fixed: false }).stops.length === d.places.length), d = l[n % l.length]; let ids = d?.places; if (!ids) { ids = []; for (const p of [...FAMOUS, ...pl.places.map((p) => p.id)]) if (ids.length < 3 && !ids.includes(p) && planOf({ date, ids: [...ids, p], home: SAMPLE.home, stay: {}, fixed: false }).stops.length === ids.length + 1) ids.push(p); if (!ids.length) return null; }  /* no ready day is open, as on January 1: put one together from what is */ return { ids, name: ids.map((i) => nm(byId.get(i))).join(G.sep) }; },
});
if ($("#setup").open) await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 120); });  // the question is on the screen first, then the page behind it is made
stage = makeStage({ box: $("#map"), over: $("#over"), oedo, lang: L, label: t.map_label, pad: pads, onTap: tap, onMove: putMe, onGrab: grabbed });
const dockSize = () => { document.documentElement.style.setProperty("--dock", `${wide.matches ? $("#when").offsetHeight : $("#dock").offsetHeight}px`); document.documentElement.style.setProperty("--head", `${$("#top").offsetHeight}px`); };
draw({ jump: true }); dockSize(); frame(false, true); stage.solve(); centre(undefined, false); if (first.sel) { S.sel = null; select(first.sel, { push: false }); }
let size = `${innerWidth}`; const resized = () => { fitText(); framed = ""; stage.resize(); draw({ jump: true }); centre(undefined, false); }; addEventListener("resize", () => { if (`${innerWidth}` !== size || wide.matches) { size = `${innerWidth}`; resized(); } });
// A page zoomed in with two fingers must always be able to zoom out again. While it is zoomed, the map leaves every finger to the page; back on the map, the page returns to its own size.
const eye = window.visualViewport, zoomed = () => !!eye && eye.scale > 1.02;
const lens = () => { const z = zoomed(); if (document.body.classList.contains("zoomed") !== z) { document.body.classList.toggle("zoomed", z); stage.hold(z); } };
eye?.addEventListener("resize", lens);
function unzoom() { if (!zoomed()) return; const m = document.querySelector('meta[name="viewport"]'), was = m.content; m.content = `${was}, maximum-scale=1`; setTimeout(() => { m.content = was; lens(); }, 350); }
document.addEventListener("gesturestart", (e) => { if (document.body.dataset.mode === "day" && !document.querySelector("dialog[open]") && !huge() && !zoomed()) e.preventDefault(); }, { passive: false });
let mode_ = document.body.dataset.mode; new MutationObserver(() => { const m = document.body.dataset.mode; if (m !== mode_) { mode_ = m; if (m === "day") unzoom(); } }).observe(document.body, { attributes: true, attributeFilter: ["data-mode"] });
for (const d of $$("dialog")) d.addEventListener("close", unzoom);
const sizes = new ResizeObserver(() => { dockSize(); requestAnimationFrame(() => { if (stage) { frame(); stage.solve(); } }); });
for (const e of ["#dock", "#when", "#top"]) sizes.observe($(e));
new ResizeObserver(() => centre(undefined, false)).observe($("#strip"));  // a row that was hidden comes back scrolled to its start
$("#setup").addEventListener("close", () => { if (stage) needMap(); }); if (!$("#setup").open) needMap(); else if (setup.step) ahead();
if (boot.want === "resume" && history.state?.a) setup.open(history.state.setup, history.state.a);  // a reload in the middle of the questions keeps the answers
if ($("#setup").open) { const l = [...pl.places], one_ = () => { const p = l.shift(); if (p) { steep(p); after(one_); } }; setTimeout(one_); }
window.app = { S, tap, pickDate, stage, move, get plan() { return plan; }, get note() { return note; } }; performance.mark("day");
if (badLink) announce([note?.solved || note?.cause ? note.text : "", linkNote()].filter(Boolean).join(gap));
// A link with a date or a station but no places: those answers are filled in, and the next question is asked.
if (first.given && !S.ids.length && !first.sel) askAgain(first.date ? 2 : 1, { date: first.date, home: first.home, start: first.start });
const after = (f) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60));
after(async () => {
  await startWorker(); marks(); if (note?.fix) askFixes(); document.fonts.load('18px "Radio Canada"').catch(() => {});  // the first screen on a phone is all in Tight
  Promise.all([import("./depth.js"), get("shapes")]).then(([m, x]) => { shapes = m.withFar(x, data.far); depthMod = m; mountDepth(); });
});
