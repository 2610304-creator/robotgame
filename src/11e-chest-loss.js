// ---------- a corner of the chest breaks off ----------
// The chest is the nose of the car: one shell with lamps, grille and trims. Below CHB.at of the health a corner of it goes, later one on the other side. Rules:
// - cut along three long straight pieces (chest frame: x to the side, v = height from 0 to 1), never the middle, by which it hangs, and never more than about a third of a side;
//   above, the line goes round the lamps, so that no lamp is cut in half; below, it stays under them;
// - what stays is folded in along the line, its edge is bare steel and its inside dark; everything in the shell follows the same movement of space, so nothing crosses;
// - Chugo's front stands open in a V: each half is worked on in its own frame (chE, 08c2), as if it were closed;
// - Slabshot's cab carries his windscreen and stays whole;
// - all of it runs in slices with the dents (DENTQ); the piece flies off and lies there like the plates.
const CHB={at:{n:[.6,.25],g:[.5,.2]},up:[[1,.34],[.76,.36],[.47,.39],[.3,.8],[.18,1.3]],dn:[[0,.34],[.2,.42],[.4,.8],[.47,1.3]],bn:[[1,.26],[.82,.36],[.66,.72],[.6,1.3]],/* bn: Chugo's bonnet above the lamps */w:.2,st:[1.045,1.012,.7],/* steel: front and sides of the blocks, the sheet behind */amp:[.035,.075,.045,.07,.03],lamp:-.13};
const _cnrV=new V3(),_cnrQ=new THREE.Quaternion(),_cnrM=new THREE.Matrix4();
function chestInit(H,DM){DM.ch=null;if(H.MIX||!H.bn||!H.bn.chest)return;const L={},E=DM.P.find(e=>e.i===0);if(!E)return;if(H.type==='speed'){L[1]=E;L[-1]=DM.P.find(e=>e.i===25)}else L[1]=L[-1]=E;DM.ch={L,n:0,sd:0,up:0,Y:null,sp:[]}}
function chestHit(T,hit){const DM=T.H.DM,c=DM.ch;if(!c||c.n>1||T.P.K<.95||T.P.hp/(T.S.hp||1)>(CHB.at[T.H.type==='speed'?'n':'g'][c.n]))return;
  const x=_cnrV.copy(hit).applyMatrix4(_cnrM.copy(T.H.bn.chest.matrixWorld).invert()).x,sd=c.n?-c.sd:Math.abs(x)<.12?(Math.random()<.5?1:-1):Math.sign(x),up=c.n?!c.up:Math.random()<.6;c.n++;c.sd=sd;c.up=up;chestOff(T,sd,up)}
function chestOff(T,sd,up){const e=T.H.DM.ch.L[sd];if(!e||e.p.lost)return;const A=new Set(T.H.DM.A),ms=[];e.p.g.traverse(o=>{if(o.isMesh&&A.has(o))ms.push(o)});const S=new Set(ms),J={T,up:0,tw:null,has:m=>S.has(m)};J.it=chestJob(J,e.p,ms,sd,up);DENTQ.push(J)}
// how far forward the sheet reaches: 20 x 20 places from the middle to the side; gaps (lamps, grille) are filled from both sides
const chX=i=>.2+i*.036;
function* chestZ(Z,stay,S1,S2,rp,E,sd,y0,y1){const dy=(y1-y0)/19,p=[new V3(),new V3(),new V3()],tri=()=>{const[a,b,c]=p;a.x*=sd;b.x*=sd;c.x*=sd;const d=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(Math.abs(d)<1e-9)return;
    const i0=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-.2)/.036)),i1=Math.min(19,Math.floor((Math.max(a.x,b.x,c.x)-.2)/.036)),j0=Math.max(0,Math.ceil((Math.min(a.y,b.y,c.y)-y0)/dy)),j1=Math.min(19,Math.floor((Math.max(a.y,b.y,c.y)-y0)/dy));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=chX(i)-a.x,y=y0+j*dy-a.y,s=(x*(c.y-a.y)-y*(c.x-a.x))/d,t=((b.x-a.x)*y-(b.y-a.y)*x)/d;if(s<-1e-6||t<-1e-6||s+t>1.000001)continue;const z=a.z+(b.z-a.z)*s+(c.z-a.z)*t;if(z>Z[j*20+i])Z[j*20+i]=z}};
  for(let q=0;q<stay.length;q+=3){if(q%3000===0)yield 1;for(let k=0;k<3;k++){const v=stay[q+k];p[k].set(rp(v,0),rp(v,1),rp(v,2)).applyMatrix4(E)}tri()}
  for(const L of[S1,S2])for(const t of L){for(let k=0;k<3;k++)p[k].set(t[k][0],t[k][1],t[k][2]).applyMatrix4(E);tri()}yield 1;
  for(const[s,n]of[[1,20],[20,1]])for(let l=0;l<20;l++){let e=-1;for(let k=0;k<20;k++){const q=l*n+k*s;if(Z[q]<-5)continue;if(e>=0&&k-e>1){const a=Z[l*n+e*s],b=Z[q];for(let g=e+1;g<k;g++)Z[l*n+g*s]=a+(b-a)*(g-e)/(k-e)}e=k}}}
