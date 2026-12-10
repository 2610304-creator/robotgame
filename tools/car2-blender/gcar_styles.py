# the five mass-production cars (original designs): proportions, glass, lamps, grille, tail lamps, wheels
U=PI
def scaledwin(c,W):
    # side glass (t0<.1): with the boxy greenhouse section the glass must start right at the belt and run up to the roof rail
    bk=c.bk; out=[]
    for a,b,t0,t1 in W:
        if a<0 and t0>=.1: a-=bk; b-=bk*min(1,max(0,(-.6-b)/.6))   # rear glass follows the longer roof
        elif a<-.6 and t0<.1: a-=bk*.6                            # rear quarter glass runs further into the sail
        out.append((a*c.k,b*c.k,(.001 if t0<.1 else t0)*U,(.15 if t0<.1 else t1)*U))
    return out
STY={
 'g1':dict(name='large luxury sedan',k=1.1,zF=2.36,zR=-2.36,W=.99,yc=.78,n=4.8,rfA=.1,rrA=.09,rfH=.12,rrH=.08,flF=.02,flR=.03,
    H=[(-2.36,1.0),(-1.9,1.05),(-1.1,1.06),(.6,1.04),(1.6,1.01),(2.36,.98)],crown=.02,yl=.72,dl=.008,dent=.01,
    zA=.68,zC=-1.16,RL=[None,(.45,1.25),(.18,1.5),(-.05,1.62),(-.55,1.64),(-.82,1.62),(-1.0,1.42),None],wt=.74,bp=-.06,
    win=[(.08,.66,.165,.5),(-1.14,-.86,.165,.5),(-.01,.52,.018,.14),(-.58/1.1,-.11,.018,.14),(-.98,-.66,.025,.125)],pill=[(-.11,-.01)],
    dlo='chrome',belt='chrome',handle='chrome',rocker='black',wheel=dict(kind='multi',n=20,rr=.32,w=.018,face='chrome',lip='chrome',cal='gun')),
 'g2':dict(name='kei hatchback',back=0,duck=0,k=.9,zF=2.15,zR=-2.12,W=.93,yc=.8,n=3.8,rfA=.2,rrA=.1,rfH=.3,rrH=.1,flF=.02,flR=.02,
    H=[(-2.12,1.12),(-1.7,1.14),(.4,1.12),(1.2,1.0),(2.15,.9)],crown=.02,yl=.76,dl=.01,dent=.015,
    zA=.78,zC=-1.86,RL=[None,(.5,1.3),(.2,1.6),(-.05,1.71),(-.9,1.73),(-1.45,1.71),(-1.66,1.56),None],wt=.74,bp=-.1,
    win=[(.3,.76,.165,.5),(-1.84,-1.5,.165,.5),(-.05,.6,.018,.14),(-.58/.9,-.15,.018,.14),(-1.4,-.7,.02,.13)],pill=[(-.15,-.05)],
    dlo=None,belt=None,handle='black',rocker='black',wheel=dict(kind='dish',n=8,rr=.27,w=.055,face='alloy',lip='alloy',cal='gun')),
 'g3':dict(name='mid-size sports sedan',k=1.0,zF=2.38,zR=-2.38,W=.97,yc=.74,n=4.2,rfA=.16,rrA=.14,rfH=.2,rrH=.1,flF=.03,flR=.045,
    H=[(-2.38,.99),(-1.9,1.03),(-1.2,1.04),(.6,1.0),(1.6,.95),(2.38,.9)],crown=.015,bulge=.012,yl=.7,dl=.012,dent=.012,
    zA=.66,zC=-1.5,RL=[None,(.42,1.2),(.12,1.45),(-.15,1.56),(-.6,1.575),(-.95,1.5),(-1.28,1.28),None],wt=.74,bp=-.04,
    win=[(.02,.64,.175,.5),(-1.48,-.72,.175,.5),(.01,.46,.018,.14),(-.58,-.09,.018,.14),(-1.25,-.66,.03,.12)],pill=[(-.09,.01)],
    dlo='piano',belt=None,handle='paint',rocker='black',wheel=dict(kind='twin',n=5,rr=.31,w=.022,face='gun',lip='alloy',cal='cal')),
 'g4':dict(name='compact sedan',k=.96,zF=2.38,zR=-2.36,W=.95,yc=.76,n=4.2,rfA=.15,rrA=.12,rfH=.18,rrH=.1,flF=.025,flR=.03,
    H=[(-2.36,1.0),(-1.6,1.04),(.6,1.02),(1.8,.96),(2.38,.9)],crown=.015,yl=.72,dl=.01,dent=.01,
    zA=.64,zC=-1.3,RL=[None,(.38,1.24),(.08,1.5),(-.2,1.6),(-.65,1.6),(-.95,1.5),(-1.15,1.28),None],wt=.74,bp=-.04,
    win=[(.0,.62,.165,.5),(-1.28,-.84,.165,.5),(.0,.5,.018,.14),(-.58/.96,-.08,.018,.14)],pill=[(-.08,.0)],
    dlo=None,belt=None,handle='paint',rocker='black',wheel=dict(kind='spoke',n=6,rr=.29,w=.03,face='alloy',lip='alloy',cal='gun')),
 'g5':dict(name='large grand sedan',k=1.05,zF=2.38,zR=-2.36,W=.99,yc=.75,n=4.4,rfA=.13,rrA=.12,rfH=.16,rrH=.1,flF=.03,flR=.04,
    H=[(-2.36,.98),(-1.8,1.03),(-.6,1.03),(.6,1.01),(1.8,.96),(2.38,.92)],crown=.015,bulge=.01,yl=.72,dl=.01,dent=.012,
    zA=.7,zC=-1.42,RL=[None,(.44,1.2),(.12,1.47),(-.18,1.59),(-.66,1.6),(-1.0,1.5),(-1.25,1.3),None],wt=.74,bp=-.05,
    win=[(.0,.68,.165,.5),(-1.4,-.84,.165,.5),(.0,.54,.018,.14),(-.58/1.05,-.1,.018,.14),(-1.2,-.66,.025,.125)],pill=[(-.1,.0)],
    dlo='chrome',belt='chrome',handle='chrome',rocker='black',wheel=dict(kind='turbine',n=10,rr=.32,w=.02,face='alloy',lip='chrome',cal='gun')),
}
def lens_l(c,x,y): return x,y
def front_g1(c,P,K):
    grille(c,P,'nose',K+'gr',roundpoly([(0,.48),(.42,.48),(.46,.53),(.46,.72),(.4,.76),(0,.77)],.035),(.2,.62),'h',.038,frame='chrome',fw=.02)
    lamp(c,P,'nose',K+'hl',roundpoly([(.49,.745),(.86,.735),(.92,.77),(.88,.82),(.5,.825),(.47,.79)],.02),(.68,.78),
         [('proj',(.57,.778),.024),('proj',(.65,.778),.024),('proj',(.73,.778),.024),('strip',[(.5,.752),(.86,.746)],.005),('blk',[(.79,.75),(.82,.81)],.006)])
    grille(c,P,'nose',K+'in',roundpoly([(0,.33),(.6,.33),(.65,.37),(.62,.43),(0,.43)],.02),(.3,.38),'h',.03,frame='chrome',bars='chrome',fw=.012)
    for x in (.78,): lamp(c,P,'nose',K+'fog',circle((x,.4),.04,20),(x,.4),[('proj',(x,.4),.022)],bezel='chrome')
    Mp=Mesh(K+'pl','nose|plate',smooth=False); rpatch(Mp,P,(.1,.385),[(0,.35),(.2,.35),(.2,.42),(0,.42)],.02,nr=1)
    Mb=Mesh(K+'bd','nose|chrome',smooth=40); rpatch(Mb,P,(0,.63),[(0,.595)]+circle((0,.63),.035,10,a0=-PI/2,a1=PI/2)[1:]+[(0,.665)],.03,nr=2)
