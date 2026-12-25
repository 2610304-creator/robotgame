// ---------- fighters ----------
const GRAV=-70,SUBDT=1/120;
// body mass for collisions between fighters (relative; car form is heavier)
const MASS={speed:1,mixer:2.2,g1:1.3,g2:.8};
function massOf(F){const s=F.H.HSC0??F.H.HSC;return(MASS[F.type]??1)*s*s*(F.P.mode==='car'?1.35:1)}
// Enemy balance pass: 추고 is the player baseline. Each enemy is deliberately weaker
// because several enemies can attack the player together. atk = damage dealt multiplier;
// def = damage received multiplier (larger means the enemy takes more damage).
const STATS={
  speed:{name:'추고',role:'주인공 · 균형형',run:25.5,walk:12.75,jump:34,tf:1.25,carMax:54,boost:84,def:1,ucd:9,hp:950,atk:1},
  mixer:{name:'슬래브샷',role:'강화 적 · 중량 제압형',run:19.5,walk:9.75,jump:27,tf:1.65,carMax:35,boost:54,def:1.18,ucd:6,hp:700,atk:.52},
  g1:{noUlt:true,fight:'melee',name:'양산기 리무진',role:'근접 특화 · 방어형',run:21,walk:10.5,jump:28.5,tf:1.45,carMax:46,boost:65,def:1.22,ucd:10,hp:520,atk:.52},
  g2:{noUlt:true,fight:'melee',name:'양산기 미니',role:'근접 특화 · 돌격형',run:27,walk:13.5,jump:36,tf:1.05,carMax:43,boost:63,def:1.35,ucd:10,hp:400,atk:.43},
  g3:{noUlt:true,fight:'ranged',name:'양산기 미드',role:'원거리 특화 · 사격형',run:22.5,walk:11.25,jump:30.5,tf:1.3,carMax:46,boost:68,def:1.28,ucd:10,hp:470,atk:.48},
  g4:{noUlt:true,fight:'ranged',name:'양산기 컴팩트',role:'원거리 특화 · 견제형',run:24,walk:12,jump:32.5,tf:1.15,carMax:51,boost:75,def:1.32,ucd:10,hp:430,atk:.46},
  g5:{noUlt:true,fight:'melee',name:'양산기 그랜드',role:'근접 특화 · 중장갑형',run:19.5,walk:9.75,jump:27,tf:1.6,carMax:44,boost:63,def:1.20,ucd:10,hp:600,atk:.58}
};
const ATK_S=[{d:.36,a:.1,b:.2,arm:-1,r:1.8,pow:15,dmg:42},{d:.36,a:.1,b:.2,arm:1,r:1.8,pow:15,dmg:42},{d:.56,a:.2,b:.32,arm:-1,r:2.3,pow:26,dmg:78,down:1}];
const ATK_M=[{d:.46,a:.15,b:.28,arm:-1,r:2.0,pow:18,dmg:48},{d:.46,a:.15,b:.28,arm:1,r:2.0,pow:18,dmg:48},{d:.7,a:.28,b:.42,arm:-1,r:2.6,pow:30,dmg:88,down:1}];
const FIGHTERS=[];
function makeFighter(type){const H=makeHero(type);H.root.rotation.order='YXZ';
  const F={type,kit:type==='mixer'?'mixer':'speed',H,isPlayer:false,S:STATS[type],ATK:type==='mixer'?ATK_M:ATK_S,
    P:{pos:new V3(),vel:new V3(),vy:0,face:0,mode:'robot',K:1,state:'move',st:0,step:0,queued:false,hitDone:false,carSpd:0,turn:0,ph:0,wasAir:false,
       can:false,blade:false,fcd:0,fireT:0,side:1,ucd:0,rec:{1:0,'-1':0},bCd:0,hp:STATS[type].hp,lag:STATS[type].hp,inv:0,fall:0,conc:0,ca:0,shots:0,combo:0,comboT:0,hurtT:.3,ramCd:0},
    T:{},hyCur:H.HIP,prevK:1,inp:{x:0,z:0,mag:0,a:0,ah:false,b:0,j:0,t:0,s:0,boost:false},ai:{think:0,strafe:1,mode:'approach'}};
  const cr=makeCrust();
  F.crust=cr;FIGHTERS.push(F);return F}
