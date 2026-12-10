import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'grunt.json')))
L=["// ---------- mass-production units: original predatory mecha kit modelled in Blender (tools/grunt-blender, build_grunt.py) ----------",
   "// one group per bone on Chugo's skeleton: g_head, g_chest, g_waist, g_hips, g_sh, g_el, g_th, g_kn, g_sn (shin, knee bone), g_ft;",
   "// parts are <group>_<material> (car = the unit's paint). Limb groups are the right side; the left is mirrored at load.",
   "const GRUNT_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
open(os.path.join(D,'../../src/08b6-grunt-mesh.js'),'w').write('\n'.join(L)+'\n')
