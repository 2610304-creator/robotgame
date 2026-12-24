// ---------- Chugo's gun mode: a weapon like the blades, out until he puts it away ----------
// Two buttons: one takes the blades out or puts them away, one the guns (also straight from one to the other). Both arm cannons (19f) unfold; attack 1 held down fires them in turn, every eighth round bursts. He keeps
// his full running speed; poses, aiming and recoil are the gun mode of 19e. Blades go away first, the cannons come out once they are stowed (and the reverse).
const CGUN={cd:.17,dmg:14,big:36,nth:8,open:1.7};
function setWeapon(F,w){const P=F.P,on=!P[w];if(w==='gun'&&on&&P.armLost>1)return;if(P.blade)bladeSfx(0);if(P.gun||(w==='gun'&&on))sfx.cannon();P.blade=P.gun=false;P[w]=on;
  if(w==='blade'&&on)bladeSfx(1);if(P.gun){P.gunN=0;P.side=-1;P.fcd=0}}
// every physics step: the guns are in use only as a whole robot on his feet; turning into the car, or being encased in concrete puts them away
function cgunTick(F){const P=F.P;if(P.gun&&(P.armLost>1||P.hp<=0||P.mode!=='robot'||P.conc>0))P.gun=false;P.can=!!P.gun&&P.K>.97&&!(P.climbW>0)}
function cgunFire(F){const P=F.P;if(!(P.trig>0&&P.fcd<=0&&gunReady(F))||!enUse(F,.3))return;P.trig=0;if(!gunFoe(F))faceOpp(F,.6);P.side=-P.side;P.gunN=(P.gunN|0)+1;const big=P.gunN%CGUN.nth===0;
  fire(F,P.side,big,big?CGUN.big:CGUN.dmg);P.fcd=CGUN.cd;P.fireT=.45}
