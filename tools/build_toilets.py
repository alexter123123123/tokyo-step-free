"""Accessible toilets near our 12 stations and 30 places -> app/data/toilets.json, one photo per site -> app/data/toilets/<id>.webp

    python3 tools/build_toilets.py             downloads the two official files, rebuilds the data, fetches the photos we don't have yet
    python3 tools/build_toilets.py --offline   the same from build/toilets/, no network

Source: "Barrier-free information on toilets for wheelchair users (FY2025 update)", Bureau of Social Welfare, Tokyo Metropolitan Government,
CC BY 4.0, https://catalog.data.metro.tokyo.lg.jp/dataset/t000054d0000000342 . The photos are part of the same dataset (its ZIP resources), so the
same licence covers them; we make them smaller. Needs Pillow for the photos.
Nothing is filled in: a blank in the source stays null here. English names and notes below are our own translations.
"""
import csv, io, json, math, re, sys, time, unicodedata, urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW, OUT = ROOT / "build/toilets", ROOT / "app/data"
BASE = "https://www.opendata.metro.tokyo.lg.jp/fukushi/R07/01/"
FILES = ["3_koukyoshisetsu_barieer_free_wc.csv", "4_tonaitetsudoueki_barrier-free-wc.csv"]
NEAR = 400  # metres in a straight line; the street is longer

