// ---------- dismemberment: whole arms (now and then) and whole legs (hardly ever, one at most) come off at the shoulder and the hip ----------
const LIMB_P={arm:.3,leg:.04};// chance for a blow that could cut
const LIMBS=[['arm',1],['arm',-1],['leg',1],['leg',-1]],_lv=new V3(),_lv2=new V3(),_lI=new THREE.Matrix4(),_lMx=new THREE.Matrix4();
function limbBone(T,k,s){const b=T.H.bn;return k==='arm'?b.sh[s]:b.th[s]}
function limbState(T){return T.H.LB||(T.H.LB={arm1:{d:0,cut:0},'arm-1':{d:0,cut:0},leg1:{d:0,cut:0},'leg-1':{d:0,cut:0}})}
function canSever(T){return T&&T.type!=='speed'&&T.P.mode==='robot'&&T.P.K>.9&&T.H.bn&&T.H.bn.el&&T.H.bn.kn}
function nearestLimb(T,hit,o){const LB=limbState(T),sc=T.H.HSC;let best=null,bd=1e9;for(const[k,s] of LIMBS){const L=LB[k+s];if(L.cut||(o.arm&&k!=='arm'))continue;
    const b=k==='arm'?T.H.bn.el[s]:T.H.bn.kn[s];b.getWorldPosition(_lv);const c=(k==='arm'?T.H.bn.hand[s]:T.H.bn.ft[s]);c.getWorldPosition(_lv2);_lv.add(_lv2).multiplyScalar(.5);
    const d=_lv.distanceTo(hit)-(o.low&&k==='leg'?2*sc:0)-(o.arm&&L.d>0?1:0);if(d<bd){bd=d;best=[k,s]}}
  return best&&(bd<3.4*sc||o.force)?best:null}
function limbHit(A,T,hit,dir,amt,o){if(!canSever(T))return;const lm=nearestLimb(T,hit,o);if(!lm)return;const[k,s]=lm,L=limbState(T)[k+s],hx=T.S.hpx||1;if(!balLimb(T)){L.d+=amt<900?amt*(k==='leg'?.5:1):0;return}L.d+=amt*(k==='leg'?.5:1);
  if(k==='leg'&&T.P.legLost)return;if((o.force||o.blade&&L.d>(k==='leg'?300:120)*hx)&&Math.random()<LIMB_P[k])sever(T,k,s,dir,o.blade)}
function sever(T,k,s,dir,clean,dead){const L=limbState(T)[k+s];if(L.cut)return;L.cut=1;const B=limbBone(T,k,s),H=T.H;H.root.updateMatrixWorld(true);
  const G0=new THREE.Group();B.matrixWorld.decompose(G0.position,G0.quaternion,G0.scale);_lI.copy(B.matrixWorld).invert();
  const add=o=>o.traverse(m=>{if(!m.isMesh||!m.visible)return;let v=m;while(v&&v!==o){if(!v.visible)return;v=v.parent}const c=meshCopy(m);_lMx.copy(_lI).multiply(m.matrixWorld);_lMx.decompose(c.position,c.quaternion,c.scale);G0.add(c)});
  add(B);const bones=new Set();B.traverse(o=>bones.add(o));H.SEV=H.SEV||[];
  let hidden=H.parts.filter(p=>!p.lost&&p.g.visible&&((p.rig&&p.rig.bone&&bones.has(p.rig.bone))||(!p.rig&&p.bone&&bones.has(p.bone)))),more=true;
  while(more){more=false;for(const p of H.parts)if(p.rig&&p.rig.part&&hidden.includes(p.rig.part)&&!hidden.includes(p)&&!p.lost&&p.g.visible){hidden.push(p);more=true}}
  for(const p of hidden){add(p.g);p.g.visible=false;p.lost=true;H.SEV.push(p)}
  B.visible=false;H.SEV.push(B);scene.add(G0);stumpAdd(T,B,k);try{stumpDecor(G0,new V3(0,.001,0),k==='leg')}catch(e){}
  const v=new V3(dir.x*(9+Math.random()*6)+(Math.random()-.5)*5,7+Math.random()*7,dir.z*(9+Math.random()*6)+(Math.random()-.5)*5);
  dropPart(G0,v,new V3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14));
  if(k==='leg'){T.P.legLost=(T.P.legLost||0)+1;T.P.legSide=T.P.legSide||s}else T.P.armLost=(T.P.armLost||0)+1;
  _lv.copy(G0.position);burst(_lv.x,_lv.y,_lv.z,40,16,1.6);puff(_lv.x,_lv.y,_lv.z,14,6,1.4);for(let i=0;i<4;i++)fireFx(_lv.x,_lv.y,_lv.z,1.4+Math.random(),2);fxHit(_lv.x,_lv.y,_lv.z,2.2);fxSmoke(_lv.x,_lv.y,_lv.z,1.8,1.6,{v:[0,1.4,0]});fxLight(_lv.x,_lv.y,_lv.z,3.5,.25,34);
  if(!dead)hitstop=Math.max(hitstop,.1);/* the blast of a dead robot does not stop the clock */shake=Math.max(shake,.55);try{clank(clean?900:140,0,.22);clank(clean?1400:90,.05,.2);sfx.crash()}catch(e){}}
