// app/ -> dist/: the same site, small and quick to fetch. Nothing is written by hand in dist/.
//   ESBUILD=<folder with node_modules/esbuild> node tools/pack.mjs
// Every script, data file and picture goes into one folder named after its content (/a/<version>/), so browsers may keep it for a year and never mix two versions.
// The styles of a page are put into the page itself: the first screen then needs one answer from the server and one font.
import { createHash } from "node:crypto"; import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const esbuild = createRequire(process.env.ESBUILD ? `${process.env.ESBUILD}/x.js` : import.meta.url)("esbuild"), APP = fileURLToPath(new URL("../app/", import.meta.url)), OUT = process.argv[2] ? `${process.argv[2].replace(/\/$/, "")}/` : fileURLToPath(new URL("../dist/", import.meta.url));
if (existsSync(OUT) && readdirSync(OUT).length) throw new Error(`${OUT} is not empty: give a new folder`);
const read = (f) => readFileSync(APP + f, "utf8"), files = readdirSync(APP, { recursive: true }).filter((f) => statSync(APP + f).isFile()), put = (f, b) => { mkdirSync((OUT + f).replace(/[^/]*$/, ""), { recursive: true }); writeFileSync(OUT + f, b); };
const LAZY = /^(data|vendor|img)\//, h = createHash("sha256"); for (const f of files.filter((f) => /\.(js|css)$/.test(f) || LAZY.test(f)).sort()) h.update(f).update(readFileSync(APP + f)); const V = h.digest("hex").slice(0, 10), A = `/a/${V}/`;

// scripts: what the page starts with, the planner, the worker, the other pages; anything loaded later stays a file of its own
const r = await esbuild.build({ entryPoints: ["boot.js", "app.js", "worker.js", "pages.js", "live.js", "cutaway.js"].map((f) => APP + f), bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", outdir: OUT + A.slice(1), metafile: true, legalComments: "none", charset: "utf8", logLevel: "warning", absWorkingDir: APP });
const outs = Object.entries(r.metafile.outputs).map(([f, o]) => [f.slice(f.indexOf(A)), o]), need = (f, s = new Set()) => { if (!s.has(f)) { s.add(f); for (const i of outs.find(([x]) => x === f)[1].imports) if (i.kind === "import-statement") need(i.path.slice(i.path.indexOf(A)), s); } return [...s]; };
/** The files of one language are for its readers only: words and data names for the map page, and one more for the pages around it. */
const part = (n) => outs.find(([, o]) => o.entryPoint?.endsWith(`lang/${n}.js`))?.[0];
const isL = (o) => /(^|\/)lang\//.test(o.entryPoint ?? ""), js = outs.filter(([f]) => f.endsWith(".js")), shared = new Set(js.filter(([, o]) => o.entryPoint && !isL(o)).flatMap(([f]) => need(f))), spoken = new Set(js.filter(([, o]) => isL(o)).flatMap(([f]) => need(f)).filter((f) => !shared.has(f))), LANG = (f) => spoken.has(f), speech = (l, pages) => (l === "en" || l === "ja" || !part(`app-${l}`) ? [] : [part("keys"), part(`app-${l}`), part(`data-${l}`), ...(pages ? [part(`pages-${l}`)] : [])].flatMap((f) => need(f)).filter((f, k, a) => LANG(f) && a.indexOf(f) === k));
const start = [...need(`${A}app.js`), ...["stations", "closures", "trains", "places", "walks", "oedo"].map((n) => `${A}data/${n}.json`)].join(" ");

const more = [...outs.map(([f]) => f).filter((f) => f.endsWith(".js") && !start.includes(f) && !/pages|network/.test(f) && !LANG(f)), `${A}vendor/maplibre-gl.js`, `${A}vendor/maplibre-gl.css`, `${A}img/flags.svg`, ...["shapes", "toilets", "escalators", "lunch"].map((n) => `${A}data/${n}.json`)].join(" ");

// styles and the first script go into the page; everything else is copied
const css = (f) => esbuild.transformSync(read(f), { loader: "css", minify: true, charset: "utf8" }).code.trim().replaceAll("url(fonts/", "url(/fonts/").replaceAll("url(img/", `url(${A}img/`), first = esbuild.transformSync(read("first.js"), { minify: true, charset: "utf8" }).code.trim(), sheets = {};
const FONT = (n) => createHash("sha256").update(readFileSync(`${APP}fonts/${n}.woff2`)).digest("hex").slice(0, 8); for (const n of ["big", "text", "big-ext", "text-ext"]) put(`fonts/${n}.${FONT(n)}.woff2`, readFileSync(`${APP}fonts/${n}.woff2`));
const sha = `'sha256-${createHash("sha256").update(first).digest("base64")}'`;
for (const f of files) {
  if (/\.(js|css)$/.test(f) && !f.startsWith("vendor/") && f !== "sw.js") continue;
  if (f.endsWith(".html")) {
    const l = /<html lang="([^"]+)"/.exec(read(f))?.[1] ?? "en"; let s = read(f).replace(/<!--(?!email_off|\/email_off|\[)[\s\S]*?-->\n?/g, "");
    s = s.replace(/(?:<link rel="stylesheet" href="[^"]+">\s*)+/g, (x) => `<style>${[...x.matchAll(/href="\/?([^"]+)"/g)].map((m) => (sheets[m[1]] ??= css(m[1]))).join("")}</style>\n`);
    s = s.replace('<script src="/first.js"></script>', `<script>${first}</script>`).replace(/ data-files="[^"]*"/, ` data-a="${A}" data-files="${[...speech(l), start].join(" ")}" data-more="${more}"`).replace(/(<html(?![^>]*data-a)[^>]*)>/, `$1 data-a="${A}">`).replace(/<script type="module" src="\/?(boot|pages)\.js"><\/script>/g, (_, n) => `<link rel="modulepreload" href="${A}${n}.js">${n === "pages" ? [...need(`${A}pages.js`).slice(1), ...speech(l, true)].map((x) => `<link rel="modulepreload" href="${x}">`).join("") : ""}<script type="module" src="${A}${n}.js"></script>`);
    s = s.replace(/\/?fonts\/((?:big|text)(?:-ext)?)\.woff2/g, (_, n) => `/fonts/${n}.${FONT(n)}.woff2`);  // named after its content too: a browser that once stored a wrong answer asks again
    if (/href="[^"]*\.css"|src="\/?(first|boot|pages|app)\.js"/.test(s)) throw new Error(`${f}: a style or a script was not packed`); put(f, s); continue;
  }
  if (f === "_headers") { put(f, `${read(f).replace("script-src 'self'", `script-src 'self' ${sha}`)}/a/*\n  Cache-Control: public, max-age=31536000, immutable\n`); continue; }
  if (LAZY.test(f)) { const b = f.endsWith(".json") ? JSON.stringify(JSON.parse(read(f))) : readFileSync(APP + f); put(A.slice(1) + f, b); if (f.endsWith(".txt")) put(f, b); if (f.startsWith("vendor/") || f.startsWith("img/")) continue; }
  mkdirSync((OUT + f).replace(/[^/]*$/, ""), { recursive: true }); cpSync(APP + f, OUT + f);
}
console.log(`dist ${V}: ${outs.filter(([f]) => f.endsWith(".js") && !LANG(f)).map(([f, o]) => `${f.split("/").pop()} ${(o.bytes / 1024).toFixed(0)}K`).join(", ")}`);
