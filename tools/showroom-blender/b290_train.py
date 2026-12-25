# The aerial train of map 2 (V366: bigger and 60 m up): src/09d6k-train.js sets it over the ring boulevard and four avenues.
#   python3 b290_train.py [names]   then   PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
#   b290 pier   b296 pier with the wide crosshead a station rests on   b291 head car (nose to -z), its shell   b293 middle car, its shell
#   b295 / b294 what is inside them, with the leaves of the doors   b292 one side of a station: platform, deck at the height of the trains' roofs, lift tower
#   b297 lift cabin   b298 landing gate   b299 a quarter of the main station (+x, +z); the page adds the other three
# The two girders (tops at 60 m, 7.2 m left and right of the middle) are drawn by the page along the curve. y = 0 is the ground, z runs along the line.
# What lies at x > 30 in b292 (the lift tower) is moved out by the page where the road is wider. meta.box = colliders [x, z, half x, half z, y0, y1].
# Paint 'chrome', 'inS', 'inA' = leaves of doors: the page moves them. 'glass' is drawn apart, see-through. No letters: pictograms and a line map only.
import sys
import b280_life as K8
from b280_life import *
from kit import _prep,_arrays
T=60.;U=57.2;TX=7.5          # girder top and underside, distance of a track from the middle
FY=62.;RF=73.2;HW=5.25;HL=19.7;PC=40.   # floor and roof of the cars, half their width and length, from car to car
# Everything above the floors is drawn for a train 10.5 m wide and 11.2 m high inside out; before it is written it is stretched so that the biggest robot
# (10 m across, 10.8 m high while it walks) fits through every door: cars 1.2 times as wide, stations 1.4 m further from the middle, 2.4 m more height.
def YM(y):return y if y<=64 else y+2.4*min(1,(y-64)/4.5)
def XM(x):a=abs(x);return x if a<=9 else math.copysign(a+1.4*min(1,(a-9)/3.8),x)
def stretch(b,nm):
    fx=(lambda x:x*1.2) if nm in('b291','b293','b294','b295') else XM if nm in('b292','b299') else None
    if not fx:return
    for v in b.bm.verts:v.co.x=fx(v.co.x);v.co.y=YM(v.co.y)
    for q in BOX:x0,x1,y0,y1=fx(q[0]-q[2]),fx(q[0]+q[2]),YM(q[4]),YM(q[5]);q[0],q[2],q[4],q[5]=[round(v,3) for v in((x0+x1)/2,(x1-x0)/2,y0,y1)]
