# Street-row buildings of map 2, made to stand wall to wall (V359):
#   b260 corner building 40 x 40 x 46 m, its (+x,-z) corner cut by 10 m, entrance in the cut; fronts towards -z and +x, plain towards -x and +z
#   b261 infill 24 wide x 30 deep x 34 m    b262 low workshop 16 wide x 28 deep x 18 m: front -z, side walls blind and flat
#   python3 b260_row.py [names]   then   PAT='^b2[0-6]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# Origin = centre of the footprint, y = 0 the ground. A street wall lies 1 m inside the footprint, so piers, sills and cornices end on it;
# only canopies and signs reach further (above 9.6 m). meta.box = colliders [x, z, half x, half z, y0, y1]. Faces nobody can see are not made.
import sys
import kit
from b210_towers import *
LO=False;BOX=[]
S2=math.sqrt(2)
# baked shade: points hidden inside another part would blacken the whole face they belong to
_bk=kit._bake
def _bake(bs):
    r=_bk(bs)
    for a in r:a[a<.1]=.62;np.maximum(a,.34,out=a)
    return r
kit._bake=_bake
def trim(nm):
    # makes the pack small: positions on a 24 mm grid, the shade in 8 steps, the two triangles of a sheet side by side with the same start
    p=os.path.join(OUT,nm+'.bin');B=bytearray(open(p,'rb').read())
    for m in json.load(open(os.path.join(OUT,nm+'.json')))['parts'][0]['mats']:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']);q=a[:,:6].copy().view(np.int16);a[:,:6]=np.clip(np.round(q/16)*16,-32752,32752).astype(np.int16).view(np.uint8).reshape(-1,6)
        if not (a[:,6]==255).all():a[:,6]=a[:,6]//32*32+31
        I=np.frombuffer(B,np.uint32,m['ni'],m['ib']);T=[tuple(map(int,v)) for v in I.reshape(-1,3)];by={};out=[];rest=[];done=set()
        for k,f in enumerate(T):
            for v in f:by.setdefault(v,set()).add(k)
        for k,f in enumerate(T):
            if k in done:continue
            N=set().union(*(by[v] for v in f));e=[v for v in f if len(by[v])==1]
            if len(N)==2 and len(e)==1:
                g=T[(N-{k}).pop()];s=f.index(e[0]);d=[v for v in g if v not in f]
                if len(d)==1 and len(by[d[0]])==1 and all(len(by[v])==2 for v in g if v!=d[0]):done|=N;L=(f[s],f[(s+1)%3],d[0],f[(s+2)%3]);out+=[L[0],L[1],L[2],L[0],L[2],L[3]];continue
            done.add(k);rest+=f
        I[:]=out+rest
    open(p,'wb').write(B)
def ring(b,m,O,I,y0,y1,inner=True):
    # a closed wall between two outlines (outer O, inner I) from y0 to y1, open below
    n=len(O);cx=sum(p[0] for p in O)/n;cz=sum(p[1] for p in O)/n
    for i in range(n):
        j=(i+1)%n;(ax,az),(bx_,bz)=O[i],O[j];(cx_,cz_),(dx,dz)=I[i],I[j];nx,nz=bz-az,-(bx_-ax)
        if nx*((ax+bx_)/2-cx)+nz*((az+bz)/2-cz)<0:nx,nz=-nx,-nz
        quad4(b,m,[(ax,y0,az),(bx_,y0,bz),(bx_,y1,bz),(ax,y1,az)],(nx,0,nz))
        if inner:quad4(b,m,[(cx_,y0,cz_),(dx,y0,dz),(dx,y1,dz),(cx_,y1,cz_)],(-nx,0,-nz))
        quad4(b,m,[(ax,y1,az),(bx_,y1,bz),(dx,y1,dz),(cx_,y1,cz_)],(0,1,0))
def slab(b,m,P,y0,y1,f='tu'):
    # outline P as a course from y0 to y1: its edge, top and underside
    n=len(P);cx=sum(p[0] for p in P)/n;cz=sum(p[1] for p in P)/n
    for i in range(n):
        (ax,az),(cx_,cz_)=P[i],P[(i+1)%n];quad4(b,m,[(ax,y0,az),(cx_,y0,cz_),(cx_,y1,cz_),(ax,y1,az)],((ax+cx_)/2-cx,0,(az+cz_)/2-cz))
    for c,y,s in(('t',y1,1),('u',y0,-1)):
        if c in f:quad4(b,m,[(x,y,z) for x,z in P],(0,s,0))
