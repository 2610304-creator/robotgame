// ---------- open world 2: a vertical machine megacity, 25 km square, scaled to the 6 m robot ----------
// The map and the buildings are separate layers:
//  - the map (this file) lays out the ground and everything that carries traffic, and plans the parcels: the deck plane over an
//    energon mine cavern and its shafts; the raised acropolis (120 m) with the central plaza; eight grand avenues and four octagonal
//    ring boulevards; Voronoi districts, each with its own street orientation, street width and block size; platform districts lifted
//    on columns to 64 m or 96 m with a lower city underneath, light wells, lifts and a bridge across to the nearest skyway; a double-deck
//    ring expressway (34/50 m) and a second ring (36 m) with off-ramps; skyways on four avenues that climb to the acropolis; canals.
//    Parcels go to OW2.lots with position, size, base height, height range, kind and district.
//  - the map holds no buildings: the structures (09e) are exhibits in the showroom (map 1); the parcels stay empty for them.
// Scale: storeys of 12 m and lanes of about 5 m: streets 12-30 m, avenues 90 m, expressway decks 28 m, bridges 24 m.
// Fine detail (window bands, lamps, signs, roof plant) is drawn only near the camera. The player flies as a free spectator camera.
const OW2X=100000,OW2Z=0,OW2H=12500,OW2E=8690;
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
      I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=!GL(m);/* three never culls instanced meshes by itself */geo.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());I.frustumCulled=true;if(l){I.visible=false;OW2.lod.push({m:I,x:mx,z:mz})}if(!flat)occPiece(I,A,!!l);I.position.set(ox,0,oz);G.add(I)}if(!flat)B[l].clear()}return ni};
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
  const RINGS=[2200,4800,7800,11000],AV=8,TOP=360,AP0=[1780,1720,1660],CITY=8580,SKY=64;
  // the stands' rows round the plaza (distance out from the plateau edge, height, material): a person's stair at the robot's scale,
  // 0.6 m rise and 1 m tread, and a 4.8 m landing every fifteen steps. The plateau top (AP) and the stands both sit inside the
  // footprint the city plan leaves for them (AP0 and SO, which every street, block, deck and parcel is planned round)
  const RS=.6,SB=[];{let d=0;const band=(w,h,m)=>{SB.push([d,d+w,h,m]);d+=w};for(let t=1;t<600;t++){const h=TOP-TOP*t/600;band(1,h,7);if(t%15===0){band(2.4,h,13);band(1.2,h,4);band(1.2,h,13)}}}
  const SO=AP0[2]+417.6,AP=(a=>[a+120,a+60,a])(770.6);OW2.oct.AP=AP;
  // the skyway profile (the skyways are built further down; the stands follow it under their decks)
  const skR=[[AP[2],TOP],[3300,SKY],[OW2E+4400,SKY],[OW2E+4401,SKY]],skY=r=>{for(let q=0;q<3;q++){const [r0,y0]=skR[q],[r1,y1]=skR[q+1];if(r<=r1)return lerp(y0,y1,(r-r0)/(r1-r0))}return 0};
  const octR=(x,z)=>{const a=Math.abs(x-cx),b=Math.abs(z-cz);return Math.max(a,b,(a+b)/Math.SQRT2)},octP=(R,i)=>{const a=PI/8+i*PI/4,r=R/Math.cos(PI/8);return [cx+Math.sin(a)*r,cz+Math.cos(a)*r]};
  const gy=(x,z)=>octR(x,z)<AP0[2]?TOP:0,cliff=(x,z,m=0)=>{const o=octR(x,z);return o>AP0[2]-90-m&&o<AP0[0]+110+m};
  const avLat=(x,z)=>{const dx=x-cx,dz=z-cz;let b=1e9;for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a);if(dx*ux+dz*uz>0)b=Math.min(b,Math.abs(dx*uz-dz*ux))}return b};
  const onAv=(x,z,m)=>{if(Math.hypot(x-cx,z-cz)<700+m||avLat(x,z)<70+m)return true;const o=octR(x,z);for(const R of RINGS)if(Math.abs(o-R)<55+m)return true;return false};
  const T=500,NT=2*OW2H/T,shaft=new Set();
  while(shaft.size<16){const i=Math.floor(rr(2,NT-2)),j=Math.floor(rr(2,NT-2)),x=x0+(i+.5)*T,z=z0+(j+.5)*T;if(octR(x,z)>3600&&!onAv(x,z,260))shaft.add(i*NT+j)}
  const E8=OW2E,sOut=new Set();for(const k of shaft){/* shafts outside the sea wall or under it stay closed */const i=Math.floor(k/NT),j=k%NT,x=x0+(i+.5)*T,z=z0+(j+.5)*T;if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([a,b])=>octR(x+a*T/2,z+b*T/2)>E8-20))sOut.add(k)}
  OW2.shC=[];for(const k of sOut){shaft.delete(k);const x=x0+(Math.floor(k/NT)+.5)*T,z=z0+(k%NT+.5)*T;if(octR(x,z)<E8+T)OW2.shC.push([x,z])}
  const inShaft=(x,z,m)=>{const i=Math.floor((x-x0)/T),j=Math.floor((z-z0)/T);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=(i+a)*NT+(j+b);if(!shaft.has(k))continue;const sx=x0+(i+a+.5)*T,sz=z0+(j+b+.5)*T;if(Math.abs(x-sx)<T/2+m&&Math.abs(z-sz)<T/2+m)return true}return false};
  // landmark sites and the energon canals keep their ground clear
  const EX=[],CAN=[],nearX0=(x,z,m)=>EX.some(e=>Math.hypot(e.x-x,e.z-z)<e.r+m),nearEX=(x,z,m)=>nearX0(x,z,m)||CAN.some(([ax,az,bx,bz])=>segD(x,z,ax,az,bx,bz)<37+m);
  const ARN=[[cx+Math.sin(2.0)*5600,cz+Math.cos(2.0)*5600,120],[cx+Math.sin(5.1)*3600,cz+Math.cos(5.1)*3600,95]];for(const [x,z,r] of ARN)EX.push({x,z,r:r+140});
  const GATES=[];for(const k of[0,2,4,6]){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),px=cx+ux*3400,pz=cz+uz*3400;GATES.push([px,pz,a]);for(const e of[-1,1])EX.push({x:px+uz*e*78,z:pz-ux*e*78,r:40})}
  const TX=cx+9800,TZ=cz-6200;EX.push({x:TX,z:TZ,r:260});
  yield;// ---- the street plan (V361): one net for the whole city, as in Barcelona or Karlsruhe. Eight wedges of 45 degrees, each round its avenue;
  // in a wedge every street runs along the avenue (lines U, u across it) or along the rings (lines VL, v = distance from the centre), so all
  // roads meet at right angles; the streets along the rings bend at the border of two wedges (the seam) and go round the whole city.
  // Every second line is a main street (30 m), those between 20 m; one line is a canal (VR 2, 76 m with its walls) that rings the old town, and
  // every street crosses it. Blocks lie between the kerbs; at a seam two halves make one bent block.
  // Districts (nearest seed) only say what is built; plants, housing estates and parks take four blocks in one. ----
  const DT={core:{lot:[50,100],h:[90,420],gap:10},mid:{lot:[32,82],h:[24,144],gap:4},old:{lot:[20,40],h:[12,48],gap:0},slab:{lot:[24,60],h:[48,216],gap:6},
    ind:{big:1,h:[12,110]},hab:{big:1,h:[60,220]},park:{big:1,h:[0,40]}};
  OW2.cells=[];OW2.ob=[];OW2.svc=[];OW2.CAN=CAN;const T8=Math.SQRT2-1,seam=v=>v*T8,SF=AP[2]+SB[SB.length-1][1];
  const VL=[],SV=[],VR=[],addV=(v,w,r)=>{VL.push(v);SV.push(w);VR.push(r)},rows=(a,b,n,can)=>{let w=0;for(let q=1;q<n;q++)w+=q%2?20:q===can?76:30;const d=(b-a-w)/n;let v=a;for(let q=1;q<n;q++){const e=q%2?20:q===can?76:30;v+=d;addV(v+e/2+(q%2?rr(-9,9):VL.length===10?32:0),e,q===can?2:0);/* line 10 clears the foot of the grand avenues' ramps */v+=e}};
  addV(SF+40,30,0);rows(SF+55,2165,4);addV(2200,70,1);rows(2235,4765,14,8);addV(4800,70,1);rows(4835,7765,16);addV(7800,70,1);rows(7835,8545,4);addV(8560,30,0);
  {const v=VL[VR.indexOf(2)];for(let i=0;i<8;i++)CAN.push([...octP(v,i),...octP(v,i+1)])}
  const WG=[];for(let k=0;k<AV;k++){const a=k*PI/4,c=Math.cos(a),s=Math.sin(a),side=()=>{const L=[];let p=45;for(let q=1;p<3700;q++){const w=q%2?20:30;p+=rr(205,262);L.push([p+w/2,w]);p+=w}return L},N=side(),P=side();
    WG.push({k,a,U:[...N.map(o=>-o[0]).reverse(),0,...P.map(o=>o[0])],SU:[...N.map(o=>o[1]).reverse(),90,...P.map(o=>o[1])],c0:N.length,W:(u,v)=>[cx+u*c+v*s,cz-u*s+v*c],I:(x,z)=>{const dx=x-cx,dz=z-cz;return[dx*c-dz*s,dx*s+dz*c]}})}
  const wedge=(x,z)=>((Math.round(Math.atan2(x-cx,z-cz)/(PI/4))%8)+8)%8;
  const SD=[{x:cx,z:cz,t:'core',E:0}];for(let n=0;n<6000&&SD.length<46;n++){const r=Math.sqrt(rnd())*CITY,a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(SD.some(d=>Math.hypot(d.x-x,d.z-z)<1150))continue;
    const t=r<3000?pick(['core','core','slab','mid']):r<6000?pick(['mid','mid','slab','old','hab','old','ind']):pick(['ind','ind','hab','mid','park','old','mid']);
    // some districts in the middle rings are platforms: a deck on columns with a lower city under it (only beside a skyway, which a bridge joins)
    SD.push({x,z,t,E:r>2600&&r<7200&&!DT[t].big&&rnd()<.5?SKY:0})}
  const owner=(x,z)=>{if(octR(x,z)<2235)return 0;let b=0,bd=1e18;for(let k=0;k<SD.length;k++){const d=(SD[k].x-x)**2+(SD[k].z-z)**2;if(d<bd){bd=d;b=k}}return b};
  const DM=new Map(),DIS=[],dist=(k,o)=>{const q=k*100+o;let D=DM.get(q);if(!D){const g=WG[k];D={k,o,t:SD[o].t,T:DT[SD[o].t],a:g.a,x:cx,z:cz,E:k%2?SD[o].E:0,U:g.U,SU:g.SU,V:VL,SV,W:g.W,I:g.I,C:new Map()};DM.set(q,D);DIS.push(D)}return D};
  // the blocks. bad ground (shafts, canals, landmarks) cuts one down to the largest rectangle left
  const bad=(x,z)=>inShaft(x,z,9)||nearX0(x,z,8),INS=w=>w===90?25:w===70?20:w===76?10:w?4:2,
    fit=(g,a,b,c,d)=>{const n=Math.max(2,Math.round((b-a)/15)),m=Math.max(2,Math.round((d-c)/15)),B=[];let any=false;for(let i=0;i<n;i++){B.push([]);for(let j=0;j<m;j++){let q=false;for(const e of[0,1])for(const f of[0,1]){const [x,z]=g.W(lerp(a,b,(i+e)/n),lerp(c,d,(j+f)/m));if(bad(x,z))q=true}B[i].push(q);any=any||q}}
      if(!any)return[a,b,c,d];let S=0,R=null;for(let j0=0;j0<m;j0++){const ok=B.map(()=>true);for(let j1=j0;j1<m;j1++){let r=0;for(let i=0;i<=n;i++){if(i<n)ok[i]=ok[i]&&!B[i][j1];if(i<n&&ok[i]){r++;const w=r*(b-a)/n,h=(j1-j0+1)*(d-c)/m;if(w>=52&&h>=52&&w*h>S){S=w*h;R=[lerp(a,b,(i-r+1)/n),lerp(a,b,(i+1)/n),lerp(c,d,j0/m),lerp(c,d,(j1+1)/m)]}}else r=0}}}return R};
  const ex=(g,l,j)=>l===g.c0||Math.abs(g.U[l])+g.SU[l]/2+45<=seam(VL[j]+SV[j]/2);// does line l run through row j?
  for(const g of WG){yield;const F=g.F=new Map(),n=VL.length-1,NU=g.U.length-1,at=(i,j)=>F.get(i*1000+j);
    const cell=(i,i1,j,j1,D)=>{const pos=i>=g.c0,e=ex(g,pos?i1:i,j),v0=VL[j]+SV[j]/2,v1=VL[j1]-SV[j1]/2,sm=e?0:pos?1:-1;let P=[g.U[i]+g.SU[i]/2,g.U[i1]-g.SU[i1]/2,v0,v1],sd=[g.SU[i],g.SU[i1],SV[j],SV[j1]];
        if(sm>0)P[1]=seam(v1);if(sm<0)P[0]=-seam(v1);if(sm)sd[sm>0?1:0]=-1;let R=fit(g,...P),s1=sm;if(!R)return null;
        if(R.some((q,m)=>Math.abs(q-P[m])>.1)&&sm){const Q=P.slice();Q[sm>0?1:0]=sm*seam(v0);sd[sm>0?1:0]=0;P=Q;R=Math.abs(Q[1]-Q[0])>=52?fit(g,...Q):null;s1=0;if(!R)return null}
        sd=sd.map((w,m)=>Math.abs(R[m]-P[m])>.1?0:w);const q=s1?seam(v0):0,u0=s1<0?-q+3:R[0]+INS(sd[0]),u1=s1>0?q-3:R[1]-INS(sd[1]),a0=R[2]+INS(sd[2]),a1=R[3]-INS(sd[3]);const [x,z]=g.W((u0+u1)/2,(a0+a1)/2);
        return{i,j,i1,j1,k:g.k,P:R,sd,seam:s1,u0,u1,v0:a0,v1:a1,x,z,D,t:D.t,full:sd.every(w=>w),deck:false,well:false}};
    const sup=(q,J)=>{const pos=q>=0,c=pos?q*2:-q*2-2,i=pos?g.c0+c:g.c0-2-c;return i<0||i+2>NU?null:[i,i+2,J*2,J*2+2]};
    for(let J=0;J*2<n;J++)for(let q=-Math.ceil(NU/4);q<=NU/4;q++){const S=sup(q,J);if(!S)continue;const [i0,i1,j0,j1]=S,mu=(g.U[i0]+g.U[i1])/2,mv=(VL[j0]+VL[j1])/2,[x,z]=g.W(clamp(mu,-seam(mv),seam(mv)),mv),D=dist(g.k,owner(x,z)),far=mu>0?i1:i0;
      if(D.T.big&&ex(g,far,j0)&&ex(g,far,j1-1)){const C=cell(i0,i1,j0,j1,D);if(C){C.big=true;if(C.t==='park'&&ow2Hash(i0*7+g.k,j0+3)>.4)C.t='hab';/* a park, not a dark plain */for(const i of[i0,i0+1])for(const j of[j0,j0+1])F.set(i*1000+j,C);D.C.set(i0*1000+j0,C);continue}}
      for(const i of[i0,i0+1])for(const j of[j0,j0+1]){if(!ex(g,mu>0?i:i+1,j))continue;const C=cell(i,i+1,j,j+1,D);if(!C)continue;F.set(i*1000+j,C);D.C.set(i*1000+j,C);
        if(D.E&&C.full&&!C.seam&&![90,76,70].some(w=>C.sd.includes(w)))C.deck=rnd()>.14,C.well=!C.deck;else if(!D.T.big&&j>3&&rnd()<.05)C.t='park'}}}
  // platforms: a hub plaza in the middle, two lift cores, a few open plazas; too small a platform stays on the ground
  DIS.forEach(D=>{if(!D.E)return;const DC=[...D.C.values()].filter(C=>C.deck);if(DC.length<6){D.E=0;for(const C of D.C.values())C.deck=C.well=false;return}
    const mx=DC.reduce((q,C)=>q+C.x,0)/DC.length,mz=DC.reduce((q,C)=>q+C.z,0)/DC.length;let H=DC[0],bd=1e18;for(const C of DC){const d=(C.x-mx)**2+(C.z-mz)**2;if(d<bd){bd=d;H=C}}H.hub=true;D.hub=H;
    const rest=DC.filter(C=>C!==H);for(let k=0;k<2&&rest.length;k++)rest.splice(Math.floor(rnd()*rest.length),1)[0].lift=true;for(const C of rest)if(rnd()<.08)C.open=true});
  // bridges: from a platform along a main street, high over it, square into the side of the skyway
  const BR=[];for(const D of DIS){if(!D.E)continue;const g=WG[D.k],opt=[];for(let j=2;j<VL.length-1;j+=2){if(VR[j]||VL[j]<3400||VL[j]>9600)continue;for(const s of[-1,1]){let l=-1;for(const C of D.C.values())if(C.deck&&C.j===j&&(D.C.get(C.i*1000+j-1)||{}).deck&&(s>0)===(g.U[C.i]>=0)){/* the platform on both sides of the street */const q=s>0?C.i:C.i+1;if(l<0||Math.abs(g.U[q])<Math.abs(g.U[l]))l=q}
        if(l<0)continue;const u=Math.abs(g.U[l]);let ok=u-17<1500;for(let p=20;p<u&&ok;p+=20){const [x,z]=g.W(s*p,VL[j]);if(inShaft(x,z,24)||nearX0(x,z,24))ok=false}for(const E of DIS)if(E.k===D.k&&E.E)for(const C of E.C.values())if(C.deck&&(C.j===j||C.j===j-1)&&Math.min(Math.abs(g.U[C.i]),Math.abs(g.U[C.i+1]))<u-1&&(s>0)===(g.U[C.i]>=0))ok=false;
        if(ok)opt.push([Math.abs(VL[j]-(D.hub.v0+D.hub.v1)/2)+u*.3,j,s,l,u])}}
    D.nb=opt.length;opt.sort((a,b)=>a[0]-b[0]);const o=opt.find(o=>!BR.some(B=>B.k===D.k&&B.s===o[2]&&Math.abs(B.t-VL[o[1]])<60));if(!o)continue;const [,j,s,l,u]=o,[ax,az]=g.W(s*u,VL[j]),[bx,bz]=g.W(s*17,VL[j]);
    BR.push({ax,az,ay:D.E,bx,bz,by:SKY,yc:SKY,t:VL[j],L:u-17,yaw:Math.atan2(bx-ax,bz-az),k:D.k,j,s,l,u,D})}
  // the street pieces between the nodes; those nothing is built along and those that would end nowhere are taken out again
  const SE=[];{const ND=new Map(),deg=(n,d)=>ND.set(n,(ND.get(n)||0)+d);for(const g of WG){const {F,U,SU,k}=g,at=(i,j)=>F.get(i*1000+j),nd=(i,j)=>k+'|'+i+'|'+j,cat=(c,j)=>{/* the block there; one at a seam reaches past lines that end before it */for(let q=c;Math.abs(q-c)<4;q+=c>=g.c0?-1:1){const C=at(q,j);if(C)return q===c||C.seam?C:undefined}},clr=(a,b,w)=>{const [ax,az]=g.W(...a),[bx,bz]=g.W(...b),n=Math.ceil(Math.hypot(bx-ax,bz-az)/20);for(let q=0;q<=n;q++){const x=lerp(ax,bx,q/n),z=lerp(az,bz,q/n);if(inShaft(x,z,w/2+4)||nearX0(x,z,w/2))return false}return true};
      const add=(o,a,b,w)=>{if(clr(a,b,w)){o.a=a;o.b=b;o.w=w;o.g=g;SE.push(o)}};
      for(let j=0;j<VL.length-1;j++)for(let i=0;i<U.length;i++){if(i===g.c0||!ex(g,i,j))continue;const A=at(i-1,j),B=at(i,j);if(!A&&!B||A===B)continue;add({l:'u',i,j,n0:nd(i,j),n1:nd(i,j+1),t:(A||B).D.t},[U[i],VL[j]],[U[i],VL[j+1]],SU[i])}
      for(let j=0;j<VL.length;j++){if(VR[j])continue;const X=U.map((u,i)=>[u,nd(i,j),i]).filter(([u,,i])=>i===g.c0||Math.abs(u)+SU[i]/2+5<seam(VL[j])),e=seam(VL[j]);X.unshift([-e,'S|'+(k+7)%8+'|'+j,-1]);X.push([e,'S|'+k+'|'+j,-2]);
        for(let q=0;q<X.length-1;q++){const mid=(X[q][0]+X[q+1][0])/2;let c=0;while(c<U.length-1&&U[c+1]<mid)c++;const A=cat(c,j-1),B=cat(c,j);if(!A&&!B||A===B)continue;add({l:'v',i:q,j,n0:X[q][1],n1:X[q+1][1],t:(B||A).D.t,s0:X[q][2]===-1,s1:X[q+1][2]===-2},[X[q][0],VL[j]],[X[q+1][0],VL[j]],SV[j])}}}
    // nodes on an avenue or a ring always lead somewhere
    const fix=n=>{const [k,i,j]=n.split('|');return k!=='S'&&(+i===WG[+k].c0||VR[+j]===1)};for(const e of SE){deg(e.n0,1);deg(e.n1,1)}
    for(let go=true;go;){go=false;for(const e of SE)if(!e.off&&[e.n0,e.n1].some(n=>ND.get(n)<2&&!fix(n))){e.off=true;deg(e.n0,-1);deg(e.n1,-1);go=true}}}
  OW2.edgeC=[];yield;// ---- ground plane: the deck slab, open over the shafts; stepped shaft walls and a lift tower in each shaft ----
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+.5)*T,z=z0+(j+.5)*T;
    {const cs=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>octR(x+a*T/2,z+b*T/2)),mn=Math.min(...cs),mx=Math.max(...cs);if(mx>E8&&(mn>E8||!shaft.has(i*NT+j)||sOut.has(i*NT+j))){if(octR(clamp(cx,x-T/2,x+T/2),clamp(cz,z-T/2,z+T/2))<E8||mn<E8)OW2.edgeC.push([x,z]);continue}}
    if(!shaft.has(i*NT+j)||sOut.has(i*NT+j)){box(8,x,-20,0,z,T,T,.42+ow2Hash(i,j)*.08);continue}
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
    let MB,LO=0;const FS=stepMat(OW2.MAT[7]),q=(m,P,n)=>{const o=MB[m]||(MB[m]=[]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]],
        c=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],f=c[0]*n[0]+c[1]*n[1]+c[2]*n[2]<0;const T=f?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const k of T)o.push(...P[k],...n)};
    // bands of one strip (flat rows, or sloped flights from h to h2): risers between them, the last one down to the ground
    const strip=(B,Pt,nr)=>{B.forEach((c,i)=>{const [d0,d1,h,m]=c,h2=hE(c);let n=[0,1,0];if(h2!==h){const r=nr(d0),k=(h-h2)/(d1-d0),l=Math.hypot(k,1);n=[r[0]*k/l,1/l,r[2]*k/l]}
        q(m,[Pt(d0,0,h),Pt(d0,1,h),Pt(d1,1,h2),Pt(d1,0,h2)],n);
        const hp=i?hE(B[i-1]):h;if(hp!==h){const r=nr(d0),s=hp>h?1:-1,lo=Math.min(h,hp),hi=Math.max(h,hp);q(7,[Pt(d0,0,lo),Pt(d0,1,lo),Pt(d0,1,hi),Pt(d0,0,hi)],[r[0]*s,0,r[2]*s])}});
      const n=nr(D),h=hE(B[B.length-1]);q(7,[Pt(D,0,0),Pt(D,1,0),Pt(D,1,h),Pt(D,0,h)],n)};
    const mesh=()=>{const grp=new THREE.Group();for(const m in MB){const A=new Float32Array(MB[m]),n=A.length/6,pos=new Float32Array(n*3),nor=new Float32Array(n*3);for(let v=0;v<n;v++){pos[v*3]=MB[m][v*6]-cx;pos[v*3+1]=A[v*6+1];pos[v*3+2]=MB[m][v*6+2]-cz;nor.set(A.subarray(v*6+3,v*6+6),v*3)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.computeBoundingSphere();
      const I=new THREE.InstancedMesh(g,LO&&m==7?FS:OW2.MAT[m],1);I.setMatrixAt(0,new THREE.Matrix4());I.setColorAt(0,new THREE.Color().setScalar(m==7?.15:m==12?.5:m==4?1:.8));I.receiveShadow=true;I.frustumCulled=true;I.position.set(cx,0,cz);grp.add(I)}G.add(grp);return grp};
    for(let i=0;i<8;i++){const fa=i*PI/4,ux=Math.sin(fa),uz=Math.cos(fa),W=(l,u,y)=>[cx+ux*l+uz*u,y,cz+uz*l-ux*u],N=[ux,0,uz],Tn=[uz,0,-ux],
        cw=i%2?18:48,hb=i%2?(e=>skY(a+e)-5.3):(e=>TOP-2.3-e*TOP/(3300-a)),CB=SB.map(([d0,d1,h,m])=>[d0,d1,Math.min(h,hb(d1)),m]),V=W(a,L0/2,0),NC=10,S=[];
      for(let lod=0;lod<2;lod++){MB={};LO=lod;const sb=lod?far(SB):SB,cb=lod?far(CB):CB;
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
  // a pier's place, moved into the row of blocks it stands in, off the crossing streets
  const clrV=(r,h)=>{for(let j=0;j<VL.length-1;j++){const a=VL[j]-SV[j]/2,b=VL[j+1]-SV[j+1]/2;if(r>=a&&r<b)return clamp(r,VL[j]+SV[j]/2+h,b-h)}return r},clrU=(g,u,h)=>{for(let i=0;i<g.U.length-1;i++){const a=g.U[i]-g.SU[i]/2,b=g.U[i+1]-g.SU[i+1]/2;if(u>=a&&u<b)return clamp(u,g.U[i]+g.SU[i]/2+h,b-h)}return u};
  for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),r1=E8-50,rF=OW2H*(k%2?1.35:1),R0=AP[2],R1=3300,P=r=>[cx+ux*r,cz+uz*r];
    const lane=(ra,rb,y)=>{const kb=(x0,z0,x1,z1,h,w,t)=>y>1?strip(14,x0,z0,x1,z1,y+.3,y+h,w,t):MD.push([x0,z0,x1,z1,.3,h,w,w>2,'g'+k]);const [ax,az]=P(ra),[bx,bz]=P(rb);OW2.rd.push([ax,az,...(y>1?[bx,bz]:P(rF)),140,y,.35,90]);/* the plan keeps the full length, so that the lamps stand where they stood; drawn it ends at the quay square */if(y>1)strip(14,ax,az,bx,bz,y,y+.35,90,.9);else RP.push([ax,az,bx,bz,90,'g'+k,4,.35,0]);kb(ax,az,bx,bz,.62,3,5.9);for(const e of[-1,1]){if(y>1)kb(ax+uz*e*44,az-ux*e*44,bx+uz*e*44,bz-ux*e*44,.6,1,5.8);}};
    lane(700,R0,TOP);if(k%2){lane(OW2.stair[2]-2,r1,0);continue}lane(R1,r1,0);OW2.sl.push([...P(R0),TOP+.35,...P(R1),.35,45]);
    const RT=TOP,HM=(TOP+.7)/2-2.07,L=Math.hypot(R1-R0,RT),tl=Math.atan2(RT,R1-R0),[mx,mz]=P((R0+R1)/2);/* its surface runs from the plateau's avenue to the one below, no lip at either end */box(14,mx,HM-2,HM+2.05,mz,90,L,.9,a+PI,-tl);
    for(const e of[-1,1]){const ex=mx+uz*e*46,ez=mz-ux*e*46;box(0,ex,HM+2,HM+5.6,ez,2,L,.6,a+PI,-tl);box(2,ex+uz*e*1.2,HM,HM+.8,ez-ux*e*1.2,.4,L,1,a+PI,-tl)}
    for(let q=R0+150;q<R1;q+=160){const r=clrV(q,14),[px,pz]=P(r),h=TOP*(R1-r)/(R1-R0)-3;prism(0,px,0,h,pz,50,12,.55,a);prism(4,px,h-1.5,h+.08,pz,54,14,1,a)}}
  for(const R of RINGS)for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);OW2.rd.push([ax,az,bx,bz,110,0,i%2?.32:.3,70]);// drawn over the streets (its shader knows what crosses it) and 14.5 m past the bend, where 09d6h turns the pattern
    if(R<OW2E){/* the outermost ring is only in the plan */const L=Math.hypot(bx-ax,bz-az),e=35*RN_T8,ux=(bx-ax)/L,uz=(bz-az)/L;RP.push([ax-ux*e,az-uz*e,bx+ux*e,bz+uz*e,70,'r'+R,4,i%2?.36:.355,e,true]);MD.push([ax,az,bx,bz,.28,i%2?.62:.66,2,true,'r'+R]);}}
  yield;// ---- skyways: from the plateau edge down to 64 m, level across the city, down to the ground past it; piers clear of the expressways
  // (over the stands they rise through the rows, as the avenue ramps' do) ----
  for(let k=1;k<AV;k+=2){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),P=r=>[cx+ux*r,cz+uz*r],W=34;
    /* k=1: the grand avenue (09d6d) takes the first stretch */for(let q=k===1?1:0;q<2;q++){const [r0,y0]=skR[q],[r1,y1]=skR[q+1],[ax,az]=P(r0),[bx,bz]=P(r1);ramp(0,ax,az,y0,bx,bz,y1,W,5,.55);ramp(14,ax,az,y0+.2,bx,bz,y1+.2,W-4,.2,.9);OW2.sl.push([ax,az,y0+.2,bx,bz,y1+.2,W/2-2]);if(y0===y1)OW2.rd.push([ax,az,bx,bz,W-4,y0+.2,0]);
      const GP=y0===y1?BR.filter(B=>B.k===k):[];for(const e of[-1,1]){const ox=uz*e,oz=-ux*e,cutS=[r0];for(const B of GP.filter(B=>B.s===e).sort((p,q)=>p.t-q.t))cutS.push(B.t-12,B.t+12);cutS.push(r1);for(let m=0;m<cutS.length;m+=2){const Y=r=>lerp(y0,y1,(r-r0)/(r1-r0)),[ax,az]=P(cutS[m]),[bx,bz]=P(cutS[m+1]),y0_=Y(cutS[m]),y1_=Y(cutS[m+1]);ramp(7,ax+ox*(W/2-.6),az+oz*(W/2-.6),y0_+3.6,bx+ox*(W/2-.6),bz+oz*(W/2-.6),y1_+3.6,1.2,3.6,.6);fine(()=>ramp(1,ax+ox*(W/2-1.25),az+oz*(W/2-1.25),y0_+2.32,bx+ox*(W/2-1.25),bz+oz*(W/2-1.25),y1_+2.32,.1,.14));fine(()=>ramp(1,ax+ox*(W/2+.2),az+oz*(W/2+.2),y0_-2.2,bx+ox*(W/2+.2),bz+oz*(W/2+.2),y1_-2.2,.5,.8))}}}
    for(let q=940;q<OW2E+4300;q+=240){let r=clrV(q,12);/* clear of the main stations over the ring crossing (09d6k) */if(Math.abs(r-2200)<84)r=r<2200?2116:2284;const y=skY(r);if(y<12||Math.abs(r-OW2E)<51||(k===1&&r<3320)||Math.abs(r-RINGS[1])<50||Math.abs(r-RINGS[2])<50)continue;const [px,pz]=P(r);if(nearEX(px,pz,10))continue;
      box(0,px,0,y-12,pz,2.9,14,.5,a);box(0,px,0,1.3,pz,3.6,17,.42,a);prism(0,px,y-12,y-5,pz,W*.85,14,.55,a);prism(4,px,y-13,y-12,pz,5,16,1,a)}}
  yield;// ---- ring expressways over the second (double deck, 34 m and 50 m: a robot on the roof of the air train passes below) and third ring (36 m): portal bents outside the decks, an off-ramp per side;
  // barriers and parapets 3.6 m high and sign gantries 18 m (under an upper deck as high as it leaves room): a person's 1.1 m and 5.5 m at the robot's scale ----
  const SL2=[];// raised roads added after the plan: nothing is planned round them, a walker stands on them
  const xway=(R,decks)=>{const yt=decks[decks.length-1],y1=decks[0],Lr=y1/.08;for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1),L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,yaw=Math.atan2(ux,uz);
      let nx=uz,nz=-ux;if(nx*((ax+bx)/2-cx)+nz*((az+bz)/2-cz)<0){nx=-nx;nz=-nz}const g=WG[(i+1)%8],Ur=g.U.map((u,q)=>u-g.SU[q]/2-16+L/2).filter(t=>t-Lr>60&&t<L/2-70).sort((p,q)=>Math.abs(p-Lr-L*.15)-Math.abs(q-Lr-L*.15)),t0=(Ur[0]||L*.15+Lr)-Lr,P=(t,l)=>[ax+ux*t+nx*l,az+uz*t+nz*l];
      // V368: every line of a deck runs to its own mitre at the bends (E: how far past the corner, at the distance l outside the middle), the pattern
      // of the road bends with it (09d6h); an exit lane leaves the lower deck over XL metres, sheds it at the nose (tn) and goes on as the ramp
      const E=l=>l*T8,XL=90,W2=6.7,l0=7.15,k0=(27-l0)/XL,sw=Math.hypot(1,k0),tn=t0-XL+(13.4-l0+6.2*sw)/k0,lx_=t=>l0+(t-t0+XL)*k0,PP=(m,ta,la,tb,lb,y0,y1,w,tone)=>{const [px,pz]=P(ta,la),[qx,qz]=P(tb,lb);strip(m,px,pz,qx,qz,y0,y1,w,tone)};
      OW2.ob.push([ax,az,bx,bz,40,0,yt+2]);{const [px,pz]=P(-5.6,6.6),[qx,qz]=P(.5,6.6);for(const y of decks)SL2.push([px,pz,y+.2,qx,qz,y+.2,6.8])}
      const Q=[];
      // portals: every 140 m, one on each corner, one on either side of the avenue and of the exit
      {const by=(y,low)=>y===y1?[y-7,y-4]:[y-3.9,y-.3]/* over a lower road the beam lies within the slab: full headroom for Slabshot */,beam=(t,l,yw,low)=>{const [px,pz]=P(t,0);for(const y of decks){const [b0,b1]=by(y,low);box(0,px,b0,b1,pz,l,4,.55,yw)}},leg=(t,l,yw)=>{const [qx,qz]=P(t,l);box(0,qx,0,yt,qz,3,6,.5,yw);box(0,qx,0,1.3,qz,4.2,8.4,.42,yw)};
        const ox=(ax-cx)/Math.hypot(ax-cx,az-cz),oz=(az-cz)/Math.hypot(ax-cx,az-cz),yc=Math.atan2(-oz,ox),lc=17/Math.cos(PI/8);for(const y of decks){const [b0,b1]=by(y);box(0,ax,b0,b1,az,2*lc+4,4,.55,yc)}for(const e of[-1,1]){const qx=ax+ox*lc*e,qz=az+oz*lc*e;box(0,qx,0,yt,qz,3,6,.5,yc);box(0,qx,0,1.3,qz,4.2,8.4,.42,yc)}
        const add=(q,m,low)=>{const t=clrU(g,q-L/2,9)+L/2;if(t>t0-XL+1&&t<t0+5||t<45||t>L-45||Q.some(v=>Math.abs(v-t)<m))return;const [px,pz]=P(t,0);if(avLat(px,pz)<75||nearEX(px,pz,30))return;Q.push(t);beam(t,38,yaw,low);for(const e of[-1,1])leg(t,e*17,yaw)};
        for(const q of[L/2-80,L/2+80,t0-XL-6,t0+16])add(q,40);for(let q=70;q<L-30;q+=140)add(q,62,1)}
      for(const y of decks){PP(0,-E(14),0,L+E(14),0,y-4,y,28,.5);{const h=y+(i%2?.22:.2),n=Math.ceil(L/500),a0=-E(13),l=(L+2*E(13))/n;for(let q=0;q<n;q++)PP(14,a0+q*l,0,a0+(q+1)*l,0,y,h,26,.9+32*((q===n-1?1:0)+(q===0?2:0)))}OW2.rd.push([ax,az,bx,bz,25,y,i%2?.22:.2]);
        for(const e of[-1,1]){const ex=e>0&&y===y1,seg=(ta,tb)=>{const f=l=>[ta===0?-E(l):ta,tb===L?L+E(l):tb],[a,b]=f(e*13.4+.6);PP(7,a,e*13.4,b,e*13.4,y,y+3.6,1.2,.6);fine(()=>{const [a,b]=f(e*12.76+.05);PP(1,a,e*12.76,b,e*12.76,y+2.25,y+2.39,.1)})};
          fine(()=>{for(let t=30;t<L-10;t+=60){const [lx,lz]=P(t,e*13.4),[hx,hz]=P(t,e*11.4),top=(decks.find(v=>v>y)||(i%2===0&&Math.abs(t-L/2)<48?58:1e9))-4.05-y;if(top<6||y<yt&&Q.some(v=>Math.abs(v-t)<4)||ex&&t>t0-XL-2&&t<tn+2)continue;/* none under a skyway, none where the exit opens, none through a beam of the deck above */const g=y+Math.min(18,top);box(0,lx,y+3.6,g,lz,.5,.5,.6,yaw);box(0,hx,g-.4,g,hz,4.4,.6,.6,yaw);box(9,hx-nx*e*1.4,g-.55,g-.4,hz-nz*e*1.4,1.6,.8,1,yaw);(OW2.xl=OW2.xl||[]).push([hx-nx*e*1.4,hz-nz*e*1.4,g-.5,y+.22,-nx*e,-nz*e])}});if(ex){seg(0,t0-XL);seg(tn,L)}else seg(0,L);
          fine(()=>{const l=e*14.2+.2;PP(1,-E(l),e*14.2,L+E(l),e*14.2,y-2.6,y-2,.4)})}}
      // the exit: slab, road, parapets (none on the side of the lane it leaves until the nose), columns under its middle line in the parking strip
      const lb=lx_(tn),yx=y1-3;PP(0,t0-XL,l0,t0+.7,27.15,yx,y1,2*W2,.5);PP(14,t0-XL,l0,t0+.5,27.1,y1-.1,y1+.17,9.9,.9);PP(14,t0-XL,13.5,tn,13.5,y1-.1,y1+.15,1.2,1.9);
      PP(7,t0-XL,l0+6.2*sw,t0+.6,27+6.2*sw+.13,y1,y1+3.6,1,.6);PP(7,tn,13.4,t0+.6,27-6.2*sw+.13,y1,y1+3.6,1,.6);
      {const [ox,oz]=P(t0-7,12),[px,pz]=P(t0-7,34),[rx,rz]=P(t0,27),[sx,sz]=P(t0+Lr,27);OW2.ob.push([ox,oz,px,pz,16,0,y1+2],[rx,rz,sx,sz,18,0,y1+3]);const [ux_,uz_]=P(t0-XL,l0);SL2.push([ux_,uz_,y1+.17,rx,rz,y1+.17,5.7],[rx,rz,y1+.2,sx,sz,.36,5.7])}
      const [rax,raz]=P(t0,27),[rbx,rbz]=P(t0+Lr,27),pe=y1*24/Lr;ramp(0,rax,raz,y1,rbx,rbz,0,2*W2,3,.5);ramp(14,rax,raz,y1+.2,rbx,rbz,.36,9.9,.2,.9);
      for(const l of[33.2,20.8]){const [pax,paz]=P(t0,l),[pbx,pbz]=P(t0+Lr-24,l),[pcx,pcz]=P(t0+Lr,l);ramp(7,pax,paz,y1+3.6,pbx,pbz,pe+3.6,1,3.6,.6);ramp(7,pbx,pbz,pe+3.6,pcx,pcz,1.2,1,3.6,.6)}
      const pil=(t,l,h)=>{if(h>3){const [px,pz]=P(t,l);box(0,px,0,h+.2,pz,2.8,5,.5,yaw)}};{const t=clrU(g,t0-8-L/2,5)+L/2;if(t<t0-1&&t>t0-40)pil(t,lx_(t),yx)}
      for(let t=60;t<Lr-60;t+=110){const q=clrU(g,t0+t-L/2,5)+L/2;pil(q,28,y1*(1-(q-t0)/Lr)-3)}}};
  xway(RINGS[1],[34,50]);xway(RINGS[2],[36]);
  yield;// ---- the canal: water between low quay walls with a line of light; it passes under the streets, whose parapets are the walls at its ends ----
  {const jc=VR.indexOf(2),v=VL[jc];for(const g of WG){const e=seam(v),on=new Set(SE.filter(q=>!q.off&&q.g===g&&q.l==='u'&&q.j===jc).map(q=>q.i)),X=g.U.map((u,i)=>[u,g.SU[i]/2+3,i]).filter(([,,i])=>i===g.c0||on.has(i));X.unshift([-e-14,0]);X.push([e+14,0]);
    for(let q=0;q<X.length-1;q++){const a=X[q][0]+X[q][1],b=X[q+1][0]-X[q+1][1],n=Math.ceil((b-a)/20),st=(b-a)/n;let p0=null;
      for(let m=0;m<=n;m++){const u=a+m*st,[x,z]=g.W(u+st/2,v),ok=m<n&&!inShaft(x,z,42)&&!nearX0(x,z,40);if(ok&&p0===null)p0=u;if(ok||p0===null)continue;const L=u-p0,[mx,mz]=g.W((p0+u)/2,v);
        box(5,mx,0,g.k%2?.5:.46,mz,L,64,.16,g.a);const s0=q===0&&p0===a,s1=q===X.length-2&&m===n;
        for(const o of[-1,1]){const c=13.5-33*T8*o,l0=s0?p0+c:p0,l1=s1?u-c:u,[wx,wz]=g.W((l0+l1)/2,v+o*33);box(7,wx,0,g.k%2?2.2:2.24,wz,l1-l0,2.4,.62,g.a);const [lx,lz]=g.W((l0+l1)/2,v+o*31.72);box(1,lx,1.5,1.66,lz,l1-l0-3,.1,1,g.a)}
        for(const [t,sk] of[[p0-1.2,s0],[u+1.2,s1]])if(!sk){const [wx,wz]=g.W(t,v);box(7,wx,0,2.2,wz,2.4,68.4,.62,g.a)}p0=null}}}}
  yield;// ---- pass 2: streets, decks and parcels ----
  // the streets: roads that cross or bend into each other lie a few millimetres apart in height
  {const RU=new Map();for(const e of SE){if(e.off)continue;const g=e.g,h=e.l==='u'?.334:g.k%2?.330:.326,[ax,az]=g.W(...e.a),[bx,bz]=g.W(...e.b),L=Math.hypot(bx-ax,bz-az),x0=e.l==='u'?0:e.s0?e.w/2*T8:0,x1=e.l==='u'?0:e.s1?e.w/2*T8:0,ux=(bx-ax)/L,uz=(bz-az)/L;
      OW2.rd.push([ax-ux*x0,az-uz*x0,bx+ux*x1,bz+uz*x1,e.w,0,h,undefined,e.t]);
      // runs of pieces are laid as one road, so markings and kerbs run through
      const q=e.l==='u'?'u'+g.k+'|'+e.i:'v'+g.k+'|'+e.j;if(!RU.has(q))RU.set(q,[]);RU.get(q).push(e)}
    for(const A of RU.values()){const u=A[0].l==='u'?1:0;A.sort((p,q)=>p.a[u]-q.a[u]);for(let n=0;n<A.length;){let m=n;while(m+1<A.length&&Math.abs(A[m+1].a[u]-A[m].b[u])<.01)m++;const e=A[n],f=A[m],g=e.g,w=e.w,[ax,az]=g.W(...e.a),[bx,bz]=g.W(...f.b),L=Math.hypot(bx-ax,bz-az),x0=e.s0?w/2*T8:w/2,x1=f.s1?w/2*T8:w/2,ux=(bx-ax)/L,uz=(bz-az)/L;
        RP.push([ax-ux*x0,az-uz*x0,bx+ux*x1,bz+uz*x1,w,u?'u'+g.k+'|'+e.i:'v'+e.j,3,u?.334:g.k%2?.330:.326,[x0,x1],(f.s1?1:0)+(e.s0?2:0)]);n=m+1}}}
  // kerbs of avenues and rings where no block stands beside them
  for(const g of WG)for(let j=0;j<VL.length-1;j++){const v0=VL[j]+SV[j]/2,v1=VL[j+1]-SV[j+1]/2;for(const e of[-1,1]){const C=g.F.get((e>0?g.c0:g.c0-1)*1000+j);if((!C||!C.sd.includes(90))&&(g.k%2||v0>3300)){const p=g.W(e*45.5,v0),q=g.W(e*45.5,v1);MD.push([...p,...q,0,.56,1.06,false,'g'+g.k])}}
    for(const [jj,o] of[[j,35.5],[j+1,-35.5]])if(VR[jj]===1)for(let i=0;i<g.U.length-1;i++){const pos=i>=g.c0;if(!ex(g,pos?i:i+1,j))continue;const C=g.F.get(i*1000+j);if(C&&C.sd[o>0?2:3]===70)continue;const e=seam(VL[jj]+o),a=Math.max(-e,g.U[i]+g.SU[i]/2),b=Math.min(e,g.U[i+1]-g.SU[i+1]/2);if(b-a>12)MD.push([...g.W(a,VL[jj]+o),...g.W(b,VL[jj]+o),0,.56,1.06,false,'r'+RINGS[[4,18,34].indexOf(jj)]])}}
  const deckCell=(D,C)=>{const E=D.E,{i,j}=C,U=D.U,V=D.V,a0=U[i],a1=U[i+1],b0=V[j],b1=V[j+1],W=D.W,yaw=D.a,[x,z]=W((a0+a1)/2,(b0+b1)/2);
    box(13,x,E-6,E,z,a1-a0,b1-b0,.45,yaw);
    for(const [ua,va,ub,vb,du,dv,ni,nj,sw] of[[a0,b0,a0,b1,-1,0,i-1,j,D.SU[i]],[a1,b0,a1,b1,1,0,i+1,j,D.SU[i+1]],[a0,b0,a1,b0,0,-1,i,j-1,D.SV[j]],[a0,b1,a1,b1,0,1,i,j+1,D.SV[j+1]]]){
      const nb=D.C.get(ni*1000+nj),len=Math.hypot(ub-ua,vb-va),[px,pz]=W((ua+ub)/2-du*sw/4,(va+vb)/2-dv*sw/4),[ex,ez]=W((ua+ub)/2,(va+vb)/2);
      box(14,px,E,E+.25,pz,du?sw/2:len,du?len:sw/2,1.9,yaw);{const tr=du?sw/2:0,[qa,qb]=W(du?(ua+ub)/2-du*sw/4:ua+tr,du?va+tr:(va+vb)/2-dv*sw/4),[qc,qd]=W(du?(ua+ub)/2-du*sw/4:ub-tr,du?vb-tr:(va+vb)/2-dv*sw/4);OW2.rd.push([qa,qb,qc,qd,sw/2,E,.25])}fine(()=>box(1,ex,E-6.5,E-6,ez,du?1:len*.8,du?len*.8:1,1,yaw));
      if(nb&&nb.deck)continue;
      // the parapet, open where the bridge joins
      let p0=du?va:ua,p1=du?vb:ub;if(du)for(const B of BR)if(B.D===D&&B.l===(du<0?i:i+1)){if(B.j===j)p0+=12;if(B.j===j+1)p1-=12}const [ox,oz]=du?W(ua,(p0+p1)/2):W((p0+p1)/2,va),pl=p1-p0;
      box(7,ox,E,E+3,oz,du?1.5:pl,du?pl:1.5,.6,yaw);fine(()=>box(1,ox,E+3,E+3.3,oz,du?.6:pl,du?pl:.6,1,yaw))}
    for(const [u,v] of[[C.u0+6,C.v0+6],[C.u1-6,C.v0+6],[C.u0+6,C.v1-6],[C.u1-6,C.v1-6]]){const [px,pz]=W(u,v);box(0,px,0,E-6,pz,8,8,.5,yaw);box(4,px,E-9,E-6,pz,12,12,.9,yaw)}
    if(C.hub||C.open){const m=Math.min(C.u1-C.u0,C.v1-C.v0);ogon(4,C.x,E+.7,E+1.1,C.z,m*.7,1);ogon(1,C.x,E+1.1,E+1.25,C.z,m*.55,1);ogon(0,C.x,E+1.1,E+1.4,C.z,m*.45,.5)}
    if(C.lift){box(0,C.x,0,E+30,C.z,24,24,.6,yaw);box(4,C.x,E+28,E+30.08,C.z,26,26,1,yaw);
      fine(()=>{for(const e of[-1,1]){const [px,pz]=W((C.u0+C.u1)/2+e*12.3,(C.v0+C.v1)/2),[qx,qz]=W((C.u0+C.u1)/2,(C.v0+C.v1)/2+e*12.3);box(1,px,4,E+26,pz,.6,4,1,yaw);box(1,qx,4,E+26,qz,4,.6,1,yaw)}})}};
  let nb=0;const ddn=[];
  for(const D of DIS){yield;const E=D.E;for(const C of D.C.values()){nb++;const {u0,u1,v0,v1,x,z,P}=C,bw=u1-u0,bd=v1-v0,r=Math.hypot(x-cx,z-cz),g=WG[C.k];if(bw<8||bd<8)continue;
      if(C.deck)deckCell(D,C);
      // a service station keeps a corner of some blocks at main streets free: 60 m along the street, 44 m deep (09d6j builds it)
      let sv=null;if(!C.deck&&!C.seam&&!C.well&&C.full&&C.t!=='core'&&C.t!=='park'&&!(C.j%2)&&C.sd[2]!==76&&bw>120&&bd>95){const m0=C.sd[0]!==20,q=ow2Hash(C.i*7+C.k*131,C.j*13+5);if(q<.13){const a=m0?u0:u1-60;sv=[a,a+60,v0,v0+44];const [sx,sz]=D.W(a+30,v0+22);OW2.svc.push({x:sx,z:sz,yaw:D.a,w:60,d:44})}}
      // P the block between its kerbs, u0..v1 the ground to build on (its edges are building lines), sd the width of the road on each side
      // (u0,u1,v0,v1; 90 avenue, 70 ring, 0 no road, -1 the other half of a bent block), all in the wedge's frame W
      OW2.cells.push({x,z,a:D.a,w:bw,d:bd,y:0,t:C.t,E:C.deck?E:0,top:!(C.hub||C.open||C.lift||C.well),lift:!!C.lift,r,cut:false,k:C.k,i:C.i,j:C.j,P,sd:C.sd,seam:C.seam,u0,u1,v0,v1,big:!!C.big,svc:sv,W:g.W,I:g.I});
      const [px,pz]=D.W((P[0]+P[1])/2,(P[2]+P[3])/2),B=[px,pz,D.a,P[1]-P[0],P[3]-P[2],0];if(C.seam)B.push(C.seam);OW2.blk.push(B);if(C.deck)OW2.blk.push([px,pz,D.a,P[1]-P[0],P[3]-P[2],E])}}
  yield;yield*rnPlan(RP,MD,K);
  yield;// ---- bridges: parcels under them are capped below the deck; piers stand on parcels the bridge crosses, about every 110 m ----
  // it runs level over a main street; portals carry it whose legs stand on the pavements, off the crossings and the avenue
  for(const B of BR){const dx=B.bx-B.ax,dz=B.bz-B.az,g=WG[B.k],v=VL[B.j],o=SV[B.j]/2+2.6;let last=1e9;for(let u=B.u-20;u>54;u-=8){if(last-u<62&&last<1e8)continue;if(g.U.some((q,i)=>Math.abs(Math.abs(q)-u)<g.SU[i]/2+8&&(q>0)===(B.s>0)&&i!==g.c0))continue;last=u;
      for(const e of[-1,1]){const [px,pz]=g.W(B.s*u,v+e*o);box(0,px,0,B.by-6.5,pz,5,2.6,.5,g.a);box(4,px,B.by-7.4,B.by-6.6,pz,5.6,3.2,1,g.a)}const [qx,qz]=g.W(B.s*u,v);prism(0,qx,B.by-6.6,B.by-4,qz,5,2*o+3,.55,g.a)}
    const {ax,az,ay,bx,bz,by}=B,nx=dz/B.L,nz=-dx/B.L;ramp(0,ax,az,ay,bx,bz,by,24,4,.5);{const [ex,ez]=g.W(B.s*15,v);ramp(14,ax,az,ay+.2,ex,ez,by+.2,22,.2,.9);OW2.sl.push([ax,az,ay+.2,ex,ez,by+.2,11])}
    for(const e of[-1,1]){ramp(7,ax+nx*e*11.4,az+nz*e*11.4,ay+3.6,bx+nx*e*11.4,bz+nz*e*11.4,by+3.6,1.2,3.6,.6);fine(()=>ramp(1,ax+nx*e*10.75,az+nz*e*10.75,ay+2.73,bx+nx*e*10.75,bz+nz*e*10.75,by+2.73,.1,.14));fine(()=>ramp(1,ax+nx*e*12.1,az+nz*e*12.1,ay-2.6,bx+nx*e*12.1,bz+nz*e*12.1,by-2.6,.4,.5))}}
  yield;// ---- the frontier past the city: parcels for ruins, plants, reactors and masts on open ground, kept apart ----
  const FH=new Map(),fok=(x,z,r)=>{const i=Math.floor(x/400),j=Math.floor(z/400);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [px,pz,pr] of FH.get((i+a)*100000+j+b)||[])if(Math.hypot(px-x,pz-z)<pr+r+20)return false;
    const k=i*100000+j;if(!FH.has(k))FH.set(k,[]);FH.get(k).push([x,z,r]);return true};
  for(let n=0;n<900;n++){const r=rr(CITY+300,OW2H*1.35),a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,u=rnd(),k=u<.5?'ruin':u<.68?'plant':u<.8?'reactor':u<.9?'mast':'free';
    const w=k==='ruin'?rr(60,160):k==='plant'?rr(60,140):k==='reactor'?rr(40,80):k==='mast'?24:150,d=k==='plant'?rr(40,90):w,R=Math.hypot(w,d)/2+(k==='plant'?40:k==='reactor'?w*.6:0);
    if(Math.abs(x-cx)>OW2H-150-R||Math.abs(z-cz)>OW2H-150-R||onAv(x,z,R+20)||inShaft(x,z,R)||nearEX(x,z,R)||BR.some(B=>segD(x,z,B.ax,B.az,B.bx,B.bz)<R+20)||!fok(x,z,R))continue;
    if(k==='plant'||k==='mast')rnd()/* nothing stands there any more: the sea (09d6l); the draws stay */}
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
    for(let i=0;i<NG;i++)for(let j=0;j<NG;j++){if(M[i*NG+j])continue;const x=x0+12+i*24,z=z0+12+j*24;if(octR(x,z)<OW2.stair[2]-12||inShaft(x,z,12)||nearEX(x,z,0))continue;if(octR(x,z)>8555)continue;/* the quay */M[i*NG+j]=2}
    // kept as the mask itself (2 = a sunk tile): 09d2 walks the cells around the camera
    OW2.gm=M;OW2.gN=NG;let g=0;for(const v of M)g+=v===2;OW2.gapStat=[g,Math.round(performance.now()-t0)]}
  OW2.bh=new Map();OW2.blk.forEach(([x,z,a,w,d],k)=>{const r=Math.hypot(w,d)/2;for(let i=Math.floor((x-r)/300);i<=Math.floor((x+r)/300);i++)for(let j=Math.floor((z-r)/300);j<=Math.floor((z+r)/300);j++){const q=i*100000+j;if(!OW2.bh.has(q))OW2.bh.set(q,[]);OW2.bh.get(q).push(k)}});
  yield;// ---- sub-level: the energon mine cavern under the whole deck ----
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)if(octR(clamp(cx,x0+i*2500,x0+(i+1)*2500),clamp(cz,z0+j*2500,z0+(j+1)*2500))<E8)box(13,x0+(i+.5)*2500,-260,-240,z0+(j+.5)*2500,2500,2500,.3);
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+rr(.3,.7))*T,z=z0+(j+rr(.3,.7))*T;if(inShaft(x,z,10)||octR(x,z)>E8-20)continue;
    prism(0,x,-240,-20,z,16,16,.5);prism(4,x,-34,-28,z,24,24,1);prism(0,x,-240,-232,z,24,24,.45);
    if(rnd()<.35)fine(()=>{for(let q=0;q<5;q++){const s=rr(3,9);box(rnd()<.8?1:2,x+rr(-60,60),-240,-240+s,z+rr(-60,60),s*.6,s*.6,1,rnd()*PI,rr(-.4,.4))}})}
  fine(()=>{for(let k=1;k<25;k+=2){const o=x0+k*1000,D=Math.abs(o-cx),h=Math.min(E8,E8*Math.SQRT2-D)-6;if(D>E8)continue;for(const e of[-1.5,1.5]){strip(0,o+e,cz-h,o+e,cz+h,-240,-239,.5,.4);strip(0,cx-h,o-cx+cz+e,cx+h,o-cx+cz+e,-240,-239,.5,.4)}strip(1,o,cz-h,o,cz+h,-239.9,-239.7,.6)}});
  yield;// ---- central plaza on the acropolis: sunburst inlay and gilded octagon lines ----
  for(let k=0;k<16;k++){const a=k*PI/8;strip(4,cx+Math.sin(a)*40,cz+Math.cos(a)*40,cx+Math.sin(a)*640,cz+Math.cos(a)*640,TOP+.7,TOP+.95,k%2?2:4)}
  for(const R of[200,420,640])for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(R===640?4:2,ax,az,bx,bz,TOP+.7,TOP+.95,R===640?6:1.6)}
  yield;// ---- landmark parcels ----
  for(const [x,z,r] of ARN)lot({kind:'arena',zone:'core',x,z,r,w:2*r+260,d:2*r+260,yaw:0,base:0,hMin:64,hMax:72});
  for(const [x,z,a] of GATES)lot({kind:'gate',zone:'core',x,z,w:190,d:26,yaw:a,base:0,hMin:188,hMax:190});
  for(const sx of[-1,1])for(const sz of[-1,1]){const e=sx>0&&sz>0?84:0;/* beside the grand avenue, not in it */lot({kind:'obelisk',zone:'core',x:cx+sx*470+e,z:cz+sz*470-e,w:30,d:30,yaw:0,base:TOP,hMin:150,hMax:150})}
  OW2.BR=BR;yield*ow2BldPlan({octR,avLat,inShaft,nearEX,DIS,wedge,VL,SV,VR,WG});yield;
  // the plaza wall: four petals over the four ramp avenues, which pass through their gates
  OW2.pw=pwAdd(G,[0,1,2,3].map(k=>({x:cx,y:TOP+1.1,z:cz,a:k*PI/2})));
  yield;bcBuild(G);gavBuild(G);yield*twBuild(G);yield;yield*sgBuild(G);yield;yield*stBuild(G,{octR,inShaft,nearEX});yield;airBuild(G);seaBuild(G,K,WG,seam);/* where the city ends (09d6l) */
  OW2.sl.push(...SL2);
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
  const R2=(2000*GOV.far())**2,px=camera.position.x,pz=camera.position.z;for(const L of OW2.lod){const v=L.m.userData.lodOn=(L.x-px)**2+(L.z-pz)**2<R2;if(!v||!OCC.ok)L.m.visible=v}
  // the stands: every step near the camera, flights as slopes further out
  for(const S of OW2.stS||[]){const n=S.d(px,camera.position.y,pz)<400;S.g[0].visible=n;S.g[1].visible=!n}
  // on foot the spectator camera does not run: the sky follows the camera here
  if(OW2W.on&&OW2.sky){OW2.sky.position.copy(camera.position);OW2.sky.scale.setScalar(camera.far*.9/4000)}ow2GroundTick();ow2BldTick();pwTick(OW2.pw);bcTick();gavTick();twTick();sgTick();airTick();wetTick();stTick()}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt,S=OW2.sp,B=null){let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  if(B){S.x=clamp(S.x,B[0],B[1]);S.z=clamp(S.z,B[2],B[3]);S.y=clamp(S.y,1,1800)}else{seaCam(S);S.y=clamp(S.y,-236,1800)}
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}if(OW2.sky){OW2.sky.position.copy(camera.position);OW2.sky.scale.setScalar(camera.far*.9/4000)}if(B)skyDome.position.copy(camera.position)/* map 1 */}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud,body.m1s.playing #ow2ud{display:flex}body.m1s #pad{display:none!important}body.ow2:not(.ow2w) #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){if(OW2W.on)ow2Walk(false);G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;camYaw=camYawV=PI/4;camPitch=camPitchV=-.2;OW2.sp={x:OW2X+960,y:405,z:OW2Z+960}/* between two petals, looking at the beacon */}
