// ---------- per-chunk content ----------
const tMatTer=wStd({vertexColors:true,roughness:1});
function terrCol(x,z,h){const n=vnoise(x*.05,z*.05),dc=x-coastX(z),wet=dc>-150||lakeH(x,z)<0||(z>RZ0-30&&z<RZ1+30&&x>RXB-200);
  if(h<-.6)return[.55+n*.06,.5+n*.05,.38];if(wet&&h<2.2)return[.78+n*.05,.72+n*.05,.55];
  const rock=clamp((h-70)/50,0,1)*.75+n*.15;const g=[.27+n*.08,.42+n*.08,.2+n*.04],r=[.47,.45,.41];return[g[0]+(r[0]-g[0])*rock,g[1]+(r[1]-g[1])*rock,g[2]+(r[2]-g[2])*rock]}
// a terrain mesh over a rectangle on the global grid (plus the rectangle's own edges); cells fail `keep` -> flat grass instead
function terrPatch(x0,x1,z0,z1,hf,keep,grass){const xs=[x0],zs=[z0];for(let x=Math.ceil((x0+HALF)/TG)*TG-HALF;x<x1-.01;x+=TG)if(x>x0+.01)xs.push(x);xs.push(x1);
  for(let z=Math.ceil((z0+HALF)/TG)*TG-HALF;z<z1-.01;z+=TG)if(z>z0+.01)zs.push(z);zs.push(z1);
  const nx=xs.length,H=[];for(const z of zs)for(const x of xs)H.push(hf(x,z));
  const pos=[],col=[],idx=[],vid=new Map(),V=(a,c)=>{const k=c*nx+a;let v=vid.get(k);if(v===undefined){v=pos.length/3;vid.set(k,v);const x=xs[a],z=zs[c],h=H[k];pos.push(x,h,z);col.push(...terrCol(x,z,h))}return v};
  for(let c=0;c<zs.length-1;c++){let run=null;for(let a=0;a<nx-1;a++){const k=keep(xs[a],xs[a+1],zs[c],zs[c+1],H[c*nx+a],H[c*nx+a+1],H[(c+1)*nx+a],H[(c+1)*nx+a+1]);
    if(k===1){const v0=V(a,c),v1=V(a+1,c),v2=V(a,c+1),v3=V(a+1,c+1);idx.push(v0,v2,v1,v1,v2,v3)}
    if(k===0&&grass){if(!run)run=[xs[a],xs[a+1]];else run[1]=xs[a+1]}else if(run){gbRect('grass',run[0],zs[c],run[1],zs[c+1],-.04,1/6);run=null}}
    if(run)gbRect('grass',run[0],zs[c],run[1],zs[c+1],-.04,1/6)}
  if(!idx.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
  if(g.computeVertexNormals)g.computeVertexNormals();if(g.computeBoundingSphere)g.computeBoundingSphere();const m=new THREE.Mesh(g,tMatTer);m.receiveShadow=true;m.castShadow=true;emitMesh(m,(x0+x1)/2,(z0+z1)/2)}
const inRiv=(x0,x1,z0,z1)=>x0<RXB&&z1>RZ0+4.001&&z0<RZ1-4.001;
function chunkGround(C){let any=false,water=false,frac=0;
  for(let a=0;a<=32;a++)for(let b=0;b<=32;b++){const x=C.x0+a*8,z=C.z0+b*8,h=groundRaw(x,z);if(Math.abs(h)>.001)any=true;if(h>.5)frac++;if(h<-.92&&!(x<RXB&&z>RZ0+4&&z<RZ1-4))water=true}
  // keep: 1 = terrain cell, 0 = flat grass, -1 = nothing (river channel / tunnel cut)
  const keepN=(x0,x1,z0,z1,a,b,c,d)=>inRiv(x0,x1,z0,z1)?-1:(Math.abs(a)>.001||Math.abs(b)>.001||Math.abs(c)>.001||Math.abs(d)>.001?1:0);
  if(!any){if(inRiv(C.x0,C.x1,C.z0,C.z1))terrPatch(C.x0,C.x1,C.z0,C.z1,()=>0,keepN,true);else gbRect('grass',C.x0,C.z0,C.x1,C.z1,-.04,1/6);return}
  const T=TUNS.find(T=>{const lo=T.c-TUNW,hi=T.c+TUNW;return T.ax==='z'?hi>C.x0&&lo<C.x1&&T.a1>C.z0&&T.a0<C.z1:hi>C.z0&&lo<C.z1&&T.a1>C.x0&&T.a0<C.x1});
  if(!T)terrPatch(C.x0,C.x1,C.z0,C.z1,groundRaw,keepN,true);
  else{const lo=T.c-TUNW,hi=T.c+TUNW,roof=(x,z)=>Math.max(TUNH,groundRaw(x,z)),al=(x,z)=>T.ax==='z'?z:x;
    const keepC=(x0,x1,z0,z1,a,b,c,d)=>{const m0=T.ax==='z'?z0:x0,m1=T.ax==='z'?z1:x1;if(m1>T.p0+.01&&m0<T.p1-.01)return 1;if(m1>T.a0+.01&&m0<T.a1-.01)return -1;return keepN(x0,x1,z0,z1,a,b,c,d)};
    const hfC=(x,z)=>{const m=al(x,z);return m>=T.p0-.01&&m<=T.p1+.01?roof(x,z):groundRaw(x,z)};
    if(T.ax==='z'){if(lo>C.x0)terrPatch(C.x0,Math.min(lo,C.x1),C.z0,C.z1,groundRaw,keepN,true);if(hi<C.x1)terrPatch(Math.max(hi,C.x0),C.x1,C.z0,C.z1,groundRaw,keepN,true);
      const zz=[C.z0,C.z1];for(const v of[T.p0,T.p1,T.a0,T.a1])if(v>C.z0&&v<C.z1)zz.push(v);zz.sort((a,b)=>a-b);for(let k=0;k<zz.length-1;k++)terrPatch(Math.max(lo,C.x0),Math.min(hi,C.x1),zz[k],zz[k+1],hfC,keepC,true)}
    else{if(lo>C.z0)terrPatch(C.x0,C.x1,C.z0,Math.min(lo,C.z1),groundRaw,keepN,true);if(hi<C.z1)terrPatch(C.x0,C.x1,Math.max(hi,C.z0),C.z1,groundRaw,keepN,true);
      const xx=[C.x0,C.x1];for(const v of[T.p0,T.p1,T.a0,T.a1])if(v>C.x0&&v<C.x1)xx.push(v);xx.sort((a,b)=>a-b);for(let k=0;k<xx.length-1;k++)terrPatch(xx[k],xx[k+1],Math.max(lo,C.z0),Math.min(hi,C.z1),hfC,keepC,true)}}
  // sea / lake water (the river channel has its own water)
  if(water){if(inRiv(C.x0,C.x1,C.z0,C.z1)){const xr=Math.min(C.x1,RXB);if(C.z0<RZ0+4)gbRect('water',C.x0,C.z0,C.x1,RZ0+4,WL,1/40);if(C.z1>RZ1-4)gbRect('water',C.x0,RZ1-4,C.x1,C.z1,WL,1/40);
      if(xr<C.x1)gbRect('water',xr,Math.max(C.z0,RZ0+4),C.x1,Math.min(C.z1,RZ1-4),WL,1/40)}else gbRect('water',C.x0,C.z0,C.x1,C.z1,WL,1/40)}
  // forests on every slope
  const n=Math.round(380*frac/1089);for(let k=0;k<n;k++){const x=C.x0+rnd()*CS,z=C.z0+rnd()*CS,s=.75+rnd()*.55,p=rnd(),h=groundRaw(x,z);
    if(h<.6)continue;const t=tunAt(x,z)||tunAt(x+6,z)||tunAt(x-6,z)||tunAt(x,z+6)||tunAt(x,z-6);if(t)continue;if(padAt(x,z))continue;
    if(p<(h>60?.8:.45))pine(x,z,h-.3,s);else tree(x,z,h-.3,s,true)}}
function chunkRiver(C){if(C.z1<=RZ0||C.z0>=RZ1)return;const xa=Math.max(C.x0,-HALF),xb=Math.min(C.x1,RXB);if(xb<=xa)return;
  const y=-.9,zt=RZ0+4+14*(.9/2.6),zb=RZ1-4-14*(.9/2.6),U=x=>x/6;
  gbQuad('grass',[xa,0,RZ0+4],[xa,y,zt],[xb,y,zt],[xb,0,RZ0+4],[U(xa),0],[U(xa),1],[U(xb),1],[U(xb),0],[0,1,1]);gbQuad('conc',[xa,y,zt],[xa,-2.6,RZ0+18],[xb,-2.6,RZ0+18],[xb,y,zt],[U(xa),0],[U(xa),1],[U(xb),1],[U(xb),0],[0,1,1]);
  gbQuad('grass',[xa,0,RZ1-4],[xb,0,RZ1-4],[xb,y,zb],[xa,y,zb],[U(xa),0],[U(xb),0],[U(xb),1],[U(xa),1],[0,1,-1]);gbQuad('conc',[xa,y,zb],[xb,y,zb],[xb,-2.6,RZ1-18],[xa,-2.6,RZ1-18],[U(xa),0],[U(xb),0],[U(xb),1],[U(xa),1],[0,1,-1]);
  gbRect('bed',xa,RZ0+18,xb,RZ1-18,-2.6,1/6);gbRect('pave',xa,RZ0,xb,RZ0+4,PAD,1/4);gbRect('pave',xa,RZ1-4,xb,RZ1,PAD,1/4);gbBox('conc',xa,-.05,RZ0,xb,PAD,RZ0+4,1/2,16);gbBox('conc',xa,-.05,RZ1-4,xb,PAD,RZ1,1/2,32);
  gbRect('water',xa,RZ0+4,xb,RZ1-4,WL,1/40);
  const gaps=[...BRIDGES].map(L=>[L.p-L.w/2-1,L.p+L.w/2+1]),inGap=x=>gaps.some(g=>x>g[0]&&x<g[1]);
  for(const zz of[RZ0+3.7,RZ1-3.7]){for(let x=Math.ceil((xa+HALF)/3)*3-HALF;x<xb;x+=3)if(!inGap(x))wI('metal',x,PAD+.55,zz,.08,1.1,.08,0x4a5058);
    for(let x=Math.floor((xa+HALF)/30)*30-HALF;x<xb;x+=30){let a=Math.max(x,xa),b=Math.min(x+30,xb);for(const g of gaps){if(g[0]<b&&g[1]>a){if(g[0]-a>b-g[1])b=g[0];else a=g[1]}}if(b-a<1)continue;
      wI('metal',(a+b)/2,PAD+1.1,zz,b-a,.08,.08,0x4a5058);colBox(a,zz-.15,b,zz+.15,1.2)}}
  for(let x=Math.ceil((xa-20+HALF)/40)*40-HALF+20;x<xb;x+=40){if(x<xa)continue;if(gaps.some(g=>x>g[0]-6&&x<g[1]+6))continue;tree(x,RZ0+1.6,PAD,.8)}
  for(let x=Math.ceil((xa+HALF)/40)*40-HALF;x<xb;x+=40){if(x<xa)continue;if(gaps.some(g=>x>g[0]-6&&x<g[1]+6))continue;tree(x,RZ1-1.6,PAD,.8)}}
function chunkRoads(C){const i0=Math.max(0,findIdx(XL,C.x0-60)),i1=Math.min(XL.length-1,findIdx(XL,C.x1+60)+1),j0=Math.max(0,findIdx(ZL,C.z0-60)),j1=Math.min(ZL.length-1,findIdx(ZL,C.z1+60)+1);
  const ov=s=>s&&s.x1>C.x0-1&&s.x0<C.x1+1&&s.z1>C.z0-1&&s.z0<C.z1+1;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=Math.min(j1,ZL.length-2);j++){const s=segX[i][j];if(!ov(s)||s.river)continue;gbRect('asph',s.x0,s.z0,s.x1,s.z1,0,1/8);markSeg(s,true,XL[i].p,[crossZ(j,i),crossZ(j+1,i)]);
    if(s.w===11)withSeed(hseed(i,j,77),()=>{for(let z=s.z0+10;z<s.z1-10;z+=6.2)for(const sd of[-1,1])if(rnd()<.36&&padAt(XL[i].p+sd*7.5,z))car(XL[i].p+sd*4.35,z,sd>0?0:PI)})}
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=Math.min(i1,XL.length-2);i++){const s=segZ[j][i];if(!ov(s))continue;gbRect('asph',s.x0,s.z0,s.x1,s.z1,0,1/8);markSeg(s,false,ZL[j].p,[crossX(i,j),crossX(i+1,j)]);
    if(s.w===11)withSeed(hseed(i,j,78),()=>{for(let x=s.x0+10;x<s.x1-10;x+=6.2)for(const sd of[-1,1])if(rnd()<.36&&padAt(x,ZL[j].p+sd*7.5))car(x,ZL[j].p+sd*4.35,sd>0?PI/2:-PI/2)})}
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const px=XL[i].p,pz=ZL[j].p;if(px<C.x0-40||px>C.x1+40||pz<C.z0-40||pz>C.z1+40)continue;
    const up=j>0&&segX[i][j-1],dn=j<ZL.length-1&&segX[i][j],lf=i>0&&segZ[j][i-1],rt=i<XL.length-1&&segZ[j][i];
    if((up?1:0)+(dn?1:0)+(lf?1:0)+(rt?1:0)<1)continue;const wx=(up||dn)?((up||dn).w):XL[i].w,wz=(lf||rt)?((lf||rt).w):ZL[j].w;gbRect('asph',px-wx/2,pz-wz/2,px+wx/2,pz+wz/2,0,1/8)}}
