// ---------- map 2: dense real towers between the plaza and the painted skyline (V351) ----------
// Eight models in four height classes (tools/showroom-blender/b210_towers.py: about 130, 240, 380 and 550 m) stand on ground the map left
// open: in rows round the foot of the plaza's stands (the avenues stay clear) and wherever a gap in the city is wide enough. Nothing that
// was there is moved: every footprint is tested against roads, decks, ramps, canals, shafts, landmarks, buildings and the other towers.
// Drawing: per model one instanced mesh for each material, the full model near the camera, the light one further out. Positions are
// relative to the city's centre, so a tower keeps its lit windows and its tone. The windows of the light model are points of light whose
// grid grows coarser with the distance: they stay a pixel or two wide and do not flicker.
const TW={T:[],P:[],H:new Map(),G:null,R0:380,R1:3500,cap:40,last:[1e9,0,0,0,0,0,0],fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),stat:null};
const TW_OB=(x,z,a,w,d)=>[x,z,Math.cos(a),Math.sin(a),w/2,d/2],TW_PR=(O,ux,uz)=>Math.abs(O[2]*ux-O[3]*uz)*O[4]+Math.abs(O[3]*ux+O[2]*uz)*O[5],
  TW_LAP=(A,B)=>{for(const [ux,uz] of[[A[2],-A[3]],[A[3],A[2]],[B[2],-B[3]],[B[3],B[2]]])if(Math.abs((A[0]-B[0])*ux+(A[1]-B[1])*uz)>TW_PR(A,ux,uz)+TW_PR(B,ux,uz))return false;return true};