EN = dict(l.split("=") for l in """ふれあいの湯=Fureai-no-yu Public Bath
アカデミー湯島=Academy Yushima
アクアフィールド芝公園=Aqua Field Shiba Park
シティハイツ神明=City Heights Shimmei
上野地区センター（上野区民館）=Ueno District Center
上野恩賜公園=Ueno Park
中ノ橋際公衆便所=Nakanohashi Bridge public toilet
二ノ橋際公衆便所=Ninohashi Bridge public toilet
代々木みどり公園=Yoyogi Midori Park
代々木二丁目あおい公園=Yoyogi 2-chome Aoi Park
六本木西公園=Roppongi-nishi Park
北青山一丁目児童遊園=Kita-Aoyama 1-chome Playground
北青山高齢者在宅サービスセンター=Kita-Aoyama senior day center
区民ギャラリー=Shinjuku Citizens' Gallery
千駄ヶ谷駅前公衆便所=Public toilet at Sendagaya Station
南麻布いきいきプラザ=Minami-Azabu Iki-Iki Plaza
南麻布高齢者在宅サービスセンター=Minami-Azabu senior day center
台東区立　黒門児童遊園=Kuromon Playground
台東区立したまちミュージアム=Shitamachi Museum
台東区立旧東京音楽学校奏楽堂=Former Tokyo Music School Sogakudo Hall
地域交流センター代々木の杜=Yoyogi-no-mori Community Center
地方独立行政法人東京都立病院機構　東京都立大久保病院=Tokyo Metropolitan Okubo Hospital
恩賜上野動物園=Ueno Zoo
文京区教育センター（青少年プラザ）=Bunkyo Education Center (Youth Plaza)
新宿区役所本庁舎=Shinjuku City Office, main building
新宿区役所第一分庁舎=Shinjuku City Office, annex 1
新宿区立みなみもと町公園=Minamimoto-machi Park
新宿区立大久保公園=Okubo Park
新宿区立戸山公衆便所=Toyama public toilet
新宿区立新宿中央公園=Shinjuku Central Park
新宿区立新宿西口地下第二公衆便所=Shinjuku West Exit underground public toilet no. 2
新宿区立新宿駅東南口公衆便所=Public toilet at Shinjuku Station southeast exit
新宿区立西武新宿駅前公衆便所=Public toilet at Seibu-Shinjuku Station
新宿文化センター=Shinjuku Bunka Center
新宿消防署西新宿出張所=Nishi-Shinjuku fire station
新宿第一生命ビルディング=Shinjuku Daiichi Seimei Building
新宿都税事務所=Shinjuku metropolitan tax office
新花公園=Shinhana Park
旧岩崎邸庭園=Kyu-Iwasaki-tei Gardens
旧芝離宮恩賜庭園=Kyu-Shiba-rikyu Gardens
明治公園=Meiji Park
東京体育館=Tokyo Metropolitan Gymnasium
東京文化会館=Tokyo Bunka Kaikan
東京都人権プラザ=Tokyo Human Rights Plaza
東京都庁第一本庁舎=Tokyo Government Building No. 1
東京都庁第二本庁舎=Tokyo Government Building No. 2
東京都水道局港営業所=Waterworks Bureau, Minato office
東京都立産業貿易センター台東館=Tokyo Metropolitan Industrial Trade Center Taito
台東区雷門地区センター=Taito City Kaminarimon District Center
台東区立台東区民会館=Taito Civic Hall
浅草保健相談センター=Asakusa Health Center
江戸たいとう伝統工芸館=Edo Taito Traditional Crafts Center
台東区立浅草公会堂=Asakusa Public Hall
台東区立　花川戸公園=Hanakawado Park
台東区立　隅田公園=Sumida Park
浅草文化観光センター=Asakusa Culture Tourist Information Center
駒形橋際公衆トイレ=Public toilet by Komagata Bridge
木馬館前公衆トイレ=Public toilet in front of the Mokubakan theater
東京都立産業貿易センター浜松町館=Tokyo Metropolitan Industrial Trade Center Hamamatsucho
東京都美術館=Tokyo Metropolitan Art Museum
東京都議会議事堂=Tokyo Metropolitan Assembly Building
東新宿保健センター=Higashi-Shinjuku Health Center
桑田記念児童遊園=Kuwata Memorial Playground
檜町公園=Hinokicho Park
浜離宮恩賜庭園=Hama-rikyu Gardens
港区みなと保健所=Minato Public Health Center
港区国際交流スペース=Minato International Exchange Space
港区役所庁舎=Minato City Office
港区立みなと図書館=Minato Library
港区立エコプラザ=Minato Eco-Plaza
港区立一ノ橋際公衆トイレ=Ichinohashi Bridge public toilet
港区立芝公園管理事務所横だれでもトイレ=Toilet beside the Minato City Shiba Park office
港区立芝給水所公園運動場=Shiba Kyusuijo Park sports ground
港区立赤坂図書館=Akasaka Library
港区立麻布図書館=Azabu Library
港都税事務所=Minato metropolitan tax office
湯島天神境内公衆便所=Public toilet in Yushima Tenjin's grounds
環境学習情報センター=Environmental Learning Information Center
産業会館（BIZ新宿）=BIZ Shinjuku
神明いきいきプラザ=Shimmei Iki-Iki Plaza
網代公園=Ajiro Park
芝公園=Shiba Park
芝公園区民協働スペース=Shiba Park community space
芝高齢者在宅サービスセンター=Shiba senior day center
西郷銅像下公衆トイレ=Public toilet below the Saigo Takamori statue
青山霊園=Aoyama Cemetery
青葉公園=Aoba Park
飯倉いきいきプラザ=Iikura Iki-Iki Plaza
飯倉公園=Iikura Park
麻布十番公共駐車場=Azabu-juban public parking garage""".splitlines())
RAIL = {"東京地下鉄": ("Tokyo Metro", "東京メトロ"), "東日本旅客鉄道": ("JR East", "JR東日本"), "小田急電鉄": ("Odakyu", "小田急"), "京成電鉄": ("Keisei", "京成"),
        "京王電鉄": ("Keio", "京王"), "ゆりかもめ": ("Yurikamome", "ゆりかもめ"), "東武鉄道": ("Tobu", "東武"), "首都圏新都市鉄道": ("Tsukuba Express", "つくばエクスプレス"), "西武鉄道": ("Seibu", "西武"), "東京モノレール": ("Tokyo Monorail", "東京モノレール")}
STA = dict(x.split("=") for x in "浅草=Asakusa 田原町=Tawaramachi 汐留=Shiodome 京成上野=Keisei-Ueno 新宿=Shinjuku 南新宿=Minami-Shinjuku モノレール浜松町=Hamamatsucho 上野=Ueno 上野広小路=Ueno-hirokoji 乃木坂=Nogizaka 仲御徒町=Naka-okachimachi "
           "六本木=Roppongi 新宿三丁目=Shinjuku-sanchome 東新宿=Higashi-shinjuku 湯島=Yushima 青山一丁目=Aoyama-itchome 麻布十番=Azabu-juban 代々木=Yoyogi 千駄ケ谷=Sendagaya 御徒町=Okachimachi 浜松町=Hamamatsucho 西武新宿=Seibu-Shinjuku "
           "芝公園=Shibakoen 上野御徒町=Ueno-okachimachi 国立競技場=Kokuritsu-kyogijo 大門=Daimon 新宿西口=Shinjuku-nishiguchi 西新宿五丁目=Nishi-shinjuku-gochome 赤羽橋=Akabanebashi 都庁前=Tochomae".split())
