# The first 28 m of the towers of map 2 (V360): a base made for robots of 6 m that also drive, and the hall behind its four open gates.
#   outside  plinth with ramps, deep portals with a canopy, bays between stone piers (glazing set back, doors for cars, washed walls),
#            above them a ledge with a parapet in front of a second glazed storey, closed by a cornice
#   inside   hall 16 m high: turntable in the middle, charging alcoves, parts racks, exhibits, counter with a panel of light, lifts in the
#            solid corners, columns
# The light is baked: every corner of the mesh gets the light of the lamps listed in LAMPS (distance, angle, shadow rays) and the ambient
# occlusion. Byte 6 of a vertex: shade (in* materials: lamp light x occlusion, 255 = 1.7), byte 7: lamp light on outside walls (255 = 2).
# Colliders for walking go to s.col as [x, z, half x, half z, y0, y1].
import math
import numpy as np
from mathutils.bvhtree import BVHTree
import kit
from kit import *
G=7.2;GH=14.4;HC=16.8;LG=19.6;TOP=28.4;IN_G=1.7   # half gate, gate head, hall ceiling, ledge, top of the base, value of shade 255
CUT=[None]
def quad4(b,m,P,out,uv=None):
    vs=[b.bm.verts.new(b.M@Vector(p)) for p in P];f=b._f(vs,m);f.normal_update()
    if f.normal.dot(b.M.to_3x3()@Vector(out))<0:f.normal_flip()
    if uv:
        for lp in f.loops:lp[b.uvl].uv=uv[vs.index(lp.vert)]
def bx(b,m,w,h,d,x,y,z,f='flrt'):
    # box standing on y, centred on x,z, only the faces named (f -z, k +z, l -x, r +x, t top, u bottom); nothing below CUT
    c0=CUT[0]
    if c0 is not None:
        if y+h<=c0+.3:return
        if y<c0:h-=c0-y;y=c0;f=f.replace('u','')
    a,c,e,g=x-w/2,x+w/2,z-d/2,z+d/2;y1=y+h
    if 'f' in f:quad4(b,m,[(a,y,e),(c,y,e),(c,y1,e),(a,y1,e)],(0,0,-1))
    if 'k' in f:quad4(b,m,[(a,y,g),(c,y,g),(c,y1,g),(a,y1,g)],(0,0,1))
    if 'l' in f:quad4(b,m,[(a,y,e),(a,y,g),(a,y1,g),(a,y1,e)],(-1,0,0))
    if 'r' in f:quad4(b,m,[(c,y,e),(c,y,g),(c,y1,g),(c,y1,e)],(1,0,0))
    if 't' in f:quad4(b,m,[(a,y1,e),(c,y1,e),(c,y1,g),(a,y1,g)],(0,1,0))
    if 'u' in f:quad4(b,m,[(a,y,e),(c,y,e),(c,y,g),(a,y,g)],(0,-1,0))
def cuts(a,c,step,ex=()):
    # a..c with cuts at ex and no piece longer than step
    P=sorted({round(v,3) for v in (a,c,*ex) if a-1e-6<=v<=c+1e-6});out=[]
    for p,q in zip(P,P[1:]):
        n=max(1,math.ceil((q-p)/step-.05));out+=[p+(q-p)*i/n for i in range(n)]
    return out+[P[-1]]
