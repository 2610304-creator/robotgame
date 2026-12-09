import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# ---------------- helmet ----------------
HC=[ # y, half-width, front z, back z (distance behind), exponent
 (.05,.15,.08,.22,2.6),(.16,.19,.13,.265,2.8),(.27,.212,.2,.29,3.0),(.36,.226,.236,.3,3.1),(.44,.224,.238,.296,3.0),
 (.51,.207,.214,.282,2.8),(.565,.176,.17,.252,2.6),(.6,.132,.118,.205,2.4),(.622,.074,.062,.13,2.2),(.632,.012,.01,.02,2.0)]
def shrink(H,d,dy=0): return [(y,a-d,zf-d,zb-d,n) for (y,a,zf,zb,n) in H]
helm=loft('helmet',HC,.05,.632,nr=30,nu=80)
boolean(helm,loft('hin',shrink(HC,.024),.02,.606,nr=24,nu=64))
# panel grooves: two lines either side of the crest and a ring around the ear, cut only into the outer skin
def groove(slab):
    g=loft('gin',shrink(HC,.006),.0,.626,nr=24,nu=64)
    boolean(slab,g,'DIFFERENCE'); boolean(helm,slab)
for k in (1,-1):
    groove(prism('gs',[(-.2,.36),(.4,.36),(.4,.8),(-.2,.8)],'x',min(k*.062,k*.069),max(k*.062,k*.069)))
# neck guard line around the back of the helmet
groove(prism('gb',[(-.12,.3),(-.6,.3),(-.6,.307),(-.12,.307)],'x',-.5,.5))
# brow: V-shaped front opening over the face
brow=[(-.3,-.2),(.3,-.2),(.3,.33),(.18,.372),(.12,.362),(.055,.348),(0,.338),(-.055,.348),(-.12,.362),(-.18,.372),(-.3,.33)]
boolean(helm,prism('c1',brow,'z',0.0,.6))
# side cut: helmet comes down to the temples in front, over the ears, and down to the nape behind
side=[(.7,.335),(.15,.335),(.07,.33),(.015,.315),(-.045,.27),(-.1,.2),(-.135,.1),(-.15,-.2),(.7,-.2)]
boolean(helm,prism('c2',side,'x',-.5,.5))
# crest: a blade from the brow over the crown, swept back, with a raised forehead point
def midline(y0f,y1b,n=60):
    # outer helmet profile at x=0: up the front from y0f, over the top, down the back to y1b -> list of (z,y)
    top=HC[-1][0]; pts=[]
    for i in range(n+1):
        y=y0f+(top-y0f)*(i/n)**.8; a,zf,zb,nn=catmull(HC,y); pts.append((zf,y))
    for i in range(1,n+1):
        y=top-(top-y1b)*(i/n)**1.25; a,zf,zb,nn=catmull(HC,y); pts.append((-zb,y))
    return pts
def ridge(name,pts,hf,wf,sink=.02):
    # wedge along a (z,y) path: ridge raised hf(t) off the surface, base +-wf(t) sunk below it
    bm=bmesh.new(); rows=[]; N=len(pts)
    for i,(z,y) in enumerate(pts):
        t=i/(N-1); a=pts[max(i-1,0)]; b=pts[min(i+1,N-1)]
        tz,ty=b[0]-a[0],b[1]-a[1]; L=math.hypot(tz,ty); nz,ny=ty/L,-tz/L
        if nz*z+ny*(y-.3)<0: nz,ny=-nz,-ny
        h=hf(t); w=wf(t)
        rows.append([bm.verts.new(G(-w,y-ny*sink,z-nz*sink)),bm.verts.new(G(0,y+ny*h,z+nz*h)),bm.verts.new(G(w,y-ny*sink,z-nz*sink))])
    for i in range(N-1):
        A,B=rows[i],rows[i+1]
        bm.faces.new((A[0],A[1],B[1],B[0]));bm.faces.new((A[1],A[2],B[2],B[1]));bm.faces.new((A[2],A[0],B[0],B[2]))
    bm.faces.new(rows[0]);bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return link(name,bm)
ML=midline(.338,.31)
def _ss(a,b,t): u=min(1,max(0,(t-a)/(b-a))); return u*u*(3-2*u)
crest=ridge('crest',ML,lambda t:(.034+.03*math.sin(min(1,t*1.6)*math.pi/2))*(1-_ss(.42,.9,t))+.006*_ss(.42,.9,t),lambda t:.034-.016*t)
boolean(helm,crest,'UNION')
# horns: short broad swept blades flanking the crest
for k in (1,-1):
    h=hull('horn',[(k*.07,.57,.15),(k*.118,.548,.13),(k*.135,.55,.03),(k*.08,.6,.08),(k*.14,.67,-.05),(k*.165,.705,-.1),(k*.17,.69,-.11),(k*.14,.6,-.04)],mirror=False)
    boolean(helm,h,'UNION')
