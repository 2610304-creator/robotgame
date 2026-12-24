# Street structures of the city of transforming robots (V360, V361): src/09d6j-robot-life.js sets them. No letters or digits on any of them, only plain pictograms.
#   python3 b280_life.py [names]   then   PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
#   b280 turning ring (beside station stairs)   b281 service station: forecourt, canopy, garage, racks, tanks, turning ring on one lot of 60 x 44 m
#   b282 driveway plate (1 m deep, drawn out to the kerb)   b283 its ramp at the kerb   b284 energy tanks and pump   b285 traffic light with an arm
#   b287 containers   b288 joined gears   b289 cover walls
# Everything is made for a robot 6.4 m tall and a car of 5 x 2.5 m; all of it stands on the ground. Front = -z, y = 0 the pavement.
# meta.box = colliders [x, z, half x, half z, y0, y1]. Each corner carries the shade (byte 6) and the light of the model's own lamps (byte 7:
# 4 bits warm, 4 bits cool, square roots), worked out here with shadows from every glowing face, so no light is needed in the game.
import sys
from b210_towers import *
from mathutils.bvhtree import BVHTree
LO=False;BOX=[];LC=None   # LC: cell size of big faces in the light version, None = one face
def col(x,z,w,d,y0,y1):BOX.append([round(v,3) for v in(x,z,w/2,d/2,y0,y1)])
def gq(b,m,P,out,cell=2.5):
    if LO and LC:cell=max(cell,LC)
    # a four-sided face cut into cells, so that light falls off across it
    A,B,C,E=[Vector(p) for p in P];nu=max(1,round(max((B-A).length,(C-E).length)/cell));nv=max(1,round(max((E-A).length,(C-B).length)/cell))
    if LO and not LC:nu=nv=1
    V=[[b.bm.verts.new(b.M@(A.lerp(B,i/nu).lerp(E.lerp(C,i/nu),j/nv))) for i in range(nu+1)] for j in range(nv+1)];o=b.M.to_3x3()@Vector(out)
    for j in range(nv):
        for i in range(nu):
            f=b._f([V[j][i],V[j][i+1],V[j+1][i+1],V[j+1][i]],m);f.normal_update()
            if f.normal.dot(o)<0:f.normal_flip()
def bg(b,m,w,h,d,x,y,z,f='flrt',cell=2.5):
    a,c,e,g=x-w/2,x+w/2,z-d/2,z+d/2;t=y+h
    for k,P,o in(('f',[(a,y,e),(c,y,e),(c,t,e),(a,t,e)],(0,0,-1)),('k',[(a,y,g),(c,y,g),(c,t,g),(a,t,g)],(0,0,1)),('l',[(a,y,e),(a,y,g),(a,t,g),(a,t,e)],(-1,0,0)),
                 ('r',[(c,y,e),(c,y,g),(c,t,g),(c,t,e)],(1,0,0)),('t',[(a,t,e),(c,t,e),(c,t,g),(a,t,g)],(0,1,0)),('u',[(a,y,e),(c,y,e),(c,y,g),(a,y,g)],(0,-1,0))):
        if k in f:gq(b,m,P,o,cell)
def cb(b,m,w,h,d,x,y,z,c=.12):
    # block with its upper edges cut off
    if LO:return bx(b,m,w,h,d,x,y,z,'fklrt')
    b.hull(m,[(x+s*w/2,y,z+t*d/2) for s in(-1,1) for t in(-1,1)]+[(x+s*w/2,y+h-c,z+t*d/2) for s in(-1,1) for t in(-1,1)]+[(x+s*(w/2-c),y+h,z+t*(d/2-c)) for s in(-1,1) for t in(-1,1)])
def ex(b,m,P,z0,z1):b.hull(m,[(x,y,z) for x,y in P for z in(z0,z1)])      # a convex outline in x,y drawn out along z
def ez(b,m,P,x0,x1):b.hull(m,[(x,y,z) for z,y in P for x in(x0,x1)])      # the same in z,y along x
def flat(b,m,P,z,mir=1):
    # polygon in x,y looking to -z
    vs=[b.bm.verts.new(b.M@Vector((x*mir,y,z))) for x,y in P];f=b._f(vs,m);f.normal_update()
    if f.normal.dot(b.M.to_3x3()@Vector((0,0,-1)))<0:f.normal_flip()
def floorp(b,m,P,y):
    vs=[b.bm.verts.new(b.M@Vector((x,y,z))) for x,z in P];f=b._f(vs,m);f.normal_update()
    if f.normal.y<0:f.normal_flip()
def disc(b,m,r0,r1,y0,y1,n):
    # ring of the floor from r0 (height y0) out to r1 (height y1)
    for i in range(n):
        a,c=TAU*i/n,TAU*(i+1)/n;P=[(r0*math.cos(a),y0,r0*math.sin(a)),(r1*math.cos(a),y1,r1*math.sin(a)),(r1*math.cos(c),y1,r1*math.sin(c)),(r0*math.cos(c),y0,r0*math.sin(c))]
        if r0<1e-3:P=P[:3]
        vs=[b.bm.verts.new(b.M@Vector(p)) for p in P];f=b._f(vs,m);f.normal_update();o=Vector(((y0-y1)*math.cos((a+c)/2),r1-r0,(y0-y1)*math.sin((a+c)/2))) if abs(y1-y0)>1e-6 else Vector((0,1,0))
        if f.normal.dot(b.M.to_3x3()@o)<0:f.normal_flip()
# ---- pictograms ----
def icar(b,m,x,y,z,s):
    # a car from the side, s wide
    for P in([(-.5,.12),(.5,.12),(.5,.26),(.42,.3),(-.44,.32),(-.5,.26)],[(-.3,.36),(.3,.34),(.12,.5),(-.18,.5)]):flat(b,m,[(x-u*s,y+v*s) for u,v in P],z)
    for u in(-.28,.3):flat(b,m,[(x-(u+.1*math.cos(a*TAU/8))*s,y+(.03+.1*math.sin(a*TAU/8))*s) for a in range(8)],z-.03)
def irob(b,m,x,y,z,s):
    # a standing machine, s high: trunk, limbs, a plain block on top
    for P in([(-.17,.52),(.17,.52),(.24,.82),(-.24,.82)],[(-.07,.86),(.07,.86),(.06,.98),(-.06,.98)],[(-.38,.4),(-.29,.4),(-.27,.82),(-.38,.76)],[(.38,.4),(.29,.4),(.27,.82),(.38,.76)],[(-.21,0),(-.06,0),(-.03,.48),(-.17,.48)],[(.21,0),(.06,0),(.03,.48),(.17,.48)]):flat(b,m,[(x-u*s,y+v*s) for u,v in P],z)
def arrow(b,m,x,y,z,w,h,d=1):
    # to the reader's right for d = 1
    flat(b,m,[(x+d*w/2,y-h*.17),(x-d*w*.05,y-h*.17),(x-d*w*.05,y+h*.17),(x+d*w/2,y+h*.17)],z);flat(b,m,[(x-d*w*.05,y-h/2),(x-d*w/2,y),(x-d*w*.05,y+h/2)],z)
def wheel(b,x,y,z,r,w,ax='x',n=10,rim='steel'):
    # tyre and rim, axle along x or z
    k=dict(rz=PI/2) if ax=='x' else dict(rx=PI/2)
    if LO:return b.cyl('grass',r,r,w,x,y,z,seg=6,G=1e4,**k)
    b.lathe('grass',[(r*.62,-w/2),(r*.93,-w/2),(r,-w*.32),(r,w*.32),(r*.93,w/2),(r*.62,w/2)],x,y,z,seg=n,caps=False,**k)
    b.lathe(rim,[(r*.24,-w*.2),(r*.3,-w*.34),(r*.62,-w*.44)],x,y,z,seg=n,caps=False,inv=True,**k);b.lathe(rim,[(r*.62,w*.44),(r*.3,w*.34),(r*.24,w*.2)],x,y,z,seg=n,caps=False,inv=True,**k)
    b.cyl('dark',r*.24,r*.24,w*.4,x,y,z,seg=6,G=1e4,**k)
