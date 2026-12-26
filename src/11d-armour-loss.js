// ---------- armour plates that come off (V388) ----------
// The painted armour over the frame (ac_, ag_, am_: 08b3) is made of separate plates, and under every one lies the dark frame. As a robot loses health its plates are
// knocked off one after the other: so many by three quarters, half and a quarter of its health (SHED.n); each blow takes the one nearest to it. Rules:
// - only plates that leave a whole frame behind and carry nothing else (SHED.U, SHED.P); never a wheel, the head, a hand, the floor of the car or what holds the drum;
// - a plate that laps over its neighbour goes after it (SHED.A), because the neighbour's edge ends raw under it;
// - now and then a strip stays at the upper edge, torn off along a few long straight lines, with a bare steel edge. It is the old metal itself, so it cannot float or cross;
// - the plate that falls is made of the very triangles that were there, dents and scrapes too. It tumbles (14a) and stays lying on the ground.
const SHED={n:{speed:[1,4,8],mixer:[2,5,8]},g:[2,5,10],
  U:{ac_sh:[[0,1],[2],[3]],ac_el:[[2],[0],[1]],ac_th:[[1],[0],[2],[3],[4]],ac_kn:[[3,5],[0],[1],[2],[4],[6]],ag_sh:[[0,1],[2]],ag_el:[[0],[1],[2]],ag_th:[[1],[0],[2],[3],[4]],ag_kn:[[0],[1],[2]],
    am_sh:[[0,3],[1],[2],[4]],am_el:[[0,1]],am_th:[[0],[1]],am_kn:[[0,1],[2],[3]]},
  A:{ac_el:1,ac_th:1,ag_th:1},/* here the second one laps over the first */whole:/_sh|c_th[23]|c_kn1|g_th2|g_kn|m_kn1/,/* no strip stays: crowns, and plates with nothing close behind their top edge that would hold it */
  P:{speed:/^(door|quarter)/,g2:/^(fender|trunk)/,mixer:/^(door|fender|cov|lbar)/},p:/^(fender|quarter|trunk)/,dead:/^(nose|hood|rearWin|cab$|tank)/,lie:14,rim:.062,F:{ac_th:[281,1,137,64]}};/* F: the sheet of 281 triangles under Chugo's lower thigh plate goes whole; 64 = the one under the side plate gets an inner side */
const SHED_ID=new Map(),_sdV=new V3(),_sdW=new V3(),_sdN=new V3(),_sdT=new THREE.Triangle();
// which plate each triangle belongs to (1.. = place in SHED.U, 0 = stays): triangles that share corners are one piece, small pieces go with the plate they lie on.
// (the mirrored version has its triangles in the same order)
function* shedIsl(P,I,n){const id=new Map(),up=[],f=x=>{while(up[x]!==x)x=up[x]=up[up[x]];return x},W=new Int32Array(n),K=v=>(Math.round(P[v]*2000)+8192)*268435456+(Math.round(P[v+1]*2000)+8192)*16384+Math.round(P[v+2]*2000)+8192;
  for(let q=0;q<n;q++){const h=K(I[q]*3);let i=id.get(h);if(i===undefined){id.set(h,i=up.length);up.push(i)}W[q]=i;if((q&4095)===4095)yield 1}
  for(let q=0;q<n;q+=3){up[f(W[q])]=f(W[q+1]);up[f(W[q+1])]=f(W[q+2])}yield 1;
  const S=new Map();for(let q=0;q<n;q+=3){const r=f(W[q]);let s=S.get(r);if(!s)S.set(r,s=[]);s.push(q)}return[...S.values()].sort((a,b)=>b.length-a.length)}
