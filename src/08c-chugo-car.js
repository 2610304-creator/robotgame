// ---------- Chugo's car: a dedicated restomod muscle-car model (robot mode is switched off for now) ----------
// Built in car space (x across, y up, z forward, ground at y=0, wheels at z=+-1.45, x=+-.86, r=.42).
// Low wide body: flared front wings with crests over the wheels and a valley bonnet between them, big rear haunches,
// sculpted door line, long fastback glasshouse with a ducktail. Full-width black grille band with four projector lamps,
// full-width tail light bar over a diffuser, 10-spoke wheels with discs and red calipers.
// Materials aim at a real-world look: metallic-flake paint under a glossy clear coat, treaded rubber, tinted glass
// with a cabin behind it, polished chrome, and a soft contact shadow under the car.
const CHUGO_CAR_ONLY=false;/* robot + transform enabled: the car is cut into the original transforming panels */
// The body surface is the same as tools/car2-blender/chugo_surface.py (change both together): every section is a polygon with
// corners at the same rows all along the car, rounded with small arcs: sill, rocker line, door crease, shoulder line, chamfer, bonnet edge, wing crest, bonnet valley.
const CC={zF:2.3,zR:-2.28,sill:.3};
const ccRp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// straight lines through the points, corners blended over up to +-r
const ccSoft=(p,r)=>{const K=[];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1];K.push([b[0],Math.min(r,(b[0]-a[0])*.5,(c[0]-b[0])*.5),(c[1]-b[1])/(c[0]-b[0])-(b[1]-a[1])/(b[0]-a[0])])}
  const [x0,y0]=p[0],m=(p[1][1]-y0)/(p[1][0]-x0),x1=p[p.length-1][0];return x=>{x=Math.min(x1,Math.max(x0,x));let y=y0+m*(x-x0);for(const [k,q,d] of K){const t=x-k;if(t>=q)y+=d*t;else if(t>-q)y+=d*(t+q)*(t+q)/(4*q)}return y}};
// polygon with rounded inner corners: cut R[i] along both edges, N[i] segments
const ccFil=(p,R,N)=>{const o=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lb=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(R[i-1],la*.48,lb*.48),n=N[i-1];
  for(let k=0;k<=n;k++){const t=k/n;o.push([0,1].map(q=>(b[q]+(a[q]-b[q])/la*r)*(1-t)*(1-t)+2*b[q]*t*(1-t)+(b[q]+(c[q]-b[q])/lb*r)*t*t))}}o.push(p[p.length-1]);return o};
const CC_A=[[-2.28,.77],[-2.22,.86],[-2.08,.925],[-1.75,.982],[-1.15,.982],[-.9,.925],[-.6,.885],[.5,.885],[.95,.915],[1.12,.93],[1.78,.93],[2.1,.9],[2.24,.835],[2.3,.745]],
  CC_H=[[-2.28,.945],[-2.2,.99],[-1.86,.978],[-1.2,.985],[-.72,.946],[.6,.946],[1.1,.95],[1.7,.942],[2.12,.876],[2.22,.858],[2.3,.795]],
  CC_R=[[-1.8,.965],[-.98,1.27],[-.62,1.296],[-.1,1.286],[.06,1.258],[.66,.912]],CC_CR=[[.52,0],[.9,.016],[1.45,.026],[2.05,.01],[2.24,0]];
const CC_fA=ccSoft(CC_A,.22),CC_fH=ccSoft(CC_H,.25),CC_RL=ccSoft(CC_R,.24),CC_fC=ccSoft(CC_CR,.2),CC_fW=ccSoft([[.3,0],[.36,0],[.6,1],[.735,0],[.8,0]],.07);
const ccRnd=(z,r=.032)=>{const d=Math.min(2.3-z,z+2.28);return d<r?r-Math.sqrt(Math.max(0,r*r-(r-d)*(r-d))):0},ccA=z=>CC_fA(z)-ccRnd(z),ccH=z=>CC_fH(z)-ccRnd(z);
function ccPts(z){const A=ccA(z),H=ccH(z),a=Math.abs(z),w=1-ccRp(.62,1.02,a),y2=.545-.035*Math.max(-1.2,Math.min(1.2,z)),sh=.14-.05*ccRp(.4,1,a)*ccRp(2.2,1.85,a);return[[A-.055,.3],[A-.018,.4],[A-.012-.038*w,y2],[A-.002,H-sh],[A-.06,H-.045],[A-.15,H-.018],[A-.27,H]]}
const CC_SC=new Map();function ccSc(z){const k=Math.round(z*1e6);let r=CC_SC.get(k);if(!r){const p=ccPts(z);CC_SC.set(k,r=ccFil(p,[.045,.05,.02,.032,Math.max(.002,Math.min(.04,(p[5][0]-.806*ccA(z))*.9))],[2,3,4,3,2]))}return r}
function ccX(z,y){const r=ccSc(z),n=r.length;if(y<=r[0][1])return r[0][0];for(let i=1;i<n;i++)if(y<=r[i][1]){const a=r[i-1],b=r[i];return a[0]+(b[0]-a[0])*(y-a[1])/((b[1]-a[1])||1)}return r[n-1][0]*Math.max(0,1-(y-r[n-1][1])/.012)}
function ccY(z,x){const r=ccSc(z),n=r.length;x=Math.abs(x);let m=0;for(let i=1;i<n;i++)if(r[i][0]>r[m][0])m=i;let y=r[m][1];
  if(x<=r[n-1][0])y=r[n-1][1];else for(let i=m;i<n-1;i++){const a=r[i],b=r[i+1];if(b[0]<=x&&x<=a[0]){y=a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1);break}}return y+(z>.52?CC_fC(z)*CC_fW(x):0)}
