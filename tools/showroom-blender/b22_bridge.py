# 22 현수교: 160 m deck between concrete abutments with public stairs, two raked H-towers, parabolic main cables and hangers, neon girders, hover cars crossing
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
TX=48;TY=54;CZ=9.6;DT=12.0
def cy(x):
    ax=abs(x)
    if ax<=TX:return 18+(55.9-18)*(ax/TX)**2
    t=(ax-TX)/35;return 55.9+(13.6-55.9)*t-3*4*t*(1-t)
def lz(y):return 12-2.4*y/TY
def lh(y):return 2-.7*y/TY
def car(q,col):
    q.hull(col,[(x,y,z) for x in (-2.3,2.3) for y in (.5,1.1) for z in (-1,1)]+[(2.6,.7,z) for z in (-.8,.8)])
    q.hull('glass',[(x,y,z) for x in (-1.4,1.0) for y in (1.05,1.6) for z in (-.8,.8)]+[(1.5,1.05,z) for z in (-.75,.75)])
    q.box('glowR',.06,.2,1.6,-2.31,.85,0,bev=0);q.box('glowW',.1,.15,.5,2.54,.78,-.5,bev=0);q.box('glowW',.1,.15,.5,2.54,.78,.5,bev=0)
    q.box('glowC',3.8,.06,1.4,0,.5,0,bev=0)
def build():
    b=Bld('b22')
    # deck: slab, parapet girders with neon, lane lines, cross beams
    b.box('dark',160.4,1.4,16.8,0,11.3,0,bev=.05)
    for sz in (-1,1):
        b.box('steel',160.4,2.6,.6,0,11.7,sz*8.7,bev=.05)
        for x0_,x1_ in (((-80.2,-3.3),(3.3,80.2)) if sz<0 else ((-80.2,80.2),)):b.box('glowC',x1_-x0_,.2,.08,(x0_+x1_)/2,11.0,sz*9.02,bev=0)
        b.box('glowC',160.4,.08,.2,0,13.02,sz*8.7,bev=0)
        b.box('glowA',160,.04,.2,0,DT+.01,sz*6.2,bev=0)
    for x in range(-78,79,6):b.box('glowW',3,.04,.2,x,DT+.01,0,bev=0)
    for x in range(-76,77,8):
        if abs(abs(x)-TX)>3:b.box('gun',.8,.6,16.8,x,10.35,0,bev=0)
    # towers
    for sx in (-1,1):
        x0=sx*TX
        for sz in (-1,1):
            b.hull('gun',[(x0+dx*lh(y),y,sz*(lz(y)+dz*lh(y))) for y in (0,TY) for dx in (-1,1) for dz in (-1,1)])
            b.tube('glowR',[(x0,.5,sz*(lz(.5)+lh(.5)+.02)),(x0,TY-.5,sz*(lz(TY-.5)+lh(TY-.5)+.02))],.12,6)
        b.box('gun',3,1.75,2*lz(9.775),x0,9.775,0,bev=.08)
        for y in (40,51):b.box('gun',2.6,2.4,2*lz(y),x0,y,0,bev=.08)
        b.box('glowM',2.7,.2,2*lz(40)-2*lh(40)+.2,x0,38.75,0,bev=0)
        b.box('gun',3.2,1.4,2*CZ+3.2,x0,TY+.6,0,bev=.1)
        for sz in (-1,1):b.box('brass',2.4,1.2,1.6,x0,55.8,sz*CZ,bev=.08)
        bc=b.mover('beacon%d'%((sx+1)//2),(x0,55.55,0));bc.cyl('glowR',.4,.4,.6,0,0,0,seg=10)
    # main cables and hangers with deck brackets
    for sz in (-1,1):
        P=[(x,cy(x),sz*CZ) for x in range(-83,84,1)]
        b.tube('steel',P,.45,10,caps=True)
        for x in range(-76,77,4):
            if x==0 or abs(abs(x)-TX)<4:continue
            b.box('steel',.5,.6,.95,x,12.7,sz*9.425,bev=0)
            b.tube('steel',[(x,12.95,sz*CZ),(x,cy(x)-.3,sz*CZ)],.07,5,caps=False)
    # abutments with cable anchors, rails, stairs, sign
    for sx in (-1,1):
        b.box('conc',8,12,22,sx*84,6,0,bev=.15)
        b.plates(7,6,sx*84,4,-11,seed=220+sx,minp=1.6,glow='glowC')
        for sz in (-1,1):
            b.box('conc',4,3,3,sx*83,13.45,sz*CZ,bev=.12)
            b.rail((sx*80.2,DT-.05,sz*7.9),(sx*87.8,DT-.05,sz*7.9),h=1.1)
        b.stairs(8,.5,1.1,24,sx*114.3,0,0,ry=-sx*PI/2)
        for sz in (-1,1):
            zz=sz*4.2
            b.hull('gun',[(sx*x,y,zz+dz) for x,y in ((114.3,0),(87.9,0),(87.9,13.1),(89.0,13.1),(114.3,1.6)) for dz in (-.22,.22)])
    b.sign('bridge',2.4,-84,9.4,-11.35,neon='glowC',depth=.35)
    b.sign('bridge',2.0,0,11.7,-9.35,neon='glowA',depth=.35)
    # hover cars
    for k,(col,z,d) in enumerate((('red',-3.5,1),('blue',-3.5,1),('brass',3.5,-1),('chrome',3.5,-1))):
        q=b.mover('car%d'%k,(0,DT,z))
        if d>0:car(q,col)
        else:
            with q.at((0,0,0),ry=PI):car(q,col)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
