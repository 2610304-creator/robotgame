// ---------- film effects: smoke, dust, fire, blasts and sparks (V369) ----------
// Every cloud and flame is a card that plays a short film: a volume simulated in 3D and rendered with Blender Cycles (tools/fx-blender, FXB in 12a).
// A book holds for every pixel how the smoke is lit (R), how hot it burns (G) and how much it covers (B); the colour is made here, from the light of
// the place and a fire ramp. All cards are one draw call, sorted from far to near; all sparks and drops are a second one.
const FX={P:[],I:[],MAX:380,LN:900,tex:null,m:null,sp:null,pid:0,u:{tB:{value:null},uL:{value:new THREE.Vector3(.4,.4,.4)},uFg:{value:new THREE.Vector4()},uG:{value:0},uPx:{value:.001}}};
const _fxV=new V3();
const fxR=(a,b)=>a+Math.random()*(b-a);
// ---- the sheet -> one texture ----
function fxTex(){if(FX.tex||!HAS_DOM)return;const t=FX.tex=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);t.needsUpdate=true;FX.u.tB.value=t;
  const u=txU8(FXB_IMG);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
  FX.ready=new Promise(done=>{const im=new Image();im.onerror=done;im.onload=()=>{const W=2048,H=1304,d=new Uint8Array(W*H*4);
    for(const n in FXB)for(const [ch,x,y,w,h] of FXB[n].p){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,-x,-y);const q=g.getImageData(0,0,w,h).data,b=FXB[n];
      for(let j=0;j<h;j++)for(let i=0,a=j*w*4,o=((b.y+j)*W+b.x)*4+ch;i<w;i++,a+=4,o+=4)d[o]=q[a]}
    t.image={data:d,width:W,height:H};t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;done()};im.src='data:image/webp;base64,'+btoa(s)})}
