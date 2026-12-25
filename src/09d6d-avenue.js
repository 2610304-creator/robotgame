// ---------- map 2: the grand avenue to the golden tower (V352) ----------
// One of the eight avenues, the one the visitor starts over, runs level from the tower's foot out between two petals of the plaza wall and
// over the stands, then down to the skyway that carries on across the city. It takes the place of the narrow skyway on that stretch
// (09d leaves it out). Parts: tools/showroom-blender/b220_avenue.py. Every part is one instanced mesh per material; bays and pylons follow
// the slope by shearing (the bays) or stand upright (pylons, piers). The floodlight on slabs and paving is worked out in the shader.
const CB={on:false,mov:false,tr:false};// the city battle (21d) runs on this road; mov: the scene that plays by itself; tr: the fight on the train (21e)
const GAV={a:PI/4,L:44,N:70,NL:32,R0:214,W:52,PX:43.4,G:null,q:[],get R1(){return this.R0+this.NL*this.L},get RE(){return this.R0+this.N*this.L},Y1:64.2,
  get Y0(){return OW2.oct.TOP+1.5},y(r){return r<=this.R1?this.Y0:lerp(this.Y0,this.Y1,Math.min(1,(r-this.R1)/(this.RE-this.R1)))}};
// a road or building material with the avenue's light added; vAP is the place on the part, vAN the way the face looks
const GAV_PY=`{if(vAN.y>.5){roughnessFactor=1.;metalnessFactor=0.;diffuseColor.rgb*=.5;}float h=max(vAP.y-3.6,0.),w=1.15+h*.2,L=0.;
  if(abs(vAN.z)>.5){float a=(vAP.x+3.)/w,b=(vAP.x-3.4)/w;L=(exp(-a*a)+exp(-b*b))*(.95*exp(-h/3.6)+.022*exp(-h/13.))*smoothstep(-.6,1.6,vAP.y-3.6);}
  else if(vAN.x<-.5)L=.22*exp(-h/6.)*exp(-abs(vAP.z)/2.2);else if(vAN.x>.5)L=.1*exp(-h/7.);else L=.5*step(vAP.y,3.4)*exp(-abs(abs(vAP.z)-4.7)/.8);
  totalEmissiveRadiance+=vec3(1.,.5,.17)*L*.62;}`,
GAV_RD=`{float u=abs(vAP.x),d=length(vec2(max(abs(u-43.4)-3.4,0.),abs(vAP.z)-5.6)),e=length(vec2(max(36.-u,0.)*.5,vAP.z)),L=exp(-d*d/10.)*.7+exp(-d/7.)*.15+exp(-e*e/70.)*.2;
  totalEmissiveRadiance+=vec3(1.,.52,.19)*L*step(-.6,vAP.y)*(.1+2.2*diffuseColor.rgb);}`;
function gavMat(src,col,o,chunk,key){const m=src.clone(),f=src.onBeforeCompile;if(col!==null)m.color.set(col);Object.assign(m,o);
  m.onBeforeCompile=(s,r)=>{f&&f.call(m,s,r);s.vertexShader='varying vec3 vAP,vAN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAP=position;vAN=normal;');
    s.fragmentShader='varying vec3 vAP,vAN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+chunk)};
  m.customProgramCacheKey=()=>'gav'+key;return m}
// the slot of light: bright at the foot, dying away upwards
function gavSlot(){const m=new THREE.MeshBasicMaterial({color:0xffa04a,toneMapped:false});m.onBeforeCompile=s=>{s.vertexShader='varying float vTY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTY=position.y;');
    s.fragmentShader='varying float vTY;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.03+1.05*exp(-max(vTY-4.,0.)/8.);')};m.customProgramCacheKey=()=>'gavslot';return m}
