"""Tokyo Step-Free: the streets a wheelchair can use, in small pieces the browser can find a way through ("Find me").

    python3 tools/build_streets.py      writes app/data/streets/<x>_<y>.pbf and app/data/streets.json

The same map, the same rules and the same costs as build_walks.py (no stairs, escalators, raised kerbs, private ways), for every street
in its box and not only for 31 places. app/way.js reads the files and finds the way on the visitor's device: the position is never sent.

One piece covers 0.01 x 0.01 degrees. Numbers are varints, one stream after the other (see `piece` below and `read` in app/way.js).
Derived from OpenStreetMap, so the pieces are under the ODbL 1.0; heights from the Geospatial Information Authority of Japan.
"""
import csv, gzip, json, math, shutil, struct, sys, time
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import build_walks as W  # noqa: E402

OUT, INDEX = W.ROOT / "app/data/streets", W.ROOT / "app/data/streets.json"
CELL = 10_000          # millionths of a degree
STEP = 10              # metres between two heights
NO = -32768            # no height known here
BIG = {"primary", "secondary", "tertiary", "trunk", "primary_link", "secondary_link"}
q = lambda p: (round(p[0] * 1e6), round(p[1] * 1e6))


def varint(out, n):
    while n > 127:
        out.append(n & 127 | 128); n >>= 7
    out.append(n)


zig = lambda n: n << 1 if n >= 0 else (-n << 1) - 1


