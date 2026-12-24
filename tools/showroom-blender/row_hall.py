# Halls inside the row buildings and blocks of map 2 (V360): shared by b260_row.py and b275_blocks.py.
#   light: the in* materials are unlit in the game, so the light of the hall's lamps is worked out here (shadowed, two bounces) and stored in
#   the shade of every corner. lampq() makes a lamp and registers it; bake_hall() replaces the ambient occlusion of the in* corners.
#   parts: sheets cut into cells (sheet), wall insides with openings (hwall), gates, windows, robot furniture. Frame as everywhere: a street
#   wall lies in z = 0, x along it, the street towards -z, the hall towards +z.
import math,json,os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import kit
from kit import MATS,GLOW,OUT,PI,TAU,sign_uv
IN={'inW','inF','inC','inA','inB','inS'};ALB={'inW':.6,'inF':.36,'inC':.3,'inA':.45,'inB':.35,'inS':.5}
LAMPS=[];CFG=dict(k=3.2,amb=.03)
def q4(b,m,P,out):
    vs=[b.bm.verts.new(b.M@Vector(p)) for p in P];f=b._f(vs,m);f.normal_update()
    if f.normal.dot(b.M.to_3x3()@Vector(out))<0:f.normal_flip()
def bx(b,m,w,h,d,x,y,z,f='flrt',c=1e9):
    # box standing on y, centred on x,z, only the faces named (f -z, k +z, l -x, r +x, t top, u bottom); long faces cut into cells of c
    a,e,g,i=x-w/2,x+w/2,z-d/2,z+d/2;y1=y+h
    def cut(p,q):n=max(1,round((q-p)/c));return [p+(q-p)*k/n for k in range(n+1)]
    Y=cut(y,y1) if c<1e8 else [y,y1];X=cut(a,e) if c<1e8 else [a,e];Z=cut(g,i) if c<1e8 else [g,i]
    for p,q in zip(Y,Y[1:]):
        for u,v in zip(X,X[1:]):
            if 'f' in f:q4(b,m,[(u,p,g),(v,p,g),(v,q,g),(u,q,g)],(0,0,-1))
            if 'k' in f:q4(b,m,[(u,p,i),(v,p,i),(v,q,i),(u,q,i)],(0,0,1))
        for u,v in zip(Z,Z[1:]):
            if 'l' in f:q4(b,m,[(a,p,u),(a,p,v),(a,q,v),(a,q,u)],(-1,0,0))
            if 'r' in f:q4(b,m,[(e,p,u),(e,p,v),(e,q,v),(e,q,u)],(1,0,0))
    for u,v in zip(X,X[1:]):
        for s,t in zip(Z,Z[1:]):
            if 't' in f:q4(b,m,[(u,y1,s),(v,y1,s),(v,y1,t),(u,y1,t)],(0,1,0))
            if 'u' in f:q4(b,m,[(u,y,s),(v,y,s),(v,y,t),(u,y,t)],(0,-1,0))
def lampq(b,m,w,d,x,y,z,I=1.,ax='t',th=.06,draw=True,n=None):
    # a lamp: ax 't' = flat under a ceiling at height y, shining down; 'f' = upright on a wall in the plane z (w wide, d high), shining towards -z
    if ax=='t':
        if draw:bx(b,m,w,.06,d,x,y-.06,z,'u')
        nx=n or max(1,round(w/2.5));nz=max(1,round(d/2.5));o=(0,-1,0);P=[(x+w*((i+.5)/nx-.5),y-th-.06,z+d*((j+.5)/nz-.5)) for i in range(nx) for j in range(nz)]
    else:
        if draw:bx(b,m,w,d,th,x,y,z-th/2,'flr' if th>.3 else 'f')
        ny=n or max(1,round(d/2.5));o=(0,0,-1);P=[(x,y+d*(j+.5)/ny,z-th-.06) for j in range(ny)]
    for p in P:LAMPS.append((b.M@Vector(p),(b.M.to_3x3()@Vector(o)).normalized(),I*w*d/len(P)))
