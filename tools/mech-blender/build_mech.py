# Inner mechanics of all robots, bone-local game coordinates (x, y up, z forward), right limbs (mirrored in the game).
#  c_* : Chugo   s_* : the five mass-production units (one set for all)   m_* : Slabshot
#  python3 build_mech.py [group ...]   ->  out/<group>.npz (full and light version)
# Chugo: slim, contoured shells over twin rams and cable bundles. Mass production: one big cylinder and cooling ribs per side.
# Slabshot: fat barrels, thick hoses and slabs. Everything runs along the limb; no lattices, no stacks of steps.
import os,sys;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from mech_kit import *
pi=math.pi
def lerp(a,b,t):return a+(b-a)*t
# ---------- limb: core, collars, faces ----------
def core(M,L,yt,yb,k,ins=.1):
    M.ring(L,[(yb,ins*k)]+[(r[0],ins*k) for r in L.R if yb+.01<r[0]<yt-.01]+[(yt,ins*k)],DRK,q=3)
def cap(M,L,y0,y1,k,ins=.0,up=True,pal=GRA):
    # end collar: a broad rounded band and a narrow darker one on its inner side
    h=y1-y0;a,b=(y0,y0+h*.72) if up else (y1-h*.72,y1);M.collar(L,a,b,ins+.006*k,pal,.022*k);a,b=(y0+h*.6,y1+.012*k) if up else (y0-.012*k,y1-h*.6);M.collar(L,a,b,ins+.034*k,GUN,.012*k)
def seat(M,L,f,yt,yb,k,u=.8,d=0.,pal=GRA):
    # armour stands on these pads: they reach the envelope, split by two service gaps
    H=yt-yb
    for i,(a,b) in enumerate([(0,.31),(.335,.66),(.685,1)]):
        y1=yt-H*a;y0=yt-H*b;g=M.shell(L,f,-u,u,y0,y1,d,pal if i!=1 else GUN,-.11*k,.035*k,.009*k)
        if y1-y0>.12*k:M.slot(L,f,-u*.6,y0+.04*k,y1-.04*k,.013*k,g);M.slot(L,f,u*.6,y0+.04*k,y1-.04*k,.013*k,g)
def cables(M,L,f,us,yt,yb,k,rs=(.0135,.0105,.0135),pals=(RUB,BRS,RUB),bow=.0,clamp=()):
    # cables side by side, from collar to collar
    for u,r,p in zip(us,rs,pals):
        r*=k;ys=[yb-.03*k,lerp(yb,yt,.12),lerp(yb,yt,.5),lerp(yb,yt,.88),yt+.03*k];M.tube([L.pt(f,u+bow*(0,.4,1,.4,0)[j],y,-r-(.034 if j in (0,4) else .004)*k) for j,y in enumerate(ys)],r,p,8,3)
    c=(min(us)+max(us))/2
    for t in clamp:
        y=lerp(yb,yt,t);w=(max(us)-min(us))/2+.075*k/L.half(f,y)*.45;M.shell(L,f,c+bow-w,c+bow+w,y-.02*k,y+.02*k,-.003,GRA,-.07*k,.012*k,.006*k,nu=3)
def rams(M,L,f,yt,yb,k,r=.05,sp=.45,up=1,frac=.6,body=GUN):
    r*=k
    for s in (1,-1):
        a=L.pt(f,s*sp,yb-.03*k,-r*1.03-.004*k);b=L.pt(f,s*sp,yt+.03*k,-r*1.03-.004*k)
        if up<0:a,b=b,a
        M.ram(a,b,r,body,frac)
def spine(M,L,f,yt,yb,k,w=.13,d=-.012,pal=GRA):
    g=M.shell(L,f,(-w*.8,-w),(w*.8,w),yb+.012*k,yt-.012*k,d*k,pal,-.11*k,.026*k,.008*k,.01*k,4,2);M.slot(L,f,0,lerp(yb,yt,.12),lerp(yb,yt,.88),.016*k,g)
def twin(M,L,f,yt,yb,k,sg=1,up=1,r=.05):
    # Chugo, back of a limb: two rams with a slender spine plate between them and cables round the corners
    rams(M,L,f,yt,yb,k,r,.46,up);spine(M,L,f,yt,yb,k)
    for s in (1,-1):cables(M,L,f,(s*.83,s*.97) if s*sg>0 else (s*.9,),yt,yb,k)
def muscle(M,L,f,yt,yb,k,sg=1,t=.42,side=True):
    # Chugo, open side of a limb: two long contoured shells that meet on one slanted seam, ribs along one edge, cables along the other
    ym=lerp(yb,yt,t);q=.05*k*sg;a,b=(-.62,.6) if sg>0 else (-.6,.62);v=.022*k
    # upper shell: a dark base and a raised cover with three grooves
    M.shell(L,f,(a*.86,a),(b*.8,b),ym+v,yt-.012*k,-.016*k,GUN,-.11*k,.05*k,.01*k,.026*k,6,2,(q,0))
    g=M.shell(L,f,(a*.62,a*.74),(b*.58,b*.74),ym+v+.035*k,yt-.045*k,-.003*k,GRA,-.045*k,.04*k,.01*k,.018*k,5,2,(q*.7,0))
    for u in (-.17,.0,.17):M.slot(L,f,(u*.8,u),lerp(ym,yt,.27+abs(u)*.35),lerp(ym,yt,.80-abs(u)*.35),.014*k,g)
    # lower shell, small cylinders across the seam
    M.shell(L,f,(a*.72,a*.86),(b*.86,b*.8),yb+.012*k,ym-v,-.018*k,GRA,-.11*k,.05*k,.01*k,.024*k,6,2,(0,q))
    g=M.shell(L,f,(a*.40,a*.46),(b*.46,b*.42),yb+.05*k,ym-v-.045*k,-.006*k,GUN,-.045*k,.035*k,.01*k,.012*k,4,2,(0,q*.6));M.slot(L,f,0,lerp(yb,ym,.3),lerp(yb,ym,.7),.02*k,g)
    for i in range(5):
        u=a*.72+(b-a)*.72*i/4;y=ym+q*.5*(i/2-1);M.cyl(L.pt(f,u,y-.06*k,-.045*k),L.pt(f,u,y+.06*k,-.045*k),.023*k,STL if i%2 else GUN,8,.004*k)
    if side:
        for u in (.78,.92):M.rib(L,f,-u*sg,yb+.012*k,yt-.012*k,.028*k,-.014*k,GUN)
        cables(M,L,f,(.76*sg,.9*sg),yt,yb,k,clamp=(.5,))
