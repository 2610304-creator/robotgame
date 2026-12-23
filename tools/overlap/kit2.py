# robot with moving panels: evaluate any clip row -> crossings
from ys import *
M0=json.load(open('/home/user/robotgame/tools/motion-blender/motion.json'))
CF=json.load(open(S+'yld.json'))      # {'speed':{'y':[...],'st':{part:{...}}},'g':...,'mixer':...}
def grp(k):return 'g' if k[0]=='g' else k
def clips(k):
    if k=='mixer':return M0['mixer']
    C=dict(M0['base'])
    if k[0]=='g':C.update(M0.get('base_g',{}))
    return C
def side(n,s):return n+('R' if s>0 else 'L')
def interp(t,x):return float(np.interp(x,[a for a,_ in t],[b for _,b in t]))
MIR={'x':1,'y':-1,'z':-1}
class Bot:
    def __init__(b,k):
        b.k=k;o=b.o=load(k);rest(o);c=CF[grp(k)];b.y=c['y'];b.pn={}
        for n in o.F:b.pn[{'cut50':'legUR','cut43':'legUL','cut51':'legDR','cut44':'legDL'}.get(nm(k,n),nm(k,n)) if k!='speed' else n]=n
        for w in('R','L'):   # wheel stub on the calf goes with the wheel: not part of the calf here
            if k[0]=='g':
                T=o.F['kn'+w];c0=T.mean(1);q=(T[:,:,2].min(1)<-.42)&(abs(c0[:,0])<.25)&(c0[:,1]>-.52)&(c0[:,1]<-.18);o.F['kn'+w]=T[~q]
        for p,st in {**c['st'],**c.get('st1',{}).get(k,{})}.items():   # permanent moves / scales, both sides
            for s in(1,-1):
                n=b.name(p,s)
                if n is None or(s<0 and n==b.name(p,1)):continue
                T=o.F[n].reshape(-1,3);T=T*np.array(st.get('s',[1,1,1]))+np.array(st.get('p',[0,0,0]))*np.array([s,1,1]);o.F[n]=T.reshape(-1,3,3)
        for n in o.F:o.T[n]=tree(o.F[n]);v=o.F[n].reshape(-1,3);o.bb[n]=(v.min(0),v.max(0))
        b.Y={}
        for e in b.y:
            for s in(1,-1):
                if e['p']=='sh':continue
                n=b.name(e['p'],s)
                if n and not(s<0 and n==b.name(e['p'],1)):b.Y.setdefault(n,[]).append((e,s))
        K=sorted(o.F);I=np.eye(4);b.P=[];b.adj=[];b.mount=set()
        L={x:np.eye(4) for x in K}
        for i,x in enumerate(K):
            for y in K[i+1:]:
                if o.B[x]==o.B[y]:
                    if x in b.Y or y in b.Y:
                        if cross(o,x,y,I) or nm(k,x)[:-1]+'|'+nm(k,y)[:-1] in c.get('ok',[]):b.mount.add((x,y))
                        else:b.P.append((x,y))
                elif x in ORD and y in ORD and adj(x,y):b.adj.append((x,y))
                elif any((nm(k,x).startswith(p) and nm(k,y).startswith(q)) or (nm(k,y).startswith(p) and nm(k,x).startswith(q)) for p,q in c.get('okb',[])):pass
                else:b.P.append((x,y))
        R=b.pose({q:np.zeros(3) for q in MBN+['handR','handL']});b.rest={}
        for x,y in b.adj:
            b.rest[(x,y)]=b.outer(R,x,y)
    def name(b,p,s):
        k=b.k
        if k=='speed':m={'part%d'%i:'part%d'%j for i,j in CF['speed']['mir']};return p if s>0 or p not in m else m[p]
        if p in b.pn:return b.pn[p]
        return b.pn.get(side(p,s))
    def pose(b,T,hp=(0,0,0)):
        off=b.o.off;sv={}
        for e in b.y:
            if e['p']!='sh':continue
            for s in(1,-1):
                q=side('sh',s);v=interp(e['t'],T[side(e['b'],s)]['xyz'.index(e['ax'])]*(1 if e['ax']=='x' else s));sv.setdefault(q,off[q].copy());off[q]=off[q]+np.array(e['d'])*v*[s,1,1]
        M=fk(b.o,T,hp,b.k)
        for q,v in sv.items():off[q]=v
        W={}
        for n,B in b.o.B.items():
            X=M[B]
            if n in b.Y:
                Y=np.eye(4)
                for e,s in b.Y[n]:
                    bn_=e['b'] if e['b'] in T else side(e['b'],s);v=interp(e['t'],T[bn_]['xyz'.index(e['ax'])]*(1 if e['ax']=='x' else s))
                    if 'h' in e:h=np.array(e['h'])*[s,1,1];Y=Y@tr(*h)@rx([v if a==e['ra'] else 0 for a in 'xyz'])@tr(*-h)
                    else:Y=tr(*(np.array(e['d'])*v*[s,1,1]))@Y
                X=X@Y
            W[n]=X
        W['_M']=M;return W
    def pair(b,W,x,y):
        F=b.o.F
        if len(F[x])>len(F[y]):x,y=y,x
        r=cross(b.o,x,y,np.linalg.inv(W[y])@W[x]);return r[0] if r else 0
    def outer(b,W,x,y):
        F=b.o.F;c=x if PAR.get(x)==y else y;p=y if c==x else x;r=cross(b.o,c,p,np.linalg.inv(W[p])@W[c],True)
        if not r:return 0
        q=r[1].mean(1)-(np.linalg.inv(W['_M'][p])@W['_M'][c])[:3,3];return int((np.linalg.norm(q,axis=1)>(.46 if b.k=='mixer' else .36)).sum())
    def near(b,W,m=.45):
        # pairs whose boxes come within m of each other
        c={};R=[]
        for n in b.o.F:l,h=b.o.bb[n];c[n]=(W[n][:3,:3]@((l+h)/2)+W[n][:3,3],np.linalg.norm(h-l)/2*b.o.sc)
        for q in b.P:
            (p,r),(s,t)=c[q[0]],c[q[1]]
            if np.dot(p-s,p-s)<(r+t+m)**2:R.append(q)
        return R
    def cost(b,W,P=None,A=None):
        # pairs whose relative place is unchanged since an earlier call are not tested again
        R={};C=b.__dict__.setdefault('C',{});I={}
        if len(C)>400000:C.clear()
        def rel(y,x):
            if y not in I:I[y]=np.linalg.inv(W[y])
            return (I[y]@W[x])[:3]
        for q in(b.P if P is None else P):
            k=(q,(rel(q[1],q[0])*2e4).round().astype(np.int32).tobytes());n=C.get(k)
            if n is None:n=C[k]=b.pair(W,*q)
            if n:R[q]=n
        for q in(b.adj if A is None else A):
            k=(q,(rel(q[1],q[0])*2e4).round().astype(np.int32).tobytes());n=C.get(k)
            if n is None:n=C[k]=b.outer(W,*q)-b.rest[q]*1.15-(115 if q[0]=='chest' and b.k=='mixer' else 110 if q[0]=='hips' else 80)
            if n>0:R[q]=n*.5
        return R
