# Showroom piece "고가 램프" (elevated spiral ramp) modelled in Blender, in game coordinates (x, y up, z) and metres.
# A two-lane box-girder deck spirals 1.25 turns (R 34 m, 8.3 % grade with eased ends) from the floor up to 21 m,
# runs straight over the lower turn and ends on a round lookout deck. Jersey barriers with LED strips, lane markings,
# hammerhead piers where the ground is free, straddle bents over the lower turn, a central control tower, lamp posts.
# Groups: 'nr' (deck, markings: the game gives them exact sloped colliders instead of the column raster), 'st' (solid).
import bpy,bmesh,math,os,json,base64
import numpy as np
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
C=bpy.context;S=C.scene
R=34.0;TH=2.5*math.pi;LH=R*TH;LS=40.5;E=14.0;H=21.0;TOP0=.02;GR=H/(LH-E);PC=(-56.5,34.0);PR=16.0;OX=12.6
def yat(s):
    if s<=0:return TOP0
    if s<E:return TOP0+GR*s*s/(2*E)
    if s<=LH-E:return TOP0+GR*E/2+GR*(s-E)
    if s<LH:return TOP0+H-GR*(LH-s)**2/(2*E)
    return TOP0+H
def fr(s):
    # centre (x,z), tangent, outward normal (lateral +u) and deck top at path length s
    if s<=LH:
        t=s/R;c,sn=math.cos(t),math.sin(t);return (R*c,R*sn),(-sn,c),(c,sn),yat(s)
    d=s-LH;return (-d,R),(-1.0,0.0),(0.0,1.0),TOP0+H
def P3(f,u,v,clamp=True):
    (cx,cz),T,N,y=f;yy=y+v
    if clamp and yy<0:yy=0.0
    return Vector((cx+N[0]*u,yy,cz+N[1]*u))
OBJ={}
def bm_for(g,m):
    k=(g,m)
    if k not in OBJ:OBJ[k]=bmesh.new()
    return OBJ[k]
def sweep(g,mats,prof,frames,clamp=True,caps=True,closed=True):
    # closed profile [(u,v)] counter-clockwise (u right, v up) along frames; mats: material per profile edge (or one name)
    # closed=False: an open strip (each edge one face, no caps), for flat LED bands
    n=len(prof);R_=[]
    for f in frames:R_.append([P3(f,u,v,clamp) for u,v in prof])
    for j in range(n if closed else n-1):
        m=mats if isinstance(mats,str) else mats[j];bm=bm_for(g,m)
        for k in range(len(frames)-1):
            a,b,c,d=R_[k][j],R_[k][(j+1)%n],R_[k+1][(j+1)%n],R_[k+1][j]
            bm.faces.new([bm.verts.new(a),bm.verts.new(b),bm.verts.new(c),bm.verts.new(d)])
    if caps and closed:
        m=mats if isinstance(mats,str) else mats[-1];bm=bm_for(g,m)
        for k,sg in ((0,-1),(len(frames)-1,1)):
            vs=[bm.verts.new(p) for p in R_[k]];f=bm.faces.new(vs);f.normal_update()
            T=frames[k][1]
            if (f.normal.x*T[0]+f.normal.z*T[1])*sg<0:f.normal_flip()
def quad_up(g,m,pts,y):
    bm=bm_for(g,m);vs=[bm.verts.new(Vector((x,y,z))) for x,z in pts];f=bm.faces.new(vs);f.normal_update()
    if f.normal.y<0:f.normal_flip()
def solid(g,m,pts):
    # convex hull of points (closed, outward normals)
    bm=bm_for(g,m);tmp=bmesh.new();V=[tmp.verts.new(Vector(p)) for p in pts];bmesh.ops.convex_hull(tmp,input=V)
    me=bpy.data.meshes.new('t');tmp.to_mesh(me);tmp.free();bm.from_mesh(me);bpy.data.meshes.remove(me)
def lathe(g,m,cx,cz,prof,n=32,y0=0):
    # (r,y) profile from bottom to top, revolved round the vertical through (cx,cz); closed with caps where r>0
    bm=bm_for(g,m);rings=[]
    for i in range(n):
        a=2*math.pi*i/n;rings.append([bm.verts.new(Vector((cx+r*math.cos(a),y0+y,cz+r*math.sin(a)))) for r,y in prof])
    L=len(prof)
    for i in range(n):
        A,B=rings[i],rings[(i+1)%n]
        for j in range(L-1):
            bm.faces.new([A[j],A[j+1],B[j+1],B[j]])
    for j in (0,L-1):
        if prof[j][0]>1e-6:
            f=bm.faces.new([rings[i][j] for i in range(n)])