def rear_g1(c,P,K):
    lamp(c,P,'tail',K+'tl',roundpoly([(.3,.8),(.88,.79),(.92,.84),(.88,.89),(.3,.89),(.28,.845)],.02),(.6,.84),
         [('strip',[(.32,.872),(.86,.872),(.9,.842)],.007,'tail'),('strip',[(.32,.812),(.86,.808)],.004,'tail'),('blk',[(.32,.842),(.86,.84)],.006),('strip',[(.36,.826),(.46,.826)],.006,'light')],lens='smoke')
    M=Mesh(K+'cb','tail|chrome',smooth=False); ribbon(M,P,[(0,.845),(.29,.845)],.01,.008)
    Mp=Mesh(K+'pl','tail|plate',smooth=False); rpatch(Mp,P,(.13,.62),[(0,.56),(.26,.56),(.26,.68),(0,.68)],.008,nr=1)
    M=Mesh(K+'lb','tail|chrome',smooth=False); ribbon(M,P,[(0,.44),(.72,.44)],.01,.008)
    grille(c,P,'tail',K+'df',roundpoly([(0,.3),(.72,.3),(.78,.36),(.72,.41),(0,.41)],.02),(.35,.35),'v',.09,frame='black',bars='black',fw=.01)
    for x in (.52,): lamp(c,P,'tail',K+'ex',roundpoly([(x-.1,.32),(x+.1,.32),(x+.11,.37),(x-.1,.37)],.015),(x,.345),[('fill',roundpoly([(x-.085,.327),(x+.085,.327),(x+.092,.363),(x-.085,.363)],.01),(x,.345),'black')],lens='black',bezel='chrome',lift=.03)
