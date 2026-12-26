// ---------- update ----------
function updRobot(F,dt){const P=F.P,inp=F.inp,S=F.S,s=F.H.HSC,onG=P.pos.y<=(P.gy||0)+.001,O=opp(F);
  if(P.hold&&P.state!=='atkG')P.hold=null;if(P.pin&&P.state!=='atkS'){P.pin=null}// interrupted while impaling: drop the enemy
  if(F.type==='speed')cgunTick(F);legTick(F,dt);if(P.can&&P.legLost===1&&legArm(F))P.can=false;// the arm cannons need both arms (19a2)
  if(P.swT>0){P.swT=Math.max(0,P.swT-dt);if(P.armLost>1||P.hp<=0)P.swT=0}
  const helpless=P.armLost>1&&P.legLost>1;if(helpless&&P.hp>0&&P.state!=='down'){P.state='down';P.st=.5;P.react=null}
  if(helpless&&P.hp>0&&G.state==='fight'){const t0=P.sdT||0;P.sdT=t0+dt;const per=P.sdT<3?.5:P.sdT<4.3?.25:.1;if(Math.floor(t0/per)!==Math.floor(P.sdT/per)){const s2=F.H.HSC;
      sparks2(P.pos.x,P.pos.y+1.2*s2,P.pos.z,0,1,0,10,4,1);try{fireFx(P.pos.x,P.pos.y+1.2*s2,P.pos.z,.9*s2,.5)}catch(e){}}
    if(P.sdT>=5){P.hp=0;P.deathT=.01;if(!G.squadBattle)koEvent(F)}}else if(!helpless)P.sdT=0
  const live=G.state==='fight'&&P.hp>0;
  if(P.conc>0&&P.state!=='stun'&&P.K>.95)breakCrust(F);
  P.ca=appr(P.ca,F.kit==='mixer'&&P.state==='ult'?1:0,dt*2.6);
  if(P.state!=='down'&&P.state!=='getup')P.fall=appr(P.fall,0,dt*4);
  if(P.state==='hurt'){P.st+=dt;P.vel.multiplyScalar(Math.pow(P.kb?.08:.01,dt));if(P.kb&&Math.random()<.4)puff(P.pos.x,P.pos.y+.2,P.pos.z,1,3,.7);if(P.st>P.hurtT){P.state='move';P.kb=0}}
  else if(P.state==='down'){P.st+=dt;if(P.faceTo!=null)P.face=lerpAng(P.face,P.faceTo,1-Math.exp(-14*dt));P.fall=P.fall>1.46?hldLie(F,dt):Math.min(1.45,P.fall+dt*6);if(onG)P.vel.multiplyScalar(Math.pow(P.thr?THR.drag:.003,dt));
    if(P.st>.25&&onG&&P.st<.3){puff(P.pos.x,P.pos.y+.3,P.pos.z,10,7,1.2);sfx.land()}
    if(P.hp>0&&!helpless&&!P.thr&&P.st>(F.isPlayer?.4:1.25)&&G.state!=='ko'){P.state='getup';P.st=0}}
  else if(P.state==='getup'){P.st+=dt;P.fall=Math.max(0,P.fall-dt*(F.isPlayer?3.6:2.2));P.vel.set(0,0,0);if(P.fall<=0){P.state='move';P.inv=.7}}
  else if(P.state==='stun'){P.st+=dt;P.vel.set(0,0,0);if(P.conc>0){P.conc-=dt;if(P.conc<=0){P.conc=0;P.brk=0;P.inv=CBR.out+.3;crustBurst(F)}}else if((P.brk=(P.brk||0)+dt)>=CBR.out)P.state='move'}
  else if(P.state==='ultAtk')ultAtk(F,dt);
  else if(P.state==='atkT')tfaUpd(F,dt);
  else if(P.state==='atkG')hldUpd(F,dt);
  else if(P.state==='atkH')updHero(F,dt);
  else if(P.state==='atkS')updSword(F,dt);
  else if(P.state==='atkA'&&P.armLost>1){P.state='move';P.step=0}
  else if(P.state==='atkA'){const A=F.ATK[P.step];P.st+=dt;const u=P.st;
    if(u>A.a&&!P.hitDone){P.hitDone=true;const f=fwd(F),bld=F.H.BLD&&F.H.BLD.c>.8,cx=P.pos.x+f.x*(bld?2.9:2.1)*s,cy=P.pos.y+2.6*s,cz=P.pos.z+f.z*(bld?2.9:2.1)*s;
      const n=strike(cx,cy,cz,A.r*s*(bld?1.35:1),f.x,f.z,A.pow,P.step===2?9:4);if(bld){burst(cx,cy,cz,10,9,.7);bladeSfx(2)}
      let hit=false;for(const T of opponentsOf(F))if(hitTest(T,cx,cy,cz,A.r*s*.8*(bld?1.4:1))){
        const bl=segBlocked(T,{x:P.pos.x,y:cy,z:P.pos.z},{x:T.P.pos.x,y:cy,z:T.P.pos.z});
        if(damage(F,T,A.dmg*(bld?1.3:1),f,bl?'block':A.down?'down':P.step===1?'heavy':'light',cx,cy,cz))hit=true;
      }
      if(n&&!hit){sfx.hit();hitstop=.05;shake=Math.max(shake,.15)}}
    if(u>A.a-.05&&u<A.b){const f=fwd(F);const dd=O.P.pos.distanceTo(P.pos);if(dd>(F.H.BLD&&F.H.BLD.c>.8?3.4:2.6)*s){P.pos.x+=f.x*(P.step===2?9:6)*dt;P.pos.z+=f.z*(P.step===2?9:6)*dt}}
    if(inp.a&&u>.08)P.queued=true;
    if(u>=A.b&&P.queued&&P.step<2){P.step++;P.st=0;P.hitDone=false;P.queued=false;steerFace(F);sfx.swing()}
    else if(u>=A.d){P.state='move';P.step=0}
    P.vel.multiplyScalar(Math.pow(.02,dt))}
  else if(P.state==='dash'){P.st+=dt;const f=fwd(F);
    if(P.st<.4&&!P.hitDone){P.vel.set(f.x*30,0,f.z*30);if(Math.random()<.5)puff(P.pos.x,P.pos.y+.2,P.pos.z,1,3,.6);
      const cx=P.pos.x+f.x*1.4*s,cy=P.pos.y+2.4*s,cz=P.pos.z+f.z*1.4*s;strike(cx,cy,cz,1.6*s,f.x,f.z,26,9);
      let hit=false;for(const T of opponentsOf(F))if(hitTest(T,cx,cy,cz,1.3*s)){
        const bl=segBlocked(T,{x:P.pos.x,y:cy,z:P.pos.z},{x:T.P.pos.x,y:cy,z:T.P.pos.z});
        if(damage(F,T,90,f,bl?'block':'down',cx,cy,cz))hit=true;
      }
      if(hit){P.hitDone=true;P.vel.multiplyScalar(.15);sfx.slam();shake=Math.max(shake,.5)}}
    else P.vel.multiplyScalar(Math.pow(.002,dt));
    if(P.st>.62)P.state='move'}
  else if(P.state==='ult'){P.st+=dt;P.vel.multiplyScalar(Math.pow(.002,dt));faceOpp(F,.2);
    // the cannon stays on the shoulder as long as the button is pressed again: one round about every second
    if(P.shots&&inp.s)P.more=true;if(P.ca>.95&&P.shots<1&&P.st>.7){P.shots++;P.more=false;fireConcrete(F)}
    if(P.shots&&P.more&&P.st>1.65){P.shots=0;P.more=false;P.st=.6}else if(P.st>1.9)P.state='move'}
  else if(P.state==='guard'){const O2=opp(F),mag=inp.mag,k=1-Math.exp(-10*dt);
    F.back=false;if(F.isPlayer){if(mag>.1){const f=fwd(F);if((inp.x*f.x+inp.z*f.z)/mag<-.35)F.back=true;else P.face=lerpAng(P.face,Math.atan2(inp.x,inp.z),5*dt)}}else P.face=lerpAng(P.face,Math.atan2(O2.P.pos.x-P.pos.x,O2.P.pos.z-P.pos.z),6*dt);
    P.vel.x=lerp(P.vel.x,mag>.1?inp.x/mag*3.9:0,k);P.vel.z=lerp(P.vel.z,mag>.1?inp.z/mag*3.9:0,k);
    P.st+=dt;if((inp.b&&P.st>.15)||P.K<.9||G.state!=='fight'||(F.ai&&!F.isPlayer&&!inp.bh)){P.state='move';sfx.cannon()}}
  else if(P.state==='win'){P.vel.multiplyScalar(Math.pow(.01,dt))}
  else{
    gunStep(F,dt,live);let ts=0;const mag=live?inp.mag:0;if(mag>.1)ts=mag>.82?S.run:S.walk*(mag/.82);if(P.can&&F.type!=='speed')ts*=.8;if(F.back)ts=Math.min(ts,S.walk*.8);if(inPuddle(F)||P.wet)ts*=.45;if(P.legLost)ts*=P.legLost>1?.3:.6;if(F.stair&&F.stair.w>0)ts=Math.min(ts,S.run*lerp(1,F.stair.pace>0?.6:.66,ss(.05,.3,Math.abs(F.stair.pace))));// stairs are taken at a climbing pace
    if(P.tfMo>0){P.tfMo-=dt;if(onG&&Math.hypot(P.vel.x,P.vel.z)>6&&Math.random()<.5)puff(P.pos.x,P.pos.y+.15,P.pos.z,1,3,.7)}
    const k=1-Math.exp(-(onG?(P.tfMo>0?1.7+(1.4-P.tfMo)*4:11):3.5)*dt),dx=mag>.1?inp.x/inp.mag:0,dz=mag>.1?inp.z/inp.mag:0;
    P.vel.x=lerp(P.vel.x,dx*ts,k);P.vel.z=lerp(P.vel.z,dz*ts,k);
    F.back=false;if(mag>.1&&G.free&&F.isPlayer){const cf=-Math.sin(camYawV),cz=-Math.cos(camYawV),ff=fwd(F);if(dx*cf+dz*cz<-.45&&ff.x*cf+ff.z*cz>.35)F.back=true}
    if(mag>.1&&!G.free&&O.P.hp>0){const ex=O.P.pos.x-P.pos.x,ez=O.P.pos.z-P.pos.z,ed=Math.hypot(ex,ez);if(ed<30&&(dx*ex+dz*ez)/(ed||1)<-.45){F.back=true}}
    if(F.back){const kb=Math.pow(.985,dt*60);P.vel.x*=kb;P.vel.z*=kb;if(!G.free&&!gunFace(F,dt,mag,dx,dz))P.face=lerpAng(P.face,Math.atan2(O.P.pos.x-P.pos.x,O.P.pos.z-P.pos.z),10*dt)}
    else if(gunFace(F,dt,mag,dx,dz));else if(mag>.1)P.face=lerpAng(P.face,Math.atan2(dx,dz),(onG?12:6)*dt);
    if(live){
      if(inp.j&&onG){P.vy=S.jump;sfx.jump();puff(P.pos.x,P.pos.y+.2,P.pos.z,6,4)}
      if(F.kit==='speed'){
        if(F.type!=='speed'){// mass-production units keep the arm cannons
          if(P.can&&P.armLost>1){P.can=false;if(F.isPlayer)$('bB').classList.remove('on2')}
          if(inp.b&&P.K>.9&&!(P.armLost>1)&&!legArm(F)){P.can=!P.can;if(F.isPlayer)$('bB').classList.toggle('on2',P.can);sfx.cannon()}
          if(P.can&&(inp.a||inp.ah)&&nearPunch(F)){P.can=false;if(F.isPlayer)$('bB').classList.toggle('on2',false);sfx.cannon();startA(F)}
          else if(P.can){if(P.trig>0&&P.fcd<=0&&gunReady(F)){P.trig=0;if(!gunFoe(F))faceOpp(F,.6);P.side=-P.side;fire(F,P.side,false);P.fcd=.17;P.fireT=.45}}
          else if(inp.a&&!(P.armLost>1))startA(F)}
        else{
        if(inp.b&&P.K>.9)setWeapon(F,'blade');else if(inp.s&&P.K>.9)setWeapon(F,'gun');
        if(P.gun)cgunFire(F);
        else if(inp.a&&!(P.armLost>1))startA(F)}}
      else{
        if(inp.b&&P.K>.9&&onG){P.state='guard';P.st=0;sfx.cannon()}
        else if(inp.s&&P.K>.9)startUlt(F)
        else if(inp.a&&!(P.armLost>1))startA(F)}}}
  P.fcd-=dt;P.fireT-=dt;P.ucd=Math.max(0,P.ucd-dt);P.bCd=Math.max(0,P.bCd-dt);P.inv=Math.max(0,P.inv-dt);for(const q of[1,-1])P.rec[q]=Math.max(0,P.rec[q]-dt*7)}
