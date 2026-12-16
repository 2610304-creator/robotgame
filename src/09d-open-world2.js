// ---------- open world 2: an empty robot-scale city grid, ready for buildings to be placed on its lots later ----------
// 1.6 km square far from everything (x > 20000 is flat ground for every system): 30 m four-lane roads every 200 m, 8 m pavements,
// 64 empty 154 m lots (OW2.lots, the place list for future buildings) and crossings; nothing stands on it yet.
// The player flies over it as a free spectator camera (no body, no collisions): joystick/WASD moves, up/down buttons or Space/Shift climb and sink.
const OW2X=70000,OW2Z=0,OW2H=800,OW2RW=30,OW2SW=8,OW2B=200;
const OW2={built:false,on:false,grp:null,lots:[],sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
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
  const OL=new THREE.InstancedMesh(new THREE.PlaneGeometry(LW,.4),M.glowC.clone(),nB*4),CM=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,1),M.glowA.clone(),nB*8);
  let oi=0,ci=0;for(let a=0;a<N;a++)for(let b=0;b<N;b++){const x=OW2X-OW2H+OW2B/2+a*OW2B,z=OW2Z-OW2H+OW2B/2+b*OW2B,i=a*N+b;put(PV,i,x,.025,z,0);put(LT,i,x,.035,z,0);
    OW2.lots.push({id:i,x,z,w:LW,d:LW,used:false});
    for(let sd=0;sd<4;sd++){const ry=sd*PI/2,dx=Math.sin(ry),dz=Math.cos(ry);put(OL,oi++,x+dx*(LW/2-.2),.045,z+dz*(LW/2-.2),ry);
      for(const sg of[-1,1])put(CM,ci++,x+dx*(LW/2-1.5)+dz*sg*(LW/2-5.5),.05,z+dz*(LW/2-1.5)-dx*sg*(LW/2-5.5),ry)}}
  G.add(PV,LT,OL,CM);PV.receiveShadow=LT.receiveShadow=true;
  for(const I of[IX,ZB,PV,LT,OL,CM])I.instanceMatrix.needsUpdate=true;
  bloomTag(G);G.visible=false;
  // the bloom pass draws everything with one override material: in three r128 an instanced mesh without per-instance colour then reuses
  // a program built for one with it and throws; a white instance colour on every instanced mesh keeps them all on the same program
  scene.traverse(o=>{if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)})}
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);const F=FIGHTERS[0];if(F)F.H.root.visible=!on;if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the body waits under the spectator (map arrow, area check); it never moves on its own
  const S=OW2.sp;P.pos.set(S.x,0,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;FIGHTERS[0].H.root.visible=false}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt){const S=OW2.sp;let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=40;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*v*.75*dt;
  const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,.5,600);
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}skyDome.position.copy(camera.position)}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:14px}body.ow2.playing #ow2ud{display:flex}body.ow2 #pad{display:none!important}#ow2ud b{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;font:900 26px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=camYawV=0;camPitch=camPitchV=.35;OW2.sp={x:OW2X,y:30,z:OW2Z+120}}
