# Dense high-rise towers of map 2 (V351), four height classes with two designs each; tops without masts:
#   b210 130, b211 104 | b212 240, b213 215 | b214 372, b215 350 | b216 530, b217 500 m
#   python3 b210_towers.py [names]  -> out/bNNN (near the camera) and out/bNNN_l (further out); packed together with the beacon:
#   PAT='^b2[01]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# Every wall is one sheet of windows per bay ('room': 1 uv unit = a pane of 3 m x a storey of 4 m) behind ribs, storey bands and blank
# plates; faces nobody can see are not made. meta.box = colliders [x, z, half x, half z, y0, y1], meta.cls = height class.
# All towers stand upright on the ground (nothing hangs or tapers downwards).
import sys
from kit import *
LO=False;BOX=[]
def quad4(b,m,P,out,uv=None):
    vs=[b.bm.verts.new(b.M@Vector(p)) for p in P];f=b._f(vs,m);f.normal_update()
    if f.normal.dot(b.M.to_3x3()@Vector(out))<0:f.normal_flip()
    if uv:
        for lp in f.loops:lp[b.uvl].uv=uv[vs.index(lp.vert)]
def bx(b,m,w,h,d,x,y,z,f='flrt'):
    # box standing on y, centred on x,z, only the faces named (f -z, k +z, l -x, r +x, t top, u bottom)
    a,c,e,g=x-w/2,x+w/2,z-d/2,z+d/2;y1=y+h
    if 'f' in f:quad4(b,m,[(a,y,e),(c,y,e),(c,y1,e),(a,y1,e)],(0,0,-1))
    if 'k' in f:quad4(b,m,[(a,y,g),(c,y,g),(c,y1,g),(a,y1,g)],(0,0,1))
    if 'l' in f:quad4(b,m,[(a,y,e),(a,y,g),(a,y1,g),(a,y1,e)],(-1,0,0))
    if 'r' in f:quad4(b,m,[(c,y,e),(c,y,g),(c,y1,g),(c,y1,e)],(1,0,0))
    if 't' in f:quad4(b,m,[(a,y1,e),(c,y1,e),(c,y1,g),(a,y1,g)],(0,1,0))
    if 'u' in f:quad4(b,m,[(a,y,e),(c,y,e),(c,y,g),(a,y,g)],(0,-1,0))
def cap(b,m,w,d,h,x,y,z,tx=0,tz=0,k=.5,kz=None):
    # tapered block (roof, spike): the top is k of the foot, moved by tx,tz
    kz=k if kz is None else kz
    b.hull(m,[(x+sx*w/2,y,z+sz*d/2) for sx in(-1,1) for sz in(-1,1)]+[(x+tx+sx*w/2*k,y+h,z+tz+sz*d/2*kz) for sx in(-1,1) for sz in(-1,1)])
