# Street structures of the city of transforming robots (V360): src/09d6j-robot-life.js sets them on pavements and yards of map 2.
#   python3 b280_life.py [names]   then   PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
#   b280 turning gate (a car drives in, a robot walks out)    b281 charging station    b282 repair stand    b283 parts racks
#   b284 energy tanks and pump    b285 signal mast with lanes for both forms    b286 shuttle stop    b287 containers    b288 joined gears    b289 cover walls
# Everything is made for a robot 6.4 m tall and a car of 5 x 2.5 m; all of it stands on the ground. Front = -z, y = 0 the pavement.
# meta.box = colliders [x, z, half x, half z, y0, y1]. Each corner carries the shade (byte 6) and the light of the model's own lamps (byte 7:
# 4 bits warm, 4 bits cool, square roots), worked out here with shadows from every glowing face, so no light is needed in the game.
import sys
from b210_towers import *
from mathutils.bvhtree import BVHTree
LO=False;BOX=[]
def col(x,z,w,d,y0,y1):BOX.append([round(v,3) for v in(x,z,w/2,d/2,y0,y1)])
def gq(b,m,P,out,cell=2.5):
    # a four-sided face cut into cells, so that light falls off across it
    A,B,C,E=[Vector(p) for p in P];nu=max(1,round(max((B-A).length,(C-E).length)/cell));nv=max(1,round(max((E-A).length,(C-B).length)/cell))
    if LO:nu=nv=1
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
# ---- letters: strokes laid by hand, one flat bar each ----
JA={'ㄱ':[(0,1,1,1),(1,1,1,0)],'ㄴ':[(0,1,0,0),(0,0,1,0)],'ㄹ':[(0,1,1,1),(1,1,1,.5),(1,.5,0,.5),(0,.5,0,0),(0,0,1,0)],'ㅁ':[(0,0,1,0),(1,0,1,1),(1,1,0,1),(0,1,0,0)],'ㅂ':[(0,1,0,0),(1,1,1,0),(0,.5,1,.5),(0,0,1,0)],
    'ㅅ':[(.5,1,0,0),(.5,.75,1,0)],'ㅈ':[(0,1,1,1),(.5,1,0,0),(.5,.7,1,0)],'ㅊ':[(.3,1.25,.7,1.25),(0,.9,1,.9),(.5,.9,0,0),(.5,.6,1,0)],'ㅇ':[(.25,0,.75,0),(.75,0,1,.3),(1,.3,1,.7),(1,.7,.75,1),(.75,1,.25,1),(.25,1,0,.7),(0,.7,0,.3),(0,.3,.25,0)],
    'ㅍ':[(0,1,1,1),(.28,1,.28,0),(.72,1,.72,0),(0,0,1,0)]}
VO={'ㅏ':[(0,1,0,0),(0,.5,1,.5)],'ㅑ':[(0,1,0,0),(0,.68,1,.68),(0,.34,1,.34)],'ㅓ':[(1,1,1,0),(0,.5,1,.5)],'ㅕ':[(1,1,1,0),(0,.68,1,.68),(0,.34,1,.34)],'ㅣ':[(.6,1,.6,0)],'ㅗ':[(0,0,1,0),(.5,1,.5,0)],'ㅜ':[(0,1,1,1),(.5,1,.5,0)],'ㅠ':[(0,1,1,1),(.32,1,.32,0),(.68,1,.68,0)]}
WORD={'차량':['ㅊㅏ','ㄹㅑㅇ'],'로봇':['ㄹㅗ','ㅂㅗㅅ'],'충전':['ㅊㅜㅇ','ㅈㅓㄴ'],'정비':['ㅈㅓㅇ','ㅂㅣ'],'부품':['ㅂㅜ','ㅍㅜㅁ'],'변신':['ㅂㅕㄴ','ㅅㅣㄴ']}
def bar(b,m,x0,y0,x1,y1,z,t):
    d=Vector((x1-x0,y1-y0));l=d.length;d/=l;n=Vector((-d.y,d.x))*t/2;e=d*t/2;flat(b,m,[(x0-e.x+n.x,y0-e.y+n.y),(x0-e.x-n.x,y0-e.y-n.y),(x1+e.x-n.x,y1+e.y-n.y),(x1+e.x+n.x,y1+e.y+n.y)],z)
