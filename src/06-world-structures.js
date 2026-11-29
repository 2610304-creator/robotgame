// ---------- district plan: block types, construction site, car parks (their floors are walkable decks), moored ships ----------
const H1=11,H2=18,E1A=-930,E1B=930,E2A=-540,E2B=920,E1R=120,E2R=170;
const hE1=x=>x<E1A||x>E1B?0:Math.min(1,(x-E1A)/E1R,(E1B-x)/E1R)<1?H1*wSm(Math.min(1,(x-E1A)/E1R,(E1B-x)/E1R)):H1;
const hE2=z=>z<E2A||z>E2B?0:H2*wSm(Math.min(1,(z-E2A)/E2R,(E2B-z)/E2R));
let W_CONS=null;
const swOf=b=>Math.min(5.5,Math.max(4,b.w*.06));
function garagePlan(b){const L=lotOf(b,swOf(b)+1.2),ax=L.w>=L.d,lg=ax?L.w:L.d,sh=ax?L.d:L.w;if(lg<78||sh<32)return null;
  const RO=14.4,R=10.8,RI=7.6,FH=5.6,N=3+(h01(b.i,b.j,9)<.5?1:0),len=Math.min(lg-2*RO-9,66),dep=Math.min(sh-6,30),s0=ax?L.x0:L.z0,vc=ax?L.cz:L.cx;
  const u0=s0+5.5,u1=u0+len,lev=[];for(let k=0;k<=N;k++)lev.push(PAD+k*FH);
  return{ax,u0,u1,v0:vc-dep/2,v1:vc+dep/2,hv:vc,hu:u1+1+RO,R,RI,RO,N,FH,lev,th0:PI}}
function garageDecks(g){const W=(u,v)=>g.ax?[u,v]:[v,u];
  for(let k=1;k<=g.N;k++){const h=g.lev[k],D=g.v1-g.v0,nr=Math.ceil(D/7),w=D/(2*nr);
    for(let r=0;r<nr;r++){const vc=g.v0+(2*r+1)*w;for(let u=g.u0;u<g.u1-.01;u+=10){const A=W(u,vc),B=W(Math.min(u+10,g.u1),vc);dkAdd(A[0],A[1],h,B[0],B[1],h,w)}}
    const A=W(g.u1-1,g.hv),B=W(g.hu-g.R,g.hv);dkAdd(A[0],A[1],h,B[0],B[1],h,3.6)}
  const n=g.N*60;for(let q=0;q<n;q++){const t0=q/n,t1=(q+1)/n,a0=g.th0+t0*g.N*2*PI,a1=g.th0+t1*g.N*2*PI;
    const A=W(g.hu+g.R*Math.cos(a0),g.hv+g.R*Math.sin(a0)),B=W(g.hu+g.R*Math.cos(a1),g.hv+g.R*Math.sin(a1));dkAdd(A[0],A[1],PAD+t0*g.N*g.FH,B[0],B[1],PAD+t1*g.N*g.FH,3.35)}}
function typeBlock(b){const d=Math.hypot(b.cx-AX,b.cz-AZ),n=vnoise(b.cx*.0045+3,b.cz*.0045+7),r=rnd(),A=b.w*b.d,art=Math.max(XL[b.i].w,XL[b.i2].w,ZL[b.j].w,ZL[b.j2].w)>=24,z=zoneAt(b.cx,b.cz);b.zone=z;
  if(b.x0<=AX&&b.x1>=AX&&b.z0<=AZ&&b.z1>=AZ)return'plaza';
  const gFit=()=>!!garagePlan(b);
  if(hillOn(b.x0-30,b.z0-30,b.x1+30,b.z1+30)){if(z==='farm')return r<.5?'village':'farm';if(z!=='ind'&&z!=='port'&&z!=='coast')return r<.4?'park':r<.78&&b.w>105&&b.d>105?'lane':'villa'}
  if(z==='core'){
    if(underArc(b))return'parking';
    if(b.z0>=RZ1&&b.z0<RZ1+40)return'park';if(Math.abs(b.z1-(RZ0-24))<2&&r<.75)return'apt';
    if(!W_CONS&&d<260&&d>120&&A>5000)return'cons';
    if(r<.07)return'park';if(r<.11&&A>7000)return'school';if(r<.125)return'parking';if(r<.16&&gFit())return'garage';if(r<.19&&art&&A<12000)return'gas';
    if(b.cx>420&&b.cz>250&&b.cz<RZ0&&b.cx<1600)return'ind';
    if(b.cz>RZ1)return n<.55?'apt':'villa';
    if(d<380)return'down';if(d<560)return n<.3?'apt':'comm';
    if(r<.24&&art&&d<1500)return'down';
    if(d>1400&&A>15000&&Math.min(b.w,b.d)>100&&n>.4&&n<.58)return'lane';
    return n<.4?'apt':n<.62?'villa':'comm'}
  if(z==='newtown'){if(r<.07)return'park';if(r<.14&&A>7000)return'school';if(r<.2)return'comm';if(r<.24&&gFit())return'garage';if(r<.27&&A>9000)return'mart';return'apt'}
  if(z==='ind'){if(r<.42)return'ind';if(r<.72)return'whs';if(r<.84&&A>9000)return'tank';if(r<.92)return'parking';return'gas'}
  if(z==='port'){if(r<.55)return'cont';if(r<.85)return'whs';if(r<.93)return'parking';return'tank'}
  if(z==='coast'){if(r<.25)return'hotel';if(r<.45)return'park';if(r<.6)return'comm';if(r<.73&&A>15000&&Math.min(b.w,b.d)>100)return'lane';if(r<.85)return'villa';return'apt'}
  if(z==='farm'){if(r<.12)return'village';if(r<.24)return'green';if(r<.29&&A>12000)return'solar';return'farm'}
  if(r<.06)return'park';if(r<.1&&A>7000)return'school';if(r<.135&&gFit())return'garage';if(r<.17&&art&&A<12000)return'gas';if(r<.2)return'parking';
  if(A>36000&&r<.85&&Math.min(b.w,b.d)>120)return'lane';if(r<.25&&A>9000)return'mart';if(r<.37)return'comm';if(r<.63&&A>15000&&Math.min(b.w,b.d)>100)return'lane';if(r<.74)return'villa';return n<.5?'apt':'villa'}
