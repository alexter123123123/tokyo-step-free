"""Yokohama Municipal Subway: one month's planned elevator inspections, from the official PDF grids to the columns of tokyo/data/lifts/*.csv.
    python3 import_yokohama.py 2027-01 blue.pdf green.pdf [--check]      --check: read and test, write nothing
A red dot = an elevator at that station is inspected in that time window on that day. The PDF does not say which elevator, its floors, or
whether another step-free way exists: those columns stay empty. Every check that fails stops the run. Needs: pip install pdfplumber"""
import calendar, csv, datetime as dt, hashlib, re, sys, unicodedata
from pathlib import Path
import pdfplumber

HERE = Path(__file__).resolve().parent
month, files, check = sys.argv[1], sys.argv[2:4], "--check" in sys.argv
y, m = map(int, month.split("-")); last = calendar.monthrange(y, m)[1]
COLS = "路線ID,路線コード,路線名_日本語,路線名_英語,駅ID,駅コード,駅の並び,駅名_日本語,駅名_英語,エレベータID,停止階,設置場所,緯度,経度,重量制限,点検時間帯,点検日,点検開始時間,点検終了時間,バリアフリー1ルート用".split(",")
LINES = [("B", "ブルーライン", "Blue Line", 32), ("G", "グリーンライン", "Green Line", 10)]
n = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).replace("ヶ", "ケ").replace("三ツ沢", "三ッ沢")  # the PDF spells Mitsuzawa both ways
mid = lambda o, a="top", b="bottom": (o[a] + o[b]) / 2

def kind(ch):
    """What a mark means, by shape and colour (the legend: red dot = elevator, blue dot = escalator; purple square = see the page's own note)."""
    r, g, b = ch["non_stroking_color"]
    if ch["text"] == "■": return "other"
    if r > .9 and b < .1: return "lift"
    if b > .5 and r < .3: return "escalator"
    sys.exit(f"unknown mark {ch['text']} in colour {ch['non_stroking_color']}")