// torn stump: ragged collar, sheared piston, bundle of hanging wires; keeps spitting sparks
const WIRE_COL=[0xd92b2b,0xf2c230,0x1d1d20,0x2d6fd6,0x3cae4a],_stV=new V3();let _wireMats=null;
// the torn metal and the wires come from a stock of shapes made and sent to the graphics card at load
const STKIT=[];
function stumpKit(big){const b=big?1:0;if(STKIT[b])return STKIT[b];const sc=big?1.25:1,K=STKIT[b]={sh:[],w:[],cap:cylG(.17*sc,.05,10),rod:cylG(.05*sc,.32*sc,8),slv:cylG(.08*sc,.14*sc,8)};
  for(let i=0;i<12;i++)K.sh.push(new THREE.BoxGeometry(.09*sc,(.12+(i+.5)/12*.22)*sc,.05*sc));
  for(let i=0;i<20;i++){const L=(.15+Math.pow((i+.5)/20,1.5)*.65)*sc,ox=(Math.random()-.5)*.22*sc,oz=(Math.random()-.5)*.22*sc,bend=(Math.random()-.5)*.5,
      pts=[new V3(ox,0,oz),new V3(ox+bend*.3,L*.35,oz+.08),new V3(ox+bend*.7,L*.7,oz-.05),new V3(ox+bend,L,oz+(Math.random()-.5)*.2)];
    K.w.push({g:new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),10,.028*sc,5,false),tip:pts[3]})}
  return K}
function stumpDecor(par,pos,big,dir){const K=stumpKit(big);if(!_wireMats)_wireMats=WIRE_COL.map(c=>std(c,.2,.6));const g=new THREE.Group();g.position.copy(pos);par.add(g);
  const d=dir||pos.clone().normalize(),q=new Q4().setFromUnitVectors(new V3(0,1,0),d);g.quaternion.copy(q);const sc=big?1.25:1;
  // ragged torn collar: jagged shards around the cut
  for(let i=0;i<9;i++){const a=i/9*6.283,m=mk(K.sh[Math.random()*K.sh.length|0],mGun,g,Math.cos(a)*.2*sc,-.02,Math.sin(a)*.2*sc,(Math.random()-.5)*.6,-a,(Math.random()-.5)*.8)}
  mk(K.cap,mDark,g,0,-.04,0);
  // sheared piston rod and its sleeve
  mk(K.rod,mChrome,g,.06*sc,.12*sc,-.04*sc,.3,0,.2);mk(K.slv,mGun,g,.06*sc,0,-.04*sc,.3,0,.2);
  // hanging wires: soft curves out of the stump that droop
  g.userData.wires=[];const nW=Math.random()<.3?0:1+(Math.random()*8|0);let o=Math.random()*K.w.length|0;for(let i=0;i<nW;i++){o=(o+1+(Math.random()*4|0))%K.w.length;const q=K.w[o],w=new THREE.Mesh(q.g,_wireMats[i%_wireMats.length]);w.castShadow=true;g.add(w);
    g.userData.wires.push({w,ph:Math.random()*6,tip:q.tip.clone()})}
  return g}
