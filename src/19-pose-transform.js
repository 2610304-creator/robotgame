// ---------- pose / transform ----------
const BN=['hips','waist','chest','neck','head'];
// guard arms and drum shields (drum: x out from the centre line, y/z in chest space)
const GUARD={base:{sh:[-.55,.15,.22],el:-2.05,dx:1.0,dy:.18,dz:1.15,th:[-.4,.2,.12],kn:[.65,.45],ch:.12}};
// slabshot: arms lower and less bent and drums further out, so the arm wheels, drums and shoulder wheels stay clear of each other
GUARD.mixer={...GUARD.base,sh:[-.51,.07,.11],el:-1.01,dx:1.08,dy:.39,dz:1.54,th:[-.25,-.13,.23],kn:[.67,.56],ch:.1};
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// ---- weight: what the clips cannot know. Pulling up, leaning into a change of speed or direction, giving under a landing ----
// let go of the stick at a run: the lead foot digs in and the trunk comes over it (clip 'stop'); any new input takes over at once
function stopRun(F,dt,spd){const P=F.P;if(F.inp.mag>.1||P.state!=='move'||F.H.CAN.c>.02||P.legLost||F.stair&&F.stair.w>.05){F.stopT=-1;return false}
  if(!(F.stopT>=0)){if(!(F.wasLoco&&spd>F.S.run*.42))return false;F.stopT=0;F.stopM=P.cyc<.5}
  else F.stopT+=dt;
  if(F.stopT<.2&&spd>6&&Math.random()<.6)puff(P.pos.x+Math.sin(P.face)*1.2,P.pos.y+.15,P.pos.z+Math.cos(P.face)*1.2,1,3,.6);return F.stopT<.62}
// after a landing the knees and the trunk give and come back (clip 'dip' mixed into _mA); g = how much at most
function landDip(F,dt,g){if(F.airB){F.dipA=clamp(-(F.vyP||0)/F.S.jump,0,1.2);F.dipT=0}if(!(F.dipA>.05))return;F.dipT+=dt;const u=F.dipT/(F.kit==='mixer'?.62:.5);if(u>=1){F.dipA=0;return}
  const w=g*F.dipA*ss(0,.14,u)*(1-ss(.2,1,u));mmix(_mA,msample(mclip(F,'dip'),0,false,_mB),w);if(F.kit==='mixer'){const r=1-.7*Math.min(1,w*1.6);_mA[48]*=r;_mA[49]*=r}/* bent over the knees the trunk has less room to turn */}
// the whole body tips about its feet towards the push it is getting: into a start, back in a stop, into a bend. Everything above the ankles moves as one, so no parts meet
const LEAN={base:{p:.33,r:.28,a:75,w:11},mixer:{p:.21,r:.18,a:60,w:7}};
function bodyLean(F,dt,air){const P=F.P,L=LEAN[F.kit==='mixer'?'mixer':'base'],o=F.lean||(F.lean={p:0,r:0,vp:0,vr:0,x:P.vel.x,z:P.vel.z,ax:0,az:0});if(dt<=0)return;F.vyP=P.vy;
  const on=P.mode==='robot'&&P.hp>0&&P.state==='move'&&!P.legLost&&!(P.climbW>0)&&!(P.landT>0)&&dt<.2,k=1-Math.exp(-14*dt),c=1/Math.max(dt,1/240);
  o.ax+=((P.vel.x-o.x)*c-o.ax)*k;o.az+=((P.vel.z-o.z)*c-o.az)*k;o.x=P.vel.x;o.z=P.vel.z;let tp=0,tr=0;
  if(on){const s=Math.sin(P.face),q=Math.cos(P.face),f=o.ax*s+o.az*q,l=o.ax*q-o.az*s,g=(air?.35:1)/(L.a+Math.hypot(f,l));tp=L.p*f*g*(f<0?.75:1);tr=L.r*l*g*1.3}
  const e=dt>.05?.05:dt,w=L.w,z=.64;// a little under-damped: the mass comes past and settles
  for(let n=0;n<2;n++){const h=e/2;o.vp+=(w*w*(tp-o.p)-2*z*w*o.vp)*h;o.p+=o.vp*h;o.vr+=(w*w*(tr-o.r)-2*z*w*o.vr)*h;o.r+=o.vr*h}}
const _lnQ=new Q4(),_lnA=new V3();
function applyLean(F){const o=F.lean;if(!o||F.P.mode!=='robot')return;const w=ss(.9,1,F.P.K)*(F.stair?1-F.stair.w*.6:1),a=Math.hypot(o.p,o.r)*w;if(a<.002)return;
  _lnQ.setFromAxisAngle(_lnA.set(o.p,0,-o.r).normalize(),a);const h=F.H.bn.hips;h.position.applyQuaternion(_lnQ);h.quaternion.premultiply(_lnQ)}
