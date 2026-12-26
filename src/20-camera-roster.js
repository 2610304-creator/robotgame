// ---------- camera: behind the player, turning to keep the opponent in view ----------
const camT=new V3(),camDir=new V3(),camL=new V3(),_cl=new V3();let camYawV=0,camPitchV=.3,camDist=10;
let camFallP=0;const _pvB=new THREE.Box3(),PVZ={z:1};
// the view widens with the speed over the ground, on foot and as a car alike (degrees); being knocked about does not count
const SFOV={v0:4,k:.3,max:25};
function spdFov(F){const P=F.P,q=F.S0?F.S.run/F.S0.run:1;/* some maps make everybody faster: that does not count */if(!started||P.hp<=0||['hurt','down','getup','held','stun'].includes(P.state))return 0;return clamp((Math.hypot(P.vel.x,P.vel.z)/q-SFOV.v0)*SFOV.k,0,SFOV.max)}
function updCam(dt){if(CB.on&&cbCam(dt))return;if(OW2.on&&started&&!OW2W.on)return ow2Cam(dt);if(M1S.on&&started)return ow2Cam(dt,M1S.sp,M1S.B);const PL=FIGHTERS[0],P=PL.P,O=opp(PL).P,s=PL.H.HSC;
  const k=ease(P.K);camT.set(P.pos.x,P.pos.y+(PL.stair?PL.stair.off:0)+(PL.ledge?PL.ledge.off:0)+lerp(3.4,3.5,k)*s,P.pos.z);
  let want=lerp(11.5,10.5,k)*(1+(s-1)*1.25)*SET.dist*.014;
  const dx=P.pos.x-O.pos.x,dz=P.pos.z-O.pos.z,d=Math.hypot(dx,dz);
  if(!started&&PREV){const Q=PREV.P;
    // frame the whole robot by its real height (tall robots stay in view), zoomable, and keep it on the right of the screen
    PREV._ht=(PREV._ht||0)-dt;if(PREV._ht<=0){PREV._ht=.25;_pvB.setFromObject(PREV.H.root);PREV._h=clamp(_pvB.max.y-Q.pos.y,1.2,40)}
    const h=PREV._h||4,asp=Math.max(.6,camera.aspect);want=h*1.75*PVZ.z/Math.min(1,asp*.75);
    const off=want*.577*asp*.38;camT.set(Q.pos.x-Math.cos(camYawV)*off,Q.pos.y+h*.5,Q.pos.z+Math.sin(camYawV)*off)}
  else if(!started){camYaw+=dt*.12;camPitch=lerp(camPitch,.16,dt);want=12;camT.set(ARENA.x,3,ARENA.z)}
  else{dragT-=dt;if(G.squadBattle)balMid(dt,P,O,d,s);
    if(SET.auto&&dragT<=0&&!(P.climbW>0)&&G.state!=='intro'&&P.state!=='down'&&P.state!=='getup'){let ty=null;
      if(!G.free&&O.hp>0&&d<45&&P.mode==='robot'){ty=Math.atan2(dx,dz);if(G.squadBattle)ty+=balCam(ty,d/s)}
      else if(P.mode==='car'?Math.abs(P.carSpd)>3:Math.hypot(P.vel.x,P.vel.z)>1.5)ty=P.face+PI;
      if(ty!==null)camYaw=lerpAng(camYaw,ty,1-Math.exp(-1.8*dt));camPitch=lerp(camPitch,P.mode==='car'?.17:.21,1-Math.exp(-1.5*dt))}}
  // the view eases toward the wanted angle, so drags and auto-follow never snap
  const snap=started&&G.snapCam;if(snap)G.snapCam=false;
  const ky=snap?1:1-Math.exp(-(dragT>0?16:7)*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  {const air=started&&P.mode==='robot'?P.pos.y-(P.gy??P.pos.y):0,fall=started&&P.vy<-5&&air>2.5?clamp((-P.vy-5)/22,0,1):0;camFallP=lerp(camFallP,.5*fall,1-Math.exp(-(fall>0?3:2)*dt))}
  const cpv=clamp(camPitchV+camFallP,-1.2,1.35);camDir.set(Math.sin(camYawV)*Math.cos(cpv),Math.sin(cpv),Math.cos(camYawV)*Math.cos(cpv));
  let rd=rayDist(camT,camDir,want);
  // showroom: a wall right behind would pull the camera into the robot, so it rises over the head until it has room
  if(started&&P.pos.x>20000&&rd<want){const fp=PL.H._fp,rr=((fp&&fp[(P.mode==="car"?"car":"robot")+s])||{r:2}).r,mn=Math.min(want,rr*1.6+1.2);
    for(let a=cpv+.15;rd<mn&&a<=1.45;a+=.15){camDir.set(Math.sin(camYawV)*Math.cos(a),Math.sin(a),Math.cos(camYawV)*Math.cos(a));rd=rayDist(camT,camDir,want)}}
  const dRay=Math.max(1.5,rd-.6);camDist=dRay<camDist||snap?dRay:lerp(camDist,dRay,1-Math.exp(-4*dt));const dd=camDist;
  camera.position.copy(camT).addScaledVector(camDir,dd);camera.position.y=Math.max(.6,camera.position.y);{const th=terrH(camera.position.x,camera.position.z,camT.y)+1.2;if(camera.position.y<th)camera.position.y=th}
  if(!SET.shake)shake=0;if(shake>0){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt*1.8)}
  _cl.copy(camT);if(started&&typeof SET!=='undefined'&&SET.auto){const la=(P.mode==='car'?5.5:3)*s;_cl.x-=Math.sin(camYawV)*la;_cl.z-=Math.cos(camYawV)*la;_cl.y+=.4*s}{const ly=camL.y;camL.lerp(_cl,snap?1:1-Math.exp(-10*dt));camL.y=snap?_cl.y:lerp(ly,_cl.y,1-Math.exp(-35*dt))}
  camera.lookAt(camL);
  const fov=60+spdFov(PL);if(snap){camera.fov=fov;camera.updateProjectionMatrix()}else if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,1-Math.exp(-(fov>camera.fov?4:2.6)*dt));camera.updateProjectionMatrix()}
  if(eng){const on=P.mode==='car'||P.K<.98;eng.g.gain.setTargetAtTime(on?.035+P.carSpd*.0008:0,AC.currentTime,.1);eng.o.frequency.setTargetAtTime(38+P.carSpd*2.6,AC.currentTime,.08)}
  skyDome.position.copy(camera.position);worldTick(camera.position,dt);updParked(camera.position,dt);$('spd').textContent=(P.carSpd<-.5?'R ':'')+Math.round(Math.abs(P.carSpd)*4.2)+' km/h'}
