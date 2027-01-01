// The pictures of build_pages.mjs, made in Chromium from the site's own files: the small street maps, the closures drawing as HTML, the share image.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { planDay, clock } from "../app/planner.js";

const need = createRequire(import.meta.url), TYPE = { js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", html: "text/html", woff2: "font/woff2", webp: "image/webp", jpg: "image/jpeg" };
// The site's own daylight map: pale land, soft water. The page's marks go on top, so the map stays quiet.
const DAY = { land: "#f2f0ec", green: "#d0e5d0", water: "#b5cdeb", park: "#d0e5d0", road: "#ffffff", roadEdge: "#dcd9d3", rail: "#bdbab4", building: "#e6e3dd", text: "#2c303b", halo: "#f8f7f3" };

/** A small server over app/ and one Chromium for the whole run. */
export async function browser(app) {
  const pages = new Map(), root = fileURLToPath(app);
  const server = createServer((q, r) => {
    const path = decodeURIComponent(q.url.split("?")[0]), own = pages.get(path), file = `${root}${path.slice(1)}${path.endsWith("/") ? "index.html" : ""}`;
    if (own) return r.writeHead(200, { "content-type": "text/html" }).end(own);
    if (path.includes("..") || !existsSync(file) || statSync(file).isDirectory()) return r.writeHead(404).end();
    r.writeHead(200, { "content-type": TYPE[file.split(".").pop()] ?? "application/octet-stream" }).end(readFileSync(file));
  }); await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const exe = process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", b = await need("playwright").chromium.launch({ ...(existsSync(exe) && { executablePath: exe }), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  return { root, pages, at: `http://127.0.0.1:${server.address().port}`, b, close: async () => { await b.close(); server.close(); } };
}
const map = ({ lang, mid, z, tracks, lines = [], w, h, body = "", css = "", bounds, pad }) => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><base href="/"><link rel="stylesheet" href="vendor/maplibre-gl.css"><style>*{box-sizing:border-box;margin:0}#m{width:${w}px;height:${h}px;position:absolute}${css}</style><div id="m"></div>${body}<script src="vendor/maplibre-gl.js"></script><script type="module">
import { addTiles, style, glyphs } from "./basemap.js"; addTiles(maplibregl);
const plain = ${!!bounds}, s = style({ lang: "${lang}", c: ${JSON.stringify(DAY)} }), put = (id, c, paint) => { s.sources[id] = { type: "geojson", data: { type: "Feature", geometry: { type: "MultiLineString", coordinates: c } } }; const at = s.layers.findIndex((l) => l.type === "symbol"); s.layers.splice(at < 0 ? s.layers.length : at, 0, ...paint.map((p, i) => ({ id: id + i, type: "line", source: id, layout: { "line-join": "round", "line-cap": p["line-dasharray"] ? "butt" : "round" }, paint: p }))); };
if (plain) s.layers = s.layers.filter((l) => l.type !== "symbol");
put("oedo", ${JSON.stringify(tracks)}, [{ "line-color": "#fff", "line-width": ${bounds ? 10 : 11} }, { "line-color": "#cf3366", "line-width": ${bounds ? 6 : 6} }]);
put("walk", ${JSON.stringify(lines)}, [{ "line-color": "#fff", "line-width": 7 }, { "line-color": "#0f141e", "line-width": 3.5, "line-dasharray": [2, 1] }]);
const m = window.m = new maplibregl.Map({ container: "m", style: s, center: ${JSON.stringify(mid ?? [139.75, 35.68])}, zoom: ${z ?? 11}, interactive: false, attributionControl: false, fadeDuration: 0, transformRequest: glyphs, preserveDrawingBuffer: true, localIdeographFontFamily: "'Hiragino Sans','Noto Sans JP','IPAPGothic',sans-serif"${bounds ? `, bounds: ${JSON.stringify(bounds)}, fitBoundsOptions: { padding: ${JSON.stringify(pad)} }` : ""} });
m.once("idle", () => { window.place?.(m); window.ready = true; });
</script></html>`;

/** jobs: [{lang, mid, z, lines, file}]. Drawn at 1.6 pixels per unit, so they stay sharp. */
export async function stationMaps({ b, pages, at, root }, jobs, { size: [w, h], oedo }) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.6 }), page = await ctx.newPage();
  for (const [i, j] of jobs.entries()) {
    pages.set(`/__map${i}`, map({ ...j, tracks: Object.values(oedo.track), w, h })); await page.goto(`${at}/__map${i}`); await page.waitForFunction(() => window.ready, null, { timeout: 60e3 });
    const png = (await page.screenshot({ type: "png" })).toString("base64");  // Chromium writes the WebP: no image library needed
    const webp = await page.evaluate(async ([src, q]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); return c.toDataURL("image/webp", q).split(",")[1]; }, [`data:image/png;base64,${png}`, .6]);
    (await import("node:fs")).writeFileSync(`${root}${j.file}`, Buffer.from(webp, "base64"));
  }
  await ctx.close();
}

/** network.js draws itself into an empty page; what it wrote becomes the HTML of the closures page, so the page is whole before any script runs. */
export async function closuresHtml({ b, pages, at }, { lang, date, data }) {
  pages.set("/__net", `<!doctype html><html lang="${lang}"><meta charset="utf-8"><div id="net"></div></html>`); const page = await b.newPage(); await page.goto(`${at}/__net`);
  const out = await page.evaluate(async ([data, lang, date]) => {
    const el = document.getElementById("net"), { mount } = await import("/network.js"), { later } = await import("/pages.js"), { learnPages } = await import("/learnpages.js"), { use } = await import("/langs.js"); await learnPages(lang); use(lang);
    mount(el, { ...data, lang, date, onStation() {} }); later(el, lang, data.closures.meta.months); return { html: el.innerHTML, css: document.getElementById("nw-css").textContent };
  }, [data, lang, date]); await page.close(); return out;
}

/** 1200 x 630, the picture a shared link shows: the sample day on 19 January, planned by the engine, on the site's own map. */
export async function share({ b, pages, at, root }, { page: from, st, cl, places, oedo, walks }) {
  const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 }), page = await ctx.newPage();
  if (from) { await page.goto(`${at}${from}`); await page.waitForTimeout(6000); } else {
    const tt = JSON.parse(readFileSync(`${root}data/trains.json`)), by = Object.fromEntries(places.places.map((p) => [p.id, p])), ids = places.days.find((d) => d.id === "tower").places, dates = ["2027-01-20", "2027-01-19"];  // the day the front page opens with
    const [open, plan] = dates.map((date) => planDay({ paths: st.paths, far: st.far, closures: cl.closures, months: cl.meta.months }, tt, { date, start: "10:00", home: "tochomae", places: ids.map((i) => by[i]), order: "best", ...(walks && { walks }) }));
    const num = (c) => +c.slice(2), used = new Set(), legs = [...plan.stops.map((s) => s.leg), plan.back].filter((l) => l?.mode === "train");
    for (const l of legs) used.add(l.from), used.add(l.to); if (!legs.length || plan.out.length || open.out.length || plan.end === open.end) throw new Error("the share image needs the whole sample day");
    const code = "E-09", c = st.paths["ueno-okachimachi"].c, stops = plan.stops.map((s, i) => ({ n: i + 1, name: s.place.name.replace(" Shopping Street", ""), t: clock(s.a), c: s.place.coords, hot: s.place.id === "ameyoko" }));
    const LIFT = '<svg viewBox="0 0 24 24"><path fill="#f8f7f3" d="M7 6.5 11.200 13.900H2.800zM17 17.5 12.800 10.100h8.400z"/></svg>';
    pages.set("/__share", map({ lang: "en", w: 1200, h: 630, tracks: Object.values(oedo.track), bounds: [[139.690, 35.645], [139.795, 35.716]], pad: { left: 640, right: 70, top: 60, bottom: 60 },
      css: `@font-face{font-family:Big;src:url(fonts/big.woff2);font-weight:400 700}@font-face{font-family:Text;src:url(fonts/text.woff2);font-weight:400 700}body{width:1200px;height:630px;overflow:hidden;font:500 30px/1.2 Text,sans-serif;color:#0f141e}
#t{position:absolute;inset:0 auto 0 0;width:560px;background:#1f40be;color:#f8f7f3;padding:48px}#t .b{display:flex;align-items:center;gap:14px;font:700 30px/1 Big;letter-spacing:-.02em}#t .b svg{width:44px;height:44px}
#t h1{font:700 84px/.96 Big;letter-spacing:-.045em;margin:64px 0 28px}#t h1 span{display:block}#t p{font-size:31px;line-height:1.3;width:430px}
.pl{position:absolute;display:flex;background:#0f141e;color:#f8f7f3;font:700 25px/1.1 Big;letter-spacing:-.01em;transform:translate(-50%,-50%);white-space:nowrap}.pl b{background:#1f40be;font:700 36px/1 Big;display:grid;place-items:center;width:52px}.pl span{padding:9px 14px 10px 12px}.pl small{display:block;font:500 23px/1.2 Text;letter-spacing:0}
.sh{position:absolute;width:50px;height:50px;background:#d01f17;transform:translate(-50%,-50%);display:grid;place-items:center}.sh svg{width:32px;stroke:#f8f7f3;stroke-width:4;fill:none}.osm{position:absolute;right:0;bottom:0;background:#f8f7f3;font:500 18px/1 Text;padding:7px 10px}`,
      body: `<div id="t"><div class="b">${LIFT}Tokyo Step-Free</div><h1><span>See Tokyo</span><span>by subway</span><span>without</span><span>stairs</span></h1><p>Pick your day and your places. Get a trip that uses only elevators.</p></div>${stops.map((s) => `<div class="pl${s.hot ? " hot" : ""}" data-c="${s.c}" data-n="${s.name}"><b>${s.n}</b><span>${s.name}<small>${s.t}</small></span></div>`).join("")}<div class="osm">© OpenStreetMap</div>
<script>window.place=(m)=>{const SHIFT={"Ameyoko":[-20,-62],"Kyu-Shiba-rikyu Gardens":[10,64],"Tokyo Tower":[-122,-12]};for(const e of document.querySelectorAll("[data-c]")){const p=m.project(e.dataset.c.split(",").map(Number)),d=SHIFT[e.dataset.n]??[0,0];e.style.left=p.x+d[0]+"px";e.style.top=p.y+d[1]+"px";}}</script>` }));
    await page.goto(`${at}/__share`); await page.waitForFunction(() => window.ready, null, { timeout: 60e3 }); await page.evaluate(() => document.fonts.ready);
  }
  await page.screenshot({ path: `${root}share.jpg`, type: "jpeg", quality: 86 }); await ctx.close();
}
