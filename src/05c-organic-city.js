// ---------- organic districts ----------
// Arterial super-cells in the suburbs / new towns lose their minor grid streets and get a curvilinear network instead,
// the way real (and Cities: Skylines) suburbs grow: gently warped grids, garden cities with rings + radials and
// roundabouts, and crescent loops with cul-de-sacs. The building generators stay the same: the free land between the
// new roads is packed with axis-aligned lots that are built exactly like ordinary blocks.
var ORGC=null;// set once the organic cells exist (padAt checks it)
const OG={cells:[],roads:[],rbs:[],culs:[],lots:[],juncs:[],chunkRoads:new Map(),chunkLots:new Map(),hash:new Map(),cellOf:new Map()};
const OHS=32,ohKey=(x,z)=>Math.floor((x+HALF)/OHS)*8192+Math.floor((z+HALF)/OHS);
const OSW=3.3;// sidewalk width along organic roads
const ochKey=(x,z)=>Math.floor((x+HALF)/CS)*1024+Math.floor((z+HALF)/CS);

// ----- polyline helpers -----
function orgResample(raw,step,closed){const L=[0];for(let k=1;k<raw.length;k++)L.push(L[k-1]+Math.hypot(raw[k].x-raw[k-1].x,raw[k].z-raw[k-1].z));
  const tot=L[L.length-1],n=Math.max(1,Math.round(tot/step)),P=[];let k=1;
  for(let q=0;q<=n;q++){const s=tot*q/n;while(k<L.length-1&&L[k]<s)k++;const t=(s-L[k-1])/((L[k]-L[k-1])||1),a=raw[k-1],b=raw[k];P.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:0,s})}
  if(closed){P[P.length-1].x=P[0].x;P[P.length-1].z=P[0].z}
  for(let q=0;q<P.length;q++){let a=P[Math.max(0,q-1)],b=P[Math.min(P.length-1,q+1)];if(closed){a=P[q===0?P.length-2:q-1];b=P[q===P.length-1?1:q+1]}
    const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;P[q].tx=dx/l;P[q].tz=dz/l;P[q].lx=-dz/l;P[q].lz=dx/l}
  return P}
// Catmull-Rom through control points -> dense raw points
function orgSpline(C,closed,per=10){const out=[],n=C.length,m=closed?n:n-1;
  for(let i=0;i<m;i++){const p0=C[closed?(i-1+n)%n:Math.max(0,i-1)],p1=C[i],p2=C[(i+1)%n],p3=C[closed?(i+2)%n:Math.min(n-1,i+2)];
    for(let q=0;q<per;q++){const t=q/per,t2=t*t,t3=t2*t;
      out.push({x:.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),z:.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3)})}}
  out.push(closed?{x:C[0].x,z:C[0].z}:{x:C[n-1].x,z:C[n-1].z});return out}
function segDist(px,pz,a,b){const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;let t=((px-a.x)*dx+(pz-a.z)*dz)/l2;t=t<0?0:t>1?1:t;const x=a.x+dx*t,z=a.z+dz*t;return[Math.hypot(px-x,pz-z),t]}
function segX2(a,b,c,d){const r1=b.x-a.x,r2=b.z-a.z,s1=d.x-c.x,s2=d.z-c.z,den=r1*s2-r2*s1;if(Math.abs(den)<1e-9)return null;
  const t=((c.x-a.x)*s2-(c.z-a.z)*s1)/den,u=((c.x-a.x)*r2-(c.z-a.z)*r1)/den;if(t<0||t>1||u<0||u>1)return null;return[t,u]}
function orgMinDist(P,roads,skipEnds){let m=1e9;for(let q=0;q<P.length;q++){if(skipEnds&&(q<skipEnds||q>P.length-1-skipEnds))continue;const p=P[q];
  for(const r of roads){if(p.x<r.bx0-60||p.x>r.bx1+60||p.z<r.bz0-60||p.z>r.bz1+60)continue;const R=r.P,h=r.w/2,g=m+h;let g2=g>0?g*g:0;
      // squared distances; a piece whose ends both lie further off along one axis than the best so far cannot be nearer
      for(let k=0,A=R[0];k<R.length-1;k++){const B=R[k+1],ax=A.x-p.x,bx=B.x-p.x,az=A.z-p.z,bz=B.z-p.z;A=B;const gx=ax>0&&bx>0?Math.min(ax,bx):ax<0&&bx<0?Math.max(ax,bx):0,gz=az>0&&bz>0?Math.min(az,bz):az<0&&bz<0?Math.max(az,bz):0;if(gx*gx>=g2||gz*gz>=g2)continue;
        const dx=bx-ax,dz=bz-az;let t=-(ax*dx+az*dz)/(dx*dx+dz*dz||1);t=t<0?0:t>1?1:t;const x=ax+dx*t,z=az+dz*t,q=x*x+z*z;if(q<g2)g2=q}
      if(g2<(g>0?g*g:0))m=Math.sqrt(g2)-h}}return m}

// ----- roads -----
function orgRoad(cell,raw,w,kind,closed=false){const P=orgResample(raw,6,closed);if(P.length<2)return null;
  let bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;for(const p of P){bx0=Math.min(bx0,p.x);bx1=Math.max(bx1,p.x);bz0=Math.min(bz0,p.z);bz1=Math.max(bz1,p.z)}
  const R={id:OG.roads.length,cell,w,kind,closed,P,tot:P[P.length-1].s,bx0,bx1,bz0,bz1,J:[],side:null,mark:null,endA:null,endB:null};OG.roads.push(R);cell.roads.push(R);return R}
function inInner(c,x,z,m=0){return x>c.x0+m&&x<c.x1-m&&z>c.z0+m&&z<c.z1-m}