// ---- the two meshes ----
const FX_FOG='uniform vec4 uFg;float fogK(float d){return exp(-uFg.w*uFg.w*d*d);}';
const FX_RAMP='vec3 ramp(float f){f*=smoothstep(-.02,.09,f);return vec3(f*6.2,pow(f,1.5)*3.1,pow(f,2.3)*1.5);}vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}';
function fxInit(){if(FX.m||!THREE.InstancedBufferGeometry)return;fxTex();
  const quad=(at,n)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);for(const k in at){const a=new THREE.InstancedBufferAttribute(new Float32Array(n*at[k]),at[k]);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;return g};
  const add=(g,m,ro)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=ro;o.layers.enable(1);o.visible=false;o.onBeforeRender=(r,s,c)=>{FX.u.uG.value=c.layers.mask===2?1:0;m.uniformsNeedUpdate=true};scene.add(o);return o};
  FX.m=add(quad({iA:4,iB:4,iC:4,iU:4,iV:4,iD:4},FX.MAX),new THREE.ShaderMaterial({uniforms:FX.u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,
    // iA place, turn; iB half width, half height, cover, fire; iC tint, height of the ground; iU corners of the two frames; iV cell w h (minus: mirrored), share of the second frame, kind; iD direction (a flame out of a barrel), lift of the card
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 iA,iB,iC,iU,iV,iD;varying vec2 vQ;varying vec4 vB,vC,vU,vV;varying vec3 vP;
void main(){vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
vec2 q=position.xy,p=q*iB.xy;float c=cos(iA.w),s=sin(iA.w);vec3 w;
if(dot(iD.xyz,iD.xyz)>.5){vec3 S=cross(iD.xyz,cameraPosition-iA.xyz);S*=inversesqrt(max(dot(S,S),1e-6));w=iA.xyz+iD.xyz*p.x+S*p.y;}
else w=iA.xyz+R*(p.x*c-p.y*s)+U*(p.x*s+p.y*c+iD.w);
vQ=q;vB=iB;vC=iC;vU=iU;vV=iV;vec4 v=viewMatrix*vec4(w,1.);vP=vec3(w.y,-v.z,0.);gl_Position=projectionMatrix*v;
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform sampler2D tB;uniform vec3 uL;uniform float uG;varying vec2 vQ;varying vec4 vB,vC,vU,vV;varying vec3 vP;
${FX_FOG}${FX_RAMP}
void main(){
#include <logdepthbuf_fragment>
float cov,sm=0.,f;
if(vV.w>.5){float r=length(vQ),k=max(0.,1.-r),st=exp(-abs(vQ.y)*46.)*max(0.,1.-abs(vQ.x));f=(k*k*k*.55+exp(-r*r*70.)*.9+st*st*.35)*vB.w;cov=0.;}
else{vec2 q=vQ*.5+.5;q.y=1.-q.y;if(vV.x<0.)q.x=1.-q.x;vec2 z=vec2(abs(vV.x),vV.y);q=clamp(q,vec2(.006),vec2(.994))*z;vec3 a=mix(texture2D(tB,vU.xy+q).rgb,texture2D(tB,vU.zw+q).rgb,vV.z);
f=a.g*a.g*vB.w;sm=a.r*a.r;cov=a.b;}
float k=vB.z*smoothstep(0.,1.,(vP.x-vC.w)/(.38*vB.y+.05));vec3 fi=ramp(f);float al=clamp(max(cov,min(1.,f*3.4)),0.,1.);
if(vV.w>.5){float g=min(1.,f);vec3 h=mix(vec3(1.,.40,.12),vec3(1.,.90,.74),g)*g*k*fogK(vP.y);if(g*k<.004)discard;gl_FragColor=uG>.5?vec4(h*.05,0.):vec4(h,0.);return;}
if(al*k<.004)discard;
if(uG>.5){vec3 g=fi*k*.075;gl_FragColor=vec4(g,al*k);return;}
vec3 c=aces((sm*uL*vC.rgb+fi)/max(al,.02));c=pow(c,vec3(.4545));float fg=fogK(vP.y);c=mix(uFg.rgb,c,mix(fg,1.,min(.8,f*2.)));
al*=k;gl_FragColor=vec4(c*al,al*(1.-.35*min(1.,f*1.5)));}`}),4);
  // iA head, half width; iB the way it has come (head to tail), heat; iC colour (drops of water: heat < 0)
  FX.sp=add(quad({iA:4,iB:4,iC:3},FX.LN),new THREE.ShaderMaterial({uniforms:FX.u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 iA,iB;attribute vec3 iC;uniform float uPx;varying vec2 vQ;varying float vH,vL,vD;varying vec3 vC;
void main(){vec4 h=viewMatrix*vec4(iA.xyz,1.),t=viewMatrix*vec4(iA.xyz+iB.xyz,1.);vec2 d=t.xy/min(-t.z,-.05)-h.xy/min(-h.z,-.05);float l=length(d);d=l>1e-5?-d/l:vec2(1.,0.);
float w=max(iA.w,-h.z*uPx),k=iA.w/w;vec4 v=position.x<0.?h:t;vec2 n=vec2(-d.y,d.x);v.xy+=(n*position.y+d*position.x)*w;
vQ=position.xy;vH=iB.w;vL=sqrt(k);vD=-h.z;vC=iC;gl_Position=projectionMatrix*v;
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform float uG;uniform vec3 uL;varying vec2 vQ;varying float vH,vL,vD;varying vec3 vC;
${FX_FOG}${FX_RAMP}
void main(){
#include <logdepthbuf_fragment>
float y=1.-vQ.y*vQ.y,x=.5-.5*vQ.x,k=y*y*(.12+.88*x*x)*vL*fogK(vD);vec3 c;if(vH<0.){if(uG>.5)discard;c=vC*(uL+.12)*k*.55;}else{c=ramp(vH*(.35+.65*x))*vC*k;if(uG>.5){gl_FragColor=vec4(c*.16,0.);return;}c=pow(aces(c),vec3(.4545))*min(1.,k*2.2);}
gl_FragColor=vec4(c,0.);}`}),5);
  for(let i=0;i<FX.LN;i++)FX.I.push({t:0,L:1,p:new V3(),v:new V3(),gy:0,w:.03,h:1,g:32,c:null,d:0})}
