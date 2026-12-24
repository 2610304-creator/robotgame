// ---------- shared props ----------
const GREENS=[0x4f7a35,0x5d8a3a,0x3f6b2f,0x6f9440,0x87a64a,0x557f37];
const CARC=[0xf0f0f0,0xe8e8e6,0x1b1c1e,0x26292d,0xa9adb2,0x8d9196,0x5a5e63,0x1f2f4f,0x7a1d1d,0xd0d4d8,0x3c4a3a,0xf2f2f2,0x2a2a2a];
function tree(x,z,y,s=1,lite=false){brkBegin('tree',x,z,y,6.5*s);tree0(x,z,y,s,lite);brkEnd()}
function tree0(x,z,y,s=1,lite=false){wI('cylT',x,y+1.6*s,z,.34*s,3.2*s,.34*s,0x6b5340);const c=GREENS[rnd()*GREENS.length|0],k=s*(3+rnd()*1.4);
  wI('blob',x,y+4.4*s,z,k,k*.85,k,c,rnd()*3);if(!lite)wI('blob',x+(rnd()-.5)*1.2*s,y+5.6*s,z+(rnd()-.5)*1.2*s,k*.72,k*.66,k*.72,c,rnd()*3);colCirc(x,z,.4*s,y+6,y-.5)}
function pine(x,z,y,s=1){brkBegin('tree',x,z,y,10.5*s);pine0(x,z,y,s);brkEnd()}
function pine0(x,z,y,s=1){wI('cylT',x,y+1*s,z,.4*s,2*s,.4*s,0x5a4632);const c=[0x2f5a32,0x355f36,0x2a5030,0x3d6b3a][rnd()*4|0];wI('cone',x,y+5*s,z,4.2*s,7.5*s,4.2*s,c,rnd()*3);wI('cone',x,y+8*s,z,3*s,5*s,3*s,c,rnd()*3)}
function bush(x,z,y,s=1){wI('blob',x,y+.5*s,z,1.8*s,1.1*s,1.8*s,GREENS[rnd()*GREENS.length|0],rnd()*3)}
// bake visible meshes (each with its own matrix relative to `base`) into one vertex-coloured geometry
function bakeMeshes(list){const pos=[],nor=[],col=[];const v=new V3(),n=new V3(),nm=new THREE.Matrix3();
  for(const [g,m,c] of list){const P=g.attributes.position,N=g.attributes.normal,I=g.index;nm.getNormalMatrix(m);const flip=m.determinant()<0;const cnt=I?I.count:P.count;
    for(let i=0;i<cnt;i+=3)for(const o of flip?[0,2,1]:[0,1,2]){const k=I?I.getX(i+o):i+o;v.fromBufferAttribute(P,k).applyMatrix4(m);pos.push(v.x,v.y,v.z);
      if(N){n.fromBufferAttribute(N,k).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z)}else nor.push(0,1,0);col.push(c.r,c.g,c.b)}}
  if(!pos.length)return null;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  bg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));bg.computeBoundingSphere();return bg}
function bakeCar(F){const H=F.H;if(!THREE.Matrix3||!H.parts)return null;H.root.updateMatrixWorld(true);let inv=null;const L=[];
  for(const p of H.parts){if(!p.g.visible)continue;p.g.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||o.userData.cabin)return;for(let q=o;q&&q!==p.g;q=q.parent)if(!q.visible)return;
    const g=o.geometry;if(!g||!g.attributes||!g.attributes.position)return;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,sx=o.matrixWorld;
    const sc=Math.max(Math.hypot(sx.elements[0],sx.elements[1],sx.elements[2]),Math.hypot(sx.elements[4],sx.elements[5],sx.elements[6]),Math.hypot(sx.elements[8],sx.elements[9],sx.elements[10]));
    if(Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)*sc<.1)return;// skip tiny bolts and trims
    if(!inv)inv=H.root.matrixWorld.clone().invert();L.push([g,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),o.material.color||new THREE.Color(1,1,1)])})}
  return bakeMeshes(L)}
// parked cars are the mass-production robots' vehicles: near the camera the real models, further away a light box car
function car(x,z,ry,y=0){const v=rnd()*5|0,s=sinkAt(x,z);if(!s)return;const rec={x,z,ry,y,v};s.park.push(rec);const ax=Math.abs(Math.sin(ry))>.5;CAPC=rec;colBox(x-(ax?2.45:1.05),z-(ax?1.05:2.45),x+(ax?2.45:1.05),z+(ax?1.05:2.45),1.6+y,y-.2);CAPC=null}
let PV=null,parkNear=new Set(),plx=1e9,plz=1e9,plt=0,parkDirty=false;
function buildParked(V,paint){const far=(()=>{if(!THREE.Matrix3)return null;const W=new THREE.Color(1,1,1),D=new THREE.Color(.11,.12,.14),T=new THREE.Color(.08,.08,.09),L=[];
    const M=(x,y,z,sx,sy,sz,rz=0)=>new THREE.Matrix4().compose(new V3(x,y,z),new Q4().setFromEuler(new THREE.Euler(0,0,rz)),new V3(sx,sy,sz));
    L.push([BOX,M(0,.66,0,1.84,.62,4.5),W],[BOX,M(0,1.2,-.2,1.62,.55,2.4),D]);for(const z of[1.4,-1.4])L.push([WG.cyl6,M(0,.34,z,.68,1.76,.68,PI/2),T]);
    return bakeMeshes(L.map(([g,m,c])=>[g.index||g.attributes?g:g,m,c]).filter(x=>x[0].attributes))})();
  const mFar=wStd({vertexColors:true,roughness:.35,metalness:.45}),mNear=wStd({vertexColors:true,roughness:.32,metalness:.4});let NEAR=null;
  if(far&&V.every(Boolean))NEAR=V.map(g=>{const im=new THREE.InstancedMesh(g,mNear,40);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;scene.add(im);return im});
  PV={far,mFar,NEAR,paint,ZERO:new THREE.Matrix4().compose(new V3(),new Q4(),new V3(0,0,0))};worldBoot()}
function flushCars(C,list){C.cars=list;if(!PV||!PV.far||!list.length)return;const im=new THREE.InstancedMesh(PV.far.clone(),PV.mFar,list.length);let cx=0,cz=0;
  list.forEach((c,i)=>{c.m=new THREE.Matrix4().compose(new V3(c.x,c.y,c.z),new Q4().setFromEuler(new THREE.Euler(0,c.ry,0)),new V3(1,1,1));im.setMatrixAt(i,c.m);im.setColorAt(i,new THREE.Color(PV.paint[c.v]));c.im=im;c.ci=i;cx+=c.x;cz+=c.z});
  cx/=list.length;cz/=list.length;let r=0;for(const c of list)r=Math.max(r,Math.hypot(c.x-cx,c.z-cz)+3);if(THREE.Sphere){im.geometry.boundingSphere=new THREE.Sphere(new V3(cx,1,cz),r+Math.max(...list.map(c=>Math.abs(c.y-1))));im.frustumCulled=true}
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;C.near.add(im)}
function updParked(cam,dt){if(!PV||!PV.NEAR)return;plt+=dt;if(!parkDirty&&Math.hypot(cam.x-plx,cam.z-plz)<6&&plt<.6)return;plt=0;plx=cam.x;plz=cam.z;parkDirty=false;
  const now=new Set(),R=65,ci=Math.floor((cam.x+HALF)/CS),cj=Math.floor((cam.z+HALF)/CS);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const C=CHK.get((ci+i)*1024+cj+j);if(C&&C.ready)for(const c of C.cars)if(c.im&&Math.hypot(c.x-cam.x,c.z-cam.z)<R)now.add(c)}
  const dirty=new Set();for(const c of parkNear)if(!now.has(c)&&!c.dead){c.im.setMatrixAt(c.ci,c.m);dirty.add(c.im)}
  for(const c of now)if(!parkNear.has(c)){c.im.setMatrixAt(c.ci,PV.ZERO);dirty.add(c.im)}
  for(const im of dirty)im.instanceMatrix.needsUpdate=true;parkNear=now;const n=[0,0,0,0,0];
  for(const c of now){const k=c.v;if(n[k]>=40){c.im.setMatrixAt(c.ci,c.m);c.im.instanceMatrix.needsUpdate=true;continue}PV.NEAR[k].setMatrixAt(n[k]++,c.m)}
  PV.NEAR.forEach((im,k)=>{im.count=n[k];im.visible=n[k]>0;im.instanceMatrix.needsUpdate=true})}

function lamp(x,z,nx,nz,y=PAD,h=9){brkBegin('pole',x,z,y,h);lamp0(x,z,nx,nz,y,h);brkEnd()}
function lamp0(x,z,nx,nz,y=PAD,h=9){wI('cylM',x,y+h/2,z,.22,h,.22,0x5d6268);const ax=Math.abs(nx)>.5;
  wI('metal',x+nx*.95,y+h-.1,z+nz*.95,ax?1.9:.12,.12,ax?.12:1.9,0x5d6268);wI('metal',x+nx*1.85,y+h-.2,z+nz*1.85,ax?.95:.36,.2,ax?.36:.95,0x50555b);
  wI('emis',x+nx*1.85,y+h-.31,z+nz*1.85,ax?.7:.24,.03,ax?.24:.7,0xfff2d6);colCirc(x,z,.3,h,y-.5)}
function bench(x,z,ry,y=PAD){const c=Math.cos(ry),s=Math.sin(ry);wI('conc',x,y+.45,z,1.8,.08,.5,0x8a6a4a,ry);wI('conc',x-s*.22,y+.75,z-c*.22,1.8,.45,.06,0x8a6a4a,ry);
  for(const o of[-.75,.75])wI('metal',x+c*o,y+.22,z-s*o,.08,.44,.45,0x3a3d40,ry)}
// lane layout per road width: [yellow offsets], [dash offsets], [solid white offsets], [blue offsets], median half width
function laneSet(w,k){if((k==='E1'||k==='E2')&&w>=40){const m=11.5,out=[];for(let o=m+3.7;o<w/2-2.4;o+=3.7)out.push(o,-o);return{y:[m+.25,-(m+.25)],d:out,s:[w/2-.9,-(w/2-.9)],b:[],m}}
  if(w>=26)return{y:[.15,-.15],d:[3.8,-3.8,7.6,-7.6],s:[11.6,-11.6],b:[],m:0};
  if(w>=24)return{y:[.15,-.15],d:[3.5,-3.5],s:[11.3,-11.3],b:[7,-7],m:0};
  if(w>=16)return{y:[.15,-.15],d:[3.7,-3.7],s:[7.4,-7.4],b:[],m:0};
  return{y:[0],d:[],s:[3.4,-3.4],b:[],m:0}}
const CW0=1.2,CW1=5.2,STOP=6.4,MEDR=[];// crosswalk band and stop line distance from the intersection edge
function markSeg(s,alongZ,c,cr){const L=alongZ?s.z1-s.z0:s.x1-s.x0;if(L<16)return;const ls=laneSet(s.w,s.L.k);
  const e0=cr[0].has?0:cr[0].w/2,e1=cr[1].has?0:cr[1].w/2;
  const P=alongZ?[{x:c,z:s.z0-e0,h:0},{x:c,z:s.z1+e1,h:0}]:[{x:s.x0-e0,z:c,h:0},{x:s.x1+e1,z:c,h:0}];
  const pa=cr[0].has?STOP+.6:0,pb=L+e0+e1-(cr[1].has?STOP+.6:0),a=cr[0].has?STOP+.6:0,b=cr[1].has?L-STOP-.6:L;
  for(const o of ls.y)gbLine('yel',P,o,.15,.012,pa,pb);for(const o of ls.s)gbLine('white',P,o,.15,.012,pa,pb);for(const o of ls.b)gbLine('blue',P,o,.2,.012,pa,pb);
  for(const o of ls.d)gbDashed('white',P,o,.15,3,5,.012,pa+(cr[0].has?2:0),pb);
  // crosswalks (white bars along the road) + stop lines for the approaching half, only where a street actually crosses
  const hw=s.w/2-.6;for(const end of[0,1]){if(!cr[end].has)continue;const t0=end?L-CW1:CW0,t1=end?L-CW0:CW1;
    for(let o=-hw+.3;o<hw-.2;o+=.95){if(alongZ)gbRect('white',c+o-.24,s.z0+t0,c+o+.24,s.z0+t1,.013);else gbRect('white',s.x0+t0,c+o-.24,s.x0+t1,c+o+.24,.013)}
    const st=end?L-STOP:STOP;const side=alongZ?(end?-1:1):(end?1:-1);const o0=side>0?.3+ls.m:-hw,o1=side>0?hw:-.3-ls.m;
    if(alongZ)gbRect('white',c+o0,s.z0+st-.22,c+o1,s.z0+st+.22,.013);else gbRect('white',s.x0+st-.22,c+o0,s.x0+st+.22,c+o1,.013)}
  // raised planted median on expressway corridors
  if(ls.m&&L>40){const hf=alongZ?hE2:hE1,o0=alongZ?s.z0:s.x0;let run=null;const runs=[];
    for(let t=a+4;t<=b-4;t+=2){const ok=hf(o0+t)>H1-1||hf(o0+t)===0&&(alongZ?(o0+t<E2A-70||o0+t>E2B+70):(o0+t<E1A-70||o0+t>E1B+70));if(ok){if(!run)run=[t,t];run[1]=t}else if(run){runs.push(run);run=null}}if(run)runs.push(run);
    for(const [m0,m1] of runs){if(m1-m0<6)continue;const mm=ls.m-.4;if(PLAN)MEDR.push(alongZ?{x0:c-mm,x1:c+mm,z0:s.z0+m0,z1:s.z0+m1}:{x0:s.x0+m0,x1:s.x0+m1,z0:c-mm,z1:c+mm});
      if(alongZ){gbBox('conc',c-mm,0,s.z0+m0,c+mm,.35,s.z0+m1,1/4,61);gbRect('grassO',c-mm+.3,s.z0+m0+.3,c+mm-.3,s.z0+m1-.3,.351,1/6);colBox(c-mm,s.z0+m0,c+mm,s.z0+m1,.55)}
      else{gbBox('conc',s.x0+m0,0,c-mm,s.x0+m1,.35,c+mm,1/4,61);gbRect('grassO',s.x0+m0+.3,c-mm+.3,s.x0+m1-.3,c+mm-.3,.351,1/6);colBox(s.x0+m0,c-mm,s.x0+m1,c+mm,.55)}
      for(let t=m0+5;t<m1-3;t+=7)for(const o of[-6,6]){if(alongZ)bush(c+o,s.z0+t,.35,.8);else bush(s.x0+t,c+o,.35,.8)}}}}
