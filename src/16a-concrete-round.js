// ---------- Slabshot's concrete round: a pointed cannon shell with steel driving bands and a burning tracer in its base (tools/mech-blender/build_shell.py, data in 08b3c) ----------
// It leaves the bore small and swells to its full size, flies point first and spins, a tail of white and pink light behind it. On the hit a blue-white blast covers the side that was hit
// and smoke rises; splashes fly off, and what hit the target spreads over the skin round that spot, runs down and sets. Geometry is shared.
const RND={s:1.15,open:[0,.09]};let RND_M=null,RND_S=null;
function rndInit(){if(RND_M)return RND_M;const z=txU8(SHELL_D.d),keep=MECH_U;SHELL_D.d='';
  MECH_U=SH_INFL(z,new Uint8Array(SHELL_D.n));for(const k in SHELL_T){MECH_T[k]=SHELL_T[k];mechGeo(k,false)}MECH_U=keep;
  return RND_M={m:mechMat(0xffffff,0,0xff2f66)}}
// set concrete: matt and grey, with the sand in it, damp streaks along the fall line; `wet` 1 = just hit (dark, shining), 0 = set
let CRT_M=null;function crustMat(o){rndInit();const m=new THREE.MeshStandardMaterial({color:0xffffff,map:RND_M.m.map,roughness:.9,metalness:0,envMapIntensity:.55,...o}),u=m.userData.wet={value:0};
  m.onBeforeCompile=s=>{s.uniforms.uWet=u;s.vertexShader='varying vec3 vCp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCp=position;');
    s.fragmentShader=('varying vec3 vCp;uniform float uWet;\nfloat ch(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader)
     .replace('#include <map_fragment>','#include <map_fragment>\nfloat cW=cn(vec3(vCp.x*7.,vCp.y*.8,vCp.z*7.)+7.),cG=cn(vCp*44.),cH=smoothstep(.86,.93,cn(vCp*15.+3.));diffuseColor.rgb*=mix((1.0+.30*cW)*(.88+.24*cG)*(1.-.45*cH),.62+.2*cW,uWet)*vec3(.69,.75,.78);')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.93,.22,uWet);')};m.customProgramCacheKey=()=>'crust1';return m}
const crustPart=(k,m)=>{const g=new THREE.Group();mechMesh(k,false,m,g);const o=g.children[0];g.remove(o);return o};
let SLB_M=null;const slabMesh=()=>{if(!SLB_M)SLB_M=crustMat({map:null,color:0x4e4d49,vertexColors:true});const m=new THREE.Mesh(STN.im.geometry,SLB_M);m.castShadow=true;return m};
// ---- the splash on the target. It lies on the skin of the side that was hit, spreads there and runs down; nothing goes round to the back or through him ----
// the skin: how far every point round the body is from its surface (cells of c, chest space for a robot in the pose he is cast in (clip concA), without head, hands
// and feet; root space for a car), built once for each robot and form, a little in every frame of a fight with Slabshot
const CSK={},_ckM=new THREE.Matrix4(),_ckI=new THREE.Matrix4(),_ckA=new V3(),_ckB=new V3(),_ckC=new V3(),_ckN=new V3(),_ckU=new V3(),_ckR=new V3(),_ckO=new V3(),_ckP=[0,0,0];
// where every joint is in the cast pose, against the root (m: bone -> matrix) and against the chest
function castPose(F){const H=F.H,bn=H.bn,T={},a=new Float32Array(50),m=new Map(),J=new Map(),q=new Q4(),e=new THREE.Euler(),v=new V3();msample(mclip(F,'concA'),9,false,a);mset(T,a);
  const c=T.chest,w=T.waist,h=T.hips,wy=H.MIX?0:.2;T.waist=[w[0]+c[0]*.14,w[1]+c[1]*wy,w[2]+c[2]*.15];T.hips=[h[0],h[1]+c[1]*.07,h[2]];T.chest=[c[0]*.86,c[1]*(1-wy-.07),c[2]*.85];jointLim(H,T);
  mbones(H).forEach((o,k)=>J.set(o,T[MBN[k]]));const W=o=>{let M=m.get(o);if(M)return M;M=new THREE.Matrix4();const g=J.get(o);if(g)M.compose(o===bn.hips?v.set(a[45],H.HIP+a[46],a[47]):o.position,q.setFromEuler(e.set(g[0],g[1],g[2])),o.scale);else if(o!==H.root)M.copy(o.matrix);if(o!==H.root&&o.parent&&o.parent!==H.root)M.premultiply(W(o.parent));m.set(o,M);return M};
  for(const o of J.keys())W(o);const I=new THREE.Matrix4().copy(m.get(bn.chest)).invert(),R=new Map();for(const [o,M] of m)R.set(o,new THREE.Matrix4().multiplyMatrices(I,M));return{C:m.get(bn.chest),R}}
function*skinBuild(F,car,S){const H=F.H,bn=H.bn,X1=H.MIX?1.2:1,x=(car?1.5:2.25)*X1,c=S.c=car?.075:.066,lo=S.lo=car?[-x,-.05,H.MIX?-4:-3]:[-x,-3.5*X1,H.MIX?-2.6:-1.6],hi=car?[x,H.MIX?3:2.2,H.MIX?4:3]:[x,1.4*X1,1.7*X1],n=S.n=lo.map((v,k)=>Math.ceil((hi[k]-v)/c)+1),D=S.D=new Uint8Array(n[0]*n[1]*n[2]).fill(255),nx=n[0],nz=nx*n[1];
  const pt=new Map(H.parts.map(p=>[p.g,p.bone])),no=new Set([bn.head,bn.neck]),cp=car?null:castPose(F),yes=cp?cp.R:new Map();S.B=cp&&cp.C;for(const s of[1,-1]){no.add(bn.hand[s]);no.add(bn.ft[s])}
  const L=[];H.root.traverse(o=>{if(!o.isMesh||o.userData.crust||o.userData.det)return;let b=null;for(let p=o;p;p=p.parent){if(!p.visible&&p!==H.root)return;if(p===H.root)break;if(pt.has(p)&&!car)p=pt.get(p);if(!car){if(no.has(p))return;if(!b&&yes.has(p))b=p}}if(car||b)L.push([o,b])});
  yield;
  const mark=(a,b,d)=>{const i=Math.round((a-lo[0])/c),j=Math.round((b-lo[1])/c),k=Math.round((d-lo[2])/c);if(i>=0&&j>=0&&k>=0&&i<nx&&j<n[1]&&k<n[2])D[i+j*nx+k*nz]=0};
  const M=new THREE.Matrix4(),I=new THREE.Matrix4();let work=0;
  for(const [o,bo] of L){const g=o.geometry,A=g.attributes.position;if(!A)continue;I.copy((bo||H.root).matrixWorld).invert();M.multiplyMatrices(I,o.matrixWorld);if(bo)M.premultiply(yes.get(bo));const e=M.elements,X=g.index&&g.index.array,a=g.drawRange.start,b=Math.min(X?X.length:A.count,a+g.drawRange.count),q=[0,0,0,0,0,0,0,0,0];
    for(let f=a;f+2<b;f+=3){for(let v=0;v<3;v++){const w=X?X[f+v]:f+v,x=A.getX(w),y=A.getY(w),z=A.getZ(w);q[v*3]=e[0]*x+e[4]*y+e[8]*z+e[12];q[v*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];q[v*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
      const l=Math.sqrt(Math.max((q[0]-q[3])**2+(q[1]-q[4])**2+(q[2]-q[5])**2,(q[0]-q[6])**2+(q[1]-q[7])**2+(q[2]-q[8])**2,(q[3]-q[6])**2+(q[4]-q[7])**2+(q[5]-q[8])**2)),m=Math.min(80,Math.ceil(l/c/.8));
      if(m<2)mark((q[0]+q[3]+q[6])/3,(q[1]+q[4]+q[7])/3,(q[2]+q[5]+q[8])/3);else for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v;mark(q[0]*w+q[3]*u+q[6]*v,q[1]*w+q[4]*u+q[7]*v,q[2]*w+q[5]*u+q[8]*v)}
      work+=1+m*m/6;if(work>2500){work=0;yield}}}
  // distances, 16 to a cell: once forwards, once backwards through the grid
  const N=[];for(let z=-1;z<2;z++)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const o=x+y*nx+z*nz;if(o<0)N.push([o,[0,16,23,28][Math.abs(x)+Math.abs(y)+Math.abs(z)]])}
  for(const s of[1,-1])for(let kk=1;kk<n[2]-1;kk++){const k=s>0?kk:n[2]-1-kk;for(let jj=1;jj<n[1]-1;jj++){const j=s>0?jj:n[1]-1-jj;for(let ii=1;ii<nx-1;ii++){const o=(s>0?ii:nx-1-ii)+j*nx+k*nz;let d=D[o];if(d)for(const w of N){const v=D[o+s*w[0]]+w[1];if(v<d)d=v}D[o]=d}}if(kk%4===0)yield}
  S.ok=true}
function skinOf(F,all){const car=F.P.K<.5,k=F.type+(car?'c':'r'),mid=F.P.K>.02&&F.P.K<.98;let S=CSK[k];if(S&&S.ok)return S;if(!S||mid){S={};if(!mid)CSK[k]=S}/* caught in the middle of a change: only for this one hit */if(all)F.H.root.updateMatrixWorld(true);if(!S.it)S.it=skinBuild(F,car,S);const t=performance.now();while(!S.it.next().done)if(!all&&performance.now()-t>1)break;return S}
function skinD(S,x,y,z){const n=S.n,c=S.c;x=(x-S.lo[0])/c;y=(y-S.lo[1])/c;z=(z-S.lo[2])/c;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);if(i<1||j<1||k<1||i>n[0]-3||j>n[1]-3||k>n[2]-3)return .38;const D=S.D,o=i+j*n[0]+k*n[0]*n[1],a=n[0],b=a*n[1];x-=i;y-=j;z-=k;
  return(((D[o]*(1-x)+D[o+1]*x)*(1-y)+(D[o+a]*(1-x)+D[o+a+1]*x)*y)*(1-z)+((D[o+b]*(1-x)+D[o+b+1]*x)*(1-y)+(D[o+b+a]*(1-x)+D[o+b+a+1]*x)*y)*z)*c/16}
