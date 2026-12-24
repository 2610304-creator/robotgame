# Chugo's arm cannon, the weapon of his ultimate: a three-barrel rotary rail cannon (right arm, forearm coordinates: the bore runs along -y,
# +z is the top when the arm aims, +x the outside). c_gb: collar on the wrist, receiver with cheek armour, energy cell between two hood plates,
# sight and power pack; c_gr: two rails, the coils that hold them together, the muzzle with its jaws; c_gs: barrel cluster round a glowing core
# (turns while he shoots); c_gf: one fin in its own frame (origin = hinge, +y back along the arm, +z up, used four times).
# src/19f-chugo-cannon.js draws them out of the wrist one after the other. Packed on its own: pack_chugo.py -> src/08b3b-chugo-cannon-mesh.js.
from armor_kit import *
def oc(w,h,c):return [(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c),(-w+c,-h),(w-c,-h),(w,-h+c)]
def octs(w,h,c,y,z=0):return [(x,y,z+q) for x,q in oc(w,h,c)]
def tubeoct(M,rows,pal,ang=20):
    # hollow eight-sided body: rows (y, half width, half height, corner), closed back on itself: outside, front face, bore, back face
    P=[];F=[];n=len(rows);C=[]
    for y,w,h,c in rows:P+=octs(w,h,c,y)
    for i in range(n):
        j=(i+1)%n
        for k in range(8):l=(k+1)%8;F.append((i*8+k,i*8+l,j*8+l,j*8+k));C.append(pal[i] if isinstance(pal,(list,tuple)) else pal)
    M.add(P,F,C,ang=ang)
def ext(M,O,I,x0,x1,pal,r,s=1):   # plate across x: outline O (y, z) at x0, I at x1
    M.hull([(s*x0,y,z) for y,z in O]+[(s*x1,y,z) for y,z in I],pal,r)
