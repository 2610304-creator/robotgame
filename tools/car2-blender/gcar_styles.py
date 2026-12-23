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
    zA=.68,zC=-1.16,roof=[(.10,1.475),(-.42,1.50),(-.90,1.47)],bp=-.06,
    win=[(.08,.66,.165,.5),(-1.14,-.86,.165,.5),(-.01,.52,.018,.14),(-.58/1.1,-.11,.018,.14),(-.98,-.66,.025,.125)],pill=[(-.11,-.01)],
    dlo='piano',belt=None,handle='chrome',rocker='black',wheel=dict(kind='multi',n=20,rr=.32,w=.018,face='chrome',lip='chrome',cal='gun')),
 'g2':dict(name='kei hatchback',back=0,duck=0,k=.9,AR=.465,LZ=.5,ep=3,pf=.12,pr=.10,cf=.25,cr=.45,zF=2.15,zR=-2.12,W=.93,yc=.8,n=3.8,rfA=.2,rrA=.1,rfH=.3,rrH=.1,flF=.02,flR=.02,
    H=[(-2.12,1.12),(-1.7,1.14),(.4,1.12),(1.2,1.0),(2.15,.9)],crown=.02,yl=.76,dl=.01,dent=.015,
    zA=.78,zC=-1.86,roof=[(.33,1.50),(-.35,1.545),(-1.40,1.52)],bp=-.1,
    win=[(.3,.76,.165,.5),(-1.84,-1.5,.165,.5),(-.05,.6,.018,.14),(-.58/.9,-.15,.018,.14),(-1.4,-.7,.02,.13)],pill=[(-.15,-.05)],
    dlo=None,belt=None,handle='black',rocker='black',wheel=dict(kind='dish',n=8,rr=.27,w=.055,face='alloy',lip='alloy',cal='gun')),
 'g3':dict(name='mid-size sports sedan',k=1.0,zF=2.38,zR=-2.38,W=.97,yc=.74,n=4.2,rfA=.16,rrA=.14,rfH=.2,rrH=.1,flF=.03,flR=.045,
    H=[(-2.38,.99),(-1.9,1.03),(-1.2,1.04),(.6,1.0),(1.6,.95),(2.38,.9)],crown=.015,bulge=.012,yl=.7,dl=.012,dent=.012,
    zA=.66,zC=-1.5,roof=[(.04,1.40),(-.36,1.425),(-.80,1.385)],bp=-.04,
    win=[(.02,.64,.175,.5),(-1.48,-.72,.175,.5),(.01,.46,.018,.14),(-.58,-.09,.018,.14),(-1.25,-.66,.03,.12)],pill=[(-.09,.01)],
    dlo='piano',belt=None,handle='paint',rocker='black',wheel=dict(kind='twin',n=5,rr=.31,w=.022,face='gun',lip='alloy',cal='cal')),
 'g4':dict(name='compact sedan',k=.96,zF=2.38,zR=-2.36,W=.95,yc=.76,n=4.2,rfA=.15,rrA=.12,rfH=.18,rrH=.1,flF=.025,flR=.03,
    H=[(-2.36,1.0),(-1.6,1.04),(.6,1.02),(1.8,.96),(2.38,.9)],crown=.015,yl=.72,dl=.01,dent=.01,
    zA=.64,zC=-1.3,roof=[(.02,1.445),(-.40,1.47),(-.86,1.435)],bp=-.04,
    win=[(.0,.62,.165,.5),(-1.28,-.84,.165,.5),(.0,.5,.018,.14),(-.58/.96,-.08,.018,.14)],pill=[(-.08,.0)],
    dlo=None,belt=None,handle='paint',rocker='black',wheel=dict(kind='spoke',n=6,rr=.29,w=.03,face='alloy',lip='alloy',cal='gun')),
 'g5':dict(name='large grand sedan',k=1.05,zF=2.38,zR=-2.36,W=.99,yc=.75,n=4.4,rfA=.13,rrA=.12,rfH=.16,rrH=.1,flF=.03,flR=.04,
    H=[(-2.36,.98),(-1.8,1.03),(-.6,1.03),(.6,1.01),(1.8,.96),(2.38,.92)],crown=.015,bulge=.01,yl=.72,dl=.01,dent=.012,
    zA=.7,zC=-1.42,roof=[(.02,1.42),(-.42,1.445),(-.88,1.405)],bp=-.05,
    win=[(.0,.68,.165,.5),(-1.4,-.84,.165,.5),(.0,.54,.018,.14),(-.58/1.05,-.1,.018,.14),(-1.2,-.66,.025,.125)],pill=[(-.1,.0)],
    dlo='piano',belt=None,handle='chrome',rocker='black',wheel=dict(kind='turbine',n=10,rr=.32,w=.02,face='alloy',lip='chrome',cal='gun')),
}
# The faces are laid out on the flats between the body's folds: middle 0..OX, corner OX..FW(c); bumper .43..0.59, upper face .61 up.
def IX(c): return c.W*c.FX+.014
def OXc(c): return c.W*c.FX-.012
def FW(c): return c.W-.165
def pl(*q,r=.014): return roundpoly(list(q),r)
def mid(q): return (sum(p[0] for p in q)/len(q),sum(p[1] for p in q)/len(q))
def badge(P,part,K,y,r=.03,off=.02,mat='chrome'):
    # a small upright shield, flat with a folded middle
    M=Mesh(K+'bd',part+'|'+mat,smooth=15); o=[(0,y-r),(r*.55,y-r*.45),(r*.75,y+r*.55),(r*.4,y+r),(0,y+r*.8)]; M.f([P(q[0],q[1],off) for q in o]); wall(M,P,(0,y),o,0,off)
