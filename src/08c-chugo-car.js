// ---------- Chugo's car: a dedicated muscle-car model (robot mode is switched off for now) ----------
// Built in car space (x across, y up, z forward, ground at y=0, wheels at z=+-1.45, x=+-.86, r=.42).
// One smooth lofted body (coke-bottle line, big rear haunches, crisp shoulder, long bonnet with a raised centre bulge),
// a separate glasshouse (raked screen, low roof, fastback), and the toy's details: bull-horn bonnet ornament,
// four round lamps in silver housings, recessed grille, silver chin, silver tail panel with wrapped lamps,
// side pipes ahead of the rear wheels, twin exhausts, five-spoke deep-dish wheels.
const CHUGO_CAR_ONLY=true;
const CC={zF:2.3,zR:-2.28,sill:.3,yc:.7,n:5.5,tuck:.05};
const ccG=(z,c,s)=>Math.exp(-(((z-c)/s)**2));
function ccA(z){let a=.895+.03*ccG(z,1.45,.5)+.085*ccG(z,-1.45,.55)-.014*ccG(z,-.15,.5);
  const rf=.13,ef=z-(CC.zF-rf);if(ef>0)a-=rf-Math.sqrt(Math.max(0,rf*rf-ef*ef));const rr=.1,er=(CC.zR+rr)-z;if(er>0)a-=rr-Math.sqrt(Math.max(0,rr*rr-er*er));return a}
function ccH(z){let h=1.0+.045*ccG(z,-1.42,.5)+.012*ccG(z,1.35,.45);if(z>.5)h-=.085*Math.pow(Math.min(1,(z-.5)/1.8),1.3);if(z<-1.25)h+=.03*Math.min(1,(-z-1.25)/1.0);
  const rf=.07,ef=z-(CC.zF-rf);if(ef>0)h-=rf-Math.sqrt(Math.max(0,rf*rf-ef*ef));const rr=.05,er=(CC.zR+rr)-z;if(er>0)h-=rr-Math.sqrt(Math.max(0,rr*rr-er*er));return h}
// bonnet bulge: a raised centre panel with soft but defined edges
function ccBul(z,x){if(z<.62)return 0;const e=Math.min(1,Math.max(0,(.36-Math.abs(x))/.06));return .045*e*e*(3-2*e)*Math.min(1,(z-.62)/.2)*Math.min(1,Math.max(0,(2.12-z)/.12))}
function ccDent(z,y){return .028*Math.exp(-(((y-.52)/.09)**2))*Math.min(1,Math.max(0,(.75-z)/.25))*Math.min(1,Math.max(0,(z+.92)/.25))}
function ccX(z,y){const A=ccA(z)-ccDent(z,y),H=ccH(z);if(y>=CC.yc){const t=Math.min(1,(y-CC.yc)/(H-CC.yc));return A*Math.pow(Math.max(0,1-Math.pow(t,CC.n)),1/CC.n)}return A-CC.tuck*((CC.yc-y)/(CC.yc-CC.sill))**2}
function ccY(z,x){const A=ccA(z),H=ccH(z),t=Math.min(1,Math.abs(x)/A);return CC.yc+(H-CC.yc)*Math.pow(Math.max(0,1-Math.pow(t,CC.n)),1/CC.n)+ccBul(z,x)}
const CC_AR=.47;
function ccLo(z){for(const ac of[1.45,-1.45]){const d=Math.abs(z-ac);if(d<=CC_AR)return .42+Math.sqrt(CC_AR*CC_AR-d*d)}return CC.sill}
function ccGrid(rows,flip){const nv=rows.length,nu=rows[0].length,P=[];for(const r of rows)for(const q of r)P.push(q[0],q[1],q[2]);const I=[];
  for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu+1,d=a+nu;if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
function ccZs(z0,z1,st,extra=[]){const n=Math.ceil(Math.abs(z1-z0)/st),a=[];for(let i=0;i<=n;i++)a.push(z0+(z1-z0)*i/n);for(const e of extra)if(e>Math.min(z0,z1)&&e<Math.max(z0,z1))a.push(e);return[...new Set(a.map(v=>+v.toFixed(5)))].sort((p,q)=>p-q)}
// section outline at z: right sill up, over the top, down to the left sill (bottom follows the wheel arch)
function ccSec(z,lo,nv=12,nt=14){const yb=ccH(z)-.06,xb=ccX(z,yb),r=[];for(let j=0;j<=nv;j++){const y=lo+(yb-lo)*j/nv;r.push([ccX(z,y),y,z])}
  for(let j=1;j<2*nt;j++){const x=xb*(1-j/nt);r.push([x,ccY(z,x),z])}for(let j=nv;j>=0;j--){const y=lo+(yb-lo)*j/nv;r.push([-ccX(z,y),y,z])}return r}
// glasshouse roof line (side view) and section
const CC_RL=(()=>{const c=new THREE.SplineCurve([[.58,1.0],[.34,1.17],[.08,1.35],[-.18,1.41],[-.55,1.415],[-.9,1.39],[-1.15,1.29],[-1.35,1.14],[-1.5,1.03]].map(p=>new THREE.Vector2(p[0],p[1]))),pts=c.getPoints(200);
  return z=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];if((z<=a.x&&z>=b.x)){const t=(z-a.x)/(b.x-a.x||1);return a.y+(b.y-a.y)*t}}return 1.0}})();