function blocksIn(C){const i0=findIdx(XL,C.x0-6),i1=findIdx(XL,C.x1+6),j0=findIdx(ZL,C.z0-6),j1=findIdx(ZL,C.z1+6),S=new Set(),out=[];
  for(let i=i0;i<=i1&&i<BG.length;i++)for(let j=j0;j<=j1&&j<BG[i].length;j++){const b=BG[i][j];if(!b||S.has(b))continue;S.add(b);if(b.x1>C.x0-6&&b.x0<C.x1+6&&b.z1>C.z0-6&&b.z0<C.z1+6)out.push(b)}if(ORGC)for(const b of orgLotsIn(C))out.push(b);return out}

// ---------- chunk meshes ----------
const MM={asph:[mAsph,0],asphO:[mAsphO,0],pave:[mPave,0],grass:[mGrass,0],grassO:[mGrassO,0],tileO:[mTileO,0],dirtO:[mDirtO,0],conc:[mConcW,1],bed:[mBed,0],water:[mWater,0],
  white:[mWhite,0],yel:[mYel,0],blue:[mBlu,0],sign:[mSignW,0],num:[mNumW,0],tunL:[mTunL,0],metal:[WM.metal,1],paddy:[mPaddy,0],crop:[mCrop,0]};
const NEARG={white:1,yel:1,blue:1,sign:1,num:1};
// plain-coloured road paint (white / yellow / blue) shares one vertex-coloured mesh per chunk
const MARKC={white:0xeeeeea,yel:0xe8b62a,blue:0x2f6fd0},mMark=offMat(wStd({vertexColors:true,roughness:.6}),-2,-4);

