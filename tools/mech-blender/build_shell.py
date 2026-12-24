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
# (V350: a wide one; one unit here is 1.75 on a robot, so the closed part covers chest and upper arms, tongues and runs go on to forearms and shins)
def splash(M,seed,arms,tris):
    import random;R=random.Random(seed);B=[(0,0,-.03,.24),(.2,.16,-.04,.2),(-.22,.1,-.04,.2),(.08,-.24,-.03,.2),(-.16,-.22,-.03,.18)]
    for k in range(38):  # the closed part: wide, flat below (no lumps on the thighs), uneven
        a=k*2.39996+.3*R.random();d=.10+.52*math.sqrt((k+.5)/38);s=math.sin(a);r=.085+.125*R.random()**1.6;B.append((math.cos(a)*d*1.06,s*d*(.95 if s>0 else .44),-.05+.03*R.random(),r))
    for k in range(9):  # thick folds and lobes that slid down over it and stopped, the longest hang over the lower edge
        x0=-.52+.13*k+.05*R.random();y0=.34-.5*x0*x0-.2*R.random();l=.30+.34*R.random();n=9;b=R.uniform(-.12,.12);w=.060+.030*R.random()
        for q in range(n):f=q/(n-1);B.append((x0+b*f,y0-l*f,.035-.015*f,w*(.75+.5*f)))
    for k in range(arms):  # tongues thrown out from the middle, thinner outwards, a thick drop at the end of each
        a=(k+.6*R.random())*TAU/arms;l=.70+.34*R.random()**1.2;n=12;w=.05+.035*R.random();b=R.uniform(-.2,.2)
        for q in range(n):
            f=q/(n-1);c=a+b*f*f;d=.46+(l-.46)*f;B.append((math.cos(c)*d,math.sin(c)*d-.07*f*f,-.03-.01*f,w*(1.5-.95*f)))
        B.append((math.cos(a+b)*(l+.01),math.sin(a+b)*(l+.01)-.07,-.022,w*(.75+.35*R.random())))
        if R.random()<.7:d=l+.05+.09*R.random();s=.022+.022*R.random();B.append((math.cos(a+b)*d,math.sin(a+b)*d-.08,-.008,s))   # a drop that flew on
    for x,l,w in ((-.56,.42,.045),(-.42,.62,.05),(-.33,1.0,.058),(-.21,.45,.042),(-.08,.12,.05),(.07,.2,.045),(.24,.5,.04),(.33,.95,.055),(.43,.55,.045),(.54,.7,.05)):  # runs
        x+=R.uniform(-.04,.04);l*=R.uniform(.85,1.1);y0=-.20-.08*R.random()+.25*x*x;l=min(l,1.5+y0);n=int(l/.035)
        for q in range(n):f=q/(n-1);B.append((x+.025*math.sin(f*5+x*9),y0-l*f,-.025-.012*f,w*(1.15-.55*f)))
        B.append((x+.025*math.sin(5+x*9),y0-l-.015,-.014,w*.9))
    flow(M,B,[((0,0,0),(0,0,-1))],res=.026,tris=tris,seed=seed,grain=.004)
def m_sp0(M):splash(M,4,17,6800)
def m_sp1(M):splash(M,11,15,6800)
# what flies off: set splashes, smooth outside, broken where they tore off
def m_r0(M):flow(M,[(0,0,0,.40),(.34,.10,.04,.28),(-.34,.06,-.05,.27),(.06,.02,.33,.22),(-.1,.12,-.30,.23),(.56,.04,.1,.15),(-.55,.0,.02,.13)],[((0,-.12,0),(.12,-1,.05))],res=.055,tris=420,seed=1,grain=.010)
def m_r1(M):flow(M,[(0,0,0,.36),(.18,.24,.06,.25),(-.22,.16,-.08,.24),(.02,.30,-.16,.2)]+drip(.05,-.2,.05,.42,.17),[((-.02,0,-.12),(-.2,.1,-1))],res=.05,tris=360,seed=2,grain=.010)
def m_r2(M):flow(M,[(0,0,0,.28),(.26,.05,.05,.22),(-.24,.04,0,.2),(.46,.02,.1,.14),(-.05,.12,.16,.17)],[((0,-.08,0),(-.1,-1,.1))],res=.045,tris=260,seed=3,grain=.008)
