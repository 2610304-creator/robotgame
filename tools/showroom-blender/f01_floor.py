# Open World 2 floor: a 64 m machine-deck tile modelled in Blender and baked top-down into two tileable maps
# (albedo with ambient occlusion, and the surface normal) for the map-2 ground and platform decks.
# Armour plates of 8/16 m on an 8 m grid with 0.3 m seams, tread plates, bolt rows, vent grilles, hatches with lit rings,
# a service trench with grating and pipes, hazard stripes and small marker lights. Rendered with the tile copied 3x3
# so occlusion wraps at the edges. Writes out/floor_a.png and out/floor_n.png (Blender x -> game x, Blender y -> game -z).
import bpy,bmesh,math,random,os
D=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(D,'out');os.makedirs(OUT,exist_ok=True)
T=64.0;R=random.Random(64001)
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
bm=bmesh.new();MT=[]
def mat(name,c,e=0.0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=.6
    if e:
        k='Emission Color' if 'Emission Color' in p.inputs else 'Emission';p.inputs[k].default_value=(*c,1);p.inputs['Emission Strength'].default_value=e
    MT.append(m);return len(MT)-1
G1=mat('g1',(.34,.36,.39));G2=mat('g2',(.27,.29,.32));G3=mat('g3',(.42,.43,.45));DK=mat('dk',(.05,.055,.06));YL=mat('yl',(.62,.45,.08))
BK=mat('bk',(.03,.03,.03));CY=mat('cy',(.2,.85,1.0),3.0);AM=mat('am',(1.0,.6,.2),3.0);RU=mat('ru',(.33,.24,.19));BR=mat('br',(.5,.4,.22))
def box(x0,x1,y0,y1,z0,z1,m,bev=0.0):
    vs=[bm.verts.new(v) for v in [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]]
    fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];out=[]
    for f in fs:
        F=bm.faces.new([vs[i] for i in f]);F.material_index=m;out.append(F)
    if bev>0:
        es=list({e for F in out for e in F.edges if all(v in vs for v in e.verts)})
        bmesh.ops.bevel(bm,geom=es,offset=bev,segments=1,affect='EDGES')
def cyl(x,y,z0,z1,r,m,seg=10,ax='z',L=None):
    if ax=='z':
        ret=bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=z1-z0)
        bmesh.ops.translate(bm,verts=ret['verts'],vec=(x,y,(z0+z1)/2))
    else:# along x, length L, centre (x,y,z0)
        ret=bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=L)
        bmesh.ops.rotate(bm,verts=ret['verts'],cent=(0,0,0),matrix=__import__('mathutils').Matrix.Rotation(math.pi/2,3,'Y'))
        bmesh.ops.translate(bm,verts=ret['verts'],vec=(x,y,z0))
    for f in {f for v in ret['verts'] for f in v.link_faces}:f.material_index=m
# base deck under everything (dark seams show through the gaps)
box(0,T,0,T,-.4,0,DK)
# service trench along x through y 30..34: dark floor, pipes, grating bars, hazard edges
box(0,T,30,34,0,.02,BK)
for py,r,m in((31.0,.45,G2),(32.3,.35,RU),(33.3,.25,BR)):cyl(T/2,py,.5,0,r,m,ax='x',L=T)
for x in [i*1.0+.5 for i in range(64)]:box(x-.08,x+.08,30,34,.68,.75,G3)
for x in (0.0,T):pass
for k in range(32):
    x=k*2.0;box(x,x+1,29.4,29.8,.4,.46,YL if k%2 else BK);box(x,x+1,34.2,34.6,.4,.46,YL if k%2 else BK)
