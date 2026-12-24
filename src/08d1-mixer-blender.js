// ---------- Slabshot (mixer): Blender-built truck panels and robot body (tools/mixer-blender, MIXER_MESH) ----------
// Truck pieces replace each transforming part's old box geometry in the same part frame, so every hinge, rig and cut of the
// transformation keeps working. Left-hand parts without their own mesh use the mirrored right-hand one.
const MIX_PN=(()=>{const a=['cab','lampR','lampL','wind','roof','backU','backL','chassis','drumR','drumL','core','chute','aframe'];
  for(const s of['R','L'])for(const n of['door','fender','wheelF','tank','covF','covR','wheelM','wheelB','lbar'])a.push(n+s);a.push('cabSR','cabSL','doorFR','doorFL','windSR','windSL','backLSR','backLSL','backUSR','backUSL','chxA','chxB');return a})();
let MIX_MAT=null;
function mixMats(){if(MIX_MAT)return MIX_MAT;
  // glossy clear-coated paint like the other cars (flagged satin so the surface-detail pass leaves the gloss alone)
  const cc=typeof ccMat==='function'?ccMat:o=>new THREE.MeshPhysicalMaterial(o),fl=typeof CCT!=='undefined'&&CCT.flake||null,D2=THREE.DoubleSide;
  return MIX_MAT={paint:metalSkin(cc({color:0x4b2c8f,metalness:.6,roughness:.3,clearcoat:1,clearcoatRoughness:.04,normalMap:fl,normalScale:new THREE.Vector2(.04,.04),side:D2,envMapIntensity:1.1}),'c'),
    white:metalSkin(cc({color:0xe6e4ec,metalness:.15,roughness:.26,clearcoat:1,clearcoatRoughness:.04,side:D2,envMapIntensity:1}),'c'),
    black:cc({color:0x141518,metalness:.3,roughness:.4,clearcoat:.6,clearcoatRoughness:.12,side:D2}),
    silver:cc({color:0xb3b8bf,metalness:.85,roughness:.28,clearcoat:.5,clearcoatRoughness:.1}),
    frame:mxFrame,gun:cc({color:0x2e3136,metalness:.85,roughness:.32,clearcoat:.4,clearcoatRoughness:.2,side:D2}),
    chrome:typeof mCarChrome!=='undefined'?mCarChrome:mChrome,glass:(()=>{if(typeof mCarGlass==='undefined')return mGlass;const g=mCarGlass.clone();g.opacity=.26;return g})(),/* the truck's panes are solid slabs: both faces are drawn, so each is half as dark */dark:mDark,light:mLight,amber:mAmber,tail:mTail,plate:mPlate,
    yellow:std(0xf0b40a,.2,.5),rubber:mRubber,eye:new THREE.MeshBasicMaterial({color:0xff2233,toneMapped:false}),bore:new THREE.MeshBasicMaterial({color:0x07070a,side:D2})}}
function mixerTruck(parts,wheels,root){
  if(typeof MIXER_MESH==='undefined')return;const M=mixMats(),has=n=>Object.keys(MIXER_MESH).some(k=>k.startsWith(n+'_'));
  parts.forEach((p,i)=>{const n=MIX_PN[i];if(!n||/wheel|core/.test(n))return;let src=n,mir=false;
    if(!has('t_'+n)){if(n.endsWith('L')&&has('t_'+n.slice(0,-1)+'R')){src=n.slice(0,-1)+'R';mir=true}else return}
    for(const c of[...p.g.children])p.g.remove(c);
    for(const k in MIXER_MESH)if(k.startsWith('t_'+src+'_')){const m=new THREE.Mesh(bakedMeshGeo(MIXER_MESH,k,mir),M[MIXER_MESH[k].m]||mGun);m.castShadow=true;m.receiveShadow=true;p.g.add(m)}});
  if(typeof drumOpen==='function')drumOpen(parts);
  // truck cab interior (tools/mech-blender/build_cabin.py): rides on the cab's back wall, car mode only
  {const p=parts[MIX_PN.indexOf('backL')],e=p.carM.elements,h=new THREE.Group();p.g.add(h);(root.userData.carOnly||(root.userData.carOnly=[])).push(h);cabinIn('mixer',h,-e[12],-e[13],-e[14])}
  // truck wheels: lugged tyre and steel disc rim in place of the car wheel's spokes
  // (left-hand wheels mirrored so every hub faces outward)
  if(wheels&&has('w_truck'))for(const w of wheels){const sp=w.w.sp,pt=parts.find(p=>p.g===w.w.g),mir=!!pt&&pt.carM.elements[12]<0;for(const c of[...sp.children])sp.remove(c);
    for(const k in MIXER_MESH)if(k.startsWith('w_truck_')){const m=new THREE.Mesh(bakedMeshGeo(MIXER_MESH,k,mir),M[MIXER_MESH[k].m]||mGun);m.castShadow=true;sp.add(m)}}}