for(const b of BLK){if(b.type)continue;b.type=withSeed(hseed(b.i,b.j,5),()=>typeBlock(b));
  // superblocks are too big for a car park, a petrol station, a school or a mart: they become neighbourhoods (or yards)
  if(b.w*b.d>30000&&{parking:1,gas:1,school:1,mart:1}[b.type])b.type=b.zone==='ind'||b.zone==='port'?'whs':b.zone==='newtown'?'apt':Math.min(b.w,b.d)>120?'lane':'villa';
  if(b.type==='cons'){const L=lotOf(b,swOf(b)+1.2);W_CONS={x0:L.x0+4,x1:L.x0+L.w*.6,z0:L.z0+4,z1:L.z1-4}}
  if(b.type==='garage'){b.gar=garagePlan(b);if(b.gar)garageDecks(b.gar);else b.type='parking'}}
// a container ship along the quay wherever the quay block is long enough; its deck is walkable
for(const b of BLK)if(b.type==='quay'&&b.d>150&&h01(b.i,b.j,21)<.75){const Ln=Math.min(190,b.d-30),S={x:PQX+24,z:b.cz,L:Ln};b.ship=S;
  for(const o of[-9.3,0,9.3])dkAdd(S.x+o,S.z-Ln/2+1,5,S.x+o,S.z+Ln/2-1,5,4.7)}
// expressway corridors: the planted medians are needed before the piers are placed
for(let i=0;i<XL.length;i++)if(XL[i].k==='E2')for(let j=0;j<ZL.length-1;j++){const s=segX[i][j];if(s&&!s.river)markSeg(s,true,XL[i].p,[crossZ(j,i),crossZ(j+1,i)])}
for(let j=0;j<ZL.length;j++)if(ZL[j].k==='E1')for(let i=0;i<XL.length-1;i++){const s=segZ[j][i];if(s)markSeg(s,false,ZL[j].p,[crossX(i,j),crossX(i+1,j)])}
PLAN=false;

{const rg=new THREE.BufferGeometry();const g={p:[],n:[],u:[]};// gable roof prism, ridge along z, base 1x1 at y 0..1 (built locally: gbTri now routes into chunk sinks)
 const tri=(a,b,c,ua,ub,uc,want)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(want&&nx*want[0]+ny*want[1]+nz*want[2]<0){const t=b;b=c;c=t;const tu=ub;ub=uc;uc=tu;nx=-nx;ny=-ny;nz=-nz}const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   g.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);g.n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);g.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1])};
 const v=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[0,1,-.5],[0,1,.5]];const Q=(a,b,c,d,n)=>{tri(v[a],v[b],v[c],[0,0],[1,0],[1,1],n);tri(v[a],v[c],v[d],[0,0],[1,1],[0,1],n)};
 Q(0,3,5,4,[-1,1,0]);Q(2,1,4,5,[1,1,0]);tri(v[0],v[4],v[1],[0,0],[.5,1],[1,0],[0,0,-1]);tri(v[3],v[2],v[5],[0,0],[1,0],[.5,1],[0,0,1]);
 rg.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));rg.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));WG.roof=rg}
