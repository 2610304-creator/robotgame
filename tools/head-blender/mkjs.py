import json,os
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'head.json')))
L=["// ---------- speed robot head: modelled in Blender (helmet, face, eyes, ears), exported as quantised triangle meshes ----------",
   "// per part: m material key, p Int16 positions (/32767, head-local units), n Int8 corner normals, i indices (w bytes each)",
   "const HEAD_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v['w'],v['p'],v['n'],v['i']))
L.append("};")
L.append("""function headMeshGeo(k){const d=HEAD_MESH[k];if(!d)return null;if(d.g)return d.g;const b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
  const P=new Int16Array(b(d.p)),N=new Int8Array(b(d.n)),I=d.w===4?new Uint32Array(b(d.i)):new Uint16Array(b(d.i)),pf=new Float32Array(P.length),nf=new Float32Array(N.length);
  for(let i=0;i<P.length;i++)pf[i]=P[i]/32767;for(let i=0;i<N.length;i+=3){const x=N[i],y=N[i+1],z=N[i+2],l=Math.hypot(x,y,z)||1;nf[i]=x/l;nf[i+1]=y/l;nf[i+2]=z/l}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setAttribute('normal',new THREE.BufferAttribute(nf,3));
  const uv=new Float32Array(P.length/3*2);for(let i=0,j=0;i<pf.length;i+=3,j+=2){uv[j]=pf[i]*2;uv[j+1]=pf[i+1]*2}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return d.g=g}
""")
open(os.path.join(D,'..','..','src','08b-head-mesh.js'),'w').write('\n'.join(L))
