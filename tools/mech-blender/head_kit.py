# Head modelling with real Blender modifiers: a plate is a small control cage (rows of points) -> subdivision surface with creased fold lines
# -> solidify -> bevel. Large faces stay smooth and even, the folds and rims stay sharp. Used by build_heads.py.
import bpy,bmesh,numpy as np
from mech_kit import *
from armor_kit import PNT,PN2,GLW
def _mesh(name,P,F):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,p)) for p in P],[],F);me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def patch(M,G,pal,th=.014,bev=.003,sub=2,cr=(),cc=(),wrap=False,edge=True,flip=None):
    """G: rows of points of the right half. If the first column lies on x=0 the plate runs across the middle, else one plate per side.
    cr / cc: {row: weight} / {column: weight} fold lines. The outside is the side that faces away from the middle of the head."""
    G=[[tuple(map(float,p)) for p in r] for r in G];nc=len(G[0]);mid=all(abs(r[0][0])<1e-6 for r in G);cc=dict(cc);cr=dict(cr)
    if mid:J=[[(-x,y,z) for x,y,z in r[:0:-1]]+r for r in G];cols={nc-1+k:w for k,w in cc.items()};cols.update({nc-1-k:w for k,w in cc.items()});S=[J]
    else:cols=cc;S=[G,[[(-x,y,z) for x,y,z in r[::-1]] for r in G]]
    for q,J in enumerate(S):
        n=len(J[0]);m=len(J);C=cols if (mid or q==0) else {n-1-k:w for k,w in cols.items()}
        P=[p for r in J for p in r];F=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(m-1) for j in range(n-1)]
        A=np.array(P);nn=sum(np.cross(A[f[2]]-A[f[0]],A[f[3]]-A[f[1]]) for f in F);c=A.mean(0)-np.array([0,.33,-.06]);
        if (nn@c<0)!=bool(flip):F=[f[::-1] for f in F]
        emit(M,P,F,pal,th,bev,sub,{(i*n+j,i*n+j+1):w for i,w in cr.items() for j in range(n-1)}|{(i*n+j,(i+1)*n+j):w for j,w in C.items() for i in range(m-1)},edge)
def emit(M,P,F,pal,th,bev,sub,cre,edge=True):
    o=_mesh('p',P,F);bm=bmesh.new();bm.from_mesh(o.data);l=bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge');bm.verts.ensure_lookup_table()
    for (a,b),w in cre.items():
        e=bm.edges.get((bm.verts[a],bm.verts[b]))
        if e:e[l]=w
    bm.to_mesh(o.data);bm.free();o.data.materials.append(None);o.data.materials.append(None)
    s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub if M.fine else max(0,sub-1);s.boundary_smooth='PRESERVE_CORNERS'
    s=o.modifiers.new('t','SOLIDIFY');s.thickness=th;s.offset=-1;s.use_even_offset=True;s.use_quality_normals=True;s.thickness_clamp=1
    if M.fine and bev>0:s=o.modifiers.new('b','BEVEL');s.width=bev;s.segments=1;s.limit_method='ANGLE';s.angle_limit=.61;s.material=1;s.use_clamp_overlap=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();V_=[v.co[:] for v in me.vertices];Fs=[tuple(p.vertices) for p in me.polygons];bv=[p.material_index==1 for p in me.polygons];e.to_mesh_clear();bpy.data.meshes.remove(o.data)
    k=len(M.T);M.add(V_,Fs,pal,ang=33)
    if edge and pal in (PNT,PN2):   # rims of painted plates are drawn as bare steel
        t=[b for f,b in zip(Fs,bv) for _ in range(max(1,len(f)-2))]
        if len(t)==len(M.T[k]):M.E[k]=np.repeat(np.array(t,float)[:,None],3,1)
def blade(M,O,x,lean,w,pal,bev=.004,rim=0.,s0=1,taper=.35):
    """upright fin on each side: outline O in (z, y), x at its foot, lean = x per metre of height, w thick at the foot, thinner at the tip"""
    y0=min(p[1] for p in O);y1=max(p[1] for p in O)
    if rim:
        c=np.mean(O,0);O=[tuple(np.array(p)+(c-np.array(p))*min(.9,rim/max(1e-6,np.linalg.norm(c-np.array(p))))) for p in O]
    for s in (1,-1):
        P=[];n=len(O)
        for e in (1,-1):
            for z,y in O:t=(y-y0)/(y1-y0);P.append((s*(x+lean*(y-y0)+e*w*.5*(1-(1-taper)*t)),y,z))
        F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i)[::-1] for i in range(n)]
        o=_mesh('f',P,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        if M.fine and bev:bmesh.ops.bevel(bm,geom=[e for e in bm.edges],offset=bev,segments=1,affect='EDGES',profile=.5,clamp_overlap=True)
        bm.verts.index_update();M.add([v.co[:] for v in bm.verts],[tuple(v.index for v in f.verts) for f in bm.faces],pal,ang=20);bm.free();bpy.data.meshes.remove(o.data)
def eye(M,x,y,z,r,yaw=.25,pitch=-.06,iris=GLW):
    """camera-like eye in a dark barrel: steel ring, thin light ring, steel iris blades and a bright lens in the middle"""
    for s in (1,-1):
        a=np.array([s*x,y,z]);d=nrm(np.array([s*yaw,pitch,1.]));u=nrm(np.cross([0,1,0],d));v=np.cross(d,u)
        M.turn(a-d*.05,a+d,[(0,r*1.12,DRK),(.044,r*1.12,GUN),(.052,r*1.02,GRA),(.050,r*.92,DRK),(.040,r*.88,iris),(.040,r*.74,DRK),(.032,r*.46,DRK),(.036,r*.42,iris),(.044,r*.30,iris)],20,.0015)
        if M.fine:
            for k in range(7):   # iris blades: overlapping steel leaves round the lens
                P=[]
                for q,rr,h in ((0,.78,.040),(.74,.78,.040),(1.02,.45,.047),(.34,.45,.047)):
                    w=2*np.pi*k/7+q;c=a-d*.05+(u*np.cos(w)+v*np.sin(w))*r*rr;P+=[c+d*(h-.006),c+d*(h+.002)]
                M.hull(P,GRA,0)
def ear(M,x,y,z,r,prof,seg=28):
    for s in (1,-1):M.turn((s*x,y,z),(s*(x+.1),y,z),[(a,b*r,c) for a,b,c in prof],seg,.003)
