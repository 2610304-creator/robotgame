// ---------- battle wear: what every part of a robot carries on it (V387) ----------
// The surface shader (08b3) scrapes the paint off where a blow landed, soonest at the edges, and leaves dirt around it. What it needs to know sits in o.userData.wr of a
// mesh: two places in the mesh's own space with a strength 0..63 each, and the way the scrapes run, packed into three numbers (y, z, w) that 20d hands on with the
// part's matrix. A dented copy, a cut-off limb, a torn-off plate and the halves of a robot carry the same numbers. H.wear (0..63): how worn the robot is as a whole.
const WEAR={pos:v=>Math.max(0,Math.min(255,Math.round((v/8+.5)*255))),add:[.3,.0042,.72]};
function wearPack(q){const P=h=>h?WEAR.pos(h.x)+256*WEAR.pos(h.y)+65536*WEAR.pos(h.z):0,[a,b]=q.h;q.y=P(a);q.z=P(b);q.w=(a?a.s:0)*64+(b?b.s:0)*4096+q.d*262144;return q}
const _wrV=new V3(),_wrM=new THREE.Matrix4(),_wrS=new THREE.Sphere();
// a blow at the place at (world); L: meshes with their matrices at that moment. All plates within reach get their share, so a scrape runs on from one plate to the next
function wearHit(T,L,at,amt){const s=T.H.HSC,k=Math.min(WEAR.add[2],WEAR.add[0]+amt*WEAR.add[1]*Math.pow(T.S.hpx||1,-.35)),R=(.25+.75*k)*1.1*s,d=Math.random()*64|0;
  for(const l of L){const m=l.m,g=m.geometry;if(!m.material||!m.material.userData||!m.material.userData.skin||!g.boundingSphere)continue;_wrS.copy(g.boundingSphere).applyMatrix4(l.w);if(_wrS.center.distanceTo(at)>_wrS.radius+R)continue;
    _wrV.copy(at).applyMatrix4(_wrM.copy(l.w).invert());const u=m.userData,q=u.wr||(u.wr={h:[],d,y:0,z:0,w:0}),n={x:_wrV.x,y:_wrV.y,z:_wrV.z,s:Math.round(k*63)},D=h=>Math.hypot(h.x-n.x,h.y-n.y,h.z-n.z);
    // close to an old place that one grows; when both are taken the nearer one gives way a little
    let o=null;for(const h of q.h)if(!o||D(h)<D(o))o=h;
    if(o&&(D(o)<.32||q.h.length>1)){const f=D(o)<.32?.5:.35;o.x+=(n.x-o.x)*f;o.y+=(n.y-o.y)*f;o.z+=(n.z-o.z)*f;o.s=Math.min(63,Math.round(Math.max(o.s,n.s)+Math.min(o.s,n.s)*.35))}else q.h.push(n);wearPack(q)}}
const wearCopy=(c,o)=>{const q=o.userData.wr;if(q)c.userData.wr={h:q.h.map(h=>({...h})),d:q.d,y:q.y,z:q.z,w:q.w}};
// the robot as a whole wears with the health it has lost; the player's a little earlier, as the player seldom loses all of it
function wearTick(F){const mx=F.S&&F.S.hp||100,d=Math.max(0,Math.min(1,1-F.P.hp/mx)),w=F.isPlayer?1-Math.pow(1-d,1.6):d,H=F.H;H.wr0=(H.wr0||0)+(w-(H.wr0||0))*.08;H.wear=w>.002||H.wr0>.01?Math.max(w>.002?1:0,Math.round(H.wr0*63)):0}
function wearClear(H){H.wr0=0;H.wear=0;H.root.traverse(o=>{if(o.userData.wr)o.userData.wr=null})}
