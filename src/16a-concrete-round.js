// ---------- Slabshot's concrete round: a ball of concrete plates over a glowing core (tools/mech-blender/build_shell.py, data in 08b3c) ----------
// It leaves the bore small and swells to its full size, light in every joint and a hot white and pink glow over it and a tail of the same light. On the hit a blue-white blast covers
// the target and smoke rises; splashes of concrete fly out of it, and what hit the target has run over it and set. Geometry is shared.
const RND={s:1.35,open:[0,.09]};let RND_M=null,RND_S=null;
function rndInit(){if(RND_M)return RND_M;const s=atob(SHELL_D.d),z=new Uint8Array(s.length),keep=MECH_U;for(let i=0;i<s.length;i++)z[i]=s.charCodeAt(i);SHELL_D.d='';
  MECH_U=SH_INFL(z,new Uint8Array(SHELL_D.n));for(const k in SHELL_T){MECH_T[k]=SHELL_T[k];mechGeo(k,false)}MECH_U=keep;
  return RND_M={m:mechMat(0xffffff,0,0xff2f66)}}
// set concrete: matt and grey, with the sand in it, damp streaks along the fall line; `wet` 1 = just hit (dark, shining), 0 = set
let CRT_M=null;function crustMat(){rndInit();const m=new THREE.MeshStandardMaterial({color:0xffffff,map:RND_M.m.map,roughness:.9,metalness:0,envMapIntensity:.55}),u=m.userData.wet={value:0};
  m.onBeforeCompile=s=>{s.uniforms.uWet=u;s.vertexShader='varying vec3 vCp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCp=position;');
    s.fragmentShader=('varying vec3 vCp;uniform float uWet;\nfloat ch(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader)
     .replace('#include <map_fragment>','#include <map_fragment>\nfloat cW=cn(vec3(vCp.x*7.,vCp.y*.8,vCp.z*7.)+7.),cG=cn(vCp*44.),cH=smoothstep(.86,.93,cn(vCp*15.+3.));diffuseColor.rgb*=mix((1.0+.30*cW)*(.88+.24*cG)*(1.-.45*cH),.62+.2*cW,uWet)*vec3(.97,1.,1.04);')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.93,.22,uWet);')};m.customProgramCacheKey=()=>'crust1';return m}
const crustPart=(k,m)=>{const g=new THREE.Group();mechMesh(k,false,m,g);const o=g.children[0];g.remove(o);return o};
const slabMesh=k=>crustPart('m_r'+k%3,CRT_M||(CRT_M=crustMat()));
// the target cast in: one piece over the robot, another over the car. It arrives as a liquid (runs out over him, sags) and sets within half a second
function makeCrust(){const g=new THREE.Group(),m=crustMat();g.add(crustPart('m_xr',m),crustPart('m_xc',m));g.userData={m,t:9};return g}
function crustPose(F,dt){const P=F.P,g=F.crust,U=g.userData;if(!(P.conc>0)){g.visible=false;U.t=0;return}
  if(!g.visible)U.t=0;g.visible=true;const t=U.t=(U.t||0)+dt,c=P.K<.5,o=ss(0,.16,t),s=1-ss(.1,.5,t),w=1+.07*Math.sin(Math.min(t,.5)*PI*4)*s;g.children[0].visible=!c;g.children[1].visible=c;
  if(F.H.MIX)c?g.scale.set(1.15,1.35,1.2):g.scale.set(1.17,1.18,1.12);else g.scale.set(1,1,1);const q=.72+.28*o;g.scale.x*=q*(2-w);g.scale.z*=q*(2-w);g.scale.y*=(.86+.14*o)*w;U.m.userData.wet.value=1-ss(.12,.75,t)}
function roundMesh(){const M=rndInit(),g=new THREE.Group(),r=new THREE.Group();g.add(r);mechMesh('m_rb',false,M.m,r);g.userData.r=r;
  if(!glowTex)return g;if(!RND_S){// hot light: white in the middle, pink, nothing at the rim
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);for(const [a,s] of[[0,'255,255,255,.96'],[.26,'255,236,242,.9'],[.44,'255,120,165,.72'],[.62,'255,50,110,.42'],[.8,'255,40,100,.14'],[1,'255,40,100,0']])q.addColorStop(a,'rgba('+s+')');
    x.fillStyle=q;x.fillRect(0,0,128,128);const T=new THREE.CanvasTexture(c);T.encoding=THREE.sRGBEncoding;RND_S=[1,.75,.55,.38,.24,.12].map(o=>new THREE.SpriteMaterial({map:T,transparent:true,opacity:o,depthWrite:false,toneMapped:false}))}
  // one in front of the ball, the others behind it as its tail
  g.userData.glow=RND_S.map((m,k)=>{const s=new THREE.Sprite(m);s.scale.setScalar(k?1.9-k*.22:2.5);s.position.z=-k*.75;g.add(s);return s});return g}
