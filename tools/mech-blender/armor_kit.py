# Kit for the robots' outer armour: plates of any outline cut from a curved skin (car-panel surfaces), stacked in layers with real gaps,
# rolled edges, louvres and metal flanges. Outlines are 2D polygons on the skin (shapely), triangulated in Blender's constrained Delaunay.
# Faces with a tone >= 32 are paint (the robot's own colour), 40 is light; everything else uses the mechanics' palette.
import shapely,shapely.geometry as sg,shapely.affinity as sa
from mech_kit import *
from mathutils.geometry import delaunay_2d_cdt
PNT,PN2,GLW=32,33,40
def mono(*P):
    # monotone cubic through (x, y) points, vectorised
    P=np.array(sorted(P),float);x,y=P[:,0],P[:,1];h=np.diff(x);d=np.diff(y)/h;m=np.zeros(len(x));m[0]=d[0];m[-1]=d[-1]
    for i in range(1,len(x)-1):m[i]=0 if d[i-1]*d[i]<=0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])
    def f(q):
        q=np.clip(np.asarray(q,float),x[0],x[-1]);i=np.clip(np.searchsorted(x,q)-1,0,len(x)-2);t=(q-x[i])/h[i]
        return y[i]*(1+2*t)*(1-t)**2+h[i]*m[i]*t*(1-t)**2+y[i+1]*t*t*(3-2*t)+h[i]*m[i+1]*t*t*(t-1)
    return f
def line(*P):
    P=np.array(sorted(P),float);return lambda q:np.interp(q,P[:,0],P[:,1])
def curve(P,n=400):
    # smooth curve through 2D/3D points, by arc length: returns (length, function of the distance along it)
    P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);C=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,40,endpoint=False)[:,None];a,b,c,d=Q[i-1:i+3];C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    C=np.vstack(C+[P[-1:]]);L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])
    return L[-1],lambda s:np.stack([np.interp(s,L,C[:,k]) for k in range(C.shape[1])],-1)
