# Kit for the robots' inner mechanics: every solid is real geometry (no textures): stepped hydraulic cylinders, ribbed hoses, gears,
# hex bolts, layered plates with worn chamfers, louvred vents. One material for all of it: each face carries a palette index
# (gunmetal, steel, chrome, rubber, brass ...) and each vertex a baked ambient occlusion value; the game reads both from a small texture.
import math,sys,os,json
import numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix,Quaternion
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree
GUN,GRA,STL,CHR,RUB,BRS,BLU,EDG,DRK,TIT=range(10)
V=lambda *a:np.array(a,float)
def nrm(a):
    l=np.linalg.norm(a);return a/l if l>1e-12 else a
def rot(axis,a):
    return np.array(Matrix.Rotation(a,3,axis))
class Limb:
    # rings (y, width, depth, z offset): the envelope no part leaves; faces +x -x +z -z take (u, y, d): u across (-1..1), d out of the envelope
    def __init__(s,R):s.R=sorted(R)
    def at(s,y):
        R=s.R
        if y<=R[0][0]:r=R[0];return r[1]/2,r[2]/2,r[3]
        for a,b in zip(R,R[1:]):
            if y<=b[0]:
                t=(y-a[0])/(b[0]-a[0]);return tuple(((a[i]+(b[i]-a[i])*t)/(1 if i==3 else 2)) for i in (1,2,3))
        r=R[-1];return r[1]/2,r[2]/2,r[3]
    def pt(s,f,u,y,d=0):
        w,h,o=s.at(y)
        if f=='+x':return V(w+d,y,o+u*h)
        if f=='-x':return V(-w-d,y,o+u*h)
        if f=='+z':return V(u*w,y,o+h+d)
        return V(u*w,y,o-h-d)
    def half(s,f,y):
        w,h,_=s.at(y);return h if f[1]=='x' else w
    def out(s,f):return {'+x':V(1,0,0),'-x':V(-1,0,0),'+z':V(0,0,1),'-z':V(0,0,-1)}[f]