def text(b,m,w,x,y,z,h):
    # read from -z: left is +x there, so the strokes run mirrored; every stroke a hair in front of the last, no two in one plane
    k=0;t=h*.115
    for i,s in enumerate(WORD[w]):
        X=x+(len(WORD[w])/2-.5-i)*h*1.12;f=len(s)>2;hz=s[1] in'ㅗㅜㅠ';q=.4 if f else 0
        if hz:B=[(JA[s[0]],-.38,.38,.62 if f else .56,.98),(VO[s[1]],-.46,.46,.36 if f else .06,.52 if f else .4)]
        else:B=[(JA[s[0]],-.44,.06,.5 if f else .12,.92),(VO[s[1]],.2,.44,.42 if f else .02,1.)]
        if f:B.append((JA[s[2]],-.34,.36,.02,.28))
        for S,u0,u1,v0,v1 in B:
            for a,c,e,g in S:
                bar(b,m,X-(u0+(u1-u0)*a)*h,y+(v0+(v1-v0)*c)*h,X-(u0+(u1-u0)*e)*h,y+(v0+(v1-v0)*g)*h,z-k*.004,t);k+=1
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
# ---- the turning gate ----
def b280(b):
    n=16 if LO else 32
    disc(b,'steel',6.9,7.15,.3,.1,n);disc(b,'steel',7.15,7.15001,.1,-.2,n)
    if LO:disc(b,'gun',0,6.3,.3,.3,n);disc(b,'glowC',6.3,6.55,.3,.3,n);disc(b,'gun',6.55,6.9,.3,.3,n)
    else:
        disc(b,'gun',6.55,6.9,.3,.3,n);disc(b,'glowC',6.3,6.55,.27,.27,n);disc(b,'gun',4.7,6.3,.3,.3,n);disc(b,'dark',4.55,4.7,.22,.22,n);disc(b,'steel',3.,4.55,.3,.3,n);disc(b,'dark',2.85,3.,.22,.22,n);disc(b,'gun',.9,2.85,.3,.3,n);disc(b,'dark',0,.9,.24,.24,8 if LO else n)
        for r in(6.3,6.55,4.55,4.7,2.85,3.,.9):
            lo=.27 if r>6 else .22 if r>1 else .24
            for i in range(n):
                a,c=TAU*i/n,TAU*(i+1)/n;s=1 if r in(6.3,4.55,2.85) else -1;quad4(b,'dark',[(r*math.cos(a),lo,r*math.sin(a)),(r*math.cos(c),lo,r*math.sin(c)),(r*math.cos(c),.3,r*math.sin(c)),(r*math.cos(a),.3,r*math.sin(a))],(s*math.cos(a),0,s*math.sin(a)))
        # two arrows that chase each other round the plate
        for h in(0,PI):
            for i in range(5):
                a,c=h+.35+i*.4,h+.35+(i+1)*.4;floorp(b,'paintW',[(3.5*math.cos(a),3.5*math.sin(a)),(4.05*math.cos(a),4.05*math.sin(a)),(4.05*math.cos(c),4.05*math.sin(c)),(3.5*math.cos(c),3.5*math.sin(c))],.335)
            a=h+2.35;floorp(b,'paintW',[(3.05*math.cos(a),3.05*math.sin(a)),(4.5*math.cos(a),4.5*math.sin(a)),(3.78*math.cos(a+.38),3.78*math.sin(a+.38))],.335)
    col(0,0,13.2,5.4,-.5,.3);col(0,0,9.4,10.4,-.5,.3)
    for s in(-1,1):
        # pylon: foot, black core, two plates with a slit of light between them, cut at a slant above
        cb(b,'steel',3.2,1.1,6.4,s*8.5,-.2,0,.2)
        ez(b,'dark',[(-2.0,.8),(2.0,.8),(1.5,13.1),(-1.5,13.1)],s*7.6,s*9.0)
        for t in(-1,1):
            ez(b,'gun',[(t*.42,.9),(t*2.7,.9),(t*1.9,14.4),(t*.42,13.5)],s*7.2,s*9.25)
            if not LO:
                ez(b,'brass',[(t*1.0,.9),(t*2.3,.9),(t*2.12,3.4),(t*1.0,2.7)],s*9.25,s*9.45)
                ez(b,'steel',[(t*2.5,4.2),(t*2.72,4.2),(t*2.37,9.6),(t*2.15,9.6)],s*7.5,s*8.9)
                for y in(3.9,7.4,10.9):
                    w=2.7-.0593*(y-.9);bx(b,'dark',2.13,.09,w-.36,s*8.225,y,t*(w+.42)/2,'lr'+('f' if t<0 else 'k'))
        bg(b,'glowA' if s<0 else 'glowC',.12,11.2,.5,s*7.5,1.2,0,'l' if s>0 else 'r',3.)
        bg(b,'glowA' if s<0 else 'glowC',.12,10.6,.4,s*9.1,1.6,0,'r' if s>0 else 'l',9.)
        col(s*8.35,0,2.5,5.2,-.5,12)
        for y in(1.0,) if LO else(1.0,5.4,9.8):bx(b,'steel',1.9,.34,.84,s*8.25,y,0,'lrtu')
    # the girder and its boards
    bg(b,'gun',14.6,1.15,2.2,0,11.0,0,'fktu',3.);bx(b,'steel',14.6,.3,2.7,0,12.15,0,'fktu')
    if not LO:
        for t in(-1,1):bx(b,'dark',14.6,.22,.14,0,11.46,t*1.17,'fktu')
    for t in(-.7,.7):bg(b,'glowW',11.6,.07,.4,0,10.93,t,'fklru',2.4)
    col(0,0,14.6,2.7,10.9,14)
    for t in(0,PI):
        with b.at(ry=t):
            cb(b,'dark',9.6,2.9,.36,0,12.2,-1.6,.05)
            if LO:flat(b,'glowW',[(-3.6,13.1),(3.6,13.1),(3.6,13.9),(-3.6,13.9)],-1.84)
            else:
                icar(b,'glowA',3.25,12.85,-1.84,2.4);arrow(b,'glowW',1.2,13.6,-1.84,1.1,.8);irob(b,'glowC',-.45,12.5,-1.84,2.3)
                text(b,'glowW','변신',-3.05,13.0,-1.84,1.15);bx(b,'steel',9.9,.16,.5,0,15.1,-1.6,'fkut');bx(b,'steel',9.9,.16,.5,0,12.16,-1.62,'fu')
