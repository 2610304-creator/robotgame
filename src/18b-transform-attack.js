// ---------- transform attack (V373): out of the driving car straight into a blow ----------
// The transform button of the car does it by itself with an enemy anywhere within reach, at any speed and in any direction, those ahead first (tfaPick;
// the button is lit then). Pressed while he is still turning into the car it waits (P.tfW): two taps are enough. State 'atkT', P.tfa.
// Chugo launches into a corkscrew while he changes shape and comes out of it with the straight punch, then slides on in the lunge.
// Slabshot rears up, rises high and comes down with both fists: the one in front is driven into the road, the others round it are blown away.
// go: leaves the ground, a: the blow, d: end, k0..k1: change of shape, roll/rear: turn of the whole body (it moves as one, so nothing can cross)
// reach: where he lands in front of the target (x HSC, like the moves in 15), clip: tfHit (Blender)
const TFA={speed:{go:.13,a:.8,d:1.3,k0:0,k1:.56,reach:2.35,max:45},mixer:{go:.2,a:1.05,d:1.75,k0:0,k1:.8,reach:2.5,max:50}};
const tfaD=F=>TFA[F.kit==='mixer'?'mixer':'speed'];
function tfaPick(F,any){const P=F.P,D=tfaD(F);if(P.mode!=='car'||!any&&P.K>.05||P.hp<=0||P.conc>0||G.free||G.state!=='fight')return null;const f=fwd(F);let best=null,bs=1e9;
  for(const T of opponentsOf(F)){if(T.P.hp<=0||!T.H.root.visible)continue;const dx=T.P.pos.x-P.pos.x,dz=T.P.pos.z-P.pos.z,d=Math.hypot(dx,dz);if(d>D.max||Math.abs(T.P.pos.y-P.pos.y)>6)continue;
    const c=(dx*f.x+dz*f.z)/(d||1),sc=d+(1-c)*22+(T.P.state==='down'?40:0);if(sc<bs){bs=sc;best=T}}return best}
const tfaLies=O=>O.P.state==='down'||O.P.state==='getup';// a blow from above reaches one who lies
function tfaTry(F){const T=tfaPick(F);if(!T)return false;const P=F.P,v=P.carSpd;toggleTf(F);P.state='atkT';P.st=0;P.tfMo=0;P.queued=false;P.ms=F.kit==='mixer'?1:-1;const f=fwd(F);P.vel.set(f.x*v,0,f.z*v);
  P.tfa={T,D:tfaD(F),v,f,up:false,hit:false,sk:0};fxDust(P.pos.x-f.x*2,P.gy+.05,P.pos.z-f.z*2,4,.8);return true}
