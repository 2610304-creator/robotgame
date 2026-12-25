# b46: the works hall of map 2 (V368). It replaces the old showroom piece of the same name there (city-data goes before the showroom's data):
# same ground plan 120 x 70 m, same height; pale pilasters, window bands, a gate on both sides for robots, a hall one walks through,
# a glazed monitor on the roof, two stacks, three tanks.   python3 b46_works.py   then pack.mjs with PAT='^b(2|46)'
import sys
import b270_street as bs
from b270_street import *
from b275_blocks import frame,pier
from row_hall import fitbox
W,H_=72,52;F=G0;C=19.;Y1=24.;GX=7.;GH=14.   # body, floor, ceiling, wall top, half the gate's width, its height
OLD46={'s':63,'q':[-31207,31207,31883,-18204,18204]}
def machine(b,x,z,s=1,c='inB'):
    # a work cell: bed with a lit slot, a gantry over it, an arm beside it
    with b.at((x,F,z)):
        bx(b,'inC',9.,.5,5.,0,0,0,'fklrt');bx(b,c,8.4,2.,3.2,0,.5,0,'fklrt');bx(b,'glowC',6.4,.2,.12,0,1.5,-s*1.67,'fkut')
        for q in(-1,1):bx(b,'inS',.8,5.2,.9,q*3.4,2.5,0,'fklr')
        bx(b,'inS',7.8,1.,1.2,0,7.7,0,'fklrtu');bx(b,'inA',1.5,2.2,1.6,-.9,5.4,0,'fklru')
        bx(b,'inS',2.4,.9,1.5,.4,2.5,0,'fklrt')
    col(x-4.5,x+4.5,z-2.5,z+2.5,0,F+8.7);arm(b,x+6.6,F,z,6.,'inA');col(x+5.7,x+7.5,z-.9,z+.9,0,F+6)
def wall(b,L,n,R,gt):
    s=L/n;HO=[];h=3. if s>8.8 else 2.8
    for i in range(n):
        x=-L/2+s*(i+.5)
        if gt and abs(x)<GX+1:continue
        HO+=[(x-h,x+h,4.6,12.,'room'),(x-h,x+h,16.6,21.6,'room')]
    if gt and not bs.LO:HO.append((-GX,GX,F,GH,None))
    wallg(b,'conc',-L/2,L/2,F,Y1,HO,st=9.,dp=.8,R=R,nv=1,pw=3.)
    for i in range(1,n):
        x=-L/2+s*i
        if gt and abs(x)<.1:bx(b,'conc',1.8,Y1-15.8,1.,x,15.8,-.5,'flr');continue
        bx(b,'conc',1.8,Y1-F,1.,x,F,-.5,'flr')
        if not bs.LO:bx(b,'steel',2.1,2.2,1.2,x,F,-.6,'flrt')
    for i in range(n):
        x=-L/2+s*(i+.5);e=0 if 0<i<n-1 else .15;w=s-1.8-e;x+=e/2*(1 if i==0 else -1)
        if gt and abs(x)<GX+1:continue
        bx(b,'gun',w,1.9,.4,x,F,-.2,'ft');bx(b,'gun',w,2.2,.5,x,13.2,-.25,'fut')
