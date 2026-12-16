// ---------- open world 2: a mechanical metal planet surface, 25 km square, all straight edges ----------
// Far from everything (x > 20000 is flat ground for every system). The ground is cut into metal plates of every size (a random
// split, never a regular grid) with dark seams between them; plates sit at different heights: sunken underground zones (open pits and
// roofed halls on pillars), ground decks and raised mesas. On top stand angular structures at any heading: stepped towers, long walls,
// tilted ramps and bunkers, with glowing bands. A square central plaza holds a stacked spire and four pylons. Flat ground plates are kept
// in OW2.lots for buildings later. The player flies over and under it as a free spectator camera (no body, no collisions).
const OW2X=100000,OW2Z=0,OW2H=12500;
const OW2={built:false,on:false,grp:null,lots:[],sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Hash(i,j){let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function ow2Noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(ow2Hash(i,j),ow2Hash(i+1,j),u),lerp(ow2Hash(i,j+1),ow2Hash(i+1,j+1),u),v)}
function ow2Build(){if(OW2.built)return;OW2.built=true;const G=new THREE.Group();scene.add(G);OW2.grp=G;const M=shMats(),X=shTex();
  // metal: the panel texture is laid out in world space on every box face, so stretched boxes keep 16 m panels
  const mt=X.map.clone();mt.needsUpdate=true;mt.wrapS=mt.wrapT=THREE.RepeatWrapping;
  const metal=new THREE.MeshStandardMaterial({color:0x5c6470,metalness:.7,roughness:.42,map:mt});metal.customProgramCacheKey=()=>'ow2tri';
  metal.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{mat4 im=modelMatrix;\n#ifdef USE_INSTANCING\nim=modelMatrix*instanceMatrix;\n#endif\nvWP=(im*vec4(transformed,1.)).xyz;vWN=normalize(mat3(im)*objectNormal);}');
    s.fragmentShader='varying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 an=abs(vWN);vec2 uw=an.y>.5?vWP.xz:(an.x>.5?vWP.zy:vWP.xy);vec4 texelColor=texture2D(map,uw/16.);texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;}')};
  const MAT=[metal,M.glowC.clone(),M.glowA.clone()];
  let sd=0x9e3779b9;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a);
  // boxes are collected per 2.5 km chunk and material, then drawn as one instanced mesh each (chunks outside the view are skipped)
  const CS=2500,NK=Math.ceil(2*OW2H/CS),B=new Map(),x0=OW2X-OW2H,z0=OW2Z-OW2H;
  const box=(m,x,y0,y1,z,sx,sz,tone=1,yaw=0,tilt=0)=>{const key=(clamp(Math.floor((x-x0)/CS),0,NK-1)*NK+clamp(Math.floor((z-z0)/CS),0,NK-1))*3+m;let A=B.get(key);if(!A)B.set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone,yaw,tilt)};
  const band=(x,z,w,d,y,m,yaw=0)=>box(m,x,y-.9,y,z,w+1.2,d+1.2,1,yaw);
  // structures standing at local point (x,z) on a surface at height y
  const tower=(x,y,z,yaw,big)=>{let w=rr(18,46),d=w*rr(.6,1.4),h=rr(40,110)*big,yy=y;const n=1+Math.floor(rnd()*3);
    for(let k=0;k<n;k++){box(0,x,yy,yy+h,z,w,d,rr(.6,.95),yaw);band(x,z,w,d,yy+h-2,rnd()<.6?1:2,yaw);yy+=h;w*=rr(.5,.75);d*=rr(.5,.75);h*=rr(.4,.8)}
    if(rnd()<.5)box(0,x,yy,yy+rr(10,30),z,2,2,.6,yaw)};
  const wall=(x,y,z,yaw)=>{const l=rr(80,220),t=rr(8,14),h=rr(14,40);box(0,x,y,y+h,z,l,t,rr(.6,.9),yaw);band(x,z,l,t,y+h-1.5,rnd()<.5?1:2,yaw)};
  const ramp=(x,y,z,yaw)=>{const l=rr(60,130),a=rr(.12,.28),w=rr(24,50);box(0,x,y+l*Math.sin(a)/2-2,y+l*Math.sin(a)/2+2,z,w,l,rr(.65,.9),yaw,a)};
  const bunker=(x,y,z,yaw)=>{const w=rr(40,100),d=rr(30,80),h=rr(8,20);box(0,x,y,y+h,z,w,d,rr(.6,.85),yaw);box(0,x+rr(-8,8),y+h,y+h+rr(5,12),z+rr(-8,8),w*rr(.3,.6),d*rr(.3,.6),.7,yaw);band(x,z,w,d,y+h-1,2,yaw)};
  // plates: split the square at random points, long sides first, until pieces are small enough (sizes 60 - 900 m)
  const PZ=650,cx=OW2X,cz=OW2Z,plates=[];
  const split=(ax,az,bx,bz)=>{const w=bx-ax,d=bz-az,m=Math.max(w,d);if(m<130||(m<900&&rnd()<.32)){plates.push([ax,az,bx,bz]);return}
    const f=rr(.3,.7);if(w>=d){const sx=ax+w*f;split(ax,az,sx,bz);split(sx,az,bx,bz)}else{const sz=az+d*f;split(ax,az,bx,sz);split(ax,sz,bx,bz)}};
  split(x0,z0,x0+2*OW2H,z0+2*OW2H);
  for(const [ax,az,bx,bz] of plates){const px=(ax+bx)/2,pz=(az+bz)/2,w=bx-ax,d=bz-az,g=1.5,plaza=ax<cx+PZ+200&&bx>cx-PZ-200&&az<cz+PZ+200&&bz>cz-PZ-200;
    const n=ow2Noise(px/2600,pz/2600)*.7+ow2Noise(px/700+40,pz/700+40)*.3,dt=clamp(1-Math.hypot(px-cx,pz-cz)/9000,0,1);
    let lv=plaza?0:n<.3?-60:n<.55?0:n<.68?20+5*Math.floor(rnd()*3):n<.8?45+5*Math.floor(rnd()*4):80+10*Math.floor(rnd()*4);const t=rr(.55,.85);
    box(0,px,-80,lv,pz,w-2*g,d-2*g,lv<0?t*.75:t);
    if(lv<0){// underground: a roofed hall on pillars, or an open pit with glowing floor lines
      if(rnd()<.55&&w>100&&d>100){box(0,px,-6,0,pz,w-2*g-12,d-2*g-12,t*.9);const sx=Math.max(1,Math.floor(w/70)),sz=Math.max(1,Math.floor(d/70));
        for(let a=0;a<sx;a++)for(let b=0;b<sz;b++)if(sx*sz<30||(a+b)%2===0)box(0,ax+(a+.5)*w/sx,-60,-6,az+(b+.5)*d/sz,6,6,.7);box(1,px,-59.8,-59.5,pz,w-30,1.6);box(1,px,-59.8,-59.5,pz,1.6,d-30)}
      else box(2,px,-59.8,-59.5,pz,w*.6,1.2)}
    else if(!plaza){const k=Math.min(5,Math.floor(w*d/70000)+(rnd()<.6?1:0)),big=1+dt*2.2;
      if(lv===0&&k===0)OW2.lots.push({id:OW2.lots.length,x:px,z:pz,w:w-2*g,d:d-2*g,used:false});
      for(let q=0;q<k;q++){const x=rr(ax+40,bx-40),z=rr(az+40,bz-40),yaw=rnd()*PI,r=rnd();if(w<80||d<80)break;
        if(r<.38)tower(x,lv,z,yaw,big);else if(r<.6)wall(x,lv,z,yaw);else if(r<.8)ramp(x,lv,z,yaw);else bunker(x,lv,z,yaw)}}
    else if(lv===0)OW2.lots.push({id:OW2.lots.length,x:px,z:pz,w:w-2*g,d:d-2*g,used:false})}
  // central plaza: one seamless floor with a glowing grid, a stacked square spire and four corner pylons
  box(0,cx,-1,.3,cz,2*PZ,2*PZ,.7);for(let k=-6;k<=6;k++){box(1,cx+k*100,.3,.5,cz,1.2,2*PZ-20);box(1,cx,.3,.5,cz+k*100,2*PZ-20,1.2)}
  [[70,0,40],[50,40,100],[34,140,90],[20,230,80],[8,310,60]].forEach(([w,y,hh],k)=>{box(0,cx,y,y+hh,cz,w,w,.8);band(cx,cz,w,w,y+hh-2,k%2?2:1)});
  for(const sx of[-1,1])for(const sz of[-1,1]){const px=cx+sx*(PZ-80),pz=cz+sz*(PZ-80);box(0,px,0,80,pz,20,20,.75);box(0,px,80,92,pz,12,12,.7);band(px,pz,20,20,78,1);box(1,px,92,93,pz,12.4,12.4)}
  const geo=new THREE.BoxGeometry(1,1,1),_m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),col=new THREE.Color();
  for(const [key,A] of B){const m=key%3,ch=(key-m)/3,k=Math.floor(ch/NK),q=ch%NK,n=A.length/9,g=geo.clone();
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+(k+.5)*CS,150,z0+(q+.5)*CS),CS*.75+500);
    const I=new THREE.InstancedMesh(g,MAT[m],n);for(let a=0;a<n;a++){const o=a*9;_p.set(A[o],A[o+1],A[o+2]);_s.set(A[o+3],A[o+4],A[o+5]);_e.set(A[o+8],A[o+7],0,'YXZ');_q.setFromEuler(_e);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);col.setScalar(m?1:A[o+6]);I.setColorAt(a,col)}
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
