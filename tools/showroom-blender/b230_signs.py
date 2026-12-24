# Small coloured signs for the towers of map 2 and the cars that fly over it (V354): src/09d6e-signs-air.js
#   python3 b230_signs.py   (after b210_towers.py: the places are measured on its exports)
#   then PAT='^b2[0-3]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
#   b230 board: 1 x 1 x 1, flat on a wall; the wall is z = 0, the lit face looks along +z     b231 blade: stands out from the wall along +z,
#   lit on both sides (x); the game gives every sign its size.    b232 car 13 m, b233 van 24 m, b234 freighter 44 m: nose towards +z
# meta.slots of b230: per tower model the places where a sign fits. Rays against the real triangles of the near and the light model make
# sure that all of the sign's back meets the wall and that no rib, plate or wing comes through its face.
import sys,random
from b210_towers import *
from mathutils.bvhtree import BVHTree
def tris(n):
    h=json.load(open(os.path.join(OUT,n+'.json')));B=open(os.path.join(OUT,n+'.bin'),'rb').read();V=[];T=[]
    for m in h['parts'][0]['mats']:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st'])[:,:6].copy().view(np.int16).reshape(-1,3)/32767*h['s'];i=np.frombuffer(B,np.uint32,m['ni'],m['ib']).reshape(-1,3)+len(V)
        V+=[tuple(map(float,v)) for v in a];T+=[tuple(map(int,t)) for t in i]
    return BVHTree.FromPolygons(V,T)
def slots(n,seed):
    # [kind 0 board / 1 blade, side 0-3, u along the wall, y, distance of the wall, depth clear of ribs, width, height]
    R=random.Random(seed);box=json.load(open(os.path.join(OUT,n+'.json')))['meta']['box'];BV=[tris(n),tris(n+'_l')];out=[];used=[];H=max(b[5] for b in box)
    for t in range(26000):
        if len(out)>=64:break
        bi=R.randrange(len(box));x,z,hx,hz,y0,y1=box[bi];k=R.randrange(4);a=k*PI/2;nx,nz=-math.sin(a),-math.cos(a);rx,rz=math.cos(a),-math.sin(a);hw,hd=(hx,hz) if k%2==0 else (hz,hx)
        kind=1 if R.random()<.45 else 0
        if kind:w,h=1.3,R.uniform(15,27);
        else:
            w,h=R.choice(((R.uniform(5,7),R.uniform(14,22)),(R.uniform(12,17),R.uniform(4,6)),(R.uniform(8,11),R.uniform(9,13))))
        lo,hi=max(y0+5,33)+h/2,min(y1-10,H*.93)-h/2
        if hi<=lo or hw<w/2+6:continue
        u=R.uniform(-1,1)*(hw-w/2-5.5);y=lo+(hi-lo)*R.random()**.85;cu=x*rx+z*rz+u;D=x*nx+z*nz+hd
        if any(q[0]==k and abs(q[1]-D)<14 and abs(q[2]-cu)<(q[4]+w)/2+6 and abs(q[3]-y)<(q[5]+h)/2+7 for q in used):continue
        ok=True;dm=0
        mw=w/2+(.5 if kind==0 else .8)
        ni=max(4,math.ceil(mw*2/.7));nj=math.ceil((h+.8)/.55)
        for i in range(ni+1):
            for j in range(nj+1):
                uu=cu+mw*(2*i/ni-1);yy=y+(h/2+.4)*(2*j/nj-1)
                for bv in BV:
                    p,_,_,d=bv.ray_cast(Vector((rx*uu+nx*(D+60),yy,rz*uu+nz*(D+60))),Vector((-nx,0,-nz)))
                    e=60-d if p is not None else -99
                    if e<-.2 or e>(2.4 if kind else 4.2):ok=False;break
                    dm=max(dm,e)
                if not ok:break
            if not ok:break
        # a blade needs open air on both sides as well
        if ok and kind:
            for s in(-1,1):
                for bv in BV:
                    if bv.ray_cast(Vector((rx*cu+nx*(D+6.5),y,rz*cu+nz*(D+6.5))),Vector((rx*s,0,rz*s)),12)[0] is not None:ok=False
        if not ok:continue
        used.append((k,D,cu,y,w,h));out.append([kind,k,round(cu,2),round(y,2),round(D,2),round(dm+(4.5 if kind else .45),2),round(w,2),round(h,2)])
    print(n,'slots',len(out),'boards',sum(1-o[0] for o in out));return out
def b230(b):
    # body to the wall, a rim round the face, the lit face set back in it
    e=.03;bx(b,'gun',1,1,.94,0,-.5,.47,'lrtu')
    for s in(-1,1):bx(b,'steel',e,1,.06,s*(.5-e/2),-.5,.97,'klr');bx(b,'steel',1-2*e,e,.06,0,(.5-e if s>0 else -.5),.97,'ktu')
    quad4(b,'glowA',[(-.5+e,-.5+e,.95),(.5-e,-.5+e,.95),(.5-e,.5-e,.95),(-.5+e,.5-e,.95)],(0,0,1))
def b231(b):
    # z 0 the wall, .3 .. 1 the lit part; two arms and a spine carry it
    bx(b,'gun',.5,1,.3,0,-.5,.15,'lrtu');e=.02
    for s in(-1,1):bx(b,'steel',1,e,.7,0,(.5-e if s>0 else -.5),.65,'lrtuf');quad4(b,'glowA',[(s*.4,-.5+e,.34),(s*.4,-.5+e,.96),(s*.4,.5-e,.96),(s*.4,.5-e,.34)],(s,0,0))
    bx(b,'steel',1,1-2*e,.04,0,-.5+e,.98,'fklr');bx(b,'steel',1,1-2*e,.04,0,-.5+e,.32,'fklr')