function opponentsOf(F){
  if(G.squadBattle){
    if(F.isPlayer)return FIGHTERS.slice(1).filter(T=>T&&T.P.hp>0&&T.H.root.visible);
    return FIGHTERS[0]&&FIGHTERS[0].P.hp>0?[FIGHTERS[0]]:[];
  }
  const O=FIGHTERS[0]===F?FIGHTERS[1]:FIGHTERS[0];return O?[O]:[];
}
// on the floor and out of reach of a stomp: nothing can hit him, so somebody standing comes first
const flr=(T,F)=>(T.P.state==='down'||T.P.state==='getup')&&T.P.pos.distanceToSquared(F.P.pos)>(3.6*F.H.HSC)**2;
function nearestOpponent(F){const L=opponentsOf(F);if(!L.length)return F===FIGHTERS[0]?(FIGHTERS[1]||F):(FIGHTERS[0]||F);
  const D=T=>T.P.pos.distanceToSquared(F.P.pos)+(flr(T,F)?1600:0);let best=L[0],bd=D(best);for(let i=1;i<L.length;i++){const d=D(L[i]);if(d<bd){bd=d;best=L[i]}}return best}
// the player only locks onto enemies that are on screen; the lock sticks while that enemy stays in view
const NOTGT={type:'none',isPlayer:false,P:{pos:new V3(1e6,0,1e6),vel:new V3(),hp:0,state:'move',mode:'robot',K:1,fireT:0},H:{HSC:1,root:{visible:false}},S:{hp:1,def:1,atk:1}};
const _frus=new THREE.Frustum(),_frM=new THREE.Matrix4(),_frS=new THREE.Sphere(),_frV=new V3();let _frT=-1;
function inView(T){if(_frT!==time){_frT=time;camera.updateMatrixWorld();_frM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_frus.setFromProjectionMatrix(_frM)}
  const s=T.H.HSC;_frS.center.set(T.P.pos.x,T.P.pos.y+2.2*s,T.P.pos.z);_frS.radius=1.6*s;return _frus.intersectsSphere(_frS)&&camera.position.distanceTo(_frS.center)<90}
function playerTarget(F){const L=opponentsOf(F).filter(T=>T.P.hp>0&&T.H.root.visible),now=performance.now()/1000;
  const ok=T=>T&&L.includes(T)&&inView(T)&&T.P.pos.distanceTo(F.P.pos)<60;
  /* keep the lock between re-evaluations; re-pick when it dies/leaves view, every 1.2 s, or when the player starts a new attack */
  if(ok(F.tgt)&&!F.tgtForce&&now-(F.tgtT||0)<1.2)return F.tgt;F.tgtForce=false;F.tgtT=now;
  let best=null,bs=1e9;camera.getWorldDirection(_frV);for(const T of L){if(!inView(T))continue;const dx=T.P.pos.x-F.P.pos.x,dz=T.P.pos.z-F.P.pos.z,d=Math.hypot(dx,dz);if(d>60)continue;
    const off=1-(dx*_frV.x+dz*_frV.z)/(d*Math.hypot(_frV.x,_frV.z)||1);let sc=d+off*25;
    const Q=T.P,hitMe=now-(Q.atkPlT||-9)<2.2,winding=/^atk|^dash/.test(Q.state||'')&&d<9;
    if(hitMe)sc-=22;else if(winding)sc-=12;                     /* enemies attacking me come first */
    const hb=Q.hitByPl||0,age=now-(Q.hitByPlT||-9);if(age<3)sc+=Math.min(4,hb)*2.5*(1-age/3); /* spread hits: recently-beaten enemy loses priority */
    if(flr(T,F))sc+=18;
    if(T===F.tgt)sc-=3;                                          /* small hysteresis vs jitter */
    if(sc<bs){bs=sc;best=T}}
  F.tgt=best;return best||NOTGT}
const opp=F=>F.isPlayer&&started&&!G.free&&!CB.mov?playerTarget(F):nearestOpponent(F);
const fwd=F=>new V3(Math.sin(F.P.face),0,Math.cos(F.P.face));
let shake=0,hitstop=0,slowmo=1;
function strike(cx,cy,cz,rad,dx,dz,pow,up){let n=0;if(PHYS.ok)n+=physStrike(cx,cy,cz,rad,dx,dz,pow,up);for(const p of props){if(p.rb)continue;const ox=p.pos.x-cx,oy=p.pos.y-cy,oz=p.pos.z-cz,d=Math.hypot(ox,oy,oz);if(d>rad+p.r)continue;
    const h=Math.hypot(ox,oz)||1,bx=dx*.6+ox/h*.4,bz=dz*.6+oz/h*.4;p.vel.x+=bx*pow/p.mass;p.vel.z+=bz*pow/p.mass;p.vel.y+=up/p.mass;
    p.w.set((Math.random()-.5)*14,(Math.random()-.5)*10,(Math.random()-.5)*14);burst(p.pos.x,p.pos.y,p.pos.z,9,8);n++}
  if(rad>.3){n+=breakNear(cx,cy,cz,rad,dx,dz,pow);n+=pushCarsNear(cx,cy,cz,rad,dx,dz,pow)}
  return n}
