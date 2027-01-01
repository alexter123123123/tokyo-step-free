"""Tokyo Step-Free: street walks without stairs, from the station elevators to the doors and between places.

    python3 tools/build_walks.py             writes app/data/walks.json (sources are cached in build/walks)
    python3 tools/build_walks.py --fresh     reads the map, the walking networks and the heights again first (exits come from build/gtfs.zip, made by build_data.py)

In: data/doors.csv (the entrance to use, with its source), app/data/places.json, app/data/stations.json, build/gtfs.zip (exits).
Map: OpenStreetMap. Second source: walking networks of the Ministry of Land, Infrastructure, Transport and Tourism (HokoNavi).
Heights: elevation tiles of the Geospatial Information Authority of Japan, 1 m and 5 m models.

Rules:
- stairs, escalators, raised kerbs, turnstiles, private ways and ways marked wheelchair=no are never used;
- a height is dropped (null) on bridges, in tunnels, under roofs, indoors and where the two height models disagree: the models show
  the ground, not the deck. If too little of a walk is known, its slope numbers are null: that means "not known", never "flat";
- sure: "two-sources" = the ministry's network or a city's published wheelchair route agrees with the map; "map-only" = only the map;
  "conflict" = the sources disagree or a person looking at the drawn route doubts it. A conflict must never be offered as good.
"""
import csv, gzip, io, json, math, sys, time, urllib.parse, urllib.request, zipfile
from collections import defaultdict
from pathlib import Path

import networkx as nx
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from exit_names import exit_name  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CACHE, OUT = ROOT / "build/walks", ROOT / "app/data/walks.json"
FRESH = "--fresh" in sys.argv
BOX = (35.650, 139.6855, 35.735, 139.812)
NETS = ["nwd_shibuya_sendagaya_shinjuku", "nwd_daimon_station", "nwd_ueno_station", "nwd_shinjuku", "nwd_national_stadium"]

# Pace: people over 60 in manual wheelchairs went 0.76 m/s at an outdoor event (Karmarkar et al. 2011, doi 10.1682/JRRD.2009.10.0177),
# so 45 m a minute, the same as in build_data.py. Minato City's wheelchair maps use 60.
PACE = 45
SIGNAL = 40 / 60    # our estimate: the average wait at a street light
LIFT = 3            # minutes for one elevator on the way, as in build_data.py
NEAR = 1300         # metres: the longest walk "between"
CREDITS = [
    "© OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright)",
    "Pedestrian network data (歩行空間ネットワークデータ), Ministry of Land, Infrastructure, Transport and Tourism, Public Data License 1.0, used for comparison",
    "Elevation tiles (標高タイル), Geospatial Information Authority of Japan (地理院タイル), processed by us",
]

KX, KY = math.cos(math.radians(35.68)) * 111320, 110950
dist = lambda a, b: math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY)


# ---------- sources ----------
def fetch(url, data=None, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, {"User-Agent": "step-free-map-build/1.0"}), timeout=200) as r:
                return r.read()
        except Exception as e:
            if getattr(e, "code", 0) == 404 or i == tries - 1:
                raise
            time.sleep(4 * (i + 1))


def cached(name, get):
    f = CACHE / name
    if FRESH or not f.exists():
        raw = get()  # a failed read must not destroy the last good copy
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(raw)
    return f.read_bytes()