def mono(M,L,f,yt,yb,k,sg=1,up=1,r=.082):
    # mass production, back of a limb: one big cylinder with a strap, cooling ribs on both sides
    r*=k;d=-r*1.05-.002*k;a=L.pt(f,0,yb-.03*k,d);b=L.pt(f,0,yt+.03*k,d)
    if up<0:a,b=b,a
    M.ram(a,b,r,GUN,.64,seg=16);n=nrm(b-a);l=np.linalg.norm(b-a);m=a+n*l*.68;M.cyl(m-n*.032*k,m+n*.032*k,r*1.04,GRA,16,.01*k)
    h=L.half(f,(yt+yb)/2);u0=(r+.03*k)/h;n=3
    for s in (1,-1):
        for i in range(n):M.rib(L,f,s*lerp(u0,.96,i/(n-1)),yb+.012*k,yt-.012*k,(.97-u0)*h/n*.82,-.012*k,GRA if i==1 else GUN)
def panel(M,L,f,yt,yb,k,sg=1):
    # mass production, open side: one long cover with a ribbed window, a slim cylinder along each edge
    g=M.shell(L,f,-.6,.6,yb+.012*k,yt-.012*k,-.010*k,GRA,-.11*k,.05*k,.01*k,.012*k,6,2);H=yt-yb
    M.shell(L,f,-.38,.38,yb+H*.2,yt-H*.2,-.0085*k,DRK,-.03*k,.035*k,.003*k,.006*k,4,1)
    for i in range(4):M.rib(L,f,-.27+.18*i,yb+H*.225,yt-H*.225,.026*k,-.004*k,GUN,.012*k)
    for s in (1,-1):
        r=.03*k;M.cyl(L.pt(f,s*.83,yb-.03*k,-r-.006*k),L.pt(f,s*.83,yt+.03*k,-r-.006*k),r,GUN,10,grooves=(.3,.7))
def heavy(M,L,f,yt,yb,k,sg=1):
    # Slabshot, open side: a thick slab with a deep window beside one fat hose
    H=yt-yb;a,b=(-.32,.92) if sg>0 else (-.92,.32);c=(a+b)/2
    g=M.shell(L,f,a,b,yb+.014*k,yt-.014*k,-.009*k,GRA,-.11*k,.06*k,.016*k,.01*k,6,2)
    for y0,y1 in ((.1,.46),(.54,.9)):
        M.shell(L,f,c-.36,c+.36,yb+H*y0,yb+H*y1,-.0075*k,DRK,-.03*k,.04*k,.003*k,.004*k,4,1);M.shell(L,f,c-.2,c+.2,yb+H*(y0+.05),yb+H*(y1-.05),-.004*k,GUN,-.03*k,.03*k,.008*k,.004*k,3,1)
    r=.062*k;e=-.63*sg;M.conduit([L.pt(f,e,y,-r-.004*k) for y in (yb-.03*k,lerp(yb,yt,.35),lerp(yb,yt,.65),yt+.03*k)],r,RUB,14,1.9)
def barrels(M,L,f,yt,yb,k,sg=1,up=1,r=.076):
    # Slabshot, back: two fat barrels side by side, a thick pipe down each corner
    rams(M,L,f,yt,yb,k,r,.38,up,.66);h=L.half(f,(yt+yb)/2)
    for s in (1,-1):
        rr=.028*k;M.tube([L.pt(f,s*.9,y,-rr-(.03 if j in (0,3) else .003)*k) for j,y in enumerate((yb-.03*k,lerp(yb,yt,.2),lerp(yb,yt,.8),yt+.03*k))],rr,BRS if s*sg>0 else STL,10,3)
        a=rr/h*1.6
        for t in (.3,.72):y=lerp(yb,yt,t);M.shell(L,f,s*.9-a,s*.9+a,y-.022*k,y+.022*k,-.003,GUN,-.06*k,.012*k,.006*k,nu=3)
# ---------- joints ----------
def pivot(M,cy,cz,r,w,k,sty,outer=None):
    # joint across x: turned drum with two broad grooves, end caps; w = half width, outer = half width with the caps
    o=outer or w*1.2;E=o-w;h=[(.0,.95,GUN),(.3,.95,GUN),(.3,.82,DRK),(.38,.82,DRK),(.38,.9,GRA),(.64,.9,GRA),(.64,.82,DRK),(.72,.82,DRK),(.72,.99,GUN),(1,.99,GUN)]
    P=[(w-q*w,r*x,h[max(0,i-1)][2]) for i,(q,x,c) in list(enumerate(h))[:0:-1]]+[(w+q*w,r*x,c) for q,x,c in h[1:]]
    M.turn((-w,cy,cz),(w,cy,cz),P,24,r*.05)
    T={'c':[(0,.82,GRA),(.38,.82,GRA),(.5,.73,GRA),(.5,.64,DRK),(.2,.6,DRK),(.2,.46,GUN),(.8,.4,GUN),(1,.26,STL),(1,.02,STL)],
       's':[(0,.82,GRA),(.34,.82,GRA),(.62,.66,GUN),(.9,.44,GUN),(1,.3,GUN),(1,.02,GUN)],
       'e':[(0,.52,DRK),(.9,.52,GRA),(1,.4,GRA),(1,.02,GRA)],
       'm':[(0,.92,GRA),(.8,.92,GRA),(1,.84,GRA),(1,.7,DRK),(.4,.68,DRK),(.4,.5,STL),(1,.46,STL),(1,.02,STL)]}[sty]
    for s in (1,-1):M.turn((s*w,cy,cz),(s*o,cy,cz),[(E*q,r*x,c) for q,x,c in T],24,r*.05)
def fork(M,s,x0,x1,cy,cz,R,yb,zh,k,pal=GRA):
    # side arm round a pivot: round head, straight shank
    R*=.92;sg=1 if yb<cy else -1;Q=[(cy+sg*R*math.sin(a),cz+R*math.cos(a)) for a in np.linspace(-.1,pi+.1,9 if M.fine else 5)]+[(yb,cz-zh),(yb,cz+zh)]
    M.hull([(s*x,y,z) for x in (x0,x1) for y,z in Q],pal,.012*k)
