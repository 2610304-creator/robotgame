// ---------- map 2: where the city ends (V368) ----------
// The city stops at an octagon 115 m outside its last street: a quay with a parapet, and the sea. Every avenue ends in a small square with steps up
// to the parapet; the four skyways end at a closed gate, behind which the bridge runs on into the haze. Cranes stand by the factories only.
// Whoever gets over the parapet falls into the water and is put back on the quay after a moment (seaMove).
const SEA={E:OW2E,OUT:OW2E+2.2,Y:-4,BED:-8,PH:4.6,C:[],u:null,foam:[],crane:[]};
function seaO(x,z){const a=Math.abs(x-OW2X),b=Math.abs(z-OW2Z);return Math.max(a,b,(a+b)*Math.SQRT1_2)}
// to the nearest place at least m inside the edge
function seaIn(p,m){for(let i=0;i<3;i++){const R=SEA.E-m,o=seaO(p.x,p.z);if(o<=R+.01)return;const dx=p.x-OW2X,dz=p.z-OW2Z,a=Math.round(Math.atan2(dx,dz)/(PI/4))*PI/4,s=Math.sin(a),c=Math.cos(a),d=dx*s+dz*c-R;p.x-=s*d;p.z-=c*d}}
// the spectator: a little way out over the water, never under it; below the city it stays inside the sea wall
function seaCam(S){const o=seaO(S.x,S.z);if(S.y<3&&o>SEA.E-8){if(SEA.co)S.y=3;else seaIn(S,8)}SEA.co=seaO(S.x,S.z)>SEA.E-7;seaIn(S,-250)}
// ---- lamps along the quay ----
function seaLamps(R){const O=R.filter(l=>seaO(l.x,l.z)>SEA.E-60);/* the avenues' own last lamps */const S=SEA.E*RN_T8;for(let k=0;k<8;k++){const a=k*PI/4,c=Math.cos(a),s=Math.sin(a),v=SEA.E-6.5;for(let u=48;u<S-12;u+=96)for(const e of[-1,1]){const x=OW2X+e*u*c+v*s,z=OW2Z-e*u*s+v*c;if(O.some(l=>Math.hypot(l.x-x,l.z-z)<40))continue;R.push({x,z,dx:-s,dz:-c,h:15.6,fl:0,c:[1,.7,.4],w:.75,hh:.4,m:true})}}}
// ---- containers and tanks by the cranes: the pieces of the factory yards (09d6j) ----
function seaPlan(){if(SEA.crane.length)return;const L=[];for(const c of OW2.cells)if(c.t==='ind'&&!c.E&&c.P[3]>8500)L.push(c);L.sort((a,b)=>a.k-b.k||a.P[0]-b.P[0]);
  const RUN=[];for(const c of L){const r=RUN[RUN.length-1];if(r&&r.k===c.k&&c.P[0]-r.b<60&&(c.P[0]<0)===(r.a<0))r.b=c.P[1];else RUN.push({k:c.k,a:c.P[0],b:c.P[1]})}
  RUN.sort((p,q)=>q.b-q.a-p.b+p.a);const at=(r,u)=>{u=Math.round(u/96)*96;if(Math.abs(u)>150&&Math.abs(u)<SEA.E*RN_T8-120&&u-60>r.a&&u+50<r.b&&!SEA.crane.some(q=>q.k===r.k&&Math.abs(q.u-u)<150))SEA.crane.push({k:r.k,u})};
  for(const r of RUN){if(SEA.crane.length>10)break;if(r.b-r.a>420){at(r,r.a+(r.b-r.a)*.3);at(r,r.a+(r.b-r.a)*.72)}else at(r,(r.a+r.b)/2)}}
