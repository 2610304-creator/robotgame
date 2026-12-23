// ---------- what the robots mirror in daylight ----------
// The scene's own daylight environment is pale all round, so paint and metal came out flat and milky (like clay). Robots mirror this one instead:
// deep sky, bright horizon, sunlit ground, dark buildings, a sun and a few cloud banks. Cars keep the scene's environment (a material shared
// between a robot and a car stays with the car), and so do the maps with their own night environment.
const ROB_ENV=(()=>{const es=new THREE.Scene(),B=(c,k=1,o={})=>new THREE.MeshBasicMaterial(Object.assign({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide},o)),add=(g,m,x=0,y=0,z=0)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);es.add(q);return q};
  const c=document.createElement('canvas');c.width=4;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);
  for(const [p,q] of[[0,'#16386e'],[.30,'#3c70ad'],[.44,'#a9c2da'],[.492,'#fbf6ec'],[.505,'#8d8577'],[.60,'#575149'],[1,'#1f1d1b']])g.addColorStop(p,q);x.fillStyle=g;x.fillRect(0,0,4,512);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;add(new THREE.SphereGeometry(60,32,32),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide}));
  let sd=7;const r=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  for(let i=0;i<15;i++){const a=i/15*PI*2+r()*.2,h=5+r()*15,w=6+r()*8,d=38+r()*8,b=add(new THREE.BoxGeometry(w,h,w),B(new THREE.Color().setHSL(.6,.12,.05+r()*.12)),Math.cos(a)*d,-1+h/2,Math.sin(a)*d);b.lookAt(0,b.position.y,0)}
  for(const [X,Y,Z,w,h,k,q] of[[-24,34,20,14,14,8,0xfff0dd],[30,27,-10,9,26,2.6,0xe4efff],[-34,16,-14,8,22,2.2,0xe4efff],[6,44,-4,26,9,2.4,0xffffff],[14,20,34,16,8,1.8,0xf4f7ff]])add(new THREE.PlaneGeometry(w,h),B(q,k),X,Y,Z).lookAt(0,1,0);
  const pm=new THREE.PMREMGenerator(renderer),e=pm.fromScene(es,.026).texture;pm.dispose();es.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});t.dispose();e.toJSON=()=>({uuid:e.uuid});return e})();   // toJSON: cloning a cut robot must not try to write this texture out
let ROB_SIG='';
// called before every frame; does something only when a robot has changed shape, come or gone, or the map's light has changed
function robEnvTick(){let s=CYE.size?'n':'d';for(const k in ALL){const F=ALL[k];s+=F.H.root.visible?F.P.K>=.5?2:1:0}if(s===ROB_SIG)return;ROB_SIG=s;
  const W=new Map(),put=(m,e)=>{if(m&&m.isMeshStandardMaterial)W.set(m,W.has(m)&&W.get(m)!==e?null:e)};
  for(const k in ALL){const F=ALL[k],H=F.H;if(!H.root.visible)continue;const e=!CYE.size&&F.P.K>=.5?ROB_ENV:null;
    H.root.traverse(o=>{if(o.isMesh&&o.material)for(const m of[].concat(o.material)){const d=VCM.get(m);put(m,e);put(d,e);if(H.SCM){put(H.SCM.get(m),e);put(H.SCM.get(d),e)}}})}
  for(const [m,e] of W){m.envMap=e;if(m.userData.skin==='f'){const u=m.userData;if(!e&&u.ei)m.envMapIntensity=u.ei;else if(e&&m.envMapIntensity<=(u.ei||9))m.envMapIntensity=(u.ei=m.envMapIntensity)*1.55}}}
