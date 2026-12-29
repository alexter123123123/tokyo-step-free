"""Runs MobilityData's GTFS-Realtime validator on the published feed file itself. After every build_feed.py; build_pages.mjs refuses a feed this has not read.

    python3 tools/validate_feed.py <gtfs-realtime-validator-lib-...-withAllDependencies.jar>     needs Java and build/gtfs.zip

Writes the validator's own output to data/feed-validator-result.json, and to data/feed-validated.json which file it read and when.
The jar: https://github.com/MobilityData/gtfs-realtime-validator, `mvn package` in gtfs-realtime-validator-lib."""
import datetime as dt, hashlib, json, shutil, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FEED = ROOT / "app/feed/lift-alerts.pb"
# The validator compares the feed's own timestamp with the time of the file it reads. Seconds after a build that hides W008 (header older than
# 65 s), which everyone who downloads the file later gets. So wait until it is that old, and record what they get.
time.sleep(max(0, FEED.stat().st_mtime + 75 - time.time()))
with tempfile.TemporaryDirectory() as t:
    copy = Path(shutil.copy(FEED, t))
    run = subprocess.run(["java", "-jar", sys.argv[1], "-gtfs", str(ROOT / "build/gtfs.zip"), "-gtfsRealtimePath", t], capture_output=True, text=True)
    out = copy.with_name(copy.name + ".results.json")
    if not out.exists():
        sys.exit(f"no result from the validator:\n{run.stdout[-1500:]}\n{run.stderr[-1500:]}")
    text = out.read_text()
rules = [(r["errorMessage"]["validationRule"]["severity"], r["errorMessage"]["validationRule"]["errorId"], len(r["occurrenceList"])) for r in json.loads(text)]
print("validator:", rules)
if rules != [("WARNING", "W008", 1)]:  # the open data page says "0 errors, 1 warning"; anything else needs new words there
    sys.exit("not the result the open data page describes: nothing written")
(ROOT / "data/feed-validator-result.json").write_text(text)
now = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
(ROOT / "data/feed-validated.json").write_text(json.dumps({"date": now.date().isoformat(), "sha256": hashlib.sha256(FEED.read_bytes()).hexdigest(), "errors": 0, "warnings": ["W008"]}, indent=1) + "\n")
