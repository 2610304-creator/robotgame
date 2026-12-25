// ---------- a single low ledge (kerb, slab, sill, plinth): walked onto, not jumped onto ----------
// Up to LDG high the robot simply goes on walking or running (18: no wall, no hop). Here the body rides over the edge along a smooth line
// (L.off, seen height minus P.pos.y) and every foot follows the surface below it: it is lifted before the edge and set down on the top.
// Flights of two and more steps belong to 19b. The moves themselves stay the ones of the clips.
const LDG=1.05,LG_B=8,LG_A=28,_lgH=new Float32Array(LG_B+LG_A+1),_lgT={1:new V3(),'-1':new V3()},_lgQ={1:new Q4(),'-1':new Q4()},_lgP=new V3();
const ledgeGo=P=>P.mode==='robot'&&P.hp>0&&!P.wasAir&&!(P.climbW>0);
function ledgeSurf(x,z,top){return x>20000?stairSurf(x,z,top):Math.max(stairSurf(x,z,top),groundAt(x,z,top-.8))}
function ledgeStep(F,dt){const P=F.P,S=F.stair,L=F.ledge||(F.ledge={off:0,y:0,w:0,n:0,on:false,e:0,f:{1:{},'-1':{}}});
  if(S&&S.off&&!S.act){L.y+=S.off;L.off+=S.off;S.off=0}/* the flight is over: its remaining height is run off here */
  if(S&&S.w>0&&S.act){L.off=0;L.y=P.pos.y;L.py=P.pos.y;L.w=appr(L.w,0,dt*8);L.on=false;return}
  const ok=ledgeGo(P)&&P.K>.97&&P.state==='move'&&!P.legLost&&!(P.landT>0)&&!(P.conc>0)&&P.pos.y<=(P.gy||0)+.05&&F.H.bn.ft[1]&&!F.wreck;
  if(!ok){L.on=false;L.w=appr(L.w,0,dt*10);L.off*=Math.exp(-14*dt);if(Math.abs(L.off)<.004)L.off=0;L.y=P.pos.y+L.off;L.py=P.pos.y;return}
  // (looked for every third step; every step while there is one, and at once when the ground under him jumps)
  if(L.on||L.off||L.n--<=0||Math.abs(P.pos.y-(L.py??P.pos.y))>.05){L.n=2;stairCols(P);const v=Math.hypot(P.vel.x,P.vel.z);if(v>.6){L.dx=P.vel.x/v;L.dz=P.vel.z/v}else if(L.dx===undefined){L.dx=Math.sin(P.face);L.dz=Math.cos(P.face)}
    let c=ledgeSurf(P.pos.x,P.pos.z,P.pos.y+.3);if(c<P.pos.y-LDG-.1)c=P.pos.y;let any=Math.abs(c-P.pos.y)>.05;const N=v>1?Math.min(LG_A,Math.round(8+v*.5+(F.H.MIX?8:0))):4;/* as far ahead as a foot gets before the next looks */_lgH[LG_B]=0;
    for(const d of[1,-1]){let p=c,j=0,end=false;for(let i=1;i<=(d>0?N:LG_B);i++){if(!end){const h=ledgeSurf(P.pos.x+L.dx*i*d*.25,P.pos.z+L.dz*i*d*.25,p+LDG+.03);if(h<p-LDG-.1)end=true;else{if(Math.abs(h-p)>.1){j+=h-p;any=true}p=h}}_lgH[LG_B+i*d]=j}}
    // mean of the steps from 2 m behind to 1 m ahead: he rises as his weight comes over the leading foot
    let t=0,q=0;for(let i=-8;i<=4;i++){const w=5.5-Math.abs(i+1.5)*.75;t+=w*_lgH[LG_B+i];q+=w}
    L.on=any;L.to=any?(Math.abs(c-P.pos.y)>.02?c-P.pos.y:0)+t/q:0}
  if(!L.off&&!L.on){L.y=P.pos.y}else{const y=P.pos.y+(L.to||0);L.y+=(y-L.y)*(1-Math.exp(-28*dt));L.off=clamp(L.y-P.pos.y,-LDG-.1,LDG+.1);if(!L.on&&Math.abs(L.off)<.004)L.off=0;L.y=P.pos.y+L.off}
  L.py=P.pos.y;L.w=appr(L.w,L.on||L.off?1:0,dt*(L.on?14:7))}
