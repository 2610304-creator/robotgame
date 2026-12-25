# Three street buildings of map 2 with halls robots walk into (V360). Each stands for an older exhibit of the same footprint and height:
#   b271 parts and wheel shop, workshop over it (for b37)   b272 hab and charging block of glass and steel (for b17)   b273 block with an arcade (for b38)
#   python3 b270_street.py [names]   then   PAT='^b2[0-7]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# Origin and planning box are those of the old model: the far model's bounding box is set to the old one's exact numbers (EXT), because the
# plan of the city is worked out from it. meta.col = colliders [x, z, half x, half z, y0, y1]; meta.box = the planning box.
# Halls: materials in* are unlit; lamp() adds a strip light, zone() a room, and the bake writes the light of the room's lamps into the shade.
import sys
import kit
_ao=kit._bake
from b260_row import *
import b260_row
LO=False;COL=[];LAMPS=[];ZONES=[];OX=[0.,0.]
EXT={'b271':((-17096,18520),(0,31385),(-13534,13534)),'b272':((-21845,21845),(0,31534),(-17873,11915)),'b273':((-16115,16115),(0,32230),(-13429,13429))}
INM={MI[m] for m in('inW','inF','inC','inA','inB','inS')}
def _bake(bs):
    # shade: ambient occlusion outside; inside a room the light of its lamps (distance, both angles, a little all round), times the occlusion
    r=_ao(bs)
    for (b,_),a in zip(bs,r):
        bm=b.bm;bm.verts.ensure_lookup_table()
        for i,v in enumerate(bm.verts):
            f=v.link_faces
            if f and f[0].material_index in INM:
                p=v.co;n=Vector((0,0,0))
                for q in f:n+=q.normal
                n.normalize();q=p+n*.3;L=.0
                for z,am,g in ZONES:
                    if z[0]<=q.x<=z[1] and z[2]<=q.y<=z[3] and z[4]<=q.z<=z[5]:
                        L=am*(1+.5*n.y)
                        for (lx,ly,lz,I,k) in LAMPS:
                            if k!=g:continue
                            d=Vector((lx,ly,lz))-p;e=d.length;d/=max(e,.01);c=max(0,n.dot(d))*max(.1,d.y)**1.5
                            L+=I*c/(e*e+3)
                        break
                a[i]=min(1,1-math.exp(-1.7*L*max(.25,min(1,a[i]*1.15))))**1.25
            else:a[i]=.62 if a[i]<.1 else max(a[i],.34)
    return r
kit._bake=_bake
def trim(nm):
    # small pack: positions on a grid of 16 steps, the shade in 8 steps (16 in the halls), the two triangles of a sheet side by side; the far
    # model's outermost points take the old exhibit's exact numbers
    p=os.path.join(OUT,nm+'.bin');B=bytearray(open(p,'rb').read());E=EXT.get(nm[:-2]) if nm.endswith('_l') else None;M=json.load(open(os.path.join(OUT,nm+'.json')))['parts'][0]['mats'];ext=[[1e9,-1e9] for _ in range(3)]
    for m in M:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']);q=a[:,:6].copy().view(np.int16).astype(np.int32)
        for k in range(3):ext[k][0]=min(ext[k][0],q[:,k].min());ext[k][1]=max(ext[k][1],q[:,k].max())
    for m in M:
        a=np.frombuffer(B,np.uint8,m['nv']*m['st'],m['vb']).reshape(-1,m['st']);q=a[:,:6].copy().view(np.int16).astype(np.int32);t=np.clip(np.round(q/16)*16,-32752,32752).astype(np.int32)
        if E:
            for k in range(3):
                for s in(0,1):assert abs(ext[k][s]-E[k][s])<3,(nm,k,s,ext[k][s],E[k][s]);t[:,k][abs(q[:,k]-E[k][s])<3]=E[k][s]
        a[:,:6]=t.astype(np.int16).view(np.uint8).reshape(-1,6)
        if not (a[:,6]==255).all():w=16 if m['m'][:2]=='in' else 32;a[:,6]=a[:,6]//w*w+w-1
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
# ---------------------------------------------------------------- parts
def col(x0,x1,z0,z1,y0,y1):COL.append([round(v,2) for v in((x0+x1)/2+OX[0],(z0+z1)/2+OX[1],(x1-x0)/2,(z1-z0)/2,y0,y1)])
def cuts(lo,hi,st,must=()):
    # division of lo..hi into steps of at most st, with the points in must
    P=sorted({round(v,3) for v in(lo,hi,*must) if lo<=v<=hi});o=[]
    for a,c in zip(P,P[1:]):
        n=max(1,math.ceil((c-a)/st-.01));o+=[a+(c-a)*i/n for i in range(n)]
    return o+[hi]
def sheet(b,P,us,vs,out,m):
    # sheet of quads with common corners: P(u,v) -> point, m(u,v) of the middle of a cell -> its material, None = a hole
    V={};L3=b.M.to_3x3();o=L3@Vector(out)
    def v(i,j):
        if (i,j) not in V:V[(i,j)]=b.bm.verts.new(b.M@Vector(P(us[i],vs[j])))
        return V[(i,j)]
    for i in range(len(us)-1):
        for j in range(len(vs)-1):
            k=m((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2) if callable(m) else m
            if k:
                f=b._f((v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1)),k);f.normal_update()
                if f.normal.dot(o)<0:f.normal_flip()
def inh(H,u,v):return any(a<u<c and p<v<q for a,c,p,q in H)
def lamp(b,x,y,z,w=5.,d=.5,m='glowW',I=34.,g=0,n=3,h=.2):
    # strip light: its body under a ceiling at y, and what it adds to the room g
    if not LO:bx(b,m,w,h,d,x,y-h,z,'fku' if w>d else 'lru')
    for i in range(n):p=b.M@Vector((x+(w if w>d else 0)*((i+.5)/n-.5),y-h-.05,z+(d if d>=w else 0)*((i+.5)/n-.5)));LAMPS.append((p.x,p.y,p.z,I/n,g))
def zone(x0,x1,y0,y1,z0,z1,am=.16,g=0):ZONES.append(((x0+OX[0]-.4,x1+OX[0]+.4,y0-.4,y1+.4,z0+OX[1]-.4,z1+OX[1]+.4),am,g))
def hall(b,x0,x1,z0,z1,y0,y1,ops,t,wm,fm='inF',cm='inC',fx=(),fz=(),wv=(),st=4.2,rm='inS'):
    # the inside of a hall: floor, ceiling, four walls with openings ops (side, a, c, bottom, top); t = thickness of the walls by side
    us=cuts(x0,x1,st,fx);ws=cuts(z0,z1,st,fz);sheet(b,lambda u,v:(u,y0,v),us,ws,(0,1,0),fm);sheet(b,lambda u,v:(u,y1,v),cuts(x0,x1,6.6),cuts(z0,z1,6.6),(0,-1,0),cm)
    for s,(lo,hi,P,o) in dict(f=(x0,x1,lambda u,v,d=0:(u,v,z0-d),(0,0,1)),k=(x0,x1,lambda u,v,d=0:(u,v,z1+d),(0,0,-1)),l=(z0,z1,lambda u,v,d=0:(x0-d,v,u),(1,0,0)),r=(z0,z1,lambda u,v,d=0:(x1+d,v,u),(-1,0,0))).items():
        H=[q[1:] for q in ops if q[0]==s];us=cuts(lo,hi,st*1.3,[v for q in H for v in q[:2]]);vs=cuts(y0,y1,st,[v for q in H for v in q[2:]]+list(wv));sheet(b,P,us,vs,o,lambda u,v:None if inh(H,u,v) else wm(u,v,s))
        d=t[s]
        for a,c,p,q in H:
            e=Vector((0,0,1)) if s in'lr' else Vector((1,0,0))
            for u,k in((a,1),(c,-1)):sheet(b,lambda w,v:P(u,v,w),[0,d],cuts(p,q,st*1.3),e*k,rm)
            sheet(b,lambda u,w:P(u,q,w),cuts(a,c,st),[0,d],(0,-1,0),rm);sheet(b,lambda u,w:P(u,p,w),cuts(a,c,st),[0,d],(0,1,0),fm if p<=y0+.01 else rm)
def wallg(b,m,x0,x1,y0,y1,H,st=6.,dp=.8,rm='dark',R=None,xs=(),bar='dark',nv=1,pw=2.4):
    # outside wall in the plane z = 0 with set-back windows: H = (left, right, bottom, top, kind) kind: room = lit glass, None = only the hole
    if LO:
        sheet(b,lambda u,v:(u,v,0),[x0,x1],[y0,y1],(0,0,-1),m)
        for a,c,p,q,k in H:
            if k=='room':room(b,a,c,p,q,-.06,2*max(1,round((c-a)/pw/2)),nv,R)
        return
    h=[q[:4] for q in H];sheet(b,lambda u,v:(u,v,0),cuts(x0,x1,st,[v for q in h for v in q[:2]]+list(xs)),cuts(y0,y1,st*1.6,[v for q in h for v in q[2:]]),(0,0,-1),lambda u,v:None if inh(h,u,v) else m)
    for a,c,p,q,k in H:
        if not k:continue
        for u,s in((a,1),(c,-1)):quad4(b,rm,[(u,p,0),(u,q,0),(u,q,dp),(u,p,dp)],(s,0,0))
        quad4(b,rm,[(a,q,0),(c,q,0),(c,q,dp),(a,q,dp)],(0,-1,0));bx(b,'steel',c-a+.5,.3,.35+dp,(a+c)/2,p-.3,(dp-.35)/2,'ft')
        n=2*max(1,round((c-a)/pw/2));room(b,a,c,p,q,dp,n,nv,R)
        for i in range(1,n):bx(b,bar,.2 if i%2 else .34,q-p,.3,a+(c-a)*i/n,p,dp-.15,'flr')
        bx(b,bar,c-a,.26,.36,(a+c)/2,p+(q-p)*.66,dp-.18,'fu')
def annulus(b,m,r0,r1,x,y,z,seg=16,out=(0,1,0),ax='y',a0=0.):
    # flat ring facing out; ax = its axis
    f={'y':lambda r,a:(x+r*math.cos(a),y,z+r*math.sin(a)),'z':lambda r,a:(x+r*math.cos(a),y+r*math.sin(a),z),'x':lambda r,a:(x,y+r*math.sin(a),z+r*math.cos(a))}[ax]
    A=[a0+TAU*i/seg for i in range(seg)];V=[[b.bm.verts.new(b.M@Vector(f(r,a))) for a in A] for r in((r0,r1) if r0>0 else(r1,))];o=b.M.to_3x3()@Vector(out)
    for i in range(seg):
        if r0<=0:break
        j=(i+1)%seg;g=b._f((V[0][i],V[0][j],V[1][j],V[1][i]),m);g.normal_update()
        if g.normal.dot(o)<0:g.normal_flip()
    if r0<=0:
        g=b._f(V[0],m);g.normal_update()
        if g.normal.dot(o)<0:g.normal_flip()
