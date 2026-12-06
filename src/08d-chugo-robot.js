// ---------- Chugo robot (new design, built from scratch from the concept sheet) ----------
// Only the rig's joints are reused so the game's animation still drives it; every visible piece is new.
// Concept: a heavily armoured crimson muscle-car robot. Armour is made of many small sheet-metal tiles with seams and
// rivets over a dark mechanical body; red paint with some grey tiles mixed in. Car parts: bonnet across the upper chest,
// black grille with four blue headlights and the bumper across the lower chest, front wheels behind the shoulders,
// rear wheels on the outside of the shins, roof and rear glass on the back. Helmet with a tall centre crest and two
// upright side horns, grey face mask, glowing blue eyes. Tiles are damage parts: they dent and can be torn off.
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

  // ================= head (small, as on the sheet) =================
  {const Hd=bn.head,F=FR(Hd);CY(.11,.13,.22,M.gun,F,[0,.06,0]);RIB(F,.12,.14,3,[0,.02,0]);
   const A=AP(Hd);BX(.44,.44,.46,M.frame,A,[0,.3,-.04]);
   AB(A,[0,.5,-.04],[0,0,0],.54,.14,.56,{f:[1,2],s:[1,2],top:[1,2],riv:.2});
   BX(.48,.3,.06,M.paint,A,[0,.3,-.3]);
   for(const s of[1,-1])tiles(A,'zy',[[-.28,-.16],[.2,-.12],[.24,.14],[-.26,.16]],1,2,{t:.05,nrm:s,riv:.3},[s*.265,.33,-.04]);
   // centre crest along the top of the helmet, grey core in its middle
   PL([[.31,-.02],[.28,.08],[.1,.2],[-.16,.2],[-.28,.06],[-.28,-.02]],.08,M.paint,A,[0,.56,-.04],[0,0,0],'zy');
   PL([[.2,.02],[.08,.13],[-.1,.13],[-.18,.02]],.1,M.grey,A,[0,.56,-.04],[0,0,0],'zy');
   // side horns: upright fins rising from the helmet sides
   for(const s of[1,-1]){const h=at(A,[s*.29,.46,-.08],[0,0,-s*.1]);
     slab([[.07,0],[.05,.36],[0,.42],[-.05,.36],[-.1,.04],[-.06,0]],.05,M.paint,h,'zy');slab([[.03,.05],[.02,.28],[-.04,.28],[-.05,.05]],.065,M.grey,h,'zy')}
   // face: heavy V brow, recessed visor with angled blue eyes, grey mask, nose ridge, mouth vents, cheek plates, ear discs
   PL([[-.28,.05],[-.06,.08],[0,.03],[.06,.08],[.28,.05],[.26,-.04],[.08,-.02],[0,-.07],[-.08,-.02],[-.26,-.04]],.1,M.paint,A,[0,.44,.23],[-.2,0,0]);
   BX(.4,.09,.05,M.trim,A,[0,.355,.225]);
   for(const s of[1,-1]){PL(X([[-.075,.024],[.07,.012],[.075,-.016],[-.06,-.026]],s),.02,M.glow,A,[s*.088,.355,.255]);glow(A,s*.088,.355,.29,.2,0x5aa8ff,.9)}
   PL([[-.18,.11],[.18,.11],[.17,-.02],[.09,-.2],[-.09,-.2],[-.17,-.02]],.08,M.grey,A,[0,.2,.21]);
   BX(.05,.12,.05,M.grey,A,[0,.25,.26]);for(let k=0;k<3;k++)BX(.13-.02*k,.014,.02,M.trim,A,[0,.15-k*.03,.255]);
   for(const s of[1,-1]){PL(X([[0,.1],[.1,.08],[.12,-.06],[.03,-.12]],s),.04,M.grey,A,[s*.15,.22,.19],[0,s*.5,0]);
     CY(.11,.11,.08,M.grey,A,[s*.28,.3,-.02],[0,0,PI/2],22);CY(.07,.07,.1,M.trim,A,[s*.29,.3,-.02],[0,0,PI/2],18);CY(.03,.03,.12,M.grey,A,[s*.3,.3,-.02],[0,0,PI/2],10)}}
  // ================= neck =================
  {const F=FR(bn.neck);CY(.14,.16,.3,M.gun,F,[0,.05,0]);RIB(F,.16,.18,3,[0,0,0]);
   for(const s of[1,-1]){piston(F,[s*.14,-.12,-.04],[s*.11,.16,-.07],.022);HOSE(F,[[s*.07,-.12,.1],[s*.09,.02,.13],[s*.05,.16,.08]],.018)}}

  // ================= chest: broad and deep. bonnet on top, grille + four headlights + bumper across the lower chest =================
  {const Ch=bn.chest,F=FR(Ch);BX(1.44,1.0,.9,M.frame,F,[0,.5,-.1],[0,0,0],0);CY(.09,.09,2.2,M.gun,F,[0,.78,-.06],[0,0,PI/2]);
   for(const s of[1,-1]){SPH(.2,M.gun,F,[s*1.0,.78,-.06]);piston(F,[s*.45,.05,-.32],[s*.92,.62,-.32],.045)}
   // bonnet: a real car hood laid almost flat over the chest - smooth crowned panel overhanging the grille, power dome with a cowl scoop, fender crowns and shut lines
   {const A=AP(Ch),HP=[[.76,.82],[.79,.89],[.74,.95],[.45,1.0],[.12,1.03],[-.14,1.04],[-.14,.82]];
    slab(HP,1.6,M.paint,A,'zy',0,.045);
    slab([[.64,.93],[.42,1.035],[.12,1.068],[-.1,1.078],[-.1,.95],[.64,.9]],.56,M.paint,A,'zy',0,.03);
    BX(.4,.05,.1,M.trim,A,[0,1.07,-.06],[0,0,0],.015);BX(.04,.012,.62,M.trim,A,[0,1.08,.28],[-.11,0,0],.004);
    for(const s of[1,-1]){slab([[.74,.93],[.45,1.02],[.12,1.05],[-.14,1.06],[-.14,.98],[.74,.9]],.14,M.paint,at(A,[s*.76,0,0]),'zy',0,.03);
      slab([[.72,.956],[.45,1.006],[.12,1.036],[-.14,1.046],[-.14,1.03],[.72,.94]],.014,M.trim,at(A,[s*.66,0,0]),'zy',0,0);
      slab([[.78,.83],[.8,.89],[.76,.93],[.74,.83]],.02,M.trim,at(A,[s*.72,0,0]),'zy',0,0)}
    BX(1.5,.014,.02,M.trim,A,[0,.86,.795]);BX(1.2,.03,.02,M.chrome,A,[0,.84,.8])}
   {const A=at(AP(Ch),[0,.2,.11]);BX(1.62,.4,.34,M.frame,A,[0,.4,.32]);
    BX(1.6,.25,.08,M.trim,A,[0,.48,.48]);for(let k=0;k<4;k++)BX(1.5,.014,.03,M.grey,A,[0,.4+k*.052,.525]);BX(.05,.25,.06,M.paint,A,[0,.48,.525]);
    for(const s of[1,-1]){BX(.4,.22,.05,M.gun,A,[s*.6,.48,.51]);
      for(const x of[.52,.7]){const L=at(A,[s*x,.48,.53]);CY(.08,.08,.06,M.chrome,L,[0,0,0],[PI/2,0,0],24);CY(.066,.066,.064,M.trim,L,[0,0,.004],[PI/2,0,0],24);
        CY(.048,.048,.07,M.lens,L,[0,0,.008],[PI/2,0,0],20);mk(new THREE.TorusGeometry(.058,.008,6,24),M.glow,L,0,0,.04);glow(L,0,0,.07,.36,0x6ab0ff,.8)}}
    BX(1.76,.11,.2,M.grey,A,[0,.31,.5]);for(const s of[1,-1])BX(.14,.03,.02,M.glow,A,[s*.62,.31,.605]);
    tiles(A,'xy',[[-.82,-.075],[.82,-.075],[.84,.075],[-.84,.075]],1,3,{t:.11,riv:.5},[0,.18,.49]);BX(1.56,.05,.16,M.trim,A,[0,.1,.47])}
   // chest sides (front wings) reaching up under the shoulders: sculpted blocks with a grey outer plate
   for(const s of[1,-1]){const A=AP(Ch);const g=blk(A,[s*.82,.32,-.04],[0,0,0],[[.46,0],[.47,.42],[.36,.72],[-.36,.74],[-.47,.5],[-.47,0]],.38);
     PL([[.32,.08],[.34,.4],[.24,.56],[-.26,.56],[-.34,.36],[-.32,.08]],.035,M.grey,g,[s*.2,0,0],[0,0,0],'zy');SM(g,.012,.5,[s*.218,.3,-.02],'zy');
     RV(g,'zy',[[s*.225,.12,.26],[s*.225,.12,-.26],[s*.225,.48,.2]]);
     blk(A,[s*.5,.96,-.2],[0,0,-s*.2],[[.28,-.04],[.24,.1],[-.26,.12],[-.3,-.04]],.4)}
   {const A=AP(Ch);blk(A,[0,.94,-.22],[0,0,0],[[.24,-.04],[.2,.1],[-.22,.1],[-.24,-.04]],.62,M.grey)}
   // back: roof sloping into the rear glass, trunk lid with tail lamps
   {const A=AP(Ch);const g=blk(A,[0,.12,-.6],[0,0,0],[[.08,0],[.08,.88],[-.06,.9],[-.2,.62],[-.24,.3],[-.22,0]],1.34);
    PL([[-.48,0],[.48,0],[.44,.3],[-.44,.3]],.03,M.glass,g,[0,.62,-.13],[.5,PI,0]);SM(g,1.2,.014,[0,.3,-.245]);
    
    for(const s of[1,-1]){BX(.32,.045,.02,M.tail,g,[s*.42,.18,-.235]);PL([[.06,.86],[-.08,.86],[-.2,.6],[.06,.6]],.04,M.grey,g,[s*.65,0,0],[0,0,0],'zy')}}
   // abdomen: red armour column with grey side plates over dark ribs
   {const A=AP(Ch);for(let k=0;k<2;k++){BX(.36,.11,.14,M.paint,A,[0,.12-k*.13,.34]);for(const s of[1,-1]){BX(.3,.05,.08,M.gun,A,[s*.33,.1-k*.09,.3],[0,0,s*.15]);BX(.16,.1,.06,M.grey,A,[s*.26,.12-k*.13,.33],[0,s*.3,0])}}}}

  // ================= waist =================
  {const W=bn.waist,F=FR(W);for(let k=0;k<4;k++)BX(.66-.04*k,.08,.5,M.gun,F,[0,.02+k*.12,-.02]);RIB(F,.15,.5,5,[0,.2,-.14]);
   for(const s of[1,-1]){piston(F,[s*.36,-.02,.06],[s*.38,.44,.08]);HOSE(F,[[s*.18,-.06,.24],[s*.24,.2,.28],[s*.16,.46,.26]],.024)}
   {const C=AP(W);BX(.84,.52,.56,M.frame,C,[0,.2,-.02]);for(let k=0;k<4;k++)BX(.9,.05,.5,M.gun,C,[0,.02+k*.13,-.02]);
    for(const t of[1,-1]){const fl=blk(C,[t*.46,.2,0],[0,0,-t*.08],[[.28,.24],[.3,-.08],[.2,-.26],[-.26,-.24],[-.3,.24]],.12,M.gun);PL([[.2,.16],[.22,-.06],[.12,-.18],[-.18,-.16],[-.22,.16]],.03,M.paint,fl,[t*.065,0,0],[0,0,0],'zy');RV(fl,'zy',[[t*.08,.1,.12],[t*.08,.1,-.12]])}}
   const A=AP(W);for(let k=0;k<3;k++){BX(.38,.1,.14,M.paint,A,[0,.06+k*.12,.3]);for(const s of[1,-1])BX(.2,.1,.08,M.grey,A,[s*.3,.06+k*.12,.28],[0,s*.35,0])}}

  // ================= hips =================
  {const H=bn.hips,F=FR(H);BX(.94,.38,.64,M.frame,F,[0,0,0],[0,0,0],0);CY(.1,.1,1.24,M.gun,F,[0,-.14,0],[0,0,PI/2]);for(const s of[1,-1])SPH(.19,M.gun,F,[s*.55,-.16,0]);
   const A=AP(H);blk(A,[0,.18,0],[0,0,0],[[.42,-.08],[.42,.06],[.36,.1],[-.36,.1],[-.42,.06],[-.42,-.08]],1.22,M.grey);
   for(const x of[-.4,-.13,.13,.4])SM(A,.012,.14,[x,.18,.425]);
   PL([[-.3,.12],[.3,.12],[.22,-.26],[.06,-.4],[-.06,-.4],[-.22,-.26]],.12,M.paint,A,[0,-.02,.38],[-.1,0,0]);SM(A,.012,.4,[0,-.08,.45],'xy');
   PL([[-.22,.06],[.22,.06],[.18,-.08],[-.18,-.08]],.05,M.grey,A,[0,.02,.45],[-.1,0,0]);RV(A,'xy',[[-.16,.02,.48],[.16,.02,.48]]);
   blk(A,[0,-.02,-.36],[.15,0,0],[[.06,.18],[.06,-.18],[-.06,-.14],[-.06,.18]],.86);
   for(const s of[1,-1]){const sk=AP(H);const g=blk(sk,[s*.7,-.02,.02],[0,0,s*.24],[[.34,.2],[.4,-.18],[.26,-.56],[.02,-.66],[-.28,-.46],[-.36,.2]],.12);
     PL([[.4,-.14],[.26,-.54],[.02,-.64],[-.28,-.44],[-.34,-.14]],.03,M.trim,g,[s*.06,0,0],[0,0,0],'zy');BX(.02,.02,.6,M.chrome,g,[s*.07,-.1,0]);SM(g,.012,.44,[s*.082,-.14,.02],'zy');RV(g,'zy',[[s*.082,.08,.16],[s*.082,.08,-.16],[s*.082,-.36,0]])}}

  // ================= arms =================
  for(const s of[1,-1]){
    // shoulder: pauldron swept back with a chamfered front, grey tier under it, tiled top, wheel standing on its outer side
    {const Sh=bn.sh[s],F=FR(Sh);SPH(.27,M.gun,F,[0,0,0]);CY(.15,.14,.6,M.frame,F,[0,-.38,0]);RIB(F,.15,.2,3,[0,-.2,0]);
     piston(F,[s*.02,-.08,.19],[0,-.66,.18],.035);HOSE(F,[[-s*.1,-.05,-.16],[-s*.14,-.35,-.19],[-s*.06,-.62,-.14]],.022);
     // shoulder = a car front fender: crowned front, the back scooped out into a wheel well so the wheel (in its original spot, up behind the shoulder) sits in it
     const A=AP(Sh),g=at(A,[s*.06,.1,0]),wz=-.44,wy=.4,WR=.5,arc=[];for(let k=0;k<=12;k++){const a=-1.91*k/12;arc.push([wz+WR*Math.cos(a),wy+WR*Math.sin(a)])}
     const FP=[[.5,-.16],[.54,.12],[.48,.28],[.3,.38],[.12,.4],...arc,[-.6,-.16]];
     slab(FP,.5,M.paint,g,'zy',0,.045);slab([[.44,-.16],[.4,-.3],[-.5,-.3],[-.54,-.16]],.44,M.grey,g,'zy',0,.02);
     slab(FP,.06,M.paint,at(g,[s*.28,0,0]),'zy',0,.02);
     SM(g,.012,.3,[s*.315,.12,.38],'zy');BX(.02,.018,.34,M.chrome,g,[s*.315,.3,.3]);BX(.12,.04,.02,M.glow,g,[s*.12,.1,.545]);
     // wheel: same as before, up behind the shoulder
     const Wg=AP(Sh),w=at(Wg,[s*.02,.5,-.44],[0,-s*.3,0]);WHEEL(w,s,.44,.3);
     // upper arm: dark core with grey plates, a red strip on the outside
     const A2=AP(Sh,[.82,1,.85]),u=blk(A2,[s*.06,-.46,0],[0,0,0],[[.2,.2],[.22,-.18],[.15,-.26],[-.2,-.24],[-.22,.2]],.38,M.gun);
     PL([[.16,.14],[.18,-.14],[-.16,-.16],[-.18,.14]],.04,M.grey,u,[s*.2,0,0],[0,0,0],'zy');PL([[.1,.1],[.12,-.1],[-.1,-.1],[-.1,.1]],.03,M.paint,u,[s*.225,0,0],[0,0,0],'zy');
     PL([[-.14,.16],[.14,.16],[.14,-.18],[-.14,-.18]],.04,M.grey,u,[0,0,.22])}
    // forearm: dark core wrapped by a tall red outer fin, a red chevron over a grey plate in front, grey inner plate, red elbow guard
    {const El=bn.el[s],F=FR(El);SPH(.21,M.gun,F,[0,0,0]);CY(.15,.13,.6,M.frame,F,[0,-.38,0]);piston(F,[0,-.05,-.2],[0,-.66,-.18],.035);
     const A=AP(El,[.78,1,.82]);blk(A,[0,0,0],[0,0,0],[[.25,-.06],[.27,-.66],[-.25,-.68],[-.27,-.06]],.5,M.frame);
     // outer forearm = a car door: panel in a shut-line gap; the side window sits fully below the elbow - black rubber frame, slanted A-pillar, rounded rear corner, tinted glass with a reflection streak; chrome belt line, handle, character line
     {const D=AP(El),dg=at(at(D,[s*.21,-.405,.02],[PI/2,0,0]),[0,.405,0]);slab([[.34,-.06],[.35,-.75],[-.32,-.77],[-.34,-.06]],.05,M.trim,dg,'zy',0,.01);
      slab([[.325,-.075],[.335,-.735],[-.305,-.755],[-.325,-.075]],.07,M.paint,at(dg,[s*.014,0,0]),'zy',0,.02);
      const WN=(i)=>[[.15-i*.5,-.11-i],[.3-i,-.5+i],[-.29+i,-.5+i],[-.29+i,-.15-i*.3],[-.26+i*.6,-.11-i]];
      slab(WN(0),.02,M.trim,at(dg,[s*.052,0,0]),'zy',0,0);slab(WN(.025),.02,M.glass,at(dg,[s*.058,0,0]),'zy',0,0);
      slab([[.12,-.16],[.16,-.16],[-.02,-.44],[-.06,-.44]],.006,M.chrome,at(dg,[s*.07,0,0]),'zy',0,0);slab([[.0,-.16],[.02,-.16],[-.16,-.44],[-.18,-.44]],.006,M.chrome,at(dg,[s*.07,0,0]),'zy',0,0);
      BX(.02,.018,.6,M.chrome,dg,[s*.064,-.53,0]);BX(.028,.035,.13,M.chrome,dg,[s*.066,-.6,-.15]);BX(.014,.012,.58,M.trim,dg,[s*.058,-.68,0])}
     PL([[-.25,0],[.25,0],[.25,-.2],[-.25,-.2]],.05,M.grey,A,[0,-.08,.28],[-.05,0,0]);
     PL([[-.27,0],[.27,0],[.27,-.28],[0,-.46],[-.27,-.28]],.06,M.paint,A,[0,-.24,.3],[-.05,0,0]);SM(A,.012,.34,[0,-.44,.34]);RV(A,'xy',[[-.2,-.3,.34],[.2,-.3,.34]]);
     PL([[.2,-.1],[.22,-.56],[-.2,-.58],[-.22,-.12]],.05,M.grey,A,[-s*.28,0,0],[0,0,0],'zy');
     blk(A,[0,0,-.22],[0,0,0],[[.06,.16],[-.18,.12],[-.22,-.18],[.06,-.22]],.44,M.paint);RIB(A,.22,.12,2,[0,-.77,0])}
    // hand: heavy black fist, red plate on the back of the hand (fingers open or curled, picked by the animation)
    {const Hd=bn.hand[s],A=AP(Hd),h=bn.hands[s];BX(.2,.34,.46,M.frame,A,[s*.02,-.15,0]);BX(.06,.28,.42,M.paint,A,[s*.15,-.14,0]);BX(.22,.07,.5,M.gun,A,[0,-.33,0]);
     for(let f=0;f<4;f++){const z=.18-f*.12;
       BX(.09,.2,.075,M.gun,h.O,[-s*.01,-.43,z],[0,0,-s*.15]);BX(.085,.16,.07,M.frame,h.O,[-s*.05,-.6,z],[0,0,-s*.4]);
       BX(.09,.2,.075,M.gun,h.Fi,[-s*.09,-.35,z],[0,0,-s*1.2]);BX(.085,.16,.07,M.frame,h.Fi,[-s*.23,-.32,z],[0,0,-s*2.4]);BX(.1,.04,.08,M.frame,h.Fi,[-s*.03,-.37,z])}
     BX(.085,.2,.085,M.gun,h.O,[-s*.12,-.3,.32],[-.3,0,-s*.5]);BX(.085,.2,.085,M.gun,h.Fi,[-s*.26,-.28,.22],[0,0,-s*1.4])}}

  // ================= legs (long, as on the sheet): each segment is two armour blocks with black mechanics showing between them =================
  const LT=o.LK||1,LS=o.LF||1.04;
  for(const s of[1,-1]){
    // thigh: red hip cap; upper block = dark core + grey front plate + red side plates; black gap; lower block = red front plate over the knee
    {const Th=bn.th[s],F=FR(Th);SPH(.25,M.gun,F,[0,0,0]);CY(.15,.13,LT-.2,M.frame,F,[0,-LT/2,0]);RIB(F,.17,.18,3,[0,-.86,0]);
     piston(F,[0,-.1,.22],[0,-LT+.14,.2],.045);HOSE(F,[[s*.18,-.1,-.1],[s*.22,-LT/2,-.14],[s*.16,-LT+.16,-.08]],.024);
     const A=AP(Th);blk(A,[s*.05,-.1,0],[0,0,s*.06],[[.32,.1],[.34,-.1],[.26,-.18],[-.32,-.18],[-.34,.1],[-.26,.16],[.26,.16]],.5);
     const A2=AP(Th,[.84,1,.86]),g=blk(A2,[0,0,0],[0,0,0],[[.3,-.2],[.33,-.5],[.29,-.8],[-.29,-.8],[-.32,-.48],[-.28,-.2]],.48,M.frame);
     PL([[-.27,-.22],[.27,-.22],[.29,-.56],[.12,-.78],[-.12,-.78],[-.29,-.56]],.07,M.grey,g,[0,0,.31]);PL([[-.2,0],[.2,0],[.2,-.08],[0,-.16],[-.2,-.08]],.03,M.paint,g,[0,-.28,.35]);
     RV(g,'xy',[[-.2,-.28,.35],[.2,-.28,.35],[-.15,-.66,.35],[.15,-.66,.35]]);
     PL([[.3,-.22],[.35,-.5],[.25,-.78],[-.2,-.78],[-.3,-.52],[-.26,-.22]],.07,M.paint,g,[s*.26,0,0],[0,0,0],'zy');
     SM(g,.012,.5,[s*.3,-.5,.2],'zy');BX(.02,.03,.12,M.chrome,g,[s*.305,-.36,.02]);BX(.02,.02,.4,M.chrome,g,[s*.3,-.7,0]);
     PL([[.24,-.28],[.26,-.52],[.18,-.74],[-.2,-.74],[-.24,-.28]],.06,M.paint,g,[-s*.26,0,0],[0,0,0],'zy');
     const A3=AP(Th,[.84,1,.86]),b=-LT,h=blk(A3,[0,0,0],[0,0,0],[[.27,-.9],[.3,b+.42],[.25,b+.14],[-.26,b+.14],[-.28,b+.4],[-.25,-.9]],.44,M.frame);
     PL([[-.25,-.9],[.25,-.9],[.27,b+.34],[0,b+.16],[-.27,b+.34]],.07,M.paint,h,[0,0,.29]);SM(h,.012,.2,[0,b+.36,.33]);RV(h,'xy',[[-.17,-.96,.33],[.17,-.96,.33]]);
     for(const t of[1,-1])PL([[.24,-.92],[.27,b+.4],[.2,b+.16],[-.2,b+.16],[-.24,-.92]],.05,t===s?M.grey:M.gun,h,[t*.235,0,0],[0,0,0],'zy')}
    // knee guard. shin: upper block (grey plate + red chevron), black ribbed gap, flared lower block (red sides, grey / red front) carrying the wheel
    {const Kn=bn.kn[s],F=FR(Kn),b=-LS;CY(.17,.17,.5,M.gun,F,[0,0,0],[0,0,PI/2]);CY(.15,.13,LS-.2,M.frame,F,[0,-LS/2,0]);RIB(F,.18,.12,2,[0,-.64,0]);
     piston(F,[0,-.05,-.26],[0,b+.14,-.24],.05);for(const t of[1,-1])CY(.12,.12,.08,M.frame,F,[t*.27,0,0],[0,0,PI/2]);
     const A=AP(Kn,[.8,1,.88]),kp=blk(A,[0,0,0],[0,0,0],[[.54,.22],[.6,.02],[.48,-.2],[.2,-.22],[.14,.24],[.38,.3]],.54);
     PL([[.38,.2],[.44,.02],[.36,-.12],[.22,-.12],[.22,.2]],.12,M.grey,kp,[0,0,0],[0,0,0],'zy');
     const A2=AP(Kn,[.76,1,.8]),g=blk(A2,[0,0,0],[0,0,0],[[.34,-.16],[.37,-.4],[.34,-.6],[-.3,-.6],[-.34,-.38],[-.3,-.16]],.56,M.frame);
     for(const t of[1,-1])PL([[.36,-.14],[.4,-.4],[.36,-.6],[-.3,-.6],[-.36,-.36],[-.3,-.14]],.07,t===s?M.paint:M.gun,g,[t*.3,0,0],[0,0,0],'zy');
     PL([[-.26,0],[.26,0],[.28,-.18],[-.28,-.18]],.05,M.grey,g,[0,-.16,.37],[-.05,0,0]);RV(g,'xy',[[-.19,-.24,.4],[.19,-.24,.4]]);
     PL([[-.32,0],[.32,0],[.32,-.08],[0,-.24],[-.32,-.08]],.07,M.paint,g,[0,-.34,.39],[-.06,0,0]);
     const g2=blk(A2,[0,0,0],[0,0,0],[[.38,-.7],[.44,-.98],[.46,b+.3],[.38,b+.06],[-.34,b+.06],[-.38,-.98],[-.32,-.7]],.62,M.frame);
     PL([[.4,-.68],[.47,-.98],[.5,b+.3],[.32,b+.03],[-.3,b+.03],[-.4,-.96],[-.32,-.68]],.08,M.paint,g2,[s*.33,0,0],[0,0,0],'zy');
     PL([[.24,-.8],[.3,-1.0],[.32,b+.34],[-.2,b+.3],[-.26,-.98],[-.2,-.8]],.03,M.grey,g2,[s*.38,0,0],[0,0,0],'zy');
     PL([[.36,-.7],[.42,-.98],[.44,b+.3],[-.2,b+.2],[-.32,-.96],[-.26,-.7]],.07,M.paint,g2,[-s*.32,0,0],[0,0,0],'zy');
     PL([[-.3,0],[.3,0],[.32,-.3],[-.32,-.3]],.05,M.grey,g2,[0,-.72,.42],[-.08,0,0]);SM(g2,.5,.012,[0,-.88,.45]);
     PL([[-.36,0],[.36,0],[.36,-.1],[0,-.34],[-.36,-.1]],.07,M.paint,g2,[0,-.98,.46],[-.1,0,0]);SM(g2,.012,.26,[0,-1.16,.5]);BX(.03,.05,.16,M.tail,g2,[s*.42,-.86,.3]);RV(g2,'xy',[[-.26,-1.02,.5],[.26,-1.02,.5]]);
     PL([[-.3,0],[.3,0],[.34,b+1.3],[-.34,b+1.3]],.05,M.grey,g2,[0,-1.3,.43],[-.12,0,0]);
     PL([[-.24,0],[.24,0],[.22,-.36],[-.22,-.36]],.04,M.gun,g,[0,-.18,-.33]);PL([[-.26,0],[.26,0],[.24,-.5],[-.24,-.5]],.04,M.gun,g2,[0,-.76,-.37]);BX(.26,.045,.02,M.tail,g2,[0,-.96,-.4]);
     blk(A2,[0,b+.05,.02],[0,0,0],[[.42,-.06],[.42,.06],[-.38,.06],[-.38,-.06]],.72,M.gun);
     const Wg=AP(Kn),w=at(Wg,[s*.47,.44+b,-.04]);WHEEL(w,s,.38,.24);CY(.07,.07,.2,M.gun,Wg,[s*.36,.44+b,-.04],[0,0,PI/2]);
     mk(new THREE.TorusGeometry(.47,.05,6,20,PI),M.paint,Wg,s*.45,.44+b,-.04,0,PI/2,0)}
    // boot: sloped red instep, two grey claw toes with red caps, heel spur, rubber sole
    {const Ft=bn.ft[s],F=FR(Ft);SPH(.16,M.gun,F,[0,0,0]);CY(.08,.08,.56,M.grey,F,[0,0,0],[0,0,PI/2]);
     const A=AP(Ft,[.8,1,.86]),g=blk(A,[0,0,0],[0,0,0],[[.62,-.1],[.6,.04],[.4,.14],[.2,.2],[-.18,.22],[-.44,.12],[-.5,-.1]],.82);
     PL([[-.3,0],[.3,0],[.28,-.34],[-.28,-.34]],.035,M.grey,g,[0,.2,.18],[-1.25,0,0]);SM(g,.012,.5,[0,.15,.36],'xy',0).rotation.x=-1.25;
     for(const t of[1,-1]){const tc=blk(A,[t*.205,0,0],[0,t*.05,0],[[.96,-.12],[.92,.02],[.7,.1],[.5,.1],[.5,-.12]],.37,M.grey);
       PL([[.86,.02],[.7,.08],[.56,.08],[.56,.02]],.3,M.paint,tc,[0,.035,0],[0,0,0],'zy');BX(.3,.035,.04,M.trim,tc,[0,-.03,.95]);{const L=at(tc,[0,.0,.93]);CY(.04,.04,.03,M.lens,L,[0,0,0],[PI/2,0,0],14)}RV(tc,'zy',[[t*.19,-.04,.7]])}
     blk(A,[0,0,0],[0,0,0],[[-.4,.1],[-.58,.02],[-.62,-.12],[-.4,-.12]],.54,M.grey);
     BX(.84,.05,1.5,M.rubber,A,[0,-.125,.16]);for(const t of[1,-1])RV(g,'zy',[[t*.415,-.02,.3],[t*.415,-.02,-.3]])}}
  for(const g of FRM)VIS.push({g,w0:0,w1:1,min:1});return{n0,n1:parts.length,FRM}}
