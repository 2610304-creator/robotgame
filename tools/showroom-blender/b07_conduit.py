# 07 에너지 도관: 120 m pipe rack - portal bents, three trunk pipes with glass windows (energy pulses run inside), small lines, catwalk, pump houses
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
L=120;BH=16.0
TR=[(-5.2,2.2,'glowC'),(0,2.8,'glowM'),(5.2,2.2,'glowC')]
def build():
    b=Bld('b07');R=random.Random(7)
    b.box('conc',L+34,.3,26,0,.15,0,bev=0)
    for x in range(-L//2,L//2+1,12):
        for sz in (-1,1):
            b.box('gun',1.4,BH,1.4,x,BH/2+.3,sz*8.2,bev=.12);b.box('steel',2.6,.8,2.6,x,.7,sz*8.2,bev=.1)
            b.box('glowA',.12,BH-4,.3,x-.76,BH/2+.6,sz*8.2)
        b.box('gun',1.6,1.4,19.6,x,BH+.3,0,bev=.12);b.box('gun',1.2,1.0,18,x,10.3,0,bev=.1)
        for sz in (-1,1):b.beam('steel',(x,BH-.4,sz*7.5),(x,12,sz*3.6),.4)
        for z,r,_ in TR:b.box('steel',1.8,.7,r*1.5,x,BH+1.3,z,bev=.05)
    # trunk pipes: opaque underside, glass window on top; flanges at every bent
    for z,r,g in TR:
        y=BH+1.0+r
        b.cyl('panel',r,r,L+20,0,y,z,rz=PI/2,seg=20,caps=False,arc=math.radians(250),a0=math.radians(-35))
        b.cyl('glass',r,r,L+20,0,y,z,rz=PI/2,seg=8,caps=False,arc=math.radians(110),a0=math.radians(-145))
        b.cyl('dark',r-.25,r-.25,L+20,0,y,z,rz=PI/2,seg=20,caps=False,arc=math.radians(250),a0=math.radians(-35),inv=True)
        for x in range(-L//2,L//2+1,12):b.torus('steel',r+.1,.22,x+3,y,z,rz=PI/2,seg=20,sides=5)
    # small lines on the lower beam with clamps
    for k,z in enumerate((-6.6,-4.2,4.2,6.6)):
        r=.45+.15*(k%2);b.tube('brass' if k%2 else 'steel',[(-L/2-12,10.8+r,z),(L/2+12,10.8+r,z)],r,10)
    # cable tray along the outside
    b.box('steel',L+6,.25,1.6,0,13.2,-9.4,bev=0)
    for k in range(3):b.tube('dark',[(-L/2-3,13.45+k*0,-9.9+k*.5),(L/2+3,13.45,-9.9+k*.5)],.14,5)
    for x in range(-L//2,L//2+1,12):b.beam('gun',(x,13.0,-8.8),(x,13.0,-10.3),.3)
    # catwalk on top at the front edge, rails
    b.box('steel',L+4,.3,2.4,0,BH+1.15,-9.4,bev=0)
    b.rail((-L/2-2,BH+1.3,-10.5),(L/2+2,BH+1.3,-10.5),3.0,'steel',3.0,.06)
    for x in range(-L//2,L//2+1,12):b.beam('gun',(x,BH+1.0,-8.4),(x,BH+1.0,-10.6),.35)
    # pump houses robots work in at both ends (door, windows, machines): pipes enter them, valves, sign, warning lamp
    for sx in (-1,1):
        x0=sx*(L/2+16)
        b.house(18,24,x0,.3,0,floors=2,FL=12,m='gun',doors=(('l' if sx<0 else 'r',0),),sides='b'+('l' if sx<0 else 'r'),use='fab',seed=70+sx,trim='glowA',parapet=False)
        b.plates(16,14,x0,9,-12,seed=70+sx,minp=2.2,glow='glowA')
        b.box('steel',19,1.2,25,x0,BH+8.9,0,bev=.15);b.ac(x0,BH+9.5,6,w=3.2)
        for z,r,_ in TR:
            b.tube('gun',[(x0-sx*9.6,BH+1+r,z),(x0-sx*8.6,BH+1+r,z)],r+.4,20)
            with b.at((x0-sx*11,BH+1+2*r+.1,z)):
                b.cyl('steel',.15,.15,1.6,0,.8,0,seg=6);b.torus('red',.9,.12,0,1.6,0,seg=16,sides=4)
        b.cyl('glowR',.45,.45,.5,x0,BH+9.75,-9,seg=10)
    b.sign('pipe',4.4,-L/2-16,BH+3.5,-12.52,neon='glowG',depth=.55)
    b.sign('warn',3.2,L/2+16,BH+3.5,-12.52,neon='glowR',depth=.55)
    # energy pulses inside the trunks (movers)
    for i,(z,r,g) in enumerate(TR):
        for k in range(4):
            m=b.mover('pulse%d_%d'%(i,k),(0,BH+1.0+r,z));m.cyl(g,r*.55,r*.55,6.0,rz=PI/2,seg=12);m.cyl('glowW',r*.3,r*.3,6.4,rz=PI/2,seg=8)
    b.meta={'pipeL':L+12};return b
if __name__=='__main__':
    reset();export(build())
