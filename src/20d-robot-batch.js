// ---------- robots in few draw calls ----------
// A robot is 120-250 meshes (each part moves on its own), and each one cost a draw call for the picture and another for its shadow: with five robots three
// quarters of all calls. Here the parts of a robot that share a material are copied into one geometry with the number of the part at every vertex; the parts'
// matrices go into a small texture each frame and the vertex shader picks the right one (three.js' own path for skinned meshes, cut down to one bone
// per vertex). All casting parts together make one more geometry for the shadow. The meshes themselves stay as they are and the game goes on
// using them: they are only taken off the camera's layers. A part that no longer looks as it did when it was copied (dented, torn off, burnt,
// mirrored, another material) drops out by itself and is drawn on its own again. Dented panels are gathered once more: a few panels
// a frame are copied into a second store of the robot (they keep their last picture until it is their turn), so a long fight does not bring the calls back.
// Panels that bend between car and robot (08l): the group holds the car shape and the way to the robot shape (rbDP, rbDN) at each vertex, and the bent share
// goes along with the matrix, so nothing has to be sent to the graphics card while a robot transforms.
const RB={G:new THREE.Group(),F:new Map(),CM:new WeakMap(),hold:0,st:0,fr:0,at:-1,blk:new THREE.MeshBasicMaterial({color:0,fog:false,skinning:true})};
RB.G.updateMatrixWorld=()=>{};scene.add(RB.G);
// in the texture: three texels with the rows of the part's matrix, and a fourth with the bent share, read only where a vertex bends
{const S=THREE.ShaderChunk,cut=(k,a)=>S[k]='#ifdef USE_SKINNING\n'+a+'\n#endif';
  cut('skinning_pars_vertex','uniform highp sampler2D boneTexture;uniform int boneTextureSize;attribute vec3 rbDP;attribute vec3 rbDN;');
  cut('skinbase_vertex','int rbI=int(skinIndex.x+.5)*4,rbY=rbI/boneTextureSize;ivec2 rbU=ivec2(rbI-rbY*boneTextureSize,rbY);vec4 rbA=texelFetch(boneTexture,rbU,0),rbB=texelFetch(boneTexture,rbU+ivec2(1,0),0),rbC=texelFetch(boneTexture,rbU+ivec2(2,0),0);float rbW=rbDP==vec3(0.)&&rbDN==vec3(0.)?0.:texelFetch(boneTexture,rbU+ivec2(3,0),0).x;');
  // normals: the cofactors of the matrix (inverse transpose without the division), right for stretched and mirrored parts too
  cut('skinnormal_vertex','{vec3 rN=objectNormal+rbW*2.*rbDN,rK=cross(rbB.xyz,rbC.xyz);objectNormal=vec3(dot(rK,rN),dot(cross(rbC.xyz,rbA.xyz),rN),dot(cross(rbA.xyz,rbB.xyz),rN));if(dot(rbA.xyz,rK)<0.)objectNormal=-objectNormal;objectNormal=normalize(objectNormal+vec3(1e-30));}');
  cut('skinning_vertex','{vec4 rP=vec4(transformed+rbW*rbDP,1.);transformed=vec3(dot(rbA,rP),dot(rbB,rP),dot(rbC,rP));}')}
const RB_NOP=THREE.Object3D.prototype.onBeforeRender,RB_STUB=new Map();
function rbSig(o,half){const g=o.geometry,m=o.material;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!m||Array.isArray(m)||m.transparent||m.wireframe||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial)||(!half&&m.clippingPlanes&&m.clippingPlanes.length)||(o.onBeforeRender!==RB_NOP&&o.onBeforeRender!==MECH_ON)||o.customDepthMaterial)return null;
  const A=g&&g.attributes;if(!A||!A.position||!(A.position.array instanceof Float32Array)||(g.morphAttributes&&g.morphAttributes.position))return null;
  const s=[];for(const k of Object.keys(A).sort()){const a=A[k];if(!a.isBufferAttribute||!a.array)return null;s.push(k+a.itemSize+a.array.constructor.name+(a.normalized?1:0))}
  return[m.uuid,o.layers.mask,o.receiveShadow?1:0,o.renderOrder,s.join()].join('|')}