def P(M,D,s=1):
    return [(x*s,y,z) for x,y,z in D]
# ---------- skeleton of Chugo (sty 'c') and the mass-production units (sty 's') ----------
def hips(M,sty):
    # bearing collar on the pelvis belt: the waist drum turns inside it (belt top at .2)
    q=.0 if sty=="c" else .015;L=Limb([(.155+q,.9,.5,0),(.206,.9,.5,0),(.25,.80,.445,0)]);M.ring(L,[(.16+q,0),(.2,0),(.212,.003),(.236,.004),(.246,.008),(.25,.02)],GUN)
def waist(M,sty):
    L=Limb([(-.012,.80,.445,0),(.03,.78,.45,0),(.44,.86,.46,0)])
    # turntable: drum sunk into the pelvis collar, base plate closed onto it
    M.lathe((0,-.085,0),(0,.05,0),[(0,.2,GRA),(.01,.215,DRK),(.135,.215,DRK)],24);M.ring(L,[(-.011,0),(.014,0),(.024,.004),(.03,.014)],GRA);M.collar(L,.026,.052,.03,GUN,.008)
    for s in (1,-1):M.box(*sorted((s*.36,s*.43)),-.008,.05,-.15,.15,GUN,.01)     # feet the side armour stands on
    core(M,L,.44,.04,1,.1);M.collar(L,.402,.45,.018,GRA,.014)
    for s in (1,-1):   # corner rams, front and back
        M.ram((s*.325,.045,.155),(s*.345,.42,.155),.034,GUN,.6);M.ram((s*.345,.42,-.155),(s*.325,.045,-.155),.034,GUN,.6)
    if sty=='c':
        # front: contoured belly plates either side of a slim ram; back: lumbar conduit between two long rams
        for s in (1,-1):
            U=lambda a,b:(a,b) if s>0 else (-b,-a);lo=lambda a,b:(s*a,s*b)
            def pair(i0,i1,o0,o1,*r,**k):
                a,b=(s*i0,s*i1),(s*o0,s*o1);return M.shell(L,'+z',*((a,b) if s>0 else (b,a)),*r,**k)
            g=pair(.105,.105,.58,.70,.232,.396,.024,GRA,d0=-.100,r=.035,bulge=.02,nu=5,nv=2,slant=(-.028*s,0));M.slot(L,'+z',(s*.36,s*.42),.262,.366,.014,g);M.slot(L,'+z',(s*.24,s*.27),.262,.366,.014,g)
            g=pair(.105,.105,.48,.57,.058,.214,.018,GUN,d0=-.100,r=.035,bulge=.018,nu=5,nv=2,slant=(0,-.028*s));M.slot(L,'+z',(s*.27,s*.31),.09,.185,.016,g)
            M.tube([(s*.27,.03,.13),(s*.268,.14,.196),(s*.29,.28,.198),(s*.315,.42,.13)],.012,RUB)
        M.ram(L.pt('+z',0,.035,-.018),L.pt('+z',0,.42,-.018),.03,GUN,.6)
        M.conduit([(0,.03,-.182),(0,.15,-.19),(0,.3,-.194),(0,.42,-.185)],.058,GUN,16,1.35)
        for s in (1,-1):
            M.ram((s*.118,.035,-.19),(s*.128,.42,-.196),.042,GRA,.62)
            for x,r,c in ((.196,.015,RUB),(.23,.012,BRS),(.262,.015,RUB)):M.tube([(s*x,.03,-.15),(s*(x+.004),.14,-.207),(s*(x+.012),.3,-.212),(s*(x+.02),.42,-.15)],r,c)
    else:
        # front and back alike: a broad conduit between two big cylinders, ribs out to the corners
        for f,z in (('+z',1),('-z',-1)):
            M.conduit([(0,.03,z*.166),(0,.22,z*.17),(0,.42,z*.172)],.072,GUN,16,1.25)
            for s in (1,-1):
                M.ram((s*.142,.035,z*.182),(s*.15,.42,z*.188),.052,GRA if z<0 else GUN,.62,seg=14)
                for i in range(2):M.rib(L,f,s*(.58+.105*i),.055,.4,.034,-.004,GRA if i else GUN)