// ---- one card. b: book; s: half width of its last frame (a flash: of itself); o: {v:[x,y,z], a: cover, e: fire, c: tint, f:[first, last frame], wait, up, drag, dir, gy, r} ----
const FXK={boom:{drag:1.6,up:.5,a:1,e:1,c:[.34,.32,.30]},puff:{drag:1.1,up:.55,a:.8,e:0,c:[.62,.58,.53]},dust:{drag:3,up:0,a:.75,e:0,c:[.64,.58,.50]},lick:{drag:1.4,up:1.5,a:1,e:1,c:[1,1,1]},jet:{drag:4,up:0,a:1,e:1,c:[1,1,1]},glow:{drag:0,up:0,a:1,e:1,c:[1,1,1]}};
function fxAdd(b,x,y,z,s,L,o={}){if(!FX.m)return null;const K=FXK[b],v=o.v||[0,0,0];if(FX.P.length>=FX.MAX){let i=0,m=9;FX.P.forEach((p,k)=>{const q=p.t<0?1:1-p.t/p.L;if(q<m){m=q;i=k}});FX.P.splice(i,1)}
  const p={b,B:FXB[b],x,y,z,vx:v[0],vy:v[1],vz:v[2],s,L,t:-(o.wait||0),a:(o.a??1)*K.a,e:(o.e??1)*K.e,c:o.c||K.c,f0:o.f?o.f[0]:0,f1:o.f?o.f[1]:(b==='glow'?0:FXB[b].n-1),up:o.up??K.up,drag:o.drag??K.drag,dir:o.dir||null,
    gy:o.gy??-1e4,r:o.r??(b==='boom'?fxR(-.5,.5):b==='puff'?fxR(-.9,.9):b==='lick'?fxR(-.3,.3):0),m:Math.random()<.5?-1:1,w0:b==='lick'?fxR(.8,1.15):1};if(b==='dust'){p.r=0;p.gy=y-.02}if(b==='jet')p.m=1;FX.P.push(p);return p}
const fxQ=n=>{const k=GOV.lv>=4?.5:GOV.lv>=2?.75:1;return Math.max(1,Math.round(n*k))};
// ---- sparks: white hot to red, drawn as long as the way they fly while a film frame is exposed; they bounce and go on glowing ----
function fxSpark(x,y,z,vx,vy,vz,L,w,o){const I=FX.I[FX.pid];if(!I)return;FX.pid=(FX.pid+1)%FX.LN;I.t=I.L=L;I.p.set(x,y,z);I.v.set(vx,vy,vz);I.w=w;I.g=o&&o.g!==undefined?o.g:26;I.d=o&&o.d||.6;I.c=o&&o.c||null;I.gy=o&&o.gy!==undefined?o.gy:groundAt(x,z,y+1);I.wat=!!(o&&o.wat);I.st=!!(o&&o.st)}
function fxSparks(x,y,z,dx,dy,dz,n,sp,spread,w=.03){const gy=groundAt(x,z,y+1);n=fxQ(n);for(let k=0;k<n;k++){const s=sp*(.3+1.1*Math.random()*Math.random()+.25*Math.random()),a=fxR(0,6.283),h=fxR(-1,1),c=Math.sqrt(1-h*h)*spread*sp*Math.random();
    fxSpark(x,y,z,dx*s+Math.cos(a)*c,dy*s+h*spread*sp*.6+spread*sp*.12,dz*s+Math.sin(a)*c,fxR(.25,.55)+(Math.random()<.22?fxR(.4,1):0),w*fxR(.6,1.35),{gy})}}
