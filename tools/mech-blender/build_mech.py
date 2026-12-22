# Inner mechanics of all robots, bone-local game coordinates (x, y up, z forward), right limbs (mirrored in the game).
#  s_* : Chugo and the five mass-production units (one skeleton); m_* : Slabshot
#  python3 build_mech.py [group ...]   ->  out/<group>.npz (full and light version)
import os,sys;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from mech_kit import *
pi=math.pi
def lerp(a,b,t):return a+(b-a)*t
# ---------- face styles on a limb ----------
def seat(M,L,f,yt,yb,k,u=.8,d=0.):
    # armour is bolted on here: solid pads up to the envelope, split by two service gaps
    H=yt-yb;q=[(0,.31),(.335,.66),(.685,1)]
    for a,b in q:
        y1=yt-H*a;y0=yt-H*b;c=.03*k;hw=L.half(f,y0);M.plate(L,f,[(-u,y0+c),(-u+c/hw,y0),(u-c/hw,y0),(u,y0+c),(u,y1-c),(u-c/hw,y1),(-u+c/hw,y1),(-u,y1-c)],-.11*k,d,GRA,.008*k)
        M.bolts(L,f,[(s*(u-.13),y) for s in (1,-1) for y in (y0+.05*k,y1-.05*k)],d,.012*k)
def rams(M,L,f,yt,yb,k,hoses=True,flip=False,sp=.44):
    # two hydraulic rams between yokes, a spine of stacked links between them, hoses down the edges
    yk=.085*k;c=.025*k;ax=V(0,0,1) if f[1]=='x' else V(1,0,0)
    for y0,y1 in ((yt-yk,yt),(yb,yb+yk)):
        hw=L.half(f,y0);M.plate(L,f,[(-.8,y0),(.8,y0),(.8,y1-c),(.8-c/hw,y1),(-.8+c/hw,y1),(-.8,y1-c)],-.12*k,-.004*k,GRA,.008*k)
        M.bolts(L,f,[(s*q,(y0+y1)/2) for s in (1,-1) for q in (.68,.2)],-.004*k,.011*k)
    r=.036*k;a=yb+yk+r*.75;b=yt-yk-r*.75
    for s in (1,-1):
        p=L.pt(f,s*sp,a,-.044*k);q=L.pt(f,s*sp,b,-.044*k)
        if flip:p,q=q,p
        M.hyd(p,q,r,ax,GUN,.56)
        # clevis pads the eyes sit in
        for y,e in ((yb+yk,1),(yt-yk,-1)):
            hw=L.half(f,y);w=.05*k/hw;y2=y+e*r*1.5;M.plate(L,f,[(s*sp-w,min(y,y2)),(s*sp+w,min(y,y2)),(s*sp+w,max(y,y2)),(s*sp-w,max(y,y2))],-.12*k,-.044*k-r*.45,DRK,0)
    n=max(3,int((yt-yb-2*yk)/(.095*k)));h=(yt-yb-2*yk)/n
    for i in range(n):
        y0=yb+yk+h*i+h*.09;y1=y0+h*.82;hw=L.half(f,y0);w=.055*k/hw;v=w*.62
        M.plate(L,f,[(-v,y0),(v,y0),(w,y0+h*.3),(w,y1-h*.12),(v,y1),(-v,y1),(-w,y1-h*.12),(-w,y0+h*.3)],-.12*k,-(.016 if i%2 else .03)*k,STL if i%2 else GUN,.006*k)
        M.bolts(L,f,[(0,(y0+y1)/2)],-(.016 if i%2 else .03)*k,.011*k,CHR if i%2 else STL)
    if hoses:
        for s in (1,-1):
            ys=[yb+yk*.8,lerp(yb,yt,.3),lerp(yb,yt,.62),yt-yk*.8];M.hose([L.pt(f,s*(.77 if j in (1,2) else .7),y,-(.05 if j in (0,3) else .019)*k) for j,y in enumerate(ys)],.0125*k,RUB if s>0 else BRS)
def shingles(M,L,f,yt,yb,k,n=3,vent=True,sgn=1,d=0.):
    # overlapping armour leaves over a ribbed bed, a louvred vent and a cable run beside them
    H=yt-yb;h=H/n
    for i in range(n):
        y1=yt-h*i;y0=y1-h*1.16 if i<n-1 else yb;y0=max(y0,yb);hw=L.half(f,y0);a=.055*k/hw;c=.05*k;dd=d-(.004+.014*(n-1-i))*k
        l,r=(-.78,.52) if sgn>0 else (-.52,.78)
        if i==1 and vent:
            M.vent(L,f,l+.02,r-.02,y0+.05*k,y1-.012*k,-.10*k,dd,max(3,int((y1-y0)/(.05*k))),GRA);continue
        P=[(l,y0+c),(l+a,y0),((l+r)/2-a*.9,y0),((l+r)/2-a*.4,y0+c*.5),((l+r)/2+a*.4,y0+c*.5),((l+r)/2+a*.9,y0),(r-a,y0),(r,y0+c),(r,y1-c*.4),(r-a*.5,y1),(l+a*.5,y1),(l,y1-c*.4)]
        M.plate(L,f,P,-.11*k,dd,GUN if i%2 else GRA,.009*k)
        # raised inner leaf and bolts
        if y1-y0>.13*k:
            m=(l+r)/2;w=(r-l)*.26;M.plate(L,f,[(m-w,y0+c*1.4),(m+w,y0+c*1.4),(m+w*.7,y1-c*.9),(m-w*.7,y1-c*.9)],dd-.004*k,min(d,dd+.009*k),STL if i==0 else GUN,.005*k)
        M.bolts(L,f,[(l+a*1.1,y0+c*1.25),(r-a*1.1,y0+c*1.25),(l+a*.9,y1-c*.7),(r-a*.9,y1-c*.7)],dd,.0115*k)
    e=.66*sgn;ys=[yb+.01*k,lerp(yb,yt,.35),lerp(yb,yt,.7),yt-.01*k]
    M.hose([L.pt(f,e,y,-(.055 if j in (0,3) else .028)*k) for j,y in enumerate(ys)],.015*k,RUB)
    M.hose([L.pt(f,e+.115*sgn,y,-(.06 if j in (0,3) else .04)*k) for j,y in enumerate(ys)],.0095*k,BRS)
