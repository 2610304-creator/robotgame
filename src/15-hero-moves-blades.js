// ---------- Chugo: brutal, weighty moves picked from the situation ----------
// d: length, a: impact, b: earliest chain, s: limb side, reach/hy: hit point ahead / height (x HSC), r: hit radius,
// kind: damage kind, react: how the target reacts, lunge: step-in speed, arm: punch (blade bonus applies), low: aims at the legs
const HMV={
  jab:   {d:.3, a:.09,b:.17,s:1, reach:2.1,hy:3.0,r:1.6,pow:14,dmg:38,kind:'light',react:'head',lunge:6,arm:1},
  cross: {d:.36,a:.12,b:.21,s:-1,reach:2.3,hy:3.0,r:1.8,pow:18,dmg:48,kind:'heavy',react:'head',lunge:8,arm:1},
  hook:  {d:.42,a:.15,b:.26,s:1, reach:2.0,hy:3.0,r:2.1,pow:22,dmg:56,kind:'heavy',react:'side',lunge:6,arm:1},
  knee:  {d:.44,a:.16,b:.28,s:1, reach:1.7,hy:2.0,r:1.8,pow:20,dmg:58,kind:'heavy',react:'body',lunge:8},
  upper: {d:.62,a:.2, b:.42,s:-1,reach:1.9,hy:3.1,r:2.0,pow:22,dmg:84,kind:'down',react:'launch',lunge:5,arm:1},
  round: {d:.64,a:.25,b:.44,s:1, reach:2.5,hy:2.9,r:2.4,pow:30,dmg:90,kind:'down',react:'push',lunge:7},
  lowkick:{d:.46,a:.17,b:.3,s:-1,reach:2.2,hy:.9, r:2.1,pow:16,dmg:58,kind:'heavy',react:'side',lunge:6,low:1},
  smash: {d:.7, a:.32,b:.52,s:1, reach:2.1,hy:2.6,r:2.4,pow:30,dmg:96,kind:'down',react:'crush',lunge:6,arm:1},
  rip:   {d:.9, a:.58,b:.86,s:1, reach:2.2,hy:2.8,r:2.2,pow:30,dmg:80,kind:'down',react:'push',lunge:8,arm:1,grab:.14},
  stomp: {d:.56,a:.25,b:.5, s:1, reach:1.9,hy:.5, r:2.2,pow:20,dmg:62,kind:'heavy',react:'stomp',lunge:6,low:1},
  drive: {d:.62,a:.22,b:.44,s:-1,reach:2.7,hy:3.0,r:2.3,pow:34,dmg:92,kind:'down',react:'push',lunge:14,arm:1},/* leaping power straight (superman punch) */
  front: {d:.52,a:.17,b:.36,s:1, reach:2.4,hy:2.4,r:2.0,pow:32,dmg:72,kind:'down',react:'push',lunge:13},
  legHit:{d:.84,a:.36,b:.6, s:1, reach:2.3,hy:2.4,r:2.2,pow:28,dmg:62,kind:'heavy',react:'body',lunge:9,arm:1},/* one leg gone: thrown forward off the knee (19a2) */
  air:   {d:.6, a:.1, b:.6, s:1, reach:1.6,hy:1.0,r:2.3,pow:28,dmg:76,kind:'down',react:'push',lunge:0,air:1}};
const HCHAIN={close:[['jab','knee','smash'],['hook','knee','upper']],mid:[['jab','cross','hook','drive'],['jab','cross','lowkick','smash']],far:[['cross','hook','drive'],['front','hook','smash']]};
// worth ripping an arm off? (an arm already beaten up, or the robot is nearly finished)
function canRip(O){return false;if(!O||!canSever(O))return false;const LB=limbState(O);return (!LB.arm1.cut&&LB.arm1.d>90)||(!LB['arm-1'].cut&&LB['arm-1'].d>90)||(O.P.hp<O.S.hp*.3&&!(LB.arm1.cut&&LB['arm-1'].cut))}
function startHero(F){F.tgtForce=true;const P=F.P;if(P.K<.9)return;if(P.blade)return startSword(F);if(!enUse(F,1))return;const O=opp(F),s=F.H.HSC,d=O?Math.hypot(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z)/s:99,air=P.pos.y>(P.gy||0)+1.2,sp=Math.hypot(P.vel.x,P.vel.z);
  let ch;if(air)ch=['air'];else if(O&&(O.P.state==='down'||O.P.state==='getup')&&d<3.6)ch=['stomp','stomp'];else if(sp>F.S.walk*1.15&&d>3)ch=['front','hook','drive'];else if(O&&O.P.state==='guard')ch=['lowkick','smash'];
  else{const set=d<2.7?HCHAIN.close:d<4.4?HCHAIN.mid:HCHAIN.far;ch=set[(P.combo|0)%2===0?0:Math.random()<.5?0:1].slice()}
  if(ch[ch.length-1]!=='drive'&&ch.length>2&&canRip(O)&&Math.random()<.65)ch[ch.length-1]='rip';
  if(!air&&legArm(F))ch=['legHit'];P.state='atkH';P.chain=ch;P.step=0;P.mv=ch[0];P.st=0;P.hitDone=false;P.queued=false;P.grab=null;steerFace(F);atkSide(F);heroWhoosh(P.mv);if(air){P.vy=Math.min(P.vy,-14)}}