// ---------- precomputed structures (expressways, bridges, tunnels, port) are routed to their chunks once ----------
let PRE=null;const _wsd=seed;seed=4242;BUCKETS=new Map();
// ---------- expressways ----------
// built like real urban elevated roads: deck over the boulevard median, piers only in the median and never in an
// intersection, ramps that are solid embankments while low, and ramps that join through a widened lane + taper.
function hwyPts(ax,az,bx,bz,hf,step=10){const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/step)),P=[];for(let k=0;k<=n;k++){const t=k/n;P.push({x:ax+(bx-ax)*t,z:az+(bz-az)*t,h:hf(t*L,L)})}return P}
function deckReg(P,w){for(let k=0;k<P.length-1;k++)dkAdd(P[k].x,P[k].z,P[k].h,P[k+1].x,P[k+1].z,P[k+1].h,w)}
const inCross=(x,z,pad=3)=>{for(const L of XL)if(Math.abs(x-L.p)<L.w/2+pad&&!(L.k==='E2'&&Math.abs(z-ZE1)>40))return true;for(const L of ZL)if(Math.abs(z-L.p)<L.w/2+pad&&!(L.k==='E1'&&Math.abs(x-XE2)>40))return true;return false};
// barrier along a polyline at lateral offset o (number or function of arc length), skipping `gaps` ranges
function barrier(P,o,gaps=[]){const L=plLen(P),tot=L[L.length-1],of=typeof o==='function'?o:()=>o;let ranges=[[0,tot]];
  for(const [g0,g1] of gaps){const nr=[];for(const [a,b] of ranges){if(g1<=a||g0>=b){nr.push([a,b]);continue}if(g0>a)nr.push([a,g0]);if(g1<b)nr.push([g1,b])}ranges=nr}
  for(const [a,b] of ranges){if(b-a<1)continue;const Q=[];for(let s=a;;s=Math.min(b,s+5)){const p=plAt(P,L,s),oo=of(s);Q.push({x:p.x+p.lx*oo,z:p.z+p.lz*oo,h:p.h,lx:p.lx,lz:p.lz});if(s>=b)break}
    gbStrip('conc',Q,-.3,.3,1.05,1/4,h=>h);
    for(const [idx,dir] of[[0,-1],[Q.length-1,1]]){const p=Q[idx],q=Q[idx-dir]||p,dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1;
      const a=[p.x-p.lx*.3,p.h-.02,p.z-p.lz*.3],b=[p.x+p.lx*.3,p.h-.02,p.z+p.lz*.3];gbQuad(gb('conc'),a,b,[b[0],p.h+1.05,b[2]],[a[0],p.h+1.05,a[2]],[0,0],[.15,0],[.15,.26],[0,.26],[dx/l,0,dz/l])}
    for(let k=0;k<Q.length-1;k++){const A=Q[k],B=Q[k+1],h0=Math.min(A.h,B.h)-.4,h1=Math.max(A.h,B.h)+1.1;
      if(Math.abs(A.x-B.x)<.3||Math.abs(A.z-B.z)<.3)addCol({x0:Math.min(A.x,B.x)-.35,x1:Math.max(A.x,B.x)+.35,z0:Math.min(A.z,B.z)-.35,z1:Math.max(A.z,B.z)+.35,h:h1,y0:h0});
      else{const n=Math.ceil(Math.hypot(B.x-A.x,B.z-A.z)/1.6);for(let q=0;q<=n;q++)addCol({cx:A.x+(B.x-A.x)*q/n,cz:A.z+(B.z-A.z)*q/n,r:.5,h:h1,y0:h0})}}}}
// deck slab; segments lower than `solidBelow` sit on a solid embankment (retaining walls to the ground, end wall where it lifts off)
function deck(P,w,thick,solidBelow){gbStrip('asph',P,-w,w,0,1/8);gbStrip('conc',P,-w,w,0,1/4,h=>Math.max(-.05,h-thick),true);deckReg(P,w);
  const solid=k=>(P[k].h+P[k+1].h)/2<solidBelow;let k=0;
  while(k<P.length-1){if(!solid(k)){k++;continue}let e=k;while(e<P.length-1&&solid(e))e++;const Q=P.slice(k,e+1);
    gbStrip('conc',Q,-w,w,-thick,1/4,()=>-.05,true);
    for(const idx of[k,e]){const p=P[idx],la=plLat(P,idx),y=p.h-thick;if(y<=.1)continue;const a=[p.x-la[0]*w,-.05,p.z-la[1]*w],b=[p.x+la[0]*w,-.05,p.z+la[1]*w];
      const dir=idx===k?-1:1,dx=(P[Math.min(P.length-1,idx+1)].x-P[Math.max(0,idx-1)].x),dz=(P[Math.min(P.length-1,idx+1)].z-P[Math.max(0,idx-1)].z),l=Math.hypot(dx,dz)||1;
      gbQuad(gb('conc'),a,b,[b[0],y,b[2]],[a[0],y,a[2]],[0,0],[2*w/4,0],[2*w/4,y/4],[0,y/4],[dir*dx/l,0,dir*dz/l])}
    k=e}
  for(let k=0;k<P.length-1;k++){const A=P[k],B=P[k+1],hm=Math.min(A.h,B.h),xa=Math.abs(A.z-B.z)<Math.abs(A.x-B.x);
    const x0=xa?Math.min(A.x,B.x):Math.min(A.x,B.x)-w,x1=xa?Math.max(A.x,B.x):Math.max(A.x,B.x)+w,z0=xa?Math.min(A.z,B.z)-w:Math.min(A.z,B.z),z1=xa?Math.max(A.z,B.z)+w:Math.max(A.z,B.z);
    if(solid(k))addCol({x0,x1,z0,z1,h:hm-.35,y0:-1});else addCol({x0,x1,z0,z1,h:hm,y0:hm-thick-.2,cam:true})}}
