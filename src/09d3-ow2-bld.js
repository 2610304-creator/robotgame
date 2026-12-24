// ---------- open world 2: the showroom's Blender buildings set into the city ----------
// Every block of a district is filled with exhibits that suit the district (towers downtown, low shops in the old town, plants in the
// industrial belt); a block no exhibit fills half of is cut in two, and each building faces the nearest street. Platform districts get
// buildings on the deck and low ones under it, parcels under a bridge stay below it, landmarks and the frontier parcels take the exhibits
// made for them, and suspension bridges cross the energon canals.
// Drawing: one instanced mesh per building, material and distance. Near the camera the full model; further out the Blender far
// version (bNN_l: small parts dropped, flat runs merged) in four merged materials; nothing past the fog, nothing outside the view.
const OW2BL={T:[],P:[],H:new Map(),G:null,f:new THREE.Vector3(0,0,-1),last:{x:1e9,y:0,z:1e9,t:0},fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),R0:380,R1:1900,stat:null};
const OW2B_Z={core:['b30','b31','b32','b33','b34','b35','b13','b24','b02','b10','b14','b18','b21','b05'],slab:['b31','b34','b35','b38','b02','b33'],
  mid:['b34','b35','b37','b38','b02','b17','b18','b10','b14','b01','b05','b21','b03','b23'],old:['b37','b17','b01','b09','b38','b21'],
  ind:['b39','b40','b41','b42','b46','b47','b11','b16','b20','b23','b25','b07','b04','b12','b03','b06'],hab:['b02','b34','b38','b13','b10','b15','b21'],park:['b21','b26','b15','b14'],
  under:['b37','b17','b01','b09','b23','b18','b38','b21','b25','b10'],ruin:['b45'],plant:['b46','b39','b11'],reactor:['b47','b04','b20','b16'],mast:['b48','b05'],free:['b25','b03','b06','b15','b12','b08']};
