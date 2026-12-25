// ---------- map 2: the buildings of the blocks, in rows along the streets (V361) ----------
// Every block of the plan (OW2.cells, a rectangle in the frame u,v of its wedge) is built as blocks of real cities are: buildings side by
// side on the building lines, fronts to the street, the corner ones looking at the wider road; one or two gateways lead into an open
// yard. A block keeps to a small palette of models of like height; the height follows a plan: the core and the sides at avenues and
// rings high, side streets lower, the outskirts low. Housing estates are slabs in parallel lines, plants are halls in lines behind the
// works' front along the main road, parks stay open. Towers (09d6c) stand first, the rows go round them.
// Everything is tested in the block's own frame as rectangles: between two of them less than 2 m (nobody gets in) or at least 6 m.
const OW2R={IN:3,GAP:1.6,
  // palettes by height level (metres): 0 to 45, 1 to 60, 2 to 100, 3 to 110, 4 to 160, 5 over 150
  LV:[[['b37','b17','b18'],['b17','b37','b261'],['b18','b37','b17'],['b37','b17','b261']],[['b37','b38','b18'],['b38','b37','b17'],['b38','b37','b18']],[['b38','b35','b37'],['b38','b34','b35'],['b35','b38','b34']],
    [['b35','b34','b38'],['b34','b35','b38'],['b34','b38','b35']],[['b34','b24','b35'],['b35','b34','b38'],['b34','b35','b24'],['b34','b38','b35']],[['b34','b24','b35'],['b02','b34','b35'],['b31','b34','b35'],['b32','b35','b34'],['b24','b34','b38']]],
  LO:[['b18','b37','b38'],['b38','b18','b37'],['b37','b18','b38']],IND:[['b18','b37','b25'],['b18','b25','b17'],['b25','b37','b17'],['b37','b18','b17']],FILL:[['b17','b261','b262'],['b17','b261'],['b260','b17','b261'],['b260','b17','b24'],['b24','b260','b17'],['b24','b260','b17']],
  // estates: up to three models of like size together; the tall b13 only behind lower fronts. LOW: where nothing bigger stands free
  EST:[['b34','b35'],['b35','b38','b34'],['b34','b38'],['b35','b34','b13'],['b38','b35'],['b34','b35','b38'],['b35','b34']],LOW:['b17','b261','b262'],HALL:['b41','b40','b42','b39'],SHED:[['b11','b25','b18'],['b25','b18','b37'],['b11','b18','b37']],TANK:['b47','b20','b16','b04','b20'],YARD:['b262','b261','b20','b17','b261','b47'],stat:null};
// a block's sides (0 v0, 1 u1, 2 v1, 3 u0) as building lines, walked with the block on the left hand: start, length, direction, the way in;
// w the width of its road (0: none). R: ground taken, as [u0,u1,v0,v1,kind] (kind 1: kept free, 2: a tower). A bent block ends at the seam.
function ow2Lay(C){if(C.Y)return C.Y;const T8=Math.SQRT2-1,I=n=>C.sd[n]>=60?0:C.sd[n]<0?0:OW2R.IN,u0=C.u0+I(0),u1=C.u1-I(1),v0=C.v0+I(2),v1=C.v1-I(3),sm=C.seam,b=T8*(v1-46)-3,ua=sm<0?-b:u0,ub=sm>0?b:u1,h=ow2Hash(C.k*977+C.i,C.j*31+7);
  const S=[[0,u0,v0,u1-u0,2],[-PI/2,u1,v0,v1-v0,1],[PI,ub,v1,ub-ua,3],[PI/2,u0,v1,v1-v0,0]].map(([ph,u,v,L,q],n)=>{const c=Math.round(Math.cos(ph)),s=Math.round(Math.sin(ph));return{n,ph,u,v,L,tu:c,tv:-s,nu:s,nv:c,w:Math.max(0,C.sd[q])}});
  const Y=C.Y={S,R:[],u0,u1,v0,v1,h,at:(o,s,n)=>[o.u+o.tu*s+o.nu*n,o.v+o.tv*s+o.nv*n],rect:(o,s,w,d,n=0)=>{const [u,v]=Y.at(o,s,n+d/2),a=(o.tu?w:d)/2,e=(o.tu?d:w)/2;return[u-a,u+a,v-e,v+e]},
    in:r=>r[2]>v0-.1&&r[3]<v1+.1&&(sm<0?r[0]>-(T8*r[2]-3):r[0]>u0-.1)&&(sm>0?r[1]<T8*r[2]-3:r[1]<u1+.1),
    // free ground: next to or behind something either tight or a passage
    ok:(r,m=6)=>{for(const o of Y.R){const a=Math.max(o[0]-r[1],r[0]-o[1]),b=Math.max(o[2]-r[3],r[2]-o[3]);if(a<.9&&b<.9)return false;if(o[4]===1)continue;const g=a<0?b:b<0?a:99;if(g>2.1&&g<m)return false}return true}};
  if(C.svc)Y.R.push([...C.svc,1]);
  // now and then a small square at a main crossing, or the whole block as a market place
  else if(!C.E&&!C.big&&C.t!=='park'&&C.t!=='ind'&&u1-u0>150&&v1-v0>90){const e=[0,1,2,3].filter(n=>S[n].w>=30&&S[(n+1)%4].w>=30);if(e.length&&h<.075){const o=S[e[Math.floor(h*997)%e.length]];if(h<.014)Y.sq=2;else{Y.sq=1;Y.R.push([...Y.rect(o,o.L-34,70,62),1])}}}
  return Y}
