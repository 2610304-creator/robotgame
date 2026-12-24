// ---------- map 2: the street floor as a real street (V357) ----------
// Roads (09d ow2RoadMat) and pavements (09d2, models tools/showroom-blender/b250_pave.py) are drawn by the shaders here. Every surface first works
// out four things: flA its true dry colour, flW how much water stands on it, flN its slope, flG nothing but grain that far away is left out.
// The wet ground (09d6f, option fl) then darkens it where it is wet, lights it with the street light by its true colour and mirrors.
// A road knows its own size, so kerb gutters, lanes, wheel tracks, repairs, covers and worn paint are laid out from its width and length;
// kinds (green of the instance colour x 4): 0 two-way (decks), 1 plain, 3 street, 4 avenue, 5 a kerb or median of cast stone, 6 its nose. Streets and
// avenues (V360) know the other roads from the road net (09d2a): one asphalt through every junction, a walking lane for robots on both sides.
let FLT=null;function flTex(){if(FLT)return FLT;const N=512,H=new Float32Array(N*N),G=new Float32Array(N*N);let sd=9173;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
  // rolled stones in tar: height, tone and slope, 4 m a tile
  for(let k=0;k<11500;k++){const x=rnd()*N,y=rnd()*N,a=1.5+rnd()*rnd()*4.2,b=a*(.6+rnd()*.4),t=rnd()*PI,c=Math.cos(t),s=Math.sin(t),h=.45+rnd()*.55,g=.25+rnd()*.75,R=Math.ceil(a);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const u=(i*c+j*s)/a,v=(j*c-i*s)/b,d=u*u+v*v;if(d>=1)continue;const q=((y+j+N)%N|0)*N+((x+i+N)%N|0),z=h*(1-d*d);if(z>H[q]){H[q]=z;G[q]=g}}}
  const A=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=y*N+x,o=q*4,dx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N],dy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x];A[o]=H[q]*255;A[o+1]=(H[q]>.02?G[q]:.08)*255;A[o+2]=clamp(127.5-dx*90,0,255);A[o+3]=clamp(127.5-dy*90,0,255)}
  const T=new THREE.DataTexture(A,N,N,THREE.RGBAFormat);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.magFilter=THREE.LinearFilter;T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.anisotropy=8;T.needsUpdate=true;return FLT=T}
// signs painted on the ground, drawn once into the channels of one small picture: red car and robot with the arrows between them (turning zone),
// green a robot (walking lane), blue its two footprints
let FLI=null;function flIco(){if(FLI)return FLI;const N=256,A=new Uint8Array(N*N*4),cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true}),
    P=a=>{g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()},M=a=>{P(a);P(a.map(([x,y])=>[-x,y]))},O=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()},
    // a robot from the front, 100 high, feet at 0: square shoulders with wheels, waist, flared shins
    bot=()=>{P([[-6,-84],[6,-84],[8,-92],[5,-100],[-5,-100],[-8,-92]]);P([[-17,-80],[17,-80],[12,-54],[-12,-54]]);P([[-9,-51],[9,-51],[11,-43],[-11,-43]]);M([[20,-82],[34,-82],[36,-66],[21,-64]]);M([[24,-61],[34,-62],[37,-38],[27,-36]]);M([[2,-41],[12,-41],[14,-23],[4,-23]]);M([[4,-20],[15,-20],[20,0],[2,0]])},
    // a low car from the side
    car=()=>{P([[-48,-10],[-49,-20],[-30,-24],[-16,-36],[14,-36],[28,-24],[48,-19],[49,-10],[40,-10],[33,-18],[23,-18],[16,-10],[-16,-10],[-23,-18],[-33,-18],[-40,-10]]);O(-28,-8,8);O(28,-8,8)},
    arc=(s)=>{g.lineWidth=9;g.beginPath();g.arc(0,0,104,s>0?-.62:PI-.62,s>0?.5:PI+.5);g.stroke();const a=s>0?.5:PI+.5,x=Math.cos(a)*104,y=Math.sin(a)*104,t=a+PI/2,q=(l,w)=>[x+Math.cos(t)*l+Math.cos(a)*w,y+Math.sin(t)*l+Math.sin(a)*w];P([q(24,0),q(-2,17),q(-2,-17)])};
  [()=>{g.save();g.translate(128,132);g.scale(1.12,1.12);bot();g.restore();g.save();g.translate(128,212);g.scale(1.25,1.25);car();g.restore();g.save();g.translate(128,128);arc(1);arc(-1);g.restore()},
   ()=>{g.translate(128,248);g.scale(2.4,2.4);bot()},
   ()=>{for(const [x,y] of[[76,232],[180,132]]){g.save();g.translate(x,y);P([[-26,0],[26,0],[28,-26],[-28,-26]]);P([[-29,-33],[29,-33],[34,-62],[-34,-62]]);M([[3,-69],[33,-69],[27,-98],[4,-104]]);g.restore()}}].forEach((d,k)=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,N,N);g.fillStyle=g.strokeStyle='#fff';d();const I=g.getImageData(0,0,N,N).data;for(let y=0;y<N;y++)for(let x=0;x<N;x++)A[((N-1-y)*N+x)*4+k]=I[(y*N+x)*4+3]});
  const T=new THREE.DataTexture(A,N,N,THREE.RGBAFormat);T.magFilter=THREE.LinearFilter;T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.needsUpdate=true;return FLI=T}
