// ---------- map 2: the golden beacon and the air round it (V343) ----------
// The tower (tools/showroom-blender/b200_beacon.py) stands in the middle of the central plaza. The model is a quarter turn, drawn four
// times as an instanced mesh; three modules one above the other, the full one near the camera, the light one further out.
// Floodlights: no real lights; every step of the tower lights the metal above it (a term by height in the material).
// Air: a dusk haze (sky, fog), a painted skyline far behind the real city, a glow round the tower and shafts of light from above.
const BCN={H:[7,58,128,214,312,512,715,757,806,824,854],mods:[],shafts:null,line:null,R0:1500,FOG:0x1e272c};
let BCD=null;function bcData(){if(BCD)return BCD;const t=atob(CT_DATA.d),z=new Uint8Array(t.length);for(let i=0;i<t.length;i++)z[i]=t.charCodeAt(i);const u=SH_INFL(z,new Uint8Array(CT_DATA.n)),hl=u[0]|u[1]<<8|u[2]<<16|u[3]<<24,H=JSON.parse(new TextDecoder().decode(u.subarray(4,4+hl))),B={};
  for(const b of H.b){b.u=u;b.o=4+hl;B[b.name]=b}return BCD=B}
// a metal of the tower: its colour and the floodlight; y0 = height of the tower's foot
function bcMetal(src,col,k,y0){const m=src.clone(),f=src.onBeforeCompile;if(src.defines)m.defines=src.defines;m.extensions=src.extensions;if(col){m.color.set(col);m.roughness=.62;m.metalness=.75;m.envMapIntensity=.7}
  const n=BCN.H.length,L=BCN.H.map(v=>v.toFixed(1)).join(',');
  m.onBeforeCompile=(s,r)=>{f&&f(s,r);s.vertexShader='varying float vBY;varying vec3 vBN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {vec4 q=vec4(transformed,1.);vec3 bn=normal;
    #ifdef USE_INSTANCING
    q=instanceMatrix*q;bn=mat3(instanceMatrix)*bn;
    #endif
    vBY=(modelMatrix*q).y-${y0.toFixed(1)};vBN=bn;}`);
    s.fragmentShader=`varying float vBY;varying vec3 vBN;
    float bcFlood(float y){float h[${n}];${BCN.H.map((v,i)=>`h[${i}]=${v.toFixed(1)};`).join('')}float a=0.;for(int i=0;i<${n};i++){float d=y-h[i];if(d>-.5)a=exp(-max(d,0.)/(i>3&&i<6?90.:32.));}return a;}\n`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {float f=bcFlood(vBY);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.95,.42,.12),vec3(1.5,1.02,.55),f*f)*(${k.toFixed(2)}*(f*(1.-.45*normalize(vBN).y)+.035));}`)
    // the sun's glint stays below the floodlight
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,diffuseColor.rgb*.8);')
    // its own light carries further through the haze than the city does
    .replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replace('mix( gl_FragColor.rgb, fogColor, fogFactor )','mix( gl_FragColor.rgb, fogColor, fogFactor*.6 )'))};
  m.customProgramCacheKey=()=>'bcn'+(col||'')+k+src.type+(src.map?1:0);return m}
