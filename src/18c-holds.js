// ---------- holds (V374): he seizes the enemy, and from then on the two bodies move as one ----------
// Both play Blender clips on one clock (tools/motion-blender/holds.py). The enemy's body hangs from his hands or blades: hldPlace moves it, after
// both are posed, so that the held limbs lie in the palms. State 'atkG' with P.hold on him, 'held' with P.held on the enemy.
//   swing Chugo, last blow of a fist chain: strikes the chest, catches the legs that whip up, one turn with him as a club, lets go
//   skew  Chugo, a blade thrust that lands: lifts him on both blades over his head, he crashes down behind him, Chugo wheels round
//   slam  Slabshot, last blow of a fist chain: the same catch, then the enemy is his hammer, twice
//   blast Slabshot, cannon button with an enemy right in front: by the arms up to the muzzle, one round into the chest
// hit: the hands arrive, w: from where to where the body goes over into the hands, rel: lets go, d: end, d0: distance at the hit (x HSC)
// at: held limb [bones, share of the way], th: half thickness of his hand, ph: pitch of the enemy (1.57 on his back, head away) over time
const HLD={
  swing:{hv:0,clip:'hSwing',v:'vLegs',hit:.17,w:[.17,.42],rel:1.42,d:1.95,d0:3.1,min:1.2,max:5.4,at:['kn','ft',.65],gap:7,ph:[[.17,0],[.42,1.75],[.62,1.62],[.9,1.5],[1.42,1.5]]},
  skew: {hv:0,clip:'hSkew',v:'vSkew',hit:0,w:[0,.12],rel:.56,d:1.2,d0:3.1,min:.5,max:6,gap:6,fly:.42,to:5.2},
  slam: {hv:1,clip:'hSlam',v:'vLegs',hit:.2,w:[.2,.5],rel:1.84,d:2.35,d0:2.95,min:1.2,max:5,at:['kn','ft',.85],gap:7,im:1.17,ph:[[.2,0],[.5,1.85],[.66,1.6],[.92,.4],[1.02,.25],[1.17,2.4],[1.27,2.4],[1.42,1.5],[1.62,.4],[1.7,.25],[1.84,2.4]]},
  blast:{hv:1,clip:'hBlast',v:'vGrip',hit:.28,w:[.2,.34],rel:1,d:1.75,d0:3.2,min:1,max:5,at:['el','hand',.95],gap:0,ph:[[0,0],[.3,0],[.62,-.12],[.82,.05],[1,.08]]}};
const HLH=[.17,.25,.22];// half size of a hand
const HLB=[[4.7,-1.16],[5.9,-.8],[2.42,-.32]];// back of a robot in side view (height, depth): what touches the ground when he lies
const _hlA=new V3(),_hlB=new V3(),_hlC=new V3(),_hlD=new V3(),_hlQ=new Q4();
const hldPh=(L,t)=>{let i=0;while(i<L.length-2&&t>L[i+1][0])i++;const a=L[i],b=L[i+1];return a[1]+(b[1]-a[1])*ss(a[0],b[0],t)};
// steepest pitch at which the back just touches the ground, the point (gy, gz) of the body being h above it (all in units of the body)
function hldLow(h,gy,gz){let a=1.3,b=2.7;for(let i=0;i<9;i++){const m=(a+b)/2,c=Math.cos(m),n=Math.sin(m);let l=9;for(const[y,z]of HLB)l=Math.min(l,(y-gy)*c+(z-gz)*n);if(h+l>0)a=m;else b=m}return a}
// let go with the feet still high: the shoulders stay on the ground while the legs come down
function hldLie(F,dt){const P=F.P,s=F.H.root.scale.x,h=(P.pos.y-(P.gy||0))/s+.45;return Math.max(1.45,Math.min(P.fall,hldLow(h,0,0)))}
function hldFree(x,z,y,r,s){const g=groundAt(x,z,y+1);if(Math.abs(g-y)>.8)return false;let ok=true;nearCols(x,z,c=>{if(ok&&!c.cam&&(c.h??1.8)>y+1.1&&(c.y0||0)<y+5.6*s&&colOver(c,x,z,r))ok=false});return ok}
function hldRoom(F,k,fx,fz){const P=F.P,s=F.H.HSC,q=(d,a)=>{const c=Math.cos(a),n=Math.sin(a);return hldFree(P.pos.x+(fx*c+fz*n)*d*s,P.pos.z+(fz*c-fx*n)*d*s,P.gy||0,1.3*s,s)};
  if(k==='swing'){for(let i=0;i<12;i++)if(!q(5.6,i*PI/6)||!q(3,i*PI/6))return false;return true}
  const b=k==='skew'?PI:0;for(const d of k==='blast'?[3,4.6]:[2.6,4.6,6.4])if(!q(d,b))return false;return true}
