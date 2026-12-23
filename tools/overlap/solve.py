# smallest joint changes that clear every clip frame: solve.py group i/n seconds [pass]  -> sol/<group>_<clip>.json (rows), resumable
import time;from kit2 import *
g=sys.argv[1];i0,n0=map(int,sys.argv[2].split('/'));TL=float(sys.argv[3]);t0=time.time();PS=int(sys.argv[4]) if len(sys.argv)>4 else 0
BK={'g':['g1','g2','g3','g4','g5'] if PS else ['g1'],'speed':['speed'],'mixer':['mixer']}[g];B=[Bot(k) for k in BK];hv=g=='mixer';C=clips(BK[0]);D=S+'sol/';os.makedirs(D,exist_ok=True)
names=[c for c in C if not(g!='g' and 0)];names.sort(key=lambda c:-C[c]['n'])
order=names[i0::n0]
J=lambda b,a:IX[b]+'xyz'.index(a)
def dofs():
    L=[]
    for s in'RL':
        z=1 if s=='R' else -1
        L+=[('sh'+s,[(J('sh'+s,'x'),1)],1),('sz'+s,[(J('sh'+s,'z'),z)],1),('el'+s,[(J('el'+s,'x'),1)],.8),('th'+s,[(J('th'+s,'x'),1)],2.5),('tz'+s,[(J('th'+s,'z'),z)],2),('kn'+s,[(J('kn'+s,'x'),1)],1.6)]
        if not hv:L.append(('ey'+s,[(J('el'+s,'y'),z)],1.2))
    L+=[('chx',[(J('chest','x'),1)],1),('chy',[(J('chest','y'),1)],1),('wx',[(J('waist','x'),1)],1.2),('nx',[(J('neck','x'),1)],.6),('hdx',[(J('head','x'),1)],.6),
        ('lean',[(J('hips','x'),1),(J('thR','x'),-1),(J('thL','x'),-1)],1),('tilt',[(J('hips','x'),1),(J('waist','x'),-1),(J('thR','x'),-1),(J('thL','x'),-1)],1.4)]
    if not hv:L+=[('twy',[(J('chest','y'),-1),(J('waist','y'),1)],.35),('twx',[(J('chest','x'),-1),(J('waist','x'),1)],.5)]   # the turn / bend moves from the chest joint to the waist joint: the shoulders keep their direction
    return L
DF=dofs();ND=len(DF);WT=np.array([d[2] for d in DF]);NM=[d[0] for d in DF];AT=np.zeros((ND,48))
for i,d in enumerate(DF):
    for j,s in d[1]:AT[i,j]=s
ARM={n for n in NM if n[:2] in('sh','sz','el','ey')}
def used(P):
    # joints that can part the crossing pairs
    U=set()
    for bt,q in P:
        bs={B[bt].o.B[x] for x in q};fam=set()
        for b in bs:
            if b[:2] in('sh','el','ha'):fam|={n+b[-1] for n in(('sh','sz') if b[:2]=='sh' else ('sh','sz','el') if hv else ('sh','sz','el','ey'))}|{'chx','chy'}
            elif b[:2]=='th':fam|={'th'+b[-1],'tz'+b[-1],'lean','tilt'}
            elif b[:2] in('kn','ft'):fam|={'th'+b[-1],'tz'+b[-1],'kn'+b[-1],'lean'}
            elif b=='chest':fam|={'chx','chy','wx','twy','twx'}
            elif b=='waist':fam|={'wx','tilt','twy','twx'}
            elif b=='hips':fam|={'tilt','wx','twy','twx'}
            elif b in('neck','head'):fam|={'nx','hdx','chx','twx'}
        U|=fam
    U&=set(NM)
    return [i for i,n in enumerate(NM) if n in U]
ACT=None   # bodies being solved (None = all five mass-production units)
def ev(a,Q=None):
    # crossings of one row (both hands for Slabshot, whose moves are mirrored in play)
    tot=0;P=[]
    for bi,b in enumerate(B):
        if ACT is not None and bi not in ACT:continue
        for m in((0,1) if hv and MIRQ else (0,)):
            T=limit(chain(mirror(a) if m else a,hv),g);W=b.pose(T)
            if Q is None:n=b.near(W);r=b.cost(W,n)
            else:r=b.cost(W,Q[(bi,m)][0],Q[(bi,m)][1])
            for q,v in r.items():
                tot+=v**.75
                if m:
                    sw=lambda x:x
                    P.append((bi,q));P.append((bi,tuple(q)))
                else:P.append((bi,q))
    return tot,P
def nearQ(a):
    Q={}
    for bi,b in enumerate(B):
        for m in((0,1) if hv and MIRQ else (0,)):
            W=b.pose(limit(chain(mirror(a) if m else a,hv),g));Q[(bi,m)]=(b.near(W,.7),b.adj)
    return Q