def rect(x0,x1,z0,z1):return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def room(b,a,c,y0,y1,z,nc,nv,R):
    u0,v0=R.randrange(90)*2,R.randrange(60);quad4(b,'room',[(a,y0,z),(c,y0,z),(c,y1,z),(a,y1,z)],(0,0,-1),[(u0,v0),(u0+nc,v0),(u0+nc,v0+nv),(u0,v0+nv)])
def plain(b,m,w,y0,y1,z,nx,ny):
    # a blind wall towards -z in a few sheets (the shade is baked at their corners)
    for i in range(nx):
        for j in range(ny):
            a,c=-w/2+w*i/nx,-w/2+w*(i+1)/nx;p,q=y0+(y1-y0)*j/ny,y0+(y1-y0)*(j+1)/ny;quad4(b,m,[(a,p,z),(c,p,z),(c,q,z),(a,q,z)],(0,0,-1))
# ---- everything below works in the frame of one street wall: x along it, the wall in the plane z = 0, the street towards -z ----
def floors(b,L,n,y0,fl,nf,R,rib='conc',rw=1.2,rd=.8,sp='gun',sh=1.5,balc=(),ends=False,panes=2,ac=.22,mul='dark',x0=0):
    s=L/n;y1=y0+fl*nf
    for i in range(n):
        x=x0-L/2+s*(i+.5);w=s-rw;bal=i in balc;room(b,x-s/2,x+s/2,y0,y1,0,panes,nf,R)
        if LO:continue
        for k in range(1,panes):bx(b,mul,.22,y1-y0,.22,x-s/2+s*k/panes,y0,-.11,'flr')
        for f in range(nf):
            y=y0+f*fl;bx(b,sp,w,sh,.42,x,y,-.21,'fut' if bal else 'fu')
            if bal and f:bx(b,'steel',w,.25,.98,x,y+.1,-.49,'fut');bx(b,'gun',w,1.15,.12,x,y+.35,-.92,'fkt')
            else:
                bx(b,'steel',w,.18,.62,x,y+sh,-.31,'fut')
                if f and R.random()<ac:
                    q=x+R.choice((-1,1))*(w/2-.95);bx(b,'steel',1.5,1.05,.46,q,y+.2,-.65,'flrtu');bx(b,'dark',1.,.7,.04,q-.1,y+.37,-.93,'f')
    if LO:
        for f in range(nf):bx(b,sp,L,sh+.18,.5,x0,y0+f*fl,-.25,'f')
    for i in range(0 if ends else 1,n+1 if ends else n):bx(b,rib,rw,y1-y0,rd,x0-L/2+s*i,y0,-rd/2,'flr')
G0=.6;GH=9.5   # floor of the shops, top of their openings
def recess(b,x,w,dp,m='gun',h=GH):
    for s in(-1,1):quad4(b,m,[(x+s*w/2,G0,0),(x+s*w/2,G0,dp),(x+s*w/2,h,dp),(x+s*w/2,h,0)],(-s,0,0))
    quad4(b,'dark',[(x-w/2,h,0),(x+w/2,h,0),(x+w/2,h,dp),(x-w/2,h,dp)],(0,-1,0))
def shopw(b,x,w,R,lit='glowA',n=3,seed=0):
    # display window: a lit back wall, goods on shelves in front of it, glazing bars, a panelled foot
    dp=1.5 if not LO else .02
    quad4(b,lit,[(x-w/2,G0,dp),(x+w/2,G0,dp),(x+w/2,GH,dp),(x-w/2,GH,dp)],(0,0,-1))
    bx(b,'gun',w,1.1,.34,x,G0,-.02,'ft');bx(b,'dark',w,.3,.2,x,6.9,.02,'fut')
    for k in range(1,n):bx(b,'dark',.3,GH-G0-1.1,.3,x-w/2+w*k/n,G0+1.1,0,'flr')
    if LO:return
    recess(b,x,w,dp)
    bx(b,'dark',w,1.5,.2,x,GH-1.5,dp-.12,'fu')
    for y in(3.4,5.4):bx(b,'dark',w*.94,.16,.7,x,y,dp-.37,'fut')
    # each shelf holds a few things of its own width
    n=max(3,round(w/2.1))
    for y in(G0+.02,3.56,5.56):
        for i in range(n):
            if R.random()<.18:continue
            g=R.uniform(.34,.68)*w/n;lo=y<1;h=R.uniform(1.6,2.5) if lo else R.uniform(.7,1.6);q=x+w*((i+.5)/n-.5)+R.uniform(-.12,.12)*w/n;c=R.choice(('dark','gun','red','steel','blue'))
            bx(b,c,g,h,.5,q,y,dp-.4,'frt')
            if h<1.2 and R.random()<.6:bx(b,'dark',g*.5,.45,.3,q+g*.1,y+h,dp-.4,'frt')