def bake_hall(b,seed=5):
    # returns {vertex index: shade} for the corners of in* faces
    bm=b.bm;bm.verts.ensure_lookup_table();bm.faces.ensure_lookup_table();fs=[f for f in bm.faces if MATS[f.material_index]!='glass'];tr=BVHTree.FromPolygons([v.co[:] for v in bm.verts],[[v.index for v in f.verts] for f in fs])
    V=[];P=[];N=[];ix={}
    for v in bm.verts:
        F=[f for f in v.link_faces if MATS[f.material_index] in IN]
        if not F:continue
        n=Vector((0,0,0));c=Vector((0,0,0))
        for f in F:n+=f.normal;c+=f.calc_center_median()
        n.normalize();c/=len(F);d=c-v.co;L=d.length;p=v.co+d*min(.4,.35/max(L,1e-6))+n*.04;ix[v.index]=len(V);V.append(v.index);P.append(p);N.append(n)
    if not V:return {}
    LP=np.array([l[0][:] for l in LAMPS]);LD=np.array([l[1][:] for l in LAMPS]);LI=np.array([l[2] for l in LAMPS]);E=np.zeros(len(V))
    for i,(p,n) in enumerate(zip(P,N)):
        q=np.array(p[:]);d=LP-q;r2=(d*d).sum(1);r=np.sqrt(r2);u=d/r[:,None];cs=u@np.array(n[:]);cl=-(u*LD).sum(1);w=np.where((cs>0)&(cl>0),LI*cs*np.maximum(cl,0)/(r2+.6),0)
        for k in np.nonzero(w>.004)[0]:
            if tr.ray_cast(p,Vector(u[k]),r[k]-.03)[0] is None:E[i]+=w[k]
    # bounces: what a corner sees of the other sheets
    rs=np.random.RandomState(seed);S=28;H=np.full((len(V),S),-1);far=np.zeros(len(V))
    fa=np.array([ALB.get(MATS[f.material_index],0.) for f in fs]);fv=[[ix.get(v.index,-1) for v in f.verts] for f in fs]
    for i,(p,n) in enumerate(zip(P,N)):
        t=n.orthogonal().normalized();s_=n.cross(t);o=rs.rand()
        for k in range(S):
            a=TAU*((k*.618034+o)%1);z=math.sqrt(1-(k+.5)/S);r=math.sqrt(1-z*z);h=tr.ray_cast(p,t*(r*math.cos(a))+s_*(r*math.sin(a))+n*z,60)
            if h[0] is not None:H[i,k]=h[2];far[i]+=min(1,h[3]/4)
            else:far[i]+=.6
    far/=S;T=E.copy()
    for _ in range(3):
        R=np.array([fa[j]*(np.mean([T[q] for q in g if q>=0]) if any(q>=0 for q in g) else 0) for j,g in enumerate(fv)]+[0.]);T=E+R[H].mean(1)*.95
    T=(T+CFG['amb']*far)*(.55+.45*np.clip(far*1.6,0,1))*CFG['k'];T=1-np.exp(-T);print('   hall corners',len(V),'shade mean %.2f'%T.mean(),'max %.2f'%T.max(),'10%% %.2f 90%% %.2f'%tuple(np.percentile(T,(10,90))))
    return {v:T[i] for i,v in enumerate(V)}
_bk=kit._bake
def _bake(bs):
    r=_bk(bs)
    for a in r:a[a<.1]=.62;np.maximum(a,.34,out=a)
    if LAMPS:
        for v,s in bake_hall(bs[0][0]).items():r[0][v]=max(.004,s)**1.25   # _export raises to .8
    return r
kit._bake=_bake
def cells(a,c,g,ext=()):
    # cut a..c into pieces of about g, with cuts at ext
    E=sorted({a,c,*[e for e in ext if a+.01<e<c-.01]});o=[a]
    for p,q in zip(E,E[1:]):n=max(1,round((q-p)/g));o+=[p+(q-p)*k/n for k in range(1,n+1)]
    return o
def sheet(b,m,x0,x1,z0,z1,y,up=1,g=3.4,keep=None,ex=(),ez=()):
    # floor or ceiling in cells; keep(x,z) leaves cells out by their middle
    X=cells(x0,x1,g,ex);Z=cells(z0,z1,g,ez)
    for a,c in zip(X,X[1:]):
        for e,f in zip(Z,Z[1:]):
            if keep and not keep((a+c)/2,(e+f)/2):continue
            q4(b,m,[(a,y,e),(c,y,e),(c,y,f),(a,y,f)],(0,up,0))
