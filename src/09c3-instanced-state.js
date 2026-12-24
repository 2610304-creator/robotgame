// ---------- instanced meshes keep their buffer set-up ----------
// three.js r128 remembers the buffer set-up (vertex array object) of every mesh, except that it does it all over again, a dozen calls, for each
// instanced mesh in each frame, because two instanced meshes might share one geometry. The city has hundreds of them. A mesh marked by insOwn gets
// a geometry object of its own (the buffers stay shared) and says "1" instead of "true" at the one place that asks for exactly true to repeat the
// set-up. Where three.js asks which shader is needed it always reads isSkinnedMesh first and then isInstancedMesh twice: these two get "true".
{let n=0;Object.defineProperties(THREE.InstancedMesh.prototype,{isSkinnedMesh:{configurable:true,get(){n=2;return undefined}},isInstancedMesh:{configurable:true,get(){if(n>0){n--;return true}return this._own?1:true}}})}
function insOwn(root){root.traverse(o=>{if(!o.isInstancedMesh||o._own)return;const g=o.geometry,c=new THREE.BufferGeometry();for(const k in g.attributes)c.setAttribute(k,g.attributes[k]);if(g.index)c.setIndex(g.index);c.groups=g.groups.slice();c.setDrawRange(g.drawRange.start,g.drawRange.count);
  if(!g.boundingSphere)g.computeBoundingSphere();c.boundingSphere=g.boundingSphere;c.boundingBox=g.boundingBox;c.userData=g.userData;o.geometry=c;o._own=1})}
