# 02 주거 타워: neon megablock - shop podium, window tower with bolted-on living pods, glass elevator spine, annex and sky bridge
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b02');R=random.Random(2)
    # podium: one tall storey of shops a robot walks into (two shop doors, display windows), terrace on top
    b.house(64,48,0,0,0,floors=1,FL=11,m='conc',doors=(('f',-14),('f',14)),use='shop',seed=21,trim=None,parapet=False)
    b.box('glowM',64.8,.14,.14,0,11.2,-24.25)
    for x,id in ((-29.4,'kr1'),(-8.5,'kr3'),(8.5,'kr2')):b.blade(id,6.5,x,6.0,-24,out=.8,neon='glowC')
    for x in (-28,-22,24):b.ac(x,12,-16,w=3.0)
    # main tower: nine 12 m storeys of robot homes (charging pods, tables, seats behind real windows), service core, balconies on the sides
    TW,TD,TZ=36,32,4;Y0=12
    b.house(TW,TD,0,Y0,TZ,floors=9,FL=12,m='conc',use='home',uses=['lobby']+['home']*8,seed=22,core=(10,8),trim='glowM',parapet=False)
    zf=TZ-TD/2
    for sx in (-1,1):
        for k,f in enumerate((2,4,6,8)):
            if (sx<0 and f in (4,6)) or (sx>0 and f==4):continue
            yb=Y0+f*12;zc=TZ+(-4 if k%2 else 4)
            b.box('conc',5,.6,12,sx*(TW/2+2.5),yb-.3,zc,bev=0);b.box('glowC',.14,.14,12,sx*(TW/2+5.07),yb-.5,zc,bev=0)
            b.box('glass',.12,3.0,12,sx*(TW/2+4.9),yb+1.5,zc,bev=0)
            for dz in (-6.07,6.07):b.box('glass',4.9,3.0,.12,sx*(TW/2+2.5),yb+1.5,zc+dz,bev=0)
            b.box('steel',.3,.3,12.3,sx*(TW/2+4.9),yb+3.05,zc,bev=0)
    # glass elevator spine on the front sized for a robot, car runs inside (mover)
    b.box('steel',9.2,1.0,8.0,0,Y0+.5,zf-4.2,bev=.1)
    for sx in (-1,1):
        for zz in (zf-1.0,zf-7.4):b.box('gun',.5,110,.5,sx*4.6,Y0+56,zz,bev=0)
    b.box('glass',8.7,108,.12,0,Y0+56,zf-7.7,bev=0)
    for y in range(Y0+8,Y0+110,12):b.box('gun',9.7,.3,.5,0,y,zf-7.4,bev=0)
    for sx in (-1,1):b.box('glowC',.14,106,.14,sx*4.92,Y0+56,zf-7.6)
    el=b.mover('elev',(0,Y0+1,zf-4.2));el.box('gun',7.0,10.0,5.6,0,5.0,0,bev=.12);el.box('glowW',6.2,8.6,.08,0,5.0,-2.84);el.box('glowC',7.1,.14,5.7,0,9.8,0)
    # setback top: two more storeys, crown, sign, antennas
    b.house(26,24,0,121,TZ,floors=2,FL=12,m='conc',use='home',seed=23,trim='glowC',parapet=False)
    b.box('gun',30,1.2,28,0,146.6,TZ,bev=.2)
    for sx in (-1,1):
        for sz in (-1,1):b.box('gun',1.2,10,1.2,sx*14,152.2,TZ+sz*13,bev=.1)
    b.box('gun',30,1,1,0,157,TZ-13,bev=0);b.box('gun',30,1,1,0,157,TZ+13,bev=0)
    b.sign('hab_h1',7.0,0,152.4,TZ-13.9,neon='glowM',depth=.6)
    b.antenna(-8,147.2,TZ+6,16,beacon='gun');b.antenna(9,147.2,TZ+8,11,beacon='glowM')
    for x,z in ((-6,TZ-4),(6,TZ-2)):b.tank(x,147.2,z,2.4,3.4)
    bc=b.mover('beacon',(-8,163.7,TZ+6));bc.cyl('glowR',.5,.5,.8,seg=10)
    # blade signs on the tower front, big posters on the sides
    b.blade('hab_v1',26,-17.6,60,zf,out=1.2,neon='glowM');b.blade('hab_v3',13,17.6,92,zf,out=1.2,neon='glowC');b.blade('hab_v2',13,17.6,48,zf,out=1.2,neon='glowA')
    b.sign('ad_robo',26,-TW/2-.85,74,TZ-2,ry=PI/2,neon='glowM',depth=.9);b.sign('ad_drink',22,TW/2+.85,64,TZ+4,ry=-PI/2,neon='glowA',depth=.9)
    # annex: eight storeys of homes with its own door, sky bridges into the tower at storey height (48 m and 72 m), robot-tall glass sides
    b.house(18,18,40,0,8,floors=8,FL=12,m='conc',doors=(('f',0),),use='home',uses=['lobby'],seed=24,trim='glowM',parapet=False)
    b.box('gun',20,1,20,40,97.5,8,bev=.1);b.antenna(40,98,8,10,beacon='glowM')
    b.blade('bar',12,32.3,40,-1,out=1.0,neon='glowM')
    for y in (48,72):
        b.box('gun',13.6,.6,8,24.5,y-.3,8,bev=0);b.box('gun',13.6,.6,8,24.5,y+11.3,8,bev=0)
        for sz in (-1,1):b.box('glass',13.0,11.0,.12,24.5,y+5.5,8+sz*3.9,bev=0);b.box('glowC',13.6,.14,.14,24.5,y-.5,8+sz*4.07)
    meta={'elev':[13,121]};b.meta=meta;return b
if __name__=='__main__':
    reset();export(build())