// where they stand (called by 09d3, before the streets get their fronts). q: tests of the map's plan (octR, avLat, inShaft, nearEX)
function*twPlan(D,q){const tt=performance.now();let sd=90210;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},T=TW.T,P=TW.P,HS=300,QH=new Map(),DH=new Map(),key=(x,z)=>Math.floor(x/HS)*100000+Math.floor(z/HS);
  for(const n in D){const m=D[n].meta;if(!m||m.cls===undefined)continue;const b=m.box[0];T.push({bl:n,cls:m.cls,box:m.box,col:m.col||m.box,w:2*b[2],d:2*b[3],h:Math.max(...m.box.map(o=>o[5])),n:0})}
  for(const C of OW2.cells)if(C.E>0&&!C.cut){const k=key(C.x,C.z);if(!DH.has(k))DH.set(k,[]);DH.get(k).push(TW_OB(C.x,C.z,C.a,C.w+22,C.d+22))}
  const seg=(ax,az,bx,bz,w,e=0)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e),
    line=[...OW2.sl.map(s=>seg(s[0],s[1],s[3],s[4],2*s[6]+26,10)),...OW2.ob.map(s=>seg(s[0],s[1],s[2],s[3],s[4]+10,10)),...OW2.CAN.map(s=>seg(s[0],s[1],s[2],s[3],84,20))],rdB=[];
  const free=(x,z,a,w,d)=>{const r=Math.hypot(w,d)/2,A=TW_OB(x,z,a,w,d);
    if(q.octR(x,z)<OW2.stair[2]+14+r*.9||q.avLat(x,z)<88+r*.75||q.inShaft(x,z,r+6)||q.nearEX(x,z,r))return false;
    for(const L of line)if(TW_LAP(A,L))return false;const A6=TW_OB(x,z,a,w+12,d+12),A9=TW_OB(x,z,a,w+14,d+14),m=r+90;
    for(let i=Math.floor((x-m)/HS);i<=Math.floor((x+m)/HS);i++)for(let j=Math.floor((z-m)/HS);j<=Math.floor((z+m)/HS);j++){const k=i*100000+j;
      for(const n of OW2.rh.get(k)||[]){const B=rdB[n]||(rdB[n]=(o=>seg(o[0],o[1],o[2],o[3],o[4]))(OW2.rd[n]));if(TW_LAP(A6,B))return false}
      for(const B of DH.get(k)||[])if(TW_LAP(A,B))return false;for(const B of QH.get(k)||[])if(TW_LAP(A9,B))return false}
    for(let i=Math.floor((x-r-200)/400);i<=Math.floor((x+r+200)/400);i++)for(let j=Math.floor((z-r-200)/400);j<=Math.floor((z+r+200)/400);j++)for(const n of OW2BL.H.get(i*100000+j)||[]){const p=OW2BL.P[n],t=OW2BL.T[p[0]];
      if(TW_LAP(A9,TW_OB(p[5],p[6],p[4],t.w,t.d)))return false}
    return true};
  // a tower of the class wanted, or a smaller one where that does not fit; the tallest keep apart, so the skyline has peaks
  const top=[],put=(x,z,a,c,thin=1)=>{if(!free(x,z,a,30,30))return false;for(;c>=0;c--){if(c===3&&top.some(([u,v])=>Math.hypot(u-x,v-z)<250))continue;const L=T.map((t,i)=>i).filter(i=>T[i].cls===c),o=Math.floor(rnd()*2);
      for(let e=0;e<L.length;e++){const k=L[(o+e)%L.length],t=T[k],s=(.9+rnd()*.2)*thin,sy=[.68,.8,.92,1.02][c]+rnd()*[.42,.36,.3,.2][c],ya=a+Math.floor(rnd()*4)*PI/2;if(!free(x,z,ya,t.w*s,t.d*s))continue;
        const n=P.length,kk=key(x,z);P.push({k,x,z,c:Math.cos(ya),s:Math.sin(ya),ya,sx:s,sy,tone:.62+rnd()*.5,warm:rnd()});if(!QH.has(kk))QH.set(kk,[]);QH.get(kk).push(TW_OB(x,z,ya,t.w*s,t.d*s));if(c===3)top.push([x,z]);t.n++;return true}}return false};
  const cls=r=>{const u=rnd(),p=r<2300?[.10,.36,.72]:r<3800?[.07,.27,.62]:[.03,.16,.5];return u<p[0]?3:u<p[1]?2:u<p[2]?1:0};
  // rows round the foot of the stands, square to the octagon's sides
  // first the big ones, then the rows between them
  for(let l=OW2.stair[2]+100;l<2140;l+=190)for(let i=0;i<8;i++){yield;const a=i*PI/4,ux=Math.sin(a),uz=Math.cos(a),L=l*Math.tan(PI/8);
    for(let u=-L+60;u<L;u+=150){const v=u+(rnd()-.5)*50,m=l+(rnd()-.5)*50;if(rnd()<.78)put(OW2X+ux*m+uz*v,OW2Z+uz*m-ux*v,a,l>1400&&rnd()<.5?3:2)}}
  for(let l=OW2.stair[2]+74,row=0;l<2140;l+=112,row++)for(let i=0;i<8;i++){yield;const a=i*PI/4,ux=Math.sin(a),uz=Math.cos(a),L=l*Math.tan(PI/8);
    for(let u=-L+20+(row%2)*50;u<L;u+=104){const v=u+(rnd()-.5)*26,m=l+(rnd()-.5)*24;put(OW2X+ux*m+uz*v,OW2Z+uz*m-ux*v,a,Math.min(1,cls(l)))}}
  const nr=P.length;
  // the gaps of the city further out, square to the nearest block
  const CH=new Map();for(const C of OW2.cells){const k=key(C.x,C.z);if(!CH.has(k))CH.set(k,[]);CH.get(k).push(C)}
  for(let n=0;n<60000&&P.length<2200;n++){if(n%60===0)yield;const r=1250+4300*rnd()**1.3,g=rnd()*2*PI,x=OW2X+Math.sin(g)*r,z=OW2Z+Math.cos(g)*r;let b=1e9,a=Math.round(g/(PI/4))*PI/4;
    const i=Math.floor(x/HS),j=Math.floor(z/HS);for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++)for(const C of CH.get((i+e)*100000+j+f)||[]){const d=(C.x-x)**2+(C.z-z)**2;if(d<b){b=d;a=C.a}}put(x,z,a,n<12000&&r<4200?(rnd()<.35?3:2):cls(r))||n>12000&&put(x,z,a,rnd()<.4?1:0,.7)}
  P.forEach((p,i)=>{const k=Math.floor(p.x/500)*100000+Math.floor(p.z/500);if(!TW.H.has(k))TW.H.set(k,[]);TW.H.get(k).push(i)});TW.stat={t:Math.round(performance.now()-tt),ring:nr,all:P.length,cls:[0,1,2,3].map(c=>T.filter(t=>t.cls===c).reduce((s,t)=>s+t.n,0))}}
