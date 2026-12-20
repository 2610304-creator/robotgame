// ---------- warm-up: while the start screen is up, the two big maps are built and every shader in the scene is compiled once, so
// starting a fight or entering a map later never stalls on a build or a shader compile ----------
renderer.debug.checkShaderErrors=false;
{const keep=f=>{const F=FIGHTERS[0],v=F?F.H.root.visible:true;try{f()}catch(e){console.warn('warm',e)}if(F)F.H.root.visible=v},
  steps=[()=>keep(()=>{shSet(true);shSet(false)}),()=>keep(()=>{ow2Set(true);ow2Set(false)}),()=>renderer.compile(scene,camera),...Object.keys(ALL).map(k=>()=>dmgInit(ALL[k]))],
  idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:2000}):setTimeout(f,300),
  run=()=>{if(started||!steps.length)return;steps.shift()();idle(run)};
  if(!(navigator.deviceMemory&&navigator.deviceMemory<4))setTimeout(()=>idle(run),1500)}
