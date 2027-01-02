# Tokyo Step-Free

**[tokyostepfree.com](https://tokyostepfree.com)** · [A day that a closure changes](https://tokyostepfree.com/#d=2027-01-22&from=tochomae&t=0900&p=tokyo-tower,shinjuku-gyoen&x=1) · [Open data](https://tokyostepfree.com/developers/) · [For railways](https://tokyostepfree.com/operators/)

Pick your day in Tokyo. The app plans it from elevator to elevator along the Toei Oedo Line, and changes the plan when a station elevator is
closed for maintenance that day. A static web app: no server of ours, no accounts. The browser asks the Public Transportation Open Data Center for live trains.

Built with AI tools: research, code, the matching of elevators and the translations. A Japanese speaker checked the Japanese text as of 1 January 2027. Nobody has checked the station ways on site yet.

- `app/` the site. `planner.js` is the engine (pure functions), `app.js` the page, `text.js` every sentence in English and Japanese.
- `data/lifts/` the monthly official elevator lists, archived (the city's file holds one month at a time).
- `data/lift-matching.csv` which elevator in the closure list is which elevator in the GTFS-Pathways file. Matched by us with AI help, each with a confidence and a reason. Not checked on site.
- `data/not-listed.csv` the 6 of Toei's 106 station numbers that its closure list leaves out, because another railway runs the station or its elevators.
- `app/feed/` elevator closures as GTFS-Realtime Service Alerts (`ACCESSIBILITY_ISSUE`) and JSON. `elevators.json` adds what an alert can't say: which elevator, the pathway IDs, and which entrances are left.
- `data/closure-days.json` for railways: how many possible day trips each weekday would break, per station (`tools/closure_days.mjs`).
- `data/second-city/` the same reading step for Yokohama's published inspection calendar. A test of the method: not in the plans or the feed.
- `data/pages/` the sentences of the About, Open data and operators pages in 22 languages.

## New month
    python3 tools/build_data.py && pip install gtfs-realtime-bindings && python3 tools/build_feed.py && python3 tools/build_elevators.py
    python3 tools/validate_feed.py <validator jar>      # writes data/feed-validated.json; build_pages.mjs refuses a feed it has not read
    python3 tools/build_network.py && node tools/build_hero_net.mjs && node tools/build_lang.mjs && node tools/build_pages.mjs   # build_lang: the names and notes in 20 more languages, from data/lang
    node --test tests/*.test.mjs && node tests/page.mjs

The official PDFs come out before the spreadsheet. Save the four files as `data/lifts/pdf/<month>_01..04.pdf` and run
`python3 tools/pdf_month.py <month>` first (needs `pdfplumber`). Once the spreadsheet for that month is out, `build_data.py` replaces them.

### February 2027, step by step (about 10 minutes)
1. From 25 January, run `python3 tools/build_data.py`. If it prints `2027-02`, the open table has the month: go to step 3.
2. If not, and only if Toei has allowed the use of its schedules: save the PDFs in a browser, then run `pdf_month.py 2027-02` as above.
3. Run the four commands under "New month". A new wording for an elevator stops the build and names the row to add to `data/lift-matching.csv`.
4. On the closures page, compare three dates with Toei's own schedule. Then pack, test and publish.

## Pack and publish
    ESBUILD=<folder with node_modules/esbuild> node tools/pack.mjs <new empty folder>
    ROOT=<that folder> node tests/page.mjs

## Two switches
- `sh tools/variant.sh <new empty folder> [validator.jar]`: the whole project without the closure dates that were read from PDF schedules. Pack that folder instead of this one.
- `sh tools/publish.sh <folder> --no-pathways`: the public copy without the files made from the station path data.

The packed folder is the site that goes online: the same pages, smaller. `app/` also runs as it is.

`build_data.py` lists any elevator it could not match. Unmatched elevators on a station's official step-free route block the whole station in plans.

## Data
- Toei train times and station paths: Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public Transportation, CC BY 4.0, changed by us.
- Closure dates: December 2026 from Toei's open data table, CC BY 4.0, changed by us. January 2027 (`data/lifts/2027-01.csv`, `data/lift-list.csv` and what is built from
  them, including the feed) was read from Toei's PDF schedules and is not covered by CC BY 4.0.
- `app/img/flags.svg`: flags from flag-icons 7.10.0, (c) 2013 Panayiotis Lipiridis, MIT.
- `app/data/walks.json`, `app/data/streets/`, `app/data/streets.json`, `app/data/oedo.json`, `app/tiles/`: © OpenStreetMap contributors, ODbL 1.0. Second source for walks: the pedestrian network data of the Ministry of
  Land, Infrastructure, Transport and Tourism (https://ckan.hokonavi.go.jp/), Public Data License 1.0. Heights: elevation tiles of the Geospatial Information Authority of
  Japan (https://maps.gsi.go.jp/development/ichiran.html), processed by us. Minato City's wheelchair map and Daredemo Tokyo: CC BY 4.0, changed by us.
- `app/data/toilets.json`, `app/data/toilets/`: Bureau of Social Welfare, Tokyo Metropolitan Government, CC BY 4.0, changed by us.
- Photos of places (`app/img/`): each under its own license (Pexels License, CC0, CC BY or CC BY-SA). `data/photos.json` lists the author, license and source page of each; the About page credits them. All are
  cropped and made smaller by us; a changed CC BY-SA photo stays under the same license. Rebuild with `python3 tools/build_photos.py <folder of originals> <list.json>`.
- Our matches and notes in `data/lift-matching.csv`: CC BY 4.0. The elevator names in it are Toei's.
- Fonts: Radio Canada, Radio Canada Big, Noto Sans, SIL Open Font License 1.1 (`app/fonts/OFL-RadioCanada.txt`, `app/fonts/OFL-RadioCanadaBig.txt`, `app/fonts/OFL.txt`). MapLibre GL JS: BSD 3-Clause (`app/vendor/maplibre-LICENSE.txt`).

The code is under the MIT license (`LICENSE`). The data is not: it stays under the terms above.

Not an official service. Questions: hello@tokyostepfree.com
