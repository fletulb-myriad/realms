#!/usr/bin/env python3
"""Wandelt die Shape-PNGs (eine transparente Datei pro Land, volle Leinwand) in SVG-Pfade um.

Aufruf:   python3 tools/shapes_to_js.py ORDNER_MIT_PNGS src/realm3-shapes.js
Voraussetzung: pip install pillow numpy scipy scikit-image
Dateiname = Kennung des Landes, z. B. [greater_adria].png -> "greater_adria".
"""
import sys, glob, os, re
import numpy as np
from PIL import Image
from skimage import measure
from scipy import ndimage as ndi

Image.MAX_IMAGE_PIXELS = None
TOL = 1.2        # Vereinfachung der Umrisse in Pixeln (größer = weniger Punkte)
MIN_AREA = 40    # kleinere Flecken werden ignoriert


def area(c):
    x, y = c[:, 1], c[:, 0]
    return 0.5 * abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))


def build(folder, out):
    shapes = {}
    for f in sorted(glob.glob(os.path.join(folder, "*.png"))):
        sid = re.sub(r"[\[\]]", "", os.path.splitext(os.path.basename(f))[0]).lower()
        a = np.array(Image.open(f).convert("RGBA"))
        ys, xs = np.where(a[..., 3] > 0)
        y0, y1, x0, x1 = max(ys.min() - 2, 0), ys.max() + 3, max(xs.min() - 2, 0), xs.max() + 3
        sub = a[y0:y1, x0:x1]
        alpha = np.pad(sub[..., 3].astype(np.float32), 1)
        mask = sub[..., 3] > 127
        px = sub[(sub[..., 3] == 255) & (sub[..., :3].max(2) > 40)][:, :3]
        vals, cnt = np.unique(px, axis=0, return_counts=True)
        fill = "#%02x%02x%02x" % tuple(vals[cnt.argmax()])
        parts = []
        for c in measure.find_contours(alpha, 127.5):
            if area(c) < MIN_AREA:
                continue
            c = measure.approximate_polygon(c, TOL) - 1
            parts.append("M" + " ".join(f"{p[1] + x0:.0f} {p[0] + y0:.0f}" for p in c) + "Z")
        yy, xx = np.where(mask)
        bbox = [int(xx.min() + x0), int(yy.min() + y0), int(xx.max() + x0), int(yy.max() + y0)]
        lab, _ = ndi.label(mask)  # größte zusammenhängende Fläche: Bildausschnitt beim Heranzoomen
        big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
        by, bx = np.where(lab == big)
        fbox = [int(bx.min() + x0), int(by.min() + y0), int(bx.max() + x0), int(by.max() + y0)]
        dist = ndi.distance_transform_edt(mask)
        ly, lx = np.unravel_index(dist.argmax(), dist.shape)
        shapes[sid] = dict(d="".join(parts), fill=fill, lx=int(lx + x0), ly=int(ly + y0),
                           r=int(dist.max()), area=int(mask.sum()), bbox=bbox, fbox=fbox)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write("/* Automatisch erzeugt mit tools/shapes_to_js.py – nicht von Hand bearbeiten. */\n")
        fh.write("export const SHAPES = {\n")
        for sid, s in shapes.items():
            fh.write(f'  {sid}: {{fill:"{s["fill"]}", lx:{s["lx"]}, ly:{s["ly"]}, r:{s["r"]}, area:{s["area"]}, bbox:{s["bbox"]}, fbox:{s["fbox"]},\n    d:"{s["d"]}"}},\n')
        fh.write("};\n")
    for sid, s in shapes.items():
        print(f"{sid:18s} {s['fill']}  Punkte~{s['d'].count(' ')//2:6d}  Label ({s['lx']},{s['ly']}) r={s['r']}")


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2])