def sheet(b,m,us,vs,at,out):
    # a wall, floor or ceiling cut into cells: at(u,v) -> point; m: a material or m(u,v) at the middle of a cell (None: a hole)
    V={};n=b.M.to_3x3()@Vector(out)
    for i in range(len(us)-1):
        for j in range(len(vs)-1):
            k=m((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2) if callable(m) else m
            if not k:continue
            q=[]
            for a,c in((i,j),(i+1,j),(i+1,j+1),(i,j+1)):
                if (k,a,c) not in V:V[(k,a,c)]=b.bm.verts.new(b.M@Vector(at(us[a],vs[c])))
                q.append(V[(k,a,c)])
            f=b._f(q,k);f.normal_update()
            if f.normal.dot(n)<0:f.normal_flip()
def bxg(b,m,x0,x1,y0,y1,z0,z1,f='flrk',g=4.):
    # box given by its limits, its faces cut into cells of g metres
    X,Y,Z=cuts(x0,x1,g),cuts(y0,y1,g),cuts(z0,z1,g)
    if 'f' in f:sheet(b,m,X,Y,lambda u,v:(u,v,z0),(0,0,-1))
    if 'k' in f:sheet(b,m,X,Y,lambda u,v:(u,v,z1),(0,0,1))
    if 'l' in f:sheet(b,m,Z,Y,lambda u,v:(x0,v,u),(-1,0,0))
    if 'r' in f:sheet(b,m,Z,Y,lambda u,v:(x1,v,u),(1,0,0))
    if 't' in f:sheet(b,m,X,Z,lambda u,v:(u,y1,v),(0,1,0))
    if 'u' in f:sheet(b,m,X,Z,lambda u,v:(u,y0,v),(0,-1,0))
SIDES=lambda w,d:((0,w,d),(PI,w,d),(PI/2,d,w),(-PI/2,d,w))
class Foot:
    def __init__(s,b,w,d,F,var,R,LO):
        s.b=b;s.w=w;s.d=d;s.F=F;s.var=var;s.R=R;s.LO=LO;s.col=[];s.mid=[];s.lamps=[];s.half=(0,1,2,3) if LO else (0,2);s.acc={'charge':'inB','service':'inA','expo':'inA'}[var];s.gl={'charge':'glowC','service':'glowA','expo':'glowC'}[var]
        hx,hz=w/2,d/2;s.cw=max(8.8,hx-24.2);s.cd=hz-24.2 if hz>=36 else min(hz-11,12.)
        s.outside()
        if not LO:
            s.hall()
            q=[[-x+0.,-z+0.,hx_,hz_,y0,y1] for x,z,hx_,hz_,y0,y1 in s.col];s.col=s.mid+s.col+[o for o in q if o not in s.col];s.lamps+=[((-p[0],p[1],-p[2]),(-n_[0],n_[1],-n_[2]),*o) for p,n_,*o in s.lamps]
    # ---- colliders and lamps, given in the present frame ----
    def box(s,x0,x1,z0,z1,y0,y1):
        p,q=s.b.M@Vector((x0,0,z0)),s.b.M@Vector((x1,0,z1));s.col.append([round((p.x+q.x)/2,2),round((p.z+q.z)/2,2),round(abs(p.x-q.x)/2,2),round(abs(p.z-q.z)/2,2),y0,y1])
    def lamp(s,p,n,I,k=1.,r2=2.):
        s.lamps.append((tuple(s.b.M@Vector(p)),tuple((s.b.M.to_3x3()@Vector(n)).normalized()),I,k,r2))
    # ---- outside ----
    def outside(s):
        b,F=s.b,s.F;HX,HZ=s.w/2+4,s.d/2+4
        S4=SIDES(s.w,s.d);S=[S4[k] for k in s.half]
        for k in s.half:
            ry,L,D=S4[k]
            with b.at(ry=ry):s.side(k,L/2+4,D/2+4)
        # roof of the base
        if s.LO:bx(b,'dark',s.w+7,.1,s.d+7,0,TOP-.1,0,'t');bx(b,'conc',s.w+8,F+1.2,s.d+8,0,-1.2,0,'fklrt')
        else:
            bxg(b,'dark',-HX+2,HX-2,0,TOP-.6,-HZ+2,0,'t',14.)
            for ry,L,D in S:
                with b.at(ry=ry):bx(b,'steel',L+7.3,.6,1.6,0,TOP-.6,-D/2-2.85,'tk')
        # colliders: platform with a notch at each ramp, the base above the hall
        s.box(-HX+2.2,HX-2.2,-HZ+2.2,HZ-2.2,-1.2,F);s.box(-HX+.5,HX-.5,-HZ+.5,HZ-.5,18.4,TOP);s.box(-HX+2.2,HX-2.2,-HZ+2.2,HZ-2.2,HC,18.4);s.mid=s.col;s.col=[]
        for ry,L,D in S:
            with b.at(ry=ry):
                E,H=D/2+4,L/2+4
                for q in(-1,1):s.box(q*(G+.2),q*H,-E,-E+2.2,-1.2,F)
                s.box(-G-.2,G+.2,-E+1.1,-E+2.2,-1.2,round(F*.75,2));s.box(-G-.2,G+.2,-E,-E+1.1,-1.2,round(F*.25,2))
                for q in(-1,1):
                    s.box(q*(G-.1),q*(H-1.8),-E+1.8,-E+4.1,F,18.4);s.box(q*(G-.4),q*G,-E+2.2,-E+3.2,F,GH);s.box(q*G,q*(G+3),-E+.35,-E+1.8,F,TOP);s.box(q*(H-3.85),q*(H-.25),-E+.25,-E+2.6,F,TOP)   # walls either side of the gate, its leaves, pylons, corner piers
                    s.box(q*(G-.05),q*(G+.85),-E+4,-E+4.55,F,GH+.8)
                    n=max(1,round((H-3.4-G-4.)/7.4));y=(H-3.4-G-3)/n
                    for i in range(1,n):s.box(q*(G+3+y*i)-1.1,q*(G+3+y*i)+1.1,-E+.35,-E+1.8,F,18.4)
                s.box(-G,G,-E+1.4,-E+4,GH,18.4);s.box(-G-3.6,G+3.6,-E-2.3,-E+1.4,16.2,17.2)
    def side(s,k,H,E):
        b,F,R,LO=s.b,s.F,s.R,s.LO;W=-E+2.2;P0=G+3.;C0=H-3.4;ref=-E+4   # W: wall, P0: outside edge of the portal, C0: inside edge of the corner pier, ref: inner face of the wall
        n=max(1,round((C0-P0-1.)/7.4)) if not LO else max(1,round((C0-P0)/11.));PW=1.7
        # platform: edge, top, ramp at the gate
        for q in(-1,1):
            a,c=sorted((q*(G+.2),q*H))
            if not LO:
                X=cuts(a,c,8.);sheet(b,'conc',X,[-1.2,F-.12],lambda u,v:(u,v,-E),(0,0,-1));sheet(b,'conc',X,[0,1],lambda u,v:(u,F-.12+.12*v,-E+.12*v),(0,1,-1));sheet(b,'conc',X,[-E+.12,W],lambda u,v:(u,F,v),(0,1,0))
                quad4(b,'conc',[(q*(G+.2),0,-E),(q*(G+.2),F,-E+.12),(q*(G+.2),F,W)],(-q,0,0))
        if not LO:sheet(b,'conc',cuts(-G-.2,G+.2,5.),[0,1],lambda u,v:(u,.06+(F-.06)*v,-E+2.2*v),(0,1,-.2))
        # walls, ledge and upper storey either side of the portal
        for q in(-1,1):
            a,c=sorted((q*P0,q*(H-2.2)));w=c-a;m=(a+c)/2
            bay=(C0-P0)/n
            if LO:
                quad4(b,'conc',[(a,F,W),(c,F,W),(c,18.4,W),(a,18.4,W)],(0,0,-1))
                for i in range(n):x=q*(P0+bay*(i+.5));bw=bay-PW-.6;s.room(x-bw/2,x+bw/2,2.4,16.4,W-.12,max(1,round(bw/3)),3)
                for i in range(1,n):bx(b,'conc',PW,TOP-2-F,1.65,q*(P0+bay*i),F,W-.82,'flr')
                quad4(b,'gun',[(a,18.4,-E+.3),(c,18.4,-E+.3),(c,LG+1.3,-E+.3),(a,LG+1.3,-E+.3)],(0,0,-1))
            else:
                for i in range(n):s.bay(q,q*(P0+bay*(i+.5)),bay-PW,W,k,i,n)
                for i in range(1,n):s.pier(q*(P0+bay*i),PW,W,-E+.55)
                # string course, ledge with its line of light, parapet between the piers
                sheet(b,'gun',cuts(a,c,8),[17.3,18.4],lambda u,v:(u,v,W-.3),(0,0,-1));quad4(b,'dark',[(a,17.3,W),(c,17.3,W),(c,17.3,W-.3),(a,17.3,W-.3)],(0,-1,0))
                e0,e1=sorted((q*P0,q*C0));sheet(b,'steel',cuts(e0,e1,8),[18.4,19.6],lambda u,v:(u,v,-E+.3),(0,0,-1));sheet(b,'conc',cuts(e0,e1,3.7),[-E+.3,W],lambda u,v:(u,18.4,v),(0,-1,0));sheet(b,'conc',cuts(e0,e1,8),[-E+.3,-E+4.2],lambda u,v:(u,LG,v),(0,1,0))
                for i in range(n):
                    x=q*(P0+bay*(i+.5));bw=bay-PW-.5;bx(b,'gun',bw,1.25,.3,x,LG+.25,-E+.75,'fkut');bx(b,'steel',bw+.2,.16,.5,x,LG+1.5,-E+.75,'fkut');bx(b,'glowA' if s.var!='charge' else 'glowC',bw*.9,.14,.08,x,18.78,-E+.26,'fut')
                    s.lamp((x,18.5,-E+.2),(0,-1,-.3),1.6,.6,.5)
                    bx(b,'steel',.28,26.4-LG,.6,x,LG,-E+3.9,'flr')
            s.room(a,c,LG,26.4,-E+4.2,max(1,round(w/3)),2)
            # corner pier
            x=q*(H-2.05)
            if k<2:
                f='fk'+('l' if q<0 else 'r')
                if LO:bx(b,'conc',3.2,TOP-2-F,3.2,x,F,-E+2.05,f.replace('k',''))
                else:
                    s.pier3(x,3.2,-E+.45,-E+3.65)
            if not LO:x=q*(H-2.05);bx(b,'glowW',1.4,.05,.14,x,F,-E+.28,'ft');s.lamp((x,F+.1,-E+.02),(0,1,.12),12.,.7,1.6)
            elif LO:pass
        # cornice over everything
        if LO:bx(b,'conc',2*H-.7,2,3.6,0,TOP-2,-E+2.15,'fu')
        else:
            X=cuts(-H+.35,H-.35,7.4);sheet(b,'conc',X,[TOP-2,TOP-.5],lambda u,v:(u,v,-E+.35),(0,0,-1));bx(b,'steel',2*H-.4,.42,.6,0,TOP-.5,-E+.5,'fut');bx(b,'dark',2*H-.7,.16,.12,0,TOP-1.7,-E+.31,'fut');sheet(b,'conc',X,[-E+.35,-E+4.2],lambda u,v:(u,TOP-2,v),(0,-1,0))
        s.portal(k,H,E,W)
    def room(s,a,c,y0,y1,z,nc,nv,m='room'):
        u0,v0=s.R.randrange(90)*2,s.R.randrange(60);quad4(s.b,m,[(a,y0,z),(c,y0,z),(c,y1,z),(a,y1,z)],(0,0,-1),[(u0,v0),(u0+nc,v0),(u0+nc,v0+nv),(u0,v0+nv)])
    def pier(s,x,w,W,z):
        # stone pier in front of the wall, free standing above the ledge, on a block
        b,F=s.b,s.F;Y=[F+1.7,7.,18.4]
        sheet(b,'conc',[x-w/2,x+w/2],Y,lambda u,v:(u,v,z),(0,0,-1))
        for q in(-1,1):sheet(b,'conc',[z,W],Y,lambda u,v:(x+q*w/2,v,u),(q,0,0))
        bx(b,'conc',w,26.4-LG,1.7,x,LG,z+.85,'fklr');bx(b,'gun',w+.5,1.7,W-z+.2,x,F,(z+W)/2-.1,'flrt')
        bx(b,'dark',.24,11.4,.1,x,4.4,z-.05,'flr')
    def pier3(s,x,w,z0,z1):
        b,F=s.b,s.F;x0,x1=x-w/2,x+w/2
        for f in('f','l','r','k'):
            # the two sides that look into the building show only above the ledge
            Y=[F+1.7,7.,18.4,26.4] if f in('fl' if x<0 else 'fr') or f=='k' and z0>0 else [LG,26.4]
            if f in'fk':sheet(b,'conc',[x0,x1],Y,lambda u,v:(u,v,z0 if f=='f' else z1),(0,0,-1 if f=='f' else 1))
            else:sheet(b,'conc',[z0,z1],Y,lambda u,v:(x0 if f=='l' else x1,v,u),(-1 if f=='l' else 1,0,0))
        bx(b,'gun',w+.4,1.7,w+.4,x,F,(z0+z1)/2,'fklrt')
        for y in(9.2,18.3):bx(b,'steel',w+.24,.5,w+.24,x,y,(z0+z1)/2,'fklrtu')
    def bay(s,q,x,w,W,k,i,n):
        b,F,R=s.b,s.F,s.R;a,c=x-w/2,x+w/2
        typ=('door','glz','wash')[(i+k+(0 if q<0 else 1))%3] if n>1 else ('door' if q<0 else 'glz')
        if w<5.4 and typ=='door':typ='glz'
        def reveal(a,c,y0,y1,dp,m='gun'):
            for t,xx in((1,a),(-1,c)):sheet(b,m,[W,W+dp],[y0,y1],lambda u,v:(xx,v,u),(t,0,0))
            quad4(b,'dark',[(a,y1,W),(c,y1,W),(c,y1,W+dp),(a,y1,W+dp)],(0,-1,0))
        if typ=='glz':
            # stone sill, glazing set back behind fins, a floor edge across it, a louvre on top
            bx(b,'conc',w,1.9-F,1.1,x,F,W+.1,'ft');reveal(a,c,1.9,17.3,1.25);s.room(a,c,1.9,17.3,W+1.25,max(1,round(w/3)),4)
            for e in range(1,max(2,round(w/2.4))):bx(b,'steel',.26,13.4,.75,a+w*e/max(2,round(w/2.4)),1.9,W+.7,'flr')
            bx(b,'gun',w,1.5,1.,x,8.6,W+.75,'fut');bx(b,'steel',w,.16,.12,x,8.5,W+.2,'fut')
            for e in range(3):bx(b,'gun',w,.4,.5,x,15.4+e*.64,W+.5,'fut')
            s.lamp((x,2.1,W-.4),(0,1,.35),6.,1.,1.);bx(b,'glowW',w*.3,.08,.2,x,1.9,W-.2,'ft')
        elif typ=='door':
            # door for cars and robots: leaves of steel sections in a frame, a lamp under a small roof, panels above
            dw=min(w-1.2,8.);dh=11.2;dp=.95
            sheet(b,lambda u,v:None if abs(u-x)<dw/2 and v<dh else 'conc',[a,x-dw/2,x+dw/2,c],[F,6.,dh,17.3],lambda u,v:(u,v,W),(0,0,-1))
            reveal(x-dw/2,x+dw/2,F,dh,dp);ns=5;hs=(dh-F)/ns
            for e in range(ns):
                bx(b,'gun',dw,.14,.3,x,F+hs*e,W+dp-.02,'f')
                if e==3:
                    bx(b,'steel',dw,hs-.14,.3,x,F+hs*e+.14,W+dp-.15,'fut')
                    for g in range(3):bx(b,'glowA',dw*.24,hs*.42,.05,x+(g-1)*dw*.31,F+hs*(e+.32),W+dp-.33,'f')
                else:bx(b,'steel',dw,hs-.14,.3,x,F+hs*e+.14,W+dp-.15,'fut')
            for t in(-1,1):bx(b,'gun',.55,dh-F+.5,.5,x+t*(dw/2+.27),F,W-.2,'flrt')
            bx(b,'dark',dw+2.2,.35,1.5,x,dh+.5,W-.7,'flrtu');bx(b,'glowW',dw*.5,.1,.3,x,dh+.4,W-1.05,'fu')
            s.lamp((x,dh+.3,W-1.05),(0,-1,.25),17.,1.,2.)
            for e in range(3):bx(b,'gun',w-1.2,.5,.35,x,13.2+e*1.15,W-.12,'fut')
        else:
            # blind wall of large stone panels, two of them set forward, washed from below
            sheet(b,'conc',[a,c],[F,17.3],lambda u,v:(u,v,W),(0,0,-1))
            for y,h in((2.4,6.2),(9.,7.4)):
                X=cuts(x-w/2+.55,x+w/2-.55,3.);sheet(b,'conc',X,cuts(y,y+h,4.),lambda u,v:(u,v,W-.35),(0,0,-1));bx(b,'dark',w-1.1,h,.35,x,y,W-.175,'lrut')
            for t in(-1,1):s.lamp((x+t*w*.25,F+.3,W-1.),(0,1,.3),15.,.7,1.4)
            bx(b,'dark',w*.8,.3,.5,x,F,W-1.,'flrt');bx(b,'glowW',w*.7,.05,.26,x,F+.3,W-1.,'t')
    def portal(s,k,H,E,W):
        b,F,LO=s.b,s.F,s.LO;z0=-E+.55;P0=G+3
        for q in(-1,1):
            x=q*(G+1.5)
            if LO:bx(b,'conc',3,TOP-2-F,3.6,x,F,z0+1.8,'flr');continue
            Y=[F,3.2,6.4,10.,14.4,17.2,21.6,26.4];sheet(b,'conc',[x-1.5,x+1.5],Y,lambda u,v:(u,v,z0),(0,0,-1));sheet(b,'conc',[z0,W,-E+4.2],Y,lambda u,v:(q*P0,v,u),(q,0,0))
            sheet(b,'gun',[z0,-E+2.6],[17.2,21.6,26.4],lambda u,v:(q*G,v,u),(-q,0,0))
            # plates on the pylon and the line of light beside the gate
            for y,h in((2.,5.6),(7.8,5.8),(18.,7.6)):bx(b,'gun',1.5,h,.22,q*(G+1.95),y,z0-.11,'flrtu')
            bx(b,'glowA',.18,12.2,.1,q*(G+.55),1.6,z0-.05,'flr');s.lamp((q*(G+.55),5,z0-.5),(0,0,1),7.,.3,3.);s.lamp((q*(G+.55),11,z0-.5),(0,0,1),7.,.3,3.)
        if LO:
            [quad4(b,m,[(-G,y0,-E+2.8),(G,y0,-E+2.8),(G,y1,-E+2.8),(-G,y1,-E+2.8)],(0,0,-1)) for m,y0,y1 in(('glowG',F,3.4),('glowP',3.4,12.2),('glowW',12.2,12.9),('glowM',12.9,GH))];bx(b,'gun',2*G+7.2,2.6,3.7,0,GH,-E-.45,'flru');s.room(-G,G,17,26.4,-E+2.6,5,2);return
        # ways through the wall: floor, head and sides, with the leaves of the gate pushed back into the sides
        Z=[W,-E+4.];ZS=[z0,W,-E+4.]
        sheet(b,lambda u,v:'inF',cuts(-G,G,3.6),Z,lambda u,v:(u,F,v),(0,1,0));sheet(b,'inC',cuts(-G,G,3.6),[-E+1.4,-E+4.],lambda u,v:(u,GH,v),(0,-1,0))
        for q in(-1,1):
            sheet(b,'inS',ZS,[F,4.,7.4,10.8,GH],lambda u,v:(q*G,v,u),(-q,0,0));bx(b,'inC',.4,GH-F,.9,q*(G-.2),F,-E+2.7,'fk'+('r' if q<0 else 'l'));bx(b,s.gl,.06,6.4,.16,q*(G-.43),4.2,-E+2.7,'fk'+('r' if q<0 else 'l'))
        bx(b,'glowW',9,.1,.9,0,GH-.14,-E+2.9,'u');s.lamp((-3,GH-.3,-E+2.9),(0,-1,0),24.);s.lamp((3,GH-.3,-E+2.9),(0,-1,0),24.)
        # head of the gate and the roof in front of it, its underside with lamps
        sheet(b,'gun',cuts(-G,G,3.6),[GH,16.2],lambda u,v:(u,v,-E+1.4),(0,0,-1));K=G+3.6;bx(b,'gun',2*K,1.,3.7,0,16.2,-E-.45,'flr');bx(b,'dark',2*K,.1,3.7,0,17.1,-E-.45,'t');bx(b,'steel',2*K+.3,.3,.4,0,17.,-E-2.3,'flrtu')
        sheet(b,lambda u,v:'inS',cuts(-K,K,3.6),[-E-2.3,-E-.6,z0,-E+1.4],lambda u,v:(u,16.2,v) if v<z0+1e-6 or abs(u)<=G+.01 else (u,16.2,z0),(0,-1,0));bx(b,'glowA',2*K-1.,.16,.08,0,16.4,-E-2.34,'fut')
        for i in range(4):
            x=(i-1.5)*4.6;bx(b,'glowW',2.2,.1,.9,x,16.06,-E-1.1,'u');s.lamp((x,15.9,-E-1.1),(0,-1,0),26.)
        # tall window over it
        s.room(-G,G,17.2,26.4,-E+2.6,5,3)
        for x in(-4.3,-1.45,1.45,4.3):bx(b,'steel',.34,9.2,1.1,x,17.2,-E+2.05,'flr')
        bx(b,'gun',2*G,.9,1.5,0,21.4,-E+1.85,'fut')
    # ---- the hall ----
    def hall(s):
        b,F,R=s.b,s.F,s.R;hx,hz=s.w/2,s.d/2;cw,cd=s.cw,s.cd;ax,az=hx-cw,hz-cd;acc=s.acc;incore=lambda x,z:abs(x)>ax and abs(z)>az
        CX=11.4;cz=11.4 if hz>18 else 9.
        # floor: lanes from gate to gate with painted edges, fields beside them
        LW=G+.5;ex=(-LW,-G,G,LW,-ax,ax,-hx,hx);ez=(-LW,-G,G,LW,-az,az)
        def fl(x,z):
            if incore(x,z):return None
            if G<abs(x)<LW and abs(z)>LW or G<abs(z)<LW and abs(x)>LW:return acc
            return 'inC' if abs(x)<G or abs(z)<G else 'inF'
        sheet(b,fl,cuts(-hx,hx,5.6,ex),cuts(-hz,0,5.6,ez),lambda x,z:(x,F,z),(0,1,0))
        # ceiling with beams and lamps
        sheet(b,lambda x,z:None if incore(x,z) else 'inC',cuts(-hx,hx,7.5,(-ax,ax)),cuts(-hz,0,7.5,(-az,az)),lambda x,z:(x,HC,z),(0,-1,0))
        for q in(-1,):
            bxg(b,'inS',q*CX-.6,q*CX+.6,HC-1.3,HC,-hz,hz,'lru',9.);bxg(b,'inS',-hx,hx,HC-1.,HC,q*cz-.5,q*cz+.5,'fku',9.)
        XL=[0,6.6*1.,-6.6]+[q*(CX+(i+.5)*8.4) for q in(-1,1) for i in range(int((hx-CX)/8.4+.3))];ZL=sorted({0.}|{q*(cz+(i+.5)*7.6) for q in(-1,1) for i in range(int((hz-cz)/7.6+.35))}|{q*cz*.5 for q in(-1,1)})
        for x in XL:
            for z in ZL:
                if abs(x)>ax-1 and abs(z)>az-1 or abs(x)>hx-2.8 or abs(z)>hz-1.5 or (x==0 and z==0):continue
                if z>0 or z==0 and x>0:continue
                if x==0 and abs(z)<cz or abs(x)==6.6 and abs(z)>cz:continue
                bx(b,'glowW',4.6,.1,1.1,x,HC-.14,z,'u');s.lamp((x,HC-.5,z),(0,-1,0),27.)
        # walls
        for k in(0,2):
            ry,L,D=SIDES(s.w,s.d)[k]
            A=L/2-(cw if k<2 else cd)
            with b.at(ry=ry):
                with b.at((0,0,-D/2),PI):   # seen from inside: the wall is z = 0, the hall towards -z
                    def mt(u,v):
                        if abs(u)<G and v<GH:return None
                        return 'inC' if v<F+.7 or v>HC-1.4 else 'inS' if v<4. else acc if v<4.6 else 'inW'
                    sheet(b,mt,cuts(-A,A,5.6,(-G,G)),[F,F+.7,4.,4.6,9.5,GH,HC-1.4,HC],lambda u,v:(u,v,0),(0,0,-1))
                    for q in(-1,1):bx(b,'inS',.8,GH-F+.8,.5,q*(G+.4),F,-.25,'flrt')
                    bx(b,'inS',2*G,.8,.5,0,GH,-.25,'fut')
                    fr=A-G-.8
                    for q in(-1,1):s.fit(k,q,q*(G+.8+fr/2),fr)
        # solid corners with the lifts
        for qx in(-1,1):
            for qz in(-1,):
                s.box(qx*(ax-.45),qx*hx,qz*(az-.45),qz*hz,F,HC)
                with b.at((qx*ax,0,qz*(az+cd/2)),PI/2*qx*1.):s.lift(cd)        # faces the middle along x
                with b.at((qx*(ax+cw/2),0,qz*az),0 if qz>0 else PI):s.lift(cw)
        # columns
        cols=[(qx*CX,-cz) for qx in(-1,1)]
        if ax>30 or cd>=12 and hz>=36:cols+=[(qx*CX,qz*min(az-2,24.)) for qx in(-1,1) for qz in(-1,) if az>22]
        for x,z in cols:
            Y=[F+1.4,3.6,4.4,9.,HC-1.];r=1.1
            for f,o in(('f',(0,0,-1)),('k',(0,0,1))):sheet(b,lambda u,v:acc if 3.6<v<4.4 else 'inW',[x-r,x+r],Y,lambda u,v:(u,v,z-r if f=='f' else z+r),o)
            for f,o in(('l',(-1,0,0)),('r',(1,0,0))):sheet(b,lambda u,v:acc if 3.6<v<4.4 else 'inW',[z-r,z+r],Y,lambda u,v:(x-r if f=='l' else x+r,v,u),o)
            bx(b,'inS',2.9,1.4,2.9,x,F,z,'fklrt');s.box(x-1.45,x+1.45,z-1.45,z+1.45,F,HC)
        s.turntable()
    def turntable(s):
        b,F=s.b,s.F;n=24
        for r0,r1,y,m in((5.2,6.4,F+.16,'inS'),(0,5.2,F+.1,'inF')):
            for i in range(n//2):
                a,c=TAU*i/n,TAU*(i+1)/n;p=lambda r,t,y:(r*math.cos(t),y,r*math.sin(t));mm=s.acc if m=='inS' and i%6==0 else m
                quad4(b,mm,[p(r0,a,y),p(r1,a,y),p(r1,c,y),p(r0,c,y)] if r0 else [p(0,0,y),p(r1,a,y),p(r1,c,y)],(0,1,0))
                if m=='inS':quad4(b,'inC',[p(r1,a,F),p(r1,c,F),p(r1,c,y),p(r1,a,y)],(math.cos((a+c)/2),0,math.sin((a+c)/2)));quad4(b,'inC',[p(r0,a,F+.1),p(r0,c,F+.1),p(r0,c,y),p(r0,a,y)],(-math.cos((a+c)/2),0,-math.sin((a+c)/2)))
        for i in(0,1):
            with b.at(ry=PI/2*i):bx(b,'inS',4.5,.1,.5,-2.25,F+.1,0,'fklt') if i==0 else bx(b,'inS',4.,.1,.5,-2.5,F+.1,0,'fklrt')
        with b.at():s.box(-6.4,6.4,-2.6,2.6,F,F+.13);s.box(-4.6,4.6,-4.6,4.6,F,F+.13);s.box(-2.6,2.6,-6.4,6.4,F,F+.13)
    def lift(s,w):
        # end wall of a corner block with a lift: doors 7 x 10.6 m in a deep frame, a line of light over them
        b,F=s.b,s.F;dw=7. if w>=9.6 else 0;y1=F+10.6;acc=s.acc
        def mt(u,v):
            if abs(u)<dw/2 and v<y1:return None
            return 'inC' if v<F+.7 or v>HC-1.4 else 'inS' if v<4. else acc if v<4.6 else 'inW'
        sheet(b,mt,cuts(-w/2,w/2,6.,(-dw/2,dw/2) if dw else ()),[F,F+.7,4.,4.6,y1,HC-1.4,HC],lambda u,v:(u,v,0),(0,0,-1))
        if not dw:return
        for q in(-1,1):
            sheet(b,'inC',[0,.55],[F,4.6,y1],lambda u,v:(q*dw/2,v,u),(-q,0,0))
            sheet(b,'inS',[q*.08,q*dw/2] if q>0 else [-dw/2,-.08],[F,3.6,7.,y1],lambda u,v:(u,v,.55),(0,0,-1));bx(b,'inC',dw/2-1.,3.,.12,q*dw/4,F+5.6,.51,'flrtu');bx(b,'inC',dw/2-1.,3.6,.12,q*dw/4,F+1.1,.51,'flrtu')
            bx(b,'inS',.7,10.6+.9,.45,q*(dw/2+.35),F,-.22,'flrt')
        quad4(b,'inC',[(-.08,F,.7),(.08,F,.7),(.08,y1,.7),(-.08,y1,.7)],(0,0,-1));quad4(b,'inC',[(-dw/2,y1,0),(dw/2,y1,0),(dw/2,y1,.55),(-dw/2,y1,.55)],(0,-1,0))
        bx(b,'inS',dw,.9,.45,0,y1,-.22,'fut');bx(b,s.gl,dw*.7,.26,.1,0,y1+1.5,-.05,'fut');s.lamp((0,y1+1.4,-.6),(0,-1,-.5),3.5,.6,1.)
    # ---- what stands along the walls: frame with the wall at z = 0, the hall towards -z ----
    def fit(s,k,q,x,w):
        b=s.b;v=s.var
        if w<6.6:
            if w>3:s.bench(x,w-.6)
            return
        front=k==0;kind={'charge':['rack','charge','desk','charge'],'service':['service','desk','rack','service'],'expo':['expo','desk','expo','charge']}[v][k+(0 if q<0 else 1)]
        if kind=='charge':
            n=max(1,int((w+.1)/8.1))
            for i in range(n):s.alcove(x+(i-(n-1)/2)*8.1)
        elif kind=='rack':
            n=max(1,int(w/8.4))
            for i in range(n):s.rack(x+(i-(n-1)/2)*8.4,min(7.8,w-.6))
        elif kind=='service':s.service(x,w)
        elif kind=='expo':
            n=max(1,int(w/8.4))
            for i in range(n):s.expo(x+(i-(n-1)/2)*8.4,i+k)
        else:s.desk(x,min(w-1,13.))
    def bench(s,x,w):
        b,F=s.b,s.F;bx(b,'inS',w,.5,1.8,x,F+2.1,-1.,'fklrtu');bx(b,'inC',w-.8,2.1,1.3,x,F,-.8,'flr');s.box(x-w/2,x+w/2,-1.9,0,F,F+2.6)
    def alcove(s,x):
        b,F=s.b,s.F;H=F+11.2;D=3.4
        for q in(-1,1):
            x0,x1=sorted((x+q*3.45,x+q*4.05));bxg(b,'inW',x0,x1,F,H,-D,0,'flr',5.8);bx(b,'inS',.7,H-F+.1,.25,x+q*3.75,F,-D-.1,'flr');s.box(x0,x1,-D-.2,0,F,H)
        bxg(b,'inS',x-4.05,x+4.05,H,H+1.,-D-.1,0,'ftu',4.);bx(b,s.gl,6.2,.2,.08,x,H+.4,-D-.13,'fut');bx(b,'glowW',5.,.1,.5,x,H-.12,-1.9,'u');s.lamp((x,H-.3,-1.9),(0,-1,.12),11.,1.,1.5)
        # panel, spine with two bars of light, clamps, plate to stand on
        sheet(b,s.acc,cuts(x-3.4,x+3.4,3.4),[F,4.,7.5,H],lambda u,v:(u,v,-.2),(0,0,-1));bxg(b,'inS',x-.9,x+.9,F,H,-1.05,-.2,'flr',5.8)
        for q in(-1,1):
            bx(b,s.gl,.2,6.2,.08,x+q*.55,F+3.,-1.08,'flr');bx(b,'inC',1.1,.7,1.3,x+q*1.5,F+4.6,-.85,'flrtu');bx(b,'inS',.35,1.2,.5,x+q*2.05,F+4.35,-1.6,'flrktu');bx(b,'inC',1.3,1.3,.5,x+q*2.4,F+8.,-.45,'flrtu')
        bx(b,s.acc,5.8,.1,2.3,x,F,-2.3,'flrt');bx(b,'inC',5.,.18,1.7,x,F,-2.3,'flrt');s.box(x-3.4,x+3.4,-1.5,0,F,H);s.box(x-4.05,x+4.05,-D,0,H,H+1)
    def wheel(s,x,y,z,r,t=.8,m='inC'):
        # wheel seen from the front: tyre, rim set back, hub
        b=s.b;n=9
        for i in range(n):
            a,c=TAU*i/n,TAU*(i+1)/n;p=lambda q,e,zz:(x+q*math.cos(e),y+q*math.sin(e),zz)
            quad4(b,m,[p(r,a,z),p(r,c,z),p(r,c,z+t),p(r,a,z+t)],(math.cos((a+c)/2),math.sin((a+c)/2),0));quad4(b,m,[p(r*.62,a,z),p(r,a,z),p(r,c,z),p(r*.62,c,z)],(0,0,-1));quad4(b,'inS',[p(r*.2,a,z-.03),p(r*.62,a,z+.16),p(r*.62,c,z+.16),p(r*.2,c,z-.03)],(0,0,-1))
    def limb(s,x,y,z,h):
        # spare arm hanging in a clamp frame: shoulder block, upper arm, elbow, forearm
        b=s.b;bx(b,'inS',1.3,h*.22,1.,x,y+h*.78,z,'flrtu');bx(b,'inC',.7,h*.24,.7,x,y+h*.54,z,'flr');bx(b,'inS',1.,h*.12,.9,x,y+h*.43,z,'flrtu');bx(b,s.acc,1.2,h*.33,1.,x,y+h*.1,z,'flrtu');bx(b,'inC',.8,h*.1,.7,x,y,z,'flru')
    def rack(s,x,w):
        b,F,R=s.b,s.F,s.R;D=2.6;H=F+9.6
        for q in(-1,1):
            for z in(-D+.2,-.25):bx(b,'inS',.4,H-F,.4,x+q*(w/2-.2),F,z,'fklr')
        sheet(b,'inC',cuts(x-w/2+.4,x+w/2-.4,4),[F+.6,5.,H],lambda u,v:(u,v,-.12),(0,0,-1))
        Y=(F+.5,F+3.8,F+6.9)
        for y in Y:bx(b,'inS',w,.3,D-.1,x,y,-D/2,'ftu')
        bx(b,'inS',w,.35,D,x,H-.35,-D/2,'ftu');bx(b,'glowW',w-1.2,.08,.2,x,H-.5,-D+.5,'fu');s.lamp((x,H-.7,-D-.4),(0,-1,.7),6.,.7,1.)
        n=int((w-.9)/2.2)
        for i in range(n):s.wheel(x+(i-(n-1)/2)*2.2,Y[0]+1.32,-D+.5,1.02)
        n=int((w-.9)/1.7)
        for i in range(n):s.limb(x+(i-(n-1)/2)*1.7,Y[1]+.36,-1.6,2.3)
        for i in range(n):
            if i%3!=1:bx(b,('inA','inS','inB')[(i+int(abs(x)))%3],1.3,1.4+.3*(i%2),1.5,x+(i-(n-1)/2)*1.7,Y[2]+.3,-1.45,'flrt')
        s.box(x-w/2,x+w/2,-D,0,F,H)
    def service(s,x,w):
        # stand for repairs: two posts with lifting arms, a bench of tools and a panel of light on the wall
        b,F=s.b,s.F
        for q in(-1,1):
            X=x+q*4.6;bxg(b,'inA',X-.6,X+.6,F,F+9.,-5.,-3.8,'fklrt',4.5);bx(b,'inS',.5,.5,3.4,X-q*.9,F+1.6,-6.2,'fklrtu');bx(b,'inS',2.2,.35,.5,X-q*1.6,F+1.65,-7.6,'fklrtu');bx(b,'inC',1.6,1.,1.6,X,F,-4.4,'fklrt');s.box(X-.7,X+.7,-5.1,-3.7,F,F+9);s.box(X-q*2.7,X-q*.5,-7.9,-4.4,F+1.5,F+2.2)
        bx(b,'inS',min(w-1,12),.5,2.,x,F+2.6,-1.1,'fklrtu');bx(b,'inC',min(w-1,12)-1,2.6,1.5,x,F,-.8,'flr');bx(b,'glowW',7.,.9,.12,x,F+8.6,-.1,'fut');s.lamp((x,F+8.8,-.7),(0,-.6,-1),14.,.6,3.);bx(b,'inC',8.,3.,.2,x,F+4.4,-.1,'flrt')
        for i in range(5):bx(b,('inS','inA','inS','inB','inS')[i],.7,1.7+.5*(i%2),.35,x-3+i*1.5,F+4.8,-.35,'flrtu')
        s.box(x-min(w-1,12)/2,x+min(w-1,12)/2,-2.1,0,F,F+3.1)
    def expo(s,x,i):
        # exhibit on a plinth before a panel of light
        b,F=s.b,s.F;z=-3.4;bx(b,'inS',6.,1.,4.6,x,F,z,'fklr');bx(b,'inC',6.,.1,4.6,x,F+.95,z,'t');bx(b,'glowA',5.4,.14,.08,x,F+.3,z-2.34,'fut');y=F+1.05
        bxg(b,'inS',x-3.6,x+3.6,F,F+10.4,-.5,0,'flrt',4.);bx(b,'glowW',6.2,.5,.1,x,F+9.2,-.56,'fut');s.lamp((x,F+9.2,-1.2),(0,-.7,-1),16.,.6,2.)
        if i%3==0:
            for q in(-1,1):s.wheel(x+q*1.5,y+1.35,z-1.1,1.35,1.1)
            bx(b,'inS',4.4,.4,1.,x,y+1.2,z+.6,'fklrt')
        elif i%3==1:
            bx(b,'inS',3.4,1.9,2.4,x,y+.5,z,'fklrtu');bx(b,'inC',2.8,.5,1.8,x,y,z,'fklr');bx(b,'inA',3.8,.6,1.4,x,y+2.4,z,'fklrtu')
            for e in range(4):bx(b,'inC',.5,1.1,2.8,x-1.2+e*.8,y+3.,z,'fklrt')
        else:
            s.limb(x-1.3,y+.1,z,5.2);s.limb(x+1.3,y+.1,z,5.2);bx(b,'inC',4.2,.5,.9,x,y+5.3,z,'fklrtu')
        s.box(x-3,x+3,z-2.3,0,F,F+7.)
    def desk(s,x,w):
        # drive-in counter in front of a wall of light
        b,F=s.b,s.F;P=w-1.;H=F+9.4
        bxg(b,'inC',x-w/2,x+w/2,F,H,-1.1,0,'flrt',4.)
        n=4
        for i in range(n):
            for j,(y,h) in enumerate(((F+4.4,1.9),(F+6.7,1.9))):bx(b,'glowW' if (i+j)%4 else s.gl,P/n-.3,h,.08,x+(i-(n-1)/2)*P/n,y,-1.14,'fut')
        for e in(-1,1):s.lamp((x+e*P*.25,F+6.6,-1.7),(0,-.1,-1),17.,.6,5.)
        z=-6.6;cw=w-2.4;bxg(b,'inS',x-cw/2,x+cw/2,F,F+3.1,z-1.1,z+1.1,'fklr',3.2);bx(b,s.acc,cw+.5,.4,2.8,x,F+3.1,z-.1,'fklrtu');bx(b,'glowA',cw-.8,.16,.08,x,F+.45,z-1.14,'fut');bx(b,'inC',cw-1.2,1.3,.12,x,F+1.2,z-1.14,'flrtu')
        for q in(-1,1):bx(b,'inC',1.5,1.2,.25,x+q*cw*.27,F+3.6,z+.3,'fklrt');bx(b,s.gl,1.2,.85,.06,x+q*cw*.27,F+3.78,z+.14,'f')
        s.box(x-w/2,x+w/2,-1.15,0,F,H);s.box(x-cw/2-.25,x+cw/2+.25,z-1.5,z+1.3,F,F+4.7)
# ---------------- light and occlusion of all corners, own export ----------------
def bake(bs,lamps,sym=()):
    # bs: builders whose meshes stand together -> per builder (shade, lamp light) for each vertex
    V=[];T=[];o=0
    for b in bs:
        b.bm.verts.ensure_lookup_table();V+=[v.co[:] for v in b.bm.verts];T+=[tuple(v.index+o for v in f.verts) for f in b.bm.faces if not MATS[f.material_index].startswith('glow')];o+=len(b.bm.verts)
        if b in sym:n=len(b.bm.verts);V+=[(-x,y,-z) for x,y,z in V[-n:]];T+=[tuple(v.index+o for v in f.verts) for f in b.bm.faces if not MATS[f.material_index].startswith('glow')];o+=n
    g=len(V);V+=[(-400,0,-400),(400,0,-400),(400,0,400),(-400,0,400)];T.append((g,g+2,g+1));T.append((g,g+3,g+2));tree=BVHTree.FromPolygons(V,T)
    rnd=random.Random(5);N=28;DIR=[]
    for i in range(N):
        r=math.sqrt((i+.5)/N);a=i*2.399963;DIR.append((r*math.cos(a),r*math.sin(a),math.sqrt(max(0,1-r*r))))
    LP=np.array([l[0] for l in lamps]) if lamps else np.zeros((0,3));LN=np.array([l[1] for l in lamps]) if lamps else np.zeros((0,3));LI=np.array([l[2] for l in lamps]);LK=np.array([l[3] for l in lamps]);LR=np.array([l[4] for l in lamps]);res=[]
    for b in bs:
        n=len(b.bm.verts);A=np.ones(n);E=np.zeros(n);bad=[]
        for v in b.bm.verts:
            fs=v.link_faces
            if not fs:continue
            mt=MATS[fs[0].material_index]
            if mt.startswith('glow'):continue
            nn=Vector((0,0,0));c=Vector((0,0,0));ar=0
            for f in fs:q=f.calc_area()+1e-6;nn+=f.normal*q;c+=f.calc_center_median()*q;ar+=q
            if nn.length<1e-9:continue
            nn.normalize();c/=ar;d=c-v.co;p=v.co+d*min(.12,.35/max(d.length,1e-3))+nn*.05
            t=nn.orthogonal().normalized();u=nn.cross(t);occ=0;back=0
            for x,y,z in DIR:
                w=t*x+u*y+nn*z;h=tree.ray_cast(p,w,9.)
                if h[0] is not None:
                    if h[1].dot(w)>0:back+=1
                    occ+=1-h[3]/9.
            if back>N*.6:bad.append(v.index);A[v.index]=-1;continue
            A[v.index]=1-occ/N
            if len(LP) and v.co.y<TOP+4:
                D=LP-np.array(p);r2=(D**2).sum(1);r=np.sqrt(r2);cs=D@np.array(nn)/r;cl=-(D*LN).sum(1)/r;e=np.where((cs>0)&(cl>0),LI*np.maximum(cs,0)*np.maximum(cl,1e-6)**LK/(r2+LR),0)
                for i in np.nonzero(e>.012)[0]:
                    w=Vector(LP[i])-p;L=w.length;h=tree.ray_cast(p,w/L,max(.01,L-.35))
                    if h[0] is None:E[v.index]+=e[i]
        # corners inside another part take the mean of their face
        for i in bad:
            v=b.bm.verts[i];q=[w.index for f in v.link_faces for w in f.verts if A[w.index]>=0];A[i]=np.mean(A[q]) if q else .7;E[i]=np.mean(E[q]) if q else 0
        res.append((A,E))
    return res
def export(name,bs,lamps,meta,sym=()):
    for x in bs:kit._prep(x)
    ls=bake(bs,lamps,sym);hdr=dict(name=name,meta=meta,parts=[]);blob=bytearray();P=[(x,*kit._arrays(x,None)) for x in bs];SC=float(math.ceil(max(np.abs(co).max() for _,co,_ in P)+1));hdr['s']=SC
    for (x,co,arr),(A,E) in zip(P,ls):
        ph=dict(n=x.name,p=[0,0,0],mats=[],**(dict(sym=1) if x in sym else {}))
        for m,a in arr.items():
            vi=a['v'];gr=max(1,round(.02*32767/SC));q=(np.round(co[vi]/SC*32767/gr)*gr).astype(np.int16)
            if m in GLOW:s=np.full(len(vi),255.);e=np.zeros(len(vi))
            elif m[:2]=='in':s=(E[vi]+.3*np.clip(A[vi],.05,1))*np.clip(A[vi]*.55+.45,0,1)/IN_G*255;e=np.zeros(len(vi))
            else:s=np.clip(A[vi],.12,1)**.9*255;e=E[vi]*np.clip(A[vi]*.4+.6,0,1)/2*255
            uvm=a['uv'] is not None;st=12 if uvm else 8;buf=np.zeros((len(vi),st),dtype=np.uint8);z=lambda t:np.clip(np.round(t/8)*8,0,255).astype(np.uint8)
            buf[:,0:6]=q.view(np.uint8).reshape(-1,6);buf[:,6]=z(s);buf[:,7]=z(e)
            if uvm:buf[:,8:12]=np.clip(a['uv'],-32767,32767).astype(np.int16).view(np.uint8).reshape(-1,4)
            ix=a['i'].astype(np.uint32)
            if x in sym:   # sym: the second half of vertices and indices is the first one turned; pack.mjs leaves it out
                c=buf.copy();c[:,0:6]=(q*np.array([-1,1,-1],dtype=np.int16)).astype(np.int16).view(np.uint8).reshape(-1,6);ix=np.concatenate([ix,ix+len(buf)]);buf=np.concatenate([buf,c])
            o0=len(blob);blob+=buf.tobytes();o1=len(blob);blob+=ix.astype(np.uint32).tobytes();ph['mats'].append(dict(m=m,nv=len(buf),ni=len(ix),st=st,vb=o0,ib=o1))
        hdr['parts'].append(ph)
    json.dump(hdr,open(os.path.join(OUT,name+'.json'),'w'));open(os.path.join(OUT,name+'.bin'),'wb').write(bytes(blob))
    print(name,[(p['n'],sum(m['ni'] for m in p['mats'])//3,sum(m['nv'] for m in p['mats'])) for p in hdr['parts']],'lamps',len(lamps),'KB',len(blob)//1024)