// ---------- both robots exist from the start; the start screen decides who plays whom ----------
const ALL={};for(const t of['speed','mixer','g1','g2','g3','g4','g5'])ALL[t]=makeFighter(t);
FIGHTERS.length=0;FIGHTERS.push(ALL.speed,ALL.mixer);ALL.speed.isPlayer=true;
for(const k in ALL)if(k!=='speed'&&k!=='mixer'){ALL[k].H.root.visible=false;resetFighter(ALL[k],90000,90000,0)}
// parked cars across the city use the mass-production vehicles: pose each one as a car once and bake it
{const V=[],paint=[];for(const k of['g1','g2','g3','g4','g5']){const F=ALL[k],P=F.P;P.K=0;P.mode='car';for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}
  let g=null;try{g=bakeCar(F)}catch(e){g=null}V.push(g);paint.push(GRUNT[k]?GRUNT[k].col:0x888888);resetFighter(F,90000,90000,0);for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}}
 buildParked(V,paint)}
// head hatch: each hood half (shoulder top, right where the head comes up) is cut in two along a line measured in robot pose.
// the inner piece (next to the head) drops under the outer piece and slides outward beneath it, opening a slot for the head,
// then slides back and rises flush once the head is through. the cut is exact, so the car mode has no gap.
function hatchSplit(geo,M,sx,c){ // returns [outerGeo, innerGeo] split at root-space plane x*sx = c (M: mesh -> root)
  const names=[];let n=0;const P=geo.attributes&&geo.attributes.position;
  const vtx=[]; // each vertex: {r:rootX*sx, a:{name:[...]}}
  const v=new V3();
  if(P&&P.array){for(const k of['position','normal','uv','color'])if(geo.attributes[k])names.push(k);
    const idx=geo.index?(geo.index.array||geo.index):null;const cnt=idx?idx.length:P.count;
    for(let q=0;q<cnt;q++){const i=idx?idx[q]:q;const at={};for(const k of names){const A=geo.attributes[k],s=A.itemSize;at[k]=Array.from(A.array.slice(i*s,i*s+s))}
      v.set(at.position[0],at.position[1],at.position[2]).applyMatrix4(M);vtx.push({r:v.x*sx-c,a:at})}}
  else if(geo.tris){names.push('position');for(const t of geo.tris)for(const p of t){v.set(p[0],p[1],p[2]).applyMatrix4(M);vtx.push({r:v.x*sx-c,a:{position:[p[0],p[1],p[2]]}})}}
  else return null;
  const out=[{},{}];for(const o of out)for(const k of names)o[k]=[];
  const lerp=(A,B,t)=>{const r={};for(const k of names)r[k]=A.a[k].map((x,m)=>x+(B.a[k][m]-x)*t);return{r:0,a:r}};
  const emit=(o,poly)=>{for(let m=1;m+1<poly.length;m++)for(const w of[poly[0],poly[m],poly[m+1]])for(const k of names)o[k].push(...w.a[k])};
  for(let t=0;t+2<vtx.length;t+=3){const T=[vtx[t],vtx[t+1],vtx[t+2]];
    for(const side of[0,1]){const inS=w=>side===0?w.r>=0:w.r<0,poly=[];
      for(let m=0;m<3;m++){const A=T[m],B=T[(m+1)%3];if(inS(A))poly.push(A);if(inS(A)!==inS(B))poly.push(lerp(A,B,A.r/(A.r-B.r)))}
      if(poly.length>=3)emit(out[side],poly)}}
  return out.map(o=>{if(!o.position.length)return null;const g=new THREE.BufferGeometry();for(const k of names)g.setAttribute(k,new THREE.Float32BufferAttribute(o[k],geo.attributes&&geo.attributes[k]?geo.attributes[k].itemSize:3));return g})}
