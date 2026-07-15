"""
Removes baked-in backgrounds from product images so every product reads as a
consistent cutout on the catalog's light tile. Uses rembg (u2net) plus an
alpha threshold that eliminates the soft halo rembg leaves on black-on-black
shots. Only OPAQUE images are processed; images that are already transparent
cutouts are left untouched. Originals are never modified — cutouts are written
to public/assets/products/clean/<slug>.png and preferred by gen-products.mjs.

Run:  python scripts/clean-images.py
"""
import glob
import os

from PIL import Image, ImageFilter
from rembg import new_session, remove

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
PROD = os.path.join(APP, "public", "assets", "products")
GEN = os.path.join(PROD, "generated")
CLEAN = os.path.join(PROD, "clean")
os.makedirs(CLEAN, exist_ok=True)

session = new_session("u2net")


def is_opaque(im):
    im = im.convert("RGBA")
    w, h = im.size
    pts = [
        (1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2),
        (w // 2, 1), (w // 2, h - 2), (1, h // 2), (w - 2, h // 2),
    ]
    return sum(im.getpixel(p)[3] for p in pts) / len(pts) >= 40


def threshold_alpha(img, t=160):
    r, g, b, a = img.split()
    a = a.point(lambda x: 255 if x >= t else 0).filter(ImageFilter.GaussianBlur(0.6))
    return Image.merge("RGBA", (r, g, b, a))


def collect(directory):
    files = []
    for ext in ("*.png", "*.jpg", "*.jpeg", "*.webp"):
        files += glob.glob(os.path.join(directory, ext))
    return files


def main():
    inputs = collect(PROD) + collect(GEN)
    cleaned = skipped = 0
    for path in sorted(inputs):
        slug = os.path.splitext(os.path.basename(path))[0]
        im = Image.open(path).convert("RGBA")
        if not is_opaque(im):
            skipped += 1
            continue
        out = remove(im, session=session, post_process_mask=True)
        out = threshold_alpha(out, 160)
        # trim transparent border (+ small even margin) so the product fills its
        # canvas and object-contain centers it in the catalog tile
        bbox = out.getbbox()
        if bbox:
            l, t, r, b = bbox
            m = max(2, int(max(r - l, b - t) * 0.02))
            W, H = out.size
            out = out.crop((max(0, l - m), max(0, t - m), min(W, r + m), min(H, b + m)))
        # downscale + optimize: cards render at ~160px, so full-res is wasteful
        if max(out.size) > 900:
            out.thumbnail((900, 900), Image.LANCZOS)
        out.save(os.path.join(CLEAN, slug + ".png"), optimize=True)
        cleaned += 1
        print(f"  cleaned {slug}")
    print(f"Done. {cleaned} cleaned, {skipped} already-transparent skipped.")


if __name__ == "__main__":
    main()
