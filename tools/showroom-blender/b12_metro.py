# 12 수송 플랫폼: 190 m elevated maglev guideway on flared piers, station platform with canopy, ticket hall below, long public stair, 3-car train
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
L=190;BT=20.4;PZ=-8.4
S=[(-2.4,0),(2.4,0),(2.8,.5),(2.8,3.4),(2.3,4.6),(-2.3,4.6),(-2.8,3.4),(-2.8,.5)]
N=[(-1.3,.2),(1.3,.2),(1.5,.6),(1.5,2.0),(1.1,2.6),(-1.1,2.6),(-1.5,2.0),(-1.5,.6)]
def car(q,cx,nose):
    q.hull('chrome',[(cx+sx*10,y,z) for z,y in S for sx in (-1,1)])
    for sz in (-1,1):
        q.box('red',20.02,.35,.08,cx,1.15,sz*2.8,bev=0)
        q.box('dark',18,1.3,.1,cx,2.6,sz*2.8,bev=0)
        for k in range(8):q.box('glowW',1.6,.9,.06,cx-7.7+k*2.2,2.6,sz*2.86,bev=0)
        q.box('gun',19,1.7,.3,cx,-.8,sz*3.35,bev=.05);q.box('gun',19,.3,1.1,cx,.15,sz*2.95,bev=0)
    for k in (-5,5):q.box('gun',3.2,.5,2.4,cx+k,4.8,0,bev=.08)
    if nose:
        d=1 if nose>0 else -1;x0=cx+d*10;x1=cx+d*14
        q.hull('chrome',[(x0,y,z) for z,y in S]+[(x1,y,z) for z,y in N])
        n=Vector((d*2,4,0)).normalized()
        P=[]
        for t,hw in ((.15,1.8),(.75,1.1)):
            x=x0+d*4*t;y=4.6-2*t
            for sz in (-1,1):
                p=Vector((x,y,sz*hw));P+=[p-n*.03,p+n*.06]
        q.hull('glass',P)
        for sz in (-1,1):q.box('glowW',.08,.4,.7,x1,1.0,sz*.8,bev=0)
        q.box('glowR',.08,.15,2.2,x1,.45,0,bev=0)
def build():
    b=Bld('b12')
    b.box('conc',130,.3,19,25,.15,-12.5,bev=0)
    # guideway beam, maglev rails, side light lines, underside ribs
    b.box('gun',L,2.4,6,0,BT-1.2,0,bev=.12)
    for sz in (-1,1):b.box('steel',L,.5,.5,0,BT+.2,sz*1.8,bev=.05);b.box('glowC',L,.14,.1,0,19.6,sz*3.03,bev=0)
    b.box('glowM',L,.06,.2,0,BT+.02,0,bev=0)
    piers=[-85.5+19*k for k in range(10)]
    for x in range(-92,93,4):
        if min(abs(x-p) for p in piers)>2.2:b.box('steel',.4,.3,5.6,x,17.9,0,bev=0)
    for sx in (-1,1):b.box('red',1.6,1.6,4.4,sx*94.2,BT+.75,0,bev=.1);b.box('glowR',.1,.4,3.6,sx*93.38,BT+1.0,0,bev=0)
    # flared piers with hammerhead caps and beacon lights
    for x in piers:
        b.lathe('conc',[(2.4,0),(2.4,.8),(1.8,1.4),(1.5,14.5),(2.2,16.25)],x,0,0,seg=16)
        b.box('steel',3,1.85,8,x,17.125,0,bev=.1)
        b.torus('glowA',1.8,.12,x,3,0,seg=16,sides=4)
        for sz in (-1,1):b.box('glowR',.4,.3,.1,x,17.2,sz*4.03,bev=0)
    # station platform on columns over the ticket hall, edge strip, railing
    b.box('conc',60,1.2,9.4,0,BT+.6,PZ-.3,bev=.05)
    b.box('glowA',60,.06,.3,0,BT+1.22,-4.2,bev=0)
    for x in (-24,-8,8,24):b.cyl('steel',.9,.9,11.2,x,14.85,PZ,seg=12)
    b.rail((-30,BT+1.15,-12.9),(30,BT+1.15,-12.9),h=1.1);b.rail((-29.8,BT+1.15,-12.9),(-29.8,BT+1.15,-4.4),h=1.1)
    # canopy: columns, roof, lit underside, fascia with signs
    for x in range(-25,26,10):b.cyl('steel',.3,.3,7.3,x,25.15,-12.4,seg=8)
    b.box('panel',62,.5,13,0,29.0,-7.5,bev=.08);b.box('glowW',60,.1,11,0,28.72,-7.5,bev=0)
    b.box('dark',62,2.2,.5,0,29.6,-14.2,bev=0)
    b.sign('metro',1.8,-12,29.6,-14.46,neon='glowC',depth=.3);b.sign('arrow',1.4,12,29.6,-14.46,depth=.3)
    for x in (-20,0,20):b.ac(x,29.25,-8,w=2.4)
    # ticket hall under the platform: shopfronts, lit entrance
    b.box('gun',52,9,9.4,0,4.8,PZ-.3,bev=.15,top='dark')
    b.shop(12,5,-16,.3,-13.4,id='noodle',col='glowA');b.shop(12,5,16,.3,-13.4,id='open',col='glowG')
    b.box('dark',8,5,.3,0,2.8,-13.45,bev=0);b.box('glowW',7,4.4,.06,0,2.8,-13.62,bev=0)
    b.sign('metro_v',2.6,0,7.0,-13.75,neon='glowC',depth=.35)
    b.box('glowC',52.2,.12,.12,0,9.2,-13.44,bev=0)
    # public stair from the plaza up to the platform end, solid balustrades with light rails
    b.stairs(6,.6,1.3,36,76.7,0,PZ,ry=-PI/2)
    for zz in (PZ-3.2,PZ+3.2):
        b.hull('gun',[(x,y,zz+dz) for x,y in ((76.7,0),(29.9,0),(29.9,22.7),(31.2,22.7),(76.7,1.7)) for dz in (-.22,.22)])
        b.tube('glowC',[(76.7,1.75,zz),(31.2,22.75,zz),(29.9,22.75,zz)],.08,6)
    # sign totem at the foot of the stair
    b.box('gun',1.6,16,1.6,84,8,PZ+2.4,bev=.1);b.cyl('glowR',.3,.3,.4,84,16.2,PZ+2.4,seg=8)
    b.blade('metro_v',6,84,10,PZ+1.6,out=.4,neon='glowC')
    for x in (-38,40,88):b.lamp(x,.3,-20,h=7,ry=PI)
    # train: three chrome cars with gangways, wrap skirts, lit windows, glass noses
    t=b.mover('train',(0,BT+.85,0))
    for k,cx in enumerate((-21.2,0,21.2)):car(t,cx,-1 if k==0 else (1 if k==2 else 0))
    for cx in (-10.6,10.6):t.box('dark',1.6,3.4,3.6,cx,2.2,0,bev=0)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
