// ---------- Chugo's arm blades: they come out of the forearm's armour ----------
// The door shield on the forearm swings open on its rear edge, the rail with the blade pack fills the bay under it, then the sleeve and the blade slide
// out over the back of the fist, one out of the other. Pieces: tools/mech-blender/build_blades.py (c_br rail, c_bs sleeve, c_bb blade), in forearm
// coordinates. All distances were checked with triangle tests: the shield clears the pack at every moment (BAY), sleeve and blade never touch.
const BAY={lift:.10,ang:14*PI/180,hx:.25,hz:-.22,px:[.222,.25],sleeve:.72,blade:1.56,// shield: shift outwards, swing, its rear edge; pack: where the thickness of the rail and of the blade grows from; travel
  ram:[[.112,-.15,.474],[.112,-.5,.452]],rz:.19};// short rams that push the shield open: fixed end x, height, x of the end in the open shield; their z
const _bM=new THREE.Matrix4(),_bN=new THREE.Matrix4(),_bE=new THREE.Matrix4(),_bO=new THREE.Matrix4(),_bA=new V3(),_bB=new V3(),_bUP=new V3(0,1,0);
// the shield's own move at opening o (forearm space, side s)
function bayMove(o,s,m){const x=s*BAY.hx;return m.makeTranslation(x+s*BAY.lift*o,0,BAY.hz).multiply(_bN.makeRotationY(s*BAY.ang*o)).multiply(_bN.makeTranslation(-x,0,-BAY.hz))}
function armBlades(E,s,mm,mr,add){const g=new THREE.Group();g.position.set(s*.3,-.3,0);E.add(g);g.visible=false;const X=[0,1].map(i=>{const o=new THREE.Group();o.position.set(-s*.3+s*BAY.px[i],.3,0);g.add(o);return o});
  const sub=i=>{const o=new THREE.Group();o.position.x=-s*BAY.px[i];X[i].add(o);return o},R=sub(0),S=sub(1),B=sub(1);add('br',R,s<0);add('bs',S,s<0);add('bb',B,s<0);
  const rams=BAY.ram.map(r=>{const o=new THREE.Group();o.position.set(s*(r[0]-.3),r[1]+.3,BAY.rz);g.add(o);const a=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,1,10),mm),b=new THREE.Mesh(new THREE.CylinderGeometry(.0105,.0105,1,8),mr);
    a.scale.y=.17;a.position.y=.085;for(const m of[a,b]){m.castShadow=m.receiveShadow=true;m.userData.hard=1;o.add(m)}
    bayMove(1,s,_bM).invert();return{o,b,r,e:new V3(s*r[2],r[1],BAY.rz).applyMatrix4(_bM)}});
  g.userData.bay={X,S,B,rams,s};return g}
// every frame, after the panels have their places
function bladePose(H,invR){const c=H.BLD.c;for(const s of[1,-1]){const g=H.BL[s];if(!g)continue;const o=ss(0,.42,c),q=g.userData.bay;g.visible=o>.4;if(c<=0)continue;
  bayMove(o,s,_bO);
  if(g.visible){const a=ss(.3,.82,c),b=ss(.36,1,c);q.X[0].scale.x=q.X[1].scale.x=clamp((o-.4)*1.7+.28,.05,1);q.S.position.y=-BAY.sleeve*a;q.B.position.y=-BAY.blade*b;
    for(const r of q.rams){_bB.copy(r.e).applyMatrix4(_bO);_bA.set(s*r.r[0],r.r[1],BAY.rz);_bB.sub(_bA);const l=_bB.length();r.o.quaternion.setFromUnitVectors(_bUP,_bB.divideScalar(l));r.b.scale.y=l;r.b.position.y=l/2}
    g.updateMatrixWorld(true)}
  _bE.multiplyMatrices(invR,H.bn.el[s].matrixWorld);_bM.copy(_bE).invert();
  for(const p of H.parts)if(p.bone===H.bn.el[s]&&!p.host&&!p.rig&&p.g.visible){p.g.matrix.premultiply(_bM).premultiply(_bO).premultiply(_bE);p.g.matrixWorldNeedsUpdate=true}}}
