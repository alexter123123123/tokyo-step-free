// Words of the map page in Simplified Chinese. Machine translated; no person has checked it yet.
// Helpers for this language. They are only used in this file and in pages-zh-Hans.js.
const dist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}公里` : `${Math.round(m)}米`);
const dur = (x) => (x < 60 ? `${x}分钟` : `${Math.floor(x / 60)}小时${x % 60 ? `${x % 60}分钟` : ""}`);
const list = (xs, and = "和") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join("、")}${and}${xs.at(-1)}`);
/** An exit. Only two exits have names: 中之橋口 and 赤羽橋口; the others are codes such as A6, 1, A3b. */
const exit = (e) => (/口$/.test(e) ? e.replaceAll("橋", "桥").replaceAll("東", "东") : /^\d+$/.test(e) ? `${e}号出口` : `${e}出口`);
const door = (c, d) => `${c}号车厢${d}号门`;
const shut = ({ n, s, a, b }, who = "") => `${s}站${who}${n === 1 ? "有一部电梯" : "的电梯"}在${a}至${b}停运。`;
const onLine = (l) => (T.st_line[l] ? `乘${T.st_line[l]}` : "乘列车");
/** Other railways, by the English name our data gives. */
const rail = (x) => ({ "Tokyo Metro": "东京Metro", Keio: "京王电铁", Keisei: "京成电铁", Tokyu: "东急电铁", "JR East": "JR东日本" })[x] ?? x;
export { dist, dur, list, exit, door };

