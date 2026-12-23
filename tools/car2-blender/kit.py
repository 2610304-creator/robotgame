# Shared car kit: everything is built in game car space (x across, y up, z forward, ground y=0) as right halves (x>=0);
# the game mirrors each piece for the left side. Two kinds of pieces:
#   grid  - a surface sampled on a (row, column) grid; each cell carries a label 'part|material' (or None = hole).
#           Exported as quantised grid points + one byte per cell; the game triangulates it and computes smooth normals.
#   mesh  - any Blender mesh (modifiers applied), exported with its own normals.
import bpy,bmesh,math,os,json,base64
from mathutils import Vector
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))
def G(x,y,z): return Vector((x,-z,y))
PI=math.pi
def clamp(v,a,b): return a if v<a else b if v>b else v
def ss(a,b,x):
    t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t)
def gs(z,c,s): return math.exp(-(((z-c)/s)**2))
def norm(v):
    l=math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]) or 1; return (v[0]/l,v[1]/l,v[2]/l)
def add(a,b,k=1): return (a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k)
def sub(a,b): return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def lerp(a,b,t): return tuple(a[k]+(b[k]-a[k])*t for k in range(3))
def soft(pts,r=.25):
    """straight lines between the points with a parabolic blend of up to +-r at every corner (at most half of a segment): a smooth curve that keeps the drawn line"""
    pts=sorted(pts); K=[]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        q=min(r,(b[0]-a[0])*.5,(c[0]-b[0])*.5); K.append((b[0],q,(c[1]-b[1])/(c[0]-b[0])-(b[1]-a[1])/(b[0]-a[0])))
    x0,y0=pts[0]; m=(pts[1][1]-y0)/(pts[1][0]-x0); x1=pts[-1][0]
    def f(x):
        x=min(x1,max(x0,x)); return y0+m*(x-x0)+sum(d*hinge(x-k,q) for k,q,d in K)
    return f
def hinge(t,r): return 0 if t<=-r else t if t>=r else (t+r)*(t+r)/(4*r)      # max(0,t) with a rounded corner
def fillet(p,R,N):
    """polygon p with its inner corners rounded: cut R[i] along both edges, N[i] segments (a quadratic arc); always the same number of points"""
    o=[p[0]]
    for i in range(1,len(p)-1):
        a,b,c=p[i-1],p[i],p[i+1]; la=math.hypot(a[0]-b[0],a[1]-b[1]) or 1; lb=math.hypot(c[0]-b[0],c[1]-b[1]) or 1; r=min(R[i-1],la*.48,lb*.48)
        u=(b[0]+(a[0]-b[0])/la*r,b[1]+(a[1]-b[1])/la*r); v=(b[0]+(c[0]-b[0])/lb*r,b[1]+(c[1]-b[1])/lb*r)
        for k in range(N[i-1]+1): t=k/N[i-1]; o.append(tuple(u[q]*(1-t)**2+2*b[q]*t*(1-t)+v[q]*t*t for q in (0,1)))
    return o+[p[-1]]
def along(P,v,ax):
    """polyline P (monotone in ax): the other coordinate at v"""
    d=1 if P[-1][ax]>P[0][ax] else -1
    if (v-P[0][ax])*d<=0: return P[0][1-ax]
    for a,b in zip(P,P[1:]):
        if (b[ax]-v)*d>=0: return a[1-ax]+(b[1-ax]-a[1-ax])*(v-a[ax])/((b[ax]-a[ax]) or 1)
    return P[-1][1-ax]
def columns(z0,z1,st,extra):
    """stations along the car: the extra ones exactly, the regular ones only where they are not close to one of them"""
    E=sorted(set(round(e,5) for e in extra if z0<e<z1)|{z0,z1}); return sorted(set(E+[z for z in zs(z0,z1,st) if min(abs(z-e) for e in E)>st*.4]))
def archcols(ac,ar): return [ac+s*ar*math.sin(k*PI/18) for k in range(1,9) for s in (1,-1)]+[ac-ar,ac+ar,ac-ar-.003,ac+ar+.003,ac]
def archlo(z,ac,AC,AR,AH): d=abs(z-ac); return AC+AH*math.sqrt(max(0,1-(d/AR)**2)) if d<=AR+1e-6 else None
def zs(z0,z1,st,extra=()):
    n=max(1,int(math.ceil(abs(z1-z0)/st))); a=[z0+(z1-z0)*i/n for i in range(n+1)]
    for e in extra:
        if min(z0,z1)<e<max(z0,z1): a.append(e)
    return sorted(set(round(v,5) for v in a))