const OW2B_H={core:2000,slab:260,mid:170,old:70,ind:220,hab:230,park:50};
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
  // suspension bridges across the canals, where no road runs within 110 m; the ground round them stays open
  const XB=[],nearRoad=(x,z,m)=>{const q=OW2.rh.get(Math.floor(x/300)*100000+Math.floor(z/300))||[];return q.some(i=>{const r=OW2.rd[i];return r[5]<1&&segD(x,z,r[0],r[1],r[2],r[3])<m+r[4]/2})};
  const kb=ti('b22');if(kb>=0)for(const [ax,az,bx,bz] of OW2.CAN){const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;
    for(let t=.18;t<.9;t+=.16){const x=ax+ux*L*t,z=az+uz*L*t;if(nearRoad(x,z,110)||XB.some(([qx,qz])=>Math.hypot(qx-x,qz-z)<600))continue;XB.push([x,z]);put(kb,x,0,z,Math.atan2(ux,uz))}}
  const nearXB=(x,z,r)=>XB.some(([qx,qz])=>Math.hypot(qx-x,qz-z)<r+110);
  // height under a bridge from a platform to a skyway
  const capBR=(x,z,r,h,y)=>{for(const B of OW2.BR||[]){const dx=B.bx-B.ax,dz=B.bz-B.az,L2=dx*dx+dz*dz,t=clamp(((x-B.ax)*dx+(z-B.az)*dz)/L2,0,1);if(Math.hypot(B.ax+dx*t-x,B.az+dz*t-z)<r+20)h=Math.min(h,lerp(B.ay,B.yc??B.by,t)-16-y)}return h};
  const X={};// what the second plan (09d3a) adds: its tests
  // fill part of a block: (u,v) its centre and (w,d) its size in the block's frame, (BW,BD) the block's size
  const fill=(C,u,v,w,d,y,hMax,list,dep)=>{const c=Math.cos(C.a),s=Math.sin(C.a),x=C.x+u*c+v*s,z=C.z-u*s+v*c;if(nearXB(x,z,Math.hypot(w,d)/2))return;
    const e=[[C.d/2+v,0],[C.d/2-v,PI],[C.w/2+u,PI/2],[C.w/2-u,-PI/2]].sort((p,q)=>p[0]-q[0]),cand=[];
    for(const bl of list){const k=ti(bl);if(k<0)continue;const t=T[k];if(t.h>hMax)continue;
      for(const [,ph] of e.slice(0,2)){const sw=Math.abs(Math.sin(ph))>.5,fw=sw?t.d:t.w,fd=sw?t.w:t.d;if(fw<=w-10&&fd<=d-10){const q=t.w*t.d/(w*d);cand.push([k,ph,q,q>(dep&&(t.h>150||Math.max(t.w,t.d)>3.5*Math.min(t.w,t.d))?.22:.45)]);break}}}
    const good=cand.filter(q=>q[3]);
    if(!good.length&&dep<4&&Math.max(w,d)>=90){if(w>=d){const m=w*(.42+rnd()*.16);fill(C,u-w/2+m/2,v,m,d,y,hMax,list,dep+1);fill(C,u+m/2,v,w-m,d,y,hMax,list,dep+1)}
      else{const m=d*(.42+rnd()*.16);fill(C,u,v-d/2+m/2,w,m,y,hMax,list,dep+1);fill(C,u,v+m/2,w,d-m,y,hMax,list,dep+1)}return}
    // weighted draw (fewer of a kind already in the city weigh more); one that would stand on a road gives way to the next, and if none fits the part is cut again
    const pool=good.length?good:cand.sort((p,q)=>q[2]-p[2]).slice(0,2),wt=q=>q[2]/(1+T[q[0]].n/30);
    while(pool.length){let tot=0;for(const q of pool)tot+=wt(q);let r=rnd()*tot,pi=0;for(;pi<pool.length-1;pi++){r-=wt(pool[pi]);if(r<=0)break}const pk=pool.splice(pi,1)[0];
      if(!hit(pk[0],x,y,z,C.a+pk[1],X.open?1:0)&&(!X.open||X.open(pk[0],x,z,C.a+pk[1]))){put(pk[0],x,y,z,C.a+pk[1]);if(OW2R.OUT.has(T[pk[0]].bl))P[P.length-1][7]=[C,u,v,w,d,y,hMax,list];return}}
    if(dep<4&&Math.max(w,d)>=60){if(w>=d){fill(C,u-w/4,v,w/2,d,y,hMax,list,dep+1);fill(C,u+w/4,v,w/2,d,y,hMax,list,dep+1)}else{fill(C,u,v-d/4,w,d/2,y,hMax,list,dep+1);fill(C,u,v+d/4,w,d/2,y,hMax,list,dep+1)}}};
  const drop=new Set();
  let nc=0;for(const C of OW2.cells){if(++nc%12===0)yield;const n0=P.length,list=OW2B_Z[C.t]||OW2B_Z.mid,hz=(OW2B_H[C.t]||170)*(C.r<3200?1:C.r<6000?.85:.65);
    if(C.E){if(C.top)fill(C,0,0,C.w,C.d,C.E+1.1,capBR(C.x,C.z,Math.hypot(C.w,C.d)/2,hz,C.E+1.1),list,0);if(!C.lift)fill(C,0,0,C.w-12,C.d-12,C.y+1.1,C.E-10.5-C.y,OW2B_Z.under,0)}
    else if(C.top)fill(C,0,0,C.w,C.d,C.y+1.1,capBR(C.x,C.z,Math.hypot(C.w,C.d)/2,hz,C.y+1.1),list,0);
    if(C.y>1||C.cut)for(let i=n0;i<P.length;i++)drop.add(i)}
  // nor does the ground under the stepped stands round the plaza
  {const [sx,sz,sR]=OW2.stair;for(let i=0;i<P.length;i++){const a=Math.abs(P[i][5]-sx),b=Math.abs(P[i][6]-sz);if(Math.max(a,b,(a+b)/Math.SQRT2)<sR+T[P[i][0]].r+4)drop.add(i)}}  // the central plaza keeps no buildings (planned all the same, so every other block keeps its draw)
  // landmarks and frontier parcels
  const LM={arena:['b49','b26'],gate:['b50'],tether:['b51'],obelisk:['b53']};let na=0;
  for(const L of OW2.lots){if(LM[L.kind]){const k=ti(L.kind==='arena'?LM.arena[na++%2]:LM[L.kind][0]);if(k>=0)put(k,L.x,L.base+(L.base>1?1.1:0),L.z,L.yaw||0);continue}
    const list=L.zone==='fr'&&OW2B_Z[L.kind];if(!list)continue;const R=Math.hypot(L.w,L.d)/2+30,ok=list.map(ti).filter(k=>k>=0&&T[k].r<=R);
    while(ok.length){const k=ok.splice(Math.floor(rnd()*ok.length),1)[0],yaw=(L.yaw||0)+Math.floor(rnd()*4)*PI/2;if(!hit(k,L.x,L.base,L.z,yaw)){put(k,L.x,L.base,L.z,yaw);break}}}
  if(drop.size){const Q=P.filter((_,i)=>!drop.has(i));OW2BL.plaza=[...drop].map(i=>T[P[i][0]].bl).join(' ');P.length=0;for(const p of Q)P.push(p);for(const t of T)t.n=0;for(const p of P)T[p[0]].n++}
  // spatial hash (400 m)
  const hash=()=>{OW2BL.H.clear();for(const t of T)t.n=0;for(let i=0;i<P.length;i++){const q=Math.floor(P[i][5]/400)*100000+Math.floor(P[i][6]/400);if(!OW2BL.H.has(q))OW2BL.H.set(q,[]);OW2BL.H.get(q).push(i);T[P[i][0]].n++}};hash();
  // the towers are planned round this first plan, then single places change: no more loose road pieces, and streets with fronts (09d3a)
  yield*twPlan(bcData(),q);
  Object.assign(X,{P,T,ti,hit,put,fill,q,capBR,seg:(ax,az,bx,bz,w,e=0)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e),
    reset:()=>{QH.clear();for(const p of P){const t=T[p[0]],k=Math.floor(p[5]/200)*100000+Math.floor(p[6]/200);if(!QH.has(k))QH.set(k,[]);QH.get(k).push([ob(p[5],p[6],p[4],t.w,t.d),p[2],p[2]+t.h])}},
    lapRoad:(x,z,a,w,d)=>{const A=ob(x,z,a,w,d);for(const n of OW2.rh.get(Math.floor(x/300)*100000+Math.floor(z/300))||[]){const r=OW2.rd[n];if(r[5]>1)continue;const L=Math.hypot(r[2]-r[0],r[3]-r[1]);if(L>1&&lap(A,ob((r[0]+r[2])/2,(r[1]+r[3])/2,Math.atan2(r[2]-r[0],r[3]-r[1]),r[4],L)))return true}return false}});
  yield*ow2RowPlan(X);hash();
  // the instanced meshes: per building a near set (full model, per material) and a far set
  // the old buildings are held darker than in the showroom, their roofs most, and take the street's light
  const WM={},OM=new Map(),old=m=>{if(m.type!=='MeshStandardMaterial'||m===MP.room||m===MP.win||m===MP.sign||m===MP.glass)return m;if(!OM.has(m))OM.set(m,stMat(m,{dark:.05,top:.5}));return OM.get(m)},G=OW2BL.G=new THREE.Group();OW2.grp.add(G);const MP=shMatsP(),mk=(geo,mat,A,cap)=>{const I=new THREE.InstancedMesh(geo,mat,cap);I.instanceMatrix=A;I.count=0;I.visible=false;I.frustumCulled=false;
    I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);G.add(I);return I};
  for(const t of T){if(!t.n)continue;yield;const c0=Math.min(t.n,40),c1=Math.min(t.n,1500);t.A0=new THREE.InstancedBufferAttribute(new Float32Array(c0*16),16);t.A1=new THREE.InstancedBufferAttribute(new Float32Array(c1*16),16);
    t.A0.setUsage(THREE.DynamicDrawUsage);t.A1.setUsage(THREE.DynamicDrawUsage);t.c0=c0;t.c1=c1;t.M0=[];t.M1=t.far.map(([g,m])=>mk(g,m===OW2BL.FM.a||m===OW2BL.FM.b?old(m):m,t.A1,c1));
    const B=D[t.bl];for(const part of B.parts)for(const m of part.mats){let g=shGeo(B,m);if(part.n!==B.name){g=g.clone();g.translate(part.p[0],part.p[1],part.p[2])}t.M0.push(mk(g,old(/^(conc|curb|asph|tar)$/.test(m.m)?WM[m.m]||(WM[m.m]=wetMat(MP[m.m],{k:.13,low:5,fl:1,yard:1})):MP[m.m]||MP.gun),t.A0,c0))}
    t.R=Math.min(OW2BL.R1,Math.max(1300,650+t.h*4+t.r));t.R0=OW2BL.R0+t.r}
  OW2BL.stat={types:T.length,placed:P.length,bridges:XB.length,ms:Math.round(performance.now()-t0)}}