class Skin:
    # surface sampled on a dense grid; f(S,T) -> (...,3) for arrays, both parameters roughly in metres; out: a point behind the surface
    def __init__(s,f,sr,tr,out,n=(420,260)):
        s.out=out;s.s0,s.s1=sr;s.t0,s.t1=tr;s.n=n;S,T=np.meshgrid(np.linspace(*sr,n[0]),np.linspace(*tr,n[1]),indexing='ij');s.G=f(S,T)
        a=np.gradient(s.G,axis=0);b=np.gradient(s.G,axis=1);N=np.cross(a,b);N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-12);c=s.G[n[0]//2,n[1]//2]-np.asarray(out,float)
        s.flip=(N[n[0]//2,n[1]//2]@c)<0;s.N=-N if s.flip else N;s.A=a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12);s.B=b/np.maximum(np.linalg.norm(b,axis=-1,keepdims=True),1e-12)
    def _s(s,F,x,t):
        x=np.clip((np.asarray(x,float)-s.s0)/(s.s1-s.s0),0,1)*(s.n[0]-1);t=np.clip((np.asarray(t,float)-s.t0)/(s.t1-s.t0),0,1)*(s.n[1]-1);i=np.minimum(x.astype(int),s.n[0]-2);j=np.minimum(t.astype(int),s.n[1]-2);u=(x-i)[...,None];v=(t-j)[...,None]
        return (F[i,j]*(1-u)+F[i+1,j]*u)*(1-v)+(F[i,j+1]*(1-u)+F[i+1,j+1]*u)*v
    def nor(s,x,t):n=s._s(s.N,x,t);return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12)
    def pt(s,x,t,h=0):return s._s(s.G,x,t)+s.nor(x,t)*np.asarray(h,float)[...,None]
def facet(S,step=None,sym=True,ks=None,kt=None):
    # the same skin as a folded sheet: flat facets between straight folds. The folds lie where the skin has turned by another `step` degrees
    # (sideways symmetric to the middle, a flat facet in front), or at the given parameters ks / kt
    if hasattr(S,'crease'):return S
    n0,n1=S.n;sx,st=step or getattr(S,'step',(34.,34.))
    def turn(N):a=np.degrees(np.arccos(np.clip((N[1:]*N[:-1]).sum(-1),-1,1)));return np.concatenate([[0],np.cumsum(a)])
    def knots(c,x,mid,step):
        # c: turning along x; folds so that each facet stands for the same share of it
        t=c[-1]
        if mid is None:m=max(1,int(round(t/step)));q=(np.arange(m)+.5)*t/m if m>1 else np.array([t/2])
        else:
            a=t-mid;m=max(1,int(round(a/step)));w=a/(m+.5) if m else a;r=mid+w*(np.arange(m)+.5);q=np.concatenate([2*mid-r[::-1],r])
        return [float(np.interp(v,c+np.arange(len(c))*1e-9,x)) for v in q]
    xs=np.linspace(S.s0,S.s1,n0);xt=np.linspace(S.t0,S.t1,n1)
    if ks is None:
        j=n1//2;c=turn(S.N[:,j]);ks=knots(c,xs,c[n0//2] if sym else None,sx) if c[-1]>12 else []
    if kt is None:
        c=max((turn(S.N[i]) for i in (n0//2,int(n0*.35))),key=lambda c:c[-1]);kt=knots(c,xt,None,st) if c[-1]>12 else []
    A=np.array(sorted({S.s0,S.s1,*ks}));B=np.array(sorted({S.t0,S.t1,*kt}));G=S._s(S.G,*np.meshgrid(A,B,indexing='ij'))
    # the folds stand a little proud of the skin and the facets' middles as much below it, so the part keeps its size
    gx,gt=np.meshgrid((A[1:]+A[:-1])/2,(B[1:]+B[:-1])/2,indexing='ij');m=(G[1:,1:]+G[:-1,1:]+G[1:,:-1]+G[:-1,:-1])/4;sag=np.maximum(((S._s(S.G,gx,gt)-m)*S.nor(gx,gt)).sum(-1),0)
    sg4=np.pad(sag,1,mode='edge');sg4=(sg4[1:,1:]+sg4[:-1,1:]+sg4[1:,:-1]+sg4[:-1,:-1])/4;G=G+S.nor(*np.meshgrid(A,B,indexing='ij'))*(sg4*.5)[...,None]
    def f(X,T):
        i=np.clip(np.searchsorted(A,X,side='right')-1,0,len(A)-2);j=np.clip(np.searchsorted(B,T,side='right')-1,0,len(B)-2);u=((X-A[i])/(A[i+1]-A[i]))[...,None];v=((T-B[j])/(B[j+1]-B[j]))[...,None]
        return (G[i,j]*(1-u)+G[i+1,j]*u)*(1-v)+(G[i,j+1]*(1-u)+G[i+1,j+1]*u)*v
    K=Skin(f,(S.s0,S.s1),(S.t0,S.t1),S.out,n=(700,420));K.crease=[[(k,S.t0-1),(k,S.t1+1)] for k in ks]+[[(S.s0-1,k),(S.s1+1,k)] for k in kt]
    for k in ('len','m','ref'):
        if hasattr(S,k):setattr(K,k,getattr(S,k))
    return K
def around(rows,n=3.2,smax=None,keel=0.,kw=.12,ks=0.):
    # skin round an upright limb: rows (y, half width, half depth, x offset, z offset); s runs from the front (0) towards +x, all the way round; n: 2 = ellipse, larger = boxier
    R=[tuple(r)+(0,)*(5-len(r)) for r in rows];F=[mono(*[(r[0],r[k]) for r in R]) for k in (1,2,3,4)];y0,y1=min(r[0] for r in R),max(r[0] for r in R);q=np.linspace(-math.pi,math.pi,721)
    def outline(a,b):
        x=np.sign(np.sin(q))*np.abs(np.sin(q))**(2/n)*a;z=np.sign(np.cos(q))*np.abs(np.cos(q))**(2/n)*b;L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(z)))]);return x,z,L-L[360]
    ym=(y0+y1)/2;ref=outline(float(F[0](ym)),float(F[1](ym)))[2][-1];smax=smax or ref
    def f(S,T):
        P=np.zeros(S.shape+(3,))
        for j in range(S.shape[1]):
            y=T[0,j];x,z,L=outline(float(F[0](y)),float(F[1](y)));t=S[:,j]*L[-1]/ref;px=np.interp(t,L,x);pz=np.interp(t,L,z)
            if keel:pz=pz+keel*np.maximum(0,1-np.abs(S[:,j]-ks)/kw)**1.25*np.minimum(1,np.minimum(y-y0,y1-y)/(y1-y0)*4)
            P[:,j]=np.stack([px+F[2](y),np.full_like(px,y),pz+F[3](y)],-1)
        return P
    k=Skin(f,(-smax,smax),(y0,y1),(float(F[2](ym)),ym,float(F[3](ym))));k.ref=ref;return k
def poly(P):return P if isinstance(P,sg.base.BaseGeometry) else sg.Polygon(P)
def spl(P,n=8,closed=False):
    # smooth line through points
    Q=[tuple(p) for p in P];Q=[Q[-1]]+Q+[Q[0],Q[1]] if closed else [tuple(2*np.array(Q[0])-np.array(Q[1]))]+Q+[tuple(2*np.array(Q[-1])-np.array(Q[-2]))];Q=np.array(Q,float);C=[]
    for i in range(1,len(Q)-2):
        for k in range(n):t=k/n;a,b,c,d=Q[i-1:i+3];C.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return C if closed else C+[tuple(Q[-2])]
def soft(P,r,q=1):   # corners cut off straight
    # rounded corners, outer and inner
    if r<=0:return P
    A=P.buffer(-r,quad_segs=q,join_style='mitre').buffer(r,quad_segs=q)
    if A.is_empty:return P
    B=A.buffer(r*.6,quad_segs=q).buffer(-r*.6,quad_segs=q,join_style='mitre');return B if not B.is_empty else A
def parts(P):
    if P.is_empty:return []
    return [g for g in (P.geoms if hasattr(P,'geoms') else [P]) if g.geom_type=='Polygon' and g.area>2e-4]
def _ring(c,g):
    # ring without its closing point, long edges divided, near-doubles dropped
    c=np.array(c.coords)[:-1];R=[]
    for i in range(len(c)):
        a,b=c[i],c[(i+1)%len(c)];l=np.linalg.norm(b-a)
        if l<1.2e-3:continue
        m=max(1,int(math.ceil(l/g)));R+=[a+(b-a)*k/m for k in range(m)]
    return R
def _node(P,crease):
    if not crease:return P
    L=sg.MultiLineString([sg.LineString(c) for c in crease])
    def f(r):
        r=sg.LineString(r.coords);x=r.intersection(L);x=[p for g in (x.geoms if hasattr(x,'geoms') else [x]) if not g.is_empty for p in ([g] if g.geom_type=='Point' else [sg.Point(c) for c in g.coords])]
        d=sorted({round(r.project(p),6):(p.x,p.y) for p in x}.items());C=[(r.project(sg.Point(c)) if k else 0.,c) for k,c in enumerate(list(r.coords)[:-1])];a=0.;o=[]
        for k,c in enumerate(list(r.coords)[:-1]):o.append((a,c));a+=math.dist(c,r.coords[k+1])
        for t,c in d:
            if min(abs(t-q) for q,_ in o)>2e-4 and abs(t-a)>2e-4:o.append((t,c))
        return [c for _,c in sorted(o)]
    return sg.Polygon(f(P.exterior),[f(q) for q in P.interiors])
def solid(M,S,P,h,t,pal,e=.008,crown=0.,cw=.07,gs=.075,lift=None,crease=(),back=False):
    # one closed plate: P outline (polygon with holes) on skin S, top h above the skin, side walls t deep, edge rolled over e, crown: rise of the middle, lift(s,t): extra height
    if HARD:
        S=S if hasattr(S,'crease') else S.__dict__.setdefault('_f',facet(S));crown=0;crease=list(crease)+[c for c in S.crease if c not in crease]
    if not M.fine:e=0;crown=0;gs*=2.2;crease=()
    P=sg.polygon.orient(P.simplify(.0012 if M.fine else .012),1.)
    if P.is_empty or P.geom_type!='Polygon':return
    V2=[];E=[];O={};B=P.boundary
    def ring(R,mark):
        k=len(V2);n=len(R)
        for i,p in enumerate(R):
            V2.append(Vector(p));E.append((k+i,k+(i+1)%n))
            if mark:
                a=R[i-1];b=R[(i+1)%n];u=nrm(np.append(p-a,0))+nrm(np.append(b-p,0));O[(round(p[0],5),round(p[1],5))]=nrm(np.array([u[1],-u[0]]))
    P=_node(P,crease)
    Rg=[_ring(r,gs) for r in [P.exterior]+list(P.interiors)];Rg=[r for r in Rg if len(r)>2]
    if not Rg:return
    for r in Rg:ring(r,True)
    if e:
        for q in [_node(z,crease) for z in parts(P.buffer(-e,join_style='mitre',mitre_limit=2))]:
            for r in [q.exterior]+list(q.interiors):
                r=_ring(r,gs)
                if len(r)>2:ring(r,False)
    x0,y0,x1,y1=P.bounds;I=P.buffer(-max(e*1.6,gs*.35));X=[]
    if not I.is_empty:
        nx=max(1,int((x1-x0)/gs));ny=max(1,int((y1-y0)/(gs*1.35)))
        gx,gy=np.meshgrid(x0+(np.arange(nx)+.5)*(x1-x0)/nx,y0+(np.arange(ny)+.5)*(y1-y0)/ny);gx=gx+(np.arange(ny)[:,None]%2-.5)*.5*(x1-x0)/nx;gx,gy=gx.ravel(),gy.ravel();ok=shapely.contains_xy(I,gx,gy);X=[Vector((a,b)) for a,b in zip(gx[ok],gy[ok])]
    V2+=X
    for c in crease:
        for l in (lambda q:q.geoms if hasattr(q,'geoms') else [q])(sg.LineString(c).segmentize(gs).intersection(P.buffer(-e*1.02))):
            if l.geom_type!='LineString' or l.is_empty:continue
            c_=list(l.coords);k=len(V2);V2+=[Vector(p) for p in c_];E+=[(k+i,k+i+1) for i in range(len(c_)-1)]
    vo,_,fo,ov,_,_=delaunay_2d_cdt(V2,E,[],0,1e-5);Q=np.array([v[:] for v in vo]);F=np.array([tuple(f) for f in fo if len(f)==3]);c=Q[F].mean(1);F=F[shapely.contains_xy(P,c[:,0],c[:,1])]
    if not len(F):return
    a=Q[F];F=np.where(((a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0])>0)[:,None],F,F[:,::-1])
    D=shapely.distance(shapely.points(Q),B)
    def H(q,d):
        r=np.full(len(q),float(h))+(np.where(d<e*.5,-e,0) if e else 0)
        if crown:z=np.clip(d/cw,0,1);r=r+crown*z*(2-z)
        if lift is not None:r=r+lift(q[:,0],q[:,1])
        return r
    def surf(q):return S.pt(q[:,0],q[:,1],H(q,shapely.distance(shapely.points(q),B)))
    W=S.pt(Q[:,0],Q[:,1],H(Q,D));bd=D<1e-6;NN=S.nor(Q[:,0],Q[:,1]);inner=~bd
    def normal(q):
        k=2e-3;a=surf(q+[k,0])-surf(q-[k,0]);b=surf(q+[0,k])-surf(q-[0,k]);n=np.cross(a,b);n=-n if S.flip else n;return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    if (crown or lift is not None) and inner.any():
        i2=inner&(D>e*1.3) if e else inner;n=normal(Q[i2]);NN[i2]=n
    o3=np.zeros_like(NN)
    for i in np.where(bd)[0]:
        k=(round(Q[i,0],5),round(Q[i,1],5));o=O.get(k)
        if o is None:j=min(O,key=lambda z:(z[0]-Q[i,0])**2+(z[1]-Q[i,1])**2);o=O[j]
        a=S._s(S.A,Q[i,0],Q[i,1]);b=S._s(S.B,Q[i,0],Q[i,1]);o3[i]=nrm(a*o[0]+b*o[1])
    TN=NN.copy()
    if e:TN[bd]=(lambda n:n/np.linalg.norm(n,axis=1,keepdims=True))(NN[bd]*.5+o3[bd]*.85)
    fl=S.flip;tri=W[F];nr=TN[F]
    if crease and M.fine:
        L=sg.MultiLineString([sg.LineString(c) for c in crease]);on=shapely.distance(shapely.points(Q),L)<1e-4;c=Q[F].mean(1)
        sg_=np.array([(q[i],q[i+1]) for q in crease for i in range(len(q)-1)],float)
        def side(p,c):   # unit step off the fold, to the side the facet lies on
            a=sg_[:,0];d=sg_[:,1]-a;l=(d**2).sum(1);t=np.clip(((p[:,None]-a)*d).sum(2)/l,0,1);j=np.argmin(((p[:,None]-a-d*t[...,None])**2).sum(2),1);u=d[j]/np.sqrt(l[j])[:,None];n=np.stack([-u[:,1],u[:,0]],1);return n*np.sign(((c-p)*n).sum(1))[:,None]
        for k in range(3):
            i=on[F[:,k]]&~bd[F[:,k]]
            if i.any():p=Q[F[i,k]];p=p+side(p,c[i])*max(.006,1.6*(S.s1-S.s0)/S.n[0]);nr[i,k]=normal(p) if crown or lift is not None else S.nor(p[:,0],p[:,1])
    if HARD and M.fine and lift is None:   # flat faces: a corner next to a fold that took the neighbour's direction gets its own face's (it showed as a thin scratch)
        g=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);l=np.linalg.norm(g,axis=1);w=np.linalg.norm(tri-np.roll(tri,1,1),axis=2).max(1);g=g/np.maximum(l,1e-12)[:,None]*(-1 if fl else 1);q=~bd[F]
        bad=q&((nr*g[:,None]).sum(2)<.9976)&(l>.0015*w)[:,None]&(q.all(1))[:,None];nr[bad]=np.repeat(g[:,None],3,1)[bad]
    T=[tri];N=[nr];ed={};Ed=[bd[F].astype(float)]   # Ed: 1 on the rolled rim, 0 on the plate's face and at the foot of its side
    for f in F:
        for i in range(3):
            a,b=f[i],f[(i+1)%3]
            if (b,a) in ed:del ed[(b,a)]
            else:ed[(a,b)]=1
    ed=[(a,b) for a,b in ed];a=np.array([x for x,_ in ed]);b=np.array([y for _,y in ed]);lo=W-NN*max(t-e,.002)
    wa=[np.stack([W[a],lo[a],lo[b]],1),np.stack([W[a],lo[b],W[b]],1)];sn=o3 if not e else (lambda n:n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9))(NN*.5+o3*.85)
    T+=wa;N+=[np.stack([sn[a],o3[a],o3[b]],1),np.stack([sn[a],o3[b],sn[b]],1)]
    Ed+=[np.tile([1.,0.,0.],(len(a),1)),np.tile([1.,0.,1.],(len(a),1))]
    if not e:Ed=[0*x for x in Ed]   # no rolled rim (light version)
    if back:T.append((lo[F])[:,::-1]);N.append((-NN[F])[:,::-1]);Ed.append(np.zeros((len(F),3)))
    T=np.concatenate(T);N=np.concatenate(N);Ed=np.concatenate(Ed)
    if fl:T=T[:,::-1];N=N[:,::-1];Ed=Ed[:,::-1]
    l=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1);ok=l>1e-9;T=T[ok]@M.M[:3,:3].T+M.M[:3,3];N=N[ok]@M.M[:3,:3].T;Ed=Ed[ok]
    if np.linalg.det(M.M[:3,:3])<0:T=T[:,::-1];N=N[:,::-1];Ed=Ed[:,::-1]
    M.E[len(M.T)]=Ed;M.T.append(T);M.N.append(N);M.C+=[pal]*len(T)