const shedRun=G=>{for(;;){const x=G.next();if(x.done)return x.value}};
// the same for the frame under it: the rim a plate sits in, and whatever else of the frame lies on the plate and nowhere else, goes with it (or it would hang in the air)
function* shedRim(k){const fk={ac:'c',ag:'s',am:'m'}[k.slice(0,2)]+k.slice(2);let R=SHED_ID.get(fk);if(R)return R;const D=shedId(k),gp=mechGeo(k,false),A=gp.attributes.position.array,J=gp.index.array,g=mechGeo(fk,false),P=g.attributes.position.array,I=g.index.array,n=g.userData.mech[0],B=[],r=SHED.rim*2.2,tr=_sdT;
  for(let t=0;t<D.length;t++){const u=D[t];if(!u)continue;const b=B[u]||(B[u]={q:[],lo:[9,9,9],hi:[-9,-9,-9]});b.q.push(t*3);for(let j=0;j<3;j++)for(let c=0;c<3;c++){const x=A[J[t*3+j]*3+c];b.lo[c]=Math.min(b.lo[c],x-r);b.hi[c]=Math.max(b.hi[c],x+r)}}
  const L=yield* shedIsl(P,I,n);R=new Uint8Array(n/3);let c=0;const to=(v,b)=>{let m=9;for(const q of b.q){const i=J[q]*3,j=J[q+1]*3,l=J[q+2]*3;if(Math.hypot(A[i]-P[v],A[i+1]-P[v+1],A[i+2]-P[v+2])>.6)continue;tr.a.set(A[i],A[i+1],A[i+2]);tr.b.set(A[j],A[j+1],A[j+2]);tr.c.set(A[l],A[l+1],A[l+2]);tr.closestPointToPoint(_sdV.set(P[v],P[v+1],P[v+2]),_sdW);m=Math.min(m,_sdW.distanceTo(_sdV));c++;if(m<.02)break}return m};
  // (threads of sheet that were hidden under two plates may lie deeper; an island may lie under two plates: every point of it must be near one of them, and each triangle goes with the plate it is nearest to)
  const inB=v=>{for(let u=1;u<B.length;u++){const b=B[u];if(b&&P[v]>=b.lo[0]&&P[v]<=b.hi[0]&&P[v+1]>=b.lo[1]&&P[v+1]<=b.hi[1]&&P[v+2]>=b.lo[2]&&P[v+2]<=b.hi[2])return true}return false},near=new Map();
  const thin=s=>{if(s.length>40)return false;let a=0,m=0;const o=I[s[0]]*3;for(const q of s){const i=I[q]*3,j=I[q+1]*3,l=I[q+2]*3;a+=_sdV.set(P[j]-P[i],P[j+1]-P[i+1],P[j+2]-P[i+2]).cross(_sdW.set(P[l]-P[i],P[l+1]-P[i+1],P[l+2]-P[i+2])).length()/2;m=Math.max(m,Math.hypot(P[i]-P[o],P[i+1]-P[o+1],P[i+2]-P[o+2]),Math.hypot(P[j]-P[o],P[j+1]-P[o+1],P[j+2]-P[o+2]))}return a<.03*m*m};
  for(const s of L){let ok=true;const r=thin(s)?SHED.rim*2.2:SHED.rim;for(const q of s){for(let j=0;j<3&&ok;j++)ok=inB(I[q+j]*3);if(!ok)break}if(!ok)continue;const own=[];
    for(const q of s){const S=[];for(let j=0;j<3&&ok;j++){const v=I[q+j];let d=near.get(v);if(!d){d=B.map((b,u)=>b?to(v*3,b):9);near.set(v,d)}ok=d.some(x=>x<r);S.push(d)}if(c>2000){c=0;yield 1}if(!ok)break;let bu=0,bd=9;for(let u=1;u<B.length;u++)if(B[u]){const m=S[0][u]+S[1][u]+S[2][u];if(m<bd){bd=m;bu=u}}own.push(bu)}
    if(ok)s.forEach((q,i)=>R[q/3]=own[i])}
  {const w=SHED.F[k]||[];for(let e=0;e<w.length;e+=2){const s=L.find(s=>s.length===w[e]);if(s)for(const q of s)R[q/3]=w[e+1]}}
  SHED_ID.set(fk,R);return R}
function* shedPrep(){for(const k in SHED.U){shedId(k);yield 1;yield* shedRim(k)}}
function shedId(k){let R=SHED_ID.get(k);if(R)return R;const g=mechGeo(k,false),P=g.attributes.position.array,I=g.index.array,n=g.userData.mech[0],L=shedRun(shedIsl(P,I,n)),U=SHED.U[k],own=L.map((s,i)=>U.findIndex(u=>u.includes(i))),big=Math.max(...U.flat())+1,D=new Uint8Array(n/3);
  for(let i=0;i<L.length;i++){let u=own[i];if(u<0&&i>=big){let b=.2**2;const s=L[i];for(let e=0;e<s.length;e+=Math.max(1,s.length>>2)){const v=I[s[e]]*3;for(let j=0;j<big;j++)for(const q of L[j]){const w=I[q]*3,d=(P[v]-P[w])**2+(P[v+1]-P[w+1])**2+(P[v+2]-P[w+2])**2;if(d<b){b=d;u=own[j]}}}}
    if(u>=0)for(const q of L[i])D[q/3]=u+1}
  SHED_ID.set(k,D);return D}
