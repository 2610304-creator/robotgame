// ---------- loop ----------
function loop(){requestAnimationFrame(loop);if(MAPO.open)return;const now=performance.now()/1000;let dt=Math.min(.05,now-last);last=now;if(portrait)return;
  time+=dt;if(hitstop>0){hitstop-=dt;dt*=.12}
  {// physics in small equal substeps (<=1/120 s): same feel at any frame rate, no tunnelling at boost speed
    const sim=dt*slowmo,n=Math.min(4,Math.max(1,Math.ceil(sim/SUBDT-1e-6))),h=sim/n;for(let i=0;i<n;i++)update(h)}for(const F of FIGHTERS){if(!F.H.root.visible){if(F.SW)swordFx(F,0);continue}pose(F,dt*slowmo);applyHero(F,dt*slowmo);swordFx(F,dt*slowmo)}updFireFx(dt*slowmo);updSparks(dt*slowmo);updExplo(dt*slowmo);updCam(dt);MAPO.tick(dt);for(const F of FIGHTERS)robotLod(F);// shadows are redrawn every other frame (half the shadow-pass draw calls)
  renderer.shadowMap.autoUpdate=false;if((loop.fr=(loop.fr|0)+1)%2===0||hitstop>0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera)}
