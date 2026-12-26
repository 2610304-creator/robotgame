// ---------- map 2: aerial train (V361; V366: bigger, 60 m up, with lift towers and four main stations) ----------
// Two girders on tall piers: a ring line over the median of the boulevard at 2200 and four lines over the medians of the even avenues, above the ring
// expressways (54 m). Models: tools/showroom-blender/b290_train.py (b290 pier, b296 pier with a station on it, b291 / b293 shells of the cars, b295 / b294
// what is inside, b292 one side of a station, b297 / b298 lift cabin and landing gate, b299 a quarter of a main station); the girders are drawn here along
// the curve. tnPlan (called by stBuild once streets, buildings, towers and lamps are fixed) reads where the medians really stand (RN.solid) and sets the
// piers on them, never in a crossing. A main station stands right over the crossing of the ring with each odd avenue, on four lift towers at its corners.
// The other stations are beside a main crossing: on the ring 575 m to either side of the even avenues, on the avenues at main streets and rings (TN.RS);
// their lift towers (09d6k3) stand on the pavement with the door towards the zebra stripes; to that end one half of a station is the mirror image of the
// other (p.m, geometry turned round in tnGeo). Trains run to a timetable worked out once (place by time, tables of 1/4 s): no simulation. One draw call per
// model and distance, one for all girders, one for all points of light. OW2.tst: ground doors of the lifts {x, z, yaw, side, line}; OW2.tob: ground taken.
const TN={G:null,L:[],P:[],S:[],C:[],T:{},R0:230,R1:2800,OFF:7.5,VMAX:36,VC:25,ACC:1.25,DW:12,CAR:40,BG:13,last:[1e9,0,0,0,0,0,0],fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),stat:null,
  RC:120,R:2200,RAD:[3520,8300],RS:[4060,4800,6300,7800],LO:575,TP:60,FY:62,ROOF:75.6,HW:6.3,W2:30,clk:0,inq:null};
// colour, metalness, roughness; what glows
const TN_COL={gun:[0x20252b,.5,.45],dark:[0x090c10,.55,.16],steel:[0x4b5359,.65,.38],conc:[0x55555a,0,.82],brass:[0xb8541a,.25,.42],panel:[0xa9b2b8,.3,.34],blue:[0x16394c,.4,.3],paintW:[0xa8a8a2,0,.6],paintY:[0xa67414,0,.62],chrome:[0x87929a,.5,.36],inS:[0x1a2833,.6,.16]},
  TN_GL={glowA:0xe08a38,glowC:0x3fb4c8,glowW:0xe6d6b8,glowR:0xc03a30,glowG:0x5a3a1e,glowM:0xb07f4c,holo:0xf2dcb4,glowP:0xffffff,inA:0x3fb4c8};
// ---- the plan ----
// a line as pieces of straight and bend, d metres to the right of its middle (outwards on the ring)
function tnPath(l,d){const Q=[];let s=0;if(l.ring){const t8=Math.tan(PI/8),T=TN.RC*t8,h=TN.R*t8-T;for(let k=0;k<8;k++){const a=k*PI/4,sn=Math.sin(a),c=Math.cos(a),R=TN.R;
      // the straight of side k, then the bend to side k + 1: a circle that touches both sides
      Q.push({s,l:2*h,x:sn*(R+d)-c*h,z:c*(R+d)+sn*h,fx:c,fz:-sn,a});s+=2*h;const r=TN.RC+d;Q.push({s,l:r*PI/4,r,a,mx:sn*(R-TN.RC)+c*h,mz:c*(R-TN.RC)-sn*h});s+=r*PI/4}}
    else{const sn=Math.sin(l.a),c=Math.cos(l.a),[r0,r1]=TN.RAD;Q.push({s:0,l:r1-r0,x:sn*r0-c*d,z:c*r0+sn*d,fx:sn,fz:c,a:l.a});s=r1-r0}
  return{Q,len:s,d}}
// place and direction at s metres: x, z, fx, fz (always the same array)
const _tn=[0,0,0,0];
function tnAt(p,s){const Q=p.Q;let i=0;while(i<Q.length-1&&s>=Q[i+1].s)i++;const q=Q[i],t=s-q.s;if(q.r){const a=q.a+t/q.r,sn=Math.sin(a),c=Math.cos(a);_tn[0]=q.mx+sn*q.r;_tn[1]=q.mz+c*q.r;_tn[2]=c;_tn[3]=-sn}else{_tn[0]=q.x+q.fx*t;_tn[1]=q.z+q.fz*t;_tn[2]=q.fx;_tn[3]=q.fz}return _tn}
// where the median's stone lies under a line, as pieces [from, to] of the line; with a, b: does one of them cover that stretch
function tnMed(l,a,b){if(!l.md){const R=[];for(const m of RN.solid||[]){if(m[4]<1.5||m[4]>3.6)continue;const mx=(m[0]+m[2])/2-OW2X,mz=(m[1]+m[3])/2-OW2Z,dx=m[2]-m[0],dz=m[3]-m[1],L=Math.hypot(dx,dz);
      for(const e of l.c.Q){if(e.r)continue;const u=(mx-e.x)*e.fx+(mz-e.z)*e.fz,v=(mx-e.x)*e.fz-(mz-e.z)*e.fx;if(Math.abs(v)>1.2||Math.abs(dx*e.fz-dz*e.fx)>L*.02)continue;
        // in a bend the girder leaves the median: up to 1.25 m to the side the crosshead still carries it
        const w=l.ring?TN.RC*Math.acos(1-1.25/TN.RC):0,p=Math.max(u-L/2,-w),q=Math.min(u+L/2,e.l+w);if(q-p>1)R.push([e.s+p,e.s+q])}}
    // the ring's seam: what lies before 0 belongs to the end
    const len=l.c.len;l.md=[];for(const [p,q] of R){if(p<0&&l.ring){l.md.push([p+len,Math.min(len,q+len)]);if(q>0)l.md.push([0,q])}else l.md.push([Math.max(0,p),Math.min(len,q)])}l.md.sort((p,q)=>p[0]-q[0])}
  return a===undefined?l.md:l.md.some(e=>e[0]<=a&&e[1]>=b)}