// from outside along a ray towards o until the skin is r away; the distance from o, or -1
function skinRay(S,o,d,far,r){let s=far;for(let n=0;n<160&&s>0;n++){const e=skinD(S,o.x+d.x*s,o.y+d.y*s,o.z+d.z*s)-r;if(e<.004)return s;s-=Math.max(e*.9,.012)}return -1}
const CKU=41,CKV=57,CK0=[-1.12,-1.62],CK1=[1.12,1.06],CKZ={r:1.75,c:1.5};// CKZ: how wide it spreads on a robot and on a car
function makeCrust(){return{m:null,L:[],n:0,t:9}}
// the skin round the point o as seen from N, on a grid of nu x nv: for every point the skin itself, the skin with its gaps bridged and the way out (9 numbers), and how many
// points hang together. It only runs over skin that hangs together from the middle on: no jump onto a wheel that stands out or a panel far behind
function skinPatch(S,o,N,R,U,K,far,nu,nv,full){const s0=skinRay(S,o,N,far,.05),br=far>3?.2:.18,G=new Float32Array(nu*nv*9),ok=new Uint8Array(nu*nv);if(s0<0)return{n:0};
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u=(CK0[0]+(CK1[0]-CK0[0])*i/(nu-1))*K,v=(CK0[1]+(CK1[1]-CK0[1])*j/(nv-1))*K,q=i+j*nu,a=_ckB.copy(o).addScaledVector(R,u*.8).addScaledVector(U,v*.88),d=_ckC.copy(o).addScaledVector(N,s0).addScaledVector(R,u).addScaledVector(U,v).sub(a).normalize();
    const f=skinRay(S,a,d,far,.03);if(f<0)continue;const w=Math.max(f,skinRay(S,a,d,far,br)-br),e=.06;if((a.x-o.x+d.x*w)*N.x+(a.y-o.y+d.y*w)*N.y+(a.z-o.z+d.z*w)*N.z>s0+.35*K)continue;ok[q]=1;const px=a.x+d.x*f,py=a.y+d.y*f,pz=a.z+d.z*f,wx=a.x+d.x*(w+.1),wy=a.y+d.y*(w+.1),wz=a.z+d.z*(w+.1);let m=1,gx=0,gy=0,gz=0;
    if(full){gx=skinD(S,wx+e,wy,wz)-skinD(S,wx-e,wy,wz);gy=skinD(S,wx,wy+e,wz)-skinD(S,wx,wy-e,wz);gz=skinD(S,wx,wy,wz+e)-skinD(S,wx,wy,wz-e);const l=Math.hypot(gx,gy,gz)||1;gx=gx/l+d.x;gy=gy/l+d.y;gz=gz/l+d.z;m=Math.hypot(gx,gy,gz)||1}G.set([px,py,pz,a.x+d.x*w,a.y+d.y*w,a.z+d.z*w,gx/m,gy/m,gz/m],q*9)}
  const seen=new Uint8Array(nu*nv),mid=-CK0[0]/(CK1[0]-CK0[0])*(nu-1),mj=-CK0[1]/(CK1[1]-CK0[1])*(nv-1),lim=(2.6*(CK1[0]-CK0[0])/(nu-1)*K)**2,od=[];for(let q=0;q<ok.length;q++)if(ok[q])od.push([(q%nu-mid)**2+((q/nu|0)-mj)**2,q]);od.sort((a,b)=>a[0]-b[0]);let best=[];
  for(const [,b] of od){if(seen[b])continue;seen[b]=1;const Q=[b];for(let h=0;h<Q.length;h++){const q=Q[h],i=q%nu,j=q/nu|0;for(const [a,c] of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(a<0||c<0||a>=nu||c>=nv)continue;const r=a+c*nu;if(seen[r]||!ok[r])continue;const m=q*9+3,n=r*9+3;if((G[m]-G[n])**2+(G[m+1]-G[n+1])**2+(G[m+2]-G[n+2])**2<lim){seen[r]=1;Q.push(r)}}}
    if(Q.length>best.length)best=Q;if(best.length>nu*nv*.1)break}
  ok.fill(0);for(const q of best)ok[q]=1;return{n:best.length/(nu*nv),G,ok}}
