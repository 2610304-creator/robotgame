// ---------- car panels in robot shape: while a panel moves to its place on the robot it bends into an armour plate ----------
// The shapes are lattices made in Blender (tools/car2-blender/panel_form.py -> PFORM). A mesh is cut once along the lattice lines, so the folds are
// crisp and the car looks as before; both shapes are worked out at load, and only the panels in motion are written again.
const _pfA=new THREE.Matrix4(),_pfB=new THREE.Matrix4();
// shift of the point (x, y, z) in lattice space; cell (ci, cj, ck) fixed by the caller or -1 = looked up; J: also the 3 x 3 derivative
function pfAt(f,x,y,z,o,c,J){const b=f.b,n=f.n,d=f.d,q=[x,y,z],i=[0,0,0],t=[0,0,0],h=[0,0,0];
  for(let a=0;a<3;a++){const m=n[a]-1,u=(q[a]-b[a])/b[a+3]*m;i[a]=c?c[a]:Math.max(0,Math.min(m-1,Math.floor(u)));t[a]=u-i[a];h[a]=m/b[a+3];if(t[a]<0){t[a]=0}else if(t[a]>1){t[a]=1}}
  o[0]=o[1]=o[2]=0;if(J)J.fill(0);
  for(let k=0;k<2;k++)for(let j=0;j<2;j++)for(let e=0;e<2;e++){const p=((i[0]+e)+n[0]*((i[1]+j)+n[1]*(i[2]+k)))*3,wx=e?t[0]:1-t[0],wy=j?t[1]:1-t[1],wz=k?t[2]:1-t[2],w=wx*wy*wz;
    for(let a=0;a<3;a++){const v=d[p+a]*1e-4;o[a]+=v*w;if(J){J[a*3]+=v*(e?1:-1)*h[0]*wy*wz;J[a*3+1]+=v*(j?1:-1)*h[1]*wx*wz;J[a*3+2]+=v*(k?1:-1)*h[2]*wx*wy}}}
  return o}
// triangles (flat list of corners, st numbers each, lattice coordinates in the last three) cut along every lattice plane
function pfCut(V,st,f){let L=V;for(let a=0;a<3;a++)for(let i=1;i<f.n[a]-1;i++){const c=f.b[a]+f.b[a+3]*i/(f.n[a]-1),ax=st-3+a,O=[];
    for(let q=0;q<L.length;q+=3){const T=[L[q],L[q+1],L[q+2]],r=T.map(v=>{const w=v[ax]-c;return Math.abs(w)<1e-5?0:w});
      if(!(r.some(v=>v>0)&&r.some(v=>v<0))){O.push(T[0],T[1],T[2]);continue}
      for(const s of[1,-1]){const P=[];for(let m=0;m<3;m++){const A=T[m],B=T[(m+1)%3],u=r[m]*s,v=r[(m+1)%3]*s;if(u>=0)P.push(A);if(u*v<0){const w=u/(u-v),N=new Float64Array(st);for(let g=0;g<st;g++)N[g]=A[g]+(B[g]-A[g])*w;P.push(N)}}
        for(let m=1;m+1<P.length;m++)O.push(P[0],P[m],P[m+1])}}
    L=O}
  return L}