// hurt volume: an upright capsule (lower and wider as a vehicle)
function hitTest(T,x,y,z,r){const P=T.P,s=T.H.HSC,car=P.K<.5,h=(car?2.2:4.6*(T.H.RSC||1))*s,rad=(car?1.5:1.0)*s;
  if(P.fall>.6&&!car){if(y<P.pos.y-.5||y>P.pos.y+1.6*s)return false;const f=fwd(T),dx=x-(P.pos.x-f.x*2*s),dz=z-(P.pos.z-f.z*2*s);return dx*dx+dz*dz<(r+2.4*s)**2}
  if(y<P.pos.y-.5||y>P.pos.y+h+.5)return false;const dx=x-P.pos.x,dz=z-P.pos.z;return dx*dx+dz*dz<(r+rad)**2}
const LOOSE=[],_dkV=new V3(),_dkP=new V3(),_dkM=new THREE.Matrix4();
const SEDAN_DET=new Set([5,6,8,10,11,14,15,16,18,20,21,24]),SEDAN_PAIR={8:9,18:19};
function meshArea(m){const g=m.geometry,P=g.attributes&&g.attributes.position;let a=0;
  if(P&&P.array){const A=P.array,I=g.index?(g.index.array||g.index):null,n=I?I.length:P.count;for(let q=0;q+2<n;q+=3){const i=(I?I[q]:q)*3,j=(I?I[q+1]:q+1)*3,k=(I?I[q+2]:q+2)*3,
    ux=A[j]-A[i],uy=A[j+1]-A[i+1],uz=A[j+2]-A[i+2],vx=A[k]-A[i],vy=A[k+1]-A[i+1],vz=A[k+2]-A[i+2];a+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2}}
  else if(g.tris)for(const t of g.tris){const[A,B,C]=t;const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];a+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2}
  const sc=m.scale;return a*Math.abs(sc.x*sc.y*sc.z)**(2/3)}
// the damage map of every robot is built ahead (warm-up, start of a fight: one robot per frame), never on the first hit or death
function dmgWarm(L){const q=L.filter(F=>F&&!F.H.DM),run=()=>{const F=q.shift();if(!F)return;try{dmgInit(F)}catch(e){}if(q.length)requestAnimationFrame(run)};if(q.length)requestAnimationFrame(run)}
function dmgInit(T){const H=T.H;if(H.DM)return H.DM;const area=new Map(),pm=[];
  H.parts.forEach(p=>{const ms=[];p.g.traverse(o=>{if(o.isMesh&&!o.userData.keep&&o.material&&!Array.isArray(o.material)){ms.push(o);area.set(o.material,(area.get(o.material)||0)+meshArea(o))}});pm.push(ms)});
  let paint=null,best=0;for(const[m,a]of area)if(a>best){best=a;paint=m}
  const riders=new Set();for(const p of H.parts)if(p.rig&&p.rig.part)riders.add(p.rig.part);
  const sedan=!H.MIX&&H.parts.length>=25,P=[];
  H.parts.forEach((p,i)=>{if(p.rig||riders.has(p)||p.skip)return;const ms=pm[i];if(!ms.length)return;let a=0;for(const m of ms)a+=meshArea(m);if(a<.04)return;
    const c=new V3();let n=0;for(const m of ms){const g=m.geometry;if(!g.boundingSphere&&g.computeBoundingSphere)g.computeBoundingSphere();const bs=g.boundingSphere;if(bs){c.add(bs.center.clone().applyMatrix4(m.matrix));n++}}if(n)c.multiplyScalar(1/n);
    P.push({p,i,ms,c,det:true,pair:sedan&&SEDAN_PAIR[i]!=null?H.parts[SEDAN_PAIR[i]]:null,dmg:0,dents:0})});
  return H.DM={P,lost:0}}
