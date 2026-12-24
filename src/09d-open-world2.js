// ---------- open world 2: a vertical machine megacity, 25 km square, scaled to the 6 m robot ----------
// The map and the buildings are separate layers:
//  - the map (this file) lays out the ground and everything that carries traffic, and plans the parcels: the deck plane over an
//    energon mine cavern and its shafts; the raised acropolis (120 m) with the central plaza; eight grand avenues and four octagonal
//    ring boulevards; Voronoi districts, each with its own street orientation, street width and block size; platform districts lifted
//    on columns to 64 m or 96 m with a lower city underneath, light wells, lifts and a bridge across to the nearest skyway; a double-deck
//    ring expressway (26/46 m) and a second ring (36 m) with off-ramps; skyways on four avenues that climb to the acropolis; canals.
//    Parcels go to OW2.lots with position, size, base height, height range, kind and district.
//  - the map holds no buildings: the structures (09e) are exhibits in the showroom (map 1); the parcels stay empty for them.
// Scale: storeys of 12 m and lanes of about 5 m: streets 12-30 m, avenues 90 m, expressway decks 28 m, bridges 24 m.
// Fine detail (window bands, lamps, signs, roof plant) is drawn only near the camera. The player flies as a free spectator camera.
const OW2X=100000,OW2Z=0,OW2H=12500;
const OW2={built:false,on:false,grp:null,bgrp:null,sky:null,lots:[],lod:[],blk:[],bh:null,rd:[],rh:null,sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Hash(i,j){let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function ow2Noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(ow2Hash(i,j),ow2Hash(i+1,j),u),lerp(ow2Hash(i,j+1),ow2Hash(i+1,j+1),u),v)}
// roads: the surface (09d6h) is worked out from the piece's own size (box geometry scaled per instance: x across, z along); the instance
// colour carries the tone (red), the kind (green x 4): 0 two-way, 1 plain, 3 street, 4 avenue, 5 a kerb or median, 6 its nose; and what 09d2a found out (blue)
// Precision: the city lies 100 km out, where a 32-bit number on the graphics card only holds steps of 8 mm. An instance matrix with
// such a position makes every corner jump by that much as the camera moves, and thin plates flicker through each other. So each
// instanced mesh gets a position near its pieces (worked out in 64 bit on the CPU) and its instance matrices are relative to it; the
// patterns laid out in world space use the relative position plus the origin's remainder (origins are multiples of 16 m, the panel size).
const OW_WP='(mat3(modelMatrix)*(im*vec4(transformed,1.)).xyz+mod(modelMatrix[3].xyz,16.))',insO=v=>Math.round(v/16)*16;
function insAt(I,x,z){if(I.position.x===x&&I.position.z===z)return;I.position.set(x,0,z);I.matrix.setPosition(I.position);I.matrixWorld.multiplyMatrices(I.parent.matrixWorld,I.matrix)}
// Road tops lie millimetres apart where roads meet, and a deck can run for kilometres past the camera; the distance the graphics card
// interpolates over such a triangle is off by centimetres. So the depth of a level top is worked out per pixel from its height and
// the view ray. The last centimetres of the side walls are lit like the top, so the step between two decks shows no dark line.
const _rdV=new THREE.Vector4();
function ow2RoadMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.85,envMapIntensity:.4});m.customProgramCacheKey=()=>'ow2road3';
  const V='varying vec3 vWP;varying vec2 vRL;varying vec2 vRS;varying float vUp;varying float vRH;\n#if __VERSION__>=300\nflat varying float vTop;flat varying vec4 vPJ;flat varying float vSd;flat varying vec4 vRX;flat varying vec2 vRV;\n#else\nvarying float vTop;varying vec4 vPJ;varying float vSd;varying vec4 vRX;varying vec2 vRV;\n#endif\n';
  m.onBeforeCompile=s=>{flUse(s);s.uniforms.rdVP={get value(){return renderer.getCurrentViewport(_rdV)}};s.vertexShader=V+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    {mat4 im=mat4(1.);vec3 rs=vec3(1.);
    #ifdef USE_INSTANCING
    im=instanceMatrix;rs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    #endif
    vWP=${OW_WP};vRL=vec2(position.x*rs.x,position.z*rs.z);vRS=rs.xz;vUp=normal.y;vRH=(.5-position.y)*rs.y;
    vTop=abs(im[0].y)+abs(im[2].y)<1e-4?(modelMatrix*(im*vec4(transformed,1.))).y:-1e6;vSd=floor(fract(sin(dot(im[3].xz,vec2(12.9898,78.233)))*43758.5453)*997.)+.5;vPJ=vec4(1./projectionMatrix[0][0],1./projectionMatrix[1][1],projectionMatrix[2][0],projectionMatrix[2][1]);
    // blue of the instance colour (09d2a): channel in the road net, which ends bend, the two turning zones (metres along the piece)
    vRX=vec4(0.,0.,-1e4,-1e4);vRV=vec2(0.,1.);
    #ifdef USE_INSTANCING_COLOR
    float xb=floor(instanceColor.b+.5),za=mod(floor(xb/16.),128.),zb=floor(xb/2048.);vRX=vec4(mod(xb,4.),mod(floor(xb/4.),4.),za<.5?-1e4:za*4.-rs.z*.5,zb<.5?-1e4:zb*4.-rs.z*.5);vRV=normalize(im[2].xz);
    #endif
    }`);
    s.fragmentShader=V+'uniform vec4 rdVP;\n'+FL_FN+FL_ROAD+s.fragmentShader
      .replace('#include <logdepthbuf_fragment>',`float rdD=0.;
      #if defined(USE_LOGDEPTHBUF)&&defined(USE_LOGDEPTHBUF_EXT)
      rdD=vFragDepth;if(vUp>.5&&vTop>-1e5){float ry=dot(viewMatrix[1].xyz,vec3(((gl_FragCoord.xy-rdVP.xy)/rdVP.zw*2.-1.+vPJ.zw)*vPJ.xy,-1.)),t=(vTop-cameraPosition.y)/ry;if(t>0.)rdD=1.+t;}
      #endif
      #define vFragDepth rdD
      #include <logdepthbuf_fragment>
      #undef vFragDepth`)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(abs(vUp)<.5&&vRH<.1)normal=normalize(viewMatrix[1].xyz);')
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`float rdK=0.,rdT=1.;
      #ifdef USE_COLOR
      rdT=vColor.r;rdK=floor(vColor.g*4.+.5);
      #endif
      if(vUp>.5){flRoad(vRL,vRS,rdK,floor(vSd),vWG,vRX,vRV);flA*=rdT/.9;}else flA=vUp<-.5?vec3(.05,.065,.095):rdK>4.?vec3(.085):vRH<.1?vec3(.05):vec3(.02);diffuseColor.rgb=flA;`)};return m}