LINE = {"浅草線": ("Asakusa Line", "A"), "三田線": ("Mita Line", "I"), "新宿線": ("Shinjuku Line", "S"), "大江戸線": ("Oedo Line", "E")}
# Where exactly, when the source's own name for the toilet says so. First match wins; no match = no English spot, the Japanese name is always kept.
SPOT = [l.split("=") for l in """パンダのふるさと=Panda area
ゴリラ舎横=beside the gorilla house
子ども動物園=children's zoo entrance building
弁天門横=beside the Bentenmon gate
日本の動物舎=Japanese animals area
旧正門前=by the old main gate
東園中央広場=East Garden, central square
東園無料休憩所=East Garden, free rest house
東園見晴台=East Garden, lookout
東園象舎前=East Garden, by the elephant house
西園休憩所脇=West Garden, beside the rest house
授乳室内=inside the nursing room
講堂ロビー=auditorium lobby
ギャラリー横=beside the gallery
レストラン横=beside the restaurant
企画展示室横=beside the special exhibition rooms
公募=beside the public exhibition rooms
展示室東側=east of the exhibition room
カフェ横=beside the cafe
カフェカメレオン=in front of Cafe Chameleon
エントランスロビー横右=entrance lobby, right
エントランスロビー横左=entrance lobby, left
サブアリーナ前=in front of the sub arena
25mプール=25 m pool
50mプール=50 m pool
プール観客席=pool seating
エレベーターホール前=by the elevators
ELVホール=elevator hall
メインエントランス=main entrance
会議室前=by the meeting rooms
北休憩スペース=north rest area
南休憩スペース=south rest area
選手更衣室前=by the athletes' changing room
ホワイエ東側=foyer, east side
ホワイエ西側=foyer, west side
ロビー西側=lobby, west side
楽屋下手=backstage
入谷改札側=Iriya gate side
公園改札側=Park gate side
新幹線=Shinkansen area
鷹の御茶屋横=beside the Taka-no-ochaya teahouse
野外卓広場横=beside the picnic area
サービスセンター裏=behind the service center
入り口近く=near the entrance
入口横=beside the entrance
富士見台=Fujimidai
水の広場=Water Plaza
芝生広場=lawn
ちびっこ広場=children's play area
スポーツコーナー=sports corner
事務所脇=beside the office
青山墓地中央交差点=corner of the central crossing
集会室=meeting room
更衣室=changing room
女子トイレ側=women's side
男子トイレ側=men's side
北東=northeast
北西=northwest
南東=southeast
南西=southwest
行政棟=administration building
議会棟=assembly building
管理棟=management building
中央=center
北側=north side
南側=south side
北45階=north tower, 45th floor
南45階=south tower, 45th floor""".splitlines()]
# Notes a visitor needs: (piece of the Japanese note, English). Internal history ("moved from the north side") is left out.
NOTES = [l.split("=") for l in """有料公園につき、開園時間のみ=Inside a garden with an entry fee: ticket holders only, in opening hours.
※休園日／年末年始=Closed Dec 29 to Jan 1.
月曜日、年末年始（12/29～1/1）休園=Zoo closed on Mondays and Dec 29 to Jan 1.
利用は開園スケジュールに基づく=Only when the zoo is open.
12月29日から1月3日まで及び庁舎点検日=Not available Dec 29 to Jan 3 or on building inspection days.
また都庁舎の点検日=Not available Dec 29 to Jan 3 or on building inspection days.
12月29日から1月3日=Not available Dec 29 to Jan 3.
12月29日～1月3日の閉館時=Not available while closed, Dec 29 to Jan 3.
12/29～1/3除く=Not available Dec 29 to Jan 3.
第一及び第三火曜日=Observatory closed on the 1st and 3rd Tuesday (next day if a holiday).
年末年始（12月29日～31日、１月２日及び３日）=Observatory closed Dec 29 to 31, Jan 2 and 3, and on building inspection days.
日曜・祝日・12月28日：午前9時から午後5時=Sundays, holidays and Dec 28: 9:00 to 17:00.
休業日=Closed on Mondays (some exceptions) and around New Year.
休館日12月31日～1月3日=Closed Dec 31 to Jan 3, Jun 16 to 30 and Sep 16 to 25.
水泳大会の際=Closed during swimming meets.
毎月第4月曜日（第4月曜日が祝日=Closed on the 4th Monday of the month and Dec 29 to Jan 3.
毎月第4月曜日及び年末年始=Closed on the 4th Monday of the month and Dec 29 to Jan 3.
毎月第四月曜日=Closed on the 4th Monday of the month.
毎月第2月曜日=Closed on the 2nd Monday of the month and Dec 29 to Jan 3.
第3日曜日、年末年始=Closed on the 3rd Sunday of the month and Dec 29 to Jan 3.
原則として毎月第2火曜日=Usually closed on the 2nd Tuesday of the month and over New Year.
営業時間内のみ=Only in opening hours.
土日祝の利用については=Weekends and holidays: only when the foundation holds an event.
年末年始は9時=Over New Year: 9:00 to 17:00.
年末年始（12/29～1/3）及び設備点検=Closed Dec 29 to Jan 3 and on inspection days.
日曜日、祝日、年末年始=Closed on Sundays, holidays and Dec 29 to Jan 3.
日曜日・年末年始は休館=Closed on Sundays and over New Year.
月曜日が祝休日の場合=On a Monday holiday it opens, and closes the next weekday instead.
月曜日は休館日ですが=Closed on Mondays. On a Monday holiday it opens, and closes the next weekday instead.
12/28～1/3の期間=Dec 28 to Jan 3: the office is closed, but guards are there and the toilet can be used.
ご来館者用=For visitors to the building, not on closing days.
サブアリーナご利用者用=For people using the sub arena.
プール、トレーニングルーム=For people using the pool or gym.
プールご利用者用=For people using the pool.
メインアリーナご利用者用=For people using the main arena.
会議室〔陸上競技場含む〕=For people using the meeting rooms or track.
公演がない場合=Hours follow the hall; it can close earlier when there is no performance.
特別展開催中の金曜日=Follows museum hours. Closed on the 1st and 3rd Monday and over New Year; special exhibitions close on Mondays. Fridays until 20:00 during special exhibitions.
毎週月曜日、第２週日曜日休館=Closed on Mondays, the 2nd Sunday and Dec 29 to Jan 3.
土曜日、日曜日、祝日及び12月29日=Not available on weekends, holidays and Dec 29 to Jan 3. Longer hours on some Tuesdays and on the 4th Sunday.
集会室利用時のみ=Only for people using the meeting room.
両施設の開館時間内=Sundays and holidays: only the Youth Plaza is open (9:00 to 21:00).
改札外コンコース=Outside the ticket gates.
ホーム階=On the platform level.
おむつ交換台は大型ベッドと兼用=The adult-size bed is also the changing table.
大型ベッドをおむつ交換台として=The adult-size bed is also the changing table.
内部のみ案内=Signs inside the building only.""".splitlines()]
NEW_YEAR = "Not available Dec 29 to Jan 3."
DOOR = {"A": "button", "B": "sensor", "C": "slide", "D": "swing"}
DAYS = [d + "曜日" for d in "月火水木金土日"] + ["祝日"]
nk = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s)).strip()
yes = lambda s: {"○": 1, "〇": 1, "×": 0}.get(s[:1], 1 if s.startswith("△") else None)
dist = lambda a, b: math.hypot((a[0] - b[0]) * 90500, (a[1] - b[1]) * 111000)
clean = lambda r: {k.strip(): v.strip() for k, v in r.items() if k}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "tokyo-step-free/1.0"}), timeout=60).read()


