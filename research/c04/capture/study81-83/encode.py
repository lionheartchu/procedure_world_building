# The farewell previews (docs/81): clean, and a labelled copy giving each frame's part and stage.
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont
font = lambda s, i=0: ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc', s, index=i)
F1, F2, F3 = font(30), font(40, 1), font(30)
NAMES = {'farewell': 'expressive farewell', 'mineral': 'restrained mineral'}
def stage(phi):
    if phi is None: return 'living'
    return ['last breath', 'surrender', 'dissolution', 'resting trace', 'resting trace'][min(4, int(phi))]
def hms(t):
    t = int(round(t)); return f'{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}'
for st, name in NAMES.items():
    d = json.load(open(f'clip_{st}/frames.json'))
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', f'clip_{st}/f_%05d.jpg', '-frames:v', str(len(d['meta'])), '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'preview_{st}.mp4'], check=True)
    out = f'clip_{st}_lab'; os.makedirs(out, exist_ok=True)
    for m in d['meta']:
        im = Image.open(f"clip_{st}/f_{m['f']:05d}.jpg").convert('RGBA')
        lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(lay)
        if m['phi'] is None:
            lines = [(F1, f'C04 farewell study · {name} · colony 12, resident 2'), (F2, "simulation ×1.5 · the world's own time"), (F3, f"world {hms(m['t'])} · it ends at 0:35:41"), (F3, 'living')]
        else:
            lines = [(F1, f'C04 farewell study · {name} · colony 12, resident 2'), (F2, 'visual study clock · not the simulation'), (F3, f"world held at {hms(m['t'])} · φ {m['phi']:.2f} of 4"), (F3, stage(m['phi']))]
        y, x, boxes = 44, 52, []
        for f, t in lines:
            b = dr.textbbox((x, y), t, font=f); boxes.append(b); y = b[3] + 14
        dr.rounded_rectangle((x - 22, 26, max(b[2] for b in boxes) + 22, y + 6), 14, fill=(30, 24, 48, 92))
        y = 44
        for (f, t), b in zip(lines, boxes):
            dr.text((x, y), t, font=f, fill=(246, 242, 252, 255)); y = b[3] + 14
        Image.alpha_composite(im, lay).convert('RGB').save(f"{out}/f_{m['f']:05d}.jpg", quality=92)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', f'{out}/f_%05d.jpg', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'preview_{st}_labelled.mp4'], check=True)
    print(st, len(d['meta']), 'frames, ended at', d['endedAt'])
