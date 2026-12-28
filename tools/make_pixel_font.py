"""Turns the game's bitmap font (AngelCode .fnt + PNG) into a web font.

python tools/make_pixel_font.py <pixel_5x7.fnt> <out.woff>
"""
import re, sys
from pathlib import Path
from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PX = 100  # font units per pixel; 10 px per em, so use sizes that are multiples of 10px
src, out = Path(sys.argv[1]), sys.argv[2]
text = src.read_text()
img = Image.open(src.with_name(re.search(r'file="([^"]+)"', text)[1])).convert("RGBA")

names, cmap, glyphs, metrics = [".notdef"], {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (400, 0)}
for line in re.findall(r"^char id.*$", text, re.M):
    c = {k: int(v) for k, v in re.findall(r"(\w+)=(-?\d+)", line)}
    name, pen = f"u{c['id']:04X}", TTGlyphPen(None)
    left = None
    for y in range(c["height"]):
        for x in range(c["width"]):
            if img.getpixel((c["x"] + x, c["y"] + y))[3] < 128:
                continue
            x0, y0 = (x + c["xoffset"]) * PX, (7 - y) * PX
            left = x0 if left is None else min(left, x0)
            pen.moveTo((x0, y0)); pen.lineTo((x0 + PX, y0)); pen.lineTo((x0 + PX, y0 - PX)); pen.lineTo((x0, y0 - PX)); pen.closePath()
    names.append(name); glyphs[name] = pen.glyph(); metrics[name] = (c["xadvance"] * PX, left or 0)
    cmap[c["id"]] = name
    if 65 <= c["id"] <= 90:  # the font has capitals only
        cmap[c["id"] + 32] = name

fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=800, descent=-200)
fb.setupNameTable({"familyName": "Swarm Pixel", "styleName": "Regular"})
fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200, sCapHeight=700); fb.setupPost()
fb.font.flavor = "woff"
fb.save(out)
