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
function shAutoCol(g,cs=SHG){g.updateMatrixWorld(true);const ms=[];for(const me of g.children)if(me.userData.st&&!me.userData.nr)ms.push([me,null]);const out=shMerge(shRaster(ms,g.position.x,g.position.z,0,cs));
  for(const c of out){shcAdd(c);SHOW.cols.push([0,c])}
  // moving parts (trains, cranes, signs, the shuttle...): their own boxes in their own frame, placed every frame while they turn only about the vertical
  for(const [o,fn] of SHOW.anim.slice(SHOW.na0||0)){const ms2=[];
    // a part that turns (gyro rings, spinning panels, turrets) gets a fixed collider around everything it sweeps through (a full turn for anything that yaws)
    let tilt=false,turn=false,y0=null;for(let k=0;k<14;k++){fn(o,k*1.37);o.updateMatrixWorld(true);const e=o.matrixWorld.elements,yw=Math.atan2(e[8],e[10]);if(e[5]/Math.hypot(e[4],e[5],e[6])<.995)tilt=true;if(y0===null)y0=yw;else if(Math.abs(Math.atan2(Math.sin(yw-y0),Math.cos(yw-y0)))>.02)turn=tilt=true}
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

// ---------- the pieces ----------
const SHP=[];
// 01 energy charging station: four kiosks (N/E/S/W); buy at a kiosk and the arm above its bay charges you on the spot
SHP.push({name:'에너지 충전소',sub:'4방향 키오스크에서 구매하면 그 자리에서 바로 충전',w:62,build(K){
  K.kiosks=[];
  K.cyl(26,27,.3,0,.15,0,'gun',8);K.cyl(9,10,.5,0,.4,0,'dark',8);
  // central energy core: armoured column, glass tank with a slowly turning crystal, crown ring
  K.cyl(5,6.5,4,0,2.4,0,'gun',8);for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;K.box(.5,3.6,2.6,Math.cos(a)*6,2.4,Math.sin(a)*6,k%2?'red':'panel',-a)}
  K.cyl(3.6,3.6,9,0,8.9,0,'glass',20);for(const y of[4.6,13.2])K.cyl(4.2,4.2,.8,0,y,0,'steel',20);K.tor(4.3,.14,0,9,0,'glowC',PI/2,0,24);
  K.cyl(5.2,4,1.6,0,14.4,0,'gun',8);K.cyl(1,1.6,6,0,18,0,'steel',8);K.oct(1.3,0,21.8,0,'glowA',1.6);K.colC(0,0,6.6,15);
  K.mov(shPart(q=>{q.oct(2,0,0,0,'glowA',2);q.tor(2.6,.1,0,0,0,'glowA',PI/2,0,24)}),(o,t)=>{o.position.set(0,8.9+Math.sin(t*1.4)*.5,0);o.rotation.y=t*.8});
  // roof ring on four legs
  for(let k=0;k<4;k++){const a=k/4*2*PI+PI/4,x=Math.cos(a)*19,z=Math.sin(a)*19;K.cyl(.7,1,13,x,6.5,z,'steel',10);K.cyl(1.6,1.6,.5,x,.55,z,'brass',10);K.colC(x,z,1.1,13)}
  K.tor(19,.9,0,13.2,0,'gun',PI/2,0,48);K.tor(19,.2,0,12.4,0,'glowW',PI/2,0,48);K.tor(19.9,.14,0,13.9,0,'glowA',PI/2,0,48);
  for(let k=0;k<4;k++){const a=k/4*2*PI,c=Math.cos(a),s=Math.sin(a);K.box(.9,.9,19,c*9.5,13.2,s*9.5,'gun',-a+PI/2)}
  // four wings: kiosk facing outward, a charging bay in front of it, an arm reaching over the bay
  for(let k=0;k<4;k++){const a=k/4*2*PI,c=Math.cos(a),s=Math.sin(a),ry=-a+PI/2,P=(r,l=0)=>[c*r-s*l,s*r+c*l];
    // bay
    {const [bx,bz]=P(19);K.cyl(5.2,5.2,.12,bx,.36,bz,'dark',24);K.tor(5.2,.12,bx,.43,bz,'glowC',PI/2,0,32);K.tor(3.4,.06,bx,.43,bz,'glowC',PI/2,0,32);
      for(let q=0;q<4;q++){const qa=q/4*2*PI+PI/4;K.box(1.4,.08,.3,bx+Math.cos(qa)*4.3,.44,bz+Math.sin(qa)*4.3,'glowA',-qa)}}
    // kiosk
    {const [kx,kz]=P(11.5);K.box(4.4,.6,3,kx,.6,kz,'steel',ry);K.box(3.6,4.4,1.6,kx,3.1,kz,'gun',ry);const [sx,sz]=P(12.35);K.box(3,2,.12,sx,3.8,sz,'dark',ry);
      const [ex,ez]=P(12.6);K.box(3.8,.5,.9,ex,1.9,ez,'brass',ry);K.box(.5,.5,.1,ex,2.3,ez,'glowA',ry);K.colB(kx-2.3,kz-2.3,kx+2.3,kz+2.3,5.4);
      const scr=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.7),new THREE.MeshBasicMaterial({color:0x4fd8ff,toneMapped:false}));
      const ki={lx:P(19)[0],lz:P(19)[1],ly:8.5,a,cd:0,ch:0,scr};K.kiosks.push(ki);
      K.mov(scr,(o,t)=>{o.position.set(c*12.43,3.8,s*12.43);o.rotation.y=-a+PI/2;const m=o.material.color;if(ki.ch>0)m.setRGB(.4,1,.5).multiplyScalar(.7+.3*Math.sin(t*12));else if(ki.cd>0)m.setRGB(.9,.6,.2);else m.setRGB(.3,.85,1).multiplyScalar(.75+.25*Math.sin(t*2+k))})}
    // charging arm from the roof ring over the bay, with an emitter head
    {const [ax,az]=P(19);K.box(1,1,6,c*16,12.4,s*16,'steel',ry);K.cyl(.6,.6,3,ax,11,az,'gun',12);K.cyl(1.4,.8,1.2,ax,9.2,az,'brass',12);K.cyl(1,1,.15,ax,8.55,az,'glowC',16)}}}});