def hours(s):
    if not s: return None
    if s in ("終日_終日", "0000_2400", "0000_2359"): return "24h"
    if s == "始発_終車": return "trains"
    m = re.fullmatch(r"(始発|\d{3,4})_(終車|\d{4})", s) or sys.exit(f"hours not understood: {s!r}")
    f = lambda t: {"始発": "first", "終車": "last"}.get(t) or f"{t.zfill(4)[:2]}:{t[-2:]}"
    return f"{f(m[1])}-{f(m[2])}"


def floor(s):
    """'1F' -> 1F; the odd ones ('B1FS', '3F(右)', 'N45F') lose their extras; LBF is the museum's own name for its lobby basement."""
    s = nk(s); return (re.search(r"LB|B?\d+", s) or sys.exit(f"floor not understood: {s!r}"))[0] + "F"


offline = "--offline" in sys.argv
RAW.mkdir(parents=True, exist_ok=True)
if not offline:
    for f in FILES: (RAW / f).write_bytes(get(BASE + f))
places = json.loads((OUT / "places.json").read_text())
places = (places[0] if isinstance(places, list) else places)["places"]
stations = json.loads((OUT / "stations.json").read_text()); stations = {**stations["paths"], **stations["far"]}
points = [("stations", k, v["c"]) for k, v in stations.items()] + [("places", p["id"], p["coords"]) for p in places]

