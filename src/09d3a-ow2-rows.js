// ---------- map 2: buildings along the streets (V359) ----------
// ow2BldPlan (09d3) sets one exhibit into the middle of a block. Here, when that plan and the towers' (09d6c) are done, single places are
// changed without moving anything else: road and track pieces that joined no street give way to real buildings, and in the trial district
// (the industrial one at the grand avenue) every street gets a front: first the corners, then rows of buildings side by side 7 m behind the
// kerb, with a gateway into the yard behind them; one block in six leaves a side open as a square. Towers standing loose between the streets
// move up to the building line. Everything placed is tested against roads, buildings, towers, skyways, bridges, canals and shafts.
const OW2R={IN:3,GAP:1.6,GATE:17,OUT:new Set(['b06','b12','b08']),
  // width along the street decides what fits; weight, and whether it may stand on a corner
  ROW:[['b37',1.4,0],['b17',2,0],['b38',2.4,1.2],['b35',2,1],['b34',1.2,1],['b18',.6,0],['b02',.3,0],['b260',.6,2.3],['b261',2.4,0],['b262',1.8,0]],
  YARD:['b46','b47','b16','b20','b25','b04','b18'],stat:null};
function*ow2RowPlan(X){const t0=performance.now(),{P,T,ti,hit,put,fill,q,seg}=X,A2=(x,z,a,w,d)=>TW_OB(x,z,a,w,d);let sd=7717;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  const st=OW2R.stat={swap:0,corner:0,row:0,yard:0,tower:0,cells:0};
  // ---- what the first plan does not test: towers, skyways and bridges, canals, shafts ----
  const TQ=new Map(),tk=(x,z)=>Math.floor(x/300)*100000+Math.floor(z/300),tb=p=>{const t=TW.T[p.k];return A2(p.x,p.z,p.ya,t.w*p.sx,t.d*p.sx)},tadd=(p,n)=>{const k=tk(p.x,p.z);if(!TQ.has(k))TQ.set(k,[]);TQ.get(k).push([n,tb(p)])};TW.P.forEach(tadd);
  const LN=[...OW2.sl.map(s=>seg(s[0],s[1],s[3],s[4],2*s[6]+26,10)),...OW2.ob.map(s=>seg(s[0],s[1],s[2],s[3],s[4]+10,10)),...OW2.CAN.map(s=>seg(s[0],s[1],s[2],s[3],84,20))];
  const open=(x,z,a,w,d,not=-1,m=14)=>{const r=Math.hypot(w,d)/2,B=A2(x,z,a,w,d),B7=A2(x,z,a,w+m,d+m);if(q.octR(x,z)<OW2.stair[2]+14+r||q.inShaft(x,z,r+4)||q.nearEX(x,z,r))return false;for(const L of LN)if(TW_LAP(B,L))return false;
    for(let i=Math.floor((x-r-90)/300);i<=Math.floor((x+r+90)/300);i++)for(let j=Math.floor((z-r-90)/300);j<=Math.floor((z+r+90)/300);j++)for(const [n,o] of TQ.get(i*100000+j)||[])if(n!==not&&TW_LAP(B7,o))return false;return true};
  X.open=(k,x,z,yaw)=>open(x,z,yaw,T[k].w,T[k].d);
  // ---- the pieces of road and track ----
  const bad=P.filter(p=>OW2R.OUT.has(T[p[0]].bl));{let n=0;for(const p of P)if(!OW2R.OUT.has(T[p[0]].bl))P[n++]=p;P.length=n}
  const D=q.DIS.find(d=>d.t==='ind'&&Math.abs(d.a-1.118)<.01);
  const inD=(x,z)=>{if(!D)return false;const [u,v]=D.I(x,z);for(const C of D.C.values())if(u>C.u0-1&&u<C.u1+1&&v>C.v0-1&&v<C.v1+1)return true;return false};
  if(D){let n=0;for(const p of P)if(!inD(p[5],p[6]))P[n++]=p;P.length=n}
  // the pavements lie at .7 m since V357: the buildings planned for the old platforms (1.1 m) come down on them
  for(const p of P)if(Math.abs(p[2]%1-.1)<1e-4)p[2]-=.4;
  X.reset();
  for(const p of bad){if(inD(p[5],p[6]))continue;st.swap++;const g=p[7];if(Math.abs(p[2]%1-.1)<1e-4)p[2]-=.4;if(g)fill(g[0],g[1],g[2],g[3],g[4],p[2],g[6],g[7].filter(b=>!OW2R.OUT.has(b)),0);else for(const b of['b25','b03','b15']){const k=ti(b);if(k>=0&&!hit(k,p[5],p[2],p[6],p[4],1)){put(k,p[5],p[2],p[6],p[4]);break}}}
  yield;ow2GatePlan(X);X.reset();
  if(!D)return;yield;
  // ---- the trial district ----
  const sw=D.T.sw,RW=OW2R.ROW.map(([b,w,c])=>[ti(b),w,c]).filter(o=>o[0]>=0),YD=OW2R.YARD.map(ti).filter(k=>k>=0),IN=OW2R.IN,GP=OW2R.GAP,PH=[0,-PI/2,PI,PI/2],cap=(x,z,r,y)=>X.capBR(x,z,r,1e9,y);
  const road=(x,z)=>{for(const n of OW2.rh.get(tk(x,z))||[]){const r=OW2.rd[n];if(r[5]<1&&r[4]===sw&&segDW(x,z,r)<r[4]/2)return true}return false},segDW=(px,pz,r)=>{const dx=r[2]-r[0],dz=r[3]-r[1],t=clamp(((px-r[0])*dx+(pz-r[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(r[0]+dx*t-px,r[1]+dz*t-pz)};
  let nc=0;
  for(let i=0;i<D.U.length-1;i++)for(let j=0;j<D.V.length-1;j++){const u0=D.U[i]+sw/2+4+IN,u1=D.U[i+1]-sw/2-4-IN,v0=D.V[j]+sw/2+4+IN,v1=D.V[j+1]-sw/2-4-IN,W=u1-u0,H=v1-v0;if(W<60||H<60)continue;
    const [mx,mz]=D.W((u0+u1)/2,(v0+v1)/2);if(Math.hypot(mx-D.x,mz-D.z)>2600)continue;const C=D.C.get(i*1000+j),y=C?.7:.25;yield;nc++;
    // the four building lines, walked so that each ends at the corner its corner building looks at
    const S=PH.map((ph,n)=>{const c=Math.round(Math.cos(ph)),s=Math.round(Math.sin(ph)),L=n%2?H:W;return{ph,L,tu:c,tv:-s,nu:s,nv:c,u:n===0||n===3?u0:u1,v:n<2?v0:v1}}),
      at=(o,s,n)=>D.W(o.u+o.tu*s+o.nu*n,o.v+o.tv*s+o.nv*n),yw=o=>D.a+o.ph,fr=(o,s)=>{const [x,z]=at(o,s,-9-IN+3);return road(x,z)};
    const can=(o,k,s,ex=GP)=>{const t=T[k],[x,z]=at(o,s,t.d/2);return D.mine(...D.I(x,z))&&!hit(k,x,y,z,yw(o),1)&&open(x,z,yw(o),t.w,t.d)&&t.h<cap(x,z,t.r,y)?[x,z]:null};
    // towers inside the block that stand back from every street move up to the nearest line
    const TI=[];for(const n of[...new Set([[mx,mz],...S.map(o=>at(o,0,0)),...S.map(o=>at(o,o.L/2,0))].map(([x,z])=>tk(x,z)))].flatMap(k=>(TQ.get(k)||[]).map(e=>e[0]))){const p=TW.P[n],[u,v]=D.I(p.x,p.z);if(u>u0-9&&u<u1+9&&v>v0-9&&v<v1+9)TI.push([n,u,v])}
    for(const [n,u,v] of TI){const p=TW.P[n],t=TW.T[p.k],da=((p.ya-D.a)%PI+PI)%PI,tw=da>.7&&da<2.4,hu=(tw?t.d:t.w)*p.sx/2,hv=(tw?t.w:t.d)*p.sx/2,opt=[];
      S.forEach((o,q0)=>{const hs=o.tu?hu:hv,hn=o.tu?hv:hu,s=(u-o.u)*o.tu+(v-o.v)*o.tv,dn=(u-o.u)*o.nu+(v-o.v)*o.nv-hn;for(const e of[0,8,-8,18,-18,30,-30,45,-45])opt.push([Math.abs(dn)+Math.abs(e)*.8,o,clamp(s+e,hs,o.L-hs),hn])});opt.sort((a,b)=>a[0]-b[0]);
      for(const [c,o,s,hn] of opt){if(c>150)break;const [x,z]=at(o,s,hn);if(!fr(o,s)||!open(x,z,p.ya,t.w*p.sx,t.d*p.sx,n)||X.lapRoad(x,z,p.ya,t.w*p.sx,t.d*p.sx)||t.h*p.sy>cap(x,z,60,0))continue;
        const L=TQ.get(tk(p.x,p.z));L.splice(L.findIndex(e=>e[0]===n),1);p.x=x;p.z=z;tadd(p,n);st.tower++;break}}
    // corners first
    const cw=[0,0,0,0],cd=[0,0,0,0];
    S.forEach((o,n)=>{const e=S[(n+1)%4];if(!fr(o,o.L-14)||!fr(e,14))return;const c=RW.filter(r=>r[2]),pool=c.slice();while(pool.length){let tot=0;for(const r of pool)tot+=r[2];let g=rnd()*tot,m=0;for(;m<pool.length-1;m++){g-=pool[m][2];if(g<=0)break}
        const k=pool.splice(m,1)[0][0],t=T[k],p=can(o,k,o.L-t.w/2);if(p){put(k,p[0],y,p[1],yw(o));cw[n]=t.w;cd[n]=t.d;st.corner++;return}}});
    // then the rows; a gateway in one or two of the sides, and now and then a whole side left open
    const big=W>150&&H>150,sq=big&&C&&Math.hypot(mx-OW2X-1237,mz-OW2Z-2299)>420&&nc%7===3?Math.floor(rnd()*4):-1,g0=Math.floor(rnd()*4);
    S.forEach((o,n)=>{if(n===sq)return;const a=cd[(n+3)%4]?cd[(n+3)%4]+GP:0,b=o.L-(cw[n]?cw[n]+GP:0),iv=[];
      const gt=big&&sq<0&&(n===g0||n===(g0+2)%4)?lerp(a,b,.35+rnd()*.3):-1;let s0=-1;
      for(let s=a;s<=b+.01;s+=3){const ok=s+3<=b+.01&&!(gt>0&&s+3>gt-OW2R.GATE/2&&s<gt+OW2R.GATE/2)&&fr(o,s+1.5)&&(([x,z])=>!X.lapRoad(x,z,yw(o),3,30)&&open(x,z,yw(o),3,28))(at(o,s+1.5,15));if(ok&&s0<0)s0=s;if(!ok&&s0>=0){iv.push([s0,s+3>b?Math.min(b,s+2):s]);s0=-1}}
      for(const [p,r] of iv)row(o,p,r)});
    function row(o,p,r){const L=r-p;if(L<16)return;
      // sequences drawn at random, the best fitting first; no two alike side by side
      const Q=[];for(let n=0;n<70;n++){const s=[];let l=0,lk=-1,sc=0;for(let e=0;e<14;e++){const f=RW.filter(c=>c[0]!==lk&&l+T[c[0]].w<=L);if(!f.length)break;let tot=0;for(const c of f)tot+=c[1];let g=rnd()*tot,m=0;for(;m<f.length-1;m++){g-=f[m][1];if(g<=0)break}
          lk=f[m][0];s.push(lk);l+=T[lk].w+GP}
        if(!s.length)break;l-=GP;sc=(L-l)+(s.length-new Set(s).size)*3;Q.push([sc,s,L-l])}
      Q.sort((a,b)=>a[0]-b[0]);
      for(const [,s,re] of Q.slice(0,12)){const g=s.length>1?Math.min(3,GP+re/(s.length-1)):GP,l=s.reduce((v,k)=>v+T[k].w,0)+g*(s.length-1);let c=p+(L-l)*(s.length>1?.5:0);const pl=[];
        for(const k of s){const t=T[k],w=can(o,k,c+t.w/2);if(!w)break;pl.push([k,w]);c+=t.w+g}if(pl.length<s.length)continue;for(const [k,w] of pl){put(k,w[0],y,w[1],yw(o));st.row++}return}
      // nothing fits as a whole: halves
      if(L>40){row(o,p,p+L/2-1);row(o,p+L/2+1,r)}}
    // something of the works in the yard, with room to walk and fight round it
    if(C&&big&&nc%3){const w=W-2*72,h=H-2*72,c=[];for(const k of YD)for(const f of[0,PI/2]){const t=T[k];if((f?t.d:t.w)<w-26&&(f?t.w:t.d)<h-26)c.push([k,f])}if(c.length){const [k,f]=c[Math.floor(rnd()*c.length)];if(!hit(k,mx,y,mz,D.a+f)&&open(mx,mz,D.a+f,T[k].w+10,T[k].d+10)){put(k,mx,y,mz,D.a+f);st.yard++}}}}
  st.cells=nc;TW.H.clear();TW.P.forEach((p,i)=>{const k=Math.floor(p.x/500)*100000+Math.floor(p.z/500);if(!TW.H.has(k))TW.H.set(k,[]);TW.H.get(k).push(i)});st.ms=Math.round(performance.now()-t0)}
