"""Checked places to eat -> app/data/lunch.json: open, near a sight, and with a source that says a wheelchair user can get in.
    python3 tools/import_lunch.py <a.json> <b.json> ...
What a visitor has to know besides, the days off and the ones left out with the reason are in data/lunch-extra.json. The importer refuses an entry without a source, hours or coordinates."""
import json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]; get = lambda f: json.loads((ROOT / f).read_text())
extra, places, walks = get("data/lunch-extra.json"), {p["id"]: p for p in get("app/data/places.json")["places"]}, get("app/data/walks.json")["places"]
DAYS = "mon tue wed thu fri sat sun".split(); FAR, MIN = 1000, 2; HOLIDAYS = ["2027-01-01", "2027-01-11", "2027-02-11", "2027-02-23", "2027-03-21", "2027-03-22"]
dist = lambda a, b: math.hypot((a[0] - b[0]) * 90450, (a[1] - b[1]) * 110950)
BY = {"venue": "venue", "chain": "venue", "building": "building", "city": "city", "ward": "ward", "guide": "guide"}
def hours(h):
    if h in (None, "closed"): return "closed"
    m = re.match(r"(\d{1,2}):(\d\d)\s*-\s*(\d{1,2}):(\d\d)", h); assert m, h
    a, b, c, d = map(int, m.groups()); return f"{a:02}:{b:02}-{min(c, 24):02}:{0 if c >= 24 else d:02}"
CITY = "https://catalog.data.metro.tokyo.lg.jp/dataset/t000012d0000000063"  # the list of accessible restaurants, CC BY 4.0, Tokyo Metropolitan Government, March 2024
bad, out = [], []
for f in (a for a in sys.argv[1:] if a != "--force"):
    raw = json.loads(Path(f).read_text())
    for v in raw if isinstance(raw, list) else raw["venues"]:
        i = v["id"]
        if i in extra["drop"]: continue
        miss = [k for k in ("name", "ja", "what", "what_ja", "url", "access_quote", "access_url", "access_note", "access_note_ja", "open_url", "open_evidence", "hours", "address_ja") if not v.get(k)]
        if miss: bad.append((i, "missing", miss))
        if v["access_source"] not in BY: bad.append((i, "unknown source", v["access_source"]))
        for k in ("name", "what", "access_note", "building"):
            if v.get(k) and re.search(r"[–—]| - |\blifts?\b|barrier.free|unreachable", v[k], re.I): bad.append((i, "wording", v[k]))
        near = {}
        for p in v["for"]:
            if p not in places: bad.append((i, "unknown place", p)); continue
            m = round(dist(v["lon_lat"], (walks.get(p) or {}).get("door") or places[p]["coords"]) / 50) * 50 if v["lon_lat"] else None; near[p] = m
            c = round(dist(v["lon_lat"], places[p]["coords"]) / 50) * 50 if v["lon_lat"] else 0; near[p] = m if m is None else min(m, c)
            if (near[p] or 0) > FAR: bad.append((i, "too far from", p, near[p]))
        tip = extra["tips"].get(i, ["", ""]); off = extra["closed"].get(i, []) + (HOLIDAYS if i in extra["offHolidays"] else [])
        note = lambda k: re.sub(r"\bcafé", "cafe", extra["notesJa"].get(i, v[k])).replace("車椅子", "車いす") if k == "access_note_ja" else re.sub(r"\bcafé", "cafe", extra["notes"].get(i, v[k])).replace("step free", "step-free")
        out.append({"id": i, "name": v["name"], "ja": v["ja"], "for": near, "what": v["what"], "whatJa": v["what_ja"], "building": v.get("building"), "buildingJa": v.get("building_ja"), "floor": v.get("floor"), "address": v["address_ja"], "at": v["lon_lat"],
                    "hours": {d: hours(v["hours"].get(d)) for d in DAYS}, "closedDates": sorted(set(off)), "note": note("access_note"), "noteJa": note("access_note_ja"), "tip": tip[0] or None, "tipJa": tip[1] or None, **({"call": True} if i in extra["callFirst"] else {}), "by": BY[v["access_source"]], "src": CITY if "city-list" in v["access_url"] or "t000012d0000000063" in v["access_url"] else v["access_url"], "url": v["url"], "checked": v["last_check"]})
dup = [i for i in {v["id"] for v in out} if sum(v["id"] == i for v in out) > 1]
if dup: bad.append(("twice", dup))
for p in places:
    n = sum(p in v["for"] for v in out)
    if n < MIN: bad.append((p, "only", n, "places to eat"))
for b in bad: print("PROBLEM", *b)
if bad and "--force" not in sys.argv: sys.exit(f"{len(bad)} problems, nothing written")
(ROOT / "app/data/lunch.json").write_text(json.dumps({"checked": max(v["checked"] for v in out), "venues": out}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(out), "places to eat for", len(places), "sights")
