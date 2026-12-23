// ---------- materials / helpers for the robot ----------
const GC={};
function rbox(w,h,d,b=.05){const k=w+','+h+','+d+','+b;if(GC[k])return GC[k];
  const a=w/2-b,c=h/2-b,s=new THREE.Shape();s.moveTo(-a,-c);s.lineTo(a,-c);s.lineTo(a,c);s.lineTo(-a,c);s.lineTo(-a,-c);
  const dd=Math.max(.002,d-2*b),g=new THREE.ExtrudeGeometry(s,{depth:dd,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:0,bevelSegments:1,curveSegments:1});
  g.translate(0,0,-dd/2);g.computeVertexNormals();g.userData.rb=[w,h,d];return GC[k]=g}
function sbox(w,h,d,r,m,seg=4,inn=0){const k='sb'+w+','+h+','+d+','+r+','+JSON.stringify(m)+seg+'i'+inn;const TS=seg>=4?[.332,.586,.801,1]:seg===2?[.55,1]:[1];if(GC[k])return GC[k];
  const H=[w/2,h/2,d/2],F=[[m.nx,m.px],[m.ny,m.py],[m.nz,m.pz]];r=Math.min(r,...[0,1,2].filter(a=>F[a][0]||F[a][1]).map(a=>H[a]*(F[a][0]&&F[a][1]?1:2)*.999));
  const lo=[0,1,2].map(a=>-H[a]+(F[a][0]?r:0)),hi=[0,1,2].map(a=>H[a]-(F[a][1]?r:0));
  const cl=[0,1,2].map(a=>{const c=[-H[a]];if(F[a][0])for(const t of TS)c.push(-H[a]+r*t);if(F[a][1])for(const t of TS.slice().reverse())c.push(H[a]-r*t);c.push(H[a]);if(inn)for(let q=1;q<=inn;q++)c.push(lo[a]+(hi[a]-lo[a])*q/(inn+1));return[...new Set(c.map(v=>+v.toFixed(6)))].sort((x,y)=>x-y)});
  const P=[],N=[],I=[],UV=[],AX=[[1,2,0],[2,0,1],[0,1,2]];
  for(let a=0;a<3;a++)for(const sg of[-1,1]){let u=AX[a][0],v=AX[a][1];if(sg<0){const t=u;u=v;v=t}const fl=F[a][sg>0?1:0],base=P.length/3,cu=cl[u],cv=cl[v];
    for(let j=0;j<cv.length;j++)for(let i=0;i<cu.length;i++){const q=[0,0,0];q[a]=sg*H[a];q[u]=cu[i];q[v]=cv[j];
      const c=[0,1,2].map(k=>Math.min(hi[k],Math.max(lo[k],q[k]))),dv=[q[0]-c[0],q[1]-c[1],q[2]-c[2]],L=Math.hypot(...dv);
      let o=q,n=[0,0,0];n[a]=sg;if(L>1e-7){o=[c[0]+dv[0]/L*r,c[1]+dv[1]/L*r,c[2]+dv[2]/L*r];if(fl)n=[dv[0]/L,dv[1]/L,dv[2]/L];else o[a]=q[a]}
      P.push(...o);N.push(...n);UV.push(q[u]*2,q[v]*2)}
    for(let j=0;j<cv.length-1;j++)for(let i=0;i<cu.length-1;i++){const A=base+j*cu.length+i,B=A+1,C=A+cu.length+1,D=A+cu.length;I.push(A,B,C,A,C,D)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);return GC[k]=g}
const std=(c,me,ro)=>new THREE.MeshStandardMaterial({color:c,metalness:me,roughness:ro});
const mRed=THREE.MeshPhysicalMaterial?new THREE.MeshPhysicalMaterial({color:0xa3122a,metalness:.45,roughness:.3,clearcoat:1,clearcoatRoughness:.08}):std(0xa3122a,.5,.32),mRedD=std(0x6d0c1b,.5,.4),mSil=std(0xb8bdc5,.85,.3),mFrame=std(0x2c2f35,.6,.5),mDark=std(0x1c1d21,.4,.6),
  mTire=std(0x141416,.1,.85),mChrome=std(0xe9edf2,1,.14),mGlass=std(0x18202c,.9,.08),mLight=new THREE.MeshBasicMaterial({color:0xd6ecff}),
  mTail=new THREE.MeshBasicMaterial({color:0xff2b2b}),mEye=new THREE.MeshBasicMaterial({color:0x5cc8ff}),mGrill=std(0x101114,.7,.4);
[mRed,mRedD,mGlass,mChrome,mDark,mGrill].forEach(m=>m.side=THREE.DoubleSide);
function mk(geo,mat,p,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
function grp(p,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
// ---- surface detail: panel-line / wear texture for the mechanical parts, clear-coated paint ----
const HAS_DOM=typeof document!=='undefined'&&!!THREE.CanvasTexture;
const panelTex=HAS_DOM?(()=>{const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  x.fillStyle='#d9d9d9';x.fillRect(0,0,S,S);for(let i=0;i<2600;i++){const v=200+Math.random()*55|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*S,Math.random()*S,1+Math.random()*2,1+Math.random()*2)}
  x.strokeStyle='#7d7d7d';x.lineWidth=2;[[0,64,S,64],[0,170,S,170],[90,0,90,64],[180,64,180,170],[40,170,40,S],[210,170,210,S]].forEach(l=>{x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke()});
  x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1;for(let i=0;i<40;i++){x.beginPath();const a=Math.random()*S,b=Math.random()*S;x.moveTo(a,b);x.lineTo(a+Math.random()*30-15,b+Math.random()*8-4);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.encoding=THREE.sRGBEncoding;return t})():null;
if(panelTex){[mFrame,mDark].forEach(m=>{m.map=panelTex;m.needsUpdate=true})}
const mBladeS=std(0xaab2bc,.8,.3),mBladeD=std(0x6c747e,.7,.35),mBladeE=std(0xeef1f4,.5,.22),mGun=std(0x4a4f57,.8,.35),mGlow=new THREE.MeshBasicMaterial({color:0x7fe0ff}),mAmber=new THREE.MeshBasicMaterial({color:0xffa31a}),
  mLamp=new THREE.MeshBasicMaterial({color:0xff5050}),mPlate=std(0xe9e6da,.1,.5),mCal=std(0xc81e1e,.5,.35),mRubber=std(0x0e0e10,0,.9);
if(panelTex){mGun.map=panelTex}
const cylG=(r,h,n=12)=>new THREE.CylinderGeometry(r,r,h,n);
const _pq=new Q4(),_up=new V3(0,1,0);
// a static hydraulic piston between two points of the same parent
function piston(p,a,b,r=.045){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),L=d.length();_pq.setFromUnitVectors(_up,d.clone().normalize());
  const at=(t,geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.position.copy(A).addScaledVector(d,t);m.quaternion.copy(_pq);m.castShadow=true;p.add(m)};
  at(.3,cylG(r*1.5,L*.58,10),mDark);at(.72,cylG(r*.75,L*.5,8),mChrome);at(.02,cylG(r*1.9,r*1.4,10),mGun);at(.98,cylG(r*1.6,r*1.4,10),mGun)}
function slats(p,n,x,y,z,w,h,d,dy,mat=mGun){for(let k=0;k<n;k++)mk(new THREE.BoxGeometry(w,h,d),mat,p,x,y+k*dy,z)}
function bolts(p,pts,axis='z',mat=mChrome){for(const q of pts){const m=mk(cylG(.022,.03,6),mat,p,q[0],q[1],q[2]);if(axis==='z')m.rotation.x=PI/2;else if(axis==='x')m.rotation.z=PI/2}}
// merge a group's direct meshes per material: same look, far fewer draw calls
const CAN_MERGE=!!(THREE.BufferGeometry&&THREE.BufferAttribute&&THREE.BufferGeometry.prototype.toNonIndexed);
function mergeMeshes(group){if(!CAN_MERGE)return;const by=new Map(),dk=new Map();
  for(const c of[...group.children]){if(!c.isMesh||c.userData.keep)continue;c.updateMatrix();const src=c.geometry.index?c.geometry.toNonIndexed():c.geometry,g=new THREE.BufferGeometry();
    for(const k of['position','normal','uv'])if(src.attributes[k])g.setAttribute(k,src.attributes[k].clone());g.applyMatrix4(c.matrix);
    if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv){g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))}
    // surface-detail children ride along onto the merged mesh of their host's material
    for(const k of[...c.children])if(k.userData.det){k.applyMatrix4(c.matrix);if(!dk.has(c.material))dk.set(c.material,[]);dk.get(c.material).push(k)}
    if(!by.has(c.material))by.set(c.material,[]);by.get(c.material).push(g);group.remove(c)}
  for(const [mat,gs] of by){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
    for(const g of gs){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);o+=c}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3));bg.setAttribute('uv',new THREE.BufferAttribute(U,2));bg.computeBoundingSphere();
    const m=new THREE.Mesh(bg,mat);m.castShadow=true;m.receiveShadow=true;group.add(m);for(const k of dk.get(mat)||[])m.add(k)}}
// soft glow sprites for lamps and eyes
const glowTex=HAS_DOM&&THREE.Sprite?(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})():null;
function glow(p,x,y,z,size,color,op=.75){if(!glowTex)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending}));s.position.set(x,y,z);s.scale.set(size,size,size);p.add(s)}

// mixer palette: blue cab, white drum, black fenders, hazard stripes
const mxBlue=THREE.MeshPhysicalMaterial?new THREE.MeshPhysicalMaterial({color:0x4b2c8f,metalness:.45,roughness:.3,clearcoat:1,clearcoatRoughness:.08}):std(0x4b2c8f,.45,.32);
const mxWhite=std(0xe6e4ec,.12,.42),mxBlack=std(0x1c1d20,.15,.8),mxFrame=std(0x3b4048,.65,.45);
const mxHaz=std(0xffffff,.2,.5);
if(HAS_DOM){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#f0b40a';x.fillRect(0,0,64,64);x.fillStyle='#16171a';
  for(let k=-64;k<128;k+=32){x.beginPath();x.moveTo(k,0);x.lineTo(k+16,0);x.lineTo(k+16-64,64);x.lineTo(k-64,64);x.fill()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,1);t.encoding=THREE.sRGBEncoding;mxHaz.map=t;mxHaz.needsUpdate=true}else mxHaz.color.setHex(0xf0b40a);
if(panelTex)mxFrame.map=panelTex;
[mxBlue,mxWhite,mxBlack].forEach(m=>m.side=THREE.DoubleSide);
// ---- mass-production units: shared grey frame, per-car paint ----
const mRed0=mRed,mRedD0=mRedD,mFrame0=mFrame;
const mFrameG=std(0x4e535b,.55,.48),mGunG=std(0x2e3238,.7,.4),mVisor=std(0x0c1016,.95,.06),mMono=new THREE.MeshBasicMaterial({color:0xff3b30}),mCaution=std(0xf2b01e,.25,.5);
if(panelTex){mFrameG.map=panelTex;mGunG.map=panelTex}
function paint(c){const m=THREE.MeshPhysicalMaterial?new THREE.MeshPhysicalMaterial({color:c,metalness:.5,roughness:.3,clearcoat:1,clearcoatRoughness:.08}):std(c,.5,.32);m.side=THREE.DoubleSide;return m}
function numMat(t){if(!HAS_DOM)return std(0xeeeeee,.1,.5);const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle='#e9e6da';x.fillRect(0,0,128,64);
  x.fillStyle='#f2b01e';x.fillRect(0,0,128,10);x.fillStyle='#16171a';x.font='bold 44px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,64,38);
  const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const m=std(0xffffff,.1,.5);m.map=tx;return m}
const GRUNT={
  g1:{no:'01',car:'대형 고급 세단',col:0x1a1c20,dk:0x0c0d10,kz:1.1,rs:1,style:'lux'},
  g2:{no:'02',car:'경차 해치백',col:0xe8eaec,dk:0xa9aeb4,kz:.9,rs:.9,style:'mini'},
  g3:{no:'03',car:'중형 세단',col:0xaeb3b9,dk:0x6c7279,kz:1.0,rs:1,style:'mid'},
  g4:{no:'04',car:'준중형 세단',col:0x4b5259,dk:0x2c3136,kz:.96,rs:0.96,style:'cpt'},
  g5:{no:'05',car:'준대형 세단',col:0x1f2c48,dk:0x141c2e,kz:1.05,rs:1,style:'grand'}};
for(const k in GRUNT){const v=GRUNT[k];v.m=paint(v.col);v.md=std(v.dk,.5,.4);v.md.side=THREE.DoubleSide;v.num=numMat(v.no)}
// Gundam-style hand: compact palm under a bevelled back plate, four 3-joint fingers with a graded natural curl, a big opposed thumb
function buildHand(Hd,s,mPalm,mBack,mFing,mJoint){
  mk(rbox(.17,.3,.44,.05),mPalm,Hd,0,-.15,0);mk(rbox(.05,.27,.42,.035),mBack,Hd,s*.1,-.14,0);mk(rbox(.07,.06,.44,.025),mBack,Hd,s*.075,-.285,0);
  mk(rbox(.13,.2,.13,.035),mPalm,Hd,-s*.05,-.17,.18);
  // wrist: a short block rising into the gauntlet so the hand never hangs loose below the forearm
  mk(rbox(.15,.2,.3,.04),mJoint,Hd,0,.06,0);
  const O=grp(Hd),Fi=grp(Hd);
  // one finger: joints nested in a scratch chain, then each phalanx is baked flat into the hand group (so the hand can still be merged)
  const chain=(G,base,rx,ry,angs,lens,w,d)=>{const o=new THREE.Object3D();o.position.set(...base);o.rotation.set(rx,ry,0);let cur=o;const segs=[];
    angs.forEach((a,i)=>{const j=new THREE.Object3D();j.rotation.z=-s*a;cur.add(j);const m=new THREE.Object3D();m.position.y=-lens[i]/2;j.add(m);segs.push(m);const n=new THREE.Object3D();n.position.y=-lens[i];j.add(n);cur=n});
    o.updateMatrixWorld(true);segs.forEach((m,i)=>{const k=1-.07*i,me=mk(rbox(w*k,lens[i]+.004,d*k,.016),mFing,G,0,0,0);m.matrixWorld.decompose(me.position,me.quaternion,me.scale)})};
  const FZ=[.16,.053,-.053,-.16],FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]];
  FZ.forEach((fz,f)=>{chain(O,[-s*.01,-.3,fz],-fz*.25,0,[.14+.07*f,.22+.06*f,.18+.05*f],FL[f],.085,f===3?.08:.092);
    chain(Fi,[-s*.01,-.3,fz],0,0,[1.45,1.6,1.2],FL[f],.085,f===3?.08:.092)});
  // thumb: rooted low on the palm face beside the index, lying along it with a light inward bend; in the fist it lies across the curled fingers
  chain(O,[-s*.07,-.17,.18],-.05,0,[.12,.12],[.17,.09],.09,.09);
  chain(Fi,[-s*.17,-.33,.22],1.5,0,[.12,.1],[.1,.085],.085,.085);
  Fi.visible=false;return{O,Fi}}
