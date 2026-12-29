// The page: reads the form, asks planner.js for a day, writes it out. All data is loaded once; nothing is sent anywhere.
import { T } from "./i18n.js";
import { planDay, explain, stationState, closedLifts, leg, dayTrains, clock, mins, unlisted, startLevel } from "./planner.js";

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const get = (n) => fetch(`data/${n}.json`).then((r) => { if (!r.ok) throw new Error(n); return r.json(); });
const [st, cl, tt, pl] = await Promise.all([get("stations"), get("closures"), get("trains"), get("places")]);
const data = { paths: st.paths, closures: cl.closures, months: cl.meta.months }, places = pl.places, days = pl.days, byId = new Map(places.map((p) => [p.id, p]));
const qs = new URLSearchParams(location.search);
let lang = qs.get("lang") ?? (navigator.language?.startsWith("ja") ? "ja" : "en"); if (!T[lang]) lang = "en";
let t = T[lang], last = null;
const PACE = { wheel: 1, pram: 1, bags: 1.15, legs: 1.35 };
const tokyoToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(new Date());
/** Today in Tokyo, or the first ordinary day after New Year while that is still ahead. */
const firstDate = () => { const d = tokyoToday(); return d < "2027-01-06" ? "2027-01-06" : d > pl.to ? pl.to : d; };
const name = (x) => (lang === "ja" ? x.ja : x.en ?? x.name);
const sName = (slug) => name(data.paths[slug]);
const dText = (d) => new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const mText = (d) => new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.slice(0, 7)}-01T00:00:00Z`));
const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = { ok: I('<path d="M4 12.5l5.5 5.5L20 6.5"/>'), closed: I('<circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/>'), unknown: I('<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a2.9 2.9 0 115 2c-1.100.9-2.200 1.400-2.200 2.700M12 17.500v.1"/>') };
const LIFT = (down) => `<svg viewBox="0 0 30 34" aria-hidden="true"><rect x="2" y="2" width="26" height="30" rx="3" fill="#ffd21f" stroke="#10233f" stroke-width="3"/><path d="${down ? "M15 25l6-9H9z" : "M15 9l6 9H9z"}" fill="#10233f"/></svg>`;

// ---------- form ----------
function fill() {
  document.documentElement.lang = lang; document.title = t.title;
  $$("[data-t]").forEach((e) => (e.textContent = t[e.dataset.t]));
  $("#lang").textContent = t.lang; $("#lang").lang = lang === "ja" ? "en" : "ja"; $("#mt").hidden = !t.mt; $("#mt").textContent = t.mt;
  const f = $("#ask"), keep = f.date.value ? read() : null, starts = Array.from({ length: 13 }, (_, i) => clock(480 + i * 30));
  f.start.innerHTML = starts.map((x) => `<option>${x}</option>`).join("");
  f.home.innerHTML = Object.entries(data.paths).filter(([, p]) => Object.keys(p.ways).length).map(([k, p]) => `<option value="${k}">${esc(name(p))} (${p.code})</option>`).join("");
  $("#who").innerHTML = ["wheel", "pram", "bags", "legs"].map((w) => `<label class="card"><input type="radio" name="who" value="${w}"><b>${t[`who_${w}`]}</b></label>`).join("");
  $("#ready").innerHTML = days.map((d) => `<label class="card"><input type="radio" name="day" value="${d.id}"><span><b>${esc(name(d))}</b><small>${d.places.map((id) => esc(name(byId.get(id)))).join(", ")}</small></span></label>`).join("");
  const groups = Object.keys(data.paths).map((s) => [s, places.filter((p) => p.stations[0].id === s)]).filter(([, l]) => l.length);
  $("#places").innerHTML = groups.map(([s, l]) => `<h3>${esc(sName(s))}</h3><div class="cards">${l.map((p) => `<label class="card"><input type="checkbox" name="place" value="${p.id}"><span><b>${esc(name(p))}</b><small>${esc(lang === "ja" ? p.whyJa ?? "" : p.why)} ${t.acc[p.access.status]}.</small></span></label>`).join("")}</div>`).join("");
  const first = keep ?? { date: qs.get("date") ?? firstDate(), start: qs.get("start") ?? "09:30", home: qs.get("home") ?? "tochomae", who: "wheel", ids: qs.get("places")?.split(",").filter((x) => byId.has(x)), day: qs.get("places") ? null : days[0].id };
  f.date.min = pl.from; f.date.max = pl.to;
  f.date.value = first.date; f.start.value = first.start; f.home.value = first.home; f.who.value = first.who; if (!f.home.value) f.home.selectedIndex = 0; if (!f.start.value) f.start.value = "09:30";
  if (first.day) f.day.value = first.day; else { $$("[name=place]").forEach((c) => (c.checked = first.ids.includes(c.value))); $("#own").open = true; }
  const g = $("#ask2"), was = g.station.value; g.station.innerHTML = ["E", "A", "I", "S"].map((L) => `<optgroup label="${t.line[L]}">${st.all.filter((s) => s.line === L).map((s) => `<option value="${s.code}">${esc(name(s))} (${s.code})</option>`).join("")}</optgroup>`).join(""); if (was) g.station.value = was; g.date.value ||= first.date;
  $("#foot-ja").hidden = lang !== "ja"; $("#foot-en").hidden = lang === "ja";
  $$('a[href^="about"]').forEach((x) => (x.href = x.getAttribute("href").replace(/about(-ja)?/, lang === "ja" ? "about-ja" : "about")));
  $("#fetched").textContent = t.data_line(st.meta.fetched); count(); pub();
}
const read = () => { const f = $("#ask"), d = $("[name=day]:checked"); return { date: f.date.value, start: f.start.value, home: f.home.value, who: f.who.value || "wheel", day: d?.value ?? null, ids: d ? days.find((x) => x.id === d.value).places : $$("[name=place]:checked").map((c) => c.value) }; };
const inRange = (d) => d >= pl.from && d <= pl.to;  // the dates the places were checked for
function pub() { const d = $("#ask").date.value, p = $("#pub"); if (!d) return; const ok = data.months.includes(d.slice(0, 7)); p.className = `pub${ok ? "" : " no"}`; p.textContent = !inRange(d) ? t.out_of_range : ok ? t.pub_yes(mText(d)) : t.pub_no(mText(d)); }
function count() { const n = $$("[name=place]:checked").length; $("#count").textContent = t.chosen(n); $$("[name=place]").forEach((c) => (c.disabled = !c.checked && n >= 5)); }
$("#ask").addEventListener("change", (e) => {
  if (e.target.name === "place") { $$("[name=day]").forEach((r) => (r.checked = false)); count(); }
  if (e.target.name === "day") { $$("[name=place]").forEach((c) => (c.checked = false)); count(); }
  if (e.target.name === "date") pub();
});

// ---------- result ----------
const level = (l) => (l >= 0 ? t.street : l > -1 ? t.half0 : Number.isInteger(l) ? t.floor(-l) : t.half(Math.floor(-l)));
const steps = (way) => `<ol class="path">${way.steps.map((s) => s.k === "lift" ? `<li class="lift">${LIFT(s.to < s.from)}<span>${t.lift_step(level(s.from), level(s.to))}</span></li>` : `<li>${s.k === "gate" ? t.gate_step : t.walk_step(s.m)}</li>`).join("")}</ol>`;
const lifts = (way) => way.steps.filter((x) => x.k === "lift").length;
const EXIT = { "中之橋口": "Nakanohashi" };  // named exits; the others are numbers and letters
const exit = (e) => esc(lang === "ja" ? e : EXIT[e] ?? e);
const low = (slug, e) => (startLevel(data.paths[slug].ways[e]) < 0 ? `<p class="box unknown">${t.below(exit(e))}</p>` : "");
const inside = (h, way) => `<details class="way"><summary><span>${h}<small>${t.lifts(lifts(way))}, ${t.path_min(way.min)}</small></span></summary>${steps(way)}<p class="note">${t.slope}</p></details>`;
const ride = (l) => `${low(l.from, l.in.entrance)}${inside(t.in_h(esc(sName(l.from)), exit(l.in.entrance)), l.in.way)}
  <p class="t">${l.change ? t.train(clock(l.dep), clock(l.change.arr), l.platform) : t.train(clock(l.dep), clock(l.arr), l.platform)}</p>
  ${l.change ? `${l.change.way.steps.length ? inside(t.change(clock(l.change.arr), l.change.to), l.change.way) : `<p>${t.change(clock(l.change.arr), l.change.to)}</p>`}<p class="t">${t.train(clock(l.change.dep), clock(l.arr), l.change.to)}</p>` : ""}
  ${inside(t.out_h2(esc(sName(l.to)), exit(l.out.entrance)), l.out.way)}${low(l.to, l.out.entrance)}`;
const priceText = (p) => (p.priceAdultYen === 0 ? t.free : p.priceAdultYen ? t.yen(p.priceAdultYen) : "");
function lastTrain(date, from, home) { const tr = dayTrains(tt, date); for (let m = 24 * 60 + 30; m > 17 * 60; m -= 5) { const l = leg(data, tr, date, from, home, m); if (l && l.leave === m) { let b = l; for (let k = m + 1; k < m + 5; k++) { const x = leg(data, tr, date, from, home, k); if (x && x.leave === k) b = x; } return b; } } return null; }

function show(ask, { focus = true } = {}) {
  const pace = PACE[ask.who] ?? 1, chosen = ask.ids.map((id) => byId.get(id)).filter(Boolean).map((p) => ({ ...p, stations: p.stations.map((s) => ({ ...s, walkMin: Math.ceil(s.walkMin * pace) })) }));
  const R = $("#result"); if (!chosen.length || !inRange(ask.date)) { R.innerHTML = inRange(ask.date) ? "" : `<p class="box">${t.out_of_range}</p>`; return; }
  const q = { date: ask.date, start: ask.start, home: ask.home, places: chosen }, plan = planDay(data, tt, q), { open, changes } = explain(data, tt, q, plan), known = data.months.includes(ask.date.slice(0, 7)), d = dText(ask.date);
  last = ask;
  const why = changes.map((c) => { const pn = c.place ? esc(name(c.place)) : ""; return `<p>${t.why[c.did](esc(sName(c.station)), c.closure.from ?? "", c.closure.to ?? "", d, pn, c.now ? esc(sName(c.now.station.id)) : "")}${c.closure.refs ? "" : ` ${t.unsure}`}</p>`; }).join("");
  const col = (h, p, mark) => `<div><h4>${h}</h4><ol>${p.stops.map((s, i) => `<li${mark && (open.stops[i]?.place.id !== s.place.id || Math.abs(open.stops[i].a - s.a) >= 10) ? ' class="moved"' : ""}><time>${clock(s.a)}</time>${esc(name(s.place))}</li>`).join("")}<li><time>${clock(p.end)}</time>${t.cmp_home}</li></ol></div>`;
  const status = changes.length ? `<div class="box closed"><h3>${ICON.closed}${t.changed_h}</h3>${why}<details open><summary>${t.compare}</summary><div class="cmp">${col(t.cmp_open, open)}${col(`${t.cmp_now}, ${d}`, plan, true)}</div></details></div>`
    : known ? `<div class="box ok"><h3>${ICON.ok}${t.clear_h}</h3><p>${t.clear_p}</p></div>` : `<div class="box unknown"><h3>${ICON.unknown}${t.st["not-published"]}</h3><p>${t.pub_no(mText(ask.date))}</p></div>`;
  const un = unlisted(data, [...plan.stops.map((s) => s.leg), plan.back].filter(Boolean)), unText = un.length ? `<p class="box unknown">${t.unlisted(un.map((x) => esc(sName(x))).join(", "))}</p>` : "";
  const lt = plan.back ? lastTrain(ask.date, plan.back.from, ask.home) : null;
  const li = plan.stops.map((s) => { const p = s.place, sc = data.paths[s.station.id].c; return `${s.leg ? `<li><h3><span class="t">${t.leave(clock(s.leg.leave), esc(sName(s.leg.from)))}</span></h3>${ride(s.leg)}</li>` : ""}
    <li class="stop"><h3>${esc(name(p))}</h3><p class="t">${t.until(clock(s.a), clock(s.b))}</p><p>${esc(lang === "ja" ? p.whyJa ?? "" : p.why)} ${priceText(p)}${p.hours ? "" : ` ${t.no_hours}`}</p>${p.closedNote ? `<p class="note">${esc(lang === "ja" ? p.closedNoteJa ?? p.closedNote : p.closedNote)}</p>` : ""}
    <p>${t.walk_place(s.walk)}</p><p class="state ${p.access.status === "step-free" ? "ok" : ""}">${p.access.status === "step-free" ? ICON.ok : ICON.unknown}<span>${t.acc[p.access.status]}</span></p>${p.access.note ? `<p>${esc(lang === "ja" ? p.access.noteJa ?? p.access.note : p.access.note)}</p>` : ""}
    <p class="links"><a href="https://www.google.com/maps/dir/?api=1&origin=${sc[1]},${sc[0]}&destination=${p.coords[1]},${p.coords[0]}&travelmode=walking" rel="noopener">${t.map}</a><a href="${esc(p.url)}" rel="noopener">${t.site}</a>${p.access.url && p.access.url !== p.url ? `<a href="${esc(p.access.url)}" rel="noopener">${t.acc_page}</a>` : ""}</p>
    ${s.lunch ? `<p class="t">${t.lunch(clock(s.lunch))}</p>` : ""}</li>`; }).join("");
  R.innerHTML = `<h2>${t.plan_h(d)}</h2>${plan.stops.length ? `<p>${t.sum(plan.stops.length, clock(plan.stops[0].leg?.leave ?? mins(ask.start)), clock(plan.end))}</p>` : `<p class="box">${t.none}</p>`}${plan.stops.length ? status + unText : ""}
    ${plan.out.length ? `<div class="box unknown"><h3>${ICON.unknown}${t.out_h}</h3>${plan.out.map((o) => `<p><b>${esc(name(o.place))}.</b> ${t.out[o.why]}</p>`).join("")}</div>` : ""}
    <ol class="day">${li}${plan.back ? `<li><h3><span class="t">${t.leave(clock(plan.back.leave), esc(sName(plan.back.from)))}</span></h3>${ride(plan.back)}</li>` : ""}${plan.stops.length ? `<li><h3>${t.home_h(clock(plan.end))}</h3>${lt ? `<p>${t.last(clock(lt.dep), esc(sName(lt.from)))}</p>` : ""}</li>` : ""}</ol>
    <div class="acts"><button type="button" class="plain" id="share">${t.share}</button><button type="button" class="plain" id="print">${t.print}</button></div>`;
  const u = new URLSearchParams({ date: ask.date, start: ask.start, home: ask.home, places: ask.ids.join(","), lang }); history.replaceState(null, "", `?${u}`);
  $("#print").onclick = () => print(); $("#share").onclick = async (e) => { try { await navigator.clipboard.writeText(location.href); e.target.textContent = t.copied; } catch { /* the address bar holds the same link */ } };
  if (focus) { R.focus({ preventScroll: true }); R.scrollIntoView(); }
}
$("#ask").addEventListener("submit", (e) => { e.preventDefault(); show(read()); });

// ---------- station check ----------
function check() {
  const g = $("#ask2"), s = st.all.find((x) => x.code === g.station.value), d = g.date.value, slug = Object.keys(data.paths).find((k) => data.paths[k].code === s.code), list = cl.closures.filter((c) => c.code === s.code && c.month === d.slice(0, 7)), on = list.filter((c) => c.date === d || !c.date), row = (c) => `<li><b>${c.date ? dText(c.date) : mText(d)}, ${c.from}-${c.to}.</b> ${c.lift ? `${esc(c.lift)}, ` : ""}${esc(c.floors)}, ${lang === "en" && c.whereEn ? `${esc(c.whereEn)} (<span lang="ja">${esc(c.where)}</span>)` : `<span lang="ja">${esc(c.where)}</span>`}. ${c.route == null ? "" : `${c.route ? t.on_route : t.off_route}.`}</li>`;
  const known = data.months.includes(d.slice(0, 7)), state = slug ? stationState(data, slug, d) : null;
  $("#result2").innerHTML = (state ? `<p class="state ${state === "ok" ? "ok" : state === "closed" ? "closed" : ""}">${ICON[state === "ok" ? "ok" : state === "closed" ? "closed" : "unknown"]}<span>${t.st[state]}</span></p>` : "")
    + (!known ? `<div class="box unknown"><h3>${ICON.unknown}${t.check_unknown(mText(d))}</h3></div>` : on.length ? `<div class="box closed"><h3>${ICON.closed}${esc(name(s))}</h3><ul>${on.map(row).join("")}</ul></div>` : `<div class="box"><p>${t.check_none(esc(name(s)), dText(d))}</p><p>${t.check_note}</p></div>`)
    + (known && list.length > on.length ? `<h3>${t.check_month(mText(d))}</h3><ul>${list.filter((c) => !on.includes(c)).map(row).join("")}</ul>` : "");
}
$("#ask2").addEventListener("submit", (e) => { e.preventDefault(); check(); });
$("#lang").addEventListener("click", () => { lang = lang === "ja" ? "en" : "ja"; t = T[lang]; fill(); if (last) show(last, { focus: false }); if ($("#result2").innerHTML) check(); });
fill(); if (qs.get("places")) show(read(), { focus: false });
