# Street-row buildings of map 2, made to stand wall to wall (V359):
#   b260 corner building 40 x 40 x 46 m, its (+x,-z) corner cut by 10 m, entrance in the cut; fronts towards -z and +x, plain towards -x and +z
#   b261 infill 24 wide x 30 deep x 34 m    b262 low workshop 16 wide x 28 deep x 18 m: front -z, side walls blind and flat
#   python3 b260_row.py [names]   then   PAT='^b2[0-6]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# Origin = centre of the footprint, y = 0 the ground. A street wall lies 1 m inside the footprint, so piers, sills and cornices end on it;
# only canopies and signs reach further (above 9.6 m). meta.box = colliders [x, z, half x, half z, y0, y1]. Faces nobody can see are not made.
import sys
import kit
from b210_towers import *
import row_hall as rh
from row_hall import LAMPS,Col,lampq,sheet,poly,hwall,reveal,gate,windowh,polybox,alcove,wheel,arm,crate,bench,rack,fitbox
from row_hall import bx
LO=False;BOX=[];HCOL=Col()
S2=math.sqrt(2)
def trim(nm):
    # makes the pack small: positions on a 24 mm grid, the shade in 8 steps, the two triangles of a sheet side by side with the same start
    p=os.path.join(OUT,nm+'.bin');B=bytearray(open(p,'rb').read())
    hd=json.load(open(os.path.join(OUT,nm+'.json')));gs=min(16,2**int(math.log2(.0246*32767/hd['s'])))
    for m in hd['parts'][0]['mats']:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']);q=a[:,:6].copy().view(np.int16);a[:,:6]=np.clip(np.round(q/gs)*gs,-32752,32752).astype(np.int16).view(np.uint8).reshape(-1,6)
        if m['m'] in rh.IN:a[:,6]=a[:,6]//4*4+2
        elif not (a[:,6]==255).all():a[:,6]=a[:,6]//32*32+31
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
G0=.35;GH=9.6   # floor of the shops, top of their openings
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
def icon(b,k,x,y,z,h,acc='glowC'):
    # lit sign without letters on a dark board, z = its back: 'bat' battery (charging), 'whl' wheel (parts), 'tool' spanner (repair)
    w=h*(.42 if k=='bat' else 1.);bx(b,'dark',w+.5,h+.5,.35,x,y-h/2-.25,z-.175,'f' if LO else 'flrtu');f=z-.42
    def bar(a,c,ww,hh):quad4(b,acc,[(x+a-ww/2,y+c-hh/2,f),(x+a+ww/2,y+c-hh/2,f),(x+a+ww/2,y+c+hh/2,f),(x+a-ww/2,y+c+hh/2,f)],(0,0,-1))
    if k=='bat':
        t=.11*w;H=h*.86;c=-h*.05;bar(0,h/2-h*.05,w*.34,h*.05)
        for s in(-1,1):bar(s*(w/2-t/2),c,t,H-2*t);bar(0,c+s*(H/2-t/2),w,t)
        for i in range(3):bar(0,c-H/2+t*2+(H-t*4)*(i+.5)/4,w-t*4,(H-t*4)/4*.78)
    elif k=='whl':
        n=12
        for r0,r1 in((.47,.36),(.2,.1)):
            for i in range(n):
                p,q=TAU*i/n,TAU*(i+1)/n;quad4(b,acc,[(x+math.cos(u)*r*h,y+math.sin(u)*r*h,f) for u,r in((p,r0),(q,r0),(q,r1),(p,r1))],(0,0,-1))
        for i in range(5):
            u=TAU*(i+.25)/5;c,s_=math.cos(u),math.sin(u);quad4(b,acc,[(x+(c*r-s_*v)*h,y+(s_*r+c*v)*h,f) for r,v in((.22,-.03),(.34,-.03),(.34,.03),(.22,.03))],(0,0,-1))
    else:
        c=S2/2;P=lambda L:quad4(b,acc,[(x+(u*c-v*c)*h,y+(u*c+v*c)*h,f) for u,v in L],(0,0,-1))
        P([(-.2,-.055),(.2,-.055),(.2,.055),(-.2,.055)])
        for s_ in(-1,1):P([(s_*.3,-.15),(s_*.42,-.15),(s_*.42,-.05),(s_*.3,-.05)]);P([(s_*.3,.05),(s_*.42,.05),(s_*.42,.15),(s_*.3,.15)]);P([(s_*.2,-.15),(s_*.3,-.15),(s_*.3,.15),(s_*.2,.15)])
def hall_lights(b,L):
    for a in L:lampq(b,*a[:7],**(a[7] if len(a)>7 else {}))