const HIP=2.33,KEYS=[0,.08,.18,.32,.52,.74,1],NK=KEYS.length-1;
function polyG(pts,d,b=.04){const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.lineTo(pts[0][0],pts[0][1]);
  const dd=Math.max(.002,d-2*b),g=new THREE.ExtrudeGeometry(s,{depth:dd,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(0,0,-dd/2);g.computeVertexNormals();return g}
function bumperF(g,o){// nose-local: face at z=.12, nose spans y -.33..+.41
  const P=o.P,D=.075,zc=.12+D/2,zf=.12+D,yb0=-.33,yb1=o.top??-.06,W=1.96,w=W/2-o.wI/2,ym=(o.y0+o.y1)/2,hI=o.y1-o.y0;
  mk(sbox(W,yb1-o.y1,D,.045,{py:1,pz:1,px:1,nx:1}),P,g,0,(yb1+o.y1)/2,zc);
  mk(sbox(W,o.y0-yb0,D,.045,{ny:1,pz:1,px:1,nx:1}),P,g,0,(o.y0+yb0)/2,zc);
  for(const s of[1,-1])mk(sbox(w,hI,D,.045,{pz:1,...(s>0?{px:1}:{nx:1})}),P,g,s*(o.wI/2+w/2),ym,zc);
  mk(new THREE.BoxGeometry(o.wI,hI,.02),mGrill,g,0,ym,.13);// recessed intake back
  for(const s of[1,-1])mk(new THREE.BoxGeometry(.03,hI,D-.01),mDark,g,s*(o.wI/2-.015),ym,zc-.005);// intake side walls
  if(o.slat)for(let k=0;k<o.slat;k++)mk(new THREE.BoxGeometry(o.wI-.06,.018,.03),o.slatM||mGun,g,0,o.y0+hI*(k+1)/(o.slat+1),.16);
  if(o.vbar)for(let k=0;k<o.vbar;k++)mk(new THREE.BoxGeometry(.022,hI-.02,.03),o.slatM||mChrome,g,-o.wI/2+o.wI*(k+.5)/o.vbar,ym,.16);
  if(o.mesh)for(let i=0;i<Math.floor(o.wI/.1);i++)for(let j=0;j<2;j++)mk(new THREE.BoxGeometry(.03,.03,.02),mGun,g,-o.wI/2+.07+i*.1+(j%2)*.05,ym+(j?-.035:.035),.15,0,0,PI/4);
  for(const s of[1,-1]){const fx=s*(o.wI/2+w*.48);
    if(o.fog==='amber'){mk(new THREE.BoxGeometry(.2,.05,.012),mDark,g,fx,ym,zf+.004);mk(new THREE.BoxGeometry(.16,.03,.01),mAmber,g,fx,ym,zf+.01)}
    else if(o.fog==='round'){mk(cylG(.055,.012,14),mDark,g,fx,ym,zf+.004,PI/2);mk(cylG(.035,.012,12),mLight,g,fx,ym,zf+.01,PI/2)}
    else if(o.fog==='vent'){for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.025,hI*.7,.015),mDark,g,fx+(k-1)*.06*s,ym,zf+.005)}
    else if(o.fog){mk(new THREE.BoxGeometry(.2,.075,.012),o.fog==='chrome'?mChrome:mDark,g,fx,ym,zf+.004);mk(new THREE.BoxGeometry(.13,.035,.01),mLight,g,fx,ym,zf+.01)}}
  if(o.lip)mk(sbox(o.lip==='split'?1.86:1.7,.025,.11,.012,{pz:1,px:1,nx:1}),mDark,g,0,yb0-.0125,zf-.04);
  mk(new THREE.BoxGeometry(.4,.11,.012),mPlate,g,0,ym,zf+.012);mk(new THREE.BoxGeometry(.44,.13,.01),mDark,g,0,ym,zf+.004)}
function bumperR(g,s,o){// tail-half-local: rear face at z=-o.d/2, tail spans y -.33..+.41, outer side is +x for s>0
  const P=o.P,D=.065,zr=-o.d/2,O=s>0?{px:1}:{nx:1},yt=-.08,yd=-.245;
  mk(sbox(.98,yt-yd,D,.045,{nz:1,py:1,...O}),P,g,0,(yt+yd)/2,zr-D/2);
  mk(sbox(.98,yd+.33,D*.7,.035,{nz:1,ny:1,...O}),mDark,g,0,(yd-.33)/2,zr-D*.35);// diffuser, set back a step
  for(const x of[.1,.22,.34])mk(new THREE.BoxGeometry(.014,yd+.33-.01,.05),mGun,g,-s*x,(yd-.33)/2,zr-D*.7-.015);
  mk(new THREE.BoxGeometry(.15,.028,.012),mTail,g,s*.36,-.15,zr-D-.004);
  if(o.pipe!==false){mk(sbox(.22,.065,.03,.02,{nz:1,px:1,nx:1,py:1,ny:1}),mChrome,g,s*.27,-.29,zr-D*.7-.012);mk(new THREE.BoxGeometry(.17,.035,.01),mDark,g,s*.27,-.29,zr-D*.7-.03)}}
function gruntNose(g,st,mP){
  const L=(x,y,w,h,rz=0)=>mk(new THREE.BoxGeometry(w,h,.04),mLight,g,x,y,.125,0,0,rz);
  if(st==='lux'){// crest grille with diamond mesh, twin-line lamps
    mk(polyG([[-.36,.24],[.36,.24],[.32,-.06],[0,-.3],[-.32,-.06]],.06,.02),mGrill,g,0,.02,.12);
    for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)if(Math.abs(i)*.09<.3-j*.05)mk(new THREE.BoxGeometry(.05,.05,.02),mChrome,g,i*.09,.16-j*.1,.155,0,0,PI/4);
    for(const s of[1,-1]){L(s*.7,.2,.5,.025,s*.04);L(s*.7,.13,.5,.025,s*.04);mk(new THREE.BoxGeometry(.5,.12,.02),mDark,g,s*.7,.165,.12)}
    bumperF(g,{P:mP,wI:1.2,y0:-.28,y1:-.14,slat:2,slatM:mChrome,fog:'chrome'});mk(new THREE.BoxGeometry(1.7,.015,.012),mChrome,g,0,-.1,.201)}
  else if(st==='grand'){// wide grille with vertical chrome bars, slim lamps
    mk(new THREE.BoxGeometry(1.2,.26,.04),mGrill,g,0,.05,.12);for(let k=0;k<13;k++)mk(new THREE.BoxGeometry(.025,.24,.05),mChrome,g,-.54+k*.09,.05,.13);
    mk(new THREE.BoxGeometry(1.24,.03,.05),mChrome,g,0,.19,.13);for(const s of[1,-1]){mk(polyG([[0,.06],[.3,.08],[.32,-.02],[.04,-.05]],.04,.01),mLight,g,s>0?.64:-.96,.17,.12);}bumperF(g,{P:mP,wI:1.1,y0:-.28,y1:-.14,vbar:9,fog:'amber'})}
  else if(st==='mid'){// trapezoid grille with three chrome bars, swept lamps
    mk(polyG([[-.5,.15],[.5,.15],[.44,-.04],[-.44,-.04]],.05,.02),mGrill,g,0,0,.12);for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.9-k*.04,.03,.04),mChrome,g,0,.1-k*.055,.15);
    for(const s of[1,-1]){mk(polyG(s>0?[[0,.08],[.42,.16],[.4,0],[.05,-.04]]:[[0,.16],[.42,.08],[.37,-.04],[.02,0]],.04,.01),mLight,g,s>0?.5:-.92,.06,.12);}
    bumperF(g,{P:mP,wI:1.0,y0:-.28,y1:-.13,slat:2,slatM:mGun,fog:'lamp',lip:1})}
  else if(st==='cpt'){// dark hex grille with dot pattern, sharp thin lamps, sporty lower lip
    mk(polyG([[-.42,.15],[.42,.15],[.52,.06],[.4,-.04],[-.4,-.04],[-.52,.06]],.05,.02),mGrill,g,0,0,.12);
    for(let i=-4;i<=4;i++)for(let j=0;j<2;j++)mk(new THREE.BoxGeometry(.035,.035,.02),mGun,g,i*.1+(j%2)*.05,.09-j*.08,.155,0,0,PI/4);
    for(const s of[1,-1]){L(s*.72,.2,.46,.04,-s*.12);}
    bumperF(g,{P:mP,wI:1.36,y0:-.3,y1:-.12,mesh:true,fog:'vent',lip:'split'})}
  else{// mini: slim upper slot, tall rounded lamps, big lower intake
    mk(new THREE.BoxGeometry(.6,.05,.04),mGrill,g,0,.18,.12);for(const s of[1,-1]){mk(cylG(.1,.04,16),mLight,g,s*.7,.13,.125,PI/2);mk(cylG(.13,.03,16),mChrome,g,s*.7,.13,.115,PI/2);mk(new THREE.BoxGeometry(.1,.04,.03),mAmber,g,s*.7,-.04,.125)}
    bumperF(g,{P:mP,wI:1.0,y0:-.28,y1:-.12,slat:3,slatM:mGun,fog:'round'})}
  glow(g,.7,.15,.2,.45,0xd8f0ff,.5);glow(g,-.7,.15,.2,.45,0xd8f0ff,.5)}
function gruntTail(g,s,st,mP){
  const T=(x,y,w,h)=>mk(new THREE.BoxGeometry(w,h,.04),mTail,g,x,y,-.125);
  if(st==='lux'){T(s*.1,.17,.75,.025);T(s*.1,.1,.75,.025);mk(new THREE.BoxGeometry(.76,.14,.02),mDark,g,s*.1,.135,-.12)}
  else if(st==='grand'){T(0,.14,.98,.05);mk(new THREE.BoxGeometry(.3,.12,.03),mTail,g,s*.33,.04,-.125)}
  else if(st==='mid'){mk(polyG([[0,.1],[.34,.12],[.36,-.04],[.08,-.06]],.05,.01),mTail,g,s>0?.12:-.48,.08,-.12);mk(new THREE.BoxGeometry(.5,.02,.03),mChrome,g,-s*.2,.13,-.125)}
  else if(st==='cpt'){T(-s*.12,.16,.75,.03);mk(polyG([[0,.08],[.24,.08],[.2,-.05],[0,-.05]],.05,.01),mTail,g,s>0?.18:-.42,.1,-.12)}
  else{mk(new THREE.BoxGeometry(.12,.4,.05),mTail,g,s*.42,.08,-.12);mk(new THREE.BoxGeometry(.5,.18,.03),mGlass,g,-s*.12,.22,-.125)}
  bumperR(g,s,{P:mP,d:.27,pipe:st!=='mini'});if(st==='lux'||st==='grand')mk(new THREE.BoxGeometry(.9,.015,.012),mChrome,g,0,-.12,-.206);
  mk(new THREE.BoxGeometry(.21,.12,.02),mPlate,g,-s*.38,.0,-.145)}
// armour block: rounded edges and faces that swell out like pressed plate (centre of each face bulges, edges stay put)
function armorG(w,h,d,r,seg,tb=1,tt=1){const k='ar'+w+','+h+','+d+','+r+','+seg+','+tb+','+tt;if(GC[k])return GC[k];const H=[w/2,h/2,d/2],mn=Math.min(w,h,d),B=mn*.07,
  base=sbox(w,h,d,r,{px:1,nx:1,py:1,ny:1,pz:1,nz:1},seg,seg>1?3:1),g=base.clone(),P=g.attributes.position.array;
  for(let i=0;i<P.length;i+=3){const t=[P[i]/H[0],P[i+1]/H[1],P[i+2]/H[2]].map(v=>Math.max(-1,Math.min(1,v)));for(let a=0;a<3;a++){const j=(a+1)%3,l=(a+2)%3;P[i+a]+=Math.sign(t[a])*Math.abs(t[a])**4*B*(1-t[j]*t[j])*(1-t[l]*t[l])}
    if(tb!==1||tt!==1){const f=tb+(tt-tb)*(P[i+1]/h+.5);P[i]*=f;P[i+2]*=f}}
  g.computeVertexNormals();const N=g.attributes.normal.array,acc=new Map();
  for(let i=0;i<P.length;i+=3){const key=Math.round(P[i]*2e4)+','+Math.round(P[i+1]*2e4)+','+Math.round(P[i+2]*2e4);let v=acc.get(key);if(!v)acc.set(key,v=[0,0,0,[]]);v[0]+=N[i];v[1]+=N[i+1];v[2]+=N[i+2];v[3].push(i)}
  for(const v of acc.values()){const L=Math.hypot(v[0],v[1],v[2])||1;for(const i of v[3]){N[i]=v[0]/L;N[i+1]=v[1]/L;N[i+2]=v[2]/L}}
  return GC[k]=g}
// ---------- curved car body ----------
// One smooth body surface per car (coke-bottle waist over the wheels, barrel sides tucking in at the sill, rounded shoulders,
// crowned bonnet sloping to the nose, rounded corners in plan). Every shell panel (bonnet, wings, doors, quarters, boot, nose,
// tail) is cut from that same surface, so in car mode the seams line up exactly; on the robot each panel is a curved armour shell.
const BODYP={speed:{A:.98,coke:.05,yc:.74,n:4.2,tuck:.06,ht:1.1,hood:.06,deck:.04,bul:.05,sh:.08},lux:{A:.98,coke:.02,yc:.76,n:5.2,tuck:.05,ht:1.1,hood:.05,deck:.03,bul:0,sh:.07},
  grand:{A:.98,coke:.025,yc:.76,n:5,tuck:.05,ht:1.1,hood:.05,deck:.03,bul:0,sh:.07},mid:{A:.98,coke:.03,yc:.75,n:4.6,tuck:.055,ht:1.1,hood:.06,deck:.04,bul:.015,sh:.075},
  cpt:{A:.98,coke:.035,yc:.74,n:4.4,tuck:.06,ht:1.1,hood:.07,deck:.04,bul:.02,sh:.08},mini:{A:.98,coke:.025,yc:.76,n:3.8,tuck:.06,ht:1.1,hood:.09,deck:.02,bul:0,sh:.09}};
const BZF=2.3;
function bodyA(z,P){const az=Math.abs(z);let a=P.A+P.coke*Math.exp(-(((az-1.45)/.42)**2))-.015*Math.exp(-((z/.5)**2));const rc=.17,e=az-(BZF-rc);if(e>0)a-=rc-Math.sqrt(Math.max(0,rc*rc-e*e));return a}
function bodyH(z,P){let h=P.ht;if(z>.62)h-=P.hood*Math.min(1,(z-.62)/1.44)**2;if(z<-1.1)h-=P.deck*Math.min(1,(-z-1.1)/.96)**2;const rc=.1,e=Math.abs(z)-(BZF-rc);if(e>0)h-=rc-Math.sqrt(Math.max(0,rc*rc-e*e));return h}
function bodyYb(z,P){return bodyH(z,P)-P.sh}
// arch flare: the side swells out round each wheel arch, fading out before the shoulder line
function bodyFl(z,y,P){let f=0;for(const ac of[1.45,-1.45]){const d=Math.hypot(z-ac,y-.42);if(d>.5&&d<.78)f=Math.max(f,.032*Math.sin((d-.5)/.28*PI))}return f*Math.min(1,Math.max(0,(bodyYb(z,P)-.06-y)/.12))}
function bodyX(z,y,P){const A=bodyA(z,P),H=bodyH(z,P),yc=P.yc;if(y>=yc){const t=Math.min(1,(y-yc)/(H-yc));return A*Math.pow(Math.max(0,1-Math.pow(t,P.n)),1/P.n)+bodyFl(z,y,P)}
  return A-P.tuck*((yc-y)/(yc-.32))**2+bodyFl(z,y,P)}
function bodyY(z,x,P,bul){const A=bodyA(z,P),H=bodyH(z,P),t=Math.min(1,Math.abs(x)/A);let y=P.yc+(H-P.yc)*Math.pow(Math.max(0,1-Math.pow(t,P.n)),1/P.n);
  if(bul&&z>.7){const u=Math.abs(x)/.42;if(u<1)y+=bul*(1-u*u)**2*Math.min(1,(z-.7)/.25)*Math.min(1,Math.max(0,(2.04-z)/.3))}return y}