# ---- charging station: three places to stand, one bay for a car ----
def b281(b):
    W=25.6;bx(b,'steel',W+.24,.24,11.24,0,-.1,-.1,'fklr');bg(b,'conc',W,.26,11,0,0,-.1,'t',2.2)
    bx(b,'steel',W+.24,.0001,11.24,0,.14,-.1,'')
    quad4(b,'steel',[(-W/2-.12,.14,-5.72),(W/2+.12,.14,-5.72),(W/2,.26,-5.6),(-W/2,.26,-5.6)],(0,1,-1))
    for s in(-1,1):quad4(b,'steel',[(s*(W/2+.12),.14,-5.72),(s*(W/2+.12),.14,5.52),(s*W/2,.26,5.4),(s*W/2,.26,-5.6)],(s,1,0))
    col(0,-.1,W,11,-.5,.26)
    X0=-10.3;P=5.2
    # back wall with the head piece above it
    bg(b,'gun',P*3+.6,8.7,1.2,X0+P*1.5,.2,4.2,'fkl',2.6);col(X0+P*1.5,4.2,P*3+.6,1.2,0,9.6)
    ez(b,'gun',[(1.7,8.9),(4.9,8.7),(4.9,9.8),(1.3,9.8)],X0-.3,X0+P*3+.3)
    for i in range(4):
        x=X0+i*P;ez(b,'dark' if i%3 else 'gun',[(3.6,.2),(1.2,.2),(.9,1.4),(1.5,8.95),(3.6,8.95)],x-.24,x+.24);col(x,2.4,.48,3.,0,9.6)
        if not LO:ez(b,'steel',[(1.04,.24),(.82,1.4),(1.4,8.9),(1.62,8.9),(1.06,1.4),(1.28,.24)][:3]+[(1.5,8.9),(1.02,1.4),(1.2,.24)],x-.09,x+.09)
    for i in range(3):
        x=X0+(i+.5)*P;g='glowC' if i!=1 else 'glowA'
        # spine with contact plates at hip, back and shoulder; bars of light beside it
        bx(b,'dark',1.5,7.4,.5,x,.26,3.35,'flrt');col(x,3.2,3.1,.96,0,8.)
        if not LO:
            for y,w in((2.7,1.9),(4.3,2.5),(5.5,3.1)):cb(b,'steel',w,.62,.36,x,y,2.98,.08);bx(b,'brass',w*.36,.3,.12,x,y+.16,2.74,'flrtu')
            for y in(3.6,6.5):bx(b,'steel',.5,.4,.3,x,y,2.96,'flrtu')
            # where the feet go
            for s in(-1,1):
                cb(b,'steel',1.25,.16,2.5,x+s*.95,.24,1.5,.06);floorp(b,'paintY',[(x+s*.5,.55),(x+s*1.4,.55),(x+s*1.4,2.4),(x+s*.5,2.4)],.445)
        for s in(-1,1):bg(b,g,.24,6.4,.1,x+s*1.55,1.3,3.56,'flr',2.4)
        bx(b,g,3.4,.22,.1,x,9.24,1.42,'f')
        if not LO:
            for s in(-1,1):bx(b,'steel',.7,7.6,.24,x+s*2.05,.6,3.5,'flr')
    # tray with cables from the battery cabinet along the wall, and down behind each place
    if not LO:
        for y,z in((9.8,2.6),(9.8,3.9)):bx(b,'steel',P*3+2.6,.34,.08,X0+P*1.5-1.2,y,z,'fkt')
        bx(b,'dark',P*3+2.6,.08,1.2,X0+P*1.5-1.2,9.8,3.25,'t')
        for j,z in enumerate((2.86,3.16,3.5)):b.tube('grass' if j%2 else 'brass',[(X0+P*3-.2-j*.5,10.08,z),(X0-1.2,10.08,z),(X0-1.75,9.7,z),(X0-1.75,8.2,z)],.13,sides=5,caps=False)
    # battery cabinet
    cb(b,'dark',2.2,8.3,3.4,X0-1.45,.2,3.0,.2);col(X0-1.45,3.,2.2,3.4,0,8.6)
    if not LO:
        for y in range(6):bx(b,'steel',1.7,.9,.16,X0-1.45,.9+y*1.2,1.24,'flrtu');bx(b,'glowC' if y<4 else 'glowA',.9,.12,.08,X0-1.25,1.56+y*1.2,1.13,'f')
    # car bay: guide rails, wheel stop, post with a plug arm, low wall behind
    cx=X0+P*3+.25+3.3
    bg(b,'gun',6.2,4.4,.9,cx+.1,.2,4.35,'fklrt',2.4);col(cx+.1,4.35,6.2,.9,0,4.6);bx(b,'steel',6.5,.3,1.2,cx+.1,4.6,4.35,'fklrtu');bg(b,'glowA',5.,.2,.08,cx+.1,4.2,3.86,'f',2.5)
    if not LO:
        for s in(-1,1):bx(b,'steel',.22,.2,6.6,cx+s*1.75,.26,-1.,'fklrt');bx(b,'paintY',.34,.1,6.6,cx+s*2.75,.26,-1.,'fklrt')
        icar(b,'glowW',cx+.1,1.5,3.86,4.)
    cb(b,'brass',3.9,.42,.5,cx,.22,2.7,.1)
    if not LO:
        cb(b,'gun',1.,3.2,1.2,cx+2.55,.2,2.9,.12);bx(b,'dark',.8,1.5,.1,cx+2.55,1.5,2.26,'flrtu');bx(b,'glowC',.56,.7,.06,cx+2.55,2.1,2.2,'f')
        b.beam('steel',(cx+2.2,2.9,2.6),(cx+1.0,1.5,1.4),.3,.3);b.beam('brass',(cx+1.06,1.52,1.46),(cx+.72,1.2,1.05),.44,.44);b.tube('grass',[(cx+2.55,.9,2.3),(cx+2.0,.45,1.5),(cx+1.3,.7,1.0),(cx+1.0,1.36,1.3)],.1,sides=5)
        col(cx+2.45,2.8,1.2,1.4,0,3.4)
    # two masts, their arms, a thin roof with lines of light below it
    for x in(-6.6,7.):
        cb(b,'gun',1.5,11.6,1.2,x,-.1,5.42,.1);ez(b,'gun',[(5.8,10.2),(4.9,9.95),(-5.1,11.3),(-5.1,11.55),(5.8,11.55)],x-.32,x+.32);col(x,5.42,1.5,1.2,0,11.4)
        if not LO:ez(b,'steel',[(6.02,1.),(6.14,1.),(6.14,10.8),(6.02,10.8)],x-.4,x+.4);bx(b,'steel',2.1,.6,1.0,x,-.1,5.5,'fklrt')
    gq(b,'dark',[(-W/2-.4,11.5,-6.1),(W/2+.4,11.5,-6.1),(W/2+.4,11.5,6.1),(-W/2-.4,11.5,6.1)],(0,-1,0),3.)
    ez(b,'gun',[(-6.1,11.52),(6.1,11.52),(6.1,12.0),(-5.7,12.35),(-6.4,12.2),(-6.4,11.7)],-W/2-.4,W/2+.4);col(0,-.1,W+.8,12.4,11.4,12.3)
    for z in(-4.6,-1.2,2.4):bg(b,'glowW',W-3.4,.08,.36,0,11.4,z,'fklru',3.)
    bg(b,'glowC',W-1.,.12,.07,0,11.9,-6.44,'f',9.)
    cb(b,'dark',5.6,2.1,.34,-8.6,12.25,-5.75,.05)
    if LO:flat(b,'glowC',[(-10.4,12.9),(-6.8,12.9),(-6.8,13.7),(-10.4,13.7)],-5.98)
    else:text(b,'glowC','충전',-9.3,12.62,-5.98,1.42);flat(b,'glowA',[(-6.5,13.95),(-7.35,13.2),(-6.95,13.2)],-5.98);flat(b,'glowA',[(-6.95,13.32),(-6.55,13.32),(-7.4,12.6)],-6.01)
