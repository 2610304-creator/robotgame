// ---------- open world 2 ground: the city blocks ----------
// Every block the map plans (OW2.blk: centre, yaw, size, base height) is a low platform reaching to the street edge: a rim of edge and corner
// pieces, 24 m modules inside, stretched a little to fit. In the city that is pavement with kerbs (V357, b250-b257, true height, 0.72 m; the same way
// round everywhere, so the courses run through); the plaza of the golden tower (above 300 m) keeps its machine-deck modules (g01_ground.py, b90-b97,
// drawn at 45% height, turned by a hashed quarter turn). The modules are drawn as instances round the camera: the detailed models near it, their
// reduced masses further out, nothing past that; the lists are refilled whenever the camera has moved 40 m, and of these only the ones in view are
// handed to the card. Roads carry their own surface (09d, 09d6h).
const OW2G={ox:0,oz:0,I:null,gen:null,px:1e9,py:1e9,pz:1e9,st:0,seen:null,v:[1e9,0,0,0,0,0]};
function ow2GroundInit(G){if(OW2G.I)return;const D=shData().B,MB=shMatsB(),PD=bcData(),CAP=[[1500,1500,1500,1500,1500,1500,3500,1400,2600,1500,1500,1500,1500,1500,3500,1400],[7000,7000,7000,7000,7000,7000,14000,5000,12000,7000,7000,7000,7000,7000,14000,5000]],NV=16;OW2G.I=[];const WM={};
  for(let lo=0;lo<2;lo++)for(let v=0;v<NV;v++){const b=v<8?D['b'+((lo?80:90)+v)]:PD['b'+(242+v)+(lo?'_l':'')],cap=CAP[lo][v],A=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16),C=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3),ms=[];
    A.setUsage(THREE.DynamicDrawUsage);
    for(const part of b.parts)for(const m of part.mats){const m0=MB[m.m]||MB.gun,mat=v>7?WM['p'+m.m]||(WM['p'+m.m]=flMat(FL_M[m.m]||3)):m0.type==='MeshStandardMaterial'?WM[m.m]||(WM[m.m]=wetMat(m0,{k:.4})):m0,I=new THREE.InstancedMesh(shGeo(b,m),mat,cap);I.instanceMatrix=A;I.instanceColor=C;I.count=0;I.frustumCulled=false;I.receiveShadow=mat.type!=='MeshBasicMaterial';G.add(I);ms.push(I)}
    OW2G.I.push({A,ms,cap,n:0,S:new Float32Array(cap*16),T:new Float32Array(cap*16)})}}
// a generator: the lists are worked out a little per frame into spare arrays, then swapped in
// how often each pavement module comes: plain slabs most, gratings and concrete bays now and then
const owPave=h=>h<.46?0:h<.54?1:h<.70?2:h<.79?3:h<.92?4:5;
function*ow2GroundFill(cx,cy,cz){const ox=insO(cx),oz=insO(cz);const g=GOV.far(),R1=1100*g,R0=320*g,R1q=R1*R1,R0q=R0*R0,L=OW2G.I,B=OW2.blk,HS=300;for(const q of L)q.m=0;
  const put=(v,x,y,z,yaw,sx,sz,sy=y>300?.45:1)=>{if(y<300)v+=8;const dq=(x-cx)**2+(y-cy)**2+(z-cz)**2;if(dq>R1q)return;const q=L[(dq<R0q?0:16)+v];if(q.m>=q.cap)return;const e=q.T,o=q.m++*16,c=Math.cos(yaw),s=Math.sin(yaw);
    e[o]=c*sx;e[o+1]=0;e[o+2]=-s*sx;e[o+3]=0;e[o+4]=0;e[o+5]=sy;e[o+6]=0;e[o+7]=0;e[o+8]=s*sz;e[o+9]=0;e[o+10]=c*sz;e[o+11]=0;e[o+12]=x-ox;e[o+13]=y;e[o+14]=z-oz;e[o+15]=1};
  if(!OW2G.seen||OW2G.seen.length<B.length)OW2G.seen=new Uint32Array(B.length);if(!OW2G.rseen)OW2G.rseen=new Uint32Array(OW2.rd.length);const seen=OW2G.seen,st=++OW2G.st;
  for(let i=Math.floor((cx-R1)/HS);i<=Math.floor((cx+R1)/HS);i++)for(let j=Math.floor((cz-R1)/HS);j<=Math.floor((cz+R1)/HS);j++){const A=OW2.bh.get(i*100000+j);if(!A)continue;
    for(const k of A){if(seen[k]===st)continue;yield;seen[k]=st;const [x,z,a,w,d,y]=B[k];if(w<12||d<12||Math.hypot(x-cx,z-cz)-Math.hypot(w,d)/2>R1)continue;
      const c=Math.cos(a),s=Math.sin(a),W=(u,v)=>[x+u*c+v*s,z-u*s+v*c],iw=w-6,id=d-6,nu=Math.max(1,Math.round(iw/24)),nv=Math.max(1,Math.round(id/24)),su=iw/nu,sv=id/nv;
      for(let p=0;p<nu;p++)for(let q=0;q<nv;q++){const h=ow2Hash(k*131+p,q*977+7),v=y>300?Math.floor(h*6):owPave(h),r=y>300?Math.floor(h*24)%4:Math.floor(h*997)%2*2,[px,pz]=W(-iw/2+(p+.5)*su,-id/2+(q+.5)*sv);put(v,px,y,pz,a+r*PI/2,(r%2?sv:su)/24,(r%2?su:sv)/24)}
      for(let p=0;p<nu;p++){const u=-iw/2+(p+.5)*su;let [px,pz]=W(u,-d/2+1.5);put(6,px,y,pz,a,su/24,1);[px,pz]=W(u,d/2-1.5);put(6,px,y,pz,a+PI,su/24,1)}
      for(let q=0;q<nv;q++){const v=-id/2+(q+.5)*sv;let [px,pz]=W(-w/2+1.5,v);put(6,px,y,pz,a+PI/2,sv/24,1);[px,pz]=W(w/2-1.5,v);put(6,px,y,pz,a-PI/2,sv/24,1)}
      for(const [eu,ev,ya] of[[-1,-1,0],[1,-1,-PI/2],[1,1,PI],[-1,1,PI/2]]){const [px,pz]=W(eu*(w/2-1.5),ev*(d/2-1.5));put(7,px,y,pz,a+ya,1,1)}}}
  // the low tiles filling the rest of the ground, straight from the map's 24 m cell mask: drawn at 11% height (0.27 m at the
  // highest), so every road (0.3 m) and block runs over them
  {const M=OW2.gm,N=OW2.gN,gx=OW2X-OW2H,gz=OW2Z-OW2H,i0=Math.max(0,Math.floor((cx-R1-gx)/24)),i1=Math.min(N-1,Math.floor((cx+R1-gx)/24)),j0=Math.max(0,Math.floor((cz-R1-gz)/24)),j1=Math.min(N-1,Math.floor((cz+R1-gz)/24));
    for(let i=i0;i<=i1;i++){yield;for(let j=j0;j<=j1;j++)if(M[i*N+j]===2){const h=ow2Hash(i*131,j*7+3);put(h<.4?0:h<.8?5:3,gx+12+i*24,0,gz+12+j*24,Math.floor(h*997)%2*PI,1,1,.245)}}}
  // roads are no longer tiled: the road surfaces carry their markings themselves (09d, road material)
  for(const q of L){const s=q.S;q.S=q.T;q.T=s;q.n=q.m}OW2G.ox=ox;OW2G.oz=oz;OW2G.v[0]=1e9}
