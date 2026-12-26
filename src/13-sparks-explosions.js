// ---------- impact sparks, death explosions ----------
function sparks2(x,y,z,dx,dy,dz,n,sp,spread){fxSparks(x,y,z,dx,dy,dz,n,sp,spread)}
// a hit: hot flash + a spray of sparks thrown back off the struck surface
function sparkHit(x,y,z,dir,amt){const n=Math.min(80,12+amt*.6|0);sparks2(x,y,z,-dir.x*.7,.35,-dir.z*.7,n,8+amt*.07,.9);fxHit(x,y,z,.8+Math.min(1.8,amt*.018));if(amt>30){fxEmbers(x,y,z,.6,6,1.5);fxSmoke(x,y,z,.7+amt*.008,.9,{a:.38,v:[-dir.x*2,.8,-dir.z*2]});fxLight(x,y,z,2.2,.14,26)}}
let exLight=null;const _exV=new V3();
// smoke (or fire) at a place with a speed; sz its size when it is fully open
function exSprite(x,y,z,vx,vy,vz,sz,life,smoke){return smoke?fxSmoke(x,y,z,sz*.95,life*1.25,{v:[vx,vy,vz]}):fxAdd('boom',x,y,z,sz*.75,life*2.2,{v:[vx,vy,vz]})}
function updExplo(dt){fxTick(dt);stnTick(dt)}
// warm-up (runs once at load): adding a light or first using an effect material later would compile shaders mid-fight and freeze a frame
function fxWarmup(){try{if(!exLight){exLight=new THREE.PointLight(0xffa040,0,60,2);exLight.position.set(0,-500,0);scene.add(exLight)}fxInit();stnInit();fxStones(camera.position.x,camera.position.y,camera.position.z,1,0,.01);stnTick(.001);
  const c=camera.position,f=new V3();camera.getWorldDirection(f);const x=c.x+f.x*6,y=c.y+f.y*6,z=c.z+f.z*6;
  for(const b in FXK)fxAdd(b,x,y,z,.01,9);fxSpark(x,y,z,0,0,0,9,.001,{g:0,gy:-1e4});fxTick(.001);fxDraw();chipInit()}catch(e){}}
// every shader variant the fight can need (dented = vertex colours, cut in half = clipping plane, both) on tiny hidden boxes: compiled in the
// background and drawn once (bootWarm), so no frame ever waits for a shader compile during play
function fxVariants(){try{renderer.localClippingEnabled=true;const tmp=new THREE.Group(),geo=new THREE.BoxGeometry(.01,.01,.01),pl=new THREE.Plane(new V3(0,1,0),0),seen=new Set();
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
    const add=m=>{const o=new THREE.Mesh(geo,m);o.position.set(0,-900,0);o.frustumCulled=false;o.castShadow=true;tmp.add(o)};
    for(const k in ALL){scorchPrep(ALL[k].H);for(const d of ALL[k].H.SCM.values())add(d)}
    for(const k in ALL)ALL[k].H.root.traverse(o=>{if(!o.isMesh)return;for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(!m||seen.has(m)||!m.clone)continue;seen.add(m);
      const vc=dentMat(m);add(vc);
      for(const b of[m,vc]){const c=b.clone();c.clippingPlanes=[pl];c.side=THREE.DoubleSide;add(redetail(c))}}});
    for(const k of['body','limb']){const o=new THREE.Mesh(stdGeo(k),stumpMat());o.position.set(0,-900,0);o.frustumCulled=false;o.castShadow=true;tmp.add(o)}bitInit();for(const B of BITS)B.o.visible=true;/* torn joints and machine parts (14a) */
    return tmp}catch(e){return new THREE.Group()}}
function deathBoom(x,y,z,sc){try{bnoise(.5,.4,320,1);tone(70,.4,'sawtooth',.1,35)}catch(e){}
  fxBlast(x,y,z,6.3*sc);
  const PL=FIGHTERS[0];if(PL)shake=Math.max(shake,Math.max(.1,.45-PL.P.pos.distanceTo(_exV.set(x,y,z))/60))}
