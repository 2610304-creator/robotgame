// ---------- shots (red arm cannons) and concrete (mixer back cannon) ----------
const shotG=new THREE.CylinderGeometry(.08,.08,1.3,6),shotBig=new THREE.CylinderGeometry(.15,.15,1.9,8),
  shotM=new THREE.MeshBasicMaterial({color:0x9fe8ff}),shotMB=new THREE.MeshBasicMaterial({color:0xffc24a}),shots=[];
// real rounds: a dark metal slug with a brass base, a hot tracer streak behind it, and spent casings that bounce on the ground
const slugG=(()=>{const g=new THREE.CylinderGeometry(.055,.065,.32,8);g.translate(0,.06,0);return g})(),slugTipG=(()=>{const g=new THREE.ConeGeometry(.055,.14,8);g.translate(0,.29,0);return g})(),
  slugBigG=(()=>{const g=new THREE.CylinderGeometry(.09,.1,.5,10);g.translate(0,.1,0);return g})(),slugBigTipG=(()=>{const g=new THREE.ConeGeometry(.09,.22,10);g.translate(0,.46,0);return g})(),
  mSlug=std(0x4a4d52,.85,.35),mSlugTip=std(0xb5892f,.9,.3),
  tracerG=(()=>{const g=new THREE.CylinderGeometry(.05,.012,1,6,1,true);g.translate(0,-.5,0);return g})(),
  mTracer=new THREE.MeshBasicMaterial({color:0xffd060,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}),
  caseG=new THREE.CylinderGeometry(.045,.045,.2,8),mCase=std(0xc9a14a,.95,.28),casings=[];
function ejectCase(F,s,m,dir,big){if(casings.length>40){const o=casings.shift();scene.remove(o.m)}const c=new THREE.Mesh(caseG,mCase);c.castShadow=false;if(big)c.scale.setScalar(1.6);c.position.copy(m);
  const side=new V3(dir.z*s,0,-dir.x*s);scene.add(c);casings.push({m:c,v:new V3(side.x*(3+Math.random()*2)-dir.x*1.5,3+Math.random()*2.5,side.z*(3+Math.random()*2)-dir.z*1.5),w:new V3(Math.random()*20,Math.random()*20,Math.random()*20),t:2.5,gy:groundAt(m.x,m.z,m.y)})}
function updCasings(dt){for(let i=casings.length-1;i>=0;i--){const c=casings[i],m=c.m;c.t-=dt;c.v.y-=26*dt;m.position.addScaledVector(c.v,dt);m.rotation.x+=c.w.x*dt;m.rotation.z+=c.w.z*dt;
    if(m.position.y<c.gy+.05){m.position.y=c.gy+.05;c.v.y=Math.abs(c.v.y)>1.2?-c.v.y*.35:0;c.v.x*=.55;c.v.z*=.55;c.w.multiplyScalar(.5);if(Math.abs(c.v.y)>1)try{tone(2600+Math.random()*900,.03,'triangle',.012,2000)}catch(e){}}
    if(c.t<=0){scene.remove(m);casings.splice(i,1)}}}
function aimPitch(F){return F.isPlayer&&started?clamp(-(camPitchV-.28)*1.35,-.8,1.0):0}
function gunAim(F,m){const O=opp(F),P=F.P,dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,d=Math.hypot(dx,dz),f=P.aimW>.5&&gunFoe(F)?new V3(dx/(d||1),0,dz/(d||1)):fwd(F);/* guns up: the arms are on the target whichever way the legs go */
  if(F.isPlayer&&(G.free||O.P.hp<=0||d>60||(dx*f.x+dz*f.z)/(d||1)<.5)){const a=aimPitch(F);return new V3(f.x*Math.cos(a),Math.sin(a),f.z*Math.cos(a)).normalize()}
  if(!G.free&&O.P.hp>0&&d<60&&(dx*f.x+dz*f.z)/(d||1)>.5)return new V3(O.P.pos.x-m.x,O.P.pos.y+(O.P.K<.5?1.1:2.6)*O.H.HSC-m.y,O.P.pos.z-m.z).normalize();
  let best=null,bd=45;for(const p of props){const ex=p.pos.x-P.pos.x,ez=p.pos.z-P.pos.z,e=Math.hypot(ex,ez);if(e<bd&&e>1&&(ex*f.x+ez*f.z)/e>.55){bd=e;best=p}}
  if(best)return new V3(best.pos.x-m.x,best.pos.y-m.y,best.pos.z-m.z).normalize();{const t=worldTarget(P.pos.x,P.pos.z,f.x,f.z,60);if(t)return new V3(t.x-m.x,t.y-m.y,t.z-m.z).normalize()}return new V3(f.x,-.045,f.z).normalize()}
