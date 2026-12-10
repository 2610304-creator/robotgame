import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'frame_kit.py')).read())
# Mass-production units ("grunts"): an original predatory mecha kit in a realistic movie-mecha manner, on Chugo's skeleton.
# Bone-local game coordinates (x, y up, z forward); limb groups are the right side (mirrored in the game).
# Design language: sharp layered shard plates in the unit's car paint over Chugo's dark mechanical frame, spikes and
# fins sweeping back, talon feet, a narrow predatory head with a red eye cluster, mandibles and a toothed mouth grille.
# Groups: g_head, g_chest, g_waist, g_hips, g_sh, g_el, g_th, g_kn, g_sn, g_ft. Parts are <group>_<material>.
def sym(pts): return pts+[(-x,y,z) for x,y,z in pts if abs(x)>1e-6]
def shard(pts,th,nrm=(0,0,-1)):
    # a plate: the outline points plus the same points pushed back by th along nrm, hulled
    return hl(pts+[(x+nrm[0]*th,y+nrm[1]*th,z+nrm[2]*th) for x,y,z in pts])
def fin(g,m,pts,t=.012,bev=.004):
    # thin blade: outline in a plane, thickness t across x
    o=hl([(x+e*t,y,z) for x,y,z in pts for e in (-1,1)]); finish(o,bev,1); put(g,m,o); return o
def done(g,m,o,bev=.006): finish(o,bev,1); put(g,m,o); return o

# ============================ HEAD ============================
if want('g_head'):
    g='g_head'
    sk=hl(sym([(.12,.0,-.12),(.12,.0,.1),(.16,.25,-.2),(.16,.25,.16),(.1,.44,-.16),(.1,.44,.06),(0,.47,-.05)])); done(g,'dark',sk)
    # muzzle faceplate pointing forward and down, mouth slot cut in
    fp=hl(sym([(.11,.3,.17),(.12,.17,.19),(.05,.03,.225),(0,.015,.245),(0,.31,.205),(.11,.3,.05),(.12,.17,.06),(.05,.03,.1)]))
    boolean(fp,box(-.05,.05,.065,.145,.15,.4)); done(g,'graphite',fp,.004)
    put(g,'dark',box(-.05,.05,.065,.145,.19,.205))
    for i in range(7):
        x=-.039+i*.013; put(g,'silver',hl([(x-.004,.145,.21),(x+.004,.145,.21),(x,.085,.215),(x-.004,.145,.2),(x+.004,.145,.2),(x,.085,.205)]))
    # mandibles: jaw shards either side of the muzzle
    for k in (1,-1):
        md=hl([(k*.13,.24,.12),(k*.155,.16,.14),(k*.09,.0,.22),(k*.065,-.025,.2),(k*.12,.2,.04),(k*.1,.0,.12),(k*.15,.1,.06)]); done(g,'graphite',md,.004)
        put(g,'silver',hl([(k*.07,-.02,.205),(k*.09,.0,.222),(k*.08,.03,.215),(k*.055,-.045,.21),(k*.065,-.03,.19)]))
    # brow visor: a V plate in the unit's paint, low over the eyes
    bv=hl(sym([(0,.36,.245),(.175,.43,.1),(.165,.335,.12),(0,.3,.23),(0,.38,.2),(.17,.45,.06)])); done(g,'car',bv,.004)
    # eyes: two slanted main slits, two small lower eyes, recessed in a dark socket band
    put(g,'dark',hl(sym([(.12,.33,.19),(.12,.27,.2),(.03,.29,.215),(.03,.33,.21),(.12,.33,.14),(.12,.27,.15)])))
    for k in (1,-1):
        e=box(-.034,.034,-.0065,.0065,-.006,.006,TRS(k*.07,.304,.212,0,k*-.25,k*-.32)); put(g,'eye',e)
        put(g,'eye',box(-.011,.011,-.006,.006,-.005,.005,TRS(k*.11,.262,.2,0,k*-.45,0)))
    # crest blade and two swept horns, cheek fins
    fin(g,'car',[(0,.44,.06),(0,.66,-.3),(0,.47,-.24),(0,.42,-.05)],.014)
    for k in (1,-1):
        h=hl([(k*x,y,z) for (x,y,z) in ((.09,.4,.02),(.12,.43,-.04),(.25,.6,-.32),(.21,.55,-.33),(.11,.36,-.14),(.08,.38,-.06))]); done(g,'car',h,.004)
        cf=hl([(k*x,y,z) for (x,y,z) in ((.155,.28,.06),(.175,.3,.0),(.29,.22,-.2),(.27,.19,-.21),(.17,.14,-.04),(.15,.18,.02))]); done(g,'graphite',cf,.004)
    # cables at the back of the skull
    for x in (-.06,0,.06): put(g,'dark',cyl_x(.022,-.022,.022,0,0) if False else hl([(x+.02*math.cos(a),.12+.0*a,-.15+.02*math.sin(a)) for a in [i*math.pi/4 for i in range(8)]]+[(x+.02*math.cos(a),-.08,-.2+.02*math.sin(a)) for a in [i*math.pi/4 for i in range(8)]]))