// the plates of a robot: DM.U (made with its damage map)
function shedInit(H,DM){const L=[],ty=H.MIX?'mixer':H.type,pn=e=>H.MIX?MIX_PN[e.i]:GCAR_PN[e.i]||'nose',re=SHED.P[ty]||SHED.p;
  for(const m of DM.A){const g=m.userData.orig||m.geometry,k=g.userData.mk;if(!k||!SHED.U[k])continue;const D=g.userData.pid=shedId(k),fr=shedFr(m),P=g.attributes.position.array,I=g.index.array,F=[];if(fr)(fr.userData.orig||fr.geometry).userData.pid=shedRun(shedRim(k));
    SHED.U[k].forEach((_,u)=>{const c=new V3(),n=new V3();let a=0;for(let t=0;t<D.length;t++){if(D[t]!==u+1)continue;const i=I[t*3]*3,j=I[t*3+1]*3,l=I[t*3+2]*3;_sdV.set(P[j]-P[i],P[j+1]-P[i+1],P[j+2]-P[i+2]);_sdW.set(P[l]-P[i],P[l+1]-P[i+1],P[l+2]-P[i+2]);_sdN.crossVectors(_sdV,_sdW);const w=_sdN.length()/2;a+=w;n.addScaledVector(_sdN,.5);
        c.x+=(P[i]+P[j]+P[l])/3*w;c.y+=(P[i+1]+P[j+1]+P[l+1])/3*w;c.z+=(P[i+2]+P[j+2]+P[l+2])/3*w}
      if(a<.02)return;const q={m,k,u:u+1,c:c.multiplyScalar(1/a),n:n.normalize(),a,b:DM.bone.get(m),lost:false,after:null};F[u]=q;L.push(q)});
    if(SHED.A[k]&&F[1])F[1].after=F[0]}
  for(const e of DM.P){const n=pn(e);e.det=re.test(n)?1:SHED.dead.test(n)?2:0;if(e.det!==1)continue;const c=new V3();let a=0,bm=null,ba=0;for(const m of e.ms){const w=meshArea(m);if(w>ba){ba=w;bm=m}a+=w}
    if(!bm.geometry.boundingSphere)bm.geometry.computeBoundingSphere();c.copy(bm.geometry.boundingSphere.center);L.push({m:bm,e,c,n:null,a:Math.min(.4,a/3),b:DM.bone.get(bm)||bm.parent,lost:false,after:null})}
  DM.U=L;DM.shed=0;DM.cnt=new Map();chestInit(H,DM)}
const shedGone=u=>u.lost||!!(u.e&&u.e.p.lost);
// how many should be off with this much health left
function shedWant(T){const q=T.H.MIX?SHED.n.mixer:SHED.n[T.H.type]||SHED.g,x=4*(1-clamp(T.P.hp/(T.S.hp||1),0,1));return x<1?0:x<2?q[0]+Math.floor((q[1]-q[0])*(x-1)):x<3?q[1]+Math.floor((q[2]-q[1])*(x-2)):q[2]+Math.floor(2*(x-3))}
function shedHit(T,hit,dir,dmg){chestHit(T,hit);const DM=T.H.DM,n=Math.min(shedWant(T)-DM.shed,dmg>.1*T.S.hp?2:1);for(let i=0;i<n;i++){const u=shedPick(T,hit,dir);if(!u)return;shedOff(T,u,dir)}}
function shedPick(T,hit,dir){const DM=T.H.DM,s=T.H.HSC,lim=DM.shed<7?2:3;let best=null,bs=1e9;
  for(const u of DM.U){if(shedGone(u)||(DM.cnt.get(u.b)||0)>=lim||!crumpleShown(u.m,T.H.root))continue;_sdV.copy(u.c).applyMatrix4(u.m.matrixWorld);let q=_sdV.distanceTo(hit)/s-1.4*Math.min(1,u.a/.35)+1.5*Math.random();
    if(u.n&&_sdN.copy(u.n).transformDirection(u.m.matrixWorld).dot(dir)>.25)q+=.9;if(q<bs){bs=q;best=u}}
  return best&&best.after&&!shedGone(best.after)?best.after:best}
