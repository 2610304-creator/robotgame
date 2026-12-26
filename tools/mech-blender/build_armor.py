# Outer armour of the robots (robot mode only), bone-local game coordinates, right limbs (mirrored in the game).
#  ac_* : Chugo   ag_* : the five mass-production units (one set)   am_* : Slabshot
#  python3 build_armor.py [group ...]  ->  out/<group>.npz (full and light version; paint, metal and light faces are told apart by their tone)
import os,sys;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from armor_kit import *
pi=math.pi
def mx(P):return [(-x,y) for x,y in P][::-1]
# ------------------------------------------------ Chugo: every section of the body carries one large folded plate; metal guards show under and between them ------------------------------------------------
def c_th(M):
    # shield on the front and outside of the thigh in two lapped panels, metal guard under the lower end; the inner side shows the frame
    K=Fold([(.0,[(-.285,.06),(-.272,.24),(-.13,.352),(.12,.352),(.272,.25),(.292,.06)]),(-.45,[(-.275,.06),(-.265,.235),(-.125,.345),(.115,.345),(.268,.24),(.288,.06)]),(-1.05,[(-.235,.06),(-.222,.20),(-.105,.288),(.10,.288),(.222,.20),(.24,.06)])],hard=(3,),r=.3)
    sl(M,K,[(.95,-.60),(4.45,-.60),(4.45,-.86),(3.9,-1.0),(1.75,-1.0),(.95,-.88)],.004,.04,GRA,.007)
    sl(M,K,[(.75,-.36),(4.8,-.36),(4.8,-.56),(4.2,-.76),(3.85,-.965),(2.3,-.965),(1.7,-.74),(.75,-.60)],.030,.032,PNT,.008,core=.05)
    sl(M,K,[(.45,-.26),(1.05,-.12),(3.9,-.12),(4.65,-.23),(4.65,-.42),(3.75,-.66),(3.0,-.66),(1.9,-.46),(.45,-.40)],.060,.034,PNT,.010)
    # outer hip: a panel with a joint cover, metal below
    O=Fold([(.12,[(.250,.265),(.322,.15),(.322,-.15),(.250,-.27)]),(-.95,[(.23,.235),(.288,.13),(.288,-.13),(.23,-.24)])],out=(0,0))
    sl(M,O,[(.35,-.54),(2.3,-.54),(2.3,-.72),(1.8,-.82),(.9,-.82),(.35,-.72)],.004,.04,GRA,.007)
    sl(M,O,[(.65,.07),(1.9,.07),(2.75,-.05),(2.75,-.26),(2.2,-.40),(1.75,-.66),(1.15,-.66),(.35,-.44),(.35,-.03)],.034,.034,PNT,.009,core=.04)
    hub(M,(.340,-.13,-.01),(1,0,0),.085,.034)
    B=Fold([(-.10,[(.27,-.17),(.235,-.30),(.0,-.345),(-.235,-.30),(-.27,-.17)]),(-1.05,[(.225,-.14),(.19,-.255),(.0,-.292),(-.19,-.255),(-.225,-.14)])])
    for a,b in ((0,1),(4,-1)):
        f=lambda P:[(a+b*u,y) for u,y in P][::b];sl(M,B,f([(.35,-.17),(1.5,-.17),(1.62,-.28),(1.62,-.44),(1.35,-.66),(.75,-.66),(.25,-.50),(.25,-.26)]),.012,.064,PNT,.008)
def c_kn(M):
    # kneecap: one block of bare metal with a sharp middle line, joint covers on the hinge
    K=Fold([(.32,[(-.18,.20),(-.12,.345),(.0,.40),(.12,.345),(.18,.20)]),(.05,[(-.255,.20),(-.175,.40),(.0,.462),(.175,.40),(.255,.20)]),(-.27,[(-.20,.19),(-.13,.335),(.0,.385),(.13,.335),(.20,.19)])],hard=(2,),r=.25)
    sl(M,K,[(.35,.08),(1.05,.275),(2.95,.275),(3.65,.08),(3.65,-.07),(2.75,-.21),(2,-.235),(1.25,-.21),(.35,-.07)],.012,.06,STL,.010,core=.03)
    sl(M,K,[(1.22,.235),(2.78,.235),(3.02,.06),(2.6,-.125),(2,-.175),(1.4,-.125),(.98,.06)],.034,.024,PNT,.009)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.165,.215) for y,z in ((-.07,.02),(.07,.02),(.10,.24),(.05,.33),(-.09,.35),(-.12,.26))],GUN,.012)
    # shin: a long panel on either side of a steel blade; the outer one is the longer and wider of the two and carries a second layer
    T=Fold([(-.20,[(-.275,.06),(-.262,.235),(-.12,.362),(.12,.362),(.272,.24),(.292,.06)]),(-.55,[(-.300,.06),(-.292,.265),(-.135,.418),(.135,.418),(.306,.27),(.322,.06)]),(-1.26,[(-.23,.06),(-.22,.20),(-.10,.305),(.10,.305),(.22,.20),(.235,.06)])],hard=(3,),r=.3)
    sl(M,T,[(1.95,-.27),(2.95,-.27),(3.15,-.42),(3.0,-1.08),(2.75,-1.195),(2.2,-1.195),(1.95,-1.08),(1.8,-.42)],-.006,.05,GUN,.006)
    sl(M,T,[(2.18,-.285),(2.78,-.285),(2.90,-.42),(2.74,-.86),(2.70,-1.165),(2.30,-1.165),(2.26,-.86),(2.06,-.42)],.024,.034,STL,.010)
    sl(M,T,[(2.98,-.36),(3.30,-.24),(3.75,-.27),(4.0,-.42),(4.0,-.72),(3.82,-1.00),(3.7,-1.175),(2.92,-1.175),(2.92,-.94),(3.10,-.80),(3.10,-.52),(2.98,-.46)],.034,.036,PNT,.009,core=.05)
    sl(M,T,[(3.12,-.39),(3.38,-.285),(3.68,-.31),(3.88,-.44),(3.88,-.62),(3.62,-.95),(3.24,-.95),(3.24,-.55),(3.12,-.48)],.060,.030,PNT,.010)
    sl(M,T,[(1.98,-.38),(1.62,-.26),(.7,-.34),(.3,-.50),(.3,-.74),(.8,-.96),(1.2,-1.12),(2.02,-1.12),(2.02,-.92),(1.84,-.80),(1.84,-.54),(1.98,-.47)][::-1],.034,.036,PNT,.009,core=.05)
    # inner calf
    I=Fold([(-.25,[(-.235,.225),(-.300,.11),(-.300,-.15),(-.235,-.25)]),(-.60,[(-.262,.24),(-.330,.12),(-.330,-.16),(-.262,-.27)]),(-1.20,[(-.205,.185),(-.262,.09),(-.262,-.12),(-.205,-.20)])],out=(0,0))
    sl(M,I,[(.45,-.36),(1.0,-.29),(1.9,-.29),(2.6,-.42),(2.6,-.70),(1.9,-1.06),(1.1,-1.10),(.45,-.98)],.010,.045,PNT,.009,core=.03)
    # calf: a panel on each side of the rams (the outer one starts below the wheel's arm), metal heel guard
    H=Fold([(-.20,[(.30,-.12),(.27,-.31),(.0,-.375),(-.27,-.31),(-.30,-.12)]),(-.55,[(.33,-.14),(.30,-.36),(.0,-.438),(-.30,-.36),(-.33,-.14)]),(-.95,[(.30,-.13),(.268,-.345),(.0,-.405),(-.268,-.345),(-.30,-.13)]),(-1.28,[(.24,-.10),(.212,-.25),(.0,-.30),(-.212,-.25),(-.24,-.10)])])
    for a,b in ((0,1),(4,-1)):
        f=lambda P:[(a+b*u,y) for u,y in P][::b]
        sl(M,H,f([(.75,-.62),(1.55,-.62),(1.65,-.70),(1.65,-.86),(1.5,-1.0),(1.35,-1.0),(1.25,-.86),(.75,-.74)] if b>0 else [(.6,-.32),(1.5,-.32),(1.65,-.42),(1.65,-.80),(1.35,-1.0),(.75,-1.0),(.35,-.84),(.35,-.44)]),.006,.05,PNT,.008)
        sl(M,H,f([(1.35 if b>0 else .5,-1.03),(1.65,-1.03),(1.65,-1.16),(1.4,-1.245),(1.0,-1.245),(1.0 if b>0 else .5,-1.17)]),.002,.07,GRA,.006)
def c_hand(M):
    # back of the hand: one painted guard on a metal plate
    S=Skin(lambda S_,T:np.stack([.098-.495*S_**2,T,S_],-1),(-.21,.21),(-.30,.0),(0,-.15,0))
    pn(M,S,[(-.13,-.03),(.13,-.03),(.19,-.12),(.175,-.255),(-.175,-.255),(-.19,-.12)],.0,.028,GRA,.006)
    pn(M,S,[(-.09,-.035),(.09,-.035),(.150,-.11),(.130,-.20),(.05,-.265),(-.05,-.265),(-.130,-.20),(-.150,-.11)],.024,.028,PNT,.009)
def c_ft(M):
    # foot: a painted panel over the instep lapped by a toe cap, a metal toe on each side; heel in one piece
    H=mono((.24,.075),(.40,.065),(.58,.028),(.70,-.03),(.77,-.085));W=mono((.24,.27),(.45,.30),(.62,.28),(.77,.215))
    def f(S_,T):
        a=W(T);h=H(T)+.125;t=np.clip(S_/.36,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.66*a,-.125+np.abs(np.cos(t))**.36*h,T],-1)
    S=Skin(f,(-.36,.36),(.24,.77),(0,-.13,.5))
    pn(M,S,[(-.12,.395),(.12,.395),(.15,.45),(.12,.60),(-.12,.60),(-.15,.45)],.004,.045,GRA,.007)
    pn(M,S,[(-.155,.46),(-.05,.415),(.05,.415),(.155,.46),(.165,.62),(.095,.758),(-.095,.758),(-.165,.62)],.034,.05,PNT,.010)
    for s in (1,-1):
        P=[(.195,.42),(.27,.38),(.325,.46),(.335,.60),(.275,.705),(.185,.755),(.135,.755),(.195,.63)];pn(M,S,P if s>0 else mx(P),.012,.045,GRA,.008)
    H2=mono((-.64,-.03),(-.55,.045),(-.42,.09),(-.36,.095))
    def g(S_,T):
        a=.215+.02*(T+.64)/.28;h=H2(T)+.115;t=np.clip(S_/.30,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.7*a,-.115+np.abs(np.cos(t))**.4*h,T],-1)
    Z=Skin(g,(-.30,.30),(-.64,-.36),(0,-.12,-.5));pn(M,Z,[(-.26,-.40),(-.08,-.375),(.08,-.375),(.26,-.40),(.255,-.53),(.13,-.628),(-.13,-.628),(-.255,-.53)],.018,.045,PNT,.009)
def both(f):
    # the same piece on the left and on the right of a body group
    for s in (1,-1):f(s)
