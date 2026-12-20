# 26 원형 경기장: an octagonal arena; twelve tiers of robot-sized seat steps round a sunk floor, open at the front, a stepped
# central dais with an obelisk, two tall angled pylons behind and lights on the top rim
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def octv(r,i):a=PI/8+i*PI/4-PI/2;rr=r/math.cos(PI/8);return (rr*math.cos(a),rr*math.sin(a))
def build():
    b=Bld('b26');R0,SD,SR,N=30,2.5,1.25,12
    b.box('conc',2*(R0+SD*N)+14,.3,2*(R0+SD*N)+14,0,.15,0,bev=0)
    b.prism('panel',[octv(R0,i) for i in range(8)],.3,.6,top='brass')
    for k in range(N):
        r0,r1=R0+SD*k,R0+SD*(k+1)
        for i in range(8):
            if i==7:continue  # front opening (the side facing -z)
            b.prism('gun' if k%2 else 'dark',[octv(r0,i),octv(r0,i+1),octv(r1,i+1),octv(r1,i)],.3,.3+SR*(k+1))
            if k%4==0:
                p0,p1=octv(r0+.05,i),octv(r0+.05,i+1);b.beam('glowR',(p0[0],.3+SR*(k+1)-.15,p0[1]),(p1[0],.3+SR*(k+1)-.15,p1[1]),.25,.25)
    # dais and obelisk
    b.prism('dark',[octv(12,i) for i in range(8)],.6,2.6);b.prism('brass',[octv(8.5,i) for i in range(8)],2.6,4.6)
    b.box('gun',4,22,4,0,15.6,0,bev=.1);b.box('steel',2.4,10,2.4,0,31.6,0,bev=.08);b.box('glowA',.4,30,4.1,0,19.6,0,bev=0)
    b.box('chrome',1.2,3,1.2,0,38.1,0,ry=PI/4,bev=0)
    # two tall angled pylons behind the back tiers
    RO=R0+SD*N
    for sx in (-1,1):
        x=sx*(RO-6);z=RO-2
        b.box('red',7,64,7,x,32.3,z,bev=.15);b.box('brass',7.4,1.2,7.4,x,20,z,bev=0);b.box('glowA',.4,50,.4,x-sx*3.6,30,z-3.6,bev=0)
        b.beam('red',(x,62,z),(x-sx*16,78,z-10),5,5);b.beam('brass',(x-sx*15,77,z-9.4),(x-sx*24,80,z-14),3,3)
    for i in range(8):
        if i in (7,0):continue
        p=octv(RO-1.5,i);b.lamp(p[0],.3+SR*N,p[1],h=7,ry=math.atan2(p[0],p[1]))
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
