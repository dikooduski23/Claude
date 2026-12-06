import cv2, numpy as np, sys
def pcspeed(src):
    cap=cv2.VideoCapture(src); fps=cap.get(5); step=max(1,round(fps/30)); prev=None; out=[]; i=-1
    win=cv2.createHanningWindow((96,170),cv2.CV_32F)
    while True:
        ok,f=cap.read(); i+=1
        if not ok: break
        if i%step: continue
        g=cv2.cvtColor(cv2.resize(f,(96,170),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32); g[107:131]=g.mean()
        if prev is not None:
            (dx,dy),r=cv2.phaseCorrelate(prev,g,win); out.append((np.hypot(dx,dy)/96*100*fps/step, r, float(np.abs(prev-g).mean()/255)))
        prev=g
    return fps/step, np.array(out)
def whips(fps,a):
    sp,r,df=a[:,0],a[:,1],a[:,2]; hot=(sp>150)&(df<.2)   # big diff = hard cut, not a whip
    runs=[];i=0
    while i<len(hot):
        if hot[i]:
            j=i
            while j<len(hot) and hot[j]: j+=1
            if j-i>=2: runs.append((i,j))
            i=j
        else: i+=1
    return runs
if __name__=='__main__':
    for s in sys.argv[1:]:
        fps,a=pcspeed(s); R=whips(fps,a); T=len(a)/fps
        P=[a[x:y,0].max() for x,y in R]; L=[(y-x)/fps*1000 for x,y in R]
        print(f"{s.split('/')[-2] if 'video' in s else s.split('/')[-1]:32s} whips {len(R):2d} ({len(R)/T*10:.1f}/10s)  peak med {np.median(P) if P else 0:4.0f}  len med {np.median(L) if L else 0:4.0f} ms")
