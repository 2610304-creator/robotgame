// ---------- map 2: what a city of transforming robots needs in its streets (V360, places of a real city V361) ----------
// Models: tools/showroom-blender/b280_life.py, no letters on any. Service stations stand on the lots the plan keeps for them (OW2.svc), a turning
// ring lies beside the stairs of the stations of the air train (OW2.tst), traffic lights stand at crossings, containers, tanks and cover walls in
// the yards of industrial blocks, the gears in the middle of parks.
// prPlan (called by stBuild) tests every place against roads, ramps, bridges, canals, shafts, buildings, towers, lamps and the other pieces; lamps
// on a service station or in its driveways are left out. Each model is two instanced meshes (metals with colour, gloss and baked light per corner;
// what glows), a full one near the camera and a light one further out. Its light on the pavement goes into the street light picture (09d6g).
const RLF={T:[],P:[],H:new Map(),G:null,R0:170,R1:900,cap:[26,420],last:[1e9,0,0,0,0,0,0],fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),stat:null};
// colour, metalness, roughness
const PR_COL={gun:[0x22272d,.55,.46],dark:[0x0e1114,.35,.5],steel:[0x4b5359,.7,.36],conc:[0x4d4c48,0,.88],brass:[0xa8501c,.25,.44],red:[0x6e1a14,.25,.5],blue:[0x1e4c64,.3,.46],panel:[0xffffff,.25,.5],grass:[0x0b0c0d,0,.8],
  paintW:[0x9c9c96,0,.7],paintY:[0xa67414,0,.62],chrome:[0x7d858c,.85,.22],leaf:[0x30383a,.2,.6]},PR_GL={glowA:0xe8923c,glowC:0x49b9ca,glowW:0xe2cda8,glowR:0xd8382a,glowG:0x35c88a};
// light on the pavement round a piece, L [x, z, reach, strength, colour]; its mirror image in wet stones, S [x, z, height, half height, width, colour]
const PR_W=[1,.86,.62],PR_C=[.34,.86,1],PR_A=[1,.55,.2],PR_K={
  b280:{L:[[0,0,12,.5,PR_C]]},
  b281:{L:[[-20,-25,22,.8,PR_W],[0,-25,22,.8,PR_W],[21,-25,18,.6,PR_C],[33,8,12,.5,PR_W]],S:[[-17,-19.5,10.5,.5,3,[.2,.17,.13]],[1,-19.5,10.5,.5,3,[.2,.17,.13]]]},
  b282:{L:[]},b283:{L:[]},
  b284:{L:[[0,-5,14,.5,PR_C]],S:[[-2.9,-4.2,2.8,.4,1.6,[.1,.3,.35]]]},
  b285:{L:[]},b287:{L:[]},
  b288:{L:[[0,0,17,.7,PR_A]]},
  b289:{L:[[0,0,11,.4,PR_W]]}};