def wall(b,w,y0,y1,z,n,R,rib='gun',rw=1.8,rd=1.7,band=32.,bm='dark',lit=None,blank=.12,tip=0,top=1.,cn=4.):
    # one wall towards -z, w wide in the plane z: window sheets, ribs between them, bands across
    h=y1-y0;s=w/n
    for i in range(n):
        x=-w/2+s*(i+.5);nc=max(1,round(s/3));u0,v0=R.randrange(90)*2,R.randrange(60);nv=h/4
        a,c=x-s/2,x+s/2;quad4(b,'room',[(a,y0,z),(c,y0,z),(c,y1,z),(a,y1,z)],(0,0,-1),[(u0,v0),(u0+nc,v0),(u0+nc,v0+nv),(u0,v0+nv)])
        y=y0+band*.1
        while y<y1-band:
            if R.random()<blank:
                # a blank plate over one or two storeys bands; next to a corner pier it ends at the pier
                hh=band*R.choice((.82,.82,1.82));two=hh>band;hh=min(hh,y1-y-4);pw=s*.86;px=x
                if i in(0,n-1) and n>1:pw=s*.93-cn*.8;px=x+(1 if i==0 else -1)*(s/2-s*.07-pw/2)
                bx(b,'gun',pw,hh,.7,px,y,z-.35,'flrt')
                if not LO:
                    for j in range(int(hh//5)):bx(b,'steel',pw*.78,.8,.5,px,y+2+j*5,z-.9,'fut')
                if two:y+=band
            y+=band
    for i in range(1,n):
        x=-w/2+s*i;big=(i%2==0) if n%2==0 else True
        if LO and not big:continue
        bx(b,rib if big else 'dark',rw if big else rw*.6,h*top+(tip if big else 0),rd if big else rd*.6,x,y0,z-(rd if big else rd*.6)/2,'flrt')
    y=y0+band
    while y<y1-6:
        bx(b,bm,w,2.6 if not LO else 3.,rd*.75,0,y-1.3,z-rd*.375,'fut');y+=band
    for i in (lit or ()):
        x=-w/2+s*i;bx(b,'glowA' if R.random()<.7 else 'glowC',.8,h*.8,.4,x,y0+h*.1,z-rd-.2,'flr')
def mass(b,w,d,y0,y1,nx,nz,R,x=0,z=0,faces='fklr',corner=3.,cm='gun',cor='steel',roof='dark',lit=None,col=True,**k):
    # a block of the tower: the walls that show, corner piers, a cornice and the roof
    if col:BOX.append([x,z,w/2,d/2,y0,y1])
    with b.at((x,0,z)):
        for f,ry,L,D,n in(('f',0,w,d,nx),('k',PI,w,d,nx),('l',PI/2,d,w,nz),('r',-PI/2,d,w,nz)):
            if f in faces:
                with b.at(ry=ry):
                    wall(b,L,y0,y1,-D/2,n,R,lit=lit if f in 'fk' else None,cn=corner,**k)
                    e=.25 if f in 'lr' else 0;bx(b,cor,L+1.6-e,2.6,2.4,0,y1-3.2-e,-D/2-.9,'fut')
                    if not LO:bx(b,'dark',L+1.-e,1.2,1.9,0,y1-6-e,-D/2-.7,'fut')
        for sx in(-1,1):
            for sz in(-1,1):
                if ('l' if sx<0 else 'r') in faces or ('f' if sz<0 else 'k') in faces:
                    bx(b,cm,corner,y1-y0+3,corner,sx*(w/2-corner*.28),y0,sz*(d/2-corner*.28),'fklrt')
        bx(b,roof,w,.1,d,0,y1-.1,0,'t')
def blade(b,m,w,h,x,y,z,dx=0,dz=0):
    # upright slab whose top is cut at a slant towards (dx,dz)
    P=[(x+sx*w/2,y,z+sz*w/2) for sx in(-1,1) for sz in(-1,1)];b.hull(m,P+[(a+0,y+h*(1 if (a-x)*dx+(c-z)*dz<=0 else .62),c) for a,_,c in P])
def mast(b,x,y,z,h,r=.9):
    b.cyl('steel',r*.35,r,h,x,y+h/2,z,seg=5,G=1e4,caps=False);b.cyl('glowR',r*.9,r*.9,2.4,x,y+h,z,seg=5,G=1e4)
    if not LO:
        for f in(.35,.6):b.cyl('gun',r*2.2,r*2.2,1.4,x,y+h*f,z,seg=6,G=1e4)
def plant(b,w,d,y,R,x=0,z=0,n=4):
    # machinery on a roof: low blocks, one with a lit louvre
    for i in range(n):
        ww,dd,h=R.uniform(.16,.34)*w,R.uniform(.16,.34)*d,R.uniform(3,9)+i*.071;px,pz=x+R.uniform(-.28,.28)*w,z+R.uniform(-.28,.28)*d
        bx(b,('gun','steel','dark')[i%3],ww,h,dd,px,y,pz,'fklrt')
        if i==0 and not LO:bx(b,'glowA',ww*.8,.6,.3,px,y+h*.6,pz-dd/2-.15,'f')
def foot(b,w,d,R,h=9,gate='f'):
    # plinth, stepped base wall and lit gates
    bx(b,'conc',w+8,4.2,d+8,0,-1.2,0,'fklrt');bx(b,'gun',w+3.8,h-3,d+3.8,0,3,0,'fklrt');BOX.append([0,0,w/2+4,d/2+4,-1.2,3]);BOX.append([0,0,w/2+1.7,d/2+1.7,3,h])
    for ry,L,D in((0,w,d),(PI,w,d),(PI/2,d,w),(-PI/2,d,w)):
        with b.at(ry=ry):
            z=-D/2-1.9;bx(b,'glowA',min(16,L*.3),h+7,.5,0,3,z-.4,'flrt')
            for s in(-1,1):cap(b,'gun',3.4,5,h+13,s*(min(16,L*.3)/2+2),2.8,z-.6,k=.7)
            bx(b,'steel',min(16,L*.3)+8,2.6,6,0,h+10,z-1.4,'flrtu')
            if not LO:
                for i in range(-2,3):bx(b,'dark',.6,h+7,.7,i*min(16,L*.3)/5,3,z-.8,'flr')
                n=max(2,int(L//11))
                for i in range(n):
                    x=-L/2+L*(i+.5)/n
                    if abs(x)>min(16,L*.3)/2+5:bx(b,'steel',L/n*.6,h-5.4,.5,x,4.2,z-.25,'flrt');bx(b,'glowC' if i%3 else 'glowA',L/n*.6,.35,.2,x,h-.7,z-.1,'f')
# ---- class 1 ----
def b210(b):
    R=random.Random(1);foot(b,72,46,R)
    mass(b,42,44,3,128,4,4,R,x=15,z=0,lit=(1,),cor='steel');mass(b,30,38,3,84,3,3,R,x=-20,z=1,faces='fkl',cor='steel');bx(b,'dark',10,136,30,-5,3,2,'fklrt');BOX.append([-5,2,5,15,3,139])
    plant(b,42,44,128,R,x=15);plant(b,28,38,84,R,x=-20,n=3);mast(b,-5,139,2,26);bx(b,'glowC',.8,110,.4,-5,20,-13.3,'flr')
def b211(b):
    R=random.Random(2);foot(b,76,76,R);y=3
    for k,(w,y1,n) in enumerate(((76,44,6),(58,76,5),(40,104,4))):mass(b,w,w,y,y1,n,n,R,band=20.,blank=.2,corner=4,cm='steel' if k%2 else 'gun');y=y1
    for s in(-1,1):
        for t in(-1,1):blade(b,'gun',8,34,s*31,44,t*31,s,t)
    plant(b,40,40,104,R,n=5);mast(b,9,104,8,34)
# ---- class 2 ----
def b212(b):
    R=random.Random(3);foot(b,64,64,R,h=12);y=3
    for k,(w,y1,n) in enumerate(((64,38,5),(52,150,5),(42,206,4),(30,240,3))):mass(b,w,w,y,y1,n,n,R,rib='steel' if k==1 else 'gun',rd=2.2,tip=9 if k in(1,2) else 0,lit=(1,n-1) if k==1 else None,corner=4.4);y=y1
    for s in(-1,1):
        for t in(-1,1):blade(b,'steel',5,24,s*23.4,150,t*23.4,s,t);blade(b,'gun',5,18,s*18.4,206,t*18.4,s,t)
    bx(b,'gun',20,14,20,0,240,0,'fklrt');bx(b,'steel',10,9,12,-3,254,0,'fklrt');mast(b,5,254,3,44)
def b213(b):
    # two dark monoliths with a lit slit between them, their roofs cut at a slant
    R=random.Random(4);foot(b,66,60,R,h=12)
    for s,h in((-1,215),(1,178)):
        x=s*19;BOX.append([x,0,13,28,3,h]);H=h-15
        with b.at((x,0,0)):
            for ry,L,D,n in((0,26,56,3),(PI,26,56,3),(s*-PI/2,56,26,6)):
                with b.at(ry=ry):wall(b,L,3,H,-D/2,n,R,rib='dark',rw=2.6,rd=2.4,blank=.3,band=38.,bm='gun')
            with b.at(ry=s*PI/2):
                bx(b,'dark',56,149,.6,0,3,-13,'f')
                if H>170:wall(b,56,152,H,-13,6,R,rib='dark',rw=2.6,rd=2.4,blank=0,band=38.,bm='gun')
            b.hull('gun',[(a*13.4,H,c*28.4) for a in(-1,1) for c in(-1,1)]+[(-s*13.4,h,c*28.4) for c in(-1,1)]+[(-s*9,h+3,c*20) for c in(-1,1)])
            for a in(-1,1):
                for c in(-1,1):bx(b,'gun',4,H-3,4,a*12,3,c*27,'fklr')
    quad4(b,'glowA',[(-6,16,-20),(6,16,-20),(6,150,-20),(-6,150,-20)],(0,0,-1));quad4(b,'glowA',[(-6,16,20),(6,16,20),(6,150,20),(-6,150,20)],(0,0,1))
    bx(b,'dark',12,1,40,0,150,0,'t');BOX.append([0,0,6,20,3,151])
    for y in range(26,150,9 if not LO else 18):bx(b,'dark',12,3.4 if not LO else 6,41.6,0,y,0,'fkut')
    mast(b,-23,214,0,30)
# ---- class 3 ----
def b214(b):
    R=random.Random(5);foot(b,86,86,R,h=14);y=3
    for k,(w,y1,n) in enumerate(((86,58,7),(68,220,6),(52,318,5),(36,372,3))):mass(b,w,w,y,y1,n,n,R,rib='gun',rd=2.6,rw=2.4,tip=12 if k in(1,2) else 0,lit=(2,n-2) if k in(1,2) else None,corner=5,band=36.);y=y1
    for s in(-1,1):
        for t in(-1,1):
            x,z=s*35,t*35;bx(b,'gun',15,192,15,x,58,z,'fklrt');BOX.append([x,z,7.5,7.5,58,250])
            for ry,on in((0,t<0),(PI,t>0),(PI/2,s<0),(-PI/2,s>0)):
                if on:
                    with b.at((x,0,z),ry=ry):
                        quad4(b,'room',[(-4.5,64,-7.8),(4.5,64,-7.8),(4.5,240,-7.8),(-4.5,240,-7.8)],(0,0,-1),[(8,4),(11,4),(11,48),(8,48)])
                        for y in range(80,240,20):bx(b,'steel',15.6,2,1,0,y,-7.9,'fut')
            blade(b,'gun',15,22,x,250,z,s,t);blade(b,'steel',6,26,s*22,318,t*22,s,t)
    bx(b,'gun',26,16,26,0,372,0,'fklrt');bx(b,'steel',12,14,18,4,388,0,'fklrt');mast(b,-7,388,4,62,r=1.3);mast(b,-7,388,-6,36,r=1.)
def b215(b):
    # three slabs side by side, stepping down
    R=random.Random(6);foot(b,98,62,R,h=14)
    for x,w,d,h,n,fc in((0,36,58,350,3,'fklr'),(-32,30,48,296,3,'fkl'),(32,30,48,252,3,'fkr')):
        mass(b,w,d,3,h,n,5,R,x=x,faces=fc,rib='steel' if x==0 else 'gun',rd=2.2,lit=(1,2) if x==0 else None,corner=4,band=36.,blank=.2);plant(b,w,d,h,R,x=x)
        for i in range(3):bx(b,'gun',w*.9,2.2,3.4,x,h-14-i*7,-d/2-1.8,'flrtu')
    for z in(-14,14):blade(b,'gun',9,24,0,350,z,0,1 if z>0 else -1);mast(b,0,363,z,40 if z<0 else 24,r=1.2)
# ---- class 4 ----
def b216(b):
    R=random.Random(7);foot(b,110,110,R,h=16);y=3
    for k,(w,y1,n) in enumerate(((110,84,8),(88,250,7),(70,388,6),(52,480,5),(34,530,3))):mass(b,w,w,y,y1,n,n,R,rib='steel' if k in(1,3) else 'gun',rd=3.,rw=2.8,tip=16 if k in(1,2,3) else 0,lit=(2,n-2) if k in(1,2) else None,corner=6,band=40.);y=y1
    for s in(-1,1):
        for t in(-1,1):
            blade(b,'gun',16,96,s*46,84,t*46,s,t);blade(b,'steel',8,46,s*37.6,250,t*37.6,s,t);blade(b,'gun',7,38,s*29,388,t*29,s,t);BOX.append([s*46,t*46,8,8,84,140])
    bx(b,'gun',26,18,26,0,530,0,'fklrt');bx(b,'steel',14,16,20,3,548,0,'fklrt');mast(b,-8,548,5,84,r=1.6);mast(b,-8,548,-7,50,r=1.2)
def b217(b):
    # a square core with four wings that end one after the other
    R=random.Random(8);foot(b,102,102,R,h=16)
    mass(b,50,50,3,500,4,4,R,rib='steel',rd=2.6,rw=2.4,corner=5,band=40.,lit=(2,))
    for i,(ry,h) in enumerate(((0,420),(PI/2,346),(PI,272),(-PI/2,198))):
        with b.at(ry=ry):
            q=[*BOX];mass(b,34,26,3,h,4,3,R,z=-37,faces='flr',rib='gun',rd=2.2,rw=2.2,corner=4,band=40.,lit=(1,3) if i%2 else (2,),col=False);plant(b,34,24,h,R,z=-37,n=3)
            c,s=round(math.cos(ry)),round(math.sin(ry));BOX.append([-37*s,-37*c,(17 if c else 13),(13 if c else 17),3,h])
            for sx in(-1,1):blade(b,'steel',4.4,20,sx*14.8,h,-47.6,0,-1)
    for s in(-1,1):
        for t in(-1,1):blade(b,'gun',7,30,s*21,500,t*21,s,t)
    bx(b,'gun',26,16,26,0,500,0,'fklrt');mast(b,0,516,0,70,r=1.6)
CLS=dict(b210=0,b211=0,b212=1,b213=1,b214=2,b215=2,b216=3,b217=3)
if __name__=='__main__':
    for nm,c in CLS.items():
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            reset();BOX.clear();b=Bld(nm+('_l' if LO else ''));globals()[nm](b);b.meta={} if LO else dict(cls=c,box=[[round(v,2) for v in o] for o in BOX]);export(b,lod=False)