function zSteps(z0,z1,st,extra=[]){const n=Math.max(2,Math.ceil(Math.abs(z1-z0)/st)),a=[];for(let i=0;i<=n;i++)a.push(z0+(z1-z0)*i/n);for(const e of extra)if(e>Math.min(z0,z1)&&e<Math.max(z0,z1))a.push(e);return[...new Set(a.map(v=>+v.toFixed(5)))].sort((p,q)=>p-q)}
// a thick shell from a grid of points rows[j][i]: smooth outer skin, inner skin set back by t, and side walls round the border
function shellG(rows,t=.035,cp=[0,0,0]){const nv=rows.length,nu=rows[0].length,n=nu*nv,O=new Float32Array(n*3);let k=0;for(const r of rows)for(const q of r){O[k++]=q[0];O[k++]=q[1];O[k++]=q[2]}
  const I=[];for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu+1,d=a+nu;I.push(a,b,c,a,c,d)}
  const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.BufferAttribute(O,3));g0.setIndex(I);g0.computeVertexNormals();let N=g0.attributes.normal.array;
  let dot=0;for(let v=0;v<n;v++){const x=O[v*3],y=O[v*3+1]-.6,z=O[v*3+2],zc=Math.max(-1.9,Math.min(1.9,z));dot+=N[v*3]*x+N[v*3+1]*y+N[v*3+2]*(z-zc)}
  const fl=dot<0;if(fl)for(let v=0;v<n*3;v++)N[v]=-N[v];
  const P=[],NN=[],II=[];const push=(x,y,z,a,b,c)=>{P.push(x-cp[0],y-cp[1],z-cp[2]);NN.push(a,b,c);return P.length/3-1};
  for(let v=0;v<n;v++)push(O[v*3],O[v*3+1],O[v*3+2],N[v*3],N[v*3+1],N[v*3+2]);
  for(let v=0;v<n;v++)push(O[v*3]-N[v*3]*t,O[v*3+1]-N[v*3+1]*t,O[v*3+2]-N[v*3+2]*t,-N[v*3],-N[v*3+1],-N[v*3+2]);
  for(let q=0;q<I.length;q+=3){const a=I[q],b=I[q+1],c=I[q+2];if(fl)II.push(a,c,b,a+n,b+n,c+n);else II.push(a,b,c,a+n,c+n,b+n)}
  // border walls
  const loop=[];for(let i=0;i<nu;i++)loop.push(i);for(let j=1;j<nv;j++)loop.push(j*nu+nu-1);for(let i=nu-2;i>=0;i--)loop.push((nv-1)*nu+i);for(let j=nv-2;j>0;j--)loop.push(j*nu);
  for(let e=0;e<loop.length;e++){const a=loop[e],b=loop[(e+1)%loop.length],A=[O[a*3],O[a*3+1],O[a*3+2]],B=[O[b*3],O[b*3+1],O[b*3+2]],Ai=[A[0]-N[a*3]*t,A[1]-N[a*3+1]*t,A[2]-N[a*3+2]*t],Bi=[B[0]-N[b*3]*t,B[1]-N[b*3+1]*t,B[2]-N[b*3+2]*t];
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=N[a*3],vy=N[a*3+1],vz=N[a*3+2];let wx=uy*vz-uz*vy,wy=uz*vx-ux*vz,wz=ux*vy-uy*vx;const L=Math.hypot(wx,wy,wz)||1;wx/=L;wy/=L;wz/=L;
    const i0=push(...A,wx,wy,wz),i1=push(...B,wx,wy,wz),i2=push(...Bi,wx,wy,wz),i3=push(...Ai,wx,wy,wz);II.push(i0,i2,i1,i0,i3,i2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));g.setIndex(II);g.computeBoundingSphere();g.userData.shell=1;return g}
// side panel (s = +1 right / -1 left) between z0..z1 from the sill (or the wheel arch) up to the shoulder line
function bodySide(P,s,z0,z1,cp,ac){const ar=.5,ex=ac!=null?[ac-ar,ac+ar,ac-ar-.002,ac+ar+.002,ac]:[];const zs=zSteps(z0,z1,.05,ex),nv=11,rows=[];
  const lo=z=>{if(ac==null)return .32;const d=Math.abs(z-ac);return d<=ar?.42+Math.sqrt(ar*ar-d*d):.32};
  for(let j=0;j<=nv;j++){const r=[];for(const z of zs){const a=lo(z),b=bodyYb(z,P),y=a+(b-a)*j/nv;r.push([s*bodyX(z,y,P),y,z])}rows.push(r)}return shellG(rows,.035,cp)}
// top panel between z0..z1 from x0 (0 = centre line) out to the shoulder line
function bodyTop(P,s,z0,z1,x0,cp,bul){const zs=zSteps(z0,z1,.05),nu=Math.max(4,Math.round((1-x0)*14)),rows=[];
  for(let j=0;j<=nu;j++){const r=[];for(const z of zs){const xb=bodyX(z,bodyYb(z,P),P),x=x0+(xb-x0)*j/nu;r.push([s*x,bodyY(z,x,P,bul),z])}rows.push(r)}return shellG(rows,.035,cp)}
// nose / tail wrap: the end of the body from z0 to z1, round the side(s) and over the top; sides = [1,-1] or [s]
function bodyWrap(P,sides,z0,z1,cp){const zs=zSteps(z0,z1,.03),rows=[],nv=8,nt=10;
  const sec=z=>{const out=[],yb=bodyYb(z,P),xb=bodyX(z,yb,P);for(const s of sides){const side=[];for(let j=0;j<=nv;j++){const y=.32+(yb-.32)*j/nv;side.push([s*bodyX(z,y,P),y,z])}
      const top=[];for(let j=1;j<=nt;j++){const x=xb*(1-j/nt);top.push([s*x,bodyY(z,x,P,0),z])}if(s===sides[0]){out.push(...side,...top)}else{out.push(...top.reverse().slice(1),[s*xb,yb,z],...side.slice(0,-1).reverse())}}return out};
  if(sides.length===2){// mirror order: right side up, over the top, left side down
    for(const z of zs){const yb=bodyYb(z,P),xb=bodyX(z,yb,P),r=[];for(let j=0;j<=nv;j++){const y=.32+(yb-.32)*j/nv;r.push([bodyX(z,y,P),y,z])}for(let j=1;j<2*nt;j++){const x=xb*(1-j/nt);r.push([x,bodyY(z,x,P,0),z])}for(let j=nv;j>=0;j--){const y=.32+(yb-.32)*j/nv;r.push([-bodyX(z,y,P),y,z])}rows.push(r)}}
  else for(const z of zs)rows.push(sec(z));
  return shellG(rows,.035,cp)}
// flat end cap (front face of the nose / back face of the tail)
function bodyCap(P,sides,z,cp){const sh=new THREE.Shape(),yb=bodyYb(z,P),xb=bodyX(z,yb,P),pts=[];
  const half=s=>{const a=[];for(let j=0;j<=8;j++){const y=.32+(yb-.32)*j/8;a.push([s*bodyX(z,y,P),y])}for(let j=1;j<=10;j++){const x=xb*(1-j/10);a.push([s*x,bodyY(z,x,P,0)])}return a};
  if(sides.length===2){pts.push(...half(1));pts.push(...half(-1).reverse().slice(1))}else{pts.push([0,.32],...half(sides[0]))}
  sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);const g=new THREE.ShapeGeometry(sh);g.translate(-cp[0],-cp[1],z-cp[2]);g.userData.shell=1;return g}