function heroWhoosh(mv){try{const M=HMV[mv];if(M.arm)sfx.swing();else{bnoise(.14,.16,1800,2);tone(150,.12,'sine',.05,90)}}catch(e){}}
function updHero(F,dt){const P=F.P,inp=F.inp,s=F.H.HSC,M=HMV[P.mv],O=opp(F),f=fwd(F),/* an enemy's first blow is drawn back long enough to be seen (.3 s); the clip runs on the same clock */tell=CB.on&&!F.isPlayer&&P.step===0&&P.st<M.a&&M.a<.3?M.a/.3:1;P.st+=dt*tell;const u=P.st;
  if(M.air){if(u<.45){P.vel.x=f.x*15*s;P.vel.z=f.z*15*s;P.vy=Math.min(P.vy,-12)}else P.vel.multiplyScalar(Math.pow(.02,dt))}
  else if(u<(M.grab||M.a)+.03&&M.lunge){const dd=O?O.P.pos.distanceTo(P.pos):99;if(dd>(M.reach+.3)*s||M.lunge>=10){P.vel.x=f.x*M.lunge*s*tell;P.vel.z=f.z*M.lunge*s*tell}else{P.vel.x*=.6;P.vel.z*=.6}}
  else P.vel.multiplyScalar(Math.pow(.02,dt));
  // grab: seize the enemy and hold it in front of you until the yank
  if(M.grab&&!P.grab&&u>=M.grab&&u<M.grab+.1){for(const T of opponentsOf(F)){const dx=T.P.pos.x-P.pos.x,dz=T.P.pos.z-P.pos.z;if(Math.hypot(dx,dz)<(M.reach+1.6)*s&&T.P.hp>0&&T.P.state!=='down'&&T.P.state!=='getup'&&!(T.P.state==='ult'&&T.P.hp>0)){P.grab=T;try{clank(260,0,.14);clank(180,.04,.12)}catch(e){}break}}
    if(!P.grab){P.mv='hook';P.st=HMV.hook.a-.02;return}}
  if(P.grab&&u<M.a){const T=P.grab,TP=T.P;TP.state='hurt';TP.st=0;TP.hurtT=.6;TP.react='side';TP.vel.set(0,0,0);const gx=P.pos.x+f.x*(M.reach+.2)*s,gz=P.pos.z+f.z*(M.reach+.2)*s;TP.pos.x+=(gx-TP.pos.x)*Math.min(1,dt*14);TP.pos.z+=(gz-TP.pos.z)*Math.min(1,dt*14);TP.face=Math.atan2(-f.x,-f.z);if(Math.random()<.3)burst(gx,P.pos.y+2.8*s,gz,2,5,.6)}
  // active window: the hit lands the first frame it connects
  if(u>=M.a&&u<M.a+(M.air?.4:.08)&&!P.hitDone){const bld=M.arm&&F.H.BLD&&F.H.BLD.c>.8,rch=(M.reach+(bld?.8:0))*s,cx=P.pos.x+f.x*rch,cy=P.pos.y+M.hy*s,cz=P.pos.z+f.z*rch,r=M.r*s*(bld?1.3:1);
    let hit=false;const tg=P.grab?[P.grab]:opponentsOf(F);for(const T of tg)if(P.grab||hitTest(T,cx,cy,cz,r*.85)){const bl=!P.grab&&!M.low&&segBlocked(T,{x:P.pos.x,y:cy,z:P.pos.z},{x:T.P.pos.x,y:cy,z:T.P.pos.z});
      if(P.grab){T.P.state='move';limbHit(F,T,new V3(T.P.pos.x,T.P.pos.y+2.8*T.H.HSC,T.P.pos.z),f,999,{arm:1,force:1})}
      if(damage(F,T,M.dmg*(bld?1.3:1),f,bl?'block':M.kind,cx,cy,cz,M.react))hit=true}
    P.grab=null;
    if(hit||!M.air||u>M.a+.38){P.hitDone=true;const n=strike(cx,cy,cz,r,f.x,f.z,M.pow,M.kind==='down'?9:4);if(bld)bladeSfx(2);
      if(hit){if(M.kind==='down'){hitstop=Math.max(hitstop,.08);shake=Math.max(shake,.45)}else{hitstop=Math.max(hitstop,.05);shake=Math.max(shake,.18)}try{M.arm?sfx.hit():sfx.slam()}catch(e){}}
      else if(n){sfx.hit();hitstop=.04;shake=Math.max(shake,.12)}
      if(P.mv==='smash'||P.mv==='stomp'){puff(cx,P.pos.y+.3,cz,14,7,1.4);burst(cx,P.pos.y+.4,cz,12,8,1);fxStones(cx,P.pos.y,cz,8,8,.11)}}}
  if(M.air&&u>.15&&P.pos.y<=(P.gy||0)+.05){puff(P.pos.x,P.pos.y+.3,P.pos.z,10,6,1.2);P.state='move';P.step=0;return}
  if(inp.a&&u>.06)P.queued=true;
  if(u>=M.b&&P.queued&&P.step===P.chain.length-2&&hldTry(F,F.H.MIX?'slam':'swing'))return;
  if(u>=M.b&&P.queued&&P.step<P.chain.length-1){P.step++;P.mv=P.chain[P.step];P.st=0;P.hitDone=false;P.queued=false;P.grab=null;steerFace(F);atkSide(F);heroWhoosh(P.mv)}
  else if(u>=M.d){P.state='move';P.step=0;P.grab=null}}
