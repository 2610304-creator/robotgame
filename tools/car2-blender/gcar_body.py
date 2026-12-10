# Mass-production cars: a parametric car body in Blender (right half, car space), cut at build time into the game's
# transforming panels (every cell / piece is labelled 'part|material'). Each style (g1..g5) gives its own proportions,
# roof line, window graphic, lamps, grille, tail lamps and wheels (gcar_styles.py).
# Panels: nose (front fascia), hood, fender, door, window (door glass), cabin (windscreen + roof), rearWin (rear glass
# + C-pillar), quarter, trunk, tail (rear fascia), floorF / floorM / floorR (underbody + cabin interior).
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
class Car:
    def __init__(s,key,P):
        s.key=key; s.P=P; k=s.k=P['k']
        s.zF=P['zF']*k; s.zR=P['zR']*k; s.W=P['W']; s.yc=P['yc']; s.n=P['n']; s.tuck=P.get('tuck',.05); s.sill=.3
        s.wz=1.45*k; s.AC=.42; s.AR=.47
        s.Hf=pchip([(z*k,h) for z,h in P['H']])
        s.bk=P.get('back',.2); s.zA=P['zA']*k; s.zC=(P['zC']-s.bk)*k; s.zB=-.6*k; s.zN=2.05*k; s.zT=-2.05*k; s.zD0=.62*k; s.zD1=-.72*k
        s.zM=P.get('bp',-.04)*k        # B-pillar / rear-door line
        rl=[((z-s.bk*clamp((-.6-z)/.6,0,1))*k,h if h<=1.2 else 1.2+(h-1.2)*P.get('rlk',.72)) for z,h in P['RL'][1:-1]]   # lower, flatter roof; long raked rear glass (C-pillar base over the rear wheel)
        s.RLf=pchip([(s.zA,s.H(s.zA)-.045)]+rl+[(s.zC,s.H(s.zC)-.045)])
        s.wt=P.get('wt',.62)
    def A(s,z):
        P=s.P; a=s.W+P.get('flF',.03)*gs(z,s.wz,.45)+P.get('flR',.04)*gs(z,-s.wz,.5)-P.get('waist',.0)*gs(z,-.1*s.k,.7)
        rf=P.get('rfA',.14); ef=z-(s.zF-rf)
        if ef>0: a-=rf-math.sqrt(max(0,rf*rf-ef*ef))
        rr=P.get('rrA',.12); er=(s.zR+rr)-z
        if er>0: a-=rr-math.sqrt(max(0,rr*rr-er*er))
        return a
    def H(s,z):
        P=s.P; h=s.Hf(z)+P.get('duck',.022)*ss(s.zR+.6,s.zR+.1,z)   # trunk lid kicks up into an integrated lip
        rf=P.get('rfH',.14); ef=z-(s.zF-rf)
        if ef>0: h-=rf-math.sqrt(max(0,rf*rf-ef*ef))
        rr=P.get('rrH',.1); er=(s.zR+rr)-z
        if er>0: h-=rr-math.sqrt(max(0,rr*rr-er*er))
        return h
    def crown(s,z,x):
        P=s.P; c=P.get('crown',.015)*(1-min(1,abs(x)/max(.3,s.A(z)))**2)
        if P.get('bulge') and z>s.zA:  # bonnet power bulge between two creases
            c+=P['bulge']*gs(abs(x),0,.28)*ss(s.zA,s.zA+.4,z)*ss(s.zF-.05,s.zF-.45,z)
        return c
    def char(s,z,y):  # side character line: a crisp shoulder crease and a lower sculpted swage
        P=s.P; yl=P.get('yl',s.yc-.1); d=P.get('dl',.012)
        fade=ss(s.zR+.15,s.zR+.45,z)*ss(s.zF-.1,s.zF-.4,z)
        return (d*math.exp(-(((y-yl)/.03)**2))-P.get('dent',.012)*math.exp(-(((y-(yl-.17))/.07)**2))*ss(-1.0*s.k,-.4*s.k,z)*ss(1.1*s.k,.5*s.k,z))*fade
    def X(s,z,y):
        A=s.A(z)+s.char(z,y); H=s.H(z)
        if y>=s.yc:
            t=min(1,(y-s.yc)/max(.05,H-s.yc)); return A*math.pow(max(0,1-t**s.n),1/s.n)
        return A-s.tuck*((s.yc-y)/(s.yc-s.sill))**2
    def Y(s,z,x):
        A=s.A(z); H=s.H(z); t=min(1,abs(x)/A)
        return s.yc+(H-s.yc)*math.pow(max(0,1-t**s.n),1/s.n)+s.crown(z,x)
    def lo(s,z):
        for ac in (s.wz,-s.wz):
            d=abs(z-ac)
            if d<=s.AR: return s.AC+math.sqrt(s.AR*s.AR-d*d)
        return s.sill
    def RL(s,z): return s.RLf(z)
    def foot(s,z):
        # greenhouse foot: a little inboard of the body side, well inboard at the C-pillar (sail sits on the rear shoulder)
        P=s.P; xb=s.X(z,s.H(z)-.045)-P.get('gin',.02)-P.get('ginR',.09)*ss(s.zB+.15,s.zC+.25,z)
        return xb,min(s.Y(z,xb),s.H(z))-.006
    def wtop(s,z):   # roof width in plan: narrows toward the rear glass and a little toward the windscreen
        P=s.P; return s.wt*(1-P.get('tapR',.18)*ss(s.zB+.3,s.zB-.3,z)*(1-.65*ss(s.zC+.5,s.zC,z))-P.get('tapF',.05)*ss(s.zB+.8,s.zA,z))   # narrowest at the top of the rear glass, wide again at its base
    def gh(s,z,th,off=0):
        wf,hb=s.foot(z); h=max(0,s.RL(z)-hb)+off; c=0.0 if abs(th-PI/2)<1e-4 else math.cos(th); sn=math.sin(th); n=s.P.get('ghn',5.5)   # exact centre line (no gap between the halves)   # boxy section: upright glass, flat roof
        ex=math.copysign(abs(c)**(2/n),c); ey=abs(sn)**(2/n); wb=wf; w=wb+(s.wtop(z)-wb)*ey+off
        return (w*ex,hb+h*ey,z)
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
def roundpoly(pts,rad=.02,seg=3):
    """rounded corners for a polygon outline"""
    out=[]; n=len(pts)
    for i in range(n):
        p=pts[i]; a=pts[i-1]; b=pts[(i+1)%n]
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
                    rpatch(Ms,P,(x,y),[q for q in d],lift+.014,nr=1)
                x+=pitch
            y+=pitch*.62; j+=1
