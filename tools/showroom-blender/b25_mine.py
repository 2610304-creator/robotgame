# 25 에너지 채굴장: a tall open-fronted hall; a raised machine deck with pistons feeds a glowing tube into two glass tanks,
# a big framed screen on the back wall, four rail tracks with ore carts heaped with glowing crystals, lamps and hazard lines
import sys,os,random;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b25');R=random.Random(251)
    W,D,H=72,52,34
    b.box('conc',W+6,.3,D+6,0,.15,0,bev=0)
    b.box('dark',W,H,1.5,0,.3+H/2,D/2-.75,bev=0)
    for sx in (-1,1):b.box('dark',1.5,H,D,sx*(W/2-.75),.3+H/2,0,bev=0)
    b.box('gun',W,1.6,D,0,.3+H+.8,0,bev=0)
    # front portal frame and ribs on the walls
    b.box('gun',W+2,4,3,0,H-1.7,-D/2+1.5,bev=.1);b.box('glowA',W-4,.3,.3,0,H-3.85,-D/2+.1,bev=0)
    for sx in (-1,1):b.box('gun',3,H,3,sx*(W/2+.5),.3+H/2,-D/2+1.5,bev=.1)
    for i in range(-3,4):b.box('steel',1.2,H-2,1,i*10,.3+H/2-1,D/2-2,bev=.05)
    for x in (-24,-8,8,24):
        for z in (-12,8):b.box('glowW',6,.2,1.4,x,.3+H-.15,z,bev=0)
    # machine deck on the left: platform, rails, piston stack
    b.box('panel',24,1,14,-23,12,D/2-9,bev=.05)
    for x in (-33,-13):b.box('gun',1.2,11.5,1.2,x,6.05,D/2-15.5,bev=0)
    b.rail((-35,12.5,D/2-16),(-11,12.5,D/2-16),h=3)
    for k in range(3):
        yy=15+k*3.2;b.cyl('dark',1.3,1.3,10,-23,yy,D/2-5,rz=PI/2,seg=12)
        for x in (-27,-19):b.cyl('glowC',1.45,1.45,.4,x,yy,D/2-5,rz=PI/2,seg=12)
    # glowing tube to the two tanks
    b.cyl('glass',2.0,2.0,30,-2,22,D/2-8,rz=PI/2,seg=14);b.cyl('glowC',1.4,1.4,30,-2,22,D/2-8,rz=PI/2,seg=12)
    for x in (-14,-6,2,10):b.cyl('steel',2.3,2.3,.8,x,22,D/2-8,rz=PI/2,seg=14)
    for x in (-2,10):
        b.cyl('gun',5,5.4,2,x,1.3,D/2-8,seg=20);b.cyl('glass',4.2,4.2,12,x,8.3,D/2-8,seg=20);b.cyl('glowC',3.6,3.6,9,x,6.8,D/2-8,seg=18)
        b.cyl('gun',4.6,4.6,2,x,15.3,D/2-8,seg=20);b.cyl('steel',.8,.8,5.5,x,19.05,D/2-8,seg=10)
        for a in range(4):b.box('glowC',.3,.3,.3,x+5.1*math.cos(a*PI/2+.4),1.3,D/2-8+5.1*math.sin(a*PI/2+.4),bev=0)
    # screen on the back wall, right
    b.box('gun',22,14,1.2,23,17,D/2-2.1,bev=.15);b.box('holo',19.5,11.5,.3,23,17,D/2-2.8,bev=0)
    # rail tracks and ore carts
    for tx in (-21,-7,7,21):
        for sx in (-1,1):b.box('steel',.4,.4,40,tx+sx*1.5,.5,-6,bev=0)
        for z in range(-25,14,3):b.box('dark',4.2,.2,.8,tx,.4,z,bev=0)
        for cz in (-18,-8,2):
            with b.at((tx,0,cz)):
                b.box('dark',5,.5,7,0,1.6,0,bev=.05)
                for sx in (-1,1):b.box('gun',.4,2.6,7,sx*2.3,3.15,0,bev=.03)
                for sz in (-1,1):b.box('gun',4.2,2.6,.4,0,3.15,sz*3.3,bev=.03)
                for sx in (-1,1):
                    for sz in (-1,1):b.cyl('gun',.7,.7,.5,sx*1.5,1.4,sz*2.4,rz=PI/2,seg=10)
                for q in range(8):
                    s=R.uniform(.9,1.7);b.box('glowC' if q%3 else 'blue',s,s,s,R.uniform(-1.4,1.4),R.uniform(2.6,3.9),R.uniform(-2.4,2.4),ry=R.uniform(0,PI),rx=R.uniform(0,PI),rz=R.uniform(0,PI),bev=0)
    for x in (-31,31):
        for z in (-16,2):b.lamp(x,.3,z,h=9,ry=PI/2 if x<0 else -PI/2)
    for i in range(12):b.box('glowA',2.2,.06,.8,-W/2+5+i*5.6,.33,-D/2+3,ry=.5,bev=0)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