def chest(M,sty):
    L=Limb([(-.08,.84,.48,0),(.26,1.24,.56,0)]);M.collar(L,-.08,-.04,.008,GRA,.014);core(M,L,.26,-.06,1,.07);M.collar(L,.222,.262,.004,GRA,.014)
    if sty=='c':
        # flanks: long shells that sweep up and outwards, rams and cables in front of the breastbone
        for f in ('+z','-z'):
            for s in (1,-1):
                def pair(i0,i1,o0,o1,*r,**k):
                    a,b=(s*i0,s*i1),(s*o0,s*o1);return M.shell(L,f,*((a,b) if s>0 else (b,a)),*r,**k)
                g=pair(.2,.24,.54,.56,-.036,.218,.0,GUN,d0=-.075,r=.035,bulge=.014,nu=4,nv=2);M.slot(L,f,(s*.37,s*.40),.0,.18,.016,g)
                pair(.6,.61,1.0,1.0,-.036,.218,.004,GRA,d0=-.075,r=.035,bulge=.014,nu=6,nv=2)
        for f in ('+x','-x'):
            for u0,u1 in ((-.9,-.34),(-.28,.28),(.34,.9)):
                g=M.shell(L,f,u0,u1,-.036,.218,.0,GRA if u0==-.28 else GUN,d0=-.075,r=.035,bulge=.012,nu=4,nv=2);M.slot(L,f,(u0+u1)/2,.02,.165,.016,g)
        for s in (1,-1):M.ram((s*.05,-.07,.215),(s*.062,.25,.255),.026,GUN,.6);M.tube([(s*.022,-.07,-.222),(s*.024,.05,-.236),(s*.026,.15,-.25),(s*.028,.25,-.25)],.016,RUB);M.tube([(s*.056,-.07,-.222),(s*.06,.05,-.24),(s*.064,.15,-.254),(s*.068,.25,-.25)],.012,BRS)
        M.tube([(0,-.07,.21),(0,.08,.236),(0,.25,.25)],.016,RUB)
    else:
        # flanks: cooling ribs all round between broad corner covers
        for f in ('+z','-z'):
            for s in (1,-1):
                for i in range(4):M.rib(L,f,s*(.2+.125*i),-.036,.218,.05,.0,GRA if i%2 else GUN)
                M.shell(L,f,*((.7,1.0) if s>0 else (-1.0,-.7)),-.036,.218,.004,GRA,d0=-.075,r=.035,bulge=.012,nu=5)
            M.ram((0,-.07,.205*(1 if f=='+z' else -1)),(0,.25,.238*(1 if f=='+z' else -1)),.04,GUN,.62)
        for f in ('+x','-x'):
            for i in range(5):M.rib(L,f,-.7+.35*i,-.036,.218,.052,.0,GRA if i%2 else GUN)
    for s in (1,-1):M.tube([(s*.36,-.075,.17),(s*.41,.0,.258),(s*.47,.1,.279),(s*.52,.24,.236)],.013,RUB)
    # V emblem on the sternum
    if sty=='c':M.hull([(-.11,.21,.27),(.11,.21,.27),(.06,.07,.27),(-.06,.07,.27),(-.1,.2,.316),(.1,.2,.316),(.055,.085,.311),(-.055,.085,.311),(0,.06,.3)],STL,.01)
    # back: exhaust block
    B=Limb([(.34,.7,.66,0),(.78,.7,.66,0)],.16);M.box(-.35,.35,.34,.78,-.345,-.29,GUN,.02)
    if sty=='c':
        # two round outlets and a finned duct between them, a short spine down to the breastbone
        M.hull([(x,y,z) for x in (-.11,.11) for y,z in ((.17,-.225),(.17,-.262),(.40,-.225),(.40,-.325),(.33,-.325))],GUN,.014)
        M.shell(B,'-z',-.52,.52,.375,.745,.022,DRK,0,.04,.006,nu=3)
        for i in range(5):M.rib(B,'-z',-.4+.2*i,.41,.73,.05,.036,GRA,.024)
        for s in (1,-1):M.turn((s*.265,.56,-.325),(s*.265,.56,-.374),[(0,.078,GRA),(.047,.078,GRA),(.049,.066,GRA),(.049,.058,DRK),(.03,.054,DRK),(.03,.03,GUN),(.044,.018,STL),(.044,.001,STL)],22,.004)
    else:
        # one round intake between plain ribs
        M.turn((0,.56,-.325),(0,.56,-.372),[(0,.165,GRA),(.036,.165,GRA),(.046,.15,GRA),(.046,.13,DRK),(.028,.126,DRK),(.028,.085,GUN),(.042,.06,GUN),(.042,.001,GUN)],28,.006)
        for s in (1,-1):
            for i in range(3):M.rib(B,'-z',s*(.58+.13*i),.375,.745,.034,.036,GRA,.022)
    # shoulder bearings: turned races round the axle
    for s in (1,-1):M.turn((s*.73,.72,0),(s*.99,.72,0),[(0,.17,DRK),(.025,.17,GRA),(.075,.17,GRA),(.075,.155,GUN),(.095,.15,GUN),(.095,.128,DRK),(.112,.125,DRK),(.112,.108,GRA),(.25,.1,GRA),(.26,.092,STL)],22,.007)
def shoulder(M,sty):
    B=Limb([(-.3,.4,.5,0),(.1,.44,.54,0)]);M.M=np.eye(4);M.M[0,3]=.02
    M.ring(B,[(-.3,.03),(-.29,.012),(-.27,.008),(-.255,.02),(-.24,.022),(.05,.022),(.085,.034),(.1,.06)],[GRA,GRA,GRA,DRK,GUN,GUN,GUN])
    for f in ('+z','-z','-x'):
        g=M.shell(B,f,(-.62,-.5),(.62,.5),-.225,.075,-.012,GRA,-.04,.05,.01,.016,5,2)
        for u in ((-.18,.18) if sty=='c' else (0,)):M.slot(B,f,u,-.16,.01,.018,g)
    M.M=np.eye(4)
    M.turn((0,0,-.225),(0,0,.225),[(0,.1,GUN),(.01,.118,GUN),(.05,.118,GUN),(.05,.104,DRK),(.07,.104,DRK),(.07,.118,GUN),(.38,.118,GUN),(.38,.104,DRK),(.4,.104,DRK),(.4,.118,GUN),(.44,.118,GUN),(.45,.1,GUN)],20,.008)
    for z in (-1,1):M.cyl((0,0,z*.2),(0,0,z*.2575),.055,STL,16,.012)
    # upper arm
    L=Limb([(-.66,.28,.3,0),(-.16,.3,.32,0)]);k=.62;core(M,L,-.27,-.66,k,.105);cap(M,L,-.655,-.605,k)
    if sty=='c':
        twin(M,L,'+z',-.27,-.61,k,1,1,.056);twin(M,L,'-z',-.27,-.61,k,-1,-1,.056)
        for f,g in (('+x',1),('-x',-1)):muscle(M,L,f,-.275,-.61,k,g,.4,False)
    else:
        mono(M,L,'+z',-.27,-.61,k);mono(M,L,'-z',-.27,-.61,k,1,-1)
        for f in ('+x','-x'):panel(M,L,f,-.275,-.61,k)
def elbow(M,sty):
    pivot(M,.04,0,.125,.148 if sty=='c' else .132,1,sty if sty=='c' else 'e',.2)   # mass production: narrow hub, the shoulder cover's lower edge swings past it
    for s in (1,-1):fork(M,s,.158,.196,.04,0,.1,-.17,.1,1,GRA if sty=='c' else GUN)
    L=Limb([(-.78,.44,.42,0),(-.68,.5,.48,0),(-.18,.5,.48,0),(-.06,.42,.4,0)])
    core(M,L,-.075,-.79,1,.095);cap(M,L,-.785,-.735,1);cap(M,L,-.115,-.07,1,.012,False)
    seat(M,L,'+x',-.13,-.72,1);seat(M,L,'+z',-.13,-.72,1);seat(M,L,'-z',-.13,-.72,1,.62)
    if sty=='c':muscle(M,L,'-x',-.125,-.725,1,-1);cables(M,L,'-z',(.78,.92),-.125,-.725,1);cables(M,L,'-z',(-.85,),-.125,-.725,1)
    else:
        panel(M,L,'-x',-.125,-.725,1)
        for s in (1,-1):M.rib(L,'-z',s*.82,-.71,-.14,.05,-.012,GUN)
    M.turn((0,-.79,0),(0,-.805,0),[(0,.165,DRK),(.015,.15,GRA)],20)
