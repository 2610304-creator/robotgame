// ---------- Slabshot's concrete round: a machined shell with a cast concrete core (tools/mech-blender/build_shell.py, data in 08b3c) ----------
// It leaves the bore folded up; clear of the muzzle it unfolds: the body swells to its full size, the four tail fins swing out, the engine lights up.
// The round flies nose first and rolls slowly. On the hit it breaks into slabs of concrete; the same slabs encase the target. Geometry is shared, two draw calls + fins.
const RND={s:1.3,hinge:.50,hz:-.72,fold:-1.42,open:[.03,.15]};let RND_M=null;
function rndInit(){if(RND_M)return RND_M;const s=atob(SHELL_D.d),z=new Uint8Array(s.length),keep=MECH_U;for(let i=0;i<s.length;i++)z[i]=s.charCodeAt(i);SHELL_D.d='';
  MECH_U=SH_INFL(z,new Uint8Array(SHELL_D.n));for(const k in SHELL_T){MECH_T[k]=SHELL_T[k];mechGeo(k,false)}MECH_U=keep;
  return RND_M={m:mechMat(0xffffff,0,0xff8a24),p:armorPaint(mixMats().paint)}}
const slabMesh=k=>{const M=rndInit(),m=new THREE.Group();mechMesh('m_r'+k%3,false,M.m,m);const o=m.children[0];m.remove(o);return o};
function roundMesh(){const M=rndInit(),g=new THREE.Group(),r=new THREE.Group();g.add(r);mechMesh('m_rb',false,M.m,r);mechMesh('am_rb',false,M.p,r);
  const fins=[0,1,2,3].map(i=>{const a=PI/4+i*PI/2,h=new THREE.Group(),f=new THREE.Group();h.rotation.z=a-PI/2;f.position.set(0,RND.hinge,RND.hz);h.add(f);r.add(h);mechMesh('m_rf',false,M.m,f);mechMesh('am_rf',false,M.p,f);return f});
  g.userData.r=r;g.userData.fins=fins;return g}
const _rnZ=new V3(0,0,1),_rnD=new V3();
function roundPose(b,dt){const o=ss(RND.open[0],RND.open[1],b.age),U=b.m.userData;b.m.quaternion.setFromUnitVectors(_rnZ,_rnD.copy(b.v).normalize());b.m.scale.setScalar(b.sc*(.36+.64*o));
  for(const f of U.fins)f.rotation.x=RND.fold*(1-o);U.r.rotation.z+=dt*5*o}
function roundTrail(b){const q=b.m.position,k=b.sc*1.35,x=q.x-_rnD.x*k,y=q.y-_rnD.y*k,z=q.z-_rnD.z*k;fireFx(x,y,z,1.5,0);if(Math.random()<.6)exSprite(x,y,z,-_rnD.x*3+(Math.random()-.5),.4,-_rnD.z*3+(Math.random()-.5),.9,.5,true)}
// the shot: flame out of the muzzle and to both sides of its brake, smoke, sparks along the bore
function roundMuzzle(F,m,v){const d=_rnD.copy(v).normalize(),s=F.H.HSC;for(let k=0;k<4;k++)fireFx(m.x+d.x*k*.55,m.y+d.y*k*.55,m.z+d.z*k*.55,3.4-k*.5,0);
  for(const q of[1,-1]){fireFx(m.x+d.z*q*.7*s,m.y,m.z-d.x*q*.7*s,1.9,0);for(let k=0;k<2;k++)exSprite(m.x+d.z*q*.5,m.y,m.z-d.x*q*.5,d.z*q*(5+3*k)+d.x*2,.6,-d.x*q*(5+3*k)+d.z*2,1.5,.8+.2*k,true)}
  exSprite(m.x,m.y,m.z,d.x*6,1,d.z*6,1.9,.9,true);sparks2(m.x,m.y,m.z,d.x,d.y,d.z,22,20,.3)}
function throwSlab(x,y,z,sc,v,t){const c=slabMesh(Math.random()*3|0);c.scale.setScalar(sc);c.position.set(x,y,z);c.rotation.set(Math.random()*6,Math.random()*6,0);scene.add(c);shards.push({m:c,v,w:new V3(Math.random()*10,Math.random()*10,0),t})}
// the cannon runs back along its bed with every shot and returns: all three pieces of the barrel by the same amount
const CNR={back:.1,out:.05,hold:.1,home:.55};
function canRecoil(F){const C=F.H.CHUTE,P=F.P,t=P.state==='ult'&&P.shots?P.st-.7:-1,d=t<0?0:ss(0,CNR.out,t)*(1-ss(CNR.hold,CNR.home,t))*CNR.back;for(const p of[C.p,...(C.x||[])]){if(!p.cz)p.cz=p.pR.z;p.pR.z=p.cz-d}}
