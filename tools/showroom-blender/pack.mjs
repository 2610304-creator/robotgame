// Packs the Blender exports (out/b*.json + .bin) into src/09aa-sh-data.js:
// every vertex/index buffer reordered and compressed with meshoptimizer, the whole pack deflated and base64 encoded.
// Also writes src/09a8-sh-decode.js (tiny-inflate + meshoptimizer's pure-JS reference decoder, both MIT) once.
import fs from 'fs';import path from 'path';import zlib from 'zlib';import {fileURLToPath} from 'url';
import {MeshoptEncoder as E} from 'meshoptimizer';
const D=path.dirname(fileURLToPath(import.meta.url)),O=path.join(D,'out'),SRC=path.join(D,'..','..','src');
await E.ready;
const only=process.argv.slice(2);
const files=fs.readdirSync(O).filter(f=>new RegExp((process.env.PAT||'^b\\d')+'.*\\.json$').test(f)).sort();
const B=[],bufs=[];let off=0;const push=u=>{bufs.push(Buffer.from(u.buffer,u.byteOffset,u.byteLength));const o=off;off+=u.byteLength;return [o,u.byteLength]};
let rawT=0;
for(const f of files){const h=JSON.parse(fs.readFileSync(path.join(O,f)));const bin=fs.readFileSync(path.join(O,f.replace('.json','.bin')));
  const ob={name:h.name,s:h.s,meta:h.meta,parts:[]};
  for(const p of h.parts){const op={n:p.n,p:p.p,mats:[]};if(p.sym)op.sym=1;
    for(const m of p.mats){if(p.sym){m.nv/=2;m.ni/=2}// point-symmetric part: the page adds the turned half
      const vb=new Uint8Array(bin.buffer,bin.byteOffset+m.vb,m.nv*m.st),ib=new Uint32Array(bin.buffer.slice(bin.byteOffset+m.ib,bin.byteOffset+m.ib+m.ni*4));rawT+=vb.length+ib.length*4;
      const [remap,nu]=E.reorderMesh(ib,true,true);const nv=new Uint8Array(nu*m.st);
      for(let i=0;i<m.nv;i++){const r=remap[i];if(r!==0xffffffff)nv.set(vb.subarray(i*m.st,(i+1)*m.st),r*m.st)}
      const ev=E.encodeVertexBuffer(nv,nu,m.st),ei=E.encodeIndexBuffer(new Uint8Array(ib.buffer),ib.length,4);
      op.mats.push({m:m.m,nv:nu,ni:m.ni,st:m.st,v:push(ev),i:push(ei)})}
    ob.parts.push(op)}
  B.push(ob)}
const signs=process.env.PAT?[]:JSON.parse(fs.readFileSync(path.join(O,'_signs.json')));// PAT, DEST, NAME: pack only some models into a file of their own
const hdr=Buffer.from(JSON.stringify({signs,b:B}));const len=Buffer.alloc(4);len.writeUInt32LE(hdr.length);
const all=Buffer.concat([len,hdr,...bufs]);const z=zlib.deflateRawSync(all,{level:9});const b64=z.toString('base64');
fs.writeFileSync(path.join(SRC,process.env.DEST||'09aa-sh-data.js'),`// ---------- showroom buildings modelled in Blender (tools/showroom-blender: kit.py, bNN_*.py -> pack.mjs) ----------\n// deflate(header json + meshoptimizer-compressed vertex/index buffers), decoded by shData() in 09a8-sh-decode.js\nconst ${process.env.NAME||'SH_DATA'}={n:${all.length},d:"${b64}"};\n`);
console.log('buildings',B.length,'raw',(rawT/1024|0)+'KB','meshopt',(all.length/1024|0)+'KB','deflate',(z.length/1024|0)+'KB','b64',(b64.length/1024|0)+'KB');
// decoders (written once)
const dec=path.join(SRC,'09a8-sh-decode.js');
if(!fs.existsSync(dec)||process.env.DEC){const ti=fs.readFileSync(path.join(D,'node_modules/tiny-inflate/index.js'),'utf8').replace('module.exports = tinf_uncompress;','return tinf_uncompress;');
  const md=fs.readFileSync(path.join(D,'node_modules/meshoptimizer/meshopt_decoder_reference.js'),'utf8').replace(/export \{ MeshoptDecoder \};?/,'return MeshoptDecoder;').replace(/^\/\/ for \(let k.*$/m,'');
  fs.writeFileSync(dec,`// ---------- decoders for the Blender showroom pack ----------\n// tiny-inflate 1.0.3 (MIT, Devon Govett, after Joergen Ibsen's tinf) and meshoptimizer's reference decoder (MIT, Arseny Kapoulkine / Jasper St. Pierre)\nconst SH_INFL=(function(){${ti}\n})();\nconst SH_MOPT=(function(){${md}\n})();\n`)}
