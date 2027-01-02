// Words of the map page. Machine translated; no person has checked it yet.
// Helpers for this language, used only in this file and in pages-zh-Hant.js. Chinese has no plural: only the counting word changes.
const NTH = ["一", "二", "三", "四", "五"];
const dist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} 公里` : `${Math.round(m)} 公尺`);
const dur = (x) => (x < 60 ? `${x} 分鐘` : `${Math.floor(x / 60)} 小時${x % 60 ? ` ${x % 60} 分鐘` : ""}`);
const list = (xs, and = "和") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join("、")}${/[A-Za-z0-9]$/.test(xs.at(-2)) ? " " : ""}${and}${sp(xs.at(-1))}`);
/** An exit inside a sentence. Only two exits have names: 中之橋口 and 赤羽橋口; the others are codes such as A6, 1, A3b. */
const exitZh = (e) => (/口$/.test(e) ? e : /^\d+$/.test(e) ? `${e} 號出口` : `${e} 出口`);
/** The same after a Chinese character: a space before a code, none before a name. */
const ex = (e) => (/口$/.test(e) ? e : ` ${exitZh(e)}`);
/** A space before a name that starts with a Latin letter or a digit: "到 B1F", "到地面". */
const sp = (t) => (/^[A-Za-z0-9]/.test(t) ? ` ${t}` : t), sp2 = (t) => (/[A-Za-z0-9]$/.test(t) ? `${sp(t)} ` : sp(t));
const shut = ({ n, s, a, b }, who = "") => `${s}站${who}${n === 1 ? "有一部電梯" : "的電梯"}在 ${a} 至 ${b} 停用。`;
const onLine = (l) => (T.st_line[l] ? `搭都營${T.st_line[l]}` : "搭車");
export { dist, dur, list, exitZh, ex };

