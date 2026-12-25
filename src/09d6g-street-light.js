// ---------- map 2: street light (V356) ----------
// Lamps (tools/showroom-blender/b240_lamp.py) stand along the streets, the ring roads and the avenues; every district burns its own colour,
// so a place is known by its light. No light source of three.js is used. Instead the light of all lamps, of the low signs and of the towers' gates
// is drawn from above into two pictures: ST.N, 1.5 m a texel, follows the camera (left half the ground, right half the ring expressways' decks), and
// ST.F holds the whole city once. Ground and walls read them (stL). What the signs throw on their own wall is worked out once into a
// small picture per tower side (stAtlas). The mirror images in the wet road are flat streaks that turn to the camera in their shader.
const ST={R:[],H:new Map(),Q:[],D:[],G:null,S:1536,W:12600,N:null,F:null,c:[1e9,0],last:[1e9,0,0,0],R1:900,R0:170,RS:640,
  u:{stN:{value:null},stF:{value:null},stC:{value:new THREE.Vector4(1e9,0,1/1536,1/12600)},stA:{value:null}}};
const ST_COL={core:[1,.64,.34],mid:[.60,.77,1],slab:[.36,1,.70],old:[1,.30,.15],ind:[1,.60,.11],hab:[.64,.44,1],park:[.52,1,.40],ring:[1,.72,.46],av:[.84,.90,1]};
// light at a place p of the map (e: 0 ground, 1 the expressway decks)
const ST_FN=`uniform sampler2D stN,stF;uniform vec4 stC;
vec3 stL(vec3 p,float e){vec2 q=(p.xz-stC.xy)*stC.z,a=abs(q);float k=smoothstep(.42,.49,max(a.x,a.y));vec2 w=p.xz*stC.w+.5;
  #if __VERSION__>=300
  vec2 dx=dFdx(w),dy=dFdy(w);vec3 f=vec3(0.);if(k>0.)f=textureGrad(stF,w,dx,dy).rgb*(1.-e);
  #else
  vec3 f=texture2D(stF,w).rgb*(1.-e);
  #endif
  if(k<1.)f=mix(texture2D(stN,vec2((q.x+.5+e)*.5,q.y+.5)).rgb,f,k);return f;}
// on a face: the ground takes it where it is, a wall from a few metres in front of it and only low down
vec3 stFace(vec3 p,vec3 n){if(p.y>62.||dot(p.xz,p.xz)<1.9e6)return vec3(0.);float up=smoothstep(.6,.9,n.y),e=step(16.,p.y)*step(.5,up);
  if(e<.5&&p.y>46.)return vec3(0.);return stL(p+vec3(n.x,0.,n.z)*5.*(1.-up),e)*mix(exp(-p.y*p.y/330.)*step(-.5,n.y),1.-(1.-e)*smoothstep(6.,14.,p.y),up);}
`;
function stUse(s){s.uniforms.stN=ST.u.stN;s.uniforms.stF=ST.u.stF;s.uniforms.stC=ST.u.stC}
// a material that takes street light. dark: pale colours are held below this (colours less than greys), top: tone of the faces that look up,
// sign: it also takes the light of the signs on its own tower (geometry attribute twi: number of the tower, 1 / half width, 1 / height)
function stMat(src,o){const m=src.clone(),f=src.onBeforeCompile,ck=src.customProgramCacheKey.call(src);m.defines=Object.assign({},src.defines||{});if(src.extensions)m.extensions=src.extensions;const n=v=>v.toFixed(3);
  m.onBeforeCompile=(s,r)=>{f&&f.call(m,s,r);const wet=s.fragmentShader.includes('vec3 stL(');if(!wet)stUse(s);if(o.sign)s.uniforms.stA=ST.u.stA;
    s.vertexShader=`varying vec3 vSG,vSN;${o.sign?'attribute vec3 twi;varying vec3 vSL,vSO,vSI;':''}\n`+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
    {vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
    #ifdef USE_INSTANCING
    wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
    #endif
    vSG=vec3(modelMatrix[3].x-${OW2X}.,modelMatrix[3].y,modelMatrix[3].z)+mat3(modelMatrix)*wq.xyz;vSN=wn;${o.sign?'vSL=position;vSO=normal;vSI=twi;':''}}`);
    s.fragmentShader=`varying vec3 vSG,vSN;${o.sign?`varying vec3 vSL,vSO,vSI;uniform sampler2D stA;
vec3 stSign(){if(vSI.y<=0.||abs(vSO.y)>.7)return vec3(0.);float i=floor(vSI.x+.5),k,u;if(abs(vSO.z)>=abs(vSO.x)){k=vSO.z<0.?0.:2.;u=vSO.z<0.?vSL.x:-vSL.x;}else{k=vSO.x<0.?1.:3.;u=vSO.x<0.?-vSL.z:vSL.z;}
  float r=floor(i/64.);vec2 c=vec2((i-r*64.)*32.+k*8.+clamp((u*vSI.y*.5+.5)*8.,.5,7.5),r*32.+clamp(vSL.y*vSI.z*32.,.5,31.5));vec3 t=texture2D(stA,c/vec2(2048.,1024.)).rgb;return t*t;}`:''}\n${wet?'':ST_FN}`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 sn=normalize(vSN);${o.dark?`float sl=dot(diffuseColor.rgb,vec3(.3,.55,.15)),sm=max(max(diffuseColor.r,diffuseColor.g),max(diffuseColor.b,1e-4)),sa=1.-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b)/sm,li=${n(o.dark)}*(1.+3.5*sa);if(sl>li)diffuseColor.rgb*=(li+(sl-li)*.12)/sl;`:''}
    ${o.top?`diffuseColor.rgb*=mix(1.,${n(o.top)},smoothstep(.6,.9,sn.y));`:''}
    ${wet?'':'totalEmissiveRadiance+=stFace(vSG,sn)*(min(diffuseColor.rgb,vec3(.12))*3.+.035)*'+n(o.g||1)+';'}${o.sign?'totalEmissiveRadiance+=stSign()*(min(diffuseColor.rgb,vec3(.2))*2.2+.016);':''}}`)};
  m.customProgramCacheKey=()=>ck+'|st'+(o.dark||'')+'t'+(o.top||'')+(o.sign?'s':'')+(o.g||'');return m}
