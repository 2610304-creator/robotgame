import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'frame.json')))
L=["// ---------- speed robot inner frame: modelled in Blender (tools/frame-blender), exported as quantised triangle meshes ----------",
   "// one group per bone: chest, waist, sh (shoulder + upper arm), el (elbow + forearm), th (thigh), kn (knee), sn (shin), ft (foot);",
   "// parts are <group>_<material>. Limb groups are the right side; the left is mirrored at load (bakedMeshGeo).",
   "const FRAME_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
L.append("function frameMeshGeo(k,mirror){return bakedMeshGeo(FRAME_MESH,k,mirror)}")
open('/home/user/robotgame/src/08b3-frame-mesh.js','w').write('\n'.join(L)+'\n')
