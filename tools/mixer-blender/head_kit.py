# Blender head model for the speed robot. Game coords (x, y up, z forward) -> Blender (x, -z, y).
import bpy, bmesh, math, sys, json, os
from mathutils import Vector, Matrix
OUT=os.path.dirname(os.path.abspath(__file__))
def G(x,y,z): return Vector((x,-z,y))
bpy.ops.wm.read_factory_settings(use_empty=True)
C=bpy.context; S=C.scene
def link(name,bm):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o); return o
def catmull(ctrl,t):
    # ctrl: list of (y, params...) sorted by y; smooth interpolation of params at y=t
    ys=[c[0] for c in ctrl]
    if t<=ys[0]: return ctrl[0][1:]
    if t>=ys[-1]: return ctrl[-1][1:]
    i=max(k for k in range(len(ys)-1) if ys[k]<=t)
    p0=ctrl[max(i-1,0)];p1=ctrl[i];p2=ctrl[i+1];p3=ctrl[min(i+2,len(ctrl)-1)]
    u=(t-p1[0])/(p2[0]-p1[0])
    out=[]
    for j in range(1,len(p1)):
        a,b,c,d=p0[j],p1[j],p2[j],p3[j]
        out.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return out
def loft(name,ctrl,y0,y1,nr=40,nu=96,shrink=0.0):
    # rings of an 'egg' superellipse: params (a half-width, zf front, zb back(neg), n exponent, cz centre z)
    bm=bmesh.new(); rings=[]
    for r in range(nr+1):
        t=r/nr; y=y0+(y1-y0)*(1-math.cos(t*math.pi/2)) if False else y0+(y1-y0)*t
        a,zf,zb,n=catmull(ctrl,y)
        # round the top: shrink the last ~6% of height like a dome
        h=(y-y0)/(y1-y0)
        a-=shrink; zf-=shrink; zb+=shrink
        ring=[]
        for i in range(nu):
            th=2*math.pi*i/nu; c=math.cos(th); s=math.sin(th)
            x=a*math.copysign(abs(c)**(2/n),c); zz=(zf if s>0 else zb)*math.copysign(abs(s)**(2/n),s)
            ring.append(bm.verts.new(G(x,y,zz)))
        rings.append(ring)
    for r in range(nr):
        for i in range(nu):
            j=(i+1)%nu; bm.faces.new((rings[r][i],rings[r][j],rings[r+1][j],rings[r+1][i]))
    for ring,top in ((rings[0],0),(rings[-1],1)):
        c=sum((v.co for v in ring),Vector())/len(ring); cv=bm.verts.new(c)
        for i in range(nu):
            j=(i+1)%nu; bm.faces.new((ring[i],ring[j],cv) if top else (ring[j],ring[i],cv))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)
def hull(name,pts,mirror=True):
    bm=bmesh.new(); P=[]
    for p in pts:
        P.append(p)
        if mirror and abs(p[0])>1e-6: P.append((-p[0],p[1],p[2]))
    for p in P: bm.verts.new(G(*p))
    r=bmesh.ops.convex_hull(bm,input=bm.verts)
    keep=set(v for f in bm.faces for v in f.verts)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)
def prism(name,poly,axis,d0,d1):
    # poly in the plane perpendicular to the game axis: 'z' -> (x,y) extruded along z; 'x' -> (z,y) extruded along x
    bm=bmesh.new()
    def P(u,v,w): return G(u,v,w) if axis=='z' else G(w,v,u)
    b=[bm.verts.new(P(u,v,d0)) for u,v in poly]; t=[bm.verts.new(P(u,v,d1)) for u,v in poly]
    bm.faces.new(b); bm.faces.new(t)
    n=len(poly)
    for i in range(n):
        j=(i+1)%n; bm.faces.new((b[i],b[j],t[j],t[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)
def boolean(o,cutter,op='DIFFERENCE',keep=False):
    m=o.modifiers.new('b','BOOLEAN'); m.object=cutter; m.operation=op; m.solver='EXACT'
    C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
    if not keep: bpy.data.objects.remove(cutter,do_unlink=True)
def finish(o,bev=.006,seg=3,ang=35,clamp=True,dec=1.0):
    if bev>0:
        m=o.modifiers.new('bv','BEVEL'); m.width=bev; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(ang); m.use_clamp_overlap=clamp; m.harden_normals=False
        C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
    m=o.modifiers.new('dp','DECIMATE'); m.decimate_type='DISSOLVE'; m.angle_limit=math.radians(1.0)
    C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
    if dec<1:
        m=o.modifiers.new('dc','DECIMATE'); m.ratio=dec; m.use_collapse_triangulate=True
        C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
    o.data.shade_smooth() if hasattr(o.data,'shade_smooth') else None
    try: o.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception as e: print('sharp',e)
    m=o.modifiers.new('wn','WEIGHTED_NORMAL'); m.keep_sharp=True
    C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
def mirror_pts(pts): return pts
def chopped(name,box,planes):
    # convex block: an axis box (game coords x0,x1,y0,y1,z0,z1) cut by planes (point, outward normal) in game coords
    x0,x1,y0,y1,z0,z1=box; bm=bmesh.new()
    V=[bm.verts.new(G(x,y,z)) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]
    bmesh.ops.convex_hull(bm,input=V)
    for p,n in planes:
        n=Vector(n).normalized(); co=G(*p); no=G(*n)
        geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
        r=bmesh.ops.bisect_plane(bm,geom=geom,plane_co=co,plane_no=no,clear_outer=True)
        cut=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        if cut: bmesh.ops.holes_fill(bm,edges=cut,sides=0)
    # rebuild as a clean convex hull of the cut corners (bisect + fill can leave slivers)
    P=[v.co.copy() for v in bm.verts]; bm.free(); bm=bmesh.new()
    for p in P: bm.verts.new(p)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.convex_hull(bm,input=bm.verts)
    keep=set(v for f in bm.faces for v in f.verts)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
    bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(.5),verts=bm.verts,edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)
def symm(planes):
    out=[]
    for p,n in planes:
        out.append((p,n))
        if abs(n[0])>1e-6: out.append(((-p[0],p[1],p[2]),(-n[0],n[1],n[2])))
    return out
