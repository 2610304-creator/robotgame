# Plaza wall: four thick petals round the rim of the central plaza, leaning in over it and narrowing to a rounded top.
# A petal is a shell of revolution round the plaza's centre, 70 m thick, 54 storeys of 12 m, cut by the curve th(y) at both sides.
# It is built from modules: a 4 degree bay per slab of six storeys (repeated by rotation), an edge piece per slab with the stairs
# (the other edge is its mirror image), half a gate for the avenue through the petal's middle, and half a crown.
# Every module writes its own colliders (turned boxes) and its places in the petal into its meta: src/09d5-plaza-wall.js reads both.
#   python3 b100_petal.py [names]   -> out/b100-108 bays, b110-118 edges, b119 gate, b120 crown, b121-123 armour, with far versions _l
import sys
from kit import *
import kit
R0,H,FL,NF,NS=742.,680.,12.,54,6
DEG=180/PI
def ro(y):t=max(0.,y)/H;return R0*(1-.47*t**2.2)
def so(y):t=max(0.,y)/H;return R0*.47*2.2/H*t**1.2
def nr(y):return math.sqrt(1+so(y)**2)
def ri(y):return ro(y)-70*nr(y)
def si(y):return ri(max(0,y-.5))-ri(max(0,y-.5)+1)
def th(y):t=min(1.,max(0.,y)/H);return 32*math.sqrt(max(0.,1-t**3.2))
def yt(a):return H*(1-(abs(a)/32)**2)**(1/3.2)
GAL=13.0                                   # gallery depth on the plaza side
SX=((6.5,13.5),(14.5,21.5))                # the two stair slots, metres from the edge piece's inner boundary; storeys take turns
def sbase(k):return ri(k*FL)+20            # radius where the flight of storey k arrives (its foot is 24.8 m further out)
def bays(s):
    # whole bays each side of the middle: the edge piece past them must hold the stairs up to its top storey
    y=(s+1)*NS*FL-FL+6.5;r=ri((s+1)*NS*FL-FL)+20
    return int((th(y)-26.5/r*DEG)//4)
class Mod:
    def __init__(s,name,tf,sl,fine=True):
        s.b=Bld(name);s.tf=tf;s.sl=sl;s.Y=sl*NS*FL;s.Rf=ro(s.Y);s.fine=fine;s.rc=[]
    # ---- frames ----
    def P(s,r,t,y):a=(t-s.tf)/DEG;return Vector((r*math.sin(a),y-s.Y,r*math.cos(a)-s.Rf))
    def S(s,q,t,y,d):
        if q=='o':n=nr(y);return s.P(ro(y)+d/n,t,y+d*so(y)/n)
        g=si(y);n=math.sqrt(1+g*g);return s.P(ri(y)-d/n,t,y-d*g/n)
    def Q(s,ph,x,r,y):a=(ph-s.tf)/DEG;return Vector((x*math.cos(a)+r*math.sin(a),y-s.Y,-x*math.sin(a)+r*math.cos(a)-s.Rf))
    # ---- solids from eight corners c(i,j,k): i along the wall, j up, k outwards ----
    def hx(s,m,c,skip='',mats=None):
        bm=s.b.bm;V={}
        for i in (0,1):
            for j in (0,1):
                for k in (0,1):V[i,j,k]=bm.verts.new(c(i,j,k))
        ctr=sum((v.co for v in V.values()),Vector())/8;F=[]
        for key,q in (('a',((0,0,0),(0,1,0),(0,1,1),(0,0,1))),('b',((1,0,0),(1,1,0),(1,1,1),(1,0,1))),('d',((0,0,0),(1,0,0),(1,0,1),(0,0,1))),
                      ('u',((0,1,0),(1,1,0),(1,1,1),(0,1,1))),('n',((0,0,0),(1,0,0),(1,1,0),(0,1,0))),('f',((0,0,1),(1,0,1),(1,1,1),(0,1,1)))):
            if key in skip:continue
            F.append(s.b._f([V[x] for x in q],(mats or {}).get(key,m)))
        s.b._orient(F,lambda p:ctr)
        for v in V.values():
            if not v.link_faces:bm.verts.remove(v)
        return F
    def sb(s,m,q,t0,t1,ya,yb,d0,d1,skip='n',mats=None):
        # slab on the outer (o) or inner (i) surface between two angles (numbers, or a pair for its foot and head)
        A=t0 if isinstance(t0,tuple) else (t0,t0);B=t1 if isinstance(t1,tuple) else (t1,t1);Y=(ya,yb);D=(d0,d1)
        return s.hx(m,lambda i,j,k:s.S(q,(B if i else A)[j],Y[j],D[k]),skip,mats)
    def sw(s,m,q,tc,wa,wb,ya,yb,d0,d1,skip='n'):
        # the same, wa..wb metres to the side of the angle tc
        f=ro if q=='o' else ri;r=f((ya+yb)/2);return s.sb(m,q,tc+wa/r*DEG,tc+wb/r*DEG,ya,yb,d0,d1,skip)
    def pw(s,m,t0,t1,r0,r1,ya,yb,skip='',mats=None):
        T=(t0,t1);R=(r0,r1);Y=(ya,yb);return s.hx(m,lambda i,j,k:s.P(R[k],T[i],Y[j]),skip,mats)
    def fb(s,m,ph,x0,x1,r0,r1,ya,yb,skip='',mats=None):
        X=(x0,x1);R=(r0,r1);Y=(ya,yb);return s.hx(m,lambda i,j,k:s.Q(ph,X[i],R[k],Y[j]),skip,mats)
    def grid(s,m,f,us,vs,out):
        # open sheet of quads over f(u,v), facing the direction out(point); m may be a function of the cell
        bm=s.b.bm;V=[[bm.verts.new(f(u,v)) for v in vs] for u in us];F=[]
        for a in range(len(us)-1):
            for c in range(len(vs)-1):
                q=[V[a][c],V[a+1][c],V[a+1][c+1],V[a][c+1]];mm=m(a,c) if callable(m) else m
                if mm is None:continue
                g=s.b._f(q,mm);g.normal_update();o=out(g.calc_center_median()) if callable(out) else Vector(out)
                if g.normal.dot(o)<0:g.normal_flip()
                F.append(g)
        for r in V:
            for v in r:
                if not v.link_faces:bm.verts.remove(v)
        return F
    def room(s,pts,nu,nv=1,seed=0):
        # interior-mapped window (far version): foot left, foot right, head right, head left seen from outside
        bm=s.b.bm;vs=[bm.verts.new(p) for p in pts];f=s.b._f(vs,'room');u0,v0=(seed*7)%200,(seed*11)%60
        for lp,c in zip(f.loops,((u0,v0),(u0+nu,v0),(u0+nu,v0+nv),(u0,v0+nv))):lp[s.b.uvl].uv=c
        return f
    # ---- colliders ----
    def cp(s,t0,t1,r0,r1,ya,yb,step=2.0):
        if t1-t0<.01 or r1-r0<.05 or yb-ya<.05:return
        n=max(1,math.ceil((t1-t0)/step-.01))
        for i in range(n):
            a=t0+(t1-t0)*i/n;c=t0+(t1-t0)*(i+1)/n;m=(a+c)/2;p=s.P((r0+r1)/2,m,ya)
            s.rc.append((p.x,p.z,r1*math.tan((c-a)/2/DEG),(r1-r0)/2,(m-s.tf)/DEG,ya-s.Y,yb-s.Y))
    def cf(s,ph,x0,x1,r0,r1,ya,yb):
        if x1-x0<.05 or r1-r0<.05:return
        p=s.Q(ph,(x0+x1)/2,(r0+r1)/2,ya);s.rc.append((p.x,p.z,(x1-x0)/2,(r1-r0)/2,(ph-s.tf)/DEG,ya-s.Y,yb-s.Y))
    def done(s,at,mirror):
        n=s.b.name.replace('_l','');s.meta=dict(pw=dict(y=s.Y,R=round(s.Rf,3),f=s.tf,at=at,mir=mirror,rc=[[round(v,3) for v in c] for c in s.rc]))
# ---------------- pieces ----------------
def thw(y,r,m=2.5):return th(y)-m/r*DEG
def rib(M,q,tc,y0,y1,side=0,big=True):
    # main rib over the shell: a dark root and a light crest; side -1/+1 keeps the half on that side of its line (the next module has the other)
    f=ro if q=='o' else ri
    def seg(m,w,d0,d1,ya,yb,sk='nud'):
        a,c=(-w,w) if not side else ((-w,0) if side<0 else (0,w));r=(f(ya),f(yb));A=(tc+a/r[0]*DEG,tc+a/r[1]*DEG);C=(tc+c/r[0]*DEG,tc+c/r[1]*DEG)
        M.sb(m,q,A,C,ya,yb,d0,d1,sk+('b' if side<0 else 'a' if side>0 else ''))
    if not M.fine and y0>=0:
        # far: one length for two storeys
        k=round(y0/FL)
        if k%2:return
        if tc<th(y1+FL)-1.2 or abs(tc-M.tf)<.01:y1+=FL
    if big:
        seg('gun',2.4,-.6,1.7,y0,y1);seg('steel',1.35,1.7,3.4,y0,y1)
        if M.fine:
            seg('brass',.28,3.4,3.6,y0,y1)
            seg('panel',2.9,-.6,2.3,y0+3.6,y0+4.8,'n');seg('panel',2.9,-.6,2.3,y0+8.6,y0+9.4,'n')
    else:seg('steel',.7,-.6,1.5,y0,y1)
def plate(M,t0,t1,y,k,edge,hole=None):
    # floor of a storey: walking surface, soffit and the fascia towards the plaza, with the well over the flight below left open
    top=.3 if k==0 else 0.;th0=1.7 if k==0 else .9;ya=y-(1.4 if k==0 else .9);yb=y+top;a,c=ri(y),ro(y)-.8;lim=thw(y,c,1.2) if edge else 1e9
    rr=[a,a+4,a+GAL,a+GAL+7,a+20+17.5,(a+c)/2+12,c] if M.fine else [a,a+GAL+1.5]
    if M.fine:rr=sorted(set(rr))
    def cell(p,q):
        n=max(1,round(q-p)) if M.fine else max(1,round((q-p)/2));us=[p+(q-p)*i/n for i in range(n+1)]
        cl=(lambda u,r:min(u,th(y)-1.2/r*DEG)) if edge else (lambda u,r:u)
        if edge:us=[u for u in us if u<th(y)-1.2/a*DEG-.05]+([us[-1]] if us[-1]>=th(y)-1.2/a*DEG-.05 else [])
        if len(us)<2:return
        def mt(i,j):return ('steel' if j==0 else 'dark') if M.fine else 'dark'
        M.grid(mt,lambda u,r:M.P(r,cl(u,r),yb),us,rr,(0,1,0));M.grid('gun',lambda u,r:M.P(r,cl(u,r),ya),us,rr,(0,-1,0))
        M.grid('gun',lambda u,v:M.P(a,cl(u,a),v),us,(ya,yb),lambda p:Vector((-math.sin((p.x)/a),0,-1)))
        e=min(q,th(y)-1.2/c*DEG) if edge else q
        M.cp(p,e,a,c,ya,yb)
    t=t0
    while t<t1-1e-6:
        q=min(t1,(math.floor(t/4+1e-6)+1)*4)
        if edge and t>=th(y)-1.2/a*DEG-.05:break
        if hole and abs(t-hole[0])<1e-6 and M.fine:
            ph,slot,r0=hole;x0,x1=SX[slot];X=22.0;zr=lambda r,x:math.sqrt(max(1,r*r-x*x));Z0,Z1=r0,r0+17.5
            def strip(xa,xb,ra,rb,ia,ib):
                # ia/ib: the strip's end follows the shell's inner/outer line
                f=lambda x,v:M.Q(ph,x,(zr(ra,x) if ia else ra)*(1-v)+(zr(rb,x) if ib else rb)*v,0)
                L=max(1,round((rb-ra)/9));vs=[i/L for i in range(L+1)]
                for yy,m,o in ((yb,'dark',1),(ya,'gun',-1)):M.grid(m,lambda x,v:f(x,v)+Vector((0,yy,0)),(xa,xb),vs,(0,o,0))
                if ia:M.grid('gun',lambda x,v:M.Q(ph,x,zr(ra,x),v),(xa,xb),(ya,yb),lambda p:Vector((0,0,-1)))
                M.cf(ph,xa,xb,ra-(.3 if ia else 0),rb,ya,yb)
            for xa,xb in ((0,x0),(x1,X)):
                if xb-xa>.01:strip(xa,xb,a,c,True,True)
            strip(x0,x1,a,Z0,True,False);strip(x0,x1,Z1,c,False,True)
            # reveal of the well
            for xs,o in ((x0,1),(x1,-1)):M.grid('steel',lambda r,v:M.Q(ph,xs,r,v),(Z0,Z1),(ya,yb),lambda p,o=o:M.Q(ph,o,0,0)-M.Q(ph,0,0,0))
            for rs,o in ((Z0,1),(Z1,-1)):M.grid('steel',lambda x,v:M.Q(ph,x,rs,v),(x0,x1),(ya,yb),lambda p,o=o:M.Q(ph,0,o,0)-M.Q(ph,0,0,0))
            # rail round three sides of the well
            wr=.35
            rail(M,[(x0-wr,Z0+.4),(x0-wr,Z1+wr),(x1+wr,Z1+wr),(x1+wr,Z0+.4)],yb,ph)
            # from the strip to the end of its cell
            zz=[i/6 for i in range(7)];cl=lambda r:min(q,th(y)-1.2/r*DEG) if edge else q
            def g(u,v):
                r=a*(1-v)+c*v;p0=M.Q(ph,X,zr(r,X),0);p1=M.P(r,max(cl(r),ph+X/r*DEG+.02),0);return p0*(1-u)+p1*u
            for yy,m,o in ((yb,'dark',1),(ya,'gun',-1)):M.grid(m,lambda u,v:g(u,v)+Vector((0,yy,0)),(0,1),zz,(0,o,0))
            M.grid('gun',lambda u,v:g(u,0)+Vector((0,v,0)),(0,1),(ya,yb),(0,0,-1))
            e=min(q,th(y)-1.2/c*DEG) if edge else q
            M.cp(ph+X/((a+c)/2)*DEG,e,a,c,ya,yb)
            t=q;continue
        cell(t,q);t=q
def rail(M,pts,y,ph=None,polar=False,h=3.3,col=True):
    # posts and three bars between points: (x,r) in the straight frame ph, or (angle,r)
    W=(lambda p,yy:M.P(p[1],p[0],yy)) if polar else (lambda p,yy:M.Q(ph,p[0],p[1],yy))
    for p,q in zip(pts,pts[1:]):
        A,C=W(p,y),W(q,y);L=(C-A).length;n=max(1,round(L/3.2))
        for i in range(n+(1 if q is pts[-1] else 0)):
            c=A+(C-A)*i/n;M.b.box('gun',.26,h-.12,.26,c.x,c.y+(h-.12)/2,c.z,ry=math.atan2(-(C-A).z,(C-A).x),bev=0)
        for yy,w in ((h,.3),(h*.66,.14),(h*.33,.14)):M.b.beam('steel' if yy==h else 'gun',A+Vector((0,yy-.12,0)),C+Vector((0,yy-.12,0)),w,.24 if yy==h else .14)
        if col:
            m=(A+C)/2;M.rc.append((m.x,m.z,L/2+.15,.2,math.atan2(-(C-A).z,(C-A).x),y-M.Y,y-M.Y+h))
def louvre(M,q,t0,t1,ya,yb):
    M.sb('dark',q,t0,t1,ya,yb,-1.2,-.7)
    n=6
    for i in range(n):
        y=ya+(yb-ya)*(i+.5)/n;M.sb('gun',q,t0,t1,y-.45,y+.05,-.8,.1)
def facade(M,k,cols,edge,door=None,plain=()):
    # outer wall of a storey, column by column (one degree each)
    y=k*FL;j=k%NS;s=k//NS;fine=M.fine
    for ci,(t0,t1) in enumerate(cols):
        r=ro(y+6);w=(t1-t0)/DEG*r;full=not edge or t1<=thw(y+FL,ro(y+FL),4.5)
        if edge and t0>=th(y)-.02:continue
        if not full:
            cl=lambda yy:max(t0+.01,min(t1,th(yy)-.6/r*DEG));M.sb('panel','o',t0,(cl(y-1.),cl(y+5.5)),y-1.0,y+5.5,-1.2,0,'n' if not fine else '')
            M.sb('panel','o',t0,(cl(y+5.5),cl(y+11.1)),y+5.5,y+11.1,-1.2,0,'n' if not fine else '');continue
        g=.16/r*DEG
        if k==0:
            if door and ci in door:continue
            M.sb('panel','o',t0,t1,-1.4,3.4,-1.2,0,'' if fine else 'n');M.sb('gun','o',t0,t1,-1.4,1.9,0,1.65)
        else:M.sb('panel','o',t0,t1,y-1.0,y+3.4,-1.2,0,'' if fine else 'nabd')
        solid=ci in plain
        if j==0 and k>0:
            # machine storey: louvres between two belts
            if fine:louvre(M,'o',t0,t1,y+3.4,y+9.4)
            else:M.sb('dark','o',t0,t1,y+3.4,y+9.4,-1.2,-.6,'nabud')
            M.sb('gun','o',t0,t1,y+9.4,y+11.1,-1.2,0,'' if fine else 'nabu')
            M.sb('steel','o',t0,t1,y+1.0,y+2.6,0,1.9,'n' if fine else 'nab');M.sb('steel','o',t0,t1,y+9.9,y+11.1,0,1.4,'n' if fine else 'nab')
            if fine:M.sb('brass','o',t0,t1,y+1.65,y+1.95,1.9,2.05)
            continue
        if solid:
            M.sb('panel','o',t0,t1,y+3.4,y+11.1,-1.2,0,'' if fine else 'nabdu')
        else:
            if fine:
                M.sb('glass','o',t0+g,t1-g,y+3.4,y+9.4,-.75,-.65,'nud ab'.replace(' ',''))
                M.sw('steel','o',t0,0 if ci==0 else -.3,.3,y+3.4,y+9.4,-1.2,.3,'ud')
                if ci==len(cols)-1:M.sw('steel','o',t1,-.3,0,y+3.4,y+9.4,-1.2,.3,'ud')
                M.sw('gun','o',(t0+t1)/2,-.14,.14,y+3.4,y+9.4,-1.0,.05,'ud')
                M.sb('steel','o',t0,t1,y+3.4,y+3.75,-1.2,.8,'n')
            else:M.room([M.S('o',t0,y+3.4,-.7),M.S('o',t1,y+3.4,-.7),M.S('o',t1,y+9.4,-.7),M.S('o',t0,y+9.4,-.7)][::1],max(1,round(w/7)),1,k*5+ci)
            M.sb('gun','o',t0,t1,y+9.4,y+11.1,-1.2,-.25,'' if fine else 'nabdu')
        if fine and not solid:
            # raised armour on the spandrel
            m=1.0/r*DEG;M.sb('steel' if (k+ci)%5==0 else 'panel','o',t0+m,t1-m,y+(.2 if k else 1.95),y+2.7,0,.32)
            if (k+ci)%3==0:M.sb('dark','o',t0+m*2.2,t0+m*5,y+(1.0 if k else 2.0),y+1.9 if k else 2.5,.32,.4)
def gallery(M,k,cols,edge,wallx=None):
    # plaza side of a storey: fascia, rail, glazed wall with portals behind the open gallery
    y=k*FL;j=k%NS;a=ri(y);g=a+GAL;fine=M.fine;yb=y+(.3 if k==0 else 0)
    lim=lambda r,yy:thw(yy,r,2.4) if edge else 1e9
    # fascia: a deep steel edge beam, with a brass line on the machine storeys
    if k>0:
        for t0,t1 in cols:
            A=min(t1,th(y)-.4/a*DEG) if edge else t1
            if A-t0<.05:continue
            d=2.6 if j==0 else 1.5
            M.pw('steel' if j else 'panel',t0,A,a-.7,a+.5,y-d,y+.25,'' if fine else 'abf')
            if fine and j==0:M.pw('brass',t0,A,a-.85,a-.7,y-1.5,y-1.2,'f')
    if fine and k>0:
        t0,t1=cols[0][0],cols[-1][1];n=max(1,round((t1-t0)/2));ts=[t0+(t1-t0)*i/n for i in range(n+1)]
        if edge:
            e=thw(y+3.3,a,3.2);ts=[t for t in ts if t<e-.2]+[e]
        rail(M,[(t,a+.9) for t in ts],y+.0,polar=True)
    pat=('glass','door','glass','panel') if j%2==0 else ('panel','glass','door','glass')
    if k==0:pat=('glass','door','door','glass')
    yt_=y+FL-.9
    for ci,(t0,t1) in enumerate(cols):
        e0=t0;e1=t1
        if edge:
            if t0>=lim(g,y+FL)-.1:break
            e1=min(t1,lim(g,y+FL))
        ty=pat[ci%4] if e1==t1 else 'panel'
        r=g;w=(e1-e0)/DEG*r
        if not fine:
            if ty=='panel':M.grid('panel',lambda t,v:M.P(g,t,v),(e0,e1),(yb,yt_),lambda p:Vector((0,0,-1)))
            else:M.room([M.P(g,e1,yb),M.P(g,e0,yb),M.P(g,e0,yt_),M.P(g,e1,yt_)],max(1,round(w/6)),1,k*3+ci)
            continue
        if ty=='panel':
            M.pw('panel',e0,e1,g,g+.6,yb,yt_,'ud');m=.9/r*DEG
            if e1-e0>3*m:M.pw('gun',e0+m,e1-m,g-.18,g,yb+1.2,yt_-1.2,'f')
            M.cp(e0,e1,g,g+.6,yb,yt_)
        elif ty=='glass':
            M.pw('panel',e0,e1,g,g+.6,yb,yb+1.0,'d');M.pw('gun',e0,e1,g,g+.6,yt_-1.0,yt_,'u')
            M.pw('glass',e0,e1,g+.25,g+.35,yb+1.0,yt_-1.0,'udabf')
            M.pw('steel',(e0+e1)/2-.14/r*DEG,(e0+e1)/2+.14/r*DEG,g+.05,g+.5,yb+1.0,yt_-1.0,'ud');M.cp(e0,e1,g,g+.6,yb,yt_)
        else:
            jw=(1.3 if w>9 else .55)/r*DEG
            for u0,u1 in ((e0,e0+jw),(e1-jw,e1)):M.pw('steel',u0,u1,g-.35,g+.95,yb,yb+9.6,'d');M.cp(u0,u1,g-.35,g+.95,yb,yb+9.6)
            M.pw('steel',e0,e1,g-.35,g+.95,yb+9.6,yt_,'u');M.pw('glowA',e0+jw*1.2,e1-jw*1.2,g-.47,g-.35,yb+9.95,yb+10.1,'f')
        M.pw('steel',e0-(.0 if ci==0 else .22/r*DEG),e0+.22/r*DEG,g-.2,g+.8,yb,yt_,'ud') if ty!='door' else None
def bulkhead(M,tb,k,side):
    # half of the cross wall on a bay line: open doorway 14 m wide; the outer end follows the leaning wall
    y=k*FL;yb=y+(.3 if k==0 else 0);yt_=y+FL-.9;a=ri(y)+GAL+.6;hw=.5
    cin=lambda yy:ro(yy)-1.0*nr(yy);c=cin(y+FL);rm=(a+c)/2
    def part(m,rA,rB,ya,yb_,w=hw,sk=''):
        W=(0,w*side);Y=(ya,yb_);f=lambda v,yy:v(yy) if callable(v) else v
        M.hx(m,lambda i,j,kk:M.Q(tb,W[i],f((rA,rB)[kk],Y[j]),Y[j]),'a'+sk)
    part('panel',a,rm-7,yb,yt_,sk='udn');part('panel',rm+7,cin,yb,yt_,sk='udf');part('panel',rm-7,rm+7,yb+9.6,yt_,sk='unf')
    part('steel',rm-7,rm-6.2,yb,yb+9.6,1.0,'d');part('steel',rm+6.2,rm+7,yb,yb+9.6,1.0,'d');part('steel',rm-7,rm+7,yb+8.8,yb+9.6,1.0)
    part('gun',a+3,rm-9,yb+1.5,yb+8.5,.75);part('gun',rm+9,min(cin(y+9),c+2)-2,yb+1.5,yb+8.5,.75)
    for r0,r1 in ((a,rm-6.2),(rm+6.2,cin(y+7))):
        x0,x1=(0,1.0) if side>0 else (-1.0,0);M.cf(tb,x0,x1,r0,r1,yb,yt_)
def knee(M,k,t0,t1,edge):
    # where the outer wall leans too far in to stand under, a bench closes the low strip in front of it; returns the free floor's outer radius
    y=k*FL;yb=y+(.3 if k==0 else 0);rf=ro(y+7)-1.3*nr(y+7);r1=ro(y)-1.2*nr(y);e=lambda r:min(t1,thw(y,r,1.0)) if edge else t1
    if r1-rf>1.6 and M.fine:
        rb=ro(y+3)-.9*nr(y+3);n=max(1,round((t1-t0)/1));us=[t0+(t1-t0)*i/n for i in range(n+1)];cl=lambda u,r:min(u,e(r))
        M.grid('panel',lambda u,v:M.P(rf,cl(u,rf),v),us,(yb,yb+3),(0,0,-1));M.grid('gun',lambda u,r:M.P(r,cl(u,r),yb+3),us,(rf-.4,rb),(0,1,0))
        M.grid('steel',lambda u,v:M.P(rf-.4,cl(u,rf),v),us,(yb+2.6,yb+3),(0,0,-1));M.grid('steel',lambda u,r:M.P(r,cl(u,r),yb+2.6),us,(rf-.4,rf),(0,-1,0))
    return rf
def wallcols(M,k,t0,t1,edge,door=None):
    # colliders of the outer wall: a low part up to a robot's height at its inner line, and the part above it
    y=k*FL;lo=y-(1.4 if k==0 else .9);r7=ro(y+7)-1.3*nr(y+7);r12=ro(y+FL)-1.2*nr(y+FL)
    e=min(t1,th(y)) if edge else t1
    A=[(t0,e)] if not door else [(t0,door[0]),(door[1],e)]
    for a,b in A:M.cp(a,b,r7,ro(y)+(1.5 if k==0 else .3),lo,y+7)
    M.cp(t0,min(e,th(y+FL)) if edge else e,r12,ro(y+7)+.3,y+(10.3 if door else 7),y+FL-.9)
def flight(M,ph,k):
    # straight flight of 20 steps (0.6 by 1.0) with a landing half way, up towards the plaza side
    y=k*FL;f0=.3 if k==0 else 0.;x0,x1=SX[k%2];r=sbase(k);st=[]
    n=20;h=(FL-f0)/n;rr=r+24.8
    for i in range(n):
        if i==10:
            st.append((rr-4.8,rr,f0+h*10));rr-=4.8
        st.append((rr-1,rr,f0+h*(i+1)));rr-=1
    for i,(ra,rb,t) in enumerate(st):
        top=y+t;land=rb-ra>2;dn=.7 if land else h+.45
        if i==len(st)-1:continue_top=True
        M.fb('steel' if land else 'gun',ph,x0+.45,x1-.45,ra,rb+(.0 if land else .12),max(y+f0-.02,top-dn),top-(0 if i<len(st)-1 else .02),mats={'u':'panel'})
        if i<len(st)-1 or True:M.cf(ph,x0,x1,ra,rb,max(y+f0-.1,top-1.2),top-(0 if i<len(st)-1 else .0))
    # stringers and rails on both sides
    N=[(r+24.8,f0),(r+14.8,f0+h*10),(r+10,f0+h*10),(r,FL)]
    for x,o in ((x0+.22,-1),(x1-.22,1)):
        for (ra,ya),(rb,yb) in zip(N,N[1:]):
            for m,lo,hi,w in (('steel',-1.1,.45,.22),('steel',3.1,3.35,.15),('gun',1.9,2.05,.08)):
                M.hx(m,lambda i,j,kk:M.Q(ph,x+(-w,w)[i],(rb,ra)[kk],max(y+f0+.01,y+(yb,ya)[kk]+(lo,hi)[j])),'')
            L=ra-rb;q=max(1,round(L/3.4))
            for i in range(q+(1 if rb==r else 0)):
                t=i/q;rp=ra+(rb-ra)*t+(-.2 if i==0 and ra==r+24.8 else 0);yp=ya+(yb-ya)*t;M.fb('gun',ph,x-.12,x+.12,rp-.12,rp+.12,y+yp,y+yp+3.15,'ud')
            m=4
            for i in range(m):
                a=ra+(rb-ra)*i/m;c=ra+(rb-ra)*(i+1)/m;M.cf(ph,x-.2,x+.2,c,a,y+min(ya,yb)+(yb-ya)*i/m-.6,y+ya+(yb-ya)*(i+1)/m+3.0)
def hall(M,k,t0,t1,rf,kinds,stair=False,seed=0):
    # one bay's room: two columns, ceiling beams and lights, machines by the outer wall
    y=k*FL;yb=y+(.3 if k==0 else 0);yt_=y+FL-.9;a=ri(y)+GAL+.6;tm=(t0+t1)/2;c=min(rf,ro(y+FL)-1.6*nr(y+FL));R=random.Random(k*31+seed)
    def pil(t,r):
        for m,w,ya,yc in (('gun',1.15,yb,yt_-.02),('steel',1.6,yb,yb+1.3),('steel',1.6,yt_-1.1,yt_-.01)):
            p=M.P(r,t,0);q=Vector((p.x,0,p.z))
            with M.b.at((q.x,0,q.z),(t-M.tf)/DEG):M.b.box(m,2*w,yc-ya,2*w,0,(ya+yc)/2-M.Y,0,bev=.18 if m=='gun' else 0,G=20)
        p=M.P(r,t,0);M.rc.append((p.x,p.z,1.6,1.6,(t-M.tf)/DEG,yb-M.Y,yt_-M.Y))
    if not stair:
        pil(tm,a+9);pil(tm,c-13)
    for t in ((t0+t1)/2-1,(t0+t1)/2+1):
        if stair and t<t0+2:continue
        w=.45/((a+c)/2)*DEG;M.pw('gun',t-w,t+w,a,ro(y+FL)-1.1*nr(y+FL),yt_-.9,yt_,'u')
    n=2 if c-a<50 else 3
    for i in range(n):
        for t in ((t0+1.,t0+3.) if not stair else (t0+(3.4/a*DEG),t0+(27/a*DEG))):
            r=a+(c-a)*(i+.5)/n;w=2.6/r*DEG;M.pw('gun',t-w*1.15,t+w*1.15,r-1.1,r+1.1,yt_-.4,yt_,'u');M.pw('glowW',t-w,t+w,r-.7,r+.7,yt_-.47,yt_-.4,'u')
    if stair:return
    for i,(t,kd) in enumerate(kinds):
        d=Bld.FD[kd];p=M.P(rf-d-.6,t,yb)
        M.b.furn(kd,p.x,p.y,p.z,ry=(t-M.tf)/DEG,rnd=R);q=M.P(rf-d/2-.6,t,yb);M.rc.append((q.x,q.z,3.0 if kd!='rack' else 1.3,d/2,(t-M.tf)/DEG,yb-M.Y,yb-M.Y+(8 if kd in('rack','machine') else 5)))
KN=(('machine','machine'),('console','desk'),('rack','rack','rack'),('machine','rack'),('desk','console'),('shelf','machine'))
# ---------------- modules ----------------
def bay(s,name,fine):
    M=Mod(name,2.0,s,fine);cols=[(i,i+1.) for i in range(4)] if fine else [(0,1.),(1.,3.),(3.,4.)]
    for k in range(s*NS,s*NS+NS):
        y=k*FL;j=k%NS;r=ro(y)
        plate(M,0.,4.,y,k,False)
        if k==0:
            dw=4.6/r*DEG;cc=[(0.,1.),(1.,2-dw),(2-dw,2+dw),(2+dw,3.),(3.,4.)];facade(M,k,cc,False,door=(2,),plain=(1,3))
            M.sb('panel','o',2-dw,2+dw,10.3,11.1,-1.2,0,'' if fine else 'n');M.sb('dark','o',2-dw,2+dw,-1.4,.28,-1.2,.9)
            if fine:
                for a,c in ((-5.6,-4.45),(4.45,5.6)):M.sw('steel','o',2.,a,c,.28,10.2,-1.6,1.9,'d')
                M.sw('steel','o',2.,-6.2,6.2,10.2,11.6,-1.4,2.1,'');M.sw('glowA','o',2.,-4.4,4.4,10.55,10.72,2.1,2.22)
                for a,c in ((-10.4,-5.4),(5.4,10.4)):
                    p=M.P(r-2.0,2.,0);M.b.box('gun',5.0,9.6,.5,(a+c)/2,5.1,p.z,bev=0);M.rc.append(((a+c)/2,p.z,2.5,.3,0,.3,9.9))
            else:M.sb('dark','o',2-dw,2+dw,.28,10.3,-1.2,-1.1)
        else:facade(M,k,cols,False)
        gallery(M,k,cols,False)
        for t,sd in ((0.,1),(4.,-1)):rib(M,'o',t,y-(1.4 if k==0 else 0),y+FL,sd);rib(M,'i',t,y-(1.4 if k==0 else 0),y+FL,sd)
        if not(k==0):rib(M,'o',2.,y,y+FL,0,False)
        if fine:
            for t,sd in ((0.,1),(4.,-1)):bulkhead(M,t,k,sd)
            rf=knee(M,k,0.,4.,False);kd=KN[(j+s)%6];n=len(kd)
            pos=[.7+2.6*i/(n-1) for i in range(n)] if n>1 else [1.]
            if k==0:pos=[.62,3.38];kd=kd[:2]
            hall(M,k,0.,4.,rf,list(zip(pos,kd)),seed=s)
            wallcols(M,k,0.,4.,False,(2-4.6/r*DEG,2+4.6/r*DEG) if k==0 else None)
            for t in (0.,4.):
                x0,x1=(0,2.4) if t==0 else (-2.4,0);M.cf(t,x0,x1,ro(y+FL)-.5,ro(y)+3.4,y-(1.4 if k==0 else 0),y+FL)
                M.cf(t,x0,x1,ri(y+FL)-3.4 if k else ri(y)-3.4,ri(y)+.4,y-(1.4 if k==0 else 0) if k else -1.4,y+FL if k else FL)
    m=bays(s);at=[4*i+2-0. for i in range(-m,m)] if s else [q for i in range(2,m) for q in (4*i+2,-4*i-2)]
    return M,at,False
def path(q):
    # centre line of the shell's outer/inner corner along the cut
    f=ro if q=='o' else ri
    return lambda y:(f(y),th(y),y)
def girder(M,q,ys,cap=False):
    # the thick rounded beam along a corner of the cut edge
    f=path(q);fine=M.fine;rings=[]
    a,c=(3.4,3.0)
    for y in ys:
        r,t,yy=f(y);C=M.P(r,t,yy);r1,t1,y1=f(y+.5);r0,t0,y0=f(max(0,y-.5));T=(M.P(r1,t1,y1)-M.P(r0,t0,y0)).normalized()
        n=M.S(q,t,y,1)-M.S(q,t,y,0);n=(n-T*n.dot(T)).normalized();b_=T.cross(n);sg=1 if b_.dot(M.P(r,t+1,yy)-C)>0 else -1;b_=b_*sg
        rings.append((C,n,b_))
    def sweep(m,sec,out=True):
        bm=M.b.bm;V=[[bm.verts.new(C+n*u+e*v) for u,v in sec] for C,n,e in rings];L=len(sec);F=[]
        cu=sum(p[0] for p in sec)/L;cv=sum(p[1] for p in sec)/L
        for i in range(len(V)-1):
            for h in range(L):
                g=M.b._f([V[i][h],V[i][(h+1)%L],V[i+1][(h+1)%L],V[i+1][h]],m);g.normal_update()
                ctr=(rings[i][0]+rings[i+1][0])/2+rings[i][1]*cu+rings[i][2]*cv
                if g.normal.dot(g.calc_center_median()-ctr)<0:g.normal_flip()
                F.append(g)
        if cap:
            for e in (0,-1):
                g=M.b._f(V[e],m);g.normal_update();o=V[e][0].co-V[1 if e==0 else -2][0].co
                if g.normal.dot(o)<0:g.normal_flip()
    ch=1.3
    if fine:sweep('steel',[(-a+ch,-c),(a-ch,-c),(a,-c+ch),(a,c-ch),(a-ch,c),(-a+ch,c),(-a,c-ch),(-a,-c+ch)])
    else:sweep('steel',[(-a,-c),(a,-c),(a,c),(-a,c)])
    # brass bands and one thin light line along the outer side
    sweep('brass',[(a-.1,-.9),(a+.22,-.9),(a+.22,-.35),(a-.1,-.35)]) if fine else None
    sweep('glowC',[(a-.1,.35),(a+.12,.35),(a+.12,.7),(a-.1,.7)] if fine else [(a-.1,.2),(a+.12,.2),(a+.12,.75),(a-.1,.75)])
def side(M,k):
    # the cut edge of a storey: armoured wall between the two girders with a tall window
    y=k*FL;fine=M.fine;y1=y+FL
    def W(f,yy,e):
        r=(ri(yy)+1)*(1-f)+(ro(yy)-1)*f;return M.P(r,th(yy)-e/r*DEG,yy)
    Y0=y-(1.4 if k==0 else 0)
    def pan(m,f0,f1,ya,yb,e0,e1,skip='ud'):
        F=(f0,f1);Y=(ya,yb);E=(e0,e1);M.hx(m,lambda i,j,kk:W(F[i],Y[j],E[kk]),skip)
    if not fine:
        out=lambda p:M.P(ro(y),th(y)+3,y)-M.P(ro(y),th(y),y)
        M.grid('panel',lambda f,v:W(f,v,0),(0,.3),(Y0,y1),out);M.grid('panel',lambda f,v:W(f,v,0),(.7,1),(Y0,y1),out);M.grid('gun',lambda f,v:W(f,v,.4),(.3,.7),(Y0,y+2.6),out);M.grid('gun',lambda f,v:W(f,v,.4),(.3,.7),(y+10,y1),out)
        M.room([W(.7,y+2.6,.5),W(.3,y+2.6,.5),W(.3,y+10,.5),W(.7,y+10,.5)],4,1,k*7);return
    pan('panel',0,.3,Y0,y1,2.4,0,'udab');pan('panel',.7,1,Y0,y1,2.4,0,'udab')
    pan('panel',.3,.7,Y0,y+2.6,2.4,.3,'dab');pan('panel',.3,.7,y+10,y1,2.4,.3,'uab')
    pan('glass',.3,.7,y+2.6,y+10,1.3,1.2,'udabn')
    for f in (.3,.4,.5,.6,.7):pan('steel',f-.006,f+.006,y+2.6,y+10,2.55,-.1,'ud')
    pan('steel',.29,.71,y+2.2,y+2.7,2.5,-.9,'');pan('steel',.29,.71,y+9.9,y+10.3,2.5,-.5,'')
    pan('gun',.06,.27,y+1.2,y+10.8,.1,-.45,'n');pan('gun',.73,.94,y+1.2,y+10.8,.1,-.45,'n')
    pan('steel',.09,.24,y+3.4,y+8.6,-.4,-.8,'n');pan('steel',.76,.91,y+3.4,y+8.6,-.4,-.8,'n')
def edge(s,name,fine):
    m=bays(s);B=4.*m;M=Mod(name,B,s,fine);prev=4.*bays(s-1) if s else None
    for k in range(s*NS,s*NS+NS):
        y=k*FL;j=k%NS;n=math.ceil(th(y)-B-1e-6);cols=[(B+i,B+i+1.) for i in range(n)]
        hole=None
        if k>0:hole=((prev if j==0 else B),(k-1)%2,sbase(k-1))
        plate(M,B,B+n,y,k,True,hole);facade(M,k,cols,True);gallery(M,k,cols,True);side(M,k)
        for t in [B]+[t for t in range(int(B)+4,33,4) if t<th(y+FL)-1.2]:
            sd=1 if t==B else 0;rib(M,'o',t,y-(1.4 if k==0 else 0),y+FL,sd);rib(M,'i',t,y-(1.4 if k==0 else 0),y+FL,sd)
            if fine:
                M.cf(t,0 if sd else -2.4,2.4,ro(y+FL)-.5,ro(y)+3.4,y-(1.4 if k==0 else 0),y+FL)
                M.cf(t,0 if sd else -2.4,2.4,ri(y+FL)-3.4 if k else ri(y)-3.4,ri(y)+.4,y-(1.4 if k==0 else 0),y+FL)
            if t+2<th(y+FL)-1.5:rib(M,'o',t+2.,y,y+FL,0,False)
        if fine:
            bulkhead(M,B,k,1);rf=knee(M,k,B,B+n,True);flight(M,B,k);hall(M,k,B,B+4,rf,(),stair=True)
            t=B+4
            while t+4<thw(y+FL,ri(y)+GAL,4):
                clash=hole and abs(hole[0]-t)<.1
                if not clash:
                    kd=KN[(j+s)%6][:2];hall(M,k,t,t+4,rf,list(zip((t+.9,t+3.1),kd)),seed=s+int(t))
                t+=4
            wallcols(M,k,B,B+n,True)
            # the cut edge: closed from a robot's height at its inner line outwards
            for f0,f1 in ((0,.34),(.33,.67),(.66,1)):
                for ya,yb,yy in ((y-(1.4 if k==0 else .9),y+7,y+7),(y+7,y+FL-.9,y+FL)):
                    ra=(ri(y)-2)*(1-f0)+(ro(y)+2)*f0;rb=(ri(y)-2)*(1-f1)+(ro(y)+2)*f1;rm=(ra+rb)/2
                    x1=(th(ya)-B)/DEG*rm+2.5;x0=min((th(yy)-B)/DEG*rm-3.2,x1-3)
                    tc=B+(x0+x1)/2/rm*DEG;p=M.P(rm,tc,0);M.rc.append((p.x,p.z,(x1-x0)/2,(rb-ra)/2+.4,(tc-M.tf)/DEG,ya-M.Y,yb-M.Y))
    y0=s*NS*FL;ys=[y0+6*i for i in range(NS*2+1)] if fine else [y0+12*i for i in range(NS+1)]
    if s==0:ys=[-1.4]+ys[1:]
    girder(M,'o',ys);girder(M,'i',ys)
    return M,[B],True
def gate(name,fine):
    # half of the gate through the petal: a passage 99 m wide and 45 m high under two storeys that carry the wall across
    M=Mod(name,0.,0,fine);X=49.5;zr=lambda r,x:math.sqrt(r*r-x*x);tx=lambda x,r:math.asin(x/r)*DEG
    for k in range(6):
        y=k*FL;f=.3 if k==0 else 0.;a,c=ri(y),ro(y)
        if k<4:
            ta=tx(X+6,c);cols=[(ta,5.),(5.,6.),(6.,7.),(7.,8.)]
            if fine:
                # floor from the passage wall to the bay line
                ya=y-(1.4 if k==0 else .9);yb=y+f;vs=[i/6 for i in range(7)]
                def g(u,v):
                    r=a*(1-v)+(c-.8)*v;t=tx(X+1,r)*(1-u)+8*u;return M.P(r,t,0)
                for yy,m,o in ((yb,'dark',1),(ya,'gun',-1)):M.grid(m,lambda u,v:g(u,v)+Vector((0,yy,0)),(0,.33,.66,1),vs,(0,o,0))
                M.grid('gun',lambda u,v:g(u,0)+Vector((0,v,0)),(0,.33,.66,1),(ya,yb),(0,0,-1))
                M.cp(tx(X+1,(a+c)/2),8.,a,c,ya,yb)
                M.cf(0.,X,X+6,a,zr(c,X+6),ya,yb)
            facade(M,k,cols,False,plain=(0,));gc=[(tx(X+1.2,a+GAL),5.),(5.,6.),(6.,7.),(7.,8.)];gallery(M,k,gc,False)
            for q in ('o','i'):rib(M,q,8.,y-(1.4 if k==0 else 0),y+FL,-1)
            rib(M,'o',6.,y-(1.4 if k==0 else 0),y+FL,0,False)
            # passage wall
            ends=lambda yy:(zr(ri(yy)-1,X),zr(ro(yy)+.5,X));op=[]
            Y0=y-(1.4 if k==0 else .9);Y1=y+FL-.9
            e0,e1=ends(y)
            if not fine:
                M.grid('panel',lambda r,v:M.Q(0,X,r,v),(e0,e1),(Y0,y+3),(-1,0,0));M.grid('gun',lambda r,v:M.Q(0,X,r,v),(e0,e1),(y+9.5,Y1),(-1,0,0));M.room([M.Q(0,X+.3,e0,y+3),M.Q(0,X+.3,e1,y+3),M.Q(0,X+.3,e1,y+9.5),M.Q(0,X+.3,e0,y+9.5)],8,1,k*9)
            else:
                doors=[(e0+20,e0+29),(e1-26,e1-17)] if k==0 else []
                wins=[] if k==0 else [(e0+6+i*12.4,e0+6+i*12.4+9.6) for i in range(5) if e0+6+i*12.4+9.6<e1-5]
                gaps=doors or wins;hh=(f,f+9.6) if doors else (y+3,y+9.5);p=e0
                for g0,g1 in gaps+[(e1,e1)]:
                    if g0-p>.05:
                        M.fb('panel',0,X,X+1.4,p,g0,Y0,Y1,'ud');M.cf(0,X,X+1.4,p,g0,Y0,Y1)
                        if g0-p>5:M.fb('gun',0,X-.35,X,p+1.2,g0-1.2,y+2,y+10,'b')
                    p=g1
                for g0,g1 in gaps:
                    M.fb('panel',0,X,X+1.4,g0,g1,hh[1],Y1,'unf')
                    M.fb('panel',0,X,X+1.4,g0,g1,Y0,hh[0]-.12,'dnf')
                    for r in (g0,g1):M.fb('steel',0,X-.7,X+1.7,r-.5,r+.5,hh[0],hh[1],'ud')
                    M.fb('steel',0,X-.7,X+1.7,g0-.8,g1+.8,hh[1]-.1,hh[1]+.9)
                    if doors:M.fb('glowA',0,X-.82,X-.7,g0+.4,g1-.4,hh[1]+.3,hh[1]+.46,'b');M.cf(0,X,X+1.4,g0,g1,hh[1],Y1)
                    else:
                        M.fb('glass',0,X+.6,X+.7,g0,g1,hh[0],hh[1],'udnfb');M.fb('steel',0,X-.9,X+1.7,g0-.6,g1+.6,hh[0]-.4,hh[0]);M.cf(0,X,X+1.4,g0,g1,Y0,Y1)
        else:
            cols=[(i,i+1.) for i in range(8)];
            if k==4:
                # the bridge over the passage: a girder floor three metres deep
                rr=[a,a+4,a+GAL,a+GAL+12,(a+c)/2+10,c-.8];us=[0,1.,2.,3.,tx(X,(a+c)/2)]
                M.grid('dark',lambda u,r:M.P(r,u,y),(0,1.,2.,3.,4.,5.,6.,7.,8.),rr if fine else [a,a+GAL+1.5],(0,1,0))
                M.grid('gun',lambda u,v:M.P(a,u,v),us,(y-3,y),(0,0,-1));M.grid('gun',lambda u,v:M.P(c-.8,u,v),us,(y-3,y),(0,0,1))
                M.grid('gun',lambda x,r:M.Q(0,x,r,y-3),(0,12,24,36,X+.1),[a-.5,a+17,a+35,a+53,c-.4],(0,-1,0))
                if fine:
                    M.grid('gun',lambda u,r:M.P(r,tx(X+1,r)*(1-u)+8*u,y-.9),(0,.33,.66,1),rr,(0,-1,0))
                M.cp(0.,8.,a,c,y-.9,y);M.cf(0.,0,X+.5,a,c,y-3,y-.5)
            else:plate(M,0.,8.,y,k,False)
            facade(M,k,cols,False,plain=(0,1));gallery(M,k,cols,False)
            for q in ('o','i'):
                rib(M,q,8.,y,y+FL,-1);rib(M,q,4.,y,y+FL,0)
            rib(M,'i',0.,y,y+FL,1);rib(M,'o',6.,y,y+FL,0,False)
        if fine:
            bulkhead(M,8.,k,-1);rf=knee(M,k,4.6 if k<4 else 0.,8.,False)
            if k>=4:
                hall(M,k,0.,4.,rf,[(2.6,'console')],seed=9);hall(M,k,4.,8.,rf,list(zip((4.9,7.1),KN[k%6][:2])),seed=10);wallcols(M,k,0.,8.,False)
                M.cf(4.,-2.4,2.4,ro(y+FL)-.5,ro(y)+3.4,y,y+FL);M.cf(4.,-2.4,2.4,ri(y+FL)-3.4,ri(y)+.4,y,y+FL);M.cf(0.,0,2.4,ri(y+FL)-3.4,ri(y)+.4,y,y+FL)
            else:
                hall(M,k,5.2,8.,rf,[(7.0,KN[k%6][0])],seed=11);wallcols(M,k,tx(X,c),8.,False)
            M.cf(8.,-2.4,0,ro(y+FL)-.5,ro(y)+3.4,y-(1.4 if k==0 else 0),y+FL);M.cf(8.,-2.4,0,ri(y+FL)-3.4 if k else ri(y)-3.4,ri(y)+.4,y-(1.4 if k==0 else 0),y+FL)
    # portal frames on both faces and three in the passage
    a,c=ri(0),ro(0)
    def frame(r0,r1,x0,x1,top,m='steel',hy=30.,hx=12.):
        # jamb x0..x1, a haunch from the jamb into the lintel, lintel up to top; half of it, mirrored by the other half
        M.fb(m,0,x0,x1,r0,r1,-1.4,top,'d' if m!='brass' else 'd');M.fb(m,0,0,x0,r0,r1,45-1.2,top,'ab')
        M.hx(m,lambda i,j,k:M.Q(0,(x0-(hx if (j and not i) else (2.2 if not i else 0))) if not i else x0+.01,(r0,r1)[k],(hy,45-1.1)[j]),'bu')
    frame(zr(c,X+7)-.6,c+4.2,X-1.0,X+7,52.);frame(a-4.2,a+1.2,X-1.0,X+6,51.)
    if fine:
        for r in (c+4.2,):
            M.fb('brass',0,X-.3,X+.5,r,r+.3,-1.4,50.6,'dn');M.fb('brass',0,0,X-.3,r,r+.3,49.8,50.6,'an');M.fb('gun',0,X+1.6,X+5.6,r,r+.5,2,48.,'n');M.fb('gun',0,3,X-14,r,r+.5,45.4,49.,'n')
            M.fb('steel',0,X+2.4,X+4.8,r+.5,r+.9,5,44.,'n')
        for r in (a-4.2,):M.fb('brass',0,X-.3,X+.5,r-.3,r,-1.4,50.0,'df');M.fb('brass',0,0,X-.3,r-.3,r,49.2,50.0,'af');M.fb('gun',0,X+1.4,X+4.8,r-.5,r,2,48.,'f')
        for q in range(3):
            r=a+14+q*21.;frame(r-1.5,r+1.5,X-1.1,X+.05,45.1,'steel')
            M.fb('glowW',0,2.5,20,r+8.5,r+9.7,44.86,45.01,'u')
        M.fb('glowC',0,X-.2,X-.05,a+2,c-2,12.6,12.85,'b')
        M.cf(0,X-1.0,X+7,zr(c,X+7)-.6,c+4.2,-1.4,52);M.cf(0,X-1.0,X+6,a-4.2,a+1.2,-1.4,51)
        M.cf(0,0,X,c-1,c+4.2,43.8,52);M.cf(0,0,X,a-4.2,a+1.2,43.8,51)
    # the shield over the gate, half each side of the middle
    def crest(m,sc,d0,d1):
        cy=61.;P=[(0,cy-9.6*sc),(9*sc,cy-6*sc),(14*sc,cy+1*sc),(11*sc,cy+8*sc),(0,cy+9.6*sc)];bm=M.b.bm;r=ro(cy)
        A=[bm.verts.new(M.S('o',x/r*DEG,yy,d0)) for x,yy in P];B_=[bm.verts.new(M.S('o',x/r*DEG,yy,d1)) for x,yy in P];ctr=sum((v.co for v in A+B_),Vector())/10
        F=[M.b._f(B_,m)]+[M.b._f([A[i],A[i+1],B_[i+1],B_[i]],m) for i in range(4)];M.b._orient(F,lambda p:ctr+Vector((-6,0,0)))
    crest('brass',1.,-.4,2.4);crest('steel',.9,2.4,3.4)
    if fine:crest('gun',.55,3.4,3.9);crest('brass',.3,3.9,4.5)
    return M,[0.],True
def crown(name,fine):
    # half of the top: the last floor, the shell closing over it and an open front towards the plaza
    M=Mod(name,0.,9,fine);Y=NF*FL;A=th(Y);n=12;us=[A*i/n for i in range(n+1)];rl0=ri(Y)
    g=lambda t:max(0,(yt(t)-Y)/(H-Y));lip=lambda t:(rl0+8*g(t),Y+19*g(t))
    prev=4.*bays(8);k=NF;plate(M,0.,math.ceil(A),Y,k,True,(prev,(k-1)%2,sbase(k-1)))
    yy=lambda t,v:Y+(yt(t)-Y)*v
    for v0,v1,m in ((-.03,.24,'panel'),(.24,.74,None),(.74,1.,'panel')):
        for i in range(n):
            t0,t1=us[i],us[i+1];mm=m or ('room' if i<8 else 'panel')
            if mm=='room':
                if fine:
                    M.grid('glass',lambda t,v:M.S('o',t,yy(t,v),-.7),(t0,t1),(v0,v1),lambda p:M.S('o',0,Y,5)-M.S('o',0,Y,0))
                    M.hx('steel',lambda a,b,c:M.S('o',t0+(-.3 if a==0 and i else .3 if a else 0)/ro(Y)*DEG,yy(t0,(v0,v1)[b]),(-1.2,.3)[c]),'ud')
                else:M.room([M.S('o',t0,yy(t0,v0),-.5),M.S('o',t1,yy(t1,v0),-.5),M.S('o',t1,yy(t1,v1),-.5),M.S('o',t0,yy(t0,v1),-.5)],1,1,i)
            else:M.hx(mm,lambda a,b,c:M.S('o',(t0,t1)[a],yy((t0,t1)[a],(v0,v1)[b]),(-1.2,0)[c]),'ab' if fine else 'nab')
    if fine:
        for t in (2.,6.,4.,8.):
            for v in range(3):M.hx('steel' if t%4 else 'gun',lambda a,b,c:M.S('o',t+((-1,1)[a]*(.7 if t%4 else 2.0))/ro(Y)*DEG,yy(t,(v+b)/3),(-.4,1.5)[c]),'nud')
    M.hx('gun',lambda a,b,c:M.S('o',(0,2.4)[a]/ro(Y)*DEG,yy(0,b),(-.4,1.7)[c]),'nauda');M.hx('steel',lambda a,b,c:M.S('o',(0,1.35)[a]/ro(Y)*DEG,yy(0,b),(1.7,3.4)[c]),'nauda')
    # roof from the lip to the ridge, bulging a little
    def roof(t,v,o=0.):
        r0,y0=lip(t);r1,y1=ro(yt(t)),yt(t);return M.P(r0+(r1-r0)*v,t,y0+(y1-y0)*v+5*g(t)*math.sin(PI*v)+o)
    ve=[0,.2,.4,.6,.8,1]
    M.grid('panel',roof,us,ve,(0,1,0))
    if fine:
        M.grid('gun',lambda t,v:roof(t,v,-1.6),us,ve,(0,-1,0))
        for t in (0.,2.,4.,6.,8.):
            for i in range(5):
                w=(.0 if t==0 else -.9,.9);M.hx('steel',lambda a,b,c:roof(max(0,t+w[a]/380*DEG),ve[i+c],(-.2,.9)[b]),'dnf'+('a' if t==0 else ''))
        for t in (1.,3.,5.,7.):
            for i in (1,2,3):M.hx('gun',lambda a,b,c:roof(t+(-3,3)[a]/380*DEG,ve[i]+(.03,.17)[c],(-.2,.45)[b]),'d')
        for t in (1.5,4.5):
            for v in (.3,.55):M.hx('glowW',lambda a,b,c:roof(t+(-2.4,2.4)[a]/380*DEG,v+(0,.016)[c],(-2.15,-1.55)[b]),'u')
        # end wall where the roof comes down, rail and columns
        te=9.;vs=[0,.25,.5,.75,1.];
        for o,m in ((-.5,'panel'),(.5,'panel')):M.grid(m,lambda v,h:(lambda p:M.P((rl0+2)*(1-v)+(ro(yt(te))-3)*v,te+o/380*DEG,Y+(p.y-1.0)*h))(roof(te,v)),vs,(0,1),(1 if o>0 else -1,0,0))
        M.cf(te,-.6,.6,rl0,ro(Y),Y,Y+16)
        rail(M,[(t,rl0+.9) for t in (0.,2.,4.,6.,8.,te-.1)],Y,polar=True)
        for t in (3.4,7.):
            for v in (.28,.6):
                p=roof(t,v,-1.4);h=p.y;M.b.box('gun',2.4,h,2.4,p.x,h/2,p.z,ry=t/DEG,bev=.18,G=30);M.b.box('steel',3.2,1.2,3.2,p.x,.6,p.z,ry=t/DEG,bev=0);M.rc.append((p.x,p.z,1.6,1.6,t/DEG,0,h))
        r7=ro(Y+7)-1.3*nr(Y+7);M.cp(0,A,r7,ro(Y)+.3,Y-.9,Y+7)
        for v0,v1 in ((.25,.5),(.5,.75),(.75,1.)):
            for i in range(0,8,2):
                t=(us[i]+us[i+2])/2;p=roof(t,(v0+v1)/2);L=(ro(yt(t))-lip(t)[0])*(v1-v0)/2
                M.rc.append((p.x,p.z,18,L,t/DEG,p.y-2.4,p.y+1))
        for i in range(0,8,2):
            t=(us[i]+us[i+2])/2;p=roof(t,.12);M.rc.append((p.x,p.z,18,10,t/DEG,p.y-2.2,p.y+.8))
        # bench along the leaning wall
        rf=r7;M.grid('panel',lambda t,v:M.P(rf,t,v),us[:10],(Y,Y+3),(0,0,-1));M.grid('gun',lambda t,r:M.P(r,t,Y+3),us[:10],(rf-.4,ro(Y+3)-1.2),(0,1,0));M.grid('steel',lambda t,v:M.P(rf-.4,t,v),us[:10],(Y+2.6,Y+3),(0,0,-1))
    # ridge and lip beams, joining the girders of the cut edges
    def beam_(f,out,m='steel',a=3.4,c=3.0,line=True):
        ts=[A-1e-4]+[A*i/10 for i in range(9,-1,-1)] if fine else [A-1e-4,A*.8,A*.55,A*.3,0];rings=[]
        for t in ts:
            C=f(t);T=(f(max(-1.,t-.05))-f(t+(.05 if t<A-.1 else 0))).normalized() if t>0 else (f(-.05)-f(.05)).normalized();q=out(t);q=(q-T*q.dot(T)).normalized();e=T.cross(q);rings.append((C,q,e))
        def sweep(m,sec):
            bm=M.b.bm;V=[[bm.verts.new(C+q*u+e*v) for u,v in sec] for C,q,e in rings];L=len(sec);cu=sum(p[0] for p in sec)/L;cv=sum(p[1] for p in sec)/L
            for i in range(len(V)-1):
                for h in range(L):
                    g_=M.b._f([V[i][h],V[i][(h+1)%L],V[i+1][(h+1)%L],V[i+1][h]],m);g_.normal_update();ctr=(rings[i][0]+rings[i+1][0])/2+rings[i][1]*cu+rings[i][2]*cv
                    if g_.normal.dot(g_.calc_center_median()-ctr)<0:g_.normal_flip()
        ch=1.3;sweep(m,[(-a+ch,-c),(a-ch,-c),(a,-c+ch),(a,c-ch),(a-ch,c),(-a+ch,c),(-a,c-ch),(-a,-c+ch)] if fine else [(-a,-c),(a,-c),(a,c),(-a,c)])
        sg=1
        if line:sweep('glowC',[(a-.1,sg*.35),(a+.12,sg*.35),(a+.12,sg*.7),(a-.1,sg*.7)])
        if fine and line:sweep('brass',[(a-.1,-sg*.9),(a+.22,-sg*.9),(a+.22,-sg*.35),(a-.1,-sg*.35)])
    beam_(lambda t:M.P(ro(yt(t)),t,yt(t)),lambda t:M.S('o',t,yt(t),1)-M.S('o',t,yt(t),0))
    beam_(lambda t:M.P(lip(t)[0],t,lip(t)[1]),lambda t:Vector((0,-.35,-1)),'steel',2.4,2.0,True)
    p=M.P(rl0+.5,A,Y)
    with M.b.at((p.x,0,p.z),A/DEG):M.b.box('gun',8.4,9,9,0,0,0,bev=.8 if fine else 0,G=30)
    M.cf(A,-4,4,rl0-4,rl0+5,Y-4.5,Y+4.5)
    return M,[0.],True
def armour(name,fine,part):
    # half of a petal's great armour, in three lengths over the bays: veins along lines of equal share of the petal's width, running
    # together at the top, and rows of overlapping scales between them, each lifted at its lower edge; diagonal lanes stay open to the windows
    M=Mod(name,0.,part*3,fine);YT=640.;C0,C1=((-9.,216.),(216.,432.),(432.,700.))[part]
    def vein(q,u,y0,y1,w0,w1,d0,d1,half=False):
        a,c=max(y0,C0),min(y1,C1)
        if c-a<1:return
        st=12 if fine else 36;ys=sorted({a,c}|{float(v) for v in range(0,700,st) if a+2<v<c-2});n=len(ys)-1;ends=[e for e,v in ((0,y0),(-1,y1)) if C0<v<C1];bm=M.b.bm;rg=[]
        for y in ys:
            w=w0+(w1-w0)*max(0,y)/H;r=(ro if q=='o' else ri)(y);t=u*th(y);c=min(1.6,w*.3);sec=[(-w,d0),(-w,d1-c),(-w+c,d1),(w-c,d1),(w,d1-c),(w,d0)] if not half else [(0,d1),(w-c,d1),(w,d1-c),(w,d0)]
            rg.append([M.S(q,t+x/r*DEG,y,d) for x,d in sec])
        V=[[bm.verts.new(p) for p in r_] for r_ in rg];L=len(V[0]);ctr=lambda i:(sum(rg[i],Vector())+sum(rg[i+1],Vector()))/(2*L)
        for i in range(n):
            o=ctr(i)-(M.S(q,u*th(ys[i]),ys[i],d1)-M.S(q,u*th(ys[i]),ys[i],d0))*(.3)-(M.P(700,1,0)-M.P(700,0,0))*(.0 if not half else .4)
            for h in range(L-1):
                f=M.b._f([V[i][h],V[i][h+1],V[i+1][h+1],V[i+1][h]],'steel' if h in ((2,) if not half else (0,)) else 'gun');f.normal_update()
                if f.normal.dot(f.calc_center_median()-o)<0:f.normal_flip()
        for e in ends:
            f=M.b._f(V[e],'gun');f.normal_update();o=rg[e][0]-rg[1 if e==0 else -2][0]
            if f.normal.dot(o)<0:f.normal_flip()
        if fine:
            # joints every 36 m, a brass line along the crest
            for y in [v for v in range(int(max(y0,0))+24,int(y1)-10,36) if C0<=v and v+5<=C1]:
                w=w0+(w1-w0)*y/H+.7;r=(ro if q=='o' else ri)(y);t=u*th(y);t2=u*th(y+5);a=(0 if half else -w);M.sb('panel',q,(t+a/r*DEG,t2+a/r*DEG),(t+w/r*DEG,t2+w/r*DEG),y,y+5,d0,d1+.7,'na' if half else 'n')
                M.sb('dark',q,(t+a*.45/r*DEG,t2+a*.45/r*DEG),(t+w*.45/r*DEG,t2+w*.45/r*DEG),y+1.6,y+3.4,d1+.6,d1+.95,'na' if half else 'n')
            for i in range(n):
                a=0 if half else -.35;f=(ro if q=='o' else ri);y,y2=ys[i],ys[i+1]
                M.sb('brass',q,(u*th(y)+a/f(y)*DEG,u*th(y2)+a/f(y2)*DEG),(u*th(y)+.35/f(y)*DEG,u*th(y2)+.35/f(y2)*DEG),y,y2,d1-.1,d1+.25,'nud'+('a' if half else ''))
        # colliders per storey
        k=max(0,y0,C0)
        while fine and k<min(y1,C1)-1:
            f=(ro if q=='o' else ri);w=w0+(w1-w0)*k/H;t=u*th(k+6);lo,hi=f(k+12),f(k)
            if q=='o':M.cf(t,0 if half else -w-1,w+1,lo,hi+d1,(k if k else -1.4),k+12)
            else:M.cf(t,0 if half else -w-1,w+1,lo-d1,hi-d0,(k if k else -1.4),k+12)
            k+=12
    vein('o',0.,72.,676.,7.,3.4,-.3,9.,True)
    for u in (.25,.5,.75):vein('o',u,-1.4,YT-4*u,3.6,1.8,-.3,7.)
    vein('i',0.,56.,640.,5.,2.6,.2,6.,True)
    for u in (.25,.5,.75):vein('i',u,-1.4,YT-6,2.6,1.6,.2,5.4)
    def shell_(u0,u1,y0,y1,ins,sl,hand):
        # a tall armour shell between two veins; both ends are cut on the same slant (hand: which side is higher), its foot stands out further
        def at(a,b,d=0.):
            q=a if hand>0 else 1-a;lo=sl*q;hi=1-sl*(1-q);cc=.05*max(0,abs(2*a-1)-.86)/.14;bb=lo+cc+(hi-lo-2*cc)*b;y=y0+(y1-y0)*bb
            t0,t1=u0*th(y)+ins/ro(y)*DEG,u1*th(y)-ins/ro(y)*DEG;return M.S('o',t0+(t1-t0)*a,y,3.0+2.6*(1-bb)+d)
        up=at(.5,.5,9)-at(.5,.5,0)
        def slab(a0,a1,b0,b1,d0,d1,m,edge=None,back=False,n=(6,5),cut=0.):
            # part of the shell from a0..a1, b0..b1, d0..d1 above it, corners cut
            nx,ny=n if fine else (2,1);A=[i/nx for i in range(nx+1)];B=[i/ny for i in range(ny+1)]
            f=lambda a,b,d:at(a0+(a1-a0)*a,b0+(b1-b0)*b,d)
            M.grid(m,lambda a,b:f(a,b,d1),A,B,up);mid=f(.5,.5,(d0+d1)/2)
            if back:M.grid('gun',lambda a,b:f(a,b,d0),A,B,-up)
            for a in (0,1):M.grid(edge or m,lambda b,h:f(a,b,h),B,(d0,d1),lambda p:f(a+(.1 if a else -.1),.5,0)-f(a,.5,0))
            for b in (0,1):M.grid(edge or m,lambda a,h:f(a,b,h),A,(d0,d1),lambda p,b=b:f(.5,b+(.1 if b else -.1),0)-f(.5,b,0))
        slab(0,1,0,1,0,1.7,'gun',back=fine)
        return slab,at
    OPEN={(0,3),(1,1),(2,4),(3,2),(1,5)}
    for c in range(4):
        r=0;y0=(80,18,34,12)[c]
        while True:
            hgt=(92,78,86,70)[(r+c)%4]*(1-.25*y0/H);y1=y0+hgt
            if y1>YT-10:break
            if (c,r) not in OPEN and C0<=(y0+y1)/2<C1:
                u0,u1=c*.25,(c+1)*.25;ym=(y0+y1)/2;W=(u1-u0)*th(ym)/DEG*ro(ym);ins=(7.8-4.*ym/H if c==0 else 4.6-2*ym/H)
                slab,at=shell_(u0,u1,y0,y1,ins,min(.34,W*.2/hgt),1)
                if W>34:
                    v=(r+c)%3
                    if v==0:
                        slab(.09,.91,.56,.95,1.7,2.7,'panel');slab(.09,.56,.06,.51,1.7,2.6,'panel');L=(.62,.91,.06,.51)
                    elif v==1:
                        slab(.09,.62,.05,.95,1.7,2.7,'panel');slab(.68,.91,.55,.95,1.7,2.5,'steel');L=(.68,.91,.06,.5)
                    else:
                        slab(.38,.91,.38,.95,1.7,2.7,'panel');slab(.09,.91,.05,.33,1.7,2.6,'panel');L=(.09,.32,.4,.94)
                    if fine:
                        # cooling louvres in the free field of the shell
                        n=9
                        slab(L[0],L[1],L[2],L[3],1.7,1.76,'dark',n=(1,1))
                        for q in range(n):
                            b0=L[2]+(L[3]-L[2])*(q+.15)/n;b1=L[2]+(L[3]-L[2])*(q+.75)/n;M.hx('gun',lambda i,j,k:at((L[0],L[1])[i],(b0,b1)[j],(1.7,(2.5,1.95)[j])[k]),'n')
                        slab(.02,.98,.006,.022,1.7,1.95,'brass',n=(6,1))
                if fine:
                    for q in range(5):
                        ya,yb=y0+hgt*q/5,y0+hgt*(q+1)/5
                        for h in range(2):
                            t0=u0*th(ya)+ins/ro(ya)*DEG;t1=u1*th(ya)-ins/ro(ya)*DEG;tm=(t0+t1)/2;sl=min(.34,W*.2/hgt);a=(h+.5)/2
                            if (q+.8)/5<sl*a or (q+.2)/5>1-sl*(1-a):continue
                            M.cp((t0,tm)[h],(tm,t1)[h],ro(yb)+2.5,ro(ya)+6.5,ya,yb,4.)
            y0=y1+12*(1-.3*y0/H);r+=1
    return M,[0.],True
# ---------------- bake with the neighbours' floors standing in, export ----------------
def occ(M,mod):
    # what stands next to the module: the floor above, and the floors and cross walls beyond its sides
    O=Mod('occ',M.tf,M.sl,True);y0=M.Y;top=y0+NS*FL
    for k in range(M.sl*NS-1,M.sl*NS+NS+1):
        if k<0 or k>NF:continue
        y=k*FL
        for a,b in ((M.tf-6,M.tf-2.02),(M.tf+2.02,M.tf+6)) if mod=='bay' else ((M.tf-4,M.tf-.02),):O.pw('gun',a,b,ri(y),ro(y)-.8,y-.9,y,'')
        if k==M.sl*NS+NS and mod!='crown':O.pw('gun',M.tf-(2 if mod=='bay' else 0),M.tf+(2 if mod=='bay' else 8),ri(y),ro(y)-.8,y-.9,y,'')
    return O.b
def shell(sl):
    # the wall under the armour
    O=Mod('occ',0.,sl,True);ys=[i*24. for i in range(28)]
    O.grid('gun',lambda t,y:O.S('o',t,y,-.2),[i*2. for i in range(17)],ys,(0,0,1));O.grid('gun',lambda t,y:O.S('i',t,y,-.2),[i*2. for i in range(17)],ys,(0,0,-1));return O.b
def bake(b,oc,ground):
    S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=24;S.render.bake.target='VERTEX_COLORS'
    if not S.world:S.world=bpy.data.worlds.new('w')
    S.world.light_settings.distance=9.0;L=[]
    for q in (b,oc):
        me=bpy.data.meshes.new(q.name);q.bm.to_mesh(me);o=bpy.data.objects.new(q.name,me);S.collection.objects.link(o);L.append(o)
    if ground:
        gp=bpy.data.meshes.new('g');G=900;gp.from_pydata([(-G,-1.0,-G),(G,-1.0,-G),(G,-1.0,G),(-G,-1.0,G)],[],[(0,3,2,1)]);go=bpy.data.objects.new('g',gp);S.collection.objects.link(go);L.append(go)
    o=L[0];me=o.data;ca=me.color_attributes.new('ao','BYTE_COLOR','POINT');me.color_attributes.active_color=ca
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO')
    a=np.zeros(len(me.vertices)*4,dtype=np.float32);ca.data.foreach_get('color',a)
    for q in L:bpy.data.objects.remove(q)
    return [a[0::4]*.68+.32]# deep rooms keep some light
def ship(fn,name,mod):
    reset()
    M,at,mir=fn(name,True);M.done(at,mir)
    if mod=='armour':M.meta['pw']['big']=1
    oc=occ(M,mod) if mod!='armour' else shell(M.sl);old=kit._bake;kit._bake=lambda bs:bake(M.b,oc,M.sl==0)
    try:kit._export(M.b,M.meta)
    finally:kit._bake=old
    F,_,_=fn(name+'_l',False);F.b.name=name+'_l';kit._export(F.b,{},flat=True);print(name,'boxes',len(M.rc),'at',at[:3],len(at))
JOBS={}
for s in range(9):
    JOBS['b%d'%(100+s)]=((lambda n,f,s=s:bay(s,n,f)),'bay');JOBS['b%d'%(110+s)]=((lambda n,f,s=s:edge(s,n,f)),'edge')
JOBS['b119']=(gate,'gate');JOBS['b120']=(crown,'crown');JOBS.update({'b%d'%(121+i):((lambda n,f,i=i:armour(n,f,i)),'armour') for i in range(3)})
if __name__=='__main__':
    for n in sys.argv[1:] or JOBS:ship(JOBS[n][0],n,JOBS[n][1])
