# docs/81's figures: each direction's sequence, and its visitor-distance view.
import json
from PIL import Image, ImageDraw, ImageFont
f = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
ink, soft, bg = '#2b2733', '#6f6880', '#f5f3f8'
ROWS = [('farewell', 'Expressive farewell'), ('mineral', 'Restrained mineral')]
STEPS = [(None, 'living'), (48, 'last breath'), (156, 'surrender'), (280, 'dissolution'), (332, 'fine structure'), (399, 'resting trace'), (467, 'quiet')]
TW, TH, GAP, PADT = 400, 252, 6, 84
img = Image.new('RGB', (len(STEPS) * TW + (len(STEPS) - 1) * GAP + 40, PADT + 2 * (TH + 70) + 30), bg); d = ImageDraw.Draw(img)
d.text((20, 18), 'C04 · the end of a resident’s life: two directions (colony 12, resident 2)', font=f(28, 1), fill=ink)
d.text((20, 54), 'Living: the world’s own time. From its end: the world held, the farewell drawn by a visual study clock, not the simulation.', font=f(18), fill=soft)
for r, (st, name) in enumerate(ROWS):
    e = json.load(open(f'clip_{st}/frames.json'))['endedAt']
    y = PADT + r * (TH + 70)
    d.text((20, y), name, font=f(22, 1), fill=ink)
    for i, (off, lab) in enumerate(STEPS):
        k = 10 if off is None else e + off
        x = 20 + i * (TW + GAP)
        img.paste(Image.open(f'clip_{st}/f_{k:05d}.jpg').crop((420, 180, 1500, 860)).resize((TW, TH), Image.LANCZOS), (x, y + 32))
        lab = lab if st == 'farewell' else ['living', 'last breath', 'surrender', 'receding', 'settling', 'resting trace', 'quiet'][i]
        d.text((x, y + 32 + TH + 6), lab, font=f(18), fill=soft)
img.save('fig/c04f-farewell-sequences.jpg', quality=91)
# Visitor distance: the whole frame at each direction's telling moment; the spot through its phases below.
VW, VH = 920, 518
BOX = (710, 330, 1350, 690)
CW = (VW - 4 * 8) // 5
CH = int(CW * (BOX[3] - BOX[1]) / (BOX[2] - BOX[0]))
img = Image.new('RGB', (2 * VW + 3 * 20, 70 + VH + 20 + CH + 60), bg); d = ImageDraw.Draw(img)
d.text((20, 18), 'At visitor distance: eye 1.15 m over the ground, 3 m away (the farewell by the visual study clock)', font=f(24, 1), fill=ink)
for c, (st, name, key, lab) in enumerate([('farewell', 'Expressive farewell', '0p5', 'its last breath'), ('mineral', 'Restrained mineral', '1p5', 'consolidated')]):
    x = 20 + c * (VW + 20)
    d.text((x, 50), f'{name} · {lab}', font=f(20, 1), fill=ink)
    img.paste(Image.open(f'clip_{st}/visitB_{key}.jpg').resize((VW, VH), Image.LANCZOS), (x, 76))
    for j, k in enumerate(['living', '0p5', '1p5', '2p5', '3p5']):
        t = Image.open(f'clip_{st}/visitB_{k}.jpg').crop(BOX).resize((CW, CH), Image.LANCZOS)
        img.paste(t, (x + j * (CW + 8), 76 + VH + 14))
        d.text((x + j * (CW + 8), 76 + VH + 14 + CH + 4), ['living', 'last breath', 'surrender', 'dissolution', 'resting trace'][j], font=f(15), fill=soft)
img.save('fig/c04f-farewell-visitor.jpg', quality=90)
print('ok')
