// ---------- cabins of the vehicles: Slabshot and the mass-production cars (modelled in Blender, tools/mech-blender/build_cabin.py) ----------
// two meshes per vehicle: everything solid (tones and baked light like the robots' mechanics) and everything that glows (screens, thin light lines).
// The five cars share the seats, yoke and console (placed by CABIN_FIT); dash, doors and floor are fitted to each body. Shown in car mode only.
const CABIN_G={};
function cabinGeo(type){if(CABIN_G[type])return CABIN_G[type];if(type==='mixer')return CABIN_G[type]=mechGeo('i_m',false);
  const L=[];let nv=0,nf=0,nl=0;for(const [k,mir,x,y,z] of CABIN_FIT[type]){const g=mechGeo('i_'+k,!!mir),m=g.userData.mech;L.push([g,x,y,z]);nv+=g.attributes.position.count;nf+=m[0];nl+=m[1]}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=nv<65536?new Uint16Array(nf+nl):new Uint32Array(nf+nl);let v=0,a=0,b=nf;
  for(const [g,x,y,z] of L){const p=g.attributes.position.array,n=p.length/3,ix=g.index.array,[f,l]=g.userData.mech;for(let i=0;i<n;i++){const o=i*3,q=(v+i)*3;P[q]=p[o]+x;P[q+1]=p[o+1]+y;P[q+2]=p[o+2]+z}
    N.set(g.attributes.normal.array,v*3);U.set(g.attributes.uv.array,v*2);for(let i=0;i<f;i++)I[a++]=ix[i]+v;for(let i=0;i<l;i++)I[b++]=ix[f+i]+v;v+=n}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));
  g.computeBoundingSphere();g.userData.mech=[nf,nl];g.setDrawRange(nf,nl);return CABIN_G[type]=g}
