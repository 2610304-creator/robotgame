# 09 경비 초소: armoured octagonal watchtower in a blast-wall ring; the turret on top tracks the player (yaw + pitch in the game)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
TY=41.0
def build():
    b=Bld('b09');R=random.Random(9)
    b.lathe('conc',[(22,0),(22,.4),(0,.4)],seg=8,a0=PI/8)
    # blast walls in a ring with a gap at the front
    for k in range(16):
        a=k*TAU/16+PI/16
        if abs(math.atan2(math.sin(a+PI/2),math.cos(a+PI/2)))<.5:continue
        with b.at((math.cos(a)*19,.4,math.sin(a)*19),ry=-a+PI/2):
            b.hull('conc',[(x,y,z) for x in (-3.3,3.3) for (y,z) in ((0,-1.2),(0,1.2),(4.2,-.5),(4.2,.5))]);b.box('glowR',5.6,.14,.08,0,3.2,-.70,rx=-.17)
    # tower: plinth, octagonal shaft with plates, slit windows, pipes, ladder cage
    b.lathe('gun',[(12,0),(12,3),(10,4),(9,4)],0,.4,0,seg=8,a0=PI/8)
    b.lathe('panel',[(9.4,0),(8.2,TY-6),(10,TY-4),(10,TY-1.6),(9,TY-.4)],0,.4,0,seg=8,a0=PI/8)
    for k in range(8):
        a=k*PI/4;c,s_=math.cos(a),math.sin(a);r=8.9-1.2*.5
        for y0,h in ((6,9),(17,9),(28,6)):
            rr=9.4-1.2*(y0+h/2)/(TY-6);b.box('red' if k%2 else 'gun',5.2,h,.5,c*(rr*math.cos(PI/8)+.1),y0+h/2+.4,s_*(rr*math.cos(PI/8)+.1),ry=-a-PI/2,rx=0,bev=.1)
        rr=9.4-1.2*22/(TY-6);b.box('glowR',3.2,.3,.2,c*(rr*math.cos(PI/8)+.38),22.4,s_*(rr*math.cos(PI/8)+.38),ry=-a-PI/2)
    for sx in (-1,1):b.tube('steel',[(sx*4,.4,-8.9),(sx*4,TY-7,-8.0)],.35,8)
    # top deck: rails, searchlights, antennas, sign band
    b.lathe('steel',[(10.6,0),(10.6,.6),(0,.6)],0,TY-1.0,0,seg=8,a0=PI/8)
    b.torus('glowR',10.62,.12,0,TY-.7,0,seg=8,sides=4)
    for k in range(16):
        a=k*TAU/16;b.tube('steel',[(math.cos(a)*10.2,TY-.4,math.sin(a)*10.2),(math.cos(a)*10.2,TY+2.6,math.sin(a)*10.2)],.08,4)
    b.torus('steel',10.2,.08,0,TY+2.6,0,seg=16,sides=4);b.torus('steel',10.2,.07,0,TY+1.1,0,seg=16,sides=4)
    for sx in (-1,1):
        with b.at((sx*7.6,TY-.4,-5.0)):
            b.cyl('gun',.3,.3,1.0,0,.5,0,seg=8);b.box('gun',1.4,1.2,1.8,0,1.5,0,bev=.08);b.cyl('glowW',.55,.55,.1,0,1.5,-.95,rx=PI/2,seg=12)
    b.sign('guard',2.4,0,TY-2.8,-10.7,neon='glowR',depth=1.5)
    b.sign('warn',2.4,0,1.9,-11.12,neon='glowR',depth=.62)
    # turret: yaw drum (mover), gun cradle that pitches (mover nested in the yaw part by the game)
    yw=b.mover('yaw',(0,TY-.4,0))
    yw.cyl('red',5.4,6.2,3.0,0,1.5,0,seg=12);yw.torus('glowR',6.0,.12,0,.6,0,seg=24,sides=4)
    for sx in (-1,1):yw.box('gun',1.0,4.6,3.6,sx*3.4,5.2,0,bev=.1)
    yw.antenna(0,2.9,-4.0,7,beacon='glowR')
    pt=b.mover('pitch',(0,TY-.4+5.6,0))
    pt.box('gun',5.4,3.0,5.2,0,0,0,bev=.2);pt.cyl('steel',.6,.6,6.4,0,0,0,rz=PI/2,seg=12);pt.box('red',5.0,.6,4.6,0,1.7,0,bev=.1)
    for sx in (-1,1):
        pt.cyl('steel',.5,.5,9.2,sx*1.3,0,5.2,rx=PI/2,seg=12);pt.cyl('dark',.32,.32,.2,sx*1.3,0,9.82,rx=PI/2,seg=10);pt.torus('gun',.62,.16,sx*1.3,0,2.9,rx=PI/2,seg=14,sides=5)
        pt.cyl('glowR',.36,.36,.08,sx*1.3,0,9.9,rx=PI/2,seg=10)
    pt.box('steel',1.6,1.2,1.4,1.6,2.6,.6,bev=.06);pt.cyl('glowW',.5,.5,.1,1.6,2.6,1.35,rx=PI/2,seg=12)
    b.meta={'nest':{'pitch':'yaw'}};return b
if __name__=='__main__':
    reset();export(build())