// the place on the median beside a point of the line
function tnAxis(l,x,z){if(!l.ring)return[x,z];const k=Math.round(Math.atan2(x,z)/(PI/4))*PI/4,sn=Math.sin(k),c=Math.cos(k),e=TN.R-(x*sn+z*c);return[x+sn*e,z+c*e]}
function*tnPlan(q){const t0=performance.now(),X=OW2X,Z=OW2Z,box=TW_OB,HS=300,st=TN.stat={piers:0,maxSpan:0,miss:0,lampsOff:0,shift:[]};OW2.tst=[];OW2.tob=[];if(!bcData().b292)return;
  TN.L=[{ring:true,n:'ring'}];for(const k of[0,2,4,6])TN.L.push({a:k*PI/4,k,n:'av'+k});
  // the map's solid pieces near a line, none that ends below or begins above it
  const A=OW2SO.A,SO=[];for(let i=0;i<A.length;i+=9){const e=A[i+8]?Math.abs(Math.sin(A[i+8]))*A[i+6]/2:0;if(A[i+3]+e<1.4||A[i+2]-e>118)continue;const x=A[i+1],z=A[i+4],r=(A[i+5]+A[i+6])/2+100,o=q.octR(x,z),ax=Math.min(Math.abs(x-X),Math.abs(z-Z));if(Math.abs(o-TN.R)<r||ax<r&&o>3400-r&&o<8400+r)SO.push(i)}yield;
  const own=(l,r)=>{const mx=(r[0]+r[2])/2-X,mz=(r[1]+r[3])/2-Z,L=Math.hypot(r[2]-r[0],r[3]-r[1]);return l.ring?r[4]===110&&Math.abs(q.octR(mx+X,mz+Z)-TN.R)<5:r[4]===140&&Math.abs((r[2]-r[0])*Math.cos(l.a)-(r[3]-r[1])*Math.sin(l.a))<L*.02&&Math.abs(mx*Math.cos(l.a)-mz*Math.sin(l.a))<5},
    // does a rectangle of ground meet a road (other than the line's own)
    road=(l,B,r0)=>{const S=new Set();for(let i=Math.floor((B[0]-r0)/HS);i<=Math.floor((B[0]+r0)/HS);i++)for(let j=Math.floor((B[1]-r0)/HS);j<=Math.floor((B[1]+r0)/HS);j++)for(const n of OW2.rh.get(i*100000+j)||[])if(!S.has(n)){S.add(n);const r=OW2.rd[n];if(r[5]<1&&!own(l,r)&&TW_LAP(B,box((r[0]+r[2])/2,(r[1]+r[3])/2,Math.atan2(r[2]-r[0],r[3]-r[1]),r[7]||r[4],Math.hypot(r[2]-r[0],r[3]-r[1]))))return true}return false},
    // or, between the heights y0 and y1, a building, a tower, a ramp, any solid piece
    solid=(B,r0,y0,y1)=>{const x=B[0],z=B[1];
      for(let i=Math.floor((x-r0-120)/400);i<=Math.floor((x+r0+120)/400);i++)for(let j=Math.floor((z-r0-120)/400);j<=Math.floor((z+r0+120)/400);j++)for(const n of OW2BL.H.get(i*100000+j)||[]){const p=OW2BL.P[n],t=OW2BL.T[p[0]];if(p[2]<y1&&TW_LAP(B,box(p[5],p[6],p[4],t.w,t.d)))return true}
      for(let i=Math.floor((x-r0-70)/500);i<=Math.floor((x+r0+70)/500);i++)for(let j=Math.floor((z-r0-70)/500);j<=Math.floor((z+r0+70)/500);j++)for(const n of TW.H.get(i*100000+j)||[]){const p=TW.P[n],t=TW.T[p.k];if(TW_LAP(B,box(p.x,p.z,p.ya,t.w*p.sx,t.d*p.sx)))return true}
      for(const s of OW2.sl)if(Math.min(s[2],s[5])<y1+4){const dx=s[3]-s[0],dz=s[4]-s[1],L=Math.hypot(dx,dz);if(TW_LAP(B,box((s[0]+s[3])/2,(s[1]+s[4])/2,Math.atan2(dx,dz),2*s[6]+4,L))&&lerp(s[2],s[5],clamp(((x-s[0])*dx+(z-s[1])*dz)/L/L,0,1))<y1+8)return true}
      for(const i of SO){if(Math.abs(A[i+1]-x)+Math.abs(A[i+4]-z)>r0*1.5+(A[i+5]+A[i+6])*.75)continue;const t=A[i+8],e=t?Math.abs(Math.sin(t))*A[i+6]/2:0;if(A[i+2]-e>y1||A[i+3]+e<y0||!TW_LAP(B,box(A[i+1],A[i+4],A[i+7],A[i+5],A[i+6]*(t?Math.cos(t):1))))continue;
        if(!e)return true;/* a sloped piece: its height above this place */const y=-Math.tan(t)*((x-A[i+1])*Math.sin(A[i+7])+(z-A[i+4])*Math.cos(A[i+7]));if(A[i+2]+y<y1+4&&A[i+3]+y>y0-4)return true}
      return false};
  // is there pavement at a place, m metres round it
  const pave=(x,z,m)=>(OW2.bh.get(Math.floor(x/300)*100000+Math.floor(z/300))||[]).some(i=>{const b=OW2.blk[i],c=Math.cos(b[2]),s=Math.sin(b[2]),dx=x-b[0],dz=z-b[1];return b[5]<1&&Math.abs(dx*c-dz*s)<b[3]/2-m&&Math.abs(dx*s+dz*c)<b[4]/2-m});
  for(const l of TN.L){l.c=tnPath(l,0);l.t=[tnPath(l,TN.OFF),tnPath(l,-TN.OFF)];l.st=[];const wide=l.ring?0:10,W=l.ring?35:45;yield;
    // ---- main stations: over the crossing itself, a quarter of the model to each corner ----
    l.big=[];const lift=(x,z,y2,m,w,ex,ez,h)=>{const c=Math.cos(y2),s=Math.sin(y2),X1=(u,v)=>[x+X+u*c+v*m*s,z+Z-u*s+v*m*c],f=X1(ex+w,ez-15),o=X1(ex+w,ez-4.5);OW2.tst.push({x:f[0],z:f[1],yaw:m<0?y2+PI:y2,side:h,line:l.n,w:11,ring:!!l.ring});const B=box(o[0],o[1],y2,16.8,25);OW2.tob.push(B);return B};
    if(l.ring)for(const e of l.c.Q.filter(e=>!e.r).filter((e,k)=>k%2)){const s=e.s+e.l/2,[x,z,fx,fz]=tnAt(l.c,s),ya=Math.atan2(-fx,-fz);l.st.push(s);l.big.push(s);
      if(solid(box(x+X,z+Z,ya,122,146),110,44,122))(st.hall=st.hall||[]).push(Math.round(s));
      for(const h of[1,-1])for(const m of[1,-1]){const y2=ya+(h<0?PI:0);TN.S.push({x,z,ya:y2,c:Math.cos(y2),s:Math.sin(y2),w:0,l,m,big:true,ex:45.4,ez:57.5});const B=lift(x,z,y2,m,0,45.4,57.5,h);if(solid(B,14,1.4,122))(st.hall=st.hall||[]).push(l.n+'@'+Math.round(s)+':'+h+m)}}
    // ---- stations: beside the wanted crossing (a gap in the median), on the side and at the distance where both lift towers stand clear ----
    const M=tnMed(l),GP=[];for(let i=1;i<M.length;i++)if(M[i][0]-M[i-1][1]>32)GP.push([M[i-1][1],M[i][0]]);
    const want=l.ring?l.c.Q.filter(e=>!e.r).flatMap((e,k)=>k%2?[]:[e.s+e.l/2-TN.LO,e.s+e.l/2+TN.LO]):TN.RS.map(r=>r-TN.RAD[0]);
    for(const w0 of want){let done=false;const g=GP.reduce((a,b)=>Math.abs((a[0]+a[1])/2-w0)<Math.abs((b[0]+b[1])/2-w0)?a:b);
      // e: which way the crossing lies from the station along the line
      for(let i=0;i<60&&!done;i++){const e=i%2?1:-1,o=48+(i>>1)*4,s=e<0?g[1]+o:g[0]-o;if(s<70||s>l.c.len-70)continue;if(i%6===5)yield;const [x,z,fx,fz]=tnAt(l.c,s),ya=Math.atan2(-fx,-fz),c=Math.cos(ya),sn=Math.sin(ya),at=(u,v,h)=>[x+X+h*u*c+e*v*sn,z+Z-h*u*sn+e*v*c];
        let ok=true;
        for(const h of[1,-1]){if(!ok)break;const p=at(44.5+wide,-34.5,h),B=box(p[0],p[1],ya,16.8,25);/* the tower and 5 m of pavement before its door */if([-22.8,-37.4,-46.5].some(v=>[37.2,51.8].some(u=>!pave(...at(u+wide,v,h),.4)))||road(l,B,60)||OW2.CAN.some(e=>TW_LAP(B,box((e[0]+e[2])/2,(e[1]+e[3])/2,Math.atan2(e[2]-e[0],e[3]-e[1]),40,Math.hypot(e[2]-e[0],e[3]-e[1]))))||solid(B,40,1.4,90))ok=false}
        if(!ok||solid(box(x+X,z+Z,ya,56,128),75,54,94))continue;done=true;l.st.push(s);st.shift.push(o);
        for(const h of[1,-1]){const y2=ya+(h<0?PI:0),m=e*h;TN.S.push({x,z,ya:y2,c:Math.cos(y2),s:Math.sin(y2),w:wide,l,m,ex:44.5,ez:-30});lift(x,z,y2,m,wide,44.5,-30,h)}}
      if(!done)st.miss++}
    l.st.sort((p,q)=>p-q);yield;
    // ---- piers: on the median's stone, none under a main station (it carries the girders itself); those under a station have the wide head ----
    let I=tnMed(l);for(const s of l.big){const a=s-72,b=s+72,N=[];for(const [p,q] of I){if(b<=p||a>=q)N.push([p,q]);else{if(a>p)N.push([p,a]);if(b<q)N.push([b,q])}}I=N}
    const K=[];for(const [p,q] of I){const a=p+4,b=q-4,L=b-a;if(L<0)continue;if(L<24){if(L>6||!K.length||a-K[K.length-1][0]>30)K.push([(a+b)/2,0]);continue}const n=Math.max(1,Math.round(L/54));for(let i=0;i<=n;i++)K.push([a+L*i/n,0])}
    for(let i=K.length-2;i>0;i--)if(K[i+1][0]-K[i-1][0]<62&&!l.st.some(s=>Math.abs(s-K[i][0])<58))K.splice(i,1);
    for(const s of l.st)if(!l.big.includes(s)&&K.filter(e=>Math.abs(e[0]-s)<58).length<2)(st.weak=st.weak||[]).push(l.n+'@'+Math.round(s));
    for(let i=1;i<K.length;i++){const d=Math.round(K[i][0]-K[i-1][0]);if(l.big.some(s=>s>K[i-1][0]&&s<K[i][0]))continue;st.maxSpan=Math.max(st.maxSpan,d);if(d>90)(st.long=st.long||[]).push(l.n+'@'+Math.round(K[i][0])+':'+d)}
    for(const [s,o] of K)if(!o){const [x,z,fx,fz]=tnAt(l.c,s),m=tnAxis(l,x,z),ya=Math.atan2(-fx,-fz),wd=l.st.some(q=>!l.big.includes(q)&&Math.abs(q-s)<58),B=box(m[0]+X,m[1]+Z,ya,3.5,6.9);if(solid(B,5,1.4,57)){(st.blocked=st.blocked||[]).push(l.n+'@'+Math.round(s));continue}TN.P.push({x:m[0],z:m[1],c:Math.cos(ya),s:Math.sin(ya),ya,wd});OW2.tob.push(B)}}
  yield;st.piers=TN.P.length;st.stations=TN.S.filter(p=>!p.big).length/2;st.main=TN.S.filter(p=>p.big).length/4;
  // lamps that stand where lift towers or piers come down make way
  const g=new Map(),L=[...OW2.tob];for(const p of TN.S){const u=p.ex+p.w,v=(p.ez-17)*p.m;L.push(box(p.x+X+u*p.c+v*p.s,p.z+Z-u*p.s+v*p.c,p.ya,14,12)/* free ground before the lift */)}
  for(const o of L)for(let i=Math.floor((o[0]-40)/100);i<=Math.floor((o[0]+40)/100);i++)for(let j=Math.floor((o[1]-40)/100);j<=Math.floor((o[1]+40)/100);j++){const k=i*1e5+j;if(!g.has(k))g.set(k,[]);g.get(k).push(o)}
  const n0=ST.R.length;ST.R=ST.R.filter(r=>{if(!r.m)return true;const N=g.get(Math.floor(r.x/100)*1e5+Math.floor(r.z/100));if(!N)return true;const b=box(r.x+r.dx*1.6,r.z+r.dz*1.6,Math.atan2(-r.dz,r.dx),6.4,2.6);return!N.some(o=>TW_LAP(o,b))});st.lampsOff=n0-ST.R.length;st.plan=Math.round(performance.now()-t0)}
