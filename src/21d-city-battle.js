// ---------- city battle (V353): the squad fight on the grand avenue of map 2, staged like a short film scene ----------
// CB (declared in 09d6d) is the switch. A round: cbStart -> cbIntro (three camera cuts: the enemy column drives out from the tower, the hero
// arrives and transforms, the enemies transform) -> the ordinary squad fight -> cbGame's slow last blow -> the result screen.
// CB.mov: the CPU plays the hero too and cbCam cuts between camera angles (a scene to watch or to film); otherwise the player's own camera runs.
// The black pylons between r 300 and 1600 break (cbHit from breakNear): stump, two big pieces across the road, the top shatters (cbFall).
const CBS=Math.SQRT1_2,cbP=(r,u)=>[OW2X+CBS*r+CBS*u,OW2Z+CBS*r-CBS*u],cbR=(x,z)=>[(x-OW2X+z-OW2Z)*CBS,(x-OW2X-z+OW2Z)*CBS];
const CBK={n:6,hp:110,cut:[[9,.25,.15],[27,-.3,.2],[45,.2,-.25]],py:new Map(),used:[],G:null,I:[],rub:null,R:[],ri:0,cars:null,CL:[]};
// ---- the broken pylon's parts: the model cut by slanted planes, the cuts closed with rough concrete ----
function cbClip(tris,pl,up){const out=[],f=v=>(v[1]-(pl[0]+pl[1]*v[0]+pl[2]*v[2]))*up;
  for(const T of tris){const P=[];for(let i=0;i<3;i++){const a=T[i],b=T[(i+1)%3],fa=f(a),fb=f(b);if(fa>=0)P.push(a);if(fa>=0!==fb>=0){const t=fa/(fa-fb);P.push(a.map((q,k)=>q+(b[k]-q)*t))}}
    for(let i=1;i+1<P.length;i++)out.push([P[0],P[i],P[i+1]])}return out}
function cbCap(pl,up,L){const rect=[[-5.6,6.2,3.7],[-6.7,-5.5,3.2]];if(pl[0]<40)rect.push([6.1,8.4,2.3]);const h=(x,z)=>pl[0]+pl[1]*x+pl[2]*z;
  for(const [x0,x1,zz] of rect){const nx=x1-x0>5?7:1,nz=x1-x0>5?5:2,V=[];for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=lerp(x0,x1,i/nx),z=lerp(-zz,zz,j/nz),e=i&&j&&i<nx&&j<nz;V.push([x,h(x,z)+(e?up*(-.2+1.5*Math.abs(Math.sin(i*12.9+j*78.2+pl[0])*43.7%1)):0),z])}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j,b=a+1,c=a+nz+1,d=c+1;for(const t of[[a,b,c],[c,b,d]])L.push(...V[t[0]],...(up>0?[...V[t[1]],...V[t[2]]]:[...V[t[2]],...V[t[1]]]))}}}
function cbBuild(){if(CBK.G)return;const g=CBK.G=new THREE.Group(),n=CBK.n,C=CBK.cut,
    inst=(geo,m,k,sh)=>{const I=new THREE.InstancedMesh(geo,m,k);I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(k*3).fill(1),3);for(let i=0;i<k;i++)I.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));I.frustumCulled=false;I.castShadow=sh;I.receiveShadow=true;g.add(I);return I};
  const parts=[[null,C[0]],[C[0],C[1]],[C[1],C[2]],[C[2],null],[C[0],null]/* 4: all above the stump, whole while it falls */];CBK.I=parts.map(()=>[]);
  for(const S of GAV.pm){const geo=S.geometry,at=Object.keys(geo.attributes),ix=geo.index,N=ix?ix.count:geo.attributes.position.count,sz=at.map(k=>geo.attributes[k].itemSize),T=[];at.sort((a,b)=>(b==='position')-(a==='position'));
    const vert=i=>{const v=[];for(const k of at){const A=geo.attributes[k],q=[A.getX(i),A.itemSize>1?A.getY(i):0,A.itemSize>2?A.getZ(i):0,A.itemSize>3?A.getW(i):0],c=(A.array||A.data.array).constructor,d=A.normalized?(c===Uint8Array?255:c===Int8Array?127:c===Uint16Array?65535:32767):1;for(let j=0;j<A.itemSize;j++)v.push(q[j]/d)}return v};
    for(let i=0;i<N;i+=3)T.push([0,1,2].map(j=>vert(ix?ix.getX(i+j):i+j)));
    parts.forEach(([lo,hi],k)=>{if(k===3)return;let t=T;if(lo)t=cbClip(t,lo,1);if(hi)t=cbClip(t,hi,-1);if(!t.length)return;const G2=new THREE.BufferGeometry();let o=0;for(const a of at){const s=geo.attributes[a].itemSize,L=[];for(const tr of t)for(const v of tr)for(let j=0;j<s;j++)L.push(v[o+j]);G2.setAttribute(a,new THREE.Float32BufferAttribute(L,s));o+=s}
      CBK.I[k].push(inst(G2,S.material,n,true))})}
  const mc=new THREE.MeshStandardMaterial({color:0x272421,roughness:1,metalness:0,flatShading:true});
  parts.forEach(([lo,hi],k)=>{if(k===3)return;const L=[];if(lo)cbCap(lo,-1,L);if(hi)cbCap(hi,1,L);const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(L,3));q.computeVertexNormals();CBK.I[k].push(inst(q,mc,n,true))});
  const rk=fxdGeo('lump');
  CBK.rub=inst(rk,new THREE.MeshStandardMaterial({color:0x1b1a19,roughness:1,metalness:0,vertexColors:true}),260,true);for(let i=0;i<260;i++)CBK.R.push({s:0});
  if(PV&&PV.NEAR){CBK.cars=PV.NEAR.map(I=>inst(I.geometry,I.material,4,false));CBK.far=inst(PV.far,PV.mFar,16,false);/* the real model close by, the light one further off; one plain shape throws all the shadows */CBK.shd=inst(PV.far,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),16,true)}
  g.position.set(OW2X,0,OW2Z);g.visible=false;scene.add(g);g.updateMatrixWorld(true);insOwn(g)}
