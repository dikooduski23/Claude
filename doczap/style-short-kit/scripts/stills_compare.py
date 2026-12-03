# 1 vs 1 still loop: our 5 frames beside matched Rick's frames, with the same measures on each pair
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
R='/home/claude/style-short-film/teardown/work/'
N='/home/claude/style-short-film/teardown/new6/'
PAIRS=[(150,N+'n5/frames/00073.jpg','hook'),(378,N+'n5/frames/00017.jpg','wide+char'),(930,N+'n4/frames/00029.jpg','duo close'),(1790,N+'n5/frames/00065.jpg','outdoor chars'),(2070,N+'n4/frames/00073.jpg','interior')]
def met(im):
    h=im.shape[0]; im=im[:int(h*0.62)]
    im=cv2.resize(im,(540,int(540*im.shape[0]/im.shape[1])))
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(float)/255
    rgb=im[...,::-1].astype(float)/255; y=rgb@[0.2126,0.7152,0.0722]
    e=(cv2.Canny(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),80,160)>0).mean()
    return dict(bright=y.mean(),black=np.percentile(y,3),sat=hsv[...,1].mean(),edge=e*100,contrast=y.std())
src=sys.argv[1]; out=sys.argv[2]
W,H=432,768
sheet=Image.new('RGB',(W*2*len(PAIRS)//1, H+150),'#141014')
d=ImageDraw.Draw(sheet)
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
except: F=ImageFont.load_default()
rows=[]
for i,(fr,ref,name) in enumerate(PAIRS):
    o=cv2.imread(f'{src}/f{fr:04d}.png'); r=cv2.imread(ref)
    mo,mr=met(o),met(r); rows.append((name,mo,mr))
    x=i*2*W
    sheet.paste(Image.open(f'{src}/f{fr:04d}.png').convert('RGB').resize((W,H)),(x,0))
    sheet.paste(Image.open(ref).convert('RGB').resize((W,H)),(x+W,0))
    t=f"{name}  OURS | RICK\n"+"\n".join(f"{k:8s} {mo[k]:.2f} | {mr[k]:.2f}" for k in mo)
    d.multiline_text((x+8,H+6),t,font=F,fill='white')
sheet.save(out,quality=86)
avg=lambda k,j: np.mean([r[j][k] for r in rows])
print('AVG ours/rick: '+'  '.join(f"{k} {avg(k,1):.3f}/{avg(k,2):.3f}" for k in rows[0][1]))
for n,mo,mr in rows: print(f"{n:14s} "+'  '.join(f"{k} {mo[k]:.2f}/{mr[k]:.2f}" for k in mo))
