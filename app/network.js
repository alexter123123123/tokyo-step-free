/* The network by date: every Toei subway station as a light on a night map. Pick a day and the stations with a closed elevator go dark.
   Drawing plan: data/network.json (tools/build_network.py). Closures: data/closures.json. Nothing here needs the network or a library.

     network(date, {net, closures, stations, lang, plan})  -> SVG string of one day, or of a month ("2027-01"). plan: "wide" 1200x900 or "tall" 360x474
     describe(date, data)                                  -> the same picture in one sentence
     closedOn(date, data)                                  -> [{code, en, ja, line, main, lifts:[...]}], main = the official step-free route is hit
     mount(el, {net, closures, stations, lang, date, onStation, onDate}) -> {set(date), destroy()}   the picture with its days, list and table */

import { EXTRA, F, glue, loc, orig } from "./langs.js";
const BG = "#0f141e", LAMP = "#f8f7f3", GUIDE = "#d3e1ff", DIM = "#c3c8d4";
const T = {
  en: { all: m => `All of ${m}`, play: "Play the month", stop: "Stop", months: "Month", days: "Day", none: "No closures listed",
    day: (d, n, of) => n ? `${d}: ${n} of the ${of} stations in Toei's list ${n > 1 ? "have" : "has"} a closed elevator` : `${d}: no planned elevator closure in Toei's list`,
    month: (d, c, n, k, of) => `${d}: ${c} planned elevator closures at ${n} of the ${of} stations in Toei's list, on ${k} days`,
    unknown: d => `${d}: dates not published yet`, unknownLong: "Toei publishes elevator inspection dates month by month. Until then we can't say which stations are affected.",
    when: h => `Closed ${h}. Toei warns that work can run later and dates can change.`,
    main: "On the station's official step-free route", other: "Another elevator", unsure: "Not stated if it is on the official step-free route",
    key: ["No closure listed", "Closed, on the official step-free route", "Closed, another elevator or not stated", "Not in Toei's list, so closures are unknown"], keyMonth: "Days with a closure", list: "Stations with a closed elevator", listMonth: "Most days with a closure",
    table: m => `Every closure in ${m} as a table`, cols: ["Date", "Station", "Line", "Elevator", "Hours"], station: (n, l) => `${n}, ${l}`, count: (c, m) => `${c} of ${m} stations`, dark: n => n === 1 ? "station has a\nclosed elevator" : "stations have a\nclosed elevator",
    times: n => `${n} day${n > 1 ? "s" : ""}`, elevators: n => `${n} elevator${n > 1 ? "s" : ""}`, open: "No closure listed", notIn: (o) => o.what === "elevators" ? `not in Toei's list, ${o.en} runs the elevators` : `not in Toei's list, ${o.en} runs the station`, nd: "Dates not published", week: ["M", "T", "W", "T", "F", "S", "S"], notMap: "Schematic, not to scale. Not an official map. A station on two lines counts once per line, as in Toei's station numbers.", alt: "Schematic map of the four Toei subway lines. ", unpub: "Dates not\npublished yet" },
  ja: { all: m => `${m}全体`, play: "1か月を再生", stop: "停止", months: "月", days: "日", none: "停止予定の掲載なし",
    day: (d, n, of) => n ? `${d}：日程表にある${of}駅のうち${n}駅でエレベーターが停止` : `${d}：都営地下鉄の日程表に停止予定はありません`,
    month: (d, c, n, k, of) => `${d}：日程表にある${of}駅のうち${n}駅で計${c}件のエレベーター停止予定（計${k}日）`,
    unknown: d => `${d}：停止日は未公表`, unknownLong: "点検日は都営交通が月ごとに公表します。公表されるまで、どの駅で止まるかは分かりません。",
    when: h => `停止時間は${h.replace(" to ", "～")}。作業が長引いたり、日程が変わったりすることがあります。`,
    main: "バリアフリー1ルート上", other: "別のエレベーター", unsure: "バリアフリー1ルートかどうか記載なし",
    key: ["停止予定の掲載なし", "停止：バリアフリー1ルート上", "停止：別の設備、または記載なし", "都営地下鉄の日程表に記載なし（停止日は不明）"], keyMonth: "停止のある日数", list: "エレベーターが停止する駅", listMonth: "停止日の多い駅",
    table: m => `${m}の停止予定をすべて表で見る`, cols: ["日付", "駅", "路線", "エレベーター", "時間"], station: (n, l) => `${n}（${l}）`, count: (c, m) => `${m}駅中 ${c}駅`, dark: () => "駅でエレベーターが\n停止",
    times: n => `${n}日`, elevators: n => `${n}基`, open: "停止予定の掲載なし", notIn: (o) => o.what === "elevators" ? `都営地下鉄の日程表に記載なし。エレベーターは${o.ja}の管理` : `都営地下鉄の日程表に記載なし。${o.ja}の管理駅`, nd: "停止日未公表", week: ["月", "火", "水", "木", "金", "土", "日"], notMap: "略図（縮尺なし）。公式の路線図ではありません。2路線が乗り入れる駅は、駅番号どおり路線ごとに数えています。", alt: "都営地下鉄4路線の略図。", unpub: "停止日は\n未公表" } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const utc = d => new Date(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`);
const fmt = (d, lang, o) => new Intl.DateTimeFormat(loc(lang), { timeZone: "UTC", ...o }).format(utc(d));
const long = (d, lang) => d.length === 7 ? fmt(d, lang, { month: "long", year: "numeric" }) : fmt(d, lang, { weekday: "long", month: "long", day: "numeric" });
const isMonth = d => d.length === 7;
const pubd = (d, { closures }) => closures.meta.months.includes(d.slice(0, 7));
/** How many of the drawn stations Toei's list can say anything about. The others are run by another railway (data/not-listed.csv). */
const listed = ({ net }) => net.stations.filter(s => !s.other).length;
const rowsOf = (d, { closures }) => closures.closures.filter(c => c.date && (isMonth(d) ? c.date.startsWith(d) : c.date === d));

export function closedOn(date, data) {
  const by = new Map();
  for (const c of rowsOf(date, data)) (by.get(c.code) ?? by.set(c.code, []).get(c.code)).push(c);
  return data.net.stations.filter(s => by.has(s.code)).map(s => {
    const lifts = by.get(s.code);
    return { code: s.code, en: s.en, ja: s.ja, line: s.code[0], main: lifts.some(c => c.route === true), days: new Set(lifts.map(c => c.date)).size, lifts };
  });
}

export function describe(date, data, lang = "en") {
  const t = T[lang] ?? EXTRA[lang].net;
  if (!pubd(date, data)) return t.unknown(long(date, lang));
  const cs = closedOn(date, data);
  return isMonth(date) ? t.month(long(date, lang), rowsOf(date, data).length, cs.length, new Set(rowsOf(date, data).map(c => c.date)).size, listed(data)) : t.day(long(date, lang), cs.length, listed(data));
}

/** Every station carries all its looks; the class on it picks one. So the same drawing works as a file and animates in the page. */
const css = `.nws{font-family:Atkinson,"Hiragino Sans","Noto Sans JP",sans-serif;background:${BG}}.nws .ln{fill:none;stroke-linecap:round;stroke-linejoin:round}.nws .glow{fill:${LAMP};opacity:.16}.nws .lamp{fill:${LAMP}}
.nws .glow,.nws .lamp,.nws .shut,.nws .soft,.nws .days,.nws .nd{transition:opacity .35s,transform .35s;transform-box:fill-box;transform-origin:center}.nws .shut,.nws .soft,.nws .days,.nws .nd{opacity:0}
.nws .disc{fill:${BG};stroke:${GUIDE}}.nws .x{stroke:${GUIDE};stroke-linecap:round;fill:none}.nws .n{fill:${GUIDE};font-weight:800;text-anchor:middle}.nws .nd{fill:${BG};stroke:${DIM};stroke-dasharray:2 2}.nws .na{opacity:0}.nws .na circle{fill:${BG};stroke:${DIM}}.nws .na path{stroke:${DIM};stroke-linecap:round}
.nws .main .shut,.nws .other .soft,.nws .many .days,.nws .nodata .nd,.nws .nolist .na{opacity:1}.nws :is(.main,.other,.many,.nodata,.nolist) :is(.glow,.lamp){opacity:0;transform:scale(.2)}
.nws .lb{fill:${DIM};font-size:12.5px;paint-order:stroke;stroke:${BG};stroke-width:4px;stroke-linejoin:round}.nws .lb.hit{fill:#fff;font-weight:800;font-size:14px;stroke-width:6px}.nws .big{fill:#fff;font-weight:800}.nws .sub{fill:${DIM}}
.nws .st[data-go]{cursor:pointer}.nws .st.on .halo{opacity:1}.nws .halo{fill:none;stroke:#fff;stroke-width:2.5;opacity:0}
@media (prefers-reduced-motion:reduce){.nws *{transition:none!important}}`;

const state = (s, date, data, hit) => s.other ? "nolist" : !pubd(date, data) ? "nodata" : !hit.has(s.code) ? "" : isMonth(date) ? "many" : hit.get(s.code).main ? "main" : "other";

function side(date, data, lang) { // the poster's own words, bottom right of the wide plan
  const t = T[lang] ?? EXTRA[lang].net, cs = closedOn(date, data), ok = pubd(date, data), two = (s, y, c, z) => s.split("\n").map((l, i) => `<tspan x="0" y="${y + i * z}">${esc(l)}</tspan>`).join("");
  return `<text class="big" font-size="27">${esc(isMonth(date) ? long(date, lang) : fmt(date, lang, { weekday: "short", month: "long", day: "numeric" }))}</text>`
    + (ok ? `<text class="big" y="92" font-size="92" style="fill:${GUIDE}" textLength="${String(cs.length).length * 52}">${cs.length}</text><text class="big" font-size="21" transform="translate(${String(cs.length).length * 52 + 16} 0)">${two(t.dark(cs.length), 55, 0, 27)}</text>`
      : `<text class="big" font-size="30">${two(t.unpub, 50, 0, 36)}</text>`);
}

const legend = (date, lang) => `${(T[lang] ?? EXTRA[lang].net).key.map((k, i) => [k, i]).filter(([, i]) => i === 3 || !isMonth(date)).map(([k, i], row) => `<g transform="translate(8 ${(row + (isMonth(date) ? 1 : 0)) * 25})" font-size="14">${i === 3 ? `<circle r="6.5" fill="${BG}" stroke="${DIM}" stroke-width="2.2"/><path d="M-3 0H3" stroke="${DIM}" stroke-width="2.2" stroke-linecap="round"/>` : i === 0 ? `<circle r="9.6" fill="${LAMP}" opacity=".16"/><circle r="4.6" fill="${LAMP}"/>` : `<circle r="8" class="disc" stroke-width="2.4"${i === 2 ? ' stroke-dasharray="4 3"' : ""}/>${i === 1 ? '<path class="x" stroke-width="2.4" d="M-3 -3L3 3M3 -3L-3 3"/>' : `<circle r="2.2" fill="${GUIDE}"/>`}`}<text class="sub" x="20" y="5">${esc(k)}</text></g>`).join("")}${isMonth(date) ? `<g transform="translate(8 0)" font-size="14"><circle r="9" class="disc" stroke-width="1.8"/><text class="n" y="4.2" font-size="12">2</text><text class="sub" x="20" y="5">${esc((T[lang] ?? EXTRA[lang].net).keyMonth)}</text></g>` : ""}`;

const ENDS = { A: ["A-01", "A-20"], I: ["I-01", "I-27"], S: ["S-21"], E: ["E-38"] };
export function network(date, { net, closures, stations, lang = "en", plan = "wide", go = false }) {
  const data = { net, closures, stations }, p = net[plan], wide = plan === "wide", hit = new Map(closedOn(date, data).map(s => [s.code, s])), no = new Map([...hit.keys()].map((c, i) => [c, i + 1]));
  const w = wide ? 8 : 5, r = wide ? 4.6 : 3.1, R = wide ? 9.5 : 7.4, col = Object.fromEntries(net.lines.map(l => [l.id, l.color])), at = Object.fromEntries(net.stations.map(s => [s.code, s[plan]])), by = Object.fromEntries(net.stations.map(s => [s.code, s]));
  const track = [`<circle class="ln" cx="${p.ring[0]}" cy="${p.ring[1]}" r="${p.ring[2]}" stroke="${col.E}" stroke-width="${w}"/>`, ...["E", "I", "S", "A"].map(l => `<path class="ln" d="${p.paths[l]}" stroke="${BG}" stroke-width="${w + (wide ? 6 : 3)}"/><path class="ln" d="${p.paths[l]}" stroke="${col[l]}" stroke-width="${w}"/>`)].join("");
  const links = net.links.map(([a, b]) => { const [x1, y1] = at[a], [x2, y2] = at[b], l = k => `<path class="ln" d="M${x1} ${y1}L${x2} ${y2}" `; return `${l()}stroke="#e8eef7" stroke-width="${wide ? 19 : 10.5}"/>${l()}stroke="${BG}" stroke-width="${wide ? 15 : 8}"/>`; }).join("");
  const dots = net.stations.map(s => {
    const [x, y] = at[s.code], h = hit.get(s.code), q = R * .38;
    return `<g class="st ${state(s, date, data, hit)}" data-code="${s.code}"${go ? " data-go" : ""} transform="translate(${x} ${y})"><title>${esc(tip(s, date, data, lang, net))}</title><circle class="hitbox" r="${wide ? 13 : 9}" fill="transparent"/><circle class="glow" r="${r * 2.1}"/><circle class="lamp" r="${r}"/><circle class="nd" r="${r}"/>${s.other ? `<g class="na"><circle r="${wide ? 6.5 : 4.4}" stroke-width="${wide ? 2.2 : 1.4}"/><path stroke-width="${wide ? 2.2 : 1.4}" d="M${wide ? "-3 0H3" : "-1.900 0H1.900"}"/></g>` : ""}`
      + `<g class="shut"><circle class="disc" r="${R}" stroke-width="${wide ? 2.6 : 1.6}"/>${wide ? `<path class="x" stroke-width="2.8" d="M${-q} ${-q}L${q} ${q}M${q} ${-q}L${-q} ${q}"/>` : `<text class="n" y="3.1" font-size="${9}">${no.get(s.code) ?? ""}</text>`}</g>`
      + `<g class="soft"><circle class="disc" r="${R}" stroke-width="${wide ? 2.6 : 1.6}" stroke-dasharray="${wide ? "4 3" : "2.6 1.8"}"/>${wide ? `<circle r="2.4" fill="${GUIDE}"/>` : `<text class="n" y="3.1" font-size="9">${no.get(s.code) ?? ""}</text>`}</g>`
      + `<g class="days"><circle class="disc" r="${R}" stroke-width="${wide ? 1.8 : 1.1}"/><text class="n" y="${wide ? 4.2 : 3.1}" font-size="${wide ? 12 : 9}">${h && isMonth(date) ? h.days : ""}</text></g><circle class="halo" r="${R + 5}"/></g>`;
  }).join("");
  const mate = Object.fromEntries(net.links.filter(([, b]) => !by[b].label).map(([a, b]) => [a, b]).concat(net.links.filter(([a]) => !by[a].label).map(([a, b]) => [b, a])));
  const labels = !wide ? net.stations.filter(s => s.labelTall).map(s => { const [a, dx, dy] = s.labelTall, [x, y] = at[s.code]; return `<text class="lb" style="font-size:11px" x="${x + dx}" y="${y + dy}" text-anchor="${{ s: "start", m: "middle", e: "end" }[a]}">${esc(s[F(lang)])}</text>`; }).join("") : net.stations.filter(s => s.label).map(s => {
    const [a, dx, dy] = s.label, [x, y] = at[s.code], on = !isMonth(date) && [s.code, mate[s.code]].some(c => hit.has(c)), ls = lang !== "ja" && s.en === orig(s, "en") && s.enLines || [s[F(lang)]];
    return `<text class="lb${on ? " hit" : ""}" data-lb="${s.code}${mate[s.code] ? ` ${mate[s.code]}` : ""}" ${a === "r" ? `transform="translate(${x + dx} ${y + dy}) rotate(-45)"` : `transform="translate(${x + dx} ${y + dy})" text-anchor="${{ s: "start", m: "middle", e: "end" }[a]}"`}>${ls.map((l, i) => `<tspan x="0" dy="${i ? 14 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  }).join("");
  const badge = (l, x, y, z) => `<g transform="translate(${x} ${y})"><circle r="${z}" fill="${col[l]}"/><text text-anchor="middle" y="${z * .36}" font-size="${z * 1.15}" font-weight="800" fill="${l === "A" || l === "S" ? BG : "#fff"}">${l}</text></g>`;
  const off = wide ? 24 : 13, ends = Object.entries(ENDS).flatMap(([l, cs]) => cs.map(c => { const [x, y] = at[c], e = { "A-01": [-off, 0], "A-20": [off * .72, -off * .72], "I-01": [-off, 0], "I-27": [-off, 0], "S-21": [0, -off], "E-38": [0, -off] }[c]; return badge(l, x + e[0], y + e[1], wide ? 12 : 6.5); })).join("");
  const words = !wide ? "" : `<g data-side transform="translate(872 660)">${side(date, data, lang)}</g><g data-legend transform="translate(872 806)">${legend(date, lang)}</g>`
    + `<g transform="translate(872 74)">${net.lines.map((l, i) => `${badge(l.id, 12 + (i % 2) * 150, (i >> 1) * 36, 12)}<text class="sub" font-size="15" x="${32 + (i % 2) * 150}" y="${(i >> 1) * 36 + 5}">${esc(l[F(lang)])}</text>`).join("")}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="nws ${plan}" viewBox="${p.box.join(" ")}" role="img" lang="${lang}" aria-label="${esc((T[lang] ?? EXTRA[lang].net).alt + describe(date, data, lang))}"><style>${css}</style><rect y="${p.box[1]}" width="100%" height="100%" fill="${BG}"/>${track}${links}${dots}<g pointer-events="none">${labels}${ends}${words}</g></svg>`;
}

const up = s => s[0].toUpperCase() + s.slice(1);
const hoursOf = (cs, lang) => [...new Set(cs.map(c => glue(lang).to(c.from, c.to)))].join(glue(lang).sep);
const liftWords = (c, lang) => lang === "ja" ? `${c.where}（${c.floors}）` : `${c.whereEn || c.where} (${c.floors.split("-").reduce(glue(lang).to)})`;
function tip(s, date, data, lang, net) {
  const t = T[lang] ?? EXTRA[lang].net, l = net.lines.find(l => l.id === s.code[0]), h = closedOn(date, data).find(x => x.code === s.code);
  return `${s[F(lang)]} ${s.code}, ${l[F(lang)]}: ${s.other ? t.notIn(s.other) : !pubd(date, data) ? t.nd : !h ? t.open : isMonth(date) ? `${t.times(h.days)}, ${t.elevators(new Set(h.lifts.map(c => c.key)).size)}` : h.lifts.map(c => liftWords(c, lang)).join("; ")}`;
}

const page = `.nw{container-type:inline-size;background:${BG};color:#fff;font-size:1.125rem}.nw *{box-sizing:border-box}.nw-in{padding:clamp(16px,2.4cqi,32px);display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.nw p{margin:0}.nw-say{font-weight:800;font-size:clamp(1.25rem,3.2cqi,1.9rem);line-height:1.25;text-wrap:balance;}.nw-say+p{color:${DIM};font-size:1rem;margin-top:6px}
.nw button{font-family:inherit;font-weight:700;font-size:1rem;color:#fff;background:none;border:2px solid #6f83a0;border-radius:8px;min-height:44px;padding:0 14px;cursor:pointer}.nw button:hover{border-color:#fff}.nw button[aria-pressed=true]{background:${GUIDE};border-color:${GUIDE};color:${BG}}.nw :focus-visible{outline:3px solid #fff;outline-offset:3px}
.nw-bar{display:flex;flex-wrap:wrap;gap:10px}.nw-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.nw-wd{color:${DIM};text-align:center;font-size:.95rem}
.nw .nw-day{position:relative;min-width:0;min-height:48px;padding:4px 0;border:1px solid transparent;background:#2c303b;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font-size:1rem;line-height:1.3}.nw .nw-day[data-n="0"]{color:${DIM};background:none;border-color:#2c303b}
.nw-day i{display:flex;align-items:flex-end;justify-content:center;width:100%;height:14px;color:${GUIDE};font-weight:800;font-size:.9rem;line-height:1;font-style:normal}.nw-day[aria-pressed=true] i{color:${BG}}.nw-day i::before{content:"";display:none}
.nw-pic{position:relative}.nw-pic svg{display:block;width:100%;height:auto}.nw-pic .wide{display:none}.nw-pic .tall{max-width:560px;margin:0 auto}
.nw-key{display:grid;gap:6px;font-size:1rem;color:${DIM};list-style:none;margin:0;padding:0}.nw-key svg{width:22px;height:22px;vertical-align:-5px;margin-right:8px}
.nw h3{font-size:1.2rem;margin:0 0 10px}.nw-list{list-style:none;margin:0;padding:0;display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}.nw-list>li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;border:1px solid #2c303b;border-radius:10px;padding:12px;align-items:start}
.nw-list>li:is(:hover,:focus-within){border-color:#fff}.nw-no{width:30px;height:30px;border:2px solid ${GUIDE};border-radius:50%;color:${GUIDE};font-weight:800;display:grid;place-items:center;font-size:1rem}.nw-no.other{border-style:dashed}
.nw-list b{display:block}.nw .nw-go{border:0;padding:0;min-height:44px;margin:-10px 0 -6px;text-align:start;font-size:1.125rem;text-decoration:underline;text-underline-offset:.18em}.nw-list small{display:block;font-size:1rem;color:${DIM};line-height:1.45}.nw-list small strong{color:#fff}
.nw-ln{display:inline-grid;place-items:center;width:1.35em;height:1.35em;border-radius:50%;font-weight:800;font-size:.9rem;margin-right:6px;vertical-align:1px}
.nw details{border-top:1px solid #2c303b;padding-top:6px}.nw summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700;text-decoration:underline;text-underline-offset:.18em}.nw table{border-collapse:collapse;width:100%;font-size:1rem}.nw caption{text-align:start;color:${DIM};padding:0 0 8px}.nw :is(td,th){text-align:start;vertical-align:top;padding:8px 10px 8px 0;border-bottom:1px solid #2c303b;overflow-wrap:anywhere}
.nw-foot{color:${DIM};font-size:.95rem}.nw [hidden]{display:none}
@container (max-width:599px){.nw-say{min-height:3.75em}.nw thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.nw tr{display:block;padding:10px 0;border-bottom:1px solid #2c303b}.nw :is(td,tbody th){display:block;border:0;padding:0}.nw-play{display:none}}
@container (min-width:960px){.nw-pic .wide{display:block}.nw-pic .tall{display:none}.nw-key{display:none}.nw-wd{display:none}.nw-days{display:flex}.nw .nw-day{flex:1;height:92px;justify-content:flex-end;gap:4px;background:none;border-color:transparent;padding:4px 0}.nw .nw-day[data-n="0"]{border-color:transparent}.nw-day:hover{background:#2c303b!important}.nw .nw-day[aria-pressed=true]{background:#2c303b!important;color:#fff;box-shadow:inset 0 0 0 2px ${GUIDE}}
.nw-day i,.nw-day[aria-pressed=true] i{order:-1;flex-direction:column;align-items:center;gap:3px;height:auto;color:${GUIDE};flex:1;justify-content:flex-end}.nw-day i::before{display:block;order:2;width:min(16px,60%);height:calc(var(--n)*3px);min-height:2px;border-radius:3px 3px 0 0;background:${GUIDE}}.nw-day[data-n="0"] i::before{background:#575b64}.nw-day{border-left:0}}
@media (forced-colors:active){.nw button[aria-pressed=true]{outline:3px solid Highlight}}`;

export function mount(el, { net, closures, stations, lang = "en", date, onStation, onDate }) {
  const t = T[lang] ?? EXTRA[lang].net, data = { net, closures, stations }, months = closures.meta.months, ln = Object.fromEntries(net.lines.map(l => [l.id, l]));
  let cur = date ?? months.at(-1), month = cur.slice(0, 7), timer = null;
  if (!document.getElementById("nw-css")) { const s = document.createElement("style"); s.id = "nw-css"; s.textContent = page; document.head.append(s); }
  const icon = i => `<svg viewBox="-11 -11 22 22" aria-hidden="true">${i === 3 ? `<circle r="7.5" fill="${BG}" stroke="${DIM}" stroke-width="2.4"/><path d="M-3.500 0H3.500" stroke="${DIM}" stroke-width="2.4" stroke-linecap="round"/>` : i === 0 ? `<circle r="10" fill="${LAMP}" opacity=".2"/><circle r="5" fill="${LAMP}"/>` : `<circle r="8.5" fill="${BG}" stroke="${GUIDE}" stroke-width="2.4"${i === 2 ? ' stroke-dasharray="4 3"' : ""}/>`}</svg>`;
  el.classList.add("nw");
  el.innerHTML = `<div class="nw-in"><div><p class="nw-say" role="status"></p><p data-more></p></div><div class="nw-bar" role="group" aria-label="${t.months}"></div><div class="nw-days" role="group" aria-label="${t.days}"></div>
<div class="nw-pic">${network(cur, { ...data, lang, plan: "wide", go: !!onStation })}${network(cur, { ...data, lang, plan: "tall", go: !!onStation })}</div><ul class="nw-key">${t.key.map((k, i) => `<li>${icon(i)}${esc(k)}</li>`).join("")}</ul><div data-list></div><details><summary></summary><div data-table></div></details><p class="nw-foot">${t.notMap}</p></div>`;
  const $ = s => el.querySelector(s), bar = $(".nw-bar"), days = $(".nw-days"), det = $("details"), pic = $(".nw-pic");

  function monthBar() {
    bar.innerHTML = months.map(m => `<button data-m="${m}">${esc(t.all(fmt(m, lang, { month: "long", year: "numeric" })))}</button>`).join("") + `<button class="nw-play" data-play>${t.play}</button>`;
  }
  function dayStrip() {
    const n = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate(), first = (utc(month).getUTCDay() + 6) % 7;
    days.innerHTML = t.week.map(w => `<span class="nw-wd" aria-hidden="true">${w}</span>`).join("") + Array.from({ length: n }, (_, i) => {
      const d = `${month}-${String(i + 1).padStart(2, "0")}`, c = closedOn(d, data).length;
      return `<button class="nw-day" data-d="${d}" data-n="${c}" style="--n:${c}${i ? "" : `;grid-column-start:${first + 1}`}" aria-label="${esc(`${long(d, lang)}, ${c ? t.count(c, listed(data)) : pubd(d, data) ? t.none : t.nd}`)}">${i + 1}<i aria-hidden="true">${c || ""}</i></button>`;
    }).join("");
    det.hidden = $("[data-play]").hidden = !pubd(month, data); det.open = false; $("summary").textContent = t.table(fmt(month, lang, { month: "long", year: "numeric" })); $("[data-table]").innerHTML = "";
  }
  function table() {
    const rows = [...rowsOf(month, data)].sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code)), name = Object.fromEntries(net.stations.map(s => [s.code, s[F(lang)]]));
    $("[data-table]").innerHTML = `<table><caption>${esc(describe(month, data, lang))}</caption><thead><tr>${t.cols.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(c => `<tr><td>${esc(fmt(c.date, lang, { weekday: "short", month: "short", day: "numeric" }))}</td><th scope="row">${esc(name[c.code])} ${c.code}</th><td>${esc(ln[c.code[0]][F(lang)])}</td><td>${esc(liftWords(c, lang))}</td><td>${lang === "en" ? `${c.from}–${c.to}` : glue(lang).span(c.from, c.to)}</td></tr>`).join("")}</tbody></table>`;
  }
  const badge = l => `<span class="nw-ln" aria-hidden="true" style="background:${ln[l].color};color:${l === "A" || l === "S" ? BG : "#fff"}">${l}</span>`;
  function list() {
    let cs = closedOn(cur, data); const m = isMonth(cur);
    if (m) cs = cs.toSorted ? cs.toSorted((a, b) => b.days - a.days).slice(0, 12) : [...cs].sort((a, b) => b.days - a.days).slice(0, 12);
    $("[data-list]").innerHTML = !cs.length ? "" : `<h3>${m ? t.listMonth : t.list}</h3><ol class="nw-list">${cs.map((s, i) => `<li data-code="${s.code}"><span class="nw-no${m || s.main ? "" : " other"}" aria-hidden="true">${m ? s.days : i + 1}</span><div>${onStation ? `<button class="nw-go" data-go="${s.code}">${esc(s[F(lang)])}</button>` : `<b>${esc(s[F(lang)])}</b>`}<small>${badge(s.line)}${esc(ln[s.line][F(lang)])} ${s.code}${m ? `. ${t.times(s.days)}: ${[...new Set(s.lifts.map(c => c.date))].sort().map(d => +d.slice(8)).join(", ")}` : ""}</small>${m ? "" : `<small><strong>${s.main ? t.main : s.lifts.every(c => c.route === false) ? t.other : t.unsure}</strong></small>${s.lifts.map(c => `<small>${esc(up(liftWords(c, lang)))}</small>`).join("")}`}</div></li>`).join("")}</ol>`;
  }
  function draw() { // same nodes, new classes: that is what lets the lights fade instead of jump
    const hit = new Map(closedOn(cur, data).map(s => [s.code, s])), no = new Map([...hit.keys()].map((c, i) => [c, i + 1])), by = Object.fromEntries(net.stations.map(s => [s.code, s]));
    for (const svg of pic.querySelectorAll(".nws")) {
      svg.setAttribute("aria-label", t.alt + describe(cur, data, lang));
      for (const g of svg.querySelectorAll(".st")) {
        const c = g.dataset.code, s = by[c]; g.setAttribute("class", `st ${state(s, cur, data, hit)}`); g.firstChild.textContent = tip(s, cur, data, lang, net);
        if (hit.has(c)) { if (isMonth(cur)) g.querySelector(".days .n").textContent = hit.get(c).days; else for (const n of g.querySelectorAll(".shut .n,.soft .n")) n.textContent = no.get(c); }
      }
      for (const l of svg.querySelectorAll("[data-lb]")) l.classList.toggle("hit", !isMonth(cur) && l.dataset.lb.split(" ").some(c => hit.has(c)));
      const w = svg.querySelector("[data-side]"); if (w) { w.innerHTML = side(cur, data, lang); svg.querySelector("[data-legend]").innerHTML = legend(cur, lang); }
    }
    $(".nw-say").textContent = describe(cur, data, lang);
    $("[data-more]").textContent = !pubd(cur, data) ? t.unknownLong : hit.size && !isMonth(cur) ? t.when(hoursOf(rowsOf(cur, data), lang)) : "";
    for (const b of bar.querySelectorAll("[data-m]")) b.setAttribute("aria-pressed", b.dataset.m === cur);
    const ds = [...days.querySelectorAll("[data-d]")]; for (const b of ds) { b.setAttribute("aria-pressed", b.dataset.d === cur); b.tabIndex = -1; }
    (ds.find(b => b.dataset.d === cur) ?? ds[0]).tabIndex = 0;
    list();
  }
  function set(d, quiet) {
    if (d.slice(0, 7) !== month) { month = d.slice(0, 7); cur = d; dayStrip(); }
    cur = d; draw(); if (!quiet) onDate?.(d);
  }
  function halt() { if (!timer) return; clearInterval(timer); timer = null; const b = $("[data-play]"); b.textContent = t.play; $(".nw-say").setAttribute("role", "status"); }
  function play(ms = 1100, quiet = false) {
    const ds = [...new Set(rowsOf(month, data).map(c => c.date))].sort(); let i = 0;
    $(".nw-say").removeAttribute("role"); $("[data-play]").textContent = t.stop; set(ds[0], quiet);
    timer = setInterval(() => { if (++i < ds.length) set(ds[i], quiet); else { halt(); set(month, quiet); } }, ms);
  }
  const on = (e, f) => el.addEventListener(e, f), light = (c, yes) => { for (const g of el.querySelectorAll(`.st[data-code="${c}"]`)) g.classList.toggle("on", yes); };
  const click = e => {
    const b = e.target.closest("[data-play],[data-m],[data-d],.nw-go,.st[data-go]"); if (!b) return;
    if (b.matches("[data-play]")) return timer ? halt() : play();
    halt();
    if (b.dataset.m) set(b.dataset.m); else if (b.dataset.d) set(b.dataset.d); else onStation?.(b.dataset.code ?? b.dataset.go, cur);
  };
  const keys = e => {
    const b = e.target.closest("[data-d]"); if (!b) return;
    const all = [...days.querySelectorAll("[data-d]")], i = all.indexOf(b), j = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - 7, ArrowDown: i + 7, Home: 0, End: all.length - 1 }[e.key];
    if (j === undefined) return; e.preventDefault(); halt();
    const to = all[Math.max(0, Math.min(all.length - 1, j))]; set(to.dataset.d); to.focus();
  };
  const over = e => { const li = e.target.closest?.(".nw-list>li"); if (li) light(li.dataset.code, e.type === "pointerover" || e.type === "focusin"); };
  const open = () => { if (det.open && !$("[data-table]").firstChild) table(); };
  on("click", click); on("keydown", keys); for (const e of ["pointerover", "pointerout", "focusin", "focusout"]) on(e, over); det.addEventListener("toggle", open);
  monthBar(); dayStrip(); draw();
  return { play: () => $(".nw-play").offsetParent && play(650, true), set: d => { halt(); set(d, true); }, destroy() { halt(); el.removeEventListener("click", click); el.removeEventListener("keydown", keys); for (const e of ["pointerover", "pointerout", "focusin", "focusout"]) el.removeEventListener(e, over); el.replaceChildren(); } };
}