const _cbM=new THREE.Matrix4(),_cbN=new THREE.Matrix4(),_cbQ=new Q4(),_cbV=new V3(),_cbW=new V3(),_cbZ=new THREE.Matrix4().makeScale(0,0,0),_cbF=new V3(),CBPV=[-6.7,9,0];
function cbSet(k,s,M){for(const I of CBK.I[k]){I.setMatrixAt(s,M);I.instanceMatrix.needsUpdate=true}}
function cbRub(x,y,z,vx,vy,vz,s){const q=CBK.R[CBK.ri];CBK.ri=(CBK.ri+1)%260;Object.assign(q,{s,x,y,z,vx,vy,vz,a:Math.random()*6,w:(Math.random()-.5)*9,ax:new V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),on:true,k:.6+Math.random()*.7})}
function cbFloor(x,z){const a=x-OW2X,b=z-OW2Z,u=Math.abs(a-b)*CBS,r=(a+b)*CBS;if(r<GAV.R0||r>GAV.R1)return -900;return GAV.Y0+(u<33?0:u<50.5?.7:-900)}
function cbSmoke(x,y,z,sz,life,v=4,lt=1){const a=Math.random()*6.283,q=Math.random()*v;if(lt>1.5)fxAdd('puff',x,y,z,sz*.9,life*1.3,{v:[Math.cos(a)*q,fxR(.5,2.5),Math.sin(a)*q],c:fxTint(),a:.8,drag:1.3});else fxSmoke(x,y,z,sz*.9,life*1.2,{v:[Math.cos(a)*q,fxR(.6,2.4),Math.sin(a)*q]})}
// ---- a blow on a pylon; true when it was touched ----
function cbHit(x,y,z,rad,dx,dz,pow,by){const [r,u]=cbR(x,z),e=u>0?1:-1,i=Math.round((r-GAV.R0)/GAV.L-.5),R=rad+1.3;if(r<300||r>1600||y<GAV.Y0-1||y>GAV.Y0+61)return 0;
  if(Math.abs(r-(GAV.R0+(i+.5)*GAV.L))>5.2+R||Math.abs(Math.abs(u)-GAV.PX)>7+R)return 0;const k=i*2+(e<0?1:0),q=CBK.py.get(k)||{hp:CBK.hp,i,e};CBK.py.set(k,q);if(q.f)return y<GAV.Y0+9?1:0;
  q.hp-=pow<=12?pow*.5:pow;const n=pow>12?5:1;for(let j=0;j<n;j++)cbRub(x-dx,y,z-dz,-dx*4+(Math.random()-.5)*7,2+Math.random()*6,-dz*4+(Math.random()-.5)*7,.16+Math.random()*.3);if(pow>12)puff(x,y,z,4,4,1.2);
  if(q.hp<=0)cbFall(k,q,by);return 1}