# THREE.SplineCurve (uniform Catmull-Rom) sampled like getPoints(n), as a piecewise-linear lookup y(x) for decreasing x
def spline_lookup(pts,n=240):
    def cr(t,p0,p1,p2,p3):
        v0=(p2-p0)*.5; v1=(p3-p1)*.5; t2=t*t; t3=t*t2
        return (2*p1-2*p2+v0+v1)*t3+(-3*p1+3*p2-2*v0-v1)*t2+v0*t+p1
    P=[]
    for d in range(n+1):
        t=d/n; p=(len(pts)-1)*t; ip=int(math.floor(p)); w=p-ip
        p0=pts[ip if ip==0 else ip-1]; p1=pts[ip]; p2=pts[len(pts)-1 if ip>len(pts)-2 else ip+1]; p3=pts[len(pts)-1 if ip>len(pts)-3 else ip+2]
        P.append((cr(w,p0[0],p1[0],p2[0],p3[0]),cr(w,p0[1],p1[1],p2[1],p3[1])))
    def f(z,dflt=.97):
        for a,b in zip(P,P[1:]):
            if a[0]>=z>=b[0]:
                t=(z-a[0])/((b[0]-a[0]) or 1); return a[1]+(b[1]-a[1])*t
        return dflt
    return f
# ---------------- pieces ----------------
CREASE=0    # degrees: grids of meshes keep folds sharper than this (0 = smooth normals everywhere)
PIECES=[]   # dicts: {kind:'grid'|'mesh', key, ...}
class Grid:
    def __init__(s,key,rows,flip=False):
        s.key=key; s.rows=[[tuple(p) for p in r] for r in rows]; s.nv=len(rows); s.nu=len(rows[0]); s.flip=flip
        s.code=[[None]*(s.nu-1) for _ in range(s.nv-1)]; PIECES.append(s); s.kind='grid'; s.crease=0
    def cen(s,j,i):
        q=[s.rows[j][i],s.rows[j][i+1],s.rows[j+1][i],s.rows[j+1][i+1]]; return tuple(sum(p[k] for p in q)/4 for k in range(3))
    def label(s,fn):
        for j in range(s.nv-1):
            for i in range(s.nu-1): s.code[j][i]=fn(j,i,s.cen(j,i))
class Mesh:
    """polygon soup with vertex welding; label 'part|material'"""
    def __init__(s,key,label,smooth=30,mods=()):
        s.key=key; s.label=label; s.V=[]; s.F=[]; s.vm={}; s.smooth=smooth; s.mods=mods; s.kind='mesh'; PIECES.append(s)
    def v(s,p):
        k=(round(p[0],5),round(p[1],5),round(p[2],5))
        if k not in s.vm: s.vm[k]=len(s.V); s.V.append(k)
        return s.vm[k]
    def f(s,ps):
        ids=[s.v(p) for p in ps]; out=[]
        for q in ids:
            if q not in out: out.append(q)
        if len(out)>=3: s.F.append(out)
    def grid(s,rows,flip=False,skip=None):
        # plain surface patches are stored as compact grids (points only); meshes with modifiers keep real faces
        if not s.mods and not skip:
            g=Grid(s.key+'_g%d'%len(PIECES),rows,flip); lb=s.label; g.crease=CREASE and (CREASE if s.smooth is True else min(CREASE,s.smooth or 1)); g.label(lambda j,i,c: lb); return
        for j in range(len(rows)-1):
            for i in range(len(rows[0])-1):
                if skip and skip(j,i): continue
                a,b,c,d=rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]
                s.f([a,d,c,b] if flip else [a,b,c,d])
    def tube(s,pts,r,seg=8,closed_ends=True):
        # circular tube along a 3D polyline
        rings=[]
        for k,p in enumerate(pts):
            a=pts[max(0,k-1)]; b=pts[min(len(pts)-1,k+1)]; t=norm(sub(b,a))
            up=(0,1,0) if abs(t[1])<.9 else (1,0,0); u=norm(cross(t,up)); w=cross(t,u)
            rings.append([add(add(p,u,r*math.cos(2*PI*i/seg)),w,r*math.sin(2*PI*i/seg)) for i in range(seg)])
        s.grid([r+[r[0]] for r in rings])
        if closed_ends:
            s.f(list(reversed(rings[0]))); s.f(rings[-1])
    def box(s,c,ax,ay,az):
        V=[add(add(add(c,ax,i),ay,j),az,k) for i in (-1,1) for j in (-1,1) for k in (-1,1)]
        for f in [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]: s.f([V[q] for q in f])
    def lathe(s,prof,n,axis_o,ax,a0=0,a1=2*PI,closed=True):
        # surface of revolution: prof=[(r,h)], around axis ax ('x'|'y'|'z') through axis_o
        R=[]
        m=n if closed else n+1
        for r,h in prof:
            ring=[]
            for i in range(m):
                a=a0+(a1-a0)*i/n; ca,sa=math.cos(a),math.sin(a)
                if ax=='x': p=(axis_o[0]+h,axis_o[1]+r*ca,axis_o[2]+r*sa)
                elif ax=='y': p=(axis_o[0]+r*ca,axis_o[1]+h,axis_o[2]+r*sa)
                else: p=(axis_o[0]+r*ca,axis_o[1]+r*sa,axis_o[2]+h)
                ring.append(p)
            R.append(ring)
        s.grid([r+[r[0]] for r in R] if closed else R)
        return R
