// ---------- gun mode of the mass-production units ----------
// Clips from Blender (gunLow, gunCarry, gunAim, gunMove, gunKick in tools/motion-blender/clips.py): with nothing to shoot at the upper arms hang and the
// muzzles point low; pulling the trigger brings both barrels up to the line of fire with bent elbows. The legs belong to the way he goes, the trunk
// turns towards the target as far as it can and the arms do the rest, so he shoots to the side and backwards without breaking his stride.
const _gA=new Float32Array(50),_gB=new Float32Array(50),_gC=new Float32Array(50),_gQ=new Q4(),_gQ2=new Q4(),_gQ3=new Q4(),_gE=new THREE.Euler(),_gV=new V3();
const gclip=(F,n)=>MCLIP.base_g[n];// Chugo's cannons (his ultimate) use the same clips
// inC: how far Chugo's arm may turn inwards (his cannons sit further apart), shx: how far his shoulders slide out for it
const GUN={up:9,hold:.45,down:2.6,tw:1.35,out:1.05,in_:.24,inC:.72,shx:.04,kick:.34};
// the enemy he shoots at (null: straight ahead)
function gunFoe(F){if(G.free)return null;const O=opp(F);return O&&O.P.hp>0&&O.P.pos.distanceTo(F.P.pos)<=50?O:null}
const gunYaw=(F,O)=>Math.atan2(O.P.pos.x-F.P.pos.x,O.P.pos.z-F.P.pos.z);
// per physics step, before the movement: trigger, how far the guns are up, which way the legs run
function gunStep(F,dt,live){const P=F.P,i=F.inp;if(F.H.MIX)return;
  const on=P.can&&P.mode==='robot'&&P.state==='move'&&live;P.trig=on&&(i.a||i.ah)?.3:Math.max(0,(P.trig||0)-dt);if(P.trig>0)P.aimT=GUN.hold;else P.aimT=Math.max(0,(P.aimT||0)-dt);
  P.aimW=appr(P.aimW||0,on&&P.aimT>0&&F.H.CAN.c>.6?1:0,dt*(on&&P.aimT>0?GUN.up:GUN.down));for(const s of[1,-1])if(P.kick)P.kick[s]+=dt*(P.gunT>0?1.15:1);
  // shooting at something behind him: the legs run backwards (the running clips played the other way round), at the same pace
  const O=P.aimW>0&&i.mag>.1?gunFoe(F):null;if(!O||!(P.aimT>0))F.gunRev=false;else{const d=Math.abs(angD(Math.atan2(i.x,i.z),gunYaw(F,O)));F.gunRev=d>(F.gunRev?1.4:1.8)}}
// heading while the guns are up: along the way he goes (or against it), on the spot towards the target. true: taken care of
function gunFace(F,dt,mag,dx,dz){const P=F.P;if(!(P.aimW>0&&P.aimT>0)||F.H.MIX)return false;const O=gunFoe(F);if(!O)return false;
  if(mag>.1){const s=F.gunRev||F.back?-1:1;P.face=lerpAng(P.face,Math.atan2(dx*s,dz*s),12*dt)}else P.face=lerpAng(P.face,gunYaw(F,O),1-Math.exp(-13*dt));return true}
// may a round leave the barrel: the guns are up and the body has come round far enough
function gunReady(F){const P=F.P;if(!(P.aimW>.8)||F.H.CAN.c<=.95)return false;const O=gunFoe(F);return !O||F.inp.mag>.1||Math.abs(angD(P.face,gunYaw(F,O)))<1.3}
const gunOn=F=>{const P=F.P;return F.H.CAN.c>.02&&P.state==='move'&&P.mode==='robot'&&!(P.climbW>0)&&!F.H.MIX};
// trunk (before it is turned towards the enemy). returns how far the hips go down, or null
function gunTrunk(F,T,loco,air){const P=F.P,w=ss(0,1,P.aimW||0);F.gunStand=false;if(!gunOn(F))return null;
  const v=Math.hypot(P.vel.x,P.vel.z),still=!loco&&!air&&v<.6&&F.inp.mag<.1;F.gunStand=still&&(P.aimW||0)>.25&&!P.legLost;
  const m=msample(gclip(F,still?'gunAim':'gunMove'),still?time+(F.idleO||0):P.cyc||0,false,_gA);if(w<=0)return null;
  const mx=(b,o,k)=>{const t=T[b];T[b]=[t[0]+(m[o]-t[0])*w*k,t[1]+(m[o+1]-t[1])*w*k,t[2]+(m[o+2]-t[2])*w*k]};
  if(still){mx('hips',0,1);mx('waist',3,1);mx('chest',6,1)}else{const k=air?.5:.8;mx('waist',3,k);mx('chest',6,k)}
  gunKick(F,(d,s)=>{for(const[b,o]of[['waist',3],['chest',6]]){const t=T[b];T[b]=[t[0]+d(o),t[1]+d(o+1),t[2]+d(o+2)]}});
  _mA[48]+=(GUN.tw-_mA[48])*w;_mA[49]+=(GUN.tw-_mA[49])*w;
  return still?{y:m[46]*w,z:m[47]*w}:{y:0,z:0}}
