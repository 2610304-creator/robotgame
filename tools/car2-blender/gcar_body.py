# Mass-production cars: a parametric car body in Blender (right half, car space), cut at build time into the game's
# transforming panels (every cell / piece is labelled 'part|material'). Each style (g1..g5) gives its own proportions,
# roof line, window graphic, lamps, grille, tail lamps and wheels (gcar_styles.py).
# Panels: nose (front fascia), hood, fender, door, window (door glass), cabin (windscreen + roof), rearWin (rear glass
# + C-pillar), quarter, trunk, tail (rear fascia), floorF / floorM / floorR (underbody; the cabin comes from tools/mech-blender/build_cabin.py).
def pchip(pts):
    pts=sorted(pts); xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; n=len(pts)
    h=[xs[i+1]-xs[i] for i in range(n-1)]; d=[(ys[i+1]-ys[i])/h[i] for i in range(n-1)]
    m=[0.0]*n; m[0]=d[0]; m[-1]=d[-1]
    for i in range(1,n-1):
        if d[i-1]*d[i]<=0: m[i]=0
        else:
            w1=2*h[i]+h[i-1]; w2=h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
    def f(x):
        if x<=xs[0]: return ys[0]
        if x>=xs[-1]: return ys[-1]
        i=max(k for k in range(n-1) if xs[k]<=x)
        t=(x-xs[i])/h[i]; t2=t*t; t3=t2*t
        return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1]
    return f
def plin(pts):
    """straight lines between the points: a profile with real corners"""
    pts=sorted(pts)
    def f(x):
        if x<=pts[0][0]: return pts[0][1]
        for p,q in zip(pts,pts[1:]):
            if x<=q[0]: return p[1]+(q[1]-p[1])*(x-p[0])/((q[0]-p[0]) or 1)
        return pts[-1][1]
    return f
