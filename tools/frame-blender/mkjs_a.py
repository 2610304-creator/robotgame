import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'armor.json')))
L=["// ---------- speed robot red armour: modelled in Blender (tools/frame-blender, build_armor.py), exported as quantised triangle meshes ----------",
   "// one group per bone: a_chest, a_waist, a_hips, a_sh, a_el, a_th, a_kn, a_sn (shin guard), a_ft;",
   "// parts are <group>_<material>. Limb groups are the right side; the left is mirrored at load (bakedMeshGeo).",
   "const ARMOR_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
L.append("function armorMeshGeo(k,mirror){return bakedMeshGeo(ARMOR_MESH,k,mirror)}")
open('/home/user/robotgame/src/08b4-armor-mesh.js','w').write('\n'.join(L)+'\n')
