// ---------- renderer / scene ----------
// ---------- portrait fallback: when the phone can't be locked to landscape (rotation locked, iframe without fullscreen, iOS),
// the page is turned 90deg while playing; window size and pointer coordinates are remapped so the game sees a landscape screen ----------
const FROT={on:false};
(()=>{const rw=Object.getOwnPropertyDescriptor(window,'innerWidth'),rh=Object.getOwnPropertyDescriptor(window,'innerHeight');
  const gw=()=>rw&&rw.get?rw.get.call(window):window.innerWidth;const gh=()=>rh&&rh.get?rh.get.call(window):window.innerHeight;
  const W0=Object.getOwnPropertyDescriptor(window,'innerWidth'),H0=Object.getOwnPropertyDescriptor(window,'innerHeight');
  const vw=()=>document.documentElement.clientWidth||gw(),vh=()=>window.visualViewport?window.visualViewport.height:gh();
  FROT.rw=()=>W0&&W0.get?W0.get.call(window):0;
  try{Object.defineProperty(window,'innerWidth',{configurable:true,get:()=>FROT.on?(H0&&H0.get?H0.get.call(window):0):(W0&&W0.get?W0.get.call(window):0)});
    Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>FROT.on?(W0&&W0.get?W0.get.call(window):0):(H0&&H0.get?H0.get.call(window):0)})}catch(_){}
  const realW=()=>W0&&W0.get?W0.get.call(window):0;
  const remap=(P,kx,ky)=>{const dx=Object.getOwnPropertyDescriptor(P,kx),dy=Object.getOwnPropertyDescriptor(P,ky);if(!dx||!dy||!dx.get)return;
    Object.defineProperty(P,kx,{configurable:true,get(){return FROT.on?dy.get.call(this):dx.get.call(this)}});
    Object.defineProperty(P,ky,{configurable:true,get(){return FROT.on?realW()-dx.get.call(this):dy.get.call(this)}})};
  for(const [P,a,b] of[[MouseEvent.prototype,'clientX','clientY'],[MouseEvent.prototype,'pageX','pageY'],[MouseEvent.prototype,'screenX','screenY'],[typeof Touch!=='undefined'?Touch.prototype:null,'clientX','clientY'],[typeof Touch!=='undefined'?Touch.prototype:null,'pageX','pageY']])if(P)remap(P,a,b)})();
// the logarithmic depth buffer writes its own depth, so the GPU's polygonOffset does nothing: the same offset is added in the shader instead
// (zOff, in log2 of the distance: each step is a fixed share of the distance, so it holds at every range). Read from the material when it is used.
{const S=THREE.ShaderChunk,c='log2( vFragDepth ) * logDepthBufFC';if(S.logdepthbuf_fragment.includes(c)){S.logdepthbuf_fragment=S.logdepthbuf_fragment.replace(c,'( log2( vFragDepth ) + zOff ) * logDepthBufFC');
  S.logdepthbuf_pars_fragment=S.logdepthbuf_pars_fragment.replace('uniform float logDepthBufFC;','uniform float logDepthBufFC;\n\tuniform float zOff;');
  THREE.Material.prototype.onBuild=function(sh){const m=this;if(!m.isShaderMaterial&&sh.uniforms)sh.uniforms.zOff={get value(){return m.polygonOffset?m.polygonOffsetFactor*1e-5+m.polygonOffsetUnits*6e-6:0}}}}}
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,1,.1,1150);
const HORIZON=0xc8d5e1;
scene.fog=new THREE.FogExp2(HORIZON,.0019);
const skyTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#3d74c0');g.addColorStop(.4,'#8db7e2');g.addColorStop(.62,'#cbd9e6');g.addColorStop(1,'#c8d5e1');x.fillStyle=g;x.fillRect(0,0,4,256);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})();
scene.background=new THREE.Color(HORIZON);
{const es=new THREE.Scene();const sp=new THREE.Mesh(new THREE.SphereGeometry(50,24,12),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide}));es.add(sp);
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshBasicMaterial({color:0x6f6d66}));gr.rotation.x=-PI/2;gr.position.y=-3;es.add(gr);
 // city skyline and a bright sun patch in the reflection environment, so metal and paint reflect buildings instead of a plain gradient
 for(let i=0;i<26;i++){const a=i/26*PI*2+Math.random()*.1,h=6+Math.random()*16,w=4+Math.random()*7,d=38+Math.random()*6,c=new THREE.Color().setHSL(.6,.08,.42+Math.random()*.28);const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshBasicMaterial({color:c}));b.position.set(Math.cos(a)*d,-3+h/2,Math.sin(a)*d);b.lookAt(0,b.position.y,0);es.add(b)}
 {const sd=new THREE.Mesh(new THREE.SphereGeometry(3.5,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(6,5.4,4.6)}));sd.position.set(-25,32,18);es.add(sd)}
 const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.02).texture}
