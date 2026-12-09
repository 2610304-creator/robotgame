import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# Hero head for the sports-car robot, proportioned on the golden ratio (phi = 1.618):
#  - top view: head length : width = 1.6 (a long helmet that sweeps back)
#  - side view: the visor brim sits at 0.618 of the head height; mouthplate height : face height = 0.6
# An angular faceted red helmet with a forward visor brim over deep-set pupil-less slit eyes, a crown that rises towards the
# back and overhangs the neck, twin ridges along the top that end in up-swept horns, a small silver mouthplate between
# V-shaped red cheek guards, hexagonal ears with a forward-pointing blade. No gold.
from mathutils.bvhtree import BVHTree
def surf_y(o,x,z,up=True):  # top (or bottom) surface height of o at (x,z)
    bv=BVHTree.FromObject(o,C.evaluated_depsgraph_get())
    h=bv.ray_cast(G(x,2,z),G(0,-1,0)) if up else bv.ray_cast(G(x,-2,z),G(0,1,0))
    return h[0].z if h[0] else None
def fgroove(o,slab,sc=.965):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c)
    cen=sum((v.co for v in c.data.vertices),Vector())/len(c.data.vertices)
    for v in c.data.vertices: v.co=cen+(v.co-cen)*sc
    boolean(slab,c,'DIFFERENCE'); boolean(o,slab)
def band(pts,w):  # thin strip polygon (z,y) along a polyline, w wide
    up=[(z,y+w/2) for z,y in pts]; dn=[(z,y-w/2) for z,y in pts]; return up+dn[::-1]
def sec(z,w,yb,yt,ct=.62,cb=.7,ht=.07,hb=.06):
    # octagonal cross-section at depth z (half; hull mirrors): narrower top and bottom, chamfered corners
    return [(w*ct,yt,z),(w,yt-ht,z),(w,yb+hb,z),(w*cb,yb,z)]
SEC=[sec(.275,.16,.415,.462,.75,.8,.02,.02),   # visor brim tip
     sec(.2,.205,.1,.565),sec(.08,.225,.08,.655),sec(-.1,.225,.1,.7),
     sec(-.25,.205,.2,.712),sec(-.37,.155,.36,.69,.6,.65,.06,.06),sec(-.45,.075,.5,.64,.6,.6,.03,.03)]
helm=hull('helmet',[p for s in SEC for p in s])
# helmet rim line: from the brim ends back along the sides, rising, then across the back
fgroove(helm,prism('rim',band([(.3,.455),(.17,.465),(-.15,.55),(-.5,.56)],.008),'x',-.5,.5))
# open the face below the brim (V-shaped lower edge): cheek guards, eye band and mouthplate sit there
boolean(helm,prism('c1',[(-.19,-.2),(.19,-.2),(.19,.442),(0,.41),(-.19,.442)],'z',.06,.6))
# twin ridges along the top, from the forehead back, ending in up-swept horns behind the crown
for k in (1,-1):
    pts=[]
    for i in range(16):
        z=.2-i*.035; y=surf_y(helm,k*.075,z)
        if y is None: continue
        t=min(1,(.2-z)/.07)
        pts+=[(k*.075,y+.026*t,z),(k*(.075+.018*t+.003),y+.004,z),(k*(.075-.018*t-.003),y+.004,z),(k*.075,y-.04,z)]
    pts+=[(k*.08,.8,-.44),(k*.083,.77,-.44),(k*.07,.77,-.44),(k*.075,.66,-.36),(k*.095,.68,-.33),(k*.055,.68,-.33)]
    boolean(helm,hull('rg',pts,mirror=False),'UNION')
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
EY,EZ=.32,-.03
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    e=hexp('ear',.09,*xs(.17,.252),EY,EZ)
    boolean(e,hexp('es',.066,*xs(.237,.3),EY,EZ))
    boolean(helm,e,'UNION')
finish(helm,.004,1,30)
# ---- graphite: ear centre plates and the cheek intake floors ----
gr=None
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    c=hexp('ec',.06,*xs(.2,.245),EY,EZ)
    gr=c if gr is None else (boolean(gr,c,'UNION') or gr)
for k in (1,-1):
    sl=[(k*.125,.262),(k*.188,.29),(k*.19,.272),(k*.13,.24)]
    if k<0: sl.reverse()
    boolean(gr,prism('ckf',sl,'z',.1,.175),'UNION')
gr.name='graphite'; finish(gr,.003,1,30)
# ---- silver: mouthplate (small, centre keel) and a forward-pointing blade on each ear ----
mask=hull('mask',[(0,.3,.222),(.088,.293,.205),(.098,.25,.205),(.062,.13,.19),(.03,.098,.185),(0,.092,.195),(0,.21,.238),
                  (.085,.27,.12),(.05,.12,.12),(0,.1,.13)])
for k in (1,-1):
    bl=hull('eb',[(k*.25,.37,EZ+.065),(k*.25,.27,EZ+.065),(k*.235,.325,EZ+.19),(k*.258,.355,EZ+.07),(k*.258,.285,EZ+.07),(k*.245,.322,EZ+.17),
                  (k*.215,.375,EZ+.065),(k*.215,.265,EZ+.065),(k*.215,.325,EZ+.19)],mirror=False)
    boolean(mask,bl,'UNION')
finish(mask,.003,2,30)
# ---- eyes: sharp slits deep under the brim, angled up at the outer end, no pupils; light slits in the ears ----
eyes=None
for k in (1,-1):
    pts=[(.035,.362),(.15,.39),(.182,.412),(.172,.388),(.13,.365),(.045,.35)]
    pts=[(k*x,y) for x,y in pts]
    if k<0: pts.reverse()
    e=prism('ey',pts,'z',.14,.178)
    eyes=e if eyes is None else (boolean(eyes,e,'UNION') or eyes)
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    boolean(eyes,prism('el',[(EZ-.008,EY-.038),(EZ+.008,EY-.038),(EZ+.008,EY+.038),(EZ-.008,EY+.038)],'x',*xs(.2,.249)),'UNION')
eyes.name='eyes'
# ---- core: dark head block behind everything (eye band, face gaps, under the overhang) ----
core=hull('core',[(.12,.04,.0),(.1,.06,-.15),(.19,.44,.16),(.19,.44,-.2),(0,.55,-.1),(0,.03,-.05),(.1,.43,.168),(0,.43,.17),(0,.3,.165),(.17,.33,.15),(.08,.1,.12),(0,.08,.14),
                  (.12,.22,-.26),(0,.2,-.28)])
finish(core,.008,2,30)
PARTS={'helmet':'car','graphite':'graphite','mask':'silver','eyes':'eye','core':'dark'}
