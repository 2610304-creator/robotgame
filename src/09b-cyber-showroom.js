// ---------- cyber city showroom (open-world mode) ----------
// New concept pieces for a city where transforming robots live, lined up on a transparent glass floor far away
// from the old city (x > 20000 is flat ground for every system), so each one can be walked round and inspected.
const SHX=30000,SHZ=0,SHS=2,SHGAP=40,SHWZ=SHZ-100;// buildings at twice their authored size, gap between them, walkway line in front
const SHOW={built:false,on:false,grp:null,anim:[],items:[],dyn:[]};
// showroom colliders live in their own fine grid (8 m cells, a collider is listed in every cell it overlaps), so a collision query
// near the buildings only looks at the few dozen colliders around it instead of thousands in the coarse 64 m city cells
const SHC=new Map(),SHCS=6,shcK=(i,j)=>i*4096+j;
function shcAdd(c){const x0=c.r?c.cx-c.r:c.x0,x1=c.r?c.cx+c.r:c.x1,z0=c.r?c.cz-c.r:c.z0,z1=c.r?c.cz+c.r:c.z1;
  for(let i=Math.floor((x0+HALF)/SHCS);i<=Math.floor((x1+HALF)/SHCS);i++)for(let j=Math.floor((z0+HALF)/SHCS);j<=Math.floor((z1+HALF)/SHCS);j++){const k=shcK(i,j);let A=SHC.get(k);if(!A)SHC.set(k,A=[]);A.push(c)}}
