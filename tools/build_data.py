"""Tokyo Step-Free: turns the official Toei files into the app's data. One command, also for new months:

    python3 tools/build_data.py            downloads the newest files, archives this month's lift dates, rebuilds app/data and the feed
    python3 tools/build_data.py --offline  rebuilds from the files already in data/ and build/

Sources (CC BY 4.0, Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public Transportation):
GTFS with pathways for 12 Oedo stations, and the monthly lift inspection CSV (its address holds one month only, so each is archived
in data/lifts/<yyyy-mm>.csv). Nothing is guessed: a lift date we cannot match to a lift in the paths file warns for the whole station.
"""
import csv, datetime as dt, heapq, io, json, math, re, sys, unicodedata, urllib.request, zipfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUILD, OUT = ROOT / "build", ROOT / "app/data"
GTFS = "https://api-public.odpt.org/api/v4/files/Toei/data/Toei-Train-GTFS-Pathway.zip"
LIFTS = "https://www.opendata.metro.tokyo.lg.jp/kotsu/130001_bureau-of-transportation.csv"
IDS = {"402": "shinjuku-nishiguchi", "403": "higashi-shinjuku", "410": "ueno-okachimachi", "421": "daimon", "422": "akabanebashi", "423": "azabu-juban",
       "424": "roppongi", "425": "aoyama-itchome", "426": "kokuritsu-kyogijo", "427": "yoyogi", "428": "shinjuku", "429": "tochomae"}
CODE = {k: f"E-{int(k) - 401:02d}" for k in IDS}
OEDO = "4"
WALK = 45  # metres a minute inside a station: slower than the usual 60-80, so a plan never depends on hurrying
LIFT_MIN, GATE_MIN = 2, 0.5
JST = dt.timezone(dt.timedelta(hours=9))


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "tokyo-step-free/1.0"}), timeout=60).read()


def rows(b):
    return list(csv.DictReader(io.StringIO(b.decode("utf-8-sig"))))


sys.path.insert(0, str(Path(__file__).parent))
from place_en import place_en  # noqa: E402
from exit_names import exit_name  # noqa: E402
from station_link import add_link  # noqa: E402


def norm(s):
    """Floors and locations are written with mixed-width characters: one spelling, so a lift is the same lift in every file."""
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).replace("~", "～").replace("〜", "～").replace("大江戸改札階", "大江戸線改札階")


BUILD.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
if "--offline" not in sys.argv:
    (BUILD / "gtfs.zip").write_bytes(get(GTFS))
    raw = get(LIFTS); ms = {r["点検日"][:7].replace("/", "-") for r in rows(raw) if r["点検日"]}
    if len(ms) != 1:
        sys.exit(f"lift file covers {sorted(ms)}: expected exactly one month, check it by hand")
    m = ms.pop(); (ROOT / "data/lifts" / f"{m}.csv").write_bytes(raw)
    src = json.loads((ROOT / "data/lifts/sources.json").read_text()); (ROOT / "data/lifts/sources.json").write_text(json.dumps({**src, m: "open"}, sort_keys=True) + "\n")  # the open table replaces dates read from a PDF
    (BUILD / "fetched.txt").write_text(dt.datetime.now(JST).date().isoformat())
# "open": Toei's open data table (CC BY 4.0). "pdf": read from the schedules on Toei's website, whose reuse is not settled: --no-pdf builds without them (tools/variant.sh).
SOURCE, NO_PDF = json.loads((ROOT / "data/lifts/sources.json").read_text()), "--no-pdf" in sys.argv
fetched = (BUILD / "fetched.txt").read_text().strip()
z = zipfile.ZipFile(BUILD / "gtfs.zip")
g = lambda n: rows(z.read(n + ".txt"))
stops = {s["stop_id"]: s for s in g("stops")}
en = {t["field_value"]: t["translation"] for t in g("translations") if t["table_name"] == "stops" and t["language"] == "en"}