// ---- light on the ground: before the lifts and under the main stations (street light picture and wet streaks, see prLights) ----
function tnLights(add){for(const p of TN.S){const X=(u,v)=>p.x+u*p.c+v*p.s,Z=(u,v)=>p.z-u*p.s+v*p.c,m=p.m,u=p.ex+p.w,v=p.ez*m;add(X(u,v-14*m),Z(u,v-14*m),26,0,[1,.84,.62],.8,.04);add(X(u,v),Z(u,v),20,0,[.45,.86,1],.5,.04);
  if(p.big)for(const [a,b] of[[14,12],[40,14],[16,40]])add(X(a,b*m),Z(a,b*m),42,0,[1,.86,.66],.5,.04);
  for(const [a,b,h,hh,w,c] of[[u,v-10.3*m,14,.5,2,[.42,.35,.25]],[u,v-12.6*m,17.6,2.4,1.5,[.2,.62,.72]]])ST.R.push({x:X(a,b)+OW2X,z:Z(a,b)+OW2Z,dx:0,dz:0,h,fl:0,c,w,hh,m:false,p:true,lo:true/* flat on the road */})}}
// ---- timetables: place on the line at even steps of time ----
function tnTable(len,stops,slow,loop){const n=Math.round(len),d=len/n,V=new Float64Array(n+1),A=2*TN.ACC*d,at=new Set(stops.map(s=>Math.round(s/d)));for(let i=0;i<=n;i++)V[i]=at.has(i)?0:slow(i*d)**2;
  for(let r=0;r<(loop?2:1);r++){for(let i=1;i<=n;i++)V[i]=Math.min(V[i],V[i-1]+A);for(let i=n-1;i>=0;i--)V[i]=Math.min(V[i],V[i+1]+A);if(loop)V[0]=V[n]=Math.min(V[0],V[n])}
  const D=[];// D: when it stands with open doors
  // knots: time at which each step of the way begins, waits included
  const T=new Float64Array(n+1),H=new Float64Array(n);let t=0;for(let i=0;i<n;i++){if(at.has(i)){D.push([t,t+TN.DW]);t+=TN.DW}T[i]=t;H[i]=2*d/(Math.sqrt(V[i])+Math.sqrt(V[i+1])||.1);t+=H[i]}
  const N=Math.ceil(t*4),S=new Float32Array(N+1);let i=0;for(let k=0;k<=N;k++){const u=k/N*t;while(i<n-1&&u>=T[i]+H[i])i++;const w=clamp(u-T[i],0,H[i]),a=Math.sqrt(V[i]),b=Math.sqrt(V[i+1]);S[k]=i*d+a*w+(b-a)/H[i]*w*w/2}
  return{S,T:t,N,D}}