// crumpled armour: on the first hit a panel is tessellated (so a dent is a local bowl, not a whole face pulled in),
// then every hit presses a smooth bowl, throws up a lip around it, adds sharp creases and darkens the bent metal
function tessellate(g,maxEdge,cap){const P=g.attributes.position.array,ix=g.index?g.index.array:null;let A;
  if(ix){A=new Float32Array(ix.length*3);for(let i=0,w=0;i<ix.length;i++){const o=ix[i]*3;A[w++]=P[o];A[w++]=P[o+1];A[w++]=P[o+2]}}else A=new Float32Array(P);
  for(let pass=0;pass<5;pass++){const n=A.length/9;if(n*4>cap)break;let lo=0;
    for(let o=0;o<A.length;o+=9)for(const[a,b]of[[0,3],[3,6],[6,0]]){const L=(A[o+a]-A[o+b])**2+(A[o+a+1]-A[o+b+1])**2+(A[o+a+2]-A[o+b+2])**2;if(L>lo)lo=L}
    if(Math.sqrt(lo)<maxEdge)break;
    const B=new Float32Array(A.length*4);let w=0;const put=(x,y,z)=>{B[w++]=x;B[w++]=y;B[w++]=z};
    for(let o=0;o<A.length;o+=9){const ax=A[o],ay=A[o+1],az=A[o+2],bx=A[o+3],by=A[o+4],bz=A[o+5],cx=A[o+6],cy=A[o+7],cz=A[o+8],
        px=(ax+bx)/2,py=(ay+by)/2,pz=(az+bz)/2,qx=(bx+cx)/2,qy=(by+cy)/2,qz=(bz+cz)/2,rx=(cx+ax)/2,ry=(cy+ay)/2,rz=(cz+az)/2;
      put(ax,ay,az);put(px,py,pz);put(rx,ry,rz); put(px,py,pz);put(bx,by,bz);put(qx,qy,qz); put(rx,ry,rz);put(qx,qy,qz);put(cx,cy,cz); put(px,py,pz);put(qx,qy,qz);put(rx,ry,rz)}
    A=B}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(A,3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(A.length),3));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(A.length).fill(1),3));
  if(!g.boundingSphere)g.computeBoundingSphere();G.boundingSphere=g.boundingSphere.clone();return G}
// only the touched stretch of a vertex buffer goes to the graphics card (what is still waiting there is kept)
function upRange(at,lo,hi){const r=at.updateRange,a=lo*3,b=(hi+1)*3;if(r.count>0){const e=Math.max(r.offset+r.count,b);r.offset=Math.min(r.offset,a);r.count=e-r.offset}else{r.offset=a;r.count=b-a}at.needsUpdate=true}
// smooth shading across coincident vertices (groups found once per panel, so each dent stays cheap); both jobs pause every few thousand points
function* vertGroups(G){if(G.userData.grp)return;const A=G.attributes.position.array,n=A.length/3,gi=new Int32Array(n),C=new Int32Array(n*3);let sz=256,c=0;while(sz<n*2)sz*=2;const H=new Int32Array(sz).fill(-1);
  for(let v=0;v<n;v++){const q=v*3,x=C[q]=Math.round(A[q]*500),y=C[q+1]=Math.round(A[q+1]*500),z=C[q+2]=Math.round(A[q+2]*500);let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);h=(h^h>>>15)&sz-1;
    for(;;){const r=H[h];if(r<0){H[h]=v;gi[v]=c++;break}const o=r*3;if(C[o]===x&&C[o+1]===y&&C[o+2]===z){gi[v]=gi[r];break}h=h+1&sz-1}
    if((v&4095)===4095)yield 1}
  G.userData.grp=gi;G.userData.ng=c}
const _fn=new Float32Array(3);
function* smoothJob(G,D){yield* vertGroups(G);const A=G.attributes.position.array,Na=G.attributes.normal,N=Na.array,n=A.length/3,gi=G.userData.grp,S=new Float32Array(G.userData.ng*3);let lo=n,hi=-1;/* D: the groups to do again, null = all */
  for(let v=0;v<n;v+=3){if(D&&!(D[gi[v]]|D[gi[v+1]]|D[gi[v+2]]))continue;const q=v*3,bx=A[q+3],by=A[q+4],bz=A[q+5],cx=A[q+6]-bx,cy=A[q+7]-by,cz=A[q+8]-bz,ax=A[q]-bx,ay=A[q+1]-by,az=A[q+2]-bz;
    _fn[0]=cy*az-cz*ay;_fn[1]=cz*ax-cx*az;_fn[2]=cx*ay-cy*ax;const l=1/(Math.sqrt(_fn[0]*_fn[0]+_fn[1]*_fn[1]+_fn[2]*_fn[2])||1);_fn[0]*=l;_fn[1]*=l;_fn[2]*=l;
    for(let k=0;k<3;k++){const g=gi[v+k];if(D&&!D[g])continue;const w=q+k*3,o=g*3;S[o]+=N[w]=_fn[0];S[o+1]+=N[w+1]=_fn[1];S[o+2]+=N[w+2]=_fn[2]}
    if(v%6144===6141)yield 1}
  for(let v=0;v<n;v++){const e=gi[v];if(D&&!D[e])continue;if(v<lo)lo=v;hi=v;const g=e*3,q=v*3,l=Math.sqrt(S[g]*S[g]+S[g+1]*S[g+1]+S[g+2]*S[g+2])||1,x=S[g]/l,y=S[g+1]/l,z=S[g+2]/l;if(N[q]*x+N[q+1]*y+N[q+2]*z>.7){N[q]=x;N[q+1]=y;N[q+2]=z}
    if((v&8191)===8191)yield 1}
  if(hi>=0)upRange(Na,lo,hi);return (hi-lo+1)*12}