def ramp(a,b,x): return clamp((x-a)/(b-a),0,1)
class Car:
    # Every cross-section is a chain of flat faces with corners at the same rows all along the car, so the corners join up into sharp lines:
    #   sill -> rocker line (Y1) -> body crease (Y2, pressed in between the wheels) -> shoulder line -> chamfer -> bonnet / deck plane
    Y0,Y1,Y2=.30,.42,.60; FX=.46   # FX: fold of the front and rear faces, as a part of the half width
    def __init__(s,key,P):
        s.key=key; s.P=P; k=s.k=P['k']
        s.zF=P['zF']*k; s.zR=P['zR']*k; s.W=P['W']; s.sill=s.Y0; s.yc=P['yc']
        s.wz=1.45*k; s.AC=.42; s.AR=.445; s.AT=s.AR*math.tan(PI/8)      # wheel arch: half an octagon round the tyre
        s.Hf=pchip([(z*k,h) for z,h in P['H']])
        s.bk=P.get('back',.2); s.zA=P['zA']*k; s.zC=(P['zC']-s.bk)*k; s.zB=-.6*k; s.zN=2.05*k; s.zT=-2.05*k; s.zD0=.62*k; s.zD1=-.72*k
        s.zM=P.get('bp',-.04)*k        # B-pillar / rear-door line
        s.roof=[(z*k,h) for z,h in P['roof']]                            # corners of the roof line between the two glass bases
        s.RLf=plin([(s.zA,s.H(s.zA)-.03)]+s.roof+[(s.zC,s.H(s.zC)-.03)]); s.hm=max(h for _,h in s.roof)
        s.wt=P.get('wt',.66)
    def A(s,z):
        P=s.P; a=s.W-P.get('waist',.012)*(1-ramp(s.wz-.75,s.wz-.55,abs(z)))
        c=P.get('chF',(.42,.045,.10,.15))     # front corners in plan: (start, cut there, start of the second face, cut at the end)
        d=s.zF-z; a-=plin([(0,c[3]),(c[2],c[1]),(c[0],0)])(d) if d<c[0] else 0
        c=P.get('chR',(.34,.035,.09,.13)); d=z-s.zR; a-=plin([(0,c[3]),(c[2],c[1]),(c[0],0)])(d) if d<c[0] else 0
        return a
    def H(s,z):
        P=s.P; h=s.Hf(z)+P.get('duck',.03)*ramp(s.zR+.42,s.zR+.12,z)     # deck kicks up into a lip
        d=s.zF-z; h-=plin([(0,P.get('chH',.07)),(.10,.022),(.42,0)])(d) if d<.42 else 0
        d=z-s.zR; h-=plin([(0,.05),(.09,0)])(d) if d<.09 else 0
        return h
    def pts(s,z):
        """corner points (x,y) of the section, sill first"""
        A=s.A(z); H=s.H(z); w=1-ramp(s.wz-.66,s.wz-.50,abs(z)); e=ramp(s.zR,s.zR+.5,z)*ramp(s.zF,s.zF-.5,z); P=s.P
        S=H-P.get('sh',.10); fl=P.get('fl',.022)*(1-w)*e                 # fl: the arches stand out from the flanks
        return [(A-.075,s.Y0),(A-.02+fl*.6,s.Y1),(A-P.get('dent',.045)*w-.012+fl*.6,s.Y2),(A+fl,S),(A-.048,H-.045),(A-P.get('edge',.135),H-.012)]
    def bul(s,z,f):
        P=s.P; b=P.get('bulge',.016) if z>0 else P.get('bulgeR',.0)
        if not b: return 0
        return b*(1-ramp(s.W*(s.FX-.08),s.W*s.FX,f))*(ramp(s.zA,s.zA+.25,z) if z>0 else ramp(s.zC,s.zC-.2,z))*ramp(s.zF-.12,s.zF-.55,z)*ramp(s.zR+.1,s.zR+.4,z)
    def X(s,z,y):
        p=s.pts(z)
        if y<=p[0][1]: return p[0][0]
        for a,b in zip(p,p[1:]):
            if y<=b[1]: return a[0]+(b[0]-a[0])*(y-a[1])/max(1e-6,b[1]-a[1])
        t=min(1,(y-p[-1][1])/.012); return p[-1][0]*(1-t)
    def Y(s,z,x):
        p=s.pts(z); x=abs(x)
        if x<=p[5][0]: return p[5][1]+.012*ramp(p[5][0],p[5][0]-.12,x)+s.P.get('crown',.014)*(1-(x/p[5][0])**2)+s.bul(z,x)
        for a,b in ((p[5],p[4]),(p[4],p[3])):
            if x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/max(1e-6,b[0]-a[0])
        return p[3][1]
    def lo(s,z):
        for ac in (s.wz,-s.wz):
            d=abs(z-ac)
            if d<=s.AR+1e-6: return s.AC+s.AR-max(0,d-s.AT)
        return s.sill
    def RL(s,z): return s.RLf(z)
    def foot(s,z):
        # greenhouse foot: just inboard of the shoulder chamfer, further inboard at the C-pillar
        P=s.P; xb=s.A(z)-P.get('gin',.125)-P.get('ginR',.05)*ramp(s.zB+.15,s.zC+.1,z); return xb,s.Y(z,xb)-.008
    TE,TR=.155*PI,.165*PI
    def gh(s,z,th,off=0):
        """glasshouse section: flat side glass leaning in, a chamfered roof rail, a flat roof; the rail runs from the foot's width up to the roof's"""
        wf,hb=s.foot(z); h=max(0,s.RL(z)-hb); q=clamp(h/max(.05,s.hm-hb),0,1); cr=s.P.get('rcrown',.018)*q
        wr=wf+(s.wt-s.P.get('tapR',.05)*ramp(s.zB+.2,s.zC,z)-wf)*q; c=.052*q
        if th<=s.TE: t=th/s.TE; return (wf+(wr-wf)*t+off,hb+(h-c)*t+off*.35*t,z)
        if th<=s.TR: t=(th-s.TE)/(s.TR-s.TE); return (wr-c*1.15*t+off*(1-t*.6),hb+h-c+(c-.004*q)*t+off*(.35+.65*t),z)
        u=1-(th-s.TR)/(PI/2-s.TR); u=0 if u<1e-4 else u; return ((wr-c*1.15+off*.4)*u,hb+h-.004*q+cr*(1-u*u)+off,z)
    # ---- surface projections for details ----
    def inside(s,x,y,z): return s.lo(z)-.005<=y and x<=s.X(z,y) and y<=s.Y(z,x)
    def front(s,x,y):
        if s.inside(x,y,s.zF): z=s.zF
        else:
            a,b=s.zF-.9,s.zF
            for _ in range(36):
                m=(a+b)/2
                if s.inside(x,y,m): a=m
                else: b=m
            z=a
        return (x,y,z)
    def rear(s,x,y):
        if s.inside(x,y,s.zR): z=s.zR
        else:
            a,b=s.zR+.9,s.zR
            for _ in range(36):
                m=(a+b)/2
                if s.inside(x,y,m): a=m
                else: b=m
            z=a
        return (x,y,z)
    def side(s,z,y): return (s.X(z,y),y,z)
    def top(s,z,x): return (x,s.Y(z,x),z)
    def nrm(s,F,a,b,out):
        e=.004; p=F(a,b); da=sub(F(a+e,b),F(a-e,b)); db=sub(F(a,b+e),F(a,b-e)); n=norm(cross(da,db))
        if dot(n,out)<0: n=(-n[0],-n[1],-n[2])
        return n
