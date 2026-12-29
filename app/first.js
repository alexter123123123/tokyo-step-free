// Runs before the first paint. A visitor who follows a link to a day, a station or the next train must not see the setup window flash up first, and needs the whole planner at once.
{
  const h = document.documentElement, on = h.classList.toggle("linked", /[#?&](d|date|p|places|from|home|t|start|station|now)=/.test(location.search + location.hash));
  if (on) for (const f of (h.dataset.files ?? "").split(" ").filter(Boolean)) document.head.append(Object.assign(document.createElement("link"), f.endsWith(".js") ? { rel: "modulepreload", href: f } : { rel: "preload", as: "fetch", crossOrigin: "anonymous", href: f }));
}