// one shot each: difference of the kick clip to its first frame
function gunKick(F,f){const k=F.P.kick,c=gclip(F,'gunKick');if(!k||!c)return;for(const s of[1,-1]){if(!(k[s]<GUN.kick))continue;msample(c,0,s<0,_gB);msample(c,k[s],s<0,_gC);f(o=>_gC[o]-_gB[o],s)}}
// arms, once the trunk is final (T: joint targets)
function gunArms(F,T,loco){const P=F.P,H=F.H;if(!gunOn(F))return;const w=ss(0,1,P.aimW||0),g=ss(.05,.8,H.CAN.c),v=Math.hypot(P.vel.x,P.vel.z),run=loco?ss(.4,F.S.walk*.8,v):0,IA={1:15,'-1':30};
  msample(gclip(F,'gunLow'),time+(F.idleO||0),false,_gB);if(run>0)mmix(_gB,msample(gclip(F,'gunCarry'),P.cyc||0,false,_gC),run);
  const lo={};for(const s of[1,-1]){const o=IA[s];lo[s]=[_gB[o],_gB[o+1],_gB[o+2],_gB[o+3]]}
  const up={};if(w>0){// line of fire in the body's frame
    const O=gunFoe(F),sc=H.root.scale.y,yb=F.vf??P.face;let yaw=0,pit=aimPitch(F);if(O){const dx=O.P.pos.x-P.pos.x,dz=O.P.pos.z-P.pos.z;yaw=angD(yb,Math.atan2(dx,dz));pit=clamp(Math.atan2(O.P.pos.y+(O.P.K<.5?1.1:2.6)*O.H.HSC-P.pos.y-(F.hyCur+1.02)*sc,Math.max(1,Math.hypot(dx,dz)-2*sc)),-.7,.8)}
    // the chest as it will stand: lean of the whole body, hips, waist, chest
    const a=F.lean,l=a?Math.hypot(a.p,a.r):0;if(l>.002)_gQ.setFromAxisAngle(_gV.set(a.p,0,-a.r).normalize(),l*(F.stair?1-F.stair.w*.6:1));else _gQ.identity();
    for(const b of['hips','waist','chest']){const t=T[b];_gQ.multiply(_gQ2.setFromEuler(_gE.set(t[0],t[1],t[2],'XYZ')))}
    _gV.set(0,0,1).applyQuaternion(_gQ);const ch=Math.atan2(_gV.x,_gV.z);_gQ.invert();
    const M=msample(gclip(F,'gunAim'),time+(F.idleO||0),false,_gA);if(run>0||!F.gunStand)mmix(M,msample(gclip(F,'gunMove'),P.cyc||0,false,_gC),F.gunStand?0:1);
    const D={1:[0,0,0,0],'-1':[0,0,0,0]};gunKick(F,(d,s)=>{const o=IA[s],q=D[s];for(let i=0;i<4;i++)q[i]+=d(o+i)});
    for(const s of[1,-1]){const o=IA[s],q=D[s],r=s*angD(ch,yaw),y=ch+s*clamp(r,-(F.type==='speed'?GUN.inC:GUN.in_),GUN.out);
      _gQ2.setFromEuler(_gE.set(-pit,y,0,'YXZ'));_gQ3.setFromEuler(_gE.set(M[o]+q[0],M[o+1]+q[1],M[o+2]+q[2],'XYZ'));_gQ2.premultiply(_gQ).multiply(_gQ3);_gE.setFromQuaternion(_gQ2,'XYZ');up[s]=[_gE.x,_gE.y,_gE.z,M[o+3]+q[3]]}
    // the head looks where he shoots
    const hy=clamp(angD(ch,yaw)-T.neck[1],-.5,.5),h=T.head||[0,0,0];T.head=[h[0]+(-pit*.4-h[0])*w*.6,h[1]+(hy-h[1])*w,h[2]*(1-w)]}
  for(const s of[1,-1]){const a=lo[s],b=up[s],t=T['sh'+s],e=T['el'+s],q=i=>b?a[i]+(b[i]-a[i])*w:a[i];
    T['sh'+s]=[t[0]+(q(0)-t[0])*g,t[1]+(q(1)-t[1])*g,t[2]+(q(2)-t[2])*g];T['el'+s]=[e[0]+(q(3)-e[0])*g,e[1]*(1-g),e[2]*(1-g)]}}
// braced and turning with the target: a foot that has come too far off its place takes a small step, one at a time
function gunFeet(F,u){const A=F.aft,yb=F.H.root.rotation.y;for(const s of[1,-1])if(A.f[s].sw||A.f[s].ev.length)return;let q=0,m=0;
  for(const s of[1,-1]){const fr=s===A.S,z=fr?AFP.gun.f:-AFP.gun.b,x=fr?.1:.14,w=fr?.12:.42,o=aftRel(F,s,_afO),e=Math.hypot(o.z-z,o.x-x)/.26+Math.abs(angD(yb+s*w,A.f[s].yw))/.45;if(e>1&&e>m){m=e;q=s}}
  if(q){const fr=q===A.S;A.f[q].ev.push({t0:u,t1:u+.16,z:fr?AFP.gun.f:-AFP.gun.b,x:fr?.1:.14,yw:fr?.12:.42,h:.1})}}