def flipx(M,s):M.M=np.diag([s,1.,1.,1.])
def c_hips(M):
    S=around([(-.115,.40,.235),(0,.465,.265),(.09,.475,.27),(.17,.455,.255)],4.2);e=S.ref
    plate(M,S,sg.box(-e,.018,e,.168),-.012,.03,GUN,.006,0,back=True,gs=.11)
    for a,b in ((-.42,.42),(e-.36,e),(-e,-e+.36)):plate(M,S,sg.box(a,-.06,b,.03),-.012,.03,GUN,.004,0,back=True,gs=.11)
    # crotch: a slim pod under the belt with a keeled metal plate in front
    C=around([(-.475,.055,.085,0,.075),(-.36,.095,.155,0,.05),(-.20,.122,.20,0,.02),(.02,.13,.222,0,.0)],3.4,keel=.018,kw=.13);c=C.ref
    plate(M,C,sg.box(-c,-.47,c,-.115),0,.02,GUN,.006,0,back=True,gs=.09)
    for a,b in ((-.14,.14),(c-.14,c),(-c,-c+.14)):plate(M,C,sg.box(a,-.13,b,.02),0,.03,GUN,.004,0)
    pn(M,C,[(-.09,-.05),(.09,-.05),(.105,-.14),(.05,-.27),(.022,-.43),(-.022,-.43),(-.05,-.27),(-.105,-.14)],.034,.05,GRA,.009,crease=[[(0,-.5),(0,.05)]])
    for s in (1,-1):
        a=c;P=[(a-.115,-.05),(a-.012,-.05),(a-.012,-.40),(a-.06,-.38),(a-.13,-.18)];pn(M,C,P if s>0 else mx(P),.028,.05,GRA,.008)
    # belt: keeled buckle, a long swept panel to each side, hip guard round the corner, tail plates
    B=around([(-.115,.40,.235),(0,.465,.265),(.09,.475,.27),(.17,.455,.255)],4.2,keel=.022,kw=.13)
    pn(M,B,[(-.085,.158),(.085,.158),(.135,.085),(.07,-.075),(-.07,-.075),(-.135,.085)],.046,.06,STL,.010,crease=[[(0,-.2),(0,.3)]])
    for s in (1,-1):
        g=(lambda P:P) if s>0 else mx
        pn(M,S,g([(.125,.160),(.40,.160),(.56,.10),(.52,.0),(.33,-.055),(.115,-.055),(.175,.085)]),.030,.045,PNT,.010)
        pn(M,S,g([(.60,.160),(.86,.160),(.94,.10),(.86,.025),(.63,.025),(.565,.085)]),.028,.045,GRA,.009)
        pn(M,S,g([(e-.27,.155),(e-.022,.155),(e-.022,-.06),(e-.15,-.06),(e-.27,.03)]),.030,.045,PNT,.009)
def c_waist(M):
    S=around([(-.02,.375,.245),(.14,.385,.25),(.28,.41,.26),(.37,.44,.27)],4.4);e=S.ref/2
    for s in (1,-1):
        g=(lambda P:P) if s>0 else mx
        # flanks: one long painted panel lapped over a metal one, both set on the frame
        pn(M,S,g([(e-.20,.16),(e+.17,.16),(e+.20,.085),(e+.10,.03),(e-.10,.03),(e-.22,.085)]),.012,.04,GRA,.009)
        pn(M,S,g([(e-.21,.305),(e+.17,.305),(e+.22,.25),(e+.15,.115),(e+.08,.085),(e-.10,.085),(e-.215,.17)]),.038,.045,PNT,.010,core=.035)
# ------------------------------------------------ neck well: the bonnet's inner halves are folded away, a yoke frames the opening and the machinery round the neck shows ------------------------------------------------
def sweep(M,st,sec,pal,cap=True):
    # closed bar along a line in plan: st = [(x, z, y)], sec = [(out, up, rim)] round the section (out: away from the inside of the U), mitred at every corner
    P=[];F=[];R=[];n=len(sec);A=np.array([(a[0],a[1]) for a in st],float);d=[nrm(b-a) for a,b in zip(A,A[1:])];nn=[V(-q[1],q[0]) for q in d]
    for i,a in enumerate(st):
        m=nrm(nn[max(i-1,0)]+nn[min(i,len(nn)-1)]);m=m/max(.5,m@nn[min(i,len(nn)-1)])
        for o,u,r in sec:P.append((a[0]+m[0]*o,a[2]+u,a[1]+m[1]*o));R.append(r)
    for i in range(len(st)-1):
        for k in range(n):F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    F+=[tuple(range(n))[::-1],tuple((len(st)-1)*n+k for k in range(n))];M.add(P,F,pal,ang=8)
    if pal==PNT and M.fine:
        Q={tuple(np.round(M.M[:3,:3]@V(*p)+M.M[:3,3],5)):r for p,r in zip(P,R)};T=M.T[-1];M.E[len(M.T)-1]=np.array([[Q[tuple(np.round(v,5))] for v in t] for t in T],float)
def both(st):return [(-x,z,y) for x,z,y in st if x>1e-6]+[q for q in st[::-1]]   # right half of a U, from the back to the middle of its front -> the whole U
def yoke(M,st,w,H,skirt,pal=PNT):
    # the U-shaped rim: a chamfered lip in the body's colour lying over the bonnet's edge, on a dark wall that goes down into the chest
    e=.007;U=both(st);sweep(M,U,[(0,0,0),(0,H-e,1),(e,H,0),(w*.62,H,0),(w-e*.8,H*.42+e*.5,0),(w,H*.42,1),(w,0,0)],pal)
    sweep(M,U,[(-.020,-skirt,0),(-.020,-.012,0),(-.012,H*.45,0),(.004,H*.45,0),(.004,-skirt,0)],GUN)
    sweep(M,[(x,z,y-.034) for x,z,y in U],[(-.028,-.010,0),(-.028,.006,0),(-.022,.012,0),(-.016,.012,0),(-.016,-.010,0)],GRA)
def well(M,hw,zb,zc,zf,y0,y1,ry,sty):
    # machinery round the neck's bearing: ribbed side walls, a ram along each side, struts from the bearing to the corners, hoses that run round it
    # hw: half width, zb / zc / zf: back, where the front corners start, front, y0 / y1: floor and rim, ry: height of the bearing
    M.hull([(s*x,y,z) for s in (1,-1) for x,z in ((hw,zb+.07),(hw-.08,zb),(hw,zc),(hw-.125,zf)) for y in (y0-.03,y0)],GUN,.006)
    d=y1-y0;c=V(0,ry,-.06)
    for s in (1,-1):
        X=s*(hw-.026);n=5
        for i in range(n):
            z=zb+.095+(zc-zb-.12)*i/(n-1);M.hull([(X+s*a,y,z+b) for a,y,b in ((.030,y0,.013),(.030,y0,-.013),(.030,y1-.02,.013),(.030,y1-.02,-.013),(-.008,y0,.013),(-.008,y0,-.013),(-.008,y0+d*.5,.013),(-.008,y0+d*.5,-.013))],GRA if i%2 else GUN,.004)
        # ram beside the bearing, held by a block at either end
        x=s*(hw-.066);y=y0+.034;a=(x,y,zb+.075);b=(x,y,zc-.005);M.ram(a,b,.023,GUN,.56,seg=16)
        for z in (zb+.065,zc-.002):M.hull([(x+p*.030,q,z+r) for p in (1,-1) for q,r in ((y0-.004,-.024),(y0-.004,.024),(y0+.045,-.016),(y0+.045,.016))],GRA,.006)
        # strut from the bearing's lug to the front corner, short one to the back corner
        for g,q in ((38,(s*(hw-.095),y0+.03,zf-.045)),(142,(s*(hw-.105),y0+.03,zb+.035))):
            t=math.radians(g);p=c+V(s*math.sin(t)*.170,-.012,math.cos(t)*.170);q=V(*q);m=p+(q-p)*.94
            if np.linalg.norm(q-p)>.05:M.ram(p,q,.019,GUN,.52,seg=14)
            M.hull([tuple(q+V(a*.022,b,e*.022)) for a in (1,-1) for b in (-.035,.012) for e in (1,-1)],GRA,.006)
        # hoses from the wall over the ram and round the bearing
        h=y0+.062
        M.tube([(s*(hw-.02),h+.02,zb+.13),(s*(hw-.05),h+.026,zb+.145),(s*.205,h+.012,zb+.17),(s*.196,h+.004,-.02),(s*.170,h+.004,.055),(s*.118,h+.002,zf-.052 if zf<.2 else .125),(s*.05,h,zf-.034 if zf<.2 else .150),(0,h,zf-.030 if zf<.2 else .155)],.0125,RUB,10,5)
        M.tube([(s*(hw-.02),h+.004,zc-.05),(s*(hw-.05),h+.018,zc-.06),(s*.212,h+.024,zc-.07),(s*.206,h+.022,-.06),(s*.186,h+.014,-.15),(s*.13,h+.0,zb+.03)],.010,BRS,10,5)
    if zf>.2:
        # room in front of the neck: a cross tube between two blocks and a finned cooler
        z=zf-.045;M.cyl((-hw+.16,y0+.035,z),(hw-.16,y0+.035,z),.026,GRA,18,grooves=(.2,.5,.8))
        for s in (1,-1):M.box(*sorted((s*(hw-.175),s*(hw-.115))),y0-.004,y0+.070,z-.032,z+.032,GUN,.008)
        for i in range(7):M.box(-.105+.0325*i,-.090+.0325*i,y0-.004,y0+.062,z-.090,z-.032,GUN if i%2 else GRA,.003)
def c_chest(M):
    # closed inner shell between the car's front on the chest and its boot on the back, one panel with an intake on each flank
    S=around([(.20,.67,.285),(.34,.735,.30),(.60,.765,.315),(.87,.74,.30)],5.);e=S.ref/2
    for s in (1,-1):plate(M,S,sg.box(*((e+.03,.215,e+.36,.85) if s>0 else (-e-.36,.215,-e-.03,.85))),0,.014,GUN,.003,0,back=True,gs=.14)
    for s in (1,-1):M.hull([(s*x,y,z) for x,z in ((.30,-.28),(.71,-.28),(.71,.150),(.55,.190),(.30,.222)) for y in (.835,.862)],GUN,.006)   # the bonnet halves lie on it, it reaches in under the bumper's edge
    for s in (1,-1):
        g=(lambda P:P) if s>0 else mx
        pn(M,S,g([(e+.04,.82),(e+.23,.82),(e+.325,.70),(e+.30,.42),(e+.17,.255),(e+.05,.30)]),.022,.035,PNT,.010,vents=[(sg.Polygon(g([(e+.085,.76),(e+.19,.76),(e+.25,.69),(e+.24,.56),(e+.085,.52)])),6,0)])
    # neck well with its yoke; the shoulder line with its blades is a part of its own (build_traps.py)
    well(M,.283,-.250,.050,.150,.788,.955,.85,'c')
    yoke(M,[(.205,-.255,.968),(.272,-.185,.968),(.272,.050,.968),(.160,.160,.952),(0,.178,.950)],.080,.022,.150,DRK)
def c_keel(M):
    # steel column in the V between the halves of the opened front (src/08c2-chest-open.js: the halves' inner edges stand at x = +-t(y)); its foot is set into the rib block, its head
    # into the yoke. The front follows the profile of the bonnet and the bumper
    t=lambda y:.03+.12*(y-.22)/.7;X=lambda P,*a,**k:M.hull([(s*x,y,z) for s in (1,-1) for x,y,z in P],*a,**k)
    X([(t(y)+.034,y,z) for y,z in ((.82,.195),(.74,.330),(.66,.445),(.58,.480),(.47,.485),(.82,.140),(.47,.320))],DRK,.006)   # dark core wider than the gap: closes the hollow halves
    X([(t(y)+.022,y,z) for y,z in ((.48,.495),(.34,.495),(.25,.470),(.215,.420),(.48,.285),(.35,.285),(.215,.250))],DRK,.005)   # lower down the halves of the number plate stand beside it
    X([(.050,.875,.150),(.050,.875,.225),(.042,.755,.395),(.050,.800,.180),(.042,.720,.360),(.020,.878,.250),(.016,.752,.425)],GRA,.006)          # spine on the slope of the bonnet
    X([(.118,.868,.145),(.118,.868,.200),(.112,.835,.235),(.112,.815,.150)],GUN,.006)                                                         # bearing of the two rams
    for s in (1,-1):M.ram((s*.088,.850,.200),(s*.074,.722,.420),.0165,GUN,.55,CHR,STL)
    X([(.090,.735,.375),(.090,.722,.440),(.060,.640,.535),(.060,.560,.545),(.082,.700,.380),(.050,.560,.480)],GUN,.006)                       # seat of the emblem
    # emblem, whole: a faceted hexagon with a raised core
    c=np.array((0,.664,.545));u=nrm(np.array((0,.76,-.65)));n=nrm(np.array((0,.65,.76)))
    H=lambda r,h:[c+np.array((x*r,0,0))+u*y*r+n*h for x,y in ((.0,1.15),(.95,.62),(.80,-.50),(.0,-1.15),(-.80,-.50),(-.95,.62))]
    M.hull(H(.078,-.020)+H(.078,-.004)+H(.064,.006),STL,.003);M.hull(H(.050,.0)+H(.050,.010)+H(.040,.016),GUN,.002);M.hull(H(.030,.010)+H(.030,.018)+H(.012,.026),CHR,.002)
    # prow: narrows downwards between the grilles, ridge in the middle
    X([(.056,.590,.480),(.050,.590,.560),(.012,.596,.598),(.030,.430,.480),(.028,.430,.560),(.008,.430,.592)],STL,.005)
    X([(.026,.416,.480),(.024,.416,.545),(.007,.416,.572),(.012,.255,.440),(.011,.255,.505),(.005,.262,.530)],GRA,.004)