# ---- tool arm ----
def rarm(b,x,z,a,p1,p2,tip,m='brass'):
    if LO:# two links on a block
        with b.at((x,0,z),ry=a):
            bx(b,'gun',1.8,1.8,1.8,0,.2,0,'flrkt');P=[(0,2.),p1,p2]
            for (u,v),(q,w) in zip(P,P[1:]):b.beam(m,(u,v,0),(q,w,0),.6,.6,up=(0,0,1))
        return
    # a tool arm that stands on the floor: base, turning head, two links, wrist; the points are in its own plane (reach, height)
    with b.at((x,0,z),ry=a):
        n=6 if LO else 12;b.cyl('gun',1.0 if LO else 1.05,1.25,1.4 if LO else .55,0,.9 if LO else .5,0,seg=n,G=1e4)
        if not LO:b.cyl('steel',.85,.85,.5,0,1.02,0,seg=n,G=1e4)
        if not LO:
            for s in(-1,1):ex(b,m,[(-.6,1.25),(.6,1.25),(.42,2.5),(-.42,2.5)],s*.34,s*.62)
        P=[(0,2.1),p1,p2]
        for (u,v),(q,w),t,mm in((P[0],P[1],.62,m),(P[1],P[2],.46,m)):b.beam(mm,(u,v,0),(q,w,0),t,t*1.25,up=(0,0,1),bev=0 if LO else .07)
        for (u,v),r in((P[1],.5),) if LO else((P[0],.52),(P[1],.5),(P[2],.32)):b.cyl('dark',r,r,1.36 if r>.4 else .8,u,v,0,rx=PI/2,seg=n,G=1e4)
        b.beam('steel',(p2[0],p2[1],0),(tip[0],tip[1],0),.3,.3)
        d=Vector((tip[0]-p2[0],tip[1]-p2[1])).normalized();b.beam('glowA',(tip[0],tip[1],0),(tip[0]+d.x*.16,tip[1]+d.y*.16,0),.14,.14)
        if not LO:b.tube('grass',[(-.5,1.3,.1),(-.95,2.6,.2),(p1[0]*.5-.75,(2.1+p1[1])/2+.5,.42),(p1[0]-.2,p1[1]+.6,.4),((p1[0]+p2[0])/2,(p1[1]+p2[1])/2+.55,.3)],.09,sides=5,caps=False)
def cap2(b,m,r,L,x,y,z,ax='x'):
    k=dict(rz=PI/2) if ax=='x' else {};n=10 if LO else 14
    b.lathe(m,[(0,-L/2),(r*.62,-L/2+r*.14),(r,-L/2+r*.5),(r,L/2-r*.5),(r*.62,L/2-r*.14),(0,L/2)] if LO else [(0,-L/2),(r*.6,-L/2+r*.12),(r*.9,-L/2+r*.36),(r,-L/2+r*.66),(r,L/2-r*.66),(r*.9,L/2-r*.36),(r*.6,L/2-r*.12),(0,L/2)],x,y,z,seg=n,caps=False,**k)
    if not LO:
        for t in(-.27,.27):b.lathe('steel',[(r+.045,-.24),(r+.045,.24)],x+(t*L if ax=='x' else 0),y+(0 if ax=='x' else t*L),z,seg=n,caps=False,**k)
# ---- the turning ring: a flush plate with a line of light, low lamps round it; here a car becomes a robot ----
def ring(b,x,z,y,r=6.9):
    # y: the floor it lies in; its plate stands 7 cm above that, with a sloping rim
    with b.at((x,0,z)):
        t=y+.07;n=12 if LO else 28
        disc(b,'steel',r,r+.3,t,y-.06,n)
        if LO:disc(b,'gun',0,r-.62,t,t,n);disc(b,'glowC',r-.62,r-.34,t,t,n);disc(b,'gun',r-.34,r,t,t,n)
        else:
            disc(b,'gun',r-.34,r,t,t,n);disc(b,'glowC',r-.6,r-.34,t,t,n);disc(b,'steel',r-2.3,r-.6,t,t,n);disc(b,'dark',r-2.45,r-2.3,t,t,n);disc(b,'gun',r-4.2,r-2.45,t,t,n);disc(b,'dark',r-4.35,r-4.2,t,t,n);disc(b,'steel',.7,r-4.35,t,t,n);disc(b,'dark',0,.7,t,t,n)
            for h in(0,PI):# two arrows that chase each other round the plate
                R=r-3.32;q=lambda a,d:((R+d)*math.cos(a),(R+d)*math.sin(a))
                for i in range(5):a,c=h+.3+i*.4,h+.3+(i+1)*.4;floorp(b,'paintW',[q(a,-.26),q(a,.26),q(c,.26),q(c,-.26)],t+.04)
                a=h+2.3;floorp(b,'paintW',[q(a,-.66),q(a,.66),q(a+.36,0)],t+.04)
        for i in range(8):# low lamps, their light on the plate
            a=(i+.5)*TAU/8
            with b.at(((r+.75)*math.cos(a),0,(r+.75)*math.sin(a)),ry=-a-PI/2):
                if LO:bx(b,'glowW',.7,.22,.3,0,y,0,'ft')
                else:ez(b,'steel',[(-.22,y-.05),(.3,y-.05),(.3,y+.2),(.1,y+.36),(-.22,y+.28)],-.5,.5);bx(b,'glowW',.8,.13,.05,0,y+.08,-.245,'ftlru')
def b280(b):ring(b,0,0,0)
# ---- driveway plate, drawn out to the kerb, and the ramp there ----
def b282(b):
    h=.08;bx(b,'conc',9.4,h+.1,1,0,-.1,-.5,'t')
    for s in(-1,1):quad4(b,'steel',[(s*4.7,h,0),(s*4.7,h,-1),(s*5.0,-.06,-1),(s*5.0,-.06,0)],(s,1,0));floorp(b,'paintY',[(s*4.1,0),(s*4.4,0),(s*4.4,-1),(s*4.1,-1)],h+.035)
def b283(b):
    h=.08;P=lambda x0,x1,z0,y0,z1,y1:quad4(b,'steel',[(x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1)],(0,1,-.2))
    P(-4.7,4.7,0,h,-1.6,-.44)
    for s in(-1,1):quad4(b,'steel',[(s*4.7,h,0),(s*4.7,-.44,-1.6),(s*5.0,-.44,-1.6),(s*5.0,-.06,0)],(s,1,0))
    if not LO:
        for i in range(8):x=-4.1+i*1.17;quad4(b,'paintY' if i%2 else 'dark',[(x-.42,h+.035-.018,-.06),(x+.42,h+.035-.018,-.06),(x+.42,h+.035-.52*.62,-1.0),(x-.42,h+.035-.52*.62,-1.0)],(0,1,-.2))
# ---- emblems: a dark plate, a ring of light, one plain sign in it ----
def seg_(b,m,x,y,z,r0,r1,a0,a1,n):
    for i in range(n):
        a,c=a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n;flat(b,m,[(x-r0*math.cos(a),y+r0*math.sin(a)),(x-r1*math.cos(a),y+r1*math.sin(a)),(x-r1*math.cos(c),y+r1*math.sin(c)),(x-r0*math.cos(c),y+r0*math.sin(c))],z)
def pict(b,k,x,y,z,r,m):
    # seen from -z, so u runs against x; r: half height
    F=lambda P:flat(b,m,[(x-u*r,y+v*r) for u,v in P],z)
    if k=='bolt':F([(.22,.95),(-.52,-.1),(-.02,-.1),(.12,.1)]);F([(-.22,-.95),(.52,.1),(.12,.1),(-.02,-.1)])
    elif k=='wrench':
        c=math.cos(PI/4);F([((u*c-v*c),(u*c+v*c)) for u,v in((-.5,-.15),(.46,-.15),(.46,.15),(-.5,.15))])
        seg_(b,m,x-.62*c*r,y+.62*c*r,z,.17*r,.40*r,PI/4+.72,PI/4+TAU-.72,5 if LO else 9);seg_(b,m,x+.66*c*r,y-.66*c*r,z,.13*r,.32*r,0,TAU,6 if LO else 10)
    elif k=='wheel':seg_(b,m,x,y,z,.62*r,.9*r,0,TAU,8 if LO else 18);seg_(b,m,x,y,z,0.02*r,.2*r,0,TAU,6 if LO else 10);[seg_(b,m,x,y,z,.24*r,.58*r,a*TAU/5-.17,a*TAU/5+.17,1) for a in range(5)]
def emblem(b,k,x,y,z,r,m='glowC',plate=True):
    if plate:b.cyl('dark',r,r,.4,x,y,z+.2,rx=PI/2,seg=12 if LO else 24,G=1e4)
    if not LO:seg_(b,m,x,y,z-.04,r*.86,r*.94,0,TAU,24)
    pict(b,k,x,y,z-.04,r*.72,m)