// slow glowing flakes that hang in the air after a blast
function fxEmbers(x,y,z,r,n,up=2){n=fxQ(n);for(let k=0;k<n;k++){const a=fxR(0,6.283),q=r*Math.sqrt(Math.random());fxSpark(x+Math.cos(a)*q,y+fxR(-.4,.6)*r,z+Math.sin(a)*q,Math.cos(a)*fxR(.5,3),fxR(.4,1)*up,Math.sin(a)*fxR(.5,3),fxR(1,2.6),fxR(.018,.034),{g:.6,d:1.2})}}
// ---- light that a flash throws on the street, I / distance squared (the one point light there is; the strongest wins) ----
function fxLight(x,y,z,I,T=.25,R=60,col=0xff9238){if(!OW2.on&&!CB.on)I*=.22;/* map 1 has a pale floor */if(!exLight||exLight.intensity>I)return;exLight.position.set(x,y,z);exLight.color.setHex(col);exLight.distance=R;exLight.intensity=I;exLight.userData.k=I/T}
function fxFlash(x,y,z,s,e=1,L=.12){fxAdd('glow',x,y,z,s*2.6,L,{e,gy:groundAt(x,z,y+1)-.1})}
// ---- what happens in the game ----
// a small hot burst where metal meets metal
function fxHit(x,y,z,s){fxAdd('boom',x,y,z,s*.75,.30,{f:[1,17],e:1.1,a:.9});fxFlash(x,y,z,s*.9,.8,.09)}
// a round strikes a wall or the road: a spark burst, stone dust thrown back the way it came
function fxImpact(x,y,z,dx,dz,s){const c=fxTint();fxHit(x,y,z,s*.75);fxSparks(x,y,z,-dx*.6,.5,-dz*.6,14*s,9,.9);for(let k=0;k<fxQ(3*s);k++)fxAdd('puff',x-dx*.2,y,z-dz*.2,s*fxR(.5,.85),fxR(.7,1.3),{v:[-dx*fxR(1.5,5)+fxR(-1,1),fxR(.4,2.4),-dz*fxR(1.5,5)+fxR(-1,1)],drag:3,a:.6,c});if(s>1.2)fxStones(x-dx*.3,y,z-dz*.3,5,6,.11)}
const fxTint=()=>OW2.on?[.52,.50,.48]:[.66,.58,.48];
// dust thrown up from the ground: a ring that rolls outwards, and what hangs over it
function fxDust(x,y,z,w,a=1,L){fxAdd('dust',x,y,z,w,L||.75+.16*w,{a:.8*a,c:fxTint()});if(w>2.4){const n=fxQ(Math.min(5,1+w*.45|0));for(let k=0;k<n;k++){const q=fxR(0,6.283),d=w*fxR(.15,.55);fxAdd('puff',x+Math.cos(q)*d,y+w*.2,z+Math.sin(q)*d,w*fxR(.26,.42),fxR(1,1.7),{v:[Math.cos(q)*w*.5,fxR(.3,1),Math.sin(q)*w*.5],a:.42*a,c:fxTint(),gy:y})}}}
// a wave of dust that runs out over the street
function fxWave(x,y,z,r,a=1){const n=fxQ(Math.min(16,7+r));for(let k=0;k<n;k++){const q=(k+Math.random()*.6)/n*6.283,c=Math.cos(q),s=Math.sin(q);fxAdd('puff',x+c*r*.25,y+r*.06,z+s*r*.25,r*fxR(.2,.32),fxR(.8,1.3),{v:[c*r*3.6,fxR(.1,.7),s*r*3.6],drag:4.2,a:.5*a,c:fxTint(),gy:y})}}
function fxSmoke(x,y,z,s,L,o={}){return fxAdd('puff',x,y,z,s,L,{a:.62,c:[.16,.155,.15],up:1.6,...o})}
// a flame out of a barrel: d its direction, s its length
function fxMuzzle(x,y,z,d,s,sm=1){const D=[d.x,d.y,d.z];fxAdd('jet',x+d.x*s*.5,y+d.y*s*.5,z+d.z*s*.5,s*.5,.10+.03*s,{dir:D,e:1.25,a:1});fxAdd('boom',x+d.x*s*.1,y+d.y*s*.1,z+d.z*s*.1,s*.26,.16+.02*s,{f:[2,16],e:1.3});fxFlash(x+d.x*.2,y+d.y*.2,z+d.z*.2,s*.7,.4,.08);
  if(sm)for(let k=0;k<fxQ(sm);k++)fxAdd('puff',x+d.x*s*(.25+.3*k),y+d.y*s*(.25+.3*k),z+d.z*s*(.25+.3*k),s*fxR(.26,.4),fxR(.7,1.2),{v:[d.x*(5-1.5*k),d.y*(5-1.5*k)+.6,d.z*(5-1.5*k)],drag:3,a:.34,c:[.42,.41,.40],up:1.1});fxLight(x+d.x*1.5,y+d.y*1.5+.5,z+d.z*1.5,1.8+2.2*s,.12,20+6*s)}
