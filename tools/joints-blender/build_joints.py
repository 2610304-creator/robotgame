import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head_kit.py')).read())
from mathutils import Matrix
# Joints for the sports-car robot, modelled in game coordinates (x, y up, z forward):
#  neck  - a faceted socket collar that rises out of the chest top (chest-fixed), and a neck column with stacked
#          vertebra rings and overlapping chevron throat plates (moves with the neck bone)
#  hand  - right hand (the left is mirrored in the game): faceted palm, keeled red back armour, silver knuckle guard,
#          wrist hinge block; fingers built from the same joint chains the game used (open pose and fist), each phalanx a
#          faceted segment with a keeled back and an octagonal hinge barrel at every knuckle
# Parts are named <group>_<material>; groups: collar (chest), neck, hb (hand base), ho (open fingers), hf (fist fingers).
WHAT=os.environ.get('WHAT','all')
BUCKET={}
def put(group,mat,o):
    BUCKET.setdefault((group,mat),[]).append(o); return o
def Rm(axis,a): return Matrix.Rotation(a,4,axis)
def Tm(x,y,z): return Matrix.Translation((x,y,z))
def zm(pts): return pts+[(x,y,-z) for x,y,z in pts if abs(z)>1e-6]
def xm(pts): return pts+[(-x,y,z) for x,y,z in pts if abs(x)>1e-6]
def hl(pts,M=None):
    if M is not None: pts=[tuple(M@Vector(p)) for p in pts]
    return hull('p',pts,mirror=False)
def octring(r,ry,y,cx=0,cz=0,rot=math.pi/8):  # octagon ring in the xz plane (y up), radii r (x) and ry (z)
    return [(cx+r*math.cos(i*math.pi/4+rot),y,cz+ry*math.sin(i*math.pi/4+rot)) for i in range(8)]
def octz(r,zl,rot=math.pi/8,cx=0,cy=0,cz=0):  # octagonal prism along z
    return [(cx+r*math.cos(i*math.pi/4+rot),cy+r*math.sin(i*math.pi/4+rot),cz+z) for z in (-zl/2,zl/2) for i in range(8)]