// warped grid: streets follow a smooth displacement field, a few end in T-junctions
function genWarp(c,R){const us=[],vs=[];for(let u=c.x0+125+R()*55;u<c.x1-125;u+=145+R()*55)us.push(u);for(let v=c.z0+125+R()*55;v<c.z1-125;v+=145+R()*55)vs.push(v);
  const A=24+R()*22,f1=2*PI/(620+R()*420),f2=2*PI/(240+R()*140),p1=R()*6.3,p2=R()*6.3,p3=R()*6.3;
  const dX=(u,z)=>A*Math.sin(z*f1+p1+u*.0016)+A*.32*Math.sin(z*f2+p2-u*.003),dZ=(v,x)=>A*Math.sin(x*f1+p3+v*.0016)+A*.32*Math.sin(x*f2+p1+v*.0021);
  const xv=(u,z)=>u+dX(u,z),zh=(v,x)=>v+dZ(v,x);
  const cross=(u,v)=>{let z=v;for(let q=0;q<8;q++)z=zh(v,xv(u,z));return{x:xv(u,z),z}};
  const mu=us.length>>1,mv=vs.length>>1;
  us.forEach((u,k)=>{let za=c.z0,zb=c.z1;if(k!==mu&&vs.length>2&&R()<.3){const m=1+(R()*(vs.length-2)|0),cp=cross(u,vs[m]);if(R()<.5)za=cp.z;else zb=cp.z}
    const raw=[];for(let z=za;z<zb;z+=3)raw.push({x:xv(u,z),z});raw.push({x:xv(u,zb),z:zb});orgRoad(c,raw,k===mu?16:11,'warp')});
  vs.forEach((v,k)=>{let xa=c.x0,xb=c.x1;if(k!==mv&&us.length>2&&R()<.3){const m=1+(R()*(us.length-2)|0),cp=cross(us[m],v);if(R()<.5)xa=cp.x;else xb=cp.x}
    const raw=[];for(let x=xa;x<xb;x+=3)raw.push({x,z:zh(v,x)});raw.push({x:xb,z:zh(v,xb)});orgRoad(c,raw,k===mv?16:11,'warp')});
  // a roundabout where the two collectors cross
  if(us.length&&vs.length){const p=cross(us[mu],vs[mv]);OG.rbs.push({cell:c,x:p.x,z:p.z,R:22,Ri:10,big:true})}}

// garden city: a central roundabout, two rings and a rounded-square outer ring tied together by radial avenues
function genRadial(c,R){const cx=(c.x0+c.x1)/2+(R()-.5)*90,cz=(c.z0+c.z1)/2+(R()-.5)*90,hw=Math.min(c.x1-c.x0,c.z1-c.z0)/2;
  OG.rbs.push({cell:c,x:cx,z:cz,R:32,Ri:17,big:true,mon:true});
  const ring=(r,amp,ph,w)=>{const C=[];for(let k=0;k<24;k++){const a=k/24*2*PI,rr=r*(1+amp*Math.sin(3*a+ph));C.push({x:cx+Math.cos(a)*rr,z:cz+Math.sin(a)*rr})}return orgRoad(c,orgSpline(C,true,8),w,'ring',true)};
  const r1=hw*.3,r2=hw*.6;ring(r1,.04,R()*6,16);ring(r2,.06,R()*6,11);
  // outer ring: rounded square
  {const ax=(c.x1-c.x0)/2-120,az=(c.z1-c.z0)/2-120,C=[],ox=(c.x0+c.x1)/2,oz=(c.z0+c.z1)/2;for(let k=0;k<48;k++){const a=k/48*2*PI,co=Math.cos(a),si=Math.sin(a);
      C.push({x:ox+Math.sign(co)*Math.pow(Math.abs(co),.4)*ax,z:oz+Math.sign(si)*Math.pow(Math.abs(si),.4)*az})}orgRoad(c,orgSpline(C,true,6),11,'ring',true)}
  // radials from the centre to the boundary arterials, slightly bowed
  const n=R()<.5?6:8,a0=R()*PI;for(let k=0;k<n;k++){const a=a0+k*2*PI/n+(R()-.5)*.2,dx=Math.cos(a),dz=Math.sin(a);
    let t=1e9;if(dx>1e-3)t=Math.min(t,(c.x1-cx)/dx);if(dx<-1e-3)t=Math.min(t,(c.x0-cx)/dx);if(dz>1e-3)t=Math.min(t,(c.z1-cz)/dz);if(dz<-1e-3)t=Math.min(t,(c.z0-cz)/dz);
    const bow=(R()-.5)*90,raw=[];for(let q=0;q<=Math.ceil(t/3);q++){const s=Math.min(t,q*3),f=s/t,o=bow*Math.sin(PI*f)*(f<.25?f/.25:1);raw.push({x:cx+dx*s-dz*o,z:cz+dz*s+dx*o})}
    orgRoad(c,raw,k%2?11:16,'radial')}}

