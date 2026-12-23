# sol/*.json -> tools/overlap/clear.json : per clip and frame the changes to the baked row (joints + hips height), so nothing crosses
import re
src=open('solve.py').read();import sys
g=sys.argv[1];BK={'g':'g1','speed':'speed','mixer':'mixer'}[g]
from kit2 import *
hv=g=='mixer'
exec(src[src.index("J=lambda b,a:"):src.index("ARM={n for n")])
b=Bot(BK);C=clips(BK);OUT='/home/user/robotgame/tools/overlap/clear.json';D=json.load(open(OUT)) if os.path.exists(OUT) else {}
FEET=[n for n in b.o.F if b.o.B[n] in('ftR','ftL')];ALLP=list(b.o.F);sub={n:b.o.F[n].reshape(-1,3)[::7] for n in ALLP}
def low(T,L,lim):
    if lim:T=limit(T,g)
    W=b.pose(T);return min(float((sub[n]@W[n][1,:3]).min()+W[n][1,3]) for n in L)
_i=np.array(C['idle']['d'][0],float);GR=low(chain(_i,hv),FEET,False)+_i[46];R=D[g]={};st=[]
for c,cl in C.items():
    s=json.load(open(S+'sol/%s_%s.json'%(g,c)));A=np.array(cl['d'],float);X=np.array(s['x']);L=ALLP if c.startswith(('down','getup')) else FEET;n=len(A);dy=np.zeros(n);N=np.array([limrow(q,g) for q in A])+X@AT
    for i in range(n):
        o=low(chain(A[i],hv),L,False);d=o-low(chain(N[i],hv),L,True);h=max(0,o+A[i,46]-GR);dy[i]=max(0,d-h) if d>0 else d*max(0,1-h/.3)   # on the ground: the lowest point stays; in the air: only never below the ground
    lp=cl.get('loop');k=np.array([.05,.25,.4,.25,.05]);dy=np.array([sum(k[j+2]*dy[(i+j)%n if lp else min(max(i+j,0),n-1)] for j in range(-2,3)) for i in range(n)])
    N[:,46]+=dy;E=N-A;f={}
    for i in range(n):
        e={int(j):round(float(E[i,j]),3) for j in np.flatnonzero(abs(E[i])>.0008)}
        if e:f[i]=e
    if f:R[c]=f
    d2=np.abs(np.diff(X,axis=0)).max() if n>1 else 0;st.append((float(np.abs(X).max()),float(d2),c,float(np.abs(dy).max())))
json.dump(D,open(OUT,'w'),separators=(',',':'))
st.sort(reverse=True);print(g,os.path.getsize(OUT)//1024,'KB; clip: biggest change, biggest step between frames, hips height');print(' '.join('%s:%.2f/%.2f/%.2f'%(c,a,d,h) for a,d,c,h in st))
