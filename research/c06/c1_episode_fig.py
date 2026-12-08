"""Study 95 (docs/95): one ecological episode, drawn for reading. Usage: python3 c1_episode_fig.py RUN COLONY FROM_MIN TO_MIN OUT.png
Top: the colony's store (what its tissue holds) and what it gave, minute by minute. Middle: each resident's fill from
its birth to its end. Bottom: how many were living."""
import gzip, json, sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

run, col, m0, m1, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
R = json.load(gzip.open(run))
ser = [s for s in R['series'] if m0 <= s['minute'] <= m1]
mins = np.array([s['minute'] for s in ser]) / 60.0
KEY = 'c1' if R.get('c1') else 'c2' if R.get('c2') else None
held = np.array([s[KEY][str(col)]['held'] for s in ser]) if KEY else np.zeros(len(ser))
kinds = ['seed', 'lone', 'rescue', 'trickle']
gave = {k: np.array([s[KEY][str(col)]['out'].get(k, 0) for s in ser]) for k in kinds} if KEY else {}
# (C2: what the tissue gathered from beyond reach, and what still lay in its band.)
gathered = np.array([s[KEY][str(col)]['in'] for s in ser]) if KEY == 'c2' else None
bandNow = np.array([s[KEY][str(col)].get('band', 0) for s in ser]) if KEY == 'c2' else None
alive = np.array([s['alive'][str(col)] for s in ser])
S = np.array(R['samples'], dtype=object)
t, sc, sid, sfill = S[:, 0].astype(float), S[:, 1].astype(int), S[:, 2].astype(int), S[:, 4].astype(float)
births = {(b[1], b[2]): b for b in R['births']}
ends = {(c[1], c[2]): c[0] for c in R['changes'] if c[4] == 5}
ids = sorted(set(int(i) for i in sid[(sc == col) & (t >= m0 * 60) & (t <= m1 * 60)]))
BG = '#f6f5fb'
fig, axes = plt.subplots(3, 1, figsize=(12, 7.2), dpi=130, facecolor=BG, sharex=True, gridspec_kw={'height_ratios': [1.1, 1.6, 0.6]})
a = axes[0]
a.set_facecolor('#fbfaff')
a.fill_between(mins, 0, held, color='#3a2f86', alpha=0.25, step='post', label='held by the tissue')
a.plot(mins, held, color='#3a2f86', lw=1.4, drawstyle='steps-post')
if bandNow is not None:
    a.plot(mins, bandNow, color='#6aa36a', lw=1.2, ls='--', label='still beyond reach in its band')
kc = {'seed': '#6aa36a', 'lone': '#e0866a', 'rescue': '#c0508a', 'trickle': '#5b8fc0'}
a2 = a.twinx()
bottom = np.zeros(len(ser))
if gathered is not None and gathered.sum() > 0:
    a2.plot(mins, gathered * 60, color='#6aa36a', lw=1.0, alpha=0.8, label='gathered (per hour)')
for k in kinds:
    if k in gave and gave[k].sum() > 0:
        a2.bar(mins, gave[k] * 60, width=1 / 60, bottom=bottom, color=kc[k], label=f'given: {k} (per hour)', align='edge')
        bottom += gave[k] * 60
a2.set_ylabel('given (matter/h)', fontsize=7.5)
a2.tick_params(labelsize=7)
a.set_ylabel('store (matter)', fontsize=7.5)
a.tick_params(labelsize=7)
h1, l1 = a.get_legend_handles_labels()
h2, l2 = a2.get_legend_handles_labels()
a.legend(h1 + h2, l1 + l2, fontsize=7, frameon=False, loc='upper right')
a.set_title(f"Colony {col}: what its tissue gathered, held and gave" if KEY == 'c2' else f"Colony {col}: what its tissue held and gave" if R.get('c1') else f"Colony {col}: no collective store (the world as it is, Study 92's run)", fontsize=9.5, loc='left')
b = axes[1]
b.set_facecolor('#fbfaff')
cmap = plt.cm.tab10
for j, i in enumerate(ids):
    sel = (sc == col) & (sid == i) & (t >= m0 * 60 - 600) & (t <= m1 * 60)
    tt = t[sel] / 3600.0
    b.plot(tt, sfill[sel], color=cmap(j % 10), lw=1.3)
    bb = births.get((col, i))
    if bb and m0 * 60 <= bb[0] <= m1 * 60:
        b.plot(bb[0] / 3600, 0.02, marker='^', color=cmap(j % 10), ms=6)
        b.annotate(f'#{i}', (bb[0] / 3600, 0.05), fontsize=7, color=cmap(j % 10))
    e = ends.get((col, i))
    if e and m0 * 60 <= e <= m1 * 60:
        b.plot(e / 3600, 0.12, marker='x', color=cmap(j % 10), ms=6)
b.axhline(0.4, color='#8a84a8', lw=0.8, ls='--')
b.axhline(0.12, color='#c0508a', lw=0.8, ls=':')
b.text(mins[0], 0.41, ' dormant below', fontsize=6.5, color='#8a84a8')
b.text(mins[0], 0.13, ' ends below', fontsize=6.5, color='#c0508a')
b.set_ylabel("each resident's fill (of its need)", fontsize=7.5)
b.set_ylim(0, 0.75)
b.tick_params(labelsize=7)
b.set_title('Its residents: ▲ born, × ended', fontsize=9.5, loc='left')
c = axes[2]
c.set_facecolor('#fbfaff')
c.fill_between(mins, 0, alive, step='post', color='#b9b2d8')
c.set_ylabel('living', fontsize=7.5)
c.set_xlabel('world time after arrival (h)', fontsize=8)
c.tick_params(labelsize=7)
fig.tight_layout()
fig.savefig(out, facecolor=BG)
print('ok', ids)