// crescent loops: two winding collectors meet at a roundabout; U-shaped loop streets and cul-de-sacs hang off them
function genLoops(c,R){const W=c.x1-c.x0,D=c.z1-c.z0,mx=(c.x0+c.x1)/2+(R()-.5)*W*.2,mz=(c.z0+c.z1)/2+(R()-.5)*D*.2;
  const A=60+R()*70,B=60+R()*70,fa=2*PI/(W*(.7+R()*.5)),fb=2*PI/(D*(.7+R()*.5)),pa=R()*6,pb=R()*6;
  const ra=[],rb=[];for(let x=c.x0;x<c.x1;x+=3)ra.push({x,z:mz+A*Math.sin((x-mx)*fa+pa)*Math.min(1,(x-c.x0)/180,(c.x1-x)/180)});ra.push({x:c.x1,z:mz});
  for(let z=c.z0;z<c.z1;z+=3)rb.push({x:mx+B*Math.sin((z-mz)*fb+pb)*Math.min(1,(z-c.z0)/180,(c.z1-z)/180),z});rb.push({x:mx,z:c.z1});
  const S1=orgRoad(c,ra,16,'spine'),S2=orgRoad(c,rb,16,'spine'),SP=[S1,S2];
  for(const sg of[-1,1]){const oz=mz+sg*D*(.3+R()*.05),A2=40+R()*50,ph=R()*6,raw=[];for(let x=c.x0;x<c.x1;x+=3)raw.push({x,z:oz+A2*Math.sin((x-mx)*fa*1.3+ph)*Math.min(1,(x-c.x0)/180,(c.x1-x)/180)});raw.push({x:c.x1,z:oz});SP.push(orgRoad(c,raw,11,'spine'))}
  for(const sg of[-1,1]){const ox=mx+sg*W*(.3+R()*.05),A2=40+R()*50,ph=R()*6,raw=[];for(let z=c.z0;z<c.z1;z+=3)raw.push({x:ox+A2*Math.sin((z-mz)*fb*1.3+ph)*Math.min(1,(z-c.z0)/180,(c.z1-z)/180),z});raw.push({x:ox,z:c.z1});SP.push(orgRoad(c,raw,11,'spine'))}
  {let best=null;for(let k=0;k<S1.P.length-1;k++)for(let q=0;q<S2.P.length-1;q++){const h=segX2(S1.P[k],S1.P[k+1],S2.P[q],S2.P[q+1]);if(h){const a=S1.P[k],b=S1.P[k+1];best={x:a.x+(b.x-a.x)*h[0],z:a.z+(b.z-a.z)*h[0]};break}}
    if(best)OG.rbs.push({cell:c,x:best.x,z:best.z,R:24,Ri:11,big:true})}
  const placed=()=>c.roads.concat();
  for(const S of SP)for(const sd of[-1,1]){let s=100+R()*60;
    while(s<S.tot-160){const span=110+R()*70,dep=80+R()*50,ok=tryLoop(c,S,s,span,dep,sd,R,placed());s+=ok?span+70+R()*60:60}}
  // cul-de-sacs off the collectors where there is still room
  for(const S of SP)for(const sd of[-1,1])for(let s=100+R()*80;s<S.tot-100;s+=70+R()*70){if(R()<.5)continue;const len=55+R()*45,k=Math.round(s/6),p=S.P[Math.min(k,S.P.length-1)];
    const raw=[];for(let q=0;q<=len;q+=3){const bend=Math.sin(q/len*PI*.5)*(R()<.5?1:-1)*0;raw.push({x:p.x+p.lx*sd*q+p.tx*bend,z:p.z+p.lz*sd*q+p.tz*bend})}
    const P=orgResample(raw,6,false);if(!P.every(q=>inInner(c,q.x,q.z,40)))continue;if(orgMinDist(P,placed().filter(q=>q!==S),0)<34||orgMinDist(P,[S],4)<20)continue;
    const r=orgRoad(c,raw,11,'cul');const e=r.P[r.P.length-1];OG.culs.push({cell:c,x:e.x,z:e.z,R:10,road:r})}}
function tryLoop(c,S,s,span,dep,sd,R,others){for(let tr=0;tr<3;tr++,dep*=.78){if(dep<50)return false;
    const at=u=>{const k=Math.min(S.P.length-1,Math.max(0,Math.round(u/6)));return S.P[k]},a=at(s),b=at(s+span),C=[{x:a.x,z:a.z}];
    for(const f of[.0,.2,.5,.8,1]){const p=at(s+span*f),o=dep*(f===0||f===1?.55:f===.5?1.06:.95);C.push({x:p.x+p.lx*sd*o,z:p.z+p.lz*sd*o})}C.push({x:b.x,z:b.z});
    const raw=orgSpline(C,false,8),P=orgResample(raw,6,false);if(!P.every(q=>inInner(c,q.x,q.z,35)))continue;
    if(orgMinDist(P,others.filter(r=>r!==S),0)<32)continue;if(orgMinDist(P,[S],8)<22)continue;orgRoad(c,raw,11,'loop');return true}return false}

// ----- junctions, roundabouts and per-segment masks -----
function orgJunctions(c){const B=new Map(),bk=(x,z)=>Math.floor(x/24)*65536+Math.floor(z/24);
  for(const r of c.roads)for(let k=0;k<r.P.length-1;k++){const a=r.P[k],b=r.P[k+1];for(let i=Math.floor(Math.min(a.x,b.x)/24);i<=Math.floor(Math.max(a.x,b.x)/24);i++)for(let j=Math.floor(Math.min(a.z,b.z)/24);j<=Math.floor(Math.max(a.z,b.z)/24);j++){const key=i*65536+j;let L=B.get(key);if(!L)B.set(key,L=[]);L.push([r,k])}}
  const J=[],addJ=(x,z,r1,s1,r2,s2)=>{for(const rb of OG.rbs)if(rb.cell===c&&Math.hypot(x-rb.x,z-rb.z)<rb.R+4)return;
    for(const j of J)if(Math.hypot(j.x-x,j.z-z)<6){if(!j.R.some(e=>e.r===r1))j.R.push({r:r1,s:s1});if(!j.R.some(e=>e.r===r2))j.R.push({r:r2,s:s2});return}
    J.push({x,z,R:[{r:r1,s:s1},{r:r2,s:s2}]})};
  for(const L of B.values())for(let p=0;p<L.length;p++)for(let q=p+1;q<L.length;q++){const [r1,k1]=L[p],[r2,k2]=L[q];if(r1===r2)continue;
    const h=segX2(r1.P[k1],r1.P[k1+1],r2.P[k2],r2.P[k2+1]);if(!h)continue;const a=r1.P[k1],b=r1.P[k1+1];
    addJ(a.x+(b.x-a.x)*h[0],a.z+(b.z-a.z)*h[0],r1,a.s+(b.s-a.s)*h[0],r2,r2.P[k2].s+(r2.P[k2+1].s-r2.P[k2].s)*h[1])}
  // T-junctions: a road end that stops on another road
  for(const r of c.roads)if(!r.closed)for(const end of[0,1]){const e=end?r.P[r.P.length-1]:r.P[0];if(!inInner(c,e.x,e.z,2))continue;
    let best=null,bd=3;for(const o of c.roads){if(o===r)continue;for(let k=0;k<o.P.length-1;k++){const [d,t]=segDist(e.x,e.z,o.P[k],o.P[k+1]);if(d<bd){bd=d;best=[o,o.P[k].s+(o.P[k+1].s-o.P[k].s)*t]}}}
    if(best)addJ(e.x,e.z,r,end?r.tot:0,best[0],best[1])}
  for(const j of J){j.w=Math.max(...j.R.map(e=>e.r.w));OG.juncs.push(j)}
  c.J=J}
