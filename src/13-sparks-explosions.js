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
    // and the same for parts that are drawn in groups (20d)
    for(const B of RB.F.values())if(!B.half)for(const P of B.P)for(const m of[P.m,P.dm]){if(!m||seen.has(P.stub.id+m.uuid))continue;seen.add(P.stub.id+m.uuid);const c=m.clone();c.clippingPlanes=[pl];c.side=THREE.DoubleSide;const o=rbProxy(B,rbMat(redetail(c)),P.stub,false);RB.G.remove(o);o.visible=true;o.frustumCulled=false;tmp.add(o)}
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
        if('clearcoat'in d&&d.clearcoat>0)d.clearcoat=.001;/* keep the clearcoat define: no shader recompile */redetail(d,1);if(d.emissive){d.emissive.setRGB(1,.22,.03);d.emissiveIntensity=.05+Math.random()*.08;d.userData.ember=d.emissiveIntensity}return d}
// made once per robot at load (its materials and their dented copies) and drawn in the warm-up, so a death builds no material
function scorchPrep(H){if(H.SCM)return;H.SCM=new Map();if(H.type==='speed'||H.parts&&H.parts.length>=25)scrapRobot(H);/* its wear shader settings first, as the copies made in a fight always had them */H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(H.SCM.has(m)||!m.clone)return;
  H.SCM.set(m,scorchMat(m));const v=dentMat(m);if(!H.SCM.has(v))H.SCM.set(v,scorchMat(v))})}
function scorchRobot(T){const H=T.H;dentFlush(J=>J.T===T);{
    // scorch: swap every material for a darkened copy (restored on reset)
    const cache=new Map();H.CHAR=H.CHAR||[];H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material)||o.userData.charOrig)return;let d=cache.get(o.material);
      if(!d){d=H.SCM&&H.SCM.get(o.material);if(d){if(d.userData.ember!==undefined)d.emissiveIntensity=d.userData.ember}else d=scorchMat(o.material);cache.set(o.material,d);(H.CHARM=H.CHARM||[]).push(d)}
      o.userData.charOrig=o.material;o.material=d;H.CHAR.push(o)})}}
const SOOT=new THREE.Color(0x0e0a08);
// the wreck: no physics body any more - it is knocked off its feet, topples over like the torn-off parts, lands and stays there until the fight is over
function wreck(T){try{const H=T.H,P=T.P;if(T.split||T.wreck)return;H.root.updateMatrixWorld(true);
  const v=P.vel?Math.hypot(P.vel.x,P.vel.z):0,a=v>1.5?Math.atan2(P.vel.z,P.vel.x):Math.random()*PI*2,k=new V3(Math.cos(a),0,Math.sin(a));/* it topples the way it was going, off a wall away from it */
  T.wreck={v:new V3(k.x*3.5,5.5,k.z*3.5),ax:new V3(k.z,0,-k.x),tilt:0,tmax:Math.max(0,1.45-Math.max(0,P.fall||0)),tv:2.2+Math.random()*1.2,spin:(Math.random()-.5)*1.5,yaw:0,q0:H.root.quaternion.clone(),land:-1,b:0,t:0,pts:hullPts(H.root),rest:false,fp:null}}catch(e){}}