function shedOff(T,u,dir){const DM=T.H.DM;u.lost=true;DM.shed++;DM.cnt.set(u.b,(DM.cnt.get(u.b)||0)+1);if(u.e){tearOff(T,u.e,dir);return}
  const J={T,up:0,tw:null,has:m=>m.parent===u.m.parent};/* (the plate and its frame) */J.it=shedJob(J,u,dir.clone());DENTQ.push(J)}
// what a corner carries: place 3, normal 3, colour 1, uv 2, rim 1
const SHN=10,shMix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function* shedJob(J,u,dir){const T=J.T,m=u.m,g=m.geometry,fresh=!m.userData.orig,D=g.userData.pid,at=g.attributes,I=g.index?g.index.array:null,[a,b]=crumpleTris(g);if(!D||!at.normal||!at.color)return;yield 1;
  const rd=k=>{const t=at[k];if(!t)return()=>1;const s=t.array,z=t.itemSize,f=t.normalized?1/255:1;return(v,c)=>s[v*z+c]*f},rp=rd('position'),rn=rd('normal'),rc=rd('color'),ru=rd('uv'),rr=rd('rim'),
    C=v=>[rp(v,0),rp(v,1),rp(v,2),rn(v,0),rn(v,1),rn(v,2),rc(v,0),ru(v,0),ru(v,1),rr(v,0)],stay=[],off=[];let bk=false;/* 128+unit: the inner side of a plate, made below */
  for(let q=a;q+2<b;q+=3){const d=D[(q-a)/3];if(d>127)bk=true;if((d&127)!==u.u)stay.push(q);else if(d<128)off.push(q)}if(!off.length)return;yield 1;
  // the strip that stays: above a line of three long pieces across the plate
  let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;const n=u.n,wx=Math.abs(n.x)<Math.abs(n.z)?0:2;for(const q of off)for(let k=0;k<3;k++){const v=I?I[q+k]:q+k,y=rp(v,1),x=rp(v,wx);y0=Math.min(y0,y);y1=Math.max(y1,y);x0=Math.min(x0,x);x1=Math.max(x1,x)}
  const h=y1-y0,w=x1-x0,R=[],K=[],O=[],lap=T.H.DM.U.some(q=>q.after===u);let cut=null;
  if(!lap&&!SHED.whole.test(u.k+u.u)&&u.a>.1&&h>.3&&Math.random()<.65){const e=Math.random()<.5,A=[.09,.13,.24,.2].map(v=>y1-h*v*(.85+.3*Math.random())),X=[0,.3+.1*Math.random(),.62+.1*Math.random(),1];if(e)A.reverse();
    cut=c=>{const t=clamp((c[wx]-x0)/w,0,1);let i=0;while(i<2&&t>X[i+1])i++;return c[1]-(A[i]+(A[i+1]-A[i])*(t-X[i])/(X[i+1]-X[i]))}}
  for(const q of off){const p=[C(I?I[q]:q),C(I?I[q+1]:q+1),C(I?I[q+2]:q+2)];if(!cut){O.push(p);continue}const s=p.map(cut);if(s.every(v=>v<=0)){O.push(p);continue}if(s.every(v=>v>=0)){K.push(p);continue}
    const A=[],B=[],E=[];for(let i=0;i<3;i++){const j=(i+1)%3;(s[i]>=0?A:B).push(p[i]);if(s[i]>=0!==s[j]>=0){const c=shMix(p[i],p[j],s[i]/(s[i]-s[j]));c[9]=1;A.push(c);B.push(c);E.push(c)}}
    for(const[Q,L]of[[A,K],[B,O]])for(let i=1;i+1<Q.length;i++)L.push([Q[0],Q[i],Q[i+1]]);if(E.length===2)R.push(E)}
  if(cut&&!O.length)return;yield 1;
  // the torn edge shows how thick the metal is
  const wall=(L,dn)=>{for(const[p,q]of R){const lo=c=>[c[0]-c[3]*.02,c[1]-c[4]*.02,c[2]-c[5]*.02,0,dn,0,.7,c[7],c[8],1],P=[...p],Q=[...q];P[3]=Q[3]=P[5]=Q[5]=0;P[4]=Q[4]=dn;P[6]=Q[6]=.7;const a=lo(p),b=lo(q);
      const ny=(Q[2]-P[2])*(a[0]-P[0])-(Q[0]-P[0])*(a[2]-P[2]);if(ny*dn>0)L.push([P,Q,b],[P,b,a]);else L.push([Q,P,a],[Q,a,b])}};wall(K,-1);wall(O,1);
  const make=(N,room,f)=>{const cap=Math.max(3,N+room),G=new THREE.BufferGeometry(),S={position:new Float32Array(cap*3),normal:new Float32Array(cap*3),color:new Float32Array(cap*3)};if(at.uv)S.uv=new Float32Array(cap*2);if(at.rim)S.rim=new Float32Array(cap);
      const put=(i,c)=>{for(let k=0;k<3;k++){S.position[i*3+k]=c[k];S.normal[i*3+k]=c[3+k];S.color[i*3+k]=c[6]}if(S.uv){S.uv[i*2]=c[7];S.uv[i*2+1]=c[8]}if(S.rim)S.rim[i]=c[9]};f(put);
      for(const[k,z]of CR_AT)if(S[k])G.setAttribute(k,new THREE.BufferAttribute(S[k],z));return G};
  // the robot keeps the rest
  // (the plates have no inner side where the next one hid it: they get a dark one as soon as one is gone, else only their rims show from behind)
  const inn=(put,i,t)=>{for(const k of[0,2,1]){const q=[...t[k]];for(let j=0;j<3;j++){q[j]-=q[3+j]*.006;q[3+j]=-q[3+j]}q[6]*=.3;put(i++,q)}return i};
  const N=(stay.length*(bk?1:2)+K.length*2)*3,pd=new Uint8Array(N/3+400),G=make(N,1200,put=>{let i=0;for(const q of stay){const d=D[(q-a)/3],t=[0,1,2].map(k=>C(I?I[q+k]:q+k));pd[i/3]=d;for(const c of t)put(i++,c);if(!bk){pd[i/3]=d|128;i=inn(put,i,t)}}for(const t of K){for(const c of t)put(i++,c);i=inn(put,i,t)}});
  G.boundingSphere=g.boundingSphere.clone();G.userData.n=Math.max(3,N);G.userData.pid=pd;crBalls(G);if(fresh){m.userData.orig=g;m.userData.origMat=m.material;m.material=dentMat(m.material)}else g.dispose();m.geometry=G;J.up+=N*48;
  if(J.tw&&J.tw.has(m))for(const c of J.tw.get(m)){c.geometry=G;c.material=m.material}
  yield 1;yield* shedFrame(J,u);
  // and this flies off: the plate with a dark inside
  const c0=new V3();for(const t of O)for(const c of t){c0.x+=c[0];c0.y+=c[1];c0.z+=c[2]}c0.multiplyScalar(1/(O.length*3));
  const F=make(O.length*6,0,put=>{let i=0;for(const t of O){for(const c of t){const q=[...c];q[0]-=c0.x;q[1]-=c0.y;q[2]-=c0.z;put(i++,q)}for(const k of[0,2,1]){const q=[...t[k]];for(let j=0;j<3;j++){q[j]-=[c0.x,c0.y,c0.z][j]+q[3+j]*.006;q[3+j]=-q[3+j]}q[6]*=.3;put(i++,q)}}});
  F.computeBoundingSphere();const o=new THREE.Mesh(F,m.material),H0=new THREE.Group();o.castShadow=true;o.userData.own=1;{const q=m.userData.wr;if(q)o.userData.wr=wearPack({h:q.h.map(e=>({x:e.x-c0.x,y:e.y-c0.y,z:e.z-c0.z,s:e.s})),d:q.d})}
  m.updateMatrixWorld(true);m.matrixWorld.decompose(H0.position,H0.quaternion,H0.scale);H0.position.copy(c0).applyMatrix4(m.matrixWorld);H0.add(o);scene.add(H0);
  const nw=_sdN.copy(n).transformDirection(m.matrixWorld),r=Math.random,v=new V3(nw.x*(3+2*r())+dir.x*(2+3*r()),4+3.5*r(),nw.z*(3+2*r())+dir.z*(2+3*r())),p=H0.position;
  dropPart(H0,v,new V3((r()-.5)*11,(r()-.5)*7,(r()-.5)*11));rbAdd(DROPS[DROPS.length-1],{root:H0,wear:T.H.wear},true);
  // the frame that is laid bare is scuffed; sparks along the edge
  {const L=[];for(const q of m.parent.children)if(q!==m&&q.isMesh)L.push({m:q,w:q.matrixWorld});wearHit(T,L,p,80)}
  if(T.H.root.visible){fxSparks(p.x,p.y,p.z,nw.x*.12,.12,nw.z*.12,16,9,1,.03);puff(p.x,p.y,p.z,3,2.5,.5);try{clank(210+90*r(),0,.16);clank(120,.04,.12)}catch(_){}}}
