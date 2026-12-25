// ---------- terrain: mountains along the north, west and south edges, a coast with a port on the east, river, lake, hills ----------
const XE2=330,ZE1=-230,RZ0=597,RZ1=727,RZC=(RZ0+RZ1)/2,RW=RZ1-RZ0,PZ0=1500,PZ1=4300,PQX=6050,TUNW=13,TUNR=8.5,TUNH=13,MTW=1550,WL=-.9;
function coastX(z){const n=6250+260*Math.sin(z*.0011+1.3)+120*Math.sin(z*.0031+.4),t=Math.min(clamp((z-(PZ0-300))/300,0,1),clamp((PZ1+300-z)/300,0,1));return n+(PQX-n)*wSm(t)}
const inPort=z=>z>=PZ0&&z<=PZ1;
function shoreH(d,z){if(inPort(z))return d<0?0:-7.5;if(d<-70)return 0;if(d<0)return -1.25*wSm((d+70)/70);return -1.25-Math.min(6,d*.022)}
const ISL={x:7560,z:ZE1,r:560,h:175};
function islandH(x,z){const dx=(x-ISL.x)/ISL.r,dz=(z-ISL.z)/(ISL.r*.85),d2=dx*dx+dz*dz;if(d2>=1)return -99;return ISL.h*Math.pow(1-d2,1.5)*(.82+.18*vnoise(x*.012,z*.012))-2.5}
const LK={x:-3600,z:-1650,rx:430,rz:260};
function lakeH(x,z){const dx=(x-LK.x)/LK.rx,dz=(z-LK.z)/LK.rz,d2=dx*dx+dz*dz;return d2<1?-3.4*Math.pow(1-d2,.6):0}
const HILLS=[{x:-620,z:250,r:165,h:58},{x:-4950,z:-3550,r:470,h:118},{x:2600,z:5250,r:420,h:96},{x:-2750,z:4850,r:330,h:72},{x:4850,z:-4950,r:380,h:86}],HL=HILLS[0];
function edgeMt(x,z){if(z+HALF>MTW+330&&x+HALF>MTW+330&&HALF-z>MTW+330)return 0;let h=0;
  for(let e=0;e<3;e++){const d=e===0?z+HALF:e===1?x+HALF:HALF-z,al=e===1?z:x,W=MTW+520*(vnoise(al*.0013+e*7.1,e*3.3)-.5);if(d>=W)continue;
    const t=(W-d)/W,m=wSm(Math.min(1,t*1.35)),r=.58+.42*vnoise(x*.0026+e*5,z*.0026-e*2),hh=m*235*r+m*m*26*vnoise(x*.011+e,z*.011-e);if(hh>h)h=hh}
  const dv=Math.abs(z-RZC);if(dv<520)h*=wSm(clamp((dv-95)/420,0,1));
  const dc=x-coastX(z);if(dc>-650)h*=wSm(clamp((-dc-160)/490,0,1));return h}
function hillRaw(x,z){let h=edgeMt(x,z);for(const H of HILLS){const dx=(x-H.x)/H.r,dz=(z-H.z)/H.r,d2=dx*dx+dz*dz;
  if(d2<1){const f=1-d2,v=f*f*H.h*(.86+.14*Math.sin(x*.03)*Math.sin(z*.027))+f*5*vnoise(x*.03+9,z*.03);if(v>h)h=v}}return h}
const RXB=Math.min(coastX(RZ0),coastX(RZC),coastX(RZ1))-70;// the river's built banks end here; beyond, it opens into the sea
function riverH(z){if(z<=RZ0+4||z>=RZ1-4)return null;const a=z-(RZ0+4),b=(RZ1-4)-z;return -2.6*Math.min(1,a/14,b/14)}
// natural ground height (no tunnel cuts)
function groundRaw(x,z){const dc=x-coastX(z);
  if(z>RZ0+4&&z<RZ1-4){const r=riverH(z);return dc>-70?Math.min(r,shoreH(dc,z)):r}
  if(dc>-70){let h=shoreH(dc,z);const i=islandH(x,z);if(i>h)h=i;return h}
  const l=lakeH(x,z);if(l<0)return l;return hillRaw(x,z)}
