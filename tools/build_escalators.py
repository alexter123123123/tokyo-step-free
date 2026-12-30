"""Tokyo Step-Free: ways through the 12 stations for people who can stand on an escalator but can't manage stairs.

    python3 tools/build_escalators.py      reads build/gtfs.zip and app/data/stations.json, writes app/data/escalators.json

Same source as stations.json (GTFS-Pathways, Bureau of Transportation, Tokyo Metropolitan Government). Rules:
- stairs are never used; an escalator only in the direction the file gives. An escalator marked as running both ways is left out:
  the file doesn't say which way it runs at what hour;
- a way is written only when it has at least one escalator, so this file adds to the elevator-only ways, it never replaces them;
- up to two ways per entrance and platform: the quickest, and the quickest without any elevator (still open when the elevators are closed).
The file has no escalator hours, outages or repair dates. The page must say so wherever it shows such a way.
"""
import csv, heapq, io, json, math, sys, zipfile
from collections import defaultdict
from pathlib import Path

from exit_names import exit_name

sys.path.insert(0, str(Path(__file__).parent))
from station_link import add_link  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app/data/escalators.json"
WALK, LIFT, GATE = 45, 3, 0.5  # metres a minute, minutes for one elevator ride with the wait, minutes at the gates: as in build_data.py
ESC = 25  # metres of slope a minute, standing still: slower than the usual 30
z = zipfile.ZipFile(ROOT / "build/gtfs.zip")
g = lambda n: list(csv.DictReader(io.StringIO(z.read(n + ".txt").decode("utf-8-sig"))))
stops = {s["stop_id"]: s for s in g("stops")}
base = json.loads((ROOT / "app/data/stations.json").read_text())
level = lambda i: float(stops[i]["level_id"])


def top(i):
    while stops[i]["parent_station"]:
        i = stops[i]["parent_station"]
    return i


by = defaultdict(list)
for p in add_link(stops, g("pathways")):
    by[top(p["from_stop_id"])].append(p)


def metres(p):
    a, b = stops[p["from_stop_id"]], stops[p["to_stop_id"]]
    return float(p.get("length") or 0) or math.hypot((float(a["stop_lat"]) - float(b["stop_lat"])) * 111000, (float(a["stop_lon"]) - float(b["stop_lon"])) * 90500)


def station(sid, known):
    ps, par, skipped = by[sid], {}, 0

    def find(x):
        par.setdefault(x, x)
        while par[x] != x:
            x = par[x]
        return x
    for p in ps:
        if p["pathway_mode"] == "5":
            par[find(p["from_stop_id"])] = find(p["to_stop_id"])
    groups = defaultdict(set)
    for x in list(par):
        groups[find(x)].add(x)
    ref = {}  # the same numbering as build_data.py, checked against its levels
    for n, ns in enumerate(sorted(groups.values(), key=lambda s: (-max(level(x) for x in s), min(s))), 1):
        assert sorted({level(x) for x in ns}, reverse=True) == known["lifts"][n - 1]["levels"], f"{sid}: elevator L{n} differs from stations.json"
        ref.update({x: f"L{n}" for x in ns})
    adj = defaultdict(list)
    for p in ps:
        m, a, b, L = p["pathway_mode"], p["from_stop_id"], p["to_stop_id"], metres(p)
        if m == "2":
            continue
        if m == "4" and p["is_bidirectional"] == "1":
            skipped += 1; continue
        cost = {"1": L / WALK, "3": L / WALK, "4": L / ESC, "5": LIFT / 2, "6": GATE, "7": GATE}[m]
        adj[a].append((b, m, L, cost))
        if p["is_bidirectional"] == "1":
            adj[b].append((a, m, L, cost))

    def route(src, dst, lifts):
        q, best, prev, end = [(0, src)], {src: 0}, {}, None
        while q:
            c, x = heapq.heappop(q)
            if c > best[x]:
                continue
            if x in dst:
                end = x; break
            for y, m, L, w in adj[x]:
                if (lifts or m != "5") and c + w < best.get(y, 1e9):
                    best[y] = c + w; prev[y] = (x, m, L); heapq.heappush(q, (c + w, y))
        if end is None:
            return None
        chain, x = [], end
        while x != src:
            y, m, L = prev[x]; chain.append((y, x, m, L)); x = y
        steps = []
        for a, b, m, L in reversed(chain):
            last = steps[-1] if steps else {}
            if m == "5":
                if last.get("k") == "lift" and last["ref"] == ref[a]:
                    last["to"] = level(b)
                else:
                    steps.append({"k": "lift", "ref": ref[a], "from": level(a), "to": level(b)})
            elif m == "4":
                steps.append({"k": "escalator", "from": level(a), "to": level(b), "m": L})
            elif m in ("6", "7"):
                if last.get("k") != "gate":
                    steps.append({"k": "gate"})
            elif last.get("k") == "walk":
                last["m"] += L
            else:
                steps.append({"k": "walk", "m": L})
        steps = [s for s in steps if not (s["k"] == "walk" and s["m"] < 3) and not (s["k"] == "lift" and s["from"] == s["to"])]
        if not any(s["k"] == "escalator" for s in steps):
            return None
        t = sum(s["m"] / WALK if s["k"] == "walk" else s["m"] / ESC if s["k"] == "escalator" else LIFT if s["k"] == "lift" else GATE for s in steps)
        for s in steps:
            if "m" in s:
                s["m"] = int(round(s["m"] / 5) * 5) or 5
        return {"min": math.ceil(t), "steps": steps}

    board, ways = defaultdict(set), {}
    for i, s in stops.items():
        if s["location_type"] == "4" and top(i) == sid:
            board[stops[s["parent_station"]]["platform_code"]].add(i)
    for e in sorted(i for i in stops if stops[i]["location_type"] == "2" and top(i) == sid):
        w = {"level": level(e), "in": {}, "out": {}}
        for pl, ns in sorted(board.items()):
            for d, make in (("in", lambda l: route(e, ns, l)), ("out", lambda l: min((r for r in (route(n, {e}, l) for n in sorted(ns)) if r), key=lambda r: r["min"], default=None))):
                found = [r for r in (make(True), make(False)) if r]
                if found:
                    w[d][pl] = found[:1] if len(found) == 2 and found[0] == found[1] else found
        if w["in"] or w["out"]:
            ways[exit_name(sid, stops[e]["stop_name"])] = w
    return {"ways": ways, "bothWaysLeftOut": skipped}


paths = {k: station(p["gtfs"], p) for k, p in base["paths"].items()}
OUT.write_text(json.dumps({"meta": {**base["meta"], "note": "No escalator hours, outages or repair dates in the source. Stairs never used."}, "paths": paths}, ensure_ascii=False, separators=(",", ":")) + "\n")
free = lambda ws, d: any(not any(s["k"] == "lift" for s in r["steps"]) for w in ws.values() for l in w[d].values() for r in l)
for k, p in paths.items():
    print(f"{base['paths'][k]['code']} {k:<20} entrances {len(p['ways']):>2}  without any elevator: in {'yes' if free(p['ways'], 'in') else 'no ':<3} out {'yes' if free(p['ways'], 'out') else 'no ':<3}  both-way escalators left out {p['bothWaysLeftOut']}")
print("stations:", "in", sum(free(p["ways"], "in") for p in paths.values()), "out", sum(free(p["ways"], "out") for p in paths.values()), "of", len(paths), "|", OUT.stat().st_size // 1024, "KB")
