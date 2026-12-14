#!/usr/bin/env python3
"""Shrink a GLB by downscaling and recompressing its embedded textures.

Why this exists: the product GLBs are photogrammetry-style meshes whose weight
is almost entirely texture, not geometry — Draco alone only got 6.7MB -> 5.9MB.
`gltf-transform optimize --texture-size` would do this, but its image pipeline
(sharp/libvips) is broken in this environment, so we do the same job with PIL.

Method: parse the GLB container, re-encode every image bufferView, then rebuild
the binary chunk from scratch so every bufferView offset stays correct. Rebuild
rather than patch-in-place because image sizes change, which shifts everything
after them.

Usage: python scripts/optimize-glb.py <in.glb> <out.glb> [max_px] [quality]
"""
import json
import struct
import sys
from io import BytesIO

from PIL import Image

GLB_MAGIC = 0x46546C67
JSON_CHUNK = 0x4E4F534A
BIN_CHUNK = 0x004E4942


def read_glb(path):
    data = open(path, "rb").read()
    magic, version, _length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC:
        raise ValueError(f"{path} is not a GLB")
    off = 12
    js, binary = None, b""
    while off < len(data):
        clen, ctype = struct.unpack_from("<II", data, off)
        chunk = data[off + 8 : off + 8 + clen]
        if ctype == JSON_CHUNK:
            js = json.loads(chunk.decode("utf-8"))
        elif ctype == BIN_CHUNK:
            binary = chunk
        off += 8 + clen + ((4 - clen % 4) % 4)
    return js, binary


def write_glb(path, gltf, binary):
    js = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    binary += b"\0" * ((4 - len(binary) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", GLB_MAGIC, 2, total))
        f.write(struct.pack("<II", len(js), JSON_CHUNK))
        f.write(js)
        f.write(struct.pack("<II", len(binary), BIN_CHUNK))
        f.write(binary)


def recompress(raw, max_px, quality):
    """Downscale to max_px on the long edge and re-encode. Keeps PNG only when
    the image actually carries alpha, since JPEG is far smaller otherwise."""
    im = Image.open(BytesIO(raw))
    if max(im.size) > max_px:
        im.thumbnail((max_px, max_px), Image.LANCZOS)
    buf = BytesIO()
    if im.mode in ("RGBA", "LA", "P") and "A" in im.getbands():
        im.convert("RGBA").save(buf, "PNG", optimize=True)
        return buf.getvalue(), "image/png"
    im.convert("RGB").save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    return buf.getvalue(), "image/jpeg"


def main():
    src, dst = sys.argv[1], sys.argv[2]
    max_px = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
    quality = int(sys.argv[4]) if len(sys.argv) > 4 else 82

    gltf, binary = read_glb(src)
    views = gltf.get("bufferViews", [])

    # new bytes for image-backed bufferViews
    replaced = {}
    for img in gltf.get("images", []):
        bv = img.get("bufferView")
        if bv is None:
            continue
        v = views[bv]
        start = v.get("byteOffset", 0)
        raw = binary[start : start + v["byteLength"]]
        try:
            new, mime = recompress(raw, max_px, quality)
        except Exception as e:  # unreadable texture: leave it untouched
            print(f"  ! skipped an image: {e}")
            continue
        if len(new) < len(raw):
            replaced[bv] = new
            img["mimeType"] = mime

    # rebuild the binary chunk so every offset stays valid
    out = bytearray()
    for i, v in enumerate(views):
        if i in replaced:
            payload = replaced[i]
        else:
            start = v.get("byteOffset", 0)
            payload = binary[start : start + v["byteLength"]]
        pad = (4 - len(out) % 4) % 4
        out.extend(b"\0" * pad)
        v["byteOffset"] = len(out)
        v["byteLength"] = len(payload)
        out.extend(payload)

    if gltf.get("buffers"):
        gltf["buffers"][0]["byteLength"] = len(out)
        gltf["buffers"][0].pop("uri", None)

    write_glb(dst, gltf, bytes(out))
    import os

    a, b = os.path.getsize(src), os.path.getsize(dst)
    print(f"  {os.path.basename(src):32s} {a/1048576:5.2f} MB -> {b/1048576:5.2f} MB  ({100*b/a:.0f}%)")


if __name__ == "__main__":
    main()