# ---- the service station: one lot of 60 x 44 m ----
def tooldesk(b,x,z,w=8.6):
    # bench with drawers at a robot's hand, a wall of tools over it, a strip of light above; faces -z, z: the wall
    cb(b,'brass',w,.3,2.,x,3.0,z-1.,.06);bx(b,'gun',w-.3,2.8,1.8,x,.2,z-.95,'flr');col(x,z-1.,w,2.,0,3.3)
    n=4
    for i in range(n):
        q=w/n
        for j in () if LO else(0,1):
            X=x-w/2+(i+.5)*q;bx(b,'steel',q-.3,1.16,.1,X,.42+j*1.28,z-1.95,'flrt');bx(b,'dark',q*.45,.1,.1,X,1.3+j*1.28,z-2.05,'ft')
    bg(b,'dark',w,4.3,.14,x,3.9,z-.13,'flrt',2.2);bg(b,'glowW',w-.4,.16,.4,x,8.5,z-.3,'fklru',2.4)
    if LO:return
    bx(b,'steel',w+.3,.16,.34,x,8.24,z-.25,'flrtu')
    # hanging in a row: wrenches of three sizes, a gear, hammers
    def spanner(X,Y,s,m):
        Z=z-.3;ex(b,m,[(X-.16*s,Y),(X+.16*s,Y),(X+.16*s,Y+2.5*s),(X-.16*s,Y+2.5*s)],Z,Z+.1)
        for t in(-1,1):ex(b,m,[(X+t*.05*s,Y+2.42*s),(X+t*.46*s,Y+2.75*s),(X+t*.4*s,Y+3.34*s),(X+t*.18*s,Y+3.34*s)],Z-.03,Z+.1)
        b.lathe(m,[(.34*s,-.1),(.34*s,.07),(.16*s,.07)],X,Y,Z,rx=-PI/2,seg=8,caps=False)
    for i,s in enumerate((1.1,.92,.74)):spanner(x+w/2-.8-i*1.15,4.35,s,'chrome')
    b.lathe('steel',[(1.0,-.08),(1.0,.1),(.42,.16),(.42,-.08)],x-.55,6.1,z-.3,rx=-PI/2,seg=12,caps=False)
    for i in range(3):
        X=x-w/2+.7+i*.95;ex(b,('brass','blue','brass')[i],[(X-.11,4.2),(X+.11,4.2),(X+.11,6.6),(X-.11,6.6)],z-.36,z-.2);bx(b,'chrome',.8,.5,.4,X,6.5,z-.4,'flrtu')
def carbody(b,x,y,z):
    # a car on the lift, nose to -z: tub, cabin, four wheels; y: the height of its sill
    with b.at((x,y,z)):
        if LO:ez(b,'panel',[(-2.5,0),(2.5,0),(2.5,.8),(.9,1.45),(-.6,1.45),(-1.4,.85),(-2.5,.65)],-1.2,1.2);bx(b,'grass',2.3,.8,4.2,0,-.4,0,'fklru');return
        ez(b,'panel',[(-2.35,0),(2.45,0),(2.5,.55),(2.3,.85),(-1.3,.85),(-2.45,.6),(-2.55,.3)],-1.2,1.2);ez(b,'dark',[(-1.25,.85),(1.9,.85),(1.0,1.4),(-.35,1.42)],-1.0,1.0);ez(b,'panel',[(-.35,1.42),(1.02,1.4),(1.0,1.5),(-.3,1.52)],-1.02,1.02)
        for s in(-1,1):
            for t in(-1.5,1.55):wheel(b,s*1.12,-.05,t,.5,.42,'x',8)
            bx(b,'glowW',.5,.12,.06,s*.8,.42,-2.56,'f');bx(b,'glowR',.6,.1,.06,s*.75,.5,2.5,'k')
        for t in(-1.5,1.55):bx(b,'steel',2.,.16,.2,0,-.13,t,'fkut')
        cb(b,'gun',1.1,.3,3.6,0,-.24,0,.05)