HC=11.6    # ceilings of the halls
def b260(b):
    R=random.Random(260);L=29.286;Y0=13.4;FL=4.7;Y1=Y0+6*FL
    n=5;P5=fp(0);cx=cz=0
    for i in range(5):(ax,az),(cx_,cz_)=P5[i],P5[(i+1)%5];quad4(b,'conc',[(ax,0,az),(cx_,0,cz_),(cx_,G0,cz_),(ax,G0,az)],((ax+cx_)/2,0,(az+cz_)/2))
    # what the hall does not cover of the base: the strip in front of the walls (the gates have their own sills)
    W=((-5.057,-19,0,L),(19,5.057,-PI/2,L),(14.293,-14.293,-PI/4,13.314))
    s=L/5;GW=10.2
    for k,(x,z,ry,w) in enumerate(W):
        with b.at((x,0,z),ry):
            if k<2:
                floors(b,w,5,Y0,FL,6,R,balc=(1+k*2,),ac=.2)
                e=1 if k==0 else -1    # the side on which the cut corner lies (local x)
                bx(b,'gun',w,Y0-1-GH-.02,.3,0,GH+.02,-.15,'f' if LO else 'fu')
                gx,w2,w1=-e*8.59,e*.5*s,e*2*s       # gate away from the corner, a wide window, a narrow one
                GA=9.82 if k<2 else GW;gate(b,gx,GA,G0,GH,.9,acc='glowA',LO=LO)
                windowh(b,w2,GW,G0,GH,.9,n=4,LO=LO);windowh(b,w1,s-1.5,G0,GH,.9,n=2,LO=LO)
                canopy(b,w2,GW+.8,acc='glowC');canopy(b,gx,GA+1.1,acc='glowA')
                icon(b,'bat',gx-e*3.9,11.15,-.3,2.);board(b,('chg_h','volt')[k],1.3,gx+e*.6,11.35,-.3)
                for u in (-2.5*s,-.5*s,1.5*s,2.5*s) if k==0 else (-2.5*s,-1.5*s,.5*s,2.5*s):
                    if abs(abs(u)-2.5*s)<.1 and (u>0)==(e>0):continue
                    q=u+(0 if abs(u)<2.4*s else .57 if u<0 else -.57);bx(b,'conc',1.5 if abs(u)<2.4*s else 1.14,Y0-1-G0,.8,q,G0,-.4,'flr')
                    if not LO:bx(b,'steel',1.,.3,.18,q,3.2,-.88,'fut');bx(b,'glowA' if abs(q)<9 else 'glowC',.16,3.4,.1,q,4.6,-.85,'flrtu')
                q=-e*(2.5*s-.6);bx(b,'conc',1.2,Y1-Y0,.8,q,Y0,-.4,'flr')
                bladeS(b,('chg_v','kr1')[k],(8.4,4.9)[k],(-.5*s,.5*s)[k],25.5,out=.4)
                if LO:quad4(b,'dark',[(-w/2,G0,0),(w/2,G0,0),(w/2,GH,0),(-w/2,GH,0)],(0,0,-1));continue
                x0,x1=(-14.143,14.27) if k==0 else (-14.27,14.143);hwall(b,x0,x1,G0,HC,.9,[(gx-GA/2,gx+GA/2,G0,GH),(w2-GW/2,w2+GW/2,G0+1.3,GH),(w1-s/2+.75,w1+s/2-.75,G0+1.3,GH)])
                for u,v in((-14.643,gx-GA/2),(gx+GA/2,14.643)):HCOL.add(b,v-u,1.8,(u+v)/2,0,0,GH)
                HCOL.add(b,w,1.8,0,0,GH,HC)
                # the strip of base in front, dark stone, beside the gate's sill
                for u,v in((-14.643,gx-GA/2),(gx+GA/2,14.9))if e>0 else((-14.9,gx-GA/2),(gx+GA/2,14.643)):quad4(b,'conc',[(u,G0,-1),(v,G0,-1),(v,G0,0),(u,G0,0)],(0,1,0))
            else:
                # the cut corner: the main gate below, a glazed bay with fins above it
                floors(b,w,3,Y0,FL,6,R,rib='steel',rw=.5,rd=.55,sh=1.05,panes=2,ac=0)
                gate(b,0,GW,G0,GH,.9,acc='glowC',LO=LO)
                for s_ in(-1,1):
                    bx(b,'conc',1.55,10.1-G0,.95,s_*5.88,G0,-.475,'flrt')
                    if not LO:bx(b,'glowC',.16,6.,.1,s_*5.88,2.2,-1.,'flrtu')
                bx(b,'gun',w,Y0-1-GH-.02,.3,0,GH+.02,-.15,'fu')
                canopy(b,0,11.6,acc='glowC',out=3.3,y=10.2);board(b,'gate2',1.1,1.3,11.75,-.3)
                icon(b,'bat',-2.6,11.72,-.3,1.7)
                # a narrow upright light board in the middle bay instead of a poster
                bx(b,'dark',2.7,19.4,.5,0,15.4,-.75,'f' if LO else 'flrtu');icon(b,'bat',0,31.6,-1.02,4.6)
                for i in range(5):bx(b,'glowC',1.5,.5,.06,0,17.2+i*2.1,-1.03,'f')
                if LO:quad4(b,'dark',[(-w/2,G0,0),(w/2,G0,0),(w/2,GH,0),(-w/2,GH,0)],(0,0,-1));continue
                hwall(b,-6.284,6.284,G0,HC,.9,[(-GW/2,GW/2,G0,GH)])
                for s_ in(-1,1):HCOL.add(b,1.9,1.85,s_*6.05,-.02,0,GH);quad4(b,'conc',[(s_*GW/2,G0,-1),(s_*6.9,G0,-1),(s_*6.6,G0,0),(s_*GW/2,G0,0)],(0,1,0))
                HCOL.add(b,w,1.8,0,0,GH,HC)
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
            if y0<1:BOX.extend(polybox(P[:3]+P[3:],0,GH,.8))
    # courses round the whole house
    slab(b,'conc',fp(.05,.1),Y0-1,Y0,'t' if LO else 'tu');slab(b,'conc',fp(.0,.1),Y1,Y1+.9)
    slab(b,'brass',fp(.35,.2),Y1+.9,Y1+1.25,'');ring(b,'gun',fp(.15,.14),fp(.75,.7),Y1+1.25,Y1+2.5)
    slab(b,'dark',fp(.7,.65),Y1,Y1+1.3,'t');YR=Y1+1.3
    # plain walls: towards the neighbour (-x) and the yard (+z), nothing on them further out than .25 m
    for x,z,ry in((-19.7,.35,PI/2),(-.35,19.7,PI)):
        with b.at((x,0,z),ry):
            plain(b,'gun',38.7,G0,Y0-1,0,1 if LO else 3,1);plain(b,'gun',38.7,Y0,Y1,0,1 if LO else 3,1 if LO else 2)
            far=1 if ry==PI else -1    # the end of the wall that is seen from the yard
            for i in range(2 if ry==PI else 1):
                for f in range(6):
                    u=(9,-7)[i]*far*(1 if ry==PI else 1.1);y=Y0+f*FL+1.2
                    if not LO:bx(b,'dark',5.,3.,.16,u,y-.2,-.08,'fut')
                    room(b,u-2.2,u+2.2,y,y+2.6,-.2,2,1,R)
            if not LO:
                for u in(-15,14.6):bx(b,'steel',.5,Y0-1-G0,.24,u,G0,-.12,'flr');bx(b,'steel',.5,Y1-Y0,.24,u,Y0,-.12,'flr')
                bx(b,'dark',4.4,2.2,.2,far*3,8.6,-.1,'fut')
                for i in range(4):bx(b,'steel',4.,.16,.05,far*3,8.85+i*.5,-.225,'fut')
                for i in range(3):bx(b,'glowA',2.2,.3,.1,far*(8+i*3.6),3.4,-.06,'futlr')
    if not LO:
        # ---- the hall: charging alcoves along the two closed walls, the energy counter in the middle ----
        HP=[(-19.2,-18.1),(9.213,-18.1),(18.1,-9.213),(18.1,19.2),(-19.2,19.2)];poly(b,'inF',HP,G0,1,3.7);poly(b,'inC',HP,HC,-1,6.2)
        with b.at((-19.2,0,0),PI/2):hwall(b,-19.2,18.1,G0,HC,0,[(-19.2,10.4,G0,8.4)],foot=None)   # local x = -z ... mirrored below
        with b.at((0,0,19.2),PI):hwall(b,-18.1,19.2,G0,HC,0,[(-10.4,19.2,G0,8.4)],foot=None)
        for q,ry,sg in(((-19.2,0,0),-PI/2,1),((0,0,19.2),0,-1)):
            with b.at(q,ry):
                for i in range(4):
                    u=(-10.4 if sg>0 else -16)+6.6*(i+.5);alcove(b,HCOL,u,0,6.6,G0,first=i==0,end=i==3)
        with b.at((-17.7,0,17.7)):bx(b,'inS',3.,HC-G0,3.,0,G0,0,'fr',c=3.);HCOL.add(b,3.,3.,0,0,0,HC)
        # counter: a round desk, the energy column in it up to the ceiling
        def drum(m,r0,r1,y0,y1,n=16,sides=True,top=True):
            for i in range(n):
                p,q=TAU*i/n,TAU*(i+1)/n;A=[(math.cos(u),math.sin(u)) for u in(p,q)];(a,c),(d,e)=A
                if sides:
                    if r0<0:quad4(b,m,[(-a*r0,y0,-c*r0),(-d*r0,y0,-e*r0),(-d*r0,y1,-e*r0),(-a*r0,y1,-c*r0)],(-a-d,0,-c-e))
                    else:quad4(b,m,[(a*r1,y0,c*r1),(d*r1,y0,e*r1),(d*r1,y1,e*r1),(a*r1,y1,c*r1)],(a+d,0,c+e))
                if top:r_=abs(r0);quad4(b,m,[(a*r_,y1,c*r_),(d*r_,y1,e*r_),(d*r1,y1,e*r1),(a*r1,y1,c*r1)],(0,1,0))
        drum('inA',2.4,3.6,G0,G0+2.3);drum('glowC',3.5,3.66,G0+2.0,G0+2.14,top=False);drum('inS',1.5,3.9,G0+2.3,G0+2.6)
        drum('inS',1.2,1.9,G0+2.6,G0+3.8,12);drum('glowC',1.,1.1,G0+3.8,HC-1.4,10,top=False)
        for i in range(6):
            with b.at((0,0,0),TAU*i/6):bx(b,'inC',.35,HC-1.4-G0-3.8,.5,0,G0+3.8,-1.35,'flr',c=3.)
        for i in range(12):
            p,q=TAU*i/12,TAU*(i+1)/12;quad4(b,'inS',[(math.cos(p)*2.6,HC-1.4,math.sin(p)*2.6),(math.cos(q)*2.6,HC-1.4,math.sin(q)*2.6),(math.cos(q)*2.6,HC,math.sin(q)*2.6),(math.cos(p)*2.6,HC,math.sin(p)*2.6)],(math.cos((p+q)/2),0,math.sin((p+q)/2)))
            quad4(b,'inS',[(math.cos(p)*2.6,HC-1.4,math.sin(p)*2.6),(math.cos(q)*2.6,HC-1.4,math.sin(q)*2.6),(math.cos(q)*1.1,HC-1.4,math.sin(q)*1.1),(math.cos(p)*1.1,HC-1.4,math.sin(p)*1.1)],(0,-1,0))
        for w_,d_ in((7.4,3.),(3.,7.4),(5.6,5.6)):BOX.append([0,0,w_/2,d_/2,0,G0+2.6])
        BOX.append([0,0,1.7,1.7,0,HC])
        for i in range(8):
            a=TAU*i/8;LAMPS.append((Vector((math.cos(a)*1.5,6.5,math.sin(a)*1.5)),Vector((math.cos(a),0,math.sin(a))),3.))
        for x,z,w_,d_ in((-17.3,-9.2,.3,16.4),(-8.6,-13.2,.3,8.4),(8.8,17.3,17.2,.3),(13.2,8.6,8.4,.3)):bx(b,'inA',w_,.045,d_,x,G0,z,'fklrt',c=4.)
        # columns
        for x,z in((-7.5,-9),(9,7.5),(-9,9),(1.5,-11.5),(11.5,-1.5)):
            with b.at((x,0,z)):
                bx(b,'inA',2.,2.4,2.,0,G0,0,'fklrt');bx(b,'inW',1.5,HC-G0-2.4,1.5,0,G0+2.4,0,'fklr',c=3.2)
                bx(b,'inS',1.9,.9,1.9,0,HC-.9,0,'fklru')
                for ry in(0,PI/2,PI,-PI/2):
                    with b.at(ry=ry):lampq(b,'glowW',.2,3.,0,4.2,-.75,I=1.2,ax='f',th=.08)
            BOX.append([x,z,1.,1.,0,HC])
        # lamps: a ring round the column and strips running out from it, girders between them
        for i in range(24):
            p,q=TAU*i/24,TAU*(i+1)/24;quad4(b,'glowW',[(math.cos(u)*r,HC-.06,math.sin(u)*r) for u,r in((p,6.),(q,6.),(q,6.9),(p,6.9))],(0,-1,0));LAMPS.append((Vector((math.cos(p)*6.4,HC-.12,math.sin(p)*6.4)),Vector((0,-1,0)),2.1))
        for x,z,w_,d_ in((-12.5,-13,8,.9),(-12.5,-4.4,8,.9),(-12.5,4.4,8,.9),(-6,13,14,.9),(9,13,10,.9),(13,4.4,8,.9),(13,-4.4,6,.9),(4.4,-14.5,10,.9)):lampq(b,'glowW',w_,d_,x,HC,z,I=1.55,th=.12)
        for q in(-8.7,8.7):
            bx(b,'inS',37.2 if q>0 else 36.8,.7,.6,-.55 if q>0 else -.75,HC-.7,q,'fku',c=6.) if q>0 else bx(b,'inS',37.2,.7,.6,-.6,HC-.7,q,'fku',c=6.)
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
    # colliders: floor and storeys above the hall, the cut corner in steps of 1 m; the two closed walls
    for y0,y1 in((0,G0),(HC,Y1+2.5)):
        BOX.append([-5,0,15,20,y0,y1]);BOX.append([15,5,5,15,y0,y1])
        for i in range(10):BOX.append([10.5+i,(i-29.5)/2,.5,(9.5-i)/2,y0,y1])
    BOX.append([-19.6,0,.4,20,0,HC]);BOX.append([0,19.6,20,.4,0,HC]);BOX.extend(HCOL)
