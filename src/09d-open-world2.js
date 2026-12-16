// ---------- open world 2: a machine metropolis to explore, 25 km square ----------
// Layout (Art Deco machine city after the film's look, made for exploring):
//  - Acropolis: the centre is a raised octagonal plateau (120 m, three terraced cliff tiers with ribs and lit slots); the central plaza
//    and the tallest towers stand on it, eight ramps climb to it along the grand avenues and cross the first ring road as bridges.
//  - Streets: an irregular street grid (blocks 180 - 340 m) with lit lamps and centre lines, cut by eight grand avenues and octagonal
//    ring roads; raised maglev skyways run over four avenues and one ring.
//  - Districts by sector and distance: downtown towers, a market quarter of neon low-rise, an industrial belt (sawtooth halls,
//    chimneys, reactors, radio masts), mixed midtown with parks and stepped halls; past the outer ring a frontier of ruins and plants.
//  - Building types: setback deco towers, slab towers with fins, twin towers with skybridges, twisted stacks, perimeter low-rise with
//    signs, factories, reactors with cooling towers, lattice masts, ziggurat halls, parks; facades carry lit window bands; four palettes.
//  - Ground plane: a continuous deck; below it an energon mine cavern reached through great stepped shafts.
//  - Atmosphere: clear blue dusk so the city lights read.
// Open parcels are kept in OW2.lots for buildings later. The player flies as a free spectator camera (no body, no collisions).
const OW2X=100000,OW2Z=0,OW2H=12500;
const OW2={built:false,on:false,grp:null,lots:[],sp:{x:0,y:30,z:0},upK:0,dnB:0,upB:0,R:{x0:OW2X-OW2H-60,x1:OW2X+OW2H+60,z0:OW2Z-OW2H-60,z1:OW2Z+OW2H+60}};
function ow2Hash(i,j){let h=(i*374761393+j*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function ow2Noise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(ow2Hash(i,j),ow2Hash(i+1,j),u),lerp(ow2Hash(i,j+1),ow2Hash(i+1,j+1),u),v)}
function ow2Build(){if(OW2.built)return;OW2.built=true;const G=new THREE.Group();scene.add(G);OW2.grp=G;const M=shMats(),X=shTex();
  // painted metals: the panel texture is laid out in world space on every face, so stretched pieces keep 16 m panels
  const mt=X.map.clone();mt.needsUpdate=true;mt.wrapS=mt.wrapT=THREE.RepeatWrapping;
  const tri=(c,me,ro)=>{const m=new THREE.MeshStandardMaterial({color:c,metalness:me,roughness:ro,map:mt});m.customProgramCacheKey=()=>'ow2tri';
    m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{mat4 im=modelMatrix;\n#ifdef USE_INSTANCING\nim=modelMatrix*instanceMatrix;\n#endif\nvWP=(im*vec4(transformed,1.)).xyz;vWN=normalize(mat3(im)*objectNormal);}');
      s.fragmentShader='varying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 an=abs(vWN);vec2 uw=an.y>.5?vWP.xz:(an.x>.5?vWP.zy:vWP.xy);vec4 texelColor=texture2D(map,uw/16.);texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;}')};return m};
  // 0 steel 1 cyan 2 amber 3 red 4 gold 5 navy 6 rust 7 ivory 8 road 9 window white 10 magenta 11 green
  const MAT=[tri(0x5a5f66,.7,.45),M.glowC.clone(),M.glowA.clone(),M.glowR.clone(),tri(0xb07a30,.9,.3),tri(0x34425e,.6,.45),tri(0x7a3a2a,.55,.55),tri(0xa49e90,.4,.55),
    tri(0x0b0c0f,0,1),M.glowW.clone(),(M.glowP||M.glowM||M.glowR).clone(),M.glowG.clone()],NM=MAT.length,GL=m=>m===1||m===2||m===3||m===9||m===10||m===11;
  // pieces: 0 box, 1 chamfered prism (15% corners), 2 regular octagon prism; unit size, scaled per instance
  const shp=pts=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a,b))),{depth:1,bevelEnabled:false});g.rotateX(-PI/2);g.translate(0,-.5,0);return g};
  const GEO=[new THREE.BoxGeometry(1,1,1),shp([[-.5,-.35],[-.35,-.5],[.35,-.5],[.5,-.35],[.5,.35],[.35,.5],[-.35,.5],[-.5,.35]]),shp([...Array(8)].map((_,i)=>{const a=PI/8+i*PI/4,r=.5/Math.cos(PI/8);return [Math.sin(a)*r,Math.cos(a)*r]}))];
  let sd=0x9e3779b9;const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)];
  // pieces are collected per 2.5 km chunk, shape and material, then drawn as one instanced mesh each (chunks outside the view are skipped)
  const CS=2500,NK=Math.ceil(2*OW2H/CS),B=new Map(),x0=OW2X-OW2H,z0=OW2Z-OW2H,cx=OW2X,cz=OW2Z;
  const put=(g,m,x,y0,y1,z,sx,sz,tone=1,yaw=0,tilt=0)=>{const key=((clamp(Math.floor((x-x0)/CS),0,NK-1)*NK+clamp(Math.floor((z-z0)/CS),0,NK-1))*3+g)*NM+m;let A=B.get(key);if(!A)B.set(key,A=[]);A.push(x,(y0+y1)/2,z,sx,y1-y0,sz,tone,yaw,tilt)};
  const box=(m,x,y0,y1,z,sx,sz,t,yaw,tilt)=>put(0,m,x,y0,y1,z,sx,sz,t,yaw,tilt),prism=(m,x,y0,y1,z,sx,sz,t,yaw)=>put(1,m,x,y0,y1,z,sx,sz,t,yaw),ogon=(m,x,y0,y1,z,s,t,yaw)=>put(2,m,x,y0,y1,z,s,s,t,yaw);
  const beam=(m,a,b,t)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),my=(a[1]+b[1])/2;box(m,(a[0]+b[0])/2,my-t/2,my+t/2,(a[2]+b[2])/2,t,L,.6,Math.atan2(dx,dz),-Math.asin(dy/L))};
  const strip=(m,ax,az,bx,bz,y0,y1,w,t=1,piece=500)=>{const L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az),n=Math.ceil(L/piece);for(let k=0;k<n;k++){const f=(k+.5)/n;box(m,lerp(ax,bx,f),y0,y1,lerp(az,bz,f),w,L/n,t,yaw)}};
  // ---- plan ----
  const RINGS=[2200,4800,7800,11000],AV=8,TOP=120,AP=[1780,1720,1660],CITY=11000,octR=(x,z)=>{const a=Math.abs(x-cx),b=Math.abs(z-cz);return Math.max(a,b,(a+b)/Math.SQRT2)};
  const gy=(x,z)=>octR(x,z)<AP[2]?TOP:0,cliff=(x,z,m=0)=>{const o=octR(x,z);return o>AP[2]-90-m&&o<AP[0]+110+m};
  const onAv=(x,z,m)=>{const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz);if(r<700+m)return true;for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a);if(dx*ux+dz*uz>0&&Math.abs(dx*uz-dz*ux)<70+m)return true}
    const o=octR(x,z);for(const R of RINGS)if(Math.abs(o-R)<55+m)return true;return false};
  const T=500,NT=2*OW2H/T,shaft=new Set();
  while(shaft.size<30){const i=Math.floor(rr(2,NT-2)),j=Math.floor(rr(2,NT-2)),x=x0+(i+.5)*T,z=z0+(j+.5)*T;if(octR(x,z)>3600&&!onAv(x,z,260))shaft.add(i*NT+j)}
  const inShaft=(x,z,m)=>{const i=Math.floor((x-x0)/T),j=Math.floor((z-z0)/T);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=(i+a)*NT+(j+b);if(!shaft.has(k))continue;const sx=x0+(i+a+.5)*T,sz=z0+(j+b+.5)*T;if(Math.abs(x-sx)<T/2+m&&Math.abs(z-sz)<T/2+m)return true}return false};
  // ---- ground plane: the deck slab, open over the shafts ----
  for(let i=0;i<NT;i++)for(let j=0;j<NT;j++){const x=x0+(i+.5)*T,z=z0+(j+.5)*T;
    if(!shaft.has(i*NT+j)){box(0,x,-20,0,z,T,T,.42+ow2Hash(i,j)*.08);continue}
    for(const [fx,fz,L,ry] of[[0,-1,T,0],[0,1,T,0],[-1,0,T,1],[1,0,T,1]]){
      for(let k=0;k<3;k++){const o=T/2-6-k*14,y1=-20-k*70,th=12;if(ry)box(0,x+fx*o,-240,y1,z,th,L-2*k*14,.5);else box(0,x,-240,y1,z+fz*o,L-2*k*14,th,.5);
        if(ry)box(2,x+fx*(o-6.2),y1-1.2,y1-.6,z,.6,L-2*k*14-12);else box(2,x,y1-1.2,y1-.6,z+fz*(o-6.2),L-2*k*14-12,.6)}
      if(ry)box(4,x+fx*(T/2-1),0,2.5,z,3,L+3);else box(4,x,0,2.5,z+fz*(T/2-1),L+3,3)}
    const lx=x-T/2+60,lz=z-T/2+60;for(const [a,b] of[[-1,-1],[1,-1],[-1,1],[1,1]])box(0,lx+a*14,-240,60,lz+b*14,4,4,.55);for(let y=-220;y<60;y+=40)box(0,lx,y,y+2,lz,32,32,.5);box(2,lx,58,60,lz,30,30)}
  // ---- the acropolis: three terraced tiers, gilded edges, ribs and lit slots on the cliffs ----
  AP.forEach((a,k)=>{const y0=k*40,y1=y0+40;ogon(k%2?5:0,cx,y0,y1,cz,2*a,.55);ogon(4,cx,y1-1.5,y1,cz,2*a+2,1);
    for(let i=0;i<8;i++){const fa=i*PI/4,ux=Math.sin(fa),uz=Math.cos(fa),L=2*a*Math.tan(PI/8);for(let u=-L/2+20;u<L/2-10;u+=rr(28,46)){const px=cx+ux*(a+1)+uz*u,pz=cz+uz*(a+1)-ux*u;
      box(0,px,y0,y1-2,pz,3,2.5,.5,fa);if(rnd()<.35)box(pick([2,9,1]),px+uz*8,y0+rr(6,14),y0+rr(24,34),pz-ux*8,1.2,.6,1,fa)}}});
  // ---- grand avenues: plateau section, ramp, ground section; the ramps bridge the first ring ----
  for(let k=0;k<AV;k++){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),r1=OW2H*(k%2?1.35:1),R0=AP[2],R1=2600,P=r=>[cx+ux*r,cz+uz*r];
    const lane=(ra,rb,y)=>{const [ax,az]=P(ra),[bx,bz]=P(rb);strip(8,ax,az,bx,bz,y,y+.3,90,.9);strip(4,ax,az,bx,bz,y+.3,y+.5,3);for(const e of[-1,1])strip(2,ax+uz*e*44,az-ux*e*44,bx+uz*e*44,bz-ux*e*44,y+.3,y+.45,1)};
    lane(700,R0,TOP);lane(R1,r1,0);
    const L=Math.hypot(R1-R0,TOP),tl=Math.atan2(TOP,R1-R0),[mx,mz]=P((R0+R1)/2);box(8,mx,TOP/2-2,TOP/2+2,mz,90,L,.9,a+PI,-tl);
    for(const e of[-1,1]){const ex=mx+uz*e*46,ez=mz-ux*e*46;box(0,ex,TOP/2+2,TOP/2+4,ez,2,L,.6,a+PI,-tl);box(2,ex+uz*e*1.2,TOP/2,TOP/2+.8,ez-ux*e*1.2,.4,L,1,a+PI,-tl)}
    for(let r=R0+150;r<R1;r+=160){const [px,pz]=P(r),h=TOP*(R1-r)/(R1-R0)-3;prism(0,px,0,h,pz,50,12,.55,a);prism(4,px,h-1.5,h,pz,54,14,1,a)}}
  const octP=(R,i,y=0)=>{const a=PI/8+i*PI/4,r=R/Math.cos(PI/8);return [cx+Math.sin(a)*r,cz+Math.cos(a)*r]};
  for(const R of RINGS)for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(8,ax,az,bx,bz,0,.3,70,.9);strip(2,ax,az,bx,bz,.3,.5,2)}
  // ---- skyways: raised maglev tracks on stepped piers over four avenues and the second ring ----
  const sky=(ax,az,bx,bz,y)=>{const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,W=34;strip(0,ax,az,bx,bz,y-5,y,W,.55);
    for(const e of[-1,1]){strip(0,ax+uz*e*(W/2-.6),az-ux*e*(W/2-.6),bx+uz*e*(W/2-.6),bz-ux*e*(W/2-.6),y,y+1.8,1.2,.5);strip(1,ax+uz*e*(W/2+.2),az-ux*e*(W/2+.2),bx+uz*e*(W/2+.2),bz-ux*e*(W/2+.2),y-3,y-2.2,.5)}
    const yaw=Math.atan2(ux,uz);for(let t=120;t<L;t+=240){const px=ax+ux*t,pz=az+uz*t;prism(0,px,0,y-12,pz,12,12,.5,yaw);prism(0,px,y-12,y-5,pz,W*.85,14,.55,yaw);prism(4,px,y-13,y-12,pz,16,16,1,yaw)}};
  for(let k=1;k<AV;k+=2){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a);sky(cx+ux*2800,cz+uz*2800,cx+ux*OW2H*1.3,cz+uz*OW2H*1.3,95+k*8)}
  for(let i=0;i<8;i++){const [ax,az]=octP(RINGS[1],i),[bx,bz]=octP(RINGS[1],i+1);sky(ax,az,bx,bz,150)}
  // ---- buildings ----
  const W8=(x,z,y0,y1,w,d,yaw,m)=>{// lit window bands on the faces
    const c=Math.cos(yaw),s=Math.sin(yaw),st=rr(8,14);let n=0;for(let y=y0+st*.8;y<y1-4&&n<5;y+=st,n++){if(rnd()<.3)continue;
      for(const e of[-1,1])box(m,x+e*(d/2+.25)*s,y,y+1.4,z+e*(d/2+.25)*c,w*.8,.4,1,yaw);if(rnd()<.5)for(const e of[-1,1])box(m,x+e*(w/2+.25)*c,y,y+1.4,z-e*(w/2+.25)*s,.4,d*.8,1,yaw)}};
  const wm=()=>pick([9,9,9,1,2,10]);
  const deco=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const ph=Math.min(H*.12,rr(8,20));prism(p,x,y0,y0+ph,z,w*1.3,d*1.3,.6,yaw);prism(4,x,y0+ph-1.2,y0+ph,z,w*1.32,d*1.32,1,yaw);
    const n=H>320?4:H>150?3:2,fr=[[1],[.62,.38],[.5,.3,.2],[.44,.26,.18,.12]][n-1],m=wm();let y=y0+ph;
    for(let k=0;k<n;k++){const h=(H-ph)*fr[k];prism(p,x,y,y+h,z,w,d,rr(.6,.9),yaw);prism(4,x,y+h-1.6,y+h,z,w+1.2,d+1.2,1,yaw);W8(x,z,y,y+h,w*.9,d*.9,yaw,m);
      if(k===0&&H>110)for(const e of[-1,1])for(let q=-2;q<=2;q++){const [px,pz]=P(q*w*.18,e*(d/2+.6));box(0,px,y,y+h-2,pz,2,1.2,.5,yaw)}
      y+=h;w*=.74;d*=.74}
    if(H>200){for(const e of[-1,1])for(const u of[-w*.3,0,w*.3]){const [px,pz]=P(u,e*d*.42);box(4,px,y,y+w*.9,pz,w*.16,1.4,1,yaw,-e*.32)}box(0,x,y,y+H*.16,z,2.2,2.2,.6,yaw);box(3,x,y+H*.16,y+H*.16+2,z,1.4,1.4,1,yaw)}
    else{prism(p,x,y,y+8,z,w*.6,d*.6,.7,yaw);box(0,x,y+8,y+20,z,1,1,.6,yaw)}};
  const slab=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],fm=pick([4,4,1,2,3]);
    box(p,x,y0,y0+H,z,w,d,rr(.6,.9),yaw);W8(x,z,y0,y0+H,w,d,yaw,wm());const n=Math.floor(w/14);
    for(let q=0;q<=n;q++)for(const e of[-1,1]){const [px,pz]=P(-w/2+q*w/n,e*(d/2+.8));box(q%3?0:fm,px,y0+4,y0+H*rr(.75,1),pz,q%3?1.4:.8,1.6,.55,yaw)}
    box(p,x,y0+H,y0+H+rr(6,18),z,w*.55,d*.7,.6,yaw);if(rnd()<.6){box(0,x,y0+H,y0+H+rr(20,50),z,1.2,1.2,.6,yaw)}};
  const twin=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),tw=w*.36,o=w/2-tw/2;for(const e of[-1,1])deco(x+e*o*c,z-e*o*s,y0,tw,d*.8,H*(e<0?1:rr(.75,.95)),yaw,p);
    for(const f of[.35,.6])if(H*f>40){const yb=y0+H*f;box(p,x,yb,yb+7,z,w-2*tw+4,10,.6,yaw);box(1,x,yb+2,yb+3.5,z,w-2*tw+4,10.4,1,yaw)}};
  const stack=(x,z,y0,w,d,H,yaw,p)=>{let y=y0;const n=Math.max(3,Math.floor(H/rr(18,30))),m=wm();for(let k=0;k<n;k++){const h=H/n,ww=w*rr(.75,1),dd=d*rr(.75,1),ya=yaw+(k%2?PI/8:0)+rr(-.1,.1);
      box(k%3===2?4:p,x,y,y+h-1.5,z,ww,dd,rr(.6,.9),ya);box(0,x,y+h-1.5,y+h,z,ww*.7,dd*.7,.5,ya);if(rnd()<.6)W8(x,z,y,y+h-1.5,ww,dd,ya,m);y+=h}box(3,x,y,y+2,z,3,3,1,yaw)};
  const low=(ax,az,bx,bz,y0,p)=>{// perimeter low-rise round a block, shop signs on the street faces, roof plant
    const run=(x1,z1,x2,z2,ox,oz)=>{const L=Math.hypot(x2-x1,z2-z1),yaw=Math.atan2(x2-x1,z2-z1)+PI/2;let t=0;while(t<L-20){const l=Math.min(L-t,rr(26,60)),f=(t+l/2)/L,x=lerp(x1,x2,f)+ox*15,z=lerp(z1,z2,f)+oz*15,h=rr(12,42),pp=rnd()<.7?p:pick([0,5,6,7]);
        box(pp,x,y0,y0+h,z,l-3,30,rr(.6,.9),yaw);box(4,x,y0+h-1,y0+h,z,l-2,31,1,yaw);if(rnd()<.6){const sm=pick([10,1,3,2,11]);box(sm,x-ox*15.4,y0+rr(6,h-6),y0+rr(6,h-4)+5,z-oz*15.4,l*rr(.3,.6),.4,1,yaw)}
        if(rnd()<.5)box(0,x+rr(-6,6),y0+h,y0+h+rr(3,6),z+rr(-6,6),rr(5,9),rr(5,9),.6,yaw);W8(x,z,y0,y0+h,l-3,30,yaw,wm());t+=l}};
    run(ax,az,bx,az,0,1);run(ax,bz,bx,bz,0,-1);run(ax,az+32,ax,bz-32,1,0);run(bx,az+32,bx,bz-32,-1,0)};
  const factory=(x,z,y0,w,d,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],h=rr(14,28);box(p,x,y0,y0+h,z,w,d,rr(.55,.8),yaw);
    for(let v=-d/2+8;v<d/2-4;v+=14){const [px,pz]=P(0,v);box(0,px,y0+h,y0+h+7,pz,w,8,.55,yaw,.6);box(9,px,y0+h+.5,y0+h+5,pz+4.2*c,w*.9,.4,1,yaw,.6)}
    const nc=1+Math.floor(rnd()*3);for(let k=0;k<nc;k++){const [px,pz]=P(-w/2+w*(k+.5)/nc,d/2+12),ch=rr(40,95),dm=rr(7,12);ogon(0,px,y0,y0+ch,pz,dm,.5);ogon(3,px,y0+ch-8,y0+ch-6,pz,dm+.6,1);ogon(4,px,y0+ch-1,y0+ch,pz,dm+.8,1);
      const [qx,qz]=P(-w/2+w*(k+.5)/nc,d/2-4);beam(0,[px,y0+10,pz],[qx,y0+10,qz],2.4)}
    if(rnd()<.6)for(let k=0;k<3;k++){const [px,pz]=P(w/2+18,-d/3+k*d/3);ogon(7,px,y0,y0+rr(10,20),pz,rr(12,18),.7)}};
  const reactor=(x,z,y0,w,p)=>{let y=y0,r=w;for(let k=0;k<3;k++){const h=rr(8,16);ogon(k%2?4:p,x,y,y+h,z,r,.7);ogon(1,x,y+h-2,y+h-1,z,r+.6,1);y+=h;r*=.72}ogon(1,x,y,y+30,z,6,1);ogon(4,x,y+30,y+32,z,10,1);
    for(const e of[-1,1]){const tx=x+e*w*.75;let yy=y0;[[w*.42,18],[w*.34,22],[w*.38,8]].forEach(([d,h])=>{ogon(7,tx,yy,yy+h,z,d,.75);yy+=h});ogon(2,tx,yy-1,yy,z,w*.4,1)}};
  const mast=(x,z,y0,H)=>{const a=10;for(const [sx,sz] of[[-1,-1],[1,-1],[-1,1],[1,1]])beam(0,[x+sx*a,y0,z+sz*a],[x+sx*1.5,y0+H,z+sz*1.5],1.2);
    for(let y=20;y<H-10;y+=22){const f=a*(1-y/H)+1.5*(y/H);box(0,x,y0+y,y0+y+1,z,2*f+1,1,.6);box(0,x,y0+y,y0+y+1,z,1,2*f+1,.6)}box(3,x,y0+H,y0+H+3,z,2,2,1);box(0,x,y0+H,y0+H+25,z,.8,.8,.6)};
  const ziggurat=(x,z,y0,w,p)=>{let y=y0;for(let k=0;k<5;k++){const h=rr(6,12);prism(k===4?4:p,x,y,y+h,z,w,w,.7);box(2,x,y+h-1,y+h-.4,z,w+.6,w+.6,1);y+=h;w*=.78}box(1,x,y,y+14,z,4,4,1)};
  const park=(ax,az,bx,bz,y0)=>{const x=(ax+bx)/2,z=(az+bz)/2,w=bx-ax,d=bz-az;box(7,x,y0,y0+.8,z,w,d,.6);
    for(let k=0;k<Math.floor(w*d/2500);k++){const px=rr(ax+10,bx-10),pz=rr(az+10,bz-10);box(0,px,y0+.8,y0+3,pz,8,8,.6);for(let q=0;q<3;q++){const s=rr(2,5);box(11,px+rr(-2,2),y0+3,y0+3+s,pz+rr(-2,2),s*.5,s*.5,1,rnd()*PI,rr(-.3,.3))}}
    ogon(0,x,y0+.8,y0+2,z,30,.6);ogon(1,x,y0+2,y0+2.2,z,26,1);prism(0,x,y0+2,y0+30,z,4,4,.7);prism(4,x,y0+30,y0+34,z,2,2,1)};
  const ruin=(x,z,y0,w)=>{for(let k=0;k<3+Math.floor(rnd()*4);k++){const px=x+rr(-w/2,w/2),pz=z+rr(-w/2,w/2),h=rr(10,90);box(pick([0,6,0,5]),px,y0-5,y0+h,pz,rr(12,40),rr(10,30),rr(.35,.6),rnd()*PI,rr(-.25,.25))}
    for(let k=0;k<8;k++)box(0,x+rr(-w/2,w/2),y0,y0+rr(2,6),z+rr(-w/2,w/2),rr(4,14),rr(4,14),.4,rnd()*PI,rr(-.4,.4));if(rnd()<.4)box(2,x,y0+1,y0+3,z,2,2,1)};
  // street grid: irregular spacing; each block gets a district-dependent use
  const lines=(lo,hi)=>{const a=[lo];let v=lo+rr(150,300);while(v<hi-150){a.push(v);v+=rr(180,340)}a.push(hi);return a};
  const XL=lines(x0,x0+2*OW2H),ZL=lines(z0,z0+2*OW2H),SW=24;let nb=0;
  const street=(ax,az,bx,bz)=>{const mx=(ax+bx)/2,mz=(az+bz)/2;if(octR(mx,mz)>CITY||cliff(ax,az)||cliff(bx,bz)||inShaft(mx,mz,0))return;const y=gy(mx,mz),L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az);
    box(8,mx,y,y+.25,mz,SW,L,.9,yaw);box(2,mx,y+.25,y+.32,mz,.5,L-SW,1,yaw);const c=Math.cos(yaw),s=Math.sin(yaw),e=rnd()<.5?-1:1;for(const f of[.5]){const px=lerp(ax,bx,f)+c*e*(SW/2+3),pz=lerp(az,bz,f)-s*e*(SW/2+3);box(0,px,y,y+14,pz,.8,.8,.6);box(9,px-c*e*2,y+13.6,y+14.2,pz+s*e*2,1.2,3.5,1,yaw)}};
  for(let i=1;i<XL.length-1;i++)for(let j=0;j<ZL.length-1;j++)street(XL[i],ZL[j],XL[i],ZL[j+1]);
  for(let j=1;j<ZL.length-1;j++)for(let i=0;i<XL.length-1;i++)street(XL[i],ZL[j],XL[i+1],ZL[j]);
  for(let i=0;i<XL.length-1;i++)for(let j=0;j<ZL.length-1;j++){const ax=XL[i]+SW/2+6,bx=XL[i+1]-SW/2-6,az=ZL[j]+SW/2+6,bz=ZL[j+1]-SW/2-6,x=(ax+bx)/2,z=(az+bz)/2,w=bx-ax,d=bz-az;
    if(cliff(x,z,Math.max(w,d)/2)||inShaft(x,z,Math.max(w,d)/2))continue;const o=octR(x,z),r=Math.hypot(x-cx,z-cz),y0=gy(x,z),sec=Math.floor(((Math.atan2(x-cx,z-cz)+2*PI)%(2*PI))/(PI/4));
    const fits=(px,pz,m)=>!onAv(px,pz,m);
    if(o>CITY){const u=rnd();if(u<.3&&fits(x,z,w/2))ruin(x,z,0,Math.min(w,d)*.8);else if(u<.42&&fits(x,z,w/2))factory(x,z,0,w*.6,d*.5,0,pick([6,0]));else if(u<.5&&fits(x,z,60))reactor(x,z,0,Math.min(w,d)*.35,pick([0,7]));else if(u<.56&&fits(x,z,20))mast(x,z,0,rr(80,180));else OW2.lots.push({id:OW2.lots.length,x,z,w,d,used:false});continue}
    const dens=clamp(1-r/CITY,0,1),ind=(sec===2||sec===3)&&o>RINGS[0],mkt=(sec===5||sec===6)&&o>RINGS[0],u=rnd(),p=ind?pick([6,0,0]):mkt?pick([7,5,6]):pick([0,5,5,7]);nb++;
    if(y0===TOP||o<RINGS[1]&&!ind&&!mkt){// downtown: tall towers, two to a big block
      if(u<.12){park(ax,az,bx,bz,y0);continue}const halves=w>200?[[x-w/4,w/2],[x+w/4,w/2]]:[[x,w]];
      for(const [hx,hw] of halves){if(!fits(hx,z,Math.max(hw,d)*.5))continue;const H=(80+Math.pow(dens,1.4)*rr(150,520))*(y0===TOP?1.15:1),t=rnd(),fw=Math.min(hw,d)*rr(.5,.75),fd=fw*rr(.7,1.1);
        if(t<.4)deco(hx,z,y0,fw,fd,H,0,p);else if(t<.65)slab(hx,z,y0,fw*1.2,fd*.45,H*.8,rnd()<.5?0:PI/2,p);else if(t<.82)twin(hx,z,y0,Math.min(hw,d)*.85,fd*.6,H*.85,0,p);else stack(hx,z,y0,fw*.8,fd*.8,H*.7,0,p)}}
    else if(ind){if(!fits(x,z,Math.max(w,d)*.45)){OW2.lots.push({id:OW2.lots.length,x,z,w,d,used:false});continue}
      if(u<.55)factory(x,z,0,w*.55,d*.5,0,p);else if(u<.75)reactor(x,z,0,Math.min(w,d)*.35,pick([0,7]));else if(u<.87)mast(x,z,0,rr(90,200));else{low(ax,az,bx,bz,0,p)}}
    else if(mkt){if(!fits(x,z,Math.max(w,d)*.5)){continue}if(u<.75)low(ax,az,bx,bz,0,p);else if(u<.9)stack(x,z,0,Math.min(w,d)*.35,Math.min(w,d)*.3,rr(60,140),0,p);else park(ax,az,bx,bz,0)}
    else{if(!fits(x,z,Math.max(w,d)*.5)){continue}const H=40+dens*rr(60,260);
      if(u<.3)low(ax,az,bx,bz,0,p);else if(u<.5)deco(x,z,0,Math.min(w,d)*.5,Math.min(w,d)*.45,H,0,p);else if(u<.62)slab(x,z,0,w*.6,d*.22,H*.8,0,p);else if(u<.72)ziggurat(x,z,0,Math.min(w,d)*.7,p);
      else if(u<.82)park(ax,az,bx,bz,0);else if(u<.9)stack(x,z,0,Math.min(w,d)*.35,Math.min(w,d)*.3,H*.7,0,p);else OW2.lots.push({id:OW2.lots.length,x,z,w,d,used:false})}}
  // ---- sub-level: the energon mine cavern under the whole deck ----
  for(let i=0;i<10;i++)for(let j=0;j<10;j++)box(0,x0+(i+.5)*2500,-260,-240,z0+(j+.5)*2500,2500,2500,.22);
  for(let i=0;i<Math.floor(2*OW2H/350);i++)for(let j=0;j<Math.floor(2*OW2H/350);j++){const x=x0+(i+rr(.3,.7))*350,z=z0+(j+rr(.3,.7))*350;if(inShaft(x,z,10))continue;
    prism(0,x,-240,-20,z,14,14,.5);prism(4,x,-34,-28,z,22,22,1);prism(0,x,-240,-232,z,22,22,.45);
    if(rnd()<.3)for(let q=0;q<5;q++){const s=rr(3,9);box(rnd()<.8?1:2,x+rr(-60,60),-240,-240+s,z+rr(-60,60),s*.6,s*.6,1,rnd()*PI,rr(-.4,.4))}}
  for(let k=1;k<25;k+=2){const o=x0+k*1000;for(const e of[-1.5,1.5]){strip(0,o+e,z0,o+e,z0+2*OW2H,-240,-239,.5,.4);strip(0,x0,o+e,x0+2*OW2H,o+e,-240,-239,.5,.4)}strip(1,o,z0,o,z0+2*OW2H,-239.9,-239.7,.6)}
  // ---- central plaza on the acropolis: sunburst inlay, gilded octagon lines, a stepped spire and four obelisks ----
  for(let k=0;k<16;k++){const a=k*PI/8;strip(4,cx+Math.sin(a)*40,cz+Math.cos(a)*40,cx+Math.sin(a)*640,cz+Math.cos(a)*640,TOP,TOP+.35,k%2?2:4)}
  for(const R of[200,420,640])for(let i=0;i<8;i++){const [ax,az]=octP(R,i),[bx,bz]=octP(R,i+1);strip(R===640?4:2,ax,az,bx,bz,TOP,TOP+.35,R===640?6:1.6)}
  {let y=TOP;[[90,30],[70,60],[54,90],[40,80],[28,70],[18,50]].forEach(([w,h],k)=>{prism(k%2?5:0,cx,y,y+h,cz,w,w,.75);prism(4,cx,y+h-2,y+h,cz,w+1.5,w+1.5,1);
      if(k<4)for(let q=0;q<4;q++){const a=q*PI/2,px=cx+Math.sin(a)*(w/2+.8),pz=cz+Math.cos(a)*(w/2+.8);box(1,px,y+4,y+h-4,pz,q%2?.6:w*.08,q%2?w*.08:.6,1)}y+=h});
    for(const e of[-1,1])for(const f of[0,1]){const px=f?cx+e*7:cx,pz=f?cz:cz+e*7;box(4,px,y,y+30,pz,f?1.4:8,f?8:1.4,1)}box(0,cx,y,y+90,cz,3,3,.7);box(3,cx,y+90,y+93,cz,2,2,1);
    for(const sx of[-1,1])for(const sz of[-1,1]){const px=cx+sx*470,pz=cz+sz*470;prism(0,px,TOP,TOP+12,pz,30,30,.6);prism(5,px,TOP+12,TOP+110,pz,14,14,.7);prism(4,px,TOP+108,TOP+112,pz,16,16,1);box(0,px,TOP+112,TOP+150,pz,4,4,.7,PI/4);box(1,px,TOP+20,TOP+100,pz-7.2,.6,1.6,1)}}
  const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),col=new THREE.Color();let ni=0;
  for(const [key,A] of B){const m=key%NM,g=((key-m)/NM)%3,ch=Math.floor(key/(NM*3)),k=Math.floor(ch/NK),q=ch%NK,n=A.length/9,geo=GEO[g].clone();ni+=n;
    geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+(k+.5)*CS,300,z0+(q+.5)*CS),CS*.75+900);
    const I=new THREE.InstancedMesh(geo,MAT[m],n);for(let a=0;a<n;a++){const o=a*9;_p.set(A[o],A[o+1],A[o+2]);_s.set(A[o+3],A[o+4],A[o+5]);_e.set(A[o+8],A[o+7],0,'YXZ');_q.setFromEuler(_e);_m.compose(_p,_q,_s);I.setMatrixAt(a,_m);col.setScalar(GL(m)?1:A[o+6]);I.setColorAt(a,col)}
    I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true;I.receiveShadow=!GL(m);G.add(I)}
  OW2.stat={pieces:ni,blocks:nb};G.visible=false;
  // the bloom pass draws everything with one override material: in three r128 an instanced mesh without per-instance colour then reuses
  // a program built for one with it and throws; a white instance colour on every instanced mesh keeps them all on the same program
  scene.traverse(o=>{if(o.isInstancedMesh&&!o.instanceColor)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count*3).fill(1),3)})}