const _rnZ=new V3(0,0,1),_rnD=new V3(),_rnQ=new Q4();
function roundPose(b,dt){const o=ss(RND.open[0],RND.open[1],b.age),U=b.m.userData;b.m.quaternion.setFromUnitVectors(_rnZ,_rnD.copy(b.v).normalize());b.m.scale.setScalar(b.sc*(.28+.72*o));
  if(U.glow){const k=Math.min(1,b.age*9);U.glow.forEach((s,i)=>{if(i)s.position.z=-i*.75*k});U.glow[0].position.copy(camera.position).sub(b.m.position).normalize().applyQuaternion(_rnQ.copy(b.m.quaternion).invert()).multiplyScalar(.75)}U.r.rotation.x+=dt*9;U.r.rotation.y+=dt*4}
function roundTrail(b){const q=b.m.position;if(Math.random()<.7)exSprite(q.x-_rnD.x,q.y-_rnD.y,q.z-_rnD.z,(Math.random()-.5),.4,(Math.random()-.5),.9,.45,true)}
// the hit: a dense blue-white cloud that covers the body (r: its radius), a white flash in the middle, dark smoke rising out of it, slabs flying
const iceSet=(f,k)=>{if(f){f.ice=k;f.s.material.map=EXT.ice[Math.random()*3|0]}};
function concBlast(x,y,z,r){const N=22;for(let k=0;k<N;k++){const a=k*2.4,h=1-2*(k+.5)/N,c=Math.sqrt(1-h*h),d=r*(.3+.45*Math.random()),X=Math.cos(a)*c,Z=Math.sin(a)*c,f=exSprite(x+X*d,y+h*d,z+Z*d,X*r*2.2,h*r*2,Z*r*2.2,r*(.85+Math.random()*.45),.55+Math.random()*.4,true);iceSet(f,1)}
  for(let k=0;k<3;k++){const f=exSprite(x,y,z,0,0,0,r*(1.5+k*.3),.22+k*.05,true);iceSet(f,2)}
  for(let k=0;k<9;k++){const a=k*.7;exSprite(x+Math.cos(a)*r*.7,y+r*(.3+.6*Math.random()),z+Math.sin(a)*r*.7,Math.cos(a)*2.5,3+Math.random()*3,Math.sin(a)*2.5,r*(.7+Math.random()*.5),1.1+Math.random()*.6,true)}
  sparks2(x,y,z,0,1,0,16,16,1);for(let k=0;k<9;k++){const a=k*.7+Math.random()*.5,q=5+Math.random()*7;throwSlab(x+Math.cos(a)*r*.5,y+(Math.random()-.4)*r,z+Math.sin(a)*r*.5,.5+Math.random()*.6,new V3(Math.cos(a)*q,3+Math.random()*7,Math.sin(a)*q),.9+Math.random()*.5)}}
// the shot: flame out of the muzzle and to both sides of its brake, smoke, sparks along the bore
function roundMuzzle(F,m,v){const d=_rnD.copy(v).normalize(),s=F.H.HSC;for(let k=0;k<4;k++)fireFx(m.x+d.x*k*.55,m.y+d.y*k*.55,m.z+d.z*k*.55,3.4-k*.5,0);
  for(const q of[1,-1]){fireFx(m.x+d.z*q*.7*s,m.y,m.z-d.x*q*.7*s,1.9,0);for(let k=0;k<2;k++)exSprite(m.x+d.z*q*.5,m.y,m.z-d.x*q*.5,d.z*q*(5+3*k)+d.x*2,.6,-d.x*q*(5+3*k)+d.z*2,1.5,.8+.2*k,true)}
  exSprite(m.x,m.y,m.z,d.x*6,1,d.z*6,1.9,.9,true);sparks2(m.x,m.y,m.z,d.x,d.y,d.z,22,20,.3)}
