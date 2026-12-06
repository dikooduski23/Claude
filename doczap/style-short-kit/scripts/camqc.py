#!/usr/bin/env python3
"""Camera QC against Rick's Clips (measured Dec 6 2026 with the reanimate skill on 5 references).
   python3 scripts/camqc.py out/<film>/<render>.mp4 [--json out.json]
Tracks the camera per frame (similarity transform from optical flow, caption band masked), splits shots, then reports
pan speed, zoom speed, front-loading (share of each move done in its first quarter), whip count/length/peak and PASS/FAIL."""
import cv2, numpy as np, json, sys
T = dict(pan=(14, 32), zoom=(5, 13), front=(0.38, 0.70), whipPeak=(150, 440), whipLen=(60, 280), whipsPer10=(0.8, 3.0))  # Rick's: pan median 24, zoom 8, front 50%; whips (phase correlation) peak 170-430 median ~290, 67-267 ms, 0.8-1.9/10 s
def track(src):
    cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); step = max(1, round(fps/30)); W = 270
    prev = None; R = []; i = -1
    while True:
        ok, f = cap.read(); i += 1
        if not ok: break
        if i % step: continue
        g = cv2.cvtColor(cv2.resize(f, (W, W*f.shape[0]//f.shape[1])), cv2.COLOR_BGR2GRAY); H = g.shape[0]
        m = np.full(g.shape, 255, np.uint8); m[int(H*.63):int(H*.77)] = 0
        if prev is not None:
            r = dict(dx=0., dy=0., s=1., ok=0., diff=float(np.mean(cv2.absdiff(prev, g)))/255)
            p0 = cv2.goodFeaturesToTrack(prev, 300, 0.01, 6, mask=m)
            if p0 is not None and len(p0) > 12:
                p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, g, p0, None, winSize=(21, 21), maxLevel=3)
                a, b = p0[st == 1], p1[st == 1]
                if len(a) > 10:
                    M, inl = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=2.0)
                    if M is not None:
                        r.update(dx=M[0,2]/W*100, dy=M[1,2]/W*100, s=float(np.hypot(M[0,0], M[1,0])), ok=float(inl.mean()))
            R.append(r)
        prev = g
    return fps/step, R
def analyse(fps, R):
    dx = np.array([r['dx'] for r in R]); dy = np.array([r['dy'] for r in R]); ok = np.array([r['ok'] for r in R])
    df = np.array([r['diff'] for r in R]); zr = np.log(np.clip([r['s'] for r in R], .5, 2))*100; sp = np.hypot(dx, dy)
    cut = ((ok < .35) & (df > .06)) | (df > .16)
    idx = [0] + [i for i in range(1, len(R)) if cut[i] and not cut[i-1]] + [len(R)]
    pans, zooms, fronts = [], [], []
    for a, b in zip(idx[:-1], idx[1:]):
        a = a+1 if cut[a] else a
        if b - a < 30 or (ok[a:b] > .5).mean() < .5: continue
        g = ok[a:b] > .5
        pans.append(np.median(sp[a:b][g])*fps); zooms.append(abs(np.median(zr[a:b][g]))*fps)
        px, py, zz = np.cumsum(dx[a:b]), np.cumsum(dy[a:b]), np.cumsum(zr[a:b]); v = np.array([px[-1], py[-1]])
        pan = (px*v[0]+py*v[1])/(np.linalg.norm(v)+1e-9); ch = pan if abs(pan[-1]) > abs(zz[-1])*1.2 else zz
        if abs(ch[-1]) > 3: fronts.append((ch[len(ch)//4]-ch[0])/(ch[-1]-ch[0]))
    dur = len(R)/fps
    return dict(pan=float(np.median(pans)) if pans else 0, zoom=float(np.median(zooms)) if zooms else 0,
                front=float(np.median(fronts)) if fronts else 0,
                shots=len(pans), seconds=dur)
if __name__ == '__main__':
    fps, R = track(sys.argv[1]); m = analyse(fps, R); bad = 0
    # whips: the feature tracker loses its grip inside a whip's blur (and reads frame-doubled 60 fps wrong), so whips are
    # measured with phase correlation on small frames instead (scripts/_pcwhip.py)
    sys.path.insert(0, __import__('os').path.dirname(__file__)); from _pcwhip import pcspeed, whips
    pf, a = pcspeed(sys.argv[1]); W_ = whips(pf, a)
    m.update(whipPeak=float(np.median([a[x:y, 0].max() for x, y in W_])) if W_ else 0,
             whipLen=float(np.median([(y-x)/pf*1000 for x, y in W_])) if W_ else 0, whipsPer10=len(W_)/(len(a)/pf)*10)
    print(f"camera QC  {sys.argv[1]}  ({m['seconds']:.1f} s, {m['shots']} shots measured)")
    unit = dict(pan='% width/s', zoom='%/s', front='of move in 1st quarter', whipPeak='% width/s', whipLen='ms', whipsPer10='per 10 s')
    for k, (lo, hi) in T.items():
        v = m[k]; okk = lo <= v <= hi; bad += not okk
        f = (lambda x: f"{x*100:.0f}%") if k == 'front' else (lambda x: f"{x:.1f}")
        print(f"  {'PASS' if okk else 'FAIL'}  {k:11s} {f(v):>7s}   Rick's {f(lo)}-{f(hi)} {unit[k]}")
    if '--json' in sys.argv: json.dump(m, open(sys.argv[sys.argv.index('--json')+1], 'w'), indent=1)
    sys.exit(1 if bad else 0)
