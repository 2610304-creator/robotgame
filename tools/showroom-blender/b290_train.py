# The aerial train of map 2 (V361), the city's version of showroom building b12: src/09d6k-train.js sets it over the ring boulevard and four avenues.
#   python3 b290_train.py [names]   then   PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
#   b290 pier with crosshead    b291 head car (nose to -z)    b293 middle car    b292 one side of a station with its bridge and stairs to the pavement
# The two girders (tops at 13.5 m, 4 m left and right of the middle) are drawn by the page along the curve. y = 0 is the ground, z runs along the line.
# b292 holds the half at +x; the other half is the same piece turned by 180 degrees. What lies at x > 24 (stairs, end of the bridge) is moved out by
# the page where the road is wider. meta.box = colliders [x, z, half x, half z, y0, y1]. No letters: pictograms and a line map only.
import sys
import b280_life as K8
from b280_life import *
from kit import _prep,_arrays
T=13.5;U=11.6;TX=4.          # girder top and underside, distance of a track from the middle
LO=False;BOX=[]
def col(x0,x1,z0,z1,y0,y1):BOX.append([round(v,3) for v in((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,y0,y1)])
def loft(b,m,S):
    # chamfered rectangles [(y, half x, half z, cut)] one over the other
    P=[[b.bm.verts.new(b.M@Vector((x,y,z))) for x,z in((hx-c,-hz),(hx,-hz+c),(hx,hz-c),(hx-c,hz),(-hx+c,hz),(-hx,hz-c),(-hx,-hz+c),(-hx+c,-hz))] for y,hx,hz,c in S]
    for A,B in zip(P,P[1:]):
        for i in range(8):
            j=(i+1)%8;f=b._f([A[i],A[j],B[j],B[i]],m);f.normal_update();c=f.calc_center_median()
            if f.normal.x*c.x+f.normal.z*c.z<0:f.normal_flip()
    f=b._f(P[-1],m);f.normal_update()
    if f.normal.y<0:f.normal_flip()
def band(b,m,P,z0,z1,out,cell=0):
    # ribbon along z over the x,y points P, one material per step; out: a point the faces look away from
    n=max(1,round((z1-z0)/cell)) if cell and not LO else 1
    for (p,q),mm in zip(zip(P,P[1:]),m if isinstance(m,(list,tuple)) else [m]*len(P)):
        if mm is None:continue
        o=(-(q[1]-p[1]),q[0]-p[0],0);c=((p[0]+q[0])/2-out[0])*o[0]+((p[1]+q[1])/2-out[1])*o[1]
        if c<0:o=(-o[0],-o[1],0)
        for i in range(n):
            a,e=z0+(z1-z0)*i/n,z0+(z1-z0)*(i+1)/n;quad4(b,mm,[(p[0],p[1],a),(q[0],q[1],a),(q[0],q[1],e),(p[0],p[1],e)],o)
# ---- pier ----
def column(b,slit=True):
    loft(b,'gun',[(-.3,1.62,2.1,.35),(1.15,1.62,2.1,.35),(1.5,1.3,1.75,.3)])
    if LO:loft(b,'conc',[(1.5,1.12,1.5,.3),(8.6,.95,1.2,.3)])
    else:loft(b,'conc',[(1.5,1.12,1.5,.34),(3.4,1.04,1.38,.33),(6.4,.96,1.24,.31),(8.6,.95,1.2,.3)])
    if slit and not LO:
        for s in(-1,1):
            # a groove with a line of light in it, on the faces the traffic sees
            for x in(-.36,.36):hull4(b,'steel',x,s)
            hullg(b,s)
        for s in(-1,1):bx(b,'glowA',.05,.12,2.6,s*1.645,.72,0,('r' if s>0 else 'l')+'tu')
def zf(y):return 1.5-(y-1.5)/7.1*.3 if y<8.6 else 1.2
def hull4(b,m,x,s):b.hull(m,[(x+q*.09,y,s*(zf(y)+e)) for q in(-1,1) for y in(2.,8.2) for e in(-.05,.13)])
def hullg(b,s):quad4(b,'glowC',[(-.27,2.1,s*(zf(2.1)+.03)),(.27,2.1,s*(zf(2.1)+.03)),(.27,8.1,s*(zf(8.1)+.03)),(-.27,8.1,s*(zf(8.1)+.03))],(0,.04*s,s))
def head(b,W,z=0,side=0):
    # crosshead: grows out of the column in a curve, W to each side; side 1: only the half at +x (stations)
    P=[(8.55,.95,1.2),(9.35,1.35,1.2),(9.95,2.3,1.18),(10.35,3.7,1.12),(10.6,W-.2,1.0)] if not LO else [(8.55,.95,1.2),(9.9,2.3,1.15),(10.55,W-.2,1.0)]
    for s in((1,) if side else(-1,1)):
        for t in(-1,1):
            for (y0,x0,d0),(y1,x1,d1) in zip(P,P[1:]):quad4(b,'conc',[(0,y0,t*d0+z),(s*x0,y0,t*d0+z),(s*x1,y1,t*d1+z),(0,y1,t*d1+z)],(0,0,t))
            quad4(b,'conc',[(0,10.6 if not LO else 10.55,t+z),(s*(W-.2),10.6 if not LO else 10.55,t+z),(s*W,11.0,t+z),(s*W,11.35,t+z),(0,11.35,t+z)][:5],(0,0,t))
        for (y0,x0,d0),(y1,x1,d1) in zip(P,P[1:]):quad4(b,'conc',[(s*x0,y0,-d0+z),(s*x1,y1,-d1+z),(s*x1,y1,d1+z),(s*x0,y0,d0+z)],(s*.3,-1,0))
        yb=P[-1][0];quad4(b,'conc',[(s*(W-.2),yb,-1+z),(s*W,11.0,-1+z),(s*W,11.0,1+z),(s*(W-.2),yb,1+z)],(s,-.5,0));quad4(b,'conc',[(s*W,11.0,-1+z),(s*W,11.35,-1+z),(s*W,11.35,1+z),(s*W,11.0,1+z)],(s,0,0))
        quad4(b,'conc',[(0,11.35,-1+z),(s*W,11.35,-1+z),(s*W,11.35,1+z),(0,11.35,1+z)],(0,1,0))
        bx(b,'steel',2.2 if side else 3.6,.25,1.1,s*TX,11.35,z,'fklr')
        if not LO:bx(b,'glowA',.05,.1,1.2,s*(W+.025),11.1,z,('r' if s>0 else 'l')+'fktu')
def b290(b):
    column(b);head(b,6.35);col(-1.6,1.6,-2.1,2.1,-.3,1.5);col(-1.15,1.15,-1.5,1.5,1.,10.);col(-6.3,6.3,-1.1,1.1,10.2,11.35)
# ---- cars ----
HL=9.5                      # half the length of a car
SEC=[(1.3,13.72),(1.3,12.35),(1.62,12.35),(1.92,12.35),(2.5,12.35),(2.95,13.05),(3.1,14.3),(3.1,14.56),(3.1,15.2),(3.07,15.85),(2.99,17.6),(2.95,18.05),(2.9,18.6),(2.98,19.9),(2.6,20.8),(0,20.8)]   # flat roof: robots ride and fight on it
ZM=['gun','gun','glowC','gun','gun','panel','glowC','panel','glowG','glowM','holo','dark','panel','panel','steel']
def skin(b,S,M,close=None):
    # S: cross-sections [(z, points)] nose to tail, M(i, k): material of the strip i between the sections k and k + 1
    for k,((z0,A),(z1,B)) in enumerate(zip(S,S[1:])):
        for i in range(len(A)-1):
            m=M(i,k)
            if m is None:continue
            for s in(-1,1):
                P=[(s*A[i][0],A[i][1],z0),(s*A[i+1][0],A[i+1][1],z0),(s*B[i+1][0],B[i+1][1],z1),(s*B[i][0],B[i][1],z1)];dx,dy=A[i+1][0]-A[i][0]+B[i+1][0]-B[i][0],A[i+1][1]-A[i][1]+B[i+1][1]-B[i][1]
                quad4(b,m,P,(s*dy,-dx,-.02) if i else (-s,0,0))
    for (z0,A),(z1,B) in zip(S,S[1:]):quad4(b,'dark',[(-A[0][0],A[0][1],z0),(A[0][0],A[0][1],z0),(B[0][0],B[0][1],z1),(-B[0][0],B[0][1],z1)],(0,-1,0))
def cap_(b,z,P,o,mt):
    for s in(-1,1):
        vs=[(s*x,y,z) for x,y in P[:6]];f=b._f([b.bm.verts.new(b.M@Vector(p)) for p in vs],mt(0));f.normal_update()
        if f.normal.z*o<0:f.normal_flip()
    quad4(b,mt(0),[(-P[0][0],P[0][1],z),(P[0][0],P[0][1],z),(P[5][0],P[5][1],z),(-P[5][0],P[5][1],z)],(0,0,o)) if P[5][1]>P[0][1] else quad4(b,mt(0),[(-P[0][0],P[0][1],z),(P[0][0],P[0][1],z),(P[6][0],P[6][1],z),(-P[6][0],P[6][1],z)],(0,0,o))
    for i in range(6 if P[5][1]<=P[0][1] else 5,len(P)-1):
        A,B=P[i],P[i+1];Q=[(-A[0],A[1],z),(A[0],A[1],z),(B[0],B[1],z),(-B[0],B[1],z)] if B[0]>.01 else [(-A[0],A[1],z),(A[0],A[1],z),(0,B[1],z)];quad4(b,mt(i),Q,(0,0,o))
    if P[5][1]<=P[0][1]:
        for s in(-1,1):
            f=b._f([b.bm.verts.new(b.M@Vector((s*x,y,z))) for x,y in(P[0],P[5],P[6])],mt(5));f.normal_update()
            if f.normal.z*o<0:f.normal_flip()
def body(b,z0,z1,wins):
    # straight part: long strips; the window belt is cut into panes between posts, taller ones at the two doors
    M=lambda i,k:None if 8<=i<=10 else ZM[i]
    if LO:
        S=[(1.3,13.72),(1.3,12.35),(2.5,12.35),(3.1,14.3),(3.1,15.3),(2.95,18.1),(2.98,19.9),(2.6,20.8),(0,20.8)];m=['gun','gun','gun','panel','glowM','panel','panel','steel'];skin(b,[(z0,S),(z1,S)],lambda i,k:m[i]);return
    skin(b,[(z0,SEC),(z1,SEC)],M);z=z0
    for a,e,door in wins:
        for s in(-1,1):
            for u,v,dark in((z,a,1),(a,e,0)):
                if v-u<1e-3:continue
                for i in(8,9,10):quad4(b,'dark' if dark else ZM[i],[(s*SEC[i][0],SEC[i][1],u),(s*SEC[i+1][0],SEC[i+1][1],u),(s*SEC[i+1][0],SEC[i+1][1],v),(s*SEC[i][0],SEC[i][1],v)],(s,.05,0))
            if door:
                # leaf edges and a lamp over the door
                for u in(a-.09,e+.09,(a+e)/2):ex(b,'steel',[(s*q,y) for q,y in((3.0,13.1),(3.02,13.05),(3.16,14.3),(3.16,15.2),(3.0,18.62),(2.8,18.6))],u-.07,u+.07)
        z=e
    for s in(-1,1):
        for i in(8,9,10):quad4(b,'dark',[(s*SEC[i][0],SEC[i][1],z),(s*SEC[i+1][0],SEC[i+1][1],z),(s*SEC[i+1][0],SEC[i+1][1],z1),(s*SEC[i][0],SEC[i][1],z1)],(s,.05,0))
    # behind the strips: nothing shines through a seam
    bx(b,'dark',5.5,4.6,z1-z0-.2,0,14.1,(z0+z1)/2,'lr')
def panes(z0,z1,doors):
    L=[];z=z0+.5
    for d in doors+[None]:
        e=(d-1.75) if d is not None else z1-.15
        n=max(1,round((e-.35-z)/2.6));w=(e-.35-z)/n
        for i in range(n):
            if w>.7:L.append((z+i*w,z+(i+1)*w-.35,False))
        if d is not None:L+=[(d-1.6,d-.1,True),(d+.1,d+1.6,False)];z=d+2.1
    return [(a,c,k) for a,c,k in L]
def gang(b,s):
    cap_(b,s*HL,SEC,s,lambda i:'gun');bx(b,'dark',4.6,6.75,.28,0,13.95,s*(HL+.14),('f' if s<0 else 'k')+'lrt')
def deck(b,z0,z1):
    # the roof as a deck: rough plates with joints between them, a line of light along both edges
    if LO:return
    n=max(1,round((z1-z0)/3.2));q=(z1-z0)/n
    for i in range(n):
        for s in(-1,1):bx(b,'dark' if i%2 else 'gun',2.16,.05,q-.12,s*1.14,20.8,z0+q*(i+.5),'fklrt')
    for s in(-1,1):bx(b,'glowA',.1,.05,z1-z0-.3,s*2.42,20.8,(z0+z1)/2,'lrt')
def b293(b):
    body(b,-HL,HL,panes(-HL,HL,[-5.,5.]));deck(b,-HL,HL);col(-2.98,2.98,-HL-.15,HL+.15,12.35,20.85)
    if LO:bx(b,'dark',5.4,6.6,19.6,0,13.4,0,'fk')
    else:gang(b,-1);gang(b,1)
def b291(b):
    zb=-1.2;N=[0,.05,.14,.27,.45,.7,1.] if not LO else [0,.3,1.]
    def sec(t):
        f=(1-(1-t)**2.1)**.62 if t<1 else 1.;w=.60+.40*f;h=.30+.70*f**.86;P=[]
        for i,(x,y) in enumerate(SEC):
            if i==0:P.append((x,y));continue
            if i<5:P.append((1.3+(x-1.3)*w,12.35+.55*(1-f)));continue
            P.append((max(x*w,1.75 if i==5 else 0),12.35+.55*(1-f)+(y-12.35)*(h if i>7 else .80+.20*f)))
        # the lamp line keeps its height, what is above it leans back with the nose
        for i in range(8,len(P)):P[i]=(P[i][0],max(P[i][1],P[i-1][1]+.02))
        return P
    S=[(-HL+(zb+HL)*t,sec(t)) for t in N];n=len(S)-1
    def M(i,k):
        if i<5:return 'gun'
        if i==5 or i==7:return 'panel'
        if i==6:return 'glowP' if k<n-(3 if not LO else 1) else 'glowC'
        if i<=11:return 'dark' if k<n-1 or i==11 else ('dark')
        return 'dark' if k<n-(2 if not LO else 1) else ('panel' if i<14 else 'steel')
    skin(b,S,M);cap_(b,-HL,S[0][1],-1,lambda i:'glowP' if i==6 else 'panel' if i in(5,7) else 'dark' if i>7 else 'gun')
    body(b,zb,HL,panes(zb-.1,HL,[4.6]));deck(b,zb,HL);col(-2.98,2.98,-3.7,HL+.15,12.35,20.85)
    for z0,z1,w,y in((-9.5,-8.3,2.4,17.4),(-8.3,-7.2,2.55,18.6),(-7.2,-5.8,2.75,19.5),(-5.8,-3.7,2.9,20.2)):col(-w,w,z0,z1,12.6,y)
    if not LO:
        gang(b,1)
        for s in(-1,1):ex(b,'brass',[(s*3.09,13.35),(s*3.16,14.0),(s*3.16,14.2),(s*3.,14.2),(s*2.9,13.35)],zb+.2,2.6)
    else:bx(b,'dark',5.4,6.6,.3,0,13.4,HL-.1,'k')
# ---- station: the half at +x ----
P0=14.2;PX0=7.5;PX1=16.5;PZ=45.;GX=24.
SX0=36.3;SX1=42.3;SZ=-15.5;NS=24;GY=.72;RS=(P0-GY)/NS      # stairs to the pavement: top edge at SZ, going down to -z
O0=17.2;O1=22.2;OZ=-8.3;NO=15;OY=21.5;RO=(OY-P0)/NO         # stairs from the bridge to the pavement straight up to the boarding deck, towards +z
DZ=OZ+NO;DM=13.9;DE=24.2;DT=.45                              # the boarding deck, as high as the trains' roofs: its two parts along z, its thickness
def flight(b,x0,x1,z0,dz,y0,rise,n,run=1.,th=1.3):
    # n steps up from the edge (z0, y0) in direction dz; treads, risers with a line of light, a closed sloping underside, side walls that are the parapet
    ya=y0+rise*n;ze=z0+dz*run*n;sl=rise/run
    if LO:
        quad4(b,'conc',[(x0,y0+rise*.5,z0),(x1,y0+rise*.5,z0),(x1,ya,ze),(x0,ya,ze)],(0,1,-dz*.5))
    else:
        for i in range(n):
            z=z0+dz*run*i;y=y0+rise*i;quad4(b,'gun',[(x0,y,z),(x1,y,z),(x1,y+rise-.1,z),(x0,y+rise-.1,z)],(0,0,-dz))
            quad4(b,'glowA',[(x0,y+rise-.1,z),(x1,y+rise-.1,z),(x1,y+rise,z),(x0,y+rise,z)],(0,0,-dz));xm=(x0+x1)/2
            for a,c in((x0,xm),(xm,x1)):quad4(b,'conc',[(a,y+rise,z),(c,y+rise,z),(c,y+rise,z+dz*run),(a,y+rise,z+dz*run)],(0,1,0))
    # underside with a line of light along its middle
    xm=(x0+x1)/2;ul=y0-(0 if y0<2 else .7);uz=z0+dz*(th/sl if y0<2 else 0)
    for u,v,m in((x0,xm-.22,'steel'),(xm-.22,xm+.22,'glowW'),(xm+.22,x1,'steel')):gq(b,m,[(u,ul,uz),(v,ul,uz),(v,ya-th,ze),(u,ya-th,ze)],(0,-1,0),4)
    for i in range(n):
        z=z0+dz*run*(i+.5);y=y0+rise*(i+1);col(x0,x1,z-run/2,z+run/2,max(y-th-.5,y0-.8),y)
    for s,x in((-1,x0-.2),(1,x1+.2)):
        # side walls: a slim beam along the steps, a dark sheet over it, a lit handrail
        lo=[(z0,y0-(.02 if y0<2 else .7)),(z0+dz*(th/sl if y0<2 else 0),y0-(.02 if y0<2 else .7)),(ze,ya-th),(ze,ya+.25),(z0,y0+.25+rise*.5)]
        ez(b,'steel',lo,x-.2,x+.2);ez(b,'panel',[(z0,y0+.25+rise*.5),(ze,ya+.25),(ze,ya+1.45),(z0,y0+1.45)],x-.12,x+.12)
        ez(b,'gun',[(z0-dz*.02,y0+1.45),(ze,ya+1.45),(ze,ya+1.66),(z0-dz*.02,y0+1.66)],x-.2,x+.2)
        if not LO:quad4(b,'glowW',[(x-s*.215,y0+1.5,z0),(x-s*.215,ya+1.5,ze),(x-s*.215,ya+1.6,ze),(x-s*.215,y0+1.6,z0)],(-s,0,0))
        for i in range(0,n,2):
            z=z0+dz*run*(i+min(2,n-i)/2);y=y0+rise*(i+1.);k=min(2,n-i);col(x-.2,x+.2,z-k*run/2,z+k*run/2,max(y-th-.4,y0-.8),y+rise+1.3)
def para(b,x0,z0,x1,z1,y,h=1.55,lit=0,m='panel',bars=True):
    # parapet between two points along x or z: sill, sheet, cap, line of light towards the inside (lit: side of the light)
    ax=abs(x1-x0)>abs(z1-z0);L=abs(x1-x0) if ax else abs(z1-z0);cx,cz=(x0+x1)/2,(z0+z1)/2;w=lambda a,c:(a,c) if ax else (c,a)
    def q(mm,l,t,yy,hh,f,o=0):
        W,D=w(l,t);bx(b,mm,W,hh,D,cx+(0 if ax else o),yy,cz+(o if ax else 0),f)
    if LO:q('panel',L,.4,y,h,'fklrt')
    else:
        q('steel',L,.4,y,.25,'fklrt');q(m,L,.24,y+.25,h-.46,'fk' if ax else 'lr');q('gun',L,.4,y+h-.21,.21,'fklrtu')
        if lit:q('glowW',L-.1,.02,y+h-.15,.09,('k' if lit>0 else 'f') if ax else ('r' if lit>0 else 'l'),lit*.205)
        if bars:
            for i in range(1,max(1,round(L/3.2))):
                u=-L/2+i*L/max(1,round(L/3.2));bx(b,'steel',*( (.16,h-.46,.34) if ax else (.34,h-.46,.16)),cx+(u if ax else 0),y+.25,cz+(0 if ax else u),'fklr')
    col(min(x0,x1)-(0 if ax else .2),max(x0,x1)+(0 if ax else .2),min(z0,z1)-(.2 if ax else 0),max(z0,z1)+(.2 if ax else 0),y,y+h)
def fl(b,m,x0,x1,z0,z1,y,cell=3.,o=1):gq(b,m,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],(0,o,0),cell)
def slab(b,x0,x1,z0,z1,y,h,f='fklr',m='gun'):bx(b,m,x1-x0,h,z1-z0,(x0+x1)/2,y-h,(z0+z1)/2,f)
def itrain(b,m,x,y,z,s,k=1):
    # pictogram: a train from the front over its girder, s high, looking to k * -z
    for i,(mm,P) in enumerate((('glowC',[(-.3,.24),(.3,.24),(.36,.42),(.32,.8),(.2,.98),(-.2,.98),(-.32,.8),(-.36,.42)]),('dark',[(-.23,.58),(.23,.58),(.2,.82),(-.2,.82)]),('dark',[(-.27,.36),(-.12,.36),(-.12,.45),(-.27,.45)]),('dark',[(.27,.36),(.12,.36),(.12,.45),(.27,.45)]),('glowC',[(-.1,0),(.1,0),(.1,.17),(-.1,.17)]))):
        flat(b,mm,[(x+u*s,y+v*s) for u,v in P],z-k*(.012+.03*i))
