// ---------- textures ----------
function cvs(S,S2){const c=document.createElement('canvas');c.width=S;c.height=S2||S;return[c,c.getContext('2d')]}
function mkTex(c,clamp){const t=new THREE.CanvasTexture(c);if(!clamp)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.encoding=THREE.sRGBEncoding;return t}
const wRR=(a,b)=>a+Math.random()*(b-a);
function speck(x,S,n,cols,s0,s1){for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length];const s=wRR(s0,s1);x.fillRect(Math.random()*S,Math.random()*S,s,s)}}
const tAsph=(()=>{const [c,x]=cvs(512);x.fillStyle='#4a4c50';x.fillRect(0,0,512,512);speck(x,512,16000,['#3f4145','#55575b','#5d5f62','#434548','#626366'],1,2.4);
  for(let k=0;k<6;k++){x.fillStyle='rgba(30,30,32,.18)';x.beginPath();x.ellipse(wRR(0,512),wRR(0,512),wRR(20,70),wRR(10,30),wRR(0,3),0,7);x.fill()}
  x.strokeStyle='rgba(28,28,30,.5)';for(let k=0;k<5;k++){x.lineWidth=wRR(.8,1.6);x.beginPath();let px=wRR(0,512),py=wRR(0,512),a=wRR(0,7);x.moveTo(px,py);for(let s=0;s<9;s++){a+=wRR(-.6,.6);px+=Math.cos(a)*10;py+=Math.sin(a)*10;x.lineTo(px,py)}x.stroke()}
  return mkTex(c)})();
const tPave=(()=>{const [c,x]=cvs(512);x.fillStyle='#6f6b66';x.fillRect(0,0,512,512);const bw=51.2,bh=25.6;
  for(let r=0;r<20;r++)for(let q=-1;q<11;q++){const ox=(r%2)*bw/2;const red=((q+r*3)%9===0)||((r>>2)%5===2&&q%3===0);const v=red?[118,74,64]:[132,128,122];const j=wRR(-14,10);
    x.fillStyle=`rgb(${v[0]+j|0},${v[1]+j|0},${v[2]+j|0})`;x.fillRect(q*bw+ox+1.5,r*bh+1.5,bw-3,bh-3)}
  speck(x,512,3000,['rgba(0,0,0,.08)','rgba(255,255,255,.08)'],1,2);return mkTex(c)})();
const tGrass=(()=>{const [c,x]=cvs(512);x.fillStyle='#5b8a3a';x.fillRect(0,0,512,512);speck(x,512,24000,['#4e7d31','#679643','#72a24a','#4a7430','#5f8f3c','#83a855'],1,3);
  for(let k=0;k<14;k++){x.fillStyle='rgba(120,150,60,.18)';x.beginPath();x.ellipse(wRR(0,512),wRR(0,512),wRR(20,60),wRR(20,50),0,0,7);x.fill()}return mkTex(c)})();
const tTile=(()=>{const [c,x]=cvs(512);x.fillStyle='#8d877e';x.fillRect(0,0,512,512);for(let r=0;r<8;r++)for(let q=0;q<8;q++){const v=132+wRR(-16,12)|0;x.fillStyle=`rgb(${v},${v-5|0},${v-12|0})`;x.fillRect(q*64+1,r*64+1,62,62)}
  speck(x,512,4000,['rgba(0,0,0,.06)','rgba(255,255,255,.1)'],1,2);return mkTex(c)})();
const tDirt=(()=>{const [c,x]=cvs(512);x.fillStyle='#b59b72';x.fillRect(0,0,512,512);speck(x,512,14000,['#a88d65','#c2a882','#9c8460','#cbb490'],1,3);return mkTex(c)})();
const tConc=(()=>{const [c,x]=cvs(512);x.fillStyle='#96938c';x.fillRect(0,0,512,512);speck(x,512,12000,['#8a877f','#a3a099','#807d76','#aaa7a0'],1,2.5);
  x.fillStyle='rgba(0,0,0,.12)';for(let k=0;k<4;k++)x.fillRect(0,k*128,512,2);return mkTex(c)})();