// ---------- far LOD: every chunk beyond the detail ring is one vertex-coloured mesh (one draw call) ----------
const mLod=wStd({vertexColors:true,roughness:.93});
const LODC=(()=>{const lin=v=>((v/255+.055)/1.055)**2.4,hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],hl=h=>hx(h).map(v=>lin(v*255));
  // average colour of a canvas texture (sRGB texels -> linear, like the shader sees them); falls back when pixels can't be read
  const avg=(t,f)=>{try{const c=t.image,x=c.getContext('2d'),w=Math.min(c.width,256),h=Math.min(c.height,256),d=x.getImageData(0,0,w,h).data;let r=0,g=0,b=0,n=0;
    for(let i=0;i<d.length;i+=12){r+=lin(d[i]);g+=lin(d[i+1]);b+=lin(d[i+2]);n++}if(n>50&&isFinite(r+g+b))return[r/n,g/n,b/n]}catch(e){}return hl(f)};
  const asph=avg(tAsph,0x4a4c50),pave=avg(tPave,0xb0aaa2),grass=avg(tGrass,0x5b8a3a),tile=avg(tTile,0xd8d0c4),dirt=avg(tDirt,0xb59b72),conc=avg(tConc,0xb7b4ad);
  return{asph,asphO:asph,pave,grass,grassO:grass,tileO:tile,dirtO:dirt,conc,bed:hx(0x5d5848),water:hx(0x3f7690).map(v=>v*.92),metal:[.5,.52,.55],paddy:avg(tPaddy,0x6a9a46),crop:avg(tCrop,0x8a6a4c)}})();
// low-poly stand-ins for the instanced shapes (no bottoms); facade kinds blend their window colour in on the sides
const LODT=(()=>{const mk=(V,F)=>{const c=[0,0,0];for(const v of V){c[0]+=v[0]/V.length;c[1]+=v[1]/V.length;c[2]+=v[2]/V.length}const T=[];
    for(const f of F)for(let k=1;k<f.length-1;k++){let a=V[f[0]],b=V[f[k]],d=V[f[k+1]];const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],
      nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,mx=(a[0]+b[0]+d[0])/3-c[0],my=(a[1]+b[1]+d[1])/3-c[1],mz=(a[2]+b[2]+d[2])/3-c[2];if(nx*mx+ny*my+nz*mz<0){const t=b;b=d;d=t}T.push(a,b,d)}return T};
  const box=mk([[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7]]);
  const prism=n=>{const V=[];for(let k=0;k<n;k++){const a=k/n*PI*2;V.push([Math.cos(a)*.5,-.5,Math.sin(a)*.5],[Math.cos(a)*.5,.5,Math.sin(a)*.5])}const F=[];
    for(let k=0;k<n;k++){const k2=(k+1)%n;F.push([k*2,k2*2,k2*2+1,k*2+1])}F.push([...Array(n)].map((_,k)=>k*2+1));return mk(V,F)};
  const cone=(()=>{const V=[[0,.5,0]];for(let k=0;k<5;k++){const a=k/5*PI*2;V.push([Math.cos(a)*.5,-.5,Math.sin(a)*.5])}const F=[];for(let k=0;k<5;k++)F.push([0,1+k,1+(k+1)%5]);return mk(V,F)})();
  const blob=mk([[.5,0,0],[-.5,0,0],[0,.5,0],[0,-.5,0],[0,0,.5],[0,0,-.5]],[[0,2,4],[0,4,3],[0,3,5],[0,5,2],[1,4,2],[1,3,4],[1,5,3],[1,2,5]]);
  const roof=mk([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[0,1,-.5],[0,1,.5]],[[0,3,5,4],[2,1,4,5],[0,4,1],[3,2,5]]);
  return{box,cyl:prism(8),cyl6:prism(6),cone,blob,roof}})();
