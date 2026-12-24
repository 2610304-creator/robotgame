// ---------- Chugo's ultimate: ten seconds of gun mode ----------
// Both arm cannons (19f) unfold and stay out; attack 1 held down fires them in turn, every sixth round is a heavy one that bursts. He keeps his full
// running speed; poses, aiming and recoil are the gun mode of 19e. Blades go away first, the cannons come out once they are stowed (and the reverse).
const GUN_ULT={time:SWORD_TIME,cd:.15,dmg:20,big:90,nth:6,open:1.7};
function startGunUlt(F){const P=F.P;P.ucd=F.S.ucd;P.uc=0;P.fcd=0;P.gunN=0;P.side=-1;P.gunT=GUN_ULT.time;P.blade=false;P.bladeT=0;P.hitDone=false;sfx.ult();sfx.cannon();shake=Math.max(shake,.25);puff(P.pos.x,P.pos.y+.2,P.pos.z,10,6,1.1);
  if(F.isPlayer)$('bB').classList.remove('on2')}
// every physics step while it lasts
function gunUltTick(F,dt){const P=F.P;P.gunT=Math.max(0,P.gunT-dt);if(P.armLost>1||P.hp<=0)P.gunT=0;
  P.can=P.gunT>0&&P.mode==='robot'&&P.K>.97&&!(P.climbW>0)&&!(P.conc>0);if(!(P.gunT>0)&&P.hp>0&&P.mode==='robot')sfx.cannon()}
function gunUltFire(F){const P=F.P;if(!(P.trig>0&&P.fcd<=0&&gunReady(F))||!enUse(F,.3))return;P.trig=0;if(!gunFoe(F))faceOpp(F,.6);P.side=-P.side;P.gunN++;const big=P.gunN%GUN_ULT.nth===0;
  fire(F,P.side,big,big?GUN_ULT.big:GUN_ULT.dmg);P.fcd=GUN_ULT.cd;P.fireT=.45}
