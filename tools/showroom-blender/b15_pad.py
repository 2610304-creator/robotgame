# 15 착륙장: 60 m hex pad on six raked legs and a core, edge and guidance lights, control tower with glass cab and bridge, hovering dropship
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
R=30;Y0=20.0;Y1=21.6;AP=R*math.cos(PI/6)
def hexp(r):return [(r*math.cos(PI/6+k*PI/3),r*math.sin(PI/6+k*PI/3)) for k in range(6)]
def tang(th):return -(th+PI/2)
def ship(q):
    S=[(-2.4,-1.2),(2.4,-1.2),(3,0),(2.4,1.4),(-2.4,1.4),(-3,0)]
    q.hull('gun',[(x,y,z) for x,y in S for z in (-7,7)])
    q.hull('gun',[(x,y,-7) for x,y in S]+[(x*.38,y*.5-.2,-12) for x,y in S])
    q.hull('gun',[(x,y,7) for x,y in S]+[(x*.6,y*.6+.2,10) for x,y in S])
    n=Vector((0,5,-.9)).normalized();P=[]
    for t in (.15,.7):
        z=-7-5*t;y=1.4-t*.9;hw=2.4-1.5*t-.35
        for sx in (-1,1):p=Vector((sx*hw,y,z));P+=[p-n*.03,p+n*.06]
    q.hull('glass',P)
    for sx in (-1,1):
        q.box('red',.08,.3,13,sx*2.97,0,0,bev=0)
        q.box('glowC',.06,.12,10,sx*2.67,.8,0,bev=0)
        q.box('panel',8,.4,4,sx*5.2,-.2,1,bev=.05)
        q.cyl('steel',1.3,1.3,5,sx*8.6,0,1,rx=PI/2,seg=16);q.cyl('glowC',1.0,1.0,.1,sx*8.6,0,3.52,rx=PI/2,seg=16)
        q.cyl('glowC',1.2,1.2,.06,sx*5.4,-.41,1,seg=16)
        q.hull('panel',[p for dx in (-.15,.15) for p in ((sx*(1.4+dx),1.3,5),(sx*(1.4+dx),1.0,9.4),(sx*(2.6+dx),3.6,9.6),(sx*(2.6+dx),3.6,8.0))])
        q.box('steel',.3,.3,10,sx*2,-2.2,0,bev=0)
        for z in (-3,3):q.beam('steel',(sx*1.9,-1.1,z),(sx*2,-2.2,z),.24)
    q.box('glowR',3,.6,.08,0,.3,10.0,bev=0)
def build():
    b=Bld('b15')
    b.prism('conc',hexp(36),0,.3);b.box('conc',14,.3,14,48,.15,0,bev=0)
    # deck, top markings, edge lights, side light strips
    b.prism('dark',hexp(R),Y0,Y1)
    b.torus('glowA',12,.2,0,Y1,0,seg=48,sides=6)
    for sx in (-1,1):b.box('glowW',1,.06,8,sx*2.5,Y1+.02,0,bev=0)
    b.box('glowW',4,.06,1,0,Y1+.02,0,bev=0)
    for k,z in enumerate((-24,-20.5,-17)):
        for sx in (-1,1):b.box('glowA',3,.06,.5,sx*1.05,Y1+.02,z,ry=sx*.7,bev=0)
    for k in range(6):
        th=k*PI/3;c,s=math.cos(th),math.sin(th)
        for j in range(6):
            t=(j-2.5)/6*26;x=c*25.2-s*t;z=s*25.2+c*t
            b.cyl('glowR' if j%2 else 'glowW',.25,.25,.3,x,Y1+.13,z,seg=8)
        if k==0:
            for o in (-8.05,8.05):b.box('glowC',11.9,.2,.1,c*(AP+.03)-s*o,20.8,s*(AP+.03)+c*o,ry=tang(th),bev=0)
        else:b.box('glowC',28,.2,.1,c*(AP+.03),20.8,s*(AP+.03),ry=tang(th),bev=0)
    # underside: radial girders, raked legs with feet, tie ring, core shaft
    for k in range(6):
        a=PI/6+k*PI/3;c,s=math.cos(a),math.sin(a)
        b.beam('gun',(0,19.4,0),(c*28.5,19.4,s*28.5),1.0,1.4)
        b.beam('steel',(c*24,-.2,s*24),(c*17,20.1,s*17),1.6)
        b.box('conc',3.4,.8,3.4,c*24.3,.4,s*24.3,ry=-a,bev=.1)
    b.torus('gun',24-7*8/20.3,.35,0,8,0,seg=48,sides=6)
    b.cyl('conc',4.5,4.5,20.05,0,10.025,0,seg=20)
    for k in range(4):
        a=k*PI/2+PI/4;b.box('glowC',.3,16,.1,math.cos(a)*4.47,10,math.sin(a)*4.47,ry=tang(a),bev=0)
    # control tower, bridge, glass cab with interior, roof radar
    b.box('gun',8,30,8,48,15,0,bev=.15)
    b.plates(7,24,48,13,-4,seed=151,minp=1.8,glow='glowA')
    b.sign('pad',2.4,48,27,-4.35,neon='glowA',depth=.35)
    b.box('gun',18.2,1.2,4,35,21.0,0,bev=.06)
    for sz in (-1,1):b.rail((26.2,21.55,sz*1.8),(43.8,21.55,sz*1.8),h=1.1)
    b.box('dark',.2,3,2.4,43.95,23.05,0,bev=0)
    b.hull('glass',[(48+x*4.5,29.95,z*4.5) for x in (-1,1) for z in (-1,1)]+[(48+x*6,35.5,z*6) for x in (-1,1) for z in (-1,1)])
    for x in (-1,1):
        for z in (-1,1):b.tube('steel',[(48+x*4.5,29.95,z*4.5),(48+x*6,35.55,z*6)],.14,6)
    b.box('dark',6,1,1.2,48,30.5,-3.0,bev=0);b.box('glowW',8,.1,8,48,35.42,0,bev=0)
    b.box('gun',12.6,.8,12.6,48,35.85,0,bev=.1);b.antenna(51,36.25,3,6)
    b.cyl('gun',.6,.8,1.2,45,36.82,-3,seg=10)
    rd=b.mover('radar',(45,37.42,-3));rd.box('steel',4,1.2,.3,0,.55,0,bev=.05);rd.box('glowC',3.6,.1,.08,0,.55,-.17,bev=0)
    for x,z in ((40,12),(56,8)):b.tank(x,0,z,r=2.0,h=3.0)
    b.lamp(40,0,-10,h=7,ry=PI)
    sh=b.mover('ship',(0,30,0));ship(sh)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
