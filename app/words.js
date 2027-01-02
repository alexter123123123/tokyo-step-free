// Every sentence the map page shows or speaks, in English and Japanese; text.js adds the ones only the other pages need. The Japanese is machine translated and was checked by a Japanese speaker on 1 January 2027; the page says both (`mt`).
//
// Rules for this file: T.en and T.ja have the same keys. A key is a string, a small group of keys, or a function.
// Every function takes ONE object with named fields, and the field names mean the same thing everywhere:
//   n number · m metres · min minutes · t clock time · was the time or order before · a, b from and to (clock) · d date text, day() · mo month text, month()
//   of how many in all · s station (no "Station" / 駅) · s2 another station · p place · p2 another place · e exit code as in the data ("A6") · i, j position in the day, from 0
// Strings are plain text: escape names before putting them in HTML. tests/text.test.mjs checks all of this.

import { EXTRA, glue, kanji, loc, tr } from "./langs.js";
const utc = (iso) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`);
const FORMATS = new Map();
/** Dates in words, always in UTC. Making a formatter is slow, so each kind is made once. */
export const dates = (lang, o) => { const k = lang + JSON.stringify(o); let f = FORMATS.get(k); if (!f) FORMATS.set(k, f = new Intl.DateTimeFormat(loc(lang), { timeZone: "UTC", ...o })); return f; };
const intl = (lang, iso, o) => dates(lang, o).format(utc(iso));
/** "Tue, Jan 19" · 1月19日(火) */
export const day = (lang, iso) => intl(lang, iso, { weekday: "short", month: kanji(lang) ? "long" : "short", day: "numeric" });
/** "Tuesday, January 19, 2027" · 2027年1月19日火曜日. For titles, print and screen readers. */
export const longDay = (lang, iso) => intl(lang, iso, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
/** "January 2027" · 2027年1月 */
export const month = (lang, iso) => intl(lang, iso.slice(0, 7), { month: "long", year: "numeric" });

const s_ = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const NTH = ["first", "second", "third", "fourth", "fifth"];
const distEn = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`), distJa = (m) => distEn(m).replace(" km", "km").replace(" m", "m");
const durEn = (x) => (x < 60 ? `${x} min` : `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ""}`), durJa = (x) => (x < 60 ? `${x}分` : `${Math.floor(x / 60)}時間${x % 60 ? `${x % 60}分` : ""}`);
const list = (xs, and = "and") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs.at(-1)}`);
const exitEn = (e) => (/^[A-Z]?\d/.test(e) ? `exit ${e}` : e === "中之橋口" ? "the Nakanohashi exit" : `the ${e} exit`), exitJa = (e) => (/口$/.test(e) ? e : `${e}出口`);
const shutEn = ({ n, s, a, b }, who = "") => `${n === 1 ? "An elevator" : "The elevators"} at ${s}${who} ${n === 1 ? "is" : "are"} closed ${a} to ${b}.`, itEn = ({ n }) => (n === 1 ? "it" : "they");
const shutJa = ({ s, a, b }, who = "") => `${s}駅${who}のエレベーターは${a}～${b}に停止します。`;

/** The line for a staff card, when the caller knows the train: line = "E". */
const onEn = (l) => (T.en.st_line[l] ? ` on the ${T.en.st_line[l]}` : ""), onJa = (l) => (T.ja.st_line[l] ? `都営${T.ja.st_line[l]}で` : "");

/** An exit as a label. */
export const exitName = (lang, e) => (lang === "ja" ? exitJa(e) : EXTRA[lang]?.exit?.(e) ?? exitEn(e).replace(/^e/, "E"));
export const T = {
  en: {
    // ── frame ──
    brand: "Tokyo Step-Free", tagline: "Tokyo by elevator", skip: "Skip to the map and the day", lang_label: "Language", nav: "Main",
    nav_day: "My day", nav_now: "Stations near me now", nav_station: "Check a station", nav_closures: "Closures by date", nav_dev: "Open data", nav_about: "About",
    mt: "The Japanese version of this site is machine translated and checked by a Japanese speaker.",
    noscript: "This page builds your day on your own device, so it needs JavaScript. You can still read which elevators are closed on the closures page.",

    // ── first screen ──
    h1: "See Tokyo, even when an elevator is closed", why1: "In Tokyo, a closed elevator can end a trip on the platform.",
    lead: "Tell us your day and what you want to see. We plan the trip, and change it if an elevator is closed that day.",
    scope: "The day uses the Oedo Line (and the Asakusa Line to Senso-ji), and only elevators to get up and down.",
    day_h: ({ d }) => `Your day, ${d}`,
    sum: ({ n, a, b }) => `${s_(n, "place")}, leave at ${a}, back at ${b}`,
    facts: ({ n, m }) => `${s_(n, "elevator ride")}, ${distEn(m)} on the street`,
    try_day: ({ d }) => `What if an elevator is closed? See ${d}`, back_day: ({ d }) => `Go back to ${d}`, day_before: "See the day before", sw: { ok: "No closure on the way", shut: "Elevator closed" },
    sample: "This is our example. Every part of it can change.",

    // ── the setup window ──
    who: "For wheelchair users and parents with strollers. Answer 3 quick questions and get a day that uses only elevators in the subway.",
    ask: {
      plan: "Plan my day", example: "See a closure change a day", wait: "One moment", up: "Next place", down: "Previous place", cant: ({ d }) => `Can't be picked for ${d}`, steps: { day: "Your day", see: "What you want to see", stay: "Where you're staying" },
      n: ({ n, of }) => `Question ${n} of ${of}`, back: "Back", next: "Next", show: "Show my day", close: "Close this window",
      day_h: "What day are you going?", day_tip: ({ a, b }) => `You can plan any day from ${a} to ${b}.`, cal: { key: "Days with planned elevator closures", prev: "Earlier month", next: "Later month", month: "Month" },
      unknown: ({ mo }) => `The subway company hasn't said yet which elevators it will close in ${mo}. You can plan now, but check again close to your trip.`,
      see_h: "What do you want to see?", see_tip: "Tap 1 to 5 places. We put them in the best order.", pick_me: "Pick for me", picked: ({ p }) => `Picked for you: ${p}. Tap Next, or change it.`, pick_none: "No ready day is open on that date. Please tap the places yourself.",
      count0: "Nothing picked yet. Pick 1 to 5.", count: ({ n, places }) => `${n} picked, 5 at most: ${list(places, "and")}`, full: "That is 5, the most for one day. Untap one first.",
      filter: "Show", free: "Step-free only", all: "All kinds", show_all: ({ n }) => `Show all ${n} places`, show_more: ({ n }) => `Show all ${n}, also the ones not fully step-free`, no_free: "No place of this kind has a confirmed step-free way in.", missing: "Looking for Tokyo Skytree or Shibuya? They are not here. We plan with the Oedo Line, and one trip on the Asakusa Line to Senso-ji.", missing_link: "Elevators at every Toei station, by date", missing_url: "/closures/", drop: ({ p }) => `Remove ${p}`, groups: { view: "Views", green: "Gardens and parks", temple: "Temples and shrines", museum: "Museums and a palace", shop: "Shopping and food" },
      acc: { "step-free": "Step-free way in", partly: "Partly step-free", "not-checked": "Step-free way in not confirmed" }, near: { akabanebashi: "Tokyo Tower", "aoyama-itchome": "Aoyama", "azabu-juban": "Azabu", daimon: "Hamamatsucho", "higashi-shinjuku": "Shinjuku, east side", "kokuritsu-kyogijo": "National Stadium, Sendagaya", roppongi: "Roppongi", "shinjuku-nishiguchi": "Shinjuku, northwest side", tochomae: "Shinjuku, west side, City Hall", "ueno-okachimachi": "Ueno", yoyogi: "Yoyogi, south of Shinjuku" }, shut: ({ d }) => `Not open on ${d}`,
      stay_h: "Where are you staying?", stay_tip: "Pick the station closest to your hotel. Your day starts and ends there.", hotel: { open: "Find it: tap your hotel on a map", tip: "Move the map and tap where you stay. We pick the closest of our stations.", map: "Map of Tokyo. Move it with the arrow keys and press Enter to use its middle.", zin: "Zoom in", zout: "Zoom out", keep: "The tap stays on your device. We don't save or send it.", near: ({ s, e, m }) => `Closest: ${s}. The elevator at ${exitEn(e)} is about ${distEn(m)} away in a straight line. The way on the street is longer.`, far: "That is far. A station of another line may be closer.", fail: "The map did not load. Pick a station below." }, dont: "I don't know yet", dont_more: ({ s }) => `Then we start at ${s} station. You can change it later.`,
      closed: ({ a, b }) => `Elevator closed ${a} to ${b} that day`, time: "What time do you want to start?", slow: "I need more time", slow_note: "We plan a slower pace, and stop using an elevator 30 minutes before it closes.", ramp: "I need a ramp for the train", ramp_note: "We add 10 minutes before each train. That is our estimate, not Toei's.", gentle: "Avoid steep streets (over 8%)", gentle_note: "We can only check streets that have height data.", gentle_out: ({ places }) => `This leaves out ${list(places, "and")}: every street we know there is steeper than 8% in part.`, steep: "The street there is steeper than 8% in part",
      weekdays: ({ mo }) => `In ${mo}, every closure on Toei's list is on a weekday.`, no_shinjuku: "Staying near Shinjuku Station? We don't have the elevator steps for it yet. Tochomae and Shinjuku-nishiguchi are close.",
      need_day: "Please pick a day first.", day_range: ({ a, b }) => `Please pick a day from ${a} to ${b}.`, need_place: "Please pick at least one place, or tap Pick for me.",
    },
    trip: { own: ({ d, places, s }) => `Your trip on ${d}: ${list(places, "and")}, starting from ${s} station.`, example: ({ d, places, s }) => `An example trip on ${d}: ${list(places, "and")}, starting from ${s} station.`, shared: ({ d, places, s }) => `Someone shared this trip on ${d}: ${list(places, "and")}, starting from ${s} station.` },
    photo: "Photo:", photo_cut: "Cropped.", redo_short: "Change", more_notes: ({ n }) => `+${n} more`, notes_show: "Show details", notes_hide: "Hide details", full_map: "Full screen", full_close: "Close map", say_full: ({ on }) => (on ? "The map fills the screen." : "The map is small again."), around: ({ s }) => `Closed elevator avoided at ${s}`, guide: {
      start: "Guide me step by step", start_note: ({ n }) => `${n} steps with pictures, maps and voice`, print_busy: "Preparing the pages", say_staff: "To show to the station staff", say_shut: "If an elevator is closed when you get there", say_wc: "If you need a restroom", n: ({ n, of }) => `Step ${n} of ${of}`, finish: "Finish", listen: "Listen", stop: "Stop", hint: "No sound? Check the volume and the silent switch.", none: "This device has no English voice stored on it.", silent: "No sound came. Check the volume and the silent switch, then tap Listen again.",
      awake: "Your screen stays on.", staff: "Show this to staff", shut: "The elevator is closed", shut_h: "If the elevator is closed", shut_note: "We only know planned closures, not breakdowns.", other: ({ s, m }) => `Another station with an elevator way: ${s}, about ${distEn(m)} away in a straight line. Check there too.`, again: ({ s }) => `Plan again from ${s}`, wc: "Closest accessible restrooms", shut_ask: "Ask staff for a way without stairs", end: "You're back. That's every elevator for today.", where_q: "Are you on the street or on the platform?", where_street: "On the street", where_platform: "On the platform",
      on_platform: ({ p }) => `If you are on platform ${p}`, escape: ({ t, p, s, a }) => `Take the train at ${t} from platform ${p} to ${s}. You get there at ${a}, and no closure is listed for its elevators then.`, escape_unk: ({ t, p, s, a }) => `Ask the staff before you get on: Toei hasn't published the closures for this month. The train at ${t} from platform ${p} goes to ${s}, which has a way out by elevator. You get there at ${a}.`, escape_none: "We found no train from this platform to a station where we know the elevators are open. Stay with the staff.", escape_first: "First show the card to the staff. They may have another elevator.",
      toei_call: "Questions about travel today: Toei Customer Center, 9:00 to 20:00, every day.", toei_ja: "Japanese", toei_en: "English and other languages", ours: "For questions about this app, write to us, not to Toei.",
      keep_h: "Keep this day on your phone?", keep: "The signal can drop deep in a station.",
      train: ({ a, b, n, s }) => `Take the train at ${a} from platform ${n}. Get off at ${s} at ${b}.`, down: ({ n, p }) => `${n > 1 ? `Take ${n} elevators` : "Take the elevator"} to platform ${p}.`, up: ({ n }) => `${n > 1 ? `Take ${n} elevators` : "Take the elevator"} to the street.`, car: "Ask staff for a ramp if you want one.", board: "Get on the train", stay: ({ a, b }) => `You have from ${a} to ${b} here.`, change: ({ t, n }) => `Change at ${t} to platform ${n}.`,
      show: "Show me", again_: "Play again", front: "Front", ground: "Height along the way", updown: ({ up, down }) => `Up ${up} m, down ${down} m`, toward_: ({ p }) => `On the way to ${p}`, wc_one: "Accessible restroom near here", board2: "Get on the second train", lift_there: "Elevator when you get off",
      f: { far: "Distance", time: "About", steep: "Steepest", leaves: "Leaves", platform: "Platform", arrives: "Arrives", go_in: "Go in at", lifts: "Elevators", outside: "Outside at", from: "From platform", to: "To platform", until: "Stay until", open: "Open", fee: "Adult ticket" },
      toward: ({ p, s }) => (s ? `Platform ${p}. Next stop: ${s}` : `Platform ${p}`), get_in: ({ c, d }) => `Car ${c}, door ${d}`, train_alt: ({ c, d }) => (c ? `A train of eight cars. Car ${c}, door ${d} is marked.` : "A train of eight cars."), map_alt: ({ a, b }) => `Map of the way from ${a} to ${b}. The same way is in words below.`,
      door: ({ c, d }) => `Wait at car ${c}, door ${d}. The step there is 3 cm or less and the gap 7 cm or less, says Toei's chart of March 2020.`, no_door: "Every door here has a bigger step or gap, says Toei's chart of March 2020. Ask the staff for a ramp before the train comes.",
      lift_at: ({ list, s }) => `At ${s}, the elevator is nearest to car ${[...new Set(list.map((x) => x[0]))].join(" or ")}.`, next_stop: "Get off at the next stop.", stops: ({ n, s }) => `Get off at stop number ${n}. The one before it is ${s}.`,
      dirs: { N: "north", NE: "northeast", E: "east", SE: "southeast", S: "south", SW: "southwest", W: "west", NW: "northwest" }, head: ({ d, m }) => `Go ${d} for ${distEn(m)}`, turn: ({ k, m }) => `Turn ${k}, then go ${distEn(m)}`, then_map: ({ m }) => `Then follow the line on the map for ${distEn(m)}`,
      change_far: ({ s, line, n }) => `Change trains at ${s}: go to the ${line}, platform ${n}`, change_far_say: ({ t, s, line, n, min }) => `You arrive at ${s} at ${t}. The ${line} leaves from platform ${n}. Count on about ${durEn(min)}.`, far_in: ({ e, p }) => `Take the elevator at ${exitEn(e)} down to the ticket gates. After the gates, take the elevator to platform ${p}.`, far_out: ({ e }) => `Take the elevator from the platform up to the ticket gates. After the gates, take the elevator to ${exitEn(e)}.`, far_guess: "The elevators are on Toei's list. The time here is our estimate, because Toei publishes no way inside for it.", train_a: ({ a, b, n, s }) => `The Asakusa Line train leaves platform ${n} at ${a} and reaches ${s} at ${b}.`, car_a: "We have no data on the doors of this train. Ask the staff which car has the smallest gap, or for a ramp.",
      change_h: ({ n }) => `Change trains at Tochomae: go to platform ${n}`, change_lift: ({ n, m }) => `Take ${n > 1 ? `${n} elevators` : "the elevator"} to the other platform. It is about ${distEn(m)} in all.`, change_flat: ({ m }) => `It is on the same level, about ${distEn(m)} away. No elevator needed.`, change_stay: "Stay on this platform and wait for the next train.", off_at: ({ p }) => `Get off on platform ${p}`, on_at: ({ p, s }) => `Wait on platform ${p}${s ? `. Next stop: ${s}` : ""}`, lift_to: ({ f, up }) => `Take the elevator ${up ? "up" : "down"} to floor ${f}`, plat: ({ p }) => `Platform ${p}`, change_alt: ({ a, b }) => `Drawing of the way from platform ${a} to platform ${b}. The same way is in words below.`, away: ({ m }) => `About ${distEn(m)} away.`,
      shut_day: ({ w, a, b }) => `Closed that day: ${w}, ${a} to ${b}. Your times avoid it.`, last_in: ({ t }) => `Last entry ${t}.`,
    },
    offline_save: { save: "Save for offline", busy: "Saving", done: ({ d }) => `Saved. Opens without internet. Closures checked ${d}. Live trains still need a connection.`, fail: "It could not be saved. Check your connection and try again." },
    trip_tip: "Tap a place to move it or remove it.", kind: { own: "Your trip", example: "Example day", shared: "Shared day" }, redo: "Change my answers", clear: "Clear it and plan my own", under: "Your day, step by step",

    // ── where you are: "Find me" ── here stands alone as the name of the start of the day; street, toward, back and leave are whole lines
    me: { btn: "Find me", h: "Start from here", here: "Your starting point", street: "Street to your starting point", toward: "On the way to your starting point", back: ({ t }) => `${t} Back at your starting point`, leave: ({ t }) => `You leave your starting point at ${t}.`,
      busy: "Looking for the easiest way", near: ({ s, e }) => `Closest station we can plan from: ${s}, elevator at ${exitEn(e)}`, start: "Start my day from here", start_note: "We plan the streets and the trains from this point", did: "Your day now starts and ends at this point.",
      out: "You are not in the middle of Tokyo now. Tap the map where you will start, such as your hotel.", out_tap: "We have no street data there. Tap a point closer to the middle of Tokyo.", none: ({ s, m }) => `We found no way without stairs from here to one of our stations. The closest is ${s}, about ${distEn(m)} away in a straight line.`,
      denied: "Your browser didn't share your location. You can allow it in the settings of the browser, or tap the map where you are.", fail: "We couldn't find your location. Tap the map where you are.", acc: ({ m }) => `Your device is only sure to about ${distEn(m)}. If the point is wrong, tap the right spot on the map.`,
      tap: "To move the point, tap the map. Your hotel works too.", again: "Find me again", station: "Start from the station instead", keep: "Your exact location stays on this device. We only load the pieces of the street map around it.", use: "Use my location" },
    // ── date strip ──
    strip_h: "Pick your date", strip_hint: "The mark under a date shows what closed elevators do to your day.", strip_prev: "Earlier dates", strip_next: "Later dates", strip_other: "Another date", today: "Today", tomorrow: "Tomorrow",
    strip: { same: "Same day", moved: "Day changes", lost: "A place is lost", unknown: "Not known yet", "closed-day": "A place is shut" },
    strip_say: { unknown_month: "Closure dates are not published yet.",
      same: ({ d }) => `${d}. Your day stays the same.`, moved: ({ d }) => `${d}. A closed elevator changes your day.`, lost: ({ d }) => `${d}. A closed elevator takes a place out of your day.`,
      unknown: ({ d }) => `${d}. Closure dates are not published yet.`, "closed-day": ({ d }) => `${d}. One of your places is not open.`,
    },
    strip_busy: "Checking the other dates",

    // ── what the date did: one sentence, always beside the map ──
    // Said only when every place fits, every elevator on the way is in Toei's list and the month is published. It speaks about the subway, not about streets or doors.
    ok_lifts: ({ n, t }) => `Your trip works: ${n > 2 ? `all ${n} places, ` : n > 1 ? "both places, " : ""}elevators only, back at ${t}.`, ok_day: ({ n, t }) => `Your trip works: ${n > 2 ? `all ${n} places, ` : n > 1 ? "both places, " : ""}back at ${t}.`,
    ok_part: ({ n, of, t }) => `${n < of ? `${n} of ${of} places fit` : n > 1 ? `${n === 2 ? "Both" : `All ${n}`} places fit` : "This place fits"}, back at ${t}.`, steep_sum: ({ p, pct }) => `Steep street to ${p}: up to ${pct}%`, steep_btn: "Avoid it", steep_did: "We left out streets steeper than 8%.", no_mark: "No mark under a date: no listed closure affects your trip.", unknown_short: "Closure dates not published yet", ok_far: ({ m, min }) => `One street part is long: ${distEn(m)}, about ${durEn(min)}.`,
    status: {
      same: "Toei lists no closure on your way this day.", moved: "Your day changed around a closed elevator.", lost: "One place doesn't fit this day.",
      unknown: ({ mo }) => `Toei hasn't published the closures for ${mo} yet. The route works on paper, but check again close to your trip.`,
      "closed-day": ({ p, d }) => `${p} is closed on ${d}.`,
    },
    // Cause first, with what the station is to the visitor (at_*); then what we did (we_*) and what that means for them (so_*).
    why: {
      at_place: (o) => shutEn(o, `, the station for ${o.p},`), at_home: (o) => shutEn(o, ", where your day starts and ends,"), at_other: (o) => shutEn(o),
      we_last: ({ p }) => `We put ${p} last`, we_order: ({ p, j }) => `We put ${p} ${NTH[j]}`, we_time: ({ p, t }) => `We plan ${p} for ${t}`, we_station: ({ p, s2 }) => `We use ${s2} station for ${p}`, we_exit: ({ e }) => `We send you out at ${exitEn(e)}, which has another elevator`, we_trains: "We picked your trains around that",
      so_after: (o) => `, so you get there after ${itEn(o)} reopen${o.n === 1 ? "s" : ""}.`, so_before: (o) => `, so you leave before ${itEn(o)} close${o.n === 1 ? "s" : ""}.`, so_clear: (o) => `, so you don't need ${o.n === 1 ? "that elevator" : "those elevators"} then.`,
      dropped: ({ p }) => `${p} doesn't fit around that. Swap it, or try another date.`,
      long: ({ s }) => `An elevator at ${s} is closed for long works, with no end date given. We plan around the station.`,
      unmatched: ({ s }) => `Toei lists a closed elevator at ${s} that we can't find in the station data. To be safe, we treat the whole station as closed in those hours.`,
    },
    margin: ({ b, t }) => `Toei says work can run past ${b}. We wait until ${t} before we use these elevators. We also stop using an elevator 15 minutes before it closes, in case your train is late.`,
    proof: "See Toei's own list", checked: ({ d }) => `We last checked Toei's list on ${d}.`,
    planned_only: "These are planned closures. A breakdown on the day is not in the list, so look at the notices at the station.",
    ghost: "Dashed line: the way before your last change.",
    what_changed: "See what changed", pin_shut: ({ a, b }) => `Closed ${a} to ${b}`, extra_time: "This day has extra time: slower walks, and 30 minutes before an elevator closes.", ramp_time: "This day has 10 minutes before each train for a ramp. That is our estimate, not Toei's.", both_h: "Why this order?", col_open: "If every elevator were open", col_day: ({ d }) => `Your plan on ${d}`, toei: "Toei runs this subway line.", moved_tag: "Moved", new_tag: "New", lost_tag: "Not today",

    // ── map ──
    map_label: "Map of your day. The same day is written out in the list.", zoom_in: "Zoom in", zoom_out: "Zoom out", whole_day: "Show the whole day", map_two: "Use two fingers to move the map",
    // ── the map page: short forms for signs, pins and buttons ──
    menu: "Menu", list_btn: "See the day as a list", map_btn: "Map", to_exit: ({ e }) => `Elevator at ${exitEn(e)}`, home_not: ({ t, was }) => `Back at ${t}, not ${was}`, home_at: ({ t }) => `Back at ${t}`, t_not: ({ t, was }) => `${t}, not ${was}`,
    strip_tag: { moved: "Closure avoided", lost: "Loses a place", unknown: "Not known", "closed-day": "A place is shut" },
    did: { moved: ({ p, i, of }) => `${p} is now stop ${i + 1} of ${of}.`, stay: ({ p, min }) => `You stay ${durEn(min)} at ${p}.`, removed: ({ p }) => `${p} is out of your day.`, added: ({ p, i }) => `${p} is now stop ${i + 1}.`, swapped: ({ p, p2 }) => `${p2} takes the place of ${p}.`, best: "This is the best order we found.", start: ({ t, s }) => `You leave from ${s} at ${t}.` },
    climb_none: "The height data has a gap on this walk, so we can't say how steep it is.", entrance: ({ p }) => `This walk ends here: ${p}.`, entrance_unsure: "We couldn't confirm this entrance. Ask before you go.", crossings: ({ n }) => s_(n, "street crossing"), street_lifts: ({ n }) => `${s_(n, "elevator")} on the way in the street`, steep_key: "Steep part of a walk: bars over 5%, dense bars over 8%",
    poor: ({ min }) => `But you would have ${durEn(min)} with nothing planned.`, poor_late: ({ t }) => `Another order brings you back at ${t}.`, cant_add: ({ p }) => `${p} doesn't fit with your other places.`, instead: ({ p, t }) => `In place of ${p}, back at ${t}`, today_from: ({ t }) => `It is already later, so the day starts at ${t}.`,
    wc_h: "Accessible restrooms close by", wc_trains: "Open while trains run", st_closures: "Closed elevators here, by date", st_none_listed: "No closure is listed here in the months we have.", now_trains: "Where the trains are now", now_other: "Another station", print_btn: "Print the directions", photo_of: ({ p }) => `Restroom at ${p}`,
    legend_h: "What the marks mean",
    legend: { stop: "Your places, in order", line: "Oedo Line", line_far: "Your trains: Oedo Line and Asakusa Line", elevator: "Street elevator you use", closed: "Closed on your date", unknown: "Closure dates not published", nopath: "No steps from us yet", walk: "Walk avoiding stairs", unsure: "Walk we are less sure of", restroom: "Accessible restroom", train: "Train right now", faded: "No elevator way at this hour" },
    pin_place: ({ p, i, t }) => `Stop ${i + 1}: ${p}, arrive ${t}`, pin_station: ({ s }) => `${s} Station. Open it to see inside.`, pin_add: ({ p }) => `${p}. Add it to your day.`, pin_exit: ({ s, e }) => `Street elevator, ${s}, ${exitEn(e)}`,
    describe_btn: "Describe this map", describe_h: "This map in words", close: "Close",

    // ── time and playback ──
    clock: "Time of day", play: "Watch the day", pause: "Pause", next_stop: "Next stop", prev_stop: "Previous stop",
    clock_say: { street: ({ t, p }) => `${t}, on the street to ${p}`, inside: ({ t, s }) => `${t}, inside ${s} Station`, train: ({ t, s }) => `${t}, on the train to ${s}`, place: ({ t, p }) => `${t}, at ${p}`, wait: ({ t, s }) => `${t}, free time near ${s}`, back: ({ t, s }) => `${t}, back at ${s}` },
    play_note: "Trains here follow the timetable.",

    // ── the day, stop by stop ──
    list_h: "Directions for your day", start_at: "Leave at", stay: "Time here", start_station: "Start and end at", settings: "Change start time or station",
    leave: ({ t, s }) => `${t} Leave from ${s}`, in_h: ({ s, e }) => `Go in at ${s}, ${exitEn(e)}`, exit_h: ({ s, e }) => `Go out at ${s}, ${exitEn(e)}`, street_exit: ({ e }) => `Elevator at ${exitEn(e)}`,
    train_far: ({ line, a, b, n, s }) => `${line}, ${a} to ${b}, platform ${n}, to ${s}`, change_far: ({ s, min, line }) => `Change at ${s} to the ${line}, by elevator, about ${durEn(min)}.`, far_guess: "Times inside Asakusa station and between the two lines at Daimon are our estimate. Toei publishes no way inside for them.",
    train: ({ a, b, n }) => `Oedo Line, ${a} to ${b}, platform ${n}`, change: ({ t, n }) => `Change trains at Tochomae at ${t}. Go to platform ${n}.`, same_station: ({ m, min }) => (m ? `No train here: ${distEn(m)} on the street, about ${durEn(min)}.` : `No train here: about ${durEn(min)} on the street. This is our estimate.`), street_to: ({ p }) => `Street to ${p}`, hill: ({ pct, m }) => `Steep: up to ${pct}%. ${distEn(m)} of it is steeper than 5%.`, steepest: ({ pct }) => `Steepest part: ${pct}%.`, steepest_known: ({ pct }) => `Steepest part we know: ${pct}%. The rest has no height data.`, steepest_none: "We have no height data for these streets.", total: ({ m, min }) => (m ? `About ${distEn(m)} on the street, ${min} min` : `About ${min} min on the street`), long_day: ({ min }) => `This is a long day: ${durEn(min)}. Take out a place to make it shorter.`, no_lunch: "There is no time for lunch in this plan. Bring food, or take out a place.", late_shut: ({ t }) => `You can't leave before ${t}.`, late_open: ({ t, was }) => `You leave at ${t}, not ${was}, because the first place opens later.`,
    until: ({ a, b }) => `${a} to ${b}`, about: ({ min }) => `about ${durEn(min)}`, elevators: ({ n }) => `${s_(n, "elevator")} on the way`,
    food: { h: "Places to eat near here", away: ({ m }) => (m < 75 ? "Right by the entrance" : `About ${distEn(m)} away in a straight line`), inside: "Inside the garden", shut: "Closed that day", call: "Call first", say: "Tap one to see what is known about getting in with a wheelchair, and who says so.", map: "Map", guide: ({ places }) => `To eat near here: ${list(places, "or")}. The day page says what is known about getting in.`, note: ({ d }) => `We read these pages on ${d}. We haven't been there. Holidays and last orders differ, so call or look before you go.`,
      by: { venue: "Source: the restaurant", building: "Source: the building", city: "Source: Tokyo government guide", ward: "Source: the ward", guide: "Source: access guide" } },
    lunch: ({ t }) => `${t} An hour for lunch near here`, spare: ({ min, p }) => `You have ${durEn(min)} to spare. Stay longer at ${p}, or take a break.`,
    back_at: ({ t, s }) => `${t} Back at ${s}`, last: ({ t, s }) => `The last train that gets you back with elevators at both ends leaves ${s} at ${t}.`, late: ({ t, s }) => `Your last chance back is close: the train at ${t} from ${s}.`,

    // ── inside a station ──
    step: {
      elevator: ({ from, to }) => `Elevator from ${from} to ${to}`, walk: ({ m }) => `${distEn(m)} along the passage`, gate: "Ticket gates", platform: ({ n }) => `Platform ${n}`, street: "Street",
      closed: ({ from, to, a, b }) => `Elevator from ${from} to ${to}. Closed ${a} to ${b}. The way stops here.`,
    },
    level: ({ n }) => (n >= 0 ? "the street" : n > -1 ? "just below the street" : Number.isInteger(n) ? `floor B${-n}` : `between B${Math.floor(-n)} and B${Math.ceil(-n)}`),
    slope_unknown: "We don't show slopes inside this station yet.", below: ({ e }) => `This way starts below the street, at ${exitEn(e)}. The data doesn't show how to get there from the street, so check before you go.`,
    unlisted: ({ s }) => `One elevator at ${s} is not in the Toei list. Someone else may run it, so we can't see when it closes.`,
    cut_label: ({ s }) => `Drawing of the way through ${s} Station. The same way is written out below.`, cut_note: "Simple drawing. Heights are not to scale.", cut_open: ({ s }) => `See inside ${s}`, cut_text: "Your way through the station", cut_follow: ({ n }) => `Follow the white line from 1 to ${n}. The list explains each number.`, cut_breaks: ({ n }) => `The way stops at ${n}, because that elevator is closed.`, way_in: "Street to train", way_out: "Train to street",
    door: ({ list: xs }) => `Wait at ${list(xs.map(([c, n]) => `car ${c}, door ${n}`), "or")}.`, door_why: ({ mo }) => `Toei treated the platform there to make the gap smaller (Toei chart, ${mo}).`, door_none: ({ s, mo }) => `At ${s}, no door meets Toei's target for a small gap (Toei chart, ${mo}). Ask station staff for a ramp.`, door_unknown: "We don't know the gap between train and platform here. Ask station staff.",

    // ── the walk to the door ──
    walk: ({ m, min }) => `${distEn(m)} on the street, about ${durEn(min)}`, walk_none: ({ min }) => `About ${durEn(min)} on the street. This is our estimate. We have no checked route yet.`,
    climb: ({ up, down }) => `Up ${up} m, down ${down} m`, flat_ish: "No part steeper than 5% in the height data.", steep: ({ pct, m }) => `Steepest part: about ${pct}%. ${distEn(m)} of the walk is steeper than 5%.`, steep_what: "5% means 5 m up for every 100 m.",
    sure: { "two-sources": "Two maps agree on this walk. We haven't been there.", "map-only": "From one map, OpenStreetMap. We haven't been there.", conflict: "Our two maps disagree about this walk. Check it before you go.", none: "Street not checked." },
    walk_avoid: "The walk avoids the stairs on the map. Curbs and road works may be missing.", walk_between: ({ p, p2, m, min }) => `Go by street from ${p} to ${p2}: ${distEn(m)}, about ${durEn(min)}. No station needed.`, walk_profile: ({ m, up }) => `Height along the walk: ${distEn(m)}, up ${up} m`, open_walk: "Open in a map app", height_src: "Heights: GSI elevation tiles, processed by us", src_link: "Sources and licenses",

    // ── a place ──
    acc_short: { partly: "Partly step-free", "not-checked": "Not confirmed" },
    acc: { "step-free": "Step-free way in, says an official source", partly: "Partly step-free, says an official source", "not-checked": "Step-free way in not confirmed" },
    site: "Official site", acc_page: "Access page", free: "Free", yen: ({ n }) => `¥${n.toLocaleString("en-US")}`, open: ({ a, b }) => `Open ${a} to ${b}`, no_hours: "Opening hours not confirmed.", shut_on: ({ d }) => `Closed on ${d}`, unsure_on: ({ d }) => `Its official site doesn't confirm that it opens on ${d}.`,
    no_way: ({ p, t }) => `No elevator way to ${p} until ${t}.`, other_station: ({ s, p }) => `${s} (Tokyo Metro) may be closer to ${p}. We have no elevator closure dates for it.`,
    wc_place: "Accessible restroom here, says an official source", wc_year: ({ y }) => `checked in ${y}`, first_map: ({ n }) => `Blue: ${n} stations with our elevator steps. White: other Oedo Line stations, with Toei's list only.`, wc_near: ({ m }) => (m < 15 ? "Accessible restroom right here" : `Accessible restroom ${distEn(m)} away`), wc_none: "No accessible restroom found nearby in the city's data.", wc_hours: ({ a, b }) => `Open ${a} to ${b}`, wc_all: "Open all day", wc_bed: "Adult changing bed", wc_ostomy: "Ostomy sink", ready_kids: "Baby changing tables near both", wc_baby: "Diaper table", wc_photo: ({ mo }) => `Photo from the city's data, ${mo}`, wc_busy: "We can't see if it is free right now.",

    // ── play with the route ──
    act: { earlier: "Earlier", later: "Later", longer: "Stay longer", shorter: "Shorter", swap: "Swap", remove: "Remove", add: "Add a place", best: "Use the best order", undo: "Undo", more: "Change this stop" },
    act_say: { earlier: ({ p }) => `Move ${p} earlier`, later: ({ p }) => `Move ${p} later`, longer: ({ p, min }) => `Stay ${min} minutes longer at ${p}`, shorter: ({ p, min }) => `Stay ${min} minutes less at ${p}`, swap: ({ p }) => `Swap ${p} for another place`, remove: ({ p }) => `Remove ${p}`, add: ({ p }) => `Add ${p} to your day` },
    works: { same: "Works. You're back at the same time.", later: ({ min, t }) => `Works. You're back ${durEn(min)} later, at ${t}.`, earlier: ({ min, t }) => `Works. You're back ${durEn(min)} earlier, at ${t}.` },
    cant: { closed: ({ s, b }) => `That order doesn't work. The elevators at ${s} are closed until ${b}.`, hours: ({ p }) => `That order doesn't work. ${p} isn't open at that time.`, train: "That order doesn't work. It ends after the last train you can use.", long: "That is more than fits in one day." },
    fixed: "We keep this order.", first_already: "Already first", last_already: "Already last", stay_min: "This is the shortest visit we plan.",
    add_h: "Add a place", add_find: "Find a place", add_filter: "Only places with a confirmed step-free way in", add_none: "No place has that name here.", add_full: "A day holds 5 places. Remove one to add another.", added: "In your day",
    swap_h: ({ p }) => `Swap ${p} for`, swap_item: ({ p, t }) => `${p}. You're back at ${t}.`, swap_none: "No other place fits here on this date. Try leaving earlier or another date.", swap_keep: ({ p }) => `Keep ${p}`,
    ready_h: "Ready days", ready_use: "Show this day", ready_sum: ({ n, b }) => `${s_(n, "place")}, back at ${b}`,

    // ── places that did not fit ──
    out_h: "Not in this day", out: { "closed-day": "Closed on this date.", "unsure-day": "Its official site doesn't confirm that it opens on this date.", steep: "Every street we know to it has a part steeper than 8%, and you asked to avoid those.", "no-path": "We don't have the elevator steps for a station near it yet.", "no-fit": "It doesn't fit with your other places.", closed: ({ s, b }) => `The elevators at ${s} are closed until ${b}.` },
    fix_h: "Ways to make it fit", fix: { early: ({ t }) => `Leave at ${t}`, day: ({ d }) => `Go on ${d}`, swap: "Swap it", stay: ({ s, a, b }) => `Leave ${s} by ${a}, or stay near it until ${b}` },

    // ── empty, loading, offline, error and odd dates ──
    load_day: "Building your day", load_map: "Your day is ready. The streets are loading.", load_now: "Looking for the next trains",
    offline: "You're offline. This day still works. Live trains come back when you're connected.", online: "You're back online.",
    err_data: "We couldn't load the station data. Check your connection and try again.", err_map: "The street map didn't load. The simple map and the list show the same day.", err_live: "We can't get live trains right now. The train times here come from the timetable.", err_link: "This link didn't work, so no trip is open. Tap Plan my day to make one.", err_part: ({ d, places, s }) => `Part of this link didn't work. We opened ${d}, with ${list(places, "and")}, from ${s} station.`, err_place: "This device didn't share its location. Pick a station from the list.", retry: "Try again",
    empty_h: "Your day is empty", empty: "Tap a place on the map, or tap Plan my day.",
    noplan_h: "Nothing fits this day", noplan: "Try leaving earlier, take fewer places, or pick another date.", noplan_late: "It is too late to start this day. Leave earlier, or pick tomorrow.",
    past: ({ d }) => `${d} has passed. Pick a new date and keep the same places.`, past_btn: "Show the next date", range: "This site covers January 1 to December 31, 2027. Pick a date in that time.", hours_later: "Opening hours after March 31 are the usual weekly ones. Check each place before you go.",
    unpub_h: "Not known yet", unpub: ({ mo }) => `Toei hasn't published the closures for ${mo} yet. Dates come out month by month.`, unpub_do: "You can plan the day now. Open your link again when the dates are out.", unpub_try: ({ mo }) => `See a month with dates: ${mo}`,

    // ── the four elevator states ──
    state: { ok: "No closure listed", closed: "Closed on this date", "not-published": "Closure dates not published yet", "no-path": "We don't have the steps yet", uncovered: "Not in Toei's list" },
    state_more: {
      ok: "The data has a full elevator way from the street to the platform, and Toei lists no closure that day.", closed: "Toei plans to close an elevator here on this date.",
      "not-published": "The data has a full elevator way from the street to the platform. We can't say yet which days it is closed.", "no-path": "Toei says every station has one elevator route. We don't have the steps for this station yet, so our plans don't use it. Ask Toei staff for the way.", uncovered: "Another railway runs the station or its elevators. We can't see when they close, so ask station staff.",
    },
    not_listed: "Not in the Toei list", st_uncovered: ({ s }) => `${s} is not in Toei's elevator list, because another railway runs the station or its elevators. We can't see when they close. Ask station staff.`, net_uncovered: ({ n, s }) => `${n} station numbers are not in Toei's list, because another railway runs the station or its elevators: ${s}. We can't see when they close.`,

    // ── check a station ──
    st_h: "Is an elevator closed at my station?", st_lead: "Pick any Toei subway station and a date.", st_find: "Station name or number", st_none: "No Toei station has that name. JR and Tokyo Metro stations are not here.", st_pick: "Pick a station", st_pick_exit: "Pick an exit", st_outside: "Outside those hours: ",
    st_toei: "Toei says every station has one elevator route. We don't have the steps for this station yet.", st_toei_exit: ({ xs }) => `Toei's list names the elevator at ${list(xs, "and")}.`, st_lifts_h: "Toei's elevators here, from the street down", st_lifts_note: "These are all the elevators on Toei's list for this station. We don't have the steps between them.", st_lift_shut: ({ a, b }) => `Closed ${a} to ${b}`, st_translated: "Translated by us. The Japanese is Toei's.",
    // slopes and widths inside a station, from the ministry's data: lo and hi in percent or meters, as the ministry sorts them
    inside_slope: ({ lo, hi }) => (hi ? `The steepest ramp inside is over ${lo}%, up to ${hi}%.` : "No slope is recorded inside on this way."), inside_width: ({ lo, hi }) => (hi === 1 ? "The narrowest passage is recorded as under 1 m. Check it against your width." : hi ? `The narrowest passage is ${lo} to ${hi} m wide.` : `Every passage is ${lo} m wide or more.`), inside_step: "No step is recorded.", inside_end: "The last meters to the street are not in this data.",
    inside_src: "Slopes and widths come from the land ministry's station data. Nobody has measured them for us.", inside_link: "See the ministry's data", door_note: "We don't know when the street door at exit A1 is open. Ask the station staff before you rely on it.",
    st_name: ({ s }) => `${s} Station`, st_line: { A: "Asakusa Line", I: "Mita Line", S: "Shinjuku Line", E: "Oedo Line" }, st_date: "Date",
    st_answer: ({ e, n, min }) => `Use ${exitEn(e)}. It is ${s_(n, "elevator")} and about ${durEn(min)} from the street to the platform.`, st_only: ({ e }) => `In the data, ${exitEn(e)} is the only full elevator way in.`,
    st_clear: ({ s, d }) => `Toei lists no elevator closure at ${s} on ${d}.`, st_clear_note: "The list shows planned daytime closures only.", st_closed: ({ s, d, a, b }) => `At ${s} on ${d}, elevators are closed ${a} to ${b}.`, st_blocked: ({ t }) => `Until about ${t}, the data shows no elevator way between the street and the platform here.`, st_open_way: ({ e }) => `You can still use ${exitEn(e)}.`, st_cant_tell: "We don't know yet if another elevator helps here. Ask station staff.",
    st_unknown: ({ mo }) => `Toei hasn't published the closures for ${mo} yet.`, st_which: "Which elevator", st_onroute: "On the station's main elevator way", st_offroute: "Not on the station's main elevator way", st_floors: ({ from, to }) => `Floors ${from} to ${to}`,
    st_next: ({ d, a, b }) => `Next listed closure: ${d}, ${a} to ${b}`, st_next_none: ({ mo }) => `After this date, no closure is listed here through ${mo}.`, st_month: ({ mo }) => `All closures here in ${mo}`, st_near: "Places near this station", st_plan: ({ s }) => `Start a day from ${s}`, st_save: "Copy the link to this station", st_q: ({ s }) => `Is ${s} Station wheelchair accessible?`,

    // ── I'm in Tokyo now ──
    now_h: "Stations near me now", now_where: "Which station?", now_locate: "Find the closest one", now_private: "Your location stays on this device.", now_time: ({ t }) => `It is ${t} in Tokyo.`, now_near: ({ s, m, e }) => `${s} is closest: ${distEn(m)} in a straight line to the elevator at ${exitEn(e)}.`,
    now_ok: ({ e, min }) => `Go in at ${exitEn(e)}. It takes about ${durEn(min)} to reach the platform by elevator.`, now_closed: ({ s, b, t }) => `The elevators you need at ${s} are closed until ${b}. Work can run late, so count on ${t}.`, now_closing: ({ s, a, t }) => `The elevators you need at ${s} close at ${a}. That is too soon to count on them, so wait until about ${t} or use another station.`, now_else: ({ s, m }) => `Try ${s}, ${distEn(m)} away in a straight line. No closure is listed there now.`, now_plan: "Plan the rest of today from here", now_walk: "Places you can reach on the street from here", now_else_none: "We found no other Oedo Line station close by. Ask station staff for another way.",
    now_next: "Next trains you can reach by elevator", now_train: ({ t, s, n }) => `${t} toward ${s}, platform ${n}`, now_in: ({ min }) => `in ${durEn(min)}`, now_none: "No more trains tonight that you can reach by elevator.", now_first: ({ t }) => `The first one tomorrow leaves at ${t}.`,
    live: ({ t }) => `Live trains, read at ${t}`, live_between: ({ s, s2 }) => `Between ${s} and ${s2}`, live_at: ({ s }) => `At ${s}`, live_delay: ({ min }) => `${min} min late`, live_ok: "On time", live_note: "Toei gives the station or the stretch between two stations, not the exact spot.", timetable: "From the timetable",

    // ── closures by date ──
    net_h: ({ mo }) => `Elevator closures on the Toei subway, ${mo}`, net_h1: "Which Tokyo subway elevators are closed on your day?", net_lead: "Pick a date. Every Toei station with a planned daytime closure lights up.", net_day: ({ n, s, d }) => `${d}: ${s_(n, "elevator")} closed at ${s_(s, "station")}`, net_zero: ({ d }) => `${d}: no daytime closure listed`, net_month: ({ n, s, days, mo }) => `${mo}: ${s_(n, "closure")} at ${s_(s, "station")}, on ${s_(days, "day")}`, net_all: "All lines", net_line: ({ line }) => `${line} only`, net_list: "The same dates as a list", net_label: "Map of the four Toei subway lines. The closed stations are also in the list.", net_scope: "Toei runs 4 of Tokyo's subway lines. JR and Tokyo Metro are not here.", net_go: ({ s }) => `Open ${s}`, net_plan: "See what it does to a day",


    ab_help_h: "What helps you use this site",
    ab_help: { steps: "“Guide me step by step” shows one step at a time in large words, and your screen stays on if your device allows it.", listen: "Listen reads a step aloud. We ask your device to use a voice stored on it.", staff: "The staff card shows your question in Japanese, on every station step.", keys: "Every button works with a keyboard, and the map is also written as a list.", offline: "Save for offline keeps the site and the part of the map you have seen on your device.", tested: "We checked it with automatic tests in one browser, and by hand on an iPhone and an Android phone. We have not tested it with every screen reader or phone. If something doesn't work for you, please write to us." },
    ab_photo_h: "Photos", ab_photo: "All photos are cropped and made smaller.", 
    ab_src: {
      toei: "Train times and ways inside stations: Bureau of Transportation, Tokyo Metropolitan Government, and the Association for Open Data of Public Transportation, CC BY 4.0. Changed by us.",
      dates: "Closure dates: Toei's open data table, CC BY 4.0. If a month is not in the table yet, we read the dates from the schedules on Toei's website. Those are not covered by CC BY 4.0.",
      live: "Live trains: Toei data from the Public Transportation Open Data Center, CC BY 4.0.", door: "Car and door numbers: facts from Toei's platform gap chart, March 2020.",
      streets: "Map, tracks and walks: © OpenStreetMap contributors, ODbL, with map tiles from Protomaps.", network: "Second source for some walks: walking networks from Japan's Ministry of Land, Infrastructure, Transport and Tourism, Public Data License 1.0.", height: "Heights: Geospatial Information Authority of Japan. Changed by us.",
      restroom: "Restrooms and their photos: Bureau of Social Welfare, Tokyo Metropolitan Government, CC BY 4.0. Changed by us.", daredemo: "Entrance surveys (Daredemo Tokyo): Tokyo Metropolitan Government, CC BY 4.0. Changed by us.", lunch: "Places to eat: each one links to the page that speaks about access. Some come from the list of accessible restaurants of the Tokyo Metropolitan Government (March 2024), CC BY 4.0. Changed by us.", places: "Places: days and hours read on official sites on December 29 to 31, 2026. Where a site gives no hours or dates, we say so.", font: "Typefaces: Radio Canada (The Radio-Canada Project), Radio Canada Big (The Radio Canada Big Project) and Noto Sans (The Noto Project), SIL Open Font License.", software: "Map software: MapLibre GL JS, BSD 3-Clause License.",
    },
    foot: "Public transport data in this app comes from the Public Transportation Open Data Center and is based on data provided by the operators. Its accuracy and completeness are not guaranteed. Please do not contact the operators about this app.", unofficial: "This is not an official Toei service.", fetched: ({ d }) => `Data from ${d}`,

    // ── card for station staff: the card is always Japanese, this is what it means ──
    card_btn: "Card to show staff", card_h: "Show this to station staff", card_any: "Show this to staff at your hotel or a shop", taxi_btn: "Long street: card to ask for a taxi", card_mean: "It says", card_next: "Another card", card_note: "The Japanese on the card is machine translated and checked by a Japanese speaker.", card_reply_h: "Staff can tap an answer", card_reply: { yes: "Yes", no: "No", come: "Staff will take you", wait: "Please wait" },
    card: { elevator: ({ s }) => `Excuse me. I can't use stairs. Where is the elevator from the street into ${s} Station?`, exit: ({ e }) => `Excuse me. I can't use stairs. Please show me where the elevator to ${exitEn(e)} is.`, platform: ({ s, line }) => `Excuse me. I'm going to ${s} by train${onEn(line)}. I can't use stairs. Please show me the elevator to the right platform.`, ramp: ({ s, line }) => `Excuse me. I'm going to ${s} by train${onEn(line)}. Could you please get a ramp ready for me to get on and off?`, closed: "Excuse me. This elevator is closed. Is there a way without stairs or escalators?", restroom: "Excuse me. Where is the accessible restroom?", taxi: ({ p }) => `Excuse me. Could you please call a taxi that I can enter in my wheelchair? I'm going to ${p}.` },

    // ── share, save, print ──
    share: "Share this day", copy: "Copy link", copied: "Link copied", copy_fail: "Copy didn't work. Here is the link:", print: "Print", share_note: "The link holds the date, places and times. Nothing about you.",
    print_h: ({ d, s }) => `${d}, from ${s}`, print_note: ({ d }) => `Printed from tokyostepfree.com. Closures checked on ${d}. Look at the notices at the station.`,

    // ── said by a screen reader, one message per change ──
    say: {
      ready: ({ d, n, b }) => `Your day for ${d} is ready. ${s_(n, "place")}, back at ${b}.`, date: ({ d, why, b }) => `${d}. ${why} Back at ${b}.`, moved: ({ p, i, of, b }) => `${p} is now stop ${i + 1} of ${of}. Back at ${b}.`,
      stay: ({ p, min, b }) => `${durEn(min)} at ${p}. Back at ${b}.`, removed: ({ p, n }) => `${p} removed. ${s_(n, "place")} left.`, added: ({ p, i, b }) => `${p} added as stop ${i + 1}. Back at ${b}.`, swapped: ({ p, p2, b }) => `${p2} instead of ${p}. Back at ${b}.`, undone: "Undone.", best: ({ b }) => `Best order. Back at ${b}.`,
      station: ({ s, state }) => `${s} Station. ${state}.`, closed_panel: "Closed. Back to your day.", found: ({ n }) => (n ? `${s_(n, "result")}` : "No results"), live: ({ n }) => `${s_(n, "live train")} on the map.`,
    },

    // ── "Describe this map" ──
    dirs: ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"],
    desc: {
      open: ({ d, n, s, a, b }) => `This map shows your day in central Tokyo on ${d}: ${s_(n, "place")}. You leave ${s} at ${a} and are back at ${b}.`,
      line: "North is up. The Oedo Line is a loop around the center of the city, with a branch to the northwest.",
      stop: ({ i, p, t, was, m, dir, s, m2, min }) => `Stop ${i + 1} is ${p}, from ${t} to ${was}. It is ${distEn(m)} ${dir} of ${i ? "the stop before" : "your start"} in a straight line. ${s} is its station.${m2 ? ` From there the walk is ${distEn(m2)}, about ${durEn(min)}.` : ""}`,
      closed: ({ s, a, b }) => `Closed elevators on this date: ${s}, ${a} to ${b}.`, clear: "Toei lists no closure at our Oedo Line stations on this date.", unknown: "Closure dates for this month are not published yet.", empty: "There are no places in your day yet. The map shows the Oedo Line and the places you can add.",
    },

    // ── page titles, descriptions and share text ──
    seo: {
      home: { title: "Tokyo Subway Without Stairs: Wheelchair and Stroller Trips", desc: "Answer 3 quick questions and get a day trip in Tokyo that uses only elevators in the subway. For wheelchair users and parents with strollers. Free.", share: "See Tokyo by subway without stairs. Answer 3 quick questions and get your day trip." },
      day: { title: ({ d }) => `My day in Tokyo by elevator, ${d}`, desc: ({ places, a, b }) => `${list(places, "and")}. Leave at ${a}, back at ${b}.`, share: ({ d, places }) => `Our day in Tokyo by subway elevator, ${d}: ${list(places, "and")}.` },
      station: { title: ({ s }) => `${s} Station Elevator: Exit, Map, Closed Days`, desc: ({ s, e, n }) => `At ${s} Station, use ${exitEn(e)}: ${s_(n, "elevator")} from the street to the platform. See the way inside and the days Toei closes them.`, share: ({ s }) => `Where the elevator is at ${s} Station, and when it is closed.` },
      station_dates: { title: ({ s }) => `${s} Station Elevator: Closed Days`, desc: ({ s }) => `The days Toei plans to close elevators at ${s} Station, with hours, floors and place. Pick a date to check.`, share: ({ s }) => `Days with closed elevators at ${s} Station.` },
      closures: { title: ({ mo }) => `Tokyo Subway Elevator Closures by Date, ${mo}`, desc: ({ mo }) => `Planned elevator closures on the Toei subway in ${mo}: Oedo, Asakusa, Mita and Shinjuku lines. Pick a date and see the map and the hours.`, share: ({ n, s, mo }) => `${s_(n, "elevator closure")} at ${s_(s, "Tokyo subway station")} in ${mo}. See them by date.` },
      dev: { title: "Tokyo Elevator Closures: Free GTFS-Realtime Feed", desc: "Planned elevator closures on the Toei subway as a GTFS-Realtime feed and JSON, in English and Japanese. No key needed.", share: "Toei subway elevator closures as a GTFS-Realtime feed." },
      about: { title: "About Tokyo Step-Free: What We Know and Don't", desc: "Where the elevator, train and street data comes from, what is missing, and how we decide that a way works without stairs.", share: "What Tokyo Step-Free knows, and what it doesn't." },
    },

    // ── short answers under the map, in the words people search with ──
    qa_h: "Short answers",
    qa: {
      wheelchair: { q: "Is the Tokyo subway wheelchair accessible?", a: ({ n }) => `Toei says every one of its stations has one elevator route from the street to the platform. We give the full steps for ${s_(n, "Oedo Line station")} and check them against the closure dates. Some places you visit are only partly step-free, and we say which.` },
      stroller: { q: "Can I take a stroller on the Tokyo subway?", a: "Use the same route as a wheelchair: elevators all the way. The route has no stairs inside the stations." },
      where: { q: "Which exit has the elevator?", a: ({ n, of }) => `At ${n} of these ${of} stations, only one exit has a full elevator way in the data. Tap a station and we show you that exit on the map.` },
      closed: { q: "When are Tokyo subway elevators closed?", a: ({ mo, a, b }) => `Toei closes elevators for inspection and other work, on different days for different stations. In ${mo}, every daytime closure on the list is from ${a} to ${b}. We know this for Toei only, not for Tokyo Metro or JR.` },
    },
  },

  ja: {
    brand: "Tokyo Step-Free", tagline: "エレベーターで行く東京", skip: "地図と予定へ進む", lang_label: "言語（Language）", nav: "メインメニュー",
    nav_day: "一日の予定", nav_now: "近くの駅の運行・点検状況", nav_station: "駅を調べる", nav_closures: "停止日一覧", nav_dev: "オープンデータ", nav_about: "このサイトについて",
    mt: "この日本語は機械翻訳です。2027年1月1日時点の文章は、日本語話者が確認しました。",
    noscript: "このページは端末上で予定を作るため、JavaScriptが必要です。エレベーターの停止日は「停止日一覧」のページでも読めます。",

    h1: "エレベーターが止まる日も、東京をめぐる", why1: "エレベーターが止まると、ホームから先へ進めなくなることがあります。",
    lead: "出かける日と行きたい場所を選ぶと、一日の予定ができます。エレベーターが止まる日は、それに合わせて順番や時刻が変わります。",
    scope: "移動には都営大江戸線（浅草寺へは浅草線も）を使います。駅での上下の移動は、エレベーターだけです。",
    day_h: ({ d }) => `${d}の予定`,
    sum: ({ n, a, b }) => `${n}か所。${a}に出発し、${b}ごろ戻ります`,
    facts: ({ n, m }) => `エレベーターを${n}回利用、屋外の移動${distJa(m)}`,
    try_day: ({ d }) => `エレベーターが止まる日は？ ${d}を見る`, back_day: ({ d }) => `${d}に戻る`, day_before: "前の日の予定を見る", sw: { ok: "経路に停止なし", shut: "エレベーター停止" },
    sample: "これは一例です。内容は自由に変えられます。",

    // ── the setup window ──
    who: "車いすやベビーカーをご利用の方へ。3つの質問に答えると、駅でエレベーターだけを使う一日の予定ができます。",
    ask: {
      plan: "予定を作る", example: "停止で変わる一日を見る", wait: "少しお待ちください", up: "次の場所", down: "前の場所", cant: ({ d }) => `${d}は選べません`, steps: { day: "出かける日", see: "行きたい場所", stay: "宿泊先の最寄り駅" },
      n: ({ n, of }) => `質問 ${n}／${of}`, back: "戻る", next: "次へ", show: "予定を見る", close: "この画面を閉じる",
      day_h: "いつ出かけますか", day_tip: ({ a, b }) => `${a}から${b}まで選べます。`, cal: { key: "エレベーターの停止予定がある日", prev: "前の月", next: "次の月", month: "月" },
      unknown: ({ mo }) => `${mo}のエレベーター停止予定は、まだ公表されていません。一日の予定は作れますが、出かける前にもう一度ご確認ください。`,
      see_h: "どこへ行きたいですか", see_tip: "1～5か所を選んでください。回る順番は自動で決まります。", pick_me: "おまかせで選ぶ", picked: ({ p }) => `選びました：${p}。「次へ」を押すか、選び直してください。`, pick_none: "その日のおすすめはありません。行きたい場所を選んでください。",
      count0: "まだ選んでいません。1～5か所を選んでください。", count: ({ n, places }) => `${n}か所を選択（5か所まで）：${places.join("、")}`, full: "一日に選べるのは5か所までです。先に1つ外してください。",
      filter: "表示", free: "段差なしのみ", all: "すべての種類", show_all: ({ n }) => `${n}か所すべてを見る`, show_more: ({ n }) => `段差のある場所や未確認の場所も含めて${n}か所を見る`, no_free: "この種類には、段差なしで入れると確認できた場所がありません。", missing: "東京スカイツリーと渋谷は掲載していません。このサイトの計画は大江戸線と、浅草寺へ行く浅草線の区間だけを使うためです。", missing_link: "都営地下鉄の全駅のエレベーター停止日", missing_url: "/ja/closures/", drop: ({ p }) => `${p}を外す`, groups: { view: "展望", green: "庭園・公園", temple: "お寺・神社", museum: "美術館・博物館・宮殿", shop: "買い物・食事" },
      acc: { "step-free": "段差のない入口あり", partly: "一部のみ段差なし", "not-checked": "段差のない入口は未確認" }, near: { akabanebashi: "東京タワー", "aoyama-itchome": "青山", "azabu-juban": "麻布", daimon: "浜松町", "higashi-shinjuku": "新宿の東側", "kokuritsu-kyogijo": "国立競技場、千駄ヶ谷", roppongi: "六本木", "shinjuku-nishiguchi": "新宿の北西側", tochomae: "新宿の西側、都庁", "ueno-okachimachi": "上野", yoyogi: "代々木、新宿の南" }, shut: ({ d }) => `${d}は休み`,
      stay_h: "どこに泊まりますか", stay_tip: "宿泊先の最寄り駅を選んでください。この駅から出発し、この駅に戻ります。", hotel: { open: "地図で宿泊先をタップして探す", tip: "地図を動かして、宿泊先の場所をタップしてください。このサイトで扱う駅のうち、いちばん近い駅を選びます。", map: "東京の地図。矢印キーで動かし、Enterキーで中央の地点を選びます。", zin: "拡大", zout: "縮小", keep: "タップした場所は端末の中だけで使います。保存も送信もしません。", near: ({ s, e, m }) => `いちばん近いのは${s}駅です。${exitJa(e)}のエレベーターまで直線で約${distJa(m)}です。実際の道のりはこれより長くなります。`, far: "少し遠い場所です。ほかの路線の駅のほうが近いかもしれません。", fail: "地図を読み込めませんでした。下の一覧から駅を選んでください。" }, dont: "まだ決まっていない", dont_more: ({ s }) => `${s}駅から出発します。あとで変えられます。`,
      closed: ({ a, b }) => `この日は${a}～${b}にエレベーター停止`, time: "何時に出発しますか", slow: "ゆっくり移動したい", slow_note: "移動時間を長めに見積もり、停止の30分前からは、そのエレベーターを使わない予定にします。", ramp: "乗車時にスロープが必要", ramp_note: "乗車のたびに10分の余裕を加えます。このサイトが決めた目安で、都営地下鉄が案内している時間ではありません。", gentle: "急な坂を避ける（8%超）", gentle_note: "高さのデータがある道だけ確認できます。", gentle_out: ({ places }) => `次の場所は予定から外れます：${places.join("、")}。確認できる道のすべてに、8%を超える坂があります。`, steep: "途中に8%を超える坂あり",
      weekdays: ({ mo }) => `${mo}の停止予定は、すべて平日です。`, no_shinjuku: "新宿駅の近くに泊まる場合：新宿駅の詳しい道順はまだないため、選べません。都庁前駅と新宿西口駅が近くです。",
      need_day: "先に日付を選んでください。", day_range: ({ a, b }) => `${a}から${b}までの日付を選んでください。`, need_place: "1か所以上選ぶか、「おまかせで選ぶ」を押してください。",
    },
    trip: { own: ({ d, places, s }) => `${d}の予定：${places.join("、")}。${s}駅から出発します。`, example: ({ d, places, s }) => `${d}の予定の例：${places.join("、")}。${s}駅から出発します。`, shared: ({ d, places, s }) => `${d}の共有された予定：${places.join("、")}。${s}駅から出発します。` },
    photo: "写真：", photo_cut: "一部を切り抜いています。", redo_short: "変える", more_notes: ({ n }) => `ほか${n}件`, notes_show: "詳細を見る", notes_hide: "詳細を閉じる", full_map: "全画面", full_close: "地図を閉じる", say_full: ({ on }) => (on ? "地図を画面いっぱいに表示しました。" : "地図を元の大きさに戻しました。"), around: ({ s }) => `${s}駅の停止を避けています`, guide: {
      start: "行き方を順番に見る", start_note: ({ n }) => `全${n}手順。絵・地図・音声つき`, print_busy: "印刷の準備をしています", say_staff: "駅係員に見せる", say_shut: "着いたときにエレベーターが止まっていたら", say_wc: "トイレを探すとき", n: ({ n, of }) => `手順 ${n}／${of}`, finish: "終わる", listen: "音声で聞く", stop: "止める", hint: "音が出ないときは、音量とマナーモードの設定を確認してください。", none: "この端末には日本語の音声が入っていません。", silent: "音が出ませんでした。音量とマナーモードの設定を確認して、「音声で聞く」をもう一度押してください。",
      awake: "案内中は画面が消えないようにしています。", staff: "駅係員に見せる", shut: "エレベーターが止まっている", shut_h: "エレベーターが止まっているとき", shut_note: "分かるのは予定された停止だけで、故障は分かりません。", other: ({ s, m }) => `エレベーターで行ける別の駅：${s}駅（直線で約${distJa(m)}）。そちらの状況もご確認ください。`, again: ({ s }) => `${s}駅から計画し直す`, wc: "近くのバリアフリートイレ", shut_ask: "階段を使わない行き方を駅係員に聞く", end: "お疲れさまでした。今日の移動はこれで終わりです。", where_q: "いま地上ですか、ホームですか。", where_street: "地上にいる", where_platform: "ホームにいる",
      on_platform: ({ p }) => `${p}番線ホームにいる場合`, escape: ({ t, p, s, a }) => `${t}に${p}番線から出る電車で${s}駅へ。${a}に着きます。その時間、その駅のエレベーターに停止予定はありません。`, escape_unk: ({ t, p, s, a }) => `この月の停止日はまだ公表されていないため、乗る前に駅係員にご確認ください。${t}に${p}番線から出る電車で、エレベーターで地上に出られる${s}駅へ行けます。${a}に着きます。`, escape_none: "このホームから、エレベーターを使えると確認できる駅へ行く電車は見つかりませんでした。駅係員のそばでお待ちください。", escape_first: "まず駅係員にカードを見せてください。ほかのエレベーターがあるかもしれません。",
      toei_call: "今日のご利用について：都営交通お客様センター（9時～20時、年中無休）", toei_ja: "日本語", toei_en: "英語などの外国語", ours: "このアプリについては、都営交通ではなく、このサイトの運営者にご連絡ください。",
      keep_h: "この予定を端末に保存しますか", keep: "地下深くの駅では、電波が届かないことがあります。",
      train: ({ a, b, n, s }) => `${n}番線から${a}の電車に乗ります。${b}に${s}駅で降ります。`, down: ({ n, p }) => `エレベーター${n > 1 ? `を${n}基乗り継いで` : "で"}${p}番線へ行きます。`, up: ({ n }) => `エレベーター${n > 1 ? `を${n}基乗り継いで` : "で"}地上へ出ます。`, car: "必要なときは、駅係員にスロープを頼めます。", board: "電車に乗る", stay: ({ a, b }) => `滞在は${a}から${b}までです。`, change: ({ t, n }) => `${t}に${n}番線へ乗り換えます。`,
      show: "案内を見る", again_: "もう一度見る", front: "先頭", ground: "道の高低差", updown: ({ up, down }) => `上り${up}m、下り${down}m`, toward_: ({ p }) => `${p}へ向かう途中`, wc_one: "近くのバリアフリートイレ", board2: "2本目の電車に乗る", lift_there: "降りた所のエレベーター",
      f: { far: "距離", time: "所要時間", steep: "最大勾配", leaves: "発車", platform: "番線", arrives: "到着", go_in: "駅に入る時刻", lifts: "エレベーター", outside: "地上に出る時刻", from: "降りる番線", to: "乗る番線", until: "滞在終了", open: "営業・開館時間", fee: "大人料金" },
      toward: ({ p, s }) => (s ? `${p}番線　次は${s}` : `${p}番線`), get_in: ({ c, d }) => `${c}号車 ${d}番ドア`, train_alt: ({ c, d }) => (c ? `8両編成の電車。${c}号車${d}番ドアに印があります。` : "8両編成の電車。"), map_alt: ({ a, b }) => `${a}から${b}までの地図。同じ道順を下に文章で示しています。`,
      door: ({ c, d }) => `${c}号車${d}番ドアの位置で待ちます。段差3cm以下、すき間7cm以下です（都営地下鉄の2020年3月の資料による）。`, no_door: "このホームでは、どのドアも段差かすき間が大きめです（都営地下鉄の2020年3月の資料による）。電車が来る前に、駅係員にスロープを頼んでください。",
      lift_at: ({ list, s }) => `${s}駅のエレベーターは${[...new Set(list.map((x) => x[0]))].join("・")}号車付近です。`, next_stop: "次の駅で降ります。", stops: ({ n, s }) => `${n}駅目で降ります。一つ前の駅は${s}です。`,
      dirs: { N: "北", NE: "北東", E: "東", SE: "南東", S: "南", SW: "南西", W: "西", NW: "北西" }, head: ({ d, m }) => `${d}へ${distJa(m)}進む`, turn: ({ k, m }) => `${k === "left" ? "左" : "右"}に曲がり、${distJa(m)}進む`, then_map: ({ m }) => `その先は地図の線に沿って${distJa(m)}`,
      change_far: ({ s, line, n }) => `${s}駅で${line}の${n}番線へ乗り換える`, change_far_say: ({ t, s, line, n, min }) => `${s}駅に${t}に着きます。${line}は${n}番線から出ます。移動は約${durJa(min)}みてください。`, far_in: ({ e, p }) => `${exitJa(e)}のエレベーターで改札口へ下ります。改札口を通り、${p}番線のエレベーターでホームへ下ります。`, far_out: ({ e }) => `ホームのエレベーターで改札口へ上がります。改札口を通り、${exitJa(e)}のエレベーターで地上へ上がります。`, far_guess: "エレベーターは都営地下鉄の一覧にあります。所要時間はこのサイトの推定です。構内の経路データが公表されていないためです。", train_a: ({ a, b, n, s }) => `浅草線の電車は${n}番線を${a}に出て、${s}駅に${b}に着きます。`, car_a: "この電車のドアのデータはありません。すき間の小さい乗車位置やスロープは、駅係員にお尋ねください。",
      change_h: ({ n }) => `都庁前駅で${n}番線へ乗り換える`, change_lift: ({ n, m }) => `エレベーター${n > 1 ? `を${n}基乗り継いで` : "で"}別のホームへ移動します。全部で約${distJa(m)}です。`, change_flat: ({ m }) => `同じ階で、約${distJa(m)}先です。エレベーターは使いません。`, change_stay: "このホームで次の電車を待ちます。", off_at: ({ p }) => `${p}番線で降りる`, on_at: ({ p, s }) => `${p}番線で待つ${s ? `。次は${s}` : ""}`, lift_to: ({ f, up }) => `エレベーターで${f.replace(/^B(\d+)F?$/, "地下$1階")}へ${up ? "上がる" : "下りる"}`, plat: ({ p }) => `${p}番線`, change_alt: ({ a, b }) => `${a}番線から${b}番線までの図。同じ道順を下に文章で示しています。`, away: ({ m }) => `約${distJa(m)}先です。`,
      shut_day: ({ w, a, b }) => `この日の停止：${w}、${a}～${b}。予定の時刻は停止時間を避けています。`, last_in: ({ t }) => `最終入場 ${t}。`,
    },
    offline_save: { save: "オフライン用に保存", busy: "保存しています", done: ({ d }) => `保存しました。オフラインでも開けます。停止日の確認日：${d}。列車走行位置の表示には、インターネット接続が必要です。`, fail: "保存できませんでした。接続を確認して、もう一度お試しください。" },
    trip_tip: "場所を押すと、順番を変えたり外したりできます。", kind: { own: "あなたの予定", example: "予定の例", shared: "共有された予定" }, redo: "条件を変える", clear: "例を閉じて自分の予定を作る", under: "1日の流れ",

    // ── date strip ──
    me: { btn: "現在地", h: "ここから出発", here: "出発地点", street: "出発地点まで屋外を移動", toward: "出発地点に向かっています", back: ({ t }) => `${t} 出発地点に戻る`, leave: ({ t }) => `${t}に出発地点を出ます。`,
      busy: "行きやすい経路を探しています", near: ({ s, e }) => `予定を作れる駅のうち、いちばん近い駅：${s}駅 ${exitJa(e)}のエレベーター`, start: "ここから一日を始める", start_note: "この地点からの道と電車を計画します", did: "この地点から出発し、この地点に戻る予定にしました。",
      out: "いまは東京の中心部にいないようです。ホテルなど、出発する場所を地図でタップしてください。", out_tap: "そこには道のデータがありません。東京の中心部に近い場所をタップしてください。", none: ({ s, m }) => `ここから対象の駅まで、階段のない経路が見つかりませんでした。いちばん近い駅は${s}駅で、直線で約${distJa(m)}です。`,
      denied: "ブラウザーから位置情報を取得できませんでした。ブラウザーの設定で許可するか、地図で今いる場所をタップしてください。", fail: "現在地がわかりませんでした。地図で今いる場所をタップしてください。", acc: ({ m }) => `位置の誤差は約${distJa(m)}です。違っていたら、地図で正しい場所をタップしてください。`,
      tap: "地図をタップすると地点を変えられます。ホテルの場所でもかまいません。", again: "もう一度現在地を探す", station: "駅から出発する予定に戻す", keep: "正確な位置はこの端末の外に出ません。まわりの地図データだけを読み込みます。", use: "現在地を使う" },
    strip_h: "日付を選ぶ", strip_hint: "日付の下の印は、エレベーターの停止で予定がどう変わるかを示します。", strip_prev: "前の日付", strip_next: "次の日付", strip_other: "ほかの日付", today: "今日", tomorrow: "明日",
    strip: { same: "変更なし", moved: "予定が変わる", lost: "行けない場所あり", unknown: "未公表", "closed-day": "休みの場所あり" },
    strip_say: { unknown_month: "停止日はまだ公表されていません。",
      same: ({ d }) => `${d}。予定は変わりません。`, moved: ({ d }) => `${d}。エレベーターの停止で予定が変わります。`, lost: ({ d }) => `${d}。エレベーターの停止で、予定から外れる場所があります。`,
      unknown: ({ d }) => `${d}。停止日はまだ公表されていません。`, "closed-day": ({ d }) => `${d}。開いていない場所があります。`,
    },
    strip_busy: "ほかの日付を確認しています",

    ok_lifts: ({ n, t }) => `${n > 1 ? `${n}か所すべて回れます` : "この予定で行けます"}。駅ではエレベーターだけを使い、${t}ごろ戻ります。`, ok_day: ({ n, t }) => `${n > 1 ? `${n}か所すべて回れます` : "この予定で行けます"}。${t}ごろ戻ります。`,
    ok_part: ({ n, of, t }) => `${of}か所中${n}か所に行けます。${t}ごろ戻ります。`, steep_sum: ({ p, pct }) => `${p}までの道に最大${pct}%の急坂`, steep_btn: "避ける", steep_did: "8%を超える坂を避けた予定にしました。", no_mark: "印がない日は、予定が変わりません。", unknown_short: "停止日はまだ公表されていません", ok_far: ({ m, min }) => `長い道が1か所あります（${distJa(m)}、約${durJa(min)}）。`,
    status: {
      same: "この日、使う経路に停止予定はありません（都営地下鉄の日程表による）。", moved: "エレベーターの停止に合わせて予定を変えました。", lost: "この日の予定に入らない場所が1つあります。",
      unknown: ({ mo }) => `${mo}の停止日はまだ公表されていません。予定は立てられますが、お出かけが近づいたらもう一度ご確認ください。`,
      "closed-day": ({ p, d }) => `${d}は${p}が休みです。`,
    },
    why: {
      at_place: (o) => shutJa(o, `（${o.p}へ行く駅）`), at_home: (o) => shutJa(o, "（出発して戻る駅）"), at_other: (o) => shutJa(o),
      we_last: ({ p }) => `${p}を最後に回したので`, we_order: ({ p, j }) => `${p}を${j + 1}番目にしたので`, we_time: ({ p, t }) => `${p}に行く時刻を${t}にしたので`, we_station: ({ p, s2 }) => `${p}へは${s2}駅を使うので`, we_exit: ({ e }) => `別のエレベーターがある${exitJa(e)}から出るので`, we_trains: "停止の時間を避けて電車を選んだので",
      so_after: () => "、再開した後に着きます。", so_before: () => "、停止が始まる前に駅を出ます。", so_clear: () => "、その時間にこのエレベーターを使いません。",
      dropped: ({ p }) => `${p}は、その前後の時間にも予定に入れられません。ほかの場所に替えるか、別の日をお試しください。`,
      long: ({ s }) => `${s}駅のエレベーターが長期工事で止まっています。終了日は示されていないため、この駅を避けて計画します。`,
      unmatched: ({ s }) => `${s}駅で止まるエレベーターを、駅のデータと照合できません。安全のため、その時間は駅全体を使わない予定にしています。`,
    },
    margin: ({ b, t }) => `作業は${b}を過ぎることがあると都営地下鉄が案内しています。このため、${t}まではこのエレベーターを使わない予定にしています。電車が遅れることもあるため、停止の15分前からも使わない予定にしています。`,
    proof: "都営地下鉄の公式日程を見る", checked: ({ d }) => `公式日程の最終確認日：${d}`,
    planned_only: "予定された停止だけを載せています。当日の故障は分からないため、駅の掲示をご確認ください。",
    ghost: "破線：最後に変更する前の経路",
    what_changed: "変わった点を見る", pin_shut: ({ a, b }) => `${a}～${b} 停止`, extra_time: "この予定は移動時間を長めに見積もり、停止の30分前からは、そのエレベーターを使いません。", ramp_time: "この予定は、スロープのために乗車のたびに10分の余裕を取っています。都営地下鉄の案内ではなく、このサイトが決めた目安です。", both_h: "この順番になった理由", col_open: "エレベーターがすべて動く場合", col_day: ({ d }) => `${d}の予定`, toei: "都営地下鉄（Toei）はこの路線を運行しています。", moved_tag: "移動", new_tag: "追加", lost_tag: "この日は不可",

    map_label: "一日の予定の地図。同じ内容を一覧でも読めます。", zoom_in: "拡大", zoom_out: "縮小", whole_day: "一日全体を表示", map_two: "地図は2本の指で動かせます",
    menu: "メニュー", list_btn: "一日の流れを見る", map_btn: "地図", to_exit: ({ e }) => `${exitJa(e)}のエレベーター`, home_not: ({ t, was }) => `${t}に戻ります（変更前は${was}）`, home_at: ({ t }) => `${t}に戻ります`, t_not: ({ t, was }) => `${t}（${was}から変更）`,
    strip_tag: { moved: "停止を避けます", lost: "1か所 行けない", unknown: "停止日 未公表", "closed-day": "休みの場所あり" },
    did: { moved: ({ p, i, of }) => `${p}は${of}か所中${i + 1}番目になりました。`, stay: ({ p, min }) => `${p}の滞在は${durJa(min)}です。`, removed: ({ p }) => `${p}を予定から外しました。`, added: ({ p, i }) => `${p}を${i + 1}番目に入れました。`, swapped: ({ p, p2 }) => `${p}の代わりに${p2}を入れました。`, best: "見つかった中で一番よい順番です。", start: ({ t, s }) => `${t}に${s}駅を出発します。` },
    climb_none: "この道は高さのデータが一部ないため、坂の急さは分かりません。", entrance: ({ p }) => `この道の終点：${p}`, entrance_unsure: "この入口は確認できていません。事前にお問い合わせください。", crossings: ({ n }) => `道路の横断${n}か所`, street_lifts: ({ n }) => `道の途中のエレベーター${n}基`, steep_key: "坂が急な部分。しま模様は5%超、細かいしま模様は8%超",
    poor: ({ min }) => `ただし、空き時間が${durJa(min)}できます。`, poor_late: ({ t }) => `別の順番なら${t}に戻れます。`, cant_add: ({ p }) => `${p}は、ほかの場所と一緒には回れません。`, instead: ({ p, t }) => `${p}の代わりに（${t}に戻ります）`, today_from: ({ t }) => `すでに時間が過ぎているため、${t}からの予定です。`,
    wc_h: "近くのバリアフリートイレ", wc_trains: "電車の運行時間中", st_closures: "この駅のエレベーター停止日", st_none_listed: "掲載中の月に、この駅の停止予定はありません。", now_trains: "いまの電車の位置", now_other: "ほかの駅", print_btn: "案内を印刷", photo_of: ({ p }) => `${p}のトイレ`,
    legend_h: "印の意味",
    legend: { stop: "行く場所（順番）", line: "大江戸線", line_far: "乗る電車（大江戸線と浅草線）", elevator: "使う地上エレベーター", closed: "選んだ日に停止", unknown: "停止日は未公表", nopath: "詳しい道順は未掲載", walk: "階段を避けた経路", unsure: "確認が十分でない経路", restroom: "バリアフリートイレ", train: "いま走っている電車", faded: "この時間、エレベーターだけで行ける経路なし" },
    pin_place: ({ p, i, t }) => `${i + 1}番目：${p}、${t}到着`, pin_station: ({ s }) => `${s}駅。駅の中を見る`, pin_add: ({ p }) => `${p}。予定に追加`, pin_exit: ({ s, e }) => `${s}駅 ${exitJa(e)}の地上エレベーター`,
    describe_btn: "地図を言葉で説明", describe_h: "この地図の説明", close: "閉じる",

    clock: "時刻", play: "動きを見る", pause: "一時停止", next_stop: "次の場所", prev_stop: "前の場所",
    clock_say: { street: ({ t, p }) => `${t}、${p}へ屋外を移動中`, inside: ({ t, s }) => `${t}、${s}駅の中`, train: ({ t, s }) => `${t}、${s}駅へ向かう電車の中`, place: ({ t, p }) => `${t}、${p}`, wait: ({ t, s }) => `${t}、${s}駅の近くで自由時間`, back: ({ t, s }) => `${t}、${s}駅に戻りました` },
    play_note: "電車の動きは時刻表によるものです。",

    list_h: "一日の流れ", start_at: "出発時刻", stay: "滞在時間", start_station: "出発して戻る駅", settings: "出発時刻や駅を変える",
    leave: ({ t, s }) => `${t} ${s}駅を出発`, in_h: ({ s, e }) => `${s}駅の${exitJa(e)}から入る`, exit_h: ({ s, e }) => `${s}駅の${exitJa(e)}から出る`, street_exit: ({ e }) => `${exitJa(e)}のエレベーター`,
    train_far: ({ line, a, b, n, s }) => `${line} ${a}発 ${b}着、${n}番線から${s}駅へ`, change_far: ({ s, min, line }) => `${s}駅で${line}へ乗り換え。エレベーターで約${durJa(min)}`, far_guess: "浅草駅の構内と、大門駅での2つの路線の間の移動時間は、このサイトの推定です。都営地下鉄の構内経路データに載っていないためです。",
    train: ({ a, b, n }) => `大江戸線 ${a}発 ${b}着、${n}番線`, change: ({ t, n }) => `都庁前駅に${t}着。${n}番線へ乗り換え`, same_station: ({ m, min }) => (m ? `電車には乗りません。屋外の移動${distJa(m)}、約${durJa(min)}。` : `電車には乗りません。屋外の移動は約${durJa(min)}（このサイトの目安）。`), street_to: ({ p }) => `${p}までの道`, hill: ({ pct, m }) => `最も急な所は${pct}%。5%を超える坂は合計${distJa(m)}です。`, steepest: ({ pct }) => `最も急な所は${pct}%です。`, steepest_known: ({ pct }) => `分かっている範囲で、最も急な所は${pct}%です。残りは高さのデータがありません。`, steepest_none: "これらの道には高さのデータがありません。", total: ({ m, min }) => (m ? `駅の外の移動は合計約${distJa(m)}（約${min}分）` : `駅の外の移動は合計約${min}分`), long_day: ({ min }) => `${durJa(min)}かかる長い予定です。場所を1つ外すと短くなります。`, no_lunch: "この予定には昼食の時間がありません。食べ物を用意するか、場所を1つ外してください。", late_shut: ({ t }) => `${t}より前には出発できません。`, late_open: ({ t, was }) => `最初の場所が開く時刻に合わせて、${was}ではなく${t}に出発します。`,
    until: ({ a, b }) => `${a}～${b}`, about: ({ min }) => `約${durJa(min)}`, elevators: ({ n }) => `エレベーターを${n}回利用`,
    food: { h: "近くの食事場所", away: ({ m }) => (m < 75 ? "入口のすぐそば" : `直線で約${distJa(m)}`), inside: "庭園の中", shut: "この日は休み", call: "先に電話で確認", say: "押すと、車いすでの入店について分かっていることと、その出典が見られます。", map: "地図", guide: ({ places }) => `近くの食事場所：${places.join("、")}。入口の案内は、一日の予定のページにあります。`, note: ({ d }) => `${d}に各ページで確認しました。現地では確認していません。祝日の営業やラストオーダーは異なることがあるため、行く前に電話か公式サイトでお確かめください。`,
      by: { venue: "出典：お店", building: "出典：建物", city: "出典：東京都のガイド", ward: "出典：区", guide: "出典：バリアフリーのガイド" } },
    lunch: ({ t }) => `${t} この近くで昼食（1時間）`, spare: ({ min, p }) => `${durJa(min)}の余裕があります。${p}に長くいるか、休憩にどうぞ。`,
    back_at: ({ t, s }) => `${t} ${s}駅に戻ります`, last: ({ t, s }) => `両方の駅でエレベーターを使って帰れる最終電車は、${s}駅 ${t}発です。`, late: ({ t, s }) => `帰りの最終電車の時刻が近づいています：${s}駅 ${t}発`,

    step: {
      elevator: ({ from, to }) => `エレベーター：${from}から${to}へ`, walk: ({ m }) => `通路を${distJa(m)}`, gate: "改札口", platform: ({ n }) => `${n}番線ホーム`, street: "地上",
      closed: ({ from, to, a, b }) => `エレベーター：${from}から${to}へ。${a}～${b}は停止。ここから先へ進めません。`,
    },
    level: ({ n }) => (n >= 0 ? "地上" : n > -1 ? "地上と地下1階の間" : Number.isInteger(n) ? `地下${-n}階` : `地下${Math.floor(-n)}階と${Math.ceil(-n)}階の間`),
    slope_unknown: "この駅の構内の勾配は、まだ載せていません。", below: ({ e }) => `この経路は、地下にある${exitJa(e)}から始まります。地上からの行き方はデータにないため、事前にご確認ください。`,
    unlisted: ({ s }) => `${s}駅には、都営地下鉄の一覧にないエレベーターが1基あります。別の鉄道事業者が管理している可能性があり、停止日は確認できません。`,
    cut_label: ({ s }) => `${s}駅構内の経路図。同じ経路を下に文章でも書いています。`, cut_note: "簡略図です。高さの比率は実際と異なります。", cut_open: ({ s }) => `${s}駅の中を見る`, cut_text: "駅構内の進み方", cut_follow: ({ n }) => `白い線を1から${n}まで進みます。番号の説明は一覧にあります。`, cut_breaks: ({ n }) => `${n}のエレベーターが停止中のため、ここから先へ進めません。`, way_in: "地上から電車へ", way_out: "電車から地上へ",
    door: ({ list: xs }) => `${xs.map(([c, n]) => `${c}号車${n}番ドア`).join("か、")}の位置でお待ちください。`, door_why: ({ mo }) => `ホームとのすき間を小さくする対策がされたドアの位置です（都営地下鉄の資料、${mo}）。`, door_none: ({ s, mo }) => `${s}駅には、すき間の目標値を満たすドアがありません（都営地下鉄の資料、${mo}）。駅係員にスロープの用意をお申し出ください。`, door_unknown: "この駅の電車とホームのすき間は分かりません。駅係員にお尋ねください。",

    walk: ({ m, min }) => `屋外の移動${distJa(m)}、約${durJa(min)}`, walk_none: ({ min }) => `屋外の移動は約${durJa(min)}（このサイトの目安）。確認できた経路はまだありません。`,
    climb: ({ up, down }) => `上り${up}m、下り${down}m`, flat_ish: "標高データでは、5%を超える坂はありません。", steep: ({ pct, m }) => `最も急な所は約${pct}%。5%を超える坂は合計${distJa(m)}です。`, steep_what: "5%は、100m進む間に5m上る坂です。",
    sure: { "two-sources": "2つの地図データが一致しています。現地では確認していません。", "map-only": "OpenStreetMapだけによる経路です。現地では確認していません。", conflict: "2つの地図データが一致しません。事前にご確認ください。", none: "屋外の経路は未確認です。" },
    walk_avoid: "地図にある階段を避けた経路です。段差や工事は載っていないことがあります。", walk_between: ({ p, p2, m, min }) => `${p}から${p2}へ屋外を移動：${distJa(m)}、約${durJa(min)}。駅は通りません。`, walk_profile: ({ m, up }) => `経路の高低差：${distJa(m)}、上り${up}m`, open_walk: "地図アプリで開く", height_src: "標高：地理院タイル（標高タイル）を加工して作成", src_link: "データの出典とライセンス",

    acc_short: { partly: "一部のみ段差なし", "not-checked": "未確認" },
    acc: { "step-free": "段差のない入口あり（公的な案内による）", partly: "一部のみ段差なし（公的な案内による）", "not-checked": "段差のない入口は未確認" },
    site: "公式サイト", acc_page: "バリアフリー案内", free: "無料", yen: ({ n }) => `${n.toLocaleString("ja-JP")}円`, open: ({ a, b }) => `営業・開館時間 ${a}～${b}`, no_hours: "営業・開館時間は未確認です。", shut_on: ({ d }) => `${d}は休み`, unsure_on: ({ d }) => `${d}に開いているか、公式サイトで確認できません。`,
    no_way: ({ p, t }) => `${t}まで、エレベーターだけで${p}へ行く経路はありません。`, other_station: ({ s, p }) => `${p}へは東京メトロの${s}駅のほうが近い場合があります。その駅の停止日のデータはありません。`,
    wc_place: "バリアフリートイレあり（公的な案内による）", wc_year: ({ y }) => `${y}年確認`, first_map: ({ n }) => `青：詳しい道順がある${n}駅。白：都営地下鉄の一覧だけがある大江戸線の駅。`, wc_near: ({ m }) => (m < 15 ? "この場所にバリアフリートイレ" : `${distJa(m)}先にバリアフリートイレ`), wc_none: "東京都のデータでは、近くにバリアフリートイレが見つかりません。", wc_hours: ({ a, b }) => `利用時間 ${a}～${b}`, wc_all: "終日利用可", wc_bed: "大型ベッド（大人の着替え・おむつ交換用）", wc_ostomy: "オストメイト用設備", ready_kids: "どちらの近くにもおむつ交換台があります", wc_baby: "おむつ交換台", wc_photo: ({ mo }) => `東京都のデータの写真（${mo}）`, wc_busy: "いま空いているかどうかは分かりません。",

    act: { earlier: "順番を前に", later: "順番を後ろに", longer: "長くする", shorter: "短くする", swap: "別の場所に替える", remove: "外す", add: "場所を追加", best: "おすすめの順番に戻す", undo: "元に戻す", more: "この場所を変更" },
    act_say: { earlier: ({ p }) => `${p}の順番を前へ`, later: ({ p }) => `${p}の順番を後ろへ`, longer: ({ p, min }) => `${p}の滞在を${min}分長くする`, shorter: ({ p, min }) => `${p}の滞在を${min}分短くする`, swap: ({ p }) => `${p}を別の場所に替える`, remove: ({ p }) => `${p}を外す`, add: ({ p }) => `${p}を予定に追加` },
    works: { same: "この順番で行けます。戻る時刻は同じです。", later: ({ min, t }) => `この予定で行けます。${durJa(min)}遅く、${t}に戻ります。`, earlier: ({ min, t }) => `この予定で行けます。${durJa(min)}早く、${t}に戻ります。` },
    cant: { closed: ({ s, b }) => `この順番では行けません。${s}駅のエレベーターが${b}まで止まっています。`, hours: ({ p }) => `この順番では行けません。その時間、${p}は開いていません。`, train: "この順番では行けません。利用できる最終電車を過ぎてしまいます。", long: "一日に収まりません。" },
    fixed: "ご自分で決めた順番のままにしています。", first_already: "すでに最初です", last_already: "すでに最後です", stay_min: "滞在時間はこれより短くできません。",
    add_h: "場所を追加", add_find: "場所を探す", add_filter: "段差のない入口を確認できた場所だけ", add_none: "その名前の場所はありません。", add_full: "一日に5か所までです。追加するには1か所外してください。", added: "追加済み",
    swap_h: ({ p }) => `${p}の代わりに`, swap_item: ({ p, t }) => `${p}（${t}に戻ります）`, swap_none: "この日に入るほかの場所はありません。出発を早めるか、別の日をお試しください。", swap_keep: ({ p }) => `${p}のままにする`,
    ready_h: "おすすめの一日", ready_use: "この予定を見る", ready_sum: ({ n, b }) => `${n}か所、${b}に戻ります`,

    out_h: "この日の予定に入らない場所", out: { "closed-day": "この日は休みです。", "unsure-day": "この日に開いているか、公式サイトで確認できません。", steep: "確認できる道のすべてに8%を超える坂があるため、「急な坂を避ける」の設定に従って外しました。", "no-path": "近くの駅の詳しい道順が、まだこのサイトにありません。", "no-fit": "ほかの場所と合わせると収まりません。", closed: ({ s, b }) => `${s}駅のエレベーターが${b}まで止まっています。` },
    fix_h: "予定に入れるには", fix: { early: ({ t }) => `${t}に出発する`, day: ({ d }) => `${d}に行く`, swap: "ほかの場所に替える", stay: ({ s, a, b }) => `${a}までに${s}駅を出るか、${b}まで駅の近くで過ごす` },

    load_day: "予定を作っています", load_map: "予定ができました。地図を読み込んでいます。", load_now: "次の電車を調べています",
    offline: "オフラインです。この予定はそのまま使えます。列車走行位置は、接続が戻ると表示されます。", online: "接続が戻りました。",
    err_data: "駅のデータを読み込めませんでした。接続を確認して、もう一度お試しください。", err_map: "地図を読み込めませんでした。簡単な地図と一覧で同じ予定を確認できます。", err_live: "いま列車走行位置を取得できません。ここの電車の時刻は時刻表によるものです。", err_link: "このリンクを読み取れなかったため、予定を表示していません。「予定を作る」を押してください。", err_part: ({ d, places, s }) => `リンクの一部を読み取れませんでした。開いた予定：${d}、${places.join("、")}、${s}駅から。`, err_place: "現在地を取得できませんでした。一覧から駅を選んでください。", retry: "もう一度試す",
    empty_h: "予定はまだ空です", empty: "地図で場所を選ぶか、「予定を作る」を押してください。",
    noplan_h: "この日に入る予定がありません", noplan: "出発を早めるか、場所を減らすか、別の日をお試しください。", noplan_late: "この予定を始めるには遅い時刻です。出発を早めるか、明日を選んでください。",
    past: ({ d }) => `${d}はすでに過ぎています。場所はそのままで、新しい日付を選べます。`, past_btn: "次の日付を見る", range: "このサイトの対象は2027年1月1日から12月31日までです。この期間の日付を選んでください。", hours_later: "4月以降の営業・開館時間は、ふだんの曜日ごとの時間です。出かける前に各施設でご確認ください。",
    unpub_h: "まだ分かりません", unpub: ({ mo }) => `${mo}の停止日はまだ公表されていません。停止日は月ごとに公表されます。`, unpub_do: "予定は今から作れます。公表されたら、このリンクをもう一度開いてください。", unpub_try: ({ mo }) => `停止日が分かる月を見る：${mo}`,

    state: { ok: "停止予定の掲載なし", closed: "この日は停止あり", "not-published": "停止日は未公表", "no-path": "詳しい道順は未掲載", uncovered: "都営地下鉄の日程表に記載なし" },
    state_more: {
      ok: "地上からホームまでエレベーターだけで行く経路がデータにあり、都営地下鉄の日程表にこの日の停止予定はありません。", closed: "この日、この駅のエレベーターが止まる予定です。",
      "not-published": "地上からホームまでエレベーターだけで行く経路がデータにあります。止まる日はまだ分かりません。", "no-path": "都営地下鉄は全駅でエレベーターによる1ルートを確保しています。この駅の詳しい道順は、まだこのサイトにありません。このため、予定ではこの駅を使いません。行き方は駅係員にお尋ねください。", uncovered: "駅またはエレベーターをほかの鉄道事業者が管理しています。停止日は分かりませんので、駅係員にお尋ねください。",
    },
    not_listed: "都営地下鉄の一覧に記載なし", st_uncovered: ({ s }) => `${s}駅は、駅またはエレベーターをほかの鉄道事業者が管理しているため、都営地下鉄の日程表に載っていません。停止日は分かりませんので、駅係員にお尋ねください。`, net_uncovered: ({ n, s }) => `次の${n}つの駅番号は、駅またはエレベーターをほかの鉄道事業者が管理しているため、都営地下鉄の日程表に載っていません：${s}。停止日は分かりません。`,

    st_h: "駅のエレベーターが止まる日を調べる", st_lead: "都営地下鉄の駅と日付を選んでください。", st_find: "駅名または駅番号", st_none: "その名前の都営地下鉄の駅はありません。JRと東京メトロの駅は載っていません。", st_pick: "駅を選ぶ", st_pick_exit: "出口を選ぶ", st_outside: "停止時間以外は、",
    st_toei: "都営地下鉄は全駅でエレベーターによる1ルートを確保しています。この駅の詳しい道順は、まだこのサイトにありません。", st_toei_exit: ({ xs }) => `都営地下鉄の一覧では、${xs.join("と")}にエレベーターがあります。`, st_lifts_h: "この駅のエレベーター（地上から順に）", st_lifts_note: "都営地下鉄の一覧にある、この駅のすべてのエレベーターです。エレベーターの間の道順は載せていません。", st_lift_shut: ({ a, b }) => `${a}～${b} 停止`, st_translated: "場所の表記は都営地下鉄の一覧のとおりです。",
    inside_slope: ({ lo, hi }) => (hi ? `駅構内で最も急な勾配は、${lo}%を超え${hi}%以下です。` : "この経路に、勾配の記録はありません。"), inside_width: ({ lo, hi }) => (hi === 1 ? "最も狭い通路は1m未満と記録されています。車いすの幅をご確認ください。" : hi ? `最も狭い通路の幅は${lo}～${hi}mです。` : `通路の幅は、どこも${lo}m以上です。`), inside_step: "段差の記録はありません。", inside_end: "地上に出る最後の数メートルは、このデータでは分かりません。",
    inside_src: "勾配と幅は国土交通省の駅のデータによるものです。現地での確認はしていません。", inside_link: "国土交通省のデータを見る", door_note: "A1出口の地上側の扉が開いている時間は、確認できていません。利用する前に駅係員にお尋ねください。",
    st_name: ({ s }) => `${s}駅`, st_line: { A: "浅草線", I: "三田線", S: "新宿線", E: "大江戸線" }, st_date: "日付",
    st_answer: ({ e, n, min }) => `${exitJa(e)}をご利用ください。地上からホームまで、エレベーターを${n}回利用して約${durJa(min)}です。`, st_only: ({ e }) => `データ上、エレベーターだけでホームまで行ける出口は${exitJa(e)}だけです。`,
    st_clear: ({ s, d }) => `都営地下鉄の日程表に、${d}の${s}駅のエレベーター停止予定はありません。`, st_clear_note: "この一覧にあるのは、日中に予定されている停止だけです。", st_closed: ({ s, d, a, b }) => `${d}の${a}～${b}、${s}駅のエレベーターが止まります。`, st_blocked: ({ t }) => `データ上、${t}ごろまでは、地上とホームの間をエレベーターだけで移動できる経路がありません。`, st_open_way: ({ e }) => `${exitJa(e)}は利用できます。`, st_cant_tell: "ほかのエレベーターで行けるかどうかは分かりません。駅係員にお尋ねください。",
    st_unknown: ({ mo }) => `${mo}の停止日はまだ公表されていません。`, st_which: "止まるエレベーター", st_onroute: "駅のバリアフリー1ルート上です", st_offroute: "駅のバリアフリー1ルートの外です", st_floors: ({ from, to }) => `${from}～${to}`,
    st_next: ({ d, a, b }) => `次の停止予定：${d} ${a}～${b}`, st_next_none: ({ mo }) => `この日より後、${mo}までの日程表に、この駅の停止予定はありません。`, st_month: ({ mo }) => `${mo}のこの駅の停止日`, st_near: "駅の近くの場所", st_plan: ({ s }) => `${s}駅から出発する予定を作る`, st_save: "この駅のリンクをコピー", st_q: ({ s }) => `${s}駅は車いすで使えますか`,

    now_h: "近くの駅の運行・点検状況", now_where: "どの駅ですか", now_locate: "近い駅を探す", now_private: "現在地は端末の外に送りません。", now_time: ({ t }) => `現在の日本時間 ${t}`, now_near: ({ s, m, e }) => `最も近いのは${s}駅です。${exitJa(e)}のエレベーターまで直線で${distJa(m)}。`,
    now_ok: ({ e, min }) => `${exitJa(e)}からお入りください。ホームまでエレベーターで約${durJa(min)}です。`, now_closed: ({ s, b, t }) => `${s}駅で必要なエレベーターは${b}まで止まっています。作業が延びることがあるため、${t}ごろまで使えないものとしてご計画ください。`, now_closing: ({ s, a, t }) => `${s}駅で必要なエレベーターは${a}に止まります。間に合わないおそれがあるため、${t}ごろまで待つか、別の駅をご利用ください。`, now_else: ({ s, m }) => `代わりに${s}駅があります（直線で${distJa(m)}）。現在、日程表に停止予定はありません。`, now_plan: "ここから今日の残りの予定を作る", now_walk: "ここから道路で行ける場所", now_else_none: "近くに大江戸線のほかの駅が見つかりません。駅係員に別の行き方をお尋ねください。",
    now_next: "エレベーターを使って間に合う次の電車", now_train: ({ t, s, n }) => `${t} ${s}方面、${n}番線`, now_in: ({ min }) => `あと${durJa(min)}`, now_none: "今夜、エレベーターを使って間に合う電車はもうありません。", now_first: ({ t }) => `明日、エレベーターを使って間に合う最初の電車は${t}発です。`,
    live: ({ t }) => `列車走行位置（${t}取得）`, live_between: ({ s, s2 }) => `${s}駅と${s2}駅の間`, live_at: ({ s }) => `${s}駅`, live_delay: ({ min }) => `${min}分遅れ`, live_ok: "遅れなし", live_note: "公開データで分かるのは、停車中の駅か、どの駅の間にいるかまでです。", timetable: "時刻表による",

    net_h: ({ mo }) => `都営地下鉄のエレベーター停止日 ${mo}`, net_h1: "選んだ日にエレベーターが止まる駅", net_lead: "日付を選ぶと、日中に点検などでエレベーターが止まる都営地下鉄の駅が分かります。", net_day: ({ n, s, d }) => `${d}：${s}駅でエレベーター${n}基が停止`, net_zero: ({ d }) => `${d}：日中の停止予定の掲載はありません`, net_month: ({ n, s, days, mo }) => `${mo}：${s}駅で${n}件の停止（計${days}日）`, net_all: "全路線", net_line: ({ line }) => `${line}のみ`, net_list: "停止日の一覧", net_label: "都営地下鉄4路線の図。エレベーターが止まる駅は一覧でも読めます。", net_scope: "都営地下鉄の4路線だけです。JRと東京メトロは載っていません。", net_go: ({ s }) => `${s}駅を見る`, net_plan: "一日の予定への影響を見る",


    ab_help_h: "このサイトを使いやすくする機能",
    ab_help: { steps: "「行き方を順番に見る」を押すと、大きな文字で手順を一つずつ表示します。端末が対応していれば、画面は消えません。", listen: "「音声で聞く」で手順を読み上げます。端末に入っている音声を使うように指定しています。", staff: "駅の手順ごとに、駅係員に見せるカードを開けます。", keys: "すべてのボタンをキーボードで操作できます。地図の内容は一覧でも読めます。", offline: "「オフライン用に保存」で、サイトと、表示した範囲の地図を端末に保存できます。", tested: "一つのブラウザーでの自動テストと、実際のiPhoneとAndroidスマートフォンでの操作で確認しました。すべてのスクリーンリーダーや端末で確認したわけではありません。使えないところがあれば、お知らせください。" },
    ab_photo_h: "写真", ab_photo: "すべての写真は、一部を切り抜いて縮小しています。",
    ab_src: {
      toei: "時刻表と駅構内の経路：東京都交通局・公共交通オープンデータ協議会、CC BY 4.0。加工して使用しています。",
      dates: "停止日：都営地下鉄のオープンデータの表、CC BY 4.0。表にまだない月は、都営交通のサイトの日程表から読み取っています。その日付はCC BY 4.0の対象ではありません。",
      live: "列車走行位置：公共交通オープンデータセンターの都営地下鉄データ、CC BY 4.0。", door: "号車とドアの番号：都営地下鉄のホームと電車のすき間の資料（2020年3月）をもとにしています。",
      streets: "地図、線路、屋外の経路：© OpenStreetMap contributors、ODbL。地図タイルはProtomaps。", network: "屋外経路の照合：国土交通省「歩行空間ネットワークデータ」（公共データ利用規約 第1.0版）を当サイトが加工して使用", height: "標高：国土地理院の地理院タイル（標高タイル）を加工して作成",
      restroom: "トイレ情報・写真：東京都福祉局（CC BY 4.0）を加工して作成", daredemo: "入口の調査（だれでも東京）：東京都、CC BY 4.0。加工して使用しています。", lunch: "食事場所：入店の案内があるページにそれぞれリンクしています。一部は東京都の飲食店の一覧（2024年3月、CC BY 4.0）を加工して作成しました。", places: "場所：2026年12月29日～31日に公式サイトで開館日と時間を確認しました。記載がない場合は、その旨を表示しています。", font: "書体：Radio Canada（The Radio-Canada Project）、Radio Canada Big（The Radio Canada Big Project）、Noto Sans（The Noto Project）、SIL Open Font License", software: "地図の表示：MapLibre GL JS、BSD 3-Clause License",
    },
    foot: "本アプリの公共交通データは、公共交通オープンデータセンターにおいて提供されるもので、公共交通事業者により提供されたデータを元にしています。その正確性・完全性は保証されません。本アプリについて、公共交通事業者への直接のお問い合わせはご遠慮ください。お問い合わせは下記のメールアドレスまでお願いします。", unofficial: "都営地下鉄の公式サービスではありません。", fetched: ({ d }) => `データ取得日：${d}`,

    card_btn: "駅係員に見せるカード", card_h: "駅係員にこの画面を見せてください", card_any: "ホテルやお店の方にこの画面を見せてください", taxi_btn: "長い道のり：タクシーを頼むカード", card_mean: "カードの内容", card_next: "ほかのカード", card_note: "カードの日本語は機械翻訳です。2027年1月1日時点の文章は、日本語話者が確認しました。", card_reply_h: "駅係員の方へ：答えを押してください", card_reply: { yes: "はい", no: "いいえ", come: "係員がご案内します", wait: "少しお待ちください" },
    card: { elevator: ({ s }) => `すみません。階段を使えません。${s}駅に入るための、地上のエレベーターはどこですか。`, exit: ({ e }) => `すみません。階段を使えません。${exitJa(e)}へ行くエレベーターの場所を教えてください。`, platform: ({ s, line }) => `すみません。${onJa(line)}${s}駅まで電車で行きます。階段を使えないので、その電車のホームへ行くエレベーターの場所を教えてください。`, ramp: ({ s, line }) => `すみません。${onJa(line)}${s}駅まで電車で行きます。乗るときと降りるときに、スロープの用意をお願いできますか。`, closed: "すみません。このエレベーターが止まっています。階段もエスカレーターも使わずに行く方法はありますか。", restroom: "すみません。バリアフリートイレ（多機能トイレ）はどこですか。", taxi: ({ p }) => `すみません。車いすに乗ったまま乗車できるタクシーを呼んでいただけませんか。行き先は${p}です。` },

    share: "この予定を共有", copy: "リンクをコピー", copied: "コピーしました", copy_fail: "コピーできませんでした。リンクはこちらです：", print: "印刷", share_note: "リンクに入るのは日付、場所、時刻だけです。個人の情報は入りません。",
    print_h: ({ d, s }) => `${d}、${s}駅から`, print_note: ({ d }) => `tokyostepfree.com から印刷。停止日の確認日：${d}。駅の掲示もご確認ください。`,

    say: {
      ready: ({ d, n, b }) => `${d}の予定ができました。${n}か所、${b}に戻ります。`, date: ({ d, why, b }) => `${d}。${why}${b}に戻ります。`, moved: ({ p, i, of, b }) => `${p}は${of}か所中${i + 1}番目になりました。${b}に戻ります。`,
      stay: ({ p, min, b }) => `${p}の滞在は${durJa(min)}。${b}に戻ります。`, removed: ({ p, n }) => `${p}を外しました。残り${n}か所です。`, added: ({ p, i, b }) => `${p}を${i + 1}番目に追加しました。${b}に戻ります。`, swapped: ({ p, p2, b }) => `${p}を${p2}に替えました。${b}に戻ります。`, undone: "元に戻しました。", best: ({ b }) => `おすすめの順番にしました。${b}に戻ります。`,
      station: ({ s, state }) => `${s}駅。${state}。`, closed_panel: "閉じました。予定に戻ります。", found: ({ n }) => (n ? `${n}件見つかりました` : "見つかりません"), live: ({ n }) => `地図に${n}本の電車を表示しています。`,
    },

    dirs: ["北", "北東", "東", "南東", "南", "南西", "西", "北西"],
    desc: {
      open: ({ d, n, s, a, b }) => `${d}、東京中心部をめぐる一日の地図です。場所は${n}か所。${a}に${s}駅を出発し、${b}に戻ります。`,
      line: "上が北です。大江戸線は都心を囲む環状で、北西へ延びる区間があります。",
      stop: ({ i, p, t, was, m, dir, s, m2, min }) => `${i + 1}番目は${p}、${t}～${was}。${i ? "前の場所" : "出発駅"}から${dir}へ直線で${distJa(m)}です。使う駅は${s}駅。${m2 ? `駅から屋外を${distJa(m2)}、約${durJa(min)}です。` : ""}`,
      closed: ({ s, a, b }) => `この日にエレベーターが止まる駅：${s}、${a}～${b}。`, clear: "この日、対象の大江戸線の駅に停止予定の掲載はありません。", unknown: "この月の停止日はまだ公表されていません。", empty: "予定に場所はまだありません。地図には大江戸線と、追加できる場所が表示されています。",
    },

    seo: {
      home: { title: "エレベーターで行く東京の一日｜車いす・ベビーカー", desc: "3つの質問に答えると、地下鉄の駅でエレベーターだけを使う東京の一日の予定ができます。車いすやベビーカーをご利用の方へ。無料。", share: "エレベーターが止まる日も、東京をめぐる。3つの質問に答えると予定ができます。" },
      day: { title: ({ d }) => `${d} エレベーターでめぐる東京`, desc: ({ places, a, b }) => `${places.join("、")}。${a}に出発し、${b}に戻ります。`, share: ({ d, places }) => `${d}、地下鉄のエレベーターでめぐる東京：${places.join("、")}` },
      station: { title: ({ s }) => `${s}駅のエレベーター｜出口・構内経路・点検で止まる日`, desc: ({ s, e, n }) => `${s}駅は${exitJa(e)}から。地上からホームまでエレベーター${n}回です。駅構内の経路と、点検などで止まる日を確認できます。`, share: ({ s }) => `${s}駅のエレベーターの場所と止まる日` },
      station_dates: { title: ({ s }) => `${s}駅のエレベーター｜点検で止まる日`, desc: ({ s }) => `${s}駅のエレベーターが点検などで止まる日、時間、階、場所を、日付を選んで確認できます。`, share: ({ s }) => `${s}駅のエレベーターが止まる日` },
      closures: { title: ({ mo }) => `都営地下鉄 エレベーター点検日 ${mo}｜大江戸線ほか`, desc: ({ mo }) => `${mo}に点検などで止まる都営地下鉄のエレベーターを日付で確認。大江戸線、浅草線、三田線、新宿線を図と一覧で見られます。`, share: ({ n, s, mo }) => `${mo}、都営地下鉄の${s}駅でエレベーター停止${n}件。日付ごとに確認できます。` },
      dev: { title: "都営地下鉄エレベーター停止日 GTFS-RTフィード", desc: "都営地下鉄のエレベーター停止予定をGTFS-RT形式とJSON形式で公開。日本語と英語、キー不要。", share: "都営地下鉄のエレベーター停止予定をGTFS-RT形式のオープンデータで公開しています。" },
      about: { title: "Tokyo Step-Freeについて｜分かること、分からないこと", desc: "エレベーター、電車、屋外経路のデータの出典と、足りないもの。階段を使わずに行けると判断する基準。", share: "Tokyo Step-Freeで分かること、分からないこと" },
    },

    qa_h: "よくある質問",
    qa: {
      wheelchair: { q: "東京の地下鉄は車いすで使えますか", a: ({ n }) => `都営地下鉄は全駅で、地上からホームまでエレベーターによる1ルートを確保しています。このサイトでは大江戸線の${n}駅の詳しい道順を載せ、停止予定と照らし合わせています。行き先には段差のない経路が一部に限られる場所もあり、その場所には印を付けています。` },
      stroller: { q: "ベビーカーで地下鉄に乗れますか", a: "車いすと同じ、エレベーターだけの経路をお使いください。駅の中で階段は通りません。" },
      where: { q: "エレベーターはどの出口にありますか", a: ({ n, of }) => `このサイトで道順を載せている${of}駅のうち${n}駅では、データ上、エレベーターだけでホームまで行ける出口は1つだけです。駅を選ぶと、その出口を地図に表示します。` },
      closed: { q: "地下鉄のエレベーター点検はいつですか", a: ({ mo, a, b }) => `都営地下鉄は、駅ごとに日を分けて点検や工事をしています。${mo}の一覧にある日中の停止は、すべて${a}～${b}です。分かるのは都営地下鉄だけで、東京メトロとJRは分かりません。` },
    },
  },
};