def cutline(c,g):return sg.LineString(c).buffer(g/2,cap_style='flat',join_style='mitre',mitre_limit=3)
def plate(M,S,P,h,t,pal=PNT,e=.009,r=.025,cuts=(),g=.013,holes=(),crown=0.,cw=.07,gs=.075,lift=None,crease=(),back=False,r2=.007):
    # plate with rounded corners, split along the cut lines, with openings
    P=soft(poly(P),r if M.fine else 0)
    if M.fine:
        for c in cuts:P=P.difference(cutline(c,g))
        for q in holes:P=P.difference(poly(q))
    for q in parts(P):
        if M.fine and cuts:q=max(parts(soft(q,r2)) or [q],key=lambda z:z.area)
        solid(M,S,q,h,t,pal,e,crown,cw,gs,lift,crease,back)
    return P
def armor(M,S,P,h=.03,pal=PNT,cuts=(),g=.013,vents=(),flange=.013,fp=GUN,step=.02,deep=.05,e=.009,r=.028,crown=.006,cw=.08,crease=(),back=False,gs=.075,slots=(),lights=(),hole=None):
    # painted plate on a slightly larger metal under-plate that shows as a rim round it and at the bottom of every gap
    Q=soft(poly(P),r if M.fine else 0);holes=[v[0] for v in vents]+list(slots)+list(lights)
    if M.fine:
        F=Q.buffer(flange,quad_segs=2);plate(M,S,F if hole is None else F.difference(hole),h-step,deep,fp,.005,0,gs=gs,back=back)
        plate(M,S,Q,h,step+.004,pal,e,0,cuts,g,holes,crown,cw,gs,crease=crease)
        for v,n,a in vents:louvre(M,S,v,n,a,h)
        for l in lights:solid(M,S,soft(poly(l),.004).buffer(-.003),h-.006,.016,GLW,.002)
    else:plate(M,S,Q.buffer(flange*.6) if hole is None else Q.difference(hole),h,deep+step,pal,0,0,gs=gs,back=back)
    return Q
