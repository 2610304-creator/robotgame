// ---------- Chugo robot: a toy-style transforming car robot (Metal-Cardbot-like style, original design) ----------
// Only the rig's joints are reused so the game's animation still drives it; every visible piece is built here.
// Clean glossy plastic in bold colour blocks: car red, white, black, yellow accents, teal eyes. The car's own front end
// is the chest, its roof the backpack, its two sides fold out behind the shoulders like wings, the car's wheels sit on
// the shins and the wings. The car (08c) and the robot swap halfway through the transformation.
const CHUGO_ROBOT_ONLY=true;
const CHR_GLSL=`
varying vec3 vCP;
float ch3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(ch3(i),ch3(i+vec3(1,0,0)),f.x),mix(ch3(i+vec3(0,1,0)),ch3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(ch3(i+vec3(0,0,1)),ch3(i+vec3(1,0,1)),f.x),mix(ch3(i+vec3(0,1,1)),ch3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cfb(vec3 p){return .5*cn3(p)+.28*cn3(p*2.07+3.1)+.14*cn3(p*4.13+7.7)+.08*cn3(p*8.3+1.3);}
float cscr(vec3 p){
  float a=cn3(vec3(p.x*1.5+p.y*.7,p.y*70.+p.z*9.,p.z*1.5));
  float b=cn3(vec3(p.x*66.+p.y*14.,p.y*1.4,p.z*1.6+p.x*.4)+11.);
  float c=cn3(vec3(p.x*1.3,p.y*1.7+p.x*.5,p.z*68.+p.y*15.)+23.);
  return max(max(smoothstep(.96,.99,a),smoothstep(.96,.99,b)),smoothstep(.96,.99,c));}
`;
// worn surface: fine scratches to bare metal, small paint chips, grime, uneven gloss, faint dents. kind: paint | metal | trim | chrome
function chrWear(m,kind){m.userData.chrWear=kind;m.userData.detailOn=1;m.userData.satin=1;
  const K={paint:[.45,.55,.55,.14,.004],metal:[.7,.45,0,.22,.005],trim:[.5,.2,0,.16,.004],chrome:[.25,.3,0,.06,.002]}[kind]||[.4,.4,0,.15,.004];
  const f=v=>v.toFixed(4),[GR,SC,CH,RV,BU]=K.map(f);
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+CHR_GLSL)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cFw=length(fwidth(vCP));float cNear=1.-smoothstep(.02,.08,cFw);
        float cLo=cfb(vCP*1.3);
        float cGr=smoothstep(.52,.85,cfb(vCP*1.9+5.))*${GR};
        float cScr=cscr(vCP)*smoothstep(.45,.75,cn3(vCP*2.3+9.))*cNear*${SC};
        float cChip=smoothstep(.79,.83,cfb(vCP*8.+2.))*smoothstep(.5,.8,cn3(vCP*1.4+4.))*${CH};
        diffuseColor.rgb*=.9+.2*cLo;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.38,.34),cGr);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.12,.13),cChip);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.64),cScr);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+(cLo-.5)*${RV}+cGr*.25+cChip*.25-cScr*.1,.05,1.);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=clamp(metalnessFactor+cScr*.5+cChip*.2-cGr*.15,0.,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float h=cn3(vCP*6.)*${BU}*cNear-cChip*.004;
         vec2 dhv=vec2(dFdx(h),dFdy(h));vec3 dSx=dFdx(-vViewPosition),dSy=dFdy(-vViewPosition),dR1=cross(dSy,normal),dR2=cross(normal,dSx);float dDet=dot(dSx,dR1);
         vec3 grad=sign(dDet)*(dhv.x*dR1+dhv.y*dR2);normal=normalize(abs(dDet)*normal-grad);}`)
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
        #ifdef CLEARCOAT
        material.clearcoat*=(1.-cGr*.8)*(1.-cChip);
        #endif`)};
  m.customProgramCacheKey=()=>'chrw-'+kind;m.extensions=m.extensions||{};m.extensions.derivatives=true;m.needsUpdate=true;return m}