const crossZ=(j,i)=>({has:!!((i>0&&segZ[j][i-1])||(i<XL.length-1&&segZ[j][i])),w:ZL[j].w}),crossX=(i,j)=>({has:!!((j>0&&segX[i][j-1])||(j<ZL.length-1&&segX[i][j])),w:XL[i].w});
// ---------- districts ----------
const PALB=[0xd9d2c3,0xcfc6b4,0xb8b2a6,0xe6e1d6,0xa89f92,0xc4b49c,0x9aa3ab,0xd8cbb0,0xb5a089,0x8f857a,0xe9e4da,0xc9bfae,0xd6d9dc,0xbfc8cf];
const BRICK=[0x9c5a45,0xa8664e,0x8a4f3c,0xb37a5c,0x7d4a3a,0xc4a484];
const GLASSC=[0x7fa3b8,0x8fb2c2,0x6f8fa6,0x9ab4bf,0xa7b8c2,0x7d9aa8,0x4a5a68,0x6f9a8e,0x9a8a70,0x5d7f96];
const ARC={cx:XE2-15.4-75,cz:ZE1+15.4+75,r:75};
function underArc(b){for(let a=0;a<=6;a++)for(let c=0;c<=6;c++){const x=b.x0+b.w*a/6,z=b.z0+b.d*c/6;if(x>ARC.cx-3&&z<ARC.cz+3){const d=Math.hypot(x-ARC.cx,z-ARC.cz);if(Math.abs(d-ARC.r)<14)return true}}return false}
// building helpers: box with collision, parapet, rooftop units and water tanks
function roofTop(cx,cz,w,d,top,col,o={}){const dk=new THREE.Color(col).multiplyScalar(.8).getHex();
  if(w>6&&d>6&&!o.noPar){const t=.35,ph=.9;wI('conc',cx,top+ph/2,cz-d/2+t/2,w,ph,t,dk);wI('conc',cx,top+ph/2,cz+d/2-t/2,w,ph,t,dk);wI('conc',cx-w/2+t/2,top+ph/2,cz,t,ph,d-2*t,dk);wI('conc',cx+w/2-t/2,top+ph/2,cz,t,ph,d-2*t,dk)}
  const n=Math.min(5,(w*d/160)|0);for(let k=0;k<n;k++)wI('conc',cx+(rnd()-.5)*w*.6,top+.6,cz+(rnd()-.5)*d*.6,1.6+rnd(),1.2,1.2+rnd(),0xb6babd);
  if(o.tank&&rnd()<.7)wI('cyl',cx+(rnd()-.5)*w*.4,top+1.5,cz+(rnd()-.5)*d*.4,2.6,3,2.6,[0x2f7a5a,0x3a6fb0,0xd9d4c8,0x5a8a3a][rnd()*4|0]);
  if(o.stair)wI('conc',cx+(rnd()-.5)*w*.3,top+1.6,cz+(rnd()-.5)*d*.3,4,3.2,4.5,dk)}
function bld(kind,cx,cz,w,d,h,col,o={}){const y0=o.y0??PAD;wI(kind,cx,y0+h/2,cz,w,h,d,col);if(!o.nocol)colBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,y0+h,o.cy0??0);if(o.roof!==false)roofTop(cx,cz,w,d,y0+h,col,o);return y0+h}
// street-facing shop signs + awnings on a building face
function shopFront(cx,cz,w,d,h,lot){const faces=[];if(cz-d/2-lot.z0<4)faces.push([0,-1]);if(lot.z1-(cz+d/2)<4)faces.push([0,1]);if(cx-w/2-lot.x0<4)faces.push([-1,0]);if(lot.x1-(cx+w/2)<4)faces.push([1,0]);
  for(const [nx,nz] of faces){const fw=nx?d:w,fx=cx+nx*(w/2),fz=cz+nz*(d/2),rx=-nz,rz=nx;const n=Math.max(1,Math.floor(fw/7));
    for(let k=0;k<n;k++){const o=(k+.5)/n*fw-fw/2,px=fx+rx*o,pz=fz+rz*o,sw=Math.min(6,fw/n-1);
      wI('conc',px+nx*.6,PAD+3.3,pz+nz*.6,nx?1.2:sw,.12,nx?sw:1.2,[0xc8202a,0x1f4fa8,0x1e7a43,0xe8641c,0xd8d2c6,0x2b2b2b][rnd()*6|0]);
      gbSign('sign',px+nx*.12,PAD+4.1,pz+nz*.12,nx,nz,sw,sw/4,rnd()*SHOPW.length|0,4,16);
      for(let f=1;f<Math.min(4,(h-5)/3.2);f++)if(rnd()<.55){const sw2=Math.min(4.5,sw*.8);gbSign('sign',px+nx*.12,PAD+4.6+f*3.2,pz+nz*.12,nx,nz,sw2,sw2/4,rnd()*SHOPW.length|0,4,16)}}}}
function billboard(cx,cz,top,face){const [nx,nz]=face;wI('metal',cx,top+2,cz,nx?.3:9,4,nx?9:.3,0x55595e);for(const o of[-3.5,3.5])wI('metal',cx-nz*o,top+1,cz+nx*o,.25,2,.25,0x55595e);
  gbSign('sign',cx+nx*.17,top+2.6,cz+nz*.17,nx,nz,8.4,2.1,rnd()*SHOPW.length|0,4,16)}
function lotOf(b,sw){return{x0:b.x0+sw,x1:b.x1-sw,z0:b.z0+sw,z1:b.z1-sw,w:b.w-2*sw,d:b.d-2*sw,cx:b.cx,cz:b.cz}}
function genDown(b,L){const d=Math.hypot(b.cx-AX,b.cz-AZ),k=1-d/380,r=rnd();
  const tower=(cx,cz,w,dd,hmax)=>{const podH=10+rnd()*8;bld('shop',cx,cz,w,dd,podH,PALB[rnd()*PALB.length|0],{roof:false});shopFront(cx,cz,w,dd,podH,L);
    const tw=w*(.5+rnd()*.3),td=dd*(.5+rnd()*.3),th=Math.max(40,hmax*(.55+rnd()*.45)),gl=rnd()<.6,col=gl?GLASSC[rnd()*GLASSC.length|0]:PALB[rnd()*PALB.length|0],form=rnd();
    let top;
    if(form<.18){// round tower
      const dm=Math.min(tw,td);wI(gl?'glassC':'offC',cx,PAD+podH+th/2,cz,dm,th,dm,col);top=PAD+podH+th;colBox(cx-dm*.42,cz-dm*.42,cx+dm*.42,cz+dm*.42,top);
      wI('cyl',cx,top+2,cz,dm*.7,4,dm*.7,new THREE.Color(col).multiplyScalar(.7).getHex());wI('metal',cx,top+14,cz,.6,20,.6,0xd8d8d8);return}
    if(form<.45){// stepped setbacks
      let y=PAD+podH,ww=tw*1.15,ddd=td*1.15;const n=2+(rnd()*2|0);for(let k=0;k<n;k++){const hh=th/n*(k===0?1.2:.9);bld(gl?'glass':'off',cx,cz,ww,ddd,hh,col,{y0:y,cy0:0,roof:false,noPar:true});y+=hh;ww*=.78;ddd*=.78}
      top=y;bld('conc',cx,cz,ww*.9,ddd*.9,3,new THREE.Color(col).multiplyScalar(.7).getHex(),{y0:top,nocol:true,noPar:true});return}
    if(form<.6&&w>34){// twin slabs on one podium
      for(const sd of[-1,1]){const h2=th*(sd<0?1:.82);bld(gl?'glass':'off',cx+sd*w*.22,cz,w*.3,td,h2,col,{y0:PAD+podH,cy0:0,roof:false})}
      wI(gl?'glass':'off',cx,PAD+podH+th*.55,cz,w*.16,5,td*.6,col);return}
    top=bld(gl?'glass':'off',cx,cz,tw,td,th,col,{y0:PAD+podH,cy0:0,roof:false});
    const cw=tw*(.6+rnd()*.25),cd=td*(.6+rnd()*.25),ch=4+rnd()*8;bld('conc',cx,cz,cw,cd,ch,new THREE.Color(col).multiplyScalar(.75).getHex(),{y0:top,nocol:true,noPar:true});
    if(rnd()<.45)wI('metal',cx+cw*.2,top+ch+9,cz,.5,18,.5,0xd8d8d8);else if(rnd()<.4){wI('conc',cx,top+ch+.06,cz,Math.min(cw,cd)*.8,.12,Math.min(cw,cd)*.8,0x3b3f44);wI('emis',cx,top+ch+.14,cz,Math.min(cw,cd)*.5,.02,.5,0xf5c518)}
    // ground-level plaza: planters and trees at the base
    tree(cx+w/2-2,cz+dd/2+2.5,PAD,.9);};
  const hmax=50+170*Math.max(0,k);
  if(r<.5||L.w<60||L.d<60)tower(L.cx,L.cz,L.w-6,L.d-6,hmax);
  else if(r<.8){if(L.w>L.d){tower(L.x0+L.w*.25,L.cz,L.w/2-6,L.d-6,hmax);tower(L.x0+L.w*.75,L.cz,L.w/2-6,L.d-6,hmax*.8)}else{tower(L.cx,L.z0+L.d*.25,L.w-6,L.d/2-6,hmax);tower(L.cx,L.z0+L.d*.75,L.w-6,L.d/2-6,hmax*.8)}}
  else genComm(b,L,1.6)}
function genPark(b,L,pond=rnd()<.5){gbRect('grassO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/6);
  gbRect('tileO',L.cx-2,L.z0,L.cx+2,L.z1,PAD+.02,1/8);gbRect('tileO',L.x0,L.cz-2,L.x1,L.cz+2,PAD+.02,1/8);
  let P=null;if(pond&&L.w>50&&L.d>50){const pw=L.w*.28,pd=L.d*.24,px=L.cx+L.w*.22,pz=L.cz+L.d*.22;P={x0:px-pw/2,x1:px+pw/2,z0:pz-pd/2,z1:pz+pd/2};
    gbRect('water',P.x0,P.z0,P.x1,P.z1,PAD+.08,1);gbBox('conc',P.x0-.8,PAD,P.z0-.8,P.x1+.8,PAD+.45,P.z0,1/4,61);gbBox('conc',P.x0-.8,PAD,P.z1,P.x1+.8,PAD+.45,P.z1+.8,1/4,61);
    gbBox('conc',P.x0-.8,PAD,P.z0,P.x0,PAD+.45,P.z1,1/4,61);gbBox('conc',P.x1,PAD,P.z0,P.x1+.8,PAD+.45,P.z1,1/4,61)}
  const n=Math.floor(L.w*L.d/210);for(let k=0;k<n;k++){const x=L.x0+3+rnd()*(L.w-6),z=L.z0+3+rnd()*(L.d-6);if(Math.abs(x-L.cx)<4.5||Math.abs(z-L.cz)<4.5)continue;
    if(P&&x>P.x0-3&&x<P.x1+3&&z>P.z0-3&&z<P.z1+3)continue;if(rnd()<.18)bush(x,z,PAD);else tree(x,z,PAD,.8+rnd()*.5,true)}
  for(let t=L.x0+8;t<L.x1-6;t+=16){bench(t,L.cz-3,0);if(rnd()<.5)lamp(t+4,L.cz+2.8,0,-1,PAD,5)}
  if(L.w>45){const px=L.x0+L.w*.22,pz=L.z0+L.d*.25;wI('conc',px,PAD+3.4,pz,7.5,.5,7.5,0x7a4a3a);wI('roof',px,PAD+3.6,pz,7,1.6,7,0x5a3a30);for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])wI('cyl',px+a*3,PAD+1.7,pz+c*3,.35,3.4,.35,0x7a4a3a)}}
function genSchool(b,L){const fx0=L.x0+4,fx1=L.x1-4,fz0=L.z0+L.d*.42,fz1=L.z1-4;gbRect('dirtO',fx0,fz0,fx1,fz1,PAD+.01,1/6);
  const ln=(x0,z0,x1,z1)=>gbRect('white',x0,z0,x1,z1,PAD+.02);ln(fx0+3,fz0+3,fx1-3,fz0+3.15);ln(fx0+3,fz1-3.15,fx1-3,fz1-3);ln(fx0+3,fz0+3,fx0+3.15,fz1-3);ln(fx1-3.15,fz0+3,fx1-3,fz1-3);ln((fx0+fx1)/2-.07,fz0+3,(fx0+fx1)/2+.07,fz1-3);
  for(const gx of[fx0+3,fx1-3])for(const [a,c] of[[0,-3.6],[0,3.6]])wI('metal',gx,PAD+1.2,(fz0+fz1)/2+c,.12,2.4,.12,0xffffff);
  for(const gx of[fx0+3,fx1-3])wI('metal',gx,PAD+2.4,(fz0+fz1)/2,.12,.12,7.3,0xffffff);
  gbRect('grassO',L.x0,L.z0,L.x1,fz0,PAD+.01,1/6);const bw=Math.min(L.w-10,90);bld('off',L.cx,L.z0+L.d*.2,bw,14,4*3.5+.6,0xe8dcc0,{});
  for(let x=L.x0+5;x<L.x1-4;x+=10)tree(x,fz1+1.8>L.z1?L.z1-2:L.z1-1.5,PAD,.8)}