def arch(key,nm,l_lip,l_well,X,S,WX,ac,AC,AR,sill,AH=None):
    """round wheel arch: a flat band with soft edges standing off the flank, turned in towards the wheel, and the well behind it
    with the same outline. X(z,y) = flank, S(z) = shoulder height, WX = half width at the axle"""
    AH=AH or AR; oc=[(-AR,sill+.004)]+[(-AR*math.cos(k*PI/22),AC+AH*math.sin(k*PI/22)) for k in range(23)]+[(AR,sill+.004)]; path=oc[:-1]   # AH: height over the axle
    path.append(oc[-1]); L=Mesh(key+'lip_'+nm,l_lip,smooth=48); R=[]
    def out(d,z,y): k=(AR+d)/AR; return (z*k,AC+(y-AC)*k if y>AC else y)      # the same outline d further out (sides keep parallel)
    for (z,y) in path:
        r=[]
        for d,h in ((.056,-.002),(.045,.014),(.009,.018),(.0,.008),(-.001,-.045)):
            q=out(d,z,y); q=(q[0],min(q[1],S(ac+q[0])-(.003 if d>.05 else .009 if d>.02 else 0))); r.append((X(ac+q[0],min(q[1],S(ac+q[0])))+h,q[1],ac+q[0]))
        R.append(r)
    L.grid([list(q) for q in zip(*R)],flip=True)
    wo=[out(-.006,z,y) for z,y in oc]; W=Mesh(key+'well_'+nm,l_well,smooth=True); wp=[out(-.006,z,y) for z,y in path]
    W.grid([[(X(ac+z,min(y,S(ac+z)))-.03,y,ac+z) for z,y in wp],[(WX-.42,y,ac+z) for z,y in wp]]); W.f([(WX-.42,y,ac+z) for z,y in wo])
# ---------------- Blender objects (for the .blend, renders, and baking modifiers into meshes) ----------------
MATS={}
def bmat(name,col,met=0,rough=.5,coat=0,emit=0,alpha=1):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rough
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.03
    if emit: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=emit
    if alpha<1: b.inputs['Alpha'].default_value=alpha; m.surface_render_method='BLENDED' if hasattr(m,'surface_render_method') else None
    MATS[name]=m; return m