# ---- open repair stand ----
def rarm(b,x,z,a,p1,p2,tip,m='brass'):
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
def b282(b):
    W,Dp=17.,12.5;bx(b,'steel',W,.36,Dp,0,-.1,0,'fklr');bg(b,'gun',W,.36,Dp,0,-.1,0,'t',2.3);col(0,0,W,Dp,-.5,.26)
    if not LO:
        # striped border, a grated pit under the stand
        k=14
        for i in range(k):
            x=-W/2+.4+i*(W-.8)/k;w=(W-.8)/k
            for z in(-Dp/2+.25,Dp/2-.85):floorp(b,'paintY',[(x,z),(x+w*.5,z),(x+w*.9,z+.6),(x+w*.4,z+.6)],.3)
        bx(b,'dark',5.,.1,4.4,0,.26,.6,'fklrt')
        for i in range(7):bx(b,'steel',.16,.12,4.4,-2.25+i*.75,.3,.6,'fklrt')
    # the portal: legs narrow towards the top, a box girder with a lit underside
    for s in(-1,1):
        ez(b,'gun',[(-2.1,.2),(2.6,.2),(2.6,1.),(1.5,10.6),(.1,10.6),(-2.1,1.)],s*7.2,s*8.1);col(s*7.65,.3,.9,4.6,0,10.6)
        if not LO:
            ez(b,'dark',[(-1.1,1.7),(1.7,1.7),(1.2,6.),(.1,6.)],s*7.1,s*8.2);ez(b,'brass',[(-2.3,.2),(2.8,.2),(2.8,1.1),(-2.3,1.1)],s*7.05,s*8.25);bx(b,'steel',1.3,.5,2.6,s*7.65,9.9,.8,'fklrtu')
            ez(b,'glowA',[(.55,6.6),(.8,6.6),(.8,9.3),(.55,9.3)],s*7.14,s*7.3)
    bg(b,'gun',16.2,1.3,1.7,0,10.4,.8,'fktu',3.);bx(b,'brass',16.6,.34,2.,0,11.7,.8,'fklrtu');col(0,.8,16.6,2.,10.4,12.05)
    for z in(.35,1.25):bg(b,'glowW',11.,.08,.34,0,10.31,z,'fklru',2.2)
    bx(b,'dark',5.4,2.,.34,0,12.05,.2,'fklrt')
    if LO:flat(b,'glowA',[(-1.6,12.6),(1.6,12.6),(1.6,13.5),(-1.6,13.5)],-.05)
    else:text(b,'glowA','정비',0,12.35,-.05,1.35)
    # the cradle: a spine on a foot, clamps at hip, back and shoulders
    cb(b,'gun',3.6,.9,2.2,0,.2,3.6,.2);ez(b,'steel',[(3.1,.9),(4.3,.9),(3.9,8.2),(3.2,8.2)],-.55,.55);col(0,3.6,3.6,2.2,0,1.1);col(0,3.1,4.6,2.,1,6.3);col(0,3.5,1.9,1.5,6,8.7)
    for y,w in((3.0,1.5),(5.5,2.3)):
        cb(b,'gun',w*2,.7,.7,0,y,2.95,.1)
        if not LO:
            for s in(-1,1):ez(b,'brass',[(3.2,y+.06),(2.3,y+.1),(2.1,y+.34),(2.3,y+.6),(3.2,y+.64)],s*w,s*(w+.34))
    bx(b,'steel',1.9,1.1,.5,0,7.6,3.0,'fklrtu');bg(b,'glowC',.3,1.6,.1,0,3.85,2.95,'flrtu',9)
    if not LO:
        for s in(-1,1):cb(b,'steel',1.2,.3,2.4,s*1.,.26,1.7,.08);b.tube('grass',[(s*.4,1.1,4.1),(s*.75,3.,4.4),(s*.6,5.,4.25),(s*.3,6.6,4.0)],.12,sides=5,caps=False)
    # two arms at work, their bases on the floor
    rarm(b,-5.5,-.6,-.34,(.5,5.5),(2.5,5.7),(3.1,4.7));rarm(b,5.5,-1.0,PI+.42,(.4,4.6),(2.4,4.3),(3.,3.5));col(-5.5,-.6,2.1,2.1,0,2.8);col(5.5,-1.0,2.1,2.1,0,2.8);col(-4.2,-.2,2.8,1.4,2.8,6.3);col(4.3,-.5,2.6,1.6,2.8,5.2)
    # cabinet with drawers and a cart with parts
    cb(b,'brass',3.2,3.,1.6,-5.4,.2,4.6,.12);col(-5.4,4.6,3.2,1.6,0,3.2)
    if not LO:
        for j in range(4):bx(b,'gun',2.8,.52,.1,-5.4,.5+j*.66,3.77,'flrtu');bx(b,'steel',1.6,.08,.12,-5.4,.86+j*.66,3.7,'flrtu')
    if not LO:cb(b,'gun',3.6,.3,1.9,5.2,.86,4.4,.06)
    else:bx(b,'gun',3.6,1.6,1.9,5.2,.3,4.4,'fklrt')
    col(5.2,4.4,3.7,2.,0,2.6)
    for s in() if LO else(-1,1):
        bx(b,'steel',.2,1.7,1.7,5.2+s*1.7,1.1,4.4,'fklrt')
        for t in() if LO else(-1,1):b.cyl('grass',.3,.3,.24,5.2+s*1.3,.56,4.4+t*.75,rz=PI/2,seg=8,G=1e4)
    if not LO:wheel(b,4.7,1.98,4.4,.82,.7,'z');bx(b,'steel',1.1,.8,1.2,6.1,1.16,4.4,'fklrt');cb(b,'blue',.8,.7,1.3,6.1,1.96,4.4,.1)