def top(i):
    while stops[i]["parent_station"]:
        i = stops[i]["parent_station"]
    return i


# ---------- lift closures ----------
closures, stations, months = [], {}, []
for f in sorted((ROOT / "data/lifts").glob("*.csv")):
    if NO_PDF and SOURCE[f.stem] == "pdf":
        continue
    months.append(f.stem)
    for r in rows(f.read_bytes()):
        code = r["駅コード"]
        stations.setdefault(code, {"code": code, "en": r["駅名_英語"], "ja": r["駅名_日本語"], "line": r["路線コード"]})
        d = r["点検日"].replace("/", "-")
        closures.append({"lift": r["エレベータID"], "code": code, "floors": norm(r["停止階"]).replace("～", "-"), "where": norm(r["設置場所"]), "whereEn": place_en(norm(r["設置場所"])), "date": d or None, "month": f.stem,
                         "from": r["点検開始時間"], "to": r["点検終了時間"], "route": {"TRUE": True, "FALSE": False}.get(r["バリアフリー1ルート用"])})
# every Toei subway station, also those with no closure this month
LINE = {"1": "A", "2": "I", "3": "S", "4": "E"}
rt = {t["trip_id"]: t["route_id"] for t in g("trips")}
for r in g("stop_times"):
    l = LINE.get(rt[r["trip_id"]])
    if l:
        t = top(r["stop_id"]); code = f"{l}-{int(t) % 100 - (l == 'E'):02d}"  # Oedo ids run one ahead of its station numbers
        if code not in stations:
            n = stops[t]["stop_name"]; stations[code] = {"code": code, "en": en.get(n, n), "ja": n, "line": l}
        if stations[code]["ja"].replace("ヶ", "ケ") != stops[t]["stop_name"].replace("ヶ", "ケ"):
            sys.exit(f"station code {code}: lift file says {stations[code]['ja']}, timetable says {stops[t]['stop_name']}")
        stations[code]["stop"] = t
        stations[code]["en"] = stations[code]["en"] or en.get(stops[t]["stop_name"], "")
# Stations that Toei's list leaves out, because another railway runs the station or its elevators (the notes under the PDF schedules say so).
# No closure can ever show up for them, so "no closure listed" would be false there: they carry the name of who runs them.
other = {r["station_code"]: {"en": r["run_by_en"], "ja": r["run_by_ja"], "what": r["what"]} for r in rows((ROOT / "data/not-listed.csv").read_bytes())}
LIST = {}  # Toei's elevators by station: from the open tables, and from the PDFs for the ones that no open table has named yet
for f in sorted((ROOT / "data/lifts").glob("*.csv")):
    if SOURCE[f.stem] == "open":
        for r in rows(f.read_bytes()):
            LIST[(r["駅コード"], norm(r["停止階"]), norm(r["設置場所"]))] = "open"
if not NO_PDF:
    for r in rows((ROOT / "data/lift-list.csv").read_bytes()):
        LIST.setdefault((r["station_code"], norm(r["floors"]), norm(r["location"])), "pdf")
missing = set() if NO_PDF else set(stations) - {r["station_code"] for r in rows((ROOT / "data/lift-list.csv").read_bytes())} - {c["code"] for c in closures}
if not NO_PDF and missing != set(other):
    sys.exit(f"stations not in Toei's list: {sorted(missing)}, but data/not-listed.csv has {sorted(other)}")
for c, o in other.items():
    stations[c]["other"] = o
for (c, f, w), src in sorted(LIST.items(), key=lambda x: ("地上出入口" not in x[0][2], x[0][1].replace("B", "~"), x[0][2])):  # the street first, then down
    stations[c].setdefault("lifts", []).append({"f": f.replace("～", "-"), "ja": w, "en": place_en(w), "src": src})
