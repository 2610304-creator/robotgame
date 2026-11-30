// ---------- named districts ----------
// every point of the map belongs to one district; the map shows their names and borders, and the HUD
// announces the district the player drives into
const DSTEM=['푸른숲','햇살','은하수','솔빛','별내','새봄','하늘숲','달빛','물푸레','가람','한빛','늘봄','다솜','미르'];
const DIST=new Map();// name -> {name,kind,sx,sz,n}
function distOf(name,kind){let d=DIST.get(name);if(!d)DIST.set(name,d={name,kind,sx:0,sz:0,n:0});return d}
for(const c of OG.cells){const st=DSTEM[(c.id*5+3)%DSTEM.length];c.dname=c.style==='radial'?st+' 신도시':c.style==='loops'?st+' 마을':st+'동';distOf(c.dname,'org')}
function districtAt(x,z){
  if(x>HALF-1||z>HALF-1||x<-HALF+1||z<-HALF+1)return null;
  for(const c of OG.cells)if(x>=c.X0&&x<=c.X1&&z>=c.Z0&&z<=c.Z1)return c.dname;
  const dc=x-coastX(z);if(dc>-40){if(Math.hypot(x-ISL.x,z-ISL.z)<ISL.r)return'등대섬';return'바다'}
  const g=groundRaw(x,z);if(g>45)return z<-HALF+MTW+400?'북쪽 산':x<-HALF+MTW+400?'서쪽 산':'남쪽 산';
  if(((x-LK.x)/(LK.rx*1.9))**2+((z-LK.z)/(LK.rz*2.2))**2<1)return'호수공원';
  if(Math.hypot(x-AX,z-AZ)<720)return'중앙 업무지구';
  const zn=zoneAt(x,z);
  if(zn==='port')return'컨테이너 항만';if(zn==='ind')return'동부 공업단지';
  if(zn==='coast')return z<PZ0?'해돋이 해변':'남부 해안';
  if(Math.abs(z-RZC)<300&&x<RXB-200)return'강변지구';
  if(zn==='core')return x<AX?(z<AZ?'서북 구도심':'서남 구도심'):(z<AZ?'동북 구도심':'동남 구도심');
  if(zn==='newtown')return'호숫가 신도시';
  if(zn==='farm')return x<0?'서부 농촌':'남부 농촌';
  const a=Math.atan2(z-AZ,x-AX);return a<-2.36||a>2.36?'서부 주택가':a<-.79?'북부 주택가':a<.79?'동부 주택가':'남부 주택가'}
// label positions (centroid of each district) and border lines, sampled on a 100 m grid once
const DBORD=[];{const S=100,N=Math.floor(2*HALF/S),G=new Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-HALF+(i+.5)*S,z=-HALF+(j+.5)*S,n=districtAt(x,z);G[j*N+i]=n;if(!n)continue;const d=distOf(n,'');d.sx+=x;d.sz+=z;d.n++}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=G[j*N+i];if(!a||a==='바다')continue;
    if(i<N-1){const b=G[j*N+i+1];if(b&&b!==a&&b!=='바다')DBORD.push([-HALF+(i+1)*S,-HALF+j*S,-HALF+(i+1)*S,-HALF+(j+1)*S])}
    if(j<N-1){const b=G[(j+1)*N+i];if(b&&b!==a&&b!=='바다')DBORD.push([-HALF+i*S,-HALF+(j+1)*S,-HALF+(i+1)*S,-HALF+(j+1)*S])}}
  // organic cells follow the arterial lines exactly
  for(const c of OG.cells)DBORD.push([c.X0,c.Z0,c.X1,c.Z0],[c.X1,c.Z0,c.X1,c.Z1],[c.X1,c.Z1,c.X0,c.Z1],[c.X0,c.Z1,c.X0,c.Z0])}
const DLABEL=[];for(const d of DIST.values())if(d.n>3)DLABEL.push([d.name,d.sx/d.n,d.sz/d.n,d.kind==='org'?1:0]);
for(const c of OG.cells){const L=DLABEL.find(l=>l[0]===c.dname);if(L){L[1]=c.cx;L[2]=c.cz}}
// entering a district: a short banner under the top bar (open world only, and not while the map is open)
let distCur=null,distCand=null,distHold=0,distEl=null,distHide=0;
function distTick(dt){if(!started||!G.free){if(distEl)distEl.classList.remove("show");distCur=null;return}const p=FIGHTERS[0].P.pos,n=districtAt(p.x,p.z);
  if(!distEl){document.body.insertAdjacentHTML('beforeend','<div id="distBan"><small>지역</small><b></b></div>');distEl=document.getElementById('distBan')}
  if(n!==distCand){distCand=n;distHold=0}else distHold+=dt;
  if(n&&n!==distCur&&distHold>.6&&n!=='바다'){distCur=n;distEl.querySelector('b').textContent=n;distEl.classList.remove('show');void distEl.offsetWidth;distEl.classList.add('show');distHide=3.2}
  if(distHide>0){distHide-=dt;if(distHide<=0)distEl.classList.remove('show')}}
