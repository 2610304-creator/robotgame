// ---------- layout / fullscreen ----------
let portrait=false;
function layout(){const rp=!FROT.on?innerHeight>innerWidth:innerWidth>innerHeight,want=rp;
  if(want!==FROT.on){FROT.on=want;document.documentElement.classList.toggle('frot',want)}document.documentElement.classList.toggle('short',innerHeight<=380);
  portrait=false;renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();$('rot').classList.add('hide')}
addEventListener('resize',layout);layout();new MutationObserver(layout).observe(document.body,{attributes:true,attributeFilter:['class']});
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
// fullscreen is only offered where the page may use it (an embedding frame without allow=fullscreen refuses it)
const canFs=!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)&&(document.fullscreenEnabled!==false||document.webkitFullscreenEnabled===true);
const lockLand=()=>{try{const o=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(o&&o.catch)o.catch(()=>{})}catch(_){}};
function goFull(){if(fsEl()){lockLand();return}const el=document.documentElement,f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return;
  try{const r=f.call(el);const lk=()=>{try{const o=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(o&&o.catch)o.catch(()=>{})}catch(_){}};if(r&&r.then)r.then(lk).catch(()=>{});else lk()}catch(_){}}
function fsState(){document.body.classList.toggle('isfs',!!fsEl());document.body.classList.toggle('nofs',!canFs);setTimeout(layout,150)}
document.addEventListener('fullscreenchange',fsState);document.addEventListener('webkitfullscreenchange',fsState);fsState();
let fsTry=0;['pointerup','click','keydown'].forEach(t=>document.addEventListener(t,()=>{if(fsEl()||!canFs||fsTry>=4)return;fsTry++;goFull()},true));
$('fs').addEventListener('pointerdown',e=>{e.stopPropagation();goFull()});
let pick='speed';
/*pick handled by menu*/
let OPP='random',oppNow=null;
const _lA=new V3(),_lB=new V3(),_lD=new V3(),_lQ=new Q4(),_lZ=new V3(0,0,1),_lM=new THREE.Matrix4(),_lS=new V3(),_lP=new V3(),_lQ2=new Q4();
function linkUpd(H,K){const vis=K>.02;for(const L of H.LINK){L.grp.visible=vis&&!L.part.lost;if(!vis)continue;
  _lM.multiplyMatrices(invR,L.bone.matrixWorld);_lA.copy(L.a).applyMatrix4(_lM);_lM.decompose(_lP,_lQ2,_lS);L.pa.matrix.compose(_lA,_lQ2,_lS.set(1,1,1));
  _lB.copy(L.b).applyMatrix4(L.part.g.matrix);L.part.g.matrix.decompose(_lP,_lQ2,_lS);L.pb.matrix.compose(_lB,_lQ2,_lS.set(1,1,1));
  _lD.subVectors(_lB,_lA);const len=Math.max(.02,_lD.length());_lD.multiplyScalar(1/len);_lQ.setFromUnitVectors(_lZ,_lD);
  L.sl.matrix.compose(_lP.copy(_lA).addScaledVector(_lD,len*.3),_lQ,_lS.set(1,1,len*.6));
  L.rd.matrix.compose(_lP.copy(_lB).addScaledVector(_lD,-len*.3),_lQ,_lS.set(1,1,len*.6));
  for(const m of[L.pa,L.pb,L.sl,L.rd])m.matrixWorldNeedsUpdate=true}}
for(const k of['g1','g2','g3','g4','g5']){const F=ALL[k];if(!F)continue;const P=F.P,H=F.H,sv=[P.K,P.mode,P.state];
  P.K=1;P.mode='robot';for(let i=0;i<45;i++){pose(F,.02);applyHero(F,.02)}H.root.updateMatrixWorld(true);const inv=H.root.matrixWorld.clone().invert();
  const mMetal=new THREE.MeshStandardMaterial({color:0x3d434c,metalness:.7,roughness:.42}),mRod=new THREE.MeshStandardMaterial({color:0xc4cad2,metalness:.9,roughness:.2});
  const box=(w,h,d,mat,z)=>{const g=new THREE.BoxGeometry(w,h,d);if(z&&g.translate)g.translate(0,0,0);const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.matrixAutoUpdate=false;return m};
  const bb=(root,stop)=>{const mn=new V3(1e9,1e9,1e9),mx=new V3(-1e9,-1e9,-1e9),v=new V3(),ex=v=>{mn.x=Math.min(mn.x,v.x);mn.y=Math.min(mn.y,v.y);mn.z=Math.min(mn.z,v.z);mx.x=Math.max(mx.x,v.x);mx.y=Math.max(mx.y,v.y);mx.z=Math.max(mx.z,v.z)};root.traverse(o=>{if(!o.isMesh)return;for(let q=o;q&&q!==root;q=q.parent)if(stop&&q===stop)return;
    const M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),g=o.geometry,A=g.attributes&&g.attributes.position;
    if(A&&A.array){for(let i=0;i<A.count;i++){v.set(A.array[i*3],A.array[i*3+1],A.array[i*3+2]).applyMatrix4(M);ex(v)}}else if(g.tris)for(const t of g.tris)for(const q of t){v.set(q[0],q[1],q[2]).applyMatrix4(M);ex(v)}});return{mn,mx}};
  H.LINK=[];
  for(const sd of[1,-1]){const th=H.bn.th[sd],part=H.parts.find(p=>p.bone===th&&!p.rig&&!p.skip);if(!part)continue;
    const pb=bb(part.g),tb=bb(th,H.bn.kn[sd]);if(pb.mn.x>pb.mx.x||tb.mn.x>tb.mx.x)continue;
    const TBw=new THREE.Matrix4().multiplyMatrices(inv,th.matrixWorld),bx=TBw.elements[12],inX=(pb.mn.x+pb.mx.x)/2,thX=bx+sd*.08;
    const y0=Math.max(pb.mn.y,tb.mn.y),y1=Math.min(pb.mx.y,tb.mx.y),zc=clamp((pb.mn.z+pb.mx.z)/2,tb.mn.z+.05,tb.mx.z-.05);
    const TB=new THREE.Matrix4().multiplyMatrices(inv,th.matrixWorld).invert(),PB=part.g.matrix.clone().invert();
    for(const f of[.28,.72]){const y=y1>y0?y0+(y1-y0)*f:(pb.mn.y+pb.mx.y)/2,grp=new THREE.Group();H.root.add(grp);
      const L={bone:th,part,grp,a:new V3(thX,y,zc).applyMatrix4(TB),b:new V3(inX,y,zc).applyMatrix4(PB),
        pa:box(.16,.16,.16,mMetal),pb:box(.05,.13,.13,mMetal),sl:box(.09,.09,1,mMetal),rd:box(.05,.05,1,mRod)};
      for(const m of[L.pa,L.pb,L.sl,L.rd])grp.add(m);H.LINK.push(L)}}
  // rear lower-leg panel: tilted about its top edge so its bottom sits right against the back of the heel
  for(const sd of[1,-1]){const kn=H.bn.kn[sd];let best=null,bz=1e9;for(const p of H.parts){if(p.bone!==kn||p.rig||p.skip||!p.pR)continue;const b=bb(p.g);if(b.mn.z<bz){bz=b.mn.z;best=p}}if(!best)continue;
    const ft=bb(H.bn.ft[sd]);if(ft.mn.z>ft.mx.z)continue;const vs=[],v=new V3();best.g.traverse(o=>{if(!o.isMesh)return;const M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),g=o.geometry,A=g.attributes&&g.attributes.position;
      if(A&&A.array){for(let i=0;i<A.count;i++)vs.push(v.set(A.array[i*3],A.array[i*3+1],A.array[i*3+2]).applyMatrix4(M).clone())}else if(g.tris)for(const t of g.tris)for(const q of t)vs.push(v.set(q[0],q[1],q[2]).applyMatrix4(M).clone())});
    let y0=1e9,y1=-1e9;for(const w of vs){y0=Math.min(y0,w.y);y1=Math.max(y1,w.y)}let zt=1e9,zb=1e9,xc=0;for(const w of vs){if(w.y>y1-.12)zt=Math.min(zt,w.z);if(w.y<y0+.12)zb=Math.min(zb,w.z);xc+=w.x/vs.length}
    const tgt=ft.mn.z-.015,dy=y0-y1,dz=zb-zt;if(zb>=tgt-.005)continue;let th=0,er=1e9;for(let a=-.9;a<=.9;a+=.002){const z=dy*Math.sin(a)+dz*Math.cos(a);const e2=Math.abs(zt+z-tgt);if(e2<er){er=e2;th=a}}
    const piv=new V3(xc,y1,zt),T=new THREE.Matrix4().makeTranslation(piv.x,piv.y,piv.z).multiply(new THREE.Matrix4().makeRotationAxis(new V3(1,0,0),th)).multiply(new THREE.Matrix4().makeTranslation(-piv.x,-piv.y,-piv.z));
    const B=new THREE.Matrix4().multiplyMatrices(inv,kn.matrixWorld),off=new THREE.Matrix4().compose(best.pR,best.qR,best.sR),n=B.clone().invert().multiply(T).multiply(B).multiply(off),np=new V3(),nq=new Q4(),ns=new V3();n.decompose(np,nq,ns);best.pR=np;best.qR=nq}
  P.K=sv[0];P.mode=sv[1];P.state=sv[2];for(let i=0;i<3;i++){pose(F,.02);applyHero(F,.02)}}
{const area=new Map();for(const k in ALL)ALL[k].H.root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const g=o.geometry,P=g.attributes&&g.attributes.position;if(!P||!P.array)return;
  const a=P.array,ix=g.index?(g.index.array||g.index):null,n=ix?ix.length:P.count;let sm=0;for(let q=0;q+2<n;q+=3){const A=(ix?ix[q]:q)*3,B=(ix?ix[q+1]:q+1)*3,C=(ix?ix[q+2]:q+2)*3,ux=a[B]-a[A],uy=a[B+1]-a[A+1],uz=a[B+2]-a[A+2],vx=a[C]-a[A],vy=a[C+1]-a[A+1],vz=a[C+2]-a[A+2];sm+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2}
  area.set(o.material,(area.get(o.material)||0)+sm)});
 [...area].sort((x,y)=>y[1]-x[1]).forEach(([m],r)=>{m.polygonOffset=true;m.polygonOffsetFactor=-.04*r;m.polygonOffsetUnits=-1.5*r})}
