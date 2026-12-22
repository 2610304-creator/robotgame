# 30-53: the map-2 city buildings, remodelled for the showroom (map 1) in Blender: b30 아르데코 마천루 ... b53 오벨리스크.
# Robot scale (12 m storeys), fronts towards -z; anything deeper than 160 m is set back so its front stays behind z=-80.
# python3 b30_city.py [b30 b41 ...]
import sys,os,random;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *

def cham(w,d,c):return [(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
def oct_(r):return [(r*math.cos(PI/8+i*PI/4),r*math.sin(PI/8+i*PI/4)) for i in range(8)]
def back(d):return max(0.0,d/2-80)
def fins(b,w,d,h,y,x=0,z=0,step=8.0,m='conc',t=1.0,o=1.2):
    # vertical piers standing proud of all four faces of a w x d block
    for L,ax in ((w,'x'),(d,'z')):
        n=int(L//step)
        for i in range(1,n):
            u=-L/2+L*i/n
            for sg in (-1,1):
                if ax=='x':b.box(m,t,h,o,x+u,y+h/2,z+sg*(d/2+o/2),bev=0)
                else:b.box(m,o,h,t,x+sg*(w/2+o/2),y+h/2,z+u,bev=0)
def band(b,w,d,y,m='brass',h=1.2,o=.8,x=0,z=0):b.box(m,w+2*o,h,d+2*o,x,y+h/2,z,bev=.05)
def roofkit(b,w,d,y,x=0,z=0,seed=0,ant=True):
    R=random.Random(seed)
    for k in range(max(2,int(w*d/180))):
        b.ac(x+R.uniform(-w/2+3,w/2-3),y,z+R.uniform(-d/2+3,d/2-3),ry=R.choice((0,PI/2)),w=R.choice((2.4,3.2,4.0)))
    b.box('gun',min(14,w*.4),5,min(9,d*.4),x+w*.2,y+2.5,z-d*.15,bev=.08)
    b.box('dark',.3,3.4,min(8,d*.35),x+w*.2-min(14,w*.4)/2-.2,y+2.6,z-d*.15,bev=0)
    if ant:b.antenna(x-w*.25,y,z+d*.2,h=R.uniform(10,18))
def lobby(b,w,h,z,y=0,x=0,m='gun',glow='glowA'):
    # glass entrance hall across the front with a canopy and door frames
    b.box('glass',w,h,.4,x,y+h/2,z-.2,bev=0)
    n=max(2,int(w//8))
    for i in range(n+1):b.box(m,.8,h,1.2,x-w/2+w*i/n,y+h/2,z-.6,bev=0)
    b.box(m,w+4,1.2,8,x,y+h+.6,z-4,bev=.05);b.box(glow,w+4,.2,.2,x,y+h,z-8,bev=0)
    for u in (-6,0,6):b.box('dark',5.6,9,.3,x+u,y+4.5,z-.3,bev=0)
def trees(b,pts,h=10,r=4):
    for (x,y,z) in pts:
        b.cyl('dark',.5,.8,h*.5,x,y+h*.25,z,seg=6)
        b.lathe('leaf',[(.01,h*.35),(r*.8,h*.45),(r,h*.65),(r*.7,h*.88),(.01,h)],x,y,z,seg=8)

# ---------------------------------------------------------------- towers
def b30(b):  # 아르데코 마천루: plinth, four setbacks with brass bands and piers, sunburst crown and spire
    b.box('conc',84,1,84,0,.5,0,bev=0)
    b.box('dark',70,24,70,0,13,0,bev=.1);fins(b,70,70,24,1,step=7,m='brass',t=.8,o=.8)
    lobby(b,30,12,-35.6,y=1,m='brass')
    b.prism('brass',[(-9,-36.4),(9,-36.4),(9,-35.4),(-9,-35.4)],13,22)
    y=25
    for k,(w,h) in enumerate(((56,120),(46,90),(36,60),(26,36))):
        b.windows(w,h,w,0,y,0,floor=4,m='conc',out=.4,corner=2.2)
        fins(b,w,w,h,y,step=8 if w>30 else 6.5,m='conc',t=1.1,o=1.0)
        band(b,w,w,y+h-1.2,o=1.6)
        y+=h
    for i in range(8):
        a=i*PI/4
        with b.at((0,y,0),a):b.prism('brass',[(-1,-13),(1,-13),(0,-3)],0,26-((i%2)*8))
    b.lathe('brass',[(14,0),(12,6),(8,14),(5,22),(2,30),(.01,34)],0,y,0,seg=16)
    b.cyl('chrome',.5,1.6,44,0,y+34+22,0,seg=8);b.cyl('glowR',.6,.6,1,0,y+78,0,seg=8)
    for x in (-36,36):b.lamp(x,1,-40,h=9,ry=PI)
def b31(b):  # 판상 고층: 300 m slab, front fins, side cores, machine room crown
    b.box('conc',96,1,44,0,.5,0,bev=0)
    b.windows(76,290,28,0,1,0,floor=4,m='steel',out=.3,corner=1.6)
    for i in range(20):
        u=-36+i*72/19;b.box('gun',.7,288,2.6,u,146,-15.5,bev=0)
    for sx in (-1,1):
        b.box('dark',10,300,30,sx*43,151,0,bev=.1)
        for yy in range(30,300,36):b.box('glowC',.3,20,.3,sx*48.2,yy,-15.2,bev=0)
    lobby(b,60,12,-14.2,y=1,m='steel',glow='glowC')
    b.box('gun',44,16,20,0,299,0,bev=.1)
    for i in range(11):b.box('dark',.4,12,.6,-20+i*4,299,-10.3,bev=0)
    b.box('glowC',46,.4,22,0,307.2,0,bev=0);roofkit(b,70,24,291,seed=31)
def b32(b):  # 쌍둥이 탑: two stepped towers and two lit skybridges
    b.box('conc',100,1,46,0,.5,0,bev=0)
    for sx in (-1,1):
        x=sx*26
        b.windows(30,180,30,x,1,0,floor=4,m='gun',corner=1.8);band(b,30,30,180,m='steel',x=x)
        b.windows(24,80,24,x,182,0,floor=4,m='gun',corner=1.6);band(b,24,24,261,m='steel',x=x)
        b.windows(16,30,16,x,263,0,floor=4,m='gun',corner=1.4)
        b.lathe('steel',[(8,0),(5,6),(.01,12)],x,293,0,seg=8);b.antenna(x,305,0,h=24)
        fins(b,30,30,180,1,x=x,step=6,m='steel',t=.6,o=.7)
        lobby(b,18,10,-15.6,y=1,x=x,m='steel',glow='glowC')
    for yy in (120,200):
        b.box('glass',22,8,12,0,yy,0,bev=0)
        for sz in (-1,1):
            b.box('steel',22,1,1,0,yy+4,sz*6,bev=0);b.box('steel',22,1,1,0,yy-4,sz*6,bev=0)
            b.box('glowC',22,.3,.3,0,yy-3.4,sz*6.5,bev=0)
        for u in (-11,-5.5,0,5.5,11):b.box('steel',.8,8,12.6,u,yy,0,bev=0)
def b33(b):  # 회전 적층 탑: 22 storeys of glass, each turned a little further, round core, crown ring
    b.box('conc',72,1,72,0,.5,0,bev=0)
    b.cyl('dark',9,9,270,0,136,0,seg=16)
    for k in range(22):
        a=k*.071;y=1+k*12
        b.glass(40,10.4,40,0,y,0,ry=a,floor=10.4/3,fm='gun')
        b.box('conc',44,1.6,44,0,y+11.2,0,ry=a,bev=.05)
        b.box('glowC',44.2,.25,44.2,0,y+10.3,0,ry=a,bev=0)
    b.torus('steel',16,1.2,0,276,0,seg=24,sides=6);b.cyl('chrome',.6,1.4,40,0,286,0,seg=8);b.cyl('glowR',.7,.7,1,0,306,0,seg=8)
    lobby(b,24,10,-20.6,y=1,glow='glowC')
# ---------------------------------------------------------------- mid-rise
def b34(b):  # 계단식 빌딩: three setbacks with lit floor bands and rooftop plant
    b.box('conc',70,1,60,0,.5,0,bev=0);y=1
    for k,(w,d,h) in enumerate(((60,50,36),(48,40,30),(36,30,30))):
        b.windows(w,h,d,0,y,0,floor=4,m='gun',out=.5,corner=1.6)
        for f in range(1,int(h//12)+1):b.box('glowA',w+1.2,.25,d+1.2,0,y+f*12-.9,0,bev=0)
        y+=h
        if k<2:
            b.box('conc',w,.6,d,0,y+.3,0,bev=0);roofkit(b,w-12,d-12,y+.6,z=d*.2,seed=34+k,ant=False)
            b.rail((-w/2,y+.6,-d/2+.3),(w/2,y+.6,-d/2+.3),h=3)
    roofkit(b,30,24,y,seed=36);lobby(b,30,10,-25.6,y=1)
def b35(b):  # 모서리 깎은 빌딩: chamfered prism with slab rings and a rooftop helipad
    b.box('conc',52,1,52,0,.5,0,bev=0)
    b.glassloop(cham(42,42,8),1,85,floor=4,fm='gun')
    for y in range(13,85,12):b.prism('conc',cham(43.4,43.4,8.3),y,y+.9)
    for (x,z) in cham(42,42,8):b.box('gun',1.6,84,1.6,x*1.005,43,z*1.005,bev=.05)
    b.prism('gun',cham(44,44,8.4),85,87)
    b.cyl('dark',15,15,1,0,87.5,0,seg=24);b.torus('glowA',13.5,.25,0,88.05,0,seg=32,sides=4)
    for x in (-3.5,3.5):b.box('glowW',1.2,.1,10,x,88.05,0,bev=0)
    b.box('glowW',6,.1,1.2,0,88.05,0,bev=0)
    for (x,z) in ((-16,-16),(16,16),(16,-16),(-16,16)):b.cyl('glowR',.4,.4,.6,x,88.3,z,seg=6)
    lobby(b,20,10,-21.6,y=1);b.antenna(14,87,14,h=10)
def b36(b):  # 테라스 빌딩: steps rising backwards, a roof garden on every step
    b.box('conc',48,1,72,0,.5,0,bev=0);n=6;D=64/n
    for k in range(n):
        h=12*(k+1);zc=-32+D*(k+.5)
        b.windows(40,h,D,0,1,zc,floor=4,m='conc',out=.3,corner=1.2,bands=False)
        for f in range(1,k+2):b.box('conc',40.6,.8,D+.6,0,1+f*12-.4,zc,bev=0)
        y=1+h
        b.box('grass',38,.5,D-1.2,0,y+.25,zc,bev=0)
        b.box('glass',40,2.2,.2,0,y+1.1,zc-D/2+.1,bev=0);b.box('steel',40,.2,.4,0,y+2.3,zc-D/2+.1,bev=0)
        trees(b,[(x,y+.5,zc+1) for x in (-14,-4,6,15)][:2+k%3],h=6+k*.4,r=2.4)
        for x in (-17,17):b.box('conc',3,1.4,D-2,x,y+1.2,zc,bev=.05)
    lobby(b,24,10,-32.6,y=1)
def b37(b):  # 상가 블록: three-storey street block, shopfronts, upper windows, neon blades, fire escape
    b.box('conc',48,1,38,0,.5,0,bev=0)
    b.box('conc',40,36,30,0,19,0,bev=.08)
    for i,(id_,col) in enumerate((('noodle','glowA'),('open','glowG'),('bar','glowM'))):b.shop(12,9,-13+i*13,1,-15.05,id=id_ if id_!='bar' else None,col=col)
    for f in (1,2):
        for i in range(5):
            x=-16+i*8;y=1+f*12
            b.pane(5,6,x,y+5,-15.04,floor=3);[b.box('dark',.5,6.4,.8,x+sx*2.75,y+5,-15.4,bev=0) for sx in (-1,1)];b.box('dark',6,.5,1,x,y+1.7,-15.4,bev=0);b.box('dark',6,.4,.6,x,y+8.2,-15.3,bev=0)
    b.box('dark',42,1.4,32,0,36.7,0,bev=.05);b.box('brass',42.4,.3,32.4,0,35.9,0,bev=0)
    b.blade('kr1',9,-20.6,22,-12,ry=-PI/2);b.blade('kr3',11,20.6,24,-12,ry=PI/2);b.sign('bar',4,8,30,-15.3,frame='dark',neon='glowM')
    for f in (1,2):b.box('steel',8,.3,3,22,1+f*12,4,bev=0);b.rail((18,1.3+f*12,2.6),(26,1.3+f*12,2.6),h=2.4)
    for f in (0,1):b.beam('steel',(19,1+f*12,4),(25,13+f*12,4),.6)
    b.tank(10,37.4,6,r=3,h=4);b.ac(-10,37.4,4);b.ac(-4,37.4,8)
def b38(b):  # 데크 지지동: lower-city block under a platform deck held on four columns and lattice girders
    b.box('conc',60,1,50,0,.5,0,bev=0)
    b.windows(40,44,30,0,1,0,floor=4,m='gun',out=.4,corner=1.4);lobby(b,20,10,-15.6,y=1)
    for sx in (-1,1):
        for sz in (-1,1):
            b.box('gun',5,56,5,sx*23,29,sz*18,bev=.15);b.box('brass',6,1,6,sx*23,7,sz*18,bev=0);b.box('steel',8,3,8,sx*23,55.5,sz*18,bev=.1)
    for sz in (-18,18):b.truss((-25,54,sz),(25,54,sz),w=3,m='gun')
    for sx in (-23,23):b.truss((sx,54,-20),(sx,54,20),w=3,m='gun')
    b.box('dark',56,3,46,0,58.5,0,bev=.1);b.box('glowC',56.4,.3,46.4,0,57.2,0,bev=0)
    for x in range(-24,25,8):b.cyl('glowW',.6,.6,.2,x,56.9,0,seg=8)
# ---------------------------------------------------------------- industry
def saw_hall(b,w,d,h,x,z,teeth=None,m='panel'):
    b.box(m,w,h,d,x,h/2+1,z,bev=.1,G=8);siding(b,w,h,d,x,1,z,faces='blr')
    n=teeth or int(d//14);step=d/n
    for k in range(n):
        zc=z-d/2+step*(k+.5)
        b.box('gun',w,1,step*1.05,x,h+1+3.2,zc+step*.02,rx=-.42,bev=0,G=8)
        b.box('glass',w-2,6,.3,x,h+1+3.1,zc+step/2-.4,bev=0,G=8)
    for i in range(1,int(w//10)):b.box('steel',.6,h,1.2,x-w/2+i*w/int(w//10),h/2+1,z-d/2-.6,bev=0)
def siding(b,w,h,d,x,y,z,m='steel',step=2.0,faces='fblr',o=.3):
    # corrugated cladding: thin vertical ribs half set into each face of a w x h x d block whose bottom is at y
    for sd in faces:
        L=w if sd in 'fb' else d;n=int(L//step)
        for i in range(1,n):
            u=-L/2+L*i/n
            if sd in 'fb':b.box(m,.3,h-.4,o,x+u,y+h/2,z+(-1 if sd=='f' else 1)*d/2,bev=0,G=1e4)
            else:b.box(m,o,h-.4,.3,x+(-1 if sd=='l' else 1)*w/2,y+h/2,z+u,bev=0,G=1e4)
def chimney(b,x,z,h,r=4):
    b.cyl('conc',r*.8,r,h,x,h/2+1,z,seg=16)
    for f in (.7,.85):b.cyl('red',r*.82,r*.82,4,x,1+h*f,z,seg=16)
    b.torus('steel',r*.8+.2,.3,x,h+1,z,seg=16,sides=4);b.cyl('glowR',.5,.5,.6,x,h+1.6,z+r*.8,seg=6)
def bigtank(b,x,z,r,h,y=1,m='steel'):
    b.cyl(m,r,r,h,x,y+h/2,z,seg=20);b.lathe('gun',[(r,0),(r*.7,r*.25),(.01,r*.35)],x,y+h,z,seg=20,caps=False)
    for f in (.25,.5,.75):b.torus('gun',r+.05,.25,x,y+h*f,z,seg=20,sides=4)
    b.box('dark',1,h,1,x+r+.6,y+h/2,z,bev=0);b.cyl('gun',r*.6,r*.6,.6,x,y+.3,z,seg=12)
def piperack(b,p0,p1,y=10,n=3):
    a=Vector(p0);c=Vector(p1);L=(c-a).length;k=max(1,int(L//16))
    for i in range(k+1):
        p=a.lerp(c,i/k);b.box('gun',1,y,1,p.x,y/2+1,p.z,bev=0)
    for j in range(n):
        off=Vector((0,y+1+j*1.4,0));b.tube(('steel','red','brass')[j%3],[a+off,c+off],.5,8)
def b39(b):  # 공장: sawtooth hall, loading docks, three chimneys, tanks and a pipe rack
    z0=back(220)
    with b.at((0,0,z0)):
        b.box('conc',260,1,220,0,.5,0,bev=0,G=10)
        saw_hall(b,180,110,24,-30,-45)
        for i in range(4):
            x=-100+i*30;b.box('dark',14,12,.6,x,7,-100.4,bev=0);b.box('glowA',15,.4,.6,x,13.2,-100.6,bev=0);b.box('steel',16,1,6,x,14,-103,bev=0)
        for i,x in enumerate((70,88,106)):chimney(b,x,-40,100-i*15)
        for (x,z) in ((-90,50),(-60,50),(-30,50),(0,50)):bigtank(b,x,z,9,22)
        piperack(b,(-110,0,20),(110,0,20));piperack(b,(60,0,-60),(60,0,80))
        b.box('panel',50,30,40,80,16,60,bev=.1);siding(b,50,30,40,80,1,60);b.windows(50,6,40,80,31,60,floor=2,m='gun',bands=False)
        roofkit(b,40,30,31,x=80,z=60,seed=39)
def b40(b):  # 탱크 단지: twelve tanks on pads, catwalks across the tops, pump house, pipes
    z0=back(220)
    with b.at((0,0,z0)):
        b.box('conc',260,1,220,0,.5,0,bev=0,G=10)
        for i in range(4):
            for j in range(3):
                x=-90+i*60;z=-50+j*55;b.cyl('conc',17,17,1.4,x,1.7,z,seg=20);bigtank(b,x,z,14,32,y=2.4,m=('steel','panel')[(i+j)%2])
        for j in range(3):b.truss((-90,40,-50+j*55),(90,40,-50+j*55),w=2.4,m='steel')
        for i in range(4):b.truss((-90+i*60,40,-50),(-90+i*60,40,60),w=2.4,m='steel')
        b.box('panel',40,14,24,105,8,-70,bev=.1);siding(b,40,14,24,105,1,-70,faces='blr');b.windows(40,4,24,105,15,-70,floor=2,m='gun',bands=False);b.sign('warn',4,105,10,-82.4)
        for j in range(3):b.tube('brass',[(-90,3,-50+j*55-15),(115,3,-50+j*55-15),(115,3,-70)],.9,8)
def b41(b):  # 화물 야적장: four tracks, robot-scale container stacks, two rail gantry cranes
    z0=back(220)
    with b.at((0,0,z0)):
        b.box('conc',300,1,220,0,.5,0,bev=0,G=10)
        for t in range(4):
            z=-70+t*16
            b.box('dark',300,.4,6,0,1.2,z,bev=0,G=10)
            for sz in (-1.6,1.6):b.box('chrome',300,.5,.4,0,1.65,z+sz,bev=0,G=10)
        R=random.Random(41);cols=('red','blue','brass','panel','gun')
        for row in range(3):
            for i in range(9):
                x=-120+i*30;z=10+row*34;n=R.randint(1,4)
                for k in range(n):
                    with b.at((x,1+k*2.4*CONT_H,z),R.choice((0,PI)),sc=(2.4,2.4,2.4)):b.container(0,0,0,col=R.choice(cols),logo=R.choice(('cargo1','cargo2',None)))
        for x in (-60,70):
            for sz in (-1,1):
                b.truss((x-14,1,sz*60-20),(x-14,48,sz*60-20),w=3);b.truss((x+14,1,sz*60-20),(x+14,48,sz*60-20),w=3)
                b.box('gun',3,3,6,x-14,2.5,sz*60-20,bev=0);b.box('gun',3,3,6,x+14,2.5,sz*60-20,bev=0)
            for sx in (-14,14):b.truss((x+sx,49.5,-90),(x+sx,49.5,50),w=3.4,m='brass')
            b.box('gun',34,5,10,x,53,-30,bev=.1);b.box('glass',6,3,.3,x-10,52,-35.2,bev=0);b.box('glowA',34,.3,10.4,x,50.4,-30,bev=0)
            b.cable((x,50,-30),(x,12,-30),0,r=.25,n=2);b.box('steel',16,1.2,7,x,11.4,-30,bev=0)
        b.box('panel',40,16,24,110,9,-80,bev=.1);siding(b,40,16,24,110,1,-80,faces='lr');b.sign('depot',4,110,12,-92.4)
def b42(b):  # 발전소: three-tier reactor drum, turbine hall, side tanks, two chimneys, pylons
    z0=back(240)
    with b.at((0,0,z0)):
        b.box('conc',280,1,240,0,.5,0,bev=0,G=10)
        b.lathe('gun',[(46,1),(46,30),(38,30),(38,58),(30,58),(30,82),(.01,82)],-40,0,10,seg=32)
        for y,r in ((28,46.2),(56,38.2),(80,30.2)):b.torus('glowC',r,.5,-40,y,10,seg=48,sides=4)
        for i in range(8):
            a=i*PI/4;b.box('steel',3,30,3,-40+math.cos(a)*47,16,10+math.sin(a)*47,ry=-a,bev=.05)
        b.box('panel',90,26,40,70,14,-50,bev=.1,G=8);siding(b,90,26,40,70,1,-50,faces='blr');b.windows(90,6,40,70,27,-50,floor=2,m='gun',bands=False);roofkit(b,80,30,33,x=70,z=-50,seed=42,ant=False)
        for x in (40,60,80,100):bigtank(b,x,40,8,20)
        chimney(b,-110,60,140,6);chimney(b,-110,90,120,5)
        for x in (110,125):b.truss((x,1,-100),(x,70,-100),w=4,m='steel');b.truss((x,1,100),(x,70,100),w=4,m='steel')
        for k in range(3):b.cable((110,66-k*6,-100),(110,66-k*6,100),8,r=.2)
        b.sign('core',5,70,12,-70.4)
# ---------------------------------------------------------------- habitat, park, ruins
def b43(b):  # 계단식 주거산: nine habitation terraces of two storeys, garden rims, tower on top
    z0=back(260)
    with b.at((0,0,z0)):
        b.box('conc',270,1,270,0,.5,0,bev=0,G=10);y=1;w=260
        for k in range(9):
            b.windows(w,24,w,0,y,0,floor=4,m='conc',out=.4,corner=2.0)
            y+=24
            if k<8:
                b.box('grass',w-4,.5,w-4,0,y+.25,0,bev=0,G=10)
                b.box('conc',w,1.6,1.2,0,y+.8,-w/2+.6,bev=0,G=10)
                R=random.Random(430+k);trees(b,[(R.uniform(-w/2+4,w/2-4),y+.5,-w/2+6) for _ in range(5)],h=7,r=3)
            w-=26
        b.windows(30,60,30,0,y,0,floor=4,m='gun',corner=1.6);b.antenna(0,y+60,0,h=20)
        lobby(b,40,12,-130.6,y=1)
def b44(b):  # 도시 공원: paved square, flower beds, a pond, a stepped pyramid, trees, lamps and benches
    b.box('conc',220,1,200,0,.5,0,bev=0,G=10)
    for x in (-60,0,60):b.box('curb',6,.1,196,x,1.05,0,bev=0,G=10)
    for z in (-50,30):b.box('curb',216,.1,6,0,1.05,z,bev=0,G=10)
    R=random.Random(44)
    for (x,z) in ((-90,-75),(-30,-75),(30,-75),(90,-75),(-90,70),(90,70)):
        b.box('conc',44,1.2,30,x,1.6,z,bev=.05);b.box('grass',42,.3,28,x,2.3,z,bev=0)
        for k in range(14):b.box(R.choice(('red','brass','glowM','paintW')),1.2,.8,1.2,x+R.uniform(-19,19),2.8,z+R.uniform(-12,12),bev=0)
    b.box('conc',70,1.6,50,-60,1.8,0,bev=0);b.box('blue',66,.4,46,-60,2.3,0,bev=0);b.box('glowC',70.4,.2,50.4,-60,2.7,0,bev=0)
    for (x,z) in ((-72,-8),(-50,10)):b.cyl('chrome',1.2,1.6,4,x,4.2,z,seg=10)
    for k in range(4):b.box('conc',60-k*13,6,60-k*13,60,1+3+k*6,20,bev=.1)
    b.stairs(10,1.5,2.5,16,60,1,-32,m='conc')
    b.cyl('brass',2,3,10,60,30,20,seg=8)
    trees(b,[(R.uniform(-105,105),1,R.uniform(-95,95)) for _ in range(40)],h=12,r=5)
    for x in range(-100,101,25):b.lamp(x,1,-48,h=8)
    for x in range(-90,91,30):b.box('gun',8,1.2,2,x,2,-56,bev=.1)
def b45(b):  # 폐허: a broken tower leaning on its neighbour, torn floors, columns, rubble and fires
    b.box('conc',140,1,140,0,.5,0,bev=0,G=10);R=random.Random(45)
    for f in range(7):  # standing frame with missing floors
        y=1+f*12
        if R.random()<.8:b.box('conc',40,1.2,34,-30,y+11.4,-20,rz=R.uniform(-.04,.04),bev=0)
        for x in (-48,-38,-28,-18,-12):
            for z in (-36,-20,-4):
                if R.random()<.85 or f<2:b.box('conc',1.6,12,1.6,x,y+6,z,bev=0)
    for k in range(5):b.box('conc',30-k*3,1.2,26,-30+R.uniform(-4,4),88+k*2,-20,rz=.18+k*.05,rx=.1,bev=0)
    with b.at((25,0,15),.3,0,.32):  # the fallen block
        for f in range(6):
            b.box('conc',26,1.2,24,0,1+f*12,0,bev=0)
            for x in (-12,0,12):
                for z in (-11,11):b.box('conc',1.4,12,1.4,x,7+f*12,z,bev=0)
        b.box('dark',24,70,22,0,36,0,bev=0)
    for k in range(70):
        s=R.uniform(2,8);b.box(R.choice(('conc','dark','gun')),s,s*R.uniform(.4,.8),s*R.uniform(.6,1.2),R.uniform(-60,60),s*.3,R.uniform(-60,60),ry=R.uniform(0,PI),rx=R.uniform(-.4,.4),rz=R.uniform(-.4,.4),bev=0)
    for k in range(30):
        p=(R.uniform(-50,-10),R.uniform(10,80),R.uniform(-36,-4));b.beam('red',p,(p[0]+R.uniform(-4,4),p[1]+R.uniform(2,6),p[2]+R.uniform(-3,3)),.3)
    for k in range(6):b.cyl('glowA',R.uniform(1,2),.1,R.uniform(1.5,3),R.uniform(-50,50),2,R.uniform(-50,50),seg=6)
def b46(b):  # 외곽 공장: ribbed works shed, two chimneys, three storage tanks, pipes and a dock
    b.box('conc',120,1,70,0,.5,0,bev=0)
    b.box('panel',70,22,44,-15,12,0,bev=.1,G=8);siding(b,70,22,44,-15,1,0,faces='blr');b.prism('gun',[(-50,-23),(20,-23),(20,23),(-50,23)],23,24)
    for i in range(1,10):b.box('steel',.8,22,1,-50+i*7,12,-22.5,bev=0)
    b.box('dark',16,12,.5,-15,7,-22.4,bev=0);b.box('glowA',17,.3,.6,-15,13.4,-22.6,bev=0)
    chimney(b,10,12,60,3.2);chimney(b,0,16,48,2.6)
    for z in (-18,0,18):bigtank(b,42,z,7,18)
    piperack(b,(20,0,-18),(35,0,-18),y=8,n=2);b.sign('fab',3.5,-15,17,-22.6)
def b47(b):  # 반응로: three-tier reactor with a lit core window, two storage towers and their pipes
    b.box('conc',64,1,64,0,.5,0,bev=0)
    b.lathe('gun',[(18,1),(18,18),(14,18),(14,32),(10,32),(10,42),(.01,42)],0,0,4,seg=24)
    for y,r in ((17,18.2),(31,14.2),(41,10.2)):b.torus('glowC',r,.3,0,y,4,seg=32,sides=4)
    b.box('glowC',8,10,.4,0,9,-14.2,bev=0)
    for sx in (-1,1):
        bigtank(b,sx*24,18,6,60)
        b.tube('brass',[(sx*18,8,18),(sx*13,8,10)],1,8);b.tube('steel',[(sx*18,40,18),(sx*9,36,8)],.7,8)
    b.sign('warn',3,0,22,-14.6)
def b48(b):  # 송신 철탑: four lattice legs to a 170 m top, cross bracing, platforms, dishes and beacons
    b.box('conc',30,1,30,0,.5,0,bev=0)
    top=170;L=[(sx,sz) for sx in (-1,1) for sz in (-1,1)]
    for (sx,sz) in L:
        b.box('conc',4,2,4,sx*11,2,sz*11,bev=.1);b.truss((sx*11,1,sz*11),(sx*2,top,sz*2),w=1.4,m='gun')
    for y in range(30,top,30):
        r=11-9*y/top
        for (a,c) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))):b.truss((a[0]*r,y,a[1]*r),(c[0]*r,y,c[1]*r),w=.9)
        if y in (60,120):b.box('steel',2*r+3,.4,2*r+3,0,y-.9,0,bev=0)
    for k,y in enumerate((60,120)):
        for a in (0,PI/2,PI):
            with b.at((0,y+4,0),a):b.dish('steel',4,0,0,-12+9*y/top,rx=-PI/2)
    b.cyl('steel',.5,1,30,0,top+15,0,seg=8);b.cyl('glowR',.8,.8,1.2,0,top+30.6,0,seg=8)
    for y in (60,120,top):
        for (sx,sz) in L:r=11-9*y/top;b.cyl('glowR',.5,.5,.6,sx*r,y+.8,sz*r,seg=6)
# ---------------------------------------------------------------- landmarks
def b49(b):  # 대형 경기장: octagonal bowl of nine seating tiers, open front entrance, field, outer wall, light masts
    z0=back(320)
    with b.at((0,0,z0)):
        b.prism('conc',oct_(160),0,1);b.prism('grass',oct_(90),1,1.4)
        for r in (40,80):b.torus('glowW',r,.25,0,1.45,0,seg=48,sides=4)
        b.box('glowW',.6,.1,170,0,1.45,0,bev=0)
        for k in range(24):
            R=95+2.25*k;L=2*R*math.tan(PI/8);y=1+k*1.5
            for i in range(8):
                a=PI/8+i*PI/4+PI/8;cx,cz=math.cos(a)*(R+1.125),math.sin(a)*(R+1.125)
                if k<16 and abs(a-1.5*PI)<.2:continue
                b.box('conc' if k%2 else 'gun',L+1.5,1.5,2.25,cx,y+.75,cz,ry=-a+PI/2,bev=0,G=8)
                b.box('red' if k%3==0 else 'blue',L,.2,.8,cx-math.cos(a)*.55,y+1.6,cz-math.sin(a)*.55,ry=-a+PI/2,bev=0,G=8)
        for i in range(8):
            a=PI/4+i*PI/4;R=152;L=2*R*math.tan(PI/8)
            if abs(a-1.5*PI)<.2:
                for sx in (-1,1):b.box('panel',L*.3,48,4,math.cos(a)*R+sx*L*.35,24,math.sin(a)*R,ry=-a+PI/2,bev=0)
                b.box('brass',L,6,5,math.cos(a)*R,45,math.sin(a)*R,ry=-a+PI/2,bev=0);continue
            b.box('panel',L+8,48,4,math.cos(a)*R,24,math.sin(a)*R,ry=-a+PI/2,bev=0,G=8)
            b.box('glowC',L+8,.4,4.4,math.cos(a)*R,40,math.sin(a)*R,ry=-a+PI/2,bev=0,G=8)
        for i in range(4):
            a=PI/4+i*PI/2;x,z=math.cos(a)*165,math.sin(a)*165
            b.truss((x,0,z),(x,90,z),w=4,m='steel');b.box('gun',16,8,2,x,92,z,ry=-a-PI/2,bev=0);b.box('glowW',14,6,.3,x-math.cos(a)*1.2,92,z-math.sin(a)*1.2,ry=-a-PI/2,bev=0)
def b50(b):  # 대로 관문: two 170 m pylons with brass bands and lit slits, a gilded beam across
    for sx in (-1,1):
        x=sx*82
        b.box('conc',28,4,28,x,2,0,bev=.2);b.prism('gun',cham(20,20,4),4,172,x,0,0)
        for y in range(20,170,24):b.prism('brass',cham(21.2,21.2,4.3),y,y+1.4,x,0,0)
        for u in (-4,4):b.box('glowC',.6,150,.4,x+u,90,-10.1,bev=0)
        b.box('dark',10,14,.6,x,12,-10.2,bev=0);b.sign('gate',3.5,x,24,-10.5)
    b.box('brass',190,14,20,0,179,0,bev=.2,G=8);b.box('gun',196,3,24,0,187.5,0,bev=.1,G=8)
    for i in range(9):b.box('glowA',6,.4,.4,-80+i*20,174,-10.3,bev=0)
    b.hull('brass',[(-24,189,-6),(24,189,-6),(-24,189,6),(24,189,6),(0,205,0)])
def b51(b):  # 궤도 엘리베이터: stepped pyramid with a front stair, a 1.5 km tether with rings and a climber
    z0=back(300)
    with b.at((0,0,z0)):
        for k,(w,h) in enumerate(((300,20),(220,20),(140,20),(70,14))):
            y=sum(hh for _,hh in ((300,20),(220,20),(140,20),(70,14))[:k])
            b.box('conc' if k%2==0 else 'gun',w,h,w,0,y+h/2,0,bev=.2,G=10);b.box('glowC',w+.4,.4,w+.4,0,y+h-1,0,bev=0,G=10)
        for k in range(3):b.stairs(24,.625,.9375,32,0,20*k,-150+40*k,m='conc')
        b.cyl('chrome',3,5,1500,0,74+750,0,seg=12)
        for y in range(120,1574,60):b.torus('glowC',5,.5,0,y,0,seg=16,sides=4)
        b.cyl('gun',10,10,14,0,340,0,seg=16);b.torus('glowA',10.2,.4,0,346,0,seg=24,sides=4)
        for a in range(4):
            with b.at((0,74,0),a*PI/2):b.beam('steel',(0,0,-30),(0,60,-4),2.4)
def b52(b):  # 중앙 첨탑: six chamfered tiers with brass bands and lit corners, gilded crown and mast
    b.box('conc',100,2.2,100,0,-.1,0,bev=0);y=1  # the base reaches 1.2 m below the floor, so it sits into a paved or tiled floor
    for k,(w,h) in enumerate(((90,40),(72,40),(56,36),(42,32),(30,28),(20,24))):
        b.prism('gun' if k%2==0 else 'dark',cham(w,w,w*.22),y,y+h)
        b.prism('brass',cham(w+1.2,w+1.2,w*.22+.2),y+h-1.9,y+h-.3)  # band under the tier's top edge, never level with it
        for (x,z) in cham(w,w,w*.22):b.box('glowA',.5,h-4,.5,x*1.004,y+h/2-1,z*1.004,bev=0)
        if k<3:
            b.pane(w*.4,h*.5,0,y+h*.45,-w/2-.03,floor=4)
            for sx in (-1,1):b.box('brass',.8,h*.5+.8,.8,sx*(w*.2+.4),y+h*.45,-w/2-.4,bev=0)
            for yy in (y+h*.2-.4,y+h*.7+.4):b.box('brass',w*.4+2.4,.8,.8,0,yy,-w/2-.4,bev=0)
        y+=h
    b.lathe('brass',[(10,0),(8,8),(4,18),(.01,30)],0,y,0,seg=8);b.cyl('chrome',.4,1,40,0,y+50,0,seg=8);b.cyl('glowR',.6,.6,1,0,y+70,0,seg=8)
    lobby(b,24,12,-45.6,y=1,m='brass')
def b53(b):  # 오벨리스크: stepped plinth, tapering shaft with lit edges, gilded pyramidion
    for k,w in enumerate((30,24,18)):b.box('conc',w,4+(1.2 if k==0 else 0),w,0,2+4*k-(.6 if k==0 else 0),0,bev=.1)  # lowest step reaches 1.2 m below the floor
    b.box('glowC',18.4,.3,18.4,0,11.6,0,bev=0)
    w0,w1,y0,y1=10,6,12,104
    b.hull('dark',[(sx*w0/2,y0,sz*w0/2) for sx in (-1,1) for sz in (-1,1)]+[(sx*w1/2,y1,sz*w1/2) for sx in (-1,1) for sz in (-1,1)])
    for sx in (-1,1):
        for sz in (-1,1):b.beam('glowC',(sx*w0/2,y0,sz*w0/2),(sx*w1/2,y1,sz*w1/2),.35)
    b.hull('brass',[(sx*w1/2*1.05,y1,sz*w1/2*1.05) for sx in (-1,1) for sz in (-1,1)]+[(0,y1+8,0)])
    for y in (40,70):b.hull('brass',[(sx*(w0-(w0-w1)*(y-y0)/(y1-y0))/2*1.04,yy,sz*(w0-(w0-w1)*(y-y0)/(y1-y0))/2*1.04) for sx in (-1,1) for sz in (-1,1) for yy in (y,y+1.2)])

B={'b%d'%(30+i):f for i,f in enumerate((b30,b31,b32,b33,b34,b35,b36,b37,b38,b39,b40,b41,b42,b43,b44,b45,b46,b47,b48,b49,b50,b51,b52,b53))}
for _k in ('b36','b43','b44'):B.pop(_k)  # removed from the showroom (buildings with trees)
if __name__=='__main__':
    only=sys.argv[1:]
    for nm,f in B.items():
        if only and nm not in only:continue
        reset();b=Bld(nm);f(b);b.meta={};export(b)
