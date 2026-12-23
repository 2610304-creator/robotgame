// ---------- motion clip player: samples the Blender-baked clips (08i) into the pose targets ----------
const MBN=['hips','waist','chest','neck','head','sh1','el1','th1','kn1','ft1','sh-1','el-1','th-1','kn-1','ft-1'];
const MMIR=[0,1,2,3,4,10,11,12,13,14,5,6,7,8,9];
const _mA=new Float32Array(50),_mB=new Float32Array(50),_mC=new Float32Array(50);// 48 pose values + how far the trunk may turn to the left / right on top of this frame
function mclip(F,name){const ty=F.H.type;if(ty!=='speed'&&ty!=='mixer'&&MCLIP.base_g&&MCLIP.base_g[name])return MCLIP.base_g[name];const L=MCLIP[ty==='mixer'?'mixer':'base'];return L&&L[name]}
// clip c at time t (seconds; loops wrap) -> out[48]; m mirrors left/right (y and z turns flip, hips x flips)
function msample(c,t,m,out){const n=c.n,d=c.d;let x,i0,i1,f;
  if(c.loop){x=((t/c.dur)%1+1)%1*n;i0=Math.floor(x);f=x-i0;i0%=n;i1=(i0+1)%n}
  else{x=Math.min(Math.max(t,0),c.dur)*30;i0=Math.floor(x);f=x-i0;if(i0>=n-1){i0=n-1;f=0}i1=Math.min(n-1,i0+1)}
  const a=i0*48,b=i1*48;
  for(let j=0;j<15;j++){const s=(m?MMIR[j]:j)*3,o=j*3;for(let k=0;k<3;k++){const v=d[a+s+k]+(d[b+s+k]-d[a+s+k])*f;out[o+k]=m&&k?-v:v}}
  for(let k=0;k<3;k++){const v=d[a+45+k]+(d[b+45+k]-d[a+45+k])*f;out[45+k]=m&&k===0?-v:v}
  const w=c.w;if(w)for(let k=0;k<2;k++){const s=m?1-k:k;out[48+k]=w[i0*2+s]+(w[i1*2+s]-w[i0*2+s])*f}else out[48]=out[49]=1.1;
  return out}
function mmix(o,a,w){if(w<=0)return o;for(let i=0;i<50;i++)o[i]+=(a[i]-o[i])*w;return o}
function mset(T,a){for(let j=0;j<15;j++)T[MBN[j]]=[a[j*3],a[j*3+1],a[j*3+2]]}
// joint objects in MBN order (for the cross-fade snapshot)
function mbones(H){return H._mbo||(H._mbo=MBN.map(n=>{const m=n.match(/^(sh|el|th|kn|ft)(-?1)$/);return m?H.bn[m[1]][+m[2]]:H.bn[n]}))}
