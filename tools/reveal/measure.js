// usage: node measure.js out.json speed,mixer,g1,...  (game.html beside it = ruin-city.html with window.__ALL/__pose/__app/__R exposed after makeFighter; three r128 and rapier from npm)
// measure reveal curves: for each robot type, grid K and scale level, render bone-ID colours with the shell in grey from 12 views;
// a bone's allowed exposure ramps from ~0 (closed car) to anything (K>=.36); its scale at K is the largest level within that.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const [,,OUT,TYPES]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:300,height:200}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.text().startsWith('#'))console.log(m.text())});
await p.route('**/three.min.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/three/build/three.min.js'),contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:path.join(__dirname,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'),contentType:'application/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+__dirname+'/game.html');await p.waitForFunction(()=>window.__ALL&&__ALL.mixer&&window.__R,null,{timeout:600000});
await p.waitForTimeout(1500);
const res=await p.evaluate((TY)=>{__R.MAPO.open=true;const R=__R.renderer,S=128,rt=new THREE.WebGLRenderTarget(S,S),buf=new Uint8Array(S*S*4);
 const G=[.012,.03,.05,.07,.09,.12,.15,.19,.24,.3,.36,.42],LV=[1,.85,.7,.55,.42,.3,.2,.12,.06,.02];const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const allow=K=>.015+.985*ss(.05,.36,K);
 const out={};
 for(const ty of TY){const F=__ALL[ty],P=F.P,H=F.H,root=H.root,par=root.parent,vis0=root.visible;root.visible=true;const sc=new THREE.Scene();sc.add(root);
  const keys=[...new Set(H.REV.map(e=>e.k))],kid=new Map(keys.map((k,i)=>[k,i+1]));
  const matB=keys.map((k,i)=>new THREE.MeshBasicMaterial({color:new THREE.Color(((i+1)*9)/255,0,1),side:THREE.DoubleSide,toneMapped:false,fog:false}));
  const grey=new THREE.MeshBasicMaterial({color:0x00ff00,side:THREE.DoubleSide,toneMapped:false,fog:false}),blk=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide,colorWrite:false});
  const own=new Map();for(const e of H.REV)e.o.traverse(m=>{if(m.isMesh)own.set(m,e.k)});
  const saved=[];root.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints){saved.push([o,o.material]);if(own.has(o))o.material=matB[kid.get(own.get(o))-1];else{let q=o,inRig=false;while(q){if(q===H.rig){inRig=true;break}q=q.parent}o.material=inRig?blk:grey}}});
  const views=[];for(const el of[.12,.55,-.15])for(let a=0;a<4;a++)views.push([a*Math.PI/2+Math.PI/4,el]);for(const a of[0,Math.PI/2,Math.PI,-Math.PI/2])views.push([a,.25]);
  const cam=new THREE.PerspectiveCamera(40,1,.1,300);
  const setK=k=>{P.mode='car';P.state='move';for(let i=0;i<25;i++){P.K=k;__pose(F,.02);P.K=k;__app(F,.02)}P.K=k;__app(F,0);root.updateMatrixWorld(true)};
  // camera framing from the closed car
  H.REVC={};setK(0.012);const bb=new THREE.Box3();root.traverse(o=>{if(o.isMesh&&saved.find(s=>s[0]===o)&&!own.has(o)){}});bb.setFromObject(root);const c=bb.getCenter(new THREE.Vector3()),r=bb.getSize(new THREE.Vector3()).length()*.6;
  const count=(shell)=>{const n=new Float64Array(keys.length+1);for(const [az,el] of views){cam.position.set(c.x+Math.sin(az)*Math.cos(el)*r*2.4,c.y+Math.sin(el)*r*2.4,c.z+Math.cos(az)*Math.cos(el)*r*2.4);cam.lookAt(c);
     R.setRenderTarget(rt);R.setClearColor(0x000000,1);R.clear();R.render(sc,cam);R.readRenderTargetPixels(rt,0,0,S,S,buf);
     for(let i=0;i<buf.length;i+=4)if(buf[i+2]>200&&buf[i+1]<40){const id=Math.round(buf[i]/9);if(id>0&&id<=keys.length)n[id]++}}return n};

  const shellM=[];root.traverse(o=>{if(o.material===grey)shellM.push(o)});
  const cur={};const allowed={};for(const k of keys)allowed[k]=[];
  for(const K of G){// area of each bone with no shell (full scale) at this K
   for(const k of keys)cur[k]=1;H.REVC={};for(const k of keys)H.REVC[k]=G.map(()=>1);setK(K);
   for(const o of shellM)o.visible=false;const A=count();for(const o of shellM)o.visible=true;
   const done={};
   for(const L of LV){H.REVC={};for(const k of keys){const v=done[k]!==undefined?done[k]:L;H.REVC[k]=G.map(()=>v)}
    for(const e of H.REV){e.cur=1;if(e.b0){e.o.position.copy(e.b0.p);e.o.scale.copy(e.b0.s);e.b0=null}}
    setK(K);const n=count();
    for(const k of keys){if(done[k]!==undefined)continue;const i=kid.get(k);if(n[i]<=Math.max(3,allow(K)*A[i])||L===LV[LV.length-1])done[k]=L}}
   if(K===G[0])console.log('# A '+JSON.stringify(Array.from(A))+' n1 '+JSON.stringify(Array.from(count())));for(const k of keys)allowed[k].push(done[k]);
   console.log('# '+ty+' K='+K+' '+keys.filter(k=>done[k]<1).map(k=>k+':'+done[k]).join(' '))}
  // non-decreasing curve under the allowed levels, full size at the last grid point
  const C={};for(const k of keys){const a=allowed[k].slice();a[a.length-1]=1;for(let i=a.length-2;i>=0;i--)a[i]=Math.min(a[i],a[i+1]);if(a.some(v=>v<1))C[k]=a}
  out[ty]=C;
  for(const e of H.REV){if(e.b0){e.o.position.copy(e.b0.p);e.o.scale.copy(e.b0.s);e.b0=null}e.cur=1}delete H.REVC;
  for(const [o,m] of saved)o.material=m;root.visible=vis0;par&&par.add(root)}
 return out},TYPES.split(','));
fs.writeFileSync(OUT,JSON.stringify(res));await b.close()})();