const PR_PAINT=[0x8c3d1c,0x1f4f66,0x5d6468,0x7a2a1d,0x3e5148,0x8f6a1e];
function*prPlan(q){const t0=performance.now(),D=bcData(),T=RLF.T,P=RLF.P,K={};let sd=280280;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(const n in PR_K){const m=D[n]&&D[n].meta;if(!m)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,h=0;for(const [x,z,a,b,,y1] of m.box||[]){x0=Math.min(x0,x-a);x1=Math.max(x1,x+a);z0=Math.min(z0,z-b);z1=Math.max(z1,z+b);h=Math.max(h,y1)}
    if(h<=0){x0=z0=-7.6;x1=z1=7.6;h=.6}/* what one only walks over */K[n]=T.length;T.push({bl:n,k:PR_K[n],box:m.box||[],w:x1-x0,d:z1-z0,ox:(x0+x1)/2,oz:(z0+z1)/2,h,r:Math.hypot(x1-x0,z1-z0)/2,n:0})}
  OW2.life=RLF;if(!T.length)return;
  const HS=300,key=(x,z)=>Math.floor(x/HS)*100000+Math.floor(z/HS),box=TW_OB,seg=(ax,az,bx,bz,w,e)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e),
    // a piece with the origin of its model at x, z
    set=(n,x,z,a,y=.7,sz=1)=>{const t=T[K[n]],c=Math.cos(a),s=Math.sin(a);P.push({k:K[n],x,z,y,ya:a,c,s,sz,tone:.85+rnd()*.3,col:PR_PAINT[Math.floor(rnd()*PR_PAINT.length)]});t.n++},
    roads=function*(x,z){for(const n of OW2.rh.get(key(x,z))||[])if(OW2.rd[n][5]<1)yield OW2.rd[n]};
  // ---- service stations on the lots of the plan; driveways run out to the kerb ----
  const SV=[];for(const {x,z,yaw} of K.b281===undefined?[]:OW2.svc||[]){const c=Math.cos(yaw),s=Math.sin(yaw),n0=SV.length;
    for(const u of[-21,21]){const px=x+u*c-22.2*s,pz=z-u*s-22.2*c;let t=60;/* metres out to the nearest road, along the driveway */
      for(const r of roads(px,pz)){const L=Math.hypot(r[2]-r[0],r[3]-r[1]),ux=(r[2]-r[0])/L,uz=(r[3]-r[1])/L,d=(px-r[0])*uz-(pz-r[1])*ux,k=c*ux-s*uz,w=r[7]||r[4],q=(Math.sign(d)*w/2-d)/k;
        if(Math.abs(d)>w/2&&q>=0&&q<t){const l=(px-s*q-r[0])*ux+(pz-c*q-r[1])*uz;if(l>-2&&l<L+2)t=q}}
      if(t>40)continue;const o=t-.1;if(o>.5)set('b282',px,pz,yaw,.7,o);if(o>-.1)set('b283',px-s*o,pz-c*o,yaw);SV.push([px-s*(t/2),pz-c*(t/2),yaw,12,t+6])}
    if(SV.length>n0){set('b281',x,z,yaw);SV.push([x,z,yaw,60,44])}/* a lot no road leads to stays empty */}
  if(SV.length){const R=ST.R,B=SV.map(o=>box(...o)),n=R.length;let j=0;for(const l of R)if(!l.m||!B.some(o=>TW_LAP(o,box(l.x,l.z,0,3,3))))R[j++]=l;R.length=j;RLF.off=n-j}
  // everything long, and the lamps, in a 300 m grid
  const LN=new Map(),lay=(ax,az,bx,bz,w,e)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/120)),o=seg(ax,az,bx,bz,w,e),S=new Set();for(let t=0;t<=n;t++){const x=lerp(ax,bx,t/n),z=lerp(az,bz,t/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)S.add(key(x+a*HS,z+b*HS))}for(const k of S){if(!LN.has(k))LN.set(k,[]);LN.get(k).push(o)}};
  for(const s of OW2.sl)lay(s[0],s[1],s[3],s[4],2*s[6]+14,10);for(const s of OW2.ob)lay(s[0],s[1],s[2],s[3],s[4]+8,8);for(const s of OW2.CAN)lay(s[0],s[1],s[2],s[3],84,20);yield;
  const LA=new Map();for(const l of ST.R)if(l.m){const k=key(l.x,l.z);if(!LA.has(k))LA.set(k,[]);LA.get(k).push(l)}
  const QH=new Map(),keep=(o,x,z)=>{o.push(1);const h=key(x,z);if(!QH.has(h))QH.set(h,[]);QH.get(h).push(o)};for(const o of SV)keep(box(...o),o[0],o[1]);for(const o of OW2.tob||[])keep(o.slice(0,6),o[0],o[1]);
  // what stands within R of a place; mr: strip kept free along roads
  const about=(X,Z,R,mr)=>{const O=[],add=o=>{if(Math.hypot(o[0]-X,o[1]-Z)<R+Math.hypot(o[4],o[5]))O.push(o)},se=new Set();
    for(let i=Math.floor((X-R)/HS);i<=Math.floor((X+R)/HS);i++)for(let j=Math.floor((Z-R)/HS);j<=Math.floor((Z+R)/HS);j++){const k=i*100000+j;
      for(const n of OW2.rh.get(k)||[])if(!se.has(n)){se.add(n);const r=OW2.rd[n];if(r[5]<17)add(seg(r[0],r[1],r[2],r[3],(r[7]||r[4])+mr,0))}
      for(const o of LN.get(k)||[])if(!se.has(o)){se.add(o);add(o)}for(const l of LA.get(k)||[])add([l.x,l.z,l.dx,-l.dz,3.2,2.9,3])}
    for(let i=Math.floor((X-R)/HS)-1;i<=Math.floor((X+R)/HS)+1;i++)for(let j=Math.floor((Z-R)/HS)-1;j<=Math.floor((Z+R)/HS)+1;j++)for(const o of QH.get(i*100000+j)||[])add(o);
    for(let i=Math.floor((X-R-160)/400);i<=Math.floor((X+R+160)/400);i++)for(let j=Math.floor((Z-R-160)/400);j<=Math.floor((Z+R+160)/400);j++)for(const n of OW2BL.H.get(i*100000+j)||[]){const p=OW2BL.P[n],t=OW2BL.T[p[0]];if(p[2]>18)continue;
      {const o=box(p[5],p[6],p[4],t.w,t.d);o.push(2);add(o)}const c=Math.cos(p[4]),s=Math.sin(p[4]),e=t.d/2+7;add(box(p[5]-s*e,p[6]-c*e,p[4],Math.min(t.w+4,24),15))}
    for(let i=Math.floor((X-R-70)/500);i<=Math.floor((X+R+70)/500);i++)for(let j=Math.floor((Z-R-70)/500);j<=Math.floor((Z+R+70)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k],w=t.w*p.sx,d=t.d*p.sx;
      {const o=box(p.x,p.z,p.ya,w,d);o.push(2);add(o)}add(box(p.x,p.z,p.ya,24,d+30));add(box(p.x,p.z,p.ya,w+30,24))}return O},
    // gap: aisle to other pieces, gb: to a building's side or back
    free=(O,x,z,a,w,d,gap=0,gb=6)=>{const B=[box(x,z,a,w,d),box(x,z,a,w+gap,d+gap),box(x,z,a,w+gb,d+gb)];for(const o of O){const dx=o[0]-x,dz=o[1]-z,e=B[o[6]===1||o[6]===2?o[6]:0],m=e[4]+e[5]+o[4]+o[5];if(dx*dx+dz*dz<m*m&&TW_LAP(e,o))return false}
      const r=Math.hypot(w,d)/2;return !(q.inShaft(x,z,r+3)||q.nearEX(x,z,r)||q.octR(x,z)<OW2.stair[2]+10+r)},
    // a corner point on the pavement of a block at street level, m inside its edge
    onBlk=(x,z,m)=>(OW2.bh.get(key(x,z))||[]).some(i=>{const b=OW2.blk[i],c=Math.cos(b[2]),s=Math.sin(b[2]),dx=x-b[0],dz=z-b[1];return b[5]<1&&Math.abs(dx*c-dz*s)<b[3]/2-m&&Math.abs(dx*s+dz*c)<b[4]/2-m});
  // ---- a turning ring beside the stairs of a station: at the nearest free place on the pavement ----
  if(K.b280!==undefined){const C=[];for(let u=-33;u<=33;u+=3)for(let v=-33;v<=33;v+=3){const d=Math.hypot(u,v);if(d>12&&d<34)C.push([u,v,d])}C.sort((a,b)=>a[2]-b[2]);
    for(const {x,z,yaw} of OW2.tst||[]){const O=about(x,z,50,1),c=Math.cos(yaw),s=Math.sin(yaw);for(const [u,v] of C){const X=x+u*c+v*s,Z=z-u*s+v*c;
      if(![[-7.7,-7.7],[7.7,-7.7],[7.7,7.7],[-7.7,7.7]].every(([a,b])=>onBlk(X+a*c+b*s,Z-a*s+b*c,.4))||!free(O,X,Z,yaw,15.2,15.2,1,2))continue;set('b280',X,Z,yaw);keep(box(X,Z,yaw,15.2,15.2),X,Z);break}}}yield;
  // ---- traffic lights: at crossings of two streets, on the far right corner of two opposite ways, the arm over the lanes ----
  if(K.b285!==undefined){const CR=[],CH=new Map(),nearC=(x,z,r)=>{for(let i=Math.floor((x-r)/HS);i<=Math.floor((x+r)/HS);i++)for(let j=Math.floor((z-r)/HS);j<=Math.floor((z+r)/HS);j++)for(const o of CH.get(i*100000+j)||[])if(Math.hypot(o[0]-x,o[1]-z)<r)return true;return false};
    const wd=r=>r[7]||r[4];let n=0;for(let i=0;i<OW2.rd.length;i++){const A=OW2.rd[i],wa=wd(A);if(++n%300===0)yield;if(A[5]>1||wa<25)continue;const La=Math.hypot(A[2]-A[0],A[3]-A[1]);if(La<20)continue;const ax=(A[2]-A[0])/La,az=(A[3]-A[1])/La,S=new Set();
      for(let t=0;t<La+150;t+=150)for(const j of OW2.rh.get(key(A[0]+ax*Math.min(t,La),A[1]+az*Math.min(t,La)))||[]){if(j===i||S.has(j))continue;S.add(j);const B=OW2.rd[j],wb=wd(B);if(B[5]>1||wb>wa||wb===wa&&j>i||wb<17)continue;const Lb=Math.hypot(B[2]-B[0],B[3]-B[1]);if(Lb<20)continue;
        const bx=(B[2]-B[0])/Lb,bz=(B[3]-B[1])/Lb,cr=ax*bz-az*bx;if(Math.abs(cr)<.9)continue;const dx=B[0]-A[0],dz=B[1]-A[1],u=(dx*bz-dz*bx)/cr,v=(dx*az-dz*ax)/cr;if(u<-wa||u>La+wa||v<-wa||v>Lb+wa)continue;
        CR.push([A[0]+ax*u,A[1]+az*u,wa,wb,bx,bz])}}
    CR.sort((a,b)=>b[2]+b[3]-a[2]-a[3]);let made=0;
    for(const [x,z,wa,wb,bx,bz] of CR){if(++n%60===0)yield;const o=q.octR(x,z);if(o>8600||o<OW2.stair[2]+60||nearC(x,z,wa>=60?230:400))continue;
      const O=about(x,z,wa/2+wb/2+30,0);let m=0;
      for(const e of[1,-1]){const dx=bx*e,dz=bz*e,rx=-dz,rz=dx,X=x+dx*(wa/2+1.9)+rx*(wb/2+1.9),Z=z+dz*(wa/2+1.9)+rz*(wb/2+1.9),ya=Math.atan2(dx,dz);
        if(!onBlk(X,Z,.9)||!free(O,X,Z,ya,2.2,2.2,4,3))continue;const c=Math.cos(ya),s=Math.sin(ya);/* the arm runs to the model's +x: nothing may stand in it */
        if(O.some(o=>(o[6]||o[4]<=3.3&&o[5]<=3)&&TW_LAP(box(X+c*5,Z-s*5,ya,11,3),o)))continue;set('b285',X,Z,ya);keep(box(X,Z,ya,3,3),X,Z);m++}
      if(m){made+=m;const k=key(x,z);if(!CH.has(k))CH.set(k,[]);CH.get(k).push([x,z])}}}
  // ---- yards of industrial blocks: rows of containers, tanks, cover; parks: the gears in the middle ----
  let nb=0;for(const C of OW2.cells){const zn=C.t,X=C.x,Z=C.z,A=C.a,W=C.w,H=C.d,o=q.octR(X,Z);if(zn!=='ind'&&zn!=='park'||C.y>1||W<60||H<60||C.seam||C.lift||C.E>0||o>8600||o<OW2.stair[2])continue;if(++nb%10===0)yield;
    const c=Math.cos(A),s=Math.sin(A),IW=(u,v)=>[X+u*c+v*s,Z-u*s+v*c],O=about(X,Z,Math.hypot(W,H)/2,9.9),
      lay1=(n,x,z,a,g=0)=>{const t=T[K[n]],b=box(x,z,a,t.w+g,t.d+g),C=Math.cos(a),S=Math.sin(a);set(n,x-(t.ox*C+t.oz*S),z-(-t.ox*S+t.oz*C),a);keep(b,x,z);O.push(b)};
    if(zn==='park'){if(K.b288!==undefined&&rnd()<.6&&free(O,X,Z,A,26,26,8,8))lay1('b288',X,Z,A,8);continue}
    // a group of n like pieces in a row (pitch p, piece w x d), its long side along the block; nearest to the middle of the yard first
    const group=(n,k,p,gap)=>{const t=T[K[n]];if(!t)return false;for(const m of k)for(const tu of[0,1]){const w=t.w,d=p*(m-1)+t.d,hu=(tu?d:w)/2,hv=(tu?w:d)/2,a=A+tu*PI/2,mu=W/2-21-hu,mv=H/2-21-hv;if(mu<0||mv<0)continue;const C=[];
        for(let u=-Math.floor(mu/8);u*8<=mu;u++)for(let v=-Math.floor(mv/8);v*8<=mv;v++)C.push([u*8,v*8]);C.sort((e,f)=>Math.hypot(...e)-Math.hypot(...f));
        for(const [u,v] of C){const [x,z]=IW(u,v);if(!free(O,x,z,a,w,d,gap,9))continue;const ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<m;i++){const o=(i-(m-1)/2)*p;lay1(n,x+o*sa,z+o*ca,a)}return true}}return false};
    const r=rnd();if(r<.75)group('b287',r<.35?[4,3,2]:[3,2],10.7,14);if(r<.3||r>.75)group('b284',[1],0,14);if(rnd()<.3)group('b289',[1],0,14)}
  P.forEach((p,i)=>{const k=Math.floor(p.x/300)*100000+Math.floor(p.z/300);if(!RLF.H.has(k))RLF.H.set(k,[]);RLF.H.get(k).push(i)});
  RLF.stat={all:P.length,by:T.map(t=>t.bl+':'+t.n).join(' '),lampsOff:RLF.off||0,ms:Math.round(performance.now()-t0)}}
