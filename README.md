# Tokyo Step-Free

Pick your day in Tokyo. The app plans it lift to lift along the Toei Oedo Line, and changes the plan when a station lift is closed for
maintenance that day. A static web app: no server, no accounts, nothing sent anywhere.

- `app/` the site. `planner.js` is the engine (pure functions), `app.js` the page, `i18n.js` every sentence in English and Japanese.
- `data/lifts/` the monthly official lift lists, archived (the city's file holds one month at a time).
- `data/lift-matching.csv` which lift in the closure list is which lift in the GTFS-Pathways file. Made by hand, with a confidence and a reason.
- `app/feed/` lift closures as GTFS-Realtime Service Alerts (`ACCESSIBILITY_ISSUE`) and JSON.

## New month
    python3 tools/build_data.py && pip install gtfs-realtime-bindings && python3 tools/build_feed.py
    node --test tests/*.test.mjs && node tests/page.mjs

The official PDFs come out before the spreadsheet. Save the four files as `data/lifts/pdf/<month>_01..04.pdf` and run
`python3 tools/pdf_month.py <month>` first (needs `pdfplumber`). Once the spreadsheet for that month is out, `build_data.py` replaces them.

`build_data.py` lists any lift it could not match. Unmatched lifts on a station's official step-free route block the whole station in plans.

## Data
Bureau of Transportation, Tokyo Metropolitan Government / Association for Open Data of Public Transportation, CC BY 4.0, changed by us.
Exception: the January 2027 lift dates (`data/lifts/2027-01.csv`, `data/lift-list.csv`, and what is built from them) were read from the schedules on
Toei's website before the open data file was out. They are not covered by CC BY 4.0.

The code is under the MIT licence (`LICENSE`). The data in `data/`, `app/data/` and `app/feed/` is not: apart from that exception it stays under CC BY 4.0 with the
credit above. The typeface, Atkinson Hyperlegible Next (Braille Institute), is under the SIL Open Font License 1.1.

Not an official service. Questions: hello@tokyostepfree.com