def thigh(M,sty):
    H=Limb([(-.12,.5,.54,0),(.05,.43,.46,0),(.14,.3,.34,0)]);M.ring(H,[(-.13,.02),(-.11,.016),(-.04,.016),(-.035,.004),(-.012,.004),(-.005,.018),(.05,.018),(.12,.02),(.14,.04)],[GUN,GUN,GRA,GRA,GRA,GUN,GUN,GUN])
    L=Limb([(-1.2,.36,.4,0),(-1.1,.42,.46,0),(-.5,.5,.54,0),(-.06,.5,.54,0)])
    core(M,L,-.1,-1.2,1,.1);cap(M,L,-1.19,-1.125,1);cap(M,L,-.175,-.12,1,.004,False)
    seat(M,L,'+z',-.185,-1.115,1);seat(M,L,'+x',-.185,-.55,1)
    if sty=='c':muscle(M,L,'+x',-.57,-1.12,1,1);muscle(M,L,'-x',-.18,-1.12,1,-1,.4);twin(M,L,'-z',-.18,-1.12,1,1,1,.054)
    else:panel(M,L,'+x',-.57,-1.12,1);panel(M,L,'-x',-.18,-1.12,1);mono(M,L,'-z',-.18,-1.12,1)
def knee(M,sty):
    pivot(M,0,0,.152,.2,1,sty,.24)
    for s in (1,-1):fork(M,s,.203,.246,0,0,.13,-.23,.13,1,GRA if sty=='c' else GUN)
    for s in (1,-1):
        for i,(r,c) in enumerate(((.015,RUB),(.012,BRS)) if sty=='c' else ((.02,RUB),)):x=s*(.115-.036*i);M.tube([(x,.1,-.12),(x,.03,-.172),(x,-.1,-.172),(x,-.2,-.11)],r,c)
    # shin
    L=Limb([(-1.35,.44,.46,0),(-.95,.56,.6,-.04),(-.5,.6,.68,-.06),(-.12,.48,.5,0)])
    core(M,L,-.125,-1.35,1,.105);cap(M,L,-1.345,-1.275,1);cap(M,L,-.19,-.13,1,.006,False)
    seat(M,L,'+z',-.2,-1.265,1);seat(M,L,'+x',-.2,-1.265,1)
    if sty=='c':
        muscle(M,L,'-x',-.195,-1.27,1,-1,.5)
        # calf: two long muscle plates over the Achilles rams
        for s in (1,-1):
            a,b=(s*.07,s*.07),(s*.62,s*.72);g=M.shell(L,'-z',*((a,b) if s>0 else (b,a)),-.84,-.215,.03,GRA,-.11,.06,.012,.05,5,3,(.06*s,0));M.slot(L,'-z',(s*.3,s*.34),-.7,-.36,.018,g)
            M.ram(L.pt('-z',s*.24,-1.3,-.05),L.pt('-z',s*.28,-.76,-.06),.046,GUN,.5);cables(M,L,'-z',(s*.8,s*.93) if s>0 else (s*.86,),-.195,-1.27,1)
        M.tube([L.pt('-z',0,y,-.03-d) for y,d in ((-1.3,.03),(-1.1,0),(-.95,0),(-.78,.03))],.02,RUB)
    else:
        panel(M,L,'-x',-.195,-1.27,1)
        # calf: one big cylinder under a round cover, ribs beside it
        g=M.shell(L,'-z',(-.42,-.5),(.42,.5),-.72,-.215,.034,GRA,-.11,.07,.012,.05,6,3)
        for u in (-.16,.16):M.slot(L,'-z',u,-.6,-.34,.02,g)
        M.ram(L.pt('-z',0,-1.3,-.09),L.pt('-z',0,-.66,-.09),.085,GUN,.52,seg=16)
        for s in (1,-1):
            for u,c in ((.66,GUN),(.82,GRA)):M.rib(L,'-z',s*u,-1.255,-.21,.042,-.012,c)
            M.rib(L,'-z',s*.49,-1.255,-.74,.042,-.012,GUN)
def foot(M,sty):
    pivot(M,.04,0,.102,.17,1,sty,.212)
    for s in (1,-1):fork(M,s,.178,.218,.04,0,.09,-.07,.1,1)
    # sole: rubber pads under a dark plate with a rounded edge strip
    M.box(-.285,.285,-.118,-.052,-.49,.64,DRK,.0)
    for i in range(5):
        z=-.48+i*.226
        for s in (1,-1):M.box(*sorted((s*.02,s*.29)),-.13,-.1,z,z+.205,RUB,0)
    for s in (1,-1):M.box(*sorted((s*.27,s*.322)),-.112,-.066,-.43,.6,GUN,.016)
    # instep: one smooth cover from the ankle to the toes over a dark heel block, rams and pipes along its sides
    M.hull([(x,y,z) for x in (-.24,.24) for y,z in ((-.06,-.42),(-.06,.34),(.02,.34),(.06,.1),(.06,-.2),(.02,-.42))],DRK,.012)
    M.hull([(x*w,y,z) for x in (-1,1) for w,y,z in ((.25,-.06,-.44),(.25,-.06,-.2),(.235,.08,-.21),(.2,.092,-.3),(.21,.05,-.41),(.23,.0,-.44))],GUN,.018)
    w0,w1=(.15,.225) if sty=='c' else (.17,.215);C=[(-.17,-.05),(-.17,.11),(-.145,.148),(-.06,.158),(.03,.127),(.17,.08),(.31,.034),(.35,.005),(.35,-.05)]
    W=lambda z:lerp(w0,w1,(z+.17)/.52);M.hull([(s*W(z)*(1 if y<.0 else .97),min(y,.03),z) for s in (1,-1) for z,y in C]+[(s*W(z)*.7,y,z) for s in (1,-1) for z,y in C],GRA,.012)
    if sty=='c':
        M.hull([(s*x,y+dy,z) for s in (1,-1) for (z,y),x in zip(C[2:7],(.05,.055,.062,.07,.08)) for dy in (-.02,.012)],GUN,.008)
        for s in (1,-1):M.ram((s*.262,-.03,.33),(s*.262,.05,-.14),.026,GUN,.55);M.tube([(s*.19,-.03,-.4),(s*.262,.02,-.34),(s*.258,.09,-.23),(s*.2,.11,-.13)],.013,RUB)
    else:
        for s in (1,-1):
            M.hull([(s*x,y+dy,z) for (z,y),x0 in zip(C[3:7],(.05,.055,.06,.066)) for x in (x0,x0+.045) for dy in (-.02,.01)],GUN,.008)
            M.ram((s*.258,-.028,.33),(s*.258,.05,-.14),.03,GUN,.6)
    for s in (1,-1):
        M.box(*sorted((s*.232,s*.278)),-.06,.0,.29,.35,GUN,.012)
        # ankle guard
        G=[(-.17,-.04),(-.08,-.055),(.08,-.055),(.13,-.02),(.12,.05),(.08,.14),(.0,.16),(-.12,.155),(-.165,.08)];M.hull([(s*x,y,z) for z,y in G for x in (.238,.284)]+[(s*.298,.05+(y-.05)*.72,(z+.02)*.72-.02) for z,y in G],GRA if sty=='c' else GUN,.012)
        if sty=='c':M.cyl((s*.29,.05,-.02),(s*.306,.05,-.02),.05,GUN,18,.008)
