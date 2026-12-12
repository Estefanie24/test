"""Remove a checkerboard painted into a JPEG (fake transparency); export WebP with real alpha.

v2: learns the two checker colours and the square size from the image border, predicts the checker
colour at every pixel, flood-fills from the border over pixels that match the prediction, then
un-mixes semi-transparent glow pixels near the background (alpha from distance to the checker).
Usage: python3 -I decheck2.py <in> <out.webp> [size]
"""
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter


def learn_checker(a):
    h, w, _ = a.shape
    border = np.concatenate([a[0:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, 0:8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    lum = border.mean(1)
    lo, hi = np.percentile(lum, 20), np.percentile(lum, 80)
    if hi - lo < 6:  # flat background, not a checker
        c = np.median(border, 0)
        return c, c, 10_000
    thr = (lo + hi) / 2
    c1 = np.median(border[lum < thr], 0)
    c2 = np.median(border[lum >= thr], 0)
    # square size: run lengths along the first rows
    row = (a[2].mean(1) >= thr).astype(int)
    runs, n = [], 1
    for i in range(1, len(row)):
        if row[i] == row[i - 1]:
            n += 1
        else:
            runs.append(n); n = 1
    runs = [r for r in runs[1:] if r > 3]
    size = int(np.median(runs)) if runs else 16
    # phase: which colour sits at (0,0)
    first_dark = a[0:size // 2, 0:size // 2].mean() < thr
    return (c1, c2, size) if first_dark else (c2, c1, size)


def decheck(src, dst, out_size=512):
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    h, w, _ = a.shape
    c0, c1, s = learn_checker(a)
    yy, xx = np.mgrid[0:h, 0:w]
    parity = ((yy // s) + (xx // s)) % 2
    expected = np.where(parity[..., None] == 0, c0, c1).astype(np.float32)
    dist = np.abs(a - expected).max(2)
    # near square edges JPEG blurs the two colours; accept either colour there
    dist_any = np.minimum(np.abs(a - c0).max(2), np.abs(a - c1).max(2))
    edge = ((yy % s) < 2) | ((yy % s) >= s - 2) | ((xx % s) < 2) | ((xx % s) >= s - 2)
    d = np.where(edge, dist_any, dist)
    match = d < 14

    bg = np.zeros((h, w), bool)
    q = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        if bg[y, x] or not match[y, x]:
            continue
        bg[y, x] = True
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))

    # soft alpha in a band around the background (glows over checker)
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25))) > 0
    soft = np.clip((d - 10) / 70, 0, 1)
    alpha = np.where(bg, 0.0, np.where(near, soft, 1.0))
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
    # un-mix: colour = (observed - (1-a)*checker) / a
    safe = np.maximum(alpha, 0.05)[..., None]
    rgb = np.clip((a - (1 - alpha[..., None]) * expected) / safe, 0, 255)
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    bbox = Image.fromarray((alpha * 255).astype(np.uint8)).point(lambda v: 255 if v > 30 else 0).getbbox() or (0, 0, w, h)
    out = out.crop(bbox)
    out.thumbnail((out_size, out_size), Image.LANCZOS)
    canvas = Image.new("RGBA", (out_size, out_size), (0, 0, 0, 0))
    canvas.paste(out, ((out_size - out.width) // 2, (out_size - out.height) // 2), out)
    canvas.save(dst, "WEBP", quality=82, method=6)
    return float(bg.mean()), int(s)


if __name__ == "__main__":
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 512
    r, s = decheck(sys.argv[1], sys.argv[2], size)
    print(f"bg={r:.2f} square={s}")
