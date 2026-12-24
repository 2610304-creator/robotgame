# The golden beacon in the middle of map 2 (V343; V351: 1000 m instead of 1770): an art deco tower on the central plaza. The model is one quarter turn (the
# avenue face and the corner next to it), drawn four times; three modules one above the other keep the vertices precise.
#   python3 b200_beacon.py [b200 b201 b202]  -> out/   then: PAT='^b20' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# b200 foot and stepped tiers 0-312 m, b201 shaft 312-715 m with four corner towers, b202 angular crown 715-1000 m (drawn at CK of its size). meta.y is the module's height,
# meta.oct lists the solid octagons [apothem, y0, y1] and meta.fin the buttresses [angle, x, half width, r0, r1, height] for the colliders.
import sys
from kit import *
T8=math.tan(PI/8);C8=math.cos(PI/8);GX=1e4
OCT=[];FIN=[]
def spike(b,m,x,z,w,d,y0,y1):
    # pointed cap on a rib
    b.hull(m,[(x+sx*w/2,y0,z+sz*d/2) for sx in(-1,1) for sz in(-1,1)]+[(x,y1,z+d*.1)])
def rib(b,m,x,z,w,d,y0,y1,tip=0):
    b.box(m,w,y1-y0,d,x,(y0+y1)/2,z,bev=min(.5,w*.12),G=60)
    if tip:spike(b,m,x,z,w,d,y1,y1+tip)
