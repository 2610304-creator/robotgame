# 18 데이터 센터: server hall with rows of racks inside behind tall front windows, roof cooling fans, transformer yard, signs
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random as _r
def build():
    b=Bld('b18');R=_r.Random(18)
    b.box('conc',80,.3,48,6,.15,-2,bev=0)
    # server hall: one 18 m storey, rows of racks inside seen through the front windows, a door for the technicians
    b.house(60,36,0,.3,4,floors=1,FL=18,m='gun',doors=(('f',-24),),sides='f',use='data',seed=181,trim=None,parapet=True,sill=3.5,wh=8.0)
    for sx in (-1,1):
        b.box('glowG',.2,17.4,.2,sx*30.95,9.3,-14.95,bev=0)
        b.plates(34,15,sx*30,9.5,4,ry=-sx*PI/2,seed=180+sx,minp=2.2,glow='glowG')
    for z in (2.0,10.0,18.0):
        for k in range(12):b.furn('rack',-24.2+k*4.4,.6,z-1.3,rnd=R)
    b.box('steel',56,.3,1.2,0,16.4,10,bev=0);b.box('steel',56,.3,1.2,0,16.4,2,bev=0)
    for x in range(-26,27,8):
        for z in (2,10):b.box('steel',.2,1.75,.2,x,17.425,z,bev=0)
    # signs
    b.sign('data',3,0,15.6,-14.35,neon='glowG',depth=.35)
    b.blade('data_v',12,28.4,9,-14,out=.6,neon='glowG')
    # roof: six cooling fan units with spinning blades and guards
    k=0
    for x in (-20,-4,12):
        for z in (0,14):
            b.box('steel',8,2,8,x,20.0,z,bev=.12)
            b.cyl('dark',3.2,3.2,.1,x,21.02,z,seg=24);b.torus('gun',3.3,.18,x,21.1,z,seg=24,sides=6)
            for a in (0,PI/2):b.box('steel',6.8,.1,.1,x,21.55,z,ry=a+PI/4,bev=0)
            for j in range(4):a=PI/4+j*PI/2;b.box('steel',.2,.6,.2,x+math.cos(a)*3.3,21.3,z+math.sin(a)*3.3,bev=0)
            f=b.mover('fan%d'%k,(x,21.1,z));k+=1
            f.cyl('gun',.5,.5,.4,0,.15,0,seg=12)
            for j in range(5):
                with f.at((0,.15,0),ry=j*TAU/5):f.box('panel',2.6,.06,.7,1.7,0,0,rx=.35,bev=0)
    b.tube('steel',[(28,19.8,-6),(28,19.8,18)],.5,8);b.tube('steel',[(26.6,19.8,-6),(26.6,19.8,18)],.5,8)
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
