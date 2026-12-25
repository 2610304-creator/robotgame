// ---------- train battle (V362): the squad fight of 21d on the roof of a moving aerial train ----------
// CB.tr is the switch beside CB.on. The ring line runs as an express meanwhile (q.bx: a timetable without stops), so the train never stands. Everybody
// belongs to a car (09d6k2) and is carried with it; own steps end at the roof's edge, a hard blow or a jump goes over it. Who falls off is hurt and
// comes down on the roof again; an enemy with too little strength left for that is out.
const TB={q:null,E:3.9,Y:TN.ROOF,H:TN.CAR};
// place on the train: t metres in front of its middle, u metres across
function tbAt(t,u){const k=clamp(Math.round(1.5-t/TB.H),0,3),C=TB.q.K[k],w=t-(1.5-k)*TB.H;return[C.x+C.fx*w-C.fz*u,C.z+C.fz*w+C.fx*u,C]}
function tbT(F){const C=F.tn&&F.tn.q===TB.q?F.tn:null;if(!C)return null;const [u,w]=trLoc(C,F.P.pos.x,F.P.pos.z);return[w+(1.5-C.k)*TB.H,u,C,w]}
function tbPut(F,t,u,back){const [x,z,C]=tbAt(t,u);resetFighter(F,x,z,Math.atan2(C.fx,C.fz)+(back?PI:0));F.P.pos.set(x,TB.Y,z);F.P.gy=TB.Y;F.tn=C;F.offT=0}
// up to date poses before the first step
function tbSync(){const q=TB.q,s=tnWhere(q);for(const C of trCars(q)){trPose(q,s,C.k,C);C.x0=C.x;C.z0=C.z;C.fx0=C.fx;C.fz0=C.fz;C.on=true}}
function tbStart(mov){const A=FIGHTERS[0],E=FIGHTERS.slice(1);dmgWarm(FIGHTERS);clearFx();CB.on=true;CB.mov=!!mov;G.free=false;G.squadBattle=true;G.squadCount=E.length;setArena(true);ARENA_G.visible=false;$('result').classList.add('hide');
  ow2Set(true);ow2WalkInit();OW2W.on=true;TB.q=TN.C[Math.random()*8|0];TN.clk+=Math.random()*400;tbSync();
  tbPut(A,-26,0);const n=E.length,st=Math.min(7.5,30/n);E.forEach((F,i)=>tbPut(F,30-i*st,(n>1?(i%2?1:-1):0)*1.2,true));for(const F of FIGHTERS){F.H.root.visible=true;F.ai.av=0}
  G.timer=0;G.state='intro';G.t=0;G.winner=-1;G.scored=false;slowmo=1;CB.sl=0;CB.ev=0;CB.S=null;CB.kills=0;CB.skip=false;CB.bt=0;CB.side=1;CB.won=null;
  document.body.classList.remove('free','car');document.body.classList.add('squadBattle','playing','cityb','ow2w');document.body.classList.toggle('cbmov',CB.mov);$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');
  $('nm0').textContent=A.S.name+' (나)';$('nm1').textContent=`적 부대 ${n}/${n}`;tbCamBack();banner('')}
function tbCamBack(){const C=FIGHTERS[0].tn||TB.q.K[3];camYaw=camYawV=Math.atan2(-C.fx,-C.fz);camPitch=camPitchV=.24}
function tbIntro(){const t=G.t;if(CB.skip&&t<4.4)G.t=4.4;if(CB.ev===0&&t>3.6){CB.ev=1;banner('FIGHT!','go');sfx.go()}if(G.t>4.4){G.state='fight';G.snapCam=true;CB.S=null;banner('');tbCamBack();FIGHTERS[0].P.inv=.5}}
// the CPU keeps to the middle of the roof
function tbThink(){for(const F of FIGHTERS){if((F.isPlayer&&!CB.mov)||F.P.hp<=0)continue;const i=F.inp,L=tbT(F);i.t=0;if(!L)continue;const [t,u,C]=L;if(!(i.mag>.05))continue;let a=i.x*C.fx+i.z*C.fz,b=-i.x*C.fz+i.z*C.fx;
    b-=u*.35;if(Math.abs(u)>1.8&&b*u>0)b=0;if(t>60&&a>0||t<-60&&a<0)a=0;const m=Math.hypot(a,b)||1;a/=m;b/=m;i.x=C.fx*a-C.fz*b;i.z=C.fz*a+C.fx*b}}
