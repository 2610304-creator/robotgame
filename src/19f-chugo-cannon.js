// ---------- Chugo's arm cannons (his gun mode, 19g): a three-barrel rail cannon on each forearm ----------
// Four steps, each ends where the next one starts, so nothing passes through anything: the hand folds flat into the wrist, the receiver with its cheek
// armour comes out of the forearm and spreads past the door shield, the rails with coils and muzzle run out of the receiver, two fins fold up beside the energy cell. The barrels turn
// while he shoots. Pieces: tools/mech-blender/build_chugo_cannon.py (c_/ac_ gb receiver, gr rails, gs barrels, gf fin), data in 08b3b, forearm coordinates.
const CGN={wrist:-.79,ring:-1.265,muz:-1.90,fin:[.1704,-1.215,.1704],lean:50*PI/180,open:40*PI/180};
// the pieces have a file of their own: read once into the store the mechanics use
function chugoGunGeo(){if(MECH_T.c_gb)return;const s=atob(CHUGO_GUN_D.d),z=new Uint8Array(s.length),keep=MECH_U;for(let i=0;i<s.length;i++)z[i]=s.charCodeAt(i);CHUGO_GUN_D.d='';
  MECH_U=SH_INFL(z,new Uint8Array(CHUGO_GUN_D.n));for(const k in CHUGO_GUN_T){MECH_T[k]=CHUGO_GUN_T[k];mechGeo(k,false);if(!/_gf$/.test(k))mechGeo(k,true)}MECH_U=keep}
function chugoCannon(E,s,add){chugoGunGeo();const g=new THREE.Group();E.add(g);g.visible=false;const m=s<0,grow=y=>{const p=new THREE.Group(),q=new THREE.Group();p.position.y=y;q.position.y=-y;p.add(q);g.add(p);return[p,q]};
  const [B,b]=grow(CGN.wrist),[R,r]=grow(CGN.ring),S=new THREE.Group();r.add(S);add('gb',b,m);add('gr',r,m);add('gs',S,m);
  const fin=[1,-1].map(q=>{const f=new THREE.Group();f.position.set(q*CGN.fin[0],CGN.fin[1],CGN.fin[2]);f.rotation.set(0,q*CGN.lean,0,'YXZ');b.add(f);add('gf',f,false);return f});
  g.userData.gun={B,R,fin};g.userData.muz=CGN.muz;g.userData.spin=S;return g}
function chugoCannonPose(g,q,h,c){if(c<=0){if(g.visible||q.f){g.visible=false;h.scale.y=1;h.visible=true;q.f=0}return}
  q.f=1;h.scale.y=Math.max(.02,1-ss(0,.24,c));h.position.y+=.085*ss(0,.2,c);h.visible=c<.24;g.visible=c>=.24;const a=.06+.94*ss(.24,.52,c),x=.76+.24*ss(.48,.62,c),b=.05+.95*ss(.60,.86,c),o=ss(.82,1,c);
  q.B.scale.set(x,a,1);q.R.scale.set(x,b,1);q.R.position.y=CGN.wrist+(CGN.ring-CGN.wrist)*a;for(const f of q.fin){f.rotation.x=CGN.open*o;f.scale.setScalar(.68+.32*o)}}