def louvre(M,S,V_,n,ang,h,pal=GRA,depth=.017):
    # n slanted blades across an opening; ang: direction of the blades in the skin's plane (degrees)
    if not M.fine:return
    V_=poly(V_);c=V_.centroid;R=sa.rotate(V_,-ang,origin=c);x0,y0,x1,y1=R.bounds;w=(y1-y0)/n;q=math.radians(ang)
    for i in range(n):
        a=y0+w*(i+.12);b=y0+w*(i+.84);B=sa.rotate(R.buffer(-.003).intersection(sg.box(x0-1,a,x1+1,b)),ang,origin=c)
        def lift(s,t,a=a,b=b):v=-(s-c.x)*math.sin(q)+(t-c.y)*math.cos(q)+c.y;return (np.clip((v-a)/(b-a),0,1)-1)*depth*.62
        for p in parts(B):solid(M,S,p,h-.003,.014,pal,.0025,gs=.12,lift=lift)
def slot(c,l,w,ang=0):
    # round-ended slot
    q=math.radians(ang);d=(math.cos(q)*(l-w)/2,math.sin(q)*(l-w)/2);return sg.LineString([(c[0]-d[0],c[1]-d[1]),(c[0]+d[0],c[1]+d[1])]).buffer(w/2,quad_segs=3)