function genParking(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const rows=Math.floor((L.d-4)/12);
  for(let r=0;r<rows;r++){const z=L.z0+4+r*12+3;for(let x=L.x0+3;x<L.x1-3;x+=2.7){gbRect('white',x-.06,z-2.5,x+.06,z+2.5,PAD+.02);if(x+2.7<L.x1-3&&rnd()<.45)car(x+1.35,z,rnd()<.5?0:PI,PAD)}}
  wI('conc',L.x0+3,PAD+1.3,L.z0+3,2.2,2.6,2.2,0xe8e4da)}
function genGas(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const cx=L.cx,cz=L.cz,w=Math.min(26,L.w-8),d=Math.min(16,L.d-10);
  wI('conc',cx,PAD+5.6,cz,w,.8,d,0xf4f4f2);wI('conc',cx,PAD+5.2,cz,w+.1,.2,d+.1,[0xd62a2a,0x1f7a3a,0x2a5ad6,0xf2a51a][rnd()*4|0]);
  for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])wI('cyl',cx+a*(w/2-2),PAD+2.6,cz+c*(d/2-2),.5,5.2,.5,0xdedede);
  for(let k=-1;k<=1;k+=2)for(let q=-1;q<=1;q+=2){wI('conc',cx+k*w/5,PAD+.9,cz+q*d/5,.9,1.8,.6,0xeeeeee);colBox(cx+k*w/5-.45,cz+q*d/5-.3,cx+k*w/5+.45,cz+q*d/5+.3,1.8)}
  colBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,6.1,5.1);bld('shop',L.cx,L.z1-5,Math.min(14,L.w-6),6,4,0xf2f2f0,{})}
// factories: lots of every size with sheds, offices, tank clusters and yards
function layInd(b,L){return b._li||(b._li=layInd0(b,L))}
function layInd0(b,L){const R=rngB(b,48),B=[],C=[],Y=[];
  for(const p of bspLots(R,L.x0,L.z0,L.x1,L.z1,24,70,[])){const [x0,z0,x1,z1]=p,W=x1-x0,D=z1-z0,r=R();if(W<14||D<14){Y.push([x0,z0,x1,z1,'yard']);continue}
    if(r<.58){const m=()=>2.5+R()*4,a0=x0+m(),a1=x1-m(),c0=z0+m(),c1=z1-m(),ry=R()<.15?(R()-.5)*.3:0,[w,d]=ry?fitRot(a1-a0,c1-c0,ry,a1-a0,c1-c0):[a1-a0,c1-c0];
      B.push({x:(a0+a1)/2,z:(c0+c1)/2,w,d,ry,h:7+R()*7,k:'fac'});if(W*D>2500&&R()<.5){const ow=Math.min(14,W*.3),od=Math.min(10,D*.3);B.push({x:x0+ow/2+2,z:z0+od/2+2,w:ow,d:od,ry:0,h:10+R()*12,k:'off'})}}
    else if(r<.72){const rr=4+R()*4,n=Math.max(1,Math.floor((W-6)/(2*rr+4)))*Math.max(1,Math.floor((D-6)/(2*rr+4)));let k=0;
      for(let x=x0+3+rr;x<x1-3-rr+.01;x+=2*rr+4)for(let z=z0+3+rr;z<z1-3-rr+.01;z+=2*rr+4){if(k++>=n)break;C.push({x,z,r:rr,h:8+R()*10})}Y.push([x0,z0,x1,z1,'yard'])}
    else if(r<.9)Y.push([x0,z0,x1,z1,'cont']);
    else{const w=Math.min(W-6,18),d=Math.min(D-6,14);B.push({x:(x0+x1)/2,z:(z0+z1)/2,w,d,ry:0,h:14+R()*20,k:'off'});Y.push([x0,z0,x1,z1,'yard'])}}
  return{B,C,Y}}
function genInd(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const {B,C,Y}=layInd(b,L);
  for(const q of B){const col=q.k==='off'?PALB[rnd()*PALB.length|0]:[0xc9cfd4,0x9fb4c8,0xd8d2c0,0xb8c2b0,0xe2e4e6][rnd()*5|0];
    if(q.k==='off'){bldR('off',q.x,q.z,q.w,q.d,q.h,col,q.ry,{tank:true});continue}
    const top=bldR('conc',q.x,q.z,q.w,q.d,q.h,col,q.ry,{roof:false}),ax=q.w>=q.d,dk=new THREE.Color(col).multiplyScalar(.8).getHex(),T=RT(q.x,q.z,q.ry);
    // saw-tooth roof: a row of small gables across the shed
    const n=Math.max(1,Math.round((ax?q.w:q.d)/9));for(let k=0;k<n;k++){const o=-(ax?q.w:q.d)/2+((ax?q.w:q.d)/n)*(k+.5),p=ax?T(o,0):T(0,o);wI('roof',p[0],top,p[1],(ax?q.w:q.d)/n,2.6,(ax?q.d:q.w)+.4,dk,q.ry+(ax?0:PI/2))}
    if(rnd()<.35){const p=T((rnd()-.5)*q.w*.6,(rnd()-.5)*q.d*.6);wI('cyl',p[0],PAD+q.h+9,p[1],1.8,18,1.8,0xb8442a)}
    for(let k=0;k<2;k++)if(rnd()<.5){const p=T((rnd()-.5)*q.w*.8,q.d/2+8);if(p[0]>L.x0+4&&p[0]<L.x1-4&&p[1]>L.z0+4&&p[1]<L.z1-4)truck(p[0],p[1],q.ry+PI/2,CONTC[rnd()*CONTC.length|0])}}
  for(const t of C){wI('cyl',t.x,PAD+t.h/2,t.z,2*t.r,t.h,2*t.r,0xe8e8e4);wI('cyl',t.x,PAD+t.h+.4,t.z,2*t.r-1,.8,2*t.r-1,0xc8ccd0);colCirc(t.x,t.z,t.r,PAD+t.h+1)}
  for(const [x0,z0,x1,z1,t] of Y)if(t==='cont')contYard(x0+3,z0+3,x1-3,z1-3);else if(x1-x0>12&&z1-z0>8&&rnd()<.5)parkRow(x0+2,z0+2,x1-2,z0+8,.5)}
// footprints of the regular blocks, shared with the map
function whsBox(L){const ax=L.w>=L.d,len=(ax?L.w:L.d)-14,dep=Math.min((ax?L.d:L.w)*.55,62);return{ax,len,dep,x:ax?L.cx:L.x0+dep/2+5,z:ax?L.z0+dep/2+5:L.cz,w:ax?len:dep,d:ax?dep:len}}
function martBox(L){const ax=L.w>=L.d,w=ax?Math.min(L.w-16,96):Math.min(L.w*.5,60),d=ax?Math.min(L.d*.5,60):Math.min(L.d-16,96);return{ax,w,d,x:ax?L.cx:L.x1-w/2-6,z:ax?L.z1-d/2-6:L.cz}}
function genCons(b,L){gbRect('dirtO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/6);
  for(const [x0,z0,x1,z1] of[[L.x0,L.z0,L.x1,L.z0+.15],[L.x0,L.z1-.15,L.x1,L.z1],[L.x0,L.z0,L.x0+.15,L.z1],[L.x1-.15,L.z0,L.x1,L.z1]]){wI('conc',(x0+x1)/2,PAD+1.5,(z0+z1)/2,Math.max(.15,x1-x0),3,Math.max(.15,z1-z0),0x2f6fb0);wI('conc',(x0+x1)/2,PAD+.25,(z0+z1)/2,Math.max(.16,x1-x0),.5,Math.max(.16,z1-z0),0xf2f2f2)}
  const fx=L.x0+L.w*.35,fz=L.cz,fw=Math.min(36,L.w*.5),fd=Math.min(26,L.d*.5);for(let f=0;f<6;f++){const y=PAD+f*3.6;wI('conc',fx,y+3.45,fz,fw,.3,fd,0xa9a59e);
    for(let a=0;a<4;a++)for(let c=0;c<3;c++)wI('conc',fx-fw/2+.4+a*(fw-.8)/3,y+1.8,fz-fd/2+.4+c*(fd-.8)/2,.5,3.6,.5,0x9c988f)}
  colBox(fx-fw/2,fz-fd/2,fx+fw/2,fz+fd/2,PAD+21.6);const cx=L.x0+L.w*.78,cz=L.z0+L.d*.3;wI('metal',cx,PAD+30,cz,2,60,2,0xf2b51a);wI('metal',cx-12,PAD+60.5,cz,52,1.4,1.4,0xf2b51a);
  wI('conc',cx+9,PAD+59.5,cz,5,2.4,2.4,0x8a8a8a);wI('metal',cx,PAD+58.6,cz+1.6,2.4,2.4,1.8,0xeeeeee);wI('metal',cx-30,PAD+48,cz,.06,24,.06,0x222222);colCirc(cx,cz,1.5,62);
  W_CONS={x0:L.x0+4,x1:L.x0+L.w*.6,z0:L.z0+4,z1:L.z1-4}}
function genPlaza(b,L){gbRect('tileO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(84,84),mPlazaD);m.rotation.x=-PI/2;m.position.set(AX,PAD+.03,AZ);m.receiveShadow=true;emitMesh(m,AX,AZ)}
  for(const sx of[-1,1])for(let t=-L.w/2+6;t<L.w/2-4;t+=9){tree(AX+t,AZ+sx*(L.d/2-4),PAD,.9);tree(AX+sx*(L.w/2-4),AZ+t,PAD,.9)}
  for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const fx=AX+a*(L.w/2-14),fz=AZ+c*(L.d/2-14);wI('cyl',fx,PAD+.35,fz,11,.7,11,0xcfc8bc);gbRect('water',fx-3.7,fz-3.7,fx+3.7,fz+3.7,PAD+.62,1);
    wI('cyl',fx,PAD+1.4,fz,1.2,2.8,1.2,0xcfc8bc);wI('glassP',fx,PAD+3.2,fz,1.6,1.4,1.6,0xdff2ff);colCirc(fx,fz,5.6,.8)}
  for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8;lamp(AX+Math.cos(a)*50,AZ+Math.sin(a)*50,-Math.cos(a),-Math.sin(a),PAD,7);bench(AX+Math.cos(a+.2)*48,AZ+Math.sin(a+.2)*48,-a+PI/2)}}
// generic block: raised sidewalk ring with curbs, street trees, lamps, signals, bus stops, then the lot content
function sidewalkRing(b,sw){const y=PAD;gbRect('pave',b.x0,b.z0,b.x1,b.z0+sw,y,1/4);gbRect('pave',b.x0,b.z1-sw,b.x1,b.z1,y,1/4);gbRect('pave',b.x0,b.z0+sw,b.x0+sw,b.z1-sw,y,1/4);gbRect('pave',b.x1-sw,b.z0+sw,b.x1,b.z1-sw,y,1/4);
  gbRect('pave',b.x0+sw,b.z0+sw,b.x1-sw,b.z1-sw,y,1/4);gbBox('conc',b.x0,-.05,b.z0,b.x1,y,b.z1,1/2,4|8|16|32)}
