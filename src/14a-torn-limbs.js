// ---------- what is torn: the joint on the body and the end of the limb, their cables, the limb's fall (models: tools/fx-blender/stump.py) ----------
// metals of the models: colour, metalness, roughness (6 takes the robot's own paint)
const STM=[[0x343941,.85,.44],[0x868e97,.95,.30],[0xc9d0d8,1,.14],[0x141517,0,.72],[0xa85f38,.9,.36],[0x66625f,.85,.48],[0xffffff,.5,.42],[0x4a1512,.05,.5],[0x08090b,.2,.95]],STG={};
// one model: the packed vertices and triangles -> geometry; normals are shared by faces that meet at less than 38 degrees
function stdGeo(k){if(STG[k])return STG[k];const D=STD[k],n=D.n,t=D.t,S=new Uint8Array(n*8+t*7);SH_INFL(txU8(D.z),S);const X=new Float32Array(n*3),F=[new Uint8Array(n),new Uint8Array(n)],I=new Uint32Array(t*3);
  for(let c=0;c<3;c++){let v=0;for(let i=0;i<n;i++){const u=S[n*2*c+i]|S[n*(2*c+1)+i]<<8;v+=u&1?-(u+1>>1):u>>1;X[i*3+c]=v/4000}}
  for(let c=0;c<2;c++){let v=0;for(let i=0;i<n;i++){v=v+S[n*(6+c)+i]&255;F[c][i]=v}}
  let hi=-1;for(let i=0,o=n*8;i<t*3;i++){const v=hi+1-(S[o+i]|S[o+t*3+i]<<8);I[i]=v;if(v>hi)hi=v}
  const M=S.subarray(n*8+t*6),FN=new Float32Array(t*3),adj=Array.from({length:n},()=>[]),a=new V3(),b=new V3(),c=new V3();
  for(let f=0;f<t;f++){const p=[0,1,2].map(q=>I[f*3+q]*3);a.set(X[p[0]],X[p[0]+1],X[p[0]+2]);b.set(X[p[1]],X[p[1]+1],X[p[1]+2]).sub(a);c.set(X[p[2]],X[p[2]+1],X[p[2]+2]).sub(a);b.cross(c);const l=b.length()||1;FN.set([b.x/l,b.y/l,b.z/l],f*3);for(let q=0;q<3;q++)adj[I[f*3+q]].push([f,l])}
  const P=[],N=[],C=[],A=[],J=[],K=new Map(),cl=STM.map(m=>new THREE.Color(m[0]));
  for(let f=0;f<t;f++)for(let q=0;q<3;q++){const v=I[f*3+q];let x=0,y=0,z=0;for(const[g,l]of adj[v]){const d=FN[f*3]*FN[g*3]+FN[f*3+1]*FN[g*3+1]+FN[f*3+2]*FN[g*3+2];if(d>.79){x+=FN[g*3]*l;y+=FN[g*3+1]*l;z+=FN[g*3+2]*l}}
      const l=Math.hypot(x,y,z)||1,m=M[f],k=v+'|'+m+'|'+Math.round(x/l*20)+'|'+Math.round(y/l*20)+'|'+Math.round(z/l*20);let j=K.get(k);
      if(j===undefined){K.set(k,j=P.length/3);P.push(X[v*3],X[v*3+1],X[v*3+2]);N.push(x/l,y/l,z/l);const s=.12+.88*F[0][v]/252;C.push(cl[m].r*s,cl[m].g*s,cl[m].b*s);A.push(STM[m][1],STM[m][2],F[1][v]/248,m===6?1:0)}J.push(j)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(A,4));g.setIndex(J);g.computeBoundingSphere();return STG[k]=g}