# ---- parts racks: wheels, forearms, engine blocks behind a counter ----
def fwheel(b,x,y,z,r,n=12):
    # a wheel that shows its face to -z; its back stands against the rack
    w=.7;Q=dict(rx=-PI/2)
    if LO:
        if x<0 or x>1:b.box('grass',r*1.7,r*1.7,w,x,y,z,bev=0)
        return
    b.lathe('grass',[(r,-w/2),(r,w*.3),(r*.92,w/2),(r*.66,w/2)],x,y,z,seg=n,caps=False,**Q);b.lathe('steel',[(r*.66,w/2),(r*.6,w*.42),(r*.5,w*.12),(r*.2,w*.3),(0,w*.3)],x,y,z,seg=n,caps=False,**Q)
def b283(b):
    bx(b,'steel',16.4,.3,6.6,0,-.1,0,'fklr');bg(b,'conc',16.4,.3,6.6,0,-.1,0,'t',2.2);col(0,0,16.4,6.6,-.5,.2)
    X=[-7.9,-2.3,3.3]
    for i,x in enumerate(X):
        ez(b,'gun',[(-.4 if i<2 else -2.6,8.4),(-2.6 if i==2 else -.4,.15) if i==2 else (.6,.15),(3.1,.15),(3.1,9.2),(-.4 if i<2 else -2.6,9.2)],x-.18,x+.18)
        col(x,.25 if i==2 else 1.8,.36,5.7 if i==2 else 2.8,0,9.2)
    bg(b,'dark',11.2,8.6,.2,-2.3,.2,3.0,'f',2.6);bx(b,'gun',11.56,9.,.3,-2.3,.2,3.15,'k');col(-2.3,1.7,11.2,2.9,0,9.2)
    for y in(.55,3.25,5.95):
        bg(b,'steel',11.2,.22,2.5,-2.3,y,1.7,'fut',2.8);bx(b,'brass',11.2,.12,.12,-2.3,y+.05,.39,'ftu')
    # below: engine blocks; middle: forearms and flat stacks of tyres; above: wheels
    for i,x in enumerate((-6.4,-3.9,-.9,1.6)):
        cb(b,('gun','steel','gun','blue')[i],1.7,1.2,1.7,x,.77,1.75,.14)
        if not LO:
            for s in(-1,1):
                with b.at((x+s*.42,1.9,1.75),rz=-s*.42):bx(b,'steel',.62,.72,1.5,0,0,0,'flrt');bx(b,'brass' if i%2 else 'dark',.4,.18,1.3,0,.72,0,'flrt')
            b.cyl('dark',.42,.42,.16,x,1.3,.84,rx=PI/2,seg=10,G=1e4)
    for i in range(4):
        x=-7.0+i*1.25;c=('panel','panel','blue','panel')[i]
        ez(b,c,[(.75,3.47),(2.6,3.47),(2.6,4.35),(1.5,4.6),(.75,4.35)],x-.42,x+.42)
        if not LO:cb(b,'dark',.6,.62,.5,x,3.55,.62,.08);bx(b,'steel',.2,.5,1.4,x,4.4,1.9,'flrt')
    for i in range(3):
        x=-1.1+i*1.75
        for j in range(1 if LO else 3):b.cyl('grass',.8,.8,2.1 if LO else .62,x,4.5 if LO else 3.79+j*.69,1.7,seg=5 if LO else 12,G=1e4)
    for i in range(6):fwheel(b,-6.9+i*1.84,7.05,1.35 if not i%2 else 1.3,.88)
    # a visor with light over the goods
    ez(b,'gun',[(3.3,9.2),(-3.1,9.2),(-3.3,9.35),(-3.1,9.65),(3.3,9.85)],-8.3,8.2);col(-.05,0,16.5,6.6,9.2,9.8)
    for z in(-2.2,-.2):bg(b,'glowW',10.6,.08,.3,-2.3,9.12,z,'fklru',2.2)
    bg(b,'glowA',16.,.1,.07,-.05,9.38,-3.33,'f',9)
    # the counter's tower: a block to lean on, screens, the sign
    cb(b,'gun',4.5,8.9,3.4,5.8,.2,1.45,.1);col(5.8,1.45,4.5,3.4,0,9.2);cb(b,'steel',4.6,2.9,1.7,5.8,.2,-1.2,.12);col(5.8,-1.2,4.7,1.95,0,3.32)
    if not LO:
        bx(b,'brass',4.75,.22,1.95,5.8,3.1,-1.2,'fklrtu');bx(b,'dark',3.9,1.9,.1,5.8,.7,-2.1,'flrtu');bx(b,'dark',3.6,2.,.14,5.8,3.9,-.32,'flrtu');bx(b,'glowC',1.5,1.4,.06,6.7,4.2,-.42,'f');bx(b,'glowA',1.2,.16,.06,5.0,5.2,-.42,'f');bx(b,'glowA',1.2,.16,.06,5.0,4.8,-.42,'f')
    bx(b,'dark',4.1,1.9,.12,5.8,6.6,-.31,'flrtu')
    if LO:flat(b,'glowA',[(4.4,7.),(7.2,7.),(7.2,8.),(4.4,8.)],-.41)
    else:text(b,'glowA','부품',5.8,6.86,-.42,1.4)