function cbFall(k,q,by){const o=CBK.py.get(k^1);if(q.f||CBK.used.length>=CBK.n||(o&&o.f)){q.hp=CBK.hp;return false}/* never both sides of one bay: the road stays open */
  q.f=1;q.t=0;q.th=.02;q.w=.16;q.s=CBK.used.length;q.by=by;CBK.used.push(q);q.k=k;q.M=GAV.py[k];for(const I of GAV.pm){I.setMatrixAt(k,_cbZ);I.instanceMatrix.needsUpdate=true}
  cbSet(0,q.s,q.M);cbSet(4,q.s,q.M);const C=GAV.pc[k];q.c0=C.map(c=>[c.y0,c.h]);C[1].h=GAV.Y0+9;C[2].y0=-999;C[2].h=-998;C.forEach(physDropCol);
  const [x,z]=cbP(GAV.R0+(q.i+.5)*GAV.L,q.e*(GAV.PX-6));q.x=x;q.z=z;for(let j=0;j<7;j++)cbSmoke(x,GAV.Y0+5+Math.random()*6,z,7+Math.random()*5,1.6+Math.random(),4,1.9);sparks2(x,GAV.Y0+9,z,0,.6,0,50,16,1);
  for(let j=0;j<14;j++)cbRub(x,GAV.Y0+7+Math.random()*4,z,(Math.random()-.5)*16,3+Math.random()*9,(Math.random()-.5)*16,.3+Math.random()*.8);
  try{bnoise(1.6,.5,110,.8);tone(48,1.4,'sawtooth',.12,28)}catch(e){}shake=Math.max(shake,.35);CB.last=q;if(CB.mov&&cbNear(x,z)<130)cbShot('fall');return true}
function cbNear(x,z){const P=FIGHTERS[0].P.pos;return Math.hypot(P.x-x,P.z-z)}
// where a big piece comes to rest, in the pylon's own frame: on its broad face, across the road
const CBREST=[[1,18,-19.9,.07],[2,36,-40.4,-.1]];
function cbFallTick(dt){for(const q of CBK.used){if(q.f===1){q.t+=dt;q.w+=1.5*30/52*Math.sin(q.th)*dt;q.th+=q.w*dt;
      _cbM.makeTranslation(CBPV[0],CBPV[1],0).multiply(_cbN.makeRotationZ(q.th)).multiply(_cbN.makeTranslation(-CBPV[0],-CBPV[1],0));q.F=_cbM.clone();_cbM.premultiply(q.M);cbSet(4,q.s,_cbM);
      if(Math.random()<.5)cbRub(q.x,GAV.Y0+9,q.z,(Math.random()-.5)*8,2+Math.random()*4,(Math.random()-.5)*8,.2+Math.random()*.5);if(q.th>1.68)cbCrash(q)}
    else if(q.f===2){q.t+=dt;const u=Math.min(1,q.t/.75),fy=u*u,b=q.t>.75?Math.max(0,.5*Math.sin((q.t-.75)/.3*PI)*(q.t<1.05?1:0)):0;
      for(const [j,cy,x,yaw] of CBREST){const c=_cbV.set(.3,cy,0).applyMatrix4(q.F),qa=new Q4().setFromRotationMatrix(q.F),qb=_cbQ.setFromRotationMatrix(_cbN.set(0,-1,0,0, 0,0,1,0, -1,0,0,0, 0,0,0,1)).premultiply(new Q4().setFromAxisAngle(_cbW.set(0,1,0),yaw));
        qa.slerp(qb,Math.min(1,u*1.15));c.set(lerp(c.x,x,u),lerp(c.y,3.4,fy)+b,lerp(c.z,0,u));_cbM.makeRotationFromQuaternion(qa).multiply(_cbN.makeTranslation(-.3,-cy,0));const E=_cbM.elements;E[12]+=c.x;E[13]+=c.y;E[14]+=c.z;cbSet(j,q.s,_cbM.premultiply(q.M))}
      if(!q.th2&&q.t>.75){q.th2=1;cbLand(q)}if(q.t>1.1)q.f=3}}
  let any=false;const I=CBK.rub;for(let i=0;i<260;i++){const q=CBK.R[i];if(!q.on)continue;any=true;q.vy-=30*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.w*dt;const g=cbFloor(q.x,q.z)+q.s*.35;
    if(q.y<g){q.y=g;if(q.vy<-5){q.vy*=-.3;q.vx*=.55;q.vz*=.55;q.w*=.5}else q.on=false}else if(q.y<GAV.Y0-60){q.on=false;q.s=0}
    _cbM.compose(_cbV.set(q.x-OW2X,q.y,q.z-OW2Z),_cbQ.setFromAxisAngle(q.ax,q.a),_cbW.set(q.s,q.s*q.k,q.s*1.2));I.setMatrixAt(i,_cbM)}if(any)I.instanceMatrix.needsUpdate=true}