def c_sh(M):
    # pauldron: a long cap that sweeps out over a metal guard, a lapped cheek in front and behind, metal shield on the upper arm
    L,c=curve([(-.185,.17),(-.13,.27),(.0,.325),(.13,.325),(.26,.275),(.345,.165),(.375,.02),(.36,-.13),(.325,-.25)])
    def f(S_,T):
        p=c(np.clip(S_,0,L));k=np.abs(T/.42);q=np.array([.08,.0]);p=q+(p-q)*(1-.16*k**3.2)[...,None];return np.stack([p[...,0],p[...,1],T],-1)
    S=Skin(f,(0,L),(-.42,.42),(.08,.0,0));m=.60
    pn(M,S,[(m-.05,-.29),(L-.16,-.27),(L-.01,-.13),(L-.01,.13),(L-.16,.27),(m-.05,.29)],.004,.045,GRA,.009)
    pn(M,S,[(.10,-.20),(.21,-.37),(m-.10,-.385),(m+.06,-.29),(L-.13,-.075),(L-.13,.075),(m+.06,.29),(m-.10,.385),(.21,.37),(.10,.20)],.038,.040,PNT,.012,core=.05)
    pn(M,S,[(.16,-.16),(.24,-.27),(m-.13,-.28),(m+.0,-.20),(m+.12,-.05),(m+.12,.05),(m+.0,.20),(m-.13,.28),(.24,.27),(.16,.16)],.062,.028,PNT,.011)
    M.hull([(x,y,z) for x,y in ((.03,.08),(.16,.08),(.20,.16),(.14,.285),(.05,.285)) for z in (-.13,.13)],GUN,.02)
    for z0,b in ((.375,1),(-.375,-1)):
        def ck(X,Y,z0=z0,b=b):return np.stack([X,Y,z0-b*(.35*np.maximum(0,X-.12)**2*2+.30*np.maximum(0,.02-Y)**2)],-1)
        Z=Skin(ck,(-.20,.40),(-.32,.36),(.05,.0,0))
        solid(M,Z,sg.Polygon([(-.08,.14),(.20,.14),(.20,-.20),(.10,-.235),(-.0,-.17),(-.07,-.02)]),-.014,.05,GRA,.009)
        P=[(-.105,.225),(-.06,.275),(.14,.285),(.265,.225),(.33,.09),(.325,-.12),(.255,-.25),(.175,-.25),(.135,-.06),(.03,.045),(-.105,.10)]
        solid(M,Z,sg.Polygon(P),.010,.030,PNT,.011,crease=[[(-.4,.10),(.135,.13),(.255,-.05),(.255,-.6)]])
        M.hull([(x,y,b*z) for x,y in ((-.06,.06),(.18,.06),(.18,-.12),(-.0,-.12)) for z in (.22,.36)],GUN,.012)
    A=around([(-.62,.150,.165),(-.40,.163,.178),(-.20,.155,.172)],3.4);e=A.ref/2
    pn(M,A,[(e-.19,-.235),(e+.17,-.235),(e+.21,-.36),(e+.12,-.56),(e-.06,-.605),(e-.16,-.53),(e-.23,-.38)],.020,.05,GRA,.009)
def c_el(M):
    # gauntlet: one long panel down the forearm, a pointed guard lapped over its upper half, metal covers inside and behind
    K=Fold([(-.08,[(-.225,.03),(-.215,.19),(-.09,.272),(.09,.272),(.215,.19),(.225,.03)]),(-.34,[(-.268,.03),(-.255,.22),(-.105,.312),(.105,.312),(.255,.22),(.268,.03)]),(-.76,[(-.225,.03),(-.212,.18),(-.085,.255),(.085,.255),(.212,.18),(.225,.03)])],hard=(3,),r=.3)
    sl(M,K,[(.95,-.34),(3.5,-.34),(3.5,-.60),(3.2,-.71),(1.7,-.71),(1.2,-.64),(.95,-.52)],.020,.035,PNT,.009,core=.04)
    sl(M,K,[(.8,-.24),(1.35,-.155),(3.25,-.155),(3.5,-.22),(3.5,-.46),(3.2,-.555),(2.7,-.575),(2.1,-.48),(.8,-.38)],.048,.034,PNT,.011,core=.03)
    S=around([(-.75,.225,.245),(-.60,.25,.278),(-.32,.26,.295),(-.10,.222,.258)],3.3);e=S.ref/2
    pn(M,S,[(-e-.19,-.20),(-e-.12,-.155),(-e+.13,-.155),(-e+.17,-.24),(-e+.15,-.54),(-e+.03,-.68),(-e-.13,-.64),(-e-.20,-.46)],.010,.045,GRA,.009)
    for s in (1,-1):
        P=[(S.ref-.135,-.20),(S.ref-.012,-.20),(S.ref-.012,-.62),(S.ref-.08,-.62),(S.ref-.155,-.46)];pn(M,S,P if s>0 else mx(P),.004,.05,GRA,.008)
    # elbow guard behind the hinge
    L,c=curve([(.075,-.09),(.075,-.20),(.03,-.285),(-.06,-.32),(-.155,-.30)])
    def f(X,T):
        p=c(np.clip(T,0,L));k=1-.30*(np.abs(X)/.15)**3;return np.stack([X,p[...,0],-.10+(p[...,1]+.10)*k],-1)
    Z=Skin(f,(-.15,.15),(0,L),(0,-.05,-.05));pn(M,Z,[(-.09,.02),(.09,.02),(.14,.15),(.10,L-.08),(.03,L-.005),(-.03,L-.005),(-.10,L-.08),(-.14,.15)],.020,.045,PNT,.010)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.07,.12) for y,z in ((.05,-.09),(.05,-.17),(-.10,-.27),(-.14,-.24),(-.14,-.12))],GUN,.01)
# ------------------------------------------------ mass-production units (one set): long swept blades that lap over dark metal, a few narrow lights ------------------------------------------------
def g_th(M):
    S=around([(.10,.25,.27),(-.05,.268,.302),(-.35,.272,.318),(-.7,.255,.298),(-1.02,.225,.265)],3.6,keel=.026,kw=.17);K=[[(.02,.2),(-.03,-1.2)]]
    # metal guard, a long blade over it that ends in a point, a second blade folded over the hip
    pn(M,S,[(-.235,-.50),(.19,-.50),(.25,-.66),(.17,-.87),(.06,-.975),(-.08,-.975),(-.18,-.85),(-.24,-.68)],.008,.04,GRA,.008,crease=K)
    pn(M,S,[(-.235,-.26),(.27,-.26),(.275,-.44),(.17,-.70),(.045,-.925),(-.045,-.925),(-.08,-.68),(-.15,-.54),(-.235,-.48)],.036,.034,PNT,.009,core=.05,crease=K)
    pn(M,S,[(-.235,-.17),(-.10,-.125),(.17,-.125),(.29,-.21),(.27,-.36),(.13,-.60),(.075,-.60),(.02,-.42),(-.10,-.335),(-.235,-.32)],.060,.030,PNT,.010,core=.03,crease=K,lights=[slot((.19,-.27),.12,.014,-58)])
    # outer hip: a swept fender between the door's two arms; covers behind
    pn(M,S,[(.33,-.33),(.50,-.31),(.64,-.35),(.665,-.46),(.585,-.60),(.50,-.615),(.40,-.57),(.345,-.47)],.034,.04,PNT,.009,core=.03)
    e=S.ref
    for s in (1,-1):
        P=[(e-.25,-.18),(e-.09,-.155),(e-.05,-.26),(e-.10,-.45),(e-.19,-.56),(e-.27,-.45),(e-.31,-.30)];pn(M,S,P if s>0 else mx(P),.012,.045,PNT,.008,core=.035)
def g_kn(M):
    # knee: a raked steel block with a painted blade, open above the car's panel
    S=around([(-.12,.215,.37),(.03,.225,.415),(.14,.205,.395),(.34,.14,.29)],3.0,keel=.024,kw=.12);K=[[(0,-.2),(0,.4)]]
    pn(M,S,[(-.09,.295),(.09,.295),(.205,.18),(.245,.075),(.13,.022),(-.13,.022),(-.245,.075),(-.205,.18)],.022,.06,STL,.010,core=.03,crease=K)
    pn(M,S,[(-.055,.262),(.055,.262),(.125,.15),(.065,.045),(-.065,.045),(-.125,.15)],.044,.026,PNT,.009,crease=K)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.15,.19) for y,z in ((-.05,.02),(.07,.02),(.16,.22),(.11,.33),(.0,.33),(-.05,.24))],GUN,.012)
    # under the car's panel: a pointed shin guard on metal; calf covers inside and behind
    T=around([(-.20,.25,.29,0,-.02),(-.60,.30,.33,0,-.03),(-1.0,.265,.295,0,-.01),(-1.30,.225,.255,0,.0)],3.4,keel=.02,kw=.16);K=[[(0,-.2),(0,-1.4)]];e=T.ref
    pn(M,T,[(-.205,-.94),(.035,-.94),(.035,-1.13),(.0,-1.215),(-.12,-1.215),(-.215,-1.12)],.004,.045,GRA,.008,crease=K)
    pn(M,T,[(-.215,-.80),(-.10,-.755),(.0,-.755),(.045,-.84),(.045,-.98),(.0,-1.165),(-.045,-1.165),(-.13,-1.05),(-.25,-.93)],.030,.038,PNT,.010,core=.03,crease=K)
    pn(M,T,[(-.36,-.27),(-.50,-.23),(-.61,-.33),(-.63,-.54),(-.55,-.82),(-.43,-1.05),(-.33,-1.08),(-.31,-.80),(-.345,-.52)],.010,.045,PNT,.010,core=.03)
    for s in (1,-1):
        P=[(e-.225,-.90),(e-.07,-.86),(e-.045,-.98),(e-.09,-1.19),(e-.18,-1.23),(e-.235,-1.08)];pn(M,T,P if s>0 else mx(P),.010,.045,GRA,.008)
def g_ft(M):
    # split toe: two raked claws in one piece each, metal instep between them; pointed heel
    H=mono((.24,.105),(.40,.085),(.58,.035),(.70,-.03),(.80,-.10));W=mono((.24,.255),(.45,.305),(.62,.29),(.80,.20))
    def f(S_,T):
        a=W(T);h=H(T)+.125;t=np.clip(S_/.36,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.66*a,-.125+np.abs(np.cos(t))**.36*h,T],-1)
    S=Skin(f,(-.36,.36),(.24,.80),(0,-.13,.5))
    for s in (1,-1):
        P=[(.055,.32),(.16,.27),(.31,.36),(.335,.52),(.27,.69),(.15,.785),(.09,.70),(.075,.50)];pn(M,S,P if s>0 else mx(P),.018,.045,PNT,.010)
    pn(M,S,[(-.034,.30),(.034,.30),(.05,.50),(.03,.63),(-.03,.63),(-.05,.50)],.006,.06,GRA,.006)
    H2=mono((-.70,-.075),(-.58,.02),(-.44,.075),(-.36,.09))
    def g(S_,T):
        a=.205+.05*(T+.70)/.34;h=H2(T)+.115;t=np.clip(S_/.30,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.7*a,-.115+np.abs(np.cos(t))**.4*h,T],-1)
    Z=Skin(g,(-.30,.30),(-.70,-.36),(0,-.12,-.5));pn(M,Z,[(-.26,-.40),(-.08,-.375),(.08,-.375),(.26,-.40),(.25,-.53),(.09,-.68),(-.09,-.68),(-.25,-.53)],.014,.04,PNT,.009)