// ---- where the lamps stand ----
function*stPlan(q){let sd=60607;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},R=ST.R,HS=300,
  segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(ax+dx*t-px,az+dz*t-pz)},
  inB=(x,z,cx,cz,c,s,hw,hd)=>{const dx=x-cx,dz=z-cz;return Math.abs(dx*c-dz*s)<hw&&Math.abs(dx*s+dz*c)<hd},
  // never on a road, under a low deck, in a building, a tower, a shaft or a canal
  free=(x,z)=>{const o=q.octR(x,z),gx=x-OW2X,gz=z-OW2Z;if(gx>0&&gz>0&&Math.abs(gx-gz)<20&&gx+gz<4760)return false;/* the grand avenue's piers */if(o<OW2.stair[2]+4||o>8700||q.inShaft(x,z,4)||q.nearEX(x,z,3))return false;
    for(const n of OW2.rh.get(Math.floor(x/HS)*100000+Math.floor(z/HS))||[]){const r=OW2.rd[n];if(r[5]<18&&segD(x,z,r[0],r[1],r[2],r[3])<(r[7]||r[4])/2+1.4)return false}
    for(const r of OW2.ob)if(r[5]<17&&segD(x,z,r[0],r[1],r[2],r[3])<r[4]/2+1.4)return false;
    for(const [ax,az,ya,bx,bz,yb,hw] of OW2.sl){const dx=bx-ax,dz=bz-az,t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),l=Math.hypot(ax+dx*t-x,az+dz*t-z);if(t<-.02||t>1.02||l>hw+6)continue;/* nor beneath a bridge or a ramp, where the piers are */if(l<hw+1||lerp(ya,yb,clamp(t,0,1))<24)return false}
    for(let i=Math.floor((x-120)/400);i<=Math.floor((x+120)/400);i++)for(let j=Math.floor((z-120)/400);j<=Math.floor((z+120)/400);j++)for(const n of OW2BL.H.get(i*100000+j)||[]){const p=OW2BL.P[n],t=OW2BL.T[p[0]];if(p[2]<18&&inB(x,z,p[5],p[6],Math.cos(p[4]),Math.sin(p[4]),t.w/2+1.4,t.d/2+1.4))return false}
    for(let i=Math.floor((x-70)/500);i<=Math.floor((x+70)/500);i++)for(let j=Math.floor((z-70)/500);j<=Math.floor((z+70)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k];if(inB(x,z,p.x,p.z,p.c,p.s,t.w*p.sx/2+1.4,t.d*p.sx/2+1.4))return false}
    return true};
  let n=0;const row=(ax,az,bx,bz,half,gap,col,both,r0=0)=>{const L=Math.hypot(bx-ax,bz-az),k=Math.max(1,Math.round(L/gap)),ux=(bx-ax)/L,uz=(bz-az)/L,s0=rnd()<.5?1:-1;
    for(let i=0;i<k;i++)for(const e of both?[1,-1]:[i%2?s0:-s0]){const t=(i+(both&&e<0?.75:both?.25:.5))/k*L,x=ax+ux*t+uz*e*half,z=az+uz*t-ux*e*half;if(free(x,z))R.push({x,z,dx:-uz*e,dz:ux*e,h:15.6,fl:0,c:col,w:.75,hh:.4,m:true})}};
  for(const r of OW2.rd){if(++n%400===0)yield;const y=r[5],w=r[4];if(y>1)continue;const o=q.octR((r[0]+r[2])/2,(r[1]+r[3])/2),nw=OW2.shC.some(([x,z])=>Math.min(r[0],r[2])<x+250&&Math.max(r[0],r[2])>x-250&&Math.min(r[1],r[3])<z+250&&Math.max(r[1],r[3])>z-250&&w<100),sk=sd;/* streets where a shaft was closed (09d) draw for themselves: no other lamp moves */
    if(w===110){if(o<8700)for(let k=0;k<20;k++){if(k%5===4)yield;row(lerp(r[0],r[2],k/20),lerp(r[1],r[3],k/20),lerp(r[0],r[2],(k+1)/20),lerp(r[1],r[3],(k+1)/20),38.4,84,ST_COL.ring,true)}}
    else if(w===140){const L=Math.hypot(r[2]-r[0],r[3]-r[1]),m=Math.ceil(L/500);for(let k=0;k<m;k++){yield;row(lerp(r[0],r[2],k/m),lerp(r[1],r[3],k/m),lerp(r[0],r[2],(k+1)/m),lerp(r[1],r[3],(k+1)/m),48.4,84,ST_COL.av,true)}}
    else if(r[8]&&o<8600)row(r[0],r[1],r[2],r[3],w/2+3,92,ST_COL[r[8]]||ST_COL.core,false);if(nw)sd=sk}
  // the lamps of the ring expressways were there already: their light only
  seaLamps(R);for(const [x,z,y,fl,dx,dz] of OW2.xl||[])R.push({x,z,dx,dz,h:y-fl,fl,c:ST_COL.av,w:.8,hh:.3,m:false})}
