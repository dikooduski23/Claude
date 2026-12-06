# Per-frame camera motion: similarity transform between consecutive frames (pan dx,dy in % of width, zoom, roll).
import cv2, numpy as np, json, sys
src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS)
step = max(1, round(fps/30)); W = 270
prev = None; rows = []; i = -1
while True:
    ok, f = cap.read(); i += 1
    if not ok: break
    if i % step: continue
    g = cv2.cvtColor(cv2.resize(f, (W, W*f.shape[0]//f.shape[1])), cv2.COLOR_BGR2GRAY)
    H = g.shape[0]
    mask = np.full(g.shape, 255, np.uint8); mask[int(H*.63):int(H*.77)] = 0  # captions band
    t = i / fps
    if prev is not None:
        p0 = cv2.goodFeaturesToTrack(prev, 300, 0.01, 6, mask=mask)
        r = dict(t=round(t,4), dx=0, dy=0, s=1, rot=0, ok=0, diff=float(np.mean(cv2.absdiff(prev, g)))/255)
        if p0 is not None and len(p0) > 12:
            p1, st, _ = cv2.calcOpticalFlowPyrLK(prev, g, p0, None, winSize=(21,21), maxLevel=3)
            a, b = p0[st==1], p1[st==1]
            if len(a) > 10:
                M, inl = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=2.0)
                if M is not None:
                    s = float(np.hypot(M[0,0], M[1,0]))
                    r.update(dx=float(M[0,2])/W*100, dy=float(M[1,2])/W*100, s=s,
                             rot=float(np.degrees(np.arctan2(M[1,0], M[0,0]))), ok=float(inl.mean()))
        rows.append(r)
    prev = g
json.dump(dict(fps=fps/step, src=src, rows=rows), open(out, 'w'))
print(out, len(rows))