// the shape of a body in its own space: P its outermost points seen from 42 sides (the room it takes), C a cloud of points all over it (how it lies)
const HULL_D=(()=>{const D=[];for(let i=0;i<42;i++){const y=1-(i+.5)/21,r=Math.sqrt(1-y*y),a=i*2.39996;D.push(Math.cos(a)*r,y,Math.sin(a)*r)}return D})();
function hullPts(g){g.updateMatrixWorld(true);const I=new THREE.Matrix4().copy(g.matrixWorld).invert(),M=new THREE.Matrix4(),B=new Float64Array(42).fill(-1e9),P=new Float64Array(126),D=HULL_D,C=[],w=new V3();
  g.traverseVisible(o=>{const G=o.isMesh&&o.geometry,t=G&&G.attributes&&G.attributes.position;if(!t||!o.material||o.material.transparent)return;const e=M.multiplyMatrices(I,o.matrixWorld).elements,cp=o.material.clippingPlanes&&o.material.clippingPlanes[0],A=t.array,n=G.userData.n||t.count,st=Math.max(1,Math.ceil(n/60));
    for(let i=0,j=0;i<n;i+=st,j++){const a=A[i*3],b=A[i*3+1],c=A[i*3+2],x=e[0]*a+e[4]*b+e[8]*c+e[12],y=e[1]*a+e[5]*b+e[9]*c+e[13],z=e[2]*a+e[6]*b+e[10]*c+e[14];if(cp&&cp.distanceToPoint(w.set(x,y,z).applyMatrix4(g.matrixWorld))<0)continue;if(j%3===1)C.push(x,y,z);for(let d=0;d<42;d++){const k=d*3,w=D[k]*x+D[k+1]*y+D[k+2]*z;if(w>B[d]){B[d]=w;P[k]=x;P[k+1]=y;P[k+2]=z}}}});
  const m=new V3(),n=C.length/3||1;let r2=0;for(let i=0;i<C.length;i+=3){m.x+=C[i]/n;m.y+=C[i+1]/n;m.z+=C[i+2]/n}for(let i=0;i<C.length;i+=3)r2+=((C[i]-m.x)**2+(C[i+1]-m.y)**2+(C[i+2]-m.z)**2)/n;return{P,C:new Float32Array(C),m,r2}}
// how far below its origin it touches the ground as it is turned now. Single tips may dig in: the body itself has to lie on the road, not a panel's corner
const _hlM=new THREE.Matrix4(),_ZR=new V3();
function hullLow(S,g,q=g.quaternion){const e=_hlM.compose(_ZR,q,g.scale).elements,P=S.C,n=P.length/3,Y=new Float32Array(n);if(!n)return 0;for(let k=0;k<n;k++)Y[k]=e[1]*P[k*3]+e[5]*P[k*3+1]+e[9]*P[k*3+2];Y.sort();return Y[Math.floor(n*.09)]}
// the room it takes on the ground: a strip with round ends (centre, direction, half length, half width)
function hullFoot(S,g,y=g.position.y){const P=S.P,e=_hlM.compose(g.position,g.quaternion,g.scale).elements,X=[],Z=[];let mx=0,mz=0;for(let k=0;k<126;k+=3){const x=e[0]*P[k]+e[4]*P[k+1]+e[8]*P[k+2]+e[12],z=e[2]*P[k]+e[6]*P[k+1]+e[10]*P[k+2]+e[14];X.push(x);Z.push(z);mx+=x/42;mz+=z/42}
  let a=0,b=0,c=0;for(let i=0;i<42;i++){const x=X[i]-mx,z=Z[i]-mz;a+=x*x;b+=x*z;c+=z*z}const t=.5*Math.atan2(2*b,a-c),ux=Math.cos(t),uz=Math.sin(t);let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;for(let i=0;i<42;i++){const u=X[i]*ux+Z[i]*uz,w=-X[i]*uz+Z[i]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);w0=Math.min(w0,w);w1=Math.max(w1,w)}
  const r=(w1-w0)*.36,u=(u0+u1)/2,w=(w0+w1)/2;return{x:u*ux-w*uz,z:u*uz+w*ux,ux,uz,r,l:Math.max(0,(u1-u0)/2-r),y}}
