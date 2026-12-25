// ---------- attack footwork: planted feet stay on their spot of the ground, steps carry the body ----------
// Trunk, arms and kicking legs come from the Blender clips; the standing legs are solved here. An attack knows which foot is in front:
// it strikes with the hand or leg that belongs there (P.ms), steps in as far as the lunge will really carry the body, pushes off the
// rear toe, braces on the front foot, and picks up the foot left behind afterwards. Out of the last attack both feet walk back under him.
// r: striking side: 'L' the foot in front, 'R' the rear one, 'A' the other side than the last cut, 1 fixed.  k: kind of footwork
//   step: the striking foot goes ahead   push: the other foot goes ahead, the striking one drives off its toe   pass: the striking foot
//   passes the other one and comes down with the blow   cut: pass when there is ground to cover, else step / push   kick: striking leg
//   free (clip) from fk[0] to fk[1], down by fk[2]   fly: both feet leave the ground   leap: jumped by the game, feet set where they land
// f: how far ahead the front foot goes, b: how far back the rear one stays, h: lift of the step, pv: [turn, heel lift] of the striking
// foot in the blow, sy: turn of the standing foot (units: Chugo's leg = 2.79)
const AFP={jab:{r:'L',k:'step',f:.62},cross:{r:'R',k:'push',f:.62,pv:[-.05,.6]},hook:{r:'L',k:'step',f:.5,pv:[-.5,.4]},upper:{r:'R',k:'push',f:.42,pv:[0,.7]},
  knee:{r:'R',k:'kick',f:.3,sy:.35,sp:.3,fk:[.03,.25,.37]},lowkick:{r:'R',k:'kick',f:.45,sy:.75,sp:.2,fk:[.02,.27,.38]},front:{r:'R',k:'kick',fw:1,f:.12,sy:.45,sp:.25,fk:[.02,.3,.41]},round:{r:'R',k:'kick',f:.35,sy:1,sp:.3,fk:[.04,.36,.5]},
  smash:{r:'R',k:'pass',f:.72,x:.3,h:1.15,t0:.28,st:1},stomp:{r:'R',k:'pass',f:.55,h:1.45,t0:.06,st:1},rip:{r:'R',k:'push',f:.5},drive:{r:'R',k:'fly',f:.62,fk:[.05,.25,.4],fo:[.08,.15]},
  slashL:{r:'A',k:'cut',f:.62,pv:[-.05,.5]},slashR:{r:'A',k:'cut',f:.62,pv:[-.05,.5]},slashDown:{r:'R',k:'leap',f:.7,b:.62},cleave:{r:'R',k:'leap',f:.68,b:.62},heart:{r:'R',k:'pass',f:.85,b:.95,t0:.2},limb:{r:'A',k:'cut',f:.75,b:1.05,pv:[.1,.7]},
  ultS:{r:-1,k:'pass',f:.8,b:.75,t0:.2},ultD:{r:-1,k:'pass',f:.8,x:.3,b:.75,h:.9,t0:.1,st:1},brace:{r:1,k:'brace',f:1.4,b:1.74},gun:{r:1,k:'brace',f:.36,b:.46},tfHit:{r:1,k:'leap',f:.8,b:.95}};
