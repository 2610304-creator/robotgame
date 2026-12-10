import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'run_g.py')).read())
build_objects(mirror=True)
out=export('',os.path.join(D,'gcars.json'),s=4)
tot={}
for k,v in out.items():
    tot[k[:3]]=tot.get(k[:3],0)+len(v.get('p',''))+len(v.get('c',''))+len(v.get('n',''))+len(v.get('i',''))
print(tot); print('size',os.path.getsize(os.path.join(D,'gcars.json')))
if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'grunt-cars.blend'),compress=True)
