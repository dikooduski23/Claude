import json, numpy as np, subprocess, sys, collections
from shots import shots
E = '/home/claude/claude/.claude/skills/reanimate/scripts/easing.ts'
def fam(n):
    n=n.lower()
    for k in ['expo','quint','quart','cubic','circ','sine','quad','back','spring','linear','ease-in-out','easeinout','ease-out','ease-in']:
        if k in n: return k
    return n[:20]
out = {}
for fn in sys.argv[1:]:
    fps, t, sp, zr, cut, S = shots(fn)
    d = json.load(open(fn))['rows']; dx=np.array([r['dx'] for r in d]); dy=np.array([r['dy'] for r in d])
    C = collections.Counter(); first10 = []; over = []
    for x in S:
        a,b = x['a'],x['b']
        if x['dur'] < 1.0: continue
        px,py,zz = np.cumsum(dx[a:b]),np.cumsum(dy[a:b]),np.cumsum(zr[a:b])
        v=np.array([px[-1],py[-1]]); pan=(px*v[0]+py*v[1])/(np.linalg.norm(v)+1e-9)
        ch = pan if abs(pan[-1])>abs(zz[-1])*1.2 else zz
        if abs(ch[-1]) < 3: continue
        # share of the move done in the first 25% of the shot
        n=len(ch); first10.append((ch[max(1,n//4)]-ch[0])/(ch[-1]-ch[0]+1e-9))
        ser=[[round(i*1000/fps), round(float(c),3)] for i,c in enumerate(ch)]
        j=json.loads(subprocess.run(['bun',E,'--series',json.dumps(ser)],capture_output=True,text=True).stdout)
        C[fam(j['bestFits'][0]['name']) if j.get('overshootPct',0)<3 else 'overshoot']+=1; over.append(j.get('overshootPct',0))
    print(f"{fn:18s} moves={sum(C.values()):2d}  doneIn1stQuarter={np.median(first10)*100:3.0f}%  fits={dict(C.most_common())}")
