# 06 원형 관문: 300-degree armoured ring arch over a road, gatehouses, concentric neon, light carriages running round the ring
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
CY=30.0;RR=34.0;A0=math.radians(-58);ARC=math.radians(296)
def build():
    b=Bld('b06');R=random.Random(6)
    # road through the gate
    b.box('dark',24,.35,124,0,.175,0,bev=0)
    for sx in (-1,1):b.box('glowA',.3,.04,120,sx*10.8,.37,0);b.box('steel',.8,1.0,124,sx*12.4,.5,0,bev=.08);b.box('glowC',.12,.14,124,sx*12.0,.85,0)
    for z in range(-56,57,8):b.box('glowW',.3,.04,4,0,.37,z)
    # the ring: thick torus arc planted into the gatehouses, armour blocks round it, rail and neon on the face
    b.torus('gun',RR,4.2,0,CY,0,rx=-PI/2,seg=60,sides=10,arc=ARC,a0=A0)
    for k in range(25):
        a=A0+math.radians(8)+k*(ARC-math.radians(16))/24;c,s_=math.cos(a),math.sin(a)
        if abs(a-PI/2)<math.radians(13):continue
        with b.at((c*RR,CY+s_*RR,0),rz=a):
            b.box('panel',10.2,2.6,9.2,0,0,0,bev=.2);b.box('glowA' if k%3 else 'glowM',.18,1.6,9.3,0,0,0)
    b.torus('glowC',RR-2.6,.2,0,CY,-3.25,rx=-PI/2,seg=60,sides=5,arc=ARC-math.radians(10),a0=A0+math.radians(5))
    b.torus('glowM',RR+2.6,.2,0,CY,-3.25,rx=-PI/2,seg=60,sides=5,arc=ARC-math.radians(14),a0=A0+math.radians(7))
    b.torus('steel',RR,.45,0,CY,-4.55,rx=-PI/2,seg=60,sides=6,arc=ARC-math.radians(16),a0=A0+math.radians(8))
    # keystone with the gate sign
    b.box('red',12,9,12,0,CY+RR,0,bev=.3);b.sign('gate',4.2,0,CY+RR,-6.05,neon='glowC',depth=.55)
    # gatehouses: plated blocks the ring ends sink into, booths with lit windows, signs, beacons
    for sx in (-1,1):
        x0=sx*26.5
        b.box('gun',19,16,22,x0,8,0,bev=.3,top='dark')
        b.plates(16,8,x0,6,-11,seed=60+sx,minp=2.0,glow='glowC')
        b.box('dark',.6,8,10,sx*16.95,5,0,bev=0);b.box('glass',.1,4,8.4,sx*16.45,6.4,0,bev=0);b.box('glowW',.1,3.6,8,sx*16.62,6.4,0,bev=0)
        b.box('glowC',.14,.14,22.4,sx*17.05,10.6,0)
        b.box('steel',20,1.2,23,x0,16.6,0,bev=.15)
        b.ac(x0-sx*4,17.2,-6,w=2.8);b.antenna(x0+sx*5,17.2,6,9,beacon='glowR')
    b.sign('gate2',3.4,-26.5,13.2,-11.55,neon='glowA',depth=.6);b.sign('exit',3.4,26.5,13.2,-11.55,neon='glowC',depth=.6)
    # barrier arms at the gatehouse windows (fixed, raised)
    for sx in (-1,1):
        b.box('red',1.4,2.2,1.4,sx*14.8,1.45,-12,bev=.1);b.beam('steel',(sx*14.8,2.6,-12),(sx*7,9.2,-12),.4);b.box('glowR',.5,.5,.5,sx*7.2,9.0,-12,bev=0)
    # lamps along the road outside the gate
    for z in (-50,-30,30,50):
        for sx in (-1,1):b.lamp(sx*13.4,0,z,9,ry=sx*PI/2,arm=3.4)
    for k in range(4):
        m=b.mover('pod%d'%k,(0,CY,-5.7))
        m.box('gun',4.0,2.4,1.4,0,0,0,bev=.12);m.box('glowW',3.2,.6,.12,0,0,-.74);m.box('glowC',.3,2.0,.14,1.7,0,-.72);m.box('glowC',.3,2.0,.14,-1.7,0,-.72)
    b.meta={'ring':[CY,RR,A0,ARC]};return b
if __name__=='__main__':
    reset();export(build())