def rackw(b,W=13.2):
    # three bays of shelves, open to -z: engine blocks below, tyres and forearms in the middle, wheels above; its back at z = 1.45
    n=3;q=W/n;ys=(.35,3.15,5.85)
    for i in range(n+1):
        x=-W/2+i*q;bx(b,'gun',.3,8.6,.3,x,.2,-1.3,'fklr');bx(b,'gun',.3,8.6,.3,x,.2,1.25,'fklr')
        if not LO:
            bx(b,'steel',.16,.16,2.3,x,4.4,0,'lrt')
    for y in ys:bg(b,'steel',W-.3,.2,2.7,0,y,0,'fkut',3.2);bx(b,'brass',W-.3,.26,.1,0,y-.03,-1.4,'ftu')
    bg(b,'dark',W+.3,8.6,.12,0,.2,1.47,'fk',3.4)
    ez(b,'gun',[(1.6,8.8),(-2.6,9.35),(-2.6,9.65),(1.6,9.2)],-W/2-.4,W/2+.4)
    bg(b,'glowW',W-1.,.12,.34,0,8.98,-1.25,'fklru',2.4)
    for i,x in enumerate(()if LO else(-5.4,-3.,-.9,1.4,3.6,5.5)):
        if i%2==0:
            bx(b,('gun','steel','blue')[i//2],1.7,1.2,1.7,x,.55,0,'flrt')
            if not LO:
                for s in(-1,1):
                    with b.at((x+s*.42,1.68,0),rz=-s*.42):bx(b,'brass' if i%4 else 'steel',.62,.86,1.5,0,0,0,'flrt')
                b.cyl('dark',.42,.42,.16,x,1.1,-.9,rx=PI/2,seg=8,G=1e4)
        else:
            for j in range(1 if LO else 3):b.cyl('grass',.82,.82,1.9 if LO else .6,x,1.5 if LO else .86+j*.66,0,seg=6 if LO else 12,G=1e4)
    if LO:bx(b,'gun',12.,1.5,1.7,0,.5,0,'ft')
    for i in range(1,5,2) if LO else range(5):
        x=-5.3+i*2.65;c=('panel','blue','panel','red','panel')[i]
        ez(b,c,[(-1.05,3.36),(1.0,3.36),(1.0,4.35),(-.2,4.65),(-1.05,4.35)],x-.46,x+.46)
        if not LO:bx(b,'dark',.6,.62,.4,x,3.44,-1.2,'flrt');bx(b,'steel',.2,.5,1.5,x,4.3,.1,'flrt')
    if LO:bx(b,'grass',12.,1.7,.7,0,6.05,-.2,'ft')
    for i in () if LO else range(6):
        x=-5.5+i*2.2
        if LO:pass
        else:b.lathe('grass',[(.95,-.38),(.95,.3),(.6,.36)],x,7.0,-.2,rx=-PI/2,seg=10,caps=False);b.lathe('steel',[(.6,.36),(.2,.04)],x,7.0,-.2,rx=-PI/2,seg=10,caps=False);b.lathe('dark',[(.2,.04),(0,.3)],x,7.0,-.2,rx=-PI/2,seg=5,caps=False)
def charger(b,x):
    # an island under the canopy: kerb, column, a low post for cars in front, a high one for robots behind; both used from either side
    F=.25;cb(b,'conc',2.4,.32,9.6,x,F-.02,-12,.1);col(x,-12,2.4,9.6,-.3,.55);col(x,-16.4,2.1,.4,0,1.45)
    if not LO:
        for t in(-1,):
            for s in(-1,1):bx(b,'paintY',.34,.95,.34,x+s*.85,.5,-12+t*4.4,'fklrt')
    cb(b,'gun',1.,9.1,1.6,x,.5,-12,.1);col(x,-12,1.,1.6,0,9.7)
    if not LO:
        for s in(-1,1):bx(b,'glowC',.05,7.8,.14,x+s*.59,1.6,-12,'fklr')
        bx(b,'steel',1.9,.3,2.6,x,9.38,-12,'fklru')
    # for cars: screen, plug in its holster, cable
    cb(b,'panel',1.1,3.2,1.5,x,.5,-14.9,.14);col(x,-14.5,2.3,2.4,0,3.8)
    for s in(-1,1):
        bx(b,'glowC',.06,.95,1.0,x+s*.56,2.35,-14.9,'l' if s<0 else 'r')
        if not LO:
            bx(b,'dark',.07,.9,1.1,x+s*.55,1.2,-14.9,'l' if s<0 else 'r');b.beam('steel',(x+s*.6,1.7,-14.5),(x+s*.95,2.0,-14.5),.26,.26);b.beam('brass',(x+s*.9,2.05,-14.5),(x+s*1.0,1.35,-14.5),.3,.3)
            b.tube('grass',[(x+s*1.0,1.4,-14.5),(x+s*1.05,.85,-14.1),(x+s*.7,1.0,-13.6),(x+s*.5,2.6,-13.9)],.09,sides=4,caps=False)
    # for robots: a spine with contact plates at hip, back and shoulders on both sides
    cb(b,'gun',1.1,7.4,1.9,x,.5,-9.2,.16);col(x,-9.2,1.9,2.6,0,8.)
    for s in(-1,1):
        for t in(-1,1):bx(b,'glowA',.06,5.8,.12,x+s*.56,1.4,-9.2+t*.78,'fk'+('l' if s<0 else 'r'))
        if not LO:
            for y,w in((2.6,1.5),(4.2,1.9),(5.7,2.5)):
                with b.at((x+s*.55,y,-9.2),ry=-s*PI/2):bx(b,'steel',w,.62,.46,0,0,-.12,'flrtu');bx(b,'brass',w*.36,.3,.1,0,.16,-.39,'ftlr')
            for t in(-1,1):floorp(b,'paintY',[(x+s*2.0+u*1.25,-9.2+t*.85+v*.42) for u,v in((-.6,-1),(.6,-1),(.6,1),(-.6,1))],F+.04)
def lotwall(b,x0,z0,x1,z1,h):
    # foot, wall, coping, a line of light under it towards the lot
    ex_=abs(x1-x0)>abs(z1-z0);l=abs(x1-x0)+abs(z1-z0)
    with b.at(((x0+x1)/2,0,(z0+z1)/2),ry=0 if ex_ else (PI/2 if x0<0 else -PI/2)):
        bg(b,'gun',l,.7,1.5,0,-.1,0,'fklrt',9.);bg(b,'conc',l,h-.7,.8,0,.6,0,'fklr',9.);bx(b,'steel',l+.1,.24,1.05,0,h-.24,0,'fklrtu');bg(b,'glowW',l-2.4,.1,.06,0,h-.36,-.43,'fu',12.)
        if not LO:
            for i in range(int(l//6)):bx(b,'gun',.5,h-.8,.12,-l/2+3.+i*6.,.6,-.46,'flr')
def b281(b):
    global LC;LC=14.;F=.25
    # floor: concrete, a sloping edge all round, two driveways down to the street
    bg(b,'conc',60,F+.1,42.2,0,-.1,.9,'t',3.3);bx(b,'steel',60,F+.1,42.2,0,-.1,.9,'klr');col(0,0,60,44,-.5,F)
    D=[(21,5.),(-21,5.)];K=[(28,2.),(0,16.),(-28,2.)]
    for x,h in D:quad4(b,'gun',[(x-h,F,-20.2),(x+h,F,-20.2),(x+h,-.06,-22.3),(x-h,-.06,-22.3)],(0,1,-.2))
    for x,h in K:
        cb(b,'conc',2*h,.7,1.9,x,-.1,-21.1,.1)
        if h>5:bg(b,'gun',2*h-.8,.1,1.1,x,.6,-21.1,'fklrt',4.);col(x,-21.1,2*h,1.9,-.3,.62)
        else:col(x,-21.1,2*h,1.9,-.3,.6)
    for x in(26.7,15.3,-15.3,-26.7):# low lamps beside the driveways
        cb(b,'steel',.7,1.5,.7,x,.5,-21.1,.08);bx(b,'glowA',.5,.24,.06,x,1.55,-21.48,'f');bx(b,'glowA',.5,.24,.06,x,1.55,-20.72,'k');col(x,-21.1,.76,.8,0,2.)
    if not LO:
        # painted: edge of the driveways, arrows in and out, bays at the islands, the way to the gates
        q=F+.04
        for x,s in((21,1),(-21,-1)):
            z=-19.0 if s<0 else -19.4
            if s<0:floorp(b,'paintW',[(x-.22,z-.2),(x+.22,z-.2),(x+.22,z+2.4),(x-.22,z+2.4)],q);floorp(b,'paintW',[(x-.7,z-.2),(x+.7,z-.2),(x,z-1.)],q)
        z0,z1=-18.4,-5.6
        for i in(-14,-2):
                for e in(-1,1):
                    floorp(b,'paintW',[(i+e*2.6-.09,z0),(i+e*2.6+.09,z0),(i+e*2.6+.09,z1),(i+e*2.6-.09,z1)],q)
        for x in(-11,1,13):
            for e in(-1,1):floorp(b,'paintY',[(x+e*4.4-.11,-3.6),(x+e*4.4+.11,-3.6),(x+e*4.4+.11,1.9),(x+e*4.4-.11,1.9)],q)
    ring(b,21,-10.6,F,6.6)
    # ---- canopy: three islands, a flat roof with fields of light set into its underside ----
    for x in(-20,-8,4):charger(b,x)
    cx,cw,y0=-8.,38.,9.7
    bg(b,'gun',cw,.02,14,cx,y0,-12,'u',3.);ez(b,'gun',[(-19.1,y0),(-4.9,y0),(-4.9,y0+1.5),(-18.9,y0+1.5),(-19.3,y0+1.3),(-19.3,y0+.2)],cx-cw/2,cx+cw/2) if LO else None
    if LO:
        for z,o in((-19.45,'f'),(-4.75,'k')):bx(b,'brass',cw+.7,.34,.2,cx,y0+.95,z,'t'+o);bx(b,'glowC',cw+.2,.14,.2,cx,y0+.38,z,o)
    if not LO:
        for s,o in((-19,'f'),(-5,'k')):bg(b,'gun',cw+.5,1.5,.3,cx,y0,s,'fkut',3.4);bx(b,'brass',cw+.7,.34,.24,cx,y0+.95,s+(-.2 if o=='f' else .2),'fkutlr');bg(b,'glowC',cw+.2,.12,.1,cx,y0+.38,s+(-.2 if o=='f' else .2),o+'utlr',6.)
        for s in(-1,1):bx(b,'gun',.3,1.5,13.7,cx+s*(cw/2+.1),y0,-12,'lrtu');bx(b,'brass',.24,.34,14.2,cx+s*(cw/2+.3),y0+.95,-12,'lrtufk')
        bg(b,'dark',cw,.1,13.7,cx,y0+1.,-12,'t',9.)
        for x in(-20,-9,2):bx(b,'steel',5.,.7,7.,x,y0+1.06,-12,'fklrt');[bx(b,'dark',4.2,.06,1.7,x,y0+1.76,-14.3+j*2.3,'fklrt') for j in range(3)]
    col(cx,-12,cw+.6,14.6,y0,y0+1.7)
    for x in(-24.2,-14,-2,8.2):
        for z in(-16.9,-14.3,-9.7,-7.1):
            if LO:
                if z in(-16.9,-9.7):bx(b,'glowW',5.,.1,2.,x,y0-.12,z+1.1,'fklru')
            else:bg(b,'glowW',5.,.1,1.0,x,y0-.12,z,'fklru',2.6)
    # the sign of the charging bays on the canopy's front
    emblem(b,'bolt',-8,11.2,-19.8,1.75)
    # ---- garage: three gates 9.4 m wide, 9.2 m clear ----
    X0,X1,Z0,Z1,H=-17.,19.,2.5,19.5,13.2;xc,W=(X0+X1)/2,X1-X0;G=(-11,1,13);t=.6
    # outer walls, inner walls
    bg(b,'gun',W,H+.1,.0,xc,-.1,Z1,'k',7.)
    for s,x,f in((-1,X0,'l'),(1,X1,'r')):bg(b,'gun',.0,H+.1,Z1-Z0,x,-.1,(Z0+Z1)/2,f,4.5)
    bg(b,'paintW',W-2*t,11.,.0,xc,F-.05,Z1-t,'f',2.4)
    for s,x,f in((-1,X0+t,'r'),(1,X1-t,'l')):bg(b,'paintW',.0,11.,Z1-Z0-t-.9,x,F-.05,(Z0+.9+Z1-t)/2,f,2.4)
    col(xc,Z1-t/2,W,t,0,H);col(X0+t/2,(Z0+Z1)/2,t,Z1-Z0,0,H);col(X1-t/2,(Z0+Z1)/2,t,Z1-Z0,0,H)
    for a,c in((X0,-15.7),(-6.3,-3.7),(5.7,8.3),(17.7,X1)):
        bg(b,'gun',c-a,9.6,.9,(a+c)/2,-.1,Z0+.45,'f'+('l' if a>X0 else '')+('r' if c<X1 else ''),2.6);bg(b,'paintW',c-a,9.3,.0,(a+c)/2,F-.05,Z0+.9,'k',2.6);col((a+c)/2,Z0+.45,c-a,.9,0,9.6)
    bg(b,'gun',W,H-9.45,.9,xc,9.45,Z0+.45,'fu',3.);bg(b,'paintW',W,2.,.0,xc,9.45,Z0+.9,'k',3.);col(xc,Z0+.45,W,.9,9.45,H)
    bg(b,'conc',W-2*t,.0,Z1-Z0-t-.9,xc,11.0,(Z0+.9+Z1-t)/2,'u',3.);bg(b,'dark',W,.0,Z1-Z0,xc,H,(Z0+Z1)/2,'t',6.);col(xc,(Z0+Z1)/2,W,Z1-Z0,11.0,H)
    # coping, a band of paint over the gates with a line of light, frames of the gates, pilasters
    for z in(Z0,Z1):bx(b,'steel',W+.5,.4,.6,xc,H-.02,z,'fklrtu')
    for x in(X0,X1):bx(b,'steel',.6,.4,Z1-Z0-.6,x,H-.02,(Z0+Z1)/2,'lrtu')
    bx(b,'brass',W+.2,.7,.24,xc,10.3,Z0-.12,'flrtu');bg(b,'glowA',W-.6,.14,.12,xc,10.12,Z0-.16,'flru',4.)
    for x in G:
        for s in(-1,1):bx(b,'brass',.34,9.45,.3,x+s*4.92,-.05,Z0-.13,'flr')
        bx(b,'brass',10.08,.34,.3,x,9.4,Z0-.13,'flrtu')
        if not LO:
            bx(b,'steel',9.4,.5,.3,x,9.22,Z0+.95,'fkutlr')
    if not LO:
        for x in(-5,7):bx(b,'steel',1.2,8.6,.2,x,.1,Z0-.1,'flrt');bg(b,'glowA',.18,6.,.08,x,2.,Z0-.24,'flrtu',9.)
        for z in(5.5,9.,12.5,16.):bx(b,'steel',.24,H-.3,.7,X0-.12,.0,z,'lfk');bx(b,'steel',.24,H-.3,.7,X1+.12,.0,z,'rfk')
        for i in range(5):bx(b,'steel',.7,H-.3,.24,xc-15+i*7.5,.0,Z1+.12,'klr')
        # on the roof: two coolers, a duct
        for x in(-9.5,9.):
            cb(b,'steel',6.,1.9,4.2,x,H-.02,11.5,.16)
            for s in(-1,1):b.cyl('dark',1.2,1.2,.16,x+s*1.45,H+1.94,11.5,seg=14,G=1e4)
        b.tube('steel',[(-6.6,H+.8,11.5),(-1.,H+.8,11.5),(1.,H+.8,13.2),(1.,H-.3,13.2)],.55,sides=8,caps=False)
    emblem(b,'wrench',1,12.6,Z0-.55,1.8,'glowA')
    # ceiling lamps and beams
    for x in G:
        for z in(6.,10.6,15.2):bg(b,'glowW',8.4,.1,.7,x,10.86,z,'fklru',2.8)
    if not LO:
        for x in(-5,7):bx(b,'gun',.6,.8,Z1-Z0-1.5,x,10.2,(Z0+Z1)/2+.15,'lru')
    # bay 1 (+x): a car on the lift between two posts
    x=13.;z=10.8
    for s in(-1,1):
        cb(b,'brass',.9,6.6,1.2,x+s*2.9,F-.02,z,.1);col(x+s*2.9,z,.9,1.2,0,6.8)
        if not LO:bx(b,'steel',.3,5.6,.5,x+s*2.38,.7,z,'fklr');cb(b,'steel',1.5,.24,1.9,x+s*2.9,F-.02,z,.05)
        for q in()if LO else(-1.,1.):b.beam('steel',(x+s*2.4,3.35,z+q*.2),(x+s*.95,3.42,z+q*1.0),.28,.22)
    carbody(b,x,3.75,z);col(x,z,2.6,5.1,3.1,5.3);col(x,z,5.2,2.6,3.1,4.)
    if not LO:
        cb(b,'red',1.8,2.6,1.2,x+4.4,F-.02,5.6,.1);bx(b,'steel',1.5,.1,.1,x+4.4,2.2,4.96,'flrtu');bx(b,'steel',1.5,.1,.1,x+4.4,1.4,4.96,'flrtu');col(x+4.4,5.6,1.8,1.2,0,2.9)
    # bay 2: the cradle for a robot, two arms beside it
    x=1.;z=15.4
    cb(b,'gun',3.8,.5,3.2,x,F-.02,z+.9,.12);ez(b,'steel',[(z+1.1,.6),(z+2.4,.6),(z+2.,8.2),(z+1.2,8.2)],x-.6,x+.6);col(x,z+.9,3.8,3.2,-.3,.75);col(x,z+1.3,4.8,2.2,1.,6.4);col(x,z+1.6,1.9,1.5,0,8.7)
    for y,w in((3.0,1.5),(5.5,2.3)):
        cb(b,'gun',w*2,.7,.7,x,y,z+.95,.1)
        if not LO:
            for s in(-1,1):ez(b,'brass',[(z+1.2,y+.06),(z+.3,y+.1),(z+.1,y+.34),(z+.3,y+.6),(z+1.2,y+.64)],x+s*w-(.17),x+s*w+.17)
    bx(b,'steel',1.9,1.1,.5,x,7.6,z+1.,'fklrtu');bg(b,'glowC',.3,1.6,.1,x,3.8,z+.95,'flrtu',9)
    if not LO:
        for s in(-1,1):b.tube('grass',[(x+s*.4,.75,z+2.1),(x+s*.75,3.,z+2.4),(x+s*.6,5.,z+2.25),(x+s*.3,6.6,z+2.)],.12,sides=5,caps=False)
        for s in(-1,1):floorp(b,'paintY',[(x+s*1.0+u*.42,z-1.9+v*1.2) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))],F+.04)
    rarm(b,x-4.7,11.6,-.42,(.5,5.5),(2.3,5.8),(2.9,4.8));rarm(b,x+4.7,11.6,PI+.42,(.4,4.6),(2.2,4.3),(2.8,3.5));col(x-4.7,11.6,2.1,2.1,0,2.8);col(x+4.7,11.6,2.1,2.1,0,2.8);col(x-3.4,12.2,2.9,1.8,2.8,6.4);col(x+3.4,12.2,2.7,1.8,2.8,5.4)
    # bay 3: free, a striped field on the floor; benches along the back wall here and in bay 1, bottles of gas in the corner
    x=-11.
    if not LO:
        a,c,e,g=x-3.4,x+3.4,5.4,13.2;q=F+.04
        for z in(e,g):
            for i in range(9):u=a+i*(c-a)/9;floorp(b,'paintY',[(u,z-.25),(u+.42,z-.25),(u+.74,z+.25),(u+.32,z+.25)],q)
        for u in(a,c):floorp(b,'paintY',[(u-.09,e+.5),(u+.09,e+.5),(u+.09,g-.5),(u-.09,g-.5)],q)
        bx(b,'dark',3.6,.05,4.6,x,F,9.3,'fklrt');[bx(b,'steel',.14,.06,4.4,x-1.5+i*.5,F+.05,9.3,'fklrt') for i in range(7)]
    tooldesk(b,-10.6,Z1-t);tooldesk(b,13.,Z1-t)
    if not LO:
        for i in range(3):b.lathe(('red','blue','steel')[i],[(0,2.95),(.2,2.9),(.42,2.5),(.42,0)],-15.9,F-.02,14.2+i*1.0,seg=10,caps=False);b.cyl('chrome',.12,.12,.4,-15.9,3.3,14.2+i*1.0,seg=6,G=1e4)
        bx(b,'steel',.14,.2,3.2,-15.42,1.9,15.2,'fklrtu')
    col(-15.9,15.2,.95,3.2,0,3.5)
    # an engine on a stand and a cart, near the side wall of bay 3
    cb(b,'steel',1.8,.9,1.8,-15.3,F-.02,7.,.1);cb(b,'gun',1.6,1.4,1.7,-15.3,1.1,7.,.14);col(-15.3,7.,1.8,1.9,0,3.4)
    if not LO:
        for s in(-1,1):
            with b.at((-15.3+s*.4,2.35,7.),rz=-s*.42):bx(b,'chrome',.6,.72,1.5,0,0,0,'flrtk');bx(b,'brass',.4,.18,1.3,0,.72,0,'flrtk')
        b.cyl('dark',.42,.42,.16,-15.3,1.8,6.1,rx=PI/2,seg=10,G=1e4)
    # ---- parts racks along the side wall (+x) ----
    with b.at((X1+2.05,0,11.),ry=-PI/2):rackw(b)
    col(X1+2.05,11.,3.1,13.7,0,9.2);col(X1+2.4,11.,4.3,14.,8.8,9.7)
    if not LO:# goods on the floor before them
        for i,(m,z) in enumerate((('blue',18.6),('gun',16.4))):cb(b,m,1.9,1.5,1.7,27.6,F-.02,z,.1);bx(b,'steel',1.94,.16,1.74,27.6,.9,z,'fklr')
        for j in range(3):b.cyl('grass',.85,.85,.6,27.6,F+.3+j*.64,14.2,seg=14,G=1e4)
        col(27.6,17.5,1.9,4.,0,1.75);col(27.6,14.2,1.6,1.6,0,2.2)
    # ---- energy tanks behind a fence (-x) ----
    cb(b,'conc',10.4,.5,14.2,-23.4,F-.03,12.8,.1)
    for x in(-26.,-21.2):
        with b.at((x,3.1,13.2),ry=PI/2):cap2(b,'panel',1.85,11.4,0,0,0)
        for z in(9.6,16.8):ex(b,'gun',[(x-1.7,.6),(x+1.7,.6),(x+1.58,2.2),(x-1.58,2.2)],z-.4,z+.4)
    if not LO:
        b.tube('steel',[(-26.,3.1,7.6),(-26.,3.1,7.0),(-25.6,2.6,6.8),(-24.6,1.9,6.8)],.26,sides=8,caps=False);b.tube('steel',[(-21.2,3.1,7.6),(-21.2,3.1,7.0),(-21.6,2.6,6.8),(-22.6,1.9,6.8)],.26,sides=8,caps=False)
        cb(b,'brass',2.2,1.5,1.4,-23.6,.7,6.9,.12);b.cyl('steel',.5,.5,.3,-23.6,1.5,6.1,rx=PI/2,seg=12,G=1e4)
    for x in(-26.,-21.2):bx(b,'glowC',.3,.12,6.4,x,4.94,13.2,'fklrt')
    for i in range(5):bx(b,'steel',.2,3.4,.2,-28.4+i*2.75,.2,5.4,'fklrt')
    for y in(1.5,3.1)if LO else(.7,1.5,2.3,3.1):bx(b,'steel',11.,.12,.08,-22.9,y,5.4,'fktu')
    col(-22.95,5.4,11.2,.5,0,3.6);col(-23.,13.2,10.,12.6,0,5.)
    # ---- a low wall closes the lot behind and at the sides ----
    for x0,z0,x1,z1 in((-30.,21.1,30.,21.1),(-29.2,20.2,-29.2,5.3),(29.2,20.2,29.2,3.4)):lotwall(b,x0,z0,x1,z1,2.6)
    col(0,21.1,60,1.5,-.2,2.6);col(-29.2,12.75,1.5,14.9,-.2,2.6);col(29.2,11.8,1.5,16.8,-.2,2.6)
    # ---- the sign at the street, read by who drives past: charge, repair, change ----
    x,z=12.6,-20.3;cb(b,'steel',1.5,.9,4.2,x,-.1,z,.12);ez(b,'dark',[(z-1.7,.7),(z+1.7,.7),(z+1.7,13.2),(z-1.7,12.6)],x-.45,x+.45);col(x,z,1.5,4.2,-.2,.8);col(x,z,.9,3.4,0,13.)
    if not LO:
        for s in(-1,1):bx(b,'steel',1.1,12.,.14,x,.75,z+s*1.72,'fklrt')
    for ry in(PI/2,-PI/2):
        with b.at((x,0,z),ry=ry):
            pict(b,'bolt',0,11.1,-.5,1.05,'glowC');pict(b,'wrench',0,8.4,-.5,1.15,'glowA')
            if LO:bx(b,'glowW',2.2,.7,.05,0,5.7,-.5,'f');bx(b,'glowC',1.1,1.9,.05,0,1.8,-.5,'f')
            else:
                icar(b,'glowW',0,5.65,-.5,2.3);flat(b,'glowW',[(-.13,4.95),(.13,4.95),(.13,4.6),(-.13,4.6)],-.5);flat(b,'glowW',[(-.4,4.6),(.4,4.6),(0,4.2)],-.5);irob(b,'glowC',0,1.75,-.5,2.2)
                for y in(9.75,7.0):bx(b,'steel',2.7,.09,.06,0,y,-.48,'futlr')
# ---- traffic light: a mast at the corner, its arm over the robots' lane and the first lane for cars ----
def head3(b,x,y,z,lit,up=False):
    # three round lenses in a dark box with visors, seen from -z; one of them lit
    w,h=(1.3,3.5) if up else (3.5,1.3);cb(b,'dark',w,h,.55,x,y-h/2,z,.06)
    if not LO:bx(b,'steel',w+.5,h+.5,.06,x,y-h/2-.25,z+.18,'fklrtu')
    for i in range(3):
        u,v=(0,1.08*(1-i)) if up else (1.08*(1-i),0);m=('glowR','glowA','glowG')[i] if i==lit else 'grass'
        if LO:
            if i==lit:flat(b,m,[(x+u+.4*a,y+v+.4*c) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))],z-.31)
            continue
        flat(b,m,[(x+u+.42*math.cos(a*TAU/12),y+v+.42*math.sin(a*TAU/12)) for a in range(12)],z-.31)
        for a in range(7):# visor: the upper half of a short tube
            p,q=-.15+a*(PI+.3)/7,-.15+(a+1)*(PI+.3)/7;c=[(x+u+.5*math.cos(p),y+v+.5*math.sin(p)),(x+u+.5*math.cos(q),y+v+.5*math.sin(q))]
            for g in(1,-1):quad4(b,'dark',[(*c[0],z-.28),(*c[1],z-.28),(*c[1],z-.9),(*c[0],z-.9)],(g*math.cos((p+q)/2),g*math.sin((p+q)/2),0))
