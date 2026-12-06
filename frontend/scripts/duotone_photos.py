"""Print photos in the app's warm mono duotone and save them as WebP.

Usage: python3 -I frontend/scripts/duotone_photos.py SRC [SRC ...] OUT_DIR

Each photo is turned to greyscale, then mapped from ink #1c1a16 through a warm
grey to paper #f2ede2. This is the same treatment the photo mockups used as an
SVG filter, baked into the file so phones don't run a filter on every frame.
Run it on the original photo, never on one that already went through it.
"""
import sys
from pathlib import Path

from PIL import Image

# Ink, mid, paper per channel, as 0-1 table values (the SVG feFuncR/G/B tables).
TABLES = {
    'R': (0.110, 0.420, 0.949),
    'G': (0.102, 0.392, 0.929),
    'B': (0.086, 0.333, 0.886),
}
QUALITY = 72


def channel_lut(table):
    lo, mid, hi = table
    lut = []
    for v in range(256):
        t = v / 255
        out = lo + (mid - lo) * t * 2 if t <= 0.5 else mid + (hi - mid) * (t - 0.5) * 2
        lut.append(round(out * 255))
    return lut


def duotone(src, out_dir):
    grey = Image.open(src).convert('L')
    channels = [grey.point(channel_lut(TABLES[c])) for c in 'RGB']
    out = out_dir / (Path(src).stem + '.webp')
    Image.merge('RGB', channels).save(out, 'WEBP', quality=QUALITY, method=6)
    print(f'{out} {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    *sources, out_dir = sys.argv[1:]
    for src in sources:
        duotone(src, Path(out_dir))