# ---- energy tanks and pump ----
def cap2(b,m,r,L,x,y,z,ax='x'):
    k=dict(rz=PI/2) if ax=='x' else {};n=10 if LO else 16
    b.lathe(m,[(0,-L/2),(r*.62,-L/2+r*.14),(r,-L/2+r*.5),(r,L/2-r*.5),(r*.62,L/2-r*.14),(0,L/2)] if LO else [(0,-L/2),(r*.5,-L/2+r*.08),(r*.86,-L/2+r*.3),(r,-L/2+r*.62),(r,0),(r,L/2-r*.62),(r*.86,L/2-r*.3),(r*.5,L/2-r*.08),(0,L/2)],x,y,z,seg=n,caps=False,**k)
    if not LO:
        for t in(-.27,.27):b.lathe('steel',[(r+.002,-.22),(r+.12,-.22),(r+.12,.22),(r+.002,.22)],x+(t*L if ax=='x' else 0),y+(0 if ax=='x' else t*L),z,seg=n,caps=False,**k)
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
    if not LO:b.lathe('glowC',[(2.06,-.09),(2.14,-.09),(2.14,.09),(2.06,.09)],6.1,6.1,1.9,seg=16,caps=False);bx(b,'dark',.7,5.4,.2,6.1,2.,-.2,'flrt')
    bg(b,'glowC',.26,4.6,.12,6.1,2.4,-.3,'flrtu',2.4)
    cb(b,'gun',3.6,2.1,2.7,6.2,.35,-2.7,.16);col(6.2,-3.2,3.6,3.7,0,3.);col(3.6,2.1,1.2,.8,0,7.9);col(3.5,-2.3,1.9,.9,0,3.3)
    if not LO:
        for x in(5.4,7.):b.cyl('steel',.62,.62,1.5,x,1.55,-4.1,rx=PI/2,seg=12,G=1e4);b.cyl('dark',.4,.4,.2,x,1.55,-4.9,rx=PI/2,seg=8,G=1e4)
        cb(b,'brass',1.5,.6,1.5,6.2,2.45,-2.7,.1);bx(b,'glowA',1.2,.14,.06,6.2,2.2,-4.08,'f')
        b.tube('steel',[(2.35,2.9,-2.3),(3.6,2.9,-2.3),(4.0,2.5,-2.3),(4.0,1.4,-2.3),(4.5,1.2,-2.5)],.3,sides=8,caps=False);b.tube('steel',[(2.35,2.9,2.3),(3.3,2.9,2.3),(3.6,3.2,2.2),(3.6,7.2,2.0),(4.1,7.6,1.9)],.3,sides=8,caps=False)
        b.tube('brass',[(6.2,2.9,-2.6),(6.2,3.6,-2.4),(6.2,3.9,-1.6),(6.1,3.9,-.05)],.24,sides=8,caps=False)
        for x in(2.35,):
            for z in(-2.3,2.3):b.cyl('dark',.5,.5,.24,x+.1,2.9,z,rz=PI/2,seg=8,G=1e4)
    for x in(-8.1,8.1):cb(b,'paintY',.5,1.5,.5,x,.35,-4.3,.1)
