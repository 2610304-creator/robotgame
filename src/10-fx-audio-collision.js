// ---------- particles ----------
function pool(n,geo,mat){const im=new THREE.InstancedMesh(geo,mat,n);im.count=0;im.frustumCulled=false;scene.add(im);return{im,ps:[],n}}
const sparks=pool(160,new THREE.BoxGeometry(.13,.13,.13),new THREE.MeshBasicMaterial({color:0xffb347}));
const dust=pool(160,new THREE.DodecahedronGeometry(.5,0),std(0x9b8f80,0,1));
function emit(P_,x,y,z,vx,vy,vz,life,size,g=22){if(P_.ps.length>=P_.n)P_.ps.shift();P_.ps.push({p:new V3(x,y,z),v:new V3(vx,vy,vz),l:life,L:life,s:size,g})}
function burst(x,y,z,n,sp,size=1){for(let i=0;i<n;i++){const a=Math.random()*2*PI,b=Math.random()*1.2;emit(sparks,x,y,z,Math.cos(a)*sp*Math.cos(b),Math.random()*sp,Math.sin(a)*sp*Math.cos(b),.25+Math.random()*.3,size)}}
function puff(x,y,z,n,sp,size=1){if(CB.on){for(let i=0;i<Math.min(3,n*.4);i++)if(n>1||Math.random()<.35)cbSmoke(x+(Math.random()-.5)*1.5,y+.4,z+(Math.random()-.5)*1.5,(1.3+Math.random())*Math.min(2.4,size*1.6),.7+Math.random()*.7,sp*.5);return}/* the city fight: soft smoke */for(let i=0;i<n;i++){const a=Math.random()*2*PI;emit(dust,x+Math.cos(a)*.5,y,z+Math.sin(a)*.5,Math.cos(a)*sp*(.4+Math.random()),Math.random()*sp*.5,Math.sin(a)*sp*(.4+Math.random()),.5+Math.random()*.5,size*(.5+Math.random()*.7),-2)}}
const _s=new V3(),_one=new Q4();
function updPool(P_,dt){let i=0;P_.ps=P_.ps.filter(p=>(p.l-=dt)>0);for(const p of P_.ps){p.v.y-=p.g*dt;p.v.multiplyScalar(p.g<0?.96:1);p.p.addScaledVector(p.v,dt);if(p.p.y<.05&&p.g>0){p.p.y=.05;p.v.y*=-.3;p.v.x*=.6;p.v.z*=.6}
  const k=p.l/p.L,s=p.s*(p.g<0?(1.3-k*.6):k);_s.set(s,s,s);_m.compose(p.p,_one,_s);P_.im.setMatrixAt(i++,_m)}P_.im.count=i;P_.im.visible=i>0;if(i)P_.im.instanceMatrix.needsUpdate=true}