let SM_=null,SHT=null;
// procedural detail maps (one 4 m tile): panel seams, rivets, vents, scratches and grime -> albedo variation, normal, roughness
function shTex(){if(SHT)return SHT;const N=1024,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c},H=mk(),hx=H.getContext('2d'),A=mk(),ax=A.getContext('2d'),R=mk(),rx=R.getContext('2d');
  let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  hx.fillStyle='#808080';hx.fillRect(0,0,N,N);ax.fillStyle='#d8d8d8';ax.fillRect(0,0,N,N);rx.fillStyle='#7a7a7a';rx.fillRect(0,0,N,N);
  // panels: recursive split of the tile into plates, each slightly raised or sunk, with a dark groove round it
  const panels=[];const split=(x,y,w,h,dep)=>{if(dep>3||w<230||h<230||rnd()<.22*dep){panels.push([x,y,w,h]);return}if(w>h){const c=Math.round(w*(.3+rnd()*.4));split(x,y,c,h,dep+1);split(x+c,y,w-c,h,dep+1)}else{const c=Math.round(h*(.3+rnd()*.4));split(x,y,w,c,dep+1);split(x,y+c,w,h-c,dep+1)}};
  split(0,0,N,N,0);
  for(const [x,y,w,h] of panels){const lv=118+rnd()*22,t=rnd();hx.fillStyle=`rgb(${lv},${lv},${lv})`;hx.fillRect(x+4,y+4,w-8,h-8);
    {const v=222+rnd()*26|0;ax.fillStyle=`rgb(${v},${v},${v})`};ax.fillRect(x+4,y+4,w-8,h-8);rx.fillStyle=`rgb(${110+rnd()*60|0},${110+rnd()*60|0},${110+rnd()*60|0})`;rx.fillRect(x+4,y+4,w-8,h-8);
    hx.strokeStyle='#202020';hx.lineWidth=4;hx.strokeRect(x+2,y+2,w-4,h-4);ax.strokeStyle='#4a4a4a';ax.lineWidth=3;ax.strokeRect(x+2,y+2,w-4,h-4);
    // rivets along the plate edges
    if(t<.6)for(const [px,py,len,hor] of[[x+14,y+14,w-28,1],[x+14,y+h-14,w-28,1],[x+14,y+14,h-28,0],[x+w-14,y+14,h-28,0]])for(let k=0;k<=len;k+=26){const cx=hor?px+k:px,cy=hor?py:py+k,g=hx.createRadialGradient(cx-1,cy-1,0,cx,cy,5);g.addColorStop(0,'#e8e8e8');g.addColorStop(1,'#80808000');hx.fillStyle=g;hx.beginPath();hx.arc(cx,cy,5,0,7);hx.fill();ax.fillStyle='#b0b0b0';ax.beginPath();ax.arc(cx,cy,3,0,7);ax.fill()}
    // vent slots on some plates
    if(t>.8&&w>160&&h>100){for(let k=0;k<6;k++){const vy=y+h*.25+k*12;hx.fillStyle='#303030';hx.fillRect(x+w*.2,vy,w*.6,6);ax.fillStyle='#202020';ax.fillRect(x+w*.2,vy,w*.6,6)}}}
  // scratches and grime
  for(let k=0;k<900;k++){const x=rnd()*N,y=rnd()*N,a=rnd()*PI,l=6+rnd()*40;ax.strokeStyle=`rgba(255,255,255,${.05+rnd()*.12})`;ax.lineWidth=.8;ax.beginPath();ax.moveTo(x,y);ax.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);ax.stroke();rx.strokeStyle='rgba(40,40,40,.35)';rx.beginPath();rx.moveTo(x,y);rx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);rx.stroke()}
  for(let k=0;k<90;k++){const x=rnd()*N,y=rnd()*N,r=30+rnd()*120,g=ax.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(60,50,40,${.05+rnd()*.08})`);g.addColorStop(1,'rgba(60,50,40,0)');ax.fillStyle=g;ax.fillRect(x-r,y-r,2*r,2*r);
    const g2=rx.createRadialGradient(x,y,0,x,y,r);g2.addColorStop(0,'rgba(230,230,230,.25)');g2.addColorStop(1,'rgba(230,230,230,0)');rx.fillStyle=g2;rx.fillRect(x-r,y-r,2*r,2*r)}
  // height -> normal map
  const hd=hx.getImageData(0,0,N,N).data,nc=mk(),nx=nc.getContext('2d'),nd=nx.createImageData(N,N),hv=(x,y)=>hd[(((y+N)%N)*N+((x+N)%N))*4]/255;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(hv(x+1,y)-hv(x-1,y))*3.2,dy=(hv(x,y+1)-hv(x,y-1))*3.2,l=Math.hypot(dx,dy,1),o=(y*N+x)*4;nd.data[o]=(-dx/l*.5+.5)*255;nd.data[o+1]=(dy/l*.5+.5)*255;nd.data[o+2]=(1/l*.5+.5)*255;nd.data[o+3]=255}
  nx.putImageData(nd,0,0);
  const T=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():8;if(srgb)t.encoding=THREE.sRGBEncoding;return t};
  return SHT={map:T(A,true),normalMap:T(nc,false),roughnessMap:T(R,false)}}
function shMats(){if(SM_)return SM_;const X=shTex(),S=(c,m,r,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:m,roughness:r,envMapIntensity:1,map:X.map,normalMap:X.normalMap,normalScale:new THREE.Vector2(.9,.9),roughnessMap:X.roughnessMap},o)),G=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  SM_={gun:S(0x3a3f47,.85,.42),steel:S(0x7c848e,.9,.3),dark:S(0x1d2126,.7,.55),brass:S(0x9b7743,.9,.34),red:S(0x8a1d22,.6,.38),panel:S(0x58606b,.8,.38),blue:S(0x2c4f7a,.7,.35),
    glowC:G(0x6ff3ff),glowA:G(0xffb648),glowR:G(0xff4a3a),glowW:G(0xfff2d6),glowG:G(0x7dff9a),
    glass:S(0x8fd2ff,.2,.06,{transparent:true,opacity:.35,depthWrite:false,map:null,normalMap:null,roughnessMap:null}),floor:S(0x060c14,.3,.62,{transparent:true,opacity:.78,depthWrite:true,polygonOffset:true,polygonOffsetFactor:6,polygonOffsetUnits:8,envMapIntensity:.9,map:null,normalMap:null,roughnessMap:null})};return SM_}
// ---- builder: static parts are merged per material, moving parts stay separate ----
function shKit(){const M=shMats(),items=[],dyn=[],cols=[],_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3(1,1,1);
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{_e.set(rx,ry,rz);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);items.push([geo,M[mat],new THREE.Matrix4().compose(_p.clone(),_q.clone(),_s.clone())])};
  const K={M,items,dyn,cols,
    box:(w,h,d,x,y,z,m,ry=0,rx=0,rz=0)=>{const mn=Math.min(w,h,d);add(mn>=.6&&!m.startsWith('glow')?sbox(w,h,d,Math.min(.22,mn*.12),{px:1,nx:1,py:1,ny:1,pz:1,nz:1}):new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)},
    cyl:(rt,rb,h,x,y,z,m,seg=18,rx=0,rz=0,ry=0)=>add(new THREE.CylinderGeometry(rt,rb,h,seg),m,x,y,z,rx,ry,rz),
    tor:(R,r,x,y,z,m,rx=PI/2,ry=0,seg=36,arc=2*PI)=>add(new THREE.TorusGeometry(R,r,8,seg,arc),m,x,y,z,rx,ry,0),
    sph:(r,x,y,z,m,sy=1,seg=20,ph=PI)=>add(new THREE.SphereGeometry(r,seg,Math.round(seg*.6),0,2*PI,0,ph),m,x,y,z,0,0,0,1,sy,1),
    oct:(r,x,y,z,m,sy=1)=>add(new THREE.OctahedronGeometry(r),m,x,y,z,0,0,0,1,sy,1),
    // a moving part: returns the mesh, fn(mesh,t) animates it
    mov:(obj,fn)=>{dyn.push([obj,fn]);return obj},
    mesh:(geo,m)=>new THREE.Mesh(geo,M[m]),
    colB:(x0,z0,x1,z1,h,y0=0)=>cols.push({x0,z0,x1,z1,h,y0}),colC:(x,z,r,h,y0=0)=>cols.push({cx:x,cz:z,r,h,y0}),
    // armoured block: main box + seam bands + raised plates + a few glowing slits
    plated:(w,h,d,x,y,z,m='gun',glow='glowC',dens=1)=>{K.box(w,h,d,x,y,z,m);
      for(let yy=y-h/2+2.4;yy<y+h/2-.6;yy+=2.8){K.box(w+.12,.18,d+.12,x,yy,z,'dark')}
      const n=Math.round((w+d)*h/40*dens);for(let k=0;k<n;k++){const f=k%4,u=(Math.random()-.5),v=(Math.random()-.5),pw=1.2+Math.random()*3,ph=.8+Math.random()*2,yy=y+v*(h-2.5);
        if(f<2){const zz=z+(f?1:-1)*(d/2+.06);K.box(Math.min(pw,w*.8),ph,.14,x+u*(w-pw),yy,zz,Math.random()<.3?'steel':'panel')}else{const xx=x+(f===2?1:-1)*(w/2+.06);K.box(.14,ph,Math.min(pw,d*.8),xx,yy,z+u*(d-pw),Math.random()<.3?'steel':'panel')}}
      for(let k=0;k<Math.round((w+d)/12*dens);k++){const f=k%4,u=(Math.random()-.5)*.7,yy=y+(Math.random()-.5)*(h-3);if(f<2)K.box(Math.min(3,w*.4),.22,.1,x+u*w,yy,z+(f?1:-1)*(d/2+.1),glow);else K.box(.1,.22,Math.min(3,d*.4),x+(f===2?1:-1)*(w/2+.1),yy,z+u*d,glow)}}};
  return K}
function shFinish(K,ox,oz,sc=1){const g=new THREE.Group();g.position.set(ox,0,oz);const by=new Map(),S=new THREE.Matrix4().makeScale(sc,sc,sc);
  for(const [geo,mat,m,nr] of K.items){let G=geo.index?geo.toNonIndexed():geo;G.applyMatrix4(sc!==1?S.clone().multiply(m):m);const key=nr?'n'+mat.uuid:mat.uuid;let L=by.get(key);if(!L)by.set(key,L=[mat,nr]);L.push(G)}
  for(const [,[mat,nr,...L]] of by){let n=0;for(const G of L)n+=G.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
    for(const G of L){P.set(G.attributes.position.array,o*3);N.set(G.attributes.normal.array,o*3);o+=G.attributes.position.count;G.dispose()}
    const U=new Float32Array(n*2);for(let i=0;i<n;i++){const ax=Math.abs(N[i*3]),ay=Math.abs(N[i*3+1]),az=Math.abs(N[i*3+2]),wx=P[i*3]+ox,wz=P[i*3+2]+oz,wy=P[i*3+1];if(ax>=ay&&ax>=az){U[i*2]=wz/8;U[i*2+1]=wy/8}else if(ay>=az){U[i*2]=wx/8;U[i*2+1]=wz/8}else{U[i*2]=wx/8;U[i*2+1]=wy/8}}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3));bg.setAttribute('uv',new THREE.BufferAttribute(U,2));bg.computeBoundingSphere();
    const me=new THREE.Mesh(bg,mat);me.castShadow=!mat.transparent&&mat.type!=='MeshBasicMaterial';me.receiveShadow=true;me.userData.st=1;if(nr)me.userData.nr=1;g.add(me)}
  let dg=g;if(sc!==1&&K.dyn.length){dg=new THREE.Group();dg.scale.setScalar(sc);g.add(dg)}
  for(const [obj,fn] of K.dyn){dg.add(obj);obj.traverse(o=>{if(o.isMesh){o.castShadow=o.material.type!=='MeshBasicMaterial';o.receiveShadow=true}});SHOW.anim.push([obj,fn])}
  return g}
// solid fill from the real triangles: every 0.5 m column under a building gets the exact height bands its geometry occupies (gaps a robot fits through stay open),
// merged into as few boxes as possible. Hand-placed colliders are not used: they never matched the shapes (robots floated on or sank into them).
const SHG=.5,SHG0=SHG,SHK=1<<20,shk=(i,j)=>i*SHK+j+SHK/2;
// polygon (flat xyz triples, n points) clipped to one side of an axis plane: keeps sg*(p[ax]-v)>=0
const _T0=new Float64Array(30),_T1=new Float64Array(30),_T2=new Float64Array(30),_T3=new Float64Array(30),_T4=new Float64Array(30);
function shClip(S,n,ax,v,sg,D){let m=0;for(let i=0;i<n;i++){const j=i+1<n?i+1:0,da=(S[i*3+ax]-v)*sg,db=(S[j*3+ax]-v)*sg;
    if(da>=0){D[m*3]=S[i*3];D[m*3+1]=S[i*3+1];D[m*3+2]=S[i*3+2];m++}
    if((da>=0)!==(db>=0)){const t=da/(da-db);D[m*3]=S[i*3]+(S[j*3]-S[i*3])*t;D[m*3+1]=S[i*3+1]+(S[j*3+1]-S[i*3+1])*t;D[m*3+2]=S[i*3+2]+(S[j*3+2]-S[i*3+2])*t;m++}}return m}
function shRaster(meshes,ox,oz,loc,cs=SHG){const SHG=cs,C=new Map();C.cs=cs;const _a=new V3(),_b=new V3(),_c=new V3(),_n=new V3(),_t=new V3();
  for(const [me,mw] of meshes){const P=me.geometry.attributes.position.array,ix=me.geometry.index?me.geometry.index.array:null,nt=(ix?ix.length:P.length/3)/3;
    for(let t=0;t<nt;t++){const i0=ix?ix[t*3]:t*3,i1=ix?ix[t*3+1]:t*3+1,i2=ix?ix[t*3+2]:t*3+2;_a.fromArray(P,i0*3);_b.fromArray(P,i1*3);_c.fromArray(P,i2*3);if(mw){_a.applyMatrix4(mw);_b.applyMatrix4(mw);_c.applyMatrix4(mw)}
      const y0=Math.min(_a.y,_b.y,_c.y),y1=Math.max(_a.y,_b.y,_c.y);if(y1<.03&&!loc||y0>240)continue;
      _n.subVectors(_b,_a).cross(_t.subVectors(_c,_a));const ny2=_n.y/(_n.length()||1),dn=ny2<-.2?1:ny2>.2?2:0;
      const put=(i,j,lo,hi)=>{if(hi<.03&&!loc)return;const k=shk(i,j);let L=C.get(k);if(!L)C.set(k,L=[i,j,[]]);L[2].push([lo,hi,dn])};
      const T=_T0;T[0]=_a.x+ox;T[1]=_a.y;T[2]=_a.z+oz;T[3]=_b.x+ox;T[4]=_b.y;T[5]=_b.z+oz;T[6]=_c.x+ox;T[7]=_c.y;T[8]=_c.z+oz;
      const ci0=Math.floor(Math.min(T[0],T[3],T[6])/SHG),ci1=Math.floor(Math.max(T[0],T[3],T[6])/SHG),cj0=Math.floor(Math.min(T[2],T[5],T[8])/SHG),cj1=Math.floor(Math.max(T[2],T[5],T[8])/SHG);
      if(ci0===ci1&&cj0===cj1){put(ci0,cj0,y0,y1);continue}
      // exact: the triangle clipped to each 0.5 m column it crosses gives that column its height range there
      for(let i=ci0;i<=ci1;i++){const X0=i*SHG;let n=shClip(T,3,0,X0,1,_T1);n=shClip(_T1,n,0,X0+SHG-1e-6,-1,_T2);if(!n)continue;
        let za=1e9,zb=-1e9;for(let q=0;q<n;q++){const z=_T2[q*3+2];if(z<za)za=z;if(z>zb)zb=z}
        for(let j=Math.max(cj0,Math.floor(za/SHG)),je=Math.min(cj1,Math.floor(zb/SHG));j<=je;j++){const Z0=j*SHG;let m=shClip(_T2,n,2,Z0,1,_T3);m=shClip(_T3,m,2,Z0+SHG-1e-6,-1,_T4);if(!m)continue;
          let lo=1e9,hi=-1e9;for(let q=0;q<m;q++){const y=_T4[q*3+1];if(y<lo)lo=y;if(y>hi)hi=y}put(i,j,lo,hi)}}}}
  // per column: merge overlapping ranges and gaps too small for a robot to pass (3 m); the lowest band stands on the floor unless its underside faces down (a roof, an arch, a hanging sign)
  for(const L of C.values()){const R=L[2].sort((p,q)=>p[0]-q[0]||q[2]-p[2]),M=[];for(const r of R){const l=M[M.length-1];if(l&&r[0]<=l[1]+3){if(r[1]>l[1])l[1]=r[1];if(r[0]<=l[0]+.05&&r[2]===2)l[2]=2}else M.push([r[0],r[1],r[2]])}
    for(const m of M){m[0]=!loc&&(m[0]<1||(m===M[0]&&m[2]===2))?0:Math.floor(m[0]*2)/2;m.length=2;m[1]=Math.ceil((m[1]+.02)*10)/10}L[2]=M}
  return C}
function shMerge(C,tol=.3){const SHG=C.cs||SHG0,B=new Map();for(const L of C.values())for(const m of L[2]){let S=B.get(m[0]);if(!S)B.set(m[0],S=new Map());const k=shk(L[0],L[1]);S.set(k,Math.max(S.get(k)||0,m[1]))}
  // greedy rectangles over columns with the same floor of the band; neighbours join while their top is within tol of the first (the box takes the highest)
  const out=[];for(const [y0,S] of B){for(const k of [...S.keys()].sort((a,b)=>a-b)){if(!S.has(k))continue;const h0=S.get(k),tl=y0>0?Math.max(tol,1):tol,ok1=q=>{const v=S.get(q);return v!==undefined&&Math.abs(v-h0)<=tl};
      const x=Math.floor(k/SHK),z=k-x*SHK-SHK/2;let x1=x;while(ok1(shk(x1+1,z)))x1++;let z1=z;
      for(;;){let ok=true;for(let q=x;q<=x1;q++)if(!ok1(shk(q,z1+1))){ok=false;break}if(!ok)break;z1++}
      let h=h0;for(let a=x;a<=x1;a++)for(let b=z;b<=z1;b++){const q=shk(a,b);h=Math.max(h,S.get(q));S.delete(q)}out.push({x0:x*SHG,x1:(x1+1)*SHG,z0:z*SHG,z1:(z1+1)*SHG,h,y0,cx:(x+x1+1)*SHG/2,cz:(z+z1+1)*SHG/2,auto:1})}}
  return out}
function shAutoCol(g,cs=SHG,pre=null){g.updateMatrixWorld(true);const ms=[];if(!pre)for(const me of g.children)if(me.userData.st&&!me.userData.nr&&!me.userData.nc)ms.push([me,null]);const out=pre||shMerge(shRaster(ms,g.position.x,g.position.z,0,cs));
  for(const c of out){shcAdd(c);SHOW.cols.push([0,c])}
  // moving parts (trains, cranes, signs, the shuttle...): their own boxes in their own frame, placed every frame while they turn only about the vertical
  for(const [o,fn] of SHOW.anim.slice(SHOW.na0||0)){const ms2=[];
    // a part that turns (gyro rings, spinning panels, turrets) gets a fixed collider around everything it sweeps through (a full turn for anything that yaws)
    let tilt=false,turn=false,y0=null;for(let k=0;k<14;k++){fn(o,k*1.37);o.updateMatrixWorld(true);const e=o.matrixWorld.elements,yw=Math.atan2(e[8],e[10]);if(e[5]/Math.hypot(e[4],e[5],e[6])<.995)tilt=true;if(y0===null)y0=yw;else if(Math.abs(Math.atan2(Math.sin(yw-y0),Math.cos(yw-y0)))>.02)turn=tilt=true}
    if(tilt&&pre)continue;// its sweep is in the precomputed boxes
    if(tilt){const Y=new Map(),v=new V3();
      // points over its faces at 96 moments of its motion (a full turn when it yaws) marks a half-metre slot in its column; columns are then widened by one cell all round
      const PT=new Map();o.traverse(m=>{if(!m.isMesh||m.material.transparent)return;const me_=m.matrixWorld.elements,ws=Math.hypot(me_[0],me_[1],me_[2])||1,g=m.geometry,pa=g.attributes.position.array,ix=g.index?g.index.array:null,nt=(ix?ix.length:pa.length/3)/3,A=[],a=new V3(),b=new V3(),c=new V3();
        // points over every face, about .4 m apart, in the mesh's own space
        for(let t=0;t<nt;t++){a.fromArray(pa,(ix?ix[t*3]:t*3)*3);b.fromArray(pa,(ix?ix[t*3+1]:t*3+1)*3);c.fromArray(pa,(ix?ix[t*3+2]:t*3+2)*3);const n=Math.min(120,Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))*ws/.4)));
          for(let u=0;u<=n;u++)for(let w=0;w<=n-u;w++){const r=n-u-w;A.push((a.x*u+b.x*w+c.x*r)/n,(a.y*u+b.y*w+c.y*r)/n,(a.z*u+b.z*w+c.z*r)/n)}}PT.set(m,A)});
      for(let k=0;k<96;k++){fn(o,k*.917);if(turn)o.rotation.y=k/96*2*PI;o.updateMatrixWorld(true);for(const [m,A] of PT){const e=m.matrixWorld.elements;
        for(let i=0;i<A.length;i+=3){const x=A[i],y=A[i+1],z=A[i+2],wx=e[0]*x+e[4]*y+e[8]*z+e[12],wy=e[1]*x+e[5]*y+e[9]*z+e[13],wz=e[2]*x+e[6]*y+e[10]*z+e[14];const kk=shk(Math.floor(wx/SHG),Math.floor(wz/SHG));let S=Y.get(kk);if(!S)Y.set(kk,S=new Set());S.add(Math.floor(wy*2))}}}
      fn(o,0);o.updateMatrixWorld(true);const C=new Map();
      for(const [kk,S] of Y){const ix=Math.floor(kk/SHK),iz=kk-ix*SHK-SHK/2;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k2=shk(ix+a,iz+b);let L=C.get(k2);if(!L)C.set(k2,L=[ix+a,iz+b,new Set()]);for(const y of S)L[2].add(y)}}
      for(const L of C.values()){const ys=[...L[2]].sort((p,q)=>p-q),M=[];for(const y of ys){const l=M[M.length-1];if(l&&y<=l[1]+6)l[1]=y;else M.push([y,y])}
        L[2]=M.map(([a,b])=>[a/2<1?0:Math.floor(a/2*2)/2-.5,Math.ceil((b/2+.5+.02)*10)/10])}
      if(C.size){const sc=shMerge(C);for(const c of sc){shcAdd(c);SHOW.cols.push([0,c])}}continue}
    fn(o,0);o.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(o.matrixWorld).invert();
    o.traverse(m=>{if(m.isMesh&&!m.material.transparent){const mw=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld);ms2.push([m,mw])}});
    if(!ms2.length)continue;const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new V3());if(Math.min(sz.x,sz.y,sz.z)<.3)continue;const loc=shMerge(shRaster(ms2,0,0,1),.6);if(!loc.length)continue;
    let r=0;for(const l of loc)r=Math.max(r,Math.hypot(Math.max(Math.abs(l.x0),Math.abs(l.x1)),Math.max(Math.abs(l.z0),Math.abs(l.z1))));SHOW.dyn.push({o,loc,r,x:0,z:0,on:0,cs:loc.map(()=>({rb:1,cx:0,cz:0,hx:0,hz:0,c:1,s:0,h:0,y0:0,dyn:1}))})}
  SHOW.na0=SHOW.anim.length;return out.length}
// move the moving parts' boxes with them (a part that tips over its side gets none)
function shDynTick(){for(const d of SHOW.dyn){const o=d.o;d.on=0;if(!o.visible)continue;o.updateMatrixWorld();const e=o.matrixWorld.elements,up=e[5]/Math.hypot(e[4],e[5],e[6]);if(up<.995)continue;
    const yaw=Math.atan2(e[8],e[10]),c=Math.cos(yaw),s=Math.sin(yaw),sc=Math.hypot(e[0],e[1],e[2]),px=e[12],py=e[13],pz=e[14];d.on=1;d.x=px;d.z=pz;d.rs=d.r*sc;
    for(let i=0;i<d.loc.length;i++){const l=d.loc[i],q=d.cs[i],lx=l.cx*sc,lz=l.cz*sc;q.cx=px+lx*c+lz*s;q.cz=pz-lx*s+lz*c;q.hx=(l.x1-l.x0)*sc/2;q.hz=(l.z1-l.z0)*sc/2;q.c=c;q.s=s;
      q.y0=py+l.y0*sc;if(q.y0<1)q.y0=0;q.h=py+l.h*sc}}}
// a group with a moving part built from its own mini kit (merged), so rotating rings stay cheap
function shPart(build){const K=shKit();build(K);const g=shFinish(K,0,0);return g}

// ---------- buildings modelled in Blender (tools/showroom-blender) ----------
// the pack (09aa) holds every building's static meshes per material and its moving parts, with baked ambient occlusion per vertex
let SHD=null,SMB_=null,SHW=null,SHA=null;
function shData(){if(SHD)return SHD;const t=atob(SH_DATA.d),z=new Uint8Array(t.length);for(let i=0;i<t.length;i++)z[i]=t.charCodeAt(i);
  const u=SH_INFL(z,new Uint8Array(SH_DATA.n)),hl=u[0]|u[1]<<8|u[2]<<16|u[3]<<24,H=JSON.parse(new TextDecoder().decode(u.subarray(4,4+hl))),B={};
  for(const b of H.b){b.u=u;b.o=4+hl;B[b.name]=b}return SHD={signs:H.signs,B}}
// colliders of the Blender buildings worked out offline in this same layout (tools/showroom-blender/cols.mjs); a building that moved is rasterised as before
let SHCD=null;function shPre(bl,gx,gz=SHZ){if(SHCD===null){SHCD=false;if(typeof SH_COLS!=='undefined'&&!window.__SHNOPRE){const t=atob(SH_COLS.d),z=new Uint8Array(t.length);for(let i=0;i<t.length;i++)z[i]=t.charCodeAt(i);
    const u=SH_INFL(z,new Uint8Array(SH_COLS.n));SHCD={a:new Int16Array(u.buffer,u.byteOffset,u.length>>1),h:SH_COLS.h}}}
  // boxes of building bl with its origin at (gx,gz) (0,0: the building's own frame)
  const e=SHCD&&SHCD.h[bl];if(!e)return null;const a=SHCD.a,out=[],ox=gx-e[0],oz=gz-(e[3]||0);
  for(let i=e[1];i<e[1]+e[2]*6;i+=6){const x0=a[i]/2+ox,x1=a[i+1]/2+ox,z0=a[i+2]/2+oz,z1=a[i+3]/2+oz;out.push({x0,x1,z0,z1,h:a[i+5]/10,y0:a[i+4]/2,cx:(x0+x1)/2,cz:(z0+z1)/2,auto:1})}return out}
// decoded once: the showroom and the open world share each mesh
function shGeo(b,m){if(m._g)return m._g;const src=(r)=>b.u.subarray(b.o+r[0],b.o+r[0]+r[1]),vs=new Uint8Array(m.nv*m.st),ib=new Uint32Array(m.ni);
  SH_MOPT.decodeVertexBuffer(vs,m.nv,m.st,src(m.v));SH_MOPT.decodeIndexBuffer(new Uint8Array(ib.buffer),m.ni,4,src(m.i));
  const dv=new DataView(vs.buffer),n=m.nv,P=new Float32Array(n*3),C=new Uint8Array(n*3),q=b.s/32767,uvm=m.st===12,U=new Float32Array(n*2);
  for(let i=0;i<n;i++){const o=i*m.st;P[i*3]=dv.getInt16(o,true)*q;P[i*3+1]=dv.getInt16(o+2,true)*q;P[i*3+2]=dv.getInt16(o+4,true)*q;C[i*3]=C[i*3+1]=C[i*3+2]=vs[o+6];
    if(uvm){U[i*2]=dv.getInt16(o+8,true)/4096;U[i*2+1]=dv.getInt16(o+10,true)/4096}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(n<65536?Uint16Array.from(ib):ib,1));g.computeVertexNormals();
  g.setAttribute('color',new THREE.BufferAttribute(C,3,true));
  if(!uvm){const N=g.attributes.normal.array;for(let i=0;i<n;i++){const ax=Math.abs(N[i*3]),ay=Math.abs(N[i*3+1]),az=Math.abs(N[i*3+2]),x=P[i*3]/8,y=P[i*3+1]/8,z=P[i*3+2]/8;
    if(ax>=ay&&ax>=az){U[i*2]=z;U[i*2+1]=y}else if(ay>=az){U[i*2]=x;U[i*2+1]=z}else{U[i*2]=x;U[i*2+1]=y}}}
  g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return m._g=g}
// lit windows: 16 x 16 cells (3 m x 4 m each), dark glass albedo + an emissive map of the lit ones
function shWin(){if(SHW)return SHW;const N=1024,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c},A=mk(),E=mk(),a=A.getContext('2d'),e=E.getContext('2d');let sd=11;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  a.fillStyle='#0a0e13';a.fillRect(0,0,N,N);e.fillStyle='#000';e.fillRect(0,0,N,N);const pal=['#ffd59a','#ffd59a','#ffe9c4','#fff4e0','#8fe9ff','#ffb648','#ff8ae0','#b8f7ff'];
  for(let j=0;j<16;j++){const fl=r()<.12?0:r()<.15?2:1;for(let i=0;i<16;i++){const x=i*64,y=j*64,g=a.createLinearGradient(x,y,x+64,y+64);g.addColorStop(0,'#26344a');g.addColorStop(.5,'#121a26');g.addColorStop(1,'#1c2838');a.fillStyle=g;a.fillRect(x+5,y+7,54,48);
      a.fillStyle='rgba(160,200,255,.08)';a.beginPath();a.moveTo(x+10,y+55);a.lineTo(x+30,y+7);a.lineTo(x+40,y+7);a.lineTo(x+20,y+55);a.fill();
      const lit=fl===2||(fl===1&&r()<.4);if(lit){const c=pal[(r()*pal.length)|0],k=.45+r()*.55;e.globalAlpha=k;e.fillStyle=c;e.fillRect(x+5,y+7,54,48);
        if(r()<.35){e.globalAlpha=1;e.fillStyle='#000';for(let b=0;b<6;b++)e.fillRect(x+5,y+9+b*8,54,3)}else if(r()<.25){e.globalAlpha=1;e.fillStyle='#000';e.fillRect(x+12+r()*20,y+26,12,29)}e.globalAlpha=1}
      a.fillStyle='#05070a';a.fillRect(x,y,64,7);a.fillRect(x,y,5,64);a.fillRect(x+30,y+7,3,48)}}
  const T=(c,s)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(s)t.encoding=THREE.sRGBEncoding;return t};return SHW={map:T(A,1),em:T(E,1)}}
// neon sign atlas: drawn from the table that kit.py packed (rects in a 2048 x 2048 sheet)
function shAtlas(){if(SHA)return SHA;const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d'),F="'Noto Sans KR',sans-serif";x.fillText=()=>{};// signs show their neon panels without any lettering
  const fit=(t,f,mw,wt=900)=>{x.font=`${wt} ${f}px ${F}`;const w=x.measureText(t).width;if(w>mw){f*=mw/w;x.font=`${wt} ${f}px ${F}`}return f};
  for(const s of shData().signs){const [X,Y,W,H]=s.r,tr=s.bg.length===9&&s.bg.endsWith('00');x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.textAlign='center';x.textBaseline='middle';
    if(!tr){if(s.k==='ad'){const g=x.createLinearGradient(X,Y,X,Y+H);g.addColorStop(0,s.bg);g.addColorStop(1,'#05060a');x.fillStyle=g}else x.fillStyle=s.bg;x.fillRect(X,Y,W,H)}
    const lw=Math.max(4,Math.min(W,H)*.045);x.shadowColor=s.a;x.shadowBlur=16;x.strokeStyle=s.a;x.lineWidth=lw;x.strokeRect(X+lw*1.2,Y+lw*1.2,W-lw*2.4,H-lw*2.4);
    x.shadowColor=s.fg;x.fillStyle=s.fg;
    if(s.k==='v'){const n=s.t.length,ch=(H-lw*5)/n,f=Math.min(W*.74,ch*.84);x.font=`900 ${f}px ${F}`;s.t.forEach((t,i)=>{x.fillText(t,X+W/2,Y+lw*2.5+ch*(i+.52))})}
    else if(s.k==='h'){const two=s.t.length>1;fit(s.t[0],H*(two?.44:.6),W*.86);x.fillText(s.t[0],X+W/2,Y+H*(two?.37:.52));if(two){x.fillStyle=s.a;x.shadowColor=s.a;fit(s.t[1],H*.25,W*.8,700);x.fillText(s.t[1],X+W/2,Y+H*.75)}}
    else{// poster: accent rings, title, sub line on a bar
      x.strokeStyle=s.a;x.shadowColor=s.a;for(let k=0;k<3;k++){x.lineWidth=lw*(1.6-k*.4);x.beginPath();x.arc(X+W/2,Y+H*.5,W*(.18+k*.1),0,7);x.stroke()}
      x.fillStyle=s.fg;x.shadowColor=s.fg;fit(s.t[0],W*.3,W*.84);x.fillText(s.t[0],X+W/2,Y+H*.2);
      if(!tr){x.fillStyle=s.a;x.shadowBlur=0;x.fillRect(X+lw*2,Y+H*.78,W-lw*4,H*.12)}x.fillStyle=tr?s.a:s.bg;x.shadowColor=s.a;x.shadowBlur=tr?16:0;fit(s.t[1]||'',H*.075,W*.8,800);x.fillText(s.t[1]||'',X+W/2,Y+H*.84)}
    x.restore()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return SHA=t}
// fine grain for road surfaces, shared by the road tiles and the map's own road material
let SHRT=null;function shRoadTex(){if(SHRT)return SHRT;const N=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data;
  for(let i=0;i<N*N;i++){const v=176+(Math.random()-.5)*56+(Math.random()<.03?-50:0)+(Math.random()<.015?40:0);d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
  x.putImageData(im,0,0);const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.encoding=THREE.sRGBEncoding;T.anisotropy=4;return SHRT=T}
function shMatsB(){if(SMB_)return SMB_;const M=shMats(),X=shTex(),B={};
  for(const k in M){const m=M[k];if(m.type==='MeshStandardMaterial'&&!m.transparent){const c=m.clone();c.vertexColors=true;B[k]=c}else B[k]=m}
  const S=(c,me,r,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:me,roughness:r,map:X.map,normalMap:X.normalMap,normalScale:new THREE.Vector2(.9,.9),roughnessMap:X.roughnessMap,vertexColors:true},o)),G=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  B.conc=S(0x3a3f46,.25,.78);B.chrome=S(0xd5dce6,1,.14);B.glowM=G(0xff4fd8);B.glowP=G(0xa86bff);
  // the road tiles: a dark gunmetal surface with a fine grain (planar uv, 8 m repeat) to sit with the steel floor modules, steel
  // kerbs, white and amber paint
  {const T=shRoadTex(),P=(c,me,r,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:me,roughness:r,vertexColors:true},o));
    B.leaf=P(0x2f5634,0,.85);B.grass=P(0x34502f,0,.95);B.asph=P(0x161a20,.25,.68,{map:T});B.tar=P(0x0d0f12,.3,.6,{map:T});B.curb=P(0x5d6570,.6,.45,{map:T});B.paintW=P(0xdfe4ea,0,.6);B.paintY=P(0xe2a22a,0,.6)}
  const W=shWin();B.win=new THREE.MeshStandardMaterial({color:0xffffff,map:W.map,emissiveMap:W.em,emissive:0xffffff,emissiveIntensity:1.3,metalness:.75,roughness:.2,vertexColors:true});
  const A=shAtlas();B.sign=new THREE.MeshBasicMaterial({map:A,toneMapped:false});B.holo=new THREE.MeshBasicMaterial({map:A,toneMapped:false,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
  return SMB_=B}
// ---- PC-quality building materials for the showroom: interior-mapped glass, cast concrete, large-scale tone variation ----
// tileable value noise (n x n, octaves of grid g), 0..1
function shNoise(n,gs,amp,seed){let sd=seed;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},o=new Float32Array(n*n);let tot=0;
  gs.forEach((g,gi)=>{const v=new Float32Array(g*g).map(r),a=amp[gi];tot+=a;for(let y=0;y<n;y++){const fy=y/n*g,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty);for(let x=0;x<n;x++){const fx=x/n*g,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),
    i00=v[y0*g+x0],i10=v[y0*g+(x0+1)%g],i01=v[((y0+1)%g)*g+x0],i11=v[((y0+1)%g)*g+(x0+1)%g];o[y*n+x]+=a*((i00*(1-sx)+i10*sx)*(1-sy)+(i01*(1-sx)+i11*sx)*sy)}}});
  for(let i=0;i<o.length;i++)o[i]/=tot;return o}
let SHMAC=null;function shMacro(){if(SHMAC)return SHMAC;const n=256,a=shNoise(n,[4,8,16,32],[1,.6,.35,.2],3),b=shNoise(n,[6,12,24,48],[1,.6,.4,.25],9),c=document.createElement('canvas');c.width=c.height=n;
  const x=c.getContext('2d'),im=x.createImageData(n,n);for(let i=0;i<n*n;i++){im.data[i*4]=a[i]*255;im.data[i*4+1]=b[i]*255;im.data[i*4+2]=128;im.data[i*4+3]=255}x.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return SHMAC=t}
// cast concrete, 8 m tile: formwork panels with seams and tie holes, pores, blotches and rain streaks
let SHCT=null;function shConcTex(){if(SHCT)return SHCT;const N=1024,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c},A=mk(),H=mk(),R=mk();
  const nb=shNoise(N,[8,24,64,160],[1,.5,.3,.18],21),nf=shNoise(N,[256],[1],5),ai=A.getContext('2d').createImageData(N,N),hi=H.getContext('2d').createImageData(N,N),ri=R.getContext('2d').createImageData(N,N);
  let sd=77;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};const st=new Float32Array(N*N);
  for(let k=0;k<160;k++){const x0=rnd()*N|0,y0=rnd()*N|0,L=60+rnd()*420,w=2+rnd()*10,s=.04+rnd()*.1;for(let y=0;y<L;y++){const yy=(y0+y)%N,f=s*(1-y/L);for(let dx=-w;dx<=w;dx++){const xx=(x0+dx+N)%N;st[yy*N+xx]+=f*(1-Math.abs(dx)/(w+1))}}}
  const PW=N/3,PH=N/6;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,px=x%PW,py=y%PH,e=Math.min(px,PW-px,py,PH-py);let h=.55+(nf[i]-.5)*.25,al=.64+(nb[i]-.5)*.16-st[i]*.7+(nf[i]-.5)*.1+(rnd()-.5)*.05;
    if(e<2.6){h-=.45*(1-e/2.6);al-=.16*(1-e/2.6)}
    for(const [cx,cy] of[[PW*.2,PH*.25],[PW*.8,PH*.25],[PW*.2,PH*.75],[PW*.8,PH*.75]]){const d=Math.hypot(px-cx,py-cy);if(d<5){h-=.4*(1-d/5);al-=.18*(1-d/5)}}
    if(rnd()<.006){h-=.22;al-=.07}
    const o=i*4,v=Math.max(0,Math.min(255,al*255)),hv=Math.max(0,Math.min(255,h*255)),rv=Math.max(0,Math.min(255,(.86+(nb[i]-.5)*.2+st[i]*.6)*255));
    ai.data[o]=v*1.02;ai.data[o+1]=v;ai.data[o+2]=v*.97;ai.data[o+3]=255;hi.data[o]=hi.data[o+1]=hi.data[o+2]=hv;hi.data[o+3]=255;ri.data[o]=ri.data[o+1]=ri.data[o+2]=rv;ri.data[o+3]=255}
  A.getContext('2d').putImageData(ai,0,0);R.getContext('2d').putImageData(ri,0,0);
  const nc=mk(),nd=nc.getContext('2d').createImageData(N,N),hd=hi.data,hv=(x,y)=>hd[(((y+N)%N)*N+((x+N)%N))*4]/255;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(hv(x+1,y)-hv(x-1,y))*2.4,dy=(hv(x,y+1)-hv(x,y-1))*2.4,l=Math.hypot(dx,dy,1),o=(y*N+x)*4;nd.data[o]=(-dx/l*.5+.5)*255;nd.data[o+1]=(dy/l*.5+.5)*255;nd.data[o+2]=(1/l*.5+.5)*255;nd.data[o+3]=255}
  nc.getContext('2d').putImageData(nd,0,0);
  const T=(c,s)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():8;if(s)t.encoding=THREE.sRGBEncoding;return t};
  return SHCT={map:T(A,1),normalMap:T(nc),roughnessMap:T(R)}}
// large-scale tone and roughness variation so the 8 m detail tile never reads as a repeat across a 300 m face
function shMacroHook(m){const M=shMacro();m.onBeforeCompile=s=>{s.uniforms.tMac={value:M};s.fragmentShader='uniform sampler2D tMac;\n'+s.fragmentShader
  .replace('#include <color_fragment>','#include <color_fragment>\n{vec4 q=texture2D(tMac,vUv*.071),q2=texture2D(tMac,vUv*.31+.37);diffuseColor.rgb*=mix(.74,1.14,q.r)*mix(.9,1.07,q2.g);}')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(.8,1.22,texture2D(tMac,vUv*.13+.61).g),.04,1.);')};m.customProgramCacheKey=()=>'shmac';return m}
// interior-mapped curtain wall: per pane a mullion frame and a spandrel; behind the glass a room (two panes wide, one storey high,
// about 7 m deep) traced from the view ray: walls, floor, a ceiling light, a furniture row, blinds; lit or dark per room
const SH_ROOM=`float rcH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`;
function shRoomMat(cs){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.06,metalness:0,vertexColors:true,envMapIntensity:1.6});
  m.defines={USE_UV:'',RC_S:cs.toFixed(1)};m.extensions={derivatives:true};
  m.onBeforeCompile=s=>{s.fragmentShader=SH_ROOM+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 rc_c=vUv*RC_S,rc_f=fract(rc_c),rc_w=max(fwidth(rc_c),vec2(1e-4));
      float rc_fx=1.-smoothstep(.045-rc_w.x,.045+rc_w.x,min(rc_f.x,1.-rc_f.x)),rc_ft=1.-smoothstep(.03-rc_w.y,.03+rc_w.y,1.-rc_f.y),
        rc_sp=1.-smoothstep(.15-rc_w.y,.15+rc_w.y,rc_f.y),rc_g=(1.-rc_fx)*(1.-rc_ft)*(1.-rc_sp);
      diffuseColor.rgb*=mix(mix(vec3(.17,.18,.2),vec3(.075,.08,.09),rc_sp*(1.-rc_fx)),vec3(.02,.025,.03),rc_g);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.42,.05,rc_g);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.75,0.,rc_g);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 N=normal,P=-vViewPosition,q0=dFdx(P),q1=dFdy(P);vec2 s0=dFdx(rc_c),s1=dFdy(rc_c);vec3 q1p=cross(q1,N),q0p=cross(N,q0);float dt=dot(q0,q1p);
       dt=abs(dt)<1e-12?1e-12:dt;vec3 gU=(q1p*s0.x+q0p*s1.x)/dt,gV=(q1p*s0.y+q0p*s1.y)/dt,rd=normalize(P);
       vec3 d=vec3(dot(rd,gU)*.5,dot(rd,gV),min(dot(rd,N),-.02)/7.);d.x=abs(d.x)<1e-5?1e-5:d.x;d.y=abs(d.y)<1e-5?1e-5:d.y;
       vec2 rr=vec2(rc_c.x*.5,rc_c.y),id=floor(rr);vec3 p=vec3(fract(rr),0.);
       float hA=rcH(id),hB=rcH(id+17.3),hC=rcH(id+41.7),hF=rcH(vec2(id.y*.37,id.y+3.1)),hL=rcH(id+vec2(5.1,9.7));
       float tx=(step(0.,d.x)-p.x)/d.x,ty=(step(0.,d.y)-p.y)/d.y,tz=-1./d.z,t=min(tx,min(ty,tz));vec3 h=p+d*t;
       vec3 wall=mix(vec3(.62,.57,.5),vec3(.5,.55,.6),hB),c;
       if(t==tz)c=wall*(.78+.22*h.y);else if(t==tx)c=wall*.8*(.7+.3*h.y);
       else if(d.y<0.)c=mix(vec3(.3,.22,.16),vec3(.28,.29,.31),hC)*(.55+.45*(1.+h.z));
       else{vec2 lp=abs(vec2(h.x-.5,h.z+.5));c=vec3(.7)*((lp.x<.3&&lp.y<.16)?3.2:1.);}
       float fz=-.3-.4*hC,ft=fz/d.z;if(ft<t){vec3 fh=p+d*ft;float x0=.08+.3*hA,x1=x0+.3+.4*hB;if(fh.y<.32+.12*hA&&fh.x>x0&&fh.x<x1)c=vec3(.1,.095,.09)*(1.+2.*fh.y);}
       float lit=step(hL,.06+.34*hF)*(.55+.6*hB);vec3 lc=hA<.5?vec3(1.,.76,.52):hA<.82?vec3(1.,.92,.8):vec3(.76,.87,1.);
       vec3 E=c*(vec3(.075,.085,.1)+lit*lc*1.15);
       float bl=hC<.33?.2+.55*hB:0.;if(rc_f.y>1.-bl)E=(vec3(.06,.062,.065)+lit*lc*.55)*(.82+.18*step(.5,fract(rc_f.y*36.)));
       float far=clamp((max(rc_w.x,rc_w.y)-.12)*3.,0.,1.);E=mix(E,wall*.7*(vec3(.075,.085,.1)+lit*lc*1.1),far);
       float fr=pow(1.-clamp(dot(N,-rd),0.,1.),4.);totalEmissiveRadiance+=E*rc_g*(1.-fr*.85);}`)};
  m.customProgramCacheKey=()=>'shroom'+cs;return m}
