import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'kit.py')).read())
clear_scene(); CREASE=24
exec(open(os.path.join(D,'chugo_body.py')).read())
objs=build_objects(mirror=True)
out=export('',os.path.join(D,'chugo.json'),s=4)
for k,v in out.items(): print(k,v['k'],len(v['p']),v.get('L'))
print('size',os.path.getsize(os.path.join(D,'chugo.json')))
if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'chugo-car.blend'),compress=True)
