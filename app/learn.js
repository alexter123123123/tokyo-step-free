// Fetches a language when a page needs it: its words (lang/app-<l>.js) and its names and notes for our data (lang/data-<l>.js, in the order of lang/keys.js).
import { T } from "./words.js";
import { isLang, teach } from "./langs.js";
const got = {};
export function learn(l) {
  if (T[l] || !isLang(l)) return Promise.resolve();
  return got[l] ??= Promise.all([import(`./lang/app-${l}.js`), import(`./lang/data-${l}.js`), import("./lang/keys.js")]).then(([m, d, k]) => { teach(l, m.X, Object.fromEntries(k.default.map((x, i) => [x, d.default[i]]).filter(([, y]) => y))); T[l] = m.T; }).catch((e) => { delete got[l]; throw e; });
}
