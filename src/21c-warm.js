for(const k in ALL)yieldInit(ALL[k].H);// the layouts are final: moving panels (19a)
// ---------- loading: nothing blocks the page. Shaders are handed to the driver all at once and picked up when it has finished them
// (KHR_parallel_shader_compile; without it one program at a time), the two big maps are built a few milliseconds at a time ----------
renderer.debug.checkShaderErrors=false;
const WGL=renderer.getContext(),PCX=WGL.getExtension('KHR_parallel_shader_compile'),nextFrame=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(f);setTimeout(f,120)});
// compile every material of the scene in the state the caller has just set up. three asks each new program for its uniform list at once,
// which waits for the link: here that question gets an empty answer, and shReady fills the list in later. The compile and link calls
// themselves are kept back and handed over a few programs per frame. Until all is done nothing that uses
// one of the new programs may be drawn, so the caller puts the scene back before it lets go of the thread
function shStart(more=[]){const R=renderer,P0=new Set(R.info.programs),g0=WGL.getProgramParameter,Q=[],K=['compileShader','linkProgram','deleteShader'];let q=[];
  WGL.getProgramParameter=(p,a)=>a===WGL.ACTIVE_UNIFORMS?0:g0.call(WGL,p,a);
  for(const k of K){const f=WGL[k];WGL[k]=function(o){if(k==='compileShader'&&q.linked){Q.push(q);q=[]}if(k==='linkProgram')q.linked=o;q.push(()=>f.call(WGL,o))}}
  try{R.compile(scene,camera)}finally{delete WGL.getProgramParameter;for(const k of K)delete WGL[k];if(q.length)Q.push(q)}
  const N=[];for(const p of R.info.programs){if(!p.kept){p.kept=1;p.usedTimes+=1e6}if(!P0.has(p))N.push(p)}
  const S=new Set(N),M=new Set(),add=o=>{if(o.material)for(const m of[].concat(o.material)){const Q=R.properties.get(m).programs;if(Q)for(const p of Q.values())if(S.has(p)){M.add(m);break}}};scene.traverse(add);for(const g of more)g.traverse(add);return{N,M,Q}}
async function shReady({N,M,Q},onp){const sent=new Set(),done=p=>sent.has(p.program)&&(!PCX||WGL.getProgramParameter(p.program,PCX.COMPLETION_STATUS_KHR)),q=N.slice(),n=q.length;
  while(q.length||Q.length){for(let k=PCX?(BOOT.up&&!BOOT.want?3:10):1;k>0&&Q.length;k--){const e=Q.shift();for(const f of e)f();sent.add(e.linked)}
    let c=0;for(let i=q.length-1;i>=0;i--)if(done(q[i])){const p=q.splice(i,1)[0],U=p.getUniforms(),f=new U.constructor(WGL,p.program);U.seq=f.seq;U.map=f.map;if(!PCX||++c>7)break}
    onp&&onp(1-q.length/n);if(q.length||Q.length)await nextFrame()}
  // the materials were set up with the empty lists: they are set up again (from the finished programs) when next drawn
  for(const m of M)m.dispose()}
// the first draw of a mesh uploads its buffers and textures and builds the driver's pipeline: done here a few meshes at a time behind the
// loading bar (in every direction, not only in view), so neither the first frame nor the first look round stalls
async function drawWarm(onp,L,n=40){RB.hold++;try{await drawWarm0(onp,L,n)}finally{RB.hold--}}
async function drawWarm0(onp,L,n){const R=o=>o.isMesh||o.isLine||o.isPoints||o.isSprite,vis=()=>{const V=[];scene.traverseVisible(o=>{if(R(o))V.push(o)});return V};
  // all of what is on show, also what is hidden in it just now: buildings further down the road, swords still sheathed, idle effects, empty instance lists
  if(!L){L=[];for(const c of scene.children)if(c.visible||R(c))c.traverse(o=>{if(R(o))L.push(o)})}else L=[...L];
  for(let i=0;i<L.length;){const t=performance.now(),V=vis(),A=L.slice(i,i+n),U=[];i+=n;for(const o of V)o.visible=false;
    for(const o of A){U.push([o,o.visible,o.frustumCulled,o.count]);o.frustumCulled=false;if(o.isInstancedMesh&&!o.count)o.count=1;for(let q=o;q&&q!==scene;q=q.parent)if(!q.visible){if(q!==o)U.push([q,false,q.frustumCulled,q.count]);q.visible=true}}
    try{renderFrame()}finally{for(let k=U.length-1;k>=0;k--){const [o,v,f,c]=U[k];o.visible=v;o.frustumCulled=f;if(o.isInstancedMesh)o.count=c}for(const o of V)o.visible=true}onp&&onp(Math.min(1,i/L.length));if(performance.now()-t>4)await nextFrame()}}
