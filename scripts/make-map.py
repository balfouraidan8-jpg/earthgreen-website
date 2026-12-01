"""
Regenerates src/assets/map/service-area-map.jpg — the background of the
service-area map on the Contact page — from OpenStreetMap tiles, restyled in
Earth Green colours.

Only needed if your service area changes. Usage (needs Python 3 + Pillow + numpy):
    python3 scripts/make-map.py
If you change the bounds below, update BOUNDS in src/components/AreaMap.astro
to match. Map data © OpenStreetMap contributors (ODbL); keep the credit visible.
Please be polite to OpenStreetMap's servers: run this rarely, not in automated builds.
"""
import math, os, subprocess, tempfile
from PIL import Image
import numpy as np

ZOOM = 14
NORTH, SOUTH, WEST, EAST = -31.912, -32.090, 115.818, 115.948
OUT = 'src/assets/map/service-area-map.jpg'

def world(lat, lng):
    n = 2 ** ZOOM
    x = (lng + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y

x0, y0 = world(NORTH, WEST)
x1, y1 = world(SOUTH, EAST)
tx = range(int(x0), int(x1) + 1)
ty = range(int(y0), int(y1) + 1)
tmp = tempfile.mkdtemp()
big = Image.new('RGB', (len(tx) * 256, len(ty) * 256))
for i, x in enumerate(tx):
    for j, y in enumerate(ty):
        f = os.path.join(tmp, f'{x}_{y}.png')
        subprocess.run(['curl', '-sf', '-o', f, '-A', 'EarthGreenWebsiteBuild/1.0 (one-off static map render)',
                        f'https://tile.openstreetmap.org/{ZOOM}/{x}/{y}.png'], check=True)
        big.paste(Image.open(f).convert('RGB'), (i * 256, j * 256))

crop = big.crop((int((x0 - tx[0]) * 256), int((y0 - ty[0]) * 256), int((x1 - tx[0]) * 256), int((y1 - ty[0]) * 256)))
a = np.asarray(crop).astype(float) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = 0.299 * r + 0.587 * g + 0.114 * b
water = (b > g - 0.02) & (b > r + 0.12) & (lum > 0.6)
green = (g > r + 0.05) & (g > b + 0.02) & ~water
cream = np.array([250, 246, 236]) / 255
ink = np.array([90, 62, 38]) / 255
t = (np.clip((1 - lum) * 1.35, 0, 1) ** 1.25 * 0.62)[..., None]
out = cream * (1 - t) + ink * t
out[water] = np.array([196, 224, 228]) / 255 * 0.85 + out[water] * 0.15
out[green] = np.array([214, 236, 170]) / 255 * 0.7 + out[green] * 0.3
os.makedirs(os.path.dirname(OUT), exist_ok=True)
Image.fromarray((out * 255).astype(np.uint8)).save(OUT, quality=86, optimize=True, progressive=True)
print('Saved', OUT, crop.size)
