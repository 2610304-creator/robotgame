// ---------- rigid-body physics (Rapier) for props, debris, torn panels and shoved cars ----------
// Loaded from a CDN in the background; until it is ready (or if it fails) the simple hand-made motion is used.
const PHYS={ok:false,R:null,W:null,recs:[],tiles:new Map(),stat:new Map(),fig:new Map(),acc:0,t:0},PHYS_MAX=260;
const PG_S=(1<<16)|10,PG_D=(2<<16)|7,PG_F=(4<<16)|2,PG_H=(8<<16)|1;// halves of a cut robot: ground/walls and fighters only, never each other// static: hits dynamic · dynamic: hits all · fighters: push dynamic only
(function(){const urls=['https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js','https://unpkg.com/@dimforge/rapier3d-compat@0.14.0/rapier.es.js'];
  const go=i=>{if(i>=urls.length){console.warn('Rapier unavailable: simple physics');return}
    import(urls[i]).then(async m=>{const R=m.default||m;await R.init();PHYS.R=R;PHYS.W=new R.World({x:0,y:-30,z:0});PHYS.ok=true}).catch(()=>go(i+1))};
  try{go(0)}catch(e){}})();
const _pV=new V3(),_pQ=new Q4(),_pE=new THREE.Euler(),_pI=new THREE.Matrix4(),_pM=new THREE.Matrix4(),_pM0=new THREE.Matrix4(),_pB=new THREE.Box3(),_pOne=new V3(1,1,1);
// box around a group's meshes, in the group's own (unscaled) frame
function localBox(grp){grp.updateMatrixWorld(true);_pI.compose(grp.position,grp.quaternion,_pOne).invert();const B=new THREE.Box3();
  grp.traverse(o=>{if(!o.isMesh||!o.geometry)return;let v=o;while(v&&v!==grp){if(!v.visible)return;v=v.parent}const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();_pM.copy(_pI).multiply(o.matrixWorld);
    if(o.isInstancedMesh){o.getMatrixAt(0,_pM0);_pM.multiply(_pM0)}_pB.copy(g.boundingBox).applyMatrix4(_pM);B.union(_pB)});
  if(B.isEmpty())B.set(new V3(-.3,-.3,-.3),new V3(.3,.3,.3));return B}
function boxShape(B,kx=1,ky=1){const R=PHYS.R,c=B.getCenter(_pV),s=B.getSize(new V3()),m=kx<1?.2:.06;
  return R.ColliderDesc.cuboid(Math.max(m,s.x/2*kx),Math.max(.06,s.y/2*ky),Math.max(m,s.z/2*kx)).setTranslation(c.x,c.y,c.z)}
function physAdd(obj,kind,o){const R=PHYS.R,W=PHYS.W;
  if(PHYS.recs.length>=PHYS_MAX){const old=PHYS.recs.find(r=>r.temp&&!r.keep&&r.rb.isSleeping())||PHYS.recs.find(r=>r.temp&&Math.hypot(r.rb.linvel().x,r.rb.linvel().y,r.rb.linvel().z)<.5)||PHYS.recs.find(r=>r.temp);if(old){physDel(old);if(old.obj.t!==undefined)old.obj.t=Math.max(old.obj.t,old.retT||0)}}
  const bd=R.RigidBodyDesc.dynamic().setTranslation(o.p.x,o.p.y,o.p.z).setRotation({x:o.q.x,y:o.q.y,z:o.q.z,w:o.q.w}).setLinearDamping(o.ld??.12).setAngularDamping(o.ad??.5).setCcdEnabled(!!o.ccd);
  if(o.v)bd.setLinvel(o.v.x,o.v.y,o.v.z);if(o.w)bd.setAngvel({x:o.w.x,y:o.w.y,z:o.w.z});
  const rb=W.createRigidBody(bd);for(const s of o.shapes)W.createCollider(s.setCollisionGroups(o.grp||PG_D).setFriction(o.fr??.7).setRestitution(o.rs??.15),rb);
  const rec={rb,obj,kind,gm:o.gm||1,rad:o.rad||.8,temp:!!o.temp,sync:o.sync,dead:false,vmax:kind==='car'?9:kind==='prop'||(kind==='deb'&&o.gm<1)?11:16,vymax:kind==='prop'||(kind==='deb'&&o.gm<1)?6:kind==='car'?5:99};PHYS.recs.push(rec);PHYS.acc=1;// new body: make sure ground/walls exist before the next step
  obj.rb=rec;return rec}