// widened lane + taper bolted to a main deck between arc lengths: ext(s) = extra width beyond the deck edge W on `side`
function auxLane(P,W,side,s0,s1,ext,thick=1.4){const L=plLen(P),g=gb('asph'),c=gb('conc');let prev=null;const Wi=W-.5;
  const s1e=ext(s1)>1?s1+.8:s1;for(let s=Math.max(0,s0-.8);;s=Math.min(s1e,s+4)){const p=plAt(P,L,s),e=Math.max(0,ext(clamp(s,s0,s1)));const cur={p,e,s,i:[p.x+p.lx*side*Wi,p.h-.012,p.z+p.lz*side*Wi],o:[p.x+p.lx*side*(W+e),p.h-.012,p.z+p.lz*side*(W+e)]};
    if(prev){gbQuad(g,prev.i,cur.i,cur.o,prev.o,[prev.i[0]/8,prev.i[2]/8],[cur.i[0]/8,cur.i[2]/8],[cur.o[0]/8,cur.o[2]/8],[prev.o[0]/8,prev.o[2]/8],UP);
      const yb=p.h-thick,po=prev.o,co=cur.o;gbQuad(c,po,co,[co[0],yb,co[2]],[po[0],yb,po[2]],[prev.s/4,po[1]/4],[s/4,co[1]/4],[s/4,yb/4],[prev.s/4,yb/4],[p.lx*side,0,p.lz*side]);
      gbQuad(c,[prev.i[0],yb,prev.i[2]],[cur.i[0],yb,cur.i[2]],[co[0],yb,co[2]],[po[0],yb,po[2]],[0,0],[1,0],[1,1],[0,1],[0,-1,0]);
      const em=(prev.e+cur.e)/2;if(em>.4){const ox=p.lx*side*(W+em/2),oz=p.lz*side*(W+em/2);dkAdd(prev.p.x+ox,prev.p.z+oz,prev.p.h,p.x+ox,p.z+oz,p.h,Math.min(prev.e,cur.e)/2);
        const cx=(prev.p.x+p.x)/2+ox,cz=(prev.p.z+p.z)/2+oz;addCol({cx,cz,r:Math.max(1,em/2),h:p.h,y0:p.h-thick-.2,cam:true})}}
    prev=cur;if(s>=s1e)break}
  barrier(P,s=>side*(W+Math.max(0,ext(s))-.3),[[0,s0],[s1,1e9]]);
  gbDashed('white',plSub(P,L,s0,s1,4),side*W,.18,4,4,.012);
  const full=[];for(let s=s0;s<=s1;s+=4)if(ext(s)>8)full.push(s);if(full.length>1)gbLine('white',plSub(P,L,full[0],full[full.length-1],4),side*(W+ext(full[0])-.9),.18,.012)}
const onMedian=(x,z)=>MEDR.some(m=>x>m.x0+1.4&&x<m.x1-1.4&&z>m.z0+1.4&&z<m.z1-1.4);
function piers(P,step,wide,yOff=1.4,mode='median'){const L=plLen(P),tot=L[L.length-1];const ok=p=>mode==='median'?onMedian(p.x,p.z):padAt(p.x,p.z)&&!inCross(p.x,p.z,1);
  for(let s=step/2;s<tot;s+=step){let p=plAt(P,L,s);
  if(p.h<6.5)continue;let tries=0;while(!ok(p)&&tries<10){s+=3;p=plAt(P,L,s);tries++}if(!ok(p)||s>=tot||p.h<6.5)continue;
  const yb=p.h-yOff,base=riverH(p.z)!==null?-2.6:0;wI('conc',p.x,(yb+base)/2,p.z,2.2,yb-base,2.2,0xc4c0b8);wI('conc',p.x,yb-.7,p.z,wide,1.4,2.6,0xbab6ae,Math.atan2(p.lx,p.lz)+PI/2);
  if(wide>10)for(const sd of[-1,1])wI('conc',p.x+p.lx*sd*(wide/2-.8),yb-1.6,p.z+p.lz*sd*(wide/2-.8),1.4,.6,2.4,0xbab6ae,Math.atan2(p.lx,p.lz)+PI/2);
  colBox(p.x-1.1,p.z-1.1,p.x+1.1,p.z+1.1,yb-.2,base-1)}}
function hwyLights(P,o,step){const L=plLen(P),tot=L[L.length-1];for(let s=step/2;s<tot;s+=step){const p=plAt(P,L,s);if(p.h<2)continue;const x=p.x+p.lx*o,z=p.z+p.lz*o;
  wI('cylM',x,p.h+6,z,.26,12,.26,0x6a7078);for(const sd of[-1,1]){wI('metal',x+p.lx*sd*1.3,p.h+11.9,z+p.lz*sd*1.3,Math.abs(p.lx)>.5?2.6:.14,.14,Math.abs(p.lx)>.5?.14:2.6,0x6a7078);
    wI('emis',x+p.lx*sd*2.5,p.h+11.75,z+p.lz*sd*2.5,Math.abs(p.lx)>.5?.8:.3,.05,Math.abs(p.lx)>.5?.3:.8,0xfff2d6)}}}
function hwyMarks(P,w,median){if(median){gbLine('yel',P,-.75,.15,.012);gbLine('yel',P,.75,.15,.012)}gbLine('white',P,w-.9,.18,.012);gbLine('white',P,-(w-.9),.18,.012);
  const m=median?.8:0;for(let o=m+3.6;o<w-2;o+=3.6){gbDashed('white',P,o,.15,4,6,.012);if(median||o>0)gbDashed('white',P,-o,.15,4,6,.012)}}
