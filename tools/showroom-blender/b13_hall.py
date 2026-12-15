# 13 거대 시청: stepped plinth and grand stair, brass-capped colonnade, attic sign, 200 m civic tower with clock crown and spire, two window wings, sky bridges
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b13')
    # plinth, grand stair with cheeks, edge lights
    b.box('conc',110,3,80,0,1.5,0,bev=.15)
    b.stairs(44,.5,1.2,6,0,0,-47.1)
    for sx in (-1,1):
        b.box('gun',2,3.4,7.3,sx*22.9,1.7,-43.55,bev=.1);b.box('glowA',1.2,1.2,1.2,sx*22.9,3.95,-46.4,bev=.08)
        b.box('glowC',31.1,.12,.12,sx*39.45,2.9,-40.04,bev=0)
    # main hall: plated facade around the great door
    b.box('gun',76,24,36,0,15,6,bev=.3,top='dark')
    for sx in (-1,1):b.plates(32,20,sx*22,13,-12,seed=130+sx,minp=2.2,glow='glowC')
    b.box('dark',12,14,.4,0,10,-12.1,bev=0);b.box('glowA',10,12,.08,0,10,-12.33,bev=0)
    # colonnade, entablature, attic with sign, banners
    for k in range(12):
        x=-33+k*6
        b.lathe('steel',[(1.7,0),(1.7,.6),(1.3,1.0),(1.1,18.0),(1.5,18.6),(1.5,19.0)],x,3,-18,seg=16)
        b.box('brass',3.2,1.05,3.2,x,22.5,-18,bev=.08)
        b.torus('glowA',1.33,.12,x,4.2,-18,seg=16,sides=4);b.torus('glowA',1.15,.12,x,20,-18,seg=16,sides=4)
    b.box('gun',78,3,8.1,0,24.5,-15.95,bev=.15);b.box('glowC',76,.3,.1,0,23.4,-20.04,bev=0)
    b.box('gun',40,8,4.1,0,29.95,-13.95,bev=.12)
    b.sign('hall',4,0,30,-16.35,neon='glowA',depth=.35)
    for x in (-24,-12,12,24):
        b.box('red',3,9.5,.1,x,18.45,-20.04,bev=0);b.box('glowC',.3,8.6,.04,x,18.45,-20.105,bev=0)
    # wings with lit windows, roof caps, antennas, blade signs
    for sx in (-1,1):
        x=sx*46.2
        b.windows(17,60,30,x,3,6,m='conc')
        b.box('gun',17.8,1,30.8,x,63.45,6,bev=.1);b.antenna(x,63.95,14,12)
        b.blade('hall_v',14,x,33,-9,out=1.2,neon='glowA')
        b.box('gun',23.9,4,6,sx*25.85,50,10,bev=.1);b.box('glowW',23.4,.8,6.08,sx*25.85,50.4,10,bev=0)
    # civic tower: two window shafts, corner neon, side fins, clock crown, spire, mast
    b.windows(28,90,22,0,26.9,12,m='conc')
    b.windows(22,50,17,0,116.8,12,m='conc')
    for sx in (-1,1):
        b.box('glowM',.2,88,.2,sx*14.15,72,.85,bev=0)
        for z in (4,20):b.box('gun',1.2,85,.8,sx*14.8,69.4,z,bev=.1);b.box('glowC',.1,80,.2,sx*15.42,69.4,z,bev=0)
    b.box('gun',18,14,14,0,173.75,12,bev=.2)
    b.cyl('dark',5.4,5.4,.3,0,174,4.9,rx=PI/2,seg=32);b.torus('glowA',5.6,.35,0,174,4.9,rx=PI/2,seg=40,sides=6)
    for k in range(12):
        a=k/12*TAU;b.box('glowW',.3 if k%3 else .5,1.0 if k%3 else 1.5,.1,math.sin(a)*4.6,174+math.cos(a)*4.6,4.72,rz=-a,bev=0)
    b.cyl('gun',.5,.5,.5,0,174,4.6,rx=PI/2,seg=12)
    h=b.mover('hour',(0,174,4.6));h.box('glowC',.5,3.2,.15,0,1.5,-.0,bev=0)
    m=b.mover('minute',(0,174,4.6));m.box('glowA',.35,4.4,.15,0,2.1,-.16,bev=0)
    b.hull('gun',[(sx*9,180.7,z) for sx in (-1,1) for z in (5,19)]+[(0,198,12)])
    for sx in (-1,1):
        for z in (5,19):b.tube('glowA',[(sx*9,180.75,z),(0,198,12)],.15,6)
    b.cyl('steel',.3,.6,17,0,205.5,12,seg=8)
    for y in (200,204,208):b.box('steel',2.4-(y-200)*.15,.1,.1,0,y,12,ry=(y-200)*.3,bev=0)
    bc=b.mover('beacon',(0,214.35,12));bc.cyl('glowR',.6,.6,.8,0,0,0,seg=12)
    # hall roof plant
    for x,z in ((-28,0),(-28,14),(28,0),(28,14),(-22,20),(22,20)):b.ac(x,27,z,w=3.0)
    for sx in (-1,1):b.lamp(sx*30,0,-50,h=8,ry=PI)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