def frames_range(s0,s1,step):
    n=max(1,int(math.ceil((s1-s0)/step)));return [fr(s0+(s1-s0)*k/n) for k in range(n+1)]
SE=LH+LS
# ---- deck: box girder (top 14 m, 2 m deep), resting on the floor where it is low ----
DECK=[(7.0,0),(-7.0,0),(-7.0,-.38),(-6.88,-.5),(-4.6,-.72),(-4.25,-.9),(-3.45,-1.82),(-3.15,-2.0),(3.15,-2.0),(3.45,-1.82),(4.25,-.9),(4.6,-.72),(6.88,-.5),(7.0,-.38)]
dm=['dark']+['panel']*13
FR=frames_range(0,LH,1.78)+frames_range(LH,SE,SE-LH)[1:]
sweep('nr',dm,DECK,FR)
# neon strip along both fascias, set into the deck edge
for sg in (1,-1):
    p=[(7.01*sg,-.3),(7.01*sg,-.18)]
    if sg<0:p=[(u,v) for u,v in reversed(p)]
    sweep('nr','glowC',p,FR,closed=False)
# ---- jersey barriers (on the deck, set 2 cm into it) with an LED strip on the inner face ----
BAR=[(6.36,-.02),(7.0,-.02),(7.0,1.3),(6.95,1.35),(6.79,1.35),(6.74,1.3),(6.57,.33),(6.36,.08)]
uv=lambda v:6.57+(v-.33)*(.17/.97)
LED=[(uv(.7)-.012,.7),(uv(.58)-.012,.58)]
def mir(p):return [(-u,v) for u,v in reversed(p)]
FB=frames_range(0,LH,1.78)+frames_range(LH,SE+1.61,SE+1.61-LH)[1:]
# barriers get exact colliders of their full height (RAMP_COL), not the column raster (its cells over the sloped toe were low enough to drive onto)
for p in (BAR,mir(BAR)):sweep('nr','steel',p,FB)
for p in (LED,mir(LED)):sweep('nr','glowC',p,FB,closed=False)
# ---- lane markings: amber dashed centre line, cyan edge lines, steel expansion joints ----
def band(g,m,s0,s1,u0,u1,dv=.012,step=1.5):
    fs=frames_range(s0,s1,step)
    for k in range(len(fs)-1):
        a,b=fs[k],fs[k+1];pts=[P3(a,u0,dv),P3(a,u1,dv),P3(b,u1,dv),P3(b,u0,dv)]
        bm=bm_for(g,m);f=bm.faces.new([bm.verts.new(p) for p in pts]);f.normal_update()
        if f.normal.y<0:f.normal_flip()
s=2.0
while s<SE-2:
    band('nr','glowA',s,min(s+4,SE-1),-.13,.13);s+=8
for u in (-5.6,5.6):band('nr','glowC',.5,SE-.3,u-.1,u+.1)
for s in np.arange(18,SE-5,20.0):band('nr','steel',float(s),float(s)+.35,-6.36,6.36,.008,1)
# ---- lookout deck: round slab with a tab that meets the straight, column with a flared head, ring barrier ----
a0=math.atan2(7,math.sqrt(PR*PR-49))
out=[]
for k in range(73):
    a=a0+(2*math.pi-2*a0)*k/72;out.append((PC[0]+PR*math.cos(a),PC[1]+PR*math.sin(a)))
out+= [(-LH*0-LS,R-7),(-LS,R+7)]
YT=TOP0+H
def ring(sc,y):return [Vector((PC[0]+(x-PC[0])*sc,y,PC[1]+(z-PC[1])*sc)) for x,z in out]
L0,L1,L2=ring(1,YT),ring(1,YT-.5),ring(13.5/16,YT-1.4)
for g,m,A,B in (('nr','panel',L0,L1),('nr','panel',L1,L2)):
    bm=bm_for(g,m);n=len(A)
    for i in range(n):
        f=bm.faces.new([bm.verts.new(A[i]),bm.verts.new(A[(i+1)%n]),bm.verts.new(B[(i+1)%n]),bm.verts.new(B[i])])
for m,L,up in (('dark',L0,1),('panel',L2,-1)):
    bm=bm_for('nr',m);f=bm.faces.new([bm.verts.new(p) for p in L]);f.normal_update()
    if f.normal.y*up<0:f.normal_flip()
