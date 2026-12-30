"""Shinjuku, exit A1: the one link that is missing in Toei's station file. Used by build_data, build_shapes and build_escalators.

The file has the elevator beside exit A1, but not its door at street level, so no way joins the street to the gates. Two other sources close the gap:
- Toei's own elevator list names it: "1F～B3F, A1地上出入口(マインズタワー口)～改札口" (E-27, in the open table of December 2026);
- the ministry's walkway data (HokoNavi, station_oedo_shinjuku, contest data until 12 March 2027) joins that door to the street: 14 m, no step.
Not known: the opening hours of the door, and nobody has looked at it on the spot. The app says so (DOOR_NOTE in app/words.js).
Switched off together with the ministry's data: see tools/variant.sh."""
from pathlib import Path

DOOR, SHAFT, STREET = "428H0001", "428N0002", "428N0193"
ON = (Path(__file__).resolve().parents[1] / "data/inside.json").exists()


def add_link(stops, pathways):
    """Adds the door and the two links to rows read from the GTFS file (a dict of stops, a list of pathways)."""
    if not ON or DOOR in stops:
        return pathways
    stops[DOOR] = {**stops[SHAFT], "stop_id": DOOR, "level_id": stops[STREET]["level_id"]}
    row = {**{k: "" for k in pathways[0]}, "is_bidirectional": "1"}
    return pathways + [{**row, "pathway_id": "428HL01", "from_stop_id": STREET, "to_stop_id": DOOR, "pathway_mode": "1", "length": "13.7"},
                       {**row, "pathway_id": "428HL02", "from_stop_id": DOOR, "to_stop_id": SHAFT, "pathway_mode": "5"}]