rows, night, empty, count = [], [], [], {"lift": 0, "escalator": 0, "other": 0}
for file, (L, ja, en, total) in zip(files, LINES):
    seen = []
    with pdfplumber.open(file) as pdf:
        for pg in pdf.pages:
            W = pg.extract_words(); text = n(pg.extract_text())
            assert f"{ja}駅エレベーター・エスカレーター点検日程表(令和{y - 2018}年{m}月)" in text, f"{file}: not the {ja} sheet for {month}"
            no = next(w for w in W if w["text"] == "No"); left = next(w["x1"] for w in W if w["text"] == "点検予定時間帯") + 8  # the day grid starts right of this
            days = {int(w["text"]): mid(w, "x0", "x1") for w in W if w["text"].isdigit() and abs(w["top"] - no["top"]) < 6 and w["x0"] > left}
            assert list(days) == list(range(1, last + 1)), days
            wd = [w for w in W if w["text"] in "月火水木金土日" and 8 < w["top"] - no["top"] < 18 and w["x0"] > left]
            assert ["月火水木金土日".index(w["text"]) for w in wd] == [dt.date(y, m, d).weekday() for d in days], "weekdays do not fit the month"
            half = (days[2] - days[1]) / 2
            # time windows, top to bottom: "AM 9:00～12:00", "PM 12:00～17:00" or a dash (no such machine)
            slots = []
            for ln in pg.crop((left - 90, no["bottom"], left + 8, pg.bbox[3])).extract_text_lines():
                t = n(ln["text"]); w = re.fullmatch(r"(AM|PM)(\d+):(\d\d)[~～](\d+):(\d\d)", t)
                if w: slots.append((mid(ln), f"{int(w[2]):02d}:{w[3]}", f"{int(w[4]):02d}:{w[5]}"))
                elif re.fullmatch(r"[-―ー−－]", t): slots.append((mid(ln), None, None))
                elif t and ln["top"] < no["top"] + 372 and not t.startswith(("(", "※")) and "点検" not in t: sys.exit(f"unread time window: {t}")
            nums = [w for w in W if w["text"].isdigit() and w["x1"] < no["x1"] + 5 and w["top"] > no["bottom"] + 5]
            slots = slots[:4 * len(nums)]
            assert len(slots) == 4 * len(nums), (len(slots), len(nums))
            st = []
            for i, w in enumerate(nums):  # four windows per station: elevator x2, escalator x2
                a, b = slots[4 * i][0] - 5, slots[4 * i + 3][0] + 5
                assert a < mid(w) < b
                name = "".join(x["text"] for x in sorted((x for x in W if no["x1"] + 3 < x["x0"] < no["x0"] + 86 and a < mid(x) < b), key=lambda x: (round(x["top"]), x["x0"])))
                assert name.endswith("駅"), name
                st.append({"no": int(w["text"]), "name": name[:-1], "hit": False})
            dark = {n(x) for x in re.findall(r"([^\s。]+?)駅エレベーターの点検は、夜間作業で行います", pg.extract_text())}
            dark = {d.removeprefix("エレベーター") for d in dark}; assert dark <= {n(s["name"]) for s in st}, dark
            legend = []
            for ch in pg.chars:
                if ch["text"] not in "●■○◎▲△×": continue
                x, yy, k = mid(ch, "x0", "x1"), mid(ch), kind(ch)
                if yy > slots[-1][0] + 6: legend.append(k); continue
                d = min(days, key=lambda q: abs(days[q] - x)); i = min(range(len(slots)), key=lambda q: abs(slots[q][0] - yy))
                assert abs(days[d] - x) < half * .6 and abs(slots[i][0] - yy) < 3, ("mark between two cells", ch["text"], x, yy)
                s, (_, a, b) = st[i // 4], slots[i]
                assert a and (k == "escalator") == (i % 4 > 1), ("mark in the wrong row", s, k)  # colour and row must agree
                count[k] += 1
                if k == "escalator": continue
                s["hit"] = True; where = ""
                if k == "other":  # an elevator of the road office, explained in a note on the page
                    w = re.search(r"「■」は道路局及び中土木事務所が管理する道路施設「(.+?)」の点検日を示す", text); assert w and s["name"] == "桜木町", "a square without its known note"
                    where = f"{w[1]}（道路局・中土木事務所が管理）"
                rows.append({**dict.fromkeys(COLS, ""), "路線コード": L, "路線名_日本語": ja, "路線名_英語": en, "駅コード": f"{L}{s['no']:02d}", "駅の並び": s["no"], "駅名_日本語": s["name"], "設置場所": where,
                             "点検時間帯": "evening" if a >= "17:00" else "daytime", "点検日": f"{y}/{m:02d}/{d:02d}", "点検開始時間": a, "点検終了時間": b})
            assert legend.count("lift") == 1 and legend.count("escalator") == 1, legend
            for s in st:
                assert not (s["hit"] and n(s["name"]) in dark), ("night work and a daytime dot", s)
                if n(s["name"]) in dark: night.append(f"{L}{s['no']:02d} {s['name']}")
                elif not s["hit"]: empty.append(f"{L}{s['no']:02d} {s['name']}")
            seen += [s["no"] for s in st]
    assert seen == list(range(1, total + 1)), f"{ja}: stations {seen}"
rows.sort(key=lambda r: (r["駅コード"], r["点検日"], r["点検開始時間"]))
keys = [tuple(r.values()) for r in rows]; assert len(keys) == len(set(keys)) == count["lift"] + count["other"]
print(f"{month}: {len(rows)} windows, {len({(r['駅コード'], r['設置場所'], r['点検日']) for r in rows})} station days, {len({r['駅コード'] for r in rows})} stations; marks {count}")
print(f"night work, no date printed ({len(night)}):", ", ".join(night)); print(f"no elevator date and no note ({len(empty)}):", ", ".join(empty) or "none")
for f in files: print(Path(f).name, "sha256", hashlib.sha256(Path(f).read_bytes()).hexdigest())
if not check:
    with open(HERE / f"yokohama-{month}.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)
