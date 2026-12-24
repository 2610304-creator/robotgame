# Blocks of map 2 with halls for robots (V360). They replace three exhibits there (table OW2ALT in src/09d6i-inside.js; map 1 keeps the old ones):
#   b275 stepped block for b34 (70 x 63.7 x 109.8 m)   b276 chamfered block for b35 (52 x 55.7 x 97 m)   b277 data hall for b18 (80 x 48.9 x 21.6 m)
#   python3 b275_blocks.py [names]   then   PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# The far models' bounding boxes are those of the old ones to the last digit (oldbox.json, fitbox): the plan of the whole city hangs on them.
# Front -z, y = 0 the ground; storeys of 6 m over a ground floor of 12 m with a hall in it. meta.col = colliders.
import sys
import b260_row as br
from b260_row import *
LO=False;G=.35;H1=9.8;HC=11.6
def frame(b,f,w,d):
    # frames of the four walls of a block w x d: front, back, left (-x), right (+x)
    return b.at(*{'f':((0,0,-d/2),0),'k':((0,0,d/2),PI),'l':((-w/2,0,0),PI/2),'r':((w/2,0,0),-PI/2)}[f])
def facade(b,L,y0,y1,n,fl,R,rib='conc',rw=1.1,rd=1.3,sp='gun',sh=1.5,plates=.05,big=2,trim='glowA',lit=.1):
    # wall of glass behind ribs, a deep sill band on every storey; a few bays are closed by louvres or carry a balcony
    s=L/n;nf=max(1,round((y1-y0)/fl));u0,v0=R.randrange(60)*2,R.randrange(50)
    quad4(b,'room',[(-L/2,y0,0),(L/2,y0,0),(L/2,y1,0),(-L/2,y1,0)],(0,0,-1),[(u0,v0),(u0+2*n,v0),(u0+2*n,v0+nf),(u0,v0+nf)])
    for f in range(nf):
        y=y0+(y1-y0)*f/nf;dp=.95 if f%big==0 else .55
        if LO:bx(b,sp,L,sh+.2,.6,0,y,-.3,'f');continue
        bx(b,sp,L,sh,dp,0,y,-dp/2,'fu');bx(b,'steel',L,.22,dp,0,y+sh,-dp/2,'ft')
    for i in range(1,n):
        x=-L/2+s*i
        if LO:
            if i%2==0:bx(b,rib,rw*1.5,y1-y0,rd,x,y0,-rd/2,'flr' if rib=='conc' else 'f')
            continue
        bx(b,rib,rw,y1-y0,rd,x,y0,-rd/2,'flr')
    if LO:return
    for i in range(n):
        x=-L/2+s*(i+.5)
        for f in range(nf):
            y=y0+(y1-y0)*f/nf;r=R.random();h=(y1-y0)/nf
            if r<plates:
                bx(b,'dark',s-rw,h-sh-.2,.3,x,y+sh+.2,-.15,'f')
                for k in range(2):bx(b,'steel',s-rw-.3,.8,.35,x,y+sh+.7+k*(h-sh-.9)/2,-.4,'fu')
            elif r<plates+.045 and f:
                bx(b,'gun',s-rw-.1,.35,2.1,x,y+sh+.25,-1.35,'flrtu');bx(b,'steel',s-rw-.1,1.3,.12,x,y+sh+.6,-2.33,'fkt');bx(b,trim,s-rw-.8,.1,.12,x,y+sh+.12,-2.2,'f')
            elif r<plates+.08 and f:
                q=x+R.choice((-1,1))*s*.2;bx(b,'steel',1.8,1.2,.9,q,y+sh+.22,-.62,'flrt');bx(b,'dark',1.3,.8,.04,q-.1,y+sh+.42,-1.1,'f')
def crown(b,w,d,y,out=.9,h=1.5,m='conc',lit='glowA',par=1.4,roof='dark'):
    # cornice, lit line under it, roof and parapet of a step
    slab(b,m,rect(-w/2-out,w/2+out,-d/2-out,d/2+out),y-h+.3,y+.3,'tu' if not LO else 't')
    for f,L in(('f',w),('k',w),('l',d),('r',d)):
        with frame(b,f,w,d):
            bx(b,lit,L+1.2*out,.16,.16,0,y-h+.14,-out+.12,'fu' if not LO else 'f')
            if not LO and par:bx(b,'steel',L+2*out-(.5 if f in 'lr' else 0),par,.24,0,y+.3,-out+.24,'fkt')
            elif par:bx(b,'steel',L+2*out,par,.2,0,y+.3,-out+.2,'f')
def pier(b,w,d,y0,y1,a=2.6,m='conc',o=1.25):
    for sx in(-1,1):
        for sz in(-1,1):bx(b,m,a,y1-y0,a,sx*(w/2+o-a/2),y0,sz*(d/2+o-a/2),'fklr')
def lift(b,C,x,w,h,y,z=0.,glow='glowC'):
    # lift doors set on a wall (the hall towards -z): frame, two leaves, a lit head and lit call plates
    for s in(-1,1):
        bx(b,'inA',.8,h+.9,.8,x+s*(w/2+.4),y,z-.4,'flrt',c=3.4);bx(b,'inS',w/2-.06,h,.3,x+s*w/4,y,z-.15,'flr',c=3.);bx(b,'inC',.5,h-2.,.12,x+s*w*.32,y+1.,z-.36,'flrtu')
    bx(b,'inA',w,.9,.8,x,y+h,z-.4,'fu',c=3.4);lampq(b,glow,w*.7,.4,x,y+h+.25,z-.8,I=1.2,ax='f',th=.08,n=1);C.add(b,w+1.6,.8,x,z-.4,y,y+h+.9)
