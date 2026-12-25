// ---------- map 2: riding the aerial train (V362; V366: inside too) ----------
// The cars near a robot are solid boxes that move with the timetable (TR.A, read by ow2Cols and, for their floors and roofs, by groundAt); in a station the
// doors on the platform's side are open (C.D, tnDoor) and one walks in. Whoever is in a car, stands on a roof,
// hangs on a side while climbing or has just jumped off a roof belongs to that car (F.tn) and is carried with it, turned with it in the bends; so are
// the camera, the shots and most of the light and smoke of a fight up there. The clock of the trains (TN.clk) runs with the game's own steps, slow motion included.
const TR={A:[],T:[],R:200,_o:[0,0],col:null};
function trBoxes(k){const D=bcData();if(!TR.col)TR.col=[D.b291.meta.box,D.b293.meta.box];return TR.col[k===0||k===3?0:1]}
// the pose of car k of train q whose middle is at s; what turns with it: f = direction of the line, c, s = the model's own turn (it looks to -z)
function trPose(q,s,k,C){const p=q.p,len=p.len;let a=s+(1.5-k)*TN.CAR+TN.BG,b=a-2*TN.BG;if(!q.T2){a=(a+len)%len;b=(b+len)%len}tnAt(p,a);const ax=_tn[0],az=_tn[1];tnAt(p,b);const h=1/Math.hypot(ax-_tn[0],az-_tn[1]),g=k===3?-1:1;
  C.x=(ax+_tn[0])/2+OW2X;C.z=(az+_tn[1])/2+OW2Z;C.fx=(ax-_tn[0])*h;C.fz=(az-_tn[1])*h;C.c=-C.fz*g;C.s=-C.fx*g}
function trCars(q){if(!q.K)q.K=[0,1,2,3].map(k=>{const C={q,k,x:0,z:0,fx:0,fz:1,c:1,s:0,v:0,x0:0,z0:0,fx0:0,fz0:1,on:false};C.B=trBoxes(k).map(b=>({rb:true,dyn:true,tn:C,cx:0,cz:0,hx:b[2],hz:b[3],c:1,s:0,y0:b[4],h:b[5],ox:b[0],oz:b[1]}));/* doors: at 10 m to either side of the middle, in the head car at one place; sd: the model's side the platform is on */
    C.sd=(k===3?-1:1)*q.sd;C.op=0;C.D=[];for(const s of[1,-1])for(const d of k===0||k===3?[10]:[10,-10]){const b={rb:true,dyn:true,tn:C,cx:0,cz:0,hx:.25,hz:5.45,c:1,s:0,y0:TN.FY-.2,h:74,ox:s*5.95,oz:d,sd:s};C.B.push(b);C.D.push(b)}return C});return q.K}
// a point carried along with car C over the last step
function trTake(C,v,k=1){const c=C.fx*C.fx0+C.fz*C.fz0,s=C.fx*C.fz0-C.fz*C.fx0,dx=v.x-C.x0,dz=v.z-C.z0,X=C.x+dx*c+dz*s,Z=C.z-dx*s+dz*c;v.x+=(X-v.x)*k;v.z+=(Z-v.z)*k}
function trTurn(C,v){const c=C.fx*C.fx0+C.fz*C.fz0,s=C.fx*C.fz0-C.fz*C.fx0,x=v.x;v.x=x*c+v.z*s;v.z=-x*s+v.z*c}
const trYaw=C=>Math.asin(clamp(C.fx*C.fz0-C.fz*C.fx0,-1,1));
// place in a car's own frame: [across, along the line from the car's middle]
function trLoc(C,x,z){const dx=x-C.x,dz=z-C.z,o=TR._o;o[0]=dx*-C.fz+dz*C.fx;o[1]=dx*C.fx+dz*C.fz;return o}
// one step of the clock: the trains near a robot move, and take along whoever belongs to them
function trMove(dt){if(!TN.G)return;TN.clk+=dt;TR.A.length=TR.T.length=0;if(!OW2.on||!OW2W.on){for(const F of FIGHTERS)F.tn=null;return}
  for(const q of TN.C){const s=tnWhere(q),dir=TN.dir;tnAt(q.p,s);const mx=_tn[0]+OW2X,mz=_tn[1]+OW2Z;let near=false;for(const F of FIGHTERS)if(F.tn&&F.tn.q===q||Math.abs(F.P.pos.x-mx)<TR.R&&Math.abs(F.P.pos.z-mz)<TR.R&&F.P.pos.y>38&&F.H.root.visible)near=true;
    if(!near){if(q.K)for(const C of q.K)C.on=false;continue}TR.T.push(q);const op=tnDoor(q);
    for(const C of trCars(q)){const o=C.on;C.x0=C.x;C.z0=C.z;C.fx0=C.fx;C.fz0=C.fz;trPose(q,s,C.k,C);C.on=true;if(!o||Math.hypot(C.x-C.x0,C.z-C.z0)>12){C.x0=C.x;C.z0=C.z;C.fx0=C.fx;C.fz0=C.fz}
      C.v=dt>1e-6?((C.x-C.x0)*C.fx+(C.z-C.z0)*C.fz)/dt:0;C.dir=dir;C.op=op;for(const b of C.D)b.off=op>.7&&b.sd===C.sd;for(const b of C.B){b.cx=C.x+b.ox*C.c+b.oz*C.s;b.cz=C.z-b.ox*C.s+b.oz*C.c;b.c=C.c;b.s=C.s}TR.A.push(C)}}
  elMove(dt);let lead=null;
  for(const F of FIGHTERS){const P=F.P,C=F.tn;if(!C||!C.on||Math.hypot(P.pos.x-C.x,P.pos.z-C.z)>90){F.tn=null;continue}const p=P.pos;trTake(C,p);trTurn(C,P.vel);const a=trYaw(C);P.face+=a;if(P.faceTo!==undefined)P.faceTo+=a;if(F.wreck){trTake(C,F.H.root.position);F.wreck.yaw+=a}
    if(!lead||F.isPlayer)lead=C;if(F.isPlayer||F===FIGHTERS[0]){for(const v of[camera.position,camL,camT,CBC.p,CBC.l])trTake(C,v);camYaw+=a;camYawV+=a}}
  if(lead)trFx(lead)}