function assign(reroll){const A=ALL[pick];let o=OPP;if(o==='random'||o===pick||!ALL[o]){if(!reroll&&oppNow&&oppNow!==pick&&ALL[oppNow])o=oppNow;else{const ks=Object.keys(ALL).filter(k=>k!==pick);o=ks[Math.random()*ks.length|0]}}oppNow=o;const B=ALL[o];
  for(const k in ALL){const F=ALL[k];if(F!==A&&F!==B){F.H.root.visible=false;resetFighter(F,90000,90000,0)}}FIGHTERS.length=0;FIGHTERS.push(A,B);A.isPlayer=true;B.isPlayer=false;G.squadBattle=false;
  $('nm0').textContent=A.S.name+' (나)';$('nm1').textContent=B.S.name+' (CPU)';document.body.dataset.hero=pick}
let battleEnemyCount=3;
function syncBattleCount(){document.querySelectorAll('#battleCount button').forEach(b=>b.classList.toggle('sel',+b.dataset.enemies===battleEnemyCount));$('battleInfo').textContent=`${ALL[pick].S.name} 1대 vs 적 로봇 ${battleEnemyCount}대`}
function assignSquad(count){const A=ALL[pick],keys=Object.keys(ALL).filter(k=>k!==pick);for(let i=keys.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[keys[i],keys[j]]=[keys[j],keys[i]]}const chosen=keys.slice(0,Math.max(2,Math.min(6,count)));
  FIGHTERS.length=0;FIGHTERS.push(A);A.isPlayer=true;A.H.root.visible=true;
  for(const k of Object.keys(ALL)){const F=ALL[k];if(F===A)continue;F.isPlayer=false;F.H.root.visible=chosen.includes(k);if(chosen.includes(k))FIGHTERS.push(F);else resetFighter(F,90000,90000,0)}
  G.squadCount=chosen.length;G.squadBattle=true;document.body.dataset.hero=pick;}
function startSquadBattle(){const A=FIGHTERS[0],enemies=FIGHTERS.slice(1);setArena(true);$('result').classList.add('hide');clearFx();
  resetFighter(A,FC.x,FC.z+9*MSCALE,PI);
  const gap=9*MSCALE,zr=FC.z-16*MSCALE;enemies.forEach((F,i)=>{const x=FC.x+(i-(enemies.length-1)/2)*gap;resetFighter(F,x,zr,Math.atan2(A.P.pos.x-x,A.P.pos.z-zr))});
  G.free=false;G.squadBattle=true;G.squadCount=enemies.length;G.timer=0;G.state='intro';G.t=0;G.winner=-1;G.scored=false;slowmo=1;
  document.body.classList.remove('free','car');document.body.classList.add('squadBattle','playing');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');$('nm0').textContent=A.S.name+' (나)';$('nm1').textContent=`적 부대 ${enemies.length}/${enemies.length}`;
  camYaw=camYawV=0;camPitch=camPitchV=.24;G.snapCam=true;banner('적 부대 접근!');}
function restoreMenuRoster(){clearFx();G.squadBattle=false;G.free=false;setArena(false);FIGHTERS.length=0;FIGHTERS.push(ALL.speed,ALL.mixer);ALL.speed.isPlayer=true;ALL.mixer.isPlayer=false;
  for(const k of Object.keys(ALL)){const F=ALL[k];if(F!==ALL.speed&&F!==ALL.mixer){F.H.root.visible=false;resetFighter(F,90000,90000,0)}}
  ALL.speed.H.root.visible=true;ALL.mixer.H.root.visible=true;resetFighter(ALL.speed,ARENA.x+5,ARENA.z,-PI/2);resetFighter(ALL.mixer,ARENA.x-5,ARENA.z,PI/2);document.body.classList.remove('squadBattle','free','car');}
let gmode='fight';
function startFree(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,SHX+12,SHWZ,PI/2);/* open world = cyber city showroom for now */resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=-PI/2;camPitch=.28}
const SET_DEF={vol:100,sfx:100,eng:100,auto:true,sens:100,dist:100,shake:true,shadow:true,q:3,v:4};
const _saved=(()=>{try{return JSON.parse(localStorage.getItem('ruinSet')||'{}')}catch(e){return{}}})();
const SET=Object.assign({},SET_DEF,_saved);
// the auto camera is always on (no setting); older saved settings get the new sensitivity and distance once
SET.auto=true;
/* v3: the old 160% drag sensitivity / 140% camera distance are now the 100% baseline */
if((_saved.v||0)<2){SET.sens=SET_DEF.sens;SET.dist=SET_DEF.dist}
else if((_saved.v||0)<3){SET.sens=clamp(Math.round(SET.sens/1.6/5)*5,25,125);SET.dist=clamp(Math.round(SET.dist/1.4/5)*5,50,110)}
if((_saved.v||0)<4)SET.q=3;
if((_saved.v||0)<4){SET.v=4;try{localStorage.setItem('ruinSet',JSON.stringify(SET))}catch(e){}}
function saveSet(){try{localStorage.setItem('ruinSet',JSON.stringify(SET))}catch(e){}}
function applyVol(){if(!MG)return;MG.gain.value=SET.vol/100;SFXG.gain.value=SET.sfx/100;ENGG.gain.value=SET.eng/100}
function applyGfx(){sun.castShadow=!!SET.shadow;const q=SET.q??1;renderer.setPixelRatio((q>=3?Math.min(Math.max(devicePixelRatio||1,1.25),2):Math.min(devicePixelRatio||1,[.9,1.35,1.75][q]||1.35))*GOV.prs());camera.far=([560,820,1100,1400][q]||820)*GOV.far();{const sm=Math.min(q>=3?4096:SM,GOV.sm());if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}if(SHOW.on)BLOOM.on=REFL.on=q>=2;else if(OW2.on)BLOOM.on=q>=2;camera.updateProjectionMatrix&&camera.updateProjectionMatrix();if(scene.fog)scene.fog.density=((SHOW.on||OW2.on?.0011:[.0039,.0026,.0019,.0016][q])||.0026)/GOV.far();layout()}
function syncSet(){document.querySelectorAll('#mSet input[data-k]').forEach(r=>{r.value=SET[r.dataset.k];r.nextElementSibling.textContent=SET[r.dataset.k]+'%'});
  document.querySelectorAll('#mSet [data-t]').forEach(b=>b.classList.toggle('on',!!SET[b.dataset.t]));
  document.querySelectorAll('#mSet [data-q]').forEach(b=>b.classList.toggle('sel',+b.dataset.q===SET.q))}
