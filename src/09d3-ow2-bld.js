// ---------- open world 2: the showroom's Blender buildings set into the city ----------
// The blocks are built in rows along their streets by 09d3a, the towers set by 09d6c; here are the types, the tests, the landmarks and
// the parcels outside the city, and the drawing.
// Drawing: one instanced mesh per building, material and distance. Near the camera the full model; further out the Blender far
// version (bNN_l: small parts dropped, flat runs merged) in four merged materials; nothing past the fog, nothing outside the view.
const OW2BL={T:[],P:[],H:new Map(),G:null,f:new THREE.Vector3(0,0,-1),last:{x:1e9,y:0,z:1e9,t:0},fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),R0:380,R1:1900,stat:null};
const OW2B_Z={ruin:['b45'],plant:['b46','b39','b11'],reactor:['b47','b04','b20','b16'],mast:['b48','b05'],free:['b25','b03','b15','b23','b10','b01']};// the parcels outside the city
// far version: four merged materials (painted metal, matte, glow, sign) plus the interior-mapped glass
function ow2BFar(L){const MP=shMatsP(),G={};if(!OW2BL.FM)OW2BL.FM={a:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.42}),b:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.08,roughness:.85}),
    g:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),r:MP.room,w:MP.win,s:MP.sign};
  if(!OW2BL.FM.a.wet)for(const k of['a','b']){const m=OW2BL.FM[k]=wetMat(OW2BL.FM[k],{k:.13,low:5,fl:1,yard:1});m.wet=true}// yards and slabs at a building's foot
  for(const m of L.parts[0].mats){const n=m.m,mt=MP[n]||MP.gun,k=n.startsWith('glow')?'g':n==='room'?'r':n==='win'?'w':(n==='sign'||n==='holo')?'s':n==='glass'?'a':(mt.metalness>=.5?'a':'b');
    const c=n==='glass'?new THREE.Color(0x1a2634):mt.color.clone().multiplyScalar(k==='g'?1:n==='conc'||n==='curb'?.62:.85);(G[k]=G[k]||[]).push([shGeo(L,m),c])}
  const out=[];for(const k in G){let nv=0,ni=0;for(const [g] of G[k]){nv+=g.attributes.position.count;ni+=g.index.count}
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let o=0,q=0;
    for(const [g,c] of G[k]){const n=g.attributes.position.count,ix=g.index.array;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);
      for(let i=0;i<n;i++){C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b}for(let i=0;i<ix.length;i++)I[q+i]=ix[i]+o;o+=n;q+=ix.length}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
    g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(nv<65536?Uint16Array.from(I):I,1));g.computeBoundingSphere();out.push([g,OW2BL.FM[k]])}
  return out}