// 02 habitation tower
SHP.push({name:'주거 타워',sub:'층층이 쌓인 원통 거주 모듈, 엘리베이터 척추',w:36,build(K){
  let y=0;const R=[14,13,12,11,10,9,7.5];R.forEach((r,i)=>{const h=i===0?10:8;K.cyl(r,r+.6,h,0,y+h/2,0,i%2?'gun':'panel',24);K.cyl(r+.15,r+.15,1.1,0,y+h-1.3,0,'glowA',24);
    for(let k=0;k<12;k++){const a=k/12*2*PI;K.box(.7,h,1.2,Math.cos(a)*(r+.3),y+h/2,Math.sin(a)*(r+.3),'dark',-a)}
    if(i%2===0)for(let k=0;k<3;k++){const a=k/3*2*PI+i;K.sph(2.6,Math.cos(a)*(r+1.8),y+h*.5,Math.sin(a)*(r+1.8),'steel',1.2,14);K.cyl(.9,.9,.2,Math.cos(a)*(r+3.9),y+h*.5,Math.sin(a)*(r+3.9),'glowC',12,0,PI/2,-a)}
    y+=h});
  K.box(3,y+6,3,0,(y+6)/2,-15.5,'steel');K.box(1.2,y+6,.2,0,(y+6)/2,-17.05,'glowC');K.colB(-1.5,-17,1.5,-14,y+6);K.colC(0,0,14.6,y);
  K.cyl(4,6,4,0,y+2,0,'gun',12);K.cyl(.4,.8,16,0,y+12,0,'steel',8);for(const h of[y+6,y+10,y+14])K.tor(1.4,.12,0,h,0,'glowC',PI/2,0,16);
  K.mov(new THREE.Mesh(new THREE.SphereGeometry(.7,12,8),K.M.glowR.clone()),(o,t)=>{o.position.set(0,y+20.6,0);o.material.color.setRGB(1,.3,.25).multiplyScalar(.4+.6*(Math.sin(t*3)>0?1:.2))})}});
// 03 transform maintenance hangar: a long arched hall with ten maintenance cradles inside (walk in through either end)
SHP.push({name:'변신 정비소',sub:'안으로 들어가면 정비 거치대 10개, 천장 크레인 2대',w:46,build(K){
  const L=64,R=17;K.box(34,.5,L+4,0,.25,0,'dark');
  for(let z=-L/2;z<=L/2+.01;z+=4){K.tor(R,.6,0,0,z,z===-L/2||z>=L/2-.01?'red':'gun',0,0,24,PI)}
  {const g=new THREE.CylinderGeometry(R-.2,R-.2,L,28,1,true,PI/2,PI);K.items.push([g,K.M.panel,new THREE.Matrix4().makeRotationX(PI/2)])}
  for(const z of[-L/2,L/2])K.tor(R-1,.2,0,0,z+(z<0?-.4:.4),'glowA',0,0,24,PI);
  for(let z=-L/2+4;z<L/2;z+=8)K.tor(R-1.2,.08,0,0,z,'glowW',0,0,24,PI);// light strips under the arches
  for(let z=-L/2+2;z<L/2;z+=4)for(const s of[-1,1])K.box(.4,.06,2.2,s*2.6,.52,z,'glowC');
  // ten cradles, five a side, facing the central aisle
  for(let z=-24;z<=24;z+=12)for(const s of[-1,1]){const x=s*9;
    K.box(7,.3,8,x,.65,z,'brass');K.box(6.6,.06,7.6,x,.82,z,'dark');
    for(const dz of[-3.2,3.2]){K.box(.7,10,.7,x+s*2.8,5,z+dz,'steel');K.colC(x+s*2.8,z+dz,.5,10)}
    K.box(.8,.7,7.4,x+s*2.8,10.2,z,'gun');for(const dz of[-2,2]){K.box(3.6,.45,.45,x+s*1.2,8.2,z+dz,'gun');K.box(.4,.4,1.6,x-s*.5,8.2,z+dz,'glowC')}
    K.box(1.2,3,2.4,x+s*3.6,1.5,z,'red');K.box(.1,1.2,1.6,x+s*3,2,z,'glowC');// tool cabinet + screen
    K.box(.12,.12,6.6,x-s*3.4,.9,z,'glowA')}
  for(const x of[-5,5])K.box(.7,.7,L,x,14.6,0,'steel');
  for(let c=0;c<2;c++)K.mov(shPart(k=>{k.box(11,.9,1.6,0,0,0,'red');k.box(1.6,2,1.6,0,-1.4,0,'gun');k.box(.3,6,.3,0,-4.6,0,'steel');k.box(1.8,.5,1.8,0,-7.8,0,'brass');k.box(.6,.2,.6,0,-8.1,0,'glowC')}),(o,t)=>{o.position.set(0,14,Math.sin(t*.3+c*PI)*26)});
  K.colB(-17.5,-L/2-1,-14.5,L/2+1,15);K.colB(14.5,-L/2-1,17.5,L/2+1,15);K.colB(-15,-L/2-1,15,L/2+1,17,15)}});
// 04 power reactor core
SHP.push({name:'에너지 발전 코어',sub:'자이로 링이 도는 반응로, 도관 4개',w:46,build(K){
  K.cyl(19,20,5,0,2.5,0,'gun',24);K.cyl(19.2,19.2,.4,0,5.1,0,'glowC',24);K.cyl(12,12,.4,0,5.3,0,'dark',24);K.colC(0,0,19.5,5.2);
  for(let k=0;k<4;k++){const a=k/4*2*PI+PI/4,x=Math.cos(a)*16,z=Math.sin(a)*16;K.cyl(1.4,1.8,22,x,16,z,'steel',12);K.cyl(2,2,1,x,27.2,z,'brass',12);K.colC(x,z,1.8,27);
    K.cyl(.7,.7,Math.hypot(x,z)-7,x/2,25,z/2,'gun',10,PI/2,0,-a+PI/2);for(const y of[10,16,22])K.tor(1.5,.14,x,y,z,'glowC',PI/2,0,18)}
  K.mov(new THREE.Mesh(new THREE.SphereGeometry(5.5,28,18),K.M.glowC.clone()),(o,t)=>{o.position.set(0,16,0);const s=1+.05*Math.sin(t*4);o.scale.setScalar(s);o.material.color.setRGB(.4,.95,1).multiplyScalar(.75+.25*Math.sin(t*4))});
  K.sph(4.2,0,16,0,'glowW',1,16);
  for(let k=0;k<3;k++){const r=8+k*1.7;K.mov(shPart(q=>{q.tor(r,.35,0,0,0,k%2?'brass':'steel',0,0,48);for(let s=0;s<6;s++){const a=s/6*2*PI;q.box(.9,.9,.9,Math.cos(a)*r,Math.sin(a)*r,0,'glowA')}}),(o,t)=>{o.position.set(0,16,0);o.rotation.set(t*(.4+k*.2)+k,t*(.3+k*.15),k*1.1)})}}});