function ow2Set(on){if(OW2.on===on)return;OW2.on=on;if(on)ow2Build();OW2.grp.visible=on;document.body.classList.toggle('ow2',on);cyEnv('ow2',on);skyDome.visible=!on;if(on){scene.fog.color.set(0x3a4a66);scene.background.set(0x3a4a66);sun.color.set(0xdfe8ff);sun.intensity=1.8;if(HEMI)HEMI.intensity=.7}applyGfx();const F=FIGHTERS[0];if(F)F.H.root.visible=!on;if(on)shWarm()}
function ow2Tick(){const P=FIGHTERS[0]&&FIGHTERS[0].P,on=!!(started&&G.free&&P&&P.pos.x>OW2X-OW2H-500&&P.pos.x<OW2X+OW2H+500);ow2Set(on);if(!on)return;
  // the body waits under the spectator (map arrow, area check); it never moves on its own
  const S=OW2.sp;P.pos.set(S.x,0,S.z);P.vel.set(0,0,0);P.vy=0;P.face=camYawV+PI;FIGHTERS[0].H.root.visible=false}
// spectator camera: looks where the drag points, moves on the ground plane with the stick, climbs/sinks with the buttons
function ow2Cam(dt){const S=OW2.sp;let jx=joy.x,jy=joy.y;if(KB.l)jx-=1;if(KB.r)jx+=1;if(KB.u)jy-=1;if(KB.d)jy+=1;const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
  const ky=1-Math.exp(-16*dt);camYawV=lerpAng(camYawV,camYaw,ky);camPitchV=lerp(camPitchV,camPitch,ky);
  const fx=-Math.sin(camYawV),fz=-Math.cos(camYawV),rx=-fz,rz=fx,v=300;
  S.x+=(rx*jx-fx*jy)*v*dt;S.z+=(rz*jx-fz*jy)*v*dt;S.y+=((OW2.upK||OW2.upB?1:0)-(KB.boost||OW2.dnB?1:0))*200*dt;
  const E=OW2H+400;S.x=clamp(S.x,OW2X-E,OW2X+E);S.z=clamp(S.z,OW2Z-E,OW2Z+E);S.y=clamp(S.y,-236,1800);
  const cp=Math.cos(camPitchV);camera.position.set(S.x,S.y,S.z);camera.lookAt(S.x-Math.sin(camYawV)*cp,S.y-Math.sin(camPitchV),S.z-Math.cos(camYawV)*cp);
  if(Math.abs(camera.fov-60)>.05){camera.fov=60;camera.updateProjectionMatrix()}skyDome.position.copy(camera.position)}