// a piece whose rigid body was removed early falls to the ground before it sinks away
function dropRest(o,q,dt){const gy=groundAt(q.x,q.z,q.y+1);if(q.y>gy+.25){o.fy=(o.fy||0)-26*dt;q.y=Math.max(gy+.2,q.y+o.fy*dt);return true}o.fy=0;return false}
function physDel(rec){if(!rec||rec.dead)return;rec.dead=true;try{PHYS.W.removeRigidBody(rec.rb)}catch(e){}if(rec.obj.rb===rec)rec.obj.rb=null;const i=PHYS.recs.indexOf(rec);if(i>=0)PHYS.recs.splice(i,1);if(rec.onDel)rec.onDel()}
function physDropCol(c){const e=c&&PHYS.stat.get(c);if(e){try{PHYS.W.removeCollider(e.col,false)}catch(_){}PHYS.stat.delete(c)}}
// add Δv (and optional spin) to a body
function physKick(rec,vx,vy,vz,spin){const v=rec.rb.linvel();let nx=v.x+vx,ny=Math.min(v.y+vy,rec.vymax),nz=v.z+vz;const m=Math.hypot(nx,ny,nz);if(m>rec.vmax){const k=rec.vmax/m;nx*=k;ny*=k;nz*=k}rec.rb.setLinvel({x:nx,y:ny,z:nz},true);
  if(spin)rec.rb.setAngvel({x:(Math.random()-.5)*spin*1.4,y:(Math.random()-.5)*spin,z:(Math.random()-.5)*spin*1.4},true)}
// ground under the bodies: 16 m triangle-mesh tiles sampled from groundAt, built on demand
function physTile(ti,tj,lv,yRef){const T=16,N=16,x0=ti*T,z0=tj*T,v=new Float32Array((N+1)*(N+1)*3),ix=new Uint32Array(N*N*6);let k=0;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=x0+i*T/N,z=z0+j*T/N;v[k++]=x;v[k++]=groundAt(x,z,yRef);v[k++]=z}
  k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}
  return PHYS.W.createCollider(PHYS.R.ColliderDesc.trimesh(v,ix).setCollisionGroups(PG_S).setFriction(.85))}
function physStatic(c){const R=PHYS.R,y0=c.y0||0,top=c.h??1.8,hh=(top-y0)/2;if(!(hh>.02))return null;let d;
  if(c.r)d=R.ColliderDesc.cylinder(hh,c.r).setTranslation(c.cx,y0+hh,c.cz);
  else if(c.rb){_pE.set(0,Math.atan2(c.s,c.c),0);_pQ.setFromEuler(_pE);d=R.ColliderDesc.cuboid(c.hx,hh,c.hz).setTranslation(c.cx,y0+hh,c.cz).setRotation({x:_pQ.x,y:_pQ.y,z:_pQ.z,w:_pQ.w})}
  else d=R.ColliderDesc.cuboid((c.x1-c.x0)/2,hh,(c.z1-c.z0)/2).setTranslation((c.x0+c.x1)/2,y0+hh,(c.z0+c.z1)/2);
  return PHYS.W.createCollider(d.setCollisionGroups(PG_S).setFriction(.7))}
