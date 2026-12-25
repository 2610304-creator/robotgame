// ---------- stairs: up and down with the feet on the real treads ----------
// The trunk, arms and rhythm come from the Blender clips stairUp / stairDown; the legs are solved here: every foot is set down on a real
// tread (plaza rows, the flights of the buildings and the plaza wall), stays there until the body has passed over it, and swings to the
// next one clear of the nosings. The body rises along the flight instead of hopping from step to step.
const _srC=[],_srM=new THREE.Matrix4(),_srI=new THREE.Matrix4(),_srV=new V3(),_srW=new V3(),_srQ=new Q4(),_stQ2=new Q4(),_srE=new THREE.Euler();
const frac=x=>x-Math.floor(x);
// colliders round the body, gathered once per frame
function stairCols(P){_srC.length=0;const y=P.pos.y;nearCols(P.pos.x,P.pos.z,c=>{if(c.cam||c.r)return;const h=c.h??1.8;if(h<y-8||h>y+8)return;
    const X=c.rb?c.cx:(c.x0+c.x1)/2,Z=c.rb?c.cz:(c.z0+c.z1)/2,R=c.rb?Math.hypot(c.hx,c.hz):Math.hypot(c.x1-c.x0,c.z1-c.z0)/2;if((X-P.pos.x)**2+(Z-P.pos.z)**2<(R+8)**2)_srC.push(c)})}
// the standing surface at a point, not higher than top
function stairSurf(x,z,top){let g=-1e9;if(OW2W.on&&ow2In(x)){g=ow2Plaza(x,z,true);if(g>top)g=-1e9}else if(top>=0)g=0;
  const L=DK.get(dkKey(x,z));if(L)for(const s of L){const h=deckH(s,x,z);if(h!==null&&h<=top&&h>g)g=h}
  for(const c of _srC){const h=c.h??1.8;if(h>top||h<=g)continue;if(c.rb){const dx=x-c.cx,dz=z-c.cz;if(Math.abs(dx*c.c-dz*c.s)>c.hx||Math.abs(dx*c.s+dz*c.c)>c.hz)continue}else if(x<c.x0||x>c.x1||z<c.z0||z>c.z1)continue;g=h}
  return g}
// heights along a line through the body, n samples 0.25 m apart both ways, walked outwards so walls and drops end it; counts the steps
// from 3 m behind to 4 m ahead (.j) and along the whole line (.J)
const ST_B=28,_srJ={j:0,J:0};
function stairLine(P,dx,dz,H,N){const at=(i,y,m=.9)=>{const h=stairSurf(P.pos.x+dx*i*.25,P.pos.z+dz*i*.25,y+.78);return h<y-m?null:h};
  let y=at(0,P.pos.y,1.8);if(y===null)y=P.pos.y;H[ST_B]=y;for(const d of[1,-1]){let p=y,end=false;for(let i=1;i<=N;i++){if(!end){const h=at(i*d,p);if(h===null)end=true;else p=h}H[ST_B+i*d]=p}}
  let up=0,dn=0,U=0,D=0;for(let i=ST_B-N;i<ST_B+N;i++){const d=H[i+1]-H[i],c=i>=ST_B-12&&i<ST_B+16;if(d>.12){U++;if(c)up++}else if(d<-.12){D++;if(c)dn++}}_srJ.j=Math.max(up,dn);_srJ.J=Math.max(U,D);return _srJ}
// foot measures: ankle height, toe and heel (world size)
function stairFoot(H){const k=H.root.scale.y;if(H._srF&&H._srF.k===k)return H._srF;const o={k};for(const s of[1,-1]){let lo=1e9,a=-1e9,b=1e9;for(const e of gcList(H.bn.ft[s])){const r=e.rel.elements,q=e.pts;for(let i=0;i<q.length;i+=3){const y=r[1]*q[i]+r[5]*q[i+1]+r[9]*q[i+2]+r[13],z=r[2]*q[i]+r[6]*q[i+1]+r[10]*q[i+2]+r[14];lo=Math.min(lo,y)}
    for(let i=0;i<q.length;i+=3){const y=r[1]*q[i]+r[5]*q[i+1]+r[9]*q[i+2]+r[13],z=r[2]*q[i]+r[6]*q[i+1]+r[10]*q[i+2]+r[14];if(y<lo+.12){a=Math.max(a,z);b=Math.min(b,z)}}}o[s]={ank:-lo*k,toe:a*k,heel:-b*k}}return H._srF=o}
