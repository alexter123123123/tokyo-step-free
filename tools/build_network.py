"""The drawing plan of the four Toei subway lines -> app/data/network.json. Run after build_data.py (needs build/gtfs.zip):

    python3 tools/build_network.py

Order of stations and line colours come from the official GTFS file (CC BY 4.0). The shape is ours: a schematic, not a scale map.
It rests on a lucky fact of the real network. The Oedo loop has 28 stations; Shinjuku and Morishita sit exactly 14 apart, so the Shinjuku Line is
a true diameter, its 6th of 11 stations there (Jimbocho, where the Mita Line crosses) is the exact centre, and Daimon is the exact bottom.
Two plans, same topology: "wide" 1200x900 with every name, "tall" 360x474 for phones, where closed stations carry a number instead.
"""
import csv, io, json, math, sys, zipfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
z = zipfile.ZipFile(ROOT / "build/gtfs.zip")
g = lambda n: csv.DictReader(io.StringIO(z.read(n + ".txt").decode("utf-8-sig")))
LINE = {"1": "A", "2": "I", "3": "S", "4": "E"}
NAMES = {"A": ("Asakusa Line", "浅草線"), "I": ("Mita Line", "三田線"), "S": ("Shinjuku Line", "新宿線"), "E": ("Oedo Line", "大江戸線")}
ALL = {s["code"]: s for s in json.loads((ROOT / "app/data/stations.json").read_text())["all"]}
color = {LINE[r["route_id"]]: "#" + r["route_color"] for r in g("routes") if r["route_id"] in LINE}

# neighbours in the timetable, so the drawing can be checked against real trains
route = {t["trip_id"]: LINE.get(t["route_id"]) for t in g("trips")}
stops = {s["stop_id"]: s for s in g("stops")}
def top(i):
    while stops[i]["parent_station"]: i = stops[i]["parent_station"]
    return i
code = {s["stop"]: c for c, s in ALL.items()}
seq = defaultdict(list)
for r in g("stop_times"):
    if route[r["trip_id"]]: seq[r["trip_id"]].append((int(r["stop_sequence"]), code[top(r["stop_id"])]))
near = set()
for xs in seq.values():
    xs = [c for _, c in sorted(xs)]; near |= {frozenset(p) for p in zip(xs, xs[1:])}


def path(items):
    """SVG path through (x, y) points; (x, y, r) is a corner rounded by r."""
    d = f"M{items[0][0]:g} {items[0][1]:g}"
    for a, b, c in zip(items, items[1:], items[2:] + [None]):
        if len(b) == 3 and c:
            def back(p, r=b[2]):
                L = math.hypot(p[0] - b[0], p[1] - b[1]); return b[0] + (p[0] - b[0]) * r / L, b[1] + (p[1] - b[1]) * r / L
            (x1, y1), (x2, y2) = back(a), back(c); d += f"L{x1:.1f} {y1:.1f}Q{b[0]:g} {b[1]:g} {x2:.1f} {y2:.1f}"
        else:
            d += f"L{b[0]:.1f} {b[1]:.1f}"
    return d


def plan(cx, cy, R, w, h, spec):
    at = {}
    ring = lambda k: (R * math.cos(math.radians(180 - k * 360 / 28)), -R * math.sin(math.radians(180 - k * 360 / 28)))
    for n in range(1, 29): at[f"E-{n:02d}"] = ring(n - 27 if n > 13 else n + 1)
    paths = {}
    for l, items in spec.items():
        pts = []
        for it in items:
            if isinstance(it, str): pts.append(at[it])
            elif isinstance(it[0], str): at[it[0]] = it[1:3]; pts.append(it[1:3])
            else: pts.append(it)
        if l in at: continue
        paths[l] = pts
    P = lambda p: (round(p[0] + cx, 1), round(p[1] + cy, 1), *p[2:])
    return {"box": [0, -34, w, h + 34] if w > 600 else [0, 0, w, h], "ring": [cx, cy, R], "paths": {l: path([P(p) for p in ps]) for l, ps in paths.items()}, "at": {c: list(P(p)) for c, p in at.items()}}