function hldOk(F,D,T){const P=T.P,s=F.H.HSC;if(P.hp<=0||P.mode!=='robot'||P.K<.95||P.state==='down'||P.state==='getup'||P.state==='held'||P.state==='guard'||P.thr||P.armLost||P.legLost||P.climbW>0||P.inv>0&&D.hit>0||!T.H.root.visible||!D.hv&&T.H.MIX||T.wreck||T.split)return false;
  const d=Math.hypot(P.pos.x-F.P.pos.x,P.pos.z-F.P.pos.z)/s;return d>D.min&&d<D.max&&Math.abs(P.pos.y-F.P.pos.y)<1.2}
function hldTry(F,k,T){const P=F.P,D=HLD[k];if(F!==FIGHTERS[0]||!!F.H.MIX!==!!D.hv||!D.hv&&F.type!=='speed'||G.free||G.state!=='fight'||CB.on&&CB.tr||P.hp<=0||P.wasAir||P.K<.95||P.armLost||P.legLost||time-(P.hldT??-99)<D.gap||!mclip(F,D.clip))return false;
  if(!T){const f=fwd(F);let bs=1e9;for(const E of opponentsOf(F)){if(!hldOk(F,D,E))continue;const dx=E.P.pos.x-P.pos.x,dz=E.P.pos.z-P.pos.z,d=Math.hypot(dx,dz)||1,c=(dx*f.x+dz*f.z)/d;if(c<.5)continue;const q=d+(1-c)*5;if(q<bs){bs=q;T=E}}}
  if(!T||!hldOk(F,D,T))return false;const t=T.P,dx=t.pos.x-P.pos.x,dz=t.pos.z-P.pos.z,l=Math.hypot(dx,dz)||1;if(!hldRoom(F,k,dx/l,dz/l))return false;
  if(t.conc>0)breakCrust(T);const h={k,D,T,A:F,f:new V3(dx/l,0,dz/l),p:t.pos.clone(),ph:0,sp:0,hit:false,n:0,set:new Set(),a0:0,off:null};
  P.state='atkG';P.st=0;P.hold=h;P.hldT=time;P.queued=false;P.hitDone=false;P.step=0;P.pin=null;P.grab=null;
  t.state='held';t.held=h;t.st=0;t.vel.set(0,0,0);t.vy=0;t.kb=0;t.queued=false;t.landT=0;t.fireT=0;return true}
// the enemy, every step
function hldHeld(F,dt){const P=F.P,h=P.held,A=h&&h.A.P;if(!h||A.state!=='atkG'||A.hold!==h||P.hp<=0){hldDrop(F);return}
  P.st=A.st;P.inv=Math.max(P.inv,.1);P.vel.set(0,0,0);P.vy=0;P.wasAir=true;P.airTop=P.pos.y;P.gy=groundAt(P.pos.x,P.pos.z,P.pos.y+.5);P.fall=h.ph;P.pitch=P.roll=P.lift=0;P.climb=false;
  F.H.BLD.c=appr(F.H.BLD.c,0,dt*6);F.H.CAN.c=appr(F.H.CAN.c,0,dt*6);P.comboT-=dt;P.lag=P.lag>P.hp?Math.max(P.hp,P.lag-dt*(P.comboT>0?60:420)):P.hp}
