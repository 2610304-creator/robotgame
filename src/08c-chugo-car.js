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
const mCarTyre=ccMat({color:0x080809,metalness:0,roughness:.85,bumpMap:CCT.tread||null,bumpScale:.012,envMapIntensity:.35});
const mCarDisc=ccMat({color:0x8d9198,metalness:1,roughness:.38});
const mCarCal=ccMat({color:0xc4141c,metalness:.2,roughness:.35,clearcoat:1,clearcoatRoughness:.1});
const mCarGrille=ccMat({color:0xffffff,map:CCT.hex||null,metalness:.6,roughness:.4});
const mCarSeat=ccMat({color:0x15161a,metalness:0,roughness:.55,clearcoat:.2,clearcoatRoughness:.45,envMapIntensity:.5});
const mCarCab=ccMat({color:0x141414,metalness:0,roughness:.9,side:THREE.DoubleSide,envMapIntensity:.4});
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
  const tyre=new THREE.LatheGeometry([[.29,-.096],[.305,-.104],[.34,-.112],[.375,-.114],[.403,-.103],[.419,-.08],[.425,-.04],[.426,0],[.425,.04],[.419,.08],[.403,.103],[.375,.114],[.34,.112],[.305,.104],[.29,.096]].map(q=>new THREE.Vector2(q[0],q[1])),64);
  const faceG=(()=>{const sh=new THREE.Shape();sh.absarc(0,0,.292,0,PI*2,false);
    for(let i=0;i<10;i++){const a=(i+.5)*PI/5,g=r=>PI/10-.024/r,h=new THREE.Path(),r0=.108,r1=.262,n=8;
      for(let k=0;k<=n;k++){const t=a-g(r1)+2*g(r1)*k/n;k?h.lineTo(Math.cos(t)*r1,Math.sin(t)*r1):h.moveTo(Math.cos(t)*r1,Math.sin(t)*r1)}
      for(let k=0;k<=n;k++){const t=a+g(r0)-2*g(r0)*k/n;h.lineTo(Math.cos(t)*r0,Math.sin(t)*r0)}h.closePath();sh.holes.push(h)}
    const g=new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:2,curveSegments:48});g.translate(0,0,-.01);g.rotateY(PI/2);g.computeVertexNormals();return g})();
  const lipG=new THREE.LatheGeometry([[.284,-.012],[.3,-.012],[.307,-.004],[.307,.004],[.3,.012],[.284,.012]].map(q=>new THREE.Vector2(q[0],q[1])),64);
  const mAlloy=ccMat({color:0xe6e9ee,metalness:1,roughness:.06,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6});
  const mBarrel=ccMat({color:0x1a1b1e,metalness:.6,roughness:.5,side:THREE.DoubleSide,envMapIntensity:.4});
  const mDisc=ccMat({color:0x4b4e54,metalness:1,roughness:.42,envMapIntensity:.6});
  const WS=CC_WS;
  for(const W of wheels){const sp0=W.w.sp,st=W.w.st;while(sp0.children.length)sp0.remove(sp0.children[0]);const sp=new THREE.Group();sp.scale.setScalar(WS);sp0.add(sp);
    const wp=parts.find(p=>p.g===W.w.g);if(wp)wp.carM.elements[13]-=.426*(1-WS);const f=wp?Math.sign(new THREE.Vector3().setFromMatrixPosition(wp.carM).x)||1:1;
    mk(tyre,mCarTyre,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.29,.29,.19,48,1,true),mBarrel,sp,0,0,0,0,0,PI/2);
    mk(new THREE.CircleGeometry(.29,48),mBarrel,sp,-f*.05,0,0,0,-f*PI/2,0);
    mk(new THREE.CylinderGeometry(.24,.24,.022,40),mDisc,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.11,.11,.03,24),mBarrel,sp,0,0,0,0,0,PI/2);
    const fx=f*.074;mk(faceG,mAlloy,sp,fx,0,0);mk(lipG,mCarChrome,sp,f*.09,0,0,0,0,PI/2);
    mk(new THREE.CylinderGeometry(.07,.085,.03,32),mAlloy,sp,fx+f*.012,0,0,0,0,f*PI/2);mk(new THREE.CylinderGeometry(.04,.04,.012,24),mCarBlack,sp,fx+f*.03,0,0,0,0,PI/2);
    for(let k=0;k<5;k++){const a=k*2*PI/5;mk(new THREE.CylinderGeometry(.01,.01,.024,6),mCarChrome,sp,fx+f*.028,Math.cos(a)*.056,Math.sin(a)*.056,0,0,PI/2)}
    // calipers stay put while the wheel spins
    const cal=mk(sbox(.06,.1,.2,.03,A6),mCarCal,st,0,.19*WS,-.1*WS);cal.scale.setScalar(WS);cal.rotation.x=.45}
  // ---- cut the finished car into the original transforming panels (same split as the first robot) ----
  // parts order (08-robot-model): nose, floorF, cabin, rearWin, floorM, then R/L: hood, fender, wheelF, door, window, quarter, trunk, floorR, wheelR, tail
  const wg=new Set(wheels.map(w=>w.w.g));for(const p of parts)if(!wg.has(p.g)){const g=p.g;while(g.children.length)g.remove(g.children[0])}
  const PIX={nose:0,floorF:1,cabin:2,rearWin:3,floorM:4},SIDE=['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'];
  const idx=n=>{if(n in PIX)return PIX[n];const b=n.slice(0,-1);return 5+(n.endsWith('L')?10:0)+SIDE.indexOf(b)};
  const cls=(x,y,z,r,mat)=>{const f=x>=0?'R':'L';
    if(mat===mCarWell&&y>.3)return z>0?'floorF':'floorM';
    if(r==='in')return'floorM';
    // cockpit hardware left untagged (yoke, console) stays with the interior, never on a door
    if(r==='body'&&y>.32&&z<.62&&z>-1.75&&Math.abs(x)<ccA(z)-.24&&y<CC_RL(z)-.05)return'floorM';
    if(r==='gh'){const side=Math.abs(x)>.5&&y<CC_RL(z)-.07;
      if(side){if(z>=-.52)return z>.5?'trunk'+f:'window'+f;return'quarter'+f}
      return z>.1?'trunk'+f:z>-.6?'cabin':'rearWin'}
    if(y<.3){if(z>.48)return'floorF';if(z>-1.0)return'floorM';return'floorR'+f}
    if(z>1.96)return'nose';if(z<-1.96)return'tail'+f;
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
      if(e>.22&&d<7){const m=(a,b)=>({p:a.p.clone().add(b.p).multiplyScalar(.5),n:a.n.clone().add(b.n).normalize(),u:[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2]}),ab=m(q[0],q[1]),bc=m(q[1],q[2]),ca=m(q[2],q[0]);
        put([q[0],ab,ca],d+1);put([ab,q[1],bc],d+1);put([ca,bc,q[2]],d+1);put([ab,bc,ca],d+1);return}
      const reg=cls((q[0].p.x+q[1].p.x+q[2].p.x)/3,(q[0].p.y+q[1].p.y+q[2].p.y)/3,(q[0].p.z+q[1].p.z+q[2].p.z)/3,r,o.material);if(!acc.has(reg))acc.set(reg,new Map());const bm=acc.get(reg);if(!bm.has(o.material))bm.set(o.material,{p:[],n:[],u:[]});const B=bm.get(o.material);
      for(const w of q){B.p.push(w.p.x,w.p.y,w.p.z);B.n.push(w.n.x,w.n.y,w.n.z);B.u.push(w.u[0],w.u[1])}};
    for(let t=0;t<P.count;t+=3){const q=[];for(let k=0;k<3;k++){const pp=new V3().fromBufferAttribute(P,t+k).applyMatrix4(M),nn=N?new V3().fromBufferAttribute(N,t+k).applyMatrix3(NM3).normalize():new V3(0,1,0);q.push({p:pp,n:nn,u:U?[U.getX(t+k),U.getY(t+k)]:[0,0]})}put(q,0)}});
  for(const [reg,bm] of acc){const p=parts[idx(reg)];if(!p)continue;const e=p.carM.elements,ox=e[12],oy=e[13],oz=e[14];
    for(const [mat,B] of bm){const bg=new THREE.BufferGeometry();const Pp=new Float32Array(B.p);for(let i=0;i<Pp.length;i+=3){Pp[i]-=ox;Pp[i+1]-=oy;Pp[i+2]-=oz}
      bg.setAttribute('position',new THREE.BufferAttribute(Pp,3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(B.n),3));bg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(B.u),2));bg.computeBoundingSphere();
      const m=new THREE.Mesh(bg,mat);m.castShadow=!mat.transparent;m.receiveShadow=true;if(mat.transparent)m.renderOrder=2;p.g.add(m)}}
  for(const o of extras){o.updateMatrixWorld();const w=new V3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(Ci),p=parts[idx(cls(w.x,w.y,w.z,'body'))],e=p.carM.elements;o.parent.remove(o);o.position.set(w.x-e[12],w.y-e[13],w.z-e[14]);p.g.add(o)}
  // the folded cockpit tucks right inside the pelvis
  parts[PIX.floorM].sR.set(.42,.55,.28);if(bn){const f=parts[PIX.floorF];f.pR.set(0,.4,0);f.sR.set(.36,.3,.24);const m=parts[PIX.floorM];m.pR.set(0,0,.08);m.sR.set(.34,.22,.19)}
  // ---- robot layout sized to this car (same formula: nose chest, bonnet collar, doors back wings, roof backpack, wheel arches on the arms, rear haunches on the legs, tail lamps as feet) ----
  if(bn){const P=n=>parts[idx(n)],E=(p,pos,rot,ord='XYZ')=>{p.pR.set(...pos);p.qR.setFromEuler(new THREE.Euler(rot[0],rot[1],rot[2],ord))},
      basis=(p,pos,X,Z)=>{const x=new V3(...X).normalize(),z=new V3(...Z),y=new V3().crossVectors(z,x).normalize();z.crossVectors(x,y).normalize();const m=new THREE.Matrix4().makeBasis(x,y,z);m.setPosition(...pos);m.decompose(p.pR,p.qR,new V3())};
    E(P('nose'),[0,.66,.54],[0,0,0]);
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
      {const p=P('fender'+f);p.bone=bn.chest;E(p,[s*.5,.6,-.12],[0,s*PI/2,0]);p.sR.set(1,.8,.5)}
      // doors are the forearm shields: skin facing out, front edge toward the elbow; the side glass drops inside the door
      {const d=P('door'+f),w=P('window'+f);d.bone=w.bone=bn.el[s];E(d,[s*.43,-.4,-.03],[-PI/2,0,0]);d.sR.set(1,1,.72);
        new THREE.Matrix4().compose(d.pR,d.qR,d.sR).multiply(new THREE.Matrix4().makeTranslation(s*.05,-.44,0)).decompose(w.pR,w.qR,w.sR)}
      // rear quarter is the lower leg: tail end up at the knee, arch facing back with the rear wheel sitting in it on the calf
      {const q=P('quarter'+f),w=P('wheelR'+f);q.bone=w.bone=bn.kn[s];const M=comp([s*.4,-.46,-.08],[PI/2,0,0],[1,1,.82]);M.decompose(q.pR,q.qR,q.sR);
        const c=new V3().setFromMatrixPosition(w.carM).sub(new V3().setFromMatrixPosition(q.carM)).applyMatrix4(M);w.pR.copy(c);w.qR.copy(q.qR);w.sR.set(1,1,1)}
      // tail lamps stow inside the chest block, nothing hangs off the backside; the feet are pure robot
      {const t=P('tail'+f);t.bone=bn.chest;E(t,[s*.4,.56,-.06],[0,PI,0]);t.sR.set(.45,.5,.45)}
      {const r=P('floorR'+f);r.pR.y=-.6}
      {const w=P('wheelF'+f);E(w,[s*1.12,.6,-.74],[0,0,0])}}}
  // robot armour in the car's paint so panels and body read as one machine
  // ===== modern frame: slim graphite exoskeleton with LED seams, replaces the old boxy panelled skeleton =====
  if(bn){const mSk=ccMat({color:0x2b2f36,metalness:.85,roughness:.26,clearcoat:.7,clearcoatRoughness:.15}),
      mSkD=ccMat({color:0x111317,metalness:.55,roughness:.4,clearcoat:.3,clearcoatRoughness:.3}),
      mJ=ccMat({color:0x8a9099,metalness:1,roughness:.18});
    const vis=b=>{let g=b.children.find(c=>c.userData&&c.userData.vis);if(!g){g=new THREE.Group();g.userData.vis=1;b.add(g)}return g};
    const wipe=b=>{const g=vis(b);for(const c of[...g.children])g.remove(c);for(const c of[...b.children])if(c.isSprite||c.isMesh)b.remove(c);return g};
    const A=(geo,mat,p,x,y,z,rx,ry,rz,tp)=>{const d=geo.type==='BoxGeometry'?[geo.parameters.width,geo.parameters.height,geo.parameters.depth]:geo.userData&&geo.userData.rb;
      if(d)geo=armorG(d[0],d[1],d[2],Math.min(.022,Math.min(...d)*.2),1,tp?tp[0]:1,tp?tp[1]:1);const m=mk(geo,mat,p,x,y,z,rx,ry,rz);m.userData.hard=1;return m};
    const led=(p,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>mk(new THREE.BoxGeometry(w,h,d),mAmb,p,x,y,z,rx,ry,rz);
    // joint kit modelled on die-cast transforming toys, built as real hardware: pinned hinge knuckles, clevis yokes, swivel discs
    const PX=(p,r,l,x,y,z)=>{A(cylG(r,l,20),mSkD,p,x,y,z,0,0,PI/2);A(cylG(r*.42,l+.05,10),mJ,p,x,y,z,0,0,PI/2)},   // hinge knuckle on X with pin
      PZ=(p,r,l,x,y,z)=>{A(cylG(r,l,20),mSkD,p,x,y,z,PI/2,0,0);A(cylG(r*.42,l+.05,10),mJ,p,x,y,z,PI/2,0,0)},          // hinge knuckle on Z with pin
      yoke=(p,x,y,z,w,h,d,ax)=>{for(const k of[1,-1])A(rbox(ax==='x'?.05:w,h,ax==='x'?d:.05,.015),mSk,p,x+(ax==='x'?k*w/2:0),y,z+(ax==='z'?k*d/2:0))},
      disc=(p,r,t,x,y,z,rx=0,rz=0)=>{A(cylG(r,t,24),mSk,p,x,y,z,rx,0,rz);for(let k=0;k<8;k++){const a=k/8*PI*2;A(new THREE.BoxGeometry(.03,t+.01,.02),mSkD,p,x+(rz?0:Math.cos(a)*r*.82),y+(rz?Math.cos(a)*r*.82:0),z+Math.sin(a)*r*.82,rx,0,rz)}};
    const LK=-bn.kn[1].position.y,LF=-bn.ft[1].position.y;
    const side=(pts,w)=>polyG(pts.map(q=>[q[0],q[1]]),w,.02);   // side profile [z,y] extruded across x (use with ry=-PI/2)
    // ---- surface detail kit: bolts, panel grooves, vent grilles, pistons. Built as children of the armour piece they sit on
    // (so they follow any later move / hide of that piece) and merged per piece and material to keep draw calls low.
    const DQ=new Map(),_dm=new THREE.Matrix4(),_de=new THREE.Euler();
    const dd=(host,geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(_dm.compose(new V3(x,y,z),new Q4().setFromEuler(_de.set(rx,ry,rz)),new V3(1,1,1)));
      if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      let m=DQ.get(host);if(!m)DQ.set(host,m=new Map());if(!m.has(mat))m.set(mat,[]);m.get(mat).push(g)};
    const bG=cylG(.024,.026,6),bGs=cylG(.017,.022,6);
    const bolt=(h,x,y,z,ax='z',sm)=>dd(h,sm?bGs:bG,mJ,x,y,z,ax==='z'?PI/2:0,0,ax==='x'?PI/2:0);
    const bx=(h,mat,w,ht,d,x,y,z,rx=0,ry=0,rz=0)=>dd(h,new THREE.BoxGeometry(w,ht,d),mat,x,y,z,rx,ry,rz);
    const ventZ=(h,w,ht,n,x,y,z)=>{bx(h,mSkD,w,ht,.016,x,y,z);for(let i=0;i<n;i++)bx(h,mJ,w-.04,ht/(n*2.2),.02,x,y-ht/2+ht*(i+.5)/n,z+.008,-.5)};
    const ventX=(h,d,ht,n,x,y,z)=>{const sx=Math.sign(x)||1;bx(h,mSkD,.016,ht,d,x,y,z);for(let i=0;i<n;i++)bx(h,mJ,.02,ht/(n*2.2),d-.04,x+sx*.008,y-ht/2+ht*(i+.5)/n,z,0,0,sx*.5)};
    const piston=(h,x,y0,y1,z,r=.026)=>{const L=Math.abs(y0-y1),m=(y0+y1)/2;dd(h,cylG(r,L,10),mJ,x,m,z);dd(h,cylG(r*1.8,L*.45,10),mSkD,x,Math.max(y0,y1)-L*.22,z);
      for(const yy of[y0,y1])dd(h,cylG(r*1.5,.05,10),mSk,x,yy,z,0,0,PI/2)};
    const flushD=()=>{for(const [host,m] of DQ)for(const [mat,gs] of m){let n=0;for(const g of gs)n+=g.attributes.position.count;
      const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
      for(const g of gs){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.computeBoundingSphere();
      const me=new THREE.Mesh(G,mat);me.userData.hard=1;me.userData.det=1;me.castShadow=false;me.receiveShadow=true;host.add(me)}DQ.clear()};
    // chest: car-paint shell continuing the bumper's section straight back, so bumper + chest read as one block
    {const C=wipe(bn.chest);
      {const m=mk(armorG(1.82,.62,.64,.1,2,1,1),mCar,C,0,.58,-.01);m.userData.hard=1}
      {const g=A(polyG([[-.86,.28],[.86,.28],[.62,.02],[-.62,.02]],.54,.03),mSk,C,0,0,-.02);
        dd(g,polyG([[-.11,.09],[.11,.09],[.06,-.05],[-.06,-.05]],.03,.008),mJ,0,.12,.275);bolt(g,0,.17,.29,'z',1);
        for(const k of[1,-1]){for(let i=0;i<3;i++)bx(g,mSkD,.2,.022,.02,k*(.5+i*.03),.21-i*.055,.272,0,0,k*.08);bolt(g,k*.7,.22,.28);bolt(g,k*.42,.05,.28,'z',1)}
        bx(g,mJ,1.5,.018,.02,0,.262,.27)}
      led(C,.5,.022,.02,-.2,.14,.25,0,0,.22);led(C,.5,.022,.02,.2,.14,.25,0,0,-.22);
      for(const s of[1,-1]){A(rbox(.05,.44,.5,.015),mCarbon,C,s*.92,.58,-.02);
        A(cylG(.1,.34,16),mJ,C,s*1.04,.74,0,0,0,PI/2);A(cylG(.16,.05,18),mSkD,C,s*.94,.74,0,0,0,PI/2)}
      {const g=A(rbox(.6,.4,.06,.02),mSkD,C,0,.56,-.35);for(let i=0;i<5;i++)bx(g,mJ,.5,.025,.02,0,-.14+i*.07,-.035,.5);for(const a of[1,-1])for(const b of[1,-1])bolt(g,a*.26,b*.16,-.04)}}
    // neck
    {const N=wipe(bn.neck);A(cylG(.12,.22,16),mSkD,N,0,.08,0);A(cylG(.17,.05,18),mSk,N,0,-.02,0);A(rbox(.3,.08,.1,.02),mSk,N,0,.06,-.13)}
    // head: red helmet with silver V crest, graphite faceplate, twin glowing eye slits, side sensor blocks
    {const H0=wipe(bn.head),H=new THREE.Group();H.scale.setScalar(1.16);H.position.y=-.03;H0.add(H);
      {const h=A(rbox(.48,.36,.48,.05),mCar,H,0,.32,-.03,0,0,0,[1.08,.92]);
        for(const k of[1,-1]){dd(h,polyG([[0,0],[-.2,.08],[-.27,.2],[-.06,.07]],.028,.006),mJ,k*.335,-.04,.0,0,-PI/2,0);bolt(h,k*.33,-.05,.05,'x',1);
          bx(h,mSkD,.012,.03,.38,k*.262,.1,-.02);bx(h,mSkD,.04,.012,.3,k*.12,.205,-.02)}
        for(let i=0;i<3;i++)bx(h,mJ,.28,.02,.02,0,-.06+i*.06,-.29,.4);bx(h,mSkD,.5,.016,.02,0,-.15,.262)}A(rbox(.5,.08,.5,.02),mSkD,H,0,.14,-.03);
      A(polyG([[-.19,.1],[.19,.1],[.16,-.07],[0,-.15],[-.16,-.07]],.06,.015),mJ,H,0,.22,.22);
      A(rbox(.4,.09,.05,.015),mSkD,H,0,.33,.23);
      for(const s of[1,-1]){mk(new THREE.BoxGeometry(.13,.03,.02),mAmb,H,s*.085,.335,.258,0,0,s*.14);
        A(rbox(.09,.22,.28,.02),mSk,H,s*.28,.28,-.02);led(H,.02,.14,.02,s*.33,.28,.04);
        A(polyG([[0,0],[.1,.28],[.03,.28],[-.04,.04]],.04,.01),mJ,H,s*.06,.42,.21,0,0,-s*.5)}
      A(polyG([[-.06,0],[.06,0],[0,.14]],.06,.01),mCar,H,0,.47,.21);
      A(rbox(.08,.1,.36,.02),mCar,H,0,.53,-.05);A(rbox(.36,.24,.05,.015),mSkD,H,0,.28,-.3);
      if(typeof glow==='function')glow(H,0,.335,.3,.45,0x2fd0ff,.55)}
    // waist: narrow dark abdomen on a swivel disc
    {const W=wipe(bn.waist);{const w=A(rbox(.96,.34,.52,.04),mSkD,W,0,.24,0,0,0,0,[.98,1.1]);
        for(const y of[.055,-.055])bx(w,mJ,.56,.014,.014,0,y,.292);for(const a of[1,-1]){for(const b of[1,-1])bolt(w,a*.38,b*.1,.29);ventZ(w,.14,.16,3,a*.38,0,.29)}}A(rbox(.6,.2,.05,.015),mSk,W,0,.24,.26);
      for(const k of[1,-1])A(rbox(.06,.26,.42,.015),mCarbon,W,k*.49,.24,0);disc(W,.42,.08,0,.03,0);led(W,.02,.16,.02,0,.24,.29)}
    // pelvis: T — a wide belt bar over a single crotch block, thighs hinged right against its flanks
    {const H=wipe(bn.hips);
      // one-piece T: belt bar and crotch stem cut from a single block, hip joints hidden inside the thigh tops
      {const t=A(polyG([[-.5,.19],[.5,.19],[.5,-.03],[.22,-.08],[.17,-.44],[-.17,-.44],[-.22,-.08],[-.5,-.03]],.54,.03),mCar,H,0,0,0);
        dd(t,polyG([[-.1,.06],[.1,.06],[.13,0],[.1,-.06],[-.1,-.06],[-.13,0]],.03,.008),mJ,0,.08,.3);bolt(t,0,.08,.318,'z',1);
        for(const k of[1,-1]){bolt(t,k*.42,.1,.3);bolt(t,k*.42,.0,.3);bx(t,mSkD,.012,.3,.4,k*.16,-.26,0,0,0,k*-.13);ventX(t,.3,.14,3,k*.505,.06,0)}
        bx(t,mSkD,.3,.012,.02,0,-.38,.272)}
      A(polyG([[-.15,.02],[.15,.02],[.11,-.36],[-.11,-.36]],.05,.015),mSkD,H,0,-.06,.27);
      A(polyG([[-.46,.14],[.46,.14],[.46,.02],[-.46,.02]],.05,.012),mSkD,H,0,0,.27);led(H,.02,.22,.02,0,-.2,.3);
      for(const s of[1,-1])A(rbox(.06,.18,.4,.015),mSkD,H,s*.2,-.22,0)}
    for(const s of[1,-1]){
      // shoulder: swivel collar on the chest axle, armoured shoulder block over a Z hinge, armoured bicep
      {const S=wipe(bn.sh[s]);disc(S,.2,.08,-s*.17,0,0,0,PI/2);PZ(S,.12,.5,0,0,0);
        {const b=A(rbox(.56,.4,.6,.04),mSk,S,s*.04,.12,0,0,0,0,[1,.9]);ventZ(b,.36,.16,3,0,-.04,.318);bolt(b,s*-.2,.1,.31);bolt(b,s*.2,.1,.31);
          for(const y of[.12,-.12])for(const z of[.2,-.2])bolt(b,s*.32,y,z,'x');bx(b,mSkD,.02,.012,.56,s*.27,-.17,0);ventZ(b,.3,.12,3,0,-.02,-.318)}
        {const c=A(rbox(.5,.06,.54,.015),mCar,S,s*.04,.34,0);bx(c,mJ,.46,.022,.035,0,.03,.26);bx(c,mSkD,.012,.02,.5,s*-.1,.032,0);bx(c,mSkD,.012,.02,.5,s*.1,.032,0)}
        A(rbox(.05,.3,.5,.015),mSkD,S,s*.33,.1,0);led(S,.02,.22,.02,s*.36,.1,.12);
        A(rbox(.3,.5,.32,.04),mSkD,S,0,-.4,0);{const b=A(rbox(.36,.34,.38,.04),mSk,S,0,-.42,0,0,0,0,[1,.92]);
          bx(b,mSkD,.3,.016,.016,0,.05,.214);for(const a of[1,-1])bolt(b,a*.12,-.08,.214);bx(b,mSkD,.016,.26,.016,s*.205,0,.06);bolt(b,s*.205,.1,-.08,'x',1);bolt(b,s*.205,-.1,-.08,'x',1);
          piston(b,0,.3,-.14,-.25)}}
      // elbow: double hinge, chunky gauntlet under the wing
      {const E=wipe(bn.el[s]);PX(E,.12,.32,0,.06,0);PX(E,.12,.32,0,-.1,0);yoke(E,0,-.02,0,.38,.32,.2,'x');
        {const g=A(rbox(.42,.56,.44,.05),mSk,E,0,-.42,0,0,0,0,[1,1.1]);
          bx(g,mSkD,.28,.32,.02,0,.02,.262);for(const a of[1,-1])bx(g,mJ,.02,.32,.022,a*.15,.02,.272);for(const y of[-.08,0,.08])bx(g,mJ,.2,.02,.02,0,y,.275,-.4);
          for(const a of[1,-1])for(const y of[.2,-.2])bolt(g,a*.15,y,.27,'z',1);bx(g,mJ,.46,.03,.5,0,-.24,0);
          piston(g,-s*.255,.22,-.18,.08,.022);ventX(g,.26,.16,3,-s*.25,.05,-.08)}A(rbox(.3,.36,.04,.015),mCarbon,E,0,-.42,-.23);
        A(rbox(.34,.08,.36,.015),mSkD,E,0,-.7,0);led(E,.22,.02,.02,0,-.7,.185)}
      // thigh: squared block hung off the crotch hinge, hip cap outside, red front plate
      {const T=wipe(bn.th[s]);A(rbox(.56,.26,.6,.03),mSk,T,-s*.02,-.02,0,0,0,0,[.94,1]);A(rbox(.5,.05,.54,.012),mSkD,T,-s*.02,.12,0);
        {const t=A(rbox(.52,LK-.22,.56,.04),mSk,T,0,-LK/2+.02,0,0,0,0,[.96,1]);ventX(t,.32,.3,5,s*.292,-.12,-.02);
          for(const y of[.1,-.34])for(const z of[.2,-.2])bolt(t,s*.292,y,z,'x');piston(t,0,.3,-.36,-.33);
          bx(t,mSkD,.016,LK-.42,.016,-s*.27,0,.12);bx(t,mSkD,.016,LK-.42,.016,-s*.27,0,-.12);bolt(t,-s*.27,.3,0,'x',1);bolt(t,-s*.27,-.3,0,'x',1)}
        {const r=A(rbox(.4,LK-.5,.05,.015),mCar,T,0,-LK/2+.02,.29,-.04);bx(r,mSkD,.36,.016,.014,0,.12,.027);bx(r,mSkD,.016,.2,.014,0,-.06,.027);
          for(const a of[1,-1])for(const y of[.26,-.26])bolt(r,a*.15,y,.03,'z',1);bx(r,mJ,.16,.05,.02,0,-.25,.032)}
        A(rbox(.09,.42,.46,.02),mSkD,T,s*.3,-.16,0);led(T,.02,LK-.5,.02,s*.265,-LK/2,.18)}
      // knee: clevis hinge with a sloped red guard
      {const K=wipe(bn.kn[s]);yoke(K,0,-.06,0,.46,.34,.38,'x');PX(K,.15,.4,0,0,0);
        {const g=A(rbox(.38,.3,.12,.03),mCar,K,0,.04,.26,-.25);bx(g,mJ,.06,.24,.03,0,0,.07);for(const a of[1,-1])bolt(g,a*.14,.09,.07);bx(g,mSkD,.3,.015,.012,0,-.07,.066)}led(K,.16,.02,.02,0,-.02,.33)}
      // shin: big squared lower leg, widening to the ankle; the quarter panel and wheel dress its outer/back side
      {const K=bn.kn[s],G=vis(K);{const h=LF-.2,sh=A(rbox(.6,h,.64,.04),mSk,G,-s*.02,-LF/2-.06,0,0,0,0,[1.1,.92]),f=y=>1.1+(.92-1.1)*(y/h+.5),zf=y=>.32*f(y)+.04,xf=y=>.3*f(y)+.04;
          for(const y of[.3,-.28])for(const a of[1,-1])bolt(sh,a*.24,y,zf(y));for(const y of[.12,-.08])bx(sh,mSkD,.44,.014,.014,0,y,zf(y));
          ventX(sh,.34,.32,5,-s*xf(-.05),-.05,.02);for(const y of[.28,-.36])bolt(sh,-s*xf(y),y,.24,'x');
          bx(sh,mJ,.7,.035,.76,0,-h/2+.05,0);bx(sh,mSkD,.66,.05,.72,0,-h/2+.1,0)}
        A(rbox(.36,LF-.5,.05,.015),mSkD,G,-s*.04,-LF/2-.04,.33);led(G,.02,LF-.66,.02,-s*.04,-LF/2-.04,.36);A(cylG(.035,LF-.5,8),mJ,G,-s*.12,-LF/2,-.34)}
      // foot: new robot foot — sole, wedge upper, hinged toe, heel block, ankle guards (no car panels)
      {const F=wipe(bn.ft[s]);yoke(F,0,.03,0,.4,.2,.26,'x');PX(F,.1,.4,0,.04,0);
        {const so=A(rbox(.64,.08,1.2,.02),mSkD,F,0,-.09,.16);for(const a of[1,-1]){bx(so,mJ,.02,.035,1.0,a*.325,.0,0);for(const z of[-.3,.1])bolt(so,a*.282,.15,z,'x',1)}
          bx(so,mJ,.36,.05,.02,0,.09,-.605);for(let i=0;i<3;i++)bx(so,mSkD,.4,.014,.02,0,.3-i*.035,.48-i*.03,-.6)}
        A(side([[-.3,-.05],[.42,-.05],[.42,.03],[.2,.14],[-.12,.2],[-.3,.12]],.54),mSk,F,0,0,0,0,-PI/2,0);
        A(side([[.3,-.05],[.74,-.05],[.74,.04],[.5,.2],[.3,.22]],.6),mSk,F,0,0,0,0,-PI/2,0);A(rbox(.5,.04,.3,.01),mCar,F,0,.155,.6,.56);
        A(rbox(.6,.06,.2,.015),mSkD,F,0,-.02,.62);
        A(rbox(.44,.18,.16,.02),mSkD,F,0,-.02,-.36);for(const k of[1,-1])A(rbox(.05,.2,.3,.015),mSk,F,k*.29,.04,-.02);
        led(F,.4,.02,.02,0,-.01,.745)}}
    flushD()}
  // forearm gun: drop the round side ammo drum so the door shield sits clean against the gauntlet
  if(bn)for(const s of[1,-1])for(const g of bn.el[s].children)if(g.userData&&g.userData.spin)for(const c of[...g.children])if(c.isMesh&&Math.abs(c.position.x)>.1&&c.geometry.type==='CylinderGeometry')g.remove(c);
  // no ball joints left anywhere on the frame: knuckle spheres in the hands become pinned hinge barrels
  if(bn)for(const s of[1,-1])bn.hand[s].traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry'){const r=o.geometry.parameters.radius;o.geometry=cylG(r*.9,r*1.7,16);o.rotation.set(0,0,PI/2)}});
  if(bn){const mR=mRed,mRD=mRedD;bn.hips.parent.traverse(o=>{if(!o.isMesh)return;const sw=new Map([[mR,mCar],[mRD,mCarBlack],[mChrome,mCar],[mGun,mCarbon],[mSil,mCarBlack]]);if(sw.has(o.material))o.material=sw.get(o.material)})}
  root.remove(C);return new THREE.Group()}