class Mech:
    def __init__(s,name,fine=True):
        s.name=name;s.fine=fine;s.T=[];s.N=[];s.C=[];s.M=np.eye(4);s.L=None
    # ---- solids ----
    def add(s,P,F,pal,out=None,ang=38):
        # P points, F polygons (index lists), pal palette index per polygon or one for all; out: direction the first polygon must face, None = closed solid
        P=[s.M[:3,:3]@np.asarray(p,float)+s.M[:3,3] for p in P];tri=[];tc=[]
        for k,f in enumerate(F):
            c=pal[k] if isinstance(pal,(list,tuple)) else pal
            if len(f)==3:tt=[f]
            elif len(f)==4:tt=[(f[0],f[1],f[2]),(f[0],f[2],f[3])]
            else:tt=[tuple(f[i] for i in t) for t in tessellate_polygon([[Vector(P[i]) for i in f]])];tt=s._wind(P,f,tt)
            tri+=tt;tc+=[c]*len(tt)
        T=np.array([[P[i] for i in t] for t in tri]);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(n,axis=1);ok=l>1e-10
        if out is None:flip=np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()<0
        else:flip=(n[0]@(s.M[:3,:3]@np.asarray(out,float)))<0
        if flip:T=T[:,::-1];n=-n;tri=[t[::-1] for t in tri]
        T=T[ok];n=n[ok];l=l[ok];tri=[t for t,o in zip(tri,ok) if o];tc=[t for t,o in zip(tc,ok) if o];u=n/l[:,None]
        by={}
        for i,t in enumerate(tri):
            for v in t:by.setdefault(v,[]).append(i)
        ca=math.cos(math.radians(ang));N=np.zeros((len(tri),3,3))
        for i,t in enumerate(tri):
            for k,v in enumerate(t):
                a=u[i]*0
                for j in by[v]:
                    if u[i]@u[j]>ca:a=a+n[j]
                N[i,k]=nrm(a)
        s.T.append(T);s.N.append(N);s.C+=tc
    def _wind(s,P,f,tt):
        nf=np.zeros(3)
        for i in range(len(f)):nf+=np.cross(P[f[i]],P[f[(i+1)%len(f)]])
        r=[]
        for t in tt:
            n=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]);r.append(t if n@nf>0 else t[::-1])
        return r
    def hull(s,P,pal,ang=20):
        bm=bmesh.new()
        for p in P:bm.verts.new(p)
        bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.dissolve_limit(bm,angle_limit=.02,verts=bm.verts,edges=bm.edges)
        bm.verts.index_update();bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        used=sorted({v.index for f in bm.faces for v in f.verts});m={v:i for i,v in enumerate(used)};bm.verts.ensure_lookup_table()
        s.add([bm.verts[i].co[:] for i in used],[[m[v.index] for v in f.verts] for f in bm.faces],pal,ang=ang);bm.free()
    def box(s,x0,x1,y0,y1,z0,z1,pal,c=.008,edge=EDG):
        # chamfered box, worn edges
        if not s.fine:c=0
        if c<=0:
            P=[(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]
            s.add(P,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],pal);return
        lo=(x0,y0,z0);hi=(x1,y1,z1);bm=bmesh.new()
        c=min(c,.45*min(abs(h-l) for l,h in zip(lo,hi)));P=[]
        for sx in (0,1):
            for sy in (0,1):
                for sz in (0,1):
                    q=[hi[i] if k else lo[i] for i,k in enumerate((sx,sy,sz))];g=[-c if k else c for k in (sx,sy,sz)]
                    P+=[(q[0],q[1]+g[1],q[2]+g[2]),(q[0]+g[0],q[1],q[2]+g[2]),(q[0]+g[0],q[1]+g[1],q[2])]
        for p in P:bm.verts.new(p)
        bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.dissolve_limit(bm,angle_limit=.02,verts=bm.verts,edges=bm.edges);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.verts.index_update()
        s.add([v.co[:] for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],[pal if max(abs(x) for x in f.normal)>.95 else edge for f in bm.faces],ang=20);bm.free()
    def lathe(s,a,b,prof,seg=14,cap=True,ang=38):
        # prof: (distance from a along a->b, radius, palette of the band that starts here)
        a=np.asarray(a,float);b=np.asarray(b,float);d=nrm(b-a);u=nrm(np.cross(d,V(0,1,0) if abs(d[1])<.9 else V(1,0,0)));w=np.cross(d,u)
        if not s.fine:seg=max(6,seg//2)
        P=[];F=[];C=[]
        for t,r,_ in prof:
            for k in range(seg):
                q=2*math.pi*k/seg;P.append(a+d*t+(u*math.cos(q)+w*math.sin(q))*r)
        for i in range(len(prof)-1):
            for k in range(seg):
                k1=(k+1)%seg;F.append((i*seg+k,i*seg+k1,(i+1)*seg+k1,(i+1)*seg+k));C.append(prof[i][2])
        if cap:
            n=len(prof)-1;F.append(tuple(range(seg))[::-1]);C.append(prof[0][2]);F.append(tuple(n*seg+k for k in range(seg)));C.append(prof[-1][2])
        s.add(P,F,C,ang=ang)
    def rod(s,a,b,r,pal,seg=10):
        L=np.linalg.norm(np.asarray(b,float)-np.asarray(a,float));s.lathe(a,b,[(0,r,pal),(L,r,pal)],seg)
    def disc(s,c,ax,r,w,pal,seg=18,edge=EDG,ch=.008):
        # flat drum with worn chamfers centred on c, axis ax
        c=np.asarray(c,float);ax=nrm(np.asarray(ax,float));a=c-ax*w/2;b=c+ax*w/2
        s.lathe(a,b,[(0,r-ch,edge),(ch,r,pal),(w-ch,r,edge),(w,r-ch,pal)] if s.fine else [(0,r,pal),(w,r,pal)],seg)
    def gear(s,c,ax,r,w,n,pal,tooth=.16):
        if not s.fine:return s.disc(c,ax,r*.95,w,pal,12)
        c=np.asarray(c,float);d=nrm(np.asarray(ax,float));u=nrm(np.cross(d,V(0,1,0) if abs(d[1])<.9 else V(1,0,0)));v=np.cross(d,u);P=[]
        for q in (-w/2,w/2):
            for i in range(n):
                for o,rr in ((-.32,1-tooth),(-.16,1),(.16,1),(.32,1-tooth)):
                    a=2*math.pi*(i+o)/n;P.append(c+d*q+(u*math.cos(a)+v*math.sin(a))*r*rr)
        m=4*n;P+=[c-d*w/2,c+d*w/2];F=[];C=[]
        for i in range(m):
            j=(i+1)%m;F.append((i,j,m+j,m+i));C.append(EDG if i%4==1 else pal);F.append((j,i,2*m));C.append(pal);F.append((m+i,m+j,2*m+1));C.append(pal)
        s.add(P,F,C)
    def bolt(s,*a,**k):return   # no bolt heads anywhere: the plates stay clean
    def hose(s,pts,r,pal=RUB,seg=7,n=5,rib=True,ends=STL):
        # smooth hose through the points, corrugated, with metal end fittings
        Q=[np.asarray(p,float) for p in pts];Q=[2*Q[0]-Q[1]]+Q+[2*Q[-1]-Q[-2]];C=[]
        if not s.fine:seg=4;n=max(2,n//2);rib=False
        for i in range(1,len(Q)-2):
            for k in range(n):
                t=k/n;a,b,c,d=Q[i-1:i+3];C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        C.append(Q[-2])
        if rib:
            # resample evenly: one groove per 1.5 radii
            L=np.cumsum([0]+[np.linalg.norm(q-p) for p,q in zip(C,C[1:])]);m=max(4,int(L[-1]/(r*1.45)));m+=m%2;X=np.linspace(0,L[-1],m+1);A=np.array(C);C=[V(*(np.interp(x,L,A[:,k]) for k in range(3))) for x in X]
        P=[];F=[];col=[];t0=nrm(C[1]-C[0]);u=nrm(np.cross(t0,V(0,1,0) if abs(t0[1])<.9 else V(1,0,0)));m=len(C)
        for i,p in enumerate(C):
            t=nrm(C[min(i+1,m-1)]-C[max(i-1,0)]);u=nrm(u-t*(u@t));w=np.cross(t,u);rr=r*(1 if not rib or i%2 else .8)
            for k in range(seg):
                a=2*math.pi*k/seg;P.append(p+(u*math.cos(a)+w*math.sin(a))*rr)
        for i in range(m-1):
            for k in range(seg):
                k1=(k+1)%seg;F.append((i*seg+k,i*seg+k1,(i+1)*seg+k1,(i+1)*seg+k));col.append(pal)
        F.append(tuple(range(seg))[::-1]);col.append(pal);F.append(tuple((m-1)*seg+k for k in range(seg)));col.append(pal);s.add(P,F,col,ang=62)
        if ends is not None and s.fine:
            for p,q in ((C[0],C[1]),(C[-1],C[-2])):
                d=nrm(q-p);s.lathe(p-d*r*.4,p+d*r*2.2,[(0,r*1.25,ends),(r*1.5,r*1.25,ends),(r*2.0,r*1.05,ends),(r*2.6,r*1.05,ends)],6,ang=20)
    def hyd(s,a,b,r,x=(1,0,0),body=GUN,frac=.55,band=BRS,eyes=True):
        # hydraulic ram from a (rod end) to b (barrel end): eye lugs across x, polished rod, hex gland nut, banded barrel with end cap and port
        a=np.asarray(a,float);b=np.asarray(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;x=nrm(np.asarray(x,float));g=L*(1-frac)
        s.lathe(a,b,[(0,r*.52,CHR),(g+r,r*.52,CHR)],10)
        s.lathe(a+d*(g-r*.7),b,[(0,r*.7,STL),(r*.25,r*.98,STL),(r*.75,r*.98,STL),(r*.9,r*.8,STL),(r*1.0,r*.8,STL)],6,ang=20)
        P=[(g+r*.2,r*.92,EDG),(g+r*.35,r,body)];E=L-r*.9
        if s.fine:
            for q in (.3,.72):
                m=g+(L-g)*q
                if m+r*.5<E:P+=[(m,r,EDG),(m+r*.08,r*1.1,band),(m+r*.42,r*1.1,EDG),(m+r*.5,r,body)]
        P+=[(E,r,EDG),(E+r*.15,r*.8,body),(L-r*.3,r*.62,body)];s.lathe(a,b,P,12)
        if eyes:
            for p in (a,b):
                s.disc(p,x,r*.85,r*1.5,STL,10,ch=r*.12);s.disc(p,x,r*.36,r*1.9,DRK,6,ch=r*.06)
    def spring(s,a,b,R,r,turns,pal=STL):
        if not s.fine:return s.rod(a,b,R*.9,pal,8)
        a=np.asarray(a,float);b=np.asarray(b,float);d=nrm(b-a);L=np.linalg.norm(b-a);u=nrm(np.cross(d,V(0,1,0) if abs(d[1])<.9 else V(1,0,0)));w=np.cross(d,u);n=int(turns*9);P=[];F=[];sg=4
        for i in range(n+1):
            t=i/n;q=2*math.pi*turns*t;e=u*math.cos(q)+w*math.sin(q);c=a+d*L*t+e*R
            for k in range(sg):
                p=2*math.pi*k/sg;P.append(c+(e*math.cos(p)+d*math.sin(p))*r)
        for i in range(n):
            for k in range(sg):F.append((i*sg+k,i*sg+(k+1)%sg,(i+1)*sg+(k+1)%sg,(i+1)*sg+k))
        F.append(tuple(range(sg))[::-1]);F.append(tuple(n*sg+k for k in range(sg)));s.add(P,F,pal,ang=95)
    # ---- parts laid on a limb's envelope ----
    def loft(s,L,ys,ins,pal,c=.05,dx=0):
        P=[];ys=sorted(ys)
        for y in ys:
            w,h,o=L.at(y);w-=ins+dx;h-=ins;k=min(c,w*.5,h*.5)
            P+=[(a,y,o+b) for a,b in ((w-k,h),(w,h-k),(w,-h+k),(w-k,-h),(-w+k,-h),(-w,-h+k),(-w,h-k),(-w+k,h))]
        n=len(ys);F=[]
        for i in range(n-1):
            for k in range(8):F.append((i*8+k,i*8+(k+1)%8,(i+1)*8+(k+1)%8,(i+1)*8+k))
        F.append(tuple(range(8))[::-1]);F.append(tuple((n-1)*8+k for k in range(8)));s.add(P,F,pal,ang=20)
    def plate(s,L,f,poly,d0,d1,pal,ch=.009,edge=EDG):
        # polygon (u, y) raised from depth d0 to d1 off the face, chamfered rim
        n=len(poly);A=[V(u*L.half(f,y),y) for u,y in poly];ar=sum(A[i][0]*A[(i+1)%n][1]-A[(i+1)%n][0]*A[i][1] for i in range(n))
        if ar<0:A=A[::-1]
        if not s.fine:ch=0
        def back(p,d):
            h=L.half(f,p[1]);return L.pt(f,p[0]/h,p[1],d)
        I=[]
        for i in range(n):
            e0=nrm(A[i]-A[i-1]);e1=nrm(A[(i+1)%n]-A[i]);n0=V(-e0[1],e0[0]);n1=V(-e1[1],e1[0]);m=nrm(n0+n1);I.append(A[i]+m*ch/max(.35,m@n0))
        P=[back(p,d0) for p in A]+[back(p,d1-ch) for p in A]+([back(p,d1) for p in I] if ch else []);F=[tuple((2*n if ch else n)+i for i in range(n))];C=[pal]
        for i in range(n):
            j=(i+1)%n;F.append((i,j,n+j,n+i));C.append(pal)
            if ch:F.append((n+i,n+j,2*n+j,2*n+i));C.append(edge)
        # wind every face alike: the cap decides
        o=L.out(f);q=np.array([P[i] for i in F[0]]);a=sum((np.cross(q[i],q[(i+1)%n]) for i in range(n)),np.zeros(3))
        if a@o<0:F=[F[0][::-1]]+[x for x in F[1:]]
        cen=sum(P)/len(P);G=[F[0]]
        for x in F[1:]:
            q=[P[i] for i in x];nn=np.cross(q[1]-q[0],q[2]-q[0]);k=G.append(x if nn@(sum(q)/4-cen)>0 else x[::-1]) if n<5 else None
            if n>=5:
                e=A[(x[0])%n],A[(x[1])%n];t=nrm(e[1]-e[0]);on=V(t[1],-t[0]);p0=back(e[0],d0);p1=back(e[0]+on*.01,d0);G.append(x if nn@(p1-p0)>0 else x[::-1])
        s.add(P,G,C,out=o,ang=20)
    def bolts(s,L,f,pts,d,r=.013,pal=STL):
        for u,y in pts:s.bolt(L.pt(f,u,y,d),L.out(f),r,.008,pal)
    def vent(s,L,f,u0,u1,y0,y1,d0,d1,n,pal=GRA,blade=STL):
        # framed vent: dark floor, rim, blades tilted down
        h=L.half(f,(y0+y1)/2);b=.022/h;t=.022
        s.plate(L,f,[(u0+b*.5,y0+t*.5),(u1-b*.5,y0+t*.5),(u1-b*.5,y1-t*.5),(u0+b*.5,y1-t*.5)],d0,d0+.006,DRK,0)
        for P in ([(u0,y0),(u1,y0),(u1-b,y0+t),(u0+b,y0+t)],[(u0+b,y1-t),(u1-b,y1-t),(u1,y1),(u0,y1)],[(u0,y0),(u0+b,y0+t),(u0+b,y1-t),(u0,y1)],[(u1-b,y0+t),(u1,y0),(u1,y1),(u1-b,y1-t)]):s.plate(L,f,P,d0,d1,pal,.005)
        H=(y1-y0-2*t)/n
        for i in range(n):
            y=y0+t+H*(i+.5);Q=[]
            for u in (u0+b,u1-b):
                for yy,d in ((y+H*.38,d0+.004),(y+H*.12,d0+.004),(y-H*.38,d1-.006),(y-H*.14,d1-.004)):Q.append(L.pt(f,u,yy,d))
            s.hull(Q,blade)
    # ---- finish: ambient occlusion and arrays ----
    def done(s,occ=(),rays=40,dist=.3):
        T=np.concatenate(s.T);N=np.concatenate(s.N);C=np.array(s.C);P=T.reshape(-1,3);nn=N.reshape(-1,3);col=np.repeat(C,3)
        key=np.concatenate([np.round(P*8192).astype(int),np.round(nn*40).astype(int),col[:,None]],1);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
        VP=P[fi];VN=nn[fi];VC=col[fi];X=[tuple(p) for p in P];fs=[(i,i+1,i+2) for i in range(0,len(P),3)]
        for O in occ:
            b=len(X);X+=[tuple(p) for p in O.reshape(-1,3)];fs+=[(b+i,b+i+1,b+i+2) for i in range(0,O.size//3,3)]
        bv=BVHTree.FromPolygons(X,fs);rng=np.random.RandomState(3);Z=rng.rand(rays,2);ph=2*np.pi*Z[:,0];rr=np.sqrt(Z[:,1]);loc=np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-Z[:,1])],1);ao=np.zeros(len(VP))
        for i in range(len(VP)):
            n=nrm(VN[i]);a=nrm(np.cross(n,V(1,0,0) if abs(n[0])<.7 else V(0,1,0)));b=np.cross(n,a);D=loc[:,:1]*a+loc[:,1:2]*b+loc[:,2:]*n;o=VP[i]+n*.004;q=0
            for d in D:
                h=bv.ray_cast(Vector(o),Vector(d),dist)
                q+=1 if h[0] is None else (h[3]/dist)**.8
            ao[i]=q/rays
        # faces that nothing outside can see (inner ends, buried sides) are left out
        I=inv.reshape(-1,3);Z=rng.rand(56,2);ph=2*np.pi*Z[:,0];rr=np.sqrt(Z[:,1]);loc=np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-Z[:,1])],1);keep=np.ones(len(I),bool)
        for t in range(len(I)):
            A=P[t*3:t*3+3];n=nrm(np.cross(A[1]-A[0],A[2]-A[0]));a=nrm(np.cross(n,V(1,0,0) if abs(n[0])<.7 else V(0,1,0)));b=np.cross(n,a);D=loc[:,:1]*a+loc[:,1:2]*b+loc[:,2:]*n;c=A.mean(0);see=False
            for j,d in enumerate(D):
                q=c if j%4==3 else A[j%4]*.94+c*.06
                if bv.ray_cast(Vector(q+n*.0015),Vector(d),5)[0] is None:see=True;break
            keep[t]=see
        I=I[keep];us,iv=np.unique(I,return_inverse=True);s.cut=int((~keep).sum())
        s.out=(VP[us],VN[us],VC[us],ao[us],iv.reshape(-1,3));return s