def plate_(P,part,K,y0,y1,w=.17,off=.012):
    M=Mesh(K+'pl',part+'|plate',smooth=False); o=[(0,y0),(w,y0),(w,y1),(0,y1)]; rpatch(M,P,(w/2,(y0+y1)/2),o,off,nr=1); Ms=Mesh(K+'ps',part+'|black',smooth=False); wall(Ms,P,(w/2,(y0+y1)/2),o,0,off)
def led(P,part,K,pts,w=.0045,off=.010,mat='drl'):
    """thin light line laid on the body in a slim black channel"""
    pts=[lerp(a+(0,),b+(0,),i/n)[:2] for a,b in zip(pts,pts[1:]) for n in [max(1,math.ceil(abs(b[0]-a[0])/.04))] for i in range(n)]+[pts[-1]]      # short steps: the face is bent afterwards
    pts=dens(P,pts,False); M=Mesh(K+'lc',part+'|piano',smooth=False); bars(M,P,pts,w*4.6,off-.003,-.002); M=Mesh(K+'ll',part+'|'+mat,smooth=False); bars(M,P,pts,w*2,off,-.002)
def px(x0,x1,y,h,n,em='light',g=.35):
    """a row of n light pixels"""
    d=(x1-x0)/n; return [('fill',[(x0+d*i,y-h),(x0+d*(i+1-g),y-h),(x0+d*(i+1-g),y+h),(x0+d*i,y+h)],(x0+d*(i+.5-g/2),y),em) for i in range(n)]