// a hit: (dx,dz) points from the target to where the round came from, y is the height of the hit. The splash takes the broadest piece of skin close to the spot
function crustHit(F,dx,dz,x,y,z){const C=F.crust,car=F.P.K<.5,B=car?F.H.root:F.H.bn.chest,S=skinOf(F,true),K0=F.H.MIX?1.15:1,K=K0*(car?CKZ.c:CKZ.r);if(!C.m)C.m=crustMat();
  _ckI.copy(F.H.root.matrixWorld);if(!car)_ckI.multiply(S.B);_ckI.invert();const N=_ckN.set(dx,0,dz).transformDirection(_ckI),U=_ckU.set(0,1,0).transformDirection(_ckI),R=_ckR.crossVectors(U,N).normalize();U.crossVectors(N,R).normalize();
  const h=_ckA.set(x,y,z).applyMatrix4(_ckI),o=_ckO.set(0,car?clamp(h.y,.55,.8)*K0:clamp(h.y,.1,.32)*K0,car?clamp(h.z,-1.5,1.5):.02),far=car?4:2.4,y0=o.y,z0=o.z,side=Math.abs(N.x);let bs=-9,by=y0,bz=z0;
  for(const e of car?[0,.35,.75,1.2]:[0,.25,-.25])for(const f of car&&side>.5?[0,.7,-.7,1.4,-1.4]:[0]){o.y=y0+e*K0;o.z=z0+f*K0;const s=skinPatch(S,o,N,R,U,K,far,11,15).n-.12*(Math.abs(e)+Math.abs(f)*.5);if(s>bs){bs=s;by=o.y;bz=o.z}}
  o.y=by;o.z=bz;const {G,ok,n:cnt}=skinPatch(S,o,N,R,U,K,far,CKU,CKV,true);if(!cnt)return;
  // where there is no body the splash thins out and ends at its edge
  const air=new Uint8Array(CKU*CKV),body=ok.slice();for(let n=0;n<CKV;n++){let miss=0;const was=ok.slice();for(let j=0;j<CKV;j++)for(let i=0;i<CKU;i++){const q=i+j*CKU;if(was[q])continue;let b=-1,b2=-1;for(const [a,c] of[[i,j+1],[i-Math.sign(i-(CKU>>1)),j],[i,j-1],[i+1,j],[i-1,j]])if(a>=0&&c>=0&&a<CKU&&c<CKV&&was[a+c*CKU]){b=a+c*CKU;const x=2*a-i,y=2*c-j;if(x>=0&&y>=0&&x<CKU&&y<CKV&&was[x+y*CKU])b2=x+y*CKU;break}if(b<0){miss=1;continue}G.copyWithin(q*9,b*9,b*9+6);for(let k=6;k<9;k++)G[q*9+k]=n?0:G[b*9+k]*.45;
      if(b2>=0&&n<3)for(const m of[0,3]){let l=0;for(let k=0;k<3;k++)l+=(G[b*9+m+k]-G[b2*9+m+k])**2;l=Math.min(1,.056*K/(Math.sqrt(l)||1));for(let k=0;k<3;k++)G[q*9+m+k]+=(G[b*9+m+k]-G[b2*9+m+k])*l-(k?k>1?N.z:N.y:N.x)*.03*K}/* the rim goes on for a little and turns in towards him */
      ok[q]=1;if(n>1)air[q]=1}if(!miss)break}
  for(let n=0;n<2;n++){const W=G.slice();for(let j=1;j<CKV-1;j++)for(let i=1;i<CKU-1;i++)for(let k=3;k<9;k++){const q=(i+j*CKU)*9+k;G[q]=(W[q]*2+W[q-9]+W[q+9]+W[q-9*CKU]+W[q+9*CKU])/6}}
  let L=C.L[C.n%3];if(!L){const g=new THREE.BufferGeometry(),m=new THREE.Mesh(g,C.m);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.crust=m.userData.keep=1;L={m,g};C.L.push(L)}
  const T=mechGeo('m_sp'+C.n%2,false),A=T.attributes;C.n++;if(L.T!==T){L.T=T;L.g.dispose();L.g=L.m.geometry=new THREE.BufferGeometry();L.g.setIndex(new THREE.BufferAttribute(T.index.array.slice(0,T.userData.mech[0]),1));let n=0;for(const v of L.g.index.array)n=Math.max(n,v+1);L.n=n;L.g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));L.g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));L.g.setAttribute('uv',new THREE.BufferAttribute(A.uv.array.slice(0,n*2),2))}
  if(L.m.parent!==B)B.add(L.m);L.car=car;L.G=G;L.K=K0*1.45;L.sx=C.n%4<2?1:-1;L.t=0;L.on=true;C.t=0;
  // what would hang in the open air (between arm and trunk, between the legs) is left out; and the winding of a mirrored splash is turned round
  {const Q=L.T.attributes.position.array,X=L.T.index.array,I=L.g.index.array,nt=L.T.userData.mech[0],V=new Uint8Array(L.n),off=new Uint8Array(L.n),W3=new Float32Array(L.n*3);let m=0;for(let i=0;i<L.n;i++){const x=Math.round(clamp((Q[i*3]*L.sx-CK0[0])/(CK1[0]-CK0[0]),0,1)*(CKU-1)),y=Math.round(clamp((Q[i*3+1]-CK0[1])/(CK1[1]-CK0[1]),0,1)*(CKV-1));V[i]=air[x+y*CKU];if(!body[x+y*CKU])off[i]=1;crustAt(L,Q[i*3]*L.sx,Q[i*3+1],Q[i*3+2],_ckP);W3[i*3]=_ckP[0];W3[i*3+1]=_ckP[1];W3[i*3+2]=_ckP[2]}
    const far3=(a,b)=>{a*=3;b*=3;return Math.hypot(W3[a]-W3[b],W3[a+1]-W3[b+1],W3[a+2]-W3[b+2])>.09+2.2*K*Math.hypot(Q[a]-Q[b],Q[a+1]-Q[b+1])};
    for(let f=0;f<nt;f+=3){const a=X[f],b=X[f+1],c=X[f+2];if(V[a]+V[b]+V[c]>1||far3(a,b)||far3(b,c)||far3(c,a))continue;I[m++]=a;I[m++]=L.sx<0?c:b;I[m++]=L.sx<0?b:c}
    // its rim: the points along the cut and their neighbours there, for a smooth edge (points at the same place count as one: same[])
    let same=L.T.userData.same;if(!same){same=L.T.userData.same=new Uint16Array(L.n);const k=new Map();for(let i=0;i<L.n;i++){const s=Q[i*3]+','+Q[i*3+1]+','+Q[i*3+2];same[i]=k.has(s)?k.get(s):(k.set(s,i),i)}}
    // drops and scraps that lost their hold on him are left out too
    {const up=new Uint16Array(L.n),cnt=new Uint16Array(L.n),bad=new Uint8Array(L.n),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let i=0;i<L.n;i++)up[i]=same[i];for(let i=0;i<L.n;i++)up[i]=root(i);for(let f=0;f<m;f+=3){const a=root(I[f]);up[root(I[f+1])]=a;up[root(I[f+2])]=a}
      for(let f=0;f<m;f+=3){const a=root(I[f]);cnt[a]++;if(off[I[f]]||off[I[f+1]]||off[I[f+2]])bad[a]=1}let k=0;for(let f=0;f<m;f+=3){const a=root(I[f]);if(cnt[a]<500&&bad[a])continue;I[k++]=I[f];I[k++]=I[f+1];I[k++]=I[f+2]}m=k}
    L.ni=m;I.fill(0,m);L.g.setDrawRange(0,m);L.g.index.needsUpdate=true;
    const ed=new Set();for(let f=0;f<m;f+=3)for(let k=0;k<3;k++){const a=same[I[f+k]],b=same[I[f+(k+1)%3]],u=b*65536+a;if(ed.has(u))ed.delete(u);else ed.add(a*65536+b)}
    const nb=new Map();for(const u of ed){const a=Math.floor(u/65536),b=u%65536;(nb.get(a)||nb.set(a,[]).get(a)).push(b);(nb.get(b)||nb.set(b,[]).get(b)).push(a)}L.rim=[...nb];L.dup=[];for(let i=0;i<L.n;i++)if(same[i]!==i&&nb.has(same[i]))L.dup.push(i,same[i])}
  crustSpread(L,0)}