// poses: heavy anticipation -> full-body extension -> recovery, guard up in between
function heroPose(F,setT){const P=F.P,M=HMV[P.mv]||HMV.jab,u=P.st,s=P.ms||M.s,o=-s,HIP=F.H.HIP,w=u<M.a,k=!w&&u<M.a+.14;let hy=HIP-.1;
  for(const q of[1,-1]){setT('sh'+q,-1.15,0,q*.1);setT('el'+q,-2.0);setT('th'+q,q===s?.15:-.25,0,q*.07);setT('kn'+q,.35)}setT('chest',.22);setT('neck',-.15);
  switch(P.mv){
    case 'jab':case 'cross':if(w){setT('chest',.2,s*.35);setT('sh'+s,-1.0,0,s*.15);setT('el'+s,-2.1)}else if(k){setT('chest',.35,-s*.6);setT('waist',.1,-s*.25);setT('sh'+s,-1.62,0,s*.02);setT('el'+s,-.04);setT('th'+o,-.5);setT('kn'+o,.5);setT('th'+s,.45);hy=HIP-.16}break;
    case 'hook':if(w){setT('chest',.15,s*.65);setT('sh'+s,-1.25,0,s*1.05);setT('el'+s,-1.4)}else if(k){setT('chest',.3,-s*.85);setT('waist',.1,-s*.35);setT('sh'+s,-1.55,0,-s*.3);setT('el'+s,-1.25);setT('th'+o,-.45)}break;
    case 'upper':if(w){hy=HIP-.35;setT('chest',.4,s*.35);setT('sh'+s,.2,0,s*.2);setT('el'+s,-1.9);for(const q of[1,-1]){setT('kn'+q,.75);setT('th'+q,-.35)}}
      else if(k){hy=HIP+.1;setT('chest',-.3,-s*.4);setT('sh'+s,-2.8,0,s*.05);setT('el'+s,-1.25);setT('neck',.25);setT('kn1',.08);setT('kn-1',.08);setT('ft'+s,-.4)}break;
    case 'knee':if(w){for(const q of[1,-1]){setT('sh'+q,-1.55,0,q*.05);setT('el'+q,-.5)}setT('th'+s,.35);setT('kn'+s,.6)}else if(k){setT('th'+s,-1.8,0,s*.05);setT('kn'+s,2.3);setT('ft'+s,.35);setT('chest',.55);for(const q of[1,-1]){setT('sh'+q,-.9,0,q*.05);setT('el'+q,-1.1)}hy=HIP+.05}break;
    case 'round':if(w){setT('hips',0,s*.5);setT('chest',.05,s*.45);setT('th'+s,-.9,0,s*.6);setT('kn'+s,1.9);setT('kn'+o,.35)}
      else if(k){setT('hips',0,-s*.9);setT('chest',-.1,-s*.5,-s*.45);setT('th'+s,-1.55,0,s*1.15);setT('kn'+s,.12);setT('ft'+s,.4);setT('th'+o,.1);setT('kn'+o,.25);setT('sh'+s,-.3,0,s*.7);setT('el'+s,-.6);setT('sh'+o,-.9,0,o*.6)}break;
    case 'drive':if(w){hy=HIP-.32;setT('chest',.3,s*.55);setT('waist',.1,s*.2);setT('sh'+s,.45,0,s*.25);setT('el'+s,-1.75);setT('sh'+o,-1.35,0,o*.2);setT('el'+o,-1.5);
        setT('th'+o,-.55,0,o*.1);setT('kn'+o,.95);setT('th'+s,.25);setT('kn'+s,.7);setT('ft'+o,-.2)}
      else if(k){hy=HIP+.12;setT('chest',.2,-s*.75);setT('waist',.05,-s*.3);setT('hips',0,-s*.2);setT('neck',-.15);setT('sh'+s,-1.62,0,s*.06);setT('el'+s,-.04);setT('sh'+o,-.6,0,o*.45);setT('el'+o,-1.7);
        setT('th'+o,-.95,0,o*.08);setT('kn'+o,1.25);setT('ft'+o,-.2);setT('th'+s,.75,0,s*.05);setT('kn'+s,.55);setT('ft'+s,.3)}
      else{setT('chest',.15,-s*.35);setT('sh'+s,-1.2,0,s*.1);setT('el'+s,-.6);setT('th'+o,-.4);setT('kn'+o,.6)}break;
    case 'lowkick':if(w){setT('hips',0,s*.35);setT('th'+s,.4,0,s*.25);setT('kn'+s,.9)}else if(k){setT('hips',0,-s*.55);setT('chest',.1,-s*.35);setT('th'+s,-.85,0,s*.45);setT('kn'+s,.15);setT('ft'+s,.2);setT('th'+o,.1)}break;
    case 'smash':if(w){for(const q of[1,-1]){setT('sh'+q,-3.05,0,q*.12);setT('el'+q,-.75)}setT('chest',-.35);setT('waist',-.15);setT('neck',.1);hy=HIP+.05}
      else if(k){for(const q of[1,-1]){setT('sh'+q,-.95,0,q*.06);setT('el'+q,-.2)}setT('chest',.75);setT('waist',.3);setT('neck',-.35);setT('th'+s,-.7);setT('kn'+s,.9);setT('th'+o,.35);setT('kn'+o,.4);hy=HIP-.4}break;
    case 'rip':if(u<M.grab){for(const q of[1,-1]){setT('sh'+q,-1.3,0,q*.05);setT('el'+q,-1.2)}setT('chest',.3)}
      else if(w){for(const q of[1,-1]){setT('sh'+q,-1.5,0,q*.02);setT('el'+q,-.35)}setT('chest',.25,s*.2);setT('th'+o,-.3);setT('kn'+o,.4);hy=HIP-.15}
      else if(k){setT('sh'+s,.55,0,s*.35);setT('el'+s,-1.7);setT('sh'+o,-1.4,0,o*.1);setT('el'+o,-.3);setT('chest',-.35,s*.7);setT('waist',-.1,s*.3);setT('th'+s,.35);setT('th'+o,-.55);setT('kn'+o,.55);hy=HIP-.12}break;
    case 'stomp':if(w){setT('th'+s,-1.5,0,s*.05);setT('kn'+s,2.0);setT('ft'+s,.3);setT('chest',.35);for(const q of[1,-1]){setT('sh'+q,-.5,0,q*.45);setT('el'+q,-1.0)}hy=HIP+.05}
      else if(k){setT('th'+s,-.45);setT('kn'+s,.35);setT('ft'+s,-.1);setT('th'+o,.35);setT('kn'+o,.7);setT('chest',.6);for(const q of[1,-1]){setT('sh'+q,-.3,0,q*.5);setT('el'+q,-.8)}hy=HIP-.3}break;
    case 'front':if(w){setT('th'+s,-1.4);setT('kn'+s,2.0);setT('chest',-.05)}else if(k){setT('th'+s,-1.6);setT('kn'+s,.05);setT('ft'+s,-.5);setT('chest',-.35);for(const q of[1,-1]){setT('sh'+q,.3,0,q*.4);setT('el'+q,-.9)}setT('th'+o,.15);setT('kn'+o,.3)}break;
    case 'air':setT('th'+s,-1.45);setT('kn'+s,.05);setT('ft'+s,-.4);setT('th'+o,-1.3);setT('kn'+o,2.1);setT('chest',-.2);for(const q of[1,-1]){setT('sh'+q,.55,0,q*.6);setT('el'+q,-.5)}hy=HIP;break}
  return hy}