# inlaid rings and a beacon pad on the lookout deck
for r0,r1,m in ((10.6,10.9,'glowC'),(5.0,5.2,'glowA')):
    n=64
    for i in range(n):
        a,b=2*math.pi*i/n,2*math.pi*(i+1)/n
        quad_up('nr',m,[(PC[0]+r0*math.cos(a),PC[1]+r0*math.sin(a)),(PC[0]+r1*math.cos(a),PC[1]+r1*math.sin(a)),(PC[0]+r1*math.cos(b),PC[1]+r1*math.sin(b)),(PC[0]+r0*math.cos(b),PC[1]+r0*math.sin(b))],YT+.012)
def frc(a,rc):
    c,sn=math.cos(a),math.sin(a);return (PC[0]+rc*c,PC[1]+rc*sn),(-sn,c),(c,sn),YT
FC=[frc(a0+(2*math.pi-2*a0)*k/48,PR-7) for k in range(49)]
sweep('nr','steel',BAR,FC);sweep('nr','glowC',LED,FC,closed=False)
lathe('st','gun',PC[0],PC[1],[(4.6,0),(4.6,.6),(3.6,.8),(3.2,1.2),(3.0,YT-6),(3.6,YT-4.2),(5.4,YT-2.6),(7.2,YT-1.35),(0,YT-1.35)],32)
lathe('st','glowC',PC[0],PC[1],[(3.03,6),(3.03,6.4),(0,6.4)],32)
lathe('st','glowC',PC[0],PC[1],[(3.03,12),(3.03,12.4),(0,12.4)],32)
# ---- supports ----
def ygb(s):return yat(s)-2.0
def cap_top(f,s,u,dt):
    # point on the underside of the girder (set 5 cm in) at tangent offset dt and lateral u
    (cx,cz),T,N,_=f;y=ygb(min(max(s+dt,0),SE))+.05
    return Vector((cx+N[0]*u+T[0]*dt,y,cz+N[1]*u+T[1]*dt))
def rrect(cx,cz,T,N,ht,hn,y,rr=.45,n=3):
    # rounded rectangle (half sizes ht along T, hn along N) at height y
    P=[]
    for qx,qz,a0_ in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        ox,oz=qx*(ht-rr),qz*(hn-rr)
        for k in range(n+1):
            a=math.radians(a0_+90*k/n);px,pz=ox+rr*math.cos(a),oz+rr*math.sin(a)
            P.append((cx+T[0]*px+N[0]*pz,y,cz+T[1]*px+N[1]*pz))
    return P
def column(cx,cz,T,N,y0,y1,b0,b1,m='gun'):
    # tapered rounded column from (b0) at y0 to (b1) at y1 (half sizes along T, N), closed
    bm=bm_for('st',m);A=[bm.verts.new(Vector(p)) for p in rrect(cx,cz,T,N,b0[0],b0[1],y0)];B=[bm.verts.new(Vector(p)) for p in rrect(cx,cz,T,N,b1[0],b1[1],y1)];n=len(A)
    for i in range(n):bm.faces.new([A[i],B[i],B[(i+1)%n],A[(i+1)%n]])
    bm.faces.new(list(reversed(A)));bm.faces.new(B)
def footing(cx,cz,T,N,h,w,m='panel'):
    solid('st',m,[(cx+T[0]*a+N[0]*b,y,cz+T[1]*a+N[1]*b) for a in (-w,w) for b in (-w,w) for y in (0,h)]+[(cx+T[0]*a*.8+N[0]*b*.8,h+.25,cz+T[1]*a*.8+N[1]*b*.8) for a in (-w,w) for b in (-w,w)])
def tilted_block(f,s,u0,u1,ht,depth,bot_u0,bot_u1,m):
    # block under the girder: top follows the girder underside along the tangent, bottom flat at the lowest top minus depth
    tops=[cap_top(f,s,u,dt) for u in (u0,u1) for dt in (-ht,ht)];yb=min(p.y for p in tops)-depth
    (cx,cz),T,N,_=f;bots=[Vector((cx+N[0]*u+T[0]*dt,yb,cz+N[1]*u+T[1]*dt)) for u in (bot_u0,bot_u1) for dt in (-ht,ht)]
    solid('st',m,[tuple(p) for p in tops+bots]);return yb
SUP=[]
for k in range(3,21):
    th=k*math.pi/8;s=th*R
    if 5.5<th<6.2:continue  # the approach lane runs under here
    SUP.append((s,'bent' if th>=2*math.pi-.01 else 'pier'))