for(const k of['speed','g1','g2','g3','g4','g5']){const F=ALL[k];if(!F)continue;const P=F.P,keep=[P.pos.x,P.pos.z,P.face];P.K=1;P.mode='robot';for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}
  const H=F.H;H.root.updateMatrixWorld(true);const inv=H.root.matrixWorld.clone().invert();
  for(const idx of[5,15]){const p=H.parts[idx];if(!p)continue;const pts=[],meshes=[];
    p.g.traverse(o=>{if(!o.isMesh)return;const m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),g=o.geometry,v=new V3();meshes.push([o,m]);
      if(g.attributes&&g.attributes.position&&g.attributes.position.getX){const A=g.attributes.position;for(let i=0;i<A.count;i++)pts.push(v.set(A.getX(i),A.getY(i),A.getZ(i)).applyMatrix4(m).clone())}
      else if(g.tris)for(const t of g.tris)for(const q of t)pts.push(new V3(q[0],q[1],q[2]).applyMatrix4(m))});
    if(pts.length<3)continue;const sx=Math.sign(pts.reduce((a,q)=>a+q.x,0))||1,mx=Math.max(...pts.map(q=>q.x*sx)),mn=Math.min(...pts.map(q=>q.x*sx));
    const c=mn+(mx-mn)*HATCH_CUT;
    const ip=pts.filter(q=>q.x*sx<c),y0=Math.min(...ip.map(q=>q.y)),y1=Math.max(...ip.map(q=>q.y));
    const sl=new THREE.Group();p.g.add(sl);const ginv=p.g.matrixWorld.clone().invert();let nIn=0,vent=null;
    for(const [o,m] of meshes){if(Array.isArray(o.material))continue;const r=hatchSplit(o.geometry,m,sx,c);if(!r)continue;
      const rel=new THREE.Matrix4().multiplyMatrices(ginv,o.matrixWorld);
      if(r[1]){const im=new THREE.Mesh(r[1],o.material);im.castShadow=o.castShadow;im.receiveShadow=o.receiveShadow;im.matrixAutoUpdate=false;im.matrix.copy?im.matrix.copy(rel):(im.matrix.elements=rel.elements.slice());nIn++;
        // Chugo's bonnet vent would lie squashed under the neck on the robot's chest top: it shows in car mode only
        // (a group of its own, because the detail levels switch the meshes themselves)
        if(k==='speed'&&o.material!==mCar&&o.material!==mCarLip){if(!vent){sl.add(vent=new THREE.Group());(H.root.userData.carOnly||(H.root.userData.carOnly=[])).push(vent)}vent.add(im)}else sl.add(im)}
      if(r[0])o.geometry=r[0];else o.parent.remove(o)}
    // drop = straight down by the inner piece's thickness (+ a hair), then slide outward by its width (+ a hair) under the outer piece
    const gi=p.g.matrix.clone().invert(),hp=new V3(sx*c,y1,0),L=q=>q.clone().applyMatrix4(gi),h0=L(hp);
    const dn=L(hp.clone().add(new V3(0,-(y1-y0)-.02,0))).sub(h0),out=L(hp.clone().add(new V3(sx*(c-mn+.03),0,0))).sub(h0);
    p.slide={g:sl,dn,out};H.hatch=true}
  resetFighter(F,keep[0],keep[1],keep[2])}