// ---- the light picture ----
// Q: x, z, reach, half (0 ground, 1 decks), colour, core
function stLights(){const Q=ST.Q,add=(x,z,r,e,c,k,s=.12)=>Q.push(x,z,r,e,(c[0]*(1-s)+s)*k,(c[1]*(1-s)+s)*k,(c[2]*(1-s)+s)*k,0);
  for(const l of ST.R)add(l.x+l.dx*(l.m?2.45:0)-OW2X,l.z+l.dz*(l.m?2.45:0)-OW2Z,l.fl?34:42,l.fl?1:0,l.c,1);
  for(const p of TW.P){const t=TW.T[p.k],a=Math.min(16,t.w*.3)/16;for(let k=0;k<4;k++){const f=k*PI/2,lx=-Math.sin(f)*(t.w/2+7),lz=-Math.cos(f)*(t.d/2+7);add(p.x-OW2X+(lx*p.c+lz*p.s)*p.sx,p.z-OW2Z+(-lx*p.s+lz*p.c)*p.sx,26,0,[1,.5,.18],.55*a)}}
  prLights(add);tnLights(add);
  // signs low enough to reach the street
  SGN.LI.forEach((L,kd)=>{for(const [e,c] of L){const y=e[13],w=Math.hypot(e[0],e[2]),h=Math.abs(e[5]),d=Math.hypot(e[8],e[10]),nx=e[8]/d,nz=e[10]/d;if(y>95)continue;const A=Math.min(1.3,(kd?d*.62:w)*h/70),o=6+y*.3;
    add(e[12]+nx*o,e[14]+nz*o,18+y*.6,0,c,.8*A*Math.exp(-Math.max(0,y-20)/38),.05);ST.R.push({x:e[12]+nx*d*.6+OW2X,z:e[14]+nz*d*.6+OW2Z,dx:nx,dz:nz,h:y,fl:0,c,w:Math.max(.9,(kd?d*.4:w*.42)),hh:h/2,m:false,s:true})}})}
