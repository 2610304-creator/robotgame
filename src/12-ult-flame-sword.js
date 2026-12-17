// ---------- ultimate: summoned flame sword ----------
// 0-.95 s summon (light pillar, sword spins down from the sky into the hand) · .95 grip, sword ignites · 1.45 wind-up · 1.62-1.9 lunging downward slash + fire wave · 2.9 sword fades
const _swQ=new Q4(),_swQ2=new Q4(),_swZ=new V3(0,0,1),SW_GRIP=[.12,-.3,0],SW_SCALE=.7,SW_T={grip:.95,wind:1.45,swing:1.62,hit:1.78,end:2.9},FIREFX=[],FWAVES=[];
const PHYS_MAT=THREE.MeshPhysicalMaterial||THREE.MeshStandardMaterial;
const mSwBlade=new PHYS_MAT({color:0x9a1022,metalness:.55,roughness:.28,clearcoat:1,clearcoatRoughness:.12,emissive:0xff3a00,emissiveIntensity:0}),// crimson core
  mSwEdge=new THREE.MeshStandardMaterial({color:0xffb347,metalness:.3,roughness:.3,emissive:0xff7a10,emissiveIntensity:.25}),// glowing inlay
  mSwSil=new PHYS_MAT({color:0xe4e8ee,metalness:.8,roughness:.2,clearcoat:.6,clearcoatRoughness:.15}),mSwSilD=std(0x9aa3ae,.8,.3),
  mSwGold=new PHYS_MAT({color:0xe5a92c,metalness:.9,roughness:.25,clearcoat:.5}),mSwGun=std(0x33373e,.7,.4),
  mSwRed=new THREE.MeshStandardMaterial({color:0xff2a3a,metalness:.2,roughness:.1,emissive:0xb0001a,emissiveIntensity:.7}),mSwGrip=std(0x1f2126,.3,.75);
// extrude a 2D outline (u = across the blade -> z, v = along it -> y), centred in thickness (x)
function swEx(pts,depth,holes,bev=.02){const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))sh.lineTo(p[0],p[1]);sh.closePath();
  if(holes)for(const h of holes){const H=new THREE.Path();H.moveTo(h[0][0],h[0][1]);for(const p of h.slice(1))H.lineTo(p[0],p[1]);H.closePath();sh.holes.push(H)}
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});g.translate(0,0,-depth/2);g.rotateY(PI/2);return g}
const swS=(pts,k)=>pts.map(p=>[p[0]*k,p[1]]),swM=pts=>pts.map(p=>[-p[0],p[1]]).reverse();
function buildSword(){const g=new THREE.Group(),piv=new THREE.Group(),b=new THREE.Group();g.add(piv);piv.add(b);
  piv.rotation.x=-PI/2;// blade leaves the fist at a right angle to the forearm
  b.position.y=-.92;// grip centre sits in the fist
  const L=3.55;
  // crimson core blade with a silver cutting-edge frame around it
  const out=[[-.4,.05],[-.5,-.22],[-.5,-2.95],[0,-3.75],[.5,-2.95],[.5,-.22],[.4,.05]],inn=[[-.3,-.08],[-.37,-.3],[-.37,-2.88],[0,-3.45],[.37,-2.88],[.37,-.3],[.3,-.08]];
  const core=mk(swEx(inn,.1,null,.02),mSwBlade,b);
  mk(swEx(out,.13,[inn],.02),mSwSil,b);
  // armour plates over the core: lower collar, mid band, with the glowing flame channel running up the middle
  mk(swEx([[-.38,-.12],[-.38,-.62],[0,-.82],[.38,-.62],[.38,-.12]],.17,null,.025),mSwSil,b);
  mk(swEx([[-.38,-1.72],[-.38,-1.98],[0,-2.12],[.38,-1.98],[.38,-1.72],[0,-1.86]],.17,null,.02),mSwSil,b);
  mk(swEx([[-.09,-.78],[-.13,-1.0],[-.13,-1.7],[0,-1.84],[.13,-1.7],[.13,-1.0],[.09,-.78]],.14,null,.01),mSwEdge,b);
  mk(swEx([[-.1,-2.12],[-.12,-2.3],[-.12,-2.85],[0,-3.15],[.12,-2.85],[.12,-2.3],[.1,-2.12]],.14,null,.01),mSwEdge,b);
  // dark seams and small vents
  for(const z of[1,-1]){mk(new THREE.BoxGeometry(.15,.9,.025),mSwGun,b,0,-1.3,z*.255);for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.19,.03,.13),mSwGun,b,0,-.3-k*.1,z*.2)}
  mk(new THREE.BoxGeometry(.19,.05,.2),mSwGun,b,0,-.45,0);
  // guard: gunmetal housing, hex shield plates both faces, gem in a gold ring, swept gold prongs
  mk(rbox(.36,.56,1.04,.06),mSwGun,b,0,.24,0);
  const hex=[[-.56,.04],[-.46,.46],[0,.62],[.46,.46],[.56,.04],[0,-.18]];
  for(const x of[1,-1]){const p=mk(swEx(hex,.05,null,.015),mSwSil,b,x*.2,.22,0);
    const ring=mk(new THREE.TorusGeometry(.15,.04,8,20),mSwGold,b,x*.25,.25,0,0,PI/2,0);const gem=mk(new THREE.OctahedronGeometry(.13),mSwRed,b,x*.25,.25,0);gem.scale.set(.6,1.25,1)}
  const prong=[[0,.12],[0,.42],[.5,-.08],[.74,-.62],[.58,-.56],[.3,-.12]],prong2=[[0,.0],[0,.22],[.32,-.12],[.46,-.5],[.34,-.46],[.18,-.12]];
  for(const z of[1,-1]){const P1=z>0?swM(prong):prong,P2=z>0?swM(prong2):prong2;/* the extrusion maps u to -z */mk(swEx(P1,.14,null,.02),mSwGold,b,0,.16,z*.46);mk(swEx(P2,.2,null,.02),mSwSilD,b,0,.5,z*.42)}
  // grip with gold bands, pommel with a short spike
  mk(cylG(.1,.86,12),mSwGrip,b,0,.92,0);for(const y of[.58,.92,1.26])mk(cylG(.118,.06,12),mSwGold,b,0,y,0);
  for(let k=0;k<5;k++)mk(new THREE.TorusGeometry(.104,.018,6,12),mSwGun,b,0,.66+k*.13,0,PI/2,0,0);
  mk(new THREE.CylinderGeometry(.17,.13,.2,6),mSwSil,b,0,1.45,0);mk(cylG(.15,.05,6),mSwGold,b,0,1.36,0);
  mk(new THREE.CylinderGeometry(.025,.06,.38,8),mSwGun,b,0,1.72,0);mk(new THREE.SphereGeometry(.06,10,8),mSwGold,b,0,1.92,0);
  g.userData.blade=core;g.userData.L=L;g.visible=false;return g}