function pfMesh(m,M,f){const g0=m.geometry,g=g0.index?g0.toNonIndexed():g0;if(!g.attributes||!g.attributes.position||Array.isArray(m.material))return null;
  const nm=Object.keys(g.attributes),A=nm.map(k=>g.attributes[k]);let st=3;const of={};nm.forEach((k,i)=>{of[k]=st-3;st+=A[i].itemSize});
  const e=M.elements,N=g.attributes.position.count,V=new Array(N);
  for(let i=0;i<N;i++){const v=new Float64Array(st);let p=0;for(const at of A)for(let c=0;c<at.itemSize;c++)v[p++]=at.normalized?at.array[i*at.itemSize+c]:c===0?at.getX(i):c===1?at.getY(i):c===2?at.getZ(i):at.getW(i);
    const q=of.position,x=v[q],y=v[q+1],z=v[q+2];v[st-3]=e[0]*x+e[4]*y+e[8]*z+e[12];v[st-2]=e[1]*x+e[5]*y+e[9]*z+e[13];v[st-1]=e[2]*x+e[6]*y+e[10]*z+e[14];V[i]=v}
  // triangles that move come first, only that part of the buffers is written again while the panel bends
  const C=pfCut(V,st,f),mv=[],still=[],_o=[0,0,0];for(let q=0;q<C.length;q+=3){const T=[C[q],C[q+1],C[q+2]];(T.some(v=>{pfAt(f,v[st-3],v[st-2],v[st-1],_o);return Math.abs(_o[0])+Math.abs(_o[1])+Math.abs(_o[2])>2e-5})?mv:still).push(...T)}
  const L=mv.concat(still),n=L.length,nm1=mv.length,G=new THREE.BufferGeometry();if(!nm1)return null;
  nm.forEach((k,i)=>{const at=A[i],s=at.itemSize,B=new at.array.constructor(n*s);for(let v=0;v<n;v++)for(let c=0;c<s;c++)B[v*s+c]=L[v][of[k]+c];const na=new THREE.BufferAttribute(B,s,at.normalized);if(k==='position'||k==='normal')na.setUsage(THREE.DynamicDrawUsage);G.setAttribute(k,na)});
  const Pc=G.attributes.position.array.slice(),Pr=new Float32Array(n*3),Na=G.attributes.normal,Nc=Na?Na.array.slice():null,Nr=Na&&!f.s?new Float32Array(n*3):null;// f.s: a small shift, the shading stays the car's
  const I=_pfB.copy(M).invert().elements,o=[0,0,0],J=new Float64Array(9),c=[0,0,0];
  for(let v=0;v<n;v++){const q=L[v],x=q[st-3],y=q[st-2],z=q[st-1];
    if(v%3===0){const a=L[v],b=L[v+1],d=L[v+2];for(let k=0;k<3;k++){const m1=f.n[k]-1;c[k]=Math.max(0,Math.min(m1-1,Math.floor(((a[st-3+k]+b[st-3+k]+d[st-3+k])/3-f.b[k])/f.b[k+3]*m1)))}}
    pfAt(f,x,y,z,o,c,J);const X=x+o[0],Y=y+o[1],Z=z+o[2],w=v*3;Pr[w]=I[0]*X+I[4]*Y+I[8]*Z+I[12];Pr[w+1]=I[1]*X+I[5]*Y+I[9]*Z+I[13];Pr[w+2]=I[2]*X+I[6]*Y+I[10]*Z+I[14];
    if(Nr){const a=Nc[w],b=Nc[w+1],d=Nc[w+2],nx=I[0]*a+I[1]*b+I[2]*d,ny=I[4]*a+I[5]*b+I[6]*d,nz=I[8]*a+I[9]*b+I[10]*d;// to lattice space: inverse transpose of M
      const A0=J[0]+1,A1=J[1],A2=J[2],B0=J[3],B1=J[4]+1,B2=J[5],C0=J[6],C1=J[7],C2=J[8]+1;// cofactors of the bent cell
      const sx=(B1*C2-B2*C1)*nx+(B2*C0-B0*C2)*ny+(B0*C1-B1*C0)*nz,sy=(A2*C1-A1*C2)*nx+(A0*C2-A2*C0)*ny+(A1*C0-A0*C1)*nz,sz=(A1*B2-A2*B1)*nx+(A2*B0-A0*B2)*ny+(A0*B1-A1*B0)*nz;
      const rx=e[0]*sx+e[1]*sy+e[2]*sz,ry=e[4]*sx+e[5]*sy+e[6]*sz,rz=e[8]*sx+e[9]*sy+e[10]*sz,l=Math.hypot(rx,ry,rz)||1;Nr[w]=rx/l;Nr[w+1]=ry/l;Nr[w+2]=rz/l}}
  {const b=new THREE.Box3().setFromArray(Pc).union(new THREE.Box3().setFromArray(Pr));G.boundingBox=b;G.boundingSphere=b.getBoundingSphere(new THREE.Sphere())}
  Object.assign(G.userData,g0.userData);m.geometry=G;return{m,G,n:nm1*3,Pc,Pr,Nc,Nr,f,M:M.clone(),I:_pfB.clone(),at:0}}
function panelForms(H){const D=typeof PFORM!=='undefined'&&PFORM[H.type];if(!D)return;const co=new Set([...H.root.userData.carOnly||[],...H.root.userData.noForm||[]]);H.root.updateMatrixWorld(true);
  for(const F0 of D)for(const sd of[1,-1]){const ids=sd>0?F0.r:F0.l;if(!ids)continue;const f=sd>0?F0:{...F0,b:F0.b.slice(),d:F0.d.slice()};
    if(sd<0){// mirrored lattice
      const [nx,ny,nz]=f.n;f.b[0]=-(F0.b[0]+F0.b[3]);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=(i+nx*(j+ny*k))*3,b=(nx-1-i+nx*(j+ny*k))*3;f.d[a]=-F0.d[b];f.d[a+1]=F0.d[b+1];f.d[a+2]=F0.d[b+2]}}
    for(const id of ids){const p=H.parts[id];if(!p||p.skip)continue;const B=new THREE.Matrix4(),m=F0.m&&F0.m[id];if(m)B.set(m[0],m[3],m[6],m[9],m[1],m[4],m[7],m[10],m[2],m[5],m[8],m[11],0,0,0,1);
      const inv=new THREE.Matrix4().copy(p.g.matrixWorld).invert(),E=p.form||(p.form=[]),W=(o,c)=>{if(co.has(o))return;if(o.isMesh&&o.geometry){const r=pfMesh(o,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld).premultiply(B),f);if(r)E.push(r)}
          else if(o.isSprite){const P=new THREE.Matrix4().multiplyMatrices(inv,o.parent.matrixWorld).premultiply(B),a=o.position.clone().applyMatrix4(P),s=pfAt(f,a.x,a.y,a.z,[0,0,0]);E.push({s:o,a:o.position.clone(),b:a.add(new V3(...s)).applyMatrix4(P.invert())})}
          for(const q of[...o.children])W(q)};
      W(p.g);p.fw=0}}}