def drum(b,m,x,z,r0,r1,y0,y1,n=14,sides=True,top=True):
    for i in range(n):
        p,q=TAU*i/n,TAU*(i+1)/n;a,c,d,e=math.cos(p),math.sin(p),math.cos(q),math.sin(q)
        if sides:quad4(b,m,[(x+a*r1,y0,z+c*r1),(x+d*r1,y0,z+e*r1),(x+d*r1,y1,z+e*r1),(x+a*r1,y1,z+c*r1)],(a+d,0,c+e))
        if top:quad4(b,m,[(x+a*r0,y1,z+c*r0),(x+d*r0,y1,z+e*r0),(x+d*r1,y1,z+e*r1),(x+a*r1,y1,z+c*r1)],(0,1,0))
def column(b,C,x,z,a=1.7,h=HC,sides=(0,PI/2,PI,-PI/2),foot='inA',I=1.3):
    with b.at((x,0,z)):
        bx(b,foot,a+.5,2.2,a+.5,0,G,0,'fklrt');bx(b,'inW',a,h-G-2.2,a,0,G+2.2,0,'fklr',c=3.2);bx(b,'inS',a+.5,.8,a+.5,0,h-.8,0,'fklru')
        for ry in sides:
            with b.at(ry=ry):lampq(b,'glowW',.22,3.4,0,4.,-a/2,I=I,ax='f',th=.08)
        C.add(b,a+.5,a+.5,0,0,0,h)
def seat(b,C,x,z,w=6.,ry=0,m='inB'):
    # bench for robots: a steel block with a padded top, a lit foot
    with b.at((x,0,z),ry):bx(b,'inS',w,1.5,1.9,0,G,0,'fklr');bx(b,m,w+.2,.5,2.1,0,G+1.5,0,'fklrtu');bx(b,'glowC',w-.4,.1,.06,0,G+.25,-.98,'f');C.add(b,w+.2,2.1,0,0,0,G+2.)
def ground(b,C,w,holes,hall=None,back=.9,ylint=13.4,m='conc',foot='inA',post='steel',par=None):
    # ground floor of one wall w wide: holes = [('g'|'w', middle, width, bars)]; hall = [x0,x1] what the hall takes of it (inside faces)
    E=sorted((x-ww/2,x+ww/2) for _,x,ww,_ in holes)
    for k,x,ww,n in holes:
        if k=='g':gate(b,x,ww,G,H1,back,acc='glowA',post=post,LO=LO,lead=.0)
        else:
            windowh(b,x,ww,G,H1,back,n=n if not LO else 2,LO=LO)
            if C is not None:C.add(b,ww,back+.1,x,back/2-.05,0,H1)
        if LO:quad4(b,'dark',[(x-ww/2,G,0),(x+ww/2,G,0),(x+ww/2,H1,0),(x-ww/2,H1,0)],(0,0,-1))
    x=-w/2
    for a,c in E+[(w/2,w/2)]:
        if a-x>.02:
            bx(b,m,a-x-.02,H1-G,.02,(x+a)/2,G,.01,'f')
            if C is not None:C.add(b,a-x,back+.1,(x+a)/2,back/2-.05,0,H1)
        x=c
    if ylint:bx(b,'gun',w,ylint-H1-.47,.02,0,H1+.47,.01,'f')
    if E:bx(b,m,w,.45,.02,0,H1+.02,.03,'f')
    if C is not None:C.add(b,w,back,0,back/2,H1,ylint or 14.)
    if hall and not LO:hwall(b,hall[0],hall[1],G,HC,back,[(x-ww/2,x+ww/2,G+(0 if k=='g' else 1.3),H1) for k,x,ww,_ in holes],foot=foot)
def base(b,w,x,z0,z1,strips=()):
    # the flat stone the building stands on; its top only where it shows
    bx(b,'conc',w,G,z1-z0,x,0,(z0+z1)/2,'fklr')
    for a,c,e,f in strips:quad4(b,'conc',[(a,G,e),(c,G,e),(c,G,f),(a,G,f)],(0,1,0))
