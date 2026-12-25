// ---------- props (breakables) ----------
const props=[];
const drumG=new THREE.CylinderGeometry(.48,.48,1.25,14),crateG=rbox(1.15,1.15,1.15,.06),blockG=rbox(1.6,.9,.9,.08);
const mDrumA=std(0xe8661c,.2,.5),mDrumB=std(0xf2c230,.2,.5),mCrate=std(0x7b6a48,.1,.9),mBlock=std(0x9a958c,0,.95);
function addProp(type,x,z){return;// all breakable props (drums, crates, blocks) removed
  let geo,mat,ex;
  if(type===0){geo=drumG;mat=rnd()<.5?mDrumA:mDrumB;ex=[.48,.625,.48]}else if(type===1){geo=crateG;mat=mCrate;ex=[.58,.58,.58]}else{geo=blockG;mat=mBlock;ex=[.8,.45,.45]}
  const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;scene.add(m);
  const p={m,pos:new V3(x,ex[1],z),vel:new V3(),q:new Q4().setFromAxisAngle(new V3(0,1,0),rnd()*7),w:new V3(),ex,r:Math.max(ex[0],ex[2])+.1,mass:type===2?1.8:1};props.push(p)}
for(let k=0;k<40;k++){const a=rnd()*2*PI,r=30+rnd()*20;addProp(k%3,7+Math.cos(a)*r,7+Math.sin(a)*r)}
for(let k=0;k<12;k++){const a=k/12*2*PI+.2;addProp(k%3,7+Math.cos(a)*24,7+Math.sin(a)*24)}
if(W_CONS)for(let k=0;k<26;k++)addProp(k%3,W_CONS.x0+2+rnd()*(W_CONS.x1-W_CONS.x0-4),W_CONS.z0+2+rnd()*(W_CONS.z1-W_CONS.z0-4))
// ---------- 1v1 map: ruined city plaza ----------
const FC=new V3(24000,0,0),FR=95,MSCALE=1.5;
const ARENA_G=(()=>{const G0=new THREE.Group();G0.visible=false;scene.add(G0);let sd=91;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  const arCol=c=>{if(c.cx===undefined){c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2}const k=CKEY(Math.floor((c.cx+HALF)/BS),Math.floor((c.cz+HALF)/BS));let A=cells.get(k);if(!A)cells.set(k,A=[]);A.push(c)};
  const rbx=(cx,cz,w,d,ry,h,y0=0)=>arCol({cx,cz,hx:w/2,hz:d/2,c:Math.cos(ry),s:Math.sin(ry),rb:1,h:y0+h,y0});
  const B={};const box=(x,y,z,w,h,d,ry,col,rx=0,rz=0)=>{(B[col]=B[col]||[]).push([x,y,z,w,h,d,ry,rx,rz])};
  // ground: dark asphalt to the horizon, concrete plaza tiles inside the ring
  const tc=document.createElement('canvas');tc.width=tc.height=256;const x=tc.getContext('2d');x.fillStyle='#7a766f';x.fillRect(0,0,256,256);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=118+Math.floor(r()*22);x.fillStyle=`rgb(${v},${v-4},${v-10})`;x.fillRect(i*32+1,j*32+1,30,30)}
  x.strokeStyle='rgba(40,38,35,.55)';x.lineWidth=1.5;for(let k=0;k<6;k++){x.beginPath();let px=r()*256,py=r()*256;x.moveTo(px,py);for(let q=0;q<5;q++){px+=(r()-.5)*70;py+=(r()-.5)*70;x.lineTo(px,py)}x.stroke()}
  const tt=new THREE.CanvasTexture(tc);tt.wrapS=tt.wrapT=THREE.RepeatWrapping;tt.repeat&&tt.repeat.set(24,24);if(THREE.sRGBEncoding)tt.encoding=THREE.sRGBEncoding;
  const base=new THREE.Mesh(new THREE.CircleGeometry(1600,48),worldGrime(std(0x4a4b4f,0,1),1));base.rotation.x=-PI/2;base.position.set(FC.x,-.03,FC.z);base.receiveShadow=true;G0.add(base);
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(FR+14,72),worldGrime(new THREE.MeshStandardMaterial({map:tt,roughness:.95,metalness:0}),1));plaza.rotation.x=-PI/2;plaza.position.set(FC.x,0,FC.z);plaza.receiveShadow=true;G0.add(plaza);
  for(const [r0,r1,c] of[[39,40.2,0xc9a53a],[7.2,8,0xc9a53a],[FR+12,FR+14,0x6d6a64]]){const m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,72),new THREE.MeshStandardMaterial({color:c,roughness:.9,transparent:c!==0x6d6a64,opacity:.6,depthWrite:false}));m.rotation.x=-PI/2;m.position.set(FC.x,.02,FC.z);G0.add(m)}
  // cracks and scorch marks on the plaza
  for(let k=0;k<26;k++){const a=r()*PI*2,d=r()*FR*.9;box(FC.x+Math.cos(a)*d,.025,FC.z+Math.sin(a)*d,.25+r()*.4,.02,4+r()*9,r()*PI,0x2a2927)}
  for(let k=0;k<9;k++){const a=r()*PI*2,d=20+r()*60,m=new THREE.Mesh(new THREE.CircleGeometry(3+r()*4,16),new THREE.MeshBasicMaterial({color:0x1d1c1b,transparent:true,opacity:.45,depthWrite:false}));m.rotation.x=-PI/2;m.position.set(FC.x+Math.cos(a)*d,.03,FC.z+Math.sin(a)*d);G0.add(m)}
  // ring of ruined buildings facing the plaza
  const NB=16,FAC=[0x8c8478,0x7a7d80,0x9a8f80,0x6f7377,0x857a6c];
  for(let k=0;k<NB;k++){const a=k/NB*PI*2+(r()-.5)*.12,w=30+r()*10,d=20+r()*10,h=26+r()*44,rr=FR+18+d/2+r()*6,cx=FC.x+Math.cos(a)*rr,cz=FC.z+Math.sin(a)*rr,ry=-a+PI/2,col=FAC[k%FAC.length];
    const ux=Math.cos(ry),uz=-Math.sin(ry),fx=-Math.cos(a),fz=-Math.sin(a);// ux,uz: along the facade; fx,fz: toward the plaza
    const cut=r()<.6;const hB=cut?h*(.55+r()*.2):h;box(cx,hB/2,cz,w,hB,d,ry,col);rbx(cx,cz,w,d,ry,hB);
    if(cut){// the upper floors survive only on one side, ending in a jagged broken edge
      const side=r()<.5?1:-1,w2=w*(.35+r()*.25),x2=side*(w/2-w2/2);box(cx+ux*x2,hB+(h-hB)/2,cz+uz*x2,w2,h-hB,d,ry,col);
      for(let q=0;q<6;q++){const t=(q/6-.5)*w*.6-side*w2*.3,hh=1.5+r()*5;box(cx+ux*t,hB+hh/2,cz+uz*t,2+r()*4,hh,d*(.6+r()*.35),ry,col)}}
    for(let fl=4;fl<h-2;fl+=3.6)for(let q=0;q<Math.floor(w/3.4);q++){const t=-w/2+1.7+q*3.4,top=cut&&Math.abs(t-(0))>-1?0:0;if(cut&&fl>hB-1){continue}if(r()<.08)continue;
      box(cx+ux*t+fx*(d/2+.06),fl,cz+uz*t+fz*(d/2+.06),1.9,1.9,.12,ry,r()<.15?0x3d3a36:0x23272c)}
    if(cut)for(let fl=hB+2;fl<h-2;fl+=3.6){const side=0;}
    // rubble heaped at the foot of each building
    for(let q=0;q<9;q++){const t=(r()-.5)*w,o=d/2+2+r()*6,sz=1+r()*2.4;box(cx+ux*t+fx*o,sz*.35,cz+uz*t+fz*o,sz*1.6,sz*.8,sz,r()*PI,r()<.5?0x8b867c:0x6f6b64,(r()-.5)*.5,(r()-.5)*.5)}
  }
  // invisible ring wall that keeps the fight on the plaza
  for(let k=0;k<48;k++){const a=k/48*PI*2,cx=FC.x+Math.cos(a)*(FR+3),cz=FC.z+Math.sin(a)*(FR+3);{const c=-a+PI/2;arCol({cx,cz,hx:(2*PI*(FR+3)/48+1)/2,hz:2,c:Math.cos(c),s:Math.sin(c),rb:1,h:400,y0:-50,nc:1})}}
  // wrecked cars, broken lamp posts, jersey barriers, a toppled monument
  const CAR=[0x8a2b26,0x2e4a6b,0x6b6b62,0x3f5b3a,0xb08a2c];
  for(let k=0;k<7;k++){const a=k/7*PI*2+.4,d=55+r()*28,cx=FC.x+Math.cos(a)*d,cz=FC.z+Math.sin(a)*d,ry=r()*PI*2,tilt=(r()-.5)*.25,col=CAR[k%5],c=Math.cos(ry),sn=Math.sin(ry);
    box(cx,.75,cz,2.1,.8,4.6,ry,col,0,tilt);box(cx-sn*.3,1.45,cz-c*.3,1.8,.6,2.3,ry,col,0,tilt);box(cx-sn*.3,1.45,cz-c*.3,1.84,.42,2.0,ry,0x1b1f24,0,tilt);
    for(const [wx,wz] of[[1,1.5],[-1,1.5],[1,-1.5],[-1,-1.5]])box(cx+c*wx*1.0+sn*wz,.4,cz-sn*wx*1.0+c*wz,.3,.8,.8,ry,0x161616);rbx(cx,cz,2.1,4.6,ry,1.8)}
  for(let k=0;k<12;k++){const a=k/12*PI*2+.13,d=FR-6,cx=FC.x+Math.cos(a)*d,cz=FC.z+Math.sin(a)*d,lean=k%3===1?.5+r()*.4:(r()-.5)*.08,ry=r()*PI*2;
    box(cx,4,cz,.35,8,.35,ry,0x55595e,lean,0);if(k%3!==1)box(cx,8,cz,.25,.25,2.4,ry,0x55595e);arCol({cx,cz,r:.4,h:8,y0:0})}
  for(let k=0;k<6;k++){const a=k/6*PI*2+1,d=30+r()*40,cx=FC.x+Math.cos(a)*d,cz=FC.z+Math.sin(a)*d,ry=r()*PI;for(let q=0;q<3;q++){const o=(q-1)*3.1;box(cx+Math.cos(ry)*o,.55,cz-Math.sin(ry)*o,3,1.1,.7,ry,0xb3ada2,0,(r()-.5)*.1)}rbx(cx,cz,9.4,.8,ry,1.1)}
  {const cx=FC.x-38,cz=FC.z+32;box(cx,1.2,cz,8,2.4,8,.3,0x8f8a80);box(cx+4,1.6,cz+5,2.4,2.4,7,1.2,0x7c766b,0,PI/2*.95);rbx(cx,cz,8,8,.3,2.4);arCol({cx:cx+4,cz:cz+5,r:2.2,h:3,y0:0})}
  // far skyline so the horizon reads as more ruined city
  for(let k=0;k<44;k++){const a=k/44*PI*2+r()*.1,d=260+r()*200,h=50+r()*140,w=25+r()*35;box(FC.x+Math.cos(a)*d,h/2,FC.z+Math.sin(a)*d,w,h,w*(.6+r()*.5),r()*PI,r()<.5?0x5e646c:0x6a6e74)}
  // bake every box into one instanced mesh per colour
  const bg=new THREE.BoxGeometry(1,1,1),O=new THREE.Object3D();
  for(const [col,L] of Object.entries(B)){const im=new THREE.InstancedMesh(bg,worldGrime(std(+col,0,.92),1),L.length);im.castShadow=im.receiveShadow=true;
    L.forEach((b,i)=>{O.position.set(b[0],b[1],b[2]);O.rotation.set(b[7],b[6],b[8],'YXZ');O.scale.set(b[3],b[4],b[5]);O.updateMatrix();im.setMatrixAt(i,O.matrix)});if(im.instanceMatrix)im.instanceMatrix.needsUpdate=true;G0.add(im)}
  return G0})();
for(let k=0;k<18;k++){const a=k/18*PI*2+.25,d=45+(k%3)*12;addProp(k%3,FC.x+Math.cos(a)*d,FC.z+Math.sin(a)*d)}
function setArena(on){ARENA_G.visible=on;for(const F of Object.values(ALL)){const H=F.H;if(H.HSC0===undefined){H.HSC0=H.HSC;F.S0=F.S}const k=on?MSCALE:1;H.HSC=H.HSC0*k;
  F.S=Object.assign({},F.S0,{run:F.S0.run*k,walk:F.S0.walk*k,jump:F.S0.jump*Math.sqrt(k),carMax:F.S0.carMax*k,boost:F.S0.boost*k},on?F.bal:F.bal=null)}}

