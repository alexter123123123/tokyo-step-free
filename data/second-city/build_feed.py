"""The Yokohama dates as GTFS-Realtime Service Alerts (pb + JSON), with the rules of tokyo/tools/build_feed.py.
    python3 build_feed.py 2027-01 Train.zip [outdir]
Train.zip is the official "Yokohama Municipal Subway" GTFS (https://ckan.odpt.org/dataset/yokohama_municipal_train; free registration, its own
licence). Stop and route ids are only ever read from that file, by station name on the line; a station not found exactly once stops the run.
Not yet run on the real file: we have no access key for it. Needs: pip install gtfs-realtime-bindings"""
import csv, datetime as dt, hashlib, io, json, re, sys, time, unicodedata, zipfile
from collections import defaultdict
from pathlib import Path
from google.protobuf import json_format
from google.transit import gtfs_realtime_pb2 as rt

HERE = Path(__file__).resolve().parent; month, gtfs = sys.argv[1:3]; out = Path(sys.argv[3]) if len(sys.argv) > 3 else HERE / "feed"
JST = dt.timezone(dt.timedelta(hours=9)); NOTICE = "https://www.city.yokohama.lg.jp/kotsu/sub/kouji/ev_esc.html"
n = lambda s: re.sub(r"\s+|駅$|[(（].*[)）]$", "", unicodedata.normalize("NFKC", s)).replace("ヶ", "ケ").replace("三ツ沢", "三ッ沢")
at = lambda d, t: int(dt.datetime.strptime(f"{d} {t}", "%Y/%m/%d %H:%M").replace(tzinfo=JST).timestamp())
Z = zipfile.ZipFile(gtfs); read = lambda f: list(csv.DictReader(io.TextIOWrapper(Z.open(f), "utf-8-sig")))
stops = {s["stop_id"]: s for s in read("stops.txt")}; agency = read("agency.txt"); assert len(agency) == 1, "more than one agency"
route = {}
for r in read("routes.txt"):
    for L, ja in (("B", "ブルーライン"), ("G", "グリーンライン")):
        if ja in r.get("route_long_name", "") + r.get("route_short_name", ""): route[r["route_id"]] = L
assert sorted(route.values()) == ["B", "G"], f"routes not found exactly once: {route}"
trip = {t["trip_id"]: route[t["route_id"]] for t in read("trips.txt") if t["route_id"] in route}; on = defaultdict(set)
for s in read("stop_times.txt"):
    if L := trip.get(s["trip_id"]): on[L, n(stops[s["stop_id"]]["stop_name"])].add(stops[s["stop_id"]].get("parent_station") or s["stop_id"])
rid = {L: r for r, L in route.items()}

m = rt.FeedMessage(); m.header.gtfs_realtime_version = "2.0"; m.header.incrementality = rt.FeedHeader.FULL_DATASET; m.header.timestamp = int(time.time())
today = dt.datetime.now(JST).strftime("%Y/%m/%d")
for c in csv.DictReader(open(HERE / f"yokohama-{month}.csv", encoding="utf-8-sig")):
    if c["点検日"] < today: continue
    ids, name, day, a_, b_, where = on[c["路線コード"], n(c["駅名_日本語"])], c["駅名_日本語"], c["点検日"], c["点検開始時間"], c["点検終了時間"], c["設置場所"]
    assert len(ids) == 1, f"{name}: {len(ids)} stops in the GTFS"
    sid = next(iter(ids)); e = m.entity.add(); a = e.alert
    e.id = f"{c['駅コード']}-{hashlib.sha1(where.encode()).hexdigest()[:8]}-{day.replace('/', '-')}-{a_[:2]}"  # the PDF has no lift number: station, day, window
    p = a.active_period.add(); p.start, p.end = at(day, a_), at(day, b_)
    i = a.informed_entity.add(); i.agency_id, i.route_id, i.stop_id = agency[0]["agency_id"], rid[c["路線コード"]], sid
    a.cause, a.effect = rt.Alert.MAINTENANCE, rt.Alert.ACCESSIBILITY_ISSUE
    which = "The Noge Chikamichi elevator (run by the city's road office) is" if where else "An elevator at this station is"
    for f, en, ja in ((a.header_text, f"{c['駅コード']}: elevator inspection planned {a_}-{b_}", f"{name}駅：エレベーター点検予定 {a_}～{b_}"),
                      (a.description_text, f"{which} planned to be inspected on {day.replace('/', '-')}, between {a_} and {b_}." + ("" if where else " The notice does not say which elevator, or if another step-free way is open."),
                       f"{where or 'エレベーター'}の点検が{int(day[:4])}年{int(day[5:7])}月{int(day[8:])}日 {a_}～{b_}の時間帯に予定されています。" + ("" if where else "対象のエレベーターと代わりの経路は、元の日程表に記載がありません。")),
                      (a.url, NOTICE, NOTICE)):
        for lang, txt in (("en", en), ("ja", ja)):
            t = f.translation.add(); t.text, t.language = txt, lang
ids = [e.id for e in m.entity]; assert ids and len(ids) == len(set(ids)) and m.IsInitialized()
out.mkdir(exist_ok=True, parents=True); (out / "yokohama-lift-alerts.pb").write_bytes(m.SerializeToString())
(out / "yokohama-lift-alerts.json").write_text(json.dumps(json_format.MessageToDict(m, preserving_proto_field_name=True), ensure_ascii=False, indent=1) + "\n")
print(f"feed: {len(ids)} planned windows from {today} on")