// window share of a facade side (matches the building shader's window grid) and the glass colour it reads as from afar
const LODW={off:.45,glass:.7,apt:.4,shop:.32,glassC:.7,offC:.45},LODGC=[.17,.22,.27],LODSKIP={emis:1,glassP:1,cab:1,wheel:1};
function lodBuild(srcs){if(!THREE.BufferAttribute)return null;let nt=0;const ter=[];
  for(const s of srcs){for(const k in s.GBS)if(LODC[k])nt+=s.GBS[k].p.length/9;
    for(const k in s.WI){if(k.endsWith('~')||LODSKIP[k]||!WK[k])continue;nt+=s.WI[k].length/19*LODT[WK[k][0]].length/3}
    for(const m of s.meshes)if(m.material===tMatTer&&m.geometry.attributes.position){const g=m.geometry;ter.push(g);nt+=(g.index?(g.index.array||g.index).length:g.attributes.position.array.length/3)/3}}
  if(!nt)return null;const P=new Float32Array(nt*9),N=new Int8Array(nt*9),CL=new Uint8Array(nt*9);let o=0;
  const put=(x,y,z,nx,ny,nz,r,g,b)=>{P[o]=x;P[o+1]=y;P[o+2]=z;N[o]=nx*127;N[o+1]=ny*127;N[o+2]=nz*127;CL[o]=Math.min(255,r*255);CL[o+1]=Math.min(255,g*255);CL[o+2]=Math.min(255,b*255);o+=3};
  for(const s of srcs){
    for(const k in s.GBS){const c=LODC[k];if(!c)continue;const g=s.GBS[k];for(let i=0;i<g.p.length;i+=3)put(g.p[i],g.p[i+1],g.p[i+2],g.n[i],g.n[i+1],g.n[i+2],c[0],c[1],c[2])}
    for(const k in s.WI){if(k.endsWith('~')||LODSKIP[k]||!WK[k])continue;const T=LODT[WK[k][0]],A=s.WI[k],wf=LODW[k]||0,ap=k==='apt',mt=WK[k][1]==='metal'?.8:1;
      for(let i=0;i<A.length;i+=19){const e=i,flip=(A[e]*(A[e+5]*A[e+10]-A[e+9]*A[e+6])-A[e+4]*(A[e+1]*A[e+10]-A[e+9]*A[e+2])+A[e+8]*(A[e+1]*A[e+6]-A[e+5]*A[e+2]))<0;
        const r0=A[i+16]*mt,g0=A[i+17]*mt,b0=A[i+18]*mt;
        for(let t=0;t<T.length;t+=3){const W=[];for(let q=0;q<3;q++){const v=T[t+(flip&&q?3-q:q)];W.push(A[e]*v[0]+A[e+4]*v[1]+A[e+8]*v[2]+A[e+12],A[e+1]*v[0]+A[e+5]*v[1]+A[e+9]*v[2]+A[e+13],A[e+2]*v[0]+A[e+6]*v[1]+A[e+10]*v[2]+A[e+14])}
          const ux=W[3]-W[0],uy=W[4]-W[1],uz=W[5]-W[2],vx=W[6]-W[0],vy=W[7]-W[1],vz=W[8]-W[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
          let r=r0,g=g0,b=b0;const side=Math.abs(ny)<.5;if(!side&&wf){r*=.85;g*=.85;b*=.85}else if(side&&wf&&(!ap||Math.abs(nz)>.5)){r+=(LODGC[0]-r)*wf;g+=(LODGC[1]-g)*wf;b+=(LODGC[2]-b)*wf}
          for(let q=0;q<9;q+=3)put(W[q],W[q+1],W[q+2],nx,ny,nz,r,g,b)}}}}
  for(const g of ter){const p=g.attributes.position.array,n=g.attributes.normal?g.attributes.normal.array:null,c=g.attributes.color.array,ix=g.index?(g.index.array||g.index):null,cnt=ix?ix.length:p.length/3;
    for(let q=0;q<cnt;q++){const v=(ix?ix[q]:q)*3;put(p[v],p[v+1],p[v+2],n?n[v]:0,n?n[v+1]:1,n?n[v+2]:0,c[v],c[v+1],c[v+2])}}
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3,true));bg.setAttribute('color',new THREE.BufferAttribute(CL,3,true));
  if(bg.computeBoundingSphere)bg.computeBoundingSphere();
  const m=new THREE.Mesh(bg,mLod);m.castShadow=false;m.receiveShadow=false;m.matrixAutoUpdate=false;return m}

// one chunk job: generate the content, then build the LOD mesh (once) and, for a full job, every detail mesh, collider and parked car
// every solid piece of scenery blocks you: fences, sheds, shelters, roofs, crates... (made from the instances themselves)
const ACSKIP={emis:1,glassP:1,cab:1,wheel:1,cone:1,blob:1,cylT:1};
function autoCols(srcs){const out=[];for(const s of srcs)for(const kk in s.WI){const k=kk.endsWith('~')?kk.slice(0,-1):kk;if(ACSKIP[k]||!WK[k])continue;const gk=WK[k][0],cy=gk==='cyl'||gk==='cyl6',bx=gk==='box'||gk==='roof';if(!cy&&!bx)continue;
  const A=s.WI[kk];for(let i=0;i<A.length;i+=19){const sx=Math.hypot(A[i],A[i+1],A[i+2]),sy=Math.hypot(A[i+4],A[i+5],A[i+6]),sz=Math.hypot(A[i+8],A[i+9],A[i+10]);
    if(sy<.3||Math.abs(A[i+1])>.3*sx||Math.abs(A[i+9])>.3*sz)continue;const x=A[i+12],z=A[i+14],yc=A[i+13],rf=gk==='roof',y0=rf?yc:yc-sy/2,h=rf?yc+sy:yc+sy/2;
    if(cy){const r=Math.max(sx,sz)/2;if(r>=.6)out.push({cx:x,cz:z,r,h,y0});continue}
    if(Math.max(sx,sz)<.8||Math.min(sx,sz)<.05)continue;const c=A[i]/sx,sn=-A[i+2]/sx;
    if(Math.abs(sn)<.01||Math.abs(c)<.01){const w=Math.abs(c)<.01?sz:sx,d=Math.abs(c)<.01?sx:sz;out.push({x0:x-w/2,z0:z-d/2,x1:x+w/2,z1:z+d/2,cx:x,cz:z,h,y0})}
    else out.push({cx:x,cz:z,hx:sx/2,hz:sz/2,c,s:sn,rb:1,h,y0})}}return out}