SUP+=[(LH+12,'bent'),(LH+30,'pier')]
for s,kind in SUP:
    f=fr(s);(cx,cz),T,N,_=f
    if kind=='pier':
        if ygb(s)<1.6:continue
        hc=min(1.8,ygb(s)*.45);yb=tilted_block(f,s,-4.3,4.3,1.3,hc,-2.0,2.0,'steel')
        column(cx,cz,T,N,0,yb+.1,(1.35,2.1),(1.05,1.7));footing(cx,cz,T,N,.45,2.6)
        # a glowing band round the column
        yb2=min(yb-.8,6.0)
        if yb2>1.5:column(cx,cz,T,N,yb2,yb2+.35,(1.08,1.73),(1.08,1.73),'glowC')
    else:
        yb=tilted_block(f,s,-13.4,13.4,1.3,2.2,-12.6,12.6,'steel')
        for u in (-12,12):
            lx,lz=cx+N[0]*u,cz+N[1]*u;column(lx,lz,T,N,0,yb+.1,(1.3,1.3),(1.1,1.1));footing(lx,lz,T,N,.45,1.9)
            column(lx,lz,T,N,yb-1.2,yb-.85,(1.13,1.13),(1.13,1.13),'glowC')
# ---- lamp posts on the outer barrier ----
def post(px,pz,yb,T):
    column(px,pz,T,(-T[1],T[0]),yb-.05,yb+4.6,(.1,.1),(.08,.08),'gun')
    hx,hz=T;solid('st','gun',[(px+hx*a+(-hz)*b,y,pz+hz*a+hx*b) for a in (-.55,.55) for b in (-.2,.2) for y in (yb+4.5,yb+4.75)])
    solid('st','glowW',[(px+hx*a+(-hz)*b,y,pz+hz*a+hx*b) for a in (-.45,.45) for b in (-.14,.14) for y in (yb+4.47,yb+4.52)])
for s in np.arange(22,SE,15.0):
    f=fr(float(s));p=P3(f,6.87,1.35);post(p.x,p.z,p.y,f[1])
for k in range(1,8):
    a=a0+(2*math.pi-2*a0)*k/8;f=frc(a,PR-7);p=P3(f,6.87,1.35);post(p.x,p.z,p.y,f[1])
# ---- central control tower ----
lathe('st','gun',0,0,[(9.5,0),(9.5,1.0),(8.2,1.5),(6.4,2.2),(6.4,30),(7.6,31),(7.6,34),(11,36),(11,39.2),(8.5,40.6),(4.2,42),(3.2,46),(1.4,47),(0,47.3)],32)
lathe('st','glowW',0,0,[(11.04,36.9),(11.04,38.1),(0,38.1)],32)
lathe('st','steel',0,0,[(.5,47),(.32,60),(0,60)],12)
lathe('st','glowR',0,0,[(.01,59.6),(.7,60.3),(.01,61)],12)
for y in (9,16,23):
    lathe('st','glowC',0,0,[(6.62,y),(6.62,y+.5),(0,y+.5)],32)
for k in range(8):
    a=k/8*2*math.pi+math.pi/8;c,sn=math.cos(a),math.sin(a);T=(-sn,c);N=(c,sn)
    pts=[(N[0]*r+T[0]*w,y,N[1]*r+T[1]*w) for r in (6.2,8.6) for w in (-.28,.28) for y in (2.4,29.4)]
    solid('st','panel',pts)
    solid('st','glowC',[(N[0]*r+T[0]*w,y,N[1]*r+T[1]*w) for r in (8.55,8.68) for w in (-.1,.1) for y in (4,28)])
# ---- approach lane on the floor: chevrons and edge lines, two entry pylons ----
for z in (-36,-28,-20,-12,-4):
    for sg in (-1,1):quad_up('nr','glowA',[(34,z+2.2),(34+sg*4.2,z-.8),(34+sg*4.2,z-2.0),(34,z+1.0)],.012)
for x in (27.4,40.6):quad_up('nr','glowC',[(x-.12,-41),(x+.12,-41),(x+.12,0),(x-.12,0)],.012)
for x in (24.6,43.4):
    solid('st','gun',[(x+a,y,-38+b) for a in (-.7,.7) for b in (-.7,.7) for y in (0,7)])
    solid('st','glowA',[(x+a,y,-38+b) for a in (-.74,.74) for b in (-.74,.74) for y in (5.6,6.1)])
    solid('st','steel',[(x+a,y,-38+b) for a in (-1.0,1.0) for b in (-1.0,1.0) for y in (0,.4)])