def poly(b,m,P,y,up=1,g=3.4):
    # flat convex outline [(x,z)] in cells: clipped grid
    x0,x1=min(p[0] for p in P),max(p[0] for p in P);z0,z1=min(p[1] for p in P),max(p[1] for p in P);A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));sg=1 if A>0 else -1
    X=cells(x0,x1,g);Z=cells(z0,z1,g)
    for a,c in zip(X,X[1:]):
        for e,f in zip(Z,Z[1:]):
            Q=[(a,e),(c,e),(c,f),(a,f)]
            for i in range(len(P)):
                (px,pz),(qx,qz)=P[i],P[(i+1)%len(P)];D=lambda p:sg*((qx-px)*(p[1]-pz)-(qz-pz)*(p[0]-px));O=[]
                for j in range(len(Q)):
                    s,t=Q[j],Q[(j+1)%len(Q)];ds,dt=D(s),D(t)
                    if ds>=-1e-6:O.append(s)
                    if (ds>1e-6)!=(dt>1e-6) and abs(ds-dt)>1e-9 and min(ds,dt)<-1e-6:k=ds/(ds-dt);O.append((s[0]+(t[0]-s[0])*k,s[1]+(t[1]-s[1])*k))
                Q=O
                if len(Q)<3:break
            Q=[q for j,q in enumerate(Q) if math.hypot(q[0]-Q[j-1][0],q[1]-Q[j-1][1])>1e-4]
            if len(Q)>=3:q4(b,m,[(x,y,z) for x,z in Q],(0,up,0))
def hwall(b,x0,x1,y0,y1,z,holes=(),m='inW',g=3.6,foot='inA',fy=1.5):
    # inside of a wall (seen from +z), with openings [x0,x1,y0,y1]; a painted foot up to fy
    X=cells(x0,x1,g,[e for h in holes for e in h[:2]]);Y=cells(y0,y1,g,[e for h in holes for e in h[2:]]+([y0+fy] if foot else []))
    for a,c in zip(X,X[1:]):
        for e,f in zip(Y,Y[1:]):
            u,v=(a+c)/2,(e+f)/2
            if any(h[0]<u<h[1] and h[2]<v<h[3] for h in holes):continue
            q4(b,foot if foot and v<y0+fy else m,[(a,e,z),(c,e,z),(c,f,z),(a,f,z)],(0,0,1))
def reveal(b,x,w,y0,y1,dp,m='inS',foot=False,z0=0.):
    # the sides, head (and foot) of an opening through a wall dp thick
    for s in(-1,1):
        Y=cells(y0,y1,3.2)
        for p,q in zip(Y,Y[1:]):q4(b,m,[(x+s*w/2,p,z0),(x+s*w/2,p,dp),(x+s*w/2,q,dp),(x+s*w/2,q,z0)],(-s,0,0))
    X=cells(x-w/2,x+w/2,3.4)
    for p,q in zip(X,X[1:]):
        q4(b,m,[(p,y1,z0),(q,y1,z0),(q,y1,dp),(p,y1,dp)],(0,-1,0))
        if foot:q4(b,m,[(p,y0,z0),(q,y0,z0),(q,y0,dp),(p,y0,dp)],(0,1,0))
def gate(b,x,w,y0,y1,dp,acc='glowA',post='steel',LO=False,lead=.95):
    # open gate: frame standing out of the wall, lit edge under its head, a sill flush with the floor, the shutter rolled up behind the head
    if LO:
        q4(b,'glowA',[(x-w/2,y0+(y1-y0)*.42,-.12),(x+w/2,y0+(y1-y0)*.42,-.12),(x+w/2,y1,-.12),(x-w/2,y1,-.12)],(0,0,-1));return
    reveal(b,x,w,y0,y1,dp)
    for s in(-1,1):bx(b,post,.45,y1-y0+.45,.55,x+s*(w/2+.18),y0,-.275,'flrt')
    bx(b,post,w,.58,.6,x,y1-.07,-.3,'fut');bx(b,acc,w-.2,.12,.12,x,y1-.19,-.2,'fuk')
    sheet(b,'inF',x-w/2,x+w/2,-lead,dp,y0,g=3.4)
    bx(b,'inS',w+.5,1.,1.1,x,y1+.12,dp+.56,'klrtu',c=3.4)
