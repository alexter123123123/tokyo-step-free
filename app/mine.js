// "Your stations" on the closures page: someone picks the stations they use, sees the days an elevator closes there, and saves those days to their calendar.
// The choice stays on the device. The calendar file is made here, in the browser.
import { F, glue, orig, pre } from "./langs.js";
import { T, day, month } from "./text.js";
import { liftWords } from "./words.js";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const slugOf = (en) => en.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** One entry per station name, with every line's code: someone at Daimon needs both lines. Stations outside Toei's list are left out, because silence there says nothing. */
export function names(all) { const by = new Map(); for (const s of all) if (!s.other) { const k = slugOf(orig(s, "en")), g = by.get(k) ?? { slug: k, en: s.en, ja: s.ja, codes: [] }; g.codes.push(s.code); by.set(k, g); } return by; }
/** Closures from a day on at the chosen stations, by date: one entry per station, day and hours, with every elevator in `lifts`. */
export const upcoming = (closures, by, slugs, from) => { const days = new Map(); for (const c of each(closures, by, slugs, from)) { const k = `${c.slug} ${c.date} ${c.from} ${c.to}`; (days.get(k) ?? days.set(k, { slug: c.slug, date: c.date, from: c.from, to: c.to, lifts: [] }).get(k)).lifts.push(c); } return [...days.values()]; };
const each = (closures, by, slugs, from) => slugs.flatMap((k) => closures.filter((c) => c.date && c.date >= from && by.get(k)?.codes.includes(c.code)).map((c) => ({ ...c, slug: k }))).sort((a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from) || a.code.localeCompare(b.code));

const bytes = new TextEncoder(), text = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
/** Calendar lines may hold 75 bytes; the rest goes on, with a space in front. A Japanese character is 3 bytes and is never cut. */
const fold = (l) => { const out = []; let x = "", n = 0; for (const c of l) { const b = bytes.encode(c).length; if (n + b > 74) { out.push(x); x = " "; n = 1; } x += c; n += b; } out.push(x); return out.join("\r\n"); };
const utc = (d, hm) => new Date(`${d}T${hm}:00+09:00`).toISOString().replace(/[-:]|\.\d+/g, "");
/** The closures as an iCalendar file, with a reminder the day before. The same closure keeps its number, so saving again doesn't double it in most calendars. */
export function calendar(list, by, lang, now = new Date()) {
  const t = T[lang].my, stamp = now.toISOString().replace(/[-:]|\.\d+/g, ""), ev = list.flatMap((c) => { const s = by.get(c.slug)[F(lang)], h = t.event({ s }); return ["BEGIN:VEVENT", `UID:${c.slug}-${c.date}-${c.from.replace(":", "")}@tokyostepfree.com`, `DTSTAMP:${stamp}`, `DTSTART:${utc(c.date, c.from)}`, `DTEND:${utc(c.date, c.to)}`, `SUMMARY:${text(h)}`, `DESCRIPTION:${text(`${c.lifts.map((x) => liftWords(x, lang)).join("\n")}\n${t.event_note}\nhttps://tokyostepfree.com${pre(lang)}/closures/`)}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(h)}`, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT"]; });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tokyo Step-Free//Elevator closures//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}

export function mountMine(root, { all, closures, months, lang, now, page }) {
  const t = T[lang].my, by = names(all), q = (x) => root.querySelector(x), store = (v) => { try { if (v) localStorage.setItem("mine", JSON.stringify(v)); return JSON.parse(localStorage.getItem("mine") ?? "[]"); } catch { return v ?? []; } };
  let mine = store(); mine = (Array.isArray(mine) ? mine : []).filter((k) => by.has(k));
  const sel = q("select"), last = months.at(-1), coll = new Intl.Collator(lang);
  sel.innerHTML = `<option value="">${esc(t.choose)}</option>${[...by.values()].sort((a, b) => (lang === "ja" ? a.codes[0].localeCompare(b.codes[0]) : coll.compare(a.en, b.en))).map((g) => `<option value="${g.slug}">${esc(g[F(lang)])} (${g.codes.join(", ")})</option>`).join("")}`;
  const draw = () => {
    const l = upcoming(closures, by, mine, now);
    q("[data-out]").innerHTML = mine.map((k) => { const g = by.get(k), c = l.filter((x) => x.slug === k); return `<li><div><h3><a href="${page(k)}">${esc(g[F(lang)])}</a></h3><button type="button" data-rm="${k}" aria-label="${esc(t.rm({ s: g[F(lang)] }))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>${c.length ? `<ul class="days_">${c.map((x) => `<li><strong>${esc(day(lang, x.date))}</strong> <span>${esc(glue(lang).to(x.from, x.to))}</span>${x.lifts.map((y) => `<small>${esc(liftWords(y, lang))}${g.codes.length > 1 ? ` (${y.code})` : ""}</small>`).join("")}</li>`).join("")}</ul>` : `<p>${esc(t.none({ mo: month(lang, last) }))}</p>`}</li>`; }).join("");
    const b = q("[data-cal]"); b.hidden = !l.length; b.textContent = t.save({ n: l.length }); for (const o of sel.options) o.disabled = mine.includes(o.value); return l;
  };
  const say = (x) => { const e = document.getElementById("say"); if (e) e.textContent = x; };
  const add = (k) => { if (!by.has(k) || mine.includes(k)) return; mine = store([...mine, k]); const l = draw().filter((c) => c.slug === k); say(`${by.get(k)[F(lang)]}: ${l.length ? t.count({ n: l.length }) : t.none({ mo: month(lang, last) })}`); };
  // the keyboard changes a select on every arrow key, so it adds only on Enter or the button
  q("form").addEventListener("submit", (e) => { e.preventDefault(); if (!sel.value) { sel.focus(); return; } add(sel.value); sel.value = ""; sel.focus(); });
  q("[data-out]").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; const k = b.dataset.rm; mine = store(mine.filter((x) => x !== k)); draw(); say(t.gone({ s: by.get(k)[F(lang)] })); sel.focus(); });
  q("[data-cal]").addEventListener("click", () => { const l = upcoming(closures, by, mine, now), a = document.createElement("a"), u = URL.createObjectURL(new Blob([calendar(l, by, lang)], { type: "text/calendar;charset=utf-8" })); a.href = u; a.download = "tokyo-elevators.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); say(t.saved); });
  const wanted = () => { const k = new URLSearchParams(location.hash.slice(1)).get("my"); if (k === null) return; add(k); history.replaceState(null, "", location.pathname); root.scrollIntoView(); };
  addEventListener("hashchange", wanted); draw(); root.hidden = false; wanted();
}
