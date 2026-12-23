# Kit for the robots' inner mechanics: every solid is real geometry (no textures): smooth hydraulic cylinders, cables, contoured shells that
# follow the limb, cooling ribs, round hubs. HARD (robots): flat faces, one straight 45 degree chamfer per edge, clipped corners; without it
# (cabins) edges are rounded with weighted normals. One material for all of it: each face carries a palette index
# (gunmetal, steel, polished rod, rubber, bronze ...) and each vertex a baked ambient occlusion value; the game reads both from a small texture.
import math,sys,os,json
import numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix,Quaternion
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree
HARD=True   # flat faces, straight chamfers and clipped corners everywhere (robots); the cabins set it to False: soft roundings
GUN,GRA,STL,CHR,RUB,BRS,BLU,EDG,DRK,TIT=range(10)
V=lambda *a:np.array(a,float)
def nrm(a):
    l=np.linalg.norm(a);return a/l if l>1e-12 else a
def rot(axis,a):
    return np.array(Matrix.Rotation(a,3,axis))
FACE={('+x',1):('+z',-1,2),('+x',-1):('-z',1,2),('-x',1):('+z',1,-2),('-x',-1):('-z',-1,-2),('+z',1):('+x',-1,2),('+z',-1):('-x',1,2),('-z',1):('+x',1,-2),('-z',-1):('-x',-1,-2)}
OUT={'+x':V(1,0,0),'-x':V(-1,0,0),'+z':V(0,0,1),'-z':V(0,0,-1)}
class Limb:
    # rings (y, width, depth, z offset): the envelope no part leaves; its cross-section is a rectangle with round corners.
    # faces +x -x +z -z take (u, y, d): u across the face along the outline (-1..1, further on it runs round the corner), d out of the envelope
    def __init__(s,R,rc=.5):s.R=sorted(R);s.rc=rc
    def at(s,y):
        R=s.R
        if y<=R[0][0]:r=R[0];return r[1]/2,r[2]/2,r[3]
        for a,b in zip(R,R[1:]):
            if y<=b[0]:
                t=(y-a[0])/(b[0]-a[0]);return tuple(((a[i]+(b[i]-a[i])*t)/(1 if i==3 else 2)) for i in (1,2,3))
        r=R[-1];return r[1]/2,r[2]/2,r[3]
    def half(s,f,y):
        # length of the outline from the middle of the face to its corner
        w,h,_=s.at(y);r=s.rc*min(w,h);return (h if f[1]=='x' else w)-r+r*math.pi/4
    def pt(s,f,u,y,d=0,n=False):
        while abs(u)>1:
            g,k,o=FACE[(f,1 if u>0 else -1)];u=(k*u+(o if u>0 else {('+x'):2,('-x'):-2,('+z'):2,('-z'):-2}[f]));f=g
        w,h,o=s.at(y);r=s.rc*min(w,h);a,b=(h,w) if f[1]=='x' else (w,h);l=u*(a-r+r*math.pi/4);t=a-r
        if HARD and abs(l)>=t-1e-7:   # the corner is one straight 45 degree cut
            sg=1 if l>0 else -1;v=(abs(l)-t)/(math.pi/4);on=v<1e-6;m,k=(sg*math.sin(math.pi/8),math.cos(math.pi/8)) if on else (sg*.5**.5,.5**.5);p,q=sg*(t+v*.5),b-v*.5
            if on:d=d/math.cos(math.pi/8)
        elif abs(l)<=t:p,q,m,k=l,b,0,1
        else:
            g=(abs(l)-t)/r;sg=1 if l>0 else -1;m,k=sg*math.sin(g),math.cos(g);p,q=sg*t+r*m,b-r+r*k
        p+=d*m;q+=d*k;sg=1 if f[0]=='+' else -1
        P,N=(V(sg*q,y,o+p),V(sg*k,0,m)) if f[1]=='x' else (V(p,y,o+sg*q),V(m,0,sg*k))
        return (P,N) if n else P
    def out(s,f):return OUT[f]