// a proxy material: everything is read through to the robot's own material, so colours, light and environment stay in step
function rbMat(m){const p=Object.create(m),t=new THREE.Material();Object.defineProperties(p,{id:{value:t.id},uuid:{value:t.uuid},skinning:{value:true,writable:true},_listeners:{value:{},writable:true}});return p}
// an empty geometry with the same attributes stands in until the real one is made, so the shaders are compiled with all others at load
function rbStub(A){const k=A.map(a=>a[0]+a[1].itemSize+a[1].array.constructor.name).join();let g=RB_STUB.get(k);if(!g){g=new THREE.BufferGeometry();for(const [n,a] of A)g.setAttribute(n,new THREE.BufferAttribute(new a.array.constructor(3*a.itemSize),a.itemSize,a.normalized));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(3),1));g.setIndex([0,1,2]);g.boundingSphere=new THREE.Sphere();RB_STUB.set(k,g)}return g}
function rbProxy(B,mat,geo,shadow){const p=new THREE.Mesh(geo,mat);p.isSkinnedMesh=true;p.skeleton=B.sk;p.matrixAutoUpdate=false;p.visible=false;p.castShadow=!!shadow;p.updateMatrixWorld=()=>{};RB.G.add(p);return p}
// (a part alone in its material is worth a group too when it can wear: its numbers come with the matrix)
const rbOne=L=>L.length>1||!!L[0].material.userData.skin;
function rbInit(){if(renderer.capabilities.isWebGL2)for(const k in ALL)rbAdd(ALL[k],ALL[k].H)}
// half: a body of its own made of copies: one half of a robot that was cut in two (15), or a limb that was cut off (14)
function rbAdd(F,H,half){if(!renderer.capabilities.isWebGL2)return;{const M=new Map(),FM=new Map(),B={F,H,half,R:[],P:[],S:[],D:new Map(),nd:0,ok:0,gone:0,gen:null,sp:new THREE.Sphere(),lo:false};
    for(const p of H.partList||Object.values(H.parts||{}))if(p&&p.form)for(const e of p.form)if(e.m)FM.set(e.m,{p,e});
    H.root.updateMatrixWorld(true);H.root.traverse(o=>{const s=rbSig(o,half);if(s){let L=M.get(s);if(!L)M.set(s,L=[]);L.push(o)}});
    const n=[...M.values()].reduce((a,L)=>a+(rbOne(L)?L.length:0),0);if(!n)return;B.sk={bones:[],boneMatrices:null,boneTexture:null,boneTextureSize:4,frame:-1,update(){}};rbTex(B,n);
    // no more than 65000 points in a group: what goes to the graphics card in one frame stays small. Bending panels first
    const Q=[];for(const L of M.values()){if(!rbOne(L))continue;L.sort((a,b)=>FM.has(b)-FM.has(a));let c=[],s=0;for(const o of L){const n=o.geometry.attributes.position.count;if(c.length&&s+n>65000){Q.push(c);c=[];s=0}c.push(o);s+=n}Q.push(c)}
    for(const L of Q){const o=L[0],m=o.material,A=Object.keys(o.geometry.attributes).map(k=>[k,o.geometry.attributes[k]]),P={L:[],m,A:A.map(a=>a[0]),stub:rbStub(A),ok:false,r:[0,0,0,0]};
      P.o=rbProxy(B,rbMat(m),P.stub,false);P.o.receiveShadow=o.receiveShadow;P.o.renderOrder=o.renderOrder;P.o.layers.mask=o.layers.mask;
      P.dm=!half&&VCM.get(m)||null;P.mt=P.o.material;
      P.o.onBeforeRender=function(){const r=P.r,l=B.lo||MECH_LO.v?2:0;this.geometry.setDrawRange(r[l],r[l+1])};
      for(const q of L){const r={o:q,m,g:q.geometry,k:q.layers.mask,i:B.R.length,mech:q.onBeforeRender===MECH_ON,fm:FM.get(q)||null,on:0,P,d:null};B.R.push(r);P.L.push(r)}B.P.push(P)}
    // stores for the dented panels: one per side and shadow, and in it one index per material
    for(const r of B.R){const P=r.P;if(!P.dm)continue;const k=[P.dm.side,P.dm.shadowSide,r.o.castShadow?1:0].join('|');let D=B.D.get(k);if(!D){D={k,M:new Map(),L:[],ix:null,n:0,at:null,sh:null,nx:null,any:false};D.B=B;B.D.set(k,D);if(r.o.castShadow){const m=new THREE.MeshBasicMaterial({side:P.dm.side,skinning:true});m.shadowSide=P.dm.shadowSide;D.stub=rbStub([['position',new THREE.BufferAttribute(new Float32Array(9),3)]]);D.sh=rbProxy(B,m,D.stub,true)}}
      const q=[P.dm.uuid,r.k,r.o.receiveShadow?1:0,r.o.renderOrder].join('|');let E=D.M.get(q);if(!E){E={D,q,ix:null,L:[],on:0,stub:rbStub([['color',3],['normal',3],['position',3],['rim',1],['uv',2]].map(([k,n])=>[k,new THREE.BufferAttribute(new Float32Array(3*n),n)]))};E.o=rbProxy(B,rbMat(P.dm),E.stub,false);E.o.receiveShadow=r.o.receiveShadow;E.o.renderOrder=r.o.renderOrder;E.o.layers.mask=r.k;D.M.set(q,E)}r.E=E}
    const S=new Map();for(const r of B.R)if(r.o.castShadow){const k=r.m.side+'|'+r.m.shadowSide;let q=S.get(k);if(!q){const m=new THREE.MeshBasicMaterial({side:r.m.side,skinning:true});m.shadowSide=r.m.shadowSide;S.set(k,q={L:[],ok:false,r:[0,0],stub:rbStub([['position',r.g.attributes.position]])});q.o=rbProxy(B,m,q.stub,true);B.S.push(q)}r.S=q;q.L.push(r)}
    RB.F.set(F,B)}}
