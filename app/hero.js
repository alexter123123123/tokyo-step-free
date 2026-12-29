// The elevator on the welcome. Its doors are closed until the first picture is here, so nothing waits for it; then they part, once. The two triangles ride on to another place.
// The pictures come from tools/build_hero.py.
const PLACES = [["tokyo-city-view", "Tokyo City View deck", "東京シティビュー"], ["hamarikyu-gardens", "Hamarikyu Gardens", "浜離宮恩賜庭園"], ["zojoji", "Zojoji Temple", "増上寺"], ["shinobazu-pond-ueno-park", "Shinobazu Pond in Ueno Park", "上野恩賜公園 不忍池"]];
const at = new URL(`${document.documentElement.dataset.a ?? "/"}img/hero/`, location.origin).href, wide = matchMedia("(min-width: 1000px)"), root = document.documentElement, wait = (ms) => new Promise((k) => setTimeout(k, ms));
const done = new WeakSet(); let n = 0, seen = false;

async function picture(i) {
  const p = document.createElement("picture"), name = `${at}${PLACES[i][0]}-${wide.matches ? "wide" : "phone"}`; p.innerHTML = `<source type="image/avif" srcset="${name}.avif"><img src="${name}.webp" alt="" decoding="async">`; await p.lastChild.decode(); return p;
}
export async function mount(lift) {
  if (!lift || done.has(lift) || !lift.offsetHeight) return; done.add(lift); const view = lift.querySelector(".view"), name = lift.querySelector(".ride span"); let busy = false;
  const words = () => { name.textContent = PLACES[n][root.lang === "ja" ? 2 : 1]; }, put = (p) => { view.replaceChildren(p); words(); };
  new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ["lang"] });
  lift.classList.remove("open", "shutting"); lift.classList.add("ready"); put(await picture(n));
  if (seen) { lift.classList.add("now", "open"); requestAnimationFrame(() => requestAnimationFrame(() => lift.classList.remove("now"))); } else { await wait(250); lift.classList.add("open"); seen = true; }  // back from the questions the doors are already open
  lift.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ride]"); if (!b || busy) return; busy = true; const to = (n + +b.dataset.ride + PLACES.length) % PLACES.length, next = picture(to).catch(() => null);
    lift.classList.add("shutting"); lift.classList.remove("open"); await wait(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 520); const p = await next; if (p) { n = to; put(p); }
    lift.offsetWidth; lift.classList.remove("shutting"); lift.classList.add("open"); b.focus({ preventScroll: true }); busy = false;
  });
}
