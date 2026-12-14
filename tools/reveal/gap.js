// exact-ish gap: min distance from a part's vertices to any other visible vertex (spatial hash), per K
const {chromium}=require('playwright');const path=require('path');const [,,TY,PART,KS]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await b.newPage();
await p.route('**/three.min.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/three/build/three.min.js'),contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'),contentType:'application/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+__dirname+'/game.html');await p.waitForFunction(()=>window.__ALL&&__ALL.mixer,null,{timeout:600000});
console.log(await p.evaluate(([ty,pn,KS])=>{const F=__ALL[ty],P=F.P,H=F.H,root=H.root;root.visible=true;const names=ty==='mixer'?__PN.mix:__PN.car;const idx=H.parts.findIndex((q,i)=>(q.name||names[i])===pn),me=H.parts[idx].g;const o=[];const v=new THREE.Vector3();
 for(const k of KS){P.mode=k>=1?'robot':'car';for(let i=0;i<3;i++){P.K=k;__pose(F,.02);P.K=k;__app(F,.02)}__R.MED.tick();root.updateMatrixWorld(true);
  const C=.08,hash=new Map(),mine=[];
  root.traverse(x=>{if(!x.isMesh)return;let q=x,own=false;while(q){if(!q.visible)return;if(q===me)own=true;q=q.parent}const pa=x.geometry.attributes.position;
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(x.matrixWorld);if(own)mine.push(v.clone());else{const key=Math.floor(v.x/C)+','+Math.floor(v.y/C)+','+Math.floor(v.z/C);let a=hash.get(key);if(!a)hash.set(key,a=[]);a.push(v.clone())}}});
  let best=1e9;for(const m of mine){const cx=Math.floor(m.x/C),cy=Math.floor(m.y/C),cz=Math.floor(m.z/C);for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){const a=hash.get((cx+dx)+','+(cy+dy)+','+(cz+dz));if(a)for(const w of a){const d=m.distanceTo(w);if(d<best)best=d}}}
  o.push('K='+k+' verts '+mine.length+' gap '+(best>1e8?'>0.16':best.toFixed(3)))}return o.join('\n')},[TY,PART,KS.split(',').map(Number)]));await b.close()})();