def main():
    osm = json.loads(W.cached("osm.json", W.read_osm))
    S, w0, N, e0 = W.BOX
    G, pos, node = W.network(osm, [(w0 + i * .0045, S + j * .0045) for i in range(30) for j in range(20)])
    W.NODE = node
    weight = W.climb(G, pos)
    tag = lambda n: node[n].get("tags", {})
    lift = lambda n: tag(n).get("highway") == "elevator"
    G.remove_edges_from([(u, v) for u, v, k in G.edges(data=True) if k["t"].get("level", "0").startswith("-") or k["way"] in W.DISPUTED])
    import networkx as nx
    G = G.subgraph([n for c in nx.connected_components(G) if len(c) > 2000 for n in c]).copy()

    def kind(u, v, k):
        """What has to stay the same along one edge: [crossing, signal, loose ground, no ground height, a big road's middle, below the street]."""
        t = k["t"]; c = t.get("footway") == "crossing"
        s = c and ("traffic_signals" in (t.get("crossing"), tag(u).get("crossing"), tag(v).get("crossing")) or "yes" in (t.get("crossing:signals"), tag(u).get("crossing:signals"), tag(v).get("crossing:signals")))
        return c | s << 1 | (t.get("surface") in W.LOOSE) << 2 | W.off_ground(t) << 3 | (t["highway"] in BIG) << 4 | W.below(t) << 5

    for u, v, k in G.edges(data=True):
        k["kind"] = kind(u, v, k); k["cost"] = weight(u, v, k) - (60 if lift(u) or lift(v) else 0)  # an elevator costs its time in way.js
    stop = {n for n in G if G.degree(n) != 2 or lift(n) or len({G[n][m]["kind"] for m in G[n]}) > 1}
    chains, seen = [], set()
    for n in stop:
        for m in G[n]:
            if (n, m) in seen: continue
            c = [n, m]; seen |= {(n, m)}
            while c[-1] not in stop:
                x = next(y for y in G[c[-1]] if y != c[-2]); c.append(x)
            seen.add((c[-1], c[-2])); chains.append(c)
    print(f"{len(stop)} crossings, {len(chains)} ways", flush=True)

    memo = {}
    def height(p):
        if p not in memo:
            a, b = W.fine(p), W.coarse(p)
            memo[p] = None if b is None else b if a is None else None if abs(a - b) > .7 else a
        return memo[p]

    tiles = defaultdict(list); metres = 0
    for c in chains:
        line = [pos[n] for n in c]; es = [G[a][b] for a, b in zip(c, c[1:])]
        m = sum(e["m"] for e in es); cost = sum(e["cost"] for e in es); k = es[0]["kind"]; metres += m
        if c[0] == c[-1] and m < 60: continue  # a turning circle
        n = max(1, (round(m * 10) + STEP * 5) // (STEP * 10)); h = []  # from the stored length, in whole numbers: way.js must count the same
        if not k & 8:
            at, i, s = 0, 0, 0
            for j in range(n + 1):
                d = m * j / n
                while i < len(es) - 1 and s + es[i]["m"] < d: s += es[i]["m"]; i += 1
                f = min(1, (d - s) / (es[i]["m"] or 1)); a, b = line[i], line[i + 1]
                z = height((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)); h.append(NO if z is None else round(z * 10))
        p = [q(x) for x in W.simplify(line)]
        if p[0] == p[-1] and len(p) < 3: continue
        tiles[p[0][0] // CELL, p[0][1] // CELL].append((p, round(m * 10), round(cost * 10), k, h))
    up = {q(pos[n]) for n in stop if lift(n)}

    def piece(key, l):
        """count · for each way, sorted by its start: start x, start y, points, the steps between them, length, extra cost, kind, heights · elevators"""
        X, Y = key[0] * CELL, key[1] * CELL
        l.sort(); s = [bytearray() for _ in range(7)]; x0 = 0
        for p, m, cost, k, h in l:
            varint(s[0], p[0][0] - X - x0); x0 = p[0][0] - X; varint(s[1], p[0][1] - Y); varint(s[2], len(p) - 2)
            for a, b in zip(p, p[1:]):
                varint(s[3], zig(b[0] - a[0])); varint(s[3], zig(b[1] - a[1]))
            varint(s[4], m); varint(s[4], max(0, cost - m)); s[5].append(k)
            if h:  # each height as the step from the last known one; 1 stands for "not known"
                z = 0
                for v in h:
                    if v == NO: varint(s[6], 0)
                    else: varint(s[6], zig(v - z) + 1); z = v
        e = sorted(x for x in up if x[0] // CELL == key[0] and x[1] // CELL == key[1]); tail = bytearray(); varint(tail, len(e))
        for a, b in e: varint(tail, a - X); varint(tail, b - Y)
        head = bytearray(); varint(head, len(l))
        for b in s: varint(head, len(b))
        return bytes(head) + b"".join(map(bytes, s)) + bytes(tail)

    OUT.mkdir(exist_ok=True); old = {f.name for f in OUT.glob("*.pbf")}; raw = gz = 0; top = 0
    for key, l in sorted(tiles.items()):
        b = piece(key, l); name = f"{key[0]}_{key[1]}.pbf"; (OUT / name).write_bytes(b); old.discard(name); z = len(gzip.compress(b, 6)); raw += len(b); gz += z; top = max(top, z)
    for f in old: (OUT / f).unlink()
    print(f"{metres / 1000:.0f} km in {len(tiles)} pieces: {raw / 1e6:.1f} MB, {gz / 1e6:.2f} MB compressed, the largest {top / 1000:.0f} KB")

    # where a way may end: the street elevators of our stations and the doors of our places
    st = json.loads((W.ROOT / "app/data/stations.json").read_text()); shapes = json.loads((W.ROOT / "app/data/shapes.json").read_text())["stations"]; ends = {}
    for sid, s in st["paths"].items():
        for e in s["ways"]:
            if (sid, e) in W.NOT_THESE and any((sid, x) not in W.NOT_THESE for x in s["ways"]): continue
            x = shapes[sid]["exits"][e]; o = {"e": e, "at": x["at"]}
            if x["level"] < 0: o["below"] = True
            if sid in W.STREET_LIFT: o |= {"at": [round(c, 6) for c in (node[W.STREET_LIFT[sid]]["lon"], node[W.STREET_LIFT[sid]]["lat"])], "down": x["at"]}
            ends.setdefault(sid, []).append(o)
    for sid, s in st["far"].items(): ends[sid] = [{"e": s["exit"]["name"], "at": s["exit"]["at"]}]
    INDEX.write_text(json.dumps(dict(meta=dict(pace=W.PACE, box=[w0, S, e0, N], read=time.strftime("%Y-%m-%d", time.gmtime((W.CACHE / "osm.json").stat().st_mtime)), credits=[W.CREDITS[0], W.CREDITS[2]]),
                                     pieces=sorted(f"{a}_{b}" for a, b in tiles), ends=ends), ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
