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
  for(let k=0;k<SPK.n;k++){const it=SPK.items[k],o=k*6;if(it.t<=0){if(P[o]!==0||P[o+3]!==0){for(let j=0;j<6;j++)P[o+j]=0}continue}
    it.t-=dt;it.v.y-=32*dt;it.p.addScaledVector(it.v,dt);if(it.p.y<it.gy+.05){it.p.y=it.gy+.05;it.v.y*=-.35;it.v.x*=.6;it.v.z*=.6}
    const h=Math.max(0,it.t/it.L),tl=.035+.02*h;P[o]=it.p.x;P[o+1]=it.p.y;P[o+2]=it.p.z;P[o+3]=it.p.x-it.v.x*tl;P[o+4]=it.p.y-it.v.y*tl;P[o+5]=it.p.z-it.v.z*tl;
    const r=1,g=.35+.6*h,b=.05+.55*h*h;C[o]=r;C[o+1]=g;C[o+2]=b;C[o+3]=r*.9;C[o+4]=g*.55;C[o+5]=b*.3}
  SPK.geo.attributes.position.needsUpdate=true;SPK.geo.attributes.color.needsUpdate=true}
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
      const o=(y*N+X)*4;if(kind){const g=170+70*n2;D[o]=g;D[o+1]=g*.96;D[o+2]=g*.92;D[o+3]=a*a*235}
      else{const t=Math.min(1,a*1.3+(n2-.5)*.4);D[o]=255;D[o+1]=Math.max(0,Math.min(255,70+190*t));D[o+2]=Math.max(0,Math.min(255,-120+330*t*t));D[o+3]=a*255}}
    x.putImageData(im,0,0);const T=new THREE.CanvasTexture(c);return T};
  EXT={fire:[0,1,2,3].map(i=>mk(i*1.7+.3,0)),smoke:[0,1,2,3].map(i=>mk(i*2.3+5,1))};return EXT}
function exSprite(x,y,z,vx,vy,vz,sz,life,smoke){const T=exTex();if(!T)return;let f=EXF.find(o=>o.t<=0&&o.smoke===smoke);
  if(!f){if(EXF.length>320)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:null,transparent:true,depthWrite:false,blending:THREE.NormalBlending}));s.renderOrder=smoke?2:4;scene.add(s);f={s,t:0,v:new V3(),smoke};EXF.push(f)}
  const arr=smoke?T.smoke:T.fire;f.s.material.map=arr[Math.random()*arr.length|0];f.s.material.needsUpdate=true;
  f.t=f.L=life;f.sz=sz;f.rot=(Math.random()-.5)*1.2;f.s.visible=true;f.s.position.set(x,y,z);f.v.set(vx,vy,vz);f.s.material.rotation=Math.random()*6.3}
function updExplo(dt){for(const f of EXF){if(f.t<=0)continue;f.t-=dt;if(f.t<=0){f.s.visible=false;continue}const u=1-f.t/f.L,m=f.s.material;
    f.s.position.addScaledVector(f.v,dt);f.v.multiplyScalar(Math.pow(f.smoke?.45:.04,dt));m.rotation+=f.rot*dt;
    if(f.smoke){f.v.y+=1.6*dt;f.s.scale.setScalar(f.sz*(.55+u*1.4));const c=.22+.2*u;m.color.setRGB(c,c*.95,c*.9);m.opacity=.42*(1-u)*Math.min(1,u*5)}
    else{f.s.scale.setScalar(f.sz*(.55+u*.9));const k=1-u;m.color.setRGB(1,.42+.58*k*k,.12+.88*k*k*k);m.opacity=Math.min(1,1.6*k)*(u<.06?u/.06:1)}}
  if(exLight&&exLight.intensity>0){exLight.intensity=Math.max(0,exLight.intensity-dt*exLight.userData.k)}}
// warm-up (runs once at load): adding a light or first using an effect material later would compile shaders mid-fight and freeze a frame
function fxWarmup(){try{if(!exLight){exLight=new THREE.PointLight(0xffa040,0,60,2);exLight.position.set(0,-500,0);scene.add(exLight)}sparkInit();
  const c=camera.position,f=new V3();camera.getWorldDirection(f);const x=c.x+f.x*6,y=c.y+f.y*6,z=c.z+f.z*6;
  exSprite(x,y,z,0,0,0,.01,.2,false);exSprite(x,y,z,0,0,0,.01,.2,true);fireFx(x,y,z,.01,0);sparks2(x,y,z,0,1,0,2,1,.1)}catch(e){}}