def b46(b):
    LO=bs.LO;R=random.Random(46);OX[:]=[-20.,0.]
    slab(b,'conc',rect(-60,60,-35,35),0,F,'t' if LO else '')
    with b.at((-20,0,0)):
        # the yard round the hall; the hall has its own floor
        if not LO:
            for x0,x1,z0,z1 in((-40,80,-35,-26),(-40,80,26,35),(-40,-36,-26,26),(36,80,-26,26)):sheet(b,lambda u,v:(u,F,v),cuts(x0,x1,20),cuts(z0,z1,20),(0,1,0),'conc')
        zone(-34.8,34.8,F,C,-26,26,am=.12)
        if not LO:
            hall(b,-34.8,34.8,-24.8,24.8,F,C,[('f',-GX,GX,F,GH),('k',-GX,GX,F,GH)],dict(f=1.2,k=1.2,l=1,r=1),lambda u,v,s:'inC' if v<4. else 'inW',
                fm=lambda u,v:'inA' if 7.6<abs(u)<8.2 else 'inF',fx=(-8.2,-7.6,7.6,8.2),wv=(4.,),st=6.)
            for x in(-27,-13.5,13.5,27):
                for z in(-11,11):bx(b,'inS',1.4,C-1.2-F,1.4,x,F,z,'fklr');bx(b,'inA',1.7,2.,1.7,x,F+.6,z,'fklrt');col(x-.85,x+.85,z-.85,z+.85,0,C)
            for z in(-11,11):bx(b,'inC',69.4,1.2,1.,0,C-1.2,z,'fku')
            # crane bridge under the girders
            bx(b,'inA',1.4,1.5,21.,-20,C-3.,0,'lrtu');bx(b,'inC',2.4,1.1,2.4,-20,C-4.1,3,'fklrtu');bx(b,'inS',.5,3.,.5,-20,C-7.1,3,'fklru')
            for z in(-9.9,9.9):bx(b,'inA',2.6,.7,1.,-20,C-1.9,z,'fklr')
            for x,z,s,c in((-21,-17.5,-1,'inB'),(19,-17.5,-1,'inC'),(-23,17.5,1,'inC'),(17,17.5,1,'inB')):machine(b,x,z,s,c)
            for x,z,w,h in((31,3,4,3.4),(31,-3,4,2.2),(-31,2,3.6,2.8)):bx(b,'inB',w,h,3.6,x,F,z,'fklrt');bx(b,'inC',w+.2,.3,3.8,x,F+h*.6,z,'fklrtu');col(x-w/2,x+w/2,z-1.9,z+1.9,0,F+h)
        for x in(-28,-17,-5.6,5.6,17,28):
            for z in(-18,-5,5,18):lamp(b,x,C,z,6.6,.7,I=62)
        # walls
        for f,L,n in(('f',W,8),('k',W,8),('l',H_,6),('r',H_,6)):
            with frame(b,f,W,H_):
                g=f in'fk';wall(b,L,n,R,g)
                if not g:continue
                if LO:bx(b,'dark',2*GX,GH-F,.1,0,F,-.05,'f');bx(b,'glowA',2*GX,3.4,.1,0,9.6,-.16,'f')
                else:
                    for s in(-1,1):bx(b,'steel',1.3,GH-F,1.7,s*(GX+.65),F,-.85,'flr');bx(b,'glowA',.2,9.,.12,s*(GX+.65),F+2.4,-1.75,'flrtu')
                    b.cyl('inS',.9,.9,2*GX+1.,0,GH+1.05,2.15,rz=PI/2,seg=8,G=99)
                bx(b,'steel',2*GX+2.6,1.6,1.7,0,GH,-.85,'flrtu');bx(b,'glowA',2*GX-1,.3,.12,0,GH+.6,-1.75,'futlr')
                if f=='f':bs.b260_row.icon(b,'tool',-4.5,20.,-.3,3.4);bs.b260_row.icon(b,'whl',4.5,20.,-.3,3.4)
        pier(b,W,H_,F,Y1,a=2.3,m='conc',o=1.2)
        # cornice, roof, parapet, monitor with glass on its long sides
        slab(b,'conc',rect(-37.6,37.6,-27.6,27.6),Y1,Y1+1.3,'t' if LO else 'tu');Y=Y1+1.3
        slab(b,'dark',rect(-36.7,36.7,-26.7,26.7),Y1,Y+.15,'t')
        ring(b,'gun',rect(-37.2,37.2,-27.2,27.2),rect(-36.6,36.6,-26.6,26.6),Y,Y+1.1)
        for ry in(0,PI):
            with b.at((0,0,0),ry):
                with b.at((0,0,-8)):
                    room(b,-30,30,Y+1.2,Y+4.8,0,20,1,R);bx(b,'gun',60,1.2,.5,0,Y,-.25,'ft');bx(b,'steel',60,.9,.5,0,Y+4.8,-.25,'fu')
                    for i in range(0 if not LO else 99,11):bx(b,'steel',.7,5.7,.7,-30+6*i+(.35 if i==0 else -.35 if i==10 else 0),Y,-.35,'flr')
        for s in(-1,1):bx(b,'gun',.1,5.7,16.,s*29.95,Y,0,'l' if s<0 else 'r')
        slab(b,'conc',rect(-31,31,-9.2,9.2),Y+5.7,Y+6.6,'t' if LO else 'tu')
        # stacks on their footings, each with two steel hoops and a warning light
        T=61.3004
        for x in(-24,-10):
            bx(b,'gun',8.4,2.6,8.4,x,Y,18,'fklrt');q=6 if LO else 10
            b.lathe('conc',[(3.,0),(2.5,T-1.4-Y-2.6)],x,Y+2.6,18,seg=q,caps=False);b.lathe('steel',[(2.9,0),(2.9,1.4),(1.9,1.4)],x,T-1.4,18,seg=q,caps=False)
            if not LO:
                annulus(b,'steel',2.3,2.9,x,T-1.4,18,q,(0,-1,0));annulus(b,'dark',0,1.95,x,T-.5,18,q)
                for y in(38.,48.):b.lathe('steel',[(2.6,0),(3.05,0),(3.05,.8),(2.6,.8)],x,y,18,seg=q,caps=False)
                bx(b,'glowR',.7,.5,.4,x,T-2.9,15.4,'flrtu')
        if not LO:
            for x in(10,16,22,28):bs.b260_row.acu(b,x,Y,18,4.)
            bx(b,'steel',1.6,1.6,14.,4,Y+.6,18,'fklrt')
            for z in(13,18,23):bx(b,'gun',2.2,.6,.8,4,Y,z,'fklr')
        # tanks in the yard and their pipes to the wall
        for z in(-20,0,20):
            q=8 if LO else 14;b.lathe('conc',[(7,0),(7,17),(4.2,19.6),(.01,19.6)],60,F,z,seg=q,caps=False)
            if LO:continue
            for y in(0,8.,16.):b.lathe('steel',[(6.8,0),(7.4,0),(7.4,.8),(6.8,.8)],60,F+y,z,seg=q,caps=False)
            bx(b,'steel',16.8,.9,.9,44.9,F+10.4,z,'fktu');bx(b,'gun',1.2,F+10.05,1.2,44.,F,z,'fklr');bx(b,'glowG',.12,3.,.6,52.7,F+3.5,z,'fkltu')
    # colliders (the slab first: it is the planning box too)
    col(-40,80,-35,35,0,F);COL.insert(0,COL.pop())
    for a in((-37.2,-GX-1.3),(GX+1.3,37.2)):
        for z in((-27,-24.8),(24.8,27)):col(*a,*z,0,C)
    for s in(-1,1):
        for z in((-27,-24.8),(24.8,27)):col(min(s*GX,s*8.3),max(s*GX,s*8.3),*z,0,C)
        col(min(s*34.8,s*37.2),max(s*34.8,s*37.2),-24.8,24.8,0,C)
    for z in((-27,-24.8),(24.8,27)):col(-GX,GX,*z,GH,C)
    col(-37.6,37.6,-27.6,27.6,C,Y1+1.3);col(-31,31,-9.2,9.2,Y1,Y1+7.9)
    for x in(-24,-10):col(x-4.2,x+4.2,13.8,22.2,Y1,Y1+3.9);col(x-2.7,x+2.7,15.3,20.7,Y1,61.3)
    for z in(-20,0,20):
        col(53.4,66.6,z-3.6,z+3.6,0,19.9);col(56.4,63.6,z-6.6,z+6.6,0,19.9);col(55,65,z-5.2,z+5.2,0,19.9);col(43.4,44.6,z-.6,z+.6,0,10.4)
if __name__=='__main__':
    for lo in(False,True):
        bs.LO=bs.b260_row.LO=lo;reset();COL.clear();LAMPS.clear();ZONES.clear();OX[:]=[0.,0.];b=Bld('b46'+('_l' if lo else ''));b46(b);K=[list(c) for c in COL]
        b.meta={} if lo else dict(box=[K[0]],col=K);export(b,lod=False);trim(b.name)
        if lo:fitbox(b.name,OLD46)
        xs=[v.co for v in b.bm.verts];print('  ',[round(f(v[i] for v in xs),3) for i in range(3) for f in(min,max)])
