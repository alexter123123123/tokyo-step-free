// 지도 페이지의 문구. 기계 번역이며 아직 사람이 확인하지 않았습니다.
// Helpers for Korean: particles depend on whether the word before them ends in a consonant.
/** 0: ends in a vowel · 8: ends in ㄹ · other: ends in another consonant. A bracket at the end is not read. */
const tail = (w) => {
  const c = String(w).replace(/\s*\([^)]*\)\s*$/, "").replace(/[^\p{L}\p{N}]+$/u, "").at(-1) ?? "";
  if (/[가-힣]/.test(c)) return (c.charCodeAt(0) - 0xac00) % 28;
  if (/\d/.test(c)) return [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][c];
  return /[lL]/.test(c) ? 8 : /[mnMN]/.test(c) ? 4 : 0;
};
const eun = (w) => w + (tail(w) ? "은" : "는"), i_ = (w) => w + (tail(w) ? "이" : "가"), eul = (w) => w + (tail(w) ? "을" : "를"), ro = (w) => w + (tail(w) && tail(w) !== 8 ? "으로" : "로");
/** "3곳", "2대", "5개 역": a number and its counter. */
const s_ = (n, unit) => `${n}${unit}`;
const NTH = ["첫", "두", "세", "네", "다섯"], nth = (i) => (NTH[i] ? `${NTH[i]} 번째` : `${i + 1}번째`);
const distKo = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`);
const durKo = (x) => (x < 60 ? `${x}분` : `${Math.floor(x / 60)}시간${x % 60 ? ` ${x % 60}분` : ""}`);
const list = (xs, or) => xs.join(or === "or" ? " 또는 " : ", ");
/** An exit inside a sentence. Only two exits have names: 中之橋口 (Nakanohashi) and 赤羽橋口 (Akabanebashi); the others are codes such as A6, 1, A3b. */
const exitKo = (e) => (/^\d+$/.test(e) ? `${e}번 출구` : e === "中之橋口" ? "나카노하시 출구" : e === "赤羽橋口" ? "아카바네바시 출구" : `${e} 출구`);
const floorKo = (f) => String(f).replace(/^B(\d+)F?$/, "지하 $1층").replace(/^(\d+)F$/, "$1층");
const shutKo = ({ s, a, b }, who = "") => `${who}${s}역의 엘리베이터는 ${a}부터 ${b}까지 운행이 중단됩니다.`;
const onKo = (l) => (T.st_line[l] ? `${ro(T.st_line[l])} ` : "");
export { s_, durKo, list, exitKo, eun, i_, eul, ro };

export const T = {
    // ── frame ──
    brand: "Tokyo Step-Free", tagline: "엘리베이터로 다니는 도쿄", skip: "지도와 일정으로 건너뛰기", lang_label: "언어(Language)", nav: "주 메뉴",
    nav_day: "내 일정", nav_now: "지금 내 주변 역", nav_station: "역 확인하기", nav_closures: "날짜별 운행 중단", nav_dev: "오픈데이터", nav_about: "사이트 소개",
    mt: "이 사이트의 한국어판은 기계 번역입니다.",
    noscript: "이 페이지는 사용 중인 기기에서 일정을 만들기 때문에 JavaScript가 필요합니다. 운행이 중단되는 엘리베이터는 '날짜별 운행 중단' 페이지에서도 볼 수 있습니다.",

    // ── first screen ──
    h1: "엘리베이터가 멈추는 날에도 도쿄를 둘러보세요", why1: "도쿄에서는 엘리베이터 하나가 멈추면 승강장에서 더 나아가지 못할 수 있습니다.",
    lead: "날짜와 가고 싶은 곳을 알려 주세요. 하루 일정을 짜고, 그날 운행이 중단되는 엘리베이터가 있으면 일정을 바꿔 드립니다.",
    scope: "이 일정은 오에도선(센소지에 갈 때는 아사쿠사선도)을 이용하며, 역에서 오르내릴 때는 엘리베이터만 이용합니다.",
    day_h: ({ d }) => `${d} 일정`,
    sum: ({ n, a, b }) => `${s_(n, "곳")}, ${a} 출발, ${b} 복귀`,
    facts: ({ n, m }) => `엘리베이터 ${s_(n, "회")} 이용, 길에서 ${distKo(m)} 이동`,
    try_day: ({ d }) => `엘리베이터가 멈추는 날은? ${d} 보기`, back_day: ({ d }) => `${ro(d)} 돌아가기`, day_before: "전날 일정 보기",
    sample: "예시 일정입니다. 모든 내용을 바꿀 수 있습니다.",

    // ── the setup window ──
    who: "휠체어 이용자와 유모차를 이용하는 부모를 위한 사이트입니다. 간단한 질문 3개에 답하면 지하철에서 엘리베이터만 이용하는 하루 일정을 만들어 드립니다.",
    ask: {
      plan: "일정 만들기", example: "예시 보기", wait: "잠시만 기다려 주세요", up: "다음 장소", down: "이전 장소", cant: ({ d }) => `${d}에는 선택할 수 없습니다`, steps: { day: "날짜", see: "가고 싶은 곳", stay: "숙소 위치" },
      n: ({ n, of }) => `질문 ${n}/${of}`, back: "이전", next: "다음", show: "내 일정 보기", close: "이 창 닫기",
      day_h: "언제 가시나요?", day_tip: ({ a, b }) => `${a}부터 ${b}까지 원하는 날을 선택할 수 있습니다.`, cal: { prev: "이전 달", next: "다음 달", month: "월" },
      unknown: ({ mo }) => `${mo}에 어떤 엘리베이터의 운행이 중단되는지 지하철 운영사가 아직 발표하지 않았습니다. 지금 일정을 만들 수 있지만, 여행이 가까워지면 다시 확인하세요.`,
      see_h: "어디에 가고 싶으세요?", see_tip: "1~5곳을 누르세요. 가장 좋은 순서로 정리해 드립니다.", pick_me: "대신 골라 주세요", picked: ({ p }) => `골라 드린 곳: ${p}. '다음'을 누르거나 바꾸세요.`, pick_none: "그 날짜에 이용할 수 있는 추천 일정이 없습니다. 가고 싶은 곳을 직접 눌러 주세요.",
      count0: "아직 선택하지 않았습니다. 1~5곳을 고르세요.", count: ({ n, places }) => `${n}곳 선택(최대 5곳): ${list(places)}`, full: "하루 최대인 5곳을 모두 골랐습니다. 먼저 한 곳을 선택 해제하세요.",
      filter: "보기", free: "단차 없는 곳만", all: "모든 종류", show_all: ({ n }) => `${n}곳 모두 보기`, show_more: ({ n }) => `단차가 있거나 확인되지 않은 곳까지 ${n}곳 모두 보기`, no_free: "이 종류에는 단차 없이 들어갈 수 있다고 확인된 곳이 없습니다.", missing: "도쿄 스카이트리나 시부야를 찾으시나요? 이 사이트에는 없습니다. 오에도선과, 센소지에 가는 아사쿠사선 구간만으로 일정을 짜기 때문입니다.", missing_link: "날짜별로 보는 Toei 모든 역의 엘리베이터", missing_url: "/ko/closures/", drop: ({ p }) => `${p} 빼기`, groups: { view: "전망", green: "정원·공원", temple: "절·신사", museum: "박물관·미술관·궁전", shop: "쇼핑·음식" },
      acc: { "step-free": "단차 없이 입장", partly: "일부만 단차 없음", "not-checked": "단차 없는 입구 미확인" }, near: { akabanebashi: "도쿄 타워", "aoyama-itchome": "아오야마", "azabu-juban": "아자부", daimon: "하마마쓰초", "higashi-shinjuku": "신주쿠 동쪽", "kokuritsu-kyogijo": "국립경기장, 센다가야", roppongi: "롯폰기", "shinjuku-nishiguchi": "신주쿠 북서쪽", tochomae: "신주쿠 서쪽, 도쿄도청", "ueno-okachimachi": "우에노", yoyogi: "요요기, 신주쿠 남쪽" }, shut: ({ d }) => `${d}에는 열지 않음`,
      stay_h: "숙소가 어디인가요?", stay_tip: "숙소에서 가장 가까운 역을 고르세요. 그 역에서 출발해 그 역으로 돌아옵니다.", hotel: { open: "지도에서 숙소를 눌러 찾기", tip: "지도를 움직여 숙소 위치를 누르세요. 이 사이트에서 다루는 역 중 가장 가까운 역을 골라 드립니다.", map: "도쿄 지도. 화살표 키로 움직이고 Enter를 누르면 지도 가운데 지점이 선택됩니다.", zin: "확대", zout: "축소", keep: "누른 위치는 기기 안에만 남습니다. 저장하거나 전송하지 않습니다.", near: ({ s, e, m }) => `가장 가까운 역: ${s}역. ${exitKo(e)} 엘리베이터까지 직선거리로 약 ${distKo(m)}입니다. 실제 길은 더 깁니다.`, far: "거리가 멉니다. 다른 노선의 역이 더 가까울 수 있습니다.", fail: "지도를 불러오지 못했습니다. 아래에서 역을 고르세요." }, dont: "아직 모르겠어요", dont_more: ({ s }) => `그러면 ${s}역에서 출발합니다. 나중에 바꿀 수 있습니다.`,
      closed: ({ a, b }) => `그날 ${a}~${b} 엘리베이터 운행 중단`, time: "몇 시에 출발하시겠어요?", slow: "시간이 더 필요해요", slow_note: "이동 속도를 더 느리게 잡고, 운행 중단 30분 전부터는 그 엘리베이터를 쓰지 않도록 계획합니다.", ramp: "열차 탈 때 경사판이 필요해요", ramp_note: "열차를 탈 때마다 10분을 더합니다. Toei의 안내가 아니라 저희가 추정한 시간입니다.", gentle: "가파른 길 피하기(8% 초과)", gentle_note: "높이 데이터가 있는 길만 확인할 수 있습니다.", gentle_out: ({ places }) => `다음 장소는 빠집니다: ${list(places)}. 저희가 아는 길에는 모두 8%보다 가파른 구간이 있습니다.`, steep: "가는 길 일부가 8%보다 가파름",
      weekdays: ({ mo }) => `${mo} Toei 목록의 운행 중단은 모두 평일입니다.`, no_shinjuku: "신주쿠역 근처에 묵으시나요? 신주쿠역의 엘리베이터 이동 순서는 아직 없습니다. 도초마에역과 신주쿠니시구치역이 가깝습니다.",
      need_day: "먼저 날짜를 골라 주세요.", day_range: ({ a, b }) => `${a}부터 ${b}까지의 날짜를 골라 주세요.`, need_place: "한 곳 이상 고르거나 '대신 골라 주세요'를 누르세요.",
    },
    trip: { own: ({ d, places, s }) => `${d} 내 여행: ${list(places)}. ${s}역에서 출발합니다.`, example: ({ d, places, s }) => `${d} 예시 여행: ${list(places)}. ${s}역에서 출발합니다.`, shared: ({ d, places, s }) => `공유받은 ${d} 여행: ${list(places)}. ${s}역에서 출발합니다.` },
    photo: "사진:", photo_cut: "일부를 잘라 냈습니다.", redo_short: "바꾸기", more_notes: ({ n }) => `+${n}개 더`, notes_show: "자세히 보기", notes_hide: "자세한 내용 숨기기", full_map: "전체 화면", full_close: "지도 닫기", say_full: ({ on }) => (on ? "지도가 화면 전체에 표시됩니다." : "지도가 다시 작아졌습니다."), around: ({ s }) => `${s}역의 운행 중단 엘리베이터를 피했습니다`, guide: {
      start: "길 안내 시작", start_note: ({ n }) => `그림, 지도, 음성이 있는 ${n}단계 안내`, print_busy: "인쇄할 페이지를 준비하고 있습니다", say_staff: "역 직원에게 보여 주기", say_shut: "도착했는데 엘리베이터가 멈춰 있다면", say_wc: "화장실이 필요하다면", n: ({ n, of }) => `${of}단계 중 ${n}단계`, finish: "마치기", listen: "듣기", stop: "멈추기", hint: "소리가 나지 않나요? 음량과 무음 스위치를 확인하세요.", none: "이 기기에는 한국어 음성이 저장되어 있지 않습니다.", silent: "소리가 나지 않았습니다. 음량과 무음 스위치를 확인한 뒤 '듣기'를 다시 누르세요.",
      awake: "화면이 꺼지지 않습니다.", staff: "직원에게 보여 주기", shut: "엘리베이터가 멈춰 있어요", shut_h: "엘리베이터가 멈춰 있다면", shut_note: "저희는 예정된 운행 중단만 알 수 있고, 고장은 알 수 없습니다.", other: ({ s, m }) => `엘리베이터 경로가 있는 다른 역: ${s}역, 직선거리로 약 ${distKo(m)}. 그 역의 상황도 확인하세요.`, again: ({ s }) => `${s}역에서 다시 계획하기`, wc: "가장 가까운 장애인 화장실", shut_ask: "계단 없이 갈 수 있는 길을 직원에게 물어보세요", end: "돌아왔습니다. 이 일정의 엘리베이터는 모두 이용했습니다.", where_q: "지금 지상에 있나요, 승강장에 있나요?", where_street: "지상에 있어요", where_platform: "승강장에 있어요",
      on_platform: ({ p }) => `${p}번 승강장에 있다면`, escape: ({ t, p, s, a }) => `${p}번 승강장에서 ${t}에 출발하는 열차를 타고 ${s}역으로 가세요. ${a}에 도착하며, 그 시각 그 역의 엘리베이터에는 운행 중단 예정이 없습니다.`, escape_unk: ({ t, p, s, a }) => `타기 전에 직원에게 물어보세요. Toei가 이달의 운행 중단 일정을 아직 발표하지 않았습니다. ${p}번 승강장에서 ${t}에 출발하는 열차를 타면 엘리베이터로 나갈 수 있는 ${s}역에 ${a}에 도착합니다.`, escape_none: "이 승강장에서, 엘리베이터가 운행 중이라고 알 수 있는 역으로 가는 열차를 찾지 못했습니다. 직원 곁에 계세요.", escape_first: "먼저 직원에게 카드를 보여 주세요. 다른 엘리베이터가 있을 수도 있습니다.",
      toei_call: "오늘 이동에 관한 문의: Toei 고객 센터, 매일 9:00~20:00.", toei_ja: "일본어", toei_en: "영어 및 기타 언어", ours: "이 앱에 관한 문의는 Toei가 아니라 저희에게 보내 주세요.",
      keep_h: "이 일정을 휴대전화에 저장할까요?", keep: "역 깊은 곳에서는 신호가 끊길 수 있습니다.",
      train: ({ a, b, n, s }) => `${n}번 승강장에서 ${a} 열차를 타세요. ${b}에 ${s}역에서 내리세요.`, down: ({ n, p }) => `${n > 1 ? `엘리베이터 ${n}대를 차례로 타고` : "엘리베이터를 타고"} ${p}번 승강장으로 가세요.`, up: ({ n }) => `${n > 1 ? `엘리베이터 ${n}대를 차례로 타고` : "엘리베이터를 타고"} 지상으로 가세요.`, car: "경사판이 필요하면 직원에게 요청하세요.", board: "열차 타기", stay: ({ a, b }) => `이곳에 ${a}부터 ${b}까지 머뭅니다.`, change: ({ t, n }) => `${t}에 ${n}번 승강장으로 이동해 갈아타세요.`,
      show: "보여 주기", again_: "다시 재생", front: "맨 앞", ground: "길의 높낮이", updown: ({ up, down }) => `오르막 ${up}m, 내리막 ${down}m`, toward_: ({ p }) => `${ro(p)} 가는 길`, wc_one: "근처 장애인 화장실", board2: "두 번째 열차 타기", lift_there: "내리는 곳의 엘리베이터",
      f: { far: "거리", time: "소요 시간", steep: "최대 경사", leaves: "출발", platform: "승강장", arrives: "도착", go_in: "역 입장 시각", lifts: "엘리베이터", outside: "지상 도착", from: "내리는 승강장", to: "타는 승강장", until: "떠날 시각", open: "이용 시간", fee: "성인 요금" },
      toward: ({ p, s }) => (s ? `${p}번 승강장. 다음 역: ${s}` : `${p}번 승강장`), get_in: ({ c, d }) => `${c}호차 ${d}번 문`, train_alt: ({ c, d }) => (c ? `8량 열차. ${c}호차 ${d}번 문이 표시되어 있습니다.` : "8량 열차."), map_alt: ({ a, b }) => `${a}에서 ${b}까지 가는 길 지도. 같은 길을 아래에 글로 설명합니다.`,
      door: ({ c, d }) => `${c}호차 ${d}번 문에서 기다리세요. Toei의 2020년 3월 자료에 따르면 이곳은 단차가 3cm 이하, 간격이 7cm 이하입니다.`, no_door: "Toei의 2020년 3월 자료에 따르면 이곳은 모든 문에서 단차나 간격이 더 큽니다. 열차가 오기 전에 직원에게 경사판을 요청하세요.",
      lift_at: ({ list: xs, s }) => `${s}역의 엘리베이터는 ${[...new Set(xs.map((x) => x[0]))].map((c) => `${c}호차`).join(" 또는 ")}에서 가장 가깝습니다.`, next_stop: "다음 역에서 내리세요.", stops: ({ n, s }) => `${n}번째 역에서 내리세요. 바로 전 역은 ${s}역입니다.`,
      dirs: { N: "북쪽", NE: "북동쪽", E: "동쪽", SE: "남동쪽", S: "남쪽", SW: "남서쪽", W: "서쪽", NW: "북서쪽" }, head: ({ d, m }) => `${ro(d)} ${distKo(m)} 이동`, turn: ({ k, m }) => `${k === "left" ? "왼쪽" : "오른쪽"}으로 돌아 ${distKo(m)} 이동`, then_map: ({ m }) => `그다음 지도의 선을 따라 ${distKo(m)} 이동`,
      change_far: ({ s, line, n }) => `${s}역에서 갈아타기: ${line} ${n}번 승강장으로 이동`, change_far_say: ({ t, s, line, n, min }) => `${s}역에 ${t}에 도착합니다. ${eun(line)} ${n}번 승강장에서 출발합니다. 약 ${durKo(min)} 걸린다고 보세요.`, far_in: ({ e, p }) => `${exitKo(e)} 엘리베이터를 타고 개찰구로 내려가세요. 개찰구를 지나 엘리베이터를 타고 ${p}번 승강장으로 가세요.`, far_out: ({ e }) => `승강장에서 엘리베이터를 타고 개찰구로 올라가세요. 개찰구를 지나 엘리베이터를 타고 ${exitKo(e)}로 가세요.`, far_guess: "이 엘리베이터들은 Toei 목록에 있습니다. Toei가 이곳의 역 안 경로를 공개하지 않기 때문에 시간은 저희가 추정한 것입니다.", train_a: ({ a, b, n, s }) => `아사쿠사선 열차는 ${n}번 승강장에서 ${a}에 출발해 ${s}역에 ${b}에 도착합니다.`, car_a: "이 열차의 문에 관한 데이터는 없습니다. 어느 칸의 간격이 가장 좁은지 직원에게 물어보거나 경사판을 요청하세요.",
      change_h: ({ n }) => `도초마에역에서 갈아타기: ${n}번 승강장으로 이동`, change_lift: ({ n, m }) => `${n > 1 ? `엘리베이터 ${n}대를 차례로` : "엘리베이터를"} 타고 다른 승강장으로 가세요. 모두 약 ${distKo(m)}입니다.`, change_flat: ({ m }) => `같은 층에 있으며 약 ${distKo(m)} 떨어져 있습니다. 엘리베이터를 탈 필요가 없습니다.`, change_stay: "이 승강장에서 다음 열차를 기다리세요.", off_at: ({ p }) => `${p}번 승강장에서 내리기`, on_at: ({ p, s }) => `${p}번 승강장에서 기다리기${s ? `. 다음 역: ${s}` : ""}`, lift_to: ({ f, up }) => `엘리베이터를 타고 ${ro(floorKo(f))} ${up ? "올라가기" : "내려가기"}`, plat: ({ p }) => `${p}번 승강장`, change_alt: ({ a, b }) => `${a}번 승강장에서 ${b}번 승강장으로 가는 길 그림. 같은 길을 아래에 글로 설명합니다.`, away: ({ m }) => `약 ${distKo(m)} 떨어져 있습니다.`,
      shut_day: ({ w, a, b }) => `그날 운행 중단: ${w}, ${a}~${b}. 일정은 이 시간을 피해 짰습니다.`, last_in: ({ t }) => `마지막 입장 ${t}.`,
    },
    offline_save: { save: "오프라인용으로 저장", busy: "저장 중", done: ({ d }) => `저장했습니다. 인터넷 없이도 열립니다. 운행 중단 확인일: ${d}. 실시간 열차를 보려면 인터넷 연결이 필요합니다.`, fail: "저장하지 못했습니다. 연결을 확인하고 다시 시도하세요." },
    trip_tip: "장소를 누르면 순서를 옮기거나 뺄 수 있습니다.", kind: { own: "내 여행", example: "예시 일정", shared: "공유된 일정" }, redo: "답변 바꾸기", clear: "지우고 내 일정 만들기", under: "단계별 하루 일정",

    // ── date strip ──
    strip_h: "날짜 고르기", strip_hint: "날짜 아래 표시는 엘리베이터 운행 중단으로 일정이 어떻게 달라지는지 보여 줍니다.", strip_prev: "이전 날짜", strip_next: "다음 날짜", strip_other: "다른 날짜", today: "오늘", tomorrow: "내일",
    strip: { same: "그대로", moved: "일정 변경", lost: "못 가는 곳 있음", unknown: "아직 모름", "closed-day": "쉬는 곳 있음" },
    strip_say: { unknown_month: "운행 중단 날짜가 아직 발표되지 않았습니다.",
      same: ({ d }) => `${d}. 일정이 그대로입니다.`, moved: ({ d }) => `${d}. 엘리베이터 운행 중단으로 일정이 바뀝니다.`, lost: ({ d }) => `${d}. 엘리베이터 운행 중단으로 한 곳이 일정에서 빠집니다.`,
      unknown: ({ d }) => `${d}. 운행 중단 날짜가 아직 발표되지 않았습니다.`, "closed-day": ({ d }) => `${d}. 고른 곳 중 한 곳이 열지 않습니다.`,
    },
    strip_busy: "다른 날짜를 확인하고 있습니다",

    // ── what the date did: one sentence, always beside the map ──
    ok_lifts: ({ n, t }) => `가능한 일정입니다. ${n > 2 ? `${n}곳 모두 방문하고, ` : n > 1 ? "두 곳 모두 방문하고, " : ""}엘리베이터만 이용해 ${t}에 돌아옵니다.`, ok_day: ({ n, t }) => `가능한 일정입니다. ${n > 2 ? `${n}곳 모두 방문하고 ` : n > 1 ? "두 곳 모두 방문하고 " : ""}${t}에 돌아옵니다.`,
    ok_part: ({ n, of, t }) => `${n < of ? `${of}곳 중 ${n}곳에 갈 수 있고` : n > 1 ? `${n === 2 ? "두" : n}${n === 2 ? " " : ""}곳 모두 갈 수 있고` : "이곳에 갈 수 있고"}, ${t}에 돌아옵니다.`, steep_sum: ({ p, pct }) => `${p} 가는 길이 가파름: 최대 ${pct}%`, steep_btn: "피하기", steep_did: "8%보다 가파른 길을 뺐습니다.", no_mark: "날짜 아래에 표시가 없으면, 목록에 있는 운행 중단이 일정에 영향을 주지 않습니다.", unknown_short: "운행 중단 날짜 미발표", ok_far: ({ m, min }) => `길에서 오래 이동하는 구간이 있습니다: ${distKo(m)}, 약 ${durKo(min)}.`,
    status: {
      same: "Toei 목록에는 이날 가는 길에 운행 중단이 없습니다.", moved: "엘리베이터 운행 중단에 맞춰 일정을 바꿨습니다.", lost: "한 곳은 이날 일정에 들어가지 않습니다.",
      unknown: ({ mo }) => `Toei가 ${mo}의 운행 중단 일정을 아직 발표하지 않았습니다. 계획상으로는 갈 수 있는 경로지만, 여행이 가까워지면 다시 확인하세요.`,
      "closed-day": ({ p, d }) => `${eun(p)} ${d}에 쉽니다.`,
    },
    // Cause first (at_*); then what we did (we_*, ends in "…해서") and what that means (so_*, starts with a comma).
    why: {
      at_place: (o) => shutKo(o, `${o.p}에 갈 때 이용하는 `), at_home: (o) => shutKo(o, "출발하고 돌아오는 "), at_other: (o) => shutKo(o),
      we_last: ({ p }) => `${eul(p)} 마지막 순서로 정해서`, we_order: ({ p, j }) => `${eul(p)} ${nth(j)} 순서로 정해서`, we_time: ({ p, t }) => `${p} 방문을 ${t}에 맞춰서`, we_station: ({ p, s2 }) => `${p}에 갈 때 ${s2}역을 이용하도록 해서`, we_exit: ({ e }) => `다른 엘리베이터가 있는 ${exitKo(e)}로 나가도록 해서`, we_trains: "그 시간을 피해 열차를 골라서",
      so_after: () => ", 운행이 다시 시작된 뒤에 도착합니다.", so_before: () => ", 운행이 중단되기 전에 떠납니다.", so_clear: () => ", 그 시간에는 그 엘리베이터가 필요하지 않습니다.",
      dropped: ({ p }) => `${eun(p)} 그 시간을 피해서 넣을 수 없습니다. 다른 곳으로 바꾸거나 다른 날짜를 골라 보세요.`,
      long: ({ s }) => `${s}역의 엘리베이터 한 대가 장기 공사로 운행이 중단되었으며, 끝나는 날짜는 나와 있지 않습니다. 이 역을 피해 계획합니다.`,
      unmatched: ({ s }) => `Toei 목록에 있는 ${s}역의 운행 중단 엘리베이터를 역 데이터에서 찾을 수 없습니다. 안전을 위해 그 시간에는 역 전체를 이용할 수 없는 것으로 봅니다.`,
    },
    margin: ({ b, t }) => `Toei는 작업이 ${b} 이후까지 이어질 수 있다고 안내합니다. 그래서 ${t}까지는 이 엘리베이터를 이용하지 않습니다. 열차가 늦을 때를 대비해, 운행이 중단되기 15분 전부터도 이용하지 않습니다.`,
    proof: "Toei의 원본 목록 보기", checked: ({ d }) => `Toei 목록을 마지막으로 확인한 날: ${d}.`,
    planned_only: "예정된 운행 중단입니다. 당일 고장은 목록에 없으니 역의 안내문을 확인하세요.",
    ghost: "점선: 마지막으로 바꾸기 전의 경로.",
    what_changed: "바뀐 내용 보기", pin_shut: ({ a, b }) => `${a}~${b} 운행 중단`, extra_time: "시간 여유를 더 둔 일정입니다. 더 천천히 이동하고, 엘리베이터 운행이 중단되기 30분 전에 떠납니다.", ramp_time: "경사판을 위해 열차를 탈 때마다 10분을 더한 일정입니다. Toei의 안내가 아니라 저희가 추정한 시간입니다.", both_h: "왜 이 순서인가요?", col_open: "모든 엘리베이터가 운행한다면", col_day: ({ d }) => `${d} 일정`, toei: "Toei는 이 지하철 노선의 운영사입니다.", moved_tag: "순서 변경", new_tag: "새로 추가", lost_tag: "이날 제외",

    // ── map ──
    map_label: "하루 일정 지도. 같은 일정이 목록에 글로 나와 있습니다.", zoom_in: "확대", zoom_out: "축소", whole_day: "하루 전체 보기", map_two: "지도는 두 손가락으로 움직이세요",
    // ── the map page: short forms for signs, pins and buttons ──
    menu: "메뉴", list_btn: "길 안내 보기", map_btn: "지도", to_exit: ({ e }) => `${exitKo(e)} 엘리베이터`, home_not: ({ t, was }) => `${t} 복귀(변경 전 ${was})`, home_at: ({ t }) => `${t} 복귀`, t_not: ({ t, was }) => `${t}(변경 전 ${was})`,
    strip_tag: { moved: "운행 중단 피함", lost: "한 곳 빠짐", unknown: "모름", "closed-day": "쉬는 곳 있음" },
    did: { moved: ({ p, i, of }) => `${i_(p)} 이제 ${of}곳 중 ${nth(i)}입니다.`, stay: ({ p, min }) => `${p}에 ${durKo(min)} 머뭅니다.`, removed: ({ p }) => `${eul(p)} 일정에서 뺐습니다.`, added: ({ p, i }) => `${eul(p)} ${nth(i)} 방문지로 넣었습니다.`, swapped: ({ p, p2 }) => `${p} 대신 ${eul(p2)} 넣었습니다.`, best: "저희가 찾은 가장 좋은 순서입니다.", start: ({ t, s }) => `${s}역에서 ${t}에 출발합니다.` },
    climb_none: "이 길은 높이 데이터에 빈 곳이 있어 얼마나 가파른지 알 수 없습니다.", entrance: ({ p }) => `이 길이 끝나는 곳: ${p}.`, entrance_unsure: "이 입구는 확인하지 못했습니다. 가기 전에 문의하세요.", crossings: ({ n }) => `길 건너기 ${s_(n, "회")}`, street_lifts: ({ n }) => `길 중간의 엘리베이터 ${s_(n, "대")}`, steep_key: "가파른 구간: 줄무늬는 5% 초과, 촘촘한 줄무늬는 8% 초과",
    poor: ({ min }) => `다만 아무 일정이 없는 시간이 ${durKo(min)} 생깁니다.`, poor_late: ({ t }) => `다른 순서로 가면 ${t}에 돌아옵니다.`, cant_add: ({ p }) => `${eun(p)} 다른 장소들과 함께 넣을 수 없습니다.`, instead: ({ p, t }) => `${p} 대신, ${t} 복귀`, today_from: ({ t }) => `이미 시간이 지나서 ${t}부터 시작합니다.`,
    wc_h: "가까운 장애인 화장실", wc_trains: "열차 운행 시간에 이용 가능", st_closures: "이 역의 엘리베이터 운행 중단, 날짜별", st_none_listed: "저희가 가진 기간의 목록에는 이 역의 운행 중단이 없습니다.", now_trains: "지금 열차 위치", now_other: "다른 역", print_btn: "길 안내 인쇄", photo_of: ({ p }) => `${p} 화장실`,
    legend_h: "표시 설명",
    legend: { stop: "방문할 곳(순서대로)", line: "오에도선", line_far: "이용할 열차: 오에도선과 아사쿠사선", elevator: "이용할 지상 엘리베이터", closed: "선택한 날 운행 중단", unknown: "운행 중단 날짜 미발표", nopath: "이동 순서가 아직 없음", walk: "계단을 피한 길", unsure: "덜 확실한 길", restroom: "장애인 화장실", train: "지금 운행 중인 열차", faded: "이 시간에는 엘리베이터 경로 없음" },
    pin_place: ({ p, i, t }) => `방문지 ${i + 1}: ${p}, ${t} 도착`, pin_station: ({ s }) => `${s}역. 열어서 역 안을 봅니다.`, pin_add: ({ p }) => `${p}. 일정에 추가합니다.`, pin_exit: ({ s, e }) => `지상 엘리베이터, ${s}역, ${exitKo(e)}`,
    describe_btn: "이 지도 설명 보기", describe_h: "글로 보는 지도", close: "닫기",

    // ── time and playback ──
    clock: "시각", play: "하루 재생", pause: "일시 정지", next_stop: "다음 방문지", prev_stop: "이전 방문지",
    clock_say: { street: ({ t, p }) => `${t}, ${ro(p)} 가는 길 위`, inside: ({ t, s }) => `${t}, ${s}역 안`, train: ({ t, s }) => `${t}, ${s}역으로 가는 열차 안`, place: ({ t, p }) => `${t}, ${p}`, wait: ({ t, s }) => `${t}, ${s}역 근처에서 자유 시간`, back: ({ t, s }) => `${t}, ${s}역으로 돌아옴` },
    play_note: "이 화면의 열차는 시간표대로 움직입니다.",

    // ── the day, stop by stop ──
    list_h: "하루 길 안내", start_at: "출발 시각", stay: "머무는 시간", start_station: "출발하고 돌아올 역", settings: "출발 시각이나 역 바꾸기",
    leave: ({ t, s }) => `${t} ${s}역에서 출발`, in_h: ({ s, e }) => `${s}역 ${exitKo(e)}로 들어가기`, exit_h: ({ s, e }) => `${s}역 ${exitKo(e)}로 나가기`, street_exit: ({ e }) => `${exitKo(e)} 엘리베이터`,
    train_far: ({ line, a, b, n, s }) => `${line}, ${a}~${b}, ${n}번 승강장, ${s}역까지`, change_far: ({ s, min, line }) => `${s}역에서 ${ro(line)} 갈아타기, 엘리베이터로 약 ${durKo(min)}.`, far_guess: "아사쿠사역 안과 다이몬역의 두 노선 사이 이동 시간은 저희가 추정한 것입니다. Toei가 그 역 안 경로를 공개하지 않습니다.",
    train: ({ a, b, n }) => `오에도선, ${a}~${b}, ${n}번 승강장`, change: ({ t, n }) => `${t}에 도초마에역에서 갈아타세요. ${n}번 승강장으로 가세요.`, same_station: ({ m, min }) => (m ? `이 구간은 열차를 타지 않습니다. 길에서 ${distKo(m)}, 약 ${durKo(min)}.` : `이 구간은 열차를 타지 않습니다. 길에서 약 ${durKo(min)}. 저희가 추정한 시간입니다.`), street_to: ({ p }) => `${p}까지 가는 길`, hill: ({ pct, m }) => `가파름: 최대 ${pct}%. 그중 ${distKo(m)}는 5%보다 가파릅니다.`, steepest: ({ pct }) => `가장 가파른 곳: ${pct}%.`, steepest_known: ({ pct }) => `저희가 아는 가장 가파른 곳: ${pct}%. 나머지는 높이 데이터가 없습니다.`, steepest_none: "이 길들은 높이 데이터가 없습니다.", total: ({ m, min }) => (m ? `길에서 약 ${distKo(m)}, ${min}분` : `길에서 약 ${min}분`), long_day: ({ min }) => `긴 일정입니다: ${durKo(min)}. 한 곳을 빼면 짧아집니다.`, no_lunch: "이 일정에는 점심시간이 없습니다. 먹을 것을 챙기거나 한 곳을 빼세요.", late_shut: ({ t }) => `${t} 전에는 출발할 수 없습니다.`, late_open: ({ t, was }) => `첫 번째 장소가 더 늦게 열기 때문에 ${was} 대신 ${t}에 출발합니다.`,
    until: ({ a, b }) => `${a}~${b}`, about: ({ min }) => `약 ${durKo(min)}`, elevators: ({ n }) => `가는 길에 엘리베이터 ${s_(n, "대")}`,
    food: { h: "근처에서 식사할 곳", away: ({ m }) => (m < 75 ? "입구 바로 옆" : `직선거리로 약 ${distKo(m)}`), inside: "정원 안", shut: "그날 휴무", call: "먼저 전화하세요", say: "한 곳을 누르면 휠체어로 들어갈 수 있는지에 대해 알려진 내용과 그 출처를 볼 수 있습니다.", map: "지도", guide: ({ places }) => `근처에서 식사할 곳: ${list(places, "or")}. 들어가는 방법에 대해 알려진 내용은 일정 페이지에 있습니다.`, note: ({ d }) => `${d}에 이 페이지들을 읽었습니다. 직접 가 보지는 않았습니다. 휴무일과 마지막 주문 시간은 다를 수 있으니 가기 전에 전화하거나 확인하세요.`,
      by: { venue: "출처: 음식점", building: "출처: 건물", city: "출처: 도쿄도 안내서", ward: "출처: 구청", guide: "출처: 접근성 안내서" } },
    lunch: ({ t }) => `${t} 근처에서 점심 한 시간`, spare: ({ min, p }) => `${durKo(min)}의 여유가 있습니다. ${p}에 더 머물거나 쉬세요.`,
    back_at: ({ t, s }) => `${t} ${s}역 복귀`, last: ({ t, s }) => `양쪽 역에서 엘리베이터를 이용해 돌아올 수 있는 마지막 열차는 ${s}역에서 ${t}에 출발합니다.`, late: ({ t, s }) => `돌아올 수 있는 마지막 열차가 가까워졌습니다: ${s}역에서 ${t}에 출발하는 열차입니다.`,

    // ── inside a station ──
    step: {
      elevator: ({ from, to }) => `엘리베이터: ${from}에서 ${ro(to)}`, walk: ({ m }) => `통로를 따라 ${distKo(m)}`, gate: "개찰구", platform: ({ n }) => `${n}번 승강장`, street: "지상",
      closed: ({ from, to, a, b }) => `엘리베이터: ${from}에서 ${ro(to)}. ${a}~${b} 운행 중단. 여기서 길이 끊깁니다.`,
    },
    level: ({ n }) => (n >= 0 ? "지상" : n > -1 ? "지상 바로 아래" : Number.isInteger(n) ? `지하 ${-n}층` : `지하 ${Math.floor(-n)}층과 ${Math.ceil(-n)}층 사이`),
    slope_unknown: "이 역 안의 경사는 아직 보여 드리지 못합니다.", below: ({ e }) => `이 경로는 지상이 아니라 그 아래의 ${exitKo(e)}에서 시작합니다. 지상에서 그곳까지 가는 방법은 데이터에 없으니 가기 전에 확인하세요.`,
    unlisted: ({ s }) => `${s}역의 엘리베이터 한 대는 Toei 목록에 없습니다. 다른 곳에서 운영하는 것일 수 있어, 언제 운행이 중단되는지 알 수 없습니다.`,
    cut_label: ({ s }) => `${s}역을 지나는 경로 그림. 같은 경로가 아래에 글로 나와 있습니다.`, cut_note: "간단한 그림입니다. 높이는 실제 비율과 다릅니다.", cut_open: ({ s }) => `${s}역 안 보기`, cut_text: "역 안에서 가는 길", cut_follow: ({ n }) => `흰 선을 1부터 ${n}까지 따라가세요. 번호 설명은 목록에 있습니다.`, cut_breaks: ({ n }) => `${n}번 엘리베이터의 운행이 중단되어 그곳에서 길이 끊깁니다.`, way_in: "지상에서 열차까지", way_out: "열차에서 지상까지",
    door: ({ list: xs }) => `${list(xs.map(([c, n]) => `${c}호차 ${n}번 문`), "or")}에서 기다리세요.`, door_why: ({ mo }) => `Toei가 이 승강장의 이 위치에 간격을 줄이는 조치를 했습니다(Toei 자료, ${mo}).`, door_none: ({ s, mo }) => `${s}역에는 Toei가 정한 좁은 간격 기준을 충족하는 문이 없습니다(Toei 자료, ${mo}). 역 직원에게 경사판을 요청하세요.`, door_unknown: "이곳의 열차와 승강장 사이 간격은 알 수 없습니다. 역 직원에게 물어보세요.",

    // ── the walk to the door ──
    walk: ({ m, min }) => `길에서 ${distKo(m)}, 약 ${durKo(min)}`, walk_none: ({ min }) => `길에서 약 ${durKo(min)}. 저희가 추정한 시간입니다. 확인된 경로가 아직 없습니다.`,
    climb: ({ up, down }) => `오르막 ${up}m, 내리막 ${down}m`, flat_ish: "높이 데이터에는 5%보다 가파른 구간이 없습니다.", steep: ({ pct, m }) => `가장 가파른 곳: 약 ${pct}%. 이 길의 ${distKo(m)}는 5%보다 가파릅니다.`, steep_what: "5%는 100m를 가는 동안 5m 올라간다는 뜻입니다.",
    sure: { "two-sources": "두 지도에서 이 길이 일치합니다. 직접 가 보지는 않았습니다.", "map-only": "OpenStreetMap 한 지도만 근거로 한 길입니다. 직접 가 보지는 않았습니다.", conflict: "저희가 쓰는 두 지도에서 이 길이 서로 다릅니다. 가기 전에 확인하세요.", none: "확인하지 않은 길입니다." },
    walk_avoid: "이 길은 지도에 있는 계단을 피합니다. 연석이나 도로 공사는 빠져 있을 수 있습니다.", walk_between: ({ p, p2, m, min }) => `${p}에서 ${p2}까지 길로 이동하세요: ${distKo(m)}, 약 ${durKo(min)}. 역을 이용할 필요가 없습니다.`, walk_profile: ({ m, up }) => `길의 높낮이: ${distKo(m)}, 오르막 ${up}m`, open_walk: "지도 앱에서 열기", height_src: "높이: 국토지리원(GSI) 표고 타일을 저희가 가공", src_link: "출처와 라이선스",

    // ── a place ──
    acc_short: { partly: "일부만 단차 없음", "not-checked": "미확인" },
    acc: { "step-free": "단차 없이 입장 가능(공식 출처 기준)", partly: "일부만 단차 없음(공식 출처 기준)", "not-checked": "단차 없는 입구가 있는지 확인되지 않음" },
    site: "공식 사이트", acc_page: "접근성 안내 페이지", free: "무료", yen: ({ n }) => `${n.toLocaleString("ko-KR")}엔`, open: ({ a, b }) => `이용 시간 ${a}~${b}`, no_hours: "이용 시간이 확인되지 않았습니다.", shut_on: ({ d }) => `${d} 휴무`, unsure_on: ({ d }) => `${d}에 여는지 공식 사이트에서 확인되지 않습니다.`,
    no_way: ({ p, t }) => `${t}까지는 ${ro(p)} 가는 엘리베이터 경로가 없습니다.`, other_station: ({ s, p }) => `${s}역(Tokyo Metro)이 ${p}에서 더 가까울 수 있습니다. 그 역의 엘리베이터 운행 중단 날짜는 저희에게 없습니다.`,
    wc_place: "이곳에 장애인 화장실 있음(공식 출처 기준)", wc_year: ({ y }) => `${y}년 확인`, first_map: ({ n }) => `파란색: 엘리베이터 이동 순서가 있는 ${n}개 역. 흰색: Toei 목록만 있는 오에도선의 다른 역.`, wc_near: ({ m }) => (m < 15 ? "바로 이곳에 장애인 화장실" : `${distKo(m)} 거리에 장애인 화장실`), wc_none: "도쿄도 데이터에서 근처의 장애인 화장실을 찾지 못했습니다.", wc_hours: ({ a, b }) => `이용 시간 ${a}~${b}`, wc_all: "하루 종일 이용 가능", wc_bed: "성인용 침대", wc_ostomy: "장루용 세척대", ready_kids: "두 곳 모두 근처에 기저귀 교환대 있음", wc_baby: "기저귀 교환대", wc_photo: ({ mo }) => `도쿄도 데이터의 사진, ${mo}`, wc_busy: "지금 비어 있는지는 알 수 없습니다.",

    // ── play with the route ──
    act: { earlier: "앞으로", later: "뒤로", longer: "더 머물기", shorter: "짧게", swap: "교체", remove: "빼기", add: "장소 추가", best: "가장 좋은 순서로", undo: "되돌리기", more: "이 방문지 바꾸기" },
    act_say: { earlier: ({ p }) => `${eul(p)} 더 앞 순서로 옮기기`, later: ({ p }) => `${eul(p)} 더 뒤 순서로 옮기기`, longer: ({ p, min }) => `${p}에 ${min}분 더 머물기`, shorter: ({ p, min }) => `${p}에 ${min}분 덜 머물기`, swap: ({ p }) => `${eul(p)} 다른 곳으로 바꾸기`, remove: ({ p }) => `${p} 빼기`, add: ({ p }) => `${eul(p)} 일정에 추가하기` },
    works: { same: "가능합니다. 돌아오는 시각은 같습니다.", later: ({ min, t }) => `가능합니다. ${durKo(min)} 늦은 ${t}에 돌아옵니다.`, earlier: ({ min, t }) => `가능합니다. ${durKo(min)} 이른 ${t}에 돌아옵니다.` },
    cant: { closed: ({ s, b }) => `그 순서는 안 됩니다. ${s}역의 엘리베이터는 ${b}까지 운행이 중단됩니다.`, hours: ({ p }) => `그 순서는 안 됩니다. ${eun(p)} 그 시간에 열지 않습니다.`, train: "그 순서는 안 됩니다. 이용할 수 있는 마지막 열차가 떠난 뒤에 끝납니다.", long: "하루에 다 넣을 수 없습니다." },
    fixed: "이 순서를 유지합니다.", first_already: "이미 첫 순서입니다", last_already: "이미 마지막 순서입니다", stay_min: "저희가 계획하는 가장 짧은 방문 시간입니다.",
    add_h: "장소 추가", add_find: "장소 찾기", add_filter: "단차 없이 들어갈 수 있다고 확인된 곳만", add_none: "여기에는 그 이름의 장소가 없습니다.", add_full: "하루에 5곳까지 넣을 수 있습니다. 다른 곳을 추가하려면 한 곳을 빼세요.", added: "일정에 있음",
    swap_h: ({ p }) => `${p} 대신 갈 곳`, swap_item: ({ p, t }) => `${p}. ${t}에 돌아옵니다.`, swap_none: "이 날짜에는 여기에 넣을 수 있는 다른 곳이 없습니다. 더 일찍 출발하거나 다른 날짜를 골라 보세요.", swap_keep: ({ p }) => `${p} 그대로 두기`,
    ready_h: "추천 일정", ready_use: "이 일정 보기", ready_sum: ({ n, b }) => `${s_(n, "곳")}, ${b} 복귀`,

    // ── places that did not fit ──
    out_h: "이 일정에서 빠진 곳", out: { "closed-day": "이 날짜에는 쉽니다.", "unsure-day": "이 날짜에 여는지 공식 사이트에서 확인되지 않습니다.", steep: "저희가 아는 길에는 모두 8%보다 가파른 구간이 있습니다. 가파른 길을 피하도록 선택하셔서 뺐습니다.", "no-path": "근처 역의 엘리베이터 이동 순서가 아직 없습니다.", "no-fit": "다른 장소들과 함께 넣을 수 없습니다.", closed: ({ s, b }) => `${s}역의 엘리베이터는 ${b}까지 운행이 중단됩니다.` },
    fix_h: "일정에 넣는 방법", fix: { early: ({ t }) => `${t}에 출발하기`, day: ({ d }) => `${d}에 가기`, swap: "다른 곳으로 바꾸기", stay: ({ s, a, b }) => `${a}까지 ${s}역을 떠나거나 ${b}까지 그 근처에 머물기` },

    // ── empty, loading, offline, error and odd dates ──
    load_day: "일정을 만들고 있습니다", load_map: "일정이 준비되었습니다. 거리 지도를 불러오고 있습니다.", load_now: "다음 열차를 찾고 있습니다",
    offline: "오프라인 상태입니다. 이 일정은 그대로 볼 수 있습니다. 실시간 열차는 다시 연결되면 표시됩니다.", online: "다시 온라인 상태입니다.",
    err_data: "역 데이터를 불러오지 못했습니다. 연결을 확인하고 다시 시도하세요.", err_map: "거리 지도를 불러오지 못했습니다. 간단한 지도와 목록에서 같은 일정을 볼 수 있습니다.", err_live: "지금은 실시간 열차 정보를 받을 수 없습니다. 여기 나온 열차 시각은 시간표에 따른 것입니다.", err_link: "이 링크가 작동하지 않아 열린 일정이 없습니다. '일정 만들기'를 눌러 새로 만드세요.", err_part: ({ d, places, s }) => `이 링크의 일부가 작동하지 않았습니다. ${d}, ${list(places)}, ${s}역 출발로 열었습니다.`, err_place: "이 기기가 위치를 공유하지 않았습니다. 목록에서 역을 고르세요.", retry: "다시 시도",
    empty_h: "일정이 비어 있습니다", empty: "지도에서 장소를 누르거나 '일정 만들기'를 누르세요.",
    noplan_h: "이날 갈 수 있는 곳이 없습니다", noplan: "더 일찍 출발하거나, 장소를 줄이거나, 다른 날짜를 골라 보세요.", noplan_late: "이날 일정을 시작하기에는 너무 늦었습니다. 더 일찍 출발하거나 내일을 고르세요.",
    past: ({ d }) => `${eun(d)} 지났습니다. 장소는 그대로 두고 새 날짜를 고르세요.`, past_btn: "다음 날짜 보기", range: "이 사이트는 2027년 1월 1일부터 12월 31일까지 다룹니다. 그 기간의 날짜를 고르세요.", hours_later: "3월 31일 이후의 이용 시간은 평소의 요일별 시간입니다. 가기 전에 장소마다 확인하세요.",
    unpub_h: "아직 모름", unpub: ({ mo }) => `Toei가 ${mo}의 운행 중단 일정을 아직 발표하지 않았습니다. 날짜는 한 달씩 발표됩니다.`, unpub_do: "지금 일정을 만들 수 있습니다. 날짜가 발표되면 링크를 다시 열어 보세요.", unpub_try: ({ mo }) => `날짜가 나온 달 보기: ${mo}`,

    // ── the four elevator states ──
    state: { ok: "목록에 운행 중단 없음", closed: "이 날짜에 운행 중단", "not-published": "운행 중단 날짜 미발표", "no-path": "이동 순서가 아직 없음", uncovered: "Toei 목록에 없음" },
    state_more: {
      ok: "데이터에 지상에서 승강장까지 이어지는 엘리베이터 경로가 있고, Toei 목록에는 그날 운행 중단이 없습니다.", closed: "Toei가 이 날짜에 이 역의 엘리베이터 운행을 중단할 예정입니다.",
      "not-published": "데이터에 지상에서 승강장까지 이어지는 엘리베이터 경로가 있습니다. 어느 날 운행이 중단되는지는 아직 알 수 없습니다.", "no-path": "Toei는 모든 역에 엘리베이터 경로가 하나씩 있다고 안내합니다. 이 역의 이동 순서는 아직 없어서 저희 일정에는 이 역을 쓰지 않습니다. 길은 Toei 직원에게 물어보세요.", uncovered: "다른 철도 회사가 이 역이나 역의 엘리베이터를 운영합니다. 언제 운행이 중단되는지 알 수 없으니 역 직원에게 물어보세요.",
    },
    not_listed: "Toei 목록에 없음", st_uncovered: ({ s }) => `${s}역은 Toei의 엘리베이터 목록에 없습니다. 다른 철도 회사가 이 역이나 역의 엘리베이터를 운영하기 때문입니다. 언제 운행이 중단되는지 알 수 없습니다. 역 직원에게 물어보세요.`, net_uncovered: ({ n, s }) => `역 번호 ${n}개는 Toei 목록에 없습니다. 다른 철도 회사가 역이나 역의 엘리베이터를 운영하기 때문입니다: ${s}. 언제 운행이 중단되는지 알 수 없습니다.`,

    // ── check a station ──
    st_h: "내가 이용할 역의 엘리베이터가 멈추나요?", st_lead: "Toei 지하철역과 날짜를 고르세요.", st_find: "역 이름 또는 번호", st_none: "그 이름의 Toei 역이 없습니다. JR과 Tokyo Metro 역은 여기에 없습니다.", st_pick: "역 고르기", st_pick_exit: "출구 고르기", st_outside: "그 시간 외에는 다음과 같습니다. ",
    st_toei: "Toei는 모든 역에 엘리베이터 경로가 하나씩 있다고 안내합니다. 이 역의 이동 순서는 아직 없습니다.", st_toei_exit: ({ xs }) => `Toei 목록에 나온 엘리베이터 위치: ${list(xs)}.`, st_lifts_h: "이 역의 Toei 엘리베이터, 지상에서 아래로", st_lifts_note: "Toei 목록에 있는 이 역의 모든 엘리베이터입니다. 엘리베이터 사이의 이동 순서는 저희에게 없습니다.", st_lift_shut: ({ a, b }) => `${a}~${b} 운행 중단`, st_translated: "저희가 번역했습니다. 일본어 원문은 Toei의 것입니다.",
    // slopes and widths inside a station, from the ministry's data: lo and hi in percent or meters, as the ministry sorts them
    inside_slope: ({ lo, hi }) => (hi ? `역 안의 가장 가파른 경사로는 ${lo}% 초과 ${hi}% 이하입니다.` : "이 경로에는 역 안 경사가 기록되어 있지 않습니다."), inside_width: ({ lo, hi }) => (hi === 1 ? "가장 좁은 통로는 폭 1m 미만으로 기록되어 있습니다. 휠체어나 유모차의 폭과 비교해 보세요." : hi ? `가장 좁은 통로의 폭은 ${lo}~${hi}m입니다.` : `모든 통로의 폭이 ${lo}m 이상입니다.`), inside_step: "기록된 단차가 없습니다.", inside_end: "지상으로 나가는 마지막 몇 미터는 이 데이터에 없습니다.",
    inside_src: "경사와 폭은 국토교통성의 역 데이터에서 가져왔습니다. 저희를 위해 직접 재 본 사람은 없습니다.", inside_link: "국토교통성 데이터 보기", door_note: "A1 출구의 지상 쪽 문이 언제 열려 있는지 알 수 없습니다. 이 경로에 의지하기 전에 역 직원에게 물어보세요.",
    st_name: ({ s }) => `${s}역`, st_line: { A: "아사쿠사선", I: "미타선", S: "신주쿠선", E: "오에도선" }, st_date: "날짜",
    st_answer: ({ e, n, min }) => `${eul(exitKo(e))} 이용하세요. 지상에서 승강장까지 엘리베이터 ${s_(n, "대")}, 약 ${durKo(min)}입니다.`, st_only: ({ e }) => `데이터에서 승강장까지 엘리베이터 경로가 모두 이어지는 입구는 ${exitKo(e)}뿐입니다.`,
    st_clear: ({ s, d }) => `Toei 목록에는 ${d} ${s}역의 엘리베이터 운행 중단이 없습니다.`, st_clear_note: "이 목록에는 예정된 낮 시간 운행 중단만 나옵니다.", st_closed: ({ s, d, a, b }) => `${d} ${s}역에서는 ${a}부터 ${b}까지 엘리베이터 운행이 중단됩니다.`, st_blocked: ({ t }) => `약 ${t}까지는 데이터에 이 역의 지상과 승강장을 잇는 엘리베이터 경로가 없습니다.`, st_open_way: ({ e }) => `${eun(exitKo(e))} 그대로 이용할 수 있습니다.`, st_cant_tell: "다른 엘리베이터로 갈 수 있는지는 아직 알 수 없습니다. 역 직원에게 물어보세요.",
    st_unknown: ({ mo }) => `Toei가 ${mo}의 운행 중단 일정을 아직 발표하지 않았습니다.`, st_which: "해당 엘리베이터", st_onroute: "역의 주요 엘리베이터 경로에 있음", st_offroute: "역의 주요 엘리베이터 경로에 없음", st_floors: ({ from, to }) => `${from}~${to}`,
    st_next: ({ d, a, b }) => `목록에 있는 다음 운행 중단: ${d}, ${a}~${b}`, st_next_none: ({ mo }) => `이 날짜 이후 ${mo}까지 이 역의 운행 중단은 목록에 없습니다.`, st_month: ({ mo }) => `${mo} 이 역의 모든 운행 중단`, st_near: "이 역 근처의 가 볼 만한 곳", st_plan: ({ s }) => `${s}역에서 시작하는 일정 만들기`, st_save: "이 역의 링크 복사", st_q: ({ s }) => `${s}역은 휠체어로 이용할 수 있나요?`,

    // ── I'm in Tokyo now ──
    now_h: "지금 내 주변 역", now_where: "어느 역인가요?", now_locate: "가장 가까운 역 찾기", now_private: "위치 정보는 이 기기 안에만 남습니다.", now_time: ({ t }) => `도쿄는 지금 ${t}입니다.`, now_near: ({ s, m, e }) => `가장 가까운 역은 ${s}역입니다. ${exitKo(e)} 엘리베이터까지 직선거리로 ${distKo(m)}입니다.`,
    now_ok: ({ e, min }) => `${exitKo(e)}로 들어가세요. 엘리베이터로 승강장까지 약 ${durKo(min)} 걸립니다.`, now_closed: ({ s, b, t }) => `${s}역에서 필요한 엘리베이터는 ${b}까지 운행이 중단됩니다. 작업이 늦어질 수 있으니 ${t} 이후에 이용할 수 있다고 보세요.`, now_closing: ({ s, a, t }) => `${s}역에서 필요한 엘리베이터는 ${a}에 운행이 중단됩니다. 믿고 이용하기에는 시간이 부족하니 약 ${t}까지 기다리거나 다른 역을 이용하세요.`, now_else: ({ s, m }) => `${s}역은 어떠세요? 직선거리로 ${distKo(m)} 떨어져 있습니다. 목록에는 지금 그 역에 운행 중단이 없습니다.`, now_plan: "여기서 오늘 남은 일정 만들기", now_walk: "여기서 길로 갈 수 있는 곳", now_else_none: "가까운 곳에서 다른 오에도선 역을 찾지 못했습니다. 다른 길을 역 직원에게 물어보세요.",
    now_next: "엘리베이터로 가서 탈 수 있는 다음 열차", now_train: ({ t, s, n }) => `${t} ${s} 방면, ${n}번 승강장`, now_in: ({ min }) => `${durKo(min)} 후`, now_none: "오늘 밤에는 엘리베이터로 가서 탈 수 있는 열차가 더 없습니다.", now_first: ({ t }) => `내일 첫 열차는 ${t}에 출발합니다.`,
    live: ({ t }) => `실시간 열차, ${t} 기준`, live_between: ({ s, s2 }) => `${s}역과 ${s2}역 사이`, live_at: ({ s }) => `${s}역`, live_delay: ({ min }) => `${min}분 지연`, live_ok: "정시 운행", live_note: "Toei는 열차가 있는 역이나 두 역 사이 구간만 알려 주며, 정확한 위치는 알려 주지 않습니다.", timetable: "시간표 기준",

    // ── closures by date ──
    net_h: ({ mo }) => `Toei 지하철 엘리베이터 운행 중단, ${mo}`, net_h1: "가는 날 도쿄 지하철의 어느 엘리베이터가 멈추나요?", net_lead: "날짜를 고르세요. 낮 시간 운행 중단이 예정된 Toei 역이 모두 밝게 표시됩니다.", net_day: ({ n, s, d }) => `${d}: ${s_(s, "개 역")}에서 엘리베이터 ${s_(n, "대")} 운행 중단`, net_zero: ({ d }) => `${d}: 목록에 낮 시간 운행 중단 없음`, net_month: ({ n, s, days, mo }) => `${mo}: ${s_(s, "개 역")}에서 운행 중단 ${s_(n, "건")}, 모두 ${s_(days, "일간")}`, net_all: "모든 노선", net_line: ({ line }) => `${line}만`, net_list: "같은 날짜를 목록으로 보기", net_label: "Toei 지하철 네 개 노선 지도. 운행 중단 역은 목록에도 있습니다.", net_scope: "Toei는 도쿄 지하철 노선 중 4개를 운영합니다. JR과 Tokyo Metro는 여기에 없습니다.", net_go: ({ s }) => `${s}역 열기`, net_plan: "일정이 어떻게 달라지는지 보기",


    ab_help_h: "이용을 돕는 기능",
    ab_help: { steps: "'길 안내 시작'은 한 번에 한 단계씩 큰 글씨로 보여 주며, 기기가 허용하면 화면이 꺼지지 않습니다.", listen: "'듣기'는 각 단계를 소리 내어 읽습니다. 기기에 저장된 음성을 사용하도록 요청합니다.", staff: "직원용 카드는 역에서의 모든 단계에서 질문을 일본어로 보여 줍니다.", keys: "모든 버튼을 키보드로 쓸 수 있고, 지도 내용은 목록에도 글로 나와 있습니다.", offline: "'오프라인용으로 저장'은 사이트와 이미 본 지도 부분을 기기에 저장합니다.", tested: "한 가지 브라우저에서 자동 테스트로 확인했고, iPhone 한 대와 Android 휴대전화 한 대에서 직접 확인했습니다. 모든 화면 낭독기나 휴대전화에서 시험하지는 못했습니다. 잘 안 되는 것이 있으면 저희에게 알려 주세요." },
    ab_photo_h: "사진", ab_photo: "모든 사진은 일부를 잘라 내고 크기를 줄였습니다.",
    ab_src: {
      toei: "열차 시각과 역 안 경로: 도쿄도 교통국, 공공교통 오픈데이터 협의회, CC BY 4.0. 저희가 수정했습니다.",
      dates: "운행 중단 날짜: Toei의 오픈데이터 표, CC BY 4.0. 아직 표에 없는 달은 Toei 웹사이트의 일정표에서 날짜를 읽었습니다. 그 날짜에는 CC BY 4.0이 적용되지 않습니다.",
      live: "실시간 열차: 공공교통 오픈데이터 센터의 Toei 데이터, CC BY 4.0.", door: "차량과 문 번호: Toei의 승강장 간격 자료(2020년 3월)에 나온 사실.",
      streets: "지도, 선로, 길: © OpenStreetMap 기여자, ODbL. 지도 타일은 Protomaps.", network: "일부 길의 두 번째 출처: 일본 국토교통성의 보행 공간 네트워크 데이터, Public Data License 1.0.", height: "높이: 일본 국토지리원. 저희가 수정했습니다.",
      restroom: "화장실과 화장실 사진: 도쿄도 복지국, CC BY 4.0. 저희가 수정했습니다.", daredemo: "입구 조사(Daredemo Tokyo): 도쿄도, CC BY 4.0. 저희가 수정했습니다.", lunch: "식사할 곳: 각각 접근성을 설명한 페이지로 연결됩니다. 일부는 도쿄도의 휠체어 이용 가능 음식점 목록(2024년 3월)에서 가져왔습니다, CC BY 4.0. 저희가 수정했습니다.", places: "장소: 여는 날과 시간은 2026년 12월 29일부터 31일까지 공식 사이트에서 읽었습니다. 사이트에 시간이나 날짜가 없으면 그렇다고 밝힙니다.", font: "글꼴: Radio Canada(The Radio-Canada Project), Radio Canada Big(The Radio Canada Big Project), Noto Sans(The Noto Project), SIL Open Font License.", software: "지도 소프트웨어: MapLibre GL JS, BSD 3-Clause License.",
    },
    foot: "이 앱의 대중교통 데이터는 공공교통 오픈데이터 센터에서 제공받은 것으로, 운영사들이 제공한 데이터를 바탕으로 합니다. 정확성과 완전성은 보장되지 않습니다. 이 앱에 관해 운영사에 문의하지 말아 주세요.", unofficial: "Toei의 공식 서비스가 아닙니다.", fetched: ({ d }) => `${d} 데이터`,

    // ── card for station staff: the card is always Japanese, this is what it means ──
    card_btn: "직원에게 보여 줄 카드", card_h: "역 직원에게 보여 주세요", card_any: "호텔이나 가게 직원에게 보여 주세요", taxi_btn: "먼 길: 택시를 부탁하는 카드", card_mean: "카드 내용", card_next: "다른 카드", card_note: "카드의 일본어는 기계 번역입니다.", card_reply_h: "직원이 눌러서 답할 수 있습니다", card_reply: { yes: "네", no: "아니요", come: "직원이 안내합니다", wait: "기다려 주세요" },
    card: { elevator: ({ s }) => `실례합니다. 저는 계단을 이용할 수 없습니다. 지상에서 ${s}역으로 들어가는 엘리베이터는 어디에 있나요?`, exit: ({ e }) => `실례합니다. 저는 계단을 이용할 수 없습니다. ${exitKo(e)}로 가는 엘리베이터가 어디 있는지 알려 주세요.`, platform: ({ s, line }) => `실례합니다. ${onKo(line)}${s}역에 가려고 합니다. 저는 계단을 이용할 수 없습니다. 맞는 승강장으로 가는 엘리베이터를 알려 주세요.`, ramp: ({ s, line }) => `실례합니다. ${onKo(line)}${s}역에 가려고 합니다. 타고 내릴 때 쓸 경사판을 준비해 주시겠어요?`, closed: "실례합니다. 이 엘리베이터가 멈춰 있습니다. 계단이나 에스컬레이터 없이 갈 수 있는 길이 있나요?", restroom: "실례합니다. 장애인 화장실은 어디에 있나요?", taxi: ({ p }) => `실례합니다. 휠체어에 앉은 채로 탈 수 있는 택시를 불러 주시겠어요? ${p}에 가려고 합니다.` },

    // ── share, save, print ──
    share: "이 일정 공유", copy: "링크 복사", copied: "링크를 복사했습니다", copy_fail: "복사하지 못했습니다. 링크는 다음과 같습니다:", print: "인쇄", share_note: "링크에는 날짜, 장소, 시각이 들어 있습니다. 개인 정보는 없습니다.",
    print_h: ({ d, s }) => `${d}, ${s}역 출발`, print_note: ({ d }) => `tokyostepfree.com에서 인쇄. 운행 중단 확인일: ${d}. 역의 안내문을 확인하세요.`,

    // ── said by a screen reader, one message per change ──
    say: {
      ready: ({ d, n, b }) => `${d} 일정이 준비되었습니다. ${s_(n, "곳")}, ${b} 복귀.`, date: ({ d, why, b }) => `${d}. ${why} ${b} 복귀.`, moved: ({ p, i, of, b }) => `${i_(p)} 이제 ${of}곳 중 ${nth(i)}입니다. ${b} 복귀.`,
      stay: ({ p, min, b }) => `${p}에서 ${durKo(min)}. ${b} 복귀.`, removed: ({ p, n }) => `${eul(p)} 뺐습니다. ${s_(n, "곳")} 남았습니다.`, added: ({ p, i, b }) => `${eul(p)} ${nth(i)} 방문지로 추가했습니다. ${b} 복귀.`, swapped: ({ p, p2, b }) => `${p} 대신 ${p2}. ${b} 복귀.`, undone: "되돌렸습니다.", best: ({ b }) => `가장 좋은 순서입니다. ${b} 복귀.`,
      station: ({ s, state }) => `${s}역. ${state}.`, closed_panel: "닫았습니다. 내 일정으로 돌아왔습니다.", found: ({ n }) => (n ? `결과 ${s_(n, "개")}` : "결과 없음"), live: ({ n }) => `지도에 실시간 열차 ${s_(n, "대")}.`,
    },

    // ── "Describe this map" ──
    dirs: ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"],
    desc: {
      open: ({ d, n, s, a, b }) => `이 지도는 ${d} 도쿄 도심 일정을 보여 줍니다: ${s_(n, "곳")}. ${s}역에서 ${a}에 출발해 ${b}에 돌아옵니다.`,
      line: "위쪽이 북쪽입니다. 오에도선은 도심을 한 바퀴 도는 노선이며, 북서쪽으로 갈라져 나가는 구간이 있습니다.",
      stop: ({ i, p, t, was, m, dir, s, m2, min }) => `${nth(i)} 방문지는 ${p}이며, ${t}부터 ${was}까지 머뭅니다. ${i ? "바로 전 방문지" : "출발지"}에서 ${ro(dir)} 직선거리 ${distKo(m)}에 있습니다. 이용하는 역은 ${s}역입니다.${m2 ? ` 역에서 길로 ${distKo(m2)}, 약 ${durKo(min)}입니다.` : ""}`,
      closed: ({ s, a, b }) => `이 날짜에 운행이 중단되는 엘리베이터: ${s}역, ${a}~${b}.`, clear: "Toei 목록에는 이 날짜에 이 사이트에서 다루는 오에도선 역의 운행 중단이 없습니다.", unknown: "이달의 운행 중단 날짜는 아직 발표되지 않았습니다.", empty: "일정에 아직 장소가 없습니다. 지도에는 오에도선과 추가할 수 있는 장소가 나와 있습니다.",
    },

    // ── page titles, descriptions and share text ──
    seo: {
      home: { title: "계단 없는 도쿄 지하철 여행: 휠체어·유모차 일정", desc: "질문 3개에 답하면 지하철에서 엘리베이터만 이용하는 도쿄 하루 일정을 만들어 드립니다. 휠체어 이용자와 유모차 가족을 위한 무료 사이트입니다.", share: "계단 없이 지하철로 도쿄를 둘러보세요. 질문 3개에 답하면 하루 일정이 나옵니다." },
      day: { title: ({ d }) => `엘리베이터로 다니는 도쿄 일정, ${d}`, desc: ({ places, a, b }) => `${list(places)}. ${a} 출발, ${b} 복귀.`, share: ({ d, places }) => `지하철 엘리베이터로 다니는 도쿄 일정, ${d}: ${list(places)}.` },
      station: { title: ({ s }) => `${s}역 엘리베이터: 출구, 지도, 운행 중단일`, desc: ({ s, e, n }) => `${s}역은 ${eul(exitKo(e))} 이용하세요. 지상에서 승강장까지 엘리베이터 ${s_(n, "대")}입니다. 역 안 경로와 Toei의 운행 중단 날짜를 볼 수 있습니다.`, share: ({ s }) => `${s}역 엘리베이터 위치와 운행이 중단되는 날.` },
      station_dates: { title: ({ s }) => `${s}역 엘리베이터 운행 중단일`, desc: ({ s }) => `Toei가 ${s}역 엘리베이터 운행을 중단할 예정인 날짜와 시간, 층, 위치. 날짜를 골라 확인하세요.`, share: ({ s }) => `${s}역에서 엘리베이터 운행이 중단되는 날.` },
      closures: { title: ({ mo }) => `도쿄 지하철 엘리베이터 운행 중단, ${mo}`, desc: ({ mo }) => `${mo} Toei 지하철(오에도선, 아사쿠사선, 미타선, 신주쿠선) 엘리베이터 운행 중단 예정. 날짜를 골라 지도와 시간을 확인하세요.`, share: ({ n, s, mo }) => `${mo} 도쿄 지하철 ${s_(s, "개 역")}에서 엘리베이터 운행 중단 ${s_(n, "건")}. 날짜별로 확인하세요.` },
      dev: { title: "도쿄 엘리베이터 운행 중단: 무료 GTFS-Realtime 피드", desc: "Toei 지하철의 엘리베이터 운행 중단 예정을 GTFS-Realtime 피드와 JSON으로, 영어와 일본어로 제공합니다. 키가 필요 없습니다.", share: "Toei 지하철 엘리베이터 운행 중단 정보를 담은 GTFS-Realtime 피드." },
      about: { title: "Tokyo Step-Free 소개: 아는 것과 모르는 것", desc: "엘리베이터, 열차, 길 데이터의 출처와 빠진 내용, 그리고 계단 없이 갈 수 있는 경로인지 판단하는 방법을 설명합니다.", share: "Tokyo Step-Free가 아는 것과 모르는 것." },
    },

    // ── short answers under the map, in the words people search with ──
    qa_h: "짧은 답변",
    qa: {
      wheelchair: { q: "도쿄 지하철은 휠체어로 이용할 수 있나요?", a: ({ n }) => `Toei는 모든 역에 지상에서 승강장까지 가는 엘리베이터 경로가 하나씩 있다고 안내합니다. 저희는 오에도선 ${s_(n, "개 역")}의 전체 이동 순서를 제공하고 운행 중단 날짜와 대조합니다. 방문하는 장소 중에는 일부만 단차가 없는 곳도 있으며, 어느 곳인지 알려 드립니다.` },
      stroller: { q: "도쿄 지하철에 유모차를 가지고 탈 수 있나요?", a: "휠체어와 같은 경로를 이용하세요. 처음부터 끝까지 엘리베이터로 이동합니다. 역 안의 경로에는 계단이 없습니다." },
      where: { q: "엘리베이터는 어느 출구에 있나요?", a: ({ n, of }) => `이 ${of}개 역 중 ${n}개 역에서는 데이터상 엘리베이터 경로가 모두 이어지는 출구가 하나뿐입니다. 역을 누르면 지도에 그 출구를 보여 드립니다.` },
      closed: { q: "도쿄 지하철 엘리베이터는 언제 운행이 중단되나요?", a: ({ mo, a, b }) => `Toei는 점검과 기타 작업을 위해 엘리베이터 운행을 중단하며, 날짜는 역마다 다릅니다. ${mo} 목록의 낮 시간 운행 중단은 모두 ${a}부터 ${b}까지입니다. 저희는 Toei의 정보만 알고 있으며 Tokyo Metro나 JR의 정보는 모릅니다.` },
    },
};

/** The rest of the map page: small words between sentences, the station drawing, the network by date, the day drawing, the welcome picture and the live trains. */
export const X = {
  glue: { full: ".", sp: " ", sep: ", ", or: " 또는 ", colon: ": ", to: (a, b) => `${a}~${b}`, span: (a, b) => `${a}~${b}`, min: (m) => `${m}분`, station: (s) => `${s}역`, on: (s, line) => `${line} ${s}역` },
  /** An exit as a label, alone. */
  exit: exitKo,
  // the drawing of a station, short labels and the steps below it
  cut: {
    title: (s, a, b) => `${s}역 안: ${a}에서 ${b}까지`, exit: exitKo, platform: (p) => `${p}번 승강장`, street: "지상", gates: "개찰구", elevator: "엘리베이터",
    closed: "운행 중단", closedAt: (h) => `${h} 운행 중단`, next: (s) => `다음 역 ${s}`, endOfLine: "도착 전용", simple: "간략한 그림입니다. 높이는 실제 비율과 다릅니다.",
    ride: (c) => `${c.map((x) => `${x}호차`).join(" 또는 ")}에 타세요: 간격이 가장 좁음`, noRide: "모든 문에서 간격이 더 큽니다. 직원에게 문의하세요.", below: "지상보다 아래에서 시작", unknown: "지상에서 개찰구까지: 알 수 없음",
    s: { start: (e) => `지상의 ${e}에서 시작`, startBelow: (e, f) => `${f}의 ${e}에서 시작`, belowIn: "이곳은 지상보다 아래입니다. 여기까지 내려오는 방법은 Toei 데이터에 없습니다.", startPlat: (p) => `${p}에서 열차 내리기`, startGate: "개찰구에서 시작",
      near: (m) => (m ? `약 ${m}m 거리입니다.` : "바로 옆입니다."), lift: (b, d) => `엘리베이터를 타고 ${ro(b)} ${d}`, liftClosed: (h) => `이 엘리베이터는 운행 중단${h ? `: ${h}` : ""}`, broken: (a, b) => `${a}에서 ${ro(b)} 가는 엘리베이터입니다. 계단 없는 길이 여기서 끊깁니다.`, gate: "개찰구 통과하기",
      endStreet: (e) => `${e}, 지상 도착`, endBelow: (e, f) => `${f}의 ${e} 도착`, belowOut: "이곳은 지상보다 아래입니다. 여기서 올라가는 길은 Toei 데이터에 없습니다.", endPlat: (p) => `${p}에서 열차 타기`, liftCar: (c) => `엘리베이터는 ${c}호차에서 가장 가깝습니다.` },
    down: "내려가기", up: "올라가기", floor: floorKo, Floor: floorKo, streetLevel: "지상", begin: "시작", same: (p, n) => `${p}(${n})도 같은 엘리베이터를 이용합니다.`, own: (p, n) => `${p}(${n})은 다른 엘리베이터를 이용합니다. 이 그림에는 없습니다.`,
    doors: (c, d) => `${c}에서 열차와의 간격이 가장 좁은 곳: ${d}. Toei의 2020년 3월 자료에 따르면 그곳은 단차가 3cm 이하, 간격이 7cm 이하입니다.`, door: (c, d) => `${c}호차 ${d}번 문`, noDoors: (c) => `${c}에는 Toei의 기준(단차 3cm, 간격 7cm)을 충족하는 문이 없습니다(2020년 3월 자료). 타기 전에 직원에게 문의하세요.`, lift: (c, p) => `${p}의 엘리베이터는 ${c}호차에서 가장 가깝습니다.`,
    others: (l) => `데이터에 엘리베이터 경로가 없는 다른 출구: ${l}.`, alt: (l) => `엘리베이터 경로가 있는 다른 출구: ${l}.`, or: " 또는 ", and: ", ", unlisted: "이 경로에는 Toei 목록에 없는 엘리베이터가 있어, 언제 운행이 중단되는지 알 수 없습니다.",
    twins: (e, m) => `${eun(e)} 지상에 문이 두 개 이상 있습니다. 엘리베이터는 계단에서 ${m}m 떨어져 있습니다.`, noWay: "Toei 데이터에는 이 역의 지상에서 개찰구까지 계단 없이 가는 길이 없습니다. 직원에게 문의하거나 다른 역을 이용하세요.", listed: "Toei의 엘리베이터 목록에는 A1 출구(Maynds Tower)에서 개찰구로 내려가는 엘리베이터가 있지만, 경로 데이터에는 이 엘리베이터가 개찰구와 이어져 있지 않습니다.",
  },
  // the network by date (closures page). m or d: month or day text, n, of, c, k: numbers, h: hours, o.en: another railway's name, l: line. A \n breaks the line on a small drawing
  net: { all: m => `${m} 전체`, play: "한 달 재생", stop: "멈추기", months: "월", days: "일", none: "목록에 운행 중단 없음",
    day: (d, n, of) => n ? `${d}: Toei 목록의 ${of}개 역 중 ${n}개 역에서 엘리베이터 운행 중단` : `${d}: Toei 목록에 예정된 엘리베이터 운행 중단 없음`,
    month: (d, c, n, k, of) => `${d}: Toei 목록의 ${of}개 역 중 ${n}개 역에서 엘리베이터 운행 중단 ${c}건 예정, 모두 ${k}일간`,
    unknown: d => `${d}: 날짜 미발표`, unknownLong: "Toei는 엘리베이터 점검 날짜를 한 달씩 발표합니다. 그전에는 어느 역에 영향이 있는지 알 수 없습니다.",
    when: h => `${h} 운행 중단. Toei는 작업이 늦어지거나 날짜가 바뀔 수 있다고 안내합니다.`,
    main: "역의 공식 단차 없는 경로에 있음", other: "다른 엘리베이터", unsure: "공식 단차 없는 경로에 있는지 나와 있지 않음",
    key: ["목록에 운행 중단 없음", "운행 중단, 공식 단차 없는 경로", "운행 중단, 다른 엘리베이터이거나 정보 없음", "Toei 목록에 없어 운행 중단을 알 수 없음"], keyMonth: "운행 중단이 있는 날 수", list: "엘리베이터 운행이 중단되는 역", listMonth: "운행 중단일이 많은 역",
    table: m => `${m}의 모든 운행 중단 표`, cols: ["날짜", "역", "노선", "엘리베이터", "시간"], station: (n, l) => `${n}, ${l}`, count: (c, m) => `${m}개 역 중 ${c}개 역`, dark: () => "개 역에서\n엘리베이터 운행 중단",
    times: n => `${n}일간`, elevators: n => `엘리베이터 ${n}대`, open: "목록에 운행 중단 없음", notIn: (o) => o.what === "elevators" ? `Toei 목록에 없음, 엘리베이터 운영: ${o.en}` : `Toei 목록에 없음, 역 운영: ${o.en}`, nd: "날짜 미발표", week: ["월", "화", "수", "목", "금", "토", "일"], notMap: "간략한 노선도로, 실제 비율과 다릅니다. 공식 지도가 아닙니다. 두 노선이 지나는 역은 Toei의 역 번호처럼 노선마다 한 번씩 셉니다.", alt: "Toei 지하철 네 개 노선의 간략한 노선도. ", unpub: "날짜\n미발표" },
  // the day drawing: very short words, "closed" and "lift" stand on small labels
  depth: { closed: "운행 중단", lunch: "점심", start_at: "출발", back: "복귀", lift: "엘리베이터", ride: (m) => `열차, ${m}분`, till: (a, b) => `${a}~${b}`, start: ({ t, s }) => `${t}, ${s}역 출발 전`, eat: ({ t, p }) => `${t}, ${p} 근처에서 점심`, past: ({ s }) => `, 엘리베이터 운행이 중단된 ${s}역을 지나침`,
    stop: ({ i, a, b, p }) => `${i}. ${p}, ${a}~${b}`, shut: ({ s, a, b }) => `${s}역, ${a}~${b} 엘리베이터 운행 중단. 열차를 타고 그냥 지나갑니다.`, group: "지상과 지하로 보는 하루 일정" },
  // the picture on the welcome window, very short labels
  hero: { street: "지상", platform: "승강장", shut: "운행 중단", open: "운행 중", day: "내 일정", good: "새 일정으로 갈 수 있어요", a: "도쿄 타워", b: "신주쿠교엔", alt: "그림: 지상에서 승강장으로 가는 길이 운행이 중단된 엘리베이터에서 끊깁니다. 그래서 순서를 바꿔 신주쿠교엔 정원에 먼저 가고 그다음 도쿄 타워에 갑니다. 이제 도착할 때 엘리베이터가 운행 중이어서 열차를 탈 수 있습니다.",
    places: ["엘리베이터가 멈출 때", "도쿄 시티뷰 전망대", "하마리큐 정원", "조조지 절", "우에노 공원 시노바즈노이케 연못"] },
  live: {
    off: "지금은 실시간 열차 위치를 볼 수 없습니다. 일정은 시간표를 기준으로 합니다.", none: "지금 운행 중인 오에도선 열차가 없습니다.",
    say: ({ dest, a, b, m }) => `${dest ? `${dest} 방면` : "행선지 정보 없음"}: ${b ? `${a}역과 ${b}역 사이` : `${a}역`}${m ? `, 약 ${m}분 지연` : m === 0 ? ", 정시 운행" : ""}`,
    summary: ({ n, late, worst, dumb, t }) => `오에도선 열차 ${n}대 운행 중${late ? `, ${late}대 지연(최대 ${worst}분)` : dumb ? "" : ", 지연 없음"}${dumb ? `, ${dumb < n ? `${dumb}대는 ` : ""}지연 정보 없음` : ""}. 도쿄 시각 ${t} 기준`,
  },
};