function stMap(){const n=ST.Q.length/8,g=new THREE.InstancedBufferGeometry(),B=new THREE.InstancedInterleavedBuffer(new Float32Array(ST.Q),8);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('la',new THREE.InterleavedBufferAttribute(B,4,0));g.setAttribute('lc',new THREE.InterleavedBufferAttribute(B,4,4));g.instanceCount=n;
  const m=ST.mm=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,premultipliedAlpha:true,uniforms:{v:{value:new THREE.Vector4()},hf:{value:1}},
    vertexShader:'attribute vec4 la,lc;uniform vec4 v;uniform float hf;varying vec2 vP;varying vec3 vC;varying float vU;void main(){vP=position.xy;vC=lc.rgb;vec2 q=(la.xy+position.xy*la.z-v.xy)*v.z+.5;vU=q.x;float e=la.w;if(hf>.5)q.x=(q.x+e)*.5;else if(e>.5)q=vec2(-9.);gl_Position=vec4(q*2.-1.,0.,1.);}',
    fragmentShader:'varying vec2 vP;varying vec3 vC;varying float vU;void main(){if(vU<0.||vU>1.)discard;float d=dot(vP,vP);if(d>=1.)discard;float f=(1.-d)*(1.-d)/pow(1.+d*7.,1.5);gl_FragColor=vec4(vC*f,0.);}'});
  const M=new THREE.Mesh(g,m);M.frustumCulled=false;ST.sc=new THREE.Scene();ST.sc.add(M);
  // alpha of the near picture, left half: the buildings' ground plans with a soft edge, so a streak fades before it meets a wall; right half: a
  // quarter for every road that covers the place, so the floor (09d6h) knows where roads run into each other
  const V=[];for(const p of TW.P){const t=TW.T[p.k];V.push(p.x-OW2X,p.z-OW2Z,p.c,p.s,t.w*p.sx/2,t.d*p.sx/2,0)}for(const p of OW2BL.P)if(p[2]<18){const t=OW2BL.T[p[0]];V.push(p[5]-OW2X,p[6]-OW2Z,Math.cos(p[4]),Math.sin(p[4]),t.w/2,t.d/2,0)}
  for(const r of OW2.rd)if(r[5]<1){const dx=r[2]-r[0],dz=r[3]-r[1],L=Math.hypot(dx,dz);V.push((r[0]+r[2])/2-OW2X,(r[1]+r[3])/2-OW2Z,dz/L,dx/L,(r[7]||r[4])/2,L/2,1)}
  const f=new THREE.InstancedBufferGeometry(),b=new THREE.InstancedInterleavedBuffer(new Float32Array(V),7);f.setAttribute('position',g.attributes.position);f.setIndex([0,1,2,0,2,3]);f.setAttribute('ba',new THREE.InterleavedBufferAttribute(b,4,0));f.setAttribute('bb',new THREE.InterleavedBufferAttribute(b,3,4));f.instanceCount=ST.nb=V.length/7;
  const F=new THREE.Mesh(f,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,premultipliedAlpha:true,uniforms:m.uniforms,
    vertexShader:'attribute vec4 ba;attribute vec3 bb;uniform vec4 v;uniform float hf;varying vec2 vL;varying vec3 vB;varying float vU;void main(){vB=bb;vL=position.xy*(bb.xy+7.);vec2 q=(ba.xy+vec2(vL.x*ba.z+vL.y*ba.w,-vL.x*ba.w+vL.y*ba.z)-v.xy)*v.z+.5;vU=q.x;q.x=(q.x+bb.z)*.5;if(hf<.5)q=vec2(-9.);gl_Position=vec4(q*2.-1.,0.,1.);}',
    fragmentShader:'varying vec2 vL;varying vec3 vB;varying float vU;void main(){if(vU<0.||vU>1.)discard;vec2 q=abs(vL)-vB.xy;float d=length(max(q,0.));gl_FragColor=vec4(0.,0.,0.,vB.z>.5?.25*clamp(-max(q.x,q.y)/1.5,0.,1.):1.-smoothstep(1.8,6.5,d));}'}));F.frustumCulled=false;ST.sc.add(F);ST.cm=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const gl=renderer.capabilities.isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')),o={type:gl?THREE.HalfFloatType:THREE.UnsignedByteType,format:THREE.RGBAFormat,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false};
  ST.N=new THREE.WebGLRenderTarget(2048,1024,{...o,minFilter:THREE.LinearFilter});ST.F=new THREE.WebGLRenderTarget(1024,1024,{...o,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true});ST.u.stN.value=ST.N.texture;ST.u.stF.value=ST.F.texture}
