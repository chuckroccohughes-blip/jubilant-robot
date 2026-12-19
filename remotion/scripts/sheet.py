# usage: python scripts/sheet.py out.jpg a.jpg b.jpg ...   (contact sheet, 3 per row, labels)
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f) for f in files]
w, h = ims[0].size
cols = min(3, len(ims)); rows = (len(ims) + cols - 1) // cols
s = Image.new("RGB", (w * cols, h * rows), "#000")
d = ImageDraw.Draw(s)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * w, (i // cols) * h
    s.paste(im, (x, y)); d.rectangle([x, y, x + 150, y + 26], fill="#000"); d.text((x + 6, y + 6), f.split("/")[-1], fill="#ff0")
s.save(out, quality=85)
