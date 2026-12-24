// ---------- map 2: the road net (V360): what a road must know about the others ----------
// The plan (OW2.rd) stays as it is; here the ground roads are looked at together before they are drawn, so junctions come out clean:
// - every road gets one of four channels, roads that touch never the same one. RN.T is a picture from above that follows the camera (2 m a texel):
//   each channel holds the distance to the edge of the nearest road of that channel (inside negative, in 32 m). A road's shader (09d6h) reads the other
//   three and so knows where another road runs, how far its edge is and at what angle it comes; the pavement reads the smallest: how far the asphalt is.
// - a street that ends at another road ends at its far kerb (or at the middle of an avenue) and does not stick out behind it.
// - places for the painted fields where robots change form ("turning zones"): before crossings of the avenues, clear of any other road.
// - medians open at crossings and end in a round nose; raised kerbs run along the avenues where nothing joins them.
// RN.solid lists what was laid of stone: [ax, az, bx, bz, width, top].
const RN={R:[],solid:[],T:null,u:{rmT:{value:null},rmC:{value:new THREE.Vector4(1e9,0,1/2048,0)}},c:[1e9,0],S:2048,stat:null};
const RN_T8=Math.SQRT2-1;// tan 22.5: the ring roads' bends
// RP: ground road pieces [ax,az,bx,bz (ends as drawn), width, key of its line, kind 3 street / 4 avenue, top, ext (how far each end lies past its node), bend]
function*rnPlan(RP,MD,K){const t0=performance.now(),R=RN.R=RP.map(([ax,az,bx,bz,W,key,kind,top,ext,bend])=>{const L=Math.hypot(bx-ax,bz-az);return{x:(ax+bx)/2,z:(az+bz)/2,ux:(bx-ax)/L,uz:(bz-az)/L,hl:L/2,hw:W/2,W,key,kind,top,xt:Array.isArray(ext)?ext:[ext,ext],bend:bend===true?3:bend||0,c:0}}),CS=160,G=new Map();
  const cells=(p,m,f)=>{const ex=Math.abs(p.ux)*p.hl+Math.abs(p.uz)*p.hw+m,ez=Math.abs(p.uz)*p.hl+Math.abs(p.ux)*p.hw+m;for(let a=Math.floor((p.x-ex)/CS);a<=Math.floor((p.x+ex)/CS);a++)for(let b=Math.floor((p.z-ez)/CS);b<=Math.floor((p.z+ez)/CS);b++)f(a*100000+b+50000)};
  // long roads are listed only where they run
  const near=(p,m,q)=>{const a=(Math.floor(q/100000)+.5)*CS,b=(q-Math.floor(q/100000)*100000-49999.5)*CS,dx=a-p.x,dz=b-p.z,h=CS*.71+m;return Math.abs(dx*p.ux+dz*p.uz)<p.hl+h&&Math.abs(dx*p.uz-dz*p.ux)<p.hw+h};
  R.forEach((p,i)=>{p.i=i;cells(p,14,q=>{if(p.hl>300&&!near(p,14,q))return;let A=G.get(q);if(!A)G.set(q,A=[]);A.push(p)})});yield;
  const at=(x,z)=>G.get(Math.floor(x/CS)*100000+Math.floor(z/CS)+50000)||[],cross=(p,q)=>Math.abs(p.ux*q.uz-p.uz*q.ux);
  // the stretch [t0,t1] of the line (x,z)+t*(ux,uz) inside road q widened by m
  const clip=(x,z,ux,uz,q,m)=>{let a=-1e9,b=1e9;const dx=q.x-x,dz=q.z-z;for(const [p,o,h] of[[ux*q.ux+uz*q.uz,dx*q.ux+dz*q.uz,q.hl+m],[ux*q.uz-uz*q.ux,dx*q.uz-dz*q.ux,q.hw+m]]){if(Math.abs(p)<1e-6){if(Math.abs(o)>h)return null;continue}const u=(o-h)/p,v=(o+h)/p;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}return b>a?[a,b]:null};
  // ---- streets that run in under a block of the next district stop where the block begins ----
  const BH=new Map(),nk=(p,x,z)=>p.key+'@'+Math.round(x)+','+Math.round(z);for(const b of OW2.blk){if(b[5]>1)continue;const r=Math.hypot(b[3],b[4])/2;for(let i=Math.floor((b[0]-r)/CS);i<=Math.floor((b[0]+r)/CS);i++)for(let j=Math.floor((b[1]-r)/CS);j<=Math.floor((b[1]+r)/CS);j++){const k=i*100000+j+50000;let A=BH.get(k);if(!A)BH.set(k,A=[]);A.push([b[0],b[1],Math.cos(b[2]),Math.sin(b[2]),b[3]/2-1.5,b[4]/2-1.5])}}
  const under=(x,z)=>(BH.get(Math.floor(x/CS)*100000+Math.floor(z/CS)+50000)||[]).some(([bx,bz,c,s,w,d])=>{const dx=x-bx,dz=z-bz;return Math.abs(dx*c-dz*s)<w&&Math.abs(dx*s+dz*c)<d});
  let gone=0,cutB=0;for(const p of R){if(p.kind!==3)continue;const n=Math.ceil(p.hl/2),U=[];let any=0;for(let i=0;i<=n;i++){const t=-p.hl+2*p.hl*i/n,x=p.x+p.ux*t,z=p.z+p.uz*t,o=p.hw-1;const c=(under(x,z)||under(x+p.uz*o,z-p.ux*o)||under(x-p.uz*o,z+p.ux*o))?1:0;U.push(c);any+=c}
    if(!any)continue;// the longest open stretch is what is left of it
    let b0=0,b1=-1,s0=-1;for(let i=0;i<=n+1;i++){if(i<=n&&!U[i]){if(s0<0)s0=i}else if(s0>=0){if(i-1-s0>b1-b0)b0=s0,b1=i-1;s0=-1}}
    if(b1-b0<4){p.off=true;gone++;continue}const a=-p.hl+2*p.hl*b0/n,b=-p.hl+2*p.hl*b1/n;cutB++;p.cut=[b0>0,b1<n];p.x+=p.ux*(a+b)/2;p.z+=p.uz*(a+b)/2;p.hl=(b-a)/2}yield;
  // ---- loose ends ----
  const NC=new Map(),ends=p=>[-1,1].filter(s=>!(p.cut&&p.cut[s<0?0:1])).map(s=>[p.x+s*p.ux*(p.hl-p.xt[s<0?0:1]),p.z+s*p.uz*(p.hl-p.xt[s<0?0:1]),s]);
  for(const p of R)if(p.kind===3)for(const [x,z] of ends(p)){const k=nk(p,x,z);NC.set(k,(NC.get(k)||0)+1)}
  let n=0;const TR=[];for(const p of R){if(p.kind!==3)continue;if(++n%2000===0)yield;for(const [x,z,s] of ends(p)){if(NC.get(nk(p,x,z))>1)continue;let B=null;for(const q of at(x,z)){if(q.key===p.key||cross(p,q)<.25)continue;const dx=x-q.x,dz=z-q.z;if(Math.abs(dx*q.ux+dz*q.uz)>q.hl||Math.abs(dx*q.uz-dz*q.ux)>q.hw)continue;if(!B||q.hw>B.hw)B=q}
      if(!B)continue;const c=clip(x,z,p.ux*s,p.uz*s,B,0);if(!c)continue;const mid=(c[0]+c[1])/2,sn=cross(p,B),e=B.kind===4?mid:Math.max(mid,c[1]-p.hw*Math.sqrt(1-sn*sn)/sn);if(Math.abs(e)<90)TR.push([p,s,e-p.xt[s<0?0:1]])}}
  for(const [p,s,e] of TR){if(p.hl*2+e<30)continue;p.hl+=e/2;p.x+=s*p.ux*e/2;p.z+=s*p.uz*e/2}yield;
  // what sticks out less than 34 m behind the last road it crosses goes back to that road
  let stub=0;for(const p of R)if(p.cut&&!p.off)for(const s of[-1,1]){if(!p.cut[s<0?0:1])continue;const ex=p.x+s*p.ux*p.hl,ez=p.z+s*p.uz*p.hl;let best=1e9,S=new Set();for(let t=0;t<50;t+=10)for(const q of at(ex-s*p.ux*t,ez-s*p.uz*t)){if(S.has(q)||q.off||q.key===p.key||cross(p,q)<.4)continue;S.add(q);const c=clip(ex,ez,-p.ux*s,-p.uz*s,q,0);if(!c||c[1]<0)continue;const sn=cross(p,q);best=Math.min(best,Math.max(0,c[0]+p.hw*Math.sqrt(1-sn*sn)/sn))}
    if(best<34&&best<p.hl*2-20){p.hl-=best/2;p.x-=s*p.ux*best/2;p.z-=s*p.uz*best/2;stub++}}
  for(const A of G.values())for(let i=A.length-1;i>=0;i--)if(A[i].off)A.splice(i,1);
  // ---- channels: roads that touch get different ones ----
  const gap=(p,q)=>{let m=-1e9;const dx=q.x-p.x,dz=q.z-p.z;for(const [a,b] of[[p.ux,p.uz],[p.uz,-p.ux],[q.ux,q.uz],[q.uz,-q.ux]]){const r=o=>Math.abs(o.ux*a+o.uz*b)*o.hl+Math.abs(o.uz*a-o.ux*b)*o.hw;m=Math.max(m,Math.abs(dx*a+dz*b)-r(p)-r(q))}return m};
  const LN=new Map(),seen=new Set();for(const p of R){p.N=[];if(p.off)continue;let l=LN.get(p.key);if(!l)LN.set(p.key,l={P:[],N:new Map(),c:0});l.P.push(p)}n=0;
  for(const A of G.values()){if(++n%1500===0)yield;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const p=A[i],q=A[j];if(p.key===q.key)continue;const k=Math.min(p.i,q.i)*R.length+Math.max(p.i,q.i);if(seen.has(k))continue;seen.add(k);const g=gap(p,q);if(g>9)continue;const w=g<-1?10:g<4?3:1;p.N.push([q,w]);q.N.push([p,w]);const a=LN.get(p.key),b=LN.get(q.key);a.N.set(b,(a.N.get(b)||0)+w);b.N.set(a,(b.N.get(a)||0)+w)}}yield;
  const L=[...LN.values()].sort((a,b)=>b.N.size-a.N.size),pickC=(cost,cur)=>{let b=cur,v=cur<0?1e9:cost(cur);if(cur>=0&&!v)return cur;for(let c=0;c<4;c++){const w=cost(c);if(w<v){v=w;b=c}}return b};
  for(const l of L)l.c=-1;for(let it=0;it<8;it++)for(const l of L)l.c=pickC(c=>{let s=0;for(const [m,w] of l.N)if(m.c===c)s+=w;return s},l.c);
  for(const l of L)for(const p of l.P)p.c=l.c;
  // what is left: single pieces change over at a crossing (never between crossings, there the road would see itself)
  for(const l of L)if(l.P[0].kind===3){const E=new Map();for(const p of l.P)for(const [x,z] of[[p.x-p.ux*p.hl,p.z-p.uz*p.hl],[p.x+p.ux*p.hl,p.z+p.uz*p.hl]]);for(const p of l.P){p.J=[];for(const q of l.P)if(q!==p&&Math.abs((q.x-p.x)*p.ux+(q.z-p.z)*p.uz)<p.hl+q.hl+1){const m=[(p.x+q.x+(p.hl-q.hl)*p.ux*Math.sign((q.x-p.x)*p.ux+(q.z-p.z)*p.uz))/2,(p.z+q.z+(p.hl-q.hl)*p.uz*Math.sign((q.x-p.x)*p.ux+(q.z-p.z)*p.uz))/2];
        p.J.push([q,at(m[0],m[1]).some(o=>o.key!==p.key&&cross(o,p)>.6&&Math.abs((m[0]-o.x)*o.ux+(m[1]-o.z)*o.uz)<o.hl&&Math.abs((m[0]-o.x)*o.uz-(m[1]-o.z)*o.ux)<2)?1.5:40])}}}yield;
  const pc=(p,c)=>{let s=0;for(const [q,w] of p.N)if(q.c===c)s+=w;if(p.J)for(const [q,w] of p.J)if(q.c!==c)s+=w;return s};
  for(let it=0;it<6;it++)for(const p of R)if(p.kind===3&&p.N.some(([q,w])=>w>2&&q.c===p.c)){let b=p.c,v=pc(p,b);for(let c=0;c<4;c++){const w=pc(p,c);if(w<v-.1){v=w;b=c}}p.c=b}
  let bad=0,all=0;for(const p of R)for(const [q,w] of p.N)if(w===10&&q.i>p.i){all++;if(q.c===p.c)bad++}yield;
  // ---- lay the roads ----
  const hash=(x,z,k)=>ow2Hash(Math.round((x-OW2X)/3)+k*977,Math.round((z-OW2Z)/3)),cut=(p,mg)=>{const C=[],S=new Set();cells(p,0,q=>{if(p.hl>300&&!near(p,0,q))return;for(const o of G.get(q)||[]){if(o===p||S.has(o)||o.key===p.key)continue;S.add(o);const s=cross(p,o),c=clip(p.x,p.z,p.ux,p.uz,o,mg);if(!c)continue;const e=s>.05?p.hw*Math.sqrt(1-s*s)/s:200;if(c[1]+e<-p.hl||c[0]-e>p.hl)continue;C.push([c[0]-e,c[1]+e,s,o])}});return C.sort((a,b)=>a[0]-b[0])};
  let nz=0;n=0;for(const p of R){if(++n%1200===0)yield;if(p.off)continue;const L2=p.hl*2,av=p.kind===4,np=Math.ceil(L2/240),l=L2/np,Z=[[],[]],zh=av?8:6;
    // u < 0 drives towards +v, u > 0 towards -v; a field lies 12 m before the edge of the road it leads to
    if(av||p.W===24){const C=cut(p,0);for(const [a,b,s,o] of C){if(s<.4||!av&&o.kind!==4)continue;for(const e of[0,1]){if(hash(o.x+a,o.z,e+3)>(av?.34:.7))continue;const v=e?b+12+zh:a-12-zh;if(v-zh<-p.hl+20||v+zh>p.hl-20||C.some(c=>c[0]<v+zh+6&&c[1]>v-zh-6))continue;Z[e].push(v)}}}
    for(let k=0;k<np;k++){const c=-p.hl+(k+.5)*l,z=[0,0];Z.forEach((A,e)=>{for(const v of A)if(!z[e]&&Math.abs(v-c)<l/2-zh-2){z[e]=Math.max(1,Math.min(127,Math.round((v-c+l/2)/4)));nz++;break}});
      const bend=(p.bend&1&&k===np-1?1:0)+(p.bend&2&&k===0?2:0),X=p.c+4*bend+16*z[1]+2048*z[0];
      K.box(14,p.x+p.ux*c,0,p.top,p.z+p.uz*c,p.W,l,p.kind+.9+8*X,Math.atan2(p.ux,p.uz))}}yield;
  // ---- medians with round noses, kerbs along the avenues ----
  n=0;for(const [ax,az,bx,bz,y0,y1,w,med,key] of MD){if(++n%8===0)yield;const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,yaw=Math.atan2(ux,uz),me={x:(ax+bx)/2,z:(az+bz)/2,ux,uz,hl:L/2,hw:w/2},C=[],S=new Set();
    cells(me,8,q=>{if(!near(me,8,q))return;for(const o of G.get(q)||[]){if(S.has(o)||o.key===key)continue;S.add(o);const c=clip(ax,az,ux,uz,o,med?0:.5),s=Math.abs(ux*o.uz-uz*o.ux);if(!c||med&&s<.2)continue;const e=(med?1.6+w/2*Math.sqrt(1-s*s)/Math.max(s,.2):4.6);C.push([c[0]-e,c[1]+e])}});
    C.sort((p,q)=>p[0]-q[0]);let s=0;const lay=(p,q,a,b)=>{const r=w*.56,P=p+(a?r:0),Q=q-(b?r:0);if(Q-P<5)return;K.strip(14,ax+ux*P,az+uz*P,ax+ux*Q,az+uz*Q,y0,y1,w,5.9);RN.solid.push([ax+ux*P,az+uz*P,ax+ux*Q,az+uz*Q,w,y1]);
      for(const [t,f] of[[P,a],[Q,b]])if(f)K.ogon(14,ax+ux*t,y0,y1+.05,az+uz*t,w*1.12,6.9,yaw)};
    for(const [a,b] of C){if(a>s)lay(s,a,s>0,true);s=Math.max(s,b)}if(L>s)lay(s,L,s>0,false)}
  for(const p of R){p.N=null;p.J=null}RN.R=R.filter(p=>!p.off);RN.stat={roads:R.length,lines:L.length,cross:all,same:bad,trims:TR.length,gone,cutB,stub,zones:nz,stone:RN.solid.length,ms:Math.round(performance.now()-t0)}}