def tube3(M,pts,r,seg=8): M.tube(pts,r,seg)
def mirror_pod(car,name,z0,col='paint'):
    """door mirror: base on the door top just behind the A-pillar foot, short arm, lofted pod with glass facing back"""
    y0=car.H(z0)-.045; x0=car.X(z0,y0); base=(x0-.01,y0+.005,z0)
    Mb=Mesh(name+'_base','door|black',smooth=40)
    Mb.box((x0+.015,y0+.03,z0),(.03,0,0),(0,.035,0),(0,0,.07))
    Mb.box((x0+.075,y0+.065,z0-.01),(.05,0,0),(0,.012,0),(0,0,.025))
    c=(x0+.17,y0+.085,z0-.03); Mp=Mesh(name+'_pod','door|'+col,smooth=True)
    R=[]
    for k,(dx,sy,sz) in enumerate([(-.09,.035,.05),(-.07,.05,.07),(-.03,.058,.085),(.03,.058,.085),(.07,.05,.07),(.09,.032,.045)]):
        R.append([(c[0]+dx,c[1]+sy*math.sin(2*PI*i/12),c[2]+.01+sz*math.cos(2*PI*i/12)) for i in range(12)])
    for A_,B_ in zip(R,R[1:]):
        for i in range(12):
            j=(i+1)%12; Mp.f([A_[i],A_[j],B_[j],B_[i]])
    Mp.f(list(reversed(R[0]))); Mp.f(R[-1])
    Mg=Mesh(name+'_gl','door|chrome',smooth=False)
    Mg.f([(c[0]-.075,c[1]-.04,c[2]-.06),(c[0]+.075,c[1]-.04,c[2]-.06),(c[0]+.075,c[1]+.04,c[2]-.06),(c[0]-.075,c[1]+.04,c[2]-.06)])