function flUse(s){s.uniforms.flT={value:flTex()};s.uniforms.flI={value:flIco()};s.uniforms.rmT=RN.u.rmT;s.uniforms.rmC=RN.u.rmC}
const FL_FN=`uniform sampler2D flT,flI,rmT;uniform vec4 rmC;vec3 flA=vec3(.05);float flW=0.,flK=0.;vec2 flN=vec2(0.);// flK: 1 mirrors like a road, 0 like paving
#if __VERSION__>=300
#define flLod(t,q) textureLod(t,q,0.)
#else
#define flLod(t,q) texture2D(t,q)
#endif
float flH(float a,float b){return fract(sin(a*127.1+b*311.7)*43758.5453);}
// how much of a pixel f wide a line of width w at c covers; the same for a shape by its distance d (inside negative)
float flL(float x,float c,float w,float f){return clamp((x-c+w*.5)/f+.5,0.,1.)-clamp((x-c-w*.5)/f+.5,0.,1.);}
float flS(float d,float f){return clamp(.5-d/f,0.,1.);}
float flR(vec2 d){return max(d.x,d.y);}
// the road net (09d2a): distance to the edge of the nearest road of each channel, in metres, inside negative
vec4 rmD(vec2 p){vec2 q=(p-rmC.xy)*rmC.z;return rmC.w>.5&&max(abs(q.x),abs(q.y))<.495?texture2D(rmT,q+.5)*32.:vec4(32.);}
float rmM(vec4 d){return min(min(d.x,d.y),min(d.z,d.w));}
// two edges joined with a round corner of 5 m; and that for the two nearest roads: how far the asphalt is
float rmR(float a,float b){return max(5.,min(a,b))-length(max(vec2(5.-a,5.-b),0.));}
float rmU(vec4 d){vec2 a=vec2(min(d.x,d.y),max(d.x,d.y)),b=vec2(min(d.z,d.w),max(d.z,d.w));return rmR(min(a.x,b.x),min(max(a.x,b.x),min(a.y,b.y)));}
// a sign, w x h metres, seen at f metres a pixel
vec3 flSign(vec2 q,vec2 s,float f){vec2 t=q/s+.5;if(flR(abs(t-.5))>.5)return vec3(0.);
#if __VERSION__>=300
return smoothstep(.3,.7,textureLod(flI,t,max(0.,log2(256.*f/s.x))).rgb);
#else
return texture2D(flI,t).rgb;
#endif
}
`;
// Street, both sides alike: 4 m walking lane for robots (ribbed plates, a steel channel to the road), on wide streets a strip to stand on, then the
// lanes. Where another road runs (dB, its edge) only its walking lanes cross as bars, stop lines lie along its edge, everything else ends.
const FL_ROAD=`
void flRoad(vec2 q,vec2 S,float K,float sd,vec3 P,vec4 X,vec2 vd){vec2 p=P.xz,fq=fwidth(q);float u=q.x,v=q.y,W=S.x,fu=max(fq.x,.004),fv=max(fq.y,.004),fp=max(fu,fv);
  vec4 g=texture2D(flT,p*.25),g2=texture2D(flT,p.yx*.171+.37);float h=mix(g.r,g2.r,.35),st=mix(g.g,g2.g,.35),n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;
  float nr=1.-smoothstep(.03,.2,fp);flK=1.;
  if(K>4.5){// cast stone: 3 m pieces, darker at the foot; the nose of a median with a worn amber rim
    float j=K<5.5?flL(abs(fract(v/3.)-.5)*3.,1.5,.07,fv):0.;flA=vec3(.150,.146,.138)*mix(.6,1.25,n2)*mix(.8,1.15,n3)*(.75+.35*st)*(1.-.65*j);
    if(K>5.5){float r=length(q)-W*.5;flA=mix(flA,vec3(.40,.235,.035)*mix(.6,1.05,n2),flL(r,-.02-W*.09,W*.17,fp)*smoothstep(.30,.46,n3*.6+n2*.4));}
    flW=smoothstep(.62,.7,n1*.6+n2*.4)*.5;return;}
  // the ring roads bend by 45 degrees: past the mitre the pattern of the next stretch
  if(X.y>.5){float s=v>0.?1.:-1.;if(X.y>2.5||(s>0.?X.y<1.5:X.y>1.5)){float e=S.y*.5-W*.20711,y=v*s-e;if(y>-u*.41421){float x=(y-u)*.70711;v=s*(e-(y+u)*.70711);u=-x;fu=fv=fp;}}}
  bool city=K>2.5;float au=abs(u),eu=W*.5-au,dB=32.,sl=0.,ah=1.;vec4 own=1.-step(.5,abs(vec4(0.,1.,2.,3.)-X.x));
  // the other roads: distance, angle (sl: sine) and whether it lies ahead towards +v
  if(city){dB=rmM(mix(rmD(p),vec4(32.),own));if(dB<26.){float a=rmM(mix(rmD(p+vd*2.),vec4(32.),own));sl=abs(a-dB)*.5;ah=a<dB?1.:-1.;if(dB<1.6)sl=max(sl,abs(rmM(mix(rmD(p-vd*2.),vec4(32.),own))-dB)*.5);}}
  float cr=smoothstep(.2,.36,sl),ins=flS(dB,fp)*cr,dp=flS(dB+4.,fp)*cr,op=K==1.?0.:1.-ins,ww=city?4.:1.6,sp=!city?0.:W>60.?5.4:W>22.&&W<28.?2.7:0.,m0=W>80.?2.1:W>60.?1.6:0.,
    Wh=W*.5-ww-sp-m0,ns=max(1.,floor(Wh/(city?4.7:6.4)));bool one=W<(city?17.:10.);float lw=one?2.*Wh:Wh/ns,x=au-m0,li=one?0.:clamp(floor(x/lw),0.,ns-1.),lu=one?u:x-(li+.5)*lw,up=one||u<0.?1.:-1.,id=li+(u>0.&&!one?8.:0.),
    ld=flS(x-Wh,fu)*step(0.,x),tl=lw*.5-abs(lu);// ld: on the lanes; up: the way the traffic goes on this side; tl: distance to the lane's border
  // asphalt: large tone, stones, polished wheel tracks, drips along the middle of a lane
  float rt=exp(-pow((abs(lu)-lw*.25)/(.5+lw*.05),2.))*op*ld,b=.050*mix(.66,1.34,n1)*mix(.78,1.22,n2)*mix(.92,.42+1.15*st,nr);b*=1.-.2*rt;
  b*=1.-.38*exp(-lu*lu/.7)*smoothstep(.30,.85,texture2D(wetN,vec2(v/61.,id*.37+sd*.013)).r)*op*ld;b*=1.+.16*ins*dp;
  vec3 c=b*vec3(.97,1.,1.05);float low=n1*.58+n2*.32+(.5-h)*.05*nr+rt*.055,seam=flL(abs(lu),lw*.5,.05,fu)*op*ld*.5;
  // few repairs, laid the length of a lane, and round covers in the lanes
  if(K!=1.&&ld>0.){float cv=floor(v/43.),h0=flH(cv+id*13.,sd),pa=0.;
    if(h0<.16){float h1=fract(h0*57.31),h2=fract(h0*191.7);float d=flR(abs(vec2(lu,v-(cv+.5)*43.-(h1-.5)*20.))-vec2(lw*.5-.12,mix(3.,9.,h2)));pa=flS(d,fp)*op;c*=mix(1.,h2>.4?.74:1.2,pa);low-=pa*.02;seam=max(seam,flL(d,0.,.1,fp)*op);}
    c=mix(c,vec3(.012),min(seam,1.)*.75);
    cv=floor(v/53.);h0=flH(cv+id*7.,sd+5.);if(h0<.22){vec2 d=vec2(lu-(fract(h0*91.7)-.5)*lw*.3,v-(cv+.5)*53.-(fract(h0*311.)-.5)*30.);float r=length(d);
      if(r<1.4){float k=floor(r/.2),an=atan(d.y,d.x)/6.2831853,cell=abs(fract(an*(4.+k*5.))-.5),rr=abs(fract(r/.2)-.5),bl=mix(.5,smoothstep(.40,.34,cell)*smoothstep(.42,.34,rr),nr);
        vec3 ir=mix(vec3(.012,.012,.013),vec3(.105,.098,.092)*mix(.7,1.2,n3),bl);c=mix(c,vec3(.075,.073,.070)*(.7+.5*st),flS(r-1.2,fp));c=mix(c,vec3(.006),flS(r-1.03,fp));c=mix(c,ir,flS(r-.99,fp));low-=.08*flS(r-1.,fp);}}}
  if(K==1.||W<8.){flA=c;flW=smoothstep(.605,.655,low);flN=(g.ba-.5)*.05*nr*(1.-flW);return;}
  float wr=n3*.5+n2*.3+h*.2*nr+.1*(1.-nr),wo=mix(smoothstep(.36,.50,wr-.07*rt),.74,smoothstep(.15,.6,fp)),dv=flS(abs(mod(v,12.)-6.)-2.6,fv),w=0.,y=0.,slN=0.,lo=1.-cr*flS(dB-1.9,fp);
  if(!city){// decks and ramps: a gutter of cast stone with gratings, edge lines, the middle
    float gi=flS(eu>1.?eu-1.:-1.,fu);if(gi>0.){float j=flL(abs(fract(v/3.)-.5)*3.,1.5,.05,fv);vec3 cs=vec3(.096,.095,.091)*mix(.55,1.25,n3)*(.7+.5*st)*mix(.42,1.,smoothstep(0.,.55,eu))*(1.-.6*j);
      float vv=mod(v,27.)-13.5,d=flR(abs(vec2(vv,eu-.5))-vec2(.95,.37)),s=flL(abs(fract(vv/.21)-.5),0.,.52,fv/.21);cs=mix(cs,mix(vec3(.075,.07,.066),vec3(.003),s*flS(d+.08,fp)),flS(d,fp));c=mix(c,cs,gi);low+=gi*.045;}
    c*=1.-.6*flL(eu,1.02,.07,fu);w=flL(eu,1.5,.24,fu);if(!one&&(li>.5||lu>0.)&&(li<ns-1.5||lu<0.))w+=flS(tl-.12,fu)*dv;if(!one)y=flL(au,.33,.2,fu);}
  else{float edge=5.-length(vec2(5.+eu,max(5.-dB,0.)));edge=mix(-eu,edge,cr);// the kerb line, round at the corners
    // the robots' lane
    float wb=flS(eu-4.,fu),pl=wb*(1.-dp),n4=1.-smoothstep(.05,.17,fv);
    if(pl>0.){float t=flH(floor(v/3.),sd+step(0.,u)*3.),j=flL(abs(fract(v/3.)-.5)*3.,1.5,.06,fv),r=fract(v/.34)-.5,in4=flS(abs(eu-1.95)-1.45,fu);vec3 cs=vec3(.098,.100,.101)*mix(.74,1.2,t)*mix(.62,1.2,n3)*mix(.8,1.15,n2)*mix(1.,.72+.5*st,nr);
      cs*=1.-.5*smoothstep(.22,.34,abs(r))*n4*in4;cs*=1.-.10*(1.-n4)*in4;cs*=1.-.7*max(j,flL(abs(eu-1.95),1.45,.04,fu)*.6);
      float sc=flS(abs(eu-3.82)-.18,fu),s=flL(abs(fract(v/.3)-.5),0.,.6,fv/.3);cs=mix(cs,mix(vec3(.080,.076,.072),vec3(.006),s*flS(abs(eu-3.82)-.10,fu)),sc);
      c=mix(c,cs,pl);low=mix(low,low-.02+(t-.5)*.05,pl);slN=sign(r)*.05*n4*in4*pl*smoothstep(.1,.3,abs(r));flK=1.-.5*pl;}
    // painted lines of the open road
    w=flL(eu,4.45,.2,fu)*lo;if(!one&&(li>.5||lu>0.)&&(li<ns-1.5||lu<0.))w+=flS(tl-.1,fu)*ld*mix(dv*lo,flS(abs(mod(v,2.4)-1.2)-.45,fv)*.55*step(60.,W),ins*dp);
    if(!one)y=(W>60.?flL(au,m0+.12,.24,fu):flL(au,.3,.18,fu))*lo;
    // the strip to stand on: bays 9 m long
    if(sp>0.){float pk=smoothstep(8.,9.,dB),e=eu-4.45;w+=flL(e,sp-.45,.14,fu)*lo*(W>60.?1.:pk);w+=flL(abs(fract(v/9.)-.5)*9.,4.5,.14,fv)*flS(abs(e-sp*.5)-sp*.5+.1,fu)*pk*(W>60.?1.:step(sp*.62,e)+step(e,sp*.2));}
    // crossings: bars where a robots' lane runs over the lanes, stop lines, arrows
    // (bars only where the roads meet at more than about 50 degrees: at less they would lie across each other)
    if(cr>0.&&dB<16.){float xs=smoothstep(.74,.8,sl);w=max(w,xs*wb*dp*flS(abs(eu-2.)-1.6,fu)*flS(abs(fract(dB/2.2)-.5)*2.2-.55,fp));w=max(w,xs*ins*(1.-dp)*(1.-wb)*flS(abs(dB+2.)-1.6,fp)*flS(abs(fract(au/2.2)-.5)*2.2-.55,fu));
      float ap=step(0.,ah*up)*cr*flS(4.45-eu,fu);w+=ap*flS(abs(dB-1.05)-.35,fp)*step(m0+(one?-1.:.42),au);
      float ay=dB-5.5;if(ay>-.5&&ay<8.)w+=ap*ld*max(flS(max(abs(lu)-.12-ay*.34,max(-ay,ay-2.6)),fp),flS(max(abs(lu)-.17,max(2.5-ay,ay-7.)),fp))*step(m0,au);}
    // turning zone: hatched ends, a hexagon, car and robot in it, to be read by who drives up
    float zc=u>0.?X.z:X.w,zh=W>60.?8.:6.,zv=(v-zc)*up,zw=3.6+sp,zu=eu-.25-zw*.5,zd=flR(vec2(abs(zv)-zh,abs(zu)-zw*.5));
    if(zd<fp){float zi=flS(zd,fp),rh=zw*.5-.45,hx=max(abs(zu),abs(zu)*.5+abs(zv)*.86603)-rh,en=flS(zh-2.-abs(zv),fv)*flS(zd+.42,fp);c=mix(c,vec3(.040,.038,.036)*mix(.6,1.3,n2)*mix(.8,1.2,n3)*mix(.92,.6+.8*st,nr),zi);slN*=1.-zi;flK=mix(flK,1.,zi);
      w=mix(w,max(flL(zd,-.2,.16,fp),flSign(vec2(-zu,zv),vec2(1.62,1.62)*rh,fp).r),zi);y=mix(y,max(en*flS(abs(fract((abs(zv)+zu)/1.7)-.5)*1.7-.42,fp),flL(hx,0.,.2,fp)),zi);}
    // now and then a sign in the robots' lane: a robot, or its footprints
    else if(pl>0.&&dB>14.&&zd>7.){float cv=floor(v/46.);vec3 s=flSign(vec2(1.95-eu,(v-(cv+.5)*46.)*up),vec2(2.7,3.9),fp);w=max(w,mod(cv,2.)<.5?s.g:s.b);}
    // kerb line and the shade at its foot
    c*=mix(.5,1.,smoothstep(0.,.8,-edge));c=mix(c,vec3(.13,.128,.122)*mix(.6,1.2,n3),flL(edge,-.28,.3,fp)*.8);c*=1.-.75*flL(edge,-.48,.07,fp);w*=smoothstep(.3,.6,-edge);y*=smoothstep(.3,.6,-edge);low+=.03*smoothstep(1.6,.6,-edge);}
  // paint flakes off with the stones and faster in the wheel tracks; what is gone leaves a pale ghost
  w=min(w,1.);y=min(y,1.);float m=max(w,y);c*=1.+.35*m*(1.-wo);c=mix(c,(y>w?vec3(.40,.235,.035):vec3(.42,.42,.40))*mix(.62,1.05,n2)*(.8+.3*st),m*wo);
  float pu=smoothstep(.605,.655,low);flA=c;flW=pu;flN=((g.ba-.5)*.05*nr+vd*slN)*(1.-pu);}
`;
// pavement pieces: k 1 paving (laid out by the distance to the road), 2 setts, 3 cast concrete, 4 kerb stone, 5 cast iron, 6 pit, 7 asphalt outside a round corner
const FL_PAVE=`varying vec3 vFL;
#if __VERSION__>=300
flat varying vec4 vFM;
#else
varying vec4 vFM;
#endif
// tone of one stone, read from the noise at its middle, so it stays the same whichever way the lists are filled; e: distance to its joint; ax the way
// the courses run, bo 1 for a running bond
float flStone(vec2 q,vec2 S,vec2 ax,float bo,float fp,out vec2 e,out float t2){float r=floor(q.y/S.y),x=q.x/S.x+.5*mod(r,2.)*bo;vec2 f=vec2(fract(x),fract(q.y/S.y));e=min(f,1.-f)*S;
  vec2 m=q+(vec2(.5)-f)*S,pc=ax*m.x+vec2(-ax.y,ax.x)*m.y;vec4 a=flLod(wetN,pc/23.7),b=flLod(wetN,pc.yx/9.1+.4);float k=1.-smoothstep(.35,1.3,fp/S.y);t2=mix(.5,b.r,k);return mix(.5,clamp((a.g+b.g-1.)*1.5+.5,0.,1.),k);}
void flPave(vec2 q,vec3 P,vec3 nm){float up=nm.y;vec2 p=up<.5?vec2(dot(P.xz,vec2(-nm.z,nm.x)),P.y):P.xz,fw=fwidth(p);float fp=max(max(fw.x,fw.y),.004),nr=1.-smoothstep(.03,.2,fp);
  vec4 g=texture2D(flT,p*.31+.11),g2=texture2D(flT,p.yx*.23);float h=mix(g.r,g2.r,.4),st=mix(g.g,g2.g,.4),n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;
  float low=n1*.58+n2*.32,dirt=mix(.62,1.2,n2)*mix(.82,1.12,n3);vec3 c;vec2 e;float t2;
#if FL_KIND==1||FL_KIND==2||FL_KIND==7
  // the courses follow the block; U: metres from the asphalt. Setts with the lamps, a walking strip of large slabs, then calm plaza slabs
  vec2 ax=normalize(vFM.xy);if(abs(ax.x)<abs(ax.y))ax=vec2(-ax.y,ax.x);if(ax.x<0.)ax=-ax;vec2 r=vec2(dot(p,ax),dot(p,vec2(-ax.y,ax.x)));float U=P.y<2.&&up>.5?rmU(rmD(p)):32.,F=P.y<.5?.0:.4;
  float tar=0.;
  #if FL_KIND==7
  tar=flS(U-.4,.3);if(tar<1.)U=2.;
  #else
  if(P.y<.5)tar=flS(U,fp);
  #endif
  if(tar>=1.){c=.050*mix(.66,1.34,n1)*mix(.78,1.22,n2)*mix(.92,.42+1.15*st,nr)*vec3(.873,.9,.945);c*=mix(.5,1.,smoothstep(0.,.8,-U));low+=(.5-h)*.05*nr;flN=(g.ba-.5)*.05*nr;flK=1.;}
  else{
  #if FL_KIND==2
  float zn=0.;
  #else
  float zn=step(4.,U)+step(10.6,U);
  #endif
  float t=flStone(r,zn<.5?vec2(.75,.5):zn<1.5?vec2(3.,1.5):vec2(4.8),ax,zn<1.5?1.:0.,fp,e,t2),jw=zn<.5?.03:zn<1.5?.028:.04,j=max(flS(e.x-jw,fp),flS(e.y-jw,fp)),me=min(e.x,e.y);
  if(zn<.5){c=vec3(.106,.108,.110)*mix(.55,1.45,t)*dirt*mix(1.,.72+.5*st,nr)*mix(1.,.6+.4*smoothstep(0.,.14,me),nr);low+=(t2-.5)*.06+j*.05;flN=(vec2(t,t2)-.5)*.06;}
  else if(zn<1.5){c=vec3(.136,.138,.138)*mix(.78,1.22,t)*dirt*mix(1.,.74+.46*st,nr);c*=1.-.3*smoothstep(.30,.0,me)*n3;low+=(t2-.5)*.09+j*.03;flN=(vec2(t,t2)-.5)*.028;}
  else{c=vec3(.120,.122,.123)*mix(.84,1.16,t)*dirt*mix(.8,1.15,n1)*mix(1.,.75+.45*st,nr);c*=1.-.35*smoothstep(.45,.85,texture2D(wetN,p/19.+.2).g);low+=(t2-.5)*.07+j*.03;flN=(vec2(t,t2)-.5)*.02;
    // bays for five robots in a row where a wide place is left between road and houses; the middle of the field decides for all of it
    vec2 bc=floor(r/vec2(56.,34.));float bh=flH(bc.x,bc.y+ax.x*7.);if(bh<.42&&P.y<2.){vec2 cc=(bc+.5)*vec2(56.,34.),wc=ax*cc.x+vec2(-ax.y,ax.x)*cc.y,l=r-cc,s=(wc-stC.xy)*stC.z;
      if(flR(abs(l)-vec2(15.2,5.2))<0.&&rmU(rmD(wc))>19.&&flR(abs(s))<.48){float bd=0.;for(int i=0;i<3;i++)bd=max(bd,flLod(stN,vec2(((s+ax*stC.z*float(i-1)*10.).x+.5)*.5,(s+ax*stC.z*float(i-1)*10.).y+.5)).a);
        if(bd<.05){float wo=mix(smoothstep(.36,.50,n3*.5+n2*.3+h*.2),.7,smoothstep(.15,.6,fp)),k=floor(l.x/6.+.5),ln=max(flL(abs(l.x-k*6.),3.,.18,fp)*flS(abs(l.y)-5.,fp),flL(l.y,4.9,.18,fp)*flS(abs(l.x)-15.1,fp));
          ln=max(ln,flSign(vec2(l.x-k*6.,l.y+1.5),vec2(2.6,3.6),fp).g*step(fract(bh*37.+k*.4),.45));c=mix(c,vec3(.40,.40,.38)*mix(.62,1.05,n2),ln*wo*.8);}}}}
  c=mix(c,vec3(.016),j*.85);
  #if FL_KIND==1
  // a pale border stone between the strips
  c=mix(c,vec3(.165,.162,.155)*mix(.6,1.15,n3),flL(U,4.,.32,fp));
  if(P.y<.5){float ks=flS(abs(U-.27)-.27,fp);c=mix(c,vec3(.185,.180,.172)*mix(.6,1.15,n2)*mix(.8,1.1,n3)*(.75+.5*st),ks);c*=1.-.7*flL(U,.57,.07,fp);}
  #endif
  }
#elif FL_KIND==3
  c=vec3(.128,.126,.120)*dirt*mix(.75,1.2,n1)*mix(1.,.75+.45*st,nr);
#elif FL_KIND==4
  float j=flL(abs(fract(q.x/3.)-.5)*3.,1.5,.06,fp);c=vec3(.185,.180,.172)*mix(.6,1.15,texture2D(wetN,p/7.3).r)*mix(.8,1.1,n3)*mix(1.,.7+.55*st,nr);c*=1.-.7*j;if(up<.5)c*=mix(.42,1.,smoothstep(.34,.66,vFL.y));low-=.03;
#elif FL_KIND==5
  c=mix(vec3(.052,.050,.050),vec3(.090,.062,.044),smoothstep(.5,.75,n3)*.7)*mix(.8,1.35,h)*mix(.8,1.2,n2);low-=.04;
#else
  c=vec3(.006);low=0.;
#endif
  flA=c;flW=smoothstep(.615,.665,low);}
`;
// yards at a building's foot: cast concrete in 6 m bays, stained; q in the building's own frame
const FL_YARD=`void flYard(vec2 q,vec2 p,float fp){float nr=1.-smoothstep(.03,.2,fp);vec4 g=texture2D(flT,p*.31+.11),g2=texture2D(flT,p.yx*.23);float h=mix(g.r,g2.r,.4),st=mix(g.g,g2.g,.4),
  n1=texture2D(wetN,p/83.).r,n2=texture2D(wetN,p.yx/17.+.3).g,n3=texture2D(wetN,p/4.3).r;vec2 b=floor(q/6.),e=(.5-abs(fract(q/6.)-.5))*6.;float t=flH(b.x,b.y),k=1.-smoothstep(1.,5.,fp);
  vec3 c=vec3(.112,.113,.112)*mix(1.,.75+.45*st,nr)*mix(.93,.78+.36*t,k);c*=mix(.6,1.25,n2)*mix(.8,1.14,n3)*mix(.8,1.15,n1);c*=1.-.4*smoothstep(.45,.85,texture2D(wetN,p/19.+.2).g);
  float j=max(flS(e.x-.035,fp),flS(e.y-.035,fp));c=mix(c,vec3(.016),j*.8);flA=c;flN=(vec2(t,fract(t*7.3))-.5)*.02*k;flW=smoothstep(.60,.655,n1*.58+n2*.32+(.5-h)*.04*nr+j*.02);}
`;
// one material for a kind of pavement (upright faces take the grain along the wall); the wet ground wraps it
function flMat(k){const iron=k===5,m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:iron?.35:0,roughness:iron?.55:.85,envMapIntensity:.4});m.customProgramCacheKey=()=>'flpave'+k;m.defines=Object.assign({},m.defines,{FL_KIND:k});
  m.onBeforeCompile=s=>{flUse(s);const F='varying vec3 vFL;\n#if __VERSION__>=300\nflat varying vec4 vFM;\n#else\nvarying vec4 vFM;\n#endif\n';
    s.vertexShader=F+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vFL=position;vFM=vec4(1.,0.,0.,1.);
    #ifdef USE_INSTANCING
    vFM=vec4(instanceMatrix[0].xz,instanceMatrix[2].xz);
    #endif`);
    s.fragmentShader=FL_FN+FL_PAVE+s.fragmentShader.replace('#include <color_fragment>','flPave(vFL.xz,vWG,normalize(vWU));flA*=vColor;diffuseColor.rgb=flA;')};
  return wetMat(m,{fl:1,key:'fl'+k,k:1})}
const FL_M={conc:1,panel:2,gun:3,curb:4,steel:5,dark:6,asph:7,paintW:3};
