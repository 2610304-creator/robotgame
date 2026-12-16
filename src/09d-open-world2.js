// ---------- open world 2: an empty robot-scale city grid, ready for buildings to be placed on its lots later ----------
// 1.6 km square far from everything (x > 20000 is flat ground for every system): 30 m four-lane roads every 200 m, 8 m pavements,
// 64 empty 154 m lots (OW2.lots, the place list for future buildings), 16 m street lamps, crossings and a boundary wall.
const OW2X=70000,OW2Z=0,OW2H=800,OW2RW=30,OW2SW=8,OW2B=200;
const OW2={built:false,on:false,grp:null,lots:[],lamps:[],cols:[],R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Tex(draw,w,h,rx,ry,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.encoding=THREE.sRGBEncoding;return t}
function ow2Build(){if(OW2.built)return;OW2.built=true;const G=new THREE.Group();scene.add(G);OW2.grp=G;const M=shMats(),X=shTex(),L=2*OW2H,N=L/OW2B;
  const rep=(t,rx,ry)=>{const q=t.clone();q.needsUpdate=true;q.wrapS=q.wrapT=THREE.RepeatWrapping;q.repeat.set(rx,ry);return q};
  const flat=(w,d,mat,x,y,z,ry=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);m.rotation.set(-PI/2,0,ry);m.position.set(x,y,z);m.receiveShadow=true;G.add(m);return m};
  // ground round and under the grid
  const GW=L+600;flat(GW,GW,new THREE.MeshStandardMaterial({color:0x1a2029,metalness:.3,roughness:.8,map:rep(X.map,GW/16,GW/16),normalMap:rep(X.normalMap,GW/16,GW/16),normalScale:new THREE.Vector2(.5,.5)}),OW2X,0,OW2Z);
  // road surface: asphalt with white edge lines, an amber double centre line and dashed lane lines (one tile = 30 m wide x 30 m long)
  const road=(ctx,w,h)=>{ctx.fillStyle='#16191e';ctx.fillRect(0,0,w,h);for(let k=0;k<2500;k++){const v=20+Math.random()*24|0;ctx.fillStyle=`rgb(${v},${v},${v+4})`;ctx.fillRect(Math.random()*w,Math.random()*h,2,2)}
    const px=w/30;ctx.fillStyle='#e8ecf0';ctx.fillRect(0,1.0*px,w,.35*px);ctx.fillRect(0,h-1.35*px,w,.35*px);
    ctx.fillStyle='#ffb648';ctx.fillRect(0,h/2-.55*px,w,.25*px);ctx.fillRect(0,h/2+.3*px,w,.25*px);
    ctx.fillStyle='#e8ecf0';for(const y of[7.6,22.4])for(let x=0;x<w;x+=w/2)ctx.fillRect(x+1*px,y*px-.12*px,6*px,.25*px)};
  const roadEm=(ctx,w,h)=>{ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);const px=w/30;ctx.fillStyle='#5a4010';ctx.fillRect(0,h/2-.55*px,w,.25*px);ctx.fillRect(0,h/2+.3*px,w,.25*px);ctx.fillStyle='#3a4248';ctx.fillRect(0,1.0*px,w,.35*px);ctx.fillRect(0,h-1.35*px,w,.35*px)};
  const RT=ow2Tex(road,512,512,1,1),RE=ow2Tex(roadEm,512,512,1,1,false);
  const roadM=len=>new THREE.MeshStandardMaterial({color:0xffffff,metalness:.1,roughness:.82,map:rep(RT,len/30,1),emissive:0xffffff,emissiveMap:rep(RE,len/30,1),emissiveIntensity:1});
  const RL=L+OW2RW,mx=roadM(RL);
  for(let k=0;k<=N;k++){const o=-OW2H+k*OW2B;flat(RL,OW2RW,mx,OW2X,.02,OW2Z+o);flat(RL,OW2RW,mx,OW2X+o,.03,OW2Z,PI/2)}
  // intersections: plain asphalt over the markings, zebra crossings on their four sides
  const ixM=new THREE.MeshStandardMaterial({color:0x17191e,metalness:.1,roughness:.85});const zb=new THREE.MeshStandardMaterial({color:0xdfe4ea,roughness:.7,emissive:0x2a3038});
  const ixG=new THREE.PlaneGeometry(OW2RW,OW2RW),zbG=new THREE.PlaneGeometry(1.6,6);const nI=(N+1)*(N+1);
  const IX=new THREE.InstancedMesh(ixG,ixM,nI),ZB=new THREE.InstancedMesh(zbG,zb,nI*4*9),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
  const put=(I,i,x,y,z,ry,sx=1,sy=1,sz=1,rx=-PI/2)=>{_e.set(rx,ry,0,'YXZ');_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);_m.compose(_p,_q,_s);I.setMatrixAt(i,_m)};
  let ii=0,zi=0;for(let a=0;a<=N;a++)for(let b=0;b<=N;b++){const x=OW2X-OW2H+a*OW2B,z=OW2Z-OW2H+b*OW2B;put(IX,ii++,x,.04,z,0);
    for(let sd=0;sd<4;sd++){const ry=sd*PI/2,dx=Math.sin(ry),dz=Math.cos(ry);for(let q=0;q<9;q++){const u=(q-4)*3.2;put(ZB,zi++,x+dx*(OW2RW/2+4)+dz*u,.05,z+dz*(OW2RW/2+4)-dx*u,ry)}}}
  ZB.count=zi;G.add(IX,ZB);IX.receiveShadow=ZB.receiveShadow=true;
  // blocks: pavement ring, empty lot inside with a glowing outline and corner marks; every lot is recorded for later building placement
  const BW=OW2B-OW2RW,LW=BW-2*OW2SW,nB=N*N;
  const pvM=new THREE.MeshStandardMaterial({color:0x4a525d,metalness:.25,roughness:.7,map:rep(X.map,BW/6,BW/6),normalMap:rep(X.normalMap,BW/6,BW/6)});
  const ltM=new THREE.MeshStandardMaterial({color:0x2a3038,metalness:.2,roughness:.85,map:rep(X.map,LW/12,LW/12)});
  const PV=new THREE.InstancedMesh(new THREE.PlaneGeometry(BW,BW),pvM,nB),LT=new THREE.InstancedMesh(new THREE.PlaneGeometry(LW,LW),ltM,nB);
  const OL=new THREE.InstancedMesh(new THREE.PlaneGeometry(LW,.4),M.glowC,nB*4),CM=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,1),M.glowA,nB*8);
  let oi=0,ci=0;for(let a=0;a<N;a++)for(let b=0;b<N;b++){const x=OW2X-OW2H+OW2B/2+a*OW2B,z=OW2Z-OW2H+OW2B/2+b*OW2B,i=a*N+b;put(PV,i,x,.025,z,0);put(LT,i,x,.035,z,0);
    OW2.lots.push({id:i,x,z,w:LW,d:LW,used:false});
    for(let sd=0;sd<4;sd++){const ry=sd*PI/2,dx=Math.sin(ry),dz=Math.cos(ry);put(OL,oi++,x+dx*(LW/2-.2),.045,z+dz*(LW/2-.2),ry);
      for(const sg of[-1,1])put(CM,ci++,x+dx*(LW/2-1.5)+dz*sg*(LW/2-5.5),.05,z+dz*(LW/2-1.5)-dx*sg*(LW/2-5.5),ry)}}
  G.add(PV,LT,OL,CM);PV.receiveShadow=LT.receiveShadow=true;
  // street lamps on the pavements, 16 m tall for robots, five a block side
  const lamps=[];for(let a=0;a<N;a++)for(let b=0;b<N;b++){const cx=OW2X-OW2H+OW2B/2+a*OW2B,cz=OW2Z-OW2H+OW2B/2+b*OW2B,e=BW/2-1.6;
    for(let sd=0;sd<4;sd++){const ry=sd*PI/2,dx=Math.sin(ry),dz=Math.cos(ry);for(let q=0;q<5;q++){const u=(q-2)*34;lamps.push([cx+dx*e+dz*u,cz+dz*e-dx*u,ry])}}}
  const nL=lamps.length,PO=new THREE.InstancedMesh(new THREE.CylinderGeometry(.28,.42,16,8),M.gun,nL),AR=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,.4,5),M.steel,nL),HD=new THREE.InstancedMesh(new THREE.BoxGeometry(1.4,.5,2.6),M.gun,nL),LG=new THREE.InstancedMesh(new THREE.BoxGeometry(1.1,.08,2.2),M.glowW,nL),BS_=new THREE.InstancedMesh(new THREE.CylinderGeometry(.75,.85,.8,10),M.dark,nL);
  lamps.forEach(([x,z,ry],i)=>{const dx=Math.sin(ry),dz=Math.cos(ry);put(BS_,i,x,.4,z,ry,1,1,1,0);put(PO,i,x,8.4,z,ry,1,1,1,0);put(AR,i,x+dx*2.3,16.2,z+dz*2.3,ry,1,1,1,0);put(HD,i,x+dx*4.6,16.1,z+dz*4.6,ry,1,1,1,0);put(LG,i,x+dx*4.6,15.82,z+dz*4.6,ry,1,1,1,0);
    const c={cx:x,cz:z,r:.85,h:16.4,y0:0};shcAdd(c);OW2.cols.push(c)});
  for(const I of[PO,AR,HD,BS_])I.castShadow=I.receiveShadow=true;G.add(PO,AR,HD,LG,BS_);OW2.lamps=lamps;
  // boundary wall round the grid (robot-tall, neon top), with colliders
  const WD=OW2H+OW2RW/2+10,WL=2*WD+4;
  for(let sd=0;sd<4;sd++){const ry=sd*PI/2,dx=Math.sin(ry),dz=Math.cos(ry),x=OW2X+dx*WD,z=OW2Z+dz*WD;
    const w=new THREE.Mesh(new THREE.BoxGeometry(WL,10,2),M.panel);w.position.set(x,5,z);w.rotation.y=ry;w.castShadow=w.receiveShadow=true;G.add(w);
    for(const [y,mt] of[[10.1,M.glowC],[3,M.glowM]]){const s_=new THREE.Mesh(new THREE.BoxGeometry(WL,.25,2.1),mt);s_.position.set(x,y,z);s_.rotation.y=ry;G.add(s_)}
    const hx=Math.abs(dz)>.5?WL/2:1,hz=Math.abs(dz)>.5?1:WL/2,c={x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz,h:10.2,y0:0,cx:x,cz:z};shcAdd(c);OW2.cols.push(c)}
  for(const I of[IX,ZB,PV,LT,OL,CM,PO,AR,HD,LG,BS_])I.instanceMatrix.needsUpdate=true;
  OW2.lights=[];for(let k=0;k<4;k++){const l=new THREE.PointLight(0xfff2d6,1.4,70,1.6);G.add(l);OW2.lights.push(l)}
  bloomTag(G);G.visible=false}
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the four lamps nearest the camera really light the street
  const c=camera.position;OW2.lamps.slice().sort((a,b)=>Math.hypot(a[0]-c.x,a[1]-c.z)-Math.hypot(b[0]-c.x,b[1]-c.z)).slice(0,4).forEach(([x,z,ry],k)=>{OW2.lights[k].position.set(x+Math.sin(ry)*4.6,14.5,z+Math.cos(ry)*4.6)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=0;camPitch=.28}
