# 12 수송 플랫폼: 190 m elevated maglev guideway on flared piers, station platform with a tall canopy, ticket hall below, long public stair,
# a two-car train built for robots (12 m cars with real doors, windows and benches inside)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
L=190;BT=20.4;CF=BT+1.9;PF=CF+.3;PZ=-12.1;CL=30.0
def car(q,cx,nose):
    # hollow car: chrome walls with two shut doors and two windows a side, benches inside, roof, skirt hovering over the guideway rails
    q.house(CL,9.6,cx,0,0,floors=1,FL=11,m='chrome',t=.5,doors=(('f',-10,5.6,9.0,'shut'),('f',10,5.6,9.0,'shut'),('b',-10,5.6,9.0,'shut'),('b',10,5.6,9.0,'shut')),
            sides='fb',use='train',seed=int(cx)+50,roof='gun',trim=None,piers=None,parapet=False,sill=3.2,wh=5.0,pitch=6.0,ww=4.4,edge=2.0)
    q.box('gun',CL-2,1.4,7.0,cx,-.7,0,bev=.1)
    for sz in (-1,1):
        q.box('red',CL+.02,.5,.1,cx,1.6,sz*4.84,bev=0);q.box('glowC',CL+.02,.16,.1,cx,10.2,sz*4.84,bev=0)
    for k in (-8,8):q.box('gun',4.4,1.0,3.6,cx+k,12.5,0,bev=.08)
    if nose:
        d=1 if nose>0 else -1;x0=cx+d*CL/2;x1=x0+d*7
        q.hull('chrome',[(x0,y,z) for y in (0,12) for z in (-4.8,4.8)]+[(x1,y,z) for y in (.6,6.4) for z in (-3.2,3.2)])
        a=Vector((x0+d*.6,11.4,0));b_=Vector((x1-d*.4,6.6,0));n=Vector((d*4.8,7,0)).normalized();P=[]
        for p,hw in ((a,4.0),(b_,2.7)):
            for sz in (-1,1):pp=p+Vector((0,0,sz*hw));P+=[pp+n*.02,pp+n*.14]
        q.hull('glass',P)
        for sz in (-1,1):q.box('glowW',.1,.6,1.2,x1+d*.02,1.8,sz*2.0,bev=0)
        q.box('glowR',.1,.25,3.6,x1+d*.02,1.0,0,bev=0)
        q.box('gun',6.6,1.4,6.0,x0+d*3.3,-.7,0,bev=.1)
def build():
    b=Bld('b12')
    b.box('conc',140,.3,26,25,.15,-14,bev=0)
    # guideway beam, maglev rails, side light lines, underside ribs
    b.box('gun',L,2.4,6,0,BT-1.2,0,bev=.12)
    for sz in (-1,1):b.box('steel',L,.5,.5,0,BT+.2,sz*1.8,bev=.05);b.box('glowC',L,.14,.1,0,19.6,sz*3.03,bev=0)
    b.box('glowM',L,.06,.2,0,BT+.02,0,bev=0)
    piers=[-85.5+19*k for k in range(10)]
    for x in range(-92,93,4):
        if min(abs(x-p) for p in piers)>2.2:b.box('steel',.4,.3,5.6,x,17.9,0,bev=0)
    for sx in (-1,1):b.box('red',1.6,1.6,4.4,sx*94.2,BT+.75,0,bev=.1);b.box('glowR',.1,.4,3.6,sx*93.38,BT+1.0,0,bev=0)
    for x in piers:
        b.lathe('conc',[(2.4,0),(2.4,.8),(1.8,1.4),(1.5,14.5),(2.2,16.25)],x,0,0,seg=16)
        b.box('steel',3,1.85,8,x,17.125,0,bev=.1)
        b.torus('glowA',1.8,.12,x,3,0,seg=16,sides=4)
        for sz in (-1,1):b.box('glowR',.4,.3,.1,x,17.2,sz*4.03,bev=0)
    # ticket hall: one robot storey under the platform, door and windows to the street, shop counters and benches inside
    b.house(60,14,0,.3,PZ,floors=1,FL=12,m='gun',doors=(('f',0),),sides='f',use='shop',uses=['lobby'],seed=121,trim=None,parapet=False)
    b.sign('metro_v',2.6,-6.8,11.0,PZ-7.35,neon='glowC',depth=.35)
    b.box('glowC',60.4,.12,.12,0,12.6,PZ-7.25,bev=0)
    for x in (-24,-8,8,24):b.cyl('steel',.9,.9,PF-1.2-13.3,x,(13.3+PF-1.2)/2,PZ,seg=12)
    # platform level with the car floors, 14 m deep, edge strip, robot-height railing
    b.box('conc',78,1.2,14,0,PF-.6,PZ,bev=.05)
    b.box('glowA',78,.06,.3,0,PF+.02,PZ+6.6,bev=0)
    b.rail((-39,PF,PZ-6.8),(39,PF,PZ-6.8));b.rail((-38.8,PF,PZ-6.8),(-38.8,PF,PZ+6.6))
    # canopy 13 m over the platform and the train roof
    for x in range(-35,36,10):b.cyl('steel',.5,.5,13,x,PF+6.5,PZ-6.0,seg=10)
    CY=PF+13
    b.box('panel',80,.6,17,0,CY+.3,PZ+2.0,bev=.08);b.box('glowW',78,.1,15,0,CY-.04,PZ+2.0,bev=0)
    b.box('dark',80,2.2,.5,0,CY+1.1,PZ-6.75,bev=0)
    b.sign('metro',1.8,-14,CY+1.1,PZ-7.01,neon='glowC',depth=.3);b.sign('arrow',1.4,14,CY+1.1,PZ-7.01,depth=.3)
    for x in (-24,0,24):b.ac(x,CY+.6,PZ+2,w=2.6)
    # public stair from the plaza up to the platform end (10 m wide), solid balustrades with light rails
    n=int(round(PF/.6));rs=PF/n;X0=39.0;XE=X0+n*1.3
    b.stairs(10,rs,1.3,n,XE,0,PZ,ry=-PI/2)
    for zz in (PZ-5.2,PZ+5.2):
        b.hull('gun',[(x,y,zz+dz) for x,y in ((XE,0),(X0,0),(X0,PF+3.0),(X0+1.3,PF+3.0),(XE,3.0)) for dz in (-.22,.22)])
        b.tube('glowC',[(XE,3.05,zz),(X0+1.3,PF+3.05,zz),(X0,PF+3.05,zz)],.08,6)
    b.box('gun',1.6,16,1.6,XE+6,8,PZ+3.4,bev=.1);b.cyl('glowR',.3,.3,.4,XE+6,16.2,PZ+3.4,seg=8)
    b.blade('metro_v',6,XE+6,10,PZ+2.6,out=.4,neon='glowC')
    for x in (-38,XE+12):b.lamp(x,.3,-28,h=7,ry=PI)
    # train: two robot-sized cars with a gangway, noses at both ends
    t=b.mover('train',(0,CF,0))
    for k,cx in enumerate((-CL/2-1,CL/2+1)):car(t,cx,-1 if k==0 else 1)
    t.box('dark',2.2,9.4,6.2,0,5.0,0,bev=0)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