// transparent noise barrier on top of an edge barrier (posts outside the barrier, framed panels)
function soundWall(P,o,s0,s1){const L=plLen(P),sg=Math.sign(o);for(let s=s0;s<s1;s+=5){const p=plAt(P,L,s),q=plAt(P,L,s+5);const oo=o+sg*.38,x=(p.x+q.x)/2+p.lx*oo,z=(p.z+q.z)/2+p.lz*oo,h=(p.h+q.h)/2,ry=Math.atan2(q.x-p.x,q.z-p.z);
  wI('glassP',x,h+3.1,z,.12,3.8,5,0x7fb8c2,ry);wI('metal',x,h+5.05,z,.22,.18,5,0x56606a,ry);wI('metal',p.x+p.lx*oo,h+2.9,p.z+p.lz*oo,.22,4.4,.22,0x56606a)}}
function gantry(P,s,w,cells){const L=plLen(P),p=plAt(P,L,s),dx=-p.lz,dz=p.lx;for(const sd of[-1,1])wI('metal',p.x+p.lx*sd*(w+.35),p.h+3.8,p.z+p.lz*sd*(w+.35),.4,7.6,.4,0x7a8088);
  wI('metal',p.x,p.h+7.4,p.z,Math.abs(p.lx)>.5?2*w+1:.5,.5,Math.abs(p.lx)>.5?.5:2*w+1,0x7a8088);
  cells.forEach((c,k)=>{const o=(k-(cells.length-1)/2)*7.5;for(const sd of[-1,1])gbSign('sign',p.x+p.lx*o+dx*sd*.32,p.h+6.4,p.z+p.lz*o+dz*sd*.32,dx*sd,dz*sd,6.8,1.7,c,4,16)})}
const W1=11,W2=11,AUXE=8.8;
const E1=hwyPts(E1A,ZE1,E1B,ZE1,s=>hE1(E1A+s)),E2=hwyPts(XE2,E2A,XE2,E2B,s=>hE2(E2A+s));
const e1s=x=>x-E1A,e2s=z=>z-E2A;
// slip ramps beside E1: south = on-ramp for eastbound, north = off-ramp for westbound. Foot on the curb-side lanes, solid while low,
// then on columns, joining E1 through a widened lane and a taper. The foot is placed so the solid part never blocks a cross street.
const RL=140,SOLID=6.2,ramps=[];
function rampFoot(target){const segs=[];for(let i=0;i<XL.length-1;i++){const a=XL[i].p+XL[i].w/2+4,b=XL[i+1].p-XL[i+1].w/2-4;if(b-a>80)segs.push([a,b])}
  segs.sort((u,v)=>Math.abs((u[0]+u[1])/2-target)-Math.abs((v[0]+v[1])/2-target));return segs.length?segs[0][0]:target}
for(const [side,target] of[[1,-560],[-1,430]]){const xf=rampFoot(target);const P=[];
  const tS=.55;for(let k=0;k<=28;k++){const t=k/28,u=wSm(t);P.push({x:xf+RL*t,z:ZE1+side*(t<tS?21.55:21.55-6.15*wSm((t-tS)/(1-tS))),h:H1*u})}
  deck(P,4.4,1.2,SOLID);hwyMarks(P,4.4,false);barrier(P,side*4.1);barrier(P,-side*4.1);
  {const L=plLen(P),tot=L[L.length-1];for(let q=tot*tS+14;q<tot-4;q+=22){let p=plAt(P,L,q),t2=0;while(inCross(p.x,p.z,2)&&t2<6){q+=3;p=plAt(P,L,q);t2++}if(inCross(p.x,p.z,2)||q>=tot)continue;
    const yb=p.h-1.2,zi=p.z-side*4.4,zc=ZE1+side*27.8,zm=(zi+zc)/2,len=Math.abs(zc-zi)+1.2;
    wI('conc',p.x,yb-.6,zm,1.6,1.2,len,0xc4c0b8);wI('conc',p.x,(yb-1.2)/2,zc,1.4,yb-1.2,1.4,0xc4c0b8);colBox(p.x-.7,zc-.7,p.x+.7,zc+.7,yb-1.3)}}
  ramps.push({side,s0:e1s(xf+RL),s1:e1s(xf+RL+40),s2:e1s(xf+RL+95)})}
