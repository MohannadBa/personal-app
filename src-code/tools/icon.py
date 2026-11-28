import sys
from PIL import Image, ImageDraw
def make(size, path):
    S=size*4
    im=Image.new('RGB',(S,S))
    d=ImageDraw.Draw(im)
    for y in range(S):
        t=y/S
        c=(int(75+(42-75)*t),int(91+(58-91)*t),int(224+(176-224)*t))
        d.line([(0,y),(S,y)],fill=c)
    cx,cy,r=S*0.5,S*0.52,S*0.30
    # 4-point sparkle
    pts=[]
    import math
    for i in range(8):
        a=math.pi/2+i*math.pi/4
        rr=r if i%2==0 else r*0.28
        pts.append((cx+rr*math.cos(a),cy-rr*math.sin(a)))
    d.polygon(pts,fill=(255,255,255))
    sx,sy,sr=S*0.73,S*0.27,S*0.085
    pts=[]
    for i in range(8):
        a=math.pi/2+i*math.pi/4
        rr=sr if i%2==0 else sr*0.3
        pts.append((sx+rr*math.cos(a),sy-rr*math.sin(a)))
    d.polygon(pts,fill=(255,255,255,))
    im=im.resize((size,size),Image.LANCZOS); im.save(path)
out=sys.argv[1]
for s in (180,192,512): make(s,f"{out}/icon-{s}.png")