// expressway tunnels at the four map ends: an open cut from the mountain foot to the portal, then a tube to the map edge
const TUNS=[];
function tunAt(x,z){for(let k=0;k<TUNS.length;k++){const T=TUNS[k],cr=T.ax==='z'?x-T.c:z-T.c;if(cr<=-TUNW||cr>=TUNW)continue;const al=T.ax==='z'?z:x;if(al<T.a0||al>T.a1)continue;return T}return null}
function terrH(x,z,y){if(x>20000)return OW2W.on&&ow2In(x)?ow2Plaza(x,z):0;const T=tunAt(x,z);if(T){const al=T.ax==='z'?z:x;if(al>=T.p0&&al<=T.p1){if(y<TUNR)return 0;return Math.max(TUNH,groundRaw(x,z))}return 0}return groundRaw(x,z)}
function inWater(x,z,y){return y<-.5&&!tunAt(x,z)&&groundRaw(x,z)<-.95}
function mkTun(ax,c,dir){const edge=dir<0?-HALF:HALF,g=(o,al)=>ax==='z'?groundRaw(c+o,al):groundRaw(al,c+o);
  let p=edge;for(let s=0;s<4500;s+=2){const al=edge-dir*s;if(Math.min(g(-TUNW,al),g(0,al),g(TUNW,al))>=TUNH+2)p=al;else break}
  let ft=p;for(let s=Math.abs(p-edge);s<6000;s+=2){const al=edge-dir*s;let mx=-99;for(const o of[-TUNW-6,-TUNW,0,TUNW,TUNW+6])mx=Math.max(mx,g(o,al));if(mx<.02){ft=al;break}}
  const T={ax,c,dir,edge,portal:p,foot:ft,p0:Math.min(edge,p),p1:Math.max(edge,p),a0:Math.min(edge,ft),a1:Math.max(edge,ft)};TUNS.push(T);return T}
const TN_E2N=mkTun('z',XE2,-1),TN_E2S=mkTun('z',XE2,1),TN_E1W=mkTun('x',ZE1,-1),TN_E1E=mkTun('x',ZE1,1);

// ---------- street grid: dense in the old centre, wider blocks further out ----------
function gapAt(p){const a=Math.abs(p);return a<2500?[86,98,110,122]:a<4700?[126,142,158,174]:[184,212,240,268]}
function genLines(forced,skip){const F=forced.slice().sort((a,b)=>a.p-b.p),out=[];
  for(let i=0;i<F.length;i++){out.push(F[i]);if(i===F.length-1)break;let p=F[i].p;const end=F[i+1].p;
    for(;;){const G=gapAt(p+60),gap=G[rnd()*4|0];if(end-(p+gap)<G[0]*.75)break;p+=gap;if(skip&&skip(p))continue;const r=rnd(),o=Math.abs(p)>2500;out.push({p,w:r<(o?.22:.3)?24:r<.62?16:11,k:''})}}
  return out}
let XL,ZL;
withSeed(20261124,()=>{
  XL=genLines([{p:-HALF+14,w:16,k:'edge'},{p:-6000,w:24,k:''},{p:-4500,w:24,k:''},{p:-3000,w:24,k:''},{p:-1500,w:24,k:''},{p:-70,w:24,k:''},{p:84,w:24,k:''},{p:XE2,w:40,k:'E2'},
    {p:1500,w:24,k:''},{p:3000,w:24,k:''},{p:4500,w:24,k:''},{p:PQX-90,w:16,k:''},{p:HALF-14,w:16,k:'edge'}]);
  ZL=genLines([{p:-HALF+14,w:16,k:'edge'},{p:-6000,w:24,k:''},{p:-4500,w:24,k:''},{p:-3000,w:24,k:''},{p:-1500,w:24,k:''},{p:ZE1,w:52,k:'E1'},{p:-70,w:24,k:''},{p:84,w:24,k:''},
    {p:585,w:24,k:'riv'},{p:735,w:16,k:''},{p:1500,w:24,k:''},{p:3000,w:24,k:''},{p:4500,w:24,k:''},{p:6000,w:24,k:''},{p:HALF-14,w:16,k:'edge'}],p=>p>540&&p<780)});
const BRIDGES=new Set();for(const t of[-6550,-5300,-4000,-2700,-1450,-640,-70,640,1500,2700,3900,5100,6100]){let best=null,bd=1e9;
  for(const L of XL){if(L.k==='E2'||L.k==='edge'||BRIDGES.has(L)||L.p>RXB-40)continue;const d=Math.abs(L.p-t);if(d<bd){bd=d;best=L}}if(best&&bd<300){BRIDGES.add(best);best.bridge=true}}