/** National holidays in 2027, for the calendar and the timetable. */
export const HOLIDAYS = { "2027-01-01": ["New Year's Day", "元日"], "2027-01-11": ["Coming of Age Day", "成人の日"], "2027-02-11": ["National Foundation Day", "建国記念の日"], "2027-02-23": ["Emperor's Birthday", "天皇誕生日"], "2027-03-21": ["Vernal Equinox Day", "春分の日"], "2027-03-22": ["Holiday", "振替休日"], "2027-04-29": ["Showa Day", "昭和の日"], "2027-05-03": ["Constitution Day", "憲法記念日"], "2027-05-04": ["Greenery Day", "みどりの日"], "2027-05-05": ["Children's Day", "こどもの日"], "2027-07-19": ["Marine Day", "海の日"], "2027-08-11": ["Mountain Day", "山の日"], "2027-09-20": ["Respect for the Aged Day", "敬老の日"], "2027-09-23": ["Autumnal Equinox Day", "秋分の日"], "2027-10-11": ["Sports Day", "スポーツの日"], "2027-11-03": ["Culture Day", "文化の日"], "2027-11-23": ["Labor Thanksgiving Day", "勤労感謝の日"] };
/** The text on the card for station staff: always Japanese, whatever the page's language. `T[lang].card[id]` says what it means. */
export const cardJa = (id, o) => { const c = T.ja.card[id]; return typeof c === "function" ? c(o) : c; };