const _wq=new Q4(),_lieQ=new Q4(),_lieV=new V3(),_lieP=new V3(),_lieX=new V3(1,0,0),_lieZ=new V3(0,0,1);
// its middle in the world: what lies under that is its ground (its origin, between the feet, may well be below it)
const lieMid=(S,g)=>_lieV.copy(S.m).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion).add(g.position);
// a body on the ground rolls over, by its own weight, until it lies: X its state, S its shape. It rolls about its middle and slides clear of walls and of other fallen robots. True: it lies still
function lieRoll(X,S,g,dt){const L=X.ly||(X.ly={x:0,z:0,t:0,gy:-1e9}),q=g.quaternion,p=g.position,k=g.scale.x,up=(a,e)=>{_lieQ.copy(q);if(a)_lieQ.premultiply(_wq.setFromAxisAngle(a,e));return _lieV.copy(S.m).multiplyScalar(k).applyQuaternion(_lieQ).y-hullLow(S,g,_lieQ)},E=.05,c=26/(1.4*S.r2*k*k||1);L.t+=dt;
  const ax=-c*(up(_lieX,E)-up(_lieX,-E))/(2*E),az=-c*(up(_lieZ,E)-up(_lieZ,-E))/(2*E),d=Math.exp(-1.8*dt);L.x=clamp((L.x+ax*dt)*d,-2.5,2.5);L.z=clamp((L.z+az*dt)*d,-2.5,2.5);
  const w=Math.hypot(L.x,L.z);_lieV.copy(S.m).multiplyScalar(k).applyQuaternion(q).add(p);if(w>1e-4)q.premultiply(_wq.setFromAxisAngle(_lieP.set(L.x/w,0,L.z/w),w*dt)).normalize();_lieP.copy(S.m).multiplyScalar(k).applyQuaternion(q);p.x=_lieV.x-_lieP.x;p.z=_lieV.z-_lieP.z;
  if(L.gy<-1e8){lieMid(S,g);L.gy=groundAt(_lieV.x,_lieV.z,_lieV.y+1)}const o=X.tr?0:lieClear(X,S,g,dt,L.gy);lieMid(S,g);L.gy=groundAt(_lieV.x,_lieV.z,Math.max(_lieV.y,L.gy)+1);const fl=L.gy-hullLow(S,g);L.v=(L.v||0)-26*dt;if(p.y>fl)p.y=Math.max(fl,p.y+L.v*dt);else p.y=Math.min(fl,p.y+6*dt);if(p.y<=fl)L.v=0;
  return L.t>6||Math.abs(p.y-fl)<.01&&o<.02&&L.t>.3&&w<.06&&Math.hypot(ax,az)<.5}
// how far a body in the plan reaches along (x,z), from its 42 outermost points
function lieSpan(S,g,D){const e=_hlM.compose(g.position,g.quaternion,g.scale).elements,O=D.map(()=>[1e9,-1e9]);for(let k=0;k<126;k+=3){const P=S.P,x=e[0]*P[k]+e[4]*P[k+1]+e[8]*P[k+2]+e[12],z=e[2]*P[k]+e[6]*P[k+1]+e[10]*P[k+2]+e[14];D.forEach((d,i)=>{const u=x*d[0]+z*d[1];if(u<O[i][0])O[i][0]=u;if(u>O[i][1])O[i][1]=u})}return O}
const LIE_D=[...Array(8)].map((_,i)=>[Math.cos(i*PI/8),Math.sin(i*PI/8)]);
function lieClear(X,S,g,dt,gy){const p=g.position,f=hullFoot(S,g);let mx=0,mz=0;for(const u of[-1,-.5,0,.5,1]){_lieP.set(f.x+f.ux*f.l*u,gy,f.z+f.uz*f.l*u);const x=_lieP.x,z=_lieP.z;if(collide(_lieP,f.r,.6)){if(Math.abs(_lieP.x-x)>Math.abs(mx))mx=_lieP.x-x;if(Math.abs(_lieP.z-z)>Math.abs(mz))mz=_lieP.z-z}}
  const A=lieSpan(S,g,LIE_D);for(const F of FIGHTERS)for(const Y of F.wreck?[F.wreck]:F.halves||[]){const T=Y.pts,h=F.wreck?F.H.root:Y.grp;if(Y===X||!T||F.wreck&&Y.land<0||Math.abs(h.position.y-p.y)>8||Math.hypot(h.position.x-p.x,h.position.z-p.z)>40)continue;
    const B=lieSpan(T,h,LIE_D);let b=1e9,n=0;for(let i=0;i<8;i++){const l=A[i][1]-B[i][0],r=B[i][1]-A[i][0],v=Math.min(l,r);if(v<b){b=v;n=l<r?-i-1:i+1}}if(b>.05){const d=LIE_D[Math.abs(n)-1],m=n<0?-b:b;mx+=d[0]*m;mz+=d[1]*m}}
  // cars are shoved out of its way
  let cr=0;for(const c of props){const dx=c.pos.x-f.x,dz=c.pos.z-f.z,u=clamp(dx*f.ux+dz*f.uz,-f.l,f.l),x=dx-f.ux*u,z=dz-f.uz*u,d=Math.hypot(x,z)||.01,o=f.r*1.2+c.r-d;if(o<.1||Math.abs(c.pos.y-gy)>4)continue;cr=.1;const v=Math.min(7,2+o*3);if(c.rb&&c.rb.rb)c.rb.rb.setLinvel({x:x/d*v,y:c.rb.rb.linvel().y,z:z/d*v},true);else{c.vel.x=x/d*v;c.vel.z=z/d*v}}
  const m=Math.hypot(mx,mz);if(m>1e-3){const o=Math.min(m,5*dt)/m;p.x+=mx*o;p.z+=mz*o}return Math.max(m,cr)}
