// ---------- cyber city showroom (open-world mode) ----------
// New concept pieces for a city where transforming robots live, lined up on a transparent glass floor far away
// from the old city (x > 20000 is flat ground for every system), so each one can be walked round and inspected.
const SHX=30000,SHZ=0;
const SHOW={built:false,on:false,grp:null,anim:[],items:[]};
let SM_=null;
function shMats(){if(SM_)return SM_;const S=(c,m,r,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:m,roughness:r,envMapIntensity:.55},o)),G=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  SM_={gun:S(0x3a3f47,.85,.42),steel:S(0x7c848e,.9,.3),dark:S(0x1d2126,.7,.55),brass:S(0x9b7743,.9,.34),red:S(0x8a1d22,.6,.38),panel:S(0x58606b,.8,.38),blue:S(0x2c4f7a,.7,.35),
    glowC:G(0x6ff3ff),glowA:G(0xffb648),glowR:G(0xff4a3a),glowW:G(0xfff2d6),glowG:G(0x7dff9a),
    glass:S(0x8fd2ff,.2,.06,{transparent:true,opacity:.35,depthWrite:false}),floor:S(0x0c1824,.15,.04,{transparent:true,opacity:.42,depthWrite:true,envMapIntensity:.9})};return SM_}
// ---- builder: static parts are merged per material, moving parts stay separate ----
function shKit(){const M=shMats(),items=[],dyn=[],cols=[],_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3(1,1,1);
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{_e.set(rx,ry,rz);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);items.push([geo,M[mat],new THREE.Matrix4().compose(_p.clone(),_q.clone(),_s.clone())])};
  const K={M,items,dyn,cols,
    box:(w,h,d,x,y,z,m,ry=0,rx=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz),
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
function shFinish(K,ox,oz){const g=new THREE.Group();g.position.set(ox,0,oz);const by=new Map();
  for(const [geo,mat,m] of K.items){let G=geo.index?geo.toNonIndexed():geo;G.applyMatrix4(m);let L=by.get(mat);if(!L)by.set(mat,L=[]);L.push(G)}
  for(const [mat,L] of by){let n=0;for(const G of L)n+=G.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;
    for(const G of L){P.set(G.attributes.position.array,o*3);N.set(G.attributes.normal.array,o*3);o+=G.attributes.position.count;G.dispose()}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3));bg.computeBoundingSphere();
    const me=new THREE.Mesh(bg,mat);me.castShadow=!mat.transparent&&mat.type!=='MeshBasicMaterial';me.receiveShadow=true;g.add(me)}
  for(const [obj,fn] of K.dyn){g.add(obj);obj.traverse(o=>{if(o.isMesh){o.castShadow=o.material.type!=='MeshBasicMaterial';o.receiveShadow=true}});SHOW.anim.push([obj,fn])}
  for(const c0 of K.cols){const c=Object.assign({},c0);if(c.r){c.cx+=ox;c.cz+=oz}else{c.x0+=ox;c.x1+=ox;c.z0+=oz;c.z1+=oz;c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2}
    const k=CKEY(Math.floor((c.cx+HALF)/BS),Math.floor((c.cz+HALF)/BS));let A=cells.get(k);if(!A)cells.set(k,A=[]);A.push(c);SHOW.cols.push([k,c])}
  return g}
// a group with a moving part built from its own mini kit (merged), so rotating rings stay cheap
function shPart(build){const K=shKit();build(K);const g=shFinish(K,0,0);return g}