def proj(c,F,out):
    """surface map (a,b)->(point,normal) for a projection F of car c; out = rough outward direction"""
    def P(a,b,off=0):
        p=F(a,b); n=c.nrm(F,a,b,out); return add(p,n,off)
    P.N=lambda a,b: c.nrm(F,a,b,out); P.F=F; return P
# ---- detail builders (all in projection parameters (a,b): front/rear (x,y), side (z,y), top (z,x)) ----
def rpatch(M,P,ctr,outline,off,nr=5,r0=0,r1=1,flip=False):
    """radial patch: rings from the centre out to the outline (star-shaped), lifted off the surface by off"""
    rows=[]
    for k in range(nr+1):
        r=r0+(r1-r0)*k/nr
        rows.append([P(ctr[0]+(q[0]-ctr[0])*r,ctr[1]+(q[1]-ctr[1])*r,off) for q in outline+[outline[0]]])
    M.grid(rows,flip=flip)
    return rows
def wall(M,P,ctr,outline,o0,o1,r=1,flip=False):
    n=len(outline); O=[outline[i%n] for i in range(n+1)]
    keep=[not (O[i][0]<.001 and O[i+1][0]<.001) for i in range(n)]   # no wall along the centre line (a fin on the mirror plane)
    if all(keep): runs=[list(range(n+1))]
    else:
        s=keep.index(False); runs=[]; cur=None
        for d in range(1,n+1):
            i=(s+d)%n
            if keep[i]:
                if cur is None: cur=[i]
                cur.append(i+1)
            elif cur: runs.append(cur); cur=None
        if cur: runs.append(cur)
    for run in runs:
        rows=[[P(ctr[0]+(O[i][0]-ctr[0])*r,ctr[1]+(O[i][1]-ctr[1])*r,o) for i in run] for o in (o0,o1)]
        M.grid(rows,flip=flip)
def ribbon(M,P,pts,w,off,flip=False):
    """flat band along a parameter polyline, w = half-width in parameter units"""
    L=[];R=[]
    for i,p in enumerate(pts):
        a=pts[max(0,i-1)]; b=pts[min(len(pts)-1,i+1)]; t=(b[0]-a[0],b[1]-a[1]); l=math.hypot(*t) or 1; nx,ny=-t[1]/l,t[0]/l
        L.append(P(p[0]+nx*w,p[1]+ny*w,off)); R.append(P(p[0]-nx*w,p[1]-ny*w,off))
    M.grid([L,R],flip=flip)
def bar(M,P,a0,b0,a1,b1,w,d,off=0):
    """thin bar standing on the surface from (a0,b0) to (a1,b1), w wide (across, parameter units), d proud"""
    p0=P(a0,b0,off); p1=P(a1,b1,off); n=P.N((a0+a1)/2,(b0+b1)/2); ax=sub(p1,p0); L=math.sqrt(dot(ax,ax)) or 1; u=(ax[0]/L,ax[1]/L,ax[2]/L)
    v=norm(cross(n,u)); c=add(lerp(p0,p1,.5),n,d/2)
    M.box(c,(u[0]*L/2,u[1]*L/2,u[2]*L/2),(v[0]*w/2,v[1]*w/2,v[2]*w/2),(n[0]*d/2,n[1]*d/2,n[2]*d/2))
def circle(c,r,n=20,ry=None,a0=0,a1=2*PI):
    ry=ry or r; return [(c[0]+r*math.cos(a0+(a1-a0)*i/n),c[1]+ry*math.sin(a0+(a1-a0)*i/n)) for i in range(n)]
