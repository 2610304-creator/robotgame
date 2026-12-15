# 04 에너지 발전 코어: containment ring with four gates, pylon cage round a floating reactor core and three gyro rings, conduits, crown spike
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b04');R=random.Random(4)
    b.cyl('conc',46,46,.5,0,.25,0,seg=48);b.torus('glowC',46.05,.12,0,.42,0,seg=64,sides=4)
    # containment wall: four arcs between gates (front / sides / back), buttresses and neon vents outside
    W=[(40,0),(40,14.4),(39.2,16),(36.8,16),(36,15.2),(36,0)]
    for k in range(4):
        a0=-PI/2+math.radians(15)+k*PI/2;b.lathe('gun',W,0,.5,0,seg=12,arc=math.radians(60),a0=a0,cen=(38,8))
        for j in range(9):
            a=a0+math.radians(3+j*6.75);c,s_=math.cos(a),math.sin(a)
            b.box('panel',2.4,15,1.6,c*40.4,8,s_*40.4,ry=-a+PI/2,bev=.12)
        for yy in (6,11):b.torus('glowC',40.06,.12,0,.5+yy,0,seg=12,sides=4,arc=math.radians(56),a0=a0+math.radians(2))
        # gate after this arc: lintel, frame posts, sign
        ga=a0+math.radians(75);c,s_=math.cos(ga),math.sin(ga)
        with b.at((c*38,0,s_*38),ry=-ga-PI/2):
            b.box('red',23.4,2.6,4.6,0,15.2,0,bev=.2);b.box('glowM',20,.14,.14,0,13.95,-2.31)
            for sx in (-1,1):b.box('steel',1.4,13.4,5.0,sx*10.6,7.2,0,bev=.12)
            id='core' if k==3 else 'warn';h=3.6 if k==3 else 3.0
            b.sign(id,h*.62 if k!=3 else 2.0,0,15.2,-2.75,neon='glowA' if k==3 else 'glowR',depth=.45,frame='dark')
    # pedestal with vent rings
    b.lathe('gun',[(16,0),(16,3),(14.5,4.2),(14.5,8),(12,9.4),(8,9.8),(0,9.8)],0,.5,0,seg=32)
    for yy in (1.6,2.6):b.torus('glowC',16.05,.12,0,.5+yy,0,seg=48,sides=4)
    b.cyl('glowA',6,6,.2,0,10.38,0,seg=24)
    # pylon cage, crown, spokes, spike
    for k in range(8):
        a=k*PI/4;c,s_=math.cos(a),math.sin(a)
        b.box('gun',2.4,44,3.0,c*18,22.5,s_*18,ry=-a,bev=.18)
        b.box('glowC',.16,38,.5,c*16.76,22,s_*16.76,ry=-a)
        b.box('steel',4.2,2.4,4.6,c*18.4,1.7,s_*18.4,ry=-a,bev=.15)
    b.torus('gun',18,1.5,0,44.5,0,seg=48,sides=8);b.torus('glowM',16.3,.2,0,44.5,0,seg=48,sides=5)
    for k in range(8):
        a=k*PI/4+PI/8;c,s_=math.cos(a),math.sin(a);b.beam('steel',(c*17.4,45.2,s_*17.4),(c*2.6,50.4,s_*2.6),.7)
    b.lathe('gun',[(3.2,0),(3.2,1.4),(1.6,3),(.8,11),(.2,12)],0,49.6,0,seg=12)
    b.cyl('glowC',.6,.6,1.2,0,62.2,0,seg=10);b.torus('glowC',1.5,.1,0,54,0,seg=20,sides=4)
    # catwalk ring at 22 m round the cage, rails
    b.lathe('steel',[(19.0,0),(23.4,0),(23.4,.4),(19.0,.4)],0,22,0,seg=48,cen=(21.2,.2))
    for r_,yy in ((23.2,23.6),(23.2,22.9)):b.torus('steel',r_,.07,0,yy,0,seg=64,sides=4)
    for k in range(32):
        a=k*TAU/32;b.tube('steel',[(math.cos(a)*23.2,22.4,math.sin(a)*23.2),(math.cos(a)*23.2,23.6,math.sin(a)*23.2)],.07,4)
    # four conduits from the cage down onto the wall
    for k in range(4):
        a=PI/4+k*PI/2;c,s_=math.cos(a),math.sin(a);P=[(c*r_,y,s_*r_) for r_,y in ((18.6,33),(24,32.6),(30,29.6),(34.6,22.4),(37.4,16.2))]
        b.tube('brass',P,1.4,12,caps=False)
        for i,t in ((1,.4),(2,.45)):
            p0=Vector(P[i]);p1=Vector(P[i+1]);p=p0.lerp(p1,t);d=(p1-p0).normalized()
            b.tube('gun',[p-d*.35,p+d*.35],1.75,12)
    # core and gyro rings (movers)
    co=b.mover('core',(0,27,0));co.lathe('glowC',[(.01,-7),(3.5,-6),(6,-3.5),(7,0),(6,3.5),(3.5,6),(.01,7)],seg=24,caps=False)
    for k in range(3):
        r_=10+k*2.2;g=b.mover('gyro%d'%k,(0,27,0));g.torus('brass' if k%2 else 'steel',r_,.42,rx=PI/2,seg=48,sides=6)
        for j in range(6):
            a=j*TAU/6;g.box('glowA',.9,.9,1.0,math.cos(a)*r_,math.sin(a)*r_,0,bev=0)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
