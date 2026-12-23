# overlaps of every piece in every frame of a full dump: fchk.py dump.json type i/n  -> S/fc_<dump>_<i>.json
from ovk import *
f,k,q=sys.argv[1:4];i0,n0=map(int,q.split('/'));D=json.load(open(S+f));o=Body();o.k=k;m4=lambda a:np.array(a).reshape(4,4).T
CUT={'part50':'legUR','part43':'legUL','part51':'legDR','part44':'legDL'} if k=='mixer' else {}
N={n:CUT.get(n,nm(k,n)) for n in D['G']};SK={'part8','part9'} if k=='mixer' else set()   # drums: own check (gchk)
o.F={n:np.array(v).reshape(-1,3,3) for n,v in D['G'].items() if n not in SK and len(v)};o.B={n:D['PB'].get(n) or ('chest' if n[:3]=='arm' else 'kn'+n[4:] if n[:4]=='stub' else n) for n in o.F}
o.T={n:tree(v) for n,v in o.F.items()};o.bb={n:(v.reshape(-1,3).min(0),v.reshape(-1,3).max(0)) for n,v in o.F.items()}
FR=D['FR'];BN=[n for n in FR[0][1] if n in PAR or n=='hips'];core=.46 if k=='mixer' else .36
def W_(fr):return {n:m4(m) if m else None for n,m in fr[1].items()}
def pair(W,x,y,full=False):
    if W.get(x) is None or W.get(y) is None:return None
    if len(o.F[x])>len(o.F[y]):x,y=y,x
    return cross(o,x,y,np.linalg.inv(W[y])@W[x],full)
def outer(W,c,p):
    r=cross(o,c,p,np.linalg.inv(W[p])@W[c],True)
    if not r:return 0
    q=r[1].mean(1)-(np.linalg.inv(W[p])@W[c])[:3,3];return int((np.linalg.norm(q,axis=1)>core).sum())
R0=W_(FR[0]);K=sorted(o.F);PR=[];AD=[];rest={};MT=[]
isw=lambda a,b:(a[:3]=='arm' and (b=='chest' or 'heelF' in N[b] or b in('part7','part17'))) or (a[:4]=='stub' and (b[:2]=='kn' or 'heelR' in N[b]))
for a in range(len(K)):
    for b in range(a+1,len(K)):
        x,y=K[a],K[b]
        if x in ORD and y in ORD and adj(x,y):
            c,p=(x,y) if PAR.get(x)==y else (y,x);AD.append((c,p));rest[(c,p)]=outer(R0,c,p)
        elif isw(x,y) or isw(y,x):MT.append((x,y))
        else:
            r=pair(R0,x,y)
            if r:rest[(x,y)]=r[0]
            PR.append((x,y))
C={};O={}
def rel(I,W,y,x):
    if y not in I:I[y]=np.linalg.inv(W[y])
    return ((I[y]@W[x])[:3]*1e4).round().astype(np.int32).tobytes()
for fi in range(1,len(FR)):
    if fi%n0!=i0:continue
    W=W_(FR[fi]);I={};cen={}
    for n in K:
        if W.get(n) is None:continue
        l,h=o.bb[n];s=np.linalg.norm(W[n][:3,:3],axis=0).max();cen[n]=(W[n][:3,:3]@((l+h)/2)+W[n][:3,3],np.linalg.norm(h-l)/2*s)
    for x,y in PR:
        if x not in cen or y not in cen or sum((cen[x][0]-cen[y][0])**2)>(cen[x][1]+cen[y][1])**2:continue
        key=(x,y,rel(I,W,y,x));v=C.get(key)
        if v is None:r=pair(W,x,y);v=C[key]=r[0] if r else 0
        base=rest.get((x,y),0)
        if base and o.B[x]==o.B[y]:v=0 if v<=base*1.5+20 else v
        if v:O.setdefault('%s|%s'%(N[x],N[y]),[]).append([FR[fi][0],v])
    for c,p in AD:
        if c not in cen or p not in cen:continue
        key=(c,p,rel(I,W,p,c));v=C.get(key)
        if v is None:v=C[key]=outer(W,c,p)
        v-=rest[(c,p)]*1.15+(150 if p=='hips' else 110)
        if v>0:O.setdefault('%s|%s'%(N[c],N[p]),[]).append([FR[fi][0],int(v)])
json.dump({'n':len(FR)-1,'rest':{'%s|%s'%(N[a],N[b]):v for (a,b),v in rest.items() if o.B[a]!=o.B[b] and not((a,b) in AD)},'O':O},open(S+'fc_%s_%d.json'%(f[:-5],i0),'w'))
