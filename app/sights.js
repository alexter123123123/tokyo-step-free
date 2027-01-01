// The pictures in the step-by-step directions (guide.js): the way through a station, the train, the street, the place. Everything shown comes from the data; nothing is invented.
//   const s = sights({ lang, t, shapes, all, tiles })     t = words.guide; shapes = data/shapes.json; all = every station of the network
//   s.html(see) -> string     s.mount(box, see) -> stop()     s.lines(see) -> the same in words, numbered as in the picture
import { cutaway, describe, play } from "./cutaway.js";
import { style, glyphs } from "./basemap.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, K = 111320;
const plat = (p) => String(p).replace(/^A(?=\d)/, "");
const RUN = 4800;  // no picture moves for longer than five seconds by itself

/** The stations of the Oedo Line a train passes from a to b, both included, starting toward `next` when it is known. Its track is one line: Tochomae, 1 to 27, Tochomae again, 29 to 38. */
export function ride(all, a, b, next, line = "E") {
  const by = new Map(all.filter((s) => s.line === line).map((s) => [+s.code.slice(2), s])), seq = (line === "E" ? [28] : []).concat( Array.from({ length: 38 }, (_, i) => i + 1)).map((n) => by.get(n)), out = [];
  seq.forEach((x, i) => { if (x?.en !== a) return; for (const d of [1, -1]) { if (next && seq[i + d]?.en !== next) continue; const l = [x]; for (let j = i + d; seq[j]; j += d) { l.push(seq[j]); if (seq[j].en === b) { out.push(l); break; } } } });
  return out.sort((x, y) => x.length - y.length)[0] ?? [];
}
const flat = (l) => { const f = Math.cos(l[0][1] * Math.PI / 180); return l.map((c) => [(c[0] - l[0][0]) * K * f, (c[1] - l[0][1]) * K]); };
/** Keeps the corners a person would call a corner: small zigzags at a curb or a crossing are straightened. */
function simple(p, tol) {
  if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0, at = 0;
  p.slice(1, -1).forEach((q, i) => { const d = L < 1.5 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (d > far) { far = d; at = i + 1; } });
  return far > tol ? [...simple(p.slice(0, at + 1), tol).slice(0, -1), ...simple(p.slice(at), tol)] : [a, b];
}
/** The street way as turns: [{ k: "go" | "left" | "right", m, dir? }], metres rounded to 10. The first part has a compass direction instead of a turn. */
export function turns(line) {
  if (!line || line.length < 2) return []; const p = simple(flat(line), 14), S = [], deg = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI, d8 = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  for (let i = 1; i < p.length; i++) { const h = deg(p[i - 1], p[i]), m = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), z = S.at(-1); if (!z) { S.push({ k: "go", m, h, dir: d8[(Math.round(h / 45) + 8) % 8] }); continue; } const x = ((h - z.h + 540) % 360) - 180; if (Math.abs(x) < 40) { z.m += m; z.h = h; } else S.push({ k: x > 0 ? "right" : "left", m, h }); }
  let at = 0; return S.map(({ k, m, dir }) => { const x = { k, m: Math.max(10, Math.round(m / 10) * 10), at: Math.round(at), ...(dir ? { dir } : {}) }; at += m; return x; });
}