function crustAt(L,u,v,z,out){const x=clamp((u-CK0[0])/(CK1[0]-CK0[0]),0,1)*(CKU-1),y=clamp((v-CK0[1])/(CK1[1]-CK0[1]),0,1)*(CKV-1),i=Math.min(x|0,CKU-2),j=Math.min(y|0,CKV-2),f=x-i,g=y-j,G=L.G,a=(i+j*CKU)*9,b=a+9,c=a+CKU*9,d=c+9,A=(1-f)*(1-g),B=f*(1-g),C=(1-f)*g,D=f*g,w=ss(.015,.10,z),h=z*.95*L.K-.045*(1-w);
  for(let k=0;k<3;k++){const p=G[a+k]*A+G[b+k]*B+G[c+k]*C+G[d+k]*D,q=G[a+3+k]*A+G[b+3+k]*B+G[c+3+k]*C+G[d+3+k]*D;out[k]=p+(q-p)*w+(G[a+6+k]*A+G[b+6+k]*B+G[c+6+k]*C+G[d+6+k]*D)*h}}
// it shoots outwards from the spot, then the runs creep down; set after .8 s
function crustSpread(L,t){const P=L.T.attributes.position.array,O=L.g.attributes.position.array,o=1-(1-Math.min(1,t/.17))**3,r=.22+.78*o,l=.12*o+.88*ss(.08,.8,t),h=.55+.45*o+.35*Math.sin(PI*Math.min(1,t/.22));
  for(let i=0;i<L.n;i++){const y=P[i*3+1];crustAt(L,P[i*3]*L.sx*r,y>-.32?y*r:-.32*r+(y+.32)*l,P[i*3+2]*h,_ckP);O[i*3]=_ckP[0];O[i*3+1]=_ckP[1];O[i*3+2]=_ckP[2]}
  for(let n=0;n<5;n++)for(const [v,l] of L.rim)for(let k=0;k<3;k++){let o=0;for(const u of l)o+=O[u*3+k];O[v*3+k]=(O[v*3+k]+o/l.length)/2}for(let i=0;i<L.dup.length;i+=2)for(let k=0;k<3;k++)O[L.dup[i]*3+k]=O[L.dup[i+1]*3+k];
  L.g.attributes.position.needsUpdate=true;L.g.computeVertexNormals()}
