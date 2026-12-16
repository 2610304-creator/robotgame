// ---------- open world 2: building assets ----------
// Buildings are a separate layer from the map (09d). They stand as exhibits in the showroom (map 1, SHP entries with ow2); the map
// keeps its parcels in OW2.lots (centre, size, yaw, base height, height range, kind, district) empty, and ow2PlaceBuildings can put
// one asset on each parcel by its kind. To replace or add an asset, set
// OW2B.assets[kind]=(lot,kit)=>{...} before the world is built; a parcel whose kind has no asset stays empty ('free' parcels are kept
// for later). Heights go in storeys of 12 m; parcels marked cap (under a deck or a bridge) never rise past hMax.
// Window bands, signs, pilasters, lamps and roof plant are fine detail, drawn only near the camera.
const OW2B={assets:{}};
function ow2PlaceBuildings(G){const K=ow2Kit(G,0x51ed270b),A=Object.assign(ow2Assets(K),OW2B.assets);let n=0;
  for(const L of OW2.lots){const f=A[L.kind];if(!f||L.used)continue;f(L,K);L.used=true;n++}OW2.stat.placed=n;OW2.stat.bld=K.flush()}
function ow2Assets(K){const {box,prism,ogon,beam,rnd,rr,pick}=K;let fv=null;const fine=f=>{const o=K.lod;K.lod=1;f();K.lod=o};
  // palette and accent per district
  const ZP={core:{pal:[5,0,0,7],acc:4},mid:{pal:[0,7,5,6],acc:2},old:{pal:[6,7,6,0],acc:10},slab:{pal:[7,0,5],acc:1},ind:{pal:[6,0],acc:3},hab:{pal:[7,5],acc:4},park:{pal:[7],acc:11},fr:{pal:[0,6,0,7],acc:2}};
  const Z=L=>ZP[L.zone]||ZP.mid,wm=()=>pick([9,9,9,1,2,10]);
  const hOf=L=>{let H=lerp(L.hMin,L.hMax,Math.pow(rnd(),1.6));if(!L.cap&&rnd()<.03)H*=2;H=Math.max(12,Math.round(H/12)*12);return L.cap?Math.min(H,L.hMax-4):H};
  // lit window bands on a few storeys
  const W8=(x,z,y0,y1,w,d,yaw,m)=>fine(()=>{const c=Math.cos(yaw),s=Math.sin(yaw),ns=Math.floor((y1-y0)/12);
    for(let n=0;n<Math.min(3,ns-1);n++){if(rnd()<.25)continue;const y=y0+12*(1+Math.floor(rnd()*(ns-1)))+4;
      for(const e of[-1,1])box(m,x+e*(d/2+.25)*s,y,y+1.6,z+e*(d/2+.25)*c,w*.8,.4,1,yaw);if(rnd()<.5)for(const e of[-1,1])box(m,x+e*(w/2+.25)*c,y,y+1.6,z-e*(w/2+.25)*s,.4,d*.8,1,yaw)}});
  const deco=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const ph=Math.min(H*.12,rr(8,20));prism(p,x,y0,y0+ph,z,w*1.3,d*1.3,.6,yaw);prism(4,x,y0+ph-1.2,y0+ph,z,w*1.32,d*1.32,1,yaw);
    const n=H>320?4:H>150?3:2,fr=[[1],[.62,.38],[.5,.3,.2],[.44,.26,.18,.12]][n-1],m=wm();let y=y0+ph;
    for(let k=0;k<n;k++){const h=(H-ph)*fr[k];prism(p,x,y,y+h,z,w,d,rr(.6,.9),yaw);prism(4,x,y+h-1.6,y+h,z,w+1.2,d+1.2,1,yaw);W8(x,z,y,y+h,w*.9,d*.9,yaw,m);
      if(k===0&&H>110)fine(()=>{for(const e of[-1,1])for(let q=-2;q<=2;q++){const [px,pz]=P(q*w*.18,e*(d/2+.6));box(0,px,y,y+h-2,pz,2,1.2,.5,yaw)}});
      y+=h;w*=.74;d*=.74}
    if(H>200){for(const e of[-1,1])for(const u of[-w*.3,0,w*.3]){const [px,pz]=P(u,e*d*.42);box(4,px,y,y+w*.9,pz,w*.16,1.4,1,yaw,-e*.32)}box(0,x,y,y+H*.16,z,2.2,2.2,.6,yaw);box(3,x,y+H*.16,y+H*.16+2,z,1.4,1.4,1,yaw)}
    else{prism(p,x,y,y+8,z,w*.6,d*.6,.7,yaw);box(0,x,y+8,y+20,z,1,1,.6,yaw)}};
  const slab=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],fm=pick([4,4,1,2,3]);
    box(p,x,y0,y0+H,z,w,d,rr(.6,.9),yaw);W8(x,z,y0,y0+H,w,d,yaw,wm());const n=Math.max(1,Math.floor(w/14));
    fine(()=>{for(let q=0;q<=n;q++)for(const e of[-1,1]){const [px,pz]=P(-w/2+q*w/n,e*(d/2+.8));box(q%3?0:fm,px,y0+4,y0+H*rr(.75,1),pz,q%3?1.4:.8,1.6,.55,yaw)}});
    box(p,x,y0+H,y0+H+rr(6,18),z,w*.55,d*.7,.6,yaw);if(rnd()<.6)box(0,x,y0+H,y0+H+rr(20,50),z,1.2,1.2,.6,yaw)};
  const twin=(x,z,y0,w,d,H,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),tw=w*.36,o=w/2-tw/2;for(const e of[-1,1])deco(x+e*o*c,z-e*o*s,y0,tw,d*.8,H*(e<0?1:rr(.75,.95)),yaw,p);
    for(const f of[.35,.6])if(H*f>40){const yb=y0+H*f;box(p,x,yb,yb+7,z,w-2*tw+4,10,.6,yaw);box(1,x,yb+2,yb+3.5,z,w-2*tw+4,10.4,1,yaw)}};
  const stack=(x,z,y0,w,d,H,yaw,p)=>{let y=y0;const n=Math.max(3,Math.floor(H/rr(18,30))),m=wm();for(let k=0;k<n;k++){const h=H/n,ww=w*rr(.75,1),dd=d*rr(.75,1),ya=yaw+(k%2?PI/8:0)+rr(-.1,.1);
      box(k%3===2?4:p,x,y,y+h-1.5,z,ww,dd,rr(.6,.9),ya);box(0,x,y+h-1.5,y+h,z,ww*.7,dd*.7,.5,ya);if(rnd()<.6)W8(x,z,y,y+h-1.5,ww,dd,ya,m);y+=h}box(3,x,y,y+2,z,3,3,1,yaw)};
  const factory=(x,z,y0,w,d,yaw,p)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],h=rr(14,28);box(p,x,y0,y0+h,z,w,d,rr(.55,.8),yaw);
    for(let v=-d/2+8;v<d/2-4;v+=14){const [px,pz]=P(0,v);box(0,px,y0+h,y0+h+7,pz,w,8,.55,yaw,.6);fine(()=>box(9,px,y0+h+.5,y0+h+5,pz+4.2*c,w*.9,.4,1,yaw,.6))}
    const nc=1+Math.floor(rnd()*3);for(let k=0;k<nc;k++){const [px,pz]=P(-w/2+w*(k+.5)/nc,d/2+12),ch=rr(40,95),dm=rr(7,12);ogon(0,px,y0,y0+ch,pz,dm,.5);ogon(3,px,y0+ch-8,y0+ch-6,pz,dm+.6,1);ogon(4,px,y0+ch-1,y0+ch,pz,dm+.8,1);
      const [qx,qz]=P(-w/2+w*(k+.5)/nc,d/2-4);beam(0,[px,y0+10,pz],[qx,y0+10,qz],2.4)}
    if(rnd()<.6)for(let k=0;k<3;k++){const [px,pz]=P(w/2+18,-d/3+k*d/3);ogon(7,px,y0,y0+rr(10,20),pz,rr(12,18),.7)}};
  const reactor=(x,z,y0,w,p)=>{let y=y0,r=w;for(let k=0;k<3;k++){const h=rr(8,16);ogon(k%2?4:p,x,y,y+h,z,r,.7);ogon(1,x,y+h-2,y+h-1,z,r+.6,1);y+=h;r*=.72}ogon(1,x,y,y+30,z,6,1);ogon(4,x,y+30,y+32,z,10,1);
    for(const e of[-1,1]){const tx=x+e*w*.75;let yy=y0;[[w*.42,18],[w*.34,22],[w*.38,8]].forEach(([d,h])=>{ogon(7,tx,yy,yy+h,z,d,.75);yy+=h});ogon(2,tx,yy-1,yy,z,w*.4,1)}};
  const mast=(x,z,y0,H)=>{const a=10;for(const [sx,sz] of[[-1,-1],[1,-1],[-1,1],[1,1]])beam(0,[x+sx*a,y0,z+sz*a],[x+sx*1.5,y0+H,z+sz*1.5],1.2);
    fine(()=>{for(let y=20;y<H-10;y+=22){const f=a*(1-y/H)+1.5*(y/H);box(0,x,y0+y,y0+y+1,z,2*f+1,1,.6);box(0,x,y0+y,y0+y+1,z,1,2*f+1,.6)}});box(3,x,y0+H,y0+H+3,z,2,2,1);box(0,x,y0+H,y0+H+25,z,.8,.8,.6)};
  const ziggurat=(x,z,y0,w,p,bare)=>{let y=y0;for(let k=0;k<5;k++){const h=rr(6,12);prism(k===4?4:p,x,y,y+h,z,w,w,.7);fine(()=>box(2,x,y+h-1,y+h-.4,z,w+.6,w+.6,1));y+=h;w*=.78}if(!bare)box(1,x,y,y+14,z,4,4,1);return y};
  const ruin=(x,z,y0,w)=>{for(let k=0;k<3+Math.floor(rnd()*4);k++){const px=x+rr(-w/2,w/2),pz=z+rr(-w/2,w/2),h=rr(10,90);box(pick([0,6,0,5]),px,y0-5,y0+h,pz,rr(12,40),rr(10,30),rr(.35,.6),rnd()*PI,rr(-.25,.25))}
    fine(()=>{for(let k=0;k<8;k++)box(0,x+rr(-w/2,w/2),y0,y0+rr(2,6),z+rr(-w/2,w/2),rr(4,14),rr(4,14),.4,rnd()*PI,rr(-.4,.4));if(rnd()<.4)box(2,x,y0+1,y0+3,z,2,2,1)})};
  // roofs: helipad, garden, tank, plant, mast or crown; a capped parcel only gets the flat ones
  const roof=(x,z,y,w,d,yaw,acc,cap)=>fine(()=>{const u=rnd()*(cap?.32:1),m=Math.min(w,d);
    if(u<.16){ogon(0,x,y,y+.6,z,m*.7,.5);ogon(2,x,y+.6,y+.8,z,m*.5,1);ogon(0,x,y+.6,y+.9,z,m*.4,.5)}
    else if(u<.32){for(let k=0;k<3;k++)box(11,x+rr(-w/4,w/4),y,y+rr(.5,1.6),z+rr(-d/4,d/4),rr(3,w/3),rr(3,d/3),1,yaw)}
    else if(u<.48)ogon(7,x+rr(-w/5,w/5),y,y+rr(5,11),z+rr(-d/5,d/5),rr(4,Math.max(5,m*.35)),.7);
    else if(u<.64)for(let k=0;k<3;k++)box(0,x+rr(-w/3,w/3),y,y+rr(2,5),z+rr(-d/3,d/3),rr(3,7),rr(3,7),.5,yaw);
    else if(u<.74){box(0,x,y,y+rr(14,40),z,.8,.8,.6);box(3,x,y,y+1.5,z,3,3,1)}
    else if(u<.86)prism(acc,x,y,y+rr(3,9),z,w*.55,d*.55,1,yaw)});
  // generic parcel building: setback tiers, chamfered tower, stepped terrace or block
  const bld=(x,z,y0,w,d,H,yaw,p,acc,neon,cap)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],t=fv??rnd();
    if(H>55&&t<.3){let y=y0,ww=w,dd=d;const n=2+Math.floor(rnd()*2);for(let k=0;k<n;k++){const h=H*(k===0?.55:.45/(n-1));box(p,x,y,y+h,z,ww,dd,rr(.6,.9),yaw);box(acc,x,y+h-1.4,y+h-.4,z,ww+.8,dd+.8,1,yaw);if(k===0)W8(x,z,y,y+h,ww,dd,yaw,wm());y+=h;ww*=rr(.6,.8);dd*=rr(.6,.8)}roof(x,z,y,ww,dd,yaw,acc,cap)}
    else if(H>45&&t<.48){prism(p,x,y0,y0+H,z,w,d,rr(.6,.9),yaw);prism(acc,x,y0+H-1.6,y0+H-.4,z,w+.8,d+.8,1,yaw);W8(x,z,y0,y0+H,w*.9,d*.9,yaw,wm());roof(x,z,y0+H,w*.7,d*.7,yaw,acc,cap)}
    else if(t<.64&&d>24){const n=3+Math.floor(rnd()*3);for(let k=0;k<n;k++){const [px,pz]=P(0,-d/2+(k+.5)*d/n),h=Math.max(12,H*(1-.75*k/n));box(p,px,y0,y0+h,pz,w,d/n,rr(.6,.9),yaw);fine(()=>box(k%2?12:0,px,y0+h,y0+h+.6,pz,w*.9,d/n*.8,.6,yaw))}}
    else{box(p,x,y0,y0+H,z,w,d,rr(.55,.9),yaw);if(rnd()<.5)box(0,x,y0+H,y0+H+1.2,z,w+.6,d+.6,.5,yaw);W8(x,z,y0,y0+H,w,d,yaw,wm());roof(x,z,y0+H+1.2,w,d,yaw,acc,cap)}
    if(neon&&rnd()<.55)fine(()=>{const e=rnd()<.5?-1:1,[px,pz]=P(rr(-w/4,w/4),e*(d/2+.5)),hy=y0+rr(5,Math.max(6,Math.min(H-8,24)));box(pick([10,1,3,2,11]),px,hy,hy+rr(3,7),pz,rr(4,Math.max(5,w*.6)),.4,1,yaw)})};
  const park=(x,z,y0,w,d,yaw,hm)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];box(0,x,y0,y0+.6,z,w,d,.35,yaw);
    const nb=2+Math.floor(rnd()*4);for(let k=0;k<nb;k++){const bw=rr(w*.15,w*.4),bd=rr(d*.15,d*.4),[px,pz]=P(rr(-w/2+bw/2,w/2-bw/2),rr(-d/2+bd/2,d/2-bd/2));box(12,px,y0+.6,y0+1.4,pz,bw,bd,1,yaw);box(4,px,y0+.6,y0+1.6,pz,bw+1,bd+1,1,yaw);
      fine(()=>{for(let q=0;q<Math.floor(bw*bd/300);q++){const h=rr(3,9);box(rnd()<.85?11:1,px+rr(-bw/2+2,bw/2-2),y0+1.4,y0+1.4+h,pz+rr(-bd/2+2,bd/2-2),h*.35,h*.35,1,rnd()*PI,rr(-.3,.3))}})}
    if(rnd()<.6){const [qx,qz]=P(rr(-w/4,w/4),rr(-d/4,d/4)),pw=rr(w*.15,w*.3);ogon(4,qx,y0+.6,y0+1.4,qz,pw+2,1);ogon(1,qx,y0+.6,y0+1.2,qz,pw,1)}
    if(hm>80&&rnd()<.5){const [px,pz]=P(rr(-w/4,w/4),rr(-d/4,d/4));ziggurat(px,pz,y0+.6,Math.min(w,d)*.22,7)}
    else{const [px,pz]=P(rr(-w/3,w/3),rr(-d/3,d/3)),h=Math.min(rr(16,40),hm-6);prism(0,px,y0+.6,y0+h,pz,4,4,.7,yaw);prism(4,px,y0+h,y0+h+3,pz,2,2,1,yaw)}};
  // terraced habitat mountain: storeys stepping in, garden edges, a tower on top
  const hab=(x,z,y0,w,d,yaw,p,hm)=>{const c=Math.cos(yaw),s=Math.sin(yaw),n=4+Math.floor(rnd()*5),one=rnd()<.4;let y=y0,ww=w,dd=d,lw=w,ld=d,lo=0;
    for(let k=0;k<n;k++){const sx=one?0:rr(10,18),sz=rr(10,18),oz=one?(d-dd)/2:0;if(y+12>y0+hm-4)break;
      box(p,x+oz*s,y,y+12,z+oz*c,ww,dd,rr(.6,.85),yaw);fine(()=>box(11,x+oz*s,y+12,y+12.6,z+oz*c,ww-2,dd-2,1,yaw));W8(x+oz*s,z+oz*c,y,y+12,ww,dd,yaw,wm());
      lw=ww;ld=dd;lo=oz;y+=12;ww-=2*sx;dd-=2*sz;if(ww<30||dd<30)break}
    const rest=y0+hm-y-6;if(rest>30&&y>y0)stack(x+lo*s,z+lo*c,y,Math.max(16,lw*.4),Math.max(16,ld*.4),Math.min(rest,rr(30,90)),yaw,p)};
  const indus=(x,z,w,d,yaw,p,cap,hm,iv)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c],v=iv??(cap?1:Math.floor(rnd()*4));
    if(v===0){{const [px,pz]=P(-w*.18,0);factory(px,pz,0,w*.5,d*.6,yaw,p)}
      for(let i=0;i<2;i++)for(let j=0;j<3;j++){const [px,pz]=P(w*.25+i*w*.12,-d*.3+j*d*.3);ogon(rnd()<.5?7:0,px,0,rr(12,26),pz,Math.min(w*.1,d*.2),.7)}
      const [ax,az]=P(-w/2+10,d/2-10),[bx,bz]=P(w/2-10,d/2-10);fine(()=>{for(let t=0;t<=1;t+=.1)box(0,lerp(ax,bx,t),0,9,lerp(az,bz,t),1.2,1.2,.55)});beam(0,[ax,9,az],[bx,9,bz],3);beam(6,[ax,11,az],[bx,11,bz],1.6)}
    else if(v===1){// tank farm: big tanks in rows, catwalks between their tops, a pump house
      const nx=Math.max(2,Math.floor(w/70)),nz=Math.max(2,Math.floor(d/70)),r=Math.min(w/nx,d/nz)*.36,h=Math.min(rr(18,34),hm-6);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const [px,pz]=P(-w/2+(i+.5)*w/nx,-d/2+(j+.5)*d/nz);ogon(rnd()<.6?7:6,px,0,h,pz,2*r,rr(.6,.85));ogon(0,px,h,h+2,pz,2*r*.7,.5);ogon(2,px,h*.6,h*.6+.8,pz,2*r+.4,1);
        if(i<nx-1){const [qx,qz]=P(-w/2+(i+1.5)*w/nx,-d/2+(j+.5)*d/nz);fine(()=>beam(0,[px,h+1,pz],[qx,h+1,qz],2))}}
      const [hx,hz]=P(w/2-16,d/2-14);box(p,hx,0,10,hz,24,18,.7,yaw)}
    else if(v===2){// rail yard: parallel tracks, container stacks, a gantry crane over them
      fine(()=>{for(let k=0;k<5;k++){const u=-w/2+18+k*(w-36)/4,[ax,az]=P(u,-d/2+6),[bx,bz]=P(u,d/2-6);for(const e of[-1.5,1.5]){const ox=c*e,oz=-s*e;beam(0,[ax+ox,.6,az+oz],[bx+ox,.6,bz+oz],.5)}}});
      for(let k=0;k<Math.floor(w*d/1500);k++){const [px,pz]=P(rr(-w/2+10,w/2-10),rr(-d/2+10,d/2-10)),n=1+Math.floor(rnd()*3),cm=pick([6,5,7,0]);for(let q=0;q<n;q++)box(cm,px,q*6,q*6+5.8,pz,6,14,rr(.6,.9),yaw)}
      const gu=rr(-w/4,w/4),[g1x,g1z]=P(gu,-d/2+8),[g2x,g2z]=P(gu,d/2-8);for(const [gx,gz] of[[g1x,g1z],[g2x,g2z]])for(const e of[-1,1])box(2,gx+c*e*(w/2-6),0,32,gz-s*e*(w/2-6),2.4,2.4,1,yaw);
      const [mx,mz]=P(gu,0);box(6,g1x,30,34,g1z,w-8,4,.8,yaw);box(6,g2x,30,34,g2z,w-8,4,.8,yaw);box(0,mx,26,30,mz,8,d-14,.6,yaw)}
    else{// power plant: reactor, a pair of chimneys, a mast
      reactor(x,z,0,Math.min(w,d)*.32,pick([0,7]));for(const e of[-1,1]){const [px,pz]=P(e*w*.38,d*.35);ogon(0,px,0,rr(60,110),pz,9,.55);ogon(3,px,rr(50,58),rr(59,60),pz,9.6,1)}
      const [qx,qz]=P(-w*.4,-d*.4);mast(qx,qz,0,rr(80,170))}};
  return {
    tower(L){const z=Z(L),p=pick(z.pal),H=hOf(L),t=L.v??rnd(),{x,z:lz,w,d,yaw,base:y0}=L;if(L.cap||H<=140)return bld(x,lz,y0,w,d,H,yaw,p,z.acc,false,L.cap);
      if(t<.35)deco(x,lz,y0,w*.75,d*.75,H,yaw,p);else if(t<.6)slab(x,lz,y0,w,d*.45,H*.85,yaw,p);else if(t<.78)twin(x,lz,y0,w,d*.7,H*.9,yaw,p);else stack(x,lz,y0,w*.8,d*.8,H*.75,yaw,p)},
    slab(L){const z=Z(L),p=pick(z.pal),H=hOf(L);if(!L.cap&&H>70&&rnd()<.5)slab(L.x,L.z,L.base,L.w,L.d*.5,H,L.yaw,p);else bld(L.x,L.z,L.base,L.w,L.d,H,L.yaw,p,z.acc,false,L.cap)},
    bld(L){const z=Z(L);fv=L.v??null;bld(L.x,L.z,L.base,L.w,L.d,hOf(L),L.yaw,pick(z.pal),z.acc,L.zone==='old'||L.zone==='mid',L.cap);fv=null},
    // the lower city under a deck: low blocks with signs, and support blocks that rise to the deck's underside
    under(L){const {x,z,w,d,yaw,hMax}=L,p=pick([0,5,6,7]);if(rnd()<.35){box(p,x,0,hMax,z,w,d,rr(.4,.65),yaw);W8(x,z,0,hMax,w,d,yaw,pick([1,1,2,9,10]))}
      else bld(x,z,0,w,d,Math.max(12,Math.min(hMax-12,12*Math.ceil(rr(1,4)))),yaw,p,Z(L).acc,true,true)},
    ind(L){indus(L.x,L.z,L.w,L.d,L.yaw,pick(ZP.ind.pal),L.cap,L.hMax,L.v)},
    hab(L){hab(L.x,L.z,L.base,L.w,L.d,L.yaw,pick(ZP.hab.pal),L.cap?L.hMax:Math.max(L.hMax,150))},
    park(L){park(L.x,L.z,L.base,L.w,L.d,L.yaw,L.cap?L.hMax:120)},
    ruin(L){ruin(L.x,L.z,0,L.w)},plant(L){factory(L.x,L.z,0,L.w,L.d,L.yaw,pick([6,0]))},reactor(L){reactor(L.x,L.z,0,L.w,pick([0,7]))},mast(L){mast(L.x,L.z,0,L.hMax)},
    // landmarks
    arena(L){const {x,z,r:R0}=L,P=(a,r)=>[x+Math.sin(a)*r,z+Math.cos(a)*r];
      for(let k=0;k<9;k++){const r=R0+k*13,h=8+k*7;for(let i=1;i<8;i++){const a=i*PI/4,[px,pz]=P(a,r+6.5);box(k%2?5:0,px,0,h,pz,2*(r+6.5)*Math.tan(PI/8)+1,13,.7,a)}}
      fine(()=>{for(let i=1;i<8;i++){const a=i*PI/4,[px,pz]=P(a,R0+117.5);box(2,px,56,57.2,pz,2*(R0+117)*Math.tan(PI/8),1,1,a)}});ogon(7,x,0,1,z,2*R0,.6);ogon(1,x,1,1.2,z,2*R0-30,1)},
    gate(L){const {x:px,z:pz,yaw:a}=L,ux=Math.sin(a),uz=Math.cos(a);
      for(const e of[-1,1]){prism(0,px+uz*e*78,0,170,pz-ux*e*78,22,22,.7,a);prism(4,px+uz*e*78,168,172,pz-ux*e*78,26,26,1,a);fine(()=>box(2,px+uz*e*66.7,20,150,pz-ux*e*66.7,.6,2,1,a))}
      box(5,px,160,185,pz,180,18,.75,a);box(4,px,185,188,pz,184,20,1,a);box(1,px,158,160,pz,150,8,1,a)},
    tether(L){const {x,z}=L,y1=ziggurat(x,z,0,300,0,true);let y=y1;for(;y<1500;y+=120){prism(Math.round((y-y1)/120)%2?5:0,x,y,y+120,z,22,22,.7);prism(4,x,y+116,y+120,z,40,40,1);fine(()=>box(1,x,y+40,y+80,z-11.3,1,.6,1))}box(3,x,y,y+10,z,6,6,1)},
    spire(L){const {x,z,base}=L;let y=base;
      [[90,30],[70,60],[54,90],[40,80],[28,70],[18,50]].forEach(([w,h],k)=>{prism(k%2?5:0,x,y,y+h,z,w,w,.75);prism(4,x,y+h-2,y+h,z,w+1.5,w+1.5,1);
        if(k<4)fine(()=>{for(let q=0;q<4;q++){const a=q*PI/2;box(1,x+Math.sin(a)*(w/2+.3),y+4,y+h-4,z+Math.cos(a)*(w/2+.3),q%2?.6:w*.08,q%2?w*.08:.6,1)}});y+=h});
      for(const e of[-1,1])for(const f of[0,1])box(4,f?x+e*7:x,y,y+30,f?z:z+e*7,f?1.4:8,f?8:1.4,1);box(0,x,y,y+90,z,3,3,.7);box(3,x,y+90,y+93,z,2,2,1)},
    obelisk(L){const {x,z,base:T}=L;prism(0,x,T,T+12,z,30,30,.6);prism(5,x,T+12,T+110,z,14,14,.7);prism(4,x,T+108,T+112,z,16,16,1);box(0,x,T+112,T+150,z,4,4,.7,PI/4);fine(()=>box(1,x,T+20,T+100,z-7.2,.6,1.6,1))}}}