// ---------- the pieces ----------
const SHP=[];
// 01 energy charging station
SHP.push({name:'에너지 충전소',sub:'변신 로봇·차량 충전 베이, 회전하는 에너지 결정',w:50,build(K){
  K.cyl(23,24,1.2,0,.6,0,'gun',6);K.tor(23,.18,0,1.22,0,'glowC',PI/2,0,6);K.colC(0,0,23.5,1.2);
  for(const [x,z] of[[-9,-7],[9,-7],[-9,7],[9,7]]){K.box(7,.06,11,x,1.24,z,'dark');for(const s of[-1,1]){K.box(.18,.07,11,x+s*3.5,1.25,z,'glowC');}K.box(7,.07,.18,x,1.25,z+(z>0?5.5:-5.5),'glowC')}
  // canopy on six slanted legs
  for(let k=0;k<6;k++){const a=k/6*2*PI+PI/6,x=Math.cos(a)*15,z=Math.sin(a)*15;K.cyl(.55,.8,10.5,x,6.4,z,'steel',10,Math.sin(a)*.12,-Math.cos(a)*.12);K.cyl(1.2,1.2,.6,x,1.5,z,'brass',10);K.colC(x,z,1,12)}
  K.cyl(17,15.5,1,0,12,0,'gun',6);K.cyl(15.4,15.4,.15,0,11.45,0,'glowW',6);K.tor(16.6,.16,0,12.55,0,'glowA',PI/2,0,6);
  for(const x of[-7,0,7]){K.cyl(2,2,4,x,14.4,0,'steel',16,0,PI/2);for(const o of[-1.2,0,1.2])K.tor(2.05,.12,x+o,14.4,0,'glowC',0,PI/2,24)}
  // charging pylons with floating crystals
  for(const [x,z] of[[-20,0],[20,0],[0,-20],[0,20]]){K.cyl(1.3,2,9,x,5.7,z,'gun',12);K.cyl(2.3,2.3,.5,x,1.5,z,'brass',12);for(const y of[4,6.5,9])K.tor(1.6,.14,x,y,z,'glowA',PI/2,0,20);
    K.box(.5,.5,6,x*.82,8.5,z*.82,'steel',Math.atan2(x,z));K.colC(x,z,2.3,10.2);
    K.mov(shPart(k=>{k.oct(1.6,0,0,0,'glowA',1.6);k.tor(2.2,.08,0,0,0,'glowA',PI/2,0,24)}),(o,t)=>{o.position.set(x,12+Math.sin(t*1.6+x)*.4,z);o.rotation.y=t*.9})}
  // kiosk
  K.plated(5,4,3,0,3.2,-16,'gun','glowC',.6);K.box(3.6,1.6,.1,0,3.6,-14.45,'glowC');K.colB(-2.5,-17.5,2.5,-14.5,5.2,1.2)}});
// 02 habitation tower
SHP.push({name:'주거 타워',sub:'층층이 쌓인 원통 거주 모듈, 엘리베이터 척추',w:36,build(K){
  let y=0;const R=[14,13,12,11,10,9,7.5];R.forEach((r,i)=>{const h=i===0?10:8;K.cyl(r,r+.6,h,0,y+h/2,0,i%2?'gun':'panel',24);K.cyl(r+.15,r+.15,1.1,0,y+h-1.3,0,'glowA',24);
    for(let k=0;k<12;k++){const a=k/12*2*PI;K.box(.7,h,1.2,Math.cos(a)*(r+.3),y+h/2,Math.sin(a)*(r+.3),'dark',-a)}
    if(i%2===0)for(let k=0;k<3;k++){const a=k/3*2*PI+i;K.sph(2.6,Math.cos(a)*(r+1.8),y+h*.5,Math.sin(a)*(r+1.8),'steel',1.2,14);K.cyl(.9,.9,.2,Math.cos(a)*(r+3.9),y+h*.5,Math.sin(a)*(r+3.9),'glowC',12,0,PI/2,-a)}
    y+=h});
  K.box(3,y+6,3,0,(y+6)/2,-15.5,'steel');K.box(1.2,y+6,.2,0,(y+6)/2,-17.05,'glowC');K.colB(-1.5,-17,1.5,-14,y+6);K.colC(0,0,14.6,y);
  K.cyl(4,6,4,0,y+2,0,'gun',12);K.cyl(.4,.8,16,0,y+12,0,'steel',8);for(const h of[y+6,y+10,y+14])K.tor(1.4,.12,0,h,0,'glowC',PI/2,0,16);
  K.mov(new THREE.Mesh(new THREE.SphereGeometry(.7,12,8),K.M.glowR.clone()),(o,t)=>{o.position.set(0,y+20.6,0);o.material.color.setRGB(1,.3,.25).multiplyScalar(.4+.6*(Math.sin(t*3)>0?1:.2))})}});