// what flies about a fight on the roof goes with the train; light and smoke a little less, so that the wind draws them out
function trFx(C){const near=v=>v.y>50&&Math.abs(v.x-C.x)<110&&Math.abs(v.z-C.z)<110,go=(v,k)=>{if(near(v))trTake(C,v,k)};
  for(const s of shots){go(s.g.position,1);trTurn(C,s.v)}for(const b of blobs){go(b.m.position,1);trTurn(C,b.v)}for(const r of rings)go(r.m.position,1);
  for(const P of[sparks,dust])for(const p of P.ps)go(p.p,.93);for(const f of FIREFX)if(f.t>0)go(f.s.position,.95);for(const f of EXF)if(f.t>0)go(f.s.position,.93);for(const s of shards)go(s.m.position,.9);if(SPK.items)for(const i of SPK.items)if(i.t>0)go(i.p,.95)}
function trCols(x,z,fn){for(const C of TR.A)if(Math.abs(C.x-x)<60&&Math.abs(C.z-z)<60)for(const b of C.B)if(!b.off)fn(b)}
// the floor or roof under a place, for everything that asks for the ground
function trTop(x,z,y){let g=-1;for(const C of TR.A){if(Math.abs(C.x-x)>25||Math.abs(C.z-z)>25)continue;for(const b of C.B){if(b.off||b.h>y+.8||b.h<=g)continue;const dx=x-b.cx,dz=z-b.cz;if(Math.abs(dx*b.c-dz*b.s)<b.hx&&Math.abs(dx*b.s+dz*b.c)<b.hz)g=b.h}}return g}
// after the robots have moved: who belongs to which car now
function trStand(dt){const F0=FIGHTERS[0];TN.inq=null;if(!TR.A.length)return;
  for(const F of FIGHTERS){const P=F.P,p=P.pos,s=F.H.HSC;if(p.x<20000)continue;let on=null,hit=null,bw=TN.CAR/2+1;
    if(p.y>TN.TP-4)for(const C of TR.A){if(Math.abs(C.x-p.x)>30||Math.abs(C.z-p.z)>30)continue;const [u,w]=trLoc(C,p.x,p.z);
      if(!F.tn&&!P.wasAir&&p.y<TN.FY-1&&Math.abs(C.v)>7&&Math.abs(u)<TN.HW+s&&Math.abs(w)<TN.CAR/2+1.4+1.6*s)hit=[C,u];if(Math.abs(w)>bw)continue;
      if(!P.wasAir&&Math.abs(u)<TN.HW+.25&&p.y>TN.FY-1.2&&p.y<TN.ROOF+.4||P.climb&&P.vy>1&&p.y<TN.ROOF+.3&&Math.abs(u)<TN.HW+1.8*s){on=C;bw=Math.abs(w)}}
    if(on){F.tn=on;
      // inside: while the doors are shut nobody's arms stick out through a wall
      if(p.y<TN.ROOF-2&&!P.climb){if(F===F0)TN.inq=on.q;if(on.op<.3){const [u]=trLoc(on,p.x,p.z),m=Math.max(.4,TN.HW-.75-(F.H.MIX?5.05:P.mode==='car'?1.6*s:2.1*s)),o=Math.abs(u)-m;if(o>0){const d=Math.min(o,5*dt)*Math.sign(u);p.x+=on.fz*d;p.z-=on.fx*d}}}
      if(p.y>TN.FY-1.2)continue}
    else if(F===F0&&F.tn&&p.y<TN.ROOF-2&&p.y>TN.FY-1&&Math.abs(trLoc(F.tn,p.x,p.z)[0])<TN.HW)TN.inq=F.tn.q;// a jump inside
    // stepped or fallen off: the speed goes on for a moment
    if(F.tn&&(!P.wasAir||p.y<TN.TP-8)){const C=F.tn;F.tn=null;if(!CB.tr){P.vel.x+=C.fx*C.v*.4;P.vel.z+=C.fz*C.v*.4}}
    // in the way of a moving train: thrown clear of the track
    if(hit&&!(P.trT>time)){const [C,u]=hit,e=u<0?-1:1,sg=Math.sign(C.v);P.trT=time+1;P.vel.x=-C.fz*e*17+C.fx*sg*12;P.vel.z=C.fx*e*17+C.fz*sg*12;P.vy=11;P.wasAir=true;if(P.mode==='robot'&&P.hp>0&&!(P.conc>0)){P.state='down';P.st=0;P.react=null;P.spinV=0;P.faceTo=Math.atan2(-P.vel.x,-P.vel.z)}else P.carSpd*=.3;
      if(F.isPlayer)shake=Math.max(shake,.6);burst(p.x,p.y+3,p.z,16,10);try{sfx.crash()}catch(e){}}}
  // the camera is not held up by a train the player is in
  for(const C of TR.A){const v=C.q===TN.inq;if(C.nv!==v){C.nv=v;for(const b of C.B)b.nv=v}}}