function faceOpp(F,k=.5){const O=opp(F),P=F.P;if((G.free||O.P.hp<=0||O.P.pos.distanceTo(P.pos)>50)&&F.isPlayer){if(F.inp.mag>.3)P.face=Math.atan2(F.inp.x,F.inp.z);return}P.face=lerpAng(P.face,Math.atan2(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z),k)}
function fire(F,s,big,dmg){const LB=F.H.LB;if(LB){if(LB['arm'+s]&&LB['arm'+s].cut)s=-s;if(LB['arm'+s]&&LB['arm'+s].cut)return}const H=F.H;H.root.updateMatrixWorld(true);const m=H.bn.el[s].localToWorld(new V3(0,H.CN&&H.CN[s]&&H.CN[s].userData.gun?H.CN[s].userData.muz||CNG.muz:-1.3,0)),dir=gunAim(F,m);
  if(big){dir.x+=(Math.random()-.5)*.07;dir.y+=(Math.random()-.5)*.03;dir.z+=(Math.random()-.5)*.07;dir.normalize()}
  const spd=big?110:100,wall=rayDist(m,dir,110),gr=dir.y<0?m.y/-dir.y:1e9,dist=Math.min(wall,gr,110);
  const g=new THREE.Group();g.add(new THREE.Mesh(big?slugBigG:slugG,mSlug));g.add(new THREE.Mesh(big?slugBigTipG:slugTipG,mSlugTip));
  const tr=new THREE.Mesh(tracerG,mTracer);tr.scale.set(big?1.8:1.3,.01,big?1.8:1.3);g.add(tr);if(glowTex){const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb840,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));gl.scale.setScalar(big?1.3:.9);g.add(gl)}g.scale.setScalar(1.6);
  g.position.copy(m);g.quaternion.setFromUnitVectors(new V3(0,1,0),dir);scene.add(g);
  // muzzle: bright flash, a short cone of sparks, a wisp of smoke, and a casing kicked out to the side
  try{fireFx(m.x+dir.x*.4,m.y+dir.y*.4,m.z+dir.z*.4,big?1.6:1.0,0);sparks2(m.x,m.y,m.z,dir.x,dir.y,dir.z,big?14:7,14,.35);exSprite(m.x,m.y,m.z,dir.x*2,1.2,dir.z*2,big?1.4:.9,.9+Math.random()*.4,true);ejectCase(F,s,m,dir,big)}catch(e){}
  shots.push({g,tr,v:dir.clone().multiplyScalar(spd),life:dist/spd,age:0,big,F,dmg});
  if(H.FLASH[s])H.FLASH[s].material.opacity=1;F.P.rec[s]=1;(F.P.kick||(F.P.kick={1:9,'-1':9}))[s]=0;big?sfx.big():sfx.shot();if(F.isPlayer)shake=Math.max(shake,big?.16:.07)}
function boom(x,y,z,big,dx,dz){strike(x,y,z,big?2.6:1.1,dx,dz,big?24:12,big?10:5);burst(x,y,z,big?16:7,big?11:7,big?1.4:.8);if(big){puff(x,.3,z,5,6,1.2);if(Math.random()<.3){ringT=.5;ring.position.set(x,.08,z)}}}
function updShots(dt){updCasings(dt);for(let i=shots.length-1;i>=0;i--){const s=shots[i],q=s.g.position;s.life-=dt;s.age+=dt;if(s.tr)s.tr.scale.y=Math.min(s.big?7:5.5,s.age*90);let hit=false;
    const h=Math.hypot(s.v.x,s.v.z)||1,dx=s.v.x/h,dz=s.v.z/h;let target=null,blocked=false;
    for(let k=0;k<3&&!target;k++){q.addScaledVector(s.v,dt/3);for(const T of opponentsOf(s.F)){
      if(shieldHit(T,q.x,q.y,q.z)){target=T;blocked=true;break}
      if(hitTest(T,q.x,q.y,q.z,s.big?.5:.35)){target=T;break}
    }}
    if(target){if(s.dmg&&s.big){burst(q.x,q.y,q.z,18,11,1.3);fireFx(q.x,q.y,q.z,2,1)}damage(s.F,target,s.dmg||(s.big?7:14),new V3(dx,0,dz),blocked?'block':s.dmg&&s.big?'heavy':'chip',q.x,q.y,q.z);hit=true}
    if(!hit){for(const p of props){if(p.pos.distanceToSquared(q)<(p.r+(s.big?.9:.5))**2){hit=true;break}}if(!hit&&(breakNear(q.x,q.y,q.z,s.big?.6:.35,dx,dz,s.big?24:12)||pushCarsNear(q.x,q.y,q.z,-1.3,dx,dz,s.big?24:12)))hit=true}
    if(hit||s.life<=0){const y=Math.max(q.y,.3);strike(q.x,y,q.z,s.big?2.2:1,dx,dz,s.big?24:12,s.big?10:5);if(!target){sparks2(q.x,y,q.z,-dx*.6,.6,-dz*.6,s.big?22:10,8,.9);puff(q.x,y,q.z,s.big?4:2,3,.7);try{exSprite(q.x,y,q.z,0,1,0,s.big?1.6:1,1.1,true)}catch(e){}}scene.remove(s.g);shots.splice(i,1)}}}
