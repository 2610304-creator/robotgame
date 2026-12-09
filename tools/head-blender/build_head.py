import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# Hero head for the sports-car robot, built in stages from a study of Metal Cardbot faces (Red Blitz, Sky Gallop, Heavy Iron W,
# Blue Cop). What they share and what this head takes from it:
#  - the head is layered armour, not one smooth shell: a dark inner head with separate helmet plates and gaps between them
#  - a centre plate comes down the forehead to a point on a V brow; deep-set, slanted, pupil-less eyes under the brow
#  - a small grey faceplate framed by a V jaw guard in the main colour; big, detailed ear modules
# Proportions (golden ratio): brow line at 0.618 of the head height, faceplate height : face height = 0.6.
# STAGE (env): 1 proportion blockout, 2 primary masses, 3 plate split and layering, 4 details (final, exported).
STAGE=int(os.environ.get('STAGE','4'))
from mathutils.bvhtree import BVHTree
def surf_y(o,x,z):
    bv=BVHTree.FromObject(o,C.evaluated_depsgraph_get()); h=bv.ray_cast(G(x,2,z),G(0,-1,0))
    return h[0].z if h[0] else None
def fgroove(o,slab,sc=.965):  # panel line: the part of slab near o's surface is cut out of o
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c)
    cen=sum((v.co for v in c.data.vertices),Vector())/len(c.data.vertices)
    for v in c.data.vertices: v.co=cen+(v.co-cen)*sc
    boolean(slab,c,'DIFFERENCE'); boolean(o,slab)
def band(pts,w):  # thin strip polygon along a 2D polyline
    up=[(a,b+w/2) for a,b in pts]; dn=[(a,b-w/2) for a,b in pts]; return up+dn[::-1]
def strip(pts,w):  # strip polygon of width w along a 2D polyline (mitred offsets both sides)
    import math as m
    L=[];R=[]
    for i,(x,y) in enumerate(pts):
        d=[]
        if i>0: d.append((x-pts[i-1][0],y-pts[i-1][1]))
        if i<len(pts)-1: d.append((pts[i+1][0]-x,pts[i+1][1]-y))
        ns=[(-b/m.hypot(a,b),a/m.hypot(a,b)) for a,b in d]
        nx=sum(n[0] for n in ns);ny=sum(n[1] for n in ns);l=m.hypot(nx,ny);nx/=l;ny/=l
        c=max(.3,sum(n[0]*nx+n[1]*ny for n in ns)/len(ns)); h=w/2/c
        L.append((x+nx*h,y+ny*h));R.append((x-nx*h,y-ny*h))
    return L+R[::-1]
def xs(k,a,b): return (min(k*a,k*b),max(k*a,k*b))
def join(name,objs):
    o=objs[0]
    for q in objs[1:]: boolean(o,q,'UNION')
    o.name=name; return o
def mpoly(poly,k):
    p=[(k*x,y) for x,y in poly]; return p if k>0 else p[::-1]
# ---------------- key lines (head-local units; head bone origin at y 0) ----------------
Y0,Y1=.08,.67                      # chin/neck line .. crown
BROW=Y0+(Y1-Y0)*.618               # 0.445: brow line on the golden section
EYE=BROW-.05                       # eye line
FACE_TOP,CHIN=.315,.12             # faceplate: (.315-.12)/(.445-.12) = 0.6 ~ golden
EARY,EARZ=.32,-.05                 # ear centre
# ---------------- helmet envelope: a block cut by planes (angular, faceted) ----------------
HB=(-.235,.235,Y0,Y1,-.33,.25)
HP=symm([((0,.47,.25),(0,.62,.78)),((0,.67,-.14),(0,.8,-.6)),((0,.3,-.33),(0,-.6,-.8)),
         ((.14,.67,0),(.8,.6,0)),((.235,.45,0),(.95,.31,0)),((.235,.3,0),(.97,-.25,0)),((.235,0,-.18),(.8,0,-.6)),((.235,0,.1),(.85,0,.53)),
         ((0,0,-.3),(.3,0,-.95)),((.16,.58,.14),(.5,.62,.6)),((.16,.62,-.24),(.5,.62,-.6)),((.16,.3,-.3),(.55,-.5,-.67))])
def env(nm,h=0):  # the envelope offset by h along every plane
    b=(HB[0]-h,HB[1]+h,HB[2]-h,HB[3]+h,HB[4]-h,HB[5]+h)
    return chopped(nm,b,[(tuple(p[i]+Vector(n).normalized()[i]*h for i in range(3)),n) for p,n in HP])
