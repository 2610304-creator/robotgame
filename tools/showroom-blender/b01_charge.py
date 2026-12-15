# 01 에너지 충전소: cross-shaped charging canopy round an armoured energy pylon; four kiosks, four bays (the game's buy/charge logic)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b01');rnd=random.Random(1);meta={'kiosks':[]}
    # plaza: octagonal slab with neon edge and lane markings
    oct8=[(52*math.cos(a),52*math.sin(a)) for a in (PI/8+k*PI/4 for k in range(8))]
    b.prism('conc',oct8,0,.3);b.prism('glowC',[(52.2*math.cos(a),52.2*math.sin(a)) for a in (PI/8+k*PI/4 for k in range(8))],.05,.2)
    # central pylon: armoured octagon through the canopy, energy tank above, crown and mast
    b.lathe('gun',[(13,0),(13,1.2),(12,1.6),(12,10),(10.5,11),(10.5,24),(9.5,25),(9.5,26)],seg=8,a0=PI/8)
    for k in range(8):
        a=PI/8+k*PI/4+PI/8;cx,cz=math.cos(a)*12.0,math.sin(a)*12.0
        b.plates(8.6,7.6,cx,5.6,cz,ry=-a-PI/2+PI,seed=k,minp=1.6,glow='glowC')
    for k in range(8):
        a=k*PI/4;b.box('steel',1.2,9,1.4,math.cos(a)*12.6,5.6,math.sin(a)*12.6,ry=-a,bev=.1)
        b.box('glowA',.2,6,.3,math.cos(a)*13.25,5.6,math.sin(a)*13.25,ry=-a)
    # tank: glass drum between two collars, eight cage ribs, crystal inside (mover)
    b.cyl('steel',9,9,2.2,0,27.1,0,seg=24);b.cyl('steel',9,9,2.2,0,44.9,0,seg=24)
    b.cyl('glass',7.4,7.4,15.6,0,36,0,seg=28,caps=False)
    for k in range(8):
        a=k*PI/4+PI/8;b.box('gun',.9,15.8,1.2,math.cos(a)*8.0,36,math.sin(a)*8.0,ry=-a,bev=.1);b.box('glowC',.12,14,.2,math.cos(a)*8.48,36,math.sin(a)*8.48,ry=-a)
    b.torus('glowC',7.6,.18,0,29.4,0,seg=40,sides=6);b.torus('glowC',7.6,.18,0,42.6,0,seg=40,sides=6)
    b.cyl('dark',7.3,7.3,.4,0,28.4,0,seg=24);b.cyl('glowA',3.2,4.4,.5,0,28.8,0,seg=16)
    b.lathe('gun',[(9,0),(9,1.4),(7.5,3.2),(5,4),(5,7),(3.2,8),(1.2,8.6)],0,46,0,seg=16)
    for k in range(4):
        a=k*PI/2+PI/4;b.beam('steel',(math.cos(a)*6,47,math.sin(a)*6),(math.cos(a)*1.2,58,math.sin(a)*1.2),.5)
    b.cyl('steel',.35,.6,18,0,63,0,seg=8);b.cyl('glowR',.5,.5,.6,0,72.3,0,seg=8)
    for yy in (56,60,64):b.torus('glowM',1.3,.1,0,yy,0,seg=16,sides=4)
    cr=b.mover('crystal',(0,36,0));cr.hull('glowA',[(0,7,0),(0,-7,0)]+[(3.2*math.cos(a),0,3.2*math.sin(a)) for a in (k*PI/3 for k in range(6))]);cr.torus('glowA',4.4,.14,seg=32,sides=6)
    # big vertical sign on the pylon facing the walkway, with arms into the tank collars
    with b.at((0,0,0)):
        b.box('dark',5.4,18.6,.8,0,36,-11.4,bev=.1)
        b.quad('sign',4.6,17.6,0,36,-11.85,uv=sign_uv('chg_v'))
        b.tube('glowC',[(2.5,26.9,-11.9),(-2.5,26.9,-11.9),(-2.5,45.1,-11.9),(2.5,45.1,-11.9)],.09,6,caps=False,closed=True)
        for yy in (28.5,43.5):b.box('steel',.7,.7,3.6,0,yy,-9.4,bev=0)
    # canopy: cross of four arms (22 m wide) round a centre square, deep fascia with neon, lit soffit panels
    Y0,Y1=22.0,25.0
    b.box('panel',26,Y1-Y0,26,0,(Y0+Y1)/2,0,bev=.2,top='dark')
    for k in range(4):
        a=-k*PI/2
        with b.at((0,0,0),ry=a):
            b.box('panel',22,Y1-Y0,37,0,(Y0+Y1)/2,-31.5,bev=.2,top='dark')
            b.box('gun',22.6,.9,.6,0,Y1-.2,-50.2,bev=.1)
            for sx in (-1,1):b.box('glowC',.16,.3,36.4,sx*11.06,Y0+.5,-31.6);b.box('glowM',.16,.2,36.4,sx*11.06,Y1-.8,-31.6)
            b.box('glowC',22.1,.3,.16,0,Y0+.5,-50.06);b.box('glowM',22.1,.2,.16,0,Y1-.8,-50.06)
            for zz in range(-46,-14,6):b.box('glowW',16,.1,2.2,0,Y0-.04,zz+.5,bev=0)
            # columns at the arm end, either side of the bay, with a footing and a light band
            for sx in (-1,1):
                b.box('gun',2.4,Y0,2.4,sx*9.2,Y0/2,-47.5,bev=.18)
                b.box('steel',4,1.2,4,sx*9.2,.9,-47.5,bev=.15)
                b.box('glowA',.14,Y0-6,.5,sx*9.2+(-1.25 if sx>0 else 1.25),Y0/2+1,-47.5)
                b.plates(2.0,Y0-4,sx*9.2,Y0/2,-48.72,minp=1.4,seed=k*7+sx)
            # charging arm down from the soffit over the bay, emitter ring at 17 m
            b.box('steel',3.2,1.6,8,0,Y0-.8,-38,bev=.12);b.cyl('gun',1.1,1.1,3.2,0,Y0-2.2,-38,seg=12)
            b.cyl('brass',2.6,1.6,1.6,0,18.2,-38,seg=16);b.cyl('glowC',2.0,2.0,.25,0,17.3,-38,seg=20);b.torus('glowC',2.7,.12,0,17.6,-38,seg=24,sides=6)
            for sx in (-1,1):b.cable((sx*1.4,Y0-.1,-34),(sx*1.2,18.6,-38.6),1.2,.16,'dark',10,6)
            # bay: dark pad, neon rings, arrows
            b.cyl('dark',10.4,10.4,.14,0,.37,-38,seg=40);b.torus('glowC',10.3,.12,0,.46,-38,seg=48,sides=4);b.torus('glowC',6.8,.07,0,.46,-38,seg=40,sides=4)
            for q in range(4):
                qa=q*PI/2+PI/4;b.box('glowA',2.6,.05,.5,math.cos(qa)*8.6,.46,-38+math.sin(qa)*8.6,ry=-qa)
            # kiosk: plinth, armoured body, screen recess (the game lights the screen), card slot, side cable reel, top sign
            with b.at((0,.3,-24)):
                b.box('steel',8.8,1.0,6.0,0,.5,0,bev=.12)
                b.box('gun',7.2,8.6,3.2,0,5.3,0,bev=.2)
                b.box('dark',6.0,3.8,.3,0,6.4,-1.66,bev=0)
                b.box('brass',7.4,.9,1.6,0,3.6,-1.9,bev=.08);b.box('glowA',.9,.5,.12,0,3.9,-2.7)
                b.box('red',7.6,.8,3.6,0,9.9,0,bev=.1);b.box('glowA',7.0,.2,.12,0,9.9,-1.82)
                for sx in (-1,1):
                    b.cyl('gun',1.3,1.3,1.0,sx*4.3,5.2,0,rz=PI/2,seg=16);b.torus('dark',1.0,.28,sx*4.85,5.2,0,rz=PI/2,seg=16,sides=6)
            kx,kz=0,-24;meta['kiosks'].append(dict(k=k,a=a))
            # hose from the kiosk reel along the ground to the bay edge
            b.cable((4.8,5.4,-24),(3.2,.5,-27.5),.3,.18,'dark',8,6);b.box('gun',1.2,.4,1.2,3.2,.5,-28.1,bev=0)
            # vending machine and bollards
            b.box('blue',3.0,6.0,2.2,-7.5,3.3,-22.5,bev=.12);b.box('glowC',2.4,3.6,.1,-7.5,3.9,-23.65);b.box('dark',2.0,.8,.3,-7.5,1.2,-23.6,bev=0)
            for sx in (-1,1):
                for zz in (-29,-47):b.cyl('gun',.45,.5,1.6,sx*13.5,1.1,zz,seg=10);b.cyl('glowA',.47,.47,.25,sx*13.5,1.6,zz,seg=10)
    # signs on the canopy fascia: front, sides, back
    for k,id in enumerate(['chg_h','volt','chg_h','volt']):
        a=-k*PI/2
        with b.at((0,0,0),ry=a):
            b.box('dark',18.4,2.4,.5,0,Y0+1.5,-50.75,bev=0)
            b.quad('sign',17.8,2.0 if id=='volt' else 2.0,0,Y0+1.5,-51.02,uv=sign_uv(id)) if id!='volt' else b.quad('sign',6.0,2.0,0,Y0+1.5,-51.02,uv=sign_uv(id))
    # roof clutter: AC units, pipes, antenna, hologram over the centre square
    for k in range(4):
        a=-k*PI/2
        with b.at((0,0,0),ry=a):
            for zz in (-22,-30,-40):b.ac(rnd.choice((-6,-1,5)),Y1,zz,ry=rnd.choice((0,PI/2)),w=2.6)
            b.tube('steel',[(8,Y1+.6,-14),(8,Y1+.6,-48)],.4,10)
            for zz in (-20,-32,-44):b.box('gun',1.2,.6,1.2,8,Y1+.3,zz,bev=0)
    meta['kiosk_ly']=17.0;meta['kiosk_r']=38.0;meta['kiosk_sc']=2.0;meta['screen']=[0,6.7,-25.83,5.4,3.4];meta['crystal']=[0,36,0]
    b.meta=meta;return b
if __name__=='__main__':
    reset();b=build();export(b);write_signs()