def front_g2(c,P,K):
    lamp(c,P,'nose',K+'hl',circle((.56,.71),.17,28,ry=.088),(.56,.71),[('proj',(.52,.715),.042),('strip',[(.42,.68),(.56,.655),(.7,.68)],.006),('strip',[(.7,.73),(.715,.7)],.008,'amber')])
    grille(c,P,'nose',K+'gr',roundpoly([(0,.57),(.26,.57),(.3,.6),(.26,.635),(0,.635)],.015),(.12,.6),'h',.022,frame='chrome',bars='gun',fw=.01)
    grille(c,P,'nose',K+'in',roundpoly([(0,.32),(.42,.32),(.5,.36),(.46,.48),(0,.5)],.03),(.2,.4),'mesh',.05,frame='black',bars='gun',fw=.012)
    lamp(c,P,'nose',K+'fog',circle((.64,.42),.036,18),(.64,.42),[('proj',(.64,.42),.02)])
    Mp=Mesh(K+'pl','nose|plate',smooth=False); rpatch(Mp,P,(.09,.415),[(0,.38),(.18,.38),(.18,.45),(0,.45)],.035,nr=1)
    Mb=Mesh(K+'bd','nose|chrome',smooth=40); rpatch(Mb,P,(0,.66),[(0,.635)]+circle((0,.66),.025,8,a0=-PI/2,a1=PI/2)[1:]+[(0,.685)],.008,nr=2)
def rear_g2(c,P,K):
    lamp(c,P,'tail',K+'tl',roundpoly([(.66,.62),(.82,.6),(.86,.7),(.84,.98),(.74,.99),(.68,.9)],.025),(.76,.79),
         [('strip',[(.8,.64),(.82,.8),(.81,.95)],.012,'tail'),('strip',[(.72,.68),(.72,.77)],.008,'light'),('fill',roundpoly([(.71,.85),(.78,.84),(.78,.94),(.72,.95)],.01),(.75,.9),'tail')],lens='smoke',bezel='black')
    Mp=Mesh(K+'pl','tail|plate',smooth=False); rpatch(Mp,P,(.11,.66),[(0,.6),(.22,.6),(.22,.72),(0,.72)],.008,nr=1)
    M=Mesh(K+'hb','tail|chrome',smooth=False); ribbon(M,P,[(0,.77),(.14,.77)],.009,.01)
    grille(c,P,'tail',K+'bp',roundpoly([(0,.3),(.8,.3),(.82,.42),(0,.42)],.02),(.4,.36),'h',.5,frame='black',bars='black',fw=.01)
    M=Mesh(K+'rf','tail|tail',smooth=False); ribbon(M,P,[(.6,.385),(.74,.385)],.007,.014)
