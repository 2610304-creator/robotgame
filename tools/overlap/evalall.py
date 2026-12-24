# every solved frame and half frame of a group against the present yield table: evalall.py group i/n
import sys;src=open('solve.py').read();G,IN=sys.argv[1:3];ONLY=sys.argv[3].split(",") if len(sys.argv)>3 else None;sys.argv=['solve.py',G,IN,'1e9','4'];exec(src[:src.index("for c in order:")])
if ONLY:order=[c for c in ONLY if c in C][i0::n0]
for c in order:
    cl=C[c];X=np.array(json.load(open(D+g+'_'+c+'.json'))['x']);R=np.array([limrow(q,g) for q in cl['d']]);n=len(R);MIRQ=not cl.get('loop') and c!='idle';bad={}
    for i in range(n):
        for w in(0,.5):
            j=(i+1)%n
            if w and j==0 and not cl.get('loop'):continue
            k,P=ev((R[i]+X[i]@AT)*(1-w)+(R[j]+X[j]@AT)*w)
            if k>0:bad[i+w]=(round(k),sorted({'|'.join(nm(BK[b],x) for x in q) for b,q in P})[:3])
    if bad:print(c,len(bad),dict(list(bad.items())[:3]),flush=True)