// 05 communication spire
SHP.push({name:'통신 첨탑',sub:'회전 안테나 접시와 경고등이 있는 70m 첨탑',w:30,build(K){
  K.cyl(9,11,3,0,1.5,0,'gun',8);K.colC(0,0,10,3);let y=3;for(const [r0,r1,h] of[[7,8,14],[5.5,6.8,14],[4,5.3,14],[2.5,3.8,12],[1.2,2.3,10]]){K.cyl(r0,r1,h,0,y+h/2,0,'panel',8);K.cyl(r0+.1,r0+.1,.6,0,y+h-.4,0,'glowC',8);y+=h}
  for(let k=0;k<4;k++){const a=k/4*2*PI;K.box(.6,30,3,Math.cos(a)*7.4,16,Math.sin(a)*7.4,'red',-a)}
  K.cyl(.25,.5,12,0,y+6,0,'steel',8);K.colC(0,0,8,y);
  K.mov(shPart(q=>{q.sph(5,0,0,0,'steel',.35,20,PI/2);q.cyl(.3,.3,4,0,1.5,0,'gun',8);q.oct(.6,0,3.4,0,'glowC')}),(o,t)=>{o.position.set(3.5,44,0);o.rotation.set(-PI/2+.4,t*.6,0)});
  K.mov(new THREE.Mesh(new THREE.SphereGeometry(1,12,8),K.M.glowR.clone()),(o,t)=>{o.position.set(0,y+12.5,0);o.material.color.setRGB(1,.25,.2).multiplyScalar(Math.sin(t*2.4)>.3?1:.15)})}});
// 06 ring gate
SHP.push({name:'원형 관문',sub:'도로가 지나가는 거대한 고리, 동심원 조명',w:44,build(K){
  const R=17;K.tor(R,2.4,0,R+2,0,'gun',0,0,48);K.tor(R-2.6,.5,0,R+2,0,'brass',0,0,48);K.tor(R+2.7,.4,0,R+2,0,'dark',0,0,48);
  for(let k=0;k<24;k++){const a=k/24*2*PI;K.box(1.2,1.2,5.4,Math.cos(a)*R,R+2+Math.sin(a)*R,0,k%3?'panel':'glowA',0,0,a)}
  for(const s of[-1,1]){K.plated(6,12,9,s*(R+1),6,0,'gun','glowC',.8);K.colB(s*(R+1)-3,-4.5,s*(R+1)+3,4.5,12)}
  K.box(26,.3,40,0,.15,0,'dark');for(const s of[-1,1])K.box(.3,.05,40,s*6,.32,0,'glowC');
  K.mov(shPart(q=>{q.tor(9,.6,0,0,0,'steel',0,0,40);for(let k=0;k<8;k++){const a=k/8*2*PI;q.box(.5,8,.5,Math.cos(a)*4.5,Math.sin(a)*4.5,0,'dark',0,0,a+PI/2);q.box(1.6,1.6,.6,Math.cos(a)*9,Math.sin(a)*9,0,'glowW')}q.cyl(2.2,2.2,.6,0,0,0,'glowC',20,PI/2)}),(o,t)=>{o.position.set(0,R+2,-2.2);o.rotation.z=t*.25})}});
// 07 energy conduit
SHP.push({name:'에너지 도관',sub:'받침대 위 3중 파이프, 흐르는 에너지 표시',w:58,build(K){
  const L=52;for(let x=-L/2;x<=L/2;x+=10.4){K.box(1,9,10,x,4.5,0,'gun');K.box(1.6,1,11,x,9,0,'steel');K.colB(x-.6,-5,x+.6,5,9.5)}
  for(const [z,y,r] of[[-3,11,1.6],[0,13,1.9],[3,11,1.6]]){K.cyl(r,r,L+4,0,y,z,'steel',20,0,PI/2);for(let x=-L/2;x<=L/2;x+=5.2)K.tor(r+.12,.22,x,y,z,'brass',0,PI/2,20)}
  for(const [z,y,r] of[[-3,11,1.6],[0,13,1.9],[3,11,1.6]])for(let k=0;k<5;k++)K.mov(new THREE.Mesh(new THREE.CylinderGeometry(r+.06,r+.06,1.4,20),K.M.glowC),(o,t)=>{o.rotation.z=PI/2;o.position.set(-L/2+(((t*9+k*L/5+z*3)%L)+L)%L,y,z)})}});
// 08 cyber road segment
SHP.push({name:'사이버 도로',sub:'금속 상판, 빛나는 차선, 가로등 난간',w:66,build(K){
  const L=60,W=16;K.box(L,.4,W,0,.2,0,'dark');for(let x=-L/2+3;x<L/2;x+=6)K.box(5.7,.08,W-.6,x,.44,0,'gun');
  for(let x=-L/2+2;x<L/2;x+=8)K.box(4,.05,.25,x,.5,0,'glowC');for(const s of[-1,1])K.box(L,.05,.22,0,.5,s*(W/2-1.1),'glowA');
  for(const s of[-1,1]){K.box(L,1.1,.5,0,.95,s*(W/2+.25),'steel');K.box(L,.12,.6,0,1.55,s*(W/2+.25),'glowC');for(let x=-L/2+5;x<L/2;x+=15){K.cyl(.2,.3,8,x,4.4,s*(W/2+.3),'steel',8);K.box(.4,.3,3.4,x,8.3,s*(W/2-1.2),'gun');K.box(.25,.08,2.6,x,8.1,s*(W/2-1.2),'glowW')}
    K.colB(-L/2,s*(W/2+.25)-.3,L/2,s*(W/2+.25)+.3,1.5)}
  // hex junction node at the far end
  K.cyl(11,11,.4,L/2+9,.2,0,'dark',6);K.cyl(5,5,.5,L/2+9,.45,0,'glowC',6);K.cyl(4.6,4.6,.6,L/2+9,.5,0,'gun',6)}});