# ============================ CHEST (under the car's nose and bonnet) ============================
if want('g_chest'):
    g='g_chest'
    for k in (1,-1):
        pc=hl([(k*x,y,z) for (x,y,z) in ((.1,.78,.34),(.62,.86,.27),(.74,.5,.22),(.36,.32,.33),(.1,.46,.37),(.1,.78,.24),(.6,.84,.17),(.7,.5,.14),(.36,.34,.24))]); done(g,'car',pc)
        # collar spikes rising behind the head
        sp=hl([(k*x,y,z) for (x,y,z) in ((.28,.82,-.02),(.42,.82,-.04),(.36,.82,-.2),(.3,.86,-.16),(.5,1.32,-.36))]); done(g,'car',sp,.004)
        # back spines
        fin(g,'graphite',[(k*.16,.86,-.36),(k*.16,.3,-.38),(k*.16,.42,-.5),(k*.16,.9,-.48)],.014)
        # side rib shards
        for i in range(3):
            y=.62-i*.13; put(g,'graphite',hl([(k*.74,y,.12),(k*.8,y-.02,.0),(k*.74,y-.08,-.14),(k*.7,y-.09,.1),(k*.7,y-.02,-.12)]))
    fin(g,'graphite',[(0,.88,-.36),(0,.26,-.4),(0,.4,-.56),(0,.94,-.5)],.016)

# ============================ WAIST ============================
if want('g_waist'):
    g='g_waist'
    for k in (1,-1):
        for i in range(2):
            y0=.38-i*.18
            o=hl([(k*x,y,z) for (x,y,z) in ((.4,y0,.2),(.56,y0-.02,.08),(.54,y0-.15,-.12),(.42,y0-.17,.16),(.5,y0,-.14))]); done(g,'graphite',o,.004)

# ============================ HIPS ============================
if want('g_hips'):
    g='g_hips'
    cr=hl(sym([(.26,.16,.36),(.3,-.08,.38),(0,-.5,.33),(0,-.06,.47),(0,.16,.44),(.26,.16,.24),(.3,-.08,.26),(0,-.46,.24)])); done(g,'car',cr)
    for k in (1,-1):
        sk=hl([(k*x,y,z) for (x,y,z) in ((.6,.12,.26),(.74,.08,.0),(.6,.12,-.26),(.84,-.46,.18),(.86,-.5,-.12),(.66,-.3,.22),(.66,-.3,-.22))]); done(g,'car',sk)
        put(g,'graphite',hl([(k*x,y,z) for (x,y,z) in ((.82,-.44,.17),(.9,-.62,.02),(.84,-.48,-.1),(.8,-.4,.0))]))

# ============================ SHOULDER ============================
if want('g_sh'):
    g='g_sh'
    for i in range(3):
        yt=.4-.15*i; xo=.04*i
        p=hl([(.0,yt,.35-.03*i),(.0,yt,-.37+.03*i),(.5+xo,yt-.13,.31-.03*i),(.5+xo,yt-.13,-.33+.03*i),(.47+xo,yt-.31,.26),(.47+xo,yt-.31,-.28),(.34+xo,yt-.08,.44-.04*i),
              (-.04,yt-.05,.3),(-.04,yt-.05,-.32),(.44+xo,yt-.18,.24),(.44+xo,yt-.18,-.26)])
        done(g,'car' if i<2 else 'graphite',p)
    sp=hl([(.12,.38,.02),(.32,.32,-.04),(.2,.38,-.16),(.3,.36,.06),(.34,.74,-.34)]); done(g,'car',sp,.004)
    b=hl([(.12,-.28,.13),(.21,-.3,.09),(.21,-.32,-.1),(.12,-.28,-.13),(.15,-.66,.0),(.2,-.58,.05),(.2,-.58,-.05)]); done(g,'car',b,.004)