function updCar(F,dt){const P=F.P,inp=F.inp,S=F.S,O=opp(F);let thr=0,d=0;let live=G.state==='fight'&&P.hp>0;
  if(P.conc>0){P.conc-=dt;live=false;P.carSpd=0;if(P.conc<=0){P.conc=0;P.inv=.5;crustBurst(F)}}
  let boost=false;const wetK=inPuddle(F)||P.wet?.45:1;
  // driving burns energy (more with the booster); an empty tank leaves the car coasting
  if(F.isPlayer&&G.free){const sp=Math.abs(P.carSpd)/S.carMax;P.en=Math.max(0,(P.en??100)-dt*(.06+.24*sp)*(inp.boost?1.8:1));if(P.en<=0){enFlash();if(P.K<.1&&P.state==='move'){toggleTf(F);return}}}/* empty tank: the car turns straight back into a robot */
  if(inp.carCtl){// player: racing-game controls - gas/brake-reverse pedals and left/right steering
    const g=live?inp.gas:0,st=live?inp.steer:0,rev=P.carSpd<-.5?-1:1,tr=2.7*clamp(Math.abs(P.carSpd)/16,.3,1);
    P.face-=st*tr*dt*rev;d=-st*.9*rev;boost=inp.boost&&g>0&&P.carSpd>-1;const max=(boost?S.boost:S.carMax)*wetK;
    if(g>0){thr=1;P.carSpd=P.carSpd<-1?appr(P.carSpd,0,55*dt):appr(P.carSpd,max,(boost?63:36)*dt)}
    else if(g<0){if(P.carSpd>1)P.carSpd=appr(P.carSpd,0,55*dt);else{thr=.4;P.carSpd=appr(P.carSpd,-S.carMax*.4*wetK,24*dt)}}
    else P.carSpd=appr(P.carSpd,0,22*dt)}
  else{if(live&&inp.mag>.1){const want=Math.atan2(inp.x,inp.z);d=angD(P.face,want);const tr=2.9*clamp(Math.abs(P.carSpd)/18,.35,1);P.face+=clamp(d,-tr*dt,tr*dt);thr=inp.mag*(Math.abs(d)>2.3?.35:1)}
    boost=inp.boost&&thr>0;const max=(boost?S.boost:S.carMax)*wetK;
    if(thr>0)P.carSpd=appr(P.carSpd,max*thr,(boost?63:36)*dt);else P.carSpd=appr(P.carSpd,0,22*dt)}
  P.turn=lerp(P.turn,clamp(d,-1,1)*Math.min(1,P.carSpd/20),1-Math.exp(-6*dt));
  const f=fwd(F),rx=f.z,rz=-f.x;let lat=P.vel.x*rx+P.vel.z*rz;{const grip=(P.wet||inPuddle(F)?2:boost?3.5:6.5)+(thr>0?0:2);lat*=Math.exp(-grip*dt);
    if(Math.abs(lat)>3)P.carSpd=appr(P.carSpd,0,Math.abs(lat)*.35*dt);if(Math.abs(lat)>7&&Math.random()<.35)fxTrail(P.pos.x-f.x*1.8,P.pos.y+.3,P.pos.z-f.z*1.8,f,P.carSpd,1.7)}
  P.vel.set(f.x*P.carSpd+rx*lat,0,f.z*P.carSpd+rz*lat);P.slip=lat;
  if(boost&&Math.random()<.6)fxTrail(P.pos.x-f.x*2.4,P.pos.y+.35,P.pos.z-f.z*2.4,f,P.carSpd);
  if(P.carSpd>8)for(const p of props){const dx=p.pos.x-P.pos.x,dz=p.pos.z-P.pos.z;if(dx*dx+dz*dz<(2.4+p.r)**2&&dx*f.x+dz*f.z>-.5&&p.vel.x*f.x+p.vel.z*f.z<P.carSpd*.6){
    const n=strike(p.pos.x,p.pos.y,p.pos.z,.1,f.x,f.z,P.carSpd*.9,P.carSpd*.35);if(n){P.carSpd*=.85;sfx.hit();if(F.isPlayer)shake=Math.max(shake,.2)}}}
  P.ramCd=Math.max(0,P.ramCd-dt);
  if(P.carSpd>10&&P.ramCd<=0)for(const O of CB.on?opponentsOf(F):[opp(F)]){const dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z,dd=Math.hypot(dx,dz);
    if(dd<2.6*F.H.HSC+1.1*O.H.HSC&&dx*f.x+dz*f.z>0){P.ramCd=1;damage(F,O,P.carSpd*1.5,f,'down',O.P.pos.x,O.P.pos.y+1.5,O.P.pos.z,P.carSpd>30&&thrHero(F,O)?'push':undefined);P.carSpd*=.45;break}}
  P.ucd=Math.max(0,P.ucd-dt);P.bCd=Math.max(0,P.bCd-dt);P.inv=Math.max(0,P.inv-dt)}