def front_g1(c,P,K):   # upright slatted grille, slim three-eye lamps, wide lower intake
    a,b,w=OXc(c),IX(c),FW(c)
    grille(c,P,'nose',K+'gr',pl((0,.62),(a-.03,.62),(a,.655),(a,.775),(a-.03,.805),(0,.805)),(.2,.71),'v',.042,frame='gun',bars='gun',back='piano',fw=.014)
    lamp(c,P,'nose',K+'hl',pl((b,.715),(w,.725),(w,.772),(b,.772)),((b+w)/2,.746),px(b+.03,w-.03,.745,.013,5)+[('strip',[(b+.012,.763),(w-.010,.763),(w-.010,.735)],.004)],bezel='piano')
    led(P,'nose',K,[(0,.826),(w-.01,.826)])
    grille(c,P,'nose',K+'in',pl((0,.445),(a,.445),(a,.575),(0,.575)),(.2,.51),'h',.032,frame='black',bars='gun',fw=.010)
    grille(c,P,'nose',K+'av',pl((b+.03,.445),(w-.02,.445),(w-.02,.575),(b+.09,.575)),((b+w)/2+.02,.51),'h',.032,frame='gun',bars='black',fw=.010)
    plate_(P,'nose',K,.475,.545,off=.034); badge(P,'nose',K,.71,.034,.045)
def rear_g1(c,P,K):
    a,b,w=OXc(c),IX(c),FW(c)
    lamp(c,P,'tail',K+'tl',pl((b,.765),(w,.765),(w+.01,.80),(w,.845),(b,.845)),((b+w)/2,.805),
         [('strip',[(b+.01,.832),(w-.012,.832),(w-.004,.80),(w-.012,.777),(b+.01,.777)],.0055,'tail'),('strip',[(b+.02,.805),(w-.07,.805)],.005,'tail'),('strip',[(w-.055,.805),(w-.03,.805)],.007,'light')],lens='smoke',bezel='piano')
    Ms=Mesh(K+'cb','tail|smoke',smooth=False); o=[(0,.79),(a,.79),(a,.82),(0,.82)]; rpatch(Ms,P,(a/2,.805),o,.010,nr=1); M=Mesh(K+'cl','tail|tail',smooth=False); ribbon(M,P,[(0,.805),(a,.805)],.0045,.012)
    plate_(P,'tail',K,.655,.735); badge(P,'tail',K,.88,.022,.008)
    grille(c,P,'tail',K+'df',pl((0,.435),(a,.435),(a,.50),(0,.50)),(.2,.467),'v',.09,frame='black',bars='black',fw=.010)
    led(P,'tail',K+'x',[(b+.04,.467),(w-.04,.467)],.005,mat='tail')      # slim reflectors where the exhausts used to be
def pix(cx,cy,s,em='drl'): return ('fill',[(cx-s,cy-s),(cx+s,cy-s),(cx+s,cy+s),(cx-s,cy+s)],(cx,cy),em)
def front_g2(c,P,K):   # closed electric face: one black visor with square lights
    a,b,w=OXc(c),IX(c),FW(c)
    for nm,x0,x1 in (('va',0,a),):
        M=Mesh(K+nm,'nose|piano',smooth=False); o=[(x0,.66),(x1,.66),(x1,.76),(x0,.76)]; rpatch(M,P,((x0+x1)/2,.71),o,.008,nr=2); wall(M,P,((x0+x1)/2,.71),o,0,.008)
    lamp(c,P,'nose',K+'hl',pl((b-.02,.66),(w,.66),(w,.73),(w-.03,.76),(b-.02,.76)),((b+w)/2,.708),
         [pix(b+.07,.71,.026,'light'),pix(b+.145,.71,.026,'light'),('strip',[(b+.20,.735),(w-.02,.735)],.006),('strip',[(b+.20,.685),(w-.02,.685)],.006,'amber')],bezel='piano',house='piano')
    M=Mesh(K+'ln','nose|drl',smooth=False); ribbon(M,P,[(.055,.71),(a,.71)],.0045,.011)
    grille(c,P,'nose',K+'in',pl((0,.44),(a-.03,.44),(a,.47),(a,.565),(0,.565)),(.2,.50),'mesh',.045,frame='black',bars='gun',fw=.012)
    grille(c,P,'nose',K+'av',pl((b+.04,.445),(w-.03,.445),(w-.03,.55),(b+.10,.55)),((b+w)/2+.02,.50),'h',.035,frame='black',bars='black',fw=.010)
    plate_(P,'nose',K,.475,.54,off=.032); badge(P,'nose',K,.71,.026,.012)
