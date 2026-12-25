// ---------- input ----------
const KB={},PR={a:0,b:0,j:0,t:0,s:0},HOLD={a:false,b:false};
const KMAP={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'boost',ShiftRight:'boost',KeyJ:'a',KeyK:'b'};
const KPRESS={KeyJ:'a',KeyK:'b',Space:'j',KeyE:'t',KeyL:'s'};
addEventListener('keydown',e=>{initAudio();if(KMAP[e.code])KB[KMAP[e.code]]=true;if(KPRESS[e.code]&&!e.repeat)PR[KPRESS[e.code]]=1;if(e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>{if(KMAP[e.code])KB[KMAP[e.code]]=false});
const joyEl=$('joy'),knob=$('knob');const joy={id:null,ox:0,oy:0,x:0,y:0};let drag={id:null,x:0,y:0};
let camYaw=0,camPitch=.3,dragT=0;
const cv=renderer.domElement;
cv.addEventListener('pointerdown',e=>{initAudio();
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;joyEl.style.display='block';joyEl.style.left=e.clientX+'px';joyEl.style.top=e.clientY+'px';knob.style.transform='';document.body.classList.add('joying')}
  else if(drag.id===null){drag.id=e.pointerId;drag.x=e.clientX;drag.y=e.clientY}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id){let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const d=Math.hypot(dx,dy),R=55;if(d>R){dx*=R/d;dy*=R/d}joy.x=dx/R;joy.y=dy/R;knob.style.transform=`translate(${dx}px,${dy}px)`}
  else if(e.pointerId===drag.id){camYaw-=(e.clientX-drag.x)*.0065*SET.sens*.016;camPitch=clamp(camPitch+(e.clientY-drag.y)*.0045*SET.sens*.016,(OW2.on&&!OW2W.on)||M1S.on?-1.45:-.05,(OW2.on&&!OW2W.on)||M1S.on?1.45:1.05);drag.x=e.clientX;drag.y=e.clientY;dragT=1.6;$('hint').style.opacity=0}});
const up=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;joyEl.style.display='none';document.body.classList.remove('joying')}if(e.pointerId===drag.id)drag.id=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
document.querySelectorAll('#pad .b').forEach(b=>{const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();PR[k]=1;if(k==='a')HOLD.a=true;if(k==='b')HOLD.b=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
  const off=()=>{if(k==='a')HOLD.a=false;if(k==='b')HOLD.b=false;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off)});
