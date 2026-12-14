// ---------- built-in model shape: piece edits fixed into the game (car-panel hides are robot-mode only) ----------
const MED=(()=>{
 const D2R=PI/180;
 try{localStorage.removeItem('ruinModelEdit');localStorage.removeItem('ruinModelBake')}catch(e){}
 function bones(H){if(H._edB)return H._edB;const k2o={},o2k=new Map();
  for(const [k,v] of Object.entries(H.bn)){if(!v)continue;if(v.isObject3D){k2o[k]=v;o2k.set(v,k)}else for(const s of[1,-1])if(v[s]&&v[s].isObject3D){k2o[k+s]=v[s];o2k.set(v[s],k+s)}}
  const pg=new Map();H.parts.forEach((p,i)=>{if(p.g)pg.set(p.g,i)});return H._edB={k2o,o2k,pg}}
 function resolve(H,id){const B=bones(H);let base;const m=/^P(\d+)$/.exec(id);if(m){const p=H.parts[+m[1]];return p?{part:p}:null}
  const [a,pth]=id.split(':');if(a[0]==='P'){const p=H.parts[+a.slice(1)];base=p&&p.g}else base=B.k2o[a];if(!base)return null;
  let o=base;if(pth)for(const n of pth.split('/')){o=o.children[+n];if(!o)return null}return{obj:o}}
 const mats=o=>Array.isArray(o.material)?o.material:[o.material];
 function apply(H,id,r){const t=resolve(H,id);if(!t)return;r=r||{};
  const dp=r.p||[0,0,0],dr=r.r||[0,0,0],ds=r.s||[1,1,1],dq=new Q4().setFromEuler(new THREE.Euler(dr[0]*D2R,dr[1]*D2R,dr[2]*D2R));
  if(t.part){const p=t.part,b=p._ed0||(p._ed0={p:p.pR.clone(),q:p.qR.clone(),s:p.sR.clone()});
   p.pR.copy(b.p).add(new V3(...dp));p.qR.copy(b.q).multiply(dq);p.sR.copy(b.s).multiply(new V3(...ds));return}
  const o=t.obj,u=o.userData,b=u.ed0||(u.ed0={p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible});
  if(r.p||r.r||r.s||u.edT){u.edT=1;o.position.copy(b.p).add(new V3(...dp));o.quaternion.copy(b.q).multiply(dq);o.scale.copy(b.s).multiply(new V3(...ds))}
  if(o.isMesh){if(r.c){if(!u.edM){u.edM=o.material;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()}for(const m of mats(o))if(m.color)m.color.set(r.c)}
   else if(u.edM){o.material=u.edM;delete u.edM}}
  const hid=r.h!==undefined?!!r.h:!!u.h0;
  if(id[0]==='P'){const L=H._edRH||(H._edRH=new Set());if(hid){L.add(o);u.edP=H.parts[+id.slice(1).split(':')[0]]}else L.delete(o);o.visible=b.v}else o.visible=hid?false:b.v}
 const BAKE={"speed":{"P7":{"p":[-1.804402088928498,0.31550729400942124,-0.015114665901853286]},"P17":{"p":[1.804402088928498,0.31550729400942124,-0.015114665901853286]},"P2":{"p":[-0.012364454995197782,0.3207889198614289,0.442],"s":[1.12,1,0.85]},"P11:3":{"h":1},"P21:3":{"h":1},"P11:2":{"h":1},"P21:2":{"h":1},"P21:1":{"h":1},"P11:1":{"h":1},"P21:0":{"h":1},"P11:0":{"h":1},"P3":{"r":[157,0,0],"p":[0.010984409949371887,0.4238391938318786,0.29],"s":[1,0.35,1]},"P3:2":{"h":1},"P3:0":{"h":1},"P3:1":{"h":1},"P3:3":{"h":1},"P3:4":{"h":1},"P11:4":{"h":1},"P11:5":{"h":1},"P21:4":{"h":1},"P21:5":{"h":1},"P4:0":{"h":1},"P4:2":{"h":1},"P4:1":{"h":1},"P4:3":{"h":1},"P4:7":{"h":1},"P4:8":{"h":1},"P4:11":{"h":1},"P4:12":{"h":1},"P4:5":{"h":1},"P4:6":{"h":1},"P4:10":{"h":1},"P23":{"p":[0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P13":{"p":[-0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P20":{"p":[0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P10":{"p":[-0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P4:4":{"h":1},"P4:9":{"h":1}}};
 for(const [t,E] of Object.entries(BAKE)){const F=ALL[t];if(!F)continue;const H=F.H;
  for(const [id,r] of Object.entries(E))try{apply(H,id,r);const x=resolve(H,id);
   if(x.part){const p=x.part;p._ed0={p:p.pR.clone(),q:p.qR.clone(),s:p.sR.clone()}}
   else{const o=x.obj,u=o.userData;u.ed0.p.copy(o.position);u.ed0.q.copy(o.quaternion);u.ed0.s.copy(o.scale);delete u.edT;if(r.h)u.h0=1}}catch(e){}}
 const _rhF=Object.values(ALL);
 return{tick(){for(const F of _rhF){if(F.H.type==='speed'||F.H.parts&&F.H.parts.length>=25){scrapRobot(F.H);const mx=F.S&&F.S.hp||100,w=Math.max(0,Math.min(1,1-F.P.hp/mx)),u=F.H._scrapU;u.value+=(w-u.value)*.08}const R=F.H.root.userData.rob;if(R)for(const o of R){const k=o.userData.kin;if(k){const f=ss(k[0],k[1],F.P.K),s0=o.userData.s0||(o.userData.s0=o.scale.clone());o.visible=f>.002;o.scale.copy(s0).multiplyScalar(Math.max(f,.001))}else o.visible=F.P.K>=.5}const C0=F.H.root.userData.carOnly;if(C0)for(const o of C0)o.visible=F.P.K<.5;}for(const F of _rhF){const L=F.H._edRH;if(L&&L.size){const v=F.P.K<.5;for(const o of L){const p=o.userData.edP,u=o.userData;if(!p||!u.ed0){o.visible=v;continue}const f=p.hideW?1-ss(p.hideW[0],p.hideW[1],F.P.K):1-ss(p.w0+(p.w1-p.w0)*.35,p.w1,F.P.K);o.visible=f>.002;o.scale.copy(u.ed0.s).multiplyScalar(Math.max(f,.001))}}}}}})();