function furnish(b,sw){if(b.org)return;/* organic lots: the curved streets carry their own lamps and trees */const KO=b.ko||[],ok=p=>KO.every(k=>Math.hypot(p[0]-k.x,p[1]-k.z)>9);const E=[[b.x0,b.z0,b.x1,b.z0,0,-1,ZL[b.j].w,segZ[b.j][b.i]],[b.x0,b.z1,b.x1,b.z1,0,1,ZL[b.j2].w,segZ[b.j2][b.i]],[b.x0,b.z0,b.x0,b.z1,-1,0,XL[b.i].w,segX[b.i][b.j]],[b.x1,b.z0,b.x1,b.z1,1,0,XL[b.i2].w,segX[b.i2][b.j]]];
  for(const [x0,z0,x1,z1,nx,nz,rw,seg] of E){if(!seg)continue;const len=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/len,dz=(z1-z0)/len;const at=(t,o)=>[x0+dx*t-nx*o,z0+dz*t-nz*o];
    const bus=rw>=24&&len>70?len*(.35+rnd()*.3):-99;
    for(let t=8;t<len-7;t+=14){if(Math.abs(t-bus)<7)continue;const p=at(t,1.3);if(!ok(p))continue;wI('conc',p[0],PAD+.01,p[1],1.3,.03,1.3,0x4a3a2c);tree(p[0],p[1],PAD,.85+rnd()*.3)}
    for(let t=14+(nx+nz>0?16:0);t<len-8;t+=32){const p=at(t,.55);if(ok(p))lamp(p[0],p[1],nx,nz)}
    if(bus>0){const p=at(bus,1.6),ry=nx?PI/2:0;wI('metal',p[0]+nx*.2,PAD+2.6,p[1]+nz*.2,nx?2.2:6,.12,nx?6:2.2,0x4a5058);wI('glassP',p[0]-nx*.85,PAD+1.4,p[1]-nz*.85,nx?.06:5.6,2.2,nx?5.6:.06,0xbfdbe8);
      for(const o of[-2.8,2.8])wI('metal',p[0]-nx*.85+dx*o,PAD+1.3,p[1]-nz*.85+dz*o,.1,2.6,.1,0x4a5058);{const bx=p[0]-nx*.35,bz=p[1]-nz*.35;brkBegin('small',bx,bz,PAD,.9);bench(bx,bz,nx?(nx>0?-PI/2:PI/2):(nz>0?PI:0));brkEnd()}
      const sp=at(bus+4,.5);brkBegin('pole',sp[0],sp[1],PAD,3.2);wI('cylM',sp[0],PAD+1.4,sp[1],.1,2.8,.1,0x4a5058);wI('conc',sp[0],PAD+2.9,sp[1],nx?.08:.7,.5,nx?.7:.08,0x1f5aa8);brkEnd();const q=[p[0]-nx*.85,p[1]-nz*.85];colBox(q[0]-(nx?.3:3),q[1]-(nz?.3:3),q[0]+(nx?.3:3),q[1]+(nz?.3:3),2.7)}
    if(rnd()<.35){const p=at(rnd()*(len-10)+5,.7);if(ok(p)){brkBegin('small',p[0],p[1],PAD,.8);wI('cylT',p[0],PAD+.4,p[1],.32,.8,.32,0xc8262a);wI('cylT',p[0],PAD+.86,p[1],.22,.14,.22,0xc8262a);brkEnd()}}
    for(const t of[4,len-4]){const p=at(t,.9);if(rnd()<.6&&ok(p)){brkBegin('small',p[0],p[1],PAD,1.05);wI('cylT',p[0],PAD+.5,p[1],.6,1,.6,0x2f4a3a);wI('cylT',p[0],PAD+1.03,p[1],.66,.07,.66,0x26382d);brkEnd()}}
    for(const t of[2.4,len-2.4]){const p=at(t,.35);brkBegin('small',p[0],p[1],PAD,.9);wI('cylT',p[0],PAD+.45,p[1],.2,.9,.2,0x3a3d40);brkEnd()}}
  // traffic signals at corners where two bigger roads meet
  const C=[[b.x0,b.z0,-1,-1,b.i,b.j],[b.x1,b.z0,1,-1,b.i2,b.j],[b.x0,b.z1,-1,1,b.i,b.j2],[b.x1,b.z1,1,1,b.i2,b.j2]];
  for(const [x,z,sx,sz,i,j] of C){if(XL[i].w<16||ZL[j].w<16)continue;const px=x-sx*1,pz=z-sz*1,L=Math.min(ZL[j].w*.55,9);
    brkBegin('pole',px,pz,PAD,7);wI('cylM',px,PAD+3.4,pz,.3,6.8,.3,0x5a5f65);wI('metal',px,PAD+6.6,pz+sz*L/2,.18,.18,L,0x5a5f65);wI('metal',px,PAD+6.2,pz+sz*(L-.6),.46,.46,1.4,0x1d1f22);
    const lit=rnd()<.5;for(let q=0;q<3;q++)for(const fx of[-1,1])wI('emis',px+fx*.24,PAD+6.2,pz+sz*(L-.6)+(q-1)*.42,.02,.28,.28,q===0?(lit?0xff3a2a:0x4a1a16):q===2?(lit?0x1a3a22:0x2aff8a):0x4a3a16);
    wI('metal',px+sx*.3,PAD+3,pz,.32,.7,.32,0x1d1f22);colCirc(px,pz,.35,7);brkEnd()}}

// ---------- new districts ----------
const CONTC=[0xc23b22,0x1f5aa8,0x2a7a3a,0xd8a21a,0x7a7a7a,0xe8641c,0x2b4f7a,0x9a2a22,0xe9e9e6,0x3a8a8a];
function truck(x,z,ry,col,y=PAD){const c=Math.cos(ry),s=Math.sin(ry);wI('conc',x,y+2.25,z,2.5,3.3,11.4,col,ry);wI('conc',x+s*7,y+1.75,z+c*7,2.5,2.8,2.4,0xe9e9e6,ry);
  wI('conc',x+s*7.9,y+2.3,z+c*7.9,2.3,1,.06,0x1a1f26,ry);wI('conc',x+s*.6,y+.45,z+c*.6,2.2,.7,13,0x26282b,ry);
  if(Math.abs(s)>.5){const xa=x-s*5.8,xb=x+s*8.3;colBox(Math.min(xa,xb),z-1.3,Math.max(xa,xb),z+1.3,y+3.9,y-.2)}else{const za=z-c*5.8,zb=z+c*8.3;colBox(x-1.3,Math.min(za,zb),x+1.3,Math.max(za,zb),y+3.9,y-.2)}}
// ---- multi-storey car park: floors on a column grid, a helix ramp tower at one end (each turn meets one floor) ----
function genGarage(b,L){const g=b.gar;if(!g)return genParking(b,L);
  const W=(u,v)=>g.ax?[u,v]:[v,u],RC=(u0,v0,u1,v1)=>{const a=W(u0,v0),c=W(u1,v1);return[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[0],c[0]),Math.max(a[1],c[1])]};
  const BX=(u0,v0,u1,v1,y0,y1,k='conc',f=63)=>{const r=RC(u0,v0,u1,v1);gbBox(k,r[0],y0,r[1],r[2],y1,r[3],1/4,f)},CB=(u0,v0,u1,v1,h,y0,cam)=>{const r=RC(u0,v0,u1,v1);colBox(r[0],r[1],r[2],r[3],h,y0,cam)};
  const I=(k,u,y,v,su,sy,sv,col)=>{const p=W(u,v);wI(k,p[0],y,p[1],g.ax?su:sv,sy,g.ax?sv:su,col)},LN=(u0,v0,u1,v1,y,k='white')=>{const r=RC(u0,v0,u1,v1);gbRect(k,r[0],r[1],r[2],r[3],y)};
  gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);
  const top=g.lev[g.N],acc=[0x2f6fb0,0x3a8a5a,0xd4622a,0x8a3a5a][h01(b.i,b.j,4)*4|0],cr=g.ax?[0,PI]:[PI/2,-PI/2];
  for(let k=0;k<=g.N;k++){const h=g.lev[k];
    if(k>0){BX(g.u0,g.v0,g.u1,g.v1,h-.5,h);CB(g.u0,g.v0,g.u1,g.v1,h,h-.5,true);
      for(const [v0,v1] of[[g.v0-.06,g.v0+.06],[g.v1-.06,g.v1+.06]])I('conc',(g.u0+g.u1)/2,h-.25,(v0+v1)/2,g.u1-g.u0+.1,.5,.14,acc);
      // parapets (an opening at the ramp-tower end)
      const PW=(u0,v0,u1,v1)=>{BX(u0,v0,u1,v1,h,h+1.1);CB(u0,v0,u1,v1,h+1.1,h-.3)};
      PW(g.u0,g.v0,g.u1,g.v0+.25);PW(g.u0,g.v1-.25,g.u1,g.v1);PW(g.u0,g.v0+.25,g.u0+.25,g.v1-.25);PW(g.u1-.25,g.v0+.25,g.u1,g.hv-3.7);PW(g.u1-.25,g.hv+3.7,g.u1,g.v1-.25);
      // bridge to the helix
      const ue=g.hu-g.R-3.3;BX(g.u1,g.hv-3.7,ue,g.hv+3.7,h-.5,h);PW(g.u1,g.hv-3.7,g.hu-g.R-3.3,g.hv-3.45);PW(g.u1,g.hv+3.45,g.hu-g.R-3.3,g.hv+3.7)}
    // stalls along both long sides, an aisle in the middle
    const y=h+.012;for(const [va,vb,sd] of[[g.v0+.3,g.v0+6,1],[g.v1-6,g.v1-.3,-1]]){
      for(let u=g.u0+1.2;u<=g.u1-1.1;u+=2.8)LN(u-.06,va,u+.06,vb,y);LN(g.u0+1.2,sd>0?vb-.08:va,g.u1-1.1,sd>0?vb+.04:va+.12,y,'yel');
      for(let u=g.u0+1.2;u+2.8<=g.u1-1.1;u+=2.8){if(rnd()<.5){const p=W(u+1.4,(va+vb)/2);car(p[0],p[1],sd>0?cr[0]:cr[1],h)}}}
    if(k===g.N)for(const [u,v] of[[g.u0+3,g.v0+3],[g.u1-3,g.v0+3],[g.u0+3,g.v1-3],[g.u1-3,g.v1-3]]){const p=W(u,v);lamp(p[0],p[1],0,0,h,6)}}
  // columns on the grid lines between stall groups
  const nc=Math.max(1,Math.round((g.u1-g.u0)/8.4));for(let q=0;q<=nc;q++){const u=g.u0+.4+(g.u1-g.u0-.8)*q/nc;for(const v of[g.v0+.4,g.v0+6.25,g.v1-6.25,g.v1-.4]){const p=W(u,v);
    wI('conc',p[0],(PAD+top-.5)/2,p[1],.7,top-.5-PAD,.7,0xb8b4ac);colBox(p[0]-.35,p[1]-.35,p[0]+.35,p[1]+.35,top-.5,0)}}
  // stair + lift core at the far end, big P signs on the long faces
  {const p=W(g.u0-2.6,g.v1-3);wI('conc',p[0],(PAD+top+3.4)/2,p[1],5,top+3.4-PAD,5,acc);colBox(p[0]-2.5,p[1]-2.5,p[0]+2.5,p[1]+2.5,top+3.4,0)}
  for(const [v,s] of[[g.v0-.08,-1],[g.v1+.08,1]]){const p=W((g.u0+g.u1)/2,v),n=W(0,s);gbSign('sign',p[0],top+.55,p[1],n[0],n[1],7.6,1.9,SG_P,4,16)}
  // helix ramp: one turn per floor, open parapet, solid core
  const P=[],n=g.N*60;for(let q=0;q<=n;q++){const t=q/n,a=g.th0+t*g.N*2*PI,c=Math.cos(a),s=Math.sin(a),p=W(g.hu+g.R*c,g.hv+g.R*s),l=W(c,s);P.push({x:p[0],z:p[1],h:PAD+t*g.N*g.FH,lx:l[0],lz:l[1],a})}
  gbStrip('asph',P,-3.3,3.3,0,1/8);gbStrip('conc',P,-3.42,3.42,0,1/4,h=>h-.45,true);gbDashed('yel',P,0,.15,3,4,.014);
  const open=a=>{const m=((a-g.th0)%(2*PI)+2*PI)%(2*PI);return m<.27||m>2*PI-.27};let run=[];
  const flush=()=>{if(run.length>1)gbStrip('conc',run,3.3,3.6,1.1,1/4,h=>h-.45);run=[]};
  for(let q=0;q<P.length;q++){const p=P[q];if(open(p.a)){flush();continue}run.push(p);if(q%3===0)addCol({cx:p.x+p.lx*3.45,cz:p.z+p.lz*3.45,r:.5,h:p.h+1.1,y0:p.h-.6})}flush();
  {const p=W(g.hu,g.hv);wI('cyl',p[0],(PAD+top+1.4)/2,p[1],2*(g.RI-.25),top+1.4-PAD,2*(g.RI-.25),0xbdb8ae);colCirc(p[0],p[1],g.RI-.15,top+1.4,0);
   wI('cyl',p[0],top+1.6,p[1],2*(g.RI-.25)+.4,.4,2*(g.RI-.25)+.4,acc)}}
// ---- countryside ----
function greenhouse(x0,z0,x1,z1){const al=x1-x0>z1-z0,len=(al?x1-x0:z1-z0)-2,wd=al?z1-z0:x1-x0,n=Math.max(1,Math.floor(wd/9.5));
  for(let k=0;k<n;k++){const o=(k+.5)*wd/n;const x=al?(x0+x1)/2:x0+o,z=al?z0+o:(z0+z1)/2;
    if(al)wI('cyl',x,0,z,6.8,len,7,0xeef1ee,0,0,PI/2);else wI('cyl',x,0,z,7,len,6.8,0xeef1ee,0,PI/2,0);
    colBox(al?x-len/2:x-3.5,al?z-3.5:z-len/2,al?x+len/2:x+3.5,al?z+3.5:z+len/2,3.4)}}