MM=[0,1,2,3,4,10,11,12,13,14,5,6,7,8,9]
def mirror(a):
    o=np.array(a,float).copy()
    for j in range(15):
        s=MM[j]*3;o[j*3]=a[s];o[j*3+1]=-a[s+1];o[j*3+2]=-a[s+2]
    o[45]=-a[45];return o
JL={k:CF[k].get('jl',{}) for k in CF}
def limit(T,g):
    # joint limits, same as jointLim() in the game
    for b,L in JL[g].items():
        for s in((1,-1) if b not in T else (0,)):
            n=b if s==0 else side(b,s)
            for i,l in enumerate(L):
                if l is None:continue
                v=T[n][i]*(s if s and i else 1);T[n][i]=min(max(v,l[0]),l[1])*(s if s and i else 1)
    return T

def limrow(a,g):
    # clip row with the joint limits already applied (what the game shows), so that corrections act at once
    a=np.array(a,float);hv=g=='mixer';T=limit(chain(a,hv),g);o=a.copy();wy=0 if hv else .2;kc=np.array([.86,1-wy-.07,.85]);kw=np.array([.14,wy,.15])
    for b,i in IX.items():
        if b[:2] in('sh','el','th','kn'):o[i:i+3]=T[b]
    i,j,h=IX['chest'],IX['waist'],IX['hips'];c=T['chest']/kc;o[i:i+3]=c;o[j:j+3]=T['waist']-c*kw;o[h+1]=T['hips'][1]-c[1]*.07
    return o
