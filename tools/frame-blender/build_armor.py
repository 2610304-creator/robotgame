import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'frame_kit.py')).read())
# Red armour of the sports-car robot, modelled in bone-local game coordinates (x, y up, z forward). Every plate keeps the
# game's loft silhouette (same rings) and gets real surface work: V and cross panel lines cut into the face, inset panels,
# louvred vent pockets, raised silver trims, bevelled edges. Limb groups are the right side (mirrored in the game); chest,
# waist and hips are modelled on both sides. Groups: a_chest, a_waist, a_hips, a_sh, a_el, a_th, a_kn, a_sn, a_ft.
WHAT=os.environ.get('WHAT','all').split(',')
def want(g): return 'all' in WHAT or g in WHAT
P2B=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def xform(o,M):  # apply a game-space matrix to an object's mesh
    o.data.transform(P2B@M@P2B.inverted()); o.data.update(); return o
def shift(o,dx,dy,dz): return xform(o,Tm(dx,dy,dz))
def groove(o,pts,axis='z',sgn=1,w=.012,d=.01):
    # panel line: a strip along the 2D polyline pts, projected along axis, cut d deep into the face that looks along sgn*axis
    sl=prism('g',strip(pts,w),axis,-3,3); inn=dup(o)
    shift(inn,*( (0,0,-sgn*d) if axis=='z' else (-sgn*d,0,0) if axis=='x' else (0,-sgn*d,0) ))
    boolean(sl,inn); boolean(o,sl)
def groove_top(o,pts,w=.012,d=.01):  # pts in (x, z), cut into the face looking up
    sl=hl([(x,y,z) for x,z in strip(pts,w) for y in (-3,3)]); inn=dup(o); shift(inn,0,-d,0); boolean(sl,inn); boolean(o,sl)
def inset(o,x0,x1,y0,y1,z0,z1,axis,sgn,d=.009,c=.012):
    # inset panel: the region of the face (looking along sgn*axis) inside the box is pushed in by d
    inn=dup(o); shift(inn,*((0,0,-sgn*d) if axis=='z' else (-sgn*d,0,0) if axis=='x' else (0,-sgn*d,0)))
    b=cbox(x0,x1,y0,y1,z0,z1,c); boolean(b,inn); boolean(o,b)
def vent_z(g,host,face_z,sgn,x0,x1,y0,y1,n,depth=.03):
    zo=face_z+sgn*.1; zi=face_z-sgn*depth
    boolean(host,box(x0,x1,y0,y1,min(zo,zi),max(zo,zi)))
    put(g,'dark',box(x0,x1,y0,y1,*sorted((zi,zi+sgn*.006))))
    h=(y1-y0)/n
    for i in range(n):
        yc=y0+h*(i+.5)
        put(g,'silver',hl([(x,yy,z) for x in (x0+.008,x1-.008) for yy,z in ((yc-h*.32,zi+sgn*.004),(yc-h*.1,zi+sgn*.004),(yc+h*.08,face_z-sgn*.004),(yc+h*.3,face_z-sgn*.004))]))
def done(g,o,bev=.006,seg=1):
    finish(o,bev,seg); put(g,'car',o); return o
FA,LK,LF=.88,1.3,1.48

# ============================ SHOULDER (sh bone) ============================
if want('a_sh'):
    g='a_sh'; M=TRS(0,.02,0,0,0,-.06)
    m=loft([[-.24,.5,.6,.05,.05,.04,0,.07],[.06,.64,.72,.06,.06,.05,0,.09],[.22,.62,.7,.06,.04,.03,0,.09],[.32,.44,.52,.05,0,0,0,.05]])
    for x in (-.05,.18): boolean(m,box(x-.007,x+.007,.31,.5,-.4,.4))           # two grooves over the top
    vent_z(g,m,.375,1,-.08,.24,-.1,.02,3); vent_z(g,m,-.36,-1,-.08,.24,-.08,.04,3)   # louvred vents front and back
    groove(m,[(-.17,.13),(.08,.03),(.33,.13)],'z',1)                       # V line on the front face
    inset(m,.38,.6,-.05,.17,-.22,.22,'x',1)                                  # inset panel on the outer face
    groove(m,[(-.2,-.12),(.2,-.12)],'x',1)                                   # cross line low on the outer face
    done(g,m); xform(m,M)
    sv=hl([(x,y,z) for x in (-.17,.33) for y in (.209,.231) for z in (.33,.37)]+[(x,.22,.382) for x in (-.16,.32)]); finish(sv,.003,1); put(g,'silver',sv); xform(sv,M)
    # swept fin on the top: bevelled blade with a groove along it
    fn=loft([[.3,.1,.5,.02,.06,0,-.02,.24],[.5,.06,.2,.02,.0,.1,-.12,.33]])
    done(g,fn,.005,1); xform(fn,TRS(0,0,0,0,0,-.06))
    # bicep plate: thin outer plate with two cross lines and an inset
    b=loft([[-.2,.07,.3,.02,0,0,.02,.17],[-.58,.07,.26,.02,0,0,.02,.16]])
    for y in (-.27,-.5): groove(b,[(-.2,y),(.2,y)],'x',1,.01,.008)
    inset(b,.18,.3,-.47,-.3,-.09,.13,'x',1,.007,.01)
    done(g,b,.005,1)

