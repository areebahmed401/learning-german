"""Draw the Deutschweg logo as PNG app icons (iPhone home screen, Android, manifest).

Run: python scripts/make_icons.py   (needs Pillow). Writes icons/*.png and the Chrome
extension's toolbar/store icons in extension/icons/.
The logo matches the SVG in index.html: a gold road curving up to a red dot on black.
Icons are full-bleed squares (iOS and Android round the corners themselves) with the
logo inside the central safe zone, so the same files work as "maskable" icons.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
GOLD, RED, BLACK = (255, 206, 0), (221, 0, 0), (0, 0, 0)
SS = 4  # supersampling for smooth edges


def bezier(p0, p1, p2, p3, n=400):
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        yield (u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
               u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1])


def icon(size, scale=0.72):
    big = size * SS
    img = Image.new("RGB", (big, big), BLACK)
    d = ImageDraw.Draw(img)
    unit = big * scale / 32           # the SVG logo is drawn on a 32x32 grid
    off = (big - 32 * unit) / 2

    def pt(x, y):
        return off + x * unit, off + y * unit

    r = 3.5 / 2 * unit                # stroke-width 3.5 with round caps
    for x, y in bezier((9, 26), (9, 18), (23, 16), (23, 6)):
        cx, cy = pt(x, y)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=GOLD)
    cx, cy = pt(23, 6)
    rr = 3.2 * unit
    d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=RED)
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, size in [("apple-touch-icon.png", 180), ("icon-192.png", 192), ("icon-512.png", 512)]:
        icon(size).save(OUT / name, optimize=True)
        print("wrote", OUT / name)
    ext = OUT.parent / "extension" / "icons"
    ext.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 128):
        # toolbar icons are tiny: draw the logo larger so the road stays readable
        icon(size, scale=0.9 if size <= 32 else 0.8).save(ext / f"icon-{size}.png", optimize=True)
        print("wrote", ext / f"icon-{size}.png")
