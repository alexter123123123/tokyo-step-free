"""Checked places -> app/data/places.json. Every fact must have a quote found word for word in the saved text of the official page.
    python3 tools/import_places.py <folder with pages/> verified-a.json verified-b.json
Days and the dates that need care are in data/places-extra.json."""
import json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
norm = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).lower()
texts = [norm(p.read_text(errors="ignore")) for p in src.glob("pages/*.txt")]
st = json.loads((ROOT / "app/data/stations.json").read_text()); stations = st["paths"] | st["far"]
extra = json.loads((ROOT / "data/places-extra.json").read_text())
keep = "id name ja type coords stations visitMin hours lastEntry closedNote closedNoteJa closedDates priceAdultYen why whyJa access toilet url checked".split()
bad, out = [], []
for f in sys.argv[2:]:
    for p in json.loads(Path(f).read_text()):
        if p["id"] in extra["skip"]:
            continue
        p = {**p, **extra["places"].get(p["id"], {})}
        p["access"] = {**p["access"], "status": extra["status"].get(p["id"], p["access"]["status"])}
        if p["id"] in extra["limits"]:  # the reason in a few words, shown before anyone picks the place
            p["access"]["limit"], p["access"]["limitJa"] = extra["limits"][p["id"]]
        elif p["access"]["status"] != "step-free":
            bad.append((p["id"], "no short reason in", "limits"))
        facts = {e["fact"] for e in p["evidence"]}
        for e in p["evidence"]:
            if not any(norm(e["quote"]) in t for t in texts):
                bad.append((p["id"], "quote not on the page", e["quote"][:80]))
        for o, k in ((p, "why"), (p, "closedNote"), (p["access"], "note")):  # US English; a "wheelchair lift" is a different machine
            if o.get(k):
                o[k] = re.sub(r"(?<!wheelchair )\b([Ll])ift(s?)\b", lambda m: ("E" if m[1] == "L" else "e") + "levator" + m[2], o[k])
                o[k] = re.sub(r"\b([Aa]) (?=elevator)", r"\1n ", o[k]).replace("kerbs", "curbs").replace("service centre", "service center")
        for need, has in (("access", p["access"]["status"] != "not-checked"), ("hours", p["hours"]), ("price", p["priceAdultYen"] is not None), ("toilet", p["toilet"])):
            if has and need not in facts:
                bad.append((p["id"], "no quote for", need))
        for s in p["stations"]:
            if s["id"] not in stations:
                bad.append((p["id"], "unknown station", s["id"]))
        if p.get("closedNote") and not p.get("closedNoteJa"):
            bad.append((p["id"], "no Japanese for", "closedNote"))
        if not (35.6 < p["coords"][1] < 35.8 and 139.6 < p["coords"][0] < 139.9):
            bad.append((p["id"], "coordinates", p["coords"]))
        if not p["whyJa"] or (p["access"]["note"] and not p["access"].get("noteJa")):
            bad.append((p["id"], "no Japanese for", "why/note"))
        out.append({k: p[k] for k in keep if k in p} | {k: p[k] for k in ("openDates", "unsureDates") if k in p})
ids = {p["id"] for p in out}
for d in extra["days"]:
    for i in d["places"]:
        if i not in ids:
            bad.append((d["id"], "unknown place", i))
for b in bad:
    print("PROBLEM", *b)
if bad:
    sys.exit(f"{len(bad)} problems, nothing written")
old = json.loads((ROOT / "app/data/places.json").read_text()).get("pictures", {})  # made by build_photos.py
(ROOT / "app/data/places.json").write_text(json.dumps({"from": "2027-01-01", "to": "2027-12-31", "checkedTo": "2027-03-31", "places": out, "days": extra["days"], "pictures": old}, ensure_ascii=False, indent=1) + "\n")
print(len(out), "places,", len(extra["days"]), "ready days")