// ---------- Chugo attack 2: blade fighting in the style of the live-action robot films ----------
// heavy coils and full-body follow-through, leaping chops, impaling an enemy and lifting it on the blade
const SMV={
  slashR:{d:.56,a:.2, b:.34,s:-1,reach:3.0,hy:2.8,r:2.4,pow:22,dmg:70,kind:'heavy',react:'side',lunge:9,blk:1},
  slashL:{d:.56,a:.2, b:.34,s:1, reach:3.0,hy:2.8,r:2.4,pow:22,dmg:70,kind:'heavy',react:'side',lunge:9,blk:1},
  slashDown:{d:.8,a:.4, b:.6, s:-1,reach:2.9,hy:2.6,r:2.6,pow:30,dmg:105,kind:'down',react:'push',lunge:11,blk:1,leap:13},
  sweep:{d:.95,a:.36,b:.66,s:1, reach:0,hy:2.6,r:4.9,pow:34,dmg:84,kind:'down',react:'push',lunge:0,aoe:1,spin:1},
  heart:{d:1.0,a:.3, b:.86,s:-1,reach:3.3,hy:3.0,r:1.6,pow:20,dmg:120,kind:'heavy',react:'body',lunge:15,pin:1},
  limb: {d:.6, a:.24,b:.42,s:-1,reach:3.0,hy:1.1,r:1.9,pow:18,dmg:52,kind:'heavy',react:'side',lunge:10,limb:1},
  airSlam:{d:.7,a:99,b:.6,s:-1,reach:2.6,hy:.6,r:5.2,pow:40,dmg:120,kind:'down',react:'push',lunge:0,aoe:1,air:1},
  cleave:{d:1.1,a:.5, b:.86,s:-1,reach:2.7,hy:2.5,r:2.5,pow:42,dmg:170,kind:'down',react:'cleave',lunge:6,exec:1,leap:9}};
function resolveSM(mv,O){if(mv==='cleave'&&!(O&&O.P.hp<=balExec(O)))return 'slashDown';return mv}
function startSword(F){F.tgtForce=true;const P=F.P;if(P.K<.9||P.mode!=='robot')return;if(!enUse(F,1.5))return;const O=opp(F),s=F.H.HSC,d=O?Math.hypot(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z)/s:99;
  if(P.pos.y>(P.gy||0)+1.2){if(!P.blade){P.blade=true;bladeSfx(1)}P.state='atkS';P.chain=['airSlam'];P.step=0;P.mv='airSlam';P.st=0;P.hitDone=false;P.queued=false;P.pin=null;P.slamT=0;P.vy=Math.max(P.vy,6);steerFace(F);P.ms=1;try{sfx.swing()}catch(e){}return}
  const around=opponentsOf(F).filter(T=>T.P.hp>0&&Math.hypot(T.P.pos.x-P.pos.x,T.P.pos.z-P.pos.z)<5.4*s).length;let ch;
  if(around>=2)ch=['sweep','slashDown'];
  else if(O&&O.P.hp<=balExec(O)&&d<5)ch=['slashR','cleave'];
  else if(O&&(O.P.state==='down'||O.P.state==='getup'))ch=['slashDown'];
  else if(d>4.6)ch=Math.random()<.6?['heart']:['slashDown','slashR'];
  else{const C=[['slashR','slashL','heart'],['slashR','limb','slashDown'],['slashL','slashR','limb','cleave'],['limb','slashL','heart']];ch=C[hldTry(F,'skew',null,1)?Math.random()<.5?0:3:Math.random()*C.length|0].slice()}/* the hold is ready again: a chain that ends in the thrust */
  if(!P.blade){P.blade=true;bladeSfx(1)}P.bladeT=3.2;
  P.state='atkS';P.chain=ch;P.step=0;P.mv=resolveSM(ch[0],O);P.st=0;P.hitDone=false;P.queued=false;P.leapt=false;P.pin=null;steerFace(F);atkSide(F);try{sfx.swing()}catch(e){}}
const _bt=new V3();
// does this swing reach T? slashes sample a horizontal arc in front, chops a vertical arc, thrusts a straight line
function swordReach(F,M,T,f){const P=F.P,s=F.H.HSC,ts=T.H.HSC,dx=T.P.pos.x-P.pos.x,dz=T.P.pos.z-P.pos.z,dd=Math.hypot(dx,dz);if(dd>(M.reach+2.5)*s+1.5*ts)return false;
  const r=.95*s,y0=Math.min(P.pos.y,(P.gy??P.pos.y)+1.5*s),fx=f.x,fz=f.z,rx=fz,rz=-fx,R=(M.reach+.5)*s;
  if(M.pin||M.limb){for(let k=0;k<=8;k++){const d=s*.8+(R+.8*s-s*.8)*k/8;for(const o of[-.45,0,.45])if(hitTest(T,P.pos.x+fx*d+rx*o*s,y0+M.hy*s,P.pos.z+fz*d+rz*o*s,r*1.15))return true}return false}
  if(P.mv==='slashDown'||P.mv==='cleave'){for(let k=0;k<=8;k++){const a=k/8*PI*.5,d=s+Math.sin(a)*(R-s),y=y0+(.5+4.3*Math.cos(a))*s;if(hitTest(T,P.pos.x+fx*d,y,P.pos.z+fz*d,r*1.1))return true}return false}
  for(let k=0;k<=10;k++){const a=-1.05+2.1*k/10;for(const dist of[R*.55,R]){const x=P.pos.x+(fx*Math.cos(a)+rx*Math.sin(a))*dist,z=P.pos.z+(fz*Math.cos(a)+rz*Math.sin(a))*dist;if(hitTest(T,x,y0+M.hy*s,z,r))return true}}return false}