function pose(F,dt){const HIP=F.H.HIP,P=F.P,T=F.T,bn=F.H.bn,AN=F.H.AN,setT=(b,x=0,y=0,z=0)=>{T[b]=[x,y,z]};
  for(const b of BN)setT(b);for(const s of[1,-1]){setT('sh'+s,0,0,s*.2);setT('el'+s,-.35);setT('th'+s);setT('kn'+s);setT('ft'+s)}
  let hy=HIP,rate=12;const spd=Math.hypot(P.vel.x,P.vel.z),air=P.pos.y>(P.gy||0)+.05,heavy=F.kit==='mixer';
  let hx=0,hz=0,clipOn=false;
  // Blender clips (08i): sample, write all joint targets and the hips offset; false if this body has no such clip
  const use=(n,t,m)=>{const c=mclip(F,n);if(!c)return false;msample(c,t,m,_mA);mset(T,_mA);hy=HIP+_mA[46];hx=_mA[45];hz=_mA[47];rate=c.rate;clipOn=n;return true};
  const loco=()=>{// locomotion: walk -> run -> sprint clips by speed; the cycle advances by distance over the stride, so planted feet do not skate
    if(F.airB)P.cyc=F.jl>0?0:.5;// out of a jump: the lead foot is the one that comes down
    const sc=F.H.root.scale.x||1,cw=mclip(F,'walk'),cr=mclip(F,'run'),cs=mclip(F,'sprint'),cb=mclip(F,'back');F.bkw=appr(F.bkw||0,F.back?1:0,dt*8);const bw=ss(0,1,F.bkw);
    const wr=ss(F.S.walk*.3,F.S.walk*.72,spd),wsp=ss(F.S.walk*1.1,F.S.run*.92,spd),ww=1-wr,wrn=wr*(1-wsp),wsn=wr*wsp;
    const str=((ww*cw.stride+wrn*cr.stride+wsn*cs.stride)*(1-bw)+cb.stride*bw)*sc;let cyc=spd/str,amp=1;const fmin=heavy?.62:.72;if(cyc<fmin){amp=cyc/fmin;cyc=fmin}
    const SR=F.stair,sw=SR&&SR.w>0?SR.w:0;if(sw){SR.rate=stairGait(F,spd);cyc+=(SR.rate-cyc)*sw}// on a flight of stairs (19b) the step length fits the treads
    P.cyc=(((P.cyc||0)+(F.gunRev&&!F.back&&!sw?-cyc:cyc)*dt)%1+1)%1;P.ph=P.cyc*2*PI;const sp=Math.sin(P.ph);F.stp=sp;
    {const st=Math.sign(sp);if(st!==F.lastStep){F.lastStep=st;if(sw<.5&&(F.isPlayer||F.P.pos.distanceTo(FIGHTERS[0].P.pos)<25))sfx.step(heavy)}}
    msample(cw,P.cyc,false,_mA);if(wrn>0)mmix(_mA,msample(cr,P.cyc,false,_mB),wrn/(ww+wrn));if(wsn>0)mmix(_mA,msample(cs,P.cyc,false,_mB),wsn);if(bw>0)mmix(_mA,msample(cb,P.cyc,false,_mB),bw);
    if(amp<1)mmix(_mA,msample(mclip(F,'idle'),0,false,_mB),1-amp);
    if(sw){const z=clamp(SR.slope/.45,-1,1),m=sw*(.5+.5*ss(F.S.walk*.4,F.S.run*.6,spd)),sc1=F.back?((SR.beta-P.cyc)%1+1)%1:P.cyc;if(z>.02)mmix(_mA,msample(mclip(F,'stairUp'),sc1,false,_mB),z*m);else if(z<-.02)mmix(_mA,msample(mclip(F,'stairDown'),sc1,false,_mB),-z*m)}
    landDip(F,dt,.5*(1-sw));mset(T,_mA);hy=HIP+_mA[46];hx=_mA[45];hz=_mA[47];rate=60;clipOn='loco';F.runW=Math.max(wr*amp,bw)};
  // only the legs of it (and the ride of the hips), under whatever the arms and trunk are doing
  const locoLegs=()=>{const K={};for(const b in T)K[b]=T[b];loco();for(const b in K)if(!/^(th|kn|ft)/.test(b))T[b]=K[b];clipOn=false};
  if(legOne(F,air))legPose(F,use,spd,dt);// one leg gone (19a2)
  else if(P.state==='atkS'){const M=SMV[P.mv]||SMV.slashR;rate=44;
    if(!(M.air?use(P.hitDone?'airSlamB':'airSlamA',P.hitDone?P.st-(P.slamT||0):P.st,false):use(P.mv==='slashR'?'slashL':P.mv,P.st,(P.ms||M.s)<0)))hy=swordPose(F,setT)}
  else if(P.state==='atkH'){const M=HMV[P.mv]||HMV.jab;rate=44;if(!use(P.mv,P.st,(P.ms||M.s)<0))hy=heroPose(F,setT)}
  else if(P.state==='atkT'){rate=44;use('tfHit',P.st,false)}
  else if(P.state==='atkG'&&P.hold){rate=46;use(P.hold.D.clip,P.st+.02,false)}
  else if(P.state==='held'&&P.held){const h=P.held,l=h.D.at?'th':0;rate=40;use(h.D.v,P.st+.02,false);if(l)for(const q of[1,-1])T[l+q][2]+=q*h.sp}// spread to the width of the hands that hold them
  else if(P.state==='atkA'){rate=heavy?20:26;const A=F.ATK[P.step],u=P.st,s=A.arm,o=-s,wind=u<A.a;
    setT('sh'+o,-.9,0,o*.15);setT('el'+o,-1.9);setT('th'+s,.15);setT('kn'+s,.35);setT('th'+o,-.45);setT('kn'+o,.4);hy=HIP-.12;
    if(P.step<2){if(wind){setT('chest',0,s*.3);setT('sh'+s,-.5,0,s*.1);setT('el'+s,-1.8)}else if(u<A.b+.08){setT('chest',0,-s*.55);setT('waist',.1,-s*.2);setT('sh'+s,-1.62,0,s*.05);setT('el'+s,-.05)}else{setT('chest',0,-s*.2);setT('sh'+s,-1,0,s*.1);setT('el'+s,-1.2)}}
    else if(heavy){// overhead hammer
      if(wind){setT('chest',-.25);setT('sh1',-2.8,0,.2);setT('sh-1',-2.8,0,-.2);setT('el1',-.6);setT('el-1',-.6)}else{setT('chest',.6);setT('waist',.25);setT('sh1',-1.1,0,.1);setT('sh-1',-1.1,0,-.1);setT('el1',-.2);setT('el-1',-.2);hy=HIP-.4}}
    else{if(wind){setT('chest',.05,s*.75);setT('sh'+s,-.2,0,s*.95);setT('el'+s,-1.3);setT('waist',0,s*.25)}else if(u<A.b+.12){setT('chest',.15,-s*.95);setT('waist',.15,-s*.35);setT('sh'+s,-1.45,0,s*.25);setT('el'+s,-.5)}else{setT('chest',.1,-s*.5);setT('sh'+s,-1.1,0,s*.2);setT('el'+s,-1)}}}
  else if(P.state==='hurt'){rate=22;const rs=P.reactS||1;// recoil -> overlap -> recover, stretched over the hit stun
    use(P.react==='head'?'hurt_head':P.react==='body'?'hurt_body':P.react==='side'?'hurt_side':'hurt',P.st/Math.max(.15,P.hurtT||.3)*.4,rs<0)}
  else if(P.state==='down'){rate=18;use(P.st<.5&&(P.react==='sweep'||P.react==='launch'||P.react==='push')?'down_'+P.react:'down',P.st,false)}
  else if(P.state==='getup'){rate=9;const u=1-clamp(P.fall/1.45,0,1);use('getup',u,false);if(legArm(F)&&u>LEG1.up[0]){msample(mclip(F,'legIdle'),time+(F.idleO||0),(P.legSide||1)<0,_mB);mmix(_mA,_mB,ss(LEG1.up[0],LEG1.up[1],u));mset(T,_mA);hy=HIP+_mA[46];hx=_mA[45];hz=_mA[47]}}// on one leg he comes up no further than knee and fist
  else if(P.state==='guard'){rate=16;const gs=Math.hypot(P.vel.x,P.vel.z),wk=clamp(gs/2,0,1),cg=mclip(F,'guardWalk'),sc=F.H.root.scale.x||1;
    if(wk>.05){P.gcyc=(((P.gcyc||0)+gs*dt/(cg.stride*sc)*(F.back?-1:1))%1+1)%1;P.ph=P.gcyc*2*PI}const sp=Math.sin(P.ph);
    {const st=Math.sign(sp);if(wk>.3&&st!==F.lastStep){F.lastStep=st;sfx.step(true)}}
    msample(mclip(F,'guard'),time+(F.idleO||0),false,_mA);if(wk>0)mmix(_mA,msample(cg,P.gcyc||0,false,_mB),wk);mset(T,_mA);hy=HIP+_mA[46];hx=_mA[45];hz=_mA[47];rate=60;clipOn='guard';
    const GD=GUARD[F.H.type]||GUARD.base;for(const s of[1,-1]){setT('sh'+s,GD.sh[0],-s*GD.sh[1],s*GD.sh[2]);setT('el'+s,GD.el)}
    setT('chest',GD.ch);setT('neck',.1)}
  else if(P.state==='stun'){// cast in concrete: held fast, then the strain, then out of it (16a)
    if(P.conc>CBR.t)use('concA',P.st,false);else if(P.conc>0)use('concB',CBR.t-P.conc,false);else{use('concC',P.brk||0,false);rate=40}}
  else if(P.state==='dash'){use('dash',P.st,false)}
  else if(P.state==='ult'&&heavy){use('canFire',P.st);rate=16+44*ss(.25,.6,P.st)}// the shoulder cannon: brace, shot, recoil (Blender clip)
  else if(P.state==='win'){use('win',P.st,false)}
  else if((P.climbW>0||P.mant>0)&&P.state==='move'){P.climbW-=dt;// walls: hand over hand on the clip's own speed curve (climbGo in 18); at the top the edge is taken hold of, the pose follows how far it is above the feet
    if(P.mant>0){const c=mclip(F,'mantle');P.mant-=dt;use('mantle',clamp((c.stride-(P.mtop-P.pos.y)/F.H.HSC)/(c.stride+.6),0,1),false)}else use('climb',P.cph||0,false)}
  else if(P.landT>0&&!air&&P.state==='move'&&1-P.landT/P.landD<.62){use('land',1-P.landT/P.landD,false)}
  else if(air){// jump: the clips run on the vertical speed (up, over the top, down); off a run it is a leap with the legs split, the leg that was swinging forward leads
    if(!F.airB){F.jl=P.cyc>=.5||!(spd>.6)?1:-1;F.lpw=Math.max(0,P.vel.x*Math.sin(P.face)+P.vel.z*Math.cos(P.face))}const bl=F.H.BLD&&F.H.BLD.c>.3,m=F.jl<0,u=.5-.5*clamp(P.vy/F.S.jump,-1,1),lw=bl?0:ss(F.S.walk*.6,F.S.run*.8,Math.min(F.lpw,spd*1.6));
    msample(mclip(F,bl?'jumpB':'jump'),u,m,_mA);if(lw>0)mmix(_mA,msample(mclip(F,'leap'),u,m,_mB),lw);
    mset(T,_mA);hy=HIP+_mA[46];rate=24;clipOn='air'}
  else if(stopRun(F,dt,spd)){use('stop',F.stopT,F.stopM)}
  else if(spd>.6&&!(F.aft&&F.aft.w>0&&F.inp.mag<.1))loco();
  else{// standing: breathing and a slow weight shift; in a fight a light bounce in a loose guard
    const t=time+(heavy?1.3:0)+(F.idleO??(F.idleO=Math.random()*9)),OO=opp(F),fight=!heavy&&!G.free&&(G.state==='fight'||G.state==='intro')&&OO&&OO.P.hp>0&&OO.P.pos.distanceTo(P.pos)<25*F.H.HSC;F.stp=0;
    {const n=fight?'fight':'idle';msample(mclip(F,n),t,false,_mA);landDip(F,dt,.9);mset(T,_mA);hy=HIP+_mA[46];hx=_mA[45];hz=_mA[47];rate=60;clipOn=n}}
  bodyLean(F,dt,air);F.airB=air;if(clipOn!=='stop'){F.stopT=-1}F.wasLoco=clipOn==='loco'&&F.runW>.5&&!F.back&&!F.gunRev;
  // dash: the trailing arm passes the thigh with room on the way in and out again; with a blade or a cannon out it stays wider the whole time
  {const D=clipOn==='dash';if(D)F.dshT=.27;else if(F.dshT>0)F.dshT-=dt;
    const w=D?Math.max(.36*ss(0,.35,F.H.BLD.c),.55*ss(0,.35,F.H.CAN.c),.5*(1-ss(.14,.26,P.st)),.5*ss(.3,.42,P.st)):F.dshT>0&&P.state==='move'?.5*ss(0,.13,F.dshT):0,a=T['sh-1'];if(w>0)T['sh-1']=[a[0],a[1],a[2]-w]}
  const gT=gunTrunk(F,T,clipOn==='loco',air);if(gT){hy+=(HIP+gT.y-hy)*(F.gunStand?ss(0,1,P.aimW):0);hz+=gT.z}if(gunOn(F))rate=Math.max(rate,26);
  else if(F.H.CAN.c>.02&&['move','ult'].includes(P.state)){const aim=true,ap=aimPitch(F);rate=Math.max(rate,20);
    for(const s of[1,-1]){setT('sh'+s,-1.52-ap+P.rec[s]*.25,0,s*.07);setT('el'+s,-.06)}if(ap)setT('chest',-ap*.18);
    if(P.state==='ult'){const us=Math.hypot(P.vel.x,P.vel.z);
      if(us>.6)locoLegs();
      else{for(const s of[1,-1]){setT('th'+s,-.35,0,s*.12);setT('kn'+s,.6);setT('ft'+s,-.25)}hy=HIP-.2}setT('chest',.08);setT('waist',.05)}}
  if(P.legLost&&!F.l1&&P.mode==='robot'&&(P.state==='move'||P.state==='hurt')&&!(P.climbW>0)){const ls=P.legSide||1,gs=-ls,sp2=Math.hypot(P.vel.x,P.vel.z);
    if(P.legLost>1){P.crw=(P.crw||0)+dt*(1.6+sp2*1.1);rate=14;const c=P.crw;// drags itself on its hands: each arm reaches far forward, plants, pulls the body through, lifts and swings back
      setT('hips',1.32,0,.06*Math.sin(c));setT('waist',.1,.06*Math.sin(c),0);setT('chest',.08,.1*Math.sin(c),.05*Math.sin(c));setT('neck',-1.15,.08*Math.sin(c*.5),0);
      for(const q of[1,-1]){const a=c+(q>0?0:PI),ca=Math.cos(a),sa=Math.sin(a),lift=Math.max(0,sa);
        setT('sh'+q,-2.25-.62*ca-.25*lift,0,q*(.38+.22*lift));setT('el'+q,-.15-.95*Math.max(0,-ca)*(1-lift)-.6*lift);setT('th'+q,-.1,0,q*.12);setT('kn'+q,0)}
      hy=HIP*.5+.12*Math.abs(Math.sin(c))}
    else{P.wob=(P.wob||0)+dt*(sp2>.5?9:5);const w=Math.sin(P.wob),h=Math.abs(Math.sin(P.wob*.5));rate=16;
      setT('th'+ls,-.5,0,ls*.28);setT('kn'+ls,.15);setT('th'+gs,-.25+.15*w,0,gs*.05);setT('kn'+gs,.55+.35*h);setT('ft'+gs,-.2);
      setT('hips',0,0,gs*.14+.12*w);setT('chest',.15,0,ls*.18-.14*w);setT('neck',-.1,0,-.12*w);
      if(!(F.H.CAN.c>.02))for(const q of[1,-1]){setT('sh'+q,-.3+.3*Math.sin(P.wob*1.3+q),0,q*(1.15+.3*Math.sin(P.wob*1.7+q*2)));setT('el'+q,-.3+.2*Math.sin(P.wob*2+q))}hy=HIP-.34-.12*h}}
  // no legs: whatever it is doing (attacking, knocked down, getting up, stunned), the hips stay on the ground
  if(P.legLost>1&&P.mode==='robot'&&P.state!=='move'&&P.state!=='hurt'){for(const q of[1,-1]){setT('th'+q,-.15,0,q*.1);setT('kn'+q,0)}hy=Math.max(HIP*.4,Math.min(hy,(P.state==="down"||P.state==="getup")?HIP*.43:HIP*.52))}
  if(P.swT>0&&P.state==='move'){setT('sh-1',-.95,0,-.18);setT('el-1',-.45);if(Math.hypot(P.vel.x,P.vel.z)<.6){setT('sh1',-.25,0,.35);setT('el1',-.6)}}// sword held ready
  if(P.state==='ultAtk'){rate=ultAtkPose(F,setT);clipOn=false;const u=P.st;if(u<UA_T.wind){hy=HIP-.26;hz=-.08}else if(u<UA_T.hit+.18){hy=HIP-(P.uv==='side'?.4:.52);hz=.3}else{hy=HIP-.26;hz=.1}}// the weight goes back, then down onto the front leg
  if(P.state==='ult'&&F.kit==='speed'&&!F.S.noUlt&&P.mode==='robot'){if(spd>.6)locoLegs();rate=ultPose(F,setT,dt);if(spd<=.6)hy=HIP-.14}
  if(F.H.BLD&&F.H.BLD.c>.02&&P.state==='move'&&!(P.climbW>0)&&!(P.landT>0)){rate=Math.max(rate,12);// blades out: standing keeps the plain straight stance, the arms open just enough for the blades to hang clear of the legs; on the move the elbows bend and the blades point down and out past the knees
    const br=Math.sin(time*1.8)*.03,mv2=Math.hypot(P.vel.x,P.vel.z),sw2=clipOn==='loco'?Math.cos(P.ph+1.05)*.35*Math.min(1,mv2/F.S.run):0;/* the arm goes back with the leg of its side in front */for(const q of[1,-1]){if(mv2>.6){setT('sh'+q,-.22+br+q*sw2,0,q*.3);setT('el'+q,-.67)}else setT('sh'+q,0,0,q*(BLADE_ARM+br*.2))}}
  // waist and chest turn toward the target, so the upper body tracks it while the legs keep their own heading
  if(P.mode==='robot'&&P.hp>0&&!G.free&&!(P.legLost>1)&&!F.l1&&['move','atkH','atkS','atkA','guard','hurt'].includes(P.state)&&!(P.state==='atkS'&&P.mv==='sweep')){const O=opp(F);if(O&&O.P.hp>0){const dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,dd=Math.hypot(dx,dz);
    if(dd<40*F.H.HSC&&dd>.5){const tw=clamp(angD(P.face,Math.atan2(dx,dz)),-(gT?GUN.tw:1.1),gT?GUN.tw:1.1)*(P.state==='hurt'?.4:1);F.tw=lerp(F.tw||0,tw,1-Math.exp(-(gT?14:8)*dt))}else F.tw=lerp(F.tw||0,0,1-Math.exp(-6*dt))}else F.tw=lerp(F.tw||0,0,1-Math.exp(-6*dt))
    const rm=heavy&&clipOn==='air'?.5:1,t=clipOn?clamp(F.tw||0,-_mA[49]*rm,_mA[48]*rm):F.tw||0;/* never further than this frame of the motion leaves room for */if(Math.abs(t)>.01){const add=(b,y)=>{const v=T[b]||(T[b]=[0,0,0]);T[b]=[v[0],v[1]+y,v[2]]};add('hips',t*.12);if(heavy){add('waist',t*.32);add('chest',t*.3)}else add('waist',t*.62);add('neck',t*.22)}}
  else F.tw=0;
  // human-like joint chain: spine twist/bend is shared over hips-waist-chest, the head keeps the gaze level,
  // wrists flex with the elbow and trail behind fast swings
  {const c=T.chest,w=T.waist||(T.waist=[0,0,0]),h=T.hips||(T.hips=[0,0,0]);
    {const wy=heavy&&clipOn?0:.2;/* slabshot's tank and drums ride the waist: its twist stays in the chest */T.waist=[w[0]+c[0]*.14,w[1]+c[1]*wy,w[2]+c[2]*.15];T.hips=[h[0],h[1]+c[1]*.07,h[2]];T.chest=[c[0]*.86,c[1]*(1-wy-.07),c[2]*.85]}
    const hd=T.head||[0,0,0];if(!clipOn&&!hd[0]&&!hd[1]&&!hd[2]&&P.state!=='down'&&P.state!=='getup'&&P.state!=='stun'){const sp=T.waist[0]+T.chest[0]+(T.neck?T.neck[0]:0);T.head=[-sp*.3,(F.tw||0)*.12,-(T.chest[2]+T.waist[2])*.25]}
    for(const s of[1,-1]){const e=T['el'+s][0],ae=AN.get(bn.el[s]),as=AN.get(bn.sh[s]);
      T['hand'+s]=[clamp(e*.18-(ae.vx||0)*.035-(as.vx||0)*.02,-.7,.6),0,clamp(-s*(as.vz||0)*.02,-.35,.35)]}}
  gunArms(F,T,clipOn==='loco');
  // entering a clip-driven state: cross-fade the targets from the joints' current angles, so the clip starts where the body is
  if(heavy&&P.mode==='robot')for(const s of[1,-1]){const t=T['sh'+s];if(t&&t[0]>-.7&&s*(t[2]||0)<.16)T['sh'+s]=[t[0],t[1],s*.16]}// a lowered arm hangs clear of the thigh doors
  if(P.mode==='robot'){if(F.stair&&F.stair.w>0)stairArms(F,T);jointLim(F.H,T)}
  F.clipOn=clipOn;
  if(clipOn&&P.mode==='robot'){const xk=P.state==='atkH'||P.state==='atkS'?clipOn+P.step:clipOn;if(xk!==F.xfK){F.xfP=F.xfK;F.xfK=xk;F.xfT=0;F.xfD=clipOn==='stop'?.09:P.state==='hurt'||P.state==='held'?.05:(P.state==='atkH'||P.state==='atkS'||P.state==='atkG')?.07:P.state==='down'?.08:(clipOn==='idle'||clipOn==='fight')&&F.aft&&F.aft.w>0?.3:.16;
      const S=F.xfS||(F.xfS=[]),O=mbones(F.H);for(let j=0;j<15;j++){const a=AN.get(O[j]);S[j]=a?[a.x,a.y,a.z]:[0,0,0]}F.xfH=[F.hxC||0,F.hyCur,F.hzC||0]}
    if(F.xfT<F.xfD){F.xfT+=dt;const w=ss(0,1,F.xfT/F.xfD),S=F.xfS;for(let j=0;j<15;j++){const n=MBN[j],t=T[n]||[0,0,0],a=S[j];T[n]=[a[0]+(t[0]-a[0])*w,a[1]+(t[1]-a[1])*w,a[2]+(t[2]-a[2])*w]}
      if(clipOn==='dash'){const b=DASH_LEG*Math.sin(PI*w);for(const q of[1,-1]){const t=T['th'+q];T['th'+q]=[t[0],t[1],t[2]+q*b]}}// the legs pass each other on the way into the dash: feet apart
      if(heavy&&F.xfP==='loco'&&P.state!=='move'){const b=Math.sin(PI*w),t=T.chest;T.chest=[t[0]-.05*b,t[1],t[2]];if(clipOn==='smash')for(const q of[1,-1]){const a=T['sh'+q];T['sh'+q]=[a[0],a[1],a[2]+q*b*.14]}}// slabshot, out of a run into a move: the trunk comes up first, and both arms go round the chest on their way over the head
      hx=F.xfH[0]+(hx-F.xfH[0])*w;hy=F.xfH[1]+(hy-F.xfH[1])*w;hz=F.xfH[2]+(hz-F.xfH[2])*w}}
  else F.xfK=null;
  if(clipOn==='limb'&&P.st>.05&&P.st<.32){const t=T['sh-1'];T['sh-1']=[t[0]-LIMB_ARM*Math.sin(PI*(P.st-.05)/.27),t[1],t[2]]}// low cut: the left arm is lifted over its own thigh and knee as it swings through
  // critically damped springs per joint (no sudden starts/stops); distal joints respond a little later than proximal ones
  const W0=rate*1.6,spr=(o,t,f)=>{const a=AN.get(o);if(!a)return;const om=W0*f,e=Math.exp(-om*dt);
    for(const c of[0,1,2]){const kx=c===0?'x':c===1?'y':'z',kv='v'+kx,x=a[kx],v=a[kv]||0,d=x-t[c],cc=v+om*d;a[kx]=t[c]+(d+cc*dt)*e;a[kv]=(v-om*cc*dt)*e}};
  if(dt>.25)for(const a of AN.values())a.vx=a.vy=a.vz=0;
  spr(bn.hips,T.hips,1.15);spr(bn.waist,T.waist,1.05);spr(bn.chest,T.chest,1);spr(bn.neck,T.neck,.85);spr(bn.head,T.head,.75);
  for(const s of[1,-1]){spr(bn.sh[s],T['sh'+s],1);spr(bn.el[s],T['el'+s],.88);spr(bn.hand[s],T['hand'+s],.7);spr(bn.th[s],T['th'+s],1.05);spr(bn.kn[s],T['kn'+s],.95);spr(bn.ft[s],T['ft'+s],.82)}
  {const om=W0*1.1,e=Math.exp(-om*dt),d=F.hyCur-hy,v=F.hyV||0,cc=v+om*d;F.hyCur=hy+(d+cc*dt)*e;F.hyV=(v-om*cc*dt)*e}
  {const om=W0*1.1,e=Math.exp(-om*dt);let d=(F.hxC||0)-hx,v=F.hxV||0,cc=v+om*d;F.hxC=hx+(d+cc*dt)*e;F.hxV=(v-om*cc*dt)*e;d=(F.hzC||0)-hz;v=F.hzV||0;cc=v+om*d;F.hzC=hz+(d+cc*dt)*e;F.hzV=(v-om*cc*dt)*e}}
