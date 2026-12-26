// ---------- open world 2 ground: the city blocks ----------
// Every block the map plans (OW2.blk: centre, yaw, size, base height) is a low platform reaching to the street edge: a rim of edge and corner
// pieces, 24 m modules inside, stretched a little to fit. In the city that is pavement with kerbs (true height, 0.72 m): plain slabs whose shader lays
// them out by the distance to the road (V360, 09d6h), here and there one with covers (b250), kerbs b256, corners with a radius of 5 m (owCorner); the plaza of the golden tower (above 300 m) keeps its machine-deck modules (g01_ground.py, b90-b97,
// drawn at 45% height, turned by a hashed quarter turn). The modules are drawn as instances round the camera: the detailed models near it, their
// reduced masses further out, nothing past that; the lists are refilled whenever the camera has moved 40 m, and of these only the ones in view are
// handed to the card. Roads carry their own surface (09d, 09d6h).
const OW2G={ox:0,oz:0,I:null,gen:null,px:1e9,py:1e9,pz:1e9,st:0,seen:null,v:[1e9,0,0,0,0,0]};
// v: 0-7 the plaza's modules, 8 paving with covers, 9 the kerb, 10 the corner, 11 plain paving
const OWP={cov:8,kerb:9,corner:10,plain:11};
// a made-up model like the packed ones: triangles by material, a normal for each
function owGeo(M){return{parts:[{mats:Object.keys(M).map(m=>{const P=[],N=[];for(const [T,n] of M[m]){const [a,b,c]=T,f=((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]))*n[0]+((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))*n[1]+((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*n[2]<0;for(const v of f?[a,c,b]:T){P.push(...v);N.push(...n)}}
  const g=new THREE.BufferGeometry(),n=P.length/3;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));return{m,_g:g}})}]}}
const OW_T=.72,owQ=(L,a,b,c,d,n)=>{L.push([[a,b,c],n],[[a,c,d],n])};
function owPlain(){const T=OW_T,h=12,C=[],S=[];owQ(C,[-h,T,-h],[h,T,-h],[h,T,h],[-h,T,h],[0,1,0]);for(const [x,z] of[[1,0],[-1,0],[0,1],[0,-1]])owQ(S,[x*h-z*h,0,z*h+x*h],[x*h+z*h,0,z*h-x*h],[x*h+z*h,T,z*h-x*h],[x*h-z*h,T,z*h+x*h],[x,0,z]);return owGeo({conc:C,gun:S})}
// the corner: 6 x 6 m, its street sides at -x and -z, kerb stone on a radius of 5 m, setts behind it, asphalt in front of it level with the road
function owCorner(n){const T=OW_T,R=5,c=.09,K=.9,o=2,U=[],S=[],A=[],L=[[[-3,3],[-3+c,3],[-3+K,3],[1,0]]];for(let i=0;i<=n;i++){const a=PI+PI/2*i/n,p=r=>[o+Math.cos(a)*r,o+Math.sin(a)*r];L.push([p(R),p(R-c),p(R-K),[Math.cos(a),Math.sin(a)]])}L.push([[3,-3],[3,-3+c],[3,-3+K],[0,1]]);L[0][3]=[-1,0];L[n+2][3]=[0,-1];
  for(let i=0;i<=n+1;i++){const p=L[i],q=L[i+1],m=[p[3][0]+q[3][0],p[3][1]+q[3][1]],l=Math.hypot(...m),N=[m[0]/l,0,m[1]/l],g=(t,y)=>[t[0],y,t[1]],k=Math.SQRT1_2;
    owQ(U,g(p[0],0),g(q[0],0),g(q[0],T-c),g(p[0],T-c),N);owQ(U,g(p[0],T-c),g(q[0],T-c),g(q[1],T),g(p[1],T),[N[0]*k,k,N[2]*k]);owQ(U,g(p[1],T),g(q[1],T),g(q[2],T),g(p[2],T),[0,1,0]);S.push([[g(p[2],T),g(q[2],T),[3,T,3]],[0,1,0]]);if(i>0&&i<=n)A.push([[g(p[0],.33),g(q[0],.33),[-3,.33,-3]],[0,1,0]])}
  return owGeo({curb:U,panel:S,asph:A})}
// only what is seen of a plaza module from more than 320 m: its upward and slanting faces of .2 square metres and more
function owTop(g){const P=g.attributes.position.array,I=g.index.array,J=[];for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],wx=P[c]-P[a],wy=P[c+1]-P[a+1],wz=P[c+2]-P[a+2],Y=uz*wx-ux*wz;if(Y>.4&&Y>.35*Math.hypot(uy*wz-uz*wy,Y,ux*wy-uy*wx))J.push(I[i],I[i+1],I[i+2])}
  if(!J.length)return null;const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(J);return o}
