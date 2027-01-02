#!/bin/sh
# The switch for the closure dates that come from the PDF schedules, whose reuse Toei has not confirmed.
#   sh tools/variant.sh <new empty folder> [validator.jar]        a full copy of the project without those dates: ready to pack and put online
# Those months then say "not published yet". Takes about a minute. The project itself is not touched.
set -eu
cd "$(dirname "$0")/.."
to="${1:?new empty folder}"; mkdir -p "$to"; [ -z "$(ls -A "$to")" ] || { echo "$to is not empty"; exit 1; }
tar --exclude=node_modules --exclude=__pycache__ -cf - . | tar -xf - -C "$to"
cd "$to"
python3 tools/build_data.py --offline --no-pdf
# Toei did publish those months, only not as open data: the words have to say that
sed -i "s/Toei hasn't published the closures for \${mo} yet/The closures for \${mo} are not in Toei's open data yet/; s/dates not published/dates not in the open data/; s/not published yet/not in the open data yet/g; s/まだ公表されていません/まだオープンデータにありません/g; s/未公表/データ未掲載/g" app/words.js app/text.js
python3 tools/build_shapes.py
python3 tools/build_escalators.py
python3 tools/build_feed.py
python3 tools/build_elevators.py
[ -n "${2:-}" ] && python3 tools/validate_feed.py "$2" || echo "check the feed before this goes online: python3 tools/validate_feed.py <validator.jar>"
node tools/build_pages.mjs || true  # it complains until the feed has been checked
python3 - <<'P'
import json
c, f = json.load(open("app/data/closures.json")), json.load(open("app/feed/lift-alerts.json"))
print("months:", c["meta"]["months"], "closures:", len(c["closures"]), "alerts:", len(f.get("entity", [])))
P