const CC_WS=.95,CC_AC=.42-.426*(1-CC_WS),CC_AR=.426*CC_WS+.044*CC_WS,CC_AH=.424;
function ccLo(z){for(const ac of[1.45,-1.45]){const d=Math.abs(z-ac);if(d<=CC_AR+1e-6)return CC_AC+CC_AH*Math.sqrt(Math.max(0,1-(d/CC_AR)*(d/CC_AR)))}return CC.sill}
// grid -> smooth indexed mesh, with a position-based UV so flake / grain textures keep a steady scale
function ccGrid(rows,flip,skip){const nv=rows.length,nu=rows[0].length,P=[],U=[];for(const r of rows)for(const q of r){P.push(q[0],q[1],q[2]);U.push(q[2]*1.6,q[1]*1.6+q[0]*1.6)}const I=[];
  for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu+1,d=a+nu;if(skip&&skip(j,i))continue;if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
function ccZs(z0,z1,st,extra=[]){const n=Math.ceil(Math.abs(z1-z0)/st),a=[];for(let i=0;i<=n;i++)a.push(z0+(z1-z0)*i/n);for(const e of extra)if(e>Math.min(z0,z1)&&e<Math.max(z0,z1))a.push(e);return[...new Set(a.map(v=>+v.toFixed(5)))].sort((p,q)=>p-q)}
function ccSec(z,lo,nv=14,nt=16){const yb=ccH(z)-.06,xb=ccX(z,yb),r=[];for(let j=0;j<=nv;j++){const y=lo+(yb-lo)*j/nv;r.push([ccX(z,y),y,z])}
  for(let j=1;j<2*nt;j++){const x=xb*(1-j/nt);r.push([x,ccY(z,x),z])}for(let j=nv;j>=0;j--){const y=lo+(yb-lo)*j/nv;r.push([-ccX(z,y),y,z])}return r}
// glasshouse: flat side glass leaning in, a chamfered roof rail, a nearly flat roof (th 0 .. PI over the car, off = distance off the surface)
function ccGh(z,th,off=0){const sg=th>PI/2?-1:1;if(sg<0)th=PI-th;const hb=ccH(z)-.045,wf=ccX(z,hb)-.02,h=Math.max(0,CC_RL(z)-hb),q=Math.min(1,h/.36),wr=wf+(.6-.09*ccRp(-.4,-1.2,z)-wf)*q,c=.05*q,TE=.155*PI,TR=.2*PI;
  if(th<=TE){const t=th/TE;return[sg*(wf+(wr-wf)*t+off),hb+(h-c)*t+off*.35*t,z]}
  if(th<=TR){const t=(th-TE)/(TR-TE),m=wr+(wr-wf)/Math.max(.05,h-c)*c*.8,b=2*t*(1-t);return[sg*(wr*(1-t)*(1-t)+m*b+(wr-c*1.15)*t*t+off*(1-t*.6)),hb+h-c*(1-t)*(1-t)-.004*q*(b+t*t)+off*(.35+.65*t),z]}
  const u=1-(th-TR)/(PI/2-TR);return[sg*(wr-c*1.15+off*.4)*u,hb+h-.004*q+.018*q*(1-u*u)+off,z]}
function ccTube(pts,r,seg=24,rs=8){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,rs,false)}
// sill skirt: a six-sided bar (flat faces, sharp edges) along the points
function ccBar(pts,r,seg=12){const g=ccTube(pts,r,seg,6).toNonIndexed();g.computeVertexNormals();return g}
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
const mCar=metalSkin(ccMat({color:0x5c040c,metalness:.6,roughness:.32,clearcoat:1,clearcoatRoughness:.04,normalMap:CCT.flake||null,normalScale:new THREE.Vector2(.05,.05),side:THREE.DoubleSide,envMapIntensity:1.1}),'c');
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
const mCarLip=redetail(mCar.clone());mCarLip.userData.lip=1;   // wheel-arch bands: same paint, kept apart because they stay on the car-mode panel only
function chugoCar(root,parts,wheels,bn){
  const C=new THREE.Group();root.add(C);let CCR='body';const add=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=mk(geo,mat,C,x,y,z,rx,ry,rz);m.userData.cr=CCR;return m};const A6={px:1,nx:1,py:1,ny:1,pz:1,nz:1};
  // Blender-built skin (src/08b8-car2-mesh.js): same surface as the loft below, plus pressed shut-line grooves, rolled arch lips and
  // sealed window openings (grooves are unlit near-black: there is no ambient occlusion, so a lit groove would catch the sky). Both halves are added under their region tag, so the cut below splits them into the panels as before.
  const C2=typeof CAR2_MESH!=='undefined'&&CAR2_MESH.cb_skin,C2M={paint:mCar,lip:mCarLip,trim:new THREE.MeshBasicMaterial({color:mCar.color.clone().multiplyScalar(.42),side:THREE.DoubleSide}),seal:ccMat({color:0x0b0b0d,metalness:0,roughness:.8,envMapIntensity:.12,side:THREE.DoubleSide}),cab:mCarCab,glass:mCarGlass,piano:mPiano,well:mCarWell},
    car2=pre=>{for(const k in CAR2_MESH)if(k.startsWith(pre))for(const mir of[false,true]){const GS=car2Geos(CAR2_MESH,k,mir);for(const l in GS){const [reg,mt]=l.split('|'),sv=CCR;CCR=reg;const m=add(GS[l],C2M[mt]||mCar);CCR=sv;if(mt==='glass')m.castShadow=false}}};
  // --- body loft with wheel-arch openings, end caps ---
  const ex=[];for(const ac of[1.45,-1.45])ex.push(ac-CC_AR,ac+CC_AR,ac-CC_AR-.003,ac+CC_AR+.003);
  const zs=ccZs(CC.zR,CC.zF,.03,ex),cols=zs.map(z=>ccSec(z,ccLo(z))),rows=[];for(let j=0;j<cols[0].length;j++)rows.push(cols.map(c=>c[j]));
  const cabHole=(j,i)=>{const a=rows[j][i],b=rows[j+1][i],c=rows[j][i+1],d=rows[j+1][i+1],z=(a[2]+c[2])/2;if(z<-1.78||z>.6)return false;
    const wb=ccX(z,ccH(z)-.045)-.035;return[a,b,c,d].every(q=>Math.abs(q[0])<wb&&q[1]>ccH(z)-.08)};
  if(C2)car2('cb_');else{add(ccGrid(rows,false,cabHole),mCar);
  for(const z of[CC.zF,CC.zR]){const s=ccSec(z,CC.sill),sh=new THREE.Shape();sh.moveTo(s[0][0],s[0][1]);for(const q of s.slice(1))sh.lineTo(q[0],q[1]);const g=new THREE.ShapeGeometry(sh,4);g.translate(0,0,z);add(g,mCar)}}
  // under tray, sill skirts, wheel wells, rolled arch lips
  add(sbox(1.66,.08,4.3,.03,{px:1,nx:1,pz:1,nz:1}),mCarWell,0,.27,0);
  for(const s of[1,-1]){const pts=[];for(const z of ccZs(-.95,.96,.1))pts.push([s*(ccX(z,.33)-.005),.315,z]);add(ccBar(pts,.035),mCarbon)}
  if(!C2)for(const ac of[1.45,-1.45])for(const s of[1,-1]){add(new THREE.CylinderGeometry(CC_AR-.004,CC_AR-.004,.44,40,1,true,-.26,PI+.52),mCarWell,s*(ccA(ac)-.225),CC_AC,ac,0,0,PI/2);add(new THREE.CircleGeometry(CC_AR,40,-.26,PI+.52),mCarWell,s*(ccA(ac)-.44),CC_AC,ac,0,PI/2,0);
  }
  // soft contact shadow that travels with the car
  // --- glasshouse, glass, cabin behind it ---
  CCR='gh';
  {const WIN=[[.12,.62,.155*PI,.845*PI],[-1.7,-1.02,.155*PI,.845*PI],[-.48,.48,.012*PI,.14*PI],[-.48,.48,.86*PI,.988*PI],[-1.34,-.56,.012*PI,.13*PI],[-1.34,-.56,.87*PI,.988*PI]];
    const zz=ccZs(-1.8,.62,.025),N=44,R=[];for(let j=0;j<=N;j++){const th=j/N*PI;R.push(zz.map(z=>ccGh(z,th)))}
    if(C2)car2('cg_');else{add(ccGrid(R,true,(j,i)=>{const th=(j+.5)/N*PI,z=(zz[i]+zz[i+1])/2;return WIN.some(w=>z>w[0]+.01&&z<w[1]-.01&&th>w[2]+.01&&th<w[3]-.01)}),mCar);
    {const R2=[];for(let j=0;j<=N;j++){const th=j/N*PI;R2.push(zz.map(z=>ccGh(z,th,-.022)))}
      add(ccGrid(R2,false,(j,i)=>{const th=(j+.5)/N*PI,z=(zz[i]+zz[i+1])/2;return WIN.some(w=>z>w[0]-.02&&z<w[1]+.02&&th>w[2]-.03&&th<w[3]+.03)}),mCarCab)}
    const glass=(z0,z1,t0,t1)=>{const z2=ccZs(z0,z1,.025),M=14,G=[];for(let j=0;j<=M;j++){const th=t0+(t1-t0)*j/M;G.push(z2.map(z=>ccGh(z,th,.006)))}const m=add(ccGrid(G,true),mCarGlass);m.castShadow=false;return m};
    glass(.12,.62,.155*PI,.845*PI);glass(-1.7,-1.02,.155*PI,.845*PI);
    for(const [t0,t1] of[[.012*PI,.14*PI],[.86*PI,.988*PI]]){glass(-.48,.48,t0,t1);glass(-1.34,-.56,t0<.5?t0:t0+.01*PI,t0<.5?t1-.01*PI:t1)}}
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
  // --- Blender-made detail parts (src/08b5-car-mesh.js), added in car space before the car is cut into its panels ---
  const CMT={black:mCarBlack,trim:mCarTrim,chrome:mCarChrome,lens:mCarLens,tail:mCarTail,drl:mCarDRL,light:mLight,carbon:mCarbon,piano:mPiano,paint:mCar};
  const carMesh=pre=>{for(const k in CAR_MESH)if(k.startsWith(pre+'_')){const m=add(bakedMeshGeo(CAR_MESH,k),CMT[CAR_MESH[k].m]||mCarBlack);m.userData.hard=1}};
  // --- bonnet: shut lines and a louvred vent between the crests ---
  if(!C2)for(const s of[1,-1]){const pts=[];for(const z of ccZs(.66,2.1,.06))pts.push([s*.79,ccY(z,s*.79)+.002,z]);add(ccTube(pts,.004,30,5),mCarTrim)}
  if(!C2){const pts=[];for(let k=0;k<=16;k++){const x=-.79+1.58*k/16;pts.push([x,ccY(.66,x)+.003,.66])}add(ccTube(pts,.004,20,5),mCarTrim)}
  carMesh('hood');
  // --- nose: lamp band with four projector lamps and a honeycomb bay, lower honeycomb intake, carbon splitter ---
  {const zf=CC.zF+.004;carMesh('front');
    for(const s of[1,-1])for(const x of[.5,.65])glow(C,s*x,.665,zf+.07,.3,0xe2f0ff,.45);
    add(new THREE.BoxGeometry(.36,.1,.01),mPlate,0,.53,zf+.008)}
  // --- tail: LED light bar, chevron lamp clusters under smoked lenses, finned diffuser with quad double-wall exhausts ---
  {const zr=CC.zR-.004;carMesh('rear');add(new THREE.BoxGeometry(.36,.1,.01),mPlate,0,.6,zr-.005)}
  // --- sides: door shut lines, flush handles; aero mirrors and wing gills come with the side parts ---
  for(const s of[1,-1]){
    if(!C2)for(const z of[.48,-.52]){const pts=[];for(let k=0;k<=14;k++){const y=.34+(ccH(z)-.08-.34)*k/14;pts.push([s*(ccX(z,y)+.0015),y,z])}add(ccTube(pts,.004,14,5),mCarTrim)}
    add(sbox(.015,.025,.14,.008,A6),mCarChrome,s*(ccX(-.36,.84)+.004),.84,-.36)}
  carMesh('side');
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
  const lipG=new THREE.LatheGeometry([[.284,-.012],[.3,-.012],[.307,-.004],[.307,.004],[.3,.012],[.284,.012]].map(q=>new THREE.Vector2(q[0],q[1])),64);
  // satin silver styled-steel look (classic muscle-car wheel): brushed silver face, polished chrome trim ring and cap, graphite recesses
  const mAlloy=ccMat({color:0xaeb3ba,metalness:1,roughness:.32,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:1.2});
  const mWRec=ccMat({color:0x2a2d32,metalness:.7,roughness:.5,envMapIntensity:.6});
  const mBarrel=ccMat({color:0x3a3d42,metalness:.85,roughness:.42,side:THREE.DoubleSide,envMapIntensity:.6});
  const mDisc=ccMat({color:0x4b4e54,metalness:1,roughness:.42,envMapIntensity:.6});
  const WS=CC_WS,WMT={alloy:mAlloy,rec:mWRec,chrome:mCarChrome,black:mCarBlack,disc:mDisc},WGC={},WHG=(k,m)=>WGC[k+m]||(WGC[k+m]=bakedMeshGeo(CAR_MESH,k,m));
  for(const W of wheels){const sp0=W.w.sp,st=W.w.st;while(sp0.children.length)sp0.remove(sp0.children[0]);const sp=new THREE.Group();sp.scale.setScalar(WS);sp0.add(sp);
    const wp=parts.find(p=>p.g===W.w.g);if(wp)wp.carM.elements[13]-=.426*(1-WS);const f=wp?Math.sign(new THREE.Vector3().setFromMatrixPosition(wp.carM).x)||1:1;
    mk(tyre,mCarTyre,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.29,.29,.19,48,1,true),mBarrel,sp,0,0,0,0,0,PI/2);
    mk(new THREE.CircleGeometry(.29,48),mBarrel,sp,-f*.05,0,0,0,-f*PI/2,0);
    mk(new THREE.CylinderGeometry(.11,.11,.03,24),mBarrel,sp,0,0,0,0,0,PI/2);
    for(const k of[1,-1])mk(sideRing,mCarTyre,sp,k*.112,0,0,0,PI/2,0);
    // inner wheel: rolled inner rim lip, barrel bead rings, recessed graphite backing behind the spokes, chrome trim ring with a slotted inner band
    mk(lipG,mAlloy,sp,-f*.09,0,0,0,0,PI/2);for(const x of[-.05,.04])mk(new THREE.TorusGeometry(.291,.004,6,64),mAlloy,sp,x,0,0,0,PI/2,0);
    mk(new THREE.RingGeometry(.11,.285,64),mWRec,sp,f*.045,0,0,0,f*PI/2,0);
    mk(new THREE.TorusGeometry(.278,.009,8,72),mCarChrome,sp,f*.088,0,0,0,PI/2,0);
    // Blender wheel: sculpted 10-spoke face with grooved spokes, polished lip, hub boss, cap and lug nuts, cross-drilled disc
    for(const k in CAR_MESH)if(k.startsWith('wh_')){const m=mk(WHG(k,f<0),WMT[CAR_MESH[k].m]||mCarBlack,sp,0,0,0);m.userData.hard=1}
    // calipers stay put while the wheel spins
    for(const k in CAR_MESH)if(k.startsWith('wc_')){const m=mk(WHG(k,f<0),k.endsWith('cal')?mCarCal:mCarBlack,st,0,0,0);m.scale.setScalar(WS);m.userData.hard=1}}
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
    if(r==='gh'){const side=Math.abs(x)>.5&&y<CC_RL(z)-.052;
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
      // a triangle that straddles a panel border is split small, then cut exactly along the border, so panel edges are clean lines
      const gx=(q[0].p.x+q[1].p.x+q[2].p.x)/3,gy=(q[0].p.y+q[1].p.y+q[2].p.y)/3,gz=(q[0].p.z+q[1].p.z+q[2].p.z)/3,cp=w=>cls(w.x+(gx-w.x)*.004,w.y+(gy-w.y)*.004,w.z+(gz-w.z)*.004,r,o.material);
      const big=e>.22&&d<7,k0=big?0:cp(q[0].p),k1=big?0:cp(q[1].p),k2=big?0:cp(q[2].p),mix=!big&&(k0!==k1||k1!==k2),cut=big||mix&&e>.07&&d<11;
      if(cut){const m=(a,b)=>({p:a.p.clone().add(b.p).multiplyScalar(.5),n:a.n.clone().add(b.n).normalize(),u:[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2]}),ab=m(q[0],q[1]),bc=m(q[1],q[2]),ca=m(q[2],q[0]);
        put([q[0],ab,ca],d+1);put([ab,q[1],bc],d+1);put([ca,bc,q[2]],d+1);put([ab,bc,ca],d+1);return}
      if(mix&&(k0===k1||k1===k2||k2===k0)){const i=k1===k2?0:k2===k0?1:2,A=q[i],B=q[(i+1)%3],D=q[(i+2)%3],ka=[k0,k1,k2][i],kb=[k0,k1,k2][(i+1)%3],
          mid=E=>{let lo=0,hi=1;for(let n=0;n<14;n++){const t=(lo+hi)/2;if(cls(A.p.x+(E.p.x-A.p.x)*t,A.p.y+(E.p.y-A.p.y)*t,A.p.z+(E.p.z-A.p.z)*t,r,o.material)===ka)lo=t;else hi=t}
            const t=(lo+hi)/2;return{t,p:A.p.clone().lerp(E.p,t),n:A.n.clone().lerp(E.n,t).normalize(),u:[A.u[0]+(E.u[0]-A.u[0])*t,A.u[1]+(E.u[1]-A.u[1])*t]}},S=mid(B),W=mid(D);
        if(S.t>.01||W.t>.01)emit([A,S,W],ka);if(S.t<.99)emit([S,B,D],kb);if(W.t<.99&&S.t+W.t>.01)emit([S,D,W],kb);return}
      emit(q,cls(gx,gy,gz,r,o.material))},emit=(q,reg)=>{if(!acc.has(reg))acc.set(reg,new Map());const bm=acc.get(reg);if(!bm.has(o.material))bm.set(o.material,{p:[],n:[],u:[]});const B=bm.get(o.material);
      for(const w of q){B.p.push(w.p.x,w.p.y,w.p.z);B.n.push(w.n.x,w.n.y,w.n.z);B.u.push(w.u[0],w.u[1])}};
    for(let t=0;t<P.count;t+=3){const q=[];for(let k=0;k<3;k++){const pp=new V3().fromBufferAttribute(P,t+k).applyMatrix4(M),nn=N?new V3().fromBufferAttribute(N,t+k).applyMatrix3(NM3).normalize():new V3(0,1,0);q.push({p:pp,n:nn,u:U?[U.getX(t+k),U.getY(t+k)]:[0,0]})}put(q,0)}});
  for(const [reg,bm] of acc){const p=parts[idx(reg)];if(!p)continue;const e=p.carM.elements,ox=e[12],oy=e[13],oz=e[14];
    for(const [mat,B] of bm){const bg=new THREE.BufferGeometry();const Pp=new Float32Array(B.p);for(let i=0;i<Pp.length;i+=3){Pp[i]-=ox;Pp[i+1]-=oy;Pp[i+2]-=oz}
      bg.setAttribute('position',new THREE.BufferAttribute(Pp,3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(B.n),3));bg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(B.u),2));bg.computeBoundingSphere();
      const m=new THREE.Mesh(bg,mat);m.castShadow=!mat.transparent;m.receiveShadow=true;if(mat.transparent)m.renderOrder=2;p.g.add(m)}}
  for(const o of extras){o.updateMatrixWorld();const w=new V3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(Ci),p=parts[idx(cls(w.x,w.y,w.z,'body'))],e=p.carM.elements;o.parent.remove(o);o.position.set(w.x-e[12],w.y-e[13],w.z-e[14]);p.g.add(o)}
  // the rear window lies flush on the roof panel in robot mode: its paint wins depth ties against the roof, so the two never z-fight
  parts[PIX.rearWin].g.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.polygonOffset){const m=o.material.clone();m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-6;o.material=redetail(m)}});
  // robot mode: limb panels are re-cut into clean pieces (door -> long strip on the forearm, no mirror; rear quarter trimmed on the shin).
  // The car-mode panel is kept untouched and hidden in robot mode; the cut copy shows only in robot mode, with real panel thickness at every cut.
  if(bn){const rob=root.userData.rob||(root.userData.rob=[]),car=root.userData.carOnly||(root.userData.carOnly=[]);
    const clipTri=(poly,ax,sg,v,cut)=>{const out=[],d=q=>sg*(q.p[ax]-v);let hit=[];
      for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length],da=d(A),db=d(B);if(da>=0)out.push(A);
        if((da>=0)!==(db>=0)){const t=da/(da-db),L=(x,y)=>x.map((e,k)=>e+(y[k]-e)*t),q={p:L(A.p,B.p),n:L(A.n,B.n),u:L(A.u,B.u)};out.push(q);hit.push(q)}}
      if(hit.length===2){hit.ax=ax;hit.sg=sg;cut.push(hit)}return out};
    // the paint skin gets real thickness: an inner skin offset along -normal and paint-coloured walls along every cut, so a cut piece looks like solid body panel
    const recut=(p,keep,T,skip,wh)=>{const G=new THREE.Group(),CG=new THREE.Group(),meshes=p.g.children.filter(m=>m.isMesh);
      const paint=meshes.reduce((a,m)=>!a||m.geometry.attributes.position.count>a.geometry.attributes.position.count?m:a,null);
      for(const m of meshes){if(m.material===skip||m.material===mCarLip){CG.add(m);continue}const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,op=[],on=[],ou=[],segs=[];
        for(let t=0;t<P.count;t+=3){let poly=[0,1,2].map(k=>({p:[P.getX(t+k),P.getY(t+k),P.getZ(t+k)],n:N?[N.getX(t+k),N.getY(t+k),N.getZ(t+k)]:[0,1,0],u:U?[U.getX(t+k),U.getY(t+k)]:[0,0]}));
          for(const [ax,sg,v] of keep){if(poly.length<3)break;poly=clipTri(poly,ax,sg,v,segs)}
          for(let k=1;k+1<poly.length;k++)for(const q of[poly[0],poly[k],poly[k+1]]){op.push(...q.p);on.push(...q.n);ou.push(...q.u)}}
        // thickness always grows into the car body: flip if this skin's normals face inward
        if(m===paint&&op.length){let dn=0;for(let i=0;i<on.length;i+=3)dn+=on[i];if(dn*Math.sign(p.carM.elements[12])<0)T=-T}
        // wh = [y, z, ry, rz]: the wheel parked beside this panel in robot mode; the arch opening is widened round it
        if(wh)for(let i=0;i<op.length;i+=3){const y=op[i+1]-wh[0],z=op[i+2]-wh[1],d=Math.hypot(y/wh[2],z/wh[3]);if(d<1&&d>.01){op[i+1]=wh[0]+y/d;op[i+2]=wh[1]+z/d}}
        if(m===paint&&op.length){const n0=op.length,off=(i,j)=>op[i+j]-on[i+j]*T;
          // inner skin: same triangles pushed in by T, winding reversed, normals flipped
          for(let i=0;i<n0;i+=9)for(const k of[0,6,3]){const b=i+k;op.push(off(b,0),off(b,1),off(b,2));on.push(-on[b],-on[b+1],-on[b+2]);ou.push(0,0)}
          // walls along every open edge of the skin (cuts, arch opening, shut lines), facing out of the panel
          const E=new Map(),kv=i=>Math.round(op[i]*2e3)+','+Math.round(op[i+1]*2e3)+','+Math.round(op[i+2]*2e3);
          for(let i=0;i<n0;i+=9){const K=[kv(i),kv(i+3),kv(i+6)];for(let k=0;k<3;k++){const A=K[k],B=K[(k+1)%3];if(A===B)continue;const key=A<B?A+'|'+B:B+'|'+A;E.set(key,E.has(key)?null:[i+k*3,i+(k+1)%3*3,i+(k+2)%3*3])}}
          for(const e of E.values()){if(!e)continue;const V=i=>[op[i],op[i+1],op[i+2]],N=i=>{const l=Math.hypot(on[i],on[i+1],on[i+2])||1;return[on[i]/l,on[i+1]/l,on[i+2]/l]},A=V(e[0]),B=V(e[1]),D=V(e[2]),na=N(e[0]),nb=N(e[1]),a2=A.map((x,k)=>x-na[k]*T),b2=B.map((x,k)=>x-nb[k]*T);
            const u=B.map((x,k)=>x-A[k]),v=a2.map((x,k)=>x-A[k]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...w);if(l<1e-8)continue;
            const sg=w[0]*(D[0]-A[0])+w[1]*(D[1]-A[1])+w[2]*(D[2]-A[2])>0?-1:1,W=w.map(x=>x*sg/l),tri=sg>0?[A,B,a2,B,b2,a2]:[A,a2,B,B,a2,b2];for(const q of tri){op.push(...q);on.push(...W);ou.push(0,0)}}}
        if(op.length){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(op,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(on,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(ou,2));bg.computeBoundingSphere();
          const c=new THREE.Mesh(bg,m.material);c.castShadow=m.castShadow;c.receiveShadow=true;c.renderOrder=m.renderOrder;G.add(c)}
        CG.add(m)}
      p.g.add(CG);car.push(CG);p.g.add(G);G.visible=false;rob.push(G);return G};
    for(const f of['R','L']){const dp=parts[idx('door'+f)],dG=recut(dp,[[1,1,-.4],[1,-1,.1],[2,1,-.455],[2,-1,.5]],.11,mCarbon);
      // the black carbon sill strip runs the full length of the door strip, exactly as under the door in car mode, with rounded ends
      {const e=dp.carM.elements,sx=f==='R'?1:-1,pts=ccZs(-.455,.48,.1).map(z=>[sx*(ccX(z,.33)-.005)-e[12],.315-e[13],z-e[14]]);
        const tb=new THREE.Mesh(ccBar(pts,.035),mCarbon);tb.castShadow=true;dG.add(tb);
        for(const q of[pts[0],pts[pts.length-1]]){const c=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),mCarbon);c.position.set(...q);dG.add(c)}}
      {const wg=parts[idx('window'+f)].g,CG=new THREE.Group();for(const m of[...wg.children])if(m.isMesh)CG.add(m);wg.add(CG);car.push(CG)}
      // shin: the whole rear quarter exactly as on the car (glass, trim, sill strip), with the same thick panel edges as the doors
      {const qp=parts[idx('quarter'+f)],qG=recut(qp,[[1,1,-.355],[1,-1,.28],[2,1,-.515],[2,-1,.865]],.11,mCarbon,[CC_AC-qp.carM.elements[13],-1.45-qp.carM.elements[14],.435,.53]),e=qp.carM.elements,sx=f==='R'?1:-1,pts=ccZs(-.95,-.525,.08).map(z=>[sx*(ccX(z,.33)-.005)-e[12],.315-e[13],z-e[14]]);
        const tb=new THREE.Mesh(ccBar(pts,.035),mCarbon);tb.castShadow=true;qG.add(tb);
        for(const q of[pts[0],pts[pts.length-1]]){const c=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),mCarbon);c.position.set(...q);qG.add(c)}}}}
  // robot mode: a second roof-shaped plate (same skin and liner as the roof) hangs below the roof on the back, slightly tucked under it
  if(bn){const rg=parts[PIX.cabin].g,src=rg.children.filter(o=>o.isMesh&&!o.material.transparent),pl=new THREE.Group();
    pl.position.set(0,-.014,-.668);pl.rotation.x=-.1;pl.scale.set(.92,1,.82);rg.add(pl);
    for(const m of src){const c=new THREE.Mesh(m.geometry,m.material);c.position.copy(m.position);c.quaternion.copy(m.quaternion);c.scale.copy(m.scale);c.castShadow=true;c.receiveShadow=true;pl.add(c)}
    (root.userData.rob||(root.userData.rob=[])).push(pl);pl.visible=false;pl.userData.kin=[.52,.64]}
  // the folded cockpit tucks right inside the pelvis
  parts[PIX.floorM].sR.set(.42,.55,.28);if(bn){const f=parts[PIX.floorF];f.pR.set(0,.4,0);f.sR.set(.36,.3,.24);const m=parts[PIX.floorM];m.pR.set(0,0,.08);m.sR.set(.34,.22,.19);
    // the black under-floor folds away early, before the body opens up, so it never fans out mid-transform
    f.w0=m.w0=.28;f.w1=m.w1=.44}
  // ---- robot layout sized to this car (same formula: nose chest, bonnet collar, doors back wings, roof backpack, wheel arches on the arms, rear haunches on the legs, tail lamps as feet) ----
  if(bn){const P=n=>parts[idx(n)],E=(p,pos,rot,ord='XYZ')=>{p.pR.set(...pos);p.qR.setFromEuler(new THREE.Euler(rot[0],rot[1],rot[2],ord))},
      basis=(p,pos,X,Z)=>{const x=new V3(...X).normalize(),z=new V3(...Z),y=new V3().crossVectors(z,x).normalize();z.crossVectors(x,y).normalize();const m=new THREE.Matrix4().makeBasis(x,y,z);m.setPosition(...pos);m.decompose(p.pR,p.qR,new V3())};
    // split bumper: each half hinges on the front centre edge, outer end swept back, so the two halves meet in a V crease at the front (seen from above);
    // exact mirror images: their inner edges are drawn straight onto the middle plane by the panel's lattice (PFORM), so neither half reaches into the other
    for(const[q,k]of[[P('nose'),1],[parts[NL],-1]]){E(q,[0,.66,.37],[.37,k*.14,0],'ZYX');const pv=new V3(0,-.1,.16);q.pR.add(pv.clone().applyQuaternion(new Q4().setFromEuler(new THREE.Euler(.37,0,0)))).sub(pv.clone().applyQuaternion(q.qR));}
    // roof folds inward like the mass-production units: roof panel flat on the back, windscreen and rear section hinge in underneath it
    {const c=P('cabin');c.w0=.3;c.w1=.62;E(c,[0,.55,-.62],[-PI/2+.12,0,0]);c.sR.set(.84,1,1);const cM=new THREE.Matrix4().compose(c.pR,c.qR,c.sR),cI=new THREE.Matrix4().copy(c.carM).invert();
      const fold=(p,hz,a)=>{p.bone=c.bone;p.w0=c.w0;p.w1=c.w1;p.bump=undefined;delete p.park;delete p.parkM;const h=new V3(0,CC_RL(hz)-1.1,hz);
        new THREE.Matrix4().copy(cM).multiply(new THREE.Matrix4().makeTranslation(h.x,h.y,h.z)).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(-h.x,-h.y,-h.z)).multiply(cI).multiply(p.carM).decompose(p.pR,p.qR,p.sR)};
      fold(P('rearWin'),-.6,-2.62);P('rearWin').sR.x*=.94;for(const q of[P('trunkR'),P('trunkL')]){fold(q,.1,2.5);const h=new V3(0,CC_RL(.1)-1.1,.1);q.rig={part:c,L:new THREE.Matrix4().copy(cI).multiply(q.carM),h:{h,ax:new V3(1,0,0),amp:2.5,a:c.w0,b:c.w1,sk:[c.w0+(c.w1-c.w0)*.35,c.w1]}};q.hideW=[c.w1-.004,c.w1]}// shrinks into the roof hinge while it folds, so it stays attached
      // the roof and rear-window ride on the hips and the trunk halves on the legs (the rear of the car) until they fold onto the back, so nothing swings up into the air with the chest
      c.host=P('rearWin').host=bn.hips;P('trunkR').host=bn.kn[1];P('trunkL').host=bn.kn[-1]}
    const comp=(pos,rot,scl=[1,1,1])=>new THREE.Matrix4().compose(new V3(...pos),new Q4().setFromEuler(new THREE.Euler(...rot)),new V3(...scl));
    for(const s of[1,-1]){const f=s>0?'R':'L';
      // bonnet halves lie flat on the chest top, flush with the bumper
      {const h=P('hood'+f);E(h,[s*.44,1.05,.02],[0,0,0]);h.sR.set(1,1,.42);chvLay(s>0?P('nose'):parts[NL],h,s)}
            // front wings come off the arms entirely: they stow edge-on inside the chest block
      {const p=P('fender'+f);p.bone=bn.chest;E(p,[s*.4,.6,-.1],[0,s*PI/2,0]);p.sR.set(.8,.55,.46)}
      // doors are the forearm shields: skin facing out, front edge toward the elbow; the side glass drops inside the door
      {const d=P('door'+f),w=P('window'+f);d.bone=w.bone=bn.el[s];E(d,[s*.38,-.44,-.15],[-PI/2,0,0]);d.sR.set(1,1,1);
        new THREE.Matrix4().compose(d.pR,d.qR,d.sR).multiply(new THREE.Matrix4().makeTranslation(s*.05,-.44,0)).decompose(w.pR,w.qR,w.sR)}
      // rear quarter is the lower leg: tail end up at the knee, arch facing back with the rear wheel sitting in it on the calf
      {const q=P('quarter'+f),w=P('wheelR'+f);q.bone=w.bone=bn.kn[s];const M=comp([s*.4,-.46,-.08],[PI/2,0,0],[1,1,.82]);M.decompose(q.pR,q.qR,q.sR);
        const c=new V3().setFromMatrixPosition(w.carM).sub(new V3().setFromMatrixPosition(q.carM)).applyMatrix4(M);w.pR.copy(c).add(new V3(s*.2,0,0));w.qR.copy(q.qR);w.sR.set(1,1,1);
        // wheel sits just outside the calf plate on a short axle stub, so the tyre never cuts into the plate
        const hg=new THREE.Group();bn.kn[s].add(hg);(root.userData.rob||(root.userData.rob=[])).push(hg);hg.visible=false;hg.userData.kin=[.38,.47];
        const hb=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.22,16),ccMat({color:0x2b2f36,metalness:.85,roughness:.26}));hb.rotation.z=PI/2;hb.position.set(w.pR.x-s*.18,w.pR.y,w.pR.z);hb.castShadow=true;hg.add(hb)}
      // tail lamps stow inside the chest block, nothing hangs off the backside; the feet are pure robot
      // rear bumper halves ride the legs, split apart and slide forward into the pelvis, closing up as they go, so they vanish behind the pelvis plates
      {const t=P('tail'+f);t.bone=bn.hips;t.host=bn.kn[s];E(t,[s*.16,.02,-.04],[0,0,0]);t.sR.set(.3,.3,.3)}
      {const r=P('floorR'+f);r.pR.y=-.6;r.w0=.3;r.w1=.42}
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

    // inner mechanics (rams, gears, hoses, layered plates under the red armour) are modelled in Blender: tools/mech-blender, one mesh per bone,
    // limb groups mirrored for the left side
    const FM={graphite:mSk,dark:mSkD,silver:mJ,car:mCar},mMech=mechMat(0xffffff,0,0x16b2f4),mArm=armorPaint(mCar),mech=(k,p,mir)=>{const m=mechMesh('c_'+k,mir,mMech,p);if(MECH_T['ac_'+k])am(k,p,mir);return m},fm=(pre,p,mir,T)=>{for(const k in T)if(k.startsWith(pre+'_')){const m=mk(bakedMeshGeo(T,k,mir),FM[T[k].m]||mSk,p);m.userData.hard=1}};
    // red armour: curved, layered car-panel plates over the mechanics (tools/mech-blender/build_armor.py); their bare metal and light strips are part of the mechanics' mesh
    const am=(k,p,mir)=>mechMesh('ac_'+k,mir,mArm,p);
    // ---- chest: car-paint shell behind the bumper, V-tapering into a keeled graphite rib block; collar plates frame the head ----
    {const C=wipe(bn.chest);
      mech('chest',C);// rib block, vented side shells, neck well with its yoke and collar guards
      // back armour with the spine on the roof panel and the two arms that carry the front wheels (grow in when the panels are in place)
      const B=new THREE.Group();bn.chest.add(B);B.visible=false;B.userData.kin=[.84,.93];(root.userData.rob||(root.userData.rob=[])).push(B);mech('back',B);
      for(const s of[1,-1]){const A=new THREE.Group();bn.chest.add(A);A.visible=false;A.userData.kin=[.84,.93];root.userData.rob.push(A);const a=root.userData['arm'+s]=new THREE.Group();A.add(a);mech('warm',a,s<0)}
      // shoulder line round the neck with its blades (tools/mech-blender/build_traps.py)
      const Q=new THREE.Group();bn.chest.add(Q);Q.visible=false;Q.userData.kin=[.84,.93];root.userData.rob.push(Q);mech('trap',Q)}
    {// steel column with the emblem between the halves of the opened front (08c2)
      const Q=new THREE.Group(),q=new THREE.Group();bn.chest.add(Q);Q.add(q);q.visible=false;root.userData.chk=mech('keel',q);const L=[...chvParts(parts[0],1,mCarChrome,mPlate),...chvParts(parts[NL],-1,mCarChrome,mPlate)];root.userData.chv={q,L,K:-1};root.userData.noForm=L.filter(o=>o.k==='plate').map(o=>o.g)}
    // ---- neck: modelled in Blender: a faceted socket collar rises out of the chest top (fixed to the chest) around a column
    // of vertebra rings, overlapping chevron throat plates and side struts (moves with the neck); the head sits down on it with the neck tucked in ----
    const JM={graphite:mSk,dark:mSkD,silver:mJ,car:mCar},jm=(k,p,mir)=>{const m=mk(jointMeshGeo(k,mir),JM[JOINT_MESH[k].m]||mSk,p);m.userData.hard=1;return m};
    {const N=wipe(bn.neck),np=bn.neck.userData.rp||bn.neck.position;
      mech('collar',vis(bn.chest)).position.copy(np);mech('neck',N);}
    // ---- head: tools/mech-blender/build_heads.py; set back on the neck so the chin clears the chest panel when it looks down ----
    {const H0=wipe(bn.head),H=new THREE.Group();H.scale.setScalar(.95);H.position.set(0,-.015,-.02);H0.add(H);
      mech('head',H);// helmet, crest, brow, lids, lens eyes, face, ears (ac_head / c_head)
      if(typeof glow==='function')for(const k of[1,-1])glow(H,k*.095,.341,.25,.13,0x2fd0ff,.22)}
    // ---- waist: wider than before but still the narrow point of the V: dark core, layered ab plates, red obliques ----
    {const W=wipe(bn.waist);
      mech('waist',W)}// dark core with abdominal plates, two lapped plates round each side
    // ---- pelvis: one-piece T in car paint (belt bar over a keeled crotch stem), hinge housings for the thighs ----
    {const H=wipe(bn.hips);
      mech('hips',H)}// closed pelvis: belt with buckle and hip guards, pointed crotch plate, bearing collar for the waist drum
    for(const s of[1,-1]){
      // ---- shoulder: big angular car-paint shell over a graphite block, slim armoured upper arm ----
      {const S=wipe(bn.sh[s]);mech('sh',S,s<0)}// hinge and upper arm; layered pauldron with vented cheeks, bicep shield
      // ---- elbow + forearm: double hinge, pointed red elbow cap, chunky gauntlet with layered red top armour ----
      {const E=wipe(bn.el[s]);mech('el',E,s<0);(root.userData.BL||(root.userData.BL={}))[s]=armBlades(E,s,mSkD,mJ,mech)}// hinge, forearm; gauntlet in lapped plates, elbow guard (the door shield sits on the outer face)
      // ---- thigh: tapered graphite core, keeled red front plate with a gap, red hip armour on the outside ----
      {const T=wipe(bn.th[s]);
        mech('th',T,s<0)}// hip block and rams; two lapped front plates, vented hip fender, covers behind
      // ---- knee: clevis hinge under a big pointed knee cap ----
      {const K=wipe(bn.kn[s]);mech('kn',K,s<0)}// hinge, calf rams; knee hood and cap, shin guard with a raised spine, calf covers
      // ---- foot: long faceted foot, dark sole, sloped red toe cap, heel spur ----
      {const F=wipe(bn.ft[s]);mech('ft',F,s<0)}}// ankle hinge and sole; three-panel toe cap, heel spur
    // ---- hands: modelled in Blender: faceted palm and thumb root, keeled red back armour, silver knuckle guard, wrist stem with a
    // hinge barrel; every finger is a chain of faceted phalanges with hinge barrels at the knuckles, built on the game's own open
    // and fist joint chains. The left hand is the mirror of the right ----
    for(const s of[1,-1]){const Hd=wipe(bn.hand[s]),h=bn.hands[s];
      for(const g of[h.O,h.Fi])for(const c of[...g.children])g.remove(c);
      mech('hb',Hd,s<0);am('hand',Hd,s<0);mech('ho',h.O,s<0);mech('hf',h.Fi,s<0)}
    for(const [k,p,mir] of root.userData.gunAdd)mech(k,p,mir);// arm cannons of the ultimate: 19f
    flushD()}
  // no ball joints left anywhere on the frame: knuckle spheres in the hands become pinned hinge barrels
  if(bn)for(const s of[1,-1])bn.hand[s].traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry'){const r=o.geometry.parameters.radius;o.geometry=cylG(r*.9,r*1.7,16);o.rotation.set(0,0,PI/2)}});
  if(bn){const mR=mRed,mRD=mRedD;bn.hips.parent.traverse(o=>{if(!o.isMesh)return;const sw=new Map([[mR,mCar],[mRD,mCarBlack],[mChrome,mCar],[mGun,mCarbon],[mSil,mCarBlack]]);if(sw.has(o.material))o.material=sw.get(o.material)})}
  root.remove(C);return new THREE.Group()}