def door(b,x,w,h=GH-.7,lit='glowA',m='gun',acc='glowC'):
    # double door set back in the wall, lights in its leaves, a lit head
    dp=.9 if not LO else .02
    if not LO:recess(b,x,w,dp)
    quad4(b,'dark',[(x-w/2,G0,dp),(x+w/2,G0,dp),(x+w/2,GH,dp),(x-w/2,GH,dp)],(0,0,-1))
    for s in(-1,1):
        q=x+s*w*.25;lw=w*.5-.5;bx(b,m,lw,h-G0-.2,.2,q,G0+.05,dp-.1,'flrt')
        bx(b,lit,lw*.52,(h-G0)*.5,.06,q-s*lw*.08,G0+(h-G0)*.38,dp-.23,'f')
        if not LO:bx(b,'steel',.16,2.4,.2,q-s*lw*.42,G0+2.4,dp-.3,'flrtu');bx(b,'steel',lw*.8,.9,.05,q,G0+.6,dp-.225,'ft')
    bx(b,acc,w-.8,.22,.12,x,GH-.45,dp-.06,'fu')
def shutter(b,x,w,h=GH,m='steel',lit='glowA',seg=6):
    # sectional door in a frame: panels one above the other, the fourth with lights
    dp=.7 if not LO else .02;s=(h-G0)/seg
    if not LO:recess(b,x,w,dp)
    quad4(b,'dark',[(x-w/2,G0,dp),(x+w/2,G0,dp),(x+w/2,h,dp),(x-w/2,h,dp)],(0,0,-1))
    if LO:bx(b,m,w-.5,h-G0-.3,.1,x,G0,dp-.05,'f');bx(b,lit,w*.8,s*.5,.05,x,G0+s*3.25,dp-.13,'f');return
    for k in range(seg):
        bx(b,m,w-.4,s-.12,.22,x,G0+s*k+.04,dp-.11,'fut')
        if k==3:
            for i in range(4):bx(b,lit,w*.16,s*.5,.05,x+(i-1.5)*w*.22,G0+s*k+s*.24,dp-.245,'f')
def canopy(b,x,w,acc='glowA',out=3.3,m='dark',y=9.75):
    # wedge over a shop, thin at its lip, a light under the lip
    b.hull(m,[(x+s*w/2,yy,z) for s in(-1,1) for yy,z in((y,-.2),(y+1.,-.2),(y+.12,-out),(y+.42,-out))])
    bx(b,acc,w-.3,.14,.14,x,y-.02,-out+.45,'fuk')
    if not LO:
        for s in(-1,1):bx(b,'steel',.22,.4,out-.5,x+s*(w/2-.5),y-.22,-out/2,'lru')
def board(b,id,h,x,y,z,m='dark'):
    # lit sign on the wall; z = its back
    S=SIGNS[id];w=h*S['w']/S['h'];bx(b,m,w+.4,h+.4,.4,x,y-h/2-.2,z-.2,'f' if LO else 'flrtu');b.quad('sign',w,h,x,y,z-.48,uv=sign_uv(id));return w
def bladeS(b,id,h,x,y,z0=-.8,out=.55):
    # upright sign standing out from a pier, lit on both sides, on two arms
    S=SIGNS[id];w=h*S['w']/S['h'];c=z0-out-w/2
    bx(b,'dark',.4,h+.4,w+.3,x,y-h/2-.2,c,'fklrtu')
    for s in(-1,1):b.quad('sign',w,h,x+s*.28,y,c,ry=-s*PI/2,uv=sign_uv(id))
    if not LO:
        for yy in(y-h/2+.8,y+h/2-.8):bx(b,'steel',.24,.24,out+.3,x,yy,z0-out/2,'lrtu')