let started=false,time=0,last=performance.now()/1000;
// footprint of the body in its own frame for the current mode: one circle (robot) or three along the length (car), measured once per mode and scale
const _fpW9=new V3();
function footprint(F){const P=F.P,H=F.H,md=P.mode==='car'?(P.K<.02?'car':null):(P.K>.99&&P.state!=='down'&&P.state!=='getup'?'robot':null),k=(md||'')+H.HSC;H._fp=H._fp||{};
  if(md&&!H._fp[k]){const R=H.root,rs=R.rotation.clone(),rp=R.position.clone();R.rotation.set(0,0,0);R.position.copy(P.pos);R.updateMatrixWorld(true);const B=new THREE.Box3().setFromObject(R);R.rotation.copy(rs);R.position.copy(rp);R.updateMatrixWorld(true);
    const hx=(B.max.x-B.min.x)/2,hz=(B.max.z-B.min.z)/2,cx=(B.max.x+B.min.x)/2-P.pos.x,cz=(B.max.z+B.min.z)/2-P.pos.z,L=hz>hx*1.3?hz-hx:0;
    // radius: the farthest vertex from the centre line (plus 5% for limbs swinging out while moving), so corners (shoulder wheels, bumpers) are inside too
    let r=0;R.rotation.set(0,0,0);R.position.copy(P.pos);R.updateMatrixWorld(true);
    R.traverse(m=>{if(!m.isMesh||!m.visible)return;const pa=m.geometry.attributes.position,A=pa.array,e=m.matrixWorld.elements,a0=e[0],a4=e[4],a8=e[8],ox=e[12]-P.pos.x-cx,b2=e[2],b6=e[6],b10=e[10],oz=e[14]-P.pos.z-cz,n=pa.count*3;
      for(let i=0;i<n;i+=3){const x=A[i],y=A[i+1],z=A[i+2],dx=a0*x+a4*y+a8*z+ox;let dz=b2*x+b6*y+b10*z+oz;dz=dz>L?dz-L:dz<-L?dz+L:0;const q=dx*dx+dz*dz;if(q>r)r=q}});r=Math.sqrt(r);
    R.rotation.copy(rs);R.position.copy(rp);R.updateMatrixWorld(true);
    r=r*1.05+.05;H._fp[k]=L?{c:[-1,-.5,0,.5,1].map(f=>[cx,cz+f*L]),r}:{c:[[cx,cz]],r}}
  return H._fp[k]||H._fp[(P.mode==='car'?'car':'robot')+H.HSC]||null}
function collideFP(P,FP,st,bh,sk){let hit=null;const c=Math.cos(P.face),s=Math.sin(P.face);for(const [lx,lz] of FP.c){const ox=lx*c+lz*s,oz=-lx*s+lz*c;_fpW9.set(P.pos.x+ox,P.pos.y,P.pos.z+oz);
    const h=collide(_fpW9,FP.r,st,bh,sk);if(h){P.pos.x=_fpW9.x-ox;P.pos.z=_fpW9.z-oz;hit=h}}return hit}