// comes loose without a blow (the other one was stopped, the round is over)
function hldDrop(F){const P=F.P,h=P.held;if(h&&h.A.P.hold===h&&h.A.P.state!=='atkG')h.A.P.hold=null;P.held=null;if(P.state!=='held')return;P.state='down';P.st=0;P.react=null;P.faceTo=null;P.spinV=0;P.inv=0;if(P.fall<-.5)P.fall+=2*PI}
// a blow within the hold: never the last one, he is still needed
function hldHurt(F,T,n,x,y,z,f){const P=T.P,q=T.S.def*(F.S.atk||1),s=P.state;P.inv=0;const d=Math.min(n,(P.hp-1.6)/q);if(d<1)return;damage(F,T,d,f,'heavy',x,y,z,'body');P.state=s;P.vel.set(0,0,0);P.kb=0;P.inv=.1}
// the blow that ends it
function hldEnd(F,T,n,x,y,z,f,react){const P=T.P,fall=P.fall;P.held=null;P.inv=0;F.P.thrT=-99;const ok=damage(F,T,n,f,'down',x,y,z,react);if(!ok){P.held=null;hldDrop(T);return false}P.fall=fall;P.st=0;return true}
function hldUpd(F,dt){const P=F.P,h=P.hold,s=F.H.HSC;if(!h){P.state='move';return}const D=h.D,T=h.T,t=T.P,on=t.held===h,u0=P.st;P.st+=dt;const u=P.st,k=h.k,f=h.f;
  P.vel.multiplyScalar(Math.pow(.002,dt));P.bladeT=3.2;
  if(on&&u<D.hit){// up to him, or he is shoved to where the hands meet him
    const dx=h.p.x-P.pos.x,dz=h.p.z-P.pos.z,l=Math.hypot(dx,dz)||1,rem=Math.max(D.hit-u,dt),g=l-D.d0*s;f.set(dx/l,0,dz/l);if(g>0){const v=Math.min(g/rem,42);P.vel.set(f.x*v,0,f.z*v)}else{P.vel.set(0,0,0);const m=Math.min(-g,-g*dt/rem);h.p.x+=f.x*m;h.p.z+=f.z*m}
    P.face=lerpAng(P.face,Math.atan2(f.x,f.z),1-Math.exp(-26*dt));t.face=lerpAng(t.face,Math.atan2(-f.x,-f.z),1-Math.exp(-22*dt))}
  if(on&&!h.hit&&u>=D.hit){h.hit=true;h.a0=Math.atan2(f.x,f.z);h.a1=h.a0;P.face=h.a0;const x=h.p.x-f.x*s*.7,z=h.p.z-f.z*s*.7,y=P.pos.y+4*s*(k==='slam'?.8:1);
    if(k==='swing'||k==='slam'){hldHurt(F,T,k==='slam'?50:40,x,y,z,f);sparks2(x,y,z,f.x,.4,f.z,20,11,.8);hitstop=Math.max(hitstop,.05);shake=Math.max(shake,.3)}else if(k==='blast'){sfx.crash();sparks2(x,y,z,0,.6,0,10,7,1)}
    if(k==='swing')h.a1=h.a0+2*PI+hldAim(F,T,h.a0)}
  if(!on){if(u<D.rel&&!h.end){h.end=1;P.st=Math.max(u,D.d-.35)}}
  else{t.face=P.face+PI;
    if(D.ph){h.ph=hldPh(D.ph,u);if(u>D.w[0]&&u<D.w[1]&&k!=='blast'){h.p.x+=f.x*3.5*dt;h.p.z+=f.z*3.5*dt}}}
  if(k==='swing'){if(h.hit&&u>.5){const q=clamp((u-.5)/(D.rel-.5),0,1),b=P.face;P.face=u<D.rel?h.a0+(h.a1-h.a0)*Math.pow(q,1.75):h.a1+.4*(1-Math.exp(-7*(u-D.rel)));
      if(on){hldClub(F,h,b,P.face);h.du=(h.du||0)+dt;if(h.du>.07){h.du=0;fxDust(P.pos.x+Math.sin(P.face+2)*s,P.gy+.05,P.pos.z+Math.cos(P.face+2)*s,2.4,.5)}}
      if(u0<.75&&u>=.75||u0<1.1&&u>=1.1)try{sfx.swing()}catch(e){}}
    if(on&&u>=D.rel){const d=new V3(Math.sin(h.a1),0,Math.cos(h.a1)),x=t.pos.x,y=t.pos.y+1,z=t.pos.z;hldEnd(F,T,95,x+d.x*2*s,y,z+d.z*2*s,d,'push');try{sfx.swing();sfx.slam()}catch(e){}fxDust(P.pos.x,P.gy+.05,P.pos.z,5,.9);shake=Math.max(shake,.5);if(CB.on)cbSlow(.3,.4)}}
  else if(k==='slam'){for(const[i,q]of[[0,D.im],[1,D.rel]])if(on&&h.n===i&&u>=q){h.n++;hldQuake(F,T,h,i)}
    if(u0<1.04&&u>=1.04||u0<1.72&&u>=1.72)try{sfx.swing()}catch(e){}}
  else if(k==='blast'){if(on&&u>=D.rel)hldFire(F,T,h)}
  else if(k==='skew'){if(on&&u<D.rel){t.face=h.a0+PI;if(Math.random()<.3)burst(t.pos.x,t.pos.y+3*s,t.pos.z,2,5,.6)}
    if(on&&u>=D.rel&&!h.fly){h.fly=true;const e=T.H.root.scale.x;hldMid(T,_hlA);const ex=P.pos.x-f.x*D.to*s,ez=P.pos.z-f.z*D.to*s,ey=groundAt(ex,ez,P.pos.y+1)+.85*e,q=D.fly;h.c=_hlA.clone();h.v=new V3((ex-_hlA.x)/q,(ey-_hlA.y)/q+17*q,(ez-_hlA.z)/q);h.q0=h.ph;clank(520,0,.12);bladeSfx(2)}
    if(h.fly){P.face=h.a0+PI*ss(D.rel+.06,D.rel+D.fly,u);if(on){const q=clamp((u-D.rel)/D.fly,0,1);h.ph=h.q0+(1.45-2*PI-h.q0)*q;t.face=h.a0+PI;
        if(q>=1){t.fall=h.ph=1.45;const x=t.pos.x,z=t.pos.z,gy=groundAt(x,z,t.pos.y+1.5);t.pos.y=gy;if(hldEnd(F,T,100,x+f.x*2*s,gy+1,z+f.z*2*s,f,'crush')){t.vel.set(-f.x*7,0,-f.z*7);t.vy=3;t.faceTo=null}
          const cx=x+f.x*2.6*s,cz=z+f.z*2.6*s;fxDust(cx,gy+.05,cz,6.5,1);fxStones(cx,gy,cz,12,9,.15);puff(cx,gy+.3,cz,10,8,1.2);sparks2(cx,gy+.4,cz,-f.x*.5,.7,-f.z*.5,26,12,.9);strike(cx,gy+1,cz,3.4*s,-f.x,-f.z,24,9);hitstop=Math.max(hitstop,.08);shake=Math.max(shake,.6);sfx.slam();sfx.crash();if(CB.on)cbSlow(.3,.4)}}}}
  if(u>=D.d){P.state='move';P.step=0;P.hold=null;P.inv=Math.max(P.inv,.2);if(t.held===h)hldDrop(T)}}
