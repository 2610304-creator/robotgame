// ---------- the plaza wall: four great petals round the rim of the central plaza (tools/showroom-blender/b100_petal.py) ----------
// A petal is put together from Blender modules: 4 degree bays per slab of six storeys, an edge piece with the stairs per slab, half a
// gate, half a crown and half the outer armour; the other halves are mirror images. Every module's meta says where it stands in the
// petal (meta.pw: y, R, at = angles round the plaza) and carries its colliders as turned boxes [x,z,hx,hz,yaw,y0,h] in its own frame.
// Drawing: one instanced mesh per module and material, the full model near the camera, the light one further out (the great armour plates carry
// the plate texture larger: meta.pw.big). Map 2 has all four
// petals, map 1 one of them as an exhibit; both use the same modules and the same colliders.
const PW={R0:260,R1:4500,T:null,sets:[],fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),n:0};
function pwMir(g){const o=new THREE.BufferGeometry(),f=a=>{const s=a.array.slice();for(let i=0;i<s.length;i+=3)s[i]=-s[i];return new THREE.BufferAttribute(s,3)},ix=g.index.array.slice();
  for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}o.setAttribute('position',f(g.attributes.position));o.setAttribute('normal',f(g.attributes.normal));
  for(const k of['color','uv'])if(g.attributes[k])o.setAttribute(k,g.attributes[k]);o.setIndex(new THREE.BufferAttribute(ix,1));return o}
// module types: a mirrored module is a type of its own
// the windows of the light models: every copy of a module shows other rooms
function pwRoom(){if(PW.RM)return PW.RM;const b=shMatsP().room,m=b.clone(),f=b.onBeforeCompile;m.defines=b.defines;m.extensions=b.extensions;
  m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
    {vec2 q=fract(sin(vec2(dot(instanceMatrix[3].xz,vec2(.129,.782)),dot(instanceMatrix[3].xy,vec2(.397,.113))))*437.58);vUv+=vec2(floor(q.x*90.)*2.,floor(q.y*90.))/64.;}
    #endif`)};return PW.RM=m}
// plain metal of the light models, toned to the textured plates of the full ones
function pwMetal(){return PW.FA||(PW.FA=new THREE.MeshStandardMaterial({vertexColors:true,color:new THREE.Color(.5,.5,.5),metalness:.8,roughness:.5}))}
function pwTypes(){if(PW.T)return PW.T;const D=shData().B,MP=shMatsP(),T=[];
  for(const n in D){const w=(D[n].meta||{}).pw;if(!w||!D[n+'_l'])continue;const nr=D[n].parts[0].mats.map(m=>{const g=shGeo(D[n],m);if(w.big){const U=g.attributes.uv.array;for(let i=0;i<U.length;i++)U[i]*=.3}return[g,MP[m.m]||MP.gun]}),fr=ow2BFar(D[n+'_l']).map(([g,m])=>[g,m===MP.room?pwRoom():m===OW2BL.FM.a?pwMetal():m]),bb=new THREE.Box3();for(const [g] of nr){g.computeBoundingBox();bb.union(g.boundingBox)}
    const c=bb.getCenter(new THREE.Vector3()),e=bb.getSize(new THREE.Vector3()).multiplyScalar(.5),r=e.length();
    for(const s of w.mir?[1,-1]:[1]){const G=L=>s>0?L:L.map(([g,m])=>[pwMir(g),m]);T.push({w,s,n0:G(nr),f0:G(fr),c:[c.x*s,c.y,c.z],e,r,y0:w.y+bb.min.y,y1:w.y+bb.max.y,L:null})}}
  return PW.T=T}
// a set of petals {x,y,z,a}: a = the angle of the petal's middle round the plaza
function pwAdd(G,petals){const T=pwTypes(),S={E:[],T:[],petals,ox:petals[0].x,oz:petals[0].z,last:[1e9,0,0,0,0,0,0]};
  T.forEach((t,ti)=>{const n=petals.length*t.w.at.length,mk=L=>{const A=new THREE.InstancedBufferAttribute(new Float32Array(n*16),16);A.setUsage(THREE.DynamicDrawUsage);const C=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);
      return{A,k:0,M:L.map(([g,m])=>{const I=new THREE.InstancedMesh(g,m,n);I.instanceMatrix=A;I.instanceColor=C;I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=true;I.position.set(S.ox,0,S.oz);G.add(I);return I})}};
    S.T.push([mk(t.n0),mk(t.f0)]);
    petals.forEach((p,pi)=>{for(const q of t.w.at){const d=q*t.s*PI/180,a=p.a+d,c=Math.cos(a),s=Math.sin(a),x=p.x+s*t.w.R,z=p.z+c*t.w.R,y=p.y+t.w.y,[cx,cy,cz]=t.c;S.E.push({ti,pi,d,c,s,a,x,y,z,wx:x+cx*c+cz*s,wy:y+cy,wz:z-cx*s+cz*c,Q:null})}})});
  for(const p of petals)p.E=S.E.filter(e=>petals[e.pi]===p);PW.sets.push(S);return S}
