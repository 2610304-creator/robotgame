# Slabshot's concrete round and the hand that holds his cannon.
# m_rb: the round, a ball (radius .62) of 24 cast concrete plates over a glowing core, the light stands in the joints between them.
# m_xr, m_xc: the target cast in: concrete that hit as a liquid, ran together over robot or car, dripped and set (one smooth piece, no steel).
# m_r0..m_r2: set splashes of the same stuff, thrown by the hit and when the crust breaks.
# m_hg: fingers and thumb of his hand closed round the barrel (hand coordinates; the barrel runs along z through GRIP, radius .165).
# Own data file: python3 build_armor.py am_rb am_r0 am_r1 am_r2 am_xr am_xc am_hg && python3 pack.py shell && node pack.mjs shell -> src/08b3c-shell-mesh.js
from armor_kit import *
import build_mech as _BM
TAU=2*math.pi;CON,CO2=17,18   # cast concrete, its darker broken faces
def m_rb(M):
    M.ball((0,0,0),.585,GLW,(0,0,1),20)
    g=.115;E=[(-1+g,-g),(g,1-g)]
    for ax in range(3):
        for sg in (1,-1):
            for u0,u1 in E:
                for v0,v1 in E:
                    um,vm=(u0+u1)/2,(v0+v1)/2;P=[]
                    for f,r0,r1 in ((1,.50,.585),(.78,.60,.625)):   # skirt, then the raised face
                        for u in (um+(u0-um)*f,um+(u1-um)*f):
                            for v in (vm+(v0-vm)*f,vm+(v1-vm)*f):
                                d=nrm(V(1,math.tan(u*math.pi/4),math.tan(v*math.pi/4)));d=np.roll(d*V(sg,1,1),ax)
                                P+=[tuple(d*r0),tuple(d*r1)]
                    M.hull(P,CON,.010)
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
        r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=q,plane_no=n,clear_outer=True);E=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)];bmesh.ops.triangle_fill(bm,edges=E,use_beauty=True,use_dissolve=False)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('flowm');bm.to_mesh(me);n0=len(bm.faces);bm.free()
    ob=bpy.data.objects.new('flowm',me);bpy.context.collection.objects.link(ob);want=tris if M.fine else tris*.28
    if n0>want:d=ob.modifiers.new('d','DECIMATE');d.ratio=want/n0
    bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(ob)
    P=np.array([v.co[:] for v in me.vertices]);F=[tuple(f.vertices) for f in me.polygons]
    M.add(P,F,pal,ang=52 if tris<1000 else 179)
def drip(x,y,z,l,r,sx=0,sz=0):   # a run that thins and ends in a drop
    n=max(3,int(l/(r*.75)));return [(x+sx*k/n,y-l*k/n,z+sz*k/n,r*(1-.5*k/n)) for k in range(n)]+[(x+sx,y-l,z+sz,r*.72)]
def limb(a,b,ra,rb,n,seed,wob=.10):   # crust round a limb: lumps on alternate sides of its axis
    import random;R=random.Random(seed);a=np.array(a,float);b=np.array(b,float);o=[]
    for k in range(n):
        t=k/(n-1);c=a+(b-a)*t;r=ra+(rb-ra)*t;q=k*2.4+seed;o.append((c[0]+math.cos(q)*wob,c[1],c[2]+math.sin(q)*wob,r*(.92+.2*R.random())))
    return o
def tongue(p,d,l,r,up=.35,n=7):   # a splash that set in the air: thrown out along d, bending down, a drop at its end
    p=np.array(p,float);d=nrm(np.array(d,float));o=[]
    for k in range(n+1):q=k/n;c=p+d*l*q+np.array((0,up*l*(q-1.5*q*q),0));o.append((*c,r*(1-.62*q)))
    return o+[(*(p+d*l*1.1+np.array((0,-.55*up*l,0))),r*.55)]