function*ow2RowPlan(X){const t0=performance.now(),{P,T,ti,put,q}=X,st=OW2R.stat={cells:0,row:0,yard:0,est:0,plant:0,park:0,sq:0},GP=OW2R.GAP;
  yield;ow2GatePlan(X);
  // what crosses or touches a block: skyways, bridges, ramps, canals, landmarks and gates placed before, as boxes in a 300 m grid
  const EG=new Map(),ex=(b,y0=0)=>{const r=Math.hypot(b[4],b[5]);for(let i=Math.floor((b[0]-r)/300);i<=Math.floor((b[0]+r)/300);i++)for(let j=Math.floor((b[1]-r)/300);j<=Math.floor((b[1]+r)/300);j++){const k=i*100000+j;if(!EG.has(k))EG.set(k,[]);EG.get(k).push(b)}b[6]=y0};
  const sg=(ax,az,bx,bz,w,y0)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/400);for(let i=0;i<n;i++)ex(X.seg(lerp(ax,bx,i/n),lerp(az,bz,i/n),lerp(ax,bx,(i+1)/n),lerp(az,bz,(i+1)/n),w,4),y0)};
  for(const s of OW2.sl)sg(s[0],s[1],s[3],s[4],2*s[6]+10,Math.min(s[2],s[5])-14);for(const s of OW2.ob)sg(s[0],s[1],s[2],s[3],s[4]+8,s[5]-12);for(const s of OW2.CAN)sg(s[0],s[1],s[2],s[3],72,-9);
  for(const p of P){const t=T[p[0]];ex(TW_OB(p[5],p[6],p[4],t.w+3,t.d+3),-9)}
  yield;const roadAt=(x,z)=>{for(const n of OW2.rh.get(Math.floor(x/300)*100000+Math.floor(z/300))||[]){const r=OW2.rd[n];if(r[5]>1)continue;const dx=r[2]-r[0],dz=r[3]-r[1],t=clamp(((x-r[0])*dx+(z-r[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(r[0]+dx*t-x,r[1]+dz*t-z)<r[4]/2)return true}return false};
  let nc=0,sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},pick=A=>A[Math.floor(rnd()*A.length)],ks=A=>A.map(ti).filter(k=>k>=0);
  // too many bare small parks: about three of four are built like the nearest ordinary block of their wedge
  {const K=C=>!C.big&&!(C.E>0)&&['core','slab','mid','hab','old'].includes(C.t),N=OW2.cells.filter(K);for(const C of OW2.cells.filter(C=>C.t==='park'&&!C.big&&ow2Hash(C.k*331+C.i*17+5,C.j*53+11)<.75)){let b=null,bd=1e18;for(const e of N)if(e.k===C.k){const d=(e.x-C.x)**2+(e.z-C.z)**2;if(d<bd){bd=d;b=e}}C.t=b?b.t:'mid';st.pk=(st.pk||0)+1}yield}
  for(const C of OW2.cells){if(++nc%10===0)yield;sd=1+Math.floor(ow2Hash(C.k*7919+C.i*131,C.j*17+3)*2147483000);const Y=ow2Lay(C),{S,R}=Y,o=q.octR(C.x,C.z),W=Y.u1-Y.u0,H=Y.v1-Y.v0;if(W<14||H<14)continue;st.cells++;
    const E9=[],es=new Set();{const r=Math.hypot(C.w,C.d)/2+60;for(let i=Math.floor((C.x-r)/300);i<=Math.floor((C.x+r)/300);i++)for(let j=Math.floor((C.z-r)/300);j<=Math.floor((C.z+r)/300);j++)for(const b of EG.get(i*100000+j)||[])if(!es.has(b)){es.add(b);if(TW_LAP(b,TW_OB(C.x,C.z,C.a,C.w+80,C.d+4)))E9.push(b)}}
    let y=.7,hm=1e9;const t=C.t,far=o>5900;// the outskirts: looser rows, an alley after every second building
    const can=(o,k,s,n=0,m=6)=>{const t=T[k];if(t.h>hm)return null;const r=Y.rect(o,s,t.w,t.d,n);if(!Y.in(r)||!Y.ok(r,m))return null;if(E9.length){const [x,z]=C.W((r[0]+r[1])/2,(r[2]+r[3])/2),b=TW_OB(x,z,C.a+o.ph,t.w,t.d);for(const e of E9)if(y+t.h>e[6]&&(y<18||e[6]>0)&&TW_LAP(b,e))return null}return r},
      set=(o,k,r)=>{const [x,z]=C.W((r[0]+r[1])/2,(r[2]+r[3])/2);put(k,x,y,z,C.a+o.ph);R.push(r)};
    // the free lengths of a building line for a row at least 30 m deep
    const free=(o,p=0,r=o.L)=>{let F=[[p,r,1,1]];for(const e of R){const s0=o.tu?(o.tu>0?e[0]-o.u:o.u-e[1]):(o.tv>0?e[2]-o.v:o.v-e[3]),s1=s0+(o.tu?e[1]-e[0]:e[3]-e[2]),n0=o.nu?(o.nu>0?e[0]-o.u:o.u-e[1]):(o.nv>0?e[2]-o.v:o.v-e[3]);if(n0>31)continue;const g=e[4]===1?3:GP,G=[];
          for(const f of F){if(s1+g<=f[0]||s0-g>=f[1]){G.push(f);continue}if(s0-g>f[0])G.push([f[0],s0-g,f[2],0]);if(s1+g<f[1])G.push([s1+g,f[1],0,f[3]])}F=G}return F.filter(f=>f[1]-f[0]>=16)};
    // one row: sequences drawn at random from the palette, no two alike side by side; the best fitting stands. c0,c1: the end is a street corner
    const row=(o,[p,r,c0,c1],K,FL,gate,cr)=>{const L=r-p,co=cr>=0&&rnd()<.45;let B=null,bc=1e9;
      for(let n=0;n<26&&bc>1.2;n++){const s=[];let c=p,lk=-1,pr=0,gt=gate&&L>70?p+L*(.3+rnd()*.4):1e9,al=0;
        const cap=co&&c1?T[cr].w+GP:0;if(co&&c0){const t=T[cr],m=S[(o.n+3)%4];if(roads.includes(m)&&t.w<L-20){const R0=can(o,cr,c+t.w/2);if(R0){s.push([cr,R0,m]);c+=t.w+GP}}}
        for(let e=0;e<16;e++){if(c>gt||far&&pr>1&&r-c>75){c+=8.6+rnd()*5;if(c>gt)al=1;gt=1e9;lk=-1;pr=0}const m=r-cap-c,f=[];for(const k of K)if(k!==lk&&T[k].w<=m){const q0=can(o,k,c+T[k].w/2);if(q0)f.push([k,q0])}if(!f.length)for(const k of FL)if(k!==lk&&T[k].w<=m){const q0=can(o,k,c+T[k].w/2);if(q0)f.push([k,q0])}
          if(!f.length){const m0=r-cap-c;if(m0>50&&e<12){c+=8;lk=-1;al++;continue}break}const g=pick(f);s.push([g[0],g[1],o]);pr++;lk=g[0];c+=T[lk].w+GP}
        if(!s.length)continue;if(cap){const t=T[cr],q0=can(o,cr,r-t.w/2);if(q0&&c<=r-t.w+.1){const re=r-t.w-c;s.push([cr,q0,o]);const v=re+al*3;if(v<bc&&(re<.5||re>4.4)){bc=v;B=[s,0]}continue}}
        const re=r-c+GP,v=(c1?re<6?re:re*1.4:re<.4?0:re<4.4?30+re:re)+al*3+(s.length>2&&new Set(s.map(e=>e[0])).size<2?4:0);if(v<bc){bc=v;B=[s,re]}}
      if(!B)return;for(const [k,r0,f] of B[0]){set(f,k,r0);st.row++}};
    // a line of houses of several models, now and then two alike side by side, no strict turns; even gaps of at least g. D: depth of the line (0: all fronts on the
    // building line), one: a model that comes once. Where one is not free a smaller one or a low building stands instead
    const line=(K,o,s0,s1,n0,D,g,one=-1)=>{const L=s1-s0,Q=[];let w=0,lk=-1;for(;;){const f=K.filter(k=>w+T[k].w+g*Q.length<=L),h=f.filter(k=>k!==lk);if(!f.length)break;const n=Q.length;lk=pick(h.length&&(n<2||Q[n-2]===lk||rnd()<.6)?h:f);Q.push(lk);w+=T[lk].w}
      if(one>=0&&Q.length){const i=Math.floor(rnd()*Q.length),v=w-T[Q[i]].w+T[one].w;if(v+g*(Q.length-1)<=L){Q[i]=one;w=v}}
      const gp=Q.length>1?(L-w)/(Q.length-1):0;let c=Q.length>1?s0:s0+(L-w)/2;for(const k of Q){const m=c+T[k].w/2;c+=T[k].w+gp;for(const e of[k,...K.filter(e=>e!==k&&T[e].w<=T[k].w),...ks(OW2R.LOW)]){const r=can(o,e,m,n0+(D?(D-T[e].d)/2:0),8);if(r){set(o,e,r);break}}}};
    const grid=(k,o,s0,s1,n0,g)=>{const t=T[k],L=s1-s0,m=Math.floor((L+g)/(t.w+g));for(let i=0;i<m;i++){const s=m>1?s0+t.w/2+(L-t.w)*i/(m-1):s0+L/2,r=can(o,k,s,n0,8);if(r)set(o,k,r)}return m};
    // which sides have a road (or the canal's quay): the wider one first, of two alike the longer
    const roads=S.filter(o=>o.w&&o.L>14&&(o.w===76||[.5,.2,.8].some(f=>roadAt(...C.W(...Y.at(o,o.L*f,-(o.w>=90?25:o.w>=70?20:4+OW2R.IN)-4)))))).sort((a,b)=>b.w-a.w||b.L-a.L);
    const main=roads[0]||S[0];
    const block=(lv,PAL,cap)=>{const v=Math.floor(Y.h*7919),pal=l=>ks(PAL?PAL[v%PAL.length]:far&&l<2?OW2R.LO[v%3]:OW2R.LV[l][v%OW2R.LV[l].length]).filter(k=>T[k].h<=cap),fil=l=>ks(far?['b17','b260']:OW2R.FILL[l]).filter(k=>T[k].h<=cap),ord=[...roads].sort((a,b)=>(b.n%2===main.n%2)-(a.n%2===main.n%2)||b.w-a.w),cr=ti('b260');
      ord.forEach((s,i)=>{const l=clamp(lv+(s.w>=70?1:s.w===20&&i>1&&v%3?-1:0),0,5),K=pal(l),F=fil(l),c=l<2&&T[cr].h<=cap?cr:-1;if(!K.length||i>1&&s.w<30&&(far?v%4:v%4===0))return;/* side streets of the outskirts: open yards */for(const f of free(s))row(s,f,K,F,i===1||ord.length<2?1:0,i<2?c:-1)})};
    if(Y.sq===2){st.sq++;const k=ti(rnd()<.5?'b21':'b10'),r=can(main,k,main.L/2,(main.n%2?W:H)/2-T[k].d/2,8);if(r&&rnd()<.7)set(main,k,r);continue}
    if(C.big&&t==='hab'){st.est++;const A=ks(pick(OW2R.EST)),z=ti('b13'),F=A.filter(k=>k!==z),dp=K=>Math.max(...K.map(k=>T[k].d)),hi=A.includes(z),gw=K=>{const w=Math.max(...K.map(k=>T[k].w));return w>100?34:w>75?30:26},s0=S[0],s2=S[2],dF=dp(F),tl=hi&&H>=dF*2+T[z].d+80,/* the tall ones in the inner lines, on a shallow block in the back one */
        I=tl?[z]:F,B=hi&&!tl?[z]:F,dB=dp(B),D=dp(I),m=clamp(Math.floor((H-dF-dB-34)/(D+36)),0,3),gap=(H-dF-dB-m*D)/(m+1);line(F,s0,0,s0.L,0,0,gw(F));line(B,s2,0,s2.L,0,0,gw(B));
      // the lines between: some leave the middle open as a green with a pavilion
      const op=W>300&&m&&rnd()<.5;for(let i=1;i<=m;i++){const n=dF+gap+(i-1)*(D+gap);if(op){line(I,s0,0,W*.29,n,D,gw(I));line(I,s0,W*.71,W,n,D,gw(I))}else line(I,s0,0,W,n,D,gw(I))}
      if(op){const p=ti(pick(['b21','b15','b21'])),r=can(s0,p,W/2,H/2-T[p].d/2,10);if(r)set(s0,p,r)}continue}
    if(C.big&&t==='ind'){st.plant++;const a=main.n%2?(S[0].w>=S[2].w?S[0]:S[2]):main,b=S[(a.n+2)%4],K=ks(OW2R.IND[Math.floor(Y.h*7919)%4]);for(const f of free(a))row(a,f,K,ks(OW2R.FILL[0]),1,ti('b260'));
      const dm=Math.max(...K.map(k=>T[k].d))+22,N=H-dm,hk=ks(OW2R.HALL).filter(k=>T[k].d<=N&&T[k].w<=W-60),flip=rnd()<.5;let u0=0,u1=b.L;
      const big=()=>{const k=pick(hk),w=T[k].w,r=can(b,k,flip?b.L-w/2:w/2);if(!r)return false;set(b,k,r);if(flip)u1=b.L-w-24;else u0=w+24;return true};
      if(!(hk.length&&rnd()<.42&&big())){/* sheds of several kinds in lines, the big works hall b46 once at most */const wk=ti('b46'),h1=wk>=0&&rnd()<.55&&T[wk].d<=N,Q=ks(pick(OW2R.SHED)).filter(k=>T[k].d<=N),X=Math.max(0,...Q.map(k=>T[k].w)),d=Math.max(h1?T[wk].d:0,...Q.map(k=>T[k].d)),w=Math.min(b.L-90,3*X+48),m=Math.max(1,Math.floor((N+28)/(d+28))),p=m>1?Math.min((N-d)/(m-1),d+44):0,at=Math.floor(rnd()*m);if(Q.length&&w>=X){for(let i=0;i<m;i++)line(Q,b,flip?b.L-w:0,flip?b.L:w,i*p,d,24,h1&&i===at?wk:-1);if(flip)u1=b.L-w-24;else u0=w+24}}
      // tanks and chimneys in lines on the rest of the yard
      const tk=ks(OW2R.TANK).filter(k=>T[k].w<=u1-u0);if(tk.length){const k=pick(tk),t=T[k],m=clamp(Math.floor((N+20)/(t.d+26)),1,3),p=m>1?(N-t.d)/(m-1):0;for(let i=0;i<m;i++)grid(k,b,u0,u1,i*p,22)}continue}
    if(t==='park'){st.park++;const pv=ti('b21'),c=k=>can(main,k,main.L/2,(main.n%2?W:H)/2-T[k].d/2,8);if(C.big){const k=ti(pick(['b26','b10','b15','b01'])),r=c(k);if(r)set(main,k,r);if(rnd()<.8)for(const f of[.16,.84])for(const e of rnd()<.6?[0,2]:[0]){const s=S[e],r=can(s,pv,s.L*f,26,8);if(r)set(s,pv,r)}}else if(rnd()<.75){const k=rnd()<.7?pv:ti('b10'),r=c(k);if(r)set(main,k,r)}continue}
    // the dense quarters: rows round a yard; on a platform the same up on the deck, and low ones between the columns under it
    const lv=t==='core'?(o<3000?4:3):t==='slab'?(far?2:3):t==='mid'?(o<3400?3:o<5600?2:1)+(Y.h*31%1<.22?1:0):t==='hab'?2:(o<4200?1:0)+(Y.h*31%1<.3?1:0);
    if(C.E){if(!C.lift){hm=C.E-11.3;const n0=R.length;for(const a of[C.u0+2,C.u1-10])for(const b of[C.v0+2,C.v1-10])R.push([a,a+8,b,b+8,0]);block(0,null,hm);R.length=n0;hm=1e9}if(C.top){y=C.E+.7;block(Math.min(lv,3),null,1e9)}continue}
    block(t==='ind'?1:lv,t==='ind'?OW2R.IND:null,1e9);
    if(Y.h*53%1<.42&&W>120&&H>90){const k=ti(pick(t==='ind'?OW2R.TANK:OW2R.YARD)),r=can(main,k,main.L*(.4+rnd()*.2),(main.n%2?W:H)/2-T[k].d/2,9);if(r){set(main,k,r);st.yard++}}}
  st.ms=Math.round(performance.now()-t0)}