// the stages after the start screen is up: the fight's shader variants, then the two maps with their own light set-up
const BOOT={up:false,hold:0,want:null,done:{},drawn:{},busy:false};/* hold 1: the loop rests, 2: it runs without drawing */
async function bootJob(k,onp){const ms=()=>BOOT.want?28:6,pause=()=>nextFrame();
  if(k==='fight'){const tmp=fxVariants();scene.add(tmp);const av=ARENA_G.visible;ARENA_G.visible=true;let c;fwWarm(()=>{c=shStart([tmp])});c=c||shStart([tmp]);ARENA_G.visible=av;scene.remove(tmp);await shReady(c,p=>onp(p*.8));
    // draw each variant once, a few per frame, so the driver has its pipelines ready too
    scene.add(tmp);try{await drawWarm(p=>onp(.8+.2*p),tmp.children,BOOT.want?12:6)}finally{scene.remove(tmp)}
    for(const f in ALL){dmgInit(ALL[f]);await pause()}return}
  // the points the robots' groups share (20d): only while nobody waits or plays, what is left is done when a robot first appears
  if(k==='join'){for(const g=rbPrep();!BOOT.want&&!started;await pause())for(const t=performance.now(),e=ms();performance.now()-t<e;)if(g.next().done)return;return}
  const O=k==='free'?SHOW:OW2,set=k==='free'?shSet:ow2Set;let n=0;
  while(!genRun(O,ms())){onp(Math.min(.6,++n*(BOOT.want?.012:.003)));await pause()}
  const F=FIGHTERS[0],v=F?F.H.root.visible:true;WARMING=true;let c;try{set(true);fwWarm(()=>{c=shStart()});c=c||shStart()}finally{set(false);WARMING=false;if(F)F.H.root.visible=v}
  onp(.65);await shReady(c,p=>onp(.65+.35*p))}
async function bootRun(k,onp=()=>{}){if(BOOT.done[k])return;while(BOOT.busy)await nextFrame();if(BOOT.done[k])return;BOOT.busy=true;BOOT.prog=onp;try{await bootJob(k,p=>BOOT.prog(p))}catch(e){console.warn('warm',k,e)}BOOT.done[k]=true;BOOT.busy=false}
// a mode was picked: wait behind the loading screen for whatever it still needs, then keep the screen over its first frames
async function bootNeed(k){if(BOOT.want)return false;BOOT.want=k;const show=p=>{ldSet(p)};
  if(!BOOT.done[k]){ldSet(.02,k==='fight'?'전투 준비 중':'맵 불러오는 중');$('ld').classList.remove('hide');BOOT.hold=1;if(BOOT.busy)BOOT.prog=p=>show(p*.3);await bootRun(k,p=>show(p*.75))}
  else if(!BOOT.drawn[k]){ldSet(.5,k==='fight'?'전투 준비 중':'맵 불러오는 중');$('ld').classList.remove('hide')}
  if(BOOT.drawn[k]){BOOT.want=null;return true}
  // the mode starts (without drawing) for two frames, then what it shows is drawn piece by piece
  BOOT.hold=2;(async()=>{for(let i=0;i<3;i++)await nextFrame();BOOT.hold=1;const p0=LDP;try{await drawWarm(p=>show(p0+(1-p0)*p))}catch(e){console.warn('warm',e)}BOOT.hold=0;GT.skip=performance.now()+2500;GT.acc=GT.n=0;BOOT.drawn[k]=true;BOOT.want=null;await nextFrame();await nextFrame();$('ld').classList.add('hide')})();return true}
// the start screen hides the 3D view completely (except beside the robot list), so nothing is drawn behind it and the shaders can wait
function bootView(){return started||BOOT.done.fight&&$('start').classList.contains('prev')}
// end of the load: the start screen comes up at once and the rest is got ready in the background
async function bootWarm(){fxWarmup();if(FX.ready)await FX.ready;for(const k in ALL)scorchPrep(ALL[k].H);/* the wear shaders are part of the robots' materials from the first frame */rbInit();loop();BOOT.up=true;await nextFrame();await nextFrame();ldSet(1);$('ld').classList.add('hide');dispatchEvent(new Event('resize'));
  const low=navigator.deviceMemory&&navigator.deviceMemory<4;for(const k of low?['fight','join']:['fight','join','free','free2']){for(let i=0;i<20;i++)await nextFrame();while(started||BOOT.want||BOOT.busy)await new Promise(r=>setTimeout(r,1500));await bootRun(k)}}
