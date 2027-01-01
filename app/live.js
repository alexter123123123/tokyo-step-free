/* Live Oedo Line trains, straight from the open data centre: no key, called by the visitor's browser.
   Source: Train location information, Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public
   Transportation, CC BY 4.0. https://ckan.odpt.org/dataset/r_train_location-toei

   The data says "at station X" or "between X and Y", never metres. So a train between stations is drawn halfway, and the words say "between".
   It is new about every 30 seconds and each reading carries its own end time: past that, a train is never shown.
     trains()          one reading -> [{id, from, to, dir, dest, delay, ended, at, expires}]   from/to/dest are "E-09"; to is null at a station
     watch(cb)         keeps cb({state, trains, at}) up to date, asleep while the tab is hidden; returns stop()
     place(t, track)   {c:[lon,lat], bearing} on app/data/oedo.json
     say(t, name, lang), summary(view, name, lang), toward(trains, code)   the same thing in words */

import { EXTRA, loc } from "./langs.js";
export const URL_TRAINS = "https://api-public.odpt.org/api/v4/odpt:Train?odpt:railway=odpt.Railway:Toei.Oedo";
export const CREDIT = {
  en: "Live trains: Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public Transportation, CC BY 4.0",
  ja: "列車走行位置：東京都交通局・公共交通オープンデータ協議会（CC BY 4.0）" };
/** The names the live data uses, in station-number order: E-01 first. */
const IDS = ("ShinjukuNishiguchi HigashiShinjuku WakamatsuKawada UshigomeYanagicho UshigomeKagurazaka Iidabashi Kasuga HongoSanchome UenoOkachimachi "
  + "ShinOkachimachi Kuramae Ryogoku Morishita KiyosumiShirakawa MonzenNakacho Tsukishima Kachidoki Tsukijishijo Shiodome Daimon Akabanebashi AzabuJuban "
  + "Roppongi AoyamaItchome KokuritsuKyogijo Yoyogi Shinjuku Tochomae NishiShinjukuGochome NakanoSakaue HigashiNakano Nakai OchiaiMinamiNagasaki ShinEgota "
  + "Nerima Toshimaen NerimaKasugacho Hikarigaoka").split(" ");
const CODE = new Map(IDS.map((s, i) => [`odpt.Station:Toei.Oedo.${s}`, `E-${String(i + 1).padStart(2, "0")}`]));
const num = c => +c.slice(2);
const EVERY = 30e3, SLOWEST = 300e3;

/** The feed as trains we can place. A row we can't read in full is left out, never guessed; delay is null when the feed gives none. */
export function parse(rows, now = Date.now()) {
  if (!Array.isArray(rows)) throw new TypeError("not a list of trains");
  return rows.flatMap(r => {
    if (!r || typeof r !== "object") return [];
    const from = CODE.get(r["odpt:fromStation"]), to = r["odpt:toStation"] ? CODE.get(r["odpt:toStation"]) : null;
    const at = Date.parse(r["dc:date"]), expires = Date.parse(r["dct:valid"]);
    const dest = CODE.get(r["odpt:destinationStation"]?.[0]) ?? null, dir = { InnerLoop: "inner", OuterLoop: "outer" }[r["odpt:railDirection"]?.split(":")[1]];
    if (!from || to === undefined || !dir || !(at > 0) || !(expires > now)) return [];
    const delay = Number.isFinite(r["odpt:delay"]) ? Math.min(Math.max(r["odpt:delay"], 0), 7200) : null;  // never early, never more than two hours
    return [{ id: r["odpt:trainNumber"], from, to: to === from ? null : to, dir, dest, delay, ended: from === dest && !to && dest !== "E-28", at, expires }];
  });
}

export async function trains(signal) {
  const r = await fetch(URL_TRAINS, { signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(`live trains: ${r.status}`);
  return parse(await r.json());
}

/** cb gets {state:"live"|"none"|"off", trains, at}. "none": the line answered and nothing is running. "off": no fresh reading, so nothing to show.
    A failed call keeps the last reading only until its own end time, and the next try waits longer each time. */
export function watch(cb, { every = EVERY, read = trains, now = Date.now } = {}) {
  let timer, expiry, abort, last = [], wait = every, stopped = false;
  const hidden = () => typeof document !== "undefined" && document.hidden;
  const tell = (list, ok) => {
    clearTimeout(expiry);
    last = list.filter(t => t.expires > now());
    cb({ state: last.length ? "live" : ok ? "none" : "off", trains: last, at: last.length ? Math.min(...last.map(t => t.at)) : null });
    if (last.length) expiry = setTimeout(() => tell(last, false), Math.min(Math.max(Math.min(...last.map(t => t.expires)) - now() + 50, 50), 36e5));  // a far end time would overflow the timer
  };
  async function turn() {
    clearTimeout(timer);
    if (stopped || hidden()) return;
    abort?.abort();
    const mine = abort = new AbortController(), limit = setTimeout(() => mine.abort(), 12e3);
    try { const list = await read(mine.signal); if (stopped || mine !== abort) return; tell(list, true); wait = every; }
    catch { if (stopped || mine !== abort || hidden()) return; tell(last, false); wait = Math.min(wait * 2, SLOWEST); }
    finally { clearTimeout(limit); }
    timer = setTimeout(turn, wait);
  }
  const wake = () => { if (hidden()) { clearTimeout(timer); abort?.abort(); } else { tell(last, false); wait = every; turn(); } };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);
  turn();
  return () => { stopped = true; clearTimeout(timer); clearTimeout(expiry); abort?.abort(); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", wake); };
}

const rad = Math.PI / 180;
const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos(a[1] * rad), b[1] - a[1]) / rad + 360) % 360;