// 09 sentry tower: the turret tracks the player in yaw AND pitch
SHP.push({name:'경비 초소',sub:'8각 장갑 탑, 플레이어를 상하좌우로 조준하는 포탑',w:26,build(K){
  K.cyl(6,7.5,18,0,9,0,'gun',8);K.cyl(6.6,6.6,.5,0,6,0,'glowR',8);for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;K.box(.5,16,3.2,Math.cos(a)*6.9,9,Math.sin(a)*6.9,k%2?'red':'panel',-a)}
  K.cyl(7.2,6.4,2,0,19,0,'steel',8);K.colC(0,0,7.5,20);
  const yaw=shPart(q=>{q.cyl(4,4.6,3,0,1.5,0,'red',12);for(const s of[-1,1])q.box(.8,3.4,2.6,s*2.4,4.4,0,'gun')});
  const pitch=shPart(q=>{q.box(3.8,2.2,3.6,0,0,0,'gun');for(const s of[-1,1]){q.cyl(.35,.35,6.4,s*.9,0,3.8,'steel',10,PI/2);q.cyl(.5,.5,.4,s*.9,0,6.9,'glowR',10,PI/2);q.tor(.5,.1,s*.9,0,2,'brass',0,0,12)}
    q.box(1.2,.9,1,2.6,1.2,.4,'steel');q.cyl(.45,.6,.3,2.6,1.2,1,'glowW',12,PI/2)});
  pitch.position.y=4.4;yaw.add(pitch);const st={y:0,p:0};
  K.mov(yaw,(o,t)=>{o.position.set(0,20,0);const e=o.parent.matrixWorld.elements,W={x:e[12],z:e[14]},P=FIGHTERS[0].P.pos,dx=P.x-W.x,dz=P.z-W.z,dy=P.y+3-24.4*e[5],d=Math.hypot(dx,dz);
    let ty,tp;if(d<160){ty=Math.atan2(dx,dz);tp=clamp(Math.atan2(dy,Math.max(d,1)),-1.1,.55)}else{ty=Math.sin(t*.5)*1.4;tp=-.2+Math.sin(t*.8)*.35}
    st.y=lerpAng(st.y,ty,.08);st.p+=(tp-st.p)*.08;o.rotation.y=st.y;pitch.rotation.x=-st.p})}});
// 10 dome hall
SHP.push({name:'돔 회관',sub:'갈비뼈 구조 반구 돔, 호박색 창 띠',w:44,build(K){
  const R=18;K.cyl(R+1,R+1.5,3,0,1.5,0,'gun',32);K.cyl(R+.2,R+.2,1.2,0,3.4,0,'glowA',32);K.sph(R,0,3.6,0,'panel',.8,32,PI/2);K.colC(0,0,R+1.2,3+R*.8);
  for(let k=0;k<10;k++)K.tor(R+.3,.4,0,3.6,0,'gun',0,k/10*PI,32,PI);K.sph(3,0,3.6+R*.8,0,'glass',1,16);K.cyl(.3,.3,6,0,3.6+R*.8+4,0,'steel',8);
  K.box(8,9,6,0,4.5,-R,'gun');K.box(6,7,.2,0,4.5,-R-3.1,'glowA');K.tor(4.2,.4,0,9,-R-3,'red',0,0,24,PI)}});
// 11 fabrication plant
SHP.push({name:'조립 공장',sub:'톱니 지붕, 굴뚝, 컨베이어와 화물 큐브',w:52,build(K){
  K.plated(40,14,24,0,7,0,'gun','glowA',1.2);K.colB(-20,-12,20,12,14);
  for(let x=-18;x<20;x+=6){K.box(6,3,24,x+3,15.5,0,'panel',0,0,.35);K.box(.2,2.6,23,x+.4,15.3,0,'glowC')}
  for(const [x,z] of[[-12,8],[-4,8],[4,8]]){K.cyl(1.8,2.2,16,x,22,z,'steel',14);for(const y of[18,24,29])K.tor(2,.18,x,y,z,'glowA',PI/2,0,18);K.cyl(1.9,1.9,.4,x,30.2,z,'glowR',14)}
  K.box(26,1.2,4,6,2.2,-15,'dark');for(const s of[-1,1])K.box(26,.3,.3,6,2.95,-15+s*1.8,'glowA');K.colB(-7,-17,19,-13,2.8);
  for(let k=0;k<4;k++)K.mov(shPart(q=>{q.box(2.6,2.6,2.6,0,0,0,k%2?'brass':'blue');q.box(2.7,.2,2.7,0,.6,0,'glowC')}),(o,t)=>{o.position.set(-6+(((t*2+k*6.5)%26)+26)%26,4.1,-15)})}});
// 12 transit platform: a long elevated maglev with a three-car capsule train
SHP.push({name:'수송 플랫폼',sub:'고가 자기부상 레일, 3량 대형 캡슐 열차, 승강장',w:100,build(K){
  const L=94,H=14;for(let x=-L/2+4;x<L/2;x+=15){K.cyl(1.4,2,H,x,H/2,0,'gun',12);K.box(4.4,1.2,4.4,x,H+.3,0,'steel');K.colC(x,0,2,H)}
  K.box(L,1.6,4.4,0,H+1.6,0,'dark');for(const s of[-1,1])K.box(L,.2,.5,0,H+2.5,s*1.7,'glowC');K.colB(-L/2,-2.2,L/2,2.2,H+2.4,H)
  ;K.box(34,1,11,0,H-3,-9.5,'gun');K.box(34,.14,.3,0,H-2.45,-4.1,'glowA');for(const x of[-14,-5,5,14])K.cyl(.35,.35,9,x,H+2,-14.2,'steel',8);
  K.box(36,.5,12,0,H+6.6,-9,'panel');K.box(35,.1,11,0,H+6.3,-9,'glowW');K.box(4,H-3,4,-17,(H-3)/2,-12.5,'steel');K.colB(-17,-15,17,-4,H-2.5,H-3.5);K.colB(-19,-14.5,-15,-10.5,H-2.5);
  K.mov(shPart(q=>{for(let c=0;c<3;c++){const x=(c-1)*18;q.cyl(3.2,3.2,15,x,0,0,'steel',24,0,PI/2);q.box(14.6,1.1,6.6,x,.6,0,'glowC');q.box(14,1.6,6.5,x,.6,0,'glass');q.box(15,.5,5,x,-2.8,0,'dark');
      for(const s of[-1,1])q.box(14,.25,.2,x,-1.4,s*3.15,'red');if(c<2)q.cyl(2.2,2.2,3,x+9,0,0,'gun',16,0,PI/2)}
    q.sph(3.2,-27.5,0,0,'red',1,20);q.sph(3.2,27.5,0,0,'red',1,20);q.box(.2,1.2,3,-30.6,.6,0,'glowW');q.box(.2,1.2,3,30.6,.6,0,'glowW')}),(o,t)=>{o.position.set(Math.sin(t*.2)*20,H+6,0)})}});