const cbBay=q=>GAV.R0+(q.i+.5)*GAV.L;
// it strikes the road: the top shatters, dust rolls out, whoever stands under it is floored
function cbCrash(q){q.f=2;q.t=0;cbSet(4,q.s,_cbZ);const r=cbBay(q);
  for(let j=0;j<70;j++){const [x,z]=cbP(r+(Math.random()-.5)*12,q.e*(-3-Math.random()*22));cbRub(x,GAV.Y0+2+Math.random()*7,z,(Math.random()-.5)*26,2+Math.random()*11,(Math.random()-.5)*26,.3+Math.random()*Math.random()*1.5)}
  for(let j=0;j<26;j++){const [x,z]=cbP(r+(Math.random()-.5)*16,q.e*(34-j*2.3));cbSmoke(x,GAV.Y0+1+Math.random()*3,z,9+Math.random()*8,2.6+Math.random()*2,11,2.1)}
  for(const F of FIGHTERS){const P=F.P;if(P.hp<=0)continue;const [a,b]=cbR(P.pos.x,P.pos.z),u=b*q.e;if(Math.abs(a-r)<9.5&&u<34&&u>-25&&P.pos.y<GAV.Y0+12){const s=a>r?1:-1;let A=q.by;if(!A||A===F||(A.isPlayer===F.isPlayer))A=opponentsOf(F)[0]||F;damage(A,F,75,new V3(CBS*s,0,CBS*s),'down',P.pos.x,P.pos.y+5,P.pos.z);const p=cbP(r+s*10,b);P.pos.x=p[0];P.pos.z=p[1]}}
  const [x,z]=cbP(r,q.e*5);strike(x,GAV.Y0+1,z,16,0,0,22,9);const d=cbNear(x,z);shake=Math.max(shake,clamp(1.5-d/110,.2,1.3));if(d<90)cbSlow(.9,.4);try{bnoise(2.2,.7,90,.7);tone(36,1.2,'sawtooth',.2,22);noise(.9,.5,700)}catch(e){}}
function cbLand(q){for(const [j,cy,x,yaw] of CBREST){const p=cbP(cbBay(q),q.e*(GAV.PX+x));q.fc=q.fc||[];const c=OW2W.rb(p[0],p[1],18.4,14.2,GAV.a+yaw,GAV.Y0-1,GAV.Y0+7.4);q.fc.push(c)}shake=Math.max(shake,.4);try{sfx.slam()}catch(e){}}
function cbMend(){for(const q of CBK.used){for(let j=0;j<5;j++)if(j!==3)cbSet(j,q.s,_cbZ);for(const I of GAV.pm){I.setMatrixAt(q.k,q.M);I.instanceMatrix.needsUpdate=true}GAV.pc[q.k].forEach((c,j)=>{physDropCol(c);[c.y0,c.h]=q.c0[j]});for(const c of q.fc||[]){physDropCol(c);for(const L of OW2W.grid.values()){const i=L.indexOf(c);if(i>=0)L.splice(i,1)}}}
  CBK.used.length=0;CBK.py.clear();for(let i=0;i<260;i++){CBK.R[i]={s:0};CBK.rub&&CBK.rub.setMatrixAt(i,_cbZ)}if(CBK.rub)CBK.rub.instanceMatrix.needsUpdate=true}
// ---- abandoned cars: ordinary movable props, so blows, blasts and robots shove them about ----
function cbCars(on){for(const p of CBK.CL){if(p.rb)physDel(p.rb);const i=props.indexOf(p);if(i>=0)props.splice(i,1)}CBK.CL.length=0;if(!on||!CBK.cars)return;for(const I of[...CBK.cars,CBK.far])I.userData.of=[];const n=[0,0,0,0,0],K=MSCALE,ex=[1.05*K,.78*K,2.45*K];
  const L=[[1290,-14,.1],[1262,24,3.3],[1240,-27,.5],[1212,15,2.9],[1186,-23,-.4],[1160,27,.2],[1142,-12,1.9],[1118,20,3.5],[1090,-26,.3],[1066,9,-.8],[1040,-17,3],[1016,25,.1],[1310,12,3.2],[1335,-22,.05]];
  L.forEach(([r,u,a],i)=>{const v=i%5;if(n[v]>=4)return;const [x,z]=cbP(r,u),q=new Q4().setFromAxisAngle(new V3(0,1,0),GAV.a+a),m=new THREE.Object3D(),burn=i%5===1,I=CBK.cars[v],id=n[v]++;const c=new THREE.Color(PV.paint[v]);if(burn)c.multiplyScalar(.12);
    const p={m,col:c,pos:new V3(x,GAV.Y0+ex[1]+.02,z),vel:new V3(),q,w:new V3(),ex,r:2.6,mass:2.6,ccd:false,I,id,i,burn};m.position.copy(p.pos);m.quaternion.copy(q);props.push(p);CBK.CL.push(p)})}