// the climb itself (clips `climb` and `mantle`, tools/motion-blender/climb.py): the rise follows the speed curve baked with the clip (mean 9 m/s times his
// size), so a hand that has struck the wall stays on its spot; from the reach of his arms below the edge on he hauls himself over it
function climbGo(F,dt,up,top,grip){const P=F.P,s=F.H.HSC,c=mclip(F,'climb'),U=mclip(F,'mantle').stride*s,on=P.climbW>0||P.mant>0;let go=false;
  if(up<3.2*s){P.vy=Math.max(P.vy,Math.min(13*s,Math.sqrt(2*-GRAV*(up+.6))));go=true}
  else if(on||grip&&P.vy<=9*s+.1){go=true;P.landT=0;
    if(up<U)P.vy=s*(4.5+8.5*(U-up)/(U-3.2*s));
    else{let a=P.cph||0;if(!on){a=P.cph=a>=.25&&a<.75?0:.5;climbHit(F,c,c.grab.reduce((g,e)=>Math.abs(e[0]-a)<Math.abs(g[0]-a)?e:g))}
      const b=a+9*dt/c.stride;for(const g of c.grab)if(on&&(g[0]>a&&g[0]<=b||g[0]+1>a&&g[0]+1<=b))climbHit(F,c,g);
      P.cph=b%1;const x=P.cph*c.n,i=Math.floor(x),v=c.v[i%c.n]+(c.v[(i+1)%c.n]-c.v[i%c.n])*(x-i);P.vy=9*s*v-GRAV*dt}
    P.climbW=.25}
  if(!go)return;P.hop=.6;P.climb=true;P.airTop=P.pos.y;
  if(up<U&&P.vy<16*s){if(!(P.mant>0))for(const q of[1,-1])climbHit(F,c,[0,q,c.grab[0][2],up/s]);P.mant=.14;P.mtop=top}}
// a hand strikes the wall: dust, a few sparks, a thud, for the heavy one a short shake
function climbHit(F,c,g){const P=F.P,s=F.H.HSC,sx=Math.sin(P.face),cz=Math.cos(P.face),d=c.wall*s-(P.cbk||0),x=P.pos.x+sx*d+cz*g[1]*g[2]*s,y=P.pos.y+g[3]*s,z=P.pos.z+cz*d-sx*g[1]*g[2]*s,hv=F.kit==='mixer',near=F.isPlayer||P.pos.distanceTo(FIGHTERS[0].P.pos)<30;
  burst(x-sx*.15,y,z-cz*.15,hv?14:8,hv?6:5,.8);if(near){sfx.step(hv);if(hv)sfx.land()}if(F.isPlayer)shake=Math.max(shake,hv?.22:.1)}
const CLH={hop:1.6,start:.7,touch:.12,cpu:8};
function climbFP(P,FP,hx,hz,sk,cos,hl){const c=Math.cos(P.face),s=Math.sin(P.face),[lx,lz]=FP.c[0];_fpW9.set(P.pos.x+lx*c+lz*s,P.pos.y,P.pos.z-lx*s+lz*c);return climbCol(_fpW9,FP.r,hx,hz,sk,cos,hl)}
// a car stands on its own wheels: the ground under each wheel gives the nose-up angle, the sideways lean and the height of the body, on
// ramps, decks, plaza stands, terrain and kerbs alike (the same surfaces it drives on). P.pitch nose up, P.roll left (+x) side up, P.lift height
function carWheels(H){if(H._cw)return H._cw;let x=0,z0=0,z1=0;for(const w of H.wheels){const q=H.parts.find(p=>p.g===w.w.g),v=q&&q.carM.elements;if(v){x=Math.max(x,Math.abs(v[12]));z0=Math.min(z0,v[14]);z1=Math.max(z1,v[14])}}
  return H._cw=x?{x,z0,z1}:{x:.86,z0:-1.45,z1:1.45}}
function carGround(x,z,y){return Math.max(groundAt(x,z,y),colTopAt(x,z,y+.35,0))}
function carLevel(F,dt){const P=F.P,H=F.H;let tp=0,tr=0,tl=0;
  if((P.mode==='car'||P.K<1)&&!P.wasAir){/* while it changes too: the lean goes with the car shape (1-K) */const s=H.HSC,W=carWheels(H),f=fwd(F),x=P.pos.x,z=P.pos.z,hx=W.x*s,za=W.z0*s,zb=W.z1*s,pk=P.pitch||0,rl=P.roll||0;
    // looked for from the height the body's present lean puts that corner at, so a long steep ramp is found under the front wheels too; a drop past an edge counts as level
    const at=(a,b)=>{const y=P.pos.y+Math.max(0,b*Math.tan(pk)+a*Math.tan(rl)),h=carGround(x+f.z*a+f.x*b,z-f.x*a+f.z*b,y),m=.75*Math.hypot(a,b);return h<P.pos.y-m?P.pos.y:Math.min(h,P.pos.y+m)};
    const a=at(hx,zb),b=at(-hx,zb),c=at(hx,za),d=at(-hx,za),L=zb-za,sl=(a+b-c-d)/2/L;tp=Math.atan(sl);tr=Math.atan((a+c-b-d)/4/hx*Math.cos(tp));tl=Math.max((a+b)/2-sl*zb,carGround(x,z,P.pos.y)-.1*s)-P.pos.y}
  const k=1-Math.exp(-20*dt);P.pitch=lerp(P.pitch||0,tp,k);P.roll=lerp(P.roll||0,tr,k);P.lift=lerp(P.lift||0,tl,k)}