def rear_g2(c,P,K):
    a,b,w=OXc(c),IX(c),FW(c)
    lamp(c,P,'tail',K+'tl',pl((w-.16,.70),(w,.70),(w+.01,.80),(w,.93),(w-.16,.93)),(w-.08,.815),
         [pix(w-.115,.90,.020,'tail'),pix(w-.055,.90,.020,'tail'),pix(w-.115,.845,.020,'tail'),pix(w-.055,.845,.020,'tail'),pix(w-.115,.79,.020,'light'),pix(w-.055,.79,.020,'tail'),('strip',[(w-.135,.735),(w-.03,.735)],.006,'tail')],lens='smoke',bezel='piano')
    plate_(P,'tail',K,.66,.74); badge(P,'tail',K,.86,.022,.008)
    led(P,'tail',K,[(0,.79),(w-.175,.79)],.005,mat='tail')
    grille(c,P,'tail',K+'bp',pl((0,.435),(a,.435),(a,.52),(0,.52)),(.2,.475),'h',.04,frame='black',bars='black',fw=.010)
    M=Mesh(K+'rf','tail|tail',smooth=False); ribbon(M,P,[(b+.06,.50),(w-.05,.50)],.007,.010)
def front_g3(c,P,K):   # low sports face: big hexagon intake, thin blade lamps, cut side vents
    a,b,w=OXc(c),IX(c),FW(c)
    grille(c,P,'nose',K+'gr',pl((0,.435),(a-.06,.435),(a,.50),(a,.59),(0,.59)),(.2,.52),'mesh',.042,frame='gun',bars='gun',fw=.014)
    M=Mesh(K+'sl','nose|black',smooth=False); o=[(0,.625),(a-.02,.625),(a-.05,.655),(0,.655)]; rpatch(M,P,(.2,.64),o,.004,nr=2); led(P,'nose',K,[(0,.64),(a-.045,.64)],.004)
    lamp(c,P,'nose',K+'hl',pl((b,.635),(w-.02,.665),(w,.70),(w,.745),(b+.10,.70),(b,.675)),((b+w)/2+.03,.69),
         px(b+.125,w-.045,.690,.011,4)+[('strip',[(b+.012,.647),(w-.03,.677),(w-.012,.703),(w-.012,.73)],.0055),('strip',[(b+.02,.665),(b+.10,.686)],.004,'amber')],bezel='black')
    grille(c,P,'nose',K+'av',pl((b+.02,.435),(w-.02,.435),(w-.02,.575),(w-.09,.575)),((b+w)/2+.05,.49),'h',.034,frame='black',bars='black',fw=.012)
    plate_(P,'nose',K,.465,.53,off=.034); badge(P,'nose',K,.70,.024,.010)
def rear_g3(c,P,K):
    a,b,w=OXc(c),IX(c),FW(c)
    Ms=Mesh(K+'ls','tail|smoke',smooth=False); o=[(0,.765),(a,.765),(a,.80),(0,.80)]; rpatch(Ms,P,(a/2,.782),o,.012,nr=1); M=Mesh(K+'lb','tail|tail',smooth=False); ribbon(M,P,[(0,.783),(a,.783)],.005,.014)
    lamp(c,P,'tail',K+'tl',pl((b,.755),(w-.05,.715),(w,.72),(w+.005,.80),(w-.03,.825),(b,.81)),((b+w)/2+.03,.775),
         [('strip',[(b+.012,.785),(w-.05,.80),(w-.015,.785),(w-.02,.737),(w-.06,.735)],.0065,'tail'),('strip',[(b+.02,.77),(b+.14,.762)],.005,'light')],lens='smoke',bezel='black')
    plate_(P,'tail',K,.64,.72); badge(P,'tail',K,.86,.022,.008)
    grille(c,P,'tail',K+'df',pl((0,.435),(a,.435),(a,.53),(0,.53)),(.2,.48),'v',.08,frame='black',bars='black',fw=.010)
    for x in (b+.09,b+.21): lamp(c,P,'tail',K+'ex%d'%int(x*100),circle((x,.475),.045,8,a0=PI/8,a1=PI/8+2*PI),(x,.475),[('fill',circle((x,.475),.034,8,a0=PI/8,a1=PI/8+2*PI),(x,.475),'black')],lens='black',bezel='chrome',lift=.03)
