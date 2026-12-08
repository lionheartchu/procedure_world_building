# The context view (docs/79): colony 12 from walking height (eye 1.15 m over the ground, 2.4 m beyond the contour,
# looking back toward the colony), 1.5 h after the contour's end, with the study's look; a thin ring marks it. Below,
# the same spot at twice the size: just after its end (study), and at 1.5 h as drawn now and with the study.
from PIL import Image, ImageDraw, ImageFont
W = 1600
f = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
ink, soft = '#2b2733', '#6f6880'
main = Image.open('ctx/ctx_5400_w1_study.jpg').resize((W, 900), Image.LANCZOS)
k = W / 1920
d0 = ImageDraw.Draw(main)
x0, y0, x1, y1 = 885 * k - 26, 705 * k - 22, 1037 * k + 26, 801 * k + 22
d0.ellipse((x0, y0, x1, y1), outline=(255, 250, 255), width=2)
BOX = (835, 650, 1095, 850)
crops = [('ctx/ctx_35_w1_study.jpg', '35 s after its end · study', 'consolidated'),
         ('ctx/ctx_5400_w1_now.jpg', '1.5 h after · as drawn now', 'floor 0.2'),
         ('ctx/ctx_5400_w1_study.jpg', '1.5 h after · study', 'weathering, remnant 76 %')]
CW, CH, GAP = 520, 400, 20
H = 70 + 900 + 70 + CH + 92
img = Image.new('RGB', (W, H), '#f5f3f8')
d = ImageDraw.Draw(img)
d.text((0, 14), 'Contour 12:4 in its colony, 1.5 h after its end (C04 study look)', font=f(28, 1), fill=ink)
img.paste(main, (0, 70))
for i, (src, a, b) in enumerate(crops):
    x = i * (CW + GAP)
    d.text((x, 70 + 900 + 16), a, font=f(22, 1), fill=ink)
    d.text((x, 70 + 900 + 44), b, font=f(18), fill=soft)
    img.paste(Image.open(src).crop(BOX).resize((CW, CH), Image.LANCZOS), (x, 70 + 900 + 70))
cap = ("ahab12, seed 0, every colony stepped together from an exact arrival. Eye 1.15 m over the ground, 2.4 m beyond the contour, looking "
       "back toward colony 12. The ring marks the contour; below, the same spot at twice the size.")
d.text((0, H - 70), cap[:150], font=f(17), fill=soft)
d.text((0, H - 46), cap[150:], font=f(17), fill=soft)
img.save('fig/c04-weathering-context.jpg', quality=90)
print(img.size)