// ---- materials ----
// every tower shows other rooms, and has its own share of lit ones and its own colour of light (vTS: a number per tower)
const TW_UV=`#include <uv_vertex>
    #ifdef USE_INSTANCING
    {vec2 q=fract(sin(vec2(dot(instanceMatrix[3].xz,vec2(.129,.782)),dot(instanceMatrix[3].xz,vec2(.397,.113))))*437.58);vUv+=vec2(floor(q.x*90.)*2.,floor(q.y*90.))/64.;vTS=fract(q.x*7.+q.y*3.);}
    #else
    vTS=.5;
    #endif`,TW_LC='vec3 twL(float a,float s){float k=step(.8,s);return a<mix(.6,.2,k)?vec3(1.,.52,.19):a<mix(.91,.5,k)?vec3(1.,.72,.4):a<.975?vec3(.25,.78,.84):vec3(1.,.36,.42);}\nfloat twP(float f,float s,vec2 i){return (.05+.3*f)*(.35+1.1*fract(s*5.3))*(rcH(floor(i/vec2(4.,15.))+floor(s*97.))<.46?.1:1.45);}\n';
function twRoom(){const b=shRoomMat(64),f=b.onBeforeCompile;b.envMapIntensity=.7;b.onBeforeCompile=(s,r)=>{f(s,r);s.vertexShader='varying float vTS;\n'+s.vertexShader.replace('#include <uv_vertex>',TW_UV);
    s.fragmentShader='varying float vTS;\n'+s.fragmentShader.replace(SH_ROOM,SH_ROOM+TW_LC).replace('step(hL,.06+.34*hF)','step(hL,twP(hF,vTS,id))').replace(/vec3 lc=hA<[^;]*;/,'vec3 lc=twL(hA,vTS)*1.35;')};b.customProgramCacheKey=()=>'twroom';return b}
function twWin(){const m=new THREE.MeshStandardMaterial({color:0x0b0f13,roughness:.3,metalness:.4,envMapIntensity:.5});m.defines={USE_UV:''};m.extensions={derivatives:true};
  m.onBeforeCompile=s=>{s.vertexShader='varying float vTS;\n'+s.vertexShader.replace('#include <uv_vertex>',TW_UV);
    s.fragmentShader='varying float vTS;\n'+SH_ROOM+TW_LC+`vec3 twC(vec2 r,float k){vec2 id=floor(r/exp2(k));float hF=rcH(vec2(id.y*.37,id.y+3.1)),hL=rcH(id+vec2(5.1,9.7)),hA=rcH(id),hB=rcH(id+17.3);return step(hL,twP(hF,vTS,floor(id*exp2(k))))*(.45+.7*hB)*twL(hA,vTS);}\n`+s.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec2 c=vUv*64.,r=vec2(c.x*.5,c.y),w=max(fwidth(r),vec2(1e-4)),f=fract(r);float k=max(0.,log2(max(w.x,w.y)*1.7)),k0=floor(k);
       float g=mix(step(.05,f.x)*step(f.x,.95)*step(.15,f.y)*step(f.y,.97),.72,clamp(max(w.x,w.y)*3.-.3,0.,1.));
       totalEmissiveRadiance+=(mix(twC(r,k0),twC(r,k0+1.),smoothstep(.2,.8,k-k0))*.78+vec3(.012,.016,.02))*g;}`)};
  m.customProgramCacheKey=()=>'twwin';return m}
// metals: lamps at the foot light the first storeys
function twMetal(src,col,k=1){const m=src.clone(),f=src.onBeforeCompile;if(col!==undefined)m.color.set(col);if(m.metalness>.6){m.metalness=.6;m.roughness=Math.max(.62,m.roughness)}m.envMapIntensity=.6;
  m.onBeforeCompile=(s,r)=>{f&&f(s,r);s.vertexShader='varying float vTY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTY=position.y;');
    s.fragmentShader='varying float vTY;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,.85,.4)*${k.toFixed(2)}*.26*exp(-max(vTY,0.)/40.);`)};
  m.customProgramCacheKey=()=>'twm'+k+(src.map?1:0)+(src.normalMap?1:0);return m}