// 03 transform maintenance hangar
SHP.push({name:'변신 정비소',sub:'아치형 격납고, 정비 크레이들과 천장 크레인',w:44,build(K){
  const L=36,R=14;K.box(30,.5,L+4,0,.25,0,'dark');
  for(let z=-L/2;z<=L/2+.01;z+=4){K.tor(R,.55,0,0,z,z===-L/2||z>=L/2-.01?'red':'gun',0,0,24,PI)}
  {const g=new THREE.CylinderGeometry(R-.2,R-.2,L,24,1,true,PI/2,PI);K.items.push([g,K.M.panel,new THREE.Matrix4().makeRotationX(PI/2)])}
  for(const z of[-L/2,L/2]){K.tor(R-.9,.18,0,0,z+(z<0?-.4:.4),'glowA',0,0,24,PI)}
  for(let z=-L/2+2;z<L/2;z+=4)for(const s of[-1,1])K.box(.4,.06,2.2,s*9,.52,z,'glowC');
  // cradles
  for(const z of[-8,8]){for(const s of[-1,1]){K.box(.8,9,.8,s*5,4.5,z,'steel');K.box(3.2,.5,.5,s*3.5,7.5,z,'gun');K.box(.4,.4,2,s*2,7.5,z,'glowC')}K.box(10.8,.6,1,0,9.2,z,'gun');K.box(8,.25,5,0,.65,z,'brass')}
  K.box(.6,.6,L,-4,12.6,0,'steel');K.box(.6,.6,L,4,12.6,0,'steel');
  K.mov(shPart(k=>{k.box(9,.8,1.4,0,0,0,'red');k.box(1.4,2,1.4,0,-1.3,0,'gun');k.box(.3,5,.3,0,-4.2,0,'steel');k.box(1.6,.5,1.6,0,-6.8,0,'brass')}),(o,t)=>{o.position.set(0,12,Math.sin(t*.35)*14)});
  K.colB(-15,-L/2-1,-12,L/2+1,13);K.colB(12,-L/2-1,15,L/2+1,13);K.colB(-14,-L/2-1,14,L/2+1,14,11);for(const z of[-8,8])for(const s of[-1,1])K.colC(s*5,z,.6,9)}});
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
// 09 sentry tower
SHP.push({name:'경비 초소',sub:'8각 장갑 탑, 회전 포탑과 탐조등',w:26,build(K){
  K.cyl(6,7.5,18,0,9,0,'gun',8);K.cyl(6.6,6.6,.5,0,6,0,'glowR',8);for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;K.box(.5,16,3.2,Math.cos(a)*6.9,9,Math.sin(a)*6.9,k%2?'red':'panel',-a)}
  K.cyl(7.2,6.4,2,0,19,0,'steel',8);K.colC(0,0,7.5,20);
  K.mov(shPart(q=>{q.cyl(4,4.6,3,0,1.5,0,'red',12);q.box(4,2,4,0,3.6,0,'gun');for(const s of[-1,1]){q.cyl(.35,.35,6,s*.9,3.6,3.6,'steel',10,PI/2);q.cyl(.5,.5,.4,s*.9,3.6,6.4,'glowR',10,PI/2)}q.box(1.4,1,1,2.6,4.8,0,'steel');q.cyl(.5,.7,.3,2.6,4.8,.6,'glowW',12,PI/2)}),(o,t)=>{o.position.set(0,20,0);o.rotation.y=Math.sin(t*.5)*1.4})}});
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
// 12 transit platform
SHP.push({name:'수송 플랫폼',sub:'고가 자기부상 레일, 캡슐 열차, 승강장',w:66,build(K){
  const L=60;for(let x=-L/2+4;x<L/2;x+=12){K.cyl(1,1.4,10,x,5,0,'gun',12);K.box(3,1,3,x,10.3,0,'steel');K.colC(x,0,1.4,10)}
  K.box(L,1.2,3,0,11.4,0,'dark');K.box(L,.15,.6,0,12.1,0,'glowC');K.colB(-L/2,-1.5,L/2,1.5,12,10);
  K.box(22,.8,8,0,8.2,-6.5,'gun');K.box(22,.12,.3,0,8.65,-2.7,'glowA');for(const x of[-9,0,9]){K.cyl(.3,.3,7,x,12,-9.5,'steel',8)}K.box(24,.4,9,0,15.6,-6,'panel');K.box(23,.1,8,0,15.35,-6,'glowW');
  K.box(3,8,3,-12,4,-9,'steel');K.colB(-11,-10.5,11,-2.5,8.6,7.8);K.colB(-13.5,-10.5,-10.5,-7.5,8.6);
  K.mov(shPart(q=>{q.cyl(2,2,14,0,0,0,'steel',20,0,PI/2);q.sph(2,7,0,0,'red',1,16);q.sph(2,-7,0,0,'red',1,16);q.box(13,.6,4.2,0,.4,0,'glowC');q.box(12,1,4.1,0,.4,0,'glass')}),(o,t)=>{o.position.set(Math.sin(t*.25)*22,14.4,0)})}});