finish(helm,.004,2,30,dec=.33)
# ---------------- face ----------------
FP=[(.15,.43,.1),(0,.43,.17),(.17,.34,.0),(.155,.34,.125),(.06,.345,.198),(0,.345,.205),
    (.175,.26,-.03),(.165,.25,.1),(.085,.245,.188),(0,.245,.198),
    (.165,.17,-.07),(.135,.165,.095),(.065,.165,.178),(0,.165,.188),
    (.135,.1,-.1),(.095,.09,.075),(.05,.07,.152),(0,.065,.162),
    (.04,.045,.122),(.08,.058,.0),(.1,.08,-.11),(.15,.32,-.16),(.15,.15,-.15),(0,.3,-.16)]
face=hull('face',FP)
# mouthplate: the lower face as a raised plate (panel line where it meets the cheeks), pronounced chin
mp=hull('mp',[(0,.205,.205),(.06,.2,.192),(.085,.15,.17),(.07,.09,.145),(.035,.058,.14),(0,.054,.15),(0,.12,.1),(.07,.18,.1)])
boolean(face,mp,'UNION')
# nose bridge
nose=hull('nose',[(0,.34,.212),(.018,.34,.205),(.024,.255,.208),(0,.245,.228),(0,.3,.19),(.018,.3,.185)])
boolean(face,nose,'UNION')
# eye sockets: sharp, slanted, tip pointing out and up
EYE=[(.03,.305),(.045,.321),(.138,.336),(.158,.329),(.134,.3),(.052,.293)]
for k in (1,-1):
    pts=[(k*(x+(x-.09)*.06),y+(y-.318)*.25) for x,y in EYE]
    if k<0: pts.reverse()
    boolean(face,prism('eye',pts,'z',.17,.4))
# cheek panel lines: from the eye's outer corner down to the jaw
def fgroove(o,slab,sc=.965):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c)
    cen=sum((v.co for v in c.data.vertices),Vector())/len(c.data.vertices)
    for v in c.data.vertices: v.co=cen+(v.co-cen)*sc
    boolean(slab,c,'DIFFERENCE'); boolean(o,slab)
for k in (1,-1):
    ln=[(k*.158,.3),(k*.165,.3),(k*.11,.11),(k*.103,.11)]
    if k<0: ln.reverse()
    fgroove(face,prism('cl',ln,'z',-.5,.5))
def strip(pl,hw):
    L=[];R=[]
    for i,(x,y) in enumerate(pl):
        a=pl[max(i-1,0)];b=pl[min(i+1,len(pl)-1)];tx,ty=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,ty);nx,ny=-ty/l*hw,tx/l*hw
        L.append((x+nx,y+ny));R.append((x-nx,y-ny))
    return L+R[::-1]
# mouthplate outline: from beside the nose, around the mouth, across above the chin
fgroove(face,prism('mp',strip([(-.088,.228),(-.082,.15),(-.06,.1),(0,.088),(.06,.1),(.082,.15),(.088,.228)],.0032),'z',-.5,.5))
# mouth line
boolean(face,prism('mouth',[(-.05,.142),(.05,.142),(.046,.135),(-.046,.135)],'z',.1,.4))
finish(face,.0035,2,30,dec=.6)
# eyes (emissive), set into the sockets
eL=prism('eyes',[(x,y) for x,y in EYE],'z',.15,.192)
eR=prism('eR',list(reversed([(-x,y) for x,y in EYE])),'z',.15,.192)
boolean(eL,eR,'UNION')
# ---------------- ears: graphite housing, silver rim, cyan light ----------------
def cyl(name,r,x0,x1,y,z,n=32):
    bm=bmesh.new()
    a=[bm.verts.new(G(x0,y+r*math.sin(2*math.pi*i/n),z+r*math.cos(2*math.pi*i/n))) for i in range(n)]
    b=[bm.verts.new(G(x1,y+r*math.sin(2*math.pi*i/n),z+r*math.cos(2*math.pi*i/n))) for i in range(n)]
    bm.faces.new(a);bm.faces.new(b)
    for i in range(n):
        j=(i+1)%n;bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return link(name,bm)
EY,EZ=.272,-.06
ears=None;rims=None;lights=None
for k in (1,-1):
    e=cyl('ear',.064,k*.15,k*.236,EY,EZ)
    r=cyl('rim',.054,k*.2,k*.246,EY,EZ); boolean(r,cyl('rc',.038,k*.19,k*.26,EY,EZ))
    l=cyl('lt',.038,k*.2,k*.238,EY,EZ)
    if ears is None: ears,rims,lights=e,r,l
    else: boolean(ears,e,'UNION');boolean(rims,r,'UNION');boolean(lights,l,'UNION')
finish(ears,.005,2,30);finish(rims,.004,1,30)
ears.name='ears';rims.name='rims';lights.name='lights'
# ---------------- core: dark fill inside ----------------
core=hull('core',[(.14,.04,.0),(.14,.04,-.2),(.15,.45,.08),(.15,.45,-.24),(0,.55,-.1),(0,.03,-.05)])
finish(core,.01,2,30)
PARTS={'helmet':'car','face':'silver','eyes':'eye','ears':'graphite','rims':'silver','lights':'eye','core':'dark'}
