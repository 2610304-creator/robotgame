// ---------- impact sparks, death explosions ----------
// sparks: streaks drawn as line segments (head at the spark, tail along its velocity), white-hot to orange, bouncing on the ground
const SPK={n:900,i:0,items:null,geo:null};
function sparkInit(){if(SPK.geo)return;const g=new THREE.BufferGeometry(),P=new Float32Array(SPK.n*6),C=new Float32Array(SPK.n*6);
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:1,depthWrite:false}));m.frustumCulled=false;m.renderOrder=3;scene.add(m);
  SPK.geo=g;SPK.items=[];for(let k=0;k<SPK.n;k++)SPK.items.push({t:0,L:1,p:new V3(),v:new V3(),gy:0})}
function sparks2(x,y,z,dx,dy,dz,n,sp,spread){sparkInit();const gy=groundAt(x,z,y+1);for(let k=0;k<n;k++){const it=SPK.items[SPK.i];SPK.i=(SPK.i+1)%SPK.n;
  it.t=it.L=.25+Math.random()*.55;it.gy=gy;it.p.set(x,y,z);const s2=sp*(.35+Math.random()*.9);
  it.v.set(dx*s2+(Math.random()-.5)*spread*sp,dy*s2+(Math.random()-.2)*spread*sp,dz*s2+(Math.random()-.5)*spread*sp)}}
function updSparks(dt){if(!SPK.geo)return;const P=SPK.geo.attributes.position.array,C=SPK.geo.attributes.color.array;
  let any=false;for(let k=0;k<SPK.n;k++){const it=SPK.items[k],o=k*6;if(it.t<=0){if(P[o]!==0||P[o+3]!==0){any=true;for(let j=0;j<6;j++)P[o+j]=0}continue}
    any=true;    it.t-=dt;it.v.y-=32*dt;it.p.addScaledVector(it.v,dt);if(it.p.y<it.gy+.05){it.p.y=it.gy+.05;it.v.y*=-.35;it.v.x*=.6;it.v.z*=.6}
    const h=Math.max(0,it.t/it.L),tl=.035+.02*h;P[o]=it.p.x;P[o+1]=it.p.y;P[o+2]=it.p.z;P[o+3]=it.p.x-it.v.x*tl;P[o+4]=it.p.y-it.v.y*tl;P[o+5]=it.p.z-it.v.z*tl;
    const r=1,g=.35+.6*h,b=.05+.55*h*h;C[o]=r;C[o+1]=g;C[o+2]=b;C[o+3]=r*.9;C[o+4]=g*.55;C[o+5]=b*.3}
  if(any){SPK.geo.attributes.position.needsUpdate=true;SPK.geo.attributes.color.needsUpdate=true}}
// a hit: hot flash + a spray of sparks thrown back off the struck surface
function sparkHit(x,y,z,dir,amt){const n=Math.min(70,8+amt*.45|0);sparks2(x,y,z,-dir.x*.7,.35,-dir.z*.7,n,7+amt*.06,.9);if(glowTex){fireFx(x,y,z,1+Math.min(2,amt*.02),0)}}
// explosions: fireball sprites that swell and cool into rising dark smoke
// explosions: noisy, ragged fire and smoke billboards (procedural textures), additive fireball core, soft translucent smoke
const EXF=[],_exV=new V3();let exLight=null,EXT=null;
function exTex(){if(EXT||!HAS_DOM)return EXT;const N=128,mk=(seed,kind)=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),D=im.data;
    const G=16,h=(i,j,o)=>{const v=Math.sin((i*127.1+j*311.7+seed*74.7+o*19.3))*43758.5453;return v-Math.floor(v)},
      vn=(u,v,o)=>{const i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j,s=t=>t*t*(3-2*t),a=h(i%G,j%G,o),b=h((i+1)%G,j%G,o),cc=h(i%G,(j+1)%G,o),d=h((i+1)%G,(j+1)%G,o);return a+(b-a)*s(fu)+(cc-a)*s(fv)+(a-b-cc+d)*s(fu)*s(fv)},
      fbm=(u,v)=>{let s=0,a=.5,f=1;for(let k=0;k<5;k++){s+=a*vn(u*f,v*f,k);a*=.5;f*=2}return s};
    for(let y=0;y<N;y++)for(let X=0;X<N;X++){const u=X/N*2-1,v=y/N*2-1,r=Math.hypot(u,v),n=fbm(X/N*4+seed,y/N*4),n2=fbm(X/N*9+seed*3,y/N*9);
      // ragged edge: the radius cut-off wobbles with noise, the inside is broken into billows
      let a=Math.max(0,1-(r/(.55+.42*n)))*1.15;a=Math.min(1,a)*(kind?(.45+.75*n2):(.55+.6*n2));a=Math.max(0,Math.min(1,a));
      const o=(y*N+X)*4;if(kind===2){const g=Math.min(255,120+190*n2);D[o]=D[o+1]=D[o+2]=g;D[o+3]=Math.min(1,a*2.6)*250}
      else if(kind){const g=170+70*n2;D[o]=g;D[o+1]=g*.96;D[o+2]=g*.92;D[o+3]=a*a*235}
      else{const t=Math.min(1,a*1.3+(n2-.5)*.4);D[o]=255;D[o+1]=Math.max(0,Math.min(255,70+190*t));D[o+2]=Math.max(0,Math.min(255,-120+330*t*t));D[o+3]=a*255}}
    x.putImageData(im,0,0);const T=new THREE.CanvasTexture(c);return T};
  EXT={fire:[0,1,2,3].map(i=>mk(i*1.7+.3,0)),smoke:[0,1,2,3].map(i=>mk(i*2.3+5,1)),ice:[0,1,2].map(i=>mk(i*1.9+9,2))};return EXT}