def roundpoly(pts,rad=.02,seg=1):
    """clipped corners for a polygon outline"""
    rad*=.7
    out=[]; n=len(pts)
    for i in range(n):
        p=pts[i]; a=pts[i-1]; b=pts[(i+1)%n]
        if p[0]<.001: out.append(p); continue      # on the centre line: nothing to clip, the other half follows
        da=(a[0]-p[0],a[1]-p[1]); db=(b[0]-p[0],b[1]-p[1]); la=math.hypot(*da) or 1; lb=math.hypot(*db) or 1
        r=min(rad,la*.45,lb*.45); pa=(p[0]+da[0]/la*r,p[1]+da[1]/la*r); pb=(p[0]+db[0]/lb*r,p[1]+db[1]/lb*r)
        for k in range(seg+1):
            t=k/seg; q0=(pa[0]+(p[0]-pa[0])*t,pa[1]+(p[1]-pa[1])*t); q1=(p[0]+(pb[0]-p[0])*t,p[1]+(pb[1]-p[1])*t)
            out.append((q0[0]+(q1[0]-q0[0])*t,q0[1]+(q1[1]-q0[1])*t))
    return out
def inpoly(pt,poly):
    x,y=pt; c=False
    for i in range(len(poly)):
        a=poly[i]; b=poly[i-1]
        if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: c=not c
    return c
def span(poly,x=None,y=None):
    """intersections of a vertical (x=) or horizontal (y=) line with the polygon -> (lo,hi)"""
    hits=[]
    for i in range(len(poly)):
        a=poly[i]; b=poly[i-1]
        if x is not None and (a[0]-x)*(b[0]-x)<0: t=(x-a[0])/(b[0]-a[0]); hits.append(a[1]+(b[1]-a[1])*t)
        if y is not None and (a[1]-y)*(b[1]-y)<0: t=(y-a[1])/(b[1]-a[1]); hits.append(a[0]+(b[0]-a[0])*t)
    return (min(hits),max(hits)) if len(hits)>=2 else None
def lamp(car,P,lbl,name,outline,ctr,elems,lens='lens',bezel='chrome',house='black',lift=.016):
    """lamp unit: housing on the body, bezel ring, emitters (projector discs / LED strips), clear lens with a side wall"""
    part=lbl
    Mh=Mesh(name+'_h',part+'|'+house,smooth=50); rpatch(Mh,P,ctr,outline,.003,nr=4)
    Mb=Mesh(name+'_b',part+'|'+bezel,smooth=50); rpatch(Mb,P,ctr,outline,.006,nr=1,r0=.9,r1=1.0); wall(Mb,P,ctr,outline,.0,lift,1.0)
    for e in elems:
        if e[0]=='proj':      # projector: chrome cup ring, bright lens disc
            _,c,r=e[:3]; em=e[3] if len(e)>3 else 'light'
            Mr=Mesh(name+'_pr%d'%len(PIECES),part+'|chrome',smooth=50); rpatch(Mr,P,c,circle(c,r*1.45,24),.008,nr=1,r0=.69,r1=1)
            Md=Mesh(name+'_pd%d'%len(PIECES),part+'|'+em,smooth=50); rpatch(Md,P,c,circle(c,r,24),.009,nr=2)
        elif e[0]=='strip':   # LED strip along a polyline
            _,pts,w=e[:3]; em=e[3] if len(e)>3 else 'drl'
            Ms=Mesh(name+'_s%d'%len(PIECES),part+'|'+em,smooth=False); ribbon(Ms,P,pts,w,.009)
        elif e[0]=='blk':     # inner black blade / reflector divider
            _,pts,w=e[:3]; Mk=Mesh(name+'_k%d'%len(PIECES),part+'|black',smooth=False); ribbon(Mk,P,pts,w,.007)
        elif e[0]=='fill':    # emitter panel filling an outline
            _,o,c,em=e[:4]; Mf=Mesh(name+'_f%d'%len(PIECES),part+'|'+em,smooth=False); rpatch(Mf,P,c,o,.008,nr=2)
    Ml=Mesh(name+'_l',part+'|'+lens,smooth=60); rpatch(Ml,P,ctr,outline,lift,nr=5)