K=1.2   # everything in front of the collar is this much stouter than drawn here
def big(M):M.M=np.diag([K,1,K,1.])
FA=math.radians(50);FP=(.142,-1.215,.142)   # fins: how far they lean out, hinge
def c_gb(M):
    M.turn((0,-.785,0),(0,-.88,0),[(0,.150,DRK),(.010,.180,GRA),(.040,.180,GRA),(.045,.160,DRK),(.060,.160,DRK),(.064,.178,STL),(.095,.178,GUN)],16,.005)
    big(M)
    M.hull(octs(.122,.130,.045,-.872)+octs(.146,.152,.050,-.92)+octs(.146,.152,.050,-1.225)+octs(.128,.136,.045,-1.250),GUN,.006)
    tubeoct(M,[(-1.240,.120,.120,.045),(-1.258,.120,.120,.045),(-1.258,.088,.088,.036),(-1.240,.088,.088,.036)],STL)
    for s in (1,-1):
        # cheek: a long folded wedge over a dark liner; behind it a second plate, in front of that the light slot
        L=[(-.900,-.066),(-.900,.040),(-.985,.090),(-1.235,.090),(-1.420,.030),(-1.420,-.022),(-1.200,-.092),(-.985,-.112)]
        O=[(-.905,-.050),(-.905,.050),(-.985,.104),(-1.235,.104),(-1.475,.036),(-1.475,-.004),(-1.215,-.070),(-.985,-.092)]
        I=[(-.935,-.030),(-.935,.034),(-1.000,.076),(-1.225,.076),(-1.445,.020),(-1.445,.006),(-1.205,-.044),(-1.000,-.062)]
        M.box(*sorted((s*.140,s*.162)),-1.215,-.945,-.050,.070,GUN,.002);ext(M,L,L,.157,.172,DRK,.003,s);ext(M,O,O,.170,.184,PNT,.004,s);ext(M,O,I,.183,.208,PNT,.005,s)
        Q=[(-.925,-.030),(-.925,.010),(-.975,.092),(-1.150,.092),(-1.092,-.066),(-.985,-.080)]
        J=[(-.950,-.020),(-.950,.006),(-.990,.066),(-1.112,.066),(-1.070,-.046),(-1.000,-.054)]
        ext(M,Q,Q,.206,.215,GRA,.002,s);ext(M,Q,J,.214,.236,PNT,.005,s)
        A=[(-1.170,.030),(-1.152,.052),(-1.330,.052),(-1.385,.030)];B=[(-1.178,.035),(-1.168,.047),(-1.325,.047),(-1.358,.035)]
        ext(M,A,A,.204,.2105,DRK,.001,s);ext(M,B,B,.209,.2125,GLW,0,s)
        # hood: one plate each side of the energy cell
        M.hull([(s*x,y,z) for x,y,z in ((.034,-.900,.146),(.112,-.900,.146),(.118,-1.245,.146),(.034,-1.245,.146),(.034,-.900,.166),(.034,-1.245,.166),(.100,-.900,.160),(.106,-1.245,.160))],DRK,.002)
        M.hull([(s*x,y,z) for x,y,z in ((.040,-.885,.164),(.108,-.905,.156),(.112,-1.225,.156),(.040,-1.250,.164),(.040,-.930,.226),(.040,-1.195,.236),(.074,-.945,.220),(.078,-1.180,.228))],PNT,.006)
        # hinge of the fin
        d=V(s*math.sin(FA),0,math.cos(FA));t=V(math.cos(FA),0,-s*math.sin(FA));p=V(s*FP[0],FP[1],FP[2])
        for k in (1,-1):M.hull([p+t*k*x+d*z+V(0,y,0) for x in (.0165,.030) for y,z in ((-.040,-.050),(.040,-.050),(.030,.014),(.012,.024),(-.012,.024),(-.030,.014))],GRA,.003)
        M.cyl(p-t*.034,p+t*.034,.013,STL,10,.003)
        # louvres in the flanks of the power pack
        M.box(*sorted((s*.098,s*.108)),-1.185,-.945,-.236,-.158,DRK,.001)
        for k in range(5):
            y=-.962-.046*k;M.hull([(s*x,y+a,z) for x in (.100,.119) for a,z in ((0,-.162),(-.020,-.162),(-.038,-.232),(-.018,-.232))],GRA,.003)
    # energy cell in its bed
    M.turn((0,-.905,.166),(0,-1.235,.166),[(0,.026,GRA),(.006,.032,GRA),(.040,.032,GRA),(.044,.025,GLW),(.128,.025,GRA),(.132,.031,GRA),(.150,.031,GRA),(.154,.025,GLW),(.196,.025,GRA),(.200,.031,GRA),(.218,.031,GRA),(.222,.025,GLW),(.290,.025,GRA),(.294,.032,GRA),(.330,.028,GRA)],8,.002)
    # sight on a bridge over the cell
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.060,-1.130,.222),(.060,-1.205,.226),(.030,-1.120,.262),(.030,-1.215,.262))],GRA,.004)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.022,-1.040,.256),(.036,-1.100,.252),(.036,-1.300,.252),(.022,-1.055,.276),(.028,-1.120,.300),(.028,-1.285,.300))],GUN,.005)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x in (.017,) for y,z in ((-1.290,.264),(-1.3035,.264),(-1.290,.290),(-1.3005,.290))],GLW,0)
    # power pack under the receiver
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.100,-.915,-.140),(.100,-1.225,-.140),(.100,-.930,-.225),(.100,-1.190,-.225),(.070,-.955,-.250),(.070,-1.150,-.250))],GUN,.006)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.082,-.925,-.240),(.082,-1.165,-.240),(.050,-1.262,-.205),(.050,-.950,-.276),(.050,-1.130,-.276),(.028,-1.245,-.226))],PNT,.005)
def c_gr(M):
    big(M)
    Y0=-1.265
    tubeoct(M,[(Y0,.118,.128,.040),(-1.300,.118,.128,.040),(-1.306,.110,.120,.038),(-1.306,.086,.086,.035),(Y0,.086,.086,.035)],[GUN,GRA,GRA,DRK,GRA])
    for s in (1,-1):
        # rail: dark beam, light strip along the bore, painted cap whose ridge falls towards the muzzle
        M.hull([(sx*x,y,s*z) for sx in (1,-1) for y in (Y0,-1.80) for x,z in ((.034,.094),(.058,.112),(.058,.166),(.050,.172))],GUN,.004)
        M.hull([(sx*x,y,s*z) for sx in (1,-1) for x in (.020,) for y in (-1.320,-1.775) for z in (.0885,.0950)],GLW,0)
        cap=((.074,-1.300,.150),(.074,-1.740,.150),(.074,-1.300,.176),(.074,-1.720,.176),(.040,-1.290,.232),(.034,-1.600,.226),(.030,-1.745,.196)) if s>0 else ((.074,-1.300,.150),(.074,-1.740,.150),(.074,-1.310,.176),(.074,-1.700,.176),(.040,-1.330,.212),(.034,-1.560,.206))
        M.hull([(sx*x,y,s*z) for sx in (1,-1) for x,y,z in cap],PNT,.005)
        for k in (1,-1):   # light line along both flanks of the cap
            M.hull([(k*x,y,s*z) for x in (.070,.0762) for y,z in ((-1.335,.1545),(-1.690,.1545),(-1.675,.1715),(-1.350,.1715))],DRK,.001)
            M.hull([(k*x,y,s*z) for x in (.074,.0782) for y,z in ((-1.350,.1600),(-1.675,.1600),(-1.670,.1665),(-1.355,.1665))],GLW,0)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.020,-1.330,.215),(.017,-1.640,.205),(.014,-1.355,.247),(.011,-1.585,.237))],GRA,.004)
    # coils: closed frames round the barrels, a light line on both flanks
    for y in (-1.385,-1.505,-1.625):
        tubeoct(M,[(y+.024,.114,.136,.052),(y+.018,.126,.146,.056),(y-.018,.126,.146,.056),(y-.024,.114,.136,.052),(y-.024,.088,.108,.040),(y+.024,.088,.108,.040)],[STL,STL,STL,GRA,DRK,GRA])
        for k in (1,-1):M.hull([(k*x,y+a,z) for x in (.124,.1295) for a in (-.005,.005) for z in (-.060,.060)],GLW,0)
    # muzzle: block with a stepped mouth and a light ring, two slanted vents a side, jaws above and below
    tubeoct(M,[(-1.728,.118,.146,.050),(-1.744,.146,.176,.062),(-1.830,.150,.180,.064),(-1.846,.138,.168,.060),(-1.846,.112,.122,.046),(-1.822,.094,.100,.040),(-1.728,.088,.092,.038)],[STL,GUN,STL,STL,DRK,DRK,GRA])
    tubeoct(M,[(-1.8425,.108,.1165,.0445),(-1.8305,.0985,.1055,.041),(-1.8285,.101,.108,.042),(-1.8405,.111,.120,.046)],GLW)
    for k in (1,-1):
        for y in (-1.764,-1.798):M.hull([(k*x,y+a+b,z) for x in (.143,.1515) for a in (0,-.016) for b,z in ((.010,.070),(-.010,-.070))],DRK,.001)
        M.hull([(k*x,y,z) for x,y,z in ((.112,-1.655,.040),(.112,-1.655,-.040),(.126,-1.665,.030),(.126,-1.665,-.030),(.112,-1.750,.060),(.112,-1.750,-.060),(.142,-1.750,.046),(.142,-1.750,-.046))],GRA,.003)
    for s,t in ((1,-1.935),(-1,-1.905)):
        M.hull([(sx*x,y,s*z) for sx in (1,-1) for x,y,z in ((.066,-1.700,.168),(.092,-1.760,.160),(.092,-1.842,.150),(.036,t,.140),(.044,-1.715,.206),(.034,-1.832,.216),(.014,t+.010,.172))],PNT,.005)
        M.hull([(sx*x,y,s*z) for sx in (1,-1) for x,y,z in ((.070,-1.820,.128),(.024,t+.018,.128),(.070,-1.820,.156),(.024,t+.018,.150))],STL,.003)