match = [{**m, "key": f"{m['station_code']}|{norm(m['floors'])}|{norm(m['location'])}"} for m in rows((ROOT / "data/lift-matching.csv").read_bytes())]
for c in closures:
    c["key"] = f"{c['code']}|{c['floors'].replace('-', '～')}|{c['where']}"

# ---------- paths inside the 12 stations ----------
INSIDE = json.loads((ROOT / "data/inside.json").read_text())["stations"] if (ROOT / "data/inside.json").exists() else {}  # slopes and widths, from the ministry
by = defaultdict(list)
for p in add_link(stops, g("pathways")):
    by[top(p["from_stop_id"])].append(p)
paths = {}
# One more station, off the Oedo Line: Asakusa, for Senso-ji, by the Asakusa Line from Daimon. Toei's list names all its elevators, but no file has the way between them.
HUB2 = {"gtfs": "421", "split": 139.7546, "street": "A-09|1F～B1F|A1地上出入口～1番線改札口(浅草線)", "p1": "A-09|B1F～B3F|1番線改札口～連絡通路", "p2": "A-09|B1F～B3F|2番線改札口～連絡通路"}
FAR = {"slug": "asakusa", "stop": "118", "code": "A-18", "hub": "daimon", "exit": "A2b", "at": [139.79614, 35.70856], "along": range(109, 119), "lifts": ["A-18|1F～B3F|A2b地上出入口～改札口", "A-18|B3F～B4F|改札口～1番線ホーム", "A-18|B3F～B4F|改札口～2番線ホーム"], "walk": [100, 60]}  # at: the exit in OpenStreetMap (ref A2b, wheelchair=yes); along: the stations from Daimon; walk: metres inside, our estimate, on the long side
for sid, slug in IDS.items():
    ps = by[sid]
    par = {}
    def find(x):
        par.setdefault(x, x)
        while par[x] != x:
            x = par[x]
        return x
    for p in ps:
        if p["pathway_mode"] == "5":
            par[find(p["from_stop_id"])] = find(p["to_stop_id"])
    lifts = defaultdict(set)
    for p in ps:
        if p["pathway_mode"] == "5":
            lifts[find(p["from_stop_id"])] |= {p["from_stop_id"], p["to_stop_id"]}
    key, info = {}, []
    for n, ns in enumerate(sorted(lifts.values(), key=lambda s: (-max(float(stops[x]["level_id"]) for x in s), min(s))), 1):
        ref = f"L{n}"
        for x in ns:
            key[x] = ref
        pts = [(float(stops[x]["stop_lat"]), float(stops[x]["stop_lon"])) for x in ns]
        official = [m["key"] for m in match if m["station_code"] == CODE[sid] and any(math.hypot((a - float(m["gtfs_lat"])) * 111000, (b - float(m["gtfs_lon"])) * 90500) < 3 for a, b in pts)]
        info.append({"ref": ref, "levels": sorted({float(stops[x]["level_id"]) for x in ns}, reverse=True), "official": official})
    adj = defaultdict(list)
    for p in ps:
        m, a, b = p["pathway_mode"], p["from_stop_id"], p["to_stop_id"]
        if m in ("2", "3", "4"):  # stairs, moving walkways and escalators are never part of a step-free path
            continue
        L = float(p.get("length") or 0)
        if not L:
            L = math.hypot((float(stops[a]["stop_lat"]) - float(stops[b]["stop_lat"])) * 111000, (float(stops[a]["stop_lon"]) - float(stops[b]["stop_lon"])) * 90500)
        cost = L / WALK if m == "1" else GATE_MIN if m in ("6", "7") else LIFT_MIN / 2
        adj[a].append((b, m, L, cost))
        if p["is_bidirectional"] == "1":
            adj[b].append((a, m, L, cost))

    def route(src, dst):
        """Quickest step-free way from src to any node in dst: [(kind, ...)], or None."""
        q, best, prev = [(0, src)], {src: 0}, {}
        while q:
            c, x = heapq.heappop(q)
            if c > best[x]:
                continue
            if x in dst:
                break
            for y, m, L, w in adj[x]:
                if c + w < best.get(y, 1e9):
                    best[y] = c + w; prev[y] = (x, m, L); heapq.heappush(q, (c + w, y))
        else:
            return None
        chain = []
        while x != src:
            y, m, L = prev[x]; chain.append((y, x, m, L)); x = y
        steps = []
        for a, b, m, L in reversed(chain):
            la, lb = float(stops[a]["level_id"]), float(stops[b]["level_id"])
            if m == "5":
                if steps and steps[-1]["k"] == "lift" and steps[-1]["ref"] == key[a]:
                    steps[-1]["to"] = lb
                else:
                    steps.append({"k": "lift", "ref": key[a], "from": la, "to": lb})
            elif m in ("6", "7"):
                if not (steps and steps[-1]["k"] == "gate"):
                    steps.append({"k": "gate"})
            elif steps and steps[-1]["k"] == "walk":
                steps[-1]["m"] += L; steps[-1]["to"] = lb
            else:
                steps.append({"k": "walk", "m": L, "from": la, "to": lb})
        # One lift (Aoyama-itchome exit 2) has the same floor at both ends and a 0.8 m "walk" that jumps to the other floor: the lift makes that jump.
        for a, b in zip(steps, steps[1:]):
            if a["k"] == "lift" and a["from"] == a["to"] and b["k"] == "walk":
                a["to"] = b["from"] = b["to"]
            elif b["k"] == "lift" and b["from"] == b["to"] and a["k"] == "walk":
                b["from"] = a["to"] = a["from"]
        steps = [s for s in steps if not (s["k"] == "walk" and s["m"] < 3) and not (s["k"] == "lift" and s["from"] == s["to"])]
        mins = sum(s["m"] / WALK if s["k"] == "walk" else LIFT_MIN + 1 if s["k"] == "lift" else GATE_MIN for s in steps)
        for s in steps:
            if s["k"] == "walk":
                s["m"] = int(round(s["m"] / 5) * 5) or 5; s.pop("from"); s.pop("to")
        return {"min": math.ceil(mins), "steps": steps}

    ent = [i for i in stops if stops[i]["location_type"] == "2" and top(i) == sid]
    board = defaultdict(set)
    for i, s in stops.items():
        if s["location_type"] == "4" and top(i) == sid:
            board[stops[s["parent_station"]]["platform_code"]].add(i)
    way = {}
    for e in ent:
        ins = {pl: route(e, ns) for pl, ns in board.items()}
        outs = {pl: min((r for r in (route(n, {e}) for n in sorted(ns)) if r), key=lambda r: r["min"], default=None) for pl, ns in board.items()}
        if all(ins.values()) and all(outs.values()):
            way[exit_name(sid, stops[e]["stop_name"])] = {"in": ins, "out": outs}
    change = {}
    if sid == "429":  # the line's end and its loop meet here: changing trains means going platform to platform
        for a, na in board.items():
            for b, nb in board.items():
                r = min((r for r in (route(n, nb) for n in sorted(na)) if r), key=lambda r: r["min"], default=None)
                if a != b and r:
                    change[f"{a}-{b}"] = r
    more = {}
    if sid == HUB2["gtfs"]:  # where the Asakusa Line meets the Oedo Line: the file has the elevators up to its ticket gates, one for each platform
        for l in info:
            at = [float(stops[x]["stop_lon"]) for x in key if key[x] == l["ref"]]
            l["also"] = [HUB2["street"] if l["levels"][0] == 0 and l["levels"][-1] == -1 else HUB2["p1"] if l["levels"] == [-1.0, -3.0] and at[0] > HUB2["split"] else HUB2["p2"] if l["levels"] == [-1.0, -3.0] else None]
            l["also"] = [k for k in l["also"] if k]
        gate = {p: {x for x in key if key[x] == next(l["ref"] for l in info if HUB2[f"p{p}"] in l["also"]) and float(stops[x]["level_id"]) == -1} for p in "12"}
        last = [{"k": "gate"}, {"k": "walk", "m": 40}]  # the platforms of the other line are not in the file: the last metres are our estimate
        def far(r, first):
            return r and {"min": math.ceil(r["min"] + GATE_MIN + 40 / WALK), "steps": last[::-1] + r["steps"] if first else r["steps"] + last, "guess": True}
        best = lambda rs: min((r for r in rs if r), key=lambda r: r["min"], default=None)
        link = {**{f"{p}-A2": far(best(route(n, gate["2"]) for n in sorted(ns)), False) for p, ns in board.items()}, **{f"A1-{p}": far(best(route(n, ns) for n in sorted(gate["1"])), True) for p, ns in board.items()}}
        also = {exit_name(sid, stops[e]["stop_name"]): {"in": {"A2": far(route(e, gate["2"]), False)}, "out": {"A1": far(best(route(n, {e}) for n in sorted(gate["1"])), True)}} for e in ent if exit_name(sid, stops[e]["stop_name"]) in way}
        assert all(link.values()) and all(v for w in also.values() for d in w.values() for v in d.values())
        more = {"link": link, "also": also}
    s = stops[sid]
    paths[slug] = {"code": CODE[sid], "en": en.get(s["stop_name"], s["stop_name"]), "ja": s["stop_name"], "gtfs": sid,
                   "c": [round(float(s["stop_lon"]), 5), round(float(s["stop_lat"]), 5)], "lifts": info, "ways": way, **({"change": change} if change else {}), **({"inside": {**INSIDE[slug], "ways": {e: INSIDE[slug]["ways"][e] for e in way if e in INSIDE[slug]["ways"]}}} if slug in INSIDE else {}), **more}