def collar(M,sty):
    # bearing the neck turns in: a turned race on a drum, six claws hold it; low, so that the neck's rams and cables show down to their mounts
    c=V(0,0,-.04);d=-.06 if sty=='c' else -.15
    M.turn((0,d,-.04),(0,.05,-.04),[(0,.166,GUN),(-d-.012,.166,GUN),(-d-.012,.186,GUN),(-d+.006,.186,GUN),(-d+.006,.168,DRK),(-d+.014,.168,GRA),(-d+.014,.178,GRA),(-d+.034,.174,GRA),(-d+.034,.160,DRK),(-d+.040,.156,DRK)],32,.005)
    for g in (0,62,118,180,242,298):
        a=math.radians(g);u=V(math.sin(a),0,math.cos(a));w=V(u[2],0,-u[0])
        M.hull([tuple(c+u*r+w*(q*k)+V(0,y,0)) for q in (1,-1) for r,y,k in ((.150,-.03,.024),(.206,-.03,.030),(.206,.008,.030),(.190,.046,.022),(.158,.052,.018),(.150,.030,.018))],GRA if g%180 else GUN,.006)
def throat(M,y0,y1,r):
    # lapped straps from behind the ears down to a point in front, stepped guards over the cables at the nape. r: radius of the column inside (axis z = -.04)
    for s in (1,-1):
        for k,(pal,d,w) in enumerate(((GUN,.004,.050),(GRA,.018,.030))):
            h=y1-y0;P=lambda a,y,e:(s*math.sin(a)*(r+e),y,-.04+math.cos(a)*(r+e))
            M.hull([P(a,y,e) for e in (d-.012,d+.014) for a,y in ((.10,y0),(.10+w*4.4,y0),(1.45,y1),(1.45-w*5.5,y1),(.62,y0+h*.36),(1.12-w*4,y0+h*.62))],pal,.005)
    n=3
    for i in range(n):
        a=y0+(y1-y0)*i/n;b=y0+(y1-y0)*(i+1)/n
        M.hull([(s*x,y,-.04-r-z) for s in (1,-1) for x,y,z in ((.085,a,.030),(.085,b-.004,.022),(.050,a,.052),(.050,b+.006,.034),(.085,a,.0),(.085,b-.004,.0))],GRA if i%2 else GUN,.006)
def neck(M,sty):
    M.lathe((0,-.12,-.04),(0,.32,-.04),[(0,.07,DRK),(.44,.07,DRK)],14)
    throat(M,*((.065,.235,.130) if sty=='c' else (-.085,.125,.122)))
    if sty=='c':
        # armoured column, two throat rams and a smooth larynx plate, cables at the back
        M.conduit([(0,.02,-.045),(0,.15,-.045),(0,.31,-.045)],.1,GUN,18,.6)
        for s in (1,-1):
            M.ram((s*.062,.005,.055),(s*.05,.305,.045),.024,GUN,.58);M.ram((s*.143,.02,-.05),(s*.112,.3,-.05),.022,GUN,.55)
            M.tube([(s*.085,.0,-.135),(s*.105,.1,-.148),(s*.09,.2,-.144),(s*.065,.3,-.11)],.013,RUB);M.tube([(s*.045,.0,-.148),(s*.058,.1,-.16),(s*.052,.2,-.156),(s*.036,.3,-.125)],.011,BRS)
        M.hull([(s*x,y,z) for s in (1,-1) for x,y,z in ((.012,.075,.07),(.034,.12,.066),(.034,.24,.06),(.018,.275,.058),(.008,.09,.1),(.02,.125,.102),(.02,.23,.094),(.01,.262,.088))],GRA,.006)
    else:
        # plain turned column with one ram each side
        M.turn((0,.02,-.04),(0,.31,-.04),[(0,.12,GUN),(.05,.12,GUN),(.05,.095,DRK),(.075,.095,DRK),(.075,.114,GRA),(.135,.112,GRA),(.135,.092,DRK),(.16,.092,DRK),(.16,.108,GUN),(.22,.104,GUN),(.22,.086,DRK),(.29,.084,DRK)],20,.01)
        for s in (1,-1):M.ram((s*.143,.02,-.05),(s*.112,.3,-.05),.024,GUN,.58);M.tube([(s*.07,.0,-.14),(s*.09,.1,-.156),(s*.08,.2,-.15),(s*.055,.3,-.115)],.016,RUB)
# ---------- hands: same joint chains as before (the game swaps an open and a closed set) ----------
def mat(T=(0,0,0),R=None):
    A=np.eye(4);A[:3,3]=T
    if R is not None:A[:3,:3]=R
    return A