// one step of the stair state: is there a flight here, how steep along the way, how high the body rides
function stairStep(F,dt){const P=F.P,H=F.H,S=F.stair||(F.stair={w:0,n:0,off:0,slope:0,pace:0,H:[],Q:[],E:[],f:{1:{},'-1':{}}}),was=S.w;
  const ok=G.free&&P.pos.x>20000&&P.mode==='robot'&&P.K>.97&&P.state==='move'&&P.hp>0&&!P.legLost&&!(P.climbW>0)&&!(P.landT>0)&&!(P.conc>0)&&!(P.swT>0&&P.state!=='move')&&P.pos.y<=(P.gy||0)+.05&&H.bn.ft[1]&&!F.wreck;
  const v=Math.hypot(P.vel.x,P.vel.z);let on=false;
  if(ok){if(S.w>0||S.n--<=0){S.n=v>9?1:4;stairCols(P);if(v>.6){S.dx=P.vel.x/v;S.dz=P.vel.z/v}else if(!(S.w>0)||S.dx===undefined){S.dx=Math.sin(P.face);S.dz=Math.cos(P.face)}
      const N=S.N||(S.N=H.MIX?ST_B:18);let{j,J}=stairLine(P,S.dx,S.dz,S.H,N);const A=(a,b)=>{let t=0;for(let i=a;i<=b;i++)t+=S.H[ST_B+i];return t/(b-a+1)};
      S.sl=clamp((A(1,8)-A(-8,-1))/2.25,-1.2,1.2);{let t=0;for(let i=-8;i<=8;i++)t+=S.H[ST_B+i]*(9-Math.abs(i));S.base=t/81}{const q=stairLine(P,-S.dz,S.dx,S.Q,N);j=Math.max(j,q.j);J=Math.max(J,q.J)}S.on=j>=(S.w>.3?1:2);S.near=J>=2;
      // highest tread within reach, by distance: the steps of this flight may be walked onto, walls and rails still stop him
      if(S.near){let e=-1e9;for(let i=0;i<=N;i++)S.E[i]=e=Math.max(e,S.H[ST_B+i],S.H[ST_B-i],S.Q[ST_B+i],S.Q[ST_B-i])}}
    on=S.on}
  S.live=ok&&S.near;S.act=on;
  S.w=appr(S.w,on?1:0,dt*(on?6:ok?5:12));if(!(S.w>0)){S.slope=S.pace=0;if(S.off){S.off*=Math.exp(-14*dt);if(Math.abs(S.off)<.004)S.off=0}return S}
  if(!was){for(const s of[1,-1]){const f=S.f[s];H.bn.ft[s].getWorldPosition(_srV);f.x=_srV.x;f.z=_srV.z;f.sw=false;f.t=1;f.p=0;f.set=f.ok=false;const y=stairSurf(f.x,f.z,P.pos.y+.9);f.y=y<P.pos.y-1.2?P.pos.y:y}{const L=F.ledge;S.y=(L&&Math.abs(L.y-P.pos.y)<1.3?L.y:P.pos.y)+S.off;if(L)L.off=0}/* from the height he was seen at (19b2) */S.vy=0}
  S.slope+=((on?S.sl:0)-S.slope)*(1-Math.exp(-10*dt));
  S.pace+=(S.slope-S.pace)*(1-Math.exp(-(Math.abs(S.slope)>Math.abs(S.pace)?5:1.5)*dt));// slow: the pace does not change at every landing
  // ride height: the mean of the treads 2 m round the body (nearest ones count most), so it is a smooth line along the way, without lag
  if(on){const y=S.y+S.sl*v*dt,m=(5+Math.abs(S.sl)*v*1.3)*dt;/* never faster than the flight itself */S.y+=clamp(y+(S.base-y)*(1-Math.exp(-20*dt))-S.y,-m,m);S.off=S.y-P.pos.y}else{S.off*=Math.exp(-12*dt);S.y=P.pos.y+S.off}
  return S}