// what the pieces' lamps throw on the pavement: for the street light picture (add: see stLights), and their mirror image in the wet stones (streaks of 09d6g)
function prLights(add){for(const p of RLF.P){const K=RLF.T[p.k].k,X=(x,z)=>p.x+x*p.c+z*p.s,Z=(x,z)=>p.z-x*p.s+z*p.c;for(const [x,z,r,k,c] of K.L)add(X(x,z)-OW2X,Z(x,z)-OW2Z,r,0,c,k,.04);
  for(const [x,z,h,hh,w,c] of K.S||[])ST.R.push({x:X(x,z),z:Z(x,z),dx:0,dz:0,h,fl:0,c,w,hh,m:false,p:true})}}
// ---- drawing ----
// a packed model as two geometries: [metals, glow]; pk: baked light warm, cool, metalness, roughness; colour alpha apart as pt: takes the piece's own paint
function prGeo(b){const src=r=>b.u.subarray(b.o+r[0],b.o+r[0]+r[1]),G=[[],[]],q=b.s/32767,c=new THREE.Color();for(const m of b.parts[0].mats){const vs=new Uint8Array(m.nv*m.st),ib=new Uint32Array(m.ni);SH_MOPT.decodeVertexBuffer(vs,m.nv,m.st,src(m.v));SH_MOPT.decodeIndexBuffer(new Uint8Array(ib.buffer),m.ni,4,src(m.i));G[m.m.startsWith('glow')?1:0].push([m,vs,ib])}
  return G.map((L,gl)=>{let nv=0,ni=0;for(const [m] of L){nv+=m.nv;ni+=m.ni}if(!nv)return null;const P=new Float32Array(nv*3),C=new Float32Array(nv*3),K=new Uint8Array(nv*4),F=new Uint8Array(nv),I=new Uint16Array(ni);let o=0,e=0;
    for(const [m,vs,ib] of L){const dv=new DataView(vs.buffer),pc=PR_COL[m.m]||PR_COL.gun;c.setHex(gl?PR_GL[m.m]||0xffffff:pc[0]);if(!gl)c.convertSRGBToLinear();
      for(let i=0;i<m.nv;i++){const a=i*m.st,k=o+i,s=gl?1:vs[a+6]/255;for(let j=0;j<3;j++)P[k*3+j]=dv.getInt16(a+j*2,true)*q;C[k*3]=c.r*s;C[k*3+1]=c.g*s;C[k*3+2]=c.b*s;K[k*4]=(vs[a+7]>>4)*17;K[k*4+1]=(vs[a+7]&15)*17;K[k*4+2]=pc[1]*255;K[k*4+3]=pc[2]*255;F[k]=m.m==='panel'?255:0}
      for(let i=0;i<ib.length;i++)I[e+i]=ib[i]+o;o+=m.nv;e+=m.ni}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(C,3));
    if(!gl){g.setAttribute('pk',new THREE.BufferAttribute(K,4,true));g.setAttribute('pt',new THREE.BufferAttribute(F,1,true))}return g})}