// room for n matrices (a square texture); what is in it already is kept
function rbTex(B,n){let z=4;while(z*z<n*4)z*=2;const a=new Float32Array(z*z*4);if(B.a){a.set(B.a);B.t.dispose()}B.a=a;B.t=new THREE.DataTexture(a,z,z,THREE.RGBAFormat,THREE.FloatType);B.t.needsUpdate=true;B.sk.boneMatrices=a;B.sk.boneTexture=B.t;B.sk.boneTextureSize=z;B.max=z*z/4}
const rbUp=(at,a,n)=>{const r=at.updateRange,b=a+n;if(r.count>0){const e=Math.max(r.offset+r.count,b);r.offset=Math.min(r.offset,a);r.count=e-r.offset}else{r.offset=a;r.count=n}at.needsUpdate=true};
// copy a dented panel into its store; a panel dented again keeps its place there. A store holds RB_CAP points, then another one is opened
const RB_CAP=62000;
function rbDentE(E,n){for(;;){const D=E.D;if(!D.at||D.n+n<=RB_CAP)return E;let X=D.nx;if(!X){X=D.nx={k:D.k+'+',M:new Map(),L:[],ix:null,n:0,at:null,sh:null,nx:null,any:false,stub:D.stub};if(D.sh)X.sh=rbProxy(D.B,D.sh.material,D.stub,true);X.B=D.B;D.B.D.set(X.k,X)}
    let F=X.M.get(E.q);if(!F){const o=E.o;F={D:X,q:E.q,ix:null,L:[],on:0,stub:E.stub,o:rbProxy(D.B,o.material,E.stub,false)};F.o.receiveShadow=o.receiveShadow;F.o.renderOrder=o.renderOrder;F.o.layers.mask=o.layers.mask;X.M.set(E.q,F)}E=F}}
