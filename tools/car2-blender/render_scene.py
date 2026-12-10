import ast
build_objects(mirror=True)
# preview only: put the wheel set (with a plain tyre) at the four wheel positions of each car
for ck,car in (CARS.items() if 'CARS' in dir() else []):
    wk='gw'+ck[1]+'_'; ws=[o for o in bpy.data.objects if o.name.startswith(wk)]
    tm=bpy.data.meshes.new('tyre'); bm=bmesh.new(); prof=[(.3,-.11),(.36,-.12),(.41,-.11),(.42,-.06),(.42,.06),(.41,.11),(.36,.12),(.3,.11)]
    R=[[bm.verts.new(G(h,r*math.cos(2*PI*i/48),r*math.sin(2*PI*i/48))) for i in range(48)] for r,h in prof]
    for A_,B_ in zip(R,R[1:]):
        for i in range(48): bm.faces.new((A_[i],A_[(i+1)%48],B_[(i+1)%48],B_[i]))
    bm.to_mesh(tm); tm.shade_smooth(); tm.materials.append(bmat('tyre',(.02,.02,.022),0,.8))
    for sx in (1,-1):
        for sz in (1,-1):
            for o in ws+[None]:
                d=bpy.data.objects.new('w',o.data if o else tm); S.collection.objects.link(d) if 'S' in dir() else bpy.context.scene.collection.objects.link(d)
                d.location=G(sx*.86,.42,sz*car.wz); d.scale=(sx,1,1)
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