function crustPose(F,dt){const P=F.P,C=F.crust;if(!(P.conc>0)){C.k===P.K||(C.k=P.K,C.still=0);if(C.on){C.on=false;for(const L of C.L){L.on=false;if(L.m.parent)L.m.parent.remove(L.m)}}if(!G.free&&G.state==='fight'&&(P.K>.98||P.K<.02)&&(C.still=C.k===P.K?(C.still||0)+1:0)>20&&!(CSK[F.type+(P.K<.5?'c':'r')]||0).ok&&opponentsOf(F).some(O=>O.H.MIX))skinOf(F,false);return}
  C.on=true;C.t+=dt;if(C.m)C.m.userData.wet.value=1-ss(.15,.85,C.t);for(const L of C.L)if(L.on&&L.t<.9){L.t+=dt;crustSpread(L,L.t)}
  // he strains against it: body and concrete shake together, harder and harder, dust and crumbs come off
  const k=crustStrain(P);if(k>0){const R=F.H.root,s=F.H.HSC,a=.034*k*s;R.position.x+=Math.sin(time*83)*a;R.position.z+=Math.sin(time*71+1)*a;R.rotation.z+=Math.sin(time*77+2)*.012*k;
    if(Math.random()<dt*(6+26*k))for(const L of C.L)if(L.on&&L.m.parent){const q=Math.random()*6.28,d=.2+.7*Math.random();crustAt(L,Math.cos(q)*d,Math.sin(q)*d-.2,.16,_ckP);const w=_ckA.fromArray(_ckP).applyMatrix4(L.m.matrixWorld);puff(w.x,w.y,w.z,1,2,.5);if(Math.random()<.6)throwSlab(w.x,w.y,w.z,(.07+.1*Math.random())*s,new V3((w.x-P.pos.x)*2,1+Math.random()*2,(w.z-P.pos.z)*2),.7);break}}}