# ---------- trains between the 12 stations (Oedo line) ----------
trips = {t["trip_id"]: t for t in g("trips") if t["route_id"] == OEDO}
seq = defaultdict(list)
for r in g("stop_times"):
    if r["trip_id"] in trips:
        seq[r["trip_id"]].append(r)
slot = lambda i: (top(i), stops[i]["platform_code"]) if top(i) in IDS else None
tm = lambda t: int(t[:2]) * 60 + int(t[3:5])
trains = defaultdict(list)
for t, xs in seq.items():
    xs.sort(key=lambda r: int(r["stop_sequence"]))
    leg = [[IDS[slot(r["stop_id"])[0]], slot(r["stop_id"])[1], tm(r["departure_time"])] for r in xs if slot(r["stop_id"])]
    if len(leg) > 1:
        trains[trips[t]["service_id"]].append(leg)
order = list(IDS.values())
# the Asakusa Line between Daimon and Asakusa: [leaves, arrives] for each timetable
line2 = {"there": defaultdict(list), "back": defaultdict(list)}; hub_far = defaultdict(list); trip2 = {t["trip_id"]: t for t in g("trips") if t["route_id"] == "1"}
for r in g("stop_times"):
    if r["trip_id"] in trip2 and top(r["stop_id"]) in ("109", FAR["stop"]):
        hub_far[r["trip_id"]].append((int(r["stop_sequence"]), top(r["stop_id"]), tm(r["departure_time"]), tm(r["arrival_time"])))