document.querySelectorAll('#mSet input[data-k]').forEach(r=>r.addEventListener('input',()=>{SET[r.dataset.k]=+r.value;r.nextElementSibling.textContent=r.value+'%';applyVol();saveSet()}));
document.querySelectorAll('#mSet input[data-k]').forEach(r=>r.addEventListener('change',()=>{if(r.dataset.k!=='sens'&&r.dataset.k!=='dist'){initAudio();sfx.bell()}}));
document.querySelectorAll('#mSet [data-t]').forEach(b=>b.addEventListener('click',()=>{SET[b.dataset.t]=!SET[b.dataset.t];syncSet();applyGfx();saveSet()}));
document.querySelectorAll('#mSet [data-q]').forEach(b=>b.addEventListener('click',()=>{SET.q=+b.dataset.q;syncSet();applyGfx();saveSet()}));
$('resetSet').addEventListener('click',()=>{Object.assign(SET,SET_DEF);syncSet();applyVol();applyGfx();saveSet()});
syncSet();applyGfx();

const RINFO={speed:{car:'스포츠카',a1:'거리·상황에 맞는 콤보 (잽·훅·니킥·어퍼컷·돌려차기·다리걸기·날아차기) · 블레이드일 때는 베기 (양산기는 캐논 사격)',a2:'검 꺼내기 / 넣기 · 꺼낸 상태에서 공격1 = 검술 (베기·회전 베기·심장 찌르기·팔다리 찌르기·반으로 가르기)',ult:'불꽃검 10초 소환 · 공격1로 가로베기(날아가는 불꽃 초승달)와 내려찍기(땅을 타는 불꽃 파도)를 번갈아'},
  mixer:{car:'레미콘 트럭',a1:'주먹 연타',a2:'방어 모드 (드럼 방패, 한 번 더 누르면 해제)',ult:'등 캐논 콘크리트 발사 (맞으면 3초 굳음)'}};
let PREV=null;
function bar(lbl,v,max,txt){return `<div class="sr"><span>${lbl}</span><i><b style="width:${Math.max(4,Math.min(100,v/max*100))}%"></b></i><em>${txt}</em></div>`}
function renderStats(){const S=ALL[pick].S,R=RINFO[ALL[pick].kit],kmh=v=>Math.round(v*4.2)+' km/h',jm=S.jump*S.jump/(-2*GRAV);
  const punchTotal=ALL[pick].ATK.reduce((t,k)=>t+Math.round(k.dmg*S.atk),0);
  $('rStats').innerHTML='<div class="st">기체 역할</div><div class="sk">'+S.role+'</div>'
   +'<div class="st">로봇 모드</div>'+bar('체력',S.hp,1300,S.hp)+bar('받는 피해',S.def,1.2,Math.round(S.def*100)+'%')+bar('걷기',S.walk,14.5,kmh(S.walk))+bar('달리기',S.run,29,kmh(S.run))+bar('점프 높이',jm,11,jm.toFixed(1)+' m')+bar('펀치 공격력',punchTotal,220,punchTotal+' (3연타)')
   +'<div class="st">변신 · 차량 모드 ('+(GRUNT[pick]?GRUNT[pick].car:R.car)+')</div>'+bar('변신 속도',1/S.tf,1,S.tf.toFixed(2)+'초')+bar('최고 속도',S.carMax,95,kmh(S.carMax))+bar('부스트',S.boost,95,kmh(S.boost))
   +'<div class="st">기술</div><div class="sk"><b>공격1</b>'+R.a1+'</div><div class="sk"><b>공격2</b>'+R.a2+'</div>'+(S.noUlt?'<div class="sk"><b>필살기</b>없음 (양산기)</div>':'<div class="sk"><b>필살기</b>'+R.ult+' · 쿨타임 '+S.ucd+'초</div>')+'<div class="sk"><b>차량</b>공격1 = 부스트, 들이받기 공격</div>';
  $('curBot').textContent=S.name;if(typeof oppSync==='function')oppSync();document.querySelectorAll('#mRobot .pick button').forEach(c=>c.classList.toggle('sel',c.dataset.h===pick))}
// robot preview: a plain studio (grey floor disc, flat backdrop) far from the city, instead of the old city plaza
const STU={x:45000,z:0,g:null,on:false,old:null};
function studioSet(on){if(STU.on===on)return;STU.on=on;
  if(on&&!STU.g){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),gr=q.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'#80858d');gr.addColorStop(.3,'#4a4e55');gr.addColorStop(.7,'#24272c');gr.addColorStop(1,'#1d1f23');q.fillStyle=gr;q.fillRect(0,0,256,256);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const fl=new THREE.Mesh(new THREE.CircleGeometry(70,64),new THREE.MeshStandardMaterial({map:t,roughness:.85,metalness:0}));fl.rotation.x=-PI/2;fl.position.set(STU.x,.01,STU.z);fl.receiveShadow=true;STU.g=fl;scene.add(fl)}
  if(STU.g)STU.g.visible=on;
  if(on){STU.old={bg:scene.background.getHex(),fog:scene.fog.color.getHex(),sky:skyDome.visible};scene.background.set(0x2a2d33);scene.fog.color.set(0x2a2d33);skyDome.visible=false}
  else if(STU.old){scene.background.set(STU.old.bg);scene.fog.color.set(STU.old.fog);skyDome.visible=STU.old.sky}}
function menuPos(){studioSet(false);setArena(false);const [A,B]=FIGHTERS;A.H.root.visible=B.H.root.visible=true;resetFighter(A,ARENA.x+5,ARENA.z,-PI/2);resetFighter(B,ARENA.x-5,ARENA.z,PI/2);document.body.classList.remove('car')}
function setPrev(keep){assign();menuPos();const o=FIGHTERS[1];resetFighter(ALL[pick],STU.x,STU.z,0);resetFighter(o,90000,90000,0);o.H.root.visible=false;PREV=ALL[pick];studioSet(true);if(!keep){camYaw=camYawV=.6;camPitch=camPitchV=.2}$('tfPrev').textContent='변신 보기'}
function showM(id){['mMain','mBattle','mRobot','mSet'].forEach(k=>{const e=$(k);if(e)e.classList.toggle('hide',k!==id)});$('start').classList.toggle('prev',id==='mRobot');
  if(id==='mRobot'){renderStats();setPrev()}else if(PREV){PREV=null;menuPos()}}