def windowh(b,x,w,y0,y1,dp,sill=1.3,n=4,glass=True,LO=False,bar=True,m='dark'):
    # shop window into the hall: panelled foot, glazing bars, glass
    if LO:
        q4(b,'glowA',[(x-w/2,y0+(y1-y0)*.42,-.12),(x+w/2,y0+(y1-y0)*.42,-.12),(x+w/2,y1,-.12),(x-w/2,y1,-.12)],(0,0,-1))
        for k in range(1,n):bx(b,m,.35,y1-y0-sill,.1,x-w/2+w*k/n,y0+sill,-.2,'f')
        return
    reveal(b,x,w,y0+sill,y1,dp);bx(b,'gun',w,sill,.3,x,y0,-.02,'ft');bx(b,'steel',w,.16,.5,x,y0+sill,-.05,'fut');q4(b,'inS',[(x-w/2,y0+sill+.02,.2),(x+w/2,y0+sill+.02,.2),(x+w/2,y0+sill+.02,dp),(x-w/2,y0+sill+.02,dp)],(0,1,0))
    for k in range(1,n):bx(b,m,.26,y1-y0-sill-.16,.34,x-w/2+w*k/n,y0+sill+.16,.12,'flr');bx(b,'inS',.26,y1-y0-sill-.16,.02,x-w/2+w*k/n,y0+sill+.16,.31,'k')
    if bar:bx(b,m,w,.24,.24,x,y0+(y1-y0)*.7,.12,'fut')
    if glass:q4(b,'glass',[(x-w/2,y0+sill+.16,.2),(x+w/2,y0+sill+.16,.2),(x+w/2,y1,.2),(x-w/2,y1,.2)],(0,0,-1))
def polybox(P,y0,y1,st=.7):
    # colliders for an outline that does not lie along the axes: strips along x
    x0,x1=min(p[0] for p in P),max(p[0] for p in P);n=max(1,round((x1-x0)/st));o=[]
    for i in range(n):
        x=x0+(x1-x0)*(i+.5)/n;Z=[]
        for j in range(len(P)):
            (a,c),(e,f)=P[j],P[(j+1)%len(P)]
            if (a<=x)!=(e<=x):Z.append(c+(f-c)*(x-a)/(e-a))
        if len(Z)>1:o.append([x,(min(Z)+max(Z))/2,(x1-x0)/n/2,(max(Z)-min(Z))/2,y0,y1])
    return o
# ---- colliders are given in the builder's frame and turned into the model's: right angles only ----
class Col(list):
    def add(s,b,w,d,x,z,y0,y1):
        c=b.M@Vector((x,0,z));e=b.M.to_3x3()@Vector((w/2,0,0));f=b.M.to_3x3()@Vector((0,0,d/2));hx,hz=abs(e.x)+abs(f.x),abs(e.z)+abs(f.z)
        if abs(e.x*f.x)>1e-3 or abs(e.x*e.z)>1e-3:s+=polybox([tuple((b.M@Vector((x+sx*w/2,0,z+sz*d/2)))[k] for k in(0,2)) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))],y0,y1);return
        s.append([c.x,c.z,hx,hz,y0,y1])
# ---- robot furniture (stands on y, its front towards -z unless said) ----
def alcove(b,C,x,z,w,y,h=8.6,d=3.2,first=False,last=True,glow='glowC',end=False):
    # charging alcove: x its middle, z the wall behind it (the hall lies towards -z here); a fin on each side, a lintel, two lit rails
    t=.6
    for s,on in((-1,first),(1,last)):
        if on:bx(b,'inS',t,h,d,x+s*w/2,y,z-d/2,'flr',c=3.2);C.add(b,t,d,x+s*w/2,z-d/2,y,h+y)
    l,r=(t/2 if first else 0),(t/2 if end else 0);bx(b,'inA',w+l+r,1.1,d+.1,x+(r-l)/2,y+h,z-(d+.1)/2,'fut'+('l' if first else '')+('r' if end else ''),c=3.2);C.add(b,w+t,d,x,z-d/2,y+h,y+h+1.1)
    bx(b,'inB',w-t-.3,h-.8,.3,x,y+.4,z-.17,'flrt',c=3.)
    for s in(-1,1):lampq(b,glow,.22,h-2.2,x+s*(w/2-1.1),y+1.2,z-.38,I=1.1,ax='f',th=.1)
    bx(b,'inS',1.5,2.2,.35,x,y+3.4,z-.5,'flrtu');C.add(b,w,.7,x,z-.35,y,y+h)
    bx(b,'inS',w-t-.7,.16,d-.7,x,y,z-(d-.7)/2-.35,'flrt');bx(b,glow,w-t-1.4,.05,.14,x,y+.16,z-d+.55,'ftlr')
