// ---------- open world 2: a mechanical metal planet surface, 25 km square, all straight edges ----------
// Far from everything (x > 20000 is flat ground for every system). The ground is cut into metal blocks of every size (a random
// split, never a regular grid) with crevices between them, at very different heights: canyon floors 320 m down with glowing veins,
// low decks with roofed halls on pillars, the ground deck, and terraced cliffs rising to 650 m with ribs, light specks and ledges.
// Straight elevated highways with amber edge lights cross it on pillars. A square central plaza holds a stacked spire and four pylons.
// Only the ground: structures go to the showroom (map 1). Flat ground plates are kept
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
  const MAT=[metal,M.glowC.clone(),M.glowA.clone(),M.glowR.clone()];
  let sd=0x9e3779b9;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a);
  // boxes are collected per 2.5 km chunk and material, then drawn as one instanced mesh each (chunks outside the view are skipped)
  const CS=2500,NK=Math.ceil(2*OW2H/CS),B=new Map(),x0=OW2X-OW2H,z0=OW2Z-OW2H;
  const box=(m,x,y0,y1,z,sx,sz,tone=1,yaw=0,tilt=0)=>{const key=(clamp(Math.floor((x-x0)/CS),0,NK-1)*NK+clamp(Math.floor((z-z0)/CS),0,NK-1))*4+m;let A=B.get(key);if(!A)B.set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone,yaw,tilt)};
  const band=(x,z,w,d,y,m,yaw=0)=>box(m,x,y-.9,y,z,w+1.2,d+1.2,1,yaw);
  // plates: split the square at random points, long sides first, until pieces are small enough (sizes 60 - 900 m)
  const PZ=650,cx=OW2X,cz=OW2Z,plates=[],BOT=-320;
  const split=(ax,az,bx,bz)=>{const w=bx-ax,d=bz-az,m=Math.max(w,d);if(m<130||(m<900&&rnd()<.32)){plates.push([ax,az,bx,bz]);return}
    const f=rr(.3,.7);if(w>=d){const sx=ax+w*f;split(ax,az,sx,bz);split(sx,az,bx,bz)}else{const sz=az+d*f;split(ax,az,bx,sz);split(ax,sz,bx,bz)}};
  split(x0,z0,x0+2*OW2H,z0+2*OW2H);
  // vertical ribs and scattered lights on the four faces of a block (centre x,z, size w,d) between heights y0 and y1
  const faces=(x,z,w,d,y0,y1,rib)=>{for(const [fx,fz,L,ry] of[[0,-d/2,w,0],[0,d/2,w,0],[-w/2,0,d,1],[w/2,0,d,1]]){
      if(rib){const n=Math.floor(L/rr(18,30));for(let k=1;k<n;k++){const u=-L/2+k*L/n,t=rr(1.5,3.5),hh=(y1-y0)*rr(.55,1);
        if(ry)box(0,x+fx+Math.sign(fx)*t/2,y1-hh,y1,z+u,t,rr(3,6),.5);else box(0,x+u,y1-hh,y1,z+fz+Math.sign(fz)*t/2,rr(3,6),t,.5)}}
      const nl=Math.min(10,Math.floor(L*(y1-y0)/9000));for(let k=0;k<nl;k++){const u=rr(-L/2+4,L/2-4),y=rr(y0+4,y1-4),m=rnd()<.45?1:rnd()<.6?2:3,lw=rr(2,8);
        if(ry)box(m,x+fx+Math.sign(fx)*.4,y,y+rr(.6,1.4),z+u,.8,lw);else box(m,x+u,y,y+rr(.6,1.4),z+fz+Math.sign(fz)*.4,lw,.8)}}};
  for(const [ax,az,bx,bz] of plates){const px=(ax+bx)/2,pz=(az+bz)/2,g=rr(2,7),plaza=ax<cx+PZ+200&&bx>cx-PZ-200&&az<cz+PZ+200&&bz>cz-PZ-200;
    let w=bx-ax-2*g,d=bz-az-2*g;const n=ow2Noise(px/3200,pz/3200)*.65+ow2Noise(px/800+40,pz/800+40)*.35,t=rr(.5,.85);
    const lv=plaza?0:n<.24?BOT+20:n<.38?-120:n<.55?0:n<.68?80+20*Math.floor(rnd()*4):n<.8?200+25*Math.floor(rnd()*5):350+50*Math.floor(rnd()*6);
    if(lv<=BOT+20){// canyon floor: dark plate with glowing veins
      box(0,px,BOT-10,lv,pz,w,d,t*.6);box(1,px,lv,lv+.4,pz,w*.7,1.4);if(rnd()<.5)box(3,px,lv,lv+.4,pz,1.4,d*.7);continue}
    if(lv===-120){// low deck: a roofed hall on pillars under part of it, or an open sunk floor
      box(0,px,BOT-10,lv,pz,w,d,t*.7);faces(px,pz,w,d,BOT,lv,false);
      if(rnd()<.55&&w>100&&d>100){box(0,px,-6,0,pz,w-12,d-12,t*.9);const sx=Math.max(1,Math.floor(w/70)),sz=Math.max(1,Math.floor(d/70));
        for(let a=0;a<sx;a++)for(let b=0;b<sz;b++)if(sx*sz<30||(a+b)%2===0)box(0,ax+(a+.5)*(bx-ax)/sx,lv,-6,az+(b+.5)*(bz-az)/sz,8,8,.7);box(1,px,lv,lv+.4,pz,w-30,1.6)}
      continue}
    // ground deck or raised block: terraced cliff, each tier set back, ribs and lights on the top tier, a jutting ledge now and then
    const tiers=lv<=0?1:lv<150?2:3+Math.floor(rnd()*2);let y=BOT-10;
    for(let k=0;k<tiers;k++){const y1=k===tiers-1?lv:BOT+(lv-BOT)*(k+1)/tiers+rr(-15,15);box(0,px,y,y1,pz,w,d,t*(.75+k*.08));
      if(k===tiers-1&&lv>0)faces(px,pz,w,d,Math.max(y,0),y1,true);else if(y1>-200)faces(px,pz,w,d,Math.max(y,BOT),y1,false);
      if(lv>0&&k<tiers-1)box(rnd()<.5?1:2,px,y1-1,y1,pz,w+1,d+1);
      y=y1;const s=rr(8,26);w=Math.max(40,w-s);d=Math.max(40,d-s)}
    if(lv>0&&rnd()<.35){const side=rnd()<.5,o=rr(14,36),yy=rr(Math.max(20,lv*.3),lv*.85),L=rr(40,120);
      if(side)box(0,px+(rnd()<.5?-1:1)*(w/2+o/2),yy-4,yy,pz,o,Math.min(L,d),.65);else box(0,px,yy-4,yy,pz+(rnd()<.5?-1:1)*(d/2+o/2),Math.min(L,w),o,.65)}
    if(lv===0&&!plaza)OW2.lots.push({id:OW2.lots.length,x:px,z:pz,w,d,used:false})}
  // elevated highways: long straight decks at height, amber light lines on both edges, low guard walls, pillars down to the canyon floor
  for(let k=0;k<26;k++){const L=rr(3000,9000),yaw=rnd()<.5?Math.floor(rnd()*4)*PI/2:rnd()*PI,hx=Math.sin(yaw),hz=Math.cos(yaw),y=rr(60,260),
      mx=clamp(cx+rr(-.8,.8)*OW2H,x0+L/2,x0+2*OW2H-L/2),mz=clamp(cz+rr(-.8,.8)*OW2H,z0+L/2,z0+2*OW2H-L/2),W=rr(26,40);
    for(let s=-L/2;s<L/2;s+=500){const l=Math.min(500,L/2-s),sx=mx+hx*(s+l/2),sz=mz+hz*(s+l/2);
      box(0,sx,y-4,y,sz,W,l,.55,yaw);for(const e of[-1,1]){box(0,sx+hz*e*(W/2-.6),y,y+1.6,sz-hx*e*(W/2-.6),1.2,l,.5,yaw);box(2,sx+hz*e*(W/2+.1),y-2.4,y-1.6,sz-hx*e*(W/2+.1),.4,l,1,yaw)}
      box(2,sx,y+.02,y+.1,sz,.5,l,1,yaw)}
    for(let s=-L/2+60;s<L/2;s+=180){const px=mx+hx*s,pz=mz+hz*s;box(0,px,BOT,y-4,pz,10,10,.5,yaw);box(0,px,y-9,y-4,pz,W*.8,8,.55,yaw)}}
  // central plaza: one seamless floor with a glowing grid, a stacked square spire and four corner pylons
  box(0,cx,-1,.3,cz,2*PZ,2*PZ,.7);for(let k=-6;k<=6;k++){box(1,cx+k*100,.3,.5,cz,1.2,2*PZ-20);box(1,cx,.3,.5,cz+k*100,2*PZ-20,1.2)}
  [[70,0,40],[50,40,100],[34,140,90],[20,230,80],[8,310,60]].forEach(([w,y,hh],k)=>{box(0,cx,y,y+hh,cz,w,w,.8);band(cx,cz,w,w,y+hh-2,k%2?2:1)});
  for(const sx of[-1,1])for(const sz of[-1,1]){const px=cx+sx*(PZ-80),pz=cz+sz*(PZ-80);box(0,px,0,80,pz,20,20,.75);box(0,px,80,92,pz,12,12,.7);band(px,pz,20,20,78,1);box(1,px,92,93,pz,12.4,12.4)}
  const geo=new THREE.BoxGeometry(1,1,1),_m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),col=new THREE.Color();
  for(const [key,A] of B){const m=key%4,ch=(key-m)/4,k=Math.floor(ch/NK),q=ch%NK,n=A.length/9,g=geo.clone();
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+(k+.5)*CS,150,z0+(q+.5)*CS),CS*.75+700);
    const I=new THREE.InstancedMesh(g,MAT[m],n);for(let a=0;a<n;a++){const o=a*9;_p.set(A[o],A[o+1],A[o+2]);_s.set(A[o+3],A[o+4],A[o+5]);_e.set(A[o+8],A[o+7],0,'YXZ');_q.setFromEuler(_e);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);col.setScalar(m?1:A[o+6]);I.setColorAt(a,col)}
    I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=!m;G.add(I)}
  bloomTag(G);G.visible=false;
  // the bloom pass draws everything with one override material: in three r128 an instanced mesh without per-instance colour then reuses
  // a program built for one with it and throws; a white instance colour on every instanced mesh keeps them all on the same program
  scene.traverse(o=>{if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)})}
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);if(on)scene.fog.color.set(0x4b4640);applyGfx();const F=FIGHTERS[0];if(F)F.H.root.visible=!on;if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the body waits under the spectator (map arrow, area check); it never moves on its own
  const S=OW2.sp;P.pos.set(S.x,0,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;FIGHTERS[0].H.root.visible=false}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt){const S=OW2.sp;let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,-315,1500);
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}skyDome.position.copy(camera.position)}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud{display:flex}body.ow2 #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=camYawV=0;camPitch=camPitchV=.35;OW2.sp={x:OW2X,y:60,z:OW2Z+600}}