// the plaza's modules in three steps: full to 150 m; to 320 m the light model with the full one's lamps (24 on; the lit grating, 2, stays full);
// further out what of them looks up
const OWG_N=150;
function ow2GroundInit(G){if(OW2G.I)return;const D=shData().B,MB=shMatsB(),PD=bcData(),CAP=[[1500,1500,1500,1500,1500,1500,3500,1400,900,3500,1400,4500],[7000,7000,7000,7000,7000,7000,14000,5000,3500,14000,5000,16000]],NV=12;OW2G.I=[];const WM={};
  for(let lo=0;lo<3;lo++)for(let v=0;v<(lo>1?8:NV);v++){const b=v<8?D['b'+((lo?80:90)+v)]:v===8?PD['b250'+(lo?'_l':'')]:v===9?PD['b256'+(lo?'_l':'')]:v===10?owCorner(lo?4:12):owPlain(),cap=CAP[lo&1?1:0][v],A=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16),C=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3),ms=[];
    A.setUsage(THREE.DynamicDrawUsage);
    const src=b.parts.flatMap(p=>p.mats.map(m=>[b,m]));if(lo>1)for(const p of D['b'+(90+v)].parts)for(const m of p.mats)if((MB[m.m]||MB.gun).type==='MeshBasicMaterial')src.push([D['b'+(90+v)],m]);
    for(const [b,m] of src){const m0=MB[m.m]||MB.gun,mat=v>7?WM['p'+m.m]||(WM['p'+m.m]=flMat(FL_M[m.m]||3)):m0.type==='MeshStandardMaterial'?WM[m.m]||(WM[m.m]=wetMat(m0,{k:.4})):m0,ge=lo===1&&v<8?owTop(shGeo(b,m)):shGeo(b,m);if(!ge)continue;const I=new THREE.InstancedMesh(ge,mat,cap);I.instanceMatrix=A;I.instanceColor=C;I.count=0;I.frustumCulled=false;I.receiveShadow=mat.type!=='MeshBasicMaterial';G.add(I);ms.push(I)}
    OW2G.I.push({A,ms,cap,n:0,S:new Float32Array(cap*16),T:new Float32Array(cap*16)})}}