// ---- breaking out. P.conc: the time left until it breaks; CBR.t: how long before that he starts to strain, CBR.out: how long the bursting out goes on afterwards ----
const CBR={t:1.2,out:.4};
const crustStrain=P=>P.conc>0?ss(CBR.t,.05,P.conc)*.85+.15*(P.conc<CBR.t?1:0):0;
// the concrete bursts off him: the splash itself comes apart into big curved pieces, they fly out from the body, with lumps, dust and a ring over the ground
function crustBurst(F){const P=F.P,s=F.H.HSC,car=P.K<.5;shatterCrust(F);const x=P.pos.x,y=P.pos.y,z=P.pos.z;burst(x,y+(car?1:3)*s,z,18,13,1.3);puff(x,y+(car?.8:2.6)*s,z,14,9,1.5);puff(x,y+.3,z,8,8,1.1);
  fxWave(x,y+.05,z,5);fxAdd("boom",x,y+(car?1:2.8)*s,z,3.4*s,1.5,{e:0,c:FXC,f:[3,35],v:[0,.6,0]});shake=Math.max(shake,F.isPlayer?.45:.3);sfx.crack();sfx.slam()}
// cut the splash (as it lies on him now) into n pieces round scattered points; every piece gets a back and an edge, so it is a slab and not a skin
function crustPieces(L,n){const I=L.g.index.array,O=L.g.attributes.position.array,Nn=L.g.attributes.normal.array,UV=L.g.attributes.uv.array,P=L.T.attributes.position.array,S=[],B=[];for(let k=0;k<n;k++){const a=k*2.4+Math.random()*.7,d=.95*Math.sqrt((k+.4)/n);S.push([Math.cos(a)*d,Math.sin(a)*d*1.05-.12]);B.push([])}
  for(let f=0;f<L.ni;f+=3){const a=I[f]*3,b=I[f+1]*3,c=I[f+2]*3,x=(P[a]+P[b]+P[c])/3,y=(P[a+1]+P[b+1]+P[c+1])/3,wx=x+.05*Math.sin(y*17+x*5),wy=y+.05*Math.sin(x*19-y*4);let m=9,g=0;for(let k=0;k<n;k++){const e=(S[k][0]-wx)**2+(S[k][1]-wy)**2;if(e<m){m=e;g=k}}B[g].push(I[f],I[f+1],I[f+2])}
  const out=[];for(const T of B){if(T.length<60)continue;const id=new Map(),V=[];for(const v of T)if(!id.has(v)){id.set(v,V.length);V.push(v)}const m=V.length,c=[0,0,0],cn=[0,0,0];for(const v of V)for(let k=0;k<3;k++){c[k]+=O[v*3+k]/m;cn[k]+=Nn[v*3+k]/m}
    const ed=new Map();for(let f=0;f<T.length;f+=3)for(let k=0;k<3;k++){const a=T[f+k],b=T[f+(k+1)%3],r=b*65536+a;if(ed.has(r))ed.delete(r);else ed.set(a*65536+b,[a,b])}
    const E=[...ed.values()],nb=new Map(),W=new Map();for(const [a,b] of E){(nb.get(a)||nb.set(a,[]).get(a)).push(b);(nb.get(b)||nb.set(b,[]).get(b)).push(a)}/* a clean broken edge instead of the steps of the triangles */
    for(let n=0;n<4;n++){const N=[];for(const [v,l] of nb){const o=[0,0,0];for(const u of l){const p=W.get(u);for(let k=0;k<3;k++)o[k]+=(p?p[k]:O[u*3+k])/l.length}const p=W.get(v);for(let k=0;k<3;k++)o[k]=(o[k]+(p?p[k]:O[v*3+k]))/2;N.push([v,o])}for(const [v,o] of N)W.set(v,o)}
    const Q=new Float32Array((m*2+E.length*4)*3),U=new Float32Array((m*2+E.length*4)*2),X=[],th=(.13+.09*Math.random())*L.K;let R=0;const put=(i,v,back)=>{const p=W.get(v);for(let k=0;k<3;k++)Q[i*3+k]=(p?p[k]:O[v*3+k])-c[k]-(back?(Nn[v*3+k]*.5+cn[k]*.5)*th:0);U[i*2]=UV[v*2];U[i*2+1]=UV[v*2+1];R=Math.max(R,Math.hypot(Q[i*3],Q[i*3+1],Q[i*3+2]))};
    V.forEach((v,i)=>{put(i,v,0);put(m+i,v,1)});for(let f=0;f<T.length;f+=3){const a=id.get(T[f]),b=id.get(T[f+1]),d=id.get(T[f+2]);X.push(a,b,d,m+a,m+d,m+b)}
    E.forEach(([a,b],i)=>{const o=m*2+i*4;put(o,a,0);put(o+1,b,0);put(o+2,b,1);put(o+3,a,1);X.push(o,o+3,o+2,o,o+2,o+1)});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Q,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(X);g.computeVertexNormals();g.computeBoundingSphere();out.push({g,c,n:cn,R})}return out}
