# 1v1 pairs: Rick's frame vs ours, through reanimate's compare sheet + our look metrics. usage: pair.py <ours_dir> <round>
import sys, os, subprocess, json, glob, cv2, numpy as np
ours, rnd = sys.argv[1], sys.argv[2]
REF = '/home/claude/refs/ref'
PAIRS = [('hook', 'window_1', 18), ('shopfront', 'window_12', 210), ('shop inside', 'window_18', 102), ('neighbours', 'bell_20', 402),
         ('cutaway', 'bell_6', 474), ('tunnel', 'bell_9', 558), ('vault', 'bell_14', 870), ('car lot', 'bell_42', 1230)]
def m(path):
    g = cv2.resize(cv2.imread(path), (270, 480)); h = cv2.cvtColor(g, cv2.COLOR_BGR2HSV) / 255.; l = cv2.cvtColor(g, cv2.COLOR_BGR2GRAY) / 255.
    c = l[120:360, 68:202].mean(); corners = np.mean([l[:60, :50].mean(), l[:60, -50:].mean(), l[-60:, :50].mean(), l[-60:, -50:].mean()])
    return dict(bright=l.mean(), sat=h[..., 1].mean(), contrast=l.std(), edge=(cv2.Canny((l * 255).astype(np.uint8), 80, 160) > 0).mean() * 100, black=np.percentile(l, 2), vig=corners / max(c, 1e-3))
D = f'/home/claude/refs/cmp_{rnd}'; os.makedirs(D + '/ref', exist_ok=True); os.makedirs(D + '/ours', exist_ok=True)
rows = []
for i, (name, ref, f) in enumerate(PAIRS):
    o = f'{ours}/f{f:04d}.png'
    if not os.path.exists(o): continue
    a = cv2.resize(cv2.imread(f'{REF}/{ref}.png'), (540, 960)); b = cv2.resize(cv2.imread(o), (540, 960))
    cv2.imwrite(f'{D}/ref/{i:02d}.png', a); cv2.imwrite(f'{D}/ours/{i:02d}.png', b)
    rows.append((name, m(f'{D}/ref/{i:02d}.png'), m(f'{D}/ours/{i:02d}.png')))
S = '/home/claude/claude/.claude/skills/reanimate/scripts/sheet.ts'
subprocess.run(['bun', S, 'compare', '--ref', D + '/ref', '--clone', D + '/ours', '--out', D + '/sheet', '--per-sheet', '8', '--width', '220'], capture_output=True)
keys = ['bright', 'sat', 'contrast', 'edge', 'black', 'vig']
print(f"{'pair':12s} " + ' '.join(f'{k:>13s}' for k in keys))
gap = {k: [] for k in keys}
for n, r, o in rows:
    print(f'{n:12s} ' + ' '.join(f'{r[k]:6.2f}/{o[k]:<6.2f}' for k in keys))
    for k in keys: gap[k].append(o[k] - r[k])
print('mean gap (ours-Rick) ' + ' '.join(f'{k}={np.mean(v):+.3f}' for k, v in gap.items()))
json.dump([(n, r, o) for n, r, o in rows], open(D + '/metrics.json', 'w'), default=float)
