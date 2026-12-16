# 10 돔 회관: ribbed dome over a hall robots walk into (stage, bench rings), robot-height window ring, arched open portal, lantern with a rotating hologram crown
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
RD=40.0;DY=12.0
def build():
    b=Bld('b10');R=random.Random(10)
    b.cyl('conc',46,47,.5,0,.25,0,seg=48)
    # drum: low base (the hall floor at 1.7 m), a wall up to the sill, a ring of robot-height windows, cornice; a doorway cut through at the front
    g=math.asin(8.6/42.4);A=TAU-2*g;a0=-PI/2+g
    b.lathe('gun',[(43,0),(43,1.0),(42.4,1.2),(0,1.2)],0,.5,0,seg=48)
    b.lathe('gun',[(41.6,0),(42.4,0),(42.4,3.8),(41.6,3.8)],0,1.7,0,seg=44,arc=A,a0=a0,cen=(42,1.9))
    b.cyl('glass',41.9,41.9,6.0,0,8.5,0,seg=44,caps=False,arc=A,a0=a0)
    for k in range(48):
        a=k*TAU/48
        if abs(math.atan2(math.sin(a+PI/2),math.cos(a+PI/2)))<g+.05:continue
        b.box('panel',1.1,6.0,1.2,math.cos(a)*41.9,8.5,math.sin(a)*41.9,ry=-a,bev=.06)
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
    b.lathe('dark',[(r-.5,y) for r,y in P],seg=48,caps=False,inv=True)
    # the hall inside: stage with a hologram column, rings of benches facing it, ceiling light ring
    b.cyl('panel',9,9,1.2,0,2.3,0,seg=32);b.torus('glowA',9.02,.12,0,2.9,0,seg=40,sides=4);b.cyl('glowC',2,2,10,0,7.9,0,seg=12)
    R2=random.Random(101)
    for rr,n in ((20,12),(30,16)):
        for k in range(n):
            a=k*TAU/n+PI/n
            if abs(math.atan2(math.sin(a+PI/2),math.cos(a+PI/2)))<.35:continue
            b.furn('bench',math.cos(a)*rr,1.7,math.sin(a)*rr,ry=PI/2-a+PI,rnd=R2)
    b.torus('glowW',35.0,.25,0,28,0,seg=64,sides=6)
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
        for sx in (-1,1):b.box('gun',6.6,26,10,sx*11.7,13.5,-1.5,bev=.3,top='dark')
        b.box('gun',16.8,12,10,0,20.5,-1.5,bev=.2,top='dark')
        b.box('conc',16.8,1.2,10,0,1.1,-1.5,bev=0)
        b.torus('red',9.6,1.1,0,9.5+2.3,-6.6,rx=-PI/2,seg=20,sides=6,arc=PI)
        for sx in (-1,1):b.box('red',2.2,9.5+2.3,2.2,sx*9.6,(9.5+2.3)/2+.5,-6.6,bev=.15)
        b.box('glowA',16.4,.16,.16,0,14.4,-6.58)
        b.sign('dome',3.2,0,23.2,-6.6,neon='glowA',depth=.6)
        for sx in (-1,1):
            b.box('glowM',.16,22,.16,sx*14.5,13.5,-6.55);b.blade('kr3' if sx<0 else 'bar',8,sx*12.5,13,-6.5,out=.5,neon='glowM')
        for k,d in enumerate((9,6,3)):b.box('conc',24-2*k,(k+1)*.4,d,0,.5+(k+1)*.2,-6.5-d/2,bev=0)
    for sx in (-1,1):b.lamp(sx*18,0,-50,8,ry=0,arm=1.6)
    # small side annexes with AC units
    for sx in (-1,1):
        b.box('gun',12,10.5,18,sx*42,5.25,-14,bev=.2,top='dark');b.ac(sx*42,10.5,-14,w=3.0);b.box('glowC',.14,.14,18.2,sx*(42+6.05),9.0,-14)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