addEventListener('keydown',e=>{if(e.code==='Space')OW2.upK=1});addEventListener('keyup',e=>{if(e.code==='Space')OW2.upK=0});
{const st=document.createElement('style');st.textContent='#ow2ud{display:none;position:fixed;right:calc(var(--sar,0px) + 18px);bottom:calc(var(--sab,0px) + 30px);z-index:7;flex-direction:column;gap:10px}body.ow2.playing #ow2ud{display:flex}body.ow2 #pad,body.ow2 #enBar,body.ow2 #mini{display:none!important}#ow2ud b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 16px sans-serif;color:#fff;background:#000a;border:2px solid #ffffffb0;touch-action:none;user-select:none}#ow2ud b.on{background:#3cf8}';document.head.appendChild(st);
  const d=document.createElement('div');d.id='ow2ud';d.innerHTML='<b data-k="upB">▲</b><b data-k="dnB">▼</b>';document.body.appendChild(d);
  d.querySelectorAll('b').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();OW2[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}});
    const off=()=>{OW2[k]=0;b.classList.remove('on')};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)})}
function startFree2(){G.free=true;setArena(false);$('result').classList.add('hide');const [A,B]=FIGHTERS;resetFighter(A,OW2X,OW2Z+40,0);resetFighter(B,90000,90000,0);B.H.root.visible=false;clearFx();
  document.body.classList.add('free');document.body.classList.remove('car');$('modeT').textContent='로봇';$('bA').textContent='공격1';$('bB').classList.remove('on2');G.state='fight';G.timer=99;banner('');A.P.ucd=0;A.P.uc=1;camYaw=camYawV=0;camPitch=camPitchV=.35;OW2.sp={x:OW2X,y:170,z:OW2Z+1100}}