def slots(c,l,w,n,gap,ang=0,shift=0.,grow=0.):
    # a row of parallel slots
    q=math.radians(ang);r=[]
    for i in range(n):k=i-(n-1)/2;r.append(slot((c[0]-math.sin(q)*k*gap+math.cos(q)*k*shift,c[1]+math.cos(q)*k*gap+math.sin(q)*k*shift),l+k*grow,w,ang))
    return r
def band(M,S,P,line,w,h,pal=STL,t=.02,e=.004):
    # metal strip along a line, kept inside P
    q=sg.LineString(line).buffer(w/2,cap_style='flat',join_style='round');q=q.intersection(P) if P is not None else q
    for p in parts(q):solid(M,S,soft(p,min(.3*w,.006)) if M.fine else p,h,t,pal,e if w>3*e else w*.25)
def bow(P,b=.03,n=4):
    # polygon whose edges are slightly curved (b: rise as a fraction of the edge's length, one value or one per edge, + = outwards); corners stay crisp
    P=[tuple(p) for p in P];A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));sg_=1 if A>0 else -1;R=[]
    for i,p in enumerate(P):
        q=P[(i+1)%len(P)];d=np.subtract(q,p);k=(b[i%len(b)] if isinstance(b,(list,tuple)) else b)*sg_;o=np.array([d[1],-d[0]]);R.append(p)
        if k and not HARD:R+=[tuple(np.add(p,d*t)+o*k*4*t*(1-t)) for t in np.linspace(0,1,n+1)[1:-1]]
    return R
