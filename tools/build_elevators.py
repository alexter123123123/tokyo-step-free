"""The companion of the closure feed: which elevator each alert is about, and which entrances still have a way without stairs while it is closed.
GTFS-Realtime has no field for an elevator, so this is a file of its own, app/feed/elevators.json, joined on the alert's entity id.
Run after build_feed.py. Reads app/feed/lift-alerts.json, data/lift-matching.csv and build/gtfs.zip (Toei's GTFS with Pathways)."""
import collections, csv, datetime as dt, hashlib, io, json, math, re, unicodedata, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GTFS_URL = "https://api-public.odpt.org/api/v4/files/Toei/data/Toei-Train-GTFS-Pathway.zip"
STEP_FREE = {"1", "5", "6", "7"}  # walkway, elevator and the two kinds of fare gate; never stairs, moving walkways or escalators
Z = zipfile.ZipFile(ROOT / "build/gtfs.zip")
table = lambda n: list(csv.DictReader(io.StringIO(Z.read(n).decode("utf-8-sig"))))
STOPS, PATHS = {s["stop_id"]: s for s in table("stops.txt")}, table("pathways.txt")


def station(i):
    while STOPS[i]["parent_station"]:
        i = STOPS[i]["parent_station"]
    return i


def elevators():
    """One elevator is often drawn as several pathways (door, shaft, door): those that share a node belong together."""
    group = {}

    def root(x):
        while group.setdefault(x, x) != x:
            x = group[x]
        return x
    lifts = [p for p in PATHS if p["pathway_mode"] == "5"]
    for p in lifts:
        group[root(p["from_stop_id"])] = root(p["to_stop_id"])
    out = collections.defaultdict(lambda: {"paths": [], "nodes": set()})
    for p in lifts:
        e = out[root(p["from_stop_id"])]; e["paths"].append(p["pathway_id"]); e["nodes"] |= {p["from_stop_id"], p["to_stop_id"]}
    return list(out.values())


def entrances(stop, closed=frozenset()):
    """Entrances of the station from which a platform can be reached without stairs."""
    near = collections.defaultdict(set)
    for p in PATHS:
        if p["pathway_mode"] in STEP_FREE and p["pathway_id"] not in closed and station(p["from_stop_id"]) == stop:
            near[p["from_stop_id"]].add(p["to_stop_id"])
            if p["is_bidirectional"] == "1":
                near[p["to_stop_id"]].add(p["from_stop_id"])
    good = []
    for i, s in STOPS.items():
        if s["location_type"] != "2" or station(i) != stop:
            continue
        seen, todo = {i}, [i]
        while todo:
            new = near[todo.pop()] - seen; seen |= new; todo += new
        if any(STOPS[x]["location_type"] == "4" for x in seen):
            good.append(i)
    return sorted(good)


def main():
    cl = json.loads((ROOT / "app/data/closures.json").read_text())["closures"]
    st = {s["code"]: s["stop"] for s in json.loads((ROOT / "app/data/stations.json").read_text())["all"]}
    norm = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).replace("~", "～").replace("〜", "～").replace("大江戸改札階", "大江戸線改札階")
    lifts, match = elevators(), {}
    for m in csv.DictReader(io.StringIO((ROOT / "data/lift-matching.csv").read_text(encoding="utf-8-sig"))):
        gap = lambda e: min(math.hypot((float(STOPS[n]["stop_lat"]) - float(m["gtfs_lat"])) * 111000, (float(STOPS[n]["stop_lon"]) - float(m["gtfs_lon"])) * 90500) for n in e["nodes"])
        here = min((e for e in lifts if station(min(e["nodes"])) == st[m["station_code"]]), key=gap)
        assert gap(here) < 1, f"{m['station_code']} {m['location']}: no elevator at that point"
        x = match.setdefault(f"{m['station_code']}|{norm(m['floors'])}|{norm(m['location'])}", {"match": m["confidence"], "paths": set()}); x["paths"] |= set(here["paths"])
    src = {m: v for m, v in json.loads((ROOT / "data/lifts/sources.json").read_text()).items()}
    feed = {e["id"] for e in json.loads((ROOT / "app/feed/lift-alerts.json").read_text())["entity"]}
    rows = []
    for c in cl:
        if not c["date"]:
            continue
        i = alert_id(c)
        if i not in feed:
            continue
        m = match.get(c["key"]); iso = lambda t: f"{c['date']}T{t}:00+09:00"
        rows.append({"alert_id": i, "elevator_id": c["lift"] or None, "stop_id": st[c["code"]], "floors": c["floors"], "start": iso(c["from"]), "end": iso(c["to"]), "on_step_free_route": c["route"],
                     "match": m["match"] if m else "none", "pathway_ids": sorted(m["paths"]) if m else None, "step_free_entrances": None, "source": "open" if src[c["month"]] == "open" else "pdf"})
    for r in rows:
        if r["pathway_ids"] is None:
            continue
        before = entrances(r["stop_id"])
        if before:  # no way found with every elevator open means the file doesn't know, not "none left"
            closed = {p for x in rows if x["stop_id"] == r["stop_id"] and x["start"] < r["end"] and x["end"] > r["start"] for p in x["pathway_ids"] or []}
            r["step_free_entrances"] = {"before": before, "during": entrances(r["stop_id"], closed), "assumed": any(x["match"] == "either" for x in rows if x["stop_id"] == r["stop_id"] and x["start"] < r["end"] and x["end"] > r["start"])}
    assert {r["alert_id"] for r in rows} == feed, "the feed and the elevator file differ: run build_feed.py first"
    out = {"gtfs": {"url": GTFS_URL, "feed_version": table("feed_info.txt")[0]["feed_version"], "sha256": hashlib.sha256((ROOT / "build/gtfs.zip").read_bytes()).hexdigest()}, "closures": rows}
    (ROOT / "app/feed/elevators.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    ids = [r for r in rows if r["pathway_ids"]]
    print(f"elevators: {len(rows)} closures, {len(ids)} with pathway ids, {sum(r['on_step_free_route'] is True for r in rows)} on a step-free route")
    for r in ids:
        print(r["start"][:10], r["alert_id"][:4], r["elevator_id"], r["match"], r["step_free_entrances"] and {k: [STOPS[x]["stop_name"] for x in v] for k, v in r["step_free_entrances"].items() if k != "assumed"})


def alert_id(c):
    """Toei's own elevator number when there is one; else a hash of the wording, which changes if Toei respells it."""
    return f"{c['lift'] or c['code'] + '-' + hashlib.sha1(c['key'].encode()).hexdigest()[:8]}-{c['date']}"


if __name__ == "__main__":
    main()
