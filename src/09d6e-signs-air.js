// ---------- map 2: small coloured signs on the towers and rows of flying cars (V354) ----------
// Models: tools/showroom-blender/b230_signs.py. Signs hang on the places measured there (meta.slots): the whole back meets the wall and no
// rib comes through the face. The lit faces of every sign in the city are two still instanced meshes (2 or 4 triangles a sign), bodies
// and rims only near the camera. A sign's picture is drawn by its shader from its size: a lit panel or a dark one with a few plain bars.
// Cars: every air lane is a table of points 8 m apart; a car is a place on its lane that moves with the clock. No simulation, no
// colliders; models only in view, one point cloud for all their lamps.
const SGN={lit:[],by:[],P:null,n:0,fr:[],R0:480,last:null,u:{value:3400},c:{value:new THREE.Vector2()}},AIR={L:[],C:[],T:[],pts:null,R0:260,R1:1700,on:true,fr:new THREE.Frustum(),m:new THREE.Matrix4(),sp:new THREE.Sphere()};
// ---- signs ----
const SG_COL=[[.10,.86,.95],[.10,.86,.95],[.06,.60,.82],[1.,.50,.10],[1.,.50,.10],[1.,.12,.42],[1.,.12,.08],[.30,.92,.56],[.60,.72,1.]];
function sgFace(){const m=new THREE.MeshBasicMaterial({toneMapped:false});m.extensions={derivatives:true};
  m.onBeforeCompile=s=>{s.uniforms.uSR=SGN.u;s.uniforms.uSC=SGN.c;s.vertexShader='uniform float uSR;uniform vec2 uSC;varying vec2 vS,vZ;varying float vR;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {vec3 a=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     #ifdef SG_BLADE
     vZ=vec2(a.z*.62,a.y*.96);vS=vec2((position.z-.65)/.62,position.y/.96);
     #else
     vZ=a.xy*.94;vS=position.xy/.94;
     #endif
     vec2 w=instanceMatrix[3].xz;vR=floor(fract(sin(dot(w,vec2(.129,.782)))*437.58+instanceMatrix[3].y*.137)*256.);
     // gone before the tower that carries it
     if(length(w-uSC)>uSR)transformed=vec3(0.);}`);
    s.fragmentShader='varying vec2 vS,vZ;varying float vR;float sgR;float sgH(vec2 p){return fract(sin(dot(p,vec2(41.3,28.1))+sgR*1.37)*4375.85);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {sgR=floor(vR+.5);vec2 m=vS*vZ;float up=step(vZ.x,vZ.y),s=min(vZ.x,vZ.y);vec2 q=up>.5?vec2(m.x,m.y):vec2(m.y,m.x),z=up>.5?vZ:vZ.yx;// q.y runs along the sign
     float aa=max(max(fwidth(m.x),fwidth(m.y)),1e-3),kind=fract(sgR*.3819),lit;
     // a row of cells, each with two or three bars: plain shapes, no letters
     float n=max(1.,floor(z.y/s*.95)),cy=(q.y/z.y+.5)*n,id=floor(cy);vec2 c=vec2(q.x/s,(fract(cy)-.5)*z.y/n/s);float g=0.,h1=sgH(vec2(id,1.)),h2=sgH(vec2(id,2.)),h3=sgH(vec2(id,3.)),e=aa/s;
     #define BAR(o,w) (smoothstep(w.x+e,w.x-e,abs(c.x-o.x))*smoothstep(w.y+e,w.y-e,abs(c.y-o.y)))
     g=max(g,BAR(vec2(0.,.27),vec2(.3*(.55+.45*h1),.05)));g=max(g,BAR(vec2((h2-.5)*.3,-.27),vec2(.24,.05)));g=max(g,BAR(vec2(h3>.5?.22:-.22,0.),vec2(.05,.26)));if(h1>.35)g=max(g,BAR(vec2(h3>.5?-.06:.08,.02),vec2(.2,.045)));
     float far=clamp(aa*2.6/s*4.-.35,0.,1.);g=mix(g,.36,far);
     vec2 b=vZ*.5-abs(m);float ed=min(b.x,b.y)/s,rim=smoothstep(.035-e,.035+e,ed)*(1.-smoothstep(.07-e,.07+e,ed));rim=mix(rim,.3,far);
     float pan=.86+.14*vS.y;// lit from the top
     lit=kind<.38?mix(.92*pan,.08,g*(1.-.6*far)):kind<.8?max(.05+g*1.05,rim*.8):max(.6*pan*step(.5,fract(cy*.5)),max(rim*.7,.07+.6*g*(1.-far)));
     diffuseColor.rgb*=lit;}`).replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replace('mix( gl_FragColor.rgb, fogColor, fogFactor )','mix( gl_FragColor.rgb, fogColor, fogFactor*.75 )'))};
  return m}