// 13 grand city hall
SHP.push({name:'거대 시청',sub:'계단 기단, 열주 회랑, 시계탑과 돔, 양쪽 날개동',w:100,build(K){
  // stepped plinth with a grand stair on the front (-z)
  K.box(92,3,62,0,1.5,0,'gun');K.colB(-46,-31,46,31,3);for(let k=0;k<5;k++)K.box(40,.6,2,0,.3+k*.6,-31-(4-k)*2,'steel');K.colB(-20,-41,20,-31,1.8);
  // main hall
  K.plated(72,22,40,0,14,4,'panel','glowA',.6);K.colB(-36,-16,36,24,25);
  // front colonnade + entablature + glowing emblem
  for(let k=0;k<12;k++){const x=-33+k*6;K.cyl(1.2,1.4,18,x,12,-20,'steel',14);K.box(3,1,3,x,21.4,-20,'brass');K.box(3,1,3,x,3.4,-20,'brass');K.colC(x,-20,1.4,21)}
  K.box(76,3,6,0,23.4,-19,'gun');K.box(74,.4,.2,0,22.2,-22.05,'glowC');K.box(76,1,7,0,25.4,-19,'brass');
  K.tor(5,.5,0,30,-17,'glowA',0,0,40);K.cyl(4,4,.6,0,30,-17,'dark',30,PI/2);K.oct(2,0,30,-16.6,'glowC',1.4);
  K.box(10,14,.4,0,10,-15.9,'dark');K.box(8,12,.2,0,10,-16.15,'glowA');// great door
  // wings
  for(const sx of[-1,1]){const x=sx*40;K.plated(16,34,22,x,20,4,'gun','glowC',.8);K.colB(x-8,-7,x+8,15,37);for(let y=8;y<34;y+=4)K.box(.2,1.6,14,x-sx*8.15,y,4,'glowA');
    K.cyl(2.2,2.2,6,x,40,4,'steel',8);K.oct(1.2,x,44,4,'glowR',1.6);K.box(.3,10,4,x+sx*8.4,22,-6,'red')}
  // clock tower with dome and spire
  K.cyl(9,10,26,0,38,6,'gun',16);K.colC(0,6,10,51);for(let k=0;k<16;k++){const a=k/16*2*PI;K.box(.8,26,1.4,Math.cos(a)*9.6,38,6+Math.sin(a)*9.6,'dark',-a)}
  K.tor(6,.45,0,44,-3.6,'glowA',0,0,40);K.cyl(5.6,5.6,.4,0,44,-3.6,'dark',30,PI/2);for(let k=0;k<12;k++){const a=k/12*2*PI;K.box(.5,1.4,.3,Math.cos(a)*4.8,44+Math.sin(a)*4.8,-3.9,'glowW',0,0,a)}
  K.mov(shPart(q=>{q.box(.35,4.2,.25,0,2,0,'glowC');q.box(.25,3,.25,0,1.4,0,'glowA')}),(o,t)=>{o.position.set(0,44,-4.1);o.rotation.z=-t*.4});
  K.sph(9.5,0,51,6,'brass',.9,24,PI/2);K.cyl(.5,1,14,0,64,6,'steel',8);K.mov(new THREE.Mesh(new THREE.SphereGeometry(1.1,12,8),K.M.glowR.clone()),(o,t)=>{o.position.set(0,71.5,6);o.material.color.setRGB(1,.3,.25).multiplyScalar(Math.sin(t*2)>0?1:.25)})}});
// 14 hologram ad tower
SHP.push({name:'홀로그램 광고탑',sub:'회전하는 홀로그램 패널과 빛 기둥',w:30,build(K){
  K.cyl(4,5,2,0,1,0,'gun',8);K.cyl(1.2,1.6,30,0,16,0,'steel',10);K.colC(0,0,5,2);K.colC(0,0,1.6,31);for(const y of[10,20,30])K.tor(1.8,.2,0,y,0,'glowC',PI/2,0,16);
  K.cyl(3,2,1.5,0,31.5,0,'gun',8);K.cyl(.2,.2,6,0,35,0,'steel',6);
  K.mov(shPart(q=>{for(let k=0;k<3;k++){const a=k/3*2*PI;q.box(7,4.4,.12,Math.cos(a)*5,0,Math.sin(a)*5,k%2?'glowA':'glowC',-a+PI/2)}q.tor(5.4,.1,0,2.4,0,'glowC',PI/2,0,32);q.tor(5.4,.1,0,-2.4,0,'glowC',PI/2,0,32)}),(o,t)=>{o.position.set(0,22+Math.sin(t)*.4,0);o.rotation.y=t*.5})}});
// 15 landing pad with hovering shuttle
SHP.push({name:'착륙장',sub:'고가 육각 패드, 떠 있는 셔틀과 유도등',w:46,build(K){
  for(let k=0;k<6;k++){const a=k/6*2*PI;K.cyl(1,1.4,10,Math.cos(a)*14,5,Math.sin(a)*14,'gun',10);K.colC(Math.cos(a)*14,Math.sin(a)*14,1.4,10)}
  K.cyl(20,19,1.2,0,10.6,0,'dark',6);K.cyl(19.4,19.4,.1,0,11.25,0,'glowA',6);K.cyl(12,12,.12,0,11.26,0,'dark',6);K.tor(8,.25,0,11.3,0,'glowC',PI/2,0,36);K.colC(0,0,20,11.2,10);
  for(let k=0;k<12;k++){const a=k/12*2*PI;K.cyl(.4,.4,.4,Math.cos(a)*18,11.4,Math.sin(a)*18,k%2?'glowR':'glowW',8)}
  K.box(3,10,6,22,5,0,'steel');for(let y=1;y<10;y+=1.2)K.box(3.2,.2,6.2,22,y,0,'dark');K.colB(20.5,-3,23.5,3,10);
  K.mov(shPart(q=>{q.sph(3,0,0,0,'red',.7,20);q.cyl(2.6,2.6,9,0,0,0,'steel',20,PI/2);q.sph(2.6,0,0,4.5,'glass',1,16);for(const s of[-1,1]){q.box(7,.4,3,s*5,-.4,-1,'gun',0,0,s*.15);q.cyl(.8,.6,2,s*2.4,-1.4,-3.6,'gun',12,PI/2);q.cyl(.6,.6,.2,s*2.4,-1.4,-4.7,'glowC',12,PI/2)}}),(o,t)=>{o.position.set(0,16+Math.sin(t*1.2)*.8,0);o.rotation.y=t*.15})}});
// 16 cooling tower
SHP.push({name:'냉각탑',sub:'허리가 잘록한 쌍곡선 탑, 피어오르는 증기 고리',w:40,build(K){
  for(let k=0;k<12;k++){const y=k*2.6,r=15-7*Math.sin(Math.min(1,k/9)*PI*.8);K.cyl(r*.97,r,2.6,0,y+1.3,0,k%3?'panel':'gun',28);if(k%4===2)K.tor(r+.2,.25,0,y+1.3,0,'glowA',PI/2,0,32)}
  K.colC(0,0,15,31);for(let k=0;k<8;k++){const a=k/8*2*PI;K.box(1.4,4,1.4,Math.cos(a)*15.5,2,Math.sin(a)*15.5,'steel')}
  for(let k=0;k<3;k++)K.mov(new THREE.Mesh(new THREE.TorusGeometry(9,1.6,8,28),new THREE.MeshBasicMaterial({color:0xdfe8f0,transparent:true,opacity:.35,depthWrite:false})),(o,t)=>{const u=((t*.25+k/3)%1);o.rotation.x=PI/2;o.position.set(0,32+u*14,0);o.scale.setScalar(.9+u*.8);o.material.opacity=.45*(1-u)})}});
