# Cyberpunk showroom kit for Blender (bpy / bmesh). Everything is authored in game coordinates (x, y up, z) and metres;
# the front of every building faces -z (towards the walkway). One bmesh per building, material per face (MATS).
# Finish: sharp edges split, triangulated, ambient occlusion baked by Cycles into vertex colours, raw buffers written
# for tools/showroom-blender/pack.mjs (meshoptimizer + deflate) -> src/09aa-sh-data.js.
import bpy,bmesh,math,random,json,os,contextlib,struct
import numpy as np
from mathutils import Vector,Matrix
PI=math.pi;TAU=2*PI
D=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(D,'out');os.makedirs(OUT,exist_ok=True)
MATS=['gun','steel','dark','brass','red','panel','blue','conc','glowC','glowA','glowR','glowW','glowG','glowM','glowP','glass','win','sign','holo','chrome','asph','paintW','paintY','curb','tar','leaf','grass','room','inW','inF','inC','inA','inB','inS']
MI={m:i for i,m in enumerate(MATS)}
GLOW={m for m in MATS if m.startswith('glow')}|{'sign','holo'}
UVM={'win','sign','holo','asph','curb','tar','room'}
def XF(at=(0,0,0),ry=0.0,rx=0.0,rz=0.0,s=None):
    M=Matrix.Translation(Vector(at))
    if ry:M=M@Matrix.Rotation(ry,4,'Y')
    if rx:M=M@Matrix.Rotation(rx,4,'X')
    if rz:M=M@Matrix.Rotation(rz,4,'Z')
    if s is not None:M=M@Matrix.Diagonal((s[0],s[1],s[2],1.0))
    return M
# ---------------- neon sign atlas (drawn by the game from this table, 2048 x 2048) ----------------
# kind: v = vertical blade (stacked characters), h = horizontal board, ad = poster (title + small line + shape), ring = round badge
SIGNS={}
def _sg(id,kind,lines,fg,bg,w,h,acc=None):SIGNS[id]=dict(id=id,k=kind,t=lines,fg=fg,bg=bg,w=w,h=h,a=acc or fg)
for a in [
 ('chg_v','v',['충','전','소'],'#6ff3ff','#04121c',96,384),('chg_h','h',['CHARGE 24H','에너지 충전'],'#ffb648','#140a02',512,128),
 ('volt','h',['VOLT⚡','전력 무제한'],'#7dff9a','#031408',384,128),('price','ad',['₩ 0.9 /kWh','FAST · 급속'],'#ff4fd8','#16031a',256,128,'#6ff3ff'),
 ('hab_v1','v',['주','거','구','역'],'#ff4fd8','#18031a',96,448),('hab_v2','v',['夜','市'],'#ffb648','#170b02',96,224),('hab_v3','v',['호','텔'],'#6ff3ff','#03121a',96,224),
 ('hab_h1','h',['NEON HEIGHTS','네온 하이츠'],'#6ff3ff','#03101a',512,128),('noodle','h',['라멘 · 우동','OPEN'],'#ff6a3a','#1a0702',384,128,'#ffe34a'),
 ('ad_robo','ad',['ROBO·FIT','관절 오일 신제품'],'#ffffff','#5a0b6e',256,384,'#ff4fd8'),('ad_drink','ad',['ZAP!','에너지 드링크'],'#111111','#ffe34a',256,384,'#ff3a3a'),
 ('ad_eye','ad',['電脳','CYBER-EYE 9'],'#6ff3ff','#04203a',256,384,'#ffffff'),('ad_car','ad',['HYPER RUN','변신 차량 할부'],'#ffb648','#2a0710',384,256,'#6ff3ff'),
 ('maint','h',['MECH SERVICE','로봇 정비'],'#ffb648','#170b02',512,128),('maint_v','v',['정','비'],'#6ff3ff','#03121a',96,224),
 ('core','h',['REACTOR-01','발전 코어'],'#6ff3ff','#031018',512,128),('warn','h',['⚠ 고전압','HIGH VOLTAGE'],'#ff4a3a','#180303',384,128),
 ('comm','v',['通','信'],'#ff4fd8','#16031a',96,224),('comm_h','h',['SKYLINK','통신망'],'#6ff3ff','#03101a',384,128),
 ('gate','h',['GATE 07','관문'],'#6ff3ff','#031018',384,128),('gate2','h',['WELCOME','어서 오세요'],'#ffb648','#160a02',512,128),
 ('pipe','h',['CONDUIT-3','에너지 도관'],'#7dff9a','#031408',384,128),('road','h',['HWY 7 ▶','고속도로'],'#ffffff','#0a4a2a',512,128,'#7dff9a'),
 ('exit','h',['EXIT ◀ 출구','시청 2km'],'#ffffff','#0a3a6a',384,128,'#6ff3ff'),('guard','h',['SECURITY','경비 구역'],'#ff4a3a','#180303',384,128),
 ('guard_v','v',['경','비'],'#ff4a3a','#180303',96,224),('dome','h',['DOME HALL','돔 회관'],'#ffb648','#160a02',512,128),
 ('fab','h',['FAB-07','조립 공장'],'#ffb648','#170b02',384,128),('fab_v','v',['工','場'],'#ff4fd8','#16031a',96,224),
 ('metro','h',['METRO ● 3','수송 플랫폼'],'#ffffff','#0a2a5a',512,128,'#6ff3ff'),('metro_v','v',['역'],'#6ff3ff','#03121a',96,128),
 ('hall','h',['CIVIC CENTER','거대 시청'],'#fff2d6','#10141c',512,128,'#ffb648'),('hall_v','v',['市','廳'],'#ffb648','#160a02',96,224),
 ('holo1','ad',['ONE CITY','하나의 도시'],'#6ff3ff','#00000000',256,384,'#ff4fd8'),('holo2','ad',['新','네온 라이프'],'#ff4fd8','#00000000',256,384,'#6ff3ff'),
 ('holo3','ad',['TRANSFORM','지금 변신하세요'],'#ffb648','#00000000',256,384,'#6ff3ff'),
 ('pad','h',['PAD 3','착륙장'],'#ffb648','#160a02',384,128),('cool','h',['COOLING','냉각탑'],'#6ff3ff','#031018',384,128),
 ('arms','h',['ARMS · 무기','CANNON BLADE'],'#ff4a3a','#180303',512,128,'#ffb648'),('arms_v','v',['武','器'],'#ff4a3a','#180303',96,224),
 ('data','h',['DATA CORE','데이터 센터'],'#7dff9a','#031408',512,128),('data_v','v',['데','이','터'],'#7dff9a','#031408',96,320),
 ('plasma','h',['PLASMA','발전기'],'#a86bff','#0e0418',384,128),('plaza','h',['FOUNTAIN SQ','분수 광장'],'#6ff3ff','#031018',512,128),
 ('bridge','h',['SKY BRIDGE','현수교'],'#fff2d6','#10141c',384,128,'#6ff3ff'),('depot','h',['CARGO DEPOT','보급 창고'],'#ffb648','#170b02',512,128),
 ('depot_v','v',['倉','庫'],'#ffb648','#170b02',96,224),('cargo1','h',['NEO-LOG'],'#ffffff','#00000000',256,64),('cargo2','h',['광속택배'],'#ffffff','#00000000',256,64),
 ('bar','v',['B','A','R'],'#ff4fd8','#16031a',96,320),('open','h',['OPEN 24'],'#7dff9a','#031408',256,96),('kr1','v',['전','자'],'#6ff3ff','#03121a',96,224),
 ('kr2','v',['약','국'],'#7dff9a','#031408',96,224),('kr3','v',['노','래','방'],'#ffb648','#160a02',96,320),('arrow','h',['▶▶▶'],'#ffb648','#00000000',256,64),
]:_sg(*a)
def _pack():
    # shelf packing, tallest first, 4 px gutter
    W=2048;x=y=sh=0;L=sorted(SIGNS.values(),key=lambda s:(-s['h'],-s['w']))
    for s in L:
        if x+s['w']+4>W:x=0;y+=sh+4;sh=0
        s['r']=[x,y,s['w'],s['h']];x+=s['w']+4;sh=max(sh,s['h'])
    assert y+sh<=2048,'atlas full'