# ======================= NECK =======================
if WHAT in ('all','neck'):
    # socket collar (graphite): wide where it sinks into the chest top, narrowing up to just under the head,
    # with a V notch at the front that shows the throat plates
    co=hl(xm([(.25,-.04,.19),(.25,-.04,-.24),(.27,.06,.15),(.27,.06,-.22),(.15,.12,.09),(.15,.12,-.19),(.09,.12,.13),(.09,.12,-.23),(.24,.07,.15),(.24,.07,-.22)]))
    boolean(co,hl(xm([(.125,-.2,.07),(.125,-.2,-.17),(.125,.4,.07),(.125,.4,-.17),(.08,-.2,.11),(.08,.4,.11),(.08,-.2,-.21),(.08,.4,-.21)])))
    boolean(co,prism('vn',[(-.2,.3),(-.1,.3),(0,.07),(.1,.3),(.2,.3)],'z',.0,.4))
    finish(co,.006,2); put('collar','graphite',co)
    # silver lip along the top of the collar and down the V notch
    lp=hl(xm([(.155,.115,.095),(.155,.115,-.195),(.095,.115,.135),(.095,.115,-.235),(.16,.133,.09),(.16,.133,-.19),(.1,.133,.13),(.1,.133,-.23)]))
    boolean(lp,hl(xm([(.13,-.2,.07),(.13,.4,.07),(.13,-.2,-.17),(.13,.4,-.17),(.085,-.2,.115),(.085,.4,.115),(.085,-.2,-.215),(.085,.4,-.215)])))
    boolean(lp,prism('vn',[(-.2,.32),(-.1,.32),(0,.085),(.1,.32),(.2,.32)],'z',.0,.4))
    finish(lp,.003,2); put('collar','silver',lp)
    # neck column (dark core): octagonal, running from inside the chest up into the head
    core=hl(octring(.1,.095,-.12,cz=-.04)+octring(.1,.095,.32,cz=-.04)); finish(core,.004,1); put('neck','dark',core)
    # vertebra rings (graphite): three faceted rings, the top one tucked under the head
    for y,r in ((.11,.13),(.17,.125),(.23,.115)):
        g=hl(octring(r-.01,r-.015,y-.016,cz=-.04)+octring(r,r-.005,y-.006,cz=-.04)+octring(r,r-.005,y+.006,cz=-.04)+octring(r-.01,r-.015,y+.016,cz=-.04))
        finish(g,.003,1); put('neck','graphite',g)
    # throat plates (silver): overlapping chevrons pointing down, each leaning out at the bottom
    for i,(yt,w) in enumerate(((.14,.1),(.195,.09),(.25,.08))):
        yb=yt-.075; zf=.085+.006*i
        P=xm([(w,yt,zf-.012),(w*.55,yt-.035,zf+.006),(0,yb,zf+.022),(w,yt,zf-.036),(0,yb,zf-.004),(w*.55,yt-.035,zf-.022),(0,yt-.01,zf-.03),(0,yt-.01,zf+.004)])
        p=hl(P); finish(p,.003,2); put('neck','silver',p)
    # back spine block (graphite) with two ribs
    sp=hl(xm([(.07,.0,-.13),(.07,.3,-.13),(.05,.0,-.16),(.05,.3,-.16),(.06,.0,-.1),(.06,.3,-.1)])); finish(sp,.004,1); put('neck','graphite',sp)
    # side struts (graphite rods with silver sleeves) from the collar up under the ears
    for k in (1,-1):
        a=(k*.15,.02,-.06); b=(k*.115,.3,-.06)
        d=Vector(b)-Vector(a); L=d.length; M=Tm(*a)@(Vector((0,1,0)).rotation_difference(d.normalized()).to_matrix().to_4x4())
        rod=hl([(.015*math.cos(i*math.pi/3),y,.015*math.sin(i*math.pi/3)) for y in (0,L) for i in range(6)],M); put('neck','graphite',rod)
        sl=hl([(.025*math.cos(i*math.pi/3+math.pi/6),y,.025*math.sin(i*math.pi/3+math.pi/6)) for y in (.0,L*.45) for i in range(6)],M); finish(sl,.003,1); put('neck','silver',sl)

# ======================= HAND (right; s = 1) =======================
def segment(M,L,w,d,tip=False):
    # one phalanx in its joint frame: runs from y 0 to -L; x is the curl direction (palm side -x), z the finger width
    t,h=w/2,d/2
    def ring(y,sc=1.0,lift=0.0):
        c1,c2=.012,.028
        P=[(-t,-h+c1),(-t,h-c1),(-t+c1,h),(t-c2,h),(t,h-c2),(t,-h+c2),(t-c2,-h),(-t+c1,-h)]
        return [(x*sc,y+(lift if x<0 else 0),z*sc) for x,z in P]
    pts=ring(-.004,.86)+ring(-.016)+ring(-L+.016,.92 if tip else 1)
    pts+=ring(-L+.002,.66,.03) if tip else ring(-L+.004,.86)
    pts+=[(t+.007,-.03,0),(t+.007,-L+.03,0)]  # keel along the back
    o=hl(pts,M); finish(o,.003,1); return o
def hinge(M,d):
    o=hl(octz(.03,d*1.06),M); finish(o,0); return o
def chain(group,base,rx,ry,angs,lens,w,d):
    M=Tm(*base)@Rm('X',rx)@Rm('Y',ry)
    for i,a in enumerate(angs):
        J=M@Rm('Z',-a); k=1-.07*i
        put(group,'dark',hinge(J,d*k))
        put(group,'graphite',segment(J,lens[i],w*k,d*k,tip=i==len(angs)-1))
        M=J@Tm(0,-lens[i],0)