// 17 weapon shop
SHP.push({name:'무기 상점',sub:'캐논·블레이드 진열대와 회전 간판',w:40,build(K){
  K.plated(30,10,18,0,5,0,'gun','glowR',.8);K.colB(-15,-9,15,9,10);K.box(30.6,1.2,19,0,10.6,0,'red');
  K.box(26,6,.2,0,4.4,-9.1,'glass');for(let k=0;k<5;k++){const x=-10+k*5;K.box(3.6,.4,1.6,x,2.2,-8.2,'steel');
    if(k%2){K.cyl(.4,.4,3,x,3.4,-8.2,'gun',10,0,PI/2);K.cyl(.55,.55,.6,x+1.4,3.4,-8.2,'glowR',10,0,PI/2)}else{K.box(.2,3.6,.7,x,4.3,-8.2,'steel');K.box(.08,3.2,.5,x+.12,4.3,-8.2,'glowC')}}
  K.box(4,8,.4,-13,10,-9.4,'dark');K.box(3.4,7.4,.1,-13,10,-9.65,'glowA');
  K.mov(shPart(q=>{q.box(8,2.6,.4,0,0,0,'dark');q.box(7.4,2,.2,0,0,.25,'glowR');q.box(7.4,2,.2,0,0,-.25,'glowR');q.cyl(.2,.2,2,0,-2.3,0,'steel',8)}),(o,t)=>{o.position.set(6,14.4,0);o.rotation.y=t*.8})}});
// 18 training arena
SHP.push({name:'훈련장',sub:'원형 경기장, 튀어오르는 표적 로봇',w:56,build(K){
  K.cyl(25,25,.3,0,.15,0,'dark',40);K.tor(25,.6,0,.8,0,'steel',PI/2,0,48);K.tor(18,.15,0,.33,0,'glowC',PI/2,0,48);K.tor(10,.15,0,.33,0,'glowC',PI/2,0,48);
  for(let k=0;k<16;k++){const a=k/16*2*PI;if(k%4===1)continue;K.box(9,4,1.2,Math.cos(a)*26.5,2,Math.sin(a)*26.5,'gun',-a+PI/2);K.box(9,.3,1.3,Math.cos(a)*26.5,4.1,Math.sin(a)*26.5,'glowA',-a+PI/2);K.colB(Math.cos(a)*26.5-3,Math.sin(a)*26.5-3,Math.cos(a)*26.5+3,Math.sin(a)*26.5+3,4)}
  for(let k=0;k<5;k++){const a=k/5*2*PI+.3,x=Math.cos(a)*14,z=Math.sin(a)*14;K.cyl(1.6,1.6,.3,x,.3,z,'glowR',16);
    K.mov(shPart(q=>{q.box(1.6,2.4,1,0,1.2,0,'red');q.box(1.1,.9,.9,0,2.9,0,'panel');q.box(.8,.18,.1,0,3,.46,'glowR');for(const s of[-1,1])q.box(.4,1.8,.4,s*1.1,1.4,0,'gun')}),(o,t)=>{const u=Math.max(0,Math.sin(t*1.4+k*1.3));o.position.set(x,-3.4+u*3.6,z);o.rotation.y=-a})}}});
// 19 data center
SHP.push({name:'데이터 센터',sub:'서버 랙 줄과 깜빡이는 표시등',w:46,build(K){
  K.box(40,.4,26,0,.2,0,'dark');K.box(40,.6,26,0,12.3,0,'panel');for(const [x,z] of[[-19.5,-12.5],[19.5,-12.5],[-19.5,12.5],[19.5,12.5]])K.box(1,12,1,x,6.2,z,'steel');
  for(let r=0;r<4;r++){const z=-9+r*6;K.box(34,8,2.4,0,4.4,z,'gun');K.colB(-17,z-1.2,17,z+1.2,8.4);for(let x=-16;x<=16;x+=2.2)for(let y=1.4;y<8;y+=1.6)K.box(1.6,.1,.08,x,y,z-1.25,'dark')}
  for(let r=0;r<4;r++)K.mov(shPart(q=>{for(let x=-16;x<=16;x+=2.2)for(let y=1.6;y<8;y+=1.6)q.box(.18,.18,.06,x+.6,y,0,Math.random()<.5?'glowG':'glowC')}),(o,t)=>{o.position.set(0,0,-10.27+r*6);o.visible=Math.sin(t*6+r*2)>-.6});
  K.box(2,4,.2,0,2,-13.1,'glowW')}});
// 20 elevated ramp
// modelled in Blender at full size (not scaled): a two-lane deck spirals up 21 m to a lookout deck; cars drive it on exact sloped colliders
SHP.push({name:'고가 램프',sub:'차로 달려 오르는 나선형 고가도로와 전망 데크',w:122,sc:1,build(K){const I=new THREE.Matrix4();
  for(const k in RAMP_MESH){const d=RAMP_MESH[k];K.items.push([bakedMeshGeo(RAMP_MESH,k,false),K.M[d.m]||K.M.gun,I,k.startsWith('nr_')])}
  K.rcols=RAMP_COL}});
// 21 plasma turbine
SHP.push({name:'플라즈마 발전기',sub:'빛나는 축과 고속 회전 날개',w:38,build(K){
  K.cyl(6,8,6,0,3,0,'gun',12);K.cyl(1.6,2.2,26,0,19,0,'steel',12);K.colC(0,0,8,6);K.colC(0,0,2.2,32);for(const y of[8,14,20,26])K.tor(2.4,.22,0,y,0,'glowC',PI/2,0,18);
  K.cyl(3,3,6,0,32,0,'gun',16,PI/2);K.sph(3,0,32,3,'brass',1,16);
  K.mov(shPart(q=>{for(let k=0;k<3;k++){const a=k/3*2*PI;q.box(1.6,15,.4,Math.cos(a)*8,Math.sin(a)*8,0,'panel',0,0,a-PI/2);q.box(.4,13,.45,Math.cos(a)*8,Math.sin(a)*8,0,'glowC',0,0,a-PI/2)}q.cyl(2,2,1.4,0,0,0,'red',16,PI/2)}),(o,t)=>{o.position.set(0,32,4.4);o.rotation.z=t*2.2})}});