function seaLife(){seaPlan();const T=RLF.T,ti=n=>T.findIndex(t=>t.bl===n),kc=ti('b287'),kt=ti('b284');SEA.crane.forEach(({k,u},n)=>{const A=k*PI/4,c0=Math.cos(A),s0=Math.sin(A),W=(a,v)=>[OW2X+a*c0+v*s0,OW2Z-a*s0+v*c0],
    put=(i,a,v,ya,q)=>{if(i<0)return;const t=T[i],c=Math.cos(ya),s=Math.sin(ya),[x,z]=W(a,v),X=x-(t.ox*c+t.oz*s),Z=z-(-t.ox*s+t.oz*c),h=Math.floor(X/300)*100000+Math.floor(Z/300);if(!RLF.H.has(h))RLF.H.set(h,[]);RLF.H.get(h).push(RLF.P.length);
      RLF.P.push({k:i,x:X,z:Z,y:.7,ya,c,s,sz:1,tone:.85+ow2Hash(n,q)*.3,col:PR_PAINT[Math.floor(ow2Hash(n+9,q)*PR_PAINT.length)%PR_PAINT.length]});t.n++};
  if(kc>=0){const t=T[kc],p=Math.max(10.7,t.w+2);for(let q=0;q<4+n%3;q++)put(kc,u-58+q*p,SEA.E-74,A,q)}if(kt>=0&&n%2===0)put(kt,u+30+T[kt].w/2,SEA.E-76,A,20)})}