// how far forward the frame of the chest comes behind each point of that field (and one cell around it)
function* chestFr(T,sd,y0,y1){const F=new Float32Array(400).fill(-9),m=T.H.DM.A.find(m=>shedMk(m)==='c_chest');if(!m)return F;const g=m.userData.orig||m.geometry,A=g.attributes.position,I=g.index?g.index.array:null,[a,b]=crumpleTris(g),dy=(y1-y0)/19,M=new THREE.Matrix4().copy(chE(T.H,sd)).invert().multiply(m.matrixWorld),p=[new V3(),new V3(),new V3()];
  for(let q=a,c=0;q+2<b;q+=3){for(let k=0;k<3;k++){p[k].fromBufferAttribute(A,I?I[q+k]:q+k).applyMatrix4(M);p[k].x*=sd}const[u,v,w]=p;if(Math.max(u.x,v.x,w.x)<.14||Math.min(u.x,v.x,w.x)>.95||Math.max(u.z,v.z,w.z)<0||Math.max(u.y,v.y,w.y)<y0-dy||Math.min(u.y,v.y,w.y)>y1+dy)continue;
    const n=Math.max(1,Math.ceil(Math.max(Math.hypot(v.x-u.x,v.y-u.y),Math.hypot(w.x-u.x,w.y-u.y),Math.hypot(w.x-v.x,w.y-v.y))/.02));
    for(let e=0;e<=n;e++)for(let f=0;e+f<=n;f++){const s=e/n,t=f/n,x=u.x+(v.x-u.x)*s+(w.x-u.x)*t,y=u.y+(v.y-u.y)*s+(w.y-u.y)*t,z=u.z+(v.z-u.z)*s+(w.z-u.z)*t,i=(x-.2)/.036,j=(y-y0)/dy;for(let J=Math.max(0,Math.ceil(j-1.4));J<=Math.min(19,j+1.4);J++)for(let k=Math.max(0,Math.ceil(i-1.4));k<=Math.min(19,i+1.4);k++)if(z>F[J*20+k])F[J*20+k]=z}
    if((c+=n*n)>3000){c=0;yield 1}}return F}
