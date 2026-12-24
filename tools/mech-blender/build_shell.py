# Slabshot's concrete round and the hand that holds his cannon.
# m_rb: the round, a pointed cannon shell of cast concrete with steel driving bands and a burning tracer in its base.
# m_sp0, m_sp1: the splash on the target: concrete that hit as a liquid, spread round the spot, ran down and set (no steel).
# m_r0..m_r2: set splashes of the same stuff, thrown by the hit and when the crust breaks.
# m_hg: fingers and thumb of his hand closed round the barrel (hand coordinates; the barrel runs along z through GRIP, radius .165).
# Own data file: python3 build_armor.py am_rb am_r0 am_r1 am_r2 am_sp0 am_sp1 am_hg && python3 pack.py shell && node pack.mjs shell -> src/08b3c-shell-mesh.js
from armor_kit import *
import build_mech as _BM
TAU=2*math.pi;CON,CO2=17,18   # cast concrete, its darker broken faces
def m_rb(M):
    # a cannon shell, tip along +z: pointed nose, cast concrete body, two steel driving bands, a glowing groove, boat tail with the burning tracer in its base
    R=.36;z0=-1.10;og=[]
    for k in range(15):   # tangent ogive from z .02 to the tip
        q=k/14;L=1.34;rho=(R*R+L*L)/(2*R);og.append((1.12+L*q,max(.012,math.sqrt(rho*rho-(L*q)**2)+R-rho),CON if q<.72 else STL))
    P=[(0,.17,GLW),(.03,.17,GLW),(.031,.27,GRA),(.05,.285,GRA),(.30,.345,CON),(.36,R,CON),(.46,R,GUN),(.465,R+.030,GUN),(.56,R+.030,GUN),(.565,R,CON),(.62,R,GUN),(.625,R+.030,GUN),(.72,R+.030,GUN),(.725,R,CON),(.94,R,GRA),(.955,R-.035,GLW),(1.005,R-.035,GRA),(1.02,R,CON)]
    M.lathe((0,0,z0),(0,0,z0+3),P+og,40,ang=32)
GRIP=(-.270,-.285);GR=.165
def m_hg(M):
    c=np.array(GRIP)
    def seg(p,a,L):q=np.array(p)+L*np.array((-math.sin(a),-math.cos(a)));return q
    def far(p,q):
        d=q-p;t=np.clip(((c-p)@d)/(d@d),0,1);return np.linalg.norm(p+t*d-c)
    FZ=[.16,.053,-.053,-.16];FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]]
    for f,z in enumerate(FZ):   # each joint bends as far as the barrel lets it
        p=np.array((-.01,-.3));A=_BM.mat((-.01,-.3,z));a0=0
        for i,L in enumerate(FL[f]):
            w=.085*(1-.07*i);R=GR+w/2+.004;a=a0
            while a<a0+1.5 and far(p,seg(p,a+.01,L))>R:a+=.01
            J=A@_BM.mat(R=_BM.rot('Z',-(a-a0)));_BM.phalanx(M,J,L,w,(.08 if f==3 else .092)*(1-.07*i),i==2,'m');A=J@_BM.mat((0,-L,0));p=seg(p,a,L);a0=a
    # thumb: round the other way, under the barrel
    p=np.array((-.075,-.165));a=2.75;b=0
    for i,L in enumerate((.13,.11)):
        w=.08*(1-.07*i);R=GR+w/2+.004
        while a>1.0 and far(p,seg(p,a-.01,L))>R:a-=.01
        J=_BM.mat((*p,.175))@_BM.mat(R=_BM.rot('Z',-a))@_BM.mat(R=_BM.rot('Y',math.pi));_BM.phalanx(M,J,L,w,.085,i==1,'m');p=seg(p,a,L)
    M.M=np.eye(4)
