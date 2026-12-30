"""Packs the rendered PNG files into small WebP files for the game.
Usage: python art/pack.py <folder with PNG files> <folder in www/images> [quality]"""
import sys, pathlib
from PIL import Image
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
quality = int(sys.argv[3]) if len(sys.argv) > 3 else 86
dst.mkdir(parents=True, exist_ok=True)
total = 0
for f in sorted(src.glob("*.png")):
    out = dst / (f.stem + ".webp")
    Image.open(f).save(out, quality=quality, alpha_quality=90, method=6)
    total += out.stat().st_size
print(round(total / 1024), "KB")