const ring=new THREE.Mesh(new THREE.RingGeometry(.85,1,48),new THREE.MeshBasicMaterial({color:0xffd08a,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
ring.rotation.x=-PI/2;scene.add(ring);let ringT=0;

// ---------- audio ----------
let AC=null,noiseBuf=null,eng=null;
let MG=null,SFXG=null,ENGG=null;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.connect(AC.destination);SFXG=AC.createGain();SFXG.connect(MG);ENGG=AC.createGain();ENGG.connect(MG);applyVol();const len=AC.sampleRate*.6|0;noiseBuf=AC.createBuffer(1,len,AC.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=40;f.type='lowpass';f.frequency.value=380;g.gain.value=0;o.connect(f);f.connect(g);g.connect(ENGG);o.start();eng={o,g}}catch(e){AC=null}}
function tone(f,d,type,v,f2,dl=0){if(!AC)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(SFXG);o.start(t);o.stop(t+d+.02)}
function noise(d,v,fq,dl=0){if(!AC)return;const t=AC.currentTime+dl,s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;fl.type='lowpass';fl.frequency.value=fq;
  g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(SFXG);s.start(t);s.stop(t+d+.02)}
const sfx={shot:()=>{noise(.07,.3,3200);tone(380,.08,'square',.07,110)},big:()=>{noise(.1,.45,1900);tone(200,.12,'sawtooth',.1,55)},
  cannon:()=>{for(let i=0;i<4;i++)noise(.03,.22,4200,i*.07);tone(240,.35,'square',.05,700)},ult:()=>{tone(120,.6,'sawtooth',.12,600);noise(.4,.3,900)},
  swing:()=>noise(.12,.18,1800),hit:()=>{noise(.16,.5,2600);tone(140,.14,'square',.14,55)},
  slam:()=>{noise(.5,.8,900);tone(70,.45,'sawtooth',.25,28)},jump:()=>tone(220,.12,'triangle',.12,420),land:()=>noise(.12,.25,700),
  dash:()=>{noise(.25,.5,1200);tone(110,.25,'sawtooth',.12,260)},conc:()=>{noise(.18,.6,600);tone(70,.25,'square',.18,35)},splat:()=>{noise(.35,.7,500);tone(55,.3,'sine',.25,30)},
  crack:()=>{noise(.2,.5,2600);noise(.15,.4,1200,.08)},bell:()=>{tone(880,.5,'triangle',.1,870);tone(1320,.6,'sine',.05,1310)},go:()=>{tone(440,.18,'square',.1,880);tone(660,.3,'square',.08,1320,.1)},
  ko:()=>{noise(.6,.8,700);tone(90,.8,'sawtooth',.2,30)},
  tf:()=>{for(let i=0;i<8;i++)noise(.035,.28,3500,i*.085);tone(260,.7,'square',.06,820)},crash:()=>{noise(.3,.6,1400);tone(90,.2,'square',.12,40)}};

// ---------- collisions ----------
function nearCols(x,z,fn,R=1){if(x>20000&&OW2W.on&&ow2In(x)){ow2Cols(x,z,fn);return}if(x>20000){const si=Math.floor((x+HALF)/SHCS),sj=Math.floor((z+HALF)/SHCS);for(let i=si-R;i<=si+R;i++)for(let j=sj-R;j<=sj+R;j++){const L=SHC.get(shcK(i,j));if(L)for(const c of L)fn(c)}pwCols(SHOW.pw,x,z,fn);const m=(R+1)*SHCS;for(const d of SHOW.dyn)if(d.on&&Math.abs(d.x-x)<m+d.rs&&Math.abs(d.z-z)<m+d.rs)for(const c of d.cs)fn(c);return}const ci=Math.floor((x+HALF)/BS),cj=Math.floor((z+HALF)/BS);for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const L=cells.get(i*1024+j);if(L)for(const c of L)fn(c)}}
function collide(p,r,step=0,bh=1.2,sk=null){let hit=null;nearCols(p.x,p.z,c=>{
  if(c.cam||(sk&&sk(c)))return;if(p.y>=(c.h??1.8)-step-.03||p.y+bh<(c.y0||0))return;
  if(c.r){const dx=p.x-c.cx,dz=p.z-c.cz,d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4){p.x=c.cx+dx/d*m;p.z=c.cz+dz/d*m;hit={x:dx/d,z:dz/d}}return}
  if(c.rb){const dx=p.x-c.cx,dz=p.z-c.cz,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hx,c.hx),qz=clamp(lz,-c.hz,c.hz),ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);if(d>=r)return;let nx,nz,px,pz;
    if(d>1e-4){nx=ex/d;nz=ez/d;px=qx+nx*r;pz=qz+nz*r}else{const m=[c.hx+lx,c.hx-lx,c.hz+lz,c.hz-lz],k=m.indexOf(Math.min(...m));nx=k===0?-1:k===1?1:0;nz=k===2?-1:k===3?1:0;px=nx?nx*(c.hx+r):lx;pz=nz?nz*(c.hz+r):lz}
    p.x=c.cx+px*c.c+pz*c.s;p.z=c.cz-px*c.s+pz*c.c;hit={x:nx*c.c+nz*c.s,z:-nx*c.s+nz*c.c};return}
  const qx=clamp(p.x,c.x0,c.x1),qz=clamp(p.z,c.z0,c.z1),dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);
  if(d<r){if(d>1e-4){p.x=qx+dx/d*r;p.z=qz+dz/d*r;hit={x:dx/d,z:dz/d}}else{const l=p.x-c.x0,rr=c.x1-p.x,b=p.z-c.z0,f=c.z1-p.z,mn=Math.min(l,rr,b,f);
    if(mn===l){p.x=c.x0-r;hit={x:-1,z:0}}else if(mn===rr){p.x=c.x1+r;hit={x:1,z:0}}else if(mn===b){p.z=c.z0-r;hit={x:0,z:-1}}else{p.z=c.z1+r;hit={x:0,z:1}}}}});
  const lim=HALF-1.5;if(p.x<20000&&(Math.abs(p.x)>lim||Math.abs(p.z)>lim)){p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);hit=hit||{x:0,z:0}}
  return hit}
