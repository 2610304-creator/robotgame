// ---------- camera: behind the player, turning to keep the opponent in view ----------
const camT=new V3(),camDir=new V3(),camL=new V3(),_cl=new V3();let camYawV=0,camPitchV=.3,camDist=10;
let camFallP=0;const _fpV=new V3(),_fpD=new V3(),_fpV2=new V3();
function updCam(dt){const PL=FIGHTERS[0],P=PL.P,O=opp(PL).P,s=PL.H.HSC;
  const k=ease(P.K);camT.set(P.pos.x,P.pos.y+lerp(3.4,3.5,k)*s,P.pos.z);
  let want=lerp(11.5,10.5,k)*(1+(s-1)*1.25)*SET.dist*.014;
  const dx=P.pos.x-O.pos.x,dz=P.pos.z-O.pos.z,d=Math.hypot(dx,dz);
  if(!started&&PREV){const Q=PREV.P,ss=PREV.H.HSC;want=(Q.K>.5?8.5:9.5)*ss;
    const off=2.6*ss;camT.set(Q.pos.x-Math.cos(camYawV)*off,Q.pos.y+lerp(1,2.3,Q.K)*ss,Q.pos.z+Math.sin(camYawV)*off)}
  else if(!started){camYaw+=dt*.12;camPitch=lerp(camPitch,.16,dt);want=12;camT.set(ARENA.x,3,ARENA.z)}
  else{dragT-=dt;
    if(SET.auto&&dragT<=0&&G.state!=='intro'&&P.state!=='down'&&P.state!=='getup'){let ty=null;
      if(!G.free&&O.hp>0&&d<45&&P.mode==='robot')ty=Math.atan2(dx,dz);
      else if(P.mode==='car'?Math.abs(P.carSpd)>3:Math.hypot(P.vel.x,P.vel.z)>1.5)ty=P.face+PI;
      if(ty!==null)camYaw=lerpAng(camYaw,ty,1-Math.exp(-1.8*dt));camPitch=lerp(camPitch,P.mode==='car'?.17:.21,1-Math.exp(-1.5*dt))}}
  // the view eases toward the wanted angle, so drags and auto-follow never snap
  const snap=started&&G.snapCam;if(snap)G.snapCam=false;
  const ky=snap?1:1-Math.exp(-(dragT>0?16:7)*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  {const air=started&&P.mode==='robot'?P.pos.y-(P.gy??P.pos.y):0,fall=started&&P.vy<-5&&air>2.5?clamp((-P.vy-5)/22,0,1):0;camFallP=lerp(camFallP,.5*fall,1-Math.exp(-(fall>0?3:2)*dt))}
  const cpv=clamp(camPitchV+camFallP,-1.2,1.35);camDir.set(Math.sin(camYawV)*Math.cos(cpv),Math.sin(cpv),Math.cos(camYawV)*Math.cos(cpv));
  const dRay=Math.max(1.5,rayDist(camT,camDir,want)-.6);camDist=dRay<camDist||snap?dRay:lerp(camDist,dRay,1-Math.exp(-4*dt));const dd=camDist;
  camera.position.copy(camT).addScaledVector(camDir,dd);camera.position.y=Math.max(.6,camera.position.y);{const th=terrH(camera.position.x,camera.position.z,camT.y)+1.2;if(camera.position.y<th)camera.position.y=th}
  if(!SET.shake)shake=0;if(shake>0){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt*1.8)}
  _cl.copy(camT);if(started&&typeof SET!=='undefined'&&SET.auto){const la=(P.mode==='car'?5.5:3)*s;_cl.x-=Math.sin(camYawV)*la;_cl.z-=Math.cos(camYawV)*la;_cl.y+=.4*s}{const ly=camL.y;camL.lerp(_cl,snap?1:1-Math.exp(-10*dt));camL.y=snap?_cl.y:lerp(ly,_cl.y,1-Math.exp(-35*dt))}
  camera.lookAt(camL);
  // first-person view: eyes in the robot's head, looking where the camera yaw/pitch points (head hidden so it doesn't block the view)
  {const fp=!!(SET.fp&&started&&P.hp>0&&P.mode==='robot'&&P.K>.9&&!PL.wreck&&PL.H.root.visible),hd=PL.H.bn.head;
    if(hd&&hd.visible===fp)hd.visible=!fp;
    if(fp){PL.H.root.updateMatrixWorld(true);hd.getWorldPosition(_fpV);const lp=cpv-.18;_fpD.set(-Math.sin(camYawV)*Math.cos(lp),-Math.sin(lp),-Math.cos(camYawV)*Math.cos(lp));
      camera.position.copy(_fpV).addScaledVector(_fpD,.45*s);camera.position.y+=.25*s;
      if(shake>0){camera.position.x+=(Math.random()-.5)*shake*.4;camera.position.y+=(Math.random()-.5)*shake*.4}
      camera.lookAt(_fpV2.copy(camera.position).add(_fpD))}}
  const fov=60+(P.mode==='car'?Math.max(0,P.carSpd-15)*.32:0);if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,1-Math.exp(-4*dt));camera.updateProjectionMatrix()}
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
    const sl=new THREE.Group();p.g.add(sl);const ginv=p.g.matrixWorld.clone().invert();let nIn=0;
    for(const [o,m] of meshes){if(Array.isArray(o.material))continue;const r=hatchSplit(o.geometry,m,sx,c);if(!r)continue;
      const rel=new THREE.Matrix4().multiplyMatrices(ginv,o.matrixWorld);
      if(r[1]){const im=new THREE.Mesh(r[1],o.material);im.castShadow=o.castShadow;im.receiveShadow=o.receiveShadow;im.matrixAutoUpdate=false;im.matrix.copy?im.matrix.copy(rel):(im.matrix.elements=rel.elements.slice());sl.add(im);nIn++}
      if(r[0])o.geometry=r[0];else o.visible=false}
    // drop = straight down by the inner piece's thickness (+ a hair), then slide outward by its width (+ a hair) under the outer piece
    const gi=p.g.matrix.clone().invert(),hp=new V3(sx*c,y1,0),L=q=>q.clone().applyMatrix4(gi),h0=L(hp);
    const dn=L(hp.clone().add(new V3(0,-(y1-y0)-.02,0))).sub(h0),out=L(hp.clone().add(new V3(sx*(c-mn+.03),0,0))).sub(h0);
    p.slide={g:sl,dn,out};H.hatch=true}
  resetFighter(F,keep[0],keep[1],keep[2])}