def grille(car,P,part,name,outline,ctr,kind,pitch=.05,frame='chrome',bars='chrome',back='black',fw=.014,lift=.004):
    if min(q[0] for q in outline)<.001: ctr=(0,ctr[1])   # centred grille: no frame strip down the middle
    Mb=Mesh(name+'_bg',part+'|'+back,smooth=40); rpatch(Mb,P,ctr,outline,lift,nr=4)
    fh=lift+(.03 if part=='nose' else .022)   # the surround stands well proud: a real 3D frame
    Mf=Mesh(name+'_fr',part+'|'+frame,smooth=40); rpatch(Mf,P,ctr,outline,fh,nr=1,r0=1-fw/.25,r1=1.0); wall(Mf,P,ctr,outline,0,fh,1.0); wall(Mf,P,ctr,outline,lift,fh,1-fw/.25)
    Ms=Mesh(name+'_br',part+'|'+bars,smooth=30)
    xs=[q[0] for q in outline]; ys=[q[1] for q in outline]
    if kind=='v':
        x=pitch/2
        while x<max(xs)-.01:
            sp=span(outline,x=x)
            if sp: bar(Ms,P,x,sp[0]+.012,x,sp[1]-.012,.012 if part=='nose' else .008,.022 if part=='nose' else .012,lift)
            x+=pitch
    elif kind=='h':
        y=min(ys)+pitch/2
        while y<max(ys)-.01:
            sp=span(outline,y=y)
            if sp: bar(Ms,P,max(0,sp[0]),y,sp[1]-.012,y,.011,.02,lift)
            y+=pitch
    elif kind=='mesh':   # staggered diamonds
        j=0; y=min(ys)+pitch*.6
        while y<max(ys)-.01:
            x=(pitch/2 if j%2 else 0)+.0
            while x<max(xs):
                if inpoly((x,y),outline) and inpoly((x+pitch*.4,y),outline) and inpoly((max(0,x-pitch*.4),y),outline):
                    d=[(x-pitch*.36,y),(x,y-pitch*.3),(x+pitch*.36,y),(x,y+pitch*.3)]
                    if x<pitch*.2: d=[(0,y-pitch*.3),(x+pitch*.36,y),(0,y+pitch*.3)] if x<.001 else d
                    rpatch(Ms,P,(x,y),d,lift+.014,nr=1); wall(Ms,P,(x,y),d,lift,lift+.014)
                x+=pitch
            y+=pitch*.62; j+=1
def tube3(M,pts,r,seg=8): M.tube(pts,r,seg)
def mirror_pod(car,name,z0,col='paint'):
    """door mirror: base on the door top just behind the A-pillar foot, short arm, lofted pod with glass facing back"""
    y0=car.H(z0)-.045; x0=car.X(z0,y0); base=(x0-.01,y0+.005,z0)
    Mb=Mesh(name+'_base','door|black',smooth=40)
    Mb.box((x0+.015,y0+.03,z0),(.03,0,0),(0,.035,0),(0,0,.07))
    Mb.box((x0+.075,y0+.065,z0-.01),(.05,0,0),(0,.012,0),(0,0,.025))
    # housing: a wedge with clipped corners, thicker at the glass side, running to a sharper outer end
    c=(x0+.17,y0+.09,z0-.03); Mp=Mesh(name+'_pod','door|'+col,smooth=20); R=[]
    for dx,sy,zf in ((-.095,.040,.055),(-.075,.050,.085),(.055,.046,.070),(.095,.030,.030)):
        k=.016; R.append([(c[0]+dx,c[1]+y,c[2]+z) for y,z in ((-sy,-.045),(-sy,zf*.55),(-sy*.45,zf),(sy*.35,zf*.92),(sy,zf*.35),(sy,-.045))])
    for A_,B_ in zip(R,R[1:]):
        for i in range(6): j=(i+1)%6; Mp.f([A_[i],A_[j],B_[j],B_[i]])
    Mp.f(list(reversed(R[0]))); Mp.f(R[-1])
    Mg=Mesh(name+'_gl','door|chrome',smooth=False)
    Mg.f([(c[0]-.085,c[1]-.038,c[2]-.047),(c[0]+.082,c[1]-.028,c[2]-.047),(c[0]+.082,c[1]+.028,c[2]-.047),(c[0]-.085,c[1]+.038,c[2]-.047)])
def handle(car,name,z,y,part='door',mat='chrome',L=.15):
    P=proj(car,car.side,(1,0,0)); M=Mesh(name,part+'|'+mat,smooth=40,mods=(('bev',.006,1),)); bar(M,P,z-L/2,y,z+L/2,y,.020,.012,.0)
    Mr=Mesh(name+'r',part+'|black',smooth=False); rpatch(Mr,P,(z,y-.004),roundpoly([(z-L/2-.01,y-.03),(z+L/2+.01,y-.03),(z+L/2+.01,y+.022),(z-L/2-.01,y+.022)],.02),.0015,nr=2)
