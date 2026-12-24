# Slabshot's concrete round, a machine and not a lump: +z is the direction of flight, the length 2.9, the core .5 in radius.
# m_rb: the round: an eight-sided cast concrete core with a chiselled nose and a steel tip, two steel collars, four folded clamp plates (paint) that hold
# the nose, light slots between them, a tapered engine block with a square nozzle. m_rf: one tail fin in its own frame (origin = hinge, +y out, -z back; used
# four times, folds open in flight). m_r0..m_r2: what is left of it after the hit: slabs of concrete with broken corners and stubs of reinforcing steel.
# Own data file: python3 build_armor.py am_rb am_rf am_r0 am_r1 am_r2 && python3 pack.py shell && node pack.mjs shell -> src/08b3c-shell-mesh.js
from armor_kit import *
CON,CO2=17,18   # cast concrete, its darker broken faces
def oc(w,c,z):return [(x,y,z) for x,y in ((w,w-c),(w-c,w),(-w+c,w),(-w,w-c),(-w,-w+c),(-w+c,-w),(w-c,-w),(w,-w+c))]
def rot(k):   # quarter turns round z
    c,s=[(1,0),(0,1),(-1,0),(0,-1)][k];return lambda P:[(c*x-s*y,s*x+c*y,z) for x,y,z in P]
def m_rb(M):
    # concrete: three cast blocks with dark joints between them, then the nose
    M.hull(oc(.40,.15,-.62)+oc(.40,.15,1.0),DRK,.004)
    for a,b in ((-.52,-.12),(-.085,.315),(.35,.62)):M.hull(oc(.455,.17,a)+oc(.455,.17,b),CON,.018)
    M.hull(oc(.47,.175,.735)+oc(.57,.21,.86)+oc(.57,.21,1.06)+oc(.27,.10,1.56),CON,.018)
    # steel tip, set into the nose
    M.hull(oc(.21,.08,1.51)+oc(.21,.08,1.59)+oc(.07,.026,1.80),STL,.008)
    # collars
    M.hull(oc(.50,.185,.62)+oc(.50,.185,.735),GRA,.012);M.hull(oc(.50,.185,-.64)+oc(.50,.185,-.53),GRA,.012)
    # engine block and nozzle
    M.hull(oc(.45,.165,-.64)+oc(.45,.165,-.74)+oc(.31,.115,-1.02),GUN,.012)
    P=[];F=[];C=[]
    for z,w in ((-.98,.24),(-1.05,.31),(-1.27,.36),(-1.27,.31),(-1.08,.24)):P+=oc(w,w*.37,z)
    pal=[GRA,STL,STL,DRK]
    for i in range(4):
        for k in range(8):l=(k+1)%8;F.append((i*8+k,i*8+l,i*8+8+l,i*8+8+k));C.append(pal[i])
    F.append(tuple(32+k for k in range(8)));C.append(GLW);F.append(tuple(range(7,-1,-1)));C.append(GRA);M.add(P,F,C,ang=20)
    for k in range(4):
        q=rot(k)
        # clamp plate: liner, folded armour, claw over the shoulder of the nose
        M.hull(q([(.44,s*y,z) for s in (1,-1) for y,z in ((.17,-.70),(.17,.86))]+[(.535,s*y,z) for s in (1,-1) for y,z in ((.17,-.66),(.17,.80))]),DRK,.004)
        M.hull(q([(x,s*y,z) for s in (1,-1) for x,y,z in ((.525,.16,-.80),(.525,.215,-.62),(.525,.215,-.20),(.525,.12,.10),(.575,.145,-.77),(.575,.195,-.60),(.575,.195,-.21),(.575,.11,.07),(.625,.07,-.66),(.635,.09,-.25),(.595,.07,.04))]),PNT,.008)
        M.hull(q([(x,s*y,z) for s in (1,-1) for x,y,z in ((.525,.10,.20),(.525,.215,.46),(.525,.215,.84),(.575,.09,.23),(.575,.195,.47),(.575,.195,.82),(.625,.075,.50),(.625,.085,.80))]),PNT,.008)
        M.hull(q([(x,s*y,z) for s in (1,-1) for x,y,z in ((.50,.13,.80),(.63,.13,.80),(.645,.13,1.02),(.555,.09,1.22),(.52,.09,1.18))]),STL,.008)
        M.hull(q([(x,s*y,z) for s in (1,-1) for x,y,z in ((.52,.028,.055),(.52,.028,.235),(.56,.028,.075),(.56,.028,.215))]),GLW,.002)
        # light slots on the slanted sides, between two rails
        d=nrm(V(1,1,0));t=nrm(V(-1,1,0))
        def bx(u0,u1,w,z0,z1,pal,r=.004):M.hull(q([tuple(d*u+t*s*w+V(0,0,z)) for u in (u0,u1) for s in (1,-1) for z in (z0,z1)]),pal,r)
        bx(.50,.545,.085,-.50,.30,GUN,.006);bx(.535,.553,.022,-.44,.24,GLW,.001)
        # hinge of the fin on the engine block
        for s in (1,-1):M.hull(q([tuple(d*u+t*s*w+V(0,0,z)) for w in (.034,.062) for u,z in ((.40,-.60),(.40,-.86),(.59,-.66),(.59,-.78))]),STL,.005)
def m_rf(M):   # root in the hinge (|x| < .034), blade swept back
    A=lambda x,Q:[(s*x,y,z) for s in (1,-1) for y,z in Q]
    M.hull(A(.030,[(-.045,.05),(-.045,-.05),(.05,.05),(.05,-.05)]),GRA,.004)
    M.hull(A(.030,[(.03,.05),(.03,-.10),(.13,.03),(.13,-.20)])+A(.022,[(.44,-.24),(.44,-.50)]),GRA,.004)
    M.hull(A(.042,[(.11,.045),(.11,-.17),(.30,-.08),(.30,-.36)])+A(.020,[(.50,-.26),(.56,-.40),(.52,-.70),(.44,-.62)]),PNT,.006)
def slab(M,P,bars):
    M.hull(P,CON,.012)
    for a,b in bars:M.cyl(a,b,.030,GRA,8)
def m_r0(M):slab(M,[(-.62,-.34,-.17),(.50,-.42,-.17),(.66,.05,-.15),(.34,.44,-.17),(-.50,.38,-.15),(-.58,-.30,.17),(.40,-.40,.19),(.56,.02,.17),(.24,.40,.14),(-.54,.30,.17)],[((.4,.12,.0),(.86,.2,.04)),((.4,-.16,.0),(.80,-.19,-.03))])
def m_r1(M):slab(M,[(-.40,-.40,-.30),(.42,-.34,-.26),(.36,.40,-.30),(-.28,.36,-.24),(-.44,-.26,.26),(.12,-.42,.34),(.42,.02,.22),(.22,.38,.28),(-.36,.22,.34)],[((0,.1,.2),(.05,.14,.62))])
def m_r2(M):slab(M,[(-.50,-.20,-.13),(.36,-.26,-.13),(.52,.12,-.10),(-.12,.34,-.13),(-.46,-.16,.13),(.30,-.24,.11),(.40,.10,.13),(-.16,.26,.13)],[((-.3,0,0),(-.74,.03,.02))])
