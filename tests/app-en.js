// Words of the map page. Machine translated; no person has checked it yet.
// Helpers for this language. Change them as the grammar needs: plurals, cases, word order. They are only used in this file and in pages-<l>.js.
const s_ = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;  // "1 elevator", "3 elevators"
const NTH = ["first", "second", "third", "fourth", "fifth"];
const distEn = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`);
const durEn = (x) => (x < 60 ? `${x} min` : `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ""}`);
const list = (xs, and = "and") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs.at(-1)}`);
/** An exit inside a sentence. Only two exits have names: 中之橋口 (Nakanohashi) and 赤羽橋口 (Akabanebashi); the others are codes such as A6, 1, A3b. */
const exitEn = (e) => (/^[A-Z]?\d/.test(e) ? `exit ${e}` : e === "中之橋口" ? "the Nakanohashi exit" : e === "赤羽橋口" ? "the Akabanebashi exit" : `the ${e} exit`);
const shutEn = ({ n, s, a, b }, who = "") => `${n === 1 ? "An elevator" : "The elevators"} at ${s}${who} ${n === 1 ? "is" : "are"} closed ${a} to ${b}.`, itEn = ({ n }) => (n === 1 ? "it" : "they");
const onEn = (l) => (T.st_line[l] ? ` on the ${T.st_line[l]}` : "");
export { s_, durEn, list, exitEn };

