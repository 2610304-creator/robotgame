// ---------- PC-quality post: neon bloom + night reflection environment for the showroom ----------
// Bloom: the scene is drawn once more at half size with every object black (so walls still hide neon behind them),
// then only the glow parts (layer 1) are drawn on top; that image is blurred at three sizes and added over the frame.
const BLOOM={on:false,rt:null,lv:[],w:0,h:0,blk:new THREE.MeshBasicMaterial({color:0,fog:false}),quad:null,cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),scn:new THREE.Scene(),strength:1.9};
{const vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  BLOOM.blur=new THREE.ShaderMaterial({uniforms:{tD:{value:null},dir:{value:new THREE.Vector2()}},vertexShader:vs,depthTest:false,depthWrite:false,
    fragmentShader:'uniform sampler2D tD;uniform vec2 dir;varying vec2 vUv;void main(){vec3 c=texture2D(tD,vUv).rgb*.227;'+
      'c+=(texture2D(tD,vUv+dir*1.385).rgb+texture2D(tD,vUv-dir*1.385).rgb)*.316;c+=(texture2D(tD,vUv+dir*3.231).rgb+texture2D(tD,vUv-dir*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}'});
  BLOOM.comp=new THREE.ShaderMaterial({uniforms:{t0:{value:null},t1:{value:null},t2:{value:null},k:{value:1}},vertexShader:vs,depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    fragmentShader:'uniform sampler2D t0,t1,t2;uniform float k;varying vec2 vUv;void main(){vec3 c=texture2D(t0,vUv).rgb*.55+texture2D(t1,vUv).rgb*.75+texture2D(t2,vUv).rgb*1.;c*=k;c=c/(1.+c*.35);gl_FragColor=vec4(c,1.);}'});
  BLOOM.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),BLOOM.blur);BLOOM.quad.frustumCulled=false;BLOOM.scn.add(BLOOM.quad)}
// stencilBuffer: gives the target a 24-bit depth buffer; without it three.js takes 16 bits and glow flickers against the wall behind it
function bloomSize(){const v=renderer.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(2,v.x>>1),h=Math.max(2,v.y>>1);if(w===BLOOM.w&&h===BLOOM.h&&BLOOM.rt)return;BLOOM.w=w;BLOOM.h=h;
  const mk=(a,b)=>new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  if(BLOOM.rt){BLOOM.rt.dispose();for(const L of BLOOM.lv){L[0].dispose();L[1].dispose()}}
  BLOOM.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,stencilBuffer:true});
  BLOOM.lv=[2,4,8].map(d=>{const a=Math.max(2,Math.round(w/d)),b=Math.max(2,Math.round(h/d));return[mk(a,b),mk(a,b),a,b]})}
function bloomPass(m,src,dst,dx,dy){BLOOM.quad.material=m;if(m===BLOOM.blur){m.uniforms.tD.value=src;m.uniforms.dir.value.set(dx,dy)}renderer.setRenderTarget(dst);renderer.render(BLOOM.scn,BLOOM.cam)}
function renderFrame(){occTick();if(RZ.on)RZ.fit();rbStep();frameDraw();RZ.show()}
function frameDraw(){fxDraw();robEnvTick();reflRender();
  if(!BLOOM.on||!GOV.bloom()){renderer.render(scene,camera);return}
  renderer.render(scene,camera);scene.autoUpdate=false;MECH_LO.v=true;
  bloomSize();const bg=scene.background,fog=scene.fog,ov=scene.overrideMaterial,au=renderer.shadowMap.autoUpdate,ac=renderer.autoClear,lm=camera.layers.mask,cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();
  renderer.shadowMap.autoUpdate=false;scene.background=null;scene.fog=null;renderer.setClearColor(0,1);
  renderer.setRenderTarget(BLOOM.rt);renderer.clear();scene.overrideMaterial=BLOOM.blk;RB.G.visible=false;const fa=FX.m&&FX.m.visible,fb=FX.m&&FX.sp.visible;if(FX.m)FX.m.visible=FX.sp.visible=false;renderer.render(scene,camera);RB.G.visible=true;if(FX.m){FX.m.visible=fa;FX.sp.visible=fb}rbBlack();
  scene.overrideMaterial=ov;renderer.autoClear=false;camera.layers.set(1);renderer.render(scene,camera);camera.layers.mask=lm;renderer.autoClear=ac;
  scene.background=bg;scene.fog=fog;scene.autoUpdate=true;MECH_LO.v=false;
  // blur chain: each level downsamples the previous one and blurs it horizontally then vertically
  let src=BLOOM.rt.texture;for(const [a,b,w,h] of BLOOM.lv){bloomPass(BLOOM.blur,src,a,1/w,0);bloomPass(BLOOM.blur,a.texture,b,0,1/h);bloomPass(BLOOM.blur,b.texture,a,2/w,0);bloomPass(BLOOM.blur,a.texture,b,0,2/h);src=b.texture}
  renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);const C=BLOOM.comp.uniforms;C.t0.value=BLOOM.lv[0][1].texture;C.t1.value=BLOOM.lv[1][1].texture;C.t2.value=BLOOM.lv[2][1].texture;C.k.value=BLOOM.strength;
  renderer.autoClear=false;BLOOM.quad.material=BLOOM.comp;renderer.render(BLOOM.scn,BLOOM.cam);renderer.autoClear=ac;renderer.shadowMap.autoUpdate=au}
