# 21 에너지 분수 광장: three walkable basin tiers with glowing water, crystal-and-brass helix sculpture, energy jets, benches, lamps, sign monolith
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b21');J=[]
    b.cyl('conc',42,42,.3,0,.15,0,seg=64)
    for k in range(16):
        a=k/16*TAU+PI/16;b.box('glowC',13,.06,.3,math.cos(a)*33.5,.3,math.sin(a)*33.5,ry=-a,bev=0)
    # tier 1: outer basin wall, water, under-rim light, nozzles
    b.lathe('conc',[(27,.25),(27,.9),(26,.9),(26,.25)],seg=64,caps=False)
    b.cyl('blue',26.02,26.02,.5,0,.5,0,seg=64);b.torus('glowC',25.98,.1,0,.75,0,seg=64,sides=4)
    for k in range(12):
        a=k/12*TAU;x=math.cos(a)*21;z=math.sin(a)*21
        b.cyl('steel',.3,.35,.3,x,.85,z,seg=8);b.torus('glowA',.4,.06,x,.76,z,seg=10,sides=4);J.append([x,1.0,z,2.6,.3,k*.7])
    # tier 2 drum and basin
    b.cyl('gun',16,16,.7,0,1.0,0,seg=48)
    b.lathe('conc',[(16,1.3),(16,1.9),(15.4,1.9),(15.4,1.3)],seg=48,caps=False)
    b.cyl('blue',15.42,15.42,.4,0,1.53,0,seg=48);b.torus('glowC',15.38,.08,0,1.73,0,seg=48,sides=4)
    for k in range(8):
        a=k/8*TAU+PI/8;x=math.cos(a)*11;z=math.sin(a)*11
        b.cyl('steel',.3,.35,.3,x,1.83,z,seg=8);b.torus('glowA',.4,.06,x,1.74,z,seg=10,sides=4);J.append([x,1.98,z,4.2,.35,k*1.1])
    # tier 3 drum and basin
    b.cyl('gun',8,8,.7,0,1.95,0,seg=32)
    b.lathe('conc',[(8,2.25),(8,2.85),(7.4,2.85),(7.4,2.25)],seg=32,caps=False)
    b.cyl('blue',7.42,7.42,.4,0,2.53,0,seg=32);b.torus('glowC',7.38,.08,0,2.73,0,seg=32,sides=4)
    # sculpture: base, crystal column, brass helices, crown ring
    b.lathe('gun',[(3,0),(3,.6),(2.2,1.0),(1.6,1.6),(1.6,2.0)],0,2.7,0,seg=24)
    b.lathe('glowC',[(1.0,0),(1.2,4),(.9,10),(.01,12)],0,4.6,0,seg=6)
    for k in range(3):
        P=[]
        for j in range(25):
            t=j/24;y=4.4+t*11.0;r=1.4+1.4*math.sin(t*PI)-.2*t;a=k*TAU/3+t*TAU*.9
            P.append((math.cos(a)*r,y,math.sin(a)*r))
        b.tube('brass',P,.16,6)
        a=k*TAU/3+TAU*.9;b.box('brass',.5,.5,.5,math.cos(a)*1.2,15.4,math.sin(a)*1.2,ry=-a,bev=0)
    b.torus('brass',1.2,.18,0,15.4,0,seg=24,sides=6);b.torus('glowM',1.2,.08,0,15.62,0,seg=24,sides=4)
    for k in range(6):
        a=k/6*TAU;x=math.cos(a)*5.2;z=math.sin(a)*5.2
        b.cyl('steel',.3,.35,.3,x,2.83,z,seg=8);J.append([x,2.98,z,3.0,.3,k*.9+.4])
    J.append([0,16.6,0,6.0,.6,0])
    # benches, planters, lamps, bollards
    for k in range(8):
        a=k/8*TAU;c,s=math.cos(a),math.sin(a)
        with b.at((c*30.5,.3,s*30.5),ry=-(a+PI/2)):
            b.box('conc',4,.4,1.2,0,.75,0,bev=.08)
            for dx in (-1.4,1.4):b.box('gun',.4,.6,1.0,dx,.27,0,bev=0)
            b.box('glowC',3.6,.06,.06,0,.53,-.62,bev=0)
        a2=a+PI/8;c2,s2=math.cos(a2),math.sin(a2)
        b.lamp(c2*34,.3,s2*34,h=7,ry=PI/2-a2,arm=2.2)
    for k in range(16):
        a=k/16*TAU;b.cyl('gun',.3,.35,1.0,math.cos(a)*38.5,.8,math.sin(a)*38.5,seg=8);b.cyl('glowA',.32,.32,.15,math.cos(a)*38.5,1.32,math.sin(a)*38.5,seg=8)
    # sign monolith at the front edge
    b.box('gun',12,4.2,1.2,0,2.4,-36.5,bev=.1);b.sign('plaza',2.2,0,2.6,-37.47,neon='glowC',depth=.35)
    b.meta={'jets':J};return b
if __name__=='__main__':
    reset();export(build())