def front_g3(c,P,K):
    lamp(c,P,'nose',K+'hl',roundpoly([(.44,.62),(.62,.6),(.86,.62),(.9,.665),(.82,.7),(.55,.705),(.46,.69)],.02),(.66,.66),
         [('proj',(.58,.655),.03),('proj',(.69,.655),.03),('strip',[(.47,.69),(.62,.695),(.82,.688),(.88,.664)],.006),('strip',[(.85,.635),(.885,.655)],.006,'amber')])
    grille(c,P,'nose',K+'gr',roundpoly([(0,.44),(.34,.44),(.42,.52),(.4,.6),(.32,.64),(0,.64)],.03),(.18,.54),'mesh',.05,frame='chrome',bars='gun',fw=.012)
    grille(c,P,'nose',K+'in',roundpoly([(0,.33),(.5,.33),(.6,.36),(.62,.42),(.5,.42),(0,.42)],.02),(.25,.375),'h',.03,frame='black',bars='black',fw=.01)
    lamp(c,P,'nose',K+'fv',roundpoly([(.66,.34),(.8,.36),(.82,.47),(.7,.5)],.02),(.74,.42),[('strip',[(.7,.45),(.79,.44)],.008,'light'),('blk',[(.7,.4),(.8,.39)],.01)],lens='black',bezel='black',lift=.006)
    Mp=Mesh(K+'pl','nose|plate',smooth=False); rpatch(Mp,P,(.1,.383),[(0,.355),(.2,.355),(.2,.41),(0,.41)],.03,nr=1)
def rear_g3(c,P,K):
    M=Mesh(K+'lb','tail|tail',smooth=False); ribbon(M,P,[(0,.8),(.5,.8)],.006,.012)
    Ms=Mesh(K+'ls','tail|smoke',smooth=False); rpatch(Ms,P,(.25,.8),[(0,.78),(.5,.78),(.5,.82),(0,.82)],.018,nr=1)
    lamp(c,P,'tail',K+'tl',roundpoly([(.5,.72),(.86,.72),(.9,.78),(.86,.86),(.55,.86),(.48,.8)],.02),(.7,.79),
         [('strip',[(.55,.84),(.84,.84),(.885,.78)],.008,'tail'),('strip',[(.5,.8),(.86,.8)],.005,'tail'),('blk',[(.55,.765),(.84,.765)],.008),('strip',[(.56,.745),(.66,.745)],.006,'light')],lens='smoke',bezel='black')
    Mp=Mesh(K+'pl','tail|plate',smooth=False); rpatch(Mp,P,(.13,.57),[(0,.52),(.26,.52),(.26,.62),(0,.62)],.008,nr=1)
    grille(c,P,'tail',K+'df',roundpoly([(0,.3),(.7,.3),(.74,.38),(0,.4)],.02),(.35,.35),'v',.08,frame='black',bars='black',fw=.01)
    for x in (.5,.62): lamp(c,P,'tail',K+'ex%d'%int(x*100),circle((x,.36),.045,20),(x,.36),[('fill',circle((x,.36),.033,16),(x,.36),'black')],lens='black',bezel='chrome',lift=.04)
    M=Mesh(K+'rf','tail|tail',smooth=False); ribbon(M,P,[(.72,.43),(.84,.43)],.007,.01)
def front_g4(c,P,K):
    lamp(c,P,'nose',K+'hl',roundpoly([(.46,.6),(.84,.6),(.88,.64),(.8,.71),(.5,.7)],.02),(.66,.65),
         [('proj',(.56,.65),.032),('proj',(.68,.65),.032),('strip',[(.48,.618),(.82,.614)],.005),('blk',[(.62,.62),(.62,.69)],.005)])
    grille(c,P,'nose',K+'gr',roundpoly([(0,.46),(.36,.46),(.4,.5),(.4,.6),(.36,.64),(0,.64)],.025),(.18,.55),'h',.04,frame='chrome',bars='chrome',fw=.012)
    grille(c,P,'nose',K+'in',roundpoly([(0,.33),(.48,.33),(.52,.37),(.48,.42),(0,.42)],.02),(.24,.375),'h',.03,frame='black',bars='black',fw=.01)
    lamp(c,P,'nose',K+'fog',roundpoly([(.62,.36),(.76,.36),(.78,.42),(.62,.42)],.015),(.69,.39),[('strip',[(.64,.39),(.75,.39)],.01,'light')],lens='black',bezel='black',lift=.006)
    Mp=Mesh(K+'pl','nose|plate',smooth=False); rpatch(Mp,P,(.1,.383),[(0,.355),(.2,.355),(.2,.41),(0,.41)],.03,nr=1)
    Mb=Mesh(K+'bd','nose|chrome',smooth=40); rpatch(Mb,P,(0,.55),[(0,.52)]+circle((0,.55),.03,8,a0=-PI/2,a1=PI/2)[1:]+[(0,.58)],.03,nr=2)