// picture of the displays (2048 x 512): light colours, the cars' door-to-door display, Slabshot's four dash displays, small pads
let CABIN_UI=null;
function cabinUI(){if(CABIN_UI||!HAS_DOM)return CABIN_UI;const c=document.createElement('canvas');c.width=2048;c.height=512;const x=c.getContext('2d'),F='600 ',T=(s,X,Y,z,col,al)=>{x.font=F+z+'px "Noto Sans KR",system-ui,sans-serif';x.textAlign=al||'left';x.fillStyle=col;x.fillText(s,X,Y)};
  const box=(X,Y,W,H,r,f)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath();if(f){x.fillStyle=f;x.fill()}else x.stroke()};
  const arc=(X,Y,r,a,b,w,col)=>{x.beginPath();x.arc(X,Y,r,a,b);x.lineWidth=w;x.strokeStyle=col;x.stroke()},ln=(p,w,col)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.lineWidth=w;x.strokeStyle=col;x.lineJoin='round';x.stroke()};
  const bg=(X,Y,W,H,a,b)=>{const g=x.createLinearGradient(X,0,X+W,0);g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,a);x.fillStyle=g;x.fillRect(X,Y,W,H)};
  x.fillStyle='#05070b';x.fillRect(0,0,2048,512);['#58bfe6','#c9d6e2','#8f6bea','#e0963a','#1c4458','#05070b'].forEach((k,i)=>{x.fillStyle=k;x.fillRect(i*32,0,32,32)});
  // a top view of the road with the car on it, a map with a route, a level wave: shared by both designs
  const road=(X,Y,W,H,A,B)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();const m=X+W/2;for(const s of[-1,1]){ln([[m+s*W*.05,Y+H*.16],[m+s*W*.34,Y+H]],3,A);ln([[m+s*W*.12,Y+H*.16],[m+s*W*.8,Y+H]],2,'rgba(150,180,200,.35)')}
      const g=x.createLinearGradient(0,Y,0,Y+H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,B);x.fillStyle=g;x.beginPath();x.moveTo(m-W*.04,Y+H*.16);x.lineTo(m+W*.04,Y+H*.16);x.lineTo(m+W*.2,Y+H);x.lineTo(m-W*.2,Y+H);x.fill();box(m-W*.055,Y+H*.6,W*.11,H*.28,8,'#dfe8ef');box(m-W*.04,Y+H*.66,W*.08,H*.1,4,'#27313b');x.restore()};
  const map=(X,Y,W,H,A)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle='#0b1219';x.fillRect(X,Y,W,H);x.fillStyle='#121d28';for(let i=0;i<9;i++)for(let j=0;j<4;j++)if((i*7+j*5)%4)box(X+8+i*W/9,Y+8+j*H/4,W/9-14,H/4-14,5,'#142230');
      ln([[X+W*.06,Y+H*.92],[X+W*.23,Y+H*.76],[X+W*.23,Y+H*.5],[X+W*.56,Y+H*.5],[X+W*.56,Y+H*.24],[X+W*.93,Y+H*.24]],7,A);x.fillStyle='#fff';x.beginPath();x.arc(X+W*.23,Y+H*.62,8,0,7);x.fill();x.restore()};
  const wave=(X,Y,W,H,A)=>{for(let i=0;i<W/9;i++){const h=H*(.18+.82*Math.abs(Math.sin(i*.55)*Math.cos(i*.21)));x.fillStyle=A;x.globalAlpha=.35+.65*h/H;x.fillRect(X+i*9,Y+(H-h)/2,5,h)}x.globalAlpha=1};
  // door-to-door display (0..2048, 32..224)
  {const Y=32,A='#69cdf2',D='#8ea6b6';bg(0,Y,2048,192,'#070a0f','#0b131b');arc(150,Y+100,70,PI*.8,PI*2.2,7,'#1a2c38');arc(150,Y+100,70,PI*.8,PI*1.62,7,A);T('128',150,Y+120,54,'#f2f7fa','center');T('km/h',150,Y+150,20,D,'center');
    road(290,Y+10,330,172,A,'rgba(70,170,215,.35)');T('AUTO',660,Y+66,30,A);T('차간 거리',660,Y+104,20,D);for(let i=0;i<4;i++)box(660+i*34,Y+122,26,12,5,i<3?A:'#1a2c38');
    map(860,Y+16,500,160,A);T('1.2 km',1390,Y+66,34,'#f2f7fa');T('중앙광장',1390,Y+100,22,D);ln([[1390,Y+140],[1530,Y+140]],6,'#1a2c38');ln([[1390,Y+140],[1476,Y+140]],6,A);
    arc(1640,Y+96,58,-PI/2,PI*1.5,8,'#1a2c38');arc(1640,Y+96,58,-PI/2,PI*1.06,8,'#7fe0b0');T('78',1640,Y+110,40,'#f2f7fa','center');wave(1740,Y+56,260,70,A);T('21.5°',1740,Y+164,24,'#dfe8ef');T('실내',1820,Y+164,20,D)}
  // Slabshot: driver display, centre display, side camera, passenger display (224..400)
  {const Y=224,A='#a98af5',B='#e8a24a',D='#9a92ad';for(const [X,W] of[[0,640],[640,640],[1280,320],[1600,448]])bg(X,Y,W,176,'#08070d','#110e1a');
    arc(130,Y+94,66,PI*.8,PI*2.2,8,'#2a2340');arc(130,Y+94,66,PI*.8,PI*1.5,8,A);T('62',130,Y+112,50,'#f4f1fa','center');T('km/h',130,Y+140,18,D,'center');road(230,Y+8,220,160,A,'rgba(150,110,240,.32)');arc(540,Y+94,58,PI*.8,PI*2.2,8,'#2a2340');arc(540,Y+94,58,PI*.8,PI*1.9,8,B);T('1.9',540,Y+110,40,'#f4f1fa','center');T('x100 rpm',540,Y+138,16,D,'center');
    map(656,Y+14,320,148,A);T('드럼',1006,Y+44,24,D);T('12 rpm',1006,Y+82,36,'#f4f1fa');arc(1200,Y+80,46,0,7,8,'#2a2340');arc(1200,Y+80,46,-PI/2,PI*.7,8,B);T('82%',1200,Y+90,26,'#f4f1fa','center');wave(1006,Y+108,150,44,A);
    {x.fillStyle='#1b2430';x.fillRect(1292,Y+12,296,152);x.fillStyle='#39434e';x.beginPath();x.moveTo(1292,Y+164);x.lineTo(1400,Y+70);x.lineTo(1500,Y+70);x.lineTo(1588,Y+164);x.fill();ln([[1330,Y+164],[1424,Y+72]],4,B);ln([[1550,Y+164],[1476,Y+72]],4,B);x.fillStyle='#6f7c8a';x.fillRect(1292,Y+12,296,58);x.fillStyle='#4a2f86';x.fillRect(1540,Y+12,48,152)}
    T('공조',1630,Y+44,22,D);T('21°',1630,Y+92,50,'#f4f1fa');wave(1630,Y+112,170,40,A);for(let i=0;i<4;i++)box(1830+(i%2)*104,Y+20+(i>>1)*72,92,60,12,i===1?A:'#1f1a30')}
  // small pads (400..512): yoke, console, Slabshot's yoke and tower, overhead strip
  {const Y=400;const pad=(X,A,B)=>{x.fillStyle='#07090e';x.fillRect(X,Y,176,112);arc(X+88,Y+56,34,0,7,4,B);arc(X+88,Y+56,34,-PI*.75,-PI*.1,5,A);x.fillStyle=A;x.beginPath();x.moveTo(X+88,Y+40);x.lineTo(X+102,Y+68);x.lineTo(X+88,Y+61);x.lineTo(X+74,Y+68);x.fill()},key=(X,A,B)=>{x.fillStyle='#07090e';x.fillRect(X,Y,176,112);for(let i=0;i<6;i++)box(X+12+(i%3)*52,Y+10+(i>>1>1||i>2?50:0),46,42,9,i===1?A:B)};
    pad(0,'#69cdf2','#1a2c38');key(176,'#4fa9cc','#142029');pad(352,'#a98af5','#2a2340');key(528,'#8468cf','#1f1a30');bg(704,Y,704,112,'#08070d','#110e1a');for(let i=0;i<5;i++)box(724+i*76,Y+26,62,60,12,i===2?'#e8a24a':'#1f1a30');wave(1130,Y+34,250,44,'#a98af5')}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return CABIN_UI=t}
let CABIN_LM=null;
// type: g1..g5 or mixer; h: the group it rides in; x, y, z: car space origin in that group
function cabinIn(type,h,x,y,z){const g=cabinGeo(type),e=mechGeo(type==='mixer'?'j_m':'j_'+type,false);if(!g||!e)return;
  const mt=mechMat(0xffffff,1.3);mt.color.setScalar(type==='mixer'?1.75:1.3);/* bright enough to read through the dark glass in the shade */
  const m=new THREE.Mesh(g,mt);m.receiveShadow=true;m.onBeforeRender=MECH_ON;m.onAfterRender=MECH_OFF;m.userData.mech=1;
  if(!CABIN_LM)CABIN_LM=new THREE.MeshBasicMaterial({map:cabinUI(),toneMapped:false});const l=new THREE.Mesh(e,CABIN_LM);l.onBeforeRender=MECH_ON;l.onAfterRender=MECH_OFF;l.userData.mech=1;
  for(const o of[m,l]){o.position.set(x,y,z);o.castShadow=false;o.userData.hard=o.userData.keep=o.userData.cabin=1;if(type==='g2')o.scale.z=.99;/* clear of the hatch lining */h.add(o)}}