FACECUT=[(-.205,-.3),(.205,-.3),(.205,BROW),(0,BROW-.035),(-.205,BROW)]   # face opening, V at the brow
OCT=lambda r,y,z,rot=math.pi/8:[(z+r*math.cos(i*math.pi/4+rot),y+r*math.sin(i*math.pi/4+rot)) for i in range(8)]
PARTS={}
if STAGE==1:
    # proportion blockout: envelope, inner head, face plane, ears, eye line
    e=env('helmet'); boolean(e,prism('fc',FACECUT,'z',.02,.6)); PARTS['helmet']='car'
    hull('core',[(.17,Y0,.0),(.17,Y0,-.22),(.19,.6,.15),(.19,.6,-.25),(.12,.1,.17),(0,.06,.18),(0,.44,.21),(.17,.44,.19)]); PARTS['core']='dark'
    prism('mask',[(0,CHIN),(.1,.14),(.105,FACE_TOP),(-.105,FACE_TOP),(-.1,.14)],'z',.18,.22); PARTS['mask']='silver'
    join('graphite',[prism('ear',OCT(.1,EARY,EARZ),'x',*xs(k,.2,.27)) for k in (1,-1)]); PARTS['graphite']='graphite'
    prism('eyes',[(-.17,EYE+.01),(-.04,EYE-.01),(.04,EYE-.01),(.17,EYE+.01),(.17,EYE+.03),(-.17,EYE+.03)],'z',.18,.2); PARTS['eyes']='eye'
