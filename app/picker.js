// The list of languages, each with a flag. The browser's own list stays underneath: it holds the value, and it is what people without this script get.
import { LANGS } from "./langs.js";
let box = null, from = null;
const btn = (html, o = {}) => Object.assign(document.createElement("button"), { type: "button", innerHTML: html, ...o });
/** label: a .lng. The word for the closing button is in data-x, or on the closing button of the questions. */
export function picker(label) {
  const menu = label.querySelector("select"), b = btn("", { className: "lngb" }); menu.tabIndex = -1; menu.setAttribute("aria-hidden", "true"); b.setAttribute("aria-haspopup", "dialog"); label.append(b);
  const name = () => { const n = `${menu.getAttribute("aria-label")}: ${label.querySelector("span").textContent}`; if (b.getAttribute("aria-label") !== n) b.setAttribute("aria-label", n); };  // only when it changed: the button is inside what is watched
  name(); new MutationObserver(name).observe(label, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "data-f"] });
  b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); open(menu, b); }); return b;
}
const code = (o) => o.dataset.l ?? o.value;
function open(menu, b) {
  if (!box) { box = document.createElement("dialog"); box.id = "langs"; document.body.append(box); box.addEventListener("click", (e) => { if (e.target === box) box.close(); }); box.addEventListener("close", () => from?.focus({ preventScroll: true })); }
  from = b; const h = document.createElement("header"), t = document.createElement("span"), x = btn('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'), ul = document.createElement("ul"), word = menu.getAttribute("aria-label");
  t.textContent = word; t.id = "langs-h"; box.setAttribute("aria-labelledby", "langs-h"); x.setAttribute("aria-label", menu.dataset.x ?? document.querySelector("#ask-x")?.getAttribute("aria-label") ?? "Close"); x.addEventListener("click", () => box.close()); h.append(t, x);
  for (const o of menu.options) { const l = code(o), li = document.createElement("li"), c = btn(`<i class="fl" data-f="${l}"></i>`); c.append(LANGS[l].name); c.lang = l; if (l === document.documentElement.lang) c.setAttribute("aria-current", "true"); c.addEventListener("click", () => { box.close(); if (c.hasAttribute("aria-current")) return; menu.value = o.value; menu.dispatchEvent(new Event("change", { bubbles: true })); }); li.append(c); ul.append(li); }
  box.replaceChildren(h, ul); box.showModal(); box.scrollTop = 0; box.querySelector("[aria-current]")?.focus({ preventScroll: true });
}