const tnS=(b,t)=>{const f=t/b.T*b.N,a=Math.min(b.N-1,Math.floor(f));return b.S[a]+(b.S[a+1]-b.S[a])*(f-a)};
// how far the doors of a train are open now, 0 to 1
function tnDoor(q){if(CB.tr)return 0;let t,e;if(q.T2){t=(TN.clk+q.off)%q.T2;if(t>=q.T2/2)t=q.T2-t;if(t>q.b.T)return ss(.4,1.8,t-q.b.T)}else t=(TN.clk+q.o*q.b.T)%q.b.T;
  for(const [a,b] of q.b.D)if(t>=a&&t<=b)return(q.T2&&a<.01?1:ss(.4,1.8,t-a))*(1-ss(-2.2,-.8,t-b));return 0}
function tnTrains(){for(const l of TN.L){if(l.ring)for(const j of[0,1]){const p=l.t[j],L=p.len,B=p.Q.filter(e=>e.r).map(e=>[e.s,e.s+e.l]),slow=s=>{const u=j?L-s:s;return B.some(([a,b])=>u>a-70&&u<b+70)?TN.VC:TN.VMAX},
        b=tnTable(L,l.st.map(s=>{const i=l.c.Q.findIndex(e=>s>=e.s&&s<e.s+e.l),u=p.Q[i].s+s-l.c.Q[i].s;return j?L-u:u}),slow,true);bx=tnTable(L,[],slow,true);for(let i=0;i<8;i++)TN.C.push({p,b,bx,o:(i+j*.47)/8,off:(i+j*.47)/8*b.T,back:j,s0:0,sd:j?-1:1})}
    // avenues: one train to a girder, there and back
    else if(l.st.length>1){const a=l.st[0],b=tnTable(l.st[l.st.length-1]-a,l.st.map(s=>s-a),()=>TN.VMAX,false),T2=2*(b.T+TN.DW/2);for(const j of[0,1])TN.C.push({p:l.t[j],b,off:(j*.5+l.k*.11)*T2,T2,s0:a,sd:j?-1:1})}}}