def tier(b,A,y0,y1,n,rd=5.,rw=3.2,tip=16,floor=6.,band=34.,seed=0,lit=True):
    R=random.Random(seed);OCT.append([A,y0,y1]);h=y1-y0;W=2*A*T8;ym=(y0+y1)/2
    for q in (0,1):
        with b.at((0,0,0),-q*PI/4):
            b.box('dark',W,h,10,0,ym,-A+5,bev=0,G=40)
            b.prism('gun',[(-W/2,-A),(W/2,-A),(0,0)],y1-.6,y1+.5)
            us=[-W/2+W*(i+1)/(n+1) for i in range(n)];ed=[-W/2]+us+[W/2]
            for i,u in enumerate(us):
                mid=abs(i-(n-1)/2);big=(i%2==0) if n%2 else mid<1
                rib(b,'brass',u,-A-rd*(.5 if big else .3)+.6,rw*(1.25 if big else .7),rd*(1. if big else .6),y0,y1-(0 if big else h*.06),tip*(1.4-.8*mid/max(1,n/2)) if big else tip*.4)
                if big:b.box('steel',rw*.45,h*.9,.8,u,y0+h*.47,-A-rd+.4,bev=0,G=GX)
            for a,c in zip(ed,ed[1:]):
                w=c-a-rw*1.1;x=(a+c)/2
                if w<1.5:continue
                yb=y0+3
                while yb<y1-5:
                    hh=min(band-5,y1-3-yb);k=R.random()
                    if k<.62:b.pane(w,hh,x,yb+hh/2,-A-.25,floor=floor,pane=3.)
                    elif k<.85:
                        for j in range(int(hh//3)):b.box('brass',w,1.1,1.2,x,yb+1.5+j*3,-A-.4,bev=0,G=GX)
                    else:
                        b.box('gun',w*.92,hh*.94,1.6,x,yb+hh/2,-A-.6,bev=.2,G=GX);b.box('steel',w*.5,hh*.6,.8,x,yb+hh/2,-A-1.6,bev=.15,G=GX)
                    if lit and R.random()<.4:b.box('glowA',.55,hh*.8,.5,x+w*.42,yb+hh/2,-A-.5,bev=0,G=GX)
                    yb+=band
            yb=y0+band
            while yb<y1-6:
                b.box('steel',W*.985,2.2,2.6,0,yb-1.2,-A-1.,bev=.3,G=GX);b.box('dark',W*.97,1.,3.,0,yb+.6,-A-1.1,bev=0,G=GX);yb+=band
            b.box('brass',W+1.2,3.4,4.6,0,y1-2.4,-A-1.4,bev=.6,G=GX);b.box('brass',W+2.2,1.2,5.8,0,y1-5.6,-A-1.4,bev=.3,G=GX)
        with b.at((0,0,0),-(PI/8+q*PI/4)):
            r=A/C8;w=max(4.5,A*.085)
            rib(b,'brass',0,-r+w*.1,w,w*1.2,y0,y1+4,tip*1.7);b.box('gun',w*1.25,h*.3,w*.9,0,y0+h*.15,-r+w*.1,bev=.4,G=GX)
            for s in(-1,1):rib(b,'steel',s*w*.72,-r+w*.55,w*.35,w*.7,y0,y1-4,tip*.7)
            if lit:b.box('glowA',.6,h*.86,.5,0,y0+h*.46,-r-w*.5-.2,bev=0,G=GX)
def fin(b,x,w,prof,m='gun',edge='brass'):
    # buttress: a wall under a falling curve [(r,h)..] from the tower outwards
    for (r0,h0),(r1,h1) in zip(prof,prof[1:]):
        b.hull(m,[(x+s*w/2,y,-r) for s in(-1,1) for (r,h) in((r0,h0),(r1,h1)) for y in(-1.2,h)])
        b.beam(edge,(x,h0+.6,-r0+.3),(x,h1+.6,-r1-.3),w+1.8,3.)
        for s in(-1,1):b.beam('steel',(x+s*(w/2+.2),h0*.62,-r0),(x+s*(w/2+.2),h1*.62,-r1),.8,2.4)
    r,h=prof[-1];b.box(edge,w+3,h+9,7,x,(h+9)/2-1,-r-2,bev=.8,G=30);spike(b,edge,x,-r-2,w+3,7,h+8,h+30);b.box('glowA',.8,h*.8,.5,x,h*.45,-r-5.8,bev=0,G=GX)
def b200(b):
    b.prism('conc',[(-196*T8,-196),(196*T8,-196),(0,0)],-1.3,3);b.prism('gun',[(-188*T8,-188),(188*T8,-188),(0,0)],2.9,7)
    with b.at((0,0,0),-PI/4):
        b.prism('conc',[(-196*T8,-196),(196*T8,-196),(0,0)],-1.3,3);b.prism('gun',[(-188*T8,-188),(188*T8,-188),(0,0)],2.9,7)
    for q in(0,1):
        with b.at((0,0,0),-q*PI/4):
            b.box('glowA',188*2*T8-6,.5,.5,0,5,-188.2,bev=0,G=GX)
    OCT.extend([[196,-1.3,3],[188,3,7]])
    tier(b,140,7,58,7,rd=7,rw=5,tip=16,band=26,seed=1)
    tier(b,124,58,128,7,rd=6,rw=4.4,tip=22,band=36,seed=2)
    tier(b,108,128,214,7,rd=6,rw=4,tip=26,band=30,seed=3)
    tier(b,92,214,312,5,rd=5,rw=3.6,tip=0,band=33,seed=4)
    # corbels that carry the corner towers of the next module
    with b.at((0,0,0),-PI/4):
        b.hull('gun',[(x*k,y,-r) for x in(-1,1) for (k,y,r) in((8,222,88),(18,296,107),(18,313,107),(18,313,70),(8,222,70))])
        for x in(-12,0,12):b.beam('brass',(x*.5,226,-89),(x,294,-107.6),4,3)
        b.box('brass',38,5,9,0,309.4,-104.4,bev=.9,G=GX)
    # the avenue face: a tall gate with stacked chevrons
    z=-147
    b.box('dark',40,60,14,0,37,z,bev=0);b.box('glowA',22,40,.4,0,27,z-7.2,bev=0,G=GX)
    for i in range(-2,3):b.box('gun',1.1,42,1.6,i*5.2,28,z-7.8,bev=0,G=GX)
    for y in (17,27,37):b.box('gun',23,1.2,2.,0,y,z-7.8,bev=0,G=GX)
    for k in range(3):
        o=k*7;h=k*17
        for s in(-1,1):
            b.box('brass',5,48+h,20-k*4,s*(14+o),31+h/2,z-1.5+k*2,bev=.7,G=40)
            b.beam('brass',(s*(16.5+o),55+h,z-3+k*2),(0,80+h*1.25,z-3+k*2),17-k*4,5)
    b.hull('brass',[(-6,78,z-8),(6,78,z-8),(0,66,z-8),(0,140,z+2),(-6,78,z+6),(6,78,z+6)])
    FIN.append([0,0,20,140,157,60])
    # buttresses: a pair on every corner face, a lower pair beside every gate
    P=[(118,196),(128,150),(139,108),(150,76),(163,50),(178,30)]
    with b.at((0,0,0),-PI/4):
        for x in(-21,21):fin(b,x,8,P)
        fin(b,0,5,[(118,110),(140,70),(158,40),(170,22)],'dark','steel')
    for x in(-44,44):fin(b,x,7,[(120,150),(132,104),(146,66),(160,40),(174,24)])
    for s in(-1,1):FIN.append([PI/4,s*21,5,118,184,60]);FIN.append([0,s*44,4.5,120,180,45])
def turret(b,y0,y1,r,w,seed):
    # corner tower on the diagonal: a ribbed square pier set into the shaft, open louvres and windows between its ribs
    R=random.Random(seed);h=y1-y0;FIN.append([PI/4,0,w/2,r-w*.9,r+w*.5,y1])
    with b.at((0,0,0),-PI/4):
        b.box('dark',w,h,w*1.4,0,(y0+y1)/2,-r+w*.2,bev=0,G=60);zf=-r-w*.5
        for s in(-1,1):
            rib(b,'brass',s*w*.5,zf,w*.2,w*.26,y0,y1+6,34);rib(b,'steel',s*w*.24,zf,w*.09,w*.12,y0,y1-4,16);rib(b,'brass',s*w*.52,zf+w*.7,w*.14,w*.22,y0,y1-16,24)
        yb=y0+4
        while yb<y1-14:
            hh=min(34,y1-8-yb)
            b.pane(w*.36,hh,0,yb+hh/2,zf-.2,floor=6)
            for s in(-1,1):
                for j in range(int(hh//5)):b.box('brass',w*.2,1.3,1.4,s*w*.36,yb+2+j*5,zf-.4,bev=0,G=GX)
                b.pane(w*.5,hh,s*(w*.5+.2),yb+hh/2,zf+w*.34,ry=-s*PI/2,floor=6)
            b.box('steel',w*1.06,2.6,w*.3,0,yb+hh+2.4,zf+w*.04,bev=.4,G=GX);yb+=hh+5
        b.hull('brass',[(sx*w*.46,y1-1,-r+w*.2+sz*w*.64) for sx in(-1,1) for sz in(-1,1)]+[(sx*w*.2,y1+30,-r+w*.3+sz*w*.2) for sx in(-1,1) for sz in(-1,1)])
        b.cyl('steel',.7,2,60,0,y1+58,-r+w*.3,seg=8,G=GX);b.cyl('glowR',1.4,1.4,3,0,y1+89,-r+w*.3,seg=8)
def b201(b):
    H=403
    tier(b,72,0,200,5,rd=5,rw=4,tip=34,band=46,seed=11);tier(b,60,200,H,5,rd=4.5,rw=3.4,tip=0,band=44,seed=12)
    turret(b,0,150,88,36,31);turret(b,0,270,72,26,32)
    # collar with fins at the setback
    for y,A in((186,79),):
        for q in(0,1):
            with b.at((0,0,0),-q*PI/4):
                b.box('brass',2*A*T8,5,12,0,y,-A+6,bev=1.2,G=GX);b.box('dark',2*A*T8-1,3,11,0,y+4,-A+6.4,bev=0,G=GX);b.box('glowA',2*A*T8-3,.7,.5,0,y-3.2,-A+1,bev=0,G=GX)
                b.hull('brass',[(-4,y-46,-A+6),(4,y-46,-A+6),(-5,y+3,-A-2),(5,y+3,-A-2),(0,y+30,-A+1),(-4,y,-A+9),(4,y,-A+9)])
CK=.68
def b202(b):
    with b.at(sc=(CK,CK,CK)):crown(b)
    for o in OCT:o[:]=[v*CK for v in o]
def crown(b):
    # an angular head: two layers of slab plates open outwards from the shaft under a broad flat gallery block, a stepped cap and the masts
    tier(b,86,0,60,3,rd=3,rw=3,tip=0,band=20,seed=21)
    for A0,y0,A1,y1,f in((92,-70,112,14,.9),(88,-14,142,62,.93)):
        OCT.append([A0+(A1-A0)*.5,(y0+y1)/2,y1])
        for q in(0,1):
            with b.at((0,0,0),-q*PI/4):
                w0,w1=A0*T8*.9,A1*T8*f
                for s in(-1,1):
                    b.hull('brass',[(s*2.2,y0,-A0),(s*w0,y0+6,-A0),(s*2.2,y0,-A0+5),(s*w0,y0+6,-A0+5),(s*2.2,y1,-A1),(s*w1*.8,y1,-A1),(s*w1,y1-14,-A1+7),(s*2.2,y1,-A1+7),(s*w1*.8,y1,-A1+7),(s*w1,y1-14,-A1+13)])
                    for u in(.3,.62):b.beam('gun',(s*w0*u,y0+8,-A0-.9),(s*w1*u,y1-4,-A1-.9),3.4,2.2)
                b.beam('glowA',(0,y0+3,-A0+1),(0,y1-3,-A1+2),1.4,.8)
    for A,y0,y1 in((146,60,82),(138,82,118),(146,118,134),(104,134,160),(64,160,204),(40,204,246)):
        OCT.append([A,y0,y1]);W=2*A*T8;h=y1-y0;lip=A==146
        for q in(0,1):
            with b.at((0,0,0),-q*PI/4):
                b.box('brass' if lip else 'dark',W,h,9,0,(y0+y1)/2,-A+4.5,bev=0,G=40);b.prism('gun',[(-W/2,-A),(W/2,-A),(0,0)],y1-.6,y1+.5);b.prism('dark',[(-W/2,-A),(W/2,-A),(0,0)],y0,y0+1)
                if lip:
                    for k in(-1,0,1):b.box('steel',W*.29,h*.6,2.4,k*W*.32,(y0+y1)/2,-A-.8,bev=.7,G=GX)
                    b.box('glowA',W*.94,1.2,.6,0,y0+1.6 if y0<100 else y1-1.6,-A-.3,bev=0,G=GX);continue
                n=max(2,int(W//12));w=W/n-2.6;b.box('brass',W+1,4,5,0,y1-2,-A-1,bev=.9,G=GX)
                for i in range(n):
                    x=-W/2+W*(i+.5)/n;b.pane(w,h-7,x,(y0+y1)/2-1.5,-A-.25,floor=6)
                    if i:rib(b,'brass',x-W/n/2,-A-1.2,2.4,3.6,y0,y1-2,0 if y0<100 else 9)
            with b.at((0,0,0),-(PI/8+q*PI/4)):
                r=A/C8;rib(b,'brass',0,-r+1,7 if lip else 5,7 if lip else 5.4,y0-(8 if y0==60 else 0),y1+3,0 if y0<118 else 26)
    with b.at((0,0,0),-PI/4):  # corner masts
        b.box('gun',9,16,9,0,142,-130,bev=.8,G=GX);b.cyl('brass',1.2,3.4,170,0,235,-130,seg=8,G=GX);b.cyl('steel',.5,1,80,0,360,-130,seg=6,G=GX);b.cyl('glowR',1.8,1.8,4,0,402,-130,seg=8)
        for y in(180,225,270):b.cyl('brass',4.6,4.6,2.4,0,y,-130,seg=8,G=GX)
    # the centre spire: a quarter of an octagonal needle
    for r0,r1,y0,y1,m in((26,14,246,306,'brass'),(11,6,306,362,'brass'),(4,1.4,362,420,'steel')):
        for q in(0,1):
            with b.at((0,0,0),-q*PI/4):b.hull(m,[(s*r*T8,y,-r) for s in(-1,1) for (r,y) in((r0,y0),(r1,y1))]+[(0,y0,0),(0,y1,0)])
        OCT.append([r0,y0,y1])
    b.cyl('glowR',2,2,4,0,421,0,seg=8)
if __name__=='__main__':
    for nm,f,y in(('b200',b200,0),('b201',b201,312),('b202',b202,715)):
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        OCT.clear();FIN.clear();reset();b=Bld(nm);f(b);b.meta=dict(y=y,oct=[[round(v,2) for v in o] for o in OCT],fin=[[round(v,4) for v in o] for o in FIN]);export(b)