def build_body(c,windows,pillar='black',dlo=None,belt=None):
    """skin + greenhouse + floors + wells, labelled into the panels"""
    k=c.k; GW,GD=.004,.0035
    ZL=[(c.zN,'all'),(c.zT,'all'),(c.zD0,'side'),(c.zD1,'side'),(c.zM,'side'),(c.zA+.03,'in'),(c.zC-.03,'in')]
    ex=[]
    for ac in (c.wz,-c.wz): ex+=[ac-c.AR,ac+c.AR,ac-c.AR-.003,ac+c.AR+.003,ac-c.AT,ac+c.AT]
    for q in (.10,.42,.5): ex.append(c.zF-q)
    for q in (.09,.12,.34,.42,.5): ex.append(c.zR+q)
    for q in (.5,.66,.55,.75): ex+=[c.wz-q,-c.wz+q]
    for z0,_ in ZL: ex+=[z0-GW,z0,z0+GW]
    ex+=[c.zA,c.zC]
    ZS=zs(c.zR,c.zF,.06,ex)
    FT=[.8035,.8,.7965,.65,.5,.4,.2,0]; XB={.5:c.W*c.FX,.4:c.W*(c.FX-.08)}   # XB: these two rows run at fixed widths - along the fold of the faces and the edges of the bonnet's raised middle
    SB=[2,3,3]; NV=sum(SB)+2
    def sec(z):
        lo=c.lo(z); p=c.pts(z); ys=[p[0][1]]
        for (a,b),n in zip(zip(p,p[1:]),SB+[1,1]): ys+=[a[1]+(b[1]-a[1])*q/n for q in range(1,n+1)]
        r=[(c.X(z,max(y,lo)),max(y,lo),z) for y in ys]
        A=c.A(z)
        for f in FT: x=XB.get(f,A*f); r.append((x,c.Y(z,x),z))
        return r
    cols=[sec(z) for z in ZS]; rows=[[q[j] for q in cols] for j in range(len(cols[0]))]
    NR=len(rows); NZ=len(ZS); JF=NV+1+FT.index(.8)
    def hole(j,i):
        if j<NV: return False
        q=[rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]]; z=(q[0][2]+q[1][2])/2
        if not (c.zC<z<c.zA): return False
        wb=c.foot(z)[0]-.025
        return all(abs(p[0])<wb for p in q)
    def gline(z,j):
        for z0,kd in ZL:
            if abs(z-z0)<1e-4:
                if kd=='all': return True
                if kd=='side': return j<=JF-1
                if kd=='in': return j>=JF
        return False
    hood_rng=lambda z: c.zA+.03<=z<=c.zN
    trunk_rng=lambda z: c.zT<=z<=c.zC-.03
    mv=[]
    for i,z in enumerate(ZS):
        for j in range(NR):
            if gline(z,j) or (j==JF and (hood_rng(z) or trunk_rng(z))): mv.append((j,i))
    def gn(j,i):
        a=rows[max(0,j-1)][i]; b=rows[min(NR-1,j+1)][i]; cc=rows[j][max(0,i-1)]; d=rows[j][min(NZ-1,i+1)]
        n=norm(cross(sub(b,a),sub(d,cc))); p=rows[j][i]
        return n if dot(n,(p[0],p[1]-.55,0))>0 else (-n[0],-n[1],-n[2])
    NN={q:gn(*q) for q in mv}
    for (j,i) in mv: rows[j][i]=add(rows[j][i],NN[(j,i)],-GD)
    def part_of(j,z,x):
        top=j>=NV and abs(x)<c.A(z)*.8
        if z>c.zN: return 'nose'
        if z<c.zT: return 'tail'
        if top and z>=c.zA: return 'hood'
        if top and z<=c.zC: return 'trunk'
        if z>=c.zD0: return 'fender'
        if z>=c.zD1: return 'door'
        return 'quarter'
    def lab(j,i,cn):
        if hole(j,i): return None
        z=cn[2]; pt=part_of(j,z,cn[0])
        for z0,kd in ZL:
            if z0-GW-1e-4<=z<=z0+GW+1e-4 and ((kd=='all') or (kd=='side' and j<=JF-2) or (kd=='in' and j>=JF-1)):
                return pt+'|trim'
        if JF-1<=j<=JF and (hood_rng(z) or trunk_rng(z)): return pt+'|trim'
        return pt+'|paint'
    # the panel a groove cell belongs to: split exactly on the groove centre
    g=Grid(c.key+'skin',rows,flip=True)
    def lab2(j,i,cn):
        l=lab(j,i,cn)
        if l and l.endswith('|trim'):
            z=cn[2]
            for z0,_ in ZL:
                if abs(z-z0)<GW+1e-4: return part_of(j,z0+(GW/2 if z>z0 else -GW/2),cn[0])+'|trim'
        return l
    g.crease=9; g.label(lab2)
    # caps
    for z,pt in ((c.zF,'nose'),(c.zR,'tail')):
        # end face as a real surface (rows = the section's own heights, so it meets the skin exactly); endshape() later
        # bends it into a sculpted bumper face
        s=sec(z); xl=[0,.12,.24,.36,c.W*c.FX,.55,.66,.76,.9]; g_=Grid(c.key+'cap_'+pt,[[(min(u,q[0]) if u<.9 else q[0],q[1],z) for u in xl] for q in s],flip=z<0)
        g_.crease=9; g_.label(lambda j,i,cn,pt=pt: pt+'|paint')
    # arch lips and wells
    for ac,pt in ((c.wz,'fender'),(-c.wz,'quarter')):
        arch(c.key,pt,pt+'|paint',pt+'|well',c.X,lambda z: c.pts(z)[3][1],c.A(ac),ac,c.AC,c.AR,c.sill)
    # floors (under tray)
    for z0,z1,pt in ((c.zD0,c.zF-.15,'floorF'),(c.zD1,c.zD0,'floorM'),(c.zR+.15,c.zD1,'floorR')):
        M=Mesh(c.key+pt,pt+'|well',smooth=False); x1=c.A(0)-.16
        M.f([(0,.29,z0),(0,.29,z1),(x1,.29,z1),(x1,.29,z0)])
    # ---- greenhouse ----
    WIN=windows
    TH=sorted(set([round(v,6) for v in (0,.04*PI,.08*PI,.12*PI,.155*PI,.165*PI,.24*PI,.32*PI,.41*PI,.5*PI)]+[round(v,6) for w in WIN for v in w[2:4]]))
    GZ=zs(c.zC,c.zA,.07,[v for w in WIN for v in w[:2]]+[c.zB,c.zB-.0001]+[q[0] for q in c.roof])
    thE=.155*PI
    def inwin(j,i):
        t=(TH[j]+TH[j+1])/2; z=(GZ[i]+GZ[i+1])/2
        return any(w[0]<z<w[1] and w[2]<t<w[3] for w in WIN)
    def gpart(z,t):
        if z<c.zB: return 'rearWin'
        return 'window' if t<thE-1e-6 else 'cabin'
    P0=[[c.gh(z,t,0) for z in GZ] for t in TH]; P1=[[c.gh(z,t,-.022) for z in GZ] for t in TH]
    def glab(j,i,cn):
        if inwin(j,i): return None
        t=(TH[j]+TH[j+1])/2; z=(GZ[i]+GZ[i+1])/2; pt=gpart(z,t)
        if pillar and t<thE and any(lo_<z<hi_ for lo_,hi_ in pillar): return pt+'|piano'
        return pt+'|paint'
    g_=Grid(c.key+'gh',P0,flip=True); g_.crease=11; g_.label(glab)
    gl_=Grid(c.key+'liner',P1,flip=False); gl_.ref=(c.key+'gh',-.022); gl_.label(lambda j,i,cn: None if inwin(j,i) else gpart((GZ[i]+GZ[i+1])/2,(TH[j]+TH[j+1])/2)+'|cab')
    NJ,NI=len(TH)-1,len(GZ)-1; seals={}
    for j in range(NJ):
        for i in range(NI):
            if not inwin(j,i): continue
            for dj,di,e in ((-1,0,((j,i),(j,i+1))),(1,0,((j+1,i),(j+1,i+1))),(0,-1,((j,i),(j+1,i))),(0,1,((j,i+1),(j+1,i+1)))):
                jj,ii=j+dj,i+di
                if 0<=jj<NJ and 0<=ii<NI and not inwin(jj,ii):
                    (a_,b_)=e; pt=gpart((GZ[a_[1]]+GZ[b_[1]])/2,(TH[a_[0]]+TH[b_[0]])/2)
                    M=seals.get(pt) or seals.setdefault(pt,Mesh(c.key+'seal_'+pt,pt+'|seal',smooth=40))
                    M.f([P0[a_[0]][a_[1]],P0[b_[0]][b_[1]],P1[b_[0]][b_[1]],P1[a_[0]][a_[1]]])
    for q,w in enumerate(WIN):   # glass with rounded corners inside a black frit band
        pt=gpart((w[0]+w[1])/2,(w[2]+min(w[3],PI/2))/2)
        round_glass(c.key+'glass%d'%q,c.gh,w,pt+'|glass',pt+'|piano',r=.03 if w[2]<.1 else .05)
    # chrome / black window surround (DLO) and beltline
    if dlo:
        for w in WIN:
            if w[3]>thE: continue
            pts=[c.gh(z,w[3]+.004,.006) for z in zs(w[0],w[1],.04)]
            M=Mesh(c.key+'dlo%d'%len(PIECES),gpart((w[0]+w[1])/2,0)+'|'+dlo,smooth=True); M.tube(pts,.007,6)
    if belt:
        for z0,z1,pt in ((max(c.zD1,c.zC+.05),c.zD0-.02,'door'),(c.zC+.05,c.zD1,'quarter')):
            if z1<=z0: continue
            pts=[c.gh(z,0,.004) for z in zs(z0,z1,.05)]
            M=Mesh(c.key+'belt_'+pt,pt+'|'+belt,smooth=True); M.tube(pts,.008,6)
    return dict(ZS=ZS,thE=thE)