def b285(b):
    n=6 if LO else 10
    cb(b,'conc',1.7,.5,1.7,0,-.1,0,.1);b.cyl('steel',.62,.72,.9,0,.8,0,seg=n,G=1e4);b.cyl('gun',.3,.46,11.6,0,6.6,0,seg=n,G=1e4);col(0,0,1.1,1.1,-.2,12.6);col(0,0,1.7,1.7,-.2,.4);col(-.75,0,1.1,1.5,5.1,8.8)
    b.cyl('steel',.4,.4,1.5,0,11.7,0,seg=n,G=1e4)
    b.hull('gun',[(.1,11.35+u*.7,v*.26) for u in(0,1) for v in(-1,1)]+[(9.6,12.1+u*.3,v*.14) for u in(0,1) for v in(-1,1)]);col(4.9,0,9.4,.9,10.7,12.9)
    if not LO:b.beam('steel',(.25,9.9,0),(3.,11.6,0),.2,.2);b.cyl('dark',.34,.34,.24,0,12.55,0,seg=n,G=1e4)
    # for cars: green; for robots, over their lane: a walking machine
    head3(b,8.1,12.05,-.6,2)
    cb(b,'dark',1.7,2.1,.55,4.,10.85,-.55,.06)
    if LO:bx(b,'glowC',.7,1.5,.05,4.,11.1,-.86,'f')
    else:bx(b,'steel',2.1,2.5,.06,4.,10.65,-.38,'fklrtu');irob(b,'glowC',4.,11.05,-.87,1.7);bx(b,'dark',1.9,.08,.7,4.,12.98,-.9,'fklrtu')
    # on the mast, for the street that crosses: red
    with b.at(ry=PI/2):head3(b,0,6.9,-.75,0,True);bx(b,'steel',.4,.3,.4,0,8.,-.42,'fktu') if not LO else None