# ---- signal mast with the lanes for both forms: the arm reaches over the walking strip to the kerb ----
def b285(b):
    cb(b,'steel',1.6,1.2,1.6,0,-.1,0,.14);col(0,0,1.6,1.6,-.2,13.2)
    b.hull('gun',[(x*.5,1.,z*.5) for x in(-1,1) for z in(-1,1)]+[(x*.36,13.,z*.4) for x in(-1,1) for z in(-1,1)])
    # the arm grows out of the mast's head, thicker there
    ez(b,'gun',[(.4,11.),(.4,12.2),(-6.6,11.9),(-6.6,11.45)],-.26,.26)
    col(0,-3.6,1.6,5.6,10.2,13.2)
    for s,ry in((-1,PI/2),(1,-PI/2)):
        # board on both sides of the arm, facing along the street
        with b.at(ry=ry):
            X=3.9*-s;bx(b,'dark',5.0,2.9,.22,X,10.35,-.37,'flrtu');bx(b,'steel',5.3,.14,.4,X,13.25,-.3,'fklrtu');bx(b,'steel',5.3,.14,.4,X,10.21,-.3,'fklrtu')
            if LO:flat(b,'glowC',[(X-2.,11.),(X-.4,11.),(X-.4,12.4),(X-2.,12.4)],-.5);flat(b,'glowA',[(X+.4,11.),(X+2.,11.),(X+2.,12.4),(X+.4,12.4)],-.5)
            else:
                icar(b,'glowA',X+1.25,12.1,-.5,1.9);text(b,'glowA','차량',X+1.25,10.62,-.5,.92);irob(b,'glowC',X-1.55,11.72,-.5,1.4);text(b,'glowC','로봇',X-1.25,10.62,-.5,.92)
                flat(b,'glowC',[(X-.62,12.7),(X-.92,12.3),(X-.32,12.3)],-.5);flat(b,'glowC',[(X-.72,11.8),(X-.52,11.8),(X-.52,12.32),(X-.72,12.32)],-.5);bx(b,'steel',.1,2.5,.06,X,10.55,-.5,'flr')
    # lights on the mast, one column above the other, only on the two sides that look along the street
    for ry in(PI/2,-PI/2):
        with b.at(ry=ry):
            bx(b,'dark',.96,4.3,.5,0,4.7,-.66,'flrtu');bx(b,'glowC',.34,1.9,.08,0,6.8,-.95,'flrtu')
            if not LO:bx(b,'glowA',.34,.9,.08,0,5.1,-.95,'flrtu');bx(b,'steel',1.1,.1,.62,0,9.,-.72,'fklrtu');bx(b,'steel',1.1,.1,.62,0,6.36,-.72,'fklrtu')
    if not LO:
        for y in(2.2,4.2,10.1):bx(b,'steel',1.,.12,1.,0,y,0,'fklrtu')
