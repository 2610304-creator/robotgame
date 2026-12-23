// out/mech.* -> src/08b3-mech-mesh.js (meshoptimizer-compressed buffers, deflated, base64); run pack.py first
import fs from 'fs';import path from 'path';import zlib from 'zlib';import {fileURLToPath} from 'url';import {createRequire} from 'module';
const D=path.dirname(fileURLToPath(import.meta.url));const {MeshoptEncoder:E}=await import(path.join(D,'../showroom-blender/node_modules/meshoptimizer/index.js'));await E.ready;
const H=JSON.parse(fs.readFileSync(D+'/out/mech.json')),bin=fs.readFileSync(D+'/out/mech.bin'),bufs=[],T={};let off=0;const push=u=>{bufs.push(Buffer.from(u));const o=off;off+=u.byteLength;return[o,u.byteLength]};
for(const h of H){const vb=new Uint8Array(bin.buffer.slice(bin.byteOffset+h.v,bin.byteOffset+h.v+h.nv*12)),I=new Uint32Array(bin.buffer.slice(bin.byteOffset+h.i,bin.byteOffset+h.i+h.ni*4));
  // the two versions stay separate runs of the index: order each on its own, vertices by first use
  const parts=[I.slice(0,h.nf),I.slice(h.nf)],out=new Uint32Array(h.ni),nv=new Uint8Array(h.nv*12);let base=0,at=0;
  for(const p of parts){const [remap,nu]=E.reorderMesh(p,true,true);for(let i=0;i<remap.length;i++){const r=remap[i];if(r!==0xffffffff)nv.set(vb.subarray(i*12,i*12+12),(base+r)*12)}for(let i=0;i<p.length;i++)out[at++]=p[i]+base;base+=nu}
  T[h.n]=[h.s,base,h.ni,h.nf,push(E.encodeVertexBuffer(nv.slice(0,base*12),base,12)),push(E.encodeIndexBuffer(new Uint8Array(out.buffer),h.ni,4))]}
const all=Buffer.concat(bufs),z=zlib.deflateRawSync(all,{level:9});
const code=fs.readFileSync(D+'/mech.js','utf8').replace('/*TABLE*/',JSON.stringify(T)).replace('/*FIT*/',fs.readFileSync(D+'/out/cabin_fit.json','utf8').replace(/\s/g,'')).replace('/*SURF*/',fs.readFileSync(D+'/out/surface.webp').toString('base64')).replace('/*N*/',all.length).replace('/*DATA*/',z.toString('base64'));
fs.writeFileSync(D+'/../../src/08b3-mech-mesh.js',code);console.log('src/08b3-mech-mesh.js',code.length>>10,'KB');