// refill the instance lists when the camera has moved or turned (or every half second)
function ow2BldTick(){if(!OW2BL.G)return;const c=camera.position,L=OW2BL.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10];
  if((c.x-L.x)**2+(c.y-L.y)**2+(c.z-L.z)**2<400&&fx*OW2BL.f.x+fy*OW2BL.f.y+fz*OW2BL.f.z>.998&&now-L.t<500)return;L.x=c.x;L.y=c.y;L.z=c.z;L.t=now;OW2BL.f.set(fx,fy,fz);
  OW2BL.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);OW2BL.fr.setFromProjectionMatrix(OW2BL.pm);const T=OW2BL.T,P=OW2BL.P,fr=OW2BL.fr,sp=OW2BL.sp,R1=OW2BL.R1;
  const ox=insO(c.x),oz=insO(c.z);for(const t of T){t.k0=0;t.k1=0}
  for(let i=Math.floor((c.x-R1)/400);i<=Math.floor((c.x+R1)/400);i++)for(let j=Math.floor((c.z-R1)/400);j<=Math.floor((c.z+R1)/400);j++){const A=OW2BL.H.get(i*100000+j);if(!A)continue;
    for(const n of A){const p=P[n],t=T[p[0]],dx=p[5]-c.x,dz=p[6]-c.z,d=Math.sqrt(dx*dx+dz*dz)-t.r;if(d>t.R)continue;sp.center.set(p[5],p[2]+t.h/2,p[6]);sp.radius=Math.hypot(t.r,t.h/2)+30+.07*Math.max(0,d);if(!fr.intersectsSphere(sp))continue;
      const near=d<t.R0&&t.k0<t.c0,a=near?t.A0.array:t.A1.array,o=(near?t.k0++:t.k1++)*16;if(!near&&t.k1>t.c1){t.k1--;continue}
      const yc=Math.cos(p[4]),ys=Math.sin(p[4]);a[o]=yc;a[o+1]=0;a[o+2]=-ys;a[o+3]=0;a[o+4]=0;a[o+5]=1;a[o+6]=0;a[o+7]=0;a[o+8]=ys;a[o+9]=0;a[o+10]=yc;a[o+11]=0;a[o+12]=p[1]-ox;a[o+13]=p[2];a[o+14]=p[3]-oz;a[o+15]=1}}
  for(const t of T){if(!t.A0)continue;for(const [A,k,M] of[[t.A0,t.k0,t.M0],[t.A1,t.k1,t.M1]]){if(k){A.updateRange.offset=0;A.updateRange.count=k*16;A.needsUpdate=true}for(const I of M){I.count=k;I.visible=k>0;insAt(I,ox,oz)}}}}