rows = []
for n, f in enumerate(FILES):
    for i, r in enumerate(csv.DictReader(io.StringIO((RAW / f).read_bytes().decode("cp932", errors="replace")))):
        r = clean(r)
        if r["データの削除年月"] or not (r["経度"] and r["緯度"]): continue
        c = (float(r["経度"]), float(r["緯度"]))
        if min(dist(c, p[2]) for p in points) <= NEAR: rows.append((n, c, r))


def names(n, r):
    if n:
        (en, ja), st = RAIL[r["鉄道会社名"]], nk(r["鉄道駅名"]).replace("ヶ", "ケ")
        return "station", f"{STA[st]} Station ({en})", f"{ja} {st}駅", None
    m = re.fullmatch(r"都営(.+?線)(.+)駅", r["施設名"])
    if m:
        l = LINE[m[1]]; return "station", f"{STA[m[2]]} Station ({l[0]})", f"都営{m[1]} {m[2]}駅", l[1]
    ja = r["施設名"]
    if ja not in EN: sys.exit(f"no English name for {ja}")
    return ("public" if re.search("公衆(便所|トイレ)|だれでもトイレ$", ja) else "park" if re.search("公園$|庭園$|児童遊園$|霊園$", ja) else "building"), EN[ja], nk(ja), None


# one site = one name within 40 m: an office block is one mark on the map, the corners of a zoo stay apart
sites = []
for n, c, r in rows:
    kind, en, ja, line = names(n, r)
    s = next((s for s in sites if s["ja"] == ja and dist(s["c"], c) < 40), None)
    if not s:
        s = {"id": "", "kind": kind, "en": en, "ja": ja, "c": [round(c[0], 6), round(c[1], 6)], "toilets": [], "photos": [], "ids": []}
        if line: s["line"] = line
        sites.append(s)
    raw = " ".join(x for x in (r["その他"], r["備考"]) if x)
    raw = raw.replace("北展望室は当面休室", "").strip()  # out of date: the building's own page has it open again (read 2026-12-29)
    own = [e for k, e in NOTES if k in raw]
    if any("Dec 29 to Jan 3" in e and e != NEW_YEAR for e in own): own = [e for e in own if e != NEW_YEAR]  # a longer note already says it
    spot = next((e for k, e in SPOT if k in nk(r["トイレ名"]) or k in r["トイレ名"]), None)
    t = {"floor": floor(r["設置フロア"]), "name": nk(r["トイレ名"]), "spot": spot, "for": {"女性用": "women", "男性用": "men"}.get(r["性別の分け"], "all"),
         "door": DOOR[r["戸の形式"][0]], "wide": yes(r["車椅子が出入りできる（出入口の有効幅員80cm以上）"]), "turn": yes(r["車椅子が転回できる（直径150cm以上の円が内接できる）"]),
         "back": yes(r["便座に背もたれがある"]), "rails": yes(r["便座に手すりがある"]), "ostomate": yes(r["オストメイト用設備がある"]), "warm": yes(r["オストメイト用設備が温水対応している"]),
         "bed": yes(r["介助用ベッドを備えている"]), "nappy": yes(r["乳幼児用おむつ交換台等を備えている"]), "chair": yes(r["乳幼児用椅子を備えている"]), "call": yes(r["非常用呼び出しボタンを設置している"]),
         "hours": [hours(r[d]) for d in DAYS], "note": " ".join(dict.fromkeys(own)) or None, "noteJa": nk(raw) if own else None,
         "seasons": bool(r.get("季節によって利用可能が異なる場合の期間")) or None, "checked": max(r["データの作成年月"], r["データの変更年月"])}
    t["checked"] = f"{t['checked'][:4]}-{t['checked'][4:]}"
    s["toilets"].append({k: v for k, v in t.items() if v is not None or k in ("turn", "bed")})
    p = r["写真データ（トイレ内）"] or r["写真データ（トイレの入り口）"]
    s["ids"].append("-".join(r[k] for k in (("管理者種別番号", "部局番号", "施設種別番号", "施設通し番号", "施設内トイレ通し番号") if n == 0 else ("管理者種別番号", "鉄道駅通し番号", "鉄道駅内トイレ通し番号"))))
    s["photos"].append(p.replace("http://www.opendata.metro.tokyo.jp", "https://www.opendata.metro.tokyo.lg.jp"))

