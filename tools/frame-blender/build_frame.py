import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head_kit.py')).read())
from mathutils import Matrix
# Inner frame of the sports-car robot (everything under the red armour), modelled in bone-local game coordinates
# (x, y up, z forward), right side only (the game mirrors it for the left). The outer forms keep the game's loft
# silhouettes; the detail is real geometry: recessed panels, vent pockets with louvres, piston channels with pistons,
# octagonal hinge barrels with stepped caps and pins between faceted clevis plates, segmented abdominal plates,
# a faceted waist bearing, trim rings at the wrists and ankles.
# Groups (one per bone): chest, waist, sh (shoulder + upper arm), el (elbow + forearm), th (thigh), kn (knee),
# sn (shin, on the knee bone), ft (foot). Parts are named <group>_<material>.
WHAT=os.environ.get('WHAT','all').split(',')
def want(g): return 'all' in WHAT or g in WHAT
FA,LK,LF=.88,1.3,1.48
BUCKET={}
def put(g,m,o): BUCKET.setdefault((g,m),[]).append(o); return o
def Rm(a,ax): return Matrix.Rotation(a,4,ax)
def Tm(x,y,z): return Matrix.Translation((x,y,z))
def TRS(x=0,y=0,z=0,rx=0,ry=0,rz=0): return Tm(x,y,z)@Rm(rx,'X')@Rm(ry,'Y')@Rm(rz,'Z')
def hl(pts,M=None):
    if M is not None: pts=[tuple(M@Vector(p)) for p in pts]
    return hull('p',pts,mirror=False)
def box(x0,x1,y0,y1,z0,z1,M=None): return hl([(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)],M)
def cbox(x0,x1,y0,y1,z0,z1,c=.01):  # chamfered box
    P=[]
    for x in (x0,x1):
        for y in (y0,y1):
            for z in (z0,z1):
                sx=1 if x==x0 else -1; sy=1 if y==y0 else -1; sz=1 if z==z0 else -1
                P+=[(x+sx*c,y,z),(x,y+sy*c,z),(x,y,z+sz*c)]
    return hl(P)
def ringpts(r):
    y,W,Dp=r[0],r[1]/2,r[2]/2
    c=min(r[3] if len(r)>3 and r[3] is not None else .03,W*.45,Dp*.45)
    kf=r[4] if len(r)>4 else 0; kb=r[5] if len(r)>5 else 0; zo=r[6] if len(r)>6 else 0; xo=r[7] if len(r)>7 else 0
    return [(xo,y,zo+Dp+kf),(xo-W+c,y,zo+Dp),(xo-W,y,zo+Dp-c),(xo-W,y,zo-Dp+c),(xo-W+c,y,zo-Dp),(xo,y,zo-Dp-kb),(xo+W-c,y,zo-Dp),(xo+W,y,zo-Dp+c),(xo+W,y,zo+Dp-c),(xo+W-c,y,zo+Dp)]
