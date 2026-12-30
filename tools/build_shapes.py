"""Tokyo Step-Free: the shape of the 12 Oedo stations, for the station cutaway and the map. One command, after build_data.py:

    python3 tools/build_shapes.py      reads build/gtfs.zip, data/lift-matching.csv and app/data/stations.json, writes app/data/shapes.json

Positions are metres on the station's own axes: x runs along the platform (to the east, or to the north if the platform runs north-south),
y across it, to the left of x. lon/lat = o + (x*ax - y*ay)/mx , (x*ay + y*ax)/my, with ax,ay = "ax" and mx,my = "m". Levels are the file's own numbers.
The routes are recomputed with the rules of build_data.py and must come out step for step as in stations.json, or this script stops.

Two repairs, both visible in the output: a lift whose shaft the file breaks with a "walk" of under a metre between two floors is one lift again
(its second id is in "also"), and a door that the file puts half a floor away from the floor it opens onto is moved to that floor.
"""
import csv, heapq, io, json, math, re, sys, unicodedata, zipfile
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from exit_names import exit_name  # noqa: E402
from station_link import add_link  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OLD = json.loads((ROOT / "app/data/stations.json").read_text())
WALK, LIFT_MIN, GATE_MIN = 45, 2, 0.5  # as in build_data.py
GAP_SOURCE = {"url": "https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/step_gap_oedo.pdf", "asOf": "2020-03", "checked": "2026-12-29"}
# Toei's platform gap chart (March 2020), read twice on 2026-12-29: by eye and by a script that finds the coloured boxes. Both agree on all 26 rows.
# gtfs id: {platform: (doors with a step of 3 cm or less and a gap of 7 cm or less, doors nearest the platform lift)}; a door is (car, door).
A, B = (4, 3), (5, 1)  # the only two doors where Toei raised the platform
DOORS = {"402": {"1": ([], [(5, 3)]), "2": ([A, B], [(5, 3)])}, "403": {"1": ([A, B], [(5, 3)]), "2": ([A, B], [(5, 3)])},
         "410": {"1": ([A, B], [(6, 2)]), "2": ([A, B], [(6, 2)])}, "421": {"3": ([A, B], [(5, 3)]), "4": ([B], [(5, 3)])},
         "422": {"1": ([A, B], [(4, 2)]), "2": ([A], [(4, 2)])}, "423": {"1": ([A, B], [(4, 1)]), "2": ([A], [(4, 1)])},
         "424": {"1": ([], [(8, 3)]), "2": ([], [(8, 3)])}, "425": {"1": ([A, B], [(5, 1)]), "2": ([B], [(5, 1)])},
         "426": {"1": ([A, B], [(4, 2), (5, 1)]), "2": ([A, B], [(4, 2), (5, 1)])}, "427": {"1": ([B], [(5, 2)]), "2": ([A, B], [(5, 2)])},
         "428": {"6": ([A], [(1, 1)]), "7": ([], [(1, 1)])},
         "429": {"1": ([B], [(5, 1)]), "2": ([A, B], [(4, 3)]), "3": ([A, B], [(4, 3)]), "4": ([B], [(5, 1)])}}

z = zipfile.ZipFile(ROOT / "build/gtfs.zip")
g = lambda n: csv.DictReader(io.StringIO(z.read(n + ".txt").decode("utf-8-sig")))
S = {s["stop_id"]: s for s in g("stops")}
EN = {t["field_value"]: t["translation"] for t in g("translations") if t["table_name"] == "stops" and t["language"] == "en"}
norm = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).replace("~", "～").replace("〜", "～")
MATCH = list(csv.DictReader(io.StringIO((ROOT / "data/lift-matching.csv").read_text(encoding="utf-8-sig"))))
num = lambda v: int(v) if v == int(v) else v


def top(i):
    while S[i]["parent_station"]:
        i = S[i]["parent_station"]
    return i


def lev(i):
    return float(S[i]["level_id"])


by = defaultdict(list)
for p in add_link(S, list(g("pathways"))):
    by[top(p["from_stop_id"])].append(p)

# the next stop of every platform, from the timetable: one answer per platform or stop
trip = {t["trip_id"] for t in g("trips") if t["route_id"] == "4"}
seq, NEXT = defaultdict(list), defaultdict(set)
for r in g("stop_times"):
    if r["trip_id"] in trip:
        seq[r["trip_id"]].append((int(r["stop_sequence"]), r["stop_id"]))
