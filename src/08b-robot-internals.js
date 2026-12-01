// ---------- exposed internal mechanics (movie-style): gears, pistons, coil springs, ribbed hoses, spine, cables ----------
// Kit meshes come from Blender (tools/blender_robot.py, keys 'k...'). They hang on the skeleton bones and are only shown
// in robot form (folded inside the car they would poke through the shell). Each bone's pieces are merged per material.
const mInBrass=std(0x7a5a2c,.9,.42),mInCopper=std(0x7a3f22,.8,.45),mInHose=std(0x17181b,.2,.78),mInSteel=std(0x50565f,.9,.36);
const _iq=new Q4(),_iy=new V3(0,1,0);
function addInternals(bn,o){if(!blendGeo('kgear'))return[];const out=[],G=new Map();
  const holder=b=>{let h=G.get(b);if(!h){h=new THREE.Group();h.name='internals';b.add(h);G.set(b,h);out.push(h)}return h};
  const put=(name,b,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,mat=mGun)=>{const g=blendGeo('k'+name);if(!g)return null;const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);holder(b).add(m);return m};
  // a part stretched between two points of the same bone (unit kit pieces run along y)
  const span=(name,b,a,c,r,mat)=>{const A=new V3(...a),C=new V3(...c),d=C.clone().sub(A),L=d.length();const m=put(name,b,(A.x+C.x)/2,(A.y+C.y)/2,(A.z+C.z)/2,r,L,r,0,0,0,mat);if(m){_iq.setFromUnitVectors(_iy,d.normalize());m.quaternion.copy(_iq)}return m};
  const gear=(b,x,y,z,r,mat=mInSteel,axis='x')=>put('gear',b,x,y,z,r,r,r,axis==='z'?PI/2:0,0,axis==='x'?PI/2:0,mat);
  const LK=o.LK,LF=o.LF;
  // hips: big joint gears outside the hip sockets
  for(const s of[1,-1]){gear(bn.hips,s*.8,-.16,0,.27);gear(bn.hips,s*.84,-.02,.2,.13,mInBrass)}
  // waist: segmented spine at the back, belly pistons, side cable bundles
  for(let i=0;i<3;i++)put('vert',bn.waist,0,.02+i*.15,-.3,.19,.19,.19,0,0,0,mInSteel);
  span('piston',bn.waist,[0,-.04,-.3],[0,.44,-.3],.045,mChrome);
  for(const s of[1,-1]){span('piston',bn.waist,[s*.3,-.08,.22],[s*.26,.44,.26],.05,mGun);span('cable',bn.waist,[s*.45,-.12,-.02],[s*.52,.46,-.08],.08,mInHose)}
  // chest: gear clusters in the arm pits, rib pistons down the sides, hoses up the back
  for(const s of[1,-1]){gear(bn.chest,s*.98,.42,-.12,.21);gear(bn.chest,s*1.0,.22,.05,.12,mInBrass);
    span('piston',bn.chest,[s*.86,.1,.18],[s*.74,.7,.26],.05,mChrome);span('hose',bn.chest,[s*.32,.18,-.46],[s*.22,.94,-.42],.075,mInHose);
    span('cable',bn.chest,[s*.5,.05,-.38],[s*.62,.8,-.3],.06,mInCopper)}
  // neck: a ring of ribbed hoses
  for(const [x,z] of[[.13,.07],[-.13,.07],[.11,-.1],[-.11,-.1]])span('hose',bn.neck,[x,-.06,z],[x*.7,.24,z*.7],.035,mInHose);
  for(const s of[1,-1]){
    // shoulder: large drive gear on the outside, a small one meshing below it, a hose down the back of the arm
    gear(bn.sh[s],s*.4,0,0,.3);gear(bn.sh[s],s*.44,-.25,.16,.15,mInBrass);put('servo',bn.sh[s],-s*.22,-.08,-.2,.11,.11,.11,0,0,PI/2,mGun);
    span('hose',bn.sh[s],[0,-.12,-.27],[0,-.66,-.24],.06,mInHose);
    // elbow: gear + forearm pistons
    gear(bn.el[s],s*.36,0,0,.2);span('piston',bn.el[s],[s*.22,-.1,-.3],[s*.2,-.62,-.28],.045,mChrome);span('cable',bn.el[s],[-s*.24,-.08,-.26],[-s*.22,-.6,-.24],.05,mInCopper);
    // thigh: outer drive piston + inner hose, hip servo
    span('piston',bn.th[s],[s*.4,-.12,.04],[s*.38,-LK+.22,.04],.07,mChrome);span('hose',bn.th[s],[-s*.3,-.1,-.22],[-s*.28,-LK+.22,-.22],.06,mInHose);
    put('servo',bn.th[s],0,-.18,-.36,.13,.13,.13,PI/2,0,0,mGun);
    // knee gear; the calf carries a coil-spring shock absorber
    gear(bn.kn[s],s*.44,0,0,.25);gear(bn.kn[s],s*.46,-.24,-.12,.12,mInBrass);
    span('spring',bn.kn[s],[0,-.16,-.5],[0,-LF+.24,-.46],.13,mInBrass);span('piston',bn.kn[s],[0,-.12,-.5],[0,-LF+.2,-.46],.04,mChrome);
    span('cable',bn.kn[s],[s*.36,-.15,-.2],[s*.34,-LF+.3,-.25],.05,mInHose);
    // ankle
    gear(bn.ft[s],s*.38,.02,0,.18)}
  for(const h of out)mergeMeshes(h);
  for(const h of out)h.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.userData.keep=true}});
  return out}