const _stC=new THREE.Color();
function stDraw(rt,x,z,k,hf){const R=renderer,o=R.getRenderTarget(),a=R.autoClear,al=R.getClearAlpha(),su=R.shadowMap.needsUpdate,ir=R.info.autoReset;R.getClearColor(_stC);ST.mm.uniforms.v.value.set(x,z,k,0);ST.mm.uniforms.hf.value=hf;
  R.info.autoReset=false;R.autoClear=true;R.setClearColor(0,0);R.setRenderTarget(rt);R.render(ST.sc,ST.cm);R.setRenderTarget(o);R.setClearColor(_stC,al);R.autoClear=a;R.shadowMap.needsUpdate=su;R.info.autoReset=ir}
// ---- the signs' light on their own walls: 32 x 32 texels a tower, 8 across each side ----
function*stAtlas(){const N=Math.min(2048,TW.P.length),W=2048,A=new Uint8Array(W*1024*4),by=[],T=new Float32Array(32*32*3);SGN.LI.forEach((L,kd)=>{for(const o of L)(by[o[2]]=by[o[2]]||[]).push([o[0],o[1],kd])});
  for(let i=0;i<N;i++){if(i%60===59)yield;const S=by[i];if(!S)continue;const p=TW.P[i],t=TW.T[p.k],hm=Math.max(t.w,t.d)/2;T.fill(0);
    for(const [e,c,kd] of S){const dx=e[12]+OW2X-p.x,dz=e[14]+OW2Z-p.z,lx=(dx*p.c-dz*p.s)/p.sx,lz=(dx*p.s+dz*p.c)/p.sx,nx=e[8]*p.c-e[10]*p.s,nz=e[8]*p.s+e[10]*p.c,y=e[13]/p.sy,w=Math.hypot(e[0],e[2])/p.sx/2,h=e[5]/p.sy/2,
        k=Math.abs(nz)>=Math.abs(nx)?(nz<0?0:2):(nx<0?1:3),u=k===0?lx:k===2?-lx:k===1?-lz:lz,sg=6.5+Math.min(w,h)*.5,tu=2*hm/8,tv=t.h/32,cu=(u/hm*.5+.5)*8,cv=y/tv,ru=(w+sg*2.6)/tu,rv=(h+sg*2.6)/tv,b=kd?.8:1;
      for(let a=Math.max(0,Math.floor(cu-ru));a<=Math.min(7,cu+ru);a++)for(let q=Math.max(0,Math.floor(cv-rv));q<=Math.min(31,cv+rv);q++){const du=Math.max(0,Math.abs((a+.5-cu)*tu)-w),dv=Math.max(0,Math.abs((q+.5-cv)*tv)-h),f=b*Math.exp(-(du*du+dv*dv)/(2*sg*sg)),o=(q*32+k*8+a)*3;T[o]+=c[0]*f;T[o+1]+=c[1]*f;T[o+2]+=c[2]*f}}
    const X=i%64*32,Y=Math.floor(i/64)*32;for(let q=0;q<32;q++)for(let a=0;a<32;a++){const o=(q*32+a)*3,d=((Y+q)*W+X+a)*4;for(let j=0;j<3;j++)A[d+j]=Math.min(255,Math.sqrt(Math.min(1,T[o+j]))*255);A[d+3]=255}}
  const x=new THREE.DataTexture(A,W,1024,THREE.RGBAFormat);x.minFilter=x.magFilter=THREE.LinearFilter;x.generateMipmaps=false;x.needsUpdate=true;ST.u.stA.value=x}
