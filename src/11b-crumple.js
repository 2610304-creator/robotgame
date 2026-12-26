// ---------- crumpled armour: a hit folds the sheet metal ----------
// Where a blow lands, the armour gets one of the folded sheets of 11a (pressed in Blender) pushed into it: the triangles are cut along the folds, so every
// facet stays flat and every fold is sharp. Rules:
// - everything in reach (armour, lamps and trims on it, the frame under it) follows the same movement of space, so nothing crosses and nothing comes loose:
//   every point goes as far as the sheet says, but never more than CRU.k of its way down to a floor, which lies before the far side of the limb and before other pieces;
// - wheels, head and hands are never bent, and nothing is bent where they lie close under it;
// - small triangles are only cut where that changes the shape by more than CRU.eps, else just their points move: a hit adds few triangles;
// - metal only goes inwards and no fold is steeper than CRU.slope, so nothing looks drawn out.
const CRU={dep:[.12,.003,.3],wide:2.5,R:[.48,1.05],slope:.82,k:.62,limb:[.8,.14,2],body:[.85,1.2,.36],elbow:.6,see:.05,try:2,gap:.05,eps:.001,N:22,max:3,near:1,turn:.55,tone:.16};
const _crA=new V3(),_crB=new V3(),_crC=new V3(),_crN=new V3(),_crS=new THREE.Sphere();
const under=(o,g)=>{while(o&&o!==g)o=o.parent;return!!o},crumpleShown=(o,R)=>{for(;o;o=o.parent){if(!o.visible)return false;if(o===R)return true}return true};
// (lo: the light version of the mechanics is enough to measure what lies below)
const crumpleTris=(g,lo)=>{if(g.userData.n)return[0,g.userData.n];const m=g.userData.mech;if(m)return lo&&m[1]?[m[0],m[0]+m[1]]:[0,m[0]];const n=g.index?g.index.count:g.attributes.position.count,d=g.drawRange;return[Math.min(d.start,n),Math.min(n,d.start+d.count)]};
// what can be bent (A) and what cannot (O: wheels, head, hands, the cabin)
function crumpleParts(H){const W=new Set(),A=[],O=[],no=new Set(),bone=new Map(),bs=new Set(),part=new Map(),free=new Map();for(const w of H.wheels||[])if(w.w&&w.w.g)W.add(w.w.g);
  for(const p of H.parts)if(W.has(p.g))p.g.traverse(o=>no.add(o));for(const w of W)w.traverse(o=>no.add(o));
  if(H.root.userData.chk)no.add(H.root.userData.chk);/* Chugo's steel column */
  if(H.bn){const L=[H.bn.head,...Object.values(H.bn.hand||{})];for(const b of L)if(b&&b.traverse)b.traverse(o=>no.add(o))}
  for(const k in H.bn||{}){const b=H.bn[k];if(b&&b.isObject3D)bs.add(b);else if(b&&typeof b==='object')for(const q in b)if(b[q]&&b[q].isObject3D)bs.add(b[q])}
  for(const p of H.parts)if(p.g)part.set(p.g,typeof p.bone==='string'?H.bn[p.bone]:p.bone);
  // a panel that makes room for the joints (19a) is a piece for itself, w: how far it slides, in the space of its bone
  for(const q of H._yl?H._yl.L:[]){const w=new V3();for(const e of q.E)if(!e.h)w.addScaledVector(_crA.set(e.d[0]*e.s,e.d[1],e.d[2]),e.t.reduce((a,t)=>Math.abs(t[1])>Math.abs(a)?t[1]:a,0));free.set(q.p.g,{b:part.get(q.p.g),w})}
  // (the neck's frame sits inside the chest and is bent along with it)
  H.root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.crust||!o.material||Array.isArray(o.material))return;const P=o.geometry.attributes&&o.geometry.attributes.position;if(!P||!P.array||P.isInterleavedBufferAttribute)return;
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    let b=o;while(b&&!bs.has(b)&&!part.has(b))b=b.parent;const g=part.get(b)||b;bone.set(o,free.has(b)?b:H.bn&&g===H.bn.neck?H.bn.chest:g);(no.has(o)||o.userData.cabin?O:A).push(o);crBalls(o.geometry)});
  return{A,O,bone,free}}
// a hit only notes the dent; it is worked out in small slices over the next few frames (dentStep), so no hit holds up a frame
function crumple(T,hit,dir,amt){const s=T.H.HSC,r=T.H.root.matrixWorld.elements,c=_crA.set(r[12]+r[4]*2.7,r[13]+r[5]*2.7,r[14]+r[6]*2.7),d=_crN.copy(dir).normalize(),n=amt>140?2:1;/* (most of what a blow leaves is the wear, 11c) */
  // the blows are aimed at the middle of the robot: spread over its width; a place far off the body (thrown, held) counts as the chest
  const h=_crB.copy(hit);if(h.distanceTo(c)>2.4*s)h.copy(c);const sx=d.z,sz=-d.x,l=Math.hypot(sx,sz)||1,side=Math.random()<.5?-1:1;
  for(let k=0;k<n;k++){const w=(k?-side*(.25+.5*Math.random()):side*(.15+.5*Math.random()))*s,y=(k?(k===1?-.7:.7):.25)*s+(Math.random()-.5)*.5*s;
    crumpleAt(T,new V3(h.x+sx/l*w,h.y+y,h.z+sz/l*w),d,k?amt*.45:amt)}}
function crumpleAt(T,hit,dir,amt){const J=crumpleNew(T,hit,dir,amt,1);if(J)DENTQ.push(J)}
function crumpleNew(T,hit,dir,amt,no){const DM=T.H.DM,s=T.H.HSC,dep=Math.min(CRU.dep[2],CRU.dep[0]+amt*CRU.dep[1])*s,R=clamp(dep/s*CRU.wide,CRU.R[0],CRU.R[1])*s,reach=2*s+Math.max(R,CRU.body[0]*s)*1.2,L=[],B=[],from=hit.clone().addScaledVector(dir,-1.2*s);/* looked for from outside: the outermost metal in the way takes the blow */
  const near=(o,l)=>{if(!crumpleShown(o,T.H.root))return;_crS.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);const d=_crS.center.distanceTo(from)-_crS.radius;if(d<reach)l.push({m:o,w:o.chw?chvWas(o):o.matrixWorld.clone(),q:d})};
  for(const o of DM.A)near(o,L);if(!L.length)return null;L.sort((a,b)=>a.q-b.q);for(const o of DM.O)near(o,B);
  const J={T,L,B,hit:from,dir:dir.clone(),dep,R,s,seed:Math.random(),v:Math.random()*CRUMPLE.length|0,up:0,tw:null,amt,no,sub:null,has:m=>L.some(l=>l.m===m)||!!J.sub&&J.sub.has(m)};J.it=crumpleJob(J);return J}