export const T = {
    // ── frame ──
    brand: "Tokyo Step-Free", tagline: "乘电梯游东京", skip: "跳到地图和行程", lang_label: "语言", nav: "主菜单",
    nav_day: "我的行程", nav_now: "我附近的车站现况", nav_station: "查询车站", nav_closures: "停运日期一览", nav_dev: "开放数据", nav_about: "关于本站",
    mt: "本站的简体中文版由机器翻译。",
    noscript: "本页在您的设备上生成行程，需要启用JavaScript。未启用时，您仍可在“停运日期一览”页面查看哪些电梯停运。",

    // ── first screen ──
    h1: "电梯停运的日子，也能畅游东京", why1: "在东京，一部电梯停运，就可能让行程在站台上中断。",
    lead: "告诉我们哪天出门、想去哪里，我们来安排行程。如果当天有电梯停运，行程会随之调整。",
    scope: "行程使用大江户线（去浅草寺时加上浅草线），上下楼层只用电梯。",
    day_h: ({ d }) => `您的行程，${d}`,
    sum: ({ n, a, b }) => `${n}个地点，${a}出发，${b}返回`,
    facts: ({ n, m }) => `乘电梯${n}次，路面移动${dist(m)}`,
    try_day: ({ d }) => `电梯停运会怎样？看看${d}`, back_day: ({ d }) => `回到${d}`, day_before: "看前一天的行程", sw: { ok: "途中没有停运", shut: "电梯停运" },
    sample: "这是我们的示例，每一处都可以改。",

    // ── the setup window ──
    who: "适合轮椅使用者和推婴儿车的家长。回答3个简单的问题，就能得到一份在地铁站内只乘电梯的一日行程。",
    ask: {
      plan: "安排我的行程", example: "看停运如何改变一天", wait: "请稍候", up: "下一个地点", down: "上一个地点", cant: ({ d }) => `${d}不能选`, steps: { day: "出行日期", see: "想去的地方", stay: "住宿位置" },
      n: ({ n, of }) => `第${n}题，共${of}题`, back: "上一步", next: "下一步", show: "查看行程", close: "关闭此窗口",
      day_h: "您哪天出门？", day_tip: ({ a, b }) => `可以选择${a}至${b}之间的任何一天。`, cal: { key: "有电梯计划停运的日子", prev: "上个月", next: "下个月", month: "月份" },
      unknown: ({ mo }) => `地铁公司尚未公布${mo}哪些电梯会停运。您可以先安排行程，但临近出发时请再确认一次。`,
      see_h: "您想去哪里？", see_tip: "点选1到5个地点，我们会排出最合适的顺序。", pick_me: "帮我选", picked: ({ p }) => `已为您选好：${p}。请点“下一步”，或自行更改。`, pick_none: "那一天没有合适的现成行程，请自己点选地点。",
      count0: "还没有选择。请选1到5个。", count: ({ n, places }) => `已选${n}个，最多5个：${list(places)}`, full: "已经选了5个，这是一天的上限。请先取消一个。",
      filter: "显示", free: "仅看无台阶", all: "所有类型", show_all: ({ n }) => `显示全部${n}个地点`, show_more: ({ n }) => `显示全部${n}个，包括并非完全无台阶的地点`, no_free: "这一类中，没有已确认可无台阶进入的地点。", missing: "在找东京晴空塔或涩谷吗？本站没有收录。我们只用大江户线安排行程，另加去浅草寺的一段浅草线。", missing_link: "都营地铁各站电梯，按日期查看", missing_url: "/zh-hans/closures/", drop: ({ p }) => `移除${p}`, groups: { view: "观景", green: "庭园和公园", temple: "寺院和神社", museum: "博物馆、美术馆和宫殿", shop: "购物和美食" },
      acc: { "step-free": "可无台阶进入", partly: "部分无台阶", "not-checked": "能否无台阶进入未确认" }, near: { akabanebashi: "东京塔", "aoyama-itchome": "青山", "azabu-juban": "麻布", daimon: "滨松町", "higashi-shinjuku": "新宿东侧", "kokuritsu-kyogijo": "国立竞技场、千驮谷", roppongi: "六本木", "shinjuku-nishiguchi": "新宿西北侧", tochomae: "新宿西侧、东京都厅", "ueno-okachimachi": "上野", yoyogi: "代代木、新宿以南" }, shut: ({ d }) => `${d}不开放`,
      stay_h: "您住在哪里？", stay_tip: "请选择离酒店最近的车站。行程从这里出发，也回到这里。", hotel: { open: "在地图上点选酒店来查找", tip: "移动地图，点一下您住的地方，我们会选出本站收录车站中最近的一个。", map: "东京地图。用方向键移动，按回车键选取地图中心。", zin: "放大", zout: "缩小", keep: "您点选的位置只留在您的设备上，我们不保存也不发送。", near: ({ s, e, m }) => `最近的是${s}站。${exit(e)}的电梯直线距离约${dist(m)}，实际路程会更长。`, far: "距离较远，其他线路的车站可能更近。", fail: "地图未能加载，请在下面选择车站。" }, dont: "还没确定", dont_more: ({ s }) => `那就从${s}站出发，之后可以更改。`,
      closed: ({ a, b }) => `当天${a}至${b}电梯停运`, time: "您想几点出发？", slow: "我需要更多时间", slow_note: "我们按较慢的速度计算，并在电梯停运前30分钟就不再使用它。", ramp: "我上下车需要渡板", ramp_note: "每次乘车前多留10分钟。这是我们的估计，不是都营地铁给出的时间。", gentle: "避开陡坡（超过8%）", gentle_note: "只能检查有高度数据的道路。", gentle_out: ({ places }) => `以下地点会被排除：${list(places)}。我们知道的每条路，都有一段坡度超过8%。`, steep: "途中有坡度超过8%的路段",
      weekdays: ({ mo }) => `都营地铁清单中，${mo}的停运都在工作日。`, no_shinjuku: "住在新宿站附近？我们还没有该站的电梯路线。都厅前站和新宿西口站离得不远。",
      need_day: "请先选择日期。", day_range: ({ a, b }) => `请选择${a}至${b}之间的日期。`, need_place: "请至少选一个地点，或点“帮我选”。",
    },
    trip: { own: ({ d, places, s }) => `您${d}的行程：${list(places)}，从${s}站出发。`, example: ({ d, places, s }) => `${d}的示例行程：${list(places)}，从${s}站出发。`, shared: ({ d, places, s }) => `有人分享了${d}的行程：${list(places)}，从${s}站出发。` },
    photo: "照片：", photo_cut: "经过裁剪。", redo_short: "更改", more_notes: ({ n }) => `还有${n}条`, notes_show: "显示详情", notes_hide: "收起详情", full_map: "全屏", full_close: "关闭地图", say_full: ({ on }) => (on ? "地图已全屏显示。" : "地图已恢复原来大小。"), around: ({ s }) => `已避开${s}站停运的电梯`, guide: {
      start: "一步一步带我走", start_note: ({ n }) => `共${n}步，有图片、地图和语音`, print_busy: "正在准备打印页面", say_staff: "出示给车站工作人员", say_shut: "如果到了车站发现电梯停运", say_wc: "如果需要卫生间", n: ({ n, of }) => `第${n}步，共${of}步`, finish: "结束", listen: "朗读", stop: "停止", hint: "没有声音？请检查音量和静音开关。", none: "这台设备没有安装中文语音。", silent: "没有发出声音。请检查音量和静音开关，再点一次“朗读”。",
      awake: "屏幕会保持常亮。", staff: "出示给工作人员", shut: "电梯停运了", shut_h: "如果电梯停运", shut_note: "我们只知道计划内的停运，不知道临时故障。", other: ({ s, m }) => `另一个有电梯路线的车站：${s}站，直线距离约${dist(m)}。去之前也请确认那里的情况。`, again: ({ s }) => `从${s}站重新安排`, wc: "最近的无障碍卫生间", shut_ask: "向工作人员询问不走楼梯的路线", end: "您已回到出发站。这天行程中的电梯都乘完了。", where_q: "您现在在地面还是在站台？", where_street: "在地面", where_platform: "在站台",
      on_platform: ({ p }) => `如果您在${p}号站台`, escape: ({ t, p, s, a }) => `请在${p}号站台乘${t}的列车到${s}站，${a}到达。清单中那时该站没有电梯停运。`, escape_unk: ({ t, p, s, a }) => `上车前请先问工作人员：都营地铁尚未公布这个月的停运日期。${p}号站台${t}的列车开往${s}站，那里有电梯可以出站，${a}到达。`, escape_none: "从这个站台出发，我们没有找到能去往确知电梯可用的车站的列车。请留在工作人员身边。", escape_first: "请先把卡片给工作人员看，可能还有别的电梯。",
      toei_call: "乘车当天的问题：都营交通客服中心，每天9:00至20:00。", toei_ja: "日语", toei_en: "英语及其他语言", ours: "有关本应用的问题，请写信给我们，不要联系都营地铁。",
      keep_h: "把这天的行程保存到手机？", keep: "车站深处可能没有信号。",
      train: ({ a, b, n, s }) => `在${n}号站台乘${a}的列车，${b}在${s}站下车。`, down: ({ n, p }) => `${n > 1 ? `换乘${n}部电梯` : "乘电梯"}到${p}号站台。`, up: ({ n }) => `${n > 1 ? `换乘${n}部电梯` : "乘电梯"}到地面。`, car: "如需渡板，请向工作人员提出。", board: "上车", stay: ({ a, b }) => `您在这里的时间是${a}至${b}。`, change: ({ t, n }) => `${t}换乘，前往${n}号站台。`,
      show: "看演示", again_: "再看一次", front: "车头", ground: "沿途高低", updown: ({ up, down }) => `上升${up}米，下降${down}米`, toward_: ({ p }) => `前往${p}的路上`, wc_one: "附近的无障碍卫生间", board2: "换乘后上车", lift_there: "下车后的电梯",
      f: { far: "距离", time: "大约", steep: "最陡", leaves: "发车", platform: "站台", arrives: "到达", go_in: "进站时间", lifts: "电梯", outside: "到地面时间", from: "下车站台", to: "上车站台", until: "停留到", open: "开放时间", fee: "成人票" },
      toward: ({ p, s }) => (s ? `${p}号站台，下一站：${s}` : `${p}号站台`), get_in: ({ c, d }) => door(c, d), train_alt: ({ c, d }) => (c ? `一列八节车厢的列车，标出了${door(c, d)}。` : "一列八节车厢的列车。"), map_alt: ({ a, b }) => `从${a}到${b}的路线地图，同一条路线在下方有文字说明。`,
      door: ({ c, d }) => `请在${door(c, d)}的位置候车。据都营地铁2020年3月的图表，这里的高低差不超过3厘米，空隙不超过7厘米。`, no_door: "据都营地铁2020年3月的图表，这里每个车门的高低差或空隙都较大。请在列车进站前向工作人员要渡板。",
      lift_at: ({ list: xs, s }) => `在${s}站，电梯离${list([...new Set(xs.map((x) => x[0]))], "或")}号车厢最近。`, next_stop: "请在下一站下车。", stops: ({ n, s }) => `请在第${n}站下车，前一站是${s}。`,
      dirs: { N: "北", NE: "东北", E: "东", SE: "东南", S: "南", SW: "西南", W: "西", NW: "西北" }, head: ({ d, m }) => `向${d}走${dist(m)}`, turn: ({ k, m }) => `向${k === "left" ? "左" : "右"}转，再走${dist(m)}`, then_map: ({ m }) => `然后沿地图上的线再走${dist(m)}`,
      change_far: ({ s, line, n }) => `在${s}站换乘：前往${line}${n}号站台`, change_far_say: ({ t, s, line, n, min }) => `${t}到达${s}站。${line}从${n}号站台发车。请预留约${dur(min)}。`, far_in: ({ e, p }) => `在${exit(e)}乘电梯下到检票口。进检票口后，再乘电梯到${p}号站台。`, far_out: ({ e }) => `从站台乘电梯上到检票口。出检票口后，再乘电梯到${exit(e)}。`, far_guess: "这些电梯在都营地铁的清单中。所需时间是我们的估计，因为都营地铁没有公布站内路线。", train_a: ({ a, b, n, s }) => `浅草线列车${a}从${n}号站台发车，${b}到达${s}站。`, car_a: "我们没有这趟列车的车门数据。请问工作人员哪节车厢空隙最小，或请他们准备渡板。",
      change_h: ({ n }) => `在都厅前站换乘：前往${n}号站台`, change_lift: ({ n, m }) => `${n > 1 ? `换乘${n}部电梯` : "乘电梯"}到另一个站台，全程约${dist(m)}。`, change_flat: ({ m }) => `在同一层，相距约${dist(m)}，不需要乘电梯。`, change_stay: "留在这个站台，等下一趟列车。", off_at: ({ p }) => `在${p}号站台下车`, on_at: ({ p, s }) => `在${p}号站台候车${s ? `，下一站：${s}` : ""}`, lift_to: ({ f, up }) => `乘电梯${up ? "上" : "下"}到${f}`, plat: ({ p }) => `${p}号站台`, change_alt: ({ a, b }) => `从${a}号站台到${b}号站台的路线图，同一条路线在下方有文字说明。`, away: ({ m }) => `距离约${dist(m)}。`,
      shut_day: ({ w, a, b }) => `当天停运：${w}，${a}至${b}。您的时间已避开。`, last_in: ({ t }) => `最晚入场${t}。`,
    },
    offline_save: { save: "保存供离线使用", busy: "正在保存", done: ({ d }) => `已保存，没有网络也能打开。停运日期核对于${d}。查看实时列车仍需联网。`, fail: "未能保存。请检查网络后重试。" },
    trip_tip: "点一个地点，可以调整顺序或移除。", kind: { own: "您的行程", example: "示例行程", shared: "分享的行程" }, redo: "更改我的回答", clear: "清空，安排自己的行程", under: "一步一步看行程",

    // ── date strip ──
    me: { btn: "找到我的位置", h: "从这里出发", here: "您的出发点", street: "前往出发点的街道路程", toward: "正在前往您的出发点", back: ({ t }) => `${t} 回到您的出发点`, leave: ({ t }) => `您${t}离开出发点。`,
      busy: "正在寻找最好走的路线", near: ({ s, e }) => `我们能规划行程的最近车站：${s}站，电梯：${exit(e)}`, start: "从这里开始我的一天", start_note: "我们会从这个地点规划街道路线和列车", did: "您的一天现在从这个地点开始，也在这里结束。",
      out: "您现在不在东京市中心。请在地图上点选出发的地方，例如您的酒店。", out_tap: "那里没有街道数据。请点选更靠近东京市中心的地点。", none: ({ s, m }) => `我们没有找到从这里到我们所收录车站的无楼梯路线。最近的是${s}站，直线距离约${dist(m)}。`,
      denied: "您的浏览器没有提供位置。您可以在浏览器设置中允许，或在地图上点选您所在的地方。", fail: "我们找不到您的位置。请在地图上点选您所在的地方。", acc: ({ m }) => `您的设备定位可能有约${dist(m)}的误差。如果位置不对，请在地图上点选正确的地点。`,
      tap: "要移动这个地点，请点选地图。点选您的酒店也可以。", again: "重新查找我的位置", station: "改从车站出发", keep: "您的准确位置只会留在这台设备上。我们只加载周围的街道地图区块。", use: "使用我的位置" },
    strip_h: "选择日期", strip_hint: "日期下方的标记，表示电梯停运对行程的影响。", strip_prev: "更早的日期", strip_next: "更晚的日期", strip_other: "其他日期", today: "今天", tomorrow: "明天",
    strip: { same: "行程不变", moved: "行程有变", lost: "少去一处", unknown: "尚未公布", "closed-day": "有地点不开放" },
    strip_say: { unknown_month: "停运日期尚未公布。",
      same: ({ d }) => `${d}。行程不变。`, moved: ({ d }) => `${d}。因电梯停运，行程有变。`, lost: ({ d }) => `${d}。因电梯停运，有一个地点去不了。`,
      unknown: ({ d }) => `${d}。停运日期尚未公布。`, "closed-day": ({ d }) => `${d}。您选的地点中有一个不开放。`,
    },
    strip_busy: "正在检查其他日期",

    // ── what the date did: one sentence, always beside the map ──
    ok_lifts: ({ n, t }) => `行程可行：${n > 1 ? `${n}个地点都能去，` : ""}上下只用电梯，${t}返回。`, ok_day: ({ n, t }) => `行程可行：${n > 1 ? `${n}个地点都能去，` : ""}${t}返回。`,
    ok_part: ({ n, of, t }) => `${n < of ? `${of}个地点中能去${n}个` : n > 1 ? `${n}个地点都能去` : "这个地点能去"}，${t}返回。`, steep_sum: ({ p, pct }) => `去${p}的路较陡：最大坡度${pct}%`, steep_btn: "避开", steep_did: "已排除坡度超过8%的道路。", no_mark: "日期下方没有标记：清单中没有影响您行程的停运。", unknown_short: "停运日期尚未公布", ok_far: ({ m, min }) => `有一段路较长：${dist(m)}，约${dur(min)}。`,
    status: {
      same: "都营地铁的清单中，当天您的路线上没有电梯停运。", moved: "您的行程已避开停运的电梯。", lost: "有一个地点排不进这天的行程。",
      unknown: ({ mo }) => `都营地铁尚未公布${mo}的停运日期。按现有数据，路线可行，但临近出发时请再确认一次。`,
      "closed-day": ({ p, d }) => `${p}在${d}不开放。`,
    },
    // Cause first, with what the station is to the visitor (at_*); then what we did (we_*) and what that means for them (so_*).
    why: {
      at_place: (o) => shut(o, `（去${o.p}的车站）`), at_home: (o) => shut(o, "（行程起点和终点）"), at_other: (o) => shut(o),
      we_last: ({ p }) => `我们把${p}排到最后`, we_order: ({ p, j }) => `我们把${p}排在第${j + 1}个`, we_time: ({ p, t }) => `我们把去${p}的时间定在${t}`, we_station: ({ p, s2 }) => `去${p}改用${s2}站`, we_exit: ({ e }) => `我们改走${exit(e)}，那里有另一部电梯`, we_trains: "我们据此选好了列车",
      so_after: () => "，您到达时电梯已经恢复运行。", so_before: () => "，您会在电梯停运前离开。", so_clear: () => "，那段时间您用不到停运的电梯。",
      dropped: ({ p }) => `避开停运时间后，${p}排不进行程。请换一个地点，或换个日期试试。`,
      long: ({ s }) => `${s}站有一部电梯因长期施工停运，没有公布结束日期。行程会避开这个车站。`,
      unmatched: ({ s }) => `都营地铁的清单显示${s}站有电梯停运，但我们在车站数据中找不到这部电梯。为安全起见，那段时间我们把整个车站视为不可用。`,
    },
    margin: ({ b, t }) => `都营地铁表示，作业可能超过${b}才结束，所以我们等到${t}才使用这些电梯。考虑到列车可能晚点，我们在电梯停运前15分钟就不再使用它。`,
    proof: "查看都营地铁的官方清单", checked: ({ d }) => `我们最近一次核对都营地铁清单是在${d}。`,
    planned_only: "这些是计划内的停运。当天的故障不在清单中，请留意车站的通知。",
    ghost: "虚线：您上次更改之前的路线。",
    what_changed: "看看有什么变化", pin_shut: ({ a, b }) => `${a}至${b}停运`, extra_time: "这天的行程留了更多时间：移动速度较慢，并在电梯停运前30分钟不再使用它。", ramp_time: "这天的行程在每次乘车前留了10分钟，用来准备渡板。这是我们的估计，不是都营地铁给出的时间。", both_h: "为什么是这个顺序？", col_open: "如果所有电梯都运行", col_day: ({ d }) => `您${d}的行程`, toei: "这条地铁线由都营地铁（Toei）运营。", moved_tag: "已移动", new_tag: "新增", lost_tag: "当天去不了",

    // ── map ──
    map_label: "当天行程的地图，列表中有同样内容的文字版。", zoom_in: "放大", zoom_out: "缩小", whole_day: "显示全天行程", map_two: "请用两根手指移动地图",
    // ── the map page: short forms for signs, pins and buttons ──
    menu: "菜单", list_btn: "以列表查看全天行程", map_btn: "地图", to_exit: ({ e }) => `${exit(e)}的电梯`, home_not: ({ t, was }) => `${t}返回，原为${was}`, home_at: ({ t }) => `${t}返回`, t_not: ({ t, was }) => `${t}，原为${was}`,
    strip_tag: { moved: "已避开停运", lost: "少去一处", unknown: "未公布", "closed-day": "有地点不开放" },
    did: { moved: ({ p, i, of }) => `${p}现在排在第${i + 1}个，共${of}个。`, stay: ({ p, min }) => `您在${p}停留${dur(min)}。`, removed: ({ p }) => `${p}已从行程中移除。`, added: ({ p, i }) => `${p}现在排在第${i + 1}个。`, swapped: ({ p, p2 }) => `已用${p2}替换${p}。`, best: "这是我们找到的最佳顺序。", start: ({ t, s }) => `您${t}从${s}站出发。` },
    climb_none: "这段路的高度数据有缺失，我们无法判断有多陡。", entrance: ({ p }) => `这段路的终点：${p}。`, entrance_unsure: "我们未能确认这个入口，出发前请先询问。", crossings: ({ n }) => `过马路${n}次`, street_lifts: ({ n }) => `路上有${n}部电梯`, steep_key: "较陡的路段：条纹表示超过5%，密条纹表示超过8%",
    poor: ({ min }) => `但会有${dur(min)}没有安排。`, poor_late: ({ t }) => `换一种顺序可在${t}返回。`, cant_add: ({ p }) => `${p}无法和您选的其他地点排在一起。`, instead: ({ p, t }) => `替换${p}，${t}返回`, today_from: ({ t }) => `现在已经过了原定时间，所以行程从${t}开始。`,
    wc_h: "附近的无障碍卫生间", wc_trains: "列车运营时间内开放", st_closures: "本站电梯停运日期", st_none_listed: "在我们掌握的月份中，清单上没有本站的停运。", now_trains: "列车现在的位置", now_other: "其他车站", print_btn: "打印路线", photo_of: ({ p }) => `${p}的卫生间`,
    legend_h: "标记说明",
    legend: { stop: "您要去的地点，按顺序", line: "大江户线", line_far: "您乘的列车：大江户线和浅草线", elevator: "您要用的地面电梯", closed: "所选日期停运", unknown: "停运日期尚未公布", nopath: "我们还没有路线", walk: "避开楼梯的路线", unsure: "把握较小的路线", restroom: "无障碍卫生间", train: "正在运行的列车", faded: "此时没有电梯路线" },
    pin_place: ({ p, i, t }) => `第${i + 1}个地点：${p}，${t}到达`, pin_station: ({ s }) => `${s}站。打开可查看站内。`, pin_add: ({ p }) => `${p}。加入行程。`, pin_exit: ({ s, e }) => `地面电梯，${s}站${exit(e)}`,
    describe_btn: "用文字描述地图", describe_h: "地图的文字描述", close: "关闭",

    // ── time and playback ──
    clock: "时刻", play: "播放这一天", pause: "暂停", next_stop: "下一个地点", prev_stop: "上一个地点",
    clock_say: { street: ({ t, p }) => `${t}，在去${p}的路上`, inside: ({ t, s }) => `${t}，在${s}站内`, train: ({ t, s }) => `${t}，在开往${s}站的列车上`, place: ({ t, p }) => `${t}，在${p}`, wait: ({ t, s }) => `${t}，在${s}站附近自由活动`, back: ({ t, s }) => `${t}，回到${s}站` },
    play_note: "这里的列车按时刻表运行。",

    // ── the day, stop by stop ──
    list_h: "当天的路线", start_at: "出发时间", stay: "停留时间", start_station: "起点和终点", settings: "更改出发时间或车站",
    leave: ({ t, s }) => `${t} 从${s}站出发`, in_h: ({ s, e }) => `从${s}站${exit(e)}进站`, exit_h: ({ s, e }) => `从${s}站${exit(e)}出站`, street_exit: ({ e }) => `${exit(e)}的电梯`,
    train_far: ({ line, a, b, n, s }) => `${line}，${a}至${b}，${n}号站台，开往${s}站`, change_far: ({ s, min, line }) => `在${s}站换乘${line}，乘电梯，约${dur(min)}。`, far_guess: "浅草站内的时间，以及大门站两条线路之间的时间，是我们的估计。都营地铁没有公布这些站内路线。",
    train: ({ a, b, n }) => `大江户线，${a}至${b}，${n}号站台`, change: ({ t, n }) => `${t}在都厅前站换乘，前往${n}号站台。`, same_station: ({ m, min }) => (m ? `这段不乘车：路面移动${dist(m)}，约${dur(min)}。` : `这段不乘车：路面移动约${dur(min)}。这是我们的估计。`), street_to: ({ p }) => `去${p}的路`, hill: ({ pct, m }) => `较陡：最大坡度${pct}%，其中${dist(m)}超过5%。`, steepest: ({ pct }) => `最陡处：${pct}%。`, steepest_known: ({ pct }) => `已知的最陡处：${pct}%。其余路段没有高度数据。`, steepest_none: "这些道路没有高度数据。", total: ({ m, min }) => (m ? `路面移动约${dist(m)}，${min}分钟` : `路面移动约${min}分钟`), long_day: ({ min }) => `这天的行程较长：${dur(min)}。去掉一个地点可以缩短。`, no_lunch: "这个行程没有午餐时间。请自带食物，或去掉一个地点。", late_shut: ({ t }) => `${t}之前无法出发。`, late_open: ({ t, was }) => `出发时间是${t}，不是${was}，因为第一个地点开放得较晚。`,
    until: ({ a, b }) => `${a}至${b}`, about: ({ min }) => `约${dur(min)}`, elevators: ({ n }) => `途中乘${n}部电梯`,
    food: { h: "附近用餐", away: ({ m }) => (m < 75 ? "就在入口旁" : `直线距离约${dist(m)}`), inside: "在园内", shut: "当天休息", call: "请先致电", say: "点开一家，查看轮椅能否进入的已知信息和信息来源。", map: "地图", guide: ({ places }) => `附近用餐：${list(places, "或")}。行程页面写明了目前所知的进店条件。`, note: ({ d }) => `我们在${d}查阅了这些网页，没有实地去过。节假日和最后点餐时间可能不同，去之前请致电或上网确认。`,
      by: { venue: "来源：餐厅", building: "来源：所在建筑", city: "来源：东京都政府指南", ward: "来源：区政府", guide: "来源：无障碍指南" } },
    lunch: ({ t }) => `${t} 在附近用午餐，一小时`, spare: ({ min, p }) => `您有${dur(min)}的空闲。可以在${p}多待一会儿，或休息一下。`,
    back_at: ({ t, s }) => `${t} 回到${s}站`, last: ({ t, s }) => `要回程且两端都有电梯可用，最晚的列车是${s}站${t}发车的那趟。`, late: ({ t, s }) => `回程的最后机会快到了：${s}站${t}的列车。`,

    // ── inside a station ──
    step: {
      elevator: ({ from, to }) => `乘电梯从${from}到${to}`, walk: ({ m }) => `沿通道走${dist(m)}`, gate: "检票口", platform: ({ n }) => `${n}号站台`, street: "地面",
      closed: ({ from, to, a, b }) => `从${from}到${to}的电梯，${a}至${b}停运。路线到此中断。`,
    },
    level: ({ n }) => (n >= 0 ? "地面" : n > -1 ? "略低于地面" : Number.isInteger(n) ? `B${-n}层` : `B${Math.floor(-n)}层与B${Math.ceil(-n)}层之间`),
    slope_unknown: "我们还不能显示这个车站内的坡道。", below: ({ e }) => `这条路线从地面以下的${exit(e)}开始。数据没有说明如何从地面到达那里，去之前请先确认。`,
    unlisted: ({ s }) => `${s}站有一部电梯不在都营地铁的清单中。它可能由其他单位管理，所以我们无法知道它何时停运。`,
    cut_label: ({ s }) => `${s}站内路线示意图，同一条路线在下方有文字说明。`, cut_note: "简化示意图，高度未按比例。", cut_open: ({ s }) => `查看${s}站内部`, cut_text: "您的站内路线", cut_follow: ({ n }) => `请沿白线从1走到${n}，列表说明每个数字。`, cut_breaks: ({ n }) => `路线在${n}处中断，因为那部电梯停运。`, way_in: "从地面到列车", way_out: "从列车到地面",
    door: ({ list: xs }) => `请在${list(xs.map(([c, n]) => door(c, n)), "或")}的位置候车。`, door_why: ({ mo }) => `都营地铁在那里改造了站台，以减小空隙（都营地铁图表，${mo}）。`, door_none: ({ s, mo }) => `在${s}站，没有车门达到都营地铁的小空隙目标（都营地铁图表，${mo}）。请向车站工作人员要渡板。`, door_unknown: "我们不知道这里列车与站台之间的空隙。请询问车站工作人员。",

    // ── the walk to the door ──
    walk: ({ m, min }) => `路面${dist(m)}，约${dur(min)}`, walk_none: ({ min }) => `路面约${dur(min)}。这是我们的估计，我们还没有核对过的路线。`,
    climb: ({ up, down }) => `上升${up}米，下降${down}米`, flat_ish: "高度数据中没有超过5%的路段。", steep: ({ pct, m }) => `最陡处约${pct}%，全程有${dist(m)}超过5%。`, steep_what: "5%表示每前进100米升高5米。",
    sure: { "two-sources": "两份地图上的这条路线一致。我们没有实地走过。", "map-only": "仅依据一份地图（OpenStreetMap）。我们没有实地走过。", conflict: "两份地图上的这条路线不一致。去之前请先确认。", none: "道路未核对。" },
    walk_avoid: "路线避开了地图上的楼梯。路缘和道路施工可能没有标出。", walk_between: ({ p, p2, m, min }) => `从${p}经路面前往${p2}：${dist(m)}，约${dur(min)}，不用进站。`, walk_profile: ({ m, up }) => `沿途高低：${dist(m)}，共上升${up}米`, open_walk: "在地图应用中打开", height_src: "高度：日本国土地理院（GSI）高程瓦片，由我们处理", src_link: "来源和许可",

    // ── a place ──
    acc_short: { partly: "部分无台阶", "not-checked": "未确认" },
    acc: { "step-free": "据官方来源，可无台阶进入", partly: "据官方来源，部分无台阶", "not-checked": "能否无台阶进入未确认" },
    site: "官方网站", acc_page: "无障碍信息页面", free: "免费", yen: ({ n }) => `${n.toLocaleString("en-US")}日元`, open: ({ a, b }) => `开放时间${a}至${b}`, no_hours: "开放时间未确认。", shut_on: ({ d }) => `${d}不开放`, unsure_on: ({ d }) => `官方网站没有确认${d}是否开放。`,
    no_way: ({ p, t }) => `${t}之前没有去${p}的电梯路线。`, other_station: ({ s, p }) => `${s}站（东京Metro）可能离${p}更近，但我们没有该站的电梯停运日期。`,
    wc_place: "据官方来源，这里有无障碍卫生间", wc_year: ({ y }) => `${y}年核对`, first_map: ({ n }) => `蓝色：${n}个有电梯路线的车站。白色：大江户线其他车站，只有都营地铁的清单。`, wc_near: ({ m }) => (m < 15 ? "无障碍卫生间就在这里" : `无障碍卫生间，距离${dist(m)}`), wc_none: "东京都的数据中，附近没有无障碍卫生间。", wc_hours: ({ a, b }) => `${a}至${b}开放`, wc_all: "全天开放", wc_bed: "成人护理床", wc_ostomy: "造口清洗设施", ready_kids: "两处附近都有婴儿护理台", wc_baby: "婴儿护理台", wc_photo: ({ mo }) => `照片来自东京都的数据，${mo}`, wc_busy: "我们无法知道现在是否有人使用。",

    // ── play with the route ──
    act: { earlier: "提前", later: "推后", longer: "多待一会", shorter: "少待一会", swap: "更换", remove: "移除", add: "添加地点", best: "用最佳顺序", undo: "撤销", more: "更改这个地点" },
    act_say: { earlier: ({ p }) => `把${p}提前`, later: ({ p }) => `把${p}推后`, longer: ({ p, min }) => `在${p}多待${min}分钟`, shorter: ({ p, min }) => `在${p}少待${min}分钟`, swap: ({ p }) => `把${p}换成别的地点`, remove: ({ p }) => `移除${p}`, add: ({ p }) => `把${p}加入行程` },
    works: { same: "可行，返回时间不变。", later: ({ min, t }) => `可行。${t}返回，晚${dur(min)}。`, earlier: ({ min, t }) => `可行。${t}返回，早${dur(min)}。` },
    cant: { closed: ({ s, b }) => `这个顺序不可行。${s}站的电梯停运到${b}。`, hours: ({ p }) => `这个顺序不可行。${p}那时不开放。`, train: "这个顺序不可行，结束时已经赶不上您能乘的末班车。", long: "这超出了一天能安排的量。" },
    fixed: "我们会保持这个顺序。", first_already: "已经是第一个", last_already: "已经是最后一个", stay_min: "这是我们安排的最短停留时间。",
    add_h: "添加地点", add_find: "查找地点", add_filter: "仅看已确认可无台阶进入的地点", add_none: "这里没有这个名称的地点。", add_full: "一天最多5个地点。先移除一个，才能再添加。", added: "已在行程中",
    swap_h: ({ p }) => `把${p}换成`, swap_item: ({ p, t }) => `${p}。${t}返回。`, swap_none: "这一天没有其他地点可以排在这里。请试试早点出发，或换个日期。", swap_keep: ({ p }) => `保留${p}`,
    ready_h: "现成行程", ready_use: "看这个行程", ready_sum: ({ n, b }) => `${n}个地点，${b}返回`,

    // ── places that did not fit ──
    out_h: "未排入当天行程", out: { "closed-day": "这一天不开放。", "unsure-day": "官方网站没有确认这一天是否开放。", steep: "我们知道的每条路都有一段坡度超过8%，而您选择了避开陡坡。", "no-path": "我们还没有它附近车站的电梯路线。", "no-fit": "无法和您选的其他地点排在一起。", closed: ({ s, b }) => `${s}站的电梯停运到${b}。` },
    fix_h: "可以这样调整", fix: { early: ({ t }) => `${t}出发`, day: ({ d }) => `改在${d}去`, swap: "换一个地点", stay: ({ s, a, b }) => `在${a}之前离开${s}站，或在附近待到${b}` },

    // ── empty, loading, offline, error and odd dates ──
    load_day: "正在生成行程", load_map: "行程已就绪，正在加载街道。", load_now: "正在查找下一班列车",
    offline: "您已离线。这份行程仍可使用。联网后会恢复显示实时列车。", online: "您已重新联网。",
    err_data: "未能加载车站数据。请检查网络后重试。", err_map: "街道地图未能加载。简易地图和列表显示的是同一天的行程。", err_live: "现在无法取得实时列车信息。这里的列车时间来自时刻表。", err_link: "这个链接无法识别，没有打开任何行程。请点“安排我的行程”新建一份。", err_part: ({ d, places, s }) => `链接有一部分无法识别。我们打开了${d}的行程：${list(places)}，从${s}站出发。`, err_place: "这台设备没有提供位置。请从列表中选择车站。", retry: "重试",
    empty_h: "行程还是空的", empty: "请点地图上的地点，或点“安排我的行程”。",
    noplan_h: "这一天排不出行程", noplan: "请试试早点出发、减少地点，或换个日期。", noplan_late: "现在出发已经太晚。请把出发时间提前，或选明天。",
    past: ({ d }) => `${d}已经过去。请选新的日期，地点保持不变。`, past_btn: "显示下一个日期", range: "本站涵盖2027年全年，从1月1日到12月31日。请选择这段时间内的日期。", hours_later: "3月31日以后的开放时间按平常每周的时间显示。去之前请逐一确认。",
    unpub_h: "尚未公布", unpub: ({ mo }) => `都营地铁尚未公布${mo}的停运日期。日期是逐月公布的。`, unpub_do: "您现在就可以安排行程。日期公布后，请再打开您的链接查看。", unpub_try: ({ mo }) => `看看已公布日期的月份：${mo}`,

    // ── the four elevator states ──
    state: { ok: "清单中没有停运", closed: "这一天停运", "not-published": "停运日期尚未公布", "no-path": "我们还没有路线", uncovered: "不在都营地铁的清单中" },
    state_more: {
      ok: "数据中有从地面到站台的完整电梯路线，都营地铁的清单中当天没有停运。", closed: "都营地铁计划在这一天停运这里的一部电梯。",
      "not-published": "数据中有从地面到站台的完整电梯路线，但还不知道哪些日子停运。", "no-path": "都营地铁表示，每个车站都有一条电梯路线。我们还没有这个车站的具体路线，所以行程不使用它。请向都营地铁的工作人员问路。", uncovered: "这个车站或它的电梯由其他铁路公司管理。我们无法知道电梯何时停运，请询问车站工作人员。",
    },
    not_listed: "不在都营地铁清单中", st_uncovered: ({ s }) => `${s}站不在都营地铁的电梯清单中，因为车站或电梯由其他铁路公司管理。我们无法知道电梯何时停运，请询问车站工作人员。`, net_uncovered: ({ n, s }) => `有${n}个车站编号不在都营地铁的清单中，因为车站或电梯由其他铁路公司管理：${s}。我们无法知道电梯何时停运。`,

    // ── check a station ──
    st_h: "我的车站有电梯停运吗？", st_lead: "选择任意一个都营地铁车站和日期。", st_find: "站名或车站编号", st_none: "都营地铁没有这个名称的车站。这里不含JR和东京Metro的车站。", st_pick: "选择车站", st_pick_exit: "选择出口", st_outside: "停运时段以外：",
    st_toei: "都营地铁表示，每个车站都有一条电梯路线。我们还没有这个车站的具体路线。", st_toei_exit: ({ xs }) => `都营地铁清单中列出的电梯位于${list(xs)}。`, st_lifts_h: "都营地铁在本站的电梯，从地面往下", st_lifts_note: "都营地铁清单中本站的电梯都在这里。我们没有各电梯之间的路线。", st_lift_shut: ({ a, b }) => `${a}至${b}停运`, st_translated: "由我们翻译。日文原文来自都营地铁。",
    // slopes and widths inside a station, from the ministry's data
    inside_slope: ({ lo, hi }) => (hi ? `站内最陡的坡道超过${lo}%，最大${hi}%。` : "数据中，这条站内路线没有坡道记录。"), inside_width: ({ lo, hi }) => (hi === 1 ? "记录显示，最窄的通道不足1米。请对照您的轮椅或婴儿车的宽度。" : hi ? `最窄的通道宽${lo}至${hi}米。` : `所有通道都宽${lo}米或以上。`), inside_step: "没有台阶记录。", inside_end: "数据不包括到地面的最后几米。",
    inside_src: "坡道和宽度来自日本国土交通省的车站数据，没有人为我们实地测量过。", inside_link: "查看国土交通省的数据", door_note: "我们不知道A1出口临街的门何时开放。打算走这里之前，请先询问车站工作人员。",
    st_name: ({ s }) => `${s}站`, st_line: { A: "浅草线", I: "三田线", S: "新宿线", E: "大江户线" }, st_date: "日期",
    st_answer: ({ e, n, min }) => `请走${exit(e)}。从地面到站台要乘${n}部电梯，约${dur(min)}。`, st_only: ({ e }) => `数据中，只有${exit(e)}有完整的电梯路线。`,
    st_clear: ({ s, d }) => `都营地铁的清单中，${s}站在${d}没有电梯停运。`, st_clear_note: "清单只包括计划内的日间停运。", st_closed: ({ s, d, a, b }) => `${d}，${s}站的电梯在${a}至${b}停运。`, st_blocked: ({ t }) => `数据显示，大约到${t}为止，这里的地面与站台之间没有电梯路线。`, st_open_way: ({ e }) => `您仍可以走${exit(e)}。`, st_cant_tell: "我们还不知道这里是否有其他电梯可用。请询问车站工作人员。",
    st_unknown: ({ mo }) => `都营地铁尚未公布${mo}的停运日期。`, st_which: "哪部电梯", st_onroute: "在车站的主要电梯路线上", st_offroute: "不在车站的主要电梯路线上", st_floors: ({ from, to }) => `楼层${from}至${to}`,
    st_next: ({ d, a, b }) => `清单中的下一次停运：${d}，${a}至${b}`, st_next_none: ({ mo }) => `这一天之后，到${mo}为止，清单中没有本站的停运。`, st_month: ({ mo }) => `本站${mo}的全部停运`, st_near: "车站附近的地点", st_plan: ({ s }) => `从${s}站开始安排行程`, st_save: "复制本站的链接", st_q: ({ s }) => `坐轮椅能使用${s}站吗？`,

    // ── I'm in Tokyo now ──
    now_h: "我附近的车站现况", now_where: "哪个车站？", now_locate: "查找最近的车站", now_private: "您的位置只留在这台设备上。", now_time: ({ t }) => `东京现在是${t}。`, now_near: ({ s, m, e }) => `最近的是${s}站：到${exit(e)}的电梯，直线距离${dist(m)}。`,
    now_ok: ({ e, min }) => `请从${exit(e)}进站，乘电梯到站台约需${dur(min)}。`, now_closed: ({ s, b, t }) => `您在${s}站需要的电梯停运到${b}。作业可能延迟，请按${t}才能使用来安排。`, now_closing: ({ s, a, t }) => `您在${s}站需要的电梯${a}开始停运，时间太近，不宜指望能用上。请等到${t}左右，或改用其他车站。`, now_else: ({ s, m }) => `可以试试${s}站，直线距离${dist(m)}。清单中那里现在没有停运。`, now_plan: "从这里安排今天剩下的时间", now_walk: "从这里不乘车就能到的地点", now_else_none: "附近没有找到其他大江户线车站。请向车站工作人员询问别的路线。",
    now_next: "您乘电梯能赶上的下几班列车", now_train: ({ t, s, n }) => `${t} 开往${s}方向，${n}号站台`, now_in: ({ min }) => `${dur(min)}后`, now_none: "今晚已经没有您乘电梯能赶上的列车。", now_first: ({ t }) => `明天首班车${t}发车。`,
    live: ({ t }) => `实时列车，${t}读取`, live_between: ({ s, s2 }) => `在${s}站和${s2}站之间`, live_at: ({ s }) => `在${s}站`, live_delay: ({ min }) => `晚点${min}分钟`, live_ok: "准点", live_note: "都营地铁只提供列车所在的车站或两站之间的区间，不提供准确位置。", timetable: "来自时刻表",

    // ── closures by date ──
    net_h: ({ mo }) => `${mo}都营地铁电梯停运`, net_h1: "您出行那天，东京哪些地铁电梯停运？", net_lead: "选择日期，有计划内日间停运的都营地铁车站会亮起。", net_day: ({ n, s, d }) => `${d}：${s}个车站的${n}部电梯停运`, net_zero: ({ d }) => `${d}：清单中没有日间停运`, net_month: ({ n, s, days, mo }) => `${mo}：${s}个车站共${n}次停运，涉及${days}天`, net_all: "全部线路", net_line: ({ line }) => `仅${line}`, net_list: "同样的日期，以列表显示", net_label: "都营地铁四条线路图。停运的车站在列表中也能看到。", net_scope: "都营地铁经营东京地铁中的4条线路。这里不含JR和东京Metro。", net_go: ({ s }) => `打开${s}站`, net_plan: "看看对一天的行程有什么影响",


    ab_help_h: "使用本站的辅助功能",
    ab_help: { steps: "“一步一步带我走”一次只显示一步，字体较大。如果设备允许，屏幕会保持常亮。", listen: "“朗读”会读出当前步骤。我们会请求设备使用已安装的语音。", staff: "在每个车站步骤中，都可以打开给工作人员看的卡片，上面用日语写着您的问题。", keys: "所有按钮都能用键盘操作，地图也有文字列表。", offline: "“保存供离线使用”会把本站和您看过的那部分地图留在设备上。", tested: "我们在一种浏览器中做了自动测试，并在一部iPhone和一部Android手机上手动检查过。我们没有测试所有的屏幕阅读器和手机。如果有什么用不了，请写信告诉我们。" },
    ab_photo_h: "照片", ab_photo: "所有照片都经过裁剪和缩小。",
    ab_src: {
      toei: "列车时刻和站内路线：东京都交通局、公共交通开放数据协议会，CC BY 4.0。经我们修改。",
      dates: "停运日期：都营地铁的开放数据表，CC BY 4.0。如果某个月份还没有收录在表中，我们会从都营地铁网站的日程表读取日期，这些日期不适用CC BY 4.0。",
      live: "实时列车：公共交通开放数据中心提供的都营地铁数据，CC BY 4.0。", door: "车厢和车门编号：依据都营地铁2020年3月的站台空隙图表。",
      streets: "地图、轨道和步行路线：© OpenStreetMap contributors，ODbL，地图瓦片来自Protomaps。", network: "部分步行路线的第二来源：日本国土交通省的步行空间网络数据，Public Data License 1.0。", height: "高度：日本国土地理院。经我们修改。",
      restroom: "卫生间及其照片：东京都福祉局，CC BY 4.0。经我们修改。", daredemo: "入口调查（Daredemo Tokyo）：东京都，CC BY 4.0。经我们修改。", lunch: "用餐地点：每一处都链接到说明能否进入的网页。其中一些来自东京都的无障碍餐厅名单（2024年3月），CC BY 4.0。经我们修改。", places: "地点：开放日期和时间于2026年12月29日至31日在官方网站上查阅。网站没有写明时间或日期的，我们会注明。", font: "字体：Radio Canada（The Radio-Canada Project）、Radio Canada Big（The Radio Canada Big Project）和Noto Sans（The Noto Project），SIL Open Font License。", software: "地图软件：MapLibre GL JS，BSD 3-Clause License。",
    },
    foot: "本应用的公共交通数据来自公共交通开放数据中心，以各运营公司提供的数据为基础。数据的准确性和完整性不作保证。有关本应用的问题，请不要联系各运营公司。", unofficial: "本站不是都营地铁（Toei）的官方服务。", fetched: ({ d }) => `数据截至${d}`,

    // ── card for station staff: the card is always Japanese, this is what it means ──
    card_btn: "给工作人员看的卡片", card_h: "请出示给车站工作人员", card_any: "请出示给酒店或商店的工作人员", taxi_btn: "路程较长：请人叫出租车的卡片", card_mean: "卡片上写的是", card_next: "换一张卡片", card_note: "卡片上的日语由机器翻译，并由会日语的人核对过。", card_reply_h: "工作人员可以点选回答", card_reply: { yes: "是", no: "否", come: "工作人员带您过去", wait: "请稍等" },
    card: { elevator: ({ s }) => `不好意思，我不能走楼梯。请问从地面进${s}站的电梯在哪里？`, exit: ({ e }) => `不好意思，我不能走楼梯。请告诉我去${exit(e)}的电梯在哪里。`, platform: ({ s, line }) => `不好意思，我要${onLine(line)}去${s}站。我不能走楼梯，请告诉我去对应站台的电梯在哪里。`, ramp: ({ s, line }) => `不好意思，我要${onLine(line)}去${s}站。上下车时，能请您帮我准备渡板吗？`, closed: "不好意思，这部电梯停运了。有没有不走楼梯、也不用扶梯的路线？", restroom: "不好意思，请问无障碍卫生间在哪里？", taxi: ({ p }) => `不好意思，能请您帮我叫一辆可以坐着轮椅上车的出租车吗？我要去${p}。` },

    // ── share, save, print ──
    share: "分享这天的行程", copy: "复制链接", copied: "链接已复制", copy_fail: "未能复制。链接在这里：", print: "打印", share_note: "链接只包含日期、地点和时间，不含您的个人信息。",
    print_h: ({ d, s }) => `${d}，从${s}站出发`, print_note: ({ d }) => `打印自tokyostepfree.com。停运日期核对于${d}。请留意车站的通知。`,

    // ── said by a screen reader, one message per change ──
    say: {
      ready: ({ d, n, b }) => `${d}的行程已就绪。${n}个地点，${b}返回。`, date: ({ d, why, b }) => `${d}。${why}${b}返回。`, moved: ({ p, i, of, b }) => `${p}现在排在第${i + 1}个，共${of}个。${b}返回。`,
      stay: ({ p, min, b }) => `在${p}停留${dur(min)}。${b}返回。`, removed: ({ p, n }) => `已移除${p}，还剩${n}个地点。`, added: ({ p, i, b }) => `已添加${p}，排在第${i + 1}个。${b}返回。`, swapped: ({ p, p2, b }) => `已用${p2}替换${p}。${b}返回。`, undone: "已撤销。", best: ({ b }) => `已改为最佳顺序。${b}返回。`,
      station: ({ s, state }) => `${s}站。${state}。`, closed_panel: "已关闭，回到您的行程。", found: ({ n }) => (n ? `${n}个结果` : "没有结果"), live: ({ n }) => `地图上有${n}趟实时列车。`,
    },

    // ── "Describe this map" ──
    dirs: ["北", "东北", "东", "东南", "南", "西南", "西", "西北"],
    desc: {
      open: ({ d, n, s, a, b }) => `这张地图显示您${d}在东京市中心的行程，共${n}个地点。您${a}从${s}站出发，${b}返回。`,
      line: "上方为北。大江户线是环绕市中心的环线，并有一条支线通往西北。",
      stop: ({ i, p, t, was, m, dir, s, m2, min }) => `第${i + 1}个地点是${p}，${t}至${was}。它在${i ? "上一个地点" : "出发地"}的${dir}面，直线距离${dist(m)}。使用的车站是${s}站。${m2 ? `从车站过去${dist(m2)}，约${dur(min)}。` : ""}`,
      closed: ({ s, a, b }) => `这一天停运的电梯：${s}，${a}至${b}。`, clear: "都营地铁的清单中，这一天本站使用的大江户线车站没有停运。", unknown: "这个月的停运日期尚未公布。", empty: "行程中还没有地点。地图显示大江户线和可以添加的地点。",
    },

    // ── page titles, descriptions and share text ──
    seo: {
      home: { title: "东京地铁不走楼梯：轮椅和婴儿车一日游", desc: "回答3个简单的问题，就能得到一份在地铁站内只乘电梯的东京一日行程。适合轮椅使用者和推婴儿车的家长，免费使用。", share: "不走楼梯，乘地铁游东京。回答3个简单的问题，就能得到一日行程。" },
      day: { title: ({ d }) => `我的东京电梯之旅，${d}`, desc: ({ places, a, b }) => `${list(places)}。${a}出发，${b}返回。`, share: ({ d, places }) => `我们${d}乘地铁电梯游东京：${list(places)}。` },
      station: { title: ({ s }) => `${s}站电梯：出口、站内图和停运日期`, desc: ({ s, e, n }) => `${s}站请走${exit(e)}，从地面到站台乘${n}部电梯。可查看站内路线和都营地铁停运电梯的日期。`, share: ({ s }) => `${s}站的电梯在哪里，什么时候停运。` },
      station_dates: { title: ({ s }) => `${s}站电梯停运日期`, desc: ({ s }) => `都营地铁计划停运${s}站电梯的日期，附时间、楼层和位置。选择日期即可查询。`, share: ({ s }) => `${s}站的电梯停运日期。` },
      closures: { title: ({ mo }) => `东京地铁电梯停运日期一览，${mo}`, desc: ({ mo }) => `${mo}都营地铁计划内的电梯停运：大江户线、浅草线、三田线和新宿线。选择日期，查看地图和停运时间。`, share: ({ n, s, mo }) => `${mo}东京${s}个地铁站共有${n}次电梯停运。可按日期查看。` },
      dev: { title: "东京电梯停运数据：免费GTFS-Realtime数据源", desc: "都营地铁计划内的电梯停运，提供GTFS-Realtime数据源和JSON，含英文和日文，无需密钥。", share: "都营地铁电梯停运的GTFS-Realtime数据源。" },
      about: { title: "关于Tokyo Step-Free：我们知道什么，不知道什么", desc: "电梯、列车和道路数据来自哪里，还缺少什么，以及我们如何判断一条路线不用走楼梯。", share: "Tokyo Step-Free知道什么，不知道什么。" },
    },

    // ── short answers under the map, in the words people search with ──
    qa_h: "简短解答",
    qa: {
      wheelchair: { q: "东京地铁可以坐轮椅吗？", a: ({ n }) => `都营地铁表示，旗下每个车站都有一条从地面到站台的电梯路线。我们提供${n}个大江户线车站的完整路线，并与停运日期核对。有些景点只有部分区域无台阶，我们会注明是哪些。` },
      stroller: { q: "东京地铁可以推婴儿车吗？", a: "请使用与轮椅相同的路线：全程乘电梯。这条路线在站内没有楼梯。" },
      where: { q: "哪个出口有电梯？", a: ({ n, of }) => `在这${of}个车站中，有${n}个在数据中只有一个出口有完整的电梯路线。点一个车站，我们就在地图上标出那个出口。` },
      closed: { q: "东京地铁的电梯什么时候停运？", a: ({ mo, a, b }) => `都营地铁会因检修和其他作业停运电梯，各站日期不同。${mo}，清单中的日间停运都在${a}至${b}。我们只掌握都营地铁的信息，不包括东京Metro和JR。` },
    },
};

