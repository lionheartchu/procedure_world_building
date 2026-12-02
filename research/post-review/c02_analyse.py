import json, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy import ndimage
m = json.load(open('meta.json')); s = json.load(open('series.json'))
N, size, T = m['res'], m['size'], m['tiles']; cell = size / N; th = m['thresholds']
def ld(k, t): return np.fromfile(f'cp/{k}_{t:03d}.bin', dtype=np.float32)
def field(M):  # the app's maturity from a record grid (box within `near`, then box-mean r=2, log calibration)
    M = M.reshape(N, N).astype(np.float64); r = max(1, round(0.5 / cell))
    A = ndimage.uniform_filter(M, size=2 * r + 1, mode='constant') * (2 * r + 1) ** 2
    B = ndimage.uniform_filter(A, size=5, mode='nearest')
    return np.where(B > 0, np.log1p(B / th['a']) / np.log1p(th['mref'] / th['a']), 0)
def tiles_of(mat):
    out = np.zeros((T, T)); k = int(round(th.get('tile', 1.5) / cell)) if False else None
    for j in range(N):
        tj = int(((j + .5) * cell) // 1.5)
        row = mat[j]
        for ti in range(T):
            i0, i1 = int(ti * 1.5 / cell), int(min(N, (ti + 1) * 1.5 / cell))
            if tj < T and i0 < N: out[tj, ti] = max(out[tj, ti], row[i0:i1].max() if i1 > i0 else 0)
    return out
CPS = [0, 40, 120, 240, 480]
cols = m['colonies']
# --- time series figure
mins = [x['minute'] for x in s]
fig, ax = plt.subplots(2, 2, figsize=(14, 7.5), dpi=110)
a = ax[0, 0]; a.plot(mins, [x['R'] for x in s], color='#6a5acd'); a.set_title('Matter lying on the ground (all colonies)'); a.set_xlabel('minutes after arrival'); a.set_ylabel('matter')
a = ax[0, 1]
keys = ['holding', 'receding', 'dormant', 'ended']; colors = ['#7b68ee', '#b0a4e8', '#9aa6c8', '#c9a0a8']
Y = np.array([[x['stages'].get(k, 0) for x in s] for k in keys]); a.stackplot(mins, Y, labels=keys, colors=colors); a.legend(loc='upper right', fontsize=8); a.set_title('Residents by stage (12 born after arrival, last at 2:32; all ended by 3:59)'); a.set_xlabel('minutes')
a = ax[1, 0]
for k, lab, c in [(0, 'skin ≥0.24', '#c8c3e6'), (1, 'rising ≥0.35', '#9b8fd6'), (2, 'collective ≥0.70', '#e0a45a'), (3, 'late ≥0.88', '#b5651d')]:
    a.plot(mins, [x['tiles'][k] for x in s], label=lab, color=c, lw=2)
a.legend(fontsize=8); a.set_title('Tiles (1.5 m) by the state their record has reached'); a.set_xlabel('minutes')
a = ax[1, 1]
a.semilogy(mins, [max(1, x['L']) for x in s], label='record as implemented (capped at matter × 1800 s)', color='#6a5acd', lw=2)
a.semilogy(mins, [max(1, x['Ucf']) for x in s], label='counterfactual: matter × its age (no cap)', color='#c08040', lw=2, ls='--')
a2 = a.twinx(); a2.plot(mins, [x['cappedFrac'] for x in s], color='#999', lw=1); a2.set_ylabel('share of cells at the cap', color='#777'); a2.set_ylim(0, 1.05)
a.legend(fontsize=8, loc='lower right'); a.set_title('The record (matter·s, all cells)'); a.set_xlabel('minutes')
for a in ax.flat: a.axvline(240, color='#bbb', lw=0.8, ls=':')
plt.tight_layout(); plt.savefig('fig_series.png'); plt.close()
# --- maps
ext = [-size / 2, size / 2, size / 2, -size / 2]
fig, ax = plt.subplots(2, 3, figsize=(16.5, 11), dpi=100)
panels = [(t, 'mat') for t in CPS] + [(480, 'cf')]
mats = {}
for a, (t, kind) in zip(ax.flat, panels):
    mat = ld('mat', t).reshape(N, N) if kind == 'mat' else field(ld('U', t))
    mats[(t, kind)] = mat
    a.imshow(np.clip(mat, 0, 1.6), extent=ext, cmap='magma', vmin=0, vmax=1.6, interpolation='nearest')
    a.contour(np.linspace(-size/2, size/2, N), np.linspace(-size/2, size/2, N), mat, levels=[th['rise'], th['collective'], th['late']], colors=['#8888ff', '#ffb347', '#ffffff'], linewidths=0.6)
    rs = json.load(open(f'cp/res_{t:03d}.json'))
    for r in rs:
        c = {'ended': '#999999', 'dormant': '#66ccff', 'holding': '#66ff99', 'receding': '#ccff66'}.get(r['stage'], '#ffffff')
        a.plot(r['x'], r['z'], 'o', ms=3, color=c)
    for c in cols: a.text(c['x'], c['z'] - 1.6, str(c['index']), color='w', fontsize=8, ha='center')
    a.set_xlim(-22, 22); a.set_ylim(22, -22)
    a.set_title(('maturity (as implemented) at ' if kind == 'mat' else 'COUNTERFACTUAL: no cap, at ') + (f'{t // 60} h {t % 60:02d}' if t else 'arrival'), fontsize=10)
plt.tight_layout(); plt.savefig('fig_maps.png'); plt.close()
# --- tile-level statistics
def comps(mask):
    lab, k = ndimage.label(mask, structure=np.ones((3, 3)))
    sizes = sorted(np.bincount(lab.ravel())[1:].tolist(), reverse=True) if k else []
    return k, sizes, lab
TM = {t: ld('tile', t).reshape(T, T) for t in [0, 10, 20, 40, 60, 80, 100, 120, 180, 240, 300, 360, 420, 480]}
print('\nCONNECTIVITY (collective tiles, 8-neighbour):')
for t in [40, 120, 240, 480]:
    k, sz, _ = comps(TM[t] >= th['collective']); k2, sz2, _ = comps(TM[t] >= th['rise'])
    print(f'  {t:3d} min: collective {int((TM[t] >= th["collective"]).sum())} tiles in {k} groups, largest {sz[:6]}; rising-or-more {k2} groups, largest {sz2[:5]}')
cf_tiles = tiles_of(mats[(480, 'cf')])
k, sz, _ = comps(cf_tiles >= th['collective']); print(f'  480 counterfactual: collective {int((cf_tiles >= th["collective"]).sum())} tiles in {k} groups, largest {sz[:6]}; ≥1.0: {int((cf_tiles >= 1).sum())}; ≥1.3: {int((cf_tiles >= 1.3).sum())}')
print('\nPERSISTENCE (collective tiles):')
ts = [40, 60, 80, 100, 120, 180, 240, 480]
for a_, b_ in zip(ts, ts[1:]):
    A_, B_ = TM[a_] >= th['collective'], TM[b_] >= th['collective']
    print(f'  {a_:3d}->{b_:3d}: kept {int((A_ & B_).sum())}, lost {int((A_ & ~B_).sum())}, new {int((~A_ & B_).sum())}')
ever = np.zeros((T, T), bool)
for t in ts: ever |= TM[t] >= th['collective']
print(f'  ever collective (at checkpoints) {int(ever.sum())}; collective at 8 h {int((TM[480] >= th["collective"]).sum())}')
# --- per colony (tiles nearest each colony within 6 m)
xs = (np.arange(T) + 0.5) * 1.5 - size / 2
TX, TZ = np.meshgrid(xs, xs)
dist = np.stack([np.hypot(TX - c['x'], TZ - c['z']) for c in cols]); near = dist.argmin(0); within = dist.min(0) < 6
res8 = json.load(open('cp/res_480.json')); R = ld('resid', 480).reshape(N, N)
cx = (np.arange(N) + .5) * cell - size / 2; CX, CZ = np.meshgrid(cx, cx)
print('\nPER COLONY: index, pre-arrival age s, residents (all ended by 4 h), collective tiles @40/@120/@240/@480, late @480, max maturity @480, matter within 6 m @480')
for k, c in enumerate(cols):
    msk = (near == k) & within
    nres = sum(1 for r in res8 if r['c'] == c['index'])
    coll = [int((TM[t][msk] >= th['collective']).sum()) for t in [40, 120, 240, 480]]
    late = int((TM[480][msk] >= th['late']).sum()); mx = float(TM[480][msk].max()) if msk.any() else 0
    mat_ = float(R[np.hypot(CX - c['x'], CZ - c['z']) < 6].sum())
    print(f'  c{c["index"]:2d} age {c["age"]:4.0f}  residents {nres:2d}  collective {coll}  late {late}  max {mx:.2f}  matter {mat_:.2f}')
np.save('cf_tiles_480.npy', cf_tiles)
