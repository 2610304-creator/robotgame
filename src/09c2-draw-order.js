// ---------- draw order: near things first ----------
// three.js sorts solid objects by shader and material first and by distance last, and takes the distance of an object's origin, which for
// instanced meshes says nothing. The GPU skips a pixel only if something nearer is already there, so the order here is by distance: rings that
// grow with the distance (a factor of 1.4 each), and inside a ring by shader and material as before, so there is little more switching.
const DO={f:0,cx:0,cy:0,cz:0};
function doRing(o){if(o._df===DO.f)return o._dr;o._df=DO.f;const g=o.geometry,e=o.matrixWorld.elements;let x=e[12],y=e[13],z=e[14];
  // geometry that is never culled has no useful bounds: its origin counts
  if(o.frustumCulled){const s=g.boundingSphere;if(s){const c=s.center;x+=e[0]*c.x+e[4]*c.y+e[8]*c.z;y+=e[1]*c.x+e[5]*c.y+e[9]*c.z;z+=e[2]*c.x+e[6]*c.y+e[10]*c.z}}
  x-=DO.cx;y-=DO.cy;z-=DO.cz;return o._dr=Math.floor(Math.log2(x*x+y*y+z*z+16))}
renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||doRing(a.object)-doRing(b.object)||(a.program!==b.program?a.program.id-b.program.id:a.material.id-b.material.id)||a.z-b.z||a.id-b.id);
{const f=scene.onBeforeRender;scene.onBeforeRender=function(r,s,c){f.call(this,r,s,c);DO.f++;const e=c.matrixWorld.elements;DO.cx=e[12];DO.cy=e[13];DO.cz=e[14]}}