function dentStep(){if(!DENTQ.length)return;const t=performance.now(),ms=DENTQ.length>6?5:3.5;let up=0;while(DENTQ.length){const J=DENTQ[0];if(J.it.next().done){DENTQ.shift();up+=J.up;if(up>5e5)break}if(performance.now()-t>ms)break}}
// (what stands before a wanted one in the queue is finished too: they are worked out strictly one after the other)
function dentFlush(f){let n=0;for(let i=0;i<DENTQ.length;i++)if(f(DENTQ[i]))n=i+1;while(n-->0){const J=DENTQ.shift();while(!J.it.next().done);}}
// the corners of triangle q of a mesh, moved by the matrix e, into the array o
const crT=new Float64Array(9);
function crTri(A,I,q,e,o){for(let k=0;k<3;k++){const v=(I?I[q+k]:q+k)*3,x=A[v],y=A[v+1],z=A[v+2],w=k*3;o[w]=e[0]*x+e[4]*y+e[8]*z+e[12];o[w+1]=e[1]*x+e[5]*y+e[9]*z+e[13];o[w+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}}
// balls round every CRN corners of a mesh, so that whatever lies far from the blow is passed over in one step; made anew when the points were moved by somebody else
const CRN=144,crC=new Float64Array(4),crBall=(S,P,I,c,b)=>{let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;const a=c*CRN,e=Math.min(b,a+CRN);if(a>=e)return;for(let i=a;i<e;i++){const v=(I?I[i]:i)*3,x=P[v],y=P[v+1],z=P[v+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
  S[c*4]=(x0+x1)/2;S[c*4+1]=(y0+y1)/2;S[c*4+2]=(z0+z1)/2;S[c*4+3]=Math.hypot(x1-x0,y1-y0,z1-z0)/2*1.0001};
function crBalls(g){const t=g.attributes.position,h=g.userData.ch;if(h&&h.A===t.array&&h.v===t.version)return h.S;const I=g.index?g.index.array:null,n=g.userData.n||(I?I.length:t.count),S=new Float32Array(Math.ceil((g.userData.n?t.count:n)/CRN)*4);for(let c=0;c*CRN<n;c++)crBall(S,t.array,I,c,n);g.userData.ch={A:t.array,v:t.version,S};return S}
// ball of corner q, moved by the matrix e (m: its scale), into crC
const crNear=(S,q,e,m)=>{const k=(q/CRN|0)*4,x=S[k],y=S[k+1],z=S[k+2];crC[0]=e[0]*x+e[4]*y+e[8]*z+e[12];crC[1]=e[1]*x+e[5]*y+e[9]*z+e[13];crC[2]=e[2]*x+e[6]*y+e[10]*z+e[14];crC[3]=S[k+3]*m},crNext=q=>((q/CRN|0)+1)*CRN-3;
// a triangle on the grid over the dent: f(cell, from this depth, to that depth)
function crGrid(o,f){const N=CRU.N,h=2/N,x0=Math.min(o[0],o[3],o[6]),x1=Math.max(o[0],o[3],o[6]),y0=Math.min(o[1],o[4],o[7]),y1=Math.max(o[1],o[4],o[7]);if(x0>1||x1<-1||y0>1||y1<-1)return;
  const i0=Math.max(0,Math.floor((x0+1)/h)),i1=Math.min(N-1,Math.floor((x1+1)/h)),j0=Math.max(0,Math.floor((y0+1)/h)),j1=Math.min(N-1,Math.floor((y1+1)/h)),z0=Math.min(o[2],o[5],o[8]),z1=Math.max(o[2],o[5],o[8]),
    ux=o[3]-o[0],uy=o[4]-o[1],vx=o[6]-o[0],vy=o[7]-o[1],d=ux*vy-uy*vx,big=(i1-i0)*(j1-j0)>1&&Math.abs(d)>1e-9,sl=big?h*.75*(Math.hypot(ux,uy)+Math.hypot(vx,vy)+Math.hypot(ux-vx,uy-vy))/Math.abs(d):0,mg=big?h/2*(Math.abs(((o[5]-o[2])*vy-(o[8]-o[2])*uy)/d)+Math.abs(((o[8]-o[2])*ux-(o[5]-o[2])*vx)/d)):0;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=-1+h*(i+.5)-o[0],y=-1+h*(j+.5)-o[1];let z=z0;
    if(big){const a=(x*vy-y*vx)/d,b=(ux*y-uy*x)/d;if(a<-sl||b<-sl||a+b>1+sl)continue;z=clamp(o[2]+a*(o[5]-o[2])+b*(o[8]-o[2]),z0,z1)}
    f(j*N+i,big?Math.max(z0,z-mg):z0,big?Math.min(z1,z+mg):z1)}}
// where another piece lies right below, or enough dents are already, the metal cannot give way: the blow then tells on a place beside it, rather on the trunk
function* crumpleJob(J){if((yield* crumpleTry(J))||J.no>=CRU.try)return;const T=J.T,s=J.s,q=T.H.root.matrixWorld.elements,a=Math.atan2(J.dir.x,J.dir.z)+(Math.random()-.5)*1.3,d=new V3(Math.sin(a),0,Math.cos(a)),w=(Math.random()-.5)*1.1*s,y=(3+1.6*Math.random())*s;
  const K=crumpleNew(T,new V3(q[12]-d.x*.9*s+d.z*w+q[4]*y/s,q[13]+q[5]*y/s,q[14]-d.z*.9*s-d.x*w+q[6]*y/s),d,J.amt,J.no+1);if(!K)return;J.sub=K;K.tw=J.tw=J.tw||new Map();yield* crumpleJob(K);J.up+=K.up}
function* crumpleTry(J){const{T,L,B,hit,dir,s}=J,DM=T.H.DM,o=crT;let n=0,R=J.R;
  // 1. the place: nearest armour that faces the blow
  let best=(2*s)**2,bl=null;const at=new V3(),tr=new THREE.Triangle();
  for(const l of L){if(l.q>0&&l.q*l.q>=best)break;const g=l.m.geometry,A=g.attributes.position.array,I=g.index?g.index.array:null,e=l.w.elements,[a,b]=crumpleTris(g,1),pl=l.m.material.userData.skin==='f'?.45*s:0,S=crBalls(g),ms=l.w.getMaxScaleOnAxis();
    for(let q=a;q+2<b;q+=3){if(q%CRN===0||q===a){crNear(S,q,e,ms);const d=Math.hypot(crC[0]-hit.x,crC[1]-hit.y,crC[2]-hit.z)-crC[3]+pl;if(d>0&&d*d>=best){q=crNext(q);continue}}crTri(A,I,q,e,o);if((++n&1023)===0)yield 1;
      const ux=o[3]-o[0],uy=o[4]-o[1],uz=o[5]-o[2],vx=o[6]-o[0],vy=o[7]-o[1],vz=o[8]-o[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(!((nx*dir.x+ny*dir.y+nz*dir.z)*(l.f=l.f||(l.w.determinant()<0?-1:1))<-.2*Math.hypot(nx,ny,nz)))continue;
      const ed=Math.sqrt(Math.max(ux*ux+uy*uy+uz*uz,vx*vx+vy*vy+vz*vz)),d0=Math.hypot(o[0]-hit.x,o[1]-hit.y,o[2]-hit.z)-ed;if(d0>0&&d0*d0>best)continue;
      tr.a.set(o[0],o[1],o[2]);tr.b.set(o[3],o[4],o[5]);tr.c.set(o[6],o[7],o[8]);tr.closestPointToPoint(hit,_crA);const d=(_crA.distanceTo(hit)+pl)**2;if(d<best){best=d;bl=l;at.copy(_crA)}}}
  if(!bl)return false;if(J.no===1)wearHit(T,[...L,...B],at,J.amt);const pn=chestNet(T,bl.m,at,J.amt);/* the car front on the chest: part by part (11f) */if(pn&&pn.soft)for(const l of L)if(pn.O.some(g=>under(l.m,g)))l.w.premultiply(pn.W);
  // 2. the way in: against the mean face of the metal there, leaning a little with the blow
  const nm=new V3();if(!pn)for(const l of L){if(l!==bl&&!(_crS.copy(l.m.geometry.boundingSphere).applyMatrix4(l.w).center.distanceTo(at)<_crS.radius+R*.5))continue;const g=l.m.geometry,A=g.attributes.position.array,I=g.index?g.index.array:null,e=l.w.elements,[a,b]=crumpleTris(g,1),fl=l.w.determinant()<0?-1:1,S=crBalls(g),ms=l.w.getMaxScaleOnAxis(),dm=l===bl?3.5:1;
    for(let q=a;q+2<b;q+=3){if((q%CRN===0||q===a)&&(crNear(S,q,e,ms),Math.hypot(crC[0]-at.x,crC[1]-at.y,crC[2]-at.z)-crC[3]>dm*R*.6)){q=crNext(q);continue}crTri(A,I,q,e,o);if((++n&1023)===0)yield 1;const d=Math.hypot((o[0]+o[3]+o[6])/3-at.x,(o[1]+o[4]+o[7])/3-at.y,(o[2]+o[5]+o[8])/3-at.z)/(R*.6);if(d>dm)continue;
      const ux=o[3]-o[0],uy=o[4]-o[1],uz=o[5]-o[2],vx=o[6]-o[0],vy=o[7]-o[1],vz=o[8]-o[2],nx=(uy*vz-uz*vy)*fl,ny=(uz*vx-ux*vz)*fl,nz=(ux*vy-uy*vx)*fl;if(nx*dir.x+ny*dir.y+nz*dir.z>=0)continue;const w=1/(1+d*d*d*d);nm.x+=nx*w;nm.y+=ny*w;nm.z+=nz*w}}
  if(nm.lengthSq()<1e-14)nm.copy(dir).negate();nm.normalize();const ax=nm.clone().multiplyScalar(-.75).addScaledVector(dir,.25).normalize(),
    ux=new V3(Math.abs(ax.y)<.9?0:1,Math.abs(ax.y)<.9?1:0,0).cross(ax).normalize(),uy=new V3().crossVectors(ax,ux),sp=J.seed*6.283,X=ux.clone().multiplyScalar(Math.cos(sp)).addScaledVector(uy,Math.sin(sp)),Y=new V3().crossVectors(ax,X);
  if(pn){X.copy(pn.X);Y.copy(pn.Y);ax.copy(pn.ax);at.copy(pn.at);R=pn.R}
  // dent space: the disc is x,y within 1, z goes into the metal; one unit = R
  const N=CRU.N,NN=N*N,Fi=new THREE.Matrix4(),space=()=>Fi.makeBasis(X,Y,ax).scale(_crB.set(R,R,R)).setPosition(at).invert();space();
  // 3. how thick this limb is under the middle of the dent, and where something rigid lies below (on a small grid)
  let far=.3;const run=function*(list,f,rad,deep,off){const[x,y,z]=off||[0,0,0];for(const l of list){const g=l.m.geometry,A=g.attributes.position.array,I=g.index?g.index.array:null,e=l.d.elements,[a,b]=crumpleTris(g,1),S=crBalls(g),ms=l.d.getMaxScaleOnAxis();
      for(let q=a;q+2<b;q+=3){if((q%CRN===0||q===a)&&(crNear(S,q,e,ms),Math.hypot(crC[0]+x,crC[1]+y)-crC[3]>rad||crC[2]+z-crC[3]>deep||crC[2]+z+crC[3]<-.75)){q=crNext(q);continue}crTri(A,I,q,e,o);if(off)for(let i=0;i<9;i+=3){o[i]+=x;o[i+1]+=y;o[i+2]+=z}f();if((++n&1023)===0)yield 1}}},
    inn=(l,z)=>{l.d=new THREE.Matrix4().multiplyMatrices(Fi,l.w);const S=_crS.copy(l.m.geometry.boundingSphere).applyMatrix4(l.d);return Math.hypot(S.center.x,S.center.y)<S.radius+1&&S.center.z-S.radius<z&&S.center.z+S.radius>-.75};
  for(const l of L)l.in=inn(l,1.6);if(pn){if(DM.C.filter(c=>c.nose).length>=CHN.max)return false;J.R=R;J.dep=pn.e*R;J.net=1;J.c={nose:1}}else yield* run(L.filter(l=>l.in&&DM.bone.get(l.m)===DM.bone.get(bl.m)),()=>{if(Math.hypot((o[0]+o[3]+o[6])/3,(o[1]+o[4]+o[7])/3)<.4)far=Math.max(far,o[2],o[5],o[8])},.4,99);
  // the trunk gives way widely; a thin limb gets a smaller and shallower dent: the metal on it folds, the limb itself keeps its line
  if(!pn){const w=far*R,big=w>=1.05*s,q=big?Math.max(R,Math.min(CRU.body[0]*s,w*.8)):clamp(w*CRU.limb[0],.3*s,R);J.dep=big?Math.min(J.dep*CRU.body[1],CRU.body[2]*s,w*.4):Math.min(J.dep,w*CRU.limb[1],q*.42);J.R=R=q;far=w/R;space();
    // enough dents here already: more would only grind the metal to noise (few on a limb, or it would look molten)
    const bo=DM.bone.get(bl.m),p=at.clone().applyMatrix4(_dkM.copy(bl.w).invert()),r=R*.8/(bl.w.getMaxScaleOnAxis()||1);let a=0,b=0;for(const c of DM.C)if(!c.nose&&c.b===bo){a++;if(c.m===bl.m&&c.p.distanceTo(p)<r)b++}
    if(a>=(big?CRU.max:CRU.limb[2])||b>=CRU.near)return false;J.c={m:bl.m,p,b:bo}}for(const l of L)l.in=inn(l,1.6);
  const dp=J.dep/R,z1=Math.min(far*R>=1.05*s?.32:.42,far*.36),z2=pn?CHN.z2:Math.min(far*.95,z1+dp*1.7),hm=Math.min(dp,(z2-z1)*CRU.k),zu=z2+CRU.gap*s/R;
  // other pieces below (joints, the next limb, a wheel, what a sliding panel rides over) stay as they are: the metal stops above them
  const gr=DM.bone.get(bl.m),fr=DM.free.get(gr),gap=CRU.gap*s/R,floor=new Float32Array(NN).fill(z2),mine=[],oth=[],ob=[];for(const l of L)if(l.in)(DM.bone.get(l.m)===gr?mine:oth).push(l);for(const l of B)if(inn(l,zu)&&!(pn&&l.m===T.H.root.userData.chk))oth.push(l);
  const sh=[null];if(fr&&fr.b&&fr.w.lengthSq()>1e-6){_crA.copy(fr.w).transformDirection(fr.b.matrixWorld).multiplyScalar(-fr.w.length()*fr.b.matrixWorld.getMaxScaleOnAxis()/R);for(const q of[.34,.67,1])sh.push([_crA.dot(X)*q,_crA.dot(Y)*q,_crA.dot(ax)*q])}
  for(const v of sh)yield* run(oth,()=>{if(Math.min(o[2],o[5],o[8])<zu)crGrid(o,(k,z,q)=>{if(z<zu)(ob[k]||(ob[k]=[])).push(z,q)})},1.42,zu,v);
  // floor: the depth from which nothing moves, z2 or where the metal comes near another piece (a joint or a mount it touches must keep touching it). Metal above moves,
  // but only up to CRU.k of its way down to there: so the outer plates still cave in when just the frame deep below them rests on something
  if(ob.length)yield* run(mine,()=>{if(Math.min(o[2],o[5],o[8])<z2)crGrid(o,(k,z,q)=>{const l=ob[k];if(!l||z>=floor[k])return;for(let i=0;i<l.length;i+=2)if(l[i+1]>z-.02){const f=l[i]-gap;floor[k]=Math.min(floor[k],f>q?q+(f-q)/CRU.k:Math.max(z,f))}})},1.42,z2);
  // 4. how deep each point of the sheet goes
  // (little on a forearm beside the elbow: the upper arm comes close there when the arm bends)
  const D=pn?pn.D:CRUMPLE[J.v],nv=D.v.length/3,H=new Float64Array(nv),Z=new Float64Array(nv),be=T.H.bn.el,el=be&&(gr===be[1]||gr===be[-1])?new V3().setFromMatrixPosition(gr.matrixWorld):null;
  if(!D.r){D.r=new Float64Array(nv);for(let i=0;i<D.f.length;i+=3)for(let k=0;k<3;k++){const a=D.f[i+k],b=D.f[i+(k+1)%3],l=Math.hypot(D.v[a*3]-D.v[b*3],D.v[a*3+1]-D.v[b*3+1])/1000;D.r[a]=Math.max(D.r[a],l);D.r[b]=Math.max(D.r[b],l)}}
  for(let i=0;i<nv;i++){const x=D.v[i*3]/1000,y=D.v[i*3+1]/1000,r=pn&&D.v[i*3+2]>=0?.12:D.r[i]*.8;let ok=9,fl=z2;for(let j=0;j<N;j++)for(let k=0;k<N;k++)if(floor[j*N+k]<fl&&Math.hypot(-1+(k+.5)*2/N-x,-1+(j+.5)*2/N-y)<r)fl=floor[j*N+k];Z[i]=fl;if(el){_crA.copy(at).addScaledVector(X,x*R).addScaledVector(Y,y*R);ok=Math.min(ok,Math.max(0,_crA.distanceTo(el)-CRU.elbow*s)*.5/R)}H[i]=Math.min(ok,pn?pn.h[i]:hm*D.v[i*3+2]/1000);if(H[i]<.012)H[i]=0}
  // gentle enough everywhere, also where the frame holds the metal up
  for(const[H1,sm]of[[H,pn?CHN.slope:CRU.slope],[Z,CRU.slope/CRU.k]])for(let q=0;q<40;q++){let c=0;for(let f=0;f<D.f.length;f+=3){const i=D.f[f],j=D.f[f+1],k=D.f[f+2],x=D.v[i*3]/1000,y=D.v[i*3+1]/1000,ax=D.v[j*3]/1000-x,ay=D.v[j*3+1]/1000-y,bx=D.v[k*3]/1000-x,by=D.v[k*3+1]/1000-y,d=ax*by-ay*bx,u=H1[j]-H1[i],v=H1[k]-H1[i],sl=Math.hypot(u*by-v*ay,v*ax-u*bx)/Math.abs(d);
      if(sl>sm*1.001){const w=sm/sl,l=Math.min(H1[i],H1[j],H1[k]);H1[i]=l+(H1[i]-l)*w;H1[j]=l+(H1[j]-l)*w;H1[k]=l+(H1[k]-l)*w;c=1}}if(!c)break}
  if(pn){chestFlat(D,H,Z);if(pn.soft)chestHalf(D,H,pn.on)}
  let top=0;for(let i=0;i<nv;i++)top=Math.max(top,Math.min(H[i],CRU.k*Z[i]));J.top=top*R;if(top*R<(J.no<CRU.try&&!pn?CRU.see:.012)*s)return false;DM.C.push(J.c);yield 1;
  // 5. cut and press
  const K=crSheet(D);K.H=H;K.Z=Z;K.k=CRU.k;K.z2=z2;K.S=pn&&chestHold(pn,H);for(const t of K.tris){const[a,b,c]=t.i;t.on=H[a]>1e-5||H[b]>1e-5||H[c]>1e-5;t.zm=Math.max(Z[a],Z[b],Z[c])}
  for(const l of mine){if(!crumpleShown(l.m,T.H.root)&&!(J.tw&&J.tw.has(l.m)))continue;yield* crumpleMesh(J,l,K)}
  return true}
// a sheet made ready once: its facets, which of them touch each cell of the grid, its outline
function crSheet(D){if(D.K)return D.K;const K=D.K={tris:[],hull:[],cell:[]},N=CRU.N,V=i=>[D.v[i*3]/1000,D.v[i*3+1]/1000];
  for(let i=0;i<D.f.length;i+=3){const a=D.f[i],b=D.f[i+1],c=D.f[i+2],A=V(a),B=V(b),C=V(c);K.tris.push({sh:D.k?.3:.25+1.1*((i*.618034/3)%1),/* scuffed more or less, each facet by itself */p:[A,B,C],i:[a,b,c],d:(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]),x0:Math.min(A[0],B[0],C[0]),x1:Math.max(A[0],B[0],C[0]),y0:Math.min(A[1],B[1],C[1]),y1:Math.max(A[1],B[1],C[1]),on:false,z:0,st:0})}
  for(let c=0;c<N*N;c++){const x=-1+(c%N)*2/N,y=-1+(c/N|0)*2/N,h=2/N;K.cell.push(K.tris.filter(t=>t.x1>=x&&t.x0<=x+h&&t.y1>=y&&t.y0<=y+h&&t.p.every((p,k)=>{const q=t.p[(k+1)%3],s=(u,v)=>(q[0]-p[0])*(v-p[1])-(q[1]-p[1])*(u-p[0]);return Math.max(s(x,y),s(x+h,y),s(x,y+h),s(x+h,y+h))>=0})))}
  const c=new Map();for(const t of K.tris)for(let k=0;k<3;k++){const a=t.i[k],b=t.i[(k+1)%3];if(c.has(b+'_'+a))c.delete(b+'_'+a);else c.set(a+'_'+b,[a,b])}for(const[a,b]of c.values())if(!D.k||D.v[a*3+2]===-3&&D.v[b*3+2]===-3)K.hull.push([...V(a),...V(b)]);return K}
// one mesh: triangles over the disc are cut along the folds, the pieces moved; the others stay exactly as they are
const crCut=(P,ax,ay,bx,by,keep)=>{const o=[],n=P.length,ux=(bx-ax)*keep,uy=(by-ay)*keep;let a=P[n-1],sa=ux*(a[1]-ay)-uy*(a[0]-ax);for(let i=0;i<n;i++){const b=P[i],sb=ux*(b[1]-ay)-uy*(b[0]-ax);
    if(sa>=0!==sb>=0){const t=sa/(sa-sb),q=[0,0,0,0,0,0];for(let k=0;k<6;k++)q[k]=a[k]+(b[k]-a[k])*t;o.push(q)}if(sb>=0)o.push(b);a=b;sa=sb}return o};
// How a point at x,y,z moves: as far as the sheet says there (crH), but never more than K.k of its way down to the floor (K.Z). Both are flat pieces, so a triangle that is cut
// where they change places follows the movement exactly, and layers that lie close behind each other can never change their order.
const crL=(H,t,x,y)=>{const[A,B,C]=t.p,u=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/t.d,v=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/t.d;return(1-u-v)*H[t.i[0]]+u*H[t.i[1]]+v*H[t.i[2]]},crH=(K,t,x,y)=>Math.max(0,crL(K.H,t,x,y));
const crSplit=(P,w,f)=>{const W=P.map(w);let lo=0,hi=0;for(const v of W){if(v<-2e-4)lo=1;else if(v>2e-4)hi=1}if(!lo||!hi){f(P,!hi);return}const A=[],B=[],n=P.length;let a=P[n-1],u=W[n-1];for(let i=0;i<n;i++){const b=P[i],v=W[i];if(u<0!==v<0){const t=u/(u-v),q=[0,0,0,0,0,0];for(let k=0;k<6;k++)q[k]=a[k]+(b[k]-a[k])*t;A.push(q);B.push(q)}(v<0?A:B).push(b);a=b;u=v}if(A.length>2)f(A,true);if(B.length>2)f(B,false)};
// the pieces, seven numbers a corner: place in the old triangle (3), way into the metal, share of the full depth, way sideways (2, only for the car front: 11f)
let CRO=new Float32Array(3e5),crn=0;
const crIn=(t,x,y)=>{const p=t.p;for(let k=0;k<3;k++){const a=p[k],b=p[k<2?k+1:0];if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0)return false}return true};
const crG=(K,t,x,y,z)=>t&&t.on?Math.min(crH(K,t,x,y),K.k*Math.max(0,crL(K.Z,t,x,y)-z)):0,crW=[],crW3=[0,0,0],crWs=[0,0,0,0,0,0];
// the way sideways of a point that goes in by h (11f)
const crSxy=[0,0];function crSl(K,t,x,y,h){crSxy[0]=crSxy[1]=0;if(K.S&&t&&h>0){const[A,B,C]=t.p,u=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/t.d,v=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/t.d,q=Math.min(1,h/Math.max(crH(K,t,x,y),1e-6)),[i,j,l]=t.i,w=1-u-v,S=K.S;crSxy[0]=q*(w*S[i*2]+u*S[j*2]+v*S[l*2]);crSxy[1]=q*(w*S[i*2+1]+u*S[j*2+1]+v*S[l*2+1])}}
function crOut(K,t,x,y,z,a,b,c,dp){const h=crG(K,t,x,y,z);
  crSl(K,t,x,y,h);const[sx,sy]=crSxy;
  if(crn+7>CRO.length){const q=new Float32Array(CRO.length*2);q.set(CRO);CRO=q}CRO[crn++]=a;CRO[crn++]=b;CRO[crn++]=c;CRO[crn++]=h;CRO[crn++]=t?h/dp*t.sh:0;CRO[crn++]=sx;CRO[crn++]=sy}
// the facet over a point (the one it is deepest inside of: a point on a fold belongs to one of the two, never to none); outside the sheet: null
const crAt=(L,x,y)=>{let b=null,m=-1e-6;for(const t of L){const p=t.p;let q=9;for(let k=0;k<3;k++){const a=p[k],c=p[k<2?k+1:0];q=Math.min(q,(c[0]-a[0])*(y-a[1])-(c[1]-a[1])*(x-a[0]))}if(q>m){m=q;b=t}}return b};
let crSt=0;
function* crumpleMesh(J,l,K){const m=l.m,g=m.geometry,A=g.attributes.position.array,I=g.index?g.index.array:null,e=l.d.elements,o=crT,[a,b]=crumpleTris(g),{cell,hull}=K,hitT=[],N=CRU.N,dp=J.dep/J.R,L=[],fr=m.material.userData.skin==='f',eps=(fr?4:1)*(J.net?CHN.eps:CRU.eps)*J.s/J.R,zm=K.z2,S=crBalls(g),ms=l.d.getMaxScaleOnAxis();let n=0;crn=0;
  const fan=(P,t)=>{for(let i=1;i+1<P.length;i++)for(const p of[P[0],P[i],P[i+1]])crOut(K,t,p[0],p[1],p[2],p[3],p[4],p[5],dp)},
    put=(P,t)=>{if(t&&t.on)crSplit(P,p=>p[2]-crL(K.Z,t,p[0],p[1]),(Q,up)=>up?crSplit(Q,p=>crH(K,t,p[0],p[1])+K.k*(p[2]-crL(K.Z,t,p[0],p[1])),V=>fan(V,t)):fan(Q,t));else fan(P,t)};
  const M=new THREE.Matrix4().copy(l.d).invert().elements;// the way into the metal, in the mesh's own space: its third column
  for(let q=a;q+2<b;q+=3){if((q%CRN===0||q===a)&&(crNear(S,q,e,ms),Math.hypot(crC[0],crC[1])-crC[3]>1||crC[2]-crC[3]>=zm||crC[2]+crC[3]<-.75)){q=crNext(q);continue}crTri(A,I,q,e,o);if(++n>1400){n=0;yield 1}const z0=Math.min(o[2],o[5],o[8]);if(z0>=zm)continue;const x0=Math.min(o[0],o[3],o[6]),x1=Math.max(o[0],o[3],o[6]),y0=Math.min(o[1],o[4],o[7]),y1=Math.max(o[1],o[4],o[7]);
    if(x0>=1||x1<=-1||y0>=1||y1<=-1||Math.max(o[2],o[5],o[8])<-.75)continue;
    const i0=Math.max(0,Math.floor((x0+1)*N/2)),i1=Math.min(N-1,Math.floor((x1+1)*N/2)),j0=Math.max(0,Math.floor((y0+1)*N/2)),j1=Math.min(N-1,Math.floor((y1+1)*N/2));L.length=0;crSt++;let mv=false,one=null;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)for(const t of cell[j*N+i])if(t.st!==crSt){t.st=crSt;if(x0>=t.x1||x1<=t.x0||y0>=t.y1||y1<=t.y0)continue;L.push(t);if(t.on&&z0<t.zm)mv=true}
    if(!mv)continue;n+=6;for(const t of L)if(crIn(t,o[0],o[1])&&crIn(t,o[3],o[4])&&crIn(t,o[6],o[7])){one=t;break}
    const c0=crn;
    // a small triangle is only cut when a fold through it, left out, would be missed by more than eps
    let flat=!one&&Math.max(x1-x0,y1-y0)<(K.S&&!fr&&b-a<2e4?.045:.2);if(flat){for(let k=0;k<3;k++){const t=crW[k]=crAt(L,o[k*3],o[k*3+1]);crW3[k]=crG(K,t,o[k*3],o[k*3+1],o[k*3+2])}
      for(let k=0;k<4&&flat;k++){const a=k<3?.5:1/3,b=k<3?0:1/3,i=k%3*3,j=(k+1)%3*3,l=(k+2)%3*3,x=a*(o[i]+o[j])+b*o[l],y=a*(o[i+1]+o[j+1])+b*o[l+1],z=a*(o[i+2]+o[j+2])+b*o[l+2];if(Math.abs(crG(K,crAt(L,x,y),x,y,z)-a*(crW3[i/3]+crW3[j/3])-b*crW3[l/3])>eps)flat=false}if(flat&&K.S){const W=crWs;for(let k=0;k<3;k++){crSl(K,crW[k],o[k*3],o[k*3+1],crW3[k]);W[k*2]=crSxy[0];W[k*2+1]=crSxy[1]}for(let k=0;k<4&&flat;k++){const a=k<3?.5:1/3,b=k<3?0:1/3,i=k%3,j=(k+1)%3,l=(k+2)%3,x=a*(o[i*3]+o[j*3])+b*o[l*3],y=a*(o[i*3+1]+o[j*3+1])+b*o[l*3+1],z=a*(o[i*3+2]+o[j*3+2])+b*o[l*3+2],t=crAt(L,x,y);crSl(K,t,x,y,crG(K,t,x,y,z));if(Math.hypot(crSxy[0]-a*(W[i*2]+W[j*2])-b*W[l*2],crSxy[1]-a*(W[i*2+1]+W[j*2+1])-b*W[l*2+1])>eps*2)flat=false}}
      if(!flat&&Math.max(x1-x0,y1-y0)<(K.S?.003:.012))flat=true}
    if(flat){for(let k=0;k<3;k++)crOut(K,crW[k],o[k*3],o[k*3+1],o[k*3+2],k===0?1:0,k===1?1:0,k===2?1:0,dp)}
    else if(one){if(one.on)put([[o[0],o[1],o[2],1,0,0],[o[3],o[4],o[5],0,1,0],[o[6],o[7],o[8],0,0,1]],one)}
    else{n+=40;const T=[[o[0],o[1],o[2],1,0,0],[o[3],o[4],o[5],0,1,0],[o[6],o[7],o[8],0,0,1]];
      for(const t of L){let P=T;for(let k=0;k<3&&P.length>2;k++){const c=t.p[k],d=t.p[(k+1)%3];P=crCut(P,c[0],c[1],d[0],d[1],1)}if(P.length>2)put(P,t)}
      let R=T;for(const h of hull){const Q=crCut(R,h[0],h[1],h[2],h[3],-1);if(Q.length>2)put(Q,null);R=crCut(R,h[0],h[1],h[2],h[3],1);if(R.length<3)break}}
    if(crn>c0)hitT.push(q,c0,crn)}/* a sliver that leaves no piece stays as it is */
  if(!hitT.length)return;yield 1;yield* crumplePut(J,m,g,I,a,b,hitT,M);yield 1}