// shared kit for the map and the building assets: unit pieces scaled per instance, collected per chunk, shape and material and drawn
// as one instanced mesh each; pieces put while K.lod is 1 go to small chunks that are shown only near the camera
function ow2Kit(G,seed,flat){
  if(!OW2.MAT){const M=shMats(),X=shTex(),mt=X.map.clone();mt.needsUpdate=true;mt.wrapS=mt.wrapT=THREE.RepeatWrapping;
    // painted metals: the panel texture is laid out in world space on every face, so stretched pieces keep 16 m panels
    const tri=(c,me,ro,map=mt)=>{const m=new THREE.MeshStandardMaterial({color:c,metalness:me,roughness:ro,map});m.customProgramCacheKey=()=>'ow2tri'+(map===mt?'':'r');
      m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{mat4 im=mat4(1.);\n#ifdef USE_INSTANCING\nim=instanceMatrix;\n#endif\nvWP='+OW_WP+';vWN=normalize(mat3(modelMatrix)*(mat3(im)*objectNormal));}');
        s.fragmentShader='#define MAPS '+(m.map===mt?'16.':'8.')+'\nvarying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 an=abs(vWN);vec2 uw=an.y>.5?vWP.xz:(an.x>.5?vWP.zy:vWP.xy);vec4 texelColor=texture2D(map,uw/MAPS);texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;}')};return m};
    // 0 steel 1 cyan 2 amber 3 red 4 gold 5 navy 6 rust 7 ivory 8 road 9 window white 10 magenta 11 green 12 garden 13 deck paving 14 road with markings
    OW2.MAT=[tri(0x5a5f66,.7,.45),M.glowC.clone(),M.glowA.clone(),M.glowR.clone(),tri(0xb07a30,.9,.3),tri(0x34425e,.6,.45),tri(0x7a3a2a,.55,.55),tri(0xa49e90,.4,.55),
      tri(0x161a20,.25,.68,shRoadTex()),M.glowW.clone(),(M.glowP||M.glowM||M.glowR).clone(),M.glowG.clone(),tri(0x2c4a34,.2,.8),tri(0x30343b,.6,.55),ow2RoadMat()];
    // whatever looks up is dark and wet (09d6f)
    for(const i of[0,4,5,6,7,8,12,13,14])OW2.MAT[i]=wetMat(OW2.MAT[i],i===14?{fl:1,k:1}:i===8?{fl:1,yard:2,k:.42}:{k:i===4?.7:i===7?.3:.42});
    // pieces: 0 box, 1 chamfered prism (15% corners), 2 regular octagon prism; unit size
    const shp=pts=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a,b))),{depth:1,bevelEnabled:false});g.rotateX(-PI/2);g.translate(0,-.5,0);return g};
    OW2.GEO=[new THREE.BoxGeometry(1,1,1),shp([[-.5,-.35],[-.35,-.5],[.35,-.5],[.5,-.35],[.5,.35],[.35,.5],[-.35,.5],[-.5,.35]]),shp([...Array(8)].map((_,i)=>{const a=PI/8+i*PI/4,r=.5/Math.cos(PI/8);return [Math.sin(a)*r,Math.cos(a)*r]}))]}
  const MAT=OW2.MAT,GEO=OW2.GEO,NM=MAT.length,GL=m=>m===1||m===2||m===3||m===9||m===10||m===11,x0=OW2X-OW2H,z0=OW2Z-OW2H,CS=[2500,1250],NK=[10,20],B=[new Map(),new Map()];
  let sd=seed;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const K={lod:0,rnd,rr:(a,b)=>a+rnd()*(b-a),pick:a=>a[Math.floor(rnd()*a.length)]};
  // flat: one piece set at local coordinates (a single exhibit), no chunks and no distance switch; K.bb keeps its bounds
  K.bb=[1e9,-1e9,1e9,-1e9,0];
  K.put=(g,m,x,y0,y1,z,sx,sz,tone=1,yaw=0,tilt=0)=>{if(K.note)K.note(g,m,x,y0,y1,z,sx,sz,yaw,tilt);const l=flat?0:K.lod,n=NK[l],key=flat?g*NM+m:((clamp(Math.floor((x-x0)/CS[l]),0,n-1)*n+clamp(Math.floor((z-z0)/CS[l]),0,n-1))*3+g)*NM+m;
    if(flat){const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),ex=sx/2*c+sz/2*s,ez=sx/2*s+sz/2*c,b=K.bb;b[0]=Math.min(b[0],x-ex);b[1]=Math.max(b[1],x+ex);b[2]=Math.min(b[2],z-ez);b[3]=Math.max(b[3],z+ez);b[4]=Math.max(b[4],y1)}let A=B[l].get(key);if(!A)B[l].set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone,yaw,tilt)};
  K.box=(m,x,y0,y1,z,sx,sz,t,yaw,tilt)=>K.put(0,m,x,y0,y1,z,sx,sz,t,yaw,tilt);
  K.prism=(m,x,y0,y1,z,sx,sz,t,yaw)=>K.put(1,m,x,y0,y1,z,sx,sz,t,yaw);
  K.ogon=(m,x,y0,y1,z,s,t,yaw)=>K.put(2,m,x,y0,y1,z,s,s,t,yaw);
  K.beam=(m,a,b,t)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),my=(a[1]+b[1])/2;K.box(m,(a[0]+b[0])/2,my-t/2,my+t/2,(a[2]+b[2])/2,t,L,.6,Math.atan2(dx,dz),-Math.asin(dy/L))};
  K.strip=(m,ax,az,bx,bz,y0,y1,w,t=1,piece=500)=>{const L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az),n=Math.ceil(L/piece);for(let k=0;k<n;k++){const f=(k+.5)/n;K.box(m,lerp(ax,bx,f),y0,y1,lerp(az,bz,f),w,L/n,t,yaw)}};
  // a sloped slab whose top runs from (ax,ay,az) to (bx,by,bz)
  K.ramp=(m,ax,az,ay,bx,bz,by,w,th,t=1)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/400)),yaw=Math.atan2(bx-ax,bz-az),l=L/n,dy=(by-ay)/n,L3=Math.hypot(l,dy);
    for(let k=0;k<n;k++){const f=(k+.5)/n,my=lerp(ay,by,f);K.box(m,lerp(ax,bx,f),my-th,my,lerp(az,bz,f),w,L3,t,yaw,-Math.asin(dy/L3))}};
  K.flush=()=>{const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),col=new THREE.Color();let ni=0;
    // thinly filled chunks go together two by two (5 km), up to 5000 triangles: hundreds of draw calls less for a few boxes more out of view
    const Q=[[],[]];for(let l=0;l<2;l++)for(const [key,A] of B[l]){const m=key%NM,g=((key-m)/NM)%3,ch=Math.floor(key/(NM*3)),n=NK[l],k=Math.floor(ch/n),q=ch%n;Q[l].push({m,g,k,q,A,mx:x0+(k+.5)*CS[l],mz:z0+(q+.5)*CS[l]})}
    if(!flat){const M=new Map();for(const e of Q[0]){const s=((e.k>>1)*64+(e.q>>1))*NM*3+e.m*3+e.g;let L=M.get(s);if(!L)M.set(s,L=[]);L.push(e)}Q[0]=[];
      for(const L of M.values()){const n=L.reduce((a,e)=>a+e.A.length/9,0);if(L.length<2||n*(L[0].g?28:12)>5000){Q[0].push(...L);continue}const e=L[0],A=[];for(const f of L)for(const v of f.A)A.push(v);Q[0].push({m:e.m,g:e.g,A,mx:x0+((e.k>>1)+.5)*CS[0]*2,mz:z0+((e.q>>1)+.5)*CS[0]*2})}}
    for(let l=0;l<2;l++){for(const {m,g,A,mx,mz} of Q[l]){const cnt=A.length/9,geo=GEO[g].clone(),ox=flat?0:insO(mx),oz=flat?0:insO(mz);ni+=cnt;
      const bb=new THREE.Box3(),hv=new V3();
      const I=new THREE.InstancedMesh(geo,MAT[m],cnt);for(let a=0;a<cnt;a++){const o=a*9;_p.set(A[o]-ox,A[o+1],A[o+2]-oz);_s.set(A[o+3],A[o+4],A[o+5]);_e.set(A[o+8],A[o+7],0,'YXZ');_q.setFromEuler(_e);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);hv.setScalar(_s.length()*.55);bb.expandByPoint(_s.copy(_p).add(hv));bb.expandByPoint(_s.copy(_p).sub(hv));if(m===14){const md=Math.floor(A[o+6]);col.setRGB(A[o+6]-md,(md%8)/4,Math.floor(md/8))}else col.setScalar(GL(m)?1:A[o+6]);I.setColorAt(a,col)}
      I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=!GL(m);/* three never culls instanced meshes by itself */geo.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());I.frustumCulled=true;if(l){I.visible=false;OW2.lod.push({m:I,x:mx,z:mz})}I.position.set(ox,0,oz);G.add(I)}if(!flat)B[l].clear()}return ni};
  K.GL=GL;K.B=B;return K}