// ---------- hero factory: builds one transforming robot (skeleton, body, vehicle shell) ----------
function makeHero(type){
const VR=GRUNT[type]||null,KZ=VR?VR.kz:1,mRed=VR?VR.m:mRed0,mRedD=VR?VR.md:mRedD0,mFrame=VR?mFrameG:mFrame0,TRASH=new THREE.Group();
const DARMS=[],WELLS=[];const MIX=type==='mixer',HSC=MIX?1.4:1,CHUTE={},HIPh=MIX?3.69:3.08,LK=MIX?1.65:1.3,LF=MIX?1.75:1.49,SPD=!MIX&&!VR,SK=!MIX;// mass-production units share Chugo's skeleton (same height and proportions)
// speed hero proportions (heroic mecha rules): ~8 heads tall, crotch at ~54% of height, shin longer than thigh,
// forearm longer than upper arm (fingertips at mid-thigh), head sunk between the collar plates, shoulders ~half the height
const root=new THREE.Group();scene.add(root);
const rig=grp(root);
const bn={};
bn.hips=grp(rig,0,HIPh,0);bn.waist=grp(bn.hips,0,MIX?.38:.26,0);bn.chest=grp(bn.waist,0,.45,0);bn.neck=grp(bn.chest,0,SK?.85:1.02,SK?-.02:-.06);bn.head=grp(bn.neck,0,SK?.1:.14,0);
bn.sh={},bn.el={},bn.hand={},bn.th={},bn.kn={},bn.ft={},bn.hands={};
for(const s of[1,-1]){bn.sh[s]=grp(bn.chest,s*(SK?1.02:1.24),SK?.72:.74,0);bn.el[s]=grp(bn.sh[s],0,SK?-.8:-.92,0);bn.hand[s]=grp(bn.el[s],0,SK?-.88:-1.1,0);
  bn.th[s]=grp(bn.hips,s*.4,-.16,0);bn.kn[s]=grp(bn.th[s],0,-LK,0);bn.ft[s]=grp(bn.kn[s],0,-LF,0)}
if(!MIX){
// pelvis: tapers into a crotch block between the thighs
mk(polyG([[-.62,.2],[.62,.2],[.52,-.08],[.2,-.36],[-.2,-.36],[-.52,-.08]],.82),mFrame,bn.hips);
mk(rbox(1.16,.16,.9,.05),mRed,bn.hips,0,.15,0);mk(polyG([[-.2,.1],[.2,.1],[.12,-.12],[-.12,-.12]],.1,.02),mSil,bn.hips,0,.12,.47);
mk(polyG([[-.24,.0],[.24,.0],[.13,-.3],[-.13,-.3]],.1,.02),mSil,bn.hips,0,-.04,.43);
// waist: narrow and segmented
mk(rbox(.78,.24,.66,.07),mFrame,bn.waist,0,.07,0);mk(rbox(.92,.24,.74,.07),mFrame,bn.waist,0,.28,0);
mk(rbox(.2,.46,.1,.03),mRed,bn.waist,0,.17,.37);
// chest: broad V torso; the car's front end is bolted onto it
mk(polyG([[-.82,.32],[.82,.32],[.55,-.04],[-.55,-.04]],.78,.05),mFrame,bn.chest,0,.05,0);
mk(polyG([[-.9,.96],[.9,.96],[.92,.66],[.82,.32],[-.82,.32],[-.92,.66]],.84,.06),mFrame,bn.chest,0,0,0);
mk(polyG([[-.52,0],[.52,0],[.34,-.26],[-.34,-.26]],.1,.03),mSil,VR?TRASH:bn.chest,0,.3,.44);
mk(rbox(.9,.16,.4,.05),mRed,bn.chest,0,.98,-.16);
mk(new THREE.CylinderGeometry(.15,.19,.26,10),mDark,bn.neck,0,.08,0);
// head: red helmet, silver face, blue visor, swept fins
const HD=VR?TRASH:bn.head;
mk(rbox(.54,.46,.54,.09),mRed,HD,0,.27,-.02);
mk(polyG([[-.2,.16],[.2,.16],[.15,-.1],[0,-.17],[-.15,-.1]],.12,.02),mSil,HD,0,.17,.25);
mk(new THREE.BoxGeometry(.42,.07,.06),mEye,HD,0,.33,.3);mk(rbox(.52,.09,.14,.03),mRed,HD,0,.41,.22);
mk(new THREE.BoxGeometry(.06,.24,.4),mRed,HD,0,.56,0,-.3);
for(const s of[1,-1]){
  mk(rbox(.16,.42,.7,.05),mRedD,bn.hips,s*.64,-.02,0,0,0,s*.22);
  mk(rbox(.12,.4,.62,.04),mRedD,bn.waist,s*.47,.2,0);
  mk(new THREE.BoxGeometry(.05,.3,.22),mSil,HD,s*.29,.42,-.06,-.4,0,s*.22);mk(new THREE.CylinderGeometry(.1,.1,.06,12),mSil,HD,s*.28,.24,0,0,0,PI/2);
  for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.28,.04,.06),mSil,bn.chest,s*.62,.12+k*.08,.38,0,0,-s*.5);
  const sh=bn.sh[s];
  mk(new THREE.SphereGeometry(.27,12,8),mDark,sh,0,0,0);mk(rbox(.36,.34,.46,.06),mFrame,sh,-s*.22,0,0);
  mk(rbox(.42,.64,.44,.07),mFrame,sh,0,-.36,0).userData.tp=[.84,1];
  const el=bn.el[s];mk(new THREE.SphereGeometry(.2,10,8),mDark,el,0,0,0);
  mk(rbox(.46,.66,.5,.07),mFrame,el,0,-.36,0).userData.tp=[1,.86];mk(rbox(.56,.5,.6,.07),mRed,el,0,-.42,.02).userData.tp=[1.04,.88];mk(rbox(.08,.46,.5,.03),mSil,el,s*.3,-.42,.02);mk(rbox(.36,.3,.08,.03),mSil,el,0,-.42,.34);
  const hd=bn.hand[s];
  const th=bn.th[s];mk(new THREE.SphereGeometry(.27,10,8),mDark,th,0,0,0);
  mk(rbox(.52,.94,.58,.08),mFrame,th,0,-.48,0).userData.tp=[.8,1.04];mk(rbox(.44,.66,.12,.04),mSil,th,0,-.5,.3).userData.tp=[.72,1.05];
  const kn=bn.kn[s];mk(rbox(.4,.32,.22,.06),mRed,kn,0,.02,.31);
  mk(rbox(.58,.94,.62,.08),mFrame,kn,0,-.5,0).userData.tp=[1.06,.84];
  const ft=bn.ft[s];mk(rbox(.62,.24,1.05,.07),mFrame,ft,0,-.01,.14);mk(rbox(.62,.18,.32,.06),mRed,ft,0,.04,.6);
}
// ---------- robot detail pass ----------
if(VR){// mass-production head: rounded helmet, visor band with a single sliding eye, breathing grille, one antenna
  const H=bn.head;
  mk(rbox(.56,.4,.56,.13),mRed,H,0,.3,-.03);mk(rbox(.6,.1,.6,.04),mFrame,H,0,.17,-.03);
  mk(rbox(.5,.16,.08,.04),mGunG,H,0,.33,.26);mk(new THREE.BoxGeometry(.44,.09,.04),mVisor,H,0,.33,.3);
  mk(new THREE.SphereGeometry(.05,12,8),mMono,H,.07,.33,.3);glow(H,.07,.33,.34,.42,0xff4030,.8);
  mk(polyG([[-.17,.08],[.17,.08],[.12,-.1],[-.12,-.1]],.12,.02),mFrame,H,0,.13,.27);slats(H,3,0,.08,.335,.2,.018,.02,.035,mGunG);
  mk(rbox(.08,.1,.5,.03),mRed,H,0,.52,-.03);mk(rbox(.4,.26,.06,.02),mGunG,H,0,.28,-.31);
  for(const s of[1,-1]){mk(cylG(.12,.06,14),mGunG,H,s*.29,.28,0,0,0,PI/2);mk(cylG(.06,.07,10),mSil,H,s*.31,.28,0,0,0,PI/2)}
  mk(cylG(.014,.42,6),mSil,H,-.32,.5,-.08,-.25,0,.12);mk(new THREE.SphereGeometry(.03,6,4),mCaution,H,-.35,.71,-.13);
  // chest: armoured plate with intake slots and a unit number
  for(const s of[1,-1]){mk(cylG(.11,.3,12),mGunG,bn.sh[s],s*.3,-.05,.18,0,0,PI/2);mk(rbox(.26,.22,.3,.04),mGunG,bn.sh[s],s*.08,.26,-.22);mk(cylG(.07,.3,10),mSil,bn.sh[s],s*.08,.3,-.33,0,0,PI/2);mk(cylG(.11,.26,12),mGunG,bn.el[s],s*.32,-.52,0,0,0,PI/2)}
  // knees and toes get caution trim, shoulders carry the number
  for(const s of[1,-1]){mk(new THREE.BoxGeometry(.3,.03,.02),mCaution,bn.kn[s],0,.14,.43);mk(new THREE.BoxGeometry(.3,.03,.02),mCaution,bn.ft[s],0,.08,.76)}
}
{
  // head: mouth vents, cheek guards, chin, layered crest, antennae, back plate, visor glow
  const H=HD;
  slats(H,3,0,.08,.315,.18,.016,.02,.035,mDark);
  mk(rbox(.18,.06,.08,.02),mGun,H,0,.03,.27);
  mk(new THREE.BoxGeometry(.04,.16,.26),mSil,H,0,.62,-.07,-.3);mk(rbox(.4,.28,.06,.02),mRedD,H,0,.3,-.31);
  mk(new THREE.BoxGeometry(.44,.025,.02),mGlow,H,0,.33,.335);glow(H,0,.33,.36,.55,0x66ccff,.6);
  for(const s of[1,-1]){mk(rbox(.08,.18,.18,.02),mRed,H,s*.24,.17,.19,0,0,s*.15);
    mk(cylG(.13,.05,14),mGun,H,s*.29,.26,0,0,0,PI/2);mk(cylG(.07,.07,10),mChrome,H,s*.31,.26,0,0,0,PI/2);
    mk(cylG(.014,.34,6),mSil,H,s*.31,.47,-.1,-.45,0,-s*.25);mk(new THREE.SphereGeometry(.025,6,4),mGlow,H,s*.355,.62,-.18)}
  // neck: rings and cables
  for(let k=0;k<3;k++)mk(cylG(.17,.035,12),mGun,bn.neck,0,-.02+k*.07,0);
  for(const s of[1,-1])mk(cylG(.025,.3,6),mDark,bn.neck,s*.12,.08,-.08,.3,0,0);
  // chest: power core under the grille, ribs, collar trim, clavicle pistons
  const C=bn.chest;
  if(!VR){mk(cylG(.09,.05,6),mGlow,C,0,.15,.47,PI/2);mk(cylG(.12,.04,6),mChrome,C,0,.15,.455,PI/2);glow(C,0,.15,.52,.45,0x66ccff,.55)}
  mk(rbox(.95,.04,.42,.015),mSil,C,0,1.065,-.16);
  for(const s of[1,-1]){slats(C,3,s*.93,.38,0,.06,.05,.6,.11,mGun);piston(C,[s*.62,.86,.2],[s*1.02,.8,.2],.03);
    bolts(C,[[s*.75,.5,.43],[s*.75,.62,.43]])}
  // waist: abs, spine piston, side cables
  const W=bn.waist;
  for(const s of[1,-1])for(let k=0;k<3;k++)mk(rbox(.17,.08,.06,.02),mSil,W,s*.2,.05+k*.12,.385);
  piston(W,[0,-.05,-.37],[0,.45,-.37],.04);
  for(const s of[1,-1]){mk(cylG(.022,.42,6),mDark,W,s*.36,.2,.2,0,0,s*.12);mk(cylG(.022,.42,6),mDark,W,s*.36,.2,-.2,0,0,s*.12)}
  // hips: belt buckle, hip joint discs, rear plates
  const Hp=bn.hips;
  mk(cylG(.11,.05,8),mChrome,Hp,0,.15,.47,PI/2);mk(cylG(.065,.06,8),mRed,Hp,0,.15,.48,PI/2);
  mk(rbox(.9,.24,.06,.02),mGun,Hp,0,-.04,-.42);
  for(const s of[1,-1]){mk(cylG(.21,.06,16),mSil,Hp,s*.7,-.16,0,0,0,PI/2);mk(cylG(.11,.07,10),mGun,Hp,s*.72,-.16,0,0,0,PI/2);bolts(Hp,[[s*.3,.15,.47],[s*.45,.15,.47]])}
  for(const s of[1,-1]){
    // shoulder: rotator ring and bracket
    const S=bn.sh[s];mk(cylG(.3,.07,16),mGun,S,0,0,0,0,0,PI/2);mk(rbox(.12,.28,.3,.03),mGun,S,-s*.05,.2,0);
    // upper arm: bicep piston, inner plate, rear armour
    piston(S,[0,-.08,.25],[0,-.62,.25],.04);mk(rbox(.06,.5,.34,.02),mSil,S,-s*.23,-.36,0);mk(rbox(.36,.42,.08,.02),mRedD,S,0,-.36,-.25);
    // elbow: joint barrel with caps
    const E=bn.el[s];mk(cylG(.17,.32,14),mGun,E,0,0,0,0,0,PI/2);mk(cylG(.1,.36,10),mSil,E,0,0,0,0,0,PI/2);
    // forearm: wrist cuff, fins, light strip, rivets
    mk(cylG(.27,.08,14),mSil,E,0,-.7,0);
    mk(new THREE.BoxGeometry(.03,.28,.014),mGlow,E,.22,-.42,.326);mk(new THREE.BoxGeometry(.03,.28,.014),mGlow,E,-.22,-.42,.326);bolts(E,[[-.15,-.25,.34],[.15,-.25,.34],[-.15,-.58,.34],[.15,-.58,.34]]);
    mk(rbox(.46,.08,.56,.02),mGun,E,0,-.16,.02);
    bn.hands[s]=buildHand(bn.hand[s],s,mFrame,mSil,mDark,mGun);
    // thigh: hip barrel, outer armour, rear pistons, panel line
    const T=bn.th[s];mk(cylG(.2,.5,14),mGun,T,0,0,0,0,0,PI/2);mk(rbox(.06,.62,.44,.02),mRed,T,s*.28,-.48,0);mk(new THREE.BoxGeometry(.3,.015,.02),mDark,T,0,-.48,.365);
    piston(T,[s*.13,-.12,-.31],[s*.13,-.86,-.31],.04);piston(T,[-s*.13,-.12,-.31],[-s*.13,-.86,-.31],.04);
    // knee: barrel and centre cap
    const Kn=bn.kn[s];mk(cylG(.13,.5,14),mGun,Kn,0,0,0,0,0,PI/2);mk(cylG(.07,.03,8),mChrome,Kn,0,.02,.42,PI/2);
    // shin: calf armour, calf piston, inner vents
    mk(rbox(.44,.62,.08,.02),mGun,Kn,0,-.5,-.33);piston(Kn,[0,-.16,-.37],[0,-.84,-.37],.035);slats(Kn,5,-s*.3,-.7,0,.02,.04,.4,.09,mGun);
    // foot: ankle barrel, sole, toe split, ankle guard
    const F=bn.ft[s];mk(cylG(.16,.5,12),mGun,F,0,0,0,0,0,PI/2);mk(rbox(.64,.05,1.08,.02),mRubber,F,0,-.14,.14);
    mk(new THREE.BoxGeometry(.64,.02,.02),mDark,F,0,.04,.42);mk(rbox(.5,.16,.3,.03),mRed,F,0,.14,.18);mk(rbox(.3,.06,.12,.02),mSil,F,0,.11,.74)}
}
}else{
  // ===== mixer robot body: Blender-built heavy armour on the skeleton (MIXER_MESH r_<bone>), three-finger claws =====
  if(typeof mixerRobot==="function")mixerRobot(bn);
  // drum arms (guard only): telescoping arm from the upper back to each drum half when it swings out as a shield, driven every frame
  for(const s of[1,-1]){const arm={s,segs:[]};for(let k=0;k<2;k++){const o=new THREE.Mesh(cylG(.075,1,10),mxFrame),i2=new THREE.Mesh(cylG(.05,1,8),mChrome),j=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),mGun);
      o.castShadow=i2.castShadow=j.castShadow=true;root.add(o);root.add(i2);root.add(j);arm.segs.push({o,i:i2,j})}
    const cl=new THREE.Mesh(rbox(.42,.2,.36,.05),mGun);cl.castShadow=true;root.add(cl);arm.clamp=cl;DARMS.push(arm)}
  // hands: the shared Blender mechanics (open and fist fingers on the same joint chains) under white back plates
  {const mm=mechMat(0xe6ddd0,0,0xffb02e),mw=armorPaint(mixMats().white);for(const s of[1,-1]){const Hd=bn.hand[s],h=bn.hands[s]=buildHand(Hd,s,mxFrame,mxWhite,mDark,mGun),m=s<0;for(const g of[Hd,h.O,h.Fi])for(const c of[...g.children])if(c.isMesh)g.remove(c);
    mechMesh('m_hb',m,mm,Hd);mechMesh('m_ho',m,mm,h.O);mechMesh('m_hf',m,mm,h.Fi);mechMesh('am_hand',m,mw,Hd)}}
}
// arm cannons: stowed inside the forearms, the hands tuck up and the barrels slide out
const CAN={c:0},CN={},FLASH={},BLD={c:0},BL={};
if(!MIX)for(const s of[1,-1]){const g=CN[s]=grp(bn.el[s],0,-.38,0);
  if(!VR){// rotary gun: motor housing, receiver, side ammo drum + feed, spinning 6-barrel cluster with clamps
    mk(rbox(.32,.2,.32,.05),mRedD,g,0,.2,0);mk(cylG(.155,.24,18),mGun,g,0,.02,0);mk(cylG(.165,.05,18),mFrame,g,0,.15,0);mk(cylG(.165,.04,18),mChrome,g,0,-.1,0);
    mk(cylG(.13,.17,16),mGun,g,s*.215,.05,0,0,0,PI/2);mk(cylG(.135,.03,16),mRedD,g,s*.3,.05,0,0,0,PI/2);mk(cylG(.135,.03,16),mRedD,g,s*.13,.05,0,0,0,PI/2);
    mk(new THREE.BoxGeometry(.1,.07,.09),mDark,g,s*.13,-.05,0);for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.05,.012,.2),mDark,g,s*.05,.09-k*.035,-.1);
    mk(new THREE.BoxGeometry(.02,.22,.04),mGlow,g,-s*.16,.03,0);mk(new THREE.BoxGeometry(.05,.18,.05),mGun,g,0,.0,.15);
    const sp=new THREE.Group();sp.position.y=-.1;g.add(sp);g.userData.spin=sp;mk(cylG(.03,.56,8),mDark,sp,0,-.27,0);
    for(let k=0;k<6;k++){const a=k/6*2*PI;mk(cylG(.027,.52,10),mChrome,sp,Math.cos(a)*.072,-.27,Math.sin(a)*.072);mk(cylG(.03,.04,10),mDark,sp,Math.cos(a)*.072,-.53,Math.sin(a)*.072)}
    for(const y of[-.06,-.3,-.47])mk(cylG(.112,.035,18),y<-.4?mChrome:mFrame,sp,0,y,0);mk(cylG(.06,.03,12),mRedD,sp,0,-.38,0)}
  else{mk(cylG(.13,.56,16),mGun,g);mk(rbox(.3,.22,.3,.04),mRedD,g,0,.16,0);mk(cylG(.165,.1,16),mChrome,g,0,-.26,0);mk(cylG(.085,.11,12),mDark,g,0,-.27,0);
  for(let k=0;k<3;k++)mk(cylG(.142,.03,16),mFrame,g,0,-.04-k*.07,0);
  mk(new THREE.BoxGeometry(.02,.3,.04),mGlow,g,s*.135,-.02,0);mk(new THREE.BoxGeometry(.06,.24,.05),mGun,g,0,-.02,.13)}
  if(glowTex){const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0x9fe8ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));f.position.set(0,VR?-.42:-.66,0);f.scale.setScalar(VR?.9:1.1);g.add(f);FLASH[s]=f}}
if(!MIX)for(const s of[1,-1]){const g=BL[s]=grp(bn.el[s],s*.04,-.5,0);g.visible=false;
  const L=2.0,w=.34,sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(-w/2,-L);sh.lineTo(w/2,-L+.36);sh.lineTo(w/2,0);sh.closePath();
  const bg=new THREE.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1});bg.translate(0,0,-.015);bg.rotateY(PI/2);
  mk(bg,mBladeS,g,0,0,0);
  mk(new THREE.BoxGeometry(.045,L*.72,.07),mBladeD,g,0,-L*.42,.07);mk(new THREE.BoxGeometry(.05,L*.86,.02),mBladeE,g,0,-L*.45,-.16);
  mk(rbox(.15,.3,.3,.035),mFrame,g,0,.02,0);mk(rbox(.18,.05,.34,.02),mBladeS,g,0,-.15,0);mk(cylG(.045,.2,10),mDark,g,0,.14,0,0,0,PI/2)}
const ALLB=[bn.hips,bn.waist,bn.chest,bn.neck,bn.head];for(const s of[1,-1])ALLB.push(bn.sh[s],bn.el[s],bn.th[s],bn.kn[s],bn.ft[s]);
const AN=new Map();ALLB.forEach(o=>AN.set(o,{x:0,y:0,z:0}));for(const s of[1,-1])AN.set(bn.hand[s],{x:0,y:0,z:0});/* wrists are articulated too */
const POSB=[...ALLB,bn.hand[1],bn.hand[-1]];POSB.forEach(o=>o.userData.rp=o.position.clone());
// transform keys (car -> robot), checked offline so hands stay planted and feet stay above ground:
// 0 folded inside the closed car, 1 doors rise up out of the body with the arms behind them,
// 2 doors swing open as the arms come out, 3 hands slap the ground, 4 rear lifts with legs folded,
// 5 crouch on unfolded legs, 6 standing robot
const KR=[...Array(NK)].map(()=>new Map()),KP=[...Array(NK)].map(()=>new Map());
POSB.forEach(o=>{KR[0].set(o,[0,0,0]);KP[0].set(o,o.userData.rp.clone())});
KR[0].set(bn.hips,[PI/2,0,0]);KP[0].set(bn.hips,new V3(0,.6,.24));KP[0].set(bn.neck,new V3(0,.45,-.02));
KP[2].set(bn.hips,new V3(0,.72,.26));
KP[3].set(bn.hips,new V3(0,.9,.3));
KR[4].set(bn.hips,[2.07,0,0]);KR[4].set(bn.neck,[-1.0,0,0]);KP[4].set(bn.hips,new V3(0,2.0,.6));
KR[5].set(bn.hips,[.9,0,0]);KR[5].set(bn.waist,[.35,0,0]);KR[5].set(bn.chest,[.25,0,0]);KR[5].set(bn.neck,[-.9,0,0]);KP[5].set(bn.hips,new V3(0,1.3,.75));
const SDIR={};if(MIX){KP[3].set(bn.hips,new V3(0,1.1,.3));KP[4].set(bn.hips,new V3(0,2.65,.6));KP[5].set(bn.hips,new V3(0,2.15,.75))}else{KP[4].set(bn.hips,new V3(0,2.55,.7));KP[5].set(bn.hips,new V3(0,1.72,.85))}
for(const s of[1,-1]){
  KR[0].set(bn.ft[s],[PI/2,0,0]);
  KP[0].set(bn.sh[s],new V3(s*.66,-.33,0));KP[0].set(bn.el[s],new V3(0,-.6,0));KP[0].set(bn.hand[s],new V3(0,-.5,0));
  KP[0].set(bn.th[s],new V3(s*.32,-.16,0));KP[0].set(bn.kn[s],new V3(0,-.78,0));KP[0].set(bn.ft[s],new V3(0,-.8,0));
  
  KP[2].set(bn.sh[s],new V3(s*.85,-.12,-.1));KP[2].set(bn.el[s],new V3(0,-.66,0));KP[2].set(bn.hand[s],new V3(0,-.62,0));
  KR[3].set(bn.el[s],[-.2,0,0]);KP[3].set(bn.sh[s],bn.sh[s].userData.rp);KP[3].set(bn.el[s],bn.el[s].userData.rp);KP[3].set(bn.hand[s],bn.hand[s].userData.rp);
  KR[4].set(bn.th[s],[-2.37,0,s*.1]);KR[4].set(bn.kn[s],[2.5,0,0]);KR[4].set(bn.ft[s],[0,0,0]);
  KP[4].set(bn.th[s],bn.th[s].userData.rp);KP[4].set(bn.kn[s],bn.kn[s].userData.rp);KP[4].set(bn.ft[s],bn.ft[s].userData.rp);
  KR[5].set(bn.el[s],[-.1,0,0]);KR[5].set(bn.th[s],[-2.2,0,s*.1]);KR[5].set(bn.kn[s],[2.0,0,0]);KR[5].set(bn.ft[s],[-.7,0,0]);
  // shoulder keys as arm directions (chest space): swinging along a great circle keeps the hand off the ground
  SDIR[s]=[[0,-1,0],[0,-1,0],[.96,-.23,-.14],[.403,.759,.511],[.388,.895,.221],[.306,.322,.896]].map(d=>new V3(s*d[0],d[1],d[2]).normalize())}