# ---------------------------------------------------------------- the narrow infill
def sides(b,w,d,y0,y1,z0=0,m='gun',n=3,ny=2):
    for s in(-1,1):
        with b.at((s*w/2,0,z0),-s*PI/2):plain(b,m,d,y0,y1,0,1 if LO else n,1 if LO else ny)
def b261(b):
    # parts and wheel shop: a gate to the street, one to the yard behind, racks along both sides, the wheel of the day on a podium
    R=random.Random(261);Y0=13.4;FL=4.4;Y1=Y0+4*FL;YR=33.
    for f_,w_,d_,x_,z_ in(('fk',24,30,0,0),('lr',24,30,0,0)):bx(b,'conc',w_,G0,d_,x_,0,z_,f_)
    sides(b,23.7,28.65,G0,Y1,z0=.325,m='gun');gx,gw,wx,ww=-5.45,9.6,5.6,9.2
    with b.at((0,0,-14)):
        bx(b,'dark',23.6,Y0-.9-GH-.02,.3,0,GH+.02,-.15,'f' if LO else 'fu')
        gate(b,gx,gw,G0,GH,.9,acc='glowA',LO=LO);windowh(b,wx,ww,G0,GH,.9,n=4,LO=LO)
        canopy(b,wx,ww+.8,acc='glowC');canopy(b,gx,gw+1.1,acc='glowA');board(b,'hab_h1',1.4,wx+.6,11.4,-.3);icon(b,'whl',gx-2.2,11.42,-.3,1.7,acc='glowA')
        for i in range(3):bx(b,'glowA',1.1,.4,.1,gx+1.2+i*1.7,11.2,-.35,'flrtu')
        for x,w in((-11.105,1.61),(.17,1.5),(11.055,1.71)):   # the outer ones clasp the edge of the side wall
            bx(b,'steel',w,Y0-.9-G0,.95,x,G0,-.375,'flrk')
            if not LO:bx(b,'dark',w-.3,.3,.18,x,3.2,-.92,'fut');bx(b,'glowA',.16,3.2,.1,x,4.6,-.9,'flrtu')
        slab(b,'gun',rect(-12,12,-.95,.3),Y0-.9,Y0,'t' if LO else 'tu')
        # upper floors: windows in a steel frame that stands out, a stair with a lit slit beside them
        floors(b,15.2,3,Y0,FL,4,R,rib='gun',rw=.8,rd=.6,sp='dark',sh=1.4,panes=2,ac=.35,x0=-3.6,ends=True,balc=(1,))
        for x in(-11.5,4.3):bx(b,'steel',.7,Y1+.1-Y0,.94,x,Y0,-.47,'flr')
        bx(b,'steel',15.1,.65,.94,-3.6,Y1-.55,-.47,'fu')
        x=8.2;quad4(b,'gun',[(4.6,Y0,0),(11.85,Y0,0),(11.85,Y1+.1,0),(4.6,Y1+.1,0)],(0,0,-1))
        bx(b,'dark',2.6,Y1-Y0-2,.3,x,Y0+1,-.15,'flrtu');bx(b,'glowA',.9,Y1-Y0-3.4,.1,x,Y0+1.7,-.34,'flr')
        if not LO:
            for k in range(1,9):bx(b,'dark',1.2,.3,.16,x,Y0+1.7+k*(Y1-Y0-3.4)/9,-.42,'flrtu')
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
    bg=-5.6    # middle of the yard gate in the frame of the back wall (x turned round)
    with b.at((0,0,14.65),PI):
        for u,v,p,q in((-11.85,bg-gw/2,G0,GH),(bg+gw/2,11.85,G0,GH),(-11.85,11.85,GH,Y0)):bx(b,'gun',v-u,q-p,.02,(u+v)/2,p,.01,'f')
        plain(b,'gun',23.7,Y0,Y1,0,1 if LO else 2,1 if LO else 2);bx(b,'gun',22.4,YR+.45-Y1,.5,0,Y1,.1,'fkt')
        gate(b,bg,gw,G0,GH,.5,acc='glowA',LO=LO,lead=.35)
        for f in range(4):
            for u in(-5,4.5):
                y=Y0+f*FL+1.2
                if not LO:bx(b,'dark',4.6,3.,.14,u,y-.2,-.07,'fut')
                room(b,u-2.,u+2.,y,y+2.6,-.18,2,1,R)
        if not LO:
            bx(b,'steel',.5,Y1-G0,.26,9.6,G0,-.13,'flr');bx(b,'dark',3.6,2.2,.2,5.,8.,-.1,'fut');bx(b,'steel',2.6,3.,.3,5.2,G0,-.15,'flrt');bx(b,'glowA',1.8,.3,.08,5.2,2.8,-.33,'f')
            for i in range(4):bx(b,'steel',3.2,.16,.05,5.,8.25+i*.5,-.225,'fut')
    for x,z in((-6,-3),(-2,-3)):acu(b,x,YR+.02,z,2.0)
    if LO:
        quad4(b,'dark',[(-11.85,G0,-14),(11.85,G0,-14),(11.85,GH,-14),(-11.85,GH,-14)],(0,0,-1));BOX.append([0,0,12,15,0,YR+.45]);return
    # ---- the hall ----
    X=11.35;z0,z1=-13.1,14.15;C=HCOL
    for z,ry in((-14.9,0),(14.93,PI)):    # strips of base beside the sills
        for u,v in((-12,gx-gw/2),(gx+gw/2,12)) if ry==0 else((-12,bg-gw/2),(bg+gw/2,12)):
            with b.at((0,0,z),ry):quad4(b,'conc',[(u,G0,-.1),(v,G0,-.1),(v,G0,.9 if ry==0 else .28),(u,G0,.9 if ry==0 else .28)],(0,1,0))
    sheet(b,'inF',-X,X,z0,z1,G0,g=2.6);sheet(b,'inC',-X,X,z0,z1,HC,-1,g=5.6)
    with b.at((0,0,-14)):
        hwall(b,-X,X,G0,HC,.9,[(gx-gw/2,gx+gw/2,G0,GH),(wx-ww/2,wx+ww/2,G0+1.3,GH)])
        for u,v in((-12,gx-gw/2),(gx+gw/2,12)):C.add(b,v-u,1.8,(u+v)/2,0,0,GH)
        C.add(b,24,1.8,0,0,GH,HC)
    with b.at((0,0,14.65),PI):
        hwall(b,-X,X,G0,HC,.5,[(bg-gw/2,bg+gw/2,G0,GH)])
        for u,v in((-12,bg-gw/2),(bg+gw/2,12)):C.add(b,v-u,.95,(u+v)/2,.05,0,GH)
        C.add(b,24,.95,0,.05,GH,HC)
    with b.at((-X,0,0),PI/2):hwall(b,-z1,-z0,G0,HC,0,foot='inC')
    with b.at((X,0,0),-PI/2):hwall(b,z0,z1,G0,HC,0,foot='inC')
    BOX.append([-11.68,.3,.33,14.9,0,HC]);BOX.append([11.68,.3,.33,14.9,0,HC]);BOX.append([0,0,12,15,0,G0]);BOX.append([0,0,12,15,HC,YR+.45])
    # left wall: wheels on racks, their faces to the hall; right wall: arms, crates
    def wheels(x,y,z,w,h):
        n=max(1,int(w//2.5));r=min(1.12,h/2-.12)
        for i in range(n):
            if R.random()<.12:continue
            wheel(b,x+w*((i+.5)/n-.5),y+r+.0,z,r,.75,hub=R.choice(('inS','inS','inA','inB')),seg=10)
    def arms(x,y,z,w,h):
        n=max(2,int(w//1.7))
        for i in range(n):
            q=x+w*((i+.5)/n-.5);t=R.random()
            if t<.45:arm(b,q,y,z,R.choice(('inA','inB','inS')),min(1.,(h-.1)/2.75))
            elif t<.85:crate(b,q,y,z,1.25,R.uniform(1.,1.9),1.2,R.choice(('inB','inA','inC')))
    with b.at((-X,0,0),-PI/2):
        for i in range(3):rack(b,C,-2.6+(i-1)*7.1+.8,0,6.9,G0,fill=wheels,m='inA')
    with b.at((X,0,0),PI/2):
        for i in range(3):rack(b,C,2.4+(i-1)*7.1+.8,0,6.9,G0,fill=arms,m='inB')
        for i in range(3):lampq(b,'glowA',4.6,.16,2.4+(i-1)*7.1+.8,9.9,-.1,I=1.6,ax='f',th=.12)
    with b.at((-X,0,0),-PI/2):
        for i in range(3):lampq(b,'glowA',4.6,.16,-2.6+(i-1)*7.1+.8,9.9,-.1,I=1.6,ax='f',th=.12)
    # the podium in the middle: a wheel upright on it, lit from its rim
    b.cyl('inS',2.5,2.8,.9,2.2,G0+.45,-.6,seg=16,G=9);b.cyl('glowA',2.62,2.62,.12,2.2,G0+.62,-.6,seg=16,caps=False,G=9)
    wheel(b,2.2,G0+.9+2.1,-.6,2.1,1.5,ry=-.5,hub='inA',seg=16);bx(b,'inS',1.6,.7,1.7,2.2,G0+.9,-.6,'fklrt')
    with b.at((2.2,0,-.6),-.5+PI):wheel(b,0,G0+3.0,.0,1.98,1.5,hub='inS',seg=16)
    for w_,d_ in((5.4,2.6),(2.6,5.4),(4.2,4.2)):BOX.append([2.2,-.6,w_/2,d_/2,0,G0+5.1 if w_==4.2 else G0+.9])
    # counter on the closed half of the back wall, a lit board over it
    with b.at((-6.2,0,14.15),0):
        bench(b,C,0,-3.0,6.4,G0,d=1.8,h=3.);bx(b,'glowA',5.6,.14,.06,0,G0+2.2,-4.83,'f');bx(b,'inB',7.,4.6,.3,0,4.4,-.17,'flrtu')
        for i in range(3):lampq(b,'glowC',1.7,2.6,(i-1)*2.1,5.4,-.34,I=.35,ax='f',th=.06)
    for x in(-6,0,6):
        for z in(-9,0,9):lampq(b,'glowW',3.6,1.,x,HC,z,I=1.75,th=.12)
    for z in(-4.5,4.5):bx(b,'inS',2*X,.6,.6,0,HC-.6,z,'fku',c=5.)
    BOX.extend(HCOL)
# ---------------------------------------------------------------- the low workshop
def b262(b):
    # repair workshop: a turntable behind the gate, the cradle at the back, a tool wall and work block, a crane bridge under the roof
    R=random.Random(262);YB=12.6;YP=16.2;gx,gw,wx,ww=-2.25,9.,5.05,3.1;HT=12.2
    bx(b,'conc',16,G0,28,0,0,0,'fklr')
    sides(b,15.7,26.65,G0,15.4,z0=.325,m='panel',ny=1)
    with b.at((0,0,-13)):
        gate(b,gx,gw,G0,GH,.9,acc='glowA',post='brass',LO=LO);windowh(b,wx,ww,G0,GH,.9,n=2,LO=LO)
        for x,w in((-7.345,1.14),(2.88,1.2),(7.245,1.34)):
            bx(b,'gun',w,YB-G0,.9,x,G0,-.35,'flrk')
            if not LO:bx(b,'brass',w-.25,2.6,.12,x,G0,-.86,'flrt');bx(b,'glowA',.16,2.8,.1,x,4.4,-.85,'flrtu')
        bx(b,'gun',15.7,YB-GH-.02,.3,0,GH+.02,-.15,'fu');canopy(b,gx,10.1,acc='glowA',out=3.);board(b,'maint',1.5,gx+1.,11.5,-.3);icon(b,'tool',gx-3.7,11.5,-.3,1.7,acc='glowA')
        if not LO:bx(b,'glowA',.5,.8,.4,5.05,10.6,-.5,'fulr');bx(b,'steel',.9,.3,.6,5.05,11.4,-.6,'flrtu')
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
    if not LO:b.cyl('steel',.5,.5,2.4,6.6,16.6,11.6,seg=8,G=9);b.cyl('dark',.75,.75,.25,6.6,17.75,11.6,seg=8)
    with b.at((0,0,13.65),PI):
        plain(b,'panel',15.7,G0,15.4,0,1 if LO else 2,1)
        if not LO:
            # a service bay with a rolled door, a duct to the roof, two high lit slits, a louvre
            bx(b,'steel',6.,8.6,.22,2,G0,-.11,'flrt')
            for i in range(7):bx(b,'dark',5.2,1.,.1,2,G0+.25+i*1.12,-.27,'fut')
            bx(b,'steel',.9,12.2,.3,-5.9,2.8,-.15,'flrtu');bx(b,'dark',1.3,2.,.34,-5.9,1.2,-.17,'flrtu')
            for u in(-3.4,6.4):bx(b,'dark',1.5,3.2,.12,u,9.6,-.06,'flrtu');bx(b,'glowA',.9,2.6,.06,u,9.9,-.15,'f')
            bx(b,'glowA',5.2,.16,.14,2,9.25,-.12,'fut')
    if LO:
        quad4(b,'dark',[(-7.85,G0,-13),(7.85,G0,-13),(7.85,GH,-13),(-7.85,GH,-13)],(0,0,-1));BOX.append([0,0,8,14,0,YP]);return
    # ---- the hall ----
    X=7.35;z0,z1=-12.1,13.15;C=HCOL
    for u,v in((-8,gx-gw/2),(gx+gw/2,8)):quad4(b,'conc',[(u,G0,-14),(v,G0,-14),(v,G0,-13),(u,G0,-13)],(0,1,0))
    sheet(b,'inF',-X,X,z0,z1,G0,g=2.6);sheet(b,'inC',-X,X,z0,z1,HT,-1,g=4.6)
    with b.at((0,0,-13)):
        hwall(b,-X,X,G0,HT,.9,[(gx-gw/2,gx+gw/2,G0,GH),(wx-ww/2,wx+ww/2,G0+1.3,GH)])
        for u,v in((-8,gx-gw/2),(gx+gw/2,8)):C.add(b,v-u,1.8,(u+v)/2,0,0,GH)
        C.add(b,16,1.8,0,0,GH,HT)
    for q,ry,p,r in(((-X,0,0),PI/2,-z1,-z0),((X,0,0),-PI/2,z0,z1),((0,0,z1),PI,-X,X)):
        with b.at(q,ry):hwall(b,p,r,G0,HT,0,foot='inC')
    BOX.append([-7.68,.3,.33,13.8,0,HT]);BOX.append([7.68,.3,.33,13.8,0,HT]);BOX.append([0,13.6,8,.45,0,HT]);BOX.append([0,0,8,14,0,G0]);BOX.append([0,0,8,14,HT,YP+.4])
    # turntable: a plate in the floor with a painted rim and a lit joint
    tx,tz=-1.6,-5.;b.cyl('inS',3.3,3.3,.1,tx,G0+.05,tz,seg=24,G=9);b.cyl('inA',2.7,2.7,.05,tx,G0+.125,tz,seg=24,G=9);b.cyl('inS',2.35,2.35,.05,tx,G0+.175,tz,seg=24,G=9)
    for r,m in((3.55,'glowA'),):
        for i in range(24):
            p,q=TAU*i/24,TAU*(i+1)/24;quad4(b,m,[(tx+math.cos(u)*k,G0+.045,tz+math.sin(u)*k) for u,k in((p,r-.12),(q,r-.12),(q,r),(p,r))],(0,1,0))
    for w_,d_ in((1.1,.18),(.18,1.1)):
        for s in(-1,1):bx(b,'inC',w_,.04,d_,tx+(s*1.3 if w_>d_ else 0),G0+.2,tz+(s*1.3 if d_>w_ else 0),'t')
    # cradle at the back: two posts, a head beam, a padded back and arm rests, work lights on the posts
    with b.at((-1.6,0,z1)):
        for s in(-1,1):
            bx(b,'inA',1.,8.6,1.1,s*3.1,G0,-1.5,'fklr',c=3.);C.add(b,1.,1.1,s*3.1,-1.5,G0,G0+8.6);bx(b,'inS',1.5,.5,2.9,s*3.1,G0,-1.6,'flrt');C.add(b,1.5,2.9,s*3.1,-1.6,G0,G0+.5)
            bx(b,'inC',.5,.55,1.9,s*2.5,G0+4.1,-2.6,'fklrtu');bx(b,'inS',.8,.9,.5,s*2.5,G0+3.9,-3.6,'fklrtu');C.add(b,.9,2.7,s*2.55,-2.4,G0+3.9,G0+4.9)
            lampq(b,'glowW',.22,4.,s*3.1,3.2,-2.06,I=2.2,ax='f',th=.08)
        bx(b,'inA',7.2,1.2,1.4,0,G0+8.6,-1.5,'fklrtu',c=3.);C.add(b,7.2,1.4,0,-1.5,G0+8.6,G0+9.8)
        bx(b,'inB',3.,7.2,.5,0,G0+.6,-.35,'flrt',c=3.);bx(b,'inS',1.7,3.,.4,0,G0+2.9,-.8,'flrtu');bx(b,'inS',3.6,.3,2.4,0,G0,-1.3,'flrt',c=3.);C.add(b,5.,1.05,0,-.52,G0,G0+8.6)
        for s in(-1,1):bx(b,'glowC',.16,5.6,.08,s*1.25,G0+1.4,-.64,'flrtu')
    # right wall: tool board over a work block, wheels by the window
    with b.at((X,0,0),PI/2):
        bench(b,C,-3.2,0,9.,G0,d=2.,h=2.8);C.add(b,9.4,2.,-3.2,-1.,G0,G0+6.2);bx(b,'inB',9.4,4.6,.2,-3.2,4.1,-.12,'flrtu',c=3.2)
        lampq(b,'glowW',8.,.22,-3.2,9.0,-.1,I=2.,ax='f',th=.35)
        def T(u,v,w,h,m='inS'):bx(b,m,w,h,.12,-3.2+u,v,-.3,'flrtu')
        for u in(-3.9,-2.9):T(u,4.9,.28,2.4);T(u,7.3,.75,.5);T(u,4.5,.6,.4)
        T(-1.7,4.6,.3,3.4,'inA');T(-1.7,8.,1.3,.6);T(-.2,4.8,1.2,.9,'inA');T(-.2,5.7,.5,1.9);T(-.2,7.6,.2,.8,'inC')
        T(1.6,5.,1.9,.35);T(1.6,5.75,1.9,.35,'inA');T(1.6,6.5,1.9,.35);T(1.6,7.25,1.9,.35,'inC');T(3.6,4.7,.35,3.35);T(3.6,8.05,1.1,.35);T(3.6,4.4,1.1,.3)
        crate(b,-6.,G0+2.8,-1.,1.5,1.1,1.1,'inA');arm(b,-2.4,G0+2.8,-1.,'inA',.95);bx(b,'inC',2.2,.9,1.1,.1,G0+2.8,-1.,'flrt');bx(b,'glowC',1.7,.55,.06,.1,G0+2.95,-1.58,'f')
        def wh(x,y,z,w,h):
            n=max(1,int(w//2.3))
            for i in range(n):wheel(b,x+w*((i+.5)/n-.5),y+1.1,z,1.05,.75,hub=R.choice(('inS','inA')),seg=10)
        rack(b,C,5.6,0,5.6,G0,fill=wh,m='inA')
    # left wall: oil and coolant tanks with their pipes, a stack of crates
    with b.at((-X,0,0),-PI/2):
        for u,m in((-3.6,'inA'),(-1.3,'inB'),(1.,'inS')):
            b.cyl(m,.95,.95,4.6,u,G0+2.6,-1.05,seg=12,G=2.4);b.cyl('inC',1.05,1.05,.3,u,G0+.15,-1.05,seg=12,G=9);bx(b,'inS',.34,HT-G0-4.9,.34,u,G0+4.9,-1.05,'fklr',c=3.4);bx(b,'inC',.5,1.,.1,u,G0+2.2,-2.02,'flrtu')
        C.add(b,6.9,2.,-1.3,-1.03,G0,G0+7.);bx(b,'inS',5.4,.3,.3,-1.3,7.4,-.4,'fkut',c=3.)
        crate(b,5.1,G0,-1.,2.4,1.7,1.8,'inB');crate(b,7.7,G0,-1.,1.9,2.2,1.8,'inC');crate(b,5.3,G0+1.7,-1.,1.8,1.4,1.6,'inA');C.add(b,5.,1.9,6.3,-1.,G0,G0+2.9)
        lampq(b,'glowW',9.,.22,.6,9.0,-.1,I=1.5,ax='f',th=.35)
    # crane bridge on its two rails
    for s in(-1,1):
        bx(b,'inA',.55,.6,z1-z0-.1,s*(X-.33),10.2,(z0+z1)/2,'fk'+('r' if s<0 else 'l')+'tu',c=4.)
        for z in(-8,-1,6):bx(b,'inC',.5,1.3,.5,s*(X-.27),8.9,z,'fku'+('r' if s<0 else 'l'))
    bx(b,'inA',2*X-1.2,.9,.8,0,10.85,3.6,'fklrtu',c=3.);bx(b,'inS',1.6,.35,1.6,1.5,11.76,3.6,'fklr')
    for z in(-9,-3.2,1.4,8.4):lampq(b,'glowW',7.,.9,-.4,HT,z,I=1.35,th=.12)
    BOX.extend(HCOL)
# planning boxes (first entry = footprint) and the outermost corners of the far models, as they were in V359: the plan of map 2 hangs on them
OLDBOX={'b260':[[-5,0,15,20,0,44.1],[15,5,5,15,0,44.1]]+[[10.5+i,(i-29.5)/2,.5,(9.5-i)/2,0,44.1] for i in range(10)],'b261':[[0,0,12,15,0,33.45]],'b262':[[0,0,8,14,0,16.2]]}
OLD=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'oldbox.json')))
if __name__=='__main__':
    for nm in('b260','b261','b262'):
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            reset();BOX.clear();HCOL.clear();LAMPS.clear();b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else dict(box=OLDBOX[nm],col=[[round(v,2) for v in o] for o in BOX]);export(b,lod=False);trim(b.name)
            if LO:fitbox(b.name,OLD[b.name])
            xs=[v.co for v in b.bm.verts];print('  ',[round(f(v[i] for v in xs),2) for i in range(3) for f in(min,max)])