const AFM={ultS:{a:.3,d:.6,s:-1,lunge:7,reach:0},ultD:{a:.3,d:.6,s:-1,lunge:7,reach:0},brace:{a:.3,d:9,s:1,lunge:0,reach:0},gun:{a:.3,d:9,s:1,lunge:0,reach:0},tfHit:{a:.8,d:1.3,s:1,lunge:0,reach:0}};
// name of the footwork this robot is in (null: none), and the numbers of the move behind it
const aftN=F=>{const P=F.P;return P.state==='atkH'||P.state==='atkS'?AFP[P.mv]?P.mv:null:P.state==='atkT'?'tfHit':P.state==='ultAtk'?P.uv==='side'?'ultS':'ultD':P.state==='ult'&&(F.H.MIX?Math.hypot(P.vel.x,P.vel.z)<3:F.inp.mag<.1&&Math.hypot(P.vel.x,P.vel.z)<.6)?'brace':P.state==='move'&&F.gunStand?'gun':null},aftM=(P,n)=>AFM[n]||(P.state==='atkS'?SMV:HMV)[n];
const _afV=new V3(),_afW=new V3(),_afT={1:new V3(),'-1':new V3()},_afI=new THREE.Matrix4(),_afQ=new Q4(),_afQ2=new Q4(),_afE=new THREE.Euler(),_afO={x:0,z:0},_afY=new V3(0,1,0);
function aftOf(F){return F.aft||(F.aft={w:0,on:0,e:0,mv:null,n:0,f:{1:{ev:[]},'-1':{ev:[]}}})}
// size of one unit in the world, for this robot
function aftU(F){const H=F.H,A=aftOf(F);if(A.k!==H.root.scale.y){A.k=H.root.scale.y;A.L=(Math.abs(H.bn.kn[1].position.y)+Math.abs(H.bn.ft[1].position.y))*A.k;A.U=A.L/2.79;A.lat=(Math.abs(H.bn.th[1].position.x)+(H.MIX?.12:0))*A.k}return A.U}
// a foot's place seen from the body: out to its side, ahead (units, from the spot under the hip)
function aftRel(F,s,o){const A=aftOf(F),r=F.H.root,c=Math.cos(r.rotation.y),n=Math.sin(r.rotation.y),dx=A.f[s].x-r.position.x,dz=A.f[s].z-r.position.z;o.x=((dx*c-dz*n)*s-A.lat)/A.U;o.z=(dx*n+dz*c)/A.U;return o}
// where the feet are now, read off the joints
function aftGrab(F){const A=aftOf(F),H=F.H;if(!H.bn.ft[1])return;aftU(F);for(const s of[1,-1]){const f=A.f[s],ft=H.bn.ft[s],M=stairFoot(H)[s];ft.getWorldPosition(_afV);ft.getWorldQuaternion(_afQ);_afW.set(0,0,1).applyQuaternion(_afQ);
    f.yw=Math.atan2(_afW.x,_afW.z);f.p=clamp(-Math.asin(clamp(_afW.y,-1,1)),-.4,1.1);const p=f.p,c=Math.cos(p),n=Math.sin(p),ay=p>=0?M.ank*c+M.toe*n:M.ank*c-M.heel*n,az=p>=0?M.toe-M.toe*c+M.ank*n:M.heel*c+M.ank*n-M.heel;
    f.x=_afV.x-Math.sin(f.yw)*az;f.z=_afV.z-Math.cos(f.yw)*az;f.y=Math.max(0,_afV.y-H.root.position.y-ay);if(f.y<.1*A.U)f.y=0;f.sw=null;f.fk=0;f.pp=f.p;f.ev=[]}}
// which foot is in front: 1, -1, or 0 (level)
function aftLead(F){const A=aftOf(F);if(!F.H.bn.ft[1])return 0;if(!(A.w>.5))aftGrab(F);const a=aftRel(F,1,_afO).z,b=aftRel(F,-1,_afO).z;return a-b>.16?1:b-a>.16?-1:0}
// how far (units) the lunge of this attack is going to carry the body
function aftE(F,M,sw){const P=F.P,s=F.H.HSC,T=opp(F),dd=T&&T.P.hp>0?Math.hypot(T.P.pos.x-P.pos.x,T.P.pos.z-P.pos.z):99,full=M.lunge*s*(M.a+.03);return (M.lunge>=(sw?14:10)||M.leap?full:clamp(dd-(M.reach+.3)*s,0,full))/aftU(F)}
// the side an attack is made with (called when the attack starts). On the spot he boxes out of his stance (front hand, rear hand); with
// ground to cover every blow is a stride: the rear side comes through
function atkSide(F){const P=F.P,n=aftN(F),D=AFP[n],M=aftM(P,n||P.mv);if(!D||!F.H.bn.ft[1])return P.ms=M?M.s:1;const l=aftLead(F);P.stride=(D.k==='step'||D.k==='push')&&l!==0&&aftE(F,M,P.state==='atkS')>.8;
  if(P.stride){P.cutS=0;return P.ms=-l}
  if(D.r===1||D.r===-1){P.cutS=0;return P.ms=D.r}
  if(D.r==='A'){P.ms=P.step>0&&P.cutS?-P.cutS:l?-l:1;P.cutS=P.ms}else{P.ms=D.r==='L'?l||1:l?-l:1;P.cutS=D.k==='leap'||D.k==='pass'?P.ms:0}return P.ms}