// once a step: nobody walks over the edge, whoever has fallen comes back
function tbKeep(F,dt){const P=F.P;if(P.hp<=0)return;const L=tbT(F);
  if(L&&!P.wasAir&&P.pos.y>TB.Y-4){F.offT=0;F.lastT=L[0];const [,u,C,w]=L,vu=-P.vel.x*C.fz+P.vel.z*C.fx,thrown=P.state==='down'||P.state==='hurt'&&Math.abs(vu)>6.5;if(thrown)return;
    const e=Math.sign(u),o=Math.abs(u)-TB.E;if(o>0){P.pos.x+=C.fz*e*o;P.pos.z-=C.fx*e*o;if(vu*e>0){P.vel.x+=C.fz*vu;P.vel.z-=C.fx*vu}}
    const g=C.k===0?w-6:C.k===3?-w-6:-1;if(g>0){const s=C.k===0?-1:1,va=P.vel.x*C.fx+P.vel.z*C.fz;P.pos.x+=C.fx*s*g;P.pos.z+=C.fz*s*g;if(va*s<0){P.vel.x-=C.fx*va;P.vel.z-=C.fz*va}}return}
  F.offT=(F.offT||0)+dt;if(P.pos.y>TB.Y-4.4&&isFinite(P.pos.y)&&(P.wasAir||F.offT<.3))return;
  const D=.2*F.S.hp,A=opp(F),dead=!F.isPlayer&&P.hp<=D*F.S.def*1.02;P.state='move';P.inv=0;P.conc=0;
  if(!dead){const [x,z,C]=tbAt(clamp(F.lastT||0,-60,60),0);P.pos.set(x,TB.Y+8,z);P.vel.set(0,0,0);P.vy=-6;P.wasAir=true;P.airTop=TB.Y+1;P.climb=P.arm=false;P.climbW=P.mant=0;F.tn=C;F.offT=0;if(F.isPlayer)G.snapCam=true}else F.tn=null;
  damage(A&&A!==F?A:FIGHTERS[0],F,D*(dead?3:1),_cbV.set(0,0,1).clone(),'down',P.pos.x,P.pos.y+3,P.pos.z);P.vel.set(0,0,0);P.vy=Math.min(P.vy,0);P.conc=0;P.inv=dead?0:.9;if(F.isPlayer)shake=Math.max(shake,.4)}
// ---- film camera: always beside, behind or in front of the train, moving with it ----
const TBS=['shoulder','foe','side','rear','front','orbit'];
function tbCam(dt){const A=FIGHTERS[0],st=G.state;if(!CB.S)cbShot(st==='intro'?'pass':'rear');let S=CB.S;S.t+=dt;if(st==='intro'&&S.k==='pass'&&S.t>2.3){cbShot('stand');S=CB.S;S.L=9}
  if(st==='fight'&&S.t>S.L){const L=TBS.filter(k=>k!==S.k);if(CB.shots%3===0)CB.side*=-1;cbShot(L[Math.random()*L.length|0]);S=CB.S}if(st==='end'&&S.k!=='hero'&&S.k!=='kill')cbShot('hero');
  const h=A.P.pos,E=opp(A),q=TB.q.K,C=A.tn&&A.tn.q===TB.q?A.tn:q[3],fx=C.fx,fz=C.fz,ex=E&&E!==A&&E.H.root.visible&&E.P.pos.y>TB.Y-5?E.P.pos:_cbV.set(h.x+fx*14,TB.Y,h.z+fz*14).clone(),D=Math.min(50,Math.hypot(ex.x-h.x,ex.z-h.z)),dx=(ex.x-h.x)/(D||1),dz=(ex.z-h.z)/(D||1),sd=CB.side,mx=(h.x+ex.x)/2,mz=(h.z+ex.z)/2,Y=TB.Y,p=_cl,l=camT;let fov=50;
  // a: along the train, b: across it, seen from a place
  const at=(v,x,z,a,b,y)=>v.set(x+fx*a-fz*b,y,z+fz*a+fx*b);
  switch(S.k){
    case'pass':{const H=q[0],R=q[1];p.set(H.x+H.fx*(34-S.t*17)-H.fz*sd*15,Y+3+S.t*1.4,H.z+H.fz*(34-S.t*17)+H.fx*sd*15);l.set(R.x,Y-1,R.z);fov=54;break}
    case'stand':at(p,h.x,h.z,-13+S.t*.8,4.5*sd,Y+5.6);at(l,h.x,h.z,22,0,Y+3.4);fov=48;break;
    case'shoulder':p.set(h.x-dx*13-fz*sd*4,h.y+7,h.z-dz*13+fx*sd*4);l.set(ex.x,ex.y+3.6,ex.z);break;
    case'foe':p.set(ex.x+dx*12-fz*sd*4.5,ex.y+4.6,ex.z+dz*12+fx*sd*4.5);l.set(h.x,h.y+4,h.z);fov=48;break;
    case'side':at(p,mx,mz,(S.t-1.5)*3,sd*(16+D*.45),Y+6.6);l.set(mx,Y+3,mz);fov=46;break;
    case'rear':at(p,mx,mz,-(20+D*.6),3*sd,Y+9);at(l,mx,mz,8,0,Y+2);fov=54;break;
    case'front':at(p,mx,mz,18+D*.6,-3.5*sd,Y+7.6);at(l,mx,mz,-6,0,Y+2.4);fov=50;break;
    case'kill':{const o=(CB.dead||A).P.pos,a=S.a+S.t*.3;p.set(o.x+Math.sin(a)*17,Math.max(Y,o.y)+6.5,o.z+Math.cos(a)*17);l.set(o.x,o.y+3.6,o.z);fov=46;break}
    case'hero':{const a=A.P.face+.45,R=19-Math.min(3,S.t*.6);p.set(h.x+Math.sin(a)*R,h.y+4.2,h.z+Math.cos(a)*R);l.set(h.x,h.y+4.4,h.z);fov=44;break}
    default:{const a=S.a+S.t*.42,R=15+D*.5;p.set(mx+Math.sin(a)*R,Y+8,mz+Math.cos(a)*R);l.set(mx,Y+3.4,mz)}}
  if(S.cut){CBC.p.copy(p);CBC.l.copy(l);S.cut=false}else{const k=1-Math.exp(-7*dt);CBC.p.lerp(p,k);CBC.l.lerp(l,k)}
  camera.position.copy(CBC.p);if(!SET.shake)shake=0;if(shake>0){for(const k of['x','y','z'])camera.position[k]+=(Math.random()-.5)*shake*1.1;shake=Math.max(0,shake-dt*1.8)}
  camera.lookAt(CBC.l);if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}return true}