def handle(car,name,z,y,part='door',mat='chrome',L=.15):
    P=proj(car,car.side,(1,0,0)); M=Mesh(name,part+'|'+mat,smooth=40,mods=(('bev',.006,1),)); bar(M,P,z-L/2,y,z+L/2,y,.026,.018,.0)
    Mr=Mesh(name+'r',part+'|black',smooth=False); rpatch(Mr,P,(z,y-.004),roundpoly([(z-L/2-.01,y-.03),(z+L/2+.01,y-.03),(z+L/2+.01,y+.022),(z-L/2-.01,y+.022)],.02),.0015,nr=2)
def build_body(c,windows,pillar='black',dlo=None,belt=None):
    """skin + greenhouse + floors + wells, labelled into the panels"""
    k=c.k; GW,GD=.004,.0035
    ZL=[(c.zN,'all'),(c.zT,'all'),(c.zD0,'side'),(c.zD1,'side'),(c.zM,'side'),(c.zA+.03,'in'),(c.zC-.03,'in')]
    ex=[]
    for ac in (c.wz,-c.wz): ex+=[ac-c.AR,ac+c.AR,ac-c.AR-.003,ac+c.AR+.003]
    for z0,_ in ZL: ex+=[z0-GW,z0,z0+GW]
    ex+=[c.zA,c.zC]
    ZS=zs(c.zR,c.zF,.05,ex); NV=10
    FT=[.92,.88,.84,.8035,.8,.7965,.74,.64,.52,.38,.24,.12,0]
    def sec(z):
        lo=c.lo(z); yb=c.H(z)-.05; r=[]
        for q in range(NV+1):
            t=q/NV; y=lo+(yb-lo)*(1-(1-t)**1.15); r.append((c.X(z,y),y,z))
        A=c.A(z)
        for f in FT:
            x=A*f; r.append((x,c.Y(z,x),z))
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
                if kd=='side': return j<=NV+3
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
            if z0-GW-1e-4<=z<=z0+GW+1e-4 and ((kd=='all') or (kd=='side' and j<=NV+2) or (kd=='in' and j>=JF-1)):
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
    g.label(lab2)
    # caps
    for z,pt in ((c.zF,'nose'),(c.zR,'tail')):
        # end face as a real surface (rows = the section's own heights, so it meets the skin exactly); endshape() later
        # bends it into a sculpted bumper face
        s=sec(z); NU=12; g_=Grid(c.key+'cap_'+pt,[[(q[0]*u/NU,q[1],z) for u in range(NU+1)] for q in s],flip=z<0)
        g_.label(lambda j,i,cn,pt=pt: pt+'|paint')
    # arch lips and wells
    for ac,pt in ((c.wz,'fender'),(-c.wz,'quarter')):
        L=Mesh(c.key+'lip_'+pt,pt+'|paint',smooth=40); R=[]
        for z in zs(ac-c.AR+.004,ac+c.AR-.004,.025):
            y=c.lo(z); x=c.X(z,y); r=norm((0,y-c.AC,z-ac))
            R.append([(x,y,z),add((x-.006,y,z),r,.005),add((x-.022,y,z),r,.009),add((x-.05,y,z),r,.011)])
        L.grid([list(q) for q in zip(*R)])
        Wm=Mesh(c.key+'well_'+pt,pt+'|well',smooth=True)
        Wm.lathe([(c.AR-.012,c.A(ac)-.05),(c.AR-.012,c.A(ac)-.42)],20,(0,c.AC,ac),'x',a0=-PI/2-.1,a1=PI/2+.1,closed=False)
        Wm.f([(c.A(ac)-.42,c.AC+(c.AR-.012)*math.cos(-PI/2-.1+(PI+.2)*i/20),ac+(c.AR-.012)*math.sin(-PI/2-.1+(PI+.2)*i/20)) for i in range(21)])
    # floors (under tray)
    for z0,z1,pt in ((c.zD0,c.zF-.15,'floorF'),(c.zD1,c.zD0,'floorM'),(c.zR+.15,c.zD1,'floorR')):
        M=Mesh(c.key+pt,pt+'|well',smooth=False); x1=c.A(0)-.16
        M.f([(0,.29,z0),(0,.29,z1),(x1,.29,z1),(x1,.29,z0)])
    # ---- greenhouse ----
    WIN=windows
    TH=sorted(set([round(.5*PI*q/12,6) for q in range(13)]+[round(v,6) for w in WIN for v in w[2:4]]+[round(.155*PI,6)]))
    GZ=zs(c.zC,c.zA,.05,[v for w in WIN for v in w[:2]]+[c.zB,c.zB-.0001])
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
    Grid(c.key+'gh',P0,flip=True).label(glab)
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
        round_glass(c.key+'glass%d'%q,c.gh,w,pt+'|glass',pt+'|piano',r=.06 if w[2]<.1 else .12)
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
    # black sill trim on the skin between the arches (split on the door shut lines)
    P=proj(c,c.side,(1,0,0))
    for z0,z1,pt in ((c.zD0+.008,c.wz-c.AR-.01,'fender'),(c.zD1+.008,c.zD0-.008,'door'),(-c.wz+c.AR+.01,c.zD1-.008,'quarter')):
        if z1<=z0: continue
        M=Mesh(c.key+'rock_'+pt,pt+'|'+mat,smooth=40); pts=[(z,.345) for z in zs(z0,z1,.08)]
        ribbon(M,P,pts,.032,.006); wall(M,lambda a,b,o: P(a,b,o),(sum(q[0] for q in pts)/len(pts),.345),[(z0,.313),(z1,.313),(z1,.377),(z0,.377)],0,.006)