def solve(a,x0):
    f=lambda x,Q=None:ev(a+x@AT,Q)
    global ACT;ACT=None
    x=x0.copy();Q=nearQ(a+x@AT);c,P=f(x,Q)
    if c==0 and not x.any():return x,0
    LAM=60;xr=x0.copy() if PS else 0*x0;J_=lambda c,x:c+LAM*float((WT*(x-xr)**2).sum())   # later passes stay close to the smoothed corrections
    best=J_(c,x);st0,stm=(.08,.02) if PS else (.24,.05);step=st0;it=0;Pm=list(P)
    if hv:Pm+= [(b,tuple(n[:-1]+{'R':'L','L':'R'}[n[-1]] if n[-1] in'RL' else n for n in q)) for b,q in P if 0]
    ACT=({b for b,_ in P} or None) if len(B)>1 else None
    while it<(40 if PS else 26) and c>0:
        it+=1;U=used(P)
        if hv and MIRQ:U=sorted(set(U)|{NM.index(NM[i][:-1]+{'R':'L','L':'R'}[NM[i][-1]]) for i in U if NM[i][-1] in'RL'})
        cand=[]
        for i in U:
            for s in(step,-step):
                y=x.copy();y[i]+=s;cc,pp=f(y,Q);cand.append((J_(cc,y),cc,pp,y))
        cand.sort(key=lambda t:t[0])
        if cand and cand[0][0]<best-.5:
            best,c,P,x=cand[0]
        elif step>stm:step/=2
        elif LAM>4:LAM/=4;step=.16 if PS else .3;best=J_(c,x)
        else:break
        if c==0 and ACT is not None:   # clear on the bodies that crossed: look at the others too
            o_=ACT;ACT=None;c,P2=f(x,Q);ACT=o_
            if c>0:ACT=ACT|{b for b,_ in P2};c,P=f(x,Q);best=J_(c,x);step=st0
        if time.time()-t0>TL:break
    ACT=None
    if len(B)>1:c,P=f(x,Q)
    if c==0 and (x!=xr).any():   # pull back towards the original (or smoothed) pose as far as it stays clear
        for i in np.argsort(-abs(x-xr)):
            dx=x[i]-(xr[i] if PS else 0)
            if dx==0:continue
            lo,hi=0.,1.
            y=x.copy();y[i]-=dx
            if f(y,Q)[0]==0:x=y;continue
            for _ in range(4):
                m=(lo+hi)/2;y=x.copy();y[i]=x[i]-dx*(1-m)
                if f(y,Q)[0]==0:hi=m
                else:lo=m
            x[i]-=dx*(1-min(1,hi+.06))
    return x,c
for c in order:
    fn=D+g+'_'+c+'.json';cl=C[c];R=np.array([limrow(q,g) for q in cl['d']]);n=len(R);MIRQ=not cl.get('loop') and c!='idle'
    st=json.load(open(fn)) if os.path.exists(fn) else {'x':[None]*n,'c':[None]*n,'ps':0}
    if st['ps']>PS:continue
    X=[None if v is None else np.array(v) for v in st['x']];c_=st['c']
    if PS and st['ps']==PS and not st.get('sm')==PS:   # later passes: smooth the corrections over time, then clear what the smoothing brought back
        A=np.array(X);sg=[0,2.,1.4,1.,.7][min(PS,4)];r=int(sg*3);w=np.exp(-.5*(np.arange(-r,r+1)/sg)**2);w/=w.sum();B_=np.zeros_like(A)
        for i in range(n):
            for d,q in zip(range(-r,r+1),w):B_[i]+=q*A[(i+d)%n if cl.get('loop') else min(max(i+d,0),n-1)]
        X=[v for v in B_];c_=[None]*n;st['sm']=PS
    todo=[i for i in range(n) if c_[i] is None]
    # coarse first, then the frames between (started from their neighbours)
    todo.sort(key=lambda i:(i%4!=0,i%2!=0,i))
    for i in todo:
        if time.time()-t0>TL:break
        nb=[X[j%n] if cl.get('loop') else X[j] for j in((i-1,i+1) if i%2 else (i-2,i+2) if i%4 else ()) if (cl.get('loop') or 0<=j<n) and X[j%n] is not None]
        x0=X[i] if PS else sum(nb)/len(nb) if nb else np.zeros(ND)
        X[i],k=solve(R[i],x0);c_[i]=round(float(k),1)
    json.dump({'x':[None if v is None else v.round(4).tolist() for v in X],'c':c_,'ps':PS+(None not in c_),'sm':st.get('sm')},open(fn,'w'))
    if time.time()-t0>TL:break