function keyR(o,i){for(;i>0;i--)if(KR[i].has(o))return KR[i].get(o);return KR[0].get(o)}
function keyP(o,i){for(;i>0;i--)if(KP[i].has(o))return KP[i].get(o);return KP[0].get(o)}
// robot-only meshes sit folded and shrunk inside the closed car, then grow while their limb unfolds
const VIS=[];
function addVis(bone,w0,w1,min){min=1;const g=new THREE.Group();g.userData.vis=1;for(const c of[...bone.children])if(c.isMesh)g.add(c);bone.add(g);VIS.push({g,w0,w1,min})}
addVis(bn.hips,.32,.85,.5);addVis(bn.waist,.32,.85,.5);addVis(bn.chest,.32,.85,.5);addVis(bn.neck,.74,1,.5);addVis(bn.head,.74,1,.5);
for(const s of[1,-1]){addVis(bn.sh[s],.06,.32,.8);addVis(bn.el[s],.06,.32,.8);addVis(bn.hand[s],.06,.32,.8);addVis(bn.th[s],.32,.74,.85);addVis(bn.kn[s],.32,.74,.85);addVis(bn.ft[s],.32,.74,.85)}

// wheel
const tireG=new THREE.LatheGeometry([[.25,-.15],[.33,-.158],[.385,-.15],[.41,-.125],[.422,-.08],[.425,0],[.422,.08],[.41,.125],[.385,.15],[.33,.158],[.25,.15]].map(q=>new THREE.Vector2(q[0],q[1])),36),rimG=new THREE.CylinderGeometry(.26,.26,.32,32),lipG=new THREE.TorusGeometry(.262,.016,8,36),spokeG=new THREE.BoxGeometry(.33,.44,.06);
function wheel(){const g=new THREE.Group(),st=grp(g),sp=grp(st);mk(tireG,mTire,sp,0,0,0,0,0,PI/2);mk(rimG,mChrome,sp,0,0,0,0,0,PI/2);for(const x of[-.158,.158])mk(lipG,mChrome,sp,x,0,0,0,PI/2,0);mk(cylG(.2,.02,28),mGun,sp,0,0,0,0,0,PI/2);
  for(let k=0;k<5;k++){const s=mk(spokeG,mGrill,sp);s.rotation.x=k*2*PI/5}mk(new THREE.CylinderGeometry(.08,.08,.36,8),mSil,sp,0,0,0,0,0,PI/2);return{g,st,sp}}
// side panel with a real wheel arch (shape in car z/y, extruded across x)
function sideG(z0,z1,y0,y1,ac,ar,wy,th){const s=new THREE.Shape();s.moveTo(z0,y0);s.lineTo(ac-ar,y0);s.lineTo(ac-ar,wy);s.absarc(ac,wy,ar,PI,0,true);s.lineTo(ac+ar,y0);s.lineTo(z1,y0);s.lineTo(z1,y1);s.lineTo(z0,y1);s.lineTo(z0,y0);
  const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:16});g.translate(0,0,-th/2);g.rotateY(-PI/2);g.computeVertexNormals();return g}
// car shell parts: each part is fixed to one bone. Car offset is worked out from the folded pose,
// so during the change every panel moves with its bone and never floats free.
const parts=[],wheels=[],_eu=new THREE.Euler();
function zyG(pts,th){const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.lineTo(pts[0][0],pts[0][1]);
  const g=new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false});g.translate(0,0,-th/2);g.rotateY(-PI/2);g.computeVertexNormals();return g}
function part(g,cp,bone,rp,rr,rs,win,ord='XYZ',keepScale=false){if(!keepScale)rs=[1,1,1];g.matrixAutoUpdate=false;root.add(g);
  if(VR){cp=[cp[0],cp[1],cp[2]*KZ];if(!g.userData.ns){const inr=new THREE.Group();for(const c of[...g.children])inr.add(c);inr.scale.set(1,1,KZ);g.add(inr);g.userData.inr=inr}}
  const p={g,bone,w0:win[0],w1:win[1],carM:new THREE.Matrix4().compose(new V3(...cp),new Q4(),new V3(1,1,1)),pR:new V3(...rp),qR:new Q4().setFromEuler(_eu.set(rr[0],rr[1],rr[2],ord)),sR:new V3(...rs),pC:new V3(),qC:new Q4(),sC:new V3()};parts.push(p);return p}
