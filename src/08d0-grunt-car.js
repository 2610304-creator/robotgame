// ---------- mass-production cars g1..g5 in vehicle form: Blender-built bodies (tools/car2-blender, CAR2_MESH g1_*..g5_*, wheels gw1_*..gw5_*) ----------
// Every piece is labelled 'panel|material' in Blender, so it goes straight onto its transforming part (right half -> ...R,
// mirrored left half -> ...L; nose / cabin / rear glass / floors take both halves). Pieces sit in car space, so each mesh is
// placed at minus the part's car-mode origin. All materials are double sided: the grids are triangulated here and their
// winding is not guaranteed, but lighting then always uses the side facing the camera.
const GCAR_PN=(()=>{const a=['nose','floorF','cabin','rearWin','floorM'];for(const s of['R','L'])for(const n of['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'])a.push(n+s);return a})();
const GCAR_SIDE=new Set(['hood','fender','door','window','quarter','trunk','floorR','tail']);
const gcarMats=(()=>{const C={};let shared=null;
  const ds=m=>{const c=m.clone();c.side=THREE.DoubleSide;c.userData={...m.userData};return c};
  const basic=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false,side:THREE.DoubleSide});
  return VR=>{if(!shared)shared={
      seal:ccMat({color:0x0b0b0d,metalness:0,roughness:.8,envMapIntensity:.12,side:THREE.DoubleSide}),
      cab:mCarCab,glass:mCarGlass,well:mCarWell,black:mCarBlack,piano:mPiano,chrome:ds(mCarChrome),seat:ds(mCarSeat),
      lens:ds(mCarLens),smoke:ccMat({color:0x1c0808,metalness:.1,roughness:.03,transparent:true,opacity:.62,envMapIntensity:1.6,depthWrite:false,side:THREE.DoubleSide}),
      tail:basic(0xff2a2a),drl:basic(0xeaf4ff),light:basic(0xd8e8ff),amber:basic(0xffa024),
      plate:ccMat({color:0xe9e6da,metalness:.05,roughness:.5,side:THREE.DoubleSide}),
      gun:ccMat({color:0x2e3136,metalness:.85,roughness:.32,clearcoat:.4,clearcoatRoughness:.2,side:THREE.DoubleSide}),
      alloy:ccMat({color:0xb4b9c0,metalness:1,roughness:.28,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:1.2,side:THREE.DoubleSide}),
      rec:ccMat({color:0x22252a,metalness:.7,roughness:.5,envMapIntensity:.6,side:THREE.DoubleSide}),
      disc:ccMat({color:0x5a5d63,metalness:1,roughness:.4,envMapIntensity:.6,side:THREE.DoubleSide}),
      cal:ds(mCarCal)};
    const k=VR.col;if(!C[k]){const light=((k>>16&255)+(k>>8&255)+(k&255))/3>200;
      C[k]={...shared,trim:new THREE.MeshBasicMaterial({color:new THREE.Color(k).multiplyScalar(light?.55:.42),side:THREE.DoubleSide}),paint:metalSkin(ccMat({color:k,metalness:light?.15:.6,roughness:light?.28:.32,clearcoat:1,clearcoatRoughness:.04,normalMap:CCT.flake||null,normalScale:new THREE.Vector2(.04,.04),side:THREE.DoubleSide,envMapIntensity:1.1}),'c')}}
    return C[k]}})();
let gcarTyreG=null;
function gruntCar(root,parts,wheels,VR,type){
  if(typeof CAR2_MESH==='undefined'||!CAR2_MESH[type+'_skin'])return;
  const MT=gcarMats(VR),wg=new Set(wheels.map(w=>w.w.g));
  // the old box-built panels go; the inner z-scaled group stays (empty) so later passes still find it
  for(const p of parts){if(wg.has(p.g))continue;const g=p.g,inr=g.userData.inr;for(const c of[...g.children])if(c!==inr)g.remove(c);if(inr)for(const c of[...inr.children])inr.remove(c)}
  for(const k in CAR2_MESH)if(k.startsWith(type+'_'))for(const mir of[false,true]){const GS=car2Geos(CAR2_MESH,k,mir);
    // wheel wells ride with the floor (like Chugo's), so in robot mode no black tub hangs off the fender / quarter panels
    for(const l in GS){let [pt,mt]=l.split('|');if(mt==='well'&&(pt==='fender'||pt==='quarter'))pt=pt==='fender'?'floorF':'floorM';const p=parts[GCAR_PN.indexOf(GCAR_SIDE.has(pt)?pt+(mir?'L':'R'):pt)];if(!p)continue;const e=p.carM.elements,mat=MT[mt]||MT.paint;
      // the wheel tubs, the door mirrors and the floor pans only exist in car mode: in robot mode they would hang off the back / stick out of the forearm shields
      const inner=/_(well_fender|well_quarter|mir_pod|mir_base|mir_gl)(_g\d+)?$/.test(k)||pt==='floorM'||pt==='floorF';let host=p.g;
      if(inner){host=p.g.userData.gcIn;if(!host){host=p.g.userData.gcIn=new THREE.Group();p.g.add(host);(root.userData.carOnly||(root.userData.carOnly=[])).push(host)}}
      const m=mk(GS[l],mat,host,-e[12],-e[13],-e[14]);m.userData.hard=1;if(mat.transparent){m.castShadow=false;m.renderOrder=2;m.userData.keep=1}}}
  // cabin (tools/mech-blender/build_cabin.py): rides on the middle floor, car mode only
  {const p=parts[GCAR_PN.indexOf('floorM')],h=p&&p.g.userData.gcIn,e=p&&p.carM.elements;if(h)cabinIn(type,h,-e[12],-e[13],-e[14])}
  // wheels: plain lathe tyre (tread bump map) + the car's own Blender rim, disc and hub; calipers ride on the steering group
  if(!gcarTyreG){const P=[[.3,-.11],[.33,-.118],[.36,-.122],[.39,-.118],[.408,-.108],[.417,-.085]];for(let q=0;q<=10;q++){const y=-.07+.14*q/10;P.push([.422-.6*y*y,y])}
    for(const q of[[.417,.085],[.408,.108],[.39,.118],[.36,.122],[.33,.118],[.3,.11]])P.push(q);gcarTyreG=new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(q[0],q[1])),72)}
  const wk='gw'+type.slice(1)+'_';
  for(const W of wheels){const sp=W.w.sp,st=W.w.st;for(const c of[...sp.children])sp.remove(c);for(const c of[...st.children])if(c!==sp)st.remove(c);
    const wp=parts.find(p=>p.g===W.w.g),f=wp?Math.sign(wp.carM.elements[12])||1:1;
    mk(gcarTyreG,mCarTyre,sp,0,0,0,0,0,PI/2).userData.hard=1;
    for(const k in CAR2_MESH)if(k.startsWith(wk)){const GS=car2Geos(CAR2_MESH,k,f<0);for(const l in GS){const [g,mt]=l.split('|');mk(GS[l],MT[mt]||MT.alloy,g==='wc'?st:sp).userData.hard=1}}}
}