function exSprite(x,y,z,vx,vy,vz,sz,life,smoke){const T=exTex();if(!T)return;let f=EXF.find(o=>o.t<=0&&o.smoke===smoke);
  if(!f){if(EXF.length>320)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.fire[0],transparent:true,depthWrite:false,blending:THREE.NormalBlending}));s.renderOrder=smoke?2:4;scene.add(s);f={s,t:0,v:new V3(),smoke};EXF.push(f)}
  const arr=smoke?T.smoke:T.fire;f.s.material.map=arr[Math.random()*arr.length|0];
  f.t=f.L=life;f.sz=sz;f.rot=(Math.random()-.5)*1.2;f.s.visible=true;f.s.position.set(x,y,z);f.v.set(vx,vy,vz);f.s.material.rotation=Math.random()*6.3;f.ice=0;f.lt=1;return f}
function updExplo(dt){for(const f of EXF){if(f.t<=0)continue;f.t-=dt;if(f.t<=0){f.s.visible=false;continue}const u=1-f.t/f.L,m=f.s.material;
    f.s.position.addScaledVector(f.v,dt);f.v.multiplyScalar(Math.pow(f.smoke?.45:.04,dt));m.rotation+=f.rot*dt;
    if(f.ice){// concrete round (16a): 1 = blue-white blast cloud, 2 = the flash inside it
      const o=1-(1-u)*(1-u)*(1-u);f.s.scale.setScalar(f.sz*(.5+o*.9));if(f.ice>1){m.color.setRGB(1,1,1);m.opacity=1-u}else{const b=ss(.0,.3,u),g=ss(.5,1,u);m.color.setRGB(1-.55*b+.08*g,1-.38*b-.08*g,1-.35*g);m.opacity=Math.min(1,(1-u)*2.2)}continue}
    if(f.smoke){f.v.y+=1.6*dt;f.s.scale.setScalar(f.sz*(.55+u*1.4));const c=(.22+.2*u)*f.lt;m.color.setRGB(c,c*.95,c*.9);m.opacity=(f.lt>1?.72:.42)*(1-u)*Math.min(1,u*5)}
    else{f.s.scale.setScalar(f.sz*(.55+u*.9));const k=1-u;m.color.setRGB(1,.42+.58*k*k,.12+.88*k*k*k);m.opacity=Math.min(1,1.6*k)*(u<.06?u/.06:1)}}
  if(exLight&&exLight.intensity>0){exLight.intensity=Math.max(0,exLight.intensity-dt*exLight.userData.k)}}
// warm-up (runs once at load): adding a light or first using an effect material later would compile shaders mid-fight and freeze a frame
function fxWarmup(){try{if(!exLight){exLight=new THREE.PointLight(0xffa040,0,60,2);exLight.position.set(0,-500,0);scene.add(exLight)}sparkInit();
  const c=camera.position,f=new V3();camera.getWorldDirection(f);const x=c.x+f.x*6,y=c.y+f.y*6,z=c.z+f.z*6;
  for(let k=0;k<30;k++){if(k<14)exSprite(x,y,z,0,0,0,.01,.2,false);if(k<10)exSprite(x,y,z,0,0,0,.01,.2,true);fireFx(x,y,z,.01,0)}sparks2(x,y,z,0,1,0,2,1,.1);chipInit()}catch(e){}}