function swordOf(F){if(!F.SW){const g=buildSword();scene.add(g);const pil=new THREE.Mesh(new THREE.CylinderGeometry(1.4,2.2,70,24,1,true),new THREE.MeshBasicMaterial({color:0xffc35a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
    const ring=new THREE.Mesh(new THREE.RingGeometry(2.2,3.4,40),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));ring.rotation.x=-PI/2;
    pil.visible=ring.visible=false;scene.add(pil);scene.add(ring);F.SW={g,pil,ring,held:false,E:-1.5}}return F.SW}
// flame particles (own texture: hot white core, orange body, red rim - reads on bright backgrounds too)
/* flame tongue texture painted with the same colour ramp as the flying flame waves (white core, gold, orange, deep red edge) */
const fireTex=HAS_DOM&&THREE.Sprite?(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');
  const fl=(sc,a)=>{x.save();x.translate(32,104);x.scale(sc,sc);x.beginPath();x.moveTo(0,-100);x.bezierCurveTo(14,-62,30,-30,22,-6);x.bezierCurveTo(16,14,-16,14,-22,-6);x.bezierCurveTo(-30,-30,-14,-62,0,-100);x.closePath();x.globalAlpha=a;x.fill();x.restore()};
  x.filter='blur(7px)';x.fillStyle='rgb(115,8,0)';fl(.85,.35);x.fillStyle='rgb(255,71,5)';fl(.7,.55);x.filter='blur(5px)';x.fillStyle='rgb(255,168,31)';fl(.5,.7);x.fillStyle='rgb(255,247,204)';fl(.28,.85);
  /* break the silhouette up so it reads as flickering fire, not a clean cartoon drop */
  x.filter='none';x.globalCompositeOperation='destination-out';for(let k=0;k<26;k++){x.globalAlpha=.25+Math.random()*.35;x.beginPath();x.arc(Math.random()*64,Math.random()*80,3+Math.random()*7,0,7);x.fill()}x.globalCompositeOperation='source-over';x.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);return t})():null;
