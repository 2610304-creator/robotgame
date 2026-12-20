// ---------- open world 2 on foot: a switch beside the exit between the spectator camera and the robot ----------
// On foot the robot stands on the map's own surfaces: the plaza and its stands (the steps as their nosing slope, the floors flat),
// every road and deck (09d OW2.rd, at their surface height), the ramps, skyways and bridges (OW2.sl); buildings, deck cells and
// lift towers are box colliders in a 64 m grid that nearCols reads while the robot is in map 2.
const OW2W={on:false,grid:null,CS:64};
function ow2In(x){return OW2.on&&x>OW2X-OW2H-600&&x<OW2X+OW2H+600}
function ow2WalkInit(){if(OW2W.grid)return;const g=OW2W.grid=new Map(),CS=OW2W.CS,x0=OW2X-OW2H-600,z0=OW2Z-OW2H-600;
  const add=c=>{const e=Math.abs(c.hx*c.c)+Math.abs(c.hz*c.s),f=Math.abs(c.hx*c.s)+Math.abs(c.hz*c.c);
    for(let i=Math.floor((c.cx-e-x0)/CS);i<=Math.floor((c.cx+e-x0)/CS);i++)for(let j=Math.floor((c.cz-f-z0)/CS);j<=Math.floor((c.cz+f-z0)/CS);j++){const k=i*4096+j;let A=g.get(k);if(!A)g.set(k,A=[]);A.push(c)}};
  const rb=(cx,cz,w,d,yaw,y0,h)=>add({rb:true,cx,cz,hx:w/2,hz:d/2,c:Math.cos(yaw),s:Math.sin(yaw),y0,h});
  // buildings: their bounding boxes
  const T=OW2BL.T;for(const p of OW2BL.P){const t=T[p[0]];rb(p[5],p[6],t.w,t.d,p[4],p[2],p[2]+t.h)}
  // raised decks (with their edge streets) and lift towers
  for(const C of OW2.cells){if(C.E>0&&!C.cut)rb(C.x,C.z,C.w+16,C.d+16,C.a,C.E-6,C.E+.25);if(C.lift&&C.E>0)rb(C.x,C.z,24,24,C.a,0,C.E+30)}
  // city blocks: low platforms clad in deck modules (about 0.95 m high as drawn)
  for(const [x,z,a,w,d,y] of OW2.blk)rb(x,z,w,d,a,y,y+.95);
  // walking surfaces: roads and decks at their surface height, the slopes as they climb
  for(const [ax,az,bx,bz,w,y,h] of OW2.rd)dkAdd(ax,az,y+h,bx,bz,y+h,w/2);
  for(const [ax,az,ya,bx,bz,yb,hw] of OW2.sl)dkAdd(ax,az,ya,bx,bz,yb,hw)}
function ow2Cols(x,z,fn){const g=OW2W.grid;if(!g)return;const CS=OW2W.CS,i=Math.floor((x-OW2X+OW2H+600)/CS),j=Math.floor((z-OW2Z+OW2H+600)/CS),seen=new Set();
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const L=g.get(a*4096+b);if(L)for(const c of L)if(!seen.has(c)){seen.add(c);fn(c)}}}
// the plaza and its stands: distance out from the plateau octagon picks the height (steps as their nosing line, floors flat)
function ow2Plaza(x,z){const O=OW2.oct,SB=OW2.stSB;if(!O||!SB)return 0;const a=O.AP[2],dx=x-O.cx,dz=z-O.cz;let si=-1e9,qm=1e9;
  const R=a/Math.cos(Math.PI/8);for(let i=0;i<8;i++){const p0=Math.PI/8+i*Math.PI/4,p1=p0+Math.PI/4,ax=Math.sin(p0)*R,az=Math.cos(p0)*R,bx=Math.sin(p1)*R,bz=Math.cos(p1)*R;
    const ex=bx-ax,ez=bz-az,t=clamp(((dx-ax)*ex+(dz-az)*ez)/(ex*ex+ez*ez),0,1),q=Math.hypot(dx-ax-ex*t,dz-az-ez*t),fa=i*Math.PI/4+Math.PI/4,sg=dx*Math.sin(fa)+dz*Math.cos(fa)-a;
    si=Math.max(si,sg);qm=Math.min(qm,q)}
  const d=si>0?qm:si;
  if(d<.8)return O.TOP+1.1;for(const [d0,d1,h,m] of SB)if(d>=d0&&d<d1)return m!==7?h:h+OW2.stRS*(d1-d)/(d1-d0);return 0}
function ow2Walk(on){on=!!on;if(OW2W.on===on)return;const F=FIGHTERS[0],P=F.P,S=OW2.sp;OW2W.on=on;document.body.classList.toggle('ow2w',on);$('ow2m').textContent=on?'관전':'캐릭터';
  if(on){ow2WalkInit();const y=Math.max(groundAt(S.x,S.z,S.y),colTopAt(S.x,S.z,S.y,1.4));P.pos.set(S.x,y,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;F.H.root.visible=true;camYaw=camYawV;camPitch=camPitchV=.3}
  else{S.x=P.pos.x;S.y=P.pos.y+25;S.z=P.pos.z;F.H.root.visible=false}}
{const st=document.createElement('style');st.textContent='#ow2m{display:none;position:fixed;top:calc(var(--sat,0px) + 14px);left:calc(50% + 70px);z-index:7;padding:8px 14px;border-radius:18px;font:800 14px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:manipulation;user-select:none}body.ow2.playing #ow2m{display:block}body.ow2.ow2w #ow2ud{display:none!important}';document.head.appendChild(st);
  const b=document.createElement('button');b.id='ow2m';b.textContent='캐릭터';document.body.appendChild(b);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();ow2Walk(!OW2W.on)})}