// the steps of this attack
function aftPlan(F){const P=F.P,A=aftOf(F),U=aftU(F),nm=aftN(F),D=AFP[nm],sw=P.state==='atkS',M=aftM(P,nm),S=P.ms||1,O=-S,a=M.a,E=aftE(F,M,sw),rS={...aftRel(F,S,_afO)},rO={...aftRel(F,O,_afO)},hv=F.H.MIX,f=D.f*(hv?.85:1),b=-(D.b||.6)*(hv?nm==='tfHit'?.35:.8:1),fx=D.x||.1,bx=.14;
  const eS=[],eO=[],late=(t,z,x,yw)=>({t0:t,t1:t+.15,z,x,yw,h:.14,c:.34});let k=D.k;
  if(P.stride)k='pass';if(k==='cut')k=E>.75?'pass':rS.z>rO.z+.1?'step':'push';
  if(k==='step'){eS.push({t0:0,t1:a-.005,z:f,x:fx,yw:.08,h:.1});eO.push(late(a+.05,b,bx,.42))}
  else if(k==='push'){eO.push({t0:0,t1:a*.8,z:f,x:fx,yw:.1,h:.1,c:E>.5?0:.22});eS.push(late(a+.07,b,bx,.42))}
  else if(k==='pass'){const two=E>2.3;if(two)eO.push({t0:0,t1:a*.44,z:f*.7,x:fx,yw:.25,h:.12});eS.push({t0:two?a*.42:a*(D.t0||.1),t1:a-.005,z:f,x:fx,yw:.08,h:(D.h||.16)*(hv?.6:1),st:D.st});eO.push(late(a+.1,b,bx,.45))}
  else if(k==='kick'){eO.push({t0:0,t1:a*.72,z:f,x:.02,yw:D.sy*.5,h:.14});eS.push({fk:1,t0:D.fk[0],t1:D.fk[1]},{t0:D.fk[1],t1:D.fk[2],z:b,x:bx,yw:.4,h:.06,alt:[f+.25,fx,.1]});eO.push({t0:D.fk[2]-.01,t1:D.fk[2]+.13,z:f+.15,x:fx,yw:.1,h:.12,c:.4,alt:[b,bx,.42]})}
  else if(k==='fly'){eO.push({fk:1,t0:D.fo[0],t1:D.fo[1]},{t0:D.fo[1],t1:a-.005,z:f,x:fx,yw:.1,h:.05,st:.5});eS.push({fk:1,t0:D.fk[0],t1:D.fk[1]},{t0:D.fk[1],t1:D.fk[2],z:b,x:bx,yw:.4,h:.1,alt:[f,fx,.1]});eO.push({t0:D.fk[2],t1:D.fk[2]+.15,z:f,x:fx,yw:.1,h:.12,c:.4,alt:[b,bx,.42]})}
  else if(k==='brace'){const B=nm==='brace',p=BRF[1],q=BRF[-1];eS.push({t0:.02,t1:.2,z:f,x:B?p.x:.16,yw:B?p.yw:.12,h:.14});eO.push({t0:.18,t1:B?.38:.36,z:b,x:B?q.x:.22,yw:B?q.yw:.4,h:.14})}
  else if(k==='leap'){eS.push({fk:1,t0:M.a*.35,t1:9,land:[f,fx,.08]});eO.push({fk:1,t0:M.a*.35,t1:9,land:[b,bx,.42]})}
  A.S=S;A.alt=false;A.D=D;A.a=a;A.pv=(k==='step'&&nm!=='hook')||k==='pass'?null:D.pv;A.f[S].ev=eS;A.f[O].ev=eO;for(const q of[1,-1]){A.f[q].pv0=null;A.f[q].wasSw=!!A.f[q].sw;A.f[q].sw=null}
  // a foot still in the air comes down first
  for(const q of[1,-1]){const e=A.f[q],n=e.ev[0];if((e.y>0||e.wasSw||e.fk>0)&&!(n&&n.t0<.06&&!n.c)){const z=q===S?rS.z:rO.z,up=z>0;e.ev.unshift({t0:0,t1:Math.min(.1,(n?n.t0:1)-.001),z:up?f*.8:b*.8,x:up?fx:bx,yw:up?.1:.4,h:.02})}}}
