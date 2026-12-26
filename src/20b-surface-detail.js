const ROBOT_TEXTURE=false;// set true to bring back the scratches / grime shader on robots
// ---------- surface detail for robot materials (shader patch, no textures needed) ----------
// paint: scuffs and fine scratches that show bare metal, grime in broad patches, hammered micro-bumps, uneven gloss
// inner frame / mechanics: machined grain, heavier grime, oily darker patches
const DETAIL_GLSL=`
varying vec3 vRP;
float dh3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float dn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(dh3(i),dh3(i+vec3(1,0,0)),f.x),mix(dh3(i+vec3(0,1,0)),dh3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(dh3(i+vec3(0,0,1)),dh3(i+vec3(1,0,1)),f.x),mix(dh3(i+vec3(0,1,1)),dh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dfbm(vec3 p){return .65*dn3(p)+.35*dn3(p*2.31);}
`;
function applyDetail(m,kind){if(!m||m.userData.detailOn||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial))return;m.userData.detail=kind;m.userData.detailOn=1;
  const inner=kind==='inner',chrome=kind==='chrome';
  // satin, not glossy: rougher, less metallic sheen, weak clearcoat, dimmer reflections
  if(!m.userData.satin){m.userData.satin=1;if(chrome){m.roughness=Math.max(m.roughness,.3);m.envMapIntensity=.75}
    else if(inner){m.roughness=Math.max(m.roughness,.68);m.metalness=Math.min(m.metalness,.45);m.envMapIntensity=.4}
    else{m.roughness=Math.max(m.roughness,.56);m.metalness=Math.min(m.metalness,.3);m.envMapIntensity=.55}
    if(m.isMeshPhysicalMaterial){m.clearcoat=Math.min(m.clearcoat||0,.12);m.clearcoatRoughness=.55}}
  if(!ROBOT_TEXTURE){m.needsUpdate=true;return}// surface texture switched off: plain satin paint only
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+DETAIL_GLSL)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float dFw=length(fwidth(vRP));float dNear=1.-smoothstep(.03,.12,dFw);   // fine detail fades out with distance (no sparkle)
        float gLow=dfbm(vRP*${inner?'1.1':'.7'});
        float gMid=dn3(vRP*${inner?'3.':'2.2'});
        float scr=0.,scuff=0.;if(dNear>.01){scr=smoothstep(.9,.985,dn3(vec3(vRP.x*7.,vRP.y*.8+vRP.z*.6,vRP.z*7.+vRP.x*1.3)))*smoothstep(.45,.7,gLow)*dNear;scuff=smoothstep(.8,.95,dn3(vRP*1.6+7.))*dNear;}
        diffuseColor.rgb*=${inner?'.8+.2*gLow':'.97+.03*gLow'};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),${inner?'scr*.15':chrome?'scr*.08':'scr*.3'});`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*(.94+.12*gMid)+${inner?'(1.-gLow)*.1':'0.'}-scr*.15,.04,1.);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=clamp(metalnessFactor+scr*${chrome?'0.':'.4'},0.,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        if(dNear>.01){float h=dn3(vRP*${inner?'5.':'3.'})*${inner?'.25':'.06'}*dNear;
         vec2 dhv=vec2(dFdx(h),dFdy(h));vec3 dSx=dFdx(-vViewPosition),dSy=dFdy(-vViewPosition),dR1=cross(dSy,normal),dR2=cross(normal,dSx);float dDet=dot(dSx,dR1);
         vec3 grad=sign(dDet)*(dhv.x*dR1+dhv.y*dR2);normal=normalize(abs(dDet)*normal-grad);}`)};
  m.customProgramCacheKey=()=>'detail-'+kind;m.extensions=m.extensions||{};m.extensions.derivatives=true;m.needsUpdate=true}
function detailKindOf(m){if(!m||!m.color||m.transparent)return null;const c=m.color,l=.2126*c.r+.7152*c.g+.0722*c.b;
  if(m.metalness>=.95&&m.roughness<.25)return 'chrome';if(l<.06)return 'inner';return 'paint'}
function detailRobot(root){root.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){const k=detailKindOf(m);if(k)applyDetail(m,k)}})}
// materials cloned later (dents, scorch, clipped halves) keep the detail
// (burnt: a scorched one is soot all over, without the steel rims)
function redetail(c,burnt){if(c&&c.userData&&c.userData.detail){c.userData.detailOn=0;applyDetail(c,c.userData.detail)}
  if(c&&c.userData&&c.userData.skin&&!(burnt&&c.userData.scrap))metalSkin(c,c.userData.skin);return c}   // a copy of the robots' steel or armour paint keeps its surface
// applied from the main loop file once settings are loaded (skipped on the low graphics setting)
// the robots' frame shines a little more than its materials say (the wear itself: 08b3)
function scrapMat(m,frame){if(!m||m.userData.scrap||m.transparent||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial))return;m.userData.scrap=1;
  if(frame){m.roughness=Math.min(m.roughness,.3);m.metalness=Math.max(m.metalness,.75);m.envMapIntensity=Math.max(m.envMapIntensity||1,1.35)}}
function scrapRobot(H){if(H._scrap)return;H._scrap=1;const car=new Set();
  for(const p of H.parts||[])p.g.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))car.add(m)});
  for(const w of H.wheels||[])if(w.w&&w.w.g)w.w.g.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))car.add(m)});
  H.root.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material))scrapMat(m,!car.has(m))})}