// a real explosion, s: half width of the fireball. The first charge, further ones a blink later, flames with trails of smoke thrown out, sparks, embers, a wave of dust, black smoke that stays
function fxBlast(x,y,z,s,o={}){const gy=groundAt(x,z,y+1),near=y-gy<s*1.6;fxFlash(x,y,z,s*1.5,.7,.2);/* soft on the eyes */fxLight(x,y+2+s*.5,z,5+2*s,.6,Math.min(24+s*14,70));
  fxAdd('boom',x,y+s*.15,z,s*1.15,1.5+.14*s,{e:1.25,gy,v:[0,.6,0],f:[2,35]});
  for(let k=0;k<fxQ(4);k++){const a=k*1.6+fxR(0,1),d=s*fxR(.35,.8);fxAdd('boom',x+Math.cos(a)*d,y+fxR(-.2,.75)*s,z+Math.sin(a)*d,s*fxR(.5,.8),fxR(1.2,1.8),{e:1.2,wait:.03+.055*k,gy,f:[3,35],v:[Math.cos(a)*s*.9,fxR(.4,1.6),Math.sin(a)*s*.9]})}
  if(!o.small)for(let k=0;k<fxQ(6);k++){const a=k*1.05+fxR(0,.8),q=s*fxR(3.5,6),u=fxR(.35,1)*s*3.2;for(let j=0;j<3;j++)fxAdd('boom',x,y,z,s*(.2-.045*j),fxR(.6,.8),{e:1.1,wait:.02+.045*j,v:[Math.cos(a)*q,u,Math.sin(a)*q],drag:2.2,up:-9,gy,f:[3,30]})}
  for(let k=0;k<fxQ(o.small?3:9);k++){const a=fxR(0,6.283),d=s*fxR(0,.6);fxSmoke(x+Math.cos(a)*d,y+s*fxR(.1,.6),z+Math.sin(a)*d,s*fxR(.75,1.15),fxR(2.4,4),{wait:.3+.16*k,a:.95,c:[.12,.115,.11],v:[Math.cos(a)*.7,fxR(.8,1.8),Math.sin(a)*.7],up:1.2,gy})}
  fxSparks(x,y,z,0,.45,0,o.small?40:110,10+s*2.6,1.15,.034);fxEmbers(x,y,z,s*.9,o.small?12:34,3.2);if(near){fxStones(x,gy,z,o.small?6:16,9+s,.16);fxWave(x,gy+.05,z,s*2.1,.9);fxDust(x,gy+.05,z,s*1.7,.9)}}