if(!MIX){const BP=BODYP[VR?VR.style:'speed'];
{// nose: grille, 4 round lights, bumper — one solid piece
  const g=new THREE.Group();g.userData.ns=1;{const NCP=[0,.69,2.18];mk(bodyWrap(BP,[1,-1],2.06,BZF,NCP),mRed,g);mk(bodyCap(BP,[1,-1],BZF,NCP),mRed,g)}
  if(VR)gruntNose(g,VR.style,mRed);else{mk(new THREE.BoxGeometry(1.3,.3,.04),mGrill,g,0,.04,.12);
  for(let k=0;k<5;k++)mk(new THREE.BoxGeometry(1.24,.02,.05),mChrome,g,0,-.07+k*.055,.13);
  for(const x of[-.8,-.6,.6,.8])mk(new THREE.CylinderGeometry(.085,.085,.04,16),mLight,g,x,.04,.125,PI/2);
  for(const y of[.175,-.095])mk(new THREE.BoxGeometry(1.86,.025,.04),mChrome,g,0,y,.14);for(const s of[1,-1])mk(new THREE.BoxGeometry(.025,.295,.04),mChrome,g,s*.918,.04,.14);
  mk(sbox(1.9,.1,.1,.045,{pz:1,py:1,ny:1,px:1,nx:1}),mChrome,g,0,-.21,.17);for(const s of[1,-1])mk(sbox(.045,.1,.2,.022,{py:1,ny:1,...(s>0?{px:1}:{nx:1})}),mChrome,g,s*.99,-.21,.05);
  mk(sbox(1.84,.07,.035,.02,{pz:1,ny:1,px:1,nx:1}),mRed,g,0,-.295,.1375);mk(new THREE.BoxGeometry(1.0,.03,.01),mDark,g,0,-.295,.156)}
  part(g,[0,.69,2.18],bn.chest,[0,.64,.54],[.1,0,0],[1,1,1],[.34,.46]).bump=new V3(0,0,.4)}
{const g=new THREE.Group();mk(new THREE.BoxGeometry(1.68,.08,1.44),mDark,g);part(g,[0,.33,1.34],bn.chest,[0,.5,0],[0,0,0],[.5,1,.45],[.32,.85],'XYZ',true)}
{const g=new THREE.Group();{const rows=[];for(let j=0;j<=16;j++){const r=[];for(let i=0;i<=14;i++){const z=-.65+.8*j/16,u=-1+2*i/14,q=(z+.25)/.4,hw=.91-.03*q*q;r.push([u*hw,1.59+.045*(1-u*u)-.025*q*q,z])}rows.push(r)}mk(shellG(rows,.04,[0,1.1,0]),mRed,g)}
  mk(new THREE.BoxGeometry(1.7,.04,.67),mGlass,g,0,.22,.37,.72);
  for(const s of[1,-1]){mk(new THREE.BoxGeometry(.07,.06,.67),mRed,g,s*.87,.22,.37,.72);}
  const cab=part(g,[0,1.1,0],bn.chest,[0,.55,-.48],[-PI/2+.12,0,0],[1,1,1],[.9,1]);
  // rear glass folds in under the roof once the roof is on the back
  const rg=new THREE.Group();if(VR&&VR.style==='mini'){mk(new THREE.BoxGeometry(1.82,.05,.75),mRed,rg,0,.245,-.15);mk(new THREE.BoxGeometry(1.7,.04,.46),mGlass,rg,0,.02,-.56,-1.307);mk(new THREE.BoxGeometry(1.8,.08,.08),mRed,rg,0,.25,-.53);mk(new THREE.BoxGeometry(1.5,.04,.12),mRed,rg,0,.285,-.47);mk(new THREE.BoxGeometry(.3,.025,.03),mLamp,rg,0,.285,-.535);for(const s of[1,-1]){mk(zyG([[.24,.21],[-.46,.21],[-.56,-.17],[.24,-.17]],.04),mGlass,rg,s*.87,0,0);mk(new THREE.BoxGeometry(.07,.08,.92),mRed,rg,s*.885,-.19,-.21);mk(zyG([[-.4,.25],[-.53,.25],[-.66,-.2],[-.52,-.2]],.06),mRed,rg,s*.89,0,0);mk(new THREE.BoxGeometry(.06,.05,.7),mRed,rg,s*.89,.23,-.14)}}else mk(new THREE.BoxGeometry(1.7,.04,.65),mGlass,rg,0,0,0,-.74);mk(new THREE.BoxGeometry(1.74,.05,.05),mRed,rg,0,.22,.24,-.74);if(!(VR&&VR.style==='mini'))for(const s of[1,-1])mk(zyG([[-.6,-.02],[-.6,.44],[-1.12,-.02]],.06),mRed,rg,s*.88,-.22,.86);
  const rw=part(rg,[0,1.32,-.86],bn.chest,[0,0,0],[0,0,0],[1,1,1],[.9,1]);
  const cm=new THREE.Matrix4().compose(cab.pR,cab.qR,cab.sR).multiply(new THREE.Matrix4().compose(new V3(0,.4,-.3),new Q4().setFromAxisAngle(new V3(1,0,0),.74),new V3(1,1,1)));
  cm.decompose(rw.pR,rw.qR,rw.sR)}
{const g=new THREE.Group();mk(new THREE.BoxGeometry(1.68,.1,1.72),mDark,g);part(g,[0,.33,-.24],bn.hips,[0,0,0],[0,0,0],[.5,1,.4],[.35,.75],'XYZ',true)}
const fenderG=sideG(.62,2.06,.32,1.02,1.45,.5,.42,.14),quarterG=sideG(-2.06,-.72,.32,1.02,-1.45,.5,.42,.14),wellG=new THREE.BoxGeometry(.04,.5,1.0);
for(const s of[1,-1]){
  {// bonnet half: the two halves meet exactly in car mode and part on the robot's chest
   const g=new THREE.Group();mk(bodyTop(BP,s,.62,2.06,0,[s*.49,1.06,1.34],BP.bul),mRed,g);
   part(g,[s*.49,1.06,1.34],bn.chest,[s*.5,1.02,.22],[0,0,0],[1,1,1],[.62,.76])}
  {const g=new THREE.Group();mk(bodySide(BP,s,.62,2.06,[s*.91,.67,1.34],1.45),mRed,g);{const wm=mk(wellG,mDark,g,-s*.1,0,.11);wm.userData.keep=1;wm.userData.s=s;wm.userData.x0=-s*.1;WELLS.push(wm)}
   const fp=part(g,[s*.91,.67,1.34],bn.chest,[s*1.28,1.08,0],[0,0,s*(PI/2+.32)],[1,1,1],[.55,.66]);fp.park=[0,.07];
   {const th=1.2;fp.parkM=new THREE.Matrix4().compose(new V3(s*(.91+.35*Math.sin(th)),1.02-.35*Math.cos(th),1.34),new Q4().setFromAxisAngle(new V3(0,0,1),s*th),new V3(1,1,1))}}
  {const w=wheel();w.g.userData.ns=1;wheels.push({w,front:true});const wf=part(w.g,[s*.86,.42,1.45],bn.chest,[s*1.2,.55,-.48],[0,0,0],[1,1,1],[.76,.88]);wf.park=[.12,.2];wf.parkM=new THREE.Matrix4().compose(new V3(s*.45,.5,.85),new Q4(),new V3(1,1,1))}
  {const g=new THREE.Group();mk(bodySide(BP,s,-.72,.62,[s*.91,.71,-.05]),mRed,g);mk(bodyTop(BP,s,-.72,.62,.84,[s*.91,.71,-.05]),mRed,g);mk(new THREE.BoxGeometry(.02,.04,1.3),mChrome,g,s*.062,.1,0);mk(new THREE.BoxGeometry(.03,.04,.16),mChrome,g,s*.08,.22,-.4);
   const dp=part(g,[s*.91,.71,-.05],bn.sh[s],[s*.28,-.52,.05],[-PI/2,0,0],[1,1,1],[.18,.32]);dp.park=[0,.08];dp.parkM=new THREE.Matrix4().compose(new V3(s*.91,1.3,-.05),new Q4(),new V3(1,1,1));
   // side window: part of the door in car mode, winds down into the door panel on the robot
   const wg=new THREE.Group();mk(zyG([[.65,.39],[.17,.81],[-.57,.81],[-.57,.39]],.04),mGlass,wg,-s*.02,0,0);mk(new THREE.BoxGeometry(.06,.05,.76),mRed,wg,0,.81,-.2);mk(new THREE.BoxGeometry(.06,.05,.66),mRed,wg,0,.6,.41,.72);mk(new THREE.BoxGeometry(.06,.42,.06),mRed,wg,0,.6,-.57);
   const wp=part(wg,[s*.91,.71,-.05],bn.sh[s],[0,0,0],[0,0,0],[1,1,1],[.18,.32]);wp.park=[0,.08];wp.parkM=new THREE.Matrix4().compose(new V3(s*.91,1.3,-.05),new Q4(),new V3(1,1,1));
   new THREE.Matrix4().compose(dp.pR,dp.qR,dp.sR).multiply(new THREE.Matrix4().compose(new V3(0,0,0),new Q4(),new V3(1,1,1))).decompose(wp.pR,wp.qR,wp.sR)}
  {const g=new THREE.Group();mk(bodySide(BP,s,-2.06,-.72,[s*.91,.67,-1.39],-1.45),mRed,g);mk(wellG,mDark,g,-s*.1,0,-.06);{const z0=VR&&VR.style==='mini'?-1.46:-1.1;mk(bodyTop(BP,s,z0,-.72,.84,[s*.91,.67,-1.39]),mRed,g)}
   part(g,[s*.91,.67,-1.39],bn.kn[s],[s*.36,-.25,0],[-PI/2,0,0],[1,1,1],[.32,.44])}
  {const g=new THREE.Group();if(VR&&VR.style==='mini'){mk(bodyTop(BP,s,-2.06,-1.46,0,[s*.49,1.06,-1.58]),mRed,g);mk(new THREE.BoxGeometry(.8,.3,.08),mRed,g,-s*.09,-.12,-.46)}else{mk(bodyTop(BP,s,-2.06,-1.1,0,[s*.49,1.06,-1.58]),mRed,g);mk(new THREE.BoxGeometry(.86,.03,.04),mChrome,g,0,.03,-.46)}
   if(VR&&VR.style==='cpt')mk(new THREE.BoxGeometry(.9,.05,.14),mRed,g,0,.08,-.4);
   part(g,[s*.49,1.06,-1.58],bn.kn[s],[-s*.05,-.48,.37],[PI/2,0,0],[1,1,1],[.46,.58]).bump=new V3(-s*.2,.3,.45)}
  {const g=new THREE.Group();mk(new THREE.BoxGeometry(.84,.08,1.34),mDark,g);part(g,[s*.42,.33,-1.39],bn.kn[s],[0,-.5,-.04],[PI/2,0,0],[.55,1,.6],[.32,.74],'XYZ',true)}
  {const w=wheel();w.g.userData.ns=1;wheels.push({w,front:false});part(w.g,[s*.86,.42,-1.45],bn.kn[s],[s*.31,-.31,.25],[-PI/2,0,0],[1,1,1],[.32,.44])}
  {const g=new THREE.Group();g.userData.ns=1;{const TCP=[s*.49,.69,-2.18];mk(bodyWrap(BP,[s],-BZF,-2.06,TCP),mRed,g);mk(bodyCap(BP,[s],-BZF,TCP),mRed,g)}if(VR)gruntTail(g,s,VR.style,mRed);else{mk(new THREE.BoxGeometry(.42,.12,.04),mTail,g,s*.13,.1,-.12);mk(sbox(.97,.1,.1,.045,{nz:1,py:1,ny:1,...(s>0?{px:1}:{nx:1})}),mChrome,g,-s*.005,-.2,-.17);mk(sbox(.045,.1,.2,.022,{py:1,ny:1,...(s>0?{px:1}:{nx:1})}),mChrome,g,s*.5,-.2,-.05);mk(sbox(.96,.075,.03,.02,{nz:1,ny:1,...(s>0?{px:1}:{nx:1})}),mRed,g,0,-.29,-.135);mk(new THREE.BoxGeometry(.2,.055,.01),mDark,g,s*.3,-.29,-.151)}
   part(g,[s*.49,.69,-2.18],bn.ft[s],[0,.1,-.52],[0,PI,0],[1,1,1],[.5,.62]).bump=new V3(0,-.4,-.4)}
}
}else{
  // ===== cab-over concrete mixer truck =====
  const big=w=>{w.st.scale.setScalar(1.2);return w};
  {// cab face -> chest
    const g=new THREE.Group();mk(sbox(2.12,1.1,.12,.06,{pz:1,px:1,nx:1}),mxBlue,g);
    for(let k=0;k<4;k++)mk(new THREE.BoxGeometry(1.1,.045,.03),mDark,g,0,.12+k*.09,.07);
    mk(new THREE.BoxGeometry(1.16,.24,.26),mxBlue,g,0,-.5,.06);mk(new THREE.BoxGeometry(1.0,.04,.04),mChrome,g,0,.5,.08);mk(new THREE.BoxGeometry(1.2,.06,.03),mChrome,g,0,-.04,.075);mk(new THREE.BoxGeometry(.5,.14,.02),mPlate,g,0,-.5,.2);
    part(g,[0,1.15,2.72],bn.chest,[0,.33,.62],[.05,0,0],[1,1,1],[.34,.48]).bump=new V3(0,0,.5)}
  for(const s of[1,-1]){// headlight units with the bumper ends: swing down into hip lights
    const g=new THREE.Group();mk(new THREE.BoxGeometry(.5,.62,.14),mxBlack,g,0,-.08,.04);mk(new THREE.BoxGeometry(.46,.2,.03),mChrome,g,-s*.02,.06,.125);mk(new THREE.BoxGeometry(.4,.15,.04),mLight,g,-s*.02,.06,.14);glow(g,-s*.02,.06,.2,.55,0xd8f0ff,.5);
    mk(new THREE.BoxGeometry(.14,.1,.04),mAmber,g,s*.1,-.2,.14);mk(new THREE.BoxGeometry(.5,.24,.26),mxBlue,g,0,-.3,.12);
    part(g,[s*.82,.85,2.72],bn.hips,[s*.66,.02,.42],[-.2,0,-s*.35],[1,1,1],[.36,.5]).bump=new V3(s*.3,0,.5)}
  {// windshield frame -> lower back plate
    const g=new THREE.Group();mk(new THREE.BoxGeometry(1.96,.9,.05),mGlass,g,0,0,0,-.08);
    mk(new THREE.BoxGeometry(2.12,.1,.12),mxBlue,g,0,.48,.02);mk(new THREE.BoxGeometry(2.12,.08,.14),mxBlue,g,0,-.47,.03);for(const s of[1,-1])mk(new THREE.BoxGeometry(.08,.98,.14),mxBlue,g,s*1.02,0,.01);
    for(const x of[-.6,0,.6])mk(new THREE.BoxGeometry(.55,.03,.03),mDark,g,x,-.36,.06,0,0,.15);
    part(g,[0,2.2,2.72],bn.chest,[0,.55,0],[0,0,0],[.2,.2,.2],[.62,.82],'XYZ',true)}
  {// roof with marker lamps -> upper back plate
    const g=new THREE.Group();mk(sbox(2.12,.1,1.56,.08,{py:1,pz:1,px:1,nx:1}),mxBlue,g);mk(new THREE.BoxGeometry(.3,.05,.12),mAmber,g,0,.07,.5);mk(new THREE.BoxGeometry(1.6,.03,1.0),mxFrame,g,0,.06,-.1);
    part(g,[0,2.72,2.0],bn.chest,[0,.4,-.52],[PI/2,PI,0],[1,1,1],[.72,.9],'YXZ')}
  {// upper cab back wall: tucks inside the chest
    const g=new THREE.Group();mk(new THREE.BoxGeometry(2.1,.9,.08),mxBlue,g);mk(new THREE.BoxGeometry(.6,.3,.02),mGlass,g,0,.1,-.062);part(g,[0,2.2,1.26],bn.chest,[0,.6,0],[0,0,0],[.3,.3,1],[.7,.9],'XYZ',true)}
  {const g=new THREE.Group();mk(new THREE.BoxGeometry(2.1,1.08,.08),mxBlue,g,0,-.04,.04);part(g,[0,1.2,1.28],bn.chest,[0,.5,0],[0,0,0],[.3,.3,1],[.7,.9],'XYZ',true)}
  {// chassis rails, deck, drum pedestal -> fold into the pelvis
    const g=new THREE.Group();for(const s of[1,-1])mk(new THREE.BoxGeometry(.14,.3,5.0),mxBlue,g,s*.55,0,0);for(let k=0;k<5;k++)mk(new THREE.BoxGeometry(1.1,.12,.12),mGun,g,0,0,-2+k*1.0);
    mk(new THREE.BoxGeometry(1.6,.06,2.8),mGun,g,0,.19,-.98);mk(new THREE.BoxGeometry(1.46,1.46,.3),mxBlue,g,0,.9,1.45);mk(new THREE.BoxGeometry(1.0,.3,.5),mGun,g,0,1.56,1.28);
    for(const s of[1,-1]){mk(new THREE.BoxGeometry(.06,.08,2.1),mxBlack,g,s*1.0,-.2,.75);mk(new THREE.BoxGeometry(.06,.08,2.1),mxBlack,g,s*1.0,-.42,.75);for(const z of[-.2,.75,1.7])mk(new THREE.BoxGeometry(.4,.3,.05),mGun,g,s*.8,-.3,z)}
    part(g,[0,.85,-.6],bn.hips,[0,0,0],[0,0,0],[.25,.25,.12],[.3,.75],'XYZ',true)}
  // drum: two halves that meet in truck mode, one half hangs behind each shoulder on the robot (open side in, no inner plate)
  for(const s of[1,-1]){const g=new THREE.Group(),dg=grp(g);dg.rotation.x=.1;const ts=s>0?0:PI,hc=(rt,rb,h,m,z)=>mk(new THREE.CylinderGeometry(rt,rb,h,24,1,true,ts,PI),m,dg,0,0,z,PI/2);
    for(let k=0;k<7;k++){const a=ts+.2+k*.42,z=-.68+k*.227;mk(new THREE.BoxGeometry(.04,.035,.5),mGun,dg,Math.sin(a)*.975,-Math.cos(a)*.975,z,0,0,a+PI)}
    hc(.97,.97,1.6,mxWhite,0);hc(.72,.97,.55,mxWhite,1.075);hc(.97,.52,1.0,mxWhite,-1.3);hc(.985,.985,.06,mGun,.3);
    mk(new THREE.CylinderGeometry(.72,.72,.14,24,1,false,ts,PI),mxBlue,dg,0,0,1.4,PI/2);mk(new THREE.CylinderGeometry(.53,.53,.14,24,1,false,ts,PI),mxBlue,dg,0,0,-1.87,PI/2);
    const p=part(g,[0,2.15,-.95],bn.chest,[s*1.2,.2,-2.3],[0,0,0],[1,1,1],[.6,.86]);p.qR.setFromUnitVectors(new V3(0,0,1),new V3(-s*.4,.78,.5).normalize());
    p.park=[.46,.6];p.parkM=new THREE.Matrix4().compose(new V3(s*.75,2.35,-1.0),new Q4().setFromAxisAngle(new V3(0,0,1),-s*.35),new V3(1,1,1));
    {const q=new Q4().setFromEuler(new THREE.Euler(-PI/2,-s*(PI/2+.1),0,'YXZ'));
      p.def={p:new V3(s*1.6,.3,1.55),q}}
    if(s<0)CHUTE.drum=p;mergeMeshes(dg)}
  {// drum core: solid filler seen through the seam and ends in truck mode; shrinks into the chest while the halves open
    const g=new THREE.Group(),dg=grp(g);dg.rotation.x=.1;const cc=(rt,rb,h,z)=>mk(new THREE.CylinderGeometry(rt,rb,h,24),mxWhite,dg,0,0,z,PI/2);
    cc(.94,.94,1.6,0);cc(.69,.94,.55,1.075);cc(.94,.5,1.0,-1.3);mk(cylG(.34,.04,16),mDark,dg,0,0,-1.95,PI/2);mergeMeshes(dg);
    part(g,[0,2.15,-.95],bn.chest,[0,.45,-.1],[0,0,0],[.04,.04,.04],[.44,.6],'XYZ',true)}
  {// discharge chute + hopper = the back cannon
    const g=new THREE.Group();mk(cylG(.2,1.2,14),mxBlue,g,0,0,.3,PI/2);mk(cylG(.26,.14,14),mGun,g,0,0,.92,PI/2);mk(cylG(.15,.16,12),mDark,g,0,0,.95,PI/2);
    mk(new THREE.BoxGeometry(.5,.07,1.0),mGun,g,0,-.2,.35);mk(new THREE.CylinderGeometry(.45,.18,.5,16,1,true),mxBlue,g,0,.35,-.35);mk(new THREE.CylinderGeometry(.42,.16,.48,16,1,true),mDark,g,0,.35,-.35);mk(cylG(.17,.02,12),mDark,g,0,.12,-.35);mk(new THREE.CylinderGeometry(.47,.47,.05,16,1,true),mGun,g,0,.6,-.35);mk(new THREE.BoxGeometry(.3,.3,.3),mGun,g,0,0,-.3);
    for(const s of[1,-1])mk(new THREE.BoxGeometry(.04,.3,.6),mxHaz,g,s*.21,0,.35);
    const p=part(g,[0,2.55,-3.05],bn.chest,[0,1.35,-.8],[-PI/2,0,0],[1,1,1],[.62,.82]);
    p.carM=new THREE.Matrix4().compose(new V3(0,2.55,-3.05),new Q4().setFromEuler(new THREE.Euler(.5,PI,0,'YXZ')),new V3(1,1,1));
    p.alt={p:new V3(.85,1.5,-.2),q:new Q4()};CHUTE.p=p}
  {// rear A-frame + ladder -> back skirt
    const g=new THREE.Group();for(const s of[1,-1]){mk(new THREE.BoxGeometry(.12,1.9,.12),mxBlue,g,s*.55,0,0,0,0,s*.2);mk(new THREE.BoxGeometry(.05,1.6,.05),mxBlue,g,s*.2,-.1,-.16)}
    mk(new THREE.BoxGeometry(1.3,.1,.12),mxBlue,g,0,.5,0);mk(new THREE.BoxGeometry(1.5,.1,.12),mxBlue,g,0,-.6,0);for(let k=0;k<6;k++)mk(new THREE.BoxGeometry(.4,.04,.04),mSil,g,0,-.8+k*.27,-.16);
    part(g,[0,1.8,-2.95],bn.chest,[0,.3,-.1],[0,0,0],[.15,.15,.15],[.55,.78],'XYZ',true)}
  const cfG=sideG(1.25,2.78,.55,1.2,1.95,.62,.5,.12),rfaG=sideG(-2.0,-.95,.5,1.25,-1.45,.6,.5,.1),rfbG=sideG(-3.05,-2.0,.5,1.25,-2.5,.6,.5,.1);
  for(const s of[1,-1]){
    {// door with big mirror and step -> upper-arm shield
      const g=new THREE.Group();mk(sbox(.1,1.47,1.52,.05,{pz:1,...(s>0?{px:1}:{nx:1})}),mxBlue,g,0,.01,0);mk(new THREE.BoxGeometry(.02,.55,.62),mGlass,g,s*.052,.3,.18);mk(new THREE.BoxGeometry(.02,.42,.16),mGlass,g,s*.052,.34,-.5);mk(new THREE.BoxGeometry(.02,1.3,.02),mDark,g,s*.052,0,-.3);
      mk(new THREE.BoxGeometry(.03,.05,.2),mDark,g,s*.056,-.15,-.3);mk(new THREE.BoxGeometry(.3,.04,.04),mDark,g,s*.18,.45,.5);mk(new THREE.BoxGeometry(.08,.5,.28),mDark,g,s*.36,.28,.55);
      mk(new THREE.BoxGeometry(.14,.1,.5),mxBlack,g,s*.02,-.72,.1);
      part(g,[s*1.01,1.925,2.02],bn.sh[s],[s*.4,-.75,0],[PI/2,0,0],[1,1,1],[.18,.32])}
    {// black cab fender with the front arch -> shoulder pad
      const g=new THREE.Group();mk(cfG,mxBlack,g,0,-.88,-2.0);mk(new THREE.BoxGeometry(.04,.5,1.1),mDark,g,-s*.07,-.05,-.05);
      part(g,[s*1.04,.874,2.0],bn.chest,[s*1.32,1.2,0],[0,0,s*(PI/2+.3)],[1,1,1],[.2,.34])}
    {const w=big(wheel());wheels.push({w,front:true});part(w.g,[s*.9,.5,1.95],bn.el[s],[0,-.4,0],[0,0,0],[.1,.1,.1],[.16,.34],'XYZ',true)}
    {// side tank: water tank on one side, fuel tank on the other -> forearm armour
      const g=new THREE.Group();
      if(s>0){mk(cylG(.32,1.0,16),mxBlue,g,0,0,0,PI/2);for(const z of[-.3,.3])mk(cylG(.335,.06,16),mxBlack,g,0,0,z,PI/2);mk(cylG(.08,.08,8),mGun,g,0,.33,0)}
      else{mk(rbox(.5,.55,.9,.05),mxBlack,g);mk(cylG(.08,.06,10),mChrome,g,0,.3,.25);for(const z of[-.25,.25])mk(new THREE.BoxGeometry(.52,.04,.04),mSil,g,0,0,z)}
      part(g,[s*.78,1.15,.42],bn.th[s],[0,-.5,0],[PI/2,0,0],[.12,.12,.12],[.28,.44],'XYZ',true)}
    {// tandem rear mudguards: flat covers over the rear wheels (slope down at the ends) -> calf / thigh guards
      const cover=(front)=>{const g=new THREE.Group();mk(new THREE.BoxGeometry(.52,.05,1.05),mxBlack,g);mk(new THREE.BoxGeometry(.52,.05,.26),mxBlack,g,0,-.07,front?.63:-.63,front?.62:-.62,0,0);
        mk(new THREE.BoxGeometry(.03,.05,1.0),mSil,g,s*.27,-.03,0);if(!front)mk(new THREE.BoxGeometry(.46,.4,.03),mxBlack,g,0,-.36,-.72);else mk(new THREE.BoxGeometry(.02,.05,.1),mAmber,g,s*.27,-.12,.6);return g};
      part(cover(true),[s*.9,1.1,-1.45],bn.kn[s],[s*.45,-.62,-.7],[-PI/2,0,0],[1,1,1],[.32,.44]);
      part(cover(false),[s*.9,1.1,-2.5],bn.th[s],[s*.45,-.36,-.7],[-PI/2,0,0],[1,1,1],[.3,.42]);
      {const w=big(wheel());wheels.push({w,front:false});part(w.g,[s*.9,.5,-1.45],bn.kn[s],[s*.45,-.62,-.15],[-PI/2,0,0],[1,1,1],[.32,.44])}
      {const w=big(wheel());wheels.push({w,front:false});part(w.g,[s*.9,.5,-2.5],bn.th[s],[s*.45,-.36,-.15],[-PI/2,0,0],[1,1,1],[.3,.42])}}
    {// rear lamp bar -> heel
      const g=new THREE.Group();mk(new THREE.BoxGeometry(.9,.3,.12),mxBlue,g);mk(new THREE.BoxGeometry(.3,.12,.03),mTail,g,s*.2,0,-.07);mk(new THREE.BoxGeometry(.12,.12,.03),mAmber,g,-s*.15,0,-.07);
      part(g,[s*.55,.85,-3.08],bn.ft[s],[0,.12,-.55],[0,PI,0],[1,1,1],[.5,.62]).bump=new V3(0,-.4,-.4)}
  }
  // cab corner skins: fold 180 deg on the grille seams into pockets behind the cab face (narrower chest)
  for(const s of[1,-1])part(new THREE.Group(),[s*.82,1.15,2.7945],bn.chest,[s*.82,.43,.68],[0,PI,0],[1,1,1],[.36,.5]);
  // door rear halves: fold round the front of the thighs
  for(const s of[1,-1])part(new THREE.Group(),[s*1.01,1.925,2.02],bn.th[s],[s*.47,-.9,.42],[PI,-s*PI/2,0],[1,1,1],[.18,.32]);
  for(const s of[1,-1])part(new THREE.Group(),[s*.82,2.2,2.6812],bn.chest,[s*.82,.42,.42],[0,PI,0],[1,1,1],[.36,.5]);
  for(const s of[1,-1])part(new THREE.Group(),[s*.85,1.2,1.36],bn.chest,[s*.85,.45,-.48],[0,-s*PI/2,0],[1,1,1],[.36,.5]);
  for(const s of[1,-1])part(new THREE.Group(),[s*.862,2.2,1.2],bn.chest,[s*.862,.45,-.69],[0,PI,0],[1,1,1],[.36,.5]);
  // spare chute extensions hung under the drum -> slide onto the shoulder cannon (longer barrel in robot mode)
  CHUTE.x=[[.9,.55,-.45],[-.9,.55,-.45]].map((c,k)=>part(new THREE.Group(),c,bn.chest,[.85,1.79,.367+k*.652],[0,0,0],[1,1,1],[.8+k*.06,.92+k*.06]));
}
if(MIX&&typeof mixerTruck==="function")mixerTruck(parts,wheels,root);
if(MIX&&typeof mixerLayout==="function"){mixerLayout(parts,bn);if(CHUTE.p)CHUTE.p.alt=null}
root.traverse(o=>{if(o.isMesh){o.castShadow=true}});
function setCarPose(){POSB.forEach(o=>{o.rotation.set(...KR[0].get(o));o.position.copy(KP[0].get(o))});for(const s of[1,-1])bn.sh[s].quaternion.setFromUnitVectors(DOWN,SDIR[s][0]);root.position.set(0,0,0);root.rotation.set(0,0,0);root.updateMatrixWorld(true)}
// ---------- car body detail pass (every panel is a car part, visible in both modes) ----------
if(VR){
  const PN=['nose','floorF','cabin','rearWin','floorM'];for(const s of['R','L'])for(const n of['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'])PN.push(n+s);
  const G=n=>{const g=parts[PN.indexOf(n)].g;return g.userData.inr||g};const lux=VR.style==='lux'||VR.style==='grand';
  const Cb=G('cabin');for(const s of[1,-1]){mk(new THREE.BoxGeometry(.6,.02,.03),mDark,Cb,s*.35,.08,.57,.72,0,0);mk(new THREE.BoxGeometry(.03,.025,.8),lux?mChrome:mDark,Cb,s*.9,.47,-.25)}
  
  if(lux)mk(new THREE.BoxGeometry(.05,.06,.12),mDark,Cb,0,.51,-.5);
  for(const s of[1,-1]){const sf=s>0?'R':'L';
    const Hd=G('hood'+sf);mk(new THREE.BoxGeometry(.012,.01,1.3),mDark,Hd,s*.42,.045,0);if(VR.style==='cpt'||VR.style==='mid')mk(new THREE.BoxGeometry(.012,.012,1.2),mDark,Hd,-s*.2,.045,0);
    const Fd=G('fender'+sf);mk(new THREE.BoxGeometry(.02,.05,.1),mAmber,Fd,s*.075,.1,.75);if(lux)mk(new THREE.BoxGeometry(.015,.03,.4),mChrome,Fd,s*.075,.16,-.4);
    const Dr=G('door'+sf);mk(rbox(.12,.1,.18,.02),mRed,Dr,s*.12,.44,.5);mk(new THREE.BoxGeometry(.1,.07,.02),mGlass,Dr,s*.12,.44,.405);mk(new THREE.BoxGeometry(.02,.035,.16),lux?mChrome:mDark,Dr,s*.075,.22,-.38);mk(new THREE.BoxGeometry(.02,.035,.16),lux?mChrome:mDark,Dr,s*.075,.22,.22);
    mk(new THREE.BoxGeometry(.012,.01,1.28),mDark,Dr,s*.074,-.12,0);if(lux)mk(new THREE.BoxGeometry(.02,.03,1.3),mChrome,Dr,s*.075,-.32,0);
    mk(new THREE.BoxGeometry(.05,.03,1.2),lux?mChrome:mDark,G('window'+sf),0,.4,.04);
    const Q=G('quarter'+sf);if(s<0)mk(cylG(.07,.02,14),mDark,Q,s*.075,.16,.56,0,0,PI/2);
    const Tk=G('trunk'+sf);if(VR.style!=='mini')mk(new THREE.BoxGeometry(.012,.01,.9),mDark,Tk,-s*.3,.045,0)}
}else if(!MIX){
  const PN=['nose','floorF','cabin','rearWin','floorM'];for(const s of['R','L'])for(const n of['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'])PN.push(n+s);
  const G=n=>parts[PN.indexOf(n)].g;
  // nose: lamp bezels, lenses, amber turn signals, vertical grille bars, emblem, lower intake, overriders, plate
  const N=G('nose');
  for(const x of[-.8,-.6,.6,.8]){mk(cylG(.1,.03,18),mChrome,N,x,.04,.12,PI/2);mk(cylG(.05,.03,12),mLight,N,x,.04,.13,PI/2);glow(N,x,.04,.2,.38,0xd8f0ff,.55)}
  for(const s of[1,-1])mk(new THREE.BoxGeometry(.16,.05,.03),mAmber,N,s*.74,-.125,.125);
  for(let k=1;k<8;k++)mk(new THREE.BoxGeometry(.02,.28,.03),mGun,N,-.52+k*.13,.04,.13);
  mk(new THREE.OctahedronGeometry(.06,0),mChrome,N,0,.05,.17);
  for(const s of[1,-1])mk(sbox(.07,.17,.07,.03,{pz:1,py:1,ny:1,px:1,nx:1}),mChrome,N,s*.36,-.21,.235);
  mk(new THREE.BoxGeometry(.4,.1,.012),mPlate,N,0,-.21,.226);
  // cabin: wipers, drip rails, antenna, third brake light
  const Cb=G('cabin');
  mk(new THREE.BoxGeometry(.8,.01,.42),mGlass,Cb,0,.507,-.22);mk(new THREE.BoxGeometry(.86,.01,.48),mDark,Cb,0,.498,-.22);
  for(const s of[1,-1]){mk(new THREE.BoxGeometry(.6,.02,.03),mDark,Cb,s*.35,.08,.57,.72,0,0);mk(new THREE.BoxGeometry(.03,.025,.8),mChrome,Cb,s*.9,.47,-.25)}
  mk(new THREE.BoxGeometry(.3,.03,.03),mLamp,Cb,0,.49,-.62);
  for(const s of[1,-1]){const sf=s>0?'R':'L';
    // hood: louvres on the power bulge, hood pins, panel line
    const Hd=G('hood'+sf);for(let k=0;k<4;k++)mk(new THREE.BoxGeometry(.28,.015,.04),mGun,Hd,-s*.32,.105,.1+k*.09);
    mk(cylG(.03,.03,8),mChrome,Hd,s*.38,.05,.6);
    // front fender: side marker, gills behind the arch, badge
    const Fd=G('fender'+sf);mk(new THREE.BoxGeometry(.02,.06,.1),mAmber,Fd,s*.075,-.01,.66);slats(Fd,3,s*.075,.05,-.55,.02,.025,.18,.06,mGun);mk(new THREE.BoxGeometry(.015,.04,.3),mChrome,Fd,s*.075,.2,-.35);
    // door: mirror, rocker trim, keyhole, lower panel line
    const Dr=G('door'+sf);mk(rbox(.12,.1,.18,.02),mRed,Dr,s*.12,.44,.5);mk(new THREE.BoxGeometry(.1,.07,.02),mGlass,Dr,s*.12,.44,.405);mk(cylG(.012,.1,6),mDark,Dr,s*.09,.41,.52,0,0,PI/2);
    mk(new THREE.BoxGeometry(.02,.05,1.3),mChrome,Dr,s*.075,-.34,0);mk(cylG(.015,.02,6),mChrome,Dr,s*.075,.22,-.52,0,0,PI/2);mk(new THREE.BoxGeometry(.012,.01,1.28),mDark,Dr,s*.074,-.2,0);
    // side window: chrome sill
    mk(new THREE.BoxGeometry(.05,.03,1.2),mChrome,G('window'+sf),0,.4,.04);
    // rear quarter: fuel door, red side marker
    const Q=G('quarter'+sf);if(s<0){mk(cylG(.075,.02,14),mGun,Q,s*.075,.16,.56,0,0,PI/2);mk(cylG(.05,.025,10),mChrome,Q,s*.078,.16,.56,0,0,PI/2)}mk(new THREE.BoxGeometry(.02,.06,.1),mLamp,Q,s*.075,0,-.6);
    // trunk: lock and panel line
    const Tk=G('trunk'+sf);mk(new THREE.BoxGeometry(.012,.01,.9),mDark,Tk,-s*.3,.045,0);if(s>0)mk(cylG(.02,.02,8),mChrome,Tk,-s*.44,.045,-.38);
    // tail: lamp segments, reverse lamp, exhaust tip, half plate
    const Tl=G('tail'+sf);for(let k=0;k<3;k++)mk(new THREE.BoxGeometry(.12,.08,.02),mLamp,Tl,s*(.0+k*.13),.1,-.135);
    mk(new THREE.BoxGeometry(.1,.06,.02),mPlate,Tl,s*.36,.1,-.135);mk(cylG(.04,.14,10),mChrome,Tl,s*.3,-.29,-.1,PI/2,0,0);mk(cylG(.027,.15,10),mDark,Tl,s*.3,-.29,-.1,PI/2,0,0);
    mk(new THREE.BoxGeometry(.21,.12,.02),mPlate,Tl,-s*.38,-.06,-.135)}
}
// small fittings (lamps, trims, louvres, pins, rails) follow the curved shell instead of floating at the old flat panel
if(!MIX){const BP=BODYP[VR?VR.style:'speed'],NM=['nose','floorF','cabin','rearWin','floorM'];for(const s of['R','L'])for(const n of['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'])NM.push(n+s);
  NM.forEach((n,i)=>{const b=n.replace(/[RL]$/,''),s=n.endsWith('L')?-1:1,p=parts[i];if(!p)return;const e=p.carM.elements,cx=e[12],cy=e[13],cz=e[14]/KZ;
    const kind=b==='hood'||b==='trunk'?'top':b==='fender'||b==='door'||b==='quarter'?'side':b==='cabin'?'roof':null;if(!kind)return;
    const L=[];p.g.traverse(c=>{if(c.isMesh&&!c.geometry.userData.shell&&c.parent===p.g)L.push(c)});
    for(const c of L){const q=c.position,X=q.x+cx,Y=q.y+cy,Z=q.z+cz;
      if(kind==='top'&&q.y>.025)q.y=bodyY(Z,X,BP,b==='hood'?BP.bul:0)-cy+(q.y-.04);
      else if(kind==='side'&&Math.abs(q.x)>.055&&Math.abs(q.x)<.1&&Y>.3&&Y<bodyYb(Z,BP)-.01)q.x=s*(bodyX(Z,Y,BP)-.91+(Math.abs(q.x)-.07));
      else if(kind==='roof'&&q.y>.44){const u=Math.min(1,Math.abs(X)/.91),qq=(Z+.25)/.4;q.y=1.59+.045*(1-u*u)-.025*qq*qq-cy+(q.y-.49)}}})}