// which way he lets go: at another enemy if there is one in reach, else straight on (a full turn and at most a third more or less)
function hldAim(F,T,a0){const P=F.P;let b=0,bd=9;for(const E of opponentsOf(F)){if(E===T||E.P.hp<=0)continue;const dx=E.P.pos.x-P.pos.x,dz=E.P.pos.z-P.pos.z,d=Math.hypot(dx,dz);if(d<8||d>24)continue;const q=angD(a0,Math.atan2(dx,dz));if(Math.abs(q)<Math.min(bd,2.1)){bd=Math.abs(q);b=q}}return b}
// the body in his hands sweeps the circle round him from direction b to a: whoever stands there is mown down
function hldClub(F,h,b,a){const P=F.P,s=F.H.HSC;if(P.st<.62)return;for(const O of opponentsOf(F)){if(O===h.T||h.set.has(O)||O.P.hp<=0||Math.abs(O.P.pos.y-P.pos.y)>3*s)continue;const dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,d=Math.hypot(dx,dz);if(d>6.9*s)continue;
    const q=angD(b,Math.atan2(dx,dz));if(q<-.12||q>a-b+.3)continue;h.set.add(O);const r=Math.atan2(dx,dz),dir=new V3(Math.cos(r)*.8+Math.sin(r)*.6,0,-Math.sin(r)*.8+Math.cos(r)*.6);
    if(damage(F,O,60,dir,'down',O.P.pos.x,P.pos.y+3*s,O.P.pos.z,'side')){sparks2(O.P.pos.x,P.pos.y+3*s,O.P.pos.z,dir.x,.4,dir.z,26,13,.9);hitstop=Math.max(hitstop,.05);shake=Math.max(shake,.4);sfx.crash()}}
  h.cs=(h.cs||0)+Math.abs(a-b);if(h.cs>.5){h.cs=0;const x=Math.sin(a),z=Math.cos(a);strike(P.pos.x+x*4.4*s,P.pos.y+2.6*s,P.pos.z+z*4.4*s,2*s,z,-x,24,7)}}