def truss(M,L,f,yt,yb,k,gear=True,sgn=1):
    # open lattice: rails and diagonals over the core, a ram along one rail, a gear pair where they cross
    H=yt-yb;hw=L.half(f,(yt+yb)/2);w=.05*k/hw;n=max(2,round(H/(.24*k)));h=H/n
    for s in (1,-1):M.plate(L,f,[(s*.76-w,yb),(s*.76+w*.6,yb),(s*.76+w*.6,yt),(s*.76-w,yt)],-.11*k,-.006*k,GRA,.007*k)
    for i in range(n+1):
        y=min(max(yb+h*i,yb+.022*k),yt-.022*k);M.plate(L,f,[(-.76,y-.02*k),(.76,y-.02*k),(.76,y+.02*k),(-.76,y+.02*k)],-.11*k,-.012*k,GUN,.006*k)
        M.bolts(L,f,[(s*.7,y) for s in (1,-1)],-.006*k,.0125*k)
    for i in range(n):
        y0=yb+h*i+.02*k;y1=y0+h-.04*k;s=1 if (i%2==0)==(sgn>0) else -1;t=w*.75
        M.plate(L,f,[(-s*.7-t*s,y0),(-s*.7+t*s,y0),(s*.7+t*s,y1),(s*.7-t*s,y1)],-.11*k,-.024*k,STL,.006*k)
        if gear:
            c=L.pt(f,s*.36,lerp(y0,y1,.27),-.052*k);R=min(.062*k,h*.2);M.gear(c,L.out(f),R,.026*k,12,GUN if i%2 else BRS);M.disc(c+L.out(f)*.018*k,L.out(f),R*.5,.02*k,STL,10,ch=.004*k)
            c2=L.pt(f,-s*.36,lerp(y0,y1,.73),-.056*k);M.gear(c2,L.out(f),R*.7,.022*k,9,STL);M.bolt(c2+L.out(f)*.014*k,L.out(f),.014*k,.008*k,CHR)
def core(M,L,yt,yb,k,ins=.098,rings=()):
    M.loft(L,sorted({yb,*[r[1] for r in L.R if yb<r[1]<yt and False],*[r[0] for r in L.R if yb<r[0]<yt],yt}),ins*k,DRK,.05*k)
    for y in rings:M.loft(L,[y-.024*k,y+.024*k],.026*k,GRA,.05*k)
def cap(M,L,y0,y1,k,ins=.0):
    # end collar: a stepped ring round the limb with bolts on its flats
    c=.05*k;M.loft(L,[y0,y1],ins+.012*k,GRA,c);M.loft(L,[lerp(y0,y1,.3),lerp(y0,y1,.7)],ins+.002*k,EDG,c)
    for f in ('+x','-x','+z','-z'):M.bolts(L,f,[(u,(y0+y1)/2) for u in (-.5,0,.5)],-ins-.002*k,.012*k)
def pivot(M,cy,cz,r,w,k,teeth=16,outer=None):
    # joint across x: geared drum between friction discs, spring washers, caps with a bolt circle; w = half width, outer = half width with the caps
    o=outer or w*1.2
    M.lathe((-w,cy,cz),(w,cy,cz),[(0,r*.8,DRK),(2*w,r*.8,DRK)],18)
    M.gear((0,cy,cz),(1,0,0),r,w*.5,teeth,GUN,.13)
    for s in (1,-1):
        for q,rr,p in ((.36,.9,STL),(.5,.97,GRA),(.64,.9,BRS),(.78,.97,GRA)):M.disc((s*w*q,cy,cz),(1,0,0),r*rr,w*.09,p,20,ch=.005*k)
        M.disc((s*(w*.93),cy,cz),(1,0,0),r*.99,w*.14,GUN,20)
        a=(s*w,cy,cz);b=(s*o,cy,cz);E=o-w;M.lathe(a,b,[(0,r*.82,GRA),(E*.35,r*.82,EDG),(E*.5,r*.74,GUN),(E*.62,r*.5,STL),(E*.8,r*.5,EDG),(E*.9,r*.42,DRK),(E*.9001,r*.26,CHR),(E,r*.22,CHR)],18)
        for i in range(6):
            q=i*pi/3+.3;M.bolt((s*(w+E*.5),cy+r*.63*math.cos(q),cz+r*.63*math.sin(q)),(s,0,0),r*.085,E*.12)
def fork(M,s,x0,x1,cy,cz,R,yb,zh,k,pal=GRA):
    # side plate round a pivot: octagonal head, waisted shank, inner step, bolts
    def P(R,zh,yb):
        a=[(cz+R*math.sin(q),cy+R*math.cos(q)) for q in [math.radians(v) for v in (-112,-67.5,-22.5,22.5,67.5,112)]];sg=1 if yb<cy else -1
        if sg<0:a=[(z,2*cy-y) for z,y in a]
        return a+[(cz+zh*.86,cy-sg*R*.95),(cz+zh,yb+sg*.03*k),(cz+zh*.8,yb),(cz-zh*.8,yb),(cz-zh,yb+sg*.03*k),(cz-zh*.86,cy-sg*R*.95)]
    B=Limb([(-9,0.0001,2,0),(9,0.0001,2,0)])
    f='+x' if s>0 else '-x'
    M.plate(B,f,P(R,zh,yb),x0,x1,pal,.008*k)
    if abs(yb-cy)>R*1.3:M.bolts(B,f,[(cz+q*zh*.55,lerp(yb,cy,.16)) for q in (1,-1)],x1,.013*k)
