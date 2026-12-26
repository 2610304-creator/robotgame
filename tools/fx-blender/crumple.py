# Crumpled sheet metal, pressed in Blender: python crumple.py  ->  src/11a-crumple-data.js
# A round steel sheet of flat facets lies on a ring and an angular block (fist, forearm, elbow) is driven into it. The sheet may slide in over the
# ring but hardly stretch, so it folds: that is what a dented car panel does. Kept per point: place on the disc and how deep it went (1 = deepest).
# The rim stays where it was and nothing ever comes out of the sheet.
import bpy,math,random,json,sys,os
from mathutils import Vector,Euler
from mathutils.geometry import delaunay_2d_cdt
RIM=12;SLOPE=2.2
def sheet(rnd):
    P=[(math.cos(2*math.pi*(i+.0)/RIM),math.sin(2*math.pi*i/RIM)) for i in range(RIM)]
    tries=0
    while len(P)<RIM+22 and tries<6000:
        tries+=1;r=math.sqrt(rnd.random())*.86;a=rnd.random()*2*math.pi;p=(r*math.cos(a),r*math.sin(a));gap=.24+.13*r
        if all(math.hypot(p[0]-q[0],p[1]-q[1])>gap for q in P):P.append(p)
    v,e,f,*_=delaunay_2d_cdt([Vector(p) for p in P],[],[],0,1e-5)
    return [(p.x,p.y) for p in v],[tuple(t) for t in f]
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name,verts,faces):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o);return o
def block(kind,rnd):
    # half sizes of the block and how it is turned
    s,rot={'fist':((.34,.26,.3),(.25,.2)),'arm':((.62,.17,.25),(.1,.35)),'elbow':((.3,.3,.3),(.6,.55)),'edge':((.5,.24,.3),(.65,.1))}[kind]
    c=[(x*s[0],y*s[1],z*s[2]) for z in(-1,1) for y in(-1,1) for x in(-1,1)];E=Euler((rot[0]*rnd.choice((-1,1)),rot[1]*rnd.choice((-1,1)),rnd.random()*6.28)).to_matrix();c=[E@Vector(p) for p in c]
    o=obj('die',[tuple(p) for p in c],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]);return o,-min(p.z for p in c)
def press(kind,seed,deep):
    clear();rnd=random.Random(seed);sc=bpy.context.scene;sc.frame_start=1;sc.frame_end=60;V,F=sheet(rnd)
    S=obj('sheet',[(x*1.18,y*1.18,rnd.uniform(-.012,.012)) for x,y in V],F)
    # the ring under it
    n=48;R=[];RF=[]
    for i in range(n):
        a=2*math.pi*i/n
        for r,z in((.97,-.05),(1.6,-.05),(1.6,-.6),(.97,-.6)):R.append((r*math.cos(a),r*math.sin(a),z))
        for k in range(4):RF.append((i*4+k,((i+1)%n)*4+k,((i+1)%n)*4+(k+1)%4,i*4+(k+1)%4))
    ring=obj('ring',R,RF);die,low=block(kind,rnd)
    x,y=rnd.uniform(-.12,.12),rnd.uniform(-.12,.12)
    for f,z in((1,.06),(34,-deep),(60,-deep)):die.location=(x,y,low+z);die.keyframe_insert('location',frame=f)
    for o in(ring,die):
        o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.015;o.collision.cloth_friction=8 if o is die else 3
    c=S.modifiers.new('cloth','CLOTH');q=c.settings;q.quality=24;q.mass=.5;q.air_damping=2
    q.bending_model='ANGULAR';q.tension_stiffness=q.compression_stiffness=900;q.shear_stiffness=500;q.bending_stiffness=2.5;q.tension_damping=q.compression_damping=q.shear_damping=30;q.bending_damping=4
    c.collision_settings.distance_min=.012;c.collision_settings.collision_quality=6
    for f in range(1,61):sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();e=S.evaluated_get(dg);M=e.to_mesh();Z=[p.co.z for p in M.vertices];XY=[(p.co.x,p.co.y) for p in M.vertices]
    base=sum(Z[i] for i in range(len(V)) if math.hypot(*V[i])>.99)/RIM
    st=[];
    for t in F:
        for a,b in((0,1),(1,2),(2,0)):
            i,j=t[a],t[b];L0=1.18*math.dist(V[i],V[j]);L=math.dist((*XY[i],Z[i]),(*XY[j],Z[j]));st.append(L/L0)
    H=[]
    for (u,v),z in zip(V,Z):
        r=math.hypot(u,v);H.append(0 if r>.99 else max(0,(base-z))*min(1,(1-r)/.16))
    k=max(H);H=[h/k for h in H]
    # no facet steeper than SLOPE for a depth of 1: a steep facet would be a stretched one once the rim is held
    for _ in range(200):
        for t in F:
            (ax,ay),(bx,by),(cx,cy)=[V[i] for i in t];a,b,c=[H[i] for i in t];d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
            g=math.hypot((b-a)*(cy-ay)-(c-a)*(by-ay),(c-a)*(bx-ax)-(b-a)*(cx-ax))/abs(d)
            if g>SLOPE:
                l=min(a,b,c)
                for i in t:H[i]=l+(H[i]-l)*SLOPE/g
    q=max(H);return V,F,[h/q for h in H],k,max(st),min(st)
OUT=[]
# a sheet counts only if it kept its length (between 94 and 104 percent on every edge): others were torn about by the simulation
WANT=['fist','arm','elbow','edge','fist','arm','elbow','edge'];seed=int(sys.argv[1]) if len(sys.argv)>1 else 1
for kind in WANT:
    for go in range(12):
        seed+=1;V,F,H,k,mx,mn=press(kind,seed,.4 if kind=='arm' else .46)
        if mn>.94 and mx<1.04 and k>.14:break
    else:raise SystemExit('no good sheet for '+kind)
    # steepest facet for a depth of 1: tells how much a dent of a given depth lengthens the sheet
    sl=0
    for t in F:
        (ax,ay),(bx,by),(cx,cy)=[V[i] for i in t];a,b,c=[H[i] for i in t];d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
        gx=((b-a)*(cy-ay)-(c-a)*(by-ay))/d;gy=((c-a)*(bx-ax)-(b-a)*(cx-ax))/d;sl=max(sl,math.hypot(gx,gy))
    print(kind,seed,'points',len(V),'facets',len(F),'depth %.2f sheet length %.2f..%.2f steepest %.2f'%(k,mn,mx,sl))
    F=[t if (V[t[1]][0]-V[t[0]][0])*(V[t[2]][1]-V[t[0]][1])-(V[t[2]][0]-V[t[0]][0])*(V[t[1]][1]-V[t[0]][1])>0 else (t[0],t[2],t[1]) for t in F]
    OUT.append({'v':[round(q*1000) for p,h in zip(V,H) for q in(p[0],p[1],h)],'f':[i for t in F for i in t],'s':round(sl,2)})
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/11a-crumple-data.js')
open(p,'w').write('// made by tools/fx-blender/crumple.py: sheet metal pressed in Blender. v = place on the disc (x, y) and depth, in thousandths; f = flat facets; s = steepest slope\nconst CRUMPLE='+json.dumps(OUT,separators=(',',':')).replace('"','')+';\n')