def m_xr(M):
    # round a stunned robot (root space: chest 3.6, shoulders 4.3, knees 1.5, right foot back at z -.78, left one forward at .58): a heavy billowing mass
    # round the trunk with runs hanging from it; head, forearms, knees and shins stay free, the feet stand in what ran down
    import random;R=random.Random(5);B=[(0,3.6,.05,.82),(0,3.05,.05,.70),(.25,3.85,.08,.55),(-.3,3.6,.1,.6)];N=40
    for k in range(N):   # billows, large above and small below
        h=1-2*(k+.5)/N;c=math.sqrt(1-h*h);a=k*2.39996+.4;s=(.21+.20*R.random())*(1+.22*h);e=.96+.12*R.random();B.append((math.cos(a)*c*1.04*e,3.42+h*.90,.06+math.sin(a)*c*.90*e,s))
    for k in range(17):  # runs over the billows: down the trunk and off its lower rim
        a=k*TAU/17+R.uniform(-.12,.12);y=3.3+.5*R.random();x,z=math.cos(a),math.sin(a)
        for q in range(7):f=q/6;w=math.sin(math.pi*min(1,.30+.55*f));B.append((x*(1.08*w+.06),y-f*(y-2.62),.06+z*(.94*w+.06),.15-.03*f))
        B+=drip(x*.86,2.70,.06+z*.72,.22+.75*R.random()**1.5,.13+.05*R.random())
    B+=limb((.85,4.12,.12),(1.25,3.86,.45),.33,.26,4,1,.05)+drip(1.28,3.74,.45,.55,.13)+drip(1.02,3.7,.40,.36,.10)       # the arm it ran over
    B+=limb((-.8,3.75,.2),(-1.08,3.72,.45),.26,.20,3,2,.03)+drip(-1.08,3.6,.45,.34,.10)
    # thighs: a coat in front that ends in long runs
    for (hx,hz),(kx,kz) in (((.45,.0),(.56,-.10)),((-.36,.05),(-.45,.66))):
        for k in range(6):a=k*TAU/6+.3;l=.45+.75*R.random();B+=drip(hx+math.cos(a)*.36,2.62,hz+math.sin(a)*.36,l,.17+.05*R.random(),(kx-hx)*l/1.25,(kz-hz)*l/1.25)
    # feet: it spread on the ground and climbs the ankles
    for x,z,sd in ((.72,-.78,1),(-.62,.62,2)):
        for k in range(15):a=k*2.39996+sd;d=.12+.66*math.sqrt(k/15);B.append((x+math.cos(a)*d,.06,z+math.sin(a)*d*1.1,.27-.11*k/15+.05*R.random(),.55))
        for k in range(5):a=k*TAU/5+sd;h=.25+.35*R.random();B+=[(x+math.cos(a)*(.34-.1*q),.1+h*q,z+math.sin(a)*(.34-.1*q),.17-.07*q) for q in (0,.33,.66,1)]
    for k in range(7):q=k/6;B.append((.55-1.0*q,.04,-.4+.75*q+.1*math.sin(k*2),.17+.06*R.random(),.5))
    # splashes that set as they flew
    for p,d,l,s in (((.35,3.8,.7),(.45,.45,1),1.15,.24),((-.55,3.4,.75),(-.75,.3,1),.95,.21),((-.45,3.9,-.5),(-.7,.5,-1),.9,.20)):B+=tongue(p,d,l,s,.45)
    flow(M,B,[((0,.0,0),(0,-1,0))],res=.06,tris=8600,seed=3,grain=.010)
def m_xc(M):
    # over a car (half width .95, half length 2.2, roof about 1.25): poured over the roof, runs down both flanks and stands round the wheels
    import random;R=random.Random(9);B=[]
    for k in range(34):
        x=(R.random()*2-1)*.72;z=(R.random()*2-1)*1.45;B.append((x,1.12-.28*abs(z/1.45)**2-.12*abs(x),z,.27+.17*R.random()))
    for sx in (1,-1):
        for k in range(11):z=-1.65+k*.33+R.random()*.1;B+=drip(sx*(.86+.08*R.random()),.98-.2*abs(z/1.6)**2,z,.45+.42*R.random(),.17+.07*R.random(),sx*.06)
        for k in range(9):B.append((sx*(1.02+.12*R.random()),.10,-1.7+k*.42,.25+.07*R.random(),.6))
    for sz in (1,-1):
        for k in range(9):B.append((-.72+k*.18,.88,sz*(1.62+.1*R.random()),.24+.06*R.random()))
        for k in range(5):B+=drip(-.66+k*.33,.80,sz*1.86,.3+.35*R.random(),.20,0,sz*.10)
    flow(M,B,[((0,0,0),(0,-1,0))],res=.065,tris=5600,seed=7,grain=.010)
# what flies off: set splashes, smooth outside, broken where they tore off
def m_r0(M):flow(M,[(0,0,0,.40),(.34,.10,.04,.28),(-.34,.06,-.05,.27),(.06,.02,.33,.22),(-.1,.12,-.30,.23),(.56,.04,.1,.15),(-.55,.0,.02,.13)],[((0,-.12,0),(.12,-1,.05))],res=.055,tris=420,seed=1,grain=.010)
def m_r1(M):flow(M,[(0,0,0,.36),(.18,.24,.06,.25),(-.22,.16,-.08,.24),(.02,.30,-.16,.2)]+drip(.05,-.2,.05,.42,.17),[((-.02,0,-.12),(-.2,.1,-1))],res=.05,tris=360,seed=2,grain=.010)
def m_r2(M):flow(M,[(0,0,0,.28),(.26,.05,.05,.22),(-.24,.04,0,.2),(.46,.02,.1,.14),(-.05,.12,.16,.17)],[((0,-.08,0),(-.1,-1,.1))],res=.045,tris=260,seed=3,grain=.008)