// The full model has 24,000 triangles: only the cars close by and not behind the camera are handed over, packed to the front of the list (an unused
// place scaled to nothing would still cost its whole model)
function cbCarDraw(){if(!CBK.CL.length)return;for(const I of CBK.cars)I.count=0;camera.getWorldDirection(_cbF);let far=0;for(const p of CBK.CL){_cbM.compose(_cbV.copy(p.m.position),p.m.quaternion,_cbW.set(MSCALE,MSCALE,MSCALE)).multiply(_cbN.makeTranslation(0,-.78,0));_cbM.elements[12]-=OW2X;_cbM.elements[14]-=OW2Z;CBK.shd.setMatrixAt(p.i,_cbM);
    const nr=camera.position.distanceToSquared(p.m.position)<55*55,I=nr?p.I:CBK.far;p.nr=nr;
    if(!nr||_cbV.sub(camera.position).dot(_cbF)>-9){const k=nr?I.count++:far++;I.setMatrixAt(k,_cbM);if(I.userData.of[k]!==p.i){I.userData.of[k]=p.i;I.setColorAt(k,p.col);I.instanceColor.needsUpdate=true}}
    if(p.burn&&G.state!=='end'&&Math.random()<.3){fireFx(p.pos.x+(Math.random()-.5)*2,p.pos.y+1,p.pos.z+(Math.random()-.5)*2,2.2+Math.random()*1.4,2.2);if(Math.random()<.2)cbSmoke(p.pos.x,p.pos.y+2.5,p.pos.z,3.5+Math.random()*2.5,2.8,.8)}}
  CBK.far.count=far;for(const I of[...CBK.cars,CBK.far]){I.visible=I.count>0;if(I.visible)I.instanceMatrix.needsUpdate=true}CBK.shd.instanceMatrix.needsUpdate=true}
// ---- the round ----
function cbPut(F,r,u,face,car){const [x,z]=cbP(r,u);resetFighter(F,x,z,face);const P=F.P;P.pos.set(x,GAV.Y0,z);P.gy=GAV.Y0;if(car){P.mode='car';P.K=0;F.prevK=0}}
function cbMove(F,r,u){const [x,z]=cbP(r,u);F.P.pos.set(x,GAV.Y0,z);F.P.gy=GAV.Y0}
const CBIN=GAV.a+PI,CBOUT=GAV.a;// headings: towards the tower, away from it
function cbStart(mov){if(CB.tr)return tbStart(mov);const A=FIGHTERS[0],E=FIGHTERS.slice(1);dmgWarm(FIGHTERS);clearFx();CB.on=true;CB.mov=!!mov;G.free=false;G.squadBattle=true;G.squadCount=E.length;setArena(true);ARENA_G.visible=false;$('result').classList.add('hide');
  ow2Set(true);ow2WalkInit();OW2W.on=true;cbBuild();cbMend();CBK.G.visible=true;cbCars(true);
  cbPut(A,1290,0,CBIN,true);E.forEach((F,i)=>cbPut(F,800-Math.ceil(i/2)*13,(i%2?1:-1)*Math.ceil(i/2)*8,CBOUT,true));for(const F of FIGHTERS){F.H.root.visible=true;F.ai.av=0}
  G.timer=0;G.state='intro';G.t=0;G.winner=-1;G.scored=false;slowmo=1;CB.sl=0;CB.ev=0;CB.S=null;CB.kills=0;CB.skip=false;CB.bt=0;CB.side=1;CB.won=null;CB.nx=5;
  document.body.classList.remove('free','car');document.body.classList.add('squadBattle','playing','cityb','ow2w');document.body.classList.toggle('cbmov',CB.mov);$('modeT').textContent='자동차';$('bA').textContent='공격1';$('bB').classList.remove('on2');
  $('nm0').textContent=A.S.name+' (나)';$('nm1').textContent=`적 부대 ${E.length}/${E.length}`;camYaw=camYawV=GAV.a;camPitch=camPitchV=.2;banner('')}
function cbStop(){if(!CB.on)return;cbMend();cbCars(false);if(CBK.G)CBK.G.visible=false;CB.on=CB.mov=CB.tr=false;slowmo=1;FIGHTERS[0].isAI=false;OW2W.on=false;document.body.classList.remove('cityb','ow2w','cbmov','cbcut');ow2Set(false);camera.fov=60;camera.updateProjectionMatrix()}
function cbSlow(t,k){CB.sl=Math.max(CB.sl||0,t);CB.sv=k}
function cbIntro(){const A=FIGHTERS[0],E=FIGHTERS.slice(1),t=G.t;if(CB.skip&&CB.ev<4){while(CB.ev<3)step(CB.ev++);for(const F of FIGHTERS){if(F.P.mode==='car')toggleTf(F);F.P.carSpd=0}G.t=7.2}
  function step(e){if(e===0){cbMove(A,1262,0);A.P.carSpd=30;cbShot('hero0')}
    else if(e===1){if(A.P.mode==='car')toggleTf(A);shake=.15}
    else{const r=cbR(A.P.pos.x,A.P.pos.z)[0];E.forEach((F,i)=>{cbMove(F,r-64-(i%2)*7,(i-(E.length-1)/2)*(50/Math.max(4,E.length)));F.P.carSpd=24});cbShot('face')}}
  if(CB.ev===0){for(const F of E)F.P.carSpd=46;A.P.carSpd=0;if(t>2.7){CB.ev=1;step(0)}}
  else if(CB.ev===1){A.P.carSpd=30;if(t>3.4){CB.ev=2;step(1)}}
  else if(CB.ev===2){if(t>5.3){CB.ev=3;step(2)}}
  else if(CB.ev===3){for(const F of E)if(F.P.mode==='car')F.P.carSpd=Math.max(F.P.carSpd,14);if(t>5.8){CB.ev=4;for(const F of E)if(F.P.mode==='car')toggleTf(F);banner('FIGHT!','go');sfx.go()}}
  if(G.t>7.2){CB.ev=4;G.state='fight';G.snapCam=true;CB.S=null;CB.bt=0;banner('');const P=A.P;camYaw=camYawV=GAV.a;camPitch=camPitchV=.2;P.inv=.5}}