// 13 command citadel
SHP.push({name:'지휘 본부',sub:'3단 요새, 모서리 탑, 중앙 첨탑',w:56,build(K){
  K.plated(46,8,46,0,4,0,'gun','glowC',.7);K.plated(32,8,32,0,12,0,'panel','glowA',.7);K.plated(18,10,18,0,21,0,'gun','glowC',.7);K.colB(-23,-23,23,23,8);K.colB(-16,-16,16,16,16);K.colB(-9,-9,9,9,26);
  for(const [x,z] of[[-23,-23],[23,-23],[-23,23],[23,23]]){K.cyl(3.5,4,22,x,11,z,'red',8);K.cyl(4.2,4.2,.6,x,22.3,z,'glowR',8);K.cyl(.3,.3,6,x,25,z,'steel',6);K.colC(x,z,4,22)}
  K.cyl(1.5,3,18,0,35,0,'steel',8);K.oct(2.2,0,45.5,0,'glowA',1.8);for(const y of[28,32,36])K.tor(3,.2,0,y,0,'glowC',PI/2,0,16);
  K.box(10,7,1,0,3.5,-23.5,'dark');K.box(8,.4,.2,0,7,-24.05,'glowC')}});

// ---------- build / show / hide ----------
function shLabel(n,name,sub){const c=document.createElement('canvas');c.width=640;c.height=200;const x=c.getContext('2d');
  x.fillStyle='rgba(10,18,28,.88)';x.fillRect(0,0,640,200);x.strokeStyle='#6ff3ff';x.lineWidth=6;x.strokeRect(5,5,630,190);
  x.fillStyle='#ffb648';x.font="900 46px 'Noto Sans KR',sans-serif";x.fillText(String(n).padStart(2,'0'),28,78);
  x.fillStyle='#ffffff';x.font="900 54px 'Noto Sans KR',sans-serif";x.fillText(name,108,80);x.fillStyle='#bfe9ff';x.font="700 27px 'Noto Sans KR',sans-serif";x.fillText(sub,30,150);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.PlaneGeometry(16,5),new THREE.MeshBasicMaterial({map:t,toneMapped:false,side:THREE.DoubleSide}))}