const CR_AT=[['position',3],['normal',3],['color',3],['uv',2],['rim',1]];
// the new pieces go where the cut triangle was, the rest behind the last one: room is kept, so a panel hit again keeps its place on the graphics card
const crP=new Float64Array(9),crNr=new Float64Array(9),crCl=new Float64Array(9),crUv=new Float64Array(6),crRm=new Float64Array(3),crSrc=(X,z,q,o)=>{for(let i=0,k=q*z;i<z*3;i++)o[i]=X[k+i];return o};
function* crumplePut(J,m,g,I,a,b,hitT,M){const wx=M[8],wy=M[9],wz=M[10];const fresh=!m.userData.orig,S={},at=g.attributes;let add=0;for(let c=0;c<hitT.length;c+=3)add+=(hitT[c+2]-hitT[c+1])/7-3;const O=CRO;
  const n0=fresh?b-a:g.userData.n,need=n0+add;let pd=g.userData.pid;/* which plate a triangle belongs to (11d) */let G=g,lo=1e9,hi=-1,cap=at.position.count;const grow=fresh||need>cap;
  // the source as plain arrays (a fresh panel is unrolled: three points of its own for every triangle)
  if(grow){cap=need+Math.max(1200,Math.ceil(add*2/3)*3);G=new THREE.BufferGeometry();if(pd){const q=new Uint8Array(cap/3);q.set(pd.subarray(0,n0/3));G.userData.pid=pd=q}for(const[k,z]of CR_AT){const t=at[k];if(!t&&(k==='uv'||k==='rim'))continue;const d=new Float32Array(cap*z);
      if(!t)d.fill(1,0,n0*z);else{const s=t.array,f=t.normalized?1/(s instanceof Uint8Array?255:s instanceof Int8Array?127:s instanceof Uint16Array?65535:32767):1,zz=t.itemSize;if(fresh)for(let i=0;i<n0;i++){if((i&16383)===16383)yield 1;const v=(I?I[a+i]:a+i)*zz;for(let j=0;j<z;j++)d[i*z+j]=s[v+j]*f}else d.set(s.subarray(0,n0*z))}
      G.setAttribute(k,new THREE.BufferAttribute(d,z));yield 1}
    G.boundingSphere=g.boundingSphere.clone();if(fresh&&m.material.flatShading)bendNormals(G,null)}
  for(const[k]of CR_AT)S[k]=G.attributes[k]&&G.attributes[k].array;const P=S.position,Nn=S.normal,C=S.color,Uv=S.uv,Rm=S.rim;let w=n0,y=0;
  // (a panel that is being copied is shown only when it is done, so the work may rest in between; one changed in place is done in one go)
  for(let c=0;c<hitT.length;c+=3){if(grow&&(y+=hitT[c+2]-hitT[c+1])>9000){y=0;yield 1}const q=fresh?hitT[c]-a:hitT[c],p=crSrc(P,3,q,crP),nr=crSrc(Nn,3,q,crNr),cl=crSrc(C,3,q,crCl),uv=Uv&&crSrc(Uv,2,q,crUv),rm=Rm&&crSrc(Rm,1,q,crRm);if(hitT[c+2]===hitT[c+1])continue;
    let ax=p[3]-p[0],ay=p[4]-p[1],az=p[5]-p[2],bx=p[6]-p[0],by=p[7]-p[1],bz=p[8]-p[2],fx=ay*bz-az*by,fy=az*bx-ax*bz,fz=ax*by-ay*bx,fl=Math.hypot(fx,fy,fz)||1;const thin=fl<4e-4*Math.sqrt(Math.max(ax*ax+ay*ay+az*az,bx*bx+by*by+bz*bz)),tn=J.net?[0,0,0,1]:null;fx/=fl;fy/=fl;fz/=fl;
    for(let t=hitT[c+1];t<hitT[c+2];t+=21){const f=t===hitT[c+1],d=f?q:w;if(!f){w+=3;if(pd)pd[d/3]=pd[q/3]}if(d<lo)lo=d;if(d+2>hi)hi=d+2;
      for(let k=0;k<3;k++){const i=t+k*7,sx=O[i+5],sy=O[i+6],x=O[i],y=O[i+1],z=O[i+2],h=O[i+3],dk=O[i+4],v=(d+k)*3;for(let j=0;j<3;j++){P[v+j]=x*p[j]+y*p[3+j]+z*p[6+j]+h*(j?j>1?wz:wy:wx)+sx*M[j]+sy*M[4+j];Nn[v+j]=x*nr[j]+y*nr[3+j]+z*nr[6+j];const c0=x*cl[j]+y*cl[3+j]+z*cl[6+j];C[v+j]=dk>=0||Rm?c0*(1-CRU.tone*Math.abs(dk)):c0>1?c0:c0-dk*.6*(c0>.5?1:0)}
        if(Uv)for(let j=0;j<2;j++)Uv[(d+k)*2+j]=x*uv[j]+y*uv[2+j]+z*uv[4+j];if(Rm)Rm[d+k]=x*rm[0]+y*rm[1]+z*rm[2]}
      if(!J.net||!thin)crTurn(P,Nn,d*3,fx,fy,fz,J.net?CHN.turn[m.material.userData.skin==='c'?0:1]:CRU.turn,tn)/* not all the way: the folds stay but stand out less */}}
  // the balls of what was touched
  {const c=Math.ceil(G.attributes.position.count/CRN)*4,S0=crBalls(g);let S=S0;if(grow){S=new Float32Array(c);if(!fresh||a%CRN===0)S.set(S0.subarray(fresh?a/CRN*4:0,(fresh?a/CRN*4:0)+Math.min(c,Math.ceil(n0/CRN)*4)));else for(let k=0;k*CRN<need;k++)crBall(S,P,null,k,need)}
    let l=-1;for(let k=0;k<hitT.length;k+=3){const q=((fresh?hitT[k]-a:hitT[k])/CRN)|0;if(q!==l)crBall(S,P,null,l=q,need)}for(let k=n0/CRN|0;k*CRN<need;k++)crBall(S,P,null,k,need);G.userData.ch={A:P,v:0,S}}
  G.userData.n=need;P.fill(0,need*3);J.up+=(hi-lo+1)*4*(grow?14:12);
  if(!grow){for(const[k,z]of CR_AT)if(S[k])crUp(G.attributes[k],lo*z,(hi+1)*z);}
  else{if(fresh){m.userData.orig=g;const mt=m.material;if(mt&&!Array.isArray(mt)&&mt.clone){m.userData.origMat=mt;m.material=dentMat(mt)}}else g.dispose();m.geometry=G}
  G.userData.ch.v=G.attributes.position.version;
  if(J.tw&&J.tw.has(m))for(const c of J.tw.get(m)){c.geometry=m.geometry;c.material=m.material}}