function orgMasks(r){const n=r.P.length-1,side=new Uint8Array(n),mark=new Uint8Array(n),c=r.cell;
  const exclude=(x,z,rad,radM)=>{for(let k=0;k<n;k++){const a=r.P[k],b=r.P[k+1],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,d=Math.hypot(mx-x,mz-z);if(d<rad)side[k]=1;if(d<radM)mark[k]=1}};
  for(const j of c.J){const me=j.R.find(e=>e.r===r);if(!me)continue;let w=0;for(const e of j.R)if(e.r!==r)w=Math.max(w,e.r.w);exclude(j.x,j.z,w/2+OSW+r.w*.35+4,w/2+OSW+r.w*.35+7)}
  for(const rb of OG.rbs)if(rb.cell===c)exclude(rb.x,rb.z,rb.R+OSW+.5,rb.R+5);
  for(const cu of OG.culs)if(cu.road===r)exclude(cu.x,cu.z,cu.R+OSW+.5,cu.R+4);
  // ends on the boundary arterials: the sidewalk band of the cell edge takes over
  for(const end of[0,1]){if(r.closed)break;const e=end?r.P[n]:r.P[0];if(inInner(c,e.x,e.z,2))continue;exclude(e.x,e.z,OSW+2,8)}
  r.side=side;r.mark=mark}

// ----- lots: pack axis-aligned blocks into the land between the roads -----
function orgLots(c,R){const g=4,nx=Math.ceil((c.x1-c.x0)/g),nz=Math.ceil((c.z1-c.z0)/g),occ=new Uint8Array(nx*nz),cell=(i,j)=>j*nx+i;
  const block=(x,z,rad)=>{const i0=Math.max(0,Math.floor((x-rad-c.x0)/g)),i1=Math.min(nx-1,Math.floor((x+rad-c.x0)/g)),j0=Math.max(0,Math.floor((z-rad-c.z0)/g)),j1=Math.min(nz-1,Math.floor((z+rad-c.z0)/g));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const cx=c.x0+(i+.5)*g,cz=c.z0+(j+.5)*g;if(Math.hypot(cx-x,cz-z)<rad+g*.71)occ[cell(i,j)]=1}};
  for(const r of c.roads){const rad=r.w/2+OSW+1;for(let k=0;k<r.P.length-1;k++){const a=r.P[k],b=r.P[k+1];for(let t=0;t<=1;t+=.5)block(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,rad)}}
  for(const rb of OG.rbs)if(rb.cell===c)block(rb.x,rb.z,rb.R+OSW+1);
  for(const cu of OG.culs)if(cu.cell===c)block(cu.x,cu.z,cu.R+OSW+1);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x0=c.x0+i*g,z0=c.z0+j*g;if(x0<c.x0+OSW+1||x0+g>c.x1-OSW-1||z0<c.z0+OSW+1||z0+g>c.z1-OSW-1)occ[cell(i,j)]=1}
  // regions of free land
  const reg=new Int32Array(nx*nz).fill(-1),regs=[];
  for(let s=0;s<nx*nz;s++){if(occ[s]||reg[s]>=0)continue;const id=regs.length,st=[s],list=[];reg[s]=id;
    while(st.length){const q=st.pop();list.push(q);const i=q%nx,j=(q/nx)|0;for(const [a,b] of[[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){if(a<0||b<0||a>=nx||b>=nz)continue;const t=cell(a,b);if(!occ[t]&&reg[t]<0){reg[t]=id;st.push(t)}}}
    regs.push(list)}
  const out=[];
  for(let id=0;id<regs.length;id++){const list=regs[id];if(list.length<80)continue;let i0=1e9,i1=-1,j0=1e9,j1=-1;for(const q of list){const i=q%nx,j=(q/nx)|0;i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j)}
    const w=i1-i0+1,h=j1-j0+1;
    for(let pass=0;pass<14;pass++){// largest free rectangle (histogram method)
      const H=new Int32Array(w);let best=null;
      for(let j=0;j<h;j++){for(let i=0;i<w;i++){const q=cell(i0+i,j0+j);H[i]=reg[q]===id&&!occ[q]?H[i]+1:0}
        const st=[];for(let i=0;i<=w;i++){const v=i<w?H[i]:0;while(st.length&&H[st[st.length-1]]>=v){const top=st.pop(),hh=H[top],left=st.length?st[st.length-1]+1:0,ww=i-left,ar=hh*ww;
            if(hh>=7&&ww>=7&&(!best||ar>best.ar))best={ar,i:left,j:j-hh+1,w:ww,h:hh}}st.push(i)}}
      if(!best||best.ar*g*g<1200)break;
      // keep lots to a sane size: very long strips are cut down
      let bw=best.w,bh=best.h;const maxS=Math.round(220/g);if(bw>maxS)bw=maxS;if(bh>maxS)bh=maxS;
      const bi=best.i+((best.w-bw)>>1),bj=best.j+((best.h-bh)>>1);
      for(let i=bi-1;i<=bi+bw;i++)for(let j=bj-1;j<=bj+bh;j++){const a=i0+i,b=j0+j;if(a<0||b<0||a>=nx||b>=nz)continue;occ[cell(a,b)]=2}
      const x0=c.x0+(i0+bi)*g,z0=c.z0+(j0+bj)*g,x1=x0+bw*g,z1=z0+bh*g;out.push({x0,z0,x1,z1})}}
  c.occ=occ;c.g=g;c.nx=nx;c.nz=nz;return out}
