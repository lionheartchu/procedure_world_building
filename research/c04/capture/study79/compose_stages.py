# The same-camera comparison (docs/79): contour 12:4 at six moments, as ahab12 draws it now (top) and with the study's
# look (bottom); one camera, one simulation (seed 0, every colony stepped together), the drawing's clock held.
import json
from PIL import Image, ImageDraw, ImageFont
SRC = 'stages4'
COLS = [(-60, 'alive', '1 min before its end'), (35, 'consolidated', '35 s after'), (900, 'weathering begins', '15 min after'),
        (5400, 'weathering', '1.5 h after'), (14400, 'weathering', '4 h after'), (57600, 'nearly returned', '16 h after')]
CROP = (380, 240, 860, 540)  # 480 × 300 of the 1280 × 720 frame at full size, round the contour
TW, TH = 480, 300
PADL, PADT, GAP, FOOT = 150, 96, 8, 70
W = PADL + len(COLS) * TW + (len(COLS) - 1) * GAP + 24
H = PADT + 2 * TH + GAP + FOOT
img = Image.new('RGB', (W, H), '#f5f3f8')
d = ImageDraw.Draw(img)
f = lambda s, w='Regular': ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index={'Regular': 0, 'Bold': 1, 'Light': 7}[w])
ink, soft = '#2b2733', '#6f6880'
for i, (st, name, when) in enumerate(COLS):
    x = PADL + i * (TW + GAP)
    j = json.load(open(f'{SRC}/stage_{st}.json'))
    if j['stage'] == 'ended':
        c0, c, sb = j['contour0'], j['contour'], j['stable']
        s0 = 0.15 * c0
        l = max(0.0, min(1.0, (c - sb) / (c0 - s0)))
        s = max(0.0, min(1.0, sb / s0))
        q = f'labile {round(100 * l)}%  ·  remnant {round(100 * s)}%'
    else:
        q = 'living (dormant)'
    d.text((x, 18), name, font=f(24, 'Bold'), fill=ink)
    d.text((x, 48), when, font=f(20), fill=ink)
    d.text((x, 72), q, font=f(17), fill=soft)
    for r, look in enumerate(['now', 'study']):
        t = Image.open(f'{SRC}/stage_{st}_close_{look}.jpg').crop(CROP).resize((TW, TH), Image.LANCZOS)
        img.paste(t, (x, PADT + r * (TH + GAP)))
d.text((18, PADT + TH // 2 - 26), 'as drawn', font=f(21, 'Bold'), fill=ink)
d.text((18, PADT + TH // 2 + 2), 'now', font=f(21, 'Bold'), fill=ink)
d.text((18, PADT + TH // 2 + 32), 'floor 0.2', font=f(16), fill=soft)
d.text((18, PADT + TH + GAP + TH // 2 - 26), 'C04 study', font=f(21, 'Bold'), fill=ink)
d.text((18, PADT + TH + GAP + TH // 2 + 4), 'drawn by', font=f(16), fill=soft)
d.text((18, PADT + TH + GAP + TH // 2 + 24), 'what it holds', font=f(16), fill=soft)
d.text((PADL, H - FOOT + 16), 'ahab12 (W2, remnant 19 200 s), seed 0, colony 12, contour 4 (ended at world 30 min 39 s). One camera 0.5 m over the ground, about 1 m away; the same simulated moment in each column; the',
       font=f(16), fill=soft)
d.text((PADL, H - FOOT + 38), "drawing's clock held. Labile: its matter that returns within minutes; remnant: the part kept (15% of its contour) that weathers over hours.", font=f(16), fill=soft)
img.save('fig/c04-weathering-stages.jpg', quality=92)
print(img.size)
