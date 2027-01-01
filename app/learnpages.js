// The same for the pages around the map, which need the words of text.js too.
import { T as MAP } from "./words.js"; import { T } from "./text.js"; import { isLang } from "./langs.js"; import { learn } from "./learn.js";
export async function learnPages(l) { if (T[l] || !isLang(l)) return; const [p] = await Promise.all([import(`./lang/pages-${l}.js`), learn(l)]); T[l] = { ...MAP[l], ...p.default }; }