// the enemy comes down on the road like a hammer
function hldQuake(F,T,h,last){const P=F.P,t=T.P,s=F.H.HSC,f=h.f,x=P.pos.x+f.x*5*s,z=P.pos.z+f.z*5*s,gy=P.gy||0;
  if(last){if(hldEnd(F,T,95,x,gy+1.5,z,f,'crush')){t.vel.set(0,0,0);t.vy=0;t.faceTo=null}}else hldHurt(F,T,65,x,gy+1.5,z,f);
  for(const O of opponentsOf(F)){if(O===T||O.P.hp<=0)continue;const dx=O.P.pos.x-x,dz=O.P.pos.z-z,d=Math.hypot(dx,dz)||1;if(d<4.6*s&&Math.abs(O.P.pos.y-P.pos.y)<4*s)damage(F,O,55,new V3(dx/d,0,dz/d),'down',O.P.pos.x,O.P.pos.y+2.4,O.P.pos.z,'side')}
  strike(x,gy+1,z,4.6*s,0,0,26,12);fxWave(x,gy+.05,z,last?8:6);fxDust(x,gy+.05,z,last?8:6,1);fxStones(x,gy,z,last?18:12,11,.19);puff(x,gy+.3,z,12,9,1.4);sparks2(x,gy+.5,z,f.x*.4,.8,f.z*.4,30,13,1);if(CB.on)cbHit(x,gy+2,z,3,f.x,f.z,40,F);
  hitstop=Math.max(hitstop,last?.1:.07);shake=Math.max(shake,last?.85:.6);sfx.slam();sfx.crash();if(CB.on&&last)cbSlow(.3,.45)}
// one round with the muzzle against his chest
function hldFire(F,T,h){const P=F.P,t=T.P,s=F.H.HSC,f=h.f,p=F.H.CHUTE.p;F.H.root.updateMatrixWorld(true);const m=new V3(0,0,1.05+(F.H.CHUTE.x?1.3:0)).applyMatrix4(p.g.matrixWorld);roundMuzzle(F,m,f);try{sfx.conc()}catch(e){}
  const x=m.x+f.x*1.2,z=m.z+f.z*1.2;if(hldEnd(F,T,150,x,m.y,z,f,'push')){t.vel.multiplyScalar(1.2);t.vy*=.8}concBlast(x,m.y-.3,z,1.5*s,f.x,f.z);P.shots=1;P.vel.set(-f.x*9,0,-f.z*9);hitstop=Math.max(hitstop,.1);shake=Math.max(shake,.8);if(CB.on)cbSlow(.25,.5)}