let SMP_=null;function shMatsP(){if(SMP_)return SMP_;const B=shMatsB(),C=shConcTex(),P={};
  for(const k in B){const m=B[k];if(m.type==='MeshStandardMaterial'&&!m.transparent&&m.map){const c=m.clone();P[k]=shMacroHook(c)}else P[k]=m}
  for(const k of['conc','curb']){const c=P[k];c.map=C.map;c.normalMap=C.normalMap;c.roughnessMap=C.roughnessMap;c.normalScale=new THREE.Vector2(1.1,1.1);c.metalness=k==='conc'?.05:.3;c.roughness=1;c.color.setHex(k==='conc'?0x8a8a86:0x6a6e74)}
  P.room=shRoomMat(64);P.win=shRoomMat(16);return SMP_=P}
// moving parts by building and part name: o.userData.p is the part's rest position
// a glowing part that blinks or pulses gets its own copy of its material the first time
const shGlow=(o,k)=>{if(!o.userData.mc){o.userData.mc=[];o.traverse(m=>{if(m.isMesh){m.material=m.material.clone();o.userData.mc.push([m.material,m.material.color.clone()])}})}for(const [m,c] of o.userData.mc)m.color.copy(c).multiplyScalar(k)};
const shBeacon=(o,t)=>shGlow(o,Math.sin(t*2.4)>.3?1:.15);
const SH_ANIM={
  b01:{crystal:(o,t)=>{o.position.y=o.userData.p[1]+Math.sin(t*1.4)*.8;o.rotation.y=t*.8}},
  b02:{elev:(o,t)=>{o.position.y=13+98*(.5-.5*Math.cos(t*.22))},beacon:shBeacon},
  b03:{crane0:(o,t)=>{o.position.z=Math.sin(t*.3)*52},crane1:(o,t)=>{o.position.z=Math.sin(t*.3+PI)*52}},
  b04:{core:(o,t)=>{o.scale.setScalar(1+.05*Math.sin(t*4));shGlow(o,.8+.2*Math.sin(t*4))},gyro0:(o,t)=>o.rotation.set(t*.4,t*.3,0),gyro1:(o,t)=>o.rotation.set(t*.6+1,t*.45,1.1),gyro2:(o,t)=>o.rotation.set(t*.8+2,t*.6,2.2)},
  b05:{radar:(o,t)=>{o.rotation.y=t*.6},beacon:shBeacon},
  // light carriages ride the ring arch in pairs, one pair either side of the keystone
  b06:Object.fromEntries([0,1,2,3].map(k=>['pod'+k,(o,t)=>{const r=k<2,lo=r?-.175:1.815,hi=r?1.326:3.316,u=.5-.5*Math.cos(t*.35+(r?0:1.7)),a=lo+(hi-.349-lo)*u+(k%2)*.349;o.position.set(34*Math.cos(a),30+34*Math.sin(a),-5.7);o.rotation.z=a+PI/2}])),
  b07:Object.fromEntries([0,1,2].flatMap(i=>[0,1,2,3].map(k=>['pulse'+i+'_'+k,(o,t)=>{o.position.x=-66+((t*14+k*33+i*11)%132)}]))),
  b08:{holo:(o,t)=>{o.rotation.y=t*.5}},
  // the turret follows the player: yaw on the drum, pitch on the gun cradle nested in it
  b09:{yaw:(o,t)=>{const st=o.userData.st||(o.userData.st={y:0,p:0}),pt=o.userData.kid,e=o.parent.matrixWorld.elements,P=FIGHTERS[0].P.pos,dx=P.x-e[12]-o.userData.p[0],dz=P.z-e[14]-o.userData.p[2],dy=P.y+3-e[13]-46.2,d=Math.hypot(dx,dz);
    let ty,tp;if(d<200){ty=Math.atan2(dx,dz);tp=clamp(Math.atan2(dy,Math.max(d,1)),-.25,.55)}else{ty=Math.sin(t*.5)*1.4;tp=Math.sin(t*.8)*.2}
    st.y=lerpAng(st.y,ty,.08);st.p+=(tp-st.p)*.08;o.rotation.y=st.y;if(pt)pt.rotation.x=-st.p}},
  b10:{crown:(o,t)=>{o.rotation.y=t*.4}},
  b11:Object.assign({arm:(o,t)=>{o.rotation.y=PI/4-PI/4*Math.cos(t*.8)}},...[0,1,2,3,4].map(k=>({['crate'+k]:(o,t)=>{o.position.x=-34.5+((t*3+k*11.8)%59)}}))),
  b12:{train:(o,t)=>{const s=Math.sin(t*.13);let u=Math.min(1,Math.max(0,(Math.abs(s)-.22)/.6));u=u*u*(3-2*u);o.position.x=Math.sign(s)*54*u}},
  b13:{hour:(o,t)=>{o.rotation.z=t*.05},minute:(o,t)=>{o.rotation.z=t*.6},beacon:shBeacon},
  b14:{ring0:(o,t)=>{o.rotation.y=t*.35},ring1:(o,t)=>{o.rotation.y=-t*.25},beacon:shBeacon},
  b15:{radar:(o,t)=>{o.rotation.y=t*1.2},ship:(o,t)=>{o.position.y=o.userData.p[1]+Math.sin(t*.8);o.rotation.y=Math.sin(t*.15)*.6;o.rotation.z=Math.sin(t*.5)*.04}},
  b17:{sign:(o,t)=>{o.rotation.y=t*.8}},
  b18:Object.assign({},...[0,1,2,3,4,5].map(k=>({['fan'+k]:(o,t)=>{o.rotation.y=t*(4+k*.37)}})),...[0,1,2,3].map(k=>({['led'+k]:(o,t)=>{o.visible=Math.sin(t*(5+k)+k*2)>-.4}}))),
  b20:{rotor:(o,t)=>{o.rotation.z=t*2.2},beacon:shBeacon},
  b22:{beacon0:shBeacon,beacon1:shBeacon},
  b23:{gantry:(o,t)=>{o.position.x=Math.sin(t*.15)*86.4},trolley:(o,t)=>{o.position.z=Math.sin(t*.4)*28.8}},
};
function shBlender(p){const b=shData().B[p.bl],M=shMatsP(),g=new THREE.Group();g.userData.bl=b;
  for(const part of b.parts){const st=part.n===b.name;let tg=g;if(!st){tg=new THREE.Group();tg.position.fromArray(part.p);tg.userData.p=part.p.slice();g.add(tg)}
    for(const m of part.mats){const mat=M[m.m]||M.gun,me=new THREE.Mesh(shGeo(b,m),mat);me.castShadow=!mat.transparent&&mat.type!=='MeshBasicMaterial';me.receiveShadow=!mat.transparent;
      if(st){me.userData.st=1;if(m.m==='holo')me.userData.nc=1}tg.add(me)}
    if(!st){tg.name=part.n;const fn=(SH_ANIM[p.bl]||{})[part.n];if(fn)SHOW.anim.push([tg,fn])}}
  // nested moving parts (a gun cradle that pitches inside a turret that yaws)
  for(const [c,pn] of Object.entries((b.meta||{}).nest||{})){const C=g.getObjectByName(c),Pp=g.getObjectByName(pn);if(C&&Pp){C.position.sub(Pp.position);Pp.add(C);Pp.userData.kid=C}}
  // kiosks: screen planes the game lights, beam top and bay radius from the model
  const mt=b.meta||{};if(mt.kiosks){p.kiosks=[];for(const q of mt.kiosks){const a=q.a,s=Math.sin(a),c=Math.cos(a),r=mt.kiosk_r,sz=mt.screen[2];
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(mt.screen[3],mt.screen[4]),new THREE.MeshBasicMaterial({color:0x4fd8ff,toneMapped:false}));scr.position.set(sz*s,mt.screen[1],sz*c);scr.rotation.y=a+PI;g.add(scr);
    const ki={lx:-r*s,lz:-r*c,ly:mt.kiosk_ly,a,cd:0,ch:0,scr,sc:mt.kiosk_sc,k:q.k};p.kiosks.push(ki);
    SHOW.anim.push([scr,(o,t)=>{const m=o.material.color;if(ki.ch>0)m.setRGB(.4,1,.5).multiplyScalar(.7+.3*Math.sin(t*12));else if(ki.cd>0)m.setRGB(.9,.6,.2);else m.setRGB(.3,.85,1).multiplyScalar(.75+.25*Math.sin(t*2+ki.k))}])}}
  // steam rings rising out of a cooling tower (see-through, no colliders)
  // energy jets of a fountain (additive, see-through, no colliders)
  if(mt.jets)for(const [x,y,z,h,r,ph] of mt.jets){const o=new THREE.Mesh(new THREE.CylinderGeometry(r*.4,r,1,10,1,true),new THREE.MeshBasicMaterial({color:0x7ff6ff,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));g.add(o);
    SHOW.anim.push([o,(o,t)=>{const hh=h*(.8+.25*Math.sin(t*3+ph));o.scale.set(1,hh,1);o.position.set(x,y+hh/2,z)}])}
  if(mt.steam){const [sx,sy,sz,sr]=mt.steam;for(let k=0;k<3;k++){const o=new THREE.Mesh(new THREE.TorusGeometry(sr,sr*.12,8,32),new THREE.MeshBasicMaterial({color:0xdfe8f0,transparent:true,opacity:.35,depthWrite:false}));g.add(o);
    SHOW.anim.push([o,(o,t)=>{const u=(t*.18+k/3)%1;o.rotation.x=PI/2;o.position.set(sx,sy+2+u*22,sz);o.scale.setScalar(.85+u*.7);o.material.opacity=.4*(1-u)*Math.min(1,u*5)}])}}
  return g}

