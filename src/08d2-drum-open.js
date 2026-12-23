// ---------- Slabshot's drum shield (Blender: m_d* in tools/mech-blender/build_armor.py) ----------
// Once a drum half has swung in front as a shield it opens like a folded-out panel: the front plate comes forward, the side plates turn
// outward on their hinges, both ends slide apart on their rods and the frame inside shows. Closed (truck, robot's back, on the way) the half
// is the one plain shell; the opened pieces only exist while P.dop > 0.
const DRUM_HG=[.724,.526],DRUM_OPEN={front:.10,out:.38,inn:.10,up:.15,down:.20,dx:.08};
function drumOpen(parts){const M=mixMats(),mw=armorPaint(M.white),mp=armorPaint(M.paint),mm=mechMat(0xe6ddd0,0,0xffb02e);
  for(const s of[1,-1]){const p=parts[MIX_PN.indexOf(s>0?'drumR':'drumL')];if(!p||!MECH_T.am_dk)continue;
    const L=[],root=new THREE.Group(),sub=(par,x,y)=>{const g=new THREE.Group();g.position.set(x||0,y||0,0);par.add(g);return g};root.rotation.x=.1;p.g.add(root);
    // inn: the piece for the inner side (y mirrored = mirrored in x and turned by half a turn round the axis)
    const add=(k,par,mat,inn,x=0,y=0)=>{for(const [n,mt] of[['am_'+k,mat],['m_'+k,mm]]){const m=mechMesh(n,inn?s>0:s<0,mt,par);if(!m)continue;if(inn)m.rotation.z=PI;m.position.set(-x,-y,0);m.visible=false;m.userData.open=1;L.push(m)}};
    const o={s,on:false,shell:null,L,front:sub(root),top:sub(root),low:sub(root),side:[]};
    add('dk',root,mp);add('dc',o.front,mw);add('dt',o.top,mw);add('dh',o.top,mp);add('db',o.low,mw);
    for(const q of[1,-1]){const x=s*DRUM_HG[0],y=q*DRUM_HG[1],h=sub(root,x,y),l=sub(h);add('dw',h,mw,q<0,x,y);add('dp',l,mw,q<0,x,y);o.side.push({q,h,l})}
    p.open=o}}
function drumPose(p,k){const o=p.open,on=k>.001;if(on!==o.on){o.on=on;if(!o.shell)o.shell=p.g.children.filter(m=>m.isMesh);for(const m of o.shell)m.visible=!on;for(const m of o.L)m.visible=on}
  if(!on)return;const D=DRUM_OPEN,a=ss(0,.75,k),b=ss(.2,1,k);
  o.front.position.x=o.s*D.front*a;o.top.position.z=D.up*b;o.low.position.z=-D.down*b;
  for(const w of o.side){w.h.rotation.z=-o.s*w.q*(w.q>0?D.out:D.inn)*a;w.l.position.z=-D.down*b}}