// what a car throws up behind its wheels: soft trails that run into each other
function fxTrail(x,y,z,f,v,a=1){fxAdd('puff',x+fxR(-.6,.6),y,z+fxR(-.6,.6),fxR(1.5,2.4),fxR(.9,1.5),{f:[7,27],v:[f.x*v*.35+fxR(-.6,.6),fxR(.5,1.3),f.z*v*.35+fxR(-.6,.6)],drag:1.6,up:.4,a:.21*a,c:fxTint(),gy:y-.3})}
// a plume of water where something heavy drops into the sea
function fxSplash(x,y,z,s,v){const c=[1.15,1.28,1.34],h=Math.min(1.6,.7+v*.03);fxAdd('dust',x,y,z,s*4.6,1.5,{a:.8,c});for(let k=0,n=fxQ(30);k<n;k++){const a=k*2.4,m=k/n,q=s*(.25+1.2*(1-m))*Math.random();fxAdd('puff',x+Math.cos(a)*q,y+.2,z+Math.sin(a)*q,s*(2.1-1.1*m)*fxR(.85,1.15),.75+.75*m,{v:[Math.cos(a)*3.4*(1-m),(3.5+14*m)*h,Math.sin(a)*3.4*(1-m)],up:-17,drag:.5,a:.5,c,gy:y})}
  for(let k=0;k<fxQ(150);k++){const a=fxR(0,6.283),q=fxR(1,6)*Math.sqrt(s);fxSpark(x+Math.cos(a)*s*.6,y+.2,z+Math.sin(a)*s*.6,Math.cos(a)*q,fxR(6,21)*h,Math.sin(a)*q,fxR(.9,1.9),fxR(.03,.07)*s,{g:22,d:.15,c:[.7,.85,.95],gy:y-1,wat:1})}}
function fxClear(){for(const q of STN.L)q.t=0;FX.P.length=0;for(const I of FX.I)I.t=0}
// ---- moving them (once a frame) and writing the two lists; the camera is set afterwards, the order by last frame's is good enough ----
function fxTick(dt){if(!FX.m)return;const P=FX.P;let n=0;for(const p of P){p.t+=dt;if(p.t<0){P[n++]=p;continue}if(p.t>=p.L)continue;const k=Math.exp(-p.drag*dt);p.vx*=k;p.vz*=k;p.vy=p.vy*k+p.up*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;P[n++]=p}P.length=n;
  for(const I of FX.I){if(I.t<=0)continue;I.t-=dt;if(I.st)continue;/* a stroke of an arc stands still */I.v.y-=I.g*dt;I.v.multiplyScalar(Math.exp(-I.d*dt));if(I.g<2){I.v.x+=Math.sin(I.p.y*2.1+I.L*40+I.t*3)*4*dt;I.v.z+=Math.cos(I.p.x*1.7+I.L*31+I.t*2.6)*4*dt}I.p.addScaledVector(I.v,dt);if(I.p.y<I.gy+.03){if(I.wat){I.t=0;continue}I.p.y=I.gy+.03;I.v.y*=-.38;I.v.x*=.62;I.v.z*=.62}}
  if(exLight&&exLight.intensity>0)exLight.intensity=Math.max(0,exLight.intensity-dt*exLight.userData.k)}