// extra steering for the CPU: round fallen slabs, pylons and wrecks instead of against them; called after aiThink
function cbThink(dt){if(CB.mov&&G.state==='fight')aiThink(FIGHTERS[0],dt);if(CB.mov)FIGHTERS[0].inp.carCtl=false;if(G.state!=='fight'){if(CB.mov||G.state!=='end'){const i=FIGHTERS[0].inp;i.x=i.z=i.mag=0;i.a=i.b=i.j=i.t=i.s=0;i.ah=i.bh=i.boost=false;i.gas=i.steer=0}return}if(CB.tr)return tbThink();
  for(const F of FIGHTERS){if((F.isPlayer&&!CB.mov)||F.P.hp<=0)continue;const i=F.inp,P=F.P;if(!(i.mag>.1))continue;P.avT=(P.avT||0)-dt;if(P.avT<=0){P.avT=.15;const o=_cbV.set(P.pos.x,P.pos.y+3,P.pos.z),a0=Math.atan2(i.x,i.z),R=P.mode==='car'?26:13,fr=a=>rayDist(o,_cbW.set(Math.sin(a),0,Math.cos(a)),R);
      P.av=0;if(fr(a0)<R-.5){const s=P.avS||1;let b=0,bd=0;for(const d of[.6,1.1,1.6])for(const g of[s,-s]){const f=fr(a0+d*g);if(f>bd+1){bd=f;b=d*g}if(bd>=R-.5)break}P.av=b;if(b)P.avS=Math.sign(b)}}
    if(P.av){const a=Math.atan2(i.x,i.z)+P.av;i.x=Math.sin(a);i.z=Math.cos(a)}}}
function cbGame(dt){const rt=dt/Math.max(slowmo,.01),A=FIGHTERS[0],E=FIGHTERS.slice(1);if(CB.sl>0){CB.sl-=rt;slowmo=CB.sl>0?CB.sv:1}if(!CB.tr)cbFallTick(dt);
  if(G.state==='intro')CB.tr?tbIntro():cbIntro();
  else if(G.state==='fight'){CB.bt+=dt;
    for(const F of FIGHTERS){const P=F.P;if(CB.tr){tbKeep(F,dt);continue}if(P.hp>0){if(P.pos.y<GAV.Y0-6||!isFinite(P.pos.y)){const [r,u]=cbR(P.pos.x,P.pos.z);cbMove(F,clamp(r,320,1580),clamp(u,-28,28));P.vy=0;P.vel.set(0,0,0)}else{const [r,u]=cbR(P.pos.x,P.pos.z);if(r<300||r>1600)cbMove(F,clamp(r,300,1600),u)}}
      // a robot thrown against a pylon breaks something out of it
      P.pyT=(P.pyT||0)-dt;if(P.pyT<=0&&!P.thr&&(P.state==='down'||P.kb)&&Math.hypot(P.vel.x,P.vel.z)>7&&cbHit(P.pos.x,P.pos.y+3,P.pos.z,2.5,0,0,46,F.isPlayer?E[0]:A))P.pyT=1}
    // the scene to watch: now and then a stray shell takes a pylon beside the fight
    if(CB.mov&&!CB.tr&&CB.bt>CB.nx&&!CBK.used.some(q=>q.f<3)){CB.nx=CB.bt+12;const T=opp(A),[r,u]=cbR(T.P.pos.x,T.P.pos.z),i=clamp(Math.round((r-GAV.R0)/GAV.L-.5),3,30),e=u>0?1:-1,k=i*2+(e<0?1:0),q=CBK.py.get(k)||{hp:1,i,e};CBK.py.set(k,q);
      if(!q.f&&cbFall(k,q,A)){deathBoom(q.x,GAV.Y0+10,q.z,3.2);sfx.big()}}
    const n=E.filter(F=>F.P.hp<=0).length;if(n>CB.kills){CB.kills=n;const D=E.filter(F=>F.P.hp<=0).sort((a,b)=>b.P.deathT-a.P.deathT)[0];CB.dead=D;if(n<E.length){cbSlow(CB.mov?1.1:.45,.35);if(CB.mov)cbShot('kill')}}
    if(A.P.hp<=0||n===E.length){CB.won=A.P.hp>0;CB.dead=CB.won?CB.dead:A;G.state='fin';G.t=0;cbSlow(2.1,.25);cbShot('kill');CB.S.L=9;try{sfx.ko()}catch(e){}}}
  else if(G.state==='fin'){{const D=CB.won&&CB.dead;if(D&&D.P.deathT>0&&!D.P.exploded&&!D.split&&G.t>1.6)G.t=1.6}/* the last body lands and bursts before the camera leaves it */if(G.t>2.4&&CB.won&&A.P.mode==='robot'&&A.P.state!=='win'&&A.P.state!=='down'){A.P.state='win';A.P.st=0;cbShot('hero')}if(G.t>5){G.state='fight';finishSquadBattle(CB.won);if(CB.mov){$('resT').textContent='장면 끝';$('resS').textContent='다시 누르면 새 장면이 시작돼.'}}}}