for(const w of wheels){const sp=w.w.sp,st=w.w.st;
  for(let k=0;k<18;k++){const a=k/18*2*PI;mk(new THREE.BoxGeometry(.3,.04,.1),mRubber,sp,0,Math.cos(a)*.41,Math.sin(a)*.41,a,0,0)}
  for(let k=0;k<5;k++){const a=k/5*2*PI;mk(cylG(.018,.37,6),mChrome,sp,0,Math.cos(a)*.13,Math.sin(a)*.13,0,0,PI/2)}}
if(!VR&&!MIX&&typeof chugoCar==='function')chugoCar(root,parts,wheels,bn);
if(VR&&typeof gruntCar==='function')gruntCar(root,parts,wheels,VR,type);
if(VR&&typeof gruntBot==='function')gruntBot(root,parts,wheels,bn,VR);
// no plain boxes on the robot: every block-shaped part gets rounded, light-catching edges (big parts get a smoother roll)
{const A6={px:1,nx:1,py:1,ny:1,pz:1,nz:1};root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,m=o.material;if(!m||m.type==='MeshBasicMaterial'||m.transparent||m===mGlass||o.userData.hard)return;
  const d=g.type==='BoxGeometry'?[g.parameters.width,g.parameters.height,g.parameters.depth]:g.userData.rb;if(!d)return;const mn=Math.min(...d);if(mn<.04)return;
  const tp=o.userData.tp;o.geometry=mn>.1||tp?armorG(d[0],d[1],d[2],Math.min(.09,mn*.3),mn>.16?2:1,tp?tp[0]:1,tp?tp[1]:1):sbox(d[0],d[1],d[2],Math.min(.09,mn*.3),A6,1)})}
