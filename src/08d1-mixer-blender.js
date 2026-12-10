// ---------- Slabshot (mixer): Blender-built truck panels and robot body (tools/mixer-blender, MIXER_MESH) ----------
// Truck pieces replace each transforming part's old box geometry in the same part frame, so every hinge, rig and cut of the
// transformation keeps working. Left-hand parts without their own mesh use the mirrored right-hand one.
const MIX_PN=(()=>{const a=['cab','lampR','lampL','wind','roof','backU','backL','chassis','drumR','drumL','core','chute','aframe'];
  for(const s of['R','L'])for(const n of['door','fender','wheelF','tank','covF','covR','wheelM','wheelB','lbar'])a.push(n+s);return a})();
let MIX_MAT=null;
function mixMats(){if(MIX_MAT)return MIX_MAT;
  return MIX_MAT={paint:mxBlue,white:mxWhite,black:mxBlack,frame:mxFrame,gun:mGun,chrome:mChrome,glass:mGlass,dark:mDark,light:mLight,amber:mAmber,tail:mTail,plate:mPlate,
    yellow:std(0xf0b40a,.2,.5),rubber:mRubber,eye:new THREE.MeshBasicMaterial({color:0xff2233,toneMapped:false})}}
function mixerTruck(parts,wheels){
  if(typeof MIXER_MESH==='undefined')return;const M=mixMats(),has=n=>Object.keys(MIXER_MESH).some(k=>k.startsWith(n+'_'));
  parts.forEach((p,i)=>{const n=MIX_PN[i];if(!n||/wheel|core/.test(n))return;let src=n,mir=false;
    if(!has('t_'+n)){if(n.endsWith('L')&&has('t_'+n.slice(0,-1)+'R')){src=n.slice(0,-1)+'R';mir=true}else return}
    for(const c of[...p.g.children])p.g.remove(c);
    for(const k in MIXER_MESH)if(k.startsWith('t_'+src+'_')){const m=new THREE.Mesh(bakedMeshGeo(MIXER_MESH,k,mir),M[MIXER_MESH[k].m]||mGun);m.castShadow=true;m.receiveShadow=true;p.g.add(m)}});
  // truck wheels: lugged tyre and steel disc rim in place of the car wheel's spokes
  if(wheels&&has('w_truck'))for(const w of wheels){const sp=w.w.sp;for(const c of[...sp.children])sp.remove(c);
    for(const k in MIXER_MESH)if(k.startsWith('w_truck_')){const m=new THREE.Mesh(bakedMeshGeo(MIXER_MESH,k,false),M[MIXER_MESH[k].m]||mGun);m.castShadow=true;sp.add(m)}}}