// ---------- the pieces ----------
const SHP=[];
// 01 energy charging station (Blender b01): four kiosks; buy at a kiosk and the arm over its bay charges you on the spot
SHP.push({name:'에너지 충전소',sub:'네 방향 키오스크에서 구매하면 그 자리에서 바로 충전',bl:'b01'});
// 주거 타워 (Blender b02)
SHP.push({name:'주거 타워',sub:'상가 위에 쌓인 네온 메가블록, 유리 엘리베이터, 별관과 하늘다리',bl:'b02'});
// 변신 정비소 (Blender b03)
SHP.push({name:'변신 정비소',sub:'아치 격납고 안 정비 거치대 10개, 벽 통로, 천장 크레인 2대',bl:'b03'});
// 에너지 발전 코어 (Blender b04)
SHP.push({name:'에너지 발전 코어',sub:'4개 관문 격벽 안, 떠 있는 반응로와 자이로 링 3개',bl:'b04'});
// 통신 첨탑 (Blender b05)
SHP.push({name:'통신 첨탑',sub:'170m 격자 철탑, 접시 안테나 플랫폼, 회전 레이더',bl:'b05'});
// 원형 관문 (Blender b06)
SHP.push({name:'원형 관문',sub:'도로 위 300도 장갑 아치, 링을 도는 조명 캐리지, 양쪽 관리동',bl:'b06'});
// 에너지 도관 (Blender b07)
SHP.push({name:'에너지 도관',sub:'120m 파이프 랙, 유리창 속으로 흐르는 에너지, 펌프동 2개',bl:'b07'});
// 사이버 도로 (Blender b08)
SHP.push({name:'사이버 도로',sub:'차로 오를 수 있는 고속도로 상판, 표지 갠트리, 광고판, 육각 교차로',bl:'b08'});
// 경비 초소 (Blender b09)
SHP.push({name:'경비 초소',sub:'방폭벽 안 8각 장갑탑, 플레이어를 상하좌우로 조준하는 포탑',bl:'b09'});
// 돔 회관 (Blender b10)
SHP.push({name:'돔 회관',sub:'갈비뼈 돔과 호박색 창 띠, 아치 현관, 회전하는 홀로그램 왕관',bl:'b10'});
// 조립 공장 (Blender b11)
SHP.push({name:'조립 공장',sub:'톱니 지붕 공장, 3개 하역장, 컨베이어 위 화물과 적재 로봇팔, 굴뚝 3개',bl:'b11'});
// 수송 플랫폼 (Blender b12)
SHP.push({name:'수송 플랫폼',sub:'190m 자기부상 고가 궤도, 캐노피 승강장과 대계단, 오가는 3량 열차',bl:'b12'});
// 거대 시청 (Blender b13)
SHP.push({name:'거대 시청',sub:'대계단 기단과 열주 회랑, 시계 왕관을 단 200m 시청탑, 양쪽 날개동',bl:'b13'});
// 홀로그램 광고탑 (Blender b14)
SHP.push({name:'홀로그램 광고탑',sub:'80m 광고 마스트, 서로 반대로 도는 홀로그램 포스터 링 2단, 빛 기둥',bl:'b14'});
// 착륙장 (Blender b15)
SHP.push({name:'착륙장',sub:'다리 6개 위 60m 육각 패드, 관제탑과 연결 다리, 떠 있는 수송선',bl:'b15'});
// 냉각탑 (Blender b16)
SHP.push({name:'냉각탑',sub:'72m 쌍곡선 냉각탑, 빛나는 냉각수 수조, 피어오르는 증기 고리',bl:'b16'});
// 무기 상점 (Blender b17)
SHP.push({name:'무기 상점',sub:'장갑 2층 상점, 캐논·블레이드 진열창, 회전 간판, 지붕 위 거대 캐논',bl:'b17'});
// 데이터 센터 (Blender b18)
SHP.push({name:'데이터 센터',sub:'깜빡이는 서버 랙 유리 회랑, 지붕 냉각팬 6기, 변압기 마당',bl:'b18'});
// 20 elevated ramp
// modelled in Blender at full size (not scaled): a two-lane deck spirals up 21 m to a lookout deck; cars drive it on exact sloped colliders
SHP.push({name:'고가 램프',sub:'차로 달려 오르는 나선형 고가도로와 전망 데크',w:122,sc:1,build(K){const I=new THREE.Matrix4();
  for(const k in RAMP_MESH){const d=RAMP_MESH[k];K.items.push([bakedMeshGeo(RAMP_MESH,k,false),K.M[d.m]||K.M.gun,I,k.startsWith('nr_')])}
  K.rcols=RAMP_COL}});
