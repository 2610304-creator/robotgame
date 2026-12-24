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
// lit gates: transoms, bright at the floor and dimmer towards the lintel; the light slots further up are even
function twGlow(col){const m=new THREE.MeshBasicMaterial({color:col,toneMapped:false,vertexColors:col===0xffffff});
  m.onBeforeCompile=s=>{s.vertexShader='varying float vTY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTY=position.y;');
    s.fragmentShader='varying float vTY;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(vTY<26.)diffuseColor.rgb*=mix(1.,.3,clamp((vTY-3.)/18.,0.,1.))*mix(.2,1.,smoothstep(.06,.1,fract(vTY/3.1)));')};
  m.customProgramCacheKey=()=>'twg';return m}
function*twBuild(G){const D=bcData(),MP=shMatsP();yield;const t0=performance.now();inMats(MP);
  const C={gun:0x20262b,dark:0x101418,steel:0x3a4046,brass:0x8a6028,conc:0x212529},GC={glowA:0xd98a3a,glowC:0x2f7f88,glowR:0xc03a30},near={room:twRoom()};for(const k in GC)near[k]=twGlow(GC[k]);const fg=twGlow(0xffffff);for(const k in C)near[k]=stMat(twMetal(MP[k==='conc'?'gun':k],C[k]),{sign:1});
  const win=twWin(),fa=stMat(twMetal(new THREE.MeshStandardMaterial({color:0x626262,vertexColors:true,metalness:.4,roughness:.78})),{sign:1,top:.4});TW.G=new THREE.Group();G.add(TW.G);
  const mk=(g,m,A,B,cap,sh)=>{const I=new THREE.InstancedMesh(g,m,cap);I.instanceMatrix=A;I.instanceColor=B;I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=sh;I.position.set(OW2X,0,OW2Z);TW.G.add(I);return I},
    at=(n,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);return a};
  for(const t of TW.T){if(!t.n)continue;yield;const c0=Math.min(TW.cap,t.n);t.L=[[at(c0,16),at(c0,3),c0,[],0,at(c0,3)],[at(t.n,16),at(t.n,3),t.n,[],0,at(t.n,3)]];t.q=[2/Math.max(t.w,t.d),1/t.h];
    for(const m of D[t.bl].parts[0].mats)t.L[0][3].push(mk(shGeo(D[t.bl],m),near[m.m]||MP[m.m]||near.gun,t.L[0][0],t.L[0][1],c0,true));
    // the light model: its metals in one mesh with their colours, windows, lights
    const sv={};for(const k in near)if(k!=='room'){sv[k]=MP[k];MP[k]=near[k]}const f=ow2BFar(D[t.bl+'_l']);for(const k in sv)MP[k]=sv[k];
    for(const [g,m] of f)t.L[1][3].push(mk(g,m===MP.room?win:m===OW2BL.FM.g?fg:m===OW2BL.FM.a||m===OW2BL.FM.b?fa:m,t.L[1][0],t.L[1][1],t.n,false));t.r=Math.hypot(t.w,t.d)/2;for(const l of t.L)for(const I of l[3])I.geometry.setAttribute('twi',l[5])/* the signs' light on the walls (09d6g) */}
  TW.stat.ms=Math.round(performance.now()-t0)}
// refill the lists when the camera has moved or turned, or every half second
function twTick(){if(!TW.G)return;const c=camera.position,L=TW.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements;
  if((c.x-L[0])**2+(c.y-L[1])**2+(c.z-L[2])**2<225&&e[8]*L[3]+e[9]*L[4]+e[10]*L[5]>.9985&&now-L[6]<500)return;TW.last=[c.x,c.y,c.z,e[8],e[9],e[10],now];
  TW.fr.setFromProjectionMatrix(TW.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const t of TW.T)if(t.L)t.L[0][4]=t.L[1][4]=0;const R=TW.R1*GOV.far(),sp=TW.sp;
  for(let i=Math.floor((c.x-R)/500);i<=Math.floor((c.x+R)/500);i++)for(let j=Math.floor((c.z-R)/500);j<=Math.floor((c.z+R)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k],h=t.h*p.sy,d=Math.hypot(p.x-c.x,p.z-c.z)-t.r;if(d>R)continue;
    sp.center.set(p.x,h/2,p.z);sp.radius=Math.hypot(t.r,h/2+40)+20+.06*Math.max(0,d);if(!TW.fr.intersectsSphere(sp))continue;const nr=Math.hypot(Math.max(0,d),Math.max(0,c.y-h))<TW.R0&&t.L[0][4]<t.L[0][2],l=t.L[nr?0:1],o=l[4]++,a=l[0].array,b=l[1].array,k=o*16;
    a[k]=p.c*p.sx;a[k+1]=0;a[k+2]=-p.s*p.sx;a[k+3]=0;a[k+4]=0;a[k+5]=p.sy;a[k+6]=0;a[k+7]=0;a[k+8]=p.s*p.sx;a[k+9]=0;a[k+10]=p.c*p.sx;a[k+11]=0;a[k+12]=p.x-OW2X;a[k+13]=0;a[k+14]=p.z-OW2Z;a[k+15]=1;
    b[o*3]=p.tone*(1+.1*p.warm);b[o*3+1]=p.tone;b[o*3+2]=p.tone*(1.12-.2*p.warm);l[5].array[o*3]=n;l[5].array[o*3+1]=t.q[0];l[5].array[o*3+2]=t.q[1]}
  for(const t of TW.T)if(t.L)for(const l of t.L){if(l[4]){for(const [A,s] of[[l[0],16],[l[1],3],[l[5],3]]){A.updateRange.offset=0;A.updateRange.count=l[4]*s;A.needsUpdate=true}}for(const I of l[3]){I.count=l[4];I.visible=l[4]>0}}}
// colliders: the blocks of each tower as turned boxes
function twCols(rb){for(const p of TW.P)for(const [x,z,hx,hz,y0,y1] of TW.T[p.k].col)rb(p.x+(x*p.c+z*p.s)*p.sx,p.z+(-x*p.s+z*p.c)*p.sx,2*hx*p.sx,2*hz*p.sx,p.ya,y0*p.sy,y1*p.sy)}
