// ---------- Chugo robot: an inner mechanical skeleton with red muscle-car armour bolted on (transformation is off for now) ----------
// Every bone gets a dark frame layer (joints, struts, pistons). The car body is split into armour panels that are registered
// as damage parts, so they dent and can be torn off in a fight, showing the skeleton underneath.
// Car pieces on the robot: bonnet halves = chest, grille + four blue headlights = lower chest, roof + rear glass + wing = back,
// front wheels = shoulders, rear wheels = calves, front wings = chest sides, doors = forearms, bumpers = shins / toes.
const CHUGO_ROBOT_ONLY=true;
let CHR_M=null;
function chrMats(){if(CHR_M)return CHR_M;
  CHR_M={
    paint:ccMat({color:0x600a0c,metalness:.66,roughness:.3,clearcoat:1,clearcoatRoughness:.05,normalMap:CCT.flake||null,normalScale:new THREE.Vector2(.05,.05),envMapIntensity:1.1}),
    paintD:ccMat({color:0x33040b,metalness:.5,roughness:.36,clearcoat:.8,clearcoatRoughness:.1}),
    silver:ccMat({color:0x8e939b,metalness:.85,roughness:.3,clearcoat:.4,clearcoatRoughness:.2}),
    frame:ccMat({color:0x24272d,metalness:.75,roughness:.42}),
    dark:ccMat({color:0x121316,metalness:.45,roughness:.55}),
    gun:ccMat({color:0x3b3f47,metalness:.9,roughness:.28}),
    chrome:mCarChrome,grille:mCarGrille,tyre:mCarTyre,glass:mPiano,
    rim:ccMat({color:0x17181c,metalness:.85,roughness:.28,clearcoat:.6,clearcoatRoughness:.1}),
    glow:new THREE.MeshBasicMaterial({color:0x4a9dff,toneMapped:false}),
    lens:ccMat({color:0xcfe8ff,metalness:0,roughness:.05,clearcoat:1,emissive:0x2f7dff,emissiveIntensity:.9})};
  return CHR_M}