// 플라즈마 발전기 (Blender b20)
SHP.push({name:'플라즈마 발전기',sub:'플라즈마 코일 기단, 보라빛 이음선 탑, 네온 날개 고속 로터',bl:'b20'});
// 에너지 분수 광장 (Blender b21)
SHP.push({name:'에너지 분수 광장',sub:'걸어 오르는 3단 수반, 수정과 황동 나선 조형물, 솟구치는 에너지 분수',bl:'b21'});
// 현수교 (Blender b22)
SHP.push({name:'현수교',sub:'두 주탑과 포물선 케이블, 160m 네온 상판, 양끝 계단, 오가는 호버카',bl:'b22'});
// 보급 창고 (Blender b23)
SHP.push({name:'보급 창고',sub:'로봇 크기 컨테이너 더미와 화물 트럭, 레일 갠트리 크레인과 트롤리, 롤업 문 창고',bl:'b23'});
// 기계 첨탑 (Blender b24)
SHP.push({name:'기계 첨탑',sub:'걸어 들어가는 2층 로비 위로 모서리 깎은 금속 단 5개, 황동 띠와 리브, 붉은 빛줄과 스크린, 경사 버팀대와 지느러미 왕관',bl:'b24'});
// 에너지 채굴장 (Blender b25)
SHP.push({name:'에너지 채굴장',sub:'앞이 트인 높은 홀, 피스톤 기계 데크와 빛나는 관, 유리 탱크 두 개, 대형 스크린, 레일 위 빛나는 결정 광차 12대',bl:'b25'});
// 원형 경기장 (Blender b26)
SHP.push({name:'원형 경기장',sub:'로봇 크기 계단 6단이 둘러싼 팔각 경기장, 앞쪽 입구, 계단식 단상과 오벨리스크, 뒤쪽 꺾인 탑 두 개',bl:'b26'});
// structures of the open-world-2 city, shown here as exhibits (built by the building assets in 09e at their own robot scale)
SHP.push({name:'아르데코 마천루',sub:'기단 위 계단식으로 좁아지는 360m 탑, 황동 띠와 피라스터, 금빛 왕관',bl:'b30'});
SHP.push({name:'판상 고층',sub:'300m 판상 타워, 수직 지느러미와 옥상 기계실',bl:'b31'});
SHP.push({name:'쌍둥이 탑',sub:'두 계단식 탑과 빛나는 하늘다리 2개',bl:'b32'});
SHP.push({name:'회전 적층 탑',sub:'층마다 비틀려 쌓인 블록 탑',bl:'b33'});
SHP.push({name:'계단식 빌딩',sub:'3단 셋백 빌딩, 층 띠 조명과 옥상 설비',bl:'b34'});
SHP.push({name:'모서리 깎은 빌딩',sub:'모서리 깎은 중층 빌딩과 옥상 헬리패드',bl:'b35'});
SHP.push({name:'상가 블록',sub:'구시가 상가 건물과 네온 간판',bl:'b37'});
SHP.push({name:'데크 지지동',sub:'플랫폼 데크 아래 하층 도시 건물',bl:'b38'});
SHP.push({name:'공장',sub:'톱니 지붕 공장, 굴뚝, 탱크와 파이프 랙',bl:'b39'});
SHP.push({name:'탱크 단지',sub:'줄지어 선 대형 탱크와 상부 통로, 펌프동',bl:'b40'});
SHP.push({name:'화물 야적장',sub:'레일 선로, 컨테이너 더미, 갠트리 크레인',bl:'b41'});
SHP.push({name:'발전소',sub:'3단 반응로와 측면 탱크, 굴뚝 두 개, 철탑',bl:'b42'});
SHP.push({name:'폐허',sub:'무너져 기운 건물 잔해',bl:'b45'});
SHP.push({name:'외곽 공장',sub:'굴뚝과 저장 탱크가 붙은 공장동',bl:'b46'});
SHP.push({name:'반응로',sub:'3단 반응로와 빛나는 코어, 양쪽 저장탑',bl:'b47'});
SHP.push({name:'송신 철탑',sub:'네 다리 격자 철탑과 붉은 경고등',bl:'b48'});
SHP.push({name:'대형 경기장',sub:'9단 팔각 관람석, 앞이 트인 입구',bl:'b49'});
SHP.push({name:'대로 관문',sub:'170m 기둥 두 개와 금빛 상부 보',bl:'b50'});
SHP.push({name:'궤도 엘리베이터',sub:'계단 피라미드 위 1.5km 테더 탑',bl:'b51'});
SHP.push({name:'중앙 첨탑',sub:'6단 계단식 첨탑과 금빛 왕관',bl:'b52'});
SHP.push({name:'오벨리스크',sub:'기단 위 110m 오벨리스크',bl:'b53'});
// ---------- build / show / hide ----------
function shLabel(n,name,sub){const c=document.createElement('canvas');c.width=640;c.height=200;const x=c.getContext('2d');
  x.fillStyle='rgba(10,18,28,.88)';x.fillRect(0,0,640,200);x.strokeStyle='#6ff3ff';x.lineWidth=6;x.strokeRect(5,5,630,190);
  x.fillStyle='#ffb648';x.font="900 46px 'Noto Sans KR',sans-serif";x.fillText(String(n).padStart(2,'0'),28,78);
  x.fillStyle='#ffffff';x.font="900 54px 'Noto Sans KR',sans-serif";x.fillText(name,108,80);x.fillStyle='#bfe9ff';x.font="700 27px 'Noto Sans KR',sans-serif";x.fillText(sub,30,150);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.PlaneGeometry(16,5),new THREE.MeshBasicMaterial({map:t,toneMapped:false,side:THREE.DoubleSide}))}