if WHAT in ('all','hand'):
    # palm block (graphite): tapers toward the wrist, chamfered edges
    pm=hl(zm([(-.085,-.07,.2),(-.085,-.29,.215),(-.065,-.315,.21),(.07,-.315,.21),(.078,-.29,.215),(.078,-.07,.2),(.06,-.04,.17),(-.07,-.04,.17)]))
    finish(pm,.005,2); put('hb','graphite',pm)
    # palm pad (dark): a raised faceted pad on the palm face
    pd=hl([(-.08,-.1,-.17),(-.08,-.1,.08),(-.08,-.275,-.18),(-.08,-.275,.08),(-.097,-.12,-.15),(-.097,-.12,.06),(-.097,-.255,-.16),(-.097,-.255,.06)])
    finish(pd,.003,1); put('hb','dark',pd)
    # back of the hand (car paint): keeled armour plate pointing up at the wrist
    ba=hl(zm([(.07,-.05,.15),(.07,-.27,.2),(.108,-.07,.14),(.108,-.258,.185),(.128,-.075,0),(.128,-.255,0),(.09,-.02,0)]))
    finish(ba,.004,2); put('hb','car',ba)
    # knuckle guard (silver) across the finger roots, with a raised cap over each knuckle
    kg=hl(zm([(.04,-.262,.212),(.04,-.318,.212),(.1,-.268,.205),(.1,-.312,.205),(.116,-.29,.198)])); finish(kg,.003,2); put('hb','silver',kg)
    for fz in (.16,.053,-.053,-.16):
        kc=hl([(.11,-.272,fz-.035),(.11,-.272,fz+.035),(.11,-.308,fz-.035),(.11,-.308,fz+.035),(.128,-.28,fz-.025),(.128,-.28,fz+.025),(.128,-.3,fz-.025),(.128,-.3,fz+.025)])
        finish(kc,.002,1); put('hb','graphite',kc)
    # thumb root (graphite): the thenar block on the palm face beside the index finger
    th=hl([(0,-.07,.13),(0,-.07,.22),(-.1,-.09,.13),(-.1,-.09,.21),(-.122,-.2,.13),(-.122,-.2,.235),(-.1,-.272,.13),(-.1,-.272,.22),(0,-.272,.13),(0,-.272,.242)])
    finish(th,.004,2); put('hb','graphite',th)
    # wrist: a square stem rising into the gauntlet, an octagonal hinge barrel, faceted side caps
    st=hl(zm([(.065,-.02,.1),(-.065,-.02,.1),(.065,.13,.1),(-.065,.13,.1),(.05,.13,.085),(-.05,.13,.085),(.05,-.04,.085),(-.05,-.04,.085)]))
    finish(st,.004,1); put('hb','graphite',st)
    put('hb','dark',hinge(Tm(0,-.01,0),.24))
    for k in (1,-1):
        cp=hl(octz(.062,.026,cz=k*.13,cy=-.01)); finish(cp,.003,1); put('hb','graphite',cp)
        ce=hl(octz(.03,.03,cz=k*.15,cy=-.01)); finish(ce,.002,1); put('hb','silver',ce)
    # fingers: the game's joint chains (base, splay, curl angles, phalanx lengths, widths)
    FZ=[.16,.053,-.053,-.16]; FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]]
    for f,fz in enumerate(FZ):
        dd=.08 if f==3 else .092
        chain('ho',(-.01,-.3,fz),-fz*.25,0,[.14+.07*f,.22+.06*f,.18+.05*f],FL[f],.085,dd)
        chain('hf',(-.01,-.3,fz),0,0,[1.45,1.6,1.2],FL[f],.085,dd)
    chain('ho',(-.07,-.17,.18),-.05,0,[.12,.12],[.17,.09],.09,.09)
    chain('hf',(-.17,-.33,.22),1.5,0,[.12,.1],[.1,.085],.085,.085)

# merge each bucket into one object named <group>_<material>
PARTS={}
for (g,m),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m; PARTS[g+'_'+m]=m
