# preview renders (Cycles): python render.py -- SCRIPT 'views' out_prefix
import os,sys,ast
D=os.path.dirname(os.path.abspath(__file__))
ARGV=sys.argv[sys.argv.index('--')+1:]
exec(open(os.path.join(D,'kit.py')).read())
clear_scene()
for scr in ARGV[0].split(','): exec(open(os.path.join(D,scr)).read())
build_objects(mirror=True)
S=bpy.context.scene
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.62,.65,.7,1); bg.inputs[1].default_value=.9
def light(t,loc,rot,e,size=1):
    l=bpy.data.lights.new('l',t); l.energy=e
    if t=='AREA': l.size=size
    o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
light('SUN',(0,0,0),(math.radians(40),math.radians(15),math.radians(-35)),3.2)
light('AREA',(4,-5,5),(math.radians(50),0,math.radians(38)),900,4)
light('AREA',(-5,4,3),(math.radians(60),0,math.radians(-140)),300,4)
fl=bpy.data.meshes.new('fl'); bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=30); bm.to_mesh(fl); fo=bpy.data.objects.new('fl',fl); S.collection.objects.link(fo)
fm=bpy.data.materials.new('floor'); fm.use_nodes=True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.5,.52,.55,1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.6; fl.materials.append(fm)
S.render.engine='CYCLES'; S.cycles.samples=int(os.environ.get('SPP','20')); S.cycles.use_denoising=True; S.cycles.device='CPU'
S.render.resolution_x=int(os.environ.get('RX','900')); S.render.resolution_y=int(os.environ.get('RY','560'))
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera=cam; cam.data.lens=float(os.environ.get('LENS','50'))
for i,v in enumerate(ast.literal_eval(ARGV[1])):
    cam.location=G(*v[:3]); d=(G(*v[3:6])-cam.location); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    S.render.filepath=os.path.join(D,'%s%d.png'%(ARGV[2],i)); bpy.ops.render.render(write_still=True)