function genFarm(b,L){const fw=34+rnd()*18,fd=46+rnd()*26,nx=Math.max(1,Math.round(L.w/fw)),nz=Math.max(1,Math.round(L.d/fd)),cw=L.w/nx,cd=L.d/nz;
  for(let a=1;a<nx;a++)gbRect('dirtO',L.x0+a*cw-1,L.z0,L.x0+a*cw+1,L.z1,.012,1/6);
  for(let c=1;c<nz;c++)gbRect('dirtO',L.x0,L.z0+c*cd-1,L.x1,L.z0+c*cd+1,.013,1/6);
  for(let a=0;a<nx;a++)for(let c=0;c<nz;c++){const x0=L.x0+a*cw+1.1,x1=L.x0+(a+1)*cw-1.1,z0=L.z0+c*cd+1.1,z1=L.z0+(c+1)*cd-1.1,r=rnd();if(x1-x0<6||z1-z0<6)continue;
    if(r<.52)gbRect('paddy',x0,z0,x1,z1,.02,1/4);else if(r<.74)gbRect('crop',x0,z0,x1,z1,.02,1/3);
    else if(r<.87){gbRect('dirtO',x0,z0,x1,z1,.02,1/6);for(let q=0;q<6;q++)if(rnd()<.7){const bx=x0+2+rnd()*(x1-x0-4),bz=z0+2+rnd()*(z1-z0-4);wI('cyl',bx,.75,bz,1.5,1.3,1.5,0xf4f4f0,rnd()*3,PI/2,0);colCirc(bx,bz,.8,1.5)}}
    else greenhouse(x0,z0,x1,z1);
    if(rnd()<.3)tree(x0-.2,z0-.2,0,.85+rnd()*.3,true)}
  if(rnd()<.5){const x=L.x0+4,z=L.z0+4;wI('conc',x,1.3,z,3.2,2.6,3.2,0xdcd8cc);wI('roof',x,2.6,z,3.8,1.2,3.8,0x5a7a9a);colBox(x-1.6,z-1.6,x+1.6,z+1.6,2.6)}
  let prev=null;for(let t=10;t<L.w-6;t+=34){const px=L.x0+t,pz=L.z0-1.2;brkBegin('pole',px,pz,0,11);wI('cyl',px,5.5,pz,.32,11,.32,0x8e8a84);colCirc(px,pz,.35,11);brkEnd();if(prev!==null)for(const o of[-.4,.4])wI('metal',(prev+px)/2,10.2,pz+o,px-prev,.035,.035,0x1d1d1f);prev=px}}
function genGreen(b,L){greenhouse(L.x0+2,L.z0+2,L.cx-1.5,L.z1-2);greenhouse(L.cx+1.5,L.z0+2,L.x1-2,L.z1-2);gbRect('dirtO',L.cx-1.5,L.z0+2,L.cx+1.5,L.z1-2,.015,1/6)}
function genSolar(b,L){gbRect('dirtO',L.x0,L.z0,L.x1,L.z1,.015,1/6);
  for(let z=L.z0+5;z<L.z1-4;z+=7)for(let x=L.x0+6;x<L.x1-6;x+=11){wI('metal',x,1.7,z,10.2,.12,3.4,0x1d2c4a,0,-.45,0);wI('metal',x-4,.85,z+.7,.14,1.7,.14,0x8a8e94);wI('metal',x+4,.85,z+.7,.14,1.7,.14,0x8a8e94)}
  for(const [x0,z0,x1,z1] of[[L.x0,L.z0,L.x1,L.z0+.1],[L.x0,L.z1-.1,L.x1,L.z1],[L.x0,L.z0,L.x0+.1,L.z1],[L.x1-.1,L.z0,L.x1,L.z1]]){colBox(x0,z0,x1,z1,2.2);
    const len=Math.max(x1-x0,z1-z0),al=x1-x0>z1-z0;for(let t=0;t<len;t+=3)wI('metal',al?x0+t:x0,1.1,al?z0:z0+t,.08,2.2,.08,0x6a6e72);
    for(let t=0;t<len;t+=40){const l=Math.min(40,len-t);wI('metal',al?x0+t+l/2:x0,2.1,al?z0:z0+t+l/2,al?l:.04,.04,al?.04:l,0x6a6e72)}}}
// ---- industry, logistics, port ----
function genWhs(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const {ax,len,dep,x:cx,z:cz,w,d}=whsBox(L),h=11+rnd()*5,col=[0xc9cfd4,0x9fb4c8,0xd8d2c0,0xb8c2b0,0xe2e4e6][rnd()*5|0];const top=bld('conc',cx,cz,w,d,h,col,{roof:false});
  wI('conc',cx,top+.4,cz,w+.6,.8,d+.6,new THREE.Color(col).multiplyScalar(.85).getHex());
  const n=Math.floor(len/6);for(let k=0;k<n;k++){const t=-len/2+3+k*6,px=ax?cx+t:cx+dep/2+.06,pz=ax?cz+dep/2+.06:cz+t;wI('conc',px,PAD+2.6,pz,ax?4:.12,4,ax?.12:4,0x3a3f46);
    if(rnd()<.35)truck(ax?px:px+7.6,ax?pz+7.6:pz,ax?0:PI/2,CONTC[rnd()*CONTC.length|0])}
  gbSign('sign',ax?cx:cx+dep/2+.1,top-2.2,ax?cz+dep/2+.1:cz,ax?0:1,ax?1:0,10,2.5,SG_LOG,4,16);
  for(let q=0;q<4;q++)if(rnd()<.6)car(ax?L.x0+8+q*3:L.x1-6,ax?L.z1-5:L.z0+8+q*3,ax?0:PI/2,PAD)}
function genTank(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const r=9+rngB(b,47)()*5,gap=r*2+9,nx=Math.max(1,Math.floor((L.w-10)/gap)),nz=Math.max(1,Math.floor((L.d-10)/gap));
  for(let a=0;a<nx;a++)for(let c=0;c<nz;c++){const x=L.x0+5+(a+.5)*(L.w-10)/nx,z=L.z0+5+(c+.5)*(L.d-10)/nz,h=12+rnd()*8;
    wI('cyl',x,PAD+h/2,z,2*r,h,2*r,0xe8e8e4);wI('cyl',x,PAD+h+.5,z,2*r-1.2,1,2*r-1.2,0xc8ccd0);wI('metal',x+r+.5,PAD+h/2,z,.9,h,1.3,0x55595e);colCirc(x,z,r,PAD+h+1);
    if(a<nx-1)wI('cylM',x+(L.w-10)/nx/2,PAD+1.2,z,.55,(L.w-10)/nx-2*r,.55,0x8a8e94,0,0,PI/2)}
  for(const [x0,z0,x1,z1] of[[L.x0+1,L.z0+1,L.x1-1,L.z0+1.5],[L.x0+1,L.z1-1.5,L.x1-1,L.z1-1],[L.x0+1,L.z0+1,L.x0+1.5,L.z1-1],[L.x1-1.5,L.z0+1,L.x1-1,L.z1-1]]){gbBox('conc',x0,PAD,z0,x1,PAD+1.2,z1,1/4);colBox(x0,z0,x1,z1,PAD+1.2)}}
function contYard(x0,z0,x1,z1){for(let x=x0+6.5;x<x1-6;x+=16)for(let z=z0+1.5;z<z1-1.4;z+=2.9){if(rnd()<.12)continue;const n=1+(rnd()*4|0);
    for(let k=0;k<n;k++)wI('conc',x,PAD+1.3+k*2.6,z,12.2,2.58,2.5,CONTC[rnd()*CONTC.length|0]);colBox(x-6.1,z-1.25,x+6.1,z+1.25,PAD+n*2.6)}
  for(let x=x0+20;x<x1-10;x+=80)for(let z=z0+20;z<z1-10;z+=80){wI('cylM',x,PAD+15,z,.6,30,.6,0x8a8e94);wI('metal',x,PAD+30,z,3,1,3,0x55595e);wI('emis',x,PAD+29.4,z,2.6,.1,2.6,0xfff2d6);colCirc(x,z,.5,30)}}
function genCont(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);contYard(L.x0+4,L.z0+4,L.x1-4,L.z1-4)}
function crane(z){const leg=0x2f6fb0,bm=0xe9e9e6,x0=PQX-33,x1=PQX-5,H=42,y=PAD;
  for(const xx of[x0,x1])for(const dz of[-8,8]){wI('metal',xx,y+H/2,z+dz,1.6,H,1.6,leg);colBox(xx-.8,z+dz-.8,xx+.8,z+dz+.8,y+H)}
  for(const dz of[-8,8]){wI('metal',(x0+x1)/2,y+H-1,z+dz,x1-x0+1.6,1.4,1.4,leg);wI('metal',(x0+x1)/2,y+11,z+dz,x1-x0,1,1,leg)}
  for(const xx of[x0,x1])wI('metal',xx,y+H-1,z,1.4,1.4,17.6,leg);
  wI('metal',(x0-16+PQX+48)/2,y+H+1.6,z,PQX+48-(x0-16),2.2,2.6,bm);wI('conc',x0-7,y+H+4.4,z,10,4,7,bm);
  const ax=x1-1,ay=y+H+16;wI('metal',ax,y+H+8.5,z-3,1,15,1,leg);wI('metal',ax,y+H+8.5,z+3,1,15,1,leg);
  for(const [bx,by] of[[PQX+46,y+H+2.6],[x0-14,y+H+2.6]]){const v=new V3(bx-ax,by-ay,0),l=v.length();wIq('metal',new V3((ax+bx)/2,(ay+by)/2,z),new Q4().setFromUnitVectors(new V3(0,1,0),v.normalize()),.18,l,.18,0x222222)}
  wI('metal',PQX+20,y+H+.4,z,4,1.6,4,0x4a4f55);wI('metal',PQX+20,y+H-14,z,.08,28,.08,0x222222);wI('metal',PQX+20,y+H-28.4,z,2.6,.6,12.2,0xe8b62a)}
function genQuay(b,L){const x1=Math.min(L.x1,PQX-.5);if(x1-L.x0<20)return;gbRect('asphO',L.x0,L.z0,x1,L.z1,PAD+.01,1/8);
  for(let z=L.z0;z<L.z1-1;z+=40){const l=Math.min(40,L.z1-z);for(const rx of[PQX-33,PQX-5])wI('metal',rx,PAD+.06,z+l/2,.3,.1,l,0x55595e);gbRect('yel',PQX-1.3,z,PQX-1,z+l,PAD+.013)}
  for(let z=L.z0+6;z<L.z1-4;z+=18){wI('cyl',PQX-.8,PAD+.4,z,.6,.8,.6,0x2a2b2e);colCirc(PQX-.8,z,.35,PAD+.8)}
  if(x1-45-L.x0>30)contYard(L.x0+4,L.z0+4,x1-45,L.z1-4);
  for(let k=0;;k++){const z=PZ0+80+k*150;if(z>PZ1-60)break;if(z<L.z0+15||z>L.z1-15)continue;crane(z)}
  const S=b.ship;if(S){const sx=S.x,sz=S.z,Ln=S.L;wI('conc',sx,-1.4,sz,28,12.6,Ln,0x1f3550);wI('conc',sx,-1.7,sz,28.12,1.2,Ln+.12,0x8a2a22);wI('conc',sx,4.95,sz,27.4,.1,Ln-.6,0x6a6e72);
    colBox(sx-14,sz-Ln/2,sx+14,sz+Ln/2,4.9,-8);const sz2=sz+Ln/2-15;wI('conc',sx,11.9,sz2,22,14,14,0xf2f2ee);wI('conc',sx,14,sz2-7.05,20,1.2,.1,0x1d2530);wI('conc',sx,17.4,sz2-7.05,20,1.2,.1,0x1d2530);
    wI('conc',sx,19.5,sz2,26,1.2,10,0xf2f2ee);colBox(sx-11,sz2-7,sx+11,sz2+7,19,5);wI('cyl',sx,23.5,sz2+4,4,7,4,0xc0392b);
    for(let zz=sz-Ln/2+12;zz<sz2-14;zz+=13){for(let xx=-10.4;xx<=10.5;xx+=2.6){const n=1+(rnd()*3|0);for(let k=0;k<n;k++)wI('conc',sx+xx,6.3+k*2.6,zz,2.5,2.58,12.2,CONTC[rnd()*CONTC.length|0])}colBox(sx-11.7,zz-6.1,sx+11.7,zz+6.1,13,5)}}}
// ---- coast: beach, resort hotels ----
function umbrella(x,z){const y=Math.max(0,groundRaw(x,z)),col=[0xe04a3a,0xf2c230,0x2f6fd0,0x3a8a5a,0xf2f2f2][rnd()*5|0];wI('cylM',x,y+1.2,z,.08,2.4,.08,0xdddddd);wI('cone',x,y+2.5,z,3.2,.8,3.2,col);
  if(rnd()<.6)wI('conc',x+1.5,y+.22,z,.7,.18,1.9,0xf4f4f0)}
function genBeach(b,L){for(let z=L.z0+2;z<L.z1-6;z+=6){const px=coastX(z+3)-92;if(px<L.x0+3||px>L.x1-4)continue;gbRect('tileO',px-3,z,px+3,z+6,.03,1/8);
    if(((z+HALF)/6|0)%5===0)lamp(px+3.4,z+3,-1,0,0,6);else if(rnd()<.2)bench(px-2.4,z+3,PI/2,0)}
  for(let k=0;k<L.d/7;k++){const z=L.z0+rnd()*L.d,x=coastX(z)-100-rnd()*60;if(x<L.x0+2||x>L.x1-2)continue;if(rnd()<.75)pine(x,z,0,.7+rnd()*.3);else tree(x,z,0,.8,true)}
  for(let z=L.z0+5;z<L.z1-4;z+=9)for(let o=-62;o<-30;o+=9){const x=coastX(z)+o+rnd()*2;if(x<L.x0||x>L.x1)continue;if(rnd()<.42)umbrella(x,z)}
  for(let z=L.z0+60;z<L.z1-20;z+=220){const x=coastX(z)-40,y=Math.max(0,groundRaw(x,z));for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])wI('metal',x+a*1,y+1.6,z+c*1,.14,3.2,.14,0xf2f2f2);
    wI('conc',x,y+3.3,z,2.6,.2,2.6,0xd8a21a);wI('conc',x,y+4.1,z,2.4,1.4,2.4,0xe04a3a);wI('roof',x,y+4.8,z,3,1,3,0xf2f2f2);colBox(x-1.2,z-1.2,x+1.2,z+1.2,y+5,y)}}
