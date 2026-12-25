// ---------- map 2: the lifts of the aerial train (V366; V367: two stops, a way in at the front and at the back) ----------
// Every half of a station (every corner of a main one) has a lift tower between the pavement and the platform. The cabin waits at the pavement and comes
// down again when nobody needs it above. Whoever comes near finds the doors open; once he is in it sets off by itself, and whoever still stands in the
// doorway is drawn inside. Ground doors to the model's -z and +z, the platform's to -x. A lift only works while a robot is near. The gates and the
// cabin's floor and ceiling are the only parts that change; the shaft's walls are colliders of the station (tnCols).
const EL={L:[],A:[],Y:[.78,62],H:13.2};
function elInit(){EL.L=TN.S.map(p=>{const u=p.ex+p.w,v=p.ez*p.m,x=p.x+OW2X+u*p.c+v*p.s,z=p.z+OW2Z-u*p.s+v*p.c,E={p,x,z,c:p.c,s:p.s,m:p.m,y:EL.Y[0],k:0,to:0,o:0,t:0,st:'idle',y0:0,T:1,wait:0,me:false,ride:false};
    const B=(a,b,hx,hz,y0,h)=>({rb:true,dyn:true,nv:true,cx:x+a*p.c+b*p.m*p.s,cz:z-a*p.s+b*p.m*p.c,hx,hz,c:p.c,s:p.s,y0,h});
    E.F=[B(0,0,6.38,6.38,0,0),B(0,0,6.38,6.38,0,0)];E.D=[B(0,-6.9,5.8,.4,.3,14.1),B(0,6.9,5.8,.4,.3,14.1),B(-6.9,0,.4,5.8,61.5,74.9)];elPut(E);return E})}
function elPut(E){const [f,r]=E.F;f.h=E.y;f.y0=E.y-.7;r.y0=E.y+EL.H;r.h=r.y0+.7}
// place in the lift's own frame: [towards the platform's side, along the line], both turned so that the front and the platform's door are at -6.9
const _el=[0,0];function elLoc(E,x,z){const dx=x-E.x,dz=z-E.z;_el[0]=dx*E.c-dz*E.s;_el[1]=(dx*E.s+dz*E.c)*E.m;return _el}
// how far the body of a robot in the cabin still reaches out of it; mv > 0 moves him inside by at most that much
function elIn(E,F,mv){const P=F.P,f=footprint(F),c=Math.cos(P.face),s=Math.sin(P.face);let a=0,b=0;for(const [lx,lz] of f?f.c:[[0,0]]){const r=Math.min(f?f.r:1.8,6.2),[u,v]=elLoc(E,P.pos.x+lx*c+lz*s,P.pos.z-lx*s+lz*c),m=6.3-r,x=clamp(u,-m,m)-u,z=clamp(v,-m,m)-v;if(Math.abs(x)>Math.abs(a))a=x;if(Math.abs(z)>Math.abs(b))b=z}
  const d=Math.hypot(a,b);if(d>1e-3&&mv>0){const k=Math.min(1,mv/d);a*=k;b*=k*E.m;P.pos.x+=a*E.c+b*E.s;P.pos.z+=-a*E.s+b*E.c}return d}