function updSword(F,dt){const P=F.P,s=F.H.HSC,M=SMV[P.mv],O=opp(F),f=fwd(F),inp=F.inp;P.st+=dt;const u=P.st;P.bladeT=3.2;
  if(M.air){if(!P.hitDone){faceOpp(F,.3);if(u<.22){P.vel.multiplyScalar(Math.pow(.05,dt));P.vy=Math.max(P.vy,2)}else{P.vy=Math.min(P.vy,-48*Math.sqrt(s));P.vel.x=f.x*7*s;P.vel.z=f.z*7*s}
      if(u>.22&&P.pos.y<=(P.gy||0)+.08){P.hitDone=true;P.slamT=u;airSlamHit(F)}else if(u>3){P.state='move'}}
    else{P.vel.multiplyScalar(Math.pow(.002,dt));if(u-P.slamT>M.d)P.state='move'}return}
  if(M.leap&&!P.leapt&&u>M.a*.35){P.leapt=true;P.vy=M.leap*Math.sqrt(s);puff(P.pos.x,P.pos.y+.2,P.pos.z,8,5,1)}
  if(M.spin){if(u<M.a+.3)P.face+=PI*2/(M.a+.3)*dt;P.vel.multiplyScalar(Math.pow(.03,dt))}
  else if(u<M.a+.03&&M.lunge){const dd=O?O.P.pos.distanceTo(P.pos):99;if(dd>(M.reach+.3)*s||M.lunge>=14||M.leap){P.vel.x=f.x*M.lunge*s;P.vel.z=f.z*M.lunge*s}else{P.vel.x*=.6;P.vel.z*=.6}}
  else P.vel.multiplyScalar(Math.pow(.02,dt));
  // blade-tip sparks through the cut
  if(u>M.a-.08&&u<M.a+.12){const ms=P.ms||M.s,g=F.H.BL&&F.H.BL[ms];if(g&&g.visible){g.updateMatrixWorld(true);g.localToWorld(_bt.set(0,-2.1,0));burst(_bt.x,_bt.y,_bt.z,1,3,.5);if(M.spin){F.H.BL[-ms].localToWorld(_bt.set(0,-2.1,0));burst(_bt.x,_bt.y,_bt.z,1,3,.5)}}}
  // active window: the blade sweeps a whole arc (or thrust line) over several frames; each enemy is hit once per swing
  if(u<M.a-.05){P.hitSet=null;P.swFx=false}
  if(u>=M.a-.04&&u<M.a+.12&&!P.hitDone){if(!P.hitSet)P.hitSet=new Set();if(u>=M.a+.1)P.hitDone=true;const rch=M.reach*s,cx=P.pos.x+f.x*rch,cy=P.pos.y+M.hy*s,cz=P.pos.z+f.z*rch;let any=false;
    for(const T of opponentsOf(F)){const tp=T.P,ts=T.H.HSC;if(P.hitSet.has(T)||tp.hp<=0)continue;let hitIt,dir=f;
      if(M.aoe){const dx=tp.pos.x-P.pos.x,dz=tp.pos.z-P.pos.z,dist=Math.hypot(dx,dz);hitIt=dist<M.r*s+1.1*ts&&Math.abs(tp.pos.y-P.pos.y)<4*s;if(hitIt&&dist>.01)dir=new V3(dx/dist,0,dz/dist)}
      else hitIt=swordReach(F,M,T,f);
      if(!hitIt)continue;P.hitSet.add(T);
      if(M.limb&&canSever(T)){const LB=limbState(T),armOk=!LB.arm1.cut||!LB['arm-1'].cut,arm=armOk&&Math.random()<.5;limbHit(F,T,new V3(tp.pos.x,tp.pos.y+(arm?2.8:.9)*ts,tp.pos.z),f,999,{force:1,arm,low:!arm,blade:1})}
      let dmg=M.dmg;if(M.exec&&tp.hp<=balExec(T))dmg=tp.hp/(T.S.def*(F.S.atk||1))+3;
      const bl=M.blk&&segBlocked(T,{x:P.pos.x,y:cy,z:P.pos.z},{x:tp.pos.x,y:cy,z:tp.pos.z});
      if(damage(F,T,dmg,dir,bl?'block':M.kind,cx,cy,cz,P.mv==='slashDown'&&(tp.state==='down'||tp.state==='getup')&&!tp.thr?'stomp':M.react)){any=true;if(tp.hp<=0&&(M.exec||((P.mv==='slashR'||P.mv==='slashL'||P.mv==='sweep')&&Math.random()<.6)))bisect(T,dir,!M.exec||Math.random()<.35);else if(M.pin&&tp.hp>0&&!P.pin){P.pin=T;P.pk=1;try{clank(700,0,.15);clank(320,.05,.15)}catch(e){}}}}
    if(!P.swFx&&u>=M.a){P.swFx=true;strike(cx,cy,cz,M.r*s,f.x,f.z,M.pow,M.kind==='down'?9:4);burst(cx,cy,cz,10,12,.9);bladeSfx(2);if(M.leap)puff(cx,P.pos.y+.3,cz,14,7,1.5)}
    if(any){burst(cx,cy,cz,18,12,.9);hitstop=Math.max(hitstop,M.kind==='down'||M.pin?.09:.05);shake=Math.max(shake,M.kind==='down'?.55:.28);try{sfx.hit()}catch(e){}}}
  // impaled: the enemy hangs on the blade, gets lifted, then the blades are ripped out
  if(P.pin&&P.pk){P.pk=0;if(hldTry(F,'skew',P.pin))return}// over his head and down behind him (18c); without room for it the enemy is only lifted
  if(P.pin){const T=P.pin,tp=T.P;if(u<.74&&tp.hp>0){const lift=ss(M.a,.66,u)*2.2*s,bx=P.pos.x+f.x*(M.reach-.2)*s,bz=P.pos.z+f.z*(M.reach-.2)*s;
      tp.state='hurt';tp.st=0;tp.hurtT=.4;tp.react='body';tp.vel.set(0,0,0);tp.vy=0;tp.wasAir=true;tp.pos.x+=(bx-tp.pos.x)*Math.min(1,dt*16);tp.pos.z+=(bz-tp.pos.z)*Math.min(1,dt*16);tp.pos.y=(P.gy||P.pos.y)+lift;tp.face=Math.atan2(-f.x,-f.z);
      if(Math.random()<.35)burst(bx,P.pos.y+3*s+lift,bz,2,5,.6)}
    else{tp.hurtT=0;if(tp.hp>0)damage(F,T,40,f,'down',tp.pos.x,tp.pos.y+2*T.H.HSC,tp.pos.z,'push');try{sfx.slam()}catch(e){}shake=Math.max(shake,.4);P.pin=null}}
  if(inp.a&&u>.08)P.queued=true;
  if(u>=M.b&&P.queued&&!P.pin&&P.step<P.chain.length-1){P.step++;P.mv=resolveSM(P.chain[P.step],O);P.st=0;P.hitDone=false;P.queued=false;P.leapt=false;steerFace(F);atkSide(F);try{sfx.swing()}catch(e){}}
  else if(u>=M.d){P.state='move';P.step=0;P.pin=null}}