const tPaddy=(()=>{const [c,x]=cvs(512);x.fillStyle='#6a9a46';x.fillRect(0,0,512,512);speck(x,512,9000,['#5f8f3e','#77a650','#6c9c48','#5a8a3a'],1,2.2);
  for(let r=0;r<64;r++){x.fillStyle=r%2?'rgba(40,70,30,.18)':'rgba(170,210,120,.12)';x.fillRect(0,r*8,512,3)}
  for(let k=0;k<10;k++){x.fillStyle='rgba(120,160,170,.12)';x.beginPath();x.ellipse(wRR(0,512),wRR(0,512),wRR(30,80),wRR(10,30),0,0,7);x.fill()}return mkTex(c)})();
const tCrop=(()=>{const [c,x]=cvs(512);x.fillStyle='#8a6a4c';x.fillRect(0,0,512,512);speck(x,512,9000,['#7d5f43','#977657','#806246'],1,2.4);
  for(let r=0;r<32;r++){x.fillStyle=['#5f8a3a','#6f9a44','#577f35'][r%3];for(let q=0;q<64;q++)x.fillRect(q*8+wRR(0,2),r*16+4+wRR(-1,1),wRR(4,8),wRR(5,8))}return mkTex(c)})();
// sign atlas: generic Korean shop words (no brands) + green expressway direction boards + facility signs
const SHOPW=['카페','편의점','약국','치킨','분식','미용실','PC방','노래방','부동산','세탁소','꽃집','안경원','내과','수학학원','은행','베이커리','마트','한식당','정육점','문구','헬스','치과','국밥','호프','중국집','김밥','떡볶이','네일','당구장','태권도'];
const HWYW=['도심 ↑','강변 →','터널 ↑','시청 ←','공항 →','순환로 ↑','외곽 ←','항구 →'];
const FACW=[['P 주차장','#1f4fa8'],['대형마트','#e8641c'],['물류센터','#2b4f7a'],['통행금지','#c8202a'],['해수욕장','#0f8a8a'],['항만','#1d6b3a'],['농협','#2f7a3a'],['호텔','#3a2a5a']];
const SG_P=40,SG_MART=41,SG_LOG=42,SG_STOP=43,SG_BEACH=44,SG_PORT=45,SG_FARM=46,SG_HOTEL=47;
const tSign=(()=>{const [c,x]=cvs(1024,1024);const BG=['#c8202a','#1f4fa8','#f2c230','#ffffff','#1e7a43','#e8641c','#2b2b2b','#7a2fa0','#0f8a8a'];
  const cell=(k,bg,fg,txt,bd)=>{const cx=(k%4)*256,cy=(k>>2)*64;x.fillStyle=bg;x.fillRect(cx,cy,256,64);x.strokeStyle=bd;x.lineWidth=5;x.strokeRect(cx+4,cy+4,248,56);
    x.fillStyle=fg;x.font='bold 38px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,cx+128,cy+34)};
  SHOPW.forEach((w,k)=>{const bg=BG[k%BG.length];const dark=bg==='#ffffff'||bg==='#f2c230';cell(k,bg,dark?'#1a1a1a':'#ffffff',w,dark?'#c8202a':'rgba(255,255,255,.6)')});
  HWYW.forEach((w,k)=>cell(32+k,'#1d6b3a','#ffffff',w,'#ffffff'));FACW.forEach(([w,bg],k)=>cell(40+k,bg,'#ffffff',w,'#ffffff'));return mkTex(c,true)})();

const tNum=(()=>{const [c,x]=cvs(512,256);x.clearRect(0,0,512,256);x.fillStyle='#3d4650';x.font='bold 44px sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let k=0;k<16;k++)x.fillText((101+k)+'동',(k%4)*128+64,(k>>2)*64+34);return mkTex(c,true)})();
const tPlaza=(()=>{const S=1024,[c,x]=cvs(S);x.clearRect(0,0,S,S);const C=S/2;
  const ring=(r0,r1,col)=>{x.fillStyle=col;x.beginPath();x.arc(C,C,r1,0,7);x.arc(C,C,r0,0,7,true);x.fill()};
  ring(C*.9,C*.99,'#6e4637');ring(C*.82,C*.9,'#8e8576');ring(C*.78,C*.82,'#6f7378');
  for(let k=0;k<48;k++){x.fillStyle=k%2?'#867c6c':'#958b7b';x.beginPath();x.moveTo(C,C);x.arc(C,C,C*.78,k/48*2*PI,(k+1)/48*2*PI);x.fill()}
  ring(C*.3,C*.34,'#6e4637');x.fillStyle='#9a9182';x.beginPath();x.arc(C,C,C*.3,0,7);x.fill();
  x.fillStyle='#8b5e4a';for(let k=0;k<8;k++){const a=k/8*2*PI,l=k%2?C*.2:C*.28;x.beginPath();x.moveTo(C+Math.cos(a)*l,C+Math.sin(a)*l);x.lineTo(C+Math.cos(a+.25)*C*.06,C+Math.sin(a+.25)*C*.06);x.lineTo(C+Math.cos(a-.25)*C*.06,C+Math.sin(a-.25)*C*.06);x.fill()}
  return mkTex(c,true)})();
// ---------- world weathering: grime patches, stains and darker bases in world space (shader patch) ----------
const WG_GLSL=`
float wgh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wgn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wgh(i),wgh(i+vec2(1,0)),f.x),mix(wgh(i+vec2(0,1)),wgh(i+vec2(1,1)),f.x),f.y);}
float wgf(vec2 p){return .5*wgn(p)+.3*wgn(p*2.7)+.2*wgn(p*7.1);}
`;
function worldGrime(m,amt=1){if(!m||m.userData.wg)return m;m.userData.wg=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev(sh,r);
    if(!/varying vec3 vGW;/.test(sh.vertexShader)){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGW;varying vec3 vGN;').replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 g4=vec4(transformed,1.0);vec3 gn=objectNormal;
      #ifdef USE_INSTANCING
      g4=instanceMatrix*g4;gn=mat3(instanceMatrix)*gn;
      #endif
      vGW=(modelMatrix*g4).xyz;vGN=normalize(mat3(modelMatrix)*gn);}`)}
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGW;varying vec3 vGN;'+WG_GLSL).replace('#include <color_fragment>',`#include <color_fragment>
      {float up=abs(vGN.y),wall=1.-smoothstep(.4,.7,up);
       float big=wgf(vGW.xz*.035),mid=wgf(vGW.xz*.21+vGW.y*.13),fine=wgn(vGW.xz*1.7+vGW.y*1.3);
       float ground=(1.-wall)*(.78+.3*big)*(.9+.12*mid);                                   // patchy wear and oil stains on the ground
       float stains=smoothstep(.62,.8,wgf(vGW.xz*.09+11.));ground*=1.-stains*.22;
       float streak=wgn(vec2(dot(vGW.xz,vec2(.7,.7))*1.6,vGW.y*.05));                       // rain streaks down walls
       float base=1.-.35*(1.-smoothstep(.2,4.5,vGW.y));                                      // grime gathers at the bottom of walls
       float wallF=wall*(.86+.16*mid)*(1.-.18*smoothstep(.55,.95,streak))*base;
       float k=ground+wallF;diffuseColor.rgb*=mix(1.,k*(.96+.08*fine),${amt.toFixed(2)});
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.04,1.,.93),.35*big);}`)};
  const key=(m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)?m.customProgramCacheKey():'';m.customProgramCacheKey=()=>key+'|wg';m.needsUpdate=true;return m}
// ---------- materials ----------
const wStd=(o)=>new THREE.MeshStandardMaterial(Object.assign({color:0xffffff,roughness:.9,metalness:0},o));
const offMat=(m,f,u)=>{m.polygonOffset=true;m.polygonOffsetFactor=f;m.polygonOffsetUnits=u;return m};
const mAsph=wStd({map:tAsph,roughness:.92}),mPave=wStd({map:tPave,roughness:.9}),mGrass=wStd({map:tGrass,roughness:1}),mTile=wStd({map:tTile,roughness:.75}),
  mDirt=wStd({map:tDirt,roughness:1}),mConcW=wStd({map:tConc,roughness:.88}),mBed=wStd({color:0x5d5848,roughness:1}),
  mWhite=offMat(wStd({color:0xeeeeea,roughness:.6}),-2,-4),mYel=offMat(wStd({color:0xe8b62a,roughness:.6}),-2,-4),mBlu=offMat(wStd({color:0x2f6fd0,roughness:.6}),-2,-4),
  mSignW=offMat(wStd({map:tSign,roughness:.55,emissive:0xffffff,emissiveMap:tSign,emissiveIntensity:.18}),-1,-2),mNumW=offMat(wStd({map:tNum,transparent:true,alphaTest:.4,roughness:.8}),-1,-2),
  mWater=wStd({color:0x3f7690,roughness:.08,metalness:.35,transparent:true,opacity:.86}),mTunL=new THREE.MeshBasicMaterial({color:0xffd9a0}),
  mPlazaD=offMat(wStd({map:tPlaza,transparent:true,alphaTest:.3,roughness:.7}),-1,-2),mOver=(m)=>offMat(m.clone?m.clone():m,-1,-1);
const mGrassO=mOver(mGrass),mTileO=mOver(mTile),mDirtO=mOver(mDirt),mAsphO=mOver(mAsph),mPaddy=wStd({map:tPaddy,roughness:.62}),mCrop=wStd({map:tCrop,roughness:1});
for(const m of[mAsph,mPave,mTile,mDirt,mConcW,mAsphO,mTileO,mDirtO,mPlazaD,mBed])worldGrime(m,1);for(const m of[mGrass,mGrassO,mPaddy,mCrop])worldGrime(m,.6);
function bMat(kind){const m=wStd({roughness:.8,metalness:.04});m.defines={BK:kind};
  const BODY=[
   `vec2 q=vec2(u/3.0,y/3.5);vec2 cl=floor(q);vec2 f=fract(q);float r=h21(mod(cl,61.0)+mod(floor(vWP.xz/40.0),61.0)*7.3);
    float win=step(.13,f.x)*step(f.x,.87)*step(.24,f.y)*step(f.y,.9);if(cl.y<1.0){win=step(.05,f.x)*step(f.x,.95)*step(.04,f.y)*step(f.y,.8);}
    win*=side;vec3 gc=vec3(.12,.16,.2)+vec3(.05,.06,.07)*r;`,
   `vec2 q=vec2(u/1.5,y/3.8);vec2 cl=floor(q);vec2 f=fract(q);float r=h21(vec2(mod(cl.y,61.0),mod(floor((vWP.x+vWP.z)/60.0),61.0)));
    float win=step(.05,f.x)*step(f.x,.95)*step(.2,f.y)*side;vec3 gc=mix(vec3(.1,.18,.24),vec3(.16,.25,.28),r);`,
   `float az=step(.5,abs(vON.z));vec2 q=vec2(u/3.4,y/2.8);vec2 cl=floor(q);vec2 f=fract(q);float r=h21(mod(cl,61.0));float up=step(1.0,cl.y);
    float win=step(.07,f.x)*step(f.x,.93)*step(.42,f.y)*step(f.y,.92)*az*side*up;
    float rail=step(.34,f.y)*step(f.y,.42)*az*side*up;diffuseColor.rgb*=1.0-rail*.2;diffuseColor.rgb*=mix(1.0,.66,(1.0-up)*side);
    vec3 gc=vec3(.14,.19,.24)+vec3(.06)*r;`,
   `vec2 q=vec2(u/2.7,(y-.6)/3.2);vec2 cl=floor(q);vec2 f=fract(q);float r=h21(mod(cl,61.0)+mod(floor(vWP.xz/25.0),61.0)*3.7);
    float win=step(.2,f.x)*step(f.x,.8)*step(.3,f.y)*step(f.y,.84);if(y<4.0){win=step(.06,f.x)*step(f.x,.94)*step(.1,y)*step(y,3.2);}
    win*=side;vec3 gc=vec3(.13,.17,.21)+vec3(.06)*r;diffuseColor.rgb*=1.0-step(4.0,y)*step(y,4.6)*side*.25;`][kind];
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;varying vec3 vON;').replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wp4=vec4(transformed,1.0);vec3 wn3=objectNormal;
      #ifdef USE_INSTANCING
      wp4=instanceMatrix*wp4;wn3=mat3(instanceMatrix)*wn3;
      #endif
      vWP=(modelMatrix*wp4).xyz;vWN=normalize(mat3(modelMatrix)*wn3);vON=objectNormal;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vWP;varying vec3 vWN;varying vec3 vON;float gWin=0.0;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {float side=step(abs(vWN.y),.5);vec2 tn=vec2(-vWN.z,vWN.x);float tl=length(tn);tn=tl>.001?tn/tl:vec2(1.0,0.0);float u=dot(vWP.xz,tn);float y=vWP.y-.15;
       ${BODY}
       diffuseColor.rgb=mix(diffuseColor.rgb,gc,win);gWin=win;diffuseColor.rgb*=mix(1.0,.85,1.0-side);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,gWin);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.9,gWin);')};
  m.customProgramCacheKey=()=>'bld'+kind;return worldGrime(m,1)}
const BOX=new THREE.BoxGeometry(1,1,1);
const WG={box:BOX,cyl:new THREE.CylinderGeometry(.5,.5,1,10),cyl6:new THREE.CylinderGeometry(.5,.5,1,6),cone:new THREE.ConeGeometry(.5,1,7),blob:new THREE.IcosahedronGeometry(.5,0)};
const WM={off:bMat(0),glass:bMat(1),apt:bMat(2),shop:bMat(3),plain:wStd({roughness:.85}),metal:wStd({roughness:.42,metalness:.6}),leaf:wStd({roughness:.95,flatShading:true}),
  emis:new THREE.MeshBasicMaterial({color:0xffffff}),glassP:wStd({color:0xa8cadb,roughness:.08,metalness:.4,transparent:true,opacity:.42,depthWrite:false}),
  car:wStd({roughness:.3,metalness:.55}),cab:wStd({color:0x1a1f26,roughness:.15,metalness:.7})};
worldGrime(WM.plain,1);worldGrime(WM.metal,.7);worldGrime(WM.leaf,.45);
const WK={off:['box','off',1],glass:['box','glass',1],glassC:['cyl','glass',1],offC:['cyl','off',1],apt:['box','apt',1],shop:['box','shop',1],conc:['box','plain',1],metal:['box','metal',1],emis:['box','emis',0],glassP:['box','glassP',0],
  cyl:['cyl','plain',1],cylT:['cyl6','plain',1],cylM:['cyl6','metal',1],cone:['cone','leaf',1],blob:['blob','leaf',1],roof:['roof','plain',1],car:['box','car',1],cab:['box','cab',0],wheel:['cyl6','plain',0]};
// instances: flat records [16 matrix numbers, r, g, b] per kind; thin props (posts, rails, benches, signs) go to a '~' list that is only drawn near the camera
function pushI(s,k,sx,sy,sz,col){const mid=Math.max(Math.min(sx,sy),Math.min(Math.max(sx,sy),sz)),kk=mid<1.4?k+'~':k,A=s.WI[kk]||(s.WI[kk]=[]),e=_m.elements;if(BRKG&&s===BRKG.s)BRKG.parts.push([kk,A.length/19]);
  for(let i=0;i<16;i++)A.push(e[i]);A.push((col>>16&255)/255,(col>>8&255)/255,(col&255)/255)}
function wI(k,x,y,z,sx,sy,sz,col,ry=0,rx=0,rz=0){const s=sinkAt(x,z);if(!s)return;_e.set(rx,ry,rz);_q.setFromEuler(_e);_ps.set(x,y,z);_sc.set(sx,sy,sz);_m.compose(_ps,_q,_sc);pushI(s,k,sx,sy,sz,col)}
function wIq(k,p,q,sx,sy,sz,col){const s=sinkAt(p.x,p.z);if(!s)return;_sc.set(sx,sy,sz);_m.compose(p,q,_sc);pushI(s,k,sx,sy,sz,col)}

// ---------- merged geometry builder (roads, sidewalks, decks, markings, signs); triangles go to the chunk of their centroid ----------
const gb=k=>k;
function gbTri(k,a,b,c,ua,ub,uc,want){const s=sinkAt((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3);if(!s)return;
  let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(want&&nx*want[0]+ny*want[1]+nz*want[2]<0){const t=b;b=c;c=t;const tu=ub;ub=uc;uc=tu;nx=-nx;ny=-ny;nz=-nz}
  const g=s.GBS[k]||(s.GBS[k]={p:[],n:[],u:[]});const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;g.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);g.n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);g.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1])}
function gbQuad(g,a,b,c,d,ua,ub,uc,ud,want){gbTri(g,a,b,c,ua,ub,uc,want);gbTri(g,a,c,d,ua,uc,ud,want)}
const UP=[0,1,0];
// big rectangles are cut into <= 64 m tiles so every chunk gets its own share
function gbRect(k,x0,z0,x1,z1,y,s=1){const nx=Math.max(1,Math.ceil((x1-x0)/64)),nz=Math.max(1,Math.ceil((z1-z0)/64));
  for(let a=0;a<nx;a++)for(let c=0;c<nz;c++){const xa=x0+(x1-x0)*a/nx,xb=x0+(x1-x0)*(a+1)/nx,za=z0+(z1-z0)*c/nz,zb=z0+(z1-z0)*(c+1)/nz;
    gbQuad(k,[xa,y,za],[xa,y,zb],[xb,y,zb],[xb,y,za],[xa*s,za*s],[xa*s,zb*s],[xb*s,zb*s],[xb*s,za*s],UP)}}
function gbBox(k,X0,y0,Z0,X1,y1,Z1,s=1,faces=63){const nx=Math.max(1,Math.ceil((X1-X0)/64)),nz=Math.max(1,Math.ceil((Z1-Z0)/64));
  for(let a=0;a<nx;a++)for(let c=0;c<nz;c++){const x0=X0+(X1-X0)*a/nx,x1=X0+(X1-X0)*(a+1)/nx,z0=Z0+(Z1-Z0)*c/nz,z1=Z0+(Z1-Z0)*(c+1)/nz;
    if(faces&1)gbQuad(k,[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0*s,z0*s],[x0*s,z1*s],[x1*s,z1*s],[x1*s,z0*s],UP);
    if(faces&2)gbQuad(k,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0*s,z0*s],[x1*s,z0*s],[x1*s,z1*s],[x0*s,z1*s],[0,-1,0]);
    if(faces&4&&a===nx-1)gbQuad(k,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[z1*s,y0*s],[z0*s,y0*s],[z0*s,y1*s],[z1*s,y1*s],[1,0,0]);
    if(faces&8&&a===0)gbQuad(k,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[z0*s,y0*s],[z1*s,y0*s],[z1*s,y1*s],[z0*s,y1*s],[-1,0,0]);
    if(faces&16&&c===nz-1)gbQuad(k,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[x0*s,y0*s],[x1*s,y0*s],[x1*s,y1*s],[x0*s,y1*s],[0,0,1]);
    if(faces&32&&c===0)gbQuad(k,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1*s,y0*s],[x0*s,y0*s],[x0*s,y1*s],[x1*s,y1*s],[0,0,-1])}}

// polyline tools: points {x,z,h}; lateral offsets measured to the left of travel
function plLat(P,k){if(P[k].lx!==undefined)return[P[k].lx,P[k].lz];const a=P[Math.max(0,k-1)],b=P[Math.min(P.length-1,k+1)];let dx=b.x-a.x,dz=b.z-a.z;const l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l]}
function plLen(P){const L=[0];for(let k=1;k<P.length;k++)L.push(L[k-1]+Math.hypot(P[k].x-P[k-1].x,P[k].z-P[k-1].z));return L}
function plAt(P,L,s){s=clamp(s,0,L[L.length-1]);let k=1;while(k<L.length-1&&L[k]<s)k++;const t=(s-L[k-1])/((L[k]-L[k-1])||1),a=P[k-1],b=P[k];
  const la=plLat(P,k-1),lb=plLat(P,k);let lx=la[0]+(lb[0]-la[0])*t,lz=la[1]+(lb[1]-la[1])*t;const l=Math.hypot(lx,lz)||1;
  return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+(b.h-a.h)*t,lx:lx/l,lz:lz/l}}
function plSub(P,L,s0,s1,step=6){const out=[];for(let s=s0;s<s1;s+=step)out.push(plAt(P,L,s));out.push(plAt(P,L,s1));return out}
// a strip between lateral offsets o0..o1 along a polyline, top at h+dy, optional bottom at bot(h) (sides + underside)
function gbStrip(k,P,o0,o1,dy,s,bot,noTop){const g=gb(k);const L=plLen(P);
  for(let n=0;n<P.length-1;n++){const A=P[n],B=P[n+1],la=A.lx!==undefined?[A.lx,A.lz]:plLat(P,n),lb=B.lx!==undefined?[B.lx,B.lz]:plLat(P,n+1);
    const pa0=[A.x+la[0]*o0,A.h+dy,A.z+la[1]*o0],pa1=[A.x+la[0]*o1,A.h+dy,A.z+la[1]*o1],pb0=[B.x+lb[0]*o0,B.h+dy,B.z+lb[1]*o0],pb1=[B.x+lb[0]*o1,B.h+dy,B.z+lb[1]*o1];
    const va=L[n]*s,vb=L[n+1]*s;
    if(!noTop)gbQuad(g,pa0,pb0,pb1,pa1,[o0*s,va],[o0*s,vb],[o1*s,vb],[o1*s,va],UP);
    if(bot){const ya=bot(A.h),yb=bot(B.h),qa0=[pa0[0],ya,pa0[2]],qa1=[pa1[0],ya,pa1[2]],qb0=[pb0[0],yb,pb0[2]],qb1=[pb1[0],yb,pb1[2]];
      gbQuad(g,pa0,pb0,qb0,qa0,[va,pa0[1]*s],[vb,pb0[1]*s],[vb,yb*s],[va,ya*s],[-la[0],0,-la[1]]);
      gbQuad(g,pa1,pb1,qb1,qa1,[va,pa1[1]*s],[vb,pb1[1]*s],[vb,yb*s],[va,ya*s],[la[0],0,la[1]]);
      gbQuad(g,qa0,qb0,qb1,qa1,[o0*s,va],[o0*s,vb],[o1*s,vb],[o1*s,va],[0,-1,0])}}}
function gbDashed(k,P,o,w,dash,gap,dy,s0=0,s1=null){const L=plLen(P);s1=s1??L[L.length-1];for(let s=s0;s+dash<=s1;s+=dash+gap)gbStrip(k,plSub(P,L,s,s+dash,dash),o-w/2,o+w/2,dy,1)}
function gbLine(k,P,o,w,dy,s0=0,s1=null){const L=plLen(P);s1=s1??L[L.length-1];if(s1-s0<.5)return;gbStrip(k,plSub(P,L,s0,s1,8),o-w/2,o+w/2,dy,1)}
// textured vertical sign quad: centre c, facing normal n (horizontal), width w, height h, atlas cell
function gbSign(k,cx,cy,cz,nx,nz,w,h,cell,cols,rows){const g=gb(k);const rx=nz,rz=-nx;// right vector when looking at the sign
  const u0=(cell%cols)/cols,u1=u0+1/cols,v1=1-Math.floor(cell/cols)/rows,v0=v1-1/rows;
  const a=[cx-rx*w/2,cy-h/2,cz-rz*w/2],b=[cx+rx*w/2,cy-h/2,cz+rz*w/2],c=[cx+rx*w/2,cy+h/2,cz+rz*w/2],d=[cx-rx*w/2,cy+h/2,cz-rz*w/2];
  gbQuad(g,a,b,c,d,[u0,v0],[u1,v0],[u1,v1],[u0,v1],[nx,0,nz])}