const bn_=(F,k,s)=>F.H.bn[k][s];
// ===== slabshot (mixer): the chassis is cut into pieces (MIXER_CUTS) that each move from their truck place to their robot place =====
{const F=ALL.mixer;if(F&&typeof MIXER_CUTS!=='undefined'){const P=F.P,keep=[P.pos.x,P.pos.z,P.face],H=F.H,pr=H.parts;P.K=0;P.mode='car';for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}
  H.root.updateMatrixWorld(true);const invR0=H.root.matrixWorld.clone().invert();
  const M0=pr.map(p=>p.g.matrix.clone());F.MX={M0,invR0};
  // generic plane split of one geometry (M: mesh -> root car space); returns [side n.v>=c, side n.v<c]
  const splitGeo=(geo,M,n,c)=>{const names=[],P=geo.attributes&&geo.attributes.position,vtx=[],v=new V3();
    if(P&&P.array){for(const k of['position','normal','uv','color'])if(geo.attributes[k])names.push(k);const idx=geo.index?(geo.index.array||geo.index):null,cnt=idx?idx.length:P.count;
      for(let q=0;q<cnt;q++){const i=idx?idx[q]:q,at={};for(const k of names){const A=geo.attributes[k],s=A.itemSize;at[k]=Array.from(A.array.slice(i*s,i*s+s))}v.set(at.position[0],at.position[1],at.position[2]).applyMatrix4(M);vtx.push({r:v.dot(n)-c,a:at})}}
    else if(geo.tris){names.push('position');for(const t of geo.tris)for(const p of t){v.set(p[0],p[1],p[2]).applyMatrix4(M);vtx.push({r:v.dot(n)-c,a:{position:[p[0],p[1],p[2]]}})}}else return[geo,null];
    const out=[{},{}];for(const o of out)for(const k of names)o[k]=[];
    const lerp=(A,B,t)=>{const r={};for(const k of names)r[k]=A.a[k].map((x,m)=>x+(B.a[k][m]-x)*t);return{r:0,a:r}};
    for(let t=0;t+2<vtx.length;t+=3){const T=[vtx[t],vtx[t+1],vtx[t+2]];for(const side of[0,1]){const inS=w=>side===0?w.r>=0:w.r<0,poly=[];
      for(let m=0;m<3;m++){const A=T[m],B=T[(m+1)%3];if(inS(A))poly.push(A);if(inS(A)!==inS(B))poly.push(lerp(A,B,A.r/(A.r-B.r)))}
      for(let m=1;m+1<poly.length;m++)for(const w of[poly[0],poly[m],poly[m+1]])for(const k of names)out[side][k].push(...w.a[k])}}
    return out.map(o=>{if(!o.position.length)return null;const g=new THREE.BufferGeometry();for(const k of names)g.setAttribute(k,new THREE.Float32BufferAttribute(o[k],geo.attributes&&geo.attributes[k]?geo.attributes[k].itemSize:3));return g})};
  {const p=pr[7],gwi=p.g.matrixWorld.clone().invert(),src=[];
    p.g.traverse(o=>{if(o.isMesh&&o.visible&&!Array.isArray(o.material))src.push({o,geo:o.geometry,M:new THREE.Matrix4().multiplyMatrices(invR0,o.matrixWorld),rel:new THREE.Matrix4().multiplyMatrices(gwi,o.matrixWorld)})});
    for(const nm in MIXER_CUTS){const L=MIXER_LAYOUT[nm];if(!L)continue;const g=new THREE.Group();g.matrixAutoUpdate=false;H.root.add(g);
      for(const s of src){let geo=s.geo;for(const [nv,c] of MIXER_CUTS[nm]){if(!geo)break;geo=splitGeo(geo,s.M,new V3(...nv),c)[0]}
        if(geo){const m=new THREE.Mesh(geo,s.o.material);m.castShadow=true;m.receiveShadow=s.o.receiveShadow;m.matrixAutoUpdate=false;m.matrix.copy(s.rel);g.add(m);
          // the drum pedestal's front plate reaches into the driver's cab: it is there once the cab interior is gone
          if(nm==='ped'&&s.o.material===MIX_MAT.paint)(H.root.userData.rob||(H.root.userData.rob=[])).push(m)}}
      const bone=mixerBone(H.bn,L.b),q={g,bone,w0:.3,w1:.75,name:nm,carM:p.carM.clone(),pR:new V3(...L.p),qR:new Q4(...L.q),sR:new V3(1,1,1),pC:new V3(),qC:new Q4(),sC:new V3()};
      new THREE.Matrix4().multiplyMatrices(invR0,bone.matrixWorld).invert().multiply(M0[7]).decompose(q.pC,q.qC,q.sC);pr.push(q)}
    p.skip=true;p.g.visible=false}
  // drum core: not needed, the two drum halves close with no gap
  pr[10].skip=true;pr[10].g.visible=false;
  resetFighter(F,keep[0],keep[1],keep[2])}}