// the metal: worn and sooty, the torn edges glow and cool down (u.h: heat, 1 at the cut); every joint has its own copy, all share one shader
const STN3='float sh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float sn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(sh3(i),sh3(i+vec3(1,0,0)),f.x),mix(sh3(i+vec3(0,1,0)),sh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh3(i+vec3(0,0,1)),sh3(i+vec3(1,0,1)),f.x),mix(sh3(i+vec3(0,1,1)),sh3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
function stumpMat(col){const u={h:{value:0},c:{value:new THREE.Color(col||0x888888)},g:{value:0}},m=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:1,vertexColors:true});m.userData.u=u;
  m.onBeforeCompile=sh=>{const u=m.userData.u;sh.uniforms.uHt=u.h;sh.uniforms.uPc=u.c;sh.uniforms.uGl=u.g;LOGC(sh);
    sh.vertexShader='attribute vec4 aS;varying vec4 vS;varying vec3 vOb;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aS;vOb=position;');
    sh.fragmentShader='uniform float uHt,uGl;uniform vec3 uPc;varying vec4 vS;varying vec3 vOb;\n'+STN3+sh.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat sN=sn3(vOb*42.),sF=sn3(vOb*vec3(95.,17.,95.)),sSo=smoothstep(.35,.75,sn3(vOb*13.)*.65+sN*.35);diffuseColor.rgb*=mix(vec3(1.),uPc,vS.w)*mix(1.,.72+.5*sF,vS.x)*mix(1.,.5,sSo*vS.x)*mix(1.,.3,vS.z);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vS.y+((sF-.5)*.24+sSo*.2)*vS.x,.08,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.x*(1.-.4*sSo);')
      .replace('#include <emissivemap_fragment>','float sT=vS.z*uHt*clamp(.55+.8*sN,0.,1.3);vec3 sHot=vec3(2.6*pow(sT,2.4),1.15*pow(sT,4.2),.42*pow(sT,7.));totalEmissiveRadiance+=sHot;')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uGl>.5)gl_FragColor=vec4(sHot*.5,1.);')};return m}
const stGlow=(r,s,c,g,m)=>{if(m.userData.u)m.userData.u.g.value=c.layers.mask===2?1:0};
// where the model sits (robot units, side +1): on the body from the joint of the arm or leg, on the limb from its own end; d: the way it points, o: its base along d, s: size
const STP={body:{arm:{d:[1,0,0],o:-.25,s:1},leg:{d:[1,-.06,0],o:-.29,s:1},armM:{d:[1,0,0],o:-.46,s:1.35},legM:{d:[0,-1,0],o:-.22,s:1.5}},
  limb:{arm:{d:[-1,0,0],o:.06,s:1},leg:{d:[-.6,.8,0],o:.03,s:1.05},armM:{d:[-1,0,0],o:.08,s:1.35},legM:{d:[0,1,0],o:.05,s:1.4}}};
// one torn end: par: what carries it; at: the joint in it; k: arm / leg; s: side; what: body / limb
function stumpMake(T,par,at,k,s,what){const Q=STP[what][k+(T.H.MIX?'M':'')],d=new V3(Q.d[0]*s,Q.d[1],Q.d[2]).normalize(),g=new THREE.Group();g.position.copy(at).addScaledVector(d,Q.o);g.quaternion.setFromUnitVectors(_UP,d).multiply(new Q4().setFromAxisAngle(_UP,Math.random()*6.283));g.scale.setScalar(Q.s);par.add(g);
  let c=0x8a8f96;try{const e=dmgInit(T).P[0];c=e.ms[0].material.color.getHex()}catch(e){}
  const m=stumpMat(c),o=new THREE.Mesh(stdGeo(what),m);o.castShadow=true;o.receiveShadow=true;o.layers.enable(1);o.onBeforeRender=stGlow;g.add(o);
  return{g,m,k,t:0,heat:1.25,next:.05,oil:0,d,C:cabMake(m,Q.s*T.H.HSC),s:Q.s*T.H.HSC}}
