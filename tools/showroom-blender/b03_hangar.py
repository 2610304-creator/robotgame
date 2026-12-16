# 03 변신 정비소: walk-in arched maintenance hangar - ribbed shell, ten cradles, wall catwalks and pipes, two travelling cranes
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b03');R=random.Random(3);L=128;RO=34.0;RI=33.2;H=L//2
    b.box('dark',70,.5,L+8,0,.25,0,bev=.1)
    # shell: outer panels, inner lining (faces in), ribs outside every 8 m, ridge skylight, end portals
    b.cyl('panel',RO,RO,L,0,0,0,rx=-PI/2,seg=28,arc=PI,caps=False)
    b.cyl('dark',RI,RI,L,0,0,0,rx=-PI/2,seg=28,arc=PI,caps=False,inv=True)
    for z in range(-H,H+1,8):
        e=abs(z)==H;b.torus('red' if e else 'gun',RO+.2 if not e else RO-.4,1.0 if not e else 1.4,0,0,z,rx=-PI/2,seg=28,sides=6,arc=PI)
    for z in (-H-1.45,H+1.45):b.torus('glowM',RO-.4,.16,0,0,z,rx=-PI/2,seg=28,sides=5,arc=PI)
    b.box('glowC',3.0,.3,L-2,0,RO+.1,0);b.box('gun',4.2,.4,L,0,RO,0,bev=0)
    for z in range(-H+4,H,8):
        for a0 in (.95,1.95):b.torus('glowW',RI-.05,.12,0,0,z,rx=-PI/2,seg=8,sides=4,arc=.25,a0=a0)
    # catwalks along both walls at 12 m with railings and brackets into the shell, pipes below
    for sx in (-1,1):
        xw=math.sqrt(RI*RI-12*12)
        b.box('steel',3.0,.3,L,sx*(xw-1.3),12,0,bev=0)
        b.rail((sx*(xw-2.75),12.15,-H),(sx*(xw-2.75),12.15,H),3.0,'steel',4.0,.07)
        for z in range(-H+4,H,8):b.beam('gun',(sx*(xw-2.6),11.85,z),(sx*(math.sqrt(RI*RI-9*9)+.3),9,z),.3)
        for k,(y,r) in enumerate(((5.0,.55),(6.4,.4),(7.6,.3))):
            xp=math.sqrt(RI*RI-y*y)-r;b.tube('steel' if k else 'brass',[(sx*xp,y,-H+1),(sx*xp,y,H-1)],r,10)
        for z in range(-H+6,H,12):b.box('gun',.5,3.4,.5,sx*(math.sqrt(RI*RI-6.4*6.4)-.2),6.3,z,bev=0)
    # crane rails hung from the shell
    for sx in (-1,1):
        b.box('steel',1.4,1.4,L-4,sx*10,29,0,bev=.1)
        for z in range(-H+6,H-2,12):b.box('gun',.6,math.sqrt(RI*RI-100)-29.4+.4,.6,sx*10,(29.7+math.sqrt(RI*RI-100)+.2)/2,z,bev=0)
    # ten cradles, five a side, facing the aisle
    for z in range(-48,49,24):
        for sx in (-1,1):
            x=sx*18
            b.box('steel',15,.4,17,x,.7,z,bev=.1);b.box('dark',13.6,.06,15.6,x,.92,z,bev=0)
            b.box('glowA',.2,.05,15.4,x-sx*7.3,.92,z);b.box('glowC',13,.05,.2,x,.92,z-7.7);b.box('glowC',13,.05,.2,x,.92,z+7.7)
            for dz in (-6.4,6.4):
                b.box('steel',1.4,20,1.4,x+sx*5.6,10.9,z+dz,bev=.12);b.box('glowC',.16,16,.16,x+sx*4.86,10.6,z+dz)
            b.box('gun',1.6,1.4,15,x+sx*5.6,21.6,z,bev=.12)
            for dz in (-4,4):
                b.box('gun',7.2,.9,.9,x+sx*2.4,16.4,z+dz,bev=.1);b.box('glowC',.8,.8,3.2,x-sx*1.1,16.4,z+dz,bev=0)
            b.box('red',2.4,6,4.8,x+sx*7.2,4,z,bev=.12);b.box('glowC',.1,2.4,3.2,x+sx*5.95,4.6,z,bev=0)
            b.box('steel',2.6,.3,5.0,x+sx*7.2,7.15,z,bev=0)
            b.cable((x+sx*5.6,20.9,z-6),(x+sx*7.2,7.3,z-1.8),1.4,.14,'dark',10,5)
    # floor lane markings down the aisle
    for z in range(-H+4,H-2,8):b.box('glowA',.4,.05,4,0,.52,z+2)
    for sx in (-1,1):b.box('glowC',.2,.05,L,sx*6,.52,0)
    # front portal: big sign hung from the arch, blade signs on the end ribs, bollards
    b.sign('maint',5.2,0,26,-H-1.2,neon='glowA',depth=.5)
    for sx in (-1,1):b.beam('steel',(sx*8,28.7,-H-.9),(sx*8,33.2,-H-.9),.3)
    for sx in (-1,1):
        with b.at((sx*25.5,0,-H-6)):
            b.box('gun',3,14,3,0,7,0,bev=.15);b.box('glowM',.16,12,.16,0,7,-1.52)
            b.sign('maint_v',8.4,0,9,-1.86,neon='glowC',depth=.42)
        for k in range(4):b.cyl('gun',.4,.45,1.4,sx*(9+k*4),.7,-H-4,seg=10)
    cr=[]
    for c in range(2):
        m=b.mover('crane%d'%c,(0,27.5,(-1 if c else 1)*30))
        m.box('red',24,1.6,2.0,0,0,0,bev=.12);m.box('gun',2.2,1.0,3.0,0,-1.3,0,bev=.1)
        for sx in (-1,1):m.box('gun',1.8,.4,3.4,sx*10,.6,0,bev=0)
        m.box('steel',.24,9.6,.24,0,-6.6,0,bev=0);m.box('brass',2.2,.9,2.2,0,-11.8,0,bev=.08);m.box('glowC',.8,.2,.8,0,-12.3,0)
        m.box('glowA',22,.12,.12,0,-.81,-1.0)
    b.meta={'crane':52};return b
if __name__=='__main__':
    reset();export(build())
