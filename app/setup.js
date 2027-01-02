// The setup window: a welcome, three questions, one at a time. The welcome is already in index.html and works before any data has loaded.
// Native radios and checkboxes in a form, so arrow keys, Space and Enter do what people expect. Focus moves to each question's heading, which starts with "Question 2 of 3".
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ACC = { "step-free": svg('<path d="M5 13l5 5L20 7"/>'), partly: svg('<path d="M5 12h14"/>'), "not-checked": svg('<path d="M8.500 9a3.500 3.500 0 117 0c0 2.500-3.500 2.500-3.500 5M12 18.500v.1"/>') };
const GROUPS = { view: ["view"], green: ["garden", "park"], temple: ["temple"], museum: ["museum", "other"], shop: ["shopping", "food"] };

/** on: { step(n), done(answers), example(), close() }. The caller keeps the browser history; this keeps the answers. */
export function makeSetup(d, { t, on }) {
  let a = t.ask; const $ = (s) => d.querySelector(s), A = { date: null, ids: [], home: "?", start: "10:00", gentle: false, slow: false, ramp: false }, q = $("#ask-q"), go = $("#ask-go"), say = $("#ask-say"), welcome = q.innerHTML;
  let c = null, step = 0, want = null, again = false, finger = false, turned = 0, picked = 0, silent = false;
  const button = (id, label, big) => `<button type="${big ? "submit" : "button"}" id="${id}" class="${big ? "big" : "wideb"}">${esc(label)}</button>`;
  const opt = (type, name, value, on_, label, small = "", cls = "", off = false) => `<label class="opt ${cls}"><input type="${type}" name="${name}" value="${esc(value)}"${on_ ? " checked" : ""}${off ? " disabled" : ""}><span>${label.html ?? esc(label)}${small}</span></label>`;
  const tell = (s, bad) => { say.className = bad ? "bad" : ""; if (say.textContent !== s) say.textContent = s; };

  // ---------- the questions ----------
  /** One month (two on a wide window) of native radio buttons: arrows go a day, up and down a week, over the end of a month too. The month is a menu, so any month of the year is one choice away. */
  const iso = (m, n) => `${m}-${String(n).padStart(2, "0")}`, monthsOf = () => [...new Set(c.dates.map((x) => x.slice(0, 7)))];
  let shownMonth = null; const two = matchMedia("(min-width: 900px)");
  function sheet(m) {
    const n = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate(), first = new Date(`${m}-01T00:00:00Z`).getUTCDay();
    return `<div class="month"><h3${two.matches ? "" : ' class="sr"'}>${esc(c.month(m))}</h3><div class="wd" aria-hidden="true">${c.weekdays.map((x) => `<i>${esc(x)}</i>`).join("")}</div><div class="cells">${Array.from({ length: n }, (_, i) => iso(m, i + 1)).map((x, i) => { const off = !c.dates.includes(x); const red = c.holiday(x), sun = new Date(`${x}T00:00:00Z`).getUTCDay() === 0; const cl = off ? 0 : c.planned(x); return `<label class="dayc${red || sun ? " red" : ""}${cl ? " cl" : ""}"${i ? "" : ` style="grid-column:${first + 1}"`}><input type="radio" name="day" value="${x}"${x === A.date ? " checked" : ""}${off ? " disabled" : ""} aria-label="${esc([c.dt(x), red].filter(Boolean).join(", "))}"><b aria-hidden="true">${i + 1}</b></label>`; }).join("")}</div>${hol(m)}${c.dates.some((x) => x.startsWith(m) && c.planned(x)) ? `<p class="clkey"><i aria-hidden="true"></i>${esc(a.cal.key)}</p>` : ""}</div>`;
  }
  /** The month's national holidays by name: trains then run the holiday timetable. */
  const hol = (m) => { const l = c.dates.filter((x) => x.startsWith(m) && c.holiday(x)); return l.length ? `<p class="hol">${l.map((x) => `<span><b>${+x.slice(8)}</b> ${esc(c.holiday(x))}</span>`).join("")}</p>` : ""; };
  function calendar(focus) {
    const all = monthsOf(), k = Math.max(0, Math.min(all.length - (two.matches ? 2 : 1), all.indexOf(shownMonth ?? A.date?.slice(0, 7) ?? all[0]))); shownMonth = all[k];
    const step_ = (id, n, label, path) => `<button type="button" id="${id}" aria-label="${esc(label)}"${all[k + n] && (n < 0 || k + (two.matches ? 1 : 0) + n < all.length) ? "" : " disabled"}>${svg(path)}</button>`;
    $("#cal").innerHTML = `<div class="calh">${step_("cal-prev", -1, a.cal.prev, '<path d="M15 5l-7 7 7 7"/>')}<label><span class="sr">${esc(a.cal.month)}</span><select id="cal-month">${all.map((m) => `<option value="${m}"${m === shownMonth ? " selected" : ""}>${esc(c.month(m))}</option>`).join("")}</select><b aria-hidden="true">${esc(c.month(shownMonth))}</b>${svg('<path d="M5 9l7 7 7-7"/>')}</label>${step_("cal-next", 1, a.cal.next, '<path d="M9 5l7 7-7 7"/>')}</div><div class="months" role="radiogroup" aria-labelledby="ask-h">${sheet(all[k])}${two.matches && all[k + 1] ? sheet(all[k + 1]) : ""}</div>`;
    if (focus) { const e = $(focus); (e && !e.disabled ? e : $("#cal-month")).focus({ preventScroll: true }); } dayNote();
  }
  function day() { shownMonth = null; q.insertAdjacentHTML("beforeend", '<div id="cal"></div>'); calendar(); }
  const turnMonth = (n, focus) => { const all = monthsOf(), k = all.indexOf(shownMonth) + n; if (all[k]) { shownMonth = all[k]; calendar(focus); } };
  two.addEventListener("change", () => { if (step === 1) calendar(); });
  function dayKey(e) {
    const by = { ArrowRight: 1, ArrowDown: 7, ArrowLeft: -1, ArrowUp: -7 }[e.key]; if (e.target.name !== "day" || !by) return;
    e.preventDefault(); const to = c.dates[c.dates.indexOf(e.target.value) + by]; if (!to) return; A.date = to; if (!$(`[value="${to}"]`)) shownMonth = to.slice(0, 7); calendar(`[value="${to}"]`);
  }
  const dayNote = () => { on.keep(); tell(A.date && !c.known(A.date) ? a.unknown({ mo: c.month(A.date) }) : c.weekdays_only((A.date ?? shownMonth ?? "").slice(0, 7)) ? a.weekdays({ mo: c.month(A.date ?? shownMonth) }) : ""); };
  /** Pictures first: a card per place. The name and the reasons are text under the picture, so they can be read, enlarged and translated. */
  let only = "all", free = true;
  function places() {
    const rank = { "step-free": 0, partly: 1, "not-checked": 2 }, eager = 4; let n = 0;
    const card = (p) => { const shut = A.date && c.shut(p, A.date), on_ = A.ids.includes(p.id), i = c.pic(p.id); return `<label class="card${shut ? " shut" : ""}" data-g="${Object.keys(GROUPS).find((g) => GROUPS[g].includes(p.type))}" data-a="${p.access.status}"${n < 0 ? " hidden" : ""}><input type="checkbox" name="place" value="${p.id}"${on_ ? " checked" : ""}${shut && !on_ ? " disabled" : ""}><span class="pic"${i ? ` style="background-color:${i.c}"` : ""}>${i ? `<picture><source type="image/avif" srcset="${i.at}-400.avif 400w, ${i.at}-800.avif 800w" sizes="(min-width: 1000px) 290px, (min-width: 640px) 33vw, 50vw"><img src="${i.at}-400.webp" srcset="${i.at}-400.webp 400w, ${i.at}-800.webp 800w" sizes="(min-width: 1000px) 290px, (min-width: 640px) 33vw, 50vw" width="400" height="300" alt="" decoding="async"${n++ < eager ? "" : ' loading="lazy"'}></picture>` : ""}<i class="tick">${ACC["step-free"]}</i>${shut ? `<span class="cant">${svg('<circle cx="12" cy="12" r="9"/><path d="M5.700 5.700l12.600 12.600"/>')}${esc(a.cant({ d: c.dt(A.date) }))}</span>` : ""}</span><span class="txt"><b>${esc(c.nm(p))}</b><small class="why">${esc(c.why(p))}</small><small class="acc ${p.access.status}">${ACC[p.access.status]}<span>${esc(c.acc(p))}</span></small>${c.tooSteep.includes(p.id) ? `<small class="hill">${esc(a.steep)}</small>` : ""}${shut ? `<small class="no">${esc(shut)}</small>` : ""}</span></label>`; };
    const kinds = Object.values(GROUPS), cant = (p) => (A.date && c.shut(p, A.date) ? 1 : 0), all = [...c.places].sort((x, y) => cant(x) - cant(y) || rank[x.access.status] - rank[y.access.status] || kinds.findIndex((k) => k.includes(x.type)) - kinds.findIndex((k) => k.includes(y.type)));
    q.insertAdjacentHTML("beforeend", `<div class="chips"><div><label class="only"><input type="checkbox" id="free"${free ? " checked" : ""}><span>${ACC["step-free"]}${esc(a.free)}</span></label><div role="radiogroup" aria-label="${esc(a.filter)}">${[["all", a.all], ...Object.entries(a.groups)].map(([k, x]) => `<label><input type="radio" name="kind" value="${k}"${k === only ? " checked" : ""}><span>${esc(x)}</span></label>`).join("")}</div></div></div>${button("pickme", a.pick_me)}<div class="cards">${all.map(card).join("")}</div><p id="nofree" class="help" hidden>${esc(a.no_free)}</p>${button("showall", "")}<p class="help">${esc(a.missing)} <a href="${a.missing_url}">${esc(a.missing_link)}</a></p>`); sift(); count();
  }
  /** At first the places with a confirmed step-free way in: thirty pictures at once are too many to choose from. That choice holds for every kind of place, until it is taken off. */
  function sift() {
    const l = [...q.querySelectorAll(".card")], mine = l.filter((e) => only === "all" || e.dataset.g === only), seen = mine.filter((e) => !free || e.dataset.a === "step-free"); for (const e of l) e.hidden = !seen.includes(e);
    const b = $("#showall"); b.hidden = seen.length === l.length; b.textContent = free ? a.show_more({ n: mine.length }) : a.show_all({ n: l.length }); $("#nofree").hidden = seen.length > 0;
  }
  const thumbs = () => { $("#ask-got").innerHTML = step !== 2 ? "" : A.ids.map((i) => { const p = c.places.find((x) => x.id === i), im = c.pic(i); return `<button type="button" data-drop="${i}" aria-label="${esc(a.drop({ p: c.nm(p) }))}">${im ? `<img src="${im.at}-400.webp" width="52" height="52" alt="">` : `<b>${esc(c.nm(p).slice(0, 2))}</b>`}${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`; }).join(""); };
  const count = () => { on.keep(); thumbs(); tell(A.ids.length ? a.count({ n: A.ids.length, places: A.ids.map((i) => c.nm(c.places.find((p) => p.id === i))) }) : a.count0); };
  // The hotel on a map: the tap picks the closest of the stations below. Nothing about it is stored or sent.
  let hotel = null, hotelAt = null;
  const near = (o) => { const text = a.hotel.near({ s: c.sn(o.slug), e: o.e, m: o.m }); $("#ht-say").textContent = o.m > 2000 ? `${text} ${a.hotel.far}` : text; };
  async function openHotel() {
    const box = $("#hotel"), b = $("#ht-open"); if (!box.hidden) { box.hidden = true; b.setAttribute("aria-expanded", "false"); hotel?.stop(); hotel = null; return; }
    box.hidden = false; b.setAttribute("aria-expanded", "true"); $("#ht-say").textContent = a.wait;
    try { hotel?.stop(); hotel = null; const h = await c.hotel($("#ht-map"), { at: hotelAt, t: a.hotel, pick: (o) => { hotelAt = A.at = o.at; A.home = o.slug; const r = $(`[name=home][value="${o.slug}"]`); if (r) r.checked = true; on.keep(); near(o); } }); if (box.isConnected && !box.hidden) { hotel = h; $("#ht-say").textContent = ""; if (h.near) near(h.near); box.scrollIntoView({ block: "nearest" }); } else h.stop(); }
    catch { if (box.isConnected) $("#ht-say").textContent = a.hotel.fail; }
  }
  /** "Use my location": the same map, with the point where the device says you are. */
  async function findHere() {
    if ($("#hotel").hidden) await openHotel(); const say_ = (x) => { if ($("#ht-say")) $("#ht-say").textContent = x; }; if (!hotel) return; if (!navigator.geolocation) { say_(c.find.fail); return; } say_(a.wait);
    navigator.geolocation.getCurrentPosition(({ coords: p }) => { if (hotel && !hotel.go([p.longitude, p.latitude])) say_(c.find.out); }, (e) => say_(e.code === 1 ? c.find.denied : c.find.fail), { enableHighAccuracy: true, timeout: 15e3, maximumAge: 6e4 });
  }
  function stay() {
    hotelAt = A.at ?? null;
    q.insertAdjacentHTML("beforeend", `<button type="button" id="ht-open" class="wideb" aria-expanded="false" aria-controls="hotel">${esc(a.hotel.open)}</button><div class="htrow"><button type="button" id="ht-find" class="wideb">${esc(c.find.use)}</button></div><div id="hotel" hidden><p class="help">${esc(a.hotel.tip)}</p><div id="ht-box"><div id="ht-map"></div><div class="ht-z"><button type="button" data-hz="1" aria-label="${esc(a.hotel.zin)}">${svg('<path d="M12 5v14M5 12h14"/>')}</button><button type="button" data-hz="-1" aria-label="${esc(a.hotel.zout)}">${svg('<path d="M5 12h14"/>')}</button></div></div><p class="credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p><p id="ht-say" role="status"></p><p class="help">${esc(a.hotel.keep)}</p></div><div class="homes" role="radiogroup" aria-labelledby="ask-h">${opt("radio", "home", "?", A.home === "?", a.dont, `<small>${esc(a.dont_more({ s: c.sn(c.home) }))}</small>`, "all")}${c.homes.map((s) => { const x = A.date && c.closed(s, A.date); return opt("radio", "home", s, A.home === s, c.sn(s), `${a.near[s] ? `<small>${esc(a.near[s])}</small>` : ""}${x ? `<small class="no">${esc(a.closed(x))}</small>` : ""}`); }).join("")}</div>
      <label class="leave">${esc(a.time)}<select id="leave">${[...new Set([...c.times, A.start])].sort().map((x) => `<option${x === A.start ? " selected" : ""}>${x}</option>`).join("")}</select></label><div class="gentle">${["slow", "ramp", "gentle"].map((k) => `<label class="opt"><input type="checkbox" id="${k}"${A[k] ? " checked" : ""}><span>${esc(a[k])}<small>${esc(a[`${k}_note`])}</small></span></label>`).join("")}</div>${c.noShinjuku ? `<p class="help">${esc(a.no_shinjuku)}</p>` : ""}`); steepNote();
  }
  /** Said before the visitor chooses: which of their places the tick takes away. */
  const steepNote = () => { const l = A.gentle ? A.ids.filter((i) => c.tooSteep.includes(i)) : []; tell(A.gentle && l.length ? a.gentle_out({ places: l.map((i) => c.nm(c.places.find((p) => p.id === i))) }) : "", A.gentle && l.length); };
  function show(n, { focus = true } = {}) {
    hotel?.stop(); hotel = null; step = n; $("#ask-got").innerHTML = ""; d.dataset.step = n; $("#ask-n").hidden = !n; $("#ask-n").innerHTML = n ? [1, 2, 3].map((x) => `<i${x <= n ? ' class="on"' : ""}></i>`).join("") : "";
    if (!n) { go.classList.remove("three"); if (!q.querySelector(".lift")) q.innerHTML = welcome; words(); go.innerHTML = `${button("ask-next", a.plan, true)}${button("ask-ex", a.example)}`; tell(""); }
    else { q.innerHTML = `<div class="qh"><h2 id="ask-h" tabindex="-1"><small>${esc(a.n({ n, of: 3 }))}</small> ${esc([a.day_h, a.see_h, a.stay_h][n - 1])}</h2><p class="help">${esc([a.day_tip({ a: c.dt(c.dates[0]), b: c.dt(c.dates.at(-1)) }), a.see_tip, a.stay_tip][n - 1])}</p></div>`; go.innerHTML = `${button("ask-back", a.back)}${again && n < 3 ? button("ask-done", a.show) : ""}${button("ask-next", n === 3 ? a.show : a.next, true)}`; go.classList.toggle("three", again && n < 3); [day, places, stay][n - 1](); }
    q.scrollTop = d.scrollTop = 0; if (focus) $("#ask-h").focus({ preventScroll: true });
  }
  const words = () => { for (const e of q.querySelectorAll("[data-t]")) e.textContent = e.dataset.t.split(".").reduce((o, k) => o?.[k], t); };

  // ---------- moving between them ----------
  const turn = (n) => { turned = performance.now(); show(n); on.step(n); };
  function next() {
    if (!step) { if (!c) return wait("plan"); return turn(1); }
    if (missing()) return;
    if (step < 3) turn(step + 1); else finish();
  }
  const finish = () => { hide(); on.done({ ...A, home: A.home === "?" ? c.home : A.home }); };
  /** Says what is not answered yet. */
  function missing() {
    if (step === 1 && !A.date) { tell(a.need_day, true); $("[name=day]:enabled").focus(); return true; }
    if (step === 2 && !A.ids.length) { tell(a.need_place, true); $("#pickme").focus(); return true; }
    return false;
  }
  function example() { if (!c) return wait("example"); hide(); on.example(); }
  function wait(w) { want = w; $(w === "plan" ? "#ask-next" : "#ask-ex").textContent = a.wait; tell(a.wait); }
  const hide = () => { hotel?.stop(); hotel = null; if (!d.open) return; silent = true; d.close(); };
  d.addEventListener("close", () => { if (silent) silent = false; else on.close(); });
  $("form").addEventListener("submit", (e) => { e.preventDefault(); next(); });
  d.addEventListener("keydown", dayKey); d.addEventListener("pointerup", () => { finger = true; }); d.addEventListener("keydown", () => { finger = false; });
  // A double tap must not answer the next question too.
  d.addEventListener("click", (e) => { if (finger && turned && performance.now() - turned < 350 && e.target.closest("#ask-end")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  d.addEventListener("click", ({ target: e }) => {
    if (e.closest("#cal-prev")) turnMonth(-1, "#cal-prev"); else if (e.closest("#cal-next")) turnMonth(1, "#cal-next"); else if (e.closest("#ask-x")) d.close(); else if (e.closest("#ask-back")) { if (step === 1 && again) d.close(); else turn(step - 1); } else if (e.closest("#ask-ex")) example(); else if (e.closest("#ht-open")) openHotel(); else if (e.closest("#ht-find")) findHere(); else if (e.closest("[data-hz]")) hotel?.zoom(+e.closest("[data-hz]").dataset.hz); else if (e.closest("#ask-done")) { if (!missing()) finish(); }
    else if (e.closest("#showall")) { const more = [...q.querySelectorAll(".card[hidden]")][0]; if (free) $("#free").checked = free = false; else { only = "all"; $("[name=kind][value=all]").checked = true; } sift(); (more?.hidden === false ? more : q.querySelector(".card:not([hidden])")).querySelector("input").focus({ preventScroll: true }); } else if (e.closest("[data-drop]")) { const id = e.closest("[data-drop]").dataset.drop; A.ids = A.ids.filter((x) => x !== id); $(`[name=place][value="${id}"]`).checked = false; count(); ($("#ask-got button") ?? $("#pickme")).focus({ preventScroll: true }); } else if (e.closest("#pickme")) { const x = c.pick(A.date, picked++); if (x) { A.ids = [...x.ids]; for (const i of d.querySelectorAll("[name=place]")) i.checked = A.ids.includes(i.value); on.keep(); thumbs(); tell(a.picked({ p: x.name })); } else tell(a.pick_none, true); }
  });
  d.addEventListener("change", ({ target: e }) => {
    if (e.name === "day") { A.date = e.value; dayNote(); } else if (e.id === "cal-month") { shownMonth = e.value; calendar("#cal-month"); }
    else if (e.name === "kind") { only = e.value; sift(); } else if (e.id === "free") { free = e.checked; sift(); }
    else if (e.name === "place") { if (e.checked && A.ids.length >= 5) { e.checked = false; tell(a.full, true); return; } A.ids = e.checked ? [...A.ids, e.value] : A.ids.filter((x) => x !== e.value); count(); }
    else if (e.name === "home") { A.home = e.value; A.at = null; } else if (e.id === "leave") A.start = e.value; else if (e.id === "gentle") { A.gentle = e.checked; steepNote(); } else if (e.id === "slow" || e.id === "ramp") A[e.id] = e.checked;
  });
  const open = (n, o = {}, mine = false) => { again = mine; for (const k of ["gentle", "slow", "ramp"]) if (o[k] != null) A[k] = o[k]; for (const k of ["date", "ids", "start"]) if (o[k]) A[k] = k === "ids" ? [...o[k]] : o[k]; if (o.home && !(A.home === "?" && o.home === c?.home)) A.home = o.home; if (!d.matches(":modal")) { d.removeAttribute("open"); d.showModal(); } show(n); };
  return {
    open, hide, wait, get step() { return step; }, get answers() { return { ...A, ids: [...A.ids] }; },
    /** Another language: the same question, the same answers, the same place on the page. */
    words(t_) { t = t_; a = t.ask; if (!d.open) return; const y = q.scrollTop, y2 = d.scrollTop; show(step, { focus: false }); q.scrollTop = y; d.scrollTop = y2; $("#ask-lang").focus({ preventScroll: true }); },
    /** The data is here: whoever already tapped goes on now. */
    data(x) { c = x; if (want === "plan") turn(1); else if (want === "example") example(); want = null; },
    fail(text, again) { if (!d.open) return; q.innerHTML = `<h2 id="ask-h" tabindex="-1">${esc(text)}</h2>`; go.innerHTML = button("ask-again", again); $("#ask-again").onclick = () => location.reload(); $("#ask-h").focus(); },
  };
}
