# 16 냉각탑: 72 m hyperbolic shell (concrete outside, soot inside) on 48 raked V legs, glowing cold-water basin, neon meridians, pump house with pipes
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
YB=8;YT=72;T=.6
def r(y):return 18*math.sqrt(1+((y-52)/36.9)**2)
def build():
    b=Bld('b16')
    ys=[YB+k*4 for k in range(17)]
    b.lathe('conc',[(r(y),y) for y in ys]+[(r(YT)-T,YT)],seg=48,caps=False)
    b.lathe('dark',[(r(y)-T,y) for y in reversed(ys)]+[(r(YB),YB)],seg=48,caps=False)
    # stiffener rings, neon band, rim lights, neon meridians
    for y in (20,36,60):b.torus('steel',r(y)+.05,.25,0,y,0,seg=64,sides=6)
    b.torus('glowC',r(66)+.1,.3,0,66,0,seg=64,sides=6);b.torus('glowM',r(69.5)+.06,.18,0,69.5,0,seg=64,sides=6)
    for k in range(8):
        a=k/8*TAU+PI/16;b.cyl('glowR',.3,.3,.5,math.cos(a)*(r(YT)-T/2),YT+.2,math.sin(a)*(r(YT)-T/2),seg=8)
        b.tube('glowM',[(math.cos(a)*(r(y)+.06),y,math.sin(a)*(r(y)+.06)) for y in range(12,65,4)],.12,6)
    # raked V legs on footings
    for k in range(24):
        a=k/24*TAU;c,s=math.cos(a),math.sin(a)
        b.box('conc',2,.6,2,c*28.6,.3,s*28.6,ry=-a,bev=.08)
        for d in (-1,1):
            a2=a+d*math.radians(3.75);rt=r(YB+.2)-T/2
            b.beam('conc',(c*28.6,.3,s*28.6),(math.cos(a2)*rt,YB+.35,math.sin(a2)*rt),.9)
    # cold-water basin: wall, glowing water, light ring
    b.lathe('conc',[(30.8,0),(30.8,2),(30,2),(30,0)],seg=64,caps=False)
    b.cyl('blue',30.02,30.02,.3,0,.25,0,seg=64);b.torus('glowC',29.95,.12,0,.42,0,seg=64,sides=4)
    for k in range(6):
        a=k/6*TAU+PI/12;b.cyl('glowC',2.4,2.4,.06,math.cos(a)*16,.42,math.sin(a)*16,seg=16)
    # pump house in front with pipes into the basin wall
    b.box('gun',26,10,10,0,5,-42,bev=.15,top='dark')
    b.plates(24,4.6,0,6.6,-47,seed=161,minp=1.8,glow='glowC')
    b.box('dark',4,3.4,.3,0,1.7,-47.1,bev=0);b.box('glowW',3.4,2.8,.06,0,1.7,-47.27,bev=0)
    b.sign('cool',2.4,0,10.4,-47.35,neon='glowC',depth=.35)
    for sx in (-1,1):
        b.tube('steel',[(sx*3.5,1.0,-37.05),(sx*3.5,1.0,-29.9)],.7,12)
        b.torus('steel',.72,.12,sx*3.5,1.0,-33.5,rx=PI/2,seg=16,sides=4)
        b.ac(sx*8,10,-42,w=2.8)
    b.cyl('steel',.9,.9,6,0,12.95,-40,seg=12);b.torus('glowR',.92,.1,0,15.6,-40,seg=12,sides=4)
    for x in (-20,20):b.lamp(x,0,-50,h=7,ry=PI)
    b.meta={'steam':[0,YT,0,r(YT)*.8]};return b
if __name__=='__main__':
    reset();export(build())