function stumpAdd(T,B,k){const H=T.H,par=B.parent;if(!par)return;const g=stumpDecor(par,B.position,k==='leg',k==='leg'?new V3(0,-1,0):new V3(Math.sign(B.position.x)*.94,-.34,0));(H.STUMPS=H.STUMPS||[]).push({g,t:0,next:.1})}
function stumpTick(F,dt){const H=F.H;if(!H.STUMPS||!H.STUMPS.length||!H.root.visible)return;
  for(const st of H.STUMPS){st.t+=dt;const g=st.g;for(const w of g.userData.wires){w.ph+=dt*(2+Math.random());w.w.rotation.set(Math.sin(w.ph)*.12,0,Math.cos(w.ph*.8)*.12)}
    st.next-=dt;if(st.next<=0){st.next=.08+Math.random()*(F.P.hp>0?.45:.9);const ws=g.userData.wires,ww=ws.length?ws[Math.random()*ws.length|0]:null;g.updateMatrixWorld(true);if(ww)_stV.copy(ww.tip);else _stV.set((Math.random()-.5)*.2,0,(Math.random()-.5)*.2);g.localToWorld(_stV);
      const big=Math.random()<.18;sparks2(_stV.x,_stV.y,_stV.z,(Math.random()-.5),.2+Math.random()*.5,(Math.random()-.5),big?26:7,big?7:4,1);
      if(big){try{fireFx(_stV.x,_stV.y,_stV.z,.6,1);bnoise(.05,.08,7000,4);tone(1800+Math.random()*900,.04,'square',.02,600)}catch(e){}}}}}
function limbReset(F){if(F.H.STUMPS){for(const st of F.H.STUMPS){if(st.g.parent)st.g.parent.remove(st.g)}F.H.STUMPS=[]}const H=F.H;if(H.SEV)for(const o of H.SEV){if(o.g){o.g.visible=true;o.lost=false}else o.visible=true}H.SEV=[];H.LB=null;F.P.legLost=0;F.P.armLost=0;F.P.legSide=0}
// metal chips torn out of the hull on heavy hits
let _gChip=null;
// parts knocked off a robot (not wheels or cut halves): no physics, they fall, bounce once and shrink away
const DROPS=[];
function dropPart(g,v,w){if(DROPS.length>40){const o=DROPS.shift();scene.remove(o.g)}g.traverse(o=>{if(o.isMesh)o.castShadow=false});DROPS.push({g,v,w,gy:groundAt(g.position.x,g.position.z,g.position.y+1),land:-1,sc:g.scale.clone(),t:0})}
function updDrops(dt){for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i],g=d.g;d.t+=dt;
  if(d.land<0){d.v.y-=26*dt;g.position.addScaledVector(d.v,dt);const a=d.w.length();if(a>.01){_lv.copy(d.w).multiplyScalar(1/a);g.quaternion.premultiply(new Q4().setFromAxisAngle(_lv,a*dt))}
    if(g.position.y<d.gy+.15||d.t>3){g.position.y=Math.max(g.position.y,d.gy+.15);if(d.v.y<-4&&!d.b){d.b=1;d.v.y*=-.3;d.v.x*=.5;d.v.z*=.5;d.w.multiplyScalar(.4)}else d.land=0}}
  else{d.land+=dt;const k=Math.max(0,1-d.land/.7);g.scale.copy(d.sc).multiplyScalar(k);if(d.land>=.7){scene.remove(g);DROPS.splice(i,1)}}}}
