# The labelled version of the C04 recording: each frame's own simulated state (frames.json, written as it was
# captured), drawn top left; the clean frames are left as they are.
import json, os
from PIL import Image, ImageDraw, ImageFont
SRC, OUT = 'rec1', 'rec1_lab'
os.makedirs(OUT, exist_ok=True)
meta = json.load(open(f'{SRC}/frames.json'))
END, KEEPS = 1838.7, 0.15
font = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
F1, F2, F3 = font(30), font(42, 1), font(30)
def hms(t):
    t = int(round(t)); return f'{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}'
for m in meta:
    im = Image.open(f"{SRC}/f_{m['f']:05d}.jpg").convert('RGBA')
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    after = m['t'] - END
    if m['stage'] == 'ended':
        c0, c, sb = m['contour0'], m['contour'], m['stable']
        s0 = KEEPS * c0
        l = max(0, min(1, (c - sb) / (c0 - s0))); s = max(0, min(1, sb / s0))
        state = 'consolidated' if l > 0.05 else 'weathering'
        q = f'{state}  ·  labile {round(100 * l)} %  ·  remnant {round(100 * s)} %'
        when = f'world {hms(m["t"])}   ·   +{hms(after)} after its end'
    else:
        q = 'living'
        when = f'world {hms(m["t"])}   ·   −{hms(-after)} before its end'
    lines = [(F1, 'ahab12 · C04 weathering study · colony 12, contour 4'), (F2, f"simulation ×{int(m['speed'])}"), (F3, when), (F3, q)]
    y, x = 44, 52
    boxes = []
    for f, t in lines:
        b = d.textbbox((x, y), t, font=f); boxes.append(b); y = b[3] + 14
    d.rounded_rectangle((x - 22, 26, max(b[2] for b in boxes) + 22, y + 6), 14, fill=(30, 24, 48, 92))
    y = 44
    for (f, t), b in zip(lines, boxes):
        d.text((x, y), t, font=f, fill=(246, 242, 252, 255)); y = b[3] + 14
    Image.alpha_composite(im, lay).convert('RGB').save(f"{OUT}/f_{m['f']:05d}.jpg", quality=93)
print(len(meta), 'labelled')
