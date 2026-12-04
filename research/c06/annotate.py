"""Study 92 (docs/92): technical copies of the episode stills, each living resident labelled with this study's category and
its fill, from seed 0's headless record at the same second; and a check that the page and the record agree.

    python3 annotate.py <capture folder with c92_shots.json and c92_*.jpg> <output folder>
"""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import analyse

COL = {'newborn': (124, 201, 184), 'surplus': (232, 184, 122), 'standing': (124, 143, 214), 'weakening': (185, 143, 208),
       'resting': (150, 162, 214), 'starving': (230, 120, 104)}


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    shots = json.load(open(os.path.join(src, 'c92_shots.json')))
    r = analyse.process(os.path.join(analyse.HERE, 'runs', 's92_ahab12_s0.json.gz'))
    s = r['samples']
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 21)
    small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 17)
    check = {}
    for name, sh in shots.items():
        t = round(sh['now'] / 10) * 10
        snap = s[np.isclose(s['t'], t, atol=0.11)]
        rec = {(int(x.colony), int(x.id)): (x.cat, float(x.fill), x.stage) for x in snap.itertuples(index=False)}
        diffs = []
        for g in sh['group']:
            if g['ended']:
                continue
            k = (g['c'], g['id'])
            if k in rec:
                diffs.append(abs(rec[k][1] - g['fill']))
        check[name] = {'t': t, 'compared': len(diffs), 'maxFillDiff': round(max(diffs), 4) if diffs else None}
        for vn, v in sh['views'].items():
            p = os.path.join(src, f'c92_{name}_{vn}.jpg')
            if not os.path.exists(p):
                continue
            im = Image.open(p).convert('RGB')
            d = ImageDraw.Draw(im, 'RGBA')
            placed = []
            for res in sorted(v['residents'], key=lambda q: -q['foot'][2]):
                if res['stage'] == 'ended':
                    continue
                cat, fill, _ = rec.get((res['c'], res['id']), ('?', res['fill'], None))
                colr = COL.get(cat, (220, 220, 220))
                fx, fy = res['foot'][0], res['foot'][1]
                tx, ty = (res['top'][0], res['top'][1]) if res['top'] else (fx, fy - 60)
                d.ellipse((fx - 6, fy - 6, fx + 6, fy + 6), outline=colr + (255,), width=3)
                d.line((fx, fy, tx, ty - 12), fill=colr + (150,), width=2)
                label = f"{cat} {fill:.2f}"
                sub = f"#{res['c']}:{res['id']} {res['stage']}"
                w = max(d.textlength(label, font=font), d.textlength(sub, font=small))
                lx, ly = tx - w / 2, ty - 62
                for (px, py) in placed:
                    if abs(px - lx) < w and abs(py - ly) < 46:
                        ly = py - 50
                placed.append((lx, ly))
                d.rounded_rectangle((lx - 8, ly - 4, lx + w + 8, ly + 46), 7, fill=(20, 18, 40, 150))
                d.text((lx, ly), label, font=font, fill=colr + (255,))
                d.text((lx, ly + 24), sub, font=small, fill=(230, 228, 240, 230))
            hdr = f"seed 0 · world {int(sh['now'] // 3600)}:{int(sh['now'] % 3600 // 60):02d}:{int(sh['now'] % 60):02d} · colony {sh['colony']} · {name} · labels: this study's categories (docs/92), fill = body/need"
            d.rectangle((0, 0, im.width, 34), fill=(20, 18, 40, 170))
            d.text((14, 7), hdr, font=small, fill=(240, 238, 248, 255))
            im.save(os.path.join(out, f'c92_{name}_{vn}_annotated.jpg'), quality=92)
    print(json.dumps(check, indent=1))


if __name__ == '__main__':
    main()