# ============================ ELBOW + FOREARM ============================
if want('g_el'):
    g='g_el'
    es=hl([(.11,.04,-.1),(-.11,.04,-.1),(.11,-.14,-.12),(-.11,-.14,-.12),(0,.06,-.2),(0,-.1,-.5)]); done(g,'car',es,.004)
    bl=hl([(.17,-.08,.18),(.17,-.8,.12),(.17,-.08,-.2),(.17,-.8,-.16),(.28,-.14,.1),(.28,-.74,.06),(.28,-.14,-.12),(.28,-.74,-.1),(.23,-.02,0),(.24,-.95,.2)])
    done(g,'car',bl)
    for i in range(5):
        y=-.22-.12*i; put(g,'silver',hl([(.215,y,.17),(.235,y,.17),(.225,y-.07,.17),(.225,y-.035,.27),(.215,y-.02,.18),(.235,y-.02,.18)]))
    tp=hl(sym([(.18,-.12,.3),(.18,-.7,.28),(0,-.12,.36),(0,-.7,.33),(.18,-.12,.2),(.18,-.7,.2)])); done(g,'graphite',tp)
    for i in range(3):
        y=-.22-.17*i; put(g,'car',hl(sym([(0,y,.37),(.16,y-.06,.31),(0,y-.05,.37),(.16,y-.11,.31),(0,y,.33),(.16,y-.06,.28)])))

# ============================ THIGH ============================
if want('g_th'):
    g='g_th'
    fp=hl(sym([(.2,-.1,.31),(.22,-.58,.35),(.16,-.98,.3),(0,-.1,.37),(0,-.6,.43),(0,-.98,.36),(.2,-.1,.24),(.22,-.58,.26),(.16,-.98,.24)])); done(g,'car',fp)
    o=hl([(.3,.12,.2),(.36,.06,.0),(.3,.12,-.22),(.34,-.6,.16),(.34,-.6,-.18),(.48,.22,-.02),(.27,-.4,.0)]); done(g,'car',o)
    put(g,'graphite',hl([(.31,-.62,.15),(.36,-.86,.0),(.31,-.64,-.16),(.28,-.6,0)]))

# ============================ KNEE ============================
if want('g_kn'):
    g='g_kn'
    k=hl(sym([(.16,.16,.28),(.17,-.16,.28),(.0,.2,.33),(.0,-.18,.36),(0,.36,.56),(.08,.22,.42)])); done(g,'car',k)
    for e in (1,-1): put(g,'graphite',hl([(e*.17,.1,.26),(e*.22,.0,.18),(e*.17,-.12,.26),(e*.15,0,.3)]))

# ============================ SHIN + CALF (knee bone) ============================
if want('g_sn'):
    g='g_sn'
    sg=hl(sym([(.2,-.18,.33),(0,-.18,.42),(.23,-.74,.36),(0,-.74,.46),(.18,-1.2,.31),(0,-1.2,.38),(.2,-.18,.25),(.23,-.74,.27),(.18,-1.2,.24)])); done(g,'car',sg)
    for i,(y0,y1,zt) in enumerate(((-.28,-.86,-.6),(-.48,-1.0,-.5))):
        fin(g,'car' if i==0 else 'graphite',[(.13-.08*i,y0,-.28),(.13-.08*i,y1,-.32),(.13-.08*i,y0+.05,zt)],.02)
    put(g,'graphite',hl([(.27,-.3,.16),(.31,-.6,.06),(.27,-.9,.12),(.25,-.6,-.12),(.27,-.4,-.1)]))
    for e in (1,-1): put(g,'graphite',hl([(e*.24,-1.08,.12),(e*.3,-1.18,.0),(e*.24,-1.24,-.1),(e*.22,-1.15,.0)]))

# ============================ FOOT: talons and heel spur ============================
if want('g_ft'):
    g='g_ft'
    for dx,L in ((-.15,.82),(0,.9),(.15,.82)):
        t=hl([(dx-.07,.02,.32),(dx+.07,.02,.32),(dx-.07,-.11,.32),(dx+.07,-.11,.32),(dx*1.25-.04,-.02,L-.12),(dx*1.25+.04,-.02,L-.12),(dx*1.25,-.11,L-.1),(dx*1.25,.0,L-.2)]); done(g,'graphite',t,.004)
        c=hl([(dx*1.25-.035,-.03,L-.14),(dx*1.25+.035,-.03,L-.14),(dx*1.25,-.12,L-.12),(dx*1.3,-.115,L+.02),(dx*1.25,.0,L-.2)]); done(g,'silver',c,.003)
    hs=hl(sym([(.12,.06,-.36),(.14,-.1,-.4),(0,.1,-.4),(0,-.11,-.86),(0,.02,-.7)])); done(g,'car',hs,.004)
    for k in (1,-1): put(g,'car',hl([(k*x,y,z) for (x,y,z) in ((.18,.12,.2),(.24,.0,.1),(.2,.14,-.18),(.24,-.04,-.2),(.14,.16,0)) ]))

PARTS={}
for (g,m_),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m_; PARTS[g+'_'+m_]=m_
print('PARTS',len(PARTS))
