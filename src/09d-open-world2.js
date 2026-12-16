// ---------- open world 2: a mechanical metal city-planet, 25 km square, all straight edges ----------
// Far from everything (x > 20000 is flat ground for every system). 100 m cells on a grid: deep pits, covered trench tunnels every 1 km
// (the underground), ground decks, stepped terraces and tall blocky towers with glowing bands; a square central plaza with a stepped
// rim, a stacked spire and four pylons. Every piece is a box. Flat ground-level cells are kept in OW2.lots for buildings later.
// The player flies over and under it as a free spectator camera (no body, no collisions): joystick/WASD moves, up/down buttons or Space/Shift climb and sink.
const OW2X=100000,OW2Z=0,OW2H=12500,OW2C=100,OW2N=250;
const OW2={built:false,on:false,grp:null,lots:[],sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Hash(i,j){let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function ow2Noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(ow2Hash(i,j),ow2Hash(i+1,j),u),lerp(ow2Hash(i,j+1),ow2Hash(i+1,j+1),u),v)}
// height of a cell's top: <0 pit or trench, 0 deck, >0 terrace or tower
function ow2Level(i,j){const c=(OW2N-1)/2,d=Math.max(Math.abs(i-c),Math.abs(j-c))-.5;
  if(d<=4)return 0;if(d<=7)return 12*Math.ceil(d-4);
  if(d>9&&(i%10===0||j%10===0))return -40;
  const n=ow2Noise(i/13,j/13)*.7+ow2Noise(i/4+50,j/4+50)*.3,h=ow2Hash(i+7,j+3);
  if(n<.3)return -60;if(n<.5)return 0;if(n<.6)return 15;if(n<.68)return 30;if(n<.74)return 45+15*Math.floor(h*2);
  return h>.97?300+Math.floor(ow2Hash(i,j+9)*10)*15:60+Math.floor(h*11)*15}
function ow2Build(){if(OW2.built)return;OW2.built=true;const G=new THREE.Group();scene.add(G);OW2.grp=G;const M=shMats(),X=shTex();
  // metal: the panel texture is laid out in world space on every box face, so stretched boxes keep 16 m panels
  const mt=X.map.clone();mt.needsUpdate=true;mt.wrapS=mt.wrapT=THREE.RepeatWrapping;
  const metal=new THREE.MeshStandardMaterial({color:0x5c6470,metalness:.7,roughness:.42,map:mt});metal.customProgramCacheKey=()=>'ow2tri';
  metal.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{mat4 im=modelMatrix;\n#ifdef USE_INSTANCING\nim=modelMatrix*instanceMatrix;\n#endif\nvWP=(im*vec4(transformed,1.)).xyz;vWN=normalize(mat3(im)*objectNormal);}');
    s.fragmentShader='varying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 an=abs(vWN);vec2 uw=an.y>.5?vWP.xz:(an.x>.5?vWP.zy:vWP.xy);vec4 texelColor=texture2D(map,uw/16.);texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;}')};
  const glowC=M.glowC.clone(),glowA=M.glowA.clone(),MAT=[metal,glowC,glowA];
  // boxes are collected per 2.5 km chunk and material, then drawn as one instanced mesh each (chunks outside the view are skipped)
  const CK=25,NK=OW2N/CK,B=new Map(),x0=OW2X-OW2H,z0=OW2Z-OW2H,col=new THREE.Color();
  const box=(m,x,y0,y1,z,sx,sz,tone=1)=>{const k=Math.floor((x-x0)/(CK*OW2C)),q=Math.floor((z-z0)/(CK*OW2C)),key=(clamp(k,0,NK-1)*NK+clamp(q,0,NK-1))*3+m;let A=B.get(key);if(!A)B.set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone)};
  const band=(x,z,w,y,m)=>box(m,x,y-.9,y,z,w+1.2,w+1.2);
  for(let i=0;i<OW2N;i++)for(let j=0;j<OW2N;j++){const x=x0+OW2C/2+i*OW2C,z=z0+OW2C/2+j*OW2C,lv=ow2Level(i,j),h=ow2Hash(i+31,j+17),t=.55+h*.3;
    box(0,x,-80,Math.min(lv,0),z,OW2C,OW2C,lv<0?t*.7:t);
    if(lv===0)OW2.lots.push({id:i*OW2N+j,x,z,w:OW2C,d:OW2C,used:false});
    if(lv===-40){const ax=i%10===0,az=j%10===0;// trench: glowing floor strip along it, roof slabs over most of it (gaps are the way down)
      if(az)box(1,x,-39.8,-39.5,z,OW2C,1.6);if(ax)box(1,x,-39.8,-39.5,z,1.6,OW2C);if(!(ax&&az)&&h>.22)box(0,x,-5,0,z,OW2C,OW2C,t*.9)}
    if(lv===-60&&h>.8)box(2,x,-59.8,-59.5,z,6,6);
    if(lv>0){const w=OW2C-8;box(0,x,0,lv,z,w,w,t*1.1);if(lv>=30)band(x,z,w,lv-3,h>.5?1:2);
      if(lv>=60){const w2=w-24-Math.floor(h*3)*6,h2=10+Math.floor(h*4)*10;box(0,x,lv,lv+h2,z,w2,w2,t);band(x,z,w2,lv+h2-2,1);if(lv>=120)band(x,z,w,lv*.5,2)}}}
  // central plaza: glowing floor grid, a stacked square spire and four corner pylons
  const cx=OW2X,cz=OW2Z;for(let k=-4;k<=4;k++){box(1,cx+k*OW2C,0,.25,cz,1.2,900);box(1,cx,0,.25,cz+k*OW2C,900,1.2)}
  [[70,0,40],[50,40,100],[34,140,90],[20,230,80],[8,310,60]].forEach(([w,y,hh],k)=>{box(0,cx,y,y+hh,cz,w,w,.8);band(cx,cz,w,y+hh-2,k%2?2:1)});
  for(const sx of[-1,1])for(const sz of[-1,1]){const px=cx+sx*400,pz=cz+sz*400;box(0,px,0,80,pz,20,20,.75);box(0,px,80,92,pz,12,12,.7);band(px,pz,20,78,1);box(1,px,92,93,pz,12.4,12.4)}
  const geo=new THREE.BoxGeometry(1,1,1),_m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
  for(const [key,A] of B){const m=key%3,ch=(key-m)/3,k=Math.floor(ch/NK),q=ch%NK,n=A.length/7,g=geo.clone();
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+(k+.5)*CK*OW2C,100,z0+(q+.5)*CK*OW2C),CK*OW2C*.75+400);
    const I=new THREE.InstancedMesh(g,MAT[m],n);for(let a=0;a<n;a++){const o=a*7;_p.set(A[o],A[o+1],A[o+2]);_s.set(A[o+3],A[o+4],A[o+5]);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);col.setScalar(m?1:A[o+6]);I.setColorAt(a,col)}
    I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=!m;G.add(I)}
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
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,-58,800);
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}skyDome.position.copy(camera.position)}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud{display:flex}body.ow2 #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=camYawV=0;camPitch=camPitchV=.35;OW2.sp={x:OW2X,y:60,z:OW2Z+600}}