def wheel(b,x,y,z,r,w,ax='x',s=1,seg=9,tm='inC',hm='inS',two=False,hub=None):
    # a wheel with its axis along ax, its face towards s: tread, tyre wall, rim set back, hub cap
    A=[TAU*(i+.5)/seg-PI/2 for i in range(seg)]
    f=(lambda rr,a,d:(x+d,y+rr*math.sin(a),z+rr*math.cos(a))) if ax=='x' else (lambda rr,a,d:(x+rr*math.cos(a),y+rr*math.sin(a),z+d))
    T=[[b.bm.verts.new(b.M@Vector(f(r,a,d))) for a in A] for d in(-w/2,w/2)];c=b.M@Vector((x,y,z))
    for i in range(seg):
        j=(i+1)%seg;g=b._f((T[0][i],T[0][j],T[1][j],T[1][i]),tm);g.normal_update()
        if g.normal.dot(g.calc_center_median()-c)<0:g.normal_flip()
    for k in((s,-s) if two else (s,)):
        o=(k,0,0) if ax=='x' else (0,0,k);e=x if ax=='x' else z
        q=(e+k*w/2,y,z) if ax=='x' else (x,y,e+k*w/2);annulus(b,tm,r*.66,r,*q,seg,o,ax,A[0])
        q=(e+k*w*.42,y,z) if ax=='x' else (x,y,e+k*w*.42);annulus(b,hm,0,r*.68,*q,seg,o,ax,A[0])
        if hub:
            q=(e+k*w*.52,y,z) if ax=='x' else (x,y,e+k*w*.52);annulus(b,hub,0,r*.24,*q,6,o,ax)
def taper(b,m,w,d,h,x,y,z,k,kz=None,f='flrt'):
    # block that narrows upwards to k of its foot
    kz=kz or k;V=[(x+i*w/2*q,y+j*h,z+l*d/2*p) for j,q,p in((0,1,1),(1,k,kz)) for l in(-1,1) for i in(-1,1)]
    for c,I,o in(('f',(0,1,5,4),(0,0,-1)),('k',(2,3,7,6),(0,0,1)),('l',(0,2,6,4),(-1,0,0)),('r',(1,3,7,5),(1,0,0)),('t',(4,5,7,6),(0,1,0))):
        if c in f:quad4(b,m,[V[i] for i in I],o)
def arm(b,x,y,z,h,c='inA',s=1):
    # a robot's arm standing on its shoulder plate, hand up: h high, front towards -z
    k=h/5.;o=x+.07*s*k
    bx(b,'inC',.8*k,.3*k,.8*k,x,y,z,'flr');taper(b,c,1.05*k,1.*k,1.15*k,x,y+.3*k,z,1.3,1.15);bx(b,'inS',.56*k,.75*k,.56*k,x,y+1.45*k,z,'flr')
    bx(b,'inC',.95*k,.5*k,.62*k,o,y+2.1*k,z-.05*k,'flrt');taper(b,c,1.02*k,1.08*k,1.45*k,o,y+2.6*k,z-.05*k,.7);bx(b,'inS',.4*k,1.*k,.14*k,o,y+2.75*k,z-.58*k,'flrt')
    bx(b,'inC',.62*k,.2*k,.55*k,o,y+4.05*k,z,'flr');bx(b,'inS',.66*k,.32*k,.32*k,o,y+4.25*k,z,'flrt')
    for i in(-1,0,1):bx(b,'inS',.16*k,(.5 if i==0 else .42)*k,.24*k,o+i*.23*k,y+4.57*k,z-.03*k,'flrt')
def railb(b,x0,x1,y,z,h=2.,m='steel',n=5):
    for i in range(n+1):bx(b,m,.18,h,.18,x0+(x1-x0)*i/n,y,z,'fklr')
    for k in(h-.05,h*.5):bx(b,m,x1-x0+.2,.2,.24,(x0+x1)/2,y+k,z,'fkut')