// one foot through its list of steps at time u of the attack
function aftFoot(F,s,u,dt){const P=F.P,A=aftOf(F),U=A.U,H=F.H,r=H.root,f=A.f[s],yaw=r.rotation.y,c=Math.cos(yaw),n=Math.sin(yaw),gy=0,hv=H.MIX;
  const at=(x,z)=>{const X=(x*U+A.lat)*s,Z=z*U;_afO.x=r.position.x+X*c+Z*n;_afO.z=r.position.z-X*n+Z*c;return _afO};
  let e=f.ev[0];
  if(e&&!f.sw&&u>=e.t0){// begin the next step; a step with a threshold is only taken when the foot is that far off its place
    if(e.alt){const o=aftRel(F,-s,_afO).z;if(e.c?A.alt:o<-.1||A.D.fw){A.alt=true;e.z=e.alt[0];e.x=e.alt[1];e.yw=e.alt[2]}}
    if(e.c&&!e.alt&&!e.run){const v=(P.vel.x*n+P.vel.z*c)/U;if(aftRel(F,-s,_afO).z-v*.2<-.15){e.z=.4;e.x=.1;e.yw=.1;e.run=1}}// still sliding: this foot goes ahead instead of only closing up
    if(e.c){const o=aftRel(F,s,_afO);if(Math.hypot(o.z-e.z,(o.x-e.x)*.8)<e.c){f.ev.shift();e=null}}
    if(e){f.sw=e;f.t0=Math.max(e.t0,u-dt);f.x0=f.x;f.z0=f.z;f.y0=f.y;f.p0=f.p;f.yw0=f.yw}}
  e=f.sw;
  if(e&&e.fk){// free leg: the clip has it; keep track of where the foot is
    f.fk=Math.min(1,f.fk+dt/.05);H.bn.ft[s].getWorldPosition(_afV);const down=e.land&&P.pos.y<=(P.gy||0)+.05&&u>e.t0+.08;
    if(f.fk>=1){f.x=_afV.x;f.z=_afV.z;f.y=Math.max(0,_afV.y-r.position.y-stairFoot(H)[s].ank);f.p=.2;f.yw=yaw+s*.15}
    if(u>=e.t1||down){f.ev.shift();f.sw=null;if(down){at(e.land[1],e.land[0]);f.x=_afO.x;f.z=_afO.z;f.y=0;f.p=0;f.yw=yaw+s*e.land[2];f.fk=0;f.hit=1}else return aftFoot(F,s,u,dt)}
    return}
  f.fk=Math.max(0,f.fk-dt/.05);
  if(e){const t=clamp((u-f.t0)/Math.max(.02,e.t1-f.t0),0,1),q=t-.75*Math.sin(2*PI*t)/(2*PI),left=Math.max(0,e.t1-u);at(e.x,e.z);const tx=_afO.x+P.vel.x*left,tz=_afO.z+P.vel.z*left,D=Math.hypot(tx-f.x0,tz-f.z0)/U;
    f.x=f.x0+(tx-f.x0)*q;f.z=f.z0+(tz-f.z0)*q;f.y=f.y0*(1-ss(0,1,t))+(e.h+Math.min(.16,D*.05))*U*Math.sin(PI*Math.pow(t,e.h>.5?hv?1.9:1.25:.9));
    {const o=aftRel(F,s,_afO),z=Math.max(o.z,hv?e.z<-1?e.z:-1:-1.45);if(z!==o.z){at(o.x,z);f.x=_afO.x;f.z=_afO.z}}// never further behind than the leg is long
    let d=yaw+s*e.yw-f.yw0;d=Math.atan2(Math.sin(d),Math.cos(d));f.yw=f.yw0+d*ss(.1,.9,t);
    const push=Math.min(.55,.2+D*.2);f.p=f.p0*(1-ss(0,.3,t))+push*ss(0,.25,t)*(1-ss(.25,.7,t))-(e.h>.5?0:.16)*ss(.5,.85,t)*(1-ss(.92,1,t));
    if(t>=1){f.sw=null;f.ev.shift();f.y=0;f.p=0;f.hit=e.st||.01}}
  else{f.y=Math.max(0,f.y-dt*8*U);if(P.state==='atkT'){f.x+=P.vel.x*dt;f.z+=P.vel.z*dt}/* skids on with the body */// planted: fixed to the ground; past what the leg can reach it is dragged along
    const o=aftRel(F,s,_afO),wd=A.on&&A.mv&&A.mv.startsWith('brace'),zl=hv?wd?-1.7:-.8:-1.35,zh=hv?wd?1.35:.9:1.15,z=clamp(o.z,zl,zh),x=clamp(o.x,-.06,wd?.95:.75);if(z!==o.z||x!==o.x){const sl=Math.abs(z-o.z);at(x,z);f.x=_afO.x;f.z=_afO.z;if(sl*U>dt*2.5&&Math.random()<.35)puff(f.x,r.position.y+.1,f.z,1,2.5,.45)}
    // turning on the ball of the foot, heel off the ground
    let tp=0,ty=null;if(A.on&&A.D){if(s===A.S&&A.pv){const w=ss(A.a*.45,A.a,u)*(1-ss(A.a+.12,A.a+.26,u));tp=A.pv[1]*w;if(w>.01){if(f.pv0===null)f.pv0=f.yw;ty=f.pv0+angD(f.pv0,yaw+s*A.pv[0])*w}}
      else if(s===-A.S&&A.D.sy!==undefined){const w=ss(A.a*.5,A.a,u)*(1-ss(A.D.fk[1],A.D.fk[2],u));tp=A.D.sp*w;if(w>.01){if(f.pv0===null)f.pv0=f.yw;ty=f.pv0+angD(f.pv0,yaw+s*A.D.sy)*w}}}
    if(ty!==null)f.yw=ty;f.p+=(tp-f.p)*(1-Math.exp(-34*dt))}}