function shBuild(){if(SHOW.built)return;SHOW.built=true;SHOW.cols=[];const G=new THREE.Group();scene.add(G);SHOW.grp=G;const M=shMats();
  let x=SHX+40;SHP.forEach((p,i)=>{const K=shKit();p.build(K);x+=p.w/2;const g=shFinish(K,x,SHZ);G.add(g);SHOW.items.push({x,name:p.name});
    const lb=shLabel(i+1,p.name,p.sub);lb.position.set(x,4.2,SHZ-p.w/2-14);lb.rotation.y=PI;G.add(lb);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,3.2,8),M.steel);post.position.set(x,1.6,SHZ-p.w/2-13.9);G.add(post);
    x+=p.w/2+34});
  SHOW.end=x;
  // the transparent floor: tinted glass over nothing, with a glowing grid and a lit walkway in front of the row
  const L=x-SHX+200,cx=(SHX+x)/2;const fl=new THREE.Mesh(new THREE.PlaneGeometry(L,520),M.floor);fl.rotation.x=-PI/2;fl.position.set(cx,-.02,SHZ);fl.receiveShadow=true;fl.renderOrder=-1;G.add(fl);
  const pts=[];for(let gx=Math.ceil((SHX-100)/10)*10;gx<=x+100;gx+=10)pts.push(gx,0,SHZ-260,gx,0,SHZ+260);for(let gz=-260;gz<=260;gz+=10)pts.push(SHX-100,0,SHZ+gz,x+100,0,SHZ+gz);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));G.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x4fd8ff,transparent:true,opacity:.22})));
  const wz=SHZ-46;const wk=new THREE.Mesh(new THREE.PlaneGeometry(L-150,10),new THREE.MeshStandardMaterial({color:0x13202c,metalness:.4,roughness:.15,transparent:true,opacity:.6}));wk.rotation.x=-PI/2;wk.position.set(cx,.01,wz);G.add(wk);
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(L-150,.3),M.glowC);e.rotation.x=-PI/2;e.position.set(cx,.02,wz+s*5);G.add(e)}
  for(let ax=SHX+20;ax<x;ax+=24){const a=new THREE.Mesh(new THREE.ConeGeometry(1,2.2,3),M.glowA);a.rotation.set(-PI/2,0,-PI/2);a.position.set(ax,.05,wz);a.scale.y=.05;G.add(a)}
  G.visible=false}
// cyber sky: night-blue gradient with stars and far tower silhouettes with lit windows
let SKY_OLD=null,SKY_CY=null;
function shSky(){if(SKY_CY)return SKY_CY;const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05080f');g.addColorStop(.32,'#101b2c');g.addColorStop(.47,'#2b3a4e');g.addColorStop(.5,'#44546a');g.addColorStop(.53,'#2a3442');g.addColorStop(1,'#0e141c');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<700;k++){const a=Math.random();x.fillStyle=`rgba(255,255,255,${.25+a*.7})`;x.fillRect(Math.random()*W,Math.random()*H*.42,a>.92?2:1,a>.92?2:1)}
  for(let L=0;L<3;L++){const base=H/2+2-L*2;for(let px=0;px<W;){const w=14+Math.random()*40,h=(20+Math.random()*(70-L*18))*(Math.random()<.12?2:1);x.fillStyle=['#1d2633','#161d28','#10161e'][L];x.fillRect(px,base-h,w,h);
      if(Math.random()<.5){x.fillRect(px+w/2-1,base-h-14,2,14)}x.fillStyle=L===2?'rgba(255,182,72,.85)':'rgba(111,243,255,.55)';for(let q=0;q<h*w/90;q++)x.fillRect(px+2+Math.random()*(w-4),base-h+3+Math.random()*(h-6),2,1.5);px+=w+Math.random()*6}}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;SKY_CY=t;return t}
const HEMI=scene.children.find(o=>o.isHemisphereLight);
function shSet(on){if(SHOW.on===on)return;SHOW.on=on;if(on)shBuild();SHOW.grp.visible=on;document.body.classList.toggle('showroom',on);
  if(on){SKY_OLD={map:skyDome.material.map,fog:scene.fog.color.getHex(),dens:scene.fog.density,bg:scene.background.getHex(),hemi:HEMI?HEMI.intensity:0,sun:sun.intensity,sunc:sun.color.getHex(),exp:renderer.toneMappingExposure};
    skyDome.material.map=shSky();skyDome.material.needsUpdate=true;scene.fog.color.set(0x2b3a4e);scene.fog.density=.0011;scene.background.set(0x2b3a4e);if(HEMI)HEMI.intensity=.42;sun.intensity=1.7;sun.color.set(0xd9e4ff);renderer.toneMappingExposure=1}
  else if(SKY_OLD){skyDome.material.map=SKY_OLD.map;skyDome.material.needsUpdate=true;scene.fog.color.set(SKY_OLD.fog);scene.fog.density=SKY_OLD.dens;scene.background.set(SKY_OLD.bg);if(HEMI)HEMI.intensity=SKY_OLD.hemi;sun.intensity=SKY_OLD.sun;sun.color.set(SKY_OLD.sunc);renderer.toneMappingExposure=SKY_OLD.exp}}
function shTick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>20000&&P.pos.x<60000);shSet(on);if(!on)return;const t=time;for(const [o,fn] of SHOW.anim)fn(o,t)}