def linemap(b,x,y,z,R):
    # the ring line with its eight stations and the four lines that go out, as a picture; drawn on a board that looks to -x
    q=lambda m,P,e:quad4(b,m,[(x-e,y+v,z+u) for u,v in P],(-1,0,0))
    def ln(m,u0,v0,u1,v1,t,e):
        d=Vector((u1-u0,v1-v0)).normalized();n=Vector((-d.y,d.x))*t/2;q(m,[(u0+n.x,v0+n.y),(u0-n.x,v0-n.y),(u1-n.x,v1-n.y),(u1+n.x,v1+n.y)],e)
    r=R*.46;C=[(r/math.cos(PI/8)*math.cos(PI/8+i*PI/4),r/math.cos(PI/8)*math.sin(PI/8+i*PI/4)) for i in range(8)]
    for i in range(8):ln('glowC',*C[i],*C[(i+1)%8],.13,.03)
    for i in range(4):
        c,s=math.cos(i*PI/2),math.sin(i*PI/2);ln('glowA',c*r*1.18,s*r*1.18,c*R*(2.3 if s==0 else .98) if s==0 else 0,s*R*.98,.13,.03)
        for j in((1.5,2.3,3.1,4.) if s==0 else(1.5,2.)):
            if j*r>R*2.32:continue
            u,v=c*r*j,s*r*j;q('glowW',[(u-.13,v-.13),(u+.13,v-.13),(u+.13,v+.13),(u-.13,v+.13)],.06)
    for i in range(8):
        u,v=C[i][0]*.72+C[(i+1)%8][0]*.28,C[i][1]*.72+C[(i+1)%8][1]*.28;q('glowW',[(u-.13,v-.13),(u+.13,v-.13),(u+.13,v+.13),(u-.13,v+.13)],.06)