// ---- the film camera ----
const CBC={p:new V3(),l:new V3()};
function cbShot(k){CB.S={k,t:0,L:k==='fall'?4.2:k==='kill'?2.2:2.4+Math.random()*1.8,cut:true,a:Math.random()*6.283};CB.shots=(CB.shots||0)+1}
// a robot right in front of the lens
function cbClose(p){for(const F of FIGHTERS)if(F.H.root.visible&&Math.hypot(F.P.pos.x-p.x,F.P.pos.y+4-p.y,F.P.pos.z-p.z)<9.5)return true;return false}
function cbCam(dt){const A=FIGHTERS[0],st=G.state,run=st==='intro'||st==='fin'||(CB.mov&&(st==='fight'||st==='end'));document.body.classList.toggle('cbcut',run&&st!=='end');if(!run)return false;if(CB.tr)return tbCam(dt);
  if(!CB.S)cbShot(st==='intro'?'column':'wide');let S=CB.S;S.t+=dt;const E=opp(A),dead=CB.dead;
  if(st==='fight'&&S.t>S.L){const L=['low','shoulder','hero','wide','orbit','foe'].filter(k=>k!==S.k);if(CB.shots%4===0)CB.side*=-1;cbShot(L[Math.random()*L.length|0]);S=CB.S}
  if(st==='end'&&S.k!=='hero'&&S.k!=='kill')cbShot('hero');
  const h=A.P.pos,e=E&&E.P.hp>0&&E.H.root.visible?E.P.pos:_cbV.set(h.x-CBS*14,h.y,h.z-CBS*14).clone(),D=Math.min(60,Math.hypot(e.x-h.x,e.z-h.z)),dx=(e.x-h.x)/(D||1),dz=(e.z-h.z)/(D||1),sd=CB.side,nx=-dz*sd,nz=dx*sd,mx=(h.x+e.x)/2,mz=(h.z+e.z)/2,Y=GAV.Y0,p=_cl,l=camT;let fov=50;
  const at=(v,x,y,z)=>v.set(x,y,z);
  switch(S.k){
    case'column':{const q=FIGHTERS[1].P.pos,[r]=cbR(q.x,q.z),a=cbP(r+24-S.t*2,9),b=cbP(r-8,0);at(p,a[0],Y+2.6,a[1]);at(l,b[0],Y+8.5,b[1]);fov=44;break}
    case'hero0':{const [r]=cbR(h.x,h.z),a=cbP(r-17+S.t*1.2,-8+S.t*1.5),b=cbP(r,0);at(p,a[0],Y+2,a[1]);at(l,b[0],h.y+lerp(2.5,5.2,clamp(S.t-.6,0,1)),b[1]);fov=46;break}
    case'face':{const [r,u]=cbR(h.x,h.z),a=cbP(r+15-S.t*.8,u+6.5),b=cbP(r-34,u*.4-3);at(p,a[0],h.y+3.4,a[1]);at(l,b[0],Y+9,b[1]);fov=52;break}
    case'low':at(p,mx+nx*(13+D*.62)+dx*(S.t-1.5)*1.6,Y+1.9,mz+nz*(13+D*.62)+dz*(S.t-1.5)*1.6);at(l,mx,Y+5,mz);fov=46;break;
    case'shoulder':at(p,h.x-dx*13+nx*6,h.y+7.5,h.z-dz*13+nz*6);at(l,e.x,e.y+4,e.z);break;
    case'hero':{const w=st==='fin'||st==='end',f=A.P.face+.45,R=w?21-Math.min(3,S.t*.6):0;if(w)at(p,h.x+Math.sin(f)*R,h.y+2.4,h.z+Math.cos(f)*R);else at(p,h.x+dx*13+nx*9,h.y+2.2,h.z+dz*13+nz*9);at(l,h.x,h.y+5.4,h.z);fov=44;break}
    case'foe':at(p,e.x-dx*12+nx*10,e.y+2.2,e.z-dz*12+nz*10);at(l,e.x,e.y+5,e.z);fov=46;break;
    case'orbit':{const a=S.a+S.t*.42,R=17+D*.6;at(p,mx+Math.sin(a)*R,Y+6,mz+Math.cos(a)*R);at(l,mx,Y+4.6,mz);break}
    case'fall':{const q=CB.last,r=cbBay(q),a=cbP(r+52-S.t*1.5,-q.e*14),b=cbP(r,q.e*lerp(30,12,clamp(S.t/3.5,0,1)));at(p,a[0],Y+3,a[1]);at(l,b[0],Y+lerp(27,8,ss(1,3.6,S.t)),b[1]);fov=56;break}
    case'kill':{const q=(dead||A).P.pos,a=S.a+S.t*.3;at(p,q.x+Math.sin(a)*19,Y+3,q.z+Math.cos(a)*19);at(l,q.x,Math.max(Y,q.y)+4.6,q.z);fov=46;break}
    default:at(p,mx+CBS*(34+D*.7),Y+13,mz+CBS*(34+D*.7));at(l,mx-CBS*6,Y+11,mz-CBS*6);fov=52}
  if(S.cut){CBC.p.copy(p);CBC.l.copy(l)}else{const k=1-Math.exp(-7*dt);CBC.p.lerp(p,k);CBC.l.lerp(l,k)}
  // nothing solid between the lens and what it looks at
  camDir.copy(CBC.p).sub(CBC.l);const d=camDir.length();camDir.multiplyScalar(1/d);const o=_cbW.copy(CBC.l),rd=rayDist(o,camDir,d);if(S.cut&&(rd<d*.55||cbClose(CBC.p))&&st==='fight'&&(S.try||0)<5&&S.k!=='fall'&&S.k!=='kill'){const n=S.try||0;cbShot(['orbit','wide','shoulder'][n%3]);CB.S.try=n+1;return cbCam(0)}if(!S.cut&&st==='fight'&&S.t>1&&S.k!=='fall'&&S.k!=='kill'&&(cbClose(camera.position)||rd<Math.min(d*.6,12)))S.t=99;S.cut=false;
  camera.position.copy(CBC.l).addScaledVector(camDir,Math.max(7,rd<d?rd-1.2:d));camera.position.y=Math.max(camera.position.y,cbFloor(camera.position.x,camera.position.z)+1.5,Y+1.5);
  if(!SET.shake)shake=0;if(shake>0){for(const k of['x','y','z'])camera.position[k]+=(Math.random()-.5)*shake*1.3;shake=Math.max(0,shake-dt*1.8)}
  camera.lookAt(CBC.l);if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}return true}