function*sgBuild(G){const D=bcData(),MP=shMatsP(),SL=D.b230.meta.slots,LI=[[],[]];let sd=3571;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},M=new THREE.Matrix4(),N=new THREE.Matrix4(),c=new THREE.Color();
  // which signs: more on the big towers and near the plaza
  for(let i=0;i<TW.P.length;i++){if(i%300===299)yield;const p=TW.P[i],t=TW.T[p.k],S=SL[t.bl],r=Math.hypot(p.x-OW2X,p.z-OW2Z),hue=Math.floor(rnd()*SG_COL.length);if(!S.length)continue;
    let n=Math.round((4.5+t.cls*5.5)*(r<2400?1.25:.85)*(.5+rnd()));const o=Math.floor(rnd()*S.length),st=[1,3,5,7][Math.floor(rnd()*4)],us=new Set();
    M.set(p.c*p.sx,0,p.s*p.sx,p.x-OW2X,0,p.sy,0,0,-p.s*p.sx,0,p.c*p.sx,p.z-OW2Z,0,0,0,1);
    for(let e=0;e<S.length&&n>0;e++){const j=(o+e*st)%S.length;if(us.has(j))continue;us.add(j);const [kd,k,u,y,d,dp,w,h]=S[j],a=k*PI/2,nx=-Math.sin(a),nz=-Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a);
      // x of the sign along the wall, z out of it
      N.set(-rx*w,0,nx*dp,rx*u+nx*d,0,h,0,y,-rz*w,0,nz*dp,rz*u+nz*d,0,0,0,1);N.premultiply(M);const C=SG_COL[rnd()<.45?hue:Math.floor(rnd()*SG_COL.length)],b=.8+rnd()*.35;LI[kd].push([N.elements.slice(),c.setRGB(C[0]*b,C[1]*b,C[2]*b).toArray(),i]);n--}}
  yield;const g=SGN.G=new THREE.Group();G.add(g);SGN.LI=LI;SGN.n=LI[0].length+LI[1].length;const fm=[twMetal(MP.gun,0x181d22,0),twMetal(MP.steel,0x3a4148,0)];
  ['b230','b231'].forEach((b,q)=>{const L=LI[q],n=L.length;SGN.fr[q]=[];const A=new THREE.InstancedBufferAttribute(new Float32Array(n*16),16),B=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);L.forEach((o,i)=>{A.array.set(o[0],i*16);B.array.set(o[1],i*3)});
    const cap=Math.min(n,1200),A2=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16),W=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);A2.setUsage(THREE.DynamicDrawUsage);
    for(const m of D[b].parts[0].mats){const lit=m.m==='glowA',mt=lit?sgFace():fm[m.m==='steel'?1:0];if(lit){if(q)mt.defines={SG_BLADE:1};mt.customProgramCacheKey=()=>'sg'+q}
      let ge=shGeo(D[b],m);if(lit){ge=ge.clone();ge.attributes.color.array.fill(255);A.setUsage(THREE.DynamicDrawUsage);B.setUsage(THREE.DynamicDrawUsage)}const I=new THREE.InstancedMesh(ge,mt,lit?n:cap);I.instanceMatrix=lit?A:A2;I.instanceColor=lit?B:W;I.frustumCulled=false;I.position.set(OW2X,0,OW2Z);I.receiveShadow=false;g.add(I);I.count=0;I.visible=false;if(lit)SGN.lit[q]={I,A,B,k:0};else SGN.fr[q].push(I)}
    L.forEach(o=>{const t=SGN.by[o[2]]||(SGN.by[o[2]]=[[],[]]);t[q].push(o)});
    SGN.fr[q].cap=cap;SGN.fr[q].A=A2})}