// top of whatever collider is under (x,z) and not far above y: you can stand on walls, containers and roofs
function colTopAt(x,z,y,r){let g=-1e9;nearCols(x,z,c=>{if(c.cam)return;const h=c.h??1.8;if(h>y+.8||h<=g)return;
  if(c.r){if(c.r<.6||Math.hypot(x-c.cx,z-c.cz)>c.r+r*.6)return}
  else if(c.rb){const dx=x-c.cx,dz=z-c.cz,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;if(Math.abs(lx)>c.hx+r*.6||Math.abs(lz)>c.hz+r*.6)return}
  else if(x<c.x0-r*.6||x>c.x1+r*.6||z<c.z0-r*.6||z>c.z1+r*.6)return;g=h});return g}
// does a collider's footprint reach within r of (x,z)
function colOver(c,x,z,r){if(c.r)return Math.hypot(x-c.cx,z-c.cz)<c.r+r;if(c.rb){const dx=x-c.cx,dz=z-c.cz,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;return Math.hypot(Math.max(0,Math.abs(lx)-c.hx),Math.max(0,Math.abs(lz)-c.hz))<r}
  return Math.hypot(x-clamp(x,c.x0,c.x1),z-clamp(z,c.z0,c.z1))<r}
// the obstacle you are pushing into (for hopping and climbing): thin poles don't count. (hx,hz) = way of the push, cos = how squarely he has
// to face it (a wall he only brushes along is none), hl = highest top he hops onto by himself. -> {h,c: highest one, low: top to hop onto}
function climbCol(p,r,hx,hz,sk,cos=.35,hl=-1e9){let best=null,lh=-1e9,ld=1e9,td=1e9;nearCols(p.x,p.z,c=>{if(c.cam||c.nc||(c.r&&c.r<.6)||(sk&&sk(c)))return;const h=c.h??1.8;if(p.y>=h-.03||p.y+3<(c.y0||0))return;
  let d,ox,oz,l;if(c.r){ox=p.x-c.cx;oz=p.z-c.cz;l=Math.hypot(ox,oz);d=l-c.r}
  else if(c.rb){const dx=p.x-c.cx,dz=p.z-c.cz,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,ex=lx-clamp(lx,-c.hx,c.hx),ez=lz-clamp(lz,-c.hz,c.hz);ox=ex*c.c+ez*c.s;oz=-ex*c.s+ez*c.c;d=l=Math.hypot(ex,ez)}
  else{ox=p.x-clamp(p.x,c.x0,c.x1);oz=p.z-clamp(p.z,c.z0,c.z1);d=l=Math.hypot(ox,oz)}
  if(l>1e-4&&ox*hx+oz*hz>-cos*l)return;if(h>hl&&d<td)td=d;if(d>=r+.15)return;if(h<=hl){if(h>lh)lh=h;if(d<ld)ld=d}if(!best||h>best.h)best={h,c}});
  if(best)best.low=lh>-1e8&&td>ld+1.2?lh:null;return best}
