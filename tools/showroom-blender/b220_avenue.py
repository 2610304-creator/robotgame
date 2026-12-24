# The grand avenue to the golden tower (V352): parts that src/09d6d-avenue.js repeats along the way.
#   python3 b220_avenue.py [names]   then   PAT='^b2[0-2]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# x across the road, z along it (outwards), y = 0 the road's surface.
#   b220 pylon: a black slab, its road side towards -x; floodlamps on its plinth, a slot of light in the road side
#   b221 one bay of the road, 44 m long (closed all round; the game shears it on the slope, so bays always meet)
#   b225 the steps from the road (z = 0) up to the tower's platform (z = -26, 6.6 m higher)
#   b222 pier, 40 m piece (stacked downwards)    b223 pier head    b224 the wall at the lower end, open for the skyway
import sys
from b210_towers import *
L=44.
def b220(b):
    b.box('gun',15.6,1.9,12.4,.4,1.35,0,bev=.25);b.box('gun',14.,1.2,10.6,.4,2.7,0,bev=.2)
    # main slab, its top cut at a slant: high on the road side
    z=3.7;b.hull('dark',[(x,y,s*z) for x,y in((-5.6,3),(6.2,3),(-5.6,62),(6.2,53)) for s in(-1,1)])
    # flanges of the light slot, a second lower slab on the outside
    for s in(-1,1):b.hull('gun',[(x,y,s*k) for x,y in((-6.7,3),(-5.4,3),(-6.7,60.4),(-5.4,59.4)) for k in(1.1,3.2)])
    b.hull('gun',[(x,y,s*2.3) for x,y in((6,3),(8.4,3),(6,44),(8.4,41)) for s in(-1,1)])
    quad4(b,'glowA',[(-6.45,4,-1.1),(-6.45,4,1.1),(-6.45,56,1.1),(-6.45,56,-1.1)],(-1,0,0))
    b.hull('gun',[(x,y,s*.24) for x,y in((-6.72,3),(-6.3,3),(-6.72,60.4),(-6.3,60.1)) for s in(-1,1)])
    # shadow joints round the slab
    for y in(17,31,45):
        for s in(-1,1):bx(b,'gun',11.2,.5,.16,.3,y,s*3.78,'fktu')
    # lamps
    for s in(-1,1):
        for x in(-3,3.4):
            b.box('gun',2.6,.8,1.1,x,3.65,s*4.72,bev=.12);quad4(b,'glowA',[(x-1.1,4.08,s*4.3),(x+1.1,4.08,s*4.3),(x+1.1,4.08,s*5.14),(x-1.1,4.08,s*5.14)],(0,1,0))
def b221(b):
    h=L/2;R=33.;W=52.
    quad4(b,'asph',[(-R,0,-h),(R,0,-h),(R,0,h),(-R,0,h)],(0,1,0),[(-R/8,-h/8),(R/8,-h/8),(R/8,h/8),(-R/8,h/8)])
    for s in(-1,1):
        bx(b,'steel',2.,.6,L,s*20,0,0,'lrt')
        # kerb with a line of light, terrace, parapet
        bx(b,'gun',2.,.7,L,s*(R+1),0,0,'lr' if s>0 else 'lr');bx(b,'glowA',.34,.09,L,s*(R+.5),.7,0,'lrt')
        X=[(s*x,y) for x,y in((R,.7),(50.4,.7))];quad4(b,'gun',[(X[0][0],.7,-h),(X[1][0],.7,-h),(X[1][0],.7,h),(X[0][0],.7,h)],(0,1,0))
        bx(b,'gun',1.6,2.1,L,s*51.2,.7,0,'lrt');bx(b,'steel',2.1,.4,L,s*51.2,2.8,0,'lrtu')
        # side: fascia, a line of light under it, the sloping underside
        quad4(b,'gun',[(s*W,.7,-h),(s*W,.7,h),(s*W,-5,h),(s*W,-5,-h)],(s,0,0));bx(b,'glowA',.3,.5,L,s*(W+.15),-3.4,0,'lrtu')
        quad4(b,'dark',[(s*W,-5,-h),(s*W,-5,h),(s*30,-10.5,h),(s*30,-10.5,-h)],(s*.2,-1,0))
        bx(b,'gun',2.4,2.2,L,s*17,-12.7,0,'lru')
        for z in(-11,11):b.hull('gun',[(s*x,y,z+k) for x,y in((51.4,-4.8),(51.4,-6.4),(29,-10.),(29,-12.2)) for k in(-.9,.9)])
    quad4(b,'dark',[(-30,-10.5,-h),(30,-10.5,-h),(30,-10.5,h),(-30,-10.5,h)],(0,-1,0))
    for z in(-11,11):bx(b,'gun',60,1.7,1.8,0,-12.2,z,'fku')
    # lane lines: dashes, two to a bay
    for x in(-26.5,-13.3,-6.7,6.7,13.3,26.5):
        for z in(-11,11):quad4(b,'paintW',[(x-.22,.04,z-5.5),(x+.22,.04,z-5.5),(x+.22,.04,z+5.5),(x-.22,.04,z+5.5)],(0,1,0))
    for x in(-.55,.55):quad4(b,'paintY',[(x-.17,.04,-h),(x+.17,.04,-h),(x+.17,.04,h),(x-.17,.04,h)],(0,1,0))
    # joints across the road, one per bay
    bx(b,'steel',66,.07,.9,0,0,-h+1.2,'fkt')
    for s in(-1,1):
        for y0,y1,w in((-5,.7,W),):quad4(b,'gun',[(-w,y0,s*h),(w,y0,s*h),(w,y1-.72,s*h),(-w,y1-.72,s*h)],(0,0,s))
        quad4(b,'gun',[(-W,-5,s*h),(W,-5,s*h),(30,-10.5,s*h),(-30,-10.5,s*h)],(0,0,s))
        for t in(-1,1):quad4(b,'gun',[(t*R,-.02,s*h),(t*W,-.02,s*h),(t*W,.7,s*h),(t*R,.7,s*h)],(0,0,s))
