import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# Original hero head for the sports-car robot (Metal Cardbot inspired, not a copy): an angular, faceted red helmet with a
# keel crest, a sharp visor brow over a dark eye band with pupil-less glowing slits, a small silver mouthplate between
# angular red cheek guards, and hexagonal ear modules with swept-back fins. No gold, nothing round.
# helmet: a block cut by deliberate planes (crisp, designed facets instead of a rounded shell)
HP=symm([((0,.46,.245),(0,.6,.8)),((0,.66,-.21),(0,.8,-.6)),((0,.645,.06),(0,.99,.14)),((0,.36,-.335),(0,-.62,-.78)),
         ((.13,.67,0),(.8,.6,0)),((.23,.44,0),(.94,.34,0)),((.23,.44,0),(.975,-.22,0)),((.23,0,-.17),(.8,0,-.6)),((.23,0,.1),(.85,0,.53)),
         ((0,0,-.262),(.36,0,-.93)),
         ((.16,.565,.14),(.5,.62,.6)),((.16,.62,-.26),(.5,.62,-.6)),((.16,.3,-.3),(.55,-.5,-.67))])
HB=(-.23,.23,.08,.67,-.335,.245)
def helm_off(nm,h):  # exact offset of the faceted helmet: every plane pushed out by h
    b=(HB[0]-h,HB[1]+h,HB[2]-h,HB[3]+h,HB[4]-h,HB[5]+h)
    return chopped(nm,b,[(tuple(p[i]+Vector(n).normalized()[i]*h for i in range(3)),n) for p,n in HP])
def plate(cutter,h):  # armour plate: the part of the helmet skin inside cutter, raised h
    s=helm_off('po',h); boolean(s,helm_off('pi',-.03)); boolean(s,cutter,'INTERSECT'); return s
helm=chopped('helmet',HB,HP)
from mathutils.bvhtree import BVHTree
def surf_y(o,x,z):  # top surface height of o above (x,z)
    bv=BVHTree.FromObject(o,C.evaluated_depsgraph_get()); h=bv.ray_cast(G(x,2,z),G(0,-1,0))
    return h[0].z if h[0] else None
def fgroove(o,slab,sc=.965):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c)
    cen=sum((v.co for v in c.data.vertices),Vector())/len(c.data.vertices)
    for v in c.data.vertices: v.co=cen+(v.co-cen)*sc
    boolean(slab,c,'DIFFERENCE'); boolean(o,slab)
def band(pts,w):  # thin strip polygon (z,y) along a polyline, w wide
    up=[(z,y+w/2) for z,y in pts]; dn=[(z,y-w/2) for z,y in pts]; return up+dn[::-1]
# helmet rim line: from the brow ends back along the sides, rising, then across the back
fgroove(helm,prism('rim',band([(.3,.452),(.16,.458),(-.12,.535),(-.4,.5)],.008),'x',-.5,.5))
# open the face below the brow: cheek guards, eye band and mouthplate sit there
boolean(helm,prism('c1',[(-.19,-.2),(.19,-.2),(.19,.445),(0,.405),(-.19,.445)],'z',.06,.6))
# visor brow: a sharp ledge with a shallow V, jutting over the eye band
brow=hull('brow',[(0,.405,.262),(0,.445,.258),(.12,.43,.245),(.2,.455,.2),(.215,.465,.15),(.12,.47,.235),(0,.47,.24),
                  (0,.43,.2),(.2,.44,.13),(.2,.47,.13),(0,.48,.2)])
boolean(helm,brow,'UNION')
# keel crest: a narrow raised ridge from the brow point over the crown
pts=[]
for i in range(17):
    z=.245-i*.03; y=surf_y(helm,0,z)
    if y is None or y<.47: continue
    t=min(1,(.245-z)/.08,(z+.24)/.18)   # taper in at both ends
    if t<=0: continue
    pts+=[(0,y+.024*t,z),(.019*t+.004,y+.004,z),(0,y-.03,z)]