const bn_=(F,k,s)=>F.H.bn[k][s];
// ===== slabshot (mixer) transformation upgrade: no shrinking parts, everything stays attached =====
// rig = rigidly carried by another part (optionally swinging on a hinge) or by a bone, using the exact truck-mode relation.
{const F=ALL.mixer;if(F){const P=F.P,keep=[P.pos.x,P.pos.z,P.face],H=F.H,pr=H.parts;P.K=0;P.mode='car';for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}
  H.root.updateMatrixWorld(true);const invR0=H.root.matrixWorld.clone().invert();
  const M0=pr.map(p=>p.g.matrix.clone());
  const bbox=i=>{const mn=new V3(1e9,1e9,1e9),mx=new V3(-1e9,-1e9,-1e9),v=new V3();pr[i].g.traverse(o=>{if(!o.isMesh)return;const m=new THREE.Matrix4().multiplyMatrices(invR0,o.matrixWorld),g=o.geometry;
    const add=q=>{v.copy(q).applyMatrix4(m);mn.min?mn.min(v):(mn.set(Math.min(mn.x,v.x),Math.min(mn.y,v.y),Math.min(mn.z,v.z)));mx.max?mx.max(v):(mx.set(Math.max(mx.x,v.x),Math.max(mx.y,v.y),Math.max(mx.z,v.z)))};
    if(g.attributes&&g.attributes.position&&g.attributes.position.getX){const A=g.attributes.position;for(let k=0;k<A.count;k++)add(new V3(A.getX(k),A.getY(k),A.getZ(k)))}else if(g.tris)for(const t of g.tris)for(const q of t)add(new V3(q[0],q[1],q[2]))});return{mn,mx}};
  const rigTo=(i,j,h)=>{const p=pr[i];p.rig={part:pr[j],L:M0[j].clone().invert().multiply(M0[i]),h};return p};
  const rigBone=(i,b)=>{const p=pr[i];const Bm=new THREE.Matrix4().multiplyMatrices(invR0,b.matrixWorld);p.rig={bone:b,L:Bm.invert().multiply(M0[i])};return p};
  F.MX={M0,bbox,rigTo,rigBone,invR0};
  // cab back walls stay where they are on the cab (the cab stands up as the chest, so they become its back wall, inside the roof plate)
  rigTo(6,0);
  // upper cab back wall: hinges on its bottom outer edge and flips down outside the lower back wall
  {const b=bbox(5),fi=M0[0].clone().invert(),h=new V3(0,b.mn.y,b.mn.z).applyMatrix4(fi),ax=new V3(1,0,0).transformDirection(fi);rigTo(5,0,{h,ax,amp:-Math.PI*.98,a:MXT.w0,b:MXT.w1})}
  // roof: stays hinged to the top edge of the upper back wall; once that wall hangs down, the roof swings up behind it as the chest's back plate
  {const b=bbox(4),fi=M0[5].clone().invert(),h=new V3(0,b.mn.y,b.mn.z).applyMatrix4(fi),ax=new V3(1,0,0).transformDirection(fi);rigTo(4,5,{h,ax,amp:Math.PI/2,a:MXT.r0,b:MXT.r1})}
  // windshield frame: hinges on the top edge of the cab face and folds down inside the cab, behind the face
  {const b=bbox(3),fi=M0[0].clone().invert(),h=new V3(0,b.mn.y,b.mn.z).applyMatrix4(fi),ax=new V3(1,0,0).transformDirection(fi);rigTo(3,0,{h,ax,amp:-Math.PI*.98,a:MXT.s0,b:MXT.s1})}
  // front wheels stay inside their cab fender arches (the fenders become the shoulder pads)
  rigTo(15,14);rigTo(24,23);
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
  // cut a part into pieces (each piece: list of planes it must be on the + side of), each piece rides its own bone rigidly from the truck pose
  const cutToBones=(i,pieces)=>{const p=pr[i],gw=p.g.matrixWorld.clone(),gwi=gw.clone().invert();const src=[];
    p.g.traverse(o=>{if(o.isMesh&&o.visible&&!Array.isArray(o.material))src.push({o,geo:o.geometry,M:new THREE.Matrix4().multiplyMatrices(invR0,o.matrixWorld),rel:new THREE.Matrix4().multiplyMatrices(gwi,o.matrixWorld)})});
    for(const pc of pieces){const g=new THREE.Group();g.matrixAutoUpdate=false;H.root.add(g);let n=0;
      for(const s of src){let geo=s.geo;for(const [nv,c] of pc.planes){if(!geo)break;geo=splitGeo(geo,s.M,nv,c)[0]}
        if(geo){const m=new THREE.Mesh(geo,s.o.material);m.castShadow=true;m.receiveShadow=s.o.receiveShadow;m.matrixAutoUpdate=false;m.matrix.copy(s.rel);g.add(m);n++}}
      if(pc.part){const j=pr.indexOf(pc.part);pr.push({g,bone:pc.part.bone,w0:1,w1:1,rig:{part:pc.part,L:M0[j].clone().invert().multiply(M0[i])},name:pc.name});continue}
      const Bm=new THREE.Matrix4().multiplyMatrices(invR0,pc.bone.matrixWorld);
      const Bi=Bm.clone().invert();let hh=null;if(pc.hinge){const hp=pc.hinge.p.clone().applyMatrix4(Bi),ax=pc.hinge.ax.clone().transformDirection(Bi);hh={h:hp,ax,amp:pc.hinge.amp,a:pc.hinge.a,b:pc.hinge.b}}
      let tt=null;if(pc.slide)tt={v:pc.slide.v.clone().transformDirection(Bi).multiplyScalar(pc.slide.v.length()),a:pc.slide.a,b:pc.slide.b};
      pr.push({g,bone:pc.bone,w0:1,w1:1,rig:{bone:pc.bone,L:Bi.multiply(M0[i]),h:hh,t:tt},name:pc.name})}
    p.skip=true;p.g.visible=false};
  // chassis: the frame rails run right along the folded legs in truck mode, so the frame is cut at the hip, knee and ankle
  // and each stretch stays on its own leg segment (front stretch with the pelvis); the legs carry the truck frame into robot mode.
  {const bz=b=>new V3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(invR0,b.matrixWorld)).z,zA=bz(bn_(F,'th',1)),zB=bz(bn_(F,'kn',1)),zC=bz(bn_(F,'ft',1)),yR=new V3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(invR0,F.H.bn.ft[1].matrixWorld)).y;
    const yD=1.0,Y=new V3(0,1,0),mY=new V3(0,-1,0),Z=new V3(0,0,1),mZ=new V3(0,0,-1),X=new V3(1,0,0),mX=new V3(-1,0,0),pcs=[{bone:F.H.bn.hips,planes:[[Z,zA]],name:'frameF'}];
    for(const s of[1,-1]){const sX=s>0?X:mX;
      const sl=null;const dn=[mY,-yD];pcs.push({bone:F.H.bn.th[s],planes:[[mZ,-zA],[Z,zB],[sX,0],],name:'frameT'+s,slide:sl},{bone:F.H.bn.kn[s],planes:[[mZ,-zB],[Z,zC],[sX,0],],name:'frameK'+s,slide:sl},{bone:F.H.bn.ft[s],planes:[[mZ,-zC],[sX,0],],name:'frameA'+s,hinge:{p:new V3(0,yR,zC),ax:new V3(1,0,0),amp:MXT.fa,a:MXT.f0,b:MXT.f1}})}
    cutToBones(7,pcs)}
  // rear axle wheels + mudguards stay exactly where they sit on the frame: the middle axle on the shin, the last axle on the rear frame end
  // (which folds up the front of the shin), so frame, wheels and guards never cross
  {const fa={};pr.forEach((p,i)=>{if(p.name==='frameA1')fa[1]=i;if(p.name==='frameA-1')fa[-1]=i});
   for(const i of[17,18,19,20,26,27,28,29]){const p=pr[i];p.pR=p.pR.clone();p.pR.x+=Math.sign(p.pR.x)*MXT.wo}
   if(0)for(const [i,s] of[[18,1],[20,1],[27,-1],[29,-1]]){const p=pr[i],q=pr[fa[s]];p.rig={part:q,L:q.rig.L.clone().invert().multiply(new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().multiplyMatrices(invR0,q.bone.matrixWorld).invert(),M0[i]))}}}
  // rear axle wheels + mudguards stay exactly where they sit on the frame (each on its own leg segment), so frame, wheels and guards never cross
  // side tanks stay on the outside of the thighs at full size (they sit right beside the hip joint in truck mode)
  rigBone(16,F.H.bn.th[1]);rigBone(25,F.H.bn.th[-1]);
  // discharge chute stays on the back end of its drum half until that half has opened out, then swings up onto the back as the cannon;
  // the rear A-frame + ladder stays fixed under the chute the whole way (its mount)
  {const c=pr[11],d=pr[9];c.hostP=d;c.host=d.g;c.hM=M0[9].clone().invert().multiply(M0[11]);{const b=bbox(12),fi=M0[11].clone().invert(),h=new V3(0,b.mx.y,(b.mn.z+b.mx.z)/2).applyMatrix4(fi),ax=new V3(1,0,0).transformDirection(fi);rigTo(12,11,{h,ax,amp:MXT.la,a:MXT.l0,b:MXT.l1})}}
  // drum core is no longer needed: the two drum halves close with no gap
  pr[10].skip=true;pr[10].g.visible=false;
  resetFighter(F,keep[0],keep[1],keep[2])}}