PAINT=[(.42,.01,.03)]
def matfor(lbl):
    mt=lbl.split('|')[1] if '|' in lbl else lbl
    T={'paint':(PAINT[0],.6,.3,1),'glass':((.02,.025,.03),.2,.02,0),'trim':((.012,.012,.014),0,.6,0),'seal':((.01,.01,.012),0,.7,0),
       'cab':((.03,.03,.03),0,.9,0),'chrome':((.9,.91,.93),1,.06,0),'black':((.01,.01,.012),.3,.35,.6),'well':((.006,.006,.007),0,1,0),
       'lens':((.85,.88,.9),0,.02,0),'smoke':((.05,.03,.03),.2,.05,0),'alloy':((.68,.7,.74),1,.28,0),'rec':((.08,.085,.09),.7,.5,0),
       'disc':((.3,.31,.33),1,.4,0),'cal':((.5,.02,.03),.2,.35,1),'plate':((.85,.85,.82),0,.5,0),'seat':((.04,.04,.045),0,.55,0),
       'gun':((.1,.105,.115),.9,.3,0),'piano':((.008,.008,.01),.2,.08,1)}
    E={'tail':(1,.08,.06),'drl':(.95,.97,1),'light':(.85,.92,1),'amber':(1,.45,.05)}
    if mt in E: return bmat(mt,E[mt],0,.3,0,6)
    c,me,r,co=T.get(mt,((.5,.5,.5),0,.5,0))
    return bmat(mt,c,me,r,co,0,.7 if mt=='glass' else .35 if mt in('lens','smoke') else 1)
def build_objects(mirror=True):
    objs=[]
    for P in PIECES:
        if P.kind=='grid':
            byl={}
            for j in range(P.nv-1):
                for i in range(P.nu-1):
                    l=P.code[j][i]
                    if l: byl.setdefault(l,[]).append((j,i))
            for l,cells in byl.items():
                bm=bmesh.new(); vm={}
                def V(j,i):
                    if (j,i) not in vm: vm[(j,i)]=bm.verts.new(G(*P.rows[j][i]))
                    return vm[(j,i)]
                for j,i in cells:
                    q=[V(j,i),V(j,i+1),V(j+1,i+1),V(j+1,i)]
                    if P.flip: q=q[::-1]
                    if len(set(q))>=3:
                        try: bm.faces.new(q)
                        except ValueError: pass
                objs.append(link(P.key+'@'+l,bm,l,mirror,True,()))
        else:
            bm=bmesh.new(); vs=[bm.verts.new(G(*p)) for p in P.V]
            for f in P.F:
                try: bm.faces.new([vs[q] for q in f])
                except ValueError: pass
            o=link(P.key,bm,P.label,mirror and not P.key.startswith('gw'),P.smooth,P.mods); P.obj=o; objs.append(o)
    return objs
def link(name,bm,lbl,mirror,smooth,mods):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(matfor(lbl))
    if smooth:
        me.shade_smooth()
        if smooth is not True: me.set_sharp_from_angle(angle=math.radians(smooth))
    for m in mods:
        if m[0]=='sub': md=o.modifiers.new('sub','SUBSURF'); md.levels=m[1]; md.render_levels=m[1]
        elif m[0]=='bev': md=o.modifiers.new('bev','BEVEL'); md.width=m[1]; md.segments=m[2]; md.limit_method='ANGLE'
        elif m[0]=='sol': md=o.modifiers.new('sol','SOLIDIFY'); md.thickness=m[1]; md.offset=m[2] if len(m)>2 else -1
    if mirror:
        md=o.modifiers.new('mir','MIRROR'); md.use_axis[0]=True; md.use_bisect_axis[0]=False; md.use_clip=False; md.merge_threshold=.0005
        o['mir']=1
    return o
# ---------------- export ----------------
def q16(a,s): return np.clip(np.round(np.asarray(a,dtype=np.float64)*32767/s),-32767,32767).astype(np.int16)
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def export(prefix,path,s=4):
    out={}
    dg=bpy.context.evaluated_depsgraph_get()
    for P in PIECES:
        if P.kind=='grid':
            L=[]; code=np.zeros((P.nv-1)*(P.nu-1),dtype=np.uint8)
            for j in range(P.nv-1):
                for i in range(P.nu-1):
                    l=P.code[j][i]
                    if l:
                        if l not in L: L.append(l)
                        code[j*(P.nu-1)+i]=L.index(l)+1
            if not L: continue
            pts=np.array([p for r in P.rows for p in r],dtype=np.float64).reshape(-1)
            out[prefix+P.key]={'k':'g','nu':P.nu,'nv':P.nv,'f':1 if P.flip else 0,'s':s,'p':b64(q16(pts,s)),'c':b64(code),'L':L,'a':P.crease}
            if getattr(P,'ref',None):   # an offset copy of another grid (same points moved along its normals in the game)
                del out[prefix+P.key]['p']; out[prefix+P.key]['r']=prefix+P.ref[0]; out[prefix+P.key]['o']=P.ref[1]
        else:
            o=P.obj; mods=[m for m in o.modifiers if m.type=='MIRROR']
            for m in mods: m.show_viewport=False
            dg=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); cn=me.corner_normals
            V={};Pp=[];N=[];I=[]
            for t in me.loop_triangles:
                for li,vi in zip(t.loops,t.vertices):
                    co=me.vertices[vi].co; nn=cn[li].vector
                    g=(co.x,co.z,-co.y); gn=(nn.x,nn.z,-nn.y)
                    k=(round(g[0]*32767/s),round(g[1]*32767/s),round(g[2]*32767/s),round(gn[0]*127),round(gn[1]*127),round(gn[2]*127))
                    if abs(g[0])<2e-4: k=(0,k[1],k[2],0,k[4],k[5])
                    q=V.get(k)
                    if q is None: q=V[k]=len(V); Pp.extend(k[:3]); N.extend(k[3:])
                    I.append(q)
            for m in mods: m.show_viewport=True
            if not I: continue
            nv=len(V); idx=np.array(I,dtype=np.uint16 if nv<65536 else np.uint32)
            out[prefix+P.key]={'k':'m','L':P.label,'s':s,'p':b64(np.array(Pp,dtype=np.int16)),'n':b64(np.array(N,dtype=np.int8)),'i':b64(idx),'w':4 if nv>=65536 else 2}
    json.dump(out,open(path,'w')); return out