function orgType(c,L,R){const A=L.w*L.d,mn=Math.min(L.w,L.d),hw=Math.min(c.x1-c.x0,c.z1-c.z0)/2,dc=Math.hypot(L.cx-(c.x0+c.x1)/2,L.cz-(c.z0+c.z1)/2)/hw,r=R(),nt=c.zone==='newtown';
  if(mn<44||A<3200)return r<.62?'villa':r<.9?'park':'parking';
  let t;
  if(c.style==='radial'){if(dc<.32)t=r<.34?'comm':r<.5&&A>9000?'mart':r<.62&&A>7000?'school':r<.82?'park':'hotel';
    else if(dc<.66)t=r<.6?'apt':r<.72?'comm':r<.8?'park':r<.86&&A>7000?'school':'villa';
    else t=r<.42?'villa':r<.62&&A>15000&&mn>100?'lane':r<.85?'apt':'park'}
  else{t=r<(nt?.2:.36)?'villa':r<(nt?.55:.52)?'apt':r<.64&&A>15000&&mn>100?'lane':r<.74?'comm':r<.82?'park':r<.86&&A>7000?'school':r<.9&&A>9000?'mart':r<.94?'parking':'villa'}
  if(A>30000&&{parking:1,gas:1,school:1,mart:1,hotel:1}[t])t=mn>110?'lane':'villa';return t}

// ----- choose the cells -----
withSeed(20261130,()=>{
  const OFX=[-6000,-4500,-3000,-1500,-70,84,XE2,1500,3000,4500,PQX-90],OFZ=[-6000,-4500,-3000,-1500,ZE1,-70,84,585,735,1500,3000,4500,6000];
  const li=(L,p)=>L.findIndex(l=>Math.abs(l.p-p)<.5),OKZ={suburb:1,newtown:1};
  for(let a=0;a<OFX.length-1;a++)for(let q=0;q<OFZ.length-1;q++){const ia=li(XL,OFX[a]),ib=li(XL,OFX[a+1]),ja=li(ZL,OFZ[q]),jb=li(ZL,OFZ[q+1]);if(ia<0||ib<0||ja<0||jb<0)continue;
    const X0=XL[ia].p,X1=XL[ib].p,Z0=ZL[ja].p,Z1=ZL[jb].p;if(X1-X0<1000||Z1-Z0<1000)continue;
    if(XL[ia].k||XL[ib].k||ZL[ja].k||ZL[jb].k)continue;
    let ok=true,nOK=0,zc={};for(let u=0;u<=4;u++)for(let v=0;v<=4;v++){const z=zoneAt(X0+(X1-X0)*u/4,Z0+(Z1-Z0)*v/4);zc[z]=(zc[z]||0)+1;if(OKZ[z])nOK++;else if(z!=='core'&&z!=='farm')ok=false}
    if(!ok||nOK<15)continue;
    for(let i=ia;i<ib&&ok;i++)for(let j=ja;j<jb;j++){const b=BG[i][j];if(!b||(b.type&&b.type!=='merged')){ok=false;break}}if(!ok)continue;
    for(let j=ja;j<jb&&ok;j++)if(!segX[ia][j]||!segX[ib][j])ok=false;for(let i=ia;i<ib&&ok;i++)if(!segZ[ja][i]||!segZ[jb][i])ok=false;if(!ok)continue;
    for(let x=X0;x<=X1&&ok;x+=40)for(let z=Z0;z<=Z1;z+=40)if(hillRaw(x,z)>.02||groundRaw(x,z)<-.02){ok=false;break}if(!ok)continue;
    const c={id:OG.cells.length,ia,ib,ja,jb,X0,X1,Z0,Z1,x0:X0+XL[ia].w/2,x1:X1-XL[ib].w/2,z0:Z0+ZL[ja].w/2,z1:Z1-ZL[jb].w/2,zone:(zc.newtown||0)>=8?'newtown':'suburb',roads:[],J:[],lots:[]};
    c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2;OG.cells.push(c)}
  // styles: new towns become garden cities, the rest alternate between warped grids and crescent loops
  const RS=prng(777);for(const c of OG.cells)c.style=c.zone==='newtown'?'radial':RS()<.5?'loops':'warp';
  if(!OG.cells.some(c=>c.style==='radial')&&OG.cells.length){let b=OG.cells[0];for(const c of OG.cells)if(Math.hypot(c.cx-2900,c.cz-3650)<Math.hypot(b.cx-2900,b.cz-3650))b=c;b.style='radial'}
  for(const c of OG.cells){
    // the minor grid inside the cell disappears; its blocks are replaced by the organic lots
    for(let i=c.ia+1;i<c.ib;i++)for(let j=c.ja;j<c.jb;j++)segX[i][j]=null;
    for(let j=c.ja+1;j<c.jb;j++)for(let i=c.ia;i<c.ib;i++)segZ[j][i]=null;
    for(let i=c.ia;i<c.ib;i++)for(let j=c.ja;j<c.jb;j++){const b=BG[i][j];if(b){b.type='merged';b.orgCell=c}}
    const R=prng(hseed(c.ia,c.ja,901));
    ({warp:genWarp,radial:genRadial,loops:genLoops})[c.style](c,R);
    orgJunctions(c);for(const r of c.roads)orgMasks(r);
    // dead ends inside the cell get a turning circle
    for(const r of c.roads)if(!r.closed&&r.kind!=='cul')for(const end of[0,1]){const e=end?r.P[r.P.length-1]:r.P[0];if(!inInner(c,e.x,e.z,4))continue;
      if(c.J.some(j=>Math.hypot(j.x-e.x,j.z-e.z)<8)||OG.rbs.some(rb=>rb.cell===c&&Math.hypot(rb.x-e.x,rb.z-e.z)<rb.R+4))continue;OG.culs.push({cell:c,x:e.x,z:e.z,R:10,road:r});orgMasks(r)}
    const LR=prng(hseed(c.ia,c.ja,902));let n=0;
    for(const q of orgLots(c,LR)){const b={i:4000+c.id,j:n++,x0:q.x0,x1:q.x1,z0:q.z0,z1:q.z1,cx:(q.x0+q.x1)/2,cz:(q.z0+q.z1)/2,w:q.x1-q.x0,d:q.z1-q.z0,type:'',zone:c.zone,org:c};
      b.i2=b.i;b.j2=b.j;b.type=orgType(c,b,LR);c.lots.push(b);OG.lots.push(b)}}
  // indexes: road segments by 32 m bucket (ground queries), road segment ranges + lots per chunk (building)
  for(const r of OG.roads)for(let k=0;k<r.P.length-1;k++){const a=r.P[k],b=r.P[k+1],m=r.w/2+OSW+1;
    for(let i=Math.floor((Math.min(a.x,b.x)-m+HALF)/OHS);i<=Math.floor((Math.max(a.x,b.x)+m+HALF)/OHS);i++)for(let j=Math.floor((Math.min(a.z,b.z)-m+HALF)/OHS);j<=Math.floor((Math.max(a.z,b.z)+m+HALF)/OHS);j++){const key=i*8192+j;let L=OG.hash.get(key);if(!L)OG.hash.set(key,L=[]);L.push(r,k)}
    const e=r.w/2+OSW+14,keys=new Set();for(const [x,z] of[[Math.min(a.x,b.x)-e,Math.min(a.z,b.z)-e],[Math.max(a.x,b.x)+e,Math.min(a.z,b.z)-e],[Math.min(a.x,b.x)-e,Math.max(a.z,b.z)+e],[Math.max(a.x,b.x)+e,Math.max(a.z,b.z)+e]])keys.add(ochKey(x,z));
    for(const key of keys){let M=OG.chunkRoads.get(key);if(!M)OG.chunkRoads.set(key,M=new Map());let ks=M.get(r);if(!ks)M.set(r,ks=[]);ks.push(k)}}
  for(const b of OG.lots){for(let i=Math.floor((b.x0-6+HALF)/CS);i<=Math.floor((b.x1+6+HALF)/CS);i++)for(let j=Math.floor((b.z0-6+HALF)/CS);j<=Math.floor((b.z1+6+HALF)/CS);j++){const key=i*1024+j;let L=OG.chunkLots.get(key);if(!L)OG.chunkLots.set(key,L=[]);L.push(b)}}
  for(const c of OG.cells)for(let i=Math.floor((c.X0+HALF)/CS);i<=Math.floor((c.X1+HALF)/CS);i++)for(let j=Math.floor((c.Z0+HALF)/CS);j<=Math.floor((c.Z1+HALF)/CS);j++){const key=i*1024+j;let L=OG.cellOf.get(key);if(!L)OG.cellOf.set(key,L=[]);L.push(c)}
  ORGC=OG.cells.length?OG:null});

