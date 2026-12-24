// ---------- open world 2: round gates across the streets ----------
// The showroom's round gate (b06: ring, two gatehouses) brings its own piece of road along. Here it stands over a street of the city instead:
// b06r is the same model without that road, its kerbs, markings, lamps and barrier arms, made at load from the packed data; the four light carriages sit on the
// ring's rail. Each gate spans the first stretch of a street that leads from an avenue or a ring road into a district, front to the big road,
// the gatehouses on the pavement left and right. Since V361 the sites follow the street net: main streets (30 m) that leave a grand avenue, one on each
// side of it at most, 95 m from its middle; each is checked here, and the next street is tried where something is in the way.
const OW2_GATE={n:6,w:30,s:1.15,u:97,first:[6,10,2,14,8,16]};
// the model without its road, scaled by s, as type nm: near and far meshes and colliders
function ow2GateType(nm,s){const D=shData().B;if(D[nm])return;const POD=[.402,.751,2.391,2.74],near=D.b06,
    // what goes: beyond the gatehouses; slab, kerbs and markings; the barriers before the windows; the carriages parked in the ring's centre
    out=v=>v.every(p=>Math.abs(p[2])>=26)||v.every(p=>Math.abs(p[0])<=13.3&&p[1]<=1.15)||v.every(p=>p[2]<-11.1&&Math.abs(p[0])<15.75)||v.every(p=>Math.hypot(p[0],p[1]-30)<10);
  for(const q of['','_l']){const M={},B=D['b06'+q],add=(g,m,a)=>{const O=M[m]=M[m]||{P:[],N:[],C:[],U:[],I:[]},A=g.attributes,p=A.position.array,n=A.normal.array,c=A.color.array,u=A.uv.array,ix=g.index.array,W=new Map(),cs=Math.cos(a||0),sn=Math.sin(a||0),V=[[],[],[]];
      for(let i=0;i<ix.length;i+=3){for(let k=0;k<3;k++){const o=ix[i+k]*3;V[k]=[p[o],p[o+1],p[o+2]]}if(a===undefined&&out(V))continue;
        for(let k=0;k<3;k++){const v=ix[i+k];let w=W.get(v);if(w===undefined){W.set(v,w=O.P.length/3);let [x,y,z]=V[k],X=n[v*3],Y=n[v*3+1];
            // the ring's cut ends reached out through the inner walls: drawn back 5 degrees, they close inside the houses
            {const r=Math.hypot(x,y-30);if(a===undefined&&r>29&&r<39&&Math.abs(z)<4.3&&Math.abs(y-30+Math.abs(x)*1.6)<.12){x=Math.sign(x)*r*.6;y=30-r*.8}}
            if(a!==undefined){[x,y]=[34*Math.cos(a-PI/2)+x*cs-y*sn,30+34*Math.sin(a-PI/2)+x*sn+y*cs];z-=5.62;[X,Y]=[X*cs-Y*sn,X*sn+Y*cs]}
            O.P.push(x*s,y*s,z*s);O.N.push(X,Y,n[v*3+2]);{const w=Math.abs(V[k][0]),l=w>16.9&&w<17.1&&V[k][1]<7&&Math.abs(V[k][2])<2.1?200:0;/* nor their shade on the wall */O.C.push(Math.max(l,c[v*3]),Math.max(l,c[v*3+1]),Math.max(l,c[v*3+2]))};O.U.push(u[v*2],u[v*2+1])}O.I.push(w)}}};
    for(const pt of B.parts)if(pt.n===B.name)for(const m of pt.mats)add(shGeo(B,m),m.m);
    near.parts.filter(pt=>pt.n!==near.name).forEach((pt,i)=>{for(const m of pt.mats)add(shGeo(near,m),m.m,POD[i]+PI/2)});
    const mats=[];for(const m in M){const O=M[m],g=new THREE.BufferGeometry();if(!O.I.length)continue;for(const [k,a,n] of[['position',new Float32Array(O.P),3],['normal',new Float32Array(O.N),3],['uv',new Float32Array(O.U),2]])g.setAttribute(k,new THREE.BufferAttribute(a,n));
      g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(O.C),3,true));g.setIndex(O.I);g.computeBoundingSphere();mats.push({m,_g:g})}
    D[nm+q]={name:nm+q,parts:[{n:nm+q,p:[0,0,0],mats}]}}
  // colliders: the same cut on the showroom's boxes, in ow2Local's form
  const L=(shPre('b06',0,0)||[]).filter(b=>{const x=Math.abs(b.cx);return!(Math.abs(b.cz)>20||b.y0<45&&x<14.6||x<15.7&&b.cz<-11.9||x<16.6&&Math.abs(b.cz)<4.6&&b.y0<45)}).map(b=>({x0:b.x0*s,x1:b.x1*s,z0:b.z0*s,z1:b.z1*s,y0:b.y0*s,h:b.h*s})),C=new Map();
  for(const a of POD){const x=34*Math.cos(a),y=30+34*Math.sin(a);L.push({x0:(x-1.8)*s,x1:(x+1.8)*s,z0:-6.4*s,z1:-4.9*s,y0:(y-1.8)*s,h:(y+1.8)*s})}
  L.forEach((b,k)=>{for(let i=Math.floor(b.x0/8);i<=Math.floor(b.x1/8);i++)for(let j=Math.floor(b.z0/8);j<=Math.floor(b.z1/8);j++){const q=i*4096+j;if(!C.has(q))C.set(q,[]);C.get(q).push(k)}});OW2LC.set(nm,{B:L,C})}