def c_gs(M):
    big(M)
    M.turn((0,-1.244,0),(0,-1.80,0),[(0,.018,GLW),(.548,.018,GLW)],8,0)
    for k in range(3):
        q=math.pi/2+k*2*math.pi/3;x,z=.0475*math.cos(q),.0475*math.sin(q)
        M.turn((x,-1.244,z),(x,-1.812,z),[(0,.0235,GUN),(.505,.0235,GUN),(.510,.0275,STL),(.568,.0275,STL),(.568,.0170,DRK),(.530,.0160,DRK)],10,.002)
    for y in (-1.325,-1.445,-1.565,-1.685):M.turn((0,y+.012,0),(0,y-.012,0),[(0,.074,GRA),(.004,.080,CHR),(.020,.080,CHR),(.024,.074,GRA)],12,.002)
def c_gf(M):
    # fin: steel spine at the hinge, a painted blade swept back, a light line along both faces
    M.M=np.diag([1.2,1.25,1.3,1.])
    M.hull([(sx*.0085,y,z) for sx in (1,-1) for y,z in ((-.022,-.004),(-.014,.020),(.050,.040),(.285,.050),(.298,.018),(.050,-.004))],GRA,.003)
    M.hull([(sx*x,y,z) for sx in (1,-1) for x,y,z in ((.0125,.040,.022),(.0125,.255,.034),(.0125,.305,.056),(.0125,.105,.078),(.0035,.030,.030),(.0035,.350,.122),(.0035,.312,.042),(.0035,.300,.134),(.0035,.090,.088))],PNT,.002)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.0105,.0145) for y,z in ((.110,.046),(.245,.055),(.260,.066),(.118,.057))],GLW,0)