// ---- walls, squares, gates, cranes, water ----
function seaBuild(G,K,WG,seam){const {box,ogon,strip,beam}=K,fine=f=>{K.lod=1;f();K.lod=0},E=SEA.E,S=seam(E),PT=.7+SEA.PH,C=SEA.C,add=B=>{const k=OW2.blk.length,r=Math.hypot(B[3],B[4])/2;OW2.blk.push(B);for(let i=Math.floor((B[0]-r)/300);i<=Math.floor((B[0]+r)/300);i++)for(let j=Math.floor((B[1]-r)/300);j<=Math.floor((B[1]+r)/300);j++){const q=i*100000+j;if(!OW2.bh.has(q))OW2.bh.set(q,[]);OW2.bh.get(q).push(k)}};seaPlan();
  WG.forEach((g,k)=>{const W=g.W,a=g.a,bx=(m,u,v,y0,y1,w,d,t=.6)=>{const [x,z]=W(u,v);box(m,x,y0,y1,z,w,d,t,a)},wall=(m,v,y0,y1,w,t,s=S)=>{const [ax,az]=W(-s,v),[ex,ez]=W(s,v);strip(m,ax,az,ex,ez,y0,y1,w,t,480)};
    // pavement from the last street to the edge, and across the end of the avenue; laid after the plans of lamps and yards, which do not know it
    for(const e of[-1,1]){const v0=8575,v1=E-1.2,L=seam(v1)-45.5,n=Math.round(L/230);for(let q=0;q<n;q++){const p=45.5+L*q/n,b=45.5+L*(q+1)/n,[px,pz]=W(e*(p+b)/2,(v0+v1)/2),B=[px,pz,a,b-p,v1-v0,0];if(q===n-1)B.push(e);add(B)}}
    {const [px,pz]=W(0,E-25.6);add([px,pz,a,91,48.8,0])}
    // the wall reaches down to the floor of the cavern below the city and closes it; the parapet stands on it
    wall(0,E+.7,-262,.6,3,.42,S+.3);wall(5,E+2.5,-3.2,-1.4,.8,.5,S+1);wall(7,E-.7,.5,PT,1.4,.6);wall(4,E-.7,PT,PT+.3,1.9,.8);fine(()=>wall(1,E+2.25,-.5,-.3,.12,1,S+.8));
    {const [x,z]=W(S,E-.7);ogon(0,x,.5,PT+1.2,z,5,.5,a+PI/8);ogon(4,x,PT+1.2,PT+1.6,z,5.6,.9,a+PI/8)}
    // the square at the end of the avenue: three broad steps before the parapet, which is as much higher there
    const hw=k%2?15.5:34;for(let q=0;q<3;q++){const v0=E-14+q*3.2,h=1.4+q*.65,[x,z]=W(0,(v0+E-1.4)/2);bx(13,0,(v0+E-1.4)/2,.6,h,2*hw,E-1.4-v0,.9);C.push([x,z,2*hw,E-1.4-v0,a,h]);fine(()=>bx(4,0,v0-.06,h-.16,h-.04,2*hw,.12,1))}
    bx(7,0,E-.7,PT+.3,PT+2.3,2*hw,1.1,.6);bx(4,0,E-.7,PT+2.3,PT+2.6,2*hw+.4,1.7,.8);
    if(k%2){// the closed gate of the skyway: two pillars on the quay, two leaves 30 m high between them, a lintel; it fills the whole width of the bridge
      for(const e of[-1,1]){bx(0,e*21.4,E-8,.6,98,9,11,.55);bx(0,e*21.4,E-8,.6,2,10,12.6,.42);bx(4,e*21.4,E-8,98,100.4,10.6,12.6,.9);fine(()=>{bx(2,e*21.4,E-13.56,70,88,.7,.2);bx(3,e*21.4,E-8,100.4,101.4,1.4,1.4)});
        bx(5,e*8.5,E-8,64.1,93,16.9,3,.55);for(let i=0;i<4;i++)bx(0,e*(2.6+i*4.3),E-8,64.15,92.6,1,4.4,.6);for(const y of[68,78,88])bx(0,e*8.5,E-8,y,y+1.4,16.8,3.9,.5)}
      bx(4,0,E-8,64.15,93,.9,4.8,.8);bx(0,0,E-8,93,98.4,34,8,.5);bx(4,0,E-8,98.4,99.6,34,8.8,.9);fine(()=>{for(const y of[73,83])bx(2,0,E-8,y,y+.35,33.6,3.2)});
      // feet of the piers in the water
      for(let q=940;q<E+4300;q+=240)if(q>E+51){const [x,z]=W(0,q);box(0,x,-262,-1.4,z,9,22,.4,a);box(0,x,-1.4,0,z,6,19,.5,a)}}
    });
  // cranes: rails, four legs on two sills, a boom over the water with trolley and hook
  for(const {k,u} of SEA.crane){const g=WG[k],a=g.a,bx=(m,p,v,y0,y1,w,d,t=.75)=>{const [x,z]=g.W(u+p,E+v);box(m,x,y0,y1,z,w,d,t,a)},P=(p,v,y)=>{const [x,z]=g.W(u+p,E+v);return[x,y,z]};
    for(const v of[-36,-13]){bx(0,0,v,.6,.95,46,.5,.4);bx(5,0,v,1.1,3.6,31,2.6,.6);for(const p of[-12.5,-8,8,12.5])bx(0,p,v,.9,1.8,2.6,1.6,.4);for(const p of[-12,12])bx(4,p,v,3.6,42,2.3,2.3);bx(4,0,v,40,42.6,26.3,2);beam(0,P(-11.4,v,30),P(0,v,40.4),1);beam(0,P(11.4,v,30),P(0,v,40.4),1)}
    for(const p of[-12,12]){bx(4,p,-24.5,39.4,42.2,1.9,21);bx(4,p,-24.5,14,15.6,1.4,21);beam(0,P(p,-35,16),P(p,-14,38.8),1)}
    for(const p of[-3.6,3.6])bx(4,p,-3,42.6,45.4,1.6,102);for(const v of[-53,-30,-6,20,47])bx(0,0,v,43,45,6,1.2,.6);bx(5,0,-45,45.4,52,10,13,.6);bx(2,0,-51.6,48.2,50.2,7,.12);
    for(const p of[-3.6,3.6])bx(4,p,-13,45.4,66,1.5,1.5);bx(4,0,-13,64.4,66.2,8.8,1.7);for(const p of[-3.6,3.6]){beam(0,P(p,-13,65.4),P(p,42,45.6),.6);beam(0,P(p,-13,65.4),P(p,-41,52),.6)}bx(3,0,-13,66.2,67,1,1);bx(3,0,47.8,43.4,44.2,1,.4);
    bx(5,0,22,39.6,42.6,8.6,5,.5);bx(0,0,22,42.4,43,9.4,3,.5);for(const p of[-2.4,2.4])for(const v of[20.8,23.2])bx(0,p,v,13,39.8,.16,.16,.3);bx(6,0,22,11.4,13.1,9.6,3.2,.9)}
  // what the straight edge cuts off the 500 m plates of the ground
  {const P=[],N=[],B=new THREE.Box3(),q=new V3();for(const [x,z] of OW2.edgeC){let Q=[[x-250,z-250],[x+250,z-250],[x+250,z+250],[x-250,z+250]];for(let k=0;k<8&&Q.length;k++){const nx=Math.sin(k*PI/4),nz=Math.cos(k*PI/4),f=q=>(q[0]-OW2X)*nx+(q[1]-OW2Z)*nz-E,R=[];Q.forEach((a,i)=>{const b=Q[(i+1)%Q.length],fa=f(a),fb=f(b);if(fa<=0)R.push(a);if(fa*fb<0){const t=fa/(fa-fb);R.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});Q=R}
      for(let i=1;i+1<Q.length;i++)for(const [y,o] of[[0,[Q[0],Q[i+1],Q[i]]],[-20,[Q[0],Q[i],Q[i+1]]]])for(const v of o){P.push(v[0]-OW2X,y,v[1]-OW2Z);N.push(0,y?-1:1,0);B.expandByPoint(q.set(v[0]-OW2X,y,v[1]-OW2Z))}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.boundingSphere=B.getBoundingSphere(new THREE.Sphere());
    const I=new THREE.InstancedMesh(g,OW2.MAT[8],1);I.setMatrixAt(0,new THREE.Matrix4());I.setColorAt(0,new THREE.Color().setScalar(.45));I.receiveShadow=true;I.position.set(OW2X,0,OW2Z);G.add(I)}
  seaWater(G)}
// the water: eight flat fields round the city, one draw. The waves are two reads of the noise picture of the wet streets, and its smaller versions make them
// die away with the distance; it mirrors the sky, the dark of the city and the lamps of the quay where they would stand, and the lights of the far shore
function seaWater(G){const R0=SEA.E+1,R1=SEA.E+7600,T=RN_T8,P=[],E=[],I=[];for(let k=0;k<8;k++){const a=k*PI/4,s=Math.sin(a),c=Math.cos(a),n=P.length/3;for(const [v,e] of[[R0,-1],[R0,1],[R1,1],[R1,-1]]){const u=e*v*T;P.push(u*c+v*s,0,-u*s+v*c);E.push(u,v,s,c)}I.push(n,n+2,n+1,n,n+3,n+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('sq',new THREE.Float32BufferAttribute(E,4));g.setIndex(I);
  const U=SEA.u={tN:{value:shMacro()},uT:{value:0},uD:{value:.00046},uF:{value:new THREE.Color()},uC:{value:new V3()}};
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec4 sq;varying vec4 vQ;varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vQ=sq;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`uniform sampler2D tN;uniform float uT,uD;uniform vec3 uF,uC;varying vec4 vQ;varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
 vec3 D=vP-uC;float d=length(D);D/=d;float far=exp(-d*.0011),ff=1.-exp(-uD*uD*d*d);
 vec2 w=(texture2D(tN,vP.xz/173.+vec2(uT*.011,uT*.007)).rg+texture2D(tN,vP.zx/61.-vec2(uT*.021,uT*.013)).gr-1.)*(.05+.13*far);
 vec3 N=normalize(vec3(w.x,1.,w.y)),R=reflect(D,N);R.y=abs(R.y);float fr=.03+.97*pow(1.-clamp(-dot(D,N),0.,1.),5.);
 vec3 sky=mix(vec3(.040,.066,.078),vec3(.010,.022,.030),smoothstep(0.,.5,R.y));
 float az=atan(R.x,R.z)*92.,h=fract(sin(floor(az)*12.9898)*43758.5453),b=sin(fract(az)*PI);
 sky+=mix(vec3(1.,.52,.2),vec3(.3,.75,.8),step(.93,h))*(smoothstep(.72,1.,h)*b*b*smoothstep(.17,.02,R.y)*.16);
 // back towards the city: where the mirrored ray meets the quay
 float rv=dot(R.xz,vQ.zw);if(rv<-.02){float t=(vQ.y-${(SEA.E-6.5).toFixed(1)})/-rv,y=R.y*t+(${SEA.Y.toFixed(1)}),u=vQ.x+dot(R.xz,vec2(vQ.w,-vQ.z))*t,q=(fract(u/96.)-.5)*96.,k=exp(-t*.0016);
  sky=mix(sky,vec3(.016,.019,.022),smoothstep(75.,25.,y)*k);sky+=vec3(1.,.62,.3)*(exp(-q*q*.045-(y-16.)*(y-16.)*.02)*k*.8);}
 vec3 c=mix(vec3(.004,.013,.017),sky,fr);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
 gl_FragColor.rgb=mix(gl_FragColor.rgb,uF,ff);}`});
  const M=SEA.M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=2;M.position.set(OW2X,SEA.Y,OW2Z);
  M.onBeforeRender=(r,s,c)=>{const e=c.matrixWorld.elements;U.uC.value.set(e[12]-OW2X,e[13]-SEA.Y,e[14]-OW2Z);U.uT.value=time%6000;if(scene.fog){U.uD.value=scene.fog.density;U.uF.value.copy(scene.fog.color)}m.uniformsNeedUpdate=true};G.add(M)}
// ---- the steps of the squares, on foot ----
function seaCols(rb){for(const [x,z,w,d,a,h] of SEA.C)rb(x,z,w,d,a,0,h)}
// ---- splash ----
// torn foam: strands of noise that lie in two uneven rings and a churned middle
function seaFoam(){const n=256,A=shNoise(n,[6,12,24,48],[1,.8,.6,.4],7),B=shNoise(n,[3,5,9],[1,.7,.4],21),d=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,r=Math.hypot(x,y)+(B[k]-.5)*.34,g=(c,w)=>Math.exp(-(((r-c)/w)**2)),q=.95*g(.74,.09)+.62*g(.45,.10)+.5*g(.05,.24),v=1-Math.abs(A[k]*2-1)*3.2;
    d[k*4]=d[k*4+1]=d[k*4+2]=255;d[k*4+3]=255*clamp(q*(.35+v*.95)-.12,0,1)*clamp((1-Math.hypot(x,y))*8,0,1)}const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
{const T=seaFoam();for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x8fa3a8,map:T,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-PI/2;m.rotation.z=i*2.1;m.renderOrder=3;m.visible=false;scene.add(m);SEA.foam.push({m,t:9})}}
function seaSplash(x,z,s,v){fxSplash(x,SEA.Y+.2,z,s,v);
  const f=SEA.foam.reduce((a,b)=>a.t>b.t?a:b);f.t=0;f.s=s;f.m.position.set(x,SEA.Y+.12,z);noise(.55,.4,700);noise(.9,.22,2400,.05)}
function seaFx(dt){
  for(const f of SEA.foam){if(f.t>3.4){f.m.visible=false;continue}f.t+=dt;const k=f.t/3.4;f.m.visible=k<1;f.m.scale.setScalar(f.s*(1.6+7*Math.sqrt(k)));f.m.material.opacity=.85*(1-k)*(1-k*.5)}}
// ---- over the edge: a splash, then back on the quay ----
function seaMove(dt){seaFx(dt);if(!OW2.on||!OW2W.on)return;for(const F of FIGHTERS){const P=F.P;if(G.free&&!F.isPlayer||F.tn||P.pos.x<20000||!F.H.root.visible){F.sea=0;continue}const o=seaO(P.pos.x,P.pos.z);if(o<SEA.OUT){F.sea=0;continue}
    if(P.pos.y<SEA.Y+.5){if(!F.sea){F.sea=.001;const s=F.H.HSC*1.3;seaSplash(P.pos.x,P.pos.z,s,Math.abs(F.seaV||0));if(F.isPlayer)shake=Math.max(shake,.3)}F.sea+=dt;const k=Math.exp(-4*dt);P.vel.x*=k;P.vel.z*=k;P.carSpd=(P.carSpd||0)*k;P.vy=Math.max(P.vy,-3)}
    F.seaV=P.vy;if(P.hp>0&&(F.sea>1.3||o>SEA.E+(P.pos.y>50?70:900)))seaBack(F)}}
function seaBack(F){const P=F.P,up=P.pos.y>50;seaIn(P.pos,22);const y=up?SKYH():.73;P.pos.y=Math.max(y,groundAt(P.pos.x,P.pos.z,y+1),colTopAt(P.pos.x,P.pos.z,y+1,1.4*F.H.HSC));P.gy=P.pos.y;P.vel.set(0,0,0);P.vy=0;P.carSpd=0;P.wasAir=false;P.airTop=P.pos.y;P.climb=false;P.climbW=P.mant=0;P.arm=false;P.hop=0;F.sea=0;
  // facing the city again
  P.face=Math.atan2(OW2X-P.pos.x,OW2Z-P.pos.z);if(F.isPlayer){camYaw=camYawV=P.face+PI}}
function SKYH(){return 64.2}