scene.add(new THREE.HemisphereLight(0xc9dcf2,0x6e6255,.62));
const sun=new THREE.DirectionalLight(0xffe9d2,2.25);sun.castShadow=true;
// adaptive quality: the frame rate is watched all the time and the cost is stepped down (reflection, resolution, shadow map, bloom)
// whenever frames run long; the resolution never drops below 75 %, where the picture would turn to mush
// whenever frames run long, and back up once it is smooth again, so the game stays fluid on any device
const GOV={lv:(()=>{try{const s=localStorage.getItem('ruinGov');if(s!==null&&+s>=0&&+s<=6)return +s|0;return matchMedia('(pointer:coarse)').matches?2:0}catch(e){return 0}})(),
  L:[[1,1,1,4096,1],[0,1,1,4096,1],[0,1,.9,2048,1],[0,0,.85,2048,1],[0,0,.8,1024,.8],[0,0,.75,1024,.7],[0,0,.75,1024,.6]],far(){return this.L[this.lv][4]},
  refl(){return!!this.L[this.lv][0]},bloom(){return!!this.L[this.lv][1]},prs(){return this.L[this.lv][2]},sm(){return this.L[this.lv][3]}};
const SM=(devicePixelRatio||1)>1.5&&innerWidth<1000?1024:2048;sun.shadow.mapSize.set(SM,SM);
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:240});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
// shadow lookup in the camera's space: the open worlds lie 30-100 km out, where world positions on the card are only good to 2-8 mm and
// shadow edges crawl; the matrix (light x camera) is multiplied out in 64 bit here instead
{const S=THREE.ShaderChunk,c='worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 )';if(S.shadowmap_vertex.includes(c)){
  S.shadowmap_vertex=S.shadowmap_vertex.replace(c,'vec4( mvPosition.xyz + normalize( transformedNormal ) * directionalLightShadows[ i ].shadowNormalBias, 1. )');
  const sh=sun.shadow,W=new THREE.Matrix4(),up=sh.updateMatrices;let cm=null;sh.updateMatrices=function(l){up.call(sh,l);W.copy(sh.matrix);if(cm)sh.matrix.multiply(cm.matrixWorld)};
  scene.onBeforeRender=(r,s,c)=>{cm=c;sh.matrix.multiplyMatrices(W,c.matrixWorld)}}}
scene.add(sun,sun.target);
// sky dome: gradient, soft clouds and hazy far mountains painted on a sphere that follows the camera
const skyDome=(()=>{const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2f66b8');g.addColorStop(.3,'#6fa0d8');g.addColorStop(.46,'#b9cfe4');g.addColorStop(.5,'#d3dde6');g.addColorStop(.53,'#c8d5e1');g.addColorStop(1,'#b7c2cb');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<90;k++){const cx=Math.random()*W,cy=90+Math.pow(Math.random(),.7)*360,s=30+Math.random()*90*(cy/450);
    for(let q=0;q<7;q++){const px=cx+(Math.random()-.5)*s*3,py=cy+(Math.random()-.5)*s*.5,r=s*(.5+Math.random()*.7);
      const rg=x.createRadialGradient(px,py,0,px,py,r);rg.addColorStop(0,'rgba(255,255,255,.55)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;for(const sh of[-W,0,W]){x.save();x.translate(sh,0);x.beginPath();x.ellipse(px,py,r,r*.45,0,0,7);x.fill();x.restore()}}}
  for(let L=0;L<3;L++){x.fillStyle=['rgba(160,180,198,.75)','rgba(140,160,180,.85)','rgba(120,140,160,.9)'][L];x.beginPath();x.moveTo(0,H/2+4);
    for(let px=0;px<=W;px+=8){const a=px/W*2*PI;const y=H/2-(10+L*6)-(Math.sin(a*3+L)*9+Math.sin(a*7+L*2.3)*6+Math.sin(a*17+L)*3+Math.sin(a*2+L*.7)*12)*(1.2-L*.25);x.lineTo(px,y)}
    x.lineTo(W,H/2+4);x.fill()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
  const m=new THREE.Mesh(new THREE.SphereGeometry(470,40,20),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false,depthTest:false}));
  m.renderOrder=-10;m.frustumCulled=false;scene.add(m);return m})();

// ---------- world: a 16 km x 16 km city, generated in 256 m chunks around the camera ----------
// everything is decided up front (street grid, districts, terrain, expressways, tunnels, garages) from cheap functions;
// the heavy part (buildings, props, roads, terrain meshes) is generated per chunk when the camera gets close and thrown
// away again when it moves on. every generator is seeded per block / chunk, so a chunk always comes back the same.
const HALF=8000,BS=64,PAD=.15,AX=7,AZ=7,CS=256,NCH=Math.ceil(2*HALF/CS),wSm=t=>t*t*(3-2*t);
const _q=new Q4(),_e=new THREE.Euler(),_m=new THREE.Matrix4(),_ps=new V3(),_sc=new V3();
const cells=new Map(),CKEY=(i,j)=>i*1024+j;
// generation sink: every triangle / instance / collider / parked car goes to the chunk that owns its position
let SINK=null,BUCKETS=null,PLAN=true,BRKG=null,CAPC=null;const BROKEN=new Set(),DEBRIS=[],MOVCARS=new Set();