// X: {P,T,ti,hit,put} of ow2BldPlan, after its buildings are placed. Returns the ground the gates take: [box, y0, y1], box as [x,z,cos,sin,w/2,d/2]
function ow2GatePlan(X){const F=[],{P,T}=X,seg=(ax,az,bx,bz,w,e)=>TW_OB((ax+bx)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),w,Math.hypot(bx-ax,bz-az)+e),
    line=[...OW2.sl.map(r=>seg(r[0],r[1],r[3],r[4],2*r[6]+10,10)),...OW2.ob.map(r=>seg(r[0],r[1],r[2],r[3],r[4]+8,8)),...OW2.CAN.map(r=>seg(r[0],r[1],r[2],r[3],80,10)),
      ...OW2.cells.filter(C=>C.E>0&&!C.cut||C.lift).map(C=>TW_OB(C.x,C.z,C.a,C.w+22,C.d+22)),...OW2.svc.map(o=>TW_OB(o.x,o.z,o.yaw,o.w+4,o.d+4))];OW2BL.gates=[];
  const {w,s}=OW2_GATE,{WG,VL,SV,VR}=X.q;let left=OW2_GATE.n;const one=(x,z,a,n)=>{const c=Math.cos(a),sn=Math.sin(a),q=Math.floor(x/300)*100000+Math.floor(z/300),all=TW_OB(x,z,a,80*s,30*s),no=t=>{OW2BL.gates.push([n,t]);return t==='ok'};
    const hut=[-1,1].map(e=>TW_OB(x+e*27.6*s*c,z-e*27.6*s*sn,a,24*s,25*s));let st=0;
    // over the middle of its street and over no other road, deck, ramp or canal
    for(const i of OW2.rh.get(q)||[]){const r=OW2.rd[i];if(!TW_LAP(all,seg(r[0],r[1],r[2],r[3],r[4],0)))continue;const l=Math.hypot(r[2]-r[0],r[3]-r[1]),ux=(r[2]-r[0])/l,uz=(r[3]-r[1])/l;
      if(r[5]<1&&r[4]===w&&Math.abs(ux*c-uz*sn)<.01&&Math.abs((x-r[0])*uz-(z-r[1])*ux)<.5)st++;else return no('road')}
    if(st!==1)return no('street');if(line.some(o=>TW_LAP(all,o)))return no('deck');
    // each gatehouse wholly on the pavement of a block
    if(!hut.every(h=>(OW2.bh.get(Math.floor(h[0]/300)*100000+Math.floor(h[1]/300))||[]).some(i=>{const b=OW2.blk[i],bc=Math.cos(b[2]),bs=Math.sin(b[2]);return b[5]<1&&[[-1,-1],[1,-1],[1,1],[-1,1]].every(([u,v])=>{
      const dx=h[0]+u*h[4]*c+v*h[5]*sn-b[0],dz=h[1]-u*h[4]*sn+v*h[5]*c-b[1];return Math.abs(dx*bc-dz*bs)<b[3]/2&&Math.abs(dx*bs+dz*bc)<b[4]/2})})))return no('pavement');
    if(TW.P.some(p=>{const t=TW.T[p.k];return Math.hypot(p.x-x,p.z-z)<150&&TW_LAP(all,TW_OB(p.x,p.z,p.ya,t.w*p.sx,t.d*p.sx))}))return no('tower');
    // one or two ordinary buildings make way, a landmark or more of them do not
    const B=[];P.forEach((p,i)=>{const t=T[p[0]];if(Math.hypot(p[5]-x,p[6]-z)<t.r+60*s&&p[2]<82&&hut.some(h=>TW_LAP(h,TW_OB(p[5],p[6],p[4],t.w,t.d))))B.push(i)});
    if(B.length>2||B.some(i=>/^b(22|49|5\d)/.test(T[P[i][0]].bl)))return no('building');for(const i of B.reverse()){T[P[i][0]].n--;P.splice(i,1)}
    // the floors inside lie 5 cm over the pavement, the walls stand a little in it
    const nm='b06r'+(s===1?'':Math.round(s*100));ow2GateType(nm,s);const k=X.ti(nm),y=.47;X.put(k,x,y,z,a);F.push([TW_OB(x,z,a,T[k].w,T[k].d),y,y+T[k].h]);return no('ok')};
  for(const [k,e] of[[0,1],[2,-1],[4,1],[6,-1],[2,1],[0,-1],[4,-1],[6,1]])for(let q=0;left&&q<OW2_GATE.first.length;q++){const j=OW2_GATE.first[(q+k/2)%OW2_GATE.first.length];if(VR[j]||SV[j]!==w)continue;const [x,z]=WG[k].W(e*OW2_GATE.u,VL[j]);if(one(x,z,WG[k].a+e*PI/2,k+'|'+j+'|'+e)){left--;break}}
  return F}
