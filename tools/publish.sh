#!/bin/sh
# Copies this project to its public repository.
#   sh tools/publish.sh <folder>                  everything except what we may not pass on
#   sh tools/publish.sh <folder> --no-pathways    also without what is made from the station path file (offered for the contest; its page says CC BY 4.0 too)
# Always left out: the operator's PDFs (they carry its logo) and the slopes and widths from the ministry's contest data.
set -eu
cd "$(dirname "$0")/.."
to="${1:?folder of the public repository}"; mode="${2:-}"
skip='^data/lifts/pdf/|^data/inside\.json$'
[ "$mode" != --no-pathways ] || skip="$skip|^app/data/(stations|shapes|escalators)\.json$|^app/feed/elevators\.json$"
git ls-files | grep -Ev "$skip" | tar -cf - -T - | tar -xf - -C "$to"
python3 - "$to" "$mode" <<'P'
import csv, io, json, sys
from pathlib import Path
to, bare = Path(sys.argv[1]), sys.argv[2] == "--no-pathways"
for f in ["data/inside.json"] + (["app/data/stations.json", "app/data/shapes.json", "app/data/escalators.json", "app/feed/elevators.json"] if bare else []):
    (to / f).unlink(missing_ok=True)
if bare:  # our matching stays, the coordinates from the path file go
    for f in ("data/lift-matching.csv", "app/developers/elevator-matching.csv"):
        r = list(csv.DictReader(io.StringIO((to / f).read_text())))
        with open(to / f, "w", newline="") as o:
            w = csv.DictWriter(o, [k for k in r[0] if k not in ("gtfs_lat", "gtfs_lon")], extrasaction="ignore", lineterminator="\n"); w.writeheader(); w.writerows(r)
else:
    p = to / "app/data/stations.json"; d = json.loads(p.read_text())
    for x in d["paths"].values():
        x.pop("inside", None)
    p.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
P
grep -qx 'data/lifts/pdf/' "$to/.gitignore" || echo 'data/lifts/pdf/' >> "$to/.gitignore"
git -C "$to" status --short
