import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'car.json')))
L=["// ---------- Chugo's car details: modelled in Blender (tools/car-blender, build_car.py), exported as quantised triangle meshes ----------",
   "// car-space groups (added before the car is cut into its transforming panels): front, rear, side, hood;",
   "// wheel-local groups: wh (rim face, lip, hub, disc; mirrored for the left wheels), wc (caliper). Parts are <group>_<material>.",
   "const CAR_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
open(''+os.path.join(D,'../../src')+'/08b5-car-mesh.js','w').write('\n'.join(L)+'\n')
