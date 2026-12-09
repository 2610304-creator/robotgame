// ---------- Chugo's car: a dedicated restomod muscle-car model (robot mode is switched off for now) ----------
// Built in car space (x across, y up, z forward, ground at y=0, wheels at z=+-1.45, x=+-.86, r=.42).
// Low wide body: flared front wings with crests over the wheels and a valley bonnet between them, big rear haunches,
// sculpted door line, long fastback glasshouse with a ducktail. Full-width black grille band with four projector lamps,
// full-width tail light bar over a diffuser, 10-spoke wheels with discs and red calipers.
// Materials aim at a real-world look: metallic-flake paint under a glossy clear coat, treaded rubber, tinted glass
// with a cabin behind it, polished chrome, and a soft contact shadow under the car.
const CHUGO_CAR_ONLY=false;/* robot + transform enabled: the car is cut into the original transforming panels */
const CC={zF:2.3,zR:-2.28,sill:.3,yc:.66,n:5,tuck:.06};
const ccG=(z,c,s)=>Math.exp(-(((z-c)/s)**2));
function ccA(z){let a=.9+.05*ccG(z,1.45,.45)+.11*ccG(z,-1.45,.55)-.02*ccG(z,-.15,.55);
  const rf=.16,ef=z-(CC.zF-rf);if(ef>0)a-=rf-Math.sqrt(Math.max(0,rf*rf-ef*ef));const rr=.12,er=(CC.zR+rr)-z;if(er>0)a-=rr-Math.sqrt(Math.max(0,rr*rr-er*er));return a}
function ccH(z){let h=.95+.03*ccG(z,1.45,.45)+.05*ccG(z,-1.45,.5);if(z>.55)h-=.07*Math.pow(Math.min(1,(z-.55)/1.75),1.3);if(z<-1.7)h+=.035*Math.min(1,(-z-1.7)/.5);
  const rf=.08,ef=z-(CC.zF-rf);if(ef>0)h-=rf-Math.sqrt(Math.max(0,rf*rf-ef*ef));const rr=.05,er=(CC.zR+rr)-z;if(er>0)h-=rr-Math.sqrt(Math.max(0,rr*rr-er*er));return h}
// crests running along the front wings, leaving a shallow valley down the middle of the bonnet
function ccCrest(z,x){if(z<.5)return 0;return .035*ccG(z,1.4,.6)*ccG(Math.abs(x),.64,.16)*Math.min(1,(z-.5)/.25)}
// sculpted line along the doors: a shallow hollow that rises toward the rear haunch
function ccDent(z,y){const yc=.5-.08*(z-.6)/1.5;return .03*Math.exp(-(((y-yc)/.08)**2))*Math.min(1,Math.max(0,(.75-z)/.2))*Math.min(1,Math.max(0,(z+.95)/.3))}
function ccX(z,y){const A=ccA(z)-ccDent(z,y),H=ccH(z);if(y>=CC.yc){const t=Math.min(1,(y-CC.yc)/(H-CC.yc));return A*Math.pow(Math.max(0,1-Math.pow(t,CC.n)),1/CC.n)}return A-CC.tuck*((CC.yc-y)/(CC.yc-CC.sill))**2}
function ccY(z,x){const A=ccA(z),H=ccH(z),t=Math.min(1,Math.abs(x)/A);return CC.yc+(H-CC.yc)*Math.pow(Math.max(0,1-Math.pow(t,CC.n)),1/CC.n)+ccCrest(z,x)}
const CC_WS=.95,CC_AC=.42-.426*(1-CC_WS),CC_AR=.426*CC_WS+.044*CC_WS;
function ccLo(z){for(const ac of[1.45,-1.45]){const d=Math.abs(z-ac);if(d<=CC_AR)return CC_AC+Math.sqrt(CC_AR*CC_AR-d*d)}return CC.sill}
// grid -> smooth indexed mesh, with a position-based UV so flake / grain textures keep a steady scale
function ccGrid(rows,flip,skip){const nv=rows.length,nu=rows[0].length,P=[],U=[];for(const r of rows)for(const q of r){P.push(q[0],q[1],q[2]);U.push(q[2]*1.6,q[1]*1.6+q[0]*1.6)}const I=[];
  for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu+1,d=a+nu;if(skip&&skip(j,i))continue;if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
function ccZs(z0,z1,st,extra=[]){const n=Math.ceil(Math.abs(z1-z0)/st),a=[];for(let i=0;i<=n;i++)a.push(z0+(z1-z0)*i/n);for(const e of extra)if(e>Math.min(z0,z1)&&e<Math.max(z0,z1))a.push(e);return[...new Set(a.map(v=>+v.toFixed(5)))].sort((p,q)=>p-q)}
function ccSec(z,lo,nv=14,nt=16){const yb=ccH(z)-.06,xb=ccX(z,yb),r=[];for(let j=0;j<=nv;j++){const y=lo+(yb-lo)*j/nv;r.push([ccX(z,y),y,z])}
  for(let j=1;j<2*nt;j++){const x=xb*(1-j/nt);r.push([x,ccY(z,x),z])}for(let j=nv;j>=0;j--){const y=lo+(yb-lo)*j/nv;r.push([-ccX(z,y),y,z])}return r}
// glasshouse: long fastback roof line running almost to the tail
const CC_RL=(()=>{const c=new THREE.SplineCurve([[.66,.915],[.52,1.0],[.4,1.08],[.16,1.23],[.02,1.285],[-.2,1.3],[-.55,1.302],[-.9,1.295],[-1.12,1.255],[-1.38,1.15],[-1.62,1.04],[-1.8,.985]].map(p=>new THREE.Vector2(p[0],p[1]))),pts=c.getPoints(240);
  return z=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];if(z<=a.x&&z>=b.x){const t=(z-a.x)/(b.x-a.x||1);return a.y+(b.y-a.y)*t}}return .97}})();
// greenhouse grows out of the shoulder: its foot sits on the body skin, sides lean in (tumblehome), soft roof edges
function ccGh(z,th,off=0){const hb=ccH(z)-.045,h=Math.max(0,CC_RL(z)-hb)+off,c=Math.cos(th),s=Math.sin(th),n=3.4,ex=Math.sign(c)*Math.pow(Math.abs(c),2/n),ey=Math.pow(Math.abs(s),2/n);
  const wb=ccX(z,hb),wt=.6,w=wb+(wt-wb)*ey+off;return[w*ex,hb+h*ey,z]}
function ccTube(pts,r,seg=24,rs=8){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,rs,false)}
// wrap-around sweep at height y: runs from the arch edge (zEnd) along one flank, across the nose / tail and back down
// the other flank. prof = [[out,up],...] relative to the body skin; the outward bulge tapers to nothing at both ends
// so the part grows out of the bodywork instead of stopping in a flat cut.
function ccPath(y,front,zEnd,off=0){const zE=front?CC.zF:CC.zR,sg=front?1:-1,P=[];
  for(const z of ccZs(zEnd,zE-sg*.02,.04))P.push([ccX(z,y),z]);const xe=ccX(zE-sg*.02,y)-.02;for(let k=0;k<=12;k++)P.push([xe*(1-k/6),zE]);
  for(const z of ccZs(zEnd,zE-sg*.02,.04).reverse())P.push([-ccX(z,y),z]);
  const cv=new THREE.CatmullRomCurve3(P.map(q=>new THREE.Vector3(q[0],y,q[1])),false,'centripetal'),M=160,out=[];
  for(let i=0;i<=M;i++){const u=i/M,p=cv.getPointAt(u),t=cv.getTangentAt(u);let nx=t.z,nz=-t.x;if(nx*p.x+nz*(p.z-sg*1.4)<0){nx=-nx;nz=-nz}const l=Math.hypot(nx,nz)||1;out.push({p,n:[nx/l,nz/l],u})}return out}
function ccSweep(y,front,zEnd,prof,taper=.07){const pa=ccPath(y,front,zEnd),R=prof.map(([d,h])=>pa.map(({p,n,u})=>{const sc=Math.min(1,u/taper,(1-u)/taper),k=sc*sc*(3-2*sc);return[p.x+n[0]*d*k,y+h,p.z+n[1]*d*k]}));return ccGrid(R,!front)}
function ccSweepLine(y,front,zEnd,d,h,taper=.07){return ccPath(y,front,zEnd).filter((q,i)=>i%2==0).map(({p,n,u})=>{const sc=Math.min(1,u/taper,(1-u)/taper),k=sc*sc*(3-2*sc);return[p.x+n[0]*d*k,y+h,p.z+n[1]*d*k]})}
const CC_BLADE=[[0,.075],[.03,.074],[.058,.066],[.078,.046],[.088,.012],[.087,-.02],[.078,-.045],[.055,-.062],[.028,-.07],[0,-.072]];
const CC_LIP=[[0,.028],[.1,.024],[.15,.012],[.162,0],[.15,-.01],[.1,-.014],[0,-.016]];
// ---- realistic materials ----
const CCT=(()=>{if(!HAS_DOM)return{};const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c},tex=(c,rep,srgb)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
  // metallic flakes: per-texel random tilt (normal map) under the clear coat
  const flake=cv(256,256,(x,w,h)=>{const d=x.createImageData(w,h);for(let i=0;i<w*h;i++){const a=Math.random()*6.283,r=Math.random()*.55;d.data[i*4]=128+Math.cos(a)*r*127;d.data[i*4+1]=128+Math.sin(a)*r*127;d.data[i*4+2]=255;d.data[i*4+3]=255}x.putImageData(d,0,0)});
  // tyre: tread blocks across the crown, smooth shoulders (bump map; u = round the tyre, v = across it)
  const tread=cv(512,64,(x,w,h)=>{x.fillStyle='#8a8a8a';x.fillRect(0,0,w,h);x.fillStyle='#d0d0d0';for(let i=0;i<w;i+=16){x.save();x.translate(i,h*.5);x.transform(1,0,.45,1,0,0);x.fillRect(-6,-h*.16,10,h*.32);x.restore()}
    x.fillStyle='#303030';x.fillRect(0,h*.3,w,2);x.fillRect(0,h*.7-2,w,2);x.fillStyle='#a6a6a6';x.fillRect(0,0,w,h*.18);x.fillRect(0,h*.82,w,h*.18)});
  // honeycomb grille mesh
  const hex=cv(128,128,(x,w,h)=>{x.fillStyle='#0b0c0e';x.fillRect(0,0,w,h);x.strokeStyle='#4a4e55';x.lineWidth=3;for(let j=-1;j<7;j++)for(let i=-1;i<7;i++){const cx=i*26+(j%2?13:0),cy=j*22.5;x.beginPath();for(let k=0;k<6;k++){const a=k/6*6.283+.52;x.lineTo(cx+Math.cos(a)*13,cy+Math.sin(a)*13)}x.closePath();x.stroke()}});
  // 2x2 twill carbon weave
  const carbon=cv(128,128,(x,w,h)=>{const q=16;for(let j=0;j<h/q;j++)for(let i=0;i<w/q;i++){const o=((i+j)>>1)%2,gd=x.createLinearGradient(i*q,j*q,o?i*q+q:i*q,o?j*q:j*q+q);gd.addColorStop(0,'#0c0d10');gd.addColorStop(.5,o?'#2c3036':'#1c1f24');gd.addColorStop(1,'#0c0d10');x.fillStyle=gd;x.fillRect(i*q,j*q,q,q)}});
  // full-width curved cockpit display: speed, drive mode, energy, route map, media
  const dash=cv(1024,192,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#05070c');g.addColorStop(.5,'#0a1220');g.addColorStop(1,'#05070c');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(60,200,255,.12)';x.lineWidth=1;for(let i=0;i<w;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}
    x.fillStyle='#e8f6ff';x.font='bold 88px sans-serif';x.textAlign='center';x.fillText('128',190,120);x.font='22px sans-serif';x.fillStyle='#6fd8ff';x.fillText('km/h',190,152);
    x.strokeStyle='#27c8ff';x.lineWidth=8;x.beginPath();x.arc(190,96,84,PI*.8,PI*1.75);x.stroke();x.strokeStyle='rgba(39,200,255,.2)';x.beginPath();x.arc(190,96,84,PI*1.75,PI*2.2);x.stroke();
    x.fillStyle='#ff3b5c';x.font='bold 26px sans-serif';x.fillText('BOOST',190,30);
    for(const [k,t] of['P','R','N','D'].entries()){x.fillStyle=t=='D'?'#27c8ff':'#3a4656';x.font='bold 30px sans-serif';x.fillText(t,350+k*34,100)}
    x.fillStyle='#0d1a2a';x.fillRect(470,22,300,148);x.strokeStyle='#27c8ff';x.lineWidth=2;x.strokeRect(470,22,300,148);x.strokeStyle='#2f5f7f';x.lineWidth=3;
    for(let k=0;k<7;k++){x.beginPath();x.moveTo(470,40+k*22);x.lineTo(770,30+k*24);x.stroke()}x.strokeStyle='#3cffb0';x.lineWidth=6;x.beginPath();x.moveTo(500,160);x.lineTo(560,110);x.lineTo(650,104);x.lineTo(720,50);x.stroke();
    x.fillStyle='#ffffff';x.beginPath();x.moveTo(560,118);x.lineTo(550,135);x.lineTo(570,135);x.fill();
    x.fillStyle='#3cffb0';for(let k=0;k<10;k++){x.globalAlpha=k<8?1:.25;x.fillRect(810+k*18,70,12,50)}x.globalAlpha=1;x.fillStyle='#9fb3c8';x.font='20px sans-serif';x.fillText('ENERGY 82%',890,150);x.fillText('ROBOT CORE  ONLINE',890,40)});
  const pad=cv(256,256,(x,w,h)=>{x.fillStyle='#04060a';x.fillRect(0,0,w,h);x.strokeStyle='#27c8ff';x.lineWidth=4;
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){x.globalAlpha=.85;x.beginPath();x.arc(48+i*80,70+j*110,28,0,PI*2);x.stroke()}x.globalAlpha=1;x.fillStyle='#ff3b5c';x.beginPath();x.arc(128,70,14,0,PI*2);x.fill()});
  return{flake:tex(flake,[14,14]),tread:tex(tread,[3,1]),hex:tex(hex,[6,1.4],true),carbon:tex(carbon,[10,10],true),dash:tex(dash,null,true),pad:tex(pad,null,true)}})();