LO=False;BOX=[]
def col(x0,x1,z0,z1,y0,y1,nv=0):BOX.append([round(v,3) for v in((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,y0,y1)]+([1] if nv else []))      # nv: glass, the camera looks through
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

# ---- piers: two blades tied to each other, a head that grows out of them in a curve ----
def blade_(b,z,s):
    S=[(-.3,1.7,1.25,.3),(1.4,1.7,1.25,.3),(1.8,1.42,1.,.28),(24.,1.3,.92,.26),(50.8,1.2,.86,.24)] if not LO else [(-.3,1.6,1.1,.3),(50.8,1.2,.86,.24)]
    with b.at((0,0,z)):
        loft(b,'conc',S)
        if not LO:
            loft(b,'gun',[(-.3,1.76,1.31,.3),(1.42,1.76,1.31,.3),(1.6,1.5,1.05,.28)])
            for x in(-1,1):bx(b,'glowA',.05,.12,1.6,x*1.785,.8,0,'rltu')
def pier(b,W):
    for s in(-1,1):blade_(b,s*2.1,s)
    # ties; a line of light in the groove between the blades, on both faces the traffic sees
    for y in((9.,19.5,30.,40.5) if not LO else(19.5,40.5)):bx(b,'steel',1.5,1.3,2.6,0,y,0,'lrtu')
    if not LO:
        for a,c in((1.6,9.),(10.3,19.5),(20.8,30.),(31.3,40.5),(41.8,50.6)):bx(b,'gun',.5,c-a,.5,0,a,0,'lrfk');bx(b,'glowC',.54,c-a-.8,.2,0,a+.4,0,'lr')
    P=[(50.6,1.2,3.),(52.4,1.9,3.),(54.,3.6,2.8),(55.2,6.2,2.5),(55.9,W-.4,2.1)] if not LO else [(50.6,1.2,3.),(54.,3.6,2.8),(55.9,W-.4,2.1)];yt=U-.35;yb=P[-1][0]
    for s in(-1,1):
        for t in(-1,1):
            for (y0,x0,d0),(y1,x1,d1) in zip(P,P[1:]):quad4(b,'conc',[(0,y0,t*d0),(s*x0,y0,t*d0),(s*x1,y1,t*d1),(0,y1,t*d1)],(0,0,t))
            quad4(b,'conc',[(0,yb,t*2.1),(s*(W-.4),yb,t*2.1),(s*W,yt-.5,t*2.1),(0,yt-.5,t*2.1)],(0,0,t));quad4(b,'gun',[(0,yt-.5,t*2.1),(s*W,yt-.5,t*2.1),(s*W,yt,t*2.1),(0,yt,t*2.1)],(0,0,t))
        for (y0,x0,d0),(y1,x1,d1) in zip(P,P[1:]):quad4(b,'conc',[(s*x0,y0,-d0),(s*x1,y1,-d1),(s*x1,y1,d1),(s*x0,y0,d0)],(s*.3,-1,0))
        quad4(b,'conc',[(s*(W-.4),yb,-2.1),(s*W,yt-.5,-2.1),(s*W,yt-.5,2.1),(s*(W-.4),yb,2.1)],(s,-.5,0));quad4(b,'gun',[(s*W,yt-.5,-2.1),(s*W,yt,-2.1),(s*W,yt,2.1),(s*W,yt-.5,2.1)],(s,0,0))
        quad4(b,'conc',[(0,yt,-2.1),(s*W,yt,-2.1),(s*W,yt,2.1),(0,yt,2.1)],(0,1,0));bx(b,'steel',3.2,.35,2.2,s*TX,yt,0,'fklr')
        if W>20:
            for x in(15.6,24.8):bx(b,'steel',2.2,.35,2.6,s*x,yt,0,'fklr')
        if not LO:bx(b,'glowR',.05,.14,1.6,s*(W+.025),yt-.32,0,('r' if s>0 else 'l')+'fktu')
    quad4(b,'conc',[(-1.2,50.6,-3.),(1.2,50.6,-3.),(1.2,50.6,3.),(-1.2,50.6,3.)],(0,-1,0))
    col(-1.75,1.75,-3.4,3.4,-.3,1.6);col(-1.4,1.4,-3.05,3.05,1.,52.);col(-W,W,-2.2,2.2,54.4,U)
def b290(b):pier(b,9.8)
def b296(b):pier(b,26.4)
# ---- cars ----
SEC=[(2.,60.35),(2.,57.8),(2.7,57.8),(3.1,57.8),(4.1,57.8),(4.85,59.2),(5.2,61.2),(5.25,61.6),(5.25,62.),(5.25,63.5),(5.16,68.9),(5.12,70.2),(5.06,71.6),(4.6,72.6),(3.7,73.2),(0,73.2)]   # flat roof: robots ride and fight on it
ZM=['gun','gun','glowC','gun','gun','panel','glowC','panel','panel','glowM','blue','dark','panel','panel','steel']
IX=4.65;DW=5.4;DT=71.6        # inner wall, half the width and the top of a door
def strip(b,m,i,z0,z1,s,cell=None):
    A,B=SEC[i],SEC[i+1];quad4(b,m,[(s*A[0],A[1],z0),(s*B[0],B[1],z0),(s*B[0],B[1],z1),(s*A[0],A[1],z1)],(s,.05,0))
def sx(y):
    for (x0,y0),(x1,y1) in zip(SEC[8:],SEC[9:]):
        if y0<=y<=y1:return x0+(x1-x0)*(y-y0)/(y1-y0)
def panes(z0,z1,doors):
    # windows between the doors: [from, to]
    L=[];z=z0+.7
    for d in list(doors)+[None]:
        e=d-DW-.7 if d is not None else z1-.7;n=max(1,round((e-z)/4.6));w=(e-z)/n
        if e-z>1.5:L+=[(z+i*w+.22,z+(i+1)*w-.22) for i in range(n)]
        if d is not None:z=d+DW+.7
    return L
def shell(b,z0,z1,doors):
    if LO:
        S=[(2.,60.35),(2.,57.8),(4.1,57.8),(5.2,61.2),(5.25,63.5),(5.1,69.),(4.86,71.6),(3.7,73.2),(0,73.2)];m=['gun','gun','gun','panel','glowM','blue','panel','steel'];skin(b,[(z0,S),(z1,S)],lambda i,k:m[i]);return
    skin(b,[(z0,SEC),(z1,SEC)],lambda i,k:None if 8<=i<=11 else ZM[i]);E=[z0]
    for d in doors:E+=[d-DW,d+DW]
    E.append(z1);W=panes(z0,z1,doors)
    for s in(-1,1):
        for a,c in zip(E[::2],E[1::2]):
            for i in(8,10,11):strip(b,ZM[i],i,a,c,s)
            z=a
            for u,v in [w for w in W if a<w[0]<c]+[(c,c)]:strip(b,'dark',9,z,u,s);z=v
        # depth of the openings: from the shell to the inner wall
        for u,v in W:
            for y,o in((63.5,1),(68.9,-1)):quad4(b,'steel',[(s*IX,y,u),(s*sx(y),y,u),(s*sx(y),y,v),(s*IX,y,v)],(0,o,0))
            for z,o in((u,1),(v,-1)):quad4(b,'steel',[(s*IX,63.5,z),(s*sx(63.5),63.5,z),(s*sx(68.9),68.9,z),(s*IX,68.9,z)],(0,0,o))
        for d in doors:
            quad4(b,'steel',[(s*IX,DT,d-DW),(s*sx(DT),DT,d-DW),(s*sx(DT),DT,d+DW),(s*IX,DT,d+DW)],(0,-1,0));quad4(b,'glowA',[(s*(IX+.02),FY+.012,d-DW),(s*HW,FY+.012,d-DW),(s*HW,FY+.012,d+DW),(s*(IX+.02),FY+.012,d+DW)],(0,1,0))
            for t in(-1,1):
                for i in range(8,12):quad4(b,'brass' if i<11 else 'steel',[(s*IX,SEC[i][1],d+t*DW),(s*SEC[i][0],SEC[i][1],d+t*DW),(s*SEC[i+1][0],SEC[i+1][1],d+t*DW),(s*IX,SEC[i+1][1],d+t*DW)],(0,0,-t))
            bx(b,'glowW',.06,.22,3.,s*(sx(71.)+.02),70.9,d,('r' if s>0 else 'l')+'fktu')
def deck(b,z0,z1):
    if LO:return
    n=max(1,round((z1-z0)/5.));q=(z1-z0)/n
    for i in range(n):
        for s in(-1,1):bx(b,'dark' if i%2 else 'gun',3.,.06,q-.16,s*1.6,RF,z0+q*(i+.5),'fklrt')
    for s in(-1,1):bx(b,'glowA',.14,.06,z1-z0-.4,s*3.42,RF,(z0+z1)/2,'lrt')
def ccols(z0,z1,doors):
    # floor, roof and the walls between the doors; the doors themselves are the page's
    col(-HW,HW,z0,z1,57.8,FY);col(-4.3,4.3,z0,z1,72.3,RF);E=[z0]
    for d in doors:E+=[d-DW,d+DW]
    E.append(z1)
    for s in(-1,1):
        x0,x1=sorted((s*IX,s*HW))
        for a,c in zip(E[::2],E[1::2]):col(x0,x1,a,c,FY,73.)
        for d in doors:col(x0,x1,d-DW,d+DW,DT,73.)
def b293(b):
    shell(b,-HL,HL,(-10.,10.));deck(b,-HL,HL);ccols(-PC/2,PC/2,(-10.,10.))
    for s in(-1,1):cap_(b,s*HL,SEC,s,lambda i:'gun')
    if not LO:
        for s in(-1,1):bx(b,'dark',9.2,12.,.3,0,60.6,s*(HL+.15),('f' if s<0 else 'k')+'lrt')
ZB=-3.
def b291(b):
    # a long low nose: the hood rises first, then the windscreen up to the roof
    N=[0,.03,.09,.18,.3,.44,.6,.78,1.] if not LO else [0,.18,.5,1.]
    sm=lambda t:max(0,min(1,t))**2*(3-2*max(0,min(1,t)))
    def sec(t):
        w=.42+.58*(1-(1-t)**2.4)**.6;h=.20+.80*(.42*(1-(1-t)**2.2)+.58*sm((t-.12)/.88));d=1.1*(1-t)**2.2;P=[]
        for i,(x,y) in enumerate(SEC):
            if i==0:P.append((x,y));continue
            if i<5:P.append((2.+(x-2.)*w,57.8+d));continue
            yy=57.8+d+(y-57.8)*(h if i>9 else h+(1-h)*.42*(9-i)/4 if i>4 else 1);P.append((max(x*w,2.3 if i==5 else 0),yy))
        for i in range(6,len(P)):P[i]=(P[i][0],max(P[i][1],P[i-1][1]+.02))
        return P
    S=[(-HL+(ZB+HL)*t,sec(t)) for t in N];n=len(S)-1
    def M(i,k):
        if i<5:return 'gun'
        if i==6:return 'glowP' if k<(3 if not LO else 1) else 'glowC'
        if i<8:return 'panel'
        t=(N[k]+N[k+1])/2
        if i==8:return 'panel'
        if i in(9,10,11):return 'dark' if t>.34 else 'blue'
        return 'dark' if .3<t<.86 else 'panel'
    skin(b,S,M);cap_(b,-HL,S[0][1],-1,lambda i:'glowP' if i==6 else 'dark' if i>9 else 'panel' if i>4 else 'gun')
    shell(b,ZB,HL,(10.,));deck(b,ZB,HL);cap_(b,HL,SEC,1,lambda i:'gun')
    if not LO:bx(b,'dark',9.2,12.,.3,0,60.6,HL+.15,'klrt')
    ccols(ZB,PC/2,(10.,));col(-5.2,5.2,-7.,ZB,57.8,73.);col(-4.9,4.9,-11.,-7.,57.8,70.6);col(-4.5,4.5,-15.,-11.,57.8,66.6);col(-3.8,3.8,-HL,-15.,58.,63.4)
def inner(b,z0,z1,doors,cab=False):
    if LO:quad4(b,'dark',[(-4.7,FY,z0),(4.7,FY,z0),(4.7,FY,z1),(-4.7,FY,z1)],(0,1,0));return
    ze0,ze1=(z0 if cab else -PC/2),PC/2;c=4.
    for x0,x1,m in((-IX,-3.2,'gun'),(-3.2,-3.05,'glowA'),(-3.05,3.05,'dark'),(3.05,3.2,'glowA'),(3.2,IX,'gun')):gq(b,m,[(x0,FY,ze0),(x1,FY,ze0),(x1,FY,ze1),(x0,FY,ze1)],(0,1,0),c)
    W=panes(z0,z1,doors);E=[ze0]
    for d in doors:E+=[d-DW,d+DW]
    E.append(ze1)
    for s in(-1,1):
        w=lambda m,y0,y1,a,e,x0=IX,x1=None:gq(b,m,[(s*x0,y0,a),(s*(x0 if x1 is None else x1),y1,a),(s*(x0 if x1 is None else x1),y1,e),(s*x0,y0,e)],(-s,0 if x1 is None else -.4,0),c)
        for a,e in zip(E[::2],E[1::2]):
            w('gun',FY,62.5,a,e);w('panel',62.5,63.5,a,e);w('panel',68.9,70.3,a,e);z=a
            for u,v in [q for q in W if a<q[0]<e]+[(e,e)]:w('steel',63.5,68.9,z,u);z=v
            # rail to lean on
            if e-a>4:bx(b,'steel',.22,.3,e-a-1.4,s*4.2,64.9,(a+e)/2,'fklrtu');[bx(b,'gun',.5,.22,.22,s*4.4,64.95,q,'fktu') for q in(a+1.,(a+e)/2,e-1.)]
            w('glowC',70.3,70.5,a,e);w('panel',70.5,DT,a,e)
        w('panel',DT,72.1,ze0,ze1,IX,4.1);gq(b,'glowW',[(s*4.1,72.1,ze0),(s*3.3,72.3,ze0),(s*3.3,72.3,ze1),(s*4.1,72.1,ze1)],(0,-1,0),c);gq(b,'steel',[(s*3.3,72.3,ze0),(0,72.3,ze0),(0,72.3,ze1),(s*3.3,72.3,ze1)],(0,-1,0),c)
        for d in doors:
            for t in(-1,1):bx(b,'brass',.26,9.4,.26,s*4.3,FY+.03,d+t*(DW+.35),'fklrt');bx(b,'brass',.25,.2,.2,s*4.525,71.1,d+t*(DW+.35),'fktu')
            # the two leaves of a door, each of two panels that slide behind one another, both faces
            for t in(-1,1):
                for k,(u,v) in enumerate(((.02,2.7),(2.64,DW+.05))):
                    a,e=sorted((d+t*u,d+t*v))
                    for off,o in((.06+.16*k,1),(.2+.16*k,-1)):
                        q=[(sx(max(62.,y))-off,y) for y in(62.03,63.7,68.7,70.2,71.55)]
                        for (x0,y0),(x1,y1),m in zip(q,q[1:],('chrome','inS','chrome','chrome')):quad4(b,m,[(s*x0,y0,a),(s*x1,y1,a),(s*x1,y1,e),(s*x0,y0,e)],(s*o,0,0))
                        if o>0 and not k:
                            g=[(sx(y)-off+.02,y) for y in(62.4,63.5,68.9,71.2)]
                            for (x0,y0),(x1,y1) in zip(g,g[1:]):quad4(b,'inA',[(s*x0,y0,d+t*.08),(s*x1,y1,d+t*.08),(s*x1,y1,d+t*.24),(s*x0,y0,d+t*.24)],(s,0,0))
                    o0,o1=.06+.16*k,.2+.16*k;quad4(b,'chrome',[(s*(sx(62.1)-o0),62.03,d+t*u),(s*(sx(62.1)-o1),62.03,d+t*u),(s*(sx(71.5)-o1),71.55,d+t*u),(s*(sx(71.5)-o0),71.55,d+t*u)],(0,0,-t))
    # frames at the gangways; a wall with the driver's door towards the nose
    for z,o in((-HL+.1,1),(HL-.1,-1)):
        if cab and z<0:continue
        for s in(-1,1):bx(b,'gun',.83,9.3,.4,s*4.365,FY,z,'fklr');bx(b,'glowC',.05,8.4,.12,s*3.96,FY+.4,z,('l' if s>0 else 'r')+'fk')
        bx(b,'gun',9.4,1.,.4,0,71.3,z,'fku')
    if cab:
        gq(b,'gun',[(-IX,FY,z0),(IX,FY,z0),(IX,DT,z0),(-IX,DT,z0)],(0,0,1),c);gq(b,'gun',[(-IX,DT,z0),(IX,DT,z0),(4.1,72.1,z0),(-4.1,72.1,z0)],(0,0,1),c);bx(b,'dark',4.6,8.2,.1,0,FY,z0+.05,'klrt');bx(b,'glowC',4.9,.16,.12,0,FY+8.3,z0+.06,'klrtu')
        for s in(-1,1):bx(b,'steel',1.6,6.,.08,s*3.5,FY+1.4,z0+.04,'klrtu');bx(b,'glowA',1.2,.1,.1,s*3.5,FY+6.6,z0+.06,'kltru')
def b294(b):inner(b,-HL,HL,(-10.,10.))
def b295(b):inner(b,ZB+.2,HL,(10.,),True)
# ---- parts of stations ----
P0=FY;PX0=12.9;PX1=25.;PZ=62.;OY=RF;DS=(-50.,-30.,-10.,10.,30.,50.)      # platform, deck at the height of the roofs, where the doors stop
def para(b,x0,z0,x1,z1,y,h=2.2,lit=0,m='panel',bars=True):
    # parapet between two points along x or z: sill, sheet, cap, line of light towards the inside (lit: side of the light)
    ax=abs(x1-x0)>abs(z1-z0);L=abs(x1-x0) if ax else abs(z1-z0);cx,cz=(x0+x1)/2,(z0+z1)/2;w=lambda a,c:(a,c) if ax else (c,a)
    def q(mm,l,t,yy,hh,f,o=0):
        W,D=w(l,t);bx(b,mm,W,hh,D,cx+(0 if ax else o),yy,cz+(o if ax else 0),f)
    if LO:q('panel',L,.4,y,h,'fklrt')
    else:
        q('steel',L,.5,y,.35,'fklrt');q(m,L,.28,y+.35,h-.65,'fk' if ax else 'lr');q('gun',L,.5,y+h-.3,.3,'fklrtu')
        if lit:q('glowW',L-.1,.02,y+h-.21,.12,('k' if lit>0 else 'f') if ax else ('r' if lit>0 else 'l'),lit*.255)
        if bars:
            for i in range(1,max(1,round(L/5.))):
                u=-L/2+i*L/max(1,round(L/5.));bx(b,'steel',*((.24,h-.65,.42) if ax else (.42,h-.65,.24)),cx+(u if ax else 0),y+.35,cz+(0 if ax else u),'fklr')
    col(min(x0,x1)-(0 if ax else .25),max(x0,x1)+(0 if ax else .25),min(z0,z1)-(.25 if ax else 0),max(z0,z1)+(.25 if ax else 0),y,y+h)
def fl(b,m,x0,x1,z0,z1,y,cell=4.,o=1):gq(b,m,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],(0,o,0),cell)
def tiles(b,x0,x1,z0,z1,y,q=6.2):
    # a floor of large plates with dark joints
    if LO:return fl(b,'conc',x0,x1,z0,z1,y)
    n=max(1,round((z1-z0)/q));w=(z1-z0)/n;fl(b,'dark',x0,x1,z0,z1,y-.02,99)
    for i in range(n):fl(b,'conc',x0+.04,x1-.04,z0+i*w+.09,z0+(i+1)*w-.09,y)
