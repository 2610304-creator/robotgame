import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# Hero head for the sports-car robot without a helmet shell: a compact angular dark head (head length:width and brow
# height on golden-ratio proportions) with a dark eye slot under the brow, pupil-less slit eyes, a small silver mouthplate, and
# hexagonal red ear modules with light slits and forward-pointing silver blades. No gold.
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
def hexp(name,r,x0,x1,y,z,rot=0):
    P=[(z+r*math.cos(rot+i*math.pi/3),y+r*math.sin(rot+i*math.pi/3)) for i in range(6)]
    return prism(name,P,'x',x0,x1)
# ---- graphite head: compact faceted block, brow at 0.618 of the height ----
P=[]
for z,ring in ((.175,[(.07,.5),(.165,.462),(.168,.34),(.105,.13),(.05,.09)]),(.06,[(.12,.575),(.19,.5),(.19,.3),(.15,.12),(.085,.08)]),
               (-.12,[(.12,.59),(.19,.5),(.19,.26),(.14,.12),(.08,.1)]),(-.22,[(.08,.53),(.15,.46),(.15,.26),(.09,.17)])):
    P+=[(x,y,z) for x,y in ring]
head=hull('graphite',P)
# eye slot under the brow (dark core shows through)
boolean(head,prism('slot',[(-.16,.335),(-.05,.335),(0,.32),(.05,.335),(.16,.335),(.17,.43),(.06,.41),(0,.395),(-.06,.41),(-.17,.43)],'z',.13,.4))
EY,EZ=.32,-.03
gr=head
# ear centre plates are graphite too
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    boolean(gr,hexp('ec',.058,*xs(.17,.232),EY,EZ),'UNION')
finish(gr,.005,2,30)
# ---- red ear rings ----
helm=None
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    e=hexp('ear',.085,*xs(.16,.228),EY,EZ); boolean(e,hexp('es',.06,*xs(.14,.3),EY,EZ))
    helm=e if helm is None else (boolean(helm,e,'UNION') or helm)
helm.name='helmet'; finish(helm,.003,1,30)
# ---- silver: small mouthplate and the forward ear blades ----
mask=hull('mask',[(0,.3,.19),(.085,.293,.175),(.095,.25,.175),(.06,.13,.16),(.03,.098,.155),(0,.092,.165),(0,.21,.205),
                  (.085,.27,.09),(.05,.12,.09),(0,.1,.1)])
for k in (1,-1):
    bl=hull('eb',[(k*.225,.36,EZ+.06),(k*.225,.28,EZ+.06),(k*.212,.322,EZ+.18),(k*.235,.35,EZ+.065),(k*.235,.29,EZ+.065),(k*.225,.32,EZ+.16),
                  (k*.19,.365,EZ+.06),(k*.19,.275,EZ+.06),(k*.19,.322,EZ+.18)],mirror=False)
    boolean(mask,bl,'UNION')
finish(mask,.003,2,30)
# ---- eyes: pupil-less slits in the slot, angled up at the outer end; light slits in the ears ----
eyes=None
for k in (1,-1):
    pts=[(.035,.36),(.13,.385),(.158,.41),(.15,.385),(.115,.362),(.045,.348)]
    pts=[(k*x,y) for x,y in pts]
    if k<0: pts.reverse()
    e=prism('ey',pts,'z',.12,.158)
    eyes=e if eyes is None else (boolean(eyes,e,'UNION') or eyes)
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    boolean(eyes,prism('el',[(EZ-.008,EY-.036),(EZ+.008,EY-.036),(EZ+.008,EY+.036),(EZ-.008,EY+.036)],'x',*xs(.17,.236)),'UNION')
eyes.name='eyes'
# ---- core: dark block inside (eye slot floor, gaps) ----
core=hull('core',[(.15,.33,.145),(.15,.44,.145),(0,.44,.15),(0,.32,.15),(.12,.12,-.1),(0,.1,-.12),(.12,.5,-.1)])
finish(core,.006,1,30)
PARTS={'helmet':'car','graphite':'dark','mask':'silver','eyes':'eye','core':'dark'}
