// ---------- throws (V372): a killing or finishing blow sends the enemy flying down the avenue ----------
// Only the hero throws, only in the fight on the avenue. Chugo's blows send them flat and far, Slabshot's high and heavy. The body flies, slides
// on its back in sparks, staggers one of its own side, and ends at a wall or pylon with a second blow. P.thr holds the flight, null otherwise.
const THR={pyT:-99,spd:{speed:36,mixer:41},vy:{speed:9,mixer:14},drag:.15,end:4,max:2.6,gap:3,seg:[-1.6,-3.3]};
const thrHero=(A,T)=>CB.on&&!CB.tr&&A===FIGHTERS[0]&&T!==A&&T.P.mode==='robot'&&T.P.K>.95;
// does this blow throw? every killing one (a cut in two excepted) and one that knocks back (react push: he is on the floor and out of the chain anyway), the latter not more often than every THR.gap s
function thrWanted(A,T,kind,react){if(!thrHero(A,T)||react==='cleave'||react==='stomp')return false;const a=A.P;if(T.P.hp<=0)return kind!=='chip';
  return react==='push'&&time-(a.thrT??-99)>THR.gap}
function thrStart(A,T,dir){const P=T.P,h=Math.hypot(dir.x,dir.z)||1,ty=A.type==='mixer'?'mixer':'speed',m=clamp(1.15-.1*massOf(T)/2,.85,1.1),v=THR.spd[ty]*m*(A.P.mode==='car'?clamp((A.P.carSpd||0)/38,.8,1.2):1);
  let a=Math.atan2(dir.x/h,dir.z/h),best=null,bd=.35;const see=(x,z,far,w)=>{const dx=x-P.pos.x,dz=z-P.pos.z,d=Math.hypot(dx,dz);if(d<5||d>far)return;let q=Math.atan2(dx,dz)-a;q=Math.atan2(Math.sin(q),Math.cos(q));if(Math.abs(q)+w<bd){bd=Math.abs(q)+w;best=q}};
  // a slight turn towards something it can really reach: another enemy, else a pylon
  for(const E of FIGHTERS)if(E!==T&&E!==A&&E.P.hp>0&&E.H.root.visible)see(E.P.pos.x,E.P.pos.z,22,0);
  if(best===null){const [r]=cbR(P.pos.x,P.pos.z),i=Math.round((r-GAV.R0)/GAV.L-.5);for(let k=i-1;k<=i+1;k++)for(const e of[1,-1]){const q=cbP(GAV.R0+(k+.5)*GAV.L,e*GAV.PX);see(q[0],q[1],30,0)}}
  if(best!==null)a+=clamp(best,-.35,.35);
  P.thr={by:A,hit:null,t:0,d:0,air:true,cars:new Set()};P.vel.set(Math.sin(a)*v,0,Math.cos(a)*v);P.vy=THR.vy[ty];P.faceTo=a+PI;P.react='push';P.spinV=0;P.kb=0;A.P.thrT=time;
  if(P.hp<=0)P.deathT=1.15;fxDust(P.pos.x,P.gy+.05,P.pos.z,4,.8)}
const thrNear=p=>clamp(1-FIGHTERS[0].P.pos.distanceTo(p)/70,.15,1);
// after the robot has moved: hit/vn the wall it met and how fast
function thrTick(F,dt,hit,vn){const P=F.P,T=P.thr;if(!T)return;if(P.state!=='down'||P.exploded||F.split){P.thr=null;return}
  const s=F.H.HSC,v=Math.hypot(P.vel.x,P.vel.z);T.t+=dt;
  if(hit&&vn>11){const x=P.pos.x-hit.x*3.6*s,z=P.pos.z-hit.z*3.6*s,y=P.pos.y+1.8*s,big=vn>19&&time-THR.pyT>12,n=CBK.used.length;
    cbHit(x,Math.max(y,GAV.Y0+1),z,3,-hit.x,-hit.z,big?CBK.hp:40,T.by);if(CBK.used.length>n)THR.pyT=time;
    fxDust(x,P.gy+.05,z,7,1);fxStones(x,y,z,16,11,.2);sparks2(x,y,z,hit.x,.5,hit.z,34,15,.8);puff(x,y+1,z,3,5,1.6);
    const k=thrNear(P.pos);shake=Math.max(shake,.7*k);hitstop=Math.max(hitstop,.06*k);sfx.slam();sfx.crash();
    P.vel.set(hit.x*vn*.15,0,hit.z*vn*.15);T.wall=true;if(P.hp<=0)P.deathT=Math.min(P.deathT,.08);P.thr=null;return}
  if(v>12){const dx=P.vel.x/v,dz=P.vel.z/v,x=P.pos.x+dx*1.8*s,z=P.pos.z+dz*1.8*s;
    // one of its own side in the way
    if(!T.hit)for(const E of FIGHTERS){const e=E.P;if(E===F||E===T.by||E.isPlayer||e.hp<=0||!E.H.root.visible||Math.abs(e.pos.y-P.pos.y)>3.4*s||Math.hypot(e.pos.x-x,e.pos.z-z)>3.5*s)continue;
      if(!damage(T.by,E,30,new V3(dx,0,dz),'heavy',(e.pos.x+x)/2,P.pos.y+2*s,(e.pos.z+z)/2,'side'))continue;T.hit=E;P.vel.multiplyScalar(.6);sparks2(x,P.pos.y+2*s,z,dx,.5,dz,24,11,.9);sfx.crash();shake=Math.max(shake,.4*thrNear(P.pos));break}
    for(const c of CBK.CL)if(!T.cars.has(c)&&Math.hypot(c.pos.x-x,c.pos.z-z)<4.2*s&&P.pos.y<c.pos.y+2.5){T.cars.add(c);strike(x,P.pos.y+1,z,4.4*s,dx,dz,v*.7,7);P.vel.multiplyScalar(.7);sparks2(c.pos.x,c.pos.y+1,c.pos.z,dx,.6,dz,26,11,.9);fxDust(c.pos.x,P.gy+.05,c.pos.z,4,.8);sfx.crash();shake=Math.max(shake,.4*thrNear(P.pos))}}
  thrShove(F,dt);if(P.wasAir)T.air=true;else{
    if(T.air&&T.t>.1){T.air=false;fxDust(P.pos.x,P.gy+.05,P.pos.z,5.5,1);fxStones(P.pos.x,P.gy,P.pos.z,8,8,.13);sfx.slam();shake=Math.max(shake,.4*thrNear(P.pos))}
    // it slides on its back: sparks from the shoulders, dust behind
    T.d+=v*dt;if(T.d>1.5&&v>5){T.d=0;const dx=P.vel.x/v,dz=P.vel.z/v,x=P.pos.x+dx*2.6*s,z=P.pos.z+dz*2.6*s;sparks2(x,P.gy+.25,z,-dx*.5,.5,-dz*.5,7,8,.7);if((T.n=(T.n||0)+1)%2)fxDust(P.pos.x,P.gy+.05,P.pos.z,2.3,.6)}}
  if(!P.wasAir&&T.t>.3&&v<THR.end||T.t>THR.max)P.thr=null}