# ---------------------------------------------------------------- stepped block
def b275(b):
    R=random.Random(275);C=HCOL;Y0=13.4
    base(b,70,0,-30,30,[(-35,35,-30,-25.02),(-35,-30.02,-25.02,25),(30.02,35,-25.02,25),(-35,35,25,30)])
    T=((60,50,Y0,37.4,10,8),(48,40,38.9,68.9,7,6),(36,30,70.4,97.4,5,4))
    for k,(w,d,y0,y1,nw,nd) in enumerate(T):
        for f,L,n in(('f',w,nw),('k',w,nw),('l',d,nd),('r',d,nd)):
            with frame(b,f,w,d):facade(b,L,y0,y1,n,6.,R,rib='conc' if k<2 else 'steel',plates=.05 if f!='k' else .13)
        pier(b,w,d,y0-(1.2 if k else 0),y1,m='conc' if k<2 else 'steel');crown(b,w,d,y1+1.2,roof='dark')
    # ground floor: hall behind the front, service core at the back
    with frame(b,'f',60,50):
        ground(b,C,60,[('w',-24,10.4,4),('w',-12,10.4,4),('g',0,12,0),('w',12,10.4,4),('w',24,10.4,4)],(-29.1,29.1),m='gun')
        for i in(-3,-1,1,3):
            x=i*6.+(0 if abs(i)>1 else (1.05 if i>0 else -1.05));bx(b,'conc',1.5,Y0-1.2-G,1.2,x,G,-.6,'flr')
            if not LO:C.add(b,1.5,1.2,x,-.6,0,H1);bx(b,'glowA',.18,4.6,.1,x,3.6,-1.25,'flrtu')
        slab(b,'conc',rect(-31.2,31.2,-1.4,-.0),Y0-1.2,Y0+.1,'tu' if not LO else 't')
        # canopy on two posts over the forecourt
        slab(b,'gun',rect(-12.4,12.4,-8.7,-1.4),12.3,13.7,'tu');bx(b,'steel',25.2,.6,.3,0,13.2,-8.5,'fkt');bx(b,'glowA',24.,.18,.2,0,12.2,-8.5,'fkulr')
        for s in(-1,1):
            bx(b,'steel',1.1,12.3-G,1.1,s*11.3,G,-3.9,'fklr')
            if not LO:C.add(b,1.1,1.1,s*11.3,-3.9,0,12.3);bx(b,'glowC',.16,6.,.08,s*11.3,3.,-4.49,'flrtu')
        if not LO:
            for x in(-7.5,0,7.5):bx(b,'glowW',4.,.1,.9,x,12.2,-5.,'flrku')
        icon(b,'bat',-8.,15.2,-8.,2.1);br.board(b,'hall',2.,1.,15.2,-8.)
    for f,g in(('l',-1),('r',1)):
        with frame(b,f,60,50):   # local x = g * z
            ground(b,C,50,[('w',g*-18.5,10.4,4),('g',g*-6.4,10.4,0),('w',g*4.4,7.4,3)],(-24.1,8.) if g>0 else (-8.,24.1),m='gun')
            for z in(-12.5,-.2,9.2):bx(b,'conc',1.5,Y0-1.2-G,1.2,g*z,G,-.6,'flr');C.add(b,1.5,1.2,g*z,-.6,0,H1)
            slab(b,'conc',rect(-25.,25.,-1.4,-.0),Y0-1.2,Y0+.1,'tu' if not LO else 't')
            if not LO:
                for i in range(2):   # service side: louvres and a lit slot
                    x=g*(13.6+i*6.6);C.add(b,5.2,.6,x,-.3,0,9.4);bx(b,'dark',5.2,6.4,.3,x,3.,-.15,'flrtu')
                    for k in range(6):bx(b,'steel',4.8,.5,.3,x,3.4+k*1.,-.4,'fut')
                    bx(b,'glowA',4.4,.25,.12,x,10.3,-.06,'flrtu')
    with frame(b,'k',60,50):
        ground(b,C,60,[],m='gun');slab(b,'conc',rect(-31.2,31.2,-1.4,-.0),Y0-1.2,Y0+.1,'tu' if not LO else 't')
        for i in range(-4,5,2):bx(b,'conc',1.5,Y0-1.2-G,1.2,i*6.,G,-.6,'flr');C.add(b,1.5,1.2,i*6.,-.6,0,H1)
        if not LO:
            for x in(-12,0,12):   # service bays with rolled doors
                bx(b,'steel',8.6,9.,.4,x,G,-.2,'flrt')
                for k in range(6):bx(b,'dark',7.6,1.3,.12,x,G+.2+k*1.42,-.45,'fut')
                bx(b,'glowA',6.,.2,.2,x,10.2,-.1,'flrtu')
            for x in(-21,21):bx(b,'steel',1.1,11.,.9,x,G,-.45,'flrt');C.add(b,1.1,.9,x,-.45,0,11.);bx(b,'dark',4.,3.,1.,x-2.2 if x>0 else x+2.2,G,-.5,'flrt');C.add(b,4.,1.,x-2.2 if x>0 else x+2.2,-.5,0,G+3.)
    pier(b,60,50,G,Y0-1.2,m='conc')
    for sx in(-1,1):
        for sz in(-1,1):C.add(b,2.6,2.6,sx*29.95,sz*24.95,0,Y0)
    # things on the steps and on the roof
    for x,z in((-27,-8),(-27,6),(27,2),(9,-22.5),(-14,22.5)) if not LO else((-27,6),(27,2)):br.acu(b,x,38.9,z,3.)
    if not LO:
        for x,z in((-21,4),(21,-6)):br.acu(b,x,70.4,z,3.)
        bx(b,'steel',.7,.7,30,26.4,39.4,0,'fklrtu');b.cyl('steel',1.2,1.2,3.4,-26,40.6,-17,seg=10,G=9)
    bx(b,'gun',20,6.,14,2,98.9,2,'fklr');slab(b,'steel',rect(-8.6,12.6,-5.6,9.6),104.9,105.4);bx(b,'dark',10,3.2,8,4,105.4,2,'fklrt')
    if not LO:
        for i in range(5):bx(b,'dark',2.6,3.6,.2,-5.4+i*3.7,100.,-5.1,'fut')
        bx(b,'glowA',17.,.25,.12,2,104.3,-5.06,'fu')
    br.tank(b,-12,98.9,6,r=3.,h=3.4,m='steel');bx(b,'steel',.5,109.764-105.4,.5,-6,105.4,2,'fklrt')
    for i,(w,d,y0,y1) in enumerate(((60,50,HC,39.8),(48,40,37.4,71.3),(36,30,68.9,100.3))):BOX.append([0,0,w/2+1,d/2+1,y0,y1])
    BOX.append([2,2,10,7,98.,105.4]);BOX.append([0,0,35,30,0,G])
    if LO:return
    # ---- the hall: 58 x 32 m, gates in front and on both sides, lifts at the back ----
    X=29.1;z0,z1=-24.1,8.
    sheet(b,'inF',-X,X,z0,z1,G,g=4.2);sheet(b,'inC',-X,X,z0,z1,HC,-1,g=9.)
    with b.at((0,0,z1),PI):hwall(b,-X,X,G,HC,0,[(-28.,28.,G,G+8.6)],foot=None,g=5.)
    with b.at((0,0,z1)):bx(b,'inW',10.,8.7,.02,0,G,-.01,'f',c=4.2)
    BOX.append([0,16.5,30,8.5,0,HC])
    with b.at((0,0,z1)):
        for x in(-9.5,9.5):lift(b,C,x,8.4,9.2,G)
        for i in range(2):
            for s in(-1,1):alcove(b,C,s*(18.4+6.2*i),0,6.2,G,first=(i==0)==(s>0),end=(i==1)==(s>0))
        bx(b,'inB',5.6,5.4,.25,0,4.2,-.125,'flrtu',c=3.)
        for i in range(3):lampq(b,'glowC',1.4,3.6,(i-1)*1.75,5.1,-.25,I=.4,ax='f',th=.06)
    # desk in the middle, benches, columns in two rows
    drum(b,'inA',0,-6,2.2,3.6,G,G+2.3);drum(b,'glowC',0,-6,3.5,3.66,G+2.,G+2.14,top=False);drum(b,'inS',0,-6,0.,3.9,G+2.3,G+2.6)
    for w_,d_ in((7.4,3.),(3.,7.4),(5.6,5.6)):C.add(b,w_,d_,0,-6,0,G+2.6)
    for i in range(20):
        p,q=TAU*i/20,TAU*(i+1)/20;quad4(b,'glowW',[(math.cos(u)*r,HC-.06,-6+math.sin(u)*r) for u,r in((p,4.4),(q,4.4),(q,5.3),(p,5.3))],(0,-1,0));LAMPS.append((Vector((math.cos(p)*4.8,HC-.12,-6+math.sin(p)*4.8)),Vector((0,-1,0)),2.))
    for x in(-20,-9.6,9.6,20):
        for z in(-15.5,-1.5):column(b,C,x,z,sides=(0,PI) if abs(x)>15 else (0,PI/2 if x<0 else -PI/2))
    for x in(-14.8,14.8):seat(b,C,x,-15.5,6.4);seat(b,C,x,-1.5,6.4,ry=PI,m='inA')
    for z in(-20.,-10.5,1.8):
        for x in(-24.4,-14.8,14.8,24.4):lampq(b,'glowW',6.,.9,x,HC,z,I=1.6,th=.12)
    for z in(-15.5,-1.5):bx(b,'inS',2*X,.6,.8,0,HC-.6,z,'fku',c=5.2)
    for s in(-1,1):bx(b,'inA',.3,.045,14.,s*5.8,G,-17.1,'fklrt',c=4.7)
    BOX.extend(C)