# ---- energy tanks and pump ----
def b284(b):
    bx(b,'conc',17.4,.5,9.6,0,-.1,0,'fklr');bg(b,'conc',17.4,.5,9.6,0,-.1,0,'t',2.4);col(0,0,17.4,9.6,-.5,.4)
    for j,z in enumerate((-2.3,2.3)):
        cap2(b,'panel',1.9,10.4,-2.9,2.9,z);col(-2.9,z,10.2,3.7,0,4.8)
        for x in(-6.1,.3):ez(b,'gun',[(z-1.75,.35),(z+1.75,.35),(z+1.5,2.4),(z+.9,1.3),(z-.9,1.3),(z-1.5,2.4)] if LO else [(z-1.75,.35),(z+1.75,.35),(z+1.62,2.0),(z-1.62,2.0)],x-.4,x+.4)
    bg(b,'glowC',5.2,.3,.1,-2.9,2.75,-4.24,'fklrtu',2.6)
    if not LO:
        bx(b,'dark',5.8,.8,.16,-2.9,2.5,-4.2,'fklrtu')
        for x in(-4.6,-2.9,-1.2):bx(b,'steel',.16,.8,.12,x,2.5,-4.33,'flrtu')
    # the tall tank, its ring of light, the pump between
    cap2(b,'panel',2.05,9.2,6.1,4.9,1.9,'y');col(6.1,1.9,3.9,3.9,0,9.3);b.cyl('gun',2.2,2.4,.9,6.1,.75,1.9,seg=8 if LO else 16,G=1e4)
    if not LO:b.lathe('glowC',[(2.06,-.09),(2.14,-.09),(2.14,.09),(2.06,.09)],6.1,6.1,1.9,seg=14,caps=False);bx(b,'dark',.7,5.4,.2,6.1,2.,-.2,'flrt')
    bg(b,'glowC',.26,4.6,.12,6.1,2.4,-.3,'flrtu',2.4)
    cb(b,'gun',3.6,2.1,2.7,6.2,.35,-2.7,.16);col(6.2,-3.2,3.6,3.7,0,3.);col(3.6,2.1,1.2,.8,0,7.9);col(3.5,-2.3,1.9,.9,0,3.3);col(6.2,-1.6,1.2,2.8,2.9,4.2)
    if not LO:
        for x in(5.4,7.):b.cyl('steel',.62,.62,1.5,x,1.55,-4.1,rx=PI/2,seg=12,G=1e4);b.cyl('dark',.4,.4,.2,x,1.55,-4.9,rx=PI/2,seg=8,G=1e4)
        cb(b,'brass',1.5,.6,1.5,6.2,2.45,-2.7,.1);bx(b,'glowA',1.2,.14,.06,6.2,2.2,-4.08,'f')
        b.tube('steel',[(2.35,2.9,-2.3),(3.6,2.9,-2.3),(4.0,2.5,-2.3),(4.0,1.4,-2.3),(4.5,1.2,-2.5)],.3,sides=8,caps=False);b.tube('steel',[(2.35,2.9,2.3),(3.3,2.9,2.3),(3.6,3.2,2.2),(3.6,7.2,2.0),(4.1,7.6,1.9)],.3,sides=8,caps=False)
        b.tube('brass',[(6.2,2.9,-2.6),(6.2,3.6,-2.4),(6.2,3.9,-1.6),(6.1,3.9,-.05)],.24,sides=8,caps=False)
        for x in(2.35,):
            for z in(-2.3,2.3):b.cyl('dark',.5,.5,.24,x+.1,2.9,z,rz=PI/2,seg=8,G=1e4)
    for x in(-8.1,8.1):cb(b,'paintY',.5,1.5,.5,x,.35,-4.3,.1)