def front_g4(c,P,K):   # compact: six-sided barred grille joined to the lamps, L-shaped light
    a,b,w=OXc(c),IX(c),FW(c)
    grille(c,P,'nose',K+'gr',pl((0,.62),(a-.08,.62),(a,.67),(a,.745),(0,.745)),(.2,.685),'h',.031,frame='gun',bars='gun',back='piano',fw=.010)
    lamp(c,P,'nose',K+'hl',pl((b,.67),(w-.06,.655),(w,.68),(w,.745),(b,.745)),((b+w)/2,.703),
         px(b+.03,w-.075,.705,.013,4)+[('strip',[(b+.012,.733),(w-.014,.733),(w-.014,.69),(w-.065,.669)],.0055)],bezel='black')
    grille(c,P,'nose',K+'in',pl((0,.44),(a-.02,.44),(a,.47),(a,.56),(0,.56)),(.2,.50),'h',.034,frame='black',bars='black',fw=.010)
    lamp(c,P,'nose',K+'fog',pl((b+.06,.45),(w-.04,.45),(w-.04,.54),(b+.11,.54)),((b+w)/2+.02,.495),[('strip',[(b+.12,.505),(w-.055,.505)],.007,'light')],lens='black',bezel='black',lift=.004)
    plate_(P,'nose',K,.47,.535,off=.032); badge(P,'nose',K,.683,.028,.040); led(P,'nose',K,[(0,.772),(w-.01,.772)])
def rear_g4(c,P,K):
    a,b,w=OXc(c),IX(c),FW(c)
    lamp(c,P,'tail',K+'tl',pl((b+.02,.72),(w,.70),(w+.005,.78),(w,.83),(b+.05,.83)),((b+w)/2+.02,.77),
         [('strip',[(b+.06,.817),(w-.014,.817),(w-.014,.717),(b+.045,.733)],.0065,'tail'),('strip',[(b+.08,.775),(w-.13,.775)],.006,'light'),('strip',[(w-.11,.775),(w-.04,.775)],.006,'tail')],lens='smoke',bezel='black')
    plate_(P,'tail',K,.65,.73); badge(P,'tail',K,.86,.022,.008)
    led(P,'tail',K,[(0,.775),(b+.02,.775)],.005,mat='tail')
    grille(c,P,'tail',K+'df',pl((0,.435),(a,.435),(a,.51),(0,.51)),(.2,.47),'v',.10,frame='black',bars='black',fw=.010)
    led(P,'tail',K+'x',[(b+.05,.467),(w-.05,.467)],.005,mat='tail')
def front_g5(c,P,K):   # grand: grille over two storeys, four-eye lamps
    a,b,w=OXc(c),IX(c),FW(c)
    grille(c,P,'nose',K+'gr',pl((0,.614),(a-.02,.614),(a-.02,.76),(a-.05,.79),(0,.79)),(.2,.70),'h',.030,frame='gun',bars='gun',back='piano',fw=.012)
    grille(c,P,'nose',K+'gl',pl((0,.445),(a-.06,.445),(a-.02,.49),(a-.02,.585),(0,.585)),(.2,.515),'h',.030,frame='gun',bars='gun',back='piano',fw=.012)
    lamp(c,P,'nose',K+'hl',pl((b-.01,.705),(w-.02,.705),(w,.725),(w,.775),(b-.01,.775)),((b+w)/2,.74),
         px(b+.02,w-.03,.735,.012,6)+[('strip',[(b+.005,.764),(w-.012,.764),(w-.012,.73)],.0045)],bezel='piano'); led(P,'nose',K,[(0,.812),(w-.01,.812)])
    grille(c,P,'nose',K+'av',pl((b+.04,.445),(w-.03,.445),(w-.03,.565),(b+.08,.565)),((b+w)/2+.01,.505),'v',.045,frame='gun',bars='black',fw=.010)
    plate_(P,'nose',K,.475,.54,off=.045); badge(P,'nose',K,.705,.034,.045)