function throwSlab(x,y,z,sc,v,t){const c=slabMesh(Math.random()*3|0);c.scale.setScalar(sc);c.position.set(x,y,z);c.rotation.set(Math.random()*6,Math.random()*6,0);scene.add(c);shards.push({m:c,v,w:new V3(Math.random()*10,Math.random()*10,0),t})}
// the cannon runs forward on its bed into the hand, back with every shot and returns: all three pieces of the barrel by the same amount
// and it tilts on its bed (pivot pv, chest space) so that the barrel stands level or a little up however far his chest leans forward
const CNR={run:.31,back:.05,out:.05,hold:.1,home:.55,pv:[1.6,-.6],up:.05,max:.3},_cnX1=new V3(1,0,0),_cnP=new Q4();
function canRecoil(F){const C=F.H.CHUTE,P=F.P,t=P.state==='ult'&&P.shots?P.st-.7:-1,d=t<0?0:ss(0,CNR.out,t)*(1-ss(CNR.hold,CNR.home,t))*CNR.back;w=F.cgw||0,m=F.H.bn.chest.matrixWorld.elements,a=clamp(CNR.up-Math.asin(clamp(m[9]/Math.hypot(m[8],m[9],m[10]),-1,1)),0,CNR.max)*w*w*w;
  F.cga=(F.cga||0)+(a-(F.cga||0))*(w>0?.35:1);_cnP.setFromAxisAngle(_cnX1,-F.cga);const c=Math.cos(F.cga),s=Math.sin(F.cga);
  for(const p of[C.p,...(C.x||[])]){if(!p.c0)p.c0={y:p.pR.y,z:p.pR.z,q:p.qR.clone()};const y=p.c0.y-CNR.pv[0],z=p.c0.z+CNR.run*w-d-CNR.pv[1];p.pR.y=CNR.pv[0]+y*c+z*s;p.pR.z=CNR.pv[1]+z*c-y*s;p.qR.copy(p.c0.q).premultiply(_cnP)}}
// his hand on the cannon: the arm on that side is solved so that the hand sits on the front barrel piece and stays there through recoil and return
const CGR={at:[.27,.285],up:.92,fo:1.1,on:[.3,.52],off:[1.74,1.88]},_cnm=new THREE.Matrix4(),_cnT=new V3(),_cnE=new V3(),_cnD=new V3(),_cnX=new V3(),_cnY=new V3(),_cnZ=new V3(),_cnQ=new Q4(),_cnQ2=new Q4(),_cnQh=new Q4(1,0,0,0);
function canGrip(F,dt){const H=F.H,P=F.P,B=(H.CHUTE.x||[])[1],hd=H.bn.hand[1],h=H.bn.hands[1];if(!B||!hd||!h)return;
  if(!h.G){h.G=new THREE.Group();hd.add(h.G);mechMesh('m_hg',false,h.Fi.children[0]?h.Fi.children[0].material:rndInit().m,h.G);h.G.visible=false}
  const t=P.st,on=P.state==='ult'&&P.K>.95&&!P.armLost,w1=on?ss(CGR.on[0],CGR.on[1],t)*(1-ss(CGR.off[0],CGR.off[1],t)):0;F.cgw=on?(P.shots&&t<1?1:w1):Math.max(0,(F.cgw||0)-dt/.12);const w=F.cgw;
  hd.quaternion.identity();h.G.visible=false;if(!(w>0))return;const sh=H.bn.sh[1],el=H.bn.el[1],S=sh.position,U=CGR.up,L=CGR.fo;
  /* open, the hand waits beside the barrel; it closes in one snap */_cnT.set(CGR.at[0]+(w>.999?0:.09),-CGR.at[1],0).applyQuaternion(_cnP).add(B.pR).sub(S);const D=Math.min(_cnT.length(),(U+L)*.995);_cnD.copy(_cnT).normalize();
  // elbow: in the plane that hangs down and a little outwards from the line shoulder - hand
  _cnE.set(.28,-1,.1);_cnE.addScaledVector(_cnD,-_cnE.dot(_cnD)).normalize();const a=(U*U+D*D-L*L)/(2*D),q=Math.sqrt(Math.max(0,U*U-a*a));_cnE.multiplyScalar(q).addScaledVector(_cnD,a);
  _cnY.copy(_cnE).multiplyScalar(-1/U);_cnZ.copy(_cnT).sub(_cnE).normalize();const be=Math.acos(clamp(-_cnY.dot(_cnZ),-1,1));_cnZ.addScaledVector(_cnY,-_cnZ.dot(_cnY)).normalize();_cnX.crossVectors(_cnY,_cnZ);
  _cnQ.setFromRotationMatrix(_cnm.makeBasis(_cnX,_cnY,_cnZ));_cnQ2.setFromAxisAngle(_cnX.set(1,0,0),-be);sh.quaternion.slerp(_cnQ,w);el.quaternion.slerp(_cnQ2,w);
  // hand: fingers up, palm to the barrel (half a turn about x in chest space)
  _cnQ.copy(sh.quaternion).multiply(el.quaternion).invert().multiply(_cnP).multiply(_cnQh);hd.quaternion.slerp(_cnQ,w);if(w>.999){h.G.visible=true;h.O.visible=h.Fi.visible=false}}