document.querySelectorAll('#mRobot .pick button').forEach(b=>b.addEventListener('click',()=>{pick=b.dataset.h;try{localStorage.setItem('ruinBot',pick)}catch(e){}renderStats();setPrev(true)}));
$('tfPrev').addEventListener('click',()=>{initAudio();if(!PREV||Math.abs(PREV.P.K-(PREV.P.mode==='robot'?1:0))>.02)return;toggleTf(PREV);$('tfPrev').textContent=PREV.P.mode==='car'?'로봇으로 변신':'변신 보기'});
$('toRobot').addEventListener('click',()=>{initAudio();showM('mRobot')});$('toSet').addEventListener('click',()=>{initAudio();showM('mSet')});
document.querySelectorAll('#battleCount button').forEach(b=>b.addEventListener('click',()=>{battleEnemyCount=+b.dataset.enemies;syncBattleCount()}));
syncBattleCount();
$('battleStart').addEventListener('click',()=>{initAudio();goFull();PREV=null;assignSquad(battleEnemyCount);started=true;$('start').classList.add('hide');startSquadBattle()});
{let pd=null;const st=$('start'),PT=new Map();
// robot preview zoom: mouse wheel or two-finger pinch
st.addEventListener('wheel',e=>{if(!PREV||e.target.closest('.mm'))return;e.preventDefault();PVZ.z=clamp(PVZ.z*(e.deltaY>0?1.12:1/1.12),.35,1.8)},{passive:false});
st.addEventListener('pointerdown',e=>{if(!PREV||e.target.closest('.mm'))return;PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT.size>1){pd=null;return}pd={id:e.pointerId,x:e.clientX,y:e.clientY};try{st.setPointerCapture(e.pointerId)}catch(_){}});
st.addEventListener('pointermove',e=>{const q=PT.get(e.pointerId);if(q&&PT.size===2){const o=[...PT.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(q.x-o.x,q.y-o.y)||1,d1=Math.hypot(e.clientX-o.x,e.clientY-o.y)||1;PVZ.z=clamp(PVZ.z*d0/d1,.35,1.8);q.x=e.clientX;q.y=e.clientY;return}
  if(!pd||e.pointerId!==pd.id)return;camYaw-=(e.clientX-pd.x)*.0065*SET.sens*.016;camPitch=clamp(camPitch+(e.clientY-pd.y)*.0045*SET.sens*.016,-.05,1.05);pd.x=e.clientX;pd.y=e.clientY;dragT=1.6});
const pu=e=>{PT.delete(e.pointerId);if(pd&&e.pointerId===pd.id)pd=null};st.addEventListener('pointerup',pu);st.addEventListener('pointercancel',pu)}
document.querySelectorAll('#start .back').forEach(b=>b.addEventListener('click',()=>showM('mMain')));
try{const s=localStorage.getItem('ruinBot');if(ALL[s])pick=s;const o=localStorage.getItem('ruinOpp');if(o&&(o==='random'||ALL[o]))OPP=o}catch(e){}
const OPPS=['random',...Object.keys(ALL)];function oppLabel(){$('oppBtn').textContent=OPP==='random'?'랜덤':ALL[OPP].S.name}oppLabel();
$('oppBtn').addEventListener('click',()=>{OPP=OPPS[(OPPS.indexOf(OPP)+1)%OPPS.length];if(OPP===pick)OPP=OPPS[(OPPS.indexOf(OPP)+1)%OPPS.length];oppSync();try{localStorage.setItem('ruinOpp',OPP)}catch(e){}});
function oppSync(){if(OPP===pick){OPP='random';try{localStorage.setItem('ruinOpp',OPP)}catch(e){}}oppLabel();document.querySelectorAll('#oppPick button').forEach(c=>{c.classList.toggle('sel',c.dataset.o===OPP);c.disabled=c.dataset.o===pick})}
document.querySelectorAll('#oppPick button').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;OPP=b.dataset.o;try{localStorage.setItem('ruinOpp',OPP)}catch(e){}oppSync()}));
renderStats();
document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{initAudio();if(b.dataset.play==='fight'){syncBattleCount();showM('mBattle');return}
  goFull();PREV=null;assign(true);menuPos();started=true;$('start').classList.add('hide');document.body.classList.add('playing');G.squadBattle=false;if(b.dataset.play==='free')startFree();else if(b.dataset.play==='free2')startFree2()}));
{let at=0;const xb=$('exitBtn');xb.addEventListener('click',e=>{e.stopPropagation();if(performance.now()-at<2200){at=0;xb.classList.remove('arm');xb.textContent='나가기';$('menuBtn').dispatchEvent(new Event('click'))}else{at=performance.now();xb.classList.add('arm');xb.textContent='한 번 더 누르면 나가요';setTimeout(()=>{if(performance.now()-at>=2150){xb.classList.remove('arm');xb.textContent='나가기'}},2200)}})}
$('again').addEventListener('click',()=>{if(G.squadBattle){assignSquad(battleEnemyCount);started=true;startSquadBattle()}else startMatch()});
$('menuBtn').addEventListener('click',()=>{restoreMenuRoster();$('result').classList.add('hide');$('start').classList.remove('hide');showM('mMain');document.body.classList.remove('playing');started=false;G.state='menu';G.squadBattle=false;banner('')});