/** The rest of the map page: small words between sentences, the station drawing, the network by date, the day drawing, the welcome picture and the live trains. */
export const X = {
  glue: { full: "。", sp: "", sep: "、", or: "或", colon: "：", to: (a, b) => `${a}至${b}`, span: (a, b) => `${a}-${b}`, min: (m) => `${m}分钟`, station: (s) => `${s}站`, on: (s, line) => `${line}的${s}` },
  /** An exit as a label, alone. */
  exit,
  cut: {
    title: (s, a, b) => `${s}站内部：${a}到${b}`, exit, platform: (p) => `${p}号站台`, street: "地面", gates: "检票口", elevator: "电梯",
    closed: "停运", closedAt: (h) => `${h}停运`, next: (s) => `下一站${s}`, endOfLine: "仅供下车", simple: "简化示意图，高度未按比例。",
    ride: (c) => `请乘${c.join("或")}号车厢：空隙最小`, noRide: "每个车门的空隙都较大，请询问工作人员。", below: "起点在地面以下", unknown: "地面到检票口：不详",
    s: { start: (e) => `从地面的${e}出发`, startBelow: (e, f) => `从${e}出发，位于${f}`, belowIn: "这里在地面以下。都营地铁的数据没有说明如何下到这里。", startPlat: (p) => `在${p}下车`, startGate: "从检票口出发",
      near: (m) => (m ? `距离约${m}米。` : "就在旁边。"), lift: (b, d) => `乘电梯${d}${b}`, liftClosed: (h) => `这部电梯${h ? `${h}` : ""}停运`, broken: (a, b) => `它从${a}通往${b}。不走楼梯的路线在这里中断。`, gate: "通过检票口",
      endStreet: (e) => `您已到达地面的${e}`, endBelow: (e, f) => `您已到达${e}，位于${f}`, belowOut: "这里在地面以下。都营地铁的数据没有说明如何从这里上到地面。", endPlat: (p) => `在${p}上车`, liftCar: (c) => `电梯离${c}号车厢最近。` },
    down: "下到", up: "上到", floor: (f) => String(f).replace(/^(B\d+)$/, "$1层"), Floor: (f) => String(f).replace(/^(B\d+)$/, "$1层"), streetLevel: "地面", begin: "起点", same: (p, n) => `${p}（${n}）使用同一部电梯。`, own: (p, n) => `${p}（${n}）使用另一部电梯，这张图上没有画出。`,
    doors: (c, d) => `${c}与列车空隙最小的位置：${d}。据都营地铁2020年3月的图表，那里的高低差不超过3厘米，空隙不超过7厘米。`, door, noDoors: (c) => `${c}没有车门达到都营地铁的目标，即高低差3厘米、空隙7厘米（2020年3月的图表）。上车前请询问工作人员。`, lift: (c, p) => `${p}的电梯离${c}号车厢最近。`,
    others: (l) => `其他出口，数据中没有电梯路线：${l}。`, alt: (l) => `其他有电梯路线的出口：${l}。`, or: "或", and: "、", unlisted: "您的路线用到一部不在都营地铁清单中的电梯，所以不知道它何时停运。",
    twins: (e, m) => `${e}在地面有不止一个出入口。电梯离楼梯${m}米。`, noWay: "都营地铁的数据中，这里从地面到检票口没有不走楼梯的路线。请询问工作人员，或改用其他车站。", listed: "都营地铁的电梯清单中，A1出口（Maynds Tower）确有一部电梯下到检票口，但路线数据没有把它与检票口连起来。",
  },
  net: { all: m => `${m}全月`, play: "播放整月", stop: "停止", months: "月份", days: "日期", none: "清单中没有停运",
    day: (d, n, of) => n ? `${d}：都营地铁清单的${of}个车站中，有${n}个有电梯停运` : `${d}：都营地铁清单中没有计划内的电梯停运`,
    month: (d, c, n, k, of) => `${d}：都营地铁清单的${of}个车站中，有${n}个计划停运电梯，共${c}次，涉及${k}天`,
    unknown: d => `${d}：日期尚未公布`, unknownLong: "都营地铁逐月公布电梯检修日期。公布之前，我们无法知道哪些车站受影响。",
    when: h => `${h}停运。都营地铁提醒，作业可能延迟，日期也可能更改。`,
    main: "在车站的官方无台阶路线上", other: "其他电梯", unsure: "未说明是否在官方无台阶路线上",
    key: ["清单中没有停运", "停运，在官方无台阶路线上", "停运，其他电梯或未说明", "不在都营地铁清单中，停运情况不详"], keyMonth: "有停运的天数", list: "有电梯停运的车站", listMonth: "停运天数最多的车站",
    table: m => `以表格查看${m}的全部停运`, cols: ["日期", "车站", "线路", "电梯", "时间"], station: (n, l) => `${n}（${l}）`, count: (c, m) => `${m}个车站中的${c}个`, dark: () => "个车站\n有电梯停运",
    times: n => `${n}天`, elevators: n => `${n}部电梯`, open: "清单中没有停运", notIn: (o) => o.what === "elevators" ? `不在都营地铁清单中，电梯由${rail(o.en)}管理` : `不在都营地铁清单中，车站由${rail(o.en)}管理`, nd: "日期未公布", week: ["一", "二", "三", "四", "五", "六", "日"], notMap: "示意图，未按比例，不是官方线路图。两条线路共用的车站按线路各算一次，与都营地铁的车站编号一致。", alt: "都营地铁四条线路的示意图。", unpub: "日期\n尚未公布" },
  depth: { closed: "电梯停运", lunch: "午餐", start_at: "出发", back: "返回", lift: "电梯", ride: (m) => `乘车${m}分钟`, till: (a, b) => `${a}至${b}`, start: ({ t, s }) => `${t}，从${s}站出发之前`, eat: ({ t, p }) => `${t}，在${p}附近用午餐`, past: ({ s }) => `，经过电梯停运的${s}站`,
    stop: ({ i, a, b, p }) => `${i}. ${p}，${a}至${b}`, shut: ({ s, a, b }) => `${s}站，电梯${a}至${b}停运。您乘车经过这里。`, group: "您的一天，地上与地下" },
  hero: { net: "次电梯计划停运", street: "地面", platform: "站台", shut: "停运", open: "运行", day: "您的行程", good: "新行程可行", a: "东京塔", b: "新宿御苑", alt: "示意图：从地面到站台的路线因电梯停运而中断，于是行程改变顺序，先去新宿御苑，再去东京塔。这样您到达时电梯在运行，您就能乘上列车。",
    places: ["电梯停运时", "Tokyo City View观景台", "滨离宫恩赐庭园", "增上寺", "上野公园不忍池"] },
  live: {
    off: "现在无法取得实时列车位置。行程使用时刻表。", none: "大江户线现在没有列车运行。",
    say: ({ dest, a, b, m }) => `${dest ? `开往${dest}` : "未提供目的地"}：${b ? `在${a}和${b}之间` : `在${a}`}${m ? `，晚点约${m}分钟` : m === 0 ? "，准点" : ""}`,
    summary: ({ n, late, worst, dumb, t }) => `大江户线有${n}趟列车运行${late ? `，${late}趟晚点（最多${worst}分钟）` : dumb ? "" : "，没有晚点"}${dumb ? `，${dumb < n ? `其中${dumb}趟` : ""}未提供晚点信息` : ""}。东京时间${t}读取`,
  },
};