def climb(b,x,y0,y1,z=0,w=2.6,st=1.7,m='steel'):
    # climbing bars on a wall in the plane z = 0: two rails held off the wall, a bar for every reach
    for s in(-1,1):bx(b,m,.34,y1-y0,.3,x+s*w/2,y0,z-.75,'flrkt')
    n=int((y1-y0-.8)//st)
    for i in range(n+1):bx(b,m,w-.3,.26,.26,x,y0+.8+i*st,z-.75,'ft')
    for y in(y0+2.,(y0+y1)/2,y1-1.):
        for s in(-1,1):bx(b,m,.2,.2,.6,x+s*w/2,y,z-.3,'lrtu')
def shut(b,x,w,y0,y1,dp=.8,m='red',lit='glowA',seg=6,rm='dark'):
    # a closed sectional door set back in the wall
    s=(y1-y0)/seg
    if LO:bx(b,m,w-.3,y1-y0-.2,.1,x,y0,-.05,'f');return
    for k in(-1,1):quad4(b,rm,[(x+k*w/2,y0,0),(x+k*w/2,y0,dp),(x+k*w/2,y1,dp),(x+k*w/2,y1,0)],(-k,0,0))
    quad4(b,rm,[(x-w/2,y1,0),(x+w/2,y1,0),(x+w/2,y1,dp),(x-w/2,y1,dp)],(0,-1,0));quad4(b,'dark',[(x-w/2,y0,dp),(x+w/2,y0,dp),(x+w/2,y1,dp),(x-w/2,y1,dp)],(0,0,-1))
    for k in range(seg):
        bx(b,m,w-.1,s-.14,.24,x,y0+s*k+.02,dp-.12,'fut')
        if k==3 and lit:
            for i in range(4):bx(b,lit,w*.15,s*.42,.06,x+(i-1.5)*w*.22,y0+s*k+s*.27,dp-.28,'f')
# ---------------------------------------------------------------- b271: parts and wheels below, workshop above
def b271(b):
    R=random.Random(271);OX[:]=[1.,0.];F=G0;Y=(13.2,24.4,35.6);HT=44.0595
    PX=((-24.9,-22.3),(-11.8,-10.2),(1.8,3.8),(12.6,14.4),(22.3,24.9));BAY=((-22.3,-11.8),(-10.2,1.8),(3.8,12.6),(14.4,22.3))
    with b.at((1,0,0)):
        # ---- ground: plinth round the house (the hall has its own floor), the light of the gate on the slab in front of it
        if LO:slab(b,'conc',rect(-25,25,-19,19),0,F,'t')
        else:
            slab(b,'conc',rect(-25,25,-19,19),0,F,'')
            for x0,x1,z0,z1 in((-25,-10.2,-19,-17),(1.8,25,-19,-17),(-25,-24,-17,17),(24,25,-17,17),(-25,2,17,19),(13,25,17,19)):sheet(b,lambda u,v:(u,F,v),cuts(x0,x1,12),[z0,z1],(0,1,0),'conc')
            sheet(b,lambda u,v:(u,F,v),cuts(-10.2,1.8,4),[-19,-17],(0,1,0),'inF');sheet(b,lambda u,v:(u,F,v),cuts(2,13,4),[17,19],(0,1,0),'inF')
        # ---- the hall
        C=12.;zone(-24,24,F,C,-19,19,am=.09)
        if not LO:
            wm=lambda u,v,s:'inC' if v<4. else 'inW'
            ops=[('f',-22.3,-11.8,1.9,9.8),('f',-10.2,1.8,F,10.2),('f',14.4,22.3,3.2,9.8),('k',2.,13.,F,10.2)]
            hall(b,-22.5,22.5,-16,16,F,C,ops,dict(f=1,k=1,l=1,r=1),wm,
                fm=lambda u,v:'inA' if -10.5<u<-10.15 or 1.75<u<2.1 else 'inF',fx=(-10.5,-10.15,1.75,2.1),wv=(4.,))
            for x in(-11.7,12.6):
                bx(b,'inC',.9,1.,32,x,C-1.,0,'lru')
                for z in(-5.2,6.2):bx(b,'inS',1.3,C-1-F,1.3,x,F,z,'fklr');bx(b,'inA',1.46,1.8,1.46,x,F+.9,z,'fklrt');col(x-.7,x+.7,z-.7,z+.7,0,C)
        for x in(-17.2,-4.2,7.,17.6):
            for z in(-10.,1.,10.5):lamp(b,x,C,z,5.4,.55,I=27)
        if not LO:
            # wheel racks along the left wall
            for z0 in(-11.6,-.6):
                L=9.6
                with b.at((-22.5,F,z0)):
                    for z in(0,L):
                        for x in(.35,2.3):bx(b,'inA',.26,9.,.26,x,0,z,'fklr')
                    for y in(.5,3.7,6.9):bx(b,'inS',2.1,.3,L,1.35,y,L/2,'rtu')
                    for y in(.5,3.7):
                        for i in range(3):q=(1.4,1.3,1.4)[(i+(y>1))%3];wheel(b,1.4,y+.25+q,L*(i+.5)/3,q,1.1,s=1,seg=11,hm=('inS','inA','inS','inS')[R.randrange(4)])
                    for i in range(4):h=R.uniform(.9,1.6);bx(b,('inB','inC','inA','inW')[(i+int(z0))%4],1.5,h,R.uniform(1.3,1.9),1.4,7.2,L*(i+.5)/4,'rtkf')
                    bx(b,'inA',2.2,.3,L+.26,1.33,9.,L/2,'krtuf');bx(b,'glowA',.1,.16,L-.5,2.5,9.05,L/2,'rut')
                col(-22.5,-20.,z0-.2,z0+L+.2,0,10)
            # wheels on show in the window
            bx(b,'inS',9.4,.9,2.4,-17,F,-14.4,'flrkt');bx(b,'glowC',9.4,.12,.1,-17,F+.7,-15.65,'fut');col(-21.8,-12.2,-15.7,-13.1,0,4.8)
            for i,q in enumerate((1.35,1.65,1.35)):wheel(b,-20+i*3,F+.9+q,-14.4,q,1.1,'z',-1,seg=10,hm=('inS','inA','inS')[i],two=True,hub='inC')
            # turntable: a car drives on, a robot walks off
            x,z=-4.2,-2.
            for r0,r1,y,m in((0,2.,.2,'inC'),(2.,2.35,.2,'inA'),(2.35,4.2,.2,'inS'),(4.2,4.5,.2,'glowC'),(4.5,5.,.2,'inC')):annulus(b,m,r0,r1,x,F+y,z,18)
            b.lathe('inC',[(5.,0),(5.,.2)],x,F,z,seg=18,caps=False)
            for d,h in((4.9,1.9),(4.1,3.4),(2.6,4.4)):col(x-d,x+d,z-h,z+h,0,F+.2)
            # arms on a stand at the back wall, opposite the gate
            with b.at((-10.6,F,14.4)):
                bx(b,'inC',19.,1.,2.6,0,0,.3,'flrt');bx(b,'inS',19.,5.4,.3,0,1.,1.2,'flrt');bx(b,'glowA',18.4,.16,.2,0,6.15,.98,'fu');bx(b,'glowW',18.4,.14,.1,0,.6,-1.05,'fut')
                for i in range(5):arm(b,-7.4+i*3.7,1.,-.1,4.8+(i%3)*.2,('inA','inB','inS')[i%3],1 if i%2 else -1)
            col(-20.1,-1.1,13.1,16,0,7.1)
            # repair cradle: a bed that tilts under a ring, a frame on it, two tool arms
            with b.at((18.,F,7.5)):
                bx(b,'inC',7.4,.7,10.6,0,0,0,'flrkt');bx(b,'inS',5.2,1.1,3.,0,.7,1.8,'flrk')
                b.hull('inB',[(s*1.7,y,q) for s in(-1,1) for y,q in((1.6,-4.2),(2.1,-4.2),(4.6,4.1),(5.1,3.8))])
                # what lies on it: trunk, hips, legs of a frame without its shell
                T=math.atan2(3.,8.2)
                with b.at((0,2.15,-4.1),0,-T):
                    bx(b,'inS',2.5,1.3,2.3,0,.12,6.2,'fklrt');bx(b,'inC',1.7,.95,1.3,0,.12,4.3,'flrt')
                    for s in(-1,1):bx(b,'inS',.75,.8,1.9,s*.62,.12,2.7,'flrkt');bx(b,'inA',.95,1.,1.7,s*.64,.1,.9,'flrkt');bx(b,'inA',.9,1.1,1.2,s*1.75,.12,6.6,'flrkt')
                for s in(-1,1):
                    bx(b,'inA',1.1,4.4,1.4,s*3.,.7,1.4,'fklrt');b.beam('inS',(s*3.,5.1,1.4),(s*2.2,7.4,.2),.7);b.beam('inS',(s*2.2,7.4,.2),(s*.95,5.3,-.6),.5);bx(b,'glowC',.3,.3,.3,s*.95,4.9,-.6,'fklru')
                bx(b,'glowA',6.,.12,.1,0,.42,-5.33,'fut')
            col(14.3,21.7,2.2,12.8,0,8.)
            # parts shelves on the right wall, the counter of the drive-in window
            with b.at((22.5,F,-6.4)):
                for z in(-4.6,0,4.6):bx(b,'inB',2.,7.6,.24,-1.,0,z,'fkl')
                for y in(1.2,3.5,5.8):
                    bx(b,'inS',1.9,.2,9.2,-1.,y,0,'ltu')
                    for i in range(6):
                        if R.random()<.2:continue
                        h=R.uniform(.8,1.7);bx(b,R.choice(('inA','inC','inW','inB','inS')),R.uniform(1.1,1.6),h,R.uniform(.8,1.25),-1.,y+.2,-3.85+i*1.53+(.1 if i>2 else -.1),'fklt')
            col(20.4,22.5,-11.2,-1.6,0,8.4)
            bx(b,'inA',7.4,2.6,1.9,18.4,F,-15.,'klrt');bx(b,'inS',7.8,.25,2.5,18.4,F+2.6,-14.95,'klrtu');bx(b,'glowA',7.,.12,.1,18.4,F+2.3,-14.,'kut');bx(b,'inC',2.4,1.7,.3,20.2,F+2.85,-14.6,'fklrt');bx(b,'glowC',2.1,1.4,.06,20.2,F+3.,-14.42,'k')
            col(14.4,22.4,-16,-13.7,0,5.2)
            # a stack of worn tyres in the corner
            b.lathe('inC',[(1.55,0),(1.75,.5),(1.55,1.),(1.75,1.5),(1.55,2.),(1.75,2.5),(1.55,3.)],-19.6,F,11.2,seg=8,caps=False);annulus(b,'inC',.8,1.55,-19.6,F+3.,11.2,8)
            col(-21.4,-17.9,9.4,12.9,0,F+3.1)
        # colliders of the walls and the house above
        col(-25,25,-19,19,0,F);COL.insert(0,COL.pop())
        for a,c,e in((-24.9,-9.7,-18.4),(1.3,3.8,-18.4),(3.8,12.6,-16.8),(12.6,24.9,-18.4)):col(a,c,e,-16,0,13.2)
        for x in(4.4,12.):col(x-.3,x+.3,-18.9,-18.3,0,3.2)
        for a,c in((-24.9,2.),(13.,24.9)):col(a,c,16,18.,0,13.2)
        for s in(-1,1):col(min(s*22.5,s*24.9),max(s*22.5,s*24.9),-17,17,0,13.2)
        col(-24.6,24.6,-18.2,17.8,10.2,37.2)
        # ---- front, ground: piers, the two windows, the red door, canopies
        with b.at((0,0,-17)):
            for i,(a,c) in enumerate(PX):
                bx(b,'conc',c-a,12.2-F,1.4,(a+c)/2,F,-.7,'flr')
                if not LO:e=.07 if i in(0,4) else .12;bx(b,'steel',c-a+2*e,1.5,1.6,(a+c)/2,F,-.75,'flrt')
            if LO:
                for a,c,p in((-22.3,-11.8,1.9),(-10.2,1.8,.7),(14.4,22.3,3.2)):room(b,a,c,p,9.8,0,4,1,R);quad4(b,'dark',[(a,F,.1),(c,F,.1),(c,12.2,.1),(a,12.2,.1)],(0,0,-1))
                bx(b,'glowA',11,.9,.1,-4.2,8.6,-.1,'f');bx(b,'glowA',8,.5,.1,-17,9,-.1,'f');bx(b,'dark',47,2.4,.5,0,9.9,-.25,'fu')
                shut(b,8.2,8.8,F,9.8)
            else:
                for a,c,p in((-22.3,-11.8,1.9),(14.4,22.3,3.2)):
                    w=c-a;x=(a+c)/2;quad4(b,'dark',[(a,9.8,0),(c,9.8,0),(c,12.2,0),(a,12.2,0)],(0,0,-1))
                    bx(b,'gun',w,p-F-.25,1.1,x,F,-.55,'f');bx(b,'steel',w,.3,2.5,x,p-.26,-.1,'fut')
                    n=4 if w>9 else 3
                    for k in range(1,n):bx(b,'dark',.26,9.8-p,.4,a+w*k/n,p,.5,'fklr')
                    bx(b,'dark',w,.24,.44,x,7.4,.5,'fktu');bx(b,'glowA',w-.6,.14,.14,x,9.6,.1,'fuk')
                shut(b,8.2,8.8,F,10.2);quad4(b,'dark',[(3.8,10.2,0),(12.6,10.2,0),(12.6,12.2,0),(3.8,12.2,0)],(0,0,-1));quad4(b,'dark',[(-10.2,10.2,0),(1.8,10.2,0),(1.8,12.2,0),(-10.2,12.2,0)],(0,0,-1))
                # gate: a steel portal with a lit head, guards at its feet, the rolled-up door over it
                for s in(-1,1):bx(b,'inA',.5,9.6,1.7,-4.2+s*5.75,F,-.75,'flrk');bx(b,'glowA',.12,7.6,.12,-4.2+s*5.44,F+1.6,-1.2,'flrtu')
                bx(b,'inA',12.,.8,1.8,-4.2,10.2,-.8,'fu');bx(b,'glowA',9.6,.3,.12,-4.2,10.45,-1.76,'fut')
                b.cyl('steel',.75,.75,10.8,-4.2,11.55,-.75,rz=PI/2,seg=8,G=99)
                for x in(4.4,12.):bx(b,'brass',.5,2.6,.5,x,F,-1.6,'flrkt')
                bx(b,'glowA',.7,.5,.4,8.2,10.9,-.2,'flru');bx(b,'steel',1.1,.22,.9,8.2,11.4,-.45,'flrtu')
                canopy(b,-17.05,10.2,acc='glowA',out=2.2,y=10.);canopy(b,18.35,7.7,acc='glowC',out=2.2,y=10.)
            # course over the street floor
            slab(b,'conc',rect(-24.95,24.95,-1.75,.4),12.2,13.2,'tu')
            # ---- the two workshop floors: big windows between the piers, a loading door with a deck over the gate
            for i,(a,c) in enumerate(PX):
                a,c=(a,c-.5) if i==0 else (a+.5,c) if i==4 else (a+.15,c-.15)
                bx(b,'conc',c-a,35.6-13.2,1.1,(a+c)/2,13.2,-.55,'flr')
                if not LO:
                    for y in(24.4,35.):bx(b,'conc',c-a+(0 if i in(0,4) else .3),1.,1.35,(a+c)/2,y-.5,-.62,'flrtu')
            for f in(0,1):
                y=Y[f]
                for i,(a,c) in enumerate(BAY):
                    a-=.15 if i else .5;c+=.15 if i<3 else .5;x=(a+c)/2;w=c-a
                    if f==0 and i==1:continue
                    p,q=y+2.1,y+9.6
                    if LO:room(b,a,c,y,y+11.2,.3,4,1.4,R);bx(b,'gun',w,2.1,.5,x,y,.05,'ft');bx(b,'gun',w,1.6,.5,x,q,.05,'fu');continue
                    room(b,a,c,p,q,.7,4,1,R)
                    bx(b,'gun',w,p-y-.3,.9,x,y,.25,'f');bx(b,'steel',w,.3,1.2,x,p-.3,.1,'fut');bx(b,'steel',w,1.1,1.,x,q,.2,'fu');bx(b,'gun',w,.5,.8,x,q+1.1,.3,'f')
                    for k in(1,2,3):bx(b,'dark',.3 if k==2 else .18,q-p,.4,a+w*k/4,p,.5,'flr')
                    bx(b,'dark',w,.24,.34,x,p+5.,.53,'fut')
                    for s in(-1,1):bx(b,'steel',w*.4,1.2,.12,x+s*w*.24,y+.35,-.26,'ft')
                bx(b,'steel',47.6,.25,.18,0,Y[f+1]-.35,-.98 if not LO else -.6,'fut')
            # loading door: a lit room four metres deep, deck, rail, a beam with its trolley
            a,c=-10.35,1.95;x=-4.2;y=13.2
            if LO:room(b,a,c,y+.4,y+9.6,.3,2,1,R);bx(b,'gun',12.3,1.7,.5,x,y+9.6,.05,'fu')
            else:
                zone(a,c,y,y+9.6,-19,-12,am=.12,g=1);T=y+9.6
                sheet(b,lambda u,v:(u,y+.25,v),cuts(a,c,4),[-1.7,.6,5],(0,1,0),'inF');sheet(b,lambda u,v:(u,T,v),cuts(a,c,4),[0,5],(0,-1,0),'inC')
                sheet(b,lambda u,v:(u,v,5),cuts(a,c,3.2),cuts(y+.25,T,3.2),(0,0,-1),'inW')
                for u,s in((a,1),(c,-1)):sheet(b,lambda w,v:(u,v,w),[0,2.5,5],cuts(y+.25,T,3.2),(s,0,0),'inW')
                lamp(b,x,T,2.4,8.,.6,I=46,g=1)
                bx(b,'gun',12.3,1.6,1.1,x,T,-.05,'f');bx(b,'steel',12.3,.35,1.5,x,T-.02,-.1,'fu')
                bx(b,'brass',1.,1.,6.4,x,T-1.05,-.2,'flru');bx(b,'steel',1.6,.9,1.5,x,T-1.95,-1.1,'fklru')
                bx(b,'inC',4.,3.6,1.8,x-3.6,y+.25,3.9,'flrt')
                for k in(0,1):wheel(b,x-4.6+k*2.1,y+3.85+.95,3.9,.95,.8,'z',-1,seg=8)
                arm(b,x+3.4,y+.25,3.7,5.,'inA')
                bx(b,'steel',12.6,.5,.5,x,y-.25,-1.85,'futlr');railb(b,a+.4,c-.4,y+.25,-1.8,n=5)
            # wheel sign on the pier beside the gate, seen along the street from both sides
            if not LO:
                q=(2.8,18.6,-4.1);wheel(b,*q,2.35,.8,'x',1,seg=14,tm='dark',hm='steel',two=True,hub='glowA')
                for s in(-1,1):annulus(b,'glowA',1.72,1.98,q[0]+s*.45,q[1],q[2],14,(s,0,0),'x')
                for y in(17.2,20.):bx(b,'steel',.4,.4,1.5,2.8,y-.2,-1.55,'lrtu')
        # ---- sides: pilasters, workshop windows, a service door and climbing bars
        for s in(-1,1):
            with b.at((s*24,0,0),-s*PI/2):
                H=[(x-2.7,x+2.7,Y[f]+2.4,Y[f]+9.2,'room') for f in(0,1) for x in(-10.4,0,10.4)]
                if s<0 and not LO:H[1]=(-3.6,3.6,Y[0]+.3,Y[0]+9.,None)
                wallg(b,'panel',-17,17,F,35.6,H,st=7.,dp=.7,R=R)
                for x in(-15.9,-5.2,5.2,15.9):
                    bx(b,'conc',1.4 if abs(x)<9 else 2.2,35.6-F,.9,x,F,-.45,'flr')
                for y in Y[:2]:bx(b,'steel',33.1,.5,.55,0,y-.5,-.27,'futlr')
                if LO:continue
                if s>0:
                    bx(b,'steel',7.6,9.3,.3,10.4,F,-.15,'flrt');bx(b,'red',6.6,8.6,.12,10.4,F,-.36,'flrt')
                    for k in range(1,5):bx(b,'dark',6.6,.14,.1,10.4,F+k*1.72,-.44,'fut')
                    bx(b,'glowA',1.6,.3,.4,10.4,10.7,-.5,'fulr');bx(b,'steel',2.,.25,.7,10.4,11.,-.35,'flrtu')
                    for k in(0,1):
                        x=-2.4+k*1.1;bx(b,('steel','brass')[k],.55,33.6,.55,x,F+.8,-.4,'flrtu')
                    bx(b,'gun',3.2,3.6,.8,-10.4,F+1.4,-.4,'flrtu');bx(b,'glowG',.8,.3,.06,-10.4,F+4.,-.83,'f')
                    for y in(5.,16.,27.,34.):bx(b,'gun',2.6,.4,.8,-1.85,y,-.4,'flrtu')
                else:
                    # a lit opening with a deck, reached over the bars
                    a,c,p,q=H[1][:4];zone(-24.9,-20,p,q,-3.6,3.6,am=.2,g=2);LAMPS.append((-22.4,q-.2,0,26.,2))
                    for u,k in((a,1),(c,-1)):sheet(b,lambda w,v:(u,v,w),[0,3],[p,(p+q)/2,q],(k,0,0),'inW')
                    sheet(b,lambda u,w:(u,q,w),[a,0,c],[0,3],(0,-1,0),'inC');sheet(b,lambda u,w:(u,p,w),[a,0,c],[0,3],(0,1,0),'inF');sheet(b,lambda u,v:(u,v,3),[a,0,c],[p,(p+q)/2,q],(0,0,-1),'inW')
                    bx(b,'inC',4.4,6.6,.2,.4,p,2.9,'flrt');bx(b,'glowA',2.6,.3,.1,.4,p+7.2,2.94,'fu')
                    bx(b,'steel',9.4,.4,.98,0,p-.4,-.5,'flrtu');climb(b,-2.2,F+.1,p-.5)
        # ---- back: the second gate, windows, ducts
        with b.at((0,0,17),PI):
            H=[(x-2.9,x+2.9,Y[f]+2.4,Y[f]+9.2,'room') for f in(0,1) for x in(-16.8,-5.6,16.8)]+([] if LO else [(-13,-2,F,10.2,None)])
            wallg(b,'panel',-24,24,F,35.6,H,st=8.,dp=.7,R=R)
            for x in(-23,-11.2,0,11.2,23):bx(b,'conc',1.6 if abs(x)<20 else 2.,35.6-13.2,.9,x,13.2,-.45,'flr')
            slab(b,'conc',rect(-24.9,24.9,-1.05,0),12.2,13.2,'tu');bx(b,'steel',48,.5,.6,0,Y[1]-.5,-.3,'fut')
            if LO:bx(b,'glowA',9,.8,.1,-7.5,8.8,-.06,'f');bx(b,'dark',11,8,.05,-7.5,F,-.03,'f')
            else:
                for x in(-13.7,-1.3):bx(b,'brass',1.4,11.6-F+.6,1.,x,F,-.5,'flr')
                bx(b,'brass',11.,1.6,.9,-7.5,10.6,-.45,'fu');bx(b,'glowA',8.,.28,.12,-7.5,11.,-.96,'fut')
                with b.at((8.6,0,0)):shut(b,0,8.4,F,9.4,dp=.1,m='steel',lit=None)
                for s in(-1,1):bx(b,'gun',.8,9.4-F+.6,.9,8.6+s*4.6,F,-.45,'flr')
                bx(b,'gun',10.,.7,.9,8.6,9.4,-.45,'futlr');bx(b,'glowA',1.4,.25,.4,8.6,10.7,-.3,'fulr')
                # duct from the workshop to the roof
                bx(b,'steel',2.2,22.6,1.4,5.6,14.6,-.7,'flr');b.hull('steel',[(5.6+s*1.1,y,z) for s in(-1,1) for y,z in((37.2,-1.4),(37.2,0),(38.6,2.4),(37.4,2.4))])
                for y in(18.,24.,30.):bx(b,'gun',2.6,.5,1.5,5.6,y,-.75,'flrtu')
        # ---- roof: cornice, parapet, lift house, tank, coolers, mast
        slab(b,'conc',rect(-25+.05,25-.05,-18.9,18.),35.6,36.5);ring(b,'gun',rect(-24.7,24.7,-18.6,17.8),rect(-24.,24.,-17.9,17.1),36.5,37.6);slab(b,'dark',rect(-24.1,24.1,-18,17.2),35.6,36.7,'t');y=36.7
        bx(b,'panel',12,4.4,8,9,y,8,'fklr');slab(b,'steel',rect(2.6,15.4,3.6,12.4),y+4.4,y+4.9);tank(b,-13,y,6,r=3.3,h=3.2,g=1.2)
        for x,z in((-3,-9),(3,-9)):acu(b,x,y,z,3.2)
        b.cyl('steel',.16,.16,HT-y-4.9,12.6,(HT+y+4.9)/2,9,seg=5,G=99)
        if not LO:
            bx(b,'dark',4.6,3.6,.1,9,y,3.9,'f');bx(b,'glowA',2.4,.3,.3,9,y+3.75,3.8,'fulr');bx(b,'steel',1.2,1.2,17.,-19.4,y+.4,-3.,'fklrt')
            for z in(-9,-3,3):bx(b,'gun',1.6,.5,.5,-19.4,y,z,'fklr')
            for k in range(6):bx(b,'steel',2.6,1.,.5,18.6,y,-12+k*1.6,'fklrt')
            for y2 in(41.9,43.):bx(b,'steel',1.6,.1,.1,12.6,y2,9,'fkut')
# ---------------------------------------------------------------- b272: hab block of glass and steel over a charging hall
def rr(x0,x1,z0,z1,r,n):
    # outline with its two front corners rounded, from the back left corner round the front to the back right one
    P=[(x0,z1)]
    for cx,a0 in((x0+r,PI),(x1-r,1.5*PI)):P+=[(cx+r*math.cos(a0+PI/2*i/n),z0+r+r*math.sin(a0+PI/2*i/n)) for i in range(n+1)]
    return P+[(x1,z1)]
def ribbon(b,P,y0,y1,R,pane=2.9,m='room'):
    # glass along an open outline, whole panes per side
    for (ax,az),(cx,cz) in zip(P,P[1:]):
        L=math.hypot(cx-ax,cz-az);o=(cz-az,0,-(cx-ax));n=max(1,round(L/pane));u,v=R.randrange(90)*2,R.randrange(60)
        quad4(b,m,[(ax,y0,az),(cx,y0,cz),(cx,y1,cz),(ax,y1,az)],o,[(u,v),(u+n,v),(u+n,v+1),(u,v+1)])
def poly(b,m,pts,out):
    f=b._f([b.bm.verts.new(b.M@Vector(p)) for p in pts],m);f.normal_update()
    if f.normal.dot(b.M.to_3x3()@Vector(out))<0:f.normal_flip()
def pod(b,x,y,z,w,h,d,g,lit='glowC',back='inB'):
    # a place to stand and charge, set through the glass: eight-sided steel collar, a lit niche behind it
    c=1.15;O=[(-w/2,c),(-w/2,h-c),(-w/2+c,h),(w/2-c,h),(w/2,h-c),(w/2,c),(w/2-c,0),(-w/2+c,0)];k=.42;I=[(q*(1-2*k/w),k+p*(1-2*k/h)) for q,p in O]
    for i in range(8):
        j=(i+1)%8;(a,p),(c_,q),(e,r_),(f,s)=O[i],O[j],I[j],I[i];o=((a+c_)/2,(p+q)/2-h/2,0)
        quad4(b,'steel',[(x+a,y+p,z-d),(x+c_,y+q,z-d),(x+e,y+r_,z-d),(x+f,y+s,z-d)],(0,0,-1));quad4(b,'steel',[(x+a,y+p,z-d),(x+c_,y+q,z-d),(x+c_,y+q,z+.05),(x+a,y+p,z+.05)],o)
        quad4(b,'inS',[(x+f,y+s,z-d),(x+e,y+r_,z-d),(x+e,y+r_,z+1.6),(x+f,y+s,z+1.6)],(-o[0],-o[1],0))
    poly(b,back,[(x+q,y+p,z+1.6) for q,p in I],(0,0,-1))
    for i in(0,2,4,6):
        a,e=O[i+1],O[(i+2)%8];poly(b,'dark',[(x+a[0],y+a[1],z),(x+e[0],y+e[1],z),(x+(w/2 if i in(2,4) else -w/2),y+(h if i<4 else 0),z)],(0,0,-1))
    zone(x-w/2,x+w/2,y,y+h,z-d,z+1.6,am=.18,g=g);p=b.M@Vector((x,y+h-1.,z+.2));LAMPS.append((p.x,p.y,p.z,13.,g))
    bx(b,'inC',w*.42,h-2.2,.3,x,y+.6,z+1.45,'flrt')
    for s in(-1,1):bx(b,lit,.16,h-3.,.12,x+s*w*.3,y+1.3,z+1.5,'flr')
def b272(b):
    R=random.Random(272);OX[:]=[0.,-3.];F=G0;S=(12.2,19.6,27.);HT=31.7582;Zg=-12.2;Zi=-11.2;n=4 if not LO else 2
    P=lambda e:rr(-22+e,22-e,-15+e,15-e,5.5-e*.6,n)
    with b.at((0,0,-3)):
        zone(-22,22,F,S[0],-15,13.6,am=.09)
        # ---- ground: the hall's floor runs out under the overhang, soffit lights over it
        slab(b,'conc',rect(-22,22,-15,15),0,F,'t' if LO else '')
        OPS=((-19.4,-9.9,1.7,10.4),(-8.6,3.4,F,10.4),(4.7,19.4,1.7,10.4))
        if not LO:
            sheet(b,lambda u,v:(u,F,v),cuts(-22,22,4.4,(-8.6,3.4)),[-15,Zg],(0,1,0),'inF')
            for x0,x1,z0,z1 in((-22,-21.4,Zg,15),(21.4,22,Zg,15),(-21.4,6.5,13.6,15),(16.5,21.4,13.6,15)):sheet(b,lambda u,v:(u,F,v),cuts(x0,x1,14),cuts(z0,z1,14),(0,1,0),'conc')
            sheet(b,lambda u,v:(u,F,v),[6.5,11.5,16.5],[13.6,15],(0,1,0),'inF')
            hall(b,-20.4,20.4,Zi,12.6,F,11.6,[('f',*q) for q in OPS]+[('k',6.5,16.5,F,10.)],dict(f=1,k=1,l=1,r=1),lambda u,v,s:'inB' if v<3.2 and s in'lr' else 'inC' if v<1.8 else 'inW',
                fm=lambda u,v:'inB' if (-8.75<u<-8.4 or 3.2<u<3.55) else 'inF',fx=(-8.75,-8.4,3.2,3.55),wv=(1.8,3.2))
        for x in(-15.,-2.6,9.8):
            for z in(-6.5,1.,8.):lamp(b,x,11.6,z,7.,.5,I=27)
        with b.at((0,0,Zg)):
            for k,x in enumerate((-15.4,-2.6,10.)):lamp(b,x,12.0,-1.5,3.6,.7,I=9,h=.1)
            # wall under the overhang: steel jambs, glazing bars, sills to keep off the glass
            for i,(a,c) in enumerate(((-21.4,-19.4),(-9.9,-8.6),(3.4,4.7),(19.4,21.4))):bx(b,'inS',c-a,11.6-F,.5,(a+c)/2,F,-.1 if not LO else -.3,'flr')
            if LO:
                quad4(b,'dark',[(-21.4,F,.1),(21.4,F,.1),(21.4,12.2,.1),(-21.4,12.2,.1)],(0,0,-1))
                for a,c,p,q in OPS:room(b,a,c,p,q,0,4,1,R);bx(b,'glowA' if a<-9 or a>4 else 'glowC',(c-a)*.7,.5,.1,(a+c)/2,9.6,-.1,'f')
            else:
                sheet(b,lambda u,v:(u,12.2,v),cuts(-21.4,21.4,6.2),[-2.8,0],(0,-1,0),'inS');quad4(b,'inC',[(-21.4,11.6,0),(21.4,11.6,0),(21.4,12.2,0),(-21.4,12.2,0)],(0,0,-1))
                for a,c,p,q in OPS:
                    w=c-a;x=(a+c)/2;bx(b,'inC',w,11.6-q,.3,x,q,.1,'f')
                    if p<1:bx(b,'glowC',w-1.,.3,.14,x,q+.35,-.12,'fut');continue
                    bx(b,'inC',w,p-F-.25,.9,x,F,-.45,'f');bx(b,'inS',w,.25,1.9,x,p-.25,.05,'ft');m=round(w/2.6)
                    for i in range(1,m):bx(b,'dark',.2,q-p,.42,a+w*i/m,p,.5,'fklr')
                    bx(b,'dark',w,.2,.3,x,6.9,.42,'futk')
            for x in(-20.6,-9.25,4.05,20.6):b.cyl('inW' if not LO else 'steel',.62,.62,12.2-F,x,(12.2+F)/2,-1.75,seg=10 if not LO else 5,G=6.,caps=False)
        for a,c in((-21.4,-8.6),(3.4,21.4)):col(a,c,Zg-.9,Zi,0,12.2)
        for x in(-20.6,-9.25,4.05,20.6):col(x-.55,x+.55,Zg-2.3,Zg-1.2,0,12.2)
        for a,c in((-21.4,6.5),(16.5,21.4)):col(a,c,12.6,14.6,0,12.2)
        for s in(-1,1):col(min(s*20.4,s*21.9),max(s*20.4,s*21.9),Zg,13.6,0,12.2)
        col(-21.8,21.8,-14.8,14.4,10.4,28.2);col(-22,22,-15,15,0,F);COL.insert(0,COL.pop())
        if not LO:
            # charging alcoves along the back wall, opposite the gate: a robot steps in backwards and stands
            with b.at((0,F,12.6)):
                for i in range(6):
                    x=-19.6+i*4.9;bx(b,'inS',.5,9.,2.6,x,0,-1.3,'flrt');bx(b,'glowC',.12,7.6,.12,x,.7,-2.64,'flr')
                    if x>4:continue
                    c=x+2.45;bx(b,'inB',4.4,1.5,2.4,c,7.5,-1.2,'fut');bx(b,'inC',3.,6.8,.4,c,.3,-.2,'flrt');bx(b,'inS',4.,.22,2.1,c,0,-1.35,'ft')
                    for s in(-1,1):bx(b,'glowC',.18,5.6,.12,c+s*1.05,1.,-.45,'flr')
                    bx(b,'inA' if i==2 else 'inS',1.7,1.1,.7,c,5.,-.6,'fulrt');bx(b,('glowG','glowG','glowA','glowG','glowG')[i],1.8,.24,.1,c,8.1,-2.44,'f')
            for i in range(6):x=-19.6+i*4.9;col(x-.25,x+.25,10.,12.6,0,9.6)
            col(-19.6,4.9,11.9,12.6,0,9.6)
            # two lifts on the left wall, doors 8.4 m high
            for z in(-6.2,1.8):
                with b.at((-20.4,F,z),-PI/2):
                    bx(b,'inC',7.4,9.4,.5,0,0,-.25,'flrt')
                    for s in(-1,1):bx(b,'inS',2.72,8.4,.16,s*1.4,.05,-.58,'flrt');bx(b,'inA',.5,2.2,.1,s*.55,3.2,-.71,'flrt')
                    bx(b,'glowW',4.6,.3,.1,0,8.75,-.55,'fut');bx(b,'glowC',.5,1.1,.1,3.25,3.6,-.55,'flr')
                col(-20.4,-19.7,z-3.7,z+3.7,0,10.)
            # reception: a curved desk, a lit wall behind it
            C=(17.6,-2.6);r1,r0,m=6.,4.4,7
            for i in range(m):
                a,c=(PI*.62+PI*.76*(i+j)/m for j in(0,1));q=lambda r,t,y:(C[0]+r*math.cos(t),F+y,C[1]+r*math.sin(t));o=(math.cos((a+c)/2),0,math.sin((a+c)/2))
                quad4(b,'inB' if i%2 else 'inC',[q(r1,a,0),q(r1,c,0),q(r1,c,2.7),q(r1,a,2.7)],o);quad4(b,'glowC',[q(r1+.06,a,2.35),q(r1+.06,c,2.35),q(r1+.06,c,2.5),q(r1+.06,a,2.5)],o)
                quad4(b,'inS',[q(r1+.3,a,2.95),q(r1+.3,c,2.95),q(r0,c,2.95),q(r0,a,2.95)],(0,1,0));quad4(b,'inS',[q(r1+.3,a,2.7),q(r1+.3,c,2.7),q(r1+.3,c,2.95),q(r1+.3,a,2.95)],o);quad4(b,'inC',[q(r0,a,0),q(r0,c,0),q(r0,c,2.95),q(r0,a,2.95)],(-o[0],0,-o[2]))
            col(11.4,13.4,-5.9,.7,0,F+2.95);col(12.3,15.,-8.,-5.9,0,F+2.95);col(12.3,15.,.7,2.8,0,F+2.95)
            with b.at((20.4,F,-2.6),PI/2):
                bx(b,'inC',11.,8.6,.3,0,.4,-.15,'flrt')
                for i in range(5):bx(b,('glowA','glowC','glowA','glowA','glowC')[i],.22,5.4,.1,-4.+i*2.,1.8,-.35,'flrt')
            # seats: steel blocks by the window
            for x in(-16.8,-12.6):bx(b,'inA' if x<-14 else 'inB',3.4,1.7,1.7,x,F,-7.2,'fklrt');bx(b,'inC',3.1,.12,1.4,x,F+1.7,-7.2,'fklrt');col(x-1.7,x+1.7,-8.05,-6.35,0,F+1.8)
            for x in(-9.4,5.4):b.cyl('inS',.7,.7,11.,x,F+5.5,1.6,seg=9,G=4.,caps=False);b.cyl('inB',.86,.86,1.6,x,F+1.3,1.6,seg=9,caps=False);col(x-.7,x+.7,.9,2.3,0,11.6)
        # ---- two storeys of dwellings: slabs running round the front, glass behind them, fins, lit places to stand set through the glass
        for i,y in enumerate(S):
            slab(b,'steel',P(0. if i<2 else -0.),y,y+.75 if i<2 else y+.9,'tu' if i else 't')
            if not LO:
                Q=P(.05)[1:-1]
                for (ax,az),(cx,cz) in zip(Q,Q[1:]):o=(cz-az,0,-(cx-ax));quad4(b,'glowC',[(ax+o[0]*.01,y+.2,az+o[2]*.01),(cx+o[0]*.01,y+.2,cz+o[2]*.01),(cx+o[0]*.01,y+.34,cz+o[2]*.01),(ax+o[0]*.01,y+.34,az+o[2]*.01)],o) if i==0 else None
        G=P(1.7);G[0]=(G[0][0],4.);G[-1]=(G[-1][0],4.);g=3
        E=G[n+1][0];pw=-2*E/11;B_=[E+pw*k for k in range(12)]
        for f in(0,1):
            y0,y1=S[f]+.75,S[f+1]
            PD=((2,8),(5,9))[f]    # glazing bars that give way to a place to stand (it takes the panes on both sides)
            if LO:ribbon(b,G,y0,y1,R);continue
            ribbon(b,G[:n+2],y0,y1,R);ribbon(b,G[n+2:],y0,y1,R);a=0
            for k in(*PD,12):
                c=k-1
                if c>a:ribbon(b,[(B_[a],-13.3),(B_[c],-13.3)],y0,y1,R,pane=pw);x0,x1=B_[a]+.3,B_[c]-.3;[bx(b,'steel',x1-x0,.16,.16,(x0+x1)/2,y0+q,-14.82,'fut') for q in(.75,1.5)];[bx(b,'steel',.12,1.5,.12,x,y0,-14.82,'flr') for x in(x0+.1,*(B_[i] for i in range(a+1,c)),x1-.1)]
                a=k+1
            for i,x in enumerate(B_[1:-1],1):
                if i not in PD:bx(b,'steel',.24,y1-y0,1.1,x,y0,-13.3-.5,'flr')
            for k in PD:pod(b,B_[k],y0+.02,-13.3,2*pw-.3,y1-y0-.04,1.35,g);g+=1
            for s in(-1,1):
                for t in(.33,.67):
                    a=PI*1.5+s*PI/2*t;x,z=s*(22-1.7-4.48)+4.48*math.cos(a),-15+1.7+4.48+4.48*math.sin(a)
                    with b.at((x,0,z),-(a+PI/2)):bx(b,'steel',.24,y1-y0,1.2,0,y0,-.55,'flr')
                for z in(-5.,-1.,3.6):bx(b,'steel',1.2 if z<3 else 1.7,y1-y0,.24 if z<3 else .8,s*(20.3+(.55 if z<3 else .8)),y0,z,'fklr'.replace('l' if s>0 else 'r',''))
        # ---- sides and back: metal cladding, a few windows, service things
        for s in(-1,1):
            with b.at((s*21.4,0,1.4),-s*PI/2):wallg(b,'panel',-13.6,12.2,F,S[0],[],R=R,st=8.)
            with b.at((s*21.4,0,9.4),-s*PI/2):
                e=1 if s>0 else -1;wallg(b,'gun',-5.4,5.2,S[0]+.75,S[2],[(-3.2,3.2,S[f]+2.2,S[f]+6.4,'room') for f in(0,1)],R=R,st=8.,dp=.6)
            if LO:continue
            with b.at((s*21.4,0,0),-s*PI/2):
                for x in(-10.,-1.,8.):bx(b,'steel',.8,S[0]-F,.5,x,F,-.25,'flr')
                if s<0:
                    bx(b,'steel',5.6,8.8,.2,3.5,F,-.1,'flrt');bx(b,'blue',4.8,8.2,.1,3.5,F,-.27,'flrt');bx(b,'glowC',1.4,.25,.35,3.5,10.,-.2,'fulr')
                else:
                    for k in(0,1):bx(b,('steel','brass')[k],.5,26.,.45,-4.6+k,F+.8,-.3,'flrt')
                    bx(b,'gun',3.2,4.2,.55,3.6,F+1.,-.28,'flrt');bx(b,'glowG',.8,.25,.06,3.6,F+4.4,-.6,'f')
        with b.at((0,0,13.6),PI):
            wallg(b,'panel',-21.4,21.4,F,S[2],([] if LO else [(-16.5,-6.5,F,10.,None)])+[(x-2.8,x+2.8,S[f]+2.2,S[f]+6.4,'room') for f in(0,1) for x in(-15.,-5.,14.)],R=R,st=9.,dp=.6)
            slab(b,'steel',rect(-21.6,21.6,-.8,0),S[0],S[0]+.75,'tu')
            if LO:bx(b,'glowC',8,.6,.05,-11.5,8.8,-.05,'f')
            else:
                for x in(-17.,-6.):bx(b,'inS',1.,11.2-F,1.1,x,F,-.5,'flrk')
                bx(b,'inS',10.,1.2,1.,-11.5,10.,-.5,'fu');bx(b,'glowC',7.,.26,.12,-11.5,10.4,-1.06,'fut')
                with b.at((5.4,0,0)):shut(b,0,8.2,F,9.2,dp=.1,m='steel',lit=None);bx(b,'gun',9.6,.6,.8,0,9.2,-.4,'futlr');bx(b,'gun',.7,8.6,.8,-4.45,F,-.4,'flr');bx(b,'gun',.7,8.6,.8,4.45,F,-.4,'flr')
                for x in(-20.4,0.,8.4,20.4):bx(b,'steel',.9,S[2]-S[0]-.75,.7,x,S[0]+.75,-.35,'flr')
                bx(b,'steel',2.,13.9,1.2,4.,13.6,-.6,'flrut')
        # ---- roof: rounded parapet, lift head, coolers, charging masts
        ring(b,'gun',P(.3),P(1.),27.9,28.7);slab(b,'dark',P(1.05),27.,28.05,'t');y=28.05
        bx(b,'panel',9,2.9,7.,-11,y,6.,'fklr');slab(b,'steel',rect(-16,-6,2,10),y+2.9,y+3.25)
        for i in range(3):
            x=1.6+i*5.6;bx(b,'steel',4.8,1.7,4.8,x,y,5.2,'fklrt')
            if not LO:b.cyl('gun',2.,2.1,.55,x,y+1.97,5.2,seg=10,caps=False);annulus(b,'dark',0,2.02,x,y+2.1,5.2,10)
        b.cyl('steel',.14,.14,HT-y-3.25,-8,(HT+y+3.25)/2,6.,seg=4,G=99,caps=True)
        if not LO:
            for x in(-13.,-6.):acu(b,x,y,-6.,3.)
            bx(b,'steel',.9,.9,9.,17.4,y+.3,-3.,'fklrt');bx(b,'glowC',5.,.2,.12,-11,y+2.55,2.45,'fu')
# ---------------------------------------------------------------- b273: stone block with an arcade, an energy bar behind it
def arcw(b,m,a,c,y0,y1,x,r,ys,z,out,n=8):
    # wall a..c, y0..y1 in the plane z round an arched opening (centre x, radius r, springing at ys)
    for p,q in((a,x-r),(x+r,c)):
        if q-p>.05:quad4(b,m,[(p,y0,z),(q,y0,z),(q,y1,z),(p,y1,z)],(0,0,out))
    A=[PI*i/n for i in range(n+1)];us=[x-r*math.cos(t) for t in A];sheet(b,lambda u,v:(us[u],ys+r*math.sin(A[u]) if v==0 else y1,z),list(range(n+1)),[0,1],(0,0,out),m) if n else None
def intra(b,m,x,r,y0,ys,z0,z1,n=8):
    # the underside of the arch and its two jambs
    A=[PI*i/n for i in range(n+1)]
    for i in range(n):
        p,q=A[i],A[i+1];t=(p+q)/2;quad4(b,m,[(x-r*math.cos(w),ys+r*math.sin(w),z) for w,z in((p,z0),(q,z0),(q,z1),(p,z1))],(math.cos(t),-math.sin(t),0))
    for s in(-1,1):quad4(b,m,[(x+s*r,y0,z0),(x+s*r,ys,z0),(x+s*r,ys,z1),(x+s*r,y0,z1)],(-s,0,0))
def archi(b,m,x,r0,r1,ys,z,d,n=8):
    # raised band round the head of an arch
    A=[PI*i/n for i in range(n+1)];f=lambda r,t,z:(x-r*math.cos(t),ys+r*math.sin(t),z)
    for p,q in zip(A,A[1:]):
        t=(p+q)/2;quad4(b,m,[f(r0,p,z-d),f(r0,q,z-d),f(r1,q,z-d),f(r1,p,z-d)],(0,0,-1));quad4(b,m,[f(r1,p,z-d),f(r1,q,z-d),f(r1,q,z),f(r1,p,z)],(-math.cos(t),math.sin(t),0))
def b273(b):
    R=random.Random(273);OX[:]=[0.,0.];F=G0;HT=60.;CX=(-23.2,-11.6,0.,11.6,23.2);r=4.5;ys=7.;ya=31.2;n=8 if not LO else 4;T1=13.4;Z=-24.;Zi=-14.2
    slab(b,'conc',rect(-30,30,-25,25),0,F,'t' if LO else '')
    zone(-30,30,F,T1,-25,Zi-.45,am=.1);zone(-18,18,F,12.,Zi+.55,24.6,am=.08,g=1)
    if not LO:
        # floor of the arcade, running out through its arches; the plain edge of the plinth elsewhere
        sheet(b,lambda u,v:(u,F,v),cuts(-30,30,4.7),[-25,-21.6,-17.9,Zi],(0,1,0),'inF')
        for x0,x1,z0,z1 in((-30,-29,Zi,24),(29,30,Zi,24),(-30,-14,24,25),(-4,30,24,25)):sheet(b,lambda u,v:(u,F,v),cuts(x0,x1,14),cuts(z0,z1,14),(0,1,0),'conc')
        sheet(b,lambda u,v:(u,F,v),[-14,-9,-4],[24,25],(0,1,0),'inF')
        OP=[('f',-5.8,5.8,F,10.4),('f',-15.6,-7.6,1.7,10.),('f',7.6,15.6,1.7,10.),('k',-14.,-4.,F,10.)]
        hall(b,-18,18,Zi+1,23,F,12.,OP,dict(f=1,k=1,l=1,r=1),lambda u,v,s:'inC' if v<3.6 else 'inW',fm=lambda u,v:'inA' if abs(abs(u)-6.2)<.2 and v<-2 else 'inF',fx=(-6.4,-6.,6.,6.4),fz=(-2.,),wv=(3.6,),st=4.6)
        # inside of the arcade: back wall with the openings of the hall, ceiling, beams, the inner side of the arches
        sheet(b,lambda u,v:(u,v,Zi),cuts(-27.4,27.4,5.,[v for q in OP[:3] for v in q[1:3]]),cuts(F,12.4,5.,(1.7,10.,10.4)),(0,0,-1),lambda u,v:None if inh([q[1:] for q in OP[:3]],u,v) else 'inC' if v<1.7 else 'inW')
        sheet(b,lambda u,v:(u,12.4,v),cuts(-27.4,27.4,5.8),[-22.2,-18.2,Zi],(0,-1,0),'inC')
        for x in(-17.4,-5.8,5.8,17.4):
            bx(b,'inW',1.3,.9,8.,x,11.5,-18.2,'lru');bx(b,'inS',1.1,11.5-F,.5,x,F,Zi-.25,'flr')
        for i,x in enumerate(CX):
            a,c=(x-5.8 if i else -27.4),(x+5.8 if i<4 else 27.4);arcw(b,'inW',a,c,F,12.4,x,r,ys,-22.2,1,n);lamp(b,x,12.4,-18.2,4.4,.7,I=26,m='glowA')
    # ---- the arches of the street floor
    with b.at((0,0,Z)):
        for i,x in enumerate(CX):
            a,c=(x-5.8 if i else -29),(x+5.8 if i<4 else 29);arcw(b,'conc',a,c,F,T1,x,r,ys,0,-1,n)
            if not LO:intra(b,'inW',x,r,F,ys,0,1.8,n);archi(b,'conc',x,r,r+.75,ys,0,.3,n);b.hull('conc',[(x+s*w,y,z) for s in(-1,1) for w,y,z in((.45,ys+r-.12,-.55),(.45,ys+r-.12,.2),(.75,ys+r+1.25,-.55),(.75,ys+r+1.25,.2))])
        for i,x in enumerate((-28.2,-17.4,-5.8,5.8,17.4,28.2)):
            w=2.6 if 0<i<5 else 1.6
            if not LO:
                bx(b,'conc',w+.24,1.5,.4,x,F,-.2,'flrt');bx(b,'conc',w+.24,.6,.42,x,ys-.6,-.2,'flrtu')
                bx(b,'steel',.7,1.8,.5,x,8.6,-.25,'flrtu');bx(b,'glowA',.42,1.3,.12,x,8.85,-.56,'flrt')
            col(x-w/2 if i else -29,x+w/2 if i<5 else 29,Z-.4,-22.2,0,T1)
        if LO:
            quad4(b,'dark',[(-28.5,F,2.),(28.5,F,2.),(28.5,T1,2.),(-28.5,T1,2.)],(0,0,-1))
            for i,x in enumerate(CX):room(b,x-r,x+r,F,8.6,1.8,4,1,R);bx(b,'glowA',7.,.7,.1,x,9.6,1.85,'f')
        slab(b,'conc',rect(-29.6,29.6,-.8,2),T1,T1+1.,'tu')
        # ---- two storeys under tall arches: glass set back in steel, a deck for robots between them
        if True:
            y0=T1+1.;y1=37.4
            for i,x in enumerate(CX):
                a,c=(x-5.8 if i else -29),(x+5.8 if i<4 else 29);arcw(b,'conc',a,c,y0,y1,x,r,ya,0,-1,n)
                if LO:room(b,x-r,x+r,y0,24.4,.6,4,1,R);room(b,x-r,x+r,26.6,36.,.6,4,1,R);bx(b,'gun',2*r,2.2,.3,x,24.4,.5,'fut');continue
                intra(b,'conc',x,r,y0,ya,0,1.7,n);archi(b,'conc',x,r,r+.6,ya,0,.25,n)
                room(b,x-r,x+r,y0+.8,24.4,1.7,4,1,R);room(b,x-r,x+r,26.6,36.,1.7,4,1,R)
                bx(b,'gun',2*r,.8,1.,x,y0,1.25,'ft');bx(b,'gun',2*r,2.2,.5,x,24.4,1.5,'fu')
                for k in(-1,0,1):bx(b,'dark',.3 if k==0 else .2,(35.6 if k==0 else 35.)-y0-.8,.45,x+k*r/2,y0+.8,1.45,'flr')
                bx(b,'steel',2*r,.35,1.7,x,26.2,.85,'fut')
                for yy in(27.4,28.2):bx(b,'steel',2*r,.16,.16,x,yy,.2,'fut')
                for k in range(5):bx(b,'steel',.14,1.7,.14,x+(k-2)*2.1,26.55,.2,'flr')
                bx(b,'steel',2*r,.22,.3,x,20.4,1.5,'fu');bx(b,'steel',2*r,.22,.3,x,31.,1.5,'fu')
                if i in(1,3):bx(b,'glowA',7.4,.16,.16,x,26.02,.3,'fu')
            for x in(-17.4,-5.8,5.8,17.4):
                if not LO:bx(b,'conc',1.3,16.6,.35,x,y0,-.175,'flrt')
    # ---- sides: the end arch of the arcade, a stone wall with windows, a service door
    for s in(-1,1):
        with b.at((s*29,0,0),-s*PI/2):
            e=s;x=-18.2*e;a,c=sorted((-24*e,-13*e));arcw(b,'conc',a,c,F,T1,x,3.8,ys,0,-1,n)
            if not LO:
                intra(b,'inW',x,3.8,F,ys,0,1.6,n);archi(b,'conc',x,3.8,4.4,ys,0,.25,n);p,q=sorted((-22.2*e,Zi*e))
                with b.at((0,0,1.6)):arcw(b,'inW',p,q,F,12.4,x,3.8,ys,0,1,n)
            else:room(b,x-3.8,x+3.8,F,9.,.4,2,1,R)
            a,c=sorted((-13*e,24*e));wallg(b,'conc',a,c,F,T1,[],R=R,st=8.)
            wallg(b,'conc',-24,24,T1+1,37.4,[(u-2.9,u+2.9,y,y+7.4,'room') for y in(16.4,27.8) for u in(-18.,-6.,6.,18.)],R=R,st=9.,dp=.8,pw=2.8)
            slab(b,'conc',rect(-24,24,-.8,0),T1,T1+1.,'tu')
            for u in(-23.2,-12.,0.,12.,23.2):bx(b,'conc',1.6,23,.6,u,T1+1,-.3,'flr')
            bx(b,'steel',46.,.4,.5,0,25.6,-.25,'fut')
            if LO:continue
            for u in(-.6,11.,22.4):bx(b,'conc',1.6,T1-F,.6,u*e,F,-.3,'flr')
            if s>0:
                bx(b,'steel',7.,9.4,.25,5.2,F,-.125,'flrt');bx(b,'red',6.2,8.8,.1,5.2,F,-.3,'flrt')
                for k in range(1,5):bx(b,'dark',6.2,.14,.1,5.2,F+k*1.76,-.38,'fut')
                bx(b,'glowA',1.5,.3,.4,5.2,10.8,-.3,'fulr')
            else:
                bx(b,'gun',4.,4.6,.7,-5.,F+1.,-.35,'flrtu');bx(b,'glowG',.8,.25,.06,-5.,F+5.,-.74,'f')
                for k in(0,1):bx(b,('steel','brass')[k],.5,36,.5,-16.4-k*1.,F+.6,-.35,'flrt')
        k=sorted((s*18,s*29.5));col(*k,Zi-.7,24.7,0,T1);k=sorted((s*27.4,s*29));col(*k,-24,-22.,0,T1);col(*k,-14.4,Zi,0,T1)
    # colliders of the hall walls and the house above
    for a,c in((-18,-5.8),(5.8,18)):col(a,c,Zi-.6,Zi+1,0,12.4)
    for a,c in((-18,-14),(-4,18)):col(a,c,23,24.6,0,T1)
    col(-29.4,29.4,-24.4,24.4,11.9,38.6);col(-25,25,-16,21,38.6,51.6);col(-30,30,-25,25,0,F);COL.insert(0,COL.pop())
    # ---- back
    with b.at((0,0,24),PI):
        wallg(b,'conc',-29,29,F,T1,[] if LO else [(4.,14.,F,10.,None)],R=R,st=9.)
        wallg(b,'conc',-29,29,T1+1,37.4,[(u-2.9,u+2.9,y,y+7.4,'room') for y in(16.4,27.8) for u in(-20.,-7.,20.)],R=R,st=10.,dp=.8,pw=2.8)
        slab(b,'conc',rect(-29.6,29.6,-.8,0),T1,T1+1.,'tu');bx(b,'steel',58,.4,.5,0,25.6,-.25,'fut')
        for u in(-28.2,-13.5,0.,13.5,28.2):bx(b,'conc',1.6,23,.6,u,T1+1,-.3,'flr')
        if LO:bx(b,'glowA',8,.6,.1,9,8.8,-.05,'f')
        else:
            for x in(3.4,14.6):bx(b,'inS',1.2,11.4-F,1.,x,F,-.5,'flr')
            bx(b,'inS',10.,1.4,.9,9.,10.,-.45,'fu');bx(b,'glowA',7.4,.28,.12,9.,10.4,-.96,'fut')
            for x in(-10.,-21.):
                with b.at((x,0,0)):shut(b,0,8.2,F,9.4,dp=.1,m='steel' if x<-15 else 'blue',lit=None);bx(b,'gun',9.4,.7,.8,0,9.4,-.4,'futlr');bx(b,'gun',.6,8.8,.8,-4.4,F,-.4,'flr');bx(b,'gun',.6,8.8,.8,4.4,F,-.4,'flr');bx(b,'glowA',1.4,.25,.35,0,10.7,-.3,'fulr')
            bx(b,'steel',2.4,24.,1.3,13.5+3.,14.4,-.66,'flrt')
    if not LO:
        # ---- the hall: the bar in the middle, canisters of energon on its spine, seats round it
        for x in(-11.,0.,11.):
            for z in(-7.5,5.,17.):lamp(b,x,12.,z,5.6,.6,I=24,g=1,m='glowW' if x else 'glowA')
        oc=lambda a,c,k:[(-a+k,-c),(a-k,-c),(a,-c+k),(a,c-k),(a-k,c),(-a+k,c),(-a,c-k),(-a,-c+k)]
        with b.at((0,F,5.)):
            ring(b,'inA',oc(7.2,4.,2.),oc(6.,2.8,1.5),0,2.75);ring(b,'inS',oc(7.7,4.5,2.2),oc(5.8,2.6,1.5),2.75,3.05,False);ring(b,'glowA',oc(7.3,4.1,2.05),oc(7.2,4.,2.),2.2,2.4,False);ring(b,'inC',oc(7.36,4.16,2.05),oc(7.2,4.,2.),0,.6,False)
            bx(b,'inB',7.,3.4,1.7,0,0,0,'fklrt');bx(b,'inC',7.6,.35,2.1,0,7.,0,'fklrtu')
            for x in(-3.4,3.4):bx(b,'inS',.4,3.6,.9,x,3.4,0,'fklr')
            for i in range(4):
                x=-2.4+i*1.6;b.cyl(('glowC','glowC','glowA','glowC')[i],.46,.46,2.7,x,4.95,0,seg=8,caps=False);b.cyl('inS',.62,.62,.4,x,3.6,0,seg=8);b.cyl('inS',.62,.62,.7,x,6.65,0,seg=8,caps=False)
            for x,z in((-4.6,-6.6),(-1.55,-6.6),(1.55,-6.6),(4.6,-6.6),(-4.6,6.6),(-1.55,6.6),(1.55,6.6),(4.6,6.6)):
                bx(b,'inC',1.2,1.2,1.2,x,0,z,'fklr');bx(b,'inB' if x*z>0 else 'inA',1.9,.55,1.8,x,1.2,z,'fklrtu')
        col(-7.4,7.4,.8,9.2,0,F+3.05)
        for z in(-1.6,11.6):
            for x in(-4.6,-1.55,1.55,4.6):col(x-.9,x+.9,z-.9,z+.9,0,F+1.75)
        # booths at the left wall: steel benches and a table, a lit strip over each
        for z in(-9.6,-1.4,6.8):
            with b.at((-18,F,z)):
                for s in(-1,1):bx(b,'inB',4.6,1.8,1.8,2.5,0,s*2.9,'fkrt');bx(b,'inC',4.6,4.2,.5,2.5,0,s*4.02,'fkrt')
                bx(b,'inS',3.8,.3,2.3,2.2,2.7,0,'fkrtu');bx(b,'inC',1.,2.7,.9,2.2,0,0,'fkr');bx(b,'glowA',.1,.3,5.6,.12,6.4,0,'rtu')
            col(-18,-13.2,z-4.3,z-2.,0,F+4.2);col(-18,-13.2,z+2.,z+4.3,0,F+4.2);col(-18,-13.9,z-1.15,z+1.15,0,F+3.)
        # tanks at the right wall that feed the bar
        for i,z in enumerate((-8.,-1.6,4.8)):
            b.cyl('inS',1.9,1.9,7.4,15.6,F+4.5,z,seg=10,caps=False);b.cyl('inC',2.2,2.2,.8,15.6,F+.4,z,seg=10);b.lathe('inC',[(2.1,0),(2.1,.5),(1.,1.2)],15.6,F+8.2,z,seg=10);bx(b,'glowC',.12,5.,.7,13.66,F+1.8,z,'lkftu')
            bx(b,'inA',.8,.8,2.4,15.6,F+6.4,z+3.2,'lrtu') if i<2 else None
        col(13.4,17.9,-10.2,7.,0,F+9.4)
        bx(b,'inA',7.,2.8,2.,14.,F,20.,'fklrt');bx(b,'inS',7.4,.25,2.4,14.,F+2.8,20.,'fklrtu');bx(b,'glowC',2.4,1.5,.08,15.,F+3.1,20.3,'fk');col(10.5,17.7,18.8,21.2,0,F+3.05)
        for x in(-10.,10.):
            for z in(-3.6,13.8):bx(b,'inS',1.3,12.-F,1.3,x,F,z,'fklr');bx(b,'inA',1.46,1.6,1.46,x,F+1.,z,'fklrt');col(x-.7,x+.7,z-.7,z+.7,0,12.)
        # arcade, outer bays: two places to charge on the left, a closed shop on the right
        with b.at((0,F,Zi)):
            for x in(-25.6,-20.8):
                bx(b,'inC',4.2,8.8,.5,x,0,-.25,'flrt');bx(b,'inB',2.6,6.8,.2,x,.4,-.6,'flrt');bx(b,'glowG',1.6,.22,.1,x,8.1,-.55,'fut')
                for s in(-1,1):bx(b,'glowC',.2,6.6,.12,x+s*1.65,.8,-.56,'flr')
            bx(b,'inC',9.4,9.2,.4,23.,0,-.2,'flrt')
            for k in range(6):bx(b,'inA',8.6,1.3,.16,23.,.1+k*1.45,-.48,'fut')
            for k in range(4):bx(b,'glowA',1.3,.55,.06,23.+(k-1.5)*2.,4.8,-.59,'f')
            for a,c in((-15.6,-7.6),(7.6,15.6)):
                bx(b,'inS',c-a+.4,.3,1.6,(a+c)/2,1.7-F-.28,.1,'ft')
                for k in range(1,4):bx(b,'dark',.22,8.3,.4,a+(c-a)*k/4,1.7-F,.5,'fklr')
                bx(b,'dark',c-a,.22,.34,(a+c)/2,6.2,.5,'fktu')
            bx(b,'glowA',10.,.3,.14,0,10.3,-.1,'fut')
    # ---- cornice, terrace, the set-back storey, the energon drum on the roof
    slab(b,'conc',rect(-29.7,29.7,-24.8,24.8),37.4,38.6);ring(b,'conc',rect(-29.2,29.2,-24.3,24.3),rect(-28.3,28.3,-23.4,23.4),38.6,39.8);slab(b,'dark',rect(-28.4,28.4,-23.5,23.5),38.,38.85,'t');Y=38.85;Y1=50.4
    if not LO:
        for z in(-23.8,):bx(b,'steel',57.,.18,.2,0,41.,z,'fkut');[bx(b,'steel',.2,1.2,.2,-28.4+i*7.1,39.8,z,'fklr') for i in range(9)]
        for x in(-20.,-7.,7.,20.):bx(b,'conc',5.,1.3,2.2,x,Y,-20.8,'fklrt')
    for ry,L,D in((0,50,16),(PI,50,21),(PI/2,37,25),(-PI/2,37,25)):
        with b.at((0,0,2.5 if ry in(PI/2,-PI/2) else 0),ry):
            with b.at((0,0,-D)):
                m=5 if L>40 else 3;w=L/m
                for i in range(m):
                    x=-L/2+w*(i+.5);room(b,x-w/2,x+w/2,Y+1.4,Y1-1.6,0,4,1,R)
                    if not LO:bx(b,'gun',.3,Y1-Y-3.,.5,x,Y+1.4,-.25,'flr')
                bx(b,'gun',L,1.4,.5,0,Y,-.25,'ft');bx(b,'gun',L,1.6,.5,0,Y1-1.6,-.25,'fu')
                for i in range(m+1):bx(b,'steel',1.1,Y1-Y,.9,-L/2+w*i+(.4 if i==0 else -.4 if i==m else 0),Y,-.45,'flr')
    slab(b,'steel',rect(-26.2,26.2,-17.2,22.2),Y1,Y1+.8);slab(b,'gun',rect(-25.4,25.4,-16.4,21.4),Y1+.8,Y1+1.6,'');slab(b,'dark',rect(-25.5,25.5,-16.5,21.5),Y1,Y1+1.6,'t');y=Y1+1.6
    b.cyl('gun',5.4,5.6,5.2,-9.,y+2.6,2.,seg=14 if not LO else 8,G=9.,caps=False);b.lathe('steel',[(5.9,0),(5.9,.6),(3.4,1.5)],-9.,y+5.2,2.,seg=14 if not LO else 8)
    for i in range(7 if not LO else 4):
        t=TAU*(i+.5)/(7 if not LO else 4)
        with b.at((-9.,0,2.),t):bx(b,'glowC',.7,4.,.2,0,y+.6,-5.5,'flr')
    bx(b,'panel',12,4.2,9.,11.,y,8.,'fklr');slab(b,'steel',rect(4.4,17.6,3.,13.),y+4.2,y+4.7)
    b.cyl('steel',.2,.2,HT-y-4.7,14.,(HT+y+4.7)/2,9.,seg=5,G=99)
    if not LO:
        for x in(2.,9.,16.):acu(b,x,y,-8.,3.6)
        bx(b,'steel',1.1,1.1,16.,-20.,y+.4,2.,'fklrt');bx(b,'glowA',2.6,.3,.3,11.,y+3.5,3.4,'fulr')
if __name__=='__main__':
    for nm in('b271','b272','b273'):
        if (sys.argv[1:] and nm not in sys.argv[1:]) or nm not in globals():continue
        for LO in(False,True):
            b260_row.LO=LO;reset();COL.clear();LAMPS.clear();ZONES.clear();OX[:]=[0.,0.];b=Bld(nm+('_l' if LO else ''));globals()[nm](b);C=[list(c) for c in COL]
            b.meta={} if LO else dict(box=[C[0]],col=C);export(b,lod=False);trim(b.name)
            xs=[v.co for v in b.bm.verts];print('  ',[round(f(v[i] for v in xs),3) for i in range(3) for f in(min,max)])
