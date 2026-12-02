import json, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
m = json.load(open('meta.json')); N, size = m['res'], m['size']
col = {'frill': '#8ec5ff', 'other': '#b9a6ff', 'secondary': '#b9a6ff', 'primary': '#ffb347', 'family': '#ff8fc8', 'companion': '#ffe066'}
def draw(a, key, T, box=None, lw=1.0):
    mat = np.fromfile(f'cp/mat_{T:03d}.bin', dtype=np.float32).reshape(N, N)
    a.imshow(np.clip(mat, 0, 1.2), extent=[-size/2, size/2, size/2, -size/2], cmap='Greys_r', vmin=0, vmax=2.2, interpolation='bilinear')
    a.contour(np.linspace(-size/2, size/2, N), np.linspace(-size/2, size/2, N), mat, levels=[0.7], colors=['#d9a441'], linewidths=0.5, linestyles='dotted')
    d = json.load(open(f'grow_{key}_arrive_{T}.json'))[str(T)]
    for b in sorted(d['shown'], key=lambda b: b['H']):
        sx, sz = -b['dir'][1], b['dir'][0]; hw = max(0.15, b['W']) / 2
        a.plot([b['x'] - sx * hw, b['x'] + sx * hw], [b['z'] - sz * hw, b['z'] + sz * hw], color=col.get(b['role'], '#fff'), lw=lw * (0.6 + 2.6 * b['H']), solid_capstyle='round', alpha=0.9)
    for f in d['feet']:
        a.plot(f[0], f[1], 'x' if f[2] else 'o', ms=4 if f[2] else 3, color='#66ff99' if not f[2] else '#bbbbbb', mew=1)
    if box: a.set_xlim(box[0], box[1]); a.set_ylim(box[3], box[2])
    else: a.set_xlim(-22, 22); a.set_ylim(22, -22)
    rs = {}
    for b in d['shown']: rs[b['role']] = rs.get(b['role'], 0) + 1
    a.set_title(f"{key} · arriving at {T // 60} h {T % 60:02d} · {len(d['shown'])} bodies · tallest {max(b['top'] for b in d['shown']):.2f} m", fontsize=9)
    a.set_xticks([]); a.set_yticks([])
fig, ax = plt.subplots(2, 3, figsize=(18, 12.4), dpi=90)
for r, key in enumerate(['ahab9', 'ahab10']):
    for c, T in enumerate([40, 120, 240]): draw(ax[r, c], key, T, lw=0.8)
fig.text(0.5, 0.005, 'Plan, from above (x right, z down). Grey: the record as maturity; dotted amber: the collective threshold. Lines: each body\'s sheet, width ~ its height. Blue frill · lilac secondary/other · amber PRIMARY · pink family · yellow late companion. Green dots: living residents; grey x: the ended.', ha='center', fontsize=9)
plt.tight_layout(rect=[0, 0.02, 1, 1]); plt.savefig('fig_plan_full.png'); plt.close()
fig, ax = plt.subplots(2, 2, figsize=(16, 15), dpi=90)
for r, key in enumerate(['ahab9', 'ahab10']):
    draw(ax[r, 0], key, 240, box=(-16, 4, -2, 14), lw=1.6)
    draw(ax[r, 1], key, 240, box=(-11, 3, -20, -2), lw=1.6)
plt.tight_layout(); plt.savefig('fig_plan_zoom.png'); plt.close()
print('ok')
