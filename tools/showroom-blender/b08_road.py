# 08 사이버 도로: low drivable highway deck (cars roll on at both ends), barriers with LED, sign gantry, lamps, billboard, hex junction
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
L=130;W=30;T=.45
def build():
    b=Bld('b08');R=random.Random(8)
    b.box('dark',L,T,W,0,T/2,0,bev=0)
    for sx in (-1,1):b.hull('dark',[(sx*L/2+dx*sx,y,z) for dx in (0,9) for z in (-W/2,W/2) for y in ((0,T) if dx==0 else (0,.002))])
    # markings: dashed centre lines, edge lines, chevrons at the ends
    for z in (-7.5,0,7.5):
        for x in range(-L//2+4,L//2-3,10):b.box('glowW' if z else 'glowA',5,.04,.3,x+2.5,T+.02,z)
    for sx in (-1,1):b.box('glowC',L,.04,.3,0,T+.02,sx*(W/2-1.6))
    # barriers: vertical-faced walls with a cap and LED strip, lamp posts on them
    for sz in (-1,1):
        z=sz*(W/2-.4)
        b.box('conc',L+18,1.35,.8,0,.675,z,bev=.08);b.box('steel',L+18.2,.12,.9,0,1.41,z,bev=0);b.box('glowC',L+18.2,.12,.08,0,1.0,z-sz*.44)
        for x in range(-L//2+5,L//2,20):b.lamp(x,1.47,z,10,ry=(0 if sz>0 else PI),arm=4.2)
    # sign gantry: two lattice towers outside the barriers, girder across, highway signs hung under it
    gx=-18
    for sz in (-1,1):
        b.box('steel',2.6,.8,2.6,gx,.4,sz*(W/2+2.2),bev=.1);b.truss((gx,.8,sz*(W/2+2.2)),(gx,14,sz*(W/2+2.2)),1.6,'gun',.26,.12)
    b.truss((gx,14.8,-W/2-3.8),(gx,14.8,W/2+3.8),1.6,'gun',.26,.12)
    for z,id,h in ((-7.5,'road',3.2),(7.5,'exit',3.2)):
        with b.at((gx-1.1,12.2,z),ry=PI/2):b.sign(id,h,0,0,0,neon=None,depth=.4)
        for dz in (-3,3):b.box('steel',.24,1.5,.24,gx-.92,14.05,z+dz,bev=0)
    # billboard on two poles behind the far barrier
    for dx in (-9,9):b.cyl('gun',.6,.8,16,30+dx,8,W/2+8,seg=10);b.box('steel',2.4,.8,2.4,30+dx,.4,W/2+8,bev=.1)
    b.box('dark',27,18,1.2,30,22,W/2+8.4,bev=.15);b.quad('sign',26,17.3,30,22,W/2+7.78,uv=sign_uv('ad_car'))
    b.tube('glowM',[(43.6,12.9,W/2+7.7),(16.4,12.9,W/2+7.7),(16.4,31.1,W/2+7.7),(43.6,31.1,W/2+7.7)],.12,6,caps=False,closed=True)
    # hex junction plaza at the far end with a holo pylon
    hx=L/2+9+16
    b.prism('dark',[(hx+16*math.cos(a),16*math.sin(a)) for a in (k*PI/3 for k in range(6))],0,.25)
    b.torus('glowC',9,.14,hx,.27,0,seg=6,sides=4);b.torus('glowA',15.4,.14,hx,.27,0,seg=6,sides=4)
    b.cyl('gun',2.4,3.2,3,hx,1.75,0,seg=8);b.cyl('steel',.8,1,12,hx,9.25,0,seg=8);b.cyl('glowC',1.4,1.4,.4,hx,15.45,0,seg=12)
    hp=b.mover('holo',(hx,T+21,0))
    for k in range(3):
        a=k*TAU/3;hp.quad('holo',6,9,math.sin(a)*3.4,0,-math.cos(a)*3.4,ry=-a,uv=sign_uv(['holo1','holo2','holo3'][k]),two=True)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