function ow2Build(){if(!OW2.built)genEnd(OW2)}
OW2.make=function*(){const G=new THREE.Group();G.visible=false;scene.add(G);OW2.grp=G;
  const K=Object.assign(ow2Kit(G,0x9e3779b9),{note:ow2Note}),{box,prism,ogon,strip,ramp,rnd,rr,pick}=K,fine=f=>{K.lod=1;f();K.lod=0},x0=OW2X-OW2H,z0=OW2Z-OW2H,cx=OW2X,cz=OW2Z;OW2.sl=[];OW2.oct={cx,cz,AP:[1780,1720,1660],TOP:360};
  const lot=o=>{o.id=OW2.lots.length;o.used=false;OW2.lots.push(o);return o};
  const segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1,t=clamp(((px-ax)*dx+(pz-az)*dz)/L2,0,1);return Math.hypot(ax+dx*t-px,az+dz*t-pz)};
  yield;// ---- sky: dark teal overhead, a warm dusty haze at the horizon that matches the fog ----
  {const cv=document.createElement('canvas');cv.width=4;cv.height=512;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);
    [[0,'#050b10'],[.2,'#0a171e'],[.36,'#112832'],[.46,'#1b333c'],[.5,'#1e272c'],[1,'#1e272c']].forEach(([a,c])=>gr.addColorStop(a,c));
    g.fillStyle=gr;g.fillRect(0,0,4,512);OW2.sky=new THREE.Mesh(new THREE.SphereGeometry(4000,32,24),new THREE.MeshBasicMaterial({map:Object.assign(new THREE.CanvasTexture(cv),{encoding:THREE.sRGBEncoding}),side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
    OW2.sky.renderOrder=-1;OW2.sky.frustumCulled=false;G.add(OW2.sky)}
  yield;// ---- plan ----
  const RINGS=[2200,4800,7800,11000],AV=8,TOP=360,AP0=[1780,1720,1660],CITY=8500,SKY=64;
  // the stands' rows round the plaza (distance out from the plateau edge, height, material): a person's stair at the robot's scale,
  // 0.6 m rise and 1 m tread, and a 4.8 m landing every fifteen steps. The plateau top (AP) and the stands both sit inside the
  // footprint the city plan leaves for them (AP0 and SO, which every street, block, deck and parcel is planned round)
  const RS=.6,SB=[];{let d=0;const band=(w,h,m)=>{SB.push([d,d+w,h,m]);d+=w};for(let t=1;t<600;t++){const h=TOP-TOP*t/600;band(1,h,7);if(t%15===0){band(2.4,h,13);band(1.2,h,4);band(1.2,h,13)}}}
  const SO=AP0[2]+417.6,AP=(a=>[a+120,a+60,a])(770.6);OW2.oct.AP=AP;
  // the skyway profile (the skyways are built further down; the stands follow it under their decks)
  const skR=[[AP[2],TOP],[3300,SKY],[9700,SKY],[10800,0]],skY=r=>{for(let q=0;q<3;q++){const [r0,y0]=skR[q],[r1,y1]=skR[q+1];if(r<=r1)return lerp(y0,y1,(r-r0)/(r1-r0))}return 0};
  const octR=(x,z)=>{const a=Math.abs(x-cx),b=Math.abs(z-cz);return Math.max(a,b,(a+b)/Math.SQRT2)},octP=(R,i)=>{const a=PI/8+i*PI/4,r=R/Math.cos(PI/8);return [cx+Math.sin(a)*r,cz+Math.cos(a)*r]};
  const gy=(x,z)=>octR(x,z)<AP0[2]?TOP:0,cliff=(x,z,m=0)=>{const o=octR(x,z);return o>AP0[2]-90-m&&o<AP0[0]+110+m};
  const avLat=(x,z)=>{const dx=x-cx,dz=z-cz;let b=1e9;for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a);if(dx*ux+dz*uz>0)b=Math.min(b,Math.abs(dx*uz-dz*ux))}return b};
  const onAv=(x,z,m)=>{if(Math.hypot(x-cx,z-cz)<700+m||avLat(x,z)<70+m)return true;const o=octR(x,z);for(const R of RINGS)if(Math.abs(o-R)<55+m)return true;return false};
  const T=500,NT=2*OW2H/T,shaft=new Set();
  while(shaft.size<16){const i=Math.floor(rr(2,NT-2)),j=Math.floor(rr(2,NT-2)),x=x0+(i+.5)*T,z=z0+(j+.5)*T;if(octR(x,z)>3600&&!onAv(x,z,260))shaft.add(i*NT+j)}
  const inShaft=(x,z,m)=>{const i=Math.floor((x-x0)/T),j=Math.floor((z-z0)/T);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=(i+a)*NT+(j+b);if(!shaft.has(k))continue;const sx=x0+(i+a+.5)*T,sz=z0+(j+b+.5)*T;if(Math.abs(x-sx)<T/2+m&&Math.abs(z-sz)<T/2+m)return true}return false};
  // landmark sites and the energon canals keep their ground clear
  const EX=[],CAN=[],nearEX=(x,z,m)=>EX.some(e=>Math.hypot(e.x-x,e.z-z)<e.r+m)||CAN.some(([ax,az,bx,bz])=>segD(x,z,ax,az,bx,bz)<48+m);
  for(const [a0,a1,a2] of[[.35,1.3,2.4],[3.6,4.5,5.5]]){const P3=[[9000,a0],[4200,a1],[9000,a2]].map(([r,a])=>[cx+Math.sin(a)*r,cz+Math.cos(a)*r]);for(let k=0;k<2;k++)CAN.push([...P3[k],...P3[k+1]])}
  const ARN=[[cx+Math.sin(2.0)*5600,cz+Math.cos(2.0)*5600,120],[cx+Math.sin(5.1)*3600,cz+Math.cos(5.1)*3600,95]];for(const [x,z,r] of ARN)EX.push({x,z,r:r+140});
  const GATES=[];for(const k of[0,2,4,6]){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),px=cx+ux*3400,pz=cz+uz*3400;GATES.push([px,pz,a]);for(const e of[-1,1])EX.push({x:px+uz*e*78,z:pz-ux*e*78,r:40})}
  const TX=cx+9800,TZ=cz-6200;EX.push({x:TX,z:TZ,r:260});
  yield;// ---- districts: Voronoi cells round seeds; street width, block and lot size and height range per type (heights in metres) ----
  const DT={core:{bx:[150,230],bz:[150,230],sw:18,lot:[50,100],h:[90,420],gap:10},mid:{bx:[90,170],bz:[90,170],sw:24,lot:[32,82],h:[24,144],gap:4},
    old:{bx:[80,125],bz:[80,125],sw:12,lot:[20,40],h:[12,48],gap:0},slab:{bx:[86,120],bz:[180,280],sw:20,lot:[24,60],h:[48,216],gap:6},
    ind:{bx:[260,420],bz:[200,360],sw:30,h:[12,110]},hab:{bx:[240,360],bz:[240,360],sw:24,h:[60,220]},park:{bx:[200,320],bz:[200,320],sw:14,h:[0,40]}};
  OW2.cells=[];OW2.ob=[];OW2.CAN=CAN;  const DIS=[{x:cx,z:cz,t:'core',a:0,E:0}];for(let n=0;n<6000&&DIS.length<46;n++){const r=Math.sqrt(rnd())*CITY,a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(DIS.some(d=>Math.hypot(d.x-x,d.z-z)<1150))continue;
    const t=r<3000?pick(['core','core','slab','mid']):r<6000?pick(['mid','mid','slab','old','hab','old','ind']):pick(['ind','ind','hab','mid','park','old','mid']);
    // some districts in the middle rings are platforms: a deck on columns with a lower city under it
    DIS.push({x,z,t,a:pick([0,0,PI/4])+rr(-.35,.35),E:r>2600&&r<7200&&(t==='core'||t==='mid'||t==='old'||t==='slab')&&rnd()<.42?pick([SKY,SKY,96]):0})}
  const owner=(x,z)=>{if(octR(x,z)<AP0[0]+150)return 0;let b=0,bd=1e18;for(let k=0;k<DIS.length;k++){const d=(DIS[k].x-x)**2+(DIS[k].z-z)**2;if(d<bd){bd=d;b=k}}return b};
  const RC=3300,lines=r=>{const L=[-RC+rr(0,r[1])];while(L[L.length-1]<RC)L.push(L[L.length-1]+rr(r[0],r[1]));return L};
  const free=(x,z,m)=>!onAv(x,z,m)&&!cliff(x,z,m)&&!nearEX(x,z,m);
  // pass 1: street lines, blocks that fit (sampled every 60 m), deck cells
  DIS.forEach((D,di)=>{const T=D.T=DT[D.t],c=Math.cos(D.a),s=Math.sin(D.a),sw=T.sw;D.W=(u,v)=>[D.x+u*c+v*s,D.z-u*s+v*c];D.I=(x,z)=>{const dx=x-D.x,dz=z-D.z;return [dx*c-dz*s,dx*s+dz*c]};
    D.mine=(u,v)=>{const [x,z]=D.W(u,v);return octR(x,z)<CITY&&owner(x,z)===di};const U=D.U=lines(T.bx),V=D.V=lines(T.bz);D.C=new Map();
    for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++){const u0=U[i]+sw/2+4,u1=U[i+1]-sw/2-4,v0=V[j]+sw/2+4,v1=V[j+1]-sw/2-4;if(u1-u0<20||v1-v0<20||!D.mine((u0+u1)/2,(v0+v1)/2))continue;
      const nu=Math.ceil((u1-u0)/60),nv=Math.ceil((v1-v0)/60);let ok=true;
      for(let a=0;a<=nu&&ok;a++)for(let b=0;b<=nv&&ok;b++){const u=lerp(u0,u1,a/nu),v=lerp(v0,v1,b/nv),[x,z]=D.W(u,v);if(!D.mine(u,v)||!free(x,z,4))ok=false}
      const [x,z]=D.W((u0+u1)/2,(v0+v1)/2),mr=Math.max(u1-u0,v1-v0)/2;if(!ok||inShaft(x,z,mr))continue;
      const C={i,j,u0,u1,v0,v1,x,z,deck:false,well:false};D.C.set(i*1000+j,C);
      if(D.E&&!inShaft(x,z,mr+40)&&[[U[i],V[j]],[U[i+1],V[j]],[U[i],V[j+1]],[U[i+1],V[j+1]]].every(([u,v])=>{const [px,pz]=D.W(u,v);return D.mine(u,v)&&free(px,pz,2)})){C.deck=rnd()>.14;C.well=!C.deck}}});
  // platforms: a hub plaza near the seed, two lift cores, a few open plazas; too small a platform stays on the ground
  DIS.forEach(D=>{if(!D.E)return;const DC=[...D.C.values()].filter(C=>C.deck);if(DC.length<8){D.E=0;for(const C of D.C.values())C.deck=C.well=false;return}
    let H=DC[0],bd=1e18;for(const C of DC){const d=(C.x-D.x)**2+(C.z-D.z)**2;if(d<bd){bd=d;H=C}}H.hub=true;D.hub=H;
    const rest=DC.filter(C=>C!==H);for(let k=0;k<2&&rest.length;k++)rest.splice(Math.floor(rnd()*rest.length),1)[0].lift=true;for(const C of rest)if(rnd()<.08)C.open=true});
  const cellAt=(D,x,z)=>{const [u,v]=D.I(x,z);let i=-1,j=-1;for(let a=0;a<D.U.length-1;a++)if(D.U[a]<=u&&u<D.U[a+1]){i=a;break}for(let b=0;b<D.V.length-1;b++)if(D.V[b]<=v&&v<D.V[b+1]){j=b;break}return i<0||j<0?null:D.C.get(i*1000+j)};
  const deckAt=(di,x,z)=>{const D=DIS[di];if(!D.E||owner(x,z)!==di)return false;const C=cellAt(D,x,z);return !!(C&&C.deck)};
  // bridges: from the deck edge straight to the side of the nearest skyway, never over another platform, a landmark or a shaft
  const BR=[],segX=(a,b,c,d)=>{const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return o(a,b,c)!==o(a,b,d)&&o(c,d,a)!==o(c,d,b)};
  DIS.forEach((D,di)=>{if(!D.E)return;const H=D.hub,dx=H.x-cx,dz=H.z-cz,cand=[];
    for(const k of[1,3,5,7]){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),t=dx*ux+dz*uz,l=dx*uz-dz*ux;if(t>0)cand.push({ux,uz,t,l})}cand.sort((p,q)=>Math.abs(p.l)-Math.abs(q.l));
    for(const A of cand.slice(0,2)){const t=clamp(A.t,2600,9400),sg=A.l<0?-1:1,fx=cx+A.ux*t+A.uz*sg*17,fz=cz+A.uz*t-A.ux*sg*17,L0=Math.hypot(fx-H.x,fz-H.z),ex=(fx-H.x)/L0,ez=(fz-H.z)/L0;
      let last=-1;for(let s=0;s<L0;s+=10){const x=H.x+ex*s,z=H.z+ez*s;if(owner(x,z)!==di)break;if(deckAt(di,x,z))last=s}if(last<0)continue;
      let lo=last,hi=last+10;for(let q=0;q<7;q++){const m=(lo+hi)/2;if(deckAt(di,H.x+ex*m,H.z+ez*m))lo=m;else hi=m}
      const ax=H.x+ex*lo,az=H.z+ez*lo,L=L0-lo;if(L>2400||L<20)continue;let ok=true;
      for(let s=lo+5;s<L0&&ok;s+=20){const x=H.x+ex*s,z=H.z+ez*s,o=owner(x,z);if((o!==di&&DIS[o].E)||nearEX(x,z,40)||octR(x,z)<AP0[0]+200||inShaft(x,z,30))ok=false}
      if(!ok||BR.some(B=>segX([ax,az],[fx,fz],[B.ax,B.az],[B.bx,B.bz])||segD(fx,fz,B.ax,B.az,B.bx,B.bz)<40))continue;
      BR.push({ax,az,ay:D.E,bx:fx,bz:fz,by:SKY,yc:SKY,t,L,yaw:Math.atan2(ex,ez),cand:[]});break}});
  yield;// ---- ground plane: the deck slab, open over the shafts; stepped shaft walls and a lift tower in each shaft ----
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+.5)*T,z=z0+(j+.5)*T;
    if(!shaft.has(i*NT+j)){box(8,x,-20,0,z,T,T,.42+ow2Hash(i,j)*.08);continue}
    for(const [fx,fz,L,ry] of[[0,-1,T,0],[0,1,T,0],[-1,0,T,1],[1,0,T,1]]){
      for(let k=0;k<3;k++){const o=T/2-6-k*14,y1=-20-k*70,th=12;if(ry)box(0,x+fx*o,-240,y1,z,th,L-2*k*14,.5);else box(0,x,-240,y1,z+fz*o,L-2*k*14,th,.5);
        if(ry)box(2,x+fx*(o-6.2),y1-1.2,y1-.6,z,.6,L-2*k*14-12);else box(2,x,y1-1.2,y1-.6,z+fz*(o-6.2),L-2*k*14-12,.6)}
      if(ry)box(4,x+fx*(T/2-1),0,2.5,z,3,L+3);else box(4,x,0,2.5,z+fz*(T/2-1),L+3,3)}
    const lx=x-T/2+60,lz=z-T/2+60;for(const [a,b] of[[-1,-1],[1,-1],[-1,1],[1,1]])box(0,lx+a*14,-240,60,lz+b*14,4,4,.55);for(let y=-220;y<60;y+=40)box(0,lx,y,y+2,lz,32,32,.5);box(2,lx,58,60,lz,30,30)}
  yield;// ---- the acropolis: three terraced tiers, gilded edges, ribs and lit slots on the cliffs ----
  // the stepped stands round the plaza (below) bury the tier walls: their ribs are left out (draws kept)
  const inFan=()=>1;
  AP.forEach((a,k)=>{const y0=k*TOP/3,y1=y0+TOP/3;ogon(k%2?5:0,cx,y0,y1,cz,2*a,.55);ogon(4,cx,y1-1.5,y1-.25,cz,2*a+2,1);
    for(let i=0;i<8;i++){const fa=i*PI/4,ux=Math.sin(fa),uz=Math.cos(fa),L=2*AP0[k]*Math.tan(PI/8);for(let u=-L/2+20;u<L/2-10;u+=rr(28,46)){const px=cx+ux*(a+1)+uz*u,pz=cz+uz*(a+1)-ux*u,sk=inFan(k,i,u)||inFan(k,i,u+8);
      if(!sk)box(0,px,y0,y1-2,pz,3,2.5,.5,fa);if(rnd()<.35){const m=pick([2,9,1]),s0=rr(6,14),s1=rr(24,34);if(!sk)fine(()=>box(m,px+uz*8,y0+3*s0,y0+3*s1,pz-ux*8,1.2,.6,1,fa))}}}});
  yield;// ---- stepped stands round the whole plaza: the rows of SB (0.6 m steps, a landing every fifteen) follow the plateau edge from the
  // top down to the ground, straight along the faces and swept round the corners; each floor has a tactile line (after the landings
  // of Odesa's Potemkin stairs); two pairs of handrails per face; under the avenue decks the rows are cut down below the deck.
  // One mesh per material and sector (a face and the corner after it): near the camera every step, further out each flight as one
  // slope along its step noses (ow2Tick picks) ----
  {const a=AP[2],L0=2*a*Math.tan(PI/8),D=SB[SB.length-1][1];OW2.stair=[cx,cz,a+D];OW2.stSB=SB;OW2.stRS=RS;OW2.stS=[];
    const far=B=>{const F=[];for(let i=0;i<B.length;){const c=B[i];if(c[3]!==7){F.push(c);i++;continue}let j=i;while(j+1<B.length&&B[j+1][3]===7)j++;
        F.push([c[0],B[j][1],i?B[i-1][2]:c[2]+RS,7,B[j][2]]);i=j+1}return F},hE=c=>c[4]===undefined?c[2]:c[4];
    let MB;const q=(m,P,n)=>{const o=MB[m]||(MB[m]=[]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]],
        c=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],f=c[0]*n[0]+c[1]*n[1]+c[2]*n[2]<0;const T=f?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const k of T)o.push(...P[k],...n)};
    // bands of one strip (flat rows, or sloped flights from h to h2): risers between them, the last one down to the ground
    const strip=(B,Pt,nr)=>{B.forEach((c,i)=>{const [d0,d1,h,m]=c,h2=hE(c);let n=[0,1,0];if(h2!==h){const r=nr(d0),k=(h-h2)/(d1-d0),l=Math.hypot(k,1);n=[r[0]*k/l,1/l,r[2]*k/l]}
        q(m,[Pt(d0,0,h),Pt(d0,1,h),Pt(d1,1,h2),Pt(d1,0,h2)],n);
        const hp=i?hE(B[i-1]):h;if(hp!==h){const r=nr(d0),s=hp>h?1:-1,lo=Math.min(h,hp),hi=Math.max(h,hp);q(7,[Pt(d0,0,lo),Pt(d0,1,lo),Pt(d0,1,hi),Pt(d0,0,hi)],[r[0]*s,0,r[2]*s])}});
      const n=nr(D),h=hE(B[B.length-1]);q(7,[Pt(D,0,0),Pt(D,1,0),Pt(D,1,h),Pt(D,0,h)],n)};
    const mesh=()=>{const grp=new THREE.Group();for(const m in MB){const A=new Float32Array(MB[m]),n=A.length/6,pos=new Float32Array(n*3),nor=new Float32Array(n*3);for(let v=0;v<n;v++){pos[v*3]=MB[m][v*6]-cx;pos[v*3+1]=A[v*6+1];pos[v*3+2]=MB[m][v*6+2]-cz;nor.set(A.subarray(v*6+3,v*6+6),v*3)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.computeBoundingSphere();
      const I=new THREE.InstancedMesh(g,OW2.MAT[m],1);I.setMatrixAt(0,new THREE.Matrix4());I.setColorAt(0,new THREE.Color().setScalar(m==7?.15:m==12?.5:m==4?1:.8));I.receiveShadow=true;I.frustumCulled=true;I.position.set(cx,0,cz);grp.add(I)}G.add(grp);return grp};
    for(let i=0;i<8;i++){const fa=i*PI/4,ux=Math.sin(fa),uz=Math.cos(fa),W=(l,u,y)=>[cx+ux*l+uz*u,y,cz+uz*l-ux*u],N=[ux,0,uz],Tn=[uz,0,-ux],
        cw=i%2?18:48,hb=i%2?(e=>skY(a+e)-5.3):(e=>TOP-2.3-e*TOP/(3300-a)),CB=SB.map(([d0,d1,h,m])=>[d0,d1,Math.min(h,hb(d1)),m]),V=W(a,L0/2,0),NC=10,S=[];
      for(let lod=0;lod<2;lod++){MB={};const sb=lod?far(SB):SB,cb=lod?far(CB):CB;
        for(const [u0,u1,B] of[[-L0/2,-cw,sb],[-cw,cw,cb],[cw,L0/2,sb]])strip(B,(e,s,y)=>W(a+e,s?u1:u0,y),()=>N);
        // the walls where the rows are cut down under the deck
        for(const u of[-cw,cw])sb.forEach((c,b)=>{const [d0,d1,h]=c,h2=hE(c),l0=cb[b][2],l1=hE(cb[b]);if(l0===h&&l1===h2)return;const s=u<0?1:-1;
          q(7,[W(a+d0,u,l0),W(a+d1,u,l1),W(a+d1,u,h2),W(a+d0,u,h)],[Tn[0]*s,0,Tn[2]*s])});
        // corner: rows swept round the plateau corner
        for(let c=0;c<NC;c++){const p0=fa+c*PI/4/NC,p1=fa+(c+1)*PI/4/NC,pm=(p0+p1)/2;
          strip(sb,(e,s,y)=>{const p=s?p1:p0;return [V[0]+Math.sin(p)*e,y,V[2]+Math.cos(p)*e]},()=>[Math.sin(pm),0,Math.cos(pm)])}
        S.push(mesh())}
      S[0].visible=false;
      // near: within 400 m of the face or of the corner's sweep
      OW2.stS.push({g:S,d:(px,py,pz)=>{const dx=px-cx,dz=pz-cz,l=dx*ux+dz*uz,u=dx*uz-dz*ux,dF=Math.hypot(Math.max(0,a-l,l-a-D),Math.max(0,Math.abs(u)-L0/2)),dC=Math.max(0,Math.hypot(px-V[0],pz-V[2])-D);
        return Math.hypot(Math.min(dF,dC),Math.max(0,py-TOP))}});
      // handrails on both sides of each aisle, a post on the first and last tread of every flight and one in three between
      fine(()=>{const hN=e=>{for(const [d0,d1,h,m] of SB)if(e>=d0&&e<d1)return m!==7?h:h+RS*(d1-e)/(d1-d0);return 0},hT=e=>{for(const c of SB)if(e>=c[0]&&e<c[1])return c[2];return 0};
        for(const ua of[-L0/4,L0/4])for(const sd of[-1,1]){const u=ua+sd*4.4;let e0=.5;for(const [d0,d1,h,m] of SB)if(m===4||d1>=D){const e1=m===4?d0-2.4-.5:D-.5;
            const [ax,,az]=W(a+e0,u,0),[bx,,bz]=W(a+e1,u,0);ramp(0,ax,az,hN(e0)+3.6,bx,bz,hN(e1)+3.6,.25,.25,.7);
            const E=[];for(let e=e0;e<e1-.01;e+=3)E.push(e);E.push(e1);for(const e of E){const [px,,pz]=W(a+e,u,0);box(0,px,hT(e)-.3,hN(e)+3.6,pz,.25,.25,.7,fa)}e0=d1+1.2+.5;if(d1>=D)break}}})}}
  yield;// ---- grand avenues: a plateau section on all eight; the even ones ramp down to the ground, the odd ones carry the skyways ----
  const MD=[],RP=[];// medians and kerbs of the wide roads and the ground roads themselves: laid by 09d2a once all of them are known
  for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),r1=OW2H*(k%2?1.35:1),R0=AP[2],R1=3300,P=r=>[cx+ux*r,cz+uz*r];
    const lane=(ra,rb,y)=>{const kb=(x0,z0,x1,z1,h,w,t)=>y>1?strip(14,x0,z0,x1,z1,y+.3,y+h,w,t):MD.push([x0,z0,x1,z1,.3,h,w,w>2,'g'+k]);const [ax,az]=P(ra),[bx,bz]=P(rb);OW2.rd.push([ax,az,bx,bz,140,y,.35,90]);if(y>1)strip(14,ax,az,bx,bz,y,y+.35,90,.9);else RP.push([ax,az,bx,bz,90,'g'+k,4,.35,0]);kb(ax,az,bx,bz,.62,3,5.9);for(const e of[-1,1]){if(y>1)kb(ax+uz*e*44,az-ux*e*44,bx+uz*e*44,bz-ux*e*44,.6,1,5.8);else MD.push([ax+uz*e*45.5,az-ux*e*45.5,bx+uz*e*45.5,bz-ux*e*45.5,0,.56,1.06,false,'g'+k])}};
    lane(700,R0,TOP);if(k%2){lane(OW2.stair[2]-2,r1,0);continue}lane(R1,r1,0);OW2.sl.push([...P(R0),TOP+.35,...P(R1),.35,45]);
    const RT=TOP,HM=(TOP+.7)/2-2.07,L=Math.hypot(R1-R0,RT),tl=Math.atan2(RT,R1-R0),[mx,mz]=P((R0+R1)/2);/* its surface runs from the plateau's avenue to the one below, no lip at either end */box(14,mx,HM-2,HM+2.05,mz,90,L,.9,a+PI,-tl);
    for(const e of[-1,1]){const ex=mx+uz*e*46,ez=mz-ux*e*46;box(0,ex,HM+2,HM+5.6,ez,2,L,.6,a+PI,-tl);box(2,ex+uz*e*1.2,HM,HM+.8,ez-ux*e*1.2,.4,L,1,a+PI,-tl)}
    for(let r=R0+150;r<R1;r+=160){const [px,pz]=P(r),h=TOP*(R1-r)/(R1-R0)-3;prism(0,px,0,h,pz,50,12,.55,a);prism(4,px,h-1.5,h+.08,pz,54,14,1,a)}}
  for(const R of RINGS)for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);OW2.rd.push([ax,az,bx,bz,110,0,i%2?.32:.3,70]);// drawn over the streets (its shader knows what crosses it) and 14.5 m past the bend, where 09d6h turns the pattern
    {const L=Math.hypot(bx-ax,bz-az),e=35*RN_T8,ux=(bx-ax)/L,uz=(bz-az)/L;RP.push([ax-ux*e,az-uz*e,bx+ux*e,bz+uz*e,70,'r'+R,4,i%2?.36:.355,e,true]);MD.push([ax,az,bx,bz,.28,i%2?.62:.66,2,true,'r'+R]);
      for(const s of[-1,1]){const o=35.5*s,t=o*RN_T8*(uz*((ax+bx)/2-cx)-ux*((az+bz)/2-cz)>0?1:-1);MD.push([ax+uz*o-ux*t,az-ux*o-uz*t,bx+uz*o+ux*t,bz-ux*o+uz*t,0,i%2?.56:.6,1.06,false,'r'+R])}}}
  yield;// ---- skyways: from the plateau edge down to 64 m, level across the city, down to the ground past it; piers clear of the expressways
  // (over the stands they rise through the rows, as the avenue ramps' do) ----
  for(let k=1;k<AV;k+=2){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),P=r=>[cx+ux*r,cz+uz*r],W=34;
    /* k=1: the grand avenue (09d6d) takes the first stretch */for(let q=k===1?1:0;q<3;q++){const [r0,y0]=skR[q],[r1,y1]=skR[q+1],[ax,az]=P(r0),[bx,bz]=P(r1);ramp(0,ax,az,y0,bx,bz,y1,W,5,.55);ramp(14,ax,az,y0+.2,bx,bz,y1+.2,W-4,.2,.9);OW2.sl.push([ax,az,y0+.2,bx,bz,y1+.2,W/2-2]);if(y0===y1)OW2.rd.push([ax,az,bx,bz,W-4,y0+.2,0]);
      for(const e of[-1,1]){const ox=uz*e,oz=-ux*e;ramp(7,ax+ox*(W/2-.6),az+oz*(W/2-.6),y0+3.6,bx+ox*(W/2-.6),bz+oz*(W/2-.6),y1+3.6,1.2,3.6,.6);fine(()=>ramp(1,ax+ox*(W/2-1.25),az+oz*(W/2-1.25),y0+2.32,bx+ox*(W/2-1.25),bz+oz*(W/2-1.25),y1+2.32,.1,.14));fine(()=>ramp(1,ax+ox*(W/2+.2),az+oz*(W/2+.2),y0-2.2,bx+ox*(W/2+.2),bz+oz*(W/2+.2),y1-2.2,.5,.8))}}
    for(let r=940;r<10700;r+=240){const y=skY(r);if(y<12||(k===1&&r<3320)||Math.abs(r-RINGS[1])<50||Math.abs(r-RINGS[2])<50)continue;const [px,pz]=P(r);if(nearEX(px,pz,10))continue;
      prism(0,px,0,y-12,pz,12,12,.5,a);prism(0,px,y-12,y-5,pz,W*.85,14,.55,a);prism(4,px,y-13,y-12,pz,16,16,1,a)}}
  yield;// ---- ring expressways over the second (double deck, 26 m and 46 m) and third ring (36 m): portal bents outside the decks, an off-ramp per side;
  // barriers and parapets 3.6 m high and sign gantries 18 m (under an upper deck as high as it leaves room): a person's 1.1 m and 5.5 m at the robot's scale ----
  const xway=(R,decks)=>{const yt=decks[decks.length-1],y1=decks[0],Lr=y1/.08;for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1),L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,yaw=Math.atan2(ux,uz);
      let nx=uz,nz=-ux;if(nx*((ax+bx)/2-cx)+nz*((az+bz)/2-cz)<0){nx=-nx;nz=-nz}const t0=L*.15,P=(t,l)=>[ax+ux*t+nx*l,az+uz*t+nz*l];
      OW2.ob.push([ax,az,bx,bz,40,0,yt+2]);for(const y of decks){strip(0,ax,az,bx,bz,y-4,y,28,.5);strip(14,ax,az,bx,bz,y,y+(i%2?.22:.2),26,.9);OW2.rd.push([ax,az,bx,bz,25,y,i%2?.22:.2]);
        for(const e of[-1,1]){const seg=(ta,tb)=>{const [px,pz]=P(ta,e*13.4),[qx,qz]=P(tb,e*13.4);strip(7,px,pz,qx,qz,y,y+3.6,1.2,.6);fine(()=>{const [lx,lz]=P(ta,e*12.76),[mx,mz]=P(tb,e*12.76);strip(1,lx,lz,mx,mz,y+2.25,y+2.39,.1)})};
          fine(()=>{for(let t=30;t<L-10;t+=60){const [lx,lz]=P(t,e*13.4),[hx,hz]=P(t,e*11.4);const g=y+Math.min(18,(decks.find(v=>v>y)||1e9)-4.5-y);box(0,lx,y+3.6,g,lz,.5,.5,.6,yaw);box(0,hx,g-.4,g,hz,4.4,.6,.6,yaw);box(9,hx-nx*e*1.4,g-.55,g-.4,hz-nz*e*1.4,1.6,.8,1,yaw);(OW2.xl=OW2.xl||[]).push([hx-nx*e*1.4,hz-nz*e*1.4,g-.5,y+.22,-nx*e,-nz*e])}});if(e>0&&y===y1){seg(0,t0-16);seg(t0+2,L)}else seg(0,L);
          fine(()=>{const [px,pz]=P(0,e*14.2),[qx,qz]=P(L,e*14.2);strip(1,px,pz,qx,qz,y-2.6,y-2,.4)})}}
      for(let t=70;t<L-30;t+=140){if(Math.abs(t-t0)<40)continue;const [px,pz]=P(t,0);if(avLat(px,pz)<95||nearEX(px,pz,30))continue;
        for(const e of[-1,1]){const [qx,qz]=P(t,e*17);box(0,qx,0,yt,qz,4,6,.5,yaw)}for(const y of decks)box(0,px,y-7,y-4,pz,38,4,.55,yaw)}
      const [qx,qz]=P(t0-7,34);box(0,qx,y1-4,y1,qz,40,14,.5,yaw);{const [ox,oz]=P(t0-7,12),[px,pz]=P(t0-7,56),[rx,rz]=P(t0,50),[sx,sz]=P(t0+Lr,50);OW2.ob.push([ox,oz,px,pz,16,0,y1+2],[rx,rz,sx,sz,18,0,y1+3])}box(14,qx,y1,y1+.25,qz,40,14,1.9,yaw);
      const [rax,raz]=P(t0,48),[rbx,rbz]=P(t0+Lr,48),[pax,paz]=P(t0,53.6),[pbx,pbz]=P(t0+Lr,53.6);ramp(0,rax,raz,y1,rbx,rbz,0,12,3,.5);ramp(14,rax,raz,y1+.2,rbx,rbz,.36,11,.2,2.9);ramp(7,pax,paz,y1+3.6,pbx,pbz,3.6,1.2,3.6,.6);
      for(let t=60;t<Lr-60;t+=110){const [px,pz]=P(t0+t,48);box(0,px,0,y1*(1-t/Lr)-3,pz,4,4,.5,yaw)}}};
  xway(RINGS[1],[26,46]);xway(RINGS[2],[36]);
  yield;// ---- energon canals ----
  for(const [ax,az,bx,bz] of CAN){const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,n=Math.ceil(L/250);
    for(let q=0;q<n;q++){const f=(q+.5)/n,mx=lerp(ax,bx,f),mz=lerp(az,bz,f);if(onAv(mx,mz,0))continue;box(1,mx,0,.7,mz,64,L/n,1,Math.atan2(ux,uz));for(const e of[-1,1])box(4,mx+uz*e*33,0,2.2,mz-ux*e*33,2.4,L/n,1,Math.atan2(ux,uz))}}
  yield;// ---- pass 2: streets, decks and parcels ----
  // streets that meet lie a few millimetres apart in height (five levels, the lowest free one), so no two decks share a surface
  const SG=new Map(),lvl=(ax,az,bx,bz,w)=>{const L=Math.hypot(bx-ax,bz-az)||1,e=w/2/L,S=[ax-(bx-ax)*e,az-(bz-az)*e,bx+(bx-ax)*e,bz+(bz-az)*e,w,0],i=Math.floor((ax+bx)/800),j=Math.floor((az+bz)/800),u=new Set(),sg=(p,q,o)=>(o[2]-o[0])*(q-o[1])-(o[3]-o[1])*(p-o[0]);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const o of SG.get((i+a)*1e5+j+b)||[]){const m=(w+o[4])/2+.5;
      if(segD(S[0],S[1],o[0],o[1],o[2],o[3])<m||segD(S[2],S[3],o[0],o[1],o[2],o[3])<m||segD(o[0],o[1],S[0],S[1],S[2],S[3])<m||segD(o[2],o[3],S[0],S[1],S[2],S[3])<m||(sg(S[0],S[1],o)*sg(S[2],S[3],o)<0&&sg(o[0],o[1],S)*sg(o[2],o[3],S)<0))u.add(o[5])}
    while(u.has(S[5])&&S[5]<4)S[5]++;const k=i*1e5+j;if(!SG.has(k))SG.set(k,[]);SG.get(k).push(S);return .326+S[5]*.005};
  const street=(a,b,sw,tr,zn,key)=>{const [ax,az]=a,[bx,bz]=b,mx=(ax+bx)/2,mz=(az+bz)/2;if(cliff(ax,az)||cliff(bx,bz)||inShaft(mx,mz,0)||nearEX(mx,mz,0))return;const y=gy(mx,mz),L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az);
    let h=0;if(y<1){h=lvl(ax,az,bx,bz,sw);const e=tr*sw/2/L;OW2.rd.push([ax-(bx-ax)*e,az-(bz-az)*e,bx+(bx-ax)*e,bz+(bz-az)*e,sw,y,h,undefined,zn])}
    if(y>1){if(rnd()<.4)rnd();return}  // nothing on the plaza (the draws are kept, so the rest of the map stays as it was)
    {const e=sw/2/L,ex=(bx-ax)*e,ez=(bz-az)*e;RP.push([ax-ex,az-ez,bx+ex,bz+ez,sw,key,3,h,sw/2])}
    if(rnd()<.4)rnd()};// the lamps stand in 09d6g (the draws are kept)
  const deckCell=(D,C)=>{const E=D.E,{i,j}=C,U=D.U,V=D.V,a0=U[i],a1=U[i+1],b0=V[j],b1=V[j+1],W=D.W,yaw=D.a,sw=D.T.sw,[x,z]=W((a0+a1)/2,(b0+b1)/2);
    box(13,x,E-6,E,z,a1-a0,b1-b0,.45,yaw);
    for(const [ua,va,ub,vb,du,dv,ni,nj] of[[a0,b0,a0,b1,-1,0,i-1,j],[a1,b0,a1,b1,1,0,i+1,j],[a0,b0,a1,b0,0,-1,i,j-1],[a0,b1,a1,b1,0,1,i,j+1]]){
      const nb=D.C.get(ni*1000+nj),len=Math.hypot(ub-ua,vb-va),[px,pz]=W((ua+ub)/2-du*sw/4,(va+vb)/2-dv*sw/4),[ex,ez]=W((ua+ub)/2,(va+vb)/2);
      box(14,px,E,E+.25,pz,du?sw/2:len,du?len:sw/2,1.9,yaw);{const tr=du?sw/2:0,[qa,qb]=W(du?(ua+ub)/2-du*sw/4:ua+tr,du?va+tr:(va+vb)/2-dv*sw/4),[qc,qd]=W(du?(ua+ub)/2-du*sw/4:ub-tr,du?vb-tr:(va+vb)/2-dv*sw/4);OW2.rd.push([qa,qb,qc,qd,sw/2,E,.25])}fine(()=>box(1,ex,E-6.5,E-6,ez,du?1:len*.8,du?len*.8:1,1,yaw));
      if(nb&&nb.deck)continue;const [sx,sz]=W(ua,va),[tx,tz]=W(ub,vb);if(BR.some(B=>segD(B.ax,B.az,sx,sz,tx,tz)<16))continue;
      box(7,ex,E,E+3,ez,du?1.5:len,du?len:1.5,.6,yaw);fine(()=>box(1,ex,E+3,E+3.3,ez,du?.6:len,du?len:.6,1,yaw))}
    for(const [u,v] of[[C.u0+6,C.v0+6],[C.u1-6,C.v0+6],[C.u0+6,C.v1-6],[C.u1-6,C.v1-6]]){const [px,pz]=W(u,v);box(0,px,0,E-6,pz,8,8,.5,yaw);box(4,px,E-9,E-6,pz,12,12,.9,yaw)}
    if(C.hub||C.open){const m=Math.min(C.u1-C.u0,C.v1-C.v0);ogon(4,C.x,E+.7,E+1.1,C.z,m*.7,1);ogon(1,C.x,E+1.1,E+1.25,C.z,m*.55,1);ogon(0,C.x,E+1.1,E+1.4,C.z,m*.45,.5)}
    if(C.lift){box(0,C.x,0,E+30,C.z,24,24,.6,yaw);box(4,C.x,E+28,E+30.08,C.z,26,26,1,yaw);
      fine(()=>{for(const e of[-1,1]){const [px,pz]=W((C.u0+C.u1)/2+e*12.3,(C.v0+C.v1)/2),[qx,qz]=W((C.u0+C.u1)/2,(C.v0+C.v1)/2+e*12.3);box(1,px,4,E+26,pz,.6,4,1,yaw);box(1,qx,4,E+26,qz,4,.6,1,yaw)}})}};
  const kindOf=(t,w,d)=>t==='core'&&w>45&&d>45?'tower':t==='slab'?'slab':'bld';let nb=0;
  for(const D of DIS){yield;const T=D.T,sw=T.sw,U=D.U,V=D.V,W=D.W,E=D.E;
    for(let i=0;i<U.length;i++)for(let j=0;j<V.length-1;j++)if(D.mine(U[i],(V[j]+V[j+1])/2))street(W(U[i],V[j]),W(U[i],V[j+1]),sw,1,D.t,DIS.indexOf(D)+'u'+i);
    for(let j=0;j<V.length;j++)for(let i=0;i<U.length-1;i++)if(D.mine((U[i]+U[i+1])/2,V[j]))street(W(U[i],V[j]),W(U[i+1],V[j]),sw,-1,D.t,DIS.indexOf(D)+'v'+j);
    for(const C of D.C.values()){nb++;const {u0,u1,v0,v1,x,z}=C,bw=u1-u0,bd=v1-v0,r=Math.hypot(x-cx,z-cz),dens=clamp(1-r/CITY,0,1),hf=(.55+ow2Noise(x/900,z/900)*.9)*(.6+dens*.7),y0=gy(x,z);
      const hMin=Math.max(12,T.h[0]*hf),hMax=Math.max(hMin+12,T.h[1]*hf),zb={zone:D.t,yaw:D.a};
      // a deck that would cut into the stands round the plaza is left out (its cell is planned all the same)
      const cut=C.deck&&[0,.25,.5,.75,1].some(p=>[0,.25,.5,.75,1].some(q=>{const [px,pz]=D.W(lerp(U[C.i],U[C.i+1],p),lerp(V[C.j],V[C.j+1],q));return octR(px,pz)<SO+8}));
      if(C.deck&&!cut)deckCell(D,C);
      OW2.cells.push({x,z,a:D.a,w:bw,d:bd,y:y0,t:D.t,E:C.deck?E:0,top:!(C.hub||C.open||C.lift||C.well),lift:!!C.lift,r,cut})
      // the block itself is a raised platform clad in machine-deck modules (09d2); a deck cell has one under the deck and one on it
      if(y0<1)OW2.blk.push([x,z,D.a,bw+8,bd+8,y0]);if(C.deck&&!cut)OW2.blk.push([x,z,D.a,bw+8,bd+8,E]);if(C.lift)continue;
      if(D.t==='ind'||D.t==='hab'||D.t==='park'){lot({...zb,kind:D.t,x,z,w:bw,d:bd,base:y0,hMin,hMax});continue}
      if(!E&&rnd()<.06){lot({...zb,kind:'park',x,z,w:bw,d:bd,base:y0,hMin:0,hMax:40});continue}
      if(!E&&rnd()<.04){lot({...zb,kind:'free',x,z,w:bw,d:bd,base:y0,hMin,hMax});continue}
      // split the block into lots: one parcel each, and on a deck a second parcel under it, clear of the columns
      const Ls=[],sp=(a0,b0,a1,b1)=>{const w=a1-a0,d=b1-b0;if((w<T.lot[1]&&d<T.lot[1]&&rnd()<.6)||(w<T.lot[0]*2&&d<T.lot[0]*2)){Ls.push([a0,b0,a1,b1]);return}
        if(w>=d){const m=a0+w*rr(.35,.65);sp(a0,b0,m,b1);sp(m,b0,a1,b1)}else{const m=b0+d*rr(.35,.65);sp(a0,b0,a1,m);sp(a0,m,a1,b1)}};sp(u0,v0,u1,v1);
      for(const [a0,b0,a1,b1] of Ls){const g=T.gap*rr(.5,1),w=a1-a0-g,d=b1-b0-g;if(w<10||d<10)continue;const [lx,lz]=W((a0+a1)/2,(b0+b1)/2);
        if(C.deck){const ua=Math.max(a0+g/2,u0+14),ub=Math.min(a1-g/2,u1-14),va=Math.max(b0+g/2,v0+14),vb=Math.min(b1-g/2,v1-14);
          if(ub-ua>=10&&vb-va>=10){const [qx,qz]=W((ua+ub)/2,(va+vb)/2);lot({...zb,kind:'under',x:qx,z:qz,w:ub-ua,d:vb-va,base:0,hMin:12,hMax:E-6,cap:true}).used=cut}
          if(!C.hub&&!C.open)lot({...zb,kind:kindOf(D.t,w,d),x:lx,z:lz,w,d,base:E,hMin,hMax}).used=cut}
        else lot({...zb,kind:kindOf(D.t,w,d),x:lx,z:lz,w,d,base:y0,hMin:C.well?E+30:hMin,hMax:C.well?Math.max(hMax,E+60):hMax})}}}
  yield;yield*rnPlan(RP,MD,K);
  yield;// ---- bridges: parcels under them are capped below the deck; piers stand on parcels the bridge crosses, about every 110 m ----
  // a bridge meets the skyway where it is: level at 64 m, or on its descent from the plaza (yc, the level height, still caps what stands beneath)
  for(const B of BR){B.by=skY(B.t);const dx=B.bx-B.ax,dz=B.bz-B.az,L2=dx*dx+dz*dz;
    for(const Lt of OW2.lots){if(Lt.base>0)continue;const t=((Lt.x-B.ax)*dx+(Lt.z-B.az)*dz)/L2;if(t<-.1||t>1.1)continue;const tc=clamp(t,0,1),fx=B.ax+dx*tc,fz=B.az+dz*tc;
      if(Math.hypot(Lt.x-fx,Lt.z-fz)>Math.hypot(Lt.w,Lt.d)/2+18)continue;const yb=lerp(B.ay,B.by,tc)-4;Lt.hMax=Math.min(Lt.hMax,yb-10);Lt.cap=true;if(Lt.hMin>Lt.hMax)Lt.hMin=Lt.hMax*.6;
      const c=Math.cos(Lt.yaw),s=Math.sin(Lt.yaw),ox=fx-Lt.x,oz=fz-Lt.z;if(t>0&&t<1&&Lt.kind!=='under'&&Math.abs(ox*c-oz*s)<Lt.w/2-8&&Math.abs(ox*s+oz*c)<Lt.d/2-8)B.cand.push([t*B.L,Lt,fx,fz,yb])}
    B.cand.sort((p,q)=>p[0]-q[0]);let lp=-1e9;for(const [d,Lt,fx,fz,yb] of B.cand){if(d-lp<110||d<20||d>B.L-20||Lt.kind==='pier')continue;lp=d;Lt.kind='pier';Lt.used=true;prism(0,fx,0,yb-3,fz,10,10,.5,B.yaw);prism(4,fx,yb-3,yb,fz,20,14,.9,B.yaw)}
    const {ax,az,ay,bx,bz,by}=B,nx=dz/B.L,nz=-dx/B.L;ramp(0,ax,az,ay,bx,bz,by,24,4,.5);ramp(14,ax,az,ay+.2,bx,bz,by+.2,22,.2,.9);OW2.sl.push([ax,az,ay+.2,bx,bz,by+.2,11]);
    for(const e of[-1,1]){ramp(7,ax+nx*e*11.4,az+nz*e*11.4,ay+3.6,bx+nx*e*11.4,bz+nz*e*11.4,by+3.6,1.2,3.6,.6);fine(()=>ramp(1,ax+nx*e*10.75,az+nz*e*10.75,ay+2.73,bx+nx*e*10.75,bz+nz*e*10.75,by+2.73,.1,.14));fine(()=>ramp(1,ax+nx*e*12.1,az+nz*e*12.1,ay-2.6,bx+nx*e*12.1,bz+nz*e*12.1,by-2.6,.4,.5))}}
  yield;// ---- the frontier past the city: parcels for ruins, plants, reactors and masts on open ground, kept apart ----
  const FH=new Map(),fok=(x,z,r)=>{const i=Math.floor(x/400),j=Math.floor(z/400);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [px,pz,pr] of FH.get((i+a)*100000+j+b)||[])if(Math.hypot(px-x,pz-z)<pr+r+20)return false;
    const k=i*100000+j;if(!FH.has(k))FH.set(k,[]);FH.get(k).push([x,z,r]);return true};
  for(let n=0;n<900;n++){const r=rr(CITY+300,OW2H*1.35),a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,u=rnd(),k=u<.5?'ruin':u<.68?'plant':u<.8?'reactor':u<.9?'mast':'free';
    const w=k==='ruin'?rr(60,160):k==='plant'?rr(60,140):k==='reactor'?rr(40,80):k==='mast'?24:150,d=k==='plant'?rr(40,90):w,R=Math.hypot(w,d)/2+(k==='plant'?40:k==='reactor'?w*.6:0);
    if(Math.abs(x-cx)>OW2H-150-R||Math.abs(z-cz)>OW2H-150-R||onAv(x,z,R+20)||inShaft(x,z,R)||nearEX(x,z,R)||BR.some(B=>segD(x,z,B.ax,B.az,B.bx,B.bz)<R+20)||!fok(x,z,R))continue;
    lot({kind:k,zone:'fr',x,z,w,d,yaw:k==='plant'?rnd()*PI:0,base:0,hMin:k==='mast'?80:10,hMax:k==='mast'?rr(80,200):120})}
  // the open ground past the city: 192 m platforms on the world's 24 m grid
  for(let x=x0+96;x<x0+2*OW2H-96;x+=192)for(let z=z0+96;z<z0+2*OW2H-96;z+=192){if(octR(x,z)<CITY+150)continue;let ok=true;
    for(let a=-2;a<=2&&ok;a++)for(let b=-2;b<=2&&ok;b++){const px=x+a*45,pz=z+b*45;if(onAv(px,pz,6)||inShaft(px,pz,0)||nearEX(px,pz,0))ok=false}if(ok)OW2.blk.push([x,z,0,192,192,0])}
  // a dark shoulder over the plateau top, seen only in the narrow strips the platforms leave beside the avenue lanes
  ogon(8,cx,TOP,TOP+.2,cz,2*AP[2]-1,.9);
  // the plaza floor itself: 48 m platforms of the same ground modules, clear of the avenue lanes
  for(let x=cx-1656;x<cx+1656;x+=48)for(let z=cz-1656;z<cz+1656;z+=48){let ok=true;for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1&&ok;b++){const px=x+a*24,pz=z+b*24;if(octR(px,pz)>AP[2]-1||(Math.hypot(px-cx,pz-cz)>=690&&avLat(px,pz)<71))ok=false}if(ok)OW2.blk.push([x,z,0,48,48,TOP])}
  OW2.rh=new Map();OW2.rd.forEach(([ax,az,bx,bz],k)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/150),S=new Set();for(let t=0;t<=n;t++){const x=lerp(ax,bx,t/n),z=lerp(az,bz,t/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=(Math.floor(x/300)+a)*100000+Math.floor(z/300)+b;if(S.has(q))continue;S.add(q);if(!OW2.rh.has(q))OW2.rh.set(q,[]);OW2.rh.get(q).push(k)}}});
  // the ground the blocks and roads leave open (avenue margins, ring verges, around shafts and lifts): 24 m tiles of the same
  // modules, without kerbs, so low (0.28 m at the highest) they stay under every road and block: they may run under both, and only the
  // cells a road or block hides completely are left out
  {const t0=performance.now(),NG=Math.floor(2*OW2H/24),M=new Uint8Array(NG*NG),ci=x=>Math.floor((x-x0)/24),cj=z=>Math.floor((z-z0)/24),n0=OW2.blk.length,
    // mark the 24 m cells a ground block or a ground road hides completely (centre 17 m, half a diagonal, inside it; 12 m for a
    // block square to the grid)
    mark=(x,z,r,f)=>{for(let i=Math.max(0,ci(x-r));i<=Math.min(NG-1,ci(x+r));i++)for(let j=Math.max(0,cj(z-r));j<=Math.min(NG-1,cj(z+r));j++)if(!M[i*NG+j]&&f(x0+12+i*24,z0+12+j*24))M[i*NG+j]=1};
    for(const [bx,bz,a,w,d,y] of OW2.blk){if(y>1)continue;const c=Math.cos(a),s=Math.sin(a);mark(bx,bz,Math.hypot(w,d)/2,(x,z)=>{const dx=x-bx,dz=z-bz;const m=a?17:11.9;return Math.abs(dx*c-dz*s)<w/2-m&&Math.abs(dx*s+dz*c)<d/2-m})}
    for(const [ax,az,bx,bz,w,y] of OW2.rd){if(y>1)continue;const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/200),r=w/2-17;if(r<=0)continue;for(let k=0;k<n;k++){const sx=lerp(ax,bx,k/n),sz=lerp(az,bz,k/n),ex=lerp(ax,bx,(k+1)/n),ez=lerp(az,bz,(k+1)/n);mark((sx+ex)/2,(sz+ez)/2,L/n/2+r,(x,z)=>segD(x,z,sx,sz,ex,ez)<r)}}
    for(let i=0;i<NG;i++)for(let j=0;j<NG;j++){if(M[i*NG+j])continue;const x=x0+12+i*24,z=z0+12+j*24;if(octR(x,z)<OW2.stair[2]-12||inShaft(x,z,12)||nearEX(x,z,0))continue;M[i*NG+j]=2}
    // kept as the mask itself (2 = a sunk tile): 09d2 walks the cells around the camera
    OW2.gm=M;OW2.gN=NG;let g=0;for(const v of M)g+=v===2;OW2.gapStat=[g,Math.round(performance.now()-t0)]}
  OW2.bh=new Map();OW2.blk.forEach(([x,z,a,w,d],k)=>{const r=Math.hypot(w,d)/2;for(let i=Math.floor((x-r)/300);i<=Math.floor((x+r)/300);i++)for(let j=Math.floor((z-r)/300);j<=Math.floor((z+r)/300);j++){const q=i*100000+j;if(!OW2.bh.has(q))OW2.bh.set(q,[]);OW2.bh.get(q).push(k)}});
  yield;// ---- sub-level: the energon mine cavern under the whole deck ----
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)box(13,x0+(i+.5)*2500,-260,-240,z0+(j+.5)*2500,2500,2500,.3);
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+rr(.3,.7))*T,z=z0+(j+rr(.3,.7))*T;if(inShaft(x,z,10))continue;
    prism(0,x,-240,-20,z,16,16,.5);prism(4,x,-34,-28,z,24,24,1);prism(0,x,-240,-232,z,24,24,.45);
    if(rnd()<.35)fine(()=>{for(let q=0;q<5;q++){const s=rr(3,9);box(rnd()<.8?1:2,x+rr(-60,60),-240,-240+s,z+rr(-60,60),s*.6,s*.6,1,rnd()*PI,rr(-.4,.4))}})}
  fine(()=>{for(let k=1;k<25;k+=2){const o=x0+k*1000;for(const e of[-1.5,1.5]){strip(0,o+e,z0,o+e,z0+2*OW2H,-240,-239,.5,.4);strip(0,x0,o+e,x0+2*OW2H,o+e,-240,-239,.5,.4)}strip(1,o,z0,o,z0+2*OW2H,-239.9,-239.7,.6)}});
  yield;// ---- central plaza on the acropolis: sunburst inlay and gilded octagon lines ----
  for(let k=0;k<16;k++){const a=k*PI/8;strip(4,cx+Math.sin(a)*40,cz+Math.cos(a)*40,cx+Math.sin(a)*640,cz+Math.cos(a)*640,TOP+.7,TOP+.95,k%2?2:4)}
  for(const R of[200,420,640])for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(R===640?4:2,ax,az,bx,bz,TOP+.7,TOP+.95,R===640?6:1.6)}
  yield;// ---- landmark parcels ----
  for(const [x,z,r] of ARN)lot({kind:'arena',zone:'core',x,z,r,w:2*r+260,d:2*r+260,yaw:0,base:0,hMin:64,hMax:72});
  for(const [x,z,a] of GATES)lot({kind:'gate',zone:'core',x,z,w:190,d:26,yaw:a,base:0,hMin:188,hMax:190});
  lot({kind:'tether',zone:'core',x:TX,z:TZ,w:300,d:300,yaw:0,base:0,hMin:1500,hMax:1510});
  for(const sx of[-1,1])for(const sz of[-1,1]){const e=sx>0&&sz>0?84:0;/* beside the grand avenue, not in it */lot({kind:'obelisk',zone:'core',x:cx+sx*470+e,z:cz+sz*470-e,w:30,d:30,yaw:0,base:TOP,hMin:150,hMax:150})}
  OW2.BR=BR;yield*ow2BldPlan({octR,avLat,inShaft,nearEX,DIS});yield;
  // the plaza wall: four petals over the four ramp avenues, which pass through their gates
  OW2.pw=pwAdd(G,[0,1,2,3].map(k=>({x:cx,y:TOP+1.1,z:cz,a:k*PI/2})));
  yield;bcBuild(G);gavBuild(G);yield*twBuild(G);yield;yield*sgBuild(G);yield;yield*stBuild(G,{octR,inShaft,nearEX});yield;airBuild(G);
  OW2.stat={map:K.flush(),lots:OW2.lots.length,blocks:nb,bridges:BR.length,decks:DIS.filter(D=>D.E).length};G.visible=false;
  // the bloom pass draws everything with one override material: in three r128 an instanced mesh without per-instance colour then reuses
  // a program built for one with it and throws; a white instance colour on every instanced mesh keeps them all on the same program
  scene.traverse(o=>{if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)});
  yield;rnInit();ow2GroundInit(G);insOwn(G);yield;stillGroup(G,[OW2.sky]);OW2.built=true};
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);skyDome.visible=!on;if(on){scene.fog.color.setHex(BCN.FOG);scene.background.copy(scene.fog.color);sun.color.set(0xffc58a);sun.intensity=1.7;if(HEMI){OW2.hc=[HEMI.color.getHex(),HEMI.groundColor.getHex()];HEMI.intensity=.6;HEMI.color.set(0x7391a6);HEMI.groundColor.set(0x3b3026)}}
  else if(HEMI&&OW2.hc){HEMI.color.set(OW2.hc[0]);HEMI.groundColor.set(OW2.hc[1])}applyGfx();if(!on&&OW2W.on){OW2W.on=false;document.body.classList.remove('ow2w');$('ow2m').textContent='캐릭터'}const F=FIGHTERS[0];if(F)F.H.root.visible=!on||CB.on;if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&(G.free||CB.on)&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the body waits under the spectator (map arrow, area check); it never moves on its own (on foot it is the player again)
  if(!OW2W.on){const S=OW2.sp;P.pos.set(S.x,0,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;FIGHTERS[0].H.root.visible=false}
  // fine detail only near the camera
  const R2=(2000*GOV.far())**2,px=camera.position.x,pz=camera.position.z;for(const L of OW2.lod)L.m.visible=(L.x-px)**2+(L.z-pz)**2<R2;
  // the stands: every step near the camera, flights as slopes further out
  for(const S of OW2.stS||[]){const n=S.d(px,camera.position.y,pz)<400;S.g[0].visible=n;S.g[1].visible=!n}
  // on foot the spectator camera does not run: the sky follows the camera here
  if(OW2W.on&&OW2.sky){OW2.sky.position.copy(camera.position);OW2.sky.scale.setScalar(camera.far*.9/4000)}ow2GroundTick();ow2BldTick();pwTick(OW2.pw);bcTick();gavTick();twTick();sgTick();airTick();wetTick();stTick()}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt,S=OW2.sp,B=null){let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  if(B){S.x=clamp(S.x,B[0],B[1]);S.z=clamp(S.z,B[2],B[3]);S.y=clamp(S.y,1,1800)}else{const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,-236,1800)}
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}if(OW2.sky){OW2.sky.position.copy(camera.position);OW2.sky.scale.setScalar(camera.far*.9/4000)}if(B)skyDome.position.copy(camera.position)/* map 1 */}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud,body.m1s.playing #ow2ud{display:flex}body.m1s #pad{display:none!important}body.ow2:not(.ow2w) #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){if(OW2W.on)ow2Walk(false);G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;camYaw=camYawV=PI/4;camPitch=camPitchV=-.2;OW2.sp={x:OW2X+960,y:405,z:OW2Z+960}/* between two petals, looking at the beacon */}