def g_hips(M):
    S=around([(-.115,.385,.255,0,.025),(0,.45,.281,0,.017),(.09,.46,.286,0,.017),(.17,.44,.268,0,.015)],4.4);e=S.ref
    plate(M,S,sg.box(-e,.018,e,.168),.016,.0145,GUN,.006,0,back=True,gs=.11)
    for a,b in ((-.40,.40),(e-.34,e),(-e,-e+.34)):plate(M,S,sg.box(a,-.06,b,.03),.016,.0145,GUN,.004,0,back=True,gs=.11)
    C=around([(-.475,.05,.085,0,.075),(-.36,.09,.15,0,.05),(-.20,.118,.195,0,.02),(.02,.128,.218,0,.0)],3.4,keel=.014,kw=.12);c=C.ref
    plate(M,C,sg.box(-c,-.47,c,-.115),0,.02,GUN,.006,0,back=True,gs=.09)
    for a,b in ((-.14,.14),(c-.13,c),(-c,-c+.13)):plate(M,C,sg.box(a,-.13,b,.02),0,.03,GUN,.004,0)
    # pod: one keeled blade; belt: a swept V in front, metal hip guards, tail plates
    pn(M,C,[(-.10,-.06),(.10,-.06),(.15,-.19),(.05,-.43),(-.05,-.43),(-.15,-.19)],.040,.05,PNT,.010,crease=[[(0,.2),(0,-.6)]])
    B=around([(-.115,.385,.255,0,.025),(0,.45,.281,0,.017),(.09,.46,.286,0,.017),(.17,.44,.268,0,.015)],4.4,keel=.018,kw=.14)
    pn(M,B,[(-.07,.158),(.07,.158),(.10,.06),(.055,-.055),(-.055,-.055),(-.10,.06)],.046,.030,STL,.009,core=.06,crease=[[(0,-.2),(0,.3)]])
    for s in (1,-1):
        a=c;P=[(a-.115,-.05),(a-.02,-.05),(a-.02,-.40),(a-.06,-.38),(a-.13,-.18)];pn(M,C,P if s>0 else mx(P),.028,.05,GRA,.008)
        g=(lambda P:P) if s>0 else mx
        pn(M,S,g([(.095,.158),(.27,.158),(.43,.10),(.40,.02),(.20,-.055),(.085,-.055),(.135,.06)]),.044,.028,PNT,.010)
        pn(M,S,g([(.475,.10),(.62,.16),(.84,.16),(.90,.09),(.80,.028),(.47,.028)]),.034,.03,GRA,.009)
        pn(M,S,g([(e-.25,.15),(e-.022,.15),(e-.022,-.06),(e-.10,-.06),(e-.27,.03)]),.036,.03,PNT,.009)
def g_waist(M):
    S=around([(-.02,.375,.245),(.14,.385,.25),(.28,.41,.26),(.37,.44,.27)],4.4);e=S.ref/2
    for s in (1,-1):
        g=(lambda P:P) if s>0 else mx
        pn(M,S,g([(e-.24,.14),(e+.02,.17),(e+.22,.14),(e+.17,.055),(e-.02,.035),(e-.17,.055)]),.014,.045,GRA,.009)
        pn(M,S,g([(e-.20,.31),(e+.20,.31),(e+.24,.23),(e+.03,.14),(e-.16,.12),(e-.27,.22)]),.038,.045,PNT,.010,core=.035)
def g_chest(M):
    # torso between the car's front and its back: a dark core with two stacked bands (the gap between them clears the inner flanges of the car's front)
    # the upper band is open in the middle: the neck well
    W=.305;M.hull([(x,y,z) for x in (-.46,.46) for y in (.17,.385) for z in (-.36,.26)],GUN,.02);M.hull([(x,y,z) for x in (-.52,.52) for y in (.535,.600) for z in (-.38,.26)],GUN,.02)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (W,.52) for y in (.56,.735) for z in (-.38,.26)],GUN,.012)
    M.hull([(x,y,z) for x in (-W,W) for y in (.56,.735) for z in (-.38,-.262)],GUN,.010)
    well(M,W-.004,-.255,.120,.238,.606,.735,.70,'s')
    for s in (1,-1):M.hull([(s*x,y,z) for x,z in ((.40,-.37),(.40,-.27),(.54,-.29),(.575,-.35),(.54,-.375)) for y in (.538,.615)],GUN,.012)   # boss for the wheel's axle
    for y0,y1,hw,z0,z1,cut in ((.17,.40,.728,-.365,.285,(.200,.370)),(.505,.735,.638,-.265,.275,(.540,.705))):
        S=around([(y0,hw-.03,(z1-z0)/2-.03,0,(z0+z1)/2),(y0+.035,hw,(z1-z0)/2,0,(z0+z1)/2),(y1-.03,hw,(z1-z0)/2,0,(z0+z1)/2),(y1,hw-.025,(z1-z0)/2-.025,0,(z0+z1)/2)],9.);n=S.ref;t=np.linspace(-n,n,33)[:-1]
        P=[tuple(q) for y in (y0+.002,y0+.035,y1-.03,y1-.002) for q in S.pt(t,np.full(32,y))]
        if y0<.4:M.hull(P,GUN,.006)
        else:
            O=[(sg.Polygon([(q[0],q[2]) for q in S.pt(t,np.full(32,y))]),y) for y in (y0+.002,y0+.035,.590,y1-.03,y1-.002)]
            def ct(b,ys,r=.006):M.hull([(x,y,z) for o,y in O if y in ys for x,z in o.intersection(b).exterior.coords],GUN,r)
            ct(sg.box(-2,-2,2,2),[q[1] for q in O[:3]]);up=[q[1] for q in O[2:]]
            for s in (1,-1):ct(sg.box(*((W,-2,2,2) if s>0 else (-2,-2,-W,2))),up)
            ct(sg.box(-W,.244,W,2),up)
        e=n/2;a,b=cut;m=(a+b)/2
        for s in (1,-1):pn(M,S,(lambda P:P if s>0 else mx(P))([(e-.17,b),(e+.13,b),(e+.17,m),(e+.10,a),(e-.20,a),(e-.23,m)]),.013,.016,PNT if a<.4 else GRA,.008)
def g_sh(M):
    # three whole shells lapped like a tail down the shoulder, a wedge in front, metal bicep shield
    L,c=curve([(-.165,.16),(-.10,.265),(.04,.335),(.20,.345),(.34,.30),(.425,.19),(.44,.04),(.41,-.10)])
    def f(S_,T):
        p=c(np.clip(S_,0,L));t=(T-.03)/.40;k=np.abs(t);q=np.array([.08,.0]);p=q+(p-q)*(1-.18*k**3.0)[...,None];return np.stack([p[...,0],p[...,1],T],-1)
    S=Skin(f,(0,L),(-.36,.43),(.08,.0,0))
    pn(M,S,[(L-.30,-.17),(L-.10,-.19),(L-.01,-.09),(L-.01,.12),(L-.11,.29),(L-.30,.25)],.0,.04,GRA,.009)
    pn(M,S,[(.36,-.205),(L-.23,-.215),(L-.14,-.08),(L-.14,.10),(L-.215,.345),(.36,.31)],.026,.036,PNT,.011,core=.04)
    pn(M,S,[(.12,-.13),(.21,-.235),(.40,-.235),(.50,-.08),(.50,.10),(.42,.385),(.21,.36),(.12,.22)],.052,.036,PNT,.012,core=.05,lights=[slot((.43,.01),.15,.014,90)])
    M.hull([(x,y,z) for x,y in ((.03,.08),(.16,.08),(.24,.16),(.18,.30),(.05,.29)) for z in (-.13,.13)],GUN,.02);M.hull([(x,y,z) for x,y in ((.16,.09),(.20,.0),(.40,.05),(.39,.12)) for z in (-.09,.09)],GUN,.012)
    def ck(X,Y):return np.stack([X,Y,.385-.35*np.maximum(0,X-.14)**2*2-.35*np.maximum(0,.05-Y)**2],-1)
    Z=Skin(ck,(-.12,.44),(-.32,.36),(.05,.0,0))
    pn(M,Z,[(-.03,.245),(.16,.28),(.33,.235),(.385,.10),(.30,-.08),(.17,-.245),(.12,-.12),(.13,.02),(.02,.10)],.0,.045,PNT,.011,crease=[[(-.2,.10),(.13,.13),(.20,-.4)]])
    M.hull([(x,y,z) for x,y in ((.0,.06),(.18,.06),(.18,-.10),(.05,-.10)) for z in (.22,.36)],GUN,.012)
    A=around([(-.62,.160,.170),(-.40,.168,.178),(-.20,.160,.172)],3.4);e=A.ref/2
    pn(M,A,[(e-.21,-.25),(e+.10,-.25),(e+.20,-.33),(e+.13,-.50),(e-.03,-.61),(e-.10,-.50),(e-.23,-.42)],.020,.05,GRA,.009)
def g_el(M):
    S=around([(-.76,.215,.24),(-.60,.255,.278),(-.32,.265,.292),(-.10,.225,.258)],3.5,keel=.018,kw=.14);e=S.ref/2;K=[[(0,-1),(0,0)]]
    # metal cuff, one blade from the elbow to the wrist, a second one down the outside
    pn(M,S,[(-.19,-.47),(.19,-.47),(.20,-.62),(.11,-.715),(-.11,-.715),(-.205,-.62)],.008,.045,GRA,.008,crease=K)
    pn(M,S,[(-.13,-.165),(.11,-.165),(.20,-.24),(.20,-.40),(.10,-.64),(.03,-.68),(-.04,-.52),(-.13,-.44),(-.215,-.35),(-.215,-.235)],.040,.036,PNT,.010,core=.045,crease=K)
    pn(M,S,[(e-.16,-.16),(e+.13,-.13),(e+.20,-.25),(e+.13,-.52),(e+.0,-.715),(e-.10,-.62),(e-.18,-.40)],.028,.045,PNT,.010,core=.03,lights=[slot((e-.015,-.40),.20,.014,84)])
    for s in (1,-1):
        P=[(S.ref-.135,-.24),(S.ref-.012,-.20),(S.ref-.012,-.66),(S.ref-.10,-.60),(S.ref-.15,-.42)];pn(M,S,P if s>0 else mx(P),.008,.05,GRA,.008)
    L,c=curve([(.06,-.09),(.075,-.20),(.03,-.31),(-.05,-.355),(-.155,-.33)])
    def f(X,T):
        p=c(np.clip(T,0,L));k=1-.34*(np.abs(X)/.15)**2.4;return np.stack([X,p[...,0],-.10+(p[...,1]+.10)*k],-1)
    Z=Skin(f,(-.15,.15),(0,L),(0,-.05,-.05));pn(M,Z,[(-.09,.03),(.09,.03),(.13,.17),(.085,L-.08),(.02,L-.01),(-.02,L-.01),(-.085,L-.08),(-.13,.17)],.016,.045,PNT,.010)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.07,.12) for y,z in ((.05,-.09),(.05,-.17),(-.10,-.27),(-.14,-.24),(-.14,-.12))],GUN,.01)
