# Arm cannon of the mass-production units (one design for all five; right arm, forearm coordinates: the bore runs along -y, +z is the top when
# the arm aims, +x the outside). g_gb: collar on the wrist, receiver, armour, charging tube. g_gr: barrel with side rails and muzzle.
# src/19d-arm-cannons.js draws both out of the wrist one after the other.
from armor_kit import *
def oct_(w,h,c,y):return [(sx*a,y,sz*b) for sx in (1,-1) for sz in (1,-1) for a,b in ((w,h-c),(w-c,h))]
def g_gb(M):
    M.turn((0,-.785,0),(0,-.87,0),[(0,.150,DRK),(.010,.176,GRA),(.045,.176,GRA),(.050,.160,DRK),(.062,.160,DRK),(.066,.168,GUN),(.085,.168,GUN)],16,.005)
    M.hull(oct_(.128,.128,.050,-.86)+oct_(.150,.150,.055,-.905)+oct_(.150,.150,.055,-1.235)+oct_(.128,.128,.050,-1.285),GUN,.006)
    M.turn((0,-1.275,0),(0,-1.315,0),[(0,.122,STL),(.022,.122,STL),(.040,.106,GRA)],8,.004)
    # top armour: one folded wedge that runs out over the barrel, a dark liner lifts it off the receiver
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.095,-.900,.140),(.120,-.96,.140),(.120,-1.22,.140),(.070,-1.40,.134),(.070,-1.40,.146),(.115,-1.22,.166),(.115,-.96,.166),(.090,-.900,.160))],DRK,.003)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.072,-.875,.160),(.134,-.955,.158),(.134,-1.225,.158),(.062,-1.475,.140),(.040,-.935,.216),(.050,-1.20,.216),(.034,-1.465,.164),(.105,-1.20,.196),(.105,-.965,.196))],PNT,.007)
    for s in (1,-1):
        # side armour, vent field with four blades under it, light slot between
        M.hull([(s*x,y,z) for x,g in ((.140,0),(.176,.012)) for y,z in ((-.895-g,.020),(-.930-g,.105-g),(-1.225+g,.105-g),(-1.275+g,.050),(-1.235+g,-.012+g),(-.935-g,-.012+g))],PNT,.006)
        M.box(s*.140,s*.1525,-1.23,-.935,-.112,-.018,DRK,.001)
        for k in range(4):
            y=-.965-.066*k;M.hull([(s*x,y+d,z) for x in (.146,.166) for d,z in ((0,-.036),(-.030,-.036),(-.052,-.106),(-.022,-.106))],GRA,.004)
        M.hull([(s*x,y,z) for x in (.148,.1545) for y,z in ((-.955,-.018),(-1.215,-.018),(-1.208,-.028),(-.962,-.028))],GLW,0)
    # charging tube under the receiver in two cradles
    for y in (-.965,-1.175):M.hull([(sx*x,y+d,z) for sx in (1,-1) for d in (-.034,.034) for x,z in ((.085,-.135),(.060,-.215),(.040,-.232))],GRA,.006)
    M.turn((0,-.900,-.182),(0,-1.445,-.182),[(0,.036,GRA),(.02,.044,GRA),(.31,.044,GUN),(.33,.050,STL),(.37,.050,STL),(.385,.030,CHR),(.50,.030,CHR),(.505,.040,GRA),(.545,.036,GRA)],12,.004)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x in (.022,) for y,z in ((-1.415,-.182),(-1.440,-.182),(-1.31,-.095),(-1.285,-.095))],GUN,.003)
def g_gr(M):
    L=.44;o=(0,-1.265,0);e=(0,-1.705,0)
    M.turn(o,e,[(0,.094,GUN),(.085,.094,GUN),(.092,.076,GRA),(.245,.076,GRA),(.258,.116,STL),(.300,.116,DRK),(.303,.100,DRK),(.322,.100,DRK),(.325,.116,GUN),(.352,.116,DRK),(.355,.100,DRK),(.374,.100,DRK),(.377,.116,STL),(.425,.116,STL),(L,.100,STL),(L,.074,DRK),(L-.030,.066,DRK),(L-.19,.060,GLW)],8,.004)
    M.turn((0,-1.265-L+.195,0),(0,-1.265-L+.075,0),[(0,.030,GRA),(.06,.030,GRA),(.065,.020,STL),(.12,.014,STL)],8,.002)
    for s in (1,-1):   # rails beside the barrel, from the receiver to the muzzle block
        M.hull([(s*x,y,z) for x,g in ((.088,0),(.112,.008)) for y,z in ((-1.27,-.034+g),(-1.27,.034-g),(-1.530,.034-g),(-1.530,-.034+g))],GRA,.005)
        M.hull([(s*x,y,z) for x in (.108,.1145) for y,z in ((-1.325,-.008),(-1.325,.008),(-1.475,.008),(-1.475,-.008))],GLW,0)