// robot body: r_<bone>_<material> meshes on the skeleton (limb meshes are the right side; the left side is mirrored)
function mixerBone(bn,b){const m=/^(sh|el|hand|th|kn|ft)([RL])$/.exec(b);return m?bn[m[1]][m[2]==='R'?1:-1]:bn[b]}
function mixerRobot(bn){
  if(typeof MIXER_MESH==='undefined')return;const M=mixMats();
  for(const k in MIXER_MESH){const m=/^r_([a-z]+)_/.exec(k);if(!m)continue;const b=m[1],sides=bn[b]&&bn[b].isObject3D?[[bn[b],false]]:[[bn[b][1],false],[bn[b][-1],true]];
    for(const [o,mir] of sides){const me=new THREE.Mesh(bakedMeshGeo(MIXER_MESH,k,mir),M[MIXER_MESH[k].m]||mGun);me.castShadow=true;me.receiveShadow=true;o.add(me)}}
  // inner mechanics and the armour plates over them (tools/mech-blender: m_*, am_*)
  const mm=mechMat(0xe6ddd0,0,0xffb02e),mh=mechMat(0xe6ddd0,0,0xe60408),mp=armorPaint(M.paint);for(const b of['head','neck','chest','hips','waist','sh','el','th','kn','ft'])for(const [o,mir] of bn[b].isObject3D?[[bn[b],false]]:[[bn[b][1],false],[bn[b][-1],true]]){mechMesh('m_'+b,mir,b==='head'?mh:mm,o);mechMesh('am_'+b,mir,mp,o)}
  // trapezius blocks and blades beside the head: they grow out of the shoulders once the cab panels have passed
  const root=bn.hips.parent.parent,rob=root.userData.rob||(root.userData.rob=[]);for(const s of[1,-1]){const g=new THREE.Group();g.position.set(s*.75,1,-.1);g.visible=false;g.userData.kin=[.8,.92];bn.chest.add(g);rob.push(g);mechMesh('m_yoke',s<0,mm,g);mechMesh('am_yoke',s<0,mp,g)}}
// robot mode layout: each truck part's bone and bone-local place (MIXER_LAYOUT, checked overlap-free in tools/mixer-blender/check_m.py)
function mixerLayout(parts,bn){
  if(typeof MIXER_LAYOUT==='undefined')return;
  const HOST={wheelMR:bn.kn[1],wheelML:bn.kn[-1],covFR:bn.kn[1],covFL:bn.kn[-1],lbarR:bn.hips,lbarL:bn.hips};
  parts.forEach((p,i)=>{const L=MIXER_LAYOUT[MIX_PN[i]];if(!L)return;if(HOST[MIX_PN[i]]&&!p.host){p.host=HOST[MIX_PN[i]];if(/^lbar/.test(MIX_PN[i]))p.bump=undefined}p.bone=mixerBone(bn,L.b);p.pR.set(...L.p);p.qR.set(...L.q);p.sR.set(1,1,1)})}