// ground query: undefined = not organic land; true = raised (sidewalks, lots, islands); false = road level
function orgPad(x,z){const L=OG.cellOf.get(ochKey(x,z));if(!L)return undefined;let c=null;for(const q of L)if(x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1){c=q;break}if(!c)return undefined;
  let side=false;const H=OG.hash.get(ohKey(x,z));
  if(H)for(let q=0;q<H.length;q+=2){const r=H[q],k=H[q+1],d=segDist(x,z,r.P[k],r.P[k+1])[0];if(d<r.w/2)return false;if(d<r.w/2+OSW)side=true}
  for(const rb of OG.rbs){if(rb.cell!==c)continue;const d=Math.hypot(x-rb.x,z-rb.z);if(d<rb.Ri)return true;if(d<rb.R)return false;if(d<rb.R+OSW)side=true}
  for(const cu of OG.culs){if(cu.cell!==c)continue;const d=Math.hypot(x-cu.x,z-cu.z);if(d<cu.R)return false;if(d<cu.R+OSW)side=true}
  if(side)return true;
  if(x<c.x0+OSW||x>c.x1-OSW||z<c.z0+OSW||z>c.z1-OSW)return true;
  const LL=OG.chunkLots.get(ochKey(x,z));if(LL)for(const b of LL)if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1)return true;
  return false}