// the rim of the plate leaves the frame
const shedMk=o=>(o.userData.orig||o.geometry).userData.mk||'',shedFr=m=>{const k=shedMk(m),f={ac:'c',ag:'s',am:'m'}[k.slice(0,2)]+k.slice(2);return m.parent.children.find(o=>o.isMesh&&shedMk(o)===f)};
function* shedFrame(J,u){const m=shedFr(u.m);if(!m||!m.geometry.userData.pid)return;const g=m.geometry,fresh=!m.userData.orig;const D=g.userData.pid,at=g.attributes,I=g.index?g.index.array:null,[a,b]=crumpleTris(g),st=[];
  for(let q=a;q+2<b;q+=3)if(D[(q-a)/3]!==u.u)st.push(q);const bk=st.filter(q=>D[(q-a)/3]===64),n1=st.length;if(n1*3===b-a&&!bk.length)return;st.push(...bk);const N=st.length*3,cap=N+1200,G=new THREE.BufferGeometry(),pd=new Uint8Array(cap/3);st.forEach((q,i)=>pd[i]=D[(q-a)/3]&63);yield 1;
  for(const[k,z]of CR_AT){const t=at[k];if(!t&&k!=='color')continue;const d=new Float32Array(cap*z);if(!t)d.fill(1,0,N*z);else{const s=t.array,f=t.normalized?1/(s instanceof Uint8Array?255:s instanceof Int8Array?127:s instanceof Uint16Array?65535:32767):1;let w=0;st.forEach((q,i)=>{const h=i>=n1,x=h?k==='normal'?-f:k==='color'?f*.5:f:f;for(let j=0;j<3;j++){const v=(I?I[q+(h?2-j:j)]:q+(h?2-j:j))*z;for(let e=0;e<z;e++)d[w++]=s[v+e]*x}})}G.setAttribute(k,new THREE.BufferAttribute(d,z));yield 1}
  G.boundingSphere=g.boundingSphere.clone();G.userData.n=N;G.userData.pid=pd;crBalls(G);J.up+=N*44;if(fresh){m.userData.orig=g;m.userData.origMat=m.material;m.material=dentMat(m.material)}else g.dispose();m.geometry=G;if(J.tw&&J.tw.has(m))for(const c of J.tw.get(m)){c.geometry=G;c.material=m.material}yield 1}