function roundMesh(){const M=rndInit(),g=new THREE.Group(),r=new THREE.Group();g.add(r);mechMesh('m_rb',false,M.m,r);g.userData.r=r;
  if(!glowTex)return g;if(!RND_S){// hot light: white in the middle, pink, nothing at the rim
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);for(const [a,s] of[[0,'255,255,255,.96'],[.26,'255,236,242,.9'],[.44,'255,120,165,.72'],[.62,'255,50,110,.42'],[.8,'255,40,100,.14'],[1,'255,40,100,0']])q.addColorStop(a,'rgba('+s+')');
    x.fillStyle=q;x.fillRect(0,0,128,128);const T=new THREE.CanvasTexture(c);T.encoding=THREE.sRGBEncoding;RND_S=[1,.75,.55,.38,.24,.12].map(o=>new THREE.SpriteMaterial({map:T,transparent:true,opacity:o,depthWrite:false,toneMapped:false}))}
  // the tracer: all of them behind the base of the shell, so its own shape stays clear
  g.userData.glow=RND_S.map((m,k)=>{const s=new THREE.Sprite(m);s.scale.setScalar(1.35-k*.17);s.position.z=-1.15-k*.6;g.add(s);return s});return g}
const _rnZ=new V3(0,0,1),_rnD=new V3();
function roundPose(b,dt){const o=ss(RND.open[0],RND.open[1],b.age),U=b.m.userData;b.m.quaternion.setFromUnitVectors(_rnZ,_rnD.copy(b.v).normalize());b.m.scale.setScalar(b.sc*(.28+.72*o));
  if(U.glow){const k=Math.min(1,b.age*9);U.glow.forEach((s,i)=>{s.position.z=-1.15-i*.6*k})}U.r.rotation.z+=dt*14}// point first, spinning about its own axis
function roundTrail(b){const q=b.m.position;if(Math.random()<.7)exSprite(q.x-_rnD.x,q.y-_rnD.y,q.z-_rnD.z,(Math.random()-.5),.4,(Math.random()-.5),.9,.45,true)}
// the hit: the shell bursts into a dense pale cloud of concrete powder that covers the body (r: its radius), a flash in the middle, slabs flying
const FXC=[.60,.61,.62];
// (ux,uz): the side of the target that was hit; everything stays on that side, nothing comes out of the back
function concBlast(x,y,z,r,ux,uz){const on=ux!==undefined,a0=on?Math.atan2(uz,ux):0,gy=groundAt(x,z,y+1);if(!on){ux=uz=0}
  fxFlash(x+ux*r*.4,y,z+uz*r*.4,r*1.5,1.1,.13);fxLight(x+ux*r*1.4,y+1.5,z+uz*r*1.4,55,.22,50);fxAdd('boom',x+ux*r*.5,y,z+uz*r*.5,r*.8,.26,{f:[1,14],e:1.1});
  fxAdd('boom',x+ux*r*.75,y,z+uz*r*.75,r*1.35,1.05,{e:0,a:.8,c:FXC,f:[4,35],gy,v:[ux*4,.3,uz*4]});
  for(let k=0;k<fxQ(7);k++){const a=on?a0+(k-3)*.42+fxR(-.15,.15):k*.9,c=Math.cos(a),s=Math.sin(a),d=r*fxR(.5,.95);fxAdd('boom',x+c*d,y+r*fxR(-.6,.75),z+s*d,r*fxR(.45,.8),fxR(.8,1.2),{e:0,a:.8,c:FXC,f:[5,35],gy,wait:.015*k,v:[c*r*fxR(3,5.5),fxR(-1,3),s*r*fxR(3,5.5)],drag:2.8})}
  for(let k=0;k<fxQ(9);k++){const a=on?a0+(k-4)*.33:k*.7,c=Math.cos(a),s=Math.sin(a);fxAdd('puff',x+c*r*.7,y+r*fxR(-.3,.7),z+s*r*.7,r*fxR(.7,1.2),fxR(1.4,2.2),{v:[c*6.5,fxR(.3,2),s*6.5],a:.42,c:FXC,gy,wait:.04})}
  fxSparks(x+ux*r*.4,y,z+uz*r*.4,ux,.6,uz,34,14,.9);
  fxStones(x+ux*r,y,z+uz*r,14,9,.2);for(let k=0;k<9;k++){const a=on?a0+(k-4)*.3+Math.random()*.2:k*.7+Math.random()*.5,q=5+Math.random()*7;throwSlab(x+Math.cos(a)*r*.5,y+(Math.random()-.4)*r,z+Math.sin(a)*r*.5,.5+Math.random()*.6,new V3(Math.cos(a)*q,3+Math.random()*7,Math.sin(a)*q),.9+Math.random()*.5)}}
// the shot: flame out of the muzzle and to both sides of its brake, smoke, sparks along the bore
function roundMuzzle(F,m,v){const d=_rnD.copy(v).normalize(),s=F.H.HSC,l=Math.hypot(d.x,d.z)||1,sx=d.z/l,sz=-d.x/l,gy=groundAt(m.x,m.z,m.y);fxMuzzle(m.x,m.y,m.z,d,4.6*s,4);
  for(const q of[1,-1]){fxMuzzle(m.x+sx*q*.3*s,m.y,m.z+sz*q*.3*s,{x:sx*q*.93-d.x*.25,y:.15,z:sz*q*.93-d.z*.25},2.3*s,1)}
  fxSparks(m.x,m.y,m.z,d.x,d.y,d.z,46,30,.28,.036);fxDust(m.x+d.x*2,gy+.05,m.z+d.z*2,3.6,.6);fxLight(m.x+d.x*3.5,m.y+.5,m.z+d.z*3.5,26,.16,60)}