function smoothNormals(G){const J=smoothJob(G,null);while(!J.next().done);}
const _dh=(x,y,z,s)=>{const h=Math.sin(Math.round(x*997)*12.9898+Math.round(y*997)*78.233+Math.round(z*997)*37.719+s*13.7)*43758.5453;return h-Math.floor(h)-.5};
// the vertex-coloured copy a dented panel is drawn with: one per material, shared, made at load (see scorchPrep), never disposed
const VCM=new Map();
function dentMat(m){let c=VCM.get(m);if(!c){c=m.clone();c.vertexColors=true;c.flatShading=false;redetail(c);c.userData.shared=1;VCM.set(m,c)}return c}
// a hit only notes its dents (place, direction and depth in the panel's own space); they are pressed in small slices over the next few frames,
// nearest panel first, so neither a hit nor the last blow holds up a frame
var DENTQ=[];
function dentMesh(T,m,hit,dir,depth,seed){const P=m.geometry.attributes&&m.geometry.attributes.position;if(!P||!P.array||m.geometry.index&&!m.geometry.index.array)return;
  const isc=1/(m.matrixWorld.getMaxScaleOnAxis()||1);_dkM.copy(m.matrixWorld).invert();const J={T,m,isc,h:hit.clone().applyMatrix4(_dkM),d:dir.clone().transformDirection(_dkM),dep:depth*isc*1.2,seed,up:0,tw:null};J.it=dentJob(J);DENTQ.push(J)}
function* dentJob(J){const{m,isc,seed,dep}=J,hl=J.h,dl=J.d,g=m.geometry,fresh=!m.userData.orig;let G=g;if(fresh){G=tessellate(g,.32*isc,1600);yield 1}
  yield* vertGroups(G);const A=G.attributes.position.array,Cc=G.attributes.color?G.attributes.color.array:null,gi=G.userData.grp,D=fresh?null:new Uint8Array(G.userData.ng);
  let nx=0,ny=0,nz=0,bd=1e9;for(let q=0;q<A.length;q+=3){const d=(A[q]-hl.x)**2+(A[q+1]-hl.y)**2+(A[q+2]-hl.z)**2;if(d<bd){bd=d;nx=A[q];ny=A[q+1];nz=A[q+2]}}
  yield 1;const R=.7*isc*(.8+seed*.4),R2=R*R;let lo=1e9,hi=-1,mv=0,nd=0;
  for(let q=0,v=0;q<A.length;q+=3,v++){const x=A[q],y=A[q+1],z=A[q+2],d2=(x-nx)**2+(y-ny)**2+(z-nz)**2;if(d2>=R2)continue;
    const bowl=(Math.cos(Math.sqrt(d2)/R*PI)+1)/2,cr=_dh(x*6,y*6,z*6,seed),cr2=_dh(x*17,y*17,z*17,seed+3),disp=dep*bowl*(1+.4*cr+.18*cr2),
      ex=dl.x*disp+cr2*.06*bowl*isc,ey=dl.y*disp+cr*.04*bowl*isc,ez=dl.z*disp-cr2*.06*bowl*isc;
    A[q]+=ex;A[q+1]+=ey;A[q+2]+=ez;mv=Math.max(mv,ex*ex+ey*ey+ez*ez);if(v<lo)lo=v;hi=v;if(D){const t=v-v%3;D[gi[t]]=D[gi[t+1]]=D[gi[t+2]]=1}
    if(Cc){const k=1-.4*bowl-(cr<-.3?.15*bowl:0);for(let j=0;j<3;j++)Cc[q+j]=Math.max(.28,Cc[q+j]*k)}
    if((++nd&1023)===0)yield 1}
  yield 1;const nb=yield* smoothJob(G,D);if(hi>=0){upRange(G.attributes.position,lo,hi);if(Cc)upRange(G.attributes.color,lo,hi)}
  G.boundingSphere.radius+=Math.sqrt(mv);J.up=fresh?A.length*12:nb+(hi>=0?(hi-lo+1)*24:0);
  if(fresh){m.userData.orig=g;m.geometry=G;const mat=m.material;if(mat&&!Array.isArray(mat)&&mat.clone){m.userData.origMat=mat;m.material=dentMat(mat)}
    if(J.tw)for(const c of J.tw){c.geometry=G;c.material=m.material}}}