def acu(b,x,y,z,w=3.,ry=0):
    with b.at((x,y,z),ry):
        bx(b,'gun',w*1.05,.35,w*.75,0,0,0,'fklr');bx(b,'steel',w,w*.55,w*.7,0,.35,0,'fklrt')
        if not LO:
            b.cyl('dark',w*.26,w*.26,.2,0,.35+w*.55+.1,0,seg=8);bx(b,'dark',w*.8,w*.35,.05,0,.35+w*.1,-w*.35-.05,'f')
def tank(b,x,y,z,r=2.6,h=1.5,m='steel',g=.7):
    n=10 if not LO else 6
    for sx in(-1,1):
        for sz in(-1,1):bx(b,'gun',.3,g,.3,x+sx*r*.6,y,z+sz*r*.6,'fklr')
    b.lathe(m,[(r,g),(r,g+h),(r*.55,g+h+r*.32)],x,y,z,seg=n)
# ---------------------------------------------------------------- the corner building
def fp(a,c=None):
    # its outline, the three street walls set in by a, the two plain ones by c
    c=a if c is None else c;k=10+a-S2*a;return [(-20+c,-20+a),(k,-20+a),(20-a,-k),(20-a,20-c),(-20+c,20-c)]
def b260(b):
    R=random.Random(260);L=29.286;Y0=13.4;FL=4.7;Y1=Y0+6*FL
    slab(b,'conc',fp(0),0,G0,'t')
    W=((-5.057,-19,0,L),(19,5.057,-PI/2,L),(14.293,-14.293,-PI/4,13.314))
    s=L/5
    for k,(x,z,ry,w) in enumerate(W):
        with b.at((x,0,z),ry):
            if k<2:
                floors(b,w,5,Y0,FL,6,R,balc=(1+k*2,),ac=.2)
                e=1 if k==0 else -1    # the side on which the cut corner lies (local x)
                if k==0:sp=((-1.5*s,2*s),(.5*s,2*s),(2*s,s))
                else:sp=((-2*s,s),(-.5*s,2*s),(1.5*s,2*s))
                bx(b,'gun',w,Y0-1-GH,.3,0,GH,-.15,'f' if LO else 'fu')
                for i,(u,sw) in enumerate(sp):
                    ow=sw-1.5
                    if sw<7:
                        (door if k==0 else shutter)(b,u,ow)
                    else:
                        shopw(b,u,ow,R,n=4);canopy(b,u,ow+.8,acc=('glowA','glowC','glowA','glowG')[k*2+(i>0)])
                        board(b,(('noodle','open'),('hab_h1','depot'))[k][i if k==0 else i-1],1.4,u,11.5,-.3)
                for u in (-2.5*s,-.5*s,1.5*s,2.5*s) if k==0 else (-2.5*s,-1.5*s,.5*s,2.5*s):
                    if abs(abs(u)-2.5*s)<.1 and (u>0)==(e>0):continue
                    q=u+(0 if abs(u)<2.4*s else .75 if u<0 else -.75);bx(b,'conc',1.5,Y0-1-G0,.8,q,G0,-.4,'flr')
                q=-e*(2.5*s-.6);bx(b,'conc',1.2,Y1-Y0,.8,q,Y0,-.4,'flr')
                bladeS(b,('bar','kr3')[k],7,(-.5*s,.5*s)[k],25.5,out=.4)
            else:
                # the cut corner: portal below, a glazed bay with fins above it
                floors(b,w,3,Y0,FL,6,R,rib='steel',rw=.5,rd=.55,sh=1.05,panes=2,ac=0)
                door(b,0,6.8)
                for s_ in(-1,1):bx(b,'conc',1.95,10.1-G0,.95,s_*4.375,G0,-.475,'flrt')
                bx(b,'gun',w,Y0-1-GH,.3,0,GH,-.15,'fu')
                canopy(b,0,10.4,acc='glowA',out=3.3,y=10.2);board(b,'gate2',1.1,0,11.7,-.3)
                board(b,'ad_robo',10.5,0,27.5,-.6)
    # columns where the street walls meet
    for y0,y1,t,m in((G0,Y0-1,1.5,'conc'),(Y0,Y1,1.1,'conc')):
        for m_ in(0,1):
            p,i=fp(.2)[1],fp(1.02)[1];r=1/S2
            P=[(p[0]-t,p[1]),p,(p[0]+t*r,p[1]+t*r),(i[0]+t*r,i[1]+t*r),i,(i[0]-t,i[1])]
            if m_:P=[(-z,-x) for x,z in P]
            n=len(P)
            for a in(0,1,2,5):
                (ax,az),(cx,cz)=P[a],P[(a+1)%n]
                o={0:(0,-1),1:(r,-r),2:(r,r),5:(-1,0)}[a]
                if m_:o=(-o[1],-o[0])
                quad4(b,m,[(ax,y0,az),(cx,y0,cz),(cx,y1,cz),(ax,y1,az)],(o[0],0,o[1]))
    # courses round the whole house
    slab(b,'conc',fp(.05,.1),Y0-1,Y0);slab(b,'conc',fp(.0,.1),Y1,Y1+.9)
    slab(b,'brass',fp(.35,.2),Y1+.9,Y1+1.25,'');ring(b,'gun',fp(.15,.14),fp(.75,.7),Y1+1.25,Y1+2.5)
    slab(b,'dark',fp(.7,.65),Y1,Y1+1.3,'t');YR=Y1+1.3
    # plain walls: towards the neighbour (-x) and the yard (+z)
    for x,z,ry in((-19.7,.35,PI/2),(-.35,19.7,PI)):
        with b.at((x,0,z),ry):
            plain(b,'gun',38.7,G0,Y0-1,0,1 if LO else 3,1);plain(b,'gun',38.7,Y0,Y1,0,1 if LO else 3,1 if LO else 2)
            if ry==PI:
                for i in range(2):
                    for f in range(6):
                        u=(-9,7)[i];y=Y0+f*FL+1.2
                        if not LO:bx(b,'dark',5.,3.,.16,u,y-.2,-.08,'fut')
                        room(b,u-2.2,u+2.2,y,y+2.6,-.2,2,1,R)
                if not LO:
                    bx(b,'steel',5.,8.6,.25,-1,G0,-.125,'flrt');bx(b,'dark',4.2,7.9,.04,-1,G0,-.27,'ft')
                    for u in(-15,14.6):bx(b,'steel',.5,Y0-1-G0,.28,u,G0,-.14,'flr');bx(b,'steel',.5,Y1-Y0,.28,u,Y0,-.14,'flr')
    # the head of the corner and the roof
    P=[(1.5,-18.9),(fp(1.1)[1][0],-18.9),(18.9,-fp(1.1)[1][0]),(18.9,-1.5),(1.5,-1.5)]
    slab(b,'gun',P,YR,45.2,'');slab(b,'dark',[(x+(.25 if x>9 else -.25),z+(.25 if z>-9 else -.25)) for x,z in P],45.2,45.9)
    with b.at((14.223,0,-14.223),-PI/4):
        bx(b,'glowA',10.6,.35,.16,0,44.3,-.08,'fu')
        if not LO:
            for i in range(9):bx(b,'steel',.35,1.,.2,(i-4)*1.25,YR+.3,-.1,'flrt')
    bx(b,'gun',9,3.1,6.5,-11,YR,9,'fklr');slab(b,'steel',rect(-15.8,-6.2,5.4,12.6),YR+3.1,YR+3.5);tank(b,8,YR,9)
    if not LO:bx(b,'dark',2.4,2.6,.1,-9,YR,5.71,'f');bx(b,'glowA',1.,.25,.1,-9,YR+2.7,5.7,'fu')
    for x,z,r_ in((-12,-10,0),(-6,-10,0),(-1,8,PI/2)):acu(b,x,YR,z,3.2,r_)
    if not LO:bx(b,'steel',.7,.7,14.5,-14.5,YR+.3,-2,'fklrtu');bx(b,'steel',9.,.7,.7,-9.6,YR+.3,-4.6,'fkrtu')
    # colliders: the body, the cut corner in steps of 1 m
    BOX.append([-5,0,15,20,0,Y1+2.5]);BOX.append([15,5,5,15,0,Y1+2.5])
    for i in range(10):BOX.append([10.5+i,(i-29.5)/2,.5,(9.5-i)/2,0,Y1+2.5])
