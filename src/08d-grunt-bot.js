// ---------- mass-production units: robot body rebuilt in the same way as Chugo's ----------
// Same skeleton and height as Chugo. Under the car panels: Chugo's Blender inner frame and joints in dark gunmetal, and the
// grunt kit (GRUNT_MESH): sharp layered shard plates in the unit's own paint, spikes and fins sweeping back, talon feet and a
// predatory head with a red eye cluster. Hands use the Blender hand set with the paint on the back armour.
function gruntBot(root,parts,wheels,bn,VR){
  const mPaint=VR.m,
    mG=ccMat({color:0x34373d,metalness:.9,roughness:.34,clearcoat:.4,clearcoatRoughness:.2}),
    mD=ccMat({color:0x101114,metalness:.6,roughness:.45,clearcoat:.2,clearcoatRoughness:.3}),
    mS=ccMat({color:0x9aa0a8,metalness:1,roughness:.2}),
    mE=new THREE.MeshBasicMaterial({color:0xff2233,toneMapped:false});
  const HDROP=VR===GRUNT.g2?.1:VR===GRUNT.g1?.13:.17;const M={graphite:mG,dark:mD,silver:mS,car:mPaint,eye:mE};
  const vis=b=>{let g=b.children.find(c=>c.userData&&c.userData.vis);if(!g){g=new THREE.Group();g.userData.vis=1;b.add(g)}return g};
  const wipe=b=>{const g=vis(b);for(const c of[...g.children])g.remove(c);for(const c of[...b.children])if(c.isSprite||c.isMesh)b.remove(c);return g};
  const bake=(T,pre,p,mir)=>{for(const k in T)if(k.startsWith(pre+'_')){const m=mk(bakedMeshGeo(T,k,mir),M[T[k].m]||mG,p);m.userData.hard=1;if(T[k].m==='eye')m.castShadow=false}};
  const fm=(pre,p,mir)=>bake(FRAME_MESH,pre,p,mir),gm=(pre,p,mir)=>bake(GRUNT_MESH,pre,p,mir);
  const jm=(k,p,mir)=>{const m=mk(jointMeshGeo(k,mir),M[JOINT_MESH[k].m]||mG,p);m.userData.hard=1;return m};
  {const C=wipe(bn.chest);fm('chest',C);gm('g_chest',C)}
  {const N=wipe(bn.neck),np=bn.neck.userData.rp||bn.neck.position;
    for(const k in JOINT_MESH){if(k.startsWith('collar_')){const c=jm(k,vis(bn.chest));c.position.copy(np);c.position.y-=HDROP;c.userData.collar=1}else if(k.startsWith('neck_'))jm(k,N)}}
  {const H0=wipe(bn.head),H=new THREE.Group();H.position.y=-HDROP;H0.add(H);gm('g_head',H);if(typeof glow==='function')for(const k of[1,-1])glow(H,k*.125,.335,.25,.12,0xff2233,.5)}
  {const W=wipe(bn.waist);fm('waist',W);gm('g_waist',W)}
  {const H=wipe(bn.hips);gm('g_hips',H)}
  // robot mode: each shoulder wheel sits on a short axle out of the back (hub flange, axle, mount block on the back plate), so it never hangs loose
  {const g=new THREE.Group();bn.chest.add(g);g.visible=false;g.userData.kin=[.5,.64];(root.userData.rob||(root.userData.rob=[])).push(g);
    const add=(geo,mat,x,y,z,q)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(q)m.quaternion.copy(q);m.castShadow=true;m.receiveShadow=true;m.userData.hard=1;g.add(m);return m};
    for(const k of[1,-1]){const a=new V3(Math.cos(.7)*k,0,-Math.sin(.7)),c=new V3(k*1.0,.5,-.72),q=new Q4().setFromUnitVectors(new V3(0,1,0),a),
        at=d=>c.clone().addScaledVector(a,d);
      {const p=at(-.13);add(new THREE.CylinderGeometry(.16,.16,.05,24),mD,p.x,p.y,p.z,q)}
      {const p=at(-.32);add(new THREE.CylinderGeometry(.075,.085,.34,16),mS,p.x,p.y,p.z,q)}
      {const p=at(-.5);add(new THREE.CylinderGeometry(.12,.12,.12,6),mG,p.x,p.y,p.z,q)}}}
  // robot mode: solid chest and pelvis cores in the paint (as on Chugo), so the chest is not hollow between grille and roof and the pelvis is not just plates in the air
  {const rob=root.userData.rob||(root.userData.rob=[]);
    const core=(bone,kin,boxes)=>{const g=new THREE.Group();bone.add(g);g.visible=false;g.userData.kin=kin;rob.push(g);
      for(const [w,h,d,x,y,z,mat] of boxes){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m)}};
    core(bn.chest,[.5,.64],[[1.5,.76,.78,0,.38,-.06,mPaint],[1.1,.1,.6,0,-.02,-.06,mG]]);
    core(bn.hips,[.45,.6],[[.66,.3,.42,0,.02,0,mPaint],[.26,.16,.3,0,-.18,.02,mG],[.72,.06,.4,0,.19,0,mG]])}
  for(const s of[1,-1]){const m=s<0;
    {const S=wipe(bn.sh[s]);fm('sh',S,m);gm('g_sh',S,m)}
    {const E=wipe(bn.el[s]);fm('el',E,m);gm('g_el',E,m)}
    {const T=wipe(bn.th[s]);fm('th',T,m);gm('g_th',T,m)}
    {const K=wipe(bn.kn[s]);fm('kn',K,m);gm('g_kn',K,m);fm('sn',K,m);gm('g_sn',K,m)}
    {const F=wipe(bn.ft[s]);fm('ft',F,m);gm('g_ft',F,m)}
    {const Hd=wipe(bn.hand[s]),h=bn.hands[s];for(const g of[h.O,h.Fi])for(const c of[...g.children])g.remove(c);
      for(const k in JOINT_MESH){const p=k.startsWith('hb_')?Hd:k.startsWith('ho_')?h.O:k.startsWith('hf_')?h.Fi:null;if(p)jm(k,p,m)}}}
}
