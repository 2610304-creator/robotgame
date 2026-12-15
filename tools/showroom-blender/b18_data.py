# 18 데이터 센터: windowless server block, glazed rack gallery out front with blinking racks, roof cooling fans, transformer yard, signs
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random as _r
def build():
    b=Bld('b18');R=_r.Random(18)
    b.box('conc',80,.3,48,6,.15,-2,bev=0)
    b.box('gun',60,18,36,0,9.3,4,bev=.25,top='dark')
    for sx in (-1,1):
        b.box('glowG',.2,17.4,.2,sx*29.95,9.3,-13.95,bev=0)
        b.plates(34,15,sx*30,9.5,4,ry=-sx*PI/2,seed=180+sx,minp=2.2,glow='glowG')
    # gallery: floor, ceiling, glass, mullions, racks, cable tray, lights
    b.box('dark',50,.6,6.4,0,.6,-17,bev=0)
    b.box('gun',50.4,.8,6.6,0,12.4,-17,bev=.08)
    b.box('glass',50,11.2,.08,0,6.45,-20.1,bev=0)
    for sx in (-1,1):b.box('glass',.08,11.2,6.2,sx*25.0,6.45,-17,bev=0)
    for k in range(9):b.box('steel',.3,11.2,.3,-25+k*6.25,6.5,-20.1,bev=0)
    for sx in (-1,1):b.box('steel',.3,11.2,.3,sx*25,6.5,-14.1,bev=0)
    b.box('glowC',48,.06,.2,0,.92,-19.4,bev=0)
    for k in range(16):
        x=-22.5+k*3
        b.box('dark',2.2,8,1.2,x,4.88,-16.5,bev=.04)
        for y in range(12):b.box('gun',2.0,.08,.06,x,1.3+y*.62,-17.12,bev=0)
        b.box('glowG' if k%3 else 'glowC',.1,7.6,.06,x-.95,4.88,-17.12,bev=0)
        b.box('steel',.2,1.25,.2,x,11.4,-16.5,bev=0)
    b.box('steel',48,.3,.8,0,10.7,-16.5,bev=0)
    for k in range(4):
        q=b.mover('led%d'%k,(0,4.88,-17.11))
        for j in range(60):
            rk=R.randrange(16);x=-22.5+rk*3-.7+R.random()*1.4;y=-3.58+R.randrange(12)*.62+.31
            q.box('glowG' if R.random()<.6 else ('glowC' if R.random()<.7 else 'glowR'),.16,.16,.04,x,y,0,bev=0)
    # signs
    b.sign('data',3,0,15.4,-14.35,neon='glowG',depth=.35)
    b.blade('data_v',12,28.6,9,-14,out=.6,neon='glowG')
    b.box('dark',3,4.4,.3,-27.6,2.5,-14.1,bev=0);b.box('glowW',2.6,4,.06,-27.6,2.5,-14.27,bev=0)
    # roof: six cooling fan units with spinning blades and guards
    k=0
    for x in (-20,-4,12):
        for z in (0,14):
            b.box('steel',8,2,8,x,19.3,z,bev=.12)
            b.cyl('dark',3.2,3.2,.1,x,20.32,z,seg=24);b.torus('gun',3.3,.18,x,20.4,z,seg=24,sides=6)
            for a in (0,PI/2):b.box('steel',6.8,.1,.1,x,20.85,z,ry=a+PI/4,bev=0)
            for j in range(4):a=PI/4+j*PI/2;b.box('steel',.2,.6,.2,x+math.cos(a)*3.3,20.6,z+math.sin(a)*3.3,bev=0)
            f=b.mover('fan%d'%k,(x,20.4,z));k+=1
            f.cyl('gun',.5,.5,.4,0,.15,0,seg=12)
            for j in range(5):
                with f.at((0,.15,0),ry=j*TAU/5):f.box('panel',2.6,.06,.7,1.7,0,0,rx=.35,bev=0)
    b.tube('steel',[(28,18.6,-6),(28,18.6,18)],.5,8);b.tube('steel',[(26.6,18.6,-6),(26.6,18.6,18)],.5,8)
    # transformer yard with cable trunks into the block
    for z in (-6,8):
        b.box('gun',6,5,5,40,2.8,z,bev=.12)
        for k in range(7):
            for sz in (-1,1):b.box('steel',.12,4.2,.9,37.6+k*.8,2.8,z+sz*2.85,bev=0)
        b.box('glowA',.1,.5,2,43.05,3.5,z,bev=0)
        for dz in (-1.2,0,1.2):b.cyl('brass',.25,.3,1.4,41,5.95,z+dz,seg=8)
        b.beam('dark',(37.1,4.6,z),(29.9,4.6,z),.8,.8)
    for x in (-24,20,44):b.lamp(x,.3,-24,h=7,ry=PI)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