// a generator: the lists are worked out a little per frame into spare arrays, then swapped in
function*ow2GroundFill(cx,cy,cz){const ox=insO(cx),oz=insO(cz);const g=GOV.far(),R1=1100*g,R0=320*g,R1q=R1*R1,R0q=R0*R0,L=OW2G.I,B=OW2.blk,HS=300;for(const q of L)q.m=0;
  const put=(v,x,y,z,yaw,sx,sz,sy=y>300?.45:1)=>{const dq=(x-cx)**2+(y-cy)**2+(z-cz)**2;if(dq>R1q)return;const q=L[dq>R0q?12+v:v<8&&v!==2&&dq>OWG_N*OWG_N?24+v:v];if(q.m>=q.cap)return;const e=q.T,o=q.m++*16,c=Math.cos(yaw),s=Math.sin(yaw);
    e[o]=c*sx;e[o+1]=0;e[o+2]=-s*sx;e[o+3]=0;e[o+4]=0;e[o+5]=sy;e[o+6]=0;e[o+7]=0;e[o+8]=s*sz;e[o+9]=0;e[o+10]=c*sz;e[o+11]=0;e[o+12]=x-ox;e[o+13]=y;e[o+14]=z-oz;e[o+15]=1};
  if(!OW2G.seen||OW2G.seen.length<B.length)OW2G.seen=new Uint32Array(B.length);if(!OW2G.rseen)OW2G.rseen=new Uint32Array(OW2.rd.length);const seen=OW2G.seen,st=++OW2G.st;
  for(let i=Math.floor((cx-R1)/HS);i<=Math.floor((cx+R1)/HS);i++)for(let j=Math.floor((cz-R1)/HS);j<=Math.floor((cz+R1)/HS);j++){const A=OW2.bh.get(i*100000+j);if(!A)continue;
    for(const k of A){if(seen[k]===st)continue;yield;seen[k]=st;const [x,z,a,w,d,y,sm]=B[k];if(w<12||d<12||Math.hypot(x-cx,z-cz)-Math.hypot(w,d)/2>R1)continue;
      const c=Math.cos(a),s=Math.sin(a),W=(u,v)=>[x+u*c+v*s,z-u*s+v*c],top=y>300,iw=w-6,id=d-(top?6:12),nu=Math.max(1,Math.round(iw/24)),nv=Math.max(1,Math.round(id/24)),su=iw/nu,sv=id/nv;
      // half of a block that bends at the border of two wedges (side sm): rows of plain slabs, each as long as its outer edge needs, so the two halves
      // lap a little there; the shader draws both alike
      if(sm){const E=v=>w/2-RN_T8*(d/2-v),row=(v0,v1,m,yw,e0)=>{const u1=E(v1),u0=-w/2+e0,n=Math.max(1,Math.round((u1-u0)/24)),su=(u1-u0)/n;for(let p=0;p<n;p++){const [px,pz]=W(sm*(u0+(p+.5)*su),(v0+v1)/2);put(m,px,y,pz,a+yw,su/24,m===OWP.kerb?1:(v1-v0)/24)}};
        row(-d/2,-d/2+3,OWP.kerb,0,6);row(d/2-3,d/2,OWP.kerb,PI,6);row(-d/2+3,-d/2+6,OWP.plain,0,6);row(d/2-6,d/2-3,OWP.plain,0,6);for(let q=0;q<nv;q++)row(-id/2+q*sv,-id/2+(q+1)*sv,OWP.plain,0,3);
        const n=Math.max(1,Math.round((d-12)/24)),l=(d-12)/n;for(let q=0;q<n;q++){const [px,pz]=W(sm*(-w/2+1.5),-(d-12)/2+(q+.5)*l);put(OWP.kerb,px,y,pz,a+sm*PI/2,l/24,1)}
        for(const [ev,ya] of sm>0?[[-1,0],[1,PI/2]]:[[-1,-PI/2],[1,PI]]){const [px,pz]=W(sm*(-w/2+3),ev*(d/2-3));put(OWP.corner,px,y,pz,a+ya,1,1)}continue}
      for(let p=0;p<nu;p++)for(let q=0;q<nv;q++){const h=ow2Hash(k*131+p,q*977+7),v=top?Math.floor(h*6):h<.16?OWP.cov:OWP.plain,r=top?Math.floor(h*24)%4:0,[px,pz]=W(-iw/2+(p+.5)*su,-id/2+(q+.5)*sv);put(v,px,y,pz,a+r*PI/2,(r%2?sv:su)/24,(r%2?su:sv)/24)}
      // the city's corners are 6 m deep: the row behind the kerb is 3 m and leaves them out, and so do the kerbs
      const cr=top?1.5:3,kw=top?iw:w-12,kd=top?id:d-12,ku=top?nu:Math.max(1,Math.round(kw/24)),kv=top?nv:Math.max(1,Math.round(kd/24)),su2=kw/ku,sv2=kd/kv,K6=top?6:OWP.kerb;
      if(!top)for(let p=0;p<ku;p++)for(const e of[-1,1]){const [px,pz]=W(-kw/2+(p+.5)*su2,e*(d/2-4.5));put(OWP.plain,px,y,pz,a,su2/24,.125)}
      for(let p=0;p<ku;p++){const u=-kw/2+(p+.5)*su2;let [px,pz]=W(u,-d/2+1.5);put(K6,px,y,pz,a,su2/24,1);[px,pz]=W(u,d/2-1.5);put(K6,px,y,pz,a+PI,su2/24,1)}
      for(let q=0;q<kv;q++){const v=-kd/2+(q+.5)*sv2;let [px,pz]=W(-w/2+1.5,v);put(K6,px,y,pz,a+PI/2,sv2/24,1);[px,pz]=W(w/2-1.5,v);put(K6,px,y,pz,a-PI/2,sv2/24,1)}
      for(const [eu,ev,ya] of[[-1,-1,0],[1,-1,-PI/2],[1,1,PI],[-1,1,PI/2]]){const [px,pz]=W(eu*(w/2-cr),ev*(d/2-cr));put(top?7:OWP.corner,px,y,pz,a+ya,1,1)}}}
  // the low tiles filling the rest of the ground, straight from the map's 24 m cell mask: drawn 0.28 m high, so every
  // road (0.33 m and more) and block runs over them; where asphalt rounds a corner their shader draws it
  {const M=OW2.gm,N=OW2.gN,gx=OW2X-OW2H,gz=OW2Z-OW2H,i0=Math.max(0,Math.floor((cx-R1-gx)/24)),i1=Math.min(N-1,Math.floor((cx+R1-gx)/24)),j0=Math.max(0,Math.floor((cz-R1-gz)/24)),j1=Math.min(N-1,Math.floor((cz+R1-gz)/24));
    for(let i=i0;i<=i1;i++){yield;for(let j=j0;j<=j1;j++)if(M[i*N+j]===2)put(OWP.plain,gx+12+i*24,0,gz+12+j*24,0,1,1,.39)}}
  // roads are no longer tiled: the road surfaces carry their markings themselves (09d, road material)
  for(const q of L){const s=q.S;q.S=q.T;q.T=s;q.n=q.m}OW2G.ox=ox;OW2G.oz=oz;OW2G.v[0]=1e9}
