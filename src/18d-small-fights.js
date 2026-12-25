// ---------- fights of one against one to three (V375) ----------
// The strength of the enemies follows their number: a lone one is a rival who lasts as long as three together. F.bal lies over the robot's own
// figures (F.S, made in setArena) for this fight: hp, atk, def and hpx, how many times his usual strength he has (what is counted in absolute blows,
// limbs and panels coming off, goes by it). An enemy caught in a chain of blows sometimes shakes it off and strikes back (balHit, P.psT: until then
// nothing staggers him and blows do half). With two or three, one or two stand at the hero's sides until it is their turn (squadTurn, a.fl).
const BAL={n:3,hp:[0,5.2,2.8,2],ev:[0,.85,.5,.4],/* how far light and heavy ones are made to last equally long */atk:[0,1.6,1.45,1.2],foe:{speed:[.8,.34]},/* the other hero as an enemy is strong already */cnt:[0,[.5,4.5],[.35,6],[.3,7]],comb:[0,5,3.8,3]};
function balSet(A,E){const n=BAL.n=clamp(E.length,1,3);for(const k in ALL)ALL[k].bal=null;const a=A.S0||A.S;
  // the player's robot fights as a hero, whichever it is
  A.bal=A.type==='speed'?null:A.type==='mixer'?{hp:1100,def:1,atk:.92}:{hp:Math.round(1000+a.hp*.7),def:Math.min(a.def,1.08),atk:1};
  for(const F of E){const b=F.S0||F.S,k=BAL.foe[F.type]||[1,1],x=BAL.hp[n]*k[0]*Math.pow(430*b.def/b.hp,BAL.ev[n]);F.bal={hp:Math.round(b.hp*x),atk:b.atk*BAL.atk[n]*k[1],hpx:x}}}
// n of the robots against A: at most one who shoots, at most one other hero; alone never a shooter, who would only run away
function balPick(A,n){const L=Object.keys(ALL).filter(k=>ALL[k]!==A);for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}
  const o=[];let s=n>1?1:0,h=1;for(const k of L){if(o.length>=n)break;if(STATS[k].fight==='ranged'){if(s-->0)o.push(k)}else if(k==='speed'||k==='mixer'){if(h-->0)o.push(k)}else o.push(k)}return o}
// a set piece (hold, transform attack, falling pylon) keeps its weight against a strong enemy
const balBig=T=>Math.sqrt(T.S.hpx||1);
// how weak he has to be for the sword to finish him in one stroke, and to lose his next limb
const balExec=T=>G.squadBattle&&T.isPlayer?0:T.S.hp*.5/Math.max(1,T.S.hpx||1),balLimb=T=>{const n=(T.P.armLost||0)+(T.P.legLost||0),q=T.P.hp/T.S.hp;return T.isPlayer?!G.squadBattle||!n&&q<.35:!T.S.hpx||q<.72-.24*n};// the player's robot loses one at most, late
function balHit(A,T,kind){const P=T.P;P.stN=0;if(!G.squadBattle||!A.isPlayer||T.isPlayer||P.held||P.psT>time||!(kind==='light'||kind==='heavy'||kind==='down')||P.mode!=='robot'||P.K<.95||P.conc>0||P.armLost>1||P.hp<=0)return;
  P.cnN=time-(P.cnT||-9)<4.5?(P.cnN||0)+1:1;P.cnT=time;const[c,g]=BAL.cnt[BAL.n];if(kind==='down'||P.cnN<2||time-(P.cnL||-99)<g||T.ai.ranged||Math.random()>c)return;
  P.kb=0;if(P.state==='hurt'){P.state='move';P.st=0}balUp(T,1.7)}
function balUp(T,t){const P=T.P;P.cnL=time;P.cnN=0;P.psT=time+t;T.ai.mode='approach';T.ai.think=.8;SQT.e=T;
  const s=T.H.HSC,g0=(P.gy||0)+.05;fxDust(P.pos.x,g0,P.pos.z,3.2,.7);sparks2(P.pos.x,P.pos.y+3*s,P.pos.z,0,.7,0,16,9,.8);try{clank(150,0,.2);clank(230,.05,.14)}catch(e){}}
// trodden on twice he throws the foot off and gets up: nobody is kept on the ground to the end
function balStomp(A,T){const P=T.P;if(!G.squadBattle||!A.isPlayer||P.armLost>1&&P.legLost>1||(P.stN=(P.stN||0)+1)<2)return;
  P.stN=0;P.state='getup';P.st=0;P.inv=1.1;balUp(T,2.6)}
// ---- the view: close to the enemy the camera goes to one side, so that he is not hidden behind the hero, and looks between the two ----
let balSide=1;const balM=new V3(),_blM=new V3();
function balCam(ty,q){const e=angD(ty,camYaw);if(Math.abs(e)>.1)balSide=Math.sign(e);return balSide*.68*clamp(1.6-q/8,0,1)}
function balMid(dt,P,O,d,s){const on=O.hp>0&&d<14*s&&P.mode==='robot'&&!G.snapCam;_blM.set(0,0,0);if(on)_blM.set(O.pos.x-P.pos.x,0,O.pos.z-P.pos.z).multiplyScalar(.3*clamp(2-d/(7*s),0,1));if(G.snapCam)balM.copy(_blM);else balM.lerp(_blM,1-Math.exp(-3*dt));camT.add(balM)}
// ---- strength bars: the target's large, everyone's small below it ----
let balEl=null;
function balHud(E,T){const n=E.length;if(!balEl){balEl=document.createElement('div');balEl.id='foes';$('hp1').appendChild(balEl)}
  if(balEl.childElementCount!==(n>1?n:0)){balEl.innerHTML=n>1?E.map(()=>'<i><b></b></i>').join(''):''}
  if(n>1)E.forEach((F,i)=>{const c=balEl.children[i],w=Math.round(Math.max(0,F.P.hp)/F.S.hp*100);if(c._w!==w){c._w=w;c.firstChild.style.width=w+'%'}const k=F.P.hp<=0?'out':F===T?'on':'';if(c.className!==k)c.className=k})}
