// ---------- map 2: dark, wet ground that mirrors the golden tower (V355) ----------
// Nothing is drawn twice. The ground's own shader follows the mirrored view ray and works out what it meets: the golden tower (its outline
// and its floodlight by height, seen through the gaps of the plaza wall), the uplit pylons of the grand avenue and the fighters, who stand in the way of
// both. How wet a place is comes from a slow noise, so sheen and dull patches flow into each other. Only faces that look up are touched.
const WET={u:{wetN:{value:null},wetF:{value:[...Array(8)].map(()=>new THREE.Vector4(0,0,0,0))},wetC:{value:[...Array(8)].map(()=>new THREE.Color(0))}},n:0};
const WET_FN=`uniform sampler2D wetN;varying vec3 vWG;varying vec3 vWU;varying float vWL;varying vec3 vWY;
#ifdef WET_AV
uniform vec4 wetF[8];uniform vec3 wetC[8];
#endif
// half the tower's width at a height
float wetW(float y){return y<58.?mix(78.,58.,y/58.):y<312.?mix(56.,42.,(y-58.)/254.):y<640.?mix(40.,31.,(y-312.)/328.):y<720.?mix(31.,47.,(y-640.)/80.):y<800.?46.:mix(30.,0.,clamp((y-800.)/70.,0.,1.));}
float wetE(float y){// floodlight: bright above every ledge
  float a=y<58.?y:y<128.?y-58.:y<214.?y-128.:y<312.?y-214.:y<512.?(y-312.)*.36:y<715.?(y-512.)*.36:y<806.?y-715.:y-806.;return exp(-a/38.);}
vec3 wetMirror(vec3 p,vec3 v,float wet,vec2 nz){
  vec3 n=normalize(vec3(nz.x,1.,nz.y)),r=reflect(v,n);r.y=max(r.y,.004);float hr=max(length(r.xz),1e-3),ro=mix(.16,.035,wet);vec2 d=r.xz/hr;vec3 c=vec3(0.);float sl=r.y/hr;
  float block=1.;
  #ifdef WET_AV
  // fighters: upright bodies between the road and the lights
  for(int i=0;i<8;i++){vec4 f=wetF[i];if(f.w<=0.)continue;vec2 q=f.xz-p.xz;float t=dot(q,d);if(t<-1.||t>160.)continue;float l=abs(q.x*d.y-q.y*d.x),h=sl*max(t,0.)-(f.y-p.y),w=f.w*(.27-.1*smoothstep(.62,1.,h/f.w)),b=.12+t*ro*.5;
    float m=(1.-smoothstep(w-b,w+b,l))*smoothstep(-b,b,h)*(1.-smoothstep(f.w-b,f.w+b,h));block*=1.-m*.9;c+=wetC[i]*m*.55;}
  #endif
  {float t=dot(-p.xz,d);if(t>0.){float l=abs(p.x*d.y-p.z*d.x),y=p.y+sl*t-361.1,rt=mix(.1,.075,wet),b=5.+t*rt;/* nearly one width, or wet spots fall out of the streak as blots */if(y>-20.&&y<900.&&l<90.+b){float w=wetW(clamp(y,0.,790.));
      float m=(1.-smoothstep(w-b*.7,w+b,l))*smoothstep(-20.,10.,y)*(1.-smoothstep(330.,890.,y)),e=mix(wetE(max(y,0.)),.62,clamp(t*rt/14.,0.,1.));// a rough surface smears the lit steps into one streak
      // seen from outside the plaza wall: through its gaps, over its foot, and dimmer with the way through the haze
      float o=length(p.xz);if(o>760.){vec2 q=p.xz+d*max(t-742.,0.);m*=1.-smoothstep(52.,84.,min(abs(q.x+q.y),abs(q.x-q.y))*.7071);m*=smoothstep(330.,372.,p.y+sl*max(t-742.,0.));}
      c+=block*m*mix(vec3(1.15,.44,.07),vec3(1.9,.92,.24),e)*(.16+.84*e)*exp(-t/2600.);}}}
  #ifdef WET_AV
  // the avenue's pylons: a column of light at each foot, 44 m apart on both sides
  {float s=.70710678,u=(p.x-p.z)*s,a=(p.x+p.z)*s;vec2 e=vec2((d.x-d.y)*s,(d.x+d.y)*s);
   for(int k=0;k<2;k++){float U=k==0?43.4:-43.4,tu=abs(e.x)>.02?(U-u)/e.x:-1.;float ar=tu>0.?a+e.y*min(tu,260.):a+e.y*60.;
    for(int j=-1;j<2;j++){float A=236.+44.*(floor((ar-214.)/44.)+float(j));if(A<214.||A>3280.)continue;vec2 q=vec2(U-u,A-a);float t=dot(q,e);if(t<2.)continue;float l=abs(q.x*e.y-q.y*e.x),h=sl*t-2.6,b=.8+t*ro*.55;
      float m=exp(-pow(l/(3.6+b),2.))*smoothstep(-2.5-b,.5,h)*exp(-max(h,0.)/(4.5+b));c+=block*vec3(1.05,.46,.11)*m*1.2*exp(-t/260.)*3.6/(3.6+b);}}}
  #endif
  return c;}
`;
// o: k how dark the dry colour gets, key a name for the program, low: only below that height of the model, av: on the grand avenue,
// fl: the material brings a floor of its own (09d6h: flA, flW, flN), (paving, unlike a road, mirrors little where no water stands), yard: its low faces get the yard floor (2: laid out in the map's frame)
function wetMat(src,o){const m=src.clone(),f=src.onBeforeCompile,ck=src.customProgramCacheKey.call(src);m.defines=Object.assign({},src.defines||{});if(o.av)m.defines.WET_AV=1;if(src.extensions)m.extensions=src.extensions;
  if(!WET.u.wetN.value)WET.u.wetN.value=shMacro();
  m.onBeforeCompile=(s,r)=>{f&&f.call(m,s,r);s.uniforms.wetN=WET.u.wetN;s.uniforms.wetF=WET.u.wetF;s.uniforms.wetC=WET.u.wetC;
    s.vertexShader='varying vec3 vWG;varying vec3 vWU;varying float vWL;varying vec3 vWY;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
    {vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
    #ifdef USE_INSTANCING
    wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
    #endif
    vWG=vec3(modelMatrix[3].x-${OW2X}.,modelMatrix[3].y,modelMatrix[3].z)+mat3(modelMatrix)*wq.xyz;vWU=wn;vWL=position.y;vWY=vec3(position.xz,wq.y+modelMatrix[3].y-position.y);}`);
    stUse(s);if(o.yard)flUse(s);s.fragmentShader=WET_FN+ST_FN+(o.yard?FL_FN+FL_YARD:'')+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    ${o.yard===1?'diffuseColor.rgb*=mix(1.,mix(.3,1.,smoothstep(.2,2.4,vWL)),1.-smoothstep(.3,.6,abs(normalize(vWU).y)));/* a wall and the edge of the slab darken towards the ground */':''}
    float wetK=smoothstep(.75,.95,normalize(vWU).y)*step(dot(vWG.xz,vWG.xz),2.5e8)${o.low?`*(1.-smoothstep(${o.low.toFixed(1)},${(o.low+.5).toFixed(1)},vWL))`:''};
    ${o.yard?`float yfp=max(fwidth(vWG.x),fwidth(vWG.z));${o.yard===1?'wetK*=smoothstep(.96,.985,normalize(vWU).y)*(abs(vWY.z)<3.||abs(vWY.z-64.)<3.||abs(vWY.z-96.)<3.?1.:0.);':''}if(wetK>0.)flYard(${o.yard===2?'vWG.xz':'vWY.xy'},vWG.xz,max(yfp,.004));`:''}
    ${o.fl?`{vec3 wv=vWG-(cameraPosition-vec3(${OW2X}.,0.,0.));float wd=length(wv);wv/=wd;vec3 wu=normalize(vWU);
      vec2 wa=texture2D(wetN,vWG.xz/210.).rg,wb=texture2D(wetN,vWG.zx/47.).rg;float pu=flW*wetK,wet=max(smoothstep(.34,.62,wa.x*.62+wb.y*.38)*.8,pu)*wetK,wf=pow(1.-clamp(-wv.y,0.,1.),4.);
      vec2 wn=((texture2D(wetN,vWG.xz/73.).rg-.5)*(.009-.005*wet)+flN*(1.-pu)*.5)*(1.-smoothstep(80.,500.,wd));
      vec3 al=flA*mix(1.,mix(.66,.30,pu),wet);${o.yard?'vec3 y0=min(diffuseColor.rgb,vec3(.06))*2.7+.03;diffuseColor.rgb=mix(diffuseColor.rgb,al*.16,wetK);':'diffuseColor.rgb=al*.16;'}roughnessFactor=mix(roughnessFactor,mix(.6,.25,pu),wet);
      totalEmissiveRadiance+=stFace(vWG,wu)*${o.yard?'mix(y0,al*1.45,wetK)':'al*1.45'};
      if(wetK>0.)totalEmissiveRadiance+=wetK*(wetMirror(vWG,wv,wet,wn)*(.13+1.05*wf)*mix(.14+.2*wet+.6*pu,.45+.55*wet,flK)+vec3(.017,.040,.050)*(.05+1.3*wf)*(.12+.88*wet)+stL(vWG+vec3(wv.x,0.,wv.z)*mix(9.,26.,wf),step(16.,vWG.y))*pu*(.012+.09*wf));}`:`if(wetK>0.){vec3 wv=vWG-(cameraPosition-vec3(${OW2X}.,0.,0.));float wd=length(wv);wv/=wd;
      vec2 wa=texture2D(wetN,vWG.xz/210.).rg,wb=texture2D(wetN,vWG.zx/47.).rg;float wet=smoothstep(.34,.62,wa.x*.62+wb.y*.38);
      vec2 wn=(texture2D(wetN,vWG.xz/73.).rg-.5)*(.009-.004*wet)*(1.-smoothstep(80.,500.,wd));
      float wf=pow(1.-clamp(-wv.y,0.,1.),4.);vec3 wm=wetMirror(vWG,wv,wet,wn);
      diffuseColor.rgb*=mix(1.,${o.k.toFixed(3)}*(1.-.35*wet),wetK);roughnessFactor=mix(roughnessFactor,mix(.62,.3,wet),wetK);
      totalEmissiveRadiance+=wetK*(wm*(.13+1.05*wf)*(.55+.45*wet)+vec3(.017,.040,.050)*(.1+1.3*wf)*(.3+.7*wet))*${(o.r===undefined?1:o.r).toFixed(2)};}`}
    ${o.av||o.fl?'':`totalEmissiveRadiance+=stFace(vWG,normalize(vWU))*(min(diffuseColor.rgb,vec3(.06))*2.7+.03);`}`)
      // the low sun would lay a grey veil over every flat face
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(o.fl&&!o.yard?'reflectedLight.directSpecular*=.08;reflectedLight.indirectSpecular*=.45;':'reflectedLight.directSpecular*=1.-.92*wetK;reflectedLight.indirectSpecular*=1.-.55*wetK;'))};
  m.customProgramCacheKey=()=>ck+'|wet'+(o.key||'')+(o.av?'a':'')+(o.fl?'f':'')+(o.yard?'y'+o.yard:'')+(o.low||'')+o.k+(o.r===undefined?'':o.r);return m}