// ---------- map: minimap (top-left, free mode) + full map with zoom / pan and a checkpoint ----------
const MAPO=(()=>{const M={open:false,tick(){}};
 try{if(!document.body||!document.body.insertAdjacentHTML||!document.createElement('canvas').getContext)return M}catch(e){return M}
 const st=document.createElement('style');st.textContent=`
#mini{position:fixed;left:calc(var(--sal) + 12px);top:10px;width:132px;height:132px;z-index:7;display:none;touch-action:none}
body.free #mini{display:block}body.mapon #mini{display:none}body.showroom #mini{display:none!important}
#miniC{width:132px;height:132px;border-radius:50%;border:3px solid #fffffff0;box-shadow:0 2px 10px #0008;display:block;background:#cfdcc0}
#miniN{position:absolute;left:50%;top:-6px;transform:translateX(-50%);font:900 11px 'Noto Sans KR',sans-serif;color:#fff;background:#d33;border-radius:9px;padding:0 5px;line-height:16px;pointer-events:none}
#mini .zb{position:absolute;width:30px;height:30px;border-radius:50%;border:2px solid #fff;background:#000b;color:#fff;font:900 17px/1 sans-serif;display:grid;place-items:center;padding:0;touch-action:none}
#miniP{right:-12px;bottom:22px}#miniM{right:-12px;bottom:-10px}
#miniD{position:absolute;left:50%;top:136px;transform:translateX(-50%);white-space:nowrap;font:900 12px 'Noto Sans KR',sans-serif;color:#1a1a1a;background:#ffcf3f;border-radius:10px;padding:2px 9px;display:none;pointer-events:none;box-shadow:0 1px 4px #0006}
#bigMap{position:fixed;inset:0;z-index:30;display:none;background:#cfdcc0;touch-action:none}
body.mapon #bigMap{display:block}
#bigC{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#bigMap .mtop{position:absolute;left:calc(var(--sal) + 12px);right:calc(var(--sar) + 12px);top:10px;display:flex;align-items:center;gap:10px;pointer-events:none}
#bigMap .mtop b{font:900 18px 'Noto Sans KR',sans-serif;color:#fff;background:#000b;border-radius:12px;padding:5px 14px}
#bigInfo{font:800 13px 'Noto Sans KR',sans-serif;color:#1a1a1a;background:#ffcf3fee;border-radius:12px;padding:5px 12px;display:none}
#bigMap button{pointer-events:auto;touch-action:none;font:900 15px 'Noto Sans KR',sans-serif;color:#fff;background:#000b;border:2px solid #ffffffd0;border-radius:14px;padding:6px 14px}
#bigX{margin-left:auto;width:44px;height:40px;padding:0!important;font-size:20px!important}
#bigMap .mzoom{position:absolute;right:calc(var(--sar) + 14px);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px}
#bigMap .mzoom button{width:48px;height:48px;padding:0;font-size:24px;border-radius:50%}
#bigMap .mbot{position:absolute;left:50%;bottom:calc(var(--sab) + 12px);transform:translateX(-50%);display:flex;gap:10px;align-items:center;white-space:nowrap}
#bigHint{font:800 13px 'Noto Sans KR',sans-serif;color:#fff;background:#000a;border-radius:12px;padding:6px 12px}
#bigDel{display:none;background:#b3261ecc!important}
#cpMark{position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;transform:translate(-50%,-100%);text-align:center}
#cpMark i{display:block;margin:0 auto;width:18px;height:18px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#ffcf3f;border:2.5px solid #1a1a1a}
#cpMark span{display:block;margin-top:3px;font:900 12px 'Noto Sans KR',sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000}
#cpToast{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:31;font:900 17px 'Noto Sans KR',sans-serif;color:#1a1a1a;background:#ffcf3f;border-radius:16px;padding:8px 18px;opacity:0;transition:opacity .3s;pointer-events:none;box-shadow:0 2px 10px #0007}
#cpToast.on{opacity:1}`;document.head.appendChild(st);
 document.body.insertAdjacentHTML('beforeend',`<div id="mini"><canvas id="miniC"></canvas><div id="miniN">N</div><button class="zb" id="miniP">＋</button><button class="zb" id="miniM">－</button><div id="miniD"></div></div>
<div id="bigMap"><canvas id="bigC"></canvas><div class="mtop"><b>지도</b><span id="bigInfo"></span><button id="bigX">✕</button></div>
<div class="mzoom"><button id="bigP">＋</button><button id="bigM">－</button><button id="bigMe" style="font-size:20px">◎</button></div>
<div class="mbot"><span id="bigHint">지도를 탭하면 체크포인트가 찍혀요</span><button id="bigDel">체크포인트 지우기</button></div></div>
<div id="cpMark"><i></i><span></span></div><div id="cpToast"></div>`);
 const miniC=$('miniC'),bigC=$('bigC'),mctx=miniC.getContext('2d'),bctx=bigC.getContext('2d');if(!mctx||!bctx)return M;
 const DPR=()=>Math.min(devicePixelRatio||1,2);
 // ---- static layers, built once ----
 const WATER='#4f86d6';let TB=null;
 const inRivW=(x,z)=>x<RXB&&z>RZ0+4&&z<RZ1-4;
 function terrain(){const N=180,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),H=new Float32Array(N*N),st2=2*HALF/N;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const wx=-HALF+(i+.5)*st2,wz=-HALF+(j+.5)*st2;H[j*N+i]=inRivW(wx,wz)?-2:groundRaw(wx,wz)}
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=H[j*N+i];let col;
   if(h<-.95)col=h<-12?[60,112,200]:[79,134,214];
   else if(h<.6)col=[143,186,92];
   else{col=mix([136,180,86],[98,146,66],Math.min(1,h/70));if(h>95)col=mix(col,[150,150,138],Math.min(1,(h-95)/60))}
   if(h>=-.95){const hx=H[j*N+Math.max(0,i-1)]-H[j*N+Math.min(N-1,i+1)],hz=H[Math.max(0,j-1)*N+i]-H[Math.min(N-1,j+1)*N+i],sh=clamp(1+(hx+hz)*.006,.72,1.22);col=col.map(v=>v*sh)}
   const o=(j*N+i)*4;im.data[o]=clamp(col[0],0,255);im.data[o+1]=clamp(col[1],0,255);im.data[o+2]=clamp(col[2],0,255);im.data[o+3]=255}
  x.putImageData(im,0,0);return c}
 const GT='#aeb2bc',GI='#a6aab3',GG='#8fba5c',GF='#a9c870',TC={villa:GG,apt:GG,lane:GG,park:'#7fb14f',village:GF,farm:GF,green:GF,comm:GT,down:GT,plaza:GT,parking:GT,gas:GT,mart:GT,school:GG,hotel:GT,cons:'#b8ad94',garage:GT,
  ind:GI,tank:GI,whs:GI,cont:GI,quay:GI,beach:'#dcc48e',solar:GF};
 const SKIP={merged:1,forest:1,sea:1,lake:1,river:1};
 const BL=new Map(),GAR=[];for(const b of BLK){if(SKIP[b.type])continue;const z=b.zone||zoneAt(b.cx,b.cz),c=b.type==='park'?'#86b456':b.type==='beach'?'#dcc48e':(z==='farm'||RURAL[b.type])?GF:z==='suburb'?'#a3c47a':'#b3b6bf';if(!BL.has(c))BL.set(c,[]);BL.get(c).push([b.x0,b.z0,b.x1,b.z1]);if(b.type==='garage')GAR.push([b.cx,b.cz])}
 for(const b of OG.lots){const c=b.type==='park'?'#86b456':'#a3c47a';if(!BL.has(c))BL.set(c,[]);BL.get(c).push([b.x0,b.z0,b.x1,b.z1])}
 // blocks whose buildings come from the shared layout functions: the map draws their real footprints when zoomed in
 const LAYT={comm:1,villa:1,apt:1,lane:1,village:1,ind:1,whs:1,mart:1,school:1,hotel:1,garage:1,tank:1},LB=BLK.concat(OG.lots).filter(b=>LAYT[b.type]),LAY=new Map(),LANES=BLK.concat(OG.lots).filter(b=>b.type==='lane').map(b=>lanePath(b,lotFor(b)));
 function layOf(b){let r=LAY.get(b);if(r)return r;const L=lotFor(b),t=b.type;let o;try{o=t==='comm'?layComm(b,L):t==='villa'?layVilla(b,L):t==='apt'?layApt(b,L):t==='lane'?layLane(b,L):t==='village'?layVillage(b,L):t==='ind'?layInd(b,L):{B:[],Y:[]};
   if(t==='whs'){const q=whsBox(L);o={B:[{x:q.x,z:q.z,w:q.w,d:q.d,ry:0,k:'fac'}],Y:[]}}
   if(t==='mart'){const q=martBox(L);o={B:[{x:q.x,z:q.z,w:q.w,d:q.d,ry:0,k:'shop'}],Y:[]}}
   if(t==='school'){o={B:[{x:L.cx,z:L.z0+L.d*.2,w:Math.min(L.w-10,90),d:14,ry:0,k:'off'}],Y:[[L.x0+4,L.z0+L.d*.42,L.x1-4,L.z1-4,'field']]}}
   if(t==='hotel'){const w=Math.min(L.w-14,48),d=Math.min(L.d-14,24);o={B:w>=14&&d>=10?[{x:L.cx,z:L.cz,w:Math.min(L.w-6,w+16),d:Math.min(L.d-6,d+14),ry:0,k:'off'},{x:L.cx,z:L.cz,w,d,ry:0,k:'apt'}]:[],Y:[]}}
   if(t==='garage'&&b.gar){const g=b.gar,W=(u,v)=>g.ax?[u,v]:[v,u],a=W((g.u0+g.u1)/2,g.hv),bw=g.u1-g.u0,bd=g.v1-g.v0,h=W(g.hu,g.hv);o={B:[{x:a[0],z:a[1],w:g.ax?bw:bd,d:g.ax?bd:bw,ry:0,k:'fac'}],C:[{x:h[0],z:h[1],r:g.RO}],Y:[]}}
   if(t==='tank'){const r=9+rngB(b,47)()*5,gap=r*2+9,nx=Math.max(1,Math.floor((L.w-10)/gap)),nz=Math.max(1,Math.floor((L.d-10)/gap)),C=[];for(let a=0;a<nx;a++)for(let c=0;c<nz;c++)C.push({x:L.x0+5+(a+.5)*(L.w-10)/nx,z:L.z0+5+(c+.5)*(L.d-10)/nz,r});o={B:[],C,Y:[]}}
  }catch(e){o={B:[],Y:[]}}
  r={C:o.C||[],B:o.B,Y:Array.isArray(o.Y)?o.Y.filter(y=>Array.isArray(y)):[],P:o.Y&&o.Y.length&&!Array.isArray(o.Y[0])?o.Y:[]};LAY.set(b,r);return r}
 const RD=[],HW=[];
 for(let i=0;i<XL.length;i++)for(let j=0;j<ZL.length-1;j++){const s=segX[i]&&segX[i][j];if(!s)continue;const r=[s.x0,s.z0-ZL[j].w/2,s.x1,s.z1+ZL[j+1].w/2,XL[i].w];(XL[i].k==='E2'?HW:RD).push(r)}
 for(let j=0;j<ZL.length;j++)for(let i=0;i<XL.length-1;i++){const s=segZ[j]&&segZ[j][i];if(!s)continue;const r=[s.x0-XL[i].w/2,s.z0,s.x1+XL[i+1].w/2,s.z1,ZL[j].w];(ZL[j].k==='E1'?HW:RD).push(r)}
 // the sea bridge to the island (E1 east) and the four edge tunnels
 {const T=TN_E1E;HW.push([coastX(ZE1)-260,ZE1-13,T.foot,ZE1+13,26])}
 const LABEL=[['도심',-260,-520],['공업단지',3900,-2400],['컨테이너 항만',4900,2900],['신도시',-3900,-2600],['신도시',2900,3650],['신도시',-1500,-4300],['호수공원',-3600,-1650],
  ['농촌 마을',-4600,3500],['해수욕장',5650,-3100],['섬',7560,-560],['바다',7300,3900],['북쪽 산',-2500,-7250],['서쪽 산',-7250,-3000],['남쪽 산',2500,7250],['강',-5200,662]];
 // ---- drawing (x to the right, z down: north is up) ----
 // open world is the showroom now: its map shows only the showroom (glass floor, walkway, buildings), not the old city
 const shR=()=>({x0:SHX-100,x1:(SHOW.end||SHX+1000)+100,z0:SHZ-260,z1:SHZ+260});
 function drawShow(ctx,W,H,vx,vz,s){const X=x=>W/2+(x-vx)*s,Y=z=>H/2+(z-vz)*s,R=shR();
  ctx.fillStyle='#0b111a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#16283a';ctx.fillRect(X(R.x0),Y(R.z0),(R.x1-R.x0)*s,(R.z1-R.z0)*s);
  ctx.fillStyle='#2c4258';ctx.fillRect(X(SHX-25),Y(SHWZ-5),(R.x1-R.x0-150)*s,10*s);
  ctx.textAlign='center';ctx.textBaseline='middle';
  let lx=-1e9;for(const it of SHOW.items){const w=(it.w||40)*s;ctx.fillStyle='#4b5d72';ctx.fillRect(X(it.x)-w/2,Y(SHZ)-w/2,w,w);ctx.lineWidth=1.2;ctx.strokeStyle='#8fa6bf';ctx.strokeRect(X(it.x)-w/2,Y(SHZ)-w/2,w,w);
   ctx.font="900 13px 'Noto Sans KR',sans-serif";const tw=ctx.measureText(it.name).width;if(X(it.x)-tw/2<lx+8)continue;lx=X(it.x)+tw/2;ctx.lineWidth=3;ctx.strokeStyle='#0b111a';ctx.strokeText(it.name,X(it.x),Y(SHZ)+w/2+12);ctx.fillStyle='#e8eef5';ctx.fillText(it.name,X(it.x),Y(SHZ)+w/2+12)}
  if(M.cp)pin(ctx,X(M.cp.x),Y(M.cp.z),1,false);
  const p=FIGHTERS[0].P.pos,fw=new V3();camera.getWorldDirection(fw);const a=Math.atan2(fw.z,fw.x),r=11;
  ctx.save();ctx.translate(X(p.x),Y(p.z));ctx.rotate(a);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(-r*.75,r*.72);ctx.lineTo(-r*.35,0);ctx.lineTo(-r*.75,-r*.72);ctx.closePath();
  ctx.fillStyle='#ff3b3b';ctx.fill();ctx.lineWidth=2.2;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()}
 function drawOW2(ctx,W,H,vx,vz,s){const X=x=>W/2+(x-vx)*s,Y=z=>H/2+(z-vz)*s,R=OW2.R;
  ctx.fillStyle='#0b111a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#1d242e';ctx.fillRect(X(R.x0),Y(R.z0),(R.x1-R.x0)*s,(R.z1-R.z0)*s);
  ctx.fillStyle='#3a4350';for(const l of OW2.lots)ctx.fillRect(X(l.x-l.w/2-OW2SW),Y(l.z-l.d/2-OW2SW),(l.w+2*OW2SW)*s,(l.d+2*OW2SW)*s);
  ctx.fillStyle='#262d37';ctx.strokeStyle='#4fd8ff';ctx.lineWidth=1;for(const l of OW2.lots){ctx.fillRect(X(l.x-l.w/2),Y(l.z-l.d/2),l.w*s,l.d*s);ctx.strokeRect(X(l.x-l.w/2),Y(l.z-l.d/2),l.w*s,l.d*s)}
  ctx.strokeStyle='#8fa6bf';ctx.lineWidth=3;ctx.strokeRect(X(OW2X-OW2H-OW2RW/2-10),Y(OW2Z-OW2H-OW2RW/2-10),(2*OW2H+OW2RW+20)*s,(2*OW2H+OW2RW+20)*s);
  if(M.cp)pin(ctx,X(M.cp.x),Y(M.cp.z),1,false);
  const p=FIGHTERS[0].P.pos,fw=new V3();camera.getWorldDirection(fw);const a=Math.atan2(fw.z,fw.x),r=11;
  ctx.save();ctx.translate(X(p.x),Y(p.z));ctx.rotate(a);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(-r*.75,r*.72);ctx.lineTo(-r*.35,0);ctx.lineTo(-r*.75,-r*.72);ctx.closePath();
  ctx.fillStyle='#ff3b3b';ctx.fill();ctx.lineWidth=2.2;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()}
 function draw(ctx,W,H,vx,vz,s,mini){if(SHOW.on)return drawShow(ctx,W,H,vx,vz,s);if(OW2.on)return drawOW2(ctx,W,H,vx,vz,s);if(!TB)TB=terrain();const X=x=>W/2+(x-vx)*s,Y=z=>H/2+(z-vz)*s;
  const x0=vx-W/2/s,x1=vx+W/2/s,z0=vz-H/2/s,z1=vz+H/2/s,vis=r=>!(r[2]<x0||r[0]>x1||r[3]<z0||r[1]>z1);
  ctx.fillStyle='#3c70c8';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.drawImage(TB,X(-HALF),Y(-HALF),2*HALF*s,2*HALF*s);
  ctx.fillStyle=WATER;ctx.fillRect(X(-HALF),Y(RZ0+4),(RXB+HALF)*s,(RZ1-RZ0-8)*s);
  const ex=6.5;for(const [c,L] of BL){ctx.fillStyle=c;for(const r of L)if(vis(r))ctx.fillRect(X(r[0]-ex),Y(r[1]-ex),(r[2]-r[0]+2*ex)*s,(r[3]-r[1]+2*ex)*s)}
  // winding lanes inside big blocks
  if(s>=.25){ctx.lineCap='round';ctx.lineJoin='round';for(const pass of[1]){ctx.strokeStyle='#dfe1e6';ctx.lineWidth=Math.max(7*s,1.2);
   for(const T of LANES)for(const P of T.L){const a=P[0],e=P[P.length-1];if(Math.max(a.x,e.x)<x0-80||Math.min(a.x,e.x)>x1+80||Math.max(a.z,e.z)<z0-80||Math.min(a.z,e.z)>z1+80)continue;
    ctx.beginPath();P.forEach((p,k)=>k?ctx.lineTo(X(p.x),Y(p.z)):ctx.moveTo(X(p.x),Y(p.z)));ctx.stroke()}
   for(const T of LANES)for(const E of T.E)if(E.x>x0-20&&E.x<x1+20&&E.z>z0-20&&E.z<z1+20){ctx.fillStyle='#dfe1e6';ctx.beginPath();ctx.arc(X(E.x),Y(E.z),E.r*s,0,PI*2);ctx.fill()}}}
  // building footprints (the same layouts the city is built from)
  if(s>=(mini?.17:.4)){for(const b of LB){if(b.x1<x0||b.x0>x1||b.z1<z0||b.z0>z1)continue;const o=layOf(b);
    for(const y of o.Y){const t=y[4];if(t==='green'||t==='garden'||t==='tree'){ctx.fillStyle='#86b456'}else if(t==='lot'||t==='yard'){ctx.fillStyle='#a3a7b1'}else if(t==='crop'||t==='field'){ctx.fillStyle='#bfc77a'}else if(t==='cont'){ctx.fillStyle='#a3a7b1'}else continue;ctx.fillRect(X(y[0])+.5,Y(y[1])+.5,(y[2]-y[0])*s-1,(y[3]-y[1])*s-1)}
    for(const q of o.P){ctx.save();ctx.translate(X(q.x),Y(q.z));ctx.rotate(-q.ry);ctx.fillStyle='#a3a7b1';ctx.fillRect(-q.w*s/2,-q.d*s/2,q.w*s,q.d*s);ctx.restore()}
    for(const q of o.B){ctx.save();ctx.translate(X(q.x),Y(q.z));ctx.rotate(-q.ry);const w=q.w*s,d=q.d*s;ctx.fillStyle='#00000022';ctx.fillRect(-w/2+1.2,-d/2+1.2,w,d);
     ctx.fillStyle='#d4d6de';ctx.fillRect(-w/2,-d/2,w,d);if(s>.2){ctx.lineWidth=1;ctx.strokeStyle='#9599a6';ctx.strokeRect(-w/2,-d/2,w,d)}ctx.restore()}
    for(const t of o.C){ctx.fillStyle='#d4d6de';ctx.beginPath();ctx.arc(X(t.x),Y(t.z),t.r*s,0,PI*2);ctx.fill();if(s>.2){ctx.strokeStyle='#8a8f9a';ctx.lineWidth=1;ctx.stroke()}}}}
  // streets: thin ones disappear when zoomed far out, big ones keep at least one pixel
  ctx.fillStyle='#e4e5ea';for(const r of RD){if(!vis(r))continue;const big=r[4]>=24;if(s<(mini?.17:.3)&&!big||s<.11)continue;const w=(r[2]-r[0]),h=(r[3]-r[1]);
   if(w<h){const ww=Math.max(w*s,big?1.2:.8);ctx.fillRect(X((r[0]+r[2])/2)-ww/2,Y(r[1]),ww,h*s)}else{const hh=Math.max(h*s,big?1.2:.8);ctx.fillRect(X(r[0]),Y((r[1]+r[3])/2)-hh/2,w*s,hh)}}
  // organic streets (curves), roundabouts and turning circles
  if(s>=.05){ctx.strokeStyle='#e4e5ea';ctx.lineCap='round';ctx.lineJoin='round';
   for(const r of OG.roads){if(r.bx1<x0-30||r.bx0>x1+30||r.bz1<z0-30||r.bz0>z1+30)continue;const big=r.w>=16;if(s<(mini?.17:.3)&&!big||s<.11&&!big)continue;
    ctx.lineWidth=Math.max(r.w*s,big?1.2:.8);ctx.beginPath();const st=s<.2?3:1;for(let k=0;k<r.P.length;k+=st){const p=r.P[k];k?ctx.lineTo(X(p.x),Y(p.z)):ctx.moveTo(X(p.x),Y(p.z))}const e=r.P[r.P.length-1];ctx.lineTo(X(e.x),Y(e.z));ctx.stroke()}
   if(s>=.11){for(const q of OG.rbs.concat(OG.culs)){if(q.x<x0-40||q.x>x1+40||q.z<z0-40||q.z>z1+40)continue;ctx.fillStyle='#e4e5ea';ctx.beginPath();ctx.arc(X(q.x),Y(q.z),Math.max(q.R*s,1.5),0,PI*2);ctx.fill();
     if(q.Ri&&s>.2){ctx.fillStyle='#7fb14f';ctx.beginPath();ctx.arc(X(q.x),Y(q.z),q.Ri*s,0,PI*2);ctx.fill()}}}}
  for(const pass of[0,1]){ctx.fillStyle=pass?'#f3f0e4':'#8a8c94';const e=pass?0:1.2;for(const r of HW){if(!vis(r))continue;const w=r[2]-r[0],h=r[3]-r[1];
   if(w<h){const ww=Math.max(w*s,2.4)+e*2;ctx.fillRect(X((r[0]+r[2])/2)-ww/2,Y(r[1])-e,ww,h*s+e*2)}else{const hh=Math.max(h*s,2.4)+e*2;ctx.fillRect(X(r[0])-e,Y((r[1]+r[3])/2)-hh/2,w*s+e*2,hh)}}}
  // tunnels: dashed from the portal to the map edge
  ctx.save();ctx.strokeStyle='#5a5a5a';ctx.lineWidth=Math.max(26*s,2.4);ctx.setLineDash([Math.max(6,40*s),Math.max(4,25*s)]);
  for(const T of TUNS){ctx.beginPath();if(T.ax==='z'){ctx.moveTo(X(T.c),Y(T.portal));ctx.lineTo(X(T.c),Y(T.edge))}else{ctx.moveTo(X(T.portal),Y(T.c));ctx.lineTo(X(T.edge),Y(T.c))}ctx.stroke()}ctx.restore();
  for(const T of TUNS){const px=T.ax==='z'?X(T.c):X(T.portal),py=T.ax==='z'?Y(T.portal):Y(T.c),r=Math.max(5,16*s);ctx.fillStyle='#2b2b2b';ctx.beginPath();ctx.arc(px,py,r,0,PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.font=`900 ${Math.round(r*1.1)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⌒',px,py+1)}
  // multi-storey car parks
  if(s>=.15){const r=mini?6:Math.min(11,4+s*22);ctx.font=`900 ${Math.round(r*1.3)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
   for(const [gx,gz] of GAR){if(gx<x0-30||gx>x1+30||gz<z0-30||gz>z1+30)continue;const px=X(gx),py=Y(gz);ctx.fillStyle='#1f5fbf';ctx.beginPath();ctx.arc(px,py,r,0,PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.fillText('P',px,py+.5)}}
  if(!mini&&s<.3){ctx.save();ctx.strokeStyle='#ffffffaa';ctx.lineWidth=1.4;ctx.setLineDash([5,4]);ctx.beginPath();for(const b of DBORD){if(Math.max(b[0],b[2])<x0||Math.min(b[0],b[2])>x1||Math.max(b[1],b[3])<z0||Math.min(b[1],b[3])>z1)continue;ctx.moveTo(X(b[0]),Y(b[1]));ctx.lineTo(X(b[2]),Y(b[3]))}ctx.stroke();ctx.restore()}
  if(!mini&&s<.3){ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3.5;ctx.strokeStyle='#ffffffd8';
   for(const [t,lx,lz,org] of DLABEL){const px=X(lx),py=Y(lz);if(px<-80||px>W+80||py<-20||py>H+20)continue;const fs=(s<.05?13:15)+(org?1:0);ctx.font=`900 ${fs}px 'Noto Sans KR',sans-serif`;ctx.fillStyle=org?'#1d4f8a':'#2a2a2a';ctx.strokeText(t,px,py);ctx.fillText(t,px,py)}}
  // checkpoint
  if(M.cp){let px=X(M.cp.x),py=Y(M.cp.z),edge=false;
   if(mini){const dx=px-W/2,dy=py-H/2,d=Math.hypot(dx,dy),R=W/2-12;if(d>R){px=W/2+dx/d*R;py=H/2+dy/d*R;edge=true}}
   pin(ctx,px,py,mini?.8:1,edge)}
  // player
  const p=FIGHTERS[0].P.pos,fw=new V3();camera.getWorldDirection(fw);const a=Math.atan2(fw.z,fw.x),px=X(p.x),py=Y(p.z),r=mini?9:11;
  ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(-r*.75,r*.72);ctx.lineTo(-r*.35,0);ctx.lineTo(-r*.75,-r*.72);ctx.closePath();
  ctx.fillStyle='#ff3b3b';ctx.fill();ctx.lineWidth=2.2;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()}
 function pin(ctx,x,y,k,edge){ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-4,-8,-10,-12,-10,-19);ctx.arc(0,-19,10,PI,0);ctx.bezierCurveTo(10,-12,4,-8,0,0);
  ctx.fillStyle=edge?'#ffcf3fcc':'#ffcf3f';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#1a1a1a';ctx.stroke();ctx.beginPath();ctx.arc(0,-19,3.6,0,PI*2);ctx.fillStyle='#1a1a1a';ctx.fill();ctx.restore()}
 const fmtD=d=>d>=1000?(d/1000).toFixed(d>=10000?0:1)+'km':Math.round(d)+'m';
 // ---- minimap ----
 const MS=[.045,.07,.11,.17,.26];let mi=2,mT=1;
 function drawMini(){const S=132,d=DPR();if(miniC.width!==S*d){miniC.width=miniC.height=S*d}mctx.setTransform(d,0,0,d,0,0);const p=FIGHTERS[0].P.pos;
  mctx.save();mctx.beginPath();mctx.arc(S/2,S/2,S/2,0,PI*2);mctx.clip();draw(mctx,S,S,p.x,p.z,MS[mi],true);mctx.restore()}
 const zb=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f();mT=1});
 zb('miniP',()=>{mi=Math.min(MS.length-1,mi+1)});zb('miniM',()=>{mi=Math.max(0,mi-1)});
 miniC.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();openMap()});
 // ---- full map ----
 const B={vx:0,vz:0,s:.06};const sMin=()=>Math.min(innerWidth,innerHeight)/(2*HALF+800),sMax=2.2;
 let bDirty=true;const redraw=()=>{bDirty=true};
 function drawBig(){const W=innerWidth,H=innerHeight,d=DPR();if(bigC.width!==Math.round(W*d)||bigC.height!==Math.round(H*d)){bigC.width=Math.round(W*d);bigC.height=Math.round(H*d)}
  if(SHOW.on||OW2.on){const R=OW2.on?OW2.R:shR();B.s=clamp(B.s,Math.min(W/(R.x1-R.x0),H/(R.z1-R.z0))*.9,sMax);B.vx=clamp(B.vx,R.x0,R.x1);B.vz=clamp(B.vz,R.z0,R.z1)}else{B.s=clamp(B.s,sMin(),sMax);B.vx=clamp(B.vx,-HALF,HALF);B.vz=clamp(B.vz,-HALF,HALF)}bctx.setTransform(d,0,0,d,0,0);draw(bctx,W,H,B.vx,B.vz,B.s,false);
  // scale bar
  const m=[50,100,200,500,1000,2000,5000].find(v=>v*B.s>70)||5000,bx=22,by=H-22;
  bctx.fillStyle='#000a';bctx.fillRect(bx-6,by-20,m*B.s+12,28);bctx.fillStyle='#fff';bctx.fillRect(bx,by,m*B.s,3);bctx.fillRect(bx,by-6,2,9);bctx.fillRect(bx+m*B.s-2,by-6,2,9);
  bctx.font="800 11px 'Noto Sans KR',sans-serif";bctx.textAlign='left';bctx.textBaseline='alphabetic';bctx.fillText(fmtD(m),bx,by-6);info()}
 function info(){const el=$('bigInfo'),del=$('bigDel');if(!M.cp){el.style.display='none';del.style.display='none';$('bigHint').textContent='지도를 탭하면 체크포인트가 찍혀요';return}
  const p=FIGHTERS[0].P.pos;el.style.display='inline-block';el.textContent='체크포인트까지 '+fmtD(Math.hypot(M.cp.x-p.x,M.cp.z-p.z));del.style.display='inline-block';$('bigHint').textContent='다른 곳을 탭하면 옮겨져요'}
 function openMap(){if(M.open||!G.free||OW2.on)return;M.open=true;try{joy.id=null;joy.x=joy.y=0;joyEl.style.display='none';document.body.classList.remove('joying');drag.id=null}catch(e){}
  const p=FIGHTERS[0].P.pos;B.vx=p.x;B.vz=p.z;B.s=SHOW.on?.6:OW2.on?.35:Math.max(sMin(),.09);document.body.classList.add('mapon');drawBig();bDirty=false;bLoop()}
 function closeMap(){M.open=false;document.body.classList.remove('mapon');mT=1}
 function bLoop(){if(!M.open)return;requestAnimationFrame(bLoop);if(bDirty){bDirty=false;drawBig()}}
 const zoomAt=(sx,sy,f)=>{const W=innerWidth,H=innerHeight,wx=B.vx+(sx-W/2)/B.s,wz=B.vz+(sy-H/2)/B.s;B.s=clamp(B.s*f,sMin(),sMax);B.vx=wx-(sx-W/2)/B.s;B.vz=wz-(sy-H/2)/B.s;redraw()};
 const bb=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f()});
 bb('bigX',closeMap);bb('bigP',()=>zoomAt(innerWidth/2,innerHeight/2,1.7));bb('bigM',()=>zoomAt(innerWidth/2,innerHeight/2,1/1.7));
 bb('bigMe',()=>{const p=FIGHTERS[0].P.pos;B.vx=p.x;B.vz=p.z;redraw()});bb('bigDel',()=>{setCp(null);redraw()});
 const PT=new Map();let moved=0,downT=0;
 bigC.addEventListener('pointerdown',e=>{e.preventDefault();try{bigC.setPointerCapture(e.pointerId)}catch(_){}PT.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PT.size===1){moved=0;downT=performance.now()}else moved=99});
 bigC.addEventListener('pointermove',e=>{const q=PT.get(e.pointerId);if(!q)return;
  if(PT.size===1){const dx=e.clientX-q.x,dy=e.clientY-q.y;B.vx-=dx/B.s;B.vz-=dy/B.s;moved+=Math.abs(dx)+Math.abs(dy)}
  else if(PT.size===2){const o=[...PT.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(q.x-o.x,q.y-o.y)||1,d1=Math.hypot(e.clientX-o.x,e.clientY-o.y)||1,
   m0x=(q.x+o.x)/2,m0y=(q.y+o.y)/2,m1x=(e.clientX+o.x)/2,m1y=(e.clientY+o.y)/2;zoomAt(m0x,m0y,d1/d0);B.vx-=(m1x-m0x)/B.s;B.vz-=(m1y-m0y)/B.s}
  q.x=e.clientX;q.y=e.clientY;redraw()});
 const bUp=e=>{if(!PT.has(e.pointerId))return;if(PT.size===1&&moved<10&&performance.now()-downT<600){const W=innerWidth,H=innerHeight,wx=B.vx+(e.clientX-W/2)/B.s,wz=B.vz+(e.clientY-H/2)/B.s;
   const R=OW2.on?OW2.R:shR();if(SHOW.on||OW2.on?(wx>R.x0&&wx<R.x1&&wz>R.z0&&wz<R.z1):(Math.abs(wx)<HALF-20&&Math.abs(wz)<HALF-20)){setCp({x:wx,z:wz});toast('체크포인트를 찍었어요');redraw()}}PT.delete(e.pointerId)};
 bigC.addEventListener('pointerup',bUp);bigC.addEventListener('pointercancel',e=>PT.delete(e.pointerId));
 bigC.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.18:1/1.18)},{passive:false});
 addEventListener('keydown',e=>{if(e.code==='KeyM'&&G.free){M.open?closeMap():openMap()}else if(e.code==='Escape'&&M.open)closeMap()});
 addEventListener('resize',()=>{if(M.open)redraw()});
 let tT=0;function toast(t){const el=$('cpToast');el.textContent=t;el.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>el.classList.remove('on'),1600)}
 // ---- checkpoint in the world: a light pillar (drawn closer than the far plane when it is far away) + an on-screen pin ----
 const beam=new THREE.Group();beam.visible=false;scene.add(beam);
 try{const mk=(r,op,col)=>{const g=new THREE.CylinderGeometry(r,r,1,18,1,true);if(g.translate)g.translate(0,.5,0);
   const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=3;beam.add(m);return m};
  mk(3.2,.28,0xffb21f).scale.set(1,520,1);mk(1.1,.75,0xffe27a).scale.set(1,520,1);
  if(THREE.RingGeometry){const rg=new THREE.Mesh(new THREE.RingGeometry(4,6.5,32),new THREE.MeshBasicMaterial({color:0xffcf3f,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));rg.rotation.x=-PI/2;rg.position.y=.25;rg.renderOrder=3;beam.add(rg)}}catch(e){}
 function setCp(c){M.cp=c;if(c)c.y=groundAt(c.x,c.z);beam.visible=!!c;$('miniD').style.display=c?'block':'none';mT=1}
 const mark=$('cpMark'),markT=mark.querySelector('span'),_v=new V3(),_f=new V3();let markOn=false;
 M.tick=dt=>{const free=!!G.free&&!M.open;
  if(!free){beam.visible=false;if(markOn){mark.style.display='none';markOn=false}return}
  mT+=dt;if(mT>.066){mT=0;drawMini()}
  if(!M.cp){if(markOn){mark.style.display='none';markOn=false}return}
  const p=FIGHTERS[0].P.pos,c=M.cp,d=Math.hypot(c.x-p.x,c.z-p.z);
  if(d<14){setCp(null);toast('체크포인트 도착!');return}
  $('miniD').textContent='체크포인트 '+fmtD(d);
  // pillar: past ~850 m it is pulled toward the camera and shrunk by the same factor, so it looks the same but stays inside the far plane
  const cam=camera.position,dc=Math.hypot(c.x-cam.x,c.z-cam.z),k=dc>850?850/dc:1,wk=Math.max(1,dc/600);
  beam.visible=true;beam.position.set(cam.x+(c.x-cam.x)*k,cam.y+(c.y-cam.y)*k,cam.z+(c.z-cam.z)*k);beam.scale.set(k*wk,k,k*wk);
  // on-screen pin with the distance, kept on the screen edge when the checkpoint is off screen or behind
  _v.set(c.x,c.y+(d<120?9:40),c.z);camera.getWorldDirection(_f);const behind=(_v.x-cam.x)*_f.x+(_v.y-cam.y)*_f.y+(_v.z-cam.z)*_f.z<0;_v.project(camera);
  let sx=_v.x,sy=_v.y;if(behind){sx=-sx;sy=-sy;const m=Math.max(Math.abs(sx),Math.abs(sy))||1;sx/=m;sy=-1}
  const W=innerWidth,H=innerHeight,mg=34;let px=(sx+1)/2*W,py=(1-sy)/2*H;px=clamp(px,mg,W-mg);py=clamp(py,mg+20,H-mg);
  mark.style.transform=`translate(${px}px,${py}px) translate(-50%,-100%)`;markT.textContent=fmtD(d);if(!markOn){mark.style.display='block';markOn=true}};
 return M})();