function rbDent(B,r){const G=r.o.geometry,A=G.attributes,n=A.position.count,m=Math.min(n,G.userData.n||n);let d=r.d;if(d&&d.n!==n){B.a.fill(0,d.s*16,d.s*16+16);d=null}
  if(!d){const s=B.R.length+B.nd++;if(s>=B.max)rbTex(B,s+40);const E=rbDentE(r.E,n),D=E.D;d=r.d={s,n,E,b:D.n,r,m:0,l:0,c:0,av:null};D.L.push(d);E.L.push(d);
    if(!D.at){const c=Math.max(RB_CAP,n),N=D.at={};for(const [k,s] of[['position',3],['normal',3],['color',3],['rim',1],['uv',2],['skinIndex',1]]){N[k]=new THREE.BufferAttribute(new(k==='skinIndex'?Uint16Array:Float32Array)(c*s),s);N[k].setUsage(THREE.DynamicDrawUsage)}}
    D.n+=n;D.at.skinIndex.array.fill(s,d.b,d.b+n);rbUp(D.at.skinIndex,d.b,n)}
  // only what is drawn is copied (a panel keeps spare room behind its last triangle), and of that only what has changed: bending leaves colours alone
  const N=d.E.D.at,w=rbDet(r.o.matrixWorld.elements)<0,av=d.g===G&&d.w===w&&m<=d.m?d.av:null,nv=d.av={};d.w=w;
  for(const k of['position','normal','color','rim','uv']){nv[k]=A[k]?A[k].version:-1;if(av&&av[k]===nv[k])continue;const s=A[k]&&A[k].array,o=N[k].array,z=N[k].itemSize,b=d.b*z,e=b+m*z;if(s)o.set(m<n?s.subarray(0,m*z):s,b);else o.fill(0,b,e);if(w)for(let i=b+z;i<e;i+=3*z)for(let j=0;j<z;j++){const v=o[i+j];o[i+j]=o[i+z+j];o[i+z+j]=v}rbUp(N[k],b,m*z)}
  d.m=m;d.g=G;d.v=A.position.version}
// the triangles of the panels that are shown, in the order they came in: no spare room and no copy that has been replaced or hidden. Q: one material of
// a store, or the store itself for its shadow. d.c is what a panel shows now (0 = nothing), d.l what the list has
function rbIx(B,Q,D,o,all){let n=0,f=-1;for(const d of Q.L){if(f<0&&d.c!==d.l)f=n;n+=d.c}if(f<0)return;let ix=Q.ix;
  if(!ix||n>ix.array.length){ix=Q.ix=new THREE.BufferAttribute(new Uint16Array(Math.min(Math.max(12000,2*n),D.at.position.count)),1);ix.setUsage(THREE.DynamicDrawUsage);f=0;const g=o.geometry;if(g!==Q.stub){for(const k in g.attributes)g.deleteAttribute(k);g.dispose()}/* only the index goes: the points are shared, and three.js would take them from the other panels too */o.geometry=rbDentGeo(B,D.at,ix,all)}
  const a=ix.array;let p=0;for(const d of Q.L){if(p>=f)for(let i=0,b=d.b;i<d.c;i++)a[p+i]=b+i;p+=d.c}if(n>f)rbUp(ix,f,n-f);o.geometry.setDrawRange(0,n)}
function rbLists(B){for(const D of B.D.values()){let y=false;for(const d of D.L){const r=d.r;d.c=r.d===d&&r.on===2?d.m:0;if(d.c!==d.l)y=true}if(!y)continue;
    for(const E of D.M.values())rbIx(B,E,D,E.o,1);if(D.sh)rbIx(B,D,D,D.sh,0);for(const d of D.L)d.l=d.c}}
function rbDentGeo(B,N,ix,all){const g=new THREE.BufferGeometry();for(const k in N)if(all||k==='position'||k==='skinIndex')g.setAttribute(k,N[k]);if(ix)g.setIndex(ix);g.boundingSphere=B.sp;return g}
function rbDentFree(B){for(const r of B.R)r.d=null;for(const D of B.D.values()){for(const E of D.M.values()){if(E.o.geometry!==E.stub)E.o.geometry.dispose();E.o.geometry=E.stub;E.ix=null;E.L=[];E.o.visible=false}if(D.sh){if(D.sh.geometry!==D.stub)D.sh.geometry.dispose();D.sh.geometry=D.stub}D.at=D.ix=null;D.L=[];D.n=0;D.any=false}B.nd=0}
const rbDet=e=>e[0]*(e[5]*e[10]-e[9]*e[6])-e[4]*(e[1]*e[10]-e[9]*e[2])+e[8]*(e[1]*e[6]-e[5]*e[2]);
// Corners that agree in everything (place, normal, colour, bend) are one point: the graphics card works each out once. J.m: point > its number without
// the repeats, J.u: the first point of each. It is worked out once per part and kept with its geometry, while the start screen is up (rbPrep, 21c) or when first needed
const rbBits=a=>new(a.BYTES_PER_ELEMENT===4?Uint32Array:a.BYTES_PER_ELEMENT===2?Uint16Array:Uint8Array)(a.buffer,a.byteOffset,a.length),RB_J=[new WeakMap(),new WeakMap()];
// what a part brings into a group: [name, numbers, numbers per point]. A bending panel: its car shape and the way to the robot shape
function rbSrc(r,names){const A=r.g.attributes,L=names.map(k=>[k,A[k].array,A[k].itemSize]),e=r.fm&&r.fm.e;if(!e)return L;const c=A.position.count*3,n=e.n,put=(k,v)=>{const q=L.find(q=>q[0]===k);q[1]=q[1].slice(0,c);q[1].set(v)};
  put('position',e.Pc);const d=new Float32Array(c);for(let i=0;i<n;i++)d[i]=e.Pr[i]-e.Pc[i];L.push(['rbDP',d,3]);if(e.Nr&&names.includes('normal')){put('normal',e.Nc);const d=new Int16Array(c);for(let i=0;i<n;i++)d[i]=Math.round((e.Nr[i]-e.Nc[i])*16383);L.push(['rbDN',d,3])}return L}