def edge(b,z0,z1,y,x=PX0,scr=None):
    # the edge beside a train: steel, a warning line; scr: the screens between the places where the doors stop
    fl(b,'steel',x,x+.5,z0,z1,y,8);fl(b,'glowA',x+.5,x+.8,z0,z1,y,99);fl(b,'gun',x+.8,x+2.2,z0,z1,y,8)
    if scr is None:return
    z=z0
    for d in [q for q in DS if z0<q<z1]+[None]:
        e=d-5.9 if d is not None else z1
        if e-z>1.:para(b,x+.35,z,x+.35,e,y,lit=1,bars=False)
        if d is not None:
            if not LO:
                for t in(-1,1):bx(b,'brass',.7,2.7,.35,x+.35,y,d+t*5.9,'fklrt')
            z=d+5.9
def glassq(b,P,o):
    if not LO:quad4(b,'glass',P,o)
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
# ---- lift tower: shaft 15 x 15 m, ground door to -z, doors of the two upper stops to -x ----
TOP=91.2      # (drawn for 12 x 12 m and made 1.25 times as wide)
def lift(b,cx,cz):
    with b.at((cx,0,cz),sc=(1.25,1,1.25)):
        for sx_ in(-1,1):
            for sz in(-1,1):
                x,z=sx_*5.35,sz*5.35
                if LO:bx(b,'gun',1.3,TOP-.5,1.3,x,-.3,z,'fklr')
                else:
                    loft_=[(-.3,.95,.95,.2),(3.,.95,.95,.2),(3.6,.65,.65,.16),(TOP-4.,.65,.65,.16)]
                    with b.at((x,0,z)):loft(b,'gun',loft_)
                    for a,c in((4.,TOP-5.),):bx(b,'glowC',.16,c-a,.05,x,a,z+sz*.675,('k' if sz>0 else 'f')+'lr')
        rings=(14.4,24.,33.4,42.8,52.,60.9,72.45,86.8) if not LO else(14.4,33.4,60.9,86.8)
        for y in rings:
            h=1.05 if y in(60.9,72.45) else .7
            for s in(-1,1):
                bx(b,'steel',9.4,h if s>0 or y<60 or y>86 else .7,.6,0,y,s*5.5,'fktu')
                if s>0 or y not in(72.45,):bx(b,'steel',.6,h,9.4,s*5.5,y,0,'lrtu')
                else:bx(b,'steel',.6,.75,9.4,s*5.5,y,0,'lrtu')
        if not LO:
            # panes, bracing at the back, guide rails
            Y=[3.]+[y for y in rings]
            for y0,y1 in zip(Y,Y[1:]):
                y0+=.7;glassq(b,[(5.5,y0,-4.7),(5.5,y0,4.7),(5.5,y1,4.7),(5.5,y1,-4.7)],(1,0,0));glassq(b,[(-4.7,y0,5.5),(4.7,y0,5.5),(4.7,y1,5.5),(-4.7,y1,5.5)],(0,0,1))
                if y0>12:glassq(b,[(-4.7,y0,-5.5),(4.7,y0,-5.5),(4.7,y1,-5.5),(-4.7,y1,-5.5)],(0,0,-1))
                if y1<61.5:glassq(b,[(-5.5,y0,-4.7),(-5.5,y0,4.7),(-5.5,y1,4.7),(-5.5,y1,-4.7)],(-1,0,0))
                if y1<61.5:b.beam('steel',(5.45,y0,-4.7),(5.45,y1,4.7),.3,.3);b.beam('steel',(-4.7,y0,5.45),(4.7,y1,5.45),.3,.3)
            for z in(-3.,3.):bx(b,'brass',.3,TOP-6.,.3,5.05,.8,z,'fkl')
        bx(b,'gun',11.,3.3,.9,0,-.3,5.45,'fkt');bx(b,'gun',.9,3.3,11.,5.45,-.3,0,'lrt');bx(b,'gun',.9,3.3,11.,-5.45,-.3,0,'lrt')
        # machine room, landing light
        b.hull('gun',[(s*6.2,87.5,t*6.2) for s in(-1,1) for t in(-1,1)]+[(s*6.2,89.8,t*6.2) for s in(-1,1) for t in(-1,1)]+[(s*4.9,TOP,t*4.9) for s in(-1,1) for t in(-1,1)])
        if not LO:
            for s in(-1,1):bx(b,'glowA',12.46,.14,.04,0,88.5,s*6.22,'k' if s>0 else 'f');bx(b,'glowA',.04,.14,12.46,s*6.22,88.5,0,'r' if s>0 else 'l')
            bx(b,'glowW',7.,.06,7.,0,87.44,0,'u')
        # ground door: frame, a roof over it, the sign with the train
        for s in(-1,1):bx(b,'brass',.5,13.7,1.,s*4.85,.3,-6.1,'flrt')
        bx(b,'gun',13.4,.9,4.6,0,14.1,-8.2,'fklrt');fl(b,'steel',-6.7,6.7,-10.5,-5.9,14.1,4.,-1);bx(b,'glowW',10.,.05,.5,0,14.06,-8.6,'fklru')
        if not LO:bx(b,'glowA',13.44,.12,4.64,0,14.4,-8.2,'fklr')
    with b.at((cx,15.,cz),sc=(1.25,1.25,1.25)):
        bx(b,'dark',7.4,4.,.5,0,0,-9.9,'fklrt')
        if not LO:itrain(b,'glowC',-1.6,.35,-10.16,3.1);flat(b,'glowW',[(1.,1.6),(2.6,1.6),(1.8,3.3)],-10.17);flat(b,'glowW',[(1.55,.5),(2.05,.5),(2.05,1.65),(1.55,1.65)],-10.17)
        else:bx(b,'glowC',3.,2.4,.02,-1.6,.8,-10.17,'f')
    C=lambda x0,x1,z0,z1,y0,y1:col(cx+x0*1.25,cx+x1*1.25,cz+z0*1.25,cz+z1*1.25,y0,y1,1)
    for s in(-1,1):
        for t in(-1,1):C(s*5.35-.75,s*5.35+.75,t*5.35-.75,t*5.35+.75,-.3,TOP-3.)
    C(5.1,6.,-6.,6.,-.3,TOP-3.);C(-6.,6.,5.1,6.,-.3,TOP-3.);C(-6.,6.,-6.,-5.1,14.1,TOP-3.);C(-6.,-5.1,-6.,6.,-.3,60.9);C(-6.,-5.1,-4.6,4.6,72.45,RF);C(-6.,-5.1,-6.,6.,86.8,TOP-3.);C(-6.2,6.2,-6.2,6.2,87.5,TOP);C(-6.7,6.7,-10.5,-6.,14.1,15.);C(-3.7,3.7,-10.2,-9.6,15.,20.)