// the jumping strike lands: one blade driven into the ground, shockwave, fire and sparks all around
function airSlamHit(F){const P=F.P,s=F.H.HSC,f=fwd(F),M=SMV.airSlam,cx=P.pos.x+f.x*.8*s,cz=P.pos.z+f.z*.8*s,cy=P.pos.y;let any=false;
  for(const T of opponentsOf(F)){const tp=T.P,dx=tp.pos.x-cx,dz=tp.pos.z-cz,d=Math.hypot(dx,dz);if(tp.hp<=0||d>M.r*s+1.1*T.H.HSC||Math.abs(tp.pos.y-cy)>4*s)continue;
    const dir=d>.01?new V3(dx/d,0,dz/d):f;const near=d<2.4*s;if(damage(F,T,M.dmg*(near?1.4:1),dir,'down',tp.pos.x,tp.pos.y+1.5*T.H.HSC,tp.pos.z,'push')){any=true;tp.vy=Math.max(tp.vy,10)}}
  strike(cx,cy+.5,cz,3*s,f.x,f.z,M.pow,10);burst(cx,cy+.4,cz,24,9,1.1);sparks2(cx,cy+.3,cz,0,.5,0,60,10,1.1);
  for(let k=0;k<26;k++){const a=k/26*6.283+Math.random()*.2,r=(3.2+Math.random()*.6)*s;fireFx(cx+Math.cos(a)*r,cy+.4,cz+Math.sin(a)*r,1.4*s,2)}
  
  hitstop=Math.max(hitstop,any?.09:.05);shake=Math.max(shake,.75);try{sfx.slam();bladeSfx(2);bnoise(.4,.35,300,1)}catch(e){}}
// cut an enemy in half down the line of the attack: two clipped copies of the robot fall apart as rigid bodies
function bisect(T,f,horiz){try{const H=T.H,pos=T.P.pos,s=H.HSC;if(!PHYS.ok||T.split)return;H.root.updateMatrixWorld(true);
  {const B=RB.F.get(T);if(B)for(const r of B.R)if(r.on)rbOff(B,r)}// parts that are drawn in groups (20d) are switched off one by one: on again, or the halves would be copied unseen
  // vertical: down the line of the cut; horizontal: across the waist
  const wy=horiz&&H.bn&&H.bn.waist?H.bn.waist.getWorldPosition(new V3()).y:pos.y+2*s,n=horiz?new V3(0,1,0):new V3(f.z,0,-f.x),d0=horiz?wy:n.dot(pos),orig=[];H.root.traverse(o=>{if(o.isMesh)orig.push(o)});
  // 1 / -1: whole mesh on that side, 2: crosses the cut -> clipped into both halves, 0: hidden
  const side=orig.map(o=>{let v=o;while(v&&v!==H.root){if(!v.visible)return 0;v=v.parent}const g=o.geometry;if(!g.boundingSphere&&g.computeBoundingSphere)g.computeBoundingSphere();
    const bs=g.boundingSphere,c=bs?bs.center.clone().applyMatrix4(o.matrixWorld):o.getWorldPosition(new V3()),r=bs?bs.radius*o.matrixWorld.getMaxScaleOnAxis():0,dd=n.dot(c)-d0;
    return Math.abs(dd)<r*.55?2:dd>=0?1:-1});
  renderer.localClippingEnabled=true;
  const halves=[];for(const sg of[1,-1]){const ud=[];H.root.traverse(o=>{ud.push(o.userData);o.userData={}});/* three copies userData as JSON, textures and all: that froze the game for most of a second */let g;try{g=H.root.clone(true)}finally{let q=0;H.root.traverse(o=>{o.userData=ud[q++]})}const off=sg*.12*s,plane=new THREE.Plane(n.clone().multiplyScalar(sg),-sg*(d0+off));let k=0;const CM=new Map();
    let used=false;g.traverse(o=>{if(!o.isMesh)return;const src=orig[k],sd=side[k++];wearCopy(o,src);if(src.onBeforeRender===MECH_ON){o.onBeforeRender=MECH_ON;o.onAfterRender=src.onAfterRender}if(sd===2){used=true;const cl=m=>{let c=CM.get(m);if(!c){c=m.clone();c.clippingPlanes=[plane];c.side=THREE.DoubleSide;CM.set(m,redetail(c))}return c};o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material)}else if(sd!==sg)o.visible=false});
    g.position.addScaledVector(n,off);scene.add(g);g.updateMatrixWorld(true);
    // the cut plane rides with the half (clipping planes are in world space, so re-place it every frame)
    const local=plane.clone().applyMatrix4(new THREE.Matrix4().copy(g.matrixWorld).invert());halves.push([g,sg,used?{plane,local}:null])}
  H.root.visible=false;T.split=true;T.halves=[];
  for(const[g,sg,cut]of halves){g.updateMatrixWorld(true);const B=localBox(g),gy=groundAt(g.position.x,g.position.z,g.position.y+2);if(g.position.y+B.min.y<gy+.05){g.position.y=gy+.05-B.min.y;g.updateMatrixWorld(true)}const nd={grp:g,small:true,phys:true,t:-2,h:1,kind:'frag',cut,sg,keep:true};DEBRIS.push(nd);T.halves.push(nd);rbAdd(nd,{root:g,wear:T.H.wear},true);
    physAdd(nd,'deb',{p:g.position,q:g.quaternion,shapes:[boxShape(B,.42,1)],v:horiz?{x:f.x*(sg>0?6:1),y:sg>0?4.5:0,z:f.z*(sg>0?6:1)}:{x:n.x*sg*3.6+f.x*1.5,y:2.6,z:n.z*sg*3.6+f.z*1.5},w:horiz?{x:f.z*(sg>0?6:-2.5),y:(Math.random()-.5)*2,z:-f.x*(sg>0?6:-2.5)}:{x:-f.x*sg*5,y:(Math.random()-.5)*.6,z:-f.z*sg*5},ccd:true,gm:6,rad:2,temp:true,fr:.9,rs:.05,ld:.1,ad:.6,grp:PG_H,sync:cut?(r=>{grpSync(g)(r);g.updateMatrixWorld(true);cut.plane.copy(cut.local).applyMatrix4(g.matrixWorld)}):grpSync(g)}).retT=7}
  // the cut line: a sheet of sparks and molten drips down the middle
  if(horiz){for(let k=0;k<8;k++){const a=k/8*6.283;burst(pos.x+Math.cos(a)*1.2*s,wy,pos.z+Math.sin(a)*1.2*s,6,9,1);fireFx(pos.x+Math.cos(a)*s,wy,pos.z+Math.sin(a)*s,1.2,1)}sparks2(pos.x,wy,pos.z,f.x,.3,f.z,60,12,1.2)}
  else for(let y=0;y<5;y++){const yy=pos.y+(.5+y)*s;burst(pos.x,yy,pos.z,10,9,1);fireFx(pos.x+n.x*.2,yy,pos.z+n.z*.2,1.3,1)}puff(pos.x,pos.y+1,pos.z,16,7,1.6);
  hitstop=Math.max(hitstop,.06);shake=Math.max(shake,.7);try{clank(1000,0,.2);clank(1500,.04,.15);sfx.crash();sfx.slam()}catch(e){}}catch(e){}}