function* buildChunk(C,full){const S=C.sink;
  withSeed(hseed(C.i,C.j,1),()=>chunkGround(C));yield;
  withSeed(hseed(C.i,C.j,2),()=>chunkRiver(C));chunkRoads(C);withSeed(hseed(C.i,C.j,3),()=>orgChunk(C));yield;
  for(const b of blocksIn(C)){withSeed(hseed(b.i,b.j,11),()=>genBlock(b));yield}
  const srcs=[S],B=PRE&&PRE.get(C.key);if(B)srcs.push(B);
  if(!C.lodDone){C.lodNew=lodBuild(srcs);C.lodDone=true;yield}
  if(!full)return;
  const grp=new THREE.Group(),near=new THREE.Group();grp.add(near);
  // instanced kinds
  const ki=new Set();for(const s of srcs)for(const k in s.WI)ki.add(k);const OFF=new Map(srcs.map(s=>[s,{}])),IMK={};
  for(const kk of ki){const nr=kk.endsWith('~'),k=nr?kk.slice(0,-1):kk,[gk,mk2,sh]=WK[k];let n=0;for(const s of srcs)if(s.WI[kk])n+=s.WI[kk].length/19;if(!n)continue;
    const M=new Float32Array(n*16),CO=new Float32Array(n*3);let o=0,cx=0,cy=0,cz=0;
    for(const s of srcs){const A=s.WI[kk];if(!A)continue;OFF.get(s)[kk]=o;for(let i=0;i<A.length;i+=19,o++){for(let q=0;q<16;q++)M[o*16+q]=A[i+q];CO[o*3]=A[i+16];CO[o*3+1]=A[i+17];CO[o*3+2]=A[i+18];cx+=A[i+12];cy+=A[i+13];cz+=A[i+14]}}
    cx/=n;cy/=n;cz/=n;let r=0;for(let i=0;i<n;i++){const e=i*16,sc=Math.max(Math.hypot(M[e],M[e+1],M[e+2]),Math.hypot(M[e+4],M[e+5],M[e+6]),Math.hypot(M[e+8],M[e+9],M[e+10]));r=Math.max(r,Math.hypot(M[e+12]-cx,M[e+13]-cy,M[e+14]-cz)+sc)}
    const geo=WG[gk].clone?WG[gk].clone():WG[gk];if(THREE.Sphere)geo.boundingSphere=new THREE.Sphere(new V3(cx,cy,cz),r);
    const im=new THREE.InstancedMesh(geo,WM[mk2],n);if(im.instanceMatrix&&im.instanceMatrix.array){im.instanceMatrix.array.set(M);im.instanceMatrix.needsUpdate=true}
    if(THREE.InstancedBufferAttribute)im.instanceColor=new THREE.InstancedBufferAttribute(CO,3);im.frustumCulled=true;/* three.js never culls instanced meshes by itself: this city was drawn whole on every map */im.castShadow=!!sh;im.receiveShadow=true;(nr?near:grp).add(im);IMK[kk]=im;yield}
  // merged geometry per material
  const kg=new Set();for(const s of srcs)for(const k in s.GBS)kg.add(k);
  {let n=0;for(const s of srcs)for(const k in MARKC)if(s.GBS[k])n+=s.GBS[k].p.length;
    if(n){const P=new Float32Array(n),Nn=new Float32Array(n),CC=new Float32Array(n);let o=0;
      for(const s of srcs)for(const k in MARKC){const g=s.GBS[k];if(!g)continue;const h=MARKC[k],r=(h>>16&255)/255,gg=(h>>8&255)/255,b=(h&255)/255;P.set(g.p,o);Nn.set(g.n,o);for(let i=0;i<g.p.length;i+=3){CC[o+i]=r;CC[o+i+1]=gg;CC[o+i+2]=b}o+=g.p.length}
      const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(CC,3));
      if(bg.computeBoundingSphere)bg.computeBoundingSphere();const m=new THREE.Mesh(bg,mMark);m.receiveShadow=true;near.add(m)}}
  for(const k of kg){if(!MM[k]||MARKC[k])continue;let n=0;for(const s of srcs)if(s.GBS[k])n+=s.GBS[k].p.length;if(!n)continue;const P=new Float32Array(n),N=new Float32Array(n),U=new Float32Array(n/3*2);let o=0,u=0;
    for(const s of srcs){const g=s.GBS[k];if(!g)continue;P.set(g.p,o);N.set(g.n,o);U.set(g.u,u);o+=g.p.length;u+=g.u.length}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(bg.computeBoundingSphere)bg.computeBoundingSphere();
    const m=new THREE.Mesh(bg,MM[k][0]);m.castShadow=!!MM[k][1];m.receiveShadow=true;if(k==='water')m.renderOrder=1;(NEARG[k]?near:grp).add(m)}
  for(const s of srcs)for(const m of s.meshes)grp.add(m);
  const T={near,cars:[]};flushCars(T,S.park);const brk=[];for(const s of srcs)if(s.brk)for(const g of s.brk){const parts=[];for(const [kk,i] of g.parts){const im=IMK[kk],o=OFF.get(s)[kk];if(im&&o!==undefined)parts.push([im,o+i])}
    brk.push({kind:g.kind,x:g.x,z:g.z,y:g.y,h:g.h,col:g.col,parts,key:Math.round(g.x*4)+','+Math.round(g.z*4)})}
  C.job={grp,near,cars:T.cars,brk,cols:(B?S.cols.concat(B.cols):S.cols).concat(autoCols(srcs))}}