// the body has slid past both feet: the one further behind comes through, as often as it takes until he stands over his feet again
function aftCatch(F,u){const A=F.aft,P=F.P;for(const s of[1,-1]){const f=A.f[s],n=f.ev[0];if(f.sw||f.fk>.5||n&&!n.c&&n.t0-u<.07)return}
  const v=(P.vel.x*Math.sin(P.face)+P.vel.z*Math.cos(P.face))/A.U,a=aftRel(F,1,_afO).z,b=aftRel(F,-1,_afO).z;if(Math.max(a,b)-v*.04>-.12)return;const s=a<b?1:-1;
  A.f[s].ev.unshift({t0:u,t1:u+(F.H.MIX?.17:.14),z:clamp(.3+v*.04,.3,.62),x:.1,yw:.1,h:.14})}
// the lunge under the shoulder cannon: front foot (1) and rear foot (-1). While he turns with the stick the foot furthest off its place steps back onto it, one after the other
const BRF={1:{z:1.4,x:.58,yw:.2},'-1':{z:-1.74,x:.78,yw:.8}};
function braceFeet(F,u){const A=F.aft,yaw=F.H.root.rotation.y;let b=0,m=.35;for(const s of[1,-1]){const f=A.f[s];if(f.sw||f.ev.length)return;const q=BRF[s*A.S],o=aftRel(F,s,_afO),e=Math.hypot(Math.max(0,Math.abs(o.z-q.z)-.15),o.x-q.x)+.6*Math.abs(angD(yaw+s*q.yw,f.yw));if(e>m){m=e;b=s}}
  if(b)A.f[b].ev=[{t0:u,t1:u+.16,...BRF[b*A.S],h:.1}]}