# ---------------------------------------------------------------- chamfered block
def oct8(w,c):h=w/2;return [(-h+c,-h),(h-c,-h),(h,-h+c),(h,h-c),(h-c,h),(-h+c,h),(-h,h-c),(-h,-h+c)]
def sides8(b,w,c):
    # the eight walls of a square with cut corners: (name, frame, length)
    h=w/2;e=(2*h-c)/S2;L2=c*S2
    for i,(nm,ry) in enumerate((('f',0),('r',-PI/2),('k',PI),('l',PI/2))):
        v=Vector((0,0,-h));v.rotate(Matrix.Rotation(ry,3,'Y'));yield nm,b.at((v.x,0,v.z),ry),w-2*c
        v=Vector((0,0,-e));v.rotate(Matrix.Rotation(ry-PI/4,3,'Y'));yield nm+'d',b.at((v.x,0,v.z),ry-PI/4),L2
def b276(b):
    R=random.Random(276);C=HCOL;Y0=13.4;W=42;c=8
    base(b,52,0,-26,26);quad4(b,'conc',[(-26,G,-26),(26,G,-26),(26,G,-21.02),(-26,G,-21.02)],(0,1,0))
    for a,d,e,f in((-26,-21.02,-21.02,26),(21.02,26,-21.02,26),(-21.02,21.02,21.02,26)):quad4(b,'conc',[(a,G,e),(d,G,e),(d,G,f),(a,G,f)],(0,1,0))
    for sx in(-1,1):
        for sz in(-1,1):   # the ground under the cut corners
            vs=[(sx*21.02,G,sz*21.02),(sx*12.98,G,sz*21.02),(sx*21.02,G,sz*12.98)];f_=b._f([b.bm.verts.new(b.M@Vector(p)) for p in vs],'conc');f_.normal_update()
            if f_.normal.y<0:f_.normal_flip()
    for w,c_,y0,y1 in((W,c,Y0,61.4),(36,7,62.9,84.)):
        for nm,fr,L in sides8(b,w,c_):
            with fr:facade(b,L,y0,y1,4 if len(nm)==1 else 2,6.,R,rib='steel',rw=.8,rd=1.1,sp='gun',plates=.08,trim='glowC')
        for (x,z) in oct8(w+1.5,c_+.45):
            b.cyl('gun',1.05,1.05,y1-y0+1.,x*.985,(y0+y1)/2,z*.985,seg=6 if not LO else 4,caps=False,G=1e4)
        for y in ([25.4,37.4,49.4,y1] if w==W else [73.45,y1]) if not LO else ([37.4,y1] if w==W else [y1]):
            P=oct8(w+3.4,c_+1.);slab(b,'conc',P,y-.1,y+1.1,'tu' if not LO else '')
            if not LO or y==y1:
                for nm,fr,L in sides8(b,w+3.2,c_+.95):
                    with fr:bx(b,'glowA' if y==y1 else 'glowC',L-1.,.14,.12,0,y-.22,.2,'fu') if (len(nm)==1 or y==y1) else None
    slab(b,'dark',oct8(W+1.,c+.3),62.4,62.6,'t')
    # roof: the deck with its landing ring, lift house, mast
    slab(b,'gun',oct8(37.2,7.3),85.1,86.4);ring(b,'steel',oct8(37.2,7.3),oct8(36.6,7.2),86.4,87.4)
    b.cyl('dark',13.,13.6,.9,0,86.85,0,seg=24 if not LO else 12,G=9)
    if not LO:
        for i in range(28):
            p,q=TAU*i/28,TAU*(i+1)/28;quad4(b,'glowA',[(math.cos(u)*r,87.36,math.sin(u)*r) for u,r in((p,11.4),(q,11.4),(q,11.8),(p,11.8))],(0,1,0))
        for a in range(4):
            with b.at(ry=a*PI/2):quad4(b,'glowW',[(-.5,87.36,-9.),(.5,87.36,-9.),(.5,87.36,-4.5),(-.5,87.36,-4.5)],(0,1,0))
    bx(b,'steel',.5,97.001-86.4,.5,14.2,86.4,11.4,'fklrt');bx(b,'gun',4.4,3.2,3.6,13.4,86.4,12.4,'fklrt');bx(b,'glowR',.9,.5,.9,14.2,95.6,11.4,'fklrt')
    # ground floor
    for nm,fr,L in sides8(b,W,c):
        with fr:
            if nm in('f','l','r'):
                ground(b,C if not LO else None,L,[('w',-9.1,6.2,3),('g',0,10,0),('w',9.1,6.2,3)],(-12.63,12.63),m='gun',post='brass' if nm=='f' else 'steel')
                for x in(-5.55,5.55):
                    bx(b,'steel',.8,Y0-1.-G,1.1,x,G,-.55,'flr');C.add(b,.8,1.1,x,-.55,0,H1)
                    if not LO:bx(b,'glowC',.16,4.6,.1,x,3.6,-1.15,'flrtu')
            elif nm=='k':
                ground(b,C if not LO else None,L,[],m='gun')
                for x in(-6.5,0,6.5):bx(b,'steel',.8,Y0-1.-G,1.1,x,G,-.55,'flr');C.add(b,.8,1.1,x,-.55,0,H1)
                if not LO:
                    for x in(-3.25,3.25):
                        bx(b,'dark',5.2,8.4,.3,x,G,-.15,'flrt')
                        for k in range(5):bx(b,'steel',4.8,1.4,.12,x,G+.3+k*1.6,-.36,'fut')
                        bx(b,'glowA',4.,.2,.16,x,9.6,-.08,'flrtu')
                    for x in(-9.75,9.75):bx(b,'steel',1.2,11.,.9,x,G,-.45,'flrt');C.add(b,1.2,.9,x,-.45,0,G+11)
            else:
                ground(b,C if not LO else None,L,[('w',0,8.4,4)] if nm[0] in 'fl' else [],(-5.28,5.28),m='gun')
                if not LO and nm[0] not in 'fl':
                    bx(b,'dark',7.,5.,.3,0,3.4,-.15,'flrtu');C.add(b,7.,.6,0,-.3,0,8.4)
                    for k in range(5):bx(b,'steel',6.4,.5,.3,0,3.8+k*.95,-.4,'fut')
    for (x,z) in oct8(W+1.5,c+.45):b.cyl('gun',1.15,1.15,Y0-1.-G,x*.985,(Y0-1.+G)/2,z*.985,seg=6 if not LO else 4,caps=False,G=1e4);BOX.append([x*.985,z*.985,.95,.95,0,H1])
    slab(b,'conc',oct8(W+3.4,c+1.),Y0-1.,Y0+.1,'tu')
    with b.at((0,0,-21)):   # canopy over the front gate, on two posts
        slab(b,'gun',rect(-9.4,9.4,-8.7,-1.3),12.5,13.8,'tu');bx(b,'steel',19.4,.6,.3,0,13.3,-8.5,'fkt');bx(b,'glowA',18.4,.18,.2,0,12.4,-8.5,'fkulr')
        for s in(-1,1):
            bx(b,'steel',.9,12.5-G,.9,s*8.4,G,-3.6,'fklr');C.add(b,.9,.9,s*8.4,-3.6,0,12.5)
            if not LO:bx(b,'glowC',.16,6.,.08,s*8.4,3.,-4.09,'flrtu')
        if not LO:
            for x in(-4.5,4.5):bx(b,'glowW',4.,.1,.9,x,12.4,-4.8,'flrku')
        icon(b,'whl',-5.4,15.4,-8.,2.1,acc='glowA');br.board(b,'hab_h1',1.9,1.6,15.4,-8.)
    for y0,y1 in((0,G),):BOX.append([0,0,26,26,y0,y1])
    for w,c_,y0,y1 in((W+2,c+.6,HC,62.),(38,7.4,61.4,87.)):
        h=w/2;BOX.append([0,0,h,h-c_,y0,y1]);BOX.append([0,0,h-c_,h,y0,y1])
        for i in range(4):
            q=c_*(i+.5)/4
            for s in(-1,1):BOX.append([0,s*(h-q),h-c_+q,c_/8,y0,y1])
    if LO:return
    # ---- the hall: a ring round the lift core, three gates ----
    P=oct8(40.2,7.63);poly(b,'inF',P,G,1,3.4);poly(b,'inC',P,HC,-1,5.6)
    with b.at((0,0,20.1),PI):hwall(b,-12.47,12.47,G,HC,0,[(-12.47,12.47,G,8.4)],foot=None)
    with b.at((0,0,20.1)):
        for i in range(4):alcove(b,C,-9.3+6.2*i,0,6.2,G,first=i==0,end=i==3)
        for s in(-1,1):C.add(b,.8,2.,s*13.0,-1.,0,HC)
    K=5.6
    for ry in(0,PI/2,PI,-PI/2):
        with b.at(ry=ry):
            with b.at((0,0,-K),PI):hwall(b,-K,K,G,HC,0,foot='inC',g=3.8)
            lift(b,C,0,8.2,9.2,G,z=-K);lampq(b,'glowW',8.,.9,0,HC,-10.3,I=1.6,th=.12);lampq(b,'glowW',8.,.9,0,HC,-17.4,I=1.3,th=.12)
            for s in(-1,1):bx(b,'inC',.9,HC-G,.9,s*K,G,-K-.05,'flr',c=3.8) if s>0 else None
        with b.at(ry=ry-PI/4):lampq(b,'glowW',6.,.9,0,HC,-15.6,I=1.4,th=.12)
    BOX.append([0,0,K+.05,K+.05,0,HC])
    for s in(-1,1):
        # goods on stands in the cut corners in front, benches at the back
        b.cyl('inS',2.,2.3,.9,s*13.4,G+.45,-13.4,seg=14,G=9);b.cyl('glowA',2.12,2.12,.12,s*13.4,G+.62,-13.4,seg=14,caps=False,G=9)
        for w_,d_ in((4.4,2.2),(2.2,4.4),(3.4,3.4)):BOX.append([s*13.4,-13.4,w_/2,d_/2,0,G+.9])
        with b.at((s*13.4,0,-13.4),s*-PI/4):
            if s<0:wheel(b,0,G+.9+1.75,-.1,1.75,1.3,hub='inA',seg=14);bx(b,'inS',1.3,.6,1.5,0,G+.9,0,'fklrt')
            else:
                bx(b,'inS',1.4,.5,1.4,0,G+.9,0,'fklrt');arm(b,0,G+1.4,0,'inA',1.7)
        BOX.append([s*13.4,-13.4,1.7,1.7,0,G+7.])
        seat(b,C,s*13.6,13.4,6.,ry=PI-s*PI/4 if s>0 else PI+PI/4)
    for x,z,w_,d_ in((-5.2,-15.6,.3,8.),(5.2,-15.6,.3,8.)):bx(b,'inA',w_,.045,d_,x,G,z,'fklrt',c=4.)
    BOX.extend(C)