// place of a train's middle now; TN.dir: which way it goes
function tnWhere(q){if(q.T2){let t=(TN.clk+q.off)%q.T2;TN.dir=1;if(t>=q.T2/2){t=q.T2-t;TN.dir=-1}return q.s0+tnS(q.b,Math.min(t,q.b.T))}const b=CB.tr&&q.bx||q.b,s=tnS(b,(TN.clk+q.o*b.T)%b.T);TN.dir=q.back?-1:1;return q.back?q.p.len-s:s}
// ---- drawing ----
// the light in a train's windows by height: dim at the sill, bright under the ceiling
const TN_WL=[[62.4,.20,.10,.05],[64.,.42,.25,.13],[69.5,.82,.62,.40],[71.8,1,.93,.78],[99,1,.93,.78]],TN_WIN=(y,C,k)=>{let i=0;while(i<3&&y>TN_WL[i+1][0])i++;const a=TN_WL[i],b=TN_WL[i+1],f=clamp((y-a[0])/(b[0]-a[0]),0,1);for(let j=0;j<3;j++)C[k+j]=lerp(a[j+1],b[j+1],f)};
// a packed model as one geometry; pk: baked light warm, cool, metalness, roughness; gl: 0 paint, .5 light, 1 lamp of the train's end
// gls: only the panes, else everything but them; lf: how a leaf of a door moves when it is fully open (metres / 8) and on which side it is
function tnGeo(b,mir,gls){const src=r=>b.u.subarray(b.o+r[0],b.o+r[0]+r[1]),q=b.s/32767,c=new THREE.Color(),M=b.parts[0].mats.filter(m=>(m.m==='glass')===!!gls),lv=/^b29[4578]$/.test(b.name),LF=lv?new Int8Array(M.reduce((a,m)=>a+m.nv,0)*4):null;if(!M.length)return null;let nv=0,ni=0,o=0,e=0;for(const m of M){nv+=m.nv;ni+=m.ni}const P=new Float32Array(nv*3),C=new Float32Array(nv*3),K=new Uint8Array(nv*4),F=new Uint8Array(nv),I=new Uint16Array(ni);
  for(const m of M){const vs=new Uint8Array(m.nv*m.st),ib=new Uint32Array(m.ni);SH_MOPT.decodeVertexBuffer(vs,m.nv,m.st,src(m.v));SH_MOPT.decodeIndexBuffer(new Uint8Array(ib.buffer),m.ni,4,src(m.i));const pane=m.m==='glowG'||m.m==='glowM'||m.m==='holo',dv=new DataView(vs.buffer),gl=TN_GL[m.m],pc=TN_COL[m.m]||TN_COL.gun;c.setHex(gl!==undefined?gl:pc[0]);if(gl===undefined)c.convertSRGBToLinear();
    for(let i=0;i<m.nv;i++){const a=i*m.st,k=o+i,s=gl!==undefined?1:vs[a+6]/255;for(let j=0;j<3;j++)P[k*3+j]=dv.getInt16(a+j*2,true)*q;if(mir)P[k*3+2]*=-1;C[k*3]=c.r*s;C[k*3+1]=c.g*s;C[k*3+2]=c.b*s;if(pane)TN_WIN(P[k*3+1],C,k*3);K[k*4]=(vs[a+7]>>4)*17;K[k*4+1]=(vs[a+7]&15)*17;K[k*4+2]=pc[1]*255;K[k*4+3]=pc[2]*255;F[k]=gl===undefined?0:m.m==='glowP'?255:128;if(lv&&(m.m==='chrome'||m.m==='inS'||m.m==='inA'))tnLeaf(b.name,P,k*3,LF,k*4)}
    for(let i=0;i<ib.length;i++)I[e+(mir&&i%3?i+(i%3===1?1:-1):i)]=ib[i]+o;o+=m.nv;e+=m.ni}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('pk',new THREE.BufferAttribute(K,4,true));g.setAttribute('gl',new THREE.BufferAttribute(F,1,true));if(LF)g.setAttribute('lf',new THREE.BufferAttribute(LF,4,true));return g}
// the doors of a car slide along it, those of a lift fold up towards their jambs
function tnLeaf(n,P,i,L,j){const x=P[i],z=P[i+2],q=v=>clamp(Math.round(v/8*127),-127,127);if(n==='b294'||n==='b295'){const d=n==='b295'||z>0?10:-10,w=Math.abs(z-d),k=w>4||w>2.5&&w<2.67?2.65:5.3;/* the outer panel goes half as far */L[j+2]=q(z>d?k:-k);L[j+3]=x>0?127:-127}
  else if(n==='b297'&&Math.abs(x+6.06)<.3&&Math.abs(z)<5.85){L[j+2]=q((Math.sign(z)*5.75-z)*.86);L[j+3]=-127}else if(Math.abs(z)<.25||Math.abs(Math.abs(z)-6.06)<.3){L[j]=q((Math.sign(x)*5.75-x)*.86);L[j+3]=127}}
// paint and light in one program. instanceColor: x 1 = this end of the train leads (white lamps, else red), y = how far the outer part of a station is moved out
function tnMat(rail){const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:1,roughness:1,envMapIntensity:.8});m.customProgramCacheKey=()=>'tn'+(rail?'r':'');
  m.onBeforeCompile=s=>{s.uniforms.tMac={value:shMacro()};
    s.vertexShader=`attribute vec4 pk;attribute vec4 lf;attribute float gl;${rail?'attribute float al;varying float vAL;':''}varying vec4 vPK;varying vec3 vPL,vPN;varying float vGl;\n`+s.vertexShader.replace('#include <color_vertex>',`vColor=color;vPK=pk;vPL=${rail?'vec3(position.x+position.z,position.y,al)':'position'};vPN=${rail?'vec3(abs(normal.y)>.7?0.:1.,normal.y,0.)':'normal'};vGl=step(.25,gl);${rail?'vAL=al;':''}
    #ifdef USE_INSTANCING_COLOR
    if(gl>.75)vColor=mix(vec3(.86,.10,.05),vec3(1.,.95,.86),instanceColor.x);
    #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING_COLOR
    transformed.x+=instanceColor.y*step(30.,position.x);transformed+=lf.xyz*8.*clamp(instanceColor.z*lf.w,0.,1.);
    if(instanceColor.x>1.5&&dot(lf.xyz,lf.xyz)>0.&&dot(normal.xz,position.xz)>0.)transformed=vec3(0.);// whoever is inside is seen through the outer face of a leaf,
    if(instanceColor.x>1.5&&position.y>62.01&&position.y<73.95&&abs(position.x)>4.8&&abs(position.x)<5.62){// and the rails on the camera's side go with their wall
      mat4 cI=modelMatrix*instanceMatrix;float cX=dot(cameraPosition-cI[3].xyz,cI[0].xyz);if(abs(cX)>5.5&&cX*position.x>0.)transformed=vec3(0.);}
    #endif`);
    s.fragmentShader=`uniform sampler2D tMac;varying vec4 vPK;varying vec3 vPL,vPN;varying float vGl;${rail?'varying float vAL;':''}vec3 prB;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 pa=abs(vPN);vec2 pq=pa.y>.7?vPL.xz:vec2(pa.x>pa.z?vPL.z:vPL.x,vPL.y);vec4 pn=texture2D(tMac,pq*.043+.21),pm=texture2D(tMac,pq*.21+.6),pr=texture2D(tMac,vec2(pq.x*.37,pq.y*.021)+.4);float ps=pa.y>.7?.5:pr.g;
    diffuseColor.rgb*=mix(.7,1.2,pn.r)*mix(.86,1.12,pm.g)*mix(.78,1.12,ps);${rail?`
    {float w=fwidth(vAL),j=abs(fract(vAL/12.5+.5)-.5)*12.5;diffuseColor.rgb*=1.-.6*(1.-smoothstep(.05,.05+max(w,.02),j))*(1.-smoothstep(.1,.6,w));}`:''}
    diffuseColor.rgb*=1.-vGl;prB=diffuseColor.rgb;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vPK.w*mix(.7,1.3,pm.r)*mix(.88,1.16,ps),.12,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vPK.z*(1.-vGl);')
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(prB*1.5+.012*(1.-vGl))*(vPK.x*vPK.x*vec3(3.4,2.6,1.7)+vPK.y*vPK.y*vec3(1.05,2.9,3.4));')
     // light is shown as it is; the girders' thin lines grow weaker far away
     .replace('#include <tonemapping_fragment>',`#include <tonemapping_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,pow(vColor,vec3(2.2))*${rail?'mix(1.,.4,smoothstep(250.,1500.,length(vViewPosition)))':'1.'},step(.5,vGl));`)};
  return wetMat(m,{k:.62,key:'tn'})}