export const T = {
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
    try_day: ({ d }) => `What if an elevator is closed? See ${d}`, back_day: ({ d }) => `Go back to ${d}`, day_before: "See the day before",
    sample: "This is our example. Every part of it can change.",

    // ── the setup window ──
    who: "For wheelchair users and parents with strollers. Answer 3 quick questions and get a day that uses only elevators in the subway.",
    ask: {
      plan: "Plan my day", example: "Show me an example", wait: "One moment", up: "Next place", down: "Previous place", cant: ({ d }) => `Can't be picked for ${d}`, steps: { day: "Your day", see: "What you want to see", stay: "Where you're staying" },
      n: ({ n, of }) => `Question ${n} of ${of}`, back: "Back", next: "Next", show: "Show my day", close: "Close this window",
      day_h: "What day are you going?", day_tip: ({ a, b }) => `You can plan any day from ${a} to ${b}.`, cal: { prev: "Earlier month", next: "Later month", month: "Month" },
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
      start: "Start directions", start_note: ({ n }) => `${n} steps with pictures, maps and voice`, print_busy: "Preparing the pages", say_staff: "To show to the station staff", say_shut: "If an elevator is closed when you get there", say_wc: "If you need a restroom", n: ({ n, of }) => `Step ${n} of ${of}`, finish: "Finish", listen: "Listen", stop: "Stop", hint: "No sound? Check the volume and the silent switch.", none: "This device has no English voice stored on it.", silent: "No sound came. Check the volume and the silent switch, then tap Listen again.",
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
    menu: "Menu", list_btn: "See directions", map_btn: "Map", to_exit: ({ e }) => `Elevator at ${exitEn(e)}`, home_not: ({ t, was }) => `Back at ${t}, not ${was}`, home_at: ({ t }) => `Back at ${t}`, t_not: ({ t, was }) => `${t}, not ${was}`,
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
    ab_help: { steps: "Start directions shows one step at a time in large words, and your screen stays on if your device allows it.", listen: "Listen reads a step aloud. We ask your device to use a voice stored on it.", staff: "The staff card shows your question in Japanese, on every station step.", keys: "Every button works with a keyboard, and the map is also written as a list.", offline: "Save for offline keeps the site and the part of the map you have seen on your device.", tested: "We checked it with automatic tests in one browser, and by hand on an iPhone and an Android phone. We have not tested it with every screen reader or phone. If something doesn't work for you, please write to us." },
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
};

/** The rest of the map page: small words between sentences, the station drawing, the network by date, the day drawing, the welcome picture and the live trains. */
export const X = {
  // full: end of a sentence · sp: between two sentences · sep: in a list · or: between two choices · colon: before what follows · to(a, b): "10:00 to 16:00", also floors "B1F to B3F" · span(a, b): the same, as short as possible · min(m): "12 min"
  // station(s): a station with the word station, "Daimon station" · on(s, line): a station on a line, "Shinjuku on the Shinjuku Line"
  glue: { full: ".", sp: " ", sep: ", ", or: " or ", colon: ": ", to: (a, b) => `${a} to ${b}`, span: (a, b) => `${a}-${b}`, min: (m) => `${m} min`, station: (s) => `${s} station`, on: (s, line) => `${s} on the ${line}` },
  /** An exit as a label, alone. */
  exit: (e) => exitEn(e).replace(/^(the )?./, (x) => x.at(-1).toUpperCase()),
  // the drawing of a station, short labels and the steps below it. s station, a b names of places, e exit label, p platform label, f floor, c car(s), d door, m metres, h hours "10:00 to 16:00", n next station
  cut: {
    title: (s, a, b) => `Inside ${s} station: ${a} to ${b}`, exit: (e) => (e === "中之橋口" ? "Nakanohashi exit" : e === "赤羽橋口" ? "Akabanebashi exit" : `Exit ${e}`), platform: (p) => `Platform ${p}`, street: "Street", gates: "Gates", elevator: "Elevator",
    closed: "Closed", closedAt: (h) => `Closed ${h}`, next: (s) => `Next stop ${s}`, endOfLine: "Arrivals only", simple: "Simplified. Heights not to scale.",
    ride: (c) => `Ride in car ${c.join(" or ")}: smallest gap`, noRide: "Bigger gap at every door. Ask staff.", below: "Starts below the street", unknown: "Street to gates: unknown",
    s: { start: (e) => `Start on the street at ${e}`, startBelow: (e, f) => `Start at ${e}, on ${f}`, belowIn: "This is below the street. Toei's data does not show how to get down to it.", startPlat: (p) => `Get off the train on ${p}`, startGate: "Start at the ticket gates",
      near: (m) => (m ? `About ${m} m away.` : "Right beside you."), lift: (b, d) => `Take the elevator ${d} to ${b}`, liftClosed: (h) => `This elevator is closed${h ? ` ${h}` : ""}`, broken: (a, b) => `It goes from ${a} to ${b}. The way without stairs is broken here.`, gate: "Go through the ticket gates",
      endStreet: (e) => `You are on the street at ${e}`, endBelow: (e, f) => `You are at ${e}, on ${f}`, belowOut: "This is below the street. Toei's data does not show the way up from it.", endPlat: (p) => `Get on the train on ${p}`, liftCar: (c) => `The elevator is nearest to car ${c}.` },
    down: "down", up: "up", floor: (f) => `floor ${f}`, Floor: (f) => `Floor ${f}`, streetLevel: "the street", begin: "Start", same: (p, n) => `${p} (${n[0].toLowerCase()}${n.slice(1)}) uses the same elevator.`, own: (p, n) => `${p} (${n[0].toLowerCase()}${n.slice(1)}) has another elevator. It is not on this drawing.`,
    doors: (c, d) => `Smallest gap to the train on ${c}: ${d}. The step there is 3 cm or less and the gap 7 cm or less, says Toei's chart of March 2020.`, door: (c, d) => `car ${c}, door ${d}`, noDoors: (c) => `On ${c} no door meets Toei's target of a 3 cm step and a 7 cm gap (chart of March 2020). Ask the staff before you board.`, lift: (c, p) => `The elevator on ${p} is nearest to car ${c}.`,
    others: (l) => `Other exits, no elevator way in the data: ${l}.`, alt: (l) => `Other exits with an elevator way: ${l}.`, or: " or ", and: ", ", unlisted: "Your way uses an elevator that is not in the Toei list, so its closures are unknown.",
    twins: (e, m) => `${e} has more than one door on the street. The elevator is ${m} m from the stairs.`, noWay: "Toei's data has no way without stairs from the street to the gates here. Ask the staff, or use another station.", listed: "Toei's elevator list does name one at exit A1 (Maynds Tower) down to the gates, but its path data does not join it to them.",
  },
  // the network by date (closures page). m or d: month or day text, n, of, c, k: numbers, h: hours, o.en: another railway's name, l: line. A \n breaks the line on a small drawing
  net: { all: m => `All of ${m}`, play: "Play the month", stop: "Stop", months: "Month", days: "Day", none: "No closures listed",
    day: (d, n, of) => n ? `${d}: ${n} of the ${of} stations in Toei's list ${n > 1 ? "have" : "has"} a closed elevator` : `${d}: no planned elevator closure in Toei's list`,
    month: (d, c, n, k, of) => `${d}: ${c} planned elevator closures at ${n} of the ${of} stations in Toei's list, on ${k} days`,
    unknown: d => `${d}: dates not published yet`, unknownLong: "Toei publishes elevator inspection dates month by month. Until then we can't say which stations are affected.",
    when: h => `Closed ${h}. Toei warns that work can run later and dates can change.`,
    main: "On the station's official step-free route", other: "Another elevator", unsure: "Not stated if it is on the official step-free route",
    key: ["No closure listed", "Closed, on the official step-free route", "Closed, another elevator or not stated", "Not in Toei's list, so closures are unknown"], keyMonth: "Days with a closure", list: "Stations with a closed elevator", listMonth: "Most days with a closure",
    table: m => `Every closure in ${m} as a table`, cols: ["Date", "Station", "Line", "Elevator", "Hours"], station: (n, l) => `${n}, ${l}`, count: (c, m) => `${c} of ${m} stations`, dark: n => n === 1 ? "station has a\nclosed elevator" : "stations have a\nclosed elevator",
    times: n => `${n} day${n > 1 ? "s" : ""}`, elevators: n => `${n} elevator${n > 1 ? "s" : ""}`, open: "No closure listed", notIn: (o) => o.what === "elevators" ? `not in Toei's list, ${o.en} runs the elevators` : `not in Toei's list, ${o.en} runs the station`, nd: "Dates not published", week: ["M", "T", "W", "T", "F", "S", "S"], notMap: "Schematic, not to scale. Not an official map. A station on two lines counts once per line, as in Toei's station numbers.", alt: "Schematic map of the four Toei subway lines. ", unpub: "Dates not\npublished yet" },
  // the day drawing. t a b: clock times, s station, p place, i number of the stop. Very short words: "closed" and "lift" stand on small labels
  depth: { closed: "No elevator", lunch: "Lunch", start_at: "Start", back: "Back", lift: "Elevator", ride: (m) => `Train, ${m} min`, till: (a, b) => `${a} to ${b}`, start: ({ t, s }) => `${t}, before you leave from ${s}`, eat: ({ t, p }) => `${t}, lunch near ${p}`, past: ({ s }) => `, past ${s}, where the elevators are closed`,
    stop: ({ i, a, b, p }) => `${i}. ${p}, ${a} to ${b}`, shut: ({ s, a, b }) => `${s} Station, elevators closed ${a} to ${b}. Your train rides past.`, group: "Your day, above and below the ground" },
  // the picture on the welcome window, very short labels; "a" and "b" are places
  hero: { street: "Street", platform: "Platform", shut: "Closed", open: "Open", day: "Your day", good: "Your new day works", a: "Tokyo Tower", b: "Shinjuku Gyoen", alt: "Drawing: the way from the street to the platform breaks at a closed elevator, so the day changes its order: Shinjuku Gyoen garden first, then Tokyo Tower. Now the elevator is open when you get there, and you reach the train.",
    places: ["When an elevator closes", "Tokyo City View deck", "Hamarikyu Gardens", "Zojoji Temple", "Shinobazu Pond in Ueno Park"] },
  // live trains. dest: where the train goes (or undefined) · a, b: stations; b is null when the train stands at a · m: minutes late, 0 on time, null unknown · n trains, late how many are late, worst minutes, dumb how many give no delay, t time of the reading
  live: {
    off: "Live train positions aren't available right now. Plans use the timetable.", none: "No Oedo Line trains are running right now.",
    say: ({ dest, a, b, m }) => `${dest ? `To ${dest}` : "Destination not given"}: ${b ? `between ${a} and ${b}` : `at ${a}`}${m ? `, about ${m} min late` : m === 0 ? ", on time" : ""}`,
    summary: ({ n, late, worst, dumb, t }) => `${n} Oedo Line train${n > 1 ? "s" : ""} running${late ? `, ${late} late (up to ${worst} min)` : dumb ? "" : ", none late"}${dumb ? `, delay not given${dumb < n ? ` for ${dumb}` : ""}` : ""}. Read at ${t} Tokyo time`,
  },
};
