// ---------- arm cannons of the mass-production units ----------
// The hand folds flat into the wrist, then the receiver and out of it the barrel are drawn out of the forearm; every step ends where the next one
// starts, so nothing passes through anything. Pieces: tools/mech-blender/build_cannon.py (s_gb/ag_gb receiver, s_gr barrel), forearm coordinates.
const CNG={wrist:-.79,ring:-1.27,muz:-1.73};// where receiver and barrel start, the muzzle
function armCannon(E,s,add,add2){const g=new THREE.Group();E.add(g);g.visible=false;const grow=y=>{const p=new THREE.Group(),q=new THREE.Group();p.position.y=y;q.position.y=-y;p.add(q);g.add(p);return[p,q]};
  const [B,b]=grow(CNG.wrist),[R,r]=grow(CNG.ring);add('gb',b,s<0);add2('gr',r,s<0);g.userData.gun={B,R};return g}
function cannonPose(H){const c=H.CAN.c;for(const s of[1,-1]){const g=H.CN[s],q=g&&g.userData.gun;if(!q)continue;const h=H.bn.hand[s];if(q.fin){chugoCannonPose(g,q,h,c);continue}
  if(c<=0){if(g.visible||q.f){g.visible=false;h.scale.y=1;h.visible=true;q.f=0}continue}
  q.f=1;h.scale.y=Math.max(.02,1-ss(0,.34,c));h.visible=c<.34;g.visible=c>=.34;const a=.06+.94*ss(.34,.74,c),b=.05+.95*ss(.6,1,c);
  q.B.scale.y=a;q.R.scale.y=b;q.R.position.y=CNG.wrist+(CNG.ring-CNG.wrist)*a}}