function* rbSame(r,names,sh){const g=r.g,A=g.attributes,n=A.position.count,e=r.fm&&r.fm.e||null,W=RB_J[sh?1:0],J=W.get(g);let ver=0;for(const k of names)if(!e||k!=='position'&&k!=='normal')ver+=A[k].version;if(J&&J.e===e&&J.v===ver&&J.m.length===n)return J;
  const K=rbSrc(r,names).map(q=>[rbBits(q[1]),q[2]]);let s=1024;while(s<n*2)s*=2;const H=new Uint32Array(n),T=new Int32Array(s).fill(-1),O=new Uint32Array(n),m=s-1,M=new(n<65537?Uint16Array:Uint32Array)(n);let w=0;
  for(const [A,z] of K)for(let v=0,p=0;v<n;v++){let h=H[v];for(let c=0;c<z;c++)h=Math.imul(h^A[p++],0x9E3779B1)+0x7F4A7C15|0;H[v]=h^h>>>15;if((v&16383)===16383)yield 1}
  for(let v=0;v<n;v++){const h=H[v];let i=(h^h>>>13)&m,q;for(;;){q=T[i];if(q<0)break;if(H[O[q]]===h){let same=true;for(let k=0;k<K.length&&same;k++){const A=K[k][0],z=K[k][1];for(let c=0,x=O[q]*z,y=v*z;c<z;c++)if(A[x+c]!==A[y+c]){same=false;break}}if(same)break}i=i+1&m}
    if(q<0){q=w++;T[i]=q;O[q]=v}M[v]=q;if((v&8191)===8191)yield 1}
  const N={e,v:ver,m:M,u:new M.constructor(O.subarray(0,w))};if(!J||e||!J.e)W.set(g,N);return N}