def b297(b):
    with b.at((0,0,0),sc=(1.25,1,1.25)):cabin(b)
def cabin(b):
    # cabin: floor at y = 0
    G=4.95;H=13.2
    bx(b,'gun',2*G,.7,2*G,0,-.7,0,'fklru')
    if LO:fl(b,'conc',-G,G,-G,G,0,99);bx(b,'glowW',2*G,.6,2*G,0,H,0,'fklru');return
    fl(b,'glowA',-G,G,-G,G,0,99);fl(b,'dark',-G+.35,G-.35,-G+.35,G-.35,.02,2.5)
    for s in(-1,1):
        for t in(-1,1):bx(b,'steel',.42,H,.42,s*(G-.21),0,t*(G-.21),'fklr')
    bx(b,'gun',2*G,.65,2*G,0,H,0,'fklrt');fl(b,'steel',-G,G,-G,G,H,3.,-1)
    for a in(-1,1):bx(b,'glowW',7.6,.05,.5,0,H-.05,a*3.,'ufklr')
    for w in(0,1):
        # closed sides: sheet, handrail, pane
        with b.at((0,0,0),ry=0 if w else PI/2):bx(b,'panel',2*G-.9,2.,.2,0,.05,G-.15,'fkt');bx(b,'brass',2*G-.9,.22,.3,0,2.9,G-.5,'fktu');glassq(b,[(-G+.45,2.05,G-.15),(G-.45,2.05,G-.15),(G-.45,H,G-.15),(-G+.45,H,G-.15)],(0,0,1));bx(b,'glowC',2*G-1.,.1,.03,0,1.6,G-.27,'ftu')
    gatel(b,-G+.1,'z',H);gatel(b,-G+.1,'x',H)
