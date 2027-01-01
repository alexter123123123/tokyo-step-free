// The directions one step at a time, for someone whose hands are on the wheels or on a stroller: large words, two buttons, a screen that stays on, and a voice for whoever wants it.
// Every step has a picture made from the data (sights.js), what to do in order, and what is good to know. A picture moves once, for less than five seconds.
// It never speaks by itself, never moves on by itself and doesn't follow anybody's position. Blind visitors have their own screen reader; this is not a replacement for it.
import { loc } from "./langs.js";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** What a voice should say: units in words, times the way people say them. */
export function spoken(s, lang) {
  if (lang === "ja") return s.replace(/(\d{1,2}):(\d\d)/g, (_, h, m) => `${+h}時${+m ? `${+m}分` : ""}`).replace(/(\d)\s?km\b/g, "$1キロ").replace(/(\d)\s?m\b/g, "$1メートル").replace(/(\d)%/g, "$1パーセント").replace(/～/g, "から");
  if (lang !== "en") return s;
  return s.replace(/(\d) km\b/g, "$1 kilometers").replace(/(\d) m\b/g, "$1 meters").replace(/(\d) min\b/g, "$1 minutes").replace(/(\d)%/g, "$1 percent").replace(/\bexit ([A-Z])(\d)/g, "exit $1 $2").replace(/\b0(\d):(\d\d)/g, "$1:$2");
}
/** One sentence at a time, so Chrome's 15-second limit is never reached; stop means cancel, because Android can't pause. Only voices stored on the device: others would send the trip to a company's server. */
export function speaker(lang, { onStep, onState }) {
  const S = globalThis.speechSynthesis, nav = navigator, apple = /iPhone|iPad|Macintosh/.test(nav.userAgent), desk = nav.userAgentData && !nav.userAgentData.mobile, base = lang.slice(0, 2), of = (v) => v.lang.toLowerCase().replace("_", "-");
  let run = 0, i = 0, list = [], keep = null, timer = 0;
  const pick = () => { const all = S.getVoices(), mine = all.filter((v) => of(v).startsWith(base)), local = mine.filter((v) => v.localService); return { voice: local.find((v) => of(v) === lang.toLowerCase()) ?? local[0] ?? null, refuse: (mine.length && !local.length) || (all.length && !mine.length && !apple) || (desk && !all.length) }; };  // an iPhone may hide its Japanese voice and still speak it
  const stop = (state = "stopped") => { run++; clearTimeout(timer); keep = null; S?.cancel(); onState(state); };
  function next(id) {
    if (id !== run) return; if (i >= list.length) return stop("done"); const p = pick(); if (p.refuse) return stop("none");
    const u = keep = new SpeechSynthesisUtterance(list[i]); u.lang = lang; if (p.voice) u.voice = p.voice; u.rate = .95; const step = () => { clearTimeout(timer); if (id === run) { i++; next(id); } };
    timer = setTimeout(() => id === run && stop("silent"), 4000); u.onstart = () => { if (id !== run) return; clearTimeout(timer); onStep(i); timer = setTimeout(step, 4000 + list[i].length * (base === "ja" ? 350 : 150)); }; u.onend = step; u.onerror = () => { if (id === run) stop("silent"); }; S.speak(u);
  }
  S?.getVoices(); return { ok: !!S, stop, play(sentences) { if (S.speaking || S.pending) S.cancel(); clearTimeout(timer); list = sentences; i = 0; onState("on"); next(++run); } };
}