// middle of the enemy's trunk
function hldMid(T,o){return T.H.bn.waist.getWorldPosition(o).lerp(T.H.bn.chest.getWorldPosition(_hlC),.25)}
// a point on both limbs of a pair: v -> the middle, returns half their distance
function hldPair(H,a,b,q,v){H.bn[a][1].getWorldPosition(_hlA).lerp(H.bn[b][1].getWorldPosition(_hlC),q);H.bn[a][-1].getWorldPosition(_hlB).lerp(H.bn[b][-1].getWorldPosition(_hlC),q);const d=_hlA.distanceTo(_hlB)/2;v.addVectors(_hlA,_hlB).multiplyScalar(.5);return d}
const _hlT=new V3(),_hlG=new V3(),_hlF=new V3();
// after both are posed: the body goes into the hands
function hldPlace(F){const P=F.P,h=P.held;if(!h||P.state!=='held')return;const D=h.D,H=F.H,A=h.A,B=A.H,r=H.root,s=r.scale.x,u=A.P.st,yaw=B.root.rotation.y;let w=ss(D.w[0],D.w[1],u);
  if(h.k==='skew'){const f=_hlF.set(Math.sin(h.a0),0,Math.cos(h.a0));
    if(!h.fly){// on the blades: middle and direction of the two
      _hlT.set(0,0,0);_hlD.set(0,0,0);for(const q of[1,-1]){const g=B.BL[q];g.localToWorld(_hlA.set(0,0,0));g.localToWorld(_hlB.set(0,-2.1,0));_hlT.addScaledVector(_hlA,.5);_hlD.add(_hlB).sub(_hlA)}_hlD.normalize();
      let e=Math.atan2(_hlD.y,_hlD.x*f.x+_hlD.z*f.z);if(e<-2.2)e+=2*PI;h.ph=-e;_hlT.addScaledVector(_hlD,1.55*B.root.scale.x);P.fall=h.ph}
    r.rotation.set(-h.ph,h.a0+PI,0);r.updateMatrixWorld(true);
    if(h.fly){const q=clamp((u-D.rel)/D.fly,0,1)*D.fly;_hlT.copy(h.c).addScaledVector(h.v,q);_hlT.y-=17*q*q;P.fall=h.ph}
    hldMid(F,_hlG)}
  else{r.rotation.set(-h.ph,h.hit?yaw+PI:P.face,0);r.updateMatrixWorld(true);const o=B.root.scale.x;let X=0;_hlT.set(0,0,0);_hlF.set(Math.cos(yaw),0,-Math.sin(yaw));/* X: half the room between the palms */for(const q of[1,-1]){const e=B.bn.hand[q],m=e.matrixWorld.elements;e.localToWorld(_hlA.set(0,-.2,0));_hlT.addScaledVector(_hlA,.5);let t=0;for(let i=0;i<3;i++)t+=HLH[i]*Math.abs(m[i*4]*_hlF.x+m[i*4+2]*_hlF.z);e.localToWorld(_hlA.set(0,-.12,.09));X+=((_hlA.x*_hlF.x+_hlA.z*_hlF.z)*q-t)/2}
    hldPair(H,...D.at,_hlG);
    // the held limbs spread until they fill the hands
    const leg=D.at[0]==='kn',L=leg?2.4:1.15,a=Math.asin(clamp((X/s-(leg?.9:1.34))/L,-.06,w<1?.05:.6));h.sp+=(a-h.sp)*(h.sp0?.5:1);h.sp0=1;
    if(D.ph&&h.k==='slam'&&h.ph>1.55){const g=groundAt(_hlT.x,_hlT.z,_hlT.y),m=Math.min(h.ph,hldLow((_hlT.y-g)/s,.4,0));if(m!==h.ph){h.ph=m;r.rotation.x=-m;r.updateMatrixWorld(true);hldPair(H,...D.at,_hlG)}}
    P.fall=h.ph}
  const y=Math.sin(P.fall)*.45*H.HSC;_hlG.sub(_hlT).negate().add(r.position);// where the root has to be
  _hlC.set(h.p.x,h.p.y+y,h.p.z);r.position.lerpVectors(_hlC,_hlG,w);r.updateMatrixWorld(true);P.pos.set(r.position.x,r.position.y-y,r.position.z)}