def stack(M,S,P,h=.03,top=.05,inset=.03,dh=.012,**k):
    # armour with a second painted layer on top, inset from its outline: a stepped car panel
    Q=armor(M,S,P,h,**k)
    if M.fine:plate(M,S,Q.buffer(-inset,join_style='mitre'),h+dh,dh+.006,k.get('pal',PNT),.006,.01)
    return Q
def uv(S,P):
    # skin coordinates of the surface points nearest to the given 3D points
    return [(lambda i:(S.s0+(S.s1-S.s0)*i[0]/(S.n[0]-1),S.t0+(S.t1-S.t0)*i[1]/(S.n[1]-1)))(np.unravel_index(np.argmin(((S.G-np.asarray(p,float))**2).sum(-1)),S.G.shape[:2])) for p in P]
def loaf(prof,c,a,n=3.2,lim=.985,folds=None,xs=(.40,.86)):
    # folds: where the profile is bent (z, y; the shell is flat in between), xs: the folds along it, as parts of the half width: top plane, shoulder plane, side
    # head shell: a profile (z, y) from the brow over the crown to the nape, drawn in to an ear on each side (c: ear axis z, y; a: half width); s runs sideways from the middle, t along the profile
    L,f=curve(prof);c=np.array(c,float);q=np.linspace(-math.pi/2,math.pi/2,721);X=np.sign(np.sin(q))*np.abs(np.sin(q))**(2/n)*a;r=np.abs(np.cos(q))**(2/n);R=float(np.linalg.norm(f(np.linspace(0,L,60))-c,axis=1).mean())
    l=np.concatenate([[0],np.cumsum(np.hypot(np.diff(X),np.diff(r)*R))]);l-=l[360];m=l[-1]*lim
    def g(S,T):
        P=np.zeros(S.shape+(3,))
        for j in range(S.shape[1]):p=f(np.array([T[0,j]]))[0];k=np.interp(S[:,j],l,r);P[:,j]=np.stack([np.interp(S[:,j],l,X),c[1]+k*(p[1]-c[1]),c[0]+k*(p[0]-c[0])],-1)
        return P
    K=Skin(g,(-m,m),(0,L),(0,c[1],c[0]));K.len=L;K.m=m;K.step=(48.,46.)
    if HARD and folds:
        q=np.linspace(0,L,4000);p=f(q);h=[float(np.interp(x*a,X[360:],l[360:])) for x in xs];return facet(K,ks=[-x for x in h[::-1]]+h,kt=sorted(float(q[np.argmin(((p-np.array(k))**2).sum(1))]) for k in folds))
    return K   # helmets: a few large planes
