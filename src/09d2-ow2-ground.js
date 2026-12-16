// ---------- open world 2 ground: raised city blocks clad in 3D machine-deck modules (Blender, tools/showroom-blender/g01_ground.py) ----------
// Every block the map plans (OW2.blk: centre, yaw, size, base height) is a low platform reaching to the street edge (the modules
// are drawn at 45% of their modelled height): armoured skirts and
// corners on its rim, 24 m modules inside, stretched a little to fit and turned by a hashed quarter turn. The modules are drawn
// as instances round the camera: the detailed models (b90-b97) near it, their reduced masses (b80-b87) further out, nothing past
// that; the instances are refilled whenever the camera has moved 40 m. Every road (OW2.rd: avenues 0.7 m, rings 0.55 m, streets
// 0.3 m, so crossings never share a surface) is paved the same way with asphalt road tiles (b70-b75 / b60-b65): kerb tiles on
// the two sides, a double yellow line on the centre, lane tiles between, now and then one with a manhole.
const OW2G={I:null,px:1e9,py:1e9,pz:1e9,st:0,seen:null};
function ow2GroundInit(G){if(OW2G.I)return;const D=shData().B,MB=shMatsB(),CAP=[[1500,1500,1500,1500,1500,1500,3500,1400,1400,600,300,200,700,300],[7000,7000,7000,7000,7000,7000,14000,5000,7000,3000,1500,800,3500,1500]],NV=14;OW2G.I=[];
  for(let lo=0;lo<2;lo++)for(let v=0;v<NV;v++){const b=D['b'+(v<8?(lo?80:90)+v:(lo?60:70)+v-8)],cap=CAP[lo][v],A=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16),C=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3),ms=[];
    A.setUsage(THREE.DynamicDrawUsage);
    for(const part of b.parts)for(const m of part.mats){const mat=MB[m.m]||MB.gun,I=new THREE.InstancedMesh(shGeo(b,m),mat,cap);I.instanceMatrix=A;I.instanceColor=C;I.count=0;I.frustumCulled=false;I.receiveShadow=mat.type!=='MeshBasicMaterial';G.add(I);ms.push(I)}
    OW2G.I.push({A,ms,cap,n:0})}}
