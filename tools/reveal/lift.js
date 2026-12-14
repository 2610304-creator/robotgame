// measure LIFT: lowest visible mesh point vs the standing robot's, K=.52..1 step .02, lift disabled
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const [,,OUT,TYPES]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await b.newPage();
await p.route('**/three.min.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/three/build/three.min.js'),contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'),contentType:'application/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+__dirname+'/'+(process.env.G||'game.html'));await p.waitForFunction(()=>window.__ALL&&__ALL.mixer,null,{timeout:600000});
const r=await p.evaluate(([TY,NOL])=>{const out={};const v=new THREE.Vector3();for(const ty of TY){const F=__ALL[ty],P=F.P,H=F.H,root=H.root;const vis0=root.visible;root.visible=true;H.NOLIFT=NOL;
 const low=k=>{P.mode=k>=1?'robot':'car';for(let i=0;i<3;i++){P.K=k;__pose(F,.02);P.K=k;__app(F,.02)}root.updateMatrixWorld(true);let m=1e9;
  const legs=new Set();for(const k of['th','kn','ft'])for(const s of[1,-1])legs.add(H.bn[k][s]);const legP=new Set(H.parts.filter(q=>legs.has(q.bone)||(q.rig&&legs.has(q.rig.bone))).map(q=>q.g));
  root.traverse(x=>{if(!x.isMesh)return;let q=x,ok=false;while(q){if(!q.visible)return;if(q===H.rig||legP.has(q))ok=true;q=q.parent}if(!ok)return;const pa=x.geometry.attributes.position;for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(x.matrixWorld);if(v.y<m)m=v.y}});return m-P.pos.y};
 const L=[];for(let j=0;j<=24;j++)L.push(low(.52+j*.02));const g=low(1);out[ty]={L,g};H.NOLIFT=false;root.visible=vis0}return out},[TYPES.split(','),!process.env.KEEP]);
fs.writeFileSync(OUT,JSON.stringify(r));for(const t in r)console.log(t,r[t].g.toFixed(3),r[t].L.map(x=>x.toFixed(2)).join(' '));await b.close()})();