// ----- chunk geometry -----
const ORY=.015,ODY=.03;// road surface / junction + roundabout discs (slightly higher so the overlaps never flicker)
function oQ(k,a,b,c,d){gbQuad(k,a,b,c,d,[a[0]/8,a[2]/8],[b[0]/8,b[2]/8],[c[0]/8,c[2]/8],[d[0]/8,d[2]/8],UP)}
function oDisc(k,x,z,r,y,seg=28){for(let q=0;q<seg;q++){const a=q/seg*2*PI,b=(q+1)/seg*2*PI;gbTri(k,[x,y,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x/8,z/8],[(x+Math.cos(a)*r)/8,(z+Math.sin(a)*r)/8],[(x+Math.cos(b)*r)/8,(z+Math.sin(b)*r)/8],UP)}}
function oRing(k,x,z,r0,r1,y,gaps,seg=40,bot){for(let q=0;q<seg;q++){const a=q/seg*2*PI,b=(q+1)/seg*2*PI,m=(a+b)/2;if(gaps&&gaps.some(gp=>Math.abs(angD(gp[0],m))<gp[1]))continue;
    const p=(ang,r)=>[x+Math.cos(ang)*r,y,z+Math.sin(ang)*r];oQ(k,p(a,r0),p(b,r0),p(b,r1),p(a,r1));
    if(bot){const P=(ang,r,yy)=>[x+Math.cos(ang)*r,yy,z+Math.sin(ang)*r];gbQuad('conc',P(a,r0,y),P(b,r0,y),P(b,r0,0),P(a,r0,0),[0,0],[1,0],[1,1],[0,1],[-Math.cos(m),0,-Math.sin(m)]);
      gbQuad('conc',P(a,r1,y),P(b,r1,y),P(b,r1,0),P(a,r1,0),[0,0],[1,0],[1,1],[0,1],[Math.cos(m),0,Math.sin(m)])}}}
const oH=(a,b,c=0)=>((hseed(a,b,c)>>>0)%100003)/100003;
function lampR(x,z,dx,dz,y=PAD,h=9){brkBegin('pole',x,z,y,h);const ry=Math.atan2(-dz,dx);wI('cylM',x,y+h/2,z,.22,h,.22,0x5d6268);
  wI('metal',x+dx*.95,y+h-.1,z+dz*.95,1.9,.12,.12,0x5d6268,ry);wI('metal',x+dx*1.85,y+h-.2,z+dz*1.85,.95,.2,.36,0x50555b,ry);wI('emis',x+dx*1.85,y+h-.31,z+dz*1.85,.7,.03,.24,0xfff2d6,ry);colCirc(x,z,.3,h,y-.5);brkEnd()}