function fireFx(x,y,z,sz,vy=3){if(!fireTex)return;let f=FIREFX.find(o=>o.t<=0);if(!f){if(FIREFX.length>220)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTex,transparent:true,depthWrite:false}));scene.add(s);f={s,t:0,v:new V3()};FIREFX.push(f)}
f.s.material.rotation=(Math.random()-.5)*.5;f.rot=(Math.random()-.5)*.6;
  f.t=f.L=.35+Math.random()*.3;f.sz=sz*1.15;f.s.visible=true;f.s.position.set(x,y,z);f.v.set((Math.random()-.5)*1.5,vy+Math.random()*2,(Math.random()-.5)*1.5)}
function updFireFx(dt){for(const f of FIREFX){if(f.t<=0)continue;f.t-=dt;if(f.t<=0){f.s.visible=false;continue}const u=1-f.t/f.L;f.s.position.addScaledVector(f.v,dt);
  f.s.material.rotation+=(f.rot||0)*dt;{const k=f.sz*(.6+u*.9)*(1-u*.4);f.s.scale.set(k*.7,k*(1.4-.3*u),1)}/* tongue-shaped, not round */f.s.material.color.setRGB(1,1-.35*u,1-.6*u);f.s.material.opacity=Math.min(.85,1.3*(1-u))}
  updFWaves(dt)}
