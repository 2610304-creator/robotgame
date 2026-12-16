# 11 조립 공장: sawtooth-roof fabrication hall robots work inside (machines, line), drive-through loading docks, conveyor with crates and a loading arm, three stacks, office annex
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def build():
    b=Bld('b11')
    b.box('conc',112,.3,84,4,.15,-4,bev=0)
    # the hall: one 26 m storey with three loading docks a robot drives through, windows down the sides, machines and shelving inside
    b.house(84,50,0,.3,0,floors=1,FL=26,m='gun',doors=(('f',-26,14,12.4,'dock'),('f',-4,14,12.4,'dock'),('f',18,14,12.4,'dock')),sides='l',use='fab',seed=111,trim=None,parapet=False,sill=4,wh=8)
    for k,x in enumerate((-30,-14,2,18)):
        for z in (-6,8):b.furn('machine',x,.6,z,ry=PI if z>0 else 0,rnd=random.Random(k))
    b.box('gun',60,1.0,3.0,-6,2.0,18,bev=.05);b.box('glowA',60,.08,.08,-6,2.55,16.5,bev=0)
    for x in range(-34,23,6):b.box('steel',.6,1.4,2.2,x,.95,18,bev=0)
    # sawtooth roof: seven teeth, glazed vertical faces lit from inside, mullions set into glass and slope
    for k in range(7):
        x0=-42+k*12
        b.hull('panel',[(x0,26.3,z) for z in (-25,25)]+[(x0,34,z) for z in (-25,25)]+[(x0+12,26.3,z) for z in (-25,25)])
        b.box('glowW',.1,6.4,47,x0-.04,30.4,0,bev=0)
        for z in range(-22,23,6):b.box('dark',.3,7.55,.3,x0-.12,30.175,z,bev=0)
    # facade: header canopies over the docks, bumpers; pilasters between them
    for x in (-26,-4,18):
        b.box('steel',16,.6,3,x,14.0,-26.4,bev=.08)
        for sx in (-1,1):b.box('dark',.8,1.6,.8,x+sx*7.9,1.1,-25.4,bev=.06)
    for x in (-36,-15,7,29):b.box('steel',1.2,14.1,.8,x,7.35,-25.4,bev=.06)
    b.plates(80,4,0,16.6,-25,seed=111,minp=2.0,glow='glowC')
    b.tube('steel',[(-38.2,19.6,-25.5),(42,19.6,-25.5)],.5,10);b.tube('brass',[(-38.2,20.8,-25.4),(42,20.8,-25.4)],.35,10)
    for x in range(-38,41,8):b.box('gun',.4,2.2,.8,x,20.2,-25.2,bev=0)
    b.sign('fab',4.2,8,23.8,-25.55,neon='glowA',depth=.6)
    b.blade('fab_v',12,-40.2,15,-25,out=.8,neon='glowM')
    # stacks behind the hall: flue ducts into the back wall, glow rings, red tips, sooty mouths
    for x in (-30,-16,-2):
        b.lathe('steel',[(3.6,0),(3.6,2),(3.0,4),(2.5,58),(2.8,59),(2.8,60)],x,0,30,seg=16)
        for y in (24,38,52):b.torus('glowA',3.0-(y-4)/54*.5+.06,.18,x,y,30,seg=20,sides=4)
        b.torus('glowR',2.85,.2,x,59.5,30,seg=20,sides=4);b.cyl('dark',2.5,2.5,.1,x,60.02,30,seg=16)
        b.tube('steel',[(x,8,24.8),(x,8,27.5)],.8,10)
    # office annex set into the hall's east wall, lit windows, roof units, OPEN sign, tanks behind
    b.house(20,22,52,.3,-10,floors=1,FL=13,m='conc',doors=(('f',0),),sides='fr',use='office',seed=112,trim=None,parapet=False)
    for x,z in ((47,-14),(56,-6)):b.ac(x,14.3,z,w=2.6)
    b.sign('open',2.4,52,12.0,-21.44,neon='glowG',depth=.45)
    for x,z in ((52,14),(58,12)):b.tank(x,.3,z,r=2.0,h=4.0)
    # conveyor in front of the docks: frame on legs, rollers, edge lights
    b.box('gun',64,.8,3.4,-4,2.2,-33,bev=.1)
    for x in range(-34,27,4):
        for sz in (-1,1):b.box('steel',.4,1.9,.4,x,.95,-33+sz*1.4,bev=0)
    for k in range(64):b.cyl('steel',.18,.18,3.0,-35.5+k,2.68,-33,rx=PI/2,seg=8)
    for sz in (-1,1):b.box('glowA',64,.1,.1,-4,2.64,-33+sz*1.65,bev=0)
    for x in (-40,0,40):b.lamp(x,.3,-44,h=7,ry=PI)
    # loading arm on a plinth at the end of the line (turning upper arm is a mover)
    b.box('steel',4,2,4,32,1.0,-33,bev=.12);b.cyl('gun',1.6,1.8,1.25,32,2.6,-33,seg=16)
    arm=b.mover('arm',(32,3.2,-33))
    arm.cyl('red',1.5,1.5,1.6,0,.75,0,seg=16);arm.beam('red',(0,1.4,0),(0,6.4,1.6),1.0);arm.cyl('gun',.7,.7,1.4,0,6.4,1.6,rz=PI/2,seg=12)
    arm.beam('red',(0,6.4,1.6),(0,4.6,-4.8),.8);arm.box('gun',1.6,.8,1.0,0,4.2,-5.2,bev=.05);arm.box('glowC',.8,.14,.14,0,3.75,-5.2,bev=0)
    for k in range(5):
        c=b.mover('crate%d'%k,(-34.5,4.15,-33));col=['brass','blue','red','panel','brass'][k]
        c.box(col,2.6,2.6,2.6,0,0,0,bev=.1);c.box('dark',2.66,.3,2.66,0,.6,0,bev=0);c.box('glowC',.8,.8,.06,0,-.2,-1.31,bev=0)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
