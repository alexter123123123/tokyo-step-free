"""The public lift-closure feed: the monthly Toei lift dates as GTFS-Realtime Service Alerts (effect ACCESSIBILITY_ISSUE), plus the same
as JSON. Run after build_data.py, then build_elevators.py. Needs: pip install "gtfs-realtime-bindings>=3"

The periods follow GTFS-Realtime of June 2026: impact_period is the closure, communication_period is when to tell people. The old active_period
stays beside them, because readers that know only that one would otherwise show the alert all the time."""
import datetime as dt, json, re, time, unicodedata
from pathlib import Path
from google.protobuf import json_format
from google.transit import gtfs_realtime_pb2 as rt
from build_elevators import alert_id, table

ROOT = Path(__file__).resolve().parents[1]
JST = dt.timezone(dt.timedelta(hours=9))
cl = json.loads((ROOT / "app/data/closures.json").read_text())
st = {s["code"]: s for s in json.loads((ROOT / "app/data/stations.json").read_text())["all"]}
SITE = "https://tokyostepfree.com"
slug = lambda en: re.sub(r"[^a-z0-9]+", "-", re.sub(r"[\u0300-\u036f]", "", unicodedata.normalize("NFD", en.lower()))).strip("-")
at = lambda d, t: int(dt.datetime.combine(dt.date.fromisoformat(d), dt.time(*map(int, t.split(":"))), JST).timestamp())

m = rt.FeedMessage()
m.header.gtfs_realtime_version = "2.0"; m.header.incrementality = rt.FeedHeader.FULL_DATASET; m.header.timestamp = int(time.time())
m.header.feed_version = table("feed_info.txt")[0]["feed_version"]  # the stop_ids belong to this version of Toei's GTFS
today = dt.datetime.now(JST).date().isoformat()
skipped = 0
for c in cl["closures"]:
    if not c["date"]:  # long works without an end date: not a period we can state
        skipped += 1; continue
    if at(c["date"], c["to"]) <= m.header.timestamp:  # over
        continue
    s, e = st[c["code"]], m.entity.add()
    e.id = alert_id(c)
    a = e.alert
    p = a.active_period.add(); p.start, p.end = at(c["date"], c["from"]), at(c["date"], c["to"])
    a.impact_period.add().CopyFrom(p)
    q = a.communication_period.add(); q.start, q.end = min(m.header.timestamp, p.start), p.end
    a.informed_entity.add().stop_id = s["stop"]  # Toei has one stop_id per line and station, so it says enough
    a.cause, a.effect = rt.Alert.MAINTENANCE, rt.Alert.ACCESSIBILITY_ISSUE
    for f, en, ja in ((a.header_text, f"{s['en']}: elevator {c['lift'] + ' ' if c['lift'] else ''}({c['whereEn'] or c['where']}) closed {c['from']}-{c['to']}", f"{s['ja']}駅：エレベーター{c['lift'] and ' ' + c['lift']}（{c['where']}）停止 {c['from']}～{c['to']}"),
                      (a.description_text, f"Elevator {c['lift'] + ' ' if c['lift'] else ''}({c['floors']}) is closed for inspection or works on {c['date']}, {c['from']} to {c['to']}. Location: {c['whereEn'] or c['where']}."
                       + (" It is on the station's official step-free route." if c["route"] else " It is not on that route." if c["route"] is False else " The list does not say if it is on the step-free route."),
                       f"{c['where']}（{c['floors']}）のエレベーター{c['lift'] and " " + c['lift']}は、点検・工事のため、{int(c['date'][:4])}年{int(c['date'][5:7])}月{int(c['date'][8:])}日 {c['from']}～{c['to']}に運転を停止します。" + ("バリアフリー1ルート対象。" if c["route"] else "")),
                      (a.url, f"{SITE}/station/{slug(s['en'])}/", f"{SITE}/ja/station/{slug(s['en'])}/")):
        for lang, txt in (("en", en), ("ja", ja)):
            t = f.translation.add(); t.text, t.language = txt, lang
# checks: what a reader of the feed relies on
ids = [e.id for e in m.entity]; assert len(ids) == len(set(ids)), "two alerts share an id"
for e in m.entity:
    a = e.alert; assert a.active_period[0].end > a.active_period[0].start and a.impact_period[0] == a.active_period[0] and a.communication_period[0].end == a.impact_period[0].end and a.informed_entity[0].stop_id, e.id
    assert (ROOT / "app" / a.url.translation[0].text[len(SITE) + 1:] / "index.html").exists(), f"no page for {e.id}"
    assert m.IsInitialized() and all(t.text and not t.text.startswith((":", "駅")) for f in (a.header_text, a.description_text) for t in f.translation), e.id
out = ROOT / "app/feed"; out.mkdir(exist_ok=True)
(out / "lift-alerts.pb").write_bytes(m.SerializeToString())
(out / "lift-alerts.json").write_text(json.dumps(json_format.MessageToDict(m, preserving_proto_field_name=True), ensure_ascii=False, indent=1) + "\n")
print(f"feed: {len(m.entity)} closures from {today} on, {skipped} open-ended works left out")