// dirt and rain marks from the same noise as the walls, darker at the foot; the light of the piece's lamps on top
function prMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:1,roughness:1,envMapIntensity:.75});m.customProgramCacheKey=()=>'prlife';
  m.onBeforeCompile=s=>{s.uniforms.tMac={value:shMacro()};
    s.vertexShader='attribute vec4 pk;attribute float pt;varying vec4 vPK;varying vec3 vPL,vPN;\n'+s.vertexShader.replace('#include <color_vertex>',`vColor=color;vPK=pk;vPL=position;vPN=normal;
    #ifdef USE_INSTANCING_COLOR
    vColor*=mix(vec3(1.),instanceColor,pt);
    #endif`);
    s.fragmentShader='uniform sampler2D tMac;varying vec4 vPK;varying vec3 vPL,vPN;vec3 prB;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 pa=abs(vPN);vec2 pq=pa.y>.7?vPL.xz:vec2(pa.x>pa.z?vPL.z:vPL.x,vPL.y);vec4 pn=texture2D(tMac,pq*.043+.21),pm=texture2D(tMac,pq*.21+.6),pr=texture2D(tMac,vec2(pq.x*.37,pq.y*.021)+.4);float ps=pa.y>.7?.5:pr.g;
    vec4 pf=texture2D(tMac,pq*1.37+.13);float pg=mix(pf.g,.5,smoothstep(.02,.12,max(fwidth(pq.x),fwidth(pq.y))));
    diffuseColor.rgb*=mix(.62,1.22,pn.r)*mix(.8,1.16,pm.g)*mix(.7,1.14,ps)*mix(.8,1.2,pg)*mix(.55,1.,smoothstep(-.1,1.3,vPL.y));prB=diffuseColor.rgb;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vPK.w*mix(.66,1.35,pm.r)*mix(.85,1.2,ps)*mix(.86,1.14,pg),.12,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vPK.z;')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(prB*1.5+.012)*(vPK.x*vPK.x*vec3(3.4,2.5,1.55)+vPK.y*vPK.y*vec3(1.05,2.9,3.4));')};
  return wetMat(m,{k:.62,key:'pr'})}