def wheel(b,x,y,z,r=1.1,w=.7,ry=0,hub='inS',seg=10,m='inC'):
    # tyre on its rim, its face towards -z
    with b.at((x,y,z),ry):
        O=[(math.cos(TAU*i/seg),math.sin(TAU*i/seg)) for i in range(seg)]
        for i in range(seg):
            (a,c),(e,f)=O[i],O[(i+1)%seg];q4(b,m,[(a*r,c*r,-w/2),(e*r,f*r,-w/2),(e*r,f*r,w/2),(a*r,c*r,w/2)],(a+e,c+f,0))
            q4(b,m,[(a*r,c*r,-w/2),(e*r,f*r,-w/2),(e*r*.62,f*r*.62,-w/2+.06),(a*r*.62,c*r*.62,-w/2+.06)],(0,0,-1))
        q4(b,hub,[(a*r*.62,c*r*.62,-w/2+.06) for a,c in O],(0,0,-1))
        for k in range(5):
            a=TAU*k/5;bx_=[(math.cos(a)*r*.12-math.sin(a)*r*.07*s,math.sin(a)*r*.12+math.cos(a)*r*.07*s) for s in(-1,1)]+[(math.cos(a)*r*.56-math.sin(a)*r*.09*s,math.sin(a)*r*.56+math.cos(a)*r*.09*s) for s in(1,-1)]
            q4(b,m,[(p,q,-w/2+.02) for p,q in bx_],(0,0,-1))
def arm(b,x,y,z,m='inA',k=1.):
    # a robot's forearm with its hand standing on a shelf, front towards -z
    bx(b,m,.85*k,1.35*k,.7*k,x,y,z,'flrt');bx(b,'inC',.5*k,.35*k,.5*k,x,y+1.35*k,z,'flr');bx(b,'inS',.95*k,.55*k,.75*k,x,y+1.7*k,z,'flrtu')
    for s in(-1,1):bx(b,'inC',.24*k,.42*k,.35*k,x+s*.27*k,y+2.25*k,z,'flrt')
def crate(b,x,y,z,w,h,d,m='inB'):
    bx(b,m,w,h,d,x,y,z,'flrt');bx(b,'inS',w*.5,h*.22,.05,x,y+h*.55,z-d/2-.025,'f')
def bench(b,C,x,z,w,y,d=2.2,h=2.6,m='inS'):
    # a steel work block, z = its back
    bx(b,m,w,.35,d,x,y+h-.35,z-d/2,'fklrtu');bx(b,'inC',w-.6,h-.35,d-.6,x,y,z-d/2,'fklr');C.add(b,w,d,x,z-d/2,y,y+h)
def rack(b,C,x,z,w,y,h=8.4,d=1.8,lv=3,fill=None,m='inA'):
    # shelf for parts against a wall (wall at z, front at z-d)
    for s in(-1,1):bx(b,m,.35,h,d,x+s*(w/2-.175),y,z-d/2,'flr',c=4.)
    for k in range(lv+1):
        yy=y+.3+(h-.6)*k/lv;bx(b,'inS',w-.7,.22,d,x,yy,z-d/2,'fut')
        if fill and k<lv:fill(x,yy+.22,z-d/2,w-.7,(h-.6)/lv-.22)
    C.add(b,w,d,x,z-d/2,y,y+h)
def trim16(nm):
    pass
def fitbox(nm,old):
    # the far model's bounding box decides the plan of map 2: its outermost corners are set on exactly the old numbers.
    # old = scale and the outermost stored integers (x0,x1,y1,z0,z1) of the old far model
    p=os.path.join(OUT,nm+'.bin');B=bytearray(open(p,'rb').read());h=json.load(open(os.path.join(OUT,nm+'.json')));S,want=old['s'],old['q'];r=h['s']/S;A=[]
    for m in h['parts'][0]['mats']:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']);A.append(a)
    G=[a[:,:6].copy().view(np.int16).astype(np.int64) for a in A]
    if abs(r-1)>1e-9:G=[np.round(g*r).astype(np.int64) for g in G];h['s']=S;json.dump(h,open(os.path.join(OUT,nm+'.json'),'w'))
    allp=np.concatenate(G);have=[allp[:,0].min(),allp[:,0].max(),allp[:,1].max(),allp[:,2].min(),allp[:,2].max()];mm=S/32767*1000
    print('   ',nm,'box off by mm',[round((a-c)*mm,1) for a,c in zip(have,want)])
    for g in G:
        for ax,lo,q,w in((0,1,have[0],want[0]),(0,0,have[1],want[1]),(1,0,have[2],want[2]),(2,1,have[3],want[3]),(2,0,have[4],want[4])):
            assert abs(q-w)*mm<60 or os.environ.get('LOOSE'),(nm,ax,lo,(q-w)*mm)
            e=g[:,ax]<=max(q,w) if lo else g[:,ax]>=min(q,w);g[e,ax]=w
    for a,g in zip(A,G):a[:,:6]=np.clip(g,-32767,32767).astype(np.int16).view(np.uint8).reshape(-1,6)
    open(p,'wb').write(B)