// ---- lamps, points of light, streaks ----
function*stBuild(G,q){const t0=performance.now();yield*stPlan(q);yield;yield*tnPlan(q);tnBuild(G);/* aerial train (09d6k) */yield;yield*prPlan(q);seaLife();prBuild(G);/* the robots' structures (09d6j) */yield;stLights();yield;yield*stAtlas();yield;stMap();
  const D=bcData(),g=ST.G=new THREE.Group(),R=ST.R;G.add(g);
  R.forEach((l,i)=>{const k=Math.floor((l.x-OW2X)/200)*1000+Math.floor((l.z-OW2Z)/200);if(!ST.H.has(k))ST.H.set(k,[]);ST.H.get(k).push(i)});
  const pl=c=>stMat(new THREE.MeshStandardMaterial({color:c,vertexColors:true,metalness:.45,roughness:.5,envMapIntensity:.6}),{g:.22}),mt={gun:pl(0x161a1f),steel:pl(0x2c3238),dark:pl(0x0b0d10),glowA:new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})},at=(n,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);return a};
  ST.l=['b240','b240_l'].map((nm,j)=>{const cap=j?900:90,A=at(cap,16),C=at(cap,3),W=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
    return{cap,A,C,n:0,M:D[nm].parts[0].mats.map(m=>{const lit=m.m==='glowA',I=new THREE.InstancedMesh(shGeo(D[nm],m),mt[m.m]||mt.gun,cap);I.instanceMatrix=A;I.instanceColor=lit?C:W;I.count=0;I.visible=false;I.frustumCulled=false;I.position.set(OW2X,0,OW2Z);g.add(I);return I})}});
  // points: every lamp of the city, down to a pixel and a half far away, with a soft halo near by
  const L=R.filter(l=>!l.s&&!l.p),n=L.length,P=new Float32Array(n*3),C=new Float32Array(n*3);L.forEach((l,i)=>{const k=l.m?2.45:0;P[i*3]=l.x-OW2X+l.dx*k;P[i*3+1]=l.fl+l.h-.1;P[i*3+2]=l.z-OW2Z+l.dz*k;C.set(l.c,i*3)});ST.n=n;
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(P,3));ge.setAttribute('lc',new THREE.BufferAttribute(C,3));
  ST.pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uH:{value:900},uF:{value:3400}},
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 lc;uniform float uH,uF;varying vec3 vC;varying float vP,vK;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 e=cameraPosition-w.xyz;float d=length(e);w.xyz+=e/d*min(1.2,d*.2);vec4 q=viewMatrix*w;float px=uH*8.5/max(d,1.);vC=lc*exp(-d/uF)*smoothstep(7200.,5200.,d)*smoothstep(4.,16.,d)*(.45+.55*smoothstep(1.5,7.,px));vK=smoothstep(3.,12.,px);gl_PointSize=clamp(px,3.,110.);vP=min(1.,1.6*3./gl_PointSize);gl_Position=projectionMatrix*q;if(d>7200.)gl_Position=vec4(2.,2.,2.,1.);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying vec3 vC;varying float vP,vK;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=1.-r,h=a*a*(.10+.5*a*a*a);gl_FragColor=vec4(vC*mix(smoothstep(1.,.2,r)*1.3,h*1.5,vK),1.);}'});
  const o=ST.pts=new THREE.Points(ge,ST.pm);o.frustumCulled=false;o.renderOrder=3;o.position.set(OW2X,0,OW2Z);g.add(o);
  // streaks: s runs from the lamp's foot to the camera, a place on the floor shows the height the mirrored view ray has at the lamp
  const cp=ST.cs=1400,sg=new THREE.InstancedBufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,.25,0,-1,.25,0,1,.5,0,-1,.5,0,1,1,0,-1,1,0]),3));sg.setIndex([0,1,2,0,2,3,3,2,4,3,4,5,5,4,6,5,6,7]);
  ST.sa=at(cp,4);ST.sb=at(cp,4);ST.sd=at(cp,3);sg.setAttribute('la',ST.sa);sg.setAttribute('lb',ST.sb);sg.setAttribute('lc',ST.sd);sg.instanceCount=0;
  ST.sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{wetN:WET.u.wetN,stN:ST.u.stN,stC:ST.u.stC,uC:{value:new THREE.Vector3()},uR:{value:ST.RS}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 la,lb;attribute vec3 lc;uniform vec3 uC;uniform float uR;varying vec3 vC,vG;varying vec4 vT;varying vec2 vX;
void main(){float H=uC.y-la.w-.6,h=la.z,t=lb.y;vec2 e=uC.xz-la.xy;float d=length(e);vec4 q=vec4(2.,2.,2.,1.);vC=vec3(0.);vG=vec3(0.);vT=vec4(1.);vX=vec2(0.,step(1.,la.w));
  // only on the lamp's lit side, for a camera above that floor
  if(H>.6&&d>3.&&d<uR){e/=d;float h0=max(.4,(h-t)*.4),h1=(h+t)*2.3,s0=d*h0/(H+h0),s1=d*h1/(H+h1),s=mix(s0,s1,position.y),w=lb.x+.12+s*.035;vec2 p=la.xy+e*s+vec2(-e.y,e.x)*position.x*w*1.6;
    float si=H/sqrt((d-s)*(d-s)+H*H);vG=vec3(p.x,la.w+lb.w,p.y);vT=vec4(s,d,H,w);vX.x=position.x*1.6;vC=lc*(.45+3.2*pow(1.-si,4.))*(1.-smoothstep(uR*.6,uR,d))*lb.x/w*lb.z;
    q=projectionMatrix*viewMatrix*vec4(vG.x+${OW2X}.,vG.y,vG.z,1.);}
  vG.y=la.z;vC*=1.;gl_Position=q;
  #include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform sampler2D wetN,stN;uniform vec4 stC;varying vec3 vC,vG;varying vec4 vT;varying vec2 vX;
void main(){
  #if defined(USE_LOGDEPTHBUF)&&defined(USE_LOGDEPTHBUF_EXT)
  gl_FragDepthEXT=log2(1.+(vFragDepth-1.)*.9975)*logDepthBufFC*.5;
  #endif
  float h=vT.x*vT.z/max(vT.y-vT.x,.1),k=log(max(h,.05)/vG.y),f=exp(-k*k*(k<0.?7.:3.4))*exp(-vX.x*vX.x*2.6)*smoothstep(1.6,1.2,abs(vX.x));
  if(vX.y<.5)f*=1.-clamp(texture2D(stN,((vG.xz-stC.xy)*stC.z+.5)*vec2(.5,1.)).a,0.,1.);
  vec2 wa=texture2D(wetN,vG.xz/210.).rg,wb=texture2D(wetN,vG.zx/47.).rg;float wet=smoothstep(.34,.62,wa.x*.62+wb.y*.38);
  gl_FragColor=vec4(vC*f*(.35+.65*wet),1.);}`});
  const sM=ST.str=new THREE.Mesh(sg,ST.sm);sM.frustumCulled=false;sM.renderOrder=2;g.add(sM);ST.stat={lamps:R.filter(l=>l.m).length,old:(OW2.xl||[]).length,all:R.length,ms:Math.round(performance.now()-t0)}}
function stTick(){prTick();tnTick();if(!ST.G)return;const c=camera.position,x=c.x-OW2X,z=c.z-OW2Z,F=GOV.far();ST.pm.uniforms.uH.value=renderer.domElement.height;ST.sm.uniforms.uC.value.set(x,c.y,z);
  if(!ST.done){ST.done=true;stDraw(ST.F,0,0,1/ST.W,0)}
  if(Math.max(Math.abs(x-ST.c[0]),Math.abs(z-ST.c[1]))>90){const t=ST.S/1024;ST.c=[Math.round(x/t)*t,Math.round(z/t)*t];ST.u.stC.value.set(ST.c[0],ST.c[1],1/ST.S,1/ST.W);stDraw(ST.N,ST.c[0],ST.c[1],1/ST.S,1)}
  const L=ST.last;if((x-L[0])**2+(c.y-L[1])**2+(z-L[2])**2<400&&F===L[3])return;ST.last=[x,c.y,z,F];const R1=ST.R1*F,RS=ST.RS*F;ST.sm.uniforms.uR.value=RS-20;let ns=0;for(const l of ST.l)l.n=0;const sa=ST.sa.array,sb=ST.sb.array,sd=ST.sd.array;
  if(c.y<700)for(let i=Math.floor((x-R1)/200);i<=Math.floor((x+R1)/200);i++)for(let j=Math.floor((z-R1)/200);j<=Math.floor((z+R1)/200);j++)for(const n of ST.H.get(i*1000+j)||[]){const l=ST.R[n],px=l.x-OW2X,pz=l.z-OW2Z,d2=(px-x)**2+(pz-z)**2+(c.y-l.fl-8)**2;if(d2>R1*R1)continue;
    if(l.m){const q=ST.l[d2<ST.R0*ST.R0?0:1],r=q.n<q.cap?q:ST.l[1];if(r.n<r.cap){const o=r.n*16,a=r.A.array;a[o]=l.dx;a[o+1]=0;a[o+2]=l.dz;a[o+3]=0;a[o+4]=0;a[o+5]=1;a[o+6]=0;a[o+7]=0;a[o+8]=-l.dz;a[o+9]=0;a[o+10]=l.dx;a[o+11]=0;a[o+12]=px;a[o+13]=0;a[o+14]=pz;a[o+15]=1;r.C.array.set(l.c,r.n*3);r.n++}}
    if(d2<RS*RS&&ns<ST.cs){const k=l.m?2.45:0,o=ns*4;sa[o]=px+l.dx*k;sa[o+1]=pz+l.dz*k;sa[o+2]=l.h;sa[o+3]=l.fl;sb[o]=l.w;sb[o+1]=l.hh;sb[o+2]=l.s?.3:1;sb[o+3]=l.fl?.12:l.s||l.lo?.4:1;/* a lamp's streak runs over the kerbs of its block, a sign's lies on the road only */sd.set(l.c,ns*3);ns++}}
  for(const l of ST.l){if(l.n)for(const [A,s] of[[l.A,16],[l.C,3]]){A.updateRange.count=l.n*s;A.needsUpdate=true}for(const I of l.M){I.count=l.n;I.visible=l.n>0}}
  ST.str.geometry.instanceCount=ns;ST.str.visible=ns>0;for(const [A,s] of[[ST.sa,4],[ST.sb,4],[ST.sd,3]]){A.updateRange.count=ns*s;A.needsUpdate=true}}
// on foot: a lamp's plinth and mast
function stCols(x,z,fn){if(!ST.G)return;const a=x-OW2X,b=z-OW2Z;for(let i=Math.floor((a-20)/200);i<=Math.floor((a+20)/200);i++)for(let j=Math.floor((b-20)/200);j<=Math.floor((b+20)/200);j++)for(const n of ST.H.get(i*1000+j)||[]){const l=ST.R[n];if(l.m&&Math.abs(l.x-x)<20&&Math.abs(l.z-z)<20)fn(l.q||(l.q={rb:true,cx:l.x,cz:l.z,hx:.8,hz:.75,c:l.dx,s:-l.dz,y0:0,h:14}))}}
