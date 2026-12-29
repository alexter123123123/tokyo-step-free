"""The public lift-closure feed: the monthly Toei lift dates as GTFS-Realtime Service Alerts (effect ACCESSIBILITY_ISSUE), plus the same
as JSON. Run after build_data.py. Needs: pip install gtfs-realtime-bindings"""
import datetime as dt, hashlib, json, time
from pathlib import Path
from google.protobuf import json_format
from google.transit import gtfs_realtime_pb2 as rt

ROOT = Path(__file__).resolve().parents[1]
JST = dt.timezone(dt.timedelta(hours=9))
cl = json.loads((ROOT / "app/data/closures.json").read_text())
st = {s["code"]: s for s in json.loads((ROOT / "app/data/stations.json").read_text())["all"]}
ROUTE = {"A": "1", "I": "2", "S": "3", "E": "4"}
NOTICE = "https://www.kotsu.metro.tokyo.jp/subway/kanren/inspection.html"
at = lambda d, t: int(dt.datetime.combine(dt.date.fromisoformat(d), dt.time(*map(int, t.split(":"))), JST).timestamp())

m = rt.FeedMessage()
m.header.gtfs_realtime_version = "2.0"; m.header.incrementality = rt.FeedHeader.FULL_DATASET; m.header.timestamp = int(time.time())
today = dt.datetime.now(JST).date().isoformat()
skipped = 0
for c in cl["closures"]:
    if not c["date"]:  # long works without an end date: not a period we can state
        skipped += 1; continue
    if c["date"] < today:
        continue
    s, e = st[c["code"]], m.entity.add()
    e.id = f"{c['code']}-{hashlib.sha1(c['key'].encode()).hexdigest()[:8]}-{c['date']}"  # the same lift keeps its id, with or without a Toei lift number
    a = e.alert
    p = a.active_period.add(); p.start, p.end = at(c["date"], c["from"]), at(c["date"], c["to"])
    i = a.informed_entity.add(); i.agency_id, i.route_id, i.stop_id = "toei", ROUTE[s["line"]], s["stop"]
    a.cause, a.effect = rt.Alert.MAINTENANCE, rt.Alert.ACCESSIBILITY_ISSUE
    for f, en, ja in ((a.header_text, f"{s['en']}: elevator closed {c['from']}-{c['to']}", f"{s['ja']}駅：エレベーター停止 {c['from']}～{c['to']}"),
                      (a.description_text, f"Elevator {c['lift'] + ' ' if c['lift'] else ''}({c['floors']}) is closed for inspection or works on {c['date']}, {c['from']} to {c['to']}. Location: {c['whereEn'] or c['where']}."
                       + (" It is on the station's official step-free route." if c["route"] else ""),
                       f"{c['where']}（{c['floors']}）のエレベーター{c['lift'] and " " + c['lift']}は、点検・工事のため、{int(c['date'][:4])}年{int(c['date'][5:7])}月{int(c['date'][8:])}日 {c['from']}～{c['to']}に運転を停止します。" + ("バリアフリー1ルート対象。" if c["route"] else "")),
                      (a.url, NOTICE, NOTICE)):
        for lang, txt in (("en", en), ("ja", ja)):
            t = f.translation.add(); t.text, t.language = txt, lang
# checks: what a reader of the feed relies on
ids = [e.id for e in m.entity]; assert len(ids) == len(set(ids)), "two alerts share an id"
for e in m.entity:
    a = e.alert; assert a.active_period[0].end > a.active_period[0].start and a.informed_entity[0].stop_id, e.id
    assert m.IsInitialized() and all(t.text and not t.text.startswith((":", "駅")) for f in (a.header_text, a.description_text) for t in f.translation), e.id
out = ROOT / "app/feed"; out.mkdir(exist_ok=True)
(out / "lift-alerts.pb").write_bytes(m.SerializeToString())
(out / "lift-alerts.json").write_text(json.dumps(json_format.MessageToDict(m, preserving_proto_field_name=True), ensure_ascii=False, indent=1) + "\n")
print(f"feed: {len(m.entity)} closures from {today} on, {skipped} open-ended works left out")