def gatel(b,p,ax,H,W=4.6):
    # two folding leaves of slats in the plane z = p (or x = p); the page folds them towards the jambs
    V=lambda u,y,o:(u,y,p+o) if ax=='z' else (p+o,y,u);nn=(0,0,-1) if ax=='z' else(-1,0,0);nb=tuple(-v for v in nn)
    for s in(-1,1):
        n=6;w=W/n
        for i in range(n):
            a,c=s*(i*w+.05),s*((i+1)*w-.05)
            for o,N in((-.08,nn),(.08,nb)):
                quad4(b,'chrome',[V(a,.06,o),V(c,.06,o),V(c,3.4,o),V(a,3.4,o)],N);quad4(b,'inS',[V(a,3.4,o),V(c,3.4,o),V(c,8.6,o),V(a,8.6,o)],N);quad4(b,'chrome',[V(a,8.6,o),V(c,8.6,o),V(c,H-.35,o),V(a,H-.35,o)],N)
        for o,N in((-.12,nn),(.12,nb)):quad4(b,'inA',[V(s*.05,.4,o),V(s*.2,.4,o),V(s*.2,H-.7,o),V(s*.05,H-.7,o)],N)
def b298(b):
    if LO:quad4(b,'chrome',[(-5.75,0,0),(5.75,0,0),(5.75,12.5,0),(-5.75,12.5,0)],(0,0,-1));return
    with b.at((0,0,0),sc=(1.25,1,1)):gatel(b,0,'z',12.8)
# ---- a station: the half at +x ----
EC=(43.1,-30.)
def bridge(b,y,x0,x1,z0,z1):
    tiles(b,x0,x1,z0,z1,y,4.6)
    for z,o in((z0,-1),(z1,1)):bx(b,'steel',x1-x0,1.5,.5,(x0+x1)/2,y-1.5,z-o*.25,'fku');bx(b,'glowC',x1-x0-.2,.14,.03,(x0+x1)/2,y-.6,z+o*.015,'f' if o<0 else 'k');para(b,x0,z-o*.25,x1,z-o*.25,y,lit=-o,bars=False)
    for a,c,m in((z0+.5,z0+2.,'gun'),(z0+2.,z0+2.5,'glowW'),(z0+2.5,z1-2.5,'gun'),(z1-2.5,z1-2.,'glowW'),(z1-2.,z1-.5,'gun')):fl(b,m,x0,x1,a,c,y-1.,5.,-1)
    col(x0,x1,z0,z1,y-1.5,y)
def b292(b):
    BZ0,BZ1=EC[1]-6.1,EC[1]+6.1;DZ=46.
    for x in(14.2,23.4):bx(b,'steel',1.6,4.,2*PZ,x,U,0,'fklru')
    if not LO:
        for i in range(20):bx(b,'gun',7.7,1.7,.5,18.8,58.8,-PZ+3.1+i*6.21,'fku')
        for x in(13.38,24.22):bx(b,'glowC',.03,.16,2*PZ-.4,x,59.6,0,'l' if x<20 else 'r')
    bx(b,'gun',PX1-PX0,.8,2*PZ,(PX0+PX1)/2,61.2,0,'fklr')
    for x0,x1,m in((PX0,17.2,'gun'),(17.2,17.6,'glowW'),(17.6,20.,'gun'),(20.,20.4,'glowW'),(20.4,PX1,'gun')):fl(b,m,x0,x1,-PZ,PZ,61.2,8.,-1)
    edge(b,-PZ,PZ,P0,scr=1);tiles(b,PX0+2.2,PX1,-PZ,PZ,P0);col(PX0,PX1,-PZ,PZ,U,P0)
    for s in(-1,1):para(b,PX0+.6,s*(PZ-.25),PX1,s*(PZ-.25),P0,lit=-s,bars=False)
    # back: parapet, posts that carry the upper deck, panes between them
    for a,c in((-PZ,BZ0),(BZ1,PZ)):para(b,PX1-.25,a,PX1-.25,c,P0,lit=-1)
    Z=[-45.,BZ0-.5,BZ1+.5,-12.5,0.,12.5,23.5,34.5,45.]
    for z in Z:
        if LO:bx(b,'gun',1.,RF-P0,.9,24.3,P0,z,'fklr')
        else:
            bx(b,'steel',1.5,.7,1.4,24.1,P0,z,'fklrt');ex(b,'gun',[(23.7,P0),(24.9,P0),(24.9,RF-.7),(23.9,RF-.7)],z-.42,z+.42);ex(b,'gun',[(23.95,69.2),(23.95,RF-.7),(14.4,RF-.7),(14.4,RF-1.05)],z-.24,z+.24);bx(b,'glowA',.03,2.6,.16,23.68,64.2,z,'l')
        col(23.6,24.9,z-.45,z+.45,P0,RF-.6)
    if not LO:
        for a,c in zip(Z,Z[1:]):
            if a<BZ0 and c>BZ1:continue
            glassq(b,[(24.8,P0+2.2,a+.45),(24.8,P0+2.2,c-.45),(24.8,RF-.8,c-.45),(24.8,RF-.8,a+.45)],(1,0,0));bx(b,'steel',.2,.25,c-a-.9,24.8,67.4,(a+c)/2,'lrtu')
        # line map on the back wall
        bx(b,'gun',.4,7.6,11.6,24.35,64.6,6.25,'fklrtu');bx(b,'dark',.02,7.,11.,24.14,64.9,6.25,'l')
        with b.at((24.13,68.4,6.25),sc=(1.,1.45,1.3)):linemap(b,0,0,0,2.2)
    else:bx(b,'dark',.4,7.6,11.6,24.35,64.6,6.25,'lr')
    for z in(-54.,18.,29.,52.):
        cb(b,'gun',2.,2.3,6.5,20.5,P0,z,.2);col(19.5,21.5,z-3.25,z+3.25,P0,P0+2.3)
        if not LO:bx(b,'glowA',.03,.14,5.8,19.485,P0+1.5,z,'ltu')
    # the upper deck, as high as the trains' roofs
    bx(b,'gun',PX1-PX0+.1,.6,2*DZ,(PX0+PX1)/2-.05,RF-.6,0,'fklr')
    for x0,x1,m in((12.8,15.4,'steel'),(15.4,16.,'glowW'),(16.,21.,'steel'),(21.,21.6,'glowW'),(21.6,PX1,'steel')):fl(b,m,x0,x1,-DZ,DZ,RF-.6,6.,-1)
    edge(b,-DZ,DZ,OY,x=12.8);tiles(b,15.,PX1,-DZ,DZ,OY);col(12.8,PX1,-DZ,DZ,RF-.6,OY)
    for a,c in((-DZ,BZ0),(BZ1,DZ)):para(b,PX1-.25,a,PX1-.25,c,OY,lit=-1)
    for s in(-1,1):para(b,13.6,s*(DZ-.25),PX1,s*(DZ-.25),OY,lit=-s,bars=False)
    # a wing of ribs and panes curves over it, clear of whoever stands on a train
    C=[(25.3,RF-.4),(26.5,77.5),(26.6,81.8),(25.1,85.4),(21.2,87.5),(15.2,88.1)];R=[-45.5,BZ0-.6,BZ1+.6,-12.5,0.,12.5,23.5,34.5,45.5]
    for i,z in enumerate(R):
        for (x0,y0),(x1,y1) in (zip(C,C[1:]) if not LO else zip(C[::2]+C[-1:],C[2::2]+C[-1:])):
            if abs(x0-x1)+abs(y0-y1)>.1:b.beam('steel' if not LO else 'gun',(x0,y0,z),(x1,y1,z),.45,.7)
        col(25.,26.9,z-.3,z+.3,RF,85.)
    for a,c in zip(R,R[1:]):
        gap=a<BZ0 and c>BZ1
        for k,((x0,y0),(x1,y1)) in enumerate(zip(C,C[1:])):
            if gap and k<3:continue
            nx,ny=(y1-y0),-(x1-x0);h=math.hypot(nx,ny);nx/=h;ny/=h;P=lambda o:[(x0+nx*o,y0+ny*o,a),(x1+nx*o,y1+ny*o,a),(x1+nx*o,y1+ny*o,c),(x0+nx*o,y0+ny*o,c)]
            if k==3:quad4(b,'panel',P(.3),(nx,ny,0));quad4(b,'steel',P(.1),(-nx,-ny,0));not LO and quad4(b,'glowW',[(x0-.3+(x1-x0)*.4,y0-.25+(y1-y0)*.4,a+.4),(x0-.3+(x1-x0)*.55,y0-.25+(y1-y0)*.55,a+.4),(x0-.3+(x1-x0)*.55,y0-.25+(y1-y0)*.55,c-.4),(x0-.3+(x1-x0)*.4,y0-.25+(y1-y0)*.4,c-.4)],(-nx,-ny,0))
            else:glassq(b,P(.1),(nx,ny,0))
    b.beam('gun',(15.2,88.1,-45.5),(15.2,88.1,45.5),.5,.6);b.beam('panel',(25.3,85.4,-45.5),(25.3,85.4,45.5),.5,.6)
    if not LO:bx(b,'glowC',.03,.16,90.4,14.93,88.02,0,'l')
    col(15.,25.4,-45.5,45.5,85.2,88.4)
    for y in(P0,OY):bridge(b,y,PX1,EC[0]-7.35,BZ0,BZ1)
    lift(b,*EC)
