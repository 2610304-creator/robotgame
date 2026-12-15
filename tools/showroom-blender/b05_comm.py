# 05 통신 첨탑: 170 m lattice mast on an equipment block - dish clusters on two platforms, rotating radar, neon rings, beacon
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def hw(y):return 14-11*(y-18)/132
def build():
    b=Bld('b05');R=random.Random(5)
    # equipment block
    b.box('panel',38,18,38,0,9,0,bev=.3,top='dark')
    b.plates(9,12,-10.5,8,-19,seed=51,minp=2.0,glow='glowC');b.plates(9,12,10.5,8,-19,seed=54,minp=2.0,glow='glowC');b.plates(30,12,-19,8,0,ry=PI/2,seed=52,minp=2.0,glow='glowM');b.plates(30,12,19,8,0,ry=-PI/2,seed=53,minp=2.0)
    b.box('dark',10,9,.6,0,4.5,-19.1,bev=0);b.box('glowC',9,.16,.16,0,9.1,-19.45)
    b.sign('comm_h',3.2,0,12.0,-19.52,neon='glowC',depth=.56)
    for x in (-12,12):b.ac(x,18,-10,w=3.0);b.ac(x,18,10,ry=PI/2,w=3.0)
    # lattice: four legs, rings every 12 m, X bracing
    lv=list(range(18,151,12))+[150]
    for sx in (-1,1):
        for sz in (-1,1):
            b.beam('gun',(sx*14,18,sz*14),(sx*3,150,sz*3),1.1);b.box('steel',3.4,1.6,3.4,sx*14,18.8,sz*14,bev=.15)
    for i in range(len(lv)-1):
        y0,y1=lv[i],lv[i+1];h0,h1=hw(y0),hw(y1)
        C0=[(h0,-h0),(h0,h0),(-h0,h0),(-h0,-h0)];C1=[(h1,-h1),(h1,h1),(-h1,h1),(-h1,-h1)]
        for k in range(4):
            a0,a1=C0[k],C0[(k+1)%4];c0,c1=C1[k],C1[(k+1)%4]
            b.beam('steel',(a0[0],y0,a0[1]),(a1[0],y0,a1[1]),.5)
            b.beam('steel',(a0[0],y0,a0[1]),(c1[0],y1,c1[1]),.32);b.beam('steel',(a1[0],y0,a1[1]),(c0[0],y1,c0[1]),.32)
    # neon along the two front legs
    for sx in (-1,1):b.beam('glowC',(sx*hw(24),24,-hw(24)-.6),(sx*hw(140),140,-hw(140)-.6),.14)
    # platform 1 (62 m): deck, rails, dish cluster
    for yp,ext,rings in ((62,7,'glowM'),(104,6,'glowC')):
        h=hw(yp)+ext;b.box('steel',2*h,.6,2*h,0,yp,0,bev=.1);b.box('dark',2*h+.4,.3,2*h+.4,0,yp-.4,0,bev=0)
        b.box(rings,2*h+.5,.14,.14,0,yp-.2,-h-.25);b.box(rings,2*h+.5,.14,.14,0,yp-.2,h+.25);b.box(rings,.14,.14,2*h+.5,-h-.25,yp-.2,0);b.box(rings,.14,.14,2*h+.5,h+.25,yp-.2,0)
        for p0,p1 in (((-h,-h),(h,-h)),((h,-h),(h,h)),((h,h),(-h,h)),((-h,h),(-h,-h))):b.rail((p0[0],yp+.3,p0[1]),(p1[0],yp+.3,p1[1]),1.2,'steel',3.0,.06)
        for k in range(4):
            a=k*PI/2;d=h-3.2;cx,cz=math.sin(a)*d,-math.cos(a)*d
            b.cyl('gun',.35,.45,2.6,cx,yp+1.6,cz,seg=8);b.box('gun',1.2,1.2,1.2,cx,yp+3.2,cz,bev=.08)
            with b.at((cx,yp+3.4,cz),ry=-a):
                b.dish('steel',2.6+R.random(),0,0,-.55,rx=-PI/2+.25);b.cyl('gun',.12,.12,2.4,0,.2,-1.9,rx=PI/2-.25,seg=6);b.cyl('glowR',.18,.18,.3,0,.5,-3.1,rx=PI/2,seg=6)
        b.box('panel',5,3.4,3,-h+3.4,yp+2,h-2.4,bev=.12);b.box('glowA',3.6,.14,.12,-h+3.4,yp+2.6,h-3.92)
    # vertical sign hung on the front face
    b.sign('comm',22,0,40,-hw(40)-.9,neon='glowM',depth=.6)
    for yy in (30,42):b.beam('steel',(0,yy,-hw(yy)-.3),(0,yy,-hw(yy)+.4),.3)
    # top: cap, radar on a turntable (mover), mast and beacon
    b.box('gun',12,2,12,0,151,0,bev=.2);b.cyl('steel',2.2,2.6,1.4,0,152.7,0,seg=16)
    rd=b.mover('radar',(0,153.4,0));rd.cyl('gun',1.8,1.8,.6,0,.3,0,seg=16);rd.box('gun',1.2,4.6,1.2,0,2.6,0,bev=.08)
    rd.dish('steel',4.4,0,5.2,-.45,rx=-PI/2+.15,depth=1.2,seg=24);rd.cyl('gun',.12,.12,3.4,0,5.5,-2.7,rx=PI/2,seg=6);rd.box('glowC',.5,.5,.5,0,5.5,-4.4,bev=0)
    b.cyl('steel',.3,.8,22,4.6,163,4.6,seg=8);b.box('gun',3,.3,.3,4.6,158,4.6,bev=0);b.box('gun',.3,.3,3,4.6,166,4.6,bev=0)
    bc=b.mover('beacon',(4.6,174.4,4.6));bc.cyl('glowR',.6,.6,.8,seg=10)
    # cables from the mast to the block roof
    for sx in (-1,1):b.cable((sx*hw(40),40,-hw(40)),(sx*17,18.1,-17),1.0,.1,'dark',10,5)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