function* rbPrep(){for(const B of RB.F.values())if(!B.half){for(const S of B.S)for(const r of S.L){yield* rbSame(r,['position'],true);yield 1}for(const P of B.P)for(const r of P.L){yield* rbSame(r,P.A,false);yield 1}}yield* shedPrep()}
// one geometry out of many: index = full version of the mechanics | plain parts | light version, so either version is one stretch
function* rbMerge(B,Q,names,sh){let nv=0,ni=0;const D=Q.L.map(r=>{const g=r.g,dr=g.drawRange,n=g.index?g.index.count:g.attributes.position.count,m=r.mech&&g.userData.mech,co=m?null:[Math.min(dr.start,n),Math.min(n,dr.start+dr.count)],hi=m&&!sh?[0,m[0]]:null,lo=m?[m[0],m[0]+m[1]]:null,q={r,v:0,J:null,co,hi,lo};
      for(const x of[co,hi,lo])if(x)ni+=x[1]-x[0];if(!sh){r.ds=dr.start;r.dc=dr.count;r.pv=g.attributes.position.version;r.w=rbDet(r.o.matrixWorld.elements)<0;if(!g.boundingSphere)g.computeBoundingSphere()}return q});
  for(const q of D){q.J=yield* rbSame(q.r,names,sh);q.v=nv;nv+=q.J.u.length;yield 1}
  const G=new THREE.BufferGeometry(),X={},I=nv<65536?new Uint16Array(ni):new Uint32Array(ni),V=new Uint16Array(nv);for(const k of names){const a=Q.L[0].g.attributes[k];X[k]=new a.array.constructor(nv*a.itemSize)}
  for(const q of D){const u=q.J.u,n=u.length;for(const [k,a,z] of rbSrc(q.r,names)){const x=X[k]||(X[k]=new a.constructor(nv*z));for(let i=0,p=q.v*z;i<n;i++)for(let c=0,s=u[i]*z;c<z;c++)x[p++]=a[s++]}V.fill(q.r.i,q.v,q.v+n);yield 1}
  let o=0;for(const s of['hi','co','lo'])for(const q of D){const x=q[s];if(!x)continue;const a=q.r.g.index&&q.r.g.index.array,b=o,mp=q.J.m,v=q.v,j=q.r.w?1:0;for(let i=x[0];i+2<x[1];i+=3){const A=mp[a?a[i]:i],B=mp[a?a[i+1+j]:i+1+j],C=mp[a?a[i+2-j]:i+2-j];if(A===B||B===C||A===C)continue;/* no area in any shape */I[o]=A+v;I[o+1]=B+v;I[o+2]=C+v;o+=3}(sh?(q.r.sx||(q.r.sx={})):(q.r.x||(q.r.x={})))[s]=[b,o];yield 1}
  const drop=function(){this.array=null};// the graphics card has it: the copy in memory can go
  for(const k of names){const a=Q.L[0].g.attributes[k];G.setAttribute(k,new THREE.BufferAttribute(X[k],a.itemSize,a.normalized).onUpload(drop))}
  if(X.rbDP)G.setAttribute('rbDP',new THREE.BufferAttribute(X.rbDP,3).onUpload(drop));if(X.rbDN)G.setAttribute('rbDN',new THREE.BufferAttribute(X.rbDN,3,true).onUpload(drop));
  G.setAttribute('skinIndex',new THREE.BufferAttribute(V,1).onUpload(drop));G.setIndex(new THREE.BufferAttribute(o<ni?I.slice(0,o):I,1).onUpload(drop));G.boundingSphere=B.sp;return G}
function* rbBuild(B){B.H.root.updateMatrixWorld(true);
  for(const S of B.S){for(const r of S.L)r.sx=null;const G=yield* rbMerge(B,S,['position'],true);S.o.geometry=G;S.ok=true;S.o.frustumCulled=false;yield 2}
  B.ok=1;for(const P of B.P){for(const r of P.L)r.x=null;const G=yield* rbMerge(B,P,P.A,false);P.o.geometry=G;P.ok=true;P.o.frustumCulled=false;for(const r of P.L)r.g.dispose();/* off the graphics card; three.js puts it back should the part ever be drawn alone */yield 2}
  B.all=1}