# ---------------------------------------------------------------- data hall
def b277(b):
    R=random.Random(277);C=HCOL;w,d=60,36;H=18.;HT=14.2;zc=4.
    base(b,80,6,-26,22,[(-34,46,-26,-14.02),(-34,-30.02,-14.02,22),(30.02,46,-14.02,22)]);BOX.append([6,-2,40,24,0,G])
    with b.at((0,0,zc)):
        def cladding(L,y0,y1,holes,n=5,m='panel',dp=1.3):
            # steel portals standing out of the wall, ribbed sheet between them, a lit line under the edge of the roof
            s=L/n
            E=sorted((x-ww/2,x+ww/2) for _,x,ww,_ in holes)
            bx(b,m,L,H-y0-1.4,.02,0,y0,.01,'f')
            for i in range(n):
                x=-L/2+s*(i+.5)
                if LO:continue
                for k in range(2):bx(b,'steel' if k%2 else m,s-1.5,1.4,.28,x,y0+.5+k*2.,-.14,'fut')
            for i in range(n+1):
                x=-L/2+s*i
                if i in(0,n):x+=(.5 if i==0 else -.5)
                bx(b,'gun',1.2,H-G-.2,dp,x,G,-dp/2,'flr' if LO else 'flrt')
                if not LO:C.add(b,1.2,dp,x,-dp/2,0,H1);bx(b,'glowG' if i in(0,n) else 'dark',.18,7. if i in(0,n) else 1.2,.1,x,4.,-dp-.05,'flr')
            bx(b,'steel',L+(2*(1.3+.2) if L>50 else -.04),1.3,dp+.2-(.05 if dp<1 else 0),0,H-1.3,-(dp+.2)/2+(.05 if dp<1 else 0),'fut' if not LO else 'ft');bx(b,'glowG',L-1.,.14,.12,0,H-1.45,-dp-.02,'fu' if not LO else 'f')
        F=[('g',-23.9,9.8,0),('w',-12,9.4,4),('w',0,9.4,4),('w',12,9.4,4),('w',24,9.4,4)]
        with frame(b,'f',w,d):
            ground(b,C if not LO else None,w,F,(-29.1,29.1),ylint=None,m='panel',foot='inB');cladding(w,H1+.5,H,F)
            br.canopy(b,-23.9,10.2,acc='glowG',out=4.,y=11.2);br.board(b,'data',2.2,0,14.6,-.5);icon(b,'bat',-23.9,14.4,-.5,2.6,acc='glowG')
        with frame(b,'k',w,d):
            ground(b,C if not LO else None,w,F[:1],(-29.1,29.1),ylint=None,m='panel',foot='inB');cladding(w,H1+.5,H,[],dp=.75)
            if not LO:
                for x in(-12,0,12,24):
                    C.add(b,7.,.6,x,-.3,0,8.4);bx(b,'dark',7.,5.,.3,x,3.4,-.15,'flrtu')
                    for k in range(5):bx(b,'steel',6.4,.5,.3,x,3.8+k*.95,-.4,'fut')
        for f in 'lr':
            with frame(b,f,w,d):
                ground(b,C if not LO else None,d,[],(-17.1,17.1),ylint=None,m='panel',foot='inB');cladding(d,H1+.5,H,[],n=3)
                if not LO:
                    for x in(-12,0,12) if f=='l' else(12,):
                        bx(b,'gun',6.4,7.6,.35,x,1.6,-.175,'flrtu')
                        for k in range(3):bx(b,'steel',5.8,1.7,.12,x,2.+k*2.4,-.4,'fut')
        slab(b,'dark',rect(-29.6,29.6,-17.6,17.6),H-1.,H-.2,'t')
        # cooling on the roof
        for x in(-20,-6,8):
            for z in(-7,7):
                bx(b,'steel',9.4,2.2,9.4,x,H+.3,z,'fklrt');bx(b,'dark',8.,.5,8.,x,H-.2,z,'fklr')
                if LO:continue
                b.cyl('dark',3.6,3.6,.3,x,H+2.45,z,seg=10,G=9);drum(b,'gun',x,z,3.2,3.75,H+2.5,H+3.1,n=12)
                for a in range(2):b.box('gun',6.8,.12,.5,x,H+2.86+a*.1,z,ry=a*PI/2+.4,bev=0,bot=False)
                for k in range(2):bx(b,'dark',8.6,.5,.1,x,H+.6+k*.8,z-4.75,'f')
        bx(b,'gun',9.,3.,14.,22.5,H-.2,2,'fklrt');bx(b,'steel',.8,.8,26,14.6,H+.4,0,'fklrtu')
        bx(b,'gun',5,3.8,5,24,17.8,-12,'fklrt')
        BOX.append([0,0,30.6,18.6,HT,21.])
    # transformer yard beside the hall: two units on their beds, cable trunks into the wall
    for z in(-7,10):
        bx(b,'gun',8.4,.5,8.2,39.2,G,z,'fklrt');bx(b,'gun',6.4,5.2,5.,39.4,G+.5,z,'fklrt');BOX.append([39.4,z,4.2,4.1,0,G+.5]);BOX.append([39.4,z,3.8,3.7,0,G+5.7])
        for s in(-1,1):
            if LO:bx(b,'steel',5.6,4.2,1.1,39.4,G+1.,z+s*3.05,'fklrt')
            else:
                for k in range(6):bx(b,'steel',.3,4.2,1.1,36.9+k*1.,G+1.,z+s*3.05,'fklrtu')
        bx(b,'steel',7.,1.,1.1,33.7,G+3.7,z,'fkut');BOX.append([33.6,z,3.8,.6,G+3.7,G+4.7])
        if not LO:
            for dz in(-1.5,0,1.5):b.cyl('brass',.3,.42,1.7,40.6,G+6.55,z+dz,seg=8,G=9)
            bx(b,'glowA',.1,.5,2.4,42.66,3.6,z,'rtu');bx(b,'glowG',.1,.2,3.6,42.66,4.8,z,'rtu')
    for z,l in((-15.6,'f'),(19.,'k')):   # low walls round the yard
        bx(b,'conc',14.4,2.6,.8,38.4,G,z,'fklrt');BOX.append([38.4,z,7.2,.4,0,G+2.6]);bx(b,'steel',14.6,.25,1.,38.4,G+2.6,z,'fklrtu')
    if LO:return
    # ---- the hall: racks in two rows, wide aisles between them, gates at two corners ----
    X=29.1;z0,z1=-13.1,21.1
    sheet(b,'inF',-X,X,z0,z1,G,g=3.8);sheet(b,'inC',-X,X,z0,z1,HT,-1,g=6.6)
    for q,ry,p,r in(((0,0,zc-18),0,-X,X),((0,0,zc+18),PI,-X,X),((-30,0,zc),PI/2,-17.1,17.1),((30,0,zc),-PI/2,-17.1,17.1)):
        with b.at(q,ry):hwall(b,p,r,HC,HT,.9,foot=None,g=4.4);C.add(b,2*r+1.8,.9,0,.45,HC,HT)
    BOX.append([0,zc,30,18,HT,H])
    n=8;s=4.3;x0=-14.6
    for z in(-1.2,11.2):
        for i in range(n):
            x=x0+s*(i+.5)
            with b.at((x,0,z)):
                bx(b,'inC',s-.25,8.6,3.,0,G+.3,0,'fklrt')
                for ry in(0,PI):
                    with b.at(ry=ry):
                        m_='inB' if (i+(z>0))%3 else 'inS';bx(b,m_,s-1.1,7.4,.14,0,G+.9,-1.57,'f',c=3.8);bx(b,m_,s-1.1,7.4,.14,0,G+.9,-1.57,'lrt')
                        for k in range(3):
                            u=(-1.05,-.1,.95)[k];h=R.uniform(1.4,5.6);y=G+1.5+R.uniform(0,6.-h);g=R.choice(('glowG','glowC','glowG'));lampq(b,g,.16,h,u,y,-1.64,I=1.4,ax='f',th=.06,n=2)
                        for k in range(2):bx(b,'inC',2.4,.3,.2,0,G+2.6+k*3.,-1.68,'ft')
        L=n*s;bx(b,'inS',L+.5,.3,3.5,x0+L/2,G,z,'fklrt',c=4.6);bx(b,'inS',L+1.,.5,1.6,x0+L/2,10.4,z,'fklrtu',c=5.)
        for i in range(0,n+1,2):bx(b,'inS',.4,1.3,.4,x0+s*i+(.4 if i==0 else -.4 if i==n else 0),G+8.75,z,'fklr')
        C.add(b,L+.5,3.6,x0+L/2,z,0,10.9)
        for q in(-1,1):bx(b,'glowC',L-1.,.06,.12,x0+L/2,G+.3,z+q*1.66,'fkt')
    for z in(-8.2,4.9,17.):
        for x in(-22,-9,3,15,25.4):lampq(b,'glowW',7. if x<20 else 5.,.9,x,HT,z,I=1.75,th=.12)
    for z in(-1.2,11.2):bx(b,'inS',2*X,.7,.9,0,HT-.7,z,'fku',c=6.)
    # control desk by the left wall, cooling units at the back
    with b.at((-X,0,3),-PI/2):
        bench(b,C,0,-3.4,9.,G,d=2.2,h=2.9);bx(b,'glowC',8.4,.14,.06,0,G+2.1,-5.63,'f');bx(b,'inB',11.,5.4,.3,0,4.6,-.17,'flrtu',c=3.6)
        for i in range(4):lampq(b,'glowC' if i%2 else 'glowG',2.1,3.6 if i%3 else 2.2,(i-1.5)*2.6,5.6,-.34,I=.35,ax='f',th=.06)
    with b.at((0,0,z1)):
        for x in(-22.,-12.,-2.,8.):
            bx(b,'inS',6.2,6.4,2.2,x,G,-1.1,'flrt',c=3.4);C.add(b,6.2,2.2,x,-1.1,0,G+6.4);bx(b,'inC',4.8,4.4,.1,x,G+1.,-2.25,'flrtu')
            for k in range(4):bx(b,'inS',4.6,.3,.1,x,G+1.4+k*1.05,-2.35,'fut')
            bx(b,'inA',1.4,HT-G-6.4,1.4,x,G+6.4,-1.1,'flr',c=4.);bx(b,'glowG',1.,.25,.08,x+2.,G+5.8,-2.24,'flrtu')
    BOX.extend(C)
CFGK={'b275':4.2,'b276':4.2,'b277':3.8};NEWOLD={'b275':'b34_l','b276':'b35_l','b277':'b18_l'}
if __name__=='__main__':
    for nm in('b275','b276','b277'):
        if sys.argv[1:] and nm not in sys.argv[1:]:continue
        for LO in(False,True):
            br.LO=LO;rh.CFG['k']=CFGK[nm];reset();BOX.clear();HCOL.clear();LAMPS.clear();b=Bld(nm+('_l' if LO else ''));globals()[nm](b)
            b.meta={} if LO else dict(box=[[round(v,2) for v in o] for o in BOX][:1],col=[[round(v,2) for v in o] for o in BOX]);export(b,lod=False);trim(b.name)
            if LO:fitbox(b.name,OLD[NEWOLD[nm]])
            xs=[v.co for v in b.bm.verts];print('  ',[round(f(v[i] for v in xs),2) for i in range(3) for f in(min,max)])