CR=(-36.,-12.,12.,36.)
def b292(b):
    # piers and long crossheads; the half at +x of each
    for z in CR:
        with b.at((0,0,z)):hcol(b)
        W=22.6 if z==12. else 16.6;Y=[(9.0,1.05,1.3),(9.6,2.2,1.3),(10.1,4.8,1.2),(10.5,W-.3,1.05)] if not LO else [(9.0,1.05,1.3),(10.5,W-.3,1.05)]
        for t in(-1,1):
            for (y0,x0,d0),(y1,x1,d1) in zip(Y,Y[1:]):quad4(b,'conc',[(0,y0,z+t*d0),(x0,y0,z+t*d0),(x1,y1,z+t*d1),(0,y1,z+t*d1)],(0,0,t))
            quad4(b,'conc',[(0,10.5,z+t*1.05),(W-.3,10.5,z+t*1.05),(W,11.35,z+t*1.05),(0,11.35,z+t*1.05)],(0,0,t))
        for (y0,x0,d0),(y1,x1,d1) in zip(Y,Y[1:]):quad4(b,'conc',[(x0,y0,z-d0),(x1,y1,z-d1),(x1,y1,z+d1),(x0,y0,z+d0)],(.3,-1,0))
        quad4(b,'conc',[(W-.3,10.5,z-1.05),(W,11.35,z-1.05),(W,11.35,z+1.05),(W-.3,10.5,z+1.05)],(1,0,0));quad4(b,'conc',[(0,11.35,z-1.05),(W,11.35,z-1.05),(W,11.35,z+1.05),(0,11.35,z+1.05)],(0,1,0))
        bx(b,'steel',2.,.25,1.1,TX,11.35,z,'fklr');col(0,1.6,z-2.1,z+2.1,-.3,1.5);col(0,1.25,z-1.6,z+1.6,1.,9.4);col(0,5,z-1.2,z+1.2,9.4,11.35);col(5,W,z-1.05,z+1.05,10.3,11.35)
    # platform: two long beams, slab, floor in cells, warning line, screen with leaves where the train's doors stop
    for x in(8.7,15.2):bx(b,'steel',1.1,2.15,2*PZ,x,11.35,0,'fklru')
    if not LO:
        for i in range(19):bx(b,'gun',5.4,.7,.35,11.95,12.8,-PZ+2.5+i*85/18*1.0,'fku')
    slab(b,PX0,PX1,-PZ,PZ,P0,.7,'fkl');bx(b,'gun',9.,.01,2*PZ,12,13.5,0,'u')
    for u,v in((-PZ,-15.6),(-8.4,PZ)):bx(b,'gun',.02,.7,v-u,PX1-.01,13.5,(u+v)/2,'r')
    if LO:fl(b,'conc',PX0,PX1,-PZ,PZ,P0)
    else:
        fl(b,'steel',PX0,8.1,-PZ,PZ,P0,5);fl(b,'glowA',8.1,8.3,-PZ,PZ,P0,99);fl(b,'gun',8.3,9.3,-PZ,PZ,P0);n=12;q=2*PZ/n
        for i in range(n):fl(b,'conc',9.3,PX1,-PZ+i*q,-PZ+(i+1)*q-(.22 if i<n-1 else 0),P0)
        for i in range(1,n):fl(b,'dark',9.3,PX1,-PZ+i*q-.22,-PZ+i*q,P0,99)
        # blocks to lean on
        for z in(-36.,35.5):cb(b,'gun',1.3,1.5,5.,15.,P0,z,.14);bx(b,'glowA',.03,.1,4.4,14.335,P0+1.,z,'ltu')
        quad4(b,'glowC',[(PX0-.012,13.72,-PZ+.1),(PX0-.012,13.72,PZ-.1),(PX0-.012,13.88,PZ-.1),(PX0-.012,13.88,-PZ+.1)],(-1,0,0))
    col(PX0,PX1,-PZ,PZ,11.35,P0);h=2.1;[col(14.35,15.65,z-2.5,z+2.5,P0,P0+1.5) for z in(-36.,35.5)];D=sorted([s*(19.8*k+9.9)+t for s in(-1,1) for k in(0,1) for t in(-5.,5.)])
    if LO:bx(b,'panel',.3,h,2*PZ,7.75,P0,0,'fklrt')
    else:
        z=-PZ
        for d in D+[None]:
            e=d-2. if d is not None else PZ
            if e-z>.3:
                bx(b,'steel',.36,.22,e-z,7.75,P0,(z+e)/2,'lrfk');bx(b,'panel',.2,h-.42,e-z,7.75,P0+.22,(z+e)/2,'lrfk');bx(b,'gun',.36,.2,e-z,7.75,P0+h-.2,(z+e)/2,'lrfktu');bx(b,'glowC',.02,.08,e-z-.2,7.94,P0+h-.14,(z+e)/2,'r')
            if d is not None:
                for t in(-1,1):bx(b,'brass',.16,h-.1,1.86,7.75,P0+.02,d+t*.97,'lrfkt');bx(b,'steel',.5,h+.25,.2,7.75,P0,d+t*2.02,'lrfkt');flat3(b,d+t*.97,h,t)
                z=d+2.
    col(7.55,7.95,-PZ,PZ,P0,P0+h)
    para(b,16.3,-PZ+.4,16.3,-15.6,P0,lit=-1);para(b,16.3,-8.4,16.3,PZ-.4,P0,lit=-1)
    for s in(-1,1):para(b,7.95,s*(PZ-.2),16.5,s*(PZ-.2),P0,lit=-s,bars=False)
    # canopy in two parts: posts at the back, arms, a thin wing that ends behind the platform's edge, clear of who stands on a train's roof
    top=lambda x:24.4-(x-9.4)*.1
    for z0,z1,Z in((-44.,5.4,(-42.,-30.,-18.,-6.6,3.9)),(25.2,44.,(27.,34.5,42.))):
        X=[9.4,10.6,11.2,13.6,14.2,16.8];m=['panel','glowW','panel','glowW','panel'];band(b,m,[(x,top(x)-.38) for x in X],z0,z1,(10,99),3.4)
        band(b,['gun','blue','gun'],[(9.4,top(9.4)),(10.4,top(10.4)),(15.6,top(15.6)),(16.8,top(16.8))],z0,z1,(12,0),9.9);band(b,'steel',[(9.4,top(9.4)-.38),(9.4,top(9.4))],z0,z1,(12,24));band(b,'steel',[(16.8,top(16.8)-.38),(16.8,top(16.8))],z0,z1,(10,24))
        for z,o in((z0,-1),(z1,1)):quad4(b,'steel',[(9.4,top(9.4)-.38,z),(16.8,top(16.8)-.38,z),(16.8,top(16.8),z),(9.4,top(9.4),z)],(0,0,o))
        if not LO:
            for i in range(1,8):
                z=z0+(z1-z0)*i/8;ex(b,'gun',[(10.5,top(10.5)-.02),(15.5,top(15.5)-.02),(15.5,top(15.5)+.1),(10.5,top(10.5)+.1)],z-.12,z+.12)
        if not LO:band(b,'glowC',[(9.38,top(9.4)-.26),(9.38,top(9.4)-.14)],z0+.1,z1-.1,(12,24))
        col(9.4,16.8,z0,z1,23.2,24.45)
        for z in Z:
            if LO:bx(b,'gun',.7,9.2,.7,15.6,P0,z,'fklr');continue
            ex(b,'gun',[(15.2,P0),(15.95,P0),(15.95,23.3),(15.35,23.3)],z-.3,z+.3);ex(b,'gun',[(15.4,22.0),(15.4,top(15.4)-.39),(10.0,top(10.)-.39),(10.0,top(10.)-.62)],z-.16,z+.16);ex(b,'steel',[(15.0,P0),(16.05,P0),(16.05,P0+.5),(15.1,P0+.5)],z-.45,z+.45);col(15.1,16.05,z-.45,z+.45,P0,23.3)
    # line map between two posts, train pictogram on its back
    if not LO:
        bx(b,'gun',.3,5.4,10.6,15.55,16.4,-24.,'fklrtu');bx(b,'dark',.02,5.,10.2,15.39,16.6,-24.,'l');linemap(b,15.38,19.1,-24.,2.2)
        for z in(-28.3,-19.7):bx(b,'gun',.4,.3,3.4,15.6,18.9,z+(-.3 if z<-24 else .3),'fklrtu')
    else:bx(b,'dark',.3,5.4,10.6,15.55,16.4,-24.,'lr')
    col(15.3,15.8,-29.6,-18.4,16.4,21.8)
    # the boarding deck: as high as the trains' roofs, its edge ends 0.4 m from their sides; robots ride up there, the cars are too low for them.
    # Its stairs begin on the bridge, so that nobody has to pass below it
    for x0,x1,z0,z1 in((7.6,22.6,DZ,DM),(7.6,16.6,DM,DE)):
        fl(b,'conc',x0+(.5 if not LO else 0),x1,z0,z1,OY,3.)
        for a,c,m in((x0,x0+.9,'gun'),(x0+.9,x0+1.5,'glowW'),(x0+1.5,x1,'gun')):gq(b,m,[(a,OY-DT,z0),(c,OY-DT,z0),(c,OY-DT,z1),(a,OY-DT,z1)],(0,-1,0),6)
        col(x0,x1,z0,z1,OY-DT,OY)
    L=DE-DZ;Z=(DZ+DE)/2
    bx(b,'gun',15.,DT,.02,15.1,OY-DT,DZ+.01,'f');bx(b,'gun',6.,DT,.02,19.6,OY-DT,DM-.01,'k');bx(b,'gun',9.,DT,.02,12.1,OY-DT,DE-.01,'k')
    bx(b,'gun',.02,DT,DM-DZ,22.59,OY-DT,(DZ+DM)/2,'r');bx(b,'gun',.02,DT,DE-DM,16.59,OY-DT,(DM+DE)/2,'r');bx(b,'gun',.02,DT,L,7.61,OY-DT,Z,'l')
    bx(b,'gun',.2,.2,L-.4,7.5,OY-.2,Z,'fklrtu');col(7.4,7.6,DZ+.2,DE-.2,OY-.2,OY)
    if not LO:fl(b,'glowA',7.6,7.8,DZ,DE,OY,99);fl(b,'gun',7.8,8.1,DZ,DE,OY,99);bx(b,'glowC',.02,.09,L-.6,7.39,OY-.15,Z,'l')
    para(b,9.5,DZ+.2,17.,DZ+.2,OY,lit=1);para(b,9.5,DE-.2,16.6,DE-.2,OY,lit=-1);para(b,16.4,DM,16.4,DE-.4,OY,lit=-1);para(b,16.6,DM-.2,22.6,DM-.2,OY,lit=-1);para(b,22.4,DZ,22.4,DM-.4,OY,lit=-1,bars=False)
    for z in(8.,15.6,22.8):
        bx(b,'steel',.9,OY-DT-P0,.8,15.7,P0,z,'fklr');col(15.25,16.15,z-.4,z+.4,P0,OY-DT)
        if not LO:ex(b,'steel',[(15.3,18.8),(15.3,19.6),(13.4,21.06),(12.4,21.06)],z-.2,z+.2);col(12.6,15.3,z-.3,z+.3,20.5,OY-DT)
    bx(b,'steel',.9,OY-DT-11.35,1.2,21.9,11.35,12.,'fklr');col(21.45,22.35,11.4,12.6,11.35,OY-DT)
    flight(b,O0,O1,OZ,1,P0,RO,NO)
    # the way out: bridge over the roadway to the stairs on the pavement
    for a,c in((PX1,GX-1),(GX-1,GX+1),(GX+1,36.)):
        if LO:
            if a<GX-1:fl(b,'conc',PX1,42.4,-15.4,-8.6,P0)
            continue
        fl(b,'conc',a,c,-15.4,-8.6,P0,3.)
    if not LO:fl(b,'conc',36.,42.5,-15.4,-8.6,P0,3.)
    def lng(m,x0,x1,y,h,z,d,f):
        # along x, with an edge on both sides of the place where the page stretches it
        for a,c in((x0,GX-1),(GX-1,GX+1),(GX+1,x1)):bx(b,m,c-a,h,d,(a+c)/2,y,z,f)
    for t,z,x0,x1 in((-1,-15.55,PX1,36.1),(1,-8.45,22.6,42.7)):
        if t>0:bx(b,'steel',22.6-PX1,1.6,.5,(PX1+22.6)/2,12.6,z,'fktu');bx(b,'steel',.02,1.6,.5,22.61,14.2,z,'l');col(PX1,22.6,z-.25,z+.25,12.6,P0)
        lng('steel',x0,x1,12.6,1.85,z,.5,'fktu');lng('panel',x0,x1,14.45,1.09,z,.24,'fk');lng('gun',x0,x1,15.54,.21,z,.44,'fktu')
        if not LO:lng('glowW',x0+.1,x1-.2,15.6,.09,z-t*.23,.02,'k' if t<0 else 'f');lng('glowC',PX1+.1,x1-.2,13.35,.12,z+t*.26,.02,'f' if t<0 else 'k')
        col(x0,x1,z-.25,z+.25,12.6,15.75)
    for x0,x1,z,o in((PX1,PX1,0,0),):pass
    bx(b,'steel',.02,3.15,.5,36.09,12.6,-15.55,'r');bx(b,'steel',.02,3.15,.5,42.69,12.6,-8.45,'r')
    for a,c,m in((-15.3,-12.35,'gun'),(-12.35,-11.65,'glowW'),(-11.65,-8.7,'gun')):
        for u,v in((PX1,GX-1),(GX-1,GX+1),(GX+1,36.)):gq(b,m,[(u,13.3,a),(v,13.3,a),(v,13.3,c),(u,13.3,c)],(0,-1,0),6)
    bx(b,'gun',6.7,.01,6.6,39.35,13.3,-12.,'u');col(PX1,42.7,-15.5,-8.5,13.3,P0)
    para(b,42.5,-15.5,42.5,-8.7,P0,lit=-1,bars=False);bx(b,'gun',.4,.9,6.8,42.5,13.3,-12.1,'lrfk');bx(b,'gun',6.2,.9,.02,39.3,13.3,-15.49,'f')
    flight(b,SX0,SX1,SZ-NS,1,GY,RS,NS)
    # what carries them
    with b.at((39.3,0,-11.9)):loft(b,'gun',[(-.3,1.5,1.9,.3),(1.5,1.5,1.9,.3),(1.8,1.2,1.6,.3)]);loft(b,'conc',[(1.8,1.,1.35,.3),(10.4,.85,1.15,.25),(12.4,2.9,1.3,.25),(13.3,2.95,1.35,.25)])
    col(37.8,40.8,-13.8,-10.,-.3,1.6);col(38.3,40.3,-13.25,-10.55,1.5,11.4);col(36.4,42.2,-13.2,-10.6,11.2,13.3)
    with b.at((39.3,0,-26.6)):loft(b,'conc',[(-.3,1.5,.8,.2),(5.4,1.3,.6,.2),(6.4,2.85,.7,.2)])
    col(37.8,40.8,-27.4,-25.8,-.3,6.6)
    # sign at the foot: pictogram and a strip of the line with its stops
    bx(b,'gun',1.5,9.4,.7,44.,.3,-39.2,'fklrt');bx(b,'steel',1.9,.9,1.1,44.,-.1,-39.2,'fklrt');col(43.,45.,-39.8,-38.6,-.2,9.7)
    if not LO:
        bx(b,'glowA',1.54,.1,.74,44.,1.,-39.2,'fklr')
        for k in(1,-1):
            with b.at((44.,0,-39.2),ry=0 if k>0 else PI):
                bx(b,'dark',1.3,7.6,.02,0,1.7,-.36,'f');itrain(b,'glowC',0,7.2,-.371,1.75);bx(b,'glowC',.1,4.4,.02,0,2.2,-.39,'f')
                for i in range(4):bx(b,'glowW',.36,.36,.02,0,2.1+i*1.4,-.42,'f')
    else:bx(b,'glowC',.8,1.4,.02,44.,7.4,-39.56,'f')