# ---- containers ----
def cont(b,m,x,y,z,L=12.4,w=4.9,h=4.9,open_=False):
    with b.at((x,y,z)):
        if LO:
            bx(b,m,L-.24,h,w-.24,0,0,0,'fklrt')
            for s in(-1,1):
                for t in(-1,1):bx(b,m,.36,h-.1,.36,s*(L/2-.18),.02,t*(w/2-.18),('l' if s<0 else 'r')+('f' if t<0 else 'k'))
                for y1 in(.03,h-.4):bx(b,m,L-.8,.3,.12,0,y1,s*(w/2-.06),('f' if s<0 else 'k')+'t')
            return
        bg(b,m,L-.3,h-.5,w-.36,0,.25,0,'fk',9);bx(b,m,L-.3,.12,w-.3,0,h-.26,0,'t');bx(b,'dark',L-.36,.1,w-.4,0,.16,0,'u')
        for s in(-1,1):
            for t in(-1,1):bx(b,m,.36,h,.36,s*(L/2-.18),0,t*(w/2-.18),'fklrtu')
            bx(b,m,L-.72,.34,.3,0,0,s*(w/2-.17),'fktu');bx(b,m,L-.72,.3,.3,0,h-.3,s*(w/2-.17),'fktu')
            bx(b,m,.3,.34,w-.72,s*(L/2-.17),0,0,'lrtu');bx(b,m,.3,.3,w-.72,s*(L/2-.17),h-.3,0,'lrtu')
            if not LO:
                n=13
                for i in range(n):bx(b,m,.42,h-.64,.13,-L/2+.95+i*(L-1.9)/(n-1),.34,s*(w/2-.13),('f' if s<0 else 'k')+'lr')
        bx(b,m,.12,h-.6,w-.7,L/2-.22,.3,0,'r')
        # doors with their rods
        for t in(-1,1):
            bx(b,m,.14,h-.7,w/2-.44,-L/2+.18,.34,t*(w/4-.16),'lfkt')
            if not LO:
                for u in(.5,1.5):bx(b,'steel',.12,h-.8,.12,-L/2+.06,.4,t*u,'lfkt')
                bx(b,'steel',.14,.14,.9,-L/2+.02,2.1,t*1.05,'lfktu')
def b287(b):
    # two side by side, one on top, corner on corner, all doors at the same end
    cont(b,'panel',0,0,-2.6);cont(b,'gun',0,0,2.6);cont(b,'blue',0,4.94,-2.6);col(0,0,12.4,10.1,-.2,4.9);col(0,-2.6,12.4,4.9,4.8,9.84)
# ---- joined gears ----
def gear(b,m,r,n,w,x,y,z,hole=.42,a0=0.,hub='brass'):
    # upright gear, axle along z
    P=[]
    if LO:n=n*2//3
    for i in range(n):
        a=a0+TAU*i/n;s=TAU/n
        for f,q in((-.30,r*.86),(-.17,r),(.17,r),(.30,r*.86)):P.append((a+f*s,q))
    V=[[b.bm.verts.new(b.M@Vector((x+q*math.cos(a),y+q*math.sin(a),z+t*w/2))) for a,q in P] for t in(-1,1)];H=[[b.bm.verts.new(b.M@Vector((x+r*hole*math.cos(a),y+r*hole*math.sin(a),z+t*w/2))) for a,q in P] for t in(-1,1)];N=len(P);R3=b.M.to_3x3()
    def fc(vs,o,mm=m):
        f=b._f(vs,mm);f.normal_update()
        if f.normal.dot(R3@Vector(o))<0:f.normal_flip()
    if LO:
        for t in(0,1):fc(V[t],(0,0,-1 if t==0 else 1))
    for i in range(N):
        j=(i+1)%N;am=(P[i][0]+(P[j][0] if j else P[j][0]+TAU))/2;dx=P[i][1]*math.cos(P[i][0])-P[j][1]*math.cos(P[j][0]);dy=P[i][1]*math.sin(P[i][0])-P[j][1]*math.sin(P[j][0]);o=(-dy,dx,0)
        if o[0]*math.cos(am)+o[1]*math.sin(am)<0:o=(dy,-dx,0)
        fc([V[0][i],V[0][j],V[1][j],V[1][i]],o)
        for t in() if LO else(0,1):
            fc([V[t][i],V[t][j],H[t][j],H[t][i]],(0,0,-1 if t==0 else 1))
    # a dished plate with a hub fills the middle
    k=12
    for t in() if LO else(-1,1):
        b.lathe(m,[(r*(hole+.02),w*.2),(0 if LO else r*.2,w*.36)],x,y,z,rx=t*PI/2,seg=k,caps=False)
        if not LO:b.cyl(hub,r*.17,r*.2,w*.5,x,y,z+t*w*.42,rx=t*PI/2,seg=k,G=1e4)
    if not LO:
        for t in(-1,1):b.lathe('dark',[(r*hole,w*.18),(r*hole,w*.5)],x,y,z,rx=t*PI/2,seg=k,caps=False,inv=True)