def g_hand(M):c_hand(M)
# ------------------------------------------------ Slabshot: thick, broad slabs with flat faces and hard folds; only where the truck's own panels leave the body open ------------------------------------------------
def m_hips(M):
    C=around([(-.45,.10,.15,0,.08),(-.32,.185,.27,0,.05),(-.16,.225,.325,0,.05),(-.03,.19,.33,0,.05),(.20,.185,.33,0,.05)],3.6,keel=.012,kw=.14);K=[[(0,-.6),(0,.3)]]
    pn(M,C,[(-.15,.175),(.15,.175),(.16,.02),(.185,-.08),(.135,-.28),(.055,-.405),(-.055,-.405),(-.135,-.28),(-.185,-.08),(-.16,.02)],.012,.05,GRA,.010,crease=K)
    pn(M,C,[(-.115,.14),(.115,.14),(.125,-.0),(.145,-.09),(.095,-.27),(.035,-.365),(-.035,-.365),(-.095,-.27),(-.145,-.09),(-.125,-.0)],.040,.04,PNT,.012,crease=K)
    M.hull([(x,y,z) for x in (-.14,.14) for y in (.07,.19) for z in (.34,.40)],GUN,.01);M.hull([(x,y,z) for x in (-.12,.12) for y,z in ((.10,.34),(.10,.30),(-.18,.24),(-.18,.34))],GUN,.01)
    S=around([(-.02,.655,.335,0,.05),(.22,.66,.335,0,.05)],8.)
    for s in (1,-1):pn(M,S,(lambda P:P if s>0 else mx(P))([(.395,.19),(.66,.205),(.80,.19),(.80,.05),(.62,.0),(.42,.02)]),.022,.04,PNT,.011)
def m_waist(M):
    S=around([(-.02,.40,.262),(.15,.415,.268),(.34,.45,.275)],4.6,keel=.012,kw=.2);K=[[(0,-.1),(0,.4)]]
    pn(M,S,[(-.27,.30),(.27,.30),(.31,.20),(.22,.05),(.10,.0),(-.10,.0),(-.22,.05),(-.31,.20)],.010,.05,GRA,.010,crease=K)
    pn(M,S,[(-.21,.285),(.21,.285),(.24,.20),(.15,.075),(-.15,.075),(-.24,.20)],.036,.035,PNT,.012,crease=K)
    for s in (1,-1):pn(M,S,(lambda P:P if s>0 else mx(P))([(.37,.255),(.46,.255),(.485,.18),(.43,.07),(.33,.03),(.365,.16)]),.020,.068,GRA,.009)
def neckwell(M):
    """Slabshot round the neck: a pit with the ball the neck turns on, dark chevrons that close the throat, steps that close the nape
    (the sides: m_yoke). Everything stays out of the way of the nodding and turning head (see README)."""
    c=V(0,.935,0);R=.062
    M.lathe(c+V(0,R,0),c-V(0,.2,0),[(R*(1-math.cos(math.radians(a))),max(R*math.sin(math.radians(a)),.004),GUN) for a in (0,14,28,42,56,72)],20)
    M.hull([(s*x,y,z) for s in (1,-1) for x,y,z in ((.085,.84,-.015),(.085,.948,-.015),(.085,.948,.075),(.060,.900,.255),(.075,.84,.255))],GRA,.010)
    for s in (1,-1):
        for Q in (((.012,-.09),(.012,-.300),(.105,-.300),(.105,-.045),(.080,-.045)),((.012,-.292),(.012,-.352),(.300,-.352),(.300,-.292))):M.hull([(s*x,y,z) for x,z in Q for y in (.953,.961)],GUN,.003)
    M.hull([(s*x,y,z) for s in (1,-1) for x,y,z in ((.20,.958,-.262),(.20,.968,-.270),(.26,.978,-.30),(.26,.978,-.352),(.26,.958,-.352))],GRA,.006)
    # front pit: floor, front wall, side blocks, two throat rams
    M.hull([(x,y,z) for x in (-.405,.405) for y in (.82,.850) for z in (-.02,.35)],GUN,.006);M.hull([(s*x,y,z) for s in (1,-1) for x in (.22,) for y,z in ((.82,.336),(.940,.336),(.982,.364),(.82,.364))]+[(s*.405,y,z) for s in (1,-1) for y,z in ((.82,.27),(.965,.27),(.980,.30),(.82,.30))],GUN,.006)
    for s in (1,-1):
        M.hull([(s*x,y,z) for x,z in ((.30,-.04),(.408,-.04),(.408,.268),(.345,.268),(.30,.20)) for y in (.84,.925)],GRA,.010)
        M.hull([(s*x,y,z) for x in (.165,.255) for y,z in ((.84,.215),(.925,.232),(.925,.272),(.84,.272))],GUN,.010);M.ram((s*.205,.895,.235),(s*.078,.885,.070),.030,GUN,.55)
    # throat: a dark apron with three lapped chevrons, their points to the front
    M.hull([(s*x,y,z) for s in (1,-1) for x,z in ((0,.515),(.30,.500),(.36,.468),(.36,.355),(0,.355)) for y in (.962,.988)],GUN,.008)
    for s in (1,-1):M.hull([(s*x,y,z) for x,z in ((.23,.36),(.40,.27),(.475,.235),(.475,.410),(.355,.472),(.25,.45)) for y in (.962,.988)],GUN,.008)
    for y,z,hx,up,q in ((.994,.376,.215,.016,GUN),(1.012,.410,.175,.022,GRA),(1.030,.444,.135,.028,STL)):
        for s in (1,-1):M.hull([(s*x,y+a+b,z+d) for x,a,e in ((0,0,.0),(hx,up,-.28*hx)) for b,d in ((0,e),(-.010,e+.075),(-.050,e+.080),(-.050,e))],q,.007)
    # nape: three steps up to the back wall
    for hx,a,b,y0,y1,q in ((.335,-.395,-.500,1.000,1.030,GUN),(.385,-.470,-.600,1.060,1.105,GRA),(.430,-.575,-.720,1.140,1.215,GUN)):
        M.hull([(s*x,y,z) for s in (1,-1) for x,y,z in ((hx,.965,a),(hx,.965,b),(hx,y0,a+.004),(hx-.05,y1,a+.055),(hx-.05,y1,b))],q,.012)

def m_yoke(M):
    """right half of Slabshot's trapezius (mirrored in the game), a group of its own that grows out of the shoulder late in the transformation; origin at (.75, 1, -.1) of the chest.
    Heavy, no blades: square armour blocks stepped like a tank's, a tall one beside the head and a lower one outside, each a massive painted cap on a dark body, and a thick dark buffer slab in front."""
    M.M=np.eye(4);M.M[:3,3]=(-.75,-1.,.1)
    def blk(x0,x1,y0,y1,z0,z1,c,pal,r,lean=0):   # upright block, corners cut by c, inner side leaning outwards by lean per metre of height
        M.hull([(x+(lean*(y-1.) if x<(x0+x1)/2 else 0),y,z) for y in (y0,y1) for x,z in ((x0+c,z0),(x0,z0+c),(x0,z1-c),(x0+c,z1),(x1-c,z1),(x1,z1-c),(x1,z0+c),(x1-c,z0))],pal,r)
    # dark foot on the deck, step towards the neck
    M.hull([(x,y,z) for x,z in ((.60,-.41),(.60,.262),(.745,.262),(.865,.115),(.865,-.41)) for y in (.985,1.045)],GUN,.012)
    M.hull([(.335,.985,-.345),(.335,1.005,-.335),(.480,1.060,-.345),(.480,.985,-.355),(.335,.985,.20),(.340,1.005,.18),(.480,1.045,.17),(.480,.985,.25)],GUN,.010)
    # tall block beside the head: dark body, one massive cap reaching down over it
    blk(.440,.675,.985,1.14,-.400,.105,.025,GUN,.012,.20)
    blk(.415,.690,1.095,1.345,-.418,.135,.040,PNT,.018,.20)
    # lower block outside, just as thick
    blk(.660,.825,.985,1.10,-.400,.140,.025,GUN,.012)
    M.hull([(x,y,z) for y,x1 in ((1.050,.848),(1.125,.848),(1.205,.800)) for x,z in ((.672,-.418),(x1-.03,-.418),(x1,-.388),(x1,.132),(x1-.04,.172),(.672,.172))],PNT,.018)
    # buffer in front: two thick slabs lying on each other, a dark line between them
    blk(.445,.785,.985,1.040,.060,.262,.030,GUN,.010,.20)
    blk(.430,.805,1.026,1.112,.060,.290,.035,GRA,.014,.20)
    M.M=np.eye(4)
def m_chest(M):
    # neck well (the trapezius on the top deck: m_yoke); side cladding of the cab stack
    for s in (1,-1):
        flipx(M,s)
        def cl(X,Y):return np.stack([.846+0*X,Y,X],-1)
        Z=Skin(cl,(.30,.83),(-.2,.98),(0,.4,.56));Z.ref=0
        pn(M,Z,[(.315,.955),(.80,.955),(.815,.86),(.815,.44),(.70,.31),(.315,.31)],.028,.035,PNT,.012,core=.015,vents=[(sg.Polygon([(.385,.56),(.70,.56),(.735,.52),(.735,.455),(.67,.385),(.385,.385)]),4,0)])
        pn(M,Z,[(.315,.275),(.70,.275),(.815,.385),(.815,-.03),(.66,-.18),(.315,-.18)],.028,.035,GRA,.010,core=.015);pn(M,Z,[(.36,.345),(.60,.345),(.60,.24),(.36,.24)],-.0045,.022,GUN,.004);M.hull([(x,y,z) for x in (.79,.845) for y in (.62,.72) for z in (.44,.58)],GUN,.006)
    M.M=np.eye(4)
    neckwell(M)
def m_sh(M):
    # pauldron over the wheel's drum: one thick cap with a second slab on top, a brow in front and behind, the lip over the wheel; upper-arm slabs
    Lz,c=curve([(.43,.30),(.445,.46),(.39,.615),(.24,.725),(.0,.765),(-.24,.725),(-.39,.615),(-.445,.46),(-.43,.30)]);h=Lz/2
    S=Skin(lambda X,T:np.stack([T,c(np.clip(X,0,Lz))[...,1],c(np.clip(X,0,Lz))[...,0]],-1),(0,Lz),(-.18,.64),(.1,.2,0))
    M.hull([(x,y,z) for x in (-.02,.33) for y,z in ((.24,-.2),(.24,.2),(.55,-.33),(.55,.33),(.68,-.24),(.68,.24))],GUN,.02);M.hull([(x,y,z) for x in (.28,.58) for y,z in ((.60,-.24),(.60,.24),(.70,-.17),(.70,.17))],GUN,.014)
    pn(M,S,[(h-.30,-.13),(h-.20,-.150),(h+.20,-.150),(h+.30,-.13),(h+.30,.36),(h+.22,.41),(h-.22,.41),(h-.30,.36)],.026,.055,PNT,.014,core=.07)
    pn(M,S,[(h-.19,-.125),(h+.19,-.125),(h+.22,.22),(h+.13,.33),(h-.13,.33),(h-.22,.22)],.046,.024,PNT,.011)
    pn(M,S,[(h-.23,.44),(h+.23,.44),(h+.19,.60),(h+.10,.63),(h-.10,.63),(h-.19,.60)],.018,.055,GRA,.011,core=.05)
    for s in (1,-1):
        g=lambda P:[(h+s*(x-h),y) for x,y in P][::s]
        if s>0:pn(M,S,g([(.025,-.12),(.06,-.16),(h-.335,-.16),(h-.335,.33),(.16,.33),(.025,.18)]),.012,.055,PNT,.013,core=.06)
        else:pn(M,S,g([(.16,-.01),(.20,-.055),(h-.335,-.055),(h-.335,.33),(.16,.33)]),.012,.055,PNT,.013,core=.06)
    A=around([(-.74,.268,.30),(-.5,.28,.312),(-.24,.27,.305)],4.,keel=.012,kw=.18);K=[[(0,-.8),(0,-.2)]]
    pn(M,A,[(-.20,-.27),(.20,-.27),(.25,-.36),(.23,-.53),(.13,-.645),(-.13,-.645),(-.23,-.53),(-.25,-.36)],.024,.055,PNT,.012,core=.02,crease=K)
    e=A.ref/2
    for s in (1,-1):pn(M,A,[(s*e-.13,-.31),(s*e+.13,-.31),(s*e+.14,-.52),(s*e+.06,-.655),(s*e-.06,-.655),(s*e-.14,-.52)],.008,.05,GRA,.010)