// the plate texture at the tower's scale: 24 m a tile instead of 8
function bcUV(g,n){if(n==='room')return g;const U=g.attributes.uv.array;for(let i=0;i<U.length;i++)U[i]*=.33;return g}
function bcBuild(G){const D=bcData(),MP=shMatsP(),x=OW2X,z=OW2Z,Y=OW2.oct.TOP+1.1;
  const near={brass:bcMetal(MP.brass,0xb87a2a,1.9,Y),steel:bcMetal(MP.steel,0x7d6544,.8,Y),gun:bcMetal(MP.gun,0x43372b,.55,Y),dark:bcMetal(MP.dark,0x1d1916,.3,Y)};
  const fa=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.42}),far=bcMetal(fa,0,1.5,Y);
  // warm light behind the tower's windows
  {const m=near.room=MP.room.clone(),f=MP.room.onBeforeCompile;m.defines=MP.room.defines;m.extensions=MP.room.extensions;m.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','totalEmissiveRadiance*=vec3(1.7,1.05,.5);\n#include <lights_physical_fragment>')};m.customProgramCacheKey=()=>'bcnroom'}
  const inst=(g,m,y)=>{const I=new THREE.InstancedMesh(g,m,4),M=new THREE.Matrix4();for(let k=0;k<4;k++)I.setMatrixAt(k,M.makeRotationY(k*PI/2+PI/4))/* its gates face the four open avenues; the grand one (09d6d) ends at one of them */;I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(12).fill(1),3);
    I.position.set(x,y,z);I.frustumCulled=false;I.receiveShadow=true;I.updateMatrixWorld(true);G.add(I);return I};
  const TC={brass:0xb87a2a,steel:0x7d6544,gun:0x43372b,dark:0x1d1916};
  for(const n of['b200','b201','b202']){const b=D[n],l=D[n+'_l'],y=Y+b.meta.y,q={y,h:n==='b202'?285:n==='b201'?403:312,meta:b.meta};
    q.n=b.parts[0].mats.map(m=>inst(bcUV(shGeo(b,m),m.m),near[m.m]||MP[m.m]||MP.gun,y));
    // the light model: its metals keep the tower's colours
    const sv={};for(const k in TC){sv[k]=MP[k];MP[k]=near[k]}const f=ow2BFar(l);for(const k in TC)MP[k]=sv[k];
    q.f=f.map(([g,m])=>inst(g,m===OW2BL.FM.a||m===OW2BL.FM.b?far:m===MP.room?near.room:m,y));BCN.mods.push(q)}
  // ---- glow round the tower ----
  {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,190,110,.55)');r.addColorStop(.35,'rgba(235,150,80,.22)');r.addColorStop(1,'rgba(200,120,60,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,transparent:true,toneMapped:false,opacity:.62}));s.position.set(x,Y+480,z);s.scale.set(2000,2000,1);G.add(s);const w=new THREE.Sprite(s.material.clone());w.material.color.set(0xc98f5c);w.material.opacity=.3;w.position.set(x,Y+150,z);w.scale.set(8200,3600,1);G.add(w)}/* the tower's own glow, and the wide warm haze low round it */
  // ---- shafts of light: slanted cones, brightest where they are seen flat on, fading out downwards ----
  {const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},
      vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute float k;varying float vK,vU;varying float vT;varying vec3 vN,vV;void main(){vT=uv.y;vU=uv.x;vK=k;vec4 q=viewMatrix*modelMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-q.xyz;gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}',
      fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying float vK,vU;varying float vT;varying vec3 vN,vV;void main(){\n#include <logdepthbuf_fragment>\nfloat e=max(dot(normalize(vN),normalize(vV)),0.);float a=vK*pow(e,3.)*smoothstep(0.,.3,vT)*(1.-smoothstep(.55,1.,vT))*(.72+.28*sin(vU*90.)*sin(vU*37.+1.));gl_FragColor=vec4(vec3(1.,.8,.56)*a,1.);}'});
    const P=[],N=[],U=[],K=[],I=[];const V=new THREE.Vector3(),Q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
    for(const [tx,tz,r0,r1,k] of[[40,0,30,170,.3],[-330,-260,16,80,.17],[-620,150,24,130,.15],[430,-300,18,95,.17],[820,60,26,140,.13],[1250,-250,20,120,.09],[-1150,-300,26,150,.1]]){const ax=-250+tx*.12,az=-500;
      const A=new THREE.Vector3(ax,5200,az),B=new THREE.Vector3(tx,-60,tz),g=new THREE.CylinderGeometry(r0,r1,A.distanceTo(B),28,6,true);Q.setFromUnitVectors(up,A.clone().sub(B).normalize());const M=A.clone().add(B).multiplyScalar(.5),b0=P.length/3,p=g.attributes.position,q=g.attributes.normal;
      for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyQuaternion(Q).add(M);P.push(V.x,V.y,V.z);V.fromBufferAttribute(q,i).applyQuaternion(Q);N.push(V.x,V.y,V.z);U.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));K.push(k)}
      for(const i of g.index.array)I.push(i+b0)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('k',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);
    const o=BCN.shafts=new THREE.Mesh(g,m);o.position.set(x,Y,z);o.frustumCulled=false;o.renderOrder=3;G.add(o)}
  // ---- the far skyline: three rows of slab towers with their windows lit, painted on a band that travels with the sky ----
  {const W=4096,Hh=1024,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');let sd=77;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
    const rows=[['#2b383e',.96,150,.34],['#1c2a31',.78,150,.6],['#101a20',.56,170,.9]],LC=['255,180,90','255,196,120','255,170,80','79,214,208','255,92,110'];
    for(const [col,hm,n,la] of rows)for(let i=0;i<n;i++){const w=24+r()*64,tall=r()<.2,h=Hh*hm*(tall?.72+r()*.28:.26+r()*.4),x0=(i+r())/n*W,st=2+Math.floor(r()*4),q0=[];let q=w,y=0;
      for(let s=0;s<st;s++){const hh=h/st*(.7+r()*.6);q0.push([q,y,hh]);y+=hh;q*=.6+r()*.3}const nl=Math.floor(w*h/150),L=[];
      for(let k=0;k<nl;k++){const [a,b,e]=q0[Math.floor(r()*st)];L.push([(Math.round((r()-.5)*a/4*.86))*4,b+Math.floor(r()*e/5)*5,r()<.12?3:1.6,LC[Math.floor(r()**1.5*5)],Math.min(1,la*(.45+1.1*r()*r()))])}
      const sg=r()<.16?[(r()-.5)*w*.4,h*(.25+r()*.35),4+r()*7,18+r()*34,LC[2+Math.floor(r()*3)]]:null;
      for(const dx of[0,-W,W]){const X=x0+dx;if(X+w<0||X-w>W)continue;for(const [a,b,e] of q0){g.fillStyle=col;g.fillRect(X-a/2,Hh-b-e,a,e+1);g.fillStyle='rgba(255,220,170,.05)';g.fillRect(X-a/2,Hh-b-e,a*.3,e)}
        g.fillStyle=col;if(tall)g.fillRect(X-1.5,Hh-y-h*.12,3,h*.12);for(const [a,b,e,l,o] of L){g.fillStyle=`rgba(${l},${o.toFixed(2)})`;g.fillRect(X+a,Hh-b-3,2.4,e+.6)}
        if(sg){g.fillStyle=`rgba(${sg[4]},${(la*.75).toFixed(2)})`;g.fillRect(X+sg[0],Hh-sg[1]-sg[3],sg[2],sg[3])}}}
    const f=g.createLinearGradient(0,0,0,Hh);f.addColorStop(0,'rgba(30,39,44,0)');f.addColorStop(.6,'rgba(30,39,44,.08)');f.addColorStop(.9,'rgba(30,39,44,.6)');f.addColorStop(1,'rgba(30,39,44,1)');g.globalCompositeOperation='source-atop';g.fillStyle=f;g.fillRect(0,0,W,Hh);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.repeat.set(7,1);t.anisotropy=4;
    const o=BCN.line=new THREE.Mesh(new THREE.CylinderGeometry(3900,3900,860,72,1,true),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));o.position.y=430-60;o.renderOrder=-.5;o.frustumCulled=false;OW2.sky.add(o)}
}
// the full model of a module near the camera, the light one further out
function bcTick(){const c=camera.position,k=OW2.sky.scale.y;BCN.line.position.y=430-(60+Math.min(1500,Math.max(0,c.y)))/k;const d=Math.hypot(c.x-OW2X,c.z-OW2Z);for(const q of BCN.mods){const v=Math.max(0,q.y-c.y,c.y-q.y-q.h),n=Math.hypot(Math.max(0,d-150),v)<BCN.R0;if(q.on!==n){q.on=n;for(const m of q.n)m.visible=n;for(const m of q.f)m.visible=!n}}}
// colliders: every octagon as four turned boxes, the buttresses as turned boxes
function bcCols(rb){const Y=OW2.oct.TOP+1.1;for(const q of BCN.mods){const y=Y+q.meta.y;for(const [A,y0,y1] of q.meta.oct)for(let k=0;k<4;k++)rb(OW2X,OW2Z,2*A,2*A*Math.tan(PI/8),k*PI/4,y+y0,y+y1);
  for(const [a,x,hw,r0,r1,h] of q.meta.fin)for(let k=0;k<4;k++){const t=a+k*PI/2+PI/4,c=Math.cos(t),s=Math.sin(t),z=-(r0+r1)/2;rb(OW2X+x*c+z*s,OW2Z-x*s+z*c,2*hw,r1-r0,t,y,y+h)}}}