// every shader variant the fight can need (dented = vertex colours, cut in half = clipping plane, both) on tiny hidden boxes: compiled in the
// background and drawn once (bootWarm), so no frame ever waits for a shader compile during play
function fxVariants(){try{renderer.localClippingEnabled=true;const tmp=new THREE.Group(),geo=new THREE.BoxGeometry(.01,.01,.01),pl=new THREE.Plane(new V3(0,1,0),0),seen=new Set();
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
    const add=m=>{const o=new THREE.Mesh(geo,m);o.position.set(0,-900,0);o.frustumCulled=false;o.castShadow=true;tmp.add(o)};
    for(const k in ALL){scorchPrep(ALL[k].H);for(const d of ALL[k].H.SCM.values())add(d)}
    for(const k in ALL)ALL[k].H.root.traverse(o=>{if(!o.isMesh)return;for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(!m||seen.has(m)||!m.clone)continue;seen.add(m);
      const vc=dentMat(m);add(vc);
      for(const b of[m,vc]){const c=b.clone();c.clippingPlanes=[pl];c.side=THREE.DoubleSide;add(redetail(c))}}});
    for(const b of[0,1]){const K=stumpKit(b);for(const g of[...K.sh,K.cap,K.rod,K.slv,...K.w.map(w=>w.g)]){const o=new THREE.Mesh(g,mGun);o.position.set(0,-900,0);o.frustumCulled=false;o.castShadow=true;tmp.add(o)}}
    return tmp}catch(e){return new THREE.Group()}}
function deathBoom(x,y,z,sc){try{bnoise(.5,.4,320,1);tone(70,.4,'sawtooth',.1,35)}catch(e){}
  // small blast from the chest: a few flame licks, a little see-through smoke, sparks
  for(let k=0;k<4;k++)exSprite(x+(Math.random()-.5)*.4*sc,y+(Math.random()-.5)*.4*sc,z+(Math.random()-.5)*.4*sc,(Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2,(1+Math.random()*.6)*sc,.3+Math.random()*.12,false);
  for(let k=0;k<6;k++){const a=Math.random()*6.283,sp=(2.5+Math.random()*3)*sc;exSprite(x,y,z,Math.cos(a)*sp,1+Math.random()*2,Math.sin(a)*sp,(.6+Math.random()*.6)*sc,.3+Math.random()*.2,false)}
  for(let k=0;k<4;k++)exSprite(x+(Math.random()-.5)*sc,y+.3*sc,z+(Math.random()-.5)*sc,(Math.random()-.5)*1.2,1.5+Math.random()*1.5,(Math.random()-.5)*1.2,(1+Math.random())*sc,1.2+Math.random()*.8,true);
  sparks2(x,y,z,0,.5,0,40,10*Math.sqrt(sc),1.2);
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
    if(canSeverDead(T))for(const[kk,ss]of LIMBS)if(Math.random()<.6)steps.push(()=>sever(T,kk,ss,rnd(),false,true));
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
  const a=Math.random()*PI*2,k=new V3(Math.cos(a),0,Math.sin(a));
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
  if(P.exploded&&P.burnT>0){P.burnT-=dt;const s=F.H.HSC,k=P.burnT/5;if(F.H.CHARM)for(const m of F.H.CHARM)if(m.userData.ember)m.emissiveIntensity=m.userData.ember*Math.pow(k,3)*(.8+.2*Math.sin(time*9+m.id));if(Math.random()<.25*k){fireFx(P.pos.x+(Math.random()-.5)*2*s,P.pos.y+(.5+Math.random()*1.5)*s,P.pos.z+(Math.random()-.5)*2*s,(1+Math.random())*s*k,1.5)}
    if(Math.random()<.04){exSprite(P.pos.x,P.pos.y+1.5*s,P.pos.z,(Math.random()-.5)*1.5,2+Math.random()*2,(Math.random()-.5)*1.5,(1.2+Math.random()*1.4)*s,2,true)}if(Math.random()<.05)sparks2(P.pos.x,P.pos.y+2*s,P.pos.z,0,1,0,6,5,1)}}
function charReset(F){const H=F.H;if(H.CHAR){for(const o of H.CHAR){if(o.userData.charOrig){o.material=o.userData.charOrig;o.userData.charOrig=null}}H.CHAR=[]}H.CHARM=[];
  H.root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.vertexColors&&!(o.geometry.attributes&&o.geometry.attributes.color)){if(o.userData.origMat){o.material=o.userData.origMat;o.userData.origMat=null}else{o.material=o.material.clone();o.material.vertexColors=false}}})}
// blade sounds: 1 = out, 0 = in, 2 = slash
function bladeSfx(k){try{if(k===2){clank(520+Math.random()*120,0,.06);bnoise(.09,.2,5200,3)}else if(k){clank(780,0,.09);clank(1180,.07,.07);bnoise(.12,.15,6000,2)}else{clank(500,0,.06);bnoise(.08,.12,3000,2)}}catch(e){}}
