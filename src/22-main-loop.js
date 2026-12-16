// ---------- loop ----------
// frame-time governor (see GOV): average over ~0.6 s; slow -> one step cheaper at once, smooth for a while -> one step richer
const GT={acc:0,n:0,last:0,up:4,lastUp:-99};
function govTick(raw){if(!(raw>0)||raw>2)return;raw=Math.min(raw,.1);GT.acc+=raw;GT.n++;if(GT.acc<.6)return;const avg=GT.acc/GT.n,t=performance.now()/1000;GT.acc=GT.n=0;
  if(avg>1/48&&GOV.lv<GOV.L.length-1){GOV.lv++;GT.last=t;if(t-GT.lastUp<5)GT.up=Math.min(60,GT.up*2);applyGfx()}
  else if(avg<1/57&&GOV.lv>0&&t-GT.last>GT.up){GOV.lv--;GT.last=t;GT.lastUp=t;applyGfx()}}
function loop(){requestAnimationFrame(loop);if(MAPO.open)return;const now=performance.now()/1000;govTick(now-last);let dt=Math.min(.05,now-last);last=now;if(portrait)return;
  time+=dt;if(hitstop>0){hitstop-=dt;dt*=.12}
  {// physics in small equal substeps (<=1/120 s): same feel at any frame rate, no tunnelling at boost speed
    const sim=dt*slowmo,n=Math.min(4,Math.max(1,Math.ceil(sim/SUBDT-1e-6))),h=sim/n;for(let i=0;i<n;i++)update(h)}for(const F of FIGHTERS){if(!F.H.root.visible){if(F.SW)swordFx(F,0);continue}if(F.wreck){updWreck(F,dt*slowmo);continue}pose(F,dt*slowmo);applyHero(F,dt*slowmo);swordFx(F,dt*slowmo)}shTick(dt);ow2Tick();enTick(dt);updFireFx(dt*slowmo);updSparks(dt*slowmo);updChips(dt*slowmo);updDrops(dt*slowmo);updExplo(dt*slowmo);updCam(dt);if(typeof MED!=='undefined')MED.tick();MAPO.tick(dt);for(const F of FIGHTERS)robotLod(F);
  // under load the sun's shadow map is redrawn every other frame (half the shadow pass, the shadow lags at most one frame)
  if(GOV.lv>=3){renderer.shadowMap.autoUpdate=false;GT.f=(GT.f||0)+1;if(GT.f%2===0)renderer.shadowMap.needsUpdate=true}else renderer.shadowMap.autoUpdate=true;
  renderFrame()}