function gavBuild(G){const D=bcData(),MP=shMatsP(),g=GAV,c=Math.cos(g.a),s=Math.sin(g.a),TOP=OW2.oct.TOP;g.G=new THREE.Group();G.add(g.G);g.q=[];g.col=[];
  // a matrix: place r along the way and u across it, height y, half a turn for the other side, scale, slope of the bay
  const mat=(r,u,y,flip=1,k=1,sl=0,ky=k)=>{const M=new THREE.Matrix4();M.set(c*k*flip,0,s*k*flip,s*r+c*u, 0,ky,sl*flip,y, -s*k*flip,0,c*k*flip,c*r-s*u, 0,0,0,1);return M};
  const bay=[],py=[],pier=[],head=[],end=[];for(let i=0;i<g.N;i++){const r=g.R0+(i+.5)*g.L,sl=i<g.NL?0:(g.Y1-g.Y0)/(g.RE-g.R1);bay.push(mat(r,0,g.y(r),1,1,sl));if(i<g.N-1)for(const e of[1,-1])py.push(mat(r,e*g.PX,g.y(r)+.3,e));
    // piers from where the stands have fallen away; never on the first ring road
    if(i>=16&&(i-16)%4===0&&Math.abs(r-2200)>75){const y=g.y(r)-7.4;head.push(mat(r,0,y));const H=y-27,n=Math.max(1,Math.round(H/40));/* whole pieces from the ground into the head */for(let k=1;k<=n;k++)pier.push(mat(r,0,H*k/n,1,1,0,H/n/40));g.col.push([r,y-9])}}
  end.push(mat(g.RE+3.4,0,g.Y1));for(const e of[1,-1])py.push(mat(g.RE+3.4,e*31,g.Y1+2.2,e,1.5));g.py=py;
  const plain=(col,me,ro)=>new THREE.MeshStandardMaterial({color:col,metalness:me,roughness:ro,vertexColors:true,envMapIntensity:.4}),slab=gavMat(plain(0x050608,.2,.62),null,{},GAV_PY,'p'),
    sl={dark:slab,gun:gavMat(plain(0x0b0d10,.25,.6),null,{},GAV_PY,'p'),glowA:gavSlot()},
    rd={asph:gavMat(MP.asph,0x0a0c0f,{envMapIntensity:.8},GAV_RD,'r'),gun:gavMat(MP.dark,0x171b20,{envMapIntensity:.6},GAV_RD,'g'),dark:gavMat(MP.dark,0x14181d,{envMapIntensity:.6},GAV_RD,'g'),steel:gavMat(MP.gun,0x15181c,{envMapIntensity:.6},GAV_RD,'g'),paintW:gavMat(MP.paintW,0x202327,{},GAV_RD,'w'),paintY:gavMat(MP.paintY,0x46300d,{},GAV_RD,'w'),glowA:new THREE.MeshBasicMaterial({color:0xd98a3a,toneMapped:false})},
    wet=(()=>{for(const k in rd)if(rd[k].type==='MeshStandardMaterial')rd[k]=wetMat(rd[k],{k:/^paint/.test(k)?.8:.6,av:1})})(),
    st={gun:twMetal(MP.dark,0x22272d,.6),dark:twMetal(MP.dark,0x101418,.6),steel:twMetal(MP.gun,0x343a41,.6),glowA:rd.glowA};
  for(const [n,L,M] of[['b220',py,sl],['b221',bay,rd],['b222',pier,st],['b223',head,st],['b224',end,st],['b225',[mat(g.R0,0,g.Y0)],st]])for(const m of D[n].parts[0].mats){const I=new THREE.InstancedMesh(shGeo(D[n],m),M[m.m]||MP[m.m],L.length);L.forEach((q,i)=>I.setMatrixAt(i,q));
    I.frustumCulled=false;I.receiveShadow=true;I.position.set(OW2X,0,OW2Z);g.G.add(I);g.q.push(I);if(n==='b220')(g.pm=g.pm||[]).push(I)}}
// nothing of it is drawn from the far side of the map
function gavTick(){const c=camera.position,g=GAV;if(!g.G)return;const x=c.x-OW2X,z=c.z-OW2Z,s=Math.SQRT1_2,r=clamp((x+z)*s,g.R0,g.RE);g.G.visible=Math.hypot(x-r*s,z-r*s)<5000*GOV.far()}
// to walk on: road and terraces; colliders: parapets, pylons, piers, the wall at the end
function gavCols(rb){const g=GAV,s=Math.SQRT1_2,P=(r,u)=>[OW2X+s*r+s*u,OW2Z+s*r-s*u];
  const way=(r0,r1)=>{for(const [u,w,h] of[[0,33,0],[42.5,9.6,.7],[-42.5,9.6,.7]]){const a=P(r0,u),b=P(r1,u);dkAdd(a[0],a[1],g.y(r0)+h,b[0],b[1],g.y(r1)+h,w)}};way(g.R0,g.R1);way(g.R1,g.RE);{const a=P(g.RE-1,0),b=P(g.RE+8,0);dkAdd(a[0],a[1],g.Y1,b[0],b[1],g.Y1,17)}{const a=P(g.R0,0),b=P(g.R0-26,0);dkAdd(a[0],a[1],g.Y0,b[0],b[1],g.Y0+6.6,33);for(const e of[-1,1]){const p=P(g.R0-13,e*35.5);rb(p[0],p[1],5.6,26,g.a,g.Y0-1,g.Y0+9.1)}}
  const side=(r0,r1)=>{const y=g.y((r0+r1)/2);for(const e of[-1,1]){const p=P((r0+r1)/2,e*51.2);rb(p[0],p[1],1.8,r1-r0,g.a,y-4,y+3.1)}};side(g.R0,g.R1);for(let r=g.R1;r<g.RE-1;r+=11)side(r,r+11);
  g.pc=[];for(let i=0;i<g.N;i++){const r=g.R0+(i+.5)*g.L,y=g.y(r)+.3;if(i<g.N-1)for(const e of[-1,1]){const p=P(r,e*g.PX),q=P(r,e*(g.PX+.7));g.pc[i*2+(e<0?1:0)]=[rb(p[0],p[1],14,10.6,g.a,y-.5,y+3.3),rb(q[0],q[1],15,7.4,g.a,y+3.3,y+44),rb(p[0],p[1],12.4,7.4,g.a,y+44,y+58)]}}
  for(const e of[-1,1]){const p=P(g.RE+3.4,e*31),q=P(g.RE+3.4,e*35.2);rb(p[0],p[1],22,16,g.a,g.Y1,g.Y1+88);rb(q[0],q[1],35.5,7,g.a,g.Y1-6,g.Y1+3.8)}
  for(const [r,y] of g.col){const p=P(r,0);rb(p[0],p[1],17,29,g.a,0,y-21);rb(p[0],p[1],60,30,g.a,y-21,y+3)}}