// per frame, after the pose: feet, then the legs onto them. returns how much of the legs is solved here
function aftStep(F,dt){const P=F.P,H=F.H,A=F.aft,nm=P.mode==='robot'&&P.K>.95&&!P.legLost&&!F.wreck&&P.hp>0&&H.bn.ft[1]?aftN(F):null,atk=nm&&(P.ms||nm==='brace'||nm==='gun');
  if(!atk&&!(A&&A.w>0))return 0;const st=aftOf(F);aftU(F);const air=P.pos.y>(P.gy||0)+.05;
  if(atk){const key=nm+P.step+P.state,br=nm==='brace'||nm==='gun';if(!st.on||st.mv!==key||!br&&P.st<st.u){if(br)P.ms=nm==='gun'?aftLead(F)||1:-1;/* the leg under the cannon is the rear one */st.bt=0;if(!(st.w>.5))aftGrab(F);st.mv=key;st.on=1;st.w=1;st.gt=0;aftPlan(F)}st.u=P.st;st.w=1;st.bt+=dt;const u=br?st.bt:P.st;if(!air&&nm!=='tfHit')aftCatch(F,u);if(nm==='gun'&&u>.4)gunFeet(F,u);else if(nm==='brace'&&H.MIX&&u>.4)braceFeet(F,u);for(const s of[1,-1])aftFoot(F,s,u,dt)}
  else{// over: standing still, the feet walk back under him one after the other; anything else takes the legs over quickly
    if(st.on){st.on=0;st.gt=0;st.mv=null;for(const s of[1,-1]){const f=st.f[s];f.ev=[];if(f.sw&&f.sw.fk)f.sw=null}if(P.state==='move'&&F.inp.mag>.1)P.cyc=aftRel(F,1,_afO).z>=aftRel(F,-1,_afO).z?0:.5;
      if(P.state==='move'){const a=Math.abs(aftRel(F,1,_afO).z),b=Math.abs(aftRel(F,-1,_afO).z),q=a>b?1:-1;const i=x=>({z:0,x:H.MIX?.16:.12,yw:.17,h:.1,c:.05});st.f[q].ev=[{...i(),t0:.02,t1:.2}];st.f[-q].ev=[{...i(),t0:.2,t1:.38}]}}
    const still=P.state==='move'&&P.K>.95&&F.inp.mag<.1&&Math.hypot(P.vel.x,P.vel.z)<3&&!air&&!(P.landT>0)&&!(P.climbW>0)&&!P.legLost&&!F.wreck;st.gt+=dt;if(still&&st.gt<.4)aftCatch(F,st.gt);for(const s of[1,-1])aftFoot(F,s,st.gt,dt);
    if(!still||st.gt>.42)st.w=Math.max(0,st.w-dt/(P.state==='move'?.14:.07));if(!(st.w>0))return 0}
  for(const s of[1,-1]){const f=st.f[s];if(f.hit){const big=f.hit>=.5;if(!air||f.hit<1){puff(f.x,H.root.position.y+.15,f.z,big?9:2,big?6:3,big?1.1:.5);if(F.isPlayer||P.pos.distanceTo(FIGHTERS[0].P.pos)<25)sfx.step(big||H.MIX);if(big)shake=Math.max(shake,H.MIX?.2:.12)}f.hit=0}}
  return st.w}
