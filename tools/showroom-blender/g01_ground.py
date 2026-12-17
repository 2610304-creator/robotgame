# Open World 2 ground: 3D machine-deck modules for the raised city blocks, scaled to the 6 m robot.
# Every block of the map is a platform 1.6 m above the street: its rim is an armoured skirt (edge b96 / corner b97) and its
# interior is tiled with 24 m modules (b90-b95): a stepped armour bastion, a machine trench with pipes and a catwalk, a fan and
# louvre bank, a conduit crossing with a valve junction, a heavy plate field with a hatch held open on pistons, a docking clamp.
# b80-b87 are the same modules reduced to their masses for the distance. Authored in game coordinates (y up), module centre at
# the origin, bottom at y=0; the edge runs along x with its street side towards -z, the corner has its street sides at -x and -z.
import sys,os,random,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
H=1.6
def ch(w,d,c):
    return [(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
def base(b,m='gun'):b.box(m,24,H,24,0,H/2,0,bev=.2)
def bolts(b,w,d,y,step=2.0,r=.28):
    for sx in (-1,1):
        n=int(w/step)
        for k in range(n+1):
            x=-w/2+k*w/n
            for sz in (-1,1):
                if abs(x)+d/2<16.5:b.cyl('steel',r,r,.22,x,y+.11,sz*d/2,seg=6)
    for k in range(1,int(d/step)):
        z=-d/2+k*d/int(d/step)
        for sx in (-1,1):
            if w/2+abs(z)<16.5:b.cyl('steel',r,r,.22,sx*w/2,y+.11,z,seg=6)
# ---- 0: stepped armour bastion ----
def m0(b,lo):
    base(b);b.prism('panel',ch(20,20,3),H,H+.5);b.prism('gun',ch(14,14,2.2),H+.5,H+1.0);b.prism('steel',ch(7,7,1.4),H+1.0,H+1.5)
    if lo:return
    bolts(b,18.6,18.6,H+.5,2.4)
    for o in (-3,0,3):
        b.beam('steel',(-4.5,H+1.12,o-1.6),(0,H+1.12,o+.9),.55,.24);b.beam('steel',(4.5,H+1.12,o-1.6),(0,H+1.12,o+.9),.55,.24)
    b.box('glowA',3.6,.05,.28,0,H+1.53,0,bev=0);b.box('glowA',.28,.05,3.6,0,H+1.53,0,bev=0)
    for a in range(4):
        with b.at((0,0,0),ry=a*PI/2):
            b.box('glowC',5,.12,.06,0,H+.25,-10.03,bev=0)
            b.plates(9,.42,0,H+.75,-7.0,seed=a+3,minp=1.2,t=.08,vent=.2)
# ---- 1: machine trench ----
def m1(b,lo):
    for s in (-1,1):b.box('gun',24,H,8.5,0,H/2,s*7.75,bev=.2)
    b.box('dark',24,.3,7,0,.15,0,bev=0)
    for s in (-1,1):b.box('gun',1.5,H,7,s*11.25,H/2,0,bev=.1)
    b.cyl('steel',.9,.9,21,0,1.2,-1.5,rz=PI/2,seg=8 if lo else 18);b.cyl('panel',.6,.6,21,0,.9,1.8,rz=PI/2,seg=8 if lo else 14)
    if lo:return
    for x in (-8,-4,0,4,8):
        b.cyl('gun',1.15,1.15,.35,x,1.2,-1.5,rz=PI/2,seg=18);b.cyl('gun',.8,.8,.3,x+2,.9,1.8,rz=PI/2,seg=14)
        for k in range(6):a=k*PI/3;b.cyl('steel',.09,.09,.42,x,1.2+1.0*math.sin(a),-1.5+1.0*math.cos(a),rz=PI/2,seg=6)
    b.box('glowC',21,.04,.3,0,.32,.15,bev=0)
    for s in (-1,1):
        b.cyl('dark',.5,.5,.5,s*10.5,1.2,-1.5,rz=PI/2,seg=14)
        for z in (-3.2,3.2):b.box('steel',.4,.5,.3,s*10.5,.55,z,bev=0)
    # catwalk across the trench
    b.box('steel',2.4,.22,7.6,4,H-.11,0,bev=.04)
    for s in (-1,1):
        b.box('steel',.1,.1,7.4,4+s*1.12,H+1.0,0,bev=0)
        for z in (-3.6,0,3.6):b.box('steel',.1,1.0,.1,4+s*1.12,H+.5,z,bev=0)
    for k in range(9):b.box('dark',2.2,.06,.08,4,H+.01,-3.4+k*.85,bev=0)
    # hydraulic rams on the decks either side
    for s in (-1,1):
        for x in (-8,-2,9):
            b.cyl('gun',.55,.6,1.3,x,H+.65,s*5,seg=14);b.cyl('steel',.3,.3,1.3,x,H+1.95,s*5,seg=10);b.box('panel',1.3,.35,1.3,x,H+2.75,s*5,bev=.06)
        for x in (-7,1,8):b.box(random.Random(x+s).choice(['panel','steel']),5,.22,5,x,H+.11,s*8.6,bev=.06)
# ---- 2: fan and louvre bank ----
def m2(b,lo):
    base(b)
    for x in (-5.6,5.6):
        b.cyl('gun',4.3,4.7,1.0,x,H+.5,0,seg=12 if lo else 28)
        if lo:continue
        b.cyl('dark',3.7,3.7,.12,x,H+.98,0,seg=28);b.cyl('steel',.9,.9,.7,x,H+1.3,0,seg=14);b.cyl('gun',.5,.5,.2,x,H+1.75,0,seg=10)
        for k in range(7):
            with b.at((x,H+1.18,0),ry=k*TAU/7):b.box('steel',3.0,.1,.9,1.95,0,0,rx=.45,bev=0)
        b.torus('glowA',3.95,.07,x,H+1.02,0,seg=32,sides=6)
    for s in (-1,1):
        b.box('gun',22,.5,5.4,0,H+.25,s*8.7,bev=.08)
        if lo:b.box('steel',21,.8,5,0,H+.9,s*8.7,bev=.05);continue
        b.box('glowA',21,.04,4.6,0,H+.52,s*8.7,bev=0)
        for k in range(17):b.box('steel',.22,1.0,4.8,-10+k*1.25,H+.98,s*8.7,rz=.55,bev=0)
        for x in (-10.9,10.9):b.box('panel',.5,1.2,5.4,x,H+1.1,s*8.7,bev=.04)
# ---- 3: conduit crossing ----
def m3(b,lo):
    base(b)
    b.cyl('steel',1.2,1.2,24,-4,H,0,rx=PI/2,seg=10 if lo else 20);b.cyl('panel',.9,.9,24,0,H,5,rz=PI/2,seg=10 if lo else 18)
    b.box('gun',6,3.2,6,-4,H+1.0,5,bev=.3)
    if lo:return
    for z in (-10,-6,-2,9.5):b.box('dark',3.0,1.5,.7,-4,H+.55,z,bev=.08)
    for x in (-11,-8.5,4,8,11):b.box('dark',.7,1.2,2.3,x,H+.45,5,bev=.08)
    b.torus('brass',.85,.12,-4,H+2.85,5,seg=20,sides=6);b.cyl('steel',.18,.18,.8,-4,H+2.6,5,seg=8)
    for k in range(4):b.box('brass',1.6,.1,.1,-4,H+2.85,5,ry=k*PI/4,bev=0)
    for s in (-1,1):b.box('steel',.3,1.2,2.4,-4+s*3.1,H+1.3,5,bev=.04);b.box('glowC',.06,.14,2.2,-4+s*3.17,H+2.2,5,bev=0)
    for k in range(3):b.tube('dark',[(-12,H+.22,-9.4+k*.55),(12,H+.22,-9.4+k*.55)],.22,sides=6)
    for x,z in ((7,-5),(8.5,-1.5)):b.box('panel',2.2,1.8,1.4,x,H+.9,z,bev=.08);b.box('glowA',.8,.1,.06,x,H+1.3,z-.73,bev=0)
    for x,z,w,d in ((4,-8,6,5),(9,-9,4,4),(5,-1,3,4)):b.box('gun',w,.25,d,x,H+.125,z,bev=.06)
# ---- 4: heavy plate field with a hatch held open ----
def m4(b,lo):
    base(b);R=random.Random(44);P=[]
    def split(x0,z0,w,d,dep):
        if dep>3 or w<5 or d<5 or (dep>1 and R.random()<.3):P.append((x0,z0,w,d));return
        if w>d:c=w*R.uniform(.35,.65);split(x0,z0,c,d,dep+1);split(x0+c,z0,w-c,d,dep+1)
        else:c=d*R.uniform(.35,.65);split(x0,z0,w,c,dep+1);split(x0,z0+c,w,d-c,dep+1)
    split(-11.6,-11.6,23.2,23.2,0)
    big=max(P,key=lambda p:p[2]*p[3])
    for (x0,z0,w,d) in P:
        cx,cz=x0+w/2,z0+d/2;pw,pd=w-.3,d-.3
        if (x0,z0,w,d)==big:
            b.box('dark',pw,.05,pd,cx,H+.03,cz,bev=0)
            if not lo:
                b.box('glowA',pw*.8,.04,.25,cx,H+.07,cz,bev=0)
                for s in (-1,1):b.beam('steel',(cx+s*pw*.3,H+.05,cz+pd*.1),(cx+s*pw*.3,H+2.2,cz-pd*.15),.35)
                for s in (-1,1):b.box('gun',.8,.6,.8,cx+s*pw*.3,H+.3,cz+pd*.1,bev=.05)
            with b.at((cx,H,cz+pd/2),rx=-.42):b.box('panel',pw,.45,pd,0,.25,-pd/2,bev=.08)
            continue
        t=R.choice((.25,.35,.5,.7));b.box(R.choice(('panel','gun','steel','panel')),pw,t,pd,cx,H+t/2,cz,bev=.08)
        if lo:continue
        for sx in (-1,1):
            for sz in (-1,1):b.cyl('steel',.3,.3,.18,cx+sx*(pw/2-.6),H+t+.09,cz+sz*(pd/2-.6),seg=6)
        if R.random()<.35:b.box('dark',min(pw*.6,3),.06,.5,cx,H+t+.03,cz,bev=0)
# ---- 5: docking clamp ----
def m5(b,lo):
    base(b);b.cyl('steel',8.0,8.4,.8,0,H+.4,0,seg=14 if lo else 40);b.cyl('dark',6.4,6.4,.1,0,H+.84,0,seg=14 if lo else 40)
    for k in range(4):
        with b.at((0,0,0),ry=PI/4+k*PI/2):
            b.box('gun',2.4,1.4,2.6,0,H+.7,-9.2,bev=.1)
            if lo:continue
            b.beam('steel',(0,H+1.3,-9.2),(0,H+3.2,-6.6),.9,.9);b.beam('panel',(0,H+3.2,-6.6),(0,H+1.6,-5.7),.8,.7)
            b.beam('gun',(0,H+.8,-8.2),(0,H+2.6,-7.0),.35)
            b.box('glowA',.3,.08,.3,0,H+1.42,-10.3,bev=0)
    if lo:return
    for k in range(12):
        with b.at((0,0,0),ry=k*TAU/12):b.box('gun',.45,.3,5.0,0,H+1.0,-3.6,bev=.04)
    b.cyl('panel',1.4,1.6,.6,0,H+1.15,0,seg=20);b.torus('glowC',7.2,.08,0,H+.82,0,seg=48,sides=6)
    for sx in (-1,1):
        for sz in (-1,1):b.cyl('gun',.6,.7,1.6,sx*10.4,H+.8,sz*10.4,seg=12);b.cyl('glowA',.45,.45,.12,sx*10.4,H+1.66,sz*10.4,seg=12)
# ---- edge skirt and corner ----
PR=[(0,-1.5),(.4,-1.5),(H-.3,-.4),(H,-.1),(H,1.5),(0,1.5)]# (y,z) profile, street side at -z
def edge(b,lo):
    b.hull('gun',[(x,y,z) for x in (-12,12) for (y,z) in PR])
    b.box('steel',24,.22,.9,0,H+.11,.35,bev=.04)
    if lo:return
    for k in range(8):
        x=-10.5+k*3
        b.hull('steel',[(x+dx,y,z) for dx in (-.35,.35) for (y,z) in ((0,-1.75),(.55,-1.75),(H-.15,-.45),(0,-.45))])
        if k<7:b.box('glowA',1.8,.1,.05,x+1.5,.24,-1.53,bev=0)
    b.box('dark',24,.06,.5,0,.03,-1.85,bev=0)
def corner(b,lo):
    pts=[(1.5,y,z) for (y,z) in PR]+[(z,y,1.5) for (y,z) in PR]+[(-1.5,0,-1.5),(-1.5,.4,-1.5),(-.4,H-.3,-.4),(-.1,H,-.1)]
    b.hull('gun',pts)
    if lo:return
    b.cyl('steel',.45,.5,.5,.4,H+.25,.4,seg=8);b.cyl('glowA',.3,.3,.08,.4,H+.54,.4,seg=8)
# ---- road deck: 24 m of carriageway along x (width stretched to the road), top at 0.3: plate courses, expansion joints, grated gutters, cat's eyes ----
# ---- road tiles: 24 m along the road (x) and across (z), 0.3 m thick; plain asphalt with painted lines, nothing mechanical.
# A tile carries two 12 m lanes; a lane line on a tile edge is painted half on each tile, so neighbours complete it.
T=.28
def asphalt(b,lo,seed):
    b.box('asph',24,T,24,0,T/2,0,bev=0)
    for e in (-1,1):b.box('tar',.12,.01,24,e*11.94,T+.003,0,bev=0)  # the slab joint every 24 m, on the floor's grid
    if lo:return
    r=random.Random(seed)
    for k in range(r.randint(1,3)):  # repair patches, a touch raised
        w,d=r.uniform(2,6),r.uniform(1.5,4);b.box('tar',w,.012,d,r.uniform(-9,9),T+.006,r.uniform(-8,8),ry=r.choice((0,0,.05)),bev=0)
def dash(b,z,w=.3,lo=False):
    for x in (-6,6):b.box('paintW',6,.02,w,x,T+.01,z,bev=0)
def half(b,s):dash(b,s*(12-.075),.15)
def gutter(b,lo):
    # +z side: solid edge line, concrete gutter with cast drain grates
    b.box('paintW',24,.02,.3,0,T+.01,10.6,bev=0)
    b.box('curb',24,T-.05,1.0,0,(T-.05)/2,11.5,bev=0)
    if lo:return
    for x in (-6,6):
        b.box('dark',1.6,.02,.7,x,T-.04,11.4,bev=0)
        for k in range(6):b.box('curb',.08,.03,.7,x-.65+k*.26,T-.035,11.4,bev=0)
def manhole(b,x,z):
    b.cyl('dark',.75,.75,.03,x,T+.005,z,seg=24)
    b.torus('curb',.78,.04,x,T+.02,z,seg=24,sides=4)
    for k in (-.4,0,.4):b.box('curb',1.1-abs(k)*.8,.02,.06,x,T+.025,z+k,bev=0)
def rA(b,lo):   # inner lane tile
    asphalt(b,lo,1);dash(b,0);half(b,1);half(b,-1)
def rE(b,lo):   # kerb-side tile (kerb on +z)
    asphalt(b,lo,2);dash(b,0);half(b,-1);gutter(b,lo)
def rC(b,lo):   # one half of a central double yellow line, on +z; the neighbour is the same tile turned round
    asphalt(b,lo,3);dash(b,0);half(b,-1);b.box('paintY',24,.02,.2,0,T+.01,11.55,bev=0)
def rM(b,lo):   # middle tile of an odd-width road: double yellow on the centre
    asphalt(b,lo,4);half(b,1);half(b,-1)
    for s in (-1,1):b.box('paintY',24,.02,.2,0,T+.01,s*.3,bev=0)
def rS(b,lo):   # a narrow street in one tile: kerbs both sides, dashed centre
    asphalt(b,lo,5);dash(b,0)
    for s in (0,1):
        b2=b
        if s:
            b.box('paintW',24,.02,.3,0,T+.01,-10.6,bev=0);b.box('curb',24,T-.05,1.0,0,(T-.05)/2,-11.5,bev=0)
            if not lo:
                for x in (-6,6):
                    b.box('dark',1.6,.02,.7,x,T-.04,-11.4,bev=0)
                    for k in range(6):b.box('curb',.08,.03,.7,x-.65+k*.26,T-.035,-11.4,bev=0)
        else:gutter(b,lo)
def rA2(b,lo):  # inner lane tile with a manhole and worn paint
    asphalt(b,lo,6);half(b,1);half(b,-1)
    b.box('paintW',6,.02,.3,-6,T+.01,0,bev=0);b.box('paintW',3.5,.02,.3,7.25,T+.01,0,bev=0)
    if not lo:manhole(b,2,-6)
ROADS=[rA,rE,rC,rM,rS,rA2]
MODS=[m0,m1,m2,m3,m4,m5,edge,corner]
if __name__=='__main__':
    only=sys.argv[1:]
    for i,f in enumerate(MODS):
        for lo in (False,True):
            nm='b%d'%((80 if lo else 90)+i)
            if only and nm not in only:continue
            reset();b=Bld(nm);f(b,lo)
            # keep the floor walkable: anything standing more than 0.15 m proud of the deck is pressed down to a fifth
            if i<6:
                for v in b.bm.verts:
                    if v.co.y>H+.15:v.co.y=H+.15+(v.co.y-H-.15)*.2
            b.meta={};export(b,lod=False)
    for i,f in enumerate(ROADS):
        for lo in (False,True):
            nm='b%d'%((60 if lo else 70)+i)
            if only and nm not in only:continue
            reset();b=Bld(nm);f(b,lo);b.meta={};export(b,lod=False)