def loft(b,m,S,n=12,p=2.6):
    if LO:
        n=6
        if m=='steel':S=[S[1],S[2]]
        elif len(S)>4:S=[S[0],*S[1:-1:2],S[-1]]
    # smooth body: cross-sections (z, half width, y bottom, y top) as superellipses, closed at both ends
    prev=None
    for q,(z,w,y0,y1) in enumerate(S):
        r=[]
        for i in range(n):
            a=TAU*(i+.5)/n;c,s=math.cos(a),math.sin(a);r.append(b.bm.verts.new(b.M@Vector((w*math.copysign(abs(c)**(2/p),c),(y0+y1)/2+(y1-y0)/2*math.copysign(abs(s)**(2/p),s),z))))
        if prev:
            for i in range(n):b._f([prev[i],prev[(i+1)%n],r[(i+1)%n],r[i]],m)
        if q==0:b._f(r[::-1],m)
        prev=r
    b._f(prev,m)
def b232(b):
    loft(b,'gun',[(-6.4,1.9,.5,1.8),(-5.6,2.7,0,2.3),(-2,3.,-.1,2.5),(2.4,2.9,-.1,2.1),(5.4,2.3,.1,1.5),(6.5,1.5,.4,1.1)])
    loft(b,'glass',[(-4.2,1.4,1.7,2.3),(-2.4,2.,1.7,3.5),(.4,1.9,1.7,3.4),(3.4,1.4,1.2,1.9)],n=10)
    for s in(-1,1):
        with b.at((s*2.9,0,0)):loft(b,'steel',[(-6.1,.4,.4,1.2),(-4.6,.85,.1,1.5),(-1.6,.75,.1,1.4),(-.4,.3,.4,1.)],n=8)
        bx(b,'glowR',.9,.5,.12,s*2.9,.55,-6.14,'f');bx(b,'glowW',.8,.24,.14,s*1.25,.72,6.45,'kt')
    bx(b,'glowA',.5,.2,6.,0,-.26,-.6,'uflkr')
def b233(b):
    loft(b,'gun',[(-11.6,2.7,.6,4.2),(-10.4,3.5,0,5.),(5.,3.5,0,5.1),(8.4,3.3,0,4.2),(11.2,2.5,.3,2.2),(12.,1.8,.7,1.6)],p=4.)
    loft(b,'glass',[(6.6,2.7,3.2,4.8),(8.6,2.8,2.6,4.35),(10.4,2.2,1.8,2.9)],n=10,p=3.4)
    for s in(-1,1):
        with b.at((s*3.6,0,0)):loft(b,'steel',[(-11.4,.6,.5,1.9),(-9.4,1.2,0,2.4),(2.,1.1,0,2.2),(4.4,.4,.5,1.4)],n=8)
        bx(b,'glowR',1.1,.8,.14,s*3.6,.8,-11.45,'f');bx(b,'glowW',1.,.3,.16,s*1.5,1.,11.95,'kt');bx(b,'glowA',.12,.3,11,s*3.53,3.4,-3,'lr');bx(b,'steel',.5,1.9,2.6,s*3.35,2.5,4.2,'fklrtu')
    for z in(-9,-5.6,-2.2,1.2):bx(b,'steel',5.2,.36,1.1,0,4.86,z,'fklrt')
    bx(b,'glowA',.6,.24,14,0,-.2,-1.5,'uflkr')
def b234(b):
    loft(b,'gun',[(-21.5,4.2,1.4,6.),(-19,6.2,.2,7.6),(9,6.,0,7.4),(17,4.6,.6,5.4),(21.5,2.2,1.6,3.6)],p=4.4)
    loft(b,'dark',[(-15,3.4,7.,10.4),(-13.6,4.,7.,11.),(-7,4.,7.,11.),(-4.,2.8,6.8,8.6)],p=4.4)
    loft(b,'glass',[(-6.2,3.,8.2,10.2),(-4.4,2.6,7.6,9.4)],n=10,p=4)
    for z in(0,4,8):bx(b,'steel',10.6,.7,2.6,0,7.,z-2,'fklrt')
    for s in(-1,1):
        with b.at((s*6.4,0,0)):loft(b,'steel',[(-21,1.1,1.2,4.),(-18,2.,.4,5.),(-6,1.8,.4,4.6),(-2,.6,1.4,3.2)],n=8)
        bx(b,'glowA',2.,1.5,.2,s*6.4,1.9,-21.05,'f');bx(b,'glowW',1.4,.4,.3,s*1.1,2.3,21.4,'kt')
        # hatches set into the flank and a row of cabin lights above them
        for z in(.6,4.4,8.2):bx(b,'steel',1.,3.2,3.,s*5.75,2.2,z,'fklrtu')
        if not LO:
            for z in range(-1,8,2):bx(b,'glowA',.5,.45,1.1,s*5.78,6.05,z,'fklrtu')
    for z in(-17.4,):bx(b,'steel',9.4,.6,1.4,0,7.1,z,'fklrt')
    bx(b,'glowA',.9,.4,26,0,-.2,-3,'uflkr')
if __name__=='__main__':
    SL={n:slots(n,i+11) for i,n in enumerate(CLS)}
    for nm,LO in[(n,l) for n in('b230','b231','b232','b233','b234') for l in(False,True) if n>'b231' or not l]:
        reset();b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta=dict(slots=SL) if nm=='b230' else {};export(b,lod=False)
