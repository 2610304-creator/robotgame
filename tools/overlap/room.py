# how far the trunk may turn towards the opponent on top of every clip frame before anything crosses: room.py body i/n [clip,clip] -> S/room_<body>_<i>.json {clip:{frame:[left,right]}}
import re,sys;src=open('solve.py').read();from kit2 import *
k,q=sys.argv[1:3];ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None;i0,n0=map(int,q.split('/'));g=grp(k);hv=k=='mixer';b=Bot(k);C=clips('g1' if g=='g' else k);exec(src[src.index("J=lambda b,a:"):src.index("ARM={n for n")]);R={};n=0
LV=[.12,.25,.4,.6,.85,1.1];V=np.zeros(48);V[J('hips','y')]=.12;V[J('neck','y')]=.22
if hv:V[J('waist','y')]=.32;V[J('chest','y')]=.3
else:V[J('waist','y')]=.62
for c in sorted(C):
    if ONLY and c not in ONLY:continue
    s=json.load(open(S+'sol/%s_%s.json'%(g,c)));A=np.array([limrow(r,g) for r in C[c]['d']])+np.array(s['x'])@AT
    for i in range(len(A)):
        if i%2 and i!=len(A)-1:continue
        n+=1
        if n%n0!=i0:continue
        o=[]
        for sg in(1,-1):
            r=0
            for t in LV:
                bad=False
                for m in((0,1) if hv else (0,)):
                    a=mirror(A[i]) if m else A[i];
                    if b.cost(b.pose(limit(chain(a+V*(t*sg*(-1 if m else 1)),hv),g))):bad=True;break
                if bad:break
                r=t
            o.append(r)
        R.setdefault(c,{})[i]=o
fn=S+'room_%s_%d.json'%(k,i0)
if ONLY and os.path.exists(fn):R={**json.load(open(fn)),**R}   # only some clips: the others stay as measured
json.dump(R,open(fn,'w'))