def interior(c,seat='seat'):
    k=c.k; zf=c.zA-.95*k; zr=c.zB+.15
    M=Mesh(c.key+'int','floorM|'+seat,smooth=40,mods=(('bev',.02,1),))
    for z,(w,h) in ((zf,(.42,.5)),(zr,(.66,.46))):
        x=.38 if w<.5 else .33
        M.box((x,.5,z),(w/2,0,0),(0,.05,0),(0,0,.24))
        M.box((x,.5+h/2,z-.24),(w/2-.02,0,0),(0,h/2,0),(0,0,.05))
        if w<.5: M.box((x,.5+h+.07,z-.26),(.12,0,0),(0,.06,0),(0,0,.04))
    D_=Mesh(c.key+'dash','floorM|cab',smooth=40); D_.box((.36,.82,c.zA-.28*k),(.36,0,0),(0,.1,0),(0,0,.16))
    D_.box((.03,.7,c.zA-.6*k),(.03,0,0),(0,.07,0),(0,0,.32))
    F_=Mesh(c.key+'tub','floorM|cab',smooth=False); x1=c.A(0)-.12
    F_.f([(0,.5,c.zD1),(0,.5,c.zA-.15),(x1,.5,c.zA-.15),(x1,.5,c.zD1)])

def endshape(c):
    """sculpt the nose and tail: the last LZ of the car is bent so the end faces curve back at the corners (plan),
    the bumper stands proud with a crisp shoulder, the face above leans back under the bonnet / boot lip and the
    bottom tucks under. Applied to every piece of the car, so lamps and grilles follow the surface."""
    P=c.P; LZ=.6; W=c.W
    def rf(x,y):   # front: how far the face is pulled back at (x,y)
        return (P.get('pf',.14)*(x/W)**2+P.get('lf',.36)*max(0,y-.5)**1.5+.02*ss(.5,.54,y)
                +2.2*max(0,.4-y)**1.5)
    def rr(x,y):   # rear: lip at the top stays out, lamp band recessed, bumper shoulder, diffuser tucked
        return (P.get('pr',.12)*(x/W)**2+.045*gs(y,.7,.13)+.016*ss(.52,.56,y)*(1-ss(.8,.9,y))+2.0*max(0,.4-y)**1.5)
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
    o=roundpoly([(0,y0),(w,y0),(w+.03,(y0+y1)/2),(w,y1),(0,y1)],.012)
    M=Mesh(K+'lip',part+'|'+mat,smooth=40); rpatch(M,P,(0,(y0+y1)/2),o,d,nr=1); wall(M,P,(0,(y0+y1)/2),o,0,d)
