// ---------- mass-production units: robot body rebuilt in the same way as Chugo's ----------
// Same skeleton and height as Chugo. Under the car panels: Chugo's Blender inner mechanics (tools/mech-blender) in a darker tint, and the
// shared armour set (ag_*, tools/mech-blender/build_armor.py): long swept plates, lapped shoulder shells and split toes in the unit's own paint;
// the head with its lens eyes is ag_head / s_head there too (tools/mech-blender/build_heads.py).
const YOKE={g1:[.862,.045,1.07,.95],g2:[.861,.278,.955,.865],g3:[.811,.09,1.06,.955],g4:[.837,.09,1.005,.95],g5:[.824,.07,1.07,.99]};
function gruntBot(root,parts,wheels,bn,VR){
  const mPaint=VR.m,
    mG=ccMat({color:0x34373d,metalness:.9,roughness:.34,clearcoat:.4,clearcoatRoughness:.2}),
    mD=ccMat({color:0x101114,metalness:.6,roughness:.45,clearcoat:.2,clearcoatRoughness:.3}),
    mS=ccMat({color:0x9aa0a8,metalness:1,roughness:.2});
  const HDROP=VR===GRUNT.g2?.1:VR===GRUNT.g1?.13:.17;
  const vis=b=>{let g=b.children.find(c=>c.userData&&c.userData.vis);if(!g){g=new THREE.Group();g.userData.vis=1;b.add(g)}return g};
  const wipe=b=>{const g=vis(b);for(const c of[...g.children])g.remove(c);for(const c of[...b.children])if(c.isSprite||c.isMesh)b.remove(c);return g};
  const mMech=mechMat(0xc8c7c6,0,0xe60408),mArm=armorPaint(typeof gcarMats==='function'?gcarMats(VR).paint:mPaint),am=(k,p,mir)=>mechMesh('ag_'+k,mir,mArm,p),fm=(k,p,mir)=>{const m=mechMesh('s_'+k,mir,mMech,p);if(MECH_T['ag_'+k])am(k,p,mir);return m};
  {const C=wipe(bn.chest);fm('chest',C)}
  {const N=wipe(bn.neck),np=bn.neck.userData.rp||bn.neck.position;
    {const c=fm('collar',vis(bn.chest));c.position.copy(np);c.position.y-=HDROP;c.userData.collar=1;fm('neck',N)}
    // rim of the neck well, in the plane of this unit's bonnet: [height, pitch, width, length]
    const Y=YOKE[Object.keys(YOKE).find(k=>GRUNT[k]===VR)],y=new THREE.Group();vis(bn.chest).add(y);fm('yoke',y);y.position.y=Y[0];y.rotation.x=Y[1];y.scale.set(Y[2],1,Y[3])}
  {const H0=wipe(bn.head),H=new THREE.Group();H.position.y=-HDROP;H0.add(H);fm('head',H);if(typeof glow==='function')for(const k of[1,-1])glow(H,k*.07,.322,.28,.13,0xff1018,.22)}
  {const W=wipe(bn.waist);fm('waist',W)}
  {const H=wipe(bn.hips);fm('hips',H)}
  // robot mode: each shoulder wheel sits on a short axle out of the back (hub flange, axle, mount block on the back plate), so it never hangs loose
  {const g=new THREE.Group();bn.chest.add(g);g.visible=false;g.userData.kin=[.5,.64];(root.userData.rob||(root.userData.rob=[])).push(g);
    const add=(geo,mat,x,y,z,q)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(q)m.quaternion.copy(q);m.castShadow=true;m.receiveShadow=true;m.userData.hard=1;g.add(m);return m};
    for(const k of[1,-1]){const a=new V3(Math.cos(.7)*k,0,-Math.sin(.7)),c=new V3(k*1.0,.5,-.72),q=new Q4().setFromUnitVectors(new V3(0,1,0),a),
        at=d=>c.clone().addScaledVector(a,d);
      {const p=at(-.13);add(new THREE.CylinderGeometry(.16,.16,.05,24),mD,p.x,p.y,p.z,q)}
      {const p=at(-.32);add(new THREE.CylinderGeometry(.075,.085,.34,16),mS,p.x,p.y,p.z,q)}
      {const p=at(-.5);add(new THREE.CylinderGeometry(.12,.12,.12,6),mG,p.x,p.y,p.z,q)}}}
  for(const s of[1,-1]){const m=s<0;
    {const S=wipe(bn.sh[s]);fm('sh',S,m)}
    {const E=wipe(bn.el[s]);fm('el',E,m)}
    {const T=wipe(bn.th[s]);fm('th',T,m)}
    {const K=wipe(bn.kn[s]);fm('kn',K,m)}
    {const F=wipe(bn.ft[s]);fm('ft',F,m)}
    {const Hd=wipe(bn.hand[s]),h=bn.hands[s];for(const g of[h.O,h.Fi])for(const c of[...g.children])g.remove(c);
      fm('hb',Hd,m);am('hand',Hd,m);fm('ho',h.O,m);fm('hf',h.Fi,m)}}
}
