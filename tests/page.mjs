// Opens the page like a visitor: phone and desktop, both languages, both demo dates; fails on errors, sideways scroll or small targets.
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW ?? "/home/user/touristmaps/package.json")("playwright");
const root = new URL("../app/", import.meta.url), TY = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = createServer(async (q, r) => { let p = new URL(q.url, "http://x").pathname; if (p.endsWith("/")) p += "index.html"; try { const b = await readFile(new URL("." + p, root)); r.writeHead(200, { "content-type": TY[extname(p)] ?? "application/octet-stream" }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((k) => srv.listen(0, k)); const U = process.env.SITE ?? `http://localhost:${srv.address().port}/`  // SITE=https://... tests the live site
 , shots = process.argv[2];
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}); let bad = 0; const fail = (m) => { bad++; console.log("FAIL", m); };
for (const [tag, w, h, lang, dates] of [["phone", 360, 780, "en", ["2027-01-26", "2027-01-25", "2027-03-02"]], ["ja", 390, 844, "ja", ["2027-01-25"]], ["desktop", 1280, 900, "en", ["2027-01-25"]]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on("pageerror", (e) => fail(`${tag} ${e.message}`)); pg.on("response", (r) => r.status() >= 400 && fail(`${tag} ${r.status()} ${r.url()}`));
  await pg.goto(`${U}?lang=${lang}`); await pg.waitForSelector("#ready .card"); if (shots) await pg.screenshot({ path: `${shots}/${tag}-0.png` });
  for (const d of dates) {
    await pg.fill("#ask [name=date]", d); const t0 = Date.now(); await pg.click("#ask .go"); await pg.waitForSelector("#result h2"); console.log(tag, d, Date.now() - t0, "ms", (await pg.innerText("#result .box")).replace(/\s+/g, " ").slice(0, 230));
    if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fail(`${tag} ${d} scrolls sideways`);
    const small = await pg.$$eval("button, summary, select, input[type=date], .links a, .top a", (l) => l.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 60))); if (small.length) fail(`${tag} small targets ${small[0]}`);
    const cut = await pg.$$eval("#result *", (l) => l.filter((e) => e.getBoundingClientRect().right > innerWidth - 8).map((e) => e.outerHTML.slice(0, 80))); if (cut.length) fail(`${tag} ${d} cut off: ${cut[0]}`);
    if (shots) await (await pg.$("#result")).screenshot({ path: `${shots}/${tag}-${d}.png` });
  }
  await pg.selectOption("#ask2 [name=station]", "E-20"); await pg.fill("#ask2 [name=date]", "2027-01-25"); await pg.click("#ask2 .go"); console.log(tag, "check:", (await pg.innerText("#result2")).replace(/\s+/g, " ").slice(0, 200));
  await pg.close();
}
for (const f of ["about.html", "about-ja.html"]) {
  const pg = await b.newPage({ viewport: { width: 360, height: 780 } }); await pg.goto(U + f);
  if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fail(`${f} scrolls sideways`);
  if (shots) await pg.screenshot({ path: `${shots}/${f}.png` });
  const links = await pg.$$eval("a", (l) => l.map((x) => x.href).filter((x) => x.startsWith(location.origin)));
  for (const h of links) { const ok = await pg.evaluate((u) => fetch(u).then((r) => r.ok), h); if (!ok) fail(`${f} dead link ${h}`); }
  await pg.close();
}
await b.close(); srv.close(); console.log(bad ? `${bad} problems` : "page ok"); process.exit(bad ? 1 : 0);