# ---------- shared skeleton (Chugo, g1-g5) ----------
def s_hips(M):
    # bearing collar on the pelvis belt: the waist drum turns inside it (belt top at .2)
    M.L=Limb([(.17,.9,.5,0),(.206,.9,.5,0),(.244,.82,.46,0),(.25,.80,.445,0)])
    M.loft(M.L,[.175,.206,.244,.25],0,GUN,.09)
    for i in range(14):
        a=2*pi*(i+.5)/14;x=.36*math.cos(a);z=.20*math.sin(a);M.bolt((x,.25,z),(0,1,0),.013,.006)
def s_waist(M):
    L=Limb([(-.012,.80,.445,0),(.03,.78,.45,0),(.44,.86,.46,0)])
    # turntable: drum sunk into the pelvis collar, base plate closed onto it
    M.lathe((0,-.085,0),(0,.05,0),[(0,.2,STL),(.01,.215,DRK),(.135,.215,DRK)],24)
    M.loft(L,[-.011,.012,.03],0,GRA,.085);M.loft(L,[.03,.05],.03,STL,.08)
    for s in (1,-1):M.box(*sorted((s*.36,s*.43)),-.008,.05,-.15,.15,GUN,.006)     # feet the side armour stands on
    M.loft(L,[.04,.2,.44],.085,DRK,.06);M.loft(L,[.405,.45],.02,GRA,.06)
    # front: three rows of belly plates over tendons, on a column of links
    for i,(y0,y1,w,w2) in enumerate(((.052,.158,.25,.275),(.172,.278,.285,.305),(.292,.398,.315,.33))):
        for s in (1,-1):
            hw=L.half('+z',y0);U=lambda x:s*x/hw
            M.plate(L,'+z',[(U(.052),y0+.018),(U(.075),y0),(U(w-.05),y0+.004),(U(w),y0+.045),(U(w2),y1-.012),(U(w2-.03),y1),(U(.052),y1-.02)],-.085,.012+.006*i,GRA if i!=1 else GUN,.01)
            M.plate(L,'+z',[(U(.09),y0+.03),(U(w-.075),y0+.03),(U(w2-.09),y1-.035),(U(.09),y1-.045)],.005,.024+.006*i,STL if i==1 else GUN,.006)
            M.bolts(L,'+z',[(U(w-.035),y0+.06),(U(.07),y1-.04)],.012+.006*i,.01)
    for i in range(6):
        y=.05+i*.0585;w=.038 if i%2 else .03;hw=L.half('+z',y);M.plate(L,'+z',[(-w/hw,y),(w/hw,y),(w*1.2/hw,y+.03),(w*.7/hw,y+.052),(-w*.7/hw,y+.052),(-w*1.2/hw,y+.03)],-.085,.02 if i%2 else .03,STL if i%2 else GUN,.006)
    # corners: long rams with a hose looped round each
    for s in (1,-1):
        M.hyd((s*.325,.07,.155),(s*.345,.40,.155),.03,(0,0,1),GUN,.58)
        M.hose([(s*.30,.05,.12),(s*.285,.18,.185),(s*.305,.3,.175),(s*.33,.41,.11)],.011,BRS)
        M.hyd((s*.345,.40,-.155),(s*.325,.07,-.155),.03,(0,0,1),GUN,.58)
    # back: lumbar vertebrae with side processes between two muscle cables
    for i in range(5):
        y=.052+i*.071;hw=L.half('-z',y);p=lambda x:x/hw
        M.plate(L,'-z',[(p(-.05),y),(p(.05),y),(p(.075),y+.02),(p(.065),y+.055),(p(-.065),y+.055),(p(-.075),y+.02)],-.085,.03,GRA,.008);M.plate(L,'-z',[(p(-.024),y+.008),(p(.024),y+.008),(p(.018),y+.047),(p(-.018),y+.047)],.02,.05,STL,.006)
        for s in (1,-1):
            M.plate(L,'-z',[(p(s*.085),y+.012),(p(s*.2),y+.0),(p(s*.215),y+.03),(p(s*.09),y+.047)],-.085,.006,GUN,.006);M.bolts(L,'-z',[(p(s*.185),y+.017)],.006,.0105)
    for s in (1,-1):
        for x,r,c in ((.245,.016,RUB),(.28,.012,BRS)):M.hose([L.pt('-z',s*x/.38,.05,-.04),L.pt('-z',s*(x+.005)/.39,.16,-.012),L.pt('-z',s*(x+.012)/.4,.3,-.012),L.pt('-z',s*(x+.02)/.42,.41,-.045)],r,c)