# ---------------- hard-surface plates: whole, folded sheets of flat facets; no seams inside a plate ----------------
def hub(M,p,ax,r,d,pal=STL,core=GRA):
    # turned joint cover: stepped ring round a sunk hub
    p=np.asarray(p,float);a=np.asarray(ax,float);M.turn(p,p+a*.1,[(0,r,GUN),(d*.55,r,pal),(d*.80,r*.90,pal),(d*.80,r*.74,DRK),(d*.45,r*.70,DRK),(d*.45,r*.46,core),(d*.90,r*.40,core),(d,r*.30,core)],28,.004)
class Fold(Skin):   # (HARD: every corner and every cross-section in between is a straight fold)
    # body sheet like a car panel: cross-sections (y, [(x, z), ...]) from top to bottom with the same number of corners; the surface bends smoothly round the corners, only the ones in hard stay sharp
    # (character lines). plates are drawn in (u, y): u = corner number (fractions in between), so an edge at a constant u follows the taper
    def __init__(K,secs,hard=(),out=None,r=.5):
        Y=np.array([a for a,_ in secs],float);A=np.array([b for _,b in secs],float);o=np.argsort(Y);Y=Y[o];A=A[o];n=A.shape[1];ym=(Y[0]+Y[-1])/2
        G=[[(line if HARD else mono)(*zip(Y,A[:,i,k])) if len(Y)>1 else None for k in (0,1)] for i in range(n)]
        def sec(u,y):
            C=np.stack([np.stack([G[i][k](y) for k in (0,1)],-1) for i in range(n)]);L=lambda q:(lambda i,w:C[i,np.arange(len(q))]*(1-w)[:,None]+C[i+1,np.arange(len(q))]*w[:,None])(np.minimum(q.astype(int),n-2),q-np.minimum(q.astype(int),n-2))
            r_=0 if HARD else r;c=np.clip(np.round(u),0,n-1);R=np.where((c<.5)|(c>n-1.5)|np.isin(c,hard),0,r_);d=u-c;b=np.abs(d)<R;p=L(u)
            if b.any():
                t=(d+R)[b]/(2*R[b]);ci=c[b].astype(int);i=np.where(b)[0];C2=C[:,i];LL=lambda q:(lambda k,w:C2[k,np.arange(len(q))]*(1-w)[:,None]+C2[k+1,np.arange(len(q))]*w[:,None])(np.minimum(q.astype(int),n-2),q-np.minimum(q.astype(int),n-2))
                p[b]=((1-t)**2)[:,None]*LL(ci-R[b])+(2*t*(1-t))[:,None]*C2[ci,np.arange(len(ci))]+(t*t)[:,None]*LL(ci+R[b])
            return p
        q=np.linspace(0,n-1,1200);m=sec(q,np.full(1200,ym));K.us=q;K.cs=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(m,axis=0),axis=1))])
        def f(S_,T):
            u=np.interp(S_,K.cs,q);p=np.stack([sec(u[:,k],T[:,k]) for k in range(T.shape[1])],1);return np.stack([p[...,0],T,p[...,1]],-1)
        c=m.mean(0)*.2 if out is None else np.array(out,float);super().__init__(f,(0,K.cs[-1]),(Y[0],Y[-1]),(c[0],ym,c[1]),n=(500,160))
        hd=range(1,n-1) if HARD else hard;K.crease=[[(x,Y[0]-1),(x,Y[-1]+1)] for x in K.s(np.array(hd,float))] if len(hd) else []
        if HARD:K.crease+=[[(-1,y),(K.cs[-1]+1,y)] for y in Y[1:-1]]
    def s(K,u):return np.interp(u,K.us,K.cs)
    def P(K,Q):return [(float(K.s(u)),y) for u,y in Q]