def rear_g4(c,P,K):
    lamp(c,P,'tail',K+'tl',roundpoly([(.54,.7),(.86,.7),(.9,.76),(.86,.84),(.6,.84)],.02),(.72,.77),
         [('fill',roundpoly([(.6,.79),(.85,.79),(.87,.83),(.62,.83)],.01),(.74,.81),'tail'),('strip',[(.58,.72),(.84,.72)],.005,'tail'),('strip',[(.6,.755),(.7,.755)],.007,'light')],lens='smoke',bezel='black')
    Mp=Mesh(K+'pl','tail|plate',smooth=False); rpatch(Mp,P,(.125,.61),[(0,.56),(.25,.56),(.25,.66),(0,.66)],.008,nr=1)
    M=Mesh(K+'gb','tail|chrome',smooth=False); ribbon(M,P,[(0,.71),(.42,.71)],.008,.008)
    grille(c,P,'tail',K+'df',roundpoly([(0,.3),(.68,.3),(.72,.37),(0,.39)],.02),(.34,.34),'v',.12,frame='black',bars='black',fw=.01)
    lamp(c,P,'tail',K+'ex',circle((.55,.36),.042,20),(.55,.36),[('fill',circle((.55,.36),.03,16),(.55,.36),'black')],lens='black',bezel='chrome',lift=.035)
def front_g5(c,P,K):
    grille(c,P,'nose',K+'gr',roundpoly([(0,.4),(.44,.4),(.5,.46),(.5,.68),(.44,.72),(0,.72)],.035),(.22,.56),'h',.03,frame='chrome',bars='chrome',fw=.02)
    lamp(c,P,'nose',K+'hl',roundpoly([(.56,.665),(.88,.665),(.92,.7),(.88,.76),(.57,.76)],.02),(.73,.71),
         [('proj',(.62,.705),.018),('proj',(.68,.705),.018),('proj',(.74,.705),.018),('proj',(.8,.705),.018),('strip',[(.58,.748),(.88,.746)],.005)])
    grille(c,P,'nose',K+'in',roundpoly([(.56,.33),(.8,.34),(.82,.42),(.6,.42)],.02),(.69,.38),'h',.03,frame='chrome',bars='black',fw=.012)
    Mp=Mesh(K+'pl','nose|plate',smooth=False); rpatch(Mp,P,(.1,.35),[(0,.32),(.2,.32),(.2,.38),(0,.38)],.012,nr=1)
    Mb=Mesh(K+'bd','nose|chrome',smooth=40); rpatch(Mb,P,(0,.62),[(0,.58)]+circle((0,.62),.04,10,a0=-PI/2,a1=PI/2)[1:]+[(0,.66)],.03,nr=2)
def rear_g5(c,P,K):
    lamp(c,P,'tail',K+'tl',roundpoly([(.4,.78),(.88,.78),(.92,.83),(.88,.88),(.4,.88)],.02),(.66,.83),
         [('strip',[(.42,.862),(.86,.862),(.9,.835)],.007,'tail'),('blk',[(.42,.832),(.86,.832)],.007),('strip',[(.42,.8),(.86,.8)],.004,'tail'),('strip',[(.46,.815),(.56,.815)],.005,'light')],lens='smoke',bezel='chrome')
    M=Mesh(K+'lb','tail|tail',smooth=False); ribbon(M,P,[(0,.835),(.39,.835)],.005,.012)
    Ms=Mesh(K+'ls','tail|smoke',smooth=False); rpatch(Ms,P,(.2,.835),[(0,.81),(.39,.81),(.39,.86),(0,.86)],.018,nr=1)
    M=Mesh(K+'cb','tail|chrome',smooth=False); ribbon(M,P,[(0,.74),(.6,.74)],.008,.008)
    Mp=Mesh(K+'pl','tail|plate',smooth=False); rpatch(Mp,P,(.13,.6),[(0,.54),(.26,.54),(.26,.66),(0,.66)],.008,nr=1)
    grille(c,P,'tail',K+'df',roundpoly([(0,.3),(.72,.3),(.76,.38),(0,.4)],.02),(.36,.35),'v',.1,frame='chrome',bars='black',fw=.01)
    for x in (.46,.6): lamp(c,P,'tail',K+'ex%d'%int(x*100),roundpoly([(x-.055,.33),(x+.055,.33),(x+.055,.385),(x-.055,.385)],.012),(x,.357),[('fill',roundpoly([(x-.042,.338),(x+.042,.338),(x+.042,.377),(x-.042,.377)],.008),(x,.357),'black')],lens='black',bezel='chrome',lift=.035)
