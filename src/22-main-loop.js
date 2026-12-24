// ---------- loop ----------
// frame-time governor (see GOV): average over ~0.6 s; slow -> one step cheaper at once, smooth for a while -> one step richer
// the step it settles on is remembered for the next visit; going back up is tried rarely, as each step rebuilds buffers
const GT={acc:0,n:0,last:0,up:15,lastUp:-99,skip:0};
function govSet(t,d){GOV.lv+=d;GT.last=t;applyGfx();try{localStorage.setItem('ruinGov',GOV.lv)}catch(e){}}
function govTick(raw){if(!(raw>0)||raw>2)return;if(!started||BOOT.busy||performance.now()<GT.skip){GT.acc=GT.n=0;return}raw=Math.min(raw,.1);GT.acc+=raw;GT.n++;if(GT.acc<.6)return;const avg=GT.acc/GT.n,t=performance.now()/1000;GT.acc=GT.n=0;
  if(avg>1/48&&GOV.lv<GOV.L.length-1){if(t-GT.lastUp<8)GT.up=Math.min(240,GT.up*3);govSet(t,1)}
  else if(avg<1/57&&GOV.lv>0&&t-GT.last>GT.up){GT.lastUp=t;govSet(t,-1)}}
function loop(){requestAnimationFrame(loop);if(MAPO.open)return;if(BOOT.hold===1){last=performance.now()/1000;return}const now=performance.now()/1000;govTick(now-last);let dt=Math.min(.05,now-last);last=now;if(portrait)return;
  time+=dt;if(hitstop>0){hitstop-=dt;dt*=.12}
  {// physics in small equal substeps (<=1/120 s): same feel at any frame rate, no tunnelling at boost speed
    const sim=dt*slowmo,n=Math.min(4,Math.max(1,Math.ceil(sim/SUBDT-1e-6))),h=sim/n;for(let i=0;i<n;i++)update(h)}for(const F of FIGHTERS){if(!F.H.root.visible){if(F.SW)swordFx(F,0);continue}if(F.wreck){updWreck(F,dt*slowmo);continue}pose(F,dt*slowmo);applyHero(F,dt*slowmo);swordFx(F,dt*slowmo)}shTick(dt);ow2Tick();if(CB.on)cbCarDraw();enTick(dt);updFireFx(dt*slowmo);updSparks(dt*slowmo);updChips(dt*slowmo);updDrops(dt*slowmo);updExplo(dt*slowmo);updCam(dt);if(typeof MED!=='undefined')MED.tick();MAPO.tick(dt);dentStep();for(const F of FIGHTERS)robotLod(F);
  // under load the sun's shadow map is redrawn every other frame (half the shadow pass, the shadow lags at most one frame)
  if(GOV.lv>=3){renderer.shadowMap.autoUpdate=false;GT.f=(GT.f||0)+1;if(GT.f%2===0)renderer.shadowMap.needsUpdate=true}else renderer.shadowMap.autoUpdate=true;
  if(!BOOT.hold&&bootView())renderFrame()}