// keep ground tiles, buildings, walls and poles near the moving bodies; wake parked cars they run into
function physWorld(){const now=PHYS.t,T=16;
  for(const r of PHYS.recs){const t=r.rb.translation();if(!isFinite(t.x)){physDel(r);continue}const sl=r.rb.isSleeping(),v=r.rb.linvel(),sp=Math.hypot(v.x,v.y,v.z),rad=sl?1:6+Math.min(24,sp*.5);
    const g=groundAt(t.x,t.z,t.y+.4);if(t.y<g-1.5){r.rb.setTranslation({x:t.x,y:g+.6,z:t.z},true);r.rb.setLinvel({x:v.x*.5,y:0,z:v.z*.5},true)}// fell through the ground right under it
    const lv=Math.floor((t.y+1)/4);for(let i=Math.floor((t.x-rad)/T);i<=Math.floor((t.x+rad)/T);i++)for(let j=Math.floor((t.z-rad)/T);j<=Math.floor((t.z+rad)/T);j++){
      const key=i+','+j+','+lv;let e=PHYS.tiles.get(key);if(!e){e={col:physTile(i,j,lv,t.y+1)};PHYS.tiles.set(key,e)}e.u=now}
    if(sl)continue;
    if(sp>7&&r.kind!=='prop'&&r.kind!=='car')nearChunks(t.x,t.z,C=>{for(const c of C.cars)if(!c.dead&&!c.rb&&c.col&&Math.abs(c.x-t.x)<2.6&&Math.abs(c.z-t.z)<2.6&&Math.abs((c.y||0)+.8-t.y)<1.4)physCar(c)});
    nearCols(t.x,t.z,c=>{if(c.dyn||c.cam)return;const y0=c.y0||0,top=c.h??1.8;if(top<t.y-rad||y0>t.y+rad)return;
      const dx=c.r?Math.abs(t.x-c.cx)-c.r:c.rb?Math.abs(t.x-c.cx)-3:Math.max(c.x0-t.x,t.x-c.x1),dz=c.r?Math.abs(t.z-c.cz)-c.r:c.rb?Math.abs(t.z-c.cz)-3:Math.max(c.z0-t.z,t.z-c.z1);
      if(dx>rad||dz>rad)return;let e=PHYS.stat.get(c);if(!e){if(dx<.5&&dz<.5&&t.y>y0-.5&&t.y<top+.5)return;const col=physStatic(c);if(!col)return;e={col};PHYS.stat.set(c,e)}e.u=now})}
  for(const [k,e] of PHYS.tiles)if(now-e.u>4){PHYS.W.removeCollider(e.col,false);PHYS.tiles.delete(k)}
  for(const [c,e] of PHYS.stat)if(now-e.u>3){PHYS.W.removeCollider(e.col,false);PHYS.stat.delete(c)}}
// fighters are kinematic bodies: they shove everything, nothing shoves them
function physFighters(){const R=PHYS.R,W=PHYS.W;for(const F of FIGHTERS){const P=F.P,s=F.H.HSC,car=P.mode==='car',key=(car?'c':'r')+s;let e=PHYS.fig.get(F);
  if(!e||e.key!==key){if(e)W.removeRigidBody(e.rb);const rb=W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(P.pos.x,P.pos.y,P.pos.z));
    W.createCollider((car?R.ColliderDesc.cuboid(1.15*s,.8*s,2.45*s).setTranslation(0,.85*s,0):R.ColliderDesc.capsule(1.6*s,1.05*s).setTranslation(0,2.65*s,0)).setCollisionGroups(PG_F).setFriction(.4),rb);e={rb,key};PHYS.fig.set(F,e)}
  const on=F.H.root.visible&&P.hp>0&&isFinite(P.pos.x),tx=P.pos.x,ty=on?P.pos.y:-500,tz=P.pos.z,c=e.rb.translation();
  _pE.set(0,P.face,0);_pQ.setFromEuler(_pE);const q={x:_pQ.x,y:_pQ.y,z:_pQ.z,w:_pQ.w};
  if(Math.abs(c.x-tx)+Math.abs(c.y-ty)+Math.abs(c.z-tz)>12){e.rb.setTranslation({x:tx,y:ty,z:tz},true);e.rb.setRotation(q,true)}else{e.rb.setNextKinematicTranslation({x:tx,y:ty,z:tz});e.rb.setNextKinematicRotation(q)}}}
function physStep(dt){if(!PHYS.ok||!(dt>0))return;PHYS.fa=(PHYS.fa||0)+dt;if(PHYS.fa<1/60)return;const n=Math.min(3,Math.floor(PHYS.fa*60));PHYS.fa=Math.max(0,PHYS.fa-n/60);if(PHYS.fa>1/60)PHYS.fa=0;for(let i=0;i<n;i++)physStep1(1/60)}
function physStep1(dt){PHYS.t+=dt;physFighters();if((PHYS.acc+=dt)>.1){PHYS.acc=0;physWorld()}
  PHYS.W.timestep=dt;PHYS.W.step();
  for(const r of PHYS.recs.slice())if(!r.dead){if(r.kind!=='car'&&r.rb.isSleeping())continue;const v=r.rb.linvel(),m=Math.hypot(v.x,v.y,v.z);if(m>r.vmax||v.y>r.vymax){const k=Math.min(1,r.vmax/m);r.rb.setLinvel({x:v.x*k,y:Math.min(v.y*k,r.vymax),z:v.z*k},false)}
    const a=r.rb.angvel(),am=Math.hypot(a.x,a.y,a.z);if(am>10){const k=10/am;r.rb.setAngvel({x:a.x*k,y:a.y*k,z:a.z*k},false)}r.sync(r)}}