function stepFighter(F,dt){const P=F.P,s=F.H.HSC;if(P.state==='held'){hldHeld(F,dt);return}
  if(F.inp.t&&G.state==='fight'&&P.hp>0&&(P.state==='move'||P.state==='guard')&&!(P.conc>0)&&enUse(F,3)){if(F.isPlayer&&P.mode==='car'){if(P.K>.05&&tfaPick(F,1))P.tfW=time+2;else if(!tfaTry(F))toggleTf(F)}else toggleTf(F)}
  if(P.tfW>0&&(P.mode!=='car'||P.state!=='move'||time>P.tfW))P.tfW=0;else if(P.tfW>0&&P.K<=.05&&G.state==='fight'){P.tfW=0;tfaTry(F)}
  if(P.mode==='robot')updRobot(F,dt);else updCar(F,dt);
  const ox=P.pos.x,oz=P.pos.z,oy=P.pos.y;P.pos.x+=P.vel.x*dt;P.pos.z+=P.vel.z*dt;
  // steep terrain (mountain, hill, cut walls) stops you like a wall
  {const lim=P.pos.y+.8+1.4*Math.hypot(P.pos.x-ox,P.pos.z-oz);if(terrH(P.pos.x,P.pos.z,P.pos.y)>lim){
    if(terrH(P.pos.x,oz,P.pos.y)<=lim)P.pos.z=oz;else if(terrH(ox,P.pos.z,P.pos.y)<=lim)P.pos.x=ox;else{P.pos.x=ox;P.pos.z=oz}if(P.mode==='car')P.carSpd*=.6}}
  P.vy+=GRAV*dt;P.pos.y+=P.vy*dt;
  // showroom: going up into a roof, a ledge or a hanging part stops the head under it
  if(P.vy>0&&P.pos.x>20000){const fp=footprint(F);if(fp){const bh=(P.mode==='car'?1.6*s:(F.H._bh||3.6*s))*(P.climbW>0?1.25:1.08),o=P.pos.y-P.vy*dt+bh-.05,c=Math.cos(P.face),sn=Math.sin(P.face);let cy=1e9;
    for(const [lx,lz] of fp.c){const x=P.pos.x+lx*c+lz*sn,z=P.pos.z-lx*sn+lz*c;nearCols(x,z,q=>{const y0=q.y0||0;if(y0>=o&&y0<cy&&y0<P.pos.y+bh&&colOver(q,x,z,fp.r-.05))cy=y0})}
    if(cy<1e9){P.pos.y=cy-bh;P.vy=0}}}
  // ground: roads, sidewalks, terrain, expressway decks, ramps and bridges
  // (a robot on its feet walks up and down low ledges, LDG in 19b2)
  const go=ledgeGo(P),up0=Math.max(0,-P.vy*dt)+(go?LDG-.8:0);
  let gy=Math.max(groundAt(P.pos.x,P.pos.z,P.pos.y+up0),colTopAt(P.pos.x,P.pos.z,P.pos.y+up0,(P.mode==='car'?1.5:P.pos.x>20000?1.4:1.1)*s));
  // showroom car: a kerb up to 1.15 m high (the doubled-up road decks with their plates and plaza steps) is driven onto as soon as the bumper reaches it; gentle slopes stay as they were
  if(P.mode==='car'&&P.pos.x>20000&&!P.wasAir){const fp=footprint(F);if(fp){const c=Math.cos(P.face),sn=Math.sin(P.face),y=P.pos.y+.35;for(const [lx,lz] of fp.c){const t=colTopAt(P.pos.x+lx*c+lz*sn,P.pos.z-lx*sn+lz*c,y,fp.r/.6);if(t>gy+.25)gy=t}}}
  if(P.pos.y<=gy||(!P.wasAir&&P.vy<=0&&P.pos.y-gy<(F.stair&&F.stair.w>0?1.3:go?LDG:.6))){if(P.wasAir&&P.vy<-10){sfx.land();puff(P.pos.x,gy+.2,P.pos.z,8,5)}
    if(P.wasAir&&P.mode==='robot'&&P.hp>0&&P.state==='move'&&(P.airTop??gy)-gy>5.5*s&&!(P.climbW>0)){const hv=F.kit==='mixer',hero=F.H.type==='speed';P.landD=P.landT=hero?.75:hv?.7:.55;P.vel.x*=.15;P.vel.z*=.15;
      puff(P.pos.x,gy+.2,P.pos.z,hv?22:14,hv?11:8,hv?1.8:1.3);if(hv){sfx.slam();burst(P.pos.x,gy+.3,P.pos.z,10,7,1);fxStones(P.pos.x,gy,P.pos.z,10,8,.13)}if(F.isPlayer||P.pos.distanceTo(FIGHTERS[0].P.pos)<30)shake=Math.max(shake,hv?.55:.35)}
    P.pos.y=gy;P.vy=0;P.wasAir=false;P.airTop=gy}else{P.wasAir=true;P.airTop=Math.max(P.airTop??P.pos.y,P.pos.y)}
  if(P.landT>0){P.landT=Math.max(0,P.landT-dt);const u=1-P.landT/P.landD,k=Math.pow(u<.6?.08:Math.max(1e-3,ss(.6,1,u)),dt*60);P.vel.x*=k;P.vel.z*=k}
  P.gy=gy;P.wet=inWater(P.pos.x,P.pos.z,P.pos.y);stairStep(F,dt);ledgeStep(F,dt);
  carLevel(F,dt);
  if(P.mode==='car'&&Math.abs(P.carSpd||0)>11){const f=fwd(F);if(breakNear(P.pos.x+f.x*2.2,P.pos.y+1,P.pos.z+f.z*2.2,1.3,f.x,f.z,Math.abs(P.carSpd))){P.carSpd*=.8;if(F.isPlayer)shake=Math.max(shake,.25)}}
  {const f=fwd(F),cv=P.mode==='car'?P.carSpd||0:0;kickSmall(P.pos.x,P.pos.z,P.mode==='car'?f.x*cv:P.vel.x,P.mode==='car'?f.z*cv:P.vel.z,(P.mode==='car'?1.5:1.1)*s)}
  const pushed=bodyPush(P.pos.x,P.pos.z,P.vel.x,P.vel.z,(P.mode==='car'?1.5:1.1)*s,P.mode==='car'?1.05:.8);
  if(pushed&&P.mode==='car'&&Math.abs(P.carSpd)>9){P.carSpd*=.85;sfx.crash();if(F.isPlayer)shake=Math.max(shake,.3)}
  // the robot's real standing height (measured once; in the showroom re-measured twice a second and the tallest kept), so nothing hanging can pass through its head
  if(P.mode==='robot'&&P.K>.99&&(!F.H._bh||F.H._bhS!==F.H.HSC||(P.pos.x>20000&&time-(F.H._bhT||0)>.5))&&P.state==='move'&&!P.wasAir&&!(P.climbW>0)&&!(P.mant>0)){/* standing or walking only, against the place the model was drawn at: P.pos may already have moved on */F.H._bhT=time;const B=new THREE.Box3().setFromObject(F.H.root),h=clamp(B.max.y-F.H.root.position.y,2,20);F.H._bh=F.H._bhS===F.H.HSC?Math.max(F.H._bh||0,h):h;F.H._bhS=F.H.HSC}
  // showroom: the body's real footprint (measured unturned, per mode) instead of a thin core, so arms, cannons and bumpers stay out of the buildings
  const FP=P.pos.x>20000?lieFP(F,footprint(F)):null,sk=FP?stairSkip(F):null;// the steps of a flight he walks on do not stop him
  let wv=0;const hit=(()=>{const r=(P.mode==='car'?1.5:1.1)*s,st=P.wasAir?0:P.mode==='car'&&FP?1.15:ledgeGo(P)?LDG:.65,bh=(P.mode==='car'?1.6*s:(F.H._bh||3.6*s))*(FP?(P.climbW>0?1.25:1.08):1);let h1,h2;
    if(FP){h1=collideFP(P,FP,st,bh,sk);h2=collideFP(P,FP,st,bh,sk);if(sk&&F.H.MIX)h2=collide(P.pos,1.75,st,bh,stairSkip(F,1))||h2}else{h1=collide(P.pos,r,st,bh);h2=collide(P.pos,r,st,bh)}
    for(const h of[h1,h2])if(h){const vn=P.vel.x*h.x+P.vel.z*h.z;if(vn<0){wv=Math.max(wv,-vn);P.vel.x-=vn*h.x;P.vel.z-=vn*h.z}}return h1||h2})();
  if(P.thr)thrTick(F,dt,hit,wv);
  // walls: pushing against one only stops him (he slides along it). Up to CLH.hop above the ground he hops on by himself; anything higher takes a
  // press of the jump button: that arms the climb until he lands, and while he then pushes squarely at a wall he pulls himself over its edge or
  // goes up it hand over hand. Letting go of the stick drops him, pushing again takes hold again. The side of a train is caught without it.
  {const inp=F.inp,m=inp.mag||0,okc=P.mode==='robot'&&P.hp>0&&(P.state==='move'||P.state==='air'||P.state==='jump'||P.state===undefined),cpu=!F.isPlayer||CB.on&&CB.mov;P.climb=false;if(m<=.3)P.hopN=0;/* a hop that got him nowhere is not tried again before he lets go of the stick or walks on */
    if(!okc)P.climbW=P.mant=0;if(!okc||!P.wasAir){P.arm=false;P.wc=0}else if(inp.j)P.arm=true;let blk=false;
    if(okc&&m>.3&&!pushed){const hx=inp.x/m,hz=inp.z/m,g0=P.gy||0,cs=P.wasAir&&!(P.climbW>0)?CLH.start:P.climbW>0?.35:CLH.start,C=FP?climbFP(P,FP,hx,hz,sk,cs,g0+CLH.hop):climbCol(P.pos,1.1*s,hx,hz,sk,cs,g0+CLH.hop);
      if(C){const up=C.h-P.pos.y,hold=P.pos.y>55&&TR.A.some(q=>q.B.includes(C.c)),arm=P.wasAir&&(P.arm&&!(cpu&&C.h-g0>CLH.cpu)||hold);
        if(!P.wasAir){if(C.low!==null&&!(P.hopN>0&&Math.hypot(P.pos.x-P.hopX,P.pos.z-P.hopZ)<1.5)){const u=C.low-P.pos.y;if(u>LDG+.03){P.hopX=P.pos.x;P.hopZ=P.pos.z;P.hopN=1;P.vy=Math.max(P.vy,Math.sqrt(2*-GRAV*(u+.6)));P.hop=.6;P.climb=P.wasAir=true;P.airTop=P.pos.y}}else blk=up>LDG+.03}
        else if(arm&&up>0){P.wc=(P.wc||0)+dt;
          climbGo(F,dt,up,C.h,P.wc>CLH.touch||hold)}
        // a CPU robot held up by something low enough jumps it; round higher things it looks for a way on the other side
        if(blk&&cpu){P.wt=(P.wt||0)+dt;if(P.wt>.8){P.wt=0;if(C.h-g0<=CLH.cpu){P.vy=F.S.jump;P.arm=P.wasAir=true;P.airTop=P.pos.y;sfx.jump()}else P.avS=-(P.avS||1)}}}}
    if(!blk)P.wt=0;
    // over the edge of what he hopped onto: far enough in to stand on it, however slowly he walked
    if(P.hop>0){P.hop-=dt;if(!P.wasAir)P.hop=0;else if(!hit&&m>.1&&P.mode==='robot'&&P.state==='move'){const v=(P.vel.x*inp.x+P.vel.z*inp.z)/m,q=Math.max(0,7*s-v)*(1-Math.exp(-25*dt));P.vel.x+=inp.x/m*q;P.vel.z+=inp.z/m*q}}}
  if(hit&&P.mode==='car'&&P.carSpd>9){const f=fwd(F),imp=-(f.x*hit.x+f.z*hit.z);
    if(imp>.55){sfx.crash();if(F.isPlayer)shake=Math.max(shake,.35);burst(P.pos.x-hit.x*1.4,P.pos.y+1,P.pos.z-hit.z*1.4,10,7);P.carSpd*=.35}
    else{// glancing: scrape along the wall and turn with it
      const tx=-hit.z,tz=hit.x,sg=tx*f.x+tz*f.z>=0?1:-1;P.face=lerpAng(P.face,Math.atan2(tx*sg,tz*sg),1-Math.exp(-17*dt));P.carSpd*=Math.pow(1-.08*Math.max(0,imp)-.003,dt*60);
      if(Math.random()<.5)burst(P.pos.x-hit.x*1.5,P.pos.y+.6,P.pos.z-hit.z*1.5,2,5,.6)}}
  if(!isFinite(P.pos.x)||!isFinite(P.pos.y)||!isFinite(P.pos.z)){P.pos.set(isFinite(ox)?ox:0,isFinite(oy)?oy:1,isFinite(oz)?oz:0);P.vel.set(0,0,0);P.vy=0;if(!isFinite(P.carSpd))P.carSpd=0}
  if(F.isPlayer&&F.type==='speed'){const c=$('bB').classList;if(c.contains('on2')!==!!P.blade)c.toggle('on2',!!P.blade)}
  if(F.isPlayer&&F.type!=='speed'&&F.bh!==!!P.blade){F.bh=!!P.blade;$('bB').classList.toggle('on2',F.bh)}
  F.H.BLD.c=appr(F.H.BLD.c,(P.blade&&!(F.type==='speed'&&F.H.CAN.c>0)&&P.mode==='robot'&&P.K>.97&&!['ult','down','getup','stun'].includes(P.state)&&!(P.climbW>0))?1:0,dt*4.5);
  F.H.CAN.c=appr(F.H.CAN.c,(P.can&&P.mode==='robot'&&P.K>.97&&!(F.H.BLD.c>0))?1:0,dt*(F.type==='speed'?P.gun?CGUN.open:4:P.state==='ult'?5:3.2));
  if(P.mode==='robot'||F.H.CAN.c<.03)P.K=appr(P.K,P.mode==='robot'?1:0,dt/F.S.tf);
  P.comboT-=dt;P.lag=P.lag>P.hp?Math.max(P.hp,P.lag-dt*(P.comboT>0?60:420)):P.hp}