for t, xs in hub_far.items():
    xs.sort()
    if len(xs) == 2:
        line2["there" if xs[0][1] == "109" else "back"][trip2[t]["service_id"]].append([xs[0][2], xs[1][3]])
line2 = {k: {s: sorted(l) for s, l in v.items()} for k, v in line2.items()}
a, b = FAR["walk"]; up = lambda n: {"k": "lift", "ref": n}
names = {k for k in LIST if k[0] == FAR["code"]}; assert {tuple(k.split("|")) for k in FAR["lifts"]} == names or NO_PDF, names
f = stops[FAR["stop"]]; m2 = math.ceil((a + b) / WALK + 2 * (LIFT_MIN + 1) + GATE_MIN)
far_ = {FAR["slug"]: {"code": FAR["code"], "en": en.get(f["stop_name"], f["stop_name"]), "ja": f["stop_name"], "gtfs": FAR["stop"], "c": [round(float(f["stop_lon"]), 5), round(float(f["stop_lat"]), 5)], "exit": {"name": FAR["exit"], "at": FAR["at"]}, "track": [[round(float(stops[str(i)]["stop_lon"]), 5), round(float(stops[str(i)]["stop_lat"]), 5)] for i in reversed(FAR["along"])], "hub": FAR["hub"], "guess": True,
    "lifts": [{"ref": f"L{i + 1}", "levels": [0, -3] if not i else [-3, -4], "official": [k]} for i, k in enumerate(FAR["lifts"])],
    "ways": {FAR["exit"]: {"in": {"1": {"min": m2, "guess": True, "steps": [{**up("L1"), "from": 0, "to": -3}, {"k": "walk", "m": a}, {"k": "gate"}, {**up("L2"), "from": -3, "to": -4}, {"k": "walk", "m": b}]}},
                             "out": {"2": {"min": m2, "guess": True, "steps": [{"k": "walk", "m": b}, {**up("L3"), "from": -4, "to": -3}, {"k": "gate"}, {"k": "walk", "m": a}, {**up("L1"), "from": -3, "to": 0}]}}}}}}
