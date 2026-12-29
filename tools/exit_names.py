"""The name on the sign, where the GTFS file calls an entrance something else. Used by build_data, build_shapes, build_walks and build_escalators.

Tochomae: the file has "E1", with the only elevator between the street and the gates, and "A4", 35 m away, reached by stairs. Visitors look for A4:
- Toei's own elevator list names one street elevator at this station, "A4地上出入口～改札口" (data/lift-list.csv, E-28);
- OpenStreetMap has a surveyed elevator entrance with the number A4 (node 1701108900), 1 m from the file's E1;
- no other source uses E1.
So E1 is A4's elevator, and A4 is one exit with two doors. Toei's station map could not be read and nobody has looked at the sign on the spot."""
SIGN = {("429", "E1"): "A4"}


def exit_name(station, name):
    return SIGN.get((station, name), name)