def s_chest(M):
    L=Limb([(-.08,.84,.48,0),(.26,1.24,.56,0)])
    M.loft(L,[-.08,-.045],.01,GRA,.06);M.loft(L,[-.05,.26],.06,DRK,.06);M.loft(L,[.225,.26],.004,GRA,.06)
    # ribs: slanted blades wrapping the front corners, sternum links and rams between them
    for s in (1,-1):
        for i in range(4):
            y=-.035+i*.064;hw=L.half('+z',y);a=.15;b=hw-.02
            M.plate(L,'+z',[(s*a/hw,y+.004),(s*b/hw,y+.022),(s*b/hw,y+.052),(s*(a+.02)/hw,y+.044)],-.07,.0+.006*(i%2),GRA if i%2 else GUN,.008);M.bolts(L,'+z',[(s*(b-.05)/hw,y+.034)],.004,.011)
            M.plate(L,'+x' if s>0 else '-x',[(-.75,y+.03),(.8,y+.022),(.8,y+.052),(-.75,y+.058)],-.07,-.004,GRA if i%2 else GUN,.007)
            M.plate(L,'-z',[(s*.12/hw,y+.012),(s*(hw-.06)/hw,y+.018),(s*(hw-.06)/hw,y+.05),(s*.12/hw,y+.05)],-.07,-.004,GRA if i%2 else GUN,.007)
        M.hyd(L.pt('+z',s*.1/.45,-.04,-.012),L.pt('+z',s*.115/.58,.215,-.012),.024,(1,0,0),GUN,.55)
        M.hose([(s*.36,-.07,.17),(s*.41,.0,.262),(s*.47,.1,.285),(s*.52,.235,.24)],.012,RUB)
    for i in range(4):
        y=-.05+i*.068;hw=L.half('+z',y);w=.052-.004*i;M.plate(L,'+z',[(-w*.6/hw,y),(w*.6/hw,y),(w/hw,y+.025),(w*.8/hw,y+.06),(-w*.8/hw,y+.06),(-w/hw,y+.025)],-.07,.028,STL if i%2 else GUN,.008);M.plate(L,'-z',[(-.08/hw,y),(.08/hw,y),(.1/hw,y+.03),(.07/hw,y+.06),(-.07/hw,y+.06),(-.1/hw,y+.03)],-.07,.012,STL if i%2 else GUN,.008)
    # V emblem on the sternum
    M.hull([(-.11,.21,.27),(.11,.21,.27),(.06,.07,.27),(-.06,.07,.27),(-.1,.2,.316),(.1,.2,.316),(.055,.085,.311),(-.055,.085,.311),(0,.06,.3)],CHR)
    # back: exhaust block with louvres and two turbines
    B=Limb([(.34,.7,.66,0),(.78,.7,.66,0)]);M.box(-.35,.35,.34,.78,-.345,-.29,GRA,.012)
    M.vent(B,'-z',-.5,.5,.37,.75,.005,.038,7,GUN);
    for s in (1,-1):
        M.lathe((s*.265,.56,-.33),(s*.265,.56,-.372),[(0,.075,GUN),(.03,.075,EDG),(.036,.068,STL),(.042,.062,STL)],18);M.gear((s*.265,.56,-.368),(0,0,1),.055,.012,10,DRK,.5);M.bolt((s*.265,.56,-.374),(0,0,-1),.018,.006,CHR)
        for y in (.41,.71):M.bolt((s*.31,y,-.345),(0,0,-1),.016,.009)
    # shoulder bearings: stepped races round the axle
    for s in (1,-1):
        M.lathe((s*.73,.72,0),(s*.99,.72,0),[(0,.17,DRK),(.025,.17,GRA),(.07,.17,EDG),(.078,.155,GUN),(.09,.155,STL),(.1,.128,DRK),(.115,.128,BRS),(.13,.11,CHR),(.25,.1,EDG),(.26,.09,CHR)],22)
        for i in range(8):
            a=i*pi/4+.2;M.bolt((s*.808,.72+.141*math.cos(a),.141*math.sin(a)),(s,0,0),.012,.007)
def s_sh(M):
    B=Limb([(-.3,.4,.5,0),(.1,.44,.54,0)]);M.M=np.eye(4);M.M[0,3]=.02
    M.loft(B,[-.3,.1],.02,GRA,.05);M.loft(B,[-.285,-.255],.0,EDG,.05)
    for f in ('+z','-z','-x'):
        M.plate(B,f,[(-.7,-.22),(.7,-.22),(.74,-.05),(.5,.07),(-.5,.07),(-.74,-.05)],-.03,-.002,GUN,.009);M.bolts(B,f,[(-.55,-.17),(.55,-.17),(-.42,.03),(.42,.03)],-.002,.012)
    M.M=np.eye(4)
    M.lathe((0,0,-.225),(0,0,.225),[(0,.1,GUN),(.02,.118,GUN),(.05,.118,DRK),(.4,.118,GUN),(.43,.118,EDG),(.45,.1,GUN)],20)
    for z in (-.25,.25):M.disc((0,0,z*.93),(0,0,1),.055,.05,STL,12)
    # upper arm: biceps rams in front, triceps ram behind, banded side plates
    L=Limb([(-.66,.28,.3,0),(-.16,.3,.32,0)]);k=.62
    core(M,L,-.27,-.66,k,.105);cap(M,L,-.655,-.605,k);
    rams(M,L,'+z',-.285,-.61,k,False);rams(M,L,'-z',-.285,-.61,k,False,True)
    for f,g in (('+x',1),('-x',-1)):
        M.plate(L,f,[(-.7,-.6),(.7,-.6),(.76,-.55),(.6,-.42),(.76,-.33),(.7,-.285),(-.7,-.285),(-.76,-.33),(-.6,-.42),(-.76,-.55)],-.07,-.012,GRA,.008)
        M.plate(L,f,[(-.36,-.56),(.36,-.56),(.24,-.34),(-.24,-.34)],-.02,-.001,GUN,.007);M.bolts(L,f,[(-.55,-.57),(.55,-.57),(.55,-.32),(-.55,-.32)],-.012,.011);M.bolts(L,f,[(0,-.5),(0,-.4)],-.001,.012,CHR)