function prBuild(G){if(!RLF.P.length)return;const t0=performance.now(),D=bcData(),mo=prMat(),mg=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});RLF.G=new THREE.Group();G.add(RLF.G);
  const at=(n,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);return a};
  for(const t of RLF.T){if(!t.n)continue;t.L=[0,1].map(j=>{const cap=Math.min(RLF.cap[j],t.n),A=at(cap,16),C=at(cap,3),W=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
    return{cap,A,C,n:0,M:prGeo(D[t.bl+(j?'_l':'')]).map((g,q)=>{if(!g)return null;const I=new THREE.InstancedMesh(g,q?mg:mo,cap);I.instanceMatrix=A;I.instanceColor=q?W:C;I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=!q&&!j;I.position.set(OW2X,0,OW2Z);RLF.G.add(I);return I}).filter(Boolean)}});
    t.tri=t.L.map(l=>l.M.reduce((s,I)=>s+I.geometry.index.count/3,0))}
  RLF.stat.build=Math.round(performance.now()-t0);RLF.stat.tri=RLF.T.map(t=>t.bl+':'+(t.tri||[]).join('/')).join(' ')}
const _prC=new THREE.Color();
// refill the lists when the camera has moved or turned, or every half second
function prTick(){if(!RLF.G)return;const c=camera.position,L=RLF.last,now=performance.now();camera.updateMatrixWorld();const e=camera.matrixWorld.elements;
  if((c.x-L[0])**2+(c.y-L[1])**2+(c.z-L[2])**2<100&&e[8]*L[3]+e[9]*L[4]+e[10]*L[5]>.9985&&now-L[6]<500)return;RLF.last=[c.x,c.y,c.z,e[8],e[9],e[10],now];
  RLF.fr.setFromProjectionMatrix(RLF.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const t of RLF.T)if(t.L)t.L[0].n=t.L[1].n=0;const R=RLF.R1*GOV.far(),sp=RLF.sp;
  if(c.y<900)for(let i=Math.floor((c.x-R)/300);i<=Math.floor((c.x+R)/300);i++)for(let j=Math.floor((c.z-R)/300);j<=Math.floor((c.z+R)/300);j++)for(const n of RLF.H.get(i*100000+j)||[]){const p=RLF.P[n],t=RLF.T[p.k],d=Math.hypot(p.x-c.x,p.z-c.z,c.y-p.y)-t.r;if(d>R||!t.L)continue;
    sp.center.set(p.x,p.y+t.h/2,p.z);sp.radius=t.r+t.h/2+14+.05*Math.max(0,d);if(!RLF.fr.intersectsSphere(sp))continue;const l=t.L[d<RLF.R0&&t.L[0].n<t.L[0].cap?0:1];if(l.n>=l.cap)continue;const o=l.n++,a=l.A.array,k=o*16;
    a[k]=p.c;a[k+1]=0;a[k+2]=-p.s;a[k+3]=0;a[k+4]=0;a[k+5]=1;a[k+6]=0;a[k+7]=0;a[k+8]=p.s*p.sz;a[k+9]=0;a[k+10]=p.c*p.sz;a[k+11]=0;a[k+12]=p.x-OW2X;a[k+13]=p.y;a[k+14]=p.z-OW2Z;a[k+15]=1;_prC.setHex(p.col).convertSRGBToLinear().multiplyScalar(p.tone);_prC.toArray(l.C.array,o*3)}
  for(const t of RLF.T)if(t.L)for(const l of t.L){if(l.n)for(const [A,s] of[[l.A,16],[l.C,3]]){A.updateRange.offset=0;A.updateRange.count=l.n*s;A.needsUpdate=true}for(const I of l.M){I.count=l.n;I.visible=l.n>0}}}
// colliders: the boxes of each piece, turned and moved
function prCols(rb){for(const p of RLF.P)for(const [x,z,hx,hz,y0,y1] of RLF.T[p.k].box)rb(p.x+x*p.c+z*p.s,p.z-x*p.s+z*p.c,2*hx,2*hz,p.ya,p.y+y0,p.y+y1)}
