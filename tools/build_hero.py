"""Pictures behind the elevator doors on the welcome -> app/img/hero/.   python3 tools/build_hero.py <folder with src/<id>.jpg>
All four are under the Pexels License (data/photos.json); a new one has to be cleared there first."""
import json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
out = ROOT / "app/img/hero"
out.mkdir(exist_ok=True)
lic = {p["id"]: p["license"] for p in json.loads((ROOT / "data/photos.json").read_text())}
# where the middle of the crop is, for the wide and for the phone picture
FOCUS = {"tokyo-city-view": ((.56, .6), (.56, .5)), "hamarikyu-gardens": ((.5, .6), (.5, .66)), "zojoji": ((.5, .5), (.5, .5)), "shinobazu-pond-ueno-park": ((.5, .6), (.5, .66))}
for name, focus in FOCUS.items():
    assert lic[name] == "Pexels License", name
    im = Image.open(Path(sys.argv[1]) / f"{name}.jpg").convert("RGB")
    w, h = im.size
    for (fx, fy), (kind, W, H, q) in zip(focus, (("wide", 1200, 1240, 50), ("phone", 860, 760, 46))):
        k = min(w / W, h / H)
        cw, ch = round(W * k), round(H * k)
        x, y = min(max(0, round(fx * w - cw / 2)), w - cw), min(max(0, round(fy * h - ch / 2)), h - ch)
        z = im.crop((x, y, x + cw, y + ch)).resize((W, H), Image.LANCZOS)
        z.save(out / f"{name}-{kind}.avif", quality=q, speed=2)
        z.save(out / f"{name}-{kind}.webp", quality=q + 16, method=6)
for f in sorted(out.glob("*.avif")):
    print(f.name, f.stat().st_size // 1024, "KB")
