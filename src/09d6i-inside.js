// ---------- map 2: halls inside the buildings (V360) ----------
// The city belongs to robots: gates and halls are cut to their size. A hall has no real lights; what its lamps would do is baked into the
// shade of every corner (the vertex colour), so these materials are plain colours times that shade, with the plate texture on top. They
// cost no more than a wall, and the halls exist only in the models drawn near the camera.
// OW2ALT: showroom buildings that map 2 replaces by a newer model of the same footprint and height ({old name: new name}).
const OW2ALT={b37:'b271',b17:'b272',b38:'b273',b34:'b275',b35:'b276',b18:'b277'};
const IN_COL={inW:0x9a958a,inF:0x5a5f66,inC:0x3c424a,inA:0xb8662c,inB:0x2f6f8c,inS:0x8a939c};
function inMats(P){if(P.inW)return;const map=shTex().map;for(const k in IN_COL){const m=new THREE.MeshBasicMaterial({color:IN_COL[k],vertexColors:true,map});m.customProgramCacheKey=()=>'inside';P[k]=m}}