def b222(b):
    # top at y = 0, foot at -40
    for m,w,d in(('gun',16.,28.),):
        c=3.2;P=[(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
        for i in range(8):
            (x0,z0),(x1,z1)=P[i],P[(i+1)%8];quad4(b,m,[(x0,-40,z0),(x1,-40,z1),(x1,0,z1),(x0,0,z0)],((x0+x1)/2/w,0,(z0+z1)/2/d))
    for s in(-1,1):
        for z in(-7,0,7):bx(b,'dark',.6,37,3.4,s*8.3,-39,z,'lrfkt')
        bx(b,'dark',5.,37,.6,0,-39,s*14.3,'lrfkt')
    b.hull('steel',[(x,y,z) for y in(-2,-.4) for x,z in((-5.2,-14.7),(5.2,-14.7),(8.7,-11.2),(8.7,11.2),(5.2,14.7),(-5.2,14.7),(-8.7,11.2),(-8.7,-11.2))])
def b223(b):
    # carries the bay from below: top at y = 0 (inside the bay), the pier starts at -30
    b.hull('gun',[(x,-30,z) for x in(-8.6,8.6) for z in(-14.6,14.6)]+[(x,-9,z) for x in(-30,30) for z in(-15,15)]+[(x,0,z) for x in(-30,30) for z in(-15,15)])
    for s in(-1,1):b.hull('gun',[(s*x,y,z) for x,y in((29,-8.6),(29,-1),(47,-1),(47,-2.6)) for z in(-6,6)])
def b224(b):
    for s in(-1,1):
        b.box('gun',35.5,19,7,s*35.2,-6.1,0,bev=.5);bx(b,'steel',36.,.7,7.8,s*35.2,3.4,0,'fklrtu');bx(b,'glowA',30,.5,.3,s*35.2,-3.4,3.65,'ktu')
    # the plate that carries the road over to the skyway, which starts 6 m from the last bay (z = 2.6)
    bx(b,'gun',35.2,12.6,6.,0,-12.6,-.4,'fkt')
def b225(b):
    n=10;t=26./n;r=.66
    for i in range(n):
        z=-t*i;y=r*(i+1);quad4(b,'gun',[(-33,y-r,z),(33,y-r,z),(33,y,z),(-33,y,z)],(0,0,1));quad4(b,'gun',[(-33,y,z),(33,y,z),(33,y,z-t),(-33,y,z-t)],(0,1,0))
        bx(b,'glowA',64.,.12,.1,0,y-.2,z+.05,'ktu')
    for s in(-1,1):
        b.hull('dark',[(s*x,y,z) for x in(33,38) for y,z in((-1,0),(8.6,0),(8.6,-25.9),(-1,-25.9))]);bx(b,'steel',5.6,.5,26.4,s*35.5,8.6,-12.8,'fklrtu')
if __name__=='__main__':
    for nm in('b220','b221','b222','b223','b224','b225'):
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        reset();b=Bld(nm);globals()[nm](b);b.meta={};export(b,lod=False)