// lit gates of the light model: brighter at the floor; the light slots further up are even
function twGlow(col){const m=new THREE.MeshBasicMaterial({color:col,toneMapped:false,vertexColors:col===0xffffff});
  m.onBeforeCompile=s=>{s.vertexShader='varying float vTY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTY=position.y;');
    s.fragmentShader='varying float vTY;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(vTY<26.)diffuseColor.rgb*=mix(1.1,.75,clamp((vTY-1.)/14.,0.,1.));')};
  m.customProgramCacheKey=()=>'twg';return m}
// ---- the base (V360) ----
// tools/showroom-blender/tower_foot.py: the first 28 m of every tower are a part of their own. Within 170 m of the camera the full base
// with its hall is drawn, further out the plain one of the light model. Its light is baked: byte 6 of a corner is its shade (in the hall:
// the light of the lamps), byte 7 the light of the lamps outside. All metals share one texture, so a part is a few draws with the paint
// in the vertex colour: metal, stone, glass, hall, lamps.
const TW_F={R:170,cap:14,G:1.7,wall:{gun:0x2b3036,dark:0x14181c,steel:0x4a525a,brass:0x8a6028,conc:0x6f6a62},glow:{glowA:[.95,.56,.22],glowC:[.22,.62,.70],glowR:[.75,.23,.19],glowW:[1.25,1.08,.84]}};
// one plain texture for every metal of the towers and for the halls: large panels with fine joints, clouds and streaks (8 m tile)
let TWTX=null;function twTex(){if(TWTX)return TWTX;const N=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),a=shNoise(N,[4,12,40,128],[1,.6,.35,.2],31),b=shNoise(N,[64,256],[.6,1],8);let sd=77;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},st=new Float32Array(N),tn=[];
  for(let k=0;k<90;k++){const p=rnd()*N|0,w=2+rnd()*7,s=(rnd()-.6)*.05;for(let d=-w;d<=w;d++)st[(p+d+N|0)%N]+=s*(1-Math.abs(d)/(w+1))}for(let i=0;i<12;i++)tn.push(.95+rnd()*.08);
  const PW=N/2,PH=N/3;for(let j=0;j<N;j++){const r=Math.floor(j/PH),py=j-r*PH;for(let i=0;i<N;i++){const xx=(i+(r%2)*PW/2)%N,q=Math.floor(xx/PW),px=xx-q*PW,e=Math.min(px,PW-px,py,PH-py);
    let v=tn[r*4+q]*(.86+(a[j*N+i]-.5)*.30+(b[j*N+i]-.5)*.07+st[i]);if(e<1.6)v*=.52;else if(e<3)v*=1.04;const o=(j*N+i)*4,k=Math.max(0,Math.min(255,v*255));im.data[o]=k;im.data[o+1]=k*.995;im.data[o+2]=k*.98;im.data[o+3]=255}}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return TWTX=t}