const DASH_LEG=.12,LIMB_ARM=.65,BLADE_ARM=.06;
const invR=new THREE.Matrix4(),offM=new THREE.Matrix4(),pp=new V3(),pq=new Q4(),ps=new V3(),_ap=new V3(),_aq=new Q4();
const _dv2=new V3(),_UP=new V3(0,1,0),_t0=new V3(),_t1=new V3(),_t2=new V3(),_t3=new V3(),_dp=new V3(),_dq=new Q4(),_fm=new THREE.Matrix4(),_fp=new V3(),_fq=new Q4(),_fs=new V3(),_robP=new V3(),_q0=new Q4(),_q1=new Q4(),_dv=new V3(),_e0=new THREE.Euler();
const _hA=new THREE.Matrix4(),_hB=new THREE.Matrix4(),_hC=new THREE.Matrix4(),_h1=new V3(),_h2=new V3(),_hs1=new V3(),_hs2=new V3(),_hq1=new Q4(),_hq2=new Q4();
const _q2=new Q4(),_shM=new THREE.Matrix4(),_shT=new THREE.Matrix4();
// the body turns with a short spring instead of snapping to a new heading (robot mode only; cars steer directly)
// climbing: how far the body is drawn back from (or brought nearer to) the wall, so that the wall is where the clips have it (their `wall`)
const _cbO=new V3(),_cbD=new V3(),_wallQ=new Q4(),_wallR=new Q4(),_wallS=new Q4(),_wallE=new THREE.Euler();
function climbBack(F){const P=F.P,H=F.H;
  // the wall straight ahead: rays from the feet to above the raised hands, across the body's width
  const bh=H._bh||3.6*H.HSC,fp=H._fp&&H._fp['robot'+H.HSC],w=fp?fp.r*.85:1.4,sx=Math.cos(P.face),sz=-Math.sin(P.face);_cbD.set(Math.sin(P.face),0,Math.cos(P.face));let d=8;
  for(const f of[.12,.35,.6,.85,1.05,1.25])for(const l of[-w,-w/2,0,w/2,w]){_cbO.set(P.pos.x+sx*l,P.pos.y+bh*f,P.pos.z+sz*l);d=Math.min(d,rayDist(_cbO,_cbD,6))}
  return d>=6?P.cbk||0:clamp(mclip(F,'climb').wall*H.HSC-d,-1.2*H.HSC,3)}