// whoever stands in the way of the lying body is shoved aside, to the side he already stands on: it never slides through him
function thrShove(F,dt){const P=F.P,s=F.H.HSC,q=Math.sin(P.fall),bx=-Math.sin(P.face),bz=-Math.cos(P.face);for(const E of FIGHTERS){const e=E.P;if(E===F||e.hp<=0||!E.H.root.visible||Math.abs(e.pos.y-P.pos.y)>3.4*s||E===P.thr?.by&&P.thr.t<.25)continue;
    const dx=e.pos.x-P.pos.x,dz=e.pos.z-P.pos.z,al=dx*bx+dz*bz,la=dx*bz-dz*bx,R=1.15*s+1.25*E.H.HSC;if(al<-R||al>3.9*s*q+R)continue;const g=R-Math.abs(la);if(g<=0)continue;const m=Math.min(g,dt*34)*(la<0?-1:1);e.pos.x+=bz*m;e.pos.z-=bx*m}}
// a lying robot is longer than a standing one: the part in front of the feet takes up room too, so the head does not enter the wall
function lieFP(F,FP){const P=F.P;if(!FP||P.state!=='down'&&P.state!=='getup'||P.fall<.2)return FP;const q=Math.sin(P.fall)*F.H.HSC;return{c:[...FP.c,...THR.seg.map(z=>[0,z*q])],r:Math.min(FP.r,1.5*F.H.HSC)}}
// ---- the squad takes turns: when nobody has attacked for a moment the nearest one able to steps in at once ----
// While no fist fighter is on his feet the shooters cover for them: closer and with short pauses (SQT.cov).
const SQT={idle:0,F:null,t:0,cov:false,e:null,et:0};
// Of several fist fighters one is on (SQT.e) until he has had his attack or is knocked down; the others stand off at the hero's sides (ai.fl = 1, -1).
function squadTurn(dt){if(!G.squadBattle||G.state!=='fight'){SQT.F=SQT.e=null;SQT.cov=false;return}{const h=FIGHTERS[0].P.pos,M=[];for(const F of FIGHTERS){if(F.isPlayer)continue;const P=F.P;F.ai.fl=F.ai.fl||0;if(P.hp>0&&F.H.root.visible&&P.mode==='robot'&&!F.ai.ranged&&!/^down|^getup|^held|^stun/.test(P.state))M.push(F);else if(SQT.e===F)SQT.e=null}
    SQT.et-=dt;if(SQT.e&&SQT.et<0&&SQT.e.P.state==='move')SQT.e=null;
    if(!SQT.e&&M.length){SQT.e=M.reduce((a,b)=>(b.ai.lastA||0)+b.P.pos.distanceTo(h)*.05<(a.ai.lastA||0)+a.P.pos.distanceTo(h)*.05?b:a);SQT.et=5}
    const e=SQT.e;if(M.length<2||CB.tr)for(const F of M)F.ai.fl=0;else{const b=Math.atan2(e.P.pos.x-h.x,e.P.pos.z-h.z),R=M.filter(F=>F!==e);e.ai.fl=0;for(const F of R)if(!F.ai.fl)F.ai.fl=angD(b,Math.atan2(F.P.pos.x-h.x,F.P.pos.z-h.z))<0?-1:1;if(R.length>1&&R[0].ai.fl===R[1].ai.fl)R[1].ai.fl*=-1}}
  const H=FIGHTERS[0].P;let busy=false,best=null,bd=1e9;SQT.t-=dt;
  for(const F of FIGHTERS){if(F.isPlayer||F.P.hp<=0||!F.H.root.visible)continue;const P=F.P;if(/^atk|^dash/.test(P.state)||P.fireT>0)busy=true;
    if(P.state==='move'&&P.mode==='robot'&&P.K>.95&&!(P.conc>0)&&!F.ai.ranged){const d=P.pos.distanceToSquared(H.pos);if(d<bd){bd=d;best=F}}}
  SQT.cov=!best;SQT.idle=busy?0:SQT.idle+dt;if(SQT.F&&(SQT.t<=0||SQT.F.P.hp<=0||SQT.F.P.state!=='move'))SQT.F=null;if(!SQT.F&&SQT.idle>.35&&best){SQT.F=SQT.e&&SQT.e.P.state==='move'?SQT.e:best;SQT.t=2.5}}