function update(dt){
  const PL=FIGHTERS[0];
  if(started)readPlayer(PL);else{const i=PL.inp;i.x=i.z=i.mag=0;i.a=i.b=i.j=i.t=i.s=0;i.ah=i.boost=false}
  if(!G.free){if(G.squadBattle){squadTurn(dt);for(const E of FIGHTERS.slice(1))if(E.P.hp>0)aiThink(E,dt)}else if(FIGHTERS[1])aiThink(FIGHTERS[1],dt)}
  if(CB.on)cbThink(dt);
  trMove(dt);
  for(const F of FIGHTERS)if(!(G.free&&!F.isPlayer))stepFighter(F,dt);
  trStand(dt);seaMove(dt);
  for(const F of FIGHTERS){deathTick(F,dt);stumpTick(F,dt)}cutTick(dt);corpseKeep(dt);
  // all active robots gently push one another apart
  for(let i=0;i<FIGHTERS.length;i++)for(let j=i+1;j<FIGHTERS.length;j++){
    const A=FIGHTERS[i],B=FIGHTERS[j];if(A.P.hp<=0||B.P.hp<=0||A.P.thr||B.P.thr||A.P.held||B.P.held)continue;
    const a=A.P,b=B.P,dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz),m=(a.mode==='car'?1.6:1.05)*A.H.HSC+(b.mode==='car'?1.6:1.05)*B.H.HSC;
    if(d<m&&d>1e-4&&Math.abs(a.pos.y-b.pos.y)<3.5){const nx=dx/d,nz=dz/d,ma=massOf(A),mb=massOf(B),ia=mb/(ma+mb),ib=ma/(ma+mb),o=m-d;
      a.pos.x-=nx*o*ia;a.pos.z-=nz*o*ia;b.pos.x+=nx*o*ib;b.pos.z+=nz*o*ib;
      const vn=(b.vel.x-a.vel.x)*nx+(b.vel.z-a.vel.z)*nz;if(vn<-5&&Math.random()<.6){const s2=A.H.HSC;sparks2(a.pos.x+nx*d/2,a.pos.y+2.4*s2,a.pos.z+nz*d/2,-nz,.3,nx,Math.min(30,-vn*1.5|0),6,1)}if(vn<0){const j=-(1+.2)*vn/(1/ma+1/mb);
        a.vel.x-=nx*j/ma;a.vel.z-=nz*j/ma;b.vel.x+=nx*j/mb;b.vel.z+=nz*j/mb;
        for(const[X,sg]of[[A,-1],[B,1]])if(X.P.mode==='car'){const f=fwd(X);X.P.carSpd=X.P.vel.x*f.x+X.P.vel.z*f.z}}}
  }
  physStep(dt);
  // props (rigid bodies once Rapier is up; the simple motion below is the fallback)
  for(const p of props){if(PHYS.ok){if(!p.rb)physProp(p);if(p.rb)continue}p.vel.y-=30*dt;p.pos.addScaledVector(p.vel,dt);
    const dq=_q.set(p.w.x*dt*.5,p.w.y*dt*.5,p.w.z*dt*.5,1);p.q.premultiply(dq).normalize();
    const e=new THREE.Matrix4().makeRotationFromQuaternion(p.q).elements,hy=Math.abs(e[1])*p.ex[0]+Math.abs(e[5])*p.ex[1]+Math.abs(e[9])*p.ex[2];
    const gy=CB.on?groundAt(p.pos.x,p.pos.z,p.pos.y+1):0;if(p.pos.y<gy+hy){p.pos.y=gy+hy;if(p.vel.y<-4){p.vel.y*=-.3;puff(p.pos.x,gy+.1,p.pos.z,2,2,.6)}else p.vel.y=0;p.vel.x*=Math.pow(.05,dt);p.vel.z*=Math.pow(.05,dt);p.w.multiplyScalar(Math.pow(.02,dt));
      if(p.vel.lengthSq()<4){let best=null,bd=0;for(const a of[[1,0,0],[0,1,0],[0,0,1]]){const w=new V3(...a).applyQuaternion(p.q);if(Math.abs(w.y)>bd){bd=Math.abs(w.y);best=w}}
        const tq=new Q4().setFromUnitVectors(best,new V3(0,Math.sign(best.y)||1,0)).multiply(p.q);p.q.slerp(tq,Math.min(1,5*dt))}}
    const h=collide(p.pos,p.r);if(h){const vn=p.vel.x*h.x+p.vel.z*h.z;if(vn<0){p.vel.x-=1.5*vn*h.x;p.vel.z-=1.5*vn*h.z}}
    for(const F of FIGHTERS){const P=F.P,dx=p.pos.x-P.pos.x,dz=p.pos.z-P.pos.z,d=Math.hypot(dx,dz),m=p.r+(P.mode==='car'?1.3:1.1)*F.H.HSC;
      if(d<m&&d>1e-4&&p.pos.y<P.pos.y+3){p.pos.x=P.pos.x+dx/d*m;p.pos.z=P.pos.z+dz/d*m;p.vel.x+=dx/d*120*dt;p.vel.z+=dz/d*120*dt}}
    p.m.position.copy(p.pos);p.m.quaternion.copy(p.q)}
  if(!PHYS.ok)for(let i=0;i<props.length;i++)for(let j=i+1;j<props.length;j++){const a=props[i],b=props[j],dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,dy=b.pos.y-a.pos.y,m=a.r+b.r;
    if(Math.abs(dy)<m&&dx*dx+dz*dz<m*m){const d=Math.hypot(dx,dz)||.01,o=(m-d)/2;a.pos.x-=dx/d*o;a.pos.z-=dz/d*o;b.pos.x+=dx/d*o;b.pos.z+=dz/d*o;
      const rv=(b.vel.x-a.vel.x)*dx/d+(b.vel.z-a.vel.z)*dz/d;if(rv<0){a.vel.x+=dx/d*rv*.6;a.vel.z+=dz/d*rv*.6;b.vel.x-=dx/d*rv*.6;b.vel.z-=dz/d*rv*.6}}}
  updShots(dt);updBlobs(dt);updLoose(dt);updShards(dt);updFires(dt);
  updGame(dt);
  for(const k in PR)PR[k]=0}