// the palms on the wall (fingers up) or on the edge (fingers forward), as far as the wrist bends
function climbHands(F){const P=F.P,bn=F.H.bn,w=P.cbw||0,s=F.H.HSC,W=mclip(F,'climb').wall*s-(P.cbk||0);for(const q of[1,-1]){const h=bn.hand[q];if(!h)continue;
    h.getWorldPosition(_cbO).sub(P.pos);const g=(W-_cbO.x*Math.sin(P.face)-_cbO.z*Math.cos(P.face))/s,e=P.mant>0?ss(-.1,.25,(_cbO.y+P.pos.y-P.mtop)/s):0;// g: how far the wrist is from the wall; e: above the edge
    bn.el[q].getWorldQuaternion(_wallQ).invert();_wallR.setFromEuler(_wallE.set(0,P.face,0));_wallS.setFromEuler(_wallE.set(PI*(1+.5*e),0,0));_wallR.multiply(_wallS);_wallS.setFromEuler(_wallE.set(0,-q*PI/2,0));_wallR.multiply(_wallS);_wallQ.multiply(_wallR);/* wanted, seen from the forearm */
    _wallS.rotateTowards(_wallQ,lerp(.7,.3,ss(.5,1,g)));h.quaternion.slerp(_wallS,w);h.updateMatrixWorld(true)}}
