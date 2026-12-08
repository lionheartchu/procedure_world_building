# docs/80's figures: the three approaches' four states (close), at visitor distance, and the ground patches' diagnosis.
from PIL import Image, ImageDraw, ImageFont
f = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
ink, soft, bg = '#2b2733', '#6f6880', '#f5f3f8'
ROWS = [('nacre', 'A · pearl settling'), ('lace', 'B · ice lace'), ('drape', 'C · drape into the ground')]
STATES = [('living', 'living'), ('1', 'consolidated  φ 1'), ('2', 'weathering  φ 2'), ('3', 'incorporated  φ 3')]
# 1. Four states, close camera (1 m away, 0.5 m up).
CROP, TW, TH, PADL, PADT, GAP = (585, 345, 1305, 795), 480, 300, 250, 70, 8
img = Image.new('RGB', (PADL + 4 * TW + 3 * GAP + 20, PADT + 3 * TH + 2 * GAP + 80), bg); d = ImageDraw.Draw(img)
for j, (_, lab) in enumerate(STATES): d.text((PADL + j * (TW + GAP), 26), lab, font=f(24, 1), fill=ink)
for i, (st, name) in enumerate(ROWS):
    y = PADT + i * (TH + GAP)
    d.text((16, y + TH // 2 - 30), name.split(' · ')[0], font=f(40, 1), fill=ink)
    d.text((16, y + TH // 2 + 18), name.split(' · ')[1], font=f(20), fill=soft)
    for j, (k, _) in enumerate(STATES):
        src = f'clip_{st}/living_close.jpg' if k == 'living' else f'clip_{st}/{st}_close_{k}.jpg'
        img.paste(Image.open(src).crop(CROP).resize((TW, TH), Image.LANCZOS), (PADL + j * (TW + GAP), y))
d.text((PADL, img.height - 62), 'ahab12, contour 12:4, one camera 1 m away at 0.5 m. Living: the world at 0:30:36. The other states: the world held 8 s after its end, the contour', font=f(17), fill=soft)
d.text((PADL, img.height - 38), 'drawn at phase φ by the visual study clock (not the simulation). Same camera and moment across each column.', font=f(17), fill=soft)
img.save('fig/c04v-approaches-states.jpg', quality=91)
# 2. Visitor distance (eye 1.15 m, 2.4 m beyond the contour): the frame at weathering, and the spot at 1.5x in four states.
FW, FH = 800, 450
CW, CH = 330, 209
BOX = (851, 683, 1071, 822)
img = Image.new('RGB', (FW + 2 * CW + 2 * 12 + 32, 60 + 3 * (FH + 40) + 60), bg); d = ImageDraw.Draw(img)
d.text((16, 16), 'At visitor distance: the whole frame at weathering (φ 2), and the contour’s spot at 1.5× in four states', font=f(24, 1), fill=ink)
for i, (st, name) in enumerate(ROWS):
    y = 60 + i * (FH + 40)
    d.text((16, y), name, font=f(22, 1), fill=ink)
    img.paste(Image.open(f'clip_{st}/{st}_visit_2.jpg').resize((FW, FH), Image.LANCZOS), (16, y + 30))
    for j, (k, lab) in enumerate(STATES):
        src = f'clip_{st}/living_visit.jpg' if k == 'living' else f'clip_{st}/{st}_visit_{k}.jpg'
        x = 16 + FW + 12 + (j % 2) * (CW + 12); yy = y + 30 + (j // 2) * (CH + 32)
        img.paste(Image.open(src).crop(BOX).resize((CW, CH), Image.LANCZOS), (x, yy))
        d.text((x, yy + CH + 4), lab, font=f(16), fill=soft)
d.text((16, img.height - 40), 'ahab12, contour 12:4, the camera at eye height 1.15 m, 2.4 m beyond the contour, looking back toward colony 12. States as in the close comparison.', font=f(17), fill=soft)
img.save('fig/c04v-approaches-visitor.jpg', quality=90)
# 3. The ground's flat patches: what draws them (world 2 h, the study off).
P = [('diag12b/deposit_full.jpg', 'ahab12, world 2 h, as drawn'), ('diag12/deposit_hidden.jpg', 'without the residue skin (A02 patch-ground)'),
     ('diag12b/accreted_hidden.jpg', 'without the Accreted Habitat (its formations and ground skins)'), ('diag9/deposit_full.jpg', 'ahab9 (the release), world 2 h, same camera')]
PW, PH = 800, 450
img = Image.new('RGB', (2 * PW + 3 * 16, 2 * (PH + 40) + 70), bg); d = ImageDraw.Draw(img)
for k, (src, lab) in enumerate(P):
    x = 16 + (k % 2) * (PW + 16); y = 16 + (k // 2) * (PH + 40)
    d.text((x, y), lab, font=f(20, 1), fill=ink)
    img.paste(Image.open(src).resize((PW, PH), Image.LANCZOS), (x, y + 30))
d.text((16, img.height - 44), 'The flat, hard-edged pale patches go with the Accreted Habitat (bottom left), not with the residue skin (top right); ahab9 has them too.', font=f(17), fill=soft)
img.save('fig/c04v-ground-patches.jpg', quality=90)
print('ok')