function*ow2BldPlan(q){const t0=performance.now(),BC=bcData(),D={...shData().B,...BC},TI={},T=OW2BL.T,P=OW2BL.P;let sd=4242;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(const k in OW2ALT)if(BC[OW2ALT[k]])for(const e of['','_l'])D[k+e]=BC[OW2ALT[k]+e];inMats(shMatsP());// newer models and their halls (09d6i)
  const SB=shData().B;// types made later (the gates, 09d3b) are looked up there
  // type info from the far version: footprint, height, centre of the footprint in model space
  const ti=bl=>{if(bl in TI)return TI[bl];for(const q of[bl,bl+'_l'])if(!D[q]&&SB[q])D[q]=SB[q];const L=D[bl+'_l'];if(!L||!D[bl])return TI[bl]=-1;const far=ow2BFar(L),bb=new THREE.Box3();for(const [g] of far){g.computeBoundingBox();bb.union(g.boundingBox)}
    T.push({bl,far,w:bb.max.x-bb.min.x,d:bb.max.z-bb.min.z,h:bb.max.y,ox:(bb.min.x+bb.max.x)/2,oz:(bb.min.z+bb.max.z)/2,r:Math.hypot(bb.max.x-bb.min.x,bb.max.z-bb.min.z)/2,n:0});return TI[bl]=T.length-1};
  // footprints as oriented boxes: no building may stand on a road at its level or on another building
  const ob=(x,z,a,w,d)=>[x,z,Math.cos(a),Math.sin(a),w/2,d/2],pr=(O,ux,uz)=>Math.abs(O[2]*ux-O[3]*uz)*O[4]+Math.abs(O[3]*ux+O[2]*uz)*O[5],
    lap=(A,B)=>{for(const [ux,uz] of[[A[2],-A[3]],[A[3],A[2]],[B[2],-B[3]],[B[3],B[2]]])if(Math.abs((A[0]-B[0])*ux+(A[1]-B[1])*uz)>pr(A,ux,uz)+pr(B,ux,uz)-.5)return false;return true},QH=new Map();
  const hit=(k,x,y,z,yaw,pad=0)=>{const t=T[k],A=ob(x,z,yaw,t.w+pad,t.d+pad),y1=y+t.h,m=t.r+30;
    for(let i=Math.floor((x-m)/300);i<=Math.floor((x+m)/300);i++)for(let j=Math.floor((z-m)/300);j<=Math.floor((z+m)/300);j++)for(const n of OW2.rh.get(i*100000+j)||[]){const r=OW2.rd[n];
      if(r[5]<y-3||r[5]>y1+1)continue;const L=Math.hypot(r[2]-r[0],r[3]-r[1]);if(L>1&&lap(A,ob((r[0]+r[2])/2,(r[1]+r[3])/2,Math.atan2(r[2]-r[0],r[3]-r[1]),r[4],L)))return true}
    for(const o of OW2.ob)if(o[5]<y1&&y<o[6]&&segD(x,z,o[0],o[1],o[2],o[3])<t.r+o[4]/2){const L=Math.hypot(o[2]-o[0],o[3]-o[1]);if(lap(A,ob((o[0]+o[2])/2,(o[1]+o[3])/2,Math.atan2(o[2]-o[0],o[3]-o[1]),o[4],L)))return true}
    for(let i=Math.floor((x-m-250)/200);i<=Math.floor((x+m+250)/200);i++)for(let j=Math.floor((z-m-250)/200);j<=Math.floor((z+m+250)/200);j++)for(const [B,b0,b1] of QH.get(i*100000+j)||[])if(b0<y1&&y<b1&&lap(A,B))return true;
    return false};
  const put=(k,x,y,z,yaw)=>{const t=T[k],c=Math.cos(yaw),s=Math.sin(yaw);P.push([k,x-(t.ox*c+t.oz*s),y,z-(-t.ox*s+t.oz*c),yaw,x,z]);t.n++;
    const q=Math.floor(x/200)*100000+Math.floor(z/200);if(!QH.has(q))QH.set(q,[]);QH.get(q).push([ob(x,z,yaw,t.w,t.d),y,y+t.h])};
  const segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1,t=clamp(((px-ax)*dx+(pz-az)*dz)/L2,0,1);return Math.hypot(ax+dx*t-px,az+dz*t-pz)};
  const X={};// what the second plan (09d3a) uses: types, tests, the way to place
  // landmarks and frontier parcels
  const LM={arena:['b49','b26'],gate:['b50'],tether:['b51'],obelisk:['b53']};let na=0;
  for(const L of OW2.lots){if(LM[L.kind]){const k=ti(L.kind==='arena'?LM.arena[na++%2]:LM[L.kind][0]);if(k>=0)put(k,L.x,L.base+(L.base>1?1.1:0),L.z,L.yaw||0);continue}
    const list=L.zone==='fr'&&OW2B_Z[L.kind];if(!list)continue;const R=Math.hypot(L.w,L.d)/2+30,ok=list.map(ti).filter(k=>k>=0&&T[k].r<=R);
    while(ok.length){const k=ok.splice(Math.floor(rnd()*ok.length),1)[0],yaw=(L.yaw||0)+Math.floor(rnd()*4)*PI/2;if(!hit(k,L.x,L.base,L.z,yaw)){put(k,L.x,L.base,L.z,yaw);break}}}
  // spatial hash (400 m)
  const hash=()=>{OW2BL.H.clear();for(const t of T)t.n=0;for(let i=0;i<P.length;i++){const q=Math.floor(P[i][5]/400)*100000+Math.floor(P[i][6]/400);if(!OW2BL.H.has(q))OW2BL.H.set(q,[]);OW2BL.H.get(q).push(i);T[P[i][0]].n++}};hash();
  // the towers are set first (09d6c), then every block gets its rows of buildings (09d3a)
  yield*twPlan(bcData(),q);
  Object.assign(X,{P,T,ti,hit,put,q,seg:(ax,az,bx,bz,w,e=0)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e)});
  yield*ow2RowPlan(X);hash();for(const p of P){p[7]=Math.cos(p[4]);p[8]=Math.sin(p[4])}
  // the instanced meshes: per building a near set (full model, per material) and a far set
  // the old buildings are held darker than in the showroom, their roofs most, and take the street's light
  const WM={},OM=new Map(),old=m=>{if(m.type!=='MeshStandardMaterial'||m===MP.room||m===MP.win||m===MP.sign||m===MP.glass)return m;if(!OM.has(m))OM.set(m,stMat(m,{dark:.05,top:.5}));return OM.get(m)},G=OW2BL.G=new THREE.Group();OW2.grp.add(G);const MP=shMatsP(),mk=(geo,mat,A,cap)=>{const I=new THREE.InstancedMesh(geo,mat,cap);I.instanceMatrix=A;I.count=0;I.visible=false;I.frustumCulled=false;
    I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);G.add(I);return I};
  for(const t of T){if(!t.n)continue;yield;const c0=Math.min(t.n,40),c1=Math.min(t.n,1500);t.A0=new THREE.InstancedBufferAttribute(new Float32Array(c0*16),16);t.A1=new THREE.InstancedBufferAttribute(new Float32Array(c1*16),16);
    t.A0.setUsage(THREE.DynamicDrawUsage);t.A1.setUsage(THREE.DynamicDrawUsage);t.c0=c0;t.c1=c1;t.M0=[];t.M1=t.far.map(([g,m])=>mk(g,m===OW2BL.FM.a||m===OW2BL.FM.b?old(m):m,t.A1,c1));
    const B=D[t.bl];for(const part of B.parts)for(const m of part.mats){let g=shGeo(B,m);if(part.n!==B.name){g=g.clone();g.translate(part.p[0],part.p[1],part.p[2])}t.M0.push(mk(g,old(/^(conc|curb|asph|tar)$/.test(m.m)?WM[m.m]||(WM[m.m]=wetMat(MP[m.m],{k:.13,low:5,fl:1,yard:1})):MP[m.m]||MP.gun),t.A0,c0))}
    t.bx=/^b(01|05|1[045]|2[0126]|4[589]|5\d|06)/.test(t.bl)?0:/^b(04|16|47)$/.test(t.bl)?.75:1;/* masts, domes, pavilions, landmarks: no box (09d3 ow2BoxTick), round ones a slim one */t.R=t.bx?clamp(850+t.h*4+t.r,1000,OW2BL.R1):Math.min(OW2BL.R1,Math.max(1300,650+t.h*4+t.r));t.R0=OW2BL.R0+t.r}
  ow2BoxMake(G);
  OW2BL.stat={types:T.length,placed:P.length,ms:Math.round(performance.now()-t0)}}