// one step: called with the trains' clock
function elMove(dt){EL.A.length=0;if(!TN.G||!OW2.on||!OW2W.on||CB.tr)return;
  for(const E of EL.L){let near=false;for(const F of FIGHTERS)if(Math.abs(F.P.pos.x-E.x)<60&&Math.abs(F.P.pos.z-E.z)<60&&F.H.root.visible){near=true;break}
    if(!near){if(E.k||E.st!=='idle'){E.y=EL.Y[0];E.k=0;E.o=E.t=E.wait=0;E.st='idle';E.me=E.ride=false;elPut(E)}continue}EL.A.push(E);
    // who stands inside, who is near on which floor, is anybody outside in a doorway
    E.me=false;let door=false,c0=false,c1=false;const W=[];
    for(const F of FIGHTERS){const P=F.P,p=P.pos;if(!F.H.root.visible)continue;const [u,v]=elLoc(E,p.x,p.z),au=Math.abs(u),av=Math.abs(v);
      if(au<6.9&&av<6.9&&p.y>E.y-1&&p.y<E.y+EL.H){W.push(F);if(F.isPlayer)E.me=true;/* a car stops in the cabin when its driver lets go */if(P.mode==='car'&&P.carSpd&&F.inp.mag<.1&&!F.inp.boost)P.carSpd*=Math.exp(-7*dt);continue}
      if(P.hp<=0)continue;const r=Math.min(5.1,(footprint(F)||{r:1.8}).r);if(p.y<8&&au<22&&av<22)c0=true;else if(u<0&&u>-20&&av<12&&Math.abs(p.y-62)<3)c1=true;
      if(E.k===0?p.y<8&&au<6&&av<7.4+r:Math.abs(p.y-62)<4&&av<6&&u<0&&u>-7.4-r)door=true}
    const here=E.k?c1:c0,there=E.k?c0:c1;
    if(E.st==='idle'){E.t+=dt;if(W.length||here){E.st='open';E.t=0}else if(there||E.k&&E.t>3)elGo(E,1-E.k)}
    else if(E.st==='open'){E.o=Math.min(1,E.o+dt/.7);E.t+=dt;
      if(!W.length){E.wait=0;E.ride=false;if(!here&&!door&&E.t>2||there&&!door&&E.t>6)E.st='shut'}
      else{E.wait+=dt;if(E.wait>(E.ride?6:1)&&E.o>=1){let out=0;for(const F of W){const walks=F.inp.mag>.3&&E.ride;out=Math.max(out,walks?9:elIn(E,F,6*dt))}if(out<.05)E.st='shut'}}}
    else if(E.st==='shut'){for(const F of W)elIn(E,F,8*dt);E.o=Math.max(0,E.o-dt/.7);if(E.o<=0){E.wait=E.t=0;if(W.length){E.ride=true;elGo(E,1-E.k)}else if(there&&!here)elGo(E,1-E.k);else E.st='idle'}}
    else if(E.st==='go'){E.t+=dt;const f=clamp(E.t/E.T,0,1),y=lerp(E.y0,EL.Y[E.to],f*f*f*(10-15*f+6*f*f)),d=y-E.y;E.y=y;for(const F of W){const P=F.P;elIn(E,F,8*dt);P.pos.y+=d;if(P.airTop!==undefined)P.airTop+=d;P.gy=(P.gy||0)+d;if(F.isPlayer)for(const v of[camera.position,camL,camT])v.y+=d}
      if(f>=1){E.y=EL.Y[E.to];E.k=E.to;E.st='open';E.t=E.wait=0}}
    elPut(E)}}
function elGo(E,k){E.to=k;E.y0=E.y;E.t=0;E.T=1.6+Math.abs(EL.Y[k]-E.y)/13;E.st='go'}
function elCols(x,z,fn){for(const E of EL.A)if(Math.abs(E.x-x)<20&&Math.abs(E.z-z)<20){fn(E.F[0]);fn(E.F[1]);const op=E.o>.7&&E.st!=='go';for(let i=0;i<3;i++)if(!(op&&(i===2)===(E.k===1)))fn(E.D[i])}}
// cabins and gates of the stations in view (TN.V, see tnTick); a mirrored half has the mirrored cabin
function elDraw(x,y,z){const T=TN.T;for(const k of'lkg')T[k][0].n=T[k][1].n=0;if(EL.L.length&&TN.V)for(let i=0;i<TN.V.length;i+=2){const E=EL.L[TN.S.indexOf(TN.V[i])],lx=E.x-OW2X,lz=E.z-OW2Z,d=Math.hypot(lx-x,lz-z,y-clamp(y,0,70)),near=d<240,o=E.st==='go'?0:E.o;
    tnPut(E.m>0?T.l:T.k,near,lx,lz,E.c,E.s,E.me?2:0,0,E.y,near?E.k?-o:o:0);
    if(near)for(let g=0;g<3;g++){const k=g===2?1:0;if(E.me&&k===E.k)continue;const a=k?-6.94:0,b=k?0:g?6.94:-6.94,X=lx+a*E.c+b*E.s,Z=lz-a*E.s+b*E.c;tnPut(T.g,true,X,Z,k?E.s:E.c,k?-E.c:E.s,0,0,k?62:.8,E.k===k?o:0)}}
  for(const k of'lkg')tnShow(T[k])}