def s_el(M):
    pivot(M,.04,0,.125,.148,1,16,.2);
    for s in (1,-1):fork(M,s,.158,.196,.04,0,.1,-.17,.1,1)
    L=Limb([(-.78,.44,.42,0),(-.68,.5,.48,0),(-.18,.5,.48,0),(-.06,.42,.4,0)])
    core(M,L,-.075,-.79,1,.095);cap(M,L,-.785,-.735,1);cap(M,L,-.115,-.07,1,.012)
    seat(M,L,'+x',-.13,-.72,1);seat(M,L,'+z',-.13,-.72,1);shingles(M,L,'-x',-.13,-.72,1,3,True,-1);seat(M,L,'-z',-.13,-.72,1,.62)
    for s in (1,-1):M.hose([L.pt('-z',s*.74,-.12,-.05),L.pt('-z',s*.76,-.3,-.022),L.pt('-z',s*.76,-.55,-.022),L.pt('-z',s*.74,-.73,-.05)],.015,RUB if s>0 else BRS)
    M.lathe((0,-.79,0),(0,-.805,0),[(0,.165,DRK),(.015,.15,STL)],20)
def s_th(M):
    H=Limb([(-.12,.5,.54,0),(.05,.43,.46,0),(.14,.3,.34,0)])
    M.loft(H,[-.13,-.06,.0,.06,.14],.016,GRA,.06);M.loft(H,[-.035,-.005],.0,EDG,.055)
    for f in ('+x','-x','+z','-z'):
        M.plate(H,f,[(-.6,-.1),(.6,-.1),(.68,-.06),(.5,.045),(-.5,.045),(-.68,-.06)],-.03,-.007,GUN,.006);M.bolts(H,f,[(-.45,-.075),(.45,-.075)],-.007,.013)
    L=Limb([(-1.2,.36,.4,0),(-1.1,.42,.46,0),(-.5,.5,.54,0),(-.06,.5,.54,0)])
    core(M,L,-.1,-1.2,1,.1);cap(M,L,-1.19,-1.125,1);cap(M,L,-.175,-.12,1,.004)
    seat(M,L,'+z',-.185,-1.115,1);seat(M,L,'+x',-.185,-.55,1)
    # outer side below the hip armour: vent and leaves
    shingles(M,L,'+x',-.565,-1.115,1,3,True,1)
    truss(M,L,'-x',-.185,-1.115,1);rams(M,L,'-z',-.185,-1.115,1,True,True)
def s_knee(M):
    pivot(M,0,0,.152,.2,1,18,.24)
    for s in (1,-1):fork(M,s,.203,.246,0,0,.13,-.23,.19,1)
    for s in (1,-1):M.hose([(s*.12,.1,-.13),(s*.125,.02,-.175),(s*.12,-.1,-.17),(s*.11,-.2,-.12)],.014,RUB if s>0 else BRS)
def s_kn(M):
    s_knee(M);s_shin(M)
def s_shin(M):
    L=Limb([(-1.35,.44,.46,0),(-.95,.56,.6,-.04),(-.5,.6,.68,-.06),(-.12,.48,.5,0)])
    core(M,L,-.125,-1.35,1,.105);cap(M,L,-1.345,-1.275,1);cap(M,L,-.19,-.13,1,.006)
    seat(M,L,'+z',-.2,-1.265,1);seat(M,L,'+x',-.2,-1.265,1);truss(M,L,'-x',-.2,-.62,1,True);shingles(M,L,'-x',-.635,-1.265,1,3,True,-1)
    # calf: three overlapping leaves over the muscle rams, achilles ram and hoses below
    for i,(y1,y0,w,d) in enumerate(((-.21,-.46,.2,.0),(-.40,-.68,.235,.022),(-.62,-.90,.215,.036))):
        hw=L.half('-z',y0);p=lambda x:x/hw
        M.plate(L,'-z',[(p(-w*.62),y0+.03),(p(-.035),y0),(p(.035),y0),(p(w*.62),y0+.03),(p(w),y0+.12),(p(w*.93),y1-.03),(p(w*.7),y1),(p(-w*.7),y1),(p(-w*.93),y1-.03),(p(-w),y0+.12)],-.11,d,GRA if i%2==0 else GUN,.011)
        M.plate(L,'-z',[(p(-.045),y0+.05),(p(.045),y0+.05),(p(.07),y1-.05),(p(-.07),y1-.05)],d-.01,d+.014,STL if i==1 else GUN,.007)
        M.bolts(L,'-z',[(p(s*w*.72),y) for s in (1,-1) for y in (y0+.12,y1-.05)],d,.014)
    M.hyd(L.pt('-z',0,-1.225,-.04),L.pt('-z',0,-.86,-.045),.04,(1,0,0),GUN,.5)
    for s in (1,-1):
        M.hyd(L.pt('-z',s*.5,-1.235,-.05),L.pt('-z',s*.52,-.83,-.05),.026,(1,0,0),GUN,.5)
        M.hose([L.pt('-z',s*.76,-.2,-.06),L.pt('-z',s*.8,-.5,-.03),L.pt('-z',s*.8,-.9,-.03),L.pt('-z',s*.74,-1.27,-.05)],.015,RUB if s>0 else BRS)
    M.plate(L,'-z',[(-.8,-1.275),(.8,-1.275),(.7,-1.215),(-.7,-1.215)],-.11,-.01,GRA,.008)