// colliders that do not stop a robot on a flight: its steps, and for the wide one also the low walls beside it (his arms and drums pass
// above them; his legs are held off them separately, stairSkip(F,1))
function stairSkip(F,legs){const S=F.stair;if(!S||!S.live)return null;const P=F.P,far=(c,m)=>{if(c.r)return false;let d;if(c.rb){const dx=P.pos.x-c.cx,dz=P.pos.z-c.cz;d=Math.hypot(Math.max(0,Math.abs(dx*c.c-dz*c.s)-c.hx),Math.max(0,Math.abs(dx*c.s+dz*c.c)-c.hz))}else d=Math.hypot(P.pos.x-clamp(P.pos.x,c.x0,c.x1),P.pos.z-clamp(P.pos.z,c.z0,c.z1));
    return (c.h??1.8)<=S.E[Math.min(S.N,Math.ceil((d+.6)/.25))]+m};
  if(!S.sk){S.sk1=c=>far(c,.12);S.sk=F.H.MIX?c=>far(c,1.5):S.sk1}return legs?S.sk1:S.sk}
// cycle rate and stance share on the flight: a step covers two to three treads, more at speed
function stairGait(F,spd){const S=F.stair,H=F.H,k=H.root.scale.y,L=(Math.abs(H.bn.kn[1].position.y)+Math.abs(H.bn.ft[1].position.y))*k,q=clamp(spd/(6*L),0,1);S.L=L;const u=clamp(S.slope/.5,-1,1),dn=Math.max(0,-u);S.step=L*(.6+(.4+.3*dn)*q)*(H.MIX?.78+.1*dn:1);S.beta=clamp(L*(H.MIX?.72-(u>0?.2*u:.28*dn):(.86-.14*q)*(1-.22*dn))/(2*S.step),.2,.62);return spd/(2*S.step)}
// pitch of a swinging foot: rolls off its toe; up: toes lifted over the nosings, down: toes hang and reach for the tread
const stPit=(f,up,t,mv)=>up<-.1&&mv?lerp(lerp(f.p0,.42,ss(0,.3,t)),.24,ss(.35,.95,t)):f.p0*(1-ss(0,.4,t))-(up>.1?.42*ss(.15,.5,t)*(1-ss(.84,1,t)):.06*Math.sin(PI*t));
// where a foot comes down: the wanted spot moved along the way so that the sole lies on one tread
function stairSpot(F,S,s,x,z,out){const P=F.P,M=stairFoot(F.H)[s],fw=Math.sin(P.face)*S.dx+Math.cos(P.face)*S.dz,a=fw>=0?M.heel:M.toe,b=fw>=0?M.toe:M.heel,al=(x-P.pos.x)*S.dx+(z-P.pos.z)*S.dz,ye=S.y+S.slope*al,top=ye+1.4;let best=1e9;
  for(let i=-4;i<=4;i++){const d=i*.13,h=[-a*.95,-a*.3,b*.45,b*1.05].map(o=>stairSurf(x+S.dx*(d+o),z+S.dz*(d+o),top)),y=Math.max(...h);if(y<ye-1.5)continue;let n=0;for(let q=0;q<4;q++)if(h[q]<y-.06)n+=q===1||q===2?2:1;
    const c=Math.abs(d)*(d>0&&S.slope<-.2?1.6:1)+n*.35+Math.abs(y-ye)*.12;if(c<best){best=c;out.x=x+S.dx*d;out.z=z+S.dz*d;out.y=y}}
  if(best===1e9){out.x=x;out.z=z;out.y=ye}return out}