resetFighter(ALL.speed,ARENA.x+5,ARENA.z,-PI/2);resetFighter(ALL.mixer,ARENA.x-5,ARENA.z,PI/2);

// ---------- performance: small robot parts cast no shadow, and far robots hide their small details (two levels) ----------
{const _bs=new V3(),_v1t=new V3(),_q1t=new Q4();for(const k in ALL){const H=ALL[k].H;H.root.updateMatrixWorld(true);H.DET1=[];H.DET2=[];
  H.root.traverse(o=>{if(!o.isMesh||!o.geometry)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere)return;o.matrixWorld.decompose(_v1t,_q1t,_bs);
    const r=g.boundingSphere.radius*Math.max(_bs.x,_bs.y,_bs.z)/(H.root.scale.x||1);if(r<.45)o.castShadow=false;if(r<.35)H.DET1.push(o);else if(r<.6)H.DET2.push(o)});H.lod=0}}
function robotLod(F){const H=F.H;if(!H.DET1||!H.root.visible)return;const d=camera.position.distanceTo(F.P.pos)/H.HSC,hy=H.lod?-3:3,l=d>60+hy?2:d>26+hy?1:0;if(l===H.lod)return;H.lod=l;
  for(const o of H.DET1)o.visible=l<1;for(const o of H.DET2)o.visible=l<2}
