"""A month's lift dates from the four official PDFs, for the days before the city's CSV for that month is out (the PDFs come first).
    python3 tools/pdf_month.py 2027-01      reads data/lifts/pdf/<month>_01..04.pdf, writes data/lifts/<month>.csv in the CSV's own format
The PDFs carry no lift ids: a lift is known by station, floors and location, and takes its id and route flag from an archived CSV month when
it is there. Every archived lift must be found again, or the run stops. A dash instead of a day means the lift is inspected at night (note at the
end of each PDF), so it has no daytime closure. Needs: pip install pdfplumber"""
import csv, io, re, sys, unicodedata
from pathlib import Path
import pdfplumber

ROOT = Path(__file__).resolve().parents[1]; month = sys.argv[1]; D = ROOT / "data/lifts"
LINE = {"01": "A", "02": "I", "03": "S", "04": "E"}
n = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s or "")).replace("~", "～").replace("〜", "～").replace("①", "1")
y, m = map(int, month.split("-")); lifts = []
for num, L in LINE.items():
    with pdfplumber.open(D / "pdf" / f"{month}_{num}.pdf") as pdf:
        head = n(pdf.pages[0].extract_text())
        if f"令和{y - 2018}年{m}月分" not in head:
            sys.exit(f"{num}: not the PDF for {month}: {head[:60]}")
        code = name = None
        for pg in pdf.pages:
            for t in pg.extract_tables():
                for r in t:
                    c = [n(x) for x in r]
                    if len(c) < 5 or "停止階" in c or "F" not in c[2]: continue
                    if c[0]: code, name = f"{L}-{int(re.sub(r'[^0-9]', '', c[0])):02d}", c[1]
                    lifts.append({"code": code, "name": name, "floors": c[2], "where": c[3], "day": c[4]})
key = lambda code, fl, wh: (code, n(fl), n(wh).replace("大江戸改札階", "大江戸線改札階"))
listed = {key(l["code"], l["floors"], l["where"]) for l in lifts}; cols = None; known = {}; same = diff = 0
for f in sorted(D.glob("*.csv")):
    if f.stem == month: continue
    for r in csv.DictReader(io.StringIO(f.read_text("utf-8-sig"))):
        cols = cols or list(r); k = key(r["駅コード"], r["停止階"], r["設置場所"]); known[k] = r
        if k in listed: same += 1
        else: diff += 1; print("in the CSV archive but not in the PDFs:", k)
print(f"{len(lifts)} lifts at {len({l['code'] for l in lifts})} stations; {same} of {same + diff} lifts of the archived CSVs found again")
if diff and "--accept" not in sys.argv: sys.exit("stop: look at the differences first")
ROUTE = {"A": ("Toei.Asakusa", "浅草線", "Asakusa Line"), "I": ("Toei.Mita", "三田線", "Mita Line"), "S": ("Toei.Shinjuku", "新宿線", "Shinjuku Line"), "E": ("Toei.Oedo", "大江戸線", "Oedo Line")}
rows, odd = [], []
for l in lifts:
    d = l["day"]
    if re.fullmatch(r"[―ー—-]*", d): continue
    days = re.findall(r"(\d+)日", d)
    if not days or re.sub(r"[\d日、,・]", "", d): odd.append(l)
    for x in days or [""]:
        R = ROUTE[l["code"][0]]
        rows.append({**dict.fromkeys(cols, ""), "路線ID": R[0], "路線コード": l["code"][0], "路線名_日本語": R[1], "路線名_英語": R[2], "駅コード": l["code"], "駅名_日本語": l["name"], "エレベータID": known.get(k := key(l["code"], l["floors"], l["where"]), {}).get("エレベータID", ""), "停止階": l["floors"], "設置場所": l["where"],
                     "点検時間帯": "daytime", "点検日": f"{y}/{m:02d}/{int(x):02d}" if x else "", "点検開始時間": "10:00", "点検終了時間": "16:00", "バリアフリー1ルート用": known.get(k, {}).get("バリアフリー1ルート用", "")})
for l in odd: print("read by hand:", l)
with open(D / f"{month}.csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, cols); w.writeheader(); w.writerows(rows)
(ROOT / "data/lift-list.csv").write_text("station_code,floors,location,daytime_closures\n" + "".join(f'{l["code"]},{l["floors"]},"{key("", "", l["where"])[2]}",{"no" if re.fullmatch(r"[―ー—-]*", l["day"]) else "yes"}\n' for l in lifts))
print(f"{len(rows)} closures written to data/lifts/{month}.csv; route flag unknown for {sum(not r['バリアフリー1ルート用'] for r in rows)}")