// how far the climbing pose's lowest point hangs below the root (re-measured while fully climbing, largest kept): starting a climb from a
// floor or getting over a ledge, the body is lifted by it so the dangling legs never dip into the surface underneath
function climbDrop(F){const P=F.P,H=F.H,R=H.root,k='d'+H.HSC;H._fp=H._fp||{};
  if((P.cbw||0)>=.95&&time-(H._cdT||0)>.2){H._cdT=time;R.updateMatrixWorld(true);let m=1e9;R.traverse(o=>{if(!o.isMesh||!o.visible)return;const pa=o.geometry.attributes.position,e=o.matrixWorld.elements;
      for(let i=0;i<pa.count;i+=2){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),wy=e[1]*x+e[5]*y+e[9]*z+e[13];if(wy<m)m=wy}});if(m<1e9)H._fp[k]=Math.max(H._fp[k]||0,R.position.y-m)}
  return H._fp[k]||0}
function visFace(F,dt){const P=F.P;if(P.mode!=='robot'||P.state==='held'||P.K<.9||F.vf==null||dt>.25||F.wreck){F.vf=P.face;F.vfV=0;return P.face}
  const om=26,e=Math.exp(-om*dt),d=angD(P.face,F.vf),v=F.vfV||0,cc=v+om*d,nd=(d+cc*dt)*e;F.vfV=(v-om*cc*dt)*e;F.vf=P.face+nd;return F.vf}
const REVK=[.012,.03,.05,.07,.09,.12,.15,.19,.24,.3,.36,.42];
function revAt(c,K){if(!c||K>=REVK[REVK.length-1])return 1;if(K<=REVK[0])return c[0];let i=0;while(K>REVK[i+1])i++;const t=(K-REVK[i])/(REVK[i+1]-REVK[i]),v=c[i]+(c[i+1]-c[i])*t;return v>.999?1:Math.max(.001,v)}
// late transform keys the body flows through (4 rear lifts, 5 crouch) instead of easing to a stop at each one:
// cubic Hermite through the keys, tangents from the neighbouring keys; keys with PASS=0 keep a zero tangent (the old ease in/out)
const PASS=[0,0,0,0,1,1,0,0],_hq=[new Q4(),new Q4(),new Q4(),new Q4()],_hp=[new V3(),new V3(),new V3(),new V3()],_hm0=new Q4(),_hm1=new Q4(),_hv0=new V3(),_hv1=new V3();
function keyQ(H,o,j,out){const bn=H.bn,sh=o===bn.sh[1]?1:o===bn.sh[-1]?-1:0;
  if(j>=NK){const an=H.AN.get(o);return out.setFromEuler(an?_e0.set(an.x,an.y,an.z):_e0.set(0,0,0))}
  if(sh)return out.setFromUnitVectors(DOWN,H.SDIR[sh][j]);const r=H.keyR(o,j);return out.setFromEuler(_e0.set(r[0],r[1],r[2]))}
function keyV(H,F,o,j,out){if(j>=NK)return out.copy(o===H.bn.hips?_robP.set(F.hxC||0,F.hyCur,F.hzC||0):o.userData.rp);return out.copy(H.keyP(o,j))}
function keyHermite(H,F,o,i,K){const d=KEYS[i+1]-KEYS[i],u=Math.min(1,Math.max(0,(K-KEYS[i])/d)),u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
  const J=[i-1,i,i+1,i+2].map(j=>Math.min(NK,Math.max(0,j)));
  for(let n=0;n<4;n++){keyQ(H,o,J[n],_hq[n]);keyV(H,F,o,J[n],_hp[n])}
  for(let n=0;n<4;n++)if(n!==1&&_hq[n].dot(_hq[1])<0)_hq[n].set(-_hq[n].x,-_hq[n].y,-_hq[n].z,-_hq[n].w);
  // monotone (Fritsch-Carlson) tangents per component: harmonic mean of the two slopes, zero at a turning point (crouch bottom),
  // so the body never dips past a key (feet stay out of the ground)
  const fc=(a,b,c,ha,hb)=>{const s1=(b-a)/ha,s2=(c-b)/hb;return s1*s2<=0?0:2/(1/s1+1/s2)*d};
  const tan=(n,jk,qo,vo)=>{if(!PASS[jk]||jk<=0||jk>=NK){qo.set(0,0,0,0);vo.set(0,0,0);return}const ha=KEYS[jk]-KEYS[jk-1],hb=KEYS[jk+1]-KEYS[jk],A=_hq[n-1],B=_hq[n],C=_hq[n+1],P0=_hp[n-1],P1=_hp[n],P2=_hp[n+1];
    qo.set(fc(A.x,B.x,C.x,ha,hb),fc(A.y,B.y,C.y,ha,hb),fc(A.z,B.z,C.z,ha,hb),fc(A.w,B.w,C.w,ha,hb));vo.set(fc(P0.x,P1.x,P2.x,ha,hb),fc(P0.y,P1.y,P2.y,ha,hb),fc(P0.z,P1.z,P2.z,ha,hb))};
  tan(1,i,_hm0,_hv0);tan(2,i+1,_hm1,_hv1);const a=_hq[1],b=_hq[2];
  o.quaternion.set(h00*a.x+h10*_hm0.x+h01*b.x+h11*_hm1.x,h00*a.y+h10*_hm0.y+h01*b.y+h11*_hm1.y,h00*a.z+h10*_hm0.z+h01*b.z+h11*_hm1.z,h00*a.w+h10*_hm0.w+h01*b.w+h11*_hm1.w).normalize();
  o.position.copy(_hp[1]).multiplyScalar(h00).addScaledVector(_hv0,h10).addScaledVector(_hp[2],h01).addScaledVector(_hv1,h11)}
// transform ground clamp: nothing may sink into the ground mid-transform (hands slapping the ground, panels swinging low)
const _gcV=new V3(),_gcM=new THREE.Matrix4(),_gcS=new V3(),_gcA=new V3(),_gcQ=new Q4(),_gcL=new V3();
function gcList(top,skip){const out=[];top.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(top.matrixWorld).invert();
  top.traverse(x=>{if(!x.isMesh||!x.geometry||!x.geometry.attributes.position)return;let q=x;while(q&&q!==top){if(skip&&skip(q))return;q=q.parent}
    const a=x.geometry.attributes.position,n=a.count,st=Math.max(1,Math.floor(n/240)),pts=new Float32Array(Math.ceil(n/st)*3);let k=0;
    for(let i=0;i<n;i+=st){pts[k++]=a.getX(i);pts[k++]=a.getY(i);pts[k++]=a.getZ(i)}
    out.push({m:x,top,pts:pts.subarray(0,k),rel:new THREE.Matrix4().multiplyMatrices(inv,x.matrixWorld)})});return out}
// lowest point (root-local y) of a mesh list; M maps the list's top object into root space (null: use live matrixWorld)
function gcLow(L,M,invR,pt){let mn=1e9;for(const e of L){let q=e.m,ok=true;while(q&&q!==e.top){if(!q.visible){ok=false;break}q=q.parent}if(!ok)continue;
  if(M)_gcM.multiplyMatrices(M,e.rel);else _gcM.multiplyMatrices(invR,e.m.matrixWorld);const m=_gcM.elements,a=e.pts;
  for(let i=0;i<a.length;i+=3){const y=m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13];if(y<mn){mn=y;if(pt)pt.set(m[0]*a[i]+m[4]*a[i+1]+m[8]*a[i+2]+m[12],y,m[2]*a[i]+m[6]*a[i+1]+m[10]*a[i+2]+m[14])}}}return mn}
