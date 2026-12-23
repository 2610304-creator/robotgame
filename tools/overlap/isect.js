// robot mode: every mech mesh against every other visible mesh of the robot: node isect.js file out.json types...   lists pairs whose triangles cross, with the number of crossing triangles and the deepest reach
const {chromium}=require('playwright'),fs=require('fs');const [,,file,out,...types]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await (await b.newContext({viewport:{width:320,height:180}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const NM=__dirname+'/../pw/node_modules/';await p.route('**/three.min.js',r=>r.fulfill({path:NM+'three/build/three.min.js',contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:NM+'@dimforge/rapier3d-compat/rapier.es.js',contentType:'application/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+file,{timeout:200000});await p.waitForFunction(()=>window.__R&&document.getElementById('ld').classList.contains('hide'),null,{timeout:90000});
const res=await p.evaluate(types=>{const {ALL,pose}=__R();window.requestAnimationFrame=()=>0;const O={};
 for(const k of types){const F=ALL[k],r=F.H.root;for(let q=r;q;q=q.parent)q.visible=true;F.P.t=0;F.t=0;F.P.pos.set(0,0,0);F.P.face=0;F.P.vel.set(0,0,0);for(let i=0;i<40;i++)pose(F,1/60);r.updateMatrixWorld(true);const L=[];const bn=F.H.bn,bones=new Map();
  for(const n in bn){const v=bn[n];if(v&&v.isObject3D)bones.set(v,n);else if(v&&n!=='hands')for(const s of[1,-1])if(v[s]&&v[s].isObject3D)bones.set(v[s],n+(s>0?'R':'L'))}
  r.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;for(let q=o;q&&q!==r.parent;q=q.parent)if(!q.visible)return;if(o.material&&o.material.transparent&&o.material.opacity<.3)return;
   let bone='?',part=-1;for(let q=o;q;q=q.parent){if(bones.has(q)){bone=bones.get(q);break}}(F.H.parts||[]).forEach((p,i)=>{for(let q=o;q;q=q.parent)if(q===p.g)part=i});
   const g=o.geometry,P=g.attributes.position.array,I=g.index?g.index.array:null,mk=g.userData.mech,n=mk?mk[0]:I?I.length:P.length/3,m=o.matrixWorld.elements,T=new Float64Array(n*3);
   for(let i=0;i<n;i++){const v=(I?I[i]:i)*3,x=P[v],y=P[v+1],z=P[v+2];T[i*3]=m[0]*x+m[4]*y+m[8]*z+m[12];T[i*3+1]=m[1]*x+m[5]*y+m[9]*z+m[13];T[i*3+2]=m[2]*x+m[6]*y+m[10]*z+m[14]}
   L.push({n:(part>=0?'part'+part:bone),c:o.material.color?o.material.color.getHexString():'',mech:!!mk||(o.userData.hard&&part<0),t:Array.from(T,v=>+v.toFixed(4))})});O[k]=L;L.push({B:Object.fromEntries([...bones].map(([o,n])=>[n,o.matrixWorld.elements.slice()])),PB:(F.H.parts||[]).map(p=>bones.get(p.bone)||'?'),PM:(F.H.parts||[]).map(p=>new THREE.Matrix4().multiplyMatrices(p.carM,p.g.matrixWorld.clone().invert()).elements.slice())})}
 return O},types);fs.writeFileSync(out,JSON.stringify(res));await b.close()})();