function hillOn(x0,z0,x1,z1){for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)if(hillRaw(x0+(x1-x0)*a/4,z0+(z1-z0)*b/4)>.02)return true;return false}
function seaOn(x0,z0,x1,z1){for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){const z=z0+(z1-z0)*b/4;if(x0+(x1-x0)*a/4-coastX(z)>-85)return true}return false}
function lakeOn(x0,z0,x1,z1){if(LK.x>x0&&LK.x<x1&&LK.z>z0&&LK.z<z1)return true;for(let a=0;a<=4;a++)for(let b=0;b<=4;b++){const dx=(x0+(x1-x0)*a/4-LK.x)/(LK.rx+35),dz=(z0+(z1-z0)*b/4-LK.z)/(LK.rz+35);if(dx*dx+dz*dz<1)return true}return false}
const inTunCut=(ax,c,a0,a1)=>TUNS.some(T=>T.ax===ax&&T.c===c&&a1>T.a0&&a0<T.a1);
// segments: road pieces between intersections; dropped inside mountains/hills (except the expressway tunnel roads), over the river (except bridges), the sea and the lake
const segX=[],segZ=[];
for(let i=0;i<XL.length;i++){segX[i]=[];const L=XL[i];for(let j=0;j<ZL.length-1;j++){const z0=ZL[j].p+ZL[j].w/2,z1=ZL[j+1].p-ZL[j+1].w/2;let ok=true,w=L.w;
  if(ZL[j].k==='riv')ok=!!L.bridge;else{const x0=L.p-L.w/2,x1=L.p+L.w/2;if(seaOn(x0,z0,x1,z1)||lakeOn(x0,z0,x1,z1))ok=false;else if(hillOn(x0,z0,x1,z1)){if(L.k==='E2'&&inTunCut('z',L.p,z0,z1))w=TUNW*2;else ok=false}}
  segX[i][j]=ok?{x0:L.p-w/2,x1:L.p+w/2,z0,z1,w,L,river:ZL[j].k==='riv'}:null}}
for(let j=0;j<ZL.length;j++){segZ[j]=[];const L=ZL[j];for(let i=0;i<XL.length-1;i++){const x0=XL[i].p+XL[i].w/2,x1=XL[i+1].p-XL[i+1].w/2,z0=L.p-L.w/2,z1=L.p+L.w/2;let ok=true,w=L.w;
  if(seaOn(x0,z0,x1,z1)||lakeOn(x0,z0,x1,z1))ok=false;else if(hillOn(x0,z0,x1,z1)){if(L.k==='E1'&&inTunCut('x',L.p,x0,x1))w=TUNW*2;else ok=false}
  segZ[j][i]=ok?{x0,x1,z0:L.p-w/2,z1:L.p+w/2,w,L}:null}}

// ---------- blocks + districts ----------
const BLK=[],BG=[];
for(let i=0;i<XL.length-1;i++){BG[i]=[];for(let j=0;j<ZL.length-1;j++){const x0=XL[i].p+XL[i].w/2,x1=XL[i+1].p-XL[i+1].w/2,z0=ZL[j].p+ZL[j].w/2,z1=ZL[j+1].p-ZL[j+1].w/2;
  const b={i,j,i2:i+1,j2:j+1,x0,x1,z0,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,w:x1-x0,d:z1-z0,type:''};
  if(ZL[j].k==='riv')b.type='river';
  else if(inPort(b.cz)&&x0<PQX-20&&x1>PQX)b.type='quay';
  else if(b.cx-coastX(b.cz)>-40)b.type='sea';
  else if(seaOn(x0,z0,x1,z1))b.type=inPort(b.cz)?'quay':'beach';
  else if(lakeOn(x0,z0,x1,z1))b.type='lake';
  else if(hillOn(x0,z0,x1,z1))b.type='forest';
  BG[i][j]=b;BLK.push(b)}}
function zoneAt(x,z){const dc=x-coastX(z);if(dc>-480)return inPort(z)?'port':'coast';
  if(Math.abs(x)<2500&&Math.abs(z)<2500)return'core';
  if(x>2300&&x<5600&&z>-3600&&z<-900)return'ind';
  if(x>3700&&z>800&&z<PZ1+200)return'port';
  const e=(cx,cz,rx,rz)=>((x-cx)/rx)**2+((z-cz)/rz)**2<1;
  if(e(-3900,-2600,1500,1250)||e(2900,3650,1300,1050)||e(-1500,-4300,950,800))return'newtown';
  if(x<-2400&&z>1800)return'farm';
  if(x>900&&z<-3800)return vnoise(x*.001,z*.001)<.55?'farm':'suburb';
  if(z>4300&&x>-2400&&x<2200)return vnoise(x*.001+3,z*.001)<.5?'farm':'suburb';
  return'suburb'}
// superblocks: drop some minor streets between vertically adjacent blocks (big complexes, farms, yards)
const MCX={farm:2,suburb:2,coast:1,newtown:1};
for(let i=0;i<XL.length-1;i++)for(let j=0;j<ZL.length-2;j++){const a=BG[i][j],b=BG[i][j+1];if(a===b||a.type||b.type||(a.mc||0)>=(MCX[zoneAt(a.cx,a.cz)]||1)||ZL[j+1].k||ZL[j+1].w>16||!segZ[j+1][i])continue;
  const zc=(a.z0+b.z1)/2,pm={farm:.55,newtown:.45,ind:.4,port:.45,suburb:.42,core:.16,coast:.3}[zoneAt(a.cx,zc)]||.16;
  if(Math.hypot(a.cx-AX,zc-AZ)<200||h01(i,j,3)>pm)continue;segZ[j+1][i]=null;a.z1=b.z1;a.d=a.z1-a.z0;a.cz=(a.z0+a.z1)/2;a.j2=j+2;a.m2=true;a.mc=(a.mc||0)+1;b.type='merged';BG[i][j+1]=a}