# plates on the 8 m grid outside the trench rows
used=set()
cells=[(i,j) for i in range(8) for j in range(8) if j not in (3,4)]
R.shuffle(cells)
def plate(x0,x1,y0,y1):
    g=.15;x0+=g;x1-=g;y0+=g;y1-=g;h=R.choice((.32,.36,.4));m=R.choice((G1,G1,G2,G3,G1));box(x0,x1,y0,y1,0,h,m,bev=.07)
    w,d=x1-x0,y1-y0;u=R.random()
    if u<.22:# tread: raised diagonal ridges
        for a in range(int(w/1.2)):
            for b in range(int(d/1.2)):
                cx,cy=x0+.6+a*1.2,y0+.6+b*1.2;o=.3 if (a+b)%2 else -.3
                box(cx-.35,cx+.35,cy-.07+o*.2,cy+.07+o*.2,h,h+.05,m)
    elif u<.4:# vent grille: dark pit with slats
        vx0,vx1,vy0,vy1=x0+w*.2,x1-w*.2,y0+d*.25,y1-d*.25;box(vx0,vx1,vy0,vy1,h,h+.02,BK)
        s=vx0+.3
        while s<vx1-.2:box(s,s+.18,vy0,vy1,h+.02,h+.14,G2);s+=.6
        for (a,b) in ((vx0-.25,vx0),(vx1,vx1+.25)):box(a,b,vy0-.25,vy1+.25,h,h+.16,G3)
        box(vx0,vx1,vy0-.25,vy0,h,h+.16,G3);box(vx0,vx1,vy1,vy1+.25,h,h+.16,G3)
    elif u<.55:# hatch: ring, lit inner ring, cross bars
        cx,cy=(x0+x1)/2,(y0+y1)/2;r=min(w,d)*.32;cyl(cx,cy,h,h+.12,r+.35,G3,seg=24);cyl(cx,cy,h+.12,h+.16,r,AM if R.random()<.4 else CY,seg=24);cyl(cx,cy,h+.16,h+.24,r-.3,G2,seg=24)
        box(cx-r+.4,cx+r-.4,cy-.18,cy+.18,h+.24,h+.32,G3);box(cx-.18,cx+.18,cy-r+.4,cy+r-.4,h+.24,h+.32,G3)
    elif u<.7:# sub-panels with lines
        n=R.choice((2,3));
        for a in range(n):
            for b in range(n):
                px0,px1=x0+.5+a*(w-1)/n,x0+.5+(a+1)*(w-1)/n;py0,py1=y0+.5+b*(d-1)/n,y0+.5+(b+1)*(d-1)/n
                box(px0+.06,px1-.06,py0+.06,py1-.06,h,h+R.choice((.04,.08,.1)),R.choice((G1,G2,G3)))
    elif u<.8:# hazard-striped loading pad
        box(x0+.6,x1-.6,y0+.6,y1-.6,h,h+.03,YL)
        k=0;s=x0+.6
        while s<x1-1.2:box(s,s+.7,y0+.6,y1-.6,h+.03,h+.05,BK);s+=1.4
        box(x0+1.6,x1-1.6,y0+1.6,y1-1.6,h+.03,h+.07,G2)
    else:# rust-stained plain plate
        box(x0+w*.1,x0+w*R.uniform(.4,.8),y0+d*.1,y0+d*R.uniform(.3,.7),h,h+.01,RU)
    # bolts round the rim, marker lights at some corners
    for t in [i/ max(1,int(w/2)) for i in range(int(w/2)+1)]:
        for yy in (y0+.35,y1-.35):cyl(x0+.35+(w-.7)*t,yy,h,h+.08,.09,G3,seg=6)
    for t in [i/ max(1,int(d/2)) for i in range(1,int(d/2))]:
        for xx in (x0+.35,x1-.35):cyl(xx,y0+.35+(d-.7)*t,h,h+.08,.09,G3,seg=6)
    if R.random()<.3:cyl(x1-.9,y1-.9,h,h+.1,.22,CY if R.random()<.7 else AM,seg=8)
for (i,j) in cells:
    if (i,j) in used:continue
    sz=R.random()
    if sz<.3 and i%2==0 and (i+1,j) not in used and j not in (2,5) and (i,j+1) not in used and (i+1,j+1) not in used and j+1 not in (3,4) and j+1<8:
        for a in (0,1):
            for b in (0,1):used.add((i+a,j+b))
        plate(i*8,i*8+16,j*8,j*8+16)
    elif sz<.55 and i<7 and (i+1,j) not in used:
        used.add((i,j));used.add((i+1,j));plate(i*8,i*8+16,j*8,j*8+8)
    else:
        used.add((i,j));plate(i*8,i*8+8,j*8,j*8+8)
# long walkway plates either side of the trench
for i in range(8):
    plate(i*8,i*8+8,24,29.55);plate(i*8,i*8+8,34.45,40)
me=bpy.data.meshes.new('tile');bm.to_mesh(me)
for m in MT:me.materials.append(m)
S=bpy.context.scene;objs=[]
for a in (-1,0,1):
    for b in (-1,0,1):
        o=bpy.data.objects.new('t%d%d'%(a,b),me);o.location=(a*T,b*T,0);S.collection.objects.link(o);objs.append(o)
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=T;co=bpy.data.objects.new('c',cam);co.location=(T/2,T/2,30);S.collection.objects.link(co);S.camera=co
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=48;S.render.resolution_x=S.render.resolution_y=1024;S.render.resolution_percentage=100
S.view_settings.view_transform='Standard';S.render.image_settings.file_format='PNG'
if not S.world:S.world=bpy.data.worlds.new('w')
S.world.use_nodes=True;bg=S.world.node_tree.nodes['Background'];bg.inputs['Color'].default_value=(1,1,1,1);bg.inputs['Strength'].default_value=1.0
S.render.filepath=os.path.join(OUT,'floor_a.png');bpy.ops.render.render(write_still=True)
# normal pass: every material replaced by an emission of the geometry normal mapped to 0..1
nm=bpy.data.materials.new('nrm');nm.use_nodes=True;N=nm.node_tree.nodes;L=nm.node_tree.links
for n in list(N):N.remove(n)
geo=N.new('ShaderNodeNewGeometry');mul=N.new('ShaderNodeVectorMath');mul.operation='MULTIPLY_ADD';mul.inputs[1].default_value=(.5,.5,.5);mul.inputs[2].default_value=(.5,.5,.5)
em=N.new('ShaderNodeEmission');out=N.new('ShaderNodeOutputMaterial');L.new(geo.outputs['Normal'],mul.inputs[0]);L.new(mul.outputs[0],em.inputs['Color']);L.new(em.outputs[0],out.inputs[0])
for i in range(len(me.materials)):me.materials[i]=nm
bg.inputs['Strength'].default_value=0.0;S.view_settings.view_transform='Raw';S.cycles.samples=8;S.render.filter_size=.8
S.render.filepath=os.path.join(OUT,'floor_n.png');bpy.ops.render.render(write_still=True)
print('floor tile done')
