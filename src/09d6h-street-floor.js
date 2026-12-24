// ---------- map 2: the street floor as a real street (V357) ----------
// Roads (09d ow2RoadMat) and pavements (09d2, models tools/showroom-blender/b250_pave.py) are drawn by the shaders here. Every surface first works
// out four things: flA its true dry colour, flW how much water stands on it, flN its slope, flG nothing but grain that far away is left out.
// The wet ground (09d6f, option fl) then darkens it where it is wet, lights it with the street light by its true colour and mirrors.
// A road knows its own size, so kerb gutters, lanes, wheel tracks, repairs, covers and worn paint are laid out from its width and length;
// kinds (green of the instance colour x 4): 0 two-way, 1 plain, 2 one-way, 3 street with crossings at its ends, 5 a kerb or median of cast stone.
let FLT=null;function flTex(){if(FLT)return FLT;const N=512,H=new Float32Array(N*N),G=new Float32Array(N*N);let sd=9173;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  // rolled stones in tar: height, tone and slope, 4 m a tile
  for(let k=0;k<11500;k++){const x=rnd()*N,y=rnd()*N,a=1.5+rnd()*rnd()*4.2,b=a*(.6+rnd()*.4),t=rnd()*PI,c=Math.cos(t),s=Math.sin(t),h=.45+rnd()*.55,g=.25+rnd()*.75,R=Math.ceil(a);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const u=(i*c+j*s)/a,v=(j*c-i*s)/b,d=u*u+v*v;if(d>=1)continue;const q=((y+j+N)%N|0)*N+((x+i+N)%N|0),z=h*(1-d*d);if(z>H[q]){H[q]=z;G[q]=g}}}
  const A=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=y*N+x,o=q*4,dx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N],dy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x];A[o]=H[q]*255;A[o+1]=(H[q]>.02?G[q]:.08)*255;A[o+2]=clamp(127.5-dx*90,0,255);A[o+3]=clamp(127.5-dy*90,0,255)}
  const T=new THREE.DataTexture(A,N,N,THREE.RGBAFormat);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.magFilter=THREE.LinearFilter;T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.anisotropy=8;T.needsUpdate=true;return FLT=T}