export const T = {
    // ── frame ──
    brand: "Tokyo Step-Free", tagline: "搭電梯遊東京", skip: "跳到地圖和行程", lang_label: "語言", nav: "主選單",
    nav_day: "我的行程", nav_now: "我附近的車站", nav_station: "查詢車站", nav_closures: "電梯停用日", nav_dev: "開放資料", nav_about: "關於本站",
    mt: "本站的繁體中文版是機器翻譯。",
    noscript: "這個頁面會在您的裝置上排行程，因此需要 JavaScript。您仍然可以在「電梯停用日」頁面查看哪些電梯停用。",

    // ── first screen ──
    h1: "電梯停用的日子，也能遊東京", why1: "在東京，一部電梯停用，就可能讓旅程卡在月台上。",
    lead: "告訴我們您哪一天出門、想看什麼。我們幫您排行程；如果當天有電梯停用，就調整行程。",
    scope: "行程搭乘大江戶線（去淺草寺時加上淺草線），上下樓層只用電梯。",
    day_h: ({ d }) => `您的行程：${d}`,
    sum: ({ n, a, b }) => `${n} 個景點，${a} 出發，${b} 返回`,
    facts: ({ n, m }) => `搭電梯 ${n} 次，街道路程 ${dist(m)}`,
    try_day: ({ d }) => `電梯停用時會怎樣？看看${d}`, back_day: ({ d }) => `回到${d}`, day_before: "看前一天", sw: { ok: "途中沒有停用", shut: "電梯停用" },
    sample: "這是我們的範例，每個部分都可以改。",

    // ── the setup window ──
    who: "為輪椅使用者和推嬰兒車的家長而設。回答 3 個簡單的問題，就能得到一天的行程，在地鐵站內只靠電梯上下。",
    ask: {
      plan: "規劃我的行程", example: "看停用如何改變一天", wait: "請稍候", up: "下一個景點", down: "上一個景點", cant: ({ d }) => `${d}無法選擇`, steps: { day: "出門日期", see: "想看什麼", stay: "住在哪裡" },
      n: ({ n, of }) => `第 ${n} 題，共 ${of} 題`, back: "上一步", next: "下一步", show: "看我的行程", close: "關閉這個視窗",
      day_h: "您哪一天出門？", day_tip: ({ a, b }) => `可以選${a}到${b}之間的任何一天。`, cal: { key: "有電梯預定停用的日子", prev: "上個月", next: "下個月", month: "月份" },
      unknown: ({ mo }) => `地鐵公司還沒公布${mo}會停用哪些電梯。您現在可以先規劃，但出發前請再查一次。`,
      see_h: "您想看什麼？", see_tip: "點選 1 到 5 個景點，我們會排出最好的順序。", pick_me: "幫我選", picked: ({ p }) => `已幫您選好：${p}。請按「下一步」，或自行更改。`, pick_none: "那一天沒有可用的現成行程，請自己點選景點。",
      count0: "還沒選。請選 1 到 5 個。", count: ({ n, places }) => `已選 ${n} 個，最多 5 個：${list(places)}`, full: "已經選了 5 個，這是一天的上限。請先取消一個。",
      filter: "顯示", free: "只看無障礙", all: "所有類型", show_all: ({ n }) => `顯示全部 ${n} 個景點`, show_more: ({ n }) => `顯示全部 ${n} 個，包括不是完全無障礙的`, no_free: "這一類景點中，沒有已確認入口無障礙的地方。", missing: "在找東京晴空塔或澀谷嗎？這裡沒有。我們的行程只用大江戶線，以及去淺草寺的一段淺草線。", missing_link: "都營地下鐵各站電梯停用日", missing_url: "/zh-hant/closures/", drop: ({ p }) => `移除${p}`, groups: { view: "觀景", green: "庭園和公園", temple: "寺廟和神社", museum: "博物館、美術館和宮殿", shop: "購物和美食" },
      acc: { "step-free": "入口無障礙", partly: "部分無障礙", "not-checked": "入口是否無障礙：未確認" }, near: { akabanebashi: "東京鐵塔", "aoyama-itchome": "青山", "azabu-juban": "麻布", daimon: "濱松町", "higashi-shinjuku": "新宿東側", "kokuritsu-kyogijo": "國立競技場、千馱谷", roppongi: "六本木", "shinjuku-nishiguchi": "新宿西北側", tochomae: "新宿西側、東京都廳", "ueno-okachimachi": "上野", yoyogi: "代代木、新宿以南" }, shut: ({ d }) => `${d}不開放`,
      stay_h: "您住在哪裡？", stay_tip: "請選離飯店最近的車站。行程從這裡開始，也在這裡結束。", hotel: { open: "用地圖找：點一下您的飯店", tip: "移動地圖，點一下您住的地方。我們會從本站收錄的車站中選出最近的。", map: "東京地圖。用方向鍵移動，按 Enter 選定地圖中央的位置。", zin: "放大", zout: "縮小", keep: "點選的位置只留在您的裝置上，我們不會儲存或傳送。", near: ({ s, e, m }) => `最近的是${s}站。${exitZh(e)}的電梯直線距離約 ${dist(m)}，實際走街道會更遠。`, far: "這裡有點遠，其他路線的車站可能更近。", fail: "地圖無法載入，請從下方選擇車站。" }, dont: "還不知道", dont_more: ({ s }) => `那就先從${s}站出發，之後可以再改。`,
      closed: ({ a, b }) => `當天 ${a} 至 ${b} 有電梯停用`, time: "您想幾點出發？", slow: "我需要多一點時間", slow_note: "移動時間會算得更寬鬆，並從電梯停用前 30 分鐘起就不再使用那部電梯。", ramp: "我上下車需要斜坡板", ramp_note: "每次搭車前多留 10 分鐘。這是我們的估計，不是都營交通的說法。", gentle: "避開陡坡（超過 8%）", gentle_note: "我們只能檢查有高度資料的街道。", gentle_out: ({ places }) => `這樣就去不了${list(places)}：我們知道的每條路，都有一段坡度超過 8%。`, steep: "那裡的街道有一段坡度超過 8%",
      weekdays: ({ mo }) => `${mo}都營交通清單上的電梯停用都在平日。`, no_shinjuku: "住在新宿站附近嗎？我們還沒有新宿站的電梯路線步驟。都廳前站和新宿西口站都很近。",
      need_day: "請先選日期。", day_range: ({ a, b }) => `請選擇${a}到${b}之間的日期。`, need_place: "請至少選一個景點，或按「幫我選」。",
    },
    trip: { own: ({ d, places, s }) => `您${d}的行程：${list(places)}，從${s}站出發。`, example: ({ d, places, s }) => `${d}的範例行程：${list(places)}，從${s}站出發。`, shared: ({ d, places, s }) => `有人分享了${d}的行程：${list(places)}，從${s}站出發。` },
    photo: "照片：", photo_cut: "已裁切。", redo_short: "更改", more_notes: ({ n }) => `還有 ${n} 則`, notes_show: "顯示詳情", notes_hide: "隱藏詳情", full_map: "全螢幕", full_close: "關閉地圖", say_full: ({ on }) => (on ? "地圖已放大到全螢幕。" : "地圖已恢復原來大小。"), around: ({ s }) => `已避開${s}站停用的電梯`, guide: {
      start: "一步一步帶我走", start_note: ({ n }) => `共 ${n} 個步驟，附圖片、地圖和語音`, print_busy: "正在準備頁面", say_staff: "給站務人員看", say_shut: "到了才發現電梯停用", say_wc: "需要上廁所時", n: ({ n, of }) => `步驟 ${n}，共 ${of} 步`, finish: "完成", listen: "聽語音", stop: "停止", hint: "沒有聲音？請檢查音量和靜音開關。", none: "這台裝置沒有儲存中文語音。", silent: "沒有發出聲音。請檢查音量和靜音開關，再按一次「聽語音」。",
      awake: "螢幕會保持開啟。", staff: "給站務人員看", shut: "電梯停用了", shut_h: "如果電梯停用", shut_note: "我們只知道預定的停用，不知道臨時故障。", other: ({ s, m }) => `另一個有電梯路線的車站：${s}站，直線距離約 ${dist(m)}。那裡的狀況也請確認。`, again: ({ s }) => `從${s}站重新規劃`, wc: "最近的無障礙廁所", shut_ask: "請站務人員告訴您不走樓梯的路線", end: "您回來了。這趟行程的電梯都搭完了。", where_q: "您現在在地面還是月台？", where_street: "在地面", where_platform: "在月台",
      on_platform: ({ p }) => `如果您在 ${p} 號月台`, escape: ({ t, p, s, a }) => `請在 ${p} 號月台搭 ${t} 的列車到${s}站，${a} 抵達。清單上，那裡的電梯在那段時間沒有停用。`, escape_unk: ({ t, p, s, a }) => `上車前請先問站務人員：都營交通還沒公布這個月的停用日。${p} 號月台 ${t} 的列車開往${s}站，那裡可以搭電梯出站，${a} 抵達。`, escape_none: "從這個月台出發，我們找不到列車能到我們確知電梯可用的車站。請留在站務人員身邊。", escape_first: "請先把卡片給站務人員看，也許還有別的電梯可用。",
      toei_call: "今天搭車的問題：都營交通客服中心，每天 9:00 至 20:00。", toei_ja: "日語", toei_en: "英語和其他語言", ours: "關於這個 App 的問題，請寫信給我們，不要聯絡都營交通。",
      keep_h: "要把這天的行程存在手機裡嗎？", keep: "車站深處可能收不到訊號。",
      train: ({ a, b, n, s }) => `在 ${n} 號月台搭 ${a} 的列車，${b} 在${s}站下車。`, down: ({ n, p }) => `${n > 1 ? `依序搭 ${n} 部電梯` : "搭電梯"}到 ${p} 號月台。`, up: ({ n }) => `${n > 1 ? `依序搭 ${n} 部電梯` : "搭電梯"}到地面。`, car: "需要斜坡板時，請告訴站務人員。", board: "上車", stay: ({ a, b }) => `您在這裡的時間是 ${a} 至 ${b}。`, change: ({ t, n }) => `${t} 轉乘，前往 ${n} 號月台。`,
      show: "看動畫", again_: "再播一次", front: "車頭", ground: "沿途高低", updown: ({ up, down }) => `上坡 ${up} 公尺，下坡 ${down} 公尺`, toward_: ({ p }) => `前往${p}途中`, wc_one: "附近的無障礙廁所", board2: "搭上第二班列車", lift_there: "下車處的電梯",
      f: { far: "距離", time: "大約", steep: "最陡處", leaves: "發車", platform: "月台", arrives: "抵達", go_in: "進站時間", lifts: "電梯", outside: "出站時間", from: "下車月台", to: "上車月台", until: "停留到", open: "開放時間", fee: "成人票" },
      toward: ({ p, s }) => (s ? `${p} 號月台，下一站：${s}` : `${p} 號月台`), get_in: ({ c, d }) => `${c} 號車廂 ${d} 號車門`, train_alt: ({ c, d }) => (c ? `八節車廂的列車，標出 ${c} 號車廂 ${d} 號車門。` : "八節車廂的列車。"), map_alt: ({ a, b }) => `從${a}到${b}的路線地圖。下方有同一路線的文字說明。`,
      door: ({ c, d }) => `請在 ${c} 號車廂 ${d} 號車門的位置候車。根據都營交通 2020 年 3 月的圖表，那裡的高低差不超過 3 公分，間隙不超過 7 公分。`, no_door: "根據都營交通 2020 年 3 月的圖表，這裡每個車門的高低差或間隙都較大。請在列車進站前向站務人員要求斜坡板。",
      lift_at: ({ list: xs, s }) => `在${s}站，電梯最靠近 ${[...new Set(xs.map((x) => x[0]))].join(" 或 ")} 號車廂。`, next_stop: "請在下一站下車。", stops: ({ n, s }) => `請在第 ${n} 站下車，前一站是${s}。`,
      dirs: { N: "北", NE: "東北", E: "東", SE: "東南", S: "南", SW: "西南", W: "西", NW: "西北" }, head: ({ d, m }) => `往${d}前進 ${dist(m)}`, turn: ({ k, m }) => `${k === "left" ? "左轉" : "右轉"}，再前進 ${dist(m)}`, then_map: ({ m }) => `接著沿地圖上的線前進 ${dist(m)}`,
      change_far: ({ s, line, n }) => `在${s}站轉乘：前往${line} ${n} 號月台`, change_far_say: ({ t, s, line, n, min }) => `您 ${t} 抵達${s}站。${line}從 ${n} 號月台發車。請預留約 ${dur(min)}。`, far_in: ({ e, p }) => `從${ex(e)}搭電梯下到驗票閘門。過閘門後，再搭電梯到 ${p} 號月台。`, far_out: ({ e }) => `從月台搭電梯上到驗票閘門。過閘門後，再搭電梯到${ex(e)}。`, far_guess: "這些電梯都在都營交通的清單上。這裡的時間是我們的估計，因為都營交通沒有公布這一段的站內路線。", train_a: ({ a, b, n, s }) => `淺草線列車 ${a} 從 ${n} 號月台發車，${b} 抵達${s}站。`, car_a: "我們沒有這班列車的車門資料。請問站務人員哪節車廂的間隙最小，或要求斜坡板。",
      change_h: ({ n }) => `在都廳前站轉乘：前往 ${n} 號月台`, change_lift: ({ n, m }) => `${n > 1 ? `依序搭 ${n} 部電梯` : "搭電梯"}到另一個月台，全程約 ${dist(m)}。`, change_flat: ({ m }) => `在同一層，距離約 ${dist(m)}，不用搭電梯。`, change_stay: "留在這個月台，等下一班列車。", off_at: ({ p }) => `在 ${p} 號月台下車`, on_at: ({ p, s }) => `在 ${p} 號月台候車${s ? `，下一站：${s}` : ""}`, lift_to: ({ f, up }) => `搭電梯${up ? "上" : "下"}到 ${f}${/F$/.test(f) || !f ? "" : "F"}`, plat: ({ p }) => `${p} 號月台`, change_alt: ({ a, b }) => `從 ${a} 號月台到 ${b} 號月台的路線圖。下方有同一路線的文字說明。`, away: ({ m }) => `距離約 ${dist(m)}。`,
      shut_day: ({ w, a, b }) => `當天停用：${w}，${a} 至 ${b}。您的行程時間已避開。`, last_in: ({ t }) => `最後入場 ${t}。`,
    },
    offline_save: { save: "儲存供離線使用", busy: "儲存中", done: ({ d }) => `已儲存，沒有網路也能開啟。停用資料查核日期：${d}。列車即時位置仍需要連線。`, fail: "無法儲存。請檢查網路連線，再試一次。" },
    trip_tip: "點一下景點，就能移動或移除。", kind: { own: "您的行程", example: "範例行程", shared: "分享的行程" }, redo: "更改我的答案", clear: "清除並規劃自己的行程", under: "您的一天，逐步說明",

    // ── date strip ──
    me: { btn: "找到我的位置", h: "從這裡出發", here: "您的出發點", street: "前往出發點的街道路程", toward: "正在前往您的出發點", back: ({ t }) => `${t} 回到您的出發點`, leave: ({ t }) => `您 ${t} 離開出發點。`,
      busy: "正在尋找最好走的路線", near: ({ s, e }) => `我們能規劃行程的最近車站：${s}站，電梯：${exitZh(e)}`, start: "從這裡開始我的一天", start_note: "我們會從這個地點規劃街道路線和列車", did: "您的一天現在從這個地點開始，也在這裡結束。",
      out: "您現在不在東京市中心。請在地圖上點選出發的地方，例如您的飯店。", out_tap: "那裡沒有街道資料。請點選更靠近東京市中心的地點。", none: ({ s, m }) => `我們找不到從這裡到我們所收錄車站的無樓梯路線。最近的是${s}站，直線距離約 ${dist(m)}。`,
      denied: "您的瀏覽器沒有提供位置。您可以在瀏覽器設定中允許，或在地圖上點選您所在的地方。", fail: "我們找不到您的位置。請在地圖上點選您所在的地方。", acc: ({ m }) => `您的裝置定位誤差可能約為 ${dist(m)}。如果位置不對，請在地圖上點選正確的地點。`,
      tap: "要移動這個地點，請點選地圖。點選您的飯店也可以。", again: "重新尋找我的位置", station: "改從車站出發", keep: "您的確切位置只會留在這部裝置上。我們只載入周圍的街道地圖區塊。", use: "使用我的位置" },
    strip_h: "選擇日期", strip_hint: "日期下方的標記，表示電梯停用對您行程的影響。", strip_prev: "較早的日期", strip_next: "較晚的日期", strip_other: "其他日期", today: "今天", tomorrow: "明天",
    strip: { same: "行程不變", moved: "行程有變", lost: "少一個景點", unknown: "尚未公布", "closed-day": "有景點休息" },
    strip_say: { unknown_month: "停用日期尚未公布。",
      same: ({ d }) => `${d}。您的行程不變。`, moved: ({ d }) => `${d}。有電梯停用，您的行程會改變。`, lost: ({ d }) => `${d}。有電梯停用，您的行程會少一個景點。`,
      unknown: ({ d }) => `${d}。停用日期尚未公布。`, "closed-day": ({ d }) => `${d}。您選的一個景點不開放。`,
    },
    strip_busy: "正在檢查其他日期",

    // ── what the date did ──
    ok_lifts: ({ n, t }) => `行程可行：${n > 2 ? `${n} 個景點都能去，` : n > 1 ? "兩個景點都能去，" : ""}上下只搭電梯，${t} 返回。`, ok_day: ({ n, t }) => `行程可行：${n > 2 ? `${n} 個景點都能去，` : n > 1 ? "兩個景點都能去，" : ""}${t} 返回。`,
    ok_part: ({ n, of, t }) => `${n < of ? `${of} 個景點中排得進 ${n} 個` : n > 1 ? `${n === 2 ? "兩" : `${n} `}個景點都排得進` : "這個景點排得進"}，${t} 返回。`, steep_sum: ({ p, pct }) => `到${p}的街道很陡：最高 ${pct}%`, steep_btn: "避開", steep_did: "已避開坡度超過 8% 的街道。", no_mark: "日期下方沒有標記：清單上沒有會影響您行程的停用。", unknown_short: "停用日期尚未公布", ok_far: ({ m, min }) => `有一段街道路程較長：${dist(m)}，約 ${dur(min)}。`,
    status: {
      same: "都營交通的清單上，您這天的路線沒有電梯停用。", moved: "為了避開停用的電梯，您的行程有變。", lost: "有一個景點排不進這一天。",
      unknown: ({ mo }) => `都營交通還沒公布${mo}的停用日。這條路線理論上可行，但出發前請再查一次。`,
      "closed-day": ({ p, d }) => `${p}在${d}不開放。`,
    },
    why: {
      at_place: (o) => shut(o, `（前往${o.p}的車站）`), at_home: (o) => shut(o, "（您出發和返回的車站）"), at_other: (o) => shut(o),
      we_last: ({ p }) => `我們把${p}排到最後`, we_order: ({ p, j }) => `我們把${p}排在第${NTH[j]}個`, we_time: ({ p, t }) => `我們把${p}排在 ${t}`, we_station: ({ p, s2 }) => `去${p}改用${s2}站`, we_exit: ({ e }) => `我們讓您從${ex(e)}出站，那裡有另一部電梯`, we_trains: "我們選了能避開這段時間的列車",
      so_after: () => "，這樣您抵達時，電梯已經恢復使用。", so_before: () => "，這樣您會在電梯停用前離開。", so_clear: ({ n }) => `，這樣您在那段時間不需要用到${n === 1 ? "那部" : "那些"}電梯。`,
      dropped: ({ p }) => `${p}因此排不進去。請換一個景點，或試試其他日期。`,
      long: ({ s }) => `${s}站有一部電梯因長期施工停用，沒有公布結束日期。我們的行程會避開這個車站。`,
      unmatched: ({ s }) => `都營交通列出${s}站有一部電梯停用，但我們在車站資料中找不到它。為了安全，我們把整個車站在那段時間都視為停用。`,
    },
    margin: ({ b, t }) => `都營交通表示，作業可能超過 ${b} 才結束。我們到 ${t} 之後才安排使用這些電梯。我們也會在電梯停用前 15 分鐘就不再使用它，以防列車誤點。`,
    proof: "看都營交通的原始清單", checked: ({ d }) => `我們上次查看都營交通的清單是${d}。`,
    planned_only: "這些是預定的停用。當天的故障不在清單上，請留意車站的公告。",
    ghost: "虛線：您上次更改前的路線。",
    what_changed: "看看哪裡變了", pin_shut: ({ a, b }) => `${a} 至 ${b} 停用`, extra_time: "這天留了較多時間：移動得慢一些，並在電梯停用前 30 分鐘離開。", ramp_time: "這天每次搭車前都多留 10 分鐘準備斜坡板。這是我們的估計，不是都營交通的說法。", both_h: "為什麼是這個順序？", col_open: "如果所有電梯都能用", col_day: ({ d }) => `您${d}的行程`, toei: "這條地鐵由都營交通營運。", moved_tag: "已移動", new_tag: "新增", lost_tag: "這天去不了",

    // ── map ──
    map_label: "您的行程地圖。同一天的行程也寫在清單裡。", zoom_in: "放大", zoom_out: "縮小", whole_day: "顯示整天行程", map_two: "請用兩根手指移動地圖",
    menu: "選單", list_btn: "以清單查看整天行程", map_btn: "地圖", to_exit: ({ e }) => `${exitZh(e)}的電梯`, home_not: ({ t, was }) => `${t} 返回，不是 ${was}`, home_at: ({ t }) => `${t} 返回`, t_not: ({ t, was }) => `${t}，不是 ${was}`,
    strip_tag: { moved: "已避開停用", lost: "少一個景點", unknown: "未公布", "closed-day": "有景點休息" },
    did: { moved: ({ p, i, of }) => `${p}現在是第 ${i + 1} 個景點，共 ${of} 個。`, stay: ({ p, min }) => `您在${p}停留 ${dur(min)}。`, removed: ({ p }) => `${p}已從行程移除。`, added: ({ p, i }) => `${p}現在是第 ${i + 1} 個景點。`, swapped: ({ p, p2 }) => `已把${p}換成${p2}。`, best: "這是我們找到的最好順序。", start: ({ t, s }) => `您 ${t} 從${s}站出發。` },
    climb_none: "這段路的高度資料不完整，所以我們不知道有多陡。", entrance: ({ p }) => `這段路到這裡為止：${p}。`, entrance_unsure: "我們無法確認這個入口。出發前請先詢問。", crossings: ({ n }) => `過馬路 ${n} 次`, street_lifts: ({ n }) => `街道途中有 ${n} 部電梯`, steep_key: "路上較陡的部分：線條表示超過 5%，密線條表示超過 8%",
    poor: ({ min }) => `但您會有 ${dur(min)}沒有安排。`, poor_late: ({ t }) => `換另一個順序，會在 ${t} 返回。`, cant_add: ({ p }) => `${p}和您選的其他景點排不在一起。`, instead: ({ p, t }) => `取代${p}，${t} 返回`, today_from: ({ t }) => `現在時間已經較晚，所以行程從 ${t} 開始。`,
    wc_h: "附近的無障礙廁所", wc_trains: "列車營運時間內開放", st_closures: "這裡的電梯停用日", st_none_listed: "在我們有資料的月份，清單上這裡沒有停用。", now_trains: "列車現在在哪裡", now_other: "其他車站", print_btn: "列印路線指引", photo_of: ({ p }) => `廁所照片：${p}`,
    legend_h: "標記說明",
    legend: { stop: "您的景點，依順序", line: "大江戶線", line_far: "您搭的列車：大江戶線和淺草線", elevator: "您要搭的地面電梯", closed: "您選的日期停用", unknown: "停用日期尚未公布", nopath: "我們還沒有路線步驟", walk: "避開樓梯的路線", unsure: "我們較沒把握的路線", restroom: "無障礙廁所", train: "目前的列車", faded: "這個時段沒有電梯路線" },
    pin_place: ({ p, i, t }) => `第 ${i + 1} 個景點：${p}，${t} 抵達`, pin_station: ({ s }) => `${s}站。打開可看站內路線。`, pin_add: ({ p }) => `${p}。加入您的行程。`, pin_exit: ({ s, e }) => `地面電梯，${s}站，${exitZh(e)}`,
    describe_btn: "用文字說明地圖", describe_h: "這張地圖的文字說明", close: "關閉",

    // ── time and playback ──
    clock: "時刻", play: "播放這一天", pause: "暫停", next_stop: "下一個景點", prev_stop: "上一個景點",
    clock_say: { street: ({ t, p }) => `${t}，在前往${p}的街道上`, inside: ({ t, s }) => `${t}，在${s}站內`, train: ({ t, s }) => `${t}，在開往${s}站的列車上`, place: ({ t, p }) => `${t}，在${p}`, wait: ({ t, s }) => `${t}，在${s}站附近自由活動`, back: ({ t, s }) => `${t}，回到${s}站` },
    play_note: "這裡的列車依照時刻表行駛。",

    // ── the day, stop by stop ──
    list_h: "您這一天的路線指引", start_at: "出發時間", stay: "停留時間", start_station: "起點和終點站", settings: "更改出發時間或車站",
    leave: ({ t, s }) => `${t} 從${s}站出發`, in_h: ({ s, e }) => `從${s}站${ex(e)}進站`, exit_h: ({ s, e }) => `從${s}站${ex(e)}出站`, street_exit: ({ e }) => `${exitZh(e)}的電梯`,
    train_far: ({ line, a, b, n, s }) => `${line}，${a} 至 ${b}，${n} 號月台，到${s}站`, change_far: ({ s, min, line }) => `在${s}站搭電梯轉乘${line}，約 ${dur(min)}。`, far_guess: "淺草站內，以及大門站兩條路線之間的時間，是我們的估計。都營交通沒有公布這些站內路線。",
    train: ({ a, b, n }) => `大江戶線，${a} 至 ${b}，${n} 號月台`, change: ({ t, n }) => `${t} 在都廳前站轉乘，前往 ${n} 號月台。`, same_station: ({ m, min }) => (m ? `這段不搭車：街道路程 ${dist(m)}，約 ${dur(min)}。` : `這段不搭車：街道路程約 ${dur(min)}。這是我們的估計。`), street_to: ({ p }) => `前往${p}的街道`, hill: ({ pct, m }) => `陡坡：最高 ${pct}%，其中 ${dist(m)}超過 5%。`, steepest: ({ pct }) => `最陡處：${pct}%。`, steepest_known: ({ pct }) => `已知的最陡處：${pct}%。其餘路段沒有高度資料。`, steepest_none: "這些街道沒有高度資料。", total: ({ m, min }) => (m ? `街道路程約 ${dist(m)}，${min} 分鐘` : `街道路程約 ${min} 分鐘`), long_day: ({ min }) => `這天很長：${dur(min)}。拿掉一個景點可以縮短。`, no_lunch: "這個行程沒有午餐時間。請自備食物，或拿掉一個景點。", late_shut: ({ t }) => `${t} 之前無法出發。`, late_open: ({ t, was }) => `您在 ${t} 出發，不是 ${was}，因為第一個景點較晚開門。`,
    until: ({ a, b }) => `${a} 至 ${b}`, about: ({ min }) => `約 ${dur(min)}`, elevators: ({ n }) => `途中 ${n} 部電梯`,
    food: { h: "附近用餐地點", away: ({ m }) => (m < 75 ? "就在入口旁" : `直線距離約 ${dist(m)}`), inside: "在庭園內", shut: "當天休息", call: "請先致電", say: "點選一家，查看輪椅能否進入的已知資訊，以及資訊來源。", map: "地圖", guide: ({ places }) => `附近用餐：${list(places, "或")}。行程頁面有輪椅能否進入的已知資訊。`, note: ({ d }) => `我們在${d}查看了這些網頁，但沒有親自去過。假日營業和最後點餐時間各有不同，出發前請先致電或查詢。`,
      by: { venue: "來源：餐廳", building: "來源：所在大樓", city: "來源：東京都政府指南", ward: "來源：區公所", guide: "來源：無障礙指南" } },
    lunch: ({ t }) => `${t} 在附近吃午餐，一小時`, spare: ({ min, p }) => `您多出 ${dur(min)}。可以在${p}待久一點，或休息一下。`,
    back_at: ({ t, s }) => `${t} 回到${s}站`, last: ({ t, s }) => `要回到起點，且兩端都有電梯可用的末班車，是 ${t} 從${s}站開出的列車。`, late: ({ t, s }) => `您最後的回程機會快到了：${t} 從${s}站開出的列車。`,

    // ── inside a station ──
    step: {
      elevator: ({ from, to }) => `從${sp2(from)}搭電梯到${sp(to)}`, walk: ({ m }) => `沿通道前進 ${dist(m)}`, gate: "驗票閘門", platform: ({ n }) => `${n} 號月台`, street: "地面",
      closed: ({ from, to, a, b }) => `從${sp2(from)}到${sp2(to)}的電梯，${a} 至 ${b} 停用。路線在這裡中斷。`,
    },
    level: ({ n }) => (n >= 0 ? "地面" : n > -1 ? "略低於地面" : Number.isInteger(n) ? `B${-n}F` : `B${Math.floor(-n)}F 和 B${Math.ceil(-n)}F 之間`),
    slope_unknown: "我們還沒有這個車站內的坡度資料。", below: ({ e }) => `這條路線從地面以下的${ex(e)}開始。資料沒有說明如何從地面到那裡，出發前請先確認。`,
    unlisted: ({ s }) => `${s}站有一部電梯不在都營交通的清單上，可能由其他單位管理，所以我們看不到它何時停用。`,
    cut_label: ({ s }) => `${s}站內路線圖。下方有同一路線的文字說明。`, cut_note: "簡圖，高度未按比例。", cut_open: ({ s }) => `看${s}站內部`, cut_text: "您在站內的路線", cut_follow: ({ n }) => `沿白線從 1 到 ${n}，清單說明每個號碼。`, cut_breaks: ({ n }) => `路線在 ${n} 中斷，因為那部電梯停用。`, way_in: "地面到列車", way_out: "列車到地面",
    door: ({ list: xs }) => `請在 ${list(xs.map(([c, n]) => `${c} 號車廂 ${n} 號車門`), "或")}的位置候車。`, door_why: ({ mo }) => `都營交通在那裡的月台做了縮小間隙的處理（都營交通圖表，${mo}）。`, door_none: ({ s, mo }) => `在${s}站，沒有車門達到都營交通的小間隙目標（都營交通圖表，${mo}）。請向站務人員要求斜坡板。`, door_unknown: "我們不知道這裡列車和月台之間的間隙，請問站務人員。",

    // ── the walk to the door ──
    walk: ({ m, min }) => `街道路程 ${dist(m)}，約 ${dur(min)}`, walk_none: ({ min }) => `街道路程約 ${dur(min)}。這是我們的估計，還沒有查核過的路線。`,
    climb: ({ up, down }) => `上坡 ${up} 公尺，下坡 ${down} 公尺`, flat_ish: "高度資料中沒有超過 5% 的路段。", steep: ({ pct, m }) => `最陡處約 ${pct}%，路程中有 ${dist(m)}超過 5%。`, steep_what: "5% 表示每前進 100 公尺，上升 5 公尺。",
    sure: { "two-sources": "兩份地圖對這段路的資料一致。我們沒有親自去過。", "map-only": "只根據一份地圖：OpenStreetMap。我們沒有親自去過。", conflict: "我們的兩份地圖對這段路的資料不一致，出發前請先確認。", none: "街道未查核。" },
    walk_avoid: "這段路避開了地圖上的樓梯。路緣高低差和道路施工可能沒有標示。", walk_between: ({ p, p2, m, min }) => `從${p}沿街道到${p2}：${dist(m)}，約 ${dur(min)}。不用進車站。`, walk_profile: ({ m, up }) => `沿途高低：${dist(m)}，上坡 ${up} 公尺`, open_walk: "用地圖 App 開啟", height_src: "高度：日本國土地理院高程圖磚，經我們處理", src_link: "資料來源與授權",

    // ── a place ──
    acc_short: { partly: "部分無障礙", "not-checked": "未確認" },
    acc: { "step-free": "官方資料：入口無障礙", partly: "官方資料：部分無障礙", "not-checked": "入口是否無障礙：未確認" },
    site: "官方網站", acc_page: "無障礙資訊", free: "免費", yen: ({ n }) => `${n.toLocaleString("en-US")} 日圓`, open: ({ a, b }) => `開放 ${a} 至 ${b}`, no_hours: "開放時間未確認。", shut_on: ({ d }) => `${d}不開放`, unsure_on: ({ d }) => `官方網站沒有確認${d}是否開放。`,
    no_way: ({ p, t }) => `${t} 之前沒有電梯路線可到${p}。`, other_station: ({ s, p }) => `${s}站（Tokyo Metro）可能離${p}更近，但我們沒有那裡的電梯停用日。`,
    wc_place: "官方資料：這裡有無障礙廁所", wc_year: ({ y }) => `${y} 年查核`, first_map: ({ n }) => `藍色：有電梯路線步驟的 ${n} 個車站。白色：大江戶線其他車站，只有都營交通的清單。`, wc_near: ({ m }) => (m < 15 ? "無障礙廁所就在這裡" : `無障礙廁所，距離 ${dist(m)}`), wc_none: "在東京都的資料中，附近找不到無障礙廁所。", wc_hours: ({ a, b }) => `開放 ${a} 至 ${b}`, wc_all: "全天開放", wc_bed: "成人照護床", wc_ostomy: "造口清洗設備", ready_kids: "兩個景點附近都有尿布台", wc_baby: "尿布台", wc_photo: ({ mo }) => `照片來自東京都的資料，${mo}`, wc_busy: "我們無法得知現在是否有人使用。",

    // ── play with the route ──
    act: { earlier: "提前", later: "延後", longer: "待久一點", shorter: "縮短", swap: "更換", remove: "移除", add: "加入景點", best: "用最好的順序", undo: "復原", more: "更改這個景點" },
    act_say: { earlier: ({ p }) => `把${p}提前`, later: ({ p }) => `把${p}延後`, longer: ({ p, min }) => `在${p}多待 ${min} 分鐘`, shorter: ({ p, min }) => `在${p}少待 ${min} 分鐘`, swap: ({ p }) => `把${p}換成其他景點`, remove: ({ p }) => `移除${p}`, add: ({ p }) => `把${p}加入行程` },
    works: { same: "可行，返回時間不變。", later: ({ min, t }) => `可行，${t} 返回，比原來晚 ${dur(min)}。`, earlier: ({ min, t }) => `可行，${t} 返回，比原來早 ${dur(min)}。` },
    cant: { closed: ({ s, b }) => `這個順序不可行。${s}站的電梯停用到 ${b}。`, hours: ({ p }) => `這個順序不可行。${p}在那個時間不開放。`, train: "這個順序不可行。行程結束時，您能搭的末班車已經開走。", long: "一天排不下這麼多。" },
    fixed: "保留這個順序。", first_already: "已經是第一個", last_already: "已經是最後一個", stay_min: "這是我們會安排的最短停留時間。",
    add_h: "加入景點", add_find: "尋找景點", add_filter: "只看已確認入口無障礙的景點", add_none: "這裡沒有這個名稱的景點。", add_full: "一天最多 5 個景點。請先移除一個，再加入新的。", added: "已在行程中",
    swap_h: ({ p }) => `把${p}換成`, swap_item: ({ p, t }) => `${p}，${t} 返回。`, swap_none: "這一天沒有其他景點排得進這裡。請試試早點出發，或換個日期。", swap_keep: ({ p }) => `保留${p}`,
    ready_h: "現成行程", ready_use: "看這個行程", ready_sum: ({ n, b }) => `${n} 個景點，${b} 返回`,

    // ── places that did not fit ──
    out_h: "沒排進這一天", out: { "closed-day": "這一天不開放。", "unsure-day": "官方網站沒有確認這一天是否開放。", steep: "我們知道的每條路都有超過 8% 的陡坡，而您選擇避開陡坡。", "no-path": "我們還沒有附近車站的電梯路線步驟。", "no-fit": "和您選的其他景點排不在一起。", closed: ({ s, b }) => `${s}站的電梯停用到 ${b}。` },
    fix_h: "怎樣才排得進去", fix: { early: ({ t }) => `${t} 出發`, day: ({ d }) => `改在${d}去`, swap: "換一個景點", stay: ({ s, a, b }) => `在 ${a} 前離開${s}站，或在附近待到 ${b}` },

    // ── empty, loading, offline, error and odd dates ──
    load_day: "正在排您的行程", load_map: "行程排好了，街道地圖載入中。", load_now: "正在查詢下一班列車",
    offline: "您目前離線。這天的行程仍可使用，連線後會恢復列車即時位置。", online: "已恢復連線。",
    err_data: "無法載入車站資料。請檢查網路連線，再試一次。", err_map: "街道地圖無法載入。簡易地圖和清單顯示的是同一天的行程。", err_live: "目前無法取得列車即時位置。這裡的列車時間來自時刻表。", err_link: "這個連結無效，所以沒有開啟行程。請按「規劃我的行程」建立一個。", err_part: ({ d, places, s }) => `這個連結有一部分無效。我們開啟了${d}的行程：${list(places)}，從${s}站出發。`, err_place: "這台裝置沒有提供位置。請從清單中選擇車站。", retry: "再試一次",
    empty_h: "行程還是空的", empty: "點一下地圖上的景點，或按「規劃我的行程」。",
    noplan_h: "這一天什麼都排不進去", noplan: "請試試早點出發、少選幾個景點，或換個日期。", noplan_late: "這天要出發已經太晚。請提早出發，或選明天。",
    past: ({ d }) => `${d}已經過了。請選新的日期，景點可以保留。`, past_btn: "看下一個日期", range: "本站涵蓋 2027 年 1 月 1 日至 12 月 31 日，請選擇這段期間的日期。", hours_later: "3 月 31 日之後的開放時間，是平常每週的時間。出發前請逐一確認。",
    unpub_h: "尚未公布", unpub: ({ mo }) => `都營交通還沒公布${mo}的停用日。日期是逐月公布的。`, unpub_do: "您現在就可以規劃行程，等日期公布後再打開您的連結。", unpub_try: ({ mo }) => `看已公布的月份：${mo}`,

    // ── the four elevator states ──
    state: { ok: "清單上沒有停用", closed: "這一天停用", "not-published": "停用日期尚未公布", "no-path": "我們還沒有路線步驟", uncovered: "不在都營交通的清單上" },
    state_more: {
      ok: "資料中有從地面到月台的完整電梯路線，且都營交通的清單上當天沒有停用。", closed: "都營交通預定在這一天停用這裡的一部電梯。",
      "not-published": "資料中有從地面到月台的完整電梯路線，但我們還不知道哪些日子停用。", "no-path": "都營交通表示，每個車站都有一條電梯路線。我們還沒有這個車站的步驟，所以行程不會使用它。請向都營地下鐵的站務人員問路。", uncovered: "這個車站或站內電梯由其他鐵路公司營運。我們看不到電梯何時停用，請問站務人員。",
    },
    not_listed: "不在都營交通的清單上", st_uncovered: ({ s }) => `${s}站不在都營交通的電梯清單上，因為車站或電梯由其他鐵路公司營運。我們看不到電梯何時停用，請問站務人員。`, net_uncovered: ({ n, s }) => `有 ${n} 個車站編號不在都營交通的清單上，因為車站或電梯由其他鐵路公司營運：${s}。我們看不到這些電梯何時停用。`,

    // ── check a station ──
    st_h: "我的車站有電梯停用嗎？", st_lead: "選擇任一個都營地下鐵車站和日期。", st_find: "站名或車站編號", st_none: "沒有這個名稱的都營地下鐵車站。這裡不包括 JR 和 Tokyo Metro 的車站。", st_pick: "選擇車站", st_pick_exit: "選擇出口", st_outside: "其他時段：",
    st_toei: "都營交通表示，每個車站都有一條電梯路線。我們還沒有這個車站的步驟。", st_toei_exit: ({ xs }) => `都營交通的清單列出的電梯位置：${list(xs)}。`, st_lifts_h: "都營交通在這裡的電梯，從地面往下", st_lifts_note: "這些是都營交通清單上這個車站的所有電梯。我們沒有電梯之間的路線步驟。", st_lift_shut: ({ a, b }) => `${a} 至 ${b} 停用`, st_translated: "由我們翻譯，日文原文來自都營交通。",
    inside_slope: ({ lo, hi }) => (hi ? `站內最陡的斜坡超過 ${lo}%，最高 ${hi}%。` : "這條路線在站內沒有坡度紀錄。"), inside_width: ({ lo, hi }) => (hi === 1 ? "紀錄顯示最窄的通道不到 1 公尺，請和您的輪椅或嬰兒車寬度比對。" : hi ? `最窄的通道寬 ${lo} 至 ${hi} 公尺。` : `所有通道的寬度都在 ${lo} 公尺以上。`), inside_step: "沒有高低差的紀錄。", inside_end: "這份資料不包括到地面的最後幾公尺。",
    inside_src: "坡度和寬度來自日本國土交通省的車站資料。沒有人為我們實地測量過。", inside_link: "看國土交通省的資料", door_note: "我們不知道 A1 出口的臨街門何時開放。要走這裡，請先問站務人員。",
    st_name: ({ s }) => `${s}站`, st_line: { A: "淺草線", I: "三田線", S: "新宿線", E: "大江戶線" }, st_date: "日期",
    st_answer: ({ e, n, min }) => `請走${ex(e)}。從地面到月台要搭 ${n} 部電梯，約 ${dur(min)}。`, st_only: ({ e }) => `資料中，只有${ex(e)}有完整的電梯進站路線。`,
    st_clear: ({ s, d }) => `都營交通的清單上，${s}站在${d}沒有電梯停用。`, st_clear_note: "清單只列出預定的日間停用。", st_closed: ({ s, d, a, b }) => `${s}站在${d}，${a} 至 ${b} 有電梯停用。`, st_blocked: ({ t }) => `大約 ${t} 之前，資料中沒有連接地面和月台的電梯路線。`, st_open_way: ({ e }) => `您仍然可以走${ex(e)}。`, st_cant_tell: "我們還不知道這裡有沒有其他電梯可以替代，請問站務人員。",
    st_unknown: ({ mo }) => `都營交通還沒公布${mo}的停用日。`, st_which: "是哪一部電梯", st_onroute: "在車站的主要電梯路線上", st_offroute: "不在車站的主要電梯路線上", st_floors: ({ from, to }) => `樓層 ${from} 至 ${to}`,
    st_next: ({ d, a, b }) => `清單上的下一次停用：${d}，${a} 至 ${b}`, st_next_none: ({ mo }) => `這天之後到${mo}，清單上這裡沒有停用。`, st_month: ({ mo }) => `${mo}這裡的所有停用`, st_near: "這個車站附近的景點", st_plan: ({ s }) => `從${s}站開始行程`, st_save: "複製這個車站的連結", st_q: ({ s }) => `坐輪椅能使用${s}站嗎？`,

    // ── I'm in Tokyo now ──
    now_h: "我附近的車站", now_where: "哪個車站？", now_locate: "找最近的車站", now_private: "您的位置只留在這台裝置上。", now_time: ({ t }) => `東京現在是 ${t}。`, now_near: ({ s, m, e }) => `最近的是${s}站：到${ex(e)}的電梯，直線距離 ${dist(m)}。`,
    now_ok: ({ e, min }) => `請從${ex(e)}進站。搭電梯到月台約需 ${dur(min)}。`, now_closed: ({ s, b, t }) => `您在${s}站需要的電梯停用到 ${b}。作業可能延後結束，請當作 ${t} 之後才能使用。`, now_closing: ({ s, a, t }) => `您在${s}站需要的電梯會在 ${a} 停用，時間太接近，可能趕不上。請等到大約 ${t}，或改用其他車站。`, now_else: ({ s, m }) => `可以試試${s}站，直線距離 ${dist(m)}。清單上那裡目前沒有停用。`, now_plan: "從這裡規劃今天剩下的時間", now_walk: "從這裡走街道能到的景點", now_else_none: "附近找不到其他大江戶線車站。請問站務人員有沒有別的路線。",
    now_next: "您搭電梯趕得上的下幾班列車", now_train: ({ t, s, n }) => `${t} 往${s}，${n} 號月台`, now_in: ({ min }) => `${dur(min)}後`, now_none: "今晚已經沒有搭電梯趕得上的列車。", now_first: ({ t }) => `明天的第一班是 ${t} 發車。`,
    live: ({ t }) => `列車即時位置，${t} 讀取`, live_between: ({ s, s2 }) => `在${s}和${s2}之間`, live_at: ({ s }) => `在${s}站`, live_delay: ({ min }) => `誤點 ${min} 分鐘`, live_ok: "準點", live_note: "都營交通只提供列車所在的車站或兩站之間的區間，不是確切位置。", timetable: "依時刻表",

    // ── closures by date ──
    net_h: ({ mo }) => `${mo}都營地下鐵電梯停用日`, net_h1: "您出門那天，東京地鐵哪些電梯停用？", net_lead: "選擇日期，有預定日間停用的都營地下鐵車站就會亮起。", net_day: ({ n, s, d }) => `${d}：${s} 個車站有 ${n} 部電梯停用`, net_zero: ({ d }) => `${d}：清單上沒有日間停用`, net_month: ({ n, s, days, mo }) => `${mo}：${s} 個車站共 ${n} 次停用，分布在 ${days} 天`, net_all: "所有路線", net_line: ({ line }) => `只看${line}`, net_list: "同樣的日期，以清單顯示", net_label: "都營地下鐵四條路線的地圖。停用電梯的車站也列在清單裡。", net_scope: "都營交通營運東京地鐵中的 4 條路線。這裡不包括 JR 和 Tokyo Metro。", net_go: ({ s }) => `打開${s}站`, net_plan: "看看對一天的行程有什麼影響",


    ab_help_h: "哪些功能方便您使用本站",
    ab_help: { steps: "「一步一步帶我走」會用大字逐步顯示。如果您的裝置允許，螢幕會保持開啟。", listen: "「聽語音」會朗讀步驟。我們會請您的裝置使用內建的語音。", staff: "每個車站步驟都有給站務人員看的卡片，用日文寫出您的問題。", keys: "所有按鈕都能用鍵盤操作，地圖內容也有文字清單。", offline: "「儲存供離線使用」會把本站和您看過的地圖範圍存在裝置上。", tested: "我們用一種瀏覽器做過自動測試，也在一支 iPhone 和一支 Android 手機上手動試過。我們沒有測試所有的螢幕報讀軟體或手機。如果有功能不能用，請寫信告訴我們。" },
    ab_photo_h: "照片", ab_photo: "所有照片都經過裁切和縮小。",
    ab_src: {
      toei: "列車時刻和站內路線：東京都交通局、公共交通開放資料協議會，CC BY 4.0。經我們修改。",
      dates: "停用日期：都營交通的開放資料表，CC BY 4.0。如果某個月還沒收入資料表，我們就從都營交通網站的日程表讀取日期。那些日期不在 CC BY 4.0 的授權範圍內。",
      live: "列車即時位置：公共交通開放資料中心提供的都營交通資料，CC BY 4.0。", door: "車廂和車門號碼：來自都營交通 2020 年 3 月的月台間隙圖表的事實資料。",
      streets: "地圖、軌道和街道路線：© OpenStreetMap 貢獻者，ODbL，地圖圖磚來自 Protomaps。", network: "部分街道路線的第二來源：日本國土交通省的步行空間網路資料，Public Data License 1.0。", height: "高度：日本國土地理院。經我們修改。",
      restroom: "廁所及其照片：東京都福祉局，CC BY 4.0。經我們修改。", daredemo: "入口調查（Daredemo Tokyo）：東京都，CC BY 4.0。經我們修改。", lunch: "用餐地點：每一家都附有說明無障礙情況的網頁連結。部分來自東京都的無障礙餐廳清單（2024 年 3 月），CC BY 4.0。經我們修改。", places: "景點：開放日期和時間是 2026 年 12 月 29 日至 31 日在官方網站上查看的。網站沒有寫時間或日期時，我們會說明。", font: "字型：Radio Canada（The Radio-Canada Project）、Radio Canada Big（The Radio Canada Big Project）和 Noto Sans（The Noto Project），SIL Open Font License。", software: "地圖軟體：MapLibre GL JS，BSD 3-Clause License。",
    },
    foot: "這個 App 的大眾運輸資料來自公共交通開放資料中心，以各營運公司提供的資料為基礎。資料的正確性和完整性不受保證。請不要就這個 App 聯絡營運公司。", unofficial: "這不是都營交通的官方服務。", fetched: ({ d }) => `資料日期：${d}`,

    // ── card for station staff ──
    card_btn: "給站務人員看的卡片", card_h: "請給站務人員看", card_any: "請給飯店或商店的工作人員看", taxi_btn: "街道路程很長：請人叫計程車的卡片", card_mean: "卡片的意思", card_next: "其他卡片", card_note: "卡片上的日文是機器翻譯，並由會日文的人檢查過。", card_reply_h: "工作人員可以點選回答", card_reply: { yes: "是", no: "否", come: "工作人員會帶您去", wait: "請稍候" },
    card: { elevator: ({ s }) => `不好意思，我不能走樓梯。請問從地面進入${s}站的電梯在哪裡？`, exit: ({ e }) => `不好意思，我不能走樓梯。請告訴我到${ex(e)}的電梯在哪裡。`, platform: ({ s, line }) => `不好意思，我要${onLine(line)}去${s}站。我不能走樓梯，請告訴我到正確月台的電梯在哪裡。`, ramp: ({ s, line }) => `不好意思，我要${onLine(line)}去${s}站。可以請您準備上下車用的斜坡板嗎？`, closed: "不好意思，這部電梯停用了。有沒有不走樓梯、也不搭手扶梯的路線？", restroom: "不好意思，請問無障礙廁所在哪裡？", taxi: ({ p }) => `不好意思，可以請您幫我叫一輛能坐著輪椅直接上車的計程車嗎？我要去${p}。` },

    // ── share, save, print ──
    share: "分享這天的行程", copy: "複製連結", copied: "已複製連結", copy_fail: "無法複製，連結在這裡：", print: "列印", share_note: "連結只包含日期、景點和時間，沒有您的個人資料。",
    print_h: ({ d, s }) => `${d}，從${s}站出發`, print_note: ({ d }) => `列印自 tokyostepfree.com。停用資料查核日期：${d}。請留意車站的公告。`,

    // ── said by a screen reader, one message per change ──
    say: {
      ready: ({ d, n, b }) => `您${d}的行程排好了。${n} 個景點，${b} 返回。`, date: ({ d, why, b }) => `${d}。${why}${b} 返回。`, moved: ({ p, i, of, b }) => `${p}現在是第 ${i + 1} 個景點，共 ${of} 個。${b} 返回。`,
      stay: ({ p, min, b }) => `在${p}停留 ${dur(min)}。${b} 返回。`, removed: ({ p, n }) => `已移除${p}，剩下 ${n} 個景點。`, added: ({ p, i, b }) => `已加入${p}，是第 ${i + 1} 個景點。${b} 返回。`, swapped: ({ p, p2, b }) => `已把${p}換成${p2}。${b} 返回。`, undone: "已復原。", best: ({ b }) => `最好的順序。${b} 返回。`,
      station: ({ s, state }) => `${s}站。${state}。`, closed_panel: "已關閉，回到您的行程。", found: ({ n }) => (n ? `找到 ${n} 筆結果` : "沒有結果"), live: ({ n }) => `地圖上有 ${n} 班即時列車。`,
    },

    // ── "Describe this map" ──
    dirs: ["北", "東北", "東", "東南", "南", "西南", "西", "西北"],
    desc: {
      open: ({ d, n, s, a, b }) => `這張地圖顯示您${d}在東京市中心的行程：${n} 個景點。您 ${a} 從${s}站出發，${b} 返回。`,
      line: "地圖上方是北方。大江戶線環繞市中心，另有一段支線通往西北方。",
      stop: ({ i, p, t, was, m, dir, s, m2, min }) => `第 ${i + 1} 個景點是${p}，${t} 至 ${was}。它在${i ? "前一個景點" : "起點"}的${dir}方，直線距離 ${dist(m)}。使用的車站是${s}站。${m2 ? `從車站出發的街道路程是 ${dist(m2)}，約 ${dur(min)}。` : ""}`,
      closed: ({ s, a, b }) => `這一天停用的電梯：${s}，${a} 至 ${b}。`, clear: "都營交通的清單上，本站收錄的大江戶線車站在這一天沒有停用。", unknown: "這個月的停用日期尚未公布。", empty: "您的行程還沒有景點。地圖顯示大江戶線和可以加入的景點。",
    },

    // ── page titles, descriptions and share text ──
    seo: {
      home: { title: "東京地鐵無障礙一日遊：輪椅、嬰兒車免走樓梯", desc: "回答 3 個簡單的問題，就能得到東京一日行程，在地鐵站內只搭電梯上下。適合輪椅使用者和推嬰兒車的家長。免費。", share: "搭地鐵遊東京，不走樓梯。回答 3 個簡單的問題，就有一日行程。" },
      day: { title: ({ d }) => `我的東京電梯行程，${d}`, desc: ({ places, a, b }) => `${list(places)}。${a} 出發，${b} 返回。`, share: ({ d, places }) => `我們的東京地鐵電梯行程，${d}：${list(places)}。` },
      station: { title: ({ s }) => `${s}站電梯位置：出口、地圖、停用日`, desc: ({ s, e, n }) => `${s}站請走${ex(e)}：從地面到月台搭 ${n} 部電梯。查看站內路線和都營交通停用電梯的日子。`, share: ({ s }) => `${s}站的電梯在哪裡，何時停用。` },
      station_dates: { title: ({ s }) => `${s}站電梯停用日`, desc: ({ s }) => `都營交通預定停用${s}站電梯的日子，附時間、樓層和位置。選擇日期即可查詢。`, share: ({ s }) => `${s}站有電梯停用的日子。` },
      closures: { title: ({ mo }) => `${mo}東京地鐵電梯停用日查詢`, desc: ({ mo }) => `${mo}都營地下鐵預定的電梯停用：大江戶線、淺草線、三田線和新宿線。選擇日期，查看地圖和時間。`, share: ({ n, s, mo }) => `${mo}東京地鐵 ${s} 個車站共有 ${n} 次電梯停用。按日期查看。` },
      dev: { title: "東京電梯停用資料：免費 GTFS-Realtime feed", desc: "都營地下鐵預定的電梯停用資料，提供 GTFS-Realtime feed 和 JSON，有英文和日文。不需要金鑰。", share: "都營地下鐵電梯停用資料的 GTFS-Realtime feed。" },
      about: { title: "關於 Tokyo Step-Free：我們知道和不知道的事", desc: "電梯、列車和街道資料從哪裡來，缺少什麼，以及我們如何判斷一條路線不用走樓梯。", share: "Tokyo Step-Free 知道什麼，不知道什麼。" },
    },

    // ── short answers under the map ──
    qa_h: "簡短回答",
    qa: {
      wheelchair: { q: "坐輪椅可以搭東京地鐵嗎？", a: ({ n }) => `都營交通表示，旗下每個車站都有一條從地面到月台的電梯路線。我們提供 ${n} 個大江戶線車站的完整步驟，並和停用日期核對。有些景點只有部分無障礙，我們會註明是哪些。` },
      stroller: { q: "可以推嬰兒車搭東京地鐵嗎？", a: "請走和輪椅相同的路線：全程搭電梯上下。這條路線在站內沒有樓梯。" },
      where: { q: "哪個出口有電梯？", a: ({ n, of }) => `這 ${of} 個車站中，有 ${n} 個在資料裡只有一個出口有完整的電梯路線。點選車站，我們會在地圖上標出那個出口。` },
      closed: { q: "東京地鐵的電梯什麼時候停用？", a: ({ mo, a, b }) => `都營交通會因檢修和其他作業停用電梯，各站日期不同。在${mo}，清單上所有日間停用都在 ${a} 至 ${b} 之間。我們只知道都營交通的資料，不知道 Tokyo Metro 或 JR 的。` },
    },
};