/** One step in words and pictures: what to do and the facts, the picture, then the way in order and what is good to know. With `no` it is a step on paper: numbered and closed. */
export function stepParts(s, sight, no = 0) {
  const v = s.see, how = v ? sight.lines(v) : [], line = (x) => `<p data-say${x.bad ? ' class="bad"' : ""}>${esc(x.s)}</p>`;
  return `<div class="lead">${no ? `<h2><b>${no}</b>${esc(s.h)}</h2>` : `<h2 id="g-h" tabindex="-1" data-say>${esc(s.h)}</h2>`}${s.facts?.length ? `<dl class="facts" data-say="${esc(s.sum)}">${s.facts.map(([a, b, bad]) => `<div${bad ? ' class="bad"' : ""}><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}${s.lines.filter((x) => x.bad).map(line).join("")}</div>
      ${v ? `<div class="see">${sight.html(v)}</div>` : ""}
      <div class="tell">${how.length ? `<ol class="how">${how.map((x) => `<li data-say="${esc([x.h, x.s].filter(Boolean).join(". "))}"${x.at == null ? "" : ` data-at="${x.at}"`}>${x.icon ?? ""}<span>${x.h ? `<b>${esc(x.h)}</b>` : ""}${esc(x.s)}</span></li>`).join("")}</ol>` : ""}${s.lines.filter((x) => !x.bad).map(line).join("")}${v ? sight.after(v) : ""}${s.more ?? ""}${no ? "</div>" : ""}`;
}

/** steps: [{ h, to, facts: [[label, value]], sum, lines: [{ s, bad }], see, more, slug, card }]: `sum` is what the voice says for the facts, `see` the picture, `more` ready HTML under the words. on: { card(step), closed(step) -> html, act(button), left(i) }. Returns { close }. */
export function guide(d, { t, lang, steps, at = 0, on, icon, sight, drop }) {
  const g = t.guide; let i = Math.min(at, steps.length - 1), listening = false, awake = null, voice = null, pic = null;
  const $ = (s) => d.querySelector(s), words = () => [...d.querySelectorAll("[data-say]")].map((e) => e.dataset.say || e.textContent);
  const say = () => voice.play(words().map((x) => spoken(x, lang)));
  voice = speaker(loc(lang).split("-u-")[0], { onStep: (k) => { d.querySelectorAll("[data-say]").forEach((e, n) => e.classList.toggle("on", n === k)); }, onState: (s) => { if (s !== "on") for (const e of d.querySelectorAll("[data-say].on")) e.classList.remove("on"); if (s === "none" || s === "silent") listening = false; if (s === "stopped") return; const b = $("#g-say"); if (b) { b.setAttribute("aria-pressed", listening); b.lastElementChild.textContent = listening ? g.stop : g.listen; $("#g-note").textContent = s === "none" ? g.none : s === "silent" ? g.silent : listening ? g.hint : ""; } } });
  async function light() { try { if (!awake && document.visibilityState === "visible") { awake = await navigator.wakeLock.request("screen"); awake.addEventListener("release", () => { awake = null; }); if (!d.open) awake.release(); else if ($("#g-on")) $("#g-on").hidden = false; } } catch { /* not every phone can: then nothing is promised */ } }
  function show(focus) {
    pic?.stop(); pic = null; const s = steps[i], last = i === steps.length - 1, v = s.see;
    d.innerHTML = `<header><p id="g-n">${esc(g.n({ n: i + 1, of: steps.length }))}${s.to ? `<small>${esc(s.to)}</small>` : ""}</p><button type="button" id="g-x"><span>${esc(t.close)}</span>${icon.x}</button></header><div class="bar_" aria-hidden="true"><i style="transform:scaleX(${(i + 1) / steps.length})"></i></div>
      <div class="body${v ? ` see-${v.k}_` : ""}">${stepParts(s, sight)}
      <div class="help">${voice.ok ? `<button type="button" id="g-say" aria-pressed="${listening}">${icon.sound}<span>${esc(listening ? g.stop : g.listen)}</span></button>` : ""}${s.card ? `<button type="button" id="g-card">${icon.card}<span>${esc(g.staff)}</span></button>` : ""}${s.slug ? `<button type="button" id="g-shut" aria-expanded="false">${icon.x}<span>${esc(g.shut)}</span></button>` : ""}</div><p class="fine" id="g-note">${esc(listening ? g.hint : "")}</p><div id="g-help" hidden></div><p class="fine" id="g-on"${awake ? "" : " hidden"}>${esc(g.awake)}</p></div></div>
      <footer><button type="button" id="g-back"${i ? "" : " disabled"}>${esc(t.ask.back)}</button><button type="button" id="g-next">${esc(last ? g.finish : t.ask.next)}</button></footer>`;
    if (focus) $("#g-h").focus({ preventScroll: true }); d.scrollTop = 0; if (v) pic = sight.mount($(".see"), v);
  }
  const go = (n) => { voice.stop(); i = n; on.left(i); show(true); if (listening) say(); };
  d.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.again != null) pic?.again(); else if (b.id === "g-x") d.close(); else if (b.id === "g-back") go(i - 1); else if (b.id === "g-next") { if (i === steps.length - 1) { on.left(0); d.close(); } else go(i + 1); }
    else if (b.id === "g-say") { listening = !listening; b.setAttribute("aria-pressed", listening); b.lastElementChild.textContent = listening ? g.stop : g.listen; if (listening) say(); else { voice.stop(); $("#g-note").textContent = ""; } }
    else if (b.id === "g-card") { voice.stop(); listening = false; on.card(steps[i]); } else if (b.id === "g-shut") { const h = $("#g-help"), open = h.hidden; h.hidden = !open; b.setAttribute("aria-expanded", open); if (open) { h.innerHTML = on.closed(steps[i]); h.scrollIntoView({ block: "nearest" }); } } else on.act(b);
  };
  const back = () => light(); document.addEventListener("visibilitychange", back); addEventListener("pagehide", () => voice.stop(), { once: true });
  d.onclose = () => { voice.stop(); pic?.stop(); drop(); awake?.release(); document.removeEventListener("visibilitychange", back); on.closed_?.(); };
  d.showModal(); show(false); $("#g-h").focus({ preventScroll: true }); light(); return { close: () => d.close() };
}
