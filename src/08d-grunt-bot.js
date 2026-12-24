// ---------- mass-production units: robot body rebuilt in the same way as Chugo's ----------
// Same skeleton and height as Chugo. Under the car panels: Chugo's Blender inner mechanics (tools/mech-blender) in a darker tint, and the
// shared armour set (ag_*, tools/mech-blender/build_armor.py): long swept plates, lapped shoulder shells and split toes in the unit's own paint;
// the head with its lens eyes is ag_head / s_head there too (tools/mech-blender/build_heads.py).
const YOKE={g1:[.862,.045,1.07,.95],g2:[.861,.278,.955,.865],g3:[.811,.09,1.06,.955],g4:[.837,.09,1.005,.95],g5:[.824,.07,1.07,.99]};
// back armour (ag_back, modelled on a flat back at z = -.60) laid onto each unit's own rear window and roof: how far back these stand at the heights .40, .07 (the fold
// between the upper and the lower plates, whose seam rises outwards) and -.23, in mm
const GBACK={g1:[472,391,352],g2:[459,405,346],g3:[432,383,350],g4:[461,393,359],g5:[438,383,352]},GBGEO={};
function gBackFit(m,k){const q=k+m.geometry.uuid;if(!GBGEO[q]){const G=m.geometry.clone(),P=G.attributes.position,N=G.attributes.normal,D=GBACK[k];G.userData=m.geometry.userData;
    for(let i=0;i<P.count;i++){const y=P.getY(i),f=y>.07+.231*Math.max(0,Math.abs(P.getX(i))-.088)?(D[0]-D[1])/.33:(D[1]-D[2])/.30;P.setZ(i,P.getZ(i)+.6-(D[1]+f*(y-.07))*.001);
      if(N){const x=N.getX(i),z=N.getZ(i),w=N.getY(i)+f*.001*z,l=Math.hypot(x,w,z)||1;N.setXYZ(i,x/l,w/l,z/l)}}
    G.computeBoundingBox();G.computeBoundingSphere();GBGEO[q]=G}
  m.geometry=GBGEO[q];return m}
function gruntBot(root,parts,wheels,bn,VR){
  const mPaint=VR.m;
  const HDROP=VR===GRUNT.g2?.1:VR===GRUNT.g1?.13:.17;
  const vis=b=>{let g=b.children.find(c=>c.userData&&c.userData.vis);if(!g){g=new THREE.Group();g.userData.vis=1;b.add(g)}return g};
  const wipe=b=>{const g=vis(b);for(const c of[...g.children])g.remove(c);for(const c of[...b.children])if(c.isSprite||c.isMesh)b.remove(c);return g};
  const mMech=mechMat(0xc8c7c6,0,0xe60408),mArm=armorPaint(typeof gcarMats==='function'?gcarMats(VR).paint:mPaint),am=(k,p,mir)=>mechMesh('ag_'+k,mir,mArm,p),fm=(k,p,mir)=>{const m=mechMesh('s_'+k,mir,mMech,p);if(MECH_T['ag_'+k])am(k,p,mir);return m};
  {const C=wipe(bn.chest);fm('chest',C)}
  {const N=wipe(bn.neck),np=bn.neck.userData.rp||bn.neck.position;
    {const c=fm('collar',vis(bn.chest));c.position.copy(np);c.position.y-=HDROP;c.userData.collar=1;fm('neck',N)}
    // rim of the neck well, in the plane of this unit's bonnet: [height, pitch, width, length]
    const Y=YOKE[Object.keys(YOKE).find(k=>GRUNT[k]===VR)],y=new THREE.Group();vis(bn.chest).add(y);fm('yoke',y);y.position.y=Y[0];y.rotation.x=Y[1];y.scale.set(Y[2],1,Y[3]);
    // shoulder line round the neck with its blades (tools/mech-blender/build_traps.py), in the same plane
    const g=new THREE.Group(),q=new THREE.Group();bn.chest.add(g);g.visible=false;g.userData.kin=[.84,.93];(root.userData.rob||(root.userData.rob=[])).push(g);g.add(q);q.position.copy(y.position);q.rotation.copy(y.rotation);q.scale.copy(y.scale);fm('trap',q)}
  {const H0=wipe(bn.head),H=new THREE.Group();H.position.y=-HDROP;H0.add(H);fm('head',H);if(typeof glow==='function')for(const k of[1,-1])glow(H,k*.07,.322,.28,.13,0xff1018,.22)}
  {const W=wipe(bn.waist);fm('waist',W)}
  {const H=wipe(bn.hips);fm('hips',H)}
  // robot mode: each shoulder wheel sits on a short boxed arm out of the back (clamp, arm, hub flange), so it never hangs loose; slim armour on the back
  for(const s of[1,-1]){const g=new THREE.Group();bn.chest.add(g);g.visible=false;g.userData.kin=[.5,.64];(root.userData.rob||(root.userData.rob=[])).push(g);const a=root.userData['arm'+s]=new THREE.Group();g.add(a);fm('axle',a,s<0)}
  {const g=new THREE.Group();bn.chest.add(g);g.visible=false;g.userData.kin=[.84,.93];root.userData.rob.push(g);fm('back',g);const k=Object.keys(GRUNT).find(q=>GRUNT[q]===VR);if(GBACK[k])for(const m of g.children)gBackFit(m,k)}
  for(const s of[1,-1]){const m=s<0;
    {const S=wipe(bn.sh[s]);fm('sh',S,m)}
    {const E=wipe(bn.el[s]);fm('el',E,m)}
    {const T=wipe(bn.th[s]);fm('th',T,m)}
    {const K=wipe(bn.kn[s]);fm('kn',K,m)}
    {const F=wipe(bn.ft[s]);fm('ft',F,m)}
    {const Hd=wipe(bn.hand[s]),h=bn.hands[s];for(const g of[h.O,h.Fi])for(const c of[...g.children])g.remove(c);
      fm('hb',Hd,m);am('hand',Hd,m);fm('ho',h.O,m);fm('hf',h.Fi,m)}}
  for(const [k,p,mir] of root.userData.gunAdd)fm(k,p,mir);// arm cannons: 19d
}