// the long lunge of the shoulder cannon (brace): wider limits of ankle, knee and thigh, the knees turn with the feet, and
// the pelvis tips further forward, the waist takes half of it back (not while he walks: the walking legs hang from the pelvis). A.lg blends it in and out
const LUNGE={x:[-.95,.3],z:.75,kn:1.42,th:1.5,ext:.75,tilt:.12};
function aftAnk(H,L){for(const s of[1,-1]){const ft=H.bn.ft[s];_afE.setFromQuaternion(ft.quaternion,'XYZ');ft.quaternion.setFromEuler(_afE.set(clamp(_afE.x,L.x[0],L.x[1]),_afE.y,clamp(_afE.z,-L.z,L.z)));ft.updateMatrixWorld(true)}}
function aftLegs(F,dt){const P=F.P,H=F.H,bn=H.bn,A=F.aft,w0=ss(0,1,A.w),k=A.k,FT=stairFoot(H),T=_afT,gy=H.root.position.y,PM=H.MIX?.5:1,hv=H.MIX,on=A.on&&A.mv&&A.mv.startsWith('brace');A.lg=clamp((A.lg||0)+(on?dt/.18:-dt/.2),0,1);
  const G=hv?ss(0,1,A.lg):0,mx=(a,b)=>a+(b-a)*G,L0=ANKLIM[H.type]||ANKLIM.base,LM=G?{x:[mx(L0.x[0],LUNGE.x[0]),mx(L0.x[1],LUNGE.x[1])],z:mx(L0.z,LUNGE.z)}:L0,kM=H.MIX?mx(STK.mixer,LUNGE.kn):1.58;
  const ank=(s,p)=>{const f=A.f[s],M=FT[s],c=Math.cos(p),n=Math.sin(p),ay=p>=0?M.ank*c+M.toe*n:M.ank*c-M.heel*n,az=p>=0?M.toe-M.toe*c+M.ank*n:M.heel*c+M.ank*n-M.heel;return T[s].set(f.x+Math.sin(f.yw)*az,gy+f.y+ay,f.z+Math.cos(f.yw)*az)};
  if(G){const q=LUNGE.tilt*G*w0,X=_afW.set(1,0,0);bn.hips.quaternion.multiply(_afQ.setFromAxisAngle(X,q));bn.waist.quaternion.premultiply(_afQ.setFromAxisAngle(X,-q*.5));bn.hips.updateMatrixWorld(true)}
  // hips: never higher than the planted legs reach (the rear one with its heel up)
  {const rl=A.L*A.L;let hi=1e9,lo=-1e9;for(const s of[1,-1]){const f=A.f[s];if(f.fk>0||f.sw&&(!hv||f.sw.st>=.5))continue;bn.th[s].getWorldPosition(_afV);const back=aftRel(F,s,_afO).z<-.15,t=ank(s,Math.max(f.p,back?PM*.8*(1-G):0));if(!f.sw)hi=Math.min(hi,t.y+Math.sqrt(Math.max(.04,.975*rl-(t.x-_afV.x)**2-(t.z-_afV.z)**2))-_afV.y);
      if(hv&&t.z*Math.cos(H.root.rotation.y)+t.x*Math.sin(H.root.rotation.y)<_afV.z*Math.cos(H.root.rotation.y)+_afV.x*Math.sin(H.root.rotation.y)+.35*A.U)lo=Math.max(lo,t.y+Math.sqrt(Math.max(.04,(f.sw?.74:mx(.8,.6))*rl-(t.x-_afV.x)**2-(t.z-_afV.z)**2))-_afV.y)}// the mixer truck's tanks: no deep bend of a leg that is under or behind him
    const e=clamp(Math.min(Math.max(0,lo),hi),-.3*A.L,.2*A.L);A.e+=(e-A.e)*(1-Math.exp(-(e>0?70:e<A.e?40:14)*dt));bn.hips.position.y+=A.e*w0/k;bn.hips.updateMatrixWorld(true)}
  _afI.copy(bn.hips.matrixWorld).invert();const hm=bn.hips.matrixWorld.elements,hp=Math.asin(clamp(-hm[9]/k,-1,1)),hy=Math.atan2(hm[8],hm[10]);
  // the legs never cross: seen from the pelvis (which turns into the blow) each foot stays on its own side, a little further out while they pass
  {const z1=aftRel(F,1,_afO).z,z2=aftRel(F,-1,_afO).z,near=1-ss(.45,.95,Math.abs(z1-z2)),e=bn.hips.matrixWorld.elements;for(const s of[1,-1]){const f=A.f[s];if(f.fk>.5)continue;const th=bn.th[s],d=_afV.copy(ank(s,f.p)).applyMatrix4(_afI).sub(th.position),m=(hv?.02:-.05)+.1*near,q=m-s*d.x/Math.max(1,-d.y);
    if(q>0){const l=q*Math.max(1,-d.y)*s*w0;f.x+=e[0]*l;f.z+=e[2]*l}}}
  for(const s of[1,-1]){const f=A.f[s],w=w0*(1-ss(0,1,f.fk));if(w<=0)continue;const th=bn.th[s],kn=bn.kn[s],ft=bn.ft[s],a=kn.position,b=ft.position,la=a.lengthSq(),lb=b.lengthSq(),AA=a.y*b.y+a.z*b.z,B=a.z*b.y-a.y*b.z,R=Math.hypot(AA,B),rmax=Math.sqrt(la+lb+2*R*Math.cos(.06));let kk,al,g,p=f.p;const tM=H.MIX?mx(STH.mixer,LUNGE.th):f.sw?f.sw.st>=.5?1.5:1.02:1.25;
    {const d=angD(hy,f.yw),q=clamp(d,-.75,.75);if(q!==d&&!f.sw)f.yw=hy+q}// the foot turns on its ball when the hips turn further than the ankle does
    const ty=G*clamp(angD(hy,f.yw),-.6,.6)*(s===A.S?1:.3);// the knee points where the foot points
    for(let n=0;n<9;n++){const d=_afV.copy(ank(s,p)).applyMatrix4(_afI).sub(th.position);if(ty)d.applyAxisAngle(_afY,-ty);let D=d.length();
      if(D>rmax){if(p<PM&&p>=0&&n<8){p=Math.min(PM,p+.13);continue}d.multiplyScalar(rmax/D);D=rmax}
      kk=clamp(Math.acos(clamp((D*D-la-lb)/2/R,-1,1))+Math.atan2(B,AA),.05,kM);const ck=Math.cos(kk),sk=Math.sin(kk),ey=a.y+b.y*ck-b.z*sk,ez=a.z+b.y*sk+b.z*ck;
      {const m=mx(.55,.85);g=Math.asin(clamp(-d.x/ey,-m,m))};al=Math.atan2(d.z,d.y)-Math.atan2(ez,ey*Math.cos(g));if(al>PI)al-=2*PI;else if(al<-PI)al+=2*PI;al=clamp(al,-tM,hv?mx(.14,LUNGE.ext):2);if(hv)kk=clamp(kk,.44*ss(.36,.57,-al)*(1-G),mx(.96+.27*ss(.36,.6,-al),LUNGE.kn));
      const sh=hp+al+kk,q=clamp(p,sh+LM.x[0]+.02,sh+LM.x[1]-.02);if(Math.abs(q-p)<.012)break;p=p+(q-p)*.8}
    f.pr=p;_afQ.setFromEuler(_afE.set(al,0,g));if(ty)_afQ.premultiply(_afQ2.setFromAxisAngle(_afY,ty));th.quaternion.slerp(_afQ,w);_afQ.setFromEuler(_afE.set(kk,0,0));kn.quaternion.slerp(_afQ,w);th.updateMatrixWorld(true);
    kn.getWorldQuaternion(_afQ2).invert();_afQ.setFromEuler(_afE.set(0,f.yw,0));_afQ2.multiply(_afQ).multiply(_afQ.setFromEuler(_afE.set(p,0,0)));ft.quaternion.slerp(_afQ2,w);ft.updateMatrixWorld(true)}
  if(G)aftAnk(H,LM);else ankClamp(H)}