def clear_scene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    PIECES.clear()
# ---------------- rounded glass ----------------
def rrect_path(ru,rv,half,ns=5,nl=4):
    """rounded square in normalised (u,v) in [-1,1]^2 (corner radii ru,rv), CCW from (1,0); half = only v<=0 (mirror line at v=0)"""
    P=[]
    def line(a,b,k):
        for i in range(k): P.append((a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k))
    def arc(cx,cy,a0,a1):
        for i in range(ns): a=a0+(a1-a0)*i/ns; P.append((cx+ru*math.cos(a),cy+rv*math.sin(a)))
    line((1,0),(1,-1+rv),max(1,nl//2)); arc(1-ru,-1+rv,0,-PI/2)
    line((1-ru,-1),(-1+ru,-1),nl*2); arc(-1+ru,-1+rv,-PI/2,-PI)
    if half: line((-1,-1+rv),(-1,0),max(1,nl//2)); P.append((-1,0)); return P
    line((-1,-1+rv),(-1,1-rv),nl*2); arc(-1+ru,1-rv,PI,PI/2)
    line((-1+ru,1),(1-ru,1),nl*2); arc(1-ru,1-rv,PI/2,0); line((1,1-rv),(1,0),max(1,nl//2))
    return P
def round_glass(key,F,w,lbl_glass,lbl_frit,r=.07,off=-.009,nr=4):
    """window w=(z0,z1,t0,t1) on surface F(z,t,off): glass with rounded corners + a black ceramic band (frit) out to the
    square opening. t1 = pi/2 means the window runs over the mirror line (only the t0 side has corners)."""
    z0,z1,t0,t1=w; half=t1>=PI/2-1e-6
    zc=(z0+z1)/2; hz=(z1-z0)/2
    if half: tc=PI/2; ht=tc-t0
    else: tc=(t0+t1)/2; ht=(t1-t0)/2
    e=1e-3; tm=tc-ht*.5; a_=F(zc,tm+e,0); b_=F(zc,tm-e,0); Lt=math.sqrt(sum((a_[k]-b_[k])**2 for k in range(3)))/(2*e)
    ru=min(.45,r/max(1e-3,hz)); rv=min(.45,r/max(1e-3,ht*Lt))
    path=rrect_path(ru,rv,half)
    if not half: path=path+[path[0]]
    pt=lambda u,v,o: F(zc+u*hz,tc+v*ht,o)
    G=[[pt(u*s,v*s,off) for u,v in path] for s in [k/nr for k in range(nr+1)]]
    g=Grid(key,G,flip=True); g.label(lambda j,i,cn: lbl_glass)
    sq=[(u/max(abs(u),abs(v),1e-6),v/max(abs(u),abs(v),1e-6)) for u,v in path]
    Fr=[[pt(u+(U-u)*s,v+(V-v)*s,off) for (u,v),(U,V) in zip(path,sq)] for s in (0,.5,1)]
    f=Grid(key+'f',Fr,flip=True); f.label(lambda j,i,cn: lbl_frit)