# ============================ ELBOW CAP + FOREARM TOP ARMOUR (el bone) ============================
if want('a_el'):
    g='a_el'
    ec=loft([[.08,.24,.16,.03,0,.06,-.12],[-.16,.28,.2,.03,0,.12,-.14]]); groove_y(ec,-.04,.012,.009,(0,-.14)); done(g,ec,.005,1)
    t=loft([[-.12,.38,.08,.02,.03,0,.27],[-.42,.44,.08,.02,.04,0,.29],[-FA+.2,.42,.08,.02,.03,0,.28]])
    groove(t,[(-.17,-.15),(0,-.26),(.17,-.15)],'z',1)
    groove(t,[(-.25,-.42),(.25,-.42)],'z',1)
    groove(t,[(-.13,-.5),(-.13,-.66)],'z',1); groove(t,[(.13,-.5),(.13,-.66)],'z',1)
    done(g,t)

# ============================ THIGH PLATES (th bone) ============================
if want('a_th'):
    g='a_th'
    f=loft([[-.14,.44,.08,.02,.03,0,.31],[-.62,.44,.08,.02,.04,0,.31],[-LK+.32,.36,.08,.02,.03,0,.27]])
    groove(f,[(-.19,-.18),(0,-.3),(.19,-.18)],'z',1)
    groove(f,[(-.25,-.44),(.25,-.44)],'z',1)
    groove(f,[(-.14,-.52),(-.12,-.86)],'z',1); groove(f,[(.14,-.52),(.12,-.86)],'z',1)
    done(g,f)
    sb=hl([(x,y,z) for x in (-.07,.07) for y in (-LK+.4,-LK+.445) for z in (.31,.335)]+[(x,-LK+.4225,.345) for x in (-.06,.06)]); finish(sb,.003,1); put(g,'silver',sb)
    o=loft([[-.5,.08,.46,.02,0,0,0,.31],[.08,.08,.52,.02,0,0,0,.29]])
    for z0,z1 in ((-.2,-.04),(.04,.2)): inset(o,.33,.5,-.44,-.02,z0,z1,'x',1,.008,.01)
    done(g,o,.005,1)

# ============================ KNEE CAP (kn bone) ============================
if want('a_kn'):
    g='a_kn'
    k=loft([[.22,.3,.12,.03,.03,0,.27],[.02,.42,.18,.04,.1,0,.29],[-.18,.32,.12,.03,.06,0,.27]])
    groove(k,[(-.2,.13),(0,.08),(.2,.13)],'z',1,.011,.009)
    groove(k,[(-.2,-.09),(0,-.05),(.2,-.09)],'z',1,.011,.009)
    done(g,k)
    sv=box(-.025,.025,-.15,.15,-.015,.015,TRS(0,.02,.44,-.1,0,0)); finish(sv,.003,1); put(g,'silver',sv)

# ============================ SHIN GUARD (kn bone) ============================
if want('a_sn'):
    g='a_sn'
    s_=loft([[-.2,.42,.1,.02,.06,0,.31],[-.7,.46,.1,.02,.07,0,.33],[-LF+.27,.36,.1,.02,.05,0,.29]])
    groove(s_,[(-.18,-.24),(0,-.36),(.18,-.24)],'z',1)
    groove(s_,[(-.25,-.95),(.25,-.95)],'z',1)
    groove(s_,[(-.15,-1.02),(0,-1.1),(.15,-1.02)],'z',1)
    done(g,s_)