// hand over the modules in view: a sphere round each against the four side planes, wide enough for the turn (5 deg) or step (10 m) that brings the next pass
const _gpm=new THREE.Matrix4(),_gfr=new THREE.Frustum();
function ow2GroundCull(){const c=camera.position,V=OW2G.v;camera.updateMatrixWorld();const m=camera.matrixWorld.elements,k=camera.projectionMatrix.elements[0];
  if((c.x-V[0])**2+(c.y-V[1])**2+(c.z-V[2])**2<100&&m[8]*V[3]+m[9]*V[4]+m[10]*V[5]>.9963&&k===V[6])return;V[0]=c.x;V[1]=c.y;V[2]=c.z;V[3]=m[8];V[4]=m[9];V[5]=m[10];V[6]=k;
  _gfr.setFromProjectionMatrix(_gpm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const [a,b,d,e]=_gfr.planes,an=a.normal,bn=b.normal,dn=d.normal,en=e.normal;
  for(const q of OW2G.I){const S=q.S,T=q.A.array;let n=0;for(let i=0,o=0;i<q.n;i++,o+=16){const x=S[o+12]+OW2G.ox,y=S[o+13],z=S[o+14]+OW2G.oz,r=-(42+.09*(Math.abs(x-c.x)+Math.abs(z-c.z)));
      if(an.x*x+an.y*y+an.z*z+a.constant<r||bn.x*x+bn.y*y+bn.z*z+b.constant<r||dn.x*x+dn.y*y+dn.z*z+d.constant<r||en.x*x+en.y*y+en.z*z+e.constant<r)continue;
      const t=n++*16;for(let j=0;j<16;j++)T[t+j]=S[o+j]}
    for(const I of q.ms){I.count=n;I.visible=n>0;insAt(I,OW2G.ox,OW2G.oz)}if(n){q.A.updateRange.offset=0;q.A.updateRange.count=n*16;q.A.needsUpdate=true}}}
function ow2GroundTick(){if(!OW2G.I)return;const p=camera.position,d=(p.x-OW2G.px)**2+(p.y-OW2G.py)**2+(p.z-OW2G.pz)**2,far=d>250000;if(far||!OW2G.gen&&d>=1600){OW2G.px=p.x;OW2G.py=p.y;OW2G.pz=p.z;OW2G.gen=ow2GroundFill(p.x,p.y,p.z)}
  if(OW2G.gen){const t=performance.now();do{if(OW2G.gen.next().done){OW2G.gen=null;break}}while(far||performance.now()-t<1.2)}ow2GroundCull()}
