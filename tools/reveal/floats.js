// floating / underground parts during the transform: per K, each visible part's world box vs every other piece (other parts, robot body)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const [,,OUT,TYPES,STEP]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/three.min.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/three/build/three.min.js'),contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'),contentType:'application/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+__dirname+'/'+(process.env.G||'game.html'));await p.waitForFunction(()=>window.__ALL&&__ALL.mixer,null,{timeout:600000});
const r=await p.evaluate(([TY,ST])=>{const out={};const v=new THREE.Vector3();
 for(const ty of TY){const F=__ALL[ty],P=F.P,H=F.H,root=H.root;const vis0=root.visible;root.visible=true;
  const names=ty==='mixer'?__PN.mix:__PN.car;const pn=i=>{const q=H.parts[i];return q.name||names[i]||('p'+i)};
  const bone=new Map();H.POSB.forEach(b=>{for(const [n,x] of Object.entries(H.bn)){if(x===b)bone.set(b,n);else if(x&&x[1]===b)bone.set(b,n+'R');else if(x&&x[-1]===b)bone.set(b,n+'L')}});
  const rows=[];
  for(let K=0;K<=1.0001;K+=ST){const k=Math.min(1,K);P.mode=k>=1?'robot':'car';for(let i=0;i<3;i++){P.K=k;__pose(F,.02);P.K=k;__app(F,.02)}try{__R.MED.tick()}catch(e){}root.updateMatrixWorld(true);
   // objects: each part group, each body bone's own meshes
   const obj=[];const g0=P.pos.y;
   const boxOf=(rootObj,stop)=>{const bb=new THREE.Box3();let any=false;rootObj.traverse(x=>{if(!x.isMesh)return;if(stop&&x!==rootObj&&stop(x))return;let q=x;while(q){if(!q.visible)return;q=q.parent}
     const pa=x.geometry.attributes.position;for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(x.matrixWorld);bb.expandByPoint(v);any=true}});return any?bb:null};
   H.parts.forEach((q,i)=>{if(!q.g.visible)return;const bb=boxOf(q.g);if(bb)obj.push({n:pn(i),bb,part:1})});
   if(H.rig.visible)for(const b of H.POSB){const bb=new THREE.Box3();let any=false;for(const c of b.children){if(H.POSB.includes(c))continue;c.traverse(x=>{if(!x.isMesh)return;let q=x;while(q){if(!q.visible)return;q=q.parent}const pa=x.geometry.attributes.position;for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(x.matrixWorld);bb.expandByPoint(v);any=true}})}if(any)obj.push({n:'B_'+bone.get(b),bb})}
   // ground counts as support (touching ground is not floating)
   const gb=new THREE.Box3(new THREE.Vector3(-1e4,g0-50,-1e4),new THREE.Vector3(1e4,g0+.02,1e4));
   for(const o of obj){if(!o.part)continue;const e=o.bb.clone().expandByScalar(.03);let near=1e9;if(e.intersectsBox(gb))near=0;
    for(const q of obj){if(q===o)continue;if(e.intersectsBox(q.bb)){near=0;break}const d=o.bb.distanceToPoint(q.bb.getCenter(v))}
    if(near>0){// gap to nearest box
     let gmin=1e9;for(const q of obj){if(q===o)continue;const a=o.bb,c=q.bb;const dx=Math.max(0,a.min.x-c.max.x,c.min.x-a.max.x),dy=Math.max(0,a.min.y-c.max.y,c.min.y-a.max.y),dz=Math.max(0,a.min.z-c.max.z,c.min.z-a.max.z);gmin=Math.min(gmin,Math.hypot(dx,dy,dz))}
     rows.push(['float',+k.toFixed(3),o.n,+gmin.toFixed(3)])}
    if(o.bb.min.y<g0-.15)rows.push(['under',+k.toFixed(3),o.n,+(o.bb.min.y-g0).toFixed(3)])}}
  out[ty]=rows;root.visible=vis0}return out},[TYPES.split(','),+STEP||.02]);
fs.writeFileSync(OUT,JSON.stringify(r));await b.close()})();