function gcArms(H,invR){const bn=H.bn,POSB=H.POSB;
  for(const s of[1,-1]){const sh=bn.sh[s];if(!sh)continue;const L=H._gcArm||(H._gcArm={});
    if(!L[s])L[s]=gcList(bn.el[s],q=>q!==bn.el[s]&&q!==bn.hand[s]&&POSB.includes(q));
    for(let it=0;it<3;it++){const y=gcLow(L[s],null,invR,_gcL);if(y>=-.005)break;
      _gcS.setFromMatrixPosition(sh.matrixWorld).applyMatrix4(invR);const rx=_gcL.x-_gcS.x,rz=_gcL.z-_gcS.z,rh=Math.hypot(rx,rz);if(rh<.05)break;
      _gcA.set(-rz,0,rx).normalize();_gcM.multiplyMatrices(invR,sh.parent.matrixWorld).invert();_gcA.transformDirection(_gcM);
      sh.quaternion.premultiply(_gcQ.setFromAxisAngle(_gcA,Math.min(.6,(-y+.01)/rh)));sh.updateMatrixWorld(true)}}}
function gcParts(H,K){for(const p of H.parts){if(p.rig||p.skip||p.ride||!p.g.visible)continue;
    const mv=(K>p.w0&&K<p.w1)||(p.pk&&K>p.park[0]&&K<p.park[1]);if(!mv)continue;
    const L=p._gc||(p._gc=gcList(p.g));const y=gcLow(L,p.g.matrix,null,null);if(y<0)p.g.matrix.elements[13]-=y}}
// ankles: a foot near the ground turns at the ankle so its sole lies flat on the ground (foot planting); a lifted foot keeps its
// swing angle. The body rises by the amount a planted sole would sink, so soles rest on the ground instead of in it.
const _fpR=new Q4(),_fpQ=new Q4(),_fpP=new Q4(),_fpU=new V3(),_fpV=new V3(),_fpW=new V3(),_fpS=new V3(),_fpM=new THREE.Matrix4();
// ankle limits: how far each robot's foot may tilt before it cuts into its shin (measured: foot points inside the shin, tools/reveal)
const ANKLIM={base:{x:[-.45,.5],z:.12},mixer:{x:[-.3,.1],z:.1}};const _akE=new THREE.Euler();
function ankClamp(H){const L=ANKLIM[H.type]||ANKLIM.base;for(const s of[1,-1]){const ft=H.bn.ft[s];if(!ft)continue;_akE.setFromQuaternion(ft.quaternion,'XYZ');
    const x=clamp(_akE.x,L.x[0],L.x[1]),z=clamp(_akE.z,-L.z,L.z);if(x!==_akE.x||z!==_akE.z){_akE.x=x;_akE.z=z;ft.quaternion.setFromEuler(_akE);ft.updateMatrixWorld(true)}}}
function footPlant(F,invR,w0){const P=F.P,H=F.H,bn=H.bn;if(!bn.ft[1])return;if(F.l1){legPlant(F,invR);return}
  if(P.state==='down'||P.state==='getup'||P.state==='held'||P.climbW>0||P.mant>0||P.pos.y>(P.gy||0)+.05||F.wreck){ankClamp(H);if(P.state==='getup'&&legArm(F))legRise(F,invR);return}
  if(H._ankH==null){H._ankH={};for(const s of[1,-1]){const L=gcList(bn.ft[s]);let m=0;for(const e of L){const r=e.rel.elements,a=e.pts;for(let i=0;i<a.length;i+=3)m=Math.min(m,r[1]*a[i]+r[5]*a[i+1]+r[9]*a[i+2]+r[13])}H._ankH[s]=-m}}
  // flat-sole height of each foot (sole height if the foot were turned flat at its ankle)
  const lift={};let sink;
  for(const s of[1,-1]){_fpM.multiplyMatrices(invR,bn.ft[s].matrixWorld).decompose(_fpV,_fpQ,_fpS);lift[s]=_fpV.y-H._ankH[s]*_fpS.y}
  sink=-Math.min(lift[1],lift[-1])*w0;if(Math.abs(sink)>.003){const d=clamp(sink,F.clipOn?-.04:-.12,.35);_fpW.setFromMatrixPosition(bn.hips.matrixWorld);_fpM.copy(invR).invert();_fpV.set(0,d,0).applyMatrix4(_fpM).sub(_fpU.setFromMatrixPosition(_fpM));_fpW.add(_fpV);
    bn.hips.position.copy(bn.hips.parent.worldToLocal(_fpW));bn.hips.updateMatrixWorld(true);lift[1]+=d;lift[-1]+=d}
  const Lc=H._gcFt||(H._gcFt={});
  for(const s of[1,-1]){const ft=bn.ft[s],Ls=Lc[s]||(Lc[s]=gcList(ft));_fpM.multiplyMatrices(invR,ft.matrixWorld).decompose(_fpV,_fpQ,_fpS);
    _fpU.set(0,1,0).applyQuaternion(_fpQ);_fpP.setFromUnitVectors(_fpU,_fpW.set(0,1,0)).multiply(_fpQ);
    const low=x=>{_fpM.compose(_fpV,_fpR.copy(_fpQ).slerp(_fpP,x),_fpS);return gcLow(Ls,_fpM,null,null)};
    // planted foot: sole flat on the ground; lifted foot: keeps its own angle, turned only as far as needed for toe/heel to clear the ground
    let w=w0*(1-(F.clipOn?1:.45)*ss(0,.06,lift[s]));
    if(w<w0&&low(w)<-.002){let lo=w,hi=w0;for(let it=0;it<7;it++){const m=(lo+hi)/2;if(low(m)<0)lo=m;else hi=m}w=hi}
    if(w<.002)continue;_fpQ.slerp(_fpP,w);
    _fpM.multiplyMatrices(invR,ft.parent.matrixWorld).decompose(_fpV,_fpP,_fpS);ft.quaternion.copy(_fpP.invert().multiply(_fpQ));ft.updateMatrixWorld(true)}
  ankClamp(H);
  // a foot held back by its ankle limit may dig in with its toe or heel: lift the body by that much
  {let m=1e9;for(const s of[1,-1]){const Ls=Lc[s];m=Math.min(m,gcLow(Ls,null,invR,null))}
    if(m<-.002&&m>-.5){_fpW.setFromMatrixPosition(bn.hips.matrixWorld);_fpM.copy(invR).invert();_fpV.set(0,-m,0).applyMatrix4(_fpM).sub(_fpU.setFromMatrixPosition(_fpM));_fpW.add(_fpV);
      bn.hips.position.copy(bn.hips.parent.worldToLocal(_fpW));bn.hips.updateMatrixWorld(true)}}}
// the way a closed drum takes round the shoulder, between the straight line's ends (offsets outwards, up, forward at even steps of d):
// found by a search for the shortest way that is clear of the body with the arms down, on their way and in guard (tools/overlap)
const DRUM_WAY=[[.0,.0,.0],[.53,.05,-.35],[.99,.09,-.57],[1.41,.16,-.68],[1.77,.26,-.69],[1.94,.34,-.54],[1.97,.39,-.28],[1.96,.4,-.02],[1.96,.41,.23],[1.93,.43,.53],[1.84,.41,.84],[1.69,.36,1.09],[1.55,.33,1.26],[1.4,.32,1.28],[1.07,.27,1.01],[.56,.15,.52],[.0,.0,.0]];
function drumWay(d,o){const L=DRUM_WAY,n=L.length-1,x=clamp(d,0,1)*n,i=Math.min(n-1,Math.floor(x)),f=x-i,a=L[Math.max(0,i-1)],b=L[i],c=L[i+1],e=L[Math.min(n,i+2)],
  h=k=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-e[k])*f*f+(-a[k]+3*b[k]-3*c[k]+e[k])*f*f*f);return o.set(h(0),h(1),h(2))}