// dual arm-blade poses (blades run along the forearms past the fists). Built from two-sword guards: the crossed
// "X" guard, the open guard and the high/low/side guards, with fanning two-blade sweeps, twin chops and twin thrusts.
// Anatomy: elbows only bend one way, knees only forward, lunges put the bent front knee over the foot and the back leg long,
// twists come from hips+waist+chest together. No kicks: the legs only carry weight.
function swordPose(F,setT){const P=F.P,M=SMV[P.mv]||SMV.slashR,u=P.st,s=P.ms||M.s,o=-s,HIP=F.H.HIP,w=u<M.a,k=!w&&u<M.a+.16;let hy=HIP-.28;
  const arm=(q,x,out,e)=>{setT('sh'+q,x,0,q*out);setT('el'+q,e)},both=(x,out,e)=>{arm(1,x,out,e);arm(-1,x,out,e)},
    lunge=(fr,d)=>{setT('th'+fr,-.6-.45*d,0,fr*.12);setT('kn'+fr,.7+.55*d);setT('ft'+fr,-.15-.2*d);setT('th'+(-fr),.25+.4*d,0,-fr*.14);setT('kn'+(-fr),.45-.25*d);setT('ft'+(-fr),.1+.25*d)},
    squat=(d)=>{for(const q of[1,-1]){setT('th'+q,-.35-.5*d,0,q*.24);setT('kn'+q,.6+.9*d);setT('ft'+q,-.2-.3*d)}};
  if(M.air){if(!P.hitDone){// both blades cocked high behind the head, knees tucked
      both(-2.9,.18,-.35);setT('chest',-.4);setT('waist',-.15);setT('neck',.2);for(const q of[1,-1]){setT('th'+q,-1.0,0,q*.18);setT('kn'+q,1.6);setT('ft'+q,-.3)}return HIP}
    // landed: one knee down, both blades driven into the ground in front
    both(-1.05,.12,-.05);setT('chest',.85);setT('waist',.35);setT('neck',-.4);
    setT('th'+s,-1.35,0,s*.15);setT('kn'+s,2.0);setT('ft'+s,-.55);setT('th'+o,.4);setT('kn'+o,1.6);setT('ft'+o,-.2);return HIP-.95}
  // base: crossed-blade guard (X in front of the chest), low wide stance, lead foot forward
  lunge(s,.25);setT('chest',.18,s*.2);setT('waist',.06);setT('neck',-.2);both(-1.15,-.5,-1.0);
  switch(P.mv){
    case 'slashR':case 'slashL':// fanning double sweep: both blades wind to one side, then whip across together
      if(w){hy=HIP-.35;setT('chest',.12,s*.95);setT('waist',.05,s*.4);setT('hips',0,s*.25);arm(s,-1.25,1.2,-.12);arm(o,-1.3,-.75,-.4);lunge(o,.35)}
      else if(k){hy=HIP-.42;setT('chest',.25,-s*1.05);setT('waist',.1,-s*.45);setT('hips',0,-s*.35);arm(s,-1.4,-.6,-.06);arm(o,-1.25,1.15,-.1);lunge(s,.75)}
      else{setT('chest',.2,-s*.55);arm(s,-1.1,-.4,-.35);arm(o,-1.0,.8,-.3);lunge(s,.5)}break;
    case 'slashDown':// twin overhead chop with a leap
      if(u<M.a*.35){hy=HIP-.5;squat(.7);setT('chest',.45);both(.35,.25,-.35)}
      else if(w){hy=HIP-.05;setT('chest',-.35);setT('waist',-.12);setT('neck',.18);both(-2.85,.15,-.25);for(const q of[1,-1]){setT('th'+q,-.7,0,q*.12);setT('kn'+q,1.25)}}
      else if(k){hy=HIP-.55;setT('chest',.85);setT('waist',.35);setT('neck',-.35);both(-.7,.14,-.05);lunge(s,1)}
      else{setT('chest',.45);both(-.85,.25,-.25);lunge(s,.7)}break;
    case 'sweep':// spinning wheel: arms snap from the X guard out wide and level
      if(u<M.a*.5){hy=HIP-.45;squat(.5);both(-1.1,-.6,-.6);setT('chest',.4)}
      else{hy=HIP-.4;both(-.2,1.5,0);squat(.45);setT('chest',.15);setT('waist',.05)}break;
    case 'heart':// twin thrust: both blades pulled to the hips, driven straight in, the enemy lifted, then ripped out with a step back
      if(w){hy=HIP-.38;setT('chest',.12,s*.15);both(.35,.22,-1.9);lunge(s,.2);setT('th'+o,.1);setT('kn'+o,.85)}
      else if(u<M.a+.12){hy=HIP-.5;setT('chest',.4);setT('waist',.12);both(-1.5,-.06,-.02);lunge(s,1)}
      else if(P.pin||u<.74){hy=HIP-.25;setT('chest',-.22);setT('neck',.15);both(-2.1,.05,-.1);lunge(s,.55)}
      else{hy=HIP-.3;setT('chest',.15);both(-.6,.65,-.95);lunge(s,.15);setT('th'+o,.35);setT('kn'+o,.7)}break;
    case 'limb':// drop to one knee and scissor both blades low across the legs
      if(w){hy=HIP-.55;setT('chest',.45,s*.6);arm(s,.3,.6,-.4);arm(o,-.6,-.5,-.6);setT('th'+o,-.85,0,o*.1);setT('kn'+o,1.1);setT('th'+s,.35);setT('kn'+s,.6)}
      else if(k){hy=HIP-.9;setT('chest',.8,-s*.6);setT('waist',.3);arm(s,-.7,-.55,-.05);arm(o,-.4,.9,-.1);setT('th'+o,-1.25,0,o*.1);setT('kn'+o,1.6);setT('th'+s,.55);setT('kn'+s,1.4);setT('ft'+s,.3)}
      else{hy=HIP-.6;setT('chest',.55);arm(s,-.8,-.3,-.3);arm(o,-.6,.6,-.3);setT('th'+o,-1.0);setT('kn'+o,1.2);setT('th'+s,.4);setT('kn'+s,.9)}break;
    case 'cleave':// execution: both blades high overhead, one huge vertical X-cut through the body
      if(w){hy=HIP+.05;setT('chest',-.55);setT('waist',-.2);setT('neck',.2);both(-2.8,-.12,-.3);for(const q of[1,-1]){setT('th'+q,-.55,0,q*.12);setT('kn'+q,1.0)}}
      else if(k){hy=HIP-.6;setT('chest',1.0);setT('waist',.45);setT('neck',-.45);both(-.55,.35,-.05);lunge(s,1)}
      else{setT('chest',.55);both(-.75,.45,-.25);lunge(s,.75)}break}
  return hy}
