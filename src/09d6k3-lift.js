// ---------- map 2: the lifts of the aerial train (V366) ----------
// Every half of a station (every corner of a main one) has a lift tower with three stops: pavement, platform, deck at the height of the trains' roofs.
// The cabin comes when somebody waits before a gate, waits with open doors until he is in, and sets off by itself; whoever stays in rides on to the next
// stop: up from the pavement, down for those who came in above. Ground door to the model's -z, the two upper ones to -x. A lift only works while a robot
// is near. The gates and the cabin's floor and ceiling are the only parts that change; the shaft's walls are colliders of the station (tnCols).
const EL={L:[],A:[],Y:[.78,62,75.6],H:13.2};
function elInit(){EL.L=TN.S.map(p=>{const u=p.ex+p.w,v=p.ez*p.m,x=p.x+OW2X+u*p.c+v*p.s,z=p.z+OW2Z-u*p.s+v*p.c,E={p,x,z,c:p.c,s:p.s,m:p.m,y:EL.Y[0],k:0,to:0,o:0,t:0,st:'idle',dir:1,y0:0,T:1,wait:0,me:false};
    const B=(a,b,hx,hz,y0,h)=>({rb:true,dyn:true,nv:true,cx:x+a*p.c+b*p.m*p.s,cz:z-a*p.s+b*p.m*p.c,hx,hz,c:p.c,s:p.s,y0,h});
    E.F=[B(0,0,6.38,6.38,0,0),B(0,0,6.38,6.38,0,0)];E.D=[B(0,-6.9,5.8,.4,.3,14.1),B(-6.9,0,.4,5.8,61.5,74.9),B(-6.9,0,.4,5.8,75.2,89.2)];elPut(E);return E})}
function elPut(E){const [f,r]=E.F;f.h=E.y;f.y0=E.y-.7;r.y0=E.y+EL.H;r.h=r.y0+.7}
// place in the lift's own frame: [towards the upper doors' side, along the line], both turned so that the doors are at -6.9
const _el=[0,0];function elLoc(E,x,z){const dx=x-E.x,dz=z-E.z;_el[0]=dx*E.c-dz*E.s;_el[1]=(dx*E.s+dz*E.c)*E.m;return _el}
// one step: called with the trains' clock
function elMove(dt){EL.A.length=0;if(!TN.G||!OW2.on||!OW2W.on||CB.tr)return;
  for(const E of EL.L){let near=false;for(const F of FIGHTERS)if(Math.abs(F.P.pos.x-E.x)<60&&Math.abs(F.P.pos.z-E.z)<60&&F.H.root.visible){near=true;break}
    if(!near)continue;EL.A.push(E);
    // who stands inside, who waits before which gate, is anybody in the doorway
    E.me=false;let inn=0,door=false,call=-1;const W=[];
    for(const F of FIGHTERS){const P=F.P,p=P.pos;if(!F.H.root.visible)continue;const [u,v]=elLoc(E,p.x,p.z);if(Math.abs(u)<6.5&&Math.abs(v)<6.5&&p.y>E.y-1&&p.y<E.y+EL.H){W.push(F);if(F.isPlayer)E.me=true;const g=E.k?u:v;if(g<Math.min(5.01,(footprint(F)||{r:1.8}).r)-6)door=true;else inn++;continue}
      if(P.hp<=0)continue;if(p.y<8&&v<-6.5&&v>-17&&Math.abs(u)<6.8)call=0;else if(u<-6.5&&u>-17&&Math.abs(v)<6.8)for(const k of[1,2])if(Math.abs(p.y-EL.Y[k])<3)call=k;if(E.k===0?v<-6&&v>-9.6&&Math.abs(u)<6.2&&p.y<8:u<-6&&u>-9.6&&Math.abs(v)<6.2&&Math.abs(p.y-E.y)<4)door=true}
    if(E.st==='idle'){if(W.length||call===E.k)E.st='open';else if(call>=0)elGo(E,call)}
    else if(E.st==='open'){E.o=Math.min(1,E.o+dt/.9);E.t+=dt;if(!inn){E.wait=0;if(call<0&&!door&&E.t>2.5)E.st='shut';else if(call>=0&&call!==E.k&&!door&&E.t>2)E.st='shut'}
      else{if(!E.wait&&E.t>.05&&!E.ride)E.dir=E.k===0?1:-1;E.wait+=dt;if(E.wait>(E.ride?3.2:1.3)&&!door&&E.o>=1){E.st='shut';E.next=clamp(E.k+E.dir,0,2);if(E.next===E.k){E.dir*=-1;E.next=E.k+E.dir}}}}
    else if(E.st==='shut'){if(door&&E.o>.25){E.st='open';E.next=undefined}else{E.o=Math.max(0,E.o-dt/.8);if(E.o<=0){if(W.length&&E.next!==undefined){E.ride=true;elGo(E,E.next)}else{E.st='idle';E.ride=false}E.next=undefined;E.wait=0}}}
    else if(E.st==='go'){E.t+=dt;const f=clamp(E.t/E.T,0,1),y=lerp(E.y0,EL.Y[E.to],f*f*f*(10-15*f+6*f*f)),d=y-E.y;E.y=y;for(const F of W){const P=F.P;P.pos.y+=d;if(P.airTop!==undefined)P.airTop+=d;P.gy=(P.gy||0)+d;if(F.isPlayer)for(const v of[camera.position,camL,camT])v.y+=d}
      if(f>=1){E.y=EL.Y[E.to];E.k=E.to;E.st='open';E.t=0;E.wait=0;if(!W.length)E.ride=false}}
    elPut(E)}}
function elGo(E,k){E.to=k;E.y0=E.y;E.t=0;E.T=1.6+Math.abs(EL.Y[k]-E.y)/13;E.st='go'}
function elCols(x,z,fn){for(const E of EL.A)if(Math.abs(E.x-x)<20&&Math.abs(E.z-z)<20){fn(E.F[0]);fn(E.F[1]);for(let k=0;k<3;k++)if(!(E.k===k&&E.o>.75&&E.st!=='go'))fn(E.D[k])}}
// cabins and gates of the stations in view (TN.V, see tnTick)
function elDraw(x,y,z){const T=TN.T;for(const k of'lg')T[k][0].n=T[k][1].n=0;if(EL.L.length&&TN.V)for(let i=0;i<TN.V.length;i+=2){const E=EL.L[TN.S.indexOf(TN.V[i])],lx=E.x-OW2X,lz=E.z-OW2Z,d=Math.hypot(lx-x,lz-z,y-clamp(y,0,84)),near=d<240;
    // the model's doors are at -z and -x; a mirrored half turns the cabin a quarter, so that its two doors change places
    const q=E.m>0,c=q?E.c:E.s,s=q?E.s:-E.c,sg=(E.k===0)===q?1:-1;tnPut(T.l,near,lx,lz,c,s,E.me?2:0,0,E.y,near?E.o*sg:0);
    if(near)for(let k=0;k<3;k++){if(E.me&&k===E.k)continue;const a=k?-6.94:0,b=k?0:-6.94*E.m,X=lx+a*E.c+b*E.s,Z=lz-a*E.s+b*E.c,gc=k?E.s:E.c,gs=k?-E.c:E.s;tnPut(T.g,true,X,Z,gc,gs,0,0,k?EL.Y[k]:.8,E.k===k&&E.st!=='go'?E.o:0)}}
  tnShow(T.l);tnShow(T.g)}