// ---- flame waves: continuous shader flames on ribbon meshes (no round particle blobs, no gaps between frames) ----
const FW_VS=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`;
const FW_FS=`#include <logdepthbuf_pars_fragment>
uniform float uT,uOp,uMode,uSeed;varying vec2 vUv;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.55,s=0.;for(int k=0;k<4;k++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 ramp(float i){vec3 c=mix(vec3(.45,.03,0.),vec3(1.,.28,.02),smoothstep(.0,.35,i));c=mix(c,vec3(1.,.66,.12),smoothstep(.35,.7,i));return mix(c,vec3(1.,.97,.8),smoothstep(.78,1.,i));}
void main(){
#include <logdepthbuf_fragment>
vec2 u=vUv;float i=0.,ex=1.;
  if(uMode<.5){/* fire wall: flames licking upward */
    float n=fbm(vec2(u.x*9.+uSeed,u.y*2.6-uT*4.2)),n2=fbm(vec2(u.x*22.+uSeed*2.,u.y*5.-uT*7.));
    float top=.42+.5*n+.18*(n2-.5);i=clamp((top-u.y)/max(top,.05),0.,1.);i=pow(i,.8)*(.75+.5*n2);ex=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x)*(.45+.55*smoothstep(0.,.12,u.y));}
  else if(uMode<1.5){/* blade crescent / band: hot core line at v=0, ragged burning edge */
    float n=fbm(vec2(u.x*10.+uSeed,u.y*3.+uT*6.)),n2=fbm(vec2(u.x*26.-uT*3.,u.y*7.+uT*9.+uSeed));
    float d=u.y+(n-.5)*.55+(n2-.5)*.25;i=clamp(1.-d,0.,1.);i=i*i*(1.15+.3*n2);ex=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);}
  else{/* burning trail on the ground */
    float n=fbm(vec2(u.x*5.+uSeed,u.y*14.+uT*2.5)),n2=fbm(vec2(u.x*14.,u.y*30.-uT*4.));
    i=smoothstep(.35,.95,n*.8+n2*.45)*(1.-u.y*.85);ex=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);}
  i*=ex;float a=clamp(i*1.6,0.,1.)*uOp;if(a<.004)discard;gl_FragColor=vec4(ramp(min(1.,i*1.1)),a);}`;
let FW_MAT=null;
function fwMat(mode){if(!FW_MAT)FW_MAT=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uOp:{value:0},uMode:{value:0},uSeed:{value:0}},vertexShader:FW_VS,fragmentShader:FW_FS,transparent:true,depthWrite:false,blending:THREE.NormalBlending,side:THREE.DoubleSide});
  const m=FW_MAT.clone();m.uniforms.uMode.value=mode;m.uniforms.uSeed.value=Math.random()*50;return m}
// ribbon geometry from rows of points: rows[r][k]=[x,y,z], uv.x along k, uv.y = row value v[r]
function fwRibbon(rows,v){const n=rows[0].length,R=rows.length,pos=new Float32Array(R*n*3),uv=new Float32Array(R*n*2),idx=[];
  for(let r=0;r<R;r++)for(let k=0;k<n;k++){const o=r*n+k,p=rows[r][k];pos.set(p,o*3);uv[o*2]=k/(n-1);uv[o*2+1]=v[r]}
  for(let r=0;r<R-1;r++)for(let k=0;k<n-1;k++){const a=r*n+k,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);return g}
// three flame sheets crossed at 60 degrees: looks like a burning bush of fire from every side, not a flat card
function fwCross(PW,PH){const pos=[],uv=[],idx=[];let b=0;for(let a=0;a<3;a++){const ang=a*PI/3,c=Math.cos(ang),sn=Math.sin(ang);
    for(let k=0;k<7;k++){const x=(k/6-.5)*PW;pos.push(x*c,-.1,x*sn, x*c,PH,x*sn);uv.push(k/6,0,k/6,1)}
    for(let k=0;k<6;k++){const i0=b+k*2;idx.push(i0,i0+1,i0+2,i0+2,i0+1,i0+3)}b+=14}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
function fwMesh(geo,mode){const m=new THREE.Mesh(geo,fwMat(mode));m.frustumCulled=false;m.renderOrder=5;scene.add(m);return m}
function fwBuild(w){const N=24,W=w.w,s=w.F&&w.F.H?w.F.H.HSC:1,yaw=Math.atan2(w.dx,w.dz);w.ox=w.x;w.oz=w.z;w.M=[];
  if(w.arc){const B=W*.22,T=5.5*s,th=1.3*s,lead=[],tail=[],up=[],mid=[],dn=[];
    for(let k=0;k<N;k++){const x=(k/(N-1)-.5)*W,q=1-(2*x/W)**2,z=B*q,t=T*Math.pow(Math.max(q,0),.7)+.25*s,h=th*Math.pow(Math.max(q,0),.6)+.08*s;
      lead.push([x,0,z]);tail.push([x,0,z-t]);up.push([x,h,z-.15*s]);mid.push([x,0,z-.15*s]);dn.push([x,-h,z-.15*s])}
    w.M.push(fwMesh(fwRibbon([lead,tail],[0,1]),1),fwMesh(fwRibbon([up,mid,dn],[1,0,1]),1))}
  else{const B=W*.14,H=3.4*s,bot=[],top=[];for(let k=0;k<N;k++){const x=(k/(N-1)-.5)*W,z=B*(1-(2*x/W)**2);bot.push([x,-.1,z]);top.push([x,H,z])}
    w.M.push(fwMesh(fwRibbon([bot,top],[0,1]),0));
    w.pg=fwCross(1.9*s,2.7*s);w.patches=[];w.lastD=0;
    {const m=fwMesh(fwCross(2.2*s,3.2*s),0);w.M.push(m)}/* crossed flame at the wave front so it also has depth from the side */
    const tw=W*.8,trail=fwMesh(fwRibbon([[[-tw/2,0,1],[0,0,1],[tw/2,0,1]],[[-tw/2,0,0],[0,0,0],[tw/2,0,0]]],[0,1]),2);w.trail=trail;trail.rotation.y=yaw;trail.position.set(w.x,w.y+.06,w.z);trail.scale.z=.01}
  for(const m of w.M){m.rotation.y=yaw;m.position.set(w.x,w.y,w.z)}}
function fwFree(w){for(const m of[...(w.M||[]),w.trail])if(m){scene.remove(m);m.geometry.dispose();m.material.dispose()}if(w.patches)for(const q of w.patches){scene.remove(q.m);if(q.own)q.m.material.dispose()}if(w.pg)w.pg.dispose();w.M=null;w.trail=null;w.patches=null;w.pg=null}
const fwDown=T=>T.P.state==='down'||T.P.state==='getup';/* flames burn enemies that are already on the ground too */
function fwClear(){for(const w of FWAVES)fwFree(w);FWAVES.length=0}
function fwWarm(){try{const w={F:null,x:camera.position.x,y:camera.position.y-2,z:camera.position.z,dx:0,dz:1,w:1,arc:1};fwBuild(w);const w2={...w,arc:0};fwBuild(w2);renderer.compile(scene,camera);fwFree(w);fwFree(w2)}catch(e){}}
function updFWaves(dt){for(let i=FWAVES.length-1;i>=0;i--){const w=FWAVES[i];if(!w.M)fwBuild(w);w.t+=dt;const life=w.life||.75;
    const fin=w.end!=null,fo=fin?Math.max(0,1-(w.t-w.end)/.3):1,fi=Math.min(1,w.t/.05);
    if(!fin){const sp=(w.arc?44:34)*dt;w.x+=w.dx*sp;w.z+=w.dz*sp;if(!w.arc)w.y=groundAt(w.x,w.z,w.y+2)}
    for(const m of w.M){m.position.set(w.x,w.y,w.z);const U=m.material.uniforms;U.uT.value=time+w.t;U.uOp.value=fi*fo*(w.arc?1:Math.min(1,1.3-.5*w.t/life))}
    if(w.arc){const g=1+.25*Math.min(1,w.t/life);for(const m of w.M)m.scale.set(g,1,1)}
    if(w.trail){const d=Math.hypot(w.x-w.ox,w.z-w.oz);w.trail.scale.z=Math.max(.01,d);const U=w.trail.material.uniforms;U.uT.value=time+w.t;U.uOp.value=fi*(fin?Math.max(0,1-(w.t-w.end)/.6):1)}
    if(!fin){const s=w.F&&w.F.H?w.F.H.HSC:1;
      if(Math.random()<.7){const o=(Math.random()-.5)*w.w;fireFx(w.x-w.dz*o,(w.arc?w.y:w.y+.5+Math.random()*2*s),w.z+w.dx*o,.5+Math.random()*.4,w.arc?.5:3)}
      if(w.arc){strike(w.x,w.y,w.z,w.w*.5,w.dx,w.dz,22,6);
        for(const T of opponentsOf(w.F))if(!w.hit.has(T)){const ty=T.P.pos.y+.7*T.H.HSC,low=ty<w.y&&ty>w.y-5*s;/* also reaches enemies lying down or crawling under it */
          for(const o of[-.45,-.3,-.15,0,.15,.3,.45])if(hitTest(T,w.x-w.dz*o*w.w,w.y,w.z+w.dx*o*w.w,1.2)||(low&&hitTest(T,w.x-w.dz*o*w.w,ty,w.z+w.dx*o*w.w,1.2))){w.hit.add(T);damage(w.F,T,w.dmg||60,new V3(w.dx,0,w.dz),'down',T.P.pos.x,w.y,T.P.pos.z,fwDown(T)?'stomp':'push');break}}
        if(w.t>=life||rayDist(new V3(w.x,w.y,w.z),new V3(w.dx,0,w.dz),1)<.9){burst(w.x,w.y,w.z,14,9,1.1);w.end=w.t}}
      else{const gy=w.y;strike(w.x,gy+1,w.z,w.w*.5,w.dx,w.dz,22,8);
        for(const T of opponentsOf(w.F))if(!w.hit.has(T)&&(hitTest(T,w.x,gy+1.5,w.z,w.w*.5)||hitTest(T,w.x,T.P.pos.y+.5*T.H.HSC,w.z,w.w*.5))){w.hit.add(T);damage(w.F,T,w.dmg||70,new V3(w.dx,0,w.dz),'down',T.P.pos.x,T.P.pos.y+1.5,T.P.pos.z,fwDown(T)?'stomp':undefined)}
        if(w.t>=life)w.end=w.t}}
    // down-chop wave: flames burst up out of the ground wherever it passes and burn out behind it
    if(w.patches){const sc=w.F&&w.F.H?w.F.H.HSC:1,dist=Math.hypot(w.x-w.ox,w.z-w.oz);
      if(!fin)while(dist-w.lastD>1.1*sc){w.lastD+=1.1*sc;const mat=fwMat(0),life=.55+Math.random()*.25;
        for(let c=0;c<3;c++){const off=((c-1)*.33+(Math.random()-.5)*.18)*w.w,fw=(Math.random()-.5)*.9*sc,px=w.ox+w.dx*(w.lastD+fw)-w.dz*off,pz=w.oz+w.dz*(w.lastD+fw)+w.dx*off,m=new THREE.Mesh(w.pg,mat);m.frustumCulled=false;m.renderOrder=5;
          m.rotation.y=Math.random()*PI;m.position.set(px,groundAt(px,pz,w.y+2)+.02,pz);scene.add(m);w.patches.push({m,t:0,life,h:(.6+Math.random()*.55)*(c===1?1.15:.9),own:c===0})}}
      for(let j=w.patches.length-1;j>=0;j--){const q=w.patches[j];q.t+=dt;const a=q.t/q.life;
        if(a>=1){scene.remove(q.m);if(q.own)q.m.material.dispose();w.patches.splice(j,1);continue}
        q.m.scale.set(1,q.h*(a<.2?.3+.7*a/.2:1-.55*(a-.2)/.8),1);const U=q.m.material.uniforms;U.uT.value=time+q.t*1.3;U.uOp.value=(a<.1?a/.1:1)*(1-Math.pow(a,2))}}
    if(fin&&w.t-w.end>(w.trail?.6:.3)&&!(w.patches&&w.patches.length)){fwFree(w);FWAVES.splice(i,1)}}}
const _swV=new V3(),_swV2=new V3();
// per-frame: sword placement, summon visuals, flames (called after applyHero so the hand matrix is current)
function swordFx(F,dt){const P=F.P,summ=P.state==='ult'&&F.kit==='speed'&&!F.S.noUlt,on=P.mode==='robot'&&P.hp>0&&(summ||(P.swT||0)>0);if(!on&&!F.SW)return;const W=swordOf(F),g=W.g,t=summ?P.st:9,s=F.H.HSC,hand=F.H.bn.hand[-1];
  if(!on){if(g.visible){g.getWorldPosition(_swV);burst(_swV.x,_swV.y,_swV.z,14,7,1);for(let k=0;k<10;k++)fireFx(_swV.x+(Math.random()-.5)*3,_swV.y+(Math.random()-.5)*3,_swV.z+(Math.random()-.5)*3,1.0)}
    if(g.parent!==scene)scene.attach(g);g.visible=false;W.pil.visible=W.ring.visible=false;W.held=false;return}
  g.visible=true;
  // light pillar + ground ring during the summon
  const pa=!summ?0:t<SW_T.grip?ss(0,.25,t):Math.max(0,1-(t-SW_T.grip)/.35);W.pil.visible=false;W.ring.visible=false;/* light pillar and ground ring removed *//* light pillar removed */
  if(pa>.01){W.ring.position.set(P.pos.x,P.pos.y+.08,P.pos.z);W.ring.rotation.z+=dt*4;W.ring.scale.setScalar(s*(1+.25*Math.sin(t*9)));W.ring.material.opacity=.8*pa}
  if(t<SW_T.grip){// spins down from the sky into the raised hand
    if(g.parent!==scene)scene.attach(g);const u=ss(0,SW_T.grip,t),h=(1-u)*26*s,AN=F.H.AN,bn=F.H.bn,arm=AN.get(bn.sh[-1]).x+AN.get(bn.el[-1]).x+(AN.get(bn.hand[-1])||{x:0}).x;
    /* the wrist turns first so the open hand already lines up with the incoming grip; the sword then drops straight into it */
    hand.rotateX((-1.45-arm)*ss(.25,SW_T.grip-.2,t));hand.updateMatrixWorld(true);
    hand.localToWorld(_swV.set(SW_GRIP[0],SW_GRIP[1],SW_GRIP[2]));hand.getWorldQuaternion(_swQ);
    g.position.set(_swV.x,_swV.y+h,_swV.z);g.quaternion.copy(_swQ).multiply(_swQ2.setFromAxisAngle(_swZ,t*14*(1-u)*(1-ss(SW_T.grip-.35,SW_T.grip-.08,t))));g.scale.setScalar(SW_SCALE*s*Math.min(1,t*3.5));
    if(Math.random()<.6)fireFx(g.position.x,g.position.y,g.position.z,1.4*s,1)}
  else{if(!W.held){W.held=true;hand.add(g);g.rotation.order='XYZ';g.quaternion.identity();g.position.set(SW_GRIP[0],SW_GRIP[1],SW_GRIP[2]);g.rotation.set(0,0,0);g.scale.setScalar(SW_SCALE);W.E=-1.45;hand.getWorldPosition(_swV);
      burst(_swV.x,_swV.y,_swV.z,26,12,1.4);puff(P.pos.x,P.pos.y+.3,P.pos.z,14,7,1.4);shake=Math.max(shake,.35);try{sfx.ult();clank(900,0,.1);clank(1350,.06,.08)}catch(e){}}}
  if(W.held){const AN=F.H.AN,bn=F.H.bn,arm=AN.get(bn.sh[-1]).x+AN.get(bn.el[-1]).x+(AN.get(bn.hand[-1])||{x:0}).x,at=P.state==='ultAtk',ua=P.st,E=summ?(t<SW_T.grip+.12?-1.45:-.75):at?(P.uv==='side'?arm+(ua<UA_T.wind?2.3:ua<UA_T.hit+.1?1.0:1.8):ua<UA_T.hit?-3.7:.55):-.75,r=at&&ua>UA_T.wind-.05&&ua<UA_T.hit+.1?32:14;
    W.E+=(E-W.E)*Math.min(1,r*dt);g.rotation.set(0,0,0);g.position.set(SW_GRIP[0],SW_GRIP[1],SW_GRIP[2]);hand.rotateX(W.E-arm);hand.updateMatrixWorld(true)}/* the grip stays inside the curled fingers; the wrist (whole fist) turns to aim the blade */// blade angle = arm angle + wrist; -1.57 points straight up
  // flames: ignite after the grip, roar during the swing
  const ig=summ?(t<SW_T.grip?0:ss(SW_T.grip,SW_T.grip+.3,t)):Math.min(1,(P.swT||0)/.4);mSwBlade.emissiveIntensity=.35*ig;mSwEdge.emissiveIntensity=.25+2.2*ig;
  if(ig>.05){const bl=g.userData.blade,sw=P.state==='ultAtk'&&P.st>UA_T.wind-.08&&P.st<UA_T.hit+.2,n=sw?5:2;bl.updateMatrixWorld(true);
    for(let k=0;k<n;k++){_swV2.set((Math.random()-.5)*.1,-.3-Math.random()*(g.userData.L-.1),(Math.random()<.5?-1:1)*(.42+Math.random()*.15));bl.localToWorld(_swV2);fireFx(_swV2.x,_swV2.y,_swV2.z,(sw?.75+Math.random()*.7:.45+Math.random()*.4)*s*ig,2.5)}}}
// gameplay: the summon, then 10 s with the sword in hand; attack 1 alternates an overhead chop (fire wave along the ground)
// and a horizontal slash (a crescent of flame flying forward)
const SWORD_TIME=10,UA_T={wind:.2,hit:.3,end:.6};
function ultSword(F,dt){const P=F.P,t=P.st,i=F.inp,S=F.S;
  /* the summon no longer roots you: walk/run (a bit slower) while the sword comes down and is caught */
  const onG=P.pos.y<=(P.gy||0)+.05,mag=(G.state==='fight'||G.free)?i.mag:0,ts=mag>.1?(mag>.82?S.run*.75:S.walk*.8*(mag/.82)):0,k=1-Math.exp(-(onG?10:3)*dt);
  const dx=mag>.1?i.x/mag:0,dz=mag>.1?i.z/mag:0;P.vel.x=lerp(P.vel.x,dx*ts,k);P.vel.z=lerp(P.vel.z,dz*ts,k)
  if(t>SW_T.grip+.25){P.state='move';P.swT=SWORD_TIME;P.uvN=0}}
function startUltAtk(F){F.tgtForce=true;const P=F.P;if(!enUse(F,2))return;P.uv=(P.uvN=(P.uvN|0)+1)%2?'side':'down';P.state='ultAtk';P.st=0;P.hitDone=false;steerFace(F);try{sfx.swing()}catch(e){}}
function ultAtk(F,dt){const P=F.P,s=F.H.HSC,f=fwd(F);P.st+=dt;const t=P.st;
  if(t<UA_T.wind)faceOpp(F,.35);
  if(t<UA_T.hit){P.vel.x=f.x*7*s;P.vel.z=f.z*7*s}else{P.vel.x*=Math.pow(.01,dt);P.vel.z*=Math.pow(.01,dt)}
  if(t>=UA_T.hit&&!P.hitDone){P.hitDone=true;const side=P.uv==='side',cx=P.pos.x+f.x*3.4*s,cy=P.pos.y+(side?2.6:1.8)*s,cz=P.pos.z+f.z*3.4*s;
    strike(cx,cy,cz,3*s,f.x,f.z,30,side?6:12);
    for(const T of opponentsOf(F))if(hitTest(T,cx,cy,cz,(side?3.6:2.6)*s))damage(F,T,side?190:230,f,'down',cx,cy,cz,side?'push':'cleave');
    if(side)FWAVES.push({F,arc:1,x:P.pos.x+f.x*2.5*s,y:cy,z:P.pos.z+f.z*2.5*s,dx:f.x,dz:f.z,w:9.5*s,t:0,life:.85,dmg:150,hit:new Set()});
    else{FWAVES.push({F,x:P.pos.x+f.x*3*s,y:P.pos.y,z:P.pos.z+f.z*3*s,dx:f.x,dz:f.z,w:3.4*s,t:0,life:.75,dmg:170,hit:new Set()});puff(cx,P.pos.y+.3,cz,14,8,1.6)}
    burst(cx,cy,cz,22,12,1.3);for(let k=0;k<4;k++)fireFx(cx+(Math.random()-.5)*3*s,cy+(Math.random()-.5)*2*s,cz+(Math.random()-.5)*3*s,(.8+Math.random()*.6)*s,2);
    shake=Math.max(shake,side?.55:.8);hitstop=Math.max(hitstop,.07);try{sfx.slam();bladeSfx(2)}catch(e){}}
  if(t>=UA_T.end)P.state='move'}
// pose overrides for the ultimate (right hand = -1 holds the sword)
function ultAtkPose(F,setT){const P=F.P,t=P.st,R=-1,Lh=1,w=t<UA_T.wind,k=!w&&t<UA_T.hit+.18;
  if(P.uv==='side'){const TW=1.57;/* upper arm twisted 90° left: the bent forearm and blade lie flat across the body, then the elbow and torso unwind left -> right */
    if(w){setT('chest',.1,.6);setT('waist',.05,.25);setT('hips',0,.15);setT('sh'+R,-1.45,TW,0);setT('el'+R,-1.55);setT('sh'+Lh,-.7,0,Lh*.35);setT('el'+Lh,-1.5);setT('th'+Lh,-.3);setT('kn'+Lh,.5);setT('th'+R,.25)}
      else if(k){setT('chest',.15,-.55);setT('waist',.05,-.25);setT('hips',0,-.12);setT('sh'+R,-1.5,TW,0);setT('el'+R,-.1);setT('sh'+Lh,-.2,0,Lh*.75);setT('el'+Lh,-.7);setT('th'+R,-.55);setT('kn'+R,.55);setT('th'+Lh,.35)}
      else{setT('chest',.1,-.4);setT('waist',0,-.15);setT('sh'+R,-1.35,TW,0);setT('el'+R,-.05)}}
  else{if(w){for(const q of[1,-1]){setT('sh'+q,-3.1,0,q*.08);setT('el'+q,-.6)}setT('chest',-.4);setT('waist',-.15);setT('th'+R,.3);setT('th'+Lh,-.5);setT('kn'+Lh,.5)}
      else if(k){for(const q of[1,-1]){setT('sh'+q,-.75,0,q*.05);setT('el'+q,-.1)}setT('chest',.75);setT('waist',.3);setT('neck',-.35);setT('th'+R,-.9);setT('kn'+R,1.0);setT('th'+Lh,.4);setT('kn'+Lh,.45)}
      else{setT('sh'+R,-1.1,0,R*.15);setT('el'+R,-.3);setT('chest',.25)}}
  return k?34:22}
function ultPose(F,setT,dt=1/60){const P=F.P,t=P.st,R=-1,Lh=1,g=SW_T.grip,sp=Math.hypot(P.vel.x,P.vel.z);let rate;
  // 1) reach up with an open hand while the sword spins down  2) catch: the arm gives a little under the weight, knees dip
  // 3) bring the blade down in an arc into the ready grip
  if(t<g-.12){const u=ss(0,.35,t),br=Math.sin(t*6)*.04;setT('sh'+R,-2.85*u-.2,0,R*(.12+.1*u));setT('el'+R,-.15-.3*(1-u));setT('sh'+Lh,-.35,0,Lh*.45);setT('el'+Lh,-1.3);
    setT('chest',-.18*u+br,R*.12);setT('waist',-.05*u);setT('neck',.42*u);rate=14}
  else if(t<g+.12){setT('sh'+R,-2.4,0,R*.18);setT('el'+R,-.75);setT('sh'+Lh,-.45,0,Lh*.5);setT('el'+Lh,-1.2);setT('chest',.06,R*.1);setT('neck',.15);
    if(sp<.6)for(const q of[1,-1]){setT('th'+q,-.38,0,q*.2);setT('kn'+q,.75);setT('ft'+q,-.3)}rate=30}
  else{const u=ss(g+.12,g+.25,t);setT('sh'+R,lerp(-2.0,-.95,u),0,R*lerp(.5,.18,u));setT('el'+R,lerp(-1.1,-.45,u));setT('sh'+Lh,-.3,0,Lh*.4);setT('el'+Lh,-.9);setT('chest',.05,R*.2*(1-u));setT('neck',0);rate=18}
  // legs: walk/run cycle if moving, otherwise a firm stance
  if(sp>.6){P.ph+=dt*(4.2+sp*.5);const s1=Math.sin(P.ph),c1=Math.cos(P.ph);{const st=Math.sign(s1);if(st!==F.lastStep){F.lastStep=st;try{sfx.step(false)}catch(e){}}}
    for(const q of[1,-1]){setT('th'+q,-q*s1*.6-.15,0,q*.08);setT('kn'+q,.3+.9*Math.max(0,q*c1));setT('ft'+q,-.12)}}
  else if(!(t>=g-.12&&t<g+.12))for(const q of[1,-1]){setT('th'+q,-.18,0,q*.2);setT('kn'+q,.3);setT('ft'+q,-.1)}
  return rate}