// ---------- chunk manager ----------
// near the camera a chunk is fully built (detail meshes, colliders, parked cars); farther out only its LOD mesh is kept
const CHK=new Map();
const nearR=()=>{let q=1;try{if(SET.q!=null)q=SET.q}catch(e){}return[300,400,520][q]||400};
const detR=()=>nearR()+40,DETH=160;
function mkChunk(i,j,full){const key=i*1024+j,s=newSink(key),C={key,i,j,x0:s.x0,z0:s.z0,x1:s.x1,z1:s.z1,cx:s.x0+CS/2,cz:s.z0+CS/2,sink:s,ready:false,full:false,jobFull:!!full,
  lod:null,lodNew:null,grp:null,near:null,cars:[],job:null,gen:null};C.gen=buildChunk(C,full);return C}
function startJob(C,full){C.sink=newSink(C.key);C.job=null;C.jobFull=!!full;C.gen=buildChunk(C,full)}
function disposeGrp(g){g.traverse(o=>{if(o.geometry&&o.geometry.dispose)o.geometry.dispose();if(o.isInstancedMesh&&o.dispose)o.dispose()})}
function finishChunk(C){if(C.lodNew){C.lod=C.lodNew;scene.add(C.lod);if(C.lod.updateMatrix)C.lod.updateMatrix()}C.lodNew=null;
  const J=C.job;if(J){if(C.full)dropDetail(C);
    for(const c of J.cols){const k=CKEY(Math.floor((c.cx+HALF)/BS),Math.floor((c.cz+HALF)/BS));let A=cells.get(k);if(!A)cells.set(k,A=[]);A.push(c)}
    C.grp=J.grp;C.near=J.near;C.cars=J.cars;C.brk=J.brk;for(const g of C.brk)if(BROKEN.has(g.key)){g.broken=true;hideBrk(g)}scene.add(C.grp);C.full=true;parkDirty=true}
  if(C.lod)C.lod.visible=!C.full;C.job=null;C.sink=null;C.gen=null;C.ready=true}
function dropDetail(C){if(!C.full)return;C.brk=null;for(const c of C.cars)MOVCARS.delete(c);scene.remove(C.grp);disposeGrp(C.grp);for(let a=0;a<4;a++)for(let b=0;b<4;b++)cells.delete(CKEY(C.i*4+a,C.j*4+b));
  for(const c of C.cars)c.dead=true;C.cars=[];C.grp=C.near=null;C.full=false;if(C.lod)C.lod.visible=true;parkDirty=true}
function stepChunk(C,until){const S0=SINK;SINK=C.sink;try{for(;;){const r=C.gen.next();if(r.done){SINK=S0;finishChunk(C);return true}if(performance.now()>until)return false}}finally{SINK=S0}}
function unloadChunk(C){dropDetail(C);if(C.lod){scene.remove(C.lod);if(C.lod.geometry.dispose)C.lod.geometry.dispose();C.lod=null}
  for(const c of C.cars)c.dead=true;C.ready=false;C.gen=null;C.sink=null;C.job=null;C.lodNew=null;parkDirty=true}
function streamWorld(px,pz,budget,syncR=0){const R=(camera.far||820)+150,ci=Math.floor((px+HALF)/CS),cj=Math.floor((pz+HALF)/CS),rc=Math.ceil(R/CS)+1,D=detR();
  const rdR=(x0,z0,x1,z1)=>Math.hypot(Math.max(x0-px,0,px-x1),Math.max(z0-pz,0,pz-z1)),rd=C=>rdR(C.x0,C.z0,C.x1,C.z1);
  for(let di=-rc;di<=rc;di++)for(let dj=-rc;dj<=rc;dj++){const i=ci+di,j=cj+dj;if(i<0||j<0||i>=NCH||j>=NCH)continue;const key=i*1024+j;if(CHK.has(key))continue;
    if(Math.hypot(-HALF+(i+.5)*CS-px,-HALF+(j+.5)*CS-pz)>R+CS*.71)continue;const x0=-HALF+i*CS,z0=-HALF+j*CS;CHK.set(key,mkChunk(i,j,rdR(x0,z0,x0+CS,z0+CS)<D))}
  for(const [k,C] of CHK){if(Math.hypot(C.cx-px,C.cz-pz)>R+CS*.71+300){unloadChunk(C);CHK.delete(k);continue}const d=rd(C);
    if(!C.full&&d<D&&!(C.gen&&C.jobFull))startJob(C,true);                       // coming close: build the detail
    else if(C.full&&d>D+DETH&&!C.gen)dropDetail(C);                               // left the ring: keep only the LOD
    else if(C.gen&&C.jobFull&&C.ready&&d>D+DETH){C.gen=null;C.sink=null;C.job=null}} // an upgrade that is no longer wanted
  const pend=[...CHK.values()].filter(C=>C.gen).map(C=>[rd(C),C]).sort((a,b)=>a[0]-b[0]);
  // the chunks around the player (and anything inside syncR) must be complete: collisions and ground live there
  for(const [d,C] of pend)if(d<syncR||d<96)stepChunk(C,Infinity);
  const until=performance.now()+budget;let done=0;for(const [d,C] of pend){if(!C.gen)continue;if(stepChunk(C,until)){if(++done>=6)break}else break}
  const nr=nearR()+CS*.6;for(const C of CHK.values())if(C.near)C.near.visible=Math.hypot(C.cx-px,C.cz-pz)<nr}
// called every frame from the camera update; spends a few ms building whatever the camera is about to see
// ---------- breakable trees / poles and pushable parked cars ----------
const ZM16=new Float32Array(16);
function hideBrk(g){for(const [im,i] of g.parts){if(!im.instanceMatrix||!im.instanceMatrix.array)continue;im.instanceMatrix.array.set(ZM16,i*16);im.instanceMatrix.needsUpdate=true}
  const c=g.col;if(c){physDropCol(c);const A=cells.get(CKEY(Math.floor((c.cx+HALF)/BS),Math.floor((c.cz+HALF)/BS)));if(A){const k=A.indexOf(c);if(k>=0)A.splice(k,1)}}}