let CHR_M=null;
function chrMats(){if(CHR_M)return CHR_M;
  const PM=(o,k)=>chrWear(new THREE.MeshPhysicalMaterial(o),k);
  CHR_M={
    paint:PM({color:0x4a0610,metalness:.3,roughness:.4,clearcoat:.35,clearcoatRoughness:.2,normalMap:CCT.flake||null,normalScale:new THREE.Vector2(.025,.025),envMapIntensity:.6},'paint'),
    grey:PM({color:0x9a9ca3,metalness:.7,roughness:.42,envMapIntensity:.85},'metal'),
    gun:PM({color:0x2b2d32,metalness:.8,roughness:.42,envMapIntensity:.75},'metal'),
    frame:PM({color:0x1a1b1f,metalness:.6,roughness:.5,envMapIntensity:.55},'metal'),
    trim:PM({color:0x0c0d0f,metalness:.3,roughness:.48,clearcoat:.3,clearcoatRoughness:.4},'trim'),
    chrome:PM({color:0xd6dade,metalness:1,roughness:.12,envMapIntensity:1.1},'chrome'),
    rim:PM({color:0x222428,metalness:.85,roughness:.3,clearcoat:.5,clearcoatRoughness:.15},'chrome'),
    rubber:PM({color:0x111214,metalness:0,roughness:.78},'trim'),
    glass:PM({color:0x07090c,metalness:.3,roughness:.05,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.3},'chrome'),
    tyre:mCarTyre,
    lens:new THREE.MeshPhysicalMaterial({color:0xcfe6ff,metalness:0,roughness:.05,clearcoat:1,emissive:0x3d86ff,emissiveIntensity:1.1}),
    glow:new THREE.MeshBasicMaterial({color:0x5aa8ff,toneMapped:false}),
    tail:new THREE.MeshBasicMaterial({color:0xff1e2e,toneMapped:false})};
  CHR_M.lens.userData.detailOn=1;
  return CHR_M}