def phalanx(M,J,L,w,d,tip,sty):
    # x: curl direction (palm side -x), z: finger width; round knuckle, slim dark link, smooth back plate
    M.M=J;t=w/2;h=d/2
    if M.fine:M.lathe((0,0,-h*1.04),(0,0,h*1.04),[(0,.022,STL),(.006,.0295,GUN),(d*.32,.0295,GUN),(d*.35,.025,DRK),(d*.69,.025,DRK),(d*.72,.0295,GUN),(d*1.04-.006,.0295,GUN),(d*1.04,.022,STL)],12)
    else:M.lathe((0,0,-h*1.04),(0,0,h*1.04),[(0,.029,GUN),(d*1.04,.029,GUN)],12)
    e=.86 if tip else 1;zm=lambda P:P+[(x,y,-z) for x,y,z in P]
    M.hull(zm([(x*a,y,h*.66*a) for a,y in ((1,-.018),(e,-L+(.03 if tip else .02))) for x in (-t*.78,t*.35)]),DRK,.007)
    if sty=='m':b=[(t*.2,-.026,h*.92),(t*.95,-.036,h*.7),(t*.2,-L+.026,h*.92*e),(t*.9*e,-L+.034,h*.66*e)]
    elif sty=='s':b=[(t*.25,-.028,h*.8),(t*.96,-.038,h*.5),(t*.25,-L+.026,h*.8*e),(t*.94*e,-L+.036,h*.46*e)]
    else:b=[(t*.25,-.026,h*.8),(t*.8,-.032,h*.6),(t+.004,-.05,h*.12),(t*.25,-L+.026,h*.76*e),(t*.78*e,-L+.03,h*.56*e),(t*.98*e,-L+.044,h*.1)]
    M.hull(zm(b),GRA,.007)
    if tip:M.hull(zm([(-t*.7,-L+.04,h*.6),(t*.75,-L+.04,h*.6),(-t*.5,-L+.004,h*.42),(t*.2,-L,h*.4)]),GUN,.008)
def fingers(M,fist,sty):
    FZ=[.16,.053,-.053,-.16];FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]]
    def chain(base,rx,ang,lens,w,d):
        A=mat(base)@mat(R=rot('X',rx))
        for i,a in enumerate(ang):
            J=A@mat(R=rot('Z',-a));k=1-.07*i;phalanx(M,J,lens[i],w*k,d*k,i==len(ang)-1,sty);A=J@mat((0,-lens[i],0))
    for f,z in enumerate(FZ):
        d=.08 if f==3 else .092
        if fist:chain((-.01,-.3,z),0,[1.45,1.6,1.2],FL[f],.085,d)
        else:chain((-.01,-.3,z),-z*.25,[.14+.07*f,.22+.06*f,.18+.05*f],FL[f],.085,d)
    if fist:chain((-.17,-.33,.22),1.5,[.12,.1],[.1,.085],.085,.085)
    else:chain((-.07,-.17,.18),-.05,[.12,.12],[.17,.09],.09,.09)
    M.M=np.eye(4)
def palm(M,sty):
    zm=lambda P:P+[(x,y,-z) for x,y,z in P]
    M.hull(zm([(-.06,-.07,.185),(-.06,-.29,.2),(-.045,-.31,.195),(.06,-.31,.195),(.066,-.29,.2),(.066,-.07,.185),(.05,-.04,.16),(-.05,-.04,.16)]),DRK,.012)
    # four tendon covers from the wrist to the knuckles, soft pads on the palm
    for z in (.16,.053,-.053,-.16):
        q=z*.62;M.hull([(x,y,a+s*w) for y,a,w in ((-.055,q,.028),(-.285,z,.036)) for s in (1,-1) for x in (-.076,.05)],GUN,.01)
        M.hull([(-.074,-.12,q+s*.02) for s in (1,-1)]+[(-.074,-.265,z+s*.028) for s in (1,-1)]+[(-.094,-.135,q+s*.013) for s in (1,-1)]+[(-.094,-.25,z+s*.02) for s in (1,-1)],RUB,.007)
        if sty=='c':M.cyl((.084,-.29,z-.043),(.084,-.29,z+.043),.038,GRA,14,.01)
        else:M.box(.04,.122,-.316,-.264,z-.043,z+.043,GRA if sty=='m' else GUN,.016)
    M.hull([(0,-.07,.13),(0,-.07,.215),(-.1,-.09,.13),(-.1,-.09,.205),(-.118,-.2,.13),(-.118,-.2,.23),(-.1,-.268,.13),(-.1,-.268,.215),(0,-.268,.13),(0,-.268,.236)],GRA,.014)
    M.cyl((-.07,-.17,.21),(-.07,-.17,.24),.036,GUN,14,.008)
    # wrist: turned drum across z in a yoke, rods up into the gauntlet
    M.turn((0,-.01,-.15),(0,-.01,.15),[(0,.05,STL),(.02,.06,GUN),(.055,.06,GUN),(.055,.045,DRK),(.12,.045,DRK),(.12,.058,GRA),(.18,.058,GRA),(.18,.045,DRK),(.245,.045,DRK),(.245,.06,GUN),(.28,.06,GUN),(.3,.05,STL)],18,.007)
    M.box(-.055,.055,.03,.13,-.09,.09,GUN,.018)
    for s in (1,-1):
        M.box(-.04,.04,-.03,.1,*sorted((s*.066,s*.092)),GRA,.012)
        if M.fine:
            for x in (1,-1):M.lathe((x*.045,-.05,s*.05),(x*.03,.12,s*.05),[(0,.013,CHR),(.17,.013,CHR)],8,cap=False)
# ---------- Slabshot ----------
def m_hips(M):
    # crotch column behind the codpiece: smooth covers on the sides, rams at the front and back
    L=Limb([(-.36,.16,.4,.03),(-.2,.16,.56,.03),(.07,.16,.62,.03)]);core(M,L,.065,-.35,.42,.09);M.collar(L,-.36,-.32,0,GRA,.012);M.collar(L,.03,.07,0,GRA,.012)
    for f in ('+x','-x'):
        for u0,u1,c in ((-.8,-.3,GUN),(-.24,.24,GRA),(.3,.8,GUN)):
            g=M.shell(L,f,u0,u1,-.312,.022,-.002,c,-.045,.03,.009,.008,4,2)
            if c==GRA:M.slot(L,f,0,-.26,-.03,.02,g)
    M.ram((0,-.34,-.145),(0,.05,-.255),.036,GUN,.6);M.ram((0,-.34,.2),(0,.045,.299),.036,GUN,.6)
    # hip housings: thick rounded blocks
    for s in (1,-1):
        M.M=np.eye(4);M.M[0,3]=s*.655;S=Limb([(-.3,.09,.36,0),(-.2,.09,.44,0),(.2,.09,.44,0)]);core(M,S,.2,-.29,.2,.08);M.collar(S,-.3,-.25,0,GRA,.012);M.collar(S,.15,.2,0,GRA,.012)
        for f in ('+x','-x'):
            for u in (-1,1):M.shell(S,f,*sorted((u*.94,u*.42)),-.242,.142,-.003,GUN,-.03,.03,.008,nu=4,nv=2)
            M.shell(S,f,-.34,.34,-.242,.142,-.012,DRK,-.03,.02,.004,nu=2)
            for u in (-.22,0,.22):M.rib(S,f,u,-.23,.13,.036,-.003,GRA,.012)
    M.M=np.eye(4)