// conforming refinement: weld, then split every edge longer than T at its midpoint (the same split is used by both
// triangles sharing the edge, so bending the result never opens cracks)
function refineGeo(g0,T){const src=g0.index?g0.toNonIndexed():g0,A=src.attributes.position.array,P=[],I=[],key=new Map();
  for(let i=0;i<A.length;i+=3){const k=Math.round(A[i]*1e4)+','+Math.round(A[i+1]*1e4)+','+Math.round(A[i+2]*1e4);let v=key.get(k);if(v===undefined){v=P.length/3;key.set(k,v);P.push(A[i],A[i+1],A[i+2])}I.push(v)}
  let tri=I;const T2=T*T;
  for(let pass=0;pass<6;pass++){const mid=new Map();let any=false;const out=[];
    const len2=(a,b)=>(P[a*3]-P[b*3])**2+(P[a*3+1]-P[b*3+1])**2+(P[a*3+2]-P[b*3+2])**2;
    const M=(a,b)=>{if(len2(a,b)<=T2)return -1;const k=a<b?a+'_'+b:b+'_'+a;let m=mid.get(k);if(m===undefined){m=P.length/3;P.push((P[a*3]+P[b*3])/2,(P[a*3+1]+P[b*3+1])/2,(P[a*3+2]+P[b*3+2])/2);mid.set(k,m)}return m};
    for(let t=0;t<tri.length;t+=3){let a=tri[t],b=tri[t+1],c=tri[t+2];const ab=M(a,b),bc=M(b,c),ca=M(c,a),n=(ab>=0)+(bc>=0)+(ca>=0);
      if(!n){out.push(a,b,c);continue}any=true;
      if(n===3){out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);continue}
      // rotate so the split pattern starts at edge a-b
      let e=[ab,bc,ca],v=[a,b,c];while(n===1?e[0]<0:!(e[0]>=0&&e[1]>=0)){e=[e[1],e[2],e[0]];v=[v[1],v[2],v[0]]}
      if(n===1)out.push(v[0],e[0],v[2],e[0],v[1],v[2]);
      else out.push(e[0],v[1],e[1],v[0],e[0],e[1],v[0],e[1],v[2])}
    tri=out;if(!any)break}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(tri);return g}
// ---------- curved car body ----------
// The shell is built from flat extrusions; one smooth deformation field in car space bends every panel together, so the
// car gets a crowned roof, rounded corners, swelling flanks and an inward-leaning glasshouse with no gaps between parts.
function curveShell(parts,wheels,MIX,root){const WH=new Set();for(const e of wheels){const g=e.w&&e.w.g;if(g)g.traverse(o=>WH.add(o))}
  root.updateMatrixWorld(true);const items=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;const _v=new V3();
  for(const p of parts){const g=p.g;g.updateMatrixWorld(true);const gi=new THREE.Matrix4().copy(g.matrixWorld).invert();
    g.traverse(o=>{if(!o.isMesh||WH.has(o)||!o.geometry||o.material.map)return;o.updateMatrixWorld(true);const M=new THREE.Matrix4().multiplyMatrices(p.carM,new THREE.Matrix4().multiplyMatrices(gi,o.matrixWorld));
      items.push([o,M]);const P=o.geometry.attributes.position;for(let i=0;i<P.count;i+=3){_v.fromBufferAttribute(P,i).applyMatrix4(M);x0=Math.min(x0,_v.x);x1=Math.max(x1,_v.x);y0=Math.min(y0,_v.y);y1=Math.max(y1,_v.y);z0=Math.min(z0,_v.z);z1=Math.max(z1,_v.z)}})}
  if(!items.length)return;const hw=(x1-x0)/2,cx=(x0+x1)/2,cz=(z0+z1)/2,hl=(z1-z0)/2,H=y1-y0,belt=y0+H*(MIX?.62:.5),k=MIX?.45:1;
  const F=v=>{const xn=(v.x-cx)/hw,zn=(v.z-cz)/hl,yn=(v.y-y0)/H,z4=zn*zn*zn*zn,ax=Math.min(1,Math.abs(xn));
    let sx=1-.17*k*z4;// plan view: the ends pinch in
    sx*=1+.075*k*(1-zn*zn)*Math.exp(-(((yn-.45)/.22)**2));// flanks swell at the shoulder line
    if(v.y>belt)sx*=1-.3*k*Math.min(1,(v.y-belt)/(y1-belt));// tumblehome: the glasshouse leans in
    v.x=cx+(v.x-cx)*sx;
    v.y+=.13*k*(1-ax*ax)*Math.max(0,yn-.55)/.45*H*.5;// crowned roof / hood
    v.y-=.3*k*z4*Math.max(0,yn-.3)*H*.4;// nose and tail roll down
    v.z-=Math.sign(v.z-cz)*.38*k*ax*ax*Math.max(0,Math.abs(zn)-.55)/.45*hl*.25};// corners swept back in plan
  for(const [o,M] of items){const big=(()=>{const b=new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position),s=new V3();b.getSize(s);return Math.max(s.x,s.y,s.z)})(),
      g=big>.45?refineGeo(o.geometry,MIX?.7:.5):o.geometry.clone(),Mi=new THREE.Matrix4().copy(M).invert(),P=g.attributes.position;
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(M);F(_v);_v.applyMatrix4(Mi);P.setXYZ(i,_v.x,_v.y,_v.z)}
    g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));o.geometry=g}}