def read_osm():
    b = ",".join(map(str, BOX))
    q = f"[out:json][timeout:180];way[highway]({b});out body;>;out body qt;"
    return fetch("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode())


def read_net(name):
    res = json.loads(fetch("https://ckan.hokonavi.go.jp/api/3/action/package_show?id=" + name))["result"]["resources"]
    return fetch(next(r["url"] for r in res if r["url"].endswith("link.geojson")))


# ---------- heights ----------
tiles = {}


def pixel(layer, z, X, Y):
    k = (layer, z, X // 256, Y // 256)
    if k not in tiles:
        f = CACHE / "dem" / f"{layer}_{z}_{k[2]}_{k[3]}.png"
        if not f.exists():
            f.parent.mkdir(parents=True, exist_ok=True)
            try:
                f.write_bytes(fetch(f"https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{k[2]}/{k[3]}.png"))
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                f.write_bytes(b"")  # no such tile
        tiles[k] = Image.open(io.BytesIO(f.read_bytes())).convert("RGB").load() if f.stat().st_size else None
    if tiles[k] is None:
        return None
    r, g, b = tiles[k][X % 256, Y % 256]
    v = r << 16 | g << 8 | b
    return None if v == 1 << 23 else (v if v < 1 << 23 else v - (1 << 24)) / 100


def height(p, layer, z):
    n = 2 ** z * 256
    x = (p[0] + 180) / 360 * n - .5
    y = (1 - math.asinh(math.tan(math.radians(p[1]))) / math.pi) / 2 * n - .5
    X, Y = math.floor(x), math.floor(y)
    s = w = 0
    for i in (0, 1):
        for j in (0, 1):
            v, k = pixel(layer, z, X + i, Y + j), (1 - abs(x - X - i)) * (1 - abs(y - Y - j))
            if v is not None:
                s, w = s + v * k, w + k
    return s / w if w > .3 else None


fine = lambda p: height(p, "dem1a_png", 17)
coarse = lambda p: height(p, "dem5a_png", 15)


# ---------- the street network ----------
LOOSE = {"gravel", "fine_gravel", "dirt", "ground", "earth", "grass", "sand", "pebblestone", "unpaved", "woodchips", "compacted"}
COBBLE = {"sett", "cobblestone", "unhewn_cobblestone"}
SKIP = {"motorway", "motorway_link", "trunk_link", "construction", "proposed", "raceway", "bus_guideway", "platform", "steps", "elevator"}
# Shinjuku-nishiguchi: D2 ends underground. The Sompo Museum's barrier-free route takes elevator "A" from there to the street (sompo-museum.org/access).
# The map has the elevator, but not its underground door: joined here to the nearest underground path.
STREET_LIFT = {"shinjuku-nishiguchi": 6440946260}


def closed(t):
    return t.get("foot") in ("no", "private") or t.get("access") in ("no", "private") and t.get("foot") not in ("yes", "designated", "permissive")


def off_ground(t):
    """The height model shows the ground, so it says nothing about these ways."""
    return any((t.get("bridge", "no") != "no", t.get("tunnel", "no") != "no", t.get("covered", "no") != "no", t.get("indoor", "no") != "no",
                t.get("layer", "0") != "0", t.get("level", "0") not in ("0", "1") or t.get("highway") == "corridor"))


def below(t):
    return t.get("level", "0").startswith("-") or t.get("layer", "0").startswith("-") or t.get("tunnel", "no") != "no"


def network(raw, ends):
    """The part of the map around the ends that people on wheels can use, as a graph."""
    node, ways = {}, []
    for e in raw["elements"]:
        if e["type"] == "node":
            node[e["id"]] = e
        elif e["type"] == "way":
            ways.append(e)
    G, blocked = nx.Graph(), set()
    for i, n in node.items():
        t = n.get("tags", {})
        if t.get("kerb") == "raised" or t.get("barrier") in ("stile", "turnstile", "kissing_gate", "wall", "fence", "full-height_turnstile") or t.get("wheelchair") == "no" and t.get("highway") != "bus_stop" \
                or t.get("barrier") and closed(t):
            blocked.add(i)
    for w in ways:
        t = w["tags"]; h = t["highway"]
        if h in SKIP or closed(t) or t.get("conveying", "no") != "no" or t.get("wheelchair") == "no" or t.get("tunnel") == "yes" and h in ("service", "primary_link", "secondary_link"):
            continue
        m = 1
        if h in ("primary", "secondary", "trunk", "tertiary"):  # the middle of a big road: only if no sidewalk is drawn
            m = 5 if "separate" in (t.get("sidewalk"), t.get("sidewalk:both"), t.get("sidewalk:left"), t.get("sidewalk:right")) else 2.2
        elif h in ("service", "cycleway"):
            m = 1.3
        elif h in ("residential", "unclassified", "living_street"):
            m = 1.1
        m *= 2.5 if t.get("surface") in LOOSE else 1.6 if t.get("surface") in COBBLE else 1
        for a, b in zip(w["nodes"], w["nodes"][1:]):
            if a in node and b in node and a not in blocked and b not in blocked:
                A, B = ((node[x]["lon"], node[x]["lat"]) for x in (a, b))
                L = dist(A, B); c = L * m
                if not G.has_edge(a, b) or c < G[a][b]["c"]:
                    G.add_edge(a, b, m=L, c=c, t=t, way=w["id"])
    pos = {n: (node[n]["lon"], node[n]["lat"]) for n in G}
    cell = lambda p: (int(p[0] * KX // 500), int(p[1] * KY // 500))
    keep = {(x + i, y + j) for x, y in map(cell, ends) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)}
    G = G.subgraph([n for n in G if cell(pos[n]) in keep])
    main = [n for c in nx.connected_components(G) if len(c) > 2000 for n in c]  # islands lead nowhere
    return G.subgraph(main).copy(), pos, node


def climb(G, pos):
    """A metre of height costs as much as 12 m of detour, so a gentler street wins if it isn't much longer."""
    z = {}
    def at(n):
        if n not in z:
            z[n] = coarse(pos[n])
        return z[n]
    def weight(u, v, k):
        if k["t"].get("level", "0").startswith("-"):  # station concourses: the map often joins them to the street where there is no elevator
            return 1e6
        if "w" not in k:
            a, b = (None, None) if off_ground(k["t"]) else (at(u), at(v))
            k["w"] = k["c"] + (0 if a is None or b is None else min(12 * abs(a - b), 3 * k["m"]))
        return k["w"] + (60 if lift(u) or lift(v) else 0)
    lift = lambda n: NODE[n].get("tags", {}).get("highway") == "elevator"
    return weight


# ---------- one walk ----------
def resample(line, flags, step=5):
    """Points every 5 m along the line, each with "is the ground model useful here"."""
    out, s, i = [(0, line[0], flags[0])], 0, 1
    for a, b, f in zip(line, line[1:], flags):
        L = dist(a, b)
        while L and s + L >= i * step:
            k = (i * step - s) / L
            out.append((i * step, (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), f)); i += 1
        s += L
    if s - out[-1][0] > 1:
        out.append((s, line[-1], flags[-1]))
    return out, s


def slope(line, flags):
    pts, total = resample(line, flags)
    z = []
    for _, p, ok in pts:
        a, b = (fine(p), coarse(p)) if ok else (None, None)
        z.append(None if b is None else b if a is None else None if abs(a - b) > .7 else a)
    n = len(z)
    for i in range(n - 1):  # a jump of over 15 % is a wall, a deck or a building edge, not a street
        if z[i] is not None and z[i + 1] is not None and abs(z[i] - z[i + 1]) > .15 * max(3, pts[i + 1][0] - pts[i][0]) + .1:
            z[i] = z[i + 1] = None
    bad = [not ok for _, _, ok in pts]
    z = [None if any(bad[max(0, i - 1):i + 2]) else v for i, v in enumerate(z)]  # the ramp up to a bridge belongs to the bridge
    sm = []
    for i, v in enumerate(z):
        w = [x for x in z[max(0, i - 2):i + 3] if x is not None]
        sm.append(None if v is None or len(w) < 3 and n > 3 else sum(w) / len(w))
    known = sum(v is not None for v in sm) / n
    grades = [0] * n; got = False
    for i in range(n - 4):
        if all(v is not None for v in sm[i:i + 5]):
            got = True; q = abs(sm[i + 4] - sm[i]) / (pts[i + 4][0] - pts[i][0]) * 100
            for j in range(i, i + 4):
                grades[j] = max(grades[j], q)
    up = down = 0; ref = None
    for v in sm:  # changes under 40 cm are noise
        if v is None:
            continue
        ref = v if ref is None else ref
        if v - ref >= .4:
            up += v - ref; ref = v
        elif ref - v >= .4:
            down += ref - v; ref = v
    ok = known >= .6 and got or n <= 4 and known == 1
    return dict(up=round(up, 1) if ok else None, down=round(down, 1) if ok else None, steepest=round(max(grades), 1) if ok else None,
                over5=5 * sum(g > 5 for g in grades) if ok else None, over8=5 * sum(g > 8 for g in grades) if ok else None, known=round(known, 2),
                profile=thin([[round(p[0]), None if v is None else round(v, 1)] for p, v in zip(pts, sm)])), total


def thin(p, eps=.25):
    """Profile points a drawing doesn't need go away; the edges of the unknown stretches stay."""
    out, run = [], []
    def flush():
        def cut(a, b):
            if b - a < 2:
                return []
            f = lambda i: abs(run[i][1] - run[a][1] - (run[b][1] - run[a][1]) * (run[i][0] - run[a][0]) / (run[b][0] - run[a][0] or 1))
            i = max(range(a + 1, b), key=f)
            return cut(a, i) + [i] + cut(i, b) if f(i) > eps else []
        if run:
            out.extend(run[i] for i in sorted({0, len(run) - 1, *cut(0, len(run) - 1)})); run.clear()
    for q in p:
        if q[1] is None:
            flush()
            if not out or out[-1][1] is not None:
                out.append(q)
        else:
            run.append(q)
    flush()
    if p[-1][1] is None and out[-1] != p[-1]:
        out.append(p[-1])
    return out


def simplify(l, eps=1.2):
    if len(l) < 3:
        return l
    a, b = l[0], l[-1]
    ax, ay, bx, by = a[0] * KX, a[1] * KY, b[0] * KX, b[1] * KY
    def off(p):
        x, y = p[0] * KX, p[1] * KY; q = (bx - ax) ** 2 + (by - ay) ** 2
        k = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / q)) if q else 0
        return math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay))
    i = max(range(1, len(l) - 1), key=lambda i: off(l[i]))
    return simplify(l[:i + 1], eps)[:-1] + simplify(l[i:], eps) if off(l[i]) > eps else [a, b]


