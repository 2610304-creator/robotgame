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
// normals with real folds: at every corner only the neighbouring faces within the grid's crease angle are averaged
function car2Crease(P,U,per,cs){const nt=per.reduce((s,q)=>s+q.length/3,0),FN=new Float32Array(nt*3),nv=P.length/3,cnt=new Uint32Array(nv+1);let f=0;
  for(const q of per)for(let i=0;i<q.length;i+=3,f++){const a=q[i]*3,b=q[i+1]*3,c=q[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    FN[f*3]=uy*vz-uz*vy;FN[f*3+1]=uz*vx-ux*vz;FN[f*3+2]=ux*vy-uy*vx;for(let k=0;k<3;k++)cnt[q[i+k]+1]++}
  for(let i=0;i<nv;i++)cnt[i+1]+=cnt[i];const inc=new Uint32Array(cnt[nv]),at=cnt.slice();f=0;for(const q of per)for(let i=0;i<q.length;i+=3,f++)for(let k=0;k<3;k++)inc[at[q[i+k]]++]=f;
  const L=new Float32Array(nt);for(let i=0;i<nt;i++)L[i]=Math.hypot(FN[i*3],FN[i*3+1],FN[i*3+2]);f=0;
  return per.map(q=>{if(!q.length)return null;const p=[],n=[],u=[],ix=[],seen=new Map();
    for(let i=0;i<q.length;i+=3,f++){if(L[f]<1e-9)continue;for(let k=0;k<3;k++){const v=q[i+k];let x=0,y=0,z=0;
      for(let e=cnt[v];e<cnt[v+1];e++){const g=inc[e];if(L[g]<1e-9)continue;if((FN[g*3]*FN[f*3]+FN[g*3+1]*FN[f*3+1]+FN[g*3+2]*FN[f*3+2])>=cs*L[g]*L[f]){x+=FN[g*3];y+=FN[g*3+1];z+=FN[g*3+2]}}
      let l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;if(Math.abs(P[v*3])<3e-4&&1-2*x*x>=cs){l=Math.hypot(y,z)||1;x=0;y/=l;z/=l}
      const key=v+'_'+Math.round(x*200)+'_'+Math.round(y*200)+'_'+Math.round(z*200);let o=seen.get(key);
      if(o===undefined){o=p.length/3;seen.set(key,o);p.push(P[v*3],P[v*3+1],P[v*3+2]);n.push(x,y,z);u.push(U[v*2],U[v*2+1])}ix.push(o)}}
    if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeBoundingSphere();return g})}
function car2Geos(T,k,mir){const d=T[k];if(!d)return{};const key=mir?'_gm':'_g';if(d[key])return d[key];const out={};
  if(d.k==='g'){const P=car2Pts(T,k),C=new Uint8Array(car2Buf(d.c)),nu=d.nu,nv=d.nv,sx=mir?-1:1,pf=new Float32Array(P.length),uv=new Float32Array(P.length/3*2);
    for(let i=0,j=0;i<P.length;i+=3,j+=2){pf[i]=sx*P[i];pf[i+1]=P[i+1];pf[i+2]=P[i+2];uv[j]=pf[i+2]*1.6;uv[j+1]=pf[i+1]*1.6+pf[i]*1.6}
    const flip=!!d.f!==!!mir,all=[],per=d.L.map(()=>[]);
    for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const c=C[j*(nu-1)+i];if(!c)continue;const a=j*nu+i,b=a+1,e=a+nu+1,f=a+nu,t=flip?[a,e,b,a,f,e]:[a,b,e,a,e,f];per[c-1].push(...t);all.push(...t)}
    if(d.a){const G=car2Crease(pf,uv,per,Math.cos(d.a*Math.PI/180));d.L.forEach((l,n)=>{if(G[n])out[l]=G[n]});d[key]=out;return out}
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
            L.append(' "%s":{k:"g",a:%g,nu:%d,nv:%d,f:%d,r:"%s",o:%g,c:"%s",L:%s},'%(k,v.get('a',0),v['nu'],v['nv'],v['f'],v['r'],v['o'],v['c'],json.dumps(v['L'])))
        elif v['k']=='g':
            L.append(' "%s":{k:"g",a:%g,nu:%d,nv:%d,f:%d,s:%g,p:"%s",c:"%s",L:%s},'%(k,v.get('a',0),v['nu'],v['nv'],v['f'],v['s'],v['p'],v['c'],json.dumps(v['L'])))
        else:
            L.append(' "%s":{k:"m",L:"%s",m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['L'],v['L'].split('|')[1],v['s'],v['w'],v['p'],v['n'],v['i']))
L.append("};")
open(OUT,'w').write('\n'.join(L)+'\n'); print(OUT,os.path.getsize(OUT))