def s_ft(M):
    pivot(M,.04,0,.102,.17,1,14,.212)
    for s in (1,-1):fork(M,s,.178,.218,.04,0,.09,-.07,.13,1)
    # sole: treaded pads in a steel edge
    S=lambda x0,x1,z0,z1,y0,y1,p,c=.01:M.box(x0,x1,y0,y1,z0,z1,p,c)
    S(-.285,.285,-.49,.64,-.118,-.052,DRK)
    for i in range(7):
        z=-.48+i*.163;S(-.29,-.015,z,z+.145,-.13,-.1,RUB,.012);S(.015,.29,z,z+.145,-.13,-.1,RUB,.012)
    for s in (1,-1):S(*sorted((s*.28,s*.322)),-.43,.6,-.112,-.066,STL,.01)
    # instep: stacked wedges over two toe rams, ankle block with side rams
    M.hull([(x,y,z) for x in (-.24,.24) for y,z in ((-.06,-.42),(-.06,.34),(.03,.34),(.1,.1),(.1,-.2),(.02,-.42))],DRK)
    M.hull([(x*w,y,z) for x in (-1,1) for w,y,z in ((.25,-.06,-.44),(.25,-.06,-.2),(.24,.09,-.21),(.2,.095,-.3),(.22,.03,-.44))],GRA)
    for i,(z0,z1,yb,yt,w) in enumerate(((-.17,.02,.0,.165,.17),(.03,.17,-.01,.13,.2),(.18,.35,-.03,.085,.235))):
        P=[]
        for x in (-w,w):
            a=.025 if x<0 else -.025;P+=[(x,-.05,z0),(x,-.05,z1),(x,yt-.045,z1),(x,yt-.03,z0),(x+a,yt-.012,z1-.008),(x+a,yt,z0+.012)]
        M.hull(P,GRA if i%2==0 else GUN);
        for s in (1,-1):M.bolt((s*(w-.045),yt-.018,(z0+z1)/2),(0,1,-.0),.013,.012)
    for s in (1,-1):
        M.hyd((s*.262,-.03,.3),(s*.262,.035,-.05),.024,(1,0,0),GUN,.5)
        M.box(*sorted((s*.235,s*.275)),-.06,.0,.28,.345,GRA,.008)
        # ankle guard with its inset
        G=Limb([(-9,0.0001,2,0),(9,0.0001,2,0)]);f='+x' if s>0 else '-x'
        M.plate(G,f,[(-.17,-.04),(-.08,-.055),(.08,-.055),(.13,-.02),(.08,.15),(-.12,.16)],.238,.292,GRA,.01);M.plate(G,f,[(-.12,-.01),(.07,-.01),(.04,.115),(-.09,.12)],.285,.306,GUN,.008);M.bolts(G,f,[(-.095,.012),(.045,.012),(-.025,.095)],.306,.012)
        M.hose([(s*.2,-.03,-.38),(s*.262,.03,-.33),(s*.255,.1,-.22),(s*.2,.12,-.14)],.013,RUB if s>0 else BRS)
def s_collar(M):
    # socket the neck rises from: bolted ring segments with a V notch in front
    pts=[(.095,.14),(.2,.1),(.255,.0),(.262,-.12),(.2,-.22),(.09,-.245)]
    for s in (1,-1):
        for i in range(5):
            a=V(s*pts[i][0],0,pts[i][1]);b=V(s*pts[i+1][0],0,pts[i+1][1]);c=V(0,0,-.04);g=(b-a)*.04;a=a+g;b=b-g;ia=c+(a-c)*.62;ib=c+(b-c)*.62;top=.118 if i else .1
            ta=c+(a-c)*.74;tb=c+(b-c)*.74;M.hull([p+V(0,y,0) for p,y in ((a,-.04),(b,-.04),(ia,-.04),(ib,-.04),(a,.05),(b,.05),(ta,top),(tb,top),(ia,top),(ib,top))],GRA if i%2 else GUN)
            m=(a+b)/2;n=nrm(m-c);M.bolt(m+V(0,.02,0),n,.014,.009);M.bolt((ta+tb+ia+ib)/4+V(0,top,0),(0,1,0),.01,.006)
    M.lathe((0,-.04,-.04),(0,.1,-.04),[(0,.152,DRK),(.14,.152,STL)],20,cap=False)
def s_neck(M):
    M.lathe((0,-.12,-.04),(0,.32,-.04),[(0,.07,DRK),(.44,.07,DRK)],14)
    for i in range(6):
        y=.035+i*.043;r=.122-.004*i;M.lathe((0,y,-.04),(0,y+.034,-.04),[(0,r-.02,GUN),(.008,r,GRA if i%2 else GUN),(.02,r,EDG),(.026,r-.012,STL),(.034,r-.02,STL)],14)
    for i,(yt,w) in enumerate(((.14,.1),(.195,.09),(.25,.08))):
        yb=yt-.075;zf=.085+.006*i;P=[(w,yt,zf-.012),(w*.55,yt-.035,zf+.006),(0,yb,zf+.022),(w,yt,zf-.036),(0,yb,zf-.004),(w*.55,yt-.035,zf-.022),(0,yt-.01,zf-.03),(0,yt-.01,zf+.004)];M.hull(P+[(-x,y,z) for x,y,z in P],STL if i%2 else GRA)
    for s in (1,-1):
        M.hyd((s*.145,.03,-.05),(s*.112,.29,-.05),.02,(0,0,1),GUN,.5)
        M.hose([(s*.09,.0,-.135),(s*.115,.1,-.15),(s*.1,.2,-.145),(s*.07,.3,-.11)],.012,RUB);M.hose([(s*.055,.0,-.15),(s*.07,.1,-.165),(s*.065,.2,-.16),(s*.045,.3,-.13)],.009,BRS)
# ---------- hands: same joint chains as before (the game swaps an open and a closed set) ----------
def mat(T=(0,0,0),R=None):
    A=np.eye(4);A[:3,3]=T
    if R is not None:A[:3,:3]=R
    return A