/** Where to draw it: on the station, or halfway along the track piece it is on. Bearing: the way it runs, for an arrow; null at a last stop. */
export function place(t, oedo) {
  const a = num(t.from);
  const leg = (x, y) => oedo.track[`${x}-${y}`] ?? oedo.track[`${y}-${x}`]?.toReversed?.() ?? (oedo.track[`${y}-${x}`] && [...oedo.track[`${y}-${x}`]].reverse());
  if (!t.to) {
    const step = t.dir === "outer" ? 1 : -1, next = leg(a, a === 1 && step < 0 ? 28 : a + step);
    // At Tochomae the loop's end and the branch meet: the data doesn't say which way on, so no arrow.
    return { c: oedo.stations[t.from], bearing: t.ended || a === 28 || !next ? null : bearing(next[0], next[1]) };
  }
  const line = leg(a, num(t.to));
  if (!line) return null;
  const k = Math.cos(line[0][1] * rad), len = line.slice(1).map((p, i) => Math.hypot((p[0] - line[i][0]) * k, p[1] - line[i][1]));
  let left = len.reduce((s, x) => s + x, 0) / 2, i = 0;
  while (i < len.length - 1 && left > len[i]) left -= len[i++];
  const f = len[i] ? left / len[i] : 0, p = line[i], q = line[i + 1];
  return { c: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], bearing: bearing(p, q) };
}

/** Stations left before `code`, for trains that will reach it: nearest first. Follows the line, so a train ending earlier is not offered. */
export function toward(list, code) {
  const to = num(code);
  return list.flatMap(t => {
    if (t.ended || !t.dest) return [];
    const step = t.dir === "outer" ? 1 : -1, end = num(t.dest);
    let s = num(t.to ?? t.from), n = t.to ? 1 : 0;
    if (s === 28 && step > 0 && !t.to) return []; // starting the loop or leaving it for the branch: the data doesn't say
    // Tochomae (28) is met twice: inner trains pass it, run the loop down to 1 and end there (347 of 349 such trips in the timetable).
    let branch = s >= 28 && step < 0;
    for (let i = 0; i < 40; i++) {
      if (s === to) return [{ ...t, stops: n }];
      if (s === end && !(end === 28 && branch)) return [];
      if (s === 28) branch = false;
      if (s === 1 && step < 0) s = 28; else if (s === 38 && step > 0) return []; else s += step;
      n++;
    }
    return [];
  }).sort((a, b) => a.stops - b.stops);
}

const clock = (ms, lang) => new Intl.DateTimeFormat(loc(lang), { hour: "numeric", minute: "2-digit", timeZone: "Asia/Tokyo" }).format(ms);

/** One train in words. name(code) gives the station's name in the reader's language. */
export function say(t, name, lang = "en") {
  const m = t.delay == null ? null : Math.round(t.delay / 60), X = EXTRA[lang]?.live;
  if (X) return X.say({ dest: t.dest && name(t.dest), a: name(t.from), b: t.to && name(t.to), m });
  if (lang === "ja") return `${t.dest ? `${name(t.dest)}行き` : "行き先不明"}：${t.to ? `${name(t.from)}～${name(t.to)}間` : name(t.from)}${m ? `、約${m}分遅れ` : m === 0 ? "、遅れなし" : ""}`;
  return `${t.dest ? `To ${name(t.dest)}` : "Destination not given"}: ${t.to ? `between ${name(t.from)} and ${name(t.to)}` : `at ${name(t.from)}`}${m ? `, about ${m} min late` : m === 0 ? ", on time" : ""}`;
}

/** The one line under the map. */
export function summary(v, name, lang = "en") {
  const ja = lang === "ja", n = v.trains.length, late = v.trains.filter(t => t.delay >= 60), worst = Math.max(0, ...late.map(t => t.delay)), dumb = v.trains.filter(t => t.delay == null).length, X = EXTRA[lang]?.live;
  if (X) return v.state === "off" ? X.off : v.state === "none" ? X.none : X.summary({ n, late: late.length, worst: Math.round(worst / 60), dumb, t: clock(v.at, lang) });
  if (v.state === "off") return ja ? "現在、列車走行位置を取得できません。予定は時刻表をもとにしています。" : "Live train positions aren't available right now. Plans use the timetable.";
  if (v.state === "none") return ja ? "現在、大江戸線の電車は走っていません。" : "No Oedo Line trains are running right now.";
  return ja ? `大江戸線 ${n}本が運行中${late.length ? `、うち${late.length}本に遅れ（最大約${Math.round(worst / 60)}分）` : dumb ? "" : "、遅れなし"}${dumb ? "、遅れの情報なし" + (dumb < n ? `${dumb}本` : "") : ""}。${clock(v.at, lang)}時点`
    : `${n} Oedo Line train${n > 1 ? "s" : ""} running${late.length ? `, ${late.length} late (up to ${Math.round(worst / 60)} min)` : dumb ? "" : ", none late"}${dumb ? `, delay not given${dumb < n ? ` for ${dumb}` : ""}` : ""}. Read at ${clock(v.at, lang)} Tokyo time`;
}
