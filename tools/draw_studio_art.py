"""Draws the studio's pixel art into public/studio. Run: python tools/draw_studio_art.py"""
import random
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).parent.parent
OUT = ROOT / "public/studio"
OUT.mkdir(exist_ok=True)

def new(w, h):
    img = Image.new("RGBA", (w, h))
    return img, ImageDraw.Draw(img)

def outline(img, color="#08100b"):
    src, a = img.copy(), img.getchannel("A").load()
    for y in range(img.height):
        for x in range(img.width):
            if a[x, y]: continue
            if any(0 <= x+i < img.width and 0 <= y+j < img.height and src.getpixel((x+i, y+j))[3] for i, j in ((1,0),(-1,0),(0,1),(0,-1))):
                img.putpixel((x, y), tuple(int(color[k:k+2], 16) for k in (1, 3, 5)) + (255,))
    return img

# The workbench: an old computer on a tree stump. The screen (22x15 at 23,7) is drawn live.
img, d = new(72, 58)
rnd = random.Random(4)
bark, bark_l, bark_d, wood, wood_l, wood_d = "#5b4229", "#7a5a37", "#3b2a1b", "#b98f58", "#d9b67c", "#8f6a3e"
d.polygon([(10, 36), (61, 36), (62, 48), (69, 56), (54, 54), (46, 56), (34, 54), (22, 56), (14, 54), (2, 56), (9, 48)], fill=bark)
for x in range(11, 61, 3):
    y = 38 + rnd.randrange(4)
    while y < 53:
        n = rnd.randrange(3, 8)
        d.line([(x, y), (x, min(53, y + n))], fill=bark_d if rnd.random() < .6 else bark_l); y += n + rnd.randrange(2, 5)
d.ellipse([9, 28, 62, 40], fill=wood_d); d.ellipse([9, 27, 62, 38], fill=wood)
d.arc([16, 29, 55, 36], 0, 360, fill=wood_d); d.arc([10, 28, 61, 37], 200, 330, fill=wood_l)
d.rectangle([20, 4, 47, 26], fill="#aebb93"); d.line([(20, 4), (47, 4)], fill="#d5dfba"); d.line([(20, 4), (20, 26)], fill="#d5dfba")
d.rectangle([48, 6, 51, 24], fill="#6f7d5d"); d.rectangle([46, 5, 47, 26], fill="#8b9974")
d.rectangle([22, 6, 45, 22], fill="#4c5a43"); d.rectangle([23, 7, 44, 21], fill="#07140c")
d.rectangle([24, 24, 29, 24], fill="#6f7d5d"); d.point([(43, 24)], fill="#adf748")
d.rectangle([26, 27, 42, 28], fill="#6f7d5d"); d.rectangle([22, 29, 46, 30], fill="#8b9974")
d.polygon([(21, 32), (46, 32), (48, 35), (19, 35)], fill="#aebb93")
for y in (33, 34):
    for x in range(22 if y == 33 else 21, 46, 2): d.point([(x, y)], fill="#5e6c4e")
d.rectangle([53, 26, 57, 32], fill="#69f567"); d.line([(57, 26), (57, 32)], fill="#3fa344"); d.line([(53, 26), (57, 26)], fill="#16301d")
d.point([(58, 28), (59, 28), (59, 29), (59, 30), (58, 30)], fill="#3fa344")
for x, h in ((9, 47), (12, 45), (59, 46)):
    d.rectangle([x, h, x + 4, h + 1], fill="#d8603f"); d.point([(x + 1, h)], fill="#ffd9a8"); d.line([(x + 2, h + 2), (x + 2, h + 3)], fill="#e8dcc0")
for x in range(10, 24): 
    if rnd.random() < .7: d.line([(x, 38), (x, 38 + rnd.randrange(3))], fill="#3fa344")
outline(img).save(OUT / "workbench.png")