def m_el(M):
    # forearm: metal cuff, one heavy slab over it with a second one folded on top, covers inside and outside
    K=Fold([(-.22,[(-.285,.03),(-.28,.225),(-.15,.318),(.15,.318),(.28,.225),(.285,.03)]),(-.62,[(-.318,.03),(-.312,.245),(-.17,.352),(.17,.352),(.312,.245),(.318,.03)]),(-1.02,[(-.29,.03),(-.283,.22),(-.15,.318),(.15,.318),(.283,.22),(.29,.03)])],hard=(2,3),r=.3)
    sl(M,K,[(.9,-.70),(4.1,-.70),(4.1,-.88),(3.7,-.975),(1.3,-.975),(.9,-.88)],.006,.05,GRA,.010)
    sl(M,K,[(1.0,-.40),(4.0,-.40),(4.15,-.56),(3.9,-.80),(3.4,-.905),(1.6,-.905),(1.1,-.80),(.85,-.56)],.030,.040,PNT,.011,core=.04)
    sl(M,K,[(1.35,-.32),(3.65,-.32),(3.95,-.42),(3.8,-.60),(3.1,-.725),(1.9,-.725),(1.2,-.60),(1.05,-.42)],.054,.035,PNT,.012,core=.03)
    S=around([(-1.02,.30,.312),(-.65,.318,.335),(-.26,.295,.308)],4.2);e=S.ref/2
    pn(M,S,[(-e-.17,-.32),(-e+.10,-.32),(-e+.14,-.46),(-e+.13,-.80),(-e+.04,-.95),(-e-.14,-.95),(-e-.18,-.78)],.010,.05,GRA,.011)
    pn(M,S,[(e-.13,-.64),(e+.04,-.64),(e+.10,-.74),(e+.08,-.90),(e-.02,-.965),(e-.11,-.93)],.010,.05,GRA,.010)
def m_th(M):
    # the truck's doors cover the thigh: one slab behind the door's window, covers on the open inner side
    S=around([(.0,.27,.300),(-.7,.285,.302),(-1.45,.27,.302)],5.);e=S.ref/2
    pn(M,S,[(-.19,-.86),(.19,-.86),(.21,-1.0),(.19,-1.30),(.10,-1.39),(-.10,-1.39),(-.19,-1.30),(-.21,-1.0)],.022,.05,PNT,.012)
    pn(M,S,[(-e-.17,-.30),(-e+.15,-.30),(-e+.18,-.55),(-e+.13,-.80),(-e-.15,-.80),(-e-.19,-.55)],.014,.05,PNT,.012)
    pn(M,S,[(-e-.16,-.84),(-e+.13,-.84),(-e+.17,-1.0),(-e+.12,-1.30),(-e-.12,-1.36),(-e-.18,-1.05)],.010,.05,GRA,.011)
def m_kn(M):
    # knee block in bare metal with a painted slab on it
    K=Fold([(.07,[(-.23,.12),(-.12,.315),(.12,.315),(.23,.12)]),(-.12,[(-.268,.15),(-.15,.395),(.15,.395),(.268,.15)]),(-.44,[(-.235,.12),(-.12,.325),(.12,.325),(.235,.12)])],hard=(1,2),r=.25)
    sl(M,K,[(.45,-.02),(.9,.01),(2.1,.01),(2.55,-.02),(2.7,-.20),(2.4,-.35),(1.9,-.42),(1.1,-.42),(.6,-.35),(.3,-.20)],.010,.07,STL,.012,core=.03)
    sl(M,K,[(.95,-.03),(2.05,-.03),(2.2,-.17),(1.85,-.36),(1.15,-.36),(.8,-.17)],.034,.03,PNT,.012)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.17,.235) for y,z in ((-.36,.18),(-.36,.27),(-.22,.34),(-.05,.34),(.03,.26),(.03,.18))],GUN,.014)
    # shin: a wide slab with a hard fold on each side, a second slab down the middle, metal guard under it; inner covers
    T=Fold([(-.40,[(-.362,.03),(-.355,.205),(-.19,.330),(.19,.330),(.355,.205),(.362,.03)]),(-.80,[(-.390,.03),(-.384,.225),(-.205,.362),(.205,.362),(.384,.225),(.390,.03)]),(-1.20,[(-.386,.03),(-.380,.225),(-.20,.360),(.20,.360),(.380,.225),(.386,.03)]),(-1.52,[(-.348,.03),(-.340,.20),(-.18,.326),(.18,.326),(.340,.20),(.348,.03)])],hard=(2,3),r=.25)
    sl(M,T,[(1.05,-1.05),(3.95,-1.05),(3.95,-1.26),(3.5,-1.375),(1.5,-1.375),(1.05,-1.26)],.008,.05,GRA,.010)
    sl(M,T,[(1.45,-.50),(3.25,-.50),(3.5,-.62),(3.5,-1.02),(3.35,-1.16),(3.0,-1.22),(2.0,-1.22),(1.4,-1.16),(.9,-.95),(.9,-.62)],.034,.042,PNT,.013,core=.05)
    sl(M,T,[(1.9,-.47),(3.1,-.47),(3.35,-.60),(3.2,-.96),(2.85,-1.12),(2.15,-1.12),(1.8,-.96),(1.65,-.60)],.058,.035,PNT,.013)
    A=around([(-.40,.365,.325),(-.80,.392,.352),(-1.20,.388,.350),(-1.52,.35,.318)],5.);e=A.ref/2
    pn(M,A,[(-e-.17,-.52),(-e+.13,-.52),(-e+.19,-.66),(-e+.18,-1.02),(-e+.10,-1.12),(-e-.14,-1.12),(-e-.19,-.90)],-.008,.05,PNT,.012)
    pn(M,A,[(-e-.14,-1.16),(-e+.10,-1.16),(-e+.15,-1.25),(-e+.09,-1.38),(-e-.10,-1.38),(-e-.16,-1.28)],-.010,.05,GRA,.010)
def m_ft(M):
    # sole in two stepped layers with a bevelled nose, a toe cap in one piece with a metal instep, side guards, heel block
    M.hull([(s*x,y,z) for s in (1,-1) for y,g_ in ((-.09,0),(-.012,.012)) for x,z in ((.30-g_,.90-g_),(.385-g_,.74-g_),(.40-g_,.30),(.37-g_,-.40),(.31-g_,-.62+g_))],GUN,.012)
    M.hull([(s*x,y,z) for s in (1,-1) for y,g_ in ((-.02,0),(.05,.02)) for x,z in ((.26-g_,.84-g_),(.35-g_,.70-g_),(.365-g_,.30),(.335-g_,-.38),(.28-g_,-.58+g_))],GRA,.012)
    H=mono((.28,.265),(.46,.245),(.66,.165),(.82,.085),(.90,.02));W=mono((.28,.345),(.50,.395),(.70,.385),(.90,.29))
    def f(S_,T):
        a=W(T);h=H(T)+.075;t=np.clip(S_/.48,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.55*a,-.075+np.abs(np.cos(t))**.33*h,T],-1)
    S=Skin(f,(-.48,.48),(.28,.90),(0,-.1,.5))
    pn(M,S,[(-.44,.51),(-.24,.47),(.24,.47),(.44,.51),(.455,.64),(.37,.80),(.22,.875),(-.22,.875),(-.37,.80),(-.455,.62)],.018,.06,PNT,.013)
    pn(M,S,[(-.15,.495),(.15,.495),(.19,.60),(.13,.76),(-.13,.76),(-.19,.60)],.034,.025,GRA,.010)
    for s in (1,-1):
        def sd(X,Y,s=s):return np.stack([s*(.372-.10*np.maximum(0,Y-.06)+.012*np.cos(X*3)),Y,X],-1)
        Z=Skin(sd,(-.42,.36),(.0,.24),(0,.05,0));Z.ref=0;pn(M,Z,[(-.36,.035),(.30,.035),(.25,.105),(.08,.135),(-.17,.135),(-.33,.105)],.012,.044,PNT,.010)
    H2=mono((-.62,.03),(-.54,.10),(-.40,.155),(-.34,.165))
    def g(S_,T):
        a=.27+.03*(T+.62)/.28;h=H2(T)+.045;t=np.clip(S_/.36,-1,1)*pi/2;return np.stack([np.sign(np.sin(t))*np.abs(np.sin(t))**.6*a,-.045+np.abs(np.cos(t))**.35*h,T],-1)
    Z=Skin(g,(-.36,.36),(-.62,-.34),(0,-.1,-.45));pn(M,Z,[(-.30,-.37),(.30,-.37),(.32,-.50),(.17,-.595),(-.17,-.595),(-.32,-.50)],.014,.04,PNT,.011)
def m_hand(M):c_hand(M)
def planar(o,a,b,r=.6):
    # flat skin through o, spanned by the unit directions a and b; its outside is a x b
    o,a,b=(np.array(q,float) for q in (o,a,b));a=nrm(a);b=nrm(b-a*(a@b));n=np.cross(a,b);return Skin(lambda S_,T:o+S_[...,None]*a+T[...,None]*b,(-r,r),(-r,r),tuple(o-n),n=(40,40))
BACK_U=line((.38,-.457),(.50,-.442),(.65,-.420),(.75,-.412),(.85,-.403),(.90,-.392),(.96,-.371))   # Chugo's back: how far back the roof panel lies (y, z), upper and lower plate
BACK_L=line((-.06,-.344),(.10,-.362),(.15,-.366),(.25,-.389),(.30,-.392),(.37,-.390))   # (lower half folded in to the waist: c_back in tools/car2-blender/panel_form.py)
def c_back(M):
    # armour on the roof panel that makes the back: a dark spine of stacked links in the middle, a broad folded shoulder plate with a vent each side of it, a tapering plate below
    sk=lambda f,y0,y1:Skin(lambda S_,T:np.stack([S_,T,f(T)+.36*np.maximum(0,np.abs(S_)-.45)],-1),(-.56,.56),(y0,y1),(0,(y0+y1)/2,0))
    U=sk(BACK_U,.385,.965);L=sk(BACK_L,-.06,.372)
    for s in (1,-1):
        g=(lambda P:P) if s>0 else mx
        pn(M,U,g([(.098,.940),(.455,.940),(.512,.870),(.512,.655),(.405,.462),(.150,.462),(.098,.520)]),.012,.030,GUN,.005)
        pn(M,U,g([(.110,.928),(.448,.928),(.498,.864),(.498,.660),(.396,.476),(.156,.476),(.110,.526)]),.032,.026,PNT,.009,vents=[(sg.Polygon(g([(.170,.618),(.372,.618),(.404,.590),(.352,.508),(.170,.508)])),4,0)])
        pn(M,L,g([(.098,.340),(.362,.340),(.378,.262),(.322,.075),(.232,-.005),(.098,-.036)]),.010,.028,GUN,.005)
        pn(M,L,g([(.110,.328),(.352,.328),(.364,.262),(.312,.083),(.226,.007),(.110,-.022)]),.030,.026,PNT,.009)
    # spine
    for f,y0,y1,n,w in ((BACK_U,.42,.955,6,.066),(BACK_L,-.03,.352,4,.060)):
        S=U if n==6 else L;pn(M,S,[(-.088,y0),(-.088,y1),(.088,y1),(.088,y0)],.004,.030,DRK,.004);h=(y1-y0)/n
        for i in range(n):
            a=y0+h*i+.007;b=y0+h*(i+1)-.007;q=lambda x,y,d:(x,y,float(f(np.array(y)))-d);k=1-.05*(n-1-i)*(n==4)
            M.hull([q(s*x*k,y,d) for s in (1,-1) for x,y,d in ((w,a+.010,.0),(w,b,.0),(w,a+.018,.022),(w,b,.018),(w*.58,a,.046),(w*.58,b-.016,.038),(w*.58,a,0))],GRA if i%2 else GUN,.006)
        for s in (1,-1):M.tube([(s*.078,y,float(f(np.array(y)))-.012) for y in np.linspace(y0+.01,y1-.01,5)],.0085,RUB,8,2)