function genHotel(b,L){const w=Math.min(L.w-14,48),d=Math.min(L.d-14,24),pod=7+rnd()*3;if(w<14||d<10)return genComm(b,L);bld('shop',L.cx,L.cz,Math.min(L.w-6,w+16),Math.min(L.d-6,d+14),pod,PALB[rnd()*PALB.length|0],{roof:false});
  const h=40+rnd()*55,gl=rnd()<.5,col=gl?GLASSC[rnd()*GLASSC.length|0]:[0xf1eee8,0xe6e1d6,0xd8cbb0][rnd()*3|0];const top=bld(gl?'glass':'apt',L.cx,L.cz,w,d,h,col,{y0:PAD+pod,cy0:0,roof:false});
  wI('conc',L.cx,top+1.5,L.cz,w*.6,3,d*.6,new THREE.Color(col).multiplyScalar(.8).getHex());gbSign('sign',L.cx,top-2.2,L.cz-d/2-.08,0,-1,10,2.5,SG_HOTEL,4,16);
  const px=L.cx+w*.25,pz=L.cz+d/2+3.5;if(pz+3<L.z1-3)gbRect('water',px-7,pz-2.5,px+7,pz+2.5,PAD+pod+.06,1);
  for(let t=-L.w/2+5;t<L.w/2-3;t+=9)tree(L.cx+t,L.z1-2.5,PAD,.9)}
function genMart(b,L){gbRect('asphO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/8);const {ax,w,d,x:cx,z:cz}=martBox(L),h=12;bld('shop',cx,cz,w,d,h,0xe9e6df,{roof:false});
  const nx=ax?0:-1,nz=ax?-1:0,fx=cx+nx*(w/2+.1),fz=cz+nz*(d/2+.1);gbSign('sign',fx,PAD+h-2.4,fz,nx,nz,16,4,SG_MART,4,16);wI('conc',fx+nx*1.2,PAD+4.2,fz+nz*1.2,ax?w*.6:2.4,.3,ax?2.4:d*.6,0xe8641c);
  // parking in front
  const P0=ax?{x0:L.x0+3,x1:L.x1-3,z0:L.z0+3,z1:cz-d/2-6}:{x0:L.x0+3,x1:cx-w/2-6,z0:L.z0+3,z1:L.z1-3};
  if(ax){for(let z=P0.z0+3;z<P0.z1-3;z+=13)for(let x=P0.x0+1.5;x<P0.x1-1.5;x+=2.7){gbRect('white',x-.06,z-2.6,x+.06,z+2.6,PAD+.02);if(rnd()<.5&&x+2.7<P0.x1-1.5)car(x+1.35,z,rnd()<.5?0:PI,PAD)}}
  else{for(let x=P0.x0+3;x<P0.x1-3;x+=13)for(let z=P0.z0+1.5;z<P0.z1-1.5;z+=2.7){gbRect('white',x-2.6,z-.06,x+2.6,z+.06,PAD+.02);if(rnd()<.5&&z+2.7<P0.z1-1.5)car(x,z+1.35,rnd()<.5?PI/2:-PI/2,PAD)}}
  for(let x=P0.x0+10;x<P0.x1-6;x+=30)for(let z=P0.z0+10;z<P0.z1-6;z+=30)lamp(x,z,0,0,PAD,8)}
function genLake(b,L){for(let k=0;k<L.w*L.d/260;k++){const x=L.x0+rnd()*L.w,z=L.z0+rnd()*L.d,g=groundRaw(x,z);if(g<.02&&lakeH(x,z)<0)continue;if(rnd()<.85)tree(x,z,0,.8+rnd()*.4,true);else bench(x,z,rnd()*3,0)}}
function genForest(b){for(let k=0;k<b.w*b.d/420;k++){const x=b.x0+rnd()*b.w,z=b.z0+rnd()*b.d;if(hillRaw(x,z)<.01){if(rnd()<.5)pine(x,z,0,.9+rnd()*.3);else tree(x,z,0,.9+rnd()*.3,true)}}}
// ---------- irregular layouts: pure + seeded, so the chunk generators and the map draw the same footprints ----------
function prng(s){let a=s|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rngB=(b,k)=>prng(hseed(b.i*31+7,b.j*17+3,k));
// local (x along the building, z across) -> world, matching the instance rotation about y
const RT=(cx,cz,ry)=>{const c=Math.cos(ry),s=Math.sin(ry);return(lx,lz)=>[cx+lx*c+lz*s,cz-lx*s+lz*c]};
const lotFor=b=>RURAL[b.type]?lotOf(b,2.5):lotOf(b,swOf(b)+1.2);
// shrink a w x d box turned by ry until it fits a W x D slot
function fitRot(w,d,ry,W,D){const c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry)),f=Math.min(1,W/(w*c+d*s),D/(w*s+d*c));return[w*f,d*f]}
const extR=(w,d,ry)=>{const c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry));return[(w*c+d*s)/2,(w*s+d*c)/2]};
// recursive lot splitting: uneven cuts give lots of every size instead of a grid
function bspLots(R,x0,z0,x1,z1,mn,mx,out,dep=0){const w=x1-x0,d=z1-z0;
  if(dep>10||(w<mn*2&&d<mn*2)||(w<=mx&&d<=mx&&R()<.7)){out.push([x0,z0,x1,z1]);return out}
  let sx=w>d*1.2?true:d>w*1.2?false:R()<.5;if(sx&&w<mn*2)sx=false;if(!sx&&d<mn*2)sx=true;const t=.3+R()*.4;
  if(sx){const c=x0+w*t;bspLots(R,x0,z0,c,z1,mn,mx,out,dep+1);bspLots(R,c,z0,x1,z1,mn,mx,out,dep+1)}
  else{const c=z0+d*t;bspLots(R,x0,z0,x1,c,mn,mx,out,dep+1);bspLots(R,x0,c,x1,z1,mn,mx,out,dep+1)}return out}
// oriented boxes overlap test (with a gap)
function obbHit(a,b,gap=0){const ax=[[Math.cos(a.ry),-Math.sin(a.ry)],[Math.sin(a.ry),Math.cos(a.ry)],[Math.cos(b.ry),-Math.sin(b.ry)],[Math.sin(b.ry),Math.cos(b.ry)]],dx=b.x-a.x,dz=b.z-a.z;
  for(const [ux,uz] of ax){const pa=Math.abs(Math.cos(a.ry)*ux-Math.sin(a.ry)*uz)*a.w/2+Math.abs(Math.sin(a.ry)*ux+Math.cos(a.ry)*uz)*a.d/2,
    pb=Math.abs(Math.cos(b.ry)*ux-Math.sin(b.ry)*uz)*b.w/2+Math.abs(Math.sin(b.ry)*ux+Math.cos(b.ry)*uz)*b.d/2;if(Math.abs(dx*ux+dz*uz)>pa+pb+gap)return false}return true}
const cornersOf=q=>{const T=RT(q.x,q.z,q.ry);return[T(-q.w/2,-q.d/2),T(q.w/2,-q.d/2),T(q.w/2,q.d/2),T(-q.w/2,q.d/2)]};
function plDist(P,x,z){let m=1e9;for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1);m=Math.min(m,Math.hypot(x-a.x-dx*t,z-a.z-dz*t))}return m}

// shops / mixed streets: a street wall that steps in and out, odd lot sizes, courtyards, a few turned buildings and L-shapes
function layComm(b,L,hm=1){return b['_lc'+hm]||(b['_lc'+hm]=layComm0(b,L,hm))}
function layComm0(b,L,hm=1){const R=rngB(b,41),B=[],Y=[];
  for(const p of bspLots(R,L.x0,L.z0,L.x1,L.z1,12,30,[])){const [x0,z0,x1,z1]=p,eL=x0-L.x0<.5,eR=L.x1-x1<.5,eT=z0-L.z0<.5,eB=L.z1-z1<.5;
    if(!(eL||eR||eT||eB)||R()<.08){Y.push([x0,z0,x1,z1,R()<.6?'lot':'green']);continue}
    const sb=()=>R()<.6?.3:1+R()*3,gi=()=>R()<.3?.2:1+R()*2.6;
    const ax0=x0+(eL?sb():gi()),ax1=x1-(eR?sb():gi()),az0=z0+(eT?sb():gi()),az1=z1-(eB?sb():gi()),W=ax1-ax0,D=az1-az0;if(W<6||D<6){Y.push([x0,z0,x1,z1,'green']);continue}
    const h=(8+R()*R()*36)*hm,x=(ax0+ax1)/2,z=(az0+az1)/2;
    if(R()<.18){const ry=(R()-.5)*.42,[w,d]=fitRot(W*.97,D*.97,ry,W,D);B.push({x,z,w,d,ry,h,k:'shop'});Y.push([x0,z0,x1,z1,'pave']);continue}
    if(W>15&&D>15&&R()<.3){// L-shape: tall wing on the street, low annex behind it
      const f=.5+R()*.15,g=.45+R()*.25,lo=R()<.5,ah=Math.max(5,h*.4);
      if(eT||eB){const zs=eT?az0:az1,sg=eT?1:-1,zm=zs+sg*D*f/2;B.push({x,z:zm,w:W,d:D*f,ry:0,h,k:'shop'});const aw=W*g,axc=lo?ax0+aw/2:ax1-aw/2,az=zs+sg*(D*f+D*(1-f)/2);B.push({x:axc,z:az,w:aw,d:D*(1-f),ry:0,h:ah,k:'shop'})}
      else{const xs=eL?ax0:ax1,sg=eL?1:-1,xm=xs+sg*W*f/2;B.push({x:xm,z,w:W*f,d:D,ry:0,h,k:'shop'});const ad=D*g,azc=lo?az0+ad/2:az1-ad/2,axx=xs+sg*(W*f+W*(1-f)/2);B.push({x:axx,z:azc,w:W*(1-f),d:ad,ry:0,h:ah,k:'shop'})}
      Y.push([x0,z0,x1,z1,'pave']);continue}
    B.push({x,z,w:W,d:D,ry:0,h,k:'shop'})}
  return{B,Y}}
// detached houses: gardens of different sizes, houses set at slight angles
function layVilla(b,L){return b._lv||(b._lv=layVilla0(b,L))}
function layVilla0(b,L){const R=rngB(b,42),B=[],Y=[];
  for(const p of bspLots(R,L.x0,L.z0,L.x1,L.z1,10,21,[])){const [x0,z0,x1,z1]=p,W=x1-x0,D=z1-z0;
    if(W<8||D<8||R()<.08){Y.push([x0,z0,x1,z1,'tree',null]);continue}
    const ry=R()<.45?(R()-.5)*.7:0,[w,d]=fitRot(W*(.55+R()*.3),D*(.55+R()*.3),ry,W-2,D-2),[ex,ez]=extR(w,d,ry);
    const x=(x0+x1)/2+(R()-.5)*Math.max(0,W-2-2*ex),z=(z0+z1)/2+(R()-.5)*Math.max(0,D-2-2*ez),gable=R()<.35;
    const q={x,z,w,d,ry,h:gable?6.4:(3+(R()*3|0))*3+.6,k:'shop',gable};B.push(q);Y.push([x0,z0,x1,z1,R()<.6?'garden':'pave',q])}
  return{B,Y}}
// country village: houses turned every which way inside walled yards
function layVillage(b,L){return b._lg||(b._lg=layVillage0(b,L))}
function layVillage0(b,L){const R=rngB(b,43),B=[],Y=[];
  for(const p of bspLots(R,L.x0,L.z0,L.x1,L.z1,18,32,[])){const [x0,z0,x1,z1]=p,W=x1-x0,D=z1-z0;if(W<13||D<13||R()<.14){Y.push([x0,z0,x1,z1,'crop',null]);continue}
    const ry=(R()-.5)*.9,[w,d]=fitRot(9+R()*4,7+R()*2,ry,W-6,D-6),[ex,ez]=extR(w,d,ry);
    const q={x:(x0+x1)/2+(R()-.5)*Math.max(0,W-6-2*ex),z:(z0+z1)/2+(R()-.5)*Math.max(0,D-6-2*ez),w,d,ry,h:3.2,k:'conc'};B.push(q);Y.push([x0,z0,x1,z1,'yard',q])}
  return{B,Y}}
