// ---------- open world 2 on foot: a switch beside the exit between the spectator camera and the robot ----------
// On foot the robot stands on the map's own surfaces: the plaza and its stands (the steps as their nosing slope, the floors flat),
// every road and deck (09d OW2.rd, at their surface height), the ramps, skyways and bridges (OW2.sl); buildings, deck cells and
// lift towers are box colliders in a 64 m grid that nearCols reads while the robot is in map 2. A building is the same one as in
// map 1: the grid lists it once, and near the robot it is read as its own showroom colliders (shPre in its frame, 8 m cells),
// turned and moved to where it stands, so its doors, halls and gaps are walked as there.
const OW2W={on:false,grid:null,CS:64};
function ow2In(x){return OW2.on&&x>OW2X-OW2H-600&&x<OW2X+OW2H+600}
function ow2WalkInit(){if(OW2W.grid)return;const g=OW2W.grid=new Map(),CS=OW2W.CS,x0=OW2X-OW2H-600,z0=OW2Z-OW2H-600;
  const add=c=>{const e=Math.abs(c.hx*c.c)+Math.abs(c.hz*c.s),f=Math.abs(c.hx*c.s)+Math.abs(c.hz*c.c);
    for(let i=Math.floor((c.cx-e-x0)/CS);i<=Math.floor((c.cx+e-x0)/CS);i++)for(let j=Math.floor((c.cz-f-z0)/CS);j<=Math.floor((c.cz+f-z0)/CS);j++){const k=i*4096+j;let A=g.get(k);if(!A)g.set(k,A=[]);A.push(c)}};
  const rb=OW2W.rb=(cx,cz,w,d,yaw,y0,h)=>{const c={rb:true,cx,cz,hx:w/2,hz:d/2,c:Math.cos(yaw),s:Math.sin(yaw),y0,h};add(c);return c};
  // buildings: listed by their bounds, read in detail by ow2Cols
  const T=OW2BL.T;OW2BL.P.forEach((p,i)=>{const t=T[p[0]];add({pl:i,cx:p[5],cz:p[6],hx:t.w/2,hz:t.d/2,c:Math.cos(p[4]),s:Math.sin(p[4])})})
  // raised decks (with their edge streets) and lift towers
  for(const C of OW2.cells){if(C.E>0&&!C.cut)rb(C.x,C.z,C.w+16,C.d+16,C.a,C.E-6,C.E+.25);if(C.lift&&C.E>0)rb(C.x,C.z,24,24,C.a,0,C.E+30)}
  bcCols(rb);twCols(rb);gavCols(rb);prCols(rb);tnCols(rb);seaCols(rb);ow2SolidInit();// (09d4a) every solid piece of the map
  // city blocks: the pavement at 0.72 m, the plaza's deck modules (about 0.95 m high as drawn)
  for(const [x,z,a,w,d,y,sm] of OW2.blk)if(!sm)rb(x,z,w,d,a,y,y+(y>300?.95:.73));
  else{const n=Math.ceil(d/24);for(let q=0;q<n;q++){const v0=-d/2+q*d/n,v1=v0+d/n,u1=w/2-RN_T8*(d/2-v1),u=sm*(u1-w/2)/2,v=(v0+v1)/2;rb(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a),u1+w/2,d/n,a,y,y+.73)}}
  // walking surfaces: roads and decks at their surface height, the slopes as they climb
  for(const [ax,az,bx,bz,w,y,h,pw] of OW2.rd)dkAdd(ax,az,y+h,bx,bz,y+h,(pw||w)/2);// pw: the paved width where the plan keeps more room
  for(const [ax,az,ya,bx,bz,yb,hw] of OW2.sl)dkAdd(ax,az,ya,bx,bz,yb,hw)}
// a building's showroom colliders in its own frame, in 8 m cells (made once per model)
const OW2LC=new Map();function ow2Local(bl){let L=OW2LC.get(bl);if(L!==undefined)return L;const m=(bcData()[OW2ALT[bl]||bl]||{}).meta,B=m&&(m.col||m.box)?(m.col||m.box).map(([x,z,p,q,y0,h])=>({x0:x-p,x1:x+p,z0:z-q,z1:z+q,y0,h})):ow2Parts(bl,shPre(bl,0,0));L=null;
  if(B){const C=new Map();B.forEach((b,k)=>{for(let i=Math.floor(b.x0/8);i<=Math.floor(b.x1/8);i++)for(let j=Math.floor(b.z0/8);j<=Math.floor(b.z1/8);j++){const q=i*4096+j;let A=C.get(q);if(!A)C.set(q,A=[]);A.push(k)}});L={B,C}}
  OW2LC.set(bl,L);return L}