_pack()
def sign_uv(id):
    x,y,w,h=SIGNS[id]['r'];return (x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048
# ---------------- builder ----------------
CONT_H=2.595
class Bld:
    def __init__(s,name):
        s.name=name;s.bm=bmesh.new();s.uvl=s.bm.loops.layers.uv.new('uv');s.M=Matrix.Identity(4);s.st=[];s.movers=[];s.meta={};s.pivot=[0,0,0]
    @contextlib.contextmanager
    def at(s,at=(0,0,0),ry=0.0,rx=0.0,rz=0.0,sc=None):
        s.st.append(s.M);s.M=s.M@XF(at,ry,rx,rz,sc)
        try:yield
        finally:s.M=s.st.pop()
    def mover(s,name,pivot=(0,0,0)):
        c=Bld(name);c.pivot=[float(v) for v in pivot];s.movers.append(c);return c
    def _f(s,vs,m):
        f=s.bm.faces.new(vs);f.material_index=MI[m];return f
    def _orient(s,fs,inside):
        # flip faces whose normal points towards the reference point/function (for open surfaces)
        for f in fs:
            f.normal_update();c=f.calc_center_median();r=inside(c)
            if f.normal.dot(c-r)<0:f.normal_flip()
    # ---- primitives ----
    def box(s,m,w,h,d,x=0,y=0,z=0,ry=0,rx=0,rz=0,bev=None,side=None,top=None,G=5.0,bot=True):
        L=s.M@XF((x,y,z),ry,rx,rz);nx=max(1,math.ceil(w/G));ny=max(1,math.ceil(h/G));nz=max(1,math.ceil(d/G));V={};bm=s.bm
        def v(i,j,k):
            q=V.get((i,j,k))
            if q is None:q=V[(i,j,k)]=bm.verts.new(L@Vector(((i/nx-.5)*w,(j/ny-.5)*h,(k/nz-.5)*d)))
            return q
        ms=side or m;mt=top or m;F=[]
        for i in (0,nx):
            for j in range(ny):
                for k in range(nz):F.append(s._f((v(i,j,k),v(i,j+1,k),v(i,j+1,k+1),v(i,j,k+1)),ms))
        for j in ((0,ny) if bot else (ny,)):
            for i in range(nx):
                for k in range(nz):F.append(s._f((v(i,j,k),v(i+1,j,k),v(i+1,j,k+1),v(i,j,k+1)),mt))
        for k in (0,nz):
            for i in range(nx):
                for j in range(ny):F.append(s._f((v(i,j,k),v(i+1,j,k),v(i+1,j+1,k),v(i,j+1,k)),ms))
        c=L@Vector((0,0,0));s._orient(F,lambda p:c)
        if bev is None:bev=min(.22,min(w,h,d)*.1) if min(w,h,d)>=.9 and m not in GLOW else 0
        if bev>0 and bot:
            es=[e for f in F for e in f.edges if len(e.link_faces)==2 and e.link_faces[0].normal.dot(e.link_faces[1].normal)<.5]
            bmesh.ops.bevel(bm,geom=list(set(es)),offset=bev,offset_type='OFFSET',segments=1,profile=.5,affect='EDGES',clamp_overlap=True)
        return F
    def lathe(s,m,prof,x=0,y=0,z=0,ry=0,rx=0,rz=0,seg=24,arc=TAU,caps=True,cap_m=None,a0=0.0,inv=False,cen=None):
        # profile [(r,y)] bottom to top revolved round local y; arc < TAU leaves an open sector
        L=s.M@XF((x,y,z),ry,rx,rz);full=arc>=TAU-1e-6;n=seg if full else seg+1;bm=s.bm;R=[]
        for i in range(n):
            a=a0+arc*i/seg;ca,sa=math.cos(a),math.sin(a)
            R.append([bm.verts.new(L@Vector((r*ca,yy,r*sa))) if r>1e-5 else None for r,yy in prof])
        F=[];P=len(prof);L3=L.to_3x3()
        tip={}
        def tv(j):
            if j not in tip:tip[j]=bm.verts.new(L@Vector((0,prof[j][1],0)))
            return tip[j]
        for i in range(seg):
            A,B=R[i],R[(i+1)%n];am=a0+arc*(i+.5)/seg
            for j in range(P-1):
                q=[A[j] or tv(j),A[j+1] or tv(j+1),B[j+1] or tv(j+1),B[j] or tv(j)];qq=[]
                for v in q:
                    if v not in qq:qq.append(v)
                if len(qq)<3:continue
                f=s._f(qq,m);f.normal_update();F.append(f)
                # outward = the profile segment turned clockwise in (r, y): profiles run bottom to top round the solid
                dr=prof[j+1][0]-prof[j][0];dy=prof[j+1][1]-prof[j][1]
                if f.normal.dot(L3@Vector((dy*math.cos(am),-dr,dy*math.sin(am))))<0:f.normal_flip()
        if cen and not full and caps:
            for i,sg in ((0,-1),(seg,1)):
                f=s._f([v for v in R[i] if v],cap_m or m);f.normal_update();a=a0+arc*i/seg
                t=L.to_3x3()@Vector((-math.sin(a)*sg,0,math.cos(a)*sg))
                if f.normal.dot(t)<0:f.normal_flip()
                F.append(f)
        if inv:
            for f in F:f.normal_flip()
        if caps and full:
            for j,sg in ((0,-1),(P-1,1)):
                if prof[j][0]>1e-5:
                    f=s._f([R[i][j] for i in range(seg)],cap_m or m);f.normal_update()
                    if f.normal.dot(L.to_3x3()@Vector((0,sg,0)))<0:f.normal_flip()
                    F.append(f)
        return F
    def rsolid(s,m,prof,x=0,y=0,z=0,ry=0,rx=0,rz=0,seg=24,arc=TAU,a0=0.0):
        # closed (r,y) cross-section revolved round local y, faces pointing out of the section; ends capped when arc < TAU
        L=s.M@XF((x,y,z),ry,rx,rz);L3=L.to_3x3();full=arc>=TAU-1e-6;n=seg if full else seg+1;P=len(prof);bm=s.bm
        A2=sum(prof[j][0]*prof[(j+1)%P][1]-prof[(j+1)%P][0]*prof[j][1] for j in range(P));sg=1 if A2>0 else -1
        R=[[bm.verts.new(L@Vector((r*math.cos(a0+arc*i/seg),yy,r*math.sin(a0+arc*i/seg)))) for r,yy in prof] for i in range(n)];F=[]
        for i in range(seg):
            A,B=R[i],R[(i+1)%n];am=a0+arc*(i+.5)/seg
            for j in range(P):
                j2=(j+1)%P;dr=prof[j2][0]-prof[j][0];dy=prof[j2][1]-prof[j][1];nr,ny=dy*sg,-dr*sg
                f=s._f((A[j],A[j2],B[j2],B[j]),m);f.normal_update()
                if f.normal.dot(L3@Vector((nr*math.cos(am),ny,nr*math.sin(am))))<0:f.normal_flip()
                F.append(f)
        if not full:
            for i,sgn in ((0,-1),(seg,1)):
                f=s._f(R[i],m);f.normal_update();a=a0+arc*i/seg
                if f.normal.dot(L3@Vector((-math.sin(a)*sgn,0,math.cos(a)*sgn)))<0:f.normal_flip()
                F.append(f)
        return F
    def dish(s,m,r,x=0,y=0,z=0,ry=0,rx=0,rz=0,depth=None,seg=20):
        # parabolic dish facing local +y, with thickness
        d=depth if depth is not None else r*.28;N=5;bot=[(max(.02,r*k/N),d*(k/N)**2) for k in range(N+1)];top=[(rr,yy+.14) for rr,yy in reversed(bot)]
        return s.rsolid(m,bot+top,x,y,z,ry,rx,rz,seg)
    def cyl(s,m,rt,rb,h,x=0,y=0,z=0,ry=0,rx=0,rz=0,seg=16,caps=True,cap_m=None,G=5.0,arc=TAU,a0=0.0,inv=False):
        n=max(1,math.ceil(h/G));prof=[(rb+(rt-rb)*j/n,(j/n-.5)*h) for j in range(n+1)]
        return s.lathe(m,prof,x,y,z,ry,rx,rz,seg,arc,caps,cap_m,a0,inv)
    def torus(s,m,R,r,x=0,y=0,z=0,ry=0,rx=0,rz=0,seg=32,sides=8,arc=TAU,caps=True,a0=0.0):
        # ring lying in the local xz plane (axis local y); rx=PI/2 stands it up facing local z
        L=s.M@XF((x,y,z),ry,rx,rz);full=arc>=TAU-1e-6;n=seg if full else seg+1;bm=s.bm;Rg=[]
        for i in range(n):
            a=a0+arc*i/seg;ca,sa=math.cos(a),math.sin(a)
            Rg.append([bm.verts.new(L@Vector(((R+r*math.cos(b))*ca,r*math.sin(b),(R+r*math.cos(b))*sa))) for b in (TAU*j/sides for j in range(sides))])
        F=[]
        for i in range(seg):
            A,B=Rg[i],Rg[(i+1)%n]
            for j in range(sides):F.append(s._f((A[j],A[(j+1)%sides],B[(j+1)%sides],B[j]),m))
        Li=L.inverted()
        def ins(p):
            lp=Li@p;k=math.hypot(lp.x,lp.z) or 1;return L@Vector((lp.x/k*R,0,lp.z/k*R))
        s._orient(F,ins)
        if not full and caps:
            for A,sg in ((Rg[0],-1),(Rg[-1],1)):
                f=s._f(A,m);f.normal_update();F.append(f)
                a=a0 if sg<0 else a0+arc;t=L.to_3x3()@Vector((-math.sin(a)*sg,0,math.cos(a)*sg))
                if f.normal.dot(t)<0:f.normal_flip()
        return F
    def tube(s,m,pts,r,sides=8,caps=True,closed=False):
        # circular section swept along a polyline (pipes, cables, rails, neon tubes); parallel transport frames
        P=[s.M@Vector(p) for p in pts];n=len(P);bm=s.bm
        if n<2:return []
        T=[]
        for i in range(n):
            if closed:t=(P[(i+1)%n]-P[i-1])
            elif i==0:t=P[1]-P[0]
            elif i==n-1:t=P[-1]-P[-2]
            else:t=(P[i+1]-P[i]).normalized()+(P[i]-P[i-1]).normalized()
            T.append(t.normalized())
        u=T[0].cross(Vector((0,1,0)))
        if u.length<1e-3:u=T[0].cross(Vector((1,0,0)))
        u.normalize();Rg=[]
        for i in range(n):
            if i:
                u=u-T[i]*u.dot(T[i])
                if u.length<1e-6:u=T[i].orthogonal()
                u.normalize()
            w=T[i].cross(u)
            Rg.append([bm.verts.new(P[i]+u*math.cos(b_)*r+w*math.sin(b_)*r) for b_ in (TAU*j/sides for j in range(sides))])
        F=[];segs=n if closed else n-1
        for i in range(segs):
            A,B=Rg[i],Rg[(i+1)%n]
            for j in range(sides):F.append(s._f((A[j],A[(j+1)%sides],B[(j+1)%sides],B[j]),m))
        def ins(p):
            # nearest point on the polyline
            best=None;bd=1e18
            for i in range(segs):
                a=P[i];b=P[(i+1)%n];ab=b-a;t=max(0,min(1,(p-a).dot(ab)/max(ab.length_squared,1e-12)));q=a+ab*t;d=(p-q).length_squared
                if d<bd:bd=d;best=q
            return best
        s._orient(F,ins)
        if caps and not closed:
            for A,t in ((Rg[0],-T[0]),(Rg[-1],T[-1])):
                f=s._f(A,m);f.normal_update()
                if f.normal.dot(t)<0:f.normal_flip()
                F.append(f)
        return F
    def beam(s,m,p0,p1,w,h=None,up=(0,1,0),bev=0):
        # box from p0 to p1 (local coords), w wide, h tall
        h=h or w;a=Vector(p0);b=Vector(p1);d=b-a;L_=d.length
        if L_<1e-6:return []
        f=d/L_;u=Vector(up)
        if abs(f.dot(u))>.99:u=Vector((1,0,0))
        x=u.cross(f).normalized();y=f.cross(x)
        R=Matrix(((x[0],y[0],f[0]),(x[1],y[1],f[1]),(x[2],y[2],f[2]))).to_4x4();c=(a+b)/2
        s.st.append(s.M);s.M=s.M@Matrix.Translation(c)@R
        try:F=s.box(m,w,h,L_,bev=bev)
        finally:s.M=s.st.pop()
        return F
    def prism(s,m,pts,y0,y1,x=0,y=0,z=0,ry=0,top=None,side=None):
        # polygon [(x,z)] extruded from y0 to y1
        L=s.M@XF((x,y,z),ry);bm=s.bm;B=[bm.verts.new(L@Vector((px,y0,pz))) for px,pz in pts];T=[bm.verts.new(L@Vector((px,y1,pz))) for px,pz in pts];n=len(pts);F=[]
        F.append(s._f(B,top or m));F.append(s._f(T,top or m))
        for i in range(n):F.append(s._f((B[i],B[(i+1)%n],T[(i+1)%n],T[i]),side or m))
        bmesh.ops.recalc_face_normals(bm,faces=F);return F
    def hull(s,m,pts):
        tmp=bmesh.new();V=[tmp.verts.new(s.M@Vector(p)) for p in pts];bmesh.ops.convex_hull(tmp,input=V)
        for v in [v for v in tmp.verts if not v.link_faces]:tmp.verts.remove(v)
        mp={};F=[]
        for v in tmp.verts:mp[v]=s.bm.verts.new(v.co)
        for f in tmp.faces:F.append(s._f([mp[v] for v in f.verts],m))
        tmp.free();bmesh.ops.recalc_face_normals(s.bm,faces=F);return F
    def quad(s,m,w,h,x=0,y=0,z=0,ry=0,rx=0,rz=0,uv=None,two=False):
        # flat rectangle facing local -z (towards a viewer in front of a building), centred
        L=s.M@XF((x,y,z),ry,rx,rz);bm=s.bm
        P=[L@Vector((w/2,-h/2,0)),L@Vector((-w/2,-h/2,0)),L@Vector((-w/2,h/2,0)),L@Vector((w/2,h/2,0))]
        out=[]
        for back in ((False,True) if two else (False,)):
            vs=[bm.verts.new(p) for p in P];f=s._f(vs if not back else vs[::-1],m);f.normal_update()
            if uv:
                u0,v0,u1,v1=uv;cs=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)] if not back else [(u1,v1),(u0,v1),(u0,v0),(u1,v0)]
                for lp,c in zip(f.loops,cs):lp[s.uvl].uv=c
            out.append(f)
        return out
    # ---- composites ----
    def sign(s,id,h,x=0,y=0,z=0,ry=0,frame='dark',neon=None,depth=.3,two=False,m='sign'):
        # neon sign: backing box, glowing face just in front, optional neon tube frame; local -z is its face
        S=SIGNS[id];w=h*S['w']/S['h']
        with s.at((x,y,z),ry):
            if frame:s.box(frame,w+.3,h+.3,depth,0,0,depth/2+.02,bev=0)
            s.quad(m,w,h,0,0,-.01,uv=sign_uv(id))
            if two:
                with s.at((0,0,depth+.04),PI):s.quad(m,w,h,0,0,-.01,uv=sign_uv(id))
            if neon:
                r=.07;e=.1
                s.tube(neon,[(-w/2-e,-h/2-e,-.05),(w/2+e,-h/2-e,-.05),(w/2+e,h/2+e,-.05),(-w/2-e,h/2+e,-.05)],r,6,caps=False,closed=True)
        return w
    def blade(s,id,h,x,y,z,ry=0,out=1.6,neon=None):
        # vertical blade sign standing out from a wall (wall plane at local z=0, sign along -z), two faces, bracket arms into the wall
        S=SIGNS[id];w=h*S['w']/S['h'];t=.35
        with s.at((x,y,z),ry):
            cz=-(out+w/2)
            s.box('dark',t,h+.4,w+.3,0,0,cz,bev=0)
            uv=sign_uv(id)
            s.quad('sign',w,h,t/2+.02,0,cz,ry=-PI/2,uv=uv);s.quad('sign',w,h,-t/2-.02,0,cz,ry=PI/2,uv=uv)
            for yy in (h/2-.4,-h/2+.4):s.beam('steel',(0,yy,.15),(0,yy,cz+w/2+.15),.22)
            if neon:
                for xx in (t/2+.08,-t/2-.08):s.tube(neon,[(xx,-h/2-.1,cz-w/2-.1),(xx,-h/2-.1,cz+w/2+.1),(xx,h/2+.1,cz+w/2+.1),(xx,h/2+.1,cz-w/2-.1)],.06,6,caps=False,closed=True)
        return w
    def plates(s,w,h,x,y,z,ry=0,m='panel',m2='steel',seed=0,minp=2.2,gap=.12,t=.12,vent=.12,glow=None):
        # raised armour plates over a rectangular wall region (local wall plane z=0, plates stand out to -z); never overlap each other
        rnd=random.Random(seed);R=[]
        def split(x0,y0,ww,hh,dep):
            if dep>4 or ww<minp*2 or hh<minp*2 or rnd.random()<.18*dep:R.append((x0,y0,ww,hh));return
            if ww>hh:c=ww*(.3+rnd.random()*.4);split(x0,y0,c,hh,dep+1);split(x0+c,y0,ww-c,hh,dep+1)
            else:c=hh*(.3+rnd.random()*.4);split(x0,y0,ww,c,dep+1);split(x0,y0+c,ww,hh-c,dep+1)
        split(-w/2,-h/2,w,h,0)
        with s.at((x,y,z),ry):
            for (x0,y0,ww,hh) in R:
                r=rnd.random();cx=x0+ww/2;cy=y0+hh/2;pw=ww-gap*2;ph=hh-gap*2
                if pw<.3 or ph<.3:continue
                if r<vent and pw>1.2 and ph>1.2:
                    s.box('dark',pw,ph,t,cx,cy,-t/2+.03,bev=0)
                    n=int(ph/.35)
                    for k in range(n):s.box(m2,pw-.2,.08,.12,cx,cy-ph/2+.25+k*(ph-.5)/max(1,n-1),-t-.02,bev=0)
                elif glow and r<vent+.06:
                    s.box(m,pw,ph,t,cx,cy,-t/2+.03,bev=0);s.box(glow,pw*.7,.14,.06,cx,cy,-t-.02,bev=0)
                else:
                    tt=t*(1+rnd.random()*.8);s.box(m if r<.75 else m2,pw,ph,tt,cx,cy,-tt/2+.03,bev=min(.06,tt*.4))
    def _gside(s,ax,az,bx,bz,y0,y1,ox,oz,floor,pane,fin,fm,fo,ft,u0,v0):
        bm=s.bm;L=math.hypot(bx-ax,bz-az)
        if L<.05:return
        nc=max(1,round(L/pane));nv=(y1-y0)/floor
        P=[(ax,y0,az),(bx,y0,bz),(bx,y1,bz),(ax,y1,az)];UV=[(u0,v0),(u0+nc,v0),(u0+nc,v0+nv),(u0,v0+nv)]
        vs=[bm.verts.new(s.M@Vector(p)) for p in P];f=s._f(vs,'room');f.normal_update()
        if f.normal.dot(s.M.to_3x3()@Vector((ox,0,oz)))<0:f.normal_flip()
        for lp in f.loops:lp[s.uvl].uv=UV[vs.index(lp.vert)]
        if fin and nc>fin:
            ang=math.atan2(-(bz-az),bx-ax)
            for k in range(fin,nc,fin):
                t=k/nc;s.box(fm,ft,y1-y0,fo,ax+(bx-ax)*t+ox*fo/2,(y0+y1)/2,az+(bz-az)*t+oz*fo/2,ry=ang,bev=0,G=1e4)
    def glassloop(s,pts,y0,y1,floor=4.0,pane=3.0,fin=2,fm='gun',fo=.45,ft=.3):
        # curtain wall round a convex outline: one quad per side in 'room' (interior-mapped glass; uv 1 unit = one pane x one storey,
        # whole panes per side), vertical mullion fins every `fin` panes standing proud of the glass
        s.gseed=getattr(s,'gseed',0)+1;n=len(pts);cx=sum(p[0] for p in pts)/n;cz=sum(p[1] for p in pts)/n
        for i in range(n):
            (ax,az),(bx,bz)=pts[i],pts[(i+1)%n];L=math.hypot(bx-ax,bz-az)
            if L<.05:continue
            ox,oz=(bz-az)/L,-(bx-ax)/L
            if ox*((ax+bx)/2-cx)+oz*((az+bz)/2-cz)<0:ox,oz=-ox,-oz
            s._gside(ax,az,bx,bz,y0,y1,ox,oz,floor,pane,fin,fm,fo,ft,(i%4)*64+(s.gseed*7)%40,(s.gseed*11)%60)
    def glass(s,w,h,d,x=0,y=0,z=0,ry=0,floor=4.0,pane=3.0,fin=2,fm='gun',fo=.45):
        with s.at((x,y,z),ry):s.glassloop([(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)],0,h,floor,pane,fin,fm,fo)
    def pane(s,w,h,x,y,z,ry=0,floor=None,pane=3.0):
        # one flat interior-mapped window facing local -z (no fins)
        s.gseed=getattr(s,'gseed',0)+1
        with s.at((x,y,z),ry):s._gside(-w/2,0,w/2,0,-h/2,h/2,0,-1,floor or h,pane,0,'gun',0,0,(s.gseed*7)%200,(s.gseed*11)%60)
    def windows(s,w,h,d,x,y,z,ry=0,floor=4.0,m='conc',slab=.5,out=.35,corner=1.2,top='conc',bands=True,fin=2):
        # glass tower block: interior-mapped curtain wall with mullion fins, protruding floor slabs every few floors and corner piers
        with s.at((x,y,z),ry):
            s.glass(w,h,d,floor=floor,fin=fin,fm=m,fo=out+.12)
            if bands:
                k=floor*3
                yy=k
                while yy<h-1:
                    s.box(m,w+2*out,slab,d+2*out,0,yy,0,bev=0);yy+=k
            s.box(m,w+2*out,slab*1.6,d+2*out,0,h-slab*.8,0,bev=0)
            for sx in (-1,1):
                for sz in (-1,1):s.box(m,corner,h,corner,sx*(w/2-corner/2+out*.6),h/2,sz*(d/2-corner/2+out*.6),bev=.08)
    def rail(s,p0,p1,h=3.0,m='steel',post=2.0,r=.06):
        a=Vector(p0);b=Vector(p1);L_=(b-a).length;n=max(1,round(L_/post))
        for k in range(n+1):
            p=a+(b-a)*k/n;s.tube(m,[p,p+Vector((0,h,0))],r,6)
        for yy in (h,h*.5):s.tube(m,[a+Vector((0,yy,0)),b+Vector((0,yy,0))],r*.85,6)
    def stairs(s,w,rise,run,n,x,y,z,ry=0,m='conc',side='gun'):
        # flight going up towards local +z from (x,y,z); solid under the steps
        with s.at((x,y,z),ry):
            for k in range(n):
                s.box(m,w,rise*(k+1),run,0,rise*(k+1)/2,run*(k+.5),bev=0)
    def cable(s,p0,p1,sag,r=.08,m='dark',n=12,sides=5):
        a=Vector(p0);b=Vector(p1);P=[]
        for k in range(n+1):
            t=k/n;p=a.lerp(b,t);p.y-=sag*4*t*(1-t);P.append(p)
        s.tube(m,P,r,sides,caps=False)
    def ac(s,x,y,z,ry=0,w=2.4):
        # rooftop / wall AC unit: box, round fan grille, fins
        with s.at((x,y,z),ry):
            s.box('steel',w,w*.55,w*.8,0,w*.275,0,bev=.05);s.cyl('dark',w*.3,w*.3,.06,0,w*.55+.03,0,seg=16)
            s.torus('gun',w*.3,.04,0,w*.55+.07,0,seg=16,sides=4)
            for k in range(5):s.box('gun',.04,.14,w*.6,-w*.3+k*w*.15,w*.55+.07,0,bev=0)
    def tank(s,x,y,z,r=2.0,h=3.0,m='panel'):
        with s.at((x,y,z)):
            for a in (PI/4,3*PI/4,5*PI/4,7*PI/4):s.beam('steel',(math.cos(a)*r*.7,0,math.sin(a)*r*.7),(math.cos(a)*r*.7,1.4,math.sin(a)*r*.7),.2)
            s.cyl(m,r,r,h,0,1.4+h/2,0,seg=16);s.lathe('gun',[(r,0),(r*.5,r*.35),(.01,r*.42)],0,1.4+h,0,seg=16,caps=False)
            for yy in (1.4+h*.3,1.4+h*.7):s.torus('steel',r+.03,.05,0,yy,0,seg=16,sides=4)
    def antenna(s,x,y,z,h=8.0,beacon='glowR'):
        with s.at((x,y,z)):
            s.cyl('steel',.08,.18,h,0,h/2,0,seg=6);s.cyl('gun',.5,.6,.3,0,.15,0,seg=8)
            for k,yy in enumerate((h*.4,h*.65,h*.85)):s.box('steel',1.6-k*.4,.06,.06,0,yy,0,ry=k*.7,bev=0)
            s.cyl(beacon,.18,.18,.3,0,h+.1,0,seg=8)
    def lamp(s,x,y,z,h=7.0,ry=0,arm=2.0,m='glowW'):
        with s.at((x,y,z),ry):
            s.cyl('gun',.22,.32,.5,0,.25,0,seg=8);s.cyl('steel',.1,.16,h,0,h/2,0,seg=8)
            s.beam('steel',(0,h-.1,0),(0,h+.1,-arm),.16);s.box('gun',.5,.25,1.2,0,h+.05,-arm,bev=0);s.box(m,.36,.06,1.0,0,h-.1,-arm,bev=0)
    def container(s,x,y,z,ry=0,L_=12.2,col='red',logo=None):
        # shipping box 12.2 x 2.6 x 2.5: painted corrugated skin set back behind a steel frame (rails, posts, corner blocks). No two
        # faces share a plane: skin 1.165-1.215, posts 1.235, rails 1.25, corner blocks 1.265 from the centre line.
        # stacks are CONT_H apart (the corner blocks of the lower box carry the upper one)
        with s.at((x,y,z),ry):
            X=L_/2;W=1.25
            # the skin: one corrugated sheet per side and one on the roof, each starting just clear of the frame round it (points hidden
            # inside the frame would bake black and darken the whole sheet)
            n=max(4,int(L_/.8));xe=X-.177;pr=[]
            for k in range(n):
                x0=-xe+2*xe*k/n;w=2*xe/n;pr+=[(x0,0),(x0+w*.34,0),(x0+w*.46,1),(x0+w*.88,1)]
            pr.append((xe,0))
            def sheet(P,rows,out):
                V=[[s.bm.verts.new(s.M@Vector(P(x,t,r))) for x,t in pr] for r in rows];F=[]
                for A,B in zip(V,V[1:]):
                    for i in range(len(pr)-1):F.append(s._f((A[i],A[i+1],B[i+1],B[i]),col))
                d=s.M.to_3x3()@Vector(out);s._orient(F,lambda q:q-d)  # out: the way the sheet faces
            for sz in (-1,1):sheet(lambda x,t,y:(x,y,sz*(1.165+.05*t)),(.202,.5,2.1,2.418),(0,0,sz))
            sheet(lambda x,t,z:(x,2.47+.045*t,z),(-1.108,-.8,.8,1.108),(0,1,0))
            s.box('dark',L_-.3,.04,2.2,0,.1,0,bev=0)
            for sx in (-1,1):s.box('dark',.03,2.3,2.2,sx*(X-.12),1.31,0,bev=0)
            for sz in (-1,1):
                s.box('steel',L_,.17,.14,0,.115,sz*(W-.07),bev=0);s.box('steel',L_,.15,.14,0,2.495,sz*(W-.07),bev=0)
            for sx in (-1,1):
                s.box('steel',.14,.17,2*W-.28,sx*(X-.07),.115,0,bev=0);s.box('steel',.14,.15,2*W-.28,sx*(X-.07),2.495,0,bev=0)
                for sz in (-1,1):
                    s.box('steel',.16,2.22,.16,sx*(X-.095),1.31,sz*(W-.095),bev=0)
                    for yy,hh in ((.1,.18),(2.505,.19)):s.box('dark',.24,hh,.2,sx*(X-.1),yy,sz*(W-.085),bev=0)
                    # door leaf with two locking bars
                    s.box('dark',.06,2.18,1.0,sx*(X-.05),1.31,sz*.53,bev=0)
                    for q in (.3,.76):s.box('steel',.04,2.1,.05,sx*(X-.005),1.31,sz*q,bev=0)
            if logo:s.quad('sign',4,1.0,0,1.5,-1.24,uv=sign_uv(logo))
    def truss(s,p0,p1,w=1.2,m='gun',chord=.28,diag=.14,n=None,up=(0,1,0)):
        # square lattice girder: four chords and zig-zag bracing on every side
        a=Vector(p0);b=Vector(p1);d=b-a;L_=d.length;f=d/L_;u=Vector(up)
        if abs(f.dot(u))>.99:u=Vector((1,0,0))
        x=u.cross(f).normalized();y=f.cross(x);h=w/2;C=[x*h+y*h,-x*h+y*h,-x*h-y*h,x*h-y*h]
        for c in C:s.beam(m,a+c,b+c,chord)
        n=n or max(1,round(L_/w))
        for k in range(n):
            p=a+d*k/n;q=a+d*(k+1)/n
            for i in range(4):
                c0=C[i];c1=C[(i+1)%4]
                if k%2:s.beam(m,p+c0,q+c1,diag)
                else:s.beam(m,p+c1,q+c0,diag)
    def shop(s,w,h,x,y,z,ry=0,id=None,col='glowM',m='conc',lit='glowW'):
        # shopfront standing on a wall plane (local z=0, street at -z): lit back panel, glass, frame posts, awning, sign above
        with s.at((x,y,z),ry):
            s.box(lit,w-.6,h-.6,.06,0,h/2,-.05,bev=0)
            s.box('glass',w-.4,h-.4,.08,0,h/2,-.6,bev=0)
            for xx in (-w/2+.2,w/2-.2):s.box('steel',.4,h,.7,xx,h/2,-.35,bev=0)
            s.box('steel',w,.4,.7,0,h-.2,-.35,bev=0)
            s.box(m,w+.6,.5,2.6,0,h+.25,-1.3,bev=.05);s.box(col,w+.6,.12,.12,0,h+.06,-2.62,bev=0)
            if id:s.sign(id,min(h*.5,3.0),0,h+.5+min(h*.5,3.0)/2+.15,-.33,frame="dark",neon=col,depth=.35)
    # ---------------- robot-scale architecture ----------------
    # the people of this city are 6 m robots (8.4 m for the big ones): 12 m storeys, 6.5 x 9.5 m doors, 3.5 m sills, 6 m windows, 3 m railings
    def furn(s,kind,x,y,z,ry=0,rnd=None):
        # one piece of robot-sized furniture standing on a floor at (x,y,z); its front faces local -z, it fills local z 0..depth
        R=rnd or random.Random(0)
        with s.at((x,y,z),ry):
            if kind=='pod':
                s.box('gun',3.6,.5,3.4,0,.25,1.7,bev=0);s.box('gun',3.6,8.0,.6,0,4.5,3.1,bev=0);s.box('panel',3.6,.5,3.4,0,8.75,1.7,bev=0)
                for sx in (-1,1):s.box('steel',.4,8.0,.6,sx*1.6,4.5,.3,bev=0)
                s.box(R.choice(('glowC','glowM','glowA')),.4,6.4,.06,0,4.5,2.77,bev=0)
            elif kind=='table':
                s.box('steel',5.0,.3,2.6,0,3.15,1.3,bev=0);s.box('gun',1.0,3.0,1.0,0,1.5,1.3,bev=0);s.box('glowC',5.0,.08,.08,0,3.0,.04,bev=0)
            elif kind=='seat':
                c=R.choice(('red','blue','panel'));s.box(c,4.4,2.4,2.6,0,1.2,1.3,bev=0);s.box(c,4.4,3.0,.7,0,3.9,2.25,bev=0)
            elif kind=='plant':
                s.box('conc',2.4,1.8,2.4,0,.9,1.2,bev=0);s.cyl('glowG',1.0,.6,3.0,0,3.3,1.2,seg=8)
            elif kind=='shelf':
                s.box('dark',5.9,6.96,.3,0,3.5,1.42,bev=0)
                for sx in (-1,1):s.box('steel',.3,7.0,1.6,sx*2.85,3.5,.8,bev=0)
                for k,yy in enumerate((1.2,3.5,5.8)):
                    s.box('gun',5.4,.2,1.6,0,yy,.8,bev=0)
                    for j in range(3):s.box(R.choice(('red','blue','brass','glowA','glowM')),1.1,1.1,1.0,-1.8+j*1.8,yy+.65,.8,bev=0)
            elif kind=='counter':
                s.box('panel',7.0,3.4,2.0,0,1.7,1.0,bev=0);s.box('glowM',7.0,.1,.1,0,3.45,.02,bev=0);s.box('dark',2.2,1.4,.2,1.8,4.1,1.6,bev=0)
            elif kind=='display':
                s.box('steel',3.4,1.6,2.0,0,.8,1.0,bev=0)
                if R.random()<.5:
                    s.cyl('gun',.45,.45,3.4,0,2.05,1.0,rz=PI/2,seg=12);s.cyl('glowR',.5,.5,.2,1.8,2.05,1.0,rz=PI/2,seg=12)
                else:
                    s.box('steel',.2,4.4,.9,0,3.8,1.0,bev=0);s.box('glowC',.08,4.0,.12,0,3.8,.5,bev=0);s.box('brass',1.4,.2,.5,0,1.9,1.0,bev=0)
            elif kind=='rack':
                s.box('dark',2.4,8.0,2.6,0,4.0,1.3,bev=0)
                for xx in (-.7,.7):s.box(R.choice(('glowG','glowG','glowC')),.1,7.2,.06,xx,4.0,-.03,bev=0)
            elif kind=='desk':
                s.box('steel',5.2,.3,2.4,0,3.4,1.2,bev=0)
                for sx in (-1,1):s.box('gun',.4,3.25,2.0,sx*2.2,1.63,1.2,bev=0)
                s.box('dark',2.6,1.6,.2,0,4.6,1.9,bev=0);s.box('glowC',2.3,1.3,.06,0,4.6,1.77,bev=0)
            elif kind=='machine':
                s.box('gun',5.0,5.0,4.0,0,2.5,2.0,bev=0);s.box('glowA',3.0,.3,.06,0,3.6,-.03,bev=0);s.box('steel',1.0,3.0,1.0,0,6.5,2.0,bev=0);s.box('red',3.3,.8,.8,-1.2,7.55,2.0,bev=0)
            elif kind=='console':
                s.box('gun',6.0,3.2,2.0,0,1.6,1.0,bev=0);s.box('glowC',5.4,.06,1.4,0,3.23,1.0,bev=0);s.box('dark',6.0,2.4,.3,0,5.4,1.85,bev=0);s.box('glowC',5.6,2.0,.06,0,5.4,1.68,bev=0)
            elif kind=='bench':
                s.box('steel',6.0,.4,2.0,0,2.6,1.0,bev=0)
                for sx in (-1,1):s.box('gun',.5,2.4,1.6,sx*2.5,1.2,1.0,bev=0)
    FD={'pod':3.4,'table':2.6,'seat':2.95,'plant':2.4,'shelf':1.6,'counter':2.0,'display':2.0,'rack':2.6,'desk':2.4,'machine':4.0,'console':2.0,'bench':2.0}
    USE={'home':('pod','table','seat','plant','pod','seat'),'shop':('shelf','shelf','counter','plant'),'office':('desk','desk','plant','seat'),'lobby':('seat','plant','bench','counter'),
         'data':('rack',),'fab':('machine','machine','shelf'),'arms':('display','display','shelf'),'ctrl':('console','console','desk'),'train':('bench',),'none':()}
    def house(s,w,d,x=0,y=0,z=0,ry=0,floors=1,FL=12.0,m='conc',t=.8,doors=(),sides='fblr',use='home',seed=0,roof='dark',trim='glowC',
              sill=3.5,wh=6.0,pitch=7.0,ww=4.6,dw=6.5,dh=9.5,core=None,lights=True,uses=None,parapet=True,piers='gun',edge=3.0):
        # a hollow robot-scale building: walls with real window openings (glass set in the wall) and doorways on the ground floor,
        # a floor slab per storey with ceiling lights, and furniture on every storey behind the windows. Front is local -z.
        # doors: (side,u[,w,h,kind]) - side f/b/l/r, u along the wall (left to right seen from outside), kind 'open' (leaves slid aside) or 'dock' (rolled-up shutter)
        R=random.Random(seed);H=floors*FL
        W={'f':(w,(0,0,-d/2+t/2),0.0),'b':(w,(0,0,d/2-t/2),PI),'l':(d-2*t,(-w/2+t/2,0,0),PI/2),'r':(d-2*t,(w/2-t/2,0,0),-PI/2)}
        DR={k:[] for k in W}
        for q in doors:
            sd,u=q[0],q[1];qw=q[2] if len(q)>2 else dw;qh=q[3] if len(q)>3 else dh;kd=q[4] if len(q)>4 else 'open';DR[sd].append((u,qw,qh,kd))
        with s.at((x,y,z),ry):
            for sd,(L,pos,a) in W.items():
                with s.at(pos,a):
                    for f in range(floors):
                        y0=f*FL;dd=DR[sd] if f==0 else []
                        # windows along this wall on this storey, clear of the corners and of the doors and their slid leaves
                        win=[]
                        if sd in sides:
                            n=int((L-2*edge-ww)//pitch)+1 if L-2*edge>=ww else 0
                            for i in range(n):
                                u=(i-(n-1)/2)*pitch
                                if all(abs(u-du)>(dq if kd_=='open' else dq/2)+ww/2+(1.2 if kd_=='open' else .9) for du,dq,_,kd_ in dd):win.append(u)
                        def fill(ya,yb,gaps):
                            if yb-ya<.01:return
                            g=sorted(gaps);xa=-L/2
                            for g0,g1 in g+[(L/2,L/2)]:
                                if g0-xa>.01:s.box(m,g0-xa,yb-ya,t,(xa+g0)/2,y0+(ya+yb)/2,0,bev=0)
                                xa=max(xa,g1)
                        dg=[(du-dq/2,du+dq/2) for du,dq,_,_ in dd];wg=[(u-ww/2,u+ww/2) for u in win]
                        tops=sorted(set([sill,sill+wh,FL]+[min(FL-.6,dh_) for _,_,dh_,_ in dd]))
                        ya=0.0
                        for yb in tops:
                            gs=[(du-dq/2,du+dq/2) for du,dq,dh_,_ in dd if dh_>=yb-.01]+([g for g in wg] if ya>=sill-.01 and yb<=sill+wh+.01 else [])
                            fill(ya,yb,gs);ya=yb
                        for u in win:
                            s.box('glass',ww,wh,.12,u,y0+sill+wh/2,0,bev=0)
                            s.box('steel',ww+.6,.3,.7,u,y0+sill-.15,-t/2-.35+.05,bev=0)
                            s.box('steel',.24,wh,.3,u,y0+sill+wh/2,-.12,bev=0)
                            # surround: jambs and a head set half into the wall face
                            for sx in (-1,1):s.box('steel',.35,wh+.6,.5,u+sx*(ww/2+.175),y0+sill+wh/2+.15,-t/2,bev=0)
                            s.box('steel',ww+1.3,.45,.55,u,y0+sill+wh+.525,-t/2,bev=0)
                        for du,dq,dh_,kd in dd:
                            # frame round the opening, set into the wall
                            for sx in (-1,1):s.box('steel',.6,dh_,t+.5,du+sx*(dq/2+.3),y0+dh_/2,0,bev=0)
                            s.box('steel',dq+1.8,.8,t+.5,du,y0+dh_+.4,0,bev=0);s.box('glowA',dq+1.2,.16,.16,du,y0+dh_+.9,-t/2-.33,bev=0)
                            if kd=='shut':
                                for sx in (-1,1):
                                    s.box('gun',dq/2,dh_-.1,.3,du+sx*dq/4,y0+(dh_-.1)/2+.05,0,bev=0);s.box('glass',dq/2-1.2,dh_*.5,.34,du+sx*dq/4,y0+dh_*.55,0,bev=0)
                            elif kd=='dock':
                                s.cyl('gun',.9,.9,dq+.6,du,y0+dh_-.9,t/2+1.0,rz=PI/2,seg=12)
                                for sx in (-1,1):s.box('gun',.3,dh_,.5,du+sx*(dq/2-.15),y0+dh_/2,t/2+.25,bev=0)
                            else:
                                for sx in (-1,1):s.box('gun',dq/2+.3,dh_-.1,.3,du+sx*(dq*.75+.15),y0+(dh_-.1)/2+.05,t/2+.16,bev=0)
                        # furniture behind the windows (not near the corners, where the next wall's furniture stands)
                        uz=(uses[f] if uses and f<len(uses) else use);K=Bld.USE.get(uz,())
                        if K:
                            for u in win:
                                if abs(u)>(L/2-4.5 if sd in 'fb' else L/2-10):continue
                                kd=R.choice(K);s.furn(kd,u,y0+(.3 if f==0 else 0),t/2+1.4,rnd=R)
                        if trim and f>0:s.box(trim,L+(2*t if sd in 'fb' else 0),.14,.14,0,y0-.1,-t/2-.07,bev=0)
                        # storey cornice under the trim, meeting the next wall's at the corner
                        if f>0:s.box(m,(w+.6) if sd in 'fb' else (d-.6),.6,.6,0,y0-.6,-t/2,bev=0)
            # ground floor, storey slabs with ceiling lights, roof, parapet
            iw,idp=w-2*t,d-2*t
            s.box('dark',iw,.3,idp,0,.15,0,bev=0)
            for f in range(1,floors):s.box(m,iw,.6,idp,0,f*FL-.3,0,bev=0)
            s.box(roof,w+.4,1.0,d+.4,0,H+.5,0,bev=0)
            if parapet:
                for sx in (-1,1):s.box(m,.6,1.2,d+.4,sx*(w/2-.1),H+1.6,0,bev=0)
                for sz in (-1,1):s.box(m,w-.8,1.2,.6,0,H+1.6,sz*(d/2-.1),bev=0)
                # coping: a steel cap overhanging the parapet on both sides
                for sx in (-1,1):s.box('steel',1.0,.3,d+.4,sx*(w/2-.1),H+2.35,0,bev=0)
                for sz in (-1,1):s.box('steel',w-1.2,.3,1.0,0,H+2.35,sz*(d/2-.1),bev=0)
            if core:
                cw,cd=core;s.box(m,cw,H-.6,cd,0,.3+(H-.6)/2,0,bev=0)
            if lights:
                nx=max(1,int(iw//10));nz=max(1,int(idp//10))
                for f in range(floors):
                    yc=(f+1)*FL-(.6 if f<floors-1 else 0)
                    for i in range(nx):
                        for k in range(nz):
                            lx=(i-(nx-1)/2)*iw/nx;lz=(k-(nz-1)/2)*idp/nz
                            if core and abs(lx)<core[0]/2+3 and abs(lz)<core[1]/2+1:continue
                            s.box('glowW',4.0,.12,1.2,lx,yc-.05,lz,bev=0)
            if piers:
                for sx in (-1,1):
                    for sz in (-1,1):s.box(piers,1.4,H+1.0,1.4,sx*(w/2+.2),(H+1.0)/2,sz*(d/2+.2),bev=0)
        return H
# ---------------- finish ----------------
def _bake(bs):
    # Cycles ambient occlusion into a per-vertex colour; every builder's mesh is one object; glass is left out of the bake
    S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=24;S.render.bake.target='VERTEX_COLORS'
    if not S.world:S.world=bpy.data.worlds.new('w')
    S.world.light_settings.distance=6.0
    objs=[]
    for b,mats in bs:
        me=bpy.data.meshes.new(b.name);b.bm.to_mesh(me);o=bpy.data.objects.new(b.name,me);S.collection.objects.link(o);objs.append(o)
    gp=bpy.data.meshes.new('ground');G=600
    gp.from_pydata([(-G,0,-G),(G,0,-G),(G,0,G),(-G,0,G)],[],[(0,3,2,1)]);go=bpy.data.objects.new('ground',gp);S.collection.objects.link(go)
    res=[]
    for i,o in enumerate(objs):
        mv=bs[i][1]
        for j,q in enumerate(objs):q.hide_render=(j!=i) if mv else (j!=i and bs[j][1])
        go.hide_render=bool(mv)
        me=o.data;ca=me.color_attributes.new('ao','BYTE_COLOR','POINT');me.color_attributes.active_color=ca
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        if len(me.vertices):bpy.ops.object.bake(type='AO')
        a=np.zeros(len(me.vertices)*4,dtype=np.float32)
        if len(me.vertices):ca.data.foreach_get('color',a)
        res.append(a[0::4].copy())
    for o in objs+[go]:bpy.data.objects.remove(o)
    return res
def _prep(b):
    bm=b.bm
    sharp=[e for e in bm.edges if len(e.link_faces)!=2 or e.calc_face_angle(PI)>math.radians(32) or e.link_faces[0].material_index!=e.link_faces[1].material_index]
    bmesh.ops.split_edges(bm,edges=sharp)
    bmesh.ops.triangulate(bm,faces=bm.faces[:],quad_method='BEAUTY',ngon_method='BEAUTY')
    bm.verts.index_update();bm.faces.index_update()
def _arrays(b,ao):
    # per material: vertices (int16 xyz in 1/SC, ao byte, uv int16 in 1/4096 for uv materials) and triangle indices
    bm=b.bm;uvl=bm.loops.layers.uv.get('uv');out={}
    co=np.array([v.co[:] for v in bm.verts],dtype=np.float64).reshape(-1,3)
    for mi,m in enumerate(MATS):
        fs=[f for f in bm.faces if f.material_index==mi]
        if not fs:continue
        need_uv=m in UVM;V={};P=[];U=[];I=[]
        for f in fs:
            n=f.normal
            for lp in f.loops:
                vi=lp.vert.index
                if need_uv:
                    if m=='win':
                        p=co[vi];ax=abs(n.x);az=abs(n.z)
                        uu=(p[2]*(-1 if n.x>0 else 1) if ax>az else p[0]*(1 if n.z>0 else -1))/48.0;vv=p[1]/64.0
                    elif m in ('asph','curb','tar'):p=co[vi];uu=p[0]/8.0;vv=p[2]/8.0
                    elif m=='room':uu,vv=lp[uvl].uv;uu/=64.0;vv/=64.0
                    else:uu,vv=lp[uvl].uv
                    key=(vi,round(uu*4096),round(vv*4096))
                else:key=vi
                k=V.get(key)
                if k is None:
                    k=V[key]=len(P);P.append(vi)
                    if need_uv:U.append((key[1],key[2]))
                I.append(k)
        out[m]=dict(v=np.array(P,dtype=np.int64),uv=np.array(U,dtype=np.int64).reshape(-1,2) if need_uv else None,i=np.array(I,dtype=np.uint32))
    return co,out
def _lodbm(b,small=2.6,target=7000):
    # far copy for the open world: movers merged at rest, small loose parts dropped, flat runs of faces dissolved into one
    bm=b.bm.copy()
    for m in b.movers:
        if not len(m.bm.verts):continue
        t=m.bm.copy();bmesh.ops.translate(t,verts=t.verts[:],vec=Vector(m.pivot));me=bpy.data.meshes.new('_t');t.to_mesh(me);t.free();bm.from_mesh(me);bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.002)
    seen=set();kill=[]
    for v in bm.verts:
        if v in seen:continue
        st=[v];isl=[];seen.add(v)
        while st:
            q=st.pop();isl.append(q)
            for e in q.link_edges:
                o=e.other_vert(q)
                if o not in seen:seen.add(o);st.append(o)
        xs=[p.co.x for p in isl];ys=[p.co.y for p in isl];zs=[p.co.z for p in isl]
        if math.hypot(max(xs)-min(xs),max(ys)-min(ys),max(zs)-min(zs))<small:kill.extend(isl)
    if kill:bmesh.ops.delete(bm,geom=kill,context='VERTS')
    bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(4),verts=bm.verts[:],edges=bm.edges[:],delimit={'MATERIAL','UV'})
    bmesh.ops.triangulate(bm,faces=bm.faces[:],quad_method='BEAUTY',ngon_method='BEAUTY')
    if len(bm.faces)>target:
        # still heavy (interiors, furniture, containers): collapse edges down to the target
        me=bpy.data.meshes.new('_d');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('_d',me);bpy.context.scene.collection.objects.link(o)
        md=o.modifiers.new('d','DECIMATE');md.decimate_type='COLLAPSE';md.ratio=target/len(me.polygons);md.use_collapse_triangulate=True
        dg=bpy.context.evaluated_depsgraph_get();ev=o.evaluated_get(dg);bm=bmesh.new();bm.from_mesh(ev.to_mesh());ev.to_mesh_clear()
        bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
    return bm
def export(b,meta=None,lod=True):
    lb=None
    if lod:
        lb=Bld(b.name+'_l');lb.bm.free();lb.bm=_lodbm(b);lb.uvl=lb.bm.loops.layers.uv.get('uv')
    _export(b,meta)
    if lb:_export(lb,{},flat=True)
def _export(b,meta=None,flat=False):
    # writes out/<name>.json + .bin (raw; pack.mjs compresses)
    for x in [b]+b.movers:_prep(x)
    aos=[np.ones(len(b.bm.verts),dtype=np.float32)] if flat else _bake([(b,False)]+[(m,True) for m in b.movers])
    hdr=dict(name=b.name,meta=meta or b.meta,parts=[]);blob=bytearray()
    co_all=[];parts=[]
    for x,ao in zip([b]+b.movers,aos):
        co,arr=_arrays(x,ao);parts.append((x,co,ao,arr));co_all.append(np.abs(co).max() if len(co) else 1)
    SC=float(math.ceil(max(co_all)+1));hdr['s']=SC
    for x,co,ao,arr in parts:
        ph=dict(n=x.name,p=x.pivot,mats=[])
        for m,a in arr.items():
            vi=a['v'];q=np.round(co[vi]/SC*32767).astype(np.int16);aob=np.clip(np.round(np.power(np.clip(ao[vi],0,1),.8)*255),0,255).astype(np.uint8) if m not in GLOW and m not in ('asph','tar','paintW','paintY','curb') else np.full(len(vi),255,np.uint8)
            uvm=a['uv'] is not None;st=12 if uvm else 8;buf=np.zeros((len(vi),st),dtype=np.uint8)
            buf[:,0:6]=q.view(np.uint8).reshape(-1,6);buf[:,6]=aob
            if uvm:buf[:,8:12]=np.clip(a['uv'],-32767,32767).astype(np.int16).view(np.uint8).reshape(-1,4)
            o0=len(blob);blob+=buf.tobytes();o1=len(blob);blob+=a['i'].astype(np.uint32).tobytes()
            ph['mats'].append(dict(m=m,nv=int(len(vi)),ni=int(len(a['i'])),st=st,vb=o0,ib=o1))
        hdr['parts'].append(ph)
    json.dump(hdr,open(os.path.join(OUT,b.name+'.json'),'w'));open(os.path.join(OUT,b.name+'.bin'),'wb').write(bytes(blob))
    tv=sum(m['nv'] for p in hdr['parts'] for m in p['mats']);ti=sum(m['ni'] for p in hdr['parts'] for m in p['mats'])//3
    print(b.name,'verts',tv,'tris',ti,'raw KB',len(blob)//1024)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def write_signs():
    json.dump(list(SIGNS.values()),open(os.path.join(OUT,'_signs.json'),'w'),ensure_ascii=False)