// module q into the list of its type; up: into a list that is being drawn already
function pwPut(S,q,up){const c=camera.position,s=S.T[q.ti][Math.hypot(q.wx-c.x,q.wy-c.y,q.wz-c.z)-PW.T[q.ti].r<PW.R0?0:1],a=s.A.array,k=s.k++,o=k*16;a[o]=q.c;a[o+1]=0;a[o+2]=-q.s;a[o+3]=0;a[o+4]=0;a[o+5]=1;a[o+6]=0;a[o+7]=0;a[o+8]=q.s;a[o+9]=0;a[o+10]=q.c;a[o+11]=0;a[o+12]=q.x-S.ox;a[o+13]=q.y;a[o+14]=q.z-S.oz;a[o+15]=1;
  if(up){occUp(s.A,k,16);for(const I of s.M){I.count=k+1;I.visible=true}}}
const pwHid=q=>{const e=PW.T[q.ti].e;return occHid(q.wx,q.wz,e.x+.5,e.z+.5,q.c,q.s,q.wy-e.y-.5,q.wy+e.y+.5)};
// refill the instance lists when the camera has moved or turned, or every half second
function pwTick(S){const c=camera.position,L=S.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements;
  if((c.x-L[0])**2+(c.y-L[1])**2+(c.z-L[2])**2<100&&e[8]*L[3]+e[9]*L[4]+e[10]*L[5]>.9995&&now-L[6]<500)return;S.last=[c.x,c.y,c.z,e[8],e[9],e[10],now];
  PW.fr.setFromProjectionMatrix(PW.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const t of S.T)t[0].k=t[1].k=0;S.pend=[];
  for(const q of S.E){const t=PW.T[q.ti],d=Math.hypot(q.wx-c.x,q.wy-c.y,q.wz-c.z)-t.r;if(d>PW.R1)continue;PW.sp.center.set(q.wx,q.wy,q.wz);PW.sp.radius=t.r+12;if(!PW.fr.intersectsSphere(PW.sp))continue;if(pwHid(q)){S.pend.push(q);continue}/* hidden: kept back until it shows (09d6m) */pwPut(S,q,0)}
  for(const t of S.T)for(const s of t){if(s.k){s.A.updateRange.offset=0;s.A.updateRange.count=s.k*16;s.A.needsUpdate=true}for(const I of s.M){I.count=s.k;I.visible=s.k>0}}}
// colliders near (x,z), at the heights round the robot: each module's boxes in 8 m cells of its own frame
function pwLocal(t){if(t.L)return t.L;const C=new Map(),B=t.w.rc.map(([x,z,hx,hz,w,y0,h])=>({x:x*t.s,z,hx,hz,w:w*t.s,y0,h}));
  B.forEach((b,k)=>{const c=Math.abs(Math.cos(b.w)),s=Math.abs(Math.sin(b.w)),ex=b.hx*c+b.hz*s,ez=b.hx*s+b.hz*c;
    for(let i=Math.floor((b.x-ex)/8);i<=Math.floor((b.x+ex)/8);i++)for(let j=Math.floor((b.z-ez)/8);j<=Math.floor((b.z+ez)/8);j++){const q=i*4096+j;let A=C.get(q);if(!A)C.set(q,A=[]);A.push(k)}});return t.L={B,C}}
function pwCols(S,x,z,fn){if(!S)return;const Y=FIGHTERS[0].P.pos.y,st=++PW.n;
  for(const p of S.petals){const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz);if(r<290||r>775)continue;const g=Math.atan2(dx,dz)-p.a,an=Math.atan2(Math.sin(g),Math.cos(g));if(Math.abs(an)>.62)continue;
    for(const e of p.E){const t=PW.T[e.ti];if(p.y+t.y1<Y-16||p.y+t.y0>Y+30||(x-e.wx)**2+(z-e.wz)**2>(t.r+14)**2)continue;const L=pwLocal(t),ux=x-e.x,uz=z-e.z,ci=Math.floor((ux*e.c-uz*e.s)/8),cj=Math.floor((ux*e.s+uz*e.c)/8),R=e.Q||(e.Q=[]);
      for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const A=L.C.get(i*4096+j);if(A)for(const k of A){let q=R[k];
        if(!q){const b=L.B[k];q=R[k]={rb:true,cx:e.x+b.x*e.c+b.z*e.s,cz:e.z-b.x*e.s+b.z*e.c,hx:b.hx,hz:b.hz,c:Math.cos(e.a+b.w),s:Math.sin(e.a+b.w),y0:e.y+b.y0,h:e.y+b.h,st:0};
          const ex=Math.abs(q.hx*q.c)+Math.abs(q.hz*q.s),ez=Math.abs(q.hx*q.s)+Math.abs(q.hz*q.c);q.x0=q.cx-ex;q.x1=q.cx+ex;q.z0=q.cz-ez;q.z1=q.cz+ez}
        if(q.st!==st&&q.h>Y-16&&q.y0<Y+30){q.st=st;fn(q)}}}}}}