def phalanx(M,J,L,w,d,tip):
    # x: curl direction (palm side -x), z: finger width; knuckle barrel with pins, side links, a small ram under an armoured back
    M.M=J;t=w/2;h=d/2
    M.lathe((0,0,-h*1.04),(0,0,h*1.04),[(0,.022,STL),(.006,.03,GUN),(d*.3,.03,EDG),(d*.33,.024,DRK),(d*.7,.024,EDG),(d*.73,.03,GUN),(d*1.04-.006,.03,STL),(d*1.04,.022,STL)],10)
    e=.86 if tip else 1
    M.hull([(x*a,y,z*a) for a,y in ((1,-.018),(e,-L+(.03 if tip else .02))) for x in (-t*.72,t*.35) for z in (-h*.6,h*.6)],DRK)
    for s in (1,-1):M.box(-t*.45,t*.3,-L+.028,-.012,*sorted((s*h*.58,s*h*.94)),GRA,.005)
    b=[(t*.3,-.026,h*.72),(t*.95,-.036,h*.55),(t+.006,-.045,0),(t*.3,-L+.026,h*.72*e),(t*.9*e,-L+.034,h*.5*e),(t*.98*e,-L+.04,0)]
    M.hull(b+[(x,y,-z) for x,y,z in b],GRA)
    if tip:M.hull([(x,y,z) for x,y,z in ((-t*.7,-L+.04,h*.6),(t*.75,-L+.04,h*.6),(-t*.5,-L+.004,h*.42),(t*.2,-L,h*.4))]+[(x,y,-z) for x,y,z in ((-t*.7,-L+.04,h*.6),(t*.75,-L+.04,h*.6),(-t*.5,-L+.004,h*.42),(t*.2,-L,h*.4))],STL)
    else:M.box(-t*.9,-t*.6,-L+.035,-.03,-h*.45,h*.45,RUB,.004)
def fingers(M,fist):
    FZ=[.16,.053,-.053,-.16];FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]]
    def chain(base,rx,ang,lens,w,d):
        A=mat(base)@mat(R=rot('X',rx))
        for i,a in enumerate(ang):
            J=A@mat(R=rot('Z',-a));k=1-.07*i;phalanx(M,J,lens[i],w*k,d*k,i==len(ang)-1);A=J@mat((0,-lens[i],0))
    for f,z in enumerate(FZ):
        d=.08 if f==3 else .092
        if fist:chain((-.01,-.3,z),0,[1.45,1.6,1.2],FL[f],.085,d)
        else:chain((-.01,-.3,z),-z*.25,[.14+.07*f,.22+.06*f,.18+.05*f],FL[f],.085,d)
    if fist:chain((-.17,-.33,.22),1.5,[.12,.1],[.1,.085],.085,.085)
    else:chain((-.07,-.17,.18),-.05,[.12,.12],[.17,.09],.09,.09)
    M.M=np.eye(4)
def s_ho(M):fingers(M,False)
def s_hf(M):fingers(M,True)
def s_hb(M):
    zm=lambda P:P+[(x,y,-z) for x,y,z in P]
    M.hull(zm([(-.06,-.07,.185),(-.06,-.29,.2),(-.045,-.31,.195),(.06,-.31,.195),(.066,-.29,.2),(.066,-.07,.185),(.05,-.04,.16),(-.05,-.04,.16)]),DRK)
    # metacarpals: four links from the wrist to the knuckles, palm pads between them, tendons on the edges
    for z in (.16,.053,-.053,-.16):
        q=z*.62;M.hull([(x,y,a+s*w) for y,a,w in ((-.055,q,.028),(-.285,z,.036)) for s in (1,-1) for x in (-.076,.05)],GRA)
        M.hull([(-.074,-.12,q+.0+s*.02) for s in (1,-1)]+[(-.074,-.265,z+s*.028) for s in (1,-1)]+[(-.094,-.135,q+s*.013) for s in (1,-1)]+[(-.094,-.25,z+s*.02) for s in (1,-1)],RUB)
        M.box(.04,.112,-.316,-.264,z-.043,z+.043,STL,.008);M.box(.1,.127,-.308,-.272,z-.032,z+.032,GUN,.007);M.bolt((.127,-.29,z),(1,0,0),.012,.005,CHR)
    M.hull([(0,-.07,.13),(0,-.07,.215),(-.1,-.09,.13),(-.1,-.09,.205),(-.118,-.2,.13),(-.118,-.2,.23),(-.1,-.268,.13),(-.1,-.268,.215),(0,-.268,.13),(0,-.268,.236)],GRA)
    M.disc((-.07,-.17,.225),(0,0,1),.036,.03,STL,12)
    # wrist: geared drum across z in a yoke, twin rams up into the gauntlet
    M.lathe((0,-.01,-.15),(0,-.01,.15),[(0,.035,CHR),(.012,.05,STL),(.03,.062,GUN),(.05,.062,EDG),(.056,.045,DRK),(.12,.045,DRK),(.18,.045,DRK),(.244,.045,EDG),(.25,.062,GUN),(.27,.062,STL),(.288,.05,CHR),(.3,.035,CHR)],16)
    M.gear((0,-.01,0),(0,0,1),.06,.05,14,BRS)
    M.box(-.055,.055,.03,.13,-.09,.09,GRA,.012)
    for s in (1,-1):M.box(-.04,.04,-.03,.1,*sorted((s*.066,s*.092)),GUN,.007);M.rod((.045,-.05,s*.05),(.03,.12,s*.05),.013,CHR,8);M.rod((-.045,-.05,s*.05),(-.03,.12,s*.05),.013,CHR,8)