else:
    # ================= STAGE 2: primary masses =================
    # inner head (dark): fills the helmet; its front is the deep eye band and the face recess
    core=env('core',-.03)
    boolean(core,prism('cf',[(-.3,-.3),(.3,-.3),(.3,BROW+.01),(-.3,BROW+.01)],'z',.155,.6))
    # under the V jaw the inner head is cut away, so the V reads against the neck instead of a dark block
    boolean(core,prism('cv',[(-.3,-.3),(.3,-.3),(.3,.2),(.2,.2),(0,.075),(-.2,.2),(-.3,.2)],'z',-.6,.6))
    # helmet shell (main colour): .028 thick, open over the face below the V brow line
    helm=env('helmet'); boolean(helm,env('hin',-.028)); boolean(helm,prism('fc',FACECUT,'z',.0,.6))
    # V brow (silver): a chevron bar riding proud of the forehead planes
    BRW=[(-.218,BROW+.004),(0,BROW-.042),(.218,BROW+.004),(.222,BROW+.05),(0,BROW+.0),(-.222,BROW+.05)]
    brow=prism('brow',BRW,'z',.08,.4); boolean(brow,env('bo',.016),'INTERSECT')
    # faceplate (silver): small faceted pentagon with a centre keel
    MASK=[(0,FACE_TOP),(.092,FACE_TOP-.006),(.098,.258),(.046,.165),(0,CHIN)]
    def maskhull(nm,g=0,z0=.1):
        P=[(x+(g if x>0 else 0),y,.198) for x,y in MASK]
        return hull(nm,P+[(0,.225,.232),(0,FACE_TOP,.215),(0,CHIN,.19)]+[(x*.9,y,z0) for x,y in MASK])
    mask=maskhull('mask')
    # jaw guard (main colour): one V piece framing the faceplate, wrapping back to the ears
    jaw=hull('jaw',[(.212,.358,.155),(.212,.358,.0),(.2,.21,.14),(.2,.21,-.05),(.16,.18,-.05),(.09,.13,.1),(.0,.08,.2),(0,.1,.1),(.12,.345,.2),(0,.345,.214)])
    boolean(jaw,prism('jm',[(0,CHIN-.005),(.051,.158),(.103,.26),(.097,.33),(.096,.6),(-.096,.6),(-.097,.33),(-.103,.26),(-.051,.158)],'z',-.1,.5))
    # under-jaw fill (main colour): set back behind the V so the jaw stays slim but no cavity shows below it
    uf=env('uf',-.006); boolean(uf,prism('ufc',[(-.3,-.3),(.3,-.3),(.3,.205),(.2,.205),(0,.08),(-.2,.205),(-.3,.205)],'z',-.6,.125),'INTERSECT')
    jaw=join('jaw',[jaw,uf])
    # ears: octagonal modules
    ears=[prism('ear',OCT(.1,EARY,EARZ),'x',*xs(k,.19,.262)) for k in (1,-1)]
    # eyes: slanted pupil-less slits deep under the brow
    eyes=[prism('ey',mpoly([(.035,EYE-.015),(.14,EYE+.01),(.178,EYE+.035),(.168,EYE+.01),(.12,EYE-.015),(.045,EYE-.03)],k),'z',.14,.185) for k in (1,-1)]
    extra=[]
    if STAGE>=3:
        # ================= STAGE 3: split the helmet into plates and layer them =================
        # centre plate: two gaps run over the crown and come together in a point on the brow; the plate between rides .012 higher
        CP=[(.072,.95),(.072,.53),(0,BROW-.001),(-.072,.53),(-.072,.95)]
        for k in (1,-1):
            boolean(helm,prism('g',strip([(k*.079,.95),(k*.079,.53),(0,BROW-.004)],.013),'z',-.6,.6))
        cap=env('cap',.012); boolean(cap,env('ci',-.01)); boolean(cap,prism('cpc',CP,'z',-.6,.6),'INTERSECT')
        boolean(cap,prism('fc2',FACECUT,'z',.0,.6))
        helm=join('helmet',[helm,cap])
        # side / back split: a gap behind each ear running from the crown edge down to the neck
        for k in (1,-1):
            boolean(helm,prism('sg',strip([(-.06,.8),(-.13,.6),(-.19,.44),(-.18,.22),(-.1,0)],.012),'x',*xs(k,.095,.5)))
        # back plates sit a step lower than the side plates
        for k in (1,-1):
            st=env('st',.01); boolean(st,env('sti',-.004))
            boolean(st,prism('sr',[(-.06,.8),(-.13,.6),(-.19,.44),(-.18,.22),(-.1,0),(.3,0),(.3,.8)],'x',*xs(k,.095,.5)),'DIFFERENCE')
            boolean(st,prism('sx',[(-.5,-.2),(.5,-.2),(.5,1),(-.5,1)],'x',*xs(k,.095,.5)),'INTERSECT')
            boolean(helm,st)
        # faceplate: an inset border line following its outline
        fgroove(mask,prism('mb',strip([(-.074,FACE_TOP-.02),(-.079,.258),(-.034,.175),(0,CHIN+.025),(.034,.175),(.079,.258),(.074,FACE_TOP-.02)],.006),'z',-1,1),.9)
        # ears: stepped outer ring with a recessed face
        for i,k in enumerate((1,-1)):
            boolean(ears[i],prism('er',OCT(.074,EARY,EARZ),'x',*xs(k,.245,.3)))
    gr=[];lights=[]
    if STAGE>=4:
        # ================= STAGE 4: details =================
        for i,k in enumerate((1,-1)):
            # ear turbine: recessed face with 8 radial fins and an octagonal hub ringed with light; a silver blade points forward
            for j in range(8):
                a=j*math.pi/4
                f=prism('fin',[(-.004,.03),(.004,.03),(.004,.07),(-.004,.07)],'x',*xs(k,.235,.252))
                f.rotation_euler=(a,0,0); f.location=G(0,EARY,EARZ); C.view_layer.update()
                C.view_layer.objects.active=f; bpy.ops.object.select_all(action='DESELECT'); f.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=False)
                gr.append(f)
            gr.append(prism('hub',OCT(.032,EARY,EARZ),'x',*xs(k,.235,.258)))
            lr=prism('lr',OCT(.04,EARY,EARZ),'x',*xs(k,.235,.25)); boolean(lr,prism('lri',OCT(.032,EARY,EARZ),'x',*xs(k,.2,.3))); lights.append(lr)
            bl=hull('eb',[(k*.25,.355,EARZ+.08),(k*.25,.285,EARZ+.08),(k*.234,.322,EARZ+.205),(k*.258,.35,EARZ+.085),(k*.258,.29,EARZ+.085),(k*.247,.32,EARZ+.185),
                          (k*.212,.36,EARZ+.08),(k*.212,.28,EARZ+.08),(k*.212,.322,EARZ+.205)],mirror=False)
            boolean(mask,bl,'UNION')
            # side plate: a slanted panel line above the ear
            fgroove(helm,prism('sl',strip([(.13,.5),(-.02,.53),(-.12,.6)],.006),'x',*xs(k,.15,.5)),.95)
            # back plate: two short vent slots
            for dy in (0,.05):
                v=prism('vs',strip([(-.22,.36+dy),(-.27,.38+dy)],.014),'x',*xs(k,.12,.5)); boolean(v,env('vi',-.012),'DIFFERENCE'); boolean(helm,v)
            # jaw guard: a small angled intake
            boolean(jaw,prism('ck',mpoly([(.13,.262),(.188,.29),(.19,.272),(.135,.24)],k),'z',.12,.4))
            gr.append(prism('ckf',mpoly([(.13,.262),(.188,.29),(.19,.272),(.135,.24)],k),'z',.1,.165))
        # forehead sensor: a small angular light on the point of the centre plate
        lights.append(hull('sen',[(0,BROW+.022,.262),(0,BROW+.06,.252),(.014,BROW+.04,.257),(0,BROW+.035,.24),(.01,BROW+.04,.24)]))
        # light lines in the bottom of the centre-plate gaps, over the crown (cue from Sky Gallop)
        for k in (1,-1):
            ln=prism('ln',strip([(k*.079,.95),(k*.079,.53),(0,BROW-.004)],.006),'z',-.6,.6)
            boolean(ln,env('lo',-.012),'INTERSECT'); boolean(ln,env('li',-.03)); boolean(ln,prism('lf',FACECUT,'z',.0,.6))
            boolean(ln,prism('lb',[(-.5,-1),(.5,-1),(.5,1),(-.5,1)],'z',-1,-.12))
            lights.append(ln)
    helm=join('helmet',[helm,jaw]+ears)
    eyes=join('eyes',eyes+lights)
    if gr: join('graphite',gr); PARTS['graphite']='graphite'
    PARTS.update({'helmet':'car','core':'dark','mask':'silver','eyes':'eye','brow':'silver'})