function tfaUpd(F,dt){const P=F.P,s=F.H.HSC,A=P.tfa;if(!A){P.state='move';return}const D=A.D,T=A.T.P,hv=F.kit==='mixer',u0=P.st;P.st+=dt;const u=P.st;
  if(u<D.a){P.K=clamp((u-D.k0)/(D.k1-D.k0),.001,1);
    // on to the spot in front of the target, wherever it has gone meanwhile
    const rem=Math.max(D.a-u,.05);let v=A.v;if(T.hp>0){const dx=T.pos.x-P.pos.x,dz=T.pos.z-P.pos.z,d=Math.hypot(dx,dz)||1;if(d>1.5*s)A.f=new V3(dx/d,0,dz/d);v=clamp((d-D.reach*s)/rem,-9,64)}
    const k=ss(0,.16,u);v=lerp(A.v,v,k);P.vel.set(A.f.x*v,0,A.f.z*v);A.lv=v;P.face=lerpAng(P.face,Math.atan2(A.f.x,A.f.z),1-Math.exp(-14*dt));
    if(!A.up&&u>=D.go){A.up=true;const t=D.a-u;P.vy=-GRAV*.5*t+clamp((T.gy??P.gy)-P.gy,-3,3)/t;P.wasAir=true;P.airTop=P.pos.y;sfx.jump();fxDust(P.pos.x,P.gy+.05,P.pos.z,hv?6:4.5,1);
      sparks2(P.pos.x-A.f.x*2,P.gy+.3,P.pos.z-A.f.z*2,-A.f.x*.6,.6,-A.f.z*.6,hv?26:18,10,.7);if(F.isPlayer)shake=Math.max(shake,hv?.35:.2)}
    if(u0<D.a-.16&&u>=D.a-.16)try{sfx.swing()}catch(e){}
    return}
  P.K=1;
  if(!A.hit){A.hit=true;P.vy=Math.min(P.vy,-14);const f=A.f,x=P.pos.x+f.x*D.reach*s,z=P.pos.z+f.z*D.reach*s,y=P.pos.y+(hv?1.2:2.6)*s,gy=P.gy;let n=0;P.thrT=-99;
    if(!hv){for(const O of opponentsOf(F))if((hitTest(O,x,y,z,2.1*s)||O===A.T&&Math.hypot(O.P.pos.x-x,O.P.pos.z-z)<2.6*s&&Math.abs(O.P.pos.y-P.pos.y)<4*s)&&damage(F,O,130*balBig(O),f,'down',x,y,z,tfaLies(O)?'stomp':'push')){n++;break}
      strike(x,y,z,2.2*s,f.x,f.z,34,9)}
    else{const L=opponentsOf(F).map(O=>[O,Math.hypot(O.P.pos.x-x,O.P.pos.z-z)]).filter(q=>q[1]<7*s&&Math.abs(q[0].P.pos.y-P.pos.y)<4*s).sort((a,b)=>a[1]-b[1]);
      L.forEach(([O,d],i)=>{const e=O.P.pos,l=Math.hypot(e.x-P.pos.x,e.z-P.pos.z)||1,dir=new V3((e.x-P.pos.x)/l,0,(e.z-P.pos.z)/l),near=!i&&d<3.2*s;if(damage(F,O,(near?150:70)*balBig(O),dir,'down',e.x,e.y+2.4*O.H.HSC,e.z,tfaLies(O)?near?'stomp':'push':near?'crush':'push'))n++});
      strike(x,gy+1,z,6*s,0,0,28,13);fxWave(x,gy+.05,z,8);fxStones(x,gy,z,18,12,.2);puff(x,gy+.3,z,18,11,1.6);if(CB.on&&!CB.tr)cbHit(x,gy+2,z,3,f.x,f.z,50,F)}
    fxDust(x,gy+.05,z,hv?8:5,1);fxStones(P.pos.x,gy,P.pos.z,hv?10:7,8,.13);sparks2(x,hv?gy+.4:y,z,f.x*.5,.7,f.z*.5,hv?40:28,14,.9);
    if(n){hitstop=Math.max(hitstop,.1);if(CB.on)cbSlow(.28,.45)}shake=Math.max(shake,hv?.9:.6);try{sfx.slam();if(hv)sfx.crash();else sfx.hit()}catch(e){}
    const v=hv?3:Math.min(20,(A.lv||0)*.55+6);P.vel.set(f.x*v,0,f.z*v)}
  else{P.vel.multiplyScalar(Math.pow(hv?.01:.05,dt));const v=Math.hypot(P.vel.x,P.vel.z);A.sk+=v*dt;if(!P.wasAir&&v>5&&A.sk>1.1){A.sk=0;for(const q of[1,-1])sparks2(P.pos.x+A.f.z*q*s-A.f.x*s*.6,P.gy+.15,P.pos.z-A.f.x*q*s-A.f.z*s*.6,-A.f.x*.3,.5,-A.f.z*.3,4,7,.6);fxDust(P.pos.x-A.f.x*s,P.gy+.05,P.pos.z-A.f.z*s,2,.6)}}
  if(u>=D.d){P.state='move';P.step=0;P.tfa=null;P.inv=Math.max(P.inv,.15)}}
// the turn of the whole body in the air, about the middle of whatever shape it has just then
const _tfP=new V3(),_tfH=new V3();
function tfaTurn(F,root){const P=F.P,A=P.tfa;if(P.state!=='atkT'||!A||P.st>=A.D.a)return;const D=A.D,s=F.H.HSC,u=P.st,h=lerp(.75,2.5,ss(.3,1,P.K))*s;
  if(F.kit==='mixer')root.rotation.x-=.5*ss(D.go-.12,D.go+.2,u)*(1-ss(D.k1-.3,D.k1,u));else{const q=ss(D.go+.03,D.k1+.02,u);root.rotation.z+=2*PI*q;root.rotation.x-=.22*Math.sin(PI*clamp((u-D.go+.05)/(D.k1-D.go),0,1))}
  _tfH.set(0,h,0);_tfP.copy(_tfH).applyEuler(root.rotation);root.position.add(_tfH).sub(_tfP)}
// the transform button is lit while it would strike
let tfaLit=false,tfaT=0;
function tfaButton(dt){tfaT-=dt;if(tfaT>0)return;tfaT=.1;const F=FIGHTERS[0],on=!!(F&&F.P.mode==='car'&&tfaPick(F,1));if(on!==tfaLit){tfaLit=on;$('bT').classList.toggle('hit',on)}}
{const st=document.createElement('style');st.textContent='#bT.hit{background:#d9471ae6!important;box-shadow:0 0 0 4px #ffcf3f}';document.head.appendChild(st)}
