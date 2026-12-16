// ---------- open world 2: a vast Art Deco machine metropolis, 25 km square ----------
// Design notes (from the film's city: Art Deco massing, warm golden haze, mines under the city, raised race tracks):
//  - Plan: a radial-axial layout round a central plaza - eight grand avenues and four octagonal ring roads, all straight segments.
//  - Ground plane: one continuous deck slab (20 m thick) under everything, with gold and amber lane inlays and a sunburst in the plaza.
//  - Urban fabric: setback (ziggurat) megablocks on chamfered plans - podium, two to four set-back tiers with gilded spandrel bands,
//    fluted piers and light slots on the shaft, chevron fins and a needle on the tall crowns; they grow taller towards the centre.
//  - Skyways: raised maglev tracks over four avenues and one ring, on stepped piers, with amber edge lighting.
//  - Sub-level: an energon mine cavern 240 m down under the whole deck, on chamfered support columns, with glowing crystal veins and
//    mine rails, reached through great stepped shafts in the deck.
//  - Atmosphere: warm haze instead of the night sky, and soft volumetric light shafts.
// Flat open sites are kept in OW2.lots for buildings later. The player flies as a free spectator camera (no body, no collisions).
const OW2X=100000,OW2Z=0,OW2H=12500;
const OW2={built:false,on:false,grp:null,lots:[],sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Hash(i,j){let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function ow2Noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(ow2Hash(i,j),ow2Hash(i+1,j),u),lerp(ow2Hash(i,j+1),ow2Hash(i+1,j+1),u),v)}
function ow2Build(){if(OW2.built)return;OW2.built=true;const G=new THREE.Group();scene.add(G);OW2.grp=G;const M=shMats(),X=shTex();
  // metal and gilt: the panel texture is laid out in world space on every face, so stretched pieces keep 16 m panels
  const mt=X.map.clone();mt.needsUpdate=true;mt.wrapS=mt.wrapT=THREE.RepeatWrapping;
  const tri=(c,me,ro)=>{const m=new THREE.MeshStandardMaterial({color:c,metalness:me,roughness:ro,map:mt});m.customProgramCacheKey=()=>'ow2tri';
    m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{mat4 im=modelMatrix;\n#ifdef USE_INSTANCING\nim=modelMatrix*instanceMatrix;\n#endif\nvWP=(im*vec4(transformed,1.)).xyz;vWN=normalize(mat3(im)*objectNormal);}');
      s.fragmentShader='varying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 an=abs(vWN);vec2 uw=an.y>.5?vWP.xz:(an.x>.5?vWP.zy:vWP.xy);vec4 texelColor=texture2D(map,uw/16.);texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;}')};return m};
  const ray=new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.05,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const MAT=[tri(0x5a5f66,.7,.45),M.glowC.clone(),M.glowA.clone(),M.glowR.clone(),tri(0xb07a30,.9,.3),ray];
  // pieces: 0 box, 1 chamfered prism (octagonal plan, 15% corners); a unit size, scaled per instance
  const sh=new THREE.Shape([[-.5,-.35],[-.35,-.5],[.35,-.5],[.5,-.35],[.5,.35],[.35,.5],[-.35,.5],[-.5,.35]].map(([a,b])=>new THREE.Vector2(a,b)));
  const oct=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});oct.rotateX(-PI/2);oct.translate(0,-.5,0);
  const GEO=[new THREE.BoxGeometry(1,1,1),oct];
  let sd=0x9e3779b9;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a);
  // pieces are collected per 2.5 km chunk, shape and material, then drawn as one instanced mesh each (chunks outside the view are skipped)
  const CS=2500,NK=Math.ceil(2*OW2H/CS),B=new Map(),x0=OW2X-OW2H,z0=OW2Z-OW2H,cx=OW2X,cz=OW2Z;
  const put=(g,m,x,y0,y1,z,sx,sz,tone=1,yaw=0,tilt=0)=>{const key=((clamp(Math.floor((x-x0)/CS),0,NK-1)*NK+clamp(Math.floor((z-z0)/CS),0,NK-1))*2+g)*6+m;let A=B.get(key);if(!A)B.set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone,yaw,tilt)};
  const box=(m,x,y0,y1,z,sx,sz,t,yaw,tilt)=>put(0,m,x,y0,y1,z,sx,sz,t,yaw,tilt),prism=(m,x,y0,y1,z,sx,sz,t,yaw)=>put(1,m,x,y0,y1,z,sx,sz,t,yaw);
  // a long straight strip from (ax,az) to (bx,bz), cut into 500 m pieces so each sits in its own chunk
  const strip=(m,ax,az,bx,bz,y0,y1,w,t=1)=>{const L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az),n=Math.ceil(L/500);for(let k=0;k<n;k++){const f=(k+.5)/n;box(m,lerp(ax,bx,f),y0,y1,lerp(az,bz,f),w,L/n,t,yaw)}};
  // ---- plan: grand avenues, ring roads, shafts ----
  const RINGS=[2200,4800,7800,11000],AV=8,octR=(x,z)=>{const a=Math.abs(x-cx),b=Math.abs(z-cz);return Math.max(a,b,(a+b)/Math.SQRT2)};
  const onAv=(x,z,m)=>{const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz);if(r<700+m)return true;for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a);if(dx*ux+dz*uz>0&&Math.abs(dx*uz-dz*ux)<70+m)return true}
    const o=octR(x,z);for(const R of RINGS)if(Math.abs(o-R)<60+m)return true;return false};
  const T=500,NT=2*OW2H/T,shaft=new Set();
  while(shaft.size<34){const i=Math.floor(rr(2,NT-2)),j=Math.floor(rr(2,NT-2)),x=x0+(i+.5)*T,z=z0+(j+.5)*T;if(Math.hypot(x-cx,z-cz)>2600&&!onAv(x,z,260))shaft.add(i*NT+j)}
  const inShaft=(x,z,m)=>{const i=Math.floor((x-x0)/T),j=Math.floor((z-z0)/T);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=(i+a)*NT+(j+b);if(!shaft.has(k))continue;const sx=x0+(i+a+.5)*T,sz=z0+(j+b+.5)*T;if(Math.abs(x-sx)<T/2+m&&Math.abs(z-sz)<T/2+m)return true}return false};
  // ---- ground plane: the deck slab, open over the shafts ----
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+.5)*T,z=z0+(j+.5)*T;
    if(!shaft.has(i*NT+j)){box(0,x,-20,0,z,T,T,.42+ow2Hash(i,j)*.08);continue}
    // a mine shaft: gilded rim, walls stepping in three setbacks on the way down, a lift tower in one corner
    for(const [fx,fz,L,ry] of[[0,-1,T,0],[0,1,T,0],[-1,0,T,1],[1,0,T,1]]){
      for(let k=0;k<3;k++){const o=T/2-6-k*14,y1=-20-k*70,y0=-240,th=12;if(ry)box(0,x+fx*o,y0,y1,z,th,L-2*k*14,.5);else box(0,x,y0,y1,z+fz*o,L-2*k*14,th,.5);
        if(ry)box(2,x+fx*(o-6.2),y1-1.2,y1-.6,z,.6,L-2*k*14-12);else box(2,x,y1-1.2,y1-.6,z+fz*(o-6.2),L-2*k*14-12,.6)}
      if(ry)box(4,x+fx*(T/2-1),0,2.5,z,3,L+3);else box(4,x,0,2.5,z+fz*(T/2-1),L+3,3)}
    const lx=x-T/2+60,lz=z-T/2+60;for(const [a,b] of[[-1,-1],[1,-1],[-1,1],[1,1]])box(0,lx+a*14,-240,60,lz+b*14,4,4,.55);for(let y=-220;y<60;y+=40)box(0,lx,y,y+2,lz,32,32,.5);box(2,lx,58,60,lz,30,30)}
  // avenue and ring inlays on the deck: a gold centre line, amber lane lines
  for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),r1=OW2H*(k%2?1.35:1);
    strip(4,cx+ux*700,cz+uz*700,cx+ux*r1,cz+uz*r1,0,.4,4);for(const e of[-1,1])strip(2,cx+ux*700+uz*e*55,cz+uz*700-ux*e*55,cx+ux*r1+uz*e*55,cz+uz*r1-ux*e*55,0,.3,1.2)}
  const octP=(R,i)=>{const a=PI/8+i*PI/4,r=R/Math.cos(PI/8);return [cx+Math.sin(a)*r,cz+Math.cos(a)*r]};
  for(const R of RINGS)for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(4,ax,az,bx,bz,0,.4,4);for(const e of[-50,50]){const [px,pz]=octP(R+e,i),[qx,qz]=octP(R+e,i+1);strip(2,px,pz,qx,qz,0,.3,1.2)}}
  // ---- urban fabric: Art Deco setback megablocks ----
  const tower=(x,z,fw,fd,H,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const ph=Math.min(H*.12,rr(8,22));prism(0,x,0,ph,z,fw*1.35,fd*1.35,.55,yaw);prism(4,x,ph-1.2,ph,z,fw*1.37,fd*1.37,1,yaw);
    const n=H>320?4:H>150?3:2,fr=[[1],[.62,.38],[.5,.3,.2],[.44,.26,.18,.12]][n-1];let y=ph,w=fw,d=fd;
    for(let k=0;k<n;k++){const h=(H-ph)*fr[k];prism(0,x,y,y+h,z,w,d,rr(.55,.85),yaw);prism(4,x,y+h-1.6,y+h,z,w+1.2,d+1.2,1,yaw);
      if(k===0&&H>90){// fluted piers and light slots on the two long faces
        const np=Math.min(9,Math.floor(w*.7/9));for(let q=0;q<np;q++){const u=(q-(np-1)/2)*w*.7/Math.max(1,np-1||1);
          for(const e of[-1,1]){const [px,pz]=P(u,e*(d/2+.6));box(0,px,y,y+h-2,pz,2.2,1.4,.5,yaw);if(q<np-1&&rnd()<.45){const [lx,lz]=P(u+w*.35/Math.max(1,np-1),e*(d/2+.2));box(rnd()<.8?2:1,lx,y+h*.1,y+h*.85,lz,.7,.5,1,yaw)}}}}
      y+=h;w*=.74;d*=.74}
    if(H>200){// chevron crown: fins leaning in on front and back, a needle with a beacon
      for(const e of[-1,1])for(const u of[-w*.3,0,w*.3]){const [px,pz]=P(u,e*d*.42);box(4,px,y,y+w*.9,pz,w*.16,1.4,1,yaw,-e*.32)}
      box(0,x,y,y+H*.18,z,2.2,2.2,.6,yaw);box(3,x,y+H*.18,y+H*.18+2,z,1.4,1.4,1,yaw)}
    else{prism(0,x,y,y+8,z,w*.6,d*.6,.7,yaw);prism(4,x,y+8,y+10,z,w*.4,d*.4,1,yaw)}};
  const SP=260,NS=Math.floor(2*OW2H/SP);
  for(let i=0;i<NS;i++)for(let j=0;j<NS;j++){const x=x0+(i+rr(.25,.75))*SP,z=z0+(j+rr(.25,.75))*SP,r=Math.hypot(x-cx,z-cz),dens=clamp(1-r/13000,0,1);
    const fw=rr(60,150),fd=fw*rr(.65,1.25),m=Math.max(fw,fd)*.68;if(onAv(x,z,m)||inShaft(x,z,m+20))continue;
    if(rnd()>.35+dens*.6){OW2.lots.push({id:OW2.lots.length,x,z,w:180,d:180,used:false});continue}
    const H=(30+Math.pow(dens,1.6)*rr(120,560)+rr(0,60))*(.7+ow2Noise(x/1500,z/1500)*.6),yaw=Math.round(Math.atan2(x-cx,z-cz)/(PI/4))*PI/4;
    tower(x,z,fw,fd,H,yaw)}
  // ---- skyways: raised maglev tracks on stepped piers over four avenues and the second ring ----
  const sky=(ax,az,bx,bz,y)=>{const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,W=34;strip(0,ax,az,bx,bz,y-5,y,W,.55);
    for(const e of[-1,1]){strip(0,ax+uz*e*(W/2-.6),az-ux*e*(W/2-.6),bx+uz*e*(W/2-.6),bz-ux*e*(W/2-.6),y,y+1.8,1.2,.5);strip(2,ax+uz*e*(W/2+.2),az-ux*e*(W/2+.2),bx+uz*e*(W/2+.2),bz-ux*e*(W/2+.2),y-3,y-2.2,.5)}
    const yaw=Math.atan2(ux,uz);for(let t=120;t<L;t+=240){const px=ax+ux*t,pz=az+uz*t;prism(0,px,0,y-12,pz,12,12,.5,yaw);prism(0,px,y-12,y-5,pz,W*.85,14,.55,yaw);prism(4,px,y-13,y-12,pz,16,16,1,yaw)}};
  for(let k=0;k<AV;k+=2){const a=k*PI/4+PI/4,ux=Math.sin(a),uz=Math.cos(a);sky(cx+ux*900,cz+uz*900,cx+ux*OW2H*1.3,cz+uz*OW2H*1.3,90+k*12)}
  for(let i=0;i<8;i++){const [ax,az]=octP(RINGS[1],i),[bx,bz]=octP(RINGS[1],i+1);sky(ax,az,bx,bz,150)}
  // ---- sub-level: the energon mine cavern under the whole deck ----
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)box(0,x0+(i+.5)*2500,-260,-240,z0+(j+.5)*2500,2500,2500,.22);
  for(let i=0;i<Math.floor(2*OW2H/350);i++)for(let j=0;j<Math.floor(2*OW2H/350);j++){const x=x0+(i+rr(.3,.7))*350,z=z0+(j+rr(.3,.7))*350;if(inShaft(x,z,10))continue;
    prism(0,x,-240,-20,z,14,14,.5);prism(4,x,-34,-28,z,22,22,1);prism(0,x,-240,-232,z,22,22,.45);
    if(rnd()<.3)for(let q=0;q<5;q++){const s=rr(3,9);box(rnd()<.8?1:2,x+rr(-60,60),-240,-240+s,z+rr(-60,60),s*.6,s*.6,1,rnd()*PI,rr(-.4,.4))}}
  for(let k=1;k<25;k+=2){const o=x0+k*1000;for(const e of[-1.5,1.5]){strip(0,o+e,z0,o+e,z0+2*OW2H,-240,-239,.5,.4);strip(0,x0,o+e,x0+2*OW2H,o+e,-240,-239,.5,.4)}strip(1,o,z0,o,z0+2*OW2H,-239.9,-239.7,.6)}
  // ---- central plaza: sunburst inlay, gilded octagon lines, a stepped Art Deco spire and four obelisks ----
  for(let k=0;k<16;k++){const a=k*PI/8;strip(4,cx+Math.sin(a)*40,cz+Math.cos(a)*40,cx+Math.sin(a)*640,cz+Math.cos(a)*640,0,.35,k%2?2:4)}
  for(const R of[200,420,640])for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(R===640?4:2,ax,az,bx,bz,0,.35,R===640?6:1.6)}
  {let y=0;[[90,30],[70,60],[54,90],[40,80],[28,70],[18,50]].forEach(([w,h],k)=>{prism(0,cx,y,y+h,cz,w,w,.75);prism(4,cx,y+h-2,y+h,cz,w+1.5,w+1.5,1);
      if(k<4)for(let q=0;q<4;q++){const a=q*PI/2,px=cx+Math.sin(a)*(w/2+.8),pz=cz+Math.cos(a)*(w/2+.8);box(2,px,y+4,y+h-4,pz,q%2?.6:w*.08,q%2?w*.08:.6,1)}y+=h});
    for(const e of[-1,1])for(const f of[0,1]){const px=f?cx+e*7:cx,pz=f?cz:cz+e*7;box(4,px,y,y+30,pz,f?1.4:8,f?8:1.4,1,0,0)}box(0,cx,y,y+90,cz,3,3,.7);box(3,cx,y+90,y+93,cz,2,2,1);
    for(const sx of[-1,1])for(const sz of[-1,1]){const px=cx+sx*470,pz=cz+sz*470;prism(0,px,0,12,pz,30,30,.6);prism(0,px,12,110,pz,14,14,.7);prism(4,px,108,112,pz,16,16,1);box(0,px,112,150,pz,4,4,.7,PI/4);box(2,px,20,100,pz-7.2,.6,1.6,1)}}
  // ---- volumetric light shafts slanting down through the haze ----
  for(let k=0;k<90;k++){const r=rr(500,9000),a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,w=rr(60,240);box(5,x,-20,1400,z,w,w*rr(.2,.5),1,rnd()*PI,rr(-.25,.25))}
  const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),col=new THREE.Color();
  for(const [key,A] of B){const m=key%6,g=((key-m)/6)%2,ch=Math.floor(key/12),k=Math.floor(ch/NK),q=ch%NK,n=A.length/9,geo=GEO[g].clone();
    geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+(k+.5)*CS,300,z0+(q+.5)*CS),CS*.75+1200);
    const I=new THREE.InstancedMesh(geo,MAT[m],n);for(let a=0;a<n;a++){const o=a*9;_p.set(A[o],A[o+1],A[o+2]);_s.set(A[o+3],A[o+4],A[o+5]);_e.set(A[o+8],A[o+7],0,'YXZ');_q.setFromEuler(_e);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);col.setScalar(m===1||m===2||m===3||m===5?1:A[o+6]);I.setColorAt(a,col)}
    I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=m===0||m===4;if(m===5)I.renderOrder=5;G.add(I)}
  G.visible=false;
  // the bloom pass draws everything with one override material: in three r128 an instanced mesh without per-instance colour then reuses
  // a program built for one with it and throws; a white instance colour on every instanced mesh keeps them all on the same program
  scene.traverse(o=>{if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)})}
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);skyDome.visible=!on;if(on){scene.fog.color.set(0x6e604f);scene.background.set(0x6e604f);sun.color.set(0xffd6a0);sun.intensity=2.1;if(HEMI)HEMI.intensity=.6}applyGfx();const F=FIGHTERS[0];if(F)F.H.root.visible=!on;if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the body waits under the spectator (map arrow, area check); it never moves on its own
  const S=OW2.sp;P.pos.set(S.x,0,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;FIGHTERS[0].H.root.visible=false}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt){const S=OW2.sp;let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,-236,1800);
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}skyDome.position.copy(camera.position)}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud{display:flex}body.ow2 #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=camYawV=0;camPitch=camPitchV=.35;OW2.sp={x:OW2X,y:70,z:OW2Z+900}}