function updWreck(F,dt){const W=F.wreck,H=F.H,r=H.root,P=F.P,q=r.position;W.t+=dt;W.tr=!!F.tn;
  if(W.lay){if(W.yaw){r.quaternion.premultiply(_wq.setFromAxisAngle(_UP,W.yaw));W.yaw=0}/* a train takes it round the bend */if(W.rest&&!F.tn)return;if(!W.rest&&lieRoll(W,W.pts,r,dt)){W.rest=true;W.fp=hullFoot(W.pts,r,W.ly.gy)}}
  else{if(W.land<0){W.v.y-=26*dt;q.addScaledVector(W.v,dt);W.yaw+=W.spin*dt}W.tilt=Math.min(W.tmax,W.tilt+dt*(W.land<0?W.tv:3));
    _wq.setFromAxisAngle(W.ax,W.tilt);r.quaternion.setFromAxisAngle(_UP,W.yaw).multiply(W.q0).premultiply(_wq);lieMid(W.pts,r);const gy=groundAt(_lieV.x,_lieV.z,_lieV.y+1),fl=gy-hullLow(W.pts,r);
    if(W.land<0){if(q.y<=fl&&W.v.y<0){q.y=fl;if(W.v.y<-4&&!W.b){W.b=1;W.v.y*=-.28;W.v.x*=.45;W.v.z*=.45;W.spin*=.4;puff(q.x,gy+.3,q.z,8,5,1.2)}else{W.land=0;try{sfx.land()}catch(e){}}}else if(W.t>12)W.land=0}
    else{W.land+=dt;q.y=fl}if(W.land>=0&&W.tilt>=W.tmax){W.lay=true;W.yaw=0;W.ly={x:W.ax.x*1.2,z:W.ax.z*1.2,t:0,gy}}}
  P.pos.set(q.x,P.pos.y,q.z);r.updateMatrixWorld(true)}
function wreckEnd(F){F.wreck=null;if(F.halves){for(const d of F.halves){if(d.rb)physDel(d.rb);const i=DEBRIS.indexOf(d);if(i>=0)DEBRIS.splice(i,1);scene.remove(d.grp)}F.halves=null}}
// a half of a robot cut in two: it tumbles as a body, and once it lies still it stays where it is
function halfTick(d,dt){const g=d.grp;if(d.rest)return;/* the two halves measure themselves in different frames */if(!d.pts){if(d.t<(d.sg<0?-1.45:-1.6))return;d.pts=hullPts(g)}let on=false;
  if(d.rb){const v=d.rb.rb.linvel(),w=d.rb.rb.angvel();if(d.t>2||d.t>-1.2&&Math.hypot(v.x,v.y,v.z)<1.6&&Math.hypot(w.x,w.y,w.z)<1.6){d.ly={x:w.x,z:w.z,t:0,gy:-1e9,v:Math.min(0,v.y)};physDel(d.rb)}}
  else on=lieRoll(d,d.pts,g,dt);// the box it tumbled in is gone: from here it goes by its own shape
  if(on){d.rest=true;d.fp=hullFoot(d.pts,g,d.ly.gy)}g.updateMatrixWorld(true);if(d.cut)d.cut.plane.copy(d.cut.local).applyMatrix4(g.matrixWorld)}
