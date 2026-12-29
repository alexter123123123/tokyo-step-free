"""Cleared photos -> app/img/ and "pictures" in app/data/places.json.
    python3 tools/build_photos.py <folder with src/<id>.jpg> [photos.json]
The list with author, license and file page is data/photos.json; a new list replaces it. Only CC0, public domain, CC BY, CC BY-SA and the Pexels License are let through."""
import json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
src, keep = Path(sys.argv[1]), ROOT / "data/photos.json"
if len(sys.argv) > 2:
    raw = json.loads(Path(sys.argv[2]).read_text())
    keep.write_text(json.dumps([{k: p.get(k) for k in ("id", "file_page", "title", "author", "author_url", "license", "license_url", "date_taken", "focus", "alt_en", "alt_ja")} for p in raw], ensure_ascii=False, indent=1) + "\n")
photos, places = json.loads(keep.read_text()), json.loads((ROOT / "app/data/places.json").read_text())
ids, out, img = {p["id"] for p in places["places"]}, {}, ROOT / "app/img"
img.mkdir(exist_ok=True)
for p in photos:
    lic = p["license"]
    if lic != "Pexels License" and not re.match(r"^(CC0|Public domain|CC BY(-SA)? [234]\.\d)", lic, re.I) or re.search(r"NC|ND", lic):
        sys.exit(f"{p['id']}: license {lic} is not allowed")
    if p["id"] not in ids or not (p["author"] and p["file_page"] and p["alt_en"] and p["alt_ja"]):
        sys.exit(f"{p['id']}: something is missing")
    im = Image.open(src / f"{p['id']}.jpg").convert("RGB")
    w, h = im.size
    cw, ch = (round(h * 4 / 3), h) if w / h > 4 / 3 else (w, round(w * 3 / 4))
    x, y = (min(max(0, round(f * s - c / 2)), s - c) for f, s, c in ((p["focus"][0], w, cw), (p["focus"][1], h, ch)))
    im = im.crop((x, y, x + cw, y + ch))
    for size, qa, qw in ((400, 52, 68), (800, 50, 66)):
        z = im.resize((size, size * 3 // 4), Image.LANCZOS)
        z.save(img / f"{p['id']}-{size}.avif", quality=qa, speed=2)
        z.save(img / f"{p['id']}-{size}.webp", quality=qw, method=6)
    c = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    out[p["id"]] = {"c": "#%02x%02x%02x" % c, "alt": p["alt_en"], "altJa": p["alt_ja"], "by": p["author"], "lic": lic, "url": p["license_url"] or p["file_page"], "page": p["file_page"]}
places["pictures"] = {i: out[i] for i in sorted(out)}
(ROOT / "app/data/places.json").write_text(json.dumps(places, ensure_ascii=False, indent=1) + "\n")
print(len(out), "pictures,", sum(f.stat().st_size for f in img.glob("*-400.avif")) // 1024, "KB for all the small ones; without one:", sorted(ids - set(out)))