// the bent share w of a panel: 0 in the car, 1 on the robot
function formSet(p,w){p.fw=w;if(DENTQ&&DENTQ.length)dentFlush(J=>p.form.some(e=>J.has(e.m)));for(const e of p.form){if(e.s){e.s.position.lerpVectors(e.a,e.b,w);continue}
    const mix=(at,a,b)=>{const o=at.array,n=e.n;for(let i=0;i<n;i++)o[i]=a[i]+(b[i]-a[i])*w;at.updateRange.offset=0;at.updateRange.count=n<o.length?n:-1;at.needsUpdate=true};
    mix(e.G.attributes.position,e.Pc,e.Pr);if(e.Nr)mix(e.G.attributes.normal,e.Nc,e.Nr);
    // a dented copy keeps its dents: its points follow the same bending (in two steps, it is the dearer way)
    if(e.m.geometry!==e.G){const q=w<=0?0:w>=1?1:.5;if(q!==e.at)formDent(e,e.at,q)}e.at=w<=0?0:w>=1?1:.5}}
// (it is worked out once for all corners that share a point, and the search for the unbent point ends as soon as it stands still: the numbers are the same)
const PFW={id:new Uint32Array(1<<16),ht:new Int32Array(1<<17),o:new Float64Array(3)};
function pfWeld(U,n){if(PFW.id.length<n)PFW.id=new Uint32Array(n*2);let c=4096;while(c<n*2)c*=2;if(c>PFW.ht.length)PFW.ht=new Int32Array(c);const H=PFW.ht,id=PFW.id,m=c-1;H.fill(-1,0,c);
  for(let v=0,p=0;v<n;v++,p+=3){const x=U[p],y=U[p+1],z=U[p+2];let h=Math.imul(x,0x9E3779B1)^Math.imul(y,0x85EBCA6B)^Math.imul(z,0xC2B2AE35);h=(h^h>>>15)&m;
    for(;;){const q=H[h];if(q<0){H[h]=v;id[v]=v;break}if(U[q*3]===x&&U[q*3+1]===y&&U[q*3+2]===z){id[v]=q;break}h=h+1&m}}return id}
// pfAt without its lists
function pfShift(f,x,y,z,o){const b=f.b,n=f.n,d=f.d,n0=n[0],n1=n[1];let m=n0-1,u=(x-b[0])/b[3]*m;const i=Math.max(0,Math.min(m-1,Math.floor(u)));let s=u-i;s=s<0?0:s>1?1:s;m=n1-1;u=(y-b[1])/b[4]*m;const j=Math.max(0,Math.min(m-1,Math.floor(u)));let t=u-j;t=t<0?0:t>1?1:t;
  m=n[2]-1;u=(z-b[2])/b[5]*m;const k=Math.max(0,Math.min(m-1,Math.floor(u)));let r=u-k;r=r<0?0:r>1?1:r;let X=0,Y=0,Z=0;
  for(let q=0;q<8;q++){const e=q&1,g=q>>1&1,h=q>>2,p=(i+e+n0*(j+g+n1*(k+h)))*3,w=(e?s:1-s)*(g?t:1-t)*(h?r:1-r);X+=d[p]*1e-4*w;Y+=d[p+1]*1e-4*w;Z+=d[p+2]*1e-4*w}o[0]=X;o[1]=Y;o[2]=Z}
function formDent(e,w0,w1){const G=e.m.geometry,A=G.attributes&&G.attributes.position&&G.attributes.position.array;if(!A)return;const M=e.M.elements,I=e.I.elements,f=e.f,o=PFW.o,A0=A.slice(),n=A.length/3,id=pfWeld(new Uint32Array(A0.buffer),n);
  for(let v=0,i=0;v<n;v++,i+=3){if(id[v]!==v){const j=id[v]*3;A[i]=A[j];A[i+1]=A[j+1];A[i+2]=A[j+2];continue}
    const x=A[i],y=A[i+1],z=A[i+2],X=M[0]*x+M[4]*y+M[8]*z+M[12],Y=M[1]*x+M[5]*y+M[9]*z+M[13],Z=M[2]*x+M[6]*y+M[10]*z+M[14];let a=X,b=Y,c=Z;
    if(w0>0)for(let k=0;k<7;k++){pfShift(f,a,b,c,o);const p=X-o[0]*w0,q=Y-o[1]*w0,r=Z-o[2]*w0;if(p===a&&q===b&&r===c)break;a=p;b=q;c=r}
    pfShift(f,a,b,c,o);a+=o[0]*w1;b+=o[1]*w1;c+=o[2]*w1;A[i]=I[0]*a+I[4]*b+I[8]*c+I[12];A[i+1]=I[1]*a+I[5]*b+I[9]*c+I[13];A[i+2]=I[2]*a+I[6]*b+I[10]*c+I[14]}
  upRange(G.attributes.position,0,A.length/3-1);if(!f.s)bendNormals(G,A0);/* (as in pfMesh) */G.computeBoundingSphere()}