// small hull chips: cheap ballistic pieces (no physics bodies) that land, bounce once and shrink away
// hull chips: one pooled instanced mesh (a cheap effect), each chip flies, bounces once and shrinks away
const CHIP_N=160,CHIPS=[],_chM=new THREE.Matrix4(),_chQ=new Q4(),_chS=new V3(),_chE=new THREE.Euler(),_chC=new THREE.Color();let CHIPIM=null,chipI=0;
function chipInit(){if(CHIPIM)return;CHIPIM=new THREE.InstancedMesh(fxdGeo('shard',true),(()=>{const m=std(0xffffff,.7,.45);m.vertexColors=true;m.side=THREE.DoubleSide;return m})(),CHIP_N);CHIPIM.frustumCulled=false;CHIPIM.castShadow=false;
  _chM.makeScale(0,0,0);for(let k=0;k<CHIP_N;k++){CHIPIM.setMatrixAt(k,_chM);CHIPIM.setColorAt(k,_chC.set(0x888888));CHIPS.push({on:0,p:new V3(),v:new V3(),r:new V3(),w:new V3(),sc:new V3(),gy:0,land:-1})}
  CHIPIM.instanceMatrix.needsUpdate=true;if(CHIPIM.instanceColor)CHIPIM.instanceColor.needsUpdate=true;scene.add(CHIPIM)}
function chips(T,x,y,z,dir,n){chipInit();const DM=dmgInit(T),m0=DM.P[0]&&DM.P[0].ms[0]?DM.P[0].ms[0].material:null,col=m0&&m0.color?m0.color:_chC.set(0x888888);
  for(let i=0;i<n;i++){const c=CHIPS[chipI=(chipI+1)%CHIP_N],sz=.12+Math.random()*.22;c.on=1;c.land=-1;c.b=0;c.gy=groundAt(x,z,y+1);
    c.p.set(x+(Math.random()-.5)*.6,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.6);c.v.set(dir.x*(4+Math.random()*7)+(Math.random()-.5)*5,3+Math.random()*6,dir.z*(4+Math.random()*7)+(Math.random()-.5)*5);
    c.r.set(Math.random()*6,Math.random()*6,Math.random()*6);c.w.set((Math.random()-.5)*16,(Math.random()-.5)*16,(Math.random()-.5)*16);c.sc.set(sz*(1+Math.random()*2),sz*(1+Math.random()),sz*(1+Math.random()));
    CHIPIM.setColorAt(chipI,i%3?col:_chC.set(0x4a4f57))}if(CHIPIM.instanceColor)CHIPIM.instanceColor.needsUpdate=true}
function updChips(dt){if(!CHIPIM)return;let any=false;for(let k=0;k<CHIP_N;k++){const c=CHIPS[k];if(!c.on)continue;any=true;let k2=1;
  if(c.land<0){c.v.y-=28*dt;c.p.addScaledVector(c.v,dt);c.r.addScaledVector(c.w,dt);if(c.p.y<c.gy+.04){c.p.y=c.gy+.04;if(c.v.y<-4&&!c.b){c.b=1;c.v.y*=-.3;c.v.x*=.5;c.v.z*=.5;c.w.multiplyScalar(.4)}else c.land=0}}
  else{c.land+=dt;k2=Math.max(0,1-c.land/.6);if(c.land>=.6)c.on=0}
  _chQ.setFromEuler(_chE.set(c.r.x,c.r.y,c.r.z));_chS.copy(c.sc).multiplyScalar(c.on?k2:0);_chM.compose(c.p,_chQ,_chS);CHIPIM.setMatrixAt(k,_chM)}
  if(any)CHIPIM.instanceMatrix.needsUpdate=true}
