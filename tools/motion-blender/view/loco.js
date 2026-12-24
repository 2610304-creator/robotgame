// filmstrip + numbers of the movement clips in the game. node loco.js page out type "name:speedexpr:yaw,..." N ; W,H cell size
const {chromium}=require('playwright'),fs=require('fs');const [,,file,out,type,views,N0]=process.argv;const W=+(process.env.W||300),H=+(process.env.H||420),N=+(N0||8);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await (await b.newContext({viewport:{width:240,height:130},hasTouch:true})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const NM=__dirname+'/../pw/node_modules/';await p.route('**/three.min.js',r=>r.fulfill({path:NM+'three/build/three.min.js',contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:NM+'@dimforge/rapier3d-compat/rapier.es.js',contentType:'application/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+file,{timeout:100000});await p.waitForFunction(()=>window.__R&&document.getElementById('ld').classList.contains('hide'),null,{timeout:90000});
await p.evaluate(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.resolve();document.querySelector('[data-play=fight]').click();document.getElementById('battleStart').click()});
await p.waitForFunction(()=>document.getElementById('start').classList.contains('hide')&&document.getElementById('ld').classList.contains('hide'),null,{timeout:80000});await p.waitForTimeout(1500);
const r=await p.evaluate(async([type,views,W,H,N])=>{const {ALL,scene,renderer:R,pose,applyHero}=__R(),T=THREE,w=__W();window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));
 const F=ALL[type],P=F.P,root=F.H.root,S=F.S,base=w.FIGHTERS[0].P.pos.clone(),rows=[],txt=[];for(const q in ALL)ALL[q].H.root.visible=false;scene.add(root);root.visible=true;for(const o of F.H.MCH)o.userData.far=0;for(const o of F.H.DET1)o.visible=true;for(const o of F.H.DET2)o.visible=true;F.H.LOD=0;w.G.free=true;
 const cv=document.createElement('canvas');cv.width=W*N;cv.height=H*views.length;const cx=cv.getContext('2d');
 R.setPixelRatio(1);R.setSize(W,H,false);let vi=0;
 for(const [name,sp,yaw] of views){const v=new Function('S','return '+sp)(S);P.pos.copy(base);P.face=Math.PI*.25;P.K=1;P.mode='robot';P.state='move';P.hp=100;P.st=0;P.landT=0;P.cyc=0;const f=[Math.sin(P.face),Math.cos(P.face)];P.vel.set(f[0]*v*(/^back/.test(name)?-1:1),0,f[1]*v*(/^back/.test(name)?-1:1));
  const step=()=>{F.inp.mag=1;F.back=/^back/.test(name);P.pos.x+=P.vel.x/60;P.pos.z+=P.vel.z/60;pose(F,1/60);applyHero(F,1/60)};for(let i=0;i<90;i++)step();
  // to the start of a cycle, then one cycle in N pictures; every frame measured
  let g=0;while(P.cyc>.02&&g++<200)step();const c0=P.cyc;let last=c0,done=0,k=0,M=[],fr=0;const sc=root.scale.x;
  while(k<N&&fr<400){const c=done+P.cyc;if(c>=k/N){
     root.updateMatrixWorld(true);const D=sc*(type==="mixer"?3.9:3.1)/Math.tan(11*Math.PI/180),az=P.face+yaw*Math.PI/180,cam=new T.PerspectiveCamera(22,W/H,.1,1150),cy=base.y+sc*(type==="mixer"?3.4:2.65);cam.position.set(P.pos.x+Math.sin(az)*D,cy+D*.06,P.pos.z+Math.cos(az)*D);cam.lookAt(P.pos.x,cy,P.pos.z);
     const sun=scene.children.find(o=>o.isDirectionalLight);if(sun){const d=sun.position.clone().sub(sun.target.position);sun.target.position.copy(P.pos);sun.position.copy(P.pos).add(d);sun.target.updateMatrixWorld();sun.updateMatrixWorld()}
     R.shadowMap.needsUpdate=true;R.setRenderTarget(null);R.render(scene,cam);cx.drawImage(R.domElement,W*k,H*vi);k++}
   const a=P.cyc;step();if(P.cyc<a)done++;fr++;
   const q=F.H.bn,h=new T.Vector3().setFromMatrixPosition(q.hips.matrixWorld),l=new T.Vector3().setFromMatrixPosition(q.ft[1].matrixWorld),r2=new T.Vector3().setFromMatrixPosition(q.ft[-1].matrixWorld);M.push([h.y-P.pos.y,l,r2])}
  let sk=0,sn=0;const mn=Math.min(...M.flatMap(m=>[m[1].y,m[2].y]));for(let i=1;i<M.length;i++)for(const s of[1,2]){const a=M[i-1][s],b=M[i][s];if(a.y-mn<.03*sc&&b.y-mn<.03*sc){sk+=Math.hypot(a.x-b.x,a.z-b.z);sn++}}
  const ys=M.map(m=>m[0]);txt.push([name,type,'v',v.toFixed(1),'scale',sc.toFixed(2),'cycle',(fr/60).toFixed(2)+'s','hip',(Math.min(...ys)/sc).toFixed(2)+'..'+(Math.max(...ys)/sc).toFixed(2),'foot slide while flat',(sk/Math.max(1,sn)*60).toFixed(2)+' m/s ('+sn+'/'+2*M.length+')'].join(' '));vi++}
 return {d:cv.toDataURL('image/jpeg',.9),txt}},[type,views.split(',').map(s=>{const v=s.split(':');return[v[0],v[1],+v[2]]}),W,H,N]);
console.log(r.txt.join('\n'));fs.writeFileSync(out,Buffer.from(r.d.split(',')[1],'base64'));await b.close()})();