def rear_g5(c,P,K):
    a,b,w=OXc(c),IX(c),FW(c)
    lamp(c,P,'tail',K+'tl',pl((b-.01,.75),(w,.75),(w+.01,.79),(w,.83),(b-.01,.83)),((b+w)/2,.79),
         [('strip',[(b+.005,.812),(w-.012,.812)],.006,'tail'),('strip',[(b+.005,.768),(w-.012,.768)],.006,'tail'),('strip',[(b+.03,.79),(b+.13,.79)],.005,'light')],lens='smoke',bezel='piano')
    for q,y in enumerate((.812,.768)): M=Mesh(K+'lb%d'%q,'tail|tail',smooth=False); ribbon(M,P,[(0,y),(a,y)],.0045,.012)
    Ms=Mesh(K+'ls','tail|smoke',smooth=False); rpatch(Ms,P,(a/2,.79),[(0,.75),(a,.75),(a,.83),(0,.83)],.010,nr=1)
    plate_(P,'tail',K,.64,.72); badge(P,'tail',K,.865,.022,.008)
    grille(c,P,'tail',K+'df',pl((0,.435),(a,.435),(a,.50),(0,.50)),(.2,.467),'v',.085,frame='gun',bars='black',fw=.010)
    led(P,'tail',K+'x',[(b+.05,.467),(w-.05,.467)],.005,mat='tail')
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
    M=Mesh(K+'aero','wh|gun',smooth=40); q=rr*(.70 if kind!='dish' else .60); M.lathe([(rr-.032,.090),(rr-.036,.0995),(q+.008,.0935),(q,.0885),(q,.066)],36,(0,0,0),'x')      # aero ring: closes the outer half of the wheel, the spokes run under it
    M=Mesh(K+'aring','wh|'+Wd['lip'],smooth=40); M.lathe([(q+.013,.0935),(q+.011,.0965),(q+.003,.0945),(q+.001,.0885)],36,(0,0,0),'x')
    M=Mesh(K+'hub','wh|'+Wd['face'],smooth=35); M.lathe([(.0,.104),(.05,.104),(.075,.098),(.092,.085),(.1,.06)],32,(0,0,0),'x')
    M=Mesh(K+'cap','wh|black',smooth=40); M.lathe([(0,.1065),(.035,.1065),(.038,.104)],24,(0,0,0),'x')
    M=Mesh(K+'lug','wh|chrome',smooth=30)
    for i in range(5):
        a=2*PI*i/5+.3; M.lathe([(0,.112),(.009,.112),(.011,.098)],8,(0,.062*math.cos(a),.062*math.sin(a)),'x')
    M=Mesh(K+'disc','wh|disc',smooth=40); M.lathe([(.13,-.005),(rr-.04,-.005),(rr-.04,.01),(.13,.01)],28,(0,0,0),'x')
    C_=Mesh(K+'cal','wc|'+Wd['cal'],smooth=40,mods=(('bev',.008,2),))
    a=2.2; r=rr-.06; C_.box((.0,r*math.cos(a),r*math.sin(a)),(.035,0,0),(0,.045*math.cos(a),.045*math.sin(a)),(0,-.11*math.sin(a),.11*math.cos(a)))