def loft(R,M=None,zaxis=False):
    # the game's lofG (rings of 10 points joined in order, capped); zaxis: lofZ (rings along z: [z, width, height, ...])
    bm=bmesh.new(); rings=[]
    for r in R:
        if zaxis:
            pts=[(x,z,-y) for x,y,z in ringpts([-r[0]]+list(r[1:]))]
        else: pts=ringpts(r)
        if M is not None: pts=[tuple(M@Vector(p)) for p in pts]
        rings.append([bm.verts.new(G(*p)) for p in pts])
    for a,b in zip(rings,rings[1:]):
        for k in range(10):
            k1=(k+1)%10; bm.faces.new((a[k],a[k1],b[k1],b[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    bmesh.ops.triangulate(bm,faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link('loft',bm)
def dup(o):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c); return c
def groove_y(o,y,w,d,ctr=(0,0)):
    # a panel line running round a part at height y: the slab y +- w/2 minus the part shrunk inward by d
    vs=[v.co for v in o.data.vertices]; xs_=[v.x for v in vs]; zs_=[-v.y for v in vs]
    wx=max(xs_)-min(xs_); wz=max(zs_)-min(zs_); cx,cz=ctr
    sl=box(cx-2,cx+2,y-w/2,y+w/2,cz-2,cz+2); inn=dup(o)
    for v in inn.data.vertices:
        gx,gy,gz=v.co.x,v.co.z,-v.co.y
        v.co=G(cx+(gx-cx)*(1-2*d/wx),gy,cz+(gz-cz)*(1-2*d/wz))
    boolean(sl,inn); boolean(o,sl)
def octx(r,x0,x1,cy,cz,rot=math.pi/8):  # octagonal prism along x
    return [(x,cy+r*math.cos(i*math.pi/4+rot),cz+r*math.sin(i*math.pi/4+rot)) for x in (x0,x1) for i in range(8)]
def octz_(r,z0,z1,cx,cy,rot=math.pi/8):
    return [(cx+r*math.cos(i*math.pi/4+rot),cy+r*math.sin(i*math.pi/4+rot),z) for z in (z0,z1) for i in range(8)]
def octy(r,y0,y1,cx,cz,rz=None,rot=math.pi/8):
    rz=rz or r
    return [(cx+r*math.cos(i*math.pi/4+rot),y,cz+rz*math.sin(i*math.pi/4+rot)) for y in (y0,y1) for i in range(8)]
def hingeX(g,cy,cz,r,L,capx=None):
    # octagonal barrel along x with chamfered ends, stepped caps and a silver pin
    h=L/2; o=hl(octx(r*.9,-h,-h+.015,cy,cz)+octx(r,-h+.015,h-.015,cy,cz)+octx(r*.9,h-.015,h,cy,cz)); finish(o,.003,1); put(g,'dark',o)
    for k in (1,-1):
        c=hl(octx(r*.78,k*h,k*(h+.022),cy,cz)); finish(c,.003,1); put(g,'graphite',c)
        p=hl(octx(r*.36,k*(h+.022),k*(h+.04),cy,cz)); put(g,'silver',p)
def hingeZ(g,cx,cy,r,L):
    h=L/2; o=hl(octz_(r*.9,-h,-h+.015,cx,cy)+octz_(r,-h+.015,h-.015,cx,cy)+octz_(r*.9,h-.015,h,cx,cy)); finish(o,.003,1); put(g,'dark',o)
    for k in (1,-1):
        c=hl(octz_(r*.78,k*h,k*(h+.022),cx,cy)); put(g,'graphite',c)
        p=hl(octz_(r*.36,k*(h+.022),k*(h+.04),cx,cy)); put(g,'silver',p)
def clevis(g,x0,x1,cy,cz,R,yb,zh):
    # faceted clevis plate in the yz plane between x0..x1: an octagon round the pin at (cy, cz), squared off down to yb
    P=[]
    for x in (x0,x1):
        for i in range(8):
            a=i*math.pi/4+math.pi/8
            yy=cy+R*math.cos(a); zz=cz+R*math.sin(a)
            if yy>=cy-1e-6: P.append((x,yy,zz))
        P+=[(x,yb,cz+zh),(x,yb,cz-zh),(x,yb+.03,cz+zh+.0),(x,cy-.02,cz+zh),(x,cy-.02,cz-zh)]
    o=hl(P); finish(o,.004,1); put(g,'graphite',o)
    return o
def piston(g,a,b,r,sleeve='dark',M=None):
    # hex rod (silver) from a to b, a hex sleeve over the top 45%, octagonal end lugs across x
    a=Vector(a); b=Vector(b); d=b-a; L=d.length
    R=Tm(*a)@(Vector((0,1,0)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    if M is not None: R=M@R
    hexr=lambda rr,y0,y1,rot=0:[(rr*math.cos(i*math.pi/3+rot),y,rr*math.sin(i*math.pi/3+rot)) for y in (y0,y1) for i in range(6)]
    put(g,'silver',hl(hexr(r,0,L),R))
    s=hl(hexr(r*1.8,L*.5,L*.97,math.pi/6),R); finish(s,.003,1); put(g,sleeve,s)
    for y in (0,L):
        e=hl([(x,y+r*1.5*math.cos(i*math.pi/4+math.pi/8),r*1.5*math.sin(i*math.pi/4+math.pi/8)) for x in (-r*1.6,r*1.6) for i in range(8)],R); put(g,'graphite',e)
def vent_pocket(g,host,face_x,sgn,y0,y1,z0,z1,n,depth=.035):
    # a vent cut into the side of host (face at x = face_x, outward sign sgn): pocket, dark floor, angled silver louvres
    xo=face_x+sgn*.1; xi=face_x-sgn*depth
    boolean(host,box(min(xo,xi),max(xo,xi),y0,y1,z0,z1))
    fl=box(min(xi,xi+sgn*.006),max(xi,xi+sgn*.006),y0,y1,z0,z1); put(g,'dark',fl)
    h=(y1-y0)/n
    for i in range(n):
        yc=y0+h*(i+.5)
        sl=hl([(xi+sgn*.004,yc-h*.32,z0+.008),(xi+sgn*.004,yc-h*.32,z1-.008),(xi+sgn*.004,yc-h*.1,z0+.008),(xi+sgn*.004,yc-h*.1,z1-.008),
               (face_x-sgn*.004,yc+h*.08,z0+.008),(face_x-sgn*.004,yc+h*.08,z1-.008),(face_x-sgn*.004,yc+h*.3,z0+.008),(face_x-sgn*.004,yc+h*.3,z1-.008)])
        put(g,'silver',sl)
def recess(host,x0,x1,y0,y1,z0,z1,c=.008): boolean(host,cbox(x0,x1,y0,y1,z0,z1,c))
def trim_ring(g,y0,y1,W,Dp,w,c=.03,zo=0):
    # flat ring (silver) round a part: octagon-cornered outline W x Dp minus the same inset by w
    o=hl([(x,y,z) for y in (y0,y1) for x,z in ((W/2-c,Dp/2),(W/2,Dp/2-c),(W/2,-Dp/2+c),(W/2-c,-Dp/2),(-W/2+c,-Dp/2),(-W/2,-Dp/2+c),(-W/2,Dp/2-c),(-W/2+c,Dp/2))],Tm(0,0,zo))
    i=hl([(x,y,z) for y in (y0-.01,y1+.01) for x,z in ((W/2-w-c,Dp/2-w),(W/2-w,Dp/2-w-c),(W/2-w,-Dp/2+w+c),(W/2-w-c,-Dp/2+w),(-W/2+w+c,-Dp/2+w),(-W/2+w,-Dp/2+w+c),(-W/2+w,Dp/2-w-c),(-W/2+w+c,Dp/2-w))],Tm(0,0,zo))
    boolean(o,i); finish(o,.002,1); put(g,'silver',o)

# ============================ ELBOW + FOREARM (el bone) ============================
if want('el'):
    g='el'
    hingeX(g,.04,0,.12,.27)
    for k in (1,-1): clevis(g,*sorted((k*.158,k*.2)),.04,0,.1,-.17,.1)
    gt=loft([[-.06,.42,.4,.05],[-.18,.5,.48,.05],[-FA+.2,.5,.48,.05],[-FA+.1,.44,.42,.05]])
    groove_y(gt,-.62,.014,.012)
    groove_y(gt,-.14,.012,.01)
    vent_pocket(g,gt,-.25,-1,-.43,-.25,-.2,.03,4)
    boolean(gt,box(-.3,-.212,-.64,-.12,.055,.145))                  # piston channel on the inner face
    recess(gt,-.3,-.236,-.58,-.47,-.2,.03)                           # small inset panel under the vent
    recess(gt,-.2,.2,-.6,-.2,-.3,-.236)                              # back inset (under the carbon plate)
    finish(gt,.005,1); put(g,'graphite',gt)
    piston(g,(-.243,-.62,.1),(-.243,-.15,.1),.02)
    trim_ring(g,-FA+.1,-FA+.125,.47,.45,.035)                        # wrist trim ring
    put(g,'dark',box(-.17,.17,-FA+.08,-FA+.1,-.16,.16))               # wrist socket floor

# ============================ SHOULDER + UPPER ARM (sh bone) ============================
if want('sh'):
    g='sh'
    hingeZ(g,0,0,.12,.42)
    ib=loft([[-.3,.4,.5,.05],[.1,.44,.54,.05]],Tm(.02,0,0)); groove_y(ib,-.27,.012,.01); finish(ib,.005,1); put(g,'graphite',ib)
    ua=loft([[-.16,.3,.32,.05],[-.66,.28,.3,.05]])
    recess(ua,-.09,.09,-.6,-.22,.13,.3)                               # front inset panel...
    put(g,'graphite',cbox(-.02,.02,-.58,-.24,.12,.152,.006))          # ...with a raised centre rib
    for y in (-.3,-.5): boolean(ua,box(-.3,-.13,y-.006,y+.006,-.1,.1))   # inner-face panel lines
    boolean(ua,box(-.045,.045,-.64,-.18,-.3,-.115))                   # piston channel at the back
    groove_y(ua,-.21,.012,.01)
    finish(ua,.005,1); put(g,'graphite',ua)
    piston(g,(0,-.63,-.15),(0,-.2,-.15),.022)

# ============================ CHEST (chest bone) ============================
if want('chest'):
    g='chest'
    rb=loft([[-.08,.84,.48,.05,.05],[.26,1.24,.56,.06,.06]])
    for k in (1,-1):
        for i in range(3):    # three stepped rib grooves each side, angled like the old slats
            M=TRS(k*(.41+i*.03),.18-i*.055,.29,0,0,k*.1)
            boolean(rb,box(-.1,.1,-.008,.008,-.05,.05,M))
    recess(rb,-.07,.07,-.06,.2,.25,.45,.006)                         # centre keel channel
    finish(rb,.005,1); put(g,'graphite',rb)
    em=hl([(-.11,.21,.27),(.11,.21,.27),(.06,.07,.27),(-.06,.07,.27),(-.1,.2,.305),(.1,.2,.305),(.055,.085,.3),(-.055,.085,.3),(0,.06,.29)]); finish(em,.003,1); put(g,'silver',em)
    # back vent: framed plate with real slots and silver louvres
    bp=cbox(-.35,.35,.34,.78,-.37,-.31,.02)
    for i in range(5):
        y=.42+i*.07; boolean(bp,box(-.29,.29,y-.02,y+.02,-.4,-.33))
        put(g,'silver',hl([(-.285,y-.016,-.34),(.285,y-.016,-.34),(-.285,y+.0,-.36),(.285,y+.0,-.36),(-.285,y+.012,-.345),(.285,y+.012,-.345)]))
    finish(bp,.004,1); put(g,'dark',bp)
    put(g,'graphite',box(-.3,.3,.4,.72,-.33,-.315))                  # vent back wall
    # shoulder sockets: faceted bearing plate, ring and silver barrel
    for k in (1,-1):
        so=hl(octx(.17,*sorted((k*.755,k*.805)),.72,0)); finish(so,.004,1); put(g,'dark',so)
        rg=hl(octx(.13,*sorted((k*.8,k*.82)),.72,0)); boolean(rg,hl(octx(.09,*sorted((k*.79,k*.83)),.72,0))); put(g,'graphite',rg)
        br=hl(octx(.1,*sorted((k*.73,k*.99)),.72,0)); finish(br,.003,1); put(g,'silver',br)

# ============================ WAIST (waist bone) ============================
if want('waist'):
    g='waist'
    co=loft([[-.02,.74,.44,.05],[.44,.86,.46,.05]]); finish(co,.004,1); put(g,'dark',co)
    # abdominal plates: three rows each side of a silver spine, widening upward with the V of the torso
    rows=[(.035,.15,.2),(.175,.29,.225),(.315,.43,.25)]
    for y0,y1,w in rows:
        for k in (1,-1):
            P=[(k*.03,y0,.225),(k*w,y0,.225),(k*.03,y1,.235),(k*w,y1,.235),(k*.03,y0+.012,.262),(k*(w-.02),y0+.012,.255),(k*.03,y1-.012,.268),(k*(w-.02),y1-.012,.262)]
            p=hl(P); finish(p,.004,1); put(g,'graphite',p)
    sp=hl([(-.02,.02,.24),(.02,.02,.24),(-.02,.445,.25),(.02,.445,.25),(-.012,.03,.262),(.012,.03,.262),(-.012,.435,.272),(.012,.435,.272)]); finish(sp,.002,1); put(g,'silver',sp)
    # side actuators between the abs and the obliques
    for k in (1,-1):
        piston(g,(k*.31,.03,.17),(k*.33,.42,.17),.018)
    # lumbar plate at the back with ribs
    lb=cbox(-.3,.3,.03,.43,-.29,-.22,.02)
    for y in (.13,.23,.33): boolean(lb,box(-.4,.4,y-.008,y+.008,-.35,-.27))
    finish(lb,.004,1); put(g,'graphite',lb)
    # waist bearing: faceted octagonal ring with a dark race and eight lugs
    br=hl(octy(.4,-.04,.04,0,0)); boolean(br,hl(octy(.33,-.06,.06,0,0))); finish(br,.004,1); put(g,'graphite',br)
    rc=hl(octy(.34,-.032,.032,0,0)); finish(rc,.003,1); put(g,'dark',rc)
    for i in range(8):
        a=i*math.pi/4; M=Tm(.4*math.cos(a+math.pi/8)*.97,0,.4*math.sin(a+math.pi/8)*.97)@Rm(-(a+math.pi/8),'Y')
        put(g,'silver',hl([(x,y,z) for x in (-.012,.012) for y in (-.03,.03) for z in (-.03,.03)],M))

# ============================ THIGH (th bone) ============================
if want('th'):
    g='th'
    hb=loft([[-.12,.5,.54,.06],[.06,.44,.46,.05],[.14,.34,.36,.04]]); groove_y(hb,0,.012,.01); finish(hb,.005,1); put(g,'graphite',hb)
    c=loft([[-.06,.5,.54,.06],[-.5,.5,.54,.06],[-LK+.2,.42,.46,.05],[-LK+.1,.36,.4,.05]])
    vent_pocket(g,c,.255,1,-.84,-.56,-.19,.11,5)
    recess(c,-.32,-.235,-1.0,-.25,-.1,.16)                           # long inset on the inner face
    boolean(c,box(-.3,.3,-1.04,-.16,-.33,-.235))                     # channel at the back for the pistons
    groove_y(c,-1.06,.014,.012)
    finish(c,.005,1); put(g,'graphite',c)
    piston(g,(-.255,-.98,.03),(-.255,-.28,.03),.022)                  # actuator in the inner inset
    for x in (.1,-.1): piston(g,(x,-1.0,-.255),(x,-.2,-.255),.024)    # hamstring pair

# ============================ KNEE (kn bone) ============================
if want('kn'):
    g='kn'
    hingeX(g,0,0,.15,.38)
    for k in (1,-1): clevis(g,*sorted((k*.205,k*.25)),0,0,.13,-.23,.19)

# ============================ SHIN (kn bone) ============================
if want('sn'):
    g='sn'
    c=loft([[-.12,.48,.5,.06],[-.5,.6,.68,.07,0,0,-.06],[-.95,.56,.6,.06,0,0,-.04],[-LF+.13,.44,.46,.05]])
    vent_pocket(g,c,-.29,-1,-.85,-.55,-.19,.11,5)
    boolean(c,box(-.06,.06,-1.36,-.95,-.4,-.2))                      # achilles channel
    groove_y(c,-.32,.014,.012); groove_y(c,-1.12,.014,.012)
    finish(c,.005,1); put(g,'graphite',c)
    # layered calf plate on the back, keeled
    cp=hl([(-.22,-.3,-.37),(.22,-.3,-.37),(-.26,-.85,-.37),(.26,-.85,-.37),(-.2,-.33,-.41),(.2,-.33,-.41),(-.23,-.82,-.42),(.23,-.82,-.42),(0,-.35,-.435),(0,-.8,-.445)],Tm(0,0,-.02))
    finish(cp,.005,1); put(g,'graphite',cp)
    piston(g,(0,-1.34,-.27),(0,-.97,-.27),.024)
    trim_ring(g,-LF+.14,-LF+.17,.47,.49,.035)

# ============================ FOOT (ft bone) ============================
if want('ft'):
    g='ft'
    hingeX(g,.04,0,.1,.36)
    for k in (1,-1): clevis(g,*sorted((k*.178,k*.222)),.04,0,.09,-.07,.13)
    so=loft([[-.5,.58,.08,.02,0,0,-.09],[.68,.62,.08,.02,0,0,-.09]],zaxis=True)
    for z in (-.3,-.05,.2,.45): boolean(so,box(-.4,.4,-.15,-.12,z-.012,z+.012))   # tread grooves underneath
    finish(so,.004,1); put(g,'dark',so)
    for a in (1,-1): put(g,'silver',cbox(a*.315-.01,a*.315+.01,-.108,-.072,-.4,.6,.004))
    ab=loft([[-.44,.5,.24,.04,0,0,-.01],[.0,.54,.32,.05,.03,0,.03],[.36,.56,.22,.04,.02,0,-.01]],zaxis=True)
    for x in (.13,-.13): boolean(ab,box(x-.007,x+.007,.08,.3,-.1,.38))    # panel lines along the top
    recess(ab,-.2,.2,-.06,.08,.33,.45,.006)                              # front step
    finish(ab,.005,1); put(g,'graphite',ab)
    for k in (1,-1):   # ankle guards: faceted side plates with an inset
        sg=hl([(k*.265,-.04,-.17),(k*.265,-.04,.13),(k*.265,.16,-.12),(k*.265,.16,.08),(k*.315,-.03,-.15),(k*.315,-.03,.11),(k*.315,.15,-.1),(k*.315,.15,.06)])
        boolean(sg,cbox(*sorted((k*.3,k*.33)),.01,.12,-.09,.06,.006)); finish(sg,.004,1); put(g,'graphite',sg)

PARTS={}
for (g,m),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m; PARTS[g+'_'+m]=m