// every unlit neon part of a group joins the glow layer
function bloomTag(root){root.traverse(o=>{if((o.isMesh||o.isLine)&&o.material&&o.material.type==='MeshBasicMaterial'&&o.material.toneMapped===false)o.layers.enable(1)})}
// night-city reflection environment: dark sky, neon strips and lit towers all round, so metal reflects the city at night
let SH_ENV=null;
function shEnv(){if(SH_ENV)return SH_ENV;const es=new THREE.Scene();
  const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#03060c');g.addColorStop(.45,'#1a2a40');g.addColorStop(.52,'#3b4c63');g.addColorStop(.6,'#151c26');g.addColorStop(1,'#0a0e14');x.fillStyle=g;x.fillRect(0,0,4,256);
  const st=new THREE.CanvasTexture(c);es.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,12),new THREE.MeshBasicMaterial({map:st,side:THREE.BackSide})));
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshBasicMaterial({color:0x0b1622}));gr.rotation.x=-PI/2;gr.position.y=-3;es.add(gr);
  let sd=3;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(let i=0;i<34;i++){const a=i/34*PI*2+r()*.1,h=6+r()*20,w=3+r()*6,d=36+r()*8,b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(.6,.25,.07+r()*.08)}));b.position.set(Math.cos(a)*d,-3+h/2,Math.sin(a)*d);b.lookAt(0,b.position.y,0);es.add(b);
    const nc=r()<.6?new THREE.Color(.35,2.2,2.6):new THREE.Color(2.6,1.3,.35),s=new THREE.Mesh(new THREE.BoxGeometry(w*1.02,.35,w*1.02),new THREE.MeshBasicMaterial({color:nc}));s.position.copy(b.position);s.position.y=-3+h*(.3+r()*.65);s.rotation.copy(b.rotation);es.add(s)}
  for(const [px,py,pz,cl] of[[0,40,0,new THREE.Color(1.6,1.7,2)],[-22,18,14,new THREE.Color(3,2.4,1.6)],[20,14,-18,new THREE.Color(.6,2.4,3)]]){const l=new THREE.Mesh(new THREE.BoxGeometry(14,1,4),new THREE.MeshBasicMaterial({color:cl}));l.position.set(px,py,pz);l.lookAt(0,0,0);es.add(l)}
  const pm=new THREE.PMREMGenerator(renderer);SH_ENV=pm.fromScene(es,.015).texture;pm.dispose();return SH_ENV}
// glossy floor reflection: the scene is drawn from a camera mirrored under the floor into a half-size target,
// then laid over the floor (soft 9-tap blur, stronger at grazing angles) so neon and towers reflect in the glass
const REFL={on:false,rt:null,w:0,h:0,cam:new THREE.PerspectiveCamera(),mesh:null,tm:new THREE.Matrix4(),
  mat:new THREE.ShaderMaterial({uniforms:{tR:{value:null},tm:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2(1/512,1/512)},k:{value:.55}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform mat4 tm;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=tm*w;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nuniform sampler2D tR;uniform vec2 px;uniform float k;varying vec4 vR;varying vec3 vW;void main(){\n#include <logdepthbuf_fragment>\n'+'vec2 uv=vR.xy/vR.w;vec3 c=texture2D(tR,uv).rgb*.36;'+
      'c+=(texture2D(tR,uv+vec2(px.x*2.,0.)).rgb+texture2D(tR,uv-vec2(px.x*2.,0.)).rgb+texture2D(tR,uv+vec2(0.,px.y*3.)).rgb+texture2D(tR,uv-vec2(0.,px.y*3.)).rgb)*.11;'+
      'c+=(texture2D(tR,uv+px*3.).rgb+texture2D(tR,uv-px*3.).rgb+texture2D(tR,uv+vec2(px.x,-px.y)*3.).rgb+texture2D(tR,uv-vec2(px.x,-px.y)*3.).rgb)*.05;'+
      'vec3 V=normalize(cameraPosition-vW);float f=.35+.65*pow(1.-max(V.y,0.),3.);float d=length(cameraPosition.xz-vW.xz);f*=clamp(1.3-d/700.,0.,1.);'+
      'gl_FragColor=vec4(pow(max(c,0.),vec3(.4545))*k*f,1.);}'})};
function reflSize(){const v=renderer.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(2,v.x>>1),h=Math.max(2,v.y>>1);if(REFL.rt&&w===REFL.w&&h===REFL.h)return;REFL.w=w;REFL.h=h;if(REFL.rt)REFL.rt.dispose();
  // half floats: in 8 bits the dark tones of the night scene break into steps that show up as crawling dots on the floor
  REFL.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,stencilBuffer:true});REFL.mat.uniforms.tR.value=REFL.rt.texture;REFL.mat.uniforms.px.value.set(1/w,1/h)}
const _rd=new THREE.Vector3(),_ru=new THREE.Vector3();
function reflRender(){if(!REFL.on||!GOV.refl()||!REFL.mesh||!REFL.mesh.visible||camera.position.y<.2)return;reflSize();const c=camera,m=REFL.cam;
  m.projectionMatrix.copy(c.projectionMatrix);m.projectionMatrixInverse.copy(c.projectionMatrixInverse);
  c.getWorldDirection(_rd);_ru.set(0,1,0).applyQuaternion(c.quaternion);m.position.set(c.position.x,-c.position.y,c.position.z);m.up.set(_ru.x,-_ru.y,_ru.z);
  m.lookAt(m.position.x+_rd.x,m.position.y-_rd.y,m.position.z+_rd.z);m.updateMatrixWorld();
  REFL.tm.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);REFL.mat.uniforms.tm.value.copy(REFL.tm);
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;REFL.mesh.visible=false;const fl=SHOW.floor;if(fl)fl.visible=false;
  renderer.setRenderTarget(REFL.rt);renderer.clear();MECH_LO.v=true;renderer.render(scene,m);MECH_LO.v=false;renderer.setRenderTarget(null);
  REFL.mesh.visible=true;if(fl)fl.visible=true;renderer.shadowMap.autoUpdate=au}