deck(E1,W1,1.4,H1-.3);hwyMarks(E1,W1,true);hwyLights(E1,0,48);barrier(E1,0);
const g1N=[],g1S=[];for(const r of ramps)(r.side>0?g1S:g1N).push([r.s0,r.s2]);
// connector: leaves eastbound E1 (south side) and climbs onto southbound E2 (west side)
const CS0=e1s(ARC.cx)-40,CS1=e1s(ARC.cx);g1S.push([CS0-55,CS1]);
barrier(E1,-(W1-.3),g1N);barrier(E1,W1-.3,g1S);
for(const r of ramps)auxLane(E1,W1,r.side,r.s0,r.s2,s=>s<r.s1?AUXE:AUXE*(1-(s-r.s1)/(r.s2-r.s1)));
auxLane(E1,W1,1,CS0-55,CS1,s=>s<CS0?AUXE*(s-(CS0-55))/55:AUXE);
piers(E1,32,22);
soundWall(E1,-(W1-.3),e1s(-760),e1s(-440));
for(const x of[-700,-150,640])gantry(E1,e1s(x),W1,[32+((x+1000)>>4)%4,33,36]);
// E2
deck(E2,W2,1.4,H2-.3);hwyMarks(E2,W2,true);hwyLights(E2,0,48);barrier(E2,0);
const CZ=ARC.cz;barrier(E2,-(W2-.3));barrier(E2,W2-.3,[[e2s(CZ),e2s(CZ+95)]]);
auxLane(E2,W2,1,e2s(CZ),e2s(CZ+95),s=>s<e2s(CZ+40)?AUXE:AUXE*(1-(s-e2s(CZ+40))/55));
piers(E2,32,22);
for(const z of[RZ0+22,RZ0+52,RZ1-52,RZ1-22]){wI('conc',XE2,(H2-1.4-2.6)/2,z,22,H2-1.4+2.6,3.2,0xc4c0b8);colBox(XE2-11,z-1.6,XE2+11,z+1.6,H2-1.6,-4)}
{const pz=(RZ0+RZ1)/2;for(const sd of[-1,1]){const px=XE2+sd*12.8;wI('conc',px,(70-2.6)/2,pz,2.6,72.6,4.2,0xe2e0da);colBox(px-1.3,pz-2.1,px+1.3,pz+2.1,72,-4);
   for(let k=1;k<=8;k++)for(const dir of[-1,1]){const ax=px,ay=66-k*1.2,az=pz,bx=XE2+sd*10.4,by=H2+.6,bz=pz+dir*k*13;const v=new V3(bx-ax,by-ay,bz-az),l=v.length();
     wIq('metal',new V3((ax+bx)/2,(ay+by)/2,(az+bz)/2),new Q4().setFromUnitVectors(new V3(0,1,0),v.normalize()),.12,l,.12,0xeeeeee)}}
 wI('conc',XE2,69,pz,28,2,3,0xe2e0da);wI('conc',XE2,H2-2.2,pz,28,1.6,3.4,0xe2e0da)}
for(const z of[-420,360,700])gantry(E2,e2s(z),W2,[34+((z+1000)>>4)%3,32,37]);
soundWall(E2,W2-.3,e2s(180),e2s(520));soundWall(E2,-(W2-.3),e2s(-40),e2s(300));
{const P=[];for(let k=0;k<=20;k++){const a=-PI/2+k/20*PI/2;P.push({x:ARC.cx+Math.cos(a)*ARC.r,z:ARC.cz+Math.sin(a)*ARC.r,h:H1+(H2-H1)*wSm(k/20),lx:-Math.cos(a),lz:-Math.sin(a)})}
 deck(P,4.4,1.2,0);hwyMarks(P,4.4,false);barrier(P,4.1);barrier(P,-4.1);piers(P,20,6,1.2,'off');
 // gore: fill the wedge between the connector's inner edge and the main deck edge until they are well apart
 const L=plLen(P),tot=L[L.length-1],g=gb('asph'),c=gb('conc');
 for(const [from,dir] of[[0,1],[tot,-1]]){let prev=null;for(let q=0;q<=60;q+=3){const p=plAt(P,L,from+dir*q),I={x:p.x-p.lx*3.9,z:p.z-p.lz*3.9,h:p.h-.012};
     const F=dir>0?{x:I.x,z:ZE1+W1-.5,h:H1-.012}:{x:XE2-W2+.5,z:I.z,h:H2-.012};const gap=Math.hypot(I.x-F.x,I.z-F.z);const cur={I,F};
     if(prev){const a=[prev.I.x,prev.I.h,prev.I.z],b=[I.x,I.h,I.z],cc=[F.x,F.h,F.z],d=[prev.F.x,prev.F.h,prev.F.z];
       gbQuad(g,a,b,cc,d,[a[0]/8,a[2]/8],[b[0]/8,b[2]/8],[cc[0]/8,cc[2]/8],[d[0]/8,d[2]/8],UP);
       gbQuad(c,[a[0],a[1]-1.2,a[2]],[b[0],b[1]-1.2,b[2]],[cc[0],cc[1]-1.2,cc[2]],[d[0],d[1]-1.2,d[2]],[0,0],[1,0],[1,1],[0,1],[0,-1,0])}
     prev=cur;if(gap>16)break}}hwyLights(P,4.1,40)}

