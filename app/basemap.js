// The map ground: vector tiles of central Tokyo served from this site (OpenStreetMap data, ODbL, cut by Protomaps). No third-party requests.
import { kanji } from "./langs.js";
export const BOUNDS = [139.60, 35.58, 139.88, 35.78];
export const LIGHT = { land: "#eef1f3", green: "#cfe3c9", water: "#a9cfe6", road: "#ffffff", roadEdge: "#d5dce3", rail: "#b9c2cc", building: "#e2e7eb", text: "#46566f", halo: "#ffffff" };

/** Registers "tok://z/x/y": the tiles are stored gzipped and unpacked here, so any static host can serve them. */
export function addTiles(ml, base = "tiles/") {
  ml.addProtocol("tok", async ({ url }, abort) => {
    const r = await fetch(new URL(base + url.slice(6) + ".bin", document.baseURI), { signal: abort.signal });
    if (!r.ok) return { data: new ArrayBuffer(0) };  // sea or outside the area
    return { data: await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() };
  });
}
const RANGES = ["0-255", "256-511", "7680-7935", "8192-8447", "8448-8703", "12288-12543", "65280-65535"];
/** Pass as MapLibre's transformRequest: one missing letter file would blank a whole tile, so ranges we don't ship fall back to Latin. */
export const glyphs = (url, type) => type === "Glyphs" && !RANGES.some((r) => url.endsWith(`/${r}.pbf`)) ? { url: url.replace(/\d+-\d+\.pbf$/, "0-255.pbf") } : undefined;
/** A quiet ground so that the day stands out. Colours can be themed; lang is "en" or "ja" (Japanese letters are drawn by the device's own font). */
export function style({ lang = "en", c = LIGHT, font = new URL("glyphs/{fontstack}/{range}.pbf", document.baseURI).href.replaceAll("%7B", "{").replaceAll("%7D", "}") } = {}) {
  const name = kanji(lang) ? ["coalesce", ["get", "name:ja"], ["get", "name"]] : ["coalesce", ["get", "name:en"], ["get", "name"]];
  const src = { source: "t" }, k = (...v) => ["in", ["get", "kind"], ["literal", v]], w = (a, b, d) => ["interpolate", ["exponential", 1.6], ["zoom"], 11, a, 14, b, 18, d];
  const text = (id, layer, filter, size, extra = {}) => ({ id, type: "symbol", ...src, "source-layer": layer, filter, layout: { "text-field": name, "text-font": ["Noto Sans Medium"], "text-size": size, "text-max-width": 8, ...extra.layout }, paint: { "text-color": extra.color ?? c.text, "text-halo-color": c.halo, "text-halo-width": 1.6 }, minzoom: extra.min ?? 0 });
  return { version: 8, glyphs: font, sources: { t: { type: "vector", tiles: ["tok://{z}/{x}/{y}"], minzoom: 9, maxzoom: 14, bounds: BOUNDS, attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' } }, layers: [
    { id: "land", type: "background", paint: { "background-color": c.land } },
    { id: "green", type: "fill", ...src, "source-layer": "landuse", filter: k("park", "wood", "grass", "garden", "forest", "cemetery", "nature_reserve", "zoo", "pitch", "playground"), paint: { "fill-color": c.green, "fill-opacity": ["match", ["get", "kind"], ["pitch", "playground", "cemetery"], .5, 1] } },
    { id: "water", type: "fill", ...src, "source-layer": "water", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": c.water } },
    { id: "buildings", type: "fill", ...src, "source-layer": "buildings", minzoom: 14, paint: { "fill-color": c.building } },
    { id: "minor", type: "line", ...src, "source-layer": "roads", minzoom: 13, filter: k("minor_road", "path", "other"), paint: { "line-color": c.road, "line-width": w(0, .9, 9) } },
    { id: "major-edge", type: "line", ...src, "source-layer": "roads", filter: k("major_road", "highway"), paint: { "line-color": c.roadEdge, "line-width": w(1.2, 4.6, 24) } },
    { id: "major", type: "line", ...src, "source-layer": "roads", filter: k("major_road", "highway"), paint: { "line-color": c.road, "line-width": w(.7, 3.4, 21) } },
    { id: "rail", type: "line", ...src, "source-layer": "roads", filter: ["all", k("rail"), ["!=", ["get", "kind_detail"], "subway"]], paint: { "line-color": c.rail, "line-width": w(.5, 1.2, 3) } },
    text("water-name", "water", ["has", "name"], 12, { color: "#3d7396", min: 12 }),
    text("park-name", "pois", k("park", "garden", "zoo"), 12, { color: "#3b6b38", min: 13.5 }),
    text("area", "places", k("macrohood", "locality"), ["interpolate", ["linear"], ["zoom"], 10, 11, 14, 15], { layout: { "text-letter-spacing": .06 } }),
    text("hood", "places", k("neighbourhood"), 12, { min: 13.5 }),
  ] };
}