# ---- concrete that hit as a liquid and has set: Blender metaballs run together, then a fine uneven skin ----
def flow(M,B,cut=(),res=.075,tris=5200,seed=0,grain=.012,pal=CON):
    # B: balls (x,y,z,r[,squash in y]); cut: planes (point, normal), the side the normal points to is broken off; r is the radius a ball has on its own
    import random;R=random.Random(seed)
    for o in list(bpy.data.objects):
        if o.name.startswith('flow'):bpy.data.objects.remove(o)
    mb=bpy.data.metaballs.new('flow');mb.resolution=mb.render_resolution=res if M.fine else res*1.7;mb.threshold=.6;ob=bpy.data.objects.new('flow',mb);bpy.context.collection.objects.link(ob)
    for b in B:
        e=mb.elements.new();e.type='ELLIPSOID';e.co=b[:3];e.radius=b[3]/.70;e.stiffness=4.5;q=b[4] if len(b)>4 else 1;e.size_x=e.size_z=1;e.size_y=q
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));bm=bmesh.new();bm.from_mesh(me);bpy.data.objects.remove(ob)
    bmesh.ops.triangulate(bm,faces=bm.faces);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.004);bm.normal_update()
    from mathutils import noise
    for v in bm.verts:   # sand and small runs: finer along the fall line than across it
        c=v.co;h=noise.noise(Vector((c.x*5+seed,c.y*1.7,c.z*5)))*.7+noise.noise(Vector((c.x*13,c.y*7+seed,c.z*13)))*.45;v.co=c+v.normal*h*grain*2
    for k,(q,n) in enumerate(cut):
        r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=q,plane_no=n,clear_outer=True);E=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)];E and tris<1000 and bmesh.ops.triangle_fill(bm,edges=E,use_beauty=True,use_dissolve=False)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('flowm');bm.to_mesh(me);n0=len(bm.faces);bm.free()
    ob=bpy.data.objects.new('flowm',me);bpy.context.collection.objects.link(ob);want=tris if M.fine else tris*.28
    if n0>want:d=ob.modifiers.new('d','DECIMATE');d.ratio=want/n0
    bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(ob)
    P=np.array([v.co[:] for v in me.vertices]);F=[tuple(f.vertices) for f in me.polygons]
    M.add(P,F,pal,ang=52 if tris<1000 else 179)
def drip(x,y,z,l,r,sx=0,sz=0):   # a run that thins and ends in a drop
    n=max(3,int(l/(r*.75)));return [(x+sx*k/n,y-l*k/n,z+sz*k/n,r*(1-.5*k/n)) for k in range(n)]+[(x+sx,y-l,z+sz,r*.72)]
# a splash on a wall: x, y the wall (y up), z how far it stands off; open at the back. The game lays it over the skin of whatever was hit (crustLay in 16a)
def splash(M,seed,arms,tris):
    import random;R=random.Random(seed);B=[(0,0,-.02,.30),(.16,.12,-.04,.24),(-.18,.06,-.04,.25),(.05,-.19,-.03,.25),(-.10,-.15,-.03,.20)]
    for k in range(11):a=k*2.39996;d=.20+.22*R.random();B.append((math.cos(a)*d,math.sin(a)*d*.95,-.05,.15+.07*R.random()))
    for k in range(arms):  # tongues thrown out from the middle, thinner outwards, a thick drop at the end of each
        a=(k+.5*R.random())*TAU/arms;l=.52+.42*R.random()**1.3;n=9;w=.075+.045*R.random();b=R.uniform(-.25,.25)
        for q in range(n):
            f=q/(n-1);c=a+b*f*f;d=.30+(l-.30)*f;B.append((math.cos(c)*d,math.sin(c)*d-.10*f*f,-.035-.01*f,w*(1.25-.75*f)))
        B.append((math.cos(a+b)*(l+.02),math.sin(a+b)*(l+.02)-.10,-.03,w*(.85+.3*R.random())))
        if R.random()<.7:d=l+.10+.13*R.random();s=.035+.03*R.random();B.append((math.cos(a+b)*d,math.sin(a+b)*d-.12,-.015,s))   # a drop that flew on
    for x,l,w in ((-.33,.62,.085),(-.12,.95,.10),(.10,.70,.08),(.27,1.02,.095),(.45,.48,.07)):  # runs
        x+=R.uniform(-.05,.05);l*=R.uniform(.8,1.12);n=int(l/.05);y0=-.22-.1*R.random()
        for q in range(n):f=q/(n-1);B.append((x+.03*math.sin(f*5+x*9),y0-l*f,-.03-.015*f,w*(1.1-.55*f)))
        B.append((x+.03*math.sin(5+x*9),y0-l-.02,-.02,w*.95))
    flow(M,B,[((0,0,0),(0,0,-1))],res=.034,tris=tris,seed=seed,grain=.006)
def m_sp0(M):splash(M,4,11,4200)
def m_sp1(M):splash(M,11,9,4200)
# what flies off: set splashes, smooth outside, broken where they tore off
def m_r0(M):flow(M,[(0,0,0,.40),(.34,.10,.04,.28),(-.34,.06,-.05,.27),(.06,.02,.33,.22),(-.1,.12,-.30,.23),(.56,.04,.1,.15),(-.55,.0,.02,.13)],[((0,-.12,0),(.12,-1,.05))],res=.055,tris=420,seed=1,grain=.010)
def m_r1(M):flow(M,[(0,0,0,.36),(.18,.24,.06,.25),(-.22,.16,-.08,.24),(.02,.30,-.16,.2)]+drip(.05,-.2,.05,.42,.17),[((-.02,0,-.12),(-.2,.1,-1))],res=.05,tris=360,seed=2,grain=.010)
def m_r2(M):flow(M,[(0,0,0,.28),(.26,.05,.05,.22),(-.24,.04,0,.2),(.46,.02,.1,.14),(-.05,.12,.16,.17)],[((0,-.08,0),(-.1,-1,.1))],res=.045,tris=260,seed=3,grain=.008)