# ---------------------------------------------------------------- the narrow infill
def sides(b,w,d,y0,y1,z0=0,m='gun',n=3,ny=2):
    for s in(-1,1):
        with b.at((s*w/2,0,z0),-s*PI/2):plain(b,m,d,y0,y1,0,1 if LO else n,1 if LO else ny)
def b261(b):
    R=random.Random(261);Y0=13.4;FL=4.4;Y1=Y0+4*FL;YR=33.
    slab(b,'conc',rect(-12,12,-15,15),0,G0,'t')
    sides(b,23.7,28.65,G0,Y1,z0=.325,m='gun')
    with b.at((0,0,-14)):
        # street floor: a shop, the house door beside it
        bx(b,'dark',23.6,Y0-.9-GH,.3,0,GH,-.15,'f' if LO else 'fu')
        shopw(b,-3.6,13.6,R,n=4);canopy(b,-3.6,14.4,acc='glowC');board(b,'hab_h1',1.5,-3.6,11.5,-.3)
        door(b,7.6,5.2,acc='glowA')
        for x,w in((-11.15,1.5),(4.1,1.8),(11.,1.6)):bx(b,'steel',w,Y0-.9-G0,.85,x,G0,-.425,'flr')
        slab(b,'gun',rect(-12,12,-.95,.3),Y0-.9,Y0)
        # upper floors: windows in a steel frame that stands out, a stair with a lit slit beside them
        floors(b,15.2,3,Y0,FL,4,R,rib='gun',rw=.8,rd=.6,sp='dark',sh=1.4,panes=2,ac=.35,x0=-3.6,ends=True)
        for x in(-11.5,4.3):bx(b,'steel',.7,Y1+.1-Y0,.94,x,Y0,-.47,'flr')
        bx(b,'steel',15.1,.65,.94,-3.6,Y1-.55,-.47,'fu')
        x=8.2;quad4(b,'gun',[(4.6,Y0,0),(11.85,Y0,0),(11.85,Y1+.1,0),(4.6,Y1+.1,0)],(0,0,-1))
        bx(b,'dark',2.6,Y1-Y0-2,.3,x,Y0+1,-.15,'flrtu');bx(b,'glowA',.9,Y1-Y0-3.4,.1,x,Y0+1.7,-.34,'flr')
        if not LO:
            for k in range(1,5):bx(b,'dark',1.2,.3,.16,x,Y0+1.7+k*(Y1-Y0-3.4)/5,-.42,'flrtu')
            for s in(-1,1):
                for k in range(3):bx(b,'steel',1.5,4.6,.18,x+s*2.35,Y0+.9+k*5.5,-.09,'flrtu')
        bladeS(b,'hab_v2',4.9,4.3,24.2,z0=-.92,out=.3)
        # attic: a glazed slope between two gables
        zb=YR-Y1-.0;m=4
        for i in range(m):
            a,c=-11.2+22.4*i/m,-11.2+22.4*(i+1)/m;u0,v0=R.randrange(90)*2,R.randrange(60)
            quad4(b,'room',[(a,Y1+.7,0),(c,Y1+.7,0),(c,YR,zb-.7),(a,YR,zb-.7)],(0,1,-1),[(u0,v0),(u0+2,v0),(u0+2,v0+1),(u0,v0+1)])
        slab(b,'conc',rect(-12,12,-1.,.3),Y1+.06,Y1+.85)
        for i in range(1,m):
            x=-11.2+22.4*i/m;b.hull('steel',[(x+s*.18,y,z) for s in(-1,1) for y,z in((Y1+.6,-.02),(Y1+.95,-.2),(YR-.1,zb-.7),(YR+.15,zb-.95))])
        for s in(-1,1):b.hull('gun',[(s*q,y,z) for q in(11.2,11.95) for y,z in((Y1,-.9),(Y1+1.,-.9),(YR+.45,zb-1.),(YR+.45,28.8),(Y1,28.8))])
    # roof and back
    bx(b,'dark',22.4,.12,29-(YR-Y1)+.6,0,YR-.1,14.8-(29-(YR-Y1)+.6)/2,'ft');bx(b,'steel',22.4,.5,.6,0,YR,-14+YR-Y1-.6,'fkt')
    with b.at((0,0,14.65),PI):
        plain(b,'gun',23.7,G0,Y1,0,1 if LO else 2,1 if LO else 3);bx(b,'gun',22.4,YR+.45-Y1,.5,0,Y1,.1,'fkt')
        for f in range(4):
            for u in(-5,4.5):
                y=Y0+f*FL+1.2
                if not LO:bx(b,'dark',4.6,3.,.14,u,y-.2,-.07,'fut')
                room(b,u-2.,u+2.,y,y+2.6,-.18,2,1,R)
        if not LO:bx(b,'steel',5.,8.6,.22,0,G0,-.11,'flrt');bx(b,'dark',4.2,7.9,.08,0,G0,-.25,'ft');bx(b,'steel',.5,Y1-G0,.26,-9.6,G0,-.13,'flr')
    acu(b,-6,YR+.02,-3,2.0);acu(b,-2,YR+.02,-3,2.0)
    BOX.append([0,0,12,15,0,YR+.45])