// 22 energy fountain plaza
SHP.push({name:'에너지 분수 광장',sub:'솟구치는 에너지 물줄기와 계단식 수반',w:46,build(K){
  K.cyl(20,21,.6,0,.3,0,'panel',32);K.cyl(14,14.5,1.4,0,1,0,'gun',32);K.cyl(13.4,13.4,.1,0,1.62,0,'glowC',32);K.cyl(7,7.5,2.4,0,2.4,0,'steel',24);K.cyl(6.4,6.4,.1,0,3.62,0,'glowC',24);K.colC(0,0,14.5,1.6);K.colC(0,0,7.5,3.6);
  K.cyl(1.2,1.8,6,0,6.4,0,'brass',12);for(let k=0;k<8;k++){const a=k/8*2*PI;K.box(1.2,1.4,1.2,Math.cos(a)*17,1.3,Math.sin(a)*17,'red');K.oct(.5,Math.cos(a)*17,2.5,Math.sin(a)*17,'glowA')}
  for(let k=0;k<9;k++){const a=k/8*2*PI,c=k===8;K.mov(new THREE.Mesh(new THREE.CylinderGeometry(.15,c?.6:.35,1,10,1,true),new THREE.MeshBasicMaterial({color:0x7ff6ff,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})),(o,t)=>{const h=(c?10:4)+Math.sin(t*3+k)*1.2;o.scale.set(1,h,1);o.position.set(c?0:Math.cos(a)*10,(c?9.4:1.7)+h/2,c?0:Math.sin(a)*10)})}}});
SHP.push({name:'현수교',sub:'두 주탑과 케이블, 빛나는 상판',w:84,build(K){
  const L=76;K.box(L,1,12,0,8,0,'dark');for(const s of[-1,1]){K.box(L,.3,.4,0,8.6,s*5.8,'glowC');K.box(L,1,.4,0,9,s*6,'steel')}K.colB(-L/2,-6,L/2,6,8.5,7.5);
  for(const x of[-22,22]){for(const s of[-1,1]){K.box(2,30,2,x,15,s*7,'gun');K.colB(x-1,s*7-1,x+1,s*7+1,30)}K.box(2.4,2,16,x,29,0,'red');K.box(2.6,.3,16.2,x,27.6,0,'glowA')}
  for(const s of[-1,1]){for(let x=-L/2;x<=L/2;x+=1.2){const dx=Math.abs(x)<22?Math.abs(x):Math.abs(x),y=Math.abs(x)<22?28-18*(1-(x/22)**2):28-(Math.abs(x)-22)/16*18;if(y<9)continue;K.box(1.25,.12,.12,x,y,s*7,'steel');if(Math.round(x/1.2)%3===0)K.box(.06,y-9,.06,x,(y+9)/2,s*7,'steel')}}
  for(const x of[-L/2-2,L/2+2])K.box(4,8,14,x,4,0,'panel')}});
// 25 cargo depot
SHP.push({name:'보급 창고',sub:'층층이 쌓인 화물 컨테이너, 움직이는 갠트리 크레인',w:56,build(K){
  const C=['red','blue','brass','panel'];for(let i=0;i<5;i++)for(let j=0;j<2;j++)for(let h=0;h<1+((i+j)%3);h++){const x=-16+i*8,z=-5+j*10;K.box(7.4,3.2,3.4,x,1.6+h*3.3,z,C[(i*3+j+h)%4]);K.box(7.5,.15,3.5,x,3.1+h*3.3,z,'dark');K.colB(x-3.7,z-1.7,x+3.7,z+1.7,3.3*(h+1))}
  for(const x of[-24,24])for(const z of[-12,12])K.box(1.2,14,1.2,x,7,z,'steel');for(const z of[-12,12])K.box(49.2,1.2,1.2,0,14,z,'gun');
  K.mov(shPart(q=>{q.box(1.6,1.4,26,0,0,0,'red');q.box(3,2,3,0,-1.6,0,'gun');q.box(.2,6,.2,0,-5,0,'steel');q.box(3,.6,1.6,0,-8,0,'brass');q.box(.5,.2,.5,0,-2.7,1.6,'glowA')}),(o,t)=>{o.position.set(Math.sin(t*.3)*20,14.6,0)})}});
// ---------- build / show / hide ----------
function shLabel(n,name,sub){const c=document.createElement('canvas');c.width=640;c.height=200;const x=c.getContext('2d');
  x.fillStyle='rgba(10,18,28,.88)';x.fillRect(0,0,640,200);x.strokeStyle='#6ff3ff';x.lineWidth=6;x.strokeRect(5,5,630,190);
  x.fillStyle='#ffb648';x.font="900 46px 'Noto Sans KR',sans-serif";x.fillText(String(n).padStart(2,'0'),28,78);
  x.fillStyle='#ffffff';x.font="900 54px 'Noto Sans KR',sans-serif";x.fillText(name,108,80);x.fillStyle='#bfe9ff';x.font="700 27px 'Noto Sans KR',sans-serif";x.fillText(sub,30,150);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.PlaneGeometry(16,5),new THREE.MeshBasicMaterial({map:t,toneMapped:false,side:THREE.DoubleSide}))}