// parked car becomes a full rigid body: slides, spins, rolls over, stacks
function physCar(c){if(!PHYS.ok||c.rb||c.dead||!c.col)return null;const col=c.col,R=PHYS.R;physDropCol(col);col.dyn=true;
  if(!col.rb){col.rb=1;col.hx=1.05;col.hz=2.45;col.c=Math.cos(c.ry);col.s=Math.sin(c.ry);col.cx=c.x;col.cz=c.z}
  if(!c.q){_pE.set(0,c.ry,0);c.q=new Q4().setFromEuler(_pE)}MOVCARS.delete(c);let still=0;
  const rec=physAdd(c,'car',{p:{x:c.x,y:c.y||0,z:c.z},q:c.q,shapes:[R.ColliderDesc.cuboid(.9,.55,2.25).setTranslation(0,.8,0),R.ColliderDesc.cuboid(.78,.3,1.1).setTranslation(0,1.55,-.15)],ld:.25,ad:.7,fr:.75,rs:.08,ccd:true,gm:4,rad:2.6,
    sync(r){const rb=r.rb,t=rb.translation(),q=rb.rotation();c.x=t.x;c.y=t.y;c.z=t.z;c.q.set(q.x,q.y,q.z,q.w);_pV.set(0,0,1).applyQuaternion(c.q);c.ry=Math.atan2(_pV.x,_pV.z);
      const v=rb.linvel(),w=rb.angvel();c.vx=v.x;c.vz=v.z;col.cx=c.x;col.cz=c.z;col.c=Math.cos(c.ry);col.s=Math.sin(c.ry);col.y0=c.y-.2;col.h=c.y+1.6;
      _cp.set(c.x,c.y,c.z);if(c.m)c.m.compose(_cp,c.q,_cs);if(c.im&&!parkNear.has(c)){c.im.setMatrixAt(c.ci,c.m);c.im.instanceMatrix.needsUpdate=true}parkDirty=true;
      still=Math.hypot(v.x,v.y,v.z)+Math.hypot(w.x,w.y,w.z)<.15?still+1:0;if(c.dead||rb.isSleeping()||still>240)physDel(r)}});
  rec.onDel=()=>{col.dyn=false;c.vx=c.vz=0};return rec}
function physProp(p){const R=PHYS.R,cyl=p.ex[0]===p.ex[2]&&p.ex[1]!==p.ex[0];
  physAdd(p,'prop',{p:p.pos,q:p.q,v:p.vel,w:p.w,shapes:[(cyl?R.ColliderDesc.cylinder(p.ex[1],p.ex[0]):R.ColliderDesc.cuboid(p.ex[0],p.ex[1],p.ex[2])).setDensity(p.mass*.35)],gm:p.mass*.6,rad:p.r,ccd:p.ccd!==false,fr:.45,rs:.3,ld:.05,ad:.3,
    sync(r){const t=r.rb.translation(),q=r.rb.rotation();p.pos.set(t.x,t.y,t.z);p.q.set(q.x,q.y,q.z,q.w);p.m.position.copy(p.pos);p.m.quaternion.copy(p.q)}})}
function grpSync(grp){return r=>{const t=r.rb.translation(),q=r.rb.rotation();grp.position.set(t.x,t.y,t.z);grp.quaternion.set(q.x,q.y,q.z,q.w)}}
// broken street furniture (small) and felled trees / poles (big)
function physDeb(d,g,dx,dz,pow){if(!PHYS.ok)return d;try{const grp=d.grp,small=!!d.small,B=localBox(grp);grp.position.y+=.05;
  d.kind=g.kind;const sy=grpSync(grp),wt=.7+Math.min(1.1,pow*.02);
  const rec=physAdd(d,'deb',{p:grp.position,q:grp.quaternion,shapes:[boxShape(B,small?1:.55,1)],v:small?d.v:{x:dx*wt*B.max.y*.35,y:0,z:dz*wt*B.max.y*.35},w:small?d.ax.clone().multiplyScalar(d.w):d.ax.clone().multiplyScalar(wt),
    ccd:true,gm:small?.6:8,rad:small?.8:1.6,temp:true,ld:small?.08:.05,ad:small?.35:.7,fr:small?.5:.9,rs:small?.2:.08,sync:small?sy:r=>{sy(r);const v=r.rb.linvel(),o=r.pv||v,dv=Math.hypot(v.x-o.x,v.y-o.y,v.z-o.z);if(((r.pc=(r.pc||0)+1)%8)===1)r.pv={x:v.x,y:v.y,z:v.z};if(!d.shat&&d.t>.3&&dv>3.2&&Math.hypot(o.x,o.y,o.z)>3.5)shatterDeb(d,r)}});rec.retT=7;
  d.phys=true}catch(e){d.phys=false}return d}