// the frame below: a dark sheet with upright ribs before it, running on under the sheet that stays
function chestRibs(Z,F,at,sd,y0,y1,E,inw){const L=[],Ei=new THREE.Matrix4().copy(E).invert(),dy=(y1-y0)/19,O={},
  // B: how deep the sheet lies there, always before the frame of the chest; under .03 there is no room for it
  Fo=new Float32Array(400),B=new Float32Array(400).fill(-1);for(let j=0;j<20;j++)for(let i=0;i<20;i++){const q=j*20+i;if(Z[q]<-5||at(sd*chX(i),y0+j*dy,O).e<=-.07)continue;Fo[q]=O.d<CHB.w?O.k*(1-O.d/CHB.w):0;B[q]=Z[q]-Fo[q]-F[q]-.015}
  const ok=(i,j)=>i<20&&B[j*20+i]>.03,dp=(i,j,d)=>Math.min(d,B[j*20+i]),pt=(i,j,d)=>[sd*chX(i),y0+j*dy,Z[j*20+i]-dp(i,j,d)];
  const quad=(q,h,c)=>{const[a,b,d]=[q[0],q[1],q[3]].map(p=>new V3(...p)),n=b.clone().sub(a).cross(d.clone().sub(a)).normalize(),f=n.x*h[0]+n.y*h[1]+n.z*h[2]<0;if(f)n.negate();n.transformDirection(Ei);const w=q.map(p=>{const v=new V3(...p);at(v.x,v.y,O);if(O.d<CHB.w)v.addScaledVector(inw,O.k*(1-O.d/CHB.w));v.applyMatrix4(Ei);return[v.x,v.y,v.z,n.x,n.y,n.z,c,p[0]*2,p[1]*2,0]});for(const t of f?[[0,2,1],[0,3,2]]:[[0,1,2],[0,2,3]])L.push(t.map(k=>w[k]))};
  for(let j=0;j<19;j++)for(let i=0;i<20;i++){if(!ok(i,j)||!ok(i,j+1))continue;if(ok(i+1,j)&&ok(i+1,j+1))quad([pt(i,j,.15),pt(i+1,j,.15),pt(i+1,j+1,.15),pt(i,j+1,.15)],[0,0,1],CHB.st[2]);else quad([pt(i,j,.15),pt(i,j,.42),pt(i,j+1,.42),pt(i,j+1,.15)],[sd,0,0],CHB.st[2])}
  // blocks of steel before it, in rows and columns
  for(let i=0;i+3<20;i+=4)for(let j=0;j<19;j+=6){const S4=[0,1,2,3],lv=j=>Math.min(...S4.map(k=>Z[j*20+i+k])),rm=j=>{let f=0,m=-9;for(const k of S4){f=Math.max(f,Fo[j*20+i+k]);m=Math.max(m,F[j*20+i+k])}return lv(j)-f-m-.015},g=j=>j<20&&S4.every(k=>ok(i+k,j))&&rm(j)>.075,x0=chX(i)+.004,x1=chX(i+3)-.004,p=(k,j,d)=>[sd*(k?x1:x0),y0+j*dy,lv(j)-Math.min(d,rm(j))],e=Math.min(19,j+5),Q=(a,b,c,d,h,l)=>quad([a,b,c,d],h,CHB.st[l]),f=.055,b=.15;
    for(let k=j;k<e;k++){if(!g(k)||!g(k+1))continue;Q(p(0,k,f),p(1,k,f),p(1,k+1,f),p(0,k+1,f),[0,0,1],0);Q(p(0,k,f),p(0,k,b),p(0,k+1,b),p(0,k+1,f),[-sd,0,0],1);Q(p(1,k,f),p(1,k,b),p(1,k+1,b),p(1,k+1,f),[sd,0,0],1);
      if(k===j||!g(k-1))Q(p(0,k,f),p(1,k,f),p(1,k,b),p(0,k,b),[0,-1,0],1);if(k===e-1||!g(k+2))Q(p(0,k+1,f),p(1,k+1,f),p(1,k+1,b),p(0,k+1,b),[0,1,0],1)}}
  return L}
// some triangles more for a mesh
function* chestAdd(J,m,L){const g=m.geometry,A=g.attributes,I=g.index?g.index.array:null,[a,b]=crumpleTris(g),n=b-a,N=n+L.length*3,cap=N+1200,G=new THREE.BufferGeometry(),pd=g.userData.pid,fresh=!m.userData.orig;yield 1;
  for(const[k,z]of CR_AT){const t=A[k];if(!t&&k!=='color')continue;const d=new Float32Array(cap*z);if(!t)d.fill(1,0,n*z);else{const s=t.array,f=t.normalized?1/(s instanceof Uint8Array?255:s instanceof Int8Array?127:s instanceof Uint16Array?65535:32767):1;for(let q=0,w=0;q<n;q++){const v=(I?I[a+q]:a+q)*z;for(let e=0;e<z;e++)d[w++]=s[v+e]*f}}
    const o=k==='position'?0:k==='normal'?3:k==='color'?6:k==='uv'?7:9;let w=n*z;for(const t of L)for(const c of t)for(let e=0;e<z;e++)d[w++]=c[k==='color'?6:o+e];G.setAttribute(k,new THREE.BufferAttribute(d,z));yield 1}
  if(pd){const q=new Uint8Array(cap/3);q.set(pd.subarray(0,n/3));G.userData.pid=q}G.boundingSphere=g.boundingSphere.clone();G.boundingSphere.radius+=.5;G.userData.n=N;crBalls(G);J.up+=N*44;if(fresh){m.userData.orig=g;m.userData.origMat=m.material;m.material=dentMat(m.material)}else g.dispose();m.geometry=G;if(J.tw&&J.tw.has(m))for(const c of J.tw.get(m)){c.geometry=G;c.material=m.material}yield 1}
