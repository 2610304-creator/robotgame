# 23 보급 창고: container yard with logo'd stacks, rail-mounted gantry crane with travelling trolley, gabled shed with roll-up doors, truck, light masts, guard booth
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
CL=['red','blue','brass','panel','gun','red','blue']
def build():
    b=Bld('b23');R=random.Random(23)
    b.box('conc',110,.3,70,0,.15,0,bev=0)
    for z in (-14.6,-10.4):b.box('glowA',100,.04,.25,0,.31,z,bev=0)
    # container stacks: two blocks of two rows, one to three high
    for bx in (-26,26):
        for z in (-24.6,-21.4,-6.4,-3.2):
            for i in range(3):
                x=bx-13+i*13;h=1+R.randrange(3)
                for lv in range(h):
                    lg=(['cargo1','cargo2'][R.randrange(2)]) if (z in (-24.6,-6.4) and lv==h-1-R.randrange(h)) else None
                    b.container(x,.3+lv*2.58,z,col=CL[R.randrange(len(CL))],logo=lg)
    # crane rails
    for z in (-33,3):
        b.box('steel',108,.3,.8,0,.45,z,bev=0)
        for sx in (-1,1):b.box('red',1.2,1.2,1.6,sx*54.4,.9,z,bev=.08)
    # gantry crane (moves along x) with trolley (moves along z) and hanging spreader
    g=b.mover('gantry',(0,0,-15))
    for z in (-18,18):
        g.box('gun',10,1.2,2.4,0,1.6,z,bev=.1)
        for sx in (-1,1):g.cyl('dark',.5,.5,.6,sx*3.6,1.1,z,rx=PI/2,seg=12)
        for sx in (-1,1):g.hull('red',[(sx*x,y,z+dz) for x,y in ((4.6,1.75),(2.6,1.75),(1.3,17.3),(.1,17.3)) for dz in (-.5,.5)])
        g.box('red',4.4,.8,1.0,0,8.8,z,bev=.05)
        g.box('gun',3.6,3.2,3.2,0,18.0,z,bev=.1)
    for sx in (-1,1):g.box('red',1.4,1.8,37.6,sx*1.3,18.0,0,bev=.08)
    for sx in (-1,1):g.box('glowA',.08,.2,36,sx*2.04,17.6,0,bev=0)
    g.box('gun',3,2.2,3,0,20.68,-18,bev=.1);g.cyl('glowR',.25,.25,.4,0,21.95,-18,seg=8)
    t=g.mover('trolley',(0,18,-15))
    t.box('gun',3.2,1.4,3.4,0,2.1,0,bev=.08)
    for sx in (-1,1):
        for sz in (-1,1):t.cyl('dark',.35,.35,.4,sx*1.3,1.25,sz*1.2,rz=PI/2,seg=10)
        t.tube('steel',[(sx*.4,1.45,0),(sx*.4,-8.0,0)],.05,5,caps=False)
    t.box('brass',6.2,.5,2.6,0,-8.2,0,bev=.05);t.box('glowA',.4,.2,.4,0,-8.5,1.1,bev=0)
    # shed: walls, gable roof, roll-up doors, signs
    b.box('panel',40,12,22,-32,6.3,19,bev=.15,top='dark')
    b.hull('gun',[(x,y,z) for x in (-52.4,-11.6) for y,z in ((12.2,7.6),(12.2,30.4),(17.6,19))])
    for k,x in enumerate((-44,-32,-20)):
        b.box('dark',8,8,.3,x,4.3,7.9,bev=0)
        for y in range(1,8):b.box('steel',7.8,.1,.12,x,.3+y,7.72,bev=0)
        b.box('glowA',8.4,.2,.2,x,8.45,7.85,bev=0)
    b.sign('depot',2.6,-32,10.5,7.65,neon='glowA',depth=.35)
    b.blade('depot_v',8,-12.4,7,8,out=.5,neon='glowA')
    # truck: tractor with trailer and container, parked in the aisle
    b.box('gun',3,2.6,2.6,34.5,2.0,-12.5,bev=.2);b.box('glass',.1,1.0,2.2,36.04,2.6,-12.5,bev=0)
    b.box('dark',13,.6,2.4,26.7,1.35,-12.5,bev=0)
    for x in (35,29,24):
        for sz in (-1,1):b.cyl('dark',.55,.55,.4,x,.85,-12.5+sz*1.1,rx=PI/2,seg=12)
    b.container(26.5,1.62,-12.5,col='blue',logo='cargo2')
    b.box('glowW',.1,.3,.5,36.04,1.3,-13.5,bev=0);b.box('glowW',.1,.3,.5,36.04,1.3,-11.5,bev=0)
    # light masts and guard booth
    for x,z in ((-53,-34.3),(53,-34.3)):
        b.cyl('steel',.3,.5,24,x,12.3,z,seg=8);b.box('gun',3,1.2,1,x,24.4,z+.3,bev=.05);b.box('glowW',2.6,.8,.06,x,24.4,z+.83,bev=0)
    b.box('conc',4,3.6,4,46,2.1,-29,bev=.12);b.box('glowW',3.2,1.2,.06,46,2.6,-31.03,bev=0);b.box('gun',4.6,.4,4.6,46,4.1,-29,bev=.05)
    b.box('red',.8,1.2,.8,41.2,.9,-31,bev=.05);b.beam('steel',(41.2,1.4,-31),(33.2,1.4,-31),.3);b.box('glowR',.4,.4,.4,33.4,1.4,-31,bev=0)
    b.meta={'nest':{'trolley':'gantry'}};return b
if __name__=='__main__':
    reset();export(build())
