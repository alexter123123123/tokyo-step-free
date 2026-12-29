// Only for visitors who tap "Save for offline": keeps the page, its data and the map around their trip on the device. Nobody else gets a service worker.
// The network always comes first for the page itself, so a saved copy never hides a newer list of closures.
const KEEP = "saved";
addEventListener("install", () => skipWaiting()); addEventListener("activate", (e) => e.waitUntil(clients.claim()));
addEventListener("message", (e) => { if (e.data?.save) e.waitUntil(save(e.data.save).then(() => e.ports[0].postMessage("saved"), () => e.ports[0].postMessage("failed"))); });
async function save(list) {
  const got = await Promise.all(list.map(async (u) => { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(u); return [u, r]; }));  // everything or nothing: a half-saved trip would fail underground
  const c = await caches.open(KEEP), old = await c.keys(), now = new Set(list.map((u) => new URL(u, location).href)); await Promise.all(got.map(([u, r]) => c.put(u, r))); await Promise.all(old.filter((q) => !now.has(q.url)).map((q) => c.delete(q)));
}
addEventListener("fetch", (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || u.origin !== location.origin) return;
  const saved = () => caches.open(KEEP).then((c) => c.match(q, { ignoreSearch: true }));
  if (/^\/(a|tiles|glyphs|fonts)\//.test(u.pathname)) e.respondWith(saved().then((r) => r ?? fetch(q)));
  else e.respondWith(fetch(q).catch(async () => (await saved()) ?? Response.error()));
});