def sl(M,K,Q,h=.03,t=.035,pal=PNT,e=.009,holes=(),core=0.,r=0.):
    # slab cut from a folded sheet: straight edges, clipped corners, chamfered rim; core: depth of the dark block that carries it
    P=sg.Polygon(K.P(Q)) if isinstance(Q,list) else Q
    if core:solid(M,K,P.buffer(-.028,join_style='mitre'),h-t+.002,core,GUN,.003,crease=K.crease,gs=.10)
    if M.fine:
        for q in holes:P=P.difference(sg.Polygon(K.P(q)) if isinstance(q,list) else q)
    for q in parts(P):solid(M,K,q,h,t,pal,e,crease=K.crease,gs=.06)
    return P
def pn(M,S,P,h=.03,t=.035,pal=PNT,e=.009,core=0.,crease=(),holes=(),vents=(),gs=.06,lights=()):
    # whole panel on a smooth skin, outline in the skin's own coordinates: crisp corners, chamfered rim; core: depth of the dark block that carries it; vents: (outline, blades, angle)
    P=sg.Polygon(P) if isinstance(P,list) else P
    if core:solid(M,S,P.buffer(-.028,join_style='mitre') if M.fine else P.buffer(-.03,join_style='mitre'),h-t+.002,core,GUN,.003,gs=.12)
    if M.fine:
        for q in list(holes)+[v[0] for v in vents]+list(lights):P=P.difference(poly(q))
    for q in parts(P):solid(M,S,q,h,t,pal,e,crease=crease,gs=gs)
    if M.fine:
        for v,n,a in vents:louvre(M,S,v,n,a,h)
        for l in lights:solid(M,S,poly(l).buffer(-.003),h-.006,.016,GLW,.002)
    return P