// ---- menu: where to fight, and the scene that plays by itself ----
{const st=document.createElement('style');st.textContent=`#cbPlace{display:flex;gap:8px;margin-bottom:8px}#cbPlace button{flex:1;font:800 14px 'Noto Sans KR',sans-serif;color:#fff;background:#ffffff18;border:2px solid #fff4;border-radius:12px;padding:9px 6px}#cbPlace button.sel{background:#ffcf3f;color:#2a1600;border-color:#ffcf3f}
body.cityb #ow2m,body.cityb #ow2ud,body.cityb #mini{display:none!important}body.cityb #exitBtn{display:block}
body.cbcut #hud,body.cbcut #combo,body.cbcut #pad,body.cbcut #joy,body.cbcut #joyHint,body.cbcut #mode,body.cbcut #hint{visibility:hidden}
body.cbcut::before,body.cbcut::after{content:'';position:fixed;left:0;right:0;height:9vh;background:#000;z-index:5;pointer-events:none}body.cbcut::before{top:0}body.cbcut::after{bottom:0}`;document.head.appendChild(st);
  let place='city';const bs=$('battleStart');bs.insertAdjacentHTML('beforebegin','<div class="sg">전투 장소</div><div id="cbPlace"><button data-p="city" class="sel">금탑 대로</button><button data-p="train">공중열차 위</button><button data-p="arena">경기장</button></div>');bs.insertAdjacentHTML('afterend','<button class="go alt" id="cbMovie">액션씬 보기 (자동 카메라)</button>');
  document.querySelectorAll('#cbPlace button').forEach(b=>b.addEventListener('click',()=>{place=b.dataset.p;document.querySelectorAll('#cbPlace button').forEach(c=>c.classList.toggle('sel',c===b));$('cbMovie').style.display=place==='arena'?'none':''}));CB.city=()=>place!=='arena';CB.place=()=>place;
  $('cbMovie').addEventListener('click',()=>cbPlay(true));
  document.addEventListener('pointerdown',e=>{if(CB.on&&G.state==='intro'&&G.t>.6&&!(e.target.closest&&e.target.closest('button')))CB.skip=true})}
async function cbPlay(mov){initAudio();goFull();if(BOOT.want)return;if(!BOOT.done.fight){ldSet(.02,'전투 준비 중');$('ld').classList.remove('hide');BOOT.want='fight';try{await bootRun('fight',p=>ldSet(p*.3))}finally{BOOT.want=null}}
  if(!await bootNeed('free2'))return;PREV=null;assignSquad(battleEnemyCount);started=true;$('start').classList.add('hide');CB.tr=CB.place()==='train';cbStart(mov)}
