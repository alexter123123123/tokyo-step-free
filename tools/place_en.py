"""Lift locations in the official lists, in English ("A4b地上出入口～改札口" -> "street exit A4b to ticket gates"). A small fixed vocabulary;
a word it doesn't know gives None, and the page then shows the Japanese only. Run alone to check it against every lift: python3 tools/place_en.py"""
import re

NAMES = {"神保町": "Jimbocho", "市ヶ谷": "Ichigaya", "新宿・光が丘": "Shinjuku and Hikarigaoka", "大門・両国": "Daimon and Ryogoku", "大門・光が丘": "Daimon and Hikarigaoka", "両国・春日": "Ryogoku and Kasuga",
         "新宿": "Shinjuku", "六本木": "Roppongi", "清澄": "Kiyosumi", "新大橋": "Shin-ohashi", "大門": "Daimon", "両国": "Ryogoku", "一ツ橋": "Hitotsubashi", "西馬込": "Nishi-magome", "押上": "Oshiage",
         "河田": "Kawada", "東": "East", "南東": "South-east", "中之橋": "Nakanohashi", "小松川": "Komatsugawa", "大島": "Ojima", "南": "South", "北": "North", "江戸東京博物館": "Edo-Tokyo Museum",
         "本町南": "Honcho South", "大和町南": "Yamatocho South", "マインズタワー": "Maynds Tower"}
LINES = {"新宿線": "Shinjuku Line", "大江戸線": "Oedo Line", "浅草線": "Asakusa Line", "三田線": "Mita Line", "銀座線": "Ginza Line", "南北線": "Namboku Line", "半蔵門線": "Hanzomon Line", "JR線": "JR"}
FIXED = {"改札口": "ticket gates", "ホーム": "platform", "連絡通路": "passage", "乗換通路": "transfer passage", "連絡ホール": "hall", "コンコース": "concourse", "連絡通路・改札口": "passage and ticket gates",
         "連絡通路・半蔵門線乗換改札口": "passage and Hanzomon Line transfer gates", "新橋駅方地下通路": "underground passage towards Shimbashi Station", "ゆりかもめ汐留駅方地下通路": "underground passage towards Yurikamome Shiodome Station",
         "新宿駅連絡通路": "passage to Shinjuku Station", "つくばエクスプレス改札口": "Tsukuba Express gates", "明治座・人形町交差点(西側)改札口": "Meijiza and Ningyocho crossing gates (west side)", "明治座・人形町交差点(東側)改札口": "Meijiza and Ningyocho crossing gates (east side)"}
towards = lambda j: f"towards {NAMES[j]}"


def part(p):
    if p in FIXED: return FIXED[p]
    for j, e in LINES.items():
        if p.startswith(j) and p != j:
            r = p[len(j):]
            return {"改札階": f"{e} gate level", "連絡通路": f"passage to the {e}", "連絡ホール": f"{e} hall"}.get(r) or f"{e} {part(r)}"
    if m := re.fullmatch(r"(?:(\d+)番|([A-Z]\d+[a-z]?))地上出入口(?:\((.+?)口?\))?", p):
        x = m[3] and {"シビックセンター": "Civic Center"}.get(m[3], NAMES.get(m[3])); return f"street exit {m[1] or m[2]}" + (f" ({x or 1 / 0})" if m[3] else "")
    if m := re.fullmatch(r"地上出入口\((.+)口\)", p): return f"{NAMES[m[1]]} street exit"
    if m := re.fullmatch(r"(.+)口地上出入口", p): return f"{NAMES[m[1]]} street exit"
    if m := re.fullmatch(r"([A-Z]\d+)出口乗換通路", p): return f"transfer passage at exit {m[1]}"
    if m := re.fullmatch(r"(\d+)(?:[・,](\d+))?番(?:線(?:\((.+)方面\))?ホーム|連絡通路)(?:\((.+)方\))?", p):
        n = f"{m[1]} and {m[2]}" if m[2] else m[1]
        if "連絡通路" in p: return f"passage to exits {n}"
        return f"platform{'s' if m[2] else ''} {n}" + (f" ({towards(m[3])})" if m[3] else "") + (f" ({NAMES[m[4]]} end)" if m[4] else "")
    if m := re.fullmatch(r"(\d+)番線改札口(?:\((.+線)\))?", p): return f"platform {m[1]} ticket gates" + (f" ({LINES[m[2]]})" if m[2] else "")
    if m := re.fullmatch(r"改札口\((.+)口\)", p): return f"{NAMES[m[1]]} ticket gates"
    if m := re.fullmatch(r"(.+)方面(改札口|ホーム)", p): return f"{FIXED[m[2]]} {towards(m[1])}"
    if m := re.fullmatch(r"(連絡通路|ホーム)\((.+)方面\)", p): return f"{FIXED[m[1]]} {towards(m[2])}"
    if m := re.fullmatch(r"ホーム\((.+)方\)", p): return f"platform ({NAMES[m[1]]} end)"
    raise KeyError(p)


def place_en(where):
    try: return " to ".join(part(p) for p in where.split("～"))
    except (KeyError, ZeroDivisionError): return None


if __name__ == "__main__":
    import csv, sys
    from pathlib import Path
    L = [r["location"] for r in csv.DictReader(open(Path(__file__).resolve().parents[1] / "data/lift-list.csv"))]
    bad = [w for w in L if not place_en(w)]
    if "-v" in sys.argv: print("\n".join(sorted({f"{w} = {place_en(w)}" for w in L})))
    print(f"{len(L)} lifts, no English for {len(bad)}: {bad}"); sys.exit(bool(bad))