def m_waist(M):
    # turret waist: a dark core inside a ring of fat cylinders, a cover front and back
    L=Limb([(-.12,.76,.56,-.01),(.31,.76,.56,-.01)]);M.lathe((0,-.16,0),(0,.31,0),[(0,.25,DRK),(.47,.25,DRK)],24)
    M.turn((0,-.153,0),(0,-.047,0),[(0,.3,GUN),(.055,.315,GUN),(.055,.3,DRK),(.066,.3,DRK),(.066,.31,GRA),(.106,.305,GRA)],28,.01);M.turn((0,.226,0),(0,.283,0),[(0,.32,GUN),(.057,.335,GUN)],28,.012)
    M.collar(L,-.012,.03,.0,GRA,.014);M.collar(L,.19,.232,.0,GRA,.014);core(M,L,.2,.0,1,.1)
    for f in ('+z','-z'):
        g=M.shell(L,f,-.34,.34,.034,.186,-.004,GRA,-.1,.035,.01,.014,5,2)
        for u in (-.16,0,.16):M.slot(L,f,u,.062,.158,.018,g)
        for s in (1,-1):p=[L.pt(f,s*.56,y,-.056) for y in (.01,.21)];M.cyl(p[0],p[1],.05,GUN,14,grooves=(.3,.7))
    for f in ('+x','-x'):
        for u in (-.45,0,.45):p=[L.pt(f,u,y,-.056) for y in (.01,.21)];M.cyl(p[0],p[1],.05,GUN if u else GRA,14,grooves=(.3,.7))
    for f in ('+z','-z'):
        for s in (1,-1):p=[L.pt(f,s*.95,y,-.03) for y in (.0,.22)];M.tube([p[0],(p[0]+p[1])/2,p[1]],.026,RUB,10,2)
    for s in (1,-1):M.ram((s*.33,-.1,-.19),(s*.33,.02,-.19),.036,GUN,.4)
def m_limb(M,L,yt,yb,k,sty):
    core(M,L,yt,yb,k,.105);cap(M,L,yb+.005,yb+.075*k,k);cap(M,L,yt-.07*k,yt-.005,k,0,False);a=yt-.075*k;b=yb+.08*k
    for f,g in sty.items():g(M,L,f,a,b,k)
def m_sh(M):
    L=Limb([(-.72,.5,.56,0),(-.17,.5,.56,0)]);core(M,L,-.17,-.72,1,.1);cap(M,L,-.715,-.66,1);cap(M,L,-.235,-.175,1,0,False)
    for f in ('+z','-z','+x'):seat(M,L,f,-.245,-.65,1)
    barrels(M,L,'-x',-.24,-.655,.9)
def m_el(M):
    pivot(M,0,0,.17,.17,1,'m',.203)
    m_limb(M,Limb([(-1.03,.5,.56,-.02),(-.9,.6,.62,-.01),(-.3,.6,.62,-.01),(-.14,.52,.5,-.02)]),-.145,-1.02,1.15,{'+z':seat,'-z':barrels,'+x':seat,'-x':heavy})
def m_th(M):
    m_limb(M,Limb([(-1.45,.56,.6,0),(-.3,.56,.6,0),(-.16,.4,.56,0)]),-.17,-1.445,1.15,{'+z':seat,'-z':barrels,'+x':seat,'-x':heavy})
def m_kn(M):
    pivot(M,0,0,.18,.19,1.1,'m',.223)
    m_limb(M,Limb([(-1.59,.68,.6,-.02),(-.4,.68,.6,-.02),(-.15,.56,.5,-.05)]),-.155,-1.585,1.2,{'+z':seat,'-z':barrels,'+x':seat,'-x':heavy})
def m_neck(M):
    # short and thick: a cup that rides on the ball in the chest's neck well (m_chest in build_armor.py) and carries the head; the bone turns about the ball's centre
    # hollow, with 3 mm of air to the ball (radius .088)
    A=lambda r,a:(r*math.cos(math.radians(a)),r*math.sin(math.radians(a)))
    M.lathe((0,0,0),(0,1,0),[(*A(.091,a),DRK) for a in (3,18,34,49)]+[(*A(.093,50),STL),(*A(.101,48),GRA),(*A(.103,40),GRA),(*A(.099,39),GUN),(*A(.099,29),GUN),(.092,.046,GUN),(.125,.040,GUN),(.125,.003,GUN)],20,cap=False)
G={k:globals()[k] for k in ('m_hips','m_waist','m_sh','m_el','m_th','m_kn','m_neck')}
for q in 'cs':
    for n,fn in dict(hips=hips,waist=waist,chest=chest,sh=shoulder,el=elbow,th=thigh,kn=knee,ft=foot,collar=collar,neck=neck).items():G[q+'_'+n]=lambda M,fn=fn,q=q:fn(M,q)
for q in 'csm':
    G[q+'_hb']=lambda M,q=q:palm(M,q);G[q+'_ho']=lambda M,q=q:fingers(M,False,q);G[q+'_hf']=lambda M,q=q:fingers(M,True,q)
if __name__=='__main__':
    os.makedirs(os.path.join(D,'out'),exist_ok=True)
    for n in sys.argv[1:] or G:
        r={}
        for q,fine in (('f',True),('l',False)):
            M=Mech(n,fine);G[n](M);M.done(rays=40 if fine else 24)
            for k,v in zip('PNCAI',M.out):r[q+k]=v
        np.savez(os.path.join(D,'out',n+'.npz'),**r);print(n,'tris',len(r['fI']),'verts',len(r['fP']),'light',len(r['lI']),len(r['lP']),'box',r['fP'].min(0).round(2),r['fP'].max(0).round(2),flush=True)