# ---- the main station: a hall over the crossing on four lift towers. The quarter at +x, +z ----
BX=53.6;BZ=67.5;EB=(44.,57.5);RX=57.6;RZ=72.
def ry_(x,z):return 89.5+23.*(1-(z/RZ)**2)+.0017*x*x
def haunch(z,z1,y0,y1):t=max(0,min(1,z/z1));return y1+(y0-y1)*t**2.6      # underside of the big beams: from the towers up to the middle
def plate(b,m,P,n):
    # a web: strips between a curved lower and a straight upper edge, both faces and its underside; P: list of (u, y low, y high), n: function to space
    for (u0,l0,h0),(u1,l1,h1) in zip(P,P[1:]):
        for t in(-1,1):quad4(b,m,[n(u0,l0,t),n(u1,l1,t),n(u1,h1,t),n(u0,h0,t)],Vector(n(0,0,t))-Vector(n(0,0,0)))
        quad4(b,m,[n(u0,l0,-1),n(u1,l1,-1),n(u1,l1,1),n(u0,l0,1)],(0,-1,0))
def b299(b):
    N=6 if not LO else 3
    # beams on the towers: lengthwise at two places, crosswise under the tracks
    for x in(37.6,50.4):plate(b,'panel',[(50.3*i/N,haunch(50.3*i/N,50.3,45.,56.),61.) for i in range(N+1)],lambda u,y,t,x=x:(x+t*.55,y,u))
    for z in(51.1,63.9):plate(b,'panel',[(36.7*i/N,haunch(36.7*i/N,36.7,45.,53.6),U if 36.7*i/N<12.8 else 61.) for i in range(N+1)],lambda u,y,t,z=z:(u,y,z+t*.55))
    if not LO:
        for x,o in((50.98,1),(37.02,-1)):
            for i in range(N):u0,u1=50.3*i/N,50.3*(i+1)/N;quad4(b,'glowC',[(x,haunch(u0,50.3,45.,56.)+.35,u0),(x,haunch(u1,50.3,45.,56.)+.35,u1),(x,haunch(u1,50.3,45.,56.)+.6,u1),(x,haunch(u0,50.3,45.,56.)+.6,u0)],(o,0,0))
    for x0,x1,z0,z1 in((PX0,36.5,0,BZ),(36.5,BX,0,50.),(51.5,BX,50.,BZ),(36.5,51.5,65.,BZ)):
        fl(b,'gun',x0,x1,z0,z1,61.,7.,-1);col(x0,x1,z0,z1,58.5,P0)
    # ribs and lines of light under the hall: the ceiling of the crossing
    for z in((0.,11.,22.,33.,44.) if not LO else(0.,22.,44.)):
        d=.5 if z else .25;bx(b,'steel',37.1-PX0,2.8,2*d,(37.1+PX0)/2,58.2,z if z else d,'fku');bx(b,'steel',PX0,1.7,2*d+.6,PX0/2,U-1.7,z if z else d+.3,'fkurt');bx(b,'steel',11.7,2.8,2*d,44.,58.2,z if z else d,'fku')
        if not LO:
            for x0,x1 in((15.,36.),(39.,49.)):bx(b,'glowW',x1-x0,.06,.55,(x0+x1)/2,60.94,z+5.5,'fklru')
    for x in(13.7,26.):bx(b,'steel',1.2,3.2,BZ-.2,x,57.8,BZ/2-.1,'lru')
    # rims
    bx(b,'gun',.02,3.,BZ,PX0+.01,59.,BZ/2,'l');bx(b,'panel',.6,1.3,BZ,BX+.3,61.,BZ/2,'rtku');bx(b,'panel',BX-PX0+.6,1.3,.6,(BX+PX0+.6)/2,61.,BZ+.3,'krtlu')
    if not LO:bx(b,'glowA',.03,.18,BZ-.3,BX+.615,61.5,BZ/2,'r');bx(b,'glowA',BX-PX0,.18,.03,(BX+PX0)/2,61.5,BZ+.615,'k')
    # floor
    edge(b,0,BZ,P0,scr=1);tiles(b,PX0+2.2,36.5,0,BZ,P0,7.4);tiles(b,36.5,BX,0,50.,P0,7.4);tiles(b,51.5,BX,50.,BZ,P0);tiles(b,36.5,51.5,65.,BZ,P0,9)
    # the gallery beside the trains, as high as their roofs, with its way to the lift and stairs down to the hall
    GX=22.
    bx(b,'gun',GX-12.8,.6,63.7,(GX+12.8)/2,RF-.6,31.85,'klr');bx(b,'gun',36.5-GX,.6,12.4,(GX+36.5)/2,RF-.6,57.5,'fk')
    for x0,x1,m in((12.8,15.,'steel'),(15.,15.6,'glowW'),(15.6,18.6,'steel'),(18.6,19.2,'glowW'),(19.2,GX,'steel')):fl(b,m,x0,x1,0,63.7,RF-.6,6.,-1)
    for z0,z1,m in((51.3,54.,'steel'),(54.,54.6,'glowW'),(54.6,60.4,'steel'),(60.4,61.,'glowW'),(61.,63.7,'steel')):fl(b,m,GX,36.5,z0,z1,RF-.6,6.,-1)
    edge(b,0,63.7,OY,x=12.8);tiles(b,15.,GX,0,63.7,OY);tiles(b,GX,36.5,51.3,63.7,OY);col(12.8,GX,0,63.7,RF-.6,OY);col(GX,36.5,51.3,63.7,RF-.6,OY)
    para(b,GX-.25,0,GX-.25,51.3,OY,lit=-1);para(b,GX-.25,51.55,25.8,51.55,OY,lit=1,bars=False);para(b,32.2,51.55,36.5,51.55,OY,lit=1,bars=False);para(b,13.6,63.45,36.5,63.45,OY,lit=-1)
    for x,z in((20.6,6.5),(20.6,20.),(20.6,33.5),(20.6,47.),(20.6,62.4)):
        if LO:bx(b,'gun',1.1,RF-.6-P0,1.1,x,P0,z,'fklr')
        else:
            with b.at((x,0,z)):loft(b,'gun',[(P0,.75,.75,.2),(P0+1.2,.75,.75,.2),(P0+1.7,.5,.5,.15),(RF-2.4,.5,.5,.15),(RF-.6,1.3,1.3,.3)])
        col(x-.7,x+.7,z-.7,z+.7,P0,RF-.6)
    n=24;b.bm.verts.ensure_lookup_table();n0=len(b.bm.verts);n1=len(BOX);flight(b,26.,32.,51.3-1.*n,1,P0,(RF-P0)/n,n,1.);b.bm.verts.ensure_lookup_table()
    # (the steps come out even after the stretch)
    def back(y):
        if y<=P0:return y
        y=P0+(y-P0)*(RF+2.4-P0)/(RF-P0);return y if y<=64 else 64+(y-64)*4.5/6.9 if y<70.9 else y-2.4
    for v in b.bm.verts[n0:]:v.co.y=back(v.co.y)
    for q in BOX[n1:]:q[4]=back(q[4]);q[5]=back(q[5])
    # departures: a dark board with rows of light on the edge of the gallery, no letters
    bx(b,'gun',.5,5.2,11.5,22.3,72.6,5.75,'lrtuk');col(22.05,22.55,0,11.5,72.6,77.8)
    if not LO:
        bx(b,'dark',.02,4.7,11.2,22.56,72.85,5.6,'r')
        for i in range(5):
            y=76.75-i*.88
            for z,l,m in((9.6,1.6,'glowW'),(6.6,3.2,'glowA'),(2.8,2.6,'glowA')):bx(b,m,.02,.3,l-(i*7%3)*.4,22.58,y,z,'r')
    # facade to the avenue and the ends beside the tracks: posts, rails, panes up to the roof
    def wall(P,o):
        # P(u) = place on the wall, u in 0..L; o: outward
        L,at,rf=P;n=max(2,round(L/(6.6 if not LO else 13.2)));w=L/n
        for i in range(n+1):
            u=min(L,i*w);x,z=at(u);y1=rf(u)-.6;d=o[0]
            if i<n or o[1]:bx(b,'steel',1.3 if d else .5,y1-P0,.5 if d else 1.3,x,P0,z if i or o[1] else z+.25,'fklr' if i or o[1] else 'klr')
            if i==n:break
            v=min(L,(i+1)*w);x2,z2=at(v);y2=rf(v)-.6;ya=P0+2.
            if not LO:
                glassq(b,[(x,ya,z),(x2,ya,z2),(x2,y2,z2),(x,y1,z)],(o[0],0,o[1]))
            for y in((P0,73.,84.,95.,106.) if not LO else(P0,84.)):
                if y+1<min(y1,y2):bx(b,'gun' if y>P0 else 'panel',.7 if d else abs(x2-x),.5 if y>P0 else 2.,abs(z2-z) if d else .7,(x+x2)/2,y,(z+z2)/2,('lr' if d else 'fk')+'tu')
    wall((BZ,lambda u:(BX-.4,u),lambda u:ry_(BX,u)-1.5),(1,0));wall((BX-14.8,lambda u:(14.8+u,BZ-.4),lambda u:ry_(14.8+u,BZ)-1.5),(0,1))
    col(BX-.9,BX+.2,0,BZ,P0,90.);col(14.,BX,BZ-.9,BZ+.2,P0,88.);bx(b,'panel',1.8,ry_(14,BZ)-2.-P0,2.,14.,P0,BZ-.6,'fklr');col(13.3,14.9,BZ-1.6,BZ+.4,P0,88.)
    if not LO:bx(b,'glowA',.03,24.,.3,13.085,P0+.6,BZ-.6,'l')
    # the roof: arches along the tracks, plates and panes between them, an edge of light
    M=8 if not LO else 4;ZR=[RZ*i/M for i in range(M+1)];XR=[0.,20.,40.,RX] if not LO else [0.,30.,RX]
    for x in((.3,20.,40.) if not LO else(.3,40.)):
        for z0,z1 in zip(ZR,ZR[1:]):quad4(b,'steel',[(x-.5,ry_(x,z0)-2.6,z0),(x-.5,ry_(x,z1)-2.6,z1),(x-.5,ry_(x,z1)-.9,z1),(x-.5,ry_(x,z0)-.9,z0)],(-1,0,0));quad4(b,'steel',[(x+.5,ry_(x,z0)-2.6,z0),(x+.5,ry_(x,z1)-2.6,z1),(x+.5,ry_(x,z1)-.9,z1),(x+.5,ry_(x,z0)-.9,z0)],(1,0,0));quad4(b,'gun',[(x-.5,ry_(x,z0)-2.6,z0),(x-.5,ry_(x,z1)-2.6,z1),(x+.5,ry_(x,z1)-2.6,z1),(x+.5,ry_(x,z0)-2.6,z0)],(0,-1,0))
    for j,(z0,z1) in enumerate(zip(ZR,ZR[1:])):
        for x0,x1 in zip(XR,XR[1:]):
            Q=lambda o,za=z0,zb=z1,xa=x0,xb=x1:[(xa,ry_(xa,za)+o,za),(xb,ry_(xb,za)+o,za),(xb,ry_(xb,zb)+o,zb),(xa,ry_(xa,zb)+o,zb)]
            if j%2 and not LO:glassq(b,Q(-.5),(0,1,0))
            else:
                quad4(b,'panel',Q(0),(0,1,0));gq(b,'panel',Q(-.95),(0,-1,0),7.)
                if not LO:
                    zm=(z0+z1)/2;quad4(b,'glowW',Q(-1.02,zm-.35,zm+.35,x0+1.2,x1-1.2),(0,-1,0))
                    for z,o in((z0,-1),(z1,1)):quad4(b,'gun',[(x0,ry_(x0,z)-.95,z),(x1,ry_(x1,z)-.95,z),(x1,ry_(x1,z),z),(x0,ry_(x0,z),z)],(0,0,o))
            if j%2==0:continue
        # the edge over the facade
        x=RX;quad4(b,'panel',[(x,ry_(x,z0)-1.9,z0),(x,ry_(x,z1)-1.9,z1),(x,ry_(x,z1)+.4,z1),(x,ry_(x,z0)+.4,z0)],(1,0,0));quad4(b,'steel',[(x-1.2,ry_(x,z0)-1.9,z0),(x-1.2,ry_(x,z1)-1.9,z1),(x,ry_(x,z1)-1.9,z1),(x,ry_(x,z0)-1.9,z0)],(0,-1,0));quad4(b,'steel',[(x-1.2,ry_(x,z0)-1.9,z0),(x-1.2,ry_(x,z1)-1.9,z1),(x-1.2,ry_(x,z1)-.5,z1),(x-1.2,ry_(x,z0)-.5,z0)],(-1,0,0));quad4(b,'panel',[(x-1.2,ry_(x,z0)+.4,z0),(x-1.2,ry_(x,z1)+.4,z1),(x,ry_(x,z1)+.4,z1),(x,ry_(x,z0)+.4,z0)],(0,1,0))
        quad4(b,'glowC',[(x+.02,ry_(x,z0)-1.5,z0),(x+.02,ry_(x,z1)-1.5,z1),(x+.02,ry_(x,z1)-1.1,z1),(x+.02,ry_(x,z0)-1.1,z0)],(1,0,0));col(0,RX,z0,z1,min(ry_(0,z0),ry_(0,z1))-2.2,(ry_(0,z0)+ry_(0,z1))/2)
    for x0,x1 in zip(XR,XR[1:]):
        quad4(b,'panel',[(x0,ry_(x0,RZ)-1.9,RZ),(x1,ry_(x1,RZ)-1.9,RZ),(x1,ry_(x1,RZ)+.4,RZ),(x0,ry_(x0,RZ)+.4,RZ)],(0,0,1));quad4(b,'steel',[(x0,ry_(x0,RZ)-1.9,RZ-1.2),(x1,ry_(x1,RZ)-1.9,RZ-1.2),(x1,ry_(x1,RZ)-1.9,RZ),(x0,ry_(x0,RZ)-1.9,RZ)],(0,-1,0));quad4(b,'steel',[(x0,ry_(x0,RZ)-1.9,RZ-1.2),(x1,ry_(x1,RZ)-1.9,RZ-1.2),(x1,ry_(x1,RZ)-.5,RZ-1.2),(x0,ry_(x0,RZ)-.5,RZ-1.2)],(0,0,-1))
        if not LO:quad4(b,'glowC',[(x0,ry_(x0,RZ)-1.5,RZ+.02),(x1,ry_(x1,RZ)-1.5,RZ+.02),(x1,ry_(x1,RZ)-1.1,RZ+.02),(x0,ry_(x0,RZ)-1.1,RZ+.02)],(0,0,1))
    # posts that carry the roof out of the lift towers and at the facade's middle
    for x,z in((44.,57.5),):
        for s in(-1,1):
            for t in(-1,1):b.beam('steel',(x+s*5.6,90.9,z+t*5.6),(x+s*9.,ry_(x+s*9.,z+t*7.)-1.6,z+t*7.),.6,.6)
    for z in(22.,) if LO else(11.,33.):
        b.beam('steel',(37.5,P0,z),(40.,ry_(40.,z)-2.4,z),1.1,1.1);col(36.9,38.4,z-.6,z+.6,P0,74.)
        if not LO:bx(b,'gun',2.4,1.1,2.4,37.6,P0,z,'fklrt')
    # lights hung over the hall
    for z in(5.5,22.,38.5):
        bx(b,'gun',26.,.5,1.3,37.,79.5,z,'fklrt');bx(b,'glowW',25.8,.1,1.1,37.,79.4,z,'ufklr');col(24.,50.,z-.65,z+.65,79.4,80.)
        if not LO:
            for x in(25.5,48.5):bx(b,'steel',.16,ry_(x,z)-80.6,.16,x,80.,z,'fklr')
    # the clock over the avenue: ten past ten, so that both halves are alike
    cy=98.;R=6.2;cx=BX+.75;S=12 if not LO else 6
    def half(m,r0,r1,x,o=1):
        for i in range(S):
            a,c=PI*i/S,PI*(i+1)/S;P=[(x,cy+r0*math.cos(a),r0*math.sin(a)),(x,cy+r1*math.cos(a),r1*math.sin(a)),(x,cy+r1*math.cos(c),r1*math.sin(c)),(x,cy+r0*math.cos(c),r0*math.sin(c))]
            if r0<.01:P=P[1:]+[P[0]];P=[P[0],P[1],P[3]]
            vs=[b.bm.verts.new(b.M@Vector(p)) for p in P];f=b._f(vs,m);f.normal_update()
            if f.normal.x*o<0:f.normal_flip()
    half('dark',0,R,cx);half('dark',0,R,BX-1.2,-1);half('gun',R-.1,R+.5,cx+.25);half('glowC',R-.45,R-.1,cx+.04)
    for i in range(S):a,c=PI*i/S,PI*(i+1)/S;quad4(b,'steel',[(BX-1.2,cy+(R+.5)*math.cos(a),(R+.5)*math.sin(a)),(cx+.25,cy+(R+.5)*math.cos(a),(R+.5)*math.sin(a)),(cx+.25,cy+(R+.5)*math.cos(c),(R+.5)*math.sin(c)),(BX-1.2,cy+(R+.5)*math.cos(c),(R+.5)*math.sin(c))],(0,math.cos((a+c)/2),math.sin((a+c)/2)))
    if not LO:
        def ray(m,a,r0,r1,w,x):
            c,s=math.cos(a),math.sin(a);quad4(b,m,[(x,cy+r0*c-w*s,max(0,r0*s+w*c)),(x,cy+r1*c-w*s,max(0,r1*s+w*c)),(x,cy+r1*c+w*s,max(0,r1*s-w*c)),(x,cy+r0*c+w*s,max(0,r0*s-w*c))],(1,0,0))
        for i in range(7):ray('glowW',PI*i/6,R-1.6,R-.8,.16,cx+.05)
        ray('glowA',PI/3,0,R-2.,.24,cx+.1)
        def yar(m,a,r0,r1,w,x):
            c,s=math.cos(a),math.sin(a);quad4(b,m,[(x,cy+r0*c-w*s,max(0,r0*s+w*c)),(x,cy+r1*c-w*s,max(0,r1*s+w*c)),(x,cy+r1*c+w*s,max(0,r1*s-w*c)),(x,cy+r0*c+w*s,max(0,r0*s-w*c))],(-1,0,0))
        for i in range(7):yar('glowW',PI*i/6,R-1.6,R-.8,.16,BX-1.25)
        yar('glowA',PI/3,0,R-2.,.24,BX-1.3);half('glowC',R-.45,R-.1,BX-1.24,-1)
    lift(b,*EB)
NAMES=['b290','b291','b292','b293','b294','b295','b296','b297','b298','b299']
if __name__=='__main__':
    for nm in NAMES:
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            K8.LO=LO;K8.WARM.update(glowG=.4,glowM=.6,glowP=.6,holo=.8);reset();BOX=[];b=Bld(nm+('_l' if LO else ''));globals()[nm](b);stretch(b,nm);b.meta={} if LO else {'box':BOX};export2(b,{'b299':9.,'b292':6.}.get(nm,3.4))