// the lit faces of tower n, put into the lists together with it (09d6c)
function sgPut(n,up){const T=SGN.by[n];if(T)for(let q=0;q<2;q++){const l=SGN.lit[q];for(const o of T[q]){const k=l.k++;l.A.array.set(o[0],k*16);l.B.array.set(o[1],k*3);if(up){occUp(l.A,k,16);occUp(l.B,k,3)}}if(up){l.I.count=l.k;l.I.visible=l.k>0}}}
function sgShow(){for(const l of SGN.lit){if(l.k)for(const [A,n] of[[l.A,16],[l.B,3]]){A.updateRange.offset=0;A.updateRange.count=l.k*n;A.needsUpdate=true}l.I.count=l.k;l.I.visible=l.k>0}}
// bodies near the camera, refilled when the towers' lists are
function sgTick(){if(SGN.G)SGN.c.value.set(camera.position.x-OW2X,camera.position.z-OW2Z);if(!SGN.G||SGN.last===TW.last)return;SGN.last=TW.last;SGN.u.value=TW.R1*GOV.far()-70;const c=camera.position,x=c.x-OW2X,z=c.z-OW2Z,R=SGN.R0*SGN.R0;
  for(let q=0;q<2;q++){const F=SGN.fr[q],a=F.A.array;let n=0;for(const o of SGN.LI[q]){const e=o[0],dx=e[12]-x,dy=e[13]-c.y,dz=e[14]-z;if(dx*dx+dy*dy+dz*dz<R&&n<F.cap)a.set(e,16*n++)}
    F.A.updateRange.count=n*16;if(n)F.A.needsUpdate=true;for(const I of F){I.count=n;I.visible=n>0}}}
// ---- air lanes ----
// four pairs come in over an open avenue, bend round the plaza and leave over the next one; the others are straight, tangent to the plaza,
// along lines where nothing reaches as high (searched and checked against every tower, building, road and mast of the plan)
// straight ones: [heading of the nearest point, its distance, height]; the way back runs 24 m above
const AIR_S=[[4.642,2232,464],[2.859,2242,506],[5.977,2124,524],[1.871,2263,578],[1.347,2270,465],[0.28,2021,618],[5.203,4047,178],[0.563,3284,289],[2.725,4176,291],[1.421,4199,331],[5.16,3137,330],[1.998,3170,372],[3.721,3317,413],[5.774,4127,370]];
function airLane(P,v,gap,o={}){// P: points; a smooth line through them, cut into steps of 8 m
  const K=new THREE.CatmullRomCurve3(P,!!o.loop,'centripetal'),len=K.getLength(),n=Math.round(len/8);K.arcLengthDivisions=n*2;K.updateArcLengths();const T=new Float32Array((n+1)*3),q=new V3();for(let i=0;i<=n;i++){K.getPointAt(i/n,q);T[i*3]=q.x;T[i*3+1]=q.y;T[i*3+2]=q.z}
  AIR.L.push({T,n,len:n*8,v,gap,mix:o.mix||0,loop:!!o.loop})}
function airPlan(){const at=(k,r,l,y)=>{const a=k*PI/4;return new V3(Math.sin(a)*r+Math.cos(a)*l,y,Math.cos(a)*r-Math.sin(a)*l)},pol=(a,r,y)=>new V3(Math.sin(a)*r,y,Math.cos(a)*r);
  for(let k=0;k<8;k+=2)for(const [l,dy,R,rev,v] of[[26,0,1190,0,62],[54,46,1290,1,74]]){const y0=478+dy+k*3,lo=246+dy*.6,P=[at(k,5000,l,lo),at(k,4300,l,lo),at(k,3500,l,lo),at(k,2900,l,lo+30),at(k,2300,l,y0-110),at(k,1800,l,y0-20),at(k,1590,l*1.3,y0)],a=k*PI/4;
    for(const [d,r] of[[.13,R+190],[.3,R+50],[.52,R],[PI/4,R-10],[PI/2-.52,R],[PI/2-.3,R+50],[PI/2-.13,R+190]])P.push(pol(a+d,r,y0));
    P.push(at(k+2,1590,-l*1.3,y0));for(const [r,y] of[[1800,y0-20],[2300,y0-110],[2900,lo+30],[3500,lo],[4300,lo],[5000,lo]])P.push(at(k+2,r,-l,y));if(rev)P.reverse();airLane(P,v,96,{mix:rev?.3:.12})}
  // two rows circle the tower outside the petals: the backdrop of the fights on the avenue
  for(const [R,y,rv,v] of[[900,447,0,58],[952,474,1,70]]){const P=[];for(let i=0;i<24;i++)P.push(pol((rv?-i:i)*PI/12,R,y));airLane(P,v,R*2*PI/(rv?50:44),{mix:.22,loop:true})}
  AIR_S.forEach(([a,d,y],i)=>{const far=d>3000,e=(rv,h)=>{const P=[];for(let s=-4000;s<=4000;s+=1000)P.push(new V3(Math.sin(a)*d+Math.cos(a)*s,h,Math.cos(a)*d-Math.sin(a)*s));if(rv)P.reverse();airLane(P,rv?82:68,far?120:104,{mix:i%3===0?.45:.2})};e(0,y);e(1,y+24)})}