def flat3(b,z,h,t):
    # arrow on a gate leaf, on the platform's side: this way the leaves open
    x=7.83+.03;y=P0+1.05;quad4(b,'paintW',[(x,y,z+t*.45),(x,y+.34,z+t*.02),(x,y-.34,z+t*.02)],(1,0,0));quad4(b,'paintW',[(x,y+.12,z+t*.0),(x,y-.12,z+t*.0),(x,y-.12,z-t*.45),(x,y+.12,z-t*.45)],(1,0,0))
def hcol(b):
    # the half at +x of a station's column: open at the middle, where the other half closes it
    def ring(m,S):
        for (y0,a0,d0,c0),(y1,a1,d1,c1) in zip(S,S[1:]):
            A=[(0,-d0),(a0-c0,-d0),(a0,-d0+c0),(a0,d0-c0),(a0-c0,d0),(0,d0)];B=[(0,-d1),(a1-c1,-d1),(a1,-d1+c1),(a1,d1-c1),(a1-c1,d1),(0,d1)]
            for i in range(5):
                n=((0,-1),(1,-1),(1,0),(1,1),(0,1))[i];quad4(b,m,[(A[i][0],y0,A[i][1]),(A[i+1][0],y0,A[i+1][1]),(B[i+1][0],y1,B[i+1][1]),(B[i][0],y1,B[i][1])],(n[0],0,n[1]))
    ring('gun',[(-.3,1.62,2.1,.35),(1.15,1.62,2.1,.35),(1.5,1.3,1.75,.3)]);ring('conc',[(1.5,1.22,1.62,.3),(9.0,1.05,1.3,.3)])
    if not LO:bx(b,'glowA',.05,.12,2.6,1.645,.72,0,'rtu')
NAMES=['b290','b291','b292','b293']
if __name__=='__main__':
    for nm in NAMES:
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            K8.LO=LO;K8.WARM.update(glowG=.4,glowM=.6,glowP=.6,holo=.8);reset();BOX=[];b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else {'box':BOX};export2(b)