// hand over the modules in view: a sphere round each against the four side planes, wide enough for the turn (5 deg) or step (10 m) that brings the next pass
const _gpm=new THREE.Matrix4(),_gfr=new THREE.Frustum();
function ow2GroundCull(){const c=camera.position,V=OW2G.v;camera.updateMatrixWorld();const m=camera.matrixWorld.elements,k=camera.projectionMatrix.elements[0];
  if((c.x-V[0])**2+(c.y-V[1])**2+(c.z-V[2])**2<100&&m[8]*V[3]+m[9]*V[4]+m[10]*V[5]>.9963&&k===V[6])return;V[0]=c.x;V[1]=c.y;V[2]=c.z;V[3]=m[8];V[4]=m[9];V[5]=m[10];V[6]=k;
  _gfr.setFromProjectionMatrix(_gpm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const [a,b,d,e]=_gfr.planes,an=a.normal,bn=b.normal,dn=d.normal,en=e.normal,HD=OW2G.hd=new Map(),HL=OW2G.hl=[];/* cells of 48 m that stand behind something (09d6m): what lies there is kept back */
  OW2G.I.forEach((q,qi)=>{const S=q.S,T=q.A.array;let n=0;for(let i=0,o=0;i<q.n;i++,o+=16){const x=S[o+12]+OW2G.ox,y=S[o+13],z=S[o+14]+OW2G.oz,r=-(42+.09*(Math.abs(x-c.x)+Math.abs(z-c.z)));
      if(an.x*x+an.y*y+an.z*z+a.constant<r||bn.x*x+bn.y*y+bn.z*z+b.constant<r||dn.x*x+dn.y*y+dn.z*z+d.constant<r||en.x*x+en.y*y+en.z*z+e.constant<r)continue;
      const ci=Math.floor(x/48),cj=Math.floor(z/48),ck=(ci+4096)*8192+cj+4096+(y>300?1e8:0);let h=HD.get(ck);if(h===undefined){h=occHid(ci*48+24,cj*48+24,42,42,1,0,y-1,y+5)?[]:0;HD.set(ck,h);if(h)HL.push({x:ci*48+24,z:cj*48+24,y,h})}if(h){h.push(qi,o);continue}
      const t=n++*16;for(let j=0;j<16;j++)T[t+j]=S[o+j]}
    for(const I of q.ms){I.count=n;I.visible=n>0;insAt(I,OW2G.ox,OW2G.oz)}if(n){q.A.updateRange.offset=0;q.A.updateRange.count=n*16;q.A.needsUpdate=true}})}
// cells that come into sight between two passes
function gndShow(){const L=OW2G.hl;if(!L)return;let m=0;for(let a=0;a<L.length;a++){const c=L[a],h=c.h;if(occHid(c.x,c.z,42,42,1,0,c.y-1,c.y+5)){L[m++]=c;continue}
    for(let i=0;i<h.length;i+=2){const g=OW2G.I[h[i]],n=g.ms[0].count,S=g.S,T=g.A.array,o=h[i+1];for(let j=0;j<16;j++)T[n*16+j]=S[o+j];occUp(g.A,n,16);for(const I of g.ms){I.count=n+1;I.visible=true}}}L.length=m}
function ow2GroundTick(){if(!OW2G.I)return;rnTick();const p=camera.position,d=(p.x-OW2G.px)**2+(p.y-OW2G.py)**2+(p.z-OW2G.pz)**2,far=d>250000;if(far||!OW2G.gen&&d>=1600){OW2G.px=p.x;OW2G.py=p.y;OW2G.pz=p.z;OW2G.gen=ow2GroundFill(p.x,p.y,p.z)}
  if(OW2G.gen){const t=performance.now();do{if(OW2G.gen.next().done){OW2G.gen=null;break}}while(far||performance.now()-t<1.2)}ow2GroundCull()}