function shBuild(){if(SHOW.built)return;SHOW.built=true;SHOW.cols=[];SHOW.kiosks=[];const G=new THREE.Group();scene.add(G);SHOW.grp=G;const M=shMats();
    // soft contact shadow under each building, and a pool of neon spill lights that follow the camera to the nearest buildings
  const aoT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.filter='blur(22px)';q.fillStyle='#000';q.beginPath();q.roundRect?q.roundRect(40,40,176,176,40):q.rect(40,40,176,176);q.fill();return new THREE.CanvasTexture(c)})();
  const aoM=new THREE.MeshBasicMaterial({color:0,map:aoT,transparent:true,opacity:.8,depthWrite:false,fog:false});
  SHOW.lights=[];for(let k=0;k<6;k++){const l=new THREE.PointLight(0xffffff,0,80,1.6);G.add(l);SHOW.lights.push(l)}
  let x=SHX+40;SHP.forEach((p,i)=>{const K=shKit();p.build(K);const sc=p.sc||SHS,w=p.w*sc;x+=w/2;const gc={};for(const it of K.items)if(it[1].type==='MeshBasicMaterial'&&it[1].color)gc[it[1].color.getHex()]=(gc[it[1].color.getHex()]||0)+1;
    const n0=SHOW.cols.length,g=shFinish(K,x,SHZ,sc);G.add(g);SHOW.nAuto=(SHOW.nAuto||0)+shAutoCol(g,SHG*Math.max(1,sc));const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3());
    const ao=new THREE.Mesh(new THREE.PlaneGeometry(sz.x*1.45+6,sz.z*1.45+6),aoM);ao.rotation.x=-PI/2;ao.position.set((bb.min.x+bb.max.x)/2,.015,(bb.min.z+bb.max.z)/2);G.add(ao);
    const top=Object.entries(gc).sort((a,b)=>b[1]-a[1])[0];SHOW.items.push({x,w,name:p.name,lc:top?+top[0]:0x6ff3ff,lp:new THREE.Vector3(x,Math.min(sz.y*.4,14)+2,bb.min.z-5),lr:Math.max(40,sz.x*1.2)});
    if(K.kiosks)for(const k of K.kiosks){k.x=k.lx*sc+x;k.z=k.lz*sc+SHZ;k.sc=sc;k.ly*=sc;SHOW.kiosks.push(k)}
    // exact deck colliders (rotated boxes; the ramp's deck is kept out of the column raster)
    if(K.rcols)for(const [cx,cz,yaw,hx,hz,h,y0] of K.rcols){const c=Math.cos(yaw),s=Math.sin(yaw),q={rb:1,cx:cx*sc+x,cz:cz*sc+SHZ,c,s,hx:hx*sc,hz:hz*sc,h:h*sc,y0:y0*sc},ex=Math.abs(q.hx*c)+Math.abs(q.hz*s),ez=Math.abs(q.hx*s)+Math.abs(q.hz*c);
      q.x0=q.cx-ex;q.x1=q.cx+ex;q.z0=q.cz-ez;q.z1=q.cz+ez;shcAdd(q);SHOW.cols.push([0,q])}
    const lz=bb.min.z-8,lb=shLabel(i+1,p.name,p.sub);lb.position.set(x,4.2,lz);lb.rotation.y=PI;G.add(lb);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,3.2,8),M.steel);post.position.set(x,1.6,lz+.1);G.add(post);
    // the name board and its post are solid too
    for(const o of[lb,post]){o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),c={x0:b.min.x-.05,x1:b.max.x+.05,z0:b.min.z-.05,z1:b.max.z+.05,y0:b.min.y<1?0:Math.floor(b.min.y*2)/2,h:Math.ceil((b.max.y+.02)*10)/10};c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2;shcAdd(c);SHOW.cols.push([0,c])}
    x+=w/2+SHGAP});
  SHOW.end=x;
  // the transparent floor: tinted glass over nothing, with a glowing grid and a lit walkway in front of the row
  const L=x-SHX+200,cx=(SHX+x)/2;const fl=new THREE.Mesh(new THREE.PlaneGeometry(L,520),M.floor);fl.rotation.x=-PI/2;fl.position.set(cx,-.02,SHZ);fl.receiveShadow=true;fl.renderOrder=-1;G.add(fl);SHOW.floor=fl;
  {const r=new THREE.Mesh(new THREE.PlaneGeometry(L,520),REFL.mat);r.rotation.x=-PI/2;r.position.set(cx,.008,SHZ);r.renderOrder=-.5;r.frustumCulled=false;G.add(r);REFL.mesh=r}
  const pts=[];for(let gx=Math.ceil((SHX-100)/10)*10;gx<=x+100;gx+=10)pts.push(gx,0,SHZ-260,gx,0,SHZ+260);for(let gz=-260;gz<=260;gz+=10)pts.push(SHX-100,0,SHZ+gz,x+100,0,SHZ+gz);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));G.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x4fd8ff,transparent:true,opacity:.22})));
  const wz=SHWZ;const wk=new THREE.Mesh(new THREE.PlaneGeometry(L-150,10),new THREE.MeshStandardMaterial({color:0x13202c,metalness:.4,roughness:.6,transparent:true,opacity:.6,depthWrite:false}));wk.renderOrder=-.4;wk.rotation.x=-PI/2;wk.position.set(cx,.01,wz);G.add(wk);
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(L-150,.3),M.glowC);e.rotation.x=-PI/2;e.position.set(cx,.02,wz+s*5);G.add(e)}
  for(let ax=SHX+20;ax<x;ax+=24){const a=new THREE.Mesh(new THREE.ConeGeometry(1,2.2,3),M.glowA);a.rotation.set(-PI/2,0,-PI/2);a.position.set(ax,.05,wz);a.scale.y=.05;G.add(a)}
  bloomTag(G);G.visible=false}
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
function shWarm(){try{renderer.compile(scene,camera)}catch(e){}}
function shSet(on){if(SHOW.on===on)return;SHOW.on=on;if(on)shBuild();SHOW.grp.visible=on;document.body.classList.toggle('showroom',on);
  if(on){SKY_OLD={map:skyDome.material.map,fog:scene.fog.color.getHex(),dens:scene.fog.density,bg:scene.background.getHex(),hemi:HEMI?HEMI.intensity:0,sun:sun.intensity,sunc:sun.color.getHex(),exp:renderer.toneMappingExposure,env:scene.environment};
    skyDome.material.map=shSky();skyDome.material.needsUpdate=true;scene.fog.color.set(0x2b3a4e);scene.fog.density=.0011;scene.background.set(0x2b3a4e);if(HEMI)HEMI.intensity=.42;sun.intensity=1.7;sun.color.set(0xd9e4ff);renderer.toneMappingExposure=1.05;scene.environment=shEnv();BLOOM.on=(SET.q??1)>=2;REFL.on=(SET.q??1)>=2;shWarm()}
  else if(SKY_OLD){skyDome.material.map=SKY_OLD.map;skyDome.material.needsUpdate=true;scene.fog.color.set(SKY_OLD.fog);scene.fog.density=SKY_OLD.dens;scene.background.set(SKY_OLD.bg);if(HEMI)HEMI.intensity=SKY_OLD.hemi;sun.intensity=SKY_OLD.sun;sun.color.set(SKY_OLD.sunc);renderer.toneMappingExposure=SKY_OLD.exp;scene.environment=SKY_OLD.env;BLOOM.on=false;REFL.on=false}}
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
function shLights(){const c=camera.position,L=SHOW.items.slice().sort((a,b)=>Math.abs(a.x-c.x)-Math.abs(b.x-c.x));
  const n=SHOW.lights.length,dn=L[n]?Math.abs(L[n].x-c.x):1e9;
  // a light fades in/out as its building enters/leaves the nearest six, so swapping never pops the lighting
  SHOW.lights.forEach((l,k)=>{const it=L[k];if(!it){l.intensity=0;return}l.position.copy(it.lp);l.color.setHex(it.lc);l.distance=it.lr+30;l.intensity=1.6*Math.min(1,Math.max(0,(dn-Math.abs(it.x-c.x))/40))})}
function shTick(dt=1/60){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>20000&&P.pos.x<60000);shSet(on);if(!on){if(shBtn)shBtn.classList.remove('show');if(shBeam)shBeam.visible=false;return}shKiosk(dt);shLights();const t=time;for(const [o,fn] of SHOW.anim)fn(o,t);shDynTick()}
