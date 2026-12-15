# 17 무기 상점: armoured two-storey shop, lit vitrine of cannons and blades, awning, rotating roof sign, giant cannon replica on the roof, posters
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b17')
    b.box('conc',44,.3,30,0,.15,-3,bev=0)
    b.box('gun',36,14,20,0,7.3,0,bev=.2,top='dark')
    b.box('red',36.2,1,.4,0,14.8,-9.9,bev=.05)
    # vitrine: base, lit back, pedestals with cannons and blades, glass, posts, top rail, awning
    b.box('dark',24,.8,2,-1,.7,-11,bev=0)
    b.box('glowW',23.6,5.6,.06,-1,3.9,-10.0,bev=0)
    for k in range(5):
        x=-11+k*5
        b.box('steel',3.2,.6,1.2,x,1.38,-11,bev=.04)
        if k%2:
            for dx in (-.9,.9):b.box('dark',.4,.5,.6,x+dx,1.92,-11,bev=0)
            b.cyl('gun',.35,.35,3,x,2.5,-11,rz=PI/2,seg=12);b.cyl('glowR',.4,.4,.2,x+1.45,2.5,-11,rz=PI/2,seg=12)
            b.box('steel',.9,.5,.5,x-1.1,2.95,-11,bev=0)
        else:
            b.box('dark',.6,.4,.8,x,1.87,-11,bev=0)
            b.box('steel',.12,3.2,.6,x,3.55,-11,bev=0);b.box('glowC',.06,3.0,.1,x,3.55,-11.33,bev=0)
            b.box('brass',.5,.12,1.0,x,2.2,-11,bev=0)
    b.box('glass',24,5.85,.08,-1,3.975,-12.0,bev=0)
    for x in (-13,-5,3,11):b.box('steel',.3,5.9,.3,x,4.0,-12.0,bev=0)
    b.box('steel',24.3,.4,2.1,-1,7.1,-11,bev=0)
    b.box('red',26,.3,3.7,-1,7.4,-11.75,bev=.04);b.box('glowR',26,.12,.12,-1,7.32,-13.62,bev=0)
    # door, signs, posters
    b.box('dark',3,4.6,.3,14.5,2.6,-10.1,bev=0);b.box('glowW',2.6,4.2,.06,14.5,2.6,-10.27,bev=0)
    b.tube('glowA',[(12.8,.35,-10.06),(12.8,5.1,-10.06),(16.2,5.1,-10.06),(16.2,.35,-10.06)],.07,6,caps=False)
    b.sign('arms',3,-2,10.6,-10.35,neon='glowR',depth=.35)
    b.blade('arms_v',9,-17.6,9,-10,out=.6,neon='glowA')
    b.sign('ad_robo',9,18.35,7.5,2,ry=-PI/2,depth=.35);b.sign('ad_eye',9,-18.35,7.5,2,ry=PI/2,depth=.35)
    # upper storey with plated front and a light slit
    b.box('panel',30,6,16,0,17.3,2,bev=.15,top='dark')
    b.plates(28,4.4,0,17.6,-6,seed=171,minp=1.6,glow='glowR')
    b.box('glowC',30.2,.14,.14,0,14.45,-6.02,bev=0)
    for x,z in ((-10,6),(-4,7)):b.ac(x,20.3,z,w=2.4)
    # rotating double-faced roof sign on a turntable
    b.cyl('gun',.8,.8,.6,-8,20.6,2,seg=12)
    sg=b.mover('sign',(-8,20.9,2))
    sg.cyl('steel',.25,.25,3.05,0,1.475,0,seg=8);sg.sign('arms',2.6,0,4.4,-.2,neon='glowR',depth=.4,two=True)
    # giant cannon replica: turret base, mantlet, barrel pitched up over the facade, muzzle brake, rings
    b.cyl('gun',2.6,2.8,1.2,8,20.9,3,seg=20);b.box('dark',3,2.4,3,8,22.6,3,bev=.12)
    p=math.radians(12);d=Vector((0,math.sin(p),-math.cos(p)));s0=Vector((8,22.6,2.2))
    c=s0+d*6.3;b.cyl('steel',.7,.7,12.6,c.x,c.y,c.z,rx=p-PI/2,seg=16)
    e=s0+d*12.2;b.box('gun',1.8,1.8,1.0,e.x,e.y,e.z,rx=p,bev=.08)
    for t in (3.5,6.5,9.5):q=s0+d*t;b.torus('glowR',.74,.1,q.x,q.y,q.z,rx=p-PI/2,seg=16,sides=4)
    for x in (-20,20):b.lamp(x,.3,-16,h=6.5,ry=PI)
    for x in (-8,4):b.box('red',.6,1,.6,x,.8,-16.5,bev=.06)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
