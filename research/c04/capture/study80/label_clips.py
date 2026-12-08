# Labels for the three C04 approach previews (docs/80): each frame's own part, world time and phase.
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont
font = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
F1, F2, F3 = font(30), font(40, 1), font(30)
NAMES = {'nacre': 'A · pearl settling', 'lace': 'B · ice lace', 'drape': 'C · drape into the ground'}
def hms(t):
    t = int(round(t)); return f'{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}'
def state(phi, stage):
    if stage != 'ended': return 'living'
    if phi < 0.5: return 'just ended'
    if phi < 1.5: return 'consolidated'
    if phi < 2.5: return 'weathering'
    return 'incorporated'
for st, name in NAMES.items():
    src, out = f'clip_{st}', f'clip_{st}_lab'
    os.makedirs(out, exist_ok=True)
    for m in json.load(open(f'{src}/frames.json')):
        im = Image.open(f"{src}/f_{m['f']:05d}.jpg").convert('RGBA')
        lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        if m['part'] == 'sim':
            lines = [(F1, f'C04 weathering · approach {name}'), (F2, 'simulation ×3 · the world\'s own time'),
                     (F3, f"world {hms(m['t'])} · the resident ends at 0:30:39"), (F3, state(0, m['stage']))]
        else:
            lines = [(F1, f'C04 weathering · approach {name}'), (F2, 'visual study clock · not the simulation'),
                     (F3, f"world held at {hms(m['t'])} · φ {m['phi']:.2f}  (1 consolidated · 2 weathering · 3 incorporated)"),
                     (F3, state(m['phi'], m['stage']))]
        y, x, boxes = 44, 52, []
        for f, t in lines:
            b = d.textbbox((x, y), t, font=f); boxes.append(b); y = b[3] + 14
        d.rounded_rectangle((x - 22, 26, max(b[2] for b in boxes) + 22, y + 6), 14, fill=(30, 24, 48, 92))
        y = 44
        for (f, t), b in zip(lines, boxes):
            d.text((x, y), t, font=f, fill=(246, 242, 252, 255)); y = b[3] + 14
        Image.alpha_composite(im, lay).convert('RGB').save(f"{out}/f_{m['f']:05d}.jpg", quality=92)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', f'{out}/f_%05d.jpg', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'preview_{st}.mp4'], check=True)
    print(st, 'encoded')