def c_warm(M):
    # arm that carries a front wheel on the back: mount plate with two lugs, a boxed swing arm in the body's colour round a dark core, a damper under it, hub carrier set on the wheel
    A=V(.330,.815,-.545);H=V(.528,.920,-.757);d=nrm(H-A);w=nrm(np.cross(d,V(0,1,0)));u=np.cross(w,d);l=np.linalg.norm(H-A)
    U=Skin(lambda S_,T:np.stack([S_,T,BACK_U(T)+.36*np.maximum(0,np.abs(S_)-.45)],-1),(-.56,.56),(.5,.96),(0,.7,0))
    pn(M,U,[(.205,.905),(.420,.905),(.462,.862),(.462,.715),(.420,.672),(.240,.672),(.205,.710)],.052,.030,GRA,.008)
    pn(M,U,[(.228,.885),(.412,.885),(.442,.855),(.442,.724),(.410,.692),(.250,.692),(.228,.716)],.068,.030,GUN,.007)
    for x in (.262,.398):M.hull([(x+p*.019,y,z) for p in (1,-1) for y,z in ((.875,-.42),(.725,-.42),(.875,-.465),(.735,-.475),(.862,-.545),(.835,-.592),(.795,-.592),(.765,-.548))],GRA,.008)
    M.turn((.222,A[1],A[2]),(.438,A[1],A[2]),[(0,.030,STL),(.012,.034,STL),(.022,.034,GUN),(.022,.024,STL),(.194,.024,STL),(.194,.034,GUN),(.204,.034,STL),(.216,.030,STL)],20,.004)
    # arm: local axes d (along), u (up), w (sideways)
    p=lambda a,b,c:tuple(A+d*a+u*b+w*c)
    M.turn((.286,A[1],A[2]),(.374,A[1],A[2]),[(0,.050,GUN),(.088,.050,GUN)],20,.006)
    M.hull([p(a,b*s,c*q) for s in (1,-1) for q in (1,-1) for a,b,c in ((.0,.034,.030),(.06,.040,.036),(l-.02,.054,.046))],GUN,.006)
    for s in (1,-1):   # top and bottom cover
        M.hull([p(a,s*b,c*q) for q in (1,-1) for a,b,c in ((.055,.036,.034),(.055,.050,.024),(.085,.062,.030),(l-.075,.078,.040),(l-.055,.066,.044),(l-.055,.046,.050))],GUN,.004)
        t=planar(p((l+.01)/2,s*.0665,0),d*s,-w,.3);tl=.078/l   # its painted face
        P=sg.Polygon([(s*x-(0),y) for x,y in ((-.105,-.030),(-.085,-.036),(l/2-.075,-.046),(l/2-.060,-.036),(l/2-.060,.036),(l/2-.075,.046),(-.085,.036),(-.105,.030))])
        solid(M,planar(p(l/2,s*.074,0),d+u*s*.075,-w*s,.3),P if s>0 else sa.scale(P,-1,1,origin=(0,0)),.010,.018,PNT,.006)
    for s in (1,-1):   # side covers
        P=sg.Polygon([(-.080,-.022),(-.055,-.032),(l/2-.085,-.041),(l/2-.060,-.024),(l/2-.060,.024),(l/2-.085,.041),(-.055,.032),(-.080,.022)])
        solid(M,planar(p(l/2,0,s*.044),d,u*s,.3) if s>0 else planar(p(l/2,0,s*.044),d,-u,.3),P,.010,.018,PNT,.006)
    # hub carrier: six-sided block across the wheel's axis, painted cover on the inside, turned flange on the wheel
    hx=lambda r,x,k=0:[(x,H[1]+r*math.sin(math.radians(a)),H[2]+r*math.cos(math.radians(a))) for a in range(0,360,60)]
    M.hull(hx(.094,.478)+hx(.112,.498)+hx(.112,.548)+hx(.100,.562),GUN,.006)
    solid(M,planar((.478,H[1],H[2]),(0,0,1),(0,1,0),.3) ,sg.Polygon([(.084*math.cos(math.radians(a)),.084*math.sin(math.radians(a))) for a in range(0,360,60)]),.012,.020,PNT,.007)
    M.turn((.455,H[1],H[2]),(.470,H[1],H[2]),[(0,.036,STL),(.006,.040,STL),(.015,.040,GRA)],18,.003)
    M.turn((.560,H[1],H[2]),(.6425,H[1],H[2]),[(0,.088,GUN),(.026,.088,GUN),(.026,.112,GRA),(.050,.112,GRA),(.050,.074,DRK),(.066,.074,DRK),(.066,.098,STL),(.0825,.098,STL)],24,.005)
    # damper from the foot of the mount plate to the carrier, hose over the arm
    a=V(.430,.712,-.505);b=V(.512,.838,-.712);M.hull([(.430+x,y,z) for x in (.018,-.018) for y,z in ((.735,-.44),(.690,-.44),(.735,-.505),(.712,-.527),(.690,-.505))],GRA,.006)
    M.ram(b,a,.024,GUN,.55,seg=16);M.hull([tuple(b+V(x,y,z)) for x in (.018,-.018) for y in (-.018,.045) for z in (-.022,.018)],GRA,.006)
    M.tube([(.300,.880,-.450),(.300,.912,-.500),(.372,.940,-.580),(.450,.985,-.680),(.505,.995,-.735),(.522,.985,-.752)],.0115,RUB,10,5)
def g_yoke(M):
    # rim of the neck well in the plane of the bonnet (y = 0 its surface beside the opening, z = 0 above the shoulders' axis); every unit has it at its own height and pitch
    yoke(M,[(.215,-.225,.006),(.282,-.155,.006),(.282,.125,.006),(.165,.245,.000),(0,.258,-.002)],.092,.026,.205,DRK)
    # breast plate that closes the bonnet in front of the well, a second layer on it
    B=[(.0,.268),(.170,.255),(.318,.150),(.318,.440),(.0,.448)];F=Skin(lambda S_,T:np.stack([S_,-.010*np.maximum(0,np.abs(S_)-.17)/.14,T],-1),(-.35,.35),(.10,.50),(0,-1,.3))
    full=lambda P:sg.Polygon([(x,z) for x,z in P]+[(-x,z) for x,z in P[::-1] if x>0])
    pn(M,F,full(B),-.004,.023,PNT,.008)
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.06,.215) for y,z in ((-.022,.262),(-.022,.385),(-.095,.262),(-.205,.244),(-.205,.262),(-.060,.385))],GUN,.008)
def g_back(M):
    # slim armour on the back of the mass-production units, one design for all: a spine of links, one folded plate each side of it and a tapering one below.
    # Modelled on a flat back (z = -.60); GBACK in src/08d-grunt-bot.js lays it onto each unit's own rear window and roof
    F=planar((0,0,-.60),(-1,0,0),(0,1,0),.6)
    for s in (1,-1):
        g=(lambda P:P) if s<0 else mx   # (the skin's first axis runs to the robot's left)
        U=[(.088,.385),(.432,.385),(.482,.332),(.462,.225),(.418,.158),(.088,.082)];D=[(.088,.058),(.398,.130),(.356,.020),(.278,-.108),(.176,-.190),(.088,-.214)]
        for P,v in ((U,[(sg.Polygon(g([(.150,.318),(.362,.318),(.388,.288),(.350,.206),(.150,.160)])),4,0)]),(D,())):
            q=sg.Polygon(g(P));pn(M,F,q,.010,.030,GUN,.005);pn(M,F,q.buffer(-.012,join_style='mitre'),.026,.022,PNT,.008,vents=v)
            for h,*_ in v:pn(M,F,h.buffer(.008,join_style='mitre'),.0125,.012,DRK,.002)   # dark floor of the vent
    # (the back folds once, at y = .07 beside the spine: no piece runs across the fold)
    pn(M,F,[(-.074,.388),(.074,.388),(.074,.0701),(-.074,.0701)],.004,.030,DRK,.003);pn(M,F,[(-.074,.0699),(.074,.0699),(.074,-.186),(.045,-.226),(-.045,-.226),(-.074,-.186)],.004,.030,DRK,.003)
    for i in range(8):
        y0,h=(-.226,.074) if i<4 else (.07-.0795*4,.0795);a=y0+h*i+.006;b=y0+h*(i+1)-.006;w=.056*(.74+.26*min(1,i/3))
        M.hull([(s*x,y,-.60-d) for s in (1,-1) for x,y,d in ((w,a+.009,-.008),(w,b,-.008),(w,a+.015,.016),(w,b,.013),(w*.56,a,.034),(w*.56,b-.013,.027),(w*.56,a,-.008))],GRA if i%2 else GUN,.005)
def g_axle(M):
    # arm that carries a back wheel: six-sided clamp on the chest, boxed arm with painted covers, turned hub flange on the wheel
    a=V(math.cos(.7),0,-math.sin(.7));u=V(0,1,0);w=np.cross(a,u);c=V(1.0,.5,-.72);p=lambda t,b,q:tuple(c+a*t+u*b+w*q)
    hx=lambda t,r:[p(t,r*math.sin(math.radians(k)),r*math.cos(math.radians(k))) for k in range(0,360,60)]
    M.hull(hx(-.56,.108)+hx(-.545,.120)+hx(-.455,.120)+hx(-.44,.108),GUN,.006);M.hull(hx(-.45,.092)+hx(-.415,.084),GRA,.005)
    M.hull([p(t,b*i,q*j) for i in (1,-1) for j in (1,-1) for t,b,q in ((-.44,.052,.044),(-.20,.066,.054))],GUN,.006)
    for i in (1,-1):   # painted covers above and below, dark ones on the sides
        M.hull([p(t,i*b,q*j) for j in (1,-1) for t,b,q in ((-.405,.040,.036),(-.405,.056,.028),(-.375,.068,.034),(-.245,.080,.044),(-.225,.072,.048),(-.225,.050,.048))],PNT,.005)
        M.hull([p(t,b*j,i*q) for j in (1,-1) for t,b,q in ((-.400,.026,.040),(-.385,.030,.054),(-.245,.040,.064),(-.225,.036,.050))],GRA,.004)
    f=lambda t:p(t,0,0);M.turn(f(-.225),f(-.105),[(0,.078,GUN),(.012,.092,GUN),(.034,.092,GRA),(.036,.082,DRK),(.050,.082,DRK),(.052,.130,GUN),(.062,.140,GUN),(.082,.140,GRA),(.084,.120,STL),(.12,.120,STL)],24,.004)
# ------------------------------------------------ Slabshot's drum shield: each drum half opens in guard (src/08d2-drum-open.js moves the pieces) ------------------------------------------------
# frame of the drum half: z along the drum's axis (mouth at -z), x away from the robot, y to the outer side; the side pieces are mirrored in y for the inner side
def _drum():
    # outer profile of the drum in tools/mixer-blender/build_mixer.py: same knots, same smoothing
    K=[(-1.94,.5),(-1.8,.52),(-1.3,.75),(-.8,.97),(.8,.97),(1.075,.85),(1.35,.72),(1.47,.7)];z=[-1.94,-1.9,-1.86]+[-1.82+k*.06 for k in range(55) if -1.82+k*.06<1.45]+[1.47];r=list(np.interp(z,*zip(*K)))
    for _ in range(5):r=[r[0]]+[(r[i-1]+2*r[i]+r[i+1])/4 for i in range(1,len(r)-1)]+[r[-1]]
    return np.array(z),np.minimum(r,.97)
DZ,DR=_drum();drz=lambda z:np.interp(z,DZ,DR);DA=lambda deg:.97*math.radians(deg);HGE=(.724,.526)   # HGE: hinge line of the side plates (also in 08d2-drum-open.js)
def dskin(f,a=89.8,z0=-1.99,z1=1.49,smooth=True):
    K=Skin(lambda S_,T:np.stack([f(T)*np.cos(S_/.97),f(T)*np.sin(S_/.97),T],-1),(-DA(a),DA(a)),(z0,z1),(0,0,0),n=(360,500))
    if smooth:K.crease=[]   # the drum stays round; the frame inside it is folded like the other mechanics
    return K
def dpol(a,r,z):a=math.radians(a);return (r*math.cos(a),r*math.sin(a),z)
def dplate(M,K,P):
    # one piece of the drum's shell: paint outside, dark liner inside
    P=poly(P);pn(M,K,P,0,.020,PNT,.006,gs=.075)
    solid(M,K,P.buffer(-.010,join_style='mitre'),-.018,.018,GUN,.002,gs=.11,back=True)