const rad = Math.PI / 180;
// The notes in data/walks.json are written in English by tools/build_walks.py. Machine translated here; a new note without a line stays English.
const NOTE_JA = [
  [/^Minato City calls the last slope steep \((\d+) degrees\) and recommends a helper\./, (d) => `最後の坂は急で（${d}度）、港区は介助者との利用を勧めています。`],
  [/^Minato City calls the slope by the tower steep \((\d+) degrees\) and recommends a helper\./, (d) => `タワーのそばの坂は急で（${d}度）、港区は介助者との利用を勧めています。`],
  [/^Same entrance\./, () => "入口は同じです。"],
  [/^About (\d+) m by the entrance cross open ground that the map shows no path for\./, (m) => `入口の手前の約${m}mは、地図に道が載っていない場所を通ります。`],
  [/^Minato City's wheelchair map takes an elevator from exit 1c to the plaza on 2F\. No source shows that this elevator can be reached from the street\./, () => "港区の車いす用地図は、1c出口から2階の広場へエレベーターで上がります。このエレベーターに地上から行けるかどうかは、どの資料でも確認できません。"],
  [/^No source says that visitors may use this gate, and there are steps on other ways inside\./, () => "この門を参拝者が使えるという資料は見つかりません。境内のほかの道には階段があります。"],
  [/^We don't know when the street door of the elevator at exit A1 is open\. Ask the station staff before you rely on it\./, () => "A1出口のエレベーターの地上側の扉が開いている時間は、確認できていません。利用する前に駅係員にお尋ねください。"],
  [/^The slope beside the stairs at the south end of Ueno Park is on the map, but the ministry's network shows only the stairs there\./, () => "上野公園の南端では、階段の横のスロープが地図に載っていますが、国土交通省のデータには階段しかありません。"],
];
/** A walk's note in the page's language: { text, lang }. A note can hold several of the pieces above; if one has no Japanese yet, all of it stays English. */
export function walkNote(lang, note) {
  const out = []; let rest = lang === "ja" ? note : "";
  while (rest) { const hit = NOTE_JA.find(([re]) => re.test(rest)); if (!hit) return { text: note, lang: "en" }; const m = rest.match(hit[0]); out.push(hit[1](...m.slice(1))); rest = rest.slice(m[0].length).trim(); }
  return out.length ? { text: out.join(""), lang } : { text: tr(note), lang };
}

/** Straight-line metres and compass index (0 = north, clockwise in eighths) from one [lon, lat] to another. */
export function bearing([x1, y1], [x2, y2]) {
  const dx = (x2 - x1) * 111320 * Math.cos(((y1 + y2) / 2) * rad), dy = (y2 - y1) * 111320;
  return { m: Math.hypot(dx, dy), dir: Math.round(((Math.atan2(dx, dy) / rad + 360) % 360) / 45) % 8 };
}
/** "Describe this map": what the eye gets from the map, as sentences (order, direction, distance, closures).
 *  Names are already in the page's language. Rounded to 100 m, because these are straight lines, not routes.
 *  { date, from, at: [lon,lat], start, end, stops: [{ name, at, station, a, b, walk?: { m, min } }], closed: [{ station, a, b }] | null (dates not published) } */
export function describeMap(lang, { date, from, at, start, end, stops, closed }) {
  const t = T[lang], D = t.desc, out = [];
  if (!stops.length) out.push(D.empty, D.line);
  else {
    out.push(D.open({ d: longDay(lang, date), n: stops.length, s: from, a: start, b: end }), D.line);
    stops.forEach((s, i) => {
      const g = bearing(i ? stops[i - 1].at : at, s.at);
      out.push(D.stop({ i, p: s.name, t: s.a, was: s.b, m: Math.max(100, Math.round(g.m / 100) * 100), dir: t.dirs[g.dir], s: s.station, m2: s.walk?.m ?? 0, min: s.walk?.min ?? 0 }));
    });
  }
  if (!closed) out.push(D.unknown);
  else if (!closed.length) out.push(D.clear);
  else for (const c of closed) out.push(D.closed({ s: c.station, a: c.a, b: c.b }));
  return out;
}

/** For text.js. */
export { s_, durEn, durJa, list, exitEn, exitJa };
export const liftWords = (c, lang) => lang === "ja" ? `${c.where}（${c.floors.replace("-", "～")}）` : `${(c.whereEn || c.where).replace(/^./, (x) => x.toUpperCase())} (${c.floors.split("-").reduce(glue(lang).to)})`;