// legs: the clip's own foot, raised or lowered to the surface below it; the hips give way when a standing foot is out of reach
function ledgeLegs(F,dt,w1,invR){const L=F.ledge,P=F.P,H=F.H,bn=H.bn;if(!L)return;const w=ss(0,1,L.w)*w1;if(!(w>.001)){L.f[1].g=L.f[-1].g=undefined;L.e=0;return}
  const k=H.root.scale.y,FT=stairFoot(H),T=_lgT,ry=H.root.position.y,v=Math.hypot(P.vel.x,P.vel.z),fx=Math.sin(P.face),fz=Math.cos(P.face),mv=v>.6,ux=mv?P.vel.x/v:0,uz=mv?P.vel.z/v:0,a=Math.abs(bn.kn[1].position.y)*k,b=Math.abs(bn.ft[1].position.y)*k,LL=a+b;stairCols(P);
  let hi=1e9,lo=-1e9;const kM=STK[H.type]||STK.base,dm=a*a+b*b+2*a*b*Math.cos(H.MIX?.9:kM-.04);
  for(const s of[1,-1]){const f=L.f[s],M=FT[s],A=T[s];bn.ft[s].getWorldPosition(A);bn.ft[s].getWorldQuaternion(_lgQ[s]);const c=A.y-M.ank-ry,sw=ss(.05,.25,c),top=P.pos.y+LDG+.05;let g=-1e9;
    const at=(d,e)=>{const y=ledgeSurf(A.x+fx*d+ux*e,A.z+fz*d+uz*e,top);if(y>g)g=y};at(M.toe,0);at(M.toe*.4,0);at(-M.heel,0);
    if(mv&&sw>0){const e=sw*(.3+v*.15);for(let i=1;i<=4;i++)at(M.toe,e*i/4)}
    if(g<ry-LDG-.2)g=ry;if(f.g===undefined)f.g=ry;f.g+=(g-f.g)*(1-Math.exp(-(g>f.g?38+v*1.8:sw>.5?16:30)*dt));
    A.y+=f.g-ry;bn.th[s].getWorldPosition(_lgP);const d2=(A.x-_lgP.x)**2+(A.z-_lgP.z)**2;if(sw<.5)hi=Math.min(hi,A.y+Math.sqrt(Math.max(.04,.985*LL*LL-d2))-_lgP.y);lo=Math.max(lo,A.y+Math.sqrt(Math.max(0,dm-d2))-_lgP.y)}
  {const e=clamp(Math.max(lo,Math.min(hi,0)),-.28*LL,.18*LL);L.e+=(e-L.e)*(1-Math.exp(-(e>L.e?40:26)*dt));bn.hips.position.y+=L.e*w/k;bn.hips.updateMatrixWorld(true)}
  _srI.copy(bn.hips.matrixWorld).invert();
  // (second round: a foot whose ankle could not follow would dig in with its toe or heel, so it goes up by that much)
  for(let n=0;n<2;n++){let m=0;if(n)for(const s of[1,-1]){const u=(L.f[s].g-ry)-gcLow(gcList(bn.ft[s]),null,invR,null)*k;if(u>.015&&w>.5){T[s].y+=Math.min(u,.5);m++}}if(n&&!m)break;
    for(const s of[1,-1]){const th=bn.th[s],kn=bn.kn[s],ft=bn.ft[s],p=kn.position,q=ft.position,la=p.lengthSq(),lb=q.lengthSq(),X=p.y*q.y+p.z*q.z,Y=p.z*q.y-p.y*q.z,R=Math.hypot(X,Y),d=_srV.copy(T[s]).applyMatrix4(_srI).sub(th.position),rmax=Math.sqrt(la+lb+2*R*Math.cos(.06));let D=d.length();if(D>rmax){d.multiplyScalar(rmax/D);D=rmax}
      const a0=_srE.setFromQuaternion(th.quaternion).x,k0=_srE.setFromQuaternion(kn.quaternion).x;let kk=clamp(Math.acos(clamp((D*D-la-lb)/2/R,-1,1))+Math.atan2(Y,X),.04,Math.max(k0,kM));const ck=Math.cos(kk),sk=Math.sin(kk),ey=p.y+q.y*ck-q.z*sk,ez=p.z+q.y*sk+q.z*ck,g=Math.asin(clamp(-d.x/ey,-.5,.5));
      let al=Math.atan2(d.z,d.y)-Math.atan2(ez,ey*Math.cos(g));if(al>PI)al-=2*PI;else if(al<-PI)al+=2*PI;al=clamp(al,Math.min(a0,-thMax(H,s*g)),Math.max(a0,H.MIX?.12:2));
      // (tanks and leg covers of the mixer truck, as in 19b; near the clip's own pose its own angles count)
      if(H.MIX){const q=ss(.03,.15,Math.abs(L.f[s].g-ry)),c0=.44*ss(.33,.46,-al),c1=.88+.32*ss(.3,.6,-al);kk=clamp(kk,lerp(Math.min(k0,c0),c0,q),lerp(Math.max(k0,c1),c1,q))}
      th.quaternion.slerp(_srQ.setFromEuler(_srE.set(al,0,g)),n?1:w);kn.quaternion.slerp(_srQ.setFromEuler(_srE.set(kk,0,0)),n?1:w);th.updateMatrixWorld(true);
      // the foot keeps the angle to the ground it had
      kn.getWorldQuaternion(_stQ2).invert().multiply(_lgQ[s]);ft.quaternion.slerp(_stQ2,n?1:w);ft.updateMatrixWorld(true)}
    ankClamp(H)}}