// placed copies: rotated boxes made when the robot first comes near, kept per placement
const OW2PB=new Map();
function ow2Bld(i,x,z,fn,seen){const p=OW2BL.P[i],L=ow2Local(OW2BL.T[p[0]].bl);if(!L)return;const c=Math.cos(p[4]),s=Math.sin(p[4]),dx=x-p[1],dz=z-p[3],lx=dx*c-dz*s,lz=dx*s+dz*c;
  let R=OW2PB.get(i);if(!R)OW2PB.set(i,R=[]);const ci=Math.floor(lx/8),cj=Math.floor(lz/8);
  for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++){const A=L.C.get(a*4096+b);if(A)for(const k of A){let q=R[k];
    if(!q){const o=L.B[k],ux=(o.x0+o.x1)/2,uz=(o.z0+o.z1)/2;q=R[k]={rb:true,cx:p[1]+ux*c+uz*s,cz:p[3]-ux*s+uz*c,hx:(o.x1-o.x0)/2,hz:(o.z1-o.z0)/2,c,s,y0:o.y0+p[2],h:o.h+p[2]}}
    if(!seen.has(q)){seen.add(q);fn(q)}}}}
function ow2Cols(x,z,fn){const g=OW2W.grid;if(!g)return;ow2SolidNear(x,z);const CS=OW2W.CS,i=Math.floor((x-OW2X+OW2H+600)/CS),j=Math.floor((z-OW2Z+OW2H+600)/CS),seen=new Set();
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const L=g.get(a*4096+b);if(L)for(const c of L)if(!seen.has(c)){seen.add(c);if(c.pl!==undefined)ow2Bld(c.pl,x,z,fn,seen);else if(c.tw!==undefined)twNear(c.tw,x,z,fn,seen);else fn(c)}}pwCols(OW2.pw,x,z,fn);stCols(x,z,fn);if(TR.A.length)trCols(x,z,fn);if(EL.A.length)elCols(x,z,fn)}
// the plaza and its stands: distance out from the plateau octagon picks the height (steps as their nosing line, or the treads themselves with flat; floors flat)
function ow2Plaza(x,z,flat){if(seaO(x,z)>SEA.OUT)return SEA.BED;const O=OW2.oct,SB=OW2.stSB;if(!O||!SB)return 0;const a=O.AP[2],dx=x-O.cx,dz=z-O.cz;let si=-1e9,qm=1e9;
  const R=a/Math.cos(Math.PI/8);for(let i=0;i<8;i++){const p0=Math.PI/8+i*Math.PI/4,p1=p0+Math.PI/4,ax=Math.sin(p0)*R,az=Math.cos(p0)*R,bx=Math.sin(p1)*R,bz=Math.cos(p1)*R;
    const ex=bx-ax,ez=bz-az,t=clamp(((dx-ax)*ex+(dz-az)*ez)/(ex*ex+ez*ez),0,1),q=Math.hypot(dx-ax-ex*t,dz-az-ez*t),fa=i*Math.PI/4+Math.PI/4,sg=dx*Math.sin(fa)+dz*Math.cos(fa)-a;
    si=Math.max(si,sg);qm=Math.min(qm,q)}
  const d=si>0?qm:si;
  if(d<.8){// the plateau's plates (1.1 m); where the eight avenues leave it there are none: the road's own surface, bare floor beside it
    const k=Math.round(Math.atan2(dx,dz)/(Math.PI/4))*Math.PI/4,al=dx*Math.sin(k)+dz*Math.cos(k),lt=Math.abs(dx*Math.cos(k)-dz*Math.sin(k));if(al>698&&lt<95)return O.TOP+lerp(1.1,lt<45?.35:.2,Math.min(1,(al-698)/2));return O.TOP+1.1}
  for(const [d0,d1,h,m] of SB)if(d>=d0&&d<d1)return m!==7||flat?h:h+OW2.stRS*(d1-d)/(d1-d0);return 0}
function ow2Walk(on){on=!!on;if(OW2W.on===on)return;const F=FIGHTERS[0],P=F.P,S=OW2.sp;OW2W.on=on;document.body.classList.toggle('ow2w',on);$('ow2m').textContent=on?'관전':'캐릭터';
  if(on){ow2WalkInit();seaIn(S,22);P.pos.set(S.x,S.y,S.z);const y=Math.max(groundAt(S.x,S.z,S.y),colTopAt(S.x,S.z,S.y,1.4));P.pos.set(S.x,y,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;F.H.root.visible=true;camYaw=camYawV;camPitch=camPitchV=.3}
  else{S.x=P.pos.x;S.y=P.pos.y+25;S.z=P.pos.z;F.H.root.visible=false}}
{const st=document.createElement('style');st.textContent='#ow2m{display:none;position:fixed;top:calc(var(--sat,0px) + 14px);left:calc(50% + 70px);z-index:7;padding:8px 14px;border-radius:18px;font:800 14px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:manipulation;user-select:none}body.ow2.playing #ow2m{display:block}body.ow2.ow2w #ow2ud{display:none!important}';document.head.appendChild(st);
  const b=document.createElement('button');b.id='ow2m';b.textContent='캐릭터';document.body.appendChild(b);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();ow2Walk(!OW2W.on)})}