// ---------- river bridges (arterials) ----------
for(const Lb of BRIDGES){const w=Lb.w/2;const P=hwyPts(Lb.p,RZ0,Lb.p,RZ1,(s,L)=>3.4*Math.sin(PI*s/L),8);
  gbStrip('asph',P,-w,w,0,1/8);gbStrip('conc',P,-w-.4,w+.4,0,1/4,h=>h-1.3,true);deckReg(P,w);gbStrip('pave',P,w-2.2,w,.15,1/4,h=>h);gbStrip('pave',P,-w,-w+2.2,.15,1/4,h=>h);
  gbLine('yel',P,.15,.15,.012);gbLine('yel',P,-.15,.15,.012);for(const o of[3.5,-3.5,7,-7])gbDashed('white',P,o,.15,3,5,.012);
  for(const sd of[-1,1]){const L=plLen(P);const S=plSub(P,L,0,L[L.length-1],8);gbStrip('metal',S,sd*w-.1,sd*w+.1,1.15,1,h=>h+.15);
    for(let k=0;k<S.length-1;k++){const A=S[k],B=S[k+1];addCol({x0:Lb.p+sd*w-.3,x1:Lb.p+sd*w+.3,z0:Math.min(A.z,B.z),z1:Math.max(A.z,B.z),h:Math.max(A.h,B.h)+1.3,y0:Math.min(A.h,B.h)-.5})}
    for(let z=RZ0+13;z<RZ1;z+=26){const h=3.4*Math.sin(PI*(z-RZ0)/RW);lamp(Lb.p+sd*(w-.4),z,-sd,0,h+.15,8)}}
  for(let z=RZ0+26;z<RZ1-10;z+=26){const h=3.4*Math.sin(PI*(z-RZ0)/RW)-1.3;wI('conc',Lb.p,(h-2.6)/2,z,2*w-4,h+2.6,2.4,0xaaa69e);colBox(Lb.p-w+2,z-1.2,Lb.p+w-2,z+1.2,h-.1,-4)}}

// observation tower on the hill park
{const top=hillRaw(HL.x,HL.z);wI('conc',HL.x,top+3,HL.z,14,6,14,0xd8d4cc);wI('cyl',HL.x,top+50,HL.z,5,94,5,0xe8e6e0);wI('cyl',HL.x,top+92,HL.z,17,9,17,0xdedad2);wI('cyl',HL.x,top+97,HL.z,13,2,13,0x6a7a8a);
 wI('glassP',HL.x,top+92,HL.z,17.3,3,17.3,0x9fc0d8);wI('cylM',HL.x,top+118,HL.z,1.2,40,1.2,0xc8392a);wI('emis',HL.x,top+138.5,HL.z,.8,.8,.8,0xff4a3a);colCirc(HL.x,HL.z,7.5,top+6,top-2);colCirc(HL.x,HL.z,2.6,top+140,top)}