function chestReset(DM){const c=DM.ch;if(!c)return;for(const[s,v]of c.sp)s.scale.copy(v);c.sp.length=0;c.n=0}
function* chestJob(J,p,ms,sd,up){const T=J.T,c=T.H.DM.ch;T.H.root.updateMatrixWorld(true);let CM=chE(T.H,sd);const Ci=new THREE.Matrix4().copy(CM).invert(),W=ms.map(m=>new THREE.Matrix4().multiplyMatrices(Ci,m.matrixWorld)),v=new V3();
  let pi=-1,pa=0;ms.forEach((m,i)=>{if(m.material.userData.skin!=='c')return;const n=m.geometry.attributes.position.count;if(n>pa){pa=n;pi=i}});if(pi<0)return;
  if(!c.Y){const A=(ms[pi].userData.orig||ms[pi].geometry).attributes.position;let a=9,b=-9;for(let i=0;i<A.count;i++){const y=v.fromBufferAttribute(A,i).applyMatrix4(W[pi]).y;a=Math.min(a,y);b=Math.max(b,y)}c.Y=[a,b];yield 1}
  if(pi>0){ms.unshift(ms.splice(pi,1)[0]);W.unshift(W.splice(pi,1)[0]);pi=0}
  // Chugo's nose is hollow: below the sheet lies a dark frame of ribs, which goes to the biggest dark mesh of the nose, so that the car has it too
  let rm=null;if(T.H.type==='speed')for(const m of ms){const k=m.material.color;if(!m.material.transparent&&!m.material.userData.skin&&k.r+k.g+k.b<.1&&(!rm||m.geometry.attributes.position.count>rm.geometry.attributes.position.count))rm=m}
  const[y0,y1]=c.Y,n1=T.H.type==='speed',lo=n1&&up?CHB.lamp:0,K=(up?CHB.up:n1?CHB.bn:CHB.dn).map(([h,x],i)=>[y0+(y1-y0)*(h>.9||h<.1?h:h+lo*(h<.7?1:.5)),x+(Math.random()-.5)*.03,CHB.amp[i]*(.8+.4*Math.random())*(n1&&!up?.45:1)]).sort((a,b)=>a[0]-b[0]),
    // e > 0: beyond the line; d: how far from it; k: how much it is folded there
    at=(x,y,o)=>{x*=sd;let i=0;while(i<K.length-2&&y>K[i+1][0])i++;const a=K[i],b=K[i+1],t=clamp((y-a[0])/(b[0]-a[0]),0,1);o.e=x-(a[1]+(b[1]-a[1])*t);let d=9,k=0;for(let j=0;j+1<K.length;j++){const a=K[j],b=K[j+1],ux=b[1]-a[1],uy=b[0]-a[0],s=clamp(((x-a[1])*ux+(y-a[0])*uy)/(ux*ux+uy*uy),0,1),q=Math.hypot(x-a[1]-ux*s,y-a[0]-uy*s);if(q<d){d=q;k=a[2]+(b[2]-a[2])*s}}o.d=d;o.k=k;return o},
    inw=new V3(-sd*.3,up||n1?-.3:.25,-.9).normalize(),Z=rm?new Float32Array(400).fill(-9):null,O={},D=[[],[],[]],cen=new V3(),G3=[null,null,null];let cn=0;
  for(let mi=0;mi<ms.length;mi++){const m=ms[mi],g=m.geometry,A=g.attributes,I=g.index?g.index.array:null,[a,b]=crumpleTris(g),E=W[mi],N3=new THREE.Matrix3().getNormalMatrix(E);if(!A.position||!A.normal)continue;
    if(!g.boundingSphere)g.computeBoundingSphere();v.copy(g.boundingSphere.center).applyMatrix4(E);if(sd*v.x+g.boundingSphere.radius*E.getMaxScaleOnAxis()<.1)continue;
    const rd=k=>{const t=A[k];if(!t)return()=>1;const s=t.array,z=t.itemSize,f=t.normalized?1/(s instanceof Uint8Array?255:s instanceof Int8Array?127:s instanceof Uint16Array?65535:32767):1;return(v,c)=>s[v*z+c]*f},rp=rd('position'),rn=rd('normal'),rc=rd('color'),ru=A.uv?rd('uv'):()=>0,rr=rd('rim'),
      C=v=>[rp(v,0),rp(v,1),rp(v,2),rn(v,0),rn(v,1),rn(v,2),rc(v,0),ru(v,0),ru(v,1),rr(v,0)],paint=mi===pi,old=paint&&!!m.userData.orig,dk=i=>old&&rc(i,0)<.25,/* the inner side made by an earlier cut */stay=[],S1=[],S2=[],R=[],near={v:false},ei=new Map(),ev=i=>{let e=ei.get(i);if(e===undefined){v.set(rp(i,0),rp(i,1),rp(i,2)).applyMatrix4(E);at(v.x,v.y,O);e=O.e;if(O.d<CHB.w)near.v=true;ei.set(i,e)}return e};let n=0;
    for(let q=a;q+2<b;q+=3){const i=I?I[q]:q,j=I?I[q+1]:q+1,k=I?I[q+2]:q+2,x=ev(i),y=ev(j),z=ev(k);if((++n&511)===0)yield 1;if(x<=0&&y<=0&&z<=0){stay.push(i,j,k);continue}const p=[C(i),C(j),C(k)];if(x>=0&&y>=0&&z>=0){S2.push(p);continue}
      const s=[x,y,z],P=[],Q=[],L=[],D0=dk(i)&&dk(j)&&dk(k);for(let e=0;e<3;e++){const f=(e+1)%3;(s[e]>=0?Q:P).push(p[e]);if(s[e]>=0!==s[f]>=0){const c=shMix(p[e],p[f],s[e]/(s[e]-s[f]));if(paint&&!D0){c[6]=1.75;c[9]=1}P.push(c);Q.push(c);L.push(c)}}
      for(const[q,l]of[[P,S1],[Q,S2]])for(let e=1;e+1<q.length;e++)l.push([q[0],q[e],q[e+1]]);if(L.length===2&&!D0)R.push(L)}
    if(!near.v&&!S1.length&&!S2.length)continue;
    if(paint&&Z)yield* chestZ(Z,stay,S1,S2,rp,E,sd,y0,y1);
    // the thickness of the sheet at the torn edge, bare steel
    const li=v.copy(inw).applyMatrix3(new THREE.Matrix3().setFromMatrix4(_cnrM.copy(E).invert())).clone(),wall=(L,dn)=>{if(paint)for(const[p,q]of R){const w=[p,q,q.map((x,i)=>i<3?x+li.getComponent(i)*.03:x),p.map((x,i)=>i<3?x+li.getComponent(i)*.03:x)].map(c=>{c=[...c];c[6]=1.8;return c}),
      ax=w[1][0]-w[0][0],ay=w[1][1]-w[0][1],az=w[1][2]-w[0][2],bx=w[3][0]-w[0][0],by=w[3][1]-w[0][1],bz=w[3][2]-w[0][2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz)||1,s=((nx*N3.elements[0]+ny*N3.elements[3]+nz*N3.elements[6])*sd>0?1:-1)*dn;for(const c of w){c[3]=nx/l*s;c[4]=ny/l*s;c[5]=nz/l*s}if(s>0)L.push([w[0],w[1],w[2]],[w[0],w[2],w[3]]);else L.push([w[0],w[2],w[1]],[w[0],w[3],w[2]])}},
      inn=t=>[0,2,1].map(k=>{const q=[...t[k]];for(let j=0;j<3;j++){q[j]-=q[3+j]*.006;q[3+j]=-q[3+j]}q[6]=.1;return q}),X=S1.slice();
    wall(X,1);yield 1;
    // what the robot keeps
    const N0=stay.length,isI=t=>old&&t[0][6]<.25&&t[1][6]<.25&&t[2][6]<.25,xt=paint?X.concat(S1.filter(t=>!isI(t)).map(inn)):X,dN=stay.map((i,q)=>q%3===0&&paint&&!(dk(i)&&dk(stay[q+1])&&dk(stay[q+2]))),N=N0+dN.reduce((a,b)=>a+(b?3:0),0)+xt.length*3,cap=N+1200,P=new Float32Array(cap*3),Nn=new Float32Array(cap*3),Co=new Float32Array(cap*3),U=A.uv?new Float32Array(cap*2):null,Rm=A.rim?new Float32Array(cap):null;let w=0;
    const put=c=>{for(let k=0;k<3;k++){P[w*3+k]=c[k];Nn[w*3+k]=c[3+k];Co[w*3+k]=c[6]}if(U){U[w*2]=c[7];U[w*2+1]=c[8]}if(Rm)Rm[w]=c[9];w++};
    const one=(i,h)=>{for(let k=0;k<3;k++){const x=rn(i,k);P[w*3+k]=rp(i,k)-(h?x*.006:0);Nn[w*3+k]=h?-x:x;Co[w*3+k]=h?.1:rc(i,0)}if(U){U[w*2]=ru(i,0);U[w*2+1]=ru(i,1)}if(Rm)Rm[w]=rr(i,0);w++};
    for(let q=0;q<N0;q+=3){if(q%3000===0)yield 1;one(stay[q]);one(stay[q+1]);one(stay[q+2]);if(dN[q]){one(stay[q],1);one(stay[q+2],1);one(stay[q+1],1)}}for(const t of xt)t.forEach(put);yield 1;
    const P0=P.slice(),mv=function*(P,n,E,Ei,f){for(let i=0;i<n;i++){if(i%2500===0)yield 1;v.set(P[i*3],P[i*3+1],P[i*3+2]);if(E)v.applyMatrix4(E);at(v.x,v.y,O);if(O.d>=CHB.w)continue;if(paint&&O.d<.1&&Co[i*3]>.3&&Co[i*3]<1.6){const h=Math.sin(P[i*3]*91+P[i*3+1]*173+P[i*3+2]*57)*43758.5,q=(h-Math.floor(h))*1.5*(1-O.d/.1);if(q>.25)Co[i*3]=Co[i*3+1]=Co[i*3+2]=Math.max(Co[i*3],1+Math.min(.85,q))}const k=O.k*(1-O.d/CHB.w)*f;v.addScaledVector(inw,k);if(Ei)v.applyMatrix4(Ei);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z}};
    yield* mv(P,w,E,new THREE.Matrix4().copy(E).invert(),1);const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(Nn,3));G.setAttribute('color',new THREE.BufferAttribute(Co,3));if(U)G.setAttribute('uv',new THREE.BufferAttribute(U,2));if(Rm)G.setAttribute('rim',new THREE.BufferAttribute(Rm,1));
    yield 1;bendNormals(G,P0);yield 1;G.boundingSphere=g.boundingSphere.clone();G.userData.n=Math.max(3,N);crBalls(G);yield 1;J.up+=N*48;const fresh=!m.userData.orig,mt=m.material;if(fresh){m.userData.orig=g;m.userData.origMat=mt;m.material=dentMat(mt)}else g.dispose();m.geometry=G;
    if(J.tw&&J.tw.has(m))for(const c of J.tw.get(m)){c.geometry=G;c.material=m.material}yield 1;
    // and what it loses, in the chest frame: paint, bright parts and dark parts
    if(!S2.length||mt.transparent)continue;const F2=S2.slice();wall(F2,-1);if(paint)for(const t of S2)if(!isI(t))F2.push(inn(t));const cl=paint?0:mt.color&&mt.color.r+mt.color.g+mt.color.b>1.5?1:2;
    if(!G3[cl]||G3[cl].n<F2.length)G3[cl]={m:m.material,n:F2.length,o:m};for(const t of F2)for(const c of t){v.set(c[0],c[1],c[2]).applyMatrix4(E);cen.add(v);cn++;const u=_cnrV.set(c[3],c[4],c[5]).applyMatrix3(N3).normalize();D[cl].push([v.x,v.y,v.z,u.x,u.y,u.z,...c.slice(6)])}yield 1}
  if(!cn)return;if(rm)yield* chestAdd(J,rm,chestRibs(Z,yield* chestFr(T,sd,y0,y1),at,sd,y0,y1,_cnrM.multiplyMatrices(Ci,rm.matrixWorld),inw));cen.multiplyScalar(1/cn);p.g.traverse(o=>{if(!o.isSprite)return;v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(Ci);if(at(v.x,v.y,O).e>-.04&&!c.sp.some(q=>q[0]===o)){c.sp.push([o,o.scale.clone()]);o.scale.setScalar(1e-4)}});
  const H0=new THREE.Group();T.H.root.updateMatrixWorld(true);CM=chE(T.H,sd);CM.decompose(H0.position,H0.quaternion,H0.scale);H0.position.copy(cen).applyMatrix4(CM);
  for(let k=0;k<3;k++){const L=D[k],n=L.length;if(!n)continue;const F=new THREE.BufferGeometry(),P=new Float32Array(n*3),Nn=new Float32Array(n*3),Co=new Float32Array(n*3),U=new Float32Array(n*2);L.forEach((c,i)=>{for(let j=0;j<3;j++){P[i*3+j]=c[j];Nn[i*3+j]=c[3+j];Co[i*3+j]=c[6]}U[i*2]=c[7];U[i*2+1]=c[8]});yield 1;
    for(let i=0;i<n;i++){at(P[i*3],P[i*3+1],O);if(O.d<.3){const q=O.k*1.5*(1-O.d/.3);P[i*3]+=inw.x*q;P[i*3+1]+=inw.y*q;P[i*3+2]+=inw.z*q}P[i*3]-=cen.x;P[i*3+1]-=cen.y;P[i*3+2]-=cen.z}
    F.setAttribute('position',new THREE.BufferAttribute(P,3));F.setAttribute('normal',new THREE.BufferAttribute(Nn,3));F.setAttribute('color',new THREE.BufferAttribute(Co,3));F.setAttribute('uv',new THREE.BufferAttribute(U,2));F.computeBoundingSphere();
    const o=new THREE.Mesh(F,G3[k].m);o.castShadow=true;o.userData.own=1;const q=G3[k].o.userData.wr;if(q){const E=W[ms.indexOf(G3[k].o)];o.userData.wr=wearPack({h:q.h.map(e=>{v.set(e.x,e.y,e.z).applyMatrix4(E).sub(cen);return{x:v.x,y:v.y,z:v.z,s:e.s}}),d:q.d})}H0.add(o);yield 1}
  scene.add(H0);const r=Math.random,f=_cnrQ.setFromRotationMatrix(_cnrM.extractRotation(CM)),out=new V3(sd*(3+2*r()),0,3+2*r()).applyQuaternion(f);out.y=4+3*r();
  dropPart(H0,out,new V3((r()-.5)*8,(r()-.5)*7,(r()-.5)*8));rbAdd(DROPS[DROPS.length-1],{root:H0,wear:T.H.wear},true);
  {const L=ms.map(m=>({m,w:m.matrixWorld}));for(const i of[1,K.length-3]){v.set(sd*(K[i][1]-.08),K[i][0],.5).applyMatrix4(CM);wearHit(T,L,v,70)}}
  if(T.H.root.visible){const q=H0.position;fxSparks(q.x,q.y,q.z,out.x*.03,.12,out.z*.03,22,10,1,.03);puff(q.x,q.y,q.z,4,3,.6);try{clank(170+60*r(),0,.18);clank(95,.05,.15)}catch(_){}}}
