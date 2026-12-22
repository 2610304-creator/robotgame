# 23 보급 창고: container yard with logo'd stacks, rail-mounted gantry crane with travelling trolley, gabled shed robots drive into (rolled-up dock doors, shelving inside), truck, light masts, robot-size guard booth
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
CL=['red','blue','brass','panel','gun','red','blue'];S=2.4;OY=.3-.3*S
def build():
    b=Bld('b23');R=random.Random(23)
    # the yard (containers, crane, truck, masts) is authored at the old size and built 2.4 times larger: cargo and vehicles sized for robots
    b.box('conc',110*S,.3,120,0,.15,-24,bev=0)
    Y=b.at((0,OY,0),sc=(S,S,S));Y.__enter__()
    for z in (-14.6,-10.4):b.box('glowA',100,.04,.25,0,.31,z,bev=0)
    # container stacks: two blocks of two rows, one to three high
    for bx in (-26,26):
        for z in (-24.6,-21.4,-6.4,-3.2):
            for i in range(3):
                x=bx-13+i*13;h=1+R.randrange(3)
                for lv in range(h):
                    lg=(['cargo1','cargo2'][R.randrange(2)]) if (z in (-24.6,-6.4) and lv==h-1-R.randrange(h)) else None
                    b.container(x,.3+lv*CONT_H,z,col=CL[R.randrange(len(CL))],logo=lg)
    # crane rails
    for z in (-33,3):
        b.box('steel',108,.3,.8,0,.45,z,bev=0)
        for sx in (-1,1):b.box('red',1.2,1.2,1.6,sx*54.4,.9,z,bev=.08)
    # gantry crane (moves along x) with trolley (moves along z) and hanging spreader
    g=b.mover('gantry',(0,OY,-15*S));GS=g.at((0,0,0),sc=(S,S,S));GS.__enter__()
    for z in (-18,18):
        g.box('gun',10,1.2,2.4,0,1.6,z,bev=.1)
        for sx in (-1,1):g.cyl('dark',.5,.5,.6,sx*3.6,1.1,z,rx=PI/2,seg=12)
        for sx in (-1,1):g.hull('red',[(sx*x,y,z+dz) for x,y in ((4.6,1.75),(2.6,1.75),(1.3,17.3),(.1,17.3)) for dz in (-.5,.5)])
        g.box('red',4.4,.8,1.0,0,8.8,z,bev=.05)
        g.box('gun',3.6,3.2,3.2,0,18.0,z,bev=.1)
    for sx in (-1,1):g.box('red',1.4,1.8,37.6,sx*1.3,18.0,0,bev=.08)
    for sx in (-1,1):g.box('glowA',.08,.2,36,sx*2.04,17.6,0,bev=0)
    g.box('gun',3,2.2,3,0,20.68,-18,bev=.1);g.cyl('glowR',.25,.25,.4,0,21.95,-18,seg=8)
    t=g.mover('trolley',(0,18*S+OY,-15*S));TS=t.at((0,0,0),sc=(S,S,S));TS.__enter__()
    t.box('gun',3.2,1.4,3.4,0,2.1,0,bev=.08)
    for sx in (-1,1):
        for sz in (-1,1):t.cyl('dark',.35,.35,.4,sx*1.3,1.25,sz*1.2,rz=PI/2,seg=10)
        t.tube('steel',[(sx*.4,1.45,0),(sx*.4,-8.0,0)],.05,5,caps=False)
    t.box('brass',6.2,.5,2.6,0,-8.2,0,bev=.05);t.box('glowA',.4,.2,.4,0,-8.5,1.1,bev=0)
    TS.__exit__(None,None,None);GS.__exit__(None,None,None)
    # truck: tractor with trailer and container, parked in the aisle
    b.box('gun',3,2.6,2.6,34.5,2.0,-12.5,bev=.2);b.box('glass',.1,1.0,2.2,36.04,2.6,-12.5,bev=0)
    b.box('dark',13,.6,2.4,26.7,1.35,-12.5,bev=0)
    for x in (35,29,24):
        for sz in (-1,1):b.cyl('dark',.55,.55,.4,x,.85,-12.5+sz*1.13,rx=PI/2,seg=12)
    b.container(26.5,1.645,-12.5,col='blue',logo='cargo2')
    b.box('glowW',.1,.3,.5,36.04,1.3,-13.5,bev=0);b.box('glowW',.1,.3,.5,36.04,1.3,-11.5,bev=0)
    # light masts and robot-size guard booth
    for x,z in ((-53,-34.3),(53,-34.3)):
        b.cyl('steel',.3,.5,24,x,12.3,z,seg=8);b.box('gun',3,1.2,1,x,24.4,z+.3,bev=.05);b.box('glowW',2.6,.8,.06,x,24.4,z+.83,bev=0)
    b.box('red',.8,1.2,.8,41.2,.9,-31,bev=.05);b.beam('steel',(41.2,1.4,-31),(33.2,1.4,-31),.3);b.box('glowR',.4,.4,.4,33.4,1.4,-31,bev=0)
    Y.__exit__(None,None,None)
    # shed: walls, gable roof, roll-up doors, signs
    b.house(40,22,-32,.3,23,floors=1,FL=14,m='panel',doors=(('f',-12,9,10.5,'dock'),('f',0,9,10.5,'dock'),('f',12,9,10.5,'dock')),sides='lb',use='shop',seed=231,trim=None,parapet=False)
    b.hull('gun',[(x,y,z) for x in (-52.4,-11.6) for y,z in ((15.3,11.6),(15.3,34.4),(20.7,23))])
    b.sign('depot',2.6,-32,13.0,11.65,neon='glowA',depth=.35)
    b.blade('depot_v',8,-13.9,7,12,out=.5,neon='glowA')
    b.house(8,8,104,.3,-74.4,floors=1,FL=11,m='conc',doors=(('b',0,5,9.5),),sides='fl',use='ctrl',seed=232,trim='glowA',parapet=False,edge=1.2,piers=None)
    b.meta={'nest':{'trolley':'gantry'}};return b
if __name__=='__main__':
    reset();export(build())
