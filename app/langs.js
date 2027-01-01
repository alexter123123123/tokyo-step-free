// The languages of the site. English and Japanese live in words.js and text.js; every other one is a folder in lang/, fetched only by the people who read it.
// Chosen on 31 December 2026: the 20 languages, after English and Japanese, that most visitors to Japan speak (JNTO arrivals by nationality, 2025); the founder then took one out and added Ukrainian.
export const LANGS = {
  en: { name: "English", loc: "en-US" }, ja: { name: "日本語", loc: "ja-JP" },
  ko: { name: "한국어", loc: "ko-KR" }, "zh-Hant": { name: "繁體中文", loc: "zh-TW" }, "zh-Hans": { name: "简体中文", loc: "zh-CN" }, th: { name: "ไทย", loc: "th-TH-u-ca-gregory-nu-latn" }, fil: { name: "Filipino", loc: "fil-PH" },
  vi: { name: "Tiếng Việt", loc: "vi-VN" }, id: { name: "Indonesia", loc: "id-ID" }, ms: { name: "Melayu", loc: "ms-MY" }, fr: { name: "Français", loc: "fr-FR" }, es: { name: "Español", loc: "es-ES" }, de: { name: "Deutsch", loc: "de-DE" },
  hi: { name: "हिन्दी", loc: "hi-IN-u-nu-latn" }, it: { name: "Italiano", loc: "it-IT" }, pt: { name: "Português", loc: "pt-BR" }, nl: { name: "Nederlands", loc: "nl-NL" }, ne: { name: "नेपाली", loc: "ne-NP-u-ca-gregory-nu-latn" },
  tr: { name: "Türkçe", loc: "tr-TR" }, pl: { name: "Polski", loc: "pl-PL" }, uk: { name: "Українська", loc: "uk-UA" }, he: { name: "עברית", loc: "he-IL-u-ca-gregory-nu-latn", dir: "rtl" },
};
export const OTHERS = Object.keys(LANGS).filter((l) => l !== "en" && l !== "ja");
export const isLang = (l) => Object.hasOwn(LANGS, l ?? ""), loc = (l) => LANGS[l]?.loc ?? "en-US", rtl = (l) => LANGS[l]?.dir === "rtl";
/** Folder of a language in the address: "" for English, "/ja", "/zh-hant". */
export const pre = (l) => (l === "en" || !isLang(l) ? "" : `/${l.toLowerCase()}`);
/** The field that holds a name in our data: Japanese has its own, every other language uses the English one, translated by dress(). */
export const F = (l) => (l === "ja" ? "ja" : "en");
/** Readers of Chinese get the names as they stand on the signs. */
export const kanji = (l) => /^(ja|zh)/.test(l);

/** What stands between words and sentences. full: end of a sentence · sp: between two sentences · sep: in a list · or: between two choices. */
const GLUE = {
  en: { full: ".", sp: " ", sep: ", ", or: " or ", colon: ": ", to: (a, b) => `${a} to ${b}`, span: (a, b) => `${a}-${b}`, min: (m) => `${m} min`, station: (s) => `${s} station`, on: (s, line) => `${s} on the ${line}` },
  ja: { full: "。", sp: "", sep: "、", or: "・", colon: "：", to: (a, b) => `${a}～${b}`, span: (a, b) => `${a}～${b}`, min: (m) => `約${m}分`, station: (s) => `${s}駅`, on: (s, line) => `${line}の${s}` },
};
/** What a language folder brings besides T: { glue, exit(e), cut, net, depth, live }. */
export const EXTRA = { en: {}, ja: {} };
export const glue = (l) => GLUE[l] ?? EXTRA[l]?.glue ?? GLUE.en;

let D = null, SP = " "; const first = new WeakMap(), roots = new Set(), DICT = {};
const FIELDS = new Set(["name", "why", "closedNote", "note", "limit", "alt", "what", "building", "tip", "en", "spot", "entrance", "whereEn"]);
export const sentences = (s) => (s ?? "").match(/.+?(?:。|(?<!\b(?:Mt|St|No))\.(?=\s+[A-Z])|$)/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
/** An English text from our data in the page's language; what has no translation stays as it is. */
export const tr = (s) => { if (!D || !s) return s; if (D[s]) return D[s]; const l = sentences(s); return l.some((x) => D[x]) ? l.map((x) => D[x] ?? x).join(SP) : s; };
/** A field as it was written, before dress(). */
export const orig = (o, k) => first.get(o)?.[k] ?? o[k];
/** Puts the names and notes of a data file into the page's language, in place, and remembers the English. */
export function dress(root) {
  roots.add(root); const go = (o) => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) { if (typeof o[0] === "object") o.forEach(go); return; }
    for (const [k, v] of Object.entries(o)) if (typeof v === "string") { if (!FIELDS.has(k)) continue; const was = orig(o, k), now = tr(was); if (now !== v) { if (!first.has(o)) first.set(o, {}); first.get(o)[k] = was; o[k] = now; } } else go(v); }; go(root); return root;
}
export const teach = (l, extra, dict) => { EXTRA[l] = extra; DICT[l] = dict; };
/** From now on tr() and every dressed file speak this language. */
export function use(l) { D = DICT[l] ?? null; SP = glue(l).sp; for (const r of roots) dress(r); }
export const undress = (r) => roots.delete(r);