def dband(M,K,a0,a1,z0,z1,h,t,pal,e=.003):solid(M,K,sg.box(DA(a0),z0,DA(a1),z1),h,t,pal,e,gs=.075,back=True)
def dsleeve(M,a,R,z0,z1):
    # guide of a slide rod on the inside of an end piece
    lo,hi=sorted((z0,z1));M.turn(dpol(a,R,z0),dpol(a,R,z1),[(0,.026,GRA),(.004,.034,GRA),(.035,.034,GRA),(.04,.029,GUN),(abs(z1-z0),.029,GUN)],14,.003)
    M.hull([dpol(a+d,r,z) for d in (-2.,2.) for r,z in ((R+.01,lo+.03),(R+.01,hi-.03),(drz(lo+.03)-.026,lo+.03),(drz(hi-.03)-.026,hi-.03))],GUN,.003)
def m_dc(M):
    # front plate of the barrel, pushed out on two rams
    K=dskin(drz);a=DA(31.4);dplate(M,K,[(-a+.07,.79),(a-.07,.79),(a,.70),(a,-.70),(a-.07,-.79),(-a+.07,-.79),(-a,-.70),(-a,.70)])
    dband(M,K,-31.1,31.1,-.60,-.50,.035,.040,GUN);dband(M,K,-30.9,30.9,-.585,-.515,.042,.012,GRA)
    for z in (-.782,.757):dband(M,K,-27,27,z,z+.025,.008,.012,DRK,.002)
    for z in (.43,-.43):
        M.turn((.935,0,z),(.70,0,z),[(0,.085,GUN),(.026,.085,GUN),(.030,.050,GRA),(.050,.050,GRA),(.052,.036,CHR),(.21,.036,CHR)],20,.003)
    for z in (-.08,.0,.08):dband(M,K,-25,25,z-.018,z+.018,-.034,.026,GRA,.003)
def m_dw(M):
    # side plate of the barrel, hinged beside the front plate
    K=dskin(drz);a,b=DA(34.7),DA(89.2);dplate(M,K,[(a,-.79),(b-.10,-.79),(b,-.66),(b,.66),(b-.10,.79),(a,.79)])
    dband(M,K,34.9,88.8,-.60,-.50,.035,.040,GUN);dband(M,K,35.1,88.6,-.585,-.515,.042,.012,GRA)
    for z in (-.782,.757):dband(M,K,34.9,83,z,z+.025,.008,.012,DRK,.002)
    for z in (.32,-.32):dband(M,K,43,86,z-.035,z+.035,-.034,.036,GUN,.004)
    dband(M,K,81.5,86,-.60,.60,-.034,.030,GRA,.004)
    for z in (.425,0,-.425):
        M.cyl((*HGE,z-.12),(*HGE,z+.12),.030,STL,16,.004,(.12,.88))
        M.hull([(HGE[0]+x,HGE[1]+y,z+q) for q in (-.09,.09) for x,y in ((-.012,-.016),(.012,.016))]+[dpol(t,r,z+q) for q in (-.09,.09) for t,r in ((39,.938),(46,.938),(46,.915))],GUN,.004)
    M.turn(dpol(62,.79,-.46),dpol(62,.79,-1.075),[(0,.028,GRA),(.004,.038,GRA),(.05,.038,GRA),(.054,.033,GUN),(.28,.033,GUN),(.284,.038,GRA),(.32,.038,GRA),(.322,.020,CHR),(.615,.020,CHR)],14,.003)
    M.hull([dpol(t,r,z) for t in (59.5,64.5) for z in (-.70,-.52) for r in (.80,.940)],GUN,.004)
def m_dt(M):
    # upper end of the drum in one piece, slides up on four rods
    K=dskin(drz);b=DA(89.2);dplate(M,K,sg.box(-b,.81,b,1.462));dband(M,K,-89,89,1.065,1.085,.007,.012,DRK,.002)
    for a in (-46,-20,20,46):dsleeve(M,a,.79,.83,1.0)
    hc=lambda r0,r1,z0,z1:[dpol(a,r,z) for a in np.linspace(-88,88,17) for r,z in ((r0,z0),(r1,z1))]+[(.012,0,z0),(.012,0,z1)]
    M.hull(hc(.655,.655,1.425,1.462),DRK,.003);M.hull(hc(.405,.395,1.552,1.560),GUN,.002)
def m_dh(M):
    # painted cap on the upper end
    K=dskin(lambda z:np.interp(z,[1.463,1.52,1.5575],[.70,.66,.40]),z0=1.463,z1=1.5575);solid(M,K,sg.box(-DA(89.2),1.4635,DA(89.2),1.557),0,.036,PNT,.004,gs=.075,back=True)
def dneck(M,K,a0,a1):
    dband(M,K,a0,a1,-1.98,-1.90,.045,.060,GUN,.004);dband(M,K,a0,a1,-1.31,-1.29,.007,.012,DRK,.002)
def m_db(M):
    # lower end, front petal: carries the dark floor of the mouth with the mixing blades; slides down on two rods
    K=dskin(drz);a=DA(32.2);dplate(M,K,[(-a+.07,-.81),(a-.07,-.81),(a,-.90),(a,-1.97),(-a,-1.97),(-a,-.90)]);dneck(M,K,-31.9,31.9)
    for q in (-20,20):dsleeve(M,q,.785,-.83,-1.02)
    M.hull([dpol(t,r,z) for t in np.linspace(-88,88,15) for r,z in ((.50,-1.635),(.50,-1.605))]+[(.012,0,-1.635),(.012,0,-1.605)],DRK,.003)
    M.hull([dpol(t,r,z) for t in (-16,16) for r,z in ((.44,-1.61),(.44,-1.57),(.585,-1.57),(.575,-1.61))],GUN,.004)
    for q in (-48,0,48):M.hull([dpol(q+d,r,z) for d,z in ((-4,-1.63),(9,-1.80)) for r in (.10,.40)]+[dpol(q+d+4,r,z) for d,z in ((-4,-1.63),(9,-1.80)) for r in (.10,.40)],GUN,.003)
def m_dp(M):
    # lower end, side petal: turns with the side plate, slides down on its rod
    K=dskin(drz);a,b=DA(34.7),DA(89.2);dplate(M,K,[(a,-1.97),(b,-1.97),(b,-.94),(b-.10,-.81),(a,-.81)]);dneck(M,K,34.9,88.8);dsleeve(M,62,.79,-.83,-1.02)
def m_dk(M):
    # frame inside the drum: folded ribs, a spine that the shield arm holds, vented covers, turned-down collars under the ends, slide rods and hinges
    K=dskin(lambda z:.862+0*z,52,-.76,.76,False);w=DA(50)
    for z in (.64,.21,-.21,-.64):solid(M,K,sg.box(-w,z-.045,w,z+.045),0,.085,GUN,.006,gs=.12,back=True)
    for q in (22,-22):solid(M,K,sg.box(DA(q)-.034,-.72,DA(q)+.034,.72),-.016,.055,GRA,.005,gs=.12,back=True)
    for z0,z1 in ((.262,.588),(-.158,.158),(-.588,-.262)):
        c=sg.box(-DA(18.5),z0,DA(18.5),z1);pn(M,K,c,-.030,.022,GUN,.004)
        for q in (1,-1):
            x0,x1=sorted((q*DA(26),q*DA(49)));pn(M,K,sg.box(x0,z0,x1,z1),-.024,.026,PNT if z1>0 else GRA,.005,vents=[(sg.box(x0+.05,z0+.05,x1-.05,z1-.05),4,0)]);solid(M,K,sg.box(x0+.01,z0+.01,x1-.01,z1-.01),-.045,.014,DRK,.002,back=True)
        solid(M,K,c.buffer(-.01),-.048,.012,DRK,.002,back=True)
    M.hull([(x,y,z) for y in (-.10,.10) for x,z in ((.655,-.80),(.655,.86),(.80,-.80),(.80,.86))],GUN,.012)
    M.hull([(x,y,z) for y in (-.075,.075) for x,z in ((.655,-.78),(.79,-.78),(.60,-1.24),(.695,-1.24))],GRA,.010)
    M.hull([(x,y,z) for y in (-.10,.10) for x,z in ((.655,.80),(.79,.80),(.70,1.10),(.655,1.29),(.50,1.29),(.50,1.00))],GUN,.012)
    for y in (-.115,.115):M.hull([(x,y+q,z) for q in (-.02,.02) for x,z in ((.67,-.60),(.76,-.60),(.67,.60),(.76,.60))],GRA,.006)
    for z in (.43,-.43):M.turn((.78,0,z),(.852,0,z),[(0,.075,GRA),(.045,.075,GRA),(.048,.060,STL),(.072,.060,STL)],20,.003)
    for f,z0,z1 in ((1,.70,1.17),(-1,-1.22,-.70)):
        C_=dskin(lambda z:np.minimum(.735,drz(z)-.092),78,-1.24,1.20,False);g=DA(76)
        v=[(sg.box(DA(q)-.085,z0+.09,DA(q)+.085,z1-.13) if f>0 else sg.box(DA(q)-.085,z0+.13,DA(q)+.085,z1-.09),5,0) for q in (-64,-33,0,33,64)]
        pn(M,C_,sg.box(-g,z0,g,z1),0,.030,GRA,.006,vents=v,gs=.09);solid(M,C_,sg.box(-g+.01,z0+.01,g-.01,z1-.01),-.022,.016,DRK,.002,gs=.12,back=True)
    for a in (-46,-20,20,46):
        for s,R in ((1,.79),(-1,.785)):
            if s<0 and abs(a)>40:continue
            M.turn(dpol(a,R,s*.56),dpol(a,R,s*1.06),[(0,.030,GRA),(.004,.038,GRA),(.03,.038,GRA),(.034,.034,GUN),(.18,.034,GUN),(.184,.038,GRA),(.215,.038,GRA),(.217,.020,CHR),(.46 if s>0 else .51,.020,CHR)],14,.003)
    for y in (1,-1):
        for z in (.64,.21,-.21,-.64):M.cyl((HGE[0],y*HGE[1],z-.055),(HGE[0],y*HGE[1],z+.055),.030,GUN,16,.004)
# ---- heads: build_heads.py ----
import build_heads as _H
globals().update({k:v for k,v in vars(_H).items() if k in ('c_head','g_head','m_head')})
import build_blades as _B
globals().update({k:v for k,v in vars(_B).items() if k in ('c_bb','c_br')})
import build_cannon as _K
import build_traps as _T
globals().update({k:v for k,v in vars(_T).items() if k in ('c_trap','g_trap')})
globals().update({k:v for k,v in vars(_K).items() if k in ('g_gb','g_gr')})
import build_chugo_cannon as _R
globals().update({k:v for k,v in vars(_R).items() if k in ('c_gb','c_gr','c_gs','c_gf')})
import build_shell as _S
globals().update({k:v for k,v in vars(_S).items() if k in ('m_rb','m_r0','m_r1','m_r2','m_sp0','m_sp1','m_hg')})
G={{'c':'ac_','g':'ag_','m':'am_'}[k[0]]+k[2:]:v for k,v in list(globals().items()) if k[:2] in('c_','g_','m_') and callable(v)}
def main():
    os.makedirs(os.path.join(D,'out'),exist_ok=True);occ={}
    for n in sys.argv[1:] or G:
        r={}
        for q,fine in (('f',True),('l',False)):
            M=Mech(n,fine);G[n](M);mech=os.path.join(D,'out',{'c':'c','g':'s','m':'m'}[n[1]]+n[2:]+'.npz');O=[]
            if os.path.exists(mech):z=np.load(mech);O=[z['fP'][z['fI']]]
            M.done(occ=O,rays=32 if fine else 20)
            for k,v in zip('PNCAIE',M.out+(M.edge,)):r[q+k]=v
        np.savez(os.path.join(D,'out',n+'.npz'),**r);print(n,'tris',len(r['fI']),'verts',len(r['fP']),'light',len(r['lI']),'cut',M.cut,'box',r['fP'].min(0).round(2),r['fP'].max(0).round(2),flush=True)
if __name__=='__main__':main()