const AIR_TINT=[0x8b9299,0x5c646c,0x3b4046,0x7a3a2e,0x2f4a5c,0x8a6a3c];
function airBuild(G){const D=bcData();airPlan();let sd=8087;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},c=new THREE.Color(),mt=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.36,envMapIntensity:.7});
  // a little of the city's glow from below, or they would be black against the haze
  mt.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.12,.15,.17);')};mt.customProgramCacheKey=()=>'air';
  for(const [b,L] of[['b232',13],['b233',24],['b234',43]])AIR.T.push({b,L,l:[null,null],n:[0,0],tot:0});
  // rows: even gaps with a little play, and now and then an empty stretch
  AIR.L.forEach((l,li)=>{const hole=2+Math.floor(rnd()*3);for(let s=rnd()*l.gap,i=0;s<l.len-(l.loop?l.gap*.8:60);i++){const u=rnd(),k=u<l.mix*.3?2:u<l.mix?1:0;if(Math.floor(i/9)%(hole+1)!==hole){AIR.C.push([li,s,k,AIR.T[k].tot]);AIR.T[k].tot++}s+=l.gap*(.86+rnd()*.28)+(k===2?26:0)}});
  const g=AIR.G=new THREE.Group();G.add(g);for(const t of AIR.T){t.tint=new Float32Array(t.tot*3);for(let i=0;i<t.tot;i++)c.setHex(AIR_TINT[Math.floor(rnd()*(t.L>40?3:6))]).multiplyScalar(.8).toArray(t.tint,i*3);
    [t.b,t.b+'_l'].forEach((nm,q)=>{const cap=q?t.tot:Math.min(t.tot,60),A=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16),B=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3),W=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);A.setUsage(THREE.DynamicDrawUsage);B.setUsage(THREE.DynamicDrawUsage);
      const ms=ow2BFar(D[nm]).map(([ge,m])=>{const lit=m===OW2BL.FM.g,I=new THREE.InstancedMesh(ge,lit?m:mt,cap);I.instanceMatrix=A;I.instanceColor=lit?W:B;I.count=0;I.visible=false;I.frustumCulled=false;I.position.set(OW2X,0,OW2Z);g.add(I);return I});t.l[q]={A,B,cap,ms}})}
  // lamps: one point a car, white from the front and red from behind, never smaller than a pixel and a half
  const n=AIR.C.length,ge=new THREE.BufferGeometry(),p=new THREE.BufferAttribute(new Float32Array(n*3),3),d=new THREE.BufferAttribute(new Float32Array(n*4),4);p.setUsage(THREE.DynamicDrawUsage);d.setUsage(THREE.DynamicDrawUsage);ge.setAttribute('position',p);ge.setAttribute('dir',d);
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uH:{value:900},uF:{value:4000}},
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 dir;uniform float uH,uF;varying vec3 vC;varying float vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 e=normalize(cameraPosition-w.xyz);float f=dot(dir.xyz,e);w.xyz+=dir.xyz*(dir.w*.5+.4)*(f>0.?1.:-1.);w.y+=.25+dir.w*.05;vec4 q=viewMatrix*w;float d=max(-q.z,1.),px=uH*(3.4+dir.w*.1)/d;vC=(f>0.?vec3(1.,.90,.74):vec3(1.,.17,.09))*(.35+.65*abs(f))*min(1.,px/7.+.45)*exp(-d/uF)*step(.5,dir.w);gl_PointSize=clamp(px,4.,40.);vP=min(1.,7./gl_PointSize);gl_Position=projectionMatrix*q;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying vec3 vC;varying float vP;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-r);gl_FragColor=vec4(vC*(a*a*(.2+.9*a*a)+smoothstep(.45,.2,r)*.9*vP),1.);}'});
  const o=AIR.pts=new THREE.Points(ge,pm);o.frustumCulled=false;o.renderOrder=3;o.position.set(OW2X,0,OW2Z);g.add(o);AIR.P=p;AIR.D=d;AIR.pm=pm}