function chugoRobot(o){const{bn,parts,VIS,part}=o,M=chrMats(),n0=parts.length,WG=new Set((o.wheels||[]).map(w=>w.w.g));
  // nothing of the old body is shown: the transforming shell is emptied, the old meshes hidden, the hands rebuilt below
  for(const p of parts){const g=p.g;if(WG.has(g))continue;while(g.children.length)g.remove(g.children[0])}
  for(const v of VIS)v.g.visible=false;
  for(const s of[1,-1]){const h=bn.hands[s];for(const g of[h.O,h.Fi])while(g.children.length)g.remove(g.children[0])}
  if(o.car){const cp=o.car.children.find(m=>m.isMesh&&!m.children.length&&m.material.color&&m.material.color.getHex()===0xa30f1a);if(cp)M.paint=cp.material}
  let rs=90731;const R=()=>(rs=rs*16807%2147483647)/2147483647;/* fixed seed: the same robot every load */

  // ---------------- modelling kit ----------------
  const shp=pts=>{const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s};
  const ext=(sh,t,bev)=>{const b=Math.min(bev,t*.3),d=Math.max(.002,t-2*b),g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:12});g.translate(0,0,-d/2);return g};
  // a flat outline extruded to thickness t. plane: 'xy' faces front (z), 'zy' side view (outline x = forward z, thickness across x), 'xz' top view (outline y = forward z, thickness up y)
  const slab=(pts,t,m,par,pl='xy',dz=0,bev=.01)=>{const g=ext(shp(pts),t,bev);if(dz)g.translate(0,0,dz);if(pl==='zy')g.rotateY(-PI/2);else if(pl==='xz')g.rotateX(PI/2);return mk(g,m,par)};
  const at=(par,p=[0,0,0],r=[0,0,0])=>{const g=grp(par,p[0],p[1],p[2]);g.rotation.set(r[0],r[1],r[2]);return g};
  const PL=(pts,t,m,par,p,r,pl='xy',bev=.01)=>slab(pts,t,m,at(par,p,r),pl,0,bev);
  const rect=(w,h,c=0)=>{const x=w/2,y=h/2;c=Math.min(c,x*.6,y*.6);return c?[[-x+c,y],[x-c,y],[x,y-c],[x,-y+c],[x-c,-y],[-x+c,-y],[-x,-y+c],[-x,y-c]]:[[-x,-y],[x,-y],[x,y],[-x,y]]};
  const BX=(w,h,d,m,par,p,r,c=.02)=>PL(rect(w,h,c),d,m,par,p,r,'xy',.006);
  const CY=(r0,r1,h,m,par,p,r=[0,0,0],n=18)=>mk(new THREE.CylinderGeometry(r0,r1,h,n),m,par,p[0],p[1],p[2],r[0],r[1],r[2]);
  const SPH=(r,m,par,p)=>mk(new THREE.SphereGeometry(r,18,12),m,par,p[0],p[1],p[2]);
  const to3=(pl,a,b,dz)=>pl==='xy'?[a,b,dz]:pl==='zy'?[-dz,b,a]:[a,-dz,b];
  const rivR=pl=>pl==='xy'?[PI/2,0,0]:pl==='zy'?[0,0,PI/2]:[0,0,0];
  const L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],bil=(C,u,v)=>L2(L2(C[0],C[1],u),L2(C[3],C[2],u),v);
  // tiled armour face: quad C (bl, br, tr, tl in outline coords) cut into rows x cols tiles with seams, some tiles raised, some grey, some riveted,
  // over a dark backing plate. nrm: which way is outward along the face normal (+1 / -1)
  const tiles=(par,pl,C,rows,cols,o={},p,r)=>{o={...o,riv:0};const g=at(par,p,r),t=o.t||.05,gap=o.gap??.024,nrm=o.nrm||1,sg=nrm*(pl==='xy'?1:-1);
    if(o.back!==null)slab(C,t*.6,o.back||M.frame,g,pl,-sg*t*.4,.004);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const q=[bil(C,j/cols,i/rows),bil(C,(j+1)/cols,i/rows),bil(C,(j+1)/cols,(i+1)/rows),bil(C,j/cols,(i+1)/rows)];
      const cx=(q[0][0]+q[1][0]+q[2][0]+q[3][0])/4,cy=(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4;
      const pts=q.map(v=>{const dx=cx-v[0],dy=cy-v[1],l=Math.hypot(dx,dy)||1;return[v[0]+dx/l*gap*.7,v[1]+dy/l*gap*.7]});
      const dz=sg*(R()*(o.raise??.008)),m=(o.alt&&R()<(o.altP??0))?o.alt:(o.m||M.paint);slab(pts,t,m,g,pl,dz,.01);
      if(R()<(o.riv??.3))for(const k of[0,2]){const v=pts[k],w=L2(v,[cx,cy],.16);CY(.018,.018,.024,M.gun,g,to3(pl,w[0],w[1],dz+sg*(t/2+.006)),rivR(pl),6)}}
    return g};
  // tiled box: dark core with tiled faces (front/back across x-y, sides across z-y, top across x-z). o.f / o.s / o.top / o.bk = [rows, cols] or false
  const AB=(par,p,r,w,h,d,o={})=>{const g=at(par,p,r);BX(w-.05,h-.05,d-.05,M.frame,g,[0,0,0],[0,0,0],0);const t=o.t||.06;
    const base={t,m:o.m||M.paint,alt:o.alt===undefined?M.grey:o.alt,altP:o.altP??0,raise:o.raise,riv:o.riv,gap:o.gap};
    const fq=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],sq=[[-d/2,-h/2],[d/2,-h/2],[d/2,h/2],[-d/2,h/2]],tq=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
    if(o.f!==false){const F=o.f||[2,2];tiles(g,'xy',fq,F[0],F[1],{...base,nrm:1,m:o.fm||base.m},[0,0,d/2-t/2])}
    if(o.bk!==false){const F=o.bk||o.f||[2,2];tiles(g,'xy',fq,F[0],F[1],{...base,nrm:-1},[0,0,-d/2+t/2])}
    for(const sx of[1,-1])if(o.s!==false&&!(o.so&&sx!==o.so)){const S=o.s||[2,2];tiles(g,'zy',sq,S[0],S[1],{...base,nrm:sx},[sx*(w/2-t/2),0,0])}
    if(o.top!==false){const T=o.top||[2,2];tiles(g,'xz',tq,T[0],T[1],{...base,nrm:1},[0,h/2-t/2,0])}
    if(o.bot){tiles(g,'xz',tq,o.bot[0],o.bot[1],{...base,nrm:-1},[0,-h/2+t/2,0])}
    return g};
  const piston=(par,a,b,r=.035)=>{const d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),q=new Q4().setFromUnitVectors(new V3(0,1,0),d.clone().normalize()),L=d.length();
    const s=CY(r*1.7,r*1.7,L*.55,M.gun,par,[a[0]+d.x*.28,a[1]+d.y*.28,a[2]+d.z*.28]);s.quaternion.copy(q);
    const rd=CY(r,r,L*.6,M.chrome,par,[a[0]+d.x*.7,a[1]+d.y*.7,a[2]+d.z*.7]);rd.quaternion.copy(q);for(const e of[a,b])SPH(r*1.5,M.gun,par,e)};
  const HOSE=(par,pts,r=.022)=>mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v=>new V3(v[0],v[1],v[2]))),14,r,6,false),M.rubber,par);
  const RIB=(par,r,h,n,p,rr=[0,0,0])=>{const g=at(par,p,rr);CY(r*.85,r*.85,h,M.frame,g,[0,0,0]);for(let k=0;k<n;k++)CY(r,r,h/n*.5,M.gun,g,[0,-h/2+h/n*(k+.5),0]);return g};
  const WHEEL=(p,f,r,w)=>{
    const prof=[[.64,-.5],[.8,-.53],[.92,-.49],[.98,-.36],[1,-.18],[1,.18],[.98,.36],[.92,.49],[.8,.53],[.64,.5]].map(q=>new THREE.Vector2(q[0]*r,q[1]*w));
    mk(new THREE.LatheGeometry(prof,36),M.tyre,p,0,0,0,0,0,PI/2);
    for(let k=0;k<28;k++){const a=k/28*2*PI;mk(new THREE.BoxGeometry(w*.86,.03,r*.1),M.rubber,p,0,Math.cos(a)*r,Math.sin(a)*r,a,0,0)}
    CY(r*.64,r*.64,w*.88,M.rim,p,[0,0,0],[0,0,PI/2],30);CY(r*.5,r*.5,.03,M.grey,p,[-f*w*.1,0,0],[0,0,PI/2],28);
    for(let k=0;k<10;k++){const a=k/10*2*PI;mk(new THREE.BoxGeometry(.036,r*.48,.05),M.rim,p,f*w*.38,Math.cos(a)*r*.36,Math.sin(a)*r*.36,a,0,0)}
    mk(new THREE.TorusGeometry(r*.62,.012,6,36),M.grey,p,f*w*.43,0,0,0,PI/2,0);
    BX(.07,r*.24,r*.34,M.paint,p,[-f*w*.04,r*.36,-r*.24],[.5,PI/2,0]);/* brake caliper */
    CY(r*.14,r*.16,.05,M.grey,p,[f*w*.43,0,0],[0,0,PI/2]);for(let k=0;k<5;k++){const a=k/5*2*PI;CY(.014,.014,.03,M.chrome,p,[f*w*.46,Math.cos(a)*r*.1,Math.sin(a)*r*.1],[0,0,PI/2],6)}};
    const FRM=[],FR=bone=>{const g=grp(bone);FRM.push(g);return g};
  const AP=(bone,sc)=>{const g=new THREE.Group();part(g,[0,1,0],bone,[0,0,0],[0,0,0],[1,1,1],[.9,1]);if(!sc)return g;const i=new THREE.Group();i.scale.set(sc[0],sc[1],sc[2]);g.add(i);return i};
  const X=(pts,s)=>s<0?pts.map(v=>[-v[0],v[1]]):pts;
  // sculpted armour block: a side profile (z forward, y up) extruded across x, chamfered edges
  const blk=(par,p,r,prof,w,m=M.paint,bev=.028)=>{const g=at(par,p,r);slab(prof,w,m,g,'zy',0,bev);return g};
  // seam: thin dark groove line on a front face (xy) / side face (zy) / top face (xz)
  const SM=(par,a,b,p,pl='xy',rz=0)=>{const g=at(par,p,[0,0,rz]);slab(rect(a,b),.014,M.trim,g,pl,0,0);return g};
  const RV=()=>{};
  // ---- car panels: the robot wears the very same body panels as its car (cut out of the car's meshes by region, same paint/glass/lamps) ----
  const CAR=o.car,cut=pred=>{const out=[];if(!CAR)return out;for(const m of CAR.children){if(!m.isMesh||m.children.length)continue;
      const g0=m.geometry.index?m.geometry.toNonIndexed():m.geometry,P=g0.attributes.position.array,keep=[];
      const E=(i,j)=>Math.hypot(P[i]-P[j],P[i+1]-P[j+1],P[i+2]-P[j+2]);for(let t=0;t<P.length/9;t++){const i=t*9;if(Math.max(E(i,i+3),E(i+3,i+6),E(i,i+6))>1.05)continue;/* long slivers would poke out of the cut */if(pred((P[i]+P[i+3]+P[i+6])/3,(P[i+1]+P[i+4]+P[i+7])/3,(P[i+2]+P[i+5]+P[i+8])/3))keep.push(t)}
      if(!keep.length)continue;const g=new THREE.BufferGeometry();
      for(const k in g0.attributes){const a=g0.attributes[k],n=a.itemSize,src=a.array,dst=new src.constructor(keep.length*3*n);keep.forEach((t,j)=>dst.set(src.subarray(t*3*n,t*3*n+3*n),j*3*n));g.setAttribute(k,new THREE.BufferAttribute(dst,n))}
      g.computeBoundingSphere();out.push({g,m:m.material})}return out};
  const CARP=(par,pred,p,r,sc=1)=>{const g=at(par,p,r);g.scale.setScalar(sc);for(const q of cut(pred)){const m=new THREE.Mesh(q.g,q.m);m.castShadow=true;m.receiveShadow=true;g.add(m)}return g};
  const CW=s=>{for(const W of(o.wheels||[])){const p=parts.find(q=>q.g===W.w.g);if(p&&Math.sign(new THREE.Vector3().setFromMatrixPosition(p.carM).x)===s&&W.w.sp.children[0])return W.w.sp.children[0]}return null};
  const CWHEEL=(par,s,r,w)=>{const src=CW(s);if(!src){WHEEL(par,s,r,w);return}const c=src.clone();c.scale.setScalar(r/.426);par.add(c)};

  // ======== Metal-Cardbot-style toy robot: clean glossy plastic in bold colour blocks (car red, white, black, yellow accents, teal eyes) ========
  {const PP=(c,r=.3,cc=.6)=>new THREE.MeshPhysicalMaterial({color:c,metalness:0,roughness:r,clearcoat:cc,clearcoatRoughness:.2,envMapIntensity:.7});
   M.white=PP(0xeef0f3,.38,.35);M.black=PP(0x1d1f24,.45,.25);M.yel=PP(0xffbe12,.3,.5);M.gray=PP(0x8f949c,.4,.3);M.eye=new THREE.MeshBasicMaterial({color:0x3ff2da});
   if(!o.car)M.paint=PP(0xb3111b)}
  const RD=M.paint,WH=M.white,BK=M.black,YL=M.yel,GY=M.gray;
  const LN=(par,a,b,p,pl='xy')=>{const g=at(par,p);slab(rect(a,b),.012,BK,g,pl,0,0);return g};// panel line

  // ---------------- head: red helmet, white face mask, black visor with teal eyes, yellow V crest, red centre fin, white side antennas ----------------
  {const Hd=bn.head,F=FR(Hd);CY(.12,.14,.2,GY,F,[0,.04,0]);
   const A=AP(Hd);blk(A,[0,0,-.02],[0,0,0],[[.27,.04],[.3,.24],[.22,.44],[0,.52],[-.24,.46],[-.3,.22],[-.27,.04]],.52,RD,.04);
   PL([[-.17,.22],[.17,.22],[.14,.04],[.06,-.05],[-.06,-.05],[-.14,.04]],.12,WH,A,[0,0,.25]);
   BX(.4,.09,.08,BK,A,[0,.26,.29],[0,0,0],.02);for(const s of[1,-1])PL([[0,0],[s*.11,.03],[s*.11,-.01],[0,-.03]],.02,M.eye,A,[s*.03,.265,.335]);
   PL([[0,.0],[.17,.16],[.13,.2],[0,.07],[-.13,.2],[-.17,.16]],.06,YL,A,[0,.34,.29]);
   slab([[.2,.48],[.04,.68],[-.18,.58],[-.2,.46]],.07,RD,A,'zy',0,.02);
   for(const s of[1,-1]){PL([[.12,.28],[-.02,.66],[-.1,.64],[-.06,.28]],.05,WH,A,[s*.29,0,0],[0,0,-s*.12],'zy');CY(.09,.09,.06,BK,A,[s*.3,.2,0],[0,0,PI/2]);CY(.05,.05,.07,YL,A,[s*.31,.2,0],[0,0,PI/2])}
   BX(.2,.08,.1,RD,A,[0,-.04,.26],[0,0,0],.03)}
  {const F=FR(bn.neck);CY(.13,.15,.26,BK,F,[0,.04,0]);RIB(F,.15,.14,2,[0,0,0])}

  // ---------------- chest: the car's own front end is the chest; white chest plates under it, black abdomen with a red plate and yellow light ----------------
  {const Ch=bn.chest,F=FR(Ch);BX(1.34,1.0,.86,BK,F,[0,.5,-.08],[0,0,0],0);CY(.09,.09,2.2,GY,F,[0,.78,-.06],[0,0,PI/2]);for(const s of[1,-1])SPH(.2,GY,F,[s*1.0,.78,-.06]);
   CARP(AP(Ch),(x,y,z)=>z>1.25&&!(Math.abs(x)>.62&&y<.6&&z<1.95),[0,.1,-1.72]);
   {const A=AP(Ch);PL([[-.66,.0],[.66,.0],[.5,-.36],[.16,-.46],[-.16,-.46],[-.5,-.36]],.16,WH,A,[0,.42,.36],[-.12,0,0]);
    PL([[-.12,0],[.12,0],[.08,-.2],[-.08,-.2]],.06,YL,A,[0,.32,.47],[-.12,0,0]);for(const s of[1,-1])LN(A,.4,.012,[s*.36,.24,.45],'xy').rotation.z=s*.6;
    BX(.8,.2,.5,BK,A,[0,1.0,-.2],[0,0,0],.04);for(const s of[1,-1])blk(A,[s*.66,.95,-.2],[0,0,-s*.25],[[.26,-.06],[.22,.08],[-.26,.1],[-.3,-.06]],.36,RD)}
   // back: the car's roof stood up as a backpack, and the car's two sides (doors, rear quarters, side glass, rear wheels) folded out behind the shoulders like wings
   CARP(AP(Ch),(x,y,z)=>z<-.25&&z>-1.95&&y>.92&&Math.abs(x)<.6,[0,1.3,.12],[-PI/2,0,0],.62);
   for(const s of[1,-1]){const A=AP(Ch),W=at(A,[s*1.05,1.05,-.78],[0,s*.8,s*.22]);
     CARP(W,(x,y,z)=>x*s>.32&&z<.7&&z>-2.36&&y>.3,[-s*.48,.48,.39],[-PI/2,0,0],.56);
     const wh=at(W,[s*.0,-.33,.17]);CWHEEL(wh,s,.24,.12);BX(.1,.34,.12,BK,W,[-s*.32,-.33,.17],[0,0,0],.02);CY(.04,.04,.4,GY,W,[-s*.16,-.33,.17],[0,0,PI/2])}
   {const A=AP(Ch);BX(.5,.32,.3,RD,A,[0,.06,.32],[0,0,0],.04);BX(.3,.05,.05,YL,A,[0,.12,.48]);for(let k=0;k<2;k++)BX(.62,.05,.4,BK,A,[0,-.08-k*.08,.2])}}

  // ---------------- waist and hips: black waist, white belt with a yellow buckle, red crotch plate, red side skirts with white panels ----------------
  {const W=bn.waist,F=FR(W);BX(.72,.5,.52,BK,F,[0,.2,-.02],[0,0,0],.04);RIB(F,.2,.4,4,[0,.2,-.02]);
   const A=AP(W);BX(.4,.32,.14,RD,A,[0,.2,.27],[0,0,0],.04);LN(A,.012,.26,[0,.2,.345])}
  {const H=bn.hips,F=FR(H);BX(.94,.36,.64,BK,F,[0,0,0],[0,0,0],0);CY(.1,.1,1.24,GY,F,[0,-.14,0],[0,0,PI/2]);for(const s of[1,-1])SPH(.19,GY,F,[s*.55,-.16,0]);
   const A=AP(H);blk(A,[0,.18,0],[0,0,0],[[.42,-.09],[.42,.07],[.36,.11],[-.36,.11],[-.42,.07],[-.42,-.09]],1.2,WH,.03);
   BX(.26,.17,.08,YL,A,[0,.18,.44],[0,0,0],.03);BX(.14,.09,.04,BK,A,[0,.18,.48],[0,0,0],.015);
   PL([[-.28,.06],[.28,.06],[.2,-.24],[.07,-.38],[-.07,-.38],[-.2,-.24]],.14,RD,A,[0,-.02,.37],[-.08,0,0]);LN(A,.012,.36,[0,-.12,.45]);
   blk(A,[0,-.02,-.36],[.15,0,0],[[.06,.18],[.06,-.18],[-.06,-.14],[-.06,.18]],.84,RD);
   for(const s of[1,-1]){const g=blk(AP(H),[s*.7,-.02,.02],[0,0,s*.22],[[.32,.18],[.36,-.16],[.22,-.5],[-.24,-.44],[-.32,.18]],.12,RD);
     PL([[.2,.1],[.24,-.12],[.13,-.36],[-.15,-.32],[-.2,.1]],.03,WH,g,[s*.065,0,0],[0,0,0],'zy')}}

  // ---------------- arms ----------------
  for(const s of[1,-1]){
    // shoulder: big red block pauldron, white front panel with a yellow stripe, black lower trim, white side plate with black vents
    {const Sh=bn.sh[s],F=FR(Sh);SPH(.27,GY,F,[0,0,0]);CY(.15,.14,.6,BK,F,[0,-.38,0]);
     const A=AP(Sh),g=blk(A,[s*.12,.1,0],[0,0,-s*.08],[[.42,-.18],[.46,.2],[.32,.38],[-.3,.38],[-.46,.22],[-.46,-.18]],.66,RD,.045);
     PL([[-.26,.26],[.26,.26],[.28,-.12],[-.28,-.12]],.05,WH,g,[0,0,.45]);BX(.5,.05,.03,YL,g,[0,.1,.48]);LN(g,.012,.3,[0,.08,.48]);
     BX(.7,.08,.94,BK,g,[0,-.2,0],[0,0,0],.02);
     PL([[.3,-.12],[.32,.2],[.2,.3],[-.3,.3],[-.32,-.12]],.04,WH,g,[s*.33,0,0],[0,0,0],'zy');for(let k=0;k<3;k++)BX(.03,.03,.34,BK,g,[s*.355,.12-k*.08,-.02],[0,0,0],.008);
     // upper arm: white sleeve over a grey joint
     const u=blk(AP(Sh),[0,-.44,0],[0,0,0],[[.19,.16],[.21,-.2],[.16,-.26],[-.19,-.24],[-.21,.16]],.34,WH,.03);BX(.36,.05,.36,BK,u,[0,-.06,0],[0,0,0],.015)}
    // forearm: chunky red gauntlet, white outer plate with a yellow stripe, white front plate, black wrist cuff
    {const El=bn.el[s],F=FR(El);SPH(.2,GY,F,[0,0,0]);CY(.14,.12,.6,BK,F,[0,-.38,0]);
     const A=AP(El),g=blk(A,[0,0,0],[0,0,0],[[.3,-.06],[.34,-.3],[.3,-.68],[-.28,-.7],[-.33,-.3],[-.28,-.06]],.54,RD,.045);
     PL([[.22,-.12],[.26,-.3],[.2,-.6],[-.2,-.62],[-.25,-.3],[-.2,-.12]],.04,WH,g,[s*.28,0,0],[0,0,0],'zy');BX(.03,.04,.4,YL,g,[s*.305,-.36,0],[0,0,0],.01);
     PL([[-.2,0],[.2,0],[.22,-.3],[0,-.4],[-.22,-.3]],.05,WH,g,[0,-.14,.32],[-.05,0,0]);
     BX(.5,.1,.56,BK,g,[0,-.72,0],[0,0,0],.02);BX(.36,.2,.1,BK,g,[0,0,-.3],[0,0,0],.03)}
    // hand: black toy fist (open or curled fingers, picked by the animation), red plate on the back of the hand
    {const Hd=bn.hand[s],A=AP(Hd),h=bn.hands[s];BX(.22,.34,.46,BK,A,[s*.02,-.15,0],[0,0,0],.03);BX(.06,.28,.4,RD,A,[s*.15,-.14,0],[0,0,0],.02);
     for(let f=0;f<4;f++){const z=.18-f*.12;
       BX(.095,.2,.08,BK,h.O,[-s*.01,-.43,z],[0,0,-s*.15],.02);BX(.09,.16,.075,GY,h.O,[-s*.05,-.6,z],[0,0,-s*.4],.02);
       BX(.095,.2,.08,BK,h.Fi,[-s*.09,-.35,z],[0,0,-s*1.2],.02);BX(.09,.16,.075,GY,h.Fi,[-s*.23,-.32,z],[0,0,-s*2.4],.02)}
     BX(.09,.2,.09,BK,h.O,[-s*.12,-.3,.32],[-.3,0,-s*.5],.02);BX(.09,.2,.09,BK,h.Fi,[-s*.26,-.28,.22],[0,0,-s*1.4],.02)}}

  // ---------------- legs ----------------
  const LT=o.LK||1,LS=o.LF||1.04;
  for(const s of[1,-1]){
    // thigh: white block with a red front panel and black inner side
    {const Th=bn.th[s],F=FR(Th);SPH(.24,GY,F,[0,0,0]);CY(.15,.13,LT-.2,BK,F,[0,-LT/2,0]);
     const A=AP(Th),b=-LT,g=blk(A,[0,0,0],[0,0,0],[[.3,-.16],[.33,-.6],[.3,b+.2],[-.28,b+.2],[-.32,-.6],[-.28,-.16]],.5,WH,.04);
     PL([[-.17,-.2],[.17,-.2],[.19,b+.5],[0,b+.3],[-.19,b+.5]],.04,RD,g,[0,0,.33]);LN(g,.38,.012,[0,-.5,.35]);
     PL([[.26,-.2],[.28,b+.3],[-.24,b+.3],[-.26,-.2]],.04,BK,g,[-s*.25,0,0],[0,0,0],'zy')}
    // knee: red cap with a yellow light. shin: thick red block flaring to the ankle, white front panel with black vents, black calf, car wheel on the outside
    {const Kn=bn.kn[s],F=FR(Kn),b=-LS;CY(.17,.17,.5,GY,F,[0,0,0],[0,0,PI/2]);CY(.15,.13,LS-.2,BK,F,[0,-LS/2,0]);
     const A=AP(Kn),kp=blk(A,[0,0,0],[0,0,0],[[.5,.2],[.56,.02],[.46,-.18],[.18,-.22],[.14,.22],[.36,.28]],.48,RD,.04);BX(.18,.06,.04,YL,kp,[0,.04,.55],[0,0,0],.015);
     const g=blk(AP(Kn),[0,0,0],[0,0,0],[[.36,-.18],[.4,-.6],[.46,b+.3],[.4,b+.06],[-.36,b+.06],[-.4,-.6],[-.32,-.18]],.66,RD,.045);
     PL([[-.24,0],[.24,0],[.27,-.62],[.2,-.72],[-.2,-.72],[-.27,-.62]],.05,WH,g,[0,-.3,.42],[-.05,0,0]);for(let k=0;k<3;k++)BX(.3,.03,.03,BK,g,[0,-.48-k*.07,.46],[-.05,0,0],.008);
     BX(.5,.6,.06,BK,g,[0,-.62,-.37],[0,0,0],.02);BX(.04,.3,.3,YL,g,[-s*.335,-.5,.12],[0,0,0],.01);
     const Wg=AP(Kn),w=at(Wg,[s*.44,.44+b,-.04]);CWHEEL(w,s,.42,.24);CY(.07,.07,.2,GY,Wg,[s*.33,.44+b,-.04],[0,0,PI/2]);
     mk(new THREE.TorusGeometry(.48,.06,6,20,PI),RD,Wg,s*.42,.44+b,-.04,0,PI/2,0)}
    // foot: big red foot, white toe block, yellow heel spur, black sole
    {const Ft=bn.ft[s],F=FR(Ft);SPH(.15,GY,F,[0,0,0]);
     const A=AP(Ft),g=blk(A,[0,0,0],[0,0,0],[[.6,-.1],[.58,.06],[.36,.16],[.12,.22],[-.2,.22],[-.44,.12],[-.5,-.1]],.7,RD,.04);
     blk(A,[0,0,0],[0,0,0],[[.86,-.12],[.84,.02],[.68,.09],[.52,.09],[.52,-.12]],.72,WH,.03);
     blk(A,[0,0,0],[0,0,0],[[-.42,.08],[-.6,.02],[-.64,-.12],[-.42,-.12]],.4,YL,.03);
     BX(.74,.05,1.5,BK,A,[0,-.125,.12],[0,0,0],.01)}}
  for(const g of FRM)VIS.push({g,w0:0,w1:1,min:1});return{n0,n1:parts.length,FRM}}