/** The rest of the map page: small words between sentences, the station drawing, the network by date, the day drawing, the welcome picture and the live trains. */
export const X = {
  glue: { full: "。", sp: "", sep: "、", or: "或", colon: "：", to: (a, b) => `${a} 至 ${b}`, span: (a, b) => `${a}～${b}`, min: (m) => `${m} 分鐘`, station: (s) => `${s}站`, on: (s, line) => `${s}（${line}）` },
  /** An exit as a label, alone. */
  exit: exitZh,
  cut: {
    title: (s, a, b) => `${s}站內：${a}到${b}`, exit: exitZh, platform: (p) => `${p} 號月台`, street: "地面", gates: "閘門", elevator: "電梯",
    closed: "停用", closedAt: (h) => `${h} 停用`, next: (s) => `下一站${s}`, endOfLine: "僅供下車", simple: "簡圖，高度未按比例。",
    ride: (c) => `搭 ${c.join(" 或 ")} 號車廂：間隙最小`, noRide: "每個車門的間隙都較大，請問站務人員。", below: "起點在地面以下", unknown: "地面到閘門：不明",
    s: { start: (e) => `從地面的${sp(e)}出發`, startBelow: (e, f) => `從${sp2(f)}的${sp(e)}出發`, belowIn: "這裡在地面以下。都營交通的資料沒有說明如何下到這裡。", startPlat: (p) => `在${sp(p)}下車`, startGate: "從驗票閘門開始",
      near: (m) => (m ? `距離約 ${m} 公尺。` : "就在您旁邊。"), lift: (b, d) => `搭電梯${d}到${sp(b)}`, liftClosed: (h) => (h ? `這部電梯在 ${h} 停用` : "這部電梯停用"), broken: (a, b) => `它連接${sp2(a)}和${sp(b)}。不走樓梯的路線在這裡中斷。`, gate: "通過驗票閘門",
      endStreet: (e) => `您到了地面的${sp(e)}`, endBelow: (e, f) => `您到了${sp2(f)}的${sp(e)}`, belowOut: "這裡在地面以下。都營交通的資料沒有說明如何從這裡上到地面。", endPlat: (p) => `在${sp(p)}上車`, liftCar: (c) => `電梯最靠近 ${c} 號車廂。` },
    down: "下", up: "上", floor: (f) => `${f}F`, Floor: (f) => `${f}F`, streetLevel: "地面", begin: "起點", same: (p, n) => `${p}（${n}）使用同一部電梯。`, own: (p, n) => `${p}（${n}）有另一部電梯，不在這張圖上。`,
    doors: (c, d) => `${c}與列車間隙最小的位置：${d}。根據都營交通 2020 年 3 月的圖表，那裡的高低差不超過 3 公分，間隙不超過 7 公分。`, door: (c, d) => `${c} 號車廂 ${d} 號車門`, noDoors: (c) => `${c}沒有車門達到都營交通的目標，也就是高低差 3 公分、間隙 7 公分（2020 年 3 月的圖表）。上車前請先問站務人員。`, lift: (c, p) => `${p}的電梯最靠近 ${c} 號車廂。`,
    others: (l) => `其他出口，資料中沒有電梯路線：${l}。`, alt: (l) => `其他有電梯路線的出口：${l}。`, or: " 或 ", and: "、", unlisted: "您的路線會用到一部不在都營交通清單上的電梯，所以不知道它何時停用。",
    twins: (e, m) => `${e}在地面有不只一個入口。電梯距離樓梯約 ${m} 公尺。`, noWay: "都營交通的資料中，這裡沒有從地面到閘門且不走樓梯的路線。請問站務人員，或改用其他車站。", listed: "都營交通的電梯清單上，確實有一部電梯從 A1 出口（Maynds Tower）下到閘門，但路線資料沒有把它和兩端連起來。",
  },
  net: { all: (m) => `${m}全月`, play: "播放整個月", stop: "停止", months: "月份", days: "日期", none: "清單上沒有停用",
    day: (d, n, of) => (n ? `${d}：都營交通清單上的 ${of} 個車站中，有 ${n} 個有電梯停用` : `${d}：都營交通的清單上沒有預定的電梯停用`),
    month: (d, c, n, k, of) => `${d}：都營交通清單上的 ${of} 個車站中，有 ${n} 個預定停用電梯，共 ${c} 次，分布在 ${k} 天`,
    unknown: (d) => `${d}：日期尚未公布`, unknownLong: "都營交通逐月公布電梯檢修日期。在公布之前，我們無法得知哪些車站受影響。",
    when: (h) => `${h} 停用。都營交通提醒，作業可能延後結束，日期也可能更改。`,
    main: "在車站的官方無障礙路線上", other: "其他電梯", unsure: "未註明是否在官方無障礙路線上",
    key: ["清單上沒有停用", "停用，在官方無障礙路線上", "停用，其他電梯或未註明", "不在都營交通的清單上，停用情況不明"], keyMonth: "有停用的天數", list: "有電梯停用的車站", listMonth: "停用天數最多的車站",
    table: (m) => `${m}所有停用一覽表`, cols: ["日期", "車站", "路線", "電梯", "時間"], station: (n, l) => `${n}，${l}`, count: (c, m) => `${m} 個車站中的 ${c} 個`, dark: () => "個車站\n有電梯停用",
    times: (n) => `${n} 天`, elevators: (n) => `${n} 部電梯`, open: "清單上沒有停用", notIn: (o) => (o.what === "elevators" ? `不在都營交通的清單上，電梯由 ${o.en} 管理` : `不在都營交通的清單上，車站由 ${o.en} 管理`), nd: "日期未公布", week: ["一", "二", "三", "四", "五", "六", "日"], notMap: "示意圖，未按比例，不是官方地圖。兩條路線共用的車站，按路線各算一次，和都營地下鐵的車站編號相同。", alt: "都營地下鐵四條路線的示意圖。", unpub: "日期\n尚未公布" },
  depth: { closed: "電梯停用", lunch: "午餐", start_at: "出發", back: "返回", lift: "電梯", ride: (m) => `列車 ${m} 分鐘`, till: (a, b) => `${a} 至 ${b}`, start: ({ t, s }) => `${t}，從${s}站出發前`, eat: ({ t, p }) => `${t}，在${p}附近吃午餐`, past: ({ s }) => `，經過電梯停用的${s}站`,
    stop: ({ i, a, b, p }) => `${i}. ${p}，${a} 至 ${b}`, shut: ({ s, a, b }) => `${s}站，電梯 ${a} 至 ${b} 停用。您的列車會直接經過。`, group: "您的一天，地上和地下" },
  hero: { net: "次電梯預定停用", street: "地面", platform: "月台", shut: "停用", open: "可用", day: "您的行程", good: "新行程可行", a: "東京鐵塔", b: "新宿御苑", alt: "圖示：從地面到月台的路線，在停用的電梯處中斷，所以行程改變順序：先去新宿御苑，再去東京鐵塔。這樣您抵達時電梯已恢復使用，也能搭上列車。",
    places: ["當電梯停用時", "Tokyo City View 觀景台", "濱離宮恩賜庭園", "增上寺", "上野公園不忍池"] },
  live: {
    off: "目前無法取得列車即時位置。行程依照時刻表。", none: "目前沒有大江戶線列車行駛。",
    say: ({ dest, a, b, m }) => `${dest ? `往${dest}` : "未提供目的地"}：${b ? `在${a}和${b}之間` : `在${a}`}${m ? `，約誤點 ${m} 分鐘` : m === 0 ? "，準點" : ""}`,
    summary: ({ n, late, worst, dumb, t }) => `${n} 班大江戶線列車行駛中${late ? `，${late} 班誤點（最多 ${worst} 分鐘）` : dumb ? "" : "，沒有誤點"}${dumb ? (dumb < n ? `，${dumb} 班未提供誤點資訊` : "，未提供誤點資訊") : ""}。東京時間 ${t} 讀取`,
  },
};