// ---------- the expressways end in tunnels at the map edge ----------
// open cut from the mountain foot to the portal (retaining walls follow the terrain mesh edge), then a lit tube that ends
// at a closed bulkhead right at the edge of the map.
const TG=8;// terrain grid step (global, aligned to the chunk grid)
function buildTunnel(T){const P=(cr,al)=>T.ax==='z'?[T.c+cr,al]:[al,T.c+cr],tw=TUNW,ax=T.ax;
  const BX=(c0,a0,c1,a1,y0,y1,f,k='conc')=>{const A=P(c0,a0),B=P(c1,a1);let ff=f;if(ax==='x'){ff=(f&1)|(f&2)|(f&4?16:0)|(f&8?32:0)|(f&16?4:0)|(f&32?8:0)}
    gbBox(k,Math.min(A[0],B[0]),y0,Math.min(A[1],B[1]),Math.max(A[0],B[0]),y1,Math.max(A[1],B[1]),k==='tunL'?1:1/4,ff)};
  const CB=(c0,a0,c1,a1,h,y0,cam)=>{const A=P(c0,a0),B=P(c1,a1);colBox(Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[0],B[0]),Math.max(A[1],B[1]),h,y0,cam)};
  const Q=(c0,a0,y0a,y0b,c1,a1,y1a,y1b,nC,nA)=>{const A=P(c0,a0),B=P(c1,a1),n=ax==='z'?[nC,0,nA]:[nA,0,nC];gbQuad('conc',[A[0],y0a,A[1]],[B[0],y1a,B[1]],[B[0],y1b,B[1]],[A[0],y0b,A[1]],[0,0],[1,0],[1,1],[0,1],n)};
  const g=(cr,al)=>{const p=P(cr,al);return groundRaw(p[0],p[1])};
  const a0=T.p0,a1=T.p1,out=-T.dir;// out: along-direction pointing from the tube towards the city
  // tube: side walls, ceiling, light strips, ceiling lamps
  BX(-tw-1,a0,-tw,a1,0,TUNR,4);BX(tw,a0,tw+1,a1,0,TUNR,8);BX(-tw,a0,tw,a1,TUNR,TUNR+.8,2);
  BX(-tw+.02,a0,-tw+.05,a1,1.2,1.4,4,'tunL');BX(tw-.05,a0,tw-.02,a1,1.2,1.4,8,'tunL');
  for(let a=a0+3;a<a1-3;a+=7)for(const o of[-5,5]){const p=P(o,a);wI('emis',p[0],TUNR-.08,p[1],ax==='z'?.5:3.2,.1,ax==='z'?3.2:.5,0xffd9a0)}
  CB(-tw-1,a0,-tw,a1,TUNR);CB(tw,a0,tw+1,a1,TUNR);CB(-tw,a0,tw,a1,TUNR+.8,TUNR,true);
  // portal frame + sign
  const pa=T.portal;BX(-tw-2.5,pa-1,-tw,pa+1,0,TUNH+1.5,63);BX(tw,pa-1,tw+2.5,pa+1,0,TUNH+1.5,63);BX(-tw,pa-1,tw,pa+1,TUNR,TUNH+1.5,63);
  {const p=P(0,pa+out*1.02),n=ax==='z'?[0,out]:[out,0];gbSign('sign',p[0],TUNR+2.2,p[1],n[0],n[1],9,2.25,34,4,16)}
  // mountain face above the portal: from the lintel up to the roof mesh edge, on the roof mesh's columns
  {const cs=[-tw];for(let x=Math.ceil((T.c-tw+HALF)/TG)*TG-HALF;x<T.c+tw;x+=TG)if(x>T.c-tw+.01)cs.push(x-T.c);cs.push(tw);
   for(let k=0;k<cs.length-1;k++){const ha=Math.max(TUNH,g(cs[k],pa))+.08,hb=Math.max(TUNH,g(cs[k+1],pa))+.08;Q(cs[k],pa,TUNR,ha,cs[k+1],pa,TUNR,hb,0,out)}}
  // cut walls between the portal and the foot, on the side-mesh rows (global grid) with the portal row interpolated
  {const lo=Math.min(pa,T.foot),hi=Math.max(pa,T.foot),rows=[lo];for(let a=Math.ceil((lo+HALF)/TG)*TG-HALF;a<hi;a+=TG)if(a>lo+.01)rows.push(a);rows.push(hi);
   const gi=(cr,a)=>{const r0=Math.floor((a+HALF)/TG)*TG-HALF,r1=r0+TG,t=(a-r0)/TG;return g(cr,r0)+(g(cr,r1)-g(cr,r0))*t};
   for(const sd of[-1,1]){const cr=sd*tw;for(let k=0;k<rows.length-1;k++){const ra=rows[k],rb=rows[k+1],ha=Math.max(0,gi(cr,ra))+.08,hb=Math.max(0,gi(cr,rb))+.08;if(ha<.2&&hb<.2)continue;
     Q(cr,ra,-.1,ha,cr,rb,-.1,hb,-sd,0)}}}
  // bulkhead at the map edge
  {const ae=T.edge-T.dir*7;BX(-tw,ae-.5,tw,ae+.5,0,TUNR,63);CB(-tw,ae-.5,tw,ae+.5,TUNR);
   for(let k=-3;k<=3;k++){const p=P(k*3.4,ae+out*.55);wI('conc',p[0],1.1,p[1],ax==='z'?1.7:.06,.8,ax==='z'?.06:1.7,k%2?0x1a1a1a:0xf2c230)}
   const p=P(0,ae+out*.56),n=ax==='z'?[0,out]:[out,0];gbSign('sign',p[0],4.6,p[1],n[0],n[1],8,2,SG_STOP,4,16);
   for(const o of[-9,9]){const q=P(o,ae+out*.6);wI('emis',q[0],3.2,q[1],.5,.5,.5,0xff3a2a)}}}
for(const T of TUNS)buildTunnel(T);
// E1 east: a sea bridge from the end of the boulevard to the island, then into the island tunnel
{const jE=ZL.findIndex(L=>L.k==='E1');let xa=null;for(let i=XL.length-2;i>=0;i--){const s=segZ[jE][i];if(s){xa=XL[i+1].p+XL[i+1].w/2;break}}
 const T=TN_E1E,xb=T.foot+10,W=12,hf=x=>x<xa+110?9*wSm(clamp((x-xa)/110,0,1)):x<xb-110?9:x<xb?9*wSm(clamp((xb-x)/110,0,1)):0;
 const P=hwyPts(xa,ZE1,HALF-4,ZE1,s=>hf(xa+s),10);
 deck(P,W,1.4,2.5);hwyMarks(P,W,true);barrier(P,0);barrier(P,W-.3);barrier(P,-(W-.3));
 const Pl=P.filter(p=>p.x<T.portal-24);if(Pl.length>1)hwyLights(Pl,0,48);
 {const L=plLen(P),tot=L[L.length-1];for(let s=16;s<tot;s+=32){const p=plAt(P,L,s);if(p.h<6.5)continue;const yb=p.h-1.4,base=Math.min(0,groundRaw(p.x,p.z))-1;
   wI('conc',p.x,(yb+base)/2,p.z,2.4,yb-base,2.4,0xc4c0b8);wI('conc',p.x,yb-.7,p.z,2.6,1.4,2*W,0xbab6ae);colBox(p.x-1.2,p.z-1.2,p.x+1.2,p.z+1.2,yb-.2,base-1)}}}
// port: a straight quay wall with a capping beam
for(let z=PZ0;z<PZ1;z+=32){const z1=Math.min(PZ1,z+32);gbQuad('conc',[PQX,-7.6,z],[PQX,-7.6,z1],[PQX,PAD,z1],[PQX,PAD,z],[z/4,-1.9],[z1/4,-1.9],[z1/4,0],[z/4,0],[1,0,0]);gbBox('conc',PQX-1,PAD,z,PQX+.02,PAD+.25,z1,1/4,1|4)}
PRE=BUCKETS;BUCKETS=null;seed=_wsd;