function rbOff(B,r){const s=r.on===2?r.d.s:r.i;r.on=0;r.o.layers.mask=r.k;B.a.fill(0,s*16,s*16+16)}
function rbFree(B){for(const r of B.R)if(r.on)rbOff(B,r);rbDentFree(B);for(const P of[...B.P,...B.S]){P.o.visible=false;P.ok=false;if(P.o.geometry!==P.stub){P.o.geometry.dispose();P.o.geometry=P.stub}}B.ok=B.all=0;B.gen=null}
const rbSeen=(o,R)=>{if(o===R)return true;if(!o)return false;if(o._rs===RB.st)return o._rv;o._rs=RB.st;return o._rv=o.visible&&rbSeen(o.parent,R)};
// a new group goes to the graphics card at once, also when it is out of view or belongs to the other shape, or all would go in the one frame a squad transforms
const rbSent=P=>{const n=!!P.o.geometry.index.array;P.o.frustumCulled=!n;return n};
// a loose body that has not stirred for 90 frames (every dent has reached it by then, every group is on the graphics card) is left as it is
function rbQuiet(B,w){const m=B.mw||(B.mw=new Float32Array(16));let s=true;for(let i=0;i<16;i++)if(m[i]!==Math.fround(w[i])){s=false;m[i]=w[i]}if(!s||!B.all)B.qt=0;else B.qt++;return B.qt>90}
function rbTick(){RB.st++;RB.at=RB.fr;let bake=3;for(const B of RB.F.values()){const R=B.H.root,vis=R.visible&&!RB.hold&&B.ok;
    if(!vis){B.qt=0;if(B.live){B.live=false;for(const r of B.R)if(r.on)rbOff(B,r);for(const P of B.P)P.o.visible=false;for(const D of B.D.values()){D.any=false;for(const E of D.M.values())E.o.visible=false}}continue}
    if(B.half&&rbQuiet(B,R.matrixWorld.elements))continue;
    B.live=true;const wb=B.H.wear|0,w=R.matrixWorld.elements,bx=w[12],by=w[13],bz=w[14];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9,nd=0;B.lo=false;for(const D of B.D.values()){D.any=false;for(const E of D.M.values())E.on=0}
    for(const P of B.P){if(!P.ok)continue;let pm=null;const nw=rbSent(P),q=P.r;q[0]=q[2]=1e9;q[1]=q[3]=0;for(const r of P.L){const o=r.o,g=r.g,e=o.matrixWorld.elements;let on=0,s=g.boundingSphere;const mm=o.material,m0=o.userData.charOrig||mm;/* burnt out: the same group in its scorched material */
        if(o.geometry===g)on=m0===r.m&&(!pm||pm===mm)&&(r.mech||g.drawRange.start===r.ds&&g.drawRange.count===r.dc)&&rbSeen(o,R)&&(rbDet(e)<0)===r.w&&(r.fm||g.attributes.position.version===r.pv)?1:0;
        else if(r.E&&m0===P.dm&&rbSeen(o,R)){const G=o.geometry,A=G.attributes,w=rbDet(e)<0;nd++;
          if(A.color&&A.normal&&!G.index&&G.boundingSphere&&A.position.count<RB_CAP){let d=r.d;if(bake>0&&!(d&&d.g===G&&d.v===A.position.version)){bake--;rbDent(B,r);d=r.d}
            if(d){on=w===d.w?2:0;s=G.boundingSphere}else on=w===r.w&&(r.fm||g.attributes.position.version===r.pv)?1:0}}
        if(r.on!==on&&r.on)rbOff(B,r);if(!on)continue;const a=B.a,k=(on===2?r.d.s:r.i)*16;
        r.on=on;o.layers.mask=0;const X=e[12]-bx,Y=e[13]-by,Z=e[14]-bz;a[k]=e[0];a[k+1]=e[4];a[k+2]=e[8];a[k+3]=X;a[k+4]=e[1];a[k+5]=e[5];a[k+6]=e[9];a[k+7]=Y;a[k+8]=e[2];a[k+9]=e[6];a[k+10]=e[10];a[k+11]=Z;a[k+12]=on===1&&r.fm?r.fm.p.fw:0;{const q=wb?o.userData.wr:null;a[k+13]=q?q.y:0;a[k+14]=q?q.z:0;a[k+15]=wb+(q?q.w:0)}
        const c=s.center,u=s.radius*Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10])),cx=X+e[0]*c.x+e[4]*c.y+e[8]*c.z,cy=Y+e[1]*c.x+e[5]*c.y+e[9]*c.z,cz=Z+e[2]*c.x+e[6]*c.y+e[10]*c.z;
        if(cx-u<x0)x0=cx-u;if(cx+u>x1)x1=cx+u;if(cy-u<y0)y0=cy-u;if(cy+u>y1)y1=cy+u;if(cz-u<z0)z0=cz-u;if(cz+u>z1)z1=cz+u;
        if(on===2){const E=r.d.E;E.on=1;E.D.any=true;if(E.src!==mm){E.src=mm;E.o.material=mm===P.dm?E.mt||E.o.material:(E.mt=E.mt||E.o.material,rbChar(mm))}continue}if(o.geometry===g)pm=mm;
        const v=r.x;if(v.co){if(v.co[0]<q[0])q[0]=v.co[0];if(v.co[1]>q[1])q[1]=v.co[1];if(v.co[0]<q[2])q[2]=v.co[0];if(v.co[1]>q[3])q[3]=v.co[1]}
        else{if(o.userData.far===1)B.lo=true;if(v.hi[0]<q[0])q[0]=v.hi[0];if(v.hi[1]>q[1])q[1]=v.hi[1];if(v.lo[0]<q[2])q[2]=v.lo[0];if(v.lo[1]>q[3])q[3]=v.lo[1]}}
      if(pm&&P.src!==pm){P.src=pm;P.o.material=pm===P.m?P.mt:rbChar(pm)}P.o.visible=q[1]>0||nw;q[1]=Math.max(0,q[1]-q[0]);q[3]=Math.max(0,q[3]-q[2]);rbAt(P.o,bx,by,bz)}
    for(const D of B.D.values()){for(const E of D.M.values()){E.o.visible=E.on>0;rbAt(E.o,bx,by,bz)}if(D.sh)rbAt(D.sh,bx,by,bz)}
    if(!nd&&B.nd)rbDentFree(B);// repaired: the store is emptied
    rbLists(B);
    B.t.needsUpdate=true;B.sp.center.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);B.sp.radius=Math.max(0,Math.hypot(x1-x0,y1-y0,z1-z0)/2);
    for(const S of B.S){if(!S.ok)continue;const nw=rbSent(S);let p=1e9,q=0;for(const r of S.L)if(r.on===1)for(const s of['co','lo']){const x=r.sx[s];if(x){if(x[0]<p)p=x[0];if(x[1]>q)q=x[1]}}if(nw&&q<=p)p=q=0;S.any=q>p||nw;if(S.any)S.o.geometry.setDrawRange(p,q-p);rbAt(S.o,bx,by,bz)}}}