trains = {s: [[x for a, p, m in l for x in (order.index(a), int(p), m)] for l in sorted(ls, key=lambda l: l[0][2])] for s, ls in trains.items()}
cal = [[c["service_id"], [c[d] == "1" for d in ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")], c["start_date"], c["end_date"]] for c in g("calendar")]
exc = [[c["service_id"], c["date"], c["exception_type"]] for c in g("calendar_dates")]
feed = g("feed_info")[0]

meta = {"fetched": fetched, "timetable": feed["feed_version"], "timetableFrom": feed["feed_start_date"], "timetableTo": feed["feed_end_date"], "months": months, "sources": {m: SOURCE[m] for m in months}}
dump = lambda n, o: (OUT / n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "\n")
dump("stations.json", {"meta": meta, "paths": paths, "far": far_, "all": sorted(stations.values(), key=lambda s: s["code"])})
dump("closures.json", {"meta": meta, "closures": closures})
dump("trains.json", {"meta": meta, "order": order, "calendar": cal, "exceptions": exc, "trains": trains, "far": {FAR["slug"]: {"hub": FAR["hub"], **line2}}})

for k, p in paths.items():
    print(f"{p['code']} {p['en']:<22} step-free entrances: {', '.join(p['ways']) or 'NONE IN THE DATA'}  lifts {len(p['lifts'])}")
keys = {m["key"] for m in match}
un = sorted({c["key"] for c in closures if c["code"] in {p["code"] for p in paths.values()} and c["key"] not in keys})
for k, p in paths.items():
    for e, w in p["ways"].items():
        out = [s["ref"] for s in next(iter(w["in"].values()))["steps"] if s["k"] == "lift" and not next(l for l in p["lifts"] if l["ref"] == s["ref"])["official"]]
        if out:
            print(f"   {p['code']} {p['en']} {e}: lift {out} is not in the Toei list")
both = [c for c, s in stations.items() if any("地上出入口" in l["ja"] for l in s.get("lifts", [])) and any("ホーム" in l["ja"] for l in s["lifts"])]
print("Toei's list names a street elevator and a platform elevator at", len(both), "of", len(stations), "station numbers")
print("closures", len(closures), "months", months, "| not matched to a lift (station-level warning):", un or "none")