let map = null, holder = null;
/** Lets go of the street map when the directions close. */
export function drop() { map?.remove(); map = holder = null; }
export function sights({ lang, t, shapes, all }) {
  const g = t.guide, ja = lang === "ja", st = (s) => shapes.stations[s], nm = (s) => (ja ? s.ja : s.en), ICON = { go: "M12 21V4M6 10l6-6 6 6", left: "M18 21V11H5M10 5l-6 6 6 6", right: "M6 21V11h13M14 5l6 6-6 6", end: "M12 21c5-6 7-9 7-12a7 7 0 10-14 0c0 3 2 6 7 12zM12 11.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5" };
  const row_ = (s) => ride(all, st(s.from).en, s.toEn, s.line ? null : st(s.from).platforms[s.platform]?.next?.en, s.line), icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, again = calm() ? "" : `<button type="button" class="see-again" data-again>${icon("M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500")}<span>${esc(g.again_)}</span></button>`;
  const opts = (s) => ({ way: { exit: s.exit, dir: s.dir, platform: s.platform }, closedRefs: [], lang, width: Math.min(560, s.width ?? 393), id: s.id ?? "gcut" });
  /** Which door: the smallest gap where you get on, and the elevator where you get off. */
  const doors = (s) => { const a = st(s.from)?.platforms[s.platform], b = st(s.to)?.platforms[s.out]; return { a, ok: a?.ok ?? [], lift: s.same ? [] : b?.lift ?? [] }; };
  const best = ({ ok, lift }) => (ok.length ? [...ok].sort((x, y) => Math.abs(x[0] - (lift[0]?.[0] ?? x[0])) - Math.abs(y[0] - (lift[0]?.[0] ?? y[0])))[0] : null);

  const VIEW = {
    station: { html: (s) => { const x = st(s.slug); return x && !x.far && x.platforms[s.platform] ? `<div class="see-cut cutbox">${cutaway(x, opts(s))}</div>${again}` : ""; }, lines: (s) => (st(s.slug) && !st(s.slug).far && st(s.slug).platforms[s.platform] ? describe(st(s.slug), opts(s)).steps.map((x) => ({ h: x.h, s: x.s, no: true })) : []),
      mount: (box) => { const svg = box.querySelector(".see-cut svg"); if (!svg) return { again() {}, stop() {} }; let stop = null; const go = () => { stop?.(); stop = play(svg, { ms: RUN }); }; go(); return { again: go, stop: () => stop?.() }; } },
    train: {
      html: (s) => {
        const d = doors(s), to = best(d), first = (d.a?.train?.[0] - d.a?.train?.[1]) * d.a?.go > 0, order = [1, 2, 3, 4, 5, 6, 7, 8]; if (first) order.reverse();  // the train leaves to the right
        const car = (n, i) => { const on_ = to?.[0] === n, x = 6 + i * 48, end = i === 7; return `<g class="car${on_ ? " on" : ""}"><path d="M${x} 74V${end ? 40 : 34}q0-4 4-4h${end ? 26 : 36}q${end ? 14 : 4} 0 ${end ? 14 : 4} ${end ? 18 : 4}V74z"/>${[0, 1, 2].map((k) => { const dn = first ? 3 - k : k + 1; return `<rect class="dr${on_ && to[1] === dn ? " here" : ""}" x="${x + 5 + k * 13}" y="${on_ && to[1] === dn ? 40 : 46}" width="8" height="${on_ && to[1] === dn ? 34 : 28}"/>`; }).join("")}<path class="ln" d="M${x} 78h44"/><text x="${x + 22}" y="96" text-anchor="middle">${n}</text></g>`; };
        const lx = d.lift.length ? 6 + order.indexOf(d.lift[0][0]) * 48 + 22 : 0, right = lx > 200, liftAt = d.lift.length ? `<g class="gets"><path class="lf" d="M${lx - 9} 102h18v18h-18z"/><path class="lt" d="M${lx} 105l5 5.500h-10zM${lx} 117l5-4.500h-10z"/><text x="${right ? lx - 16 : lx + 16}" y="116" text-anchor="${right ? "end" : "start"}">${esc(g.lift_there)}</text></g>` : "";
        const k = to ? order.indexOf(to[0]) : -1, dn = to ? (first ? 3 - to[1] : to[1] - 1) : 0, px = 6 + k * 48 + 9 + dn * 13;
        const row = row_(s), mid = row.length - 2;
        if (s.line) return `<div class="see-train other"><p class="toward">${esc(g.toward({ p: plat(s.platform), s: nm(row[1]) }))}</p><ol class="stops" style="--n:${row.length}">${row.map((x, i) => `<li${i === row.length - 1 ? ' class="off"' : i === mid && i ? ' class="prev"' : ""}><span>${i === 0 || i >= mid ? esc(nm(x)) : ""}</span></li>`).join("")}<i aria-hidden="true"></i></ol></div>${again}`;
        return `<div class="see-train"><p class="toward">${esc(g.toward({ p: s.platform, s: ja ? d.a?.next?.ja : d.a?.next?.en }))}</p><svg viewBox="0 0 396 128" role="img" aria-label="${esc(g.train_alt({ c: to?.[0], d: to?.[1] }))}"><g class="cars">${order.map(car).join("")}</g>${liftAt}${to ? `<g class="pin_"><path d="M${px} 38l-9-13h18z"/><text x="${Math.max(60, Math.min(336, px))}" y="17" text-anchor="middle">${esc(g.get_in({ c: to[0], d: to[1] }))}</text></g>` : ""}</svg><p class="front" aria-hidden="true">${esc(g.front)}${icon("M4 12h15M13 6l6 6-6 6")}</p>
          <ol class="stops" style="--n:${row.length}">${row.map((x, i) => `<li${i === row.length - 1 ? ' class="off"' : i === mid && i ? ' class="prev"' : ""}><span>${i === 0 || i >= mid ? esc(nm(x)) : ""}</span></li>`).join("")}<i aria-hidden="true"></i></ol></div>${again}`;
      },
      lines: (s) => { const d = doors(s), to = best(d), row = row_(s), n = row.length - 1, prev = row.at(-2); return [s.line ? null : { s: to ? g.door({ c: to[0], d: to[1] }) : g.no_door, no: true }, d.lift.length ? { s: g.lift_at({ list: d.lift, s: ja ? st(s.to).ja : st(s.to).en }), no: true } : null, n > 0 ? { s: n === 1 ? g.next_stop : g.stops({ n, s: nm(prev) }), no: true } : null].filter(Boolean); },
      mount: (box) => { const q = box.querySelector(".see-train"), go = () => { q.classList.remove("run"); q.offsetWidth; q.classList.add("run"); }; go(); return { again: go, stop() {} }; },
    },
    street: {
      html: (s) => { const p = flat(s.line), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), y1 = Math.max(...ys), w = Math.max(...xs) - x0, h = y1 - Math.min(...ys), k = Math.min(300 / (w || 1), 170 / (h || 1)), ox = 196 - w * k / 2, oy = 135 - h * k / 2; if (s.shot) return `<div class="see-map"><img class="shot" src="${s.shot.src}" alt="${esc(g.map_alt({ a: s.a, b: s.b }))}">${[[s.a, s.shot.a, s.shot.b], [s.b, s.shot.b, s.shot.a]].map(([n, p, q]) => `<b style="${p[0] > .5 ? `right:${Math.max(1, (1 - p[0]) * 100 - 12)}%` : `left:${Math.max(1, p[0] * 100 - 12)}%`};${p[1] <= q[1] ? `bottom:${(1 - p[1]) * 100 + 8}%` : `top:${p[1] * 100 + 8}%`}">${esc(n)}</b>`).join("")}</div><p class="credit">© OpenStreetMap</p>`; return `<div class="see-map" role="img" aria-label="${esc(g.map_alt({ a: s.a, b: s.b }))}"><svg viewBox="0 0 392 260" aria-hidden="true"><path class="${s.known ? "" : "not"}" d="M${p.map((q) => `${(ox + (q[0] - x0) * k).toFixed(1)} ${(oy + (y1 - q[1]) * k).toFixed(1)}`).join("L")}"/></svg></div>${s.known ? again : ""}<p class="credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>`; },
      after: (s) => {  // the ground on the way: the steep parts are red
        const p = (s.profile ?? []).filter((x) => x[1] !== null); if (!s.known || p.length < 3) return ""; const hi = Math.max(...p.map((x) => x[1])), lo = Math.min(...p.map((x) => x[1])), k = Math.max(8, hi - lo), X = (m) => m / s.m * 340, Y = (h) => 62 - (h - lo) / k * 48, d = p.map(([m, h], i) => `${i ? "L" : "M"}${X(m).toFixed(1)} ${Y(h).toFixed(1)}`).join("");
        return `<figure class="see-hill"><svg viewBox="0 -4 340 74" preserveAspectRatio="none" aria-hidden="true"><path class="gr" d="${d}V70H${X(p[0][0]).toFixed(1)}z"/><path class="up" d="${d}"/></svg><figcaption><b>${esc(g.ground)}</b><span>${esc(g.updown({ up: Math.round(s.up ?? 0), down: Math.round(s.down ?? 0) }))}</span></figcaption></figure>`;
      },
      lines: (s) => { if (!s.known) return []; const T_ = turns(s.line), many = T_.length > 9, l = (many ? T_.slice(0, 8) : T_).map((x) => ({ at: x.at, icon: icon(ICON[x.k]), s: x.k === "go" ? g.head({ d: g.dirs[x.dir], m: x.m }) : g.turn({ k: x.k, m: x.m }) })); if (many) l.push({ at: T_[8].at, icon: icon(ICON.go), s: g.then_map({ m: T_.slice(8).reduce((n, x) => n + x.m, 0) }) }); if (s.entrance) l.push({ icon: icon(ICON.end), s: s.entrance }); return l; },
      mount: (box, s) => street(box.querySelector(".see-map"), s, lang),
    },
    change: {  // from one platform to the other: the elevators in their order, floors by name, not to scale
      html: (s) => {
        const fl = { ...st(s.slug)?.floors, ...s.floors }, l = s.steps.filter((x) => x.k === "lift"), ls = [...new Set(l.flatMap((x) => [x.from, x.to]))].sort((a, b) => b - a), Y = (v) => (ls.length ? 54 + ls.indexOf(v) * 96 : 90), H = (ls.length ? Y(ls.at(-1)) : 90) + 62, xs = l.map((_, i) => 130 + i * 140), a = l[0]?.from, z = l.at(-1)?.to;
        const pts = [[70, Y(a)], ...l.flatMap((x, i) => [[xs[i], Y(x.from)], [xs[i], Y(x.to)]]), [330, Y(z)]], name = (v) => String(fl[v] ?? "").replace(/^B(\d)F$/, "B$1"), box_ = (x, y, w) => `<rect class="sh_" x="${x}" y="${y}" width="${w}" height="26"/>`;
        return `<div class="see-change"><svg viewBox="0 0 392 ${H}" role="img" aria-label="${esc(s.plain ? s.name.join(" → ") : g.change_alt({ a: s.from, b: s.to }))}">${(ls.length ? ls : [0]).map((v) => `<rect class="fl" x="44" y="${Y(v) + 8}" width="336" height="8"/><text x="8" y="${Y(v) + 16}">${esc(ls.length ? name(v) : "")}</text>`).join("")}${l.map((x, i) => `<rect class="sh_" x="${xs[i] - 17}" y="${Y(Math.max(x.from, x.to)) - 22}" width="34" height="${Math.abs(Y(x.to) - Y(x.from)) + 30}"/>`).join("")}<path class="wy" d="M${pts.map((q) => q.join(" ")).join("L")}"/>${l.map((x, i) => { const y = Y(Math.max(x.from, x.to)) - 40; return `<rect x="${xs[i] - 13}" y="${y}" width="26" height="30"/><path class="up_" d="M${xs[i]} ${y + 4}l7 9h-14zM${xs[i]} ${y + 26}l7-9h-14z"/>`; }).join("")}${[[70, a, s.from, s.name?.[0]], [330, z, s.to, s.name?.[1]]].map(([x, v, n, called]) => `<circle class="no_" cx="${x}" cy="${Y(v)}" r="13"/><text x="${x}" y="${Y(v) + 5}" text-anchor="middle">${esc(n)}</text><text x="${x}" y="${Y(v) + 38}" text-anchor="middle">${esc(called ?? g.plat({ p: n }))}</text>`).join("")}</svg></div>${again}`;
      },
      lines: (s) => { if (s.plain) return []; let m = 0; const fl = { ...st(s.slug)?.floors, ...s.floors }, o = [{ h: g.off_at({ p: s.from }) }]; for (const x of s.steps) { if (x.k === "walk") m += x.m; else if (x.k === "lift") { o.push({ h: g.lift_to({ f: String(fl[x.to] ?? "").replace(/F$/, ""), up: x.to > x.from }), s: m ? g.away({ m }) : "" }); m = 0; } } o.push({ h: g.on_at({ p: s.to, s: ja ? s.next?.ja : s.next?.en }), s: m ? g.away({ m }) : "" }); return o; },
      mount: (box) => { const svg = box.querySelector(".see-change svg"); let stop = null; const go = () => { stop?.(); stop = play(svg, { ms: 3800 }); }; go(); return { again: go, stop: () => stop?.() }; },
    },
    place: { html: (s) => s.figure, lines: () => [], mount: () => ({ again() {}, stop() {} }) },
  };
  return { html: (s) => VIEW[s.k].html(s), after: (s) => VIEW[s.k].after?.(s) ?? "", lines: (s) => VIEW[s.k].lines(s), mount: (box, s) => VIEW[s.k].mount(box, s) };
}