// past the reach of the models the city goes on to the haze as plain boxes with lit windows: one mesh, one draw. A box is a little
// smaller than its building, so where both are drawn it hides inside. The windows fade to their mean where they get smaller than a pixel.
const OW2BX={R:4200,cap:12000,I:null,l:[1e9,0,0,0,0]};
function ow2BoxMake(G){const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);g.setIndex([...g.index.array].filter((_,i)=>i<18||i>=24));// no floor
  const m=new THREE.MeshStandardMaterial({color:0x0e1114,metalness:.1,roughness:.95,envMapIntensity:.14});m.extensions={derivatives:true};m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vBq;varying vec2 vBs;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {vec3 q=position*vec3(length(instanceMatrix[0].xyz),instanceMatrix[1].y,length(instanceMatrix[2].xyz));vBq=vec3(abs(normal.x)>.5?q.z+40.:q.x,q.y,normal.y);vBs=fract(sin(vec2(dot(instanceMatrix[3].xz,vec2(.129,.782)),dot(instanceMatrix[3].xz,vec2(.397,.113))))*437.58);}
    #endif`);
    s.fragmentShader='varying vec3 vBq;varying vec2 vBs;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=(.7+.6*vBs.x)*(vBq.z>.5?.6:1.);').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(vBq.z<.5){vec2 c=vBq.xy/vec2(7.,6.),id=floor(c),f=fract(c),w=fwidth(c);float h=fract(sin(dot(id+floor(vBs*91.),vec2(12.9898,78.233)))*43758.5453),k=clamp(max(w.x,w.y)*1.6-.3,0.,1.),d=.06+.2*vBs.y;
      float a=mix(step(h,d)*step(.18,f.x)*step(f.x,.82)*step(.2,f.y)*step(f.y,.75),d*.35,k);totalEmissiveRadiance+=mix(vec3(1.,.62,.3),vec3(.75,.85,.95),step(.6,vBs.x))*a*1.1;}`)};
  m.customProgramCacheKey=()=>'ow2box';const I=OW2BX.I=new THREE.InstancedMesh(g,m,OW2BX.cap);I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(OW2BX.cap*3).fill(1),3);I.count=0;I.frustumCulled=false;I.position.set(OW2X,0,OW2Z);G.add(I)}
function ow2BoxTick(c,fx,fy,fz){const I=OW2BX.I,L=OW2BX.l;if(!I)return;const h=Math.hypot(fx,fz)||1,ux=fx/h,uz=fz/h,all=h<.5?1:0;if((c.x-L[0])**2+(c.z-L[1])**2<8100&&(L[4]&&all||ux*L[2]+uz*L[3]>.95&&L[4]===all))return;OW2BX.l=[c.x,c.z,ux,uz,all];
  const lim=all?-2:Math.cos(Math.min(3,Math.atan(1/camera.projectionMatrix.elements[0])+.45+Math.abs(fy)*.7)),R=OW2BX.R*GOV.far(),a=I.instanceMatrix.array,T=OW2BL.T;let n=0;
  for(let i=Math.floor((c.x-R)/400);i<=Math.floor((c.x+R)/400);i++)for(let j=Math.floor((c.z-R)/400);j<=Math.floor((c.z+R)/400);j++){const A=OW2BL.H.get(i*100000+j);if(!A)continue;const X=i*400+200-c.x,Z=j*400+200-c.z,D=Math.hypot(X,Z);if(D>R+280||D>600&&X*ux+Z*uz<lim*D-290)continue;
    for(const q of A){const p=OW2BL.P[q],t=T[p[0]],d=Math.hypot(p[5]-c.x,p[6]-c.z)-t.r;if(!t.bx||d<t.R-130||d>R||n>=OW2BX.cap)continue;const yc=Math.cos(p[4]),ys=Math.sin(p[4]),w=(t.w-5)*t.bx,e=(t.d-5)*t.bx,o=n++*16;
      a[o]=yc*w;a[o+1]=0;a[o+2]=-ys*w;a[o+3]=0;a[o+4]=0;a[o+5]=t.h*.94;a[o+6]=0;a[o+7]=0;a[o+8]=ys*e;a[o+9]=0;a[o+10]=yc*e;a[o+11]=0;a[o+12]=p[5]-OW2X;a[o+13]=p[2];a[o+14]=p[6]-OW2Z;a[o+15]=1}}
  I.count=n;I.visible=n>0;const M=I.instanceMatrix;M.updateRange.offset=0;M.updateRange.count=n*16;M.needsUpdate=true}
// one building into the list of its type; up: into a list that is being drawn already
function ow2BldPut(p,t,up){const c=camera.position,dx=p[5]-c.x,dz=p[6]-c.z,near=Math.sqrt(dx*dx+dz*dz)-t.r<t.R0&&t.k0<t.c0,A=near?t.A0:t.A1,a=A.array;if(!near&&t.k1>=t.c1)return;const k=near?t.k0++:t.k1++,o=k*16,yc=p[7],ys=p[8];
  a[o]=yc;a[o+1]=0;a[o+2]=-ys;a[o+3]=0;a[o+4]=0;a[o+5]=1;a[o+6]=0;a[o+7]=0;a[o+8]=ys;a[o+9]=0;a[o+10]=yc;a[o+11]=0;a[o+12]=p[1]-OW2BL.ox;a[o+13]=p[2];a[o+14]=p[3]-OW2BL.oz;a[o+15]=1;
  if(up){occUp(A,k,16);for(const I of near?t.M0:t.M1){I.count=k+1;I.visible=true;insAt(I,OW2BL.ox,OW2BL.oz)}}}
// refill the instance lists when the camera has moved or turned (or every half second)
function ow2BldTick(){if(!OW2BL.G)return;const c=camera.position,L=OW2BL.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10];ow2BoxTick(c,fx,fy,fz);
  if((c.x-L.x)**2+(c.y-L.y)**2+(c.z-L.z)**2<400&&fx*OW2BL.f.x+fy*OW2BL.f.y+fz*OW2BL.f.z>.998&&now-L.t<500)return;L.x=c.x;L.y=c.y;L.z=c.z;L.t=now;OW2BL.f.set(fx,fy,fz);
  OW2BL.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);OW2BL.fr.setFromProjectionMatrix(OW2BL.pm);const T=OW2BL.T,P=OW2BL.P,fr=OW2BL.fr,sp=OW2BL.sp,R1=OW2BL.R1,N=OW2BL.pend=[];
  const ox=OW2BL.ox=insO(c.x),oz=OW2BL.oz=insO(c.z);for(const t of T){t.k0=0;t.k1=0}
  for(let i=Math.floor((c.x-R1)/400);i<=Math.floor((c.x+R1)/400);i++)for(let j=Math.floor((c.z-R1)/400);j<=Math.floor((c.z+R1)/400);j++){const A=OW2BL.H.get(i*100000+j);if(!A)continue;
    for(const n of A){const p=P[n],t=T[p[0]],dx=p[5]-c.x,dz=p[6]-c.z,d=Math.sqrt(dx*dx+dz*dz)-t.r;if(d>t.R)continue;sp.center.set(p[5],p[2]+t.h/2,p[6]);sp.radius=Math.hypot(t.r,t.h/2)+30+.07*Math.max(0,d);if(!fr.intersectsSphere(sp))continue;
      if(occBld(p))N.push(n);/* behind other buildings: kept back until it shows (09d6m) */else ow2BldPut(p,t,0)}}
  for(const t of T){if(!t.A0)continue;for(const [A,k,M] of[[t.A0,t.k0,t.M0],[t.A1,t.k1,t.M1]]){if(k){A.updateRange.offset=0;A.updateRange.count=k*16;A.needsUpdate=true}for(const I of M){I.count=k;I.visible=k>0;insAt(I,ox,oz)}}}}