const blobG=new THREE.DodecahedronGeometry(.85,1),blobs=[],puddles=[],rings=[],ringG=new THREE.RingGeometry(.7,1,40),mRing=new THREE.MeshBasicMaterial({color:0xd9d2c4,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false});
const puddleG=new THREE.CylinderGeometry(1,1,.08,20),mWet=std(0x6f6b66,.1,.35);
function fireConcrete(F){const H=F.H,p=H.CHUTE.p;if(!p)return;H.root.updateMatrixWorld(true);const m=new V3(0,0,1.05+(H.CHUTE.x&&F.P.K>.95?1.3:0)).applyMatrix4(p.g.matrixWorld);
  const O=opp(F),noO=G.free||O.P.hp<=0;let T=null;if(noO){const f=fwd(F);T=worldTarget(F.P.pos.x,F.P.pos.z,f.x,f.z,70)||{x:F.P.pos.x+f.x*28,y:groundAt(F.P.pos.x+f.x*28,F.P.pos.z+f.z*28,F.P.pos.y+2),z:F.P.pos.z+f.z*28}}
  const d0=T?Math.hypot(T.x-m.x,T.z-m.z):Math.hypot(O.P.pos.x-m.x,O.P.pos.z-m.z),t=clamp(.26+d0/85,.26,.7),tx=T?T.x:O.P.pos.x+O.P.vel.x*t*.9,tz=T?T.z:O.P.pos.z+O.P.vel.z*t*.9;
  const ty=T?T.y:O.P.pos.y+1.2*O.H.HSC,g=16,v=new V3((tx-m.x)/t,(ty-m.y)/t+.5*g*t,(tz-m.z)/t);
  const b=new THREE.Group();b.position.copy(m);const core=new THREE.Mesh(blobG,mConc);core.castShadow=true;b.add(core);const lumps=[];
  for(let k=0;k<5;k++){const l=new THREE.Mesh(blobG,k%2?mWet:mConc);const sc=.38+Math.random()*.22;l.scale.setScalar(sc);l.userData.a=k/5*2*PI;l.userData.r=.62+Math.random()*.18;l.userData.y=(Math.random()-.5)*.6;b.add(l);lumps.push(l)}
  b.scale.setScalar(1.35*F.H.HSC/1.4);scene.add(b);blobs.push({m:b,v,F,g,lumps,core,age:0});
  sfx.conc();puff(m.x,m.y,m.z,8,6,1.1);for(let k=0;k<10;k++){const a=Math.random()*2*PI;emit(dust,m.x,m.y,m.z,v.x*.15+Math.cos(a)*4,2+Math.random()*4,v.z*.15+Math.sin(a)*4,.45,.5)}shake=Math.max(shake,F.isPlayer?.22:.1)}
function splat(F,x,z,blocked){
  for(const O of opponentsOf(F)){const s=O.H.HSC,dx=O.P.pos.x-x,dz=O.P.pos.z-z,d=Math.hypot(dx,dz);
    if(blocked&&d<4.2*s+1.2)damage(F,O,55,new V3(-dx/(d||1),0,-dz/(d||1)),'block',x,2,z);
    else if(!blocked&&d<4.2*s+1.2&&O.P.pos.y-(O.P.gy||0)<6)damage(F,O,90,new V3(dx/(d||1),0,dz/(d||1)),'conc',O.P.pos.x,O.P.pos.y+1.5,O.P.pos.z);
  }
  strike(x,.5,z,4,0,0,14,8);puff(x,.3,z,16,11,1.6);{const r=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:0xd9d2c4,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));r.rotation.x=-PI/2;r.position.set(x,.15,z);scene.add(r);rings.push({m:r,t:0})}
  for(let k=0;k<7;k++){const a=Math.random()*2*PI,c=new THREE.Mesh(blobG,mConc);c.scale.setScalar(.22+Math.random()*.2);c.position.set(x,.6,z);c.castShadow=true;scene.add(c);shards.push({m:c,v:new V3(Math.cos(a)*(5+Math.random()*6),6+Math.random()*6,Math.sin(a)*(5+Math.random()*6)),w:new V3(Math.random()*10,Math.random()*10,0),t:.8+Math.random()*.4})}
  shake=Math.max(shake,.45);for(let k=0;k<8;k++){const a=Math.random()*2*PI;emit(dust,x,.4,z,Math.cos(a)*9,4+Math.random()*5,Math.sin(a)*9,.6,.7)}
  const m=new THREE.Mesh(puddleG,mWet);const r=2.4+Math.random()*.8;m.scale.set(r,1,r);m.position.set(x,.04,z);m.receiveShadow=true;scene.add(m);puddles.push({m,x,z,r,t:10,F});sfx.splat()}