# The mailbox, closed and with a letter coming out
def mailbox(open_):
    img, d = new(44, 58)
    d.rectangle([18, 28, 23, 56], fill="#7a5a37"); d.line([(18, 28), (18, 56)], fill="#a37c4c"); d.rectangle([22, 28, 23, 56], fill="#4d3723")
    d.rectangle([9, 14, 36, 29], fill="#3fa344"); d.rectangle([11, 11, 34, 14], fill="#3fa344"); d.rectangle([10, 12, 35, 14], fill="#3fa344")
    d.line([(12, 11), (33, 11)], fill="#adf748"); d.line([(11, 12), (34, 12)], fill="#69f567"); d.rectangle([18, 28, 36, 29], fill="#23602f")
    d.rectangle([7, 14, 17, 29], fill="#235c2e"); d.rectangle([9, 12, 15, 14], fill="#235c2e")
    d.rectangle([8, 15, 16, 28], fill="#0a150d" if open_ else "#2f7c3a")
    for x, y in ((25, 18), (26, 17), (27, 17), (28, 17), (29, 17), (26, 18), (26, 19), (26, 20), (27, 20), (28, 20), (25, 21), (25, 22), (25, 23), (25, 24)): d.point([(x, y)], fill="#e6ffd0")
    if open_:
        d.rectangle([5, 29, 17, 31], fill="#2f7c3a")
        d.rectangle([1, 17, 14, 25], fill="#f4ecd2"); d.line([(1, 17), (7, 22), (14, 17)], fill="#b8a983"); d.point([(7, 21), (8, 21), (7, 22), (8, 22)], fill="#d8603f")
        d.rectangle([33, 3, 34, 18], fill="#ffd9a8"); d.rectangle([35, 3, 40, 7], fill="#ff7d4e")
    else:
        d.point([(12, 21), (12, 22)], fill="#adf748")
        d.rectangle([32, 17, 42, 18], fill="#ffd9a8"); d.rectangle([38, 19, 42, 23], fill="#ff7d4e")
    for x in range(12, 31):
        h = (x * 7) % 5
        if x % 2: d.line([(x, 56 - h), (x, 56)], fill="#3fa344")
    return outline(img)
mailbox(False).save(OUT / "mailbox.png"); mailbox(True).save(OUT / "mailbox_open.png")

# 9-slice frame for the menu bar, margin 8
img, d = new(24, 24)
cut = lambda n, c: d.polygon([(n+3, n), (20-n, n), (23-n, n+3), (23-n, 20-n), (20-n, 23-n), (n+3, 23-n), (n, 20-n), (n, n+3)], fill=c)
cut(0, "#08100b"); cut(1, "#3fa344"); cut(2, "#12201700"[:7]); d.line([(5, 1), (18, 1)], fill="#69f567")
for x, y in ((4, 4), (19, 4), (4, 19), (19, 19)): d.point([(x, y)], fill="#adf748")
img.save(OUT / "frame.png")

# Leaf that marks a menu item, and the logo in pixels
img, d = new(9, 9)
for y, (a, b) in enumerate(((6, 8), (4, 8), (3, 8), (2, 7), (1, 7), (1, 6), (1, 5), (0, 2), (0, 0))): d.line([(a, y), (b, y)], fill="#69f567")
for p in ((6, 2), (5, 3), (4, 4), (3, 5), (2, 6), (1, 7)): d.point([p], fill="#235c2e")
img.save(OUT / "leaf.png")
logo = Image.open(ROOT / "public/logo.png").convert("RGBA").getchannel("A").resize((20, 28), Image.Resampling.BOX).point(lambda a: 255 if a > 105 else 0)
img = Image.new("RGBA", (20, 28), "#adf748"); img.putalpha(logo); img.save(OUT / "logo_pixel.png")

# Square icons for phones and search results
for size, scale, name in ((180, 5, "touch_icon"), (512, 14, "icon_512")):
    big = img.resize((img.width * scale, img.height * scale), Image.Resampling.NEAREST)
    icon = Image.new("RGB", (size, size), "#0d1510")
    icon.paste(big, ((size - big.width) // 2, (size - big.height) // 2), big)
    icon.save(OUT / f"{name}.png")