function rayDist(o0,d0,max){let t=max;nearCols(o0.x,o0.z,c=>{if(c.r||c.nv)return;let t0=0,t1=max,o=o0,d=d0,X0=c.x0,X1=c.x1,Z0=c.z0,Z1=c.z1;
  if(c.rb){const ox=o0.x-c.cx,oz=o0.z-c.cz;o={x:ox*c.c-oz*c.s,y:o0.y,z:ox*c.s+oz*c.c};d={x:d0.x*c.c-d0.z*c.s,y:d0.y,z:d0.x*c.s+d0.z*c.c};X0=-c.hx;X1=c.hx;Z0=-c.hz;Z1=c.hz}
  for(const [a,lo,hi] of[['x',X0,X1],['y',c.y0||0,c.h],['z',Z0,Z1]]){const v=d[a];if(Math.abs(v)<1e-6){if(o[a]<lo||o[a]>hi)return}else{let ta=(lo-o[a])/v,tb=(hi-o[a])/v;if(ta>tb){const q=ta;ta=tb;tb=q}t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return}}
  if(t0<t)t=t0},Math.ceil(max/SHCS)+1);return t}

// ---------- metallic robot sounds ----------
function bnoise(d,v,fq,q=3,dl=0){if(!AC)return;const t=AC.currentTime+dl,s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;fl.type='bandpass';fl.frequency.value=fq;fl.Q.value=q;
  g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(SFXG);s.start(t);s.stop(t+d+.02)}
function clank(f,dl=0,v=.1){tone(f,.16,'square',v,f*.7,dl);tone(f*1.49,.12,'triangle',v*.8,f*1.1,dl);bnoise(.06,v*3,3200,2,dl)}
Object.assign(sfx,{
  tf:()=>{for(let i=0;i<10;i++){const t=i*.065+(i%3)*.012;bnoise(.045,.4,2200+((i*977)%2600),5,t);tone(220+i*55,.05,'square',.05,160+i*40,t)}
    tone(120,.85,'sawtooth',.08,700,0);tone(700,.4,'sawtooth',.05,220,.75);clank(330,.8,.12);clank(240,.95,.1);bnoise(.25,.25,900,1,.9)},
  swing:()=>{bnoise(.14,.35,1400,1.2);tone(300,.1,'sawtooth',.03,120)},
  hit:()=>{clank(180,0,.14);noise(.18,.45,2400);tone(90,.2,'square',.12,40)},
  shot:()=>{tone(1500,.12,'sawtooth',.06,260);bnoise(.08,.25,3500,2)},
  big:()=>{tone(900,.16,'sawtooth',.08,140);noise(.12,.4,1600)},
  step:(h)=>{clank(h?70:95,0,.04);noise(.08,.12,500)},
  cannon:()=>{for(let i=0;i<5;i++)bnoise(.035,.3,3000+i*300,6,i*.06);tone(260,.35,'square',.05,820);clank(400,.3,.06)},
  dash:()=>{tone(90,.35,'sawtooth',.14,320);bnoise(.3,.4,800,1)},
  conc:()=>{tone(60,.3,'square',.2,30);noise(.25,.6,500);clank(140,.05,.08)},
  ult:()=>{tone(110,.9,'sawtooth',.1,900);tone(220,.9,'square',.04,1800);bnoise(.6,.3,1200,1)}});

document.addEventListener('visibilitychange',()=>{if(!AC)return;try{document.hidden?AC.suspend():AC.resume()}catch(e){}});
addEventListener('pagehide',()=>{try{AC&&AC.suspend()}catch(e){}});addEventListener('blur',()=>{try{AC&&AC.suspend()}catch(e){}});addEventListener('focus',()=>{try{AC&&!document.hidden&&AC.resume()}catch(e){}});