// winding lanes through a big block: one to three lanes along its long side, some dead ends with a turning circle, links and cul-de-sacs
function lanePath(b,L){if(b._lane)return b._lane;const R=rngB(b,44),ax=L.w>=L.d,len=ax?b.w:b.d,wid=ax?L.d:L.w,u0=ax?b.x0:b.z0,w0=ax?L.z0:L.x0,nL=clamp(Math.round(wid/150),1,3),out=[],E=[],ends=[];
  const at=(u,v)=>ax?{x:u,z:v,h:PAD}:{x:v,z:u,h:PAD},uv=p=>ax?[p.x,p.z]:[p.z,p.x],lanes=[];
  for(let k=0;k<nL;k++){const vc=w0+wid*(k+.5)/nL+(R()-.5)*Math.max(0,wid/nL-80)*.3,A=Math.max(0,Math.min(wid/nL/2-26,20+R()*42)),f=.8+R()*1.4,ph=R()*PI*2,
      half=nL>1&&R()<.3,fr=R()<.5,ue=half?len*(.55+R()*.2):len,n=Math.max(8,Math.round(ue/6)),P=[];
    for(let q=0;q<=n;q++){const t=q/n,e=Math.min(1,t*ue/14,half?1:(1-t)*ue/14),uu=fr?u0+len-ue*t:u0+ue*t;P.push(at(uu,vc+A*Math.sin(t*PI*f+ph)*Math.sin(t*PI*(half?.5:1))*e))}
    out.push(P);lanes.push(P);ends.push(P[0]);if(half){const Z=P[P.length-1];E.push({x:Z.x,z:Z.z,r:8.5})}else ends.push(P[P.length-1])}
  // links between neighbouring lanes
  for(let k=0;k<nL-1;k++){const A=lanes[k],B=lanes[k+1],ua=A.length*(.3+R()*.4)|0,pa=A[ua],[pu,pv]=uv(pa);let best=null,bd=1e9;for(const p of B){const [qu,qv]=uv(p);const d=Math.abs(qu-pu);if(d<bd&&Math.abs(qu-(ax?b.x0:b.z0))>20&&Math.abs(qu-(ax?b.x1:b.z1))>20){bd=d;best=p}}
    if(best&&bd<40){const [qu,qv]=uv(best),P=[],n=Math.max(4,Math.round(Math.abs(qv-pv)/6));for(let q=0;q<=n;q++){const t=q/n;P.push(at(pu+(qu-pu)*(3*t*t-2*t*t*t)+Math.sin(t*PI)*8*(R()<.5?1:-1)*0,pv+(qv-pv)*t))}out.push(P)}}
  // cul-de-sacs toward the outer edges
  for(let k=0;k<nL;k++)if(R()<.55){const A=lanes[k],S=A[Math.round(A.length*(.3+R()*.4))],[su,sv]=uv(S),sg=nL===1?(sv-w0>w0+wid-sv?-1:1):k===0?-1:k===nL-1?1:0;if(!sg)continue;
    const room=(sg<0?sv-w0:w0+wid-sv)-18;if(room<36)continue;const m=Math.round(Math.min(room,85)/6),Q=[];let u=su,v=sv,dr=(R()-.5)*.5;
    for(let q=0;q<=m;q++){Q.push(at(u,v));dr=clamp(dr+(R()-.5)*.16,-.5,.5);u+=Math.sin(dr)*6;v+=sg*Math.cos(dr)*6}const Z=Q[Q.length-1];out.push(Q);E.push({x:Z.x,z:Z.z,r:8.5})}
  return b._lane={L:out,E,ends}}
function layLane(b,L){return b._ll||(b._ll=layLane0(b,L))}
function layLane0(b,L){const R=rngB(b,45),T=lanePath(b,L),B=[],lines=T.L;
  const clear=(x,z)=>Math.min(...lines.map(P=>plDist(P,x,z)),...T.E.map(e=>Math.hypot(x-e.x,z-e.z)-e.r+3.5));
  const inL=(x,z)=>x>L.x0+1.5&&x<L.x1-1.5&&z>L.z0+1.5&&z<L.z1-1.5;
  for(const P of lines){const Ls=plLen(P),tot=Ls[Ls.length-1];for(const sd of[-1,1]){let s=9+R()*8;
    while(s<tot-8){const p=plAt(P,Ls,s),tx=p.lz,tz=-p.lx,nx=p.lx*sd,nz=p.lz*sd,w=9+R()*5,d=8+R()*4,set=5+R()*4.5,
      q={x:p.x+nx*(set+d/2),z:p.z+nz*(set+d/2),w,d,ry:Math.atan2(-tz,tx),h:0,k:'shop',gable:R()<.55};
      if(cornersOf(q).every(([x,z])=>inL(x,z)&&clear(x,z)>4.4)&&clear(q.x,q.z)>4.4&&!B.some(o=>obbHit(o,q,2.2))){q.h=q.gable?6.4:(2+(R()*2|0))*3+.6;B.push(q);s+=w+3+R()*8}else s+=4}}}
  // houses on the deep parts of the block, turned to their own little drives
  for(let k=0;k<B.length*.5;k++){const x=L.x0+8+R()*(L.w-16),z=L.z0+8+R()*(L.d-16),ry=(R()-.5)*1.2,q={x,z,w:9+R()*4,d:8+R()*3,ry,h:0,k:'shop',gable:R()<.6};
    if(clear(x,z)>18&&cornersOf(q).every(([a,c])=>inL(a,c)&&clear(a,c)>6)&&!B.some(o=>obbHit(o,q,4))){q.h=q.gable?6.4:6.6;B.push(q)}}
  return{T,B}}
// apartment complexes: the whole estate is turned, rows are staggered, some point towers between the slabs
function layApt(b,L){return b._la||(b._la=layApt0(b,L))}
function layApt0(b,L){const R=rngB(b,46),B=[],Y=[],nar=Math.min(L.w,L.d)<110,th=(L.w>=L.d?0:PI/2)+(nar?[0,0,.12,-.12,.2,-.2,0]:[0,0,.2,-.2,.38,-.38,0])[R()*7|0],c=Math.cos(th),s=Math.sin(th);
  const toW=(u,v)=>[L.cx+u*c+v*s,L.cz-u*s+v*c];let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(const [x,z] of[[L.x0,L.z0],[L.x1,L.z0],[L.x0,L.z1],[L.x1,L.z1]]){const dx=x-L.cx,dz=z-L.cz,u=dx*c-dz*s,v=dx*s+dz*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  const inL=(x,z)=>x>L.x0+3&&x<L.x1-3&&z>L.z0+3&&z<L.z1-3,ok=(u,v,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,e])=>{const p=toW(u+a*w/2,v+e*d/2);return inL(p[0],p[1])});
  for(let v=v0+20;v<v1-8;v+=33+R()*7){const vj=v+(R()-.5)*6,row=[];let u=u0+4+R()*16;
    while(u<u1-12){const tw=R()<.16,dep=tw?20+R()*3:13;let len=tw?20+R()*4:38+R()*26,uc=u+len/2;
      if(!tw)while(len>30&&!ok(uc,vj,len,dep)){len-=4;uc=u+len/2}
      if(ok(uc,vj,len,dep)){const fl=tw?22+(R()*10|0):14+(R()*12|0),p=toW(uc,vj);B.push({x:p[0],z:p[1],w:len,d:dep,ry:th,h:fl*2.8+1.2,k:'apt',tw,fl});row.push([uc-len/2,uc+len/2])}
      u+=len+10+R()*16}
    if(row.length){const a=row[0][0],e=row[row.length-1][1],p=toW((a+e)/2,vj-13.75);if(ok((a+e)/2,vj-13.75,e-a,6.5))Y.push({x:p[0],z:p[1],w:e-a,d:6.5,ry:th})}}
  if(!B.length){const ax=L.w>=L.d,len=Math.min((ax?L.w:L.d)-10,60),dep=Math.min(13,(ax?L.d:L.w)-8);if(len>16&&dep>8){const fl=12+(R()*8|0);B.push({x:L.cx,z:L.cz,w:len,d:dep,ry:ax?0:PI/2,h:fl*2.8+1.2,k:'apt',fl})}}
  return{B,Y,th}}

// ---------- turned buildings: rotated colliders, roofs and shop signs ----------
function colRot(cx,cz,w,d,ry,h,y0=0){const c=Math.cos(ry),s=Math.sin(ry);
  if(Math.abs(s)<.01){colBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,h,y0);return}if(Math.abs(c)<.01){colBox(cx-d/2,cz-w/2,cx+d/2,cz+w/2,h,y0);return}
  const nx=Math.max(1,Math.ceil(w/40)),nz=Math.max(1,Math.ceil(d/40)),hx=w/nx/2,hz=d/nz/2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const lx=-w/2+(i+.5)*w/nx,lz=-d/2+(j+.5)*d/nz;addCol({cx:cx+lx*c+lz*s,cz:cz-lx*s+lz*c,hx,hz,c,s,rb:1,h,y0})}}
function roofTopR(cx,cz,w,d,top,col,ry,o={}){const T=RT(cx,cz,ry),dk=new THREE.Color(col).multiplyScalar(.8).getHex();
  if(w>6&&d>6&&!o.noPar){const t=.35,ph=.9;for(const [lx,lz,sx,sz] of[[0,-d/2+t/2,w,t],[0,d/2-t/2,w,t],[-w/2+t/2,0,t,d-2*t],[w/2-t/2,0,t,d-2*t]]){const p=T(lx,lz);wI('conc',p[0],top+ph/2,p[1],sx,ph,sz,dk,ry)}}
  const n=Math.min(5,(w*d/160)|0);for(let k=0;k<n;k++){const p=T((rnd()-.5)*w*.6,(rnd()-.5)*d*.6);wI('conc',p[0],top+.6,p[1],1.6+rnd(),1.2,1.2+rnd(),0xb6babd,ry)}
  if(o.tank&&rnd()<.7){const p=T((rnd()-.5)*w*.4,(rnd()-.5)*d*.4);wI('cyl',p[0],top+1.5,p[1],2.6,3,2.6,[0x2f7a5a,0x3a6fb0,0xd9d4c8,0x5a8a3a][rnd()*4|0])}
  if(o.stair){const p=T((rnd()-.5)*w*.3,(rnd()-.5)*d*.3);wI('conc',p[0],top+1.6,p[1],4,3.2,4.5,dk,ry)}}
function bldR(kind,cx,cz,w,d,h,col,ry,o={}){if(!ry)return bld(kind,cx,cz,w,d,h,col,o);const y0=o.y0??PAD;wI(kind,cx,y0+h/2,cz,w,h,d,col,ry);
  if(!o.nocol)colRot(cx,cz,w,d,ry,y0+h,o.cy0??0);if(o.roof!==false)roofTopR(cx,cz,w,d,y0+h,col,ry,o);return y0+h}
// signs and awnings on the faces that look onto a street edge of the lot
function shopFrontR(cx,cz,w,d,h,ry,lot){const T=RT(cx,cz,ry),c=Math.cos(ry),s=Math.sin(ry);
  for(const [lnx,lnz] of[[0,-1],[0,1],[-1,0],[1,0]]){const nx=lnx*c+lnz*s,nz=-lnx*s+lnz*c,fw=lnx?d:w,fc=T(lnx*w/2,lnz*d/2);
    if(!((nz<-.8&&fc[1]-lot.z0<5)||(nz>.8&&lot.z1-fc[1]<5)||(nx<-.8&&fc[0]-lot.x0<5)||(nx>.8&&lot.x1-fc[0]<5)))continue;
    const rx=-nz,rz=nx,ar=Math.atan2(-rz,rx),n=Math.max(1,Math.floor(fw/7));
    for(let k=0;k<n;k++){const o=(k+.5)/n*fw-fw/2,px=fc[0]+rx*o,pz=fc[1]+rz*o,sw=Math.min(6,fw/n-1);
      wI('conc',px+nx*.6,PAD+3.3,pz+nz*.6,sw,.12,1.2,[0xc8202a,0x1f4fa8,0x1e7a43,0xe8641c,0xd8d2c6,0x2b2b2b][rnd()*6|0],ar);
      gbSign('sign',px+nx*.12,PAD+4.1,pz+nz*.12,nx,nz,sw,sw/4,rnd()*SHOPW.length|0,4,16);
      for(let f=1;f<Math.min(4,(h-5)/3.2);f++)if(rnd()<.55){const sw2=Math.min(4.5,sw*.8);gbSign('sign',px+nx*.12,PAD+4.6+f*3.2,pz+nz*.12,nx,nz,sw2,sw2/4,rnd()*SHOPW.length|0,4,16)}}}}
// a ground rectangle turned by ry (tiles of at most ~32 m)
function gbRectR(k,cx,cz,w,d,ry,y,s=1){const T=RT(cx,cz,ry),nx=Math.max(1,Math.ceil(w/32)),nz=Math.max(1,Math.ceil(d/32));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a0=-w/2+w*i/nx,a1=-w/2+w*(i+1)/nx,b0=-d/2+d*j/nz,b1=-d/2+d*(j+1)/nz,P=[T(a0,b0),T(a1,b0),T(a1,b1),T(a0,b1)];
    gbQuad(k,...P.map(p=>[p[0],y,p[1]]),...P.map(p=>[p[0]*s,p[1]*s]),UP)}}
const PALV=()=>rnd()<.5?BRICK[rnd()*BRICK.length|0]:PALB[rnd()*PALB.length|0],ROOFC=[0x3d4a5a,0x7a3a2a,0x4a5a3a,0x5a5a5e,0x2f5f8a,0xb0563a];
function parkRow(x0,z0,x1,z1,p=.5){const al=x1-x0>=z1-z0;if(al){for(let x=x0+2;x<x1-2;x+=2.8)if(rnd()<p)car(x,(z0+z1)/2,rnd()<.5?0:PI,PAD)}else for(let z=z0+2;z<z1-2;z+=2.8)if(rnd()<p)car((x0+x1)/2,z,rnd()<.5?PI/2:-PI/2,PAD)}

// ---------- generators that use the layouts ----------
function genComm(b,L,hm=1){const {B,Y}=layComm(b,L,hm);
  for(const [x0,z0,x1,z1,t] of Y){if(t==='lot'){gbRect('asphO',x0+.8,z0+.8,x1-.8,z1-.8,PAD+.01,1/8);if(x1-x0>7&&z1-z0>7)parkRow(x0+1,z0+1,x1-1,z1-1,.55)}
    else if(t==='green'){gbRect('grassO',x0+.6,z0+.6,x1-.6,z1-.6,PAD+.01,1/6);if(x1-x0>6&&z1-z0>6)tree((x0+x1)/2,(z0+z1)/2,PAD,.85+rnd()*.3)}}
  for(const q of B){const col=rnd()<.25?BRICK[rnd()*BRICK.length|0]:PALB[rnd()*PALB.length|0],top=bldR('shop',q.x,q.z,q.w,q.d,q.h,col,q.ry,{tank:true,stair:rnd()<.5});
    if(q.h>7)shopFrontR(q.x,q.z,q.w,q.d,q.h,q.ry,L);
    if(!q.ry&&rnd()<.15){const fs=[];if(q.z-q.d/2-L.z0<4)fs.push([0,-1]);if(L.z1-(q.z+q.d/2)<4)fs.push([0,1]);if(q.x-q.w/2-L.x0<4)fs.push([-1,0]);if(L.x1-(q.x+q.w/2)<4)fs.push([1,0]);if(fs.length)billboard(q.x,q.z,top,fs[0])}}}