function applyHero(F,dt){const P=F.P,H=F.H,{bn,AN,POSB,SDIR,parts,wheels,VIS,root,rig,CN,FLASH,CAN,BL}=H;
  const K=P.K;let i=0;while(i<NK-1&&K>KEYS[i+1])i++;const t=ss(KEYS[i],KEYS[i+1],K);
  rig.visible=K>.01;if(H.WELLS){const u=Math.min(1,Math.max(0,K/.07)),e=u*u*(3-2*u);for(const w of H.WELLS){w.position.y=.25*e;w.scale.y=Math.max(.001,1-e);w.updateMatrix();w.visible=u<1}}
  for(const o of POSB){
    if(PASS[i]||PASS[i+1]){keyHermite(H,F,o,i,K);continue}// flowing through the late keys instead of stopping at each
    if(o===bn.sh[1]||o===bn.sh[-1]){const D=SDIR[o===bn.sh[1]?1:-1];
      if(i<NK-1){slerpV(D[i],D[i+1],t,_dv);o.quaternion.setFromUnitVectors(DOWN,_dv)}
      else{_q0.setFromUnitVectors(DOWN,D[NK-1]);const an=AN.get(o);_q1.setFromEuler(_e0.set(an.x,an.y,an.z));o.quaternion.copy(_q0).slerp(_q1,t)}}
    else{const r0=H.keyR(o,i);_q0.setFromEuler(_e0.set(r0[0],r0[1],r0[2]));
      if(i+1===NK){const an=AN.get(o);_q1.setFromEuler(an?_e0.set(an.x,an.y,an.z):_e0.set(0,0,0))}else{const r1=H.keyR(o,i+1);_q1.setFromEuler(_e0.set(r1[0],r1[1],r1[2]))}
      o.quaternion.copy(_q0).slerp(_q1,t)}
    const p0=H.keyP(o,i);let p1;if(i+1===NK){p1=o===bn.hips?_robP.set(F.hxC||0,F.hyCur,F.hzC||0):o.userData.rp}else p1=H.keyP(o,i+1);
    o.position.lerpVectors(p0,p1,t)}
  // late transform: lift the body by the measured amount it would sink below its standing feet (LIFT, per robot type, K=.52..1 step .02)
  if(K>.52&&K<1&&!H.NOLIFT&&typeof LIFT!=='undefined'&&LIFT[H.type]){const L=LIFT[H.type],x=(K-.52)/.02,j=Math.min(L.length-2,Math.floor(x)),f=x-j,v=L[j]+(L[j+1]-L[j])*f;bn.hips.position.y+=v/(root.scale.y||1)}
  // head hatch: g-type heads duck a little while the roof panel swings over them
  if(H.hatch&&K<1&&H.type!=='speed')bn.head.position.y-=HT.dip*(ss(HT.d0,HT.d1,K)-ss(HT.d2,HT.d3,K));
  // robot pieces poking out of the closed car grow out of their joint instead (curves per robot type: REVEAL)
  if(H.REV){const C=H.REVC||(typeof REVEAL!=='undefined'&&REVEAL[H.type]);if(C)for(const e of H.REV){const s=revAt(C[e.k],K);if(s===e.cur)continue;
    if(e.cur===1)e.b0={p:e.o.position.clone(),s:e.o.scale.clone()};e.cur=s;const o=e.o,b=e.b0;
    if(s===1){o.position.copy(b.p);o.scale.copy(b.s);e.b0=null}else{o.position.copy(b.p).multiplyScalar(s);o.scale.copy(b.s).multiplyScalar(s)}}}
  if(H.hatch&&K<1){const r=HT.ld*(ss(HT.e0,HT.e1,K)-ss(HT.e2,HT.e3,K));if(r>.001){const v=_h1.set(0,-1,0).transformDirection(_hA.copy(bn.neck.matrixWorld).invert());bn.head.position.x+=v.x*r;bn.head.position.y+=v.y*r;bn.head.position.z+=v.z*r}}
  for(const s of[1,-1]){const c=CAN.c;if(CN[s]&&CN[s].userData.spin)CN[s].userData.spin.rotation.y+=dt*(P.fireT>0?32:c>.9?3:0);if(CN[s]&&!CN[s].userData.gun){bn.hand[s].position.y+=.55*ss(0,.45,c);CN[s].position.y=-.38-.6*ss(.35,1,c);CN[s].visible=c>.02}
    if(FLASH[s]){const f=FLASH[s];f.material.opacity=Math.max(0,f.material.opacity-dt*9)}}
  cannonPose(H);const s=H.HSC;root.position.copy(P.pos);{const cl=(P.climbW>0||P.mant>0)&&P.mode==='robot',cb=cl?climbBack(F):0;P.mst=P.mant>0?(P.mst||0)+dt:0;const sw=P.mst>0&&P.mst<.3?(H.MIX?.45:.4)*H.HSC*Math.sin(PI*P.mst/.3):0;/* taking hold of the edge he swings out from the wall */P.cbk=(P.cbk||0)+(cb-(P.cbk||0))*Math.min(1,dt*12);P.cbw=(P.cbw||0)+((cl?1:0)-(P.cbw||0))*Math.min(1,dt*14);
    if(Math.abs(P.cbk)>.001){root.position.x-=Math.sin(P.face)*(P.cbk+sw);root.position.z-=Math.cos(P.face)*(P.cbk+sw)}if(P.pos.x>20000&&P.mode==='robot'&&P.cbw>.02)root.position.y+=Math.max(0,climbDrop(F)*P.cbw+.03-(P.pos.y-(P.gy??P.pos.y)));}root.position.y+=Math.sin(P.fall)*.45*s+(F.stair?F.stair.off:0)+(F.ledge?F.ledge.off:0);root.position.y+=(P.lift||0)*(1-P.K);root.rotation.set(-P.fall-(P.pitch||0)*(1-P.K),visFace(F,dt),(P.roll||0)*(1-P.K));tfaTurn(F,root);const rf=H.RSC&&H.RSC!==1?1+(H.RSC-1)*ss(.25,.85,K):1;root.scale.setScalar(s*rf);
  if(F.H.MIX&&F.H.CHUTE.p)canRecoil(F);crustPose(F,dt);
  {const fist=F.l1||(P.state==='ult'&&!(F.kit==='speed'&&!F.S.noUlt&&P.st<SW_T.grip-.03))||P.state==='ultAtk'||P.swT>0||P.state==='atkA'||P.state==='atkH'||P.state==='atkS'||P.state==='atkT'||(P.state==='atkG'&&P.hold&&(P.hold.k==='skew'||P.st<P.hold.D.hit+.06))||P.state==='dash'||P.state==='stun'||(P.landT>0&&(H.type==='speed'||H.MIX))||(H.BLD&&H.BLD.c>.2)||(P.state==='move'&&(F.clipOn==='fight'||F.clipOn==='idle'&&!H.MIX||F.clipOn==='stop'||F.clipOn==='air'||F.clipOn==='loco'&&F.runW>.3));for(const s of[1,-1]){const h=bn.hands[s];if(h){const f=fist&&!(H.MIX&&s>0&&P.state==='ult');h.O.visible=!f;h.Fi.visible=f}/* the hand that steadies the cannon stays flat */}}
  yieldShoulders(H,ss(.9,1,K));if(H.MIX&&H.CHUTE.p)canGrip(F,dt);if(K>.9)applyLean(F);root.updateMatrixWorld(true);if(P.cbw>.01&&P.mode==='robot')climbHands(F);invR.copy(root.matrixWorld).invert();
  if(K>0&&K<1)gcArms(H,invR);
  if(K>.9&&P.mode==='robot'){const sw=F.stair?F.stair.w:0,aw=aftStep(F,dt),pw=Math.max(sw,aw);if(pw<.5)footPlant(F,invR,ss(.9,1,K)*(1-pw*2));if(pw<1)ledgeLegs(F,dt,1-pw,invR);if(sw>0)stairLegs(F,dt);if(aw>0)aftLegs(F,dt)}else if(F.aft)F.aft.w=F.aft.on=0
  for(const p of parts){if(p.rig||p.skip)continue;let e=ss(p.w0,p.w1,K);if(p.form&&!p.lost){const w=Math.round(e*20)/20;if(p.fw!==w)formSet(p,w)}
    if(p.ride){// glued to another part (a window sliding down into its door)
      _hC.makeTranslation(0,-.62*ss(.35,1,e),0);p.g.matrix.multiplyMatrices(p.ride.g.matrix,_hC);p.g.matrixWorldNeedsUpdate=true;continue}
    if(p.hM){// carried by a nearby host (bone, or another part) until its window, then moves across to its robot place
      if(p.hostP)_hA.copy(p.hostP.g.matrix).multiply(p.hM).decompose(_h1,_hq1,_hs1);else _hA.multiplyMatrices(invR,p.host.matrixWorld).multiply(p.hM).decompose(_h1,_hq1,_hs1);
      let pR=p.pR,qR=p.qR;if(p.alt){pR=_ap.lerpVectors(p.pR,p.alt.p,P.ca);qR=_aq.copy(p.qR).slerp(p.alt.q,ss(0,1,P.ca))}
      _hB.multiplyMatrices(invR,p.bone.matrixWorld).multiply(_hC.compose(pR,qR,p.sR)).decompose(_h2,_hq2,_hs2);
      pp.lerpVectors(_h1,_h2,e);if(p.bump)pp.addScaledVector(p.bump,Math.sin(e*PI));pq.copy(_hq1).slerp(_hq2,e);ps.lerpVectors(_hs1,_hs2,e);
      p.g.matrix.compose(pp,pq,ps);p.g.matrixWorldNeedsUpdate=true;continue}
    let pR=p.pR,qR=p.qR;if(p.alt){pR=_ap.lerpVectors(p.pR,p.alt.p,P.ca);qR=_aq.copy(p.qR).slerp(p.alt.q,ss(0,1,P.ca))}
    if(p.def&&P.dfa>.001){const d=ss(0,1,P.dfa),sd=Math.sign(p.def.p.x);
      _fm.copy(bn.chest.matrixWorld).invert();_dv2.set(0,-.38,.12).applyMatrix4(bn.el[sd].matrixWorld).applyMatrix4(_fm);
      const GD=GUARD[H.type]||GUARD.base;_dv2.x=sd*(GD.dx+DRUM_OPEN.dx*ss(0,1,P.dop||0));if(p.open)drumPose(p,P.dop||0);_dv2.y+=GD.dy;_dv2.z=GD.dz;pR=_dp.lerpVectors(pR,_dv2,d);drumWay(d,_dv2);_dp.x+=sd*_dv2.x;_dp.y+=_dv2.y;_dp.z+=_dv2.z;qR=_dq.copy(qR).slerp(p.def.q,d)}
    if(p.pk){const a=ss(p.park[0],p.park[1],K);
      if(K<p.park[1]){pp.lerpVectors(p.pC,p.pk.p,a);if(p.bumpA)pp.addScaledVector(p.bumpA,Math.sin(a*PI));pq.copy(p.qC).slerp(p.pk.q,a);ps.lerpVectors(p.sC,p.pk.s,a)}
      else{pp.lerpVectors(p.pk.p,pR,e);if(p.bump)pp.addScaledVector(p.bump,Math.sin(e*PI));pq.copy(p.pk.q).slerp(qR,e);ps.lerpVectors(p.pk.s,p.sR,e)}}
    else if(p.follow){_fm.multiplyMatrices(p.follow.off,p.L).decompose(_fp,_fq,_fs);pp.lerpVectors(_fp,pR,e);pq.copy(_fq).slerp(qR,e);ps.lerpVectors(_fs,p.sR,e)}
    else{pp.lerpVectors(p.pC,pR,e);if(p.bump)pp.addScaledVector(p.bump,Math.sin(e*PI));pq.copy(p.qC).slerp(qR,e);ps.lerpVectors(p.sC,p.sR,e)}
    offM.compose(pp,pq,ps);(p.off||(p.off=new THREE.Matrix4())).copy(offM);p.g.matrix.multiplyMatrices(invR,p.bone.matrixWorld).multiply(offM);p.g.matrixWorldNeedsUpdate=true}
  // smaller robot body, same car: the panels keep their real car size on the robot (only the frame under them is scaled)
  if(rf!==1){_hC.makeScale(1/rf,1/rf,1/rf);for(const p of parts)if(!p.rig&&!p.skip)p.g.matrix.multiply(_hC)}
  if(K>0&&K<1)gcParts(H,K);
  // rigid riders (slabshot): carried by another part or a bone with their exact truck-mode relation, optionally swinging on a hinge
  for(let pass=0;pass<2;pass++)for(const p of parts)if(p.rig){const r=p.rig;if(r.part)_hA.copy(r.part.g.matrix);else if(i+1===NK&&p.name&&p.name.startsWith('frameA')){const o=r.bone,r0=H.keyR(o,i);_aq.setFromEuler(_e0.set(r0[0],r0[1],r0[2])).slerp(_q2.set(0,0,0,1),t);_shM.compose(o.position,_aq,o.scale);_hA.multiplyMatrices(invR,o.parent.matrixWorld).multiply(_shM).premultiply(_shT.makeTranslation(0,.012*t,.025*t))}else _hA.multiplyMatrices(invR,r.bone.matrixWorld);
    if(r.t){const u=ss(r.t.a,r.t.b,K);_hA.multiply(_hB.makeTranslation(r.t.v.x*u,r.t.v.y*u,r.t.v.z*u))}
    if(r.h){const t=r.h.amp*ss(r.h.a,r.h.b,K);_hA.multiply(_hB.makeTranslation(r.h.h.x,r.h.h.y,r.h.h.z)).multiply(_hB.makeRotationAxis(r.h.ax,t)).multiply(_hB.makeScale(...(r.h.sk?[1,1,1].map(()=>Math.max(.001,1-ss(r.h.sk[0],r.h.sk[1],K))):[1,1,1]))).multiply(_hB.makeTranslation(-r.h.h.x,-r.h.h.y,-r.h.h.z))}
    p.g.matrix.multiplyMatrices(_hA,r.L);p.g.matrixWorldNeedsUpdate=true}
  yieldParts(H,ss(.9,1,K),invR);// panels and wheels slide clear of the bent joints (19a)
  bladePose(H,invR);// the forearm shields open for the arm blades (19c)
  if(H.LINK)linkUpd(H,K);chvTick(H,K);
  // head hatch: the inner hood piece drops under the outer piece and slides out of the head's way; on the robot it stays folded away there, so the neck stands in an open well
  for(const p of parts)if(p.slide){const S=p.slide,a=ss(HT.o0,HT.o1,K),b=ss(HT.o1,HT.o2,K);S.g.visible=K<HT.c0;
    S.g.position.set(S.dn.x*a+S.out.x*b,S.dn.y*a+S.out.y*b,S.dn.z*a+S.out.z*b)}
  // drum arms: ball joint on the side of the back -> knuckle above the shoulder -> drum top
  if(H.DARMS.length){const vis=K>.9&&(P.dfa||0)>.05;for(const a of H.DARMS){const s=a.s,dp=parts.find(p=>p.def&&Math.sign(p.def.p.x)===s);
    const A0=_t0.set(s*1.17,.94,-.975).applyMatrix4(bn.chest.matrixWorld).applyMatrix4(invR);
    const u=DRUM_OPEN.up*ss(.2,1,P.dop||0),B0=_t1.set(s*.4,-.1*u-.01,1.68+.995*u).applyMatrix4(dp.g.matrixWorld).applyMatrix4(invR);
    const d=ss(.2,.6,ss(0,1,P.dfa||0)),M0=_t2.set(s*(2-.2*d),2.4+.2*d,-1.2+.6*d).applyMatrix4(bn.chest.matrixWorld).applyMatrix4(invR);
    const pts=[A0,M0,B0];for(let k=0;k<2;k++){const sg=a.segs[k],p0=pts[k],p1=pts[k+1],dv=_t3.set(p1.x-p0.x,p1.y-p0.y,p1.z-p0.z),L=dv.length();
      _q0.setFromUnitVectors(_UP,dv.normalize());
      sg.o.position.lerpVectors(p0,p1,.3);sg.o.quaternion.copy(_q0);sg.o.scale.set(1,L*.6,1);sg.i.position.lerpVectors(p0,p1,.72);sg.i.quaternion.copy(_q0);sg.i.scale.set(1,L*.56,1);
      sg.j.position.copy(p0);sg.o.visible=sg.i.visible=sg.j.visible=vis}
    a.clamp.position.set(s*.4,-.1*u,1.59+.995*u).applyMatrix4(dp.g.matrixWorld).applyMatrix4(invR);dp.g.matrix.decompose(_h1,_hq1,_hs1);a.clamp.quaternion.copy(_hq1).multiply(_q0.setFromAxisAngle(_h1.set(1,0,0),PI/2+.1));// seated flat on the drum's cap, rides up with it
    a.clamp.visible=vis}}
  // hands hit the ground: "탁!"
  if((F.prevK<.32)!==(K<.32)&&Math.abs(K-F.prevK)<.2){noise(.2,.6,900);tone(85,.2,'square',.16,40);if(F.isPlayer)shake=Math.max(shake,.32)}
  if(P.held)hldPlace(F);// in the hands of the one who holds him (18c)
  F.prevK=K;
  // drum shields: swing in front, then open; they close again before they swing back
  {const g=P.state==='guard';P.dfa=appr(P.dfa||0,g||P.dop>0?1:0,dt*4.5);P.dop=appr(P.dop||0,g&&P.dfa>.999?1:0,dt*(g?4:10))}
  const sp=P.mode==='car'&&K<.5?P.carSpd:0;
  for(const w of wheels){w.w.sp.rotation.x+=sp*dt/(.42*(w.w.st.scale.x||1)*s);w.w.st.rotation.y=w.front?P.turn*.45*(1-K):0}
  if(F.isPlayer){sun.position.set(P.pos.x-40,P.pos.y+70,P.pos.z+28);sun.target.position.copy(P.pos)}}

