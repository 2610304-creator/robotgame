import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'ramp.json')))
L=["// ---------- showroom 고가 램프 (elevated spiral ramp) modelled in Blender (tools/showroom-blender, build_ramp.py) ----------",
   "// <group>_<material>: nr = deck and markings (exact sloped colliders in RAMP_COL), st = solid parts (column raster)",
   "const RAMP_MESH={"]
for k,v in d['mesh'].items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
L.append("// deck colliders: [cx,cz,yaw,half width,half length,top,underside] (rotated boxes, building-local)")
L.append("const RAMP_COL="+json.dumps(d['col'],separators=(',',':'))+";")
open(os.path.join(D,'..','..','src','09a9-ramp-mesh.js'),'w').write('\n'.join(L)+'\n')