function startA(F){const P=F.P;if(P.K<.9)return;return startHero(F)/* every robot fights with the same martial-arts moveset */;P.state='atkA';P.st=0;P.step=0;P.hitDone=false;P.queued=false;steerFace(F);sfx.swing()}
function startDash(F){const P=F.P;P.state='dash';P.st=0;P.hitDone=false;P.bCd=1.1;const O=opp(F),d=O.P.pos.distanceTo(P.pos);
  if(!G.free&&O.P.hp>0&&d<24)P.face=Math.atan2(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z);else if(F.isPlayer&&F.inp.mag>.3)P.face=Math.atan2(F.inp.x,F.inp.z);else if(d<24)P.face=Math.atan2(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z);
  if(P.pos.y<(P.gy||0)+.01)P.vy=3;sfx.dash();puff(P.pos.x,P.pos.y+.2,P.pos.z,8,6)}
// enemy inside fist range (cannon mode drops back to fists for close hits)
function nearPunch(F){const O=opp(F);if(!O||O.P.hp<=0||G.state!=='fight')return false;return Math.hypot(O.P.pos.x-F.P.pos.x,O.P.pos.z-F.P.pos.z)<3.9*F.H.HSC+1}
function startUlt(F){const P=F.P;P.state='ult';P.st=0;P.ucd=F.S.ucd;P.fcd=0;P.shots=0;P.more=false;P.vel.set(0,0,0);sfx.ult();shake=Math.max(shake,.25);}
function toggleTf(F){const P=F.P;if(CHUGO_CAR_ONLY&&F.type==='speed'&&P.mode==='car')return;/* Chugo stays a car for now */if(P.mode==='robot'&&(P.legLost||P.armLost))return;
  if(P.mode==='robot'){P.mode='car';P.can=false;P.blade=false;P.gun=false;P.carSpd=Math.max(Math.hypot(P.vel.x,P.vel.z),0);P.state='move'}
  else{P.mode='robot';const f=fwd(F),v=Math.max(0,P.carSpd)*.85;P.vel.set(f.x*v,0,f.z*v);P.tfMo=v>4?1.4:0;P.state='move'}/* keep the car's momentum: the robot skids out of the transformation instead of stopping dead */
  if(F.isPlayer){$('bB').classList.remove('on2');document.body.classList.toggle('car',P.mode==='car');$('modeT').textContent=P.mode==='car'?(F.kit==='mixer'?'레미콘':'자동차'):'로봇';$('bA').textContent=P.mode==='car'?'부스트':'공격1'}
  sfx.tf();shake=Math.max(shake,.12)}