function fxDraw(){if(!FX.m)return;const c=camera.position,A=FX.m.geometry.attributes,a=A.iA.array,b=A.iB.array,t=A.iC.array,u=A.iU.array,w=A.iV.array,d=A.iD.array,L=[],E=exLight&&exLight.intensity>.1?exLight:null,eb=OW2.on||CB.on?1:4.5;camera.getWorldDirection(_fxV);let n=0;
  for(const p of FX.P){if(p.t<0)continue;const dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z;p.dd=dx*_fxV.x+dy*_fxV.y+dz*_fxV.z;p.ds=Math.hypot(dx,dy,dz);if(p.dd<-p.s||p.ds>900)continue;L.push(p)}L.sort((p,q)=>q.dd-p.dd);
  for(const p of L){const g=p.b==='glow',B=p.B,x=p.t/p.L;let s=p.s,lift=0,hh,cov=p.a,o=n*4;
    if(!g){const f=p.f0+(p.f1-p.f0)*(p.b==='boom'||p.b==='puff'?x:Math.pow(x,.85)),i=Math.min(f|0,B.n-1),j=Math.min(i+1,B.n-1),q=f-i,cu=k=>(B.x+(k%B.r)*B.w)/2048,cv=k=>(B.y+(k/B.r|0)*B.h)/1304,sc=B.s[i]+(B.s[j]-B.s[i])*q;s*=sc;
      if(p.b!=='dust'&&p.b!=='jet')lift=(B.z[i]+(B.z[j]-B.z[i])*q)*p.s;u[o]=cu(i);u[o+1]=cv(i);u[o+2]=cu(j);u[o+3]=cv(j);w[o]=B.w/2048*p.m;w[o+1]=B.h/1304;w[o+2]=q;w[o+3]=0;hh=s*B.h/B.w;
      if(p.f1<B.n-1)cov*=1-ss(.6,1,x);if(p.b==='dust')lift=hh}
    else{hh=s;w[o+2]=0;w[o+3]=1;cov*=1-x*x}
    // a cloud the camera is in gets thin: it would hide the fight and cost the whole screen
    if(!g){const k=(p.ds-s*.55)/(s*.9+.6);if(k<1)cov*=Math.max(0,k)}if(cov<.01)continue;
    const kg=g?Math.min(.6,s*.8/(p.ds+.01)):0;if(kg){s*=1-kg;hh=s}/* a flash stands nearer to the eye (as large as before), or the road in front would cut it off */a[o]=p.x+(c.x-p.x)*kg;a[o+1]=p.y+(c.y-p.y)*kg;a[o+2]=p.z+(c.z-p.z)*kg;a[o+3]=p.r;b[o]=s*p.w0;b[o+1]=hh;b[o+2]=cov;b[o+3]=p.e;let l=0;if(E){const X=E.position,Y=X.x-p.x,Z=X.y-p.y,V=X.z-p.z;l=Math.min(5,E.intensity*1.6*eb/(Y*Y+Z*Z+V*V+p.s*p.s+3))}/* smoke near a flash is lit by it */t[o]=p.c[0]*(1+l);t[o+1]=p.c[1]*(1+l*.62);t[o+2]=p.c[2]*(1+l*.28);t[o+3]=p.gy;d[o]=d[o+1]=d[o+2]=0;d[o+3]=lift;if(p.dir){d[o]=p.dir[0];d[o+1]=p.dir[1];d[o+2]=p.dir[2]}n++}
  FX.m.geometry.instanceCount=n;FX.m.visible=n>0;if(n)for(const k in A)if(k!=='position'){A[k].updateRange.count=n*A[k].itemSize;A[k].needsUpdate=true}
  const S=FX.sp.geometry.attributes,e=S.iA.array,f=S.iB.array,g=S.iC.array;let m=0;
  for(const I of FX.I){if(I.t<=0)continue;const o=m*4,k=I.t/I.L,tl=I.st?-1:I.g<2?.012:.030;e[o]=I.p.x;e[o+1]=I.p.y;e[o+2]=I.p.z;e[o+3]=I.w*(I.wat?1:.5+.5*k);f[o]=-I.v.x*tl;f[o+1]=-I.v.y*tl;f[o+2]=-I.v.z*tl;f[o+3]=I.wat?-1:I.st?.8:I.g<2?.10+.5*k*(.6+.4*Math.sin(I.t*23+I.L*60)):.10+.95*Math.pow(k,1.3);
    const c=I.c||[1,1,1];g[m*3]=c[0];g[m*3+1]=c[1];g[m*3+2]=c[2];m++}
  FX.sp.geometry.instanceCount=m;FX.sp.visible=m>0;if(m)for(const k in S)if(k!=='position'){S[k].updateRange.count=m*S[k].itemSize;S[k].needsUpdate=true}
  if(!n&&!m)return;const U=FX.u,h=HEMI||null;let r=.25,q=.25,v=.25;if(h){r=h.intensity*(h.color.r*.62+h.groundColor.r*.38);q=h.intensity*(h.color.g*.62+h.groundColor.g*.38);v=h.intensity*(h.color.b*.62+h.groundColor.b*.38)}const s=sun.intensity*.52;
  U.uL.value.set(r+sun.color.r*s,q+sun.color.g*s,v+sun.color.b*s).multiplyScalar(renderer.toneMappingExposure*.95);
  if(scene.fog)U.uFg.value.set(scene.fog.color.r,scene.fog.color.g,scene.fog.color.b,scene.fog.density||0);else U.uFg.value.w=0;
  U.uPx.value=Math.tan(camera.fov*PI/360)/Math.max(300,innerHeight)*1.1}
