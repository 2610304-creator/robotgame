# 10 돔 회관: ribbed dome on a drum with an amber window band, arched front portal, lantern with a rotating hologram crown
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
RD=40.0;DY=12.0
def build():
    b=Bld('b10');R=random.Random(10)
    b.cyl('conc',46,47,.5,0,.25,0,seg=48)
    # drum: base course, window band (lit), cornice
    b.lathe('gun',[(43,0),(43,4.5),(42,5),(0,5)],0,.5,0,seg=48)
    b.cyl('win',41.6,41.6,6.0,0,8.5,0,seg=48,caps=False)
    for k in range(48):
        a=k*TAU/48;b.box('panel',1.1,6.0,1.2,math.cos(a)*41.8,8.5,math.sin(a)*41.8,ry=-a,bev=.06)
    b.rsolid('panel',[(40.4,0),(43.2,0),(43.2,1.2),(41.6,1.6),(40.4,1.6)],0,11.5,0,seg=48);b.torus('glowA',43.25,.14,0,12.1,0,seg=64,sides=4)
    # dome with sixteen ribs, neon on four of them, oculus ring
    P=[(RD*math.cos(math.radians(a)),DY+1.0+RD*.82*math.sin(math.radians(a))) for a in range(0,81,4)]
    b.lathe('panel',[(r,y) for r,y in P]+[(RD*math.cos(math.radians(82)),DY+1+RD*.82*math.sin(math.radians(82)))],seg=48,caps=False)
    for k in range(8):
        a=k*PI/8
        with b.at((0,0,0),ry=a):
            for sx in (-1,1):
                pts=[(sx*(RD+.4)*math.cos(math.radians(t)),DY+1.0+(RD+.4)*.82*math.sin(math.radians(t)),0) for t in range(0,83,4)]
                b.tube('gun',pts,.7,6,caps=True)
                if k%2==0:b.tube('glowA' if k%4 else 'glowM',[(p[0]*1.012,p[1]+.42,0) for p in pts[1:-1]],.12,4,caps=False)
    ro=RD*math.cos(math.radians(82));yo=DY+1+RD*.82*math.sin(math.radians(82))
    b.torus('gun',ro+.4,.9,0,yo,0,seg=32,sides=6)
    # lantern on the oculus
    b.cyl('glass',ro-.3,ro-.3,6,0,yo+3,0,seg=24,caps=False);b.cyl('dark',ro-1.2,ro-1.2,6,0,yo+3,0,seg=24,caps=True)
    for k in range(8):
        a=k*TAU/8;b.box('gun',.7,6.4,.7,math.cos(a)*(ro-.2),yo+3.2,math.sin(a)*(ro-.2),bev=0)
    b.lathe('gun',[(ro+.4,0),(ro+.4,1.0),(ro*.5,2.6),(.6,4.6),(.2,9)],0,yo+6,0,seg=16)
    b.cyl('glowW',ro-.7,ro-.7,4.6,0,yo+3,0,seg=24,caps=False)
    hc=b.mover('crown',(0,yo+13.5,0))
    for k in range(4):
        a=k*TAU/4;hc.quad('holo',5.6,8.4,math.sin(a)*4.4,0,-math.cos(a)*4.4,ry=-a,uv=sign_uv(['holo1','holo2','holo3','holo1'][k]),two=True)
    hc.torus('glowC',4.6,.1,0,-4.6,0,seg=24,sides=4)
    # front portal: projecting block with a stepped arch, doors, sign, stairs, lamps
    with b.at((0,0,-42)):
        b.box('gun',30,26,10,0,13.5,-1.5,bev=.3,top='dark')
        b.torus('red',9.6,1.1,0,9.5,-6.6,rx=-PI/2,seg=20,sides=6,arc=PI)
        for sx in (-1,1):b.box('red',2.2,9.5,2.2,sx*9.6,4.75+.5,-6.6,bev=.15)
        b.box('dark',16.8,9.0,.6,0,5.0,-6.3,bev=0);b.box('glowA',15.6,8.2,.1,0,5.0,-6.65,bev=0)
        b.sign('dome',3.2,0,23.2,-6.6,neon='glowA',depth=.6)
        for sx in (-1,1):
            b.box('glowM',.16,22,.16,sx*14.5,13.5,-6.55);b.blade('kr3' if sx<0 else 'bar',8,sx*12.5,13,-6.5,out=.5,neon='glowM')
        for k,(w,d) in enumerate(((24,9),(22,6),(20,3))):b.box('conc',w,.25,d,0,.625+.25*k,-6.5-d/2,bev=0)
    for sx in (-1,1):b.lamp(sx*18,0,-50,8,ry=0,arm=1.6)
    # small side annexes with AC units
    for sx in (-1,1):
        b.box('gun',12,10.5,18,sx*42,5.25,-14,bev=.2,top='dark');b.ac(sx*42,10.5,-14,w=3.0);b.box('glowC',.14,.14,18.2,sx*(42+6.05),9.0,-14)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