resetFighter(ALL.speed,ARENA.x+5,ARENA.z,-PI/2);resetFighter(ALL.mixer,ARENA.x-5,ARENA.z,PI/2);

for(const k in ALL)panelForms(ALL[k].H);
// ---------- performance: small robot parts cast no shadow, and far robots hide their small details (two levels) ----------
{const _bs=new V3(),_v1t=new V3(),_q1t=new Q4();for(const k in ALL){const H=ALL[k].H;H.root.updateMatrixWorld(true);H.DET1=[];H.DET2=[];
  H.root.traverse(o=>{if(!o.isMesh||!o.geometry)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere)return;o.matrixWorld.decompose(_v1t,_q1t,_bs);
    const r=g.boundingSphere.radius*Math.max(_bs.x,_bs.y,_bs.z)/(H.root.scale.x||1);if(r<.45)o.castShadow=false;if(o.userData.open||H.DARMS.some(a=>a.clamp===o||a.segs.some(g=>g.o===o||g.i===o||g.j===o)))return;/* shown and hidden by drumPose and the drum arms */if(r<.35)H.DET1.push(o);else if(r<.6)H.DET2.push(o)});H.lod=0}}
for(const k in ALL){const H=ALL[k].H;H.MCH=[];H.root.traverse(o=>{if(o.userData.mech)H.MCH.push(o)});hideRest(H.root)}
function robotLod(F){const H=F.H;if(!H.DET1||!H.root.visible)return;const d=camera.position.distanceTo(F.P.pos)/H.HSC,hy=H.lod?-3:3,l=d>60+hy?2:d>26+hy?1:0;if(l===H.lod)return;H.lod=l;
  for(const o of H.MCH)o.userData.far=l?1:0;for(const o of H.DET1)o.visible=l<1;for(const o of H.DET2)o.visible=l<2}