// car mode touch controls: pedals on the left (gas / brake-reverse, booster above), steering arrows on the right
const CAR={gas:0,brake:0,l:0,r:0,boost:0};
document.querySelectorAll('.cb').forEach(b=>{const k=b.dataset.c;
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();
    if(k==='boost'){CAR.boost=CAR.boost?0:1;b.classList.toggle('lock',!!CAR.boost);return}/* booster is a toggle: tap on, tap off */
    CAR[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
  const off=()=>{if(k==='boost')return;CAR[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)});
function readPlayer(F){const i=F.inp;if((OW2.on&&!OW2W.on)||(M1S.on&&F===FIGHTERS[0])){i.x=i.z=i.mag=0;i.a=i.b=i.j=i.t=i.s=0;i.ah=i.bh=i.boost=false;i.gas=i.steer=0;return}let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx;i.x=rx*jx-fx*jy;i.z=rz*jx-fz*jy;i.mag=Math.min(1,m);
  i.a=PR.a;i.b=PR.b;i.j=PR.j;i.t=PR.t;i.s=PR.s;i.ah=HOLD.a||!!KB.a;i.bh=HOLD.b||!!KB.b;i.boost=HOLD.a||!!KB.a||!!KB.boost||(joy.id!==null&&-joy.y>.93&&F.P.mode==='car');
  i.carCtl=true;i.gas=(KB.u||CAR.gas?1:0)-(KB.d||CAR.brake?1:0)+(joy.id!==null?-joy.y:0);i.gas=clamp(i.gas,-1,1);i.steer=clamp((KB.r||CAR.r?1:0)-(KB.l||CAR.l?1:0)+(joy.id!==null?joy.x:0),-1,1)}

// ---------- CPU ----------
function aiThink(F,dt){const P=F.P,O=opp(F),a=F.ai,i=F.inp;F.isAI=true;i.a=i.b=i.j=i.t=i.s=0;i.ah=false;i.boost=false;a.gT=(a.gT||0)-dt;i.bh=a.gT>0;
  if(G.state!=='fight'||P.hp<=0||(P.armLost>1&&P.legLost>1)){i.x=i.z=i.mag=0;return}
  const dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,s=F.H.HSC;
  let rank=0,foes=null;if(O.isPlayer){foes=FIGHTERS.filter(E=>E!==O&&E.P.hp>0&&E.H.root.visible&&E.P.pos.z<50000);if(foes.length>1){foes.sort((p,q)=>p.P.pos.distanceTo(O.P.pos)-q.P.pos.distanceTo(O.P.pos));rank=foes.indexOf(F)}}
  // squad roles: cannon units hold back and shoot, melee units close in
  a.wait=false;const gun=F.S.fight==='ranged'&&!legArm(F)&&!(G.squadBattle&&foes&&foes.length<2);a.ranged=F.kit==='speed'&&F.type!=='speed'&&gun;/* the last one left does not run from him but fights */
  if(a.ranged&&P.mode==='car'){i.x=ux;i.z=uz;i.mag=d>30?1:0;if(P.K<.05&&d<36)i.t=1;return}
  if(P.mode==='car'){i.x=ux;i.z=uz;i.mag=1;i.boost=d>25;if(d<18&&P.K<.05)i.t=1;return}
  if(d>(F.isPlayer?22:50)&&P.state==='move'&&Math.random()<dt*(F.isPlayer?1:.6)){i.t=1;return}/* the CPU hero of the film scene drives at them (18b) */
  const reach=(F.kit==='mixer'?4.4:3.9)*s;let mx=0,mz=0;
  if(a.mode==='approach'){if(d>reach*.8){mx=ux;mz=uz}}
  else if(a.mode==='kite'){const r=d<11?-1:d>19?1:0;mx=ux*r;mz=uz*r}
  else{mx=-uz*a.strafe+ux*.25;mz=ux*a.strafe+uz*.25}
  if(a.ranged){const want=((SQT.cov?14:20)+rank*1.5)*s,r=d<want-4*s?-1:d>want+4*s?1:0;mx=ux*r;mz=uz*r}
  if(foes)for(const E of foes)if(E!==F){const ex=P.pos.x-E.P.pos.x,ez=P.pos.z-E.P.pos.z,ed=Math.hypot(ex,ez),R0=(a.ranged?7:5)*s;if(ed<R0&&ed>.01){const k=(1-ed/R0)*1.6;mx+=ex/ed*k;mz+=ez/ed*k}}
  // not his turn: he stands off at one side of the hero, in front of him, and waits (squadTurn)
  const fl=!a.ranged&&O.isPlayer&&a.fl&&SQT.e&&SQT.e!==F&&P.state==='move'&&!(P.psT>time)&&d<30*s;let slow=1;
  if(fl){const e=SQT.e.P.pos,b=Math.atan2(e.x-O.P.pos.x,e.z-O.P.pos.z)+a.fl*1.2,x=O.P.pos.x+Math.sin(b)*7.6*s-P.pos.x,z=O.P.pos.z+Math.cos(b)*7.6*s-P.pos.z,l=Math.hypot(x,z);if(l<1.2*s)mx=mz=0;else{mx=x/l;mz=z/l;slow=l<5*s?.6:1}if(d<4.6*s){mx-=ux*1.2;mz-=uz*1.2}}
  const m=Math.hypot(mx,mz);i.x=m?mx/m:0;i.z=m?mz/m:0;i.mag=m?(a.ranged?Math.min(1,m):slow):0;
  a.think-=dt;
  if(a.think<=0){a.think=.435+Math.random()*.52;if(Math.random()<.18)a.strafe=-a.strafe;
    a.mode=O.P.state==='ult'?'circle':F.kit==='speed'?(F.type==='speed'||!gun?'approach':(d>9&&Math.random()<.55?'kite':'approach')):'approach';
    if(!a.wait&&F.kit==='mixer'&&P.ucd<=0&&P.state==='move'&&d<30&&d>6&&Math.random()<.12){i.s=1;return}
    if(F.type==='speed'){// guns from afar, blades close by
      const w=d<9?'blade':d>15?'gun':'';if(w&&!P[w]&&P.state==='move'&&Math.random()<.5)i[w==='gun'?'s':'b']=1}
    else if(F.kit==='speed'&&F.S.fight==='melee'){if(P.can&&P.state==='move')i.b=1}
    else if(F.kit==='speed'){if((a.ranged||a.mode==='kite')&&!P.can&&d>8&&P.state==='move')i.b=1;else if(P.can&&d<6&&P.state==='move')i.b=1}
    else if((O.P.state==='ult'||O.P.fireT>0||O.P.state==='dash')&&d<35&&Math.random()<.3){a.gT=.8+Math.random()*1.2;i.bh=true;if(P.state==='move')i.b=1}
    if(Math.random()<.06)i.j=1}
  if(a.wasAtk&&P.state!=='atkH'){a.cd=.55+Math.random()*.6;a.lastA=time;if(SQT.e===F&&P.state==='move')SQT.e=null}a.wasAtk=P.state==='atkH';a.cd=Math.max(0,(a.cd||0)-dt);
  if(SQT.F===F){a.cd=0;if(a.mode==='circle'&&O.P.state!=='ult')a.mode='approach';if(d<reach&&P.state==='move')i.a=1}/* his turn */
  if(P.psT>time&&P.state==='move'&&d<reach*1.15){a.cd=0;i.a=1}/* he has shaken off the blows (18d) */
  if(!a.wait&&a.cd<=0&&d<reach&&Math.random()<dt*(fl?.3:F.S.fight==='melee'?2:1.2))i.a=1;
  if(P.state==='atkH'&&Math.random()<dt*(F.isPlayer?7:G.squadBattle?BAL.comb[BAL.n]:2.6))i.a=1;
  if(P.state==='atkS'&&Math.random()<dt*7)i.a=1;
  if(P.gun&&d<50)i.ah=(time%1.9)<1.35;
  if(F.kit==='speed'&&F.type!=='speed'&&F.S.fight!=='melee'&&P.can&&d>5&&d<50)i.ah=((time+rank*.9)%(SQT.cov?1.6:2.6))<1.1;
  // he has one of them in his hands: the others hold their blows and fire until he lets go
  if(O.isPlayer&&O.P.state==='atkG'){i.a=i.s=0;i.ah=false}}