// ---------- match: best of three rounds ----------
const G={state:'menu',round:1,wins:[0,0],timer:99,t:0,squadBattle:false,squadCount:3};
const ARENA=new V3(7,0,7);
function banner(t,cls=''){const b=$('banner');b.textContent=t;b.className=t?'show '+cls:''}
function resetFighter(F,x,z,face){wreckEnd(F);F.tn=null;if(F.split){F.H.root.visible=x<50000;F.split=false}charReset(F);resetDamage(F);const P=F.P;Object.assign(P,{vy:0,face,mode:'robot',K:1,state:'move',st:0,step:0,queued:false,hitDone:false,carSpd:0,turn:0,
  can:false,blade:false,gun:false,fcd:0,fireT:0,ucd:6,bCd:0,hp:F.S.hp,lag:F.S.hp,en:100,inv:0,fall:0,conc:0,ca:0,tfMo:0,shots:0,combo:0,comboT:0,ramCd:0,thr:null,tfa:null,hold:null,held:null,hldT:-99,tfW:0,psT:0,cnN:0,cnT:-9,cnL:-99,thrT:-99,deathT:0,exploded:false,burnT:0,concT:0,more:false,sdT:0,swT:0,gunT:0,gunN:0,climb:false,climbW:0,mant:0,cph:0,arm:false,wc:0,wt:0,hop:0,hopN:0});charReset(F);P.gy=groundAt(x,z,.5);P.pos.set(x,P.gy,z);P.pitch=P.roll=P.lift=0;P.wet=false;P.wasAir=false;P.vel.set(0,0,0);F.H.CAN.c=0;F.H.BLD.c=0;F.prevK=1;
  F.hyCur=F.H.HIP;F.hyV=0;F.hxC=F.hzC=F.hxV=F.hzV=0;F.xfK=null;F.tw=0;F.vf=null;F.vfV=0;for(const a of F.H.AN.values()){a.x=a.y=a.z=0;a.vx=a.vy=a.vz=0}
  if(CHUGO_CAR_ONLY&&F.type==='speed'){P.mode='car';P.K=0;F.prevK=0;setTimeout(()=>{if(F.isPlayer&&P.mode==='car'){document.body.classList.add('car');$('modeT').textContent='자동차';$('bA').textContent='부스트'}},0)}}
function clearFx(){fwClear();for(const d of DROPS)dropFree(d);DROPS.length=0;CUTS.length=0;for(const B of BITS)for(const q of B.L)q.t=0;for(const c of CHIPS)c.on=0;for(let k=DEBRIS.length-1;k>=0;k--){const d=DEBRIS[k];if(d.kind!=='frag')continue;if(d.rb)physDel(d.rb);scene.remove(d.grp);DEBRIS.splice(k,1)}for(const L of LOOSE){scene.remove(L.g);if(L.rb)physDel(L.rb)}LOOSE.length=0;fxClear();for(const s of shots)scene.remove(s.g);shots.length=0;for(const b of blobs)scene.remove(b.m);blobs.length=0;for(const p of puddles)scene.remove(p.m);puddles.length=0}
function startRound(){const [A,B]=FIGHTERS;setArena(true);resetFighter(A,FC.x,FC.z+13*MSCALE,PI);resetFighter(B,FC.x,FC.z-13*MSCALE,0);clearFx();
  document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');
  G.state='intro';G.t=0;G.timer=99;banner('ROUND '+G.round);camYaw=camYawV=0;camPitch=camPitchV=.24;G.snapCam=true;sfx.bell()}