// a destroyed robot blows apart: fireball, scorched hull, panels and limbs thrown off, burns for a while
function explodeRobot(T){const P=T.P,H=T.H,s=H.HSC;if(P.exploded)return;P.exploded=true;P.burnT=5;
  // blows from the heart: chest height
  const c=new V3();try{H.bn.chest.getWorldPosition(c)}catch(e){c.copy(P.pos);c.y+=2.4*s}deathBoom(c.x,c.y,c.z,s*.8);
  // the rest is spread over the next frames (one step per frame) so the blast never freezes the game
  if(!T.split){const rnd=()=>new V3(Math.random()-.5,.4,Math.random()-.5).normalize(),steps=[];
    steps.push(()=>{strike(c.x,c.y,c.z,5*s,0,0,26,14);chips(T,c.x,c.y,c.z,rnd(),14)});
    steps.push(()=>{const DM=dmgInit(T);let k=0;for(const e of DM.P){if(e.p.lost||!e.det||k>=3)continue;if(Math.random()<.7){tearOff(T,e,rnd());k++}}});
    steps.push(()=>{const DM=dmgInit(T);let k=0;for(const e of DM.P){if(e.p.lost||!e.det||k>=3)continue;if(Math.random()<.7){tearOff(T,e,rnd());k++}}});
    if(canSeverDead(T))for(const[kk,ss]of LIMBS)if(Math.random()<(kk==='leg'?.1:.4))steps.push(()=>sever(T,kk,ss,rnd(),false,true));
    steps.push(()=>{try{pushCarsNear(c.x,c.y,c.z,5*s,0,0,34);breakNear(c.x,c.y,c.z,3.5*s,0,0,34)}catch(e){}});
    steps.push(()=>scorchRobot(T));steps.push(()=>wreck(T));
    const run=()=>{const f=steps.shift();if(!f||!P.exploded)return;try{f()}catch(e){}if(steps.length)requestAnimationFrame(run)};requestAnimationFrame(run)}}
// the scorched copy of a material: soot-darkened paint, rough and dull, a faint ember glow
function scorchMat(m){const d=m.clone();const k=.07+Math.random()*.1;if(d.color){d.color.multiplyScalar(k).lerp(SOOT,.7)}if('roughness'in d)d.roughness=Math.min(1,(d.roughness||.5)+.45);if('metalness'in d)d.metalness=(d.metalness||0)*.5;
        if('clearcoat'in d&&d.clearcoat>0)d.clearcoat=.001;/* keep the clearcoat define: no shader recompile */redetail(d);if(d.emissive){d.emissive.setRGB(1,.22,.03);d.emissiveIntensity=.05+Math.random()*.08;d.userData.ember=d.emissiveIntensity}return d}
// made once per robot at load (its materials and their dented copies) and drawn in the warm-up, so a death builds no material
function scorchPrep(H){if(H.SCM)return;H.SCM=new Map();if(H.type==='speed'||H.parts&&H.parts.length>=25)scrapRobot(H);/* its wear shader settings first, as the copies made in a fight always had them */H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(H.SCM.has(m)||!m.clone)return;
  H.SCM.set(m,scorchMat(m));const v=dentMat(m);if(!H.SCM.has(v))H.SCM.set(v,scorchMat(v))})}
function scorchRobot(T){const H=T.H;dentFlush(J=>J.T===T);{
    // scorch: swap every material for a darkened copy (restored on reset)
    const cache=new Map();H.CHAR=H.CHAR||[];H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material)||o.userData.charOrig)return;let d=cache.get(o.material);
      if(!d){d=H.SCM&&H.SCM.get(o.material);if(d){if(d.userData.ember!==undefined)d.emissiveIntensity=d.userData.ember}else d=scorchMat(o.material);cache.set(o.material,d);(H.CHARM=H.CHARM||[]).push(d)}
      o.userData.charOrig=o.material;o.material=d;H.CHAR.push(o)})}}
const SOOT=new THREE.Color(0x0e0a08);
// the wreck becomes one rigid body: it is thrown by the blast, tumbles and settles (removed with the round's debris)
// corpse: no physics body any more - it is knocked off its feet, topples over like the torn-off parts, lands, then sinks and shrinks away
function wreck(T){try{const H=T.H,P=T.P;if(T.split||T.wreck)return;H.root.updateMatrixWorld(true);
  const v=P.vel?Math.hypot(P.vel.x,P.vel.z):0,a=v>1.5?Math.atan2(P.vel.z,P.vel.x):Math.random()*PI*2,k=new V3(Math.cos(a),0,Math.sin(a));/* it topples the way it was going, off a wall away from it */
  T.wreck={v:new V3(k.x*3.5,5.5,k.z*3.5),ax:new V3(k.z,0,-k.x),tilt:0,tmax:Math.max(0,1.45-Math.max(0,P.fall||0)),tv:2.2+Math.random()*1.2,spin:(Math.random()-.5)*1.5,yaw:0,q0:H.root.quaternion.clone(),land:-1,b:0,t:0,sc:H.root.scale.x,hid:false}}catch(e){}}