// ...and some between horizontally adjacent blocks, so block sizes and T-junctions vary in both directions
for(let j=0;j<ZL.length-1;j++)for(let i=0;i<XL.length-2;i++){const a=BG[i][j],b=BG[i+1][j];if(a===b||a.j!==j||b.j!==j||a.j2!==b.j2||a.i2!==i+1||b.i!==i+1||a.type||b.type||(a.hc||0)>=(MCX[zoneAt(a.cx,a.cz)]||1)||XL[i+1].k||XL[i+1].w>16)continue;
  let ok=true;for(let jj=a.j;jj<a.j2;jj++)if(!segX[i+1][jj])ok=false;if(!ok)continue;
  const xc=(a.x0+b.x1)/2,pm={farm:.45,newtown:.32,ind:.35,port:.4,suburb:.45,core:.12,coast:.3}[zoneAt(xc,a.cz)]||.12;
  if(Math.hypot(xc-AX,a.cz-AZ)<250||h01(i,j,8)>pm)continue;for(let jj=a.j;jj<a.j2;jj++){segX[i+1][jj]=null;BG[i+1][jj]=a}
  a.x1=b.x1;a.w=a.x1-a.x0;a.cx=(a.x0+a.x1)/2;a.i2=b.i2;a.mh=true;a.hc=(a.hc||0)+1;b.type='merged'}
function findIdx(L,v){let lo=0,hi=L.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(L[m].p<=v)lo=m;else hi=m-1}return lo}
// rural lots sit on the bare ground (no raised sidewalk pad)
const RURAL={forest:1,merged:1,sea:1,lake:1,beach:1,farm:1,village:1,green:1,solar:1};
function padAt(x,z){if(ORGC){const o=orgPad(x,z);if(o!==undefined)return o}const i=findIdx(XL,x),j=findIdx(ZL,z),b=BG[i]&&BG[i][j];if(!b||x<b.x0||x>b.x1||z<b.z0||z>b.z1)return false;const t=b.type;
  if(RURAL[t])return false;if(t==='river')return z<RZ0+4||z>RZ1-4;if(t==='quay')return x<PQX;return true}

// ---------- decks: expressways, ramps, bridges, garages (walkable surfaces above the ground) ----------
const DK=new Map(),DKS=48,dkKey=(x,z)=>Math.floor((x+HALF)/DKS)*1000+Math.floor((z+HALF)/DKS);
function deckH(s,x,z){const dx=s.bx-s.ax,dz=s.bz-s.az;let t=((x-s.ax)*dx+(z-s.az)*dz)/s.L2;const e=Math.min(.02,1.2/Math.sqrt(s.L2));/* a little past the ends, never more than 1.2 m */if(t<-e||t>1+e)return null;t=clamp(t,0,1);
  const px=s.ax+dx*t,pz=s.az+dz*t;if((x-px)**2+(z-pz)**2>s.w*s.w)return null;return s.ha+(s.hb-s.ha)*t}
function dkAdd(ax,az,ha,bx,bz,hb,w){const s={ax,az,ha,bx,bz,hb,w,L2:(bx-ax)**2+(bz-az)**2||1};
  for(let i=Math.floor((Math.min(ax,bx)-w+HALF)/DKS);i<=Math.floor((Math.max(ax,bx)+w+HALF)/DKS);i++)for(let j=Math.floor((Math.min(az,bz)-w+HALF)/DKS);j<=Math.floor((Math.max(az,bz)+w+HALF)/DKS);j++){const k=i*1000+j;let L=DK.get(k);if(!L)DK.set(k,L=[]);L.push(s)}}
function groundAt(x,z,y){if(x>20000&&CB.on&&!CB.tr&&y>GAV.Y0-3){const f=cbFloor(x,z);if(f>0)return f}/* the city fight asks thousands of times a second: the road answers at once */let g;if(x>20000){if(!(OW2W.on&&ow2In(x)))return 0;g=ow2Plaza(x,z)}else{g=terrH(x,z,y);if(g===0&&padAt(x,z))g=PAD}
  const L=DK.get(dkKey(x,z));if(L)for(const s of L){if(g<-1&&s.ha<20)continue;/* over the sea (09d6l) */const h=deckH(s,x,z);if(h!==null&&h<=y+.8&&h>g)g=h}if(x>20000&&TR.A.length)g=Math.max(g,trTop(x,z,y));return g}