/** Puts one way on a street map, steep parts red, and brings all of it into view. */
function layWay(map, s, padding) {
  const ln = (c) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: c } });
  for (const [id, data] of [["w", ln(s.line)], ["x", { type: "FeatureCollection", features: (s.hard ?? []).map((h) => ln(h.line)) }]]) map.getSource(id) ? map.getSource(id).setData(data) : map.addSource(id, { type: "geojson", data });
  if (!map.getLayer("w0")) { const lay = { "line-cap": "round", "line-join": "round" }, add = (id, source, c, w) => map.addLayer({ id, type: "line", source, layout: lay, paint: { "line-color": c, "line-width": w } }); add("w0", "w", "#ffffff", 12); add("w1", "w", "#1f40be", 7); add("x1", "x", "#c8201a", 7); }
  map.setPaintProperty("w1", "line-dasharray", s.known ? null : [.1, 1.8]); const b = new window.maplibregl.LngLatBounds(s.line[0], s.line[0]); for (const c of s.line) b.extend(c); map.fitBounds(b, { padding, maxZoom: 17.2, duration: 0 });
}
/** The street maps of a day as still pictures for paper: [{ src, a, b }] in the order of `list`, a and b being where the way starts and ends (0 to 1). What isn't ready in `ms` is null and stays a drawing. */
export async function shots(list, lang, ms = 12000) {
  const out = list.map(() => null), ml = window.maplibregl, end = performance.now() + ms, W = 460, H = 318, soon = (f, t) => Promise.race([new Promise(f), new Promise((k) => setTimeout(k, Math.max(0, Math.min(t, end - performance.now()))))]); if (!ml || !list.length) return out;
  const box = Object.assign(document.createElement("div"), { className: "shots" }); box.setAttribute("aria-hidden", "true"); box.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px;height:${H}px`; document.body.append(box); let m = null;
  try {
    m = new ml.Map({ container: box, style: style({ lang }), transformRequest: glyphs, center: list[0].line[0], zoom: 15, attributionControl: false, interactive: false, fadeDuration: 0, pixelRatio: 2, preserveDrawingBuffer: true, canvasContextAttributes: { preserveDrawingBuffer: true } }); m.getCanvas().tabIndex = -1; let ok = false; await soon((k) => m.once("load", () => { ok = true; k(); }), ms); if (!ok) return out;
    for (const [i, s] of list.entries()) { if (performance.now() > end) break; let idle = false; layWay(m, s, { top: 46, bottom: 46, left: 54, right: 54 }); await soon((k) => m.once("idle", () => { idle = true; k(); }), 4000); if (!idle) continue; const at = (c) => { const p = m.project(c); return [p.x / W, p.y / H]; }; out[i] = { src: m.getCanvas().toDataURL("image/jpeg", .86), a: at(s.line[0]), b: at(s.line.at(-1)) }; }
  } catch { /* the drawing of the way stays */ } finally { m?.remove(); box.remove(); }
  return out;
}
/** The street part on the real map, with a dot that goes ahead once. One map is kept and moved from step to step; until it is here, or without a connection, the drawing of the way stays. */
function street(box, s, lang) {
  let live = true, raf = 0, timer = 0, marks = [], me = null; const line = s.line, list = [...(box.closest(".body")?.querySelectorAll(".how [data-at]") ?? [])];
  const p = flat(line), run = [0]; for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const all = run.at(-1) || 1;
  const at = (d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const f = Math.min(1, Math.max(0, (d - run[i - 1]) / (run[i] - run[i - 1] || 1))); return [0, 1].map((k) => line[i - 1][k] + (line[i][k] - line[i - 1][k]) * f); };
  const light = (d) => { const n = d == null ? -1 : list.findLastIndex((e) => +e.dataset.at <= d + 1); list.forEach((e, i) => e.classList.toggle("now", i === n)); };
  const go = () => { cancelAnimationFrame(raf); if (!live || !me) return; if (calm() || !s.known) { me.setLngLat(line[0]); return; } const t0 = performance.now(), ms = Math.min(RUN, 2600 + all * 3), f = (n) => { if (!live) return; const k = Math.min(1, Math.max(0, (n - t0) / ms)); me.setLngLat(at(all * k)); light(k < 1 ? all * k : null); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const start = () => {
    const ml = window.maplibregl; if (!live) return; if (!ml) { timer = setTimeout(start, 250); return; }
    if (map && map._lang !== lang) drop();
    if (!map) {
      holder = document.createElement("div"); holder.className = "see-gl"; box.append(holder);
      try { map = new ml.Map({ container: holder, style: style({ lang }), transformRequest: glyphs, center: line[0], zoom: 15, attributionControl: false, interactive: false, fadeDuration: 0 }); } catch { holder.remove(); map = holder = null; return; }
      map._lang = lang; map.getCanvas().setAttribute("aria-hidden", "true"); map.getCanvas().tabIndex = -1;
    } else { holder.classList.remove("on"); box.append(holder); map.resize(); }
    map._ok ? put() : map.once("load", () => { if (map) map._ok = true; put(); });
  };
  const put = () => {
    if (!live || !map) return; const ml = window.maplibregl;
    const mark = (cls, html, c) => { const e = document.createElement("div"); e.className = `see-mk ${cls}`; e.innerHTML = html; const m = new ml.Marker({ element: e, anchor: cls === "me_" ? "center" : cls.includes("over_") ? "bottom" : "top" }).setLngLat(c).addTo(map); marks.push(m); e.removeAttribute("role"); e.removeAttribute("aria-label"); return m; };
    layWay(map, s, { top: 56, bottom: 52, left: 60, right: 60 });
    const fit = (m) => { const e = m.getElement().firstChild, r = e.getBoundingClientRect(), o = box.getBoundingClientRect(), k = box.parentNode.querySelector(".see-again")?.getBoundingClientRect(), hi = o.right - 6 - (k && r.bottom > k.top - 4 ? k.width : 0); e.style.transform = `translate(${Math.round(Math.max(o.left + 6 - r.left, Math.min(0, hi - r.right)))}px, ${Math.round(Math.max(o.top + 6 - r.top, Math.min(0, o.bottom - 6 - r.bottom)))}px)`; };  // a name never leaves the map or hides under the button
    const up = line.at(-1)[1] >= line[0][1]; mark(up ? "from_" : "from_ over_", `<b>${esc(s.a)}</b>`, line[0]); mark(up ? "to_ over_" : "to_", `<b>${esc(s.b)}</b>`, line.at(-1));  // each name on the side away from the line
    marks.forEach(fit); if (s.known) me = mark("me_", "", line[0]); holder.classList.add("on"); go();
  };
  start();
  return { again: go, stop: () => { live = false; clearTimeout(timer); cancelAnimationFrame(raf); for (const m of marks) m.remove(); holder?.remove(); } };
}