# ---------------------------------------------------------------- the low workshop
def b262(b):
    R=random.Random(262);YB=12.6;YP=16.2
    slab(b,'conc',rect(-8,8,-14,14),0,G0,'t')
    sides(b,15.7,26.65,G0,15.4,z0=.325,m='panel',ny=1)
    with b.at((0,0,-13)):
        # the big door, a window with the counter behind it
        shutter(b,-2.4,8.4,m='red');shopw(b,5.05,3.,R,n=2)
        for x,w in((-7.15,1.1),(2.65,1.7),(7.2,1.3)):bx(b,'gun',w,YB-G0,.8,x,G0,-.4,'flr')
        bx(b,'gun',15.7,YB-GH,.3,0,GH,-.15,'fu');canopy(b,-2.4,9.4,acc='glowA',out=3.);board(b,'maint',1.7,-2.4,11.55,-.3)
        if not LO:bx(b,'glowA',.5,.8,.4,5.05,10.6,-.5,'fulr');bx(b,'steel',.9,.3,.6,5.05,11.4,-.6,'flrtu')
        for x in(-6.9,2.1):
            if not LO:bx(b,'brass',.6,3.2,.12,x if x<0 else 2.4,G0,-.86,'flrt')
        # the office over it
        slab(b,'conc',rect(-7.95,7.95,-.95,.4),YB,YB+.7);room(b,-7.85,7.85,YB+.7,15.6,0,5,1,R)
        for i in range(6):bx(b,'gun',.7 if i in(0,5) else .4,15.6-YB-.7,.6,(i-2.5)*(15.-.0)/5,YB+.7,-.3,'flr')
        slab(b,'gun',rect(-7.95,7.95,-.9,.5),15.4,YP+.4);bx(b,'steel',15.5,.3,.12,0,15.9,-.95,'flrtu')
    for s in(-1,1):bx(b,'gun',.6,.8,26.6,s*7.6,15.4,.3,'lrtk')
    bx(b,'gun',14.6,.8,.6,0,15.4,13.4,'fkt');bx(b,'dark',15.,.1,26.6,0,15.35,.4,'t')
    # roof lights: wedges, their steep side of glass towards the street
    for z in(-6.5,-.2,6.1):
        b.hull('steel',[(s*5.6,y,q) for s in(-1,1) for y,q in((15.4,z-1.6),(17.9,z-.7),(15.4,z+3.2))])
        with b.at((0,15.4,z-1.6),0,math.atan2(.9,2.5)):room(b,-5.2,5.2,.3,2.4,-.05,4,1,R)
    if not LO:b.cyl('steel',.5,.5,2.4,6.6,16.6,11.6,seg=8,G=9);b.cyl('dark',.75,.75,.25,6.6,17.85,11.6,seg=8)
    with b.at((0,0,13.65),PI):
        plain(b,'panel',15.7,G0,15.4,0,1 if LO else 2,1)
        if not LO:bx(b,'steel',5.4,8.6,.22,2,G0,-.11,'flrt');bx(b,'dark',4.6,7.9,.08,2,G0,-.25,'ft');bx(b,'steel',.4,14.8,.26,-6,G0,-.13,'flr')
    BOX.append([0,0,8,14,0,YP])
if __name__=='__main__':
    for nm in('b260','b261','b262'):
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            reset();BOX.clear();b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else dict(box=[[round(v,2) for v in o] for o in BOX]);export(b,lod=False);trim(b.name)
            xs=[v.co for v in b.bm.verts];print('  ',[round(f(v[i] for v in xs),2) for i in range(3) for f in(min,max)])
