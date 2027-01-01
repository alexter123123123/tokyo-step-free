// Runs before the first paint. A visitor who follows a link to a day, a station or the next train must not see the setup window flash up first, and needs the whole planner at once.
// On the first visit the browser's own list of languages picks the page. Whoever has chosen a language keeps it.
if (location.pathname === "/") {
  let own = "en"; try { own = localStorage.getItem("lang"); } catch { /* no storage: a choice could not be kept, so nobody is sent anywhere */ }
  const has = " en ja ko th fil vi id ms fr es de hi it pt nl ne tr pl uk he ", old = { tl: "fil", in: "id", iw: "he" };
  for (const x of own ? [] : navigator.languages ?? [navigator.language ?? "en"]) {
    const y = x.toLowerCase(), k = y.split("-")[0], l = k === "zh" ? (/hant|tw|hk|mo/.test(y) ? "zh-hant" : "zh-hans") : old[k] ?? k;
    if (k !== "zh" && !has.includes(` ${l} `)) continue;
    if (l !== "en") location.replace(`/${l}/${location.search}${location.hash}`); break;
  }
}
{
  const h = document.documentElement, on = h.classList.toggle("linked", /[#?&](d|date|p|places|from|home|t|start|station|now)=/.test(location.search + location.hash));
  if (on) for (const f of (h.dataset.files ?? "").split(" ").filter(Boolean)) document.head.append(Object.assign(document.createElement("link"), f.endsWith(".js") ? { rel: "modulepreload", href: f } : { rel: "preload", as: "fetch", crossOrigin: "anonymous", href: f }));
}