function ow2GroundFill(cx,cy,cz){const g=GOV.far(),R1=1100*g,R0=320*g,R1q=R1*R1,R0q=R0*R0,L=OW2G.I,B=OW2.blk,HS=300;for(const q of L)q.n=0;
  const put=(v,x,y,z,yaw,sx,sz,sy=.45)=>{const dq=(x-cx)**2+(y-cy)**2+(z-cz)**2;if(dq>R1q)return;const q=L[(dq<R0q?0:14)+v];if(q.n>=q.cap)return;const e=q.A.array,o=q.n++*16,c=Math.cos(yaw),s=Math.sin(yaw);
    e[o]=c*sx;e[o+1]=0;e[o+2]=-s*sx;e[o+3]=0;e[o+4]=0;e[o+5]=sy;e[o+6]=0;e[o+7]=0;e[o+8]=s*sz;e[o+9]=0;e[o+10]=c*sz;e[o+11]=0;e[o+12]=x;e[o+13]=y;e[o+14]=z;e[o+15]=1};
  if(!OW2G.seen||OW2G.seen.length<B.length)OW2G.seen=new Uint32Array(B.length);if(!OW2G.rseen)OW2G.rseen=new Uint32Array(OW2.rd.length);const seen=OW2G.seen,st=++OW2G.st;
  for(let i=Math.floor((cx-R1)/HS);i<=Math.floor((cx+R1)/HS);i++)for(let j=Math.floor((cz-R1)/HS);j<=Math.floor((cz+R1)/HS);j++){const A=OW2.bh.get(i*100000+j);if(!A)continue;
    for(const k of A){if(seen[k]===st)continue;seen[k]=st;const [x,z,a,w,d,y]=B[k];if(w<12||d<12||Math.hypot(x-cx,z-cz)-Math.hypot(w,d)/2>R1)continue;
      const c=Math.cos(a),s=Math.sin(a),W=(u,v)=>[x+u*c+v*s,z-u*s+v*c],iw=w-6,id=d-6,nu=Math.max(1,Math.round(iw/24)),nv=Math.max(1,Math.round(id/24)),su=iw/nu,sv=id/nv;
      for(let p=0;p<nu;p++)for(let q=0;q<nv;q++){const h=ow2Hash(k*131+p,q*977+7),v=Math.floor(h*6),r=Math.floor(h*24)%4,[px,pz]=W(-iw/2+(p+.5)*su,-id/2+(q+.5)*sv);put(v,px,y,pz,a+r*PI/2,(r%2?sv:su)/24,(r%2?su:sv)/24)}
      for(let p=0;p<nu;p++){const u=-iw/2+(p+.5)*su;let [px,pz]=W(u,-d/2+1.5);put(6,px,y,pz,a,su/24,1);[px,pz]=W(u,d/2-1.5);put(6,px,y,pz,a+PI,su/24,1)}
      for(let q=0;q<nv;q++){const v=-id/2+(q+.5)*sv;let [px,pz]=W(-w/2+1.5,v);put(6,px,y,pz,a+PI/2,sv/24,1);[px,pz]=W(w/2-1.5,v);put(6,px,y,pz,a-PI/2,sv/24,1)}
      for(const [eu,ev,ya] of[[-1,-1,0],[1,-1,-PI/2],[1,1,PI],[-1,1,PI/2]]){const [px,pz]=W(eu*(w/2-1.5),ev*(d/2-1.5));put(7,px,y,pz,a+ya,1,1)}}}
  // the low tiles filling the rest of the ground, straight from the map's 24 m cell mask: drawn at 5.4% height (0.28 m at the
  // highest), so every road (0.3 m) and block runs over them
  {const M=OW2.gm,N=OW2.gN,gx=OW2X-OW2H,gz=OW2Z-OW2H,i0=Math.max(0,Math.floor((cx-R1-gx)/24)),i1=Math.min(N-1,Math.floor((cx+R1-gx)/24)),j0=Math.max(0,Math.floor((cz-R1-gz)/24)),j1=Math.min(N-1,Math.floor((cz+R1-gz)/24));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)if(M[i*N+j]===2){const h=ow2Hash(i*131,j*7+3),r=Math.floor(h*24)%4;put(Math.floor(h*6),gx+12+i*24,0,gz+12+j*24,r*PI/2,1,1,.054)}}
  // roads: tiles of about 24 m along and across, only the stretch within reach of the camera
  const rs=++OW2G.st;for(let i=Math.floor((cx-R1)/HS);i<=Math.floor((cx+R1)/HS);i++)for(let j=Math.floor((cz-R1)/HS);j<=Math.floor((cz+R1)/HS);j++){const A=OW2.rh.get(i*100000+j);if(!A)continue;
    for(const k of A){if(OW2G.rseen[k]===rs)continue;OW2G.rseen[k]=rs;const [ax,az,bx,bz,w,y,top]=OW2.rd[k],Lr=Math.hypot(bx-ax,bz-az);if(Lr<1)continue;const ux=(bx-ax)/Lr,uz=(bz-az)/Lr,yaw=Math.atan2(-uz,ux);
      const n=Math.max(1,Math.round(Lr/24)),st_=Lr/n,m=Math.max(1,Math.round(w/24)),sw_=w/m,tc=(cx-ax)*ux+(cz-az)*uz,k0=Math.max(0,Math.floor((tc-R1)/st_)),k1=Math.min(n-1,Math.ceil((tc+R1)/st_));
      for(let p=k0;p<=k1;p++){const t=(p+.5)*st_;for(let q=0;q<m;q++){const o=-w/2+(q+.5)*sw_;let v=9,f=0;if(m===1)v=12;else if(q===m-1)f=1;else if(q>0){if(m%2&&q===(m-1)/2)v=11;else if(!(m%2)&&(q===m/2-1||q===m/2)){v=10;f=q<m/2?1:0}else v=ow2Hash(k*53+p,q*71)<.15?13:8}
          put(v,ax+ux*t+uz*o,y,az+uz*t-ux*o,yaw+f*PI,st_/24,sw_/24,top/.3)}}}}
  for(const q of L){for(const I of q.ms)I.count=q.n;q.A.needsUpdate=true}}
function ow2GroundTick(){if(!OW2G.I)return;const p=camera.position;if((p.x-OW2G.px)**2+(p.y-OW2G.py)**2+(p.z-OW2G.pz)**2<1600)return;OW2G.px=p.x;OW2G.py=p.y;OW2G.pz=p.z;ow2GroundFill(p.x,p.y,p.z)}