// panes: see-through, never written into the depth
function tnGlass(){const m=new THREE.MeshStandardMaterial({color:0x7fa6b4,metalness:.55,roughness:.1,envMapIntensity:1.5,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,emissive:0x0b1418});m.customProgramCacheKey=()=>'tnGls';
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#ifdef USE_INSTANCING_COLOR\nvColor=vec3(1.);\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\ntransformed.x+=instanceColor.y*step(30.,position.x);\n#endif')};return m}
// cross-section of a girder [across, height, what the face to the next point is made of]; bends in steps of 3 degrees
const TN_SEC=[[-1.4,60,'steel'],[-0.238,60,'dark'],[-0.238,59.558,'glowC'],[0.238,59.558,'dark'],[0.238,60,'steel'],[1.4,60,'steel'],[1.4,59.469,'glowC'],[1.33,59.307,'gun'],[1.008,59.057,'conc'],[1.008,58.011,'conc'],[0.63,57.2,'gun'],[0.182,57.2,'glowW'],[-0.182,57.2,'gun'],[-0.63,57.2,'conc'],[-1.008,58.011,'conc'],[-1.008,59.057,'gun'],[-1.33,59.307,'glowC'],[-1.4,59.469,'steel']];
function tnRails(mt){const P=[],N=[],C=[],K=[],F=[],A=[],I=[],c=new THREE.Color(),M=TN_SEC.length,col=TN_SEC.map(e=>{const g=TN_GL[e[2]],p=TN_COL[e[2]]||TN_COL.gun;c.setHex(g!==undefined?g:p[0]);if(g===undefined)c.convertSRGBToLinear();const k=e[2]==='glowW'?.62:e[2]==='glowC'&&Math.abs(e[0])<.4?.55:.88;return[c.r*k,c.g*k,c.b*k,g!==undefined?128:0,p[1]*255,p[2]*255]});let nv=0;
  const tri=(a,b,d)=>{const e=a*3,f=b*3,g=d*3,ux=P[f]-P[e],uy=P[f+1]-P[e+1],uz=P[f+2]-P[e+2],vx=P[g]-P[e],vy=P[g+1]-P[e+1],vz=P[g+2]-P[e+2];if((uy*vz-uz*vy)*N[e]+(uz*vx-ux*vz)*N[e+1]+(ux*vy-uy*vx)*N[e+2]<0)I.push(a,d,b);else I.push(a,b,d)};
  for(const l of TN.L){const T=[];for(const e of l.c.Q){const n=e.r?14:Math.ceil(e.l/220);for(let i=0;i<=n;i++)T.push(e.s+e.l*i/n);if(!e.r)for(const s of l.st)if(s>e.s&&s<e.s+e.l)for(const o of[-67,-66,66,67])T.push(s+o)}
    T.sort((p,q)=>p-q);for(let i=T.length-1;i>0;i--)if(T[i]-T[i-1]<.01)T.splice(i,1);const near=T.map(s=>l.st.some(q=>Math.abs(q-s)<66.5));
    for(const o of[TN.OFF,-TN.OFF]){for(let i=0;i<M;i++){const a=TN_SEC[i],b=TN_SEC[(i+1)%M],du=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(du,dy),nu=-dy/h,ny=du/h,k=col[i],v0=nv;
      T.forEach((s,j)=>{const [x,z,fx,fz]=tnAt(l.c,l.ring&&s>l.c.len-.01?0:s),rx=-fz,rz=fx,lit=near[j];for(const p of[a,b]){const u=o+p[0];P.push(x+rx*u,p[1],z+rz*u);N.push(rx*nu,ny,rz*nu);C.push(k[0],k[1],k[2]);K.push(lit?ny>.5?120:Math.abs(nu)>.5?70:0:0,ny>.5?26:Math.abs(nu)>.4?30:0,k[4],k[5]);F.push(k[3]);A.push(s);nv++}});
      for(let j=0;j<T.length-1;j++){const v=v0+j*2;tri(v,v+2,v+1);tri(v+1,v+2,v+3)}}
    // buffer stops at both ends of an avenue line
    if(!l.ring)for(const [s,e] of[[0,-1],[l.c.len,1]]){const [x,z,fx,fz]=tnAt(l.c,s),rx=-fz,rz=fx,V=(u,y,t)=>[x+rx*(o+u)+fx*t,y,z+rz*(o+u)+fz*t],w=1.75,y0=56.9,y1=62.6,a=-.7*e,b=.8*e,
        face=(q,n,m)=>{const v=nv,g=TN_GL[m],p=TN_COL[m]||TN_COL.gun;c.setHex(g!==undefined?g:p[0]);if(g===undefined)c.convertSRGBToLinear();for(const r of q){P.push(...r);N.push(...n);C.push(c.r,c.g,c.b);K.push(0,0,p[1]*255,p[2]*255);F.push(g!==undefined?128:0);A.push(6);nv++}tri(v,v+1,v+2);tri(v,v+2,v+3)};
        for(const t of[a,b])face([V(-w,y0,t),V(w,y0,t),V(w,y1,t),V(-w,y1,t)],[fx*Math.sign(t-(a+b)/2),0,fz*Math.sign(t-(a+b)/2)],'brass');for(const u of[-w,w])face([V(u,y0,a),V(u,y0,b),V(u,y1,b),V(u,y1,a)],[rx*Math.sign(u),0,rz*Math.sign(u)],'gun');
        for(const y of[y0,y1])face([V(-w,y,a),V(w,y,a),V(w,y,b),V(-w,y,b)],[0,y>59?1:-1,0],'gun');face([V(-1.3,61.4,b+.04*e),V(1.3,61.4,b+.04*e),V(1.3,61.8,b+.04*e),V(-1.3,61.8,b+.04*e)],[fx*e,0,fz*e],'glowR')}}}
  const g=new THREE.BufferGeometry(),f=(n,a,k,nm)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,nm));f('position',new Float32Array(P),3);f('normal',new Float32Array(N),3);f('color',new Float32Array(C),3);f('pk',new Uint8Array(K),4,true);f('gl',new Uint8Array(F),1,true);f('al',new Float32Array(A),1);g.setIndex(new THREE.BufferAttribute(nv>65535?new Uint32Array(I):new Uint16Array(I),1));
  const o=new THREE.Mesh(g,mt);o.frustumCulled=false;o.position.set(OW2X,0,OW2Z);TN.stat.rail=I.length/3;return o}