# ---- finish: link, smooth by angle, export ----
out={};SC=96
for (g,m),bm in OBJ.items():
    me=bpy.data.meshes.new(g+'_'+m);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(g+'_'+m,me);S.collection.objects.link(o)
    me.shade_smooth()
    try:me.set_sharp_from_angle(angle=math.radians(30))
    except Exception as e:print('sharp',e)
    me.calc_loop_triangles();cn=me.corner_normals;V={};Pp=[];Nn=[];I=[]
    for t in me.loop_triangles:
        for li,vi in zip(t.loops,t.vertices):
            co=me.vertices[vi].co;nn=cn[li].vector
            q=(round((co.x+OX)*32767/SC),round(co.y*32767/SC),round(co.z*32767/SC),round(nn.x*127),round(nn.y*127),round(nn.z*127))
            k=V.get(q)
            if k is None:k=V[q]=len(V);Pp.extend(q[:3]);Nn.extend(q[3:])
            I.append(k)
    nv=len(V);idx=np.array(I,dtype=np.uint16 if nv<65536 else np.uint32)
    out[g+'_'+m]={'m':m,'p':base64.b64encode(np.array(Pp,dtype=np.int16).tobytes()).decode(),'n':base64.b64encode(np.array(Nn,dtype=np.int8).tobytes()).decode(),
                  'i':base64.b64encode(idx.tobytes()).decode(),'w':4 if nv>=65536 else 2,'s':SC}
    print(g,m,'verts',nv,'tris',len(I)//3)
# ---- exact deck colliders: short rotated boxes along the path (top = the lower end, so a car rolls up smoothly) ----
col=[];st=.5;s=0.0
while s<SE-1e-6:
    s1=min(s+st,SE);f=fr((s+s1)/2);(cx,cz),T,N,_=f;top=min(yat(s),yat(s1));yb=yat((s+s1)/2)-2.0
    col.append([round(cx+OX,3),round(cz,3),round(math.atan2(T[0],T[1]),5),7.0,round((s1-s)/2*41/34+.01,3),round(top,3),0 if yb<1 else round(yb,3)])
    s=s1
# barriers along both edges: full height (the higher end), from the deck down
BW=(6.36+7.0)/2;BH=(7.0-6.36)/2;s=0.0
while s<SE+1.61-1e-6:
    s1=min(s+st,SE+1.61);f=fr((s+s1)/2);(cx,cz),T,N,_=f;hi=max(yat(s),yat(s1))+1.35;lo=min(yat(s),yat(s1))-.02
    for sg in (1,-1):
        bx,bz=cx+N[0]*BW*sg,cz+N[1]*BW*sg;r_=R+BW*sg if s<=LH else R
        col.append([round(bx+OX,3),round(bz,3),round(math.atan2(T[0],T[1]),5),round(BH,3),round((s1-s)/2*(R+BW)/R+.01,3),round(hi,3),0 if lo<1 else round(lo,3)])
    s=s1
# lookout deck ring barrier
n=48
for k in range(n):
    a_=a0+(2*math.pi-2*a0)*(k+.5)/n;da=(2*math.pi-2*a0)/n;rc=PR-7+BW;c_,s_=math.cos(a_),math.sin(a_)
    col.append([round(PC[0]+rc*c_+OX,3),round(PC[1]+rc*s_,3),round(math.atan2(-s_,c_),5),round(BH,3),round(rc*da/2+.02,3),round(YT+1.35,3),round(YT-.02,3)])
# lookout deck: strips inside the circle (+ the tab)
for k in range(16):
    z0=PC[1]-PR+k*2;z1=z0+2;dz=max(abs(z0-PC[1]),abs(z1-PC[1]));hc=math.sqrt(max(0,PR*PR-dz*dz))
    if hc<1:continue
    x0,x1=PC[0]-hc,PC[0]+hc
    if z0>=R-7-1e-6 and z1<=R+7+1e-6:x1=-LS
    col.append([round((x0+x1)/2+OX,3),round((z0+z1)/2,3),0,round((x1-x0)/2,3),1.0,round(YT,3),round(YT-1.4,3)])
json.dump({'mesh':out,'col':col},open(os.path.join(D,'ramp.json'),'w'))
print('size',os.path.getsize(os.path.join(D,'ramp.json')),'cols',len(col),'H',YT,'grade',GR)