function airTick(){if(!AIR.G)return;const c=camera.position,cx=c.x-OW2X,cy=c.y,cz=c.z-OW2Z,F=GOV.far(),R1=AIR.R1*F,R=6200*F,P=AIR.P.array,D=AIR.D.array,T=AIR.T,sp=AIR.sp;AIR.pm.uniforms.uH.value=renderer.domElement.height;
  camera.updateMatrixWorld();AIR.fr.setFromProjectionMatrix(AIR.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const t of T)t.n[0]=t.n[1]=0;
  for(let i=0;i<AIR.C.length;i++){const C=AIR.C[i],l=AIR.L[C[0]],t=T[C[2]],q=l.T,s=(C[1]+l.v*time)%l.len,f=s/8,k=Math.min(l.n-1,Math.floor(f)),u=f-k,a=k*3,x=q[a]+(q[a+3]-q[a])*u,y=q[a+1]+(q[a+4]-q[a+1])*u,z=q[a+2]+(q[a+5]-q[a+2])*u;
    const dx=x-cx,dy=y-cy,dz=z-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;
    // heading: smoothed over the steps on either side (a loop goes on past its seam)
    const L=l.loop,b=(L?(k+l.n-1)%l.n:Math.max(0,k-1))*3,e=(L?(k+2)%l.n:Math.min(l.n,k+2))*3;let hx=q[e]-q[b],hy=q[e+1]-q[b+1],hz=q[e+2]-q[b+2];const h=1/Math.sqrt(hx*hx+hy*hy+hz*hz);hx*=h;hy*=h;hz*=h;
    // they grow out of nothing at a lane's ends, far away in the haze, and make way for the camera
    const w=(l.loop?1:Math.min(1,s/160,(l.len-s)/160))*clamp((d-t.L*.6-4)/10,0,1);D[i*4]=hx;D[i*4+1]=hy;D[i*4+2]=hz;D[i*4+3]=d<R&&w>.3?t.L*w:0;if(d>R1||w<=.01)continue;
    sp.center.set(x+OW2X,y,z);sp.radius=t.L*.6;if(!AIR.fr.intersectsSphere(sp))continue;const nr=d<AIR.R0+t.L*3&&t.n[0]<t.l[0].cap?0:1,o=t.n[nr]++,A=t.l[nr].A.array,B=t.l[nr].B.array,j=o*16,hl=Math.sqrt(hx*hx+hz*hz),rx=hz/hl,rz=-hx/hl;
    // lean into the bends
    const g=(L?(k+l.n-6)%l.n:Math.max(0,k-6))*3,m=(L?(k+7)%l.n:Math.min(l.n,k+7))*3,bx=q[m]+q[g]-2*x,bz=q[m+2]+q[g+2]-2*z,ln=clamp((bx*rx+bz*rz)*.09,-.42,.42)*(L||(k>6&&k<l.n-7)?1:0),cl=Math.cos(ln),sl=Math.sin(ln);
    // right (rx,0,rz), nose (hx,hy,hz), up = nose x right
    const ux=hy*rz,uy=hz*rx-hx*rz,uz=-hy*rx;A[j]=(rx*cl-ux*sl)*w;A[j+1]=-uy*sl*w;A[j+2]=(rz*cl-uz*sl)*w;A[j+3]=0;A[j+4]=(ux*cl+rx*sl)*w;A[j+5]=uy*cl*w;A[j+6]=(uz*cl+rz*sl)*w;A[j+7]=0;A[j+8]=hx*w;A[j+9]=hy*w;A[j+10]=hz*w;A[j+11]=0;A[j+12]=x;A[j+13]=y;A[j+14]=z;A[j+15]=1;
    const v=C[3]*3;B[o*3]=t.tint[v];B[o*3+1]=t.tint[v+1];B[o*3+2]=t.tint[v+2]}
  AIR.P.needsUpdate=AIR.D.needsUpdate=true;for(const t of T)for(let q=0;q<2;q++){const L=t.l[q],n=t.n[q];for(const I of L.ms){I.count=n;I.visible=n>0}if(n){L.A.updateRange.count=n*16;L.B.updateRange.count=n*3;L.A.needsUpdate=L.B.needsUpdate=true}}}
