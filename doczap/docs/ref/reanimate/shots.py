import json, numpy as np, sys
def load(fn):
    d = json.load(open(fn)); R = d['rows']; fps = d['fps']
    t = np.array([r['t'] for r in R]); dx = np.array([r['dx'] for r in R]); dy = np.array([r['dy'] for r in R])
    s = np.array([r['s'] for r in R]); ok = np.array([r['ok'] for r in R]); df = np.array([r['diff'] for r in R])
    sp = np.hypot(dx, dy)                      # % width per frame
    zr = np.log(np.clip(s, .5, 2))*100         # % zoom per frame
    cut = (ok < .35) & (df > .06) | (df > .16)
    return fps, t, sp, zr, cut, ok, dx, dy
def shots(fn):
    fps, t, sp, zr, cut, ok, dx, dy = load(fn)
    idx = [0] + [i for i in range(1,len(t)) if cut[i] and not cut[i-1]] + [len(t)]
    out = []
    for a, b in zip(idx[:-1], idx[1:]):
        a2 = a+1 if cut[a] else a
        if b - a2 < 6: continue
        seg_sp = sp[a2:b]*fps; seg_z = zr[a2:b]*fps; good = ok[a2:b] > .5
        if good.mean() < .5: continue
        out.append(dict(t0=t[a2], dur=(b-a2)/fps, pan=float(np.median(seg_sp[good])), zoom=float(np.median(seg_z[good])),
                        still=float((np.abs(seg_sp) < 1.0).mean()*((np.abs(seg_z) < .5).mean())),
                        peak=float(np.percentile(seg_sp[good], 95)), a=a2, b=b))
    return fps, t, sp, zr, cut, out
if __name__ == '__main__':
    for fn in sys.argv[1:]:
        fps, t, sp, zr, cut, S = shots(fn)
        dur = np.array([x['dur'] for x in S]); pan = np.array([x['pan'] for x in S]); zm = np.array([abs(x['zoom']) for x in S])
        whips = int(((sp*fps) > 150).sum())
        moving = np.mean([(x['pan'] > 2) or (abs(x['zoom']) > 1.5) for x in S])
        print(f"{fn:18s} shots={len(S):3d} medShot={np.median(dur):.2f}s  medPan={np.median(pan):5.1f}%W/s  medZoom={np.median(zm):4.1f}%/s  movingShots={moving*100:3.0f}%  stillish={np.mean([x['still'] for x in S])*100:3.0f}%  whipFrames(>150%W/s)={whips}  cutsPerSec={cut.sum()/t[-1]:.2f}")
