import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'mixer.json')))
L=["// ---------- Slabshot (concrete mixer) modelled in Blender (tools/mixer-blender, build_mixer.py) ----------",
   "// t_<part>_<material>: truck pieces in each transforming part's car-mode frame; r_<bone>_<material>: robot body per bone",
   "// (limbs are the right side, mirrored at load).",
   "const MIXER_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
open(os.path.join(D,'../../src/08b9-mixer-mesh.js'),'w').write('\n'.join(L)+'\n')