const _wq=new Q4();
function updWreck(F,dt){const W=F.wreck,H=F.H,r=H.root,P=F.P;W.t+=dt;
  if(W.land<0){W.v.y-=26*dt;r.position.addScaledVector(W.v,dt);W.tilt=Math.min(W.tmax,W.tilt+W.tv*dt);W.yaw+=W.spin*dt;
    const gy=groundAt(r.position.x,r.position.z,r.position.y+1);
    if(r.position.y<=gy&&W.v.y<0){r.position.y=gy;if(W.v.y<-4&&!W.b){W.b=1;W.v.y*=-.28;W.v.x*=.45;W.v.z*=.45;W.spin*=.4;puff(r.position.x,gy+.3,r.position.z,8,5,1.2)}else{W.land=0;try{sfx.land()}catch(e){}}}
    else if(W.t>4){W.land=0}}
  else{W.land+=dt;W.tilt=Math.min(W.tmax,W.tilt+dt*3);const u=Math.max(0,W.land-1.1)/.8;r.position.y-=dt*1.2*u;r.scale.setScalar(W.sc*Math.max(0,1-u));if(u>=1&&!W.hid){W.hid=true;r.visible=false}}
  _wq.setFromAxisAngle(W.ax,W.tilt);r.quaternion.setFromAxisAngle(_UP,W.yaw).multiply(W.q0).premultiply(_wq);P.pos.set(r.position.x,P.pos.y,r.position.z);r.updateMatrixWorld(true)}
function wreckEnd(F){if(F.wreck){if(F.wreck.hid)F.H.root.visible=true;F.wreck=null}}
function canSeverDead(T){return T&&T.type!=='speed'&&T.P.mode==='robot'&&T.H.bn&&T.H.bn.el}
function deathTick(F,dt){const P=F.P;if(P.hp>0)return;if(!P.exploded&&P.deathT>0){P.deathT-=dt;if(P.deathT<=0)explodeRobot(F)}
  if(P.exploded&&P.burnT>0){P.burnT-=dt;const s=F.H.HSC,k=P.burnT/5;if(F.H.CHARM)for(const m of F.H.CHARM)if(m.userData.ember)m.emissiveIntensity=m.userData.ember*Math.pow(k,3)*(.8+.2*Math.sin(time*9+m.id));const j=()=>(Math.random()-.5)*2*s;if(Math.random()<.42*k)fireFx(P.pos.x+j(),P.pos.y+(.3+Math.random()*1.3)*s,P.pos.z+j(),(1.3+Math.random()*1.3)*s*(.4+.6*k),2);
    if(Math.random()<.085)fxSmoke(P.pos.x+j()*.5,P.pos.y+1.6*s,P.pos.z+j()*.5,(1.3+Math.random()*1.3)*s,fxR(2,3.2),{v:[fxR(-.6,.6),fxR(1.4,2.8),fxR(-.6,.6)],a:.55});if(Math.random()<.06)sparks2(P.pos.x,P.pos.y+2*s,P.pos.z,0,1,0,9,6,1);if(Math.random()<.08*k)fxEmbers(P.pos.x,P.pos.y+1.5*s,P.pos.z,s,2,2.5)}}
function charReset(F){const H=F.H;if(H.CHAR){for(const o of H.CHAR){if(o.userData.charOrig){o.material=o.userData.charOrig;o.userData.charOrig=null}}H.CHAR=[]}H.CHARM=[];
  H.root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.vertexColors&&!(o.geometry.attributes&&o.geometry.attributes.color)){if(o.userData.origMat){o.material=o.userData.origMat;o.userData.origMat=null}else{o.material=o.material.clone();o.material.vertexColors=false}}})}
// blade sounds: 1 = out, 0 = in, 2 = slash
function bladeSfx(k){try{if(k===2){clank(520+Math.random()*120,0,.06);bnoise(.09,.2,5200,3)}else if(k){clank(780,0,.09);clank(1180,.07,.07);bnoise(.12,.15,6000,2)}else{clank(500,0,.06);bnoise(.08,.12,3000,2)}}catch(e){}}