function genVilla(b,L){const {B,Y}=layVilla(b,L);
  for(const [x0,z0,x1,z1,t,q] of Y){if(t==='tree'){gbRect('grassO',x0+.5,z0+.5,x1-.5,z1-.5,PAD+.01,1/6);tree((x0+x1)/2,(z0+z1)/2,PAD,.9);continue}
    if(t==='garden'){gbRect('grassO',x0+.5,z0+.5,x1-.5,z1-.5,PAD+.01,1/6);
      // a tree in the garden corner farthest from the house
      let best=null,bd=-1;for(const [cx,cz] of[[x0+2,z0+2],[x1-2,z0+2],[x0+2,z1-2],[x1-2,z1-2]]){const dd=Math.hypot(cx-q.x,cz-q.z);if(dd>bd){bd=dd;best=[cx,cz]}}
      if(bd>Math.max(q.w,q.d)*.5+2.5&&rnd()<.7)tree(best[0],best[1],PAD,.7+rnd()*.3)}}
  for(const q of B){const col=PALV();
    if(q.gable){const top=bldR('shop',q.x,q.z,q.w,q.d,q.h,col,q.ry,{roof:false}),ax=q.w>q.d;wI('roof',q.x,top,q.z,(ax?q.d:q.w)+1,3,(ax?q.w:q.d)+1,ROOFC[rnd()*4|0],q.ry+(ax?PI/2:0))}
    else{bldR('shop',q.x,q.z,q.w,q.d,q.h,col,q.ry,{tank:true});if(rnd()<.3)shopFrontR(q.x,q.z,q.w,q.d,q.h,q.ry,L)}}
  // utility poles with wires along the block edges
  for(const [x0,z0,x1,z1] of[[L.x0-3.2,L.z0-3.2,L.x1+3.2,L.z0-3.2],[L.x0-3.2,L.z1+3.2,L.x1+3.2,L.z1+3.2]]){const len=x1-x0;let prev=null;
    for(let t=8;t<len-6;t+=28){const px=x0+t,pz=z0;brkBegin('pole',px,pz,PAD,11);wI('cyl',px,PAD+5.5,pz,.32,11,.32,0x8e8a84);wI('metal',px,PAD+10.3,pz,.12,.12,1.6,0x55595e);if(rnd()<.3)wI('cyl',px,PAD+8.6,pz+.45,.6,1,.6,0x6a6e72);colCirc(px,pz,.35,11);brkEnd();
      if(prev)for(const o of[-.65,0,.65]){const mx=(prev+px)/2;wI('metal',mx,PAD+10.25,pz+o,px-prev,.035,.035,0x1d1d1f)}prev=px}}}
const NUMW=[];// apartment block numbers painted on the end walls
function genApt(b,L){gbRect('grassO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/6);
  for(const [x0,z0,x1,z1] of[[L.x0,L.z0,L.x1,L.z0+.12],[L.x0,L.z1-.12,L.x1,L.z1],[L.x0,L.z0,L.x0+.12,L.z1],[L.x1-.12,L.z0,L.x1,L.z1]])wI('metal',(x0+x1)/2,PAD+.7,(z0+z1)/2,Math.max(.08,x1-x0),1.4,Math.max(.08,z1-z0),0x2f5a3a);
  const {B,Y}=layApt(b,L);let num=rnd()*4|0;
  for(const y of Y){gbRectR('asphO',y.x,y.z,y.w,y.d,y.ry,PAD+.015,1/8);const T=RT(y.x,y.z,y.ry);for(let u=-y.w/2+2;u<y.w/2-2;u+=2.8)if(rnd()<.32){const p=T(u,0);car(p[0],p[1],y.ry+(rnd()<.5?0:PI),PAD)}}
  for(const q of B){const col=[0xf1eee8,0xebe6dc,0xe4e2dc,0xf3efe6][rnd()*4|0],T=RT(q.x,q.z,q.ry),c=Math.cos(q.ry),s=Math.sin(q.ry);
    const top=bldR('apt',q.x,q.z,q.w,q.d,q.h,col,q.ry,{roof:false}),acc=[0x2f6fb0,0xd4622a,0x3a8a5a,0x8a3a5a,0x5a6a7a][rnd()*5|0];
    wI('conc',q.x,top-1.2,q.z,q.w+.2,2.4,q.d+.2,acc,q.ry);wI('conc',q.x,top+1.4,q.z,Math.min(8,q.w*.45),2.8,Math.min(9,q.d*.7),0xdcd8d0,q.ry);
    for(const [lx,lz,sx,sz] of[[-q.w/2+.1,0,.4,q.d],[q.w/2-.1,0,.4,q.d],[0,-q.d/2+.1,q.w,.3],[0,q.d/2-.1,q.w,.3]]){const p=T(lx,lz);wI('conc',p[0],top+.5,p[1],sx,1,sz,0xdcd8d0,q.ry)}
    const cell=(num++)%16;for(const sd of[-1,1]){const p=T(sd*(q.w/2+.06),0);gbSign('num',p[0],top-8,p[1],sd*c,-sd*s,8,4,cell,4,4)}
    if(!q.tw)for(let t=-q.w/2+4;t<q.w/2;t+=9){const p=T(t,10);tree(p[0],p[1],PAD,.8)}}
  if(L.w>40)for(let k=0;k<3;k++)wI('conc',L.x0+8+k*2.5,PAD+.6,L.z1-6,1.6,1.2,1.6,[0xe04a3a,0xf2c230,0x2f6fd0][k])}
function genVillage(b,L){const {B,Y}=layVillage(b,L);
  for(const [x0,z0,x1,z1,t,q] of Y){if(t==='crop'){gbRect('crop',x0+2,z0+2,x1-2,z1-2,.02,1/3);tree((x0+x1)/2,(z0+z1)/2,0,.9,true);continue}
    const wx0=x0+1.2,wx1=x1-1.2,wz0=z0+1.2,wz1=z1-1.2,wc=0xa8a296,gs=rnd()*4|0,gm=(gs<2?(wx0+wx1):(wz0+wz1))/2;
    // stone yard wall with a gate gap on one side
    const walls=[[wx0,wz0,wx1,wz0+.35,0],[wx0,wz1-.35,wx1,wz1,1],[wx0,wz0,wx0+.35,wz1,2],[wx1-.35,wz0,wx1,wz1,3]];
    for(const [a0,c0,a1,c1,sd] of walls){const parts=sd===gs?(sd<2?[[a0,c0,gm-2,c1],[gm+2,c0,a1,c1]]:[[a0,c0,a1,gm-2],[a0,gm+2,a1,c1]]):[[a0,c0,a1,c1]];
      for(const [p0,q0,p1,q1] of parts)if(p1-p0>.3&&q1-q0>.3){wI('conc',(p0+p1)/2,.55,(q0+q1)/2,p1-p0,1.1,q1-q0,wc);colBox(p0,q0,p1,q1,1.1)}}
    const T=RT(q.x,q.z,q.ry),ax=q.w>q.d;wI('conc',q.x,1.6,q.z,q.w,3.2,q.d,[0xf2efe6,0xe8e2d4,0xd9d2c2,0xece6da][rnd()*4|0],q.ry);colRot(q.x,q.z,q.w,q.d,q.ry,3.2);
    wI('roof',q.x,3.2,q.z,(ax?q.d:q.w)+1.6,2.3,(ax?q.w:q.d)+1.6,[0x2f5f8a,0xb0563a,0x3a6a4a,0x6a6e72,0x8a3a2a][rnd()*5|0],q.ry+(ax?PI/2:0));
    {const p=T(0,q.d/2+1);wI('conc',p[0],.5,p[1],q.w*.7,.3,2,0x9a948a,q.ry)}// maru (porch step)
    // jangdokdae: soy-sauce jars on a stone platform, in the yard corner away from the house
    {let best=null,bd=-1;for(const c of[[wx0+3,wz0+3],[wx1-3,wz0+3],[wx0+3,wz1-3],[wx1-3,wz1-3]]){const dd=Math.hypot(c[0]-q.x,c[1]-q.z);if(dd>bd){bd=dd;best=c}}
      if(bd>Math.max(q.w,q.d)*.5+2.5){const [jx,jz]=best;wI('conc',jx,.2,jz,3.4,.4,2.4,0xb8b2a6);for(let k=0;k<5;k++)wI('cyl',jx-1.2+(k%3)*1.2,.75,jz-.5+(k>2?1:0),.8+(k%2)*.2,.75,.8+(k%2)*.2,0x5a3422)}}
    if(rnd()<.4){const gx=gs<2?gm:(gs===2?wx0+3:wx1-3),gz=gs<2?(gs===0?wz0+3:wz1-3):gm;if(Math.hypot(gx-q.x,gz-q.z)>Math.max(q.w,q.d)*.5+3)car(gx,gz,gs<2?0:PI/2,0)}
    if(rnd()<.6)tree(wx0+2,wz0+2,0,.8+rnd()*.3,true)}}
function genLane(b,L){const {T,B}=layLane(b,L);gbRect('grassO',L.x0,L.z0,L.x1,L.z1,PAD+.01,1/6);
  for(const P of T.L){gbStrip('asphO',P,-3.5,3.5,.02,1/8);gbLine('white',P,-3.05,.14,.03);gbLine('white',P,3.05,.14,.03);
    const Ls=plLen(P),tot=Ls[Ls.length-1];for(let s=14;s<tot-8;s+=34){const p=plAt(P,Ls,s),x=p.x+p.lx*4.4,z=p.z+p.lz*4.4;if(x<L.x0||x>L.x1||z<L.z0||z>L.z1)continue;
      brkBegin('pole',x,z,PAD,7);wI('cylM',x,PAD+3.5,z,.18,7,.18,0x5d6268);wI('emis',x,PAD+7.05,z,.55,.14,.55,0xfff2c8);colCirc(x,z,.25,7);brkEnd()}
    for(let s=20;s<tot-10;s+=11)if(rnd()<.16){const p=plAt(P,Ls,s),sd=rnd()<.5?1:-1,x=p.x+p.lx*sd*2.1,z=p.z+p.lz*sd*2.1;if(B.every(q=>Math.hypot(q.x-x,q.z-z)>Math.max(q.w,q.d)*.5+3))car(x,z,Math.atan2(p.lz,-p.lx),PAD+.02)}}
  for(const E of T.E){const n=20;for(let k=0;k<n;k++){const a0=k/n*PI*2,a1=(k+1)/n*PI*2;gbTri('asphO',[E.x,PAD+.02,E.z],[E.x+Math.cos(a0)*E.r,PAD+.02,E.z+Math.sin(a0)*E.r],[E.x+Math.cos(a1)*E.r,PAD+.02,E.z+Math.sin(a1)*E.r],[E.x/8,E.z/8],[(E.x+Math.cos(a0)*E.r)/8,(E.z+Math.sin(a0)*E.r)/8],[(E.x+Math.cos(a1)*E.r)/8,(E.z+Math.sin(a1)*E.r)/8],UP)}}
  for(const q of B){const col=PALV();
    if(q.gable){const top=bldR('shop',q.x,q.z,q.w,q.d,q.h,col,q.ry,{roof:false}),ax=q.w>q.d;wI('roof',q.x,top,q.z,(ax?q.d:q.w)+1.2,3,(ax?q.w:q.d)+1.2,ROOFC[rnd()*ROOFC.length|0],q.ry+(ax?PI/2:0))}
    else bldR('shop',q.x,q.z,q.w,q.d,q.h,col,q.ry,{tank:rnd()<.5})}
  // garden trees, kept off the lane and the houses
  const lines=T.L;for(let k=0;k<L.w*L.d/260;k++){const x=L.x0+2+rnd()*(L.w-4),z=L.z0+2+rnd()*(L.d-4);
    if(Math.min(...lines.map(P=>plDist(P,x,z)))<6.5||T.E.some(e=>Math.hypot(x-e.x,z-e.z)<e.r+3))continue;
    if(B.some(q=>obbHit(q,{x,z,w:1,d:1,ry:0},2.2)))continue;tree(x,z,PAD,.75+rnd()*.35)}}

function genBlock(b){const t=b.type;if(t==='forest')return genForest(b);if(t==='river'||t==='merged'||t==='sea')return;
  if(RURAL[t]){const L=lotOf(b,2.5);if(L.w>6&&L.d>6)({farm:genFarm,village:genVillage,green:genGreen,solar:genSolar,beach:genBeach,lake:genLake})[t](b,L);return}
  if(t==='lane')b.ko=lanePath(b,lotFor(b)).ends;
  const sw=t==='plaza'?3:Math.min(5.5,Math.max(4,b.w*.06)),bb=t==='quay'?Object.assign({},b,{x1:PQX,w:PQX-b.x0,cx:(b.x0+PQX)/2}):b;sidewalkRing(bb,sw);if(t!=='plaza')furnish(bb,sw);
  const L=lotOf(bb,sw+1.2);if(L.w<8||L.d<8)return;
  ({plaza:genPlaza,down:genDown,comm:genComm,apt:genApt,villa:genVilla,park:genPark,school:genSchool,parking:genParking,gas:genGas,ind:genInd,cons:genCons,
    garage:genGarage,lane:genLane,whs:genWhs,tank:genTank,cont:genCont,quay:genQuay,hotel:genHotel,mart:genMart})[t](b,L)}