# ---------- Slabshot: same workshop, heavier build ----------
def m_hips(M):
    # crotch column behind the codpiece: leaves on the sides, rams at the back
    L=Limb([(-.36,.16,.4,.03),(-.2,.16,.56,.03),(.07,.16,.62,.03)]);M.loft(L,[-.35,-.2,.065],.03,DRK,.02);M.loft(L,[-.36,-.325],.0,GRA,.03);M.loft(L,[.03,.07],.0,GRA,.03)
    for f in ('+x','-x'):shingles(M,L,f,.02,-.315,.42,3,True,1 if f=='+x' else -1)
    B=Limb([(-.32,.16,.44,.03),(.07,.16,.62,.03)]);M.hyd((0,-.29,-.17),(0,.01,-.245),.034,(1,0,0),GUN,.55);M.hyd((0,-.29,.21),(0,.01,.3),.034,(1,0,0),GUN,.55)
    # hip housings: layered side plates between bolted rims
    for s in (1,-1):
        M.M=np.eye(4);M.M[0,3]=s*.655;S=Limb([(-.3,.09,.36,0),(-.2,.09,.44,0),(.2,.09,.44,0)]);M.loft(S,[-.29,-.2,.2],.016,DRK,.02);M.loft(S,[-.3,-.255],0,GRA,.02);M.loft(S,[.15,.2],0,GRA,.02)
        for f in ('+x','-x'):
            for u in (-1,1):M.plate(S,f,[(u*.93,-.24),(u*.93,.135),(u*.5,.135),(u*.34,.04),(u*.34,-.12),(u*.6,-.24)],-.03,-.003,GRA if u>0 else GUN,.007);M.bolts(S,f,[(u*.8,-.2),(u*.8,.1),(u*.48,-.05)],-.003,.012)
            M.plate(S,f,[(-.28,-.24),(.28,-.24),(.24,-.03),(-.24,-.03)],-.03,-.008,STL,.006);M.vent(S,f,-.26,.26,.0,.135,-.028,-.003,4,GUN)
    M.M=np.eye(4)
def m_waist(M):
    L=Limb([(-.12,.72,.54,-.01),(.31,.72,.54,-.01)]);k=1.05
    M.lathe((0,-.16,0),(0,.31,0),[(0,.27,DRK),(.47,.27,DRK)],24)
    for y,r,p in ((-.125,.315,GUN),(-.075,.31,STL),(.255,.335,GUN)):M.lathe((0,y-.0275,0),(0,y+.0275,0),[(0,r-.012,EDG),(.012,r,p),(.043,r,EDG),(.055,r-.012,p)],26)
    for i in range(3):
        y=-.012+i*.09;S=Limb([(y,.76,.56,-.01),(y+.062,.76,.56,-.01)]);M.loft(S,[y,y+.062],.0,GRA if i%2 else GUN,.1);M.loft(S,[y+.022,y+.04],-.004,EDG,.1)
        for a in range(10):
            q=2*pi*(a+.5)/10;M.bolt((.27*math.cos(q),y+.062,.2*math.sin(q)-.01),(0,1,0),.014,.006)
    for s in (1,-1):
        M.hyd((s*.33,-.09,-.19),(s*.33,.24,-.19),.036,(0,0,1),GUN,.55)
def m_sh(M):
    L=Limb([(-.72,.5,.56,0),(-.17,.5,.56,0)]);core(M,L,-.17,-.72,1,.1);cap(M,L,-.715,-.66,1);cap(M,L,-.235,-.175,1)
    for f in ('+z','-z'):seat(M,L,f,-.245,-.65,1)
    seat(M,L,'+x',-.245,-.65,1);rams(M,L,'-x',-.245,-.65,.9)
def m_limb(M,L,yt,yb,k,sty):
    core(M,L,yt,yb,k,.105);cap(M,L,yb+.005,yb+.075*k,k);cap(M,L,yt-.07*k,yt-.005,k);a=yt-.08*k;b=yb+.085*k
    for f,g in sty.items():
        if g=='seat':seat(M,L,f,a,b,k)
        elif g=='rams':rams(M,L,f,a,b,k)
        elif g=='leaf':shingles(M,L,f,a,b,k,3,True,1)
        else:truss(M,L,f,a,b,k)
def m_el(M):
    pivot(M,0,0,.17,.17,1,18,.203)
    m_limb(M,Limb([(-1.03,.5,.56,-.02),(-.9,.6,.62,-.01),(-.3,.6,.62,-.01),(-.14,.52,.5,-.02)]),-.145,-1.02,1.15,{'+z':'seat','-z':'rams','+x':'seat','-x':'leaf'})
def m_th(M):
    m_limb(M,Limb([(-1.45,.56,.6,0),(-.3,.56,.6,0),(-.16,.4,.56,0)]),-.17,-1.445,1.15,{'+z':'seat','-z':'rams','+x':'seat','-x':'truss'})
def m_kn(M):
    pivot(M,0,0,.18,.19,1.1,20,.223);m_shin(M)
def m_shin(M):
    m_limb(M,Limb([(-1.59,.68,.6,-.02),(-.4,.68,.6,-.02),(-.15,.56,.5,-.05)]),-.155,-1.585,1.2,{'+z':'seat','-z':'rams','+x':'seat','-x':'truss'})
G={k:v for k,v in list(globals().items()) if k[:2] in ('s_','m_') and callable(v) and k not in ('s_knee','s_shin','m_shin','m_limb')}
if __name__=='__main__':
    os.makedirs(os.path.join(D,'out'),exist_ok=True)
    for n in sys.argv[1:] or G:
        r={}
        for q,fine in (('f',True),('l',False)):
            M=Mech(n,fine);G[n](M);M.done(rays=40 if fine else 24)
            for k,v in zip('PNCAI',M.out):r[q+k]=v
        np.savez(os.path.join(D,'out',n+'.npz'),**r);print(n,'tris',len(r['fI']),'verts',len(r['fP']),'light',len(r['lI']),len(r['lP']),'box',r['fP'].min(0).round(2),r['fP'].max(0).round(2),flush=True)