# ---- shuttle stop ----
def b286(b):
    W=21.;bx(b,'steel',W,.36,6.8,0,-.1,0,'fklr');bg(b,'conc',W,.36,6.8,0,-.1,0,'t',2.3);col(0,0,W,6.8,-.5,.26);floorp(b,'paintY',[(-10.2,-3.2),(10.2,-3.2),(10.2,-2.8),(-10.2,-2.8)],.3)
    # back wall in bays: ribs, dark plates, one lit plan of the lines
    bg(b,'dark',17.4,8.4,.3,-1.2,1.1,2.5,'f',2.8);bg(b,'gun',17.4,9.2,.3,-1.2,.2,2.55,'k',9);col(-1.2,2.5,17.4,.8,0,10.2);bx(b,'steel',17.6,.9,.9,-1.2,.2,2.5,'fklrt')
    for i in range(7):bx(b,'gun',.4,9.2,.9,-9.9+i*2.9,.9,2.5,'fklr')
    if not LO:
        for i in(0,1,4,5):
            for y in(3.2,5.4,7.6):bx(b,'steel',2.3,.18,.16,-8.45+i*2.9,y,2.28,'fut')
        # plan of the lines
        bx(b,'gun',4.9,3.6,.16,-1.2,3.6,2.02,'flrtu');k=0
        for m,P in(('glowC',[(-2.1,.7),(-.8,.7),(.3,1.8),(2.1,1.8)]),('glowA',[(-2.1,2.6),(-.4,2.6),(.9,1.1),(2.1,1.1)]),('glowW',[(-1.2,.4),(-1.2,2.9),(1.4,2.9),(1.4,.4)])):
            for p,q in zip(P,P[1:]):bar(b,m,-1.2+p[0],3.6+p[1],-1.2+q[0],3.6+q[1],1.9-k*.012,.12);k+=1
    # benches: plain blocks at a robot's knee
    for x in(-7.6,-1.2,5.0):
        cb(b,'steel',4.4,1.5,1.9,x,.2,.75,.14);col(x,.75,4.4,1.9,0,1.7)
        if not LO:bx(b,'dark',4.1,.14,1.6,x,1.7,.75,'fklrt');bx(b,'glowW',3.6,.1,.06,x,.42,-.23,'f')
    # roof on the wall and two posts
    ez(b,'gun',[(3.3,10.05),(-3.5,10.35),(-3.7,10.5),(-3.5,10.75),(3.3,10.75)],-10.7,8.3);col(-1.2,-.2,19.,7.,10.1,10.75)
    for x in(-9.4,7.):ez(b,'steel',[(1.9,.2),(2.3,.2),(-1.2,10.3),(-2.0,10.32)] if False else [(-2.35,.2),(-1.75,.2),(-1.75,10.4),(-2.35,10.4)],x-.3,x+.3);col(x,-2.05,.6,.6,0,10.2)
    for z in(-2.9,.6):bg(b,'glowW',16.4,.09,.32,-1.2,10.16 if z>0 else 10.29,z,'fklru',2.7)
    bg(b,'glowC',18.4,.1,.07,-1.2,10.5,-3.72,'f',9)
    # the slab that names the stop
    ez(b,'dark',[(-1.6,.1),(1.6,.1),(1.6,13.2),(-1.6,12.4)],9.2,9.9);col(9.55,0,.8,3.2,0,12.4);cb(b,'steel',1.3,.9,3.8,9.55,.1,0,.12)
    for ry in(PI/2,-PI/2):
        with b.at((9.55,0,0),ry=ry):
            if LO:flat(b,'glowW',[(-1.,8.6),(1.,8.6),(1.,10.),(-1.,10.)],-.4)
            else:
                icar(b,'glowW',0,9.6,-.4,2.3);irob(b,'glowC',0,6.6,-.4,2.4);bx(b,'steel',2.4,.1,.06,0,9.2,-.38,'f')
            bg(b,'glowC',.16,4.2,.06,0,1.6,-.38,'flr',2.2)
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
    cont(b,'panel',-.4,0,-2.7);cont(b,'gun',.5,0,2.75);cont(b,'panel' if False else 'blue',.2,4.94,-2.5)
    col(-.4,-2.7,12.4,4.9,-.2,4.9);col(.5,2.75,12.4,4.9,-.2,4.9);col(.2,-2.5,12.4,4.9,4.8,9.84)
    if not LO:
        cb(b,'brass',2.2,1.6,1.8,4.6,4.9,3.2,.1);bx(b,'steel',2.5,.2,2.1,-3.6,4.9,3.0,'fklrt');wheel(b,-3.6,5.72,3.0,.62,.6,'x',10)
        bx(b,'glowA',1.3,.16,.1,-.4,4.2,-5.22,'fklrtu');col(4.6,3.2,2.2,1.8,4.8,6.5);col(-3.6,3.,2.5,2.1,4.8,6.35)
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
    k=16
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
    if not LO:gear(b,'gun',1.5,7,1.1,3.35,3.05,-.02,a0=.2);ex(b,'steel',[(2.4,1.4),(4.3,1.4),(3.9,3.4),(2.9,3.4)],.6,1.);col(3.2,0,2.4,2.,1,4.5)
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
    _prep(b);ao,W,C=shade(b,k);co,arr=_arrays(b,ao);SC=float(math.ceil(np.abs(co).max()+1));blob=bytearray();P=[]
    q4=lambda e:np.clip(np.round(np.sqrt(np.clip(e,0,1))*15),0,15).astype(np.uint8)
    for m,a in arr.items():
        vi=a['v'];buf=np.zeros((len(vi),8),dtype=np.uint8);buf[:,0:6]=np.round(co[vi]/SC*32767).astype(np.int16).view(np.uint8).reshape(-1,6);buf[:,6]=255 if m in GLOW else np.clip(np.round(ao[vi]*32)*8,0,255).astype(np.uint8);buf[:,7]=q4(W[vi])*16+q4(C[vi])
        o0=len(blob);blob+=buf.tobytes();o1=len(blob);blob+=a['i'].astype(np.uint32).tobytes();P.append(dict(m=m,nv=len(vi),ni=len(a['i']),st=8,vb=o0,ib=o1))
    json.dump(dict(name=b.name,s=SC,meta=b.meta,parts=[dict(n=b.name,p=[0,0,0],mats=P)]),open(os.path.join(OUT,b.name+'.json'),'w'));open(os.path.join(OUT,b.name+'.bin'),'wb').write(bytes(blob))
    print(b.name,'verts',sum(p['nv'] for p in P),'tris',sum(p['ni'] for p in P)//3,'light max',round(W.max(),2),round(C.max(),2),'mats',len(P))
from kit import _prep,_arrays
import b210_towers
NAMES=['b280','b281','b282','b283','b284','b285','b286','b287','b288','b289']
if __name__=='__main__':
    for nm in NAMES:
        if nm not in globals() or sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            reset();BOX=[];b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else {'box':BOX};export2(b)