function deathBoom(x,y,z,sc){try{bnoise(1.1,.55,240,1);bnoise(.5,.35,900,1,.02);tone(55,.9,'sawtooth',.16,28);tone(90,.5,'square',.07,40,.05)}catch(e){}
  // fireball: a tight bright core plus licks of flame thrown out
  for(let k=0;k<10;k++)exSprite(x+(Math.random()-.5)*sc,y+(Math.random()-.5)*sc,z+(Math.random()-.5)*sc,(Math.random()-.5)*3,1+Math.random()*2,(Math.random()-.5)*3,(2.4+Math.random()*1.8)*sc,.34+Math.random()*.18,false);
  for(let k=0;k<18;k++){const a=Math.random()*6.283,e=Math.random()*1.1-.1,sp=(4+Math.random()*7)*sc;exSprite(x,y,z,Math.cos(a)*Math.cos(e)*sp,Math.abs(Math.sin(e))*sp*.7+2,Math.sin(a)*Math.cos(e)*sp,(1.6+Math.random()*1.8)*sc,.4+Math.random()*.35,false)}
  // smoke rises after the flash, thin enough to see through
  for(let k=0;k<14;k++){const a=Math.random()*6.283,r=Math.random()*1.4*sc;exSprite(x+Math.cos(a)*r,y+Math.random()*1.2*sc,z+Math.sin(a)*r,Math.cos(a)*1.8,2+Math.random()*2.5,Math.sin(a)*1.8,(2+Math.random()*2.2)*sc,1.6+Math.random()*1.4,true)}
  sparks2(x,y,z,0,.6,0,110,18*Math.sqrt(sc),1.3);
  if(!exLight){exLight=new THREE.PointLight(0xffa040,0,60,2);scene.add(exLight)}exLight.position.set(x,y+1,z);exLight.intensity=4;exLight.distance=26*sc;exLight.userData.k=9;
  const PL=FIGHTERS[0];if(PL)shake=Math.max(shake,Math.max(.15,.8-PL.P.pos.distanceTo(_exV.set(x,y,z))/60));
  strike(x,y,z,5*sc,0,0,26,14);try{pushCarsNear(x,y,z,5*sc,0,0,34);breakNear(x,y,z,3.5*sc,0,0,34)}catch(e){}}
// a destroyed robot blows apart: fireball, scorched hull, panels and limbs thrown off, burns for a while
function explodeRobot(T){const P=T.P,H=T.H,s=H.HSC;if(P.exploded)return;P.exploded=true;P.burnT=5;const c=P.pos.clone();c.y+=2.2*s;deathBoom(c.x,c.y,c.z,s);
  setTimeout(()=>{try{deathBoom(c.x+(Math.random()-.5)*1.5*s,c.y+1.2*s,c.z+(Math.random()-.5)*1.5*s,s*.55)}catch(e){}},170);hitstop=Math.max(hitstop,.04);
  // the heavy work is spread over the next frames (one step per frame) so the blast never freezes the game
  if(!T.split){const rnd=()=>new V3(Math.random()-.5,.4,Math.random()-.5).normalize(),steps=[];
    steps.push(()=>{const DM=dmgInit(T);let k=0;for(const e of DM.P){if(e.p.lost||!e.det||k>=6)continue;if(Math.random()<.7){tearOff(T,e,rnd());k++}}chips(T,c.x,c.y,c.z,rnd(),10)});
    if(canSeverDead(T))for(const[kk,ss]of LIMBS)if(Math.random()<.6)steps.push(()=>sever(T,kk,ss,rnd(),false));
    steps.push(()=>scorchRobot(T));steps.push(()=>corpse(T));
    const run=()=>{const f=steps.shift();if(!f||!P.exploded)return;try{f()}catch(e){}if(steps.length)requestAnimationFrame(run)};requestAnimationFrame(run)}}