# ============================ FOOT: TOE CAP + HEEL (ft bone) ============================
if want('a_ft'):
    g='a_ft'
    t=loft([[.3,.6,.2,.04,.02,0,-.02],[.74,.56,.1,.03,0,0,-.06]],zaxis=True)
    for i in range(3):   # three slanted grooves across the toe (the old slats)
        Mi=TRS(0,.06-i*.03,.44+i*.08,-.55,0,0); boolean(t,box(-.4,.4,-.007,.007,-.03,.03,Mi))
    groove_top(t,[(0,.32),(0,.4)],.012,.008)
    done(g,t)
    h=loft([[-.62,.36,.1,.03,0,0,-.05],[-.42,.46,.22,.03,0,0,0]],zaxis=True); done(g,h,.005,1)
    hb=hl([(x,y,z) for x in (-.15,.15) for y in (-.04,0) for z in (-.645,-.625)]+[(x,-.02,-.655) for x in (-.14,.14)]); finish(hb,.003,1); put(g,'silver',hb)

# ============================ PELVIS T + SIDE SKIRTS (hips bone; both sides) ============================
if want('a_hips'):
    g='a_hips'
    t=loft([[.2,.98,.56,.05],[-.02,.98,.56,.05],[-.1,.4,.52,.04,.04],[-.46,.26,.42,.04,.07]])
    groove(t,[(-.48,.165),(-.15,.165)],'z',1); groove(t,[(.15,.165),(.48,.165)],'z',1)      # belt line, broken by the emblem
    groove(t,[(-.48,.015),(-.15,.015)],'z',1); groove(t,[(.15,.015),(.48,.015)],'z',1)
    groove(t,[(-.1,-.3),(.1,-.3)],'z',1)
    groove(t,[(-.12,-.12),(0,-.2),(.12,-.12)],'z',1)
    done(g,t)
    em=hl([(-.1,.15,.28),(.1,.15,.28),(.13,.09,.28),(.1,.03,.28),(-.1,.03,.28),(-.13,.09,.28),(-.085,.14,.31),(.085,.14,.31),(.11,.09,.31),(.085,.04,.31),(-.085,.04,.31),(-.11,.09,.31)])
    finish(em,.003,1); put(g,'silver',em)
    for k in (1,-1):
        sk=loft([[.08,.1,.6,.03,.03,0,0,k*.7],[-.44,.08,.5,.03,.03,0,-.02,k*.74]])
        inset(sk,*sorted((k*.74,k*.9)),-.38,.02,-.2,-.02,'x',k,.008,.01); inset(sk,*sorted((k*.74,k*.9)),-.38,.02,.02,.2,'x',k,.008,.01)
        done(g,sk,.005,1); xform(sk,TRS(0,0,0,0,0,k*-.06))

# ============================ WAIST OBLIQUES (waist bone; both sides) ============================
if want('a_waist'):
    g='a_waist'
    for k in (1,-1):
        o=loft([[.0,.12,.42,.03,0,0,0,k*.45],[.44,.16,.46,.03,0,0,0,k*.55]])
        vent_pocket(g,o,k*.575,k,.15,.33,-.14,.14,3,.028)
        groove(o,[(-.21,.08),(.21,.08)],'x',k,.01,.008)
        done(g,o,.005,1)

# ============================ CHEST SHELL + COLLAR TOWERS (chest bone; both sides) ============================
if want('a_chest'):
    g='a_chest'
    m=loft([[.2,1.0,.58,.06,0,0,-.03],[.36,1.48,.64,.08,0,0,-.02],[.8,1.56,.66,.08,0,0,-.02],[.92,1.34,.56,.07,0,0,-.05]])
    for k in (1,-1):
        vent_pocket(g,m,k*.78,k,.47,.65,-.2,.1,4,.03)
        groove(m,[(-.3,.4),(.25,.4)],'x',k,.012,.01)
    groove(m,[(-.6,.86),(.6,.86)],'z',-1,.012,.01)          # back: cross line and a centre panel
    inset(m,-.3,.3,.4,.78,-.6,-.3,'z',-1,.008,.012)
    done(g,m)
    for k in (1,-1):
        c=loft([[.82,.26,.46,.03,.04,0,-.05,k*.42],[1.1,.18,.36,.03,.03,0,-.09,k*.5]])
        groove(c,[(-.28,.9),(.15,1.02)],'x',k,.01,.008)
        done(g,c,.005,1)
        cp=box(-.09,.09,-.011,.011,-.17,.17,TRS(k*.5,1.105,-.09,0,0,k*-.28)); finish(cp,.003,1); put(g,'silver',cp)

PARTS={}
for (g,m_),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m_; PARTS[g+'_'+m_]=m_
