// ---------- map 2: every solid piece of the map stops a robot (V360) ----------
// The map (09d) is put together from boxes, chamfered prisms and octagons (ow2Kit). While it is laid out each solid piece is noted down here
// (piers, portal frames, barriers, parapets, gantries, rails, canal and shaft walls, deck columns); lit strips, road surfaces, pavements and
// the plaza's great octagons are left out, they have their own rules. On foot they become colliders of the shape that is drawn:
// a prism is a cross and its four cut corners, a sloped piece a chain of short level boxes that never reach above its surface.
// They are made field by field (256 m) when the robot first comes near.
const OW2SO={A:[],Q:null,at:null,done:null,n:0};
function ow2Note(g,m,x,y0,y1,z,sx,sz,yaw,tilt){if(y1<.8||m===1||m===2||m===3||m===8||m===13||m===14||(m>8&&m<12)||(g===2&&sx>60)||sx<.15||sz<.15||(!tilt&&y1-y0<.45&&Math.min(sx,sz)>6))return;OW2SO.A.push(g,x,y0,y1,z,sx,sz,yaw,tilt||0)}
function ow2SolidInit(){const A=OW2SO.A,Q=OW2SO.Q=new Map();OW2SO.done=new Uint8Array(A.length/9);for(let i=0;i<A.length;i+=9){const c=Math.abs(Math.cos(A[i+7])),s=Math.abs(Math.sin(A[i+7])),e=A[i+5]/2*c+A[i+6]/2*s,f=A[i+5]/2*s+A[i+6]/2*c;
    for(let a=Math.floor((A[i+1]-e)/256);a<=Math.floor((A[i+1]+e)/256);a++)for(let b=Math.floor((A[i+4]-f)/256);b<=Math.floor((A[i+4]+f)/256);b++){const k=a*4096+b;let L=Q.get(k);if(!L)Q.set(k,L=[]);L.push(i)}}}
function ow2SolidNear(x,z){const a=Math.floor(x/256),b=Math.floor(z/256),k=a*4096+b;if(OW2SO.at===k)return;OW2SO.at=k;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const q=(a+i)*4096+b+j,L=OW2SO.Q.get(q);if(L){OW2SO.Q.delete(q);ow2Solid(OW2W.rb,L)}}}
function ow2Solid(rb,L){const A=OW2SO.A,D=OW2SO.done;const put=(x,z,w,d,a,y0,y1)=>{rb(x,z,w,d,a,y0,y1);OW2SO.n++},
    // a rectangle set off by (u,v) in the piece's own frame and turned by b in it
    at=(x,z,yaw,u,v,w,d,b,y0,y1)=>{const c=Math.cos(yaw),s=Math.sin(yaw);put(x+u*c+v*s,z-u*s+v*c,w,d,yaw+b,y0,y1)},
    cut=(x,z,yaw,w,d,p,y0,y1)=>{// corners cut by p of the side
      at(x,z,yaw,0,0,w,d*(1-2*p),0,y0,y1);at(x,z,yaw,0,0,w*(1-2*p),d,0,y0,y1);const l=Math.hypot(w,d)*p,h=Math.min(w,d)*.2,nx=d/Math.hypot(w,d),nz=w/Math.hypot(w,d);
      for(const i of[-1,1])for(const j of[-1,1])at(x,z,yaw,i*(w*(1-p)/2-nx*h/2),j*(d*(1-p)/2-nz*h/2),l,h,Math.atan2(i*nx,j*nz),y0,y1)};
  for(const i of L){if(D[i/9])continue;D[i/9]=1;const g=A[i],x=A[i+1],y0=A[i+2],y1=A[i+3],z=A[i+4],sx=A[i+5],sz=A[i+6],yaw=A[i+7],t=A[i+8];
    if(t){// its middle line climbs by -sin(t) per metre along +z of its frame; the thickness stands upright
      const L=sz*Math.cos(t),h=(y1-y0)/Math.cos(t),my=(y0+y1)/2,wide=sx>5,k=Math.max(1,Math.ceil(L/(wide?4:8))),l=L/k,dy=Math.abs(Math.tan(t))*l/2,c=Math.cos(yaw),s=Math.sin(yaw);
      for(let q=0;q<k;q++){const v=(q+.5)*l-L/2,ym=my-Math.tan(t)*v,a=ym-h/2-(wide?-dy:dy),b=ym+h/2+(wide?-dy-.25:dy);if(b>.8&&b>a)put(x+v*s,z+v*c,sx,l,yaw,a,b)}continue}
    if(g===0||Math.min(sx,sz)<2)put(x,z,sx,sz,yaw,y0,y1);else cut(x,z,yaw,sx,sz,g===1?.15:.29289,y0,y1)}}
// the moving parts of a showroom building (they rest in map 2) that reach down to a robot, such as the legs of the depot's gantry crane:
// one box for each connected piece
function ow2Parts(bl,B){const M=shData().B[bl];if(!B||!M)return B;let R=B;for(const pt of M.parts)if(pt.n!==M.name)for(const m of pt.mats){const g=shGeo(M,m),P=g.attributes.position.array,I=g.index.array,n=P.length/3,U=new Int32Array(n).map((_,i)=>i),up=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i},K=new Map(),X=new Map();
    for(let i=0;i<n;i++){const k=Math.round(P[i*3]*20)+','+Math.round(P[i*3+1]*20)+','+Math.round(P[i*3+2]*20),j=K.get(k);if(j===undefined)K.set(k,i);else U[up(i)]=up(j)}for(let i=0;i<I.length;i+=3){U[up(I[i])]=up(I[i+1]);U[up(I[i+1])]=up(I[i+2])}
    for(let i=0;i<n;i++){const r=up(i),x=P[i*3]+pt.p[0],y=P[i*3+1]+pt.p[1],z=P[i*3+2]+pt.p[2],b=X.get(r);if(!b)X.set(r,{x0:x,x1:x,z0:z,z1:z,y0:y,h:y});else{b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.z0=Math.min(b.z0,z);b.z1=Math.max(b.z1,z);b.y0=Math.min(b.y0,y);b.h=Math.max(b.h,y)}}
    for(const b of X.values())if(b.y0<6&&b.h>1&&b.x1-b.x0<40&&b.z1-b.z0<40){if(R===B)R=B.slice();R.push(b)}}return R}
