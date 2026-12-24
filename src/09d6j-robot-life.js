// ---------- map 2: what a city of transforming robots needs in its streets (V360) ----------
// Ten structures at the scale of a robot (tools/showroom-blender/b280_life.py): turning gate, charging station, repair stand, parts racks, energy
// tanks, signal mast with lanes for both forms, shuttle stop, containers, a statue of gears, cover walls. They stand on the blocks' pavement only.
// prPlan (called by stBuild, when streets, buildings, towers and lamps are fixed) moves nothing: every place is tested against roads, ramps, bridges,
// canals, shafts, decks, buildings, towers, lamps and the other pieces; 5 m along the kerb, a lane before every building's front and aisles stay free.
// Drawing: each model is two instanced meshes (all its metals in one with colour, gloss and shade per corner, and what glows), a full one near the
// camera and a light one further out. The light of a piece's own lamps is baked into its corners (byte 7 of the packed vertex); what they throw on
// the pavement goes into the street light picture (09d6g).
const RLF={T:[],P:[],H:new Map(),G:null,R0:170,R1:900,cap:[26,420],last:[1e9,0,0,0,0,0,0],fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),stat:null};
// colour, metalness, roughness
const PR_COL={gun:[0x22272d,.55,.46],dark:[0x0e1114,.35,.5],steel:[0x4b5359,.7,.36],conc:[0x4d4c48,0,.88],brass:[0xa8501c,.25,.44],red:[0x6e1a14,.25,.5],blue:[0x1e4c64,.3,.46],panel:[0xffffff,.25,.5],grass:[0x0b0c0d,0,.8],
  paintW:[0x9c9c96,0,.7],paintY:[0xa67414,0,.62],chrome:[0x7d858c,.85,.22],leaf:[0x30383a,.2,.6]},PR_GL={glowA:0xe8923c,glowC:0x49b9ca,glowW:0xe2cda8,glowR:0xc03a30};
// what stands where: weight by district, room it keeps to its own kind, where in the block (s: along a street, y: in a yard, c: at a crossing), light on the pavement [x, z, reach, strength, colour]
const PR_W=[1,.86,.62],PR_C=[.34,.86,1],PR_A=[1,.55,.2],PR_K={
  b280:{at:'s',ap:150,e:1,z:{core:1.5,mid:1.2,slab:1.3,old:.7,ind:.7,hab:1.3,park:.8},L:[[0,0,17,.85,PR_C]],S:[[-7,-1,6.5,5,.3,[.6,.33,.12]],[7,-1,6.5,5,.3,[.12,.36,.42]]]},
  b281:{at:'s',ap:230,z:{core:1.3,mid:1.4,slab:1.4,old:.9,ind:.8,hab:1.6,park:.9},L:[[-6,-3,19,.95,PR_W],[7,-3,17,.85,PR_W]],S:[[-7,-6,11.4,.5,2.6,[.5,.43,.32]],[5,-6,11.4,.5,2.6,[.5,.43,.32]]]},
  b282:{at:'sy',ap:170,z:{core:.5,mid:1.1,slab:.7,old:1.4,ind:1.6,hab:.6,park:.3},L:[[0,-2,18,.8,PR_W]]},
  b283:{at:'s',ap:170,z:{core:.7,mid:1.3,slab:.9,old:1.6,ind:1.,hab:.8,park:.3},L:[[0,-6,16,.8,PR_A]],S:[[-2.3,-3,9.2,.4,2.4,[.5,.3,.12]]]},
  b284:{at:'sy',ap:120,z:{core:.2,mid:.5,slab:.4,old:.6,ind:2.4,hab:.4,park:.1},L:[[0,-5,14,.5,PR_C]],S:[[-2.9,-4.2,2.8,.4,1.6,[.1,.3,.35]]]},
  b285:{at:'c',ap:60,z:{core:1,mid:1,slab:1,old:.8,ind:1,hab:1,park:.8},L:[]},
  b286:{at:'s',ap:260,z:{core:1.4,mid:1.1,slab:1.3,old:.8,ind:.6,hab:1.6,park:1.2},L:[[0,-2,17,.75,PR_W]],S:[[-1.2,-3.6,10.3,.5,2.8,[.42,.38,.3]]]},
  b287:{at:'sy',ap:70,z:{core:.1,mid:.35,slab:.2,old:.6,ind:3,hab:.2,park:.05},L:[]},
  b288:{at:'y',ap:900,z:{core:2,mid:.8,slab:1.,old:.5,ind:.2,hab:1.4,park:3},L:[[0,0,17,.7,PR_A]]},
  b289:{at:'sy',ap:120,z:{core:1.4,mid:1.2,slab:1.3,old:1.1,ind:.9,hab:1.6,park:2},L:[[0,0,11,.4,PR_W]]}};
