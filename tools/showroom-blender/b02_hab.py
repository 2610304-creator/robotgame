# 02 주거 타워: neon megablock - shop podium, window tower with bolted-on living pods, glass elevator spine, annex and sky bridge
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b02');R=random.Random(2)
    # podium: shops on the street, terrace on top
    b.box('conc',64,14,48,0,7,0,bev=.3);b.box('dark',64.6,.8,48.6,0,14.2,0,bev=.1);b.box('glowM',64.8,.14,.14,0,13.4,-24.04)
    for i,(id,col,lit) in enumerate([('noodle','glowA','glowA'),('open','glowG','glowW'),(None,'glowC','glowC'),('open','glowM','glowM')]):
        b.shop(11.5,7,-23+i*15.3,0,-24,id=id,col=col,lit=lit)
    for x,id in ((-15.35,'kr1'),(0,'kr3'),(15.25,'kr2')):b.blade(id,6.5,x,9.5,-24,out=.8,neon='glowC')
    for x in (-28,-22,24):b.ac(x,14.6,-16,w=3.0)
    # main tower
    TW,TD,TZ=36,32,4
    b.windows(TW,110,TD,0,14.6,TZ,m='conc')
    rows=[(y,x) for y in range(22,118,12) for x in (-12,12)]
    for y,x in rows:
        if R.random()<.25:continue
        w=6+R.random()*4;h=5+R.random()*3;d=3+R.random()*2.5;zf=TZ-TD/2
        b.box('win',w,h,d,x,y+h/2,zf-d/2+.3,top='conc',bev=0);b.box('conc',w+.6,.5,d+.6,x,y+h+.25,zf-d/2+.3,bev=0);b.box('conc',w+.6,.5,d+.6,x,y-.25,zf-d/2+.3,bev=0)
        b.box('glowM' if R.random()<.5 else 'glowC',w+.62,.12,.12,x,y+h,zf-d+.02)
        if R.random()<.6:b.box('steel',1.8,1.2,1.2,x+R.uniform(-2,2),y-.6-.5,zf-.6+.3,bev=.04)
    for sx in (-1,1):
        for y in range(26,118,12):
            if R.random()<.35 or (sx<0 and 50<y<92) or (sx>0 and 44<y<80):continue
            w=6+R.random()*5;h=5+R.random()*3;d=3+R.random()*2;xf=sx*TW/2;zc=TZ+(R.choice((-6,6)) if sx<0 else -6)
            b.box('win',d,h,w,xf+sx*(d/2-.3),y+h/2,zc,top='conc',bev=0);b.box('conc',d+.6,.5,w+.6,xf+sx*(d/2-.3),y+h+.25,zc,bev=0);b.box('conc',d+.6,.5,w+.6,xf+sx*(d/2-.3),y-.25,zc,bev=0)
    # glass elevator spine on the front, car runs inside (mover)
    zf=TZ-TD/2
    b.box('steel',7.2,1.0,6.0,0,15.1,zf-2.8,bev=.1)
    for sx in (-1,1):
        for sz in (0,1):b.box('gun',.5,112,.5,sx*3.3,70.6,zf-.4-sz*4.8,bev=0)
    b.box('glass',6.4,110,.12,0,70,zf-5.4,bev=0)
    for y in range(20,126,8):b.box('gun',7.0,.3,.5,0,y,zf-5.2,bev=0)
    for sx in (-1,1):b.box('glowC',.14,108,.14,sx*3.62,70,zf-5.25)
    el=b.mover('elev',(0,20,zf-2.8));el.box('gun',5.2,4.6,3.8,0,2.3,0,bev=.12);el.box('glowW',4.6,3.6,.08,0,2.4,-1.94);el.box('glowC',5.3,.14,3.9,0,4.5,0)
    # setback top, crown, sign, antennas
    b.windows(26,26,24,0,124.6,TZ,m='conc')
    b.box('gun',30,1.2,28,0,151.2,TZ,bev=.2)
    for sx in (-1,1):
        for sz in (-1,1):b.box('gun',1.2,10,1.2,sx*14,156.8,TZ+sz*13,bev=.1)
    b.box('gun',30,1,1,0,161.6,TZ-13,bev=0);b.box('gun',30,1,1,0,161.6,TZ+13,bev=0)
    b.sign('hab_h1',7.0,0,157,TZ-13.9,neon='glowM',depth=.6)
    b.antenna(-8,151.8,TZ+6,16,beacon='gun');b.antenna(9,151.8,TZ+8,11,beacon='glowM')
    for x,z in ((-6,TZ-4),(6,TZ-2)):b.tank(x,151.8,z,2.4,3.4)
    bc=b.mover('beacon',(-8,168.3,TZ+6));bc.cyl('glowR',.5,.5,.8,seg=10)
    # blade signs on the tower front, big posters on the sides
    b.blade('hab_v1',26,-17.6,60,zf,out=1.2,neon='glowM');b.blade('hab_v3',13,17.6,92,zf,out=1.2,neon='glowC');b.blade('hab_v2',13,17.6,48,zf,out=1.2,neon='glowA')
    b.sign('ad_robo',26,-TW/2-.85,74,TZ-2,ry=PI/2,neon='glowM',depth=.9);b.sign('ad_drink',22,TW/2+.85,64,TZ+4,ry=-PI/2,neon='glowA',depth=.9)
    # corner neon strips on the piers
    for sx in (-1,1):b.box('glowC',.16,108,.16,sx*(TW/2+.25),70,zf+.1)
    # annex and sky bridges
    b.windows(14,92,14,40,0,8,m='conc');b.box('gun',16,1,16,40,92.5,8,bev=.1);b.antenna(40,93,8,10,beacon='glowM')
    b.blade('bar',12,36,40,1,out=1.0,neon='glowM')
    for y in (54,82):
        b.box('gun',15.6,4,6,25.4,y,8,bev=.15);b.box('glass',15.2,2.6,6.2,25.4,y+.3,8,bev=0);b.box('glowC',15.6,.14,.14,25.4,y-2.08,4.92)
    for k in range(5):b.cable((18.6,100+k*3,-2+k*3),(33.1,80+k*2.4,3+k*2),1.6,.1,'dark',10,5)
    meta={'elev':[20,126]};b.meta=meta;return b
if __name__=='__main__':
    reset();export(build())