def b288(b):
    n=8
    for r,y0,y1,m in((6.9,-.1,.45,'conc'),(5.9,.45,1.0,'gun'),(4.9,1.0,1.5,'dark')):b.cyl(m,r-.06,r,y1-y0,0,(y0+y1)/2,0,seg=n,G=1e4,a0=PI/8)
    col(0,0,12.6,12.6,-.5,.45);col(0,0,10.8,10.8,0,1.0);col(0,0,9.,9.,0,1.5)
    if not LO:b.lathe('glowA',[(5.0,-.05),(5.12,-.05),(5.12,.05),(5.0,.05)],0,1.12,0,seg=n,caps=False,a0=PI/8)
    else:bx(b,'glowA',3.6,.12,.1,0,1.1,-4.7,'f')
    # two blades carry the axles
    ex(b,'dark',[(-2.9,1.4),(1.4,1.4),(4.1,13.9),(2.4,12.9)],.95,1.75);ex(b,'gun',[(-3.3,1.4),(-1.,1.4),(-.6,8.),(-1.9,8.6)],-1.75,-.95);col(-.8,0,5.,3.6,1,8.6);col(-1.1,0,7.7,1.5,1.4,9.9);col(3.,0,5.2,1.6,7.6,12.9)
    gear(b,'steel',3.9,14,1.3,-1.1,5.95,0);gear(b,'brass',2.55,9,1.25,3.0,10.25,0,a0=.12,hub='steel')
    if not LO:gear(b,'gun',1.5,7,1.1,3.35,3.05,-.02,a0=.2);ex(b,'steel',[(2.4,1.4),(4.3,1.4),(3.9,3.4),(2.9,3.4)],.6,1.);col(3.2,0,2.4,2.,1,4.5);col(1.5,1.35,2.4,.9,1.4,8.)
    for x,z in((-3.4,-3.2),(3.4,-3.2),(-3.4,3.2),(3.4,3.2)):
        cb(b,'steel',1.1,.42,.8,x,1.5,z,.06);bg(b,'glowA',.8,.05,.5,x,1.92,z,'fklrt',9)
# ---- low walls and blocks: cover ----
def jw(b,m,x0,z0,x1,z1,h,t=.95):
    # barrier with a broad foot, cut edges, a line of light below its cap
    d=Vector((x1-x0,z1-z0));l=d.length;a=math.atan2(-(d.y),d.x)
    with b.at(((x0+x1)/2,0,(z0+z1)/2),ry=a):
        ez(b,m,[(-t*.85,-.1),(t*.85,-.1),(t*.85,.5),(t*.5,1.),(t*.5,h-.3),(-t*.5,h-.3),(-t*.5,1.),(-t*.85,.5)] if False else [(-t*.5,.9),(t*.5,.9),(t*.5,h-.3),(-t*.5,h-.3)],-l/2,l/2)
        ez(b,'gun',[(-t*.9,-.1),(t*.9,-.1),(t*.9,.45),(t*.52,.95),(-t*.52,.95),(-t*.9,.45)],-l/2-.12,l/2+.12);ez(b,'steel',[(-t*.62,h-.3),(t*.62,h-.3),(t*.62,h-.08),(t*.5,h),(-t*.5,h),(-t*.62,h-.08)],-l/2-.1,l/2+.1)
        if not LO:
            for s in(-1,1):
                bx(b,'glowW',l-.7,.09,.05,0,h-.5,s*(t*.5+.025),'fkut'[0 if s<0 else 1]+'tu');k=max(1,int(l/2.2))
                for i in range(k):bx(b,'dark',l/k-.5,h-2.1,.07,-l/2+(i+.5)*l/k,1.25,s*(t*.5+.035),('f' if s<0 else 'k')+'lrtu')
def b289(b):
    jw(b,'conc',-6.6,2.6,1.2,2.6,3.0);jw(b,'conc',-6.6,2.6-1.0,-6.6,-1.4,3.0) if False else jw(b,'conc',-6.4,1.4,-6.4,-2.6,2.3)
    jw(b,'conc',3.2,-2.4,6.8,-2.4,2.3);col(-2.7,2.6,8.1,1.3,-.2,3.);col(-6.4,-.6,1.3,4.3,-.2,2.3);col(5.,-2.4,3.9,1.3,-.2,2.3)
    for x,z,w,d,h,m in((-2.4,-1.9,4.2,1.9,1.6,'steel'),(5.2,1.9,2.6,2.6,2.5,'gun')):
        cb(b,m,w,h+.1,d,x,-.1,z,.16);col(x,z,w,d,-.2,h)
        if not LO:bx(b,'dark',w+.06,.3,d+.06,x,.1,z,'fklrt');bx(b,'glowA' if h>2 else 'glowW',w*.7,.1,.06,x,h-.5,z-d/2-.02,'ftu')
    if not LO:bx(b,'brass',2.7,.4,2.7,5.2,1.5,1.9,'fklrtu')
# ---- export: the shade of kit.py plus the light of the model's own lamps ----
WARM={'glowA':1.,'glowW':1.,'glowR':.7}
DIRS=[]
for i in range(28):
    u=(i+.5)/28;r=math.sqrt(u);a=i*2.39996;DIRS.append((r*math.cos(a),r*math.sin(a),math.sqrt(1-u)))
def shade(b,k):
    # per corner: open sky within 6 m, and the light of every lit face that is in sight. A corner that sits inside another part is looked at from further in.
    bm=b.bm;bm.normal_update();T=BVHTree.FromBMesh(bm);L=[];N=len(bm.verts);A=np.ones(N);W=np.zeros(N);C=np.zeros(N)
    for f in bm.faces:
        m=MATS[f.material_index]
        if m not in GLOW:continue
        a=f.calc_area()
        if a<.12:continue
        V=[v.co for v in f.verts];e=max(range(len(V)),key=lambda i:(V[i]-V[i-1]).length);p,q=V[e-1],V[e];n=max(1,round((p-q).length/2.2));c=f.calc_center_median();mid=(p+q)/2
        for i in range(n):L.append((c+(p-mid)*(1-(2*i+1)/n)*.66,f.normal.copy(),a/n,m))
    for i,v in enumerate(bm.verts):
        if not v.link_faces or MATS[v.link_faces[0].material_index] in GLOW:continue
        n=v.normal.copy() if len(v.link_faces)>1 else v.link_faces[0].normal.copy();c=sum((f.calc_center_median() for f in v.link_faces),Vector())/len(v.link_faces);t=n.orthogonal().normalized();u=n.cross(t)
        for ins in(.05,.16,.34,.6):
            p=v.co+(c-v.co)*ins+n*.03;o=0.
            for x,y,z in DIRS:
                d=t*x+u*y+n*z;h=T.ray_cast(p,d,6.);r=h[3] if h[0] is not None else 9.
                if d.y<-1e-3:r=min(r,-(p.y+.12)/d.y)
                if r<6.:o+=max(0.,1-r/6.)**.7
            o=1-o/len(DIRS)
            if o>.2:break
        A[i]=max(o,.16)
        for q,ln,a,m in L:
            d=q-p;r2=d.length_squared;r=math.sqrt(r2)
            if r>22 or r<.05:continue
            d/=r;x=n.dot(d);y=-ln.dot(d)
            if x<=.02 or y<=-.1:continue
            if T.ray_cast(p,d,r-.06)[0] is not None:continue
            E=k*a*x*(.12+.88*max(y,0))/(r2+.35)
            if m=='glowC':C[i]+=E
            else:W[i]+=E*WARM.get(m,1.)
    return A,W,C
def export2(b,k=2.2):
    _prep(b);ao,W,C=shade(b,k);co,arr=_arrays(b,ao);SC=float(math.ceil(np.abs(co).max()+1));STEP=max(1,2**int(math.log2((.02 if SC>25 else .01)/SC*32767)));# corners on a grid of 5-15 mm: packs smaller
    blob=bytearray();P=[]
    q4=lambda e:np.clip(np.round(np.sqrt(np.clip(e,0,1))*15),0,15).astype(np.uint8)
    for m,a in arr.items():
        vi=a['v'];buf=np.zeros((len(vi),8),dtype=np.uint8);buf[:,0:6]=(np.round(co[vi]/SC*32767/STEP)*STEP).astype(np.int16).view(np.uint8).reshape(-1,6);buf[:,6]=255 if m in GLOW else np.clip(np.round(ao[vi]*32)*8,0,255).astype(np.uint8);buf[:,7]=q4(W[vi])*16+q4(C[vi])
        o0=len(blob);blob+=buf.tobytes();o1=len(blob);blob+=a['i'].astype(np.uint32).tobytes();P.append(dict(m=m,nv=len(vi),ni=len(a['i']),st=8,vb=o0,ib=o1))
    json.dump(dict(name=b.name,s=SC,meta=b.meta,parts=[dict(n=b.name,p=[0,0,0],mats=P)]),open(os.path.join(OUT,b.name+'.json'),'w'));open(os.path.join(OUT,b.name+'.bin'),'wb').write(bytes(blob))
    print(b.name,'verts',sum(p['nv'] for p in P),'tris',sum(p['ni'] for p in P)//3,'light max',round(W.max(),2),round(C.max(),2),'mats',len(P))
from kit import _prep,_arrays
import b210_towers
NAMES=['b280','b281','b282','b283','b284','b285','b287','b288','b289']
if __name__=='__main__':
    for nm in NAMES:
        if nm not in globals() or sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            reset();BOX=[];LC=None;b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else {'box':BOX};export2(b)