const PR_PAINT=[0x8c3d1c,0x1f4f66,0x5d6468,0x7a2a1d,0x3e5148,0x8f6a1e];
function*prPlan(q){const t0=performance.now(),D=bcData(),T=RLF.T,P=RLF.P;let sd=280280;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(const n in PR_K){const m=D[n]&&D[n].meta;if(!m)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,h=0;for(const [x,z,a,b,,y1] of m.box){x0=Math.min(x0,x-a);x1=Math.max(x1,x+a);z0=Math.min(z0,z-b);z1=Math.max(z1,z+b);h=Math.max(h,y1)}
    T.push({bl:n,k:PR_K[n],box:m.box,w:x1-x0,d:z1-z0,ox:(x0+x1)/2,oz:(z0+z1)/2,h,r:Math.hypot(x1-x0,z1-z0)/2,n:0})}
  OW2.life=RLF;if(!T.length)return;
  const HS=300,key=(x,z)=>Math.floor(x/HS)*100000+Math.floor(z/HS),box=TW_OB,seg=(ax,az,bx,bz,w,e)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e);
  // everything long, and the lamps, in a 300 m grid
  const LN=new Map(),lay=(ax,az,bx,bz,w,e)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/120)),o=seg(ax,az,bx,bz,w,e),S=new Set();for(let t=0;t<=n;t++){const x=lerp(ax,bx,t/n),z=lerp(az,bz,t/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)S.add(key(x+a*HS,z+b*HS))}for(const k of S){if(!LN.has(k))LN.set(k,[]);LN.get(k).push(o)}};
  for(const s of OW2.sl)lay(s[0],s[1],s[3],s[4],2*s[6]+14,10);for(const s of OW2.ob)lay(s[0],s[1],s[2],s[3],s[4]+8,8);for(const s of OW2.CAN)lay(s[0],s[1],s[2],s[3],84,20);yield;
  const LA=new Map();for(const l of ST.R)if(l.m){const k=key(l.x,l.z);if(!LA.has(k))LA.set(k,[]);LA.get(k).push(l)}
  const DK=new Set(),ZN=new Map(),ck=(x,z)=>Math.round(x)+'|'+Math.round(z);for(const C of OW2.cells){ZN.set(ck(C.x,C.z),C.t);if(C.E>0&&!C.cut||C.lift||C.y>1)DK.add(ck(C.x,C.z))}
  const QH=new Map(),near=(x,z,r,f)=>{for(let i=Math.floor((x-r)/HS);i<=Math.floor((x+r)/HS);i++)for(let j=Math.floor((z-r)/HS);j<=Math.floor((z+r)/HS);j++)for(const o of QH.get(i*100000+j)||[])if(f(o))return true;return false};
  let nb=0;const st=RLF.stat={blocks:0};
  for(const [X,Z,A,W,H,Y] of OW2.blk){if(Y>1||W<44||H<44||q.octR(X,Z)>6300||q.octR(X,Z)<OW2.stair[2]-120)continue;const id=ck(X,Z);if(DK.has(id))continue;if(++nb%12===0)yield;st.blocks++;
    const zn=ZN.get(id)||'mid',ca=Math.cos(A),sa=Math.sin(A),R=Math.hypot(W,H)/2,O=[],add=o=>{if(Math.hypot(o[0]-X,o[1]-Z)<R+Math.hypot(o[4],o[5]))O.push(o)},IW=(u,v)=>[X+u*ca+v*sa,Z-u*sa+v*ca];
    // what is there: other streets with their kerb strip, long things, buildings and towers with an aisle, their fronts, lamps
    const se=new Set();for(let i=Math.floor((X-R)/HS);i<=Math.floor((X+R)/HS);i++)for(let j=Math.floor((Z-R)/HS);j<=Math.floor((Z+R)/HS);j++){const k=i*100000+j;
      for(const n of OW2.rh.get(k)||[])if(!se.has(n)){se.add(n);const r=OW2.rd[n];if(r[5]<17)add(seg(r[0],r[1],r[2],r[3],r[4]+9.9,0))}
      for(const o of LN.get(k)||[])if(!se.has(o)){se.add(o);add(o)}for(const l of LA.get(k)||[])add([l.x,l.z,l.dx,-l.dz,3.2,2.9,3]);for(const o of QH.get(k)||[])add(o[0])}
    for(let i=Math.floor((X-R-160)/400);i<=Math.floor((X+R+160)/400);i++)for(let j=Math.floor((Z-R-160)/400);j<=Math.floor((Z+R+160)/400);j++)for(const n of OW2BL.H.get(i*100000+j)||[]){const p=OW2BL.P[n],t=OW2BL.T[p[0]];if(p[2]>18)continue;
      {const o=box(p[5],p[6],p[4],t.w,t.d);o.push(2);add(o)}const c=Math.cos(p[4]),s=Math.sin(p[4]),e=t.d/2+7;add(box(p[5]-s*e,p[6]-c*e,p[4],Math.min(t.w+4,24),15))}
    for(let i=Math.floor((X-R-70)/500);i<=Math.floor((X+R+70)/500);i++)for(let j=Math.floor((Z-R-70)/500);j<=Math.floor((Z+R+70)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k],w=t.w*p.sx,d=t.d*p.sx;
      {const o=box(p.x,p.z,p.ya,w,d);o.push(2);add(o)}add(box(p.x,p.z,p.ya,24,d+30));add(box(p.x,p.z,p.ya,w+30,24))}
    // gap: aisle to other pieces, gb: to a building's side or back (both for the two sides together)
    const free=(x,z,a,w,d,gap,gb=6)=>{const B=[box(x,z,a,w,d),box(x,z,a,w+gap,d+gap),box(x,z,a,w+gb,d+gb)];for(const o of O){const dx=o[0]-x,dz=o[1]-z,e=B[o[6]===1||o[6]===2?o[6]:0],m=e[4]+e[5]+o[4]+o[5];if(dx*dx+dz*dz<m*m&&TW_LAP(e,o))return false}
      const r=Math.hypot(w,d)/2;return !(q.inShaft(x,z,r+3)||q.nearEX(x,z,r)||q.octR(x,z)<OW2.stair[2]+10+r)};
    const put=(k,x,z,a)=>{const t=T[k],c=Math.cos(a),s=Math.sin(a),o=box(x,z,a,t.w,t.d);o.push(1);/* a piece: others keep a gap to it */O.push(o);const e=[o,k,x,z],h=key(x,z);if(!QH.has(h))QH.set(h,[]);QH.get(h).push(e);
      P.push({k,x:x-(t.ox*c+t.oz*s),z:z-(-t.ox*s+t.oz*c),y:Y+.7,ya:a,c,s,tone:.85+rnd()*.3,col:PR_PAINT[Math.floor(rnd()*PR_PAINT.length)]});t.n++};
    // pick a kind for a spot: weight of the district, less where its like stands near
    const pick=(at,x,z,end,try1)=>{const L=[];let tot=0;T.forEach((t,k)=>{if(!t.k.at.includes(at))return;const w=(t.k.z[zn]||0)*(t.k.e?end?1.7:.5:1);if(!w||near(x,z,t.k.ap,o=>o[1]===k&&Math.hypot(o[2]-x,o[3]-z)<t.k.ap))return;L.push([k,w]);tot+=w});
      while(L.length){let g=rnd()*tot,m=0;for(;m<L.length-1;m++){g-=L[m][1];if(g<=0)break}const [k,w]=L.splice(m,1)[0];tot-=w;if(try1(k,T[k]))return true}return false};
    // four sides, seen from the street: the front looks out over the kerb
    const S=[[0,H/2,W],[-PI/2,W/2,H],[PI,H/2,W],[PI/2,W/2,H]],at=(ph,e,s,n)=>{const c=Math.cos(ph),k=Math.sin(ph),u=s*c+(n-e)*k,v=-s*k+(n-e)*c;return IW(u,v)};
    // the turning gate needs a way in and a way out: along the kerb, or from the street into the yard behind it
    const gate=(k,t,s,ph,e,L,ya)=>{for(const f of[0,14,-14]){let l=t.d+15;if(l+11.2<L){const s1=clamp(s+f,-L/2+5.6+l/2,L/2-5.6-l/2),[x,z]=at(ph,e,s1,5.6+t.w/2);if(free(x,z,ya,l,t.w,6)){put(k,x,z,ya+PI/2);return true}}
        l=t.w;const s1=clamp(s+f,-L/2+5.6+l/2,L/2-5.6-l/2),[x,z]=at(ph,e,s1,5.6+t.d/2+6);if(l+11.2<L&&free(x,z,ya,l,t.d+12,6)){const [x1,z1]=at(ph,e,s1,5.6+t.d/2);put(k,x1,z1,ya);return true}}return false};
    S.forEach(([ph,e,L],i)=>{const ya=A+ph;
      // the mast at the corner, its arm over the walking strip
      const mk=T.findIndex(t=>t.bl==='b285');if(mk>=0&&rnd()<.6){const t=T[mk],g=t.box[0],[x,z]=at(ph,e,-L/2+7,5.9),[mx,mz]=at(ph,e,-L/2+7,5.9+t.oz),arm=box(mx,mz,ya,t.w+1,t.d);
        if(!near(x,z,60,o=>o[1]===mk&&Math.hypot(o[2]-x,o[3]-z)<60)&&free(x,z,ya,2*g[2],2*g[3],10,2.4)&&!O.some(o=>o[6]&&Math.hypot(o[0]-mx,o[1]-mz)<9+o[4]+o[5]&&TW_LAP(arm,o)))put(mk,mx,mz,ya)}
      const n=Math.max(1,Math.round(L/62)),o=rnd();for(let j=0;j<n;j++){if(rnd()<.1)continue;const s=(j+.5+(o-.5)*.5)/n*L-L/2;
        const [px,pz]=at(ph,e,s,14);pick('s',px,pz,j===0||j===n-1,(k,t)=>{if(t.k.e)return gate(k,t,s,ph,e,L,ya);for(const f of[0,14,-14])for(const g of[5.6,11]){const s1=clamp(s+f,-L/2+5.6+t.w/2,L/2-5.6-t.w/2);if(t.w+11.2>L)return false;const [x,z]=at(ph,e,s1,g+t.d/2);if(free(x,z,ya,t.w,t.d,14)){put(k,x,z,ya);return true}}return false})}});
    // the yard: only where there is room for more than the piece
    const m=Math.min(4,Math.floor(W*H/9000));for(let j=0;j<m;j++)for(let f=0;f<3;f++){const u=(rnd()-.5)*(W-60),v=(rnd()-.5)*(H-60),[x,z]=IW(u,v),a=A+Math.floor(rnd()*4)*PI/2;if(!free(x,z,a,10,10,20))continue;if(pick('y',x,z,0,(k,t)=>{if(!free(x,z,a,t.w+8,t.d+8,14))return false;put(k,x,z,a);return true}))break}}
  P.forEach((p,i)=>{const k=Math.floor(p.x/300)*100000+Math.floor(p.z/300);if(!RLF.H.has(k))RLF.H.set(k,[]);RLF.H.get(k).push(i)});
  Object.assign(st,{all:P.length,by:T.map(t=>t.bl+':'+t.n).join(' '),ms:Math.round(performance.now()-t0)})}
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
    a[k]=p.c;a[k+1]=0;a[k+2]=-p.s;a[k+3]=0;a[k+4]=0;a[k+5]=1;a[k+6]=0;a[k+7]=0;a[k+8]=p.s;a[k+9]=0;a[k+10]=p.c;a[k+11]=0;a[k+12]=p.x-OW2X;a[k+13]=p.y;a[k+14]=p.z-OW2Z;a[k+15]=1;_prC.setHex(p.col).convertSRGBToLinear().multiplyScalar(p.tone);_prC.toArray(l.C.array,o*3)}
  for(const t of RLF.T)if(t.L)for(const l of t.L){if(l.n)for(const [A,s] of[[l.A,16],[l.C,3]]){A.updateRange.offset=0;A.updateRange.count=l.n*s;A.needsUpdate=true}for(const I of l.M){I.count=l.n;I.visible=l.n>0}}}
// colliders: the boxes of each piece, turned and moved
function prCols(rb){for(const p of RLF.P)for(const [x,z,hx,hz,y0,y1] of RLF.T[p.k].box)rb(p.x+x*p.c+z*p.s,p.z-x*p.s+z*p.c,2*hx,2*hz,p.ya,p.y+y0,p.y+y1)}