sites.sort(key=lambda s: (s["ja"], s["c"]))
best = lambda t: (t["bed"] or 0, t["turn"] or 0, t["ostomate"] or 0, t["for"] == "all")
for s in sites:  # best equipped first; the photo is of that one
    order = sorted(range(len(s["toilets"])), key=lambda i: best(s["toilets"][i]), reverse=True)
    s["toilets"], s["photos"] = [s["toilets"][i] for i in order], [s["photos"][i] for i in order]
    s["id"] = s.pop("ids")[order[0]]
assert len({s["id"] for s in sites}) == len(sites), "two sites share an id"

# ---------- photos ----------
used = [s["photos"][0] for s in sites]  # the source gives one photo to two different toilets once: we can't tell whose it is, so neither gets it
pics = OUT / "toilets"; pics.mkdir(exist_ok=True); got = 0
for s in sites:
    url, f = s.pop("photos")[0], pics / f"{s['id']}.webp"
    if used.count(url) > 1: url = None
    if url and not f.exists() and not offline:
        from PIL import Image, ImageOps
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(get(url)))).convert("RGB"); im.thumbnail((560, 560)); im.save(f, "WEBP", quality=62, method=6)  # new file: camera data is not carried over
        except Exception as e:
            print("no photo:", s["en"], url, e)
        time.sleep(.4)
    if url and f.exists(): s["photo"] = f"data/toilets/{f.name}"; got += 1
keep = {f"{s['id']}.webp" for s in sites}
for f in pics.glob("*.webp"):
    if f.name not in keep: f.unlink()

near = {"stations": {}, "places": {}}
for kind, k, c in points:
    d = sorted((round(dist(c, s["c"]) / 10) * 10, s["id"]) for s in sites)
    near[kind][k] = [[i, m] for m, i in d if m <= NEAR]
out = {"meta": {"source": "https://catalog.data.metro.tokyo.lg.jp/dataset/t000054d0000000342", "edition": "FY2025", "licence": "CC BY 4.0", "changed": "selected, translated, photos made smaller",
                "credit": {"en": "Toilets and photos: Bureau of Social Welfare, Tokyo Metropolitan Government, CC BY 4.0, changed by us", "ja": "トイレ情報・写真：東京都福祉局（CC BY 4.0）を加工して作成"},
                "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun", "holiday"], "nearM": NEAR, "nearIs": "straight line"},
       "sites": sites, "near": near}
(OUT / "toilets.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
T = [t for s in sites for t in s["toilets"]]
print(f"{len(sites)} sites, {len(T)} toilets, {got} photos, beds {sum(t['bed'] == 1 for t in T)}, ostomate {sum(t['ostomate'] == 1 for t in T)}, turning circle {sum(t['turn'] == 1 for t in T)}")
print("nothing within", NEAR, "m:", [k for x in near.values() for k, v in x.items() if not v] or "none", "| notes left out:", sum(1 for _, _, r in rows if (r["その他"] or r["備考"]) and not any(k in r["その他"] + " " + r["備考"] for k, _ in NOTES)))