// nobody walks through a fallen robot: the living go round it (not on the roof of a train, there is no room)
function corpseKeep(dt){for(const C of FIGHTERS){if(C.P.hp>0)continue;const L=C.wreck?[C.wreck]:C.halves;if(!L||C.tn)continue;for(const W of L){const f=W.fp;if(!f)continue;
    for(const A of FIGHTERS){const a=A.P;if(a.hp<=0||a.thr||a.held||a.state==='down'||A.tn||!A.H.root.visible||a.climbW>0||a.cpO>time||Math.abs(a.pos.y-f.y)>2.5)continue;const dx=a.pos.x-f.x,dz=a.pos.z-f.z,u=dx*f.ux+dz*f.uz,k=clamp(u,-f.l,f.l);let nx=dx-f.ux*k,nz=dz-f.uz*k;const d=Math.hypot(nx,nz),R=f.r+(a.mode==='car'?1.1:.7)*A.H.HSC;if(d>=R)continue;
      // held up between a body and a wall: after a second he climbs over it
      if(!(time-a.cpL<.25)){a.cpT=time;a.cpX=a.pos.x;a.cpZ=a.pos.z}a.cpL=time;if(time-a.cpT>1){if(A.inp.mag>.3&&Math.hypot(a.pos.x-a.cpX,a.pos.z-a.cpZ)<5){a.cpO=time+2;continue}a.cpT=time;a.cpX=a.pos.x;a.cpZ=a.pos.z}
      if(d>1e-3){nx/=d;nz/=d}else{nx=-f.uz;nz=f.ux}const vn=a.vel.x*nx+a.vel.z*nz,o=Math.min(R-d,Math.max(7,-vn*1.05)*dt);a.pos.x+=nx*o;a.pos.z+=nz*o;
      if(vn<0){const vt=a.vel.x*f.ux+a.vel.z*f.uz,g=Math.abs(vt)>.5?Math.sign(vt):u<0?-1:1,s=Math.min(9,-vn)*dt*Math.min(1,Math.abs(-nx*f.uz+nz*f.ux)+.2);a.pos.x+=f.ux*g*s;a.pos.z+=f.uz*g*s}}}}}
function canSeverDead(T){return T&&T.type!=='speed'&&T.P.mode==='robot'&&T.H.bn&&T.H.bn.el}
function deathTick(F,dt){const P=F.P;if(P.hp>0)return;if(!P.exploded&&P.deathT>0){P.deathT-=dt;if(P.deathT<=0)explodeRobot(F)}
  if(P.exploded&&P.burnT>0){P.burnT-=dt;const s=F.H.HSC,k=P.burnT/5;if(F.H.CHARM)for(const m of F.H.CHARM)if(m.userData.ember)m.emissiveIntensity=m.userData.ember*Math.pow(k,3)*(.8+.2*Math.sin(time*9+m.id));const j=()=>(Math.random()-.5)*2*s;if(Math.random()<.42*k)fireFx(P.pos.x+j(),P.pos.y+(.3+Math.random()*1.3)*s,P.pos.z+j(),(1.3+Math.random()*1.3)*s*(.4+.6*k),2);
    if(Math.random()<.085)fxSmoke(P.pos.x+j()*.5,P.pos.y+1.6*s,P.pos.z+j()*.5,(1.3+Math.random()*1.3)*s,fxR(2,3.2),{v:[fxR(-.6,.6),fxR(1.4,2.8),fxR(-.6,.6)],a:.55});if(Math.random()<.06)sparks2(P.pos.x,P.pos.y+2*s,P.pos.z,0,1,0,9,6,1);if(Math.random()<.08*k)fxEmbers(P.pos.x,P.pos.y+1.5*s,P.pos.z,s,2,2.5)}}
function charReset(F){const H=F.H;if(H.CHAR){for(const o of H.CHAR){if(o.userData.charOrig){o.material=o.userData.charOrig;o.userData.charOrig=null}}H.CHAR=[]}H.CHARM=[];
  H.root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.vertexColors&&!(o.geometry.attributes&&o.geometry.attributes.color)){if(o.userData.origMat){o.material=o.userData.origMat;o.userData.origMat=null}else{o.material=o.material.clone();o.material.vertexColors=false}}})}
// blade sounds: 1 = out, 0 = in, 2 = slash
function bladeSfx(k){try{if(k===2){clank(520+Math.random()*120,0,.06);bnoise(.09,.2,5200,3)}else if(k){clank(780,0,.09);clank(1180,.07,.07);bnoise(.12,.15,6000,2)}else{clank(500,0,.06);bnoise(.08,.12,3000,2)}}catch(e){}}
