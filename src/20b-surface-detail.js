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
function redetail(c){if(c&&c.userData&&c.userData.detail){c.userData.detailOn=0;applyDetail(c,c.userData.detail)}
  if(c&&c.userData&&c.userData.skin&&!c.userData.scrap)metalSkin(c,c.userData.skin);return c}   // a copy of the robots' steel or armour paint keeps its surface
// applied from the main loop file once settings are loaded (skipped on the low graphics setting)
// ---------- robot "battle-worn chrome": glossy metal with scratches to bare steel, grime, rust spots and dents ----------
// wear follows the damage the fighter has taken (heals back when hp is restored)
const SCRAP_GLSL=`
uniform float uScrap;varying vec3 vSP;`;
function scrapMat(m,u,frame){if(!m||m.userData.scrap||m.transparent||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial))return;m.userData.scrap=1;
  if(frame){m.roughness=Math.min(m.roughness,.3);m.metalness=Math.max(m.metalness,.75)}
  if(frame)m.envMapIntensity=Math.max(m.envMapIntensity||1,1.35);const phys=m.isMeshPhysicalMaterial,prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uScrap=u;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+DETAIL_GLSL+SCRAP_GLSL)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float sNear=1.-smoothstep(.02,.1,length(fwidth(vSP)));
        float sN=dfbm(vSP*1.3),sM=dn3(vSP*4.);
        float sc1=smoothstep(.84,.94,dn3(vec3(vSP.x*48.,vSP.y*1.4+vSP.z*.7,vSP.z*48.+vSP.x*3.)))*smoothstep(.35,.62,sN);
        float sc2=smoothstep(.86,.95,dn3(vec3(vSP.y*44.+vSP.x*3.,vSP.z*1.2,vSP.x*44.)))*smoothstep(.45,.7,sM);
        // battle wear grows with damage taken: scratches first, then grime, then rust and dents, spreading wider as it builds
        float sW=uScrap,sCov=dfbm(vSP*.9+11.),sGrow=smoothstep(1.05-sW*1.1,1.3-sW*1.1,sCov);
        float sScr=max(sc1,sc2)*smoothstep(0.,.25,sW)*sGrow*(.35+.65*sNear);
        float sGrime=smoothstep(.5,.82,sN)*smoothstep(.15,.6,sW)*sGrow;
        float sRust=smoothstep(.66,.88,dfbm(vSP*2.7+3.))*smoothstep(.4,.75,sN)*smoothstep(.45,.95,sW)*sGrow;
        float sDent=smoothstep(.25,.8,sW)*sGrow;
        diffuseColor.rgb*=1.-.4*sGrime;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.17,.07)*(.55+.45*sM),sRust*.75);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.79,.8),sScr*${frame?'.55':'.8'});`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+sGrime*.16+sRust*.55-sScr*.3+(sM-.5)*.1*sGrime,.03,1.);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=clamp(mix(metalnessFactor,1.,sScr)-sRust*.7,0.,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {float h=(dn3(vSP*3.2)*.05+dn3(vSP*12.)*.012*sNear)*sDent+sRust*.01;
         vec2 dhv=vec2(dFdx(h),dFdy(h));vec3 dSx=dFdx(-vViewPosition),dSy=dFdy(-vViewPosition),dR1=cross(dSy,normal),dR2=cross(normal,dSx);float dDet=dot(dSx,dR1);
         vec3 grad=sign(dDet)*(dhv.x*dR1+dhv.y*dR2);normal=normalize(abs(dDet)*normal-grad);}`);
    if(phys)sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.clearcoat*=1.-sRust;');};
  m.customProgramCacheKey=()=>'scrap-'+(frame?1:0)+(phys?'p':'s')+(m.userData.skin||'');m.extensions=m.extensions||{};m.extensions.derivatives=true;m.needsUpdate=true}
function scrapRobot(H){if(H._scrapU)return;const uK={value:0},u1=uK;H._scrapU=uK;const car=new Set();
  for(const p of H.parts||[])p.g.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))car.add(m)});
  for(const w of H.wheels||[])if(w.w&&w.w.g)w.w.g.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))car.add(m)});
  H.root.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material))scrapMat(m,car.has(m)?uK:u1,!car.has(m))})}