function scorchRobot(T){const H=T.H;{
    // scorch: swap every material for a darkened copy (restored on reset)
    const cache=new Map();H.CHAR=H.CHAR||[];H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material)||o.userData.charOrig)return;let d=cache.get(o.material);
      if(!d){d=o.material.clone();const k=.07+Math.random()*.1;if(d.color){d.color.multiplyScalar(k).lerp(SOOT,.7)}if('roughness'in d)d.roughness=Math.min(1,(d.roughness||.5)+.45);if('metalness'in d)d.metalness=(d.metalness||0)*.5;
        if('clearcoat'in d&&d.clearcoat>0)d.clearcoat=.001;/* keep the clearcoat define: no shader recompile */redetail(d);if(d.emissive){d.emissive.setRGB(1,.22,.03);d.emissiveIntensity=.05+Math.random()*.08;d.userData.ember=d.emissiveIntensity}cache.set(o.material,d);(H.CHARM=H.CHARM||[]).push(d)}
      o.userData.charOrig=o.material;o.material=d;H.CHAR.push(o)})}}
const SOOT=new THREE.Color(0x0e0a08);
// the wreck becomes one rigid body: it is thrown by the blast, tumbles and settles (removed with the round's debris)
function corpse(T,kick){try{const H=T.H;if(!PHYS.ok||T.split)return;H.root.updateMatrixWorld(true);const g=H.root.clone(true);scene.add(g);g.updateMatrixWorld(true);H.root.visible=false;T.split=true;
  const B=localBox(g),gy=groundAt(g.position.x,g.position.z,g.position.y+2);if(g.position.y+B.min.y<gy+.05){g.position.y=gy+.05-B.min.y;g.updateMatrixWorld(true)}
  const nd={grp:g,small:true,phys:true,t:-6,h:1,kind:'frag'};DEBRIS.push(nd);const k=kick||new V3((Math.random()-.5),0,(Math.random()-.5)).normalize();
  physAdd(nd,'deb',{p:g.position,q:g.quaternion,shapes:[boxShape(B,.6,1)],v:{x:k.x*4,y:6,z:k.z*4},w:{x:k.z*3+(Math.random()-.5)*2,y:(Math.random()-.5)*2,z:-k.x*3+(Math.random()-.5)*2},ccd:true,gm:8,rad:2,temp:true,fr:.9,rs:.1,ld:.1,ad:.5,grp:PG_H,sync:grpSync(g)}).retT=12}catch(e){}}
function canSeverDead(T){return T&&T.type!=='speed'&&T.P.mode==='robot'&&T.H.bn&&T.H.bn.el}
function deathTick(F,dt){const P=F.P;if(P.hp>0)return;if(!P.exploded&&P.deathT>0){P.deathT-=dt;if(P.deathT<=0)explodeRobot(F)}
  if(P.exploded&&P.burnT>0){P.burnT-=dt;const s=F.H.HSC,k=P.burnT/5;if(F.H.CHARM)for(const m of F.H.CHARM)if(m.userData.ember)m.emissiveIntensity=m.userData.ember*Math.pow(k,3)*(.8+.2*Math.sin(time*9+m.id));if(Math.random()<.6*k){fireFx(P.pos.x+(Math.random()-.5)*2*s,P.pos.y+(.5+Math.random()*1.5)*s,P.pos.z+(Math.random()-.5)*2*s,(1+Math.random())*s*k,1.5)}
    if(Math.random()<.12){exSprite(P.pos.x,P.pos.y+1.5*s,P.pos.z,(Math.random()-.5)*1.5,2+Math.random()*2,(Math.random()-.5)*1.5,(1.2+Math.random()*1.4)*s,2,true)}if(Math.random()<.05)sparks2(P.pos.x,P.pos.y+2*s,P.pos.z,0,1,0,6,5,1)}}
function charReset(F){const H=F.H;if(H.CHAR){for(const o of H.CHAR){if(o.userData.charOrig){o.material=o.userData.charOrig;o.userData.charOrig=null}}H.CHAR=[]}H.CHARM=[];
  H.root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.vertexColors&&!(o.geometry.attributes&&o.geometry.attributes.color)){if(o.userData.origMat){o.material=o.userData.origMat;o.userData.origMat=null}else{o.material=o.material.clone();o.material.vertexColors=false}}})}
// blade sounds: 1 = out, 0 = in, 2 = slash
function bladeSfx(k){try{if(k===2){clank(520+Math.random()*120,0,.06);bnoise(.09,.2,5200,3)}else if(k){clank(780,0,.09);clank(1180,.07,.07);bnoise(.12,.15,6000,2)}else{clank(500,0,.06);bnoise(.08,.12,3000,2)}}catch(e){}}