def rocker(c,mat='black'):
    # black sill between the arches: a flat step with a chamfered top edge (split on the door shut lines)
    for z0,z1,pt in ((c.zD0+.008,c.wz-c.AR-.07,'fender'),(c.zD1+.008,c.zD0-.008,'door'),(-c.wz+c.AR+.07,c.zD1-.008,'quarter')):
        if z1<=z0: continue
        M=Mesh(c.key+'rock_'+pt,pt+'|'+mat,smooth=20); Z=zs(z0,z1,.09)
        prof=((.300,-.03),(.300,.022),(.372,.022),(.392,.001)); rows=[[(c.X(z,y)+d,y,z) for z in Z] for y,d in prof]; M.grid(rows,flip=True)
        for z in (z0,z1): M.f([(c.X(z,y)+d,y,z) for y,d in prof])
def endshape(c):
    """sculpt the nose and tail: the last LZ of the car is bent so the end faces fold back at the corners (plan),
    the face above the bumper leans back and the bottom tucks under. Applied to every piece of the car, so lamps and grilles follow the surface."""
    P=c.P; LZ=.6; W=c.W; xf=W*c.FX
    def rf(x,y):   # front: flat middle, corners swept back from a fold; the face above the bumper leans back, the chin tucks under
        return P.get('pf',.17)*max(0,x-xf)/(W-xf)+.02*x/W+P.get('lf',.34)*max(0,y-c.Y2)+P.get('cf',.38)*max(0,c.Y1-y)
    def rr(x,y):   # rear: the same, with a shelf under the lip
        return P.get('pr',.13)*max(0,x-xf)/(W-xf)+P.get('lr',.16)*max(0,y-c.Y2)+P.get('cr',.75)*max(0,c.Y1-y)
    def f(p):
        x,y,z=p
        if z>c.zF-LZ: t_=(z-(c.zF-LZ))/LZ; z-=rf(abs(x),y)*t_*t_
        elif z<c.zR+LZ: t_=((c.zR+LZ)-z)/LZ; z+=rr(abs(x),y)*t_*t_
        return (x,y,z)
    for Q in PIECES:
        if not Q.key.startswith(c.key): continue
        if Q.kind=='grid': Q.rows=[[f(q) for q in r] for r in Q.rows]
        else: Q.V=[f(q) for q in Q.V]
def bumper_lip(c,P,part,K,w,y0=.305,y1=.335,d=.035,mat='black'):
    """a solid lip / splitter along the bottom of the bumper (stands d proud, with side walls)"""
    xs=[x for x in (0,.2,c.W*c.FX,.55,.66,.76) if x<w-.02]+[w]
    M=Mesh(K+'lip',part+'|'+mat,smooth=20); M.grid([[P(x,y,o) for x in xs] for y,o in ((y0,0),(y0,d),(y1-.006,d),(y1,0))],flip=part=='tail')
    M.f([P(w,y,o) for y,o in ((y0,0),(y0,d),(y1-.006,d),(y1,0))])
