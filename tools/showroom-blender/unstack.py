# Last step before pack.mjs: faces that lie in the same plane (a trim round a roof, a frame let into a wall) would flicker, so the smaller
# of the two is moved out by a couple of centimetres, together with the corners it shares with the sides of its own solid (no gaps open).
#   python3 unstack.py [--check] [bNN ...]      works on out/*.json + .bin in place; a second run finds nothing left to do
import json,sys,os,glob,numpy as np
from collections import defaultdict
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=os.environ.get('SHOUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')
def comps(n,a,b):
    # connected components of n nodes over the edges a-b
    L=np.arange(n)
    while True:
        m=np.minimum(L[a],L[b]);M=L.copy();np.minimum.at(M,a,m);np.minimum.at(M,b,m);M=M[M]
        if (M==L).all():return L
        L=M
def read(n):
    h=json.load(open(f'{OUT}/{n}.json'));raw=open(f'{OUT}/{n}.bin','rb').read();V=[];I=[];W=[];o=0
    for pi,p in enumerate(h['parts']):
        for mi,m in enumerate(p['mats']):
            V.append(np.frombuffer(raw,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']));I.append(np.frombuffer(raw,np.uint32,m['ni'],m['ib']).reshape(-1,3).astype(np.int64)+o);W.append((pi,mi,o,m['nv'],m['st']));o+=m['nv']
    return h,V,np.concatenate(I),W
def samples(A,B,C):
    # points spread over a triangle, about as far apart as it is wide (at most 1.5 m); their weights on the corners and the area each stands for
    e=[B-A,C-B,A-C];L=[np.linalg.norm(x) for x in e];a2=np.linalg.norm(np.cross(e[0],-e[2]));w=a2/max(L);s=min(max(w*.7,.12),1.5);k=int(min(24,max(2,np.ceil(max(L)/s))))
    u,v=np.meshgrid(np.arange(k),np.arange(k),indexing='ij');u=(u.ravel()+1/3)/k;v=(v.ravel()+1/3)/k;m=u+v<1;u=u[m];v=v[m]
    if len(u)>150:q=np.linspace(0,len(u)-1,150).astype(int);u=u[q];v=v[q]
    return A+np.outer(u,B-A)+np.outer(v,C-A),np.stack([1-u-v,u,v],1),a2/2/len(u)
def bary(p,a,b,c):
    e,f,g=b-a,c-a,p-a;d00,d01,d11,d20,d21=e@e,e@f,f@f,g@e,g@f;q=d00*d11-d01*d01
    if q<1e-12:return None
    v=(d11*d20-d01*d21)/q;w=(d00*d21-d01*d20)/q;return np.array([1-v-w,v,w])
def open_(T,p,n):
    # can the spot be seen: nothing lies flat on it, and it is not inside another solid (the first thing outward would show its back)
    h=T.ray_cast((p+n*.032).tolist(),n.tolist());return h[0] is None or (h[3]>.06 and h[1]@Vector(n)<0)
def run(n,check=False,log=print):
    h,V,I,W=read(n);q=h['s']/32767;push=max(.025,3.2*q);tol=.6*push;N0=sum(w[3] for w in W);Q=np.zeros((N0,3),np.int64);off=np.zeros((N0,3));mat=np.zeros(N0,int);AO=np.zeros(N0);names=[]
    for k,(pi,mi,o,c,st) in enumerate(W):Q[o:o+c]=V[k][:,:6].copy().view(np.int16);AO[o:o+c]=V[k][:,6]/255;off[o:o+c]=h['parts'][pi]['p'];mat[o:o+c]=k;names.append(h['parts'][pi]['mats'][mi]['m'])
    uvm=[w[4]==12 for w in W];part=[w[0] for w in W]  # moving parts are judged on their own: at rest they are not where the game shows them
    # corners: vertices of one material at the same spot
    _,pid=np.unique(np.concatenate([mat[:,None],Q],1),axis=0,return_inverse=True);pid=pid.ravel();P=np.zeros((pid.max()+1,3));P[pid]=Q*q+off
    F=pid[I];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F=F[ok];I=I[ok];FM=mat[I[:,0]];FA=AO[I];moved=np.zeros_like(P);tot=cut=0;stat=defaultdict(float);look=None;own=set()
    for it in range(1 if check else 10):
        X=P+moved;A,B,C=X[F[:,0]],X[F[:,1]],X[F[:,2]];N=np.cross(B-A,C-A);ar=np.linalg.norm(N,axis=1);N/=np.maximum(ar,1e-12)[:,None];ar=ar/2
        if it==0:
            # flat faces: triangles joined over an edge without a bend
            E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);t=np.tile(np.arange(len(F)),3);o=np.lexsort((E[:,1],E[:,0]));E=E[o];t=t[o];s=(E[1:]==E[:-1]).all(1);a,b=t[1:][s],t[:-1][s]
            g=(N[a]*N[b]).sum(1)>.9995;fc=comps(len(F),a[g],b[g])
        alt=2*ar/np.maximum(np.max([np.linalg.norm(B-A,axis=1),np.linalg.norm(C-B,axis=1),np.linalg.norm(A-C,axis=1)],0),1e-9)
        fa=np.bincount(fc,ar,len(F));T=BVHTree.FromPolygons(X.tolist(),F.tolist(),all_triangles=True)
        hit=defaultdict(float)
        # after the first pass only the faces that were moved can meet something new
        for i in np.nonzero((ar>.004)&(np.isin(fc,look) if it else True))[0]:
            S,bw,w=samples(A[i],B[i],C[i]);ni=N[i]
            for p,b0 in zip(S,bw):
                for _,_,j,_ in T.find_nearest_range(p,tol):
                    if fc[j]==fc[i] or ar[j]<=.004 or part[FM[j]]!=part[FM[i]] or abs((p-A[j])@N[j])>=tol:continue
                    # planes that cross at an angle meet in a line and do not flicker; small triangles are let off a little for the rounding of their corners
                    if N[j]@ni<=np.cos(min(.1,max(.012,2.5*q/min(alt[i],alt[j])))):continue
                    if names[FM[i]]==names[FM[j]] and not uvm[FM[i]]:
                        # the same material with the same baked shade: which of the two shows makes no difference
                        b1=bary(p,A[j],B[j],C[j])
                        if b1 is None or abs(b0@FA[i]-b1@FA[j])<.07:continue
                    if open_(T,p,ni):hit[(fc[i],fc[j]) if (fa[fc[i]],fc[i])<(fa[fc[j]],fc[j]) else (fc[j],fc[i])]+=w/2
        big={k:v for k,v in hit.items() if v>.012}
        if it==0:
            for (a,b),v in big.items():stat[tuple(sorted((names[FM[a]],names[FM[b]])))]+=v
        if not big or check:break
        up=set(a for a,_ in big);seen=np.zeros(len(P)+len(up)*400,bool)
        for a in up:
            T_=np.nonzero(fc==a)[0];nn=(N[T_]*ar[T_][:,None]).sum(0);nn/=np.linalg.norm(nn)
            if a not in own:
                # corners shared with a neighbour that faces nearly the same way (a bent wall): the face gets corners of its own, or it would drag the neighbour along
                own.add(a);ids=np.unique(F[T_]);R=np.nonzero(np.isin(F,ids).any(1)&(fc!=a))[0];R=R[(N[R]@nn)>.7]
                sh=np.intersect1d(ids,F[R]) if len(R) else []
                if len(sh):
                    m=np.arange(len(P));m[sh]=len(P)+np.arange(len(sh));F[T_]=m[F[T_]];P=np.concatenate([P,P[sh]]);moved=np.concatenate([moved,moved[sh]]);cut+=1
                    if len(P)>len(seen):seen=np.concatenate([seen,np.zeros(len(P),bool)])
            ids=np.unique(F[T_]);m=ids[~seen[ids]];moved[m]+=nn*push;seen[ids]=True
        tot+=len(up);look=np.array(sorted(up))
    left=sum(big.values()) if (check or it==9) else 0
    if not check and tot:
        X=P+moved;mv=np.abs(moved).max(1)>1e-9;blob=bytearray()
        for k,(pi,mi,o,c,st) in enumerate(W):
            m=h['parts'][pi]['mats'][mi];s=FM==k;vi=I[s].ravel();pi_=F[s].ravel();key,inv=np.unique(np.stack([vi,pi_],1),axis=0,return_inverse=True);v=V[k][key[:,0]-o].copy()
            z=np.where(mv[key[:,1]][:,None],np.round((X[key[:,1]]-off[o])/q),Q[key[:,0]]).clip(-32767,32767).astype(np.int16);v[:,:6]=z.view(np.uint8).reshape(-1,6)
            m['nv']=len(v);m['ni']=len(vi);m['vb']=len(blob);blob+=v.tobytes();m['ib']=len(blob);blob+=inv.ravel().astype(np.uint32).tobytes()
        json.dump(h,open(f'{OUT}/{n}.json','w'));open(f'{OUT}/{n}.bin','wb').write(bytes(blob))
    log(n,'faces',len(F),'moved',tot,'cut',cut,'passes',it+1,'max',round(float(np.linalg.norm(moved,axis=1).max()),3),'left',round(float(left),2),dict(sorted(((' '.join(k),round(float(v),1)) for k,v in stat.items()),key=lambda x:-x[1])[:6]),flush=True)
if __name__=='__main__':
    a=sys.argv[1:];chk='--check' in a;a=[x for x in a if x!='--check'] or sorted(os.path.basename(f)[:-5] for f in glob.glob(OUT+'/b*.json'))
    for n in a:run(n,chk)