for xs in seq.values():
    xs.sort()
    for (_, a), (_, b) in zip(xs, xs[1:]):
        NEXT[(top(a), S[a]["platform_code"])].add(top(b))


def thin(pts, tol=1.5):
    """Douglas-Peucker in plan, never across a change of level."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    if len({p[2] for p in pts}) == 1:
        L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1e-9
        d = [abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L if L > .01 else math.hypot(p[0] - a[0], p[1] - a[1]) for p in pts[1:-1]]
        i = max(range(len(d)), key=d.__getitem__) + 1
        return [a, b] if d[i - 1] <= tol else thin(pts[:i + 1], tol)[:-1] + thin(pts[i:], tol)
    i = next(i for i in range(1, len(pts)) if pts[i][2] != pts[i - 1][2])
    return (thin(pts[:i], tol) if i > 1 else [a]) + (thin(pts[i:], tol) if len(pts) - i > 1 else [b])


out, report = {}, []
for slug, old in OLD["paths"].items():
    sid, ps = old["gtfs"], by[old["gtfs"]]
    # ----- lifts, with the refs of build_data.py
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
    group = {f"L{n}": ns for n, ns in enumerate(sorted(lifts.values(), key=lambda s: (-max(lev(x) for x in s), min(s))), 1)}
    ref = {x: r for r, ns in group.items() for x in ns}
    assert [(r, sorted({lev(x) for x in ns}, reverse=True)) for r, ns in group.items()] == [(l["ref"], l["levels"]) for l in old["lifts"]], slug
    also = {}  # second id -> the lift it belongs to
    for p in ps:
        a, b = p["from_stop_id"], p["to_stop_id"]
        if p["pathway_mode"] == "1" and a in ref and b in ref and ref[a] != ref[b] and lev(a) != lev(b) and float(p["length"] or 9) < 1:
            keep, gone = sorted((ref[a], ref[b])); also[gone] = keep; report.append(f"{slug}: {gone} is the other end of {keep}")
    main = lambda r: also.get(r, r)

    # ----- axes: x along the platform
    ll = lambda i: (float(S[i]["stop_lon"]), float(S[i]["stop_lat"]))
    board = defaultdict(list)
    for i, s in S.items():
        if s["location_type"] == "4" and top(i) == sid:
            board[S[s["parent_station"]]["platform_code"]].append(i)
    o = ll(sid); m = (111320 * math.cos(math.radians(o[1])), 110950)
    xy = lambda i: ((ll(i)[0] - o[0]) * m[0], (ll(i)[1] - o[1]) * m[1])
    sxx = sxy = syy = 0
    for ns in board.values():  # every platform about its own middle, or two platforms side by side would turn the axis
        q = [xy(i) for i in ns]; cx, cy = (sum(v) / len(q) for v in zip(*q))
        sxx += sum((x - cx) ** 2 for x, _ in q); syy += sum((y - cy) ** 2 for _, y in q); sxy += sum((x - cx) * (y - cy) for x, y in q)
    th = math.atan2(2 * sxy, sxx - syy) / 2
    ax, ay = math.cos(th), math.sin(th)
    if ax < -.3 or (abs(ax) <= .3 and ay < 0):
        ax, ay = -ax, -ay
    def pt(i):
        x, y = xy(i); return (x * ax + y * ay, -x * ay + y * ax)
    P3 = lambda i: (*pt(i), lev(i))

    # ----- routes, as in build_data.py
    adj = defaultdict(list)
    for p in ps:
        mode, a, b = p["pathway_mode"], p["from_stop_id"], p["to_stop_id"]
        if mode in ("2", "3", "4"):
            continue
        L = float(p.get("length") or 0) or math.hypot((float(S[a]["stop_lat"]) - float(S[b]["stop_lat"])) * 111000, (float(S[a]["stop_lon"]) - float(S[b]["stop_lon"])) * 90500)
        cost = L / WALK if mode == "1" else GATE_MIN if mode in ("6", "7") else LIFT_MIN / 2
        adj[a].append((b, mode, L, cost))
        if p["is_bidirectional"] == "1":
            adj[b].append((a, mode, L, cost))

    def chain(src, dst):
        q, best, prev, end = [(0, src)], {src: 0}, {}, None
        while q:
            c, x = heapq.heappop(q)
            if c > best[x]:
                continue
            if x in dst:
                end = x; break
            for y, mode, L, w in adj[x]:
                if c + w < best.get(y, 1e9):
                    best[y] = c + w; prev[y] = (x, mode, L); heapq.heappush(q, (c + w, y))
        if end is None:
            return None
        r = []
        while end != src:
            y, mode, L = prev[end]; r.append((y, end, mode, L)); end = y
        return r[::-1]

    def steps(ch):
        st = []
        for a, b, mode, L in ch:
            if mode == "5":
                if st and st[-1]["k"] == "lift" and st[-1]["ref"] == ref[a]:
                    st[-1]["to"] = lev(b)
                else:
                    st.append({"k": "lift", "ref": ref[a], "from": lev(a), "to": lev(b)})
            elif mode in ("6", "7"):
                if not (st and st[-1]["k"] == "gate"):
                    st.append({"k": "gate"})
            elif st and st[-1]["k"] == "walk":
                st[-1]["m"] += L; st[-1]["to"] = lev(b)
            else:
                st.append({"k": "walk", "m": L, "from": lev(a), "to": lev(b)})
        for a, b in zip(st, st[1:]):  # the same repair as in build_data.py
            if a["k"] == "lift" and a["from"] == a["to"] and b["k"] == "walk":
                a["to"] = b["from"] = b["to"]
            elif b["k"] == "lift" and b["from"] == b["to"] and a["k"] == "walk":
                b["from"] = a["to"] = a["from"]
        st = [s for s in st if not (s["k"] == "walk" and s["m"] < 3) and not (s["k"] == "lift" and s["from"] == s["to"])]
        mins = sum(s["m"] / WALK if s["k"] == "walk" else LIFT_MIN + 1 if s["k"] == "lift" else GATE_MIN for s in st)
        for s in st:
            if s["k"] == "walk":
                s["m"] = int(round(s["m"] / 5) * 5) or 5; s.pop("from"); s.pop("to")
        return {"min": math.ceil(mins), "steps": st}

    centre = {r: tuple(sum(v) / len(v) for v in zip(*[pt(i) for r2, ns in group.items() if main(r2) == r for i in ns])) for r in group if r not in also}

    def legs(ch, start, end):
        """The same way as drawable legs: every walk stays on one floor and meets the lifts at their middle."""
        L = []
        for a, b, mode, d in ch:
            brk = mode == "1" and a in ref and b in ref and main(ref[a]) == main(ref[b])
            if mode == "5" or brk:
                r = main(ref[a])
                if not (L and L[-1]["k"] == "lift" and L[-1]["ref"] == r):
                    L.append({"k": "lift", "ref": r, "from": lev(a), "to": lev(b)})
                L[-1]["to"] = lev(b)
            elif mode in ("6", "7"):
                if not (L and L[-1]["k"] == "gate"):
                    (x0, y0), (x1, y1) = pt(a), pt(b); L.append({"k": "gate", "p": [round((x0 + x1) / 2), round((y0 + y1) / 2)], "l": lev(a)})
            else:
                if not (L and L[-1]["k"] == "walk"):
                    L.append({"k": "walk", "l": lev(a), "p": [pt(a)], "m": 0})
                L[-1]["p"].append(pt(b)); L[-1]["m"] += d
        L = [s for s in L if not (s["k"] == "lift" and s["from"] == s["to"])]
        # floors: the street end keeps the entrance's own level, and a walk takes the floor of the lift that leads to it
        if start is not None:
            for s in L:
                if s["k"] == "lift":
                    if abs(s["from"] - start) <= .5: s["from"] = start
                    break
                s["l"] = start
        if end is not None:
            for s in reversed(L):
                if s["k"] == "lift":
                    if abs(s["to"] - end) <= .5: s["to"] = end
                    break
                s["l"] = end
        cur = L[0]["l"] if L[0]["k"] != "lift" else L[0]["from"]
        for s in L:
            if s["k"] == "lift":
                s["from"] = cur; cur = s["to"]
            else:
                s["l"] = cur
        for n, s in enumerate(L):
            if s["k"] != "walk":
                continue
            p = s["p"]
            if n and L[n - 1]["k"] == "lift": p = [centre[L[n - 1]["ref"]]] + p
            if n + 1 < len(L) and L[n + 1]["k"] == "lift": p = p + [centre[L[n + 1]["ref"]]]
            s["p"] = [round(v) for q in thin([(*q, 0) for q in p]) for v in q[:2]]
            s["m"] = int(round(s["m"] / 5) * 5)
        for s in L:
            for k in ("l", "from", "to"):
                if k in s: s[k] = num(s[k])
        return L

    ways, seen = {}, set()
    ent = [i for i in S if S[i]["location_type"] == "2" and top(i) == sid]
    exits = defaultdict(list)
    for e in ent:
        name, d = exit_name(sid, S[e]["stop_name"]), {"in": {}, "out": {}}
        for pl, ns in board.items():
            a = chain(e, set(ns)); b = min((c for c in (chain(n, {e}) for n in sorted(ns)) if c), key=lambda c: steps(c)["min"], default=None)
            if a and b:
                d["in"][pl], d["out"][pl] = a, b
        free = len(d["in"]) == len(board)
        if free:
            for k in ("in", "out"):
                assert {pl: steps(c) for pl, c in d[k].items()} == old["ways"][name][k], (slug, name, k)
            ways[name] = {"in": {pl: legs(c, lev(e), None) for pl, c in d["in"].items()}, "out": {pl: legs(c, None, lev(e)) for pl, c in d["out"].items()}}
            seen |= {frozenset((a, b)) for k in d.values() for c in k.values() for a, b, *_ in c}
        exits[name].append((not free, e))
    assert set(ways) == set(old["ways"]), slug
    if not ways:  # no way from the street in the data: keep the part it does know, from the gates down
        gates = [p for p in ps if p["pathway_mode"] in ("6", "7")]
        found = {}
        for pl, ns in board.items():
            c = [c for p in gates for a, b in ((p["from_stop_id"], p["to_stop_id"]), (p["to_stop_id"], p["from_stop_id"])) if (c := chain(a, set(ns))) and c[0][1] == b]
            if c:
                c = min(c, key=lambda c: steps(c)["min"]); found[pl] = c; seen |= {frozenset(e[:2]) for e in c}
        ways["?"] = {"in": {pl: legs(c, None, None) for pl, c in found.items()}}
        report.append(f"{slug}: no way from the street; from the gates: " + str({pl: [(s['k'], s.get('ref')) for s in w] for pl, w in ways['?']['in'].items()}))

    # ----- floors named as in Toei's lift list
    floor = {0: "1F"}
    for r, ns in group.items():
        for mt in MATCH:
            if mt["station_code"] == old["code"] and any(math.hypot((ll(x)[1] - float(mt["gtfs_lat"])) * 111000, (ll(x)[0] - float(mt["gtfs_lon"])) * 90500) < 3 for x in ns):
                L, F = sorted({lev(x) for x in ns}, reverse=True), norm(mt["floors"]).split("～")
                if F[0] == F[-1]: continue  # a lift between two halves of one floor names no floor
                for l, f in zip(L, F) if len(L) == len(F) else ((L[0], F[0]), (L[-1], F[-1])):
                    if l not in floor: floor[l] = f
                    elif floor[l] != f: report.append(f"{slug}: level {l} is {floor[l]} and {f} in Toei's list")
    # ----- the stairs and escalators, drawn faint: [x, y, level, x, y, level, ...]
    nb = defaultdict(set); kind = {}
    for p in ps:
        a, b, mode = p["from_stop_id"], p["to_stop_id"], p["pathway_mode"]
        if mode == "5" or frozenset((a, b)) in seen: continue
        nb[a].add(b); nb[b].add(a); kind[frozenset((a, b))] = "s" if mode in ("2", "4") else "w"
    on = {x for e in seen for x in e} | set(ent) | set(ref)
    stop = lambda i: i in on or len(nb[i]) != 2
    done, stairs = set(), []
    for a in sorted(nb):
        if not stop(a): continue
        for b in sorted(nb[a]):
            if frozenset((a, b)) in done: continue
            c = [a, b]; done.add(frozenset((a, b)))
            while not stop(c[-1]):
                n = next(x for x in sorted(nb[c[-1]]) if x != c[-2])
                if frozenset((c[-1], n)) in done: break
                done.add(frozenset((c[-1], n))); c.append(n)
            if not any(kind[frozenset(e)] == "s" for e in zip(c, c[1:])): continue
            pts = thin([P3(i) for i in c], 2.5)
            stairs.append([num(round(v)) if k < 2 else num(v) for p in pts for k, v in enumerate(p)])
    lvl = defaultdict(list)
    for i in {x for p in ps for x in (p["from_stop_id"], p["to_stop_id"])}:
        lvl[lev(i)].append(pt(i))
    platforms = {}
    for pl, ns in sorted(board.items()):
        q = [pt(i) for i in ns]; nx = NEXT[(sid, pl)]
        assert len(nx) <= 1 and len({lev(i) for i in ns}) == 1, (slug, pl, nx)
        n = next(iter(nx), None)
        ok, near = DOORS[sid][pl]
        platforms[pl] = {"l": num(lev(ns[0])), "x": [round(min(x for x, _ in q)), round(max(x for x, _ in q))], "y": round(sum(y for _, y in q) / len(q)),
                         "next": {"en": EN.get(S[n]["stop_name"], ""), "ja": S[n]["stop_name"]} if n else None, "ok": ok, "lift": near}
        if n:  # which way the train leaves the picture: +1 = to the right
            (x, y) = xy(n); d = x * ax + y * ay; platforms[pl]["go"] = 1 if d > 0 else -1; platforms[pl]["cos"] = round(d / math.hypot(x, y), 2)
    ex = {}
    for name, xs in exits.items():
        xs.sort(); (no_lift, e), rest = xs[0], xs[1:]
        ex[name] = {"at": [round(v, 6) for v in ll(e)], "elevator": not no_lift, "level": num(lev(e)), "p": [round(v) for v in pt(e)]}
        if rest: ex[name]["more"] = [{"at": [round(v, 6) for v in ll(i)], "level": num(lev(i)), "p": [round(v) for v in pt(i)]} for _, i in rest]
    out[slug] = {"code": old["code"], "en": old["en"], "ja": old["ja"], "o": [round(v, 6) for v in o], "ax": [round(ax, 5), round(ay, 5)], "m": [round(m[0]), m[1]],
                 "floors": {str(num(l)): f for l, f in sorted(floor.items(), reverse=True)},
                 "rooms": {str(num(l)): [round(min(x for x, _ in q)), round(max(x for x, _ in q)), round(min(y for _, y in q)), round(max(y for _, y in q))] for l, q in sorted(lvl.items(), reverse=True)},
                 "exits": ex, "lifts": {r: {"p": [round(v) for v in c], "levels": sorted({num(lev(x)) for r2, ns in group.items() if main(r2) == r for x in ns}, reverse=True), "listed": any(l["official"] for l in old["lifts"] if main(l["ref"]) == r), **({"also": [k for k, v in also.items() if v == r]} if r in also.values() else {})} for r, c in centre.items()},
                 "platforms": platforms, "ways": ways, "stairs": stairs}

# ----- where the train stands. Car 1 is the front of trains on the first page of the chart (to Tochomae round the loop) and the rear of trains on the
# second page (to Hikarigaoka). This holds at every platform when the lift's place in the file is compared with its place in the chart, and is asserted.
CAR, FIRST = 132 / 8, {"1", "3", "6"}  # 8 cars, about 16.5 m each: the drawing needs no more than that
for slug, s in out.items():
    for pl, p in s["platforms"].items():
        last = next(w["in"][pl] for w in s["ways"].values() if pl in w["in"])
        x = s["lifts"][next(q["ref"] for q in reversed(last) if q["k"] == "lift")]["p"][0]; mid = sum(p["x"]) / 2
        go = p.get("go") or -s["platforms"]["2"]["go"]  # Tochomae 3 is an end of the line: its trains come from where platform 2's go
        side = go if (pl in FIRST) else -go             # where car 1 is: +1 = the right-hand end
        at = lambda c, d: side * (66 - ((c - 1) * 3 + d - .5) * CAR / 3)  # a door's place from the middle of the train
        near = min((at(*q) for q in p["lift"]), key=lambda v: abs(v - (x - mid))); off, wrong = x - mid - near, x - mid + near
        far = abs(x - mid) > 80  # Roppongi: the lift is beyond the end of the train
        assert far or abs(off) < 20 and abs(off) <= abs(wrong) + 1, (slug, pl, off, wrong)
        c = mid if far else mid + off
        p["train"] = [round(c + side * 66), round(c - side * 66)]; p["go"] = go; p.pop("cos", None)
        if p["next"] is None: p["end"] = True
        report.append(f"{slug} {pl}: lift is {abs(off):.0f} m from its place in the chart, the other way round {abs(wrong):.0f} m")
json.dump({"meta": {**{k: OLD["meta"][k] for k in ("fetched", "timetable")}, "doors": GAP_SOURCE}, "stations": out}, open(ROOT / "app/data/shapes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("\n".join(report)); print("shapes.json", (ROOT / "app/data/shapes.json").stat().st_size, "bytes")