function dentStep(){if(!DENTQ.length)return;const t=performance.now(),ms=DENTQ.length>150?4:2;let up=0;while(DENTQ.length){const J=DENTQ[0];if(J.it.next().done){DENTQ.shift();up+=J.up;if(up>5e5)break}if(performance.now()-t>ms)break}}
function dentFlush(f){for(let i=0;i<DENTQ.length;){const J=DENTQ[i];if(f(J)){while(!J.it.next().done);DENTQ.splice(i,1)}else i++}}
// a flying copy of a mesh; a dent still on its way reaches the copy too
function meshCopy(o){const c=new THREE.Mesh(o.geometry,o.material);c.castShadow=true;for(const J of DENTQ)if(J.m===o)(J.tw||(J.tw=[])).push(c);return c}
function tearOff(T,e,dir){const list=[e.p];if(e.pair)list.push(e.pair);
  for(const p of list){if(p.lost)continue;p.g.updateMatrixWorld(true);const H0=new THREE.Group();p.g.matrixWorld.decompose(H0.position,H0.quaternion,H0.scale);
    p.g.traverse(o=>{if(!o.isMesh||!o.visible)return;const c=meshCopy(o);_dkM.copy(p.g.matrixWorld).invert().multiply(o.matrixWorld);_dkM.decompose(c.position,c.quaternion,c.scale);H0.add(c)});
    scene.add(H0);p.g.visible=false;p.lost=true;const v=new V3(dir.x*(6+Math.random()*5)+(Math.random()-.5)*4,6+Math.random()*5,dir.z*(6+Math.random()*5)+(Math.random()-.5)*4);
    {const w=new V3((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9),isWheel=T.H.wheels&&T.H.wheels.some(q=>q.w&&q.w.g===p.g);
     dropPart(H0,v,w)}}
  T.H.DM.lost++;const q=e.p.g.getWorldPosition(new V3());burst(q.x,q.y,q.z,22,12,1.2);puff(q.x,q.y,q.z,6,4,.8);try{clank(150,0,.2);clank(95,.04,.18)}catch(_){}}
function panelHit(T,dmg,dir,hx,hy,hz){if(!(dmg>0)||hx===undefined)return;const DM=dmgInit(T),s=T.H.HSC;T.H.root.updateMatrixWorld(true);const hit=new V3(hx,hy,hz);
  const C=[];for(const e of DM.P){if(e.p.lost)continue;const w=e.c.clone().applyMatrix4(e.p.g.matrixWorld),d=w.distanceTo(hit);if(d<2.6*s)C.push([d,e])}C.sort((a,b)=>a[0]-b[0]);
  const pq=Math.pow(T.S.hpx||1,-.7);C.slice(0,3).forEach(([d,e],k)=>{const amt=dmg*(k?.5:1);e.dmg+=amt*pq;
    if(e.dents<16){e.dents++;const dep=Math.min(.45,.06+amt*.006)*s;for(const m of e.ms)dentMesh(T,m,hit,dir,dep,Math.random())}
    if(e.det&&DM.lost<60&&e.dmg>135&&(e.dmg>270||Math.random()<(e.dmg-135)/190+(amt*pq>=60?.2:0)))tearOff(T,e,dir)})}
function resetDamage(F){if(DENTQ.length)DENTQ=DENTQ.filter(J=>J.T!==F);limbReset(F);const DM=F.H.DM;if(!DM)return;for(const e of DM.P){e.dmg=0;e.dents=0;for(const m of e.ms){if(m.userData.orig){const c=m.geometry;m.geometry=m.userData.orig;m.userData.orig=null;c.dispose&&c.dispose()}if(m.userData.origMat){const c=m.material;m.material=m.userData.origMat;m.userData.origMat=null;if(!c.userData.shared)c.dispose&&c.dispose()}}
  for(const p of[e.p,e.pair])if(p&&p.lost){p.lost=false;p.g.visible=true}}DM.lost=0}
function updLoose(dt){for(let i=LOOSE.length-1;i>=0;i--){const L=LOOSE[i],q=L.g.position;L.t+=dt;
  if(L.phys){if(L.rb&&L.t>9)physDel(L.rb);if(!L.rb){if(!dropRest(L,q,dt)&&L.t>9)q.y-=dt*.35;if(L.t>12){scene.remove(L.g);LOOSE.splice(i,1)}}continue}
  if(L.t<9){L.v.y-=26*dt;q.addScaledVector(L.v,dt);const gy=groundAt(q.x,q.z,q.y+1)+L.r;if(q.y<gy){q.y=gy;if(L.v.y<-3){L.v.y*=-.32;try{clank(220+Math.random()*120,0,.06)}catch(_){}}else L.v.y=0;L.v.x*=.6;L.v.z*=.6;L.w.multiplyScalar(.55)}
    L.v.x*=Math.pow(.6,dt);L.v.z*=Math.pow(.6,dt);const a=L.w.length();if(a>.01){_dkV.copy(L.w).multiplyScalar(1/a);L.g.quaternion.premultiply(new Q4().setFromAxisAngle(_dkV,a*dt))}}
  else{q.y-=dt*.35;if(L.t>12){scene.remove(L.g);LOOSE.splice(i,1)}}}}
function damage(A,T,dmg,dir,kind,hx,hy,hz,react){const P=T.P;if(G.free||P.hp<=0||P.inv>0||G.state!=='fight'||((P.state==='down'||P.state==='getup')&&react!=='stomp'&&!(P.armLost>1&&P.legLost>1)))return false;
  if(kind==='block'){dmg*=.1;kind='chip';clank(260,0,.12);clank(180,.05,.08);burst(hx,hy,hz,10,9,.9)}
  // the player is the wrecking ball: enemy hits hurt less and rarely floor or stun you
  const toPl=T.isPlayer&&!A.isPlayer,_nw=performance.now()/1000;if(A.isPlayer&&!T.isPlayer){const Q=T.P,a=_nw-(Q.hitByPlT||-9);Q.hitByPl=(a<3?(Q.hitByPl||0)*(1-a/3):0)+1;Q.hitByPlT=_nw}if(toPl){A.P.atkPlT=_nw;dmg*=.4;if(kind==='down'&&react!=='cleave')kind=Math.random()<.08?"down":"heavy"}
  if(P.psT>time)dmg*=.5;dmg=Math.round(dmg*T.S.def*(A.S?A.S.atk:1));P.hp=Math.max(0,P.hp-dmg);
  // super charges from damage dealt (not from the super itself)
  if(kind!=='chip')try{panelHit(T,dmg,dir,hx,hy,hz);const sc=T.H.HSC,hp=new V3(hx,hy,hz);limbHit(A,T,hp,dir,dmg,{low:hy<P.pos.y+1.4*sc,blade:!!(A.H&&A.H.BLD&&A.H.BLD.c>.8),force:react==='cleave'});if(kind!=='light'&&T.P.mode==='robot')chips(T,hx,hy,hz,dir,kind==='down'?4:2)}catch(e){}A.P.combo=A.P.comboT>0?A.P.combo+1:1;A.P.comboT=1.3;
  try{const amt=kind==='chip'?14:dmg;sparkHit(hx??P.pos.x,hy??P.pos.y+2*T.H.HSC,hz??P.pos.z,dir,amt)}catch(e){}
  if(P.hp<=0&&!P.exploded&&!(P.deathT>0))P.deathT=.5;
  if(react==='stomp'&&(P.state==='down'||P.state==='getup')){P.state='down';P.st=Math.min(P.st,.4);P.vy=Math.min(P.vy,0);balStomp(A,T);return true}
  if(kind==='conc'&&P.state!=='stun'&&!(P.conc>0)){if(time<(P.concT||0))kind='heavy';else P.concT=time+(toPl?3:7)}// just freed from the concrete: the next rounds only stagger, nobody is frozen for good
  balHit(A,T,kind);
  const armor=(P.psT>time&&kind!=='conc'||P.state==='atkT'||P.state==='atkG'||P.state==='ult'||P.state==='ultAtk'||(toPl&&(P.state==='atkH'||P.state==='atkS'||P.state==='atkA'||P.state==='dash')))&&P.hp>0;
  if(P.conc>0&&P.mode==='robot'&&kind!=='conc'&&kind!=='chip')breakCrust(T);
  if(P.mode==='car'&&kind==='conc'){P.conc=toPl?.9:3;P.carSpd=0;P.vel.set(0,0,0)}
  else if(P.mode==='car'){P.carSpd*=.3;P.vel.addScaledVector(dir,6)}
  else if(P.K<.95&&P.hp>0){P.vel.addScaledVector(dir,4)}
  else if(armor){}
  else if(P.hp<=0){P.state='down';P.st=0;P.vy=8;P.vel.copy(dir).multiplyScalar(14);P.faceTo=Math.atan2(-dir.x,-dir.z);P.spinV=0;P.conc=0;if(thrWanted(A,T,kind,react))thrStart(A,T,dir)}
  else if(kind==='chip'){P.vel.addScaledVector(dir,1.5)}
  else if(kind==='conc'&&P.state==='stun'){}
  else if(kind==='conc'){P.state='stun';P.st=0;P.conc=(toPl?1.3:3)-CBR.out;P.vel.set(0,0,0);P.can=false;P.blade=false;P.gun=false;if(T.isPlayer)$('bB').classList.remove('on2')}
  else if(kind==='down'||P.hp<=0){P.state='down';P.st=0;P.vy=8;P.vel.copy(dir).multiplyScalar(14);P.faceTo=Math.atan2(-dir.x,-dir.z);P.react=react||null;P.spinV=0;
    if(react==='launch'){P.vy=17;P.vel.multiplyScalar(.4)}else if(react==='crush'){P.vy=2;P.vel.multiplyScalar(.25)}else if(react==='sweep'){P.vy=6;P.vel.multiplyScalar(.3)}else if(react==='push'){P.vy=6;P.vel.multiplyScalar(1.5)}if(toPl){P.vel.multiplyScalar(.35);P.vy=Math.min(P.vy,4.5)}if(A.isPlayer&&!T.isPlayer)P.vel.multiplyScalar(1.3);if(P.legLost>1){P.vy=Math.min(P.vy,2.5);P.vel.multiplyScalar(.6)}if(thrWanted(A,T,kind,react))thrStart(A,T,dir)}
  else{const wasH=P.state==='hurt'&&P.st<P.hurtT,hT=(react==='body'?.5:react==='side'?.42:kind==='heavy'?.45:.3)*(toPl?.3:1);P.state='hurt';
    // repeated hits (gunfire) while already reeling: keep the same reaction going instead of restarting it and flipping sides every shot
    if(wasH){P.hurtT=Math.max(P.hurtT,P.st+hT*.6)}else{P.st=0;P.react=react||null;P.reactS=Math.random()<.5?-1:1;P.hurtT=hT}P.vel.copy(dir).multiplyScalar(kind==='heavy'?11:6);if(toPl){P.vel.multiplyScalar(.35)}if(A.isPlayer&&!T.isPlayer){P.vel.multiplyScalar(P.legLost>1?.8:2.1);P.kb=1}}
  if(!armor&&P.state!=='atkA')P.queued=false;
  const lt=kind==='light'||kind==='chip';burst(hx,hy,hz,lt?8:16,lt?8:12,lt?.9:1.3);sfx.hit();if(!lt)sfx.slam();
  if(kind!=='chip')hitstop=Math.max(hitstop,lt?.05:.09);shake=Math.max(shake,kind==='chip'?.08:lt?.18:.4);
  if(P.hp<=0&&!G.squadBattle)koEvent(T);return true}
// shields: a point inside either half-drum volume (guard mode only) is stopped by the shield
const _si=new THREE.Matrix4(),_sp=new V3();
function shieldHit(T,x,y,z){const P=T.P;if(P.state!=='guard'||(P.dfa||0)<.7)return false;
  for(const p of T.H.parts){if(!p.def)continue;_si.copy(p.g.matrixWorld).invert();_sp.set(x,y,z).applyMatrix4(_si);const sd=Math.sign(p.def.p.x);
    if(_sp.z>-2.05&&_sp.z<1.6&&Math.hypot(_sp.x,_sp.y)<1.25&&_sp.x*sd>-.2)return true}return false}
function segBlocked(T,a,b){for(let k=0;k<=10;k++){const t=k/10;if(shieldHit(T,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t))return true}return false}
function autoAim(F,range=7.5){const P=F.P,O=opp(F),dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,d=Math.hypot(dx,dz);
  if(d<range*F.H.HSC+2&&O.P.hp>0){P.face=Math.atan2(dx,dz);return}
  let best=null,bd=6.5;const f=fwd(F);for(const p of props){const ex=p.pos.x-P.pos.x,ez=p.pos.z-P.pos.z,e=Math.hypot(ex,ez);if(e<bd&&(ex*f.x+ez*f.z)/(e||1)>.2){bd=e;best=p}}
  if(best)P.face=Math.atan2(best.pos.x-P.pos.x,best.pos.z-P.pos.z)}
function steerFace(F){const i=F.inp,P=F.P,O=opp(F),dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z;
  if(!G.free&&O.P.hp>0&&Math.hypot(dx,dz)<16*F.H.HSC){P.face=Math.atan2(dx,dz);return}if(F.isPlayer&&i.mag>.3)P.face=Math.atan2(i.x,i.z);else autoAim(F)}