// collapse each group's meshes into one draw per material
for(const v of VIS)mergeMeshes(v.g);
for(const p of parts){mergeMeshes(p.g);if(p.g.userData.inr)mergeMeshes(p.g.userData.inr)}
for(const s of[1,-1]){mergeMeshes(bn.hands[s].O);mergeMeshes(bn.hands[s].Fi)}
for(const w of wheels){mergeMeshes(w.w.sp);mergeMeshes(w.w.st)}
if(!MIX)for(const s of[1,-1])mergeMeshes(CN[s]);
if(VR){// mass-production layout: hood chest plate, door wings on the back, all four wheels on the arms, nose on the lower back, fenders on the thighs, quarters on the calves
  const PN=['nose','floorF','cabin','rearWin','floorM'];for(const s of['R','L'])for(const n of['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'])PN.push(n+s);
  const P=n=>parts[PN.indexOf(n)];
  const set=(p,bone,pos,rot,win,ord='XYZ',bump)=>{p.bone=bone;p.pR.set(...pos);p.qR.setFromEuler(_eu.set(rot[0],rot[1],rot[2],ord));p.w0=win[0];p.w1=win[1];delete p.park;delete p.parkM;delete p.pk;p.bump=bump?new V3(...bump):undefined};
  {const h=[P('hoodR'),P('hoodL')];for(const x of h){x.w0=.62;x.w1=.76}}
  {const c=P('cabin'),r=P('rearWin');c.w0=r.w0=.35;c.w1=r.w1=.65;c.bump=r.bump=new V3(.08,.25,-.35)}
  {const n=P('nose');n.w0=.11;n.w1=.2;n.bump=new V3(.05,.27,.25)}
  for(const s of[1,-1]){const f=s>0?'R':'L';const h=P('hood'+f);h.w0=.39;h.w1=.63;h.bump=new V3(s*.24,.31,.41);const t=P('trunk'+f);t.w0=.41;t.w1=.51}
  const WING=[],RS=VR&&VR.rs||1;
  // roof half-width in chest space once it lies on the back (car parts keep their real size, so their extent is divided by the unit's robot scale)
  const roofX=()=>{let m=0;const v=new V3();for(const n of['cabin','rearWin']){const p=P(n),M=new THREE.Matrix4().compose(p.pR,p.qR,p.sR.clone().multiplyScalar(1/RS));for(const o of p.g.children){if(!o.isMesh)continue;o.updateMatrix();const Pp=o.geometry.attributes.position;
      for(let i=0;i<Pp.count;i++){v.fromBufferAttribute(Pp,i).applyMatrix4(o.matrix).applyMatrix4(M);if(v.y>.55)m=Math.max(m,Math.abs(v.x))}}}return m};
  for(const s of[1,-1]){const f=s>0?'R':'L';
    set(P('wheelF'+f),bn.sh[s],[s*0.5,-.05,.18],[0,0,0],[0,.12],'XYZ',[s*.5,-.4,0]);P('wheelF'+f).host=bn.chest;
    set(P('wheelR'+f),bn.el[s],[s*0.58,-.52,0],[0,0,0],[0,.12],'XYZ',[s*.44,.25,.36]);P('wheelR'+f).host=bn.kn[s];
    set(P('fender'+f),bn.th[s],[s*.44,-.3,0],[-PI/2,0,0],[.36,.66],'XYZ',[s*.55,.01,-.47]);P('fender'+f).host=bn.chest;
    set(P('tail'+f),bn.ft[s],[-s*.04,.12,.82],[0,PI,0],[.43,.54],'XYZ',[s*.29,.14,.2]);
    set(P('quarter'+f),bn.kn[s],[0,-.5,-.6],[-PI/2,s*PI/2,0],[.25,.44],'YXZ',[s*.06,.14,.43]);
    WING.push(()=>{// door wings: each door stands upright, rear end up, lying in the plane of the back (nothing stands out behind), opened a little outwards, above the wheel and clear of the roof;
     // its inner bottom (front) corner sits on a compact hinge right on the outer upper corner of the back, beside the roof corner; the side window slides down inside the door
     const dp=P('door'+f),wp=P('window'+f),al=1.05,S=new V3(1,.9,.85);dp.bone=wp.bone=bn.chest;
     const lb=new THREE.Box3(),v=new V3();dp.g.updateMatrix();for(const o of dp.g.children){if(!o.isMesh)continue;o.updateMatrix();const Pp=o.geometry.attributes.position;for(let i=0;i<Pp.count;i++)lb.expandByPoint(v.fromBufferAttribute(Pp,i).applyMatrix4(o.matrix))}
     const YW=1.4,e=new V3(Math.sin(YW)*s,0,-Math.cos(YW)),Q=new Q4().setFromAxisAngle(new V3(0,0,-1),s*.2).multiply(new Q4().setFromAxisAngle(e,-s*.04)).multiply(new Q4().setFromEuler(_eu.set(0,-s*YW,0))).multiply(new Q4().setFromEuler(_eu.set(PI/2,0,0))),rx=roofX(),H=new V3(s*(rx+.1),1.03,-.57),cor=new V3(0,lb.max.y,lb.max.z).multiply(S).multiplyScalar(1/RS).applyQuaternion(Q);
     const M=new THREE.Matrix4().compose(H.clone().sub(cor),Q,S);M.decompose(dp.pR,dp.qR,dp.sR);
     dp.w0=wp.w0=.36;dp.w1=wp.w1=.54;delete dp.park;delete wp.park;delete dp.parkM;delete wp.parkM;dp.bump=wp.bump=new V3(s*.18,-.06,-.35);dp.park=wp.park=[0,.06];dp.parkOff=wp.parkOff=[s*.05,.3+(KZ-1)*2,-.05];
     wp.pR.copy(dp.pR);wp.qR.copy(dp.qR);wp.sR.copy(dp.sR);wp.ride=dp;
     // the side glass is wound down into the door for good in robot mode (no loose window frame beside the wing)
     {const wg=new THREE.Group();for(const c of[...wp.g.children])wg.add(c);wp.g.add(wg);(root.userData.carOnly||(root.userData.carOnly=[])).push(wg)}
     // hinge (robot only): pylon out of the top outer corner of the back (beside the roof corner) and a three-knuckle barrel on the wing's pivot axis (the wheel axis direction)
     const hg=new THREE.Group();bn.chest.add(hg);(root.userData.rob||(root.userData.rob=[])).push(hg);hg.visible=false;hg.userData.kin=[.46,.56];hg.userData.wingHinge=1;
     const mH=ccMat({color:0x2b2f36,metalness:.85,roughness:.26}),mC=ccMat({color:0xb8bec6,metalness:1,roughness:.18}),up=new V3(0,1,0),ax=new V3(1,0,0).applyQuaternion(Q).multiplyScalar(-s);
     const rod=(A,B,r,mat,seg=12)=>{const d=B.clone().sub(A),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),seg),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,d.normalize());m.castShadow=true;hg.add(m);return m};
     // a short tapered pylon grows out of the clamp that holds the wheel arm on the back and carries the hinge barrel the wing corner sits on
     {const A=new V3(s*.63,.5,-.415),d=H.clone().sub(A),m=new THREE.Mesh(new THREE.CylinderGeometry(.052,.085,d.length(),6),mH);m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.normalize());m.castShadow=true;hg.add(m)}
     for(let k=-1;k<=1;k++){const c=H.clone().addScaledVector(ax,k*.05);rod(c.clone().addScaledVector(ax,-.022),c.clone().addScaledVector(ax,.022),.055,k?mH:mC,10)}
     rod(H.clone().addScaledVector(ax,-.1),H.clone().addScaledVector(ax,.1),.022,mC,8)})
    {const h=P('hood'+f);h.pR.z+=(KZ-1)*.75}}
  {// movie-style drone layout: roof hunched on the back, bonnet halves flat on the chest top, front wheels behind the shoulders, rear wheels on the outer calves
   P('nose').pR.y-=.18;
   // roof lies flat on the back: pressed into a slim plate with its skin right on the back plate, windscreen end tucked in behind the neck;
   // the rear glass and C-pillars hinge at the rear roof edge and fold in under the roof (nothing hangs off the back)
   const c=P('cabin'),r=P('rearWin');{let top=.37,hy=0;const zB=-.6*KZ,v=new V3();for(const o of c.g.children){if(!o.isMesh)continue;const Pp=o.geometry.attributes.position;o.updateMatrix();
      for(let i=0;i<Pp.count;i++){v.fromBufferAttribute(Pp,i).applyMatrix4(o.matrix);if(Math.abs(v.x)<.3){top=Math.max(top,v.y);if(Math.abs(v.z-zB)<.04)hy=Math.max(hy,v.y)}}}
    const th=-.12,sy=.45;c.qR.setFromEuler(_eu.set(-PI/2+th,0,0));c.sR.set(.86,sy,.9);c.pR.set(0,.26,-.6+Math.cos(th)*top*sy);
    const h=new V3(0,hy||top,zB);new THREE.Matrix4().compose(c.pR,c.qR,c.sR).multiply(new THREE.Matrix4().makeTranslation(h.x,h.y,h.z)).multiply(new THREE.Matrix4().makeRotationX(-2.75))
      .multiply(new THREE.Matrix4().makeTranslation(-h.x,-h.y,-h.z)).multiply(new THREE.Matrix4().copy(c.carM).invert()).multiply(r.carM).decompose(r.pR,r.qR,r.sR)}
   // the small side windows behind the doors belong to the car only, glass, trim and frame: nothing of them stands out of the robot's back
   {const wg=new THREE.Group(),W=[],b=new THREE.Box3(),q=new V3();for(const o of[...r.g.children])if(o.isMesh&&o.material.transparent){o.geometry.computeBoundingBox();o.updateMatrix();b.copy(o.geometry.boundingBox).applyMatrix4(o.matrix);
      if(b.min.x*b.max.x>0&&Math.min(Math.abs(b.min.x),Math.abs(b.max.x))>.2){W.push(b.clone().expandByScalar(.1));wg.add(o)}}
    if(W.length)for(const o of[...r.g.children]){if(!o.isMesh||o.material.transparent)continue;o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,Pp=g.attributes.position,A=[],B=[];
      for(let i=0;i<Pp.count;i+=3){let n=0;for(let k=0;k<3;k++){q.fromBufferAttribute(Pp,i+k).applyMatrix4(o.matrix);if(W.some(w=>w.containsPoint(q)))n++}(n===3?B:A).push(i,i+1,i+2)}
      if(!B.length)continue;const part=I=>{const G=new THREE.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k],z=a.itemSize,T=new a.array.constructor(I.length*z);for(let v=0;v<I.length;v++)for(let c=0;c<z;c++)T[v*z+c]=a.array[I[v]*z+c];G.setAttribute(k,new THREE.BufferAttribute(T,z,a.normalized))}Object.assign(G.userData,o.geometry.userData);G.computeBoundingSphere();return G};
      const m=new THREE.Mesh(part(B),o.material);m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;Object.assign(m.userData,o.userData);wg.add(m);o.geometry=part(A)}
    if(wg.children.length){r.g.add(wg);(root.userData.carOnly||(root.userData.carOnly=[])).push(wg)}}
   // the roof rides on the hips (the middle of the car) until it folds onto the back, so it never hangs in the air above the rising body
   c.host=r.host=bn.hips;
   for(const w of WING)w();
   for(const s of[1,-1]){const f=s>0?'R':'L';
    {const h=P('hood'+f);h.sR.set(1,1,.45);h.pR.set(s*.46,.88,.12)}
    {const w=P('wheelF'+f);set(w,bn.chest,[s*1.0,.5,-.72],[0,s*.7,0],[0,.12]);w.host=bn.chest}
    // rear quarter is the outer calf plate (as on Chugo): tail end up at the knee, arch facing back; the rear wheel sits flat on the back of the calf (tread out, nothing sticking out sideways) on a stub
    {const q=P('quarter'+f),w=P('wheelR'+f);q.bone=w.bone=bn.kn[s];const M=new THREE.Matrix4().compose(new V3(s*.36,-.5,-.1),new Q4().setFromEuler(_eu.set(PI/2,0,0)),new V3(1,1,.8));M.decompose(q.pR,q.qR,q.sR);
     const c=new V3().setFromMatrixPosition(w.carM).sub(new V3().setFromMatrixPosition(q.carM)).applyMatrix4(M);const cx=Math.max(.06,.42/RS-.38);set(w,bn.kn[s],[s*cx,c.y+.1,c.z-.3],[PI/2,s*PI/2,0],[0,.12],'YXZ');w.host=bn.kn[s]
     // short axle stub from the back of the calf into the hub, so the wheel never floats behind the leg
     {const hg=new THREE.Group();bn.kn[s].add(hg);(root.userData.rob||(root.userData.rob=[])).push(hg);hg.visible=false;hg.userData.kin=[.38,.47];
      const hb=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.3,16),ccMat({color:0x2b2f36,metalness:.85,roughness:.26}));hb.rotation.x=PI/2;hb.position.set(w.pR.x,w.pR.y,w.pR.z+.17);hb.castShadow=true;hg.add(hb);w.att=[{o:hg}]}}
    {const t=P('trunk'+f);t.sR.set(.62,1,.85)}
    // rear bumper halves slide into the pelvis and the rear floor folds inside the shin, so the legs stay lean
    {const t=P('tail'+f);t.bone=bn.hips;t.host=bn.kn[s];t.pR.set(s*.16,.02,-.04);t.qR.set(0,0,0,1);t.sR.set(.3,.3,.3)}
    {const r=P('floorR'+f);r.pR.set(0,-.55,-.02);r.sR.set(.25,.4,.25)}}
   // small per-car fits so the wider, sharper panels stay clear of the arms, shoulders, head and chest: panel:[x y z scale, x y z shift]
   const FEN=[.8,1,1,-.02,0,0],HOO=[1,.95,1,0,-.02,0],NOS=[1,1,.97,0,0,0],QUA=[1,1,.97,0,0,0],FIT={g1:{fender:FEN,hood:HOO,nose:NOS},g2:{fender:FEN,hood:HOO,nose:[.94,.97,1,0,0,0],trunk:[1,1,1,0,0,.02],quarter:[1,1,1,.015,-.02,0],tail:[.93,.93,.93,0,0,0]},
    g3:{fender:FEN,hood:HOO,nose:NOS,rearWin:[.95,1,1,0,0,0]},g4:{fender:FEN,hood:HOO,nose:NOS,quarter:QUA},g5:{fender:FEN,hood:HOO,nose:NOS,rearWin:[.95,1,1,0,0,0]}}[type]||{};
   for(const n in FIT)for(const f of P(n)?['']:['R','L']){const q=P(n+f),v=FIT[n];q.sR.multiply(new V3(v[0],v[1],v[2]));q.pR.add(new V3((f==='L'?-1:1)*v[3],v[4],v[5]))}}
  {// timing tuned so no visible panel passes through another
   const T={"hood":[0.39,0.69,[0,0.35,0.3]],"fender":[0.37,0.65,[0.3,0.01,-0.3]],"wheelF":[0.11,0.36,[0.3,0.3,0.35]],"wheelR":[0.12,0.42,[0.2,-0.03,0.3]],"door":[0.41,0.58,[0.18,0.3,-0.3]],"window":[0.41,0.58,[0.18,0.3,-0.3]],"nose":[0.17,0.27,[0.05,0.27,0.25]],"cabin":[0.48,0.76,[0.11,0.3,-0.3]],"rearWin":[0.48,0.76,[0.11,0.3,-0.3]],"tail":[0.43,0.51,[0.29,0.0,0.2]],"quarter":[0.12,0.42,[0.2,-0.03,0.3]],"trunk":[0.44,0.62,[0.2,0.3,0.3]]};PN.forEach((n,i)=>{const v=T[n.replace(/[RL]$/,'')]||T[n];if(!v)return;const p=parts[i],sg=Math.sign(p.pR.x)||1;p.w0=v[0];p.w1=v[1];p.bump=new V3(sg*v[2][0],v[2][1],v[2][2])})}
}
for(const p of parts)if(p.parkM&&KZ!==1)p.parkM.elements[14]*=KZ;
setCarPose();
for(const p of parts){if(p.parkOff)p.parkM=new THREE.Matrix4().makeTranslation(...p.parkOff).multiply(p.carM);if(p.host)p.hM=new THREE.Matrix4().copy(p.host.matrixWorld).invert().multiply(p.carM);const inv=new THREE.Matrix4().copy(p.bone.matrixWorld).invert();new THREE.Matrix4().multiplyMatrices(inv,p.carM).decompose(p.pC,p.qC,p.sC);
  if(p.parkM){p.pk={p:new V3(),q:new Q4(),s:new V3()};new THREE.Matrix4().multiplyMatrices(inv,p.parkM).decompose(p.pk.p,p.pk.q,p.pk.s)}}
for(const p of parts)if(p.follow){const f=p.follow;p.L=new THREE.Matrix4().compose(f.pC,f.qC,f.sC).invert().multiply(new THREE.Matrix4().compose(p.pC,p.qC,p.sC))}
// robot height in proportion to the car it folds out of (the mini stands shorter); 1 = Chugo's height
const RSC=VR&&VR.rs||1;
// robot body pieces that grow out of their joint while the car opens (REVEAL curves, measured offline so nothing pokes through the shell)
const REV=(()=>{const PB=new Set(POSB),skip=new Set(),walk=(x,d)=>{if(!x||d>2)return;if(x.isObject3D){skip.add(x);return}if(typeof x==='object')for(const y of Object.values(x))walk(y,d+1)};walk(CN,0);walk(BL,0);
  const key=new Map();for(const k of['hips','waist','chest','neck','head'])key.set(bn[k],k);for(const s of[1,-1])for(const k of['sh','el','hand','th','kn','ft'])key.set(bn[k][s],k+s);
  const L=[];for(const b of POSB)for(const c of b.children)if(!PB.has(c)&&!skip.has(c))L.push({o:c,k:key.get(b),b0:null,cur:1});return L})();
return{REV,RSC,WELLS:typeof WELLS!=='undefined'?WELLS:[],DARMS:typeof DARMS!=='undefined'?DARMS:[],HIP:HIPh,type,MIX,HSC,root,rig,bn,parts,wheels,VIS,CN,FLASH,CAN,BLD,BL,AN,POSB,KR,KP,SDIR,CHUTE,keyR,keyP}}