function tnBuild(G){if(!TN.S.length)return;const t0=performance.now(),D=bcData(),mt=tnMat(false);tnTrains();const g=TN.G=new THREE.Group();G.add(g);g.add(TN.rail=tnRails(tnMat(true)));
  const at=(n,c)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*c),c);a.setUsage(THREE.DynamicDrawUsage);return a},ba=n=>{const a=new THREE.BufferAttribute(new Float32Array(n*3),3);a.setUsage(THREE.DynamicDrawUsage);return a};
  const NP=TN.P.length,NC=TN.C.length*2,gm=tnGlass(),nb=TN.S.filter(p=>p.big).length,ns=TN.S.length-nb,mesh=(geo,mat,A,C,sh)=>{const I=new THREE.InstancedMesh(geo,mat,A.count);I.instanceMatrix=A;I.instanceColor=C;I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=sh;I.position.set(OW2X,0,OW2Z);g.add(I);return I};
  for(const [k,b,c0,c1,mir] of[['p','b290',30,NP],['w','b296',10,NP],['s','b292',5,ns],['z','b292',5,ns,true],['b','b299',4,nb],['c','b299',4,nb,true],['h','b291',16,NC],['m','b293',16,NC],['j','b295',16,1],['i','b294',16,1],['l','b297',12,ns+nb],['k','b297',12,ns+nb,true],['g','b298',36,1]])TN.T[k]=[c0,c1].map((cap,j)=>{const A=at(cap,16),C=at(cap,3),d=D[b+(j?'_l':'')],I=mesh(tnGeo(d,mir),mt,A,C,!j&&k!=='p'&&k!=='w'),gg=j?null:tnGeo(d,mir,true),W=gg?mesh(gg,gm,A,C,false):null;if(W)W.renderOrder=2;return{cap,A,C,I,W,n:0}});
  // points of light: one at each end of a train, four under each roof
  const nt=TN.nt=TN.C.length*2,L=[];for(const p of TN.S)for(const [u,v,y] of p.big?[[24,16.5,60.4],[45,16.5,60.4],[24,38.5,60.4],[45.4,46.7,14]]:[[19.4,-38,74.2],[19.4,38,74.2],[19.4,0,60.8],[p.ex+p.w,-40.8,14]])L.push([p.x+u*p.c+v*p.m*p.s,p.z-u*p.s+v*p.m*p.c,y]);const n=nt+L.length,P=TN.pa=ba(n),C=TN.ca=ba(n);L.forEach(([x,z,y],i)=>{P.setXYZ(nt+i,x,y,z);C.setXYZ(nt+i,.5,.4,.26)});const ge=new THREE.BufferGeometry();ge.setAttribute('position',P);ge.setAttribute('lc',C);
  const pm=TN.pt=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uH:{value:900}},
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 lc;uniform float uH;varying vec3 vC;void main(){vec4 q=viewMatrix*(modelMatrix*vec4(position,1.));float d=length(q.xyz);q.xyz*=1.-min(1.5/d,.2);gl_PointSize=clamp(uH*7./max(d,1.),3.,90.);vC=lc*smoothstep(12.,60.,d)*exp(-d/2600.)*smoothstep(5200.,3600.,d);gl_Position=projectionMatrix*q;if(d>5200.||lc.r<.01)gl_Position=vec4(2.,2.,2.,1.);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying vec3 vC;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-r);gl_FragColor=vec4(vC*a*a*(.25+.75*a*a),1.);}'});
  const o=new THREE.Points(ge,pm);o.frustumCulled=false;o.renderOrder=3;o.position.set(OW2X,0,OW2Z);g.add(o);
  Object.assign(TN.stat,{trains:TN.C.length,build:Math.round(performance.now()-t0),tri:Object.values(TN.T).map(t=>t.map(l=>l.I.geometry.index.count/3).join('/')).join(' '),lap:TN.C.map(q=>Math.round(q.T2||q.b.T)).filter((v,i,a)=>a.indexOf(v)===i)})}