const ST_N=16,stHor=(t,a=.8)=>t-a*Math.sin(2*PI*t)/(2*PI);// a: how much the foot lingers at both ends (less going down: it follows the body at once and does not hang out in front)
// height at t of the tight string over the samples R (least concave line above them)
function stHull(R,t){const x=t*ST_N,i=Math.min(ST_N-1,Math.floor(x));let y=-1e9;for(let a=0;a<=i;a++)for(let b=i+1;b<=ST_N;b++){const v=R[a]+(R[b]-R[a])*(x-a)/(b-a);if(v>y)y=v}return y}
const _srO={x:0,y:0,z:0};
// both feet for this frame -> f.x/y/z (spot under the ankle, f.y = height of the sole's plane at the ankle), f.p pitch
function stairFeet(F,S,dt){const P=F.P,v=Math.hypot(P.vel.x,P.vel.z),mv=v>.6,L=S.L,bk=F.back,rx=Math.cos(P.face),rz=-Math.sin(P.face),k=F.H.root.scale.y,up=S.slope;
  for(const s of[1,-1]){const f=S.f[s],o=S.f[-s],lat=s*(Math.abs(F.H.bn.th[s].position.x)+(F.H.MIX?.12:.0))*k,M=stairFoot(F.H)[s];let q=-1,u=0;
    if(mv){const c=frac((P.cyc||0)+(s>0?0:.5));u=c;if(u>=S.beta)q=(u-S.beta)/(1-S.beta)}
    // (a foot left far behind, after a jump in place, starts under the hip again)
    if(Math.hypot(f.x-P.pos.x,f.z-P.pos.z)>1.6*L||Math.abs(f.y-S.y)>1.3*L){f.x=P.pos.x+rx*lat;f.z=P.pos.z+rz*lat;f.y=S.y;f.sw=false;f.p=0;f.ok=false}
    const begin=()=>{f.sw=true;f.t=0;f.a=.8-.45*clamp(-up/.5,0,1);f.q0=Math.max(0,q);f.x0=f.x;f.y0=f.y;f.z0=f.z;f.p0=f.p||0;f.x1=undefined;f.hl=null};
    if(!f.sw){if(mv){if(q>=0&&q<.8)begin();else if(Math.hypot(f.x-P.pos.x-rx*lat,f.z-P.pos.z-rz*lat)>1.02*L&&!o.sw)begin()}
      else{const wx=P.pos.x+rx*lat*1.05+Math.sin(P.face)*s*.09*k,wz=P.pos.z+rz*lat*1.05+Math.cos(P.face)*s*.09*k;if(!o.sw&&Math.hypot(f.x-wx,f.z-wz)>(f.set?.62:f.ok?.3:-1)*k){begin();f.set=f.ok=true}}}
    if(mv)f.set=false;
    if(f.sw){const left=mv&&q>=0?(1-q)*(1-S.beta)/Math.max(.2,S.rate||1):Math.max(0,(1-f.t)*.3);
      if(f.t<.6||f.x1===undefined){// the landing place follows the body until the foot is well on its way
        const ld=mv?S.beta*2*S.step*(.5+clamp(up/.5,-1.2,1.1)*(F.H.MIX?up>0?0:-.1:up>0?.09:-.03)):0,px=P.pos.x+P.vel.x*left*(mv?1:0)+S.dx*ld+rx*lat*1.05+(mv?0:Math.sin(P.face)*s*.09*k),pz=P.pos.z+P.vel.z*left*(mv?1:0)+S.dz*ld+rz*lat*1.05+(mv?0:Math.cos(P.face)*s*.09*k);
        stairSpot(F,S,s,px,pz,_srO);if(f.x1===undefined){f.x1=_srO.x;f.y1=_srO.y;f.z1=_srO.z}else{const e=1-Math.exp(-22*dt);f.x1+=(_srO.x-f.x1)*e;f.y1+=(_srO.y-f.y1)*e;f.z1+=(_srO.z-f.z1)*e}f.gx=_srO.x;f.gy=_srO.y;f.gz=_srO.z}
      else{const e=1-Math.exp(-30*dt);f.x1+=(f.gx-f.x1)*e;f.y1+=(f.gy-f.y1)*e;f.z1+=(f.gz-f.z1)*e}
      f.t=Math.min(1,Math.max(f.t+dt*(mv?q<0?7:.5:3.3),q>=0?(q-f.q0)/(1-f.q0):0));const t=f.t;
      // the way of the foot: a string pulled tight over every tread and nosing between the two spots (toe and heel cleared)
      if(t<.7||!f.hl){const first=!f.hl,R=f.hl||(f.hl=new Array(ST_N+1)),lx=f.x1-f.x0,lz=f.z1-f.z0,fx=Math.sin(P.face),fz=Math.cos(P.face),top=Math.max(f.y0,f.y1)+.4,e=first?1:1-Math.exp(-35*dt);
        for(let j=0;j<=ST_N;j++){const h=stHor(j/ST_N,f.a),bx=f.x0+lx*h,bz=f.z0+lz*h;let y=f.y0+(f.y1-f.y0)*h;
          if(j&&j<ST_N){const m=(stHor(Math.min(1,(j+.5)/ST_N),f.a)-h),n=(h-stHor((j-.5)/ST_N,f.a)),tx=bx+lx*m+fx*M.toe*.95,tz=bz+lz*m+fz*M.toe*.95,ex=bx-lx*n-fx*M.heel*.9,ez=bz-lz*n-fz*M.heel*.9,
              pt=stPit(f,up,j/ST_N,mv),w=(M.toe+M.heel)*Math.sin(pt),g=Math.max(stairSurf(tx,tz,top)+Math.min(0,w),stairSurf(bx,bz,top)+Math.min(0,w)*.45,stairSurf(ex,ez,top)-Math.max(0,w))+(.04+.1*Math.sin(PI*j/ST_N))*k;if(g>y)y+=(g-y)*(j===1?.6:1)}R[j]=first||!j||j===ST_N?y:R[j]+(y-R[j])*e}}
      const h=stHor(t,f.a),d=Math.min(.09,t,1-t);f.x=f.x0+(f.x1-f.x0)*h;f.z=f.z0+(f.z1-f.z0)*h;f.y=(stHull(f.hl,t-d)+stHull(f.hl,t)*2+stHull(f.hl,t+d))/4;
      f.p=stPit(f,up,t,mv);
      if(t>=1){f.sw=false;f.x=f.gx;f.y=f.gy;f.z=f.gz;if(mv&&(F.isPlayer||P.pos.distanceTo(FIGHTERS[0].P.pos)<25))sfx.step(F.kit==='mixer')}}
    else{const a=mv?clamp(u/S.beta,0,1):0;const w=mv?(up<-.1?.4:.5)*ss(.58,1,bk?1-a:a)+(up<-.1?.26*(1-ss(0,.22,a)):0):0;f.p+=(w-f.p)*(1-Math.exp(-30*dt))}}}