const rbAt=(o,x,y,z)=>{const m=o.matrixWorld.elements;m[12]=x;m[13]=y;m[14]=z};
// once a frame, before anything is drawn: the geometries are put together a few milliseconds at a time after a robot has appeared, and given back
// when it has been away for a while
const rbChar=m=>{let p=RB.CM.get(m);if(!p)RB.CM.set(m,p=rbMat(m));return p};
function rbDrop(k,B){rbFree(B);for(const o of[...B.P.map(P=>P.o),...B.S.map(S=>S.o),...[...B.D.values()].flatMap(D=>[D.sh,...[...D.M.values()].map(E=>E.o)])])if(o)RB.G.remove(o);if(B.t)B.t.dispose();RB.F.delete(k)}
function rbStep(){RB.fr++;for(const [k,B] of RB.F)if(B.half&&!B.H.root.parent)rbDrop(k,B);if(!started||RB.hold)return;const t=performance.now();for(const B of RB.F.values()){if(!B.H.root.visible){if(B.ok||B.gen){if(++B.gone>900){rbFree(B);B.gone=0}}continue}B.gone=0;if(B.all)continue;
    if(!B.gen)B.gen=rbBuild(B);while(performance.now()-t<4){const x=B.gen.next();if(x.done){B.gen=null;break}if(x.value===2)return/* its upload is enough for one frame */}if(performance.now()-t>=4)return}}
{const f=scene.onBeforeRender;scene.onBeforeRender=function(r,s,c){f.call(this,r,s,c);if(RB.at!==RB.fr)rbTick()};
  // the shadow shapes take part in the shadow pass only
  const M=renderer.shadowMap,sr=M.render;M.render=function(l,s,c){const V=[];if(s===scene)for(const B of RB.F.values()){for(const S of B.S)if(RB.hold?!S.ok:B.live&&S.any){S.o.visible=true;V.push(S.o)}for(const D of B.D.values())if(D.sh&&(RB.hold?!D.at:B.live&&D.any)){D.sh.visible=true;V.push(D.sh)}}try{return sr.call(this,l,s,c)}finally{for(const o of V)o.visible=false}};
  renderer.domElement.addEventListener('webglcontextrestored',()=>{for(const B of RB.F.values())rbFree(B)})}
// the black pass of the glow draws everything with one material, which cannot serve both kinds: the robots follow on their own
function rbBlack(){const L=[];RB.G.traverse(o=>{if(o.isMesh&&o.visible){L.push([o,o.material]);o.material=RB.blk}});if(L.length){const ac=renderer.autoClear;renderer.autoClear=false;try{renderer.render(RB.G,camera)}finally{renderer.autoClear=ac;for(const [o,m] of L)o.material=m}}}
