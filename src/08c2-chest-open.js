// ---------- Chugo's chest: the car's front opens into a V ----------
// The nose first folds onto the chest as it is on the car (first stop, `park`). Then its halves part: the lamps go up and out, the inner ends down and forward, and the inner edges
// draw back to a gap that narrows downwards (lattice in 08k, `seam` in tools/car2-blender/panel_form.py). A steel column with the emblem slides forward between them
// (tools/mech-blender, `c_keel`), the emblem's halves on the nose draw in, the halves of the number plate go in through the opening they cover and stand behind the bumper against the sides of the column, and the
// bonnet halves stand up behind it as a low collar on both sides of the neck.
// gap: half width of the gap at the top and at the bottom; p: point about which a half turns, r: turn about x, y, z (order YXZ), d: shift; chest frame, right half (the left one is its mirror image)
const CHV={n:{p:[.5,.5,.3],r:[-.15,.26,.32],d:[.02,.02,0]},gap:[.15,.03],h:{p:[.5,.945,.19],r:[.82,.2,.10],d:[0,-.03,.08],z:.8},hup:[0,.10,.06],t:[.84,.97],keel:[.87,.975,.25,.3],pt:[.77,.82,.89],badge:[.05,.10],plate:[.03,.50,.02]};
function chvM(C,s){const p=C.p,r=C.r,d=C.d;return new THREE.Matrix4().makeTranslation(s*(p[0]+d[0]),p[1]+d[1],p[2]+d[2]).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0],s*r[1],s*r[2],'YXZ'))).multiply(new THREE.Matrix4().makeTranslation(-s*p[0],-p[1],-p[2]))}
// layout: q nose half, h bonnet half (their places for the closed front are set already), s: side
function chvLay(q,h,s){const one=new V3(1,1,1),X=chvM(CHV.n,s),v=new V3(),set=(p,X)=>new THREE.Matrix4().multiplyMatrices(X,new THREE.Matrix4().compose(p.pR,p.qR,one)).decompose(p.pR,p.qR,v);
  q.V0=new THREE.Matrix4().compose(q.pR,q.qR,one).invert();q.pkB=new THREE.Matrix4().compose(new V3(0,.66,.37),new Q4().setFromEuler(new THREE.Euler(.37,0,0)),one);q.park=[q.w0,q.w1];q.bumpA=q.bump;q.bump=undefined;q.w0=CHV.t[0];q.w1=CHV.t[1];set(q,X);
  h.sR.z*=CHV.h.z;set(h,chvM(CHV.h,s));h.park=[h.w0,h.w1];h.bumpA=h.bump;h.bump=undefined;h.w0=CHV.t[0];h.w1=CHV.t[1];h.pkB=new THREE.Matrix4().compose(h.pR.clone().add(new V3(...CHV.hup)),h.qR,h.sR)}
// a corner that lies in the middle of its neighbour's edge comes loose from it when the sheet is bent: that edge gets a corner there too
function chvWeld(m){const g0=m.geometry,g=g0.index?g0.toNonIndexed():g0,P=g.attributes.position,n=P.count,K=i=>Math.round(P.getX(i)*5e3)+','+Math.round(P.getY(i)*5e3)+','+Math.round(P.getZ(i)*5e3),k=[],E=new Map(),V=new Map(),a=new V3(),b=new V3(),v=new V3(),T=[];
  for(let i=0;i<n;i++)k.push(K(i));const nx=i=>i%3===2?i-2:i+1,ek=i=>k[i]<k[nx(i)]?k[i]+'|'+k[nx(i)]:k[nx(i)]+'|'+k[i];for(let i=0;i<n;i++)if(k[i]!==k[nx(i)])E.set(ek(i),(E.get(ek(i))||0)+1);
  const op=i=>E.get(ek(i))===1;for(let i=0;i<n;i++)if(op(i)){V.set(k[i],i);V.set(k[nx(i)],nx(i))}
  for(let q=0;q<n;q+=3){let L=[[q,[[1,0,0],[0,1,0],[0,0,1]]]];for(let e=0;e<3;e++){const i=q+e,j=nx(i);if(!op(i))continue;a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,j).sub(a);const l=b.length(),h=[];b.divideScalar(l);
      for(const p of V.values()){v.fromBufferAttribute(P,p).sub(a);const t=v.dot(b);if(t>2e-3&&t<l-2e-3&&v.addScaledVector(b,-t).lengthSq()<9e-8)h.push([t/l,p])}
      if(h.length){h.sort((x,y)=>x[0]-y[0]);const c=[0,1,2].find(x=>x!==e&&x!==(e+1)%3),w=t=>[0,1,2].map(x=>x===e?1-t:x===(e+1)%3?t:0),S=[[e===0?[1,0,0]:e===1?[0,1,0]:[0,0,1]],...h.map(x=>[w(x[0]),x[1]]),[w(1)]],O=[0,1,2].map(x=>x===c?1:0);L=S.slice(1).map((y,x)=>[q,[S[x][0],y[0],O],[S[x][1],y[1]]]);break}}
    T.push(...L)}
  if(T.length*3===n)return;const G=new THREE.BufferGeometry();for(const at in g.attributes){const A=g.attributes[at],z=A.itemSize,D=new A.array.constructor(T.length*3*z);T.forEach(([q,W,p],t)=>{for(let c=0;c<3;c++)for(let y=0;y<z;y++)D[(t*3+c)*z+y]=at==='position'&&p&&p[c]!==undefined&&c<2?A.array[p[c]*z+y]:W[c][0]*A.array[q*z+y]+W[c][1]*A.array[(q+1)*z+y]+W[c][2]*A.array[(q+2)*z+y]});G.setAttribute(at,new THREE.BufferAttribute(D,z,A.normalized))}
  Object.assign(G.userData,g0.userData);G.computeBoundingSphere();m.geometry=G}
