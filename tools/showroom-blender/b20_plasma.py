# 20 플라즈마 발전기: walk-in podium (consoles round a plasma column) with plasma coils, 46 m tapered tower with violet plasma seams, nacelle, fast three-blade rotor with neon edges
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
HY=54.0;HZ=-5.9
def tr(y):return 4.0-(y-6)/46*1.8
def blade(q,th):
    u=Vector((math.cos(th),math.sin(th),0));v=Vector((-math.sin(th),math.cos(th),0));z=Vector((0,0,1));P=[]
    for r,ch,tk,pt in ((1.8,2.4,.5,.35),(9,2.1,.42,.22),(26,1.0,.22,.05)):
        cv=v*math.cos(pt)+z*math.sin(pt);nv=z*math.cos(pt)-v*math.sin(pt)
        c=u*r+Vector((0,0,-1.0))
        for a in (-1,1):
            for b_ in (-1,1):P.append(c+cv*(a*ch/2)+nv*(b_*tk/2))
    q.hull('panel',P[:8]);q.hull('panel',P[4:])
    for (r0,c0,t0,p0),(r1,c1,t1,p1) in [((1.8,2.4,.5,.35),(9,2.1,.42,.22)),((9,2.1,.42,.22),(26,1.0,.22,.05))]:
        a=u*r0+Vector((0,0,-1.0))+(v*math.cos(p0)+z*math.sin(p0))*(c0/2);b2=u*r1+Vector((0,0,-1.0))+(v*math.cos(p1)+z*math.sin(p1))*(c1/2)
        q.tube('glowC',[a,b2],.09,6)
def build():
    b=Bld('b20')
    b.cyl('conc',20,20,.3,0,.15,0,seg=40)
    # podium: a hollow drum a robot walks into (doorway at the front, consoles round a plasma column inside), bands, violet seams, sign block
    g=math.asin(4.0/14);A=TAU-2*g;a0=-PI/2+g;D=7.6
    b.cyl('dark',13.2,13.2,.3,0,.45,0,seg=40)
    b.lathe('gun',[(13.2,0),(14,0),(14,12.5),(13.2,12.5)],0,.3,0,seg=40,arc=A,a0=a0,cen=(13.6,6.25))
    b.lathe('gun',[(13.2,9.8),(14,9.8),(14,12.5),(13.2,12.5)],0,.3,0,seg=6,arc=2*g,a0=-PI/2-g,cen=(13.6,11.15))
    b.cyl('gun',14,14,.8,0,13.2,0,seg=40)
    for sx in (-1,1):b.box('steel',.6,9.8,1.4,sx*4.3,.3+4.9,-13.4,bev=0)
    b.box('glowA',8.8,.16,.16,0,10.5,-14.08)
    for y in (1.0,12.4):b.torus('steel',14.02,.15,0,y,0,seg=44,sides=4,a0=math.radians(290),arc=math.radians(320))
    for k in range(8):
        a=k/8*TAU+PI/8;b.box('glowP',.3,8.6,.12,math.cos(a)*13.97,6.0,math.sin(a)*13.97,ry=-(a+PI/2),bev=0)
    b.box('gun',9,2.0,1.2,0,11.6,-14.0,bev=.05);b.sign('plasma',1.4,0,11.6,-14.92,neon='glowP',depth=.37)
    b.cyl('glowP',2.2,2.2,12.5,0,6.85,0,seg=16)
    R=random.Random(20)
    for a in (0,PI/2,PI,PI*1.25,-PI*.25):b.furn('console',math.cos(a)*7.5,.6,math.sin(a)*7.5,ry=PI/2-a,rnd=R)
    for k in range(5):b.box('glowW',3,.12,1.2,math.cos(k*TAU/5)*9,12.73,math.sin(k*TAU/5)*9,ry=-k*TAU/5,bev=0)
    U=b.at((0,D,0));U.__enter__()
    for k in range(6):
        a=k/6*TAU;x=math.cos(a)*9.5;z=math.sin(a)*9.5
        b.cyl('steel',1.2,1.4,4,x,7.98,z,seg=12)
        for y in (7.0,8.2,9.4):b.torus('glowP',1.4-.2*(y-5.98)/4+.05,.16,x,y,z,seg=16,sides=6)
        for j in range(3):b.cyl('brass',.6,.75,.5,x,10.2+j*.45,z,seg=10)
        b.beam('dark',(x*.92,6.18,z*.92),(math.cos(a)*tr(6.2)*.9,6.18,math.sin(a)*tr(6.2)*.9),.5,.4)
    # tower: tapered steel with violet plasma seams and bands
    b.lathe('steel',[(tr(6),5.95),(tr(52),52)],0,0,0,seg=24,caps=True)
    for k in range(3):
        a=k/3*TAU+PI/2+PI/3
        b.tube('glowP',[(math.cos(a)*(tr(y)+.04),y,math.sin(a)*(tr(y)+.04)) for y in range(8,51,6)],.22,6)
    for y in (14,26,38,50):b.torus('gun',tr(y)+.06,.22,0,y,0,seg=24,sides=6)
    # yaw bearing and nacelle with fins, side seams, mast, beacon
    b.cyl('steel',2.6,2.6,.8,0,52.3,0,seg=20)
    with b.at((0,HY,0),rx=PI/2):
        b.lathe('gun',[(2.6,-6),(2.9,-4),(2.9,7),(2.2,10)],seg=20,caps=True)
    for sx in (-1,1):
        b.box('glowP',.1,.3,11,sx*2.9,HY,1.5,bev=0)
        for k in range(5):z=7.2+k*.6;r=2.9-.7*(z-7)/3;b.box('steel',.8,2.4,.15,sx*(r+.1),HY,z,bev=0)
    b.box('gun',2.4,.5,5,0,HY+2.95,2,bev=.05);b.cyl('steel',.12,.12,3,0,HY+4.35,6,seg=6)
    U.__exit__(None,None,None)
    bc=b.mover('beacon',(0,HY+D+6.0,6));bc.cyl('glowR',.3,.3,.4,0,0,0,seg=8)
    # rotor: chrome spinner pointing forward, plasma ring, three blades
    q=b.mover('rotor',(0,HY+D,HZ))
    with q.at((0,0,0),rx=-PI/2):q.lathe('chrome',[(2.4,0),(2.4,1.2),(1.6,2.8),(.01,3.6)],seg=20,caps=True)
    q.torus('glowP',2.42,.14,0,0,-.4,rx=PI/2,seg=20,sides=6)
    for k in range(3):blade(q,k*TAU/3+PI/2)
    for x in (-11,11):b.lamp(x,.3,-16,h=6,ry=PI)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