// the build runs in slices (one building at a time) while the start screen or the loading screen is up; shBuild() finishes whatever is left
function shBuild(){if(!SHOW.built)genEnd(SHOW)}
SHOW.make=function*(){SHOW.cols=[];SHOW.kiosks=[];const G=new THREE.Group();G.visible=false;scene.add(G);SHOW.grp=G;const M=shMats();
    // soft contact shadow under each building, and a pool of neon spill lights that follow the camera to the nearest buildings
  const aoT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.filter='blur(22px)';q.fillStyle='#000';q.beginPath();q.roundRect?q.roundRect(40,40,176,176,40):q.rect(40,40,176,176);q.fill();return new THREE.CanvasTexture(c)})();
  const aoM=new THREE.MeshBasicMaterial({color:0,map:aoT,transparent:true,opacity:.8,depthWrite:false,fog:false});
  SHOW.lights=[];for(let k=0;k<6;k++){const l=new THREE.PointLight(0xffffff,0,80,1.6);G.add(l);SHOW.lights.push(l)}
  // three rows, one after another down the list; each row starts at the left again, behind the deepest building of the one before,
  // with its own walkway 100 m in front
  let x=SHX+40,row=0,rz=SHZ,zMax=-1e9,xEnd=x;SHOW.rows=[SHZ];
  for(let i=0;i<SHP.length;i++){yield;const p=SHP[i];let g,sc=1,K=null,w,gc={};const n0=SHOW.cols.length;const r=Math.floor(i*3/SHP.length);if(r!==row){row=r;rz=zMax+160;x=SHX+40;SHOW.rows.push(rz)}
    if(p.bl){g=shBlender(p);g.updateMatrixWorld(true);const b0=new THREE.Box3().setFromObject(g);w=b0.max.x-b0.min.x;x-=b0.min.x;g.position.set(x,0,rz);G.add(g);
      for(const m of g.children)if(m.isMesh&&m.material.type==='MeshBasicMaterial'&&m.material.color&&!m.material.map)gc[m.material.color.getHex()]=(gc[m.material.color.getHex()]||0)+m.geometry.attributes.position.count;
      SHOW.nAuto=(SHOW.nAuto||0)+shAutoCol(g,1,shPre(p.bl,g.position.x,rz));if(window.__SHREC)window.__SHREC(p.bl,g.position.x-SHX,SHOW.cols.slice(n0).map(c=>c[1]),rz-SHZ)}
    else if(p.ow2){g=new THREE.Group();const Q=ow2Kit(g,0x51ed270b+i*7919,true);ow2Assets(Q)[p.ow2.kind]({x:0,z:0,...p.ow2});Q.flush();const b=Q.bb;w=b[1]-b[0];x-=b[0];
      // set back so the front stands behind the walkway; colliders from the solid upright pieces
      const oz=Math.max(0,SHWZ+20-b[2]-SHZ);g.position.set(x,0,rz+oz);G.add(g);p.bb=[b[0]+x,b[1]+x,b[2]+rz+oz,b[3]+rz+oz,b[4]];
      for(const [key,A] of Q.B[0]){const m=key%OW2.MAT.length;if(Q.GL(m))continue;for(let a=0;a<A.length;a+=9){const sx=A[a+3],h=A[a+4],sz=A[a+5];if(A[a+8]||sx<1.5||sz<1.5||h<.5)continue;
        const yaw=A[a+7],c=Math.cos(yaw),s=Math.sin(yaw),q={rb:1,cx:A[a]+x,cz:A[a+2]+rz+oz,c,s,hx:sx/2,hz:sz/2,h:A[a+1]+h/2,y0:A[a+1]-h/2},ex=Math.abs(q.hx*c)+Math.abs(q.hz*s),ez=Math.abs(q.hx*s)+Math.abs(q.hz*c);
        q.x0=q.cx-ex;q.x1=q.cx+ex;q.z0=q.cz-ez;q.z1=q.cz+ez;shcAdd(q);SHOW.cols.push([0,q])}}Q.B[0].clear()}
    else{K=shKit();p.build(K);sc=p.sc||SHS;w=p.w*sc;x+=w/2;for(const it of K.items)if(it[1].type==='MeshBasicMaterial'&&it[1].color)gc[it[1].color.getHex()]=(gc[it[1].color.getHex()]||0)+1;
      g=shFinish(K,x,rz,sc);G.add(g);SHOW.nAuto=(SHOW.nAuto||0)+shAutoCol(g,SHG*Math.max(1,sc))}
    const bb=p.bb?new THREE.Box3(new THREE.Vector3(p.bb[0],0,p.bb[2]),new THREE.Vector3(p.bb[1],p.bb[4],p.bb[3])):new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3());
    const ao=new THREE.Mesh(new THREE.PlaneGeometry(sz.x*1.45+6,sz.z*1.45+6,Math.ceil(sz.x/28),Math.ceil(sz.z/28)),aoM);ao.rotation.x=-PI/2;ao.position.set((bb.min.x+bb.max.x)/2,.015,(bb.min.z+bb.max.z)/2);G.add(ao);
    const top=Object.entries(gc).sort((a,b)=>b[1]-a[1])[0];zMax=Math.max(zMax,bb.max.z);SHOW.items.push({x,z:rz,w,g,cx:(bb.min.x+bb.max.x)/2,hw:sz.x/2,name:p.name,lc:top?+top[0]:0x6ff3ff,lp:new THREE.Vector3(x,Math.min(sz.y*.4,14)+2,bb.min.z-5),lr:Math.max(40,sz.x*1.2)});
    if(p.kiosks)for(const k of p.kiosks){k.x=k.lx+x;k.z=k.lz+rz;SHOW.kiosks.push(k)}
    if(K&&K.kiosks)for(const k of K.kiosks){k.x=k.lx*sc+x;k.z=k.lz*sc+rz;k.sc=sc;k.ly*=sc;SHOW.kiosks.push(k)}
    // exact deck colliders (rotated boxes; the ramp's deck is kept out of the column raster)
    if(K&&K.rcols)for(const [cx,cz,yaw,hx,hz,h,y0] of K.rcols){const c=Math.cos(yaw),s=Math.sin(yaw),q={rb:1,cx:cx*sc+x,cz:cz*sc+rz,c,s,hx:hx*sc,hz:hz*sc,h:h*sc,y0:y0*sc},ex=Math.abs(q.hx*c)+Math.abs(q.hz*s),ez=Math.abs(q.hx*s)+Math.abs(q.hz*c);
      q.x0=q.cx-ex;q.x1=q.cx+ex;q.z0=q.cz-ez;q.z1=q.cz+ez;shcAdd(q);SHOW.cols.push([0,q])}
    x=p.bl||p.ow2?bb.max.x+SHGAP:x+w/2+SHGAP;xEnd=Math.max(xEnd,x)}yield;
  // a row of its own behind the others: one petal of map 2's plaza wall, its open side towards the walkway
  {rz=zMax+160;const g=new THREE.Group(),px=SHX+450;SHOW.rows.push(rz);G.add(g);SHOW.pw=pwAdd(g,[{x:px,y:0,z:rz-325,a:0}]);zMax=rz+425;xEnd=Math.max(xEnd,px+420);
    SHOW.items.push({x:px,z:rz,w:800,g,cx:px,hw:400,name:'광장 성벽',lc:0x6ff3ff,lp:new THREE.Vector3(px,16,rz+330),lr:60})}
  yield;x=xEnd;SHOW.end=x;SHOW.zEnd=zMax+260;
  // the transparent floor: tinted glass over nothing, with a glowing grid and a lit walkway in front of the row
  const L=x-SHX+200,cx=(SHX+x)/2,FD=SHOW.zEnd-(SHZ-260),fz=(SHOW.zEnd+SHZ-260)/2;
  // the big planes are cut into cells of about 40 m: across a single 2.6 km triangle the card's depth values drift by more than the
  // gap between the layers, and shadows and light strips flicker through the floor
  const cell=(w,d)=>new THREE.PlaneGeometry(w,d,Math.ceil(w/40),Math.ceil(d/40)),fg=cell(L,FD);const fl=new THREE.Mesh(fg,M.floor);fl.rotation.x=-PI/2;fl.position.set(cx,-.02,fz);fl.receiveShadow=true;fl.renderOrder=-1;G.add(fl);SHOW.floor=fl;
  {const r=new THREE.Mesh(fg,REFL.mat);r.rotation.x=-PI/2;r.position.set(cx,.008,fz);r.renderOrder=-.5;r.frustumCulled=false;G.add(r);REFL.mesh=r}
  const pts=[],ln=(x0,z0,x1,z1)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/60);for(let k=0;k<n;k++)for(const t of[k/n,(k+1)/n])pts.push(lerp(x0,x1,t)-cx,0,lerp(z0,z1,t)-fz)};
  for(let gx=Math.ceil((SHX-100)/10)*10;gx<=x+100;gx+=10)ln(gx,SHZ-260,gx,SHOW.zEnd);for(let gz=-260;gz<=SHOW.zEnd-SHZ;gz+=10)ln(SHX-100,SHZ+gz,x+100,SHZ+gz);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const lm=new THREE.LineBasicMaterial({color:0x4fd8ff,transparent:true,opacity:.22,depthWrite:false});lm.customProgramCacheKey=()=>'grid';
  // far away the lines lie closer together than the pixels and turn into a crawling pattern: they fade out with the distance over the eye height
  lm.onBeforeCompile=s=>{s.vertexShader='varying vec3 vGP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGP=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;');
    s.fragmentShader='varying vec3 vGP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float d2=dot(vGP,vGP);diffuseColor.a*=1.-smoothstep(900.,3600.,d2/max(abs(vGP.y),1.));}')};
  const gl=new THREE.LineSegments(lg,lm);gl.position.set(cx,0,fz);gl.renderOrder=-.1;G.add(gl);  // before the contact shadows, which darken it
  for(const r0 of SHOW.rows){const wz=SHWZ-SHZ+r0;const wk=new THREE.Mesh(cell(L-150,10),new THREE.MeshStandardMaterial({color:0x13202c,metalness:.4,roughness:.6,transparent:true,opacity:.6,depthWrite:false}));wk.renderOrder=-.4;wk.rotation.x=-PI/2;wk.position.set(cx,.01,wz);G.add(wk);
  for(const s of[-1,1]){const e=new THREE.Mesh(cell(L-150,.3),M.glowC);e.rotation.x=-PI/2;e.position.set(cx,.02,wz+s*5);G.add(e)}
  for(let ax=SHX+20;ax<x;ax+=24){const a=new THREE.Mesh(new THREE.ConeGeometry(1,2.2,3),M.glowA);a.rotation.set(-PI/2,0,-PI/2);a.position.set(ax,.05,wz);a.scale.y=.05;G.add(a)}}
  for(const a of SHOW.anim){let o=a[0];while(o.parent&&o.parent!==G)o=o.parent;a[2]=o.parent===G?o:null}
  bloomTag(G);yield;G.updateMatrixWorld(true);{const mv=new Map();for(const a of SHOW.anim)if(a[2]){if(!mv.has(a[2]))mv.set(a[2],[]);mv.get(a[2]).push(a[0])}
    for(const it of SHOW.items){yield;stillGroup(it.g,mv.get(it.g))}hideRest(G)}
  SHOW.built=true};
