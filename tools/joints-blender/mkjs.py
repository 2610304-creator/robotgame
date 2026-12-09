import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'joints.json')))
L=["// ---------- speed robot joints: modelled in Blender (tools/joints-blender), exported as quantised triangle meshes ----------",
   "// groups: collar (chest-fixed neck socket), neck (column + throat plates), hb (hand base: palm, back armour, wrist),",
   "// ho / hf (open / fist fingers). Right hand only; the left is mirrored at load. Same encoding as HEAD_MESH.",
   "const JOINT_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v['w'],v['p'],v['n'],v['i']))
L.append("};")
L.append("""// decode one baked part of table T; mirror=true flips x (left side) and reverses the winding so faces stay outward
function jointMeshGeo(k,mirror){return bakedMeshGeo(JOINT_MESH,k,mirror)}
function bakedMeshGeo(T,k,mirror){const d=T[k];if(!d)return null;const key=mirror?'gm':'g';if(d[key])return d[key];
  const b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
  const P=new Int16Array(b(d.p)),N=new Int8Array(b(d.n)),I0=d.w===4?new Uint32Array(b(d.i)):new Uint16Array(b(d.i)),pf=new Float32Array(P.length),nf=new Float32Array(N.length),sx=mirror?-1:1;
  const q=(d.s||1)/32767;for(let i=0;i<P.length;i+=3){pf[i]=sx*P[i]*q;pf[i+1]=P[i+1]*q;pf[i+2]=P[i+2]*q}
  for(let i=0;i<N.length;i+=3){const x=N[i],y=N[i+1],z=N[i+2],l=Math.hypot(x,y,z)||1;nf[i]=sx*x/l;nf[i+1]=y/l;nf[i+2]=z/l}
  const I=I0.slice();if(mirror)for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setAttribute('normal',new THREE.BufferAttribute(nf,3));
  // box-projected uvs (by the dominant normal axis) so the paint's normal map has a usable tangent frame on every face
  const uv=new Float32Array(P.length/3*2);for(let i=0,j=0;i<pf.length;i+=3,j+=2){const ax=Math.abs(nf[i]),ay=Math.abs(nf[i+1]),az=Math.abs(nf[i+2]);
    if(ax>=ay&&ax>=az){uv[j]=pf[i+2]*2;uv[j+1]=pf[i+1]*2}else if(ay>=az){uv[j]=pf[i]*2;uv[j+1]=pf[i+2]*2}else{uv[j]=pf[i]*2;uv[j+1]=pf[i+1]*2}}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return d[key]=g}
""")
open('/home/user/robotgame/src/08b2-joint-mesh.js','w').write('\n'.join(L))