pts+=[(0,.47,.262),(0,.44,.25)]
crest=hull('crest',pts)
boolean(helm,crest,'UNION')
# cheek guards: angular red plates from the ears down to the chin, framing the mouthplate
for k in (1,-1):
    ch=hull('ch',[(k*.205,.35,.15),(k*.095,.322,.205),(k*.098,.29,.21),(k*.066,.14,.195),(k*.056,.1,.175),(k*.205,.22,.11),
                   (k*.094,.24,.222),(k*.205,.29,.152),
                   (k*.205,.35,.04),(k*.095,.32,.1),(k*.056,.1,.06),(k*.205,.2,.02)],mirror=False)
    boolean(helm,ch,'UNION')
    sl=[(k*.125,.262),(k*.188,.29),(k*.19,.272),(k*.13,.24)]
    if k<0: sl.reverse()
    boolean(helm,prism('ck',sl,'z',.13,.4))
# ears: hexagonal modules with a stepped outer face
def hexp(name,r,x0,x1,y,z,rot=0):
    P=[(z+r*math.cos(rot+i*math.pi/3),y+r*math.sin(rot+i*math.pi/3)) for i in range(6)]
    return prism(name,P,'x',x0,x1)
EY,EZ=.3,-.05
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    e=hexp('ear',.095,*xs(.17,.25),EY,EZ)
    boolean(e,hexp('es',.07,*xs(.235,.3),EY,EZ))
    boolean(helm,e,'UNION')
    # swept-back fin rising from the ear
    fin=hull('fin',[(k*.2,.37,.0),(k*.238,.385,-.01),(k*.24,.39,-.15),(k*.252,.47,-.3),(k*.25,.5,-.36),(k*.2,.46,-.27),(k*.2,.38,-.15)],mirror=False)
    boolean(helm,fin,'UNION')
finish(helm,.004,1,30)
# ---- graphite: ear centre plates ----
gr=None
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    c=hexp('ec',.064,*xs(.2,.243),EY,EZ)
    gr=c if gr is None else (boolean(gr,c,'UNION') or gr)
for k in (1,-1):
    sl=[(k*.125,.262),(k*.188,.29),(k*.19,.272),(k*.13,.24)]
    if k<0: sl.reverse()
    boolean(gr,prism('ckf',sl,'z',.1,.175),'UNION')
gr.name='graphite'; finish(gr,.003,1,30)
# ---- mouthplate: small angular silver plate with a centre keel ----
mask=hull('mask',[(0,.3,.222),(.088,.293,.205),(.098,.25,.205),(.062,.13,.19),(.03,.098,.185),(0,.092,.195),(0,.21,.238),
                  (.085,.27,.12),(.05,.12,.12),(0,.1,.13)])
finish(mask,.003,2,30)
# ---- eyes: sharp slits angled up at the outer end, no pupils ----
eyes=None
for k in (1,-1):
    pts=[(.035,.36),(.15,.392),(.185,.418),(.175,.39),(.13,.362),(.045,.345)]
    pts=[(k*x,y) for x,y in pts]
    if k<0: pts.reverse()
    e=prism('ey',pts,'z',.15,.19)
    eyes=e if eyes is None else (boolean(eyes,e,'UNION') or eyes)
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    boolean(eyes,prism('el',[(EZ-.008,EY-.04),(EZ+.008,EY-.04),(EZ+.008,EY+.04),(EZ-.008,EY+.04)],'x',*xs(.2,.247)),'UNION')
eyes.name='eyes'
# ---- core: dark head block behind everything (shows as the eye band and face gaps) ----
core=hull('core',[(.12,.04,.0),(.1,.06,-.15),(.19,.44,.17),(.19,.44,-.2),(0,.55,-.1),(0,.03,-.05),(.1,.43,.18),(0,.43,.182),(0,.3,.17),(.17,.33,.15),(.08,.1,.12),(0,.08,.14)])
finish(core,.008,2,30)
PARTS={'helmet':'car','graphite':'graphite','mask':'silver','eyes':'eye','core':'dark'}