function stumpFree(S){if(!S)return;if(S.g.parent)S.g.parent.remove(S.g);S.m.dispose();if(S.C){scene.remove(S.C.o);S.C.o.geometry.dispose();S.C.m.dispose()}}
// ---- cables that hang out of it: chains of points that fall and swing, drawn as one mesh ----
const CAB={n:4,p:8,s:5,r:11},CABC=[0x0b0c0d,0x3a0f0c,0x0e0f11,0x15171a],_cb0=new V3(),_cb1=new V3(),_cb2=new V3(),_cb3=new V3(),_cbq=new Q4();
function cabMake(m0,sc){const n=CAB.n,R=CAB.r,S=CAB.s,V=n*R*S,g=new THREE.BufferGeometry(),C=new Float32Array(V*3),A=new Float32Array(V*4),I=[],L=[],cu=new THREE.Color(0xa85f38);
  for(let k=0;k<n;k++){const a=(k+.2+Math.random()*.6)/n*6.283,rad=(.0095+Math.random()*.005)*sc,len=(.24+Math.random()*.30)*sc,c=new THREE.Color(CABC[k%CABC.length]);
    L.push({a:new V3(Math.cos(a)*.115,.20,Math.sin(a)*.115),d:new V3(Math.cos(a)*.5,.85,Math.sin(a)*.5).normalize(),l:len/(CAB.p-1),rad,P:[],O:[]});
    for(let r=0;r<R;r++)for(let q=0;q<S;q++){const i=(k*R+r)*S+q,t=r>=CAB.p,z=t?cu:c;C.set([z.r,z.g,z.b],i*3);A.set(t?[.9,.36,.12,0]:[.05,.4,0,0],i*4);if(r<R-1){const j=(k*R+r)*S+(q+1)%S;I.push(i,i+S,j,j,i+S,j+S)}}}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(V*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aS',new THREE.BufferAttribute(A,4));g.setIndex(I);
  const m=stumpMat(),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.castShadow=true;o.layers.enable(1);o.onBeforeRender=stGlow;o.visible=false;scene.add(o);return{o,m,L,on:false,gy:0,gt:0}}
function cabTick(S,dt,vis){const C=S.C,o=C.o;S.g.updateWorldMatrix(true,false);S.g.getWorldPosition(_cb0);const far=camera.position.distanceToSquared(_cb0)>4900;o.visible=vis&&!far;if(!o.visible){C.on=false;return}
  C.m.userData.u.h.value=S.m.userData.u.h.value;S.g.getWorldQuaternion(_cbq);_cb1.copy(_UP).applyQuaternion(_cbq);const bd=_cb1.dot(_cb0),e=S.g.matrixWorld;C.gt-=dt;if(C.gt<=0){C.gt=.3;C.gy=groundAt(_cb0.x,_cb0.z,_cb0.y+1)}
  const n=dt>0?Math.min(3,Math.ceil(dt*75)):0,h=n?Math.min(dt,.05)/n:0;
  for(const c of C.L){const a=_cb2.copy(c.a).applyMatrix4(e),d=_cb3.copy(c.d).applyQuaternion(_cbq),N=CAB.p;
    if(!C.on||c.P[0].distanceToSquared(a)>9){for(let i=0;i<N;i++){(c.P[i]||(c.P[i]=new V3())).copy(a).addScaledVector(d,c.l*i);(c.O[i]||(c.O[i]=new V3())).copy(c.P[i])}}
    for(let q=0;q<n;q++){for(let i=2;i<N;i++){const p=c.P[i],w=c.O[i],x=p.x,y=p.y,z=p.z,k=.988;p.x+=(x-w.x)*k;p.y+=(y-w.y)*k-24*h*h;p.z+=(z-w.z)*k;w.set(x,y,z)}
      c.P[0].copy(a);c.P[1].copy(a).addScaledVector(d,c.l);
      for(let it=0;it<5;it++)for(let i=2;i<N;i++){const p=c.P[i],w=c.P[i-1];let x=p.x-w.x,y=p.y-w.y,z=p.z-w.z,l=Math.sqrt(x*x+y*y+z*z)||1e-4,f=(l-c.l)/l*(i===2?1:.5);p.x-=x*f;p.y-=y*f;p.z-=z*f;if(i>2){w.x+=x*f;w.y+=y*f;w.z+=z*f}
        const b=c.P[i-2];x=p.x-b.x;y=p.y-b.y;z=p.z-b.z;l=Math.sqrt(x*x+y*y+z*z)||1e-4;const mn=c.l*1.72;if(l<mn){f=(mn-l)/l*.6;p.x+=x*f;p.y+=y*f;p.z+=z*f}// a cable does not fold
        f=p.x*_cb1.x+p.y*_cb1.y+p.z*_cb1.z-bd-.13*S.s;if(f<0)p.addScaledVector(_cb1,-f);// nor go back into the robot
        if(p.y<C.gy+c.rad)p.y=C.gy+c.rad}}}
  C.on=true;o.position.copy(_cb0);const X=o.geometry.attributes.position,Y=o.geometry.attributes.normal,x=X.array,y=Y.array,N=CAB.p,SS=CAB.s;let i=0;
  for(const c of C.L){const u=_cb2.set(.31,.2,.93),t=_cb3,w=_cb1;for(let r=0;r<CAB.r;r++){const j=Math.min(r,N-1),p=c.P[j];t.copy(c.P[Math.min(j+1,N-1)]).sub(c.P[Math.max(j-1,0)]).normalize();u.addScaledVector(t,-u.dot(t)).normalize();w.crossVectors(t,u);
      const e=r-N+1,q=e>0?c.rad*[0,.34,.32,.22][e]:c.rad,z=e>0?[0,.001,.025,.045][e]*S.s:0;
      for(let k=0;k<SS;k++){const a=k/SS*6.283,ca=Math.cos(a),sa=Math.sin(a),nx=u.x*ca+w.x*sa,ny=u.y*ca+w.y*sa,nz=u.z*ca+w.z*sa;y[i]=nx;x[i++]=p.x-_cb0.x+t.x*z+nx*q;y[i]=ny;x[i++]=p.y-_cb0.y+t.y*z+ny*q;y[i]=nz;x[i++]=p.z-_cb0.z+t.z*z+nz*q}}}
  X.needsUpdate=Y.needsUpdate=true}
const cabTip=(S,o)=>{const L=S.C.L,c=L[Math.random()*L.length|0];return S.C.on&&c.P.length?o.copy(c.P[CAB.p-1]):S.g.getWorldPosition(o)};
// ---- electric arc between two points: a crooked line of short bright strokes that stand still ----
function fxArc(a,b,w=.02,L=.06){const d=a.distanceTo(b),n=clamp(Math.ceil(d/.09),5,14);let x=a.x,y=a.y,z=a.z,u=0,v=0,q=0;const j=Math.min(.055,d*.07);for(let k=1;k<=n;k++){const f=k/n,e=k<n?1:0;u=(u*.5+fxR(-j,j))*e;v=(v*.5+fxR(-j,j)+.012)*e;q=(q*.5+fxR(-j,j))*e;const X=a.x+(b.x-a.x)*f+u,Y=a.y+(b.y-a.y)*f+v,Z=a.z+(b.z-a.z)*f+q,l=L*fxR(.7,1.2);fxSpark(x,y,z,X-x,Y-y,Z-z,l,w,ARCO);fxSpark(X,Y,Z,x-X,y-Y,z-Z,l,w,ARCO);x=X;y=Y;z=Z}}
const ARCO={c:[.12,.5,2.3],st:1,gy:-1e4};
// hydraulic oil under pressure: amber drops
function fxOil(x,y,z,dx,dy,dz,n,sp){const gy=groundAt(x,z,y+1);n=fxQ(n);for(let k=0;k<n;k++){const s=sp*fxR(.45,1);fxSpark(x,y,z,dx*s+fxR(-.16,.16)*sp,dy*s+fxR(-.12,.2)*sp,dz*s+fxR(-.16,.16)*sp,fxR(.35,.75),fxR(.018,.04),{c:[1.5,.95,.42],wat:1,g:20,gy})}}
// ---- small machine parts that fly out of the joint: three shapes, one draw call each ----
const BIT_N=26,BITS=[];let bitI=0,BITM=null;
function bitInit(){if(BITS.length)return;BITM=stumpMat(0x3a3f47);for(const k of['gear','rod','claw']){const o=new THREE.InstancedMesh(stdGeo(k),BITM,BIT_N);o.frustumCulled=false;o.castShadow=false;o.count=0;o.visible=false;scene.add(o);const L=[];for(let i=0;i<BIT_N;i++)L.push({t:0,p:new V3(),v:new V3(),q:new Q4(),a:new V3(),w:0,s:1,gy:0});BITS.push({o,L})}}
function fxBits(x,y,z,d,n,sp,s){bitInit();const gy=groundAt(x,z,y+1);n=fxQ(n);for(let k=0;k<n;k++){const B=BITS[k%BITS.length],q=B.L[bitI++%BIT_N];q.t=fxR(2.2,3.6);q.p.set(x+fxR(-.2,.2),y+fxR(-.2,.2),z+fxR(-.2,.2));q.v.set(d.x*sp*fxR(.2,1)+fxR(-.4,.4)*sp,fxR(.2,.8)*sp,d.z*sp*fxR(.2,1)+fxR(-.4,.4)*sp);q.q.set(fxR(-1,1),fxR(-1,1),fxR(-1,1),fxR(-1,1)).normalize();q.a.set(fxR(-1,1),fxR(-1,1),fxR(-1,1)).normalize();q.w=fxR(6,20);q.s=s*fxR(.6,1.3);q.gy=gy;q.b=0}}
const _biM=new THREE.Matrix4(),_biQ=new Q4(),_biS=new V3();
function bitTick(dt){for(const B of BITS){let n=0;for(const q of B.L){if(q.t<=0)continue;q.t-=dt;if(q.b<3){q.v.y-=26*dt;q.p.addScaledVector(q.v,dt);q.q.premultiply(_biQ.setFromAxisAngle(q.a,q.w*dt));const g=q.gy+q.s*.45;if(q.p.y<g){q.p.y=g;if(q.v.y>-2.5)q.b=3;else{q.b++;q.v.y*=-.36;q.v.x*=.55;q.v.z*=.55;q.w*=.5}}}
      _biM.compose(q.p,q.q,_biS.setScalar(q.s*Math.min(1,q.t*3)));B.o.setMatrixAt(n++,_biM)}B.o.count=n;B.o.visible=n>0;if(n)B.o.instanceMatrix.needsUpdate=true}}
// ---- the moment of the cut and the seconds after it: sparks along the blade's way, arcs from end to end while they part, oil that comes in beats ----
const CUTS=[],_cu0=new V3(),_cu1=new V3(),_cu2=new V3();
function cutStart(T,S,L,dir,clean,dead){const c=_cu0;S.g.getWorldPosition(c);const s=S.s,q=dead?.45:1,dx=dir.x,dz=dir.z;CUTS.push({T,S,L,t:0,a:0,o:0,dead});
  fxFlash(c.x,c.y,c.z,1.5*s,.55,.1);fxLight(c.x,c.y,c.z,3,.3,30);fxAdd('boom',c.x,c.y,c.z,.62*s,.34,{f:[1,15],e:.8,a:.7});
  // a fan of molten metal the way the blade goes, slow heavy drops of it, and a burst all round
  fxSparks(c.x,c.y,c.z,dx,.18,dz,90*q,24,.32,.034);fxSparks(c.x,c.y,c.z,dx*.3,.5,dz*.3,46*q,11,.9,.03);const gy=groundAt(c.x,c.z,c.y+1);
  for(let k=fxQ(22*q);k>0;k--)fxSpark(c.x,c.y,c.z,dx*fxR(1,8)+fxR(-3,3),fxR(1,7),dz*fxR(1,8)+fxR(-3,3),fxR(.9,1.9),fxR(.045,.085),{gy,g:20,d:.3});
  fxBits(c.x,c.y,c.z,dir,(clean?15:20)*q,10,.075*s);fxOil(c.x,c.y,c.z,dx,.5,dz,16*q,9);
  for(let k=0;k<fxQ(4);k++)fxAdd('puff',c.x+fxR(-.3,.3)*s,c.y+fxR(-.2,.3)*s,c.z+fxR(-.3,.3)*s,s*fxR(.5,.9),fxR(.9,1.6),{v:[dx*fxR(.5,3),fxR(.4,1.4),dz*fxR(.5,3)],a:.6,c:[.15,.145,.14],wait:.03*k})}
function cutTick(dt){bitTick(dt);for(let i=CUTS.length-1;i>=0;i--){const Q=CUTS[i],S=Q.S,g=S.g;Q.t+=dt;if(Q.t>2.4||!g.parent){CUTS.splice(i,1);continue}
    g.updateWorldMatrix(true,false);g.getWorldPosition(_cu0);_cu1.copy(_UP).applyQuaternion(g.getWorldQuaternion(_cbq));_cu0.addScaledVector(_cu1,.22*S.s);
    if(Q.L&&Q.L.g.parent&&Q.t<.3){Q.a-=dt;if(Q.a<=0){Q.a=.03;cabTip(S,_cu2);const e=new V3();cabTip(Q.L,e);if(e.distanceTo(_cu2)<1.15*S.s)fxArc(_cu2,e,.011)}}
    Q.o-=dt;if(Q.o<=0&&!Q.dead){const b=Math.max(0,Math.sin(Q.t*11))*Math.exp(-Q.t*1.3);Q.o=.03;if(b>.15)fxOil(_cu0.x,_cu0.y,_cu0.z,_cu1.x,_cu1.y+.25,_cu1.z,4*b+1,7*b);if(Math.random()<Math.exp(-Q.t*2.2))fxSparks(_cu0.x,_cu0.y,_cu0.z,_cu1.x*.7,_cu1.y*.5+.1,_cu1.z*.7,3,7,.7,.026)}}}
// a torn end that lives on: it cools, its cables swing, now and then an arc jumps to the frame, oil drips, a thread of smoke
function stumpLive(S,dt,vis,live){S.t+=dt;S.m.userData.u.h.value=S.heat*(.62*Math.exp(-S.t*1.5)+.38*Math.exp(-S.t*.42));cabTick(S,dt,vis);if(!vis||!S.C.on)return;S.next-=dt;if(S.next>0)return;
  S.next=(live?.10:.3)+Math.random()*(live?.55:1.1)*(S.t<2?.4:1);cabTip(S,_cu2);const r=Math.random();
  if(r<.42){S.g.localToWorld(_cu1.set(fxR(-.14,.14),.2,fxR(-.14,.14)));fxArc(_cu2,_cu1,.014);fxSparks(_cu2.x,_cu2.y,_cu2.z,0,.15,0,6,4,1,.02);if(Math.random()<.4)try{bnoise(.05,.06,7000,4);tone(1800+Math.random()*900,.04,'square',.015,600)}catch(e){}}
  else if(r<.7)fxOil(_cu2.x,_cu2.y,_cu2.z,0,-.2,0,1,1.5);
  else if(S.t<9)fxAdd('puff',_cu2.x,_cu2.y,_cu2.z,.34*S.s,1.3,{v:[fxR(-.2,.2),.7,fxR(-.2,.2)],a:.34,c:[.16,.155,.15]})}
function stumpTick(F,dt){const H=F.H;if(!H.STUMPS||!H.STUMPS.length)return;for(const S of H.STUMPS)stumpLive(S,dt,H.root.visible&&F.P.mode==='robot',F.P.hp>0)}
// ---- the limb that was cut off: a rigid body on its outermost points; it hits the ground, rolls out, and lies there smoking ----
function limbBody(d){const g=d.g,P=[],v=new V3(),c=new V3();g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),M=new THREE.Matrix4(),sc=g.scale.x;let n=0;const all=[];
  g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position||d.S&&o===d.S.C.o)return;let q=o;while(q&&q!==g){if(!q.visible)return;if(d.S&&q===d.S.g)return;q=q.parent}const A=o.geometry.attributes.position,k=Math.max(1,A.count/60|0);M.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<A.count;i+=k){v.fromBufferAttribute(A,i).applyMatrix4(M);all.push(v.clone());c.add(v);n++}});if(!n)return null;c.multiplyScalar(1/n);
  let I=0;for(const p of all)I+=p.distanceToSquared(c);I=I/n*sc*sc*.7+.02;
  for(let i=0;i<18;i++){const y=1-(i+.5)/9,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.4;v.set(Math.cos(a)*r,y,Math.sin(a)*r);let b=null,m=-1e9;for(const p of all){const e=p.dot(v);if(e>m){m=e;b=p}}if(!P.includes(b))P.push(b)}
  return{c:c.multiplyScalar(sc),P:P.map(p=>p.clone().multiplyScalar(sc).sub(c)),I,x:c.clone().applyQuaternion(g.quaternion).add(g.position),gt:0,q:0}}
