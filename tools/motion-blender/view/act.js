// filmstrips of moves driven through the real update(): node act.js page out type "name:yaw:script,..." N  (script name from the table) W,H cell
const {chromium}=require('playwright'),fs=require('fs');const [,,file,out,type,views,N0]=process.argv;const W=+(process.env.W||300),H=+(process.env.H||420),N=+(N0||8);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const p=await (await b.newContext({viewport:{width:240,height:130},hasTouch:true})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const NM=__dirname+'/../pw/node_modules/';await p.route('**/three.min.js',r=>r.fulfill({path:NM+'three/build/three.min.js',contentType:'application/javascript'}));
await p.route('**/rapier.es.js',r=>r.fulfill({path:NM+'@dimforge/rapier3d-compat/rapier.es.js',contentType:'application/javascript'}));await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file://'+file,{timeout:100000});await p.waitForFunction(()=>window.__R&&document.getElementById('ld').classList.contains('hide'),null,{timeout:90000});
await p.evaluate(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.resolve();document.querySelector('[data-play=fight]').click();document.getElementById('battleStart').click()});
await p.waitForFunction(()=>document.getElementById('start').classList.contains('hide')&&document.getElementById('ld').classList.contains('hide'),null,{timeout:80000});await p.waitForTimeout(1500);
const r=await p.evaluate(async([type,views,W,H,N])=>{const {ALL,scene,renderer:R,pose,applyHero}=__R(),T=THREE,w=__W();window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));
 const F=ALL[type],P=F.P,root=F.H.root,S=F.S,base=w.FIGHTERS[0].P.pos.clone(),txt=[];for(const q in ALL)ALL[q].H.root.visible=false;scene.add(root);root.visible=true;for(const o of F.H.MCH)o.userData.far=0;for(const o of F.H.DET1)o.visible=true;for(const o of F.H.DET2)o.visible=true;
 // the movement code of the game, reduced to what it does to a free robot: speed follows the wish at 11/s, facing at 12/s, gravity
 const cv=document.createElement('canvas');cv.width=W*N;cv.height=H*views.length;const cx=cv.getContext('2d');R.setPixelRatio(1);R.setSize(W,H,false);const DT=1/60;
 const SC={start:[t=>[1,0],.0,.5],stop:[t=>t<1?[1,0]:[0,0],1,.75],walkstop:[t=>t<1?[.4,0]:[0,0],1,.75],turn:[t=>t<1?[1,0]:[1,1.57],.95,.6],uturn:[t=>t<1?[1,0]:[1,3.1],.95,.7],curve:[t=>[1,t*1.6],1,.6],jump:[t=>[0,0,t>.2&&t<.23],.18,1.35],leap:[t=>[1,0,t>1&&t<1.03],.98,1.25],back:[t=>[-1,0],1,.5]};
 let vi=0;for(const [name,yaw,t0,t1] of views){const [f,a0,ln]=SC[name],A=isNaN(t0)?a0:t0,L=isNaN(t1)?ln:t1;P.pos.copy(base);P.vel.set(0,0,0);P.vy=0;P.face=Math.PI*.25;P.K=1;P.mode='robot';P.state='move';P.hp=100;P.st=0;P.landT=0;P.cyc=0;P.wasAir=false;F.lean=null;F.stopT=-1;const f0=P.face;F.back=false;
  for(let i=0;i<30;i++){F.inp.mag=0;pose(F,DT);applyHero(F,DT)}let k=0;const mx=[0,0];const pts=[];
  for(let i=0;i<400&&k<N;i++){const t=i*DT,q=f(t),bk=q[0]<0,mag=Math.abs(q[0]),dir=f0+q[1];F.inp.mag=mag;F.back=bk;const ts=mag<.05?0:bk?S.walk*.8:mag>.82?S.run:S.walk*mag/.82,e=1-Math.exp(-11*DT),dx=Math.sin(dir)*(bk?-1:1)*ts,dz=Math.cos(dir)*(bk?-1:1)*ts;P.vel.x+=(dx-P.vel.x)*e;P.vel.z+=(dz-P.vel.z)*e;
   let da=dir-P.face;da=Math.atan2(Math.sin(da),Math.cos(da));P.face+=da*(1-Math.exp(-12*DT));if(q[2]&&P.pos.y<=base.y)P.vy=S.jump;P.vy-=70*DT;P.pos.y+=P.vy*DT;P.pos.x+=P.vel.x*DT;P.pos.z+=P.vel.z*DT;if(P.pos.y<=base.y){P.pos.y=base.y;P.vy=0;P.wasAir=false}else P.wasAir=true;
   pose(F,DT);applyHero(F,DT);if(F.lean){if(Math.abs(F.lean.p)>Math.abs(mx[0]))mx[0]=F.lean.p;if(Math.abs(F.lean.r)>Math.abs(mx[1]))mx[1]=F.lean.r}
   if(t>=A+L*k/(N-1)-1e-6){root.updateMatrixWorld(true);const sc=root.scale.x,D=sc*(type==='mixer'?3.9:3.3)/Math.tan(11*Math.PI/180),az=f0+yaw*Math.PI/180,cam=new T.PerspectiveCamera(22,W/H,.1,1150),cy=base.y+(P.pos.y-base.y)*.75+sc*(type==='mixer'?3.4:2.65);cam.position.set(P.pos.x+Math.sin(az)*D,cy+D*.06,P.pos.z+Math.cos(az)*D);cam.lookAt(P.pos.x,cy,P.pos.z);
     const sun=scene.children.find(o=>o.isDirectionalLight);if(sun){const d=sun.position.clone().sub(sun.target.position);sun.target.position.copy(P.pos);sun.position.copy(P.pos).add(d);sun.target.updateMatrixWorld();sun.updateMatrixWorld()}
     R.shadowMap.needsUpdate=true;R.setRenderTarget(null);R.render(scene,cam);cx.drawImage(R.domElement,W*k,H*vi);k++}}
  txt.push(name+' '+type+' lean max pitch '+mx[0].toFixed(2)+' roll '+mx[1].toFixed(2));vi++}
 return {d:cv.toDataURL('image/jpeg',.9),txt}},[type,views.split(',').map(s=>{const v=s.split(':');return[v[0],+(v[1]||90),parseFloat(v[2]),parseFloat(v[3])]}),W,H,N]);
console.log(r.txt.join('\n'));fs.writeFileSync(out,Buffer.from(r.d.split(',')[1],'base64'));await b.close()})();