function chugoRobot(o){const{bn,parts,wheels,VIS,part}=o,M=chrMats();
  // the transforming shell and the old robot body are not shown (hands, arm guns and blades stay)
  for(const p of parts){const g=p.g;while(g.children.length)g.remove(g.children[0])}
  for(const v of VIS)if(v.g.parent!==bn.hand[1]&&v.g.parent!==bn.hand[-1])v.g.visible=false;
  const B=(w,h,d,m,p,x,y,z,rx,ry,rz)=>mk(new THREE.BoxGeometry(w,h,d),m,p,x,y,z,rx,ry,rz);
  const P=(pts,d,m,p,x,y,z,rx,ry,rz)=>mk(polyG(pts,d,Math.min(.03,d*.3)),m,p,x,y,z,rx,ry,rz);
  const C=(r0,r1,h,m,p,x,y,z,rx,ry,rz,n=16)=>mk(new THREE.CylinderGeometry(r0,r1,h,n),m,p,x,y,z,rx,ry,rz);
  const S=(r,m,p,x,y,z)=>mk(new THREE.SphereGeometry(r,16,12),m,p,x,y,z);
  // side plate drawn in the bone's z/y plane (z forward), extruded across x
  const Z=(pts,d,m,p,x,y,z,rz=0)=>P(pts,d,m,p,x,y,z,0,-PI/2,rz);
  const piston=(p,a,b,r=.035)=>{const d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length(),q=new Q4().setFromUnitVectors(new V3(0,1,0),d.clone().normalize());
    const s=mk(new THREE.CylinderGeometry(r*1.7,r*1.7,L*.55,10),M.gun,p,a[0]+d.x*.28,a[1]+d.y*.28,a[2]+d.z*.28);s.quaternion.copy(q);
    const rd=mk(new THREE.CylinderGeometry(r,r,L*.6,8),M.chrome,p,a[0]+d.x*.7,a[1]+d.y*.7,a[2]+d.z*.7);rd.quaternion.copy(q)};
  // panel seams: thin dark grooves, and bolt heads
  const seam=(p,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>mk(new THREE.BoxGeometry(w,h,d),M.dark,p,x,y,z,rx,ry,rz);
  const bolt=(p,x,y,z,rx=PI/2,rz=0)=>mk(new THREE.CylinderGeometry(.022,.022,.03,8),M.chrome,p,x,y,z,rx,0,rz);
  // frame (skeleton) layer, one group per bone
  const FRM=[];const fr=bone=>{const g=grp(bone);FRM.push(g);return g};
  // armour panel: its own damage part, meshes placed in bone space
  const AP=bone=>{const g=new THREE.Group();part(g,[0,1,0],bone,[0,0,0],[0,0,0],[1,1,1],[.9,1]);return g};
  const wheel=(p,f,r,w)=>{const prof=[[.6,-.5],[.8,-.52],[.93,-.46],[.99,-.28],[1,0],[.99,.28],[.93,.46],[.8,.52],[.6,.5]].map(q=>new THREE.Vector2(q[0]*r,q[1]*w));
    mk(new THREE.LatheGeometry(prof,28),M.tyre,p,0,0,0,0,0,PI/2);mk(new THREE.CylinderGeometry(r*.62,r*.62,w*.9,24),M.rim,p,0,0,0,0,0,PI/2);
    for(let k=0;k<6;k++)mk(new THREE.BoxGeometry(.03,r*1.18,r*.13),M.chrome,p,f*w*.44,0,0,k*PI/3,0,0);
    mk(new THREE.CylinderGeometry(r*.18,r*.2,.05,16),M.chrome,p,f*w*.47,0,0,0,0,PI/2);
    mk(new THREE.BoxGeometry(.06,r*.22,r*.36),M.paintD,p,-f*w*.2,r*.42,-r*.22,.45,0,0)};/* brake caliper */

  // ---- hips ----
  {const H=bn.hips,F=fr(H);B(.92,.36,.62,M.frame,F,0,.02,0);C(.1,.1,1.32,M.gun,F,0,-.13,0,0,0,PI/2);for(const s of[1,-1])S(.21,M.gun,F,s*.55,-.16,0);
   const A=AP(H);B(1.14,.16,.8,M.paint,A,0,.17,0);B(.34,.12,.05,M.chrome,A,0,.17,.42);
   P([[-.28,.14],[.28,.14],[.19,-.26],[0,-.38],[-.19,-.26]],.12,M.silver,A,0,0,.36);B(.82,.34,.1,M.paintD,A,0,-.02,-.38);
   for(const s of[1,-1]){const sk=AP(H);Z([[-.38,.16],[.38,.16],[.3,-.3],[-.26,-.36]],.1,M.paint,sk,s*.67,-.06,0,s*.12);B(.04,.08,.5,M.silver,sk,s*.73,.06,0)}}
  // ---- waist: open mechanical abdomen ----
  {const W=bn.waist,F=fr(W);C(.15,.15,.56,M.frame,F,0,.2,-.05);for(let k=0;k<3;k++)B(.78-.08*k,.1,.52,M.gun,F,0,.04+k*.14,0);
   for(const s of[1,-1])piston(F,[s*.3,-.02,.08],[s*.34,.44,.1]);B(.16,.4,.08,M.paintD,F,0,.2,.29)}
  // ---- chest: bonnet, grille, headlights, roof on the back ----
  {const Ch=bn.chest,F=fr(Ch);B(1.32,.92,.72,M.frame,F,0,.5,-.06);C(.12,.12,2.3,M.gun,F,0,.74,-.05,0,0,PI/2);
   for(let k=0;k<4;k++)B(1.08-.1*k,.06,.08,M.gun,F,0,.02+k*.09,.33);C(.1,.1,.9,M.gun,F,0,.45,-.42);
   for(const s of[1,-1]){S(.2,M.gun,F,s*1.0,.74,-.05);piston(F,[s*.5,.05,-.2],[s*.95,.62,-.2],.04)}
   // bonnet halves with a centre valley, raised power-dome strip and a chrome edge
   for(const s of[1,-1]){const A=AP(Ch),xs=q=>[s*q[0],q[1]];
     P([[.05,1.0],[.9,.97],[1.0,.62],[.88,.42],[.05,.46]].map(xs),.16,M.paint,A,0,0,.4,-.16,0,0);
     P([[.12,.95],[.34,.94],[.3,.52],[.12,.54]].map(xs),.06,M.paintD,A,0,.02,.5,-.16,0,0);
     B(.02,.5,.04,M.chrome,A,s*.88,.72,.49,-.16,0,-s*.1);seam(A,.02,.5,.02,s*.6,.72,.5,-.16,0,0);for(let k=0;k<3;k++)seam(A,.18,.02,.02,s*.72,.88-k*.06,.5,-.16,0,0)}
   B(.08,.6,.08,M.dark,fr(Ch),0,.72,.46,-.16,0,0);
   // grille band: hex mesh, chrome surround, two projector pairs glowing blue
   {const A=AP(Ch);B(1.62,.26,.12,M.grille,A,0,.31,.46);B(1.68,.03,.05,M.chrome,A,0,.45,.5);B(1.68,.03,.05,M.chrome,A,0,.17,.5);
     for(const s of[1,-1]){B(.03,.29,.05,M.chrome,A,s*.83,.31,.5);for(const x of[.52,.7]){C(.08,.08,.05,M.chrome,A,s*x,.31,.53,PI/2,0,0);C(.06,.06,.06,M.lens,A,s*x,.31,.545,PI/2,0,0);
       C(.03,.03,.07,M.glow,A,s*x,.31,.55,PI/2,0,0);glow(A,s*x,.31,.6,.32,0x7cc4ff,.8)}
       B(.3,.035,.03,M.glow,A,s*.61,.21,.53)}}
   {const A=AP(Ch);B(1.52,.12,.22,M.silver,A,0,.1,.44);B(1.2,.06,.14,M.dark,A,0,.02,.44);P([[-.55,.06],[.55,.06],[.3,-.2],[-.3,-.2]],.1,M.paintD,A,0,-.06,.36)}
   // front wings on the chest sides
   for(const s of[1,-1]){const A=AP(Ch);Z([[-.42,.5],[.46,.45],[.52,-.18],[.1,-.3],[-.32,-.32]],.12,M.paint,A,s*.86,.52,.08,s*.06);B(.03,.05,.2,M.glow,A,s*.93,.52,.42)}
   // back: roof panel with rear glass, rear wing on struts
   {const A=AP(Ch);B(1.3,.8,.14,M.paint,A,0,.58,-.5,.3,0,0);B(.86,.34,.04,M.glass,A,0,.66,-.6,.3,0,0);B(.9,.03,.03,M.chrome,A,0,.84,-.53,.3,0,0);B(.9,.03,.03,M.chrome,A,0,.5,-.64,.3,0,0);for(const s of[1,-1])Z([[.2,.42],[-.2,.42],[-.34,-.38],[.2,-.38]],.08,M.paintD,A,s*.6,.6,-.56);B(1.2,.2,.18,M.paintD,A,0,.12,-.5);for(const s of[1,-1])B(.26,.07,.03,M.glow,A,s*.42,.16,-.6)}
   {const A=AP(Ch);B(1.56,.05,.26,M.dark,A,0,1.16,-.66,-.12,0,0);for(const s of[1,-1]){B(.05,.22,.06,M.dark,A,s*.5,1.04,-.6);B(.04,.16,.3,M.paintD,A,s*.79,1.16,-.66)}}
   {const A=AP(Ch);B(.92,.12,.5,M.silver,A,0,.99,-.12);for(const s of[1,-1])B(.3,.1,.42,M.paint,A,s*.5,1.0,-.1,0,0,-s*.25)}}
  // ---- neck ----
  {const F=fr(bn.neck);C(.14,.16,.28,M.gun,F,0,.06,0);for(const s of[1,-1])piston(F,[s*.12,-.12,-.05],[s*.1,.16,-.08],.025)}
  // ---- head: red helmet, tall crest, side fins, silver face, angled blue eyes ----
  {const Hd=bn.head,F=fr(Hd);C(.1,.12,.2,M.frame,F,0,.06,0);
   const A=AP(Hd);B(.5,.4,.5,M.paint,A,0,.3,-.05);P([[-.27,.06],[.27,.06],[.22,-.04],[0,-.09],[-.22,-.04]],.16,M.paint,A,0,.44,.18);
   Z([[.34,0],[.14,.24],[-.02,.3],[-.24,.06],[-.24,0]],.07,M.paint,A,0,.47,-.02);seam(A,.02,.05,.5,0,.5,-.04);
   P([[-.19,.12],[.19,.12],[.16,-.08],[.07,-.17],[-.07,-.17],[-.16,-.08]],.1,M.silver,A,0,.2,.22);
   B(.42,.08,.03,M.dark,A,0,.33,.27);for(let k=0;k<3;k++)B(.14-.02*k,.015,.02,M.dark,A,0,.16-k*.035,.28);
   for(const s of[1,-1]){Z([[.07,0],[.03,.52],[-.04,.52],[-.1,0]],.05,M.silver,A,s*.27,.32,-.02,-s*.12);C(.1,.1,.06,M.gun,A,s*.26,.24,0,0,0,PI/2);
     B(.08,.24,.3,M.paintD,A,s*.24,.18,.08);B(.13,.035,.02,M.glow,A,s*.1,.335,.29,0,0,-s*.2);glow(A,s*.1,.335,.33,.22,0x7cc4ff,.9)}}
  // ---- arms ----
  for(const s of[1,-1]){
    {const Sh=bn.sh[s],F=fr(Sh);S(.26,M.gun,F,0,0,0);C(.14,.13,.66,M.frame,F,0,-.36,0);piston(F,[0,-.08,.17],[0,-.66,.16]);
     const A=AP(Sh);B(.74,.46,.84,M.paint,A,s*.18,.2,0,0,0,-s*.15);B(.58,.07,.62,M.silver,A,s*.14,.46,-.04,0,0,-s*.15);B(.7,.16,.12,M.silver,A,s*.2,.08,.45,0,0,-s*.15);B(.04,.2,.04,M.glow,A,s*.5,.1,.5);seam(A,.76,.02,.02,s*.18,.25,.43,0,0,-s*.15);seam(A,.02,.44,.86,s*.36,.17,0,0,0,-s*.15);for(const z of[-.3,0,.3])bolt(A,s*.04,.44,z,0,0);
     Z([[.44,.22],[.48,-.12],[.22,-.3],[-.44,-.3],[-.44,.22]],.12,M.paint,A,s*.56,-.08,0);seam(A,.02,.02,.8,s*.63,-.2,0);
     const A2=AP(Sh);B(.12,.5,.38,M.silver,A2,s*.19,-.42,0);B(.36,.36,.16,M.paint,A2,0,-.42,.18);seam(A2,.3,.02,.02,0,-.3,.27);B(.3,.4,.12,M.frame,A2,0,-.4,-.17);
     const Wg=AP(Sh),w=grp(Wg,s*.16,.12,-.58);w.rotation.z=-s*.18;wheel(w,s,.4,.26)}
    {const El=bn.el[s],F=fr(El);S(.2,M.gun,F,0,0,0);C(.15,.13,.62,M.frame,F,0,-.38,0);
     const A=AP(El);const sh=B(.58,.62,.6,M.paint,A,0,-.42,0);sh.userData.tp=[.92,1.08];B(.08,.5,.5,M.silver,A,s*.32,-.42,0);B(.4,.3,.07,M.silver,A,0,-.4,.32);
     for(let k=0;k<3;k++)B(.02,.05,.3,M.dark,A,s*.365,-.3-k*.1,0);seam(A,.6,.02,.02,0,-.2,.31);seam(A,.6,.02,.02,0,-.6,.31);B(.03,.04,.16,M.chrome,A,s*.37,-.62,.1);B(.36,.28,.18,M.paintD,A,0,-.02,-.22);B(.46,.1,.5,M.frame,A,0,-.76,0)}}
  // ---- legs ----
  for(const s of[1,-1]){
    {const Th=bn.th[s],F=fr(Th);S(.25,M.gun,F,0,0,0);C(.15,.13,.92,M.frame,F,0,-.5,0);piston(F,[0,-.1,.18],[0,-.9,.17],.04);
     const A=AP(Th);B(.2,.56,.66,M.paint,A,s*.32,-.16,0,0,0,s*.1);seam(A,.02,.02,.6,s*.43,-.2,0);const A2=AP(Th);const t=B(.5,.7,.16,M.silver,A2,0,-.52,.25);t.userData.tp=[.8,1.08];seam(A2,.02,.6,.02,0,-.5,.34);B(.12,.66,.52,M.silver,A2,s*.29,-.56,0);B(.4,.5,.12,M.frame,A2,0,-.55,-.24);bolt(A2,s*.18,-.24,.34);bolt(A2,-s*.18,-.24,.34)}
    {const Kn=bn.kn[s],F=fr(Kn);C(.16,.16,.5,M.gun,F,0,0,0,0,0,PI/2);C(.15,.13,.92,M.frame,F,0,-.52,0);piston(F,[0,-.05,-.22],[0,-.92,-.2],.04);
     const A=AP(Kn);P([[-.22,.18],[.22,.18],[.2,-.1],[0,-.22],[-.2,-.1]],.12,M.silver,A,0,.04,.3);B(.42,.14,.2,M.paint,A,0,.2,.26);
     const A2=AP(Kn);const sh=B(.62,.78,.62,M.paint,A2,0,-.58,.02);sh.userData.tp=[1.12,.86];B(.38,.48,.08,M.silver,A2,0,-.55,.34);B(.32,.035,.03,M.glow,A2,0,-.32,.385);
     B(.64,.1,.64,M.silver,A2,0,-.98,.02);seam(A2,.66,.02,.02,0,-.25,.33);seam(A2,.02,.7,.02,s*.2,-.6,.36);B(.14,.12,.86,M.paint,A2,s*.4,.14,-.12);
     const Wg=AP(Kn),w=grp(Wg,s*.42,-.28,-.16);wheel(w,s,.38,.24)}
    {const Ft=bn.ft[s],F=fr(Ft);S(.16,M.gun,F,0,0,0);
     const A=AP(Ft);B(.66,.24,1.1,M.frame,A,0,-.01,.14);B(.6,.14,.6,M.paint,A,0,.15,.16);B(.64,.18,.3,M.silver,A,0,.02,.66,.12,0,0);B(.5,.22,.24,M.paint,A,0,.03,-.42);
     B(.5,.03,.02,M.chrome,A,0,.06,.815)}}
  for(const g of FRM)VIS.push({g,w0:0,w1:1,min:1})}
