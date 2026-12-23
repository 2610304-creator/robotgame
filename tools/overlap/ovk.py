# overlap kit: robot pieces in bone space, any pose. load(type) -> body; ov(body, L, pairs) -> crossings
import bpy,json,sys,os,numpy as np
from mathutils.bvhtree import BVHTree
S='/tmp/claude-0/s/332850439474/scratchpad/'
PAR={'waist':'hips','chest':'waist','neck':'chest','head':'neck','shR':'chest','shL':'chest','elR':'shR','elL':'shL','handR':'elR','handL':'elL','thR':'hips','thL':'hips','knR':'thR','knL':'thL','ftR':'knR','ftL':'knL'}
ORD=['hips','waist','chest','neck','head','shR','shL','elR','elL','handR','handL','thR','thL','knR','knL','ftR','ftL']
G='nose floorF cabin rearWin floorM'.split()+[n+s for s in 'RL' for n in 'hood fender wheelF door window quarter trunk floorR wheelR tail'.split()]
M_='cab lampR lampL wind roof backU backL chassis drumR drumL core chute aframe'.split()+[n+s for s in 'RL' for n in 'door fender wheelF tank covF covR wheelM wheelB lbar'.split()]+'cabSR cabSL doorFR doorFL windSR windSL backLSR backLSL backUSR backUSL chxA chxB'.split()
def nm(k,x):
    if not x.startswith('part'):return x
    L=M_ if k=='mixer' else G if k!='speed' else [];i=int(x[4:]);return L[i] if i<len(L) else x.replace('part','cut') if k!='speed' else x
def tree(T):return BVHTree.FromPolygons(T.reshape(-1,3).tolist(),[(i,i+1,i+2) for i in range(0,len(T)*3,3)])
class Body:pass
def load(k,f=None):
    D=json.load(open(f or S+('jN3.json' if k=='mixer' else 'jG2.json' if k in('g4','g5','speed') else 'jG1.json')))[k];L=D[-1];B={n:np.linalg.inv(np.array(m).reshape(4,4).T) for n,m in L['B'].items()};R={};o=Body();o.k=k
    for m in D[:-1]:
        n=m['n'];b=L['PB'][int(n[4:])] if n.startswith('part') else n
        if b not in B or 't' not in m:continue
        X=B[b];R.setdefault(n,[b,[]])[1].append((np.array(m['t']).reshape(-1,3)@X[:3,:3].T+X[:3,3]).reshape(-1,3,3))
    o.F={n:np.concatenate(v[1]) for n,v in R.items()};o.B={n:v[0] for n,v in R.items()};o.T={n:tree(v) for n,v in o.F.items()};o.bb={n:(v.reshape(-1,3).min(0),v.reshape(-1,3).max(0)) for n,v in o.F.items()}
    o.L=L;return o
def frames(k,d='mpN'):
    P=json.load(open(S+d+'/%s.json'%(k if k in('speed','mixer') else 'g1')))
    return [(c,t,{n:np.array(m).reshape(4,4).T for n,m in M.items()}) for c in sorted(P) for t,M in P[c]]
C8=np.array([[i,j,l] for i in(0,1) for j in(0,1) for l in(0,1)])
def adj(a,b):return PAR.get(a)==b or PAR.get(b)==a
def cross(o,a,b,X,full=False):
    # crossings of a (moved by X into b's space) with b: count, centre box (b space)
    lo,hi=o.bb[a];c0=(lo+(hi-lo)*C8)@X[:3,:3].T+X[:3,3];bl,bh=o.bb[b]
    if (c0.min(0)>bh).any() or (c0.max(0)<bl).any():return None
    tr=o.F[a]@X[:3,:3].T+X[:3,3];s=((tr.min(1)<bh)&(tr.max(1)>bl)).all(1)
    if not s.any():return None
    sub=tr[s];h=tree(sub).overlap(o.T[b])
    if not h:return None
    ia=np.array([x[0] for x in h]);ib=np.array([x[1] for x in h]);p=(sub[ia].mean(1)+o.F[b][ib].mean(1))/2
    return (len(h),p.min(0),p.max(0)) if not full else (len(h),sub[ia],o.F[b][ib])
from math import sin,cos,atan2,asin,pi
MBN=['hips','waist','chest','neck','head','shR','elR','thR','knR','ftR','shL','elL','thL','knL','ftL']
IX={b:i*3 for i,b in enumerate(MBN)}
def Rx(e):
    a,b,c=e;ca,sa,cb,sb,cc,sc=cos(a),sin(a),cos(b),sin(b),cos(c),sin(c)
    return np.array([[cb*cc,-cb*sc,sb],[ca*sc+sa*cc*sb,ca*cc-sa*sc*sb,-sa*cb],[sa*sc-ca*cc*sb,sa*cc+ca*sc*sb,ca*cb]])
def euler(R):
    b=asin(max(-1,min(1,R[0,2])));return np.array([atan2(-R[1,2],R[2,2]),b,atan2(-R[0,1],R[0,0])])
def rest(o):
    W={n:np.array(m).reshape(4,4).T for n,m in o.L['B'].items()}
    o.off={b:(np.linalg.inv(W[PAR[b]])@W[b])[:3,3] for b in PAR};o.sc=np.linalg.norm(W['hips'][:3,0])
def chain(a,heavy):
    # clip row (48) -> joint targets as pose() makes them (tw=0): dict bone->euler
    T={b:np.array(a[i:i+3],float) for b,i in IX.items()};c=T['chest'];w=T['waist'];h=T['hips'];wy=0 if heavy else .2
    T['waist']=w+c*[.14,wy,.15];T['hips']=h+[0,c[1]*.07,0];T['chest']=c*[.86,1-wy-.07,.85]
    for s in'RL':T['hand'+s]=np.array([max(-.7,min(.6,T['el'+s][0]*.18)),0,0])
    return T
AK={'base':((-.45,.5),.12),'mixer':((-.3,.1),.1)}
def fk(o,T,hp,k):
    M={};L=AK['mixer' if k=='mixer' else 'base']
    for b in ORD:
        X=np.eye(4);e=T[b]
        if b[:2]=='ft':e=(max(L[0][0],min(L[0][1],e[0])),e[1],max(-L[1],min(L[1],e[2])))
        X[:3,:3]=Rx(e)
        if b=='hips':X[:3,:3]*=o.sc;X[:3,3]=hp
        else:X[:3,3]=o.off[b];X=M[PAR[b]]@X
        M[b]=X
    return M