function nearChunks(x,z,fn){const ci=Math.floor((x+HALF)/CS),cj=Math.floor((z+HALF)/CS);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const C=CHK.get((ci+a)*1024+cj+b);if(C&&C.full)fn(C)}}
// knock over every tree / pole / lamp the blow reaches; returns how many fell
function breakNear(x,y,z,rad,dx,dz,pow){if(CB.on)return cbHit(x,y,z,rad,dx,dz,pow,FIGHTERS[0]);let n=0;nearChunks(x,z,C=>{if(!C.brk)return;for(const g of C.brk){if(g.broken)continue;const d=Math.hypot(g.x-x,g.z-z);
  if(d<rad+(g.kind==='tree'?.8:g.kind==='small'?.6:.4)&&y>g.y-2&&y<g.y+g.h+2){breakIt(g,dx,dz,pow);n++}}});return n}
// a moving body kicks loose street furniture (bins, hydrants, bollards, benches) out of its way
function kickSmall(x,z,vx,vz,r){const sp=Math.hypot(vx,vz);if(sp<1.5)return 0;let n=0;nearChunks(x,z,C=>{if(!C.brk)return;for(const g of C.brk){if(g.broken||g.kind!=='small')continue;
  const ox=g.x-x,oz=g.z-z,d=Math.hypot(ox,oz);if(d>r+.6||(ox*vx+oz*vz)<0)continue;const h=d||1;breakIt(g,(vx/sp)*.7+ox/h*.3,(vz/sp)*.7+oz/h*.3,sp*1.6);n++}});return n}
// nearest standing tree / pole / street object or parked car ahead of a shooter, for aiming when there is nobody to fight
function worldTarget(x,z,fx,fz,maxD){let best=null,bd=maxD;nearChunks(x,z,C=>{if(C.brk)for(const g of C.brk){if(g.broken)continue;const ex=g.x-x,ez=g.z-z,e=Math.hypot(ex,ez);
    if(e<bd&&e>2&&(ex*fx+ez*fz)/e>.6){bd=e;best={x:g.x,y:g.y+Math.min(g.h*.45,2.6),z:g.z}}}
  for(const c of C.cars){if(c.dead)continue;const ex=c.x-x,ez=c.z-z,e=Math.hypot(ex,ez);if(e<bd&&e>2&&(ex*fx+ez*fz)/e>.6){bd=e;best={x:c.x,y:(c.y||0)+.8,z:c.z}}}});return best}
function breakIt(g,dx,dz,pow){g.broken=true;BROKEN.add(g.key);const grp=new THREE.Group();grp.position.set(g.x,g.y,g.z);
  try{for(const [im,i] of g.parts){const a=im.instanceMatrix.array,m=new THREE.Matrix4().fromArray(a,i*16);m.elements[12]-=g.x;m.elements[13]-=g.y;m.elements[14]-=g.z;
    const one=new THREE.InstancedMesh(im.geometry,im.material,1);one.setMatrixAt(0,m);if(im.instanceColor){const c=im.instanceColor.array;one.setColorAt(0,new THREE.Color(c[i*3],c[i*3+1],c[i*3+2]))}
    one.castShadow=true;one.frustumCulled=false;grp.add(one)}}catch(e){}
  hideBrk(g);scene.add(grp);let ax=dz,az=-dx,l=Math.hypot(ax,az);if(l<.1){const a=Math.random()*PI*2;ax=Math.cos(a);az=Math.sin(a);l=1}
  if(g.kind==='small'){const k=Math.min(8,2+pow*.22);DEBRIS.push(physDeb({grp,small:1,y0:g.y,v:new V3(dx*k,1.5+Math.min(4,pow*.12),dz*k),ax:new V3(ax/l,0,az/l),th:0,w:4+Math.random()*5,h:g.h,t:0},g,dx,dz,pow));try{burst(g.x,g.y+.5,g.z,5,5,.6);sfx.crack()}catch(e){}return}
  DEBRIS.push(physDeb({grp,ax:new V3(ax/l,0,az/l),th:0,w:Math.min(2.5,.4+pow*.04),h:g.h,t:0},g,dx,dz,pow));
  try{burst(g.x,g.y+1.2,g.z,10,7);puff(g.x,g.y+.3,g.z,6,4);sfx.crack()}catch(e){}}
function updDebris(dt){for(let k=DEBRIS.length-1;k>=0;k--){const d=DEBRIS[k];d.t+=dt;
  if(d.keep){halfTick(d,dt);continue}
  if(d.phys){if(d.rb&&d.t>7)physDel(d.rb);if(!d.rb&&!dropRest(d,d.grp.position,dt)&&d.t>7)d.grp.position.y-=(d.small?.4:.9)*dt;if(d.cut&&!d.rb){d.grp.updateMatrixWorld(true);d.cut.plane.copy(d.cut.local).applyMatrix4(d.grp.matrixWorld)}if(d.t>9){scene.remove(d.grp);for(const o of d.grp.children)if(o.dispose)o.dispose();DEBRIS.splice(k,1)}continue}
  if(d.small){const q=d.grp.position;if(d.t<7){d.v.y-=25*dt;q.addScaledVector(d.v,dt);if(q.y<d.y0){q.y=d.y0;d.v.y=Math.abs(d.v.y)>2?-d.v.y*.3:0;d.v.x*=.55;d.v.z*=.55;d.w*=.6}
      const sp=Math.hypot(d.v.x,d.v.z);d.v.x*=Math.pow(.4,dt);d.v.z*=Math.pow(.4,dt);if(sp>.6||q.y>d.y0+.01)d.th+=d.w*dt;else{const tg=Math.round((d.th-PI/2)/PI)*PI+PI/2;d.th+=(tg-d.th)*Math.min(1,dt*8)}
      d.grp.quaternion.setFromAxisAngle(d.ax,d.th)}else q.y-=dt*.4;
    if(d.t>9){scene.remove(d.grp);for(const o of d.grp.children)if(o.dispose)o.dispose();DEBRIS.splice(k,1)}continue}
  if(d.th<1.45||d.w>0){d.w+=9.8*1.5/Math.max(2,d.h)*Math.sin(d.th+.12)*dt;d.th+=d.w*dt;if(d.th>=1.45){d.th=1.45;d.w=-d.w*.25;if(Math.abs(d.w)<.25)d.w=0;try{if(d.w===0)puff(d.grp.position.x,d.grp.position.y+.3,d.grp.position.z,5,4)}catch(e){}}}
  d.grp.quaternion.setFromAxisAngle(d.ax,d.th);if(d.t>7)d.grp.position.y-=dt*.9;
  if(d.t>9){scene.remove(d.grp);for(const o of d.grp.children)if(o.dispose)o.dispose();DEBRIS.splice(k,1)}}}