// cyber sky: night-blue gradient with stars and far tower silhouettes with lit windows
let SKY_OLD=null,SKY_CY=null;
function shSky(){if(SKY_CY)return SKY_CY;const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05080f');g.addColorStop(.32,'#101b2c');g.addColorStop(.47,'#2b3a4e');g.addColorStop(.5,'#44546a');g.addColorStop(.53,'#2a3442');g.addColorStop(1,'#0e141c');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<700;k++){const a=Math.random();x.fillStyle=`rgba(255,255,255,${.25+a*.7})`;x.fillRect(Math.random()*W,Math.random()*H*.42,a>.92?2:1,a>.92?2:1)}
  for(let L=0;L<3;L++){const base=H/2+2-L*2;for(let px=0;px<W;){const w=14+Math.random()*40,h=(20+Math.random()*(70-L*18))*(Math.random()<.12?2:1);x.fillStyle=['#1d2633','#161d28','#10161e'][L];x.fillRect(px,base-h,w,h);
      if(Math.random()<.5){x.fillRect(px+w/2-1,base-h-14,2,14)}x.fillStyle=L===2?'rgba(255,182,72,.85)':'rgba(111,243,255,.55)';for(let q=0;q<h*w/90;q++)x.fillRect(px+2+Math.random()*(w-4),base-h+3+Math.random()*(h-6),2,1.5);px+=w+Math.random()*6}}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;SKY_CY=t;return t}