const ccMat=o=>{const m=new THREE.MeshPhysicalMaterial(o);m.userData.detailOn=1;m.userData.satin=1;return m};
const mCar=ccMat({color:0x5c040c,metalness:.6,roughness:.32,clearcoat:1,clearcoatRoughness:.04,normalMap:CCT.flake||null,normalScale:new THREE.Vector2(.05,.05),side:THREE.DoubleSide,envMapIntensity:1.1});
const mCarGlass=ccMat({color:0x0a0e13,metalness:.2,roughness:.02,transparent:true,opacity:.5,envMapIntensity:1.8,side:THREE.DoubleSide,depthWrite:false});
const mCarChrome=ccMat({color:0xf2f4f7,metalness:1,roughness:.07,envMapIntensity:1.3});
const mCarRim=ccMat({color:0x34383e,metalness:.9,roughness:.28,clearcoat:.6,clearcoatRoughness:.1});
const mCarBlack=ccMat({color:0x0c0d0f,metalness:.3,roughness:.45,clearcoat:.4,clearcoatRoughness:.2,side:THREE.DoubleSide});
const mCarTrim=ccMat({color:0x15161a,metalness:0,roughness:.75,side:THREE.DoubleSide});
const mCarTyre=ccMat({color:0x080809,metalness:0,roughness:.85,bumpMap:CCT.tread||null,bumpScale:.004,envMapIntensity:.35});
const mCarDisc=ccMat({color:0x8d9198,metalness:1,roughness:.38});
const mCarCal=ccMat({color:0xc4141c,metalness:.2,roughness:.35,clearcoat:1,clearcoatRoughness:.1});
const mCarGrille=ccMat({color:0xffffff,map:CCT.hex||null,metalness:.6,roughness:.4});
const mCarSeat=ccMat({color:0x15161a,metalness:0,roughness:.55,clearcoat:.2,clearcoatRoughness:.45,envMapIntensity:.5});
const mCarCab=ccMat({color:0x141414,metalness:0,roughness:.9,side:THREE.DoubleSide,envMapIntensity:.4});
// glass and cabin liners lose depth ties to the paint skin they sit right behind (no z-fighting where panels fold or compress)
for(const m of[mCarGlass,mCarCab]){m.polygonOffset=true;m.polygonOffsetFactor=1;m.polygonOffsetUnits=4}
const mCarDash=ccMat({color:0x1a1b1d,metalness:.1,roughness:.55,side:THREE.DoubleSide});
const mCarWell=ccMat({color:0x050506,metalness:0,roughness:1,side:THREE.DoubleSide,envMapIntensity:.15});
const mCarGauge=new THREE.MeshBasicMaterial({color:0xffb347,toneMapped:false});
const mCarbon=ccMat({color:0xffffff,map:CCT.carbon||null,metalness:.4,roughness:.3,clearcoat:1,clearcoatRoughness:.03,side:THREE.DoubleSide});
const mPiano=ccMat({color:0x050507,metalness:.2,roughness:.08,clearcoat:1,clearcoatRoughness:.02,side:THREE.DoubleSide,envMapIntensity:1.4});
const mAlcan=ccMat({color:0x2b2d33,metalness:0,roughness:.95,side:THREE.DoubleSide});
const mScreen=new THREE.MeshBasicMaterial({map:CCT.dash||null,toneMapped:false,side:THREE.DoubleSide}),mPad=new THREE.MeshBasicMaterial({map:CCT.pad||null,toneMapped:false});
const mAmb=new THREE.MeshBasicMaterial({color:0x2fd0ff,toneMapped:false}),mAmbR=new THREE.MeshBasicMaterial({color:0xff2e55,toneMapped:false});
const mHud=new THREE.MeshBasicMaterial({map:CCT.dash||null,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
const mCarLens=ccMat({color:0xffffff,metalness:0,roughness:.02,transparent:true,opacity:.35,envMapIntensity:2,depthWrite:false});
const mCarTail=new THREE.MeshBasicMaterial({color:0xff2a2a,toneMapped:false}),mCarDRL=new THREE.MeshBasicMaterial({color:0xeaf4ff,toneMapped:false});
const mCarShadow=(()=>{const m=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.7,depthWrite:false});if(HAS_DOM){const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,128,256);x.filter='blur(16px)';x.fillStyle='#fff';x.fillRect(30,30,68,196);m.alphaMap=new THREE.CanvasTexture(c)}return m})();
function chugoCar(root,parts,wheels,bn){
  const C=new THREE.Group();root.add(C);let CCR='body';const add=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=mk(geo,mat,C,x,y,z,rx,ry,rz);m.userData.cr=CCR;return m};const A6={px:1,nx:1,py:1,ny:1,pz:1,nz:1};
  // --- body loft with wheel-arch openings, end caps ---
  const ex=[];for(const ac of[1.45,-1.45])ex.push(ac-CC_AR,ac+CC_AR,ac-CC_AR-.003,ac+CC_AR+.003);
  const zs=ccZs(CC.zR,CC.zF,.03,ex),cols=zs.map(z=>ccSec(z,ccLo(z))),rows=[];for(let j=0;j<cols[0].length;j++)rows.push(cols.map(c=>c[j]));
  const cabHole=(j,i)=>{const a=rows[j][i],b=rows[j+1][i],c=rows[j][i+1],d=rows[j+1][i+1],z=(a[2]+c[2])/2;if(z<-1.78||z>.6)return false;
    const wb=ccX(z,ccH(z)-.045)-.035;return[a,b,c,d].every(q=>Math.abs(q[0])<wb&&q[1]>ccH(z)-.08)};
  add(ccGrid(rows,false,cabHole),mCar);
  for(const z of[CC.zF,CC.zR]){const s=ccSec(z,CC.sill),sh=new THREE.Shape();sh.moveTo(s[0][0],s[0][1]);for(const q of s.slice(1))sh.lineTo(q[0],q[1]);const g=new THREE.ShapeGeometry(sh,4);g.translate(0,0,z);add(g,mCar)}
  // under tray, sill skirts, wheel wells, rolled arch lips
  add(sbox(1.66,.08,4.3,.03,{px:1,nx:1,pz:1,nz:1}),mCarWell,0,.27,0);
  for(const s of[1,-1]){const pts=[];for(const z of ccZs(-.95,.96,.1))pts.push([s*(ccX(z,.33)-.005),.315,z]);add(ccTube(pts,.035,24),mCarbon)}
  for(const ac of[1.45,-1.45])for(const s of[1,-1]){add(new THREE.CylinderGeometry(CC_AR-.004,CC_AR-.004,.44,40,1,true,-.26,PI+.52),mCarWell,s*(ccA(ac)-.225),CC_AC,ac,0,0,PI/2);add(new THREE.CircleGeometry(CC_AR,40,-.26,PI+.52),mCarWell,s*(ccA(ac)-.44),CC_AC,ac,0,PI/2,0);
  }
  // soft contact shadow that travels with the car
  // --- glasshouse, glass, cabin behind it ---
  CCR='gh';
  {const WIN=[[.12,.62,.155*PI,.845*PI],[-1.7,-1.02,.155*PI,.845*PI],[-.48,.48,.012*PI,.14*PI],[-.48,.48,.86*PI,.988*PI],[-1.34,-.56,.012*PI,.13*PI],[-1.34,-.56,.87*PI,.988*PI]];
    const zz=ccZs(-1.8,.62,.025),N=44,R=[];for(let j=0;j<=N;j++){const th=j/N*PI;R.push(zz.map(z=>ccGh(z,th)))}
    add(ccGrid(R,true,(j,i)=>{const th=(j+.5)/N*PI,z=(zz[i]+zz[i+1])/2;return WIN.some(w=>z>w[0]+.01&&z<w[1]-.01&&th>w[2]+.01&&th<w[3]-.01)}),mCar);
    {const R2=[];for(let j=0;j<=N;j++){const th=j/N*PI;R2.push(zz.map(z=>ccGh(z,th,-.022)))}
      add(ccGrid(R2,false,(j,i)=>{const th=(j+.5)/N*PI,z=(zz[i]+zz[i+1])/2;return WIN.some(w=>z>w[0]-.02&&z<w[1]+.02&&th>w[2]-.03&&th<w[3]+.03)}),mCarCab)}
    const glass=(z0,z1,t0,t1)=>{const z2=ccZs(z0,z1,.025),M=14,G=[];for(let j=0;j<=M;j++){const th=t0+(t1-t0)*j/M;G.push(z2.map(z=>ccGh(z,th,.006)))}const m=add(ccGrid(G,true),mCarGlass);m.castShadow=false;return m};
    glass(.12,.62,.155*PI,.845*PI);glass(-1.7,-1.02,.155*PI,.845*PI);
    for(const [t0,t1] of[[.012*PI,.14*PI],[.86*PI,.988*PI]]){glass(-.48,.48,t0,t1);glass(-1.34,-.56,t0<.5?t0:t0+.01*PI,t0<.5?t1-.01*PI:t1)}
    for(const s of[1,-1]){const pts=[];for(const z of ccZs(-1.15,.5,.05))pts.push(ccGh(z,s>0?.147*PI:.853*PI,.009));add(ccTube(pts,.007,48),mCarChrome)}
    // cabin: seats, dash, steering wheel, rear shelf (seen through the glass)
    CCR='in';
    // tub: carpet floor, door cards with arm rests, rear bulkhead
    add(new THREE.PlaneGeometry(1.5,1.9),mCarCab,0,.62,-.35,-PI/2);
    for(const s of[1,-1]){const zz2=ccZs(-.98,.75,.05),R=[];for(let k=0;k<=6;k++){const y=.62+(ccH(-.3)-.03-.62)*k/6;R.push(zz2.map(z=>[s*(ccX(z,Math.min(y,ccH(z)-.03))-.035),Math.min(y,ccH(z)-.03),z]))}add(ccGrid(R,s<0),mCarCab);
      add(sbox(.06,.05,.6,.02,A6),mCarSeat,s*(ccX(-.3,.82)-.07),.82,-.25);add(sbox(.012,.02,.1,.006,A6),mCarChrome,s*(ccX(-.1,.9)-.04),.9,-.02)}
    add(new THREE.PlaneGeometry(1.3,.3),mCarCab,0,.79,-1.2);
    add(new THREE.PlaneGeometry(1.36,.24),mCarCab,0,.75,.64);add(new THREE.PlaneGeometry(1.5,.6),mCarCab,0,.63,.35,-PI/2);
    // bucket seats: curved backs with bolsters and a head rest, cushion with side bolsters
    const seatBack=(()=>{const R=[];for(let j=0;j<=10;j++){const v=j/10,y=v*.4,w=.21-.03*v;const row=[];for(let i=0;i<=12;i++){const u=i/12*2-1,x=u*w,b=Math.pow(Math.abs(u),3)*.06;row.push([x,y,-.05*Math.cos(u*PI/2)+b+.0])}R.push(row)}
      const g=ccGrid(R,false);return g})();
    for(const s of[1,-1]){const sx=s*.36;
      add(seatBack,mAlcan,sx,.7,-.62,-.22);add(sbox(.012,.3,.01,.005,A6),mAmbR,sx,.88,-.632,-.22);
      add(sbox(.4,.06,.12,.04,A6),mCarSeat,sx,.71,-.65,-.22);
      for(const e of[1,-1])add(sbox(.07,.34,.12,.035,A6),mCarSeat,sx+e*.19,.88,-.68,-.22);
      add(sbox(.22,.13,.07,.035,A6),mCarSeat,sx,1.13,-.73,-.22);add(sbox(.4,.09,.46,.045,A6),mCarSeat,sx,.68,-.38);
      for(const e of[1,-1])add(sbox(.07,.06,.44,.03,A6),mCarSeat,sx+e*.18,.73,-.38)}
    // floating centre console: piano-black spine with a glowing touch pad and a crystal drive selector
    add(sbox(.2,.05,.95,.025,A6),mPiano,0,.8,-.1);add(sbox(.06,.16,.7,.02,A6),mPiano,0,.7,-.2);
    add(new THREE.PlaneGeometry(.16,.16),mPad,0,.827,.12,-PI/2);
    add(new THREE.OctahedronGeometry(.035,0),mCarLens,0,.86,-.08);add(new THREE.TorusGeometry(.04,.004,6,24),mAmb,0,.828,-.08,PI/2);
    for(const e of[1,-1])add(sbox(.005,.005,.9,.002,A6),mAmb,e*.101,.79,-.1);
    // wrap-around dash: thin carbon upper, piano-black fascia, full-width curved display, ambient light strip
    {const zz3=ccZs(.14,.66,.04),R=[];for(let k=0;k<=12;k++){const x=-.76+1.52*k/12;R.push(zz3.map(z=>[x*Math.min(1,(ccX(z,.95)-.03)/.76),Math.min(1.0,ccH(z)-.015)-.02*Math.pow(Math.abs(x)/.76,4),z]))}add(ccGrid(R,true),mCarbon)}
    add(sbox(1.46,.12,.1,.03,A6),mPiano,0,.84,.17);
    {const nx=40,ny=4,P=[],U=[],I=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,x=(u-.5)*1.3,z=.122-.09*Math.pow(2*u-1,2);P.push(x,.89+v*.1,z+v*.02);U.push(1-u,v)}
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1;I.push(a,b,c,a,c,d)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();add(g,mScreen)}
    {const pts=[];for(let k=0;k<=24;k++){const u=k/24;pts.push([(u-.5)*1.46,.79,.118-.02*Math.pow(2*u-1,2)])}add(ccTube(pts,.004,40,5),mAmb)}
    for(const s of[1,-1]){const pts=[];for(const z of ccZs(-1.1,.45,.1))pts.push([s*(ccX(z,.9)-.045),.9,z]);add(ccTube(pts,.004,30,5),mAmb)}
    // head-up display projected on the windscreen
    {const h=add(new THREE.PlaneGeometry(.34,.07),mHud,.36,1.08,.26,-.9,PI,0);h.renderOrder=3}
    // yoke steering: open top, carbon grips, glowing hub screen
    {const sw=new THREE.Group();sw.position.set(.36,.92,.03);sw.rotation.x=-.35;C.add(sw);
      mk(ccTube([[-.16,.05,0],[-.165,-.02,0],[-.12,-.085,0],[0,-.095,0],[.12,-.085,0],[.165,-.02,0],[.16,.05,0]],.019,40,10),mCarbon,sw,0,0,0);
      for(const e of[1,-1])mk(new THREE.CylinderGeometry(.022,.022,.12,12),mCarSeat,sw,e*.162,.0,0);
      mk(sbox(.2,.022,.02,.01,A6),mPiano,sw,0,-.01,0);mk(new THREE.CylinderGeometry(.05,.05,.02,28),mPiano,sw,0,0,0,PI/2);mk(new THREE.CircleGeometry(.042,28),mPad,sw,0,0,-.011,0,PI,0);
      mk(new THREE.TorusGeometry(.05,.003,6,28),mAmb,sw,0,0,-.011);
      mk(new THREE.CylinderGeometry(.025,.03,.2,10),mPiano,sw,0,0,.1,PI/2)}
    // rear parcel shelf
    add(new THREE.BoxGeometry(1.4,.02,.8),mCarCab,0,.955,-1.4)}
  CCR='body';
  // --- bonnet: shut lines and a recessed vent between the crests ---
  for(const s of[1,-1]){const pts=[];for(const z of ccZs(.66,2.1,.06))pts.push([s*.79,ccY(z,s*.79)+.002,z]);add(ccTube(pts,.004,30,5),mCarTrim)}
  {const pts=[];for(let k=0;k<=16;k++){const x=-.79+1.58*k/16;pts.push([x,ccY(.66,x)+.003,.66])}add(ccTube(pts,.004,20,5),mCarTrim)}
  for(let k=0;k<5;k++){const z=1.15+k*.07;add(sbox(.36,.012,.035,.005,A6),mCarBlack,0,ccY(z,0)+.002,z)}
  // --- nose: full-width black grille band, four projector lamps, LED strips, splitter ---
  {const zf=CC.zF+.004;
    add(sbox(1.5,.17,.05,.03,{px:1,nx:1,py:1,ny:1,pz:1}),mCarBlack,0,.665,zf-.01);
    add(new THREE.PlaneGeometry(.66,.11),mCarGrille,0,.665,zf+.017);
    for(const s of[1,-1]){for(const x of[.5,.65]){add(new THREE.TorusGeometry(.058,.01,8,28),mCarChrome,s*x,.665,zf+.02);add(new THREE.CircleGeometry(.055,28),mCarChrome,s*x,.665,zf+.012);
        add(new THREE.CircleGeometry(.024,20),mLight,s*x,.665,zf+.016);add(new THREE.SphereGeometry(.055,20,10,0,PI*2,0,PI/2),mCarLens,s*x,.665,zf+.012,PI/2);glow(C,s*x,.665,zf+.07,.3,0xe2f0ff,.45)}
      add(sbox(.26,.014,.02,.006,A6),mCarDRL,s*.575,.6,zf+.02);for(const x of[.5,.65])add(new THREE.TorusGeometry(.05,.0045,6,32),mCarDRL,s*x,.665,zf+.03)}
    add(new THREE.CircleGeometry(.03,6),mCarChrome,0,.665,zf+.02);
    add(sbox(1.3,.1,.05,.02,{px:1,nx:1,py:1,ny:1,pz:1}),mCarBlack,0,.43,zf-.005);
    add(new THREE.PlaneGeometry(1.2,.06),mCarGrille,0,.43,zf+.022);
    add(sbox(1.62,.025,.16,.01,A6),mCarbon,0,.315,zf-.03);add(new THREE.BoxGeometry(.36,.1,.01),mPlate,0,.53,zf+.008)}
  // --- tail: full-width light bar, lamp ends, diffuser with quad exhausts ---
  {const zr=CC.zR-.004;
    add(sbox(1.56,.07,.04,.02,{px:1,nx:1,py:1,ny:1,nz:1}),mCarBlack,0,.8,zr+.005);add(sbox(1.5,.025,.02,.008,A6),mCarTail,0,.8,zr-.016);
    for(const s of[1,-1]){add(sbox(.26,.085,.02,.01,A6),mPiano,s*.64,.8,zr-.012);for(let k=0;k<6;k++)add(sbox(.03,.06,.01,.004,A6),mCarTail,s*(.53+k*.044),.8,zr-.024);
      add(sbox(.26,.085,.03,.012,A6),mCarLens,s*.64,.8,zr-.03)}
    add(new THREE.BoxGeometry(.36,.1,.01),mPlate,0,.6,zr-.005);
    add(sbox(1.4,.16,.12,.03,{px:1,nx:1,py:1,ny:1,nz:1}),mCarbon,0,.36,zr+.03);
    for(let k=-3;k<=3;k++)add(new THREE.BoxGeometry(.012,.14,.16),mCarbon,k*.12,.35,zr+.01);
    for(const s of[1,-1])for(const x of[.42,.54]){add(new THREE.CylinderGeometry(.042,.042,.2,20,1,true),mCarChrome,s*x,.36,zr-.02,PI/2);add(new THREE.TorusGeometry(.042,.006,6,20),mCarChrome,s*x,.36,zr-.12);add(new THREE.CircleGeometry(.04,16),mCarTrim,s*x,.36,zr+.02,0,PI,0)}}
  // --- sides: door shut lines, flush handles, mirrors, wing gills ---
  for(const s of[1,-1]){
    for(const z of[.48,-.52]){const pts=[];for(let k=0;k<=14;k++){const y=.34+(ccH(z)-.08-.34)*k/14;pts.push([s*(ccX(z,y)+.0015),y,z])}add(ccTube(pts,.004,14,5),mCarTrim)}
    add(sbox(.015,.025,.14,.008,A6),mCarChrome,s*(ccX(-.36,.84)+.004),.84,-.36);
    {const z=.4,y=ccH(.4)+.03,x=ccX(z,ccH(z)-.06)-.03;add(ccTube([[s*(x-.04),y-.03,z],[s*(x+.03),y,z],[s*(x+.06),y+.01,z]],.012,6),mCarBlack);
      add(sbox(.13,.075,.07,.03,A6),mCar,s*(x+.11),y+.02,z);add(new THREE.PlaneGeometry(.11,.06),mCarChrome,s*(x+.11),y+.02,z-.037,0,PI,0)}
    for(let k=0;k<3;k++){const z=.84+k*.07;add(sbox(.012,.12,.035,.005,A6),mCarBlack,s*(ccX(z,.66)+.002),.66,z)}}
  // --- wheels: black treaded tyres, one-piece cast 10-spoke alloy with a polished lip, dark discs, red calipers ---
  // tyre: real tread geometry (directional lateral blocks, two circumferential grooves and a centre rib) cut into a dense lathe
  const tyre=(()=>{const P=[[.29,-.096],[.305,-.104],[.34,-.112],[.375,-.114],[.395,-.108],[.408,-.1]];for(let k=0;k<=24;k++){const y=-.096+.192*k/24;P.push([.426-1.1*y*y,y])}
    for(const q of[[.408,.1],[.395,.108],[.375,.114],[.34,.112],[.305,.104],[.29,.096]])P.push(q);
    const g=new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(q[0],q[1])),384),pa=g.attributes.position;
    for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),r=Math.hypot(x,z);if(r<.414||Math.abs(y)>.094)continue;
      const u=Math.atan2(x,z)/(2*PI)*72+Math.abs(y)*6,fr=u-Math.floor(u),ay=Math.abs(y);let d=0;
      if(fr<.2&&ay>.012)d=.009;if(Math.abs(ay-.042)<.007)d=.011;if(ay<.004)d=.006;if(d){const k=(r-d)/r;pa.setX(i,x*k);pa.setZ(i,z*k)}}
    g.computeVertexNormals();return g})();
  const sideRing=new THREE.TorusGeometry(.355,.0045,6,96);
  const faceG=(()=>{const sh=new THREE.Shape();sh.absarc(0,0,.292,0,PI*2,false);
    for(let i=0;i<10;i++){const a=(i+.5)*PI/5,g=r=>PI/10-.024/r,h=new THREE.Path(),r0=.108,r1=.262,n=8;
      for(let k=0;k<=n;k++){const t=a-g(r1)+2*g(r1)*k/n;k?h.lineTo(Math.cos(t)*r1,Math.sin(t)*r1):h.moveTo(Math.cos(t)*r1,Math.sin(t)*r1)}
      for(let k=0;k<=n;k++){const t=a+g(r0)-2*g(r0)*k/n;h.lineTo(Math.cos(t)*r0,Math.sin(t)*r0)}h.closePath();sh.holes.push(h)}
    const g=new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:3,curveSegments:96});g.translate(0,0,-.01);g.rotateY(PI/2);
    // concave dish: the spokes sweep out from the lip to the hub
    const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const r=Math.hypot(pa.getY(i),pa.getZ(i));pa.setX(i,pa.getX(i)+.034*Math.pow(Math.max(0,1-r/.29),1.3))}
    g.computeVertexNormals();return g})();
  const lipG=new THREE.LatheGeometry([[.284,-.012],[.3,-.012],[.307,-.004],[.307,.004],[.3,.012],[.284,.012]].map(q=>new THREE.Vector2(q[0],q[1])),64);
  // satin silver styled-steel look (classic muscle-car wheel): brushed silver face, polished chrome trim ring and cap, graphite recesses
  const mAlloy=ccMat({color:0xaeb3ba,metalness:1,roughness:.32,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:1.2});
  const mWRec=ccMat({color:0x2a2d32,metalness:.7,roughness:.5,envMapIntensity:.6});
  const mBarrel=ccMat({color:0x3a3d42,metalness:.85,roughness:.42,side:THREE.DoubleSide,envMapIntensity:.6});
  const mDisc=ccMat({color:0x4b4e54,metalness:1,roughness:.42,envMapIntensity:.6});
  const WS=CC_WS;
  for(const W of wheels){const sp0=W.w.sp,st=W.w.st;while(sp0.children.length)sp0.remove(sp0.children[0]);const sp=new THREE.Group();sp.scale.setScalar(WS);sp0.add(sp);
    const wp=parts.find(p=>p.g===W.w.g);if(wp)wp.carM.elements[13]-=.426*(1-WS);const f=wp?Math.sign(new THREE.Vector3().setFromMatrixPosition(wp.carM).x)||1:1;
    mk(tyre,mCarTyre,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.29,.29,.19,48,1,true),mBarrel,sp,0,0,0,0,0,PI/2);
    mk(new THREE.CircleGeometry(.29,48),mBarrel,sp,-f*.05,0,0,0,-f*PI/2,0);
    mk(new THREE.CylinderGeometry(.24,.24,.022,40),mDisc,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.11,.11,.03,24),mBarrel,sp,0,0,0,0,0,PI/2);
    for(const k of[1,-1])mk(sideRing,mCarTyre,sp,k*.112,0,0,0,PI/2,0);
    // inner wheel: rolled inner rim lip, barrel bead rings, recessed graphite backing behind the spokes, chrome trim ring with a slotted inner band
    mk(lipG,mAlloy,sp,-f*.09,0,0,0,0,PI/2);for(const x of[-.05,.04])mk(new THREE.TorusGeometry(.291,.004,6,64),mAlloy,sp,x,0,0,0,PI/2,0);
    mk(new THREE.RingGeometry(.11,.285,64),mWRec,sp,f*.045,0,0,0,f*PI/2,0);
    mk(new THREE.TorusGeometry(.278,.009,8,72),mCarChrome,sp,f*.088,0,0,0,PI/2,0);
    for(let k=0;k<20;k++){const a=(k+.5)*PI/10;mk(new THREE.BoxGeometry(.006,.018,.032),mCarBlack,sp,f*.084,Math.cos(a)*.252,Math.sin(a)*.252,a,0,0)}
    // drilled brake disc face and hat
    for(let k=0;k<24;k++){const a=k*2*PI/24,rr=.165+(k%2)*.035;mk(new THREE.CylinderGeometry(.007,.007,.026,8),mCarBlack,sp,0,Math.cos(a)*rr,Math.sin(a)*rr,0,0,PI/2)}
    mk(new THREE.CylinderGeometry(.13,.13,.05,32),mDisc,sp,f*.01,0,0,0,0,PI/2);
    const fx=f*.074;{const fm=mk(faceG,mAlloy,sp,fx,0,0);if(f<0)fm.rotation.y=PI}mk(lipG,mCarChrome,sp,f*.09,0,0,0,0,PI/2);
    mk(new THREE.CylinderGeometry(.07,.085,.03,32),mAlloy,sp,fx+f*.046,0,0,0,0,f*PI/2);{const cap=mk(new THREE.SphereGeometry(.06,32,12,0,PI*2,0,PI/2),mCarChrome,sp,fx+f*.06,0,0,0,0,-f*PI/2);cap.scale.set(1,.45,1)}mk(new THREE.CylinderGeometry(.02,.02,.012,24),mCarBlack,sp,fx+f*.09,0,0,0,0,PI/2);
    for(let k=0;k<5;k++){const a=k*2*PI/5;mk(new THREE.CylinderGeometry(.01,.01,.024,6),mCarChrome,sp,fx+f*.062,Math.cos(a)*.056,Math.sin(a)*.056,0,0,PI/2)}
    // calipers stay put while the wheel spins
    const cal=mk(sbox(.06,.1,.2,.03,A6),mCarCal,st,0,.19*WS,-.1*WS);cal.scale.setScalar(WS);cal.rotation.x=.45}
  // ---- cut the finished car into the original transforming panels (same split as the first robot) ----
  // parts order (08-robot-model): nose, floorF, cabin, rearWin, floorM, then R/L: hood, fender, wheelF, door, window, quarter, trunk, floorR, wheelR, tail
  const wg=new Set(wheels.map(w=>w.w.g));for(const p of parts)if(!wg.has(p.g)){const g=p.g;while(g.children.length)g.remove(g.children[0])}
  // the nose is cut down the middle: its left half becomes an extra part (last index), so the bumper can open into a V chest
  {const n=parts[0],g=new THREE.Group();g.matrixAutoUpdate=false;n.g.parent.add(g);
    parts.push({g,bone:n.bone,w0:n.w0,w1:n.w1,carM:n.carM.clone(),pR:n.pR.clone(),qR:n.qR.clone(),sR:n.sR.clone(),pC:new V3(),qC:new Q4(),sC:new V3(),bump:n.bump&&n.bump.clone()})}
  const NL=parts.length-1;
  const PIX={nose:0,floorF:1,cabin:2,rearWin:3,floorM:4},SIDE=['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'];
  const idx=n=>{if(n==='noseL')return NL;if(n in PIX)return PIX[n];const b=n.slice(0,-1);return 5+(n.endsWith('L')?10:0)+SIDE.indexOf(b)};
  const cls=(x,y,z,r,mat)=>{const f=x>=0?'R':'L';
    if(mat===mCarWell&&y>.3)return z>0?'floorF':'floorM';
    if(r==='in')return'floorM';
    // cockpit hardware left untagged (yoke, console) stays with the interior, never on a door
    if(r==='body'&&y>.32&&z<.62&&z>-1.75&&Math.abs(x)<ccA(z)-.24&&y<CC_RL(z)-.05)return'floorM';
    if(r==='gh'){const side=Math.abs(x)>.5&&y<CC_RL(z)-.07;
      if(side){if(z>=-.52)return z>.5?'trunk'+f:'window'+f;return'quarter'+f}
      return z>.1?'trunk'+f:z>-.6?'cabin':'rearWin'}
    if(y<.3){if(z>.48)return'floorF';if(z>-1.0)return'floorM';return'floorR'+f}
    if(z>1.96)return x>=0?'nose':'noseL';if(z<-1.96)return'tail'+f;
    const u=Math.abs(x)/Math.max(.3,ccA(z)),top=u<.8&&y>.78;
    if(z>=.48)return top?'hood'+f:'fender'+f;
    if(z>=-.52)return'door'+f;
    return top&&z<-1.02?'tail'+f:'quarter'+f};
  C.updateMatrixWorld(true);const Ci=new THREE.Matrix4().copy(C.matrixWorld).invert(),M=new THREE.Matrix4(),NM3=new THREE.Matrix3(),acc=new Map(),v=new V3(),nv=new V3();
  const tagOf=o=>{while(o&&o!==C){if(o.userData.cr)return o.userData.cr;o=o.parent}return'body'};const extras=[];
  C.traverse(o=>{if(o===C)return;if(o.isSprite){extras.push(o);return}if(!o.isMesh)return;
    M.multiplyMatrices(Ci,o.matrixWorld);NM3.getNormalMatrix(M);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,r=tagOf(o);
    // big faces (under tray, long trims) are subdivided first so every piece lands on the right panel
    const put=(q,d)=>{const e=Math.max(q[0].p.distanceTo(q[1].p),q[1].p.distanceTo(q[2].p),q[2].p.distanceTo(q[0].p));
      // triangles straddling a panel border are split much finer, so panel edges come out clean instead of saw-toothed
      const cut=e>.22&&d<7||e>.03&&d<11&&(()=>{const c0=cls(q[0].p.x,q[0].p.y,q[0].p.z,r,o.material);return cls(q[1].p.x,q[1].p.y,q[1].p.z,r,o.material)!==c0||cls(q[2].p.x,q[2].p.y,q[2].p.z,r,o.material)!==c0})();
      if(cut){const m=(a,b)=>({p:a.p.clone().add(b.p).multiplyScalar(.5),n:a.n.clone().add(b.n).normalize(),u:[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2]}),ab=m(q[0],q[1]),bc=m(q[1],q[2]),ca=m(q[2],q[0]);
        put([q[0],ab,ca],d+1);put([ab,q[1],bc],d+1);put([ca,bc,q[2]],d+1);put([ab,bc,ca],d+1);return}
      const reg=cls((q[0].p.x+q[1].p.x+q[2].p.x)/3,(q[0].p.y+q[1].p.y+q[2].p.y)/3,(q[0].p.z+q[1].p.z+q[2].p.z)/3,r,o.material);if(!acc.has(reg))acc.set(reg,new Map());const bm=acc.get(reg);if(!bm.has(o.material))bm.set(o.material,{p:[],n:[],u:[]});const B=bm.get(o.material);
      for(const w of q){B.p.push(w.p.x,w.p.y,w.p.z);B.n.push(w.n.x,w.n.y,w.n.z);B.u.push(w.u[0],w.u[1])}};
    for(let t=0;t<P.count;t+=3){const q=[];for(let k=0;k<3;k++){const pp=new V3().fromBufferAttribute(P,t+k).applyMatrix4(M),nn=N?new V3().fromBufferAttribute(N,t+k).applyMatrix3(NM3).normalize():new V3(0,1,0);q.push({p:pp,n:nn,u:U?[U.getX(t+k),U.getY(t+k)]:[0,0]})}put(q,0)}});
  for(const [reg,bm] of acc){const p=parts[idx(reg)];if(!p)continue;const e=p.carM.elements,ox=e[12],oy=e[13],oz=e[14];
    for(const [mat,B] of bm){const bg=new THREE.BufferGeometry();const Pp=new Float32Array(B.p);for(let i=0;i<Pp.length;i+=3){Pp[i]-=ox;Pp[i+1]-=oy;Pp[i+2]-=oz}
      bg.setAttribute('position',new THREE.BufferAttribute(Pp,3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(B.n),3));bg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(B.u),2));bg.computeBoundingSphere();
      const m=new THREE.Mesh(bg,mat);m.castShadow=!mat.transparent;m.receiveShadow=true;if(mat.transparent)m.renderOrder=2;p.g.add(m)}}
  for(const o of extras){o.updateMatrixWorld();const w=new V3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(Ci),p=parts[idx(cls(w.x,w.y,w.z,'body'))],e=p.carM.elements;o.parent.remove(o);o.position.set(w.x-e[12],w.y-e[13],w.z-e[14]);p.g.add(o)}
  // the rear window lies flush on the roof panel in robot mode: its paint wins depth ties against the roof, so the two never z-fight
  parts[PIX.rearWin].g.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.polygonOffset){const m=o.material.clone();m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-6;o.material=m}});
  // robot mode: limb panels are re-cut into clean pieces (door -> long strip on the forearm, no mirror; rear quarter trimmed on the shin).
  // The car-mode panel is kept untouched and hidden in robot mode; the cut copy shows only in robot mode, with real panel thickness at every cut.
  if(bn){const rob=root.userData.rob||(root.userData.rob=[]),car=root.userData.carOnly||(root.userData.carOnly=[]);
    const clipTri=(poly,ax,sg,v,cut)=>{const out=[],d=q=>sg*(q.p[ax]-v);let hit=[];
      for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length],da=d(A),db=d(B);if(da>=0)out.push(A);
        if((da>=0)!==(db>=0)){const t=da/(da-db),L=(x,y)=>x.map((e,k)=>e+(y[k]-e)*t),q={p:L(A.p,B.p),n:L(A.n,B.n),u:L(A.u,B.u)};out.push(q);hit.push(q)}}
      if(hit.length===2){hit.ax=ax;hit.sg=sg;cut.push(hit)}return out};
    // the paint skin gets real thickness: an inner skin offset along -normal and paint-coloured walls along every cut, so a cut piece looks like solid body panel
    const recut=(p,keep,T,skip)=>{const G=new THREE.Group(),CG=new THREE.Group(),meshes=p.g.children.filter(m=>m.isMesh);
      const paint=meshes.reduce((a,m)=>!a||m.geometry.attributes.position.count>a.geometry.attributes.position.count?m:a,null);
      for(const m of meshes){if(m.material===skip){CG.add(m);continue}const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,op=[],on=[],ou=[],segs=[];
        for(let t=0;t<P.count;t+=3){let poly=[0,1,2].map(k=>({p:[P.getX(t+k),P.getY(t+k),P.getZ(t+k)],n:N?[N.getX(t+k),N.getY(t+k),N.getZ(t+k)]:[0,1,0],u:U?[U.getX(t+k),U.getY(t+k)]:[0,0]}));
          for(const [ax,sg,v] of keep){if(poly.length<3)break;poly=clipTri(poly,ax,sg,v,segs)}
          for(let k=1;k+1<poly.length;k++)for(const q of[poly[0],poly[k],poly[k+1]]){op.push(...q.p);on.push(...q.n);ou.push(...q.u)}}
        // thickness always grows into the car body: flip if this skin's normals face inward
        if(m===paint&&op.length){let dn=0;for(let i=0;i<on.length;i+=3)dn+=on[i];if(dn*Math.sign(p.carM.elements[12])<0)T=-T}
        if(m===paint&&op.length){const n0=op.length,off=(i,j)=>op[i+j]-on[i+j]*T;
          // inner skin: same triangles pushed in by T, winding reversed, normals flipped
          for(let i=0;i<n0;i+=9)for(const k of[0,6,3]){const b=i+k;op.push(off(b,0),off(b,1),off(b,2));on.push(-on[b],-on[b+1],-on[b+2]);ou.push(0,0)}
          // walls along the cut lines, facing out of the cut
          for(const H2 of segs){const [A,B]=H2,nl=q=>{const l=Math.hypot(...q.n)||1;return q.n.map(x=>x/l)},na=nl(A),nb=nl(B),a2=A.p.map((x,k)=>x-na[k]*T),b2=B.p.map((x,k)=>x-nb[k]*T);
            const W=[0,0,0];W[H2.ax]=-H2.sg;const u=B.p.map((x,k)=>x-A.p[k]),v=a2.map((x,k)=>x-A.p[k]),cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
            const tri=(cr[0]*W[0]+cr[1]*W[1]+cr[2]*W[2])>0?[A.p,B.p,a2,B.p,b2,a2]:[A.p,a2,B.p,B.p,a2,b2];for(const q of tri){op.push(...q);on.push(...W);ou.push(0,0)}}}
        if(op.length){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(op,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(on,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(ou,2));bg.computeBoundingSphere();
          const c=new THREE.Mesh(bg,m.material);c.castShadow=m.castShadow;c.receiveShadow=true;c.renderOrder=m.renderOrder;G.add(c)}
        CG.add(m)}
      p.g.add(CG);car.push(CG);p.g.add(G);G.visible=false;rob.push(G);return G};
    for(const f of['R','L']){const dp=parts[idx('door'+f)],dG=recut(dp,[[1,1,-.4],[1,-1,.1],[2,1,-.455],[2,-1,.5]],.11,mCarbon);
      // the black carbon sill strip runs the full length of the door strip, exactly as under the door in car mode, with rounded ends
      {const e=dp.carM.elements,sx=f==='R'?1:-1,pts=ccZs(-.455,.48,.1).map(z=>[sx*(ccX(z,.33)-.005)-e[12],.315-e[13],z-e[14]]);
        const tb=new THREE.Mesh(ccTube(pts,.035,24),mCarbon);tb.castShadow=true;dG.add(tb);
        for(const q of[pts[0],pts[pts.length-1]]){const c=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),mCarbon);c.position.set(...q);dG.add(c)}}
      {const wg=parts[idx('window'+f)].g,CG=new THREE.Group();for(const m of[...wg.children])if(m.isMesh)CG.add(m);wg.add(CG);car.push(CG)}
      // shin: the whole rear quarter exactly as on the car (glass, trim, sill strip), with the same thick panel edges as the doors
      {const qp=parts[idx('quarter'+f)],qG=recut(qp,[[1,1,-.355],[1,-1,.28],[2,1,-.565],[2,-1,.865]],.11,mCarbon),e=qp.carM.elements,sx=f==='R'?1:-1,pts=ccZs(-.95,-.525,.08).map(z=>[sx*(ccX(z,.33)-.005)-e[12],.315-e[13],z-e[14]]);
        const tb=new THREE.Mesh(ccTube(pts,.035,24),mCarbon);tb.castShadow=true;qG.add(tb);
        for(const q of[pts[0],pts[pts.length-1]]){const c=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),mCarbon);c.position.set(...q);qG.add(c)}}}}
  // robot mode: an angular grey bracket on the inner side of each back/shoulder wheel: a hub block on the wheel, an arm angled into the back
  if(bn){const rob=root.userData.rob||(root.userData.rob=[]),g=new THREE.Group();bn.chest.add(g);rob.push(g);g.visible=false;
    const mBr=mCar;
    const ad=(geo,x,y,z)=>{const m=new THREE.Mesh(geo,mBr);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
    for(const k of[1,-1]){const wx=k*.68,wy=.92,wz=-.76;
      ad(new THREE.BoxGeometry(.1,.24,.24),wx-k*.14,wy,wz);
      const T=new V3(wx-k*.16,wy,wz),B=new V3(k*.3,wy-.12,-.56),d=T.clone().sub(B),m=ad(new THREE.BoxGeometry(.14,d.length()+.08,.16),(T.x+B.x)/2,(T.y+B.y)/2,(T.z+B.z)/2);
      m.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize())}}
  // robot mode: a second roof-shaped plate (same skin and liner as the roof) hangs below the roof on the back, slightly tucked under it
  if(bn){const rg=parts[PIX.cabin].g,src=rg.children.filter(o=>o.isMesh&&!o.material.transparent),pl=new THREE.Group();
    pl.position.set(0,-.02,-.66);pl.rotation.x=-.1;pl.scale.set(.92,1,.82);rg.add(pl);
    for(const m of src){const c=new THREE.Mesh(m.geometry,m.material);c.position.copy(m.position);c.quaternion.copy(m.quaternion);c.scale.copy(m.scale);c.castShadow=true;c.receiveShadow=true;pl.add(c)}
    (root.userData.rob||(root.userData.rob=[])).push(pl);pl.visible=false}
  // the folded cockpit tucks right inside the pelvis
  parts[PIX.floorM].sR.set(.42,.55,.28);if(bn){const f=parts[PIX.floorF];f.pR.set(0,.4,0);f.sR.set(.36,.3,.24);const m=parts[PIX.floorM];m.pR.set(0,0,.08);m.sR.set(.34,.22,.19)}
  // ---- robot layout sized to this car (same formula: nose chest, bonnet collar, doors back wings, roof backpack, wheel arches on the arms, rear haunches on the legs, tail lamps as feet) ----
  if(bn){const P=n=>parts[idx(n)],E=(p,pos,rot,ord='XYZ')=>{p.pR.set(...pos);p.qR.setFromEuler(new THREE.Euler(rot[0],rot[1],rot[2],ord))},
      basis=(p,pos,X,Z)=>{const x=new V3(...X).normalize(),z=new V3(...Z),y=new V3().crossVectors(z,x).normalize();z.crossVectors(x,y).normalize();const m=new THREE.Matrix4().makeBasis(x,y,z);m.setPosition(...pos);m.decompose(p.pR,p.qR,new V3())};
    // split bumper: each half hinges on the front centre edge, outer end swept back, so the two halves meet in a V crease at the front (seen from above)
    for(const[q,k]of[[P('nose'),1],[parts[NL],-1]]){E(q,[0,.66,.37],[.37,k*.14,0],'ZYX');const pv=new V3(0,-.1,.16);q.pR.add(pv.clone().applyQuaternion(new Q4().setFromEuler(new THREE.Euler(.37,0,0)))).sub(pv.clone().applyQuaternion(q.qR));if(k<0){q.pR.y-=.006;q.pR.z-=.004}}
    // roof folds inward like the mass-production units: roof panel flat on the back, windscreen and rear section hinge in underneath it
    {const c=P('cabin');E(c,[0,.55,-.62],[-PI/2+.12,0,0]);const cM=new THREE.Matrix4().compose(c.pR,c.qR,c.sR),cI=new THREE.Matrix4().copy(c.carM).invert();
      const fold=(p,hz,a)=>{p.bone=c.bone;p.w0=c.w0;p.w1=c.w1;delete p.park;delete p.parkM;const h=new V3(0,CC_RL(hz)-1.1,hz);
        new THREE.Matrix4().copy(cM).multiply(new THREE.Matrix4().makeTranslation(h.x,h.y,h.z)).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(-h.x,-h.y,-h.z)).multiply(cI).multiply(p.carM).decompose(p.pR,p.qR,p.sR)};
      fold(P('rearWin'),-.6,-2.62);fold(P('trunkR'),.1,2.5);fold(P('trunkL'),.1,2.5)}
    const comp=(pos,rot,scl=[1,1,1])=>new THREE.Matrix4().compose(new V3(...pos),new Q4().setFromEuler(new THREE.Euler(...rot)),new V3(...scl));
    for(const s of[1,-1]){const f=s>0?'R':'L';
      // bonnet halves lie flat on the chest top, flush with the bumper
      {const h=P('hood'+f);E(h,[s*.44,1.05,.02],[0,0,0]);h.sR.set(1,1,.42)}
            // front wings come off the arms entirely: they stow edge-on inside the chest block
      {const p=P('fender'+f);p.bone=bn.chest;E(p,[s*.4,.6,-.1],[0,s*PI/2,0]);p.sR.set(.8,.55,.46)}
      // doors are the forearm shields: skin facing out, front edge toward the elbow; the side glass drops inside the door
      {const d=P('door'+f),w=P('window'+f);d.bone=w.bone=bn.el[s];E(d,[s*.38,-.44,-.15],[-PI/2,0,0]);d.sR.set(1,1,1);
        new THREE.Matrix4().compose(d.pR,d.qR,d.sR).multiply(new THREE.Matrix4().makeTranslation(s*.05,-.44,0)).decompose(w.pR,w.qR,w.sR)}
      // rear quarter is the lower leg: tail end up at the knee, arch facing back with the rear wheel sitting in it on the calf
      {const q=P('quarter'+f),w=P('wheelR'+f);q.bone=w.bone=bn.kn[s];const M=comp([s*.4,-.46,-.08],[PI/2,0,0],[1,1,.82]);M.decompose(q.pR,q.qR,q.sR);
        const c=new V3().setFromMatrixPosition(w.carM).sub(new V3().setFromMatrixPosition(q.carM)).applyMatrix4(M);w.pR.copy(c);w.qR.copy(q.qR);w.sR.set(1,1,1)}
      // tail lamps stow inside the chest block, nothing hangs off the backside; the feet are pure robot
      {const t=P('tail'+f);t.bone=bn.chest;E(t,[s*.34,.62,-.08],[0,PI,0]);t.sR.set(.4,.45,.4)}
      {const r=P('floorR'+f);r.pR.y=-.6}
      // back wheels cross over behind the opposite shoulder, so each is turned round to keep its rim facing out
      {const w=P('wheelF'+f);E(w,[s*1.12,.6,-.74],[0,PI,0])}}}
  // robot armour in the car's paint so panels and body read as one machine
  // ===== heroic frame: faceted, layered armour on a dark under-frame. Proportion rules used (mecha / hero figure design):
  // ~8 heads tall, V-taper torso (broad chest + shoulders, narrower waist and hips), crotch at ~54% of height,
  // shin longer than thigh with a flared calf, forearm bigger than the upper arm, big angular shoulder shells,
  // small head sunk between collar plates, 2-3 overlapping plates per limb with gaps, red / graphite / accent ~ 60/30/10.
  if(bn){const mSk=ccMat({color:0x2b2f36,metalness:.85,roughness:.26,clearcoat:.7,clearcoatRoughness:.15}),
      mSkD=ccMat({color:0x111317,metalness:.55,roughness:.4,clearcoat:.3,clearcoatRoughness:.3}),
      mJ=ccMat({color:0x8a9099,metalness:1,roughness:.18});
    const vis=b=>{let g=b.children.find(c=>c.userData&&c.userData.vis);if(!g){g=new THREE.Group();g.userData.vis=1;b.add(g)}return g};
    const wipe=b=>{const g=vis(b);for(const c of[...g.children])g.remove(c);for(const c of[...b.children])if(c.isSprite||c.isMesh)b.remove(c);return g};
    const A=(geo,mat,p,x,y,z,rx,ry,rz,tp)=>{const d=geo.type==='BoxGeometry'?[geo.parameters.width,geo.parameters.height,geo.parameters.depth]:geo.userData&&geo.userData.rb;
      if(d)geo=armorG(d[0],d[1],d[2],Math.min(.022,Math.min(...d)*.2),1,tp?tp[0]:1,tp?tp[1]:1);const m=mk(geo,mat,p,x,y,z,rx,ry,rz);m.userData.hard=1;return m};
    const led=(p,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>mk(new THREE.BoxGeometry(w,h,d),mAmb,p,x,y,z,rx,ry,rz);
    const PX=(p,r,l,x,y,z)=>{A(cylG(r,l,20),mSkD,p,x,y,z,0,0,PI/2);A(cylG(r*.42,l+.05,10),mJ,p,x,y,z,0,0,PI/2)},
      PZ=(p,r,l,x,y,z)=>{A(cylG(r,l,20),mSkD,p,x,y,z,PI/2,0,0);A(cylG(r*.42,l+.05,10),mJ,p,x,y,z,PI/2,0,0)},
      yoke=(p,x,y,z,w,h,d,ax)=>{for(const k of[1,-1])A(rbox(ax==='x'?.05:w,h,ax==='x'?d:.05,.015),mSk,p,x+(ax==='x'?k*w/2:0),y,z+(ax==='z'?k*d/2:0))},
      disc=(p,r,t,x,y,z,rx=0,rz=0)=>{A(cylG(r,t,24),mSk,p,x,y,z,rx,0,rz)};
    // faceted loft: rings [y, width, depth, chamfer, front keel, back keel, z offset, x offset], each an octagon with
    // pointed front / back centres, joined in order and capped; flat-shaded so every facet catches the light
    const lofG=(R)=>{const ring=r=>{const y=r[0],W=r[1]/2,D=r[2]/2,c=Math.min(r[3]??.03,W*.45,D*.45),kf=r[4]||0,kb=r[5]||0,zo=r[6]||0,xo=r[7]||0;
        return[[xo,y,zo+D+kf],[xo-W+c,y,zo+D],[xo-W,y,zo+D-c],[xo-W,y,zo-D+c],[xo-W+c,y,zo-D],[xo,y,zo-D-kb],[xo+W-c,y,zo-D],[xo+W,y,zo-D+c],[xo+W,y,zo+D-c],[xo+W-c,y,zo+D]].map(q=>new V3(...q))};
      const Rs=R.map(ring),P=[],ctr=a=>a.reduce((m,v)=>m.add(v),new V3()).multiplyScalar(1/a.length),
        tri=(a,b,c,o)=>{const n=new V3().subVectors(b,a).cross(new V3().subVectors(c,a)),m=new V3().add(a).add(b).add(c).multiplyScalar(1/3).sub(o);if(n.dot(m)<0)P.push(a,c,b);else P.push(a,b,c)};
      for(let i=0;i<Rs.length-1;i++){const A_=Rs[i],B_=Rs[i+1],o=ctr([...A_,...B_]);for(let k=0;k<10;k++){const k1=(k+1)%10;tri(A_[k],A_[k1],B_[k1],o);tri(A_[k],B_[k1],B_[k],o)}}
      for(const [i,j] of[[0,1],[Rs.length-1,Rs.length-2]]){const C0=ctr(Rs[i]),dir=new V3().subVectors(C0,ctr(Rs[j])),o=C0.clone().sub(dir);for(let k=0;k<10;k++)tri(C0,Rs[i][k],Rs[i][(k+1)%10],o)}
      const g=new THREE.BufferGeometry(),F=new Float32Array(P.length*3);P.forEach((v,i)=>{F[i*3]=v.x;F[i*3+1]=v.y;F[i*3+2]=v.z});
      g.setAttribute('position',new THREE.BufferAttribute(F,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(P.length*2),2));g.computeVertexNormals();return g};
    // same loft run along z (feet): rings [z, width, height, chamfer, top keel, bottom keel, y offset, x offset]
    const lofZ=R=>{const g=lofG(R.map(r=>[-r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[7]]));g.rotateX(-PI/2);return g};
    const L=(rings,mat,p,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>A(lofG(rings),mat,p,x,y,z,rx,ry,rz),LZ=(rings,mat,p,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>A(lofZ(rings),mat,p,x,y,z,rx,ry,rz);
    const LK=-bn.kn[1].position.y,LF=-bn.ft[1].position.y,SHX=bn.sh[1].position.x,SHY=bn.sh[1].position.y,UA=-bn.el[1].position.y,FA=-bn.hand[1].position.y;
    const side=(pts,w)=>polyG(pts.map(q=>[q[0],q[1]]),w,.02);
    // ---- surface detail kit (bolts, grooves, grilles, pistons), merged per host piece and material ----
    const DQ=new Map(),_dm=new THREE.Matrix4(),_de=new THREE.Euler();
    const dd=(host,geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(_dm.compose(new V3(x,y,z),new Q4().setFromEuler(_de.set(rx,ry,rz)),new V3(1,1,1)));
      if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      let m=DQ.get(host);if(!m)DQ.set(host,m=new Map());if(!m.has(mat))m.set(mat,[]);m.get(mat).push(g)};
    const bG=cylG(.024,.026,6),bGs=cylG(.017,.022,6);
    const bolt=()=>{};// clean armour: no exposed bolt heads anywhere on the body
    const bx=(h,mat,w,ht,d,x,y,z,rx=0,ry=0,rz=0)=>dd(h,new THREE.BoxGeometry(w,ht,d),mat,x,y,z,rx,ry,rz);
    const ventZ=(h,w,ht,n,x,y,z)=>{bx(h,mSkD,w,ht,.016,x,y,z);for(let i=0;i<n;i++)bx(h,mJ,w-.04,ht/(n*2.2),.02,x,y-ht/2+ht*(i+.5)/n,z+.008,-.5)};
    const ventX=(h,d,ht,n,x,y,z)=>{const sx=Math.sign(x)||1;bx(h,mSkD,.016,ht,d,x,y,z);for(let i=0;i<n;i++)bx(h,mJ,.02,ht/(n*2.2),d-.04,x+sx*.008,y-ht/2+ht*(i+.5)/n,z,0,0,sx*.5)};
    const piston=(h,x,y0,y1,z,r=.026)=>{const Ln=Math.abs(y0-y1),m=(y0+y1)/2;dd(h,cylG(r,Ln,10),mJ,x,m,z);dd(h,cylG(r*1.8,Ln*.45,10),mSkD,x,Math.max(y0,y1)-Ln*.22,z);
      for(const yy of[y0,y1])dd(h,cylG(r*1.5,.05,10),mSk,x,yy,z,0,0,PI/2)};
    // surface details win depth ties against the plate they sit on (bolts, slats and trims lying flush never z-fight)
    const DOF=new Map(),dOff=m=>{let c=DOF.get(m);if(!c){c=m.clone();c.polygonOffset=true;c.polygonOffsetFactor=-1;c.polygonOffsetUnits=-4;DOF.set(m,c)}return c};
    const flushD=()=>{for(const [host,m] of DQ)for(const [mat,gs] of m){let n=0;for(const g of gs)n+=g.attributes.position.count;
      const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
      for(const g of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.computeBoundingSphere();
      const me=new THREE.Mesh(G,dOff(mat));me.userData.hard=1;me.userData.det=1;me.castShadow=false;me.receiveShadow=true;host.add(me)}DQ.clear()};

    // ---- chest: car-paint shell behind the bumper, V-tapering into a keeled graphite rib block; collar plates frame the head ----
    {const C=wipe(bn.chest);
      {const m=L([[.2,1.0,.58,.06,0,0,-.03],[.36,1.48,.64,.08,0,0,-.02],[.8,1.56,.66,.08,0,0,-.02],[.92,1.34,.56,.07,0,0,-.05]],mCar,C);
        for(const k of[1,-1]){ventX(m,.34,.2,4,k*.79,.56,-.05);bolt(m,k*.79,.74,.16,'x',1);bolt(m,k*.79,.38,.16,'x',1)}}
      {const r=L([[-.08,.84,.48,.05,.05],[.26,1.24,.56,.06,.06]],mSk,C);
        dd(r,polyG([[-.11,.09],[.11,.09],[.06,-.05],[-.06,-.05]],.03,.008),mJ,0,.12,.31);bolt(r,0,.17,.33,'z',1);
        for(const k of[1,-1]){for(let i=0;i<3;i++)bx(r,mSkD,.2,.022,.02,k*(.4+i*.03),.18-i*.055,.29,0,0,k*.1);bolt(r,k*.52,.2,.3)}}
      led(C,.42,.022,.02,-.18,.13,.31,0,0,.24);led(C,.42,.022,.02,.18,.13,.31,0,0,-.24);
      for(const k of[1,-1]){
        // collar plates: angled towers either side of the neck, red outside / graphite inside, silver capping
        {const c=L([[.82,.26,.46,.03,.04,0,-.05,k*.42],[1.1,.18,.36,.03,.03,0,-.09,k*.5]],mCar,C);bx(c,mJ,.18,.022,.34,k*.5,1.105,-.09,0,0,k*-.28);bolt(c,k*.47,.95,.16,'z',1)}
        L([[.82,.08,.38,.02,0,0,-.05,k*.26],[1.0,.06,.3,.02,0,0,-.08,k*.32]],mSk,C);
        A(cylG(.1,.26,16),mJ,C,k*.86,SHY,0,0,0,PI/2);A(cylG(.16,.05,18),mSkD,C,k*.78,SHY,0,0,0,PI/2)}
      {const b=A(rbox(.7,.44,.06,.02),mSkD,C,0,.56,-.34);for(let i=0;i<5;i++)bx(b,mJ,.58,.025,.02,0,-.14+i*.07,-.035,.5)}}
    // ---- neck: short, mostly hidden between the collar plates ----
    {const N=wipe(bn.neck);A(cylG(.15,.3,18),mSkD,N,0,.0,0);for(const y of[-.08,0,.08])A(cylG(.165,.025,18),mSk,N,0,y,0);
      A(cylG(.24,.06,20),mSk,N,0,-.13,0);{const c=L([[-.14,.36,.14,.03,.02],[.1,.26,.1,.02,.02]],mSk,N,0,0,.12);bolt(c,0,-.04,.07,'z',1)}}
    // ---- head: sleek anime-hero helmet (Metal Cardbot / Tobot style): sharp faceted helmet with a pointed brow peak sweeping back
    // to a pointed tail, silver V-fin on the forehead, narrow V-shaped silver face with a centre keel, sharp glowing eyes,
    // red cheek guards pointing forward, swept wing fins at the temples ----
    {const H0=wipe(bn.head),H=new THREE.Group();H.scale.setScalar(1.06);H0.add(H);
      const mFace=ccMat({color:0xa4abb5,metalness:.9,roughness:.22,clearcoat:.6,clearcoatRoughness:.12}),
        mEyeC=new THREE.MeshBasicMaterial({color:0xd8fbff,toneMapped:false});
      // sharp faceted loft: rings [y, front tip z, [w1,z1], [W,z2], [w3,z3], back tip z, x scale] -> 8-point ring, flat shaded
      const hexG=R=>{const Rs=R.map(([y,zf,a,b,c,zb])=>[[0,zf],[a[0],a[1]],[b[0],b[1]],[c[0],c[1]],[0,zb],[-c[0],c[1]],[-b[0],b[1]],[-a[0],a[1]]].map(q=>new V3(q[0],y,q[1]))),
          P=[],ctr=a=>a.reduce((m,v)=>m.add(v),new V3()).multiplyScalar(1/a.length),
          tri=(a,b,c,o)=>{const n=new V3().subVectors(b,a).cross(new V3().subVectors(c,a)),m=new V3().add(a).add(b).add(c).multiplyScalar(1/3).sub(o);if(n.dot(m)<0)P.push(a,c,b);else P.push(a,b,c)};
        for(let i=0;i<Rs.length-1;i++){const A_=Rs[i],B_=Rs[i+1],o=ctr([...A_,...B_]);for(let k=0;k<8;k++){const k1=(k+1)%8;tri(A_[k],A_[k1],B_[k1],o);tri(A_[k],B_[k1],B_[k],o)}}
        for(const [i,j] of[[0,1],[Rs.length-1,Rs.length-2]]){const C0=ctr(Rs[i]),o=C0.clone().sub(new V3().subVectors(C0,ctr(Rs[j])));for(let k=0;k<8;k++)tri(C0,Rs[i][k],Rs[i][(k+1)%8],o)}
        const g=new THREE.BufferGeometry(),F=new Float32Array(P.length*3);P.forEach((v,i)=>{F[i*3]=v.x;F[i*3+1]=v.y;F[i*3+2]=v.z});
        g.setAttribute('position',new THREE.BufferAttribute(F,3));const U=new Float32Array(P.length*2);P.forEach((v,i)=>{U[i*2]=v.x*2;U[i*2+1]=v.y*2});g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeVertexNormals();return g};
      const sm=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=mk(geo,mat,H,x,y,z,rx,ry,rz);m.userData.hard=1;return m};
      const sideP=(pts,w,b=.01)=>polyG(pts,w,b);// (z,y) profile, extruded along x once turned by ry -PI/2
      // smooth superellipse loft: rings [y, width, depth, squareness, z offset, front keel, back keel]
      const supG=(R,n=64)=>{const P=[],U=[],I=[];
        R.forEach(([y,W,D,p=2.6,zo=0,kf=0,kb=0])=>{for(let i=0;i<n;i++){const a=i/n*2*PI,c=Math.cos(a),s=Math.sin(a);
          P.push(Math.sign(c)*Math.pow(Math.abs(c),2/p)*W/2,y,zo+Math.sign(s)*Math.pow(Math.abs(s),2/p)*D/2+kf*Math.pow(Math.max(0,s),6)-kb*Math.pow(Math.max(0,-s),6));U.push(i/n*2,y*2)}});
        for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
        for(const [j,up] of[[0,0],[R.length-1,1]]){const c=P.length/3,o=j*n;let x=0,y=0,z=0;for(let i=0;i<n;i++){x+=P[(o+i)*3];y+=P[(o+i)*3+1];z+=P[(o+i)*3+2]}
          P.push(x/n,y/n,z/n);U.push(.5,.5);for(let i=0;i<n;i++){const a=o+i,b=o+(i+1)%n;if(up)I.push(c,b,a);else I.push(c,a,b)}}
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
      // dark core so nothing shows through the gaps
      sm(rbox(.28,.32,.34,.04),mSkD,0,.22,-.04);
      // helmet: smooth glossy shell, pointed at the brow and drawn out into a tail at the back (racing-helmet line); nape below
      sm(supG([[.33,.4,.44,3,-.05,.06,.04],[.42,.44,.5,3,-.05,.07,.07],[.51,.43,.5,2.8,-.06,.055,.08],[.58,.37,.46,2.6,-.07,.03,.07],[.63,.27,.37,2.4,-.08,.01,.05],[.655,.14,.22,2.2,-.09,0,.02],[.665,.03,.05,2,-.09]]),mCar);
      sm(supG([[.07,.3,.3,3,-.13,0,.02],[.2,.37,.38,3,-.1,0,.02],[.335,.4,.44,3,-.07,0,.02]]),mCar);
      // rear ridge: a low keel from the crown down the back of the helmet
      sm(sideP([[.04,.682],[-.12,.68],[-.25,.648],[-.35,.585],[-.415,.49],[-.41,.39],[-.36,.36],[-.35,.48],[-.3,.57],[-.2,.63],[-.08,.655],[.04,.66]],.06,.012),mCar,0,0,0,0,-PI/2,0);
      // helmet brim: a dark seam ring where the helmet overhangs the back of the head
      sm(supG([[.315,.395,.43,3,-.06,0,.03],[.33,.4,.44,3,-.06,0,.035]],48),mSkD);
      // V brow under the helmet's front edge
      sm(polyG([[-.19,.37],[.19,.37],[.19,.35],[.05,.322],[0,.316],[-.05,.322],[-.19,.35]],.05,.01),mCar,0,0,.2);
      // forehead: red keel plate with a cyan gem, silver V-fin swept back
      sm(sideP([[.235,.35],[.285,.42],[.268,.51],[.225,.575],[.19,.55],[.21,.45],[.2,.35]],.075,.012),mCar,0,0,0,0,-PI/2,0);
      mk(polyG([[0,.028],[.02,0],[0,-.024],[-.02,0]],.016,.004),mAmb,H,0,.43,.285,-.15,0,0);
      {const V=new THREE.Group();V.position.set(0,.395,.272);V.rotation.x=-.4;H.add(V);
        for(const k of[1,-1]){const pts=[[.0,-.005],[.04,.008],[.215,.255],[.2,.262],[.0,.04]].map(q=>[k*q[0],q[1]]);if(k<0)pts.reverse();
          const m=mk(polyG(pts,.022,.005),mFace,V,0,0,0);m.userData.hard=1}}
      // narrow V face: centre keel down the nose and mouth, faceted cheeks, pointed chin
      sm(hexG([[.1,.16,[.02,.15],[.04,.11],[.03,.07],.05],[.2,.205,[.05,.19],[.09,.13],[.08,.06],.04],[.28,.215,[.08,.2],[.12,.14],[.11,.06],.04],[.34,.212,[.085,.2],[.125,.14],[.115,.06],.04]]),mFace);
      sm(polyG([[-.045,.135],[.045,.135],[.03,.09],[-.03,.09]],.06,.008),mCar,0,0,.172);
      // mouth line and two small vents on the jaw facets
      mk(new THREE.BoxGeometry(.014,.06,.01),dOff(mJ),H,0,.19,.206);
      for(const k of[1,-1])for(let i=0;i<2;i++)mk(new THREE.BoxGeometry(.007,.055,.008),dOff(mSkD),H,k*(.045+i*.018),.205,.194-i*.012,0,k*.6,0);
      // eyes: dark socket band under the brow, sharp eyes angled up at the outer end, bright core line, soft glow
      sm(polyG([[-.15,.35],[.15,.35],[.145,.285],[.06,.262],[0,.268],[-.06,.262],[-.145,.285]],.03,.006),mSkD,0,0,.205);
      for(const k of[1,-1]){const pts=[[.022,.3],[.06,.318],[.142,.345],[.135,.31],[.05,.284],[.026,.282]].map(q=>[k*q[0],q[1]]);if(k<0)pts.reverse();
        mk(polyG(pts,.02,.003),mAmb,H,0,0,.218,0,k*.12,0);mk(new THREE.BoxGeometry(.08,.007,.004),mEyeC,H,k*.084,.313,.229,0,k*.12,k*.3);
        if(typeof glow==='function')glow(H,k*.085,.313,.25,.19,0x2fd0ff,.5)}
      for(const k of[1,-1]){
        // cheek guards: red blades from the helmet sides pointing forward and down past the face, silver edge
        sm(sideP([[.2,.345],[.228,.2],[.252,.115],[.2,.105],[.05,.16],[-.1,.25],[-.15,.345]],.045,.01),mCar,k*.163,0,0,0,-PI/2+k*.12,0);
        sm(sideP([[.203,.34],[.231,.2],[.254,.117],[.236,.12],[.214,.2],[.188,.34]],.05,.004),mFace,k*.163,0,0,0,-PI/2+k*.12,0);
        // ear: dark hexagonal side plate with a silver disc and a cyan ring, on the side of the head under the helmet
        sm(sideP([[.06,.25],[.01,.31],[-.09,.31],[-.14,.25],[-.09,.17],[.01,.17]],.04,.01),mSk,k*.178,0,0,0,-PI/2,0);
        sm(cylG(.045,.025,24),mFace,k*.2,.24,-.04,0,0,PI/2);mk(new THREE.TorusGeometry(.05,.005,8,32),mAmb,H,k*.205,.24,-.04,0,PI/2,0);
        // temple: cyan slit light and a swept wing fin
        mk(new THREE.BoxGeometry(.006,.016,.12),mAmb,H,k*.226,.4,-.02,0,0,0);
        sm(sideP([[.08,.36],[.03,.44],[-.27,.6],[-.22,.5],[-.08,.36]],.03,.008),mCar,k*.215,0,0,0,-PI/2,k*-.12);
        sm(sideP([[.03,.44],[-.27,.6],[-.255,.595],[.02,.425]],.036,.004),mFace,k*.215,0,0,0,-PI/2,k*-.12)}}
    // ---- waist: wider than before but still the narrow point of the V: dark core, layered ab plates, red obliques ----
    {const W=wipe(bn.waist);
      {const w=L([[-.02,.74,.44,.05],[.44,.86,.46,.05]],mSkD,W);bolt(w,0,.1,.24,'z',1)}
      {const a1=L([[.04,.5,.08,.02,.02,0,.22],[.2,.54,.08,.02,.02,0,.23]],mSk,W),a2=L([[.24,.58,.08,.02,.02,0,.23],[.42,.64,.08,.02,.02,0,.24]],mSk,W);
        bx(a1,mJ,.36,.014,.014,0,.12,.275);bx(a2,mJ,.4,.014,.014,0,.33,.285);led(W,.02,.12,.02,0,.12,.28)}
      for(const k of[1,-1]){const o=L([[.0,.12,.42,.03,0,0,0,k*.45],[.44,.16,.46,.03,0,0,0,k*.55]],mCar,W);ventX(o,.28,.16,3,k*.56,.24,0)}
      disc(W,.4,.08,0,.0,0);
}
    // ---- pelvis: one-piece T in car paint (belt bar over a keeled crotch stem), hinge housings for the thighs ----
    {const H=wipe(bn.hips);
      {const t=L([[.2,.98,.56,.05],[-.02,.98,.56,.05],[-.1,.4,.52,.04,.04],[-.46,.26,.42,.04,.07]],mCar,H);
        dd(t,polyG([[-.1,.06],[.1,.06],[.13,0],[.1,-.06],[-.1,-.06],[-.13,0]],.03,.008),mJ,0,.09,.29);bolt(t,0,.09,.31,'z',1);
        for(const k of[1,-1]){bolt(t,k*.42,.13,.29);bolt(t,k*.42,.03,.29)}bx(t,mSkD,.2,.012,.02,0,-.3,.3)}
      // red side skirts hide the hip joints; the red T crotch stays in front
      for(const k of[1,-1]){const sk=L([[.08,.1,.6,.03,.03,0,0,k*.7],[-.44,.08,.5,.03,.03,0,-.02,k*.74]],mCar,H,0,0,0,0,0,k*-.06);bolt(sk,k*.78,-.08,.15,'x',1);bolt(sk,k*.78,-.08,-.15,'x',1);bx(sk,mSkD,.016,.3,.016,k*.8,-.2,0);}}
    for(const s of[1,-1]){
      // ---- shoulder: big angular car-paint shell over a graphite block, slim armoured upper arm ----
      {const S=wipe(bn.sh[s]);PZ(S,.12,.46,0,0,0);
        L([[-.3,.4,.5,.05],[.1,.44,.54,.05]],mSk,S,s*.02,0,0);
        {const m=L([[-.24,.5,.6,.05,.05,.04,0,s*.07],[.06,.64,.72,.06,.06,.05,0,s*.09],[.22,.62,.7,.06,.04,.03,0,s*.09],[.32,.44,.52,.05,0,0,0,s*.05]],mCar,S,0,.02,0,0,0,s*-.06);
          bx(m,mJ,.5,.022,.035,s*.08,.22,.36);bx(m,mSkD,.012,.02,.56,s*-.05,.33,0);bx(m,mSkD,.012,.02,.56,s*.18,.33,0);
          ventZ(m,.3,.12,3,s*.08,-.04,.37);bolt(m,s*-.14,.1,.37);bolt(m,s*.3,.1,.37);ventZ(m,.3,.12,3,s*.08,-.02,-.36)}
        // swept fin on the shoulder top: a rising blade that sharpens the silhouette
        L([[.3,.1,.5,.02,.06,0,-.02,s*.24],[.5,.06,.2,.02,.0,.1,-.12,s*.33]],mCar,S,0,0,0,0,0,s*-.06);
        {const u=L([[-.16,.3,.32,.05],[-.66,.28,.3,.05]],mSk,S);bx(u,mSkD,.24,.016,.016,0,-.4,.16);piston(u,0,-.2,-.62,-.18)}
        {const b=L([[-.2,.07,.3,.02,0,0,.02,s*.17],[-.58,.07,.26,.02,0,0,.02,s*.16]],mCar,S);bolt(b,s*.21,-.3,.1,'x',1);bolt(b,s*.21,-.5,.1,'x',1)}}
      // ---- elbow + forearm: double hinge, pointed red elbow cap, chunky gauntlet with layered red top armour ----
      {const E=wipe(bn.el[s]);PX(E,.12,.3,0,.04,0);yoke(E,0,-.02,0,.36,.3,.2,'x');
        L([[.08,.24,.16,.03,0,.06,-.12],[-.16,.28,.2,.03,0,.12,-.14]],mCar,E);
        // gauntlet is a squared block the size of the door: the door shield bolts flat onto its outer face, full length elbow to wrist
        {const g=L([[-.06,.42,.4,.05],[-.18,.5,.48,.05],[-FA+.2,.5,.48,.05],[-FA+.1,.44,.42,.05]],mSk,E);
          ventX(g,.26,.18,3,-s*.25,-.34,-.06);piston(g,-s*.26,-.16,-.6,.1,.022);bx(g,mJ,.5,.03,.52,0,-FA+.09,0);
}
        {const t=L([[-.12,.38,.08,.02,.03,0,.27],[-.42,.44,.08,.02,.04,0,.29],[-FA+.2,.42,.08,.02,.03,0,.28]],mCar,E);
          for(const y of[-.2,-.56])for(const a of[1,-1])bolt(t,a*.14,y,.33,'z',1);bx(t,mSkD,.3,.014,.012,0,-.42,.335)}
        A(rbox(.3,.36,.04,.015),mCarbon,E,0,-.42,-.26)}
      // ---- thigh: tapered graphite core, keeled red front plate with a gap, red hip armour on the outside ----
      {const T=wipe(bn.th[s]);
        {const h=L([[-.12,.5,.54,.06],[.06,.44,.46,.05],[.14,.34,.36,.04]],mSk,T);bx(h,mSkD,.4,.016,.016,0,.0,.235)}
        {const c=L([[-.06,.5,.54,.06],[-.5,.5,.54,.06],[-LK+.2,.42,.46,.05],[-LK+.1,.36,.4,.05]],mSk,T);
          ventX(c,.3,.28,5,s*.255,-.7,-.04);bx(c,mSkD,.016,LK-.5,.016,-s*.25,-LK/2,.1)}
        {const f=L([[-.14,.44,.08,.02,.03,0,.31],[-.62,.44,.08,.02,.04,0,.31],[-LK+.32,.36,.08,.02,.03,0,.27]],mCar,T);
          bx(f,mSkD,.36,.016,.014,0,-.36,.365);for(const a of[1,-1])bolt(f,a*.15,-.24,.36,'z',1);bx(f,mJ,.14,.05,.02,0,-LK+.42,.325)}
        {const o=L([[-.5,.08,.46,.02,0,0,0,s*.31],[.08,.08,.52,.02,0,0,0,s*.29]],mCar,T);for(const z of[.16,-.16])bolt(o,s*.35,-.04,z,'x',1);led(T,.02,.32,.02,s*.355,-.26,0)}}
      // ---- knee: clevis hinge under a big pointed knee cap ----
      {const K=wipe(bn.kn[s]);yoke(K,0,-.06,0,.46,.34,.38,'x');PX(K,.15,.4,0,0,0);
        {const k=L([[.22,.3,.12,.03,.03,0,.27],[.02,.42,.18,.04,.1,0,.29],[-.18,.32,.12,.03,.06,0,.27]],mCar,K);bx(k,mJ,.05,.3,.03,0,.02,.44,-.1);for(const a of[1,-1])bolt(k,a*.15,.08,.37)}}
      // ---- shin: the biggest mass on the leg; calf flares out behind, keeled red shin guard in front, ankle guards ----
      {const K=bn.kn[s],G=vis(K);
        {const c=L([[-.12,.48,.5,.06],[-.5,.6,.68,.07,0,0,-.06],[-.95,.56,.6,.06,0,0,-.04],[-LF+.13,.44,.46,.05]],mSk,G);
          ventX(c,.3,.3,5,-s*.29,-.7,-.04);for(const y of[-.45,-1.0])bolt(c,-s*.29,y,.2,'x');bx(c,mJ,.56,.035,.58,0,-LF+.16,0)}
        {const g=L([[-.2,.42,.1,.02,.06,0,.31],[-.7,.46,.1,.02,.07,0,.33],[-LF+.27,.36,.1,.02,.05,0,.29]],mCar,G);
          bx(g,mSkD,.34,.016,.014,0,-.95,.39);for(const a of[1,-1])bolt(g,a*.15,-.38,.39,'z',1);led(G,.02,.5,.02,s*.2,-.72,.33);led(G,.02,.5,.02,-s*.2,-.72,.33)}
}
      // ---- foot: long faceted foot, dark sole, sloped red toe cap, heel spur ----
      {const F=wipe(bn.ft[s]);yoke(F,0,.03,0,.4,.2,.26,'x');PX(F,.1,.4,0,.04,0);
        {const so=LZ([[-.5,.58,.08,.02,0,0,-.09],[.68,.62,.08,.02,0,0,-.09]],mSkD,F);for(const a of[1,-1])bx(so,mJ,.02,.035,1.0,a*.315,-.09,.1)}
        {const b=LZ([[-.44,.5,.24,.04,0,0,-.01],[.0,.54,.32,.05,.03,0,.03],[.36,.56,.22,.04,.02,0,-.01]],mSk,F);for(const a of[1,-1])bolt(b,a*.275,.0,-.16,'x',1)}
        {const t=LZ([[.3,.6,.2,.04,.02,0,-.02],[.74,.56,.1,.03,0,0,-.06]],mCar,F);for(let i=0;i<3;i++)bx(t,mSkD,.4,.014,.02,0,.06-i*.03,.44+i*.08,-.55)}
        {const h=LZ([[-.62,.36,.1,.03,0,0,-.05],[-.42,.46,.22,.03,0,0,0]],mCar,F);bx(h,mJ,.3,.04,.02,0,-.02,-.635)}
        for(const k of[1,-1])A(rbox(.05,.2,.3,.015),mSk,F,k*.29,.06,-.02);led(F,.4,.02,.02,0,-.04,.75)}}
    flushD()}
  // forearm gun: drop the round side ammo drum so the door shield sits clean against the gauntlet
  if(bn)for(const s of[1,-1])for(const g of bn.el[s].children)if(g.userData&&g.userData.spin)for(const c of[...g.children])if(c.isMesh&&Math.abs(c.position.x)>.1&&c.geometry.type==='CylinderGeometry')g.remove(c);
  // no ball joints left anywhere on the frame: knuckle spheres in the hands become pinned hinge barrels
  if(bn)for(const s of[1,-1])bn.hand[s].traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry'){const r=o.geometry.parameters.radius;o.geometry=cylG(r*.9,r*1.7,16);o.rotation.set(0,0,PI/2)}});
  if(bn){const mR=mRed,mRD=mRedD;bn.hips.parent.traverse(o=>{if(!o.isMesh)return;const sw=new Map([[mR,mCar],[mRD,mCarBlack],[mChrome,mCar],[mGun,mCarbon],[mSil,mCarBlack]]);if(sw.has(o.material))o.material=sw.get(o.material)})}
  root.remove(C);return new THREE.Group()}