function orgChunk(C){if(!ORGC)return;const M=OG.chunkRoads.get(C.key);
  if(M)for(const [r,ks] of M){const P=r.P,hw=r.w/2;
    for(const k of ks){const a=P[k],b=P[k+1],A=(o,y)=>[a.x+a.lx*o,y,a.z+a.lz*o],B=(o,y)=>[b.x+b.lx*o,y,b.z+b.lz*o];
      oQ('asph',A(-hw,ORY),B(-hw,ORY),B(hw,ORY),A(hw,ORY));
      if(!r.side[k])for(const sd of[-1,1]){const o0=sd*hw,o1=sd*(hw+OSW);oQ('pave',A(o0,PAD),B(o0,PAD),B(o1,PAD),A(o1,PAD));
        gbQuad('conc',A(o0,PAD),B(o0,PAD),B(o0,0),A(o0,0),[0,0],[1,0],[1,1],[0,1],[-a.lx*sd,0,-a.lz*sd]);gbQuad('conc',A(o1,PAD),B(o1,PAD),B(o1,0),A(o1,0),[0,0],[1,0],[1,1],[0,1],[a.lx*sd,0,a.lz*sd])}
      if(!r.mark[k]){const ln=(key,o,w)=>oQ(key,A(o-w/2,ORY+.012),B(o-w/2,ORY+.012),B(o+w/2,ORY+.012),A(o+w/2,ORY+.012));
        if(r.w>=16){ln('yel',.15,.15);ln('yel',-.15,.15);ln('white',hw-.7,.15);ln('white',-(hw-.7),.15);if(k%2===0){ln('white',3.7,.15);ln('white',-3.7,.15)}}
        else{ln('yel',0,.15);ln('white',hw-.6,.13);ln('white',-(hw-.6),.13)}}
      // lamps alternate sides every ~36 m, street trees between them on the bigger roads
      const ph=r.id%6;if(!r.side[k]&&(k+ph)%6===0){const sd=((k+ph)/6)%2?1:-1,o=sd*(hw+OSW-.55);lampR(a.x+a.lx*o,a.z+a.lz*o,-a.lx*sd,-a.lz*sd)}
      if(r.w>=16&&!r.side[k]&&(k+ph)%3===1&&oH(r.id,k,3)<.85)for(const sd of[-1,1]){const o=sd*(hw+OSW-1.25),x=a.x+a.lx*o,z=a.z+a.lz*o;wI('conc',x,PAD+.01,z,1.3,.03,1.3,0x4a3a2c);tree(x,z,PAD,.8+oH(r.id,k,sd+5)*.3)}}}
  // junction patches, roundabouts, turning circles
  const inC=(x,z,m)=>x>C.x0-m&&x<C.x1+m&&z>C.z0-m&&z<C.z1+m;
  for(const j of OG.juncs)if(inC(j.x,j.z,30))oDisc('asph',j.x,j.z,j.w/2+2.5,ODY,20);
  for(const rb of OG.rbs){if(!inC(rb.x,rb.z,rb.R+10))continue;const c=rb.cell,gaps=[];
    for(const r of c.roads)for(let k=0;k<r.P.length-1;k++){const a=r.P[k],b=r.P[k+1],da=Math.hypot(a.x-rb.x,a.z-rb.z),db=Math.hypot(b.x-rb.x,b.z-rb.z);
      if((da-rb.R-1)*(db-rb.R-1)<=0){const t=(rb.R+1-da)/((db-da)||1),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;gaps.push([Math.atan2(z-rb.z,x-rb.x),Math.asin(Math.min(1,(r.w/2+1)/rb.R))+.04])}}
    oDisc('asph',rb.x,rb.z,rb.R,ODY,40);oRing('pave',rb.x,rb.z,rb.R,rb.R+OSW,PAD,gaps,48,true);
    oRing('grassO',rb.x,rb.z,0.01,rb.Ri-.4,PAD+.02,null,32);oRing('pave',rb.x,rb.z,rb.Ri-.4,rb.Ri,PAD+.02,null,32,true);
    // dashed lane line round the island
    {const rr=(rb.R+rb.Ri)/2;for(let q=0;q<36;q+=2){const a=q/36*2*PI,b=(q+1)/36*2*PI,P=(ang,r)=>[rb.x+Math.cos(ang)*r,ODY+.012,rb.z+Math.sin(ang)*r];if(rb.R-rb.Ri>9)oQ('white',P(a,rr-.08),P(b,rr-.08),P(b,rr+.08),P(a,rr+.08))}}
    const sd=hseed(Math.round(rb.x),Math.round(rb.z),5);
    if(rb.mon){// civic roundabout: fountain basin, obelisk, flower beds
      wI('cylT',rb.x,PAD+.4,rb.z,9,.8,9,0xcfc8b8);wI('cylT',rb.x,PAD+.86,rb.z,8.2,.12,8.2,0x5f9fc4);wI('conc',rb.x,PAD+7,rb.z,1.6,14,1.6,0xd8d2c4);wI('cone',rb.x,PAD+14.9,rb.z,1.6,1.8,1.6,0xc9a24a);colCirc(rb.x,rb.z,4.6,1,0);
      for(let q=0;q<8;q++){const a=q/8*2*PI,x=rb.x+Math.cos(a)*(rb.Ri-4.5),z=rb.z+Math.sin(a)*(rb.Ri-4.5);tree(x,z,PAD,.75)}}
    else{for(let q=0;q<5;q++){const a=q/5*2*PI+(sd%7),x=rb.x+Math.cos(a)*rb.Ri*.5,z=rb.z+Math.sin(a)*rb.Ri*.5;tree(x,z,PAD,.7+((sd>>q)&3)*.08)}tree(rb.x,rb.z,PAD,1.1)}}
  for(const cu of OG.culs){if(!inC(cu.x,cu.z,cu.R+10))continue;const r=cu.road,e=Math.hypot(r.P[0].x-cu.x,r.P[0].z-cu.z)<1?r.P[0]:r.P[r.P.length-1],tx=e===r.P[0]?e.tx:-e.tx,tz=e===r.P[0]?e.tz:-e.tz;
    oDisc('asph',cu.x,cu.z,cu.R,ODY,28);oRing('pave',cu.x,cu.z,cu.R,cu.R+OSW,PAD,[[Math.atan2(tz,tx),Math.asin(Math.min(1,(r.w/2+.5)/cu.R))+.05]],36,true)}
  // boundary sidewalks along the arterials (cut where an organic road joins)
  for(const c of OG.cells){if(c.X1<C.x0-10||c.X0>C.x1+10||c.Z1<C.z0-10||c.Z0>C.z1+10)continue;
    const ends=[];for(const r of c.roads)if(!r.closed)for(const e of[r.P[0],r.P[r.P.length-1]])if(!inInner(c,e.x,e.z,2))ends.push([e.x,e.z,r.w/2+1.5]);
    const edge=(x0,z0,x1,z1,ax)=>{let cuts=ends.filter(e=>ax?Math.abs(e[1]-(z0+z1)/2)<OSW+4:Math.abs(e[0]-(x0+x1)/2)<OSW+4).map(e=>ax?[e[0]-e[2],e[0]+e[2]]:[e[1]-e[2],e[1]+e[2]]).sort((a,b)=>a[0]-b[0]);
      let s=ax?x0:z0;const t1=ax?x1:z1;for(const [a,b] of cuts.concat([[t1,t1]])){if(a>s+1){if(ax){gbRect('pave',s,z0,a,z1,PAD,1/4);gbBox('conc',s,-.05,z0,a,PAD,z1,1/2,16|32)}else{gbRect('pave',x0,s,x1,a,PAD,1/4);gbBox('conc',x0,-.05,s,x1,PAD,a,1/2,4|8)}}s=Math.max(s,b)}};
    edge(c.x0,c.z0,c.x1,c.z0+OSW,true);edge(c.x0,c.z1-OSW,c.x1,c.z1,true);edge(c.x0,c.z0+OSW,c.x0+OSW,c.z1-OSW,false);edge(c.x1-OSW,c.z0+OSW,c.x1,c.z1-OSW,false);
    // verges: trees and shrubs on the leftover land between roads and lots
    const g=c.g;for(let x=Math.max(c.x0,C.x0)+7;x<Math.min(c.x1,C.x1);x+=14)for(let z=Math.max(c.z0,C.z0)+7;z<Math.min(c.z1,C.z1);z+=14){
      const h=oH(Math.round(x),Math.round(z),11),px=x+(oH(Math.round(x),Math.round(z),12)-.5)*9,pz=z+(oH(Math.round(x),Math.round(z),13)-.5)*9;if(h>.42)continue;
      const i=Math.floor((px-c.x0)/g),j=Math.floor((pz-c.z0)/g);if(i<0||j<0||i>=c.nx||j>=c.nz)continue;const o=c.occ[j*c.nx+i];if(o===2&&!orgPad(px,pz)||o===0){if(h<.3)tree(px,pz,0,.75+h);else bush(px,pz,0,.8)}
      else if(o===1&&orgPad(px,pz)===false){/* near a road: only if well clear of the asphalt and sidewalks */let clear=true;const H=OG.hash.get(ohKey(px,pz));if(H)for(let q=0;q<H.length;q+=2){const r=H[q];if(segDist(px,pz,r.P[H[q+1]],r.P[H[q+1]+1])[0]<r.w/2+OSW+2.5){clear=false;break}}
        if(clear&&h<.22&&!OG.rbs.some(rb=>Math.hypot(px-rb.x,pz-rb.z)<rb.R+OSW+3)&&!OG.culs.some(cu=>Math.hypot(px-cu.x,pz-cu.z)<cu.R+OSW+3))tree(px,pz,0,.7+h)}}}}
function orgLotsIn(C){return OG.chunkLots.get(C.key)||[]}