// ix: 1 = leading end of a train, 2 = the player is inside (its near side is left out); iy: how far the lift tower is moved out; y: height; iz: how far doors are open, its sign says on which side
function tnPut(t,near,x,z,c,s,ix,iy,y=0,iz=0){let l=t[near?0:1];if(near&&l.n>=l.cap)l=t[1];if(l.n>=l.cap)return;const o=l.n++,a=l.A.array,k=o*16,b=l.C.array;a[k]=c;a[k+1]=0;a[k+2]=-s;a[k+3]=0;a[k+4]=0;a[k+5]=1;a[k+6]=0;a[k+7]=0;a[k+8]=s;a[k+9]=0;a[k+10]=c;a[k+11]=0;a[k+12]=x;a[k+13]=y;a[k+14]=z;a[k+15]=1;b[o*3]=ix;b[o*3+1]=iy;b[o*3+2]=iz}
function tnShow(t){for(let j=0;j<2;j++){const l=t[j];if(l.n){l.A.updateRange.count=l.n*16;l.C.updateRange.count=l.n*3;l.A.needsUpdate=l.C.needsUpdate=true}l.I.count=l.n;l.I.visible=l.n>0;if(l.W){l.W.count=l.n;l.W.visible=l.n>0}}}
// a pier or a station into its list
function tnStill(p,d,st){const T=TN.T;if(!st)return tnPut(p.wd?T.w:T.p,d<TN.R0,p.x,p.z,p.c,p.s,0,0);tnPut(p.big?p.m<0?T.c:T.b:p.m<0?T.z:T.s,d<(p.big?430:310),p.x,p.z,p.c,p.s,0,p.w);TN.V.push(p,d)}
const tnHid=(p,st)=>st?occHid(p.x+p.c*25+OW2X,p.z-p.s*25+OW2Z,p.big?100:86,p.big?100:86,1,0,-1,p.big?170:140):occHid(p.x+OW2X,p.z+OW2Z,40,40,1,0,-1,70);
function tnTick(){if(!TN.G)return;camera.updateMatrixWorld();const c=camera.position,x=c.x-OW2X,z=c.z-OW2Z,y=c.y,T=TN.T,L=TN.last,now=performance.now(),R1=TN.R1*GOV.far(),e=camera.matrixWorld.elements,sp=TN.sp;
  TN.pt.uniforms.uH.value=renderer.domElement.height;TN.fr.setFromProjectionMatrix(TN.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  // what stands still: when the camera has moved or turned, or every half second
  if((x-L[0])**2+(y-L[1])**2+(z-L[2])**2>64||e[8]*L[3]+e[9]*L[4]+e[10]*L[5]<.9985||now-L[6]>500){L[0]=x;L[1]=y;L[2]=z;L[3]=e[8];L[4]=e[9];L[5]=e[10];L[6]=now;for(const k of'pwszbc')T[k][0].n=T[k][1].n=0;TN.V=[];TN.pend=[];
    for(let i=0;i<TN.P.length;i++){const p=TN.P[i],d=Math.hypot(p.x-x,p.z-z,y>50?y-50:0);if(d>R1)continue;sp.center.set(p.x+OW2X,28,p.z+OW2Z);sp.radius=40+d*.05;if(TN.fr.intersectsSphere(sp)){if(tnHid(p,0))TN.pend.push(p,d,0);/* hidden: kept back until it shows (09d6m) */else tnStill(p,d,0)}}
    for(let i=0;i<TN.S.length;i++){const p=TN.S[i],qx=p.x+p.c*25,qz=p.z-p.s*25,d=Math.hypot(qx-x,qz-z,y>90?y-90:0);if(d>R1*(p.big?1.7:1.2))continue;sp.center.set(qx+OW2X,p.big?60:50,qz+OW2Z);sp.radius=(p.big?100:86)+d*.05;if(TN.fr.intersectsSphere(sp)){if(tnHid(p,1))TN.pend.push(p,d,1);else tnStill(p,d,1)}}
    for(const k of'pwszbc')tnShow(T[k])}
  elDraw(x,y,z);
  // trains: the middle by the timetable, each car by its two bogies
  for(const k of'hmij')T[k][0].n=T[k][1].n=0;const P=TN.pa.array,C=TN.ca.array,H=TN.CAR;
  for(let i=0;i<TN.C.length;i++){const q=TN.C[i],p=q.p,len=p.len,s=tnWhere(q),dir=TN.dir,k6=i*6;tnAt(p,s);const mx=_tn[0],mz=_tn[1],d=Math.hypot(mx-x,mz-z,y-66);if(d>5400){for(let j=0;j<6;j++)C[k6+j]=0;continue}
    sp.center.set(mx+OW2X,66,mz+OW2Z);sp.radius=92;const vis=d<R1*1.2&&TN.fr.intersectsSphere(sp),cut=q===TN.inq,op=vis&&d<400?tnDoor(q):0;
    for(let k=0;k<4;k++){if(!vis&&(k===1||k===2))continue;let a=s+(1.5-k)*H+TN.BG,b=a-2*TN.BG;if(!q.T2){a=(a+len)%len;b=(b+len)%len}tnAt(p,a);const ax=_tn[0],az=_tn[1];tnAt(p,b);const bx=_tn[0],bz=_tn[1],h=1/Math.hypot(ax-bx,az-bz),fx=(ax-bx)*h,fz=(az-bz)*h,cx=(ax+bx)/2,cz=(az+bz)/2,g=k===3?-1:1,w=g*dir>0;
      // the models look to -z: the first car along the line, the last one back
      if(vis){const e=k===0||k===3,nr=Math.hypot(cx-x,cz-z,y-66)<TN.R0||cut;/* the shell is left out while the player is inside: the camera looks through the side it stands on */if(!cut)tnPut(e?T.h:T.m,nr,cx,cz,-fz*g,-fx*g,w?1:0,0);if(nr)tnPut(e?T.j:T.i,true,cx,cz,-fz*g,-fx*g,cut?2:0,0,0,op*g*q.sd)}
      if(k===0||k===3){const j=k6+(k?3:0);P[j]=cx+fx*g*19.8;P[j+1]=60.6;P[j+2]=cz+fz*g*19.8;/* a lamp shows only from its own side */const v=((x-P[j])*fx+(z-P[j+2])*fz)*g/(d+1)>.05;C[j]=v?w?1:.7:0;C[j+1]=v?w?.93:.08:0;C[j+2]=v?w?.8:.05:0}}}
  TN.pa.updateRange.count=TN.ca.updateRange.count=TN.nt*3;TN.pa.needsUpdate=TN.ca.needsUpdate=true;for(const k of'hmij')tnShow(T[k])}
// ---- on foot: piers, stations, girders; what lies further out than 30 m is moved with the lift tower. nv: does not hold up the camera ----
function tnCols(rb){if(!TN.G)return;const D=bcData();for(const p of TN.P)for(const [x,z,hx,hz,y0,y1] of D[p.wd?'b296':'b290'].meta.box)rb(p.x+OW2X+x*p.c+z*p.s,p.z+OW2Z-x*p.s+z*p.c,2*hx,2*hz,p.ya,y0,y1);
  for(const p of TN.S)for(const [x,z,hx,hz,y0,y1,nv] of D[p.big?'b299':'b292'].meta.box){let a=x-hx,b=x+hx;if(a>TN.W2)a+=p.w;if(b>TN.W2)b+=p.w;const m=(a+b)/2,c=rb(p.x+OW2X+m*p.c+z*p.m*p.s,p.z+OW2Z-m*p.s+z*p.m*p.c,b-a,2*hz,p.ya,y0,y1);if(nv)c.nv=true}
  // the girders, in short pieces
  for(const l of TN.L)for(const p of l.t)for(const e of p.Q){const n=Math.ceil(e.l/(e.r?7:60));for(let i=0;i<n;i++){const d=e.l/n,[x,z,fx,fz]=tnAt(p,Math.min(p.len-.001,e.s+(i+.5)*d));rb(x+OW2X,z+OW2Z,2.8,d+(e.r?.1:0),Math.atan2(fx,fz),57.2,60)}}elInit()}