// a felled tree or pole lands: dust and a thud (it stays in one piece)
let _mWood=null,_mMet=null,_gSpl=null;
function shatterDeb(d,rec){if(d.shat)return;d.shat=true;try{const t=rec.rb.translation(),wood=d.kind==='tree';puff(t.x,t.y+.4,t.z,8,5,1.4);shake=Math.max(shake,.15);if(wood)sfx.crack();else{clank(170,0,.1);clank(110,.05,.08)}}catch(e){}}
// armour panels torn off a robot
function physLoose(L){if(!PHYS.ok)return L;try{const rec=physAdd(L,'loose',{p:L.g.position,q:L.g.quaternion,shapes:[boxShape(localBox(L.g))],v:L.v,w:L.w,ccd:true,gm:.7,rad:.8,temp:true,rs:.3,fr:.6,sync:grpSync(L.g)});rec.retT=9;L.phys=true}catch(e){L.phys=false}return L}
function physStrike(cx,cy,cz,rad,dx,dz,pow,up){let n=0;for(const r of PHYS.recs){if(r.kind==='car')continue;const t=r.rb.translation(),ox=t.x-cx,oy=t.y-cy,oz=t.z-cz;if(Math.hypot(ox,oy,oz)>rad+r.rad)continue;
  const h=Math.hypot(ox,oz)||1,bx=dx*.6+ox/h*.4,bz=dz*.6+oz/h*.4;physKick(r,bx*pow/r.gm,up/r.gm,bz*pow/r.gm,12);if(r.kind==='prop'){burst(t.x,t.y,t.z,9,8);n++}}return n}
const chKey=(x,z)=>{const i=Math.floor((x+HALF)/CS),j=Math.floor((z+HALF)/CS);return i<0||j<0||i>=NCH||j>=NCH?-1:i*1024+j};
function newSink(key){const i=Math.floor(key/1024),j=key%1024;return{key,i,j,x0:-HALF+i*CS,z0:-HALF+j*CS,x1:-HALF+(i+1)*CS,z1:-HALF+(j+1)*CS,WI:{},GBS:{},cols:[],park:[],meshes:[]}}
function sinkAt(x,z){if(BUCKETS){const k=chKey(x,z);if(k<0)return null;let s=BUCKETS.get(k);if(!s)BUCKETS.set(k,s=newSink(k));return s}
  const s=SINK;return s&&x>=s.x0&&x<s.x1&&z>=s.z0&&z<s.z1?s:null}
function emitMesh(m,x,z){const s=sinkAt(x,z);if(s)s.meshes.push(m)}
function addCol(c){if(c.cx===undefined){c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2}const s=sinkAt(c.cx,c.cz);if(s){s.cols.push(c);if(CAPC)CAPC.col=c;if(BRKG&&s===BRKG.s)BRKG.col=c}}
// breakable groups (trees, poles, lamps): remember which instances and which collider belong to them
function brkBegin(kind,x,z,y,h){BRKG={s:sinkAt(x,z),kind,x,z,y,h,parts:[],col:null}}
function brkEnd(){const g=BRKG;BRKG=null;if(g&&g.s){(g.s.brk||(g.s.brk=[])).push(g);g.s=null}}
// long boxes are split so every piece is found by the 3x3 cell search
function colBox(x0,z0,x1,z1,h,y0=0,cam=false){const nx=Math.max(1,Math.ceil((x1-x0)/50)),nz=Math.max(1,Math.ceil((z1-z0)/50));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)addCol({x0:x0+(x1-x0)*i/nx,x1:x0+(x1-x0)*(i+1)/nx,z0:z0+(z1-z0)*j/nz,z1:z0+(z1-z0)*(j+1)/nz,h,y0,cam})}
function colCirc(x,z,r,h,y0=0){addCol({cx:x,cz:z,r,h,y0})}
const hash2=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
const hseed=(a,b,c=0)=>(Math.imul(a+7919,73856093)^Math.imul(b+104729,19349663)^Math.imul(c+31,83492791))|0;
const h01=(a,b,c=0)=>((hseed(a,b,c)>>>0)%100003)/100003;
function withSeed(s,fn){const o=seed;seed=s|0;try{return fn()}finally{seed=o}}

