# Second city: Yokohama Municipal Subway, January 2027

**33 planned inspection windows** (31 for subway elevators, 2 for a road-office elevator at Sakuragicho) on **21 station days at 20 stations**. Same 20 columns as `tokyo/data/lifts/*.csv`. Source addresses, file fingerprints and credit line: `sources.json`. The PDFs themselves are not copied here.

    python3 import_yokohama.py 2027-01 blue.pdf green.pdf
    python3 build_feed.py 2027-01 Train.zip

## What it took
- 1 importer, 85 lines, no manual rows. Time was not measured with a clock, so quote none.
- New reading rules against the Toei PDFs: (1) dots in a day grid instead of a day in a cell; (2) colour: red = elevator, blue = escalator; (3) purple square = an elevator of the city's road office, explained in a note; (4) "夜間作業" note = night work, no date given; (5) two time windows per day, and one station with its own (Bandobashi 20:00-22:00); (6) one station name spelled two ways (三ツ沢 / 三ッ沢).
- The December files then needed one repair: their page is shifted by 12 points, so positions are now measured from the table head. No new wording.

## Checks
- The run stops if the month, weekdays, station numbers 1-32 and 1-10, colour against row, or number of marks do not fit.
- All January marks compared by eye with the page pictures. December read as a test: 41 windows, every station accounted for, nothing saved.
- Five station pages of the bureau (Bandobashi, Sakuragicho, Shin-Yokohama, Center Minami, Higashi-Yamata) show the same subway dates. They do not show the Sakuragicho road-office elevator. They give the afternoon window as 12:00-22:00 for all stations; we keep the PDF's hours.

## Uncertain or missing
- **Which elevator: not in the source.** No number, floors, place, or step-free alternative. Those cells are empty. So a date means "an elevator at this station", not "the station has no step-free way".
- The hours are a window in which the work is planned, not the exact time it is closed. Morning work may start early; work may run over, move or be cancelled (notes 1-3 of the PDF).
- 22 station entries are inspected at night and have no date: they are not "no closure".
- Repairs and breakdowns come as separate notices and are not included. February was not out on 2 January.
- Route and station ids are empty. 駅コード = line letter + the PDF's No; the numbers seen on station pages agree (B01-B03, B14-B19, B24-B26, B28-B30, G03-G08), the rest follow the same count.
- `evening` in 点検時間帯 is our word; the Tokyo files only have `daytime`.

## The feed is not built
The official GTFS with the real stop ids exists (https://ckan.odpt.org/dataset/yokohama_municipal_train, valid 25 Dec 2026 - 31 Dec 2027) but needs a registered access key, which we do not have for this work. `build_feed.py` is written and ran once on a made-up GTFS, kept outside the project, giving 33 alerts. **It has never read the real file.** No ids were invented. The GTFS has its own licence (公共交通オープンデータ基本ライセンス): read it before publishing a feed with its ids.