function updBlobs(dt){for(let i=blobs.length-1;i>=0;i--){const b=blobs[i],q=b.m.position;b.v.y-=b.g*dt;let hitO=false;
    let blk=false;for(let k=0;k<6&&!hitO&&!blk;k++){q.addScaledVector(b.v,dt/6);for(const O of opponentsOf(b.F)){if(shieldHit(O,q.x,q.y,q.z)){blk=true;break}if(hitTest(O,q.x,q.y,q.z,1.9*b.F.H.HSC/1.4)){hitO=true;break}}}
    b.age=(b.age||0)+dt;if(b.core){b.core.rotation.x+=dt*7;b.core.rotation.z+=dt*4;const w=1+.12*Math.sin(b.age*30);b.core.scale.set(w,2-w,w);
      for(const l of b.lumps){const a=l.userData.a+b.age*9;l.position.set(Math.cos(a)*l.userData.r,l.userData.y+.15*Math.sin(b.age*20+a),Math.sin(a)*l.userData.r);l.rotation.y+=dt*6}
      if(Math.random()<.8)emit(dust,q.x,q.y,q.z,-b.v.x*.08+(Math.random()-.5)*2,-1-Math.random()*2,-b.v.z*.08+(Math.random()-.5)*2,.35,.32)}
    if(blk){splat(b.F,q.x,q.z,true);scene.remove(b.m);blobs.splice(i,1);continue}
    if(hitO||q.y<=groundAt(q.x,q.z,q.y)+.35||rayDist(q,new V3(b.v.x,0,b.v.z).normalize(),.6)<.5||breakNear(q.x,q.y,q.z,.9,b.v.x/(Math.hypot(b.v.x,b.v.z)||1),b.v.z/(Math.hypot(b.v.x,b.v.z)||1),30)){splat(b.F,q.x,q.z);scene.remove(b.m);blobs.splice(i,1)}}
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;const k=r.t/.45;r.m.scale.setScalar(1+k*6);r.m.material.opacity=.7*(1-k);if(k>=1){scene.remove(r.m);r.m.material.dispose&&r.m.material.dispose();rings.splice(i,1)}}
  for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];p.t-=dt;if(p.t<1)p.m.scale.set(p.r*Math.max(.01,p.t),1,p.r*Math.max(.01,p.t));if(p.t<=0){scene.remove(p.m);puddles.splice(i,1)}}}
const shards=[];
function breakCrust(F){const P=F.P,s=F.H.HSC;P.conc=0;shatterCrust(F);F.crust.visible=false;burst(P.pos.x,1.5*s,P.pos.z,14,9,1.2);puff(P.pos.x,1,P.pos.z,8,5);sfx.crack()}
function shatterCrust(F){F.H.root.updateMatrixWorld(true);const c=F.P.pos;for(const m of F.crust.children){const w=new V3().setFromMatrixPosition(m.matrixWorld);
    const d=new THREE.Mesh(m.geometry,mConc);d.position.copy(w);d.scale.setScalar(F.H.HSC);d.rotation.copy(m.rotation);d.castShadow=true;scene.add(d);
    const ox=w.x-c.x,oz=w.z-c.z,l=Math.hypot(ox,oz)||1;shards.push({m:d,v:new V3(ox/l*(3+Math.random()*4),2+Math.random()*4,oz/l*(3+Math.random()*4)),w:new V3(Math.random()*8,Math.random()*8,0),t:.55+Math.random()*.3})}}
function updShards(dt){for(let i=shards.length-1;i>=0;i--){const s=shards[i],m=s.m;s.t-=dt;s.v.y-=25*dt;m.position.addScaledVector(s.v,dt);m.rotation.x+=s.w.x*dt;m.rotation.y+=s.w.y*dt;
    const r=.35*m.scale.x;if(m.position.y<r){m.position.y=r;s.v.y*=-.25;s.v.x*=.6;s.v.z*=.6;s.w.multiplyScalar(.6)}
    if(s.t<.35)m.scale.multiplyScalar(Math.pow(.0005,dt));if(s.t<=0){scene.remove(m);shards.splice(i,1)}}}
function inPuddle(F){for(const p of puddles)if(p.F!==F&&Math.hypot(F.P.pos.x-p.x,F.P.pos.z-p.z)<p.r)return true;return false}

const fires=[];function updFires(){}