function startMatch(){dmgWarm(FIGHTERS);G.wins=[0,0];G.round=1;$('result').classList.add('hide');pips();startRound()}
function koEvent(T){if(G.state!=='fight')return;G.state='ko';G.t=0;slowmo=.45;banner('K.O.','ko');sfx.ko();G.winner=FIGHTERS.indexOf(opp(T))}
function pips(){for(let i=0;i<2;i++)$('pips'+i).innerHTML=[0,1].map(k=>`<b class="${G.wins[i]>k?'on':''}"></b>`).join('')}
function finishSquadBattle(won){if(G.state!=='fight')return;G.state='end';slowmo=1;{const one=G.squadCount<2,E=FIGHTERS.slice(1),w=one?'승리!':'부대 격파!';banner(won?w:'전투 실패','ko');
  $('resT').textContent=won?w:'전투 실패';$('resS').textContent=won?(one?`1대1 승부에서 이겼어. 상대: ${E[0].S.name}`:`적 로봇 ${G.squadCount}대를 모두 격파했어.`):(one?`상대 체력 ${Math.ceil(E[0].P.hp/E[0].S.hp*100)}% 남음`:`적 로봇 ${E.filter(F=>F.P.hp<=0).length}대 격파`)+' · 다시 도전할 수 있어.'}$('result').classList.remove('hide')}
function updGame(dt){G.t+=dt/Math.max(slowmo,.01);if(CB.on){cbGame(dt);hud(dt);return}
  if(G.state==='intro'){if(G.t>1.3&&$('banner').textContent!=='FIGHT!'){banner('FIGHT!','go');sfx.go()}if(G.t>2.1){G.state='fight';banner('')}}
  else if(G.state==='fight'&&G.squadBattle){const left=FIGHTERS.slice(1).filter(F=>F.P.hp>0).length;if(FIGHTERS[0].P.hp<=0)finishSquadBattle(false);else if(left===0)finishSquadBattle(true)}
  else if(G.state==='fight'&&!G.free){G.timer-=dt;if(G.timer<=0){G.timer=0;const [A,B]=FIGHTERS;const ra=A.P.hp/A.S.hp,rb=B.P.hp/B.S.hp;G.winner=Math.abs(ra-rb)<.001?-1:ra>rb?0:1;G.state='ko';G.t=.9;slowmo=1;banner('TIME UP','ko')}}
  else if(G.state==='ko'){if(G.t>.5)slowmo=1;
    if(G.t>1.2&&!G.scored){G.scored=true;if(G.winner>=0){G.wins[G.winner]++;const W=FIGHTERS[G.winner];if(W.P.mode==='robot'&&W.P.hp>0){W.P.state='win';W.P.st=0}}pips();
      banner(G.winner<0?'DRAW':G.winner===0?'승리!':'패배…',G.winner===0?'go':'ko')}
    if(G.t>3.6){G.scored=false;if(G.wins[0]>=2||G.wins[1]>=2){G.state='end';banner('');const w=G.wins[0]>=2;
        $('resT').textContent=w?'승리!':'패배…';$('resS').textContent=`${FIGHTERS[0].S.name} ${G.wins[0]} : ${G.wins[1]} ${FIGHTERS[1].S.name}`;$('result').classList.remove('hide')}
      else{G.round++;startRound()}}}
  hud(dt)}
function hud(dt=.016){const PL=FIGHTERS[0];tfaButton(dt);
  if(G.squadBattle){const E=FIGHTERS.slice(1),alive=E.filter(F=>F.P.hp>0);let T=opp(PL);if(!T||!(T.P.hp>0)||T===PL)T=alive.length?nearestOpponent(PL):E[0];/* nobody in view: the nearest */$('cur0').style.width=(PL.P.hp/PL.S.hp*100)+'%';$('lag0').style.width=(PL.P.lag/PL.S.hp*100)+'%';
    $('cur1').style.width=T&&T.P.hp>0?(T.P.hp/T.S.hp*100)+'%':'0%';$('lag1').style.width=T&&T.P.hp>0?(T.P.lag/T.S.hp*100)+'%':'0%';{const a=T?T.S.name:'',b=E.length>1?alive.length+'대':'VS';if($('nm1').textContent!==a)$('nm1').textContent=a;if($('timer').textContent!==b)$('timer').textContent=b}balHud(E,T);
  }else{for(let i=0;i<2;i++){const P=FIGHTERS[i].P;const mh=FIGHTERS[i].S.hp;$('cur'+i).style.width=(P.hp/mh*100)+'%';$('lag'+i).style.width=(P.lag/mh*100)+'%'}$('timer').textContent=Math.ceil(G.timer)}
  const c=PL.P.comboT>0&&PL.P.combo>1?PL.P.combo+' HIT':'';if($('combo').textContent!==c)$('combo').textContent=c;
  // the button on the left: Chugo's guns (lit while they are out), Slabshot's concrete cannon; the mass-production units have neither
  const bS=$('bS'),cg=PL.type==='speed',L=cg?'총':'대포';bS.style.display=PL.S.noUlt?'none':'';if(bS.textContent!==L||bS.classList.contains('gun')!==cg){bS.textContent=L;bS.setAttribute('aria-label',L);bS.classList.toggle('gun',cg)}
  if(bS.classList.contains('on2')!==(cg&&!!PL.P.gun))bS.classList.toggle('on2',cg&&!!PL.P.gun)}
var MXT={wo:.3,fi:.3,i0:.36,i1:.5,la:-1.57,l0:.66,l1:.8,s0:.3,s1:.5,w0:.34,w1:.5,r0:.46,r1:.6,fa:-1.57,f0:.62,f1:.8},HATCH_CUT=.5,HT={o0:.18,o1:.23,o2:.3,c0:.93,c1:.97,c2:1,d0:.74,d1:.84,d2:.88,d3:1,dip:.45,ld:.12,e0:.12,e1:.18,e2:.3,e3:.45};

// ---------- energy (open world): transforming, attacking and driving use it; slowly recovers on foot, a charging station fills it ----------
let enEl=null,enFl=0;
function enUse(F,c){if(!F.isPlayer||!G.free)return true;const P=F.P;if((P.en??100)<c){enFlash();return false}P.en=(P.en??100)-c;return true}
function enFlash(){enFl=.6}
function enTick(dt){const F=FIGHTERS[0];if(!F)return;const P=F.P,on=started&&G.free;
  if(!enEl){document.body.insertAdjacentHTML('beforeend','<div id="enBar"><i>⚡</i><div><b></b></div><span></span></div>');enEl=document.getElementById('enBar')}
  enEl.classList.toggle('show',on);if(!on)return;
  if(P.mode==='robot'&&P.state==='move')P.en=Math.min(100,(P.en??100)+dt*1.2);
  const v=Math.max(0,Math.min(100,P.en??100));enEl.querySelector('b').style.width=v+'%';enEl.querySelector('span').textContent=Math.floor(v);
  enFl=Math.max(0,enFl-dt);enEl.classList.toggle('low',v<20);enEl.classList.toggle('flash',enFl>0)}