// what moves on the nose: the halves of the emblem (cut out of the chrome) and of the number plate, each in a group of its own; returns the list for chvTick
function chvParts(q,s,chrome,plate){const L=[];for(const m of[...q.g.children]){if(!m.isMesh)continue;if(m.material.userData.skin==='c')chvWeld(m);
    if(m.material===plate){const b=new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position),g=new THREE.Group();g.position.set(0,0,b.min.z);m.position.z-=b.min.z;m.chw=q;q.g.remove(m);g.add(m);q.g.add(g);L.push({g,s,k:'plate',z:b.min.z,...chvPlate(q,s,b)})}
    else if(m.material===chrome){const g0=m.geometry,P=g0.attributes.position,A=[],B=[];for(let i=0;i<P.count;i+=3){let x=0,y=0;for(let k=0;k<3;k++){x=Math.max(x,Math.abs(P.getX(i+k)));y+=P.getY(i+k)/3}(x<CHV.badge[0]&&y>-CHV.badge[1]&&y<CHV.badge[1]?B:A).push(i,i+1,i+2)}
      if(!B.length||!A.length)continue;const cut=I=>{const G=new THREE.BufferGeometry();for(const k in g0.attributes){const a=g0.attributes[k],z=a.itemSize,T=new a.array.constructor(I.length*z);for(let v=0;v<I.length;v++)for(let c=0;c<z;c++)T[v*z+c]=a.array[I[v]*z+c];G.setAttribute(k,new THREE.BufferAttribute(T,z,a.normalized))}G.computeBoundingSphere();return G};
      const G=cut(B),b=new THREE.Box3().setFromBufferAttribute(G.attributes.position),c=new V3(0,(b.min.y+b.max.y)/2,b.min.z),g=new THREE.Group(),n=new THREE.Mesh(G,m.material);n.castShadow=m.castShadow;n.receiveShadow=true;m.geometry=cut(A);g.position.copy(c);n.position.copy(c).negate();g.add(n);q.g.add(g);L.push({g,s,k:'badge'})}}
  return L}
// where a half of the number plate ends up: behind the bumper, upright beside the gap. Solved in the plane of the part: its upper front corner stands plate[0] outside the edge
// of the gap and plate[1] in front of the chest's middle, its other end runs back and plate[2] outwards: just so far that it lies against the column.
function chvPlate(q,s,b){const W=new THREE.Matrix4().compose(q.pR,q.qR,new V3(1,1,1)),m=W.elements,g=CHV.gap,t=y=>g[1]+(g[0]-g[1])*(y-.22)/.7,y=b.max.y;let x=0,z=b.min.z,a=1.2;
  for(let i=0;i<20;i++){const u=new V3(x,y,z).applyMatrix4(W),ex=s*(t(u.y)+CHV.plate[0])-u.x,ez=CHV.plate[1]-u.z,D=m[0]*m[10]-m[8]*m[2];x+=(ex*m[10]-m[8]*ez)/D;z+=(m[0]*ez-m[2]*ex)/D}
  for(let i=0;i<30;i++){const f=s*(m[0]*s*Math.cos(a)-m[8]*Math.sin(a))-CHV.plate[2];a+=f*.5}
  return{x,z1:z,a}}
// a blow bends the number plate as if it still stood in its place on the car, together with the sheet behind it: so it lies on that sheet again when the car comes back
const chvWas=m=>new THREE.Matrix4().makeTranslation(0,0,-m.position.z).multiply(m.matrix).premultiply(m.chw.pkB).premultiply(m.chw.V0).premultiply(m.chw.g.matrixWorld);
function chvTick(H,K){const C=H.root.userData.chv;if(!C||C.K===K)return;C.K=K;const u=ss(CHV.t[0],CHV.t[0]+.05,K),k=CHV.keel,f=ss(k[0],k[1],K),p=CHV.pt;
  C.q.visible=f>0;C.q.scale.z=k[3]+(1-k[3])*f;C.q.position.z=k[2]*(1-C.q.scale.z);// the column runs out towards the front from its seat in the frame
  for(const o of C.L)if(o.k==='badge'){o.g.visible=u<1;o.g.scale.setScalar(Math.max(.001,1-u))}else{const b=ss(p[0],p[1],K),c=ss(p[1]-.01,p[2],K);// straight back through the opening it covers, then round and outwards behind the bumper
    o.g.position.z=o.z+(o.z1-o.z)*b;o.g.position.x=o.x*c;o.g.rotation.y=o.s*o.a*c}}
// the frame of the chest as a half of the front sees it: where the chest would be if that half were still closed (dents 11f, broken corners 11e). Slabshot and the units: the chest itself
function chE(H,sd){const c=H.DM&&H.DM.ch,e=c&&c.L[sd];return e&&e.p.V0?new THREE.Matrix4().multiplyMatrices(e.p.g.matrixWorld,e.p.V0):H.bn.chest.matrixWorld}
