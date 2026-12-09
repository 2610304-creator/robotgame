import os,sys,math,json
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'build_joints.py')).read())
def mat(name,base,met,rough,coat=0,emit=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=rough
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05
    return m
M={'car':mat('car',(.45,.01,.03),.5,.32,1),'silver':mat('silver',(.62,.64,.68),.95,.22),'graphite':mat('gr',(.05,.055,.065),.8,.3),'dark':mat('dk',(.015,.015,.02),.5,.45)}
for n,mt in PARTS.items():
    o=bpy.data.objects[n]; o.data.materials.clear(); o.data.materials.append(M[mt])
    if any(n.startswith(h+'_') for h in os.environ.get('HIDE','').split(',') if h): o.hide_render=True
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.58,.62,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
def light(t,loc,rot,e,size=1):
    l=bpy.data.lights.new('l',t); l.energy=e
    if t=='AREA': l.size=size
    o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
light('SUN',(0,0,0),(math.radians(50),math.radians(10),math.radians(-30)),3.0)
light('AREA',(1.2,-1.5,1.4),(math.radians(55),0,math.radians(40)),60,1.5)
S.render.engine='CYCLES'; S.cycles.samples=24; S.cycles.use_denoising=True
S.render.resolution_x=520; S.render.resolution_y=520
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera=cam; cam.data.lens=85
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
tgt=G(*__import__("ast").literal_eval(a[0])) if a else G(0,.1,0)
views=__import__("ast").literal_eval(a[1]) if len(a)>1 else [[0,.3,1.8],[1.3,.4,1.3],[1.8,.3,0],[-1,.6,-1.4]]
for i,(x,y,z) in enumerate(views):
    cam.location=G(x,y,z); d=(tgt-cam.location); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    S.render.filepath=os.path.join(D,'v%d.png'%i); bpy.ops.render.render(write_still=True)
