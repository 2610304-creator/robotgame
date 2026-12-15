# 14 홀로그램 광고탑: 80 m tapered mast on a finned plinth, two counter-rotating rings of hologram posters on arms, crown deck with emitter and light pillar
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
Y0=1.2
def mr(y):
    t=y-Y0
    return 2.6-(t-2)/76*1.0
def ring(b,name,y,ids,a0):
    q=b.mover(name,(0,y,0));rc=mr(y)+.2
    q.cyl('gun',rc,rc,1.6,0,0,0,seg=20);q.torus('glowC',rc+.02,.1,0,0,0,seg=20,sides=4)
    for k,id in enumerate(ids):
        a=a0+k*TAU/3
        with q.at((0,0,0),ry=-a+PI/2):
            # local: radial outward is -z (the quad faces -z), panel plane at z=-7.6
            q.quad('holo',8,12,0,0,-7.6,uv=sign_uv(id),two=True)
            q.tube('steel',[(-4.15,-6.15,-7.6),(4.15,-6.15,-7.6),(4.15,6.15,-7.6),(-4.15,6.15,-7.6)],.12,6,caps=False,closed=True)
            for sy in (-1,1):
                q.beam('steel',(0,sy*.6,-(rc-.15)),(0,sy*6.15,-7.6),.3)
                q.box('glowM',3,.08,.08,0,sy*6.15,-7.7,bev=0)
def build():
    b=Bld('b14')
    b.cyl('conc',9,9.4,1.2,0,.6,0,seg=32);b.torus('glowM',9.02,.1,0,1.0,0,seg=48,sides=4)
    b.lathe('steel',[(3.2,0),(3.2,1),(2.6,2),(1.6,78),(2.0,79),(2.0,80)],0,Y0,0,seg=20)
    for y in (10,40,70):b.torus('glowA',mr(y)+.05,.15,0,y,0,seg=20,sides=4)
    # four buttress fins with lit edges
    for k in range(4):
        with b.at((0,0,0),ry=k*PI/2+PI/4):
            b.hull('gun',[(x,y,z) for x,y in ((2.0,1.15),(7.5,1.15),(7.5,2.2),(2.2,12)) for z in (-.4,.4)])
            b.tube('glowA',[(7.55,2.2,0),(2.25,12.05,0)],.1,6)
    # ground uplights
    for k in range(4):
        a=k*PI/2;x=math.cos(a)*11.5;z=math.sin(a)*11.5
        b.lathe('gun',[(1.0,0),(1.0,.4),(.8,.9),(.01,.9)],x,0,z,seg=12);b.cyl('glowW',.6,.6,.08,x,.9,z,seg=12)
    # hologram rings
    ring(b,'ring0',24,('holo1','holo2','holo3'),0)
    ring(b,'ring1',54,('holo3','holo1','holo2'),PI/3)
    # crown: bracket cone, deck, rail, emitter, light pillar, beacon
    b.lathe('steel',[(1.55,0),(4.6,4.25)],0,77,0,seg=20)
    b.cyl('gun',5,5,1,0,81.7,0,seg=24);b.torus('glowC',5.02,.08,0,81.7,0,seg=32,sides=4)
    for k in range(12):
        a=k/12*TAU;b.cyl('steel',.06,.06,1.2,math.cos(a)*4.7,82.75,math.sin(a)*4.7,seg=6)
    b.torus('steel',4.7,.06,0,83.35,0,seg=32,sides=6)
    b.lathe('gun',[(1.4,0),(2.2,.8),(1.0,1.2),(.01,1.2)],0,82.15,0,seg=16);b.cyl('glowC',.6,.6,.1,0,83.37,0,seg=12)
    b.cyl('glowC',.25,.25,14.6,0,90.7,0,seg=8)
    bc=b.mover('beacon',(0,98.25,0));bc.cyl('glowR',.5,.5,.6,0,0,0,seg=12)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