def fold(US,L,f,y):
    # columns of a plate that wraps round the limb: the nearest ones are moved onto the corners' edges, so that it folds there and is flat in between
    w,h,_=L.at(y);r=L.rc*min(w,h);a=(h if f[1]=='x' else w)-r;H=a+r*math.pi/4;c=a/H;US=list(US);n=len(US)-1;used=set()
    for t in (-2+c,-c,c,2-c):
        if US[0]+1e-6<t<US[-1]-1e-6:
            j=min((j for j in range(1,n) if j not in used),key=lambda j:abs(US[j]-t),default=None)
            if j is not None:used.add(j);US[j]=t
    k=[0]+sorted(used)+[n]
    if all(US[a]<US[b] for a,b in zip(k,k[1:])):
        for a,b in zip(k,k[1:]):
            for j in range(a+1,b):US[j]=US[a]+(US[b]-US[a])*(j-a)/(b-a)
    return US
class Mech:
    def __init__(s,name,fine=True):
        s.name=name;s.fine=fine;s.T=[];s.N=[];s.C=[];s.E={};s.M=np.eye(4)
    # ---- solids ----
    def add(s,P,F,pal,out=None,ang=38,main=None):
        # P points, F polygons (index lists), pal palette index per polygon or one for all; out: direction the first polygon must face, None = closed solid
        # main: the polygons that keep their own normals; the others (roundings) take the normals of the main faces they join
        P=[s.M[:3,:3]@np.asarray(p,float)+s.M[:3,3] for p in P];tri=[];tc=[];tp=[]
        for k,f in enumerate(F):
            c=pal[k] if isinstance(pal,(list,tuple)) else pal
            if len(f)==3:tt=[f]
            elif len(f)==4:tt=[(f[0],f[1],f[2]),(f[0],f[2],f[3])]
            else:tt=[tuple(f[i] for i in t) for t in tessellate_polygon([[Vector(P[i]) for i in f]])];tt=s._wind(P,f,tt)
            tri+=tt;tc+=[c]*len(tt);tp+=[main is None or k in main]*len(tt)
        T=np.array([[P[i] for i in t] for t in tri]);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(n,axis=1);ok=l>1e-9
        if out is None:flip=np.einsum('ij,ij->i',T[:,0]-T[0,0],np.cross(T[:,1]-T[0,0],T[:,2]-T[0,0])).sum()<0
        else:flip=(n[0]@(s.M[:3,:3]@np.asarray(out,float)))<0
        if flip:T=T[:,::-1];n=-n;tri=[t[::-1] for t in tri]
        T=T[ok];n=n[ok];l=l[ok];tri=[t for t,o in zip(tri,ok) if o];tc=[t for t,o in zip(tc,ok) if o];tp=[t for t,o in zip(tp,ok) if o];u=n/l[:,None]
        by={}
        for i,t in enumerate(tri):
            for v in t:
                if tp[i]:by.setdefault(v,[]).append(i)
        ca=math.cos(math.radians(ang));cb=math.cos(math.radians(88));N=np.zeros((len(tri),3,3))
        for i,t in enumerate(tri):
            for k,v in enumerate(t):
                a=u[i]*0;c=ca if tp[i] else cb
                for j in by.get(v,()):
                    if u[i]@u[j]>c:a=a+n[j]
                N[i,k]=nrm(a) if a@a>0 else u[i]
        s.T.append(T);s.N.append(N);s.C+=tc
    def _wind(s,P,f,tt):
        nf=np.zeros(3)
        for i in range(len(f)):nf+=np.cross(P[f[i]],P[f[(i+1)%len(f)]])
        r=[]
        for t in tt:
            n=np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]);r.append(t if n@nf>0 else t[::-1])
        return r
    def hull(s,P,pal,r=.008,seg=1):
        # convex solid through the points with rounded edges
        bm=bmesh.new()
        for p in P:bm.verts.new(p)
        bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.dissolve_limit(bm,angle_limit=.03,verts=bm.verts,edges=bm.edges)
        lo=[v for v in bm.verts if not v.link_faces];bmesh.ops.delete(bm,geom=lo,context='VERTS');bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.faces.ensure_lookup_table()
        nn=[f.normal.copy() for f in bm.faces]
        if s.fine and r>0:
            E=[e for e in bm.edges if len(e.link_faces)==2 and e.link_faces[0].normal.angle(e.link_faces[1].normal)>.18]
            bmesh.ops.bevel(bm,geom=E,offset=r,segments=seg,affect='EDGES',profile=.5,clamp_overlap=True);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.verts.index_update();mn={i for i,f in enumerate(bm.faces) if any(f.normal.dot(q)>.9996 for q in nn)}
        s.add([v.co[:] for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],pal,ang=20,main=mn if s.fine and r>0 and not HARD else None);bm.free()
    def box(s,x0,x1,y0,y1,z0,z1,pal,c=.01):
        s.hull([(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)],pal,min(c,.4*min(abs(x1-x0),abs(y1-y0),abs(z1-z0))))
    def lathe(s,a,b,prof,seg=16,cap=True,ang=50):
        # prof: (distance from a along a->b, radius, palette of the band that starts here)
        a=np.asarray(a,float);b=np.asarray(b,float);d=nrm(b-a);u=nrm(np.cross(d,V(0,1,0) if abs(d[1])<.9 else V(1,0,0)));w=np.cross(d,u)
        if not s.fine:seg=max(6,int(seg*.45))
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
    def turn(s,a,b,prof,seg=20,e=.006):
        # turned part: (distance, radius, palette) with every step rounded off
        a=np.asarray(a,float);b=np.asarray(b,float)
        if not s.fine:
            Q=[p for i,p in enumerate(prof) if i in (0,len(prof)-1) or p[1]>=max(prof[i-1][1],prof[i+1][1])*.93];return s.lathe(a,b,Q,seg)
        n=len(prof);R=[]
        for i,(t,r,c) in enumerate(prof):
            q=V(t,r);A=V(*prof[i-1][:2]) if i else V(t,0);B=V(*prof[i+1][:2]) if i<n-1 else V(t,0);la=np.linalg.norm(A-q);lb=np.linalg.norm(B-q)
            if la<1e-9 or lb<1e-9 or nrm(q-A)@nrm(B-q)>.8:R.append((t,r,c));continue
            x=min(e,la*.42,lb*.42);p0=q+nrm(A-q)*x;p1=q+nrm(B-q)*x;m=(p0+p1)/2*.42+q*.58;pc=prof[i-1][2] if i else c
            if HARD:R+=[(p0[0],p0[1],c),(p1[0],p1[1],c)];continue
            R+=[(p0[0],p0[1],c if not i else pc),(m[0],m[1],c),(p1[0],p1[1],c)]
        s.lathe(a,b,R,seg,ang=36 if HARD else 52)
    def cyl(s,a,b,r,pal,seg=14,e=None,grooves=(),g=.0,gp=DRK):
        # cylinder with rounded rims and optional narrow grooves at the given fractions
        a=np.asarray(a,float);b=np.asarray(b,float);L=np.linalg.norm(b-a);e=min(r*.35 if e is None else e,L*.4)
        if not s.fine:return s.lathe(a,b,[(0,r*.9,pal),(L,r*.9,pal)],seg)
        P=[(0,r-e,pal)]+([] if HARD else [(e*.3,r-e*.3,pal)])+[(e,r,pal)]
        for q in sorted(grooves):
            m=L*q;w=g or r*.16;P+=[(m-w,r,gp),(m-w*.7,r*.9,gp),(m+w*.7,r*.9,gp),(m+w,r,pal)]
        s.lathe(a,b,P+[(L-e,r,pal)]+([] if HARD else [(L-e*.3,r-e*.3,pal)])+[(L,r-e,pal)],max(seg,12) if HARD else seg,ang=36 if HARD else 50)
    def ball(s,c,r,pal,ax=(0,1,0),seg=12):
        c=np.asarray(c,float);d=nrm(np.asarray(ax,float));s.lathe(c-d*r,c+d*r,[(r*(1-math.cos(q)),max(.02*r,r*math.sin(q)),pal) for q in np.linspace(.12,math.pi-.12,7 if s.fine else 4)],seg,ang=70)
    def ram(s,a,b,r,body=GUN,frac=.58,rod=CHR,gland=GRA,seg=12,tail=GRA):
        # hydraulic cylinder from a (rod end) to b (closed end); both ends run into the collars they are mounted in
        a=np.asarray(a,float);b=np.asarray(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;g=L*(1-frac)
        s.lathe(a,b,[(0,r*.5,rod),(g+r,r*.5,rod)],10,cap=False)
        if not s.fine:return s.lathe(a+d*g,b,[(0,r*.95,body),(L-g,r*.95,body)],seg)
        s.lathe(a+d*g,b,[(0,r*.62,gland),(r*.12,r*.9,gland),(r*.3,r*1.02,gland),(r*1.1,r*1.02,gland),(r*1.25,r*.86,DRK),(r*1.45,r*.86,DRK),(r*1.6,r*.97,body),(r*1.75,r,body),(L-g-r*1.3,r,body),(L-g-r*1.2,r*.9,DRK),(L-g-r*1.0,r*.9,DRK),(L-g-r*.9,r*1.02,tail),(L-g,r*1.02,tail)],seg,cap=False)
        s.cyl(a-d*r*.1,a+d*r*.75,r*.82,gland,12)
    def path(s,pts,n=4):
        Q=[np.asarray(p,float) for p in pts];Q=[2*Q[0]-Q[1]]+Q+[2*Q[-1]-Q[-2]];C=[]
        for i in range(1,len(Q)-2):
            for k in range(n):
                t=k/n;a,b,c,d=Q[i-1:i+3];C.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        return C+[Q[-2]]
    def tube(s,pts,r,pal=RUB,seg=8,n=4,rad=None):
        # smooth cable or pipe through the points; rad: radius factor along it
        if not s.fine:seg=4;n=2
        C=s.path(pts,n);P=[];F=[];t0=nrm(C[1]-C[0]);u=nrm(np.cross(t0,V(0,1,0) if abs(t0[1])<.9 else V(1,0,0)));m=len(C)
        for i,p in enumerate(C):
            t=nrm(C[min(i+1,m-1)]-C[max(i-1,0)]);u=nrm(u-t*(u@t));w=np.cross(t,u);rr=r*(rad(i/(m-1)) if rad else 1)
            for k in range(seg):
                a=2*math.pi*(k+.5)/seg;P.append(p+(u*math.cos(a)+w*math.sin(a))*rr)
        for i in range(m-1):
            for k in range(seg):
                k1=(k+1)%seg;F.append((i*seg+k,i*seg+k1,(i+1)*seg+k1,(i+1)*seg+k))
        F.append(tuple(range(seg))[::-1]);F.append(tuple((m-1)*seg+k for k in range(seg)));s.add(P,F,pal,ang=70)
    def conduit(s,pts,r,pal=RUB,seg=12,pitch=1.5):
        # armoured conduit: long smooth sleeves with narrow shallow joints between them, so its outline stays straight
        if not s.fine:return s.tube(pts,r*.97,pal)
        C=s.path(pts,6);L=np.cumsum([0]+[np.linalg.norm(q-p) for p,q in zip(C,C[1:])]);m=max(2,round(L[-1]/(r*pitch)));A=np.array(C);h=L[-1]/m;g=r*.055;S=[(0,1)]
        for i in range(m):S+=([] if i==0 else [(h*i+g,1)])+([(h*(i+1)-g,1),(h*(i+1),.93)] if i<m-1 else [(L[-1],1)])
        D=[V(*(np.interp(x,L,A[:,k]) for k in range(3))) for x,_ in S];P=[];F=[];c=[];m=len(D)-1;T=[nrm(V(*(np.interp(x+.01,L,A[:,k])-np.interp(x-.01,L,A[:,k]) for k in range(3)))) for x,_ in S];t0=T[0];u=nrm(np.cross(t0,V(0,1,0) if abs(t0[1])<.9 else V(1,0,0)))
        for i,p in enumerate(D):
            t=T[i];u=nrm(u-t*(u@t));w=np.cross(t,u)
            for k in range(seg):a=2*math.pi*k/seg;P.append(p+(u*math.cos(a)+w*math.sin(a))*r*S[i][1])
        for i in range(m):
            for k in range(seg):k1=(k+1)%seg;F.append((i*seg+k,i*seg+k1,(i+1)*seg+k1,(i+1)*seg+k));c.append(DRK if S[i][1]<1 or S[i+1][1]<1 else pal)
        F.append(tuple(range(seg))[::-1]);F.append(tuple(m*seg+k for k in range(seg)));s.add(P,F,c+[pal,pal],ang=50)
    # ---- parts laid on a limb's envelope ----
    def loop(s,L,y,ins,q=4):
        # closed outline of the limb at height y, inset
        w,h,o=L.at(y);w-=ins;h-=ins;r=max(.004,min(L.rc*min(w+ins,h+ins)-ins*.5,.95*min(w,h)));P=[]
        if HARD:q=1
        for sx,sz,a0 in ((1,1,0),(-1,1,1),(-1,-1,2),(1,-1,3)):
            for i in range(q+1):
                a=(a0+i/q)*math.pi/2;P.append((sx*(w-r)+r*math.cos(a),y,o+sz*(h-r)+r*math.sin(a)))
        return P
    def ring(s,L,rows,pal,q=4,ang=52):
        # band round the limb: rows of (y, inset)
        if HARD:q=1;ang=26
        if not s.fine:q=1;rows=rows if len(rows)<4 else [rows[0],min(rows[1:-1],key=lambda r:r[1]),rows[-1]]
        P=[];F=[];n=4*(q+1);C=[]
        for y,i in rows:P+=s.loop(L,y,i,q)
        for i in range(len(rows)-1):
            for k in range(n):F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k));C.append(pal[i] if isinstance(pal,(list,tuple)) else pal)
        F.append(tuple(range(n))[::-1]);F.append(tuple((len(rows)-1)*n+k for k in range(n)));C+=[C[0],C[-1]];s.add(P,F,C,ang=ang)
    def collar(s,L,y0,y1,ins,pal,e=.012):
        # rounded band
        e=min(e,(y1-y0)*.4)
        if HARD:return s.ring(L,[(y0,ins+e),(y0+e,ins),(y1-e,ins),(y1,ins+e)],pal)
        s.ring(L,[(y0,ins+e),(y0+e*.3,ins+e*.3),(y0+e,ins),(y1-e,ins),(y1-e*.3,ins+e*.3),(y1,ins+e)],pal)
    def shell(s,L,f,u0,u1,y0,y1,d1,pal,d0=-.11,r=.03,e=.008,bulge=0.,nu=5,nv=1,slant=0.):
        # contoured plate that follows the limb: u0 / u1 its sides (a pair = at the bottom, at the top), corner radius r, edge rounding e,
        # bulge: how much lower the rim lies than the middle; slant: rise of the lower and upper edge across the plate (a pair)
        U0=u0 if isinstance(u0,(tuple,list)) else (u0,u0);U1=u1 if isinstance(u1,(tuple,list)) else (u1,u1);SL=slant if isinstance(slant,(tuple,list)) else (slant,slant)
        fine=s.fine
        if not fine:nu=2;r=0;nv=max(1,nv-1);e=0
        if HARD:d1=d1-bulge*.6;bulge=0;TR=(0,1)
        else:TR=(0,.3,1)
        cor=lambda t:(1-t) if HARD else 1-math.sqrt(max(0,1-(1-t)**2))
        def grid(k,dd):
            # k: how far the outline is drawn in; dd: depth below the crown
            Y0,Y1=y0+k,y1-k;rr=max(r-k,0);rows=[]
            if rr>0:
                for t in TR:rows.append((Y0+rr*t,rr*cor(t)))
            else:rows.append((Y0,0))
            a,b=(Y0+rr,Y1-rr);rows+=[(a+(b-a)*i/nv,0) for i in range(1,nv)]
            if rr>0:
                for t in TR[::-1]:rows.append((Y1-rr*t,rr*cor(t)))
            else:rows.append((Y1,0))
            G=[]
            for y,i in rows:
                v=(y-y0)/(y1-y0);h=L.half(f,y);a=U0[0]+(U0[1]-U0[0])*v+(k+i)/h;b=U1[0]+(U1[1]-U1[0])*v-(k+i)/h
                US=[a+(b-a)*j/nu for j in range(nu+1)]
                if HARD and fine:US=fold(US,L,f,y)
                for j in range(nu+1):
                    u=US[j];q=(u-a)/(b-a);m=(2*q-1);yy=y+(SL[0]+(SL[1]-SL[0])*v)*m*.5;w=(1-(1-m*m)*(1-(2*v-1)**2))
                    G.append((u,yy,-bulge*w-dd))
            return G,len(rows)
        A,nr=grid(e,0);B,_=grid(0,e);w=nu+1;rim=[j for j in range(w)]+[i*w+nu for i in range(1,nr)]+[(nr-1)*w+j for j in range(nu-1,-1,-1)]+[i*w for i in range(nr-2,0,-1)]
        P=[L.pt(f,u,y,d1+d) for u,y,d in A];F=[];n=len(P)
        for i in range(nr-1):
            for j in range(nu):F.append((i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j))
        m0=len(F);mn=set(range(m0));m=len(rim)
        if fine:P+=[L.pt(f,B[i][0],B[i][1],d1+B[i][2]) for i in rim];top=n;P+=[L.pt(f,B[i][0],B[i][1],d0) for i in rim]
        else:P+=[L.pt(f,A[i][0],A[i][1],d1+A[i][2]) for i in rim];P+=[L.pt(f,A[i][0],A[i][1],d0) for i in rim]
        R=[]
        for i in range(m):
            j=(i+1)%m
            if fine:R.append((rim[i],n+i,n+j,rim[j]))
            if HARD and fine:mn.add(m0+len(R)-1)
            mn.add(m0+len(R));R.append((n+i,n+m+i,n+m+j,n+j))
        # all faces wound like the crown
        k=(nr//2 if nr>2 else 0)*nu+nu//2;q=[P[i] for i in F[k]];o=L.pt(f,(A[F[k][0]][0]+A[F[k][2]][0])/2,(A[F[k][0]][1]+A[F[k][2]][1])/2,0,True)[1]
        if np.cross(q[1]-q[0],q[2]-q[0])@o<0:F=[x[::-1] for x in F]
        # rim: check one against the outward direction
        cen=sum(P[:n])/n;w_=0
        for x in R:q=[P[i] for i in x];w_+=np.cross(q[2]-q[0],q[3]-q[1])@(sum(q)/4-cen-o*((sum(q)/4-cen)@o))
        if w_<0:R=[x[::-1] for x in R]
        s._raw(P,F+R,pal,mn if fine else None,24 if HARD else 60)
        ys=[A[i*w+nu//2][1] for i in range(nr)]
        def depth(u,y):
            i=0
            while i<nr-2 and y>ys[i+1]:i+=1
            t=min(1,max(0,(y-ys[i])/max(1e-9,ys[i+1]-ys[i])));q=[]
            for k in (i,i+1):
                a=A[k*w:k*w+w];us=[p[0] for p in a];q.append(np.interp(u,us,[p[2] for p in a]))
            return d1+q[0]+(q[1]-q[0])*t
        return depth
    def _raw(s,P,F,pal,main,ang=60):
        # open patch already wound outward
        k=0;a=[np.asarray(P[i],float) for i in F[0]];n=np.cross(a[1]-a[0],a[2]-a[0])
        if n@n<1e-16:n=np.cross(a[2]-a[0],a[3]-a[0])
        s.add(P,F,pal,out=n,ang=ang,main=main)
    def rib(s,L,f,u,y0,y1,w,d1,pal,h=None):
        # half-round cooling rib along the limb, ends rounded off; w = width, d1 = crown
        h=h or w*.6;P=[];F=[];q=4 if s.fine else 2;R=[(y0,.45),(y0+w*.35,.88),(y0+w*.8,1),(y1-w*.8,1),(y1-w*.35,.88),(y1,.45)] if s.fine else [(y0,.8),(y1,.8)]
        if HARD and s.fine:q=5;R=[(y0,.62),(y0+w*.45,1),(y1-w*.45,1),(y1,.62)]
        for y,k in R:
            hf=L.half(f,y)
            for i in range(q+1):
                a=math.pi*i/q
                if HARD and s.fine:x,z=((1,None),(1,.45),(.62,1),(-.62,1),(-1,.45),(-1,None))[i];P.append(L.pt(f,u+w*.5*k*x/hf,y,d1-h-.045 if z is None else d1-h+h*k*z));continue
                P.append(L.pt(f,u+w*.5*k*math.cos(a)/hf,y,d1-h+h*k*math.sin(a) if 0<i<q else d1-h-.02))
        n=q+1
        for i in range(len(R)-1):
            for j in range(q):F.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j))
        m=len(R)-1;F.append(tuple(range(n))[::-1]);F.append(tuple(m*n+j for j in range(n)));a=[P[i] for i in F[((len(R)-1)//2)*q+q//2]];o=L.pt(f,u,(y0+y1)/2,0,True)[1]
        if np.cross(a[1]-a[0],a[2]-a[0])@o<0:F=[x[::-1] for x in F]
        s._raw(P,F,pal,None,24 if HARD else 60)
    def slot(s,L,f,u,y0,y1,w,d,pal=DRK,h=.0025):
        # narrow groove with round ends: a dark inlay just proud of the plate; d = depth of the plate, a number or the function shell() returns; u may be a pair (bottom, top)
        if not s.fine:return
        g=d if callable(d) else (lambda u,y:d);U=u if isinstance(u,(tuple,list)) else (u,u);P=[];F=[];R=[(y0,.4),(y0+w*.17,.76),(y0+w*.5,1)]+[(y0+w*.5+(y1-y0-w)*t,1) for t in (.25,.5,.75)]+[(y1-w*.5,1),(y1-w*.17,.76),(y1,.4)]
        if HARD:R=[(y0,.55),(y0+w*.3,1)]+[(y0+w*.3+(y1-y0-w*.6)*t,1) for t in (.25,.5,.75)]+[(y1-w*.3,1),(y1,.55)]
        for y,k in R:
            hf=L.half(f,y);c=U[0]+(U[1]-U[0])*(y-y0)/(y1-y0)
            for sg in (-1,1):v=c+sg*w*.5*k/hf;P.append(L.pt(f,v,y,g(v,y)+h))
        for i in range(len(R)-1):F.append((2*i,2*i+1,2*i+3,2*i+2))
        o=L.pt(f,U[0],(y0+y1)/2,0,True)[1];a=[P[i] for i in F[4]]
        if np.cross(a[1]-a[0],a[2]-a[0])@o<0:F=[x[::-1] for x in F]
        s._raw(P,F,pal,None,40)
    # ---- finish: ambient occlusion and arrays ----
    def done(s,occ=(),rays=40,dist=.3):
        rays=int(os.environ.get("RAYS",rays))
        T=np.concatenate(s.T);N=np.concatenate(s.N);C=np.array(s.C);P=T.reshape(-1,3);nn=N.reshape(-1,3);col=np.repeat(C,3);ed=np.concatenate([s.E.get(i,np.zeros(len(t)*3)).reshape(-1) for i,t in enumerate(s.T)])
        key=np.concatenate([np.round(P*8192).astype(int),np.round(nn*40).astype(int),col[:,None],np.round(ed*8).astype(int)[:,None]],1);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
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
        s.out=(VP[us],VN[us],VC[us],ao[us],iv.reshape(-1,3));s.edge=ed[fi][us];return s
