// "Tap your hotel": a small map in question 3. The tap stays on this device; it only picks the closest of our stations.
//   const h = hotelMap(box, { ml, lang, t, stations: [{ slug, name, doors: [{ e, at: [lon, lat] }] }], at, pick({ slug, at, m, e }) })     h.stop()
import { style, glyphs, BOUNDS } from "./basemap.js";
import { bearing } from "./words.js";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The station whose elevator on the street is closest in a straight line: { slug, e, m }, metres rounded to 50. */
export function closest(stations, at) {
  const l = stations.flatMap((s) => s.doors.map((d) => ({ slug: s.slug, e: d.e, m: bearing(at, d.at).m }))).sort((a, b) => a.m - b.m)[0];
  return l && { ...l, m: Math.max(50, Math.round(l.m / 50) * 50) };
}
export function hotelMap(box, { ml, lang, t, stations, at = null, pick }) {
  const mark = (cls, html, c, anchor = "center") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; e.setAttribute("aria-hidden", "true"); return new ml.Marker({ element: e, anchor }).setLngLat(c).addTo(map); };
  const all = stations.flatMap((s) => s.doors.map((d) => d.at)), b = all.reduce((o, c) => o.extend(c), new ml.LngLatBounds(all[0], all[0]));
  const map = new ml.Map({ container: box, style: style({ lang }), transformRequest: glyphs, attributionControl: false, fadeDuration: 0, minZoom: 9.5, maxZoom: 17.5, maxBounds: [BOUNDS[0], BOUNDS[1], BOUNDS[2], BOUNDS[3]], ...(at ? { center: at, zoom: 14.5 } : { bounds: b, fitBoundsOptions: { padding: 30 } }) });
  map.dragRotate.disable(); map.touchZoomRotate.disableRotation(); map.touchPitch?.disable(); map.keyboard.disableRotation?.();
  const c = map.getCanvas(); c.setAttribute("aria-label", t.map); c.tabIndex = 0; let me = null, near = null;
  const put = (p, tell = true) => {
    const o = closest(stations, p); me ??= mark("ht-me", "<i></i>", p, "bottom"); me.setLngLat(p);
    for (const m of tiles) m.getElement().classList.toggle("on", m._slug === o.slug); near = o; if (tell) pick({ ...o, at: p });
  };
  const tiles = stations.map((s) => { const m = mark("ht-st", `<b></b>`, s.doors[0].at); m.getElement().firstChild.textContent = s.name; m._slug = s.slug; return m; });
  map.on("click", (e) => put([e.lngLat.lng, e.lngLat.lat]));
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const q = map.getCenter(); put([q.lng, q.lat]); } });  // without a mouse: move the map with the arrow keys, Enter takes its middle
  if (at) put(at, false);
  /** The point where the device says you are; false outside the area we plan in. */
  const go = (p) => { if (p[0] < 139.6855 || p[0] > 139.812 || p[1] < 35.65 || p[1] > 35.735) return false; put(p); map.jumpTo({ center: p, zoom: Math.max(map.getZoom(), 14.5) }); return true; };
  return { go, middle: () => { const q = map.getCenter(); put([q.lng, q.lat]); }, zoom: (n) => map.easeTo({ zoom: map.getZoom() + n, duration: calm() ? 0 : 250 }), get near() { return near; }, stop: () => map.remove() };
}