// ---- the picture of distances ----
function rnInit(){const gl=renderer.capabilities.isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));if(!gl)return;// without it the roads are drawn without crossings
  const A=new Float32Array(RN.R.length*8);RN.R.forEach((p,i)=>A.set([p.x-OW2X,p.z-OW2Z,p.ux,p.uz,p.hw,p.hl,p.c,0],i*8));const B=new THREE.InstancedInterleavedBuffer(A,8),g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('ra',new THREE.InterleavedBufferAttribute(B,4,0));g.setAttribute('rb',new THREE.InterleavedBufferAttribute(B,4,4));g.instanceCount=RN.R.length;
  RN.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:THREE.DoubleSide,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MinEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{v:RN.u.rmC},
    vertexShader:'attribute vec4 ra,rb;uniform vec4 v;varying vec2 vL;varying vec4 vB;void main(){vB=rb;vL=position.xy*(rb.xy+32.);vec2 q=(ra.xy+vec2(ra.w,-ra.z)*vL.x+ra.zw*vL.y-v.xy)*v.z;gl_Position=vec4(q*2.,0.,1.);}',
    fragmentShader:'varying vec2 vL;varying vec4 vB;void main(){vec2 q=abs(vL)-vB.xy;gl_FragColor=mix(vec4(1.),vec4(min(max(q.x,q.y)/32.,1.)),1.-step(.5,abs(vec4(0.,1.,2.,3.)-vB.z)));}'});
  const M=new THREE.Mesh(g,RN.m);M.frustumCulled=false;RN.sc=new THREE.Scene();RN.sc.add(M);RN.cm=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  RN.T=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});RN.u.rmT.value=RN.T.texture}
const _rnC=new THREE.Color();
function rnTick(){if(!RN.T)return;const x=camera.position.x-OW2X,z=camera.position.z-OW2Z;if(Math.max(Math.abs(x-RN.c[0]),Math.abs(z-RN.c[1]))<130)return;const t=RN.S/1024;RN.c=[Math.round(x/t)*t,Math.round(z/t)*t];RN.u.rmC.value.set(RN.c[0],RN.c[1],1/RN.S,1);
  const R=renderer,o=R.getRenderTarget(),a=R.autoClear,al=R.getClearAlpha(),su=R.shadowMap.needsUpdate,ir=R.info.autoReset;R.getClearColor(_rnC);R.info.autoReset=false;R.autoClear=true;R.setClearColor(0xffffff,1);R.setRenderTarget(RN.T);R.render(RN.sc,RN.cm);R.setRenderTarget(o);R.setClearColor(_rnC,al);R.autoClear=a;R.shadowMap.needsUpdate=su;R.info.autoReset=ir}