// legs onto the feet: thigh and knee solved in closed form (knee bends straight ahead of the hip), sole kept level (plus its roll)
function stairLegs(F,dt){const P=F.P,H=F.H,bn=H.bn,S=F.stair,w=ss(0,1,S.w);if(!(w>0))return;if(S.L===undefined)stairGait(F,Math.hypot(P.vel.x,P.vel.z));stairFeet(F,S,dt);
  const k=H.root.scale.y,FT=stairFoot(H),T={},LM=ANKLIM[H.type]||ANKLIM.base,
    // ankle over its spot, rolled over the toe (p>0) or the heel
    ank=(s,p)=>{const f=S.f[s],M=FT[s],c=Math.cos(p),n=Math.sin(p),ay=p>=0?M.ank*c+M.toe*n:M.ank*c-M.heel*n,az=p>=0?M.toe-M.toe*c+M.ank*n:M.heel*c+M.ank*n-M.heel;return (T[s]||(T[s]=new V3())).set(f.x+Math.sin(P.face)*az,f.y+ay,f.z+Math.cos(P.face)*az)};
  for(const s of[1,-1])ank(s,S.f[s].p);
  // hips: low enough for the standing leg to reach its tread, and as high as that leg allows when a raised foot needs room under them
  {const rl=S.L*S.L,hv=H.MIX,kM=STK[H.type]||STK.base,a=Math.abs(bn.kn[1].position.y)*k,b=S.L-a,dk=q=>a*a+b*b+2*a*b*Math.cos(q-.04),dm=dk(kM),dr=hv?dk(1):dm,tA=thMax(H,.03)-.04-Math.asin(clamp(-bn.hips.matrixWorld.elements[9]/k,-1,1)),tz=a*Math.sin(tA),ty=a*Math.cos(tA);let hi=1e9,lo=-1e9,y=0;
    for(const s of[1,-1]){bn.th[s].getWorldPosition(_srV);y=_srV.y;const d2=(T[s].x-_srV.x)**2+(T[s].z-_srV.z)**2;const z=(T[s].x-_srV.x)*Math.sin(P.face)+(T[s].z-_srV.z)*Math.cos(P.face);if(!S.f[s].sw)hi=Math.min(hi,T[s].y+Math.sqrt(Math.max(.04,(hv&&z>.25*S.L?.93:.97)*rl-d2))-y);lo=Math.max(lo,T[s].y+Math.sqrt(Math.max(0,(z<.1*S.L?dr:dm)-d2))-y);
      if(z>tz-b&&z<tz+b)lo=Math.max(lo,T[s].y+ty+Math.sqrt(b*b-(z-tz)**2)-y)}// and high enough that the thigh need not come up further than the waist allows
    const e=clamp(Math.min(hi,Math.max(0,lo)),-.3*S.L,hi>1e8?.05*S.L:.13*S.L);S.e=(S.e||0)+(e-(S.e||0))*(1-Math.exp(-(e<(S.e||0)?26:18)*dt));bn.hips.position.y+=S.e*w/k;bn.hips.updateMatrixWorld(true)}
  _srI.copy(bn.hips.matrixWorld).invert();
  const hp=Math.asin(clamp(-bn.hips.matrixWorld.elements[9]/k,-1,1));
  for(const s of[1,-1]){const th=bn.th[s],kn=bn.kn[s],ft=bn.ft[s],a=kn.position,b=ft.position,la=a.lengthSq(),lb=b.lengthSq(),A=a.y*b.y+a.z*b.z,B=a.z*b.y-a.y*b.z,R=Math.hypot(A,B),rmax=Math.sqrt(la+lb+2*R*Math.cos(.1));let kk,al,g,p=S.f[s].p;
    for(let n=0;n<4;n++){const d=_srV.copy(T[s]).applyMatrix4(_srI).sub(th.position);let D=d.length();if(D>rmax){d.multiplyScalar(rmax/D);D=rmax}
      // knee: |a + Rx(k) b| = |d|; thigh: tilt out to the side, then swing about the hip axis (Euler x, z)
      kk=clamp(Math.acos(clamp((D*D-la-lb)/2/R,-1,1))+Math.atan2(B,A),.06,STK[H.type]||STK.base);const ck=Math.cos(kk),sk=Math.sin(kk),ey=a.y+b.y*ck-b.z*sk,ez=a.z+b.y*sk+b.z*ck;
      g=Math.asin(clamp(-d.x/ey,-.5,.5));al=Math.atan2(d.z,d.y)-Math.atan2(ez,ey*Math.cos(g));if(al>PI)al-=2*PI;else if(al<-PI)al+=2*PI;al=clamp(al,-thMax(H,s*g),H.MIX?.12:2);if(H.MIX)kk=clamp(kk,.44*ss(.33,.46,-al),.96+.27*ss(.36,.6,-al));// (tanks and leg covers of the mixer truck)
      // the sole may only tilt as far from the shin as the ankle allows: past that the heel (or toe) comes up
      const sh=hp+al+kk,q=clamp(p,sh+LM.x[0]+.02,sh+LM.x[1]-.02);if(Math.abs(q-p)<.01)break;p=q;ank(s,p)}
    _srQ.setFromEuler(_srE.set(al,0,g));th.quaternion.slerp(_srQ,w);S.f[s].al=al;_srQ.setFromEuler(_srE.set(kk,0,0));kn.quaternion.slerp(_srQ,w);th.updateMatrixWorld(true);
    // foot: level, facing the body's way, pitched by its roll
    kn.getWorldQuaternion(_stQ2).invert();_srQ.setFromEuler(_srE.set(0,P.face,0));_stQ2.multiply(_srQ).multiply(_srQ.setFromEuler(_srE.set(p,0,0)));ft.quaternion.slerp(_stQ2,w);ft.updateMatrixWorld(true)}
  ankClamp(H)}
// standing with one foot a tread up: that hand stays clear of the raised knee (joint targets, before the panels are placed)
function stairArms(F,T){const S=F.stair,v=Math.hypot(F.P.vel.x,F.P.vel.z);if(F.H.MIX||!(S.w>0)||v>8)return;for(const s of[1,-1]){const u=ss(0,1,S.w)*ss(.8,1.1,-(S.f[s].al||0))*(1-ss(3,8,v)),t=T['sh'+s];if(u>0&&t)t[2]+=s*Math.max(0,.36-s*t[2])*u}}
// how far knee and thigh may bend before leg panels touch (measured)
const STK={base:1.6,mixer:1.23},STH={speed:1.18,mixer:.98};
// the thighs of the mass-production units come up higher when spread (o = angle outwards)
const thMax=(H,o)=>STH[H.type]||.93+.2*ss(0,.12,o);