function ccGh(z,th,off=0){const hb=ccH(z)-.012,h=Math.max(0,CC_RL(z)-hb)+off,c=Math.cos(th),s=Math.sin(th),n=3.4,ex=Math.sign(c)*Math.pow(Math.abs(c),2/n),ey=Math.pow(Math.abs(s),2/n);
  const wb=ccX(z,ccH(z)-.06)-.05,wt=.66,w=wb+(wt-wb)*ey+off;return[w*ex,hb+h*ey,z]}
function ccTube(pts,r,seg=24){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,8,false)}
// deep satin-metallic red like the toy (kept out of the robot satin pass)
const mCar=(()=>{const m=new THREE.MeshPhysicalMaterial({color:0x7a0914,metalness:.55,roughness:.36,clearcoat:.55,clearcoatRoughness:.3,side:THREE.DoubleSide,envMapIntensity:.9});m.userData.detailOn=1;m.userData.satin=1;return m})();
function chugoCar(root,parts,wheels){const mRed=mCar;
  const C=new THREE.Group();root.add(C);const add=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>mk(geo,mat,C,x,y,z,rx,ry,rz);
  // --- body loft with wheel-arch openings ---
  const zs=ccZs(CC.zR,CC.zF,.035,[1.45-CC_AR,1.45+CC_AR,-1.45-CC_AR,-1.45+CC_AR,1.45-CC_AR-.003,1.45+CC_AR+.003,-1.45-CC_AR-.003,-1.45+CC_AR+.003]);
  const cols=zs.map(z=>ccSec(z,ccLo(z))),rows=[];for(let j=0;j<cols[0].length;j++)rows.push(cols.map(c=>c[j]));
  add(ccGrid(rows,false),mRed);
  // end caps
  const cap=(z,dir)=>{const s=ccSec(z,CC.sill),sh=new THREE.Shape();sh.moveTo(s[0][0],s[0][1]);for(const q of s.slice(1))sh.lineTo(q[0],q[1]);const g=new THREE.ShapeGeometry(sh,4);g.translate(0,0,z);return add(g,mRed)};
  cap(CC.zF);cap(CC.zR);
  // under tray and wheel wells
  add(sbox(1.7,.08,4.3,.03,{px:1,nx:1,pz:1,nz:1}),mDark,0,.27,0);
  for(const ac of[1.45,-1.45])for(const s of[1,-1]){const w=add(new THREE.CylinderGeometry(CC_AR-.01,CC_AR-.01,.34,24,1,true),mDark,s*(ccA(ac)-.2),.42,ac,0,0,PI/2);w.material=mDark}
  // arch lips: a rolled edge round each opening
  for(const ac of[1.45,-1.45])for(const s of[1,-1]){const pts=[];for(let k=0;k<=24;k++){const a=k/24*PI,z=ac+Math.cos(a)*(CC_AR+.012),y=.42+Math.sin(a)*(CC_AR+.012);pts.push([s*(ccX(z,Math.max(y,.31))+.004),y,z])}
    add(ccTube(pts,.022,32),mRed)}
  // --- glasshouse ---
  {const zz=ccZs(-1.5,.58,.03),N=40,R=[];for(let j=0;j<=N;j++){const th=j/N*PI;R.push(zz.map(z=>ccGh(z,th)))}add(ccGrid(R,true),mRed);
    const glass=(z0,z1,t0,t1)=>{const z2=ccZs(z0,z1,.03),M=12,G=[];for(let j=0;j<=M;j++){const th=t0+(t1-t0)*j/M;G.push(z2.map(z=>ccGh(z,th,.007)))}return add(ccGrid(G,true),mGlass)};
    glass(.07,.5,.17*PI,.83*PI);// windscreen
    glass(-1.38,-1.0,.2*PI,.8*PI);// rear screen
    for(const [t0,t1] of[[.035*PI,.25*PI],[.75*PI,.965*PI]]){glass(-.36,.4,t0,t1);glass(-1.08,-.44,t0,t1)}// door glass, quarter glass
    // drip rails / window surround
    for(const s of[1,-1]){const pts=[];for(const z of ccZs(-1.2,.46,.06)){const q=ccGh(z,s>0?.27*PI:.73*PI,.01);pts.push(q)}add(ccTube(pts,.008,40),mChrome)}}
  // --- bonnet: bulge edge lines and bull-horn ornament ---
  for(const s of[1,-1]){const pts=[];for(const z of ccZs(.75,2.06,.06))pts.push([s*.37,ccY(z,s*.37)+.004,z]);add(ccTube(pts,.006,30),mDark)}
  {const z=2.02,y=ccY(z,0)+.03;add(sbox(.16,.08,.13,.03,{px:1,nx:1,py:1,pz:1,nz:1}),mRed,0,y,z);
    for(const s of[1,-1])add(ccTube([[s*.06,y,z],[s*.22,y+.005,z+.015],[s*.36,y+.04,z+.03],[s*.41,y+.12,z+.015],[s*.39,y+.18,z-.02]],.022,24),mChrome)}
  // --- nose: lamp housings, four round lamps, recessed grille with chrome mesh, silver chin ---
  {const zf=CC.zF+.004;
    for(const s of[1,-1]){add(sbox(.36,.2,.05,.05,{px:1,nx:1,py:1,ny:1,pz:1}),mSil,s*.6,.66,zf);
      for(const x of[.51,.69]){add(new THREE.TorusGeometry(.068,.014,8,24),mChrome,s*x,.66,zf+.03);add(new THREE.CircleGeometry(.062,24),mLight,s*x,.66,zf+.027);
        add(new THREE.CircleGeometry(.03,16),mChrome,s*x,.66,zf+.029);glow(C,s*x,.66,zf+.08,.34,0xd8f0ff,.5)}}
    add(new THREE.BoxGeometry(.78,.2,.03),mGrill,0,.665,zf);
    add(sbox(.82,.24,.03,.012,{px:1,nx:1,py:1,ny:1,pz:1}),mSil,0,.665,zf-.008);
    for(let k=0;k<6;k++)add(new THREE.BoxGeometry(.74,.008,.012),mChrome,0,.585+k*.032,zf+.02);
    for(let k=0;k<13;k++)add(new THREE.BoxGeometry(.008,.18,.012),mChrome,-.36+k*.06,.665,zf+.022);
    for(const s of[1,-1])add(new THREE.BoxGeometry(.4,.016,.02),mChrome,s*.19,.68-.0,zf+.03,0,0,s*.12);
    add(sbox(1.58,.15,.08,.04,{px:1,nx:1,py:1,ny:1,pz:1}),mSil,0,.47,zf-.01);// chin
    add(sbox(1.5,.05,.05,.02,{px:1,nx:1,py:1,ny:1,pz:1}),mDark,0,.36,zf-.02);
    for(const s of[1,-1])add(new THREE.BoxGeometry(.12,.035,.01),mAmber,s*.6,.5,zf+.035)}
  // --- tail: silver panel with wrapped lamps, V detail, twin exhausts each side, ducktail lip ---
  {const zr=CC.zR-.004;
    add(sbox(1.66,.28,.05,.03,{px:1,nx:1,py:1,ny:1,nz:1}),mSil,0,.73,zr);
    for(const s of[1,-1]){const sh=[[0,.07],[.26,.07],[.3,-.06],[.02,-.07]].map(p=>[p[0]*s,p[1]]);add(polyG(s>0?sh:sh.slice().reverse(),.03,.008),mTail,s*.5,.75,zr-.03);
      add(new THREE.BoxGeometry(.012,.22,.012),mDark,s*.18,.72,zr-.03,0,0,s*.35);
      for(const x of[.3,.4]){add(new THREE.CylinderGeometry(.04,.04,.14,16),mChrome,s*x,.33,zr+.03,PI/2);add(new THREE.CylinderGeometry(.028,.028,.15,12),mDark,s*x,.33,zr+.03,PI/2)}}
    add(new THREE.BoxGeometry(.32,.1,.01),mPlate,0,.5,zr-.02);
  }
  // --- sides: door shut lines, handles, mirrors, side markers, side pipes ---
  for(const s of[1,-1]){
    for(const z of[.44,-.66]){const pts=[];for(let k=0;k<=12;k++){const y=.34+(ccH(z)-.1-.34)*k/12;pts.push([s*(ccX(z,y)+.002),y,z])}add(ccTube(pts,.006,12),mDark)}
    add(sbox(.02,.03,.12,.01,{px:1,nx:1,py:1,ny:1}),mChrome,s*(ccX(-.45,.86)+.01),.86,-.45);
    {const z=.3,y=1.03,x=ccX(z,.98);add(new THREE.CylinderGeometry(.012,.012,.08,6),mRed,s*(x+.03),y,z,0,0,PI/2);add(sbox(.06,.07,.12,.025,{px:1,nx:1,py:1,ny:1,pz:1,nz:1}),mRed,s*(x+.08),y+.02,z)}
    add(new THREE.BoxGeometry(.012,.03,.09),mSil,s*(ccX(1.9,.62)+.004),.62,1.9);
    // side pipes: twin chrome tubes leaving the sill just ahead of the rear wheel
    for(const dy of[0,.06]){const x=ccX(-.85,.36)+.02;add(ccTube([[s*(x-.04),.38+dy,-.55],[s*x,.37+dy,-.75],[s*(x+.03),.33+dy,-.88],[s*(x+.04),.3+dy,-.95]],.026,12),mChrome)}
    add(sbox(.05,.07,.09,.02,{px:1,nx:1,py:1,ny:1,pz:1,nz:1}),mChrome,s*(ccX(-.85,.36)+.06),.3,-.97)}
  // --- wheels: low-profile tyres, deep dish with five silver spokes ---
  const tyre=new THREE.LatheGeometry([[.3,-.15],[.37,-.153],[.405,-.135],[.42,-.09],[.423,0],[.42,.09],[.405,.135],[.37,.153],[.3,.15]].map(q=>new THREE.Vector2(q[0],q[1])),40);
  const spokeG=(()=>{const g=polyG([[.05,-.04],[.29,-.025],[.29,.025],[.05,.04]],.06,.012);g.rotateY(PI/2);return g})();
  for(const W of wheels){const sp=W.w.sp;while(sp.children.length)sp.remove(sp.children[0]);
    mk(tyre,mTire,sp,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(.3,.3,.27,32,1,true),mDark,sp,0,0,0,0,0,PI/2);
    for(const x of[-.14,.14])mk(new THREE.TorusGeometry(.3,.016,8,36),mChrome,sp,x,0,0,0,PI/2,0);
    mk(new THREE.CylinderGeometry(.29,.29,.02,32),mGun,sp,0,0,0,0,0,PI/2);
    for(let k=0;k<5;k++){const m=mk(spokeG,mSil,sp,0,0,0);m.rotation.x=k*2*PI/5}
    mk(new THREE.CylinderGeometry(.07,.08,.12,16),mChrome,sp,0,0,0,0,0,PI/2);for(let k=0;k<5;k++){const a=k*2*PI/5+PI/5;mk(new THREE.CylinderGeometry(.012,.012,.13,6),mDark,sp,0,Math.cos(a)*.1,Math.sin(a)*.1,0,0,PI/2)}}
  // the transforming shell is not shown while the car model stands in for it
  const wg=new Set(wheels.map(w=>w.w.g));for(const p of parts)if(!wg.has(p.g)){const g=p.g;while(g.children.length)g.remove(g.children[0])}
  return C}