// a slope that stands for a flight of steps far away: every pixel is shaded twice, as a tread and as a riser, and the two are mixed by how much of
// each the eye sees from where it is. So it has the colour of the steps themselves, from every side, and nothing changes when they take its place
function stepMat(src){const m=src.clone(),f=src.onBeforeCompile,ck=src.customProgramCacheKey.call(src);m.defines=Object.assign({},src.defines||{});if(src.extensions)m.extensions=src.extensions;
  m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.fragmentShader='vec3 spN;\n'+s.fragmentShader.replace(/(varying vec3 )?\b(vWU|vWN)\b/g,(q,v)=>v?q:'spN')
      .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(spN,0.)).xyz),geometryNormal=normal;')
      .replace('void main() {','void spShade() {')+`
    void main(){vec3 n=normalize(vWU);spN=n;if(n.y<.5||n.y>.98){spShade();return;}
      vec2 h=normalize(n.xz);vec3 v=cameraPosition-vec3(${OW2X}.,0.,0.)-vWG;float a=max(0.,dot(v.xz,h))*length(n.xz)/n.y,b=max(0.,v.y);
      spN=vec3(0.,1.,0.);spShade();vec4 c=gl_FragColor;spN=vec3(h.x,0.,h.y);spShade();gl_FragColor=mix(c,gl_FragColor,a/max(a+b,1e-4));}`};
  m.customProgramCacheKey=()=>ck+'|step';return m}
// the fighters on the avenue, handed over once a frame
function wetTick(){let n=0;if(CB.on||OW2W.on)for(const F of FIGHTERS){if(n>7)break;const P=F.P;if(!F.H.root.visible||F.wreck||P.pos.x<OW2X-OW2H)continue;const c=F.S&&F.S.color,car=P.mode==='car'&&!(P.K>.3);WET.u.wetF.value[n].set(P.pos.x-OW2X,P.pos.y,P.pos.z,car?2.6:7.4);
    const C=WET.u.wetC.value[n];C.setHex(0x14171a);n++}
  for(let i=n;i<8;i++)WET.u.wetF.value[i].w=0;WET.n=n}