const HEMI=scene.children.find(o=>o.isHemisphereLight);
// the showroom lights and environment change every material's shader: compile them all at once now, not one by one mid-game
let WARMING=false;/* set while the loader compiles in the background itself */
function shWarm(){if(WARMING)return;try{renderer.compile(scene,camera)}catch(e){}}
// the night-city environment (sky, fog, lights, bloom) is shared by the showroom and open world 2: on while either of them is
const CYE=new Set();
function cyEnv(k,on){const was=CYE.size>0;if(on)CYE.add(k);else CYE.delete(k);const now=CYE.size>0;if(was===now)return;
  if(now){SKY_OLD={map:skyDome.material.map,fog:scene.fog.color.getHex(),dens:scene.fog.density,bg:scene.background.getHex(),hemi:HEMI?HEMI.intensity:0,sun:sun.intensity,sunc:sun.color.getHex(),exp:renderer.toneMappingExposure,env:scene.environment};
    skyDome.material.map=shSky();skyDome.material.needsUpdate=true;scene.fog.color.set(0x2b3a4e);scene.fog.density=.0011;scene.background.set(0x2b3a4e);if(HEMI)HEMI.intensity=.42;sun.intensity=1.7;sun.color.set(0xd9e4ff);renderer.toneMappingExposure=1.05;scene.environment=shEnv();BLOOM.on=(SET.q??1)>=2}
  else if(SKY_OLD){skyDome.material.map=SKY_OLD.map;skyDome.material.needsUpdate=true;scene.fog.color.set(SKY_OLD.fog);scene.fog.density=SKY_OLD.dens;scene.background.set(SKY_OLD.bg);if(HEMI)HEMI.intensity=SKY_OLD.hemi;sun.intensity=SKY_OLD.sun;sun.color.set(SKY_OLD.sunc);renderer.toneMappingExposure=SKY_OLD.exp;scene.environment=SKY_OLD.env;BLOOM.on=false}}
function shSet(on){if(SHOW.on===on)return;SHOW.on=on;if(on)shBuild();SHOW.grp.visible=on;document.body.classList.toggle('showroom',on);
  cyEnv('sh',on);REFL.on=on&&(SET.q??1)>=2;if(on)shWarm()}
// ---- kiosk charging: stand on a bay, buy, and the arm above pours energy into you ----
let shBeam=null,shBtn=null,shNear=null,shBuy=false;
function shKiosk(dt){const F=FIGHTERS[0],P=F.P;
  if(!shBtn){document.body.insertAdjacentHTML('beforeend','<button id="buyE" aria-label="에너지 구매"><b>⚡ 에너지 구매</b><small>F</small></button>');shBtn=document.getElementById('buyE');
    const go=e=>{e.preventDefault();e.stopPropagation();shBuy=true};shBtn.addEventListener('pointerdown',go);addEventListener('keydown',e=>{if(e.code==='KeyF'&&shNear)shBuy=true})}
  if(!shBeam){shBeam=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.6,1,16,1,true),new THREE.MeshBasicMaterial({color:0x7ff6ff,transparent:true,opacity:.55,toneMapped:false,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));shBeam.layers.enable(1);scene.add(shBeam)}
  shNear=null;for(const k of SHOW.kiosks){k.cd=Math.max(0,k.cd-dt);if(Math.hypot(P.pos.x-k.x,P.pos.z-k.z)<5.2*(k.sc||1)&&P.hp>0)shNear=k}
  const can=shNear&&shNear.cd<=0&&shNear.ch<=0;shBtn.classList.toggle('show',!!shNear);shBtn.classList.toggle('off',!can);
  if(shNear){const b=shBtn.querySelector('b');b.textContent=shNear.ch>0?'⚡ 충전 중…':shNear.cd>0?`재충전 대기 ${Math.ceil(shNear.cd)}초`:'⚡ 에너지 구매'}
  if(shBuy&&can){shNear.ch=1.8;try{sfx.ult()}catch(e){}}shBuy=false;
  let act=null;for(const k of SHOW.kiosks)if(k.ch>0){act=k;k.ch-=dt;
    // energy flows in while the beam is on: health and the super gauge fill up
    if(Math.hypot(P.pos.x-k.x,P.pos.z-k.z)<6.5*(k.sc||1)){P.hp=Math.min(F.S.hp,P.hp+F.S.hp*dt/1.6);P.lag=Math.max(P.lag,P.hp);P.uc=Math.min(1,(P.uc||0)+dt/1.6);P.en=Math.min(100,(P.en??100)+100*dt/1.6);
      if(Math.random()<dt*25)sparks2(P.pos.x+(Math.random()-.5)*2,P.pos.y+2+Math.random()*3,P.pos.z+(Math.random()-.5)*2,0,1,0,4,4,.6)}
    if(k.ch<=0){k.ch=0;k.cd=6;try{tone(880,.12,'sine',.08,1320);tone(1320,.18,'sine',.06,1760,.1)}catch(e){}}}
  shBeam.visible=!!act;if(act){const top=act.ly||8.5,bot=Math.max(.3,P.pos.y+.2),h=top-bot;{const w=(1+.15*Math.sin(time*30))*(act.sc||1);shBeam.scale.set(w,h,w)}shBeam.position.set(act.x,bot+h/2,act.z);shBeam.material.opacity=.35+.25*Math.sin(time*20)}}
function shLights(){const c=camera.position,D=it=>Math.hypot(it.x-c.x,it.lp.z-c.z),L=SHOW.items.slice().sort((a,b)=>D(a)-D(b));
  const n=SHOW.lights.length,dn=L[n]?D(L[n]):1e9;
  // a light fades in/out as its building enters/leaves the nearest six, so swapping never pops the lighting
  SHOW.lights.forEach((l,k)=>{const it=L[k];if(!it){l.intensity=0;return}l.position.copy(it.lp);l.color.setHex(it.lc);l.distance=it.lr+30;l.intensity=1.6*Math.min(1,Math.max(0,(dn-D(it))/40))})}
function shTick(dt=1/60){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>20000&&P.pos.x<60000);shSet(on);m1SpecTick();if(!on){if(shBtn)shBtn.classList.remove('show');if(shBeam)shBeam.visible=false;return}shKiosk(dt);shLights();const t=time,cx=camera.position.x;
  // buildings far down the row (past the fog) are hidden and their moving parts rest
  for(const it of SHOW.items){const v=Math.abs(it.cx-cx)-it.hw<950;if(it.g.visible!==v)it.g.visible=v}
  if(SHOW.pw)pwTick(SHOW.pw);
  for(const a of SHOW.anim){if(a[2]&&!a[2].visible)continue;a[1](a[0],t)}shDynTick()}