# ---------- the second source ----------
class Second:
    """The ministry's network as short pieces in a grid."""
    CELL = 25

    def __init__(self, nets):
        self.grid, seen = defaultdict(list), set()
        for net in nets:
            for f in net["features"]:
                q = f["properties"]
                if q["link_id"] in seen:
                    continue
                seen.add(q["link_id"])
                bad = q["route_type"] in (5, 6) or q["lev_diff"] in (4, 5) or q["vtcl_slope"] in (7, 8) or q["width"] == 1
                g = [(x[0] * KX, x[1] * KY) for x in f["geometry"]["coordinates"]]
                for a, b in zip(g, g[1:]):
                    L = math.dist(a, b)
                    for i in range(int(L // 10) + 1):
                        k = min(1, (i * 10 + 5) / L) if L else 0
                        m = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
                        self.grid[int(m[0] // self.CELL), int(m[1] // self.CELL)].append((a, b, bad))

    def at(self, p, way):
        """None: nothing drawn here. True: an open sidewalk that runs the same way. False: only stairs, a step or a steep piece."""
        x, y = p[0] * KX, p[1] * KY; c = int(x // self.CELL), int(y // self.CELL); best = {}
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for a, b, bad in self.grid.get((c[0] + i, c[1] + j), ()):
                    dx, dy = b[0] - a[0], b[1] - a[1]; q = dx * dx + dy * dy
                    k = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) if q else 0
                    d = math.hypot(x - a[0] - k * dx, y - a[1] - k * dy)
                    if d < 12 and (not q or abs(dx * way[0] + dy * way[1]) / math.sqrt(q) > .7):
                        best[bad] = min(d, best.get(bad, 99))
        return None if not best else best.get(False, 99) <= best.get(True, 99) + 6

    def judge(self, line):
        pts, total = resample(line, [True] * (len(line) - 1), 10)
        s = []
        for i, (_, p, _) in enumerate(pts):
            a, b = pts[max(0, i - 1)][1], pts[min(len(pts) - 1, i + 1)][1]
            x, y = (b[0] - a[0]) * KX, (b[1] - a[1]) * KY; q = math.hypot(x, y) or 1
            s.append(self.at(p, (x / q, y / q)))
        run = worst = 0
        for v in s:
            run = run + 1 if v is False else 0; worst = max(worst, run)
        return sum(v is True for v in s) / len(s), worst * 10


# ---------- what a person found when looking at every drawn route and at the city's own wheelchair maps ----------
CITY = dict(sure="two-sources", source2="Minato City wheelchair map, course A")
REVIEW = {
    "akabanebashi|tokyo-tower": CITY | {"note": "Minato City calls the last slope steep (5 degrees) and recommends a helper."},
    "akabanebashi|zojoji": CITY,
    "tokyo-tower|zojoji": CITY | {"note": "Minato City calls the slope by the tower steep (5 degrees) and recommends a helper."},
    "shinjuku-nishiguchi|sompo-museum-of-art": dict(sure="two-sources", source2="The Sompo Museum's barrier-free route"),
    "roppongi|national-art-center-tokyo": dict(sure="two-sources", source2="The National Art Center's barrier-free route"),
}   # "from|to" -> {"sure":…, "note":…, "source2":…} or {"drop": why}


def main():
    global NODE
    osm = json.loads(cached("osm.json", read_osm))
    second = Second([json.loads(cached(n + ".link.geojson", lambda: read_net(n))) for n in NETS])
    places = json.loads((ROOT / "app/data/places.json").read_text())["places"]
    st = json.loads((ROOT / "app/data/stations.json").read_text())
    stations, far = st["paths"], st["far"]
    doors = defaultdict(dict)
    for r in csv.DictReader(open(ROOT / "data/doors.csv", encoding="utf-8")):
        doors[r["place"]][r["station"]] = r | {"at": (float(r["lon"]), float(r["lat"]))}
    G, pos, NODE = network(osm, [r["at"] for d in doors.values() for r in d.values()] + [s["c"] for s in stations.values()])
    weight = climb(G, pos)
    new = iter(range(-1, -10 ** 6, -1))

    def snap(p, low=False):
        """The nearest point of the network on the right side of the ground, never the middle of a big road: (metres, node). Cuts the way there."""
        best = (1e9,)
        x, y = p[0] * KX, p[1] * KY
        for u, v, k in G.edges(data=True):
            a, b = pos[u], pos[v]
            if min(a[0], b[0]) - .0008 > p[0] or max(a[0], b[0]) + .0008 < p[0] or min(a[1], b[1]) - .0008 > p[1] or max(a[1], b[1]) + .0008 < p[1]:
                continue
            if below(k["t"]) != low or k["t"]["highway"] in ("primary", "secondary", "tertiary", "trunk", "primary_link", "secondary_link"):
                continue
            dx, dy = (b[0] - a[0]) * KX, (b[1] - a[1]) * KY; q = dx * dx + dy * dy
            f = max(0, min(1, ((x - a[0] * KX) * dx + (y - a[1] * KY) * dy) / q)) if q else 0
            c = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
            best = min(best, (dist(c, p), f, u, v, c), key=lambda o: o[0])
        d, f, u, v, c = best
        if f * dist(pos[u], pos[v]) < .5: return d, u
        if (1 - f) * dist(pos[u], pos[v]) < .5: return d, v
        n = next(new); k = G[u][v]
        pos[n] = c; NODE[n] = {"id": n}
        for a, g in ((u, f), (v, 1 - f)):
            G.add_edge(a, n, m=k["m"] * g, c=k["c"] * g, t=k["t"], way=k["way"])
        G.remove_edge(u, v)
        return d, n

    z = zipfile.ZipFile(ROOT / "build/gtfs.zip")
    stops = [s for s in csv.DictReader(io.StringIO(z.read("stops.txt").decode("utf-8-sig"))) if s["location_type"] == "2"]
    exits = defaultdict(list)
    for sid, s in stations.items():
        names = s["ways"] or EXTRA_EXITS.get(sid, ())
        for r in stops:
            if r["stop_id"].startswith(s["gtfs"] + "N") and exit_name(s["gtfs"], r["stop_name"]) in names and (sid, r["stop_name"]) not in NOT_THESE:
                p = float(r["stop_lon"]), float(r["stop_lat"]); low = float(r["level_id"] or 0) < 0
                exits[sid].append(dict(name=exit_name(s["gtfs"], r["stop_name"]), at=p, below=low, snap=snap(p, low)))
    for sid, s in far.items():  # reached by another line: one exit, its place from OpenStreetMap
        exits[sid].append(dict(name=s["exit"]["name"], at=tuple(s["exit"]["at"]), below=False, snap=snap(s["exit"]["at"])))
    for sid, up in STREET_LIFT.items():
        gap, n = snap(pos[up], True)
        cellar = G.edge_subgraph([(u, v) for u, v, k in G.edges(data=True) if below(k["t"])])
        assert gap < 15, f"{sid}: elevator {gap:.0f} m from the underground path"
        for e in exits[sid]:
            e["lead"] = nx.shortest_path(cellar, e["snap"][1], n, "m") + [up]
        G.add_edge(n, up, m=gap, c=gap, w=1e5,  # only for the lead: no free walk may use it
                    t={"highway": "footway", "level": "-1", "tunnel": "yes"}, way=0)
    trees = {}

    def tree(n):
        if n not in trees:
            trees[n] = nx.single_source_dijkstra(G, n, weight=weight, cutoff=6000)
        return trees[n]

    def walk(A, B):
        """The easiest walk between any of the ends A and any of the ends B."""
        join = lambda e: e["lead"][-1] if e.get("lead") else e["snap"][1]  # a lead is the fixed piece between the end itself and the free part
        long = lambda e: e["snap"][0] + sum(G[u][v]["m"] for u, v in zip(e.get("lead", ()), e.get("lead", ())[1:]))
        best = min((tree(join(a))[0].get(join(b), 1e9) + long(a) + long(b), i, j) for i, a in enumerate(A) for j, b in enumerate(B))
        if best[0] >= 1e9:
            return None
        a, b = A[best[1]], B[best[2]]
        ns = a.get("lead", [])[:-1] + tree(join(a))[1][join(b)] + b.get("lead", [])[::-1][1:]
        for i, n in enumerate(ns if b.get("cut") or a.get("cut") else ()):  # there and back again on the same stretch
            j = len(ns) - 1 - ns[::-1].index(n)
            if j > i:
                ns = ns[:i] + ns[j:]; break
        es = [G[u][v] for u, v in zip(ns, ns[1:])]
        line = [pos[n] for n in ns]; flags = [not off_ground(e["t"]) for e in es]
        if a["snap"][0] > 2: line.insert(0, a["at"]); flags.insert(0, not a.get("below"))
        if b["snap"][0] > 2: line.append(b["at"]); flags.append(True)
        if len(line) < 2: line, flags = [a["at"], b["at"]], [True]
        sl, total = slope(line, flags)
        tag = lambda n: NODE[n].get("tags", {})
        signals = cross = 0; on = False
        for (u, v), e in zip(zip(ns, ns[1:]), es):
            c = e["t"].get("footway") == "crossing"
            if c and not on:
                cross += 1; lit = False
            if c and not lit and ("traffic_signals" in (e["t"].get("crossing"), tag(u).get("crossing"), tag(v).get("crossing")) or "yes" in (e["t"].get("crossing:signals"), tag(u).get("crossing:signals"), tag(v).get("crossing:signals"))):
                lit = True; signals += 1
            on = c
        lifts = sum(tag(n).get("highway") == "elevator" for n in ns[1:-1])
        loose = sum(e["m"] for e in es if e["t"].get("surface") in LOOSE)
        share, clash = second.judge(line)
        r = dict(m=round(total), min=math.ceil((total + loose + (sl["over5"] or 0)) / PACE + signals * SIGNAL + lifts * LIFT), **{k: sl[k] for k in ("up", "down", "steepest", "over5", "over8")},
                 sure="conflict" if clash >= 20 else "two-sources" if share >= .75 else "map-only", line=[[round(x, 5), round(y, 5)] for x, y in simplify(line)], profile=sl["profile"])
        for k, v in dict(crossings=cross, elevators=lifts, loose=round(loose)).items():
            if v: r[k] = v
        if (gap := max(a["snap"][0], b["snap"][0])) > 12 and not (a.get("below") or b.get("below")):
            r["gap"] = round(gap)  # metres at one end that no path on the map covers
        r["_"] = dict(a=a, b=b, share=share, clash=clash, known=sl["known"], ways=[e["way"] for e in es], nodes=ns, roads=sum(e["m"] for e in es if e["t"]["highway"] in ("primary", "secondary", "tertiary", "trunk")))
        return r

    def end(r):
        e = dict(name=r["entrance"], at=r["at"], snap=snap(r["at"]), doubt=r["doubt"])
        if r["via"]:
            e["cut"], e["lead"] = True, nx.dijkstra_path(G, e["snap"][1], snap(tuple(map(float, r["via"].split())))[1], weight)
        return e
    ends = {p["id"]: [end(r) for r in doors[p["id"]].values()] for p in places} | dict(exits)
    out, between = {}, {}

    def reviewed(key, r):
        v = REVIEW.get(key, {})
        if "drop" in v or r is None:
            print(f"  dropped {key}: {v.get('drop', 'no way without stairs on the map')}"); return None
        doubt = r["_"]["a"].get("doubt") or r["_"]["b"].get("doubt")
        if doubt: r.update(sure="conflict", note=doubt)
        r.update(v)
        notes = [r["note"]] if r.get("note") else []
        if "gap" in r:
            notes.append(f"About {r['gap']} m by the entrance cross open ground that the map shows no path for.")
        for doubtful, note in ((any(e and e["at"] in shaky for e in (r["_"]["a"], r["_"]["b"])), A1_NOTE), (DISPUTED & set(r["_"]["ways"]), RAMP_NOTE)):
            if doubtful:
                notes.append(note)
                if r["sure"] == "two-sources": r["sure"] = "map-only"
        if notes: r["note"] = " ".join(notes)
        return r

    shaky = {e["at"] for s in EXTRA_EXITS for e in exits[s]}
    for p in places:
        ds = doors[p["id"]]; main_door = ds[""]
        routes = {}
        for s in p["stations"]:
            d = ds.get(s["id"], main_door)
            r = reviewed(f"{s['id']}|{p['id']}", walk(exits[s["id"]], [end(d)]))
            if r:
                own = {"exit": r["_"]["a"]["name"]} | ({"door": list(d["at"])} if d is not main_door else {}) | ({"below": True} if r["_"]["a"]["below"] else {})
                routes[s["id"]] = own | r
        out[p["id"]] = dict(door=list(main_door["at"]), entrance=main_door["entrance"], doorSource=main_door["source"], doorSure=main_door["sure"], routes=routes)
    ids = list(ends)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if b in out.get(a, {}).get("routes", {}) or a in out.get(b, {}).get("routes", {}) or min(dist(x["at"], y["at"]) for x in ends[a] for y in ends[b]) > NEAR:
                continue
            if ends[a][0]["at"] == ends[b][0]["at"]:  # two places behind one entrance
                between[f"{a}|{b}"] = dict(m=0, min=1, up=0, down=0, steepest=0, over5=0, over8=0, sure="map-only", note="Same entrance.", line=[list(ends[a][0]["at"])] * 2, profile=[])
                continue
            r = walk(ends[a], ends[b])
            if r and r["m"] <= NEAR and (r := reviewed(f"{a}|{b}", r)):
                for k, s in (("exit", a), ("exitB", b)):
                    if s in exits: r[k] = r["_"]["a" if k == "exit" else "b"]["name"]
                between[f"{a}|{b}"] = r
    return out, between, G, pos


NOT_THESE = {("daimon", "A1"),    # its elevator ends half a floor under the street; B4 and B5 reach the sidewalk
             ("tochomae", "A4")}  # the stairs of A4; its elevator is the file's E1 (exit_names.py)
EXTRA_EXITS = {"shinjuku": ("A1",)}  # its street elevator is not joined to the street in the station file (station_link.py)

A1_NOTE = "We don't know when the street door of the elevator at exit A1 is open. Ask the station staff before you rely on it."
DISPUTED = {507709088, 1385308464}  # the slope beside the big stairs at the south end of Ueno Park
RAMP_NOTE = "The slope beside the stairs at the south end of Ueno Park is on the map, but the ministry's network shows only the stairs there."


def save(out, between):
    clean = lambda r: {k: v for k, v in r.items() if k != "_"}
    data = dict(meta=dict(pace=PACE, read=json.loads((CACHE / "osm.json").read_text()).get("read") or time.strftime("%Y-%m-%d", time.gmtime((CACHE / "osm.json").stat().st_mtime)), credits=CREDITS),
                places={k: v | {"routes": {s: clean(r) for s, r in v["routes"].items()}} for k, v in out.items()}, between={k: clean(r) for k, r in between.items()})
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    size = len(gzip.compress(raw, 9))
    assert size < 80_000, f"walks.json is {size} bytes gzipped"
    OUT.write_bytes(raw)
    rs = [r for p in data["places"].values() for r in p["routes"].values()]
    count = lambda l: {s: sum(r["sure"] == s for r in l) for s in ("two-sources", "map-only", "conflict")}
    print(f"walks.json: {len(rs)} station walks {count(rs)}, {len(between)} between {count(between.values())}, {size / 1000:.0f} KB gzipped")


if __name__ == "__main__":
    save(*main()[:2])