// at its death a robot sheds a few more
function shedDead(T,n,dir){const DM=dmgInit(T),P=T.P.pos;for(let i=0;i<n;i++){const d=dir(),u=shedPick(T,_sdW.set(P.x-d.x,P.y+(1+3*Math.random())*T.H.HSC,P.z-d.z).clone(),d);if(u)shedOff(T,u,d)}}
function shedReset(DM){if(!DM.U)return;for(const u of DM.U)u.lost=false;DM.shed=0;DM.cnt.clear();chestReset(DM)}
// ---- what lies on the ground: SHED.lie pieces at most, the oldest goes first, rather when nobody looks ----
function dropLie(d,dt){if(d.land<0){if(d.t<6)limbStep(d,dt);else d.land=0;return false}
  d.land+=dt;if(!d.end){d.chk=(d.chk||0)-dt;if(d.chk<=0){d.chk=.4+.2*Math.random();const B=d.B;if(groundAt(B.x.x,B.x.z,B.x.y+1)<d.gy-.3){/* what it lay on has gone (a train) */d.land=-1;d.t=0;B.q=0;B.gt=0;return false}}}
  if(d.end){d.end+=dt;const k=Math.max(0,1-d.end/.6);d.g.scale.copy(d.sc).multiplyScalar(k);if(d.end>=.6)return true}return false}
function dropCrowd(){const L=DROPS.filter(d=>!d.S&&!d.end),mx=GOV.lv>3?6:SHED.lie;let n=L.length-mx;if(n<=0)return;const seen=d=>{_sdV.copy(d.g.position).project(camera);return Math.abs(_sdV.x)<1.15&&_sdV.z<1};
  for(const d of L){if(n<=0)break;if(!seen(d)){d.end=1e-3;n--}}for(const d of L){if(n<=0)break;if(!d.end){d.end=1e-3;n--}}}