def run(line, first, last, a, b):
    """Stations first..last spread evenly from point a to point b."""
    ns = list(range(first, last + (1 if last >= first else -1), 1 if last >= first else -1)); k = max(len(ns) - 1, 1)
    return [(f"{line}-{n:02d}", a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i, n in enumerate(ns)]


R = 250
wide = plan(575, 455, R, 1200, 900, {
    "E": ["E-28", ("E-29", -330, -55.6), (-415, -55.6, 34), *run("E", 30, 38, (-415, -100), (-415, -305))],
    "S": [*run("S", 1, 1, (-234, 0), (0, 0)), *run("S", 2, 11, (-200, 0), (250, 0)), *run("S", 12, 16, (306, 0), (522, 0)), (565, 0, 36), *run("S", 17, 21, (565, -62), (565, -262))],
    "I": [*run("I", 1, 3, (-305, 338), (-97, 338)), (-30, 338, 26), ("I-04", -30, 298), *run("I", 5, 8, (-30, 205), (-30, 91)), (-30, 78, 10), (0, 60, 10), ("I-09", 0, 50), ("I-10", 0, 17), (0, -82, 14),
          ("I-11", 36, -118), (72, -154, 14), ("I-12", 72, -239.4), ("I-13", 72, -278), ("I-14", 72, -308), (72, -346, 28), *run("I", 15, 27, (24, -346), (-372, -346))],
    "A": [("A-01", -472, 398), *run("A", 2, 6, (-374, 398), (-62, 398)), (18, 398, 30), ("A-07", 18, 344), ("A-08", 18, 298), ("A-09", 18, 249.4), (18, 208, 14), *run("A", 10, 13, (30, 196), (132, 94)), (150, 76, 14), ("A-14", 150, 48),
          ("A-15", 150, -17), (150, -33, 10), ("A-16", 188, -71), ("A-17", 237, -120), *run("A", 18, 20, (286, -169), (372, -255))]})
r = 112
tall = plan(178, 254, r, 360, 474, {
    "E": ["E-28", ("E-29", -134, -24.9), (-156, -24.9, 12), *run("E", 30, 38, (-156, -45), (-156, -209))],
    "S": [("S-01", -100, 0), *run("S", 2, 6, (-80, 0), (0, 0)), *run("S", 7, 11, (22.4, 0), (112, 0)), ("S-12", 139, 0), (167, 0, 14), *run("S", 13, 21, (167, -22), (167, -190))],
    "I": [*run("I", 1, 3, (-108, 178), (-48, 178)), (-14, 178, 12), ("I-04", -14, 156), ("I-05", -14, 132), *run("I", 6, 8, (-14, 90), (-14, 50)), (-14, 43, 5), (0, 36, 5), ("I-09", 0, 30), ("I-10", 0, 11), (0, -30, 6),
          ("I-11", 17.5, -47.5), (35, -65, 6), ("I-12", 35, -106.4), *run("I", 13, 17, (35, -127), (35, -207)), (35, -236, 14), *run("I", 18, 27, (16, -236), (-146, -236))],
    "A": [*run("A", 1, 6, (-150, 202), (-20, 202)), (9, 202, 14), ("A-07", 9, 180), ("A-08", 9, 156), ("A-09", 11, 111.4), (11, 93, 6), *run("A", 10, 13, (15, 88), (57, 46)), (67, 36, 6), ("A-14", 67, 23),
          ("A-15", 67, -11), (67, -14.6, 3), ("A-16", 82, -29.6), ("A-17", 109, -56.6), *run("A", 18, 20, (121, -68.6), (145, -92.6))]})
# two signs of one interchange must not sit on top of each other: on the ring, step aside
wide["at"]["E-13"] = [round(575 + 249.4, 1), 438]; tall["at"]["E-13"] = [round(178 + 111.4, 1), 242.5]
wide["at"]["S-02"][0] += 14

# label place in the wide plan: anchor (s/m/e) and offset from the dot; "|" breaks a long English name
put = lambda cs, a, dx, dy: {c: (a, dx, dy) for c in cs.split()}
L = {**put("E-30 E-31 E-32 E-33 E-34 E-35 E-36 E-37 E-38", "e", -13, 5), **put("E-29", "m", 0, 25), **put("E-28", "e", -8, -10), **put("E-27 E-26 E-25 E-24 E-23 E-22", "e", -13, 9), **put("E-21", "e", -9, 19),
     **put("E-27", "e", -13, 5), **put("E-01", "e", -13, 2), **put("E-02", "e", -12, -3), **put("E-03 E-04", "e", -10, -8), **put("E-05", "e", -6, -13), **put("E-06", "m", 0, 25), **put("E-07", "e", -9, -13),
     **put("E-08", "s", 6, -12), **put("E-09", "s", 11, -7), **put("E-10", "e", -12, 13), **put("E-11", "s", 16, 11), **put("E-12", "s", 14, 4), **put("E-13", "s", 15, -4), **put("E-14 E-15 E-16", "s", 13, 8), **put("E-17 E-18", "s", 11, 14), **put("E-19", "s", 9, 18), **put("E-20", "e", -40, 32),
     **put("S-01", "s", 0, 0), **put("S-02", "m", 4, -27), **put("S-03 S-05 S-07 S-10 S-12 S-14", "m", 0, 24), **put("S-04 S-08 S-13 S-15", "m", 0, -14), **put("S-16", "m", -4, 24), **put("S-06", "e", -9, -13), **put("S-09", "e", -9, 27), **put("S-11", "s", 0, 0),
     **put("S-17 S-18 S-19 S-20 S-21", "e", -13, 5), **put("I-01 I-03", "m", 0, 25), **put("I-02", "m", 0, -15), **put("I-04", "s", 0, 0), **put("I-05 I-06 I-07 I-08 I-09", "e", -13, 5), **put("I-10", "s", 0, 0), **put("I-11", "s", 13, 10), **put("I-12", "s", 0, 0), **put("I-13 I-14", "s", 13, 5),
     **{f"I-{n}": ("r", 5, -11) for n in range(15, 28)}, **put("A-01 A-02 A-03 A-04 A-05 A-06", "m", 0, 25), **put("A-07 A-08 A-14", "s", 13, 5), **put("A-09", "s", 11, 28), **put("A-10 A-11 A-12 A-13", "s", 12, 10), **put("A-15", "s", 12, -14), **put("A-16", "e", -10, -6), **put("A-17", "s", 0, 0), **put("A-18 A-19 A-20", "s", 13, 9)}
TALL = {"E-27": ("s", 14, -9), "E-23": ("e", -10, 9), "E-20": ("s", 25, 18), "E-38": ("s", 10, 3), "S-21": ("e", -10, 3), "I-01": ("s", -4, -10), "E-16": ("s", 10, 8)}  # the few names the phone plan has room for
BREAK = {"S-02": "Shinjuku-|sanchome", "S-09": "Bakuro-|yokoyama", "A-15": "Higashi-|nihombashi"}
# one name for both dots of an interchange with one name; the dot that carries it
SHARED = [("E-27", "S-01"), ("E-13", "S-11"), ("S-06", "I-10"), ("A-08", "I-04"), ("A-09", "E-20"), ("E-07", "I-12"), ("E-11", "A-17")]
LINKS = [*SHARED, ("S-09", "A-15")]
hide = {b for _, b in SHARED}

for p in (wide, tall):
    assert set(p["at"]) == set(ALL), set(ALL) ^ set(p["at"])
    xs = list(p["at"].items()); close = min((math.dist(a[1], b[1]), a[0], b[0]) for i, a in enumerate(xs) for b in xs[:i]); print(p["box"][2], "closest dots", close)
drawn = {frozenset((f"{l}-{n:02d}", f"{l}-{n + 1:02d}")) for l, m in (("A", 20), ("I", 27), ("S", 21), ("E", 38)) for n in range(1, m)} | {frozenset(("E-01", "E-28"))}
assert drawn == near, f"drawing and timetable disagree: {drawn ^ near}"
for a, b in SHARED: assert ALL[a]["ja"] == ALL[b]["ja"], (a, b)

out = {"note": "Schematic of the four Toei subway lines. Order and colours: Toei GTFS (Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public Transportation, CC BY 4.0). Shape drawn by Tokyo Step-Free; not to scale.",
       "lines": [{"id": l, "en": NAMES[l][0], "ja": NAMES[l][1], "color": color[l], "stations": sum(c[0] == l for c in ALL)} for l in "AISE"],
       "wide": {k: v for k, v in wide.items() if k != "at"}, "tall": {k: v for k, v in tall.items() if k != "at"}, "links": LINKS,
       "stations": [{"code": c, "en": s["en"], "ja": s["ja"], **({"other": s["other"]} if "other" in s else {}), "wide": wide["at"][c], "tall": [round(v, 1) for v in tall["at"][c]],
                     **({} if c in hide else {"label": list(L[c])}), **({"labelTall": list(TALL[c])} if c in TALL else {}), **({"enLines": BREAK[c].split("|")} if c in BREAK else {})} for c, s in sorted(ALL.items())]}
(ROOT / "app/data/network.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print("network:", len(out["stations"]), "stations,", len(near), "track pieces agree with the timetable, colours", color)