const FL_FN=`uniform sampler2D flT;vec3 flA=vec3(.05);float flW=0.;vec2 flN=vec2(0.);
float flH(float a,float b){return fract(sin(a*127.1+b*311.7)*43758.5453);}
// how much of a pixel f wide a line of width w at c covers; the same for a shape by its distance d (inside negative)
float flL(float x,float c,float w,float f){return clamp((x-c+w*.5)/f+.5,0.,1.)-clamp((x-c-w*.5)/f+.5,0.,1.);}
float flS(float d,float f){return clamp(.5-d/f,0.,1.);}
float flR(vec2 d){return max(d.x,d.y);}
// 1 where another road runs over this one (09d6g keeps count near the camera)
float flX(vec3 p){vec2 q=(p.xz-stC.xy)*stC.z;if(p.y>2.||max(abs(q.x),abs(q.y))>.49)return 0.;return smoothstep(1.35,1.75,texture2D(stN,vec2((q.x+1.5)*.5,q.y+.5)).a*4.);}
`;
const FL_ROAD=`
void flRoad(vec2 q,vec2 S,float K,float sd,vec3 P){vec2 p=P.xz;float jx=flX(P);float u=q.x,v=q.y,W=S.x,au=abs(u),av=abs(v),eu=W*.5-au,fu=max(fwidth(u),.004),fv=max(fwidth(v),.004),fp=max(fu,fv);
  vec4 g=texture2D(flT,p*.25),g2=texture2D(flT,p.yx*.171+.37);float h=mix(g.r,g2.r,.35),st=mix(g.g,g2.g,.35),n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;
  float nr=1.-smoothstep(.03,.2,fp);
  if(K>4.5){// cast stone: 3 m pieces, darker at the foot
    float j=flL(abs(fract(v/3.)-.5)*3.,1.5,.07,fv);flA=vec3(.150,.146,.138)*mix(.6,1.25,n2)*mix(.8,1.15,n3)*(.75+.35*st)*(1.-.65*j);flW=smoothstep(.62,.7,n1*.6+n2*.4)*.5;return;}
  float Wl=W-3.2,nl=W<10.?1.:max(2.,2.*floor(Wl/13.)),lw=Wl/nl,a=(u+Wl*.5)/lw,li=clamp(floor(a),0.,nl-1.),lu=(a-li-.5)*lw;
  float x0=K==3.?S.y*.5-W:1e6,sv=x0-av,op=K==1.?0.:flS(-sv,fv)*(1.-jx),dt=K==1.?0.:1.;// sv: metres to the crossing; op: 1 on the open road
  // asphalt: large tone, stones, polished wheel tracks, drips along the middle of a lane
  float rt=exp(-pow((abs(lu)-lw*.23)/(.5+lw*.05),2.))*op,b=.050*mix(.66,1.34,n1)*mix(.78,1.22,n2)*mix(.92,.42+1.15*st,nr);b*=1.-.2*rt;
  b*=1.-.38*exp(-lu*lu/.7)*smoothstep(.30,.85,texture2D(wetN,vec2(v/61.,li*.37+sd*.013)).r)*op;
  vec3 c=b*vec3(.97,1.,1.05);float low=n1*.58+n2*.32+(.5-h)*.05*nr+rt*.055,sl=flL(abs(lu),lw*.5,.05,fu)*op*step(1.5,nl)*.6;
  // repairs: squares cut out and laid again, one long trench in some streets, trenches across; all with a sealed edge
  if(dt>0.){float cv=floor(v/17.),h0=flH(cv+li*13.,sd),pt=1.,pa=0.;
    if(h0<.30){float h1=fract(h0*57.31),h2=fract(h0*191.7),h3=fract(h0*733.1);vec2 hs=vec2(mix(.9,lw*.42,h1),mix(1.1,6.,h2)),cc=vec2((h3-.5)*(lw-2.*hs.x)*.9,(cv+.5)*17.+(h1-.5)*4.);float d=flR(abs(vec2(lu,v)-cc)-hs);pa=flS(d,fp);pt=h2>.4?.62:1.36;sl=max(sl,flL(d,0.,.12,fp));}
    c*=mix(1.,pt,pa);low-=pa*.02;
    float ht=flH(sd,3.);if(ht<.42){float d=abs(u-(fract(ht*37.7)-.5)*W*.55)-.8;pa=flS(d,fu)*op;c*=mix(1.,.72,pa);low+=pa*.035;sl=max(sl,flL(d,0.,.1,fu)*op);}
    cv=floor(v/61.);ht=flH(cv,sd+7.);if(ht<.38){float d=abs(v-(cv+.5)*61.-(fract(ht*91.3)-.5)*40.)-.7;pa=flS(d,fv);c*=mix(1.,fract(ht*17.)<.5?.66:1.28,pa);low+=pa*.03;sl=max(sl,flL(d,0.,.1,fv));}
    c=mix(c,vec3(.012),min(sl,1.)*.8);
    // round covers in a square of new asphalt
    cv=floor(v/31.);ht=flH(cv+li*7.,sd+5.);if(ht<.24){vec2 d=vec2(lu-(fract(ht*91.7)-.5)*lw*.45,v-(cv+.5)*31.-(fract(ht*311.)-.5)*16.);float sq=flR(abs(d))-1.7,r=length(d);
      c=mix(c,c*.66,flS(sq,fp));c=mix(c,vec3(.012),flL(sq,0.,.1,fp)*.8);
      if(r<1.4){float k=floor(r/.2),an=atan(d.y,d.x)/6.2831853,cell=abs(fract(an*(4.+k*5.))-.5),rr=abs(fract(r/.2)-.5),bl=mix(.5,smoothstep(.40,.34,cell)*smoothstep(.42,.34,rr),nr);
        vec3 ir=mix(vec3(.012,.012,.013),vec3(.105,.098,.092)*mix(.7,1.2,n3),bl);c=mix(c,vec3(.085,.082,.078)*(.7+.5*st),flS(r-1.2,fp));c=mix(c,vec3(.006),flS(r-1.03,fp));c=mix(c,ir,flS(r-.99,fp));low-=.08*flS(r-1.,fp);}}}
  // gutter of cast stone with gratings
  if(W>=8.&&K!=1.){float gi=flS(eu>1.0?eu-1.:-1.,fu)*op;if(gi>0.){float j=flL(abs(fract(v/3.)-.5)*3.,1.5,.05,fv);vec3 cs=vec3(.096,.095,.091)*mix(.55,1.25,n3)*(.7+.5*st)*mix(.42,1.,smoothstep(0.,.55,eu))*(1.-.6*j);
      float vv=mod(v,27.)-13.5,d=flR(abs(vec2(vv,eu-.5))-vec2(.95,.37)),s=flL(abs(fract(vv/.21)-.5),0.,.52,fv/.21);cs=mix(cs,mix(vec3(.075,.07,.066),vec3(.003),s*flS(d+.08,fp)),flS(d,fp));
      c=mix(c,cs,gi);low+=gi*.045;}
    c*=1.-.6*flL(eu,1.02,.07,fu)*op;}
  // paint: flakes off with the stones and faster in the wheel tracks; what is gone leaves a pale ghost
  if(K!=1.&&W>=8.){float wr=n3*.5+n2*.3+h*.2*nr+.1*(1.-nr),wo=mix(smoothstep(.36,.50,wr-.07*rt),.74,smoothstep(.15,.6,fp)),
      dv=flS(abs(mod(v,12.)-6.)-2.6,fv),bi=li+step(0.,lu),t=lw*.5-abs(lu),hw=nl*.5,w=0.,y=0.;
    w=flL(eu,1.5,.24,fu)*op;if(bi>.5&&bi<nl-.5&&bi!=hw)w+=flS(t-.12,fu)*dv*op;
    if(K==2.)w+=flL(u,0.,.24,fu)*dv*op;else if(W>=60.)y=flL(au,W>80.?2.1:1.65,.26,fu)*op;else if(W>=16.)y=flL(au,.33,.2,fu)*op;else y=flL(u,0.,.24,fu)*dv*op;
    if(K==3.&&x0>14.){float inb=step(u*v,0.),zb=step(.34,fract(sd*.6180))*step(12.,W);
      w=mix(w,0.,zb*flS(sv-7.4,fv));y=mix(y,0.,zb*flS(sv-7.4,fv));
      w+=zb*flS(abs(sv-3.4)-1.9,fv)*flS(abs(fract(u/1.7)-.5)*1.7-.42,fu)*flS(1.7-eu,fu);
      w+=flS(abs(sv-mix(1.6,6.9,zb))-.34,fv)*inb*flS(1.7-eu,fu)*step(.35,au);
      // an arrow in each lane that comes up to the line
      float ay=sv-mix(7.,12.5,zb);if(ay>-.5&&ay<8.)w+=inb*max(flS(max(abs(lu)-.12-ay*.34,max(-ay,ay-2.6)),fp),flS(max(abs(lu)-.17,max(2.5-ay,ay-7.)),fp))*step(5.5,lw*step(2.,nl));}
    w=min(w,1.)*(1.-jx);y=min(y,1.);float m=max(w,y);c*=1.+.35*m*(1.-wo);c=mix(c,(y>w?vec3(.40,.235,.035):vec3(.42,.42,.40))*mix(.62,1.05,n2)*(.8+.3*st),m*wo);}
  float pu=smoothstep(.605,.655,low);flA=c;flW=pu;flN=(g.ba-.5)*.05*nr*(1.-pu);}
`;
// pavement pieces: k 1 slabs, 2 setts, 3 cast concrete, 4 kerb stone, 5 cast iron, 6 pit, 7 asphalt, 8 white paint on concrete
const FL_PAVE=`varying vec3 vFL;
#if __VERSION__>=300
flat varying vec4 vFM;
#define flLod(t,q) textureLod(t,q,0.)
#else
varying vec4 vFM;
#define flLod(t,q) texture2D(t,q)
#endif
// tone of one stone, read from the noise at its middle, so it stays the same whichever way the lists are filled; e: distance to its joint
float flStone(vec2 q,vec2 S,vec2 p,float fp,out vec2 e,out float t2){float r=floor(q.y/S.y),x=q.x/S.x+.5*mod(r,2.);vec2 f=vec2(fract(x),fract(q.y/S.y));e=min(f,1.-f)*S;
  vec2 m=(vec2(.5)-f)*S,pc=p+mat2(vFM.xy,vFM.zw)*m;vec4 a=flLod(wetN,pc/23.7),b=flLod(wetN,pc.yx/9.1+.4);float k=1.-smoothstep(.35,1.3,fp/S.y);t2=mix(.5,b.r,k);return mix(.5,clamp((a.g+b.g-1.)*1.5+.5,0.,1.),k);}
void flPave(vec2 q,vec2 p,float up){vec2 fw=fwidth(p);float fp=max(max(fw.x,fw.y),.004),nr=1.-smoothstep(.03,.2,fp);
  vec4 g=texture2D(flT,p*.31+.11),g2=texture2D(flT,p.yx*.23);float h=mix(g.r,g2.r,.4),st=mix(g.g,g2.g,.4),n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;
  float low=n1*.58+n2*.32,dirt=mix(.62,1.2,n2)*mix(.82,1.12,n3);vec3 c;vec2 e;float t2;
#if FL_KIND==1
  float t=flStone(q,vec2(2.4,1.2),p,fp,e,t2),j=max(flS(e.x-.028,fp),flS(e.y-.028,fp));c=vec3(.136,.141,.145)*mix(.55,1.5,t)*dirt*mix(1.,.72+.5*st,nr);c*=1.-.35*smoothstep(.30,.0,min(e.x,e.y))*n3;c=mix(c,vec3(.018),j*.85);low+=(t2-.5)*.10+j*.03;flN=(vec2(t,t2)-.5)*.03;
#elif FL_KIND==2
  float t=flStone(q,vec2(.75,.5),p,fp,e,t2),j=max(flS(e.x-.03,fp),flS(e.y-.03,fp));c=vec3(.122,.124,.127)*mix(.5,1.5,t)*dirt*mix(1.,.72+.5*st,nr)*mix(1.,.6+.4*smoothstep(0.,.14,min(e.x,e.y)),nr);c=mix(c,vec3(.014),j*.9);low+=(t2-.5)*.06+j*.05;flN=(vec2(t,t2)-.5)*.06;
#elif FL_KIND==3
  c=vec3(.128,.126,.120)*dirt*mix(.75,1.2,n1)*mix(1.,.75+.45*st,nr);float j=max(flL(abs(fract(q.x/4.8)-.5)*4.8,2.4,.05,fp),flL(abs(fract((q.y+1.2)/4.8)-.5)*4.8,2.4,.05,fp));c*=1.-.6*j;c*=1.-.4*smoothstep(.45,.85,texture2D(wetN,p/19.+.2).g);
#elif FL_KIND==4
  float j=flL(abs(fract(q.x/3.)-.5)*3.,1.5,.06,fp);c=vec3(.185,.180,.172)*mix(.6,1.15,texture2D(wetN,p/7.3).r)*mix(.8,1.1,n3)*mix(1.,.7+.55*st,nr);c*=1.-.7*j;if(up<.5)c*=mix(.42,1.,smoothstep(.34,.66,vFL.y));low-=.03;
#elif FL_KIND==5
  c=mix(vec3(.052,.050,.050),vec3(.090,.062,.044),smoothstep(.5,.75,n3)*.7)*mix(.8,1.35,h)*mix(.8,1.2,n2);low-=.04;
#elif FL_KIND==6
  c=vec3(.006);low=0.;
#elif FL_KIND==7
  c=vec3(.046)*dirt*mix(.92,.42+1.15*st,nr);low+=.05;
#else
  float wo=mix(smoothstep(.38,.52,n3*.5+n2*.3+h*.2),.7,smoothstep(.15,.6,fp));c=mix(vec3(.13)*dirt,vec3(.40,.40,.38)*mix(.65,1.05,n2),wo);
#endif
  flA=c;flW=smoothstep(.615,.665,low);}
`;
// yards at a building's foot: cast concrete in 6 m bays, stained, with asphalt let in here and there; q in the building's own frame
const FL_YARD=`void flYard(vec2 q,vec2 p,float fp){float nr=1.-smoothstep(.03,.2,fp);vec4 g=texture2D(flT,p*.31+.11),g2=texture2D(flT,p.yx*.23);float h=mix(g.r,g2.r,.4),st=mix(g.g,g2.g,.4),
  n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;vec2 b=floor(q/6.),e=(.5-abs(fract(q/6.)-.5))*6.;float t=flH(b.x,b.y),k=1.-smoothstep(1.,5.,fp),as=step(.80,flH(floor(q.x/18.)+.3,floor(q.y/12.)))*k;
  vec3 c=mix(vec3(.112,.113,.112)*mix(1.,.75+.45*st,nr)*mix(.93,.78+.36*t,k),vec3(.048)*mix(.92,.42+1.15*st,nr),as);c*=mix(.6,1.25,n2)*mix(.8,1.14,n3)*mix(.8,1.15,n1);c*=1.-.4*smoothstep(.45,.85,texture2D(wetN,p/19.+.2).g);
  float j=max(flS(e.x-.035,fp),flS(e.y-.035,fp));c=mix(c,vec3(.016),j*.8*(1.-as));flA=c;flN=(vec2(t,fract(t*7.3))-.5)*.02*k;flW=smoothstep(.60,.655,n1*.58+n2*.32+(.5-h)*.04*nr+j*.02);}
`;
// one material for a kind of pavement (upright faces take the grain along the wall); the wet ground wraps it
function flMat(k){const iron=k===5,m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:iron?.35:0,roughness:iron?.55:.85,envMapIntensity:.4});m.customProgramCacheKey=()=>'flpave'+k;m.defines=Object.assign({},m.defines,{FL_KIND:k});
  m.onBeforeCompile=s=>{s.uniforms.flT={value:flTex()};const F='varying vec3 vFL;\n#if __VERSION__>=300\nflat varying vec4 vFM;\n#else\nvarying vec4 vFM;\n#endif\n';
    s.vertexShader=F+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vFL=position;vFM=vec4(1.,0.,0.,1.);
    #ifdef USE_INSTANCING
    vFM=vec4(instanceMatrix[0].xz,instanceMatrix[2].xz);
    #endif`);
    s.fragmentShader=FL_FN+FL_PAVE+s.fragmentShader.replace('#include <color_fragment>','vec3 fnm=normalize(vWU);flPave(vFL.xz,fnm.y<.5?vec2(dot(vWG.xz,vec2(-fnm.z,fnm.x)),vWG.y):vWG.xz,fnm.y);flA*=vColor;diffuseColor.rgb=flA;')};
  return wetMat(m,{fl:1,key:'fl'+k,k:1})}
const FL_M={conc:1,panel:2,gun:3,curb:4,steel:5,dark:6,asph:7,paintW:8};