const _lb0=new V3(),_lb1=new V3(),_lb2=new V3(),_lb3=new V3(),_lbq=new Q4();
function limbStep(d,dt){const B=d.B,g=d.g,v=d.v,w=d.w,n=Math.max(1,Math.min(4,Math.ceil(dt*90))),h=Math.min(dt,.05)/n;
  B.gt-=dt;if(B.gt<=0){B.gt=.08;d.gy=groundAt(B.x.x,B.x.z,B.x.y+1);const s=Math.hypot(v.x,v.z);if(s>1.5){_lb0.set(v.x/s,0,v.z/s);let r=9;try{r=rayDist(B.x,_lb0,2)}catch(e){}if(r<1){v.x*=-.35;v.z*=-.35;w.multiplyScalar(.6)}}}
  for(let i=0;i<n;i++){v.y-=26*h;B.x.addScaledVector(v,h);const a=w.length();if(a>.001)g.quaternion.premultiply(_lbq.setFromAxisAngle(_lb0.copy(w).multiplyScalar(1/a),a*h)).normalize();let low=0,hit=0;
    for(const p of B.P){const r=_lb1.copy(p).applyQuaternion(g.quaternion),y=B.x.y+r.y-d.gy;if(y>=0)continue;low=Math.min(low,y);_lb2.crossVectors(w,r).add(v);const vn=_lb2.y;if(vn>=0)continue;hit=Math.max(hit,-vn);
      const kn=1+(r.x*r.x+r.z*r.z)/B.I,j=-(1+(vn<-3?.28:0))*vn/kn;v.y+=j;w.x-=r.z*j/B.I;w.z+=r.x*j/B.I;// up along y at r: r x (0,j,0)
      const vt=Math.hypot(_lb2.x,_lb2.z);if(vt>1e-3){const f=Math.min(.55*j,vt/(1+r.lengthSq()/B.I)),fx=-_lb2.x/vt*f,fz=-_lb2.z/vt*f;v.x+=fx;v.z+=fz;w.x+=r.y*fz/B.I;w.y+=(r.z*fx-r.x*fz)/B.I;w.z-=r.y*fx/B.I}}
    if(low<0){B.x.y-=low*.7;const k=Math.exp(-2.2*h);w.multiplyScalar(k);if(hit>4&&!d.hitN){d.hitN=1}if(hit>4&&(d.ht||0)<=0){d.ht=.16;const s=Math.min(1,hit/14);fxDust(B.x.x,d.gy+.05,B.x.z,1.2+2.2*s,.8);fxSparks(B.x.x,d.gy+.15,B.x.z,v.x*.04,.35,v.z*.04,20*s+5,8,.9);try{clank(120+Math.random()*90,0,.16*s+.05);clank(300+Math.random()*200,.04,.1*s)}catch(e){}}
      if(v.length()<.55&&a<.7)B.q+=h;else B.q=0;if(B.q>.22){d.land=0;v.set(0,0,0);w.set(0,0,0)}}}
  d.ht=(d.ht||0)-dt;g.position.copy(B.x).sub(_lb3.copy(B.c).applyQuaternion(g.quaternion))}
function limbTick(d,dt){const S=d.S;if(d.land<0&&d.t<6)limbStep(d,dt);else if(d.land<0)d.land=0;else d.land+=dt;
  if(d.land<0&&d.t<1.6&&(d.sm=(d.sm||0)-dt)<=0){d.sm=.045;S.g.getWorldPosition(_cu0);fxAdd('puff',_cu0.x,_cu0.y,_cu0.z,.42*S.s,fxR(.7,1.2),{v:[d.v.x*.15,.5,d.v.z*.15],a:.42,c:[.15,.145,.14]});fxSparks(_cu0.x,_cu0.y,_cu0.z,-d.v.x*.03,.1,-d.v.z*.03,2,5,.8,.024)}
  stumpLive(S,dt,true,false);
  // it lies there; it goes when nobody looks, or in the end anyway
  if(d.land>7&&!d.end){_cu0.copy(d.g.position).project(camera);if(Math.abs(_cu0.x)>1.15||_cu0.z>1||d.land>16)d.end=1e-3}
  if(d.end){d.end+=dt;const k=Math.max(0,1-d.end/.6);d.g.scale.copy(d.sc).multiplyScalar(k);if(d.end>=.6)return true}return false}
