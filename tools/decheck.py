"""Remove a checkerboard that was painted into a JPEG (fake transparency) and export WebP with alpha.

Method: flood-fill from the image border over pixels that look like checkerboard (low saturation,
grey). Coloured objects and coloured glows stop the fill. The alpha edge is then softened by 1 px.
Usage: python3 -I decheck.py <in.jpeg> <out.webp> [size]
"""
import sys
from collections import deque

from PIL import Image, ImageFilter


def is_checker(px):
    r, g, b = px
    mx, mn = max(r, g, b), min(r, g, b)
    return (mx - mn) <= 22  # grey-ish (checker squares are neutral greys/whites)


def decheck(src, dst, size=512):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    p = im.load()
    bg = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if bg[i] or not is_checker(p[x, y]):
            continue
        bg[i] = 1
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    alpha = Image.frombytes("L", (w, h), bytes(0 if v else 255 for v in bg))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    bbox = alpha.point(lambda v: 255 if v > 24 else 0).getbbox() or (0, 0, w, h)
    out = out.crop(bbox)
    out.thumbnail((size, size), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(out, ((size - out.width) // 2, (size - out.height) // 2), out)
    canvas.save(dst, "WEBP", quality=82, method=6)
    removed = sum(bg) / (w * h)
    return removed


if __name__ == "__main__":
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 512
    print(f"{decheck(sys.argv[1], sys.argv[2], size):.2f}")
