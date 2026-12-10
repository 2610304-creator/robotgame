# car pieces (*.json from run_*.py) -> src/08b8-car2-mesh.js (CAR2_MESH + loader)
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(D,'../../src/08b8-car2-mesh.js')
L=["// ---------- Blender-built car bodies (tools/car2-blender): Chugo's body skin and greenhouse (cb_*, cg_*), and the",
   "// mass-production cars (g1_* .. g5_*, wheels gw_*). Right halves in car space; the game mirrors each piece for the left.",
   "// k:'g' = surface grid (quantised points + one byte per cell naming its 'part|material', 0 = hole): triangulated here",
   "// with smooth normals; k:'m' = Blender mesh with its own normals (modifiers applied).",
   r"""function car2Buf(s){const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer}
// grid points (right half); r:'key',o:off = the points of grid 'key' moved o along its outward normals
function car2Pts(T,k){const d=T[k];if(d._p)return d._p;let pf;
  if(d.r){const R=car2Pts(T,d.r),nu=d.nu,nv=d.nv,at=(j,i)=>(Math.min(nv-1,Math.max(0,j))*nu+Math.min(nu-1,Math.max(0,i)))*3;pf=new Float32Array(R.length);
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=at(j,i),a=at(j-1,i),b=at(j+1,i),c=at(j,i-1),e=at(j,i+1);
      const ux=R[b]-R[a],uy=R[b+1]-R[a+1],uz=R[b+2]-R[a+2],vx=R[e]-R[c],vy=R[e+1]-R[c+1],vz=R[e+2]-R[c+2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      if(nx*R[o]+ny*(R[o+1]-.55)<0){nx=-nx;ny=-ny;nz=-nz}
      pf[o]=R[o]+nx*d.o;pf[o+1]=R[o+1]+ny*d.o;pf[o+2]=R[o+2]+nz*d.o;if(Math.abs(R[o])<3e-4)pf[o]=R[o]}}
  else{const P=new Int16Array(car2Buf(d.p)),q=d.s/32767;pf=new Float32Array(P.length);for(let i=0;i<P.length;i++)pf[i]=P[i]*q}
  return d._p=pf}
function car2Geos(T,k,mir){const d=T[k];if(!d)return{};const key=mir?'_gm':'_g';if(d[key])return d[key];const out={};
  if(d.k==='g'){const P=car2Pts(T,k),C=new Uint8Array(car2Buf(d.c)),nu=d.nu,nv=d.nv,sx=mir?-1:1,pf=new Float32Array(P.length),uv=new Float32Array(P.length/3*2);
    for(let i=0,j=0;i<P.length;i+=3,j+=2){pf[i]=sx*P[i];pf[i+1]=P[i+1];pf[i+2]=P[i+2];uv[j]=pf[i+2]*1.6;uv[j+1]=pf[i+1]*1.6+pf[i]*1.6}
    const flip=!!d.f!==!!mir,all=[],per=d.L.map(()=>[]);
    for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const c=C[j*(nu-1)+i];if(!c)continue;const a=j*nu+i,b=a+1,e=a+nu+1,f=a+nu,t=flip?[a,e,b,a,f,e]:[a,b,e,a,e,f];per[c-1].push(...t);all.push(...t)}
    const g0=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(pf,3);g0.setAttribute('position',pa);g0.setIndex(all);g0.computeVertexNormals();
    // centre line: the surface is symmetric, so its normal has no sideways part (no lighting seam between the two halves)
    const N=g0.attributes.normal,ua=new THREE.BufferAttribute(uv,2);for(let i=0;i<N.count;i++)if(Math.abs(pf[i*3])<3e-4){const y=N.getY(i),z=N.getZ(i),l=Math.hypot(y,z)||1;N.setXYZ(i,0,y/l,z/l)}
    d.L.forEach((l,n)=>{if(!per[n].length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',N);g.setAttribute('uv',ua);g.setIndex(per[n]);g.computeBoundingSphere();out[l]=g})}
  else{const g=bakedMeshGeo(T,k,mir);if(g)out[d.L]=g}
  d[key]=out;return out}""",
   "const CAR2_MESH={"]
for f in sys.argv[1:]:
    d=json.load(open(os.path.join(D,f)))
    for k,v in d.items():
        if v['k']=='g' and 'r' in v:
            L.append(' "%s":{k:"g",nu:%d,nv:%d,f:%d,r:"%s",o:%g,c:"%s",L:%s},'%(k,v['nu'],v['nv'],v['f'],v['r'],v['o'],v['c'],json.dumps(v['L'])))
        elif v['k']=='g':
            L.append(' "%s":{k:"g",nu:%d,nv:%d,f:%d,s:%g,p:"%s",c:"%s",L:%s},'%(k,v['nu'],v['nv'],v['f'],v['s'],v['p'],v['c'],json.dumps(v['L'])))
        else:
            L.append(' "%s":{k:"m",L:"%s",m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['L'],v['L'].split('|')[1],v['s'],v['w'],v['p'],v['n'],v['i']))
L.append("};")
open(OUT,'w').write('\n'.join(L)+'\n'); print(OUT,os.path.getsize(OUT))