// parked cars: shove them, they slide, spin, stop and keep blocking where they end up
function pushCar(c,vx,vz,w){if(!c.col||c.dead)return;if(PHYS.ok){if(!isFinite(vx)||!isFinite(vz)||!isFinite(w))return;const r=c.rb||physCar(c);if(r){const sp=Math.hypot(vx,vz);physKick(r,vx,sp>8?Math.min(5,sp*.1):0,vz,0);
    const a=r.rb.angvel(),k=sp>14?Math.min(5,(sp-14)*.25)/sp:0;r.rb.setAngvel({x:a.x+vz*k,y:a.y+w,z:a.z-vx*k},true)}return}const col=c.col;if(!col.rb){col.rb=1;col.hx=1.05;col.hz=2.45;col.c=Math.cos(c.ry);col.s=Math.sin(c.ry);col.cx=c.x;col.cz=c.z}if(!isFinite(vx)||!isFinite(vz)||!isFinite(w))return;c.vx=(c.vx||0)+vx;c.vz=(c.vz||0)+vz;c.w=(c.w||0)+w;MOVCARS.add(c)}
function pushCarsNear(x,y,z,rad,dx,dz,pow){let n=0;nearChunks(x,z,C=>{for(const c of C.cars){const ox=c.x-x,oz=c.z-z,d=Math.hypot(ox,oz);if(d>rad+2.3||y>c.y+3.5)continue;
  const h=d||1,bx=dx*.6+ox/h*.4,bz=dz*.6+oz/h*.4,k=pow*.5;pushCar(c,bx*k,bz*k,(Math.random()-.5)*pow*.12);n++}});return n}
// a body (robot or car) moving into a parked car shoves it along
function bodyPush(x,z,vx,vz,r,k){let n=0;nearChunks(x,z,C=>{for(const c of C.cars){const ox=c.x-x,oz=c.z-z,d=Math.hypot(ox,oz);if(d>r+2.6||d<.01)continue;
  const nx=ox/d,nz=oz/d,vn=vx*nx+vz*nz;if(vn<.5)continue;const cv=(c.vx||0)*nx+(c.vz||0)*nz,want=vn*k;if(cv<want){pushCar(c,nx*(want-cv),nz*(want-cv),(vx*nz-vz*nx)*.02);n++}}});return n}
const _cq=new Q4(),_ce=new THREE.Euler(),_cs=new V3(1,1,1),_cp=new V3();
function updMovCars(dt){for(const c of MOVCARS){const sp=Math.hypot(c.vx,c.vz),dec=9*dt;if(sp<=dec){c.vx=c.vz=0}else{c.vx*=1-dec/sp;c.vz*=1-dec/sp}c.w*=Math.exp(-2.5*dt);
  c.x+=c.vx*dt;c.z+=c.vz*dt;c.ry+=c.w*dt;if(Math.hypot(c.vx,c.vz)>1.5)bodyPush(c.x,c.z,c.vx,c.vz,1.3,.75);const col=c.col;col.cam=true;const p={x:c.x,y:c.y+.3,z:c.z},h=collide(p,1.6);col.cam=false;
  if(h){const vn=c.vx*h.x+c.vz*h.z;if(vn<0){c.vx-=1.4*vn*h.x;c.vz-=1.4*vn*h.z}c.x=p.x;c.z=p.z}
  col.cx=c.x;col.cz=c.z;col.c=Math.cos(c.ry);col.s=Math.sin(c.ry);_ce.set(0,c.ry,0);_cq.setFromEuler(_ce);_cp.set(c.x,c.y,c.z);if(c.m)c.m.compose(_cp,_cq,_cs);
  if(c.im&&!parkNear.has(c)){c.im.setMatrixAt(c.ci,c.m);c.im.instanceMatrix.needsUpdate=true}parkDirty=true;
  if(!c.vx&&!c.vz&&Math.abs(c.w)<.05){c.w=0;MOVCARS.delete(c)}}}
function worldTick(cam,dt){updDebris(dt||0);if(!PV)return;updMovCars(dt||0);let miss=0;for(const C of CHK.values())if(C.gen&&(!C.ready||C.jobFull)&&Math.hypot(C.cx-cam.x,C.cz-cam.z)<450)miss++;streamWorld(cam.x,cam.z,miss?(GOV.lv>2?5:7):(GOV.lv>2?1.5:2.5))}
function worldBoot(){streamWorld(AX,AZ,0,560)}


// debug: generate one chunk's content without building meshes (used by the offline checks)
function debugChunk(i,j){const key=i*1024+j,S=newSink(key),C={key,i,j,x0:S.x0,z0:S.z0,x1:S.x1,z1:S.z1,cx:S.x0+CS/2,cz:S.z0+CS/2,sink:S};const S0=SINK;SINK=S;
  try{withSeed(hseed(i,j,1),()=>chunkGround(C));withSeed(hseed(i,j,2),()=>chunkRiver(C));chunkRoads(C);for(const b of blocksIn(C))withSeed(hseed(b.i,b.j,11),()=>genBlock(b))}finally{SINK=S0}return{S,B:PRE&&PRE.get(key)}}
if(typeof window!=='undefined')window.__W={scene,XL,ZL,BLK,BG,segX,segZ,cells,DK,groundAt,terrH,groundRaw,padAt,TUNS,CHK,get PRE(){return PRE},streamWorld,coastX,HALF,CS,MEDR,ARC,W_CONS,debugChunk,WG,WK,RXB,BRIDGES,zoneAt,hillRaw,LK,ISL,PQX,PZ0,PZ1};

