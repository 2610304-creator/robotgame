# 17 무기 상점: armoured two-storey shop a robot walks into, cannons and blades on display behind the windows, awning, rotating roof sign, giant cannon replica on the roof, posters
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b17')
    b.box('conc',44,.3,30,0,.15,-3,bev=0)
    # two robot storeys: weapon displays behind the ground-floor windows, stock shelves upstairs, one door
    b.house(36,20,0,.3,0,floors=2,FL=12,m='gun',doors=(('f',14),),sides='fb',use='arms',uses=['arms','shop'],seed=171,trim='glowR',parapet=False,pitch=6.4)
    b.box('red',36.2,1,.4,0,24.8,-10.2,bev=.05)
    # awning over the display windows, signs, posters on the blank side walls
    b.box('red',28,.3,3.7,-3,10.9,-11.85,bev=.04);b.box('glowR',28,.12,.12,-3,10.82,-13.72,bev=0)
    b.sign('arms',3,-3,13.4,-10.35,neon='glowR',depth=.35)
    b.blade('arms_v',9,-17.0,13,-10,out=.6,neon='glowA')
    b.sign('ad_robo',9,18.35,9.5,2,ry=-PI/2,depth=.35);b.sign('ad_eye',9,-18.35,9.5,2,ry=PI/2,depth=.35)
    for x,z in ((-10,6),(-4,7)):b.ac(x,25.3,z,w=2.4)
    # rotating double-faced roof sign on a turntable
    b.cyl('gun',.8,.8,.6,-8,25.6,2,seg=12)
    sg=b.mover('sign',(-8,25.9,2))
    sg.cyl('steel',.25,.25,3.05,0,1.475,0,seg=8);sg.sign('arms',2.6,0,4.4,-.2,neon='glowR',depth=.4,two=True)
    # giant cannon replica: turret base, mantlet, barrel pitched up over the facade, muzzle brake, rings
    b.cyl('gun',2.6,2.8,1.2,8,25.9,3,seg=20);b.box('dark',3,2.4,3,8,27.6,3,bev=.12)
    p=math.radians(12);d=Vector((0,math.sin(p),-math.cos(p)));s0=Vector((8,27.6,2.2))
    c=s0+d*6.3;b.cyl('steel',.7,.7,12.6,c.x,c.y,c.z,rx=p-PI/2,seg=16)
    e=s0+d*12.2;b.box('gun',1.8,1.8,1.0,e.x,e.y,e.z,rx=p,bev=.08)
    for t in (3.5,6.5,9.5):q=s0+d*t;b.torus('glowR',.74,.1,q.x,q.y,q.z,rx=p-PI/2,seg=16,sides=4)
    for x in (-20,20):b.lamp(x,.3,-17,h=9,ry=PI)
    for x in (-8,4):b.box('red',.6,1,.6,x,.8,-16.5,bev=.06)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