// the hall: colour x baked shade; the floor mirrors the lamps of the ceiling (their grid is the one of tower_foot.py's hall)
function twHall(){const m=new THREE.MeshBasicMaterial({vertexColors:true,map:twTex()});m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vLP,vLC;varying float vFl;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {vec3 cw=cameraPosition-modelMatrix[3].xyz-instanceMatrix[3].xyz,X=instanceMatrix[0].xyz,Z=instanceMatrix[2].xyz;vLP=position;vLC=vec3(dot(cw,X)/dot(X,X),cw.y/instanceMatrix[1].y,dot(cw,Z)/dot(Z,Z));vFl=step(.9,normal.y)*step(position.y,1.2);}
    #endif`);
    s.fragmentShader='varying vec3 vLP,vLC;varying float vFl;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vFl>.5){vec3 v=normalize(vLP-vLC);float ry=max(-v.y,.03),t=(16.6-vLP.y)/ry,b=.35+t*.035;vec2 h=abs(vLP.xz+v.xz*t);
      float lx=h.x<3.3?h.x:h.x<11.4?abs(h.x-6.6):abs(mod(h.x-11.4,8.4)-4.2),lz=h.y<2.85?h.y:h.y<11.4?abs(h.y-5.7):abs(mod(h.y-11.4,7.6)-3.8),on=h.x<3.3&&h.y<11.4||h.x>3.3&&h.x<11.4&&h.y>11.4?0.:1.;
      float g=on*smoothstep(2.3+b,2.3-b,lx)*smoothstep(.55+b,max(.55-b,-.6),lz)*min(1.,.9/(.4+b)),f=.05+.75*pow(1.-ry,3.);
      diffuseColor.rgb=diffuseColor.rgb*(1.-.35*f)+vec3(1.,.88,.7)*g*f*1.1*smoothstep(0.,.25,vColor.g);}`)};
  m.customProgramCacheKey=()=>'twhall';return m}
// sym: the part is half of a point-symmetric whole, the other half (turned by 180 degrees) is added here
function twMerge(b,L,col,sym){let nv=0,ni=0;const S=[];for(const m of L)for(const f of sym?[1,-1]:[1])S.push([m,shGeo(b,m),f]);for(const [,g] of S){nv+=g.attributes.position.count;ni+=g.index.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),U=new Float32Array(nv*2),E=new Uint8Array(nv*4),I=nv<65536?new Uint16Array(ni):new Uint32Array(ni);let o=0,q=0;
  for(const [m,g,f] of S){const n=m.nv,a=g.attributes,c=col?col(m.m):[1,1,1],w=a.color.array,ix=g.index.array,vs=new Uint8Array(n*m.st);SH_MOPT.decodeVertexBuffer(vs,n,m.st,b.u.subarray(b.o+m.v[0],b.o+m.v[0]+m.v[1]));
    P.set(a.position.array,o*3);N.set(a.normal.array,o*3);U.set(a.uv.array,o*2);if(f<0)for(let i=o;i<o+n;i++){P[i*3]*=-1;P[i*3+2]*=-1;N[i*3]*=-1;N[i*3+2]*=-1;if(m.m==='room'){U[i*2]+=26/64;U[i*2+1]+=9/64}}for(let i=0;i<n;i++){const k=(o+i)*3,s=w[i*3]/255;C[k]=c[0]*s;C[k+1]=c[1]*s;C[k+2]=c[2]*s;E[(o+i)*4]=vs[i*m.st+7]}
    for(let i=0;i<ix.length;i++)I[q+i]=ix[i]+o;o+=n;q+=ix.length}
  const g=new THREE.BufferGeometry(),A=(k,v,n,z)=>g.setAttribute(k,new THREE.BufferAttribute(v,n,z));A('position',P,3);A('normal',N,3);A('color',C,3);A('uv',U,2);A('lmp',E,4,true);g.setIndex(new THREE.BufferAttribute(I,1));return g}
// outside walls of the base: the plate or stone texture, the street's light, and the baked light of its own lamps
function twWall(src,stone){const m=src.clone(),f=src.onBeforeCompile;m.color.set(0xffffff);m.vertexColors=true;if(!stone){m.map=twTex();m.normalMap=m.roughnessMap=null}m.metalness=stone?.04:.55;m.roughness=stone?1:.6;m.envMapIntensity=stone?.8:.7;
  m.onBeforeCompile=(s,r)=>{f&&f(s,r);s.vertexShader='attribute vec4 lmp;varying float vLM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLM=lmp.x*2.;');
    s.fragmentShader='varying float vLM;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,.80,.46)*(vLM*1.15+.05);')};
  m.customProgramCacheKey=()=>'tww'+(stone?1:0);return m}
function*twBuild(G){const D=bcData(),MP=shMatsP();yield;const t0=performance.now();inMats(MP);
  const C={gun:0x20262b,dark:0x101418,steel:0x3a4046,brass:0x8a6028,conc:0x212529},GC={glowA:0xd98a3a,glowC:0x2f7f88,glowR:0xc03a30,glowG:0x5f625f,glowP:0x6b6459,glowM:0x3c3b38,glowW:0xffe6c0},near={room:twRoom()};for(const k in GC)near[k]=twGlow(GC[k]);const fg=twGlow(0xffffff);for(const k in C)near[k]=stMat(twMetal(MP[k==='conc'?'gun':k],C[k]),{sign:1});
  const win=twWin(),fa=stMat(twMetal(new THREE.MeshStandardMaterial({color:0x626262,vertexColors:true,metalness:.4,roughness:.78})),{sign:1,top:.4});TW.G=new THREE.Group();G.add(TW.G);
  const rgb=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},isG=k=>k.startsWith('glow'),isI=k=>/^in[A-Z]$/.test(k),FM={m:stMat(twWall(MP.gun,false),{sign:1}),s:stMat(twWall(MP.conc,true),{sign:1}),
    g:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),i:twHall()},cw=k=>rgb(TW_F.wall[k]||0x2b3036),ci=k=>rgb(IN_COL[k]).map(v=>v*TW_F.G),cb=k=>rgb(C[k]||C.gun);
  const pg=MP.gun.clone();pg.map=twTex();pg.normalMap=pg.roughnessMap=null;pg.onBeforeCompile=MP.gun.onBeforeCompile;pg.customProgramCacheKey=MP.gun.customProgramCacheKey;const bm=stMat(twMetal(pg,0xffffff),{sign:1});
  const mk=(g,m,A,B,cap,sh)=>{const I=new THREE.InstancedMesh(g,m,cap);I.instanceMatrix=A;I.instanceColor=B;I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=sh;I.position.set(OW2X,0,OW2Z);TW.G.add(I);return I},
    at=(n,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);return a};
  for(const t of TW.T){if(!t.n)continue;yield;const c0=Math.min(TW.cap,t.n),c2=Math.min(TW_F.cap,t.n),l=(c,n)=>[at(c,16),at(c,3),c,[],0,at(c,3)];t.L=[l(c0),l(t.n),l(c2),l(c0)];t.q=[2/Math.max(t.w,t.d),1/t.h];// near body, light model, full base, plain base under a near body
    const b=D[t.bl],bl=D[t.bl+'_l'],[B0,B1]=b.parts.map(p=>p.mats),put=(k,g,m,sh)=>t.L[k][3].push(mk(g,m,t.L[k][0],t.L[k][1],t.L[k][2],sh)),pick=(L,f)=>L.filter(m=>f(m.m));
    // near body: metals in one mesh, glass, lamps
    {const M=pick(B0,k=>!isG(k)&&k!=='room'),g=pick(B0,isG);put(0,twMerge(b,M,cb),bm,true);for(const m of pick(B0,k=>k==='room'))put(0,shGeo(b,m),near.room,true);if(g.length)put(0,twMerge(b,g,k=>rgb(GC[k])),fg,false)}
    yield;
    {const y=b.parts[1].sym,M=pick(B1,k=>!isG(k)&&!isI(k)&&k!=='room'&&k!=='conc'),h=(L,c,m,sh)=>put(2,twMerge(b,L,c,y),m,sh);h(M,cw,FM.m,true);h(pick(B1,k=>k==='conc'),cw,FM.s,true);h(pick(B1,k=>k==='room'),null,near.room,true);h(pick(B1,isG),k=>TW_F.glow[k],FM.g,false);h(pick(B1,isI),ci,FM.i,false)}
    // the light model: its metals in one mesh with their colours, windows, lights; body and plain base together
    const sv={};for(const k in near)if(k!=='room'){sv[k]=MP[k];MP[k]=near[k]}const all=bl.parts.flatMap(p=>p.mats),f=ow2BFar({parts:[{mats:all}],s:bl.s,u:bl.u,o:bl.o}),f1=ow2BFar({parts:[{mats:bl.parts[1].mats}],s:bl.s,u:bl.u,o:bl.o});for(const k in sv)MP[k]=sv[k];
    const fm=m=>m===MP.room?win:m===OW2BL.FM.g?fg:m===OW2BL.FM.a||m===OW2BL.FM.b?fa:m;for(const [g,m] of f)put(1,g,fm(m),false);for(const [g,m] of f1)put(3,g,m===MP.room?near.room:fm(m),false);
    t.r=Math.hypot(t.w,t.d)/2;for(const l of t.L)for(const I of l[3])I.geometry.setAttribute('twi',l[5])/* the signs' light on the walls (09d6g) */}
  TW.stat.ms=Math.round(performance.now()-t0)}
// refill the lists when the camera has moved or turned, or every half second
function twTick(){if(!TW.G)return;const c=camera.position,L=TW.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements;
  if((c.x-L[0])**2+(c.y-L[1])**2+(c.z-L[2])**2<225&&e[8]*L[3]+e[9]*L[4]+e[10]*L[5]>.9985&&now-L[6]<500)return;TW.last=[c.x,c.y,c.z,e[8],e[9],e[10],now];
  TW.fr.setFromProjectionMatrix(TW.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const t of TW.T)if(t.L)for(const l of t.L)l[4]=0;const R=TW.R1*GOV.far(),sp=TW.sp;
  for(let i=Math.floor((c.x-R)/500);i<=Math.floor((c.x+R)/500);i++)for(let j=Math.floor((c.z-R)/500);j<=Math.floor((c.z+R)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k],h=t.h*p.sy,d=Math.hypot(p.x-c.x,p.z-c.z)-t.r;if(d>R)continue;
    sp.center.set(p.x,h/2,p.z);sp.radius=Math.hypot(t.r,h/2+40)+20+.06*Math.max(0,d);if(!TW.fr.intersectsSphere(sp))continue;const nr=Math.hypot(Math.max(0,d),Math.max(0,c.y-h))<TW.R0&&t.L[0][4]<t.L[0][2],ft=nr&&Math.hypot(Math.max(0,d),Math.max(0,c.y-28*p.sy))<TW_F.R&&t.L[2][4]<t.L[2][2];for(const l of nr?[t.L[0],t.L[ft?2:3]]:[t.L[1]]){const o=l[4]++,a=l[0].array,b=l[1].array,k=o*16;
    a[k]=p.c*p.sx;a[k+1]=0;a[k+2]=-p.s*p.sx;a[k+3]=0;a[k+4]=0;a[k+5]=p.sy;a[k+6]=0;a[k+7]=0;a[k+8]=p.s*p.sx;a[k+9]=0;a[k+10]=p.c*p.sx;a[k+11]=0;a[k+12]=p.x-OW2X;a[k+13]=0;a[k+14]=p.z-OW2Z;a[k+15]=1;
    b[o*3]=p.tone*(1+.1*p.warm);b[o*3+1]=p.tone;b[o*3+2]=p.tone*(1.12-.2*p.warm);l[5].array[o*3]=n;l[5].array[o*3+1]=t.q[0];l[5].array[o*3+2]=t.q[1]}}
  for(const t of TW.T)if(t.L)for(const l of t.L){if(l[4]){for(const [A,s] of[[l[0],16],[l[1],3],[l[5],3]]){A.updateRange.offset=0;A.updateRange.count=l[4]*s;A.needsUpdate=true}}for(const I of l[3]){I.count=l[4];I.visible=l[4]>0}}}
// colliders: a tower is one entry of the walker's grid; near the robot its boxes (meta.col) are read from cells of 8 m in its own frame
function twCols(rb){TW.P.forEach((p,i)=>{const t=TW.T[p.k],c=rb(p.x,p.z,t.w*p.sx,t.d*p.sx,p.ya,-1,0);c.tw=i})}
const TW_LOC=new Map();
function twLocal(k){let L=TW_LOC.get(k);if(L)return L;const B=TW.T[k].col,C=new Map(),S=8;B.forEach(([x,z,hx,hz],n)=>{for(let i=Math.floor((x-hx)/S);i<=Math.floor((x+hx)/S);i++)for(let j=Math.floor((z-hz)/S);j<=Math.floor((z+hz)/S);j++){const q=i*4096+j;let A=C.get(q);if(!A)C.set(q,A=[]);A.push(n)}});TW_LOC.set(k,L={B,C});return L}
function twNear(i,x,z,fn,seen){const p=TW.P[i],{B,C}=twLocal(p.k),dx=(x-p.x)/p.sx,dz=(z-p.z)/p.sx,ci=Math.floor((dx*p.c-dz*p.s)/8),cj=Math.floor((dx*p.s+dz*p.c)/8),R=p.R||(p.R=[]);
  for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++){const A=C.get(a*4096+b);if(A)for(const n of A){let q=R[n];
    if(!q){const [ux,uz,hx,hz,y0,y1]=B[n];q=R[n]={rb:true,cx:p.x+(ux*p.c+uz*p.s)*p.sx,cz:p.z+(-ux*p.s+uz*p.c)*p.sx,hx:hx*p.sx,hz:hz*p.sx,c:p.c,s:p.s,y0:y0*p.sy,h:y1*p.sy}}
    if(!seen.has(q)){seen.add(q);fn(q)}}}}