function crUp(at,a,b){const r=at.updateRange;if(r.count>0){const e=Math.max(r.offset+r.count,b);r.offset=Math.min(r.offset,a);r.count=e-r.offset}else{r.offset=a;r.count=b-a}at.needsUpdate=true}
// the normals of the triangle at v turn along with its face (was f): curved metal stays smooth, folds stay sharp
// (s: the last turn; a needle-thin piece has no reliable face of its own and takes that one)
function crTurn(P,N,v,fx,fy,fz,u=1,s){const ax=P[v+3]-P[v],ay=P[v+4]-P[v+1],az=P[v+5]-P[v+2],bx=P[v+6]-P[v],by=P[v+7]-P[v+1],bz=P[v+8]-P[v+2];let gx=ay*bz-az*by,gy=az*bx-ax*bz,gz=ax*by-ay*bx;const l=Math.hypot(gx,gy,gz);
  let cx=0,cy=0,cz=0,c=1;if(l>1e-12){gx/=l;gy/=l;gz/=l;cx=fy*gz-fz*gy;cy=fz*gx-fx*gz;cz=fx*gy-fy*gx;c=fx*gx+fy*gy+fz*gz}if(s){const E=Math.sqrt(Math.max(ax*ax+ay*ay+az*az,bx*bx+by*by+bz*bz,(ax-bx)**2+(ay-by)**2+(az-bz)**2));if(l<4e-4*E||c<.2){[cx,cy,cz,c]=s}else{s[0]=cx;s[1]=cy;s[2]=cz;s[3]=c}}const k=c>-.99?1/(1+c):0;
  for(let i=v;i<v+9;i+=3){const x=N[i],y=N[i+1],z=N[i+2],d=(cx*x+cy*y+cz*z)*k,X=c*x+cy*z-cz*y+cx*d,Y=c*y+cz*x-cx*z+cy*d,Z=c*z+cx*y-cy*x+cz*d,q=1/(Math.hypot(X,Y,Z)||1);const nx=x+(X*q-x)*u,ny=y+(Y*q-y)*u,nz=z+(Z*q-z)*u,e=1/(Math.hypot(nx,ny,nz)||1);N[i]=nx*e;N[i+1]=ny*e;N[i+2]=nz*e}}
// the same for a whole panel whose points were moved from A0 (null: flat faces)
function bendNormals(G,A0){const P=G.attributes.position.array,at=G.attributes.normal,N=at.array;for(let v=0;v+8<P.length;v+=9){const S=A0||P,ax=S[v+3]-S[v],ay=S[v+4]-S[v+1],az=S[v+5]-S[v+2],bx=S[v+6]-S[v],by=S[v+7]-S[v+1],bz=S[v+8]-S[v+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z);if(l<1e-14)continue;x/=l;y/=l;z/=l;
    if(A0)crTurn(P,N,v,x,y,z);else for(let i=0;i<9;i+=3){N[v+i]=x;N[v+i+1]=y;N[v+i+2]=z}}upRange(at,0,P.length/3-1)}