FR={'g1':(front_g1,rear_g1),'g2':(front_g2,rear_g2),'g3':(front_g3,rear_g3),'g4':(front_g4,rear_g4),'g5':(front_g5,rear_g5)}
def wheel_parts(K,Wd):
    """wheel-local (axis x, outer face +x), right wheel; tyre is made in the game. rr = rim radius"""
    rr=Wd['rr']; n=Wd['n']; kind=Wd['kind']
    M=Mesh(K+'barrel','wh|rec',smooth=True); M.lathe([(rr-.012,-.1),(rr-.012,.075)],28,(0,0,0),'x')
    M=Mesh(K+'lip','wh|'+Wd['lip'],smooth=40); M.lathe([(rr-.012,.075),(rr+.008,.08),(rr+.016,.092),(rr+.008,.1),(rr-.012,.1),(rr-.03,.094)],36,(0,0,0),'x')
    M=Mesh(K+'back','wh|rec',smooth=True); M.lathe([(rr-.03,.09),(.12,.05),(.06,.045)],28,(0,0,0),'x')
    fx=lambda r: .094-.03*((rr-r)/rr)**.8 if kind!='dish' else .09-.012*((rr-r)/rr)
    Ms=Mesh(K+'sp','wh|'+Wd['face'],smooth=35)
    def spoke(a,w0,w1,r0,r1,t=.032):
        R=[]
        for q in range(5):
            r=r0+(r1-r0)*q/4; w=w0+(w1-w0)*q/4; da=w/r; x=fx(r)
            R.append([(x-t,r*math.cos(a-da),r*math.sin(a-da)),(x,r*math.cos(a-da*.8),r*math.sin(a-da*.8)),(x+.004,r*math.cos(a),r*math.sin(a)),(x,r*math.cos(a+da*.8),r*math.sin(a+da*.8)),(x-t,r*math.cos(a+da),r*math.sin(a+da))])
        Ms.grid(R); Ms.f(R[0][::-1]); Ms.f(R[-1])
    r0,r1=.085,rr-.022
    for i in range(n):
        a=2*PI*i/n
        if kind=='twin':
            for d in (-.11,.11): spoke(a+d,Wd['w'],Wd['w']*.8,r0+.02,r1)
        elif kind=='turbine':
            spoke(a,Wd['w']*1.4,Wd['w'],r0,(r0+r1)/2); spoke(a-.08,Wd['w'],Wd['w']*.8,(r0+r1)/2-.01,r1); spoke(a+.08,Wd['w'],Wd['w']*.8,(r0+r1)/2-.01,r1)
        elif kind=='dish':
            spoke(a,Wd['w'],Wd['w']*1.3,r0,r1,.02)
        else: spoke(a,Wd['w']*1.2,Wd['w'],r0,r1)
    M=Mesh(K+'hub','wh|'+Wd['face'],smooth=35); M.lathe([(.0,.104),(.05,.104),(.075,.098),(.092,.085),(.1,.06)],32,(0,0,0),'x')
    M=Mesh(K+'cap','wh|black',smooth=40); M.lathe([(0,.1065),(.035,.1065),(.038,.104)],24,(0,0,0),'x')
    M=Mesh(K+'lug','wh|chrome',smooth=30)
    for i in range(5):
        a=2*PI*i/5+.3; M.lathe([(0,.112),(.009,.112),(.011,.098)],8,(0,.062*math.cos(a),.062*math.sin(a)),'x')
    M=Mesh(K+'disc','wh|disc',smooth=40); M.lathe([(.13,-.005),(rr-.04,-.005),(rr-.04,.01),(.13,.01)],28,(0,0,0),'x')
    C_=Mesh(K+'cal','wc|'+Wd['cal'],smooth=40,mods=(('bev',.008,2),))
    a=2.2; r=rr-.06; C_.box((.0,r*math.cos(a),r*math.sin(a)),(.035,0,0),(0,.045*math.cos(a),.045*math.sin(a)),(0,-.11*math.sin(a),.11*math.cos(a)))