function throwSlab(x,y,z,sc,v,t){const c=slabMesh();sc*=fxR(.25,1);c.scale.set(sc*fxR(.4,.55),sc*fxR(.25,.5),sc*fxR(.4,.55));c.position.set(x,y,z);c.rotation.set(Math.random()*6,Math.random()*6,0);scene.add(c);shards.push({m:c,v,w:new V3(Math.random()*10,Math.random()*10,0),t})}
// the cannon runs forward on its bed into the hand, back with every shot and returns: all three pieces of the barrel by the same amount
// and it tilts on its bed (pivot pv, chest space) so that the barrel stands level or a little up however far his chest leans forward
const CNR={run:.31,back:.05,out:.05,hold:.1,home:.55,pv:[1.6,-.6],up:.05,max:.3},_cnX1=new V3(1,0,0),_cnP=new Q4();
function canRecoil(F){const C=F.H.CHUTE,P=F.P,t=P.state==='ult'&&P.shots?P.st-.7:-1,d=t<0?0:ss(0,CNR.out,t)*(1-ss(CNR.hold,CNR.home,t))*CNR.back,w=F.cgw||0,m=F.H.bn.chest.matrixWorld.elements,a=clamp(CNR.up-Math.asin(clamp(m[9]/Math.hypot(m[8],m[9],m[10]),-1,1)),0,CNR.max)*w*w*w;
  F.cga=(F.cga||0)+(a-(F.cga||0))*(w>0?.35:1);_cnP.setFromAxisAngle(_cnX1,-F.cga);const c=Math.cos(F.cga),s=Math.sin(F.cga);
  for(const p of[C.p,...(C.x||[])]){if(!p.c0)p.c0={y:p.pR.y,z:p.pR.z,q:p.qR.clone()};const y=p.c0.y-CNR.pv[0],z=p.c0.z+CNR.run*w-d-CNR.pv[1];p.pR.y=CNR.pv[0]+y*c+z*s;p.pR.z=CNR.pv[1]+z*c-y*s;p.qR.copy(p.c0.q).premultiply(_cnP)}}
// his hand on the cannon: the arm on that side is solved so that the hand sits on the front barrel piece and stays there through recoil and return
const CGR={at:[.27,.285],up:.92,fo:1.1,on:[.3,.52],off:[1.74,1.88]},_cnm=new THREE.Matrix4(),_cnT=new V3(),_cnE=new V3(),_cnD=new V3(),_cnX=new V3(),_cnY=new V3(),_cnZ=new V3(),_cnQ=new Q4(),_cnQ2=new Q4(),_cnQh=new Q4(1,0,0,0);
function canGrip(F,dt){const H=F.H,P=F.P,B=(H.CHUTE.x||[])[1],hd=H.bn.hand[1],h=H.bn.hands[1];if(!B||!hd||!h)return;
  if(!h.G){h.G=new THREE.Group();hd.add(h.G);mechMesh('m_hg',false,h.Fi.children[0]?h.Fi.children[0].material:rndInit().m,h.G);h.G.visible=false}
  const t=P.st,on=P.state==='ult'&&P.K>.95&&!P.armLost,w1=on?ss(CGR.on[0],CGR.on[1],t)*(1-ss(CGR.off[0],CGR.off[1],t)):0;F.cgw=on?(P.shots&&t<1?1:w1):Math.max(0,(F.cgw||0)-dt/.12);const w=F.cgw;
  hd.quaternion.identity();h.G.visible=false;if(!(w>0))return;const sh=H.bn.sh[1],el=H.bn.el[1],S=sh.position,U=CGR.up,L=CGR.fo;
  /* open, the hand waits beside the barrel; it closes in one snap */_cnT.set(CGR.at[0]+(w>.999?0:.09),-CGR.at[1],0).applyQuaternion(_cnP).add(B.pR).sub(S);const D=Math.min(_cnT.length(),(U+L)*.995);_cnD.copy(_cnT).normalize();
  // elbow: in the plane that hangs down and a little outwards from the line shoulder - hand
  _cnE.set(.28,-1,.1);_cnE.addScaledVector(_cnD,-_cnE.dot(_cnD)).normalize();const a=(U*U+D*D-L*L)/(2*D),q=Math.sqrt(Math.max(0,U*U-a*a));_cnE.multiplyScalar(q).addScaledVector(_cnD,a);
  _cnY.copy(_cnE).multiplyScalar(-1/U);_cnZ.copy(_cnT).sub(_cnE).normalize();const be=Math.acos(clamp(-_cnY.dot(_cnZ),-1,1));_cnZ.addScaledVector(_cnY,-_cnZ.dot(_cnY)).normalize();_cnX.crossVectors(_cnY,_cnZ);
  _cnQ.setFromRotationMatrix(_cnm.makeBasis(_cnX,_cnY,_cnZ));_cnQ2.setFromAxisAngle(_cnX.set(1,0,0),-be);sh.quaternion.slerp(_cnQ,w);el.quaternion.slerp(_cnQ2,w);
  // hand: fingers up, palm to the barrel (half a turn about x in chest space)
  _cnQ.copy(sh.quaternion).multiply(el.quaternion).invert().multiply(_cnP).multiply(_cnQh);hd.quaternion.slerp(_cnQ,w);if(w>.999){h.G.visible=true;h.O.visible=h.Fi.visible=false}}
