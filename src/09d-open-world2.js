// ---------- open world 2: a machine metropolis to explore, 25 km square ----------
// Layout (Art Deco machine city after the film's look, made for exploring):
//  - Acropolis: the centre is a raised octagonal plateau (120 m, three terraced cliff tiers with ribs and lit slots); the central plaza
//    and the tallest towers stand on it, eight ramps climb to it along the grand avenues and cross the first ring road as bridges.
//  - Districts: Voronoi cells round 46 seeds, each with its own street orientation, block and lot sizes, height range and palette:
//    downtown (large lots, setback/slab/twin/stack towers), midtown, a dense old town of narrow lanes and small neon-signed lots, long
//    slab-block quarters, industrial superblocks (halls, tank farms, pipe racks, chimneys, masts), terraced habitat mountains, parks.
//    Blocks are split into lots and every lot gets its own building (block, setback tiers, chamfered tower or stepped terrace, with
//    helipads, roof gardens, tanks, plant or crowns), so streets meet at angles where districts touch and skylines vary.
//  - Arterials: eight grand avenues and octagonal ring roads, raised maglev skyways, two straight energon canals, landmarks to steer
//    by (two arenas, four gate arches over the avenues, a 1.5 km tether spire); past the city a frontier of ruins and plants.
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
  // 0 steel 1 cyan 2 amber 3 red 4 gold 5 navy 6 rust 7 ivory 8 road 9 window white 10 magenta 11 green 12 garden
  const MAT=[tri(0x5a5f66,.7,.45),M.glowC.clone(),M.glowA.clone(),M.glowR.clone(),tri(0xb07a30,.9,.3),tri(0x34425e,.6,.45),tri(0x7a3a2a,.55,.55),tri(0xa49e90,.4,.55),
    tri(0x0b0c0f,0,1),M.glowW.clone(),(M.glowP||M.glowM||M.glowR).clone(),M.glowG.clone(),tri(0x2c4a34,.2,.8)],NM=MAT.length,GL=m=>m===1||m===2||m===3||m===9||m===10||m===11;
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
  const RINGS=[2200,4800,7800,11000],AV=8,TOP=120,AP=[1780,1720,1660],CITY=8500,octR=(x,z)=>{const a=Math.abs(x-cx),b=Math.abs(z-cz);return Math.max(a,b,(a+b)/Math.SQRT2)};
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
    const c=Math.cos(yaw),s=Math.sin(yaw),st=rr(8,14);let n=0;for(let y=y0+st*.8;y<y1-4&&n<3;y+=st,n++){if(rnd()<.3)continue;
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
    box(p,x,y0,y0+H,z,w,d,rr(.6,.9),yaw);W8(x,z,y0,y0+H,w,d,yaw,wm());const n=Math.max(1,Math.floor(w/14));
    for(let q=0;q<=n;q++)for(const e of[-1,1]){const [px,pz]=P(-w/2+q*w/n,e*(d/2+.8));box(q%3?0:fm,px,y0+4,y0+H*rr(.75,1),pz,q%3?1.4:.8,1.6,.55,yaw)}
    box(p,x,y0+H,y0+H+rr(6,18),z,w*.55,d*.7,.6,yaw);if(rnd()<.6){box(0,x,y0+H,y0+H+rr(20,50),z,1.2,1.2,.6,yaw)}};
  const twin=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),tw=w*.36,o=w/2-tw/2;for(const e of[-1,1])deco(x+e*o*c,z-e*o*s,y0,tw,d*.8,H*(e<0?1:rr(.75,.95)),yaw,p);
    for(const f of[.35,.6])if(H*f>40){const yb=y0+H*f;box(p,x,yb,yb+7,z,w-2*tw+4,10,.6,yaw);box(1,x,yb+2,yb+3.5,z,w-2*tw+4,10.4,1,yaw)}};
  const stack=(x,z,y0,w,d,H,yaw,p)=>{let y=y0;const n=Math.max(3,Math.floor(H/rr(18,30))),m=wm();for(let k=0;k<n;k++){const h=H/n,ww=w*rr(.75,1),dd=d*rr(.75,1),ya=yaw+(k%2?PI/8:0)+rr(-.1,.1);
      box(k%3===2?4:p,x,y,y+h-1.5,z,ww,dd,rr(.6,.9),ya);box(0,x,y+h-1.5,y+h,z,ww*.7,dd*.7,.5,ya);if(rnd()<.6)W8(x,z,y,y+h-1.5,ww,dd,ya,m);y+=h}box(3,x,y,y+2,z,3,3,1,yaw)};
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
  const ruin=(x,z,y0,w)=>{for(let k=0;k<3+Math.floor(rnd()*4);k++){const px=x+rr(-w/2,w/2),pz=z+rr(-w/2,w/2),h=rr(10,90);box(pick([0,6,0,5]),px,y0-5,y0+h,pz,rr(12,40),rr(10,30),rr(.35,.6),rnd()*PI,rr(-.25,.25))}
    for(let k=0;k<8;k++)box(0,x+rr(-w/2,w/2),y0,y0+rr(2,6),z+rr(-w/2,w/2),rr(4,14),rr(4,14),.4,rnd()*PI,rr(-.4,.4));if(rnd()<.4)box(2,x,y0+1,y0+3,z,2,2,1)};
  // ---- generic lot building: varied massing (block, setback tiers, chamfered tower, stepped terrace) and varied roofs ----
  const roof=(x,z,y,w,d,yaw,acc)=>{const u=rnd(),m=Math.min(w,d);
    if(u<.16){ogon(0,x,y,y+.6,z,m*.7,.5);ogon(2,x,y+.6,y+.8,z,m*.5,1);ogon(0,x,y+.6,y+.9,z,m*.4,.5)}
    else if(u<.32){for(let k=0;k<3;k++)box(11,x+rr(-w/4,w/4),y,y+rr(.5,1.6),z+rr(-d/4,d/4),rr(3,w/3),rr(3,d/3),1,yaw)}
    else if(u<.48)ogon(7,x+rr(-w/5,w/5),y,y+rr(5,11),z+rr(-d/5,d/5),rr(4,Math.max(5,m*.35)),.7);
    else if(u<.64)for(let k=0;k<3;k++)box(0,x+rr(-w/3,w/3),y,y+rr(2,5),z+rr(-d/3,d/3),rr(3,7),rr(3,7),.5,yaw);
    else if(u<.74){box(0,x,y,y+rr(14,40),z,.8,.8,.6);box(3,x,y,y+1.5,z,3,3,1)}
    else if(u<.86)prism(acc,x,y,y+rr(3,9),z,w*.55,d*.55,1,yaw)};
  const bld=(x,z,y0,w,d,H,yaw,p,acc,neon)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],t=rnd();
    if(H>55&&t<.3){let y=y0,ww=w,dd=d;const n=2+Math.floor(rnd()*2);for(let k=0;k<n;k++){const h=H*(k===0?.55:.45/(n-1));box(p,x,y,y+h,z,ww,dd,rr(.6,.9),yaw);box(acc,x,y+h-1,y+h,z,ww+.8,dd+.8,1,yaw);if(k===0)W8(x,z,y,y+h,ww,dd,yaw,wm());y+=h;ww*=rr(.6,.8);dd*=rr(.6,.8)}roof(x,z,y,ww,dd,yaw,acc)}
    else if(H>45&&t<.48){prism(p,x,y0,y0+H,z,w,d,rr(.6,.9),yaw);prism(acc,x,y0+H-1.2,y0+H,z,w+.8,d+.8,1,yaw);W8(x,z,y0,y0+H,w*.9,d*.9,yaw,wm());roof(x,z,y0+H,w*.7,d*.7,yaw,acc)}
    else if(t<.64&&d>24){const n=3+Math.floor(rnd()*3);for(let k=0;k<n;k++){const [px,pz]=P(0,-d/2+(k+.5)*d/n),h=H*(1-.75*k/n);box(p,px,y0,y0+h,pz,w,d/n,rr(.6,.9),yaw);box(k%2?11:acc,px,y0+h,y0+h+.6,pz,w*.9,d/n*.8,1,yaw)}}
    else{box(p,x,y0,y0+H,z,w,d,rr(.55,.9),yaw);if(rnd()<.5)box(0,x,y0+H,y0+H+1.2,z,w+.6,d+.6,.5,yaw);W8(x,z,y0,y0+H,w,d,yaw,wm());roof(x,z,y0+H+1.2,w,d,yaw,acc)}
    if(neon&&rnd()<.55){const e=rnd()<.5?-1:1,[px,pz]=P(rr(-w/4,w/4),e*(d/2+.5)),hy=y0+rr(5,Math.max(6,Math.min(H-4,24)));box(pick([10,1,3,2,11]),px,hy,hy+rr(3,7),pz,rr(4,Math.max(5,w*.6)),.4,1,yaw)}};
  const park=(x,z,y0,w,d,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];box(0,x,y0,y0+.6,z,w,d,.35,yaw);
    const nb=2+Math.floor(rnd()*4);for(let k=0;k<nb;k++){const bw=rr(w*.15,w*.4),bd=rr(d*.15,d*.4),[px,pz]=P(rr(-w/2+bw/2,w/2-bw/2),rr(-d/2+bd/2,d/2-bd/2));box(12,px,y0+.6,y0+1.4,pz,bw,bd,1,yaw);box(4,px,y0+.6,y0+1.6,pz,bw+1,bd+1,1,yaw);
      for(let q=0;q<Math.floor(bw*bd/300);q++){const h=rr(3,9);box(rnd()<.85?11:1,px+rr(-bw/2+2,bw/2-2),y0+1.4,y0+1.4+h,pz+rr(-bd/2+2,bd/2-2),h*.35,h*.35,1,rnd()*PI,rr(-.3,.3))}}
    if(rnd()<.6){const [qx,qz]=P(rr(-w/4,w/4),rr(-d/4,d/4)),pw=rr(w*.15,w*.3);ogon(4,qx,y0+.6,y0+1.4,qz,pw+2,1);ogon(1,qx,y0+.6,y0+1.2,qz,pw,1)}
    if(rnd()<.5){const [px,pz]=P(rr(-w/4,w/4),rr(-d/4,d/4));ziggurat(px,pz,y0+.6,Math.min(w,d)*.22,7)}
    else{const [px,pz]=P(rr(-w/3,w/3),rr(-d/3,d/3)),h=rr(16,40);prism(0,px,y0+.6,y0+h,pz,4,4,.7,yaw);prism(4,px,y0+h,y0+h+3,pz,2,2,1,yaw)}};
  const hab=(x,z,y0,w,d,yaw,p)=>{// terraced habitat mountain: tiers stepping in, garden edges, lit bands, a tower on top
    let y=y0,ww=w,dd=d;const n=4+Math.floor(rnd()*5),one=rnd()<.4;for(let k=0;k<n;k++){const h=rr(10,15),sx=one?0:rr(10,18),sz=rr(10,18);
      const ox=one?0:0,oz=one?(d-dd)/2:0,c=Math.cos(yaw),s=Math.sin(yaw);box(p,x+oz*s,y,y+h,z+oz*c,ww,dd,rr(.6,.85),yaw);box(11,x+oz*s,y+h,y+h+.6,z+oz*c,ww-2,dd-2,1,yaw);W8(x+oz*s,z+oz*c,y,y+h,ww,dd,yaw,wm());
      y+=h;ww-=2*sx;dd-=2*sz;if(ww<30||dd<30)break}stack(x,z,y,Math.max(16,ww*.4),Math.max(16,dd*.4),rr(30,90),yaw,p)};
  const indus=(x,z,w,d,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],v=Math.floor(rnd()*4);
    if(v===0){{const [px,pz]=P(-w*.18,0);factory(px,pz,0,w*.5,d*.6,yaw,p)}
      for(let i=0;i<2;i++)for(let j=0;j<3;j++){const [px,pz]=P(w*.25+i*w*.12,-d*.3+j*d*.3);ogon(rnd()<.5?7:0,px,0,rr(12,26),pz,Math.min(w*.1,d*.2),.7)}
      const [ax,az]=P(-w/2+10,d/2-10),[bx,bz]=P(w/2-10,d/2-10);for(let t=0;t<=1;t+=.1)box(0,lerp(ax,bx,t),0,9,lerp(az,bz,t),1.2,1.2,.55);beam(0,[ax,9,az],[bx,9,bz],3);beam(6,[ax,11,az],[bx,11,bz],1.6)}
    else if(v===1){// tank farm: big tanks in rows, catwalks between their tops, a pump house
      const nx=Math.max(2,Math.floor(w/70)),nz=Math.max(2,Math.floor(d/70)),r=Math.min(w/nx,d/nz)*.36,h=rr(18,34);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const [px,pz]=P(-w/2+(i+.5)*w/nx,-d/2+(j+.5)*d/nz);ogon(rnd()<.6?7:6,px,0,h,pz,2*r,rr(.6,.85));ogon(0,px,h,h+2,pz,2*r*.7,.5);ogon(2,px,h*.6,h*.6+.8,pz,2*r+.4,1);
        if(i<nx-1){const [qx,qz]=P(-w/2+(i+1.5)*w/nx,-d/2+(j+.5)*d/nz);beam(0,[px,h+1,pz],[qx,h+1,qz],2)}}
      const [hx,hz]=P(w/2-16,d/2-14);box(p,hx,0,10,hz,24,18,.7,yaw)}
    else if(v===2){// rail yard: parallel tracks, container stacks, a gantry crane over them
      for(let k=0;k<5;k++){const u=-w/2+18+k*(w-36)/4,[ax,az]=P(u,-d/2+6),[bx,bz]=P(u,d/2-6);for(const e of[-1.5,1.5]){const ox=c*e,oz=-s*e;beam(0,[ax+ox,.6,az+oz],[bx+ox,.6,bz+oz],.5)}}
      for(let k=0;k<Math.floor(w*d/1500);k++){const [px,pz]=P(rr(-w/2+10,w/2-10),rr(-d/2+10,d/2-10)),n=1+Math.floor(rnd()*3),cm=pick([6,5,7,0]);for(let q=0;q<n;q++)box(cm,px,q*6,q*6+5.8,pz,6,14,rr(.6,.9),yaw)}
      const gu=rr(-w/4,w/4),[g1x,g1z]=P(gu,-d/2+8),[g2x,g2z]=P(gu,d/2-8);for(const [gx,gz] of[[g1x,g1z],[g2x,g2z]])for(const e of[-1,1])box(2,gx+c*e*(w/2-6),0,32,gz-s*e*(w/2-6),2.4,2.4,1,yaw);
      const [mx,mz]=P(gu,0);box(6,g1x,30,34,g1z,w-8,4,.8,yaw);box(6,g2x,30,34,g2z,w-8,4,.8,yaw);box(0,mx,26,30,mz,8,d-14,.6,yaw)}
    else{// power plant: reactor, a pair of chimneys, a mast
      reactor(x,z,0,Math.min(w,d)*.32,pick([0,7]));for(const e of[-1,1]){const [px,pz]=P(e*w*.38,d*.35);ogon(0,px,0,rr(60,110),pz,9,.55);ogon(3,px,rr(50,58),rr(59,60),pz,9.6,1)}
      const [qx,qz]=P(-w*.4,-d*.4);mast(qx,qz,0,rr(80,170))}};
  // ---- districts: Voronoi cells round seeds, each with its own street orientation, block size, lot size, heights and palette ----
  const DT={core:{bx:[150,230],bz:[150,230],sw:24,lot:[50,100],h:[90,420],pal:[5,0,0,7],acc:4,gap:10},
    mid:{bx:[90,170],bz:[90,170],sw:18,lot:[32,82],h:[22,140],pal:[0,7,5,6],acc:2,gap:4},
    old:{bx:[45,95],bz:[45,95],sw:10,lot:[18,40],h:[8,46],pal:[6,7,6,0],acc:10,gap:0},
    slab:{bx:[55,85],bz:[180,280],sw:16,lot:[24,60],h:[40,220],pal:[7,0,5],acc:1,gap:6},
    ind:{bx:[260,420],bz:[200,360],sw:26,pal:[6,0],acc:3},hab:{bx:[240,360],bz:[240,360],sw:24,pal:[7,5],acc:4},park:{bx:[200,320],bz:[200,320],sw:14,pal:[7],acc:11}};
  const DIS=[{x:cx,z:cz,t:'core',a:0}];for(let n=0;n<6000&&DIS.length<46;n++){const r=Math.sqrt(rnd())*CITY,a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(DIS.some(d=>Math.hypot(d.x-x,d.z-z)<1150))continue;
    DIS.push({x,z,t:r<3000?pick(['core','core','slab','mid']):r<6000?pick(['mid','mid','slab','old','hab','old','ind']):pick(['ind','ind','hab','mid','park','old','mid']),a:pick([0,0,PI/4])+rr(-.35,.35)})}
  const owner=(x,z)=>{if(octR(x,z)<AP[0]+150)return 0;let b=0,bd=1e18;for(let k=0;k<DIS.length;k++){const d=(DIS[k].x-x)**2+(DIS[k].z-z)**2;if(d<bd){bd=d;b=k}}return b};
  // landmarks and the energon canals keep their ground clear
  const EX=[],CAN=[];const nearEX=(x,z,m)=>EX.some(e=>Math.hypot(e.x-x,e.z-z)<e.r+m)||CAN.some(([ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz,t=clamp(((x-ax)*dx+(z-az)*dz)/L2,0,1);return Math.hypot(ax+dx*t-x,az+dz*t-z)<48+m});
  for(const [a0,a1,a2] of[[.35,1.3,2.4],[3.6,4.5,5.5]]){const P3=[[9000,a0],[4200,a1],[9000,a2]].map(([r,a])=>[cx+Math.sin(a)*r,cz+Math.cos(a)*r]);
    for(let k=0;k<2;k++){const [ax,az]=P3[k],[bx,bz]=P3[k+1];CAN.push([ax,az,bx,bz]);const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,n=Math.ceil(L/250);
      for(let q=0;q<n;q++){const f=(q+.5)/n,mx=lerp(ax,bx,f),mz=lerp(az,bz,f);if(onAv(mx,mz,0))continue;box(1,mx,0,.7,mz,64,L/n,1,Math.atan2(ux,uz));for(const e of[-1,1])box(4,mx+uz*e*33,0,2.2,mz-ux*e*33,2.4,L/n,1,Math.atan2(ux,uz))}}}
  const arena=(x,z,R0)=>{EX.push({x,z,r:R0+140});for(let k=0;k<9;k++){const r=R0+k*13,h=8+k*7;for(let i=0;i<8;i++){if(i===0)continue;const a=i*PI/4,L=2*(r+6.5)*Math.tan(PI/8)+1;box(k%2?5:0,cx0(x,a,r+6.5),0,h,cz0(z,a,r+6.5),L,13,.7,a)}}
    for(let i=1;i<8;i++){const a=i*PI/4,L=2*(R0+117)*Math.tan(PI/8);box(2,cx0(x,a,R0+117),70,71.2,cz0(z,a,R0+117),L,1,1,a)}ogon(7,x,0,1,z,2*R0,.6);ogon(1,x,1,1.2,z,2*R0-30,1)};
  const cx0=(x,a,r)=>x+Math.sin(a)*r,cz0=(z,a,r)=>z+Math.cos(a)*r;
  arena(cx+Math.sin(2.0)*5600,cz+Math.cos(2.0)*5600,120);arena(cx+Math.sin(5.1)*3600,cz+Math.cos(5.1)*3600,95);
  for(const k of[1,3,5,7]){const a=k*PI/4,ux=Math.sin(a),uz=Math.cos(a),px=cx+ux*3400,pz=cz+uz*3400;for(const e of[-1,1]){prism(0,px+uz*e*78,0,170,pz-ux*e*78,22,22,.7,a);prism(4,px+uz*e*78,168,172,pz-ux*e*78,26,26,1,a);box(2,px+uz*e*66.8,20,150,pz-ux*e*66.8,.6,2,1,a)}
    box(5,px,160,185,pz,180,18,.75,a+PI/2);box(4,px,185,188,pz,184,20,1,a+PI/2);box(1,px,158,160,pz,150,8,1,a+PI/2)}
  {const tx=cx+9800,tz=cz-6200;EX.push({x:tx,z:tz,r:260});ziggurat(tx,tz,0,300,0);for(let y=60;y<1500;y+=120){prism(y%240?5:0,tx,y,y+120,tz,22,22,.7);prism(4,tx,y+116,y+120,tz,40,40,1);box(1,tx,y+40,y+80,tz-11.3,1,.6,1)}box(3,tx,1500,1510,tz,6,6,1)}
  // ---- streets and blocks per district ----
  const street=(a,b,sw)=>{const [ax,az]=a,[bx,bz]=b,mx=(ax+bx)/2,mz=(az+bz)/2;if(cliff(ax,az)||cliff(bx,bz)||inShaft(mx,mz,0)||nearEX(mx,mz,0))return;const y=gy(mx,mz),L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az);
    box(8,mx,y,y+.25,mz,sw,L+sw,.9,yaw);if(sw>14)box(2,mx,y+.25,y+.32,mz,.5,Math.max(1,L-sw),1,yaw);if(rnd()<.35){const c=Math.cos(yaw),s=Math.sin(yaw),e=rnd()<.5?-1:1,px=mx+c*e*(sw/2+3),pz=mz-s*e*(sw/2+3);box(0,px,y,y+14,pz,.8,.8,.6);box(9,px-c*e*2,y+13.6,y+14.2,pz+s*e*2,1.2,3.5,1,yaw)}};
  let nb=0;const RC=3300;
  DIS.forEach((D,di)=>{const T=DT[D.t],c=Math.cos(D.a),s=Math.sin(D.a),W=(u,v)=>[D.x+u*c+v*s,D.z-u*s+v*c],sw=T.sw;
    const lines=r=>{const L=[-RC+rr(0,r[1])];while(L[L.length-1]<RC)L.push(L[L.length-1]+rr(r[0],r[1]));return L},U=lines(T.bx),V=lines(T.bz);
    const mine=(u,v)=>{const [x,z]=W(u,v);return octR(x,z)<CITY&&owner(x,z)===di};
    for(let i=0;i<U.length;i++)for(let j=0;j<V.length-1;j++)if(mine(U[i],(V[j]+V[j+1])/2))street(W(U[i],V[j]),W(U[i],V[j+1]),sw);
    for(let j=0;j<V.length;j++)for(let i=0;i<U.length-1;i++)if(mine((U[i]+U[i+1])/2,V[j]))street(W(U[i],V[j]),W(U[i+1],V[j]),sw);
    for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++){const u0=U[i]+sw/2+4,u1=U[i+1]-sw/2-4,v0=V[j]+sw/2+4,v1=V[j+1]-sw/2-4;if(u1-u0<20||v1-v0<20)continue;
      const C=[[u0,v0],[u1,v0],[u0,v1],[u1,v1],[(u0+u1)/2,(v0+v1)/2]];if(!C.every(([u,v])=>mine(u,v)))continue;
      const [x,z]=W((u0+u1)/2,(v0+v1)/2),bw=u1-u0,bd=v1-v0,mr=Math.max(bw,bd)/2;
      if(C.some(([u,v])=>{const [px,pz]=W(u,v);return onAv(px,pz,4)||cliff(px,pz)||nearEX(px,pz,4)})||inShaft(x,z,mr))continue;
      const y0=gy(x,z),r=Math.hypot(x-cx,z-cz),dens=clamp(1-r/CITY,0,1),hf=(.55+ow2Noise(x/900,z/900)*.9)*(.6+dens*.7),p=pick(T.pal);nb++;
      if(D.t==='ind'){indus(x,z,bw,bd,D.a,p);continue}if(D.t==='hab'){hab(x,z,y0,bw,bd,D.a,p);continue}if(D.t==='park'){park(x,z,y0,bw,bd,D.a);continue}
      if(rnd()<.06){park(x,z,y0,bw,bd,D.a);continue}if(rnd()<.04){OW2.lots.push({id:OW2.lots.length,x,z,w:bw,d:bd,used:false});continue}
      // split the block into lots and put one building on each
      const L=[],sp=(a0,b0,a1,b1)=>{const w=a1-a0,d=b1-b0;if((w<T.lot[1]&&d<T.lot[1]&&rnd()<.6)||(w<T.lot[0]*2&&d<T.lot[0]*2)){L.push([a0,b0,a1,b1]);return}
        if(w>=d){const m=a0+w*rr(.35,.65);sp(a0,b0,m,b1);sp(m,b0,a1,b1)}else{const m=b0+d*rr(.35,.65);sp(a0,b0,a1,m);sp(a0,m,a1,b1)}};sp(u0,v0,u1,v1);
      for(const [a0,b0,a1,b1] of L){const g=T.gap*rr(.5,1),w=a1-a0-g,d=b1-b0-g;if(w<8||d<8)continue;const [lx,lz]=W((a0+a1)/2,(b0+b1)/2),
          H=Math.max(6,lerp(T.h[0],T.h[1],Math.pow(rnd(),1.6))*hf*(rnd()<.03?2:1)),pp=rnd()<.75?p:pick(T.pal);
        if(D.t==='core'&&w>45&&d>45&&H>140){const t=rnd();if(t<.35)deco(lx,lz,y0,w*.75,d*.75,H,D.a,pp);else if(t<.6)slab(lx,lz,y0,w,d*.45,H*.85,D.a,pp);else if(t<.78)twin(lx,lz,y0,w,d*.7,H*.9,D.a,pp);else stack(lx,lz,y0,w*.8,d*.8,H*.75,D.a,pp)}
        else if(D.t==='slab'&&H>70&&rnd()<.5)slab(lx,lz,y0,w,d*.5,H,D.a,pp);
        else bld(lx,lz,y0,w,d,H,D.a,pp,T.acc,D.t==='old'||D.t==='mid')}}});
  // ---- the frontier past the city: ruins, plants and masts on open ground ----
  for(let n=0;n<900;n++){const r=rr(CITY+300,OW2H*1.35),a=rnd()*2*PI,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(Math.abs(x-cx)>OW2H-150||Math.abs(z-cz)>OW2H-150||onAv(x,z,80)||inShaft(x,z,80)||nearEX(x,z,80))continue;
    const u=rnd();if(u<.5)ruin(x,z,0,rr(60,160));else if(u<.68)factory(x,z,0,rr(60,140),rr(40,90),rnd()*PI,pick([6,0]));else if(u<.8)reactor(x,z,0,rr(40,80),pick([0,7]));else if(u<.9)mast(x,z,0,rr(80,200));else OW2.lots.push({id:OW2.lots.length,x,z,w:150,d:150,used:false})}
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
