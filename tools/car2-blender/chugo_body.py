# Chugo's car body, rebuilt in Blender on exactly the same surface as before (the formulas of src/08c-chugo-car.js),
# with the things a plain loft can't show: pressed panel shut lines (real V-grooves along the bumper, door, bonnet and
# boot-lid edges), wheel-arch lips that roll inward into the wells, and window openings with depth: a black rubber
# seal runs from the paint edge into the cabin liner and the glass sits inside it, instead of a glass sheet floating
# over a hole. Pieces: cb_* (region 'body') and cg_* (region 'gh'); the game cuts them into its transforming panels.
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kit.py')).read()) if 'PIECES' not in dir() else None
zF,zR,SILL,YC,NE,TUCK=2.3,-2.28,.3,.66,5,.06
def ccA(z):
    a=.9+.05*gs(z,1.45,.45)+.11*gs(z,-1.45,.55)-.02*gs(z,-.15,.55)
    rf=.16; ef=z-(zF-rf)
    if ef>0: a-=rf-math.sqrt(max(0,rf*rf-ef*ef))
    rr=.12; er=(zR+rr)-z
    if er>0: a-=rr-math.sqrt(max(0,rr*rr-er*er))
    return a
def ccH(z):
    h=.95+.03*gs(z,1.45,.45)+.05*gs(z,-1.45,.5)
    if z>.55: h-=.07*math.pow(min(1,(z-.55)/1.75),1.3)
    if z<-1.7: h+=.035*min(1,(-z-1.7)/.5)
    rf=.08; ef=z-(zF-rf)
    if ef>0: h-=rf-math.sqrt(max(0,rf*rf-ef*ef))
    rr=.05; er=(zR+rr)-z
    if er>0: h-=rr-math.sqrt(max(0,rr*rr-er*er))
    return h
def ccCrest(z,x):
    if z<.5: return 0
    return .035*gs(z,1.4,.6)*gs(abs(x),.64,.16)*min(1,(z-.5)/.25)
def ccDent(z,y):
    yc=.5-.08*(z-.6)/1.5
    return .03*math.exp(-(((y-yc)/.08)**2))*min(1,max(0,(.75-z)/.2))*min(1,max(0,(z+.95)/.3))
def ccX(z,y):
    A=ccA(z)-ccDent(z,y); H=ccH(z)
    if y>=YC:
        t=min(1,(y-YC)/(H-YC)); return A*math.pow(max(0,1-t**NE),1/NE)
    return A-TUCK*((YC-y)/(YC-SILL))**2
def ccY(z,x):
    A=ccA(z); H=ccH(z); t=min(1,abs(x)/A)
    return YC+(H-YC)*math.pow(max(0,1-t**NE),1/NE)+ccCrest(z,x)
WS=.95; AC=.42-.426*(1-WS); AR=.426*WS+.044*WS
def ccLo(z):
    for ac in (1.45,-1.45):
        d=abs(z-ac)
        if d<=AR: return AC+math.sqrt(AR*AR-d*d)
    return SILL
RL=spline_lookup([(.66,.915),(.52,1.0),(.4,1.08),(.16,1.23),(.02,1.285),(-.2,1.3),(-.55,1.302),(-.9,1.295),(-1.12,1.255),(-1.38,1.15),(-1.62,1.04),(-1.8,.985)])
def ccGh(z,th,off=0):
    hb=ccH(z)-.045; h=max(0,RL(z)-hb)+off; c=0.0 if abs(th-PI/2)<1e-4 else math.cos(th); s=math.sin(th); n=3.4
    ex=math.copysign(abs(c)**(2/n),c); ey=abs(s)**(2/n); wb=ccX(z,hb); wt=.6*(1-.17*gs(z,-1.1,.5)); w=wb+(wt-wb)*ey+off   # roof narrows toward the rear glass (plan taper)
    return (w*ex,hb+h*ey,z)
# ---------------- body skin ----------------
GW,GD=.004,.004          # groove half-width and depth
NV=16
FT=[.905,.87,.835,.804,.8,.796,.76,.72,.67,.61,.54,.46,.38,.3,.22,.14,.07,0]
ZL=[(.48,'side'),(-.52,'side'),(1.96,'all'),(-1.96,'all'),(.66,'in'),(-1.82,'in')]   # vertical shut lines
ex=[]
for ac in (1.45,-1.45): ex+=[ac-AR,ac+AR,ac-AR-.003,ac+AR+.003]
for z0,_ in ZL: ex+=[z0-GW,z0,z0+GW]
ZS=zs(zR,zF,.028,ex)
def sec(z):
    lo=ccLo(z); yb=ccH(z)-.06; r=[]
    for k in range(NV+1):
        y=lo+(yb-lo)*k/NV; r.append((ccX(z,y),y,z))
    A=ccA(z)
    for f in FT:
        x=A*f; r.append((x,ccY(z,x),z))
    return r
cols=[sec(z) for z in ZS]; rows=[[c[j] for c in cols] for j in range(len(cols[0]))]
NR=len(rows); NZ=len(ZS); JF=NV+1+FT.index(.8)        # row index of the bonnet / boot-lid line
def hole(j,i):
    if j<NV: return False
    q=[rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]]; z=(q[0][2]+q[1][2])/2
    if z<-1.78 or z>.6: return False
    wb=ccX(z,ccH(z)-.045)-.035
    return all(abs(p[0])<wb and p[1]>ccH(z)-.08 for p in q)
def zline(z):
    for z0,kind in ZL:
        if kind=='all': continue   # nose / tail seam: no pressed groove (the panel split stays, only the dark line is gone)
        if abs(z-z0)<1e-4: return kind
def onz(j,kind):
    return kind=='all' or (kind=='side' and True) or (kind=='in' and j>=JF)
# groove: centre line pushed in along the surface normal
def gnorm(R,j,i):
    a=R[max(0,j-1)][i]; b=R[min(len(R)-1,j+1)][i]; c=R[j][max(0,i-1)]; d=R[j][min(len(R[0])-1,i+1)]
    n=norm(cross(sub(b,a),sub(d,c)))
    p=R[j][i]
    if dot(n,(p[0],p[1]-.55,0))<0: n=(-n[0],-n[1],-n[2])
    return n
moves={}
for i,z in enumerate(ZS):
    k=zline(z)
    if k:
        for j in range(NR):
            if (k=='side' and (j<=NV+3)) or k=='all' or (k=='in' and j>=JF):
                if not (j>=NV and hole(min(j,NR-2),min(i,NZ-2)) and hole(max(j-1,0),min(i,NZ-2))): moves[(j,i)]=1
    if (.66<=z<=2.27) or (-2.26<=z<=-1.82): moves[(JF,i)]=1
NRM={k:gnorm(rows,*k) for k in moves}
for (j,i),_ in moves.items():
    n=NRM[(j,i)]; rows[j][i]=add(rows[j][i],n,-GD)
body=Grid('cb_skin',rows,flip=True)
def lab(j,i,c):
    if hole(j,i): return None
    z=c[2]
    for z0,k in ZL:
        if k=='all': continue
        if z0-GW-1e-4<=z<=z0+GW+1e-4:
            if (k=='side' and j<=NV+2) or k=='all' or (k=='in' and j>=JF): return 'body|trim'
    if (JF-1<=j<=JF) and ((.66<=z<=2.27) or (-2.26<=z<=-1.82)): return 'body|trim'
    return 'body|paint'
body.label(lab)
# end caps (flat, as before)
cap=Mesh('cb_caps','body|paint',smooth=False)
for z in (zF,zR):
    s=sec(z); c=(0,(s[0][1]+s[-1][1])/2,z)
    ring=s+[(0,s[0][1],z)]
    for a,b in zip(ring,ring[1:]):
        cap.f([c,a,b] if z>0 else [c,b,a])
# wheel-arch lips: the skin's lower edge rolls inward into the well (thick-looking edge instead of a paper-thin one)
for nm,ac in (('cb_lipF',1.45),('cb_lipR',-1.45)):
    L=Mesh(nm,'body|paint',smooth=40); R=[]
    for z in zs(ac-AR+.004,ac+AR-.004,.02):
        y=ccLo(z); x=ccX(z,y); r=norm((0,y-AC,z-ac))
        R.append([(x,y,z),add((x-.006,y,z),r,.005),add((x-.022,y,z),r,.009),add((x-.05,y,z),r,.011)])
    L.grid([list(q) for q in zip(*R)],flip=False)
# ---------------- greenhouse ----------------
WIN=[(.12,.62,.155*PI,.5*PI),(-1.7,-1.02,.155*PI,.5*PI),(-.48,.48,.012*PI,.14*PI),(-1.34,-.56,.012*PI,.13*PI)]
TH=sorted(set([round(.5*PI*k/22,6) for k in range(23)]+[round(v,6) for w in WIN for v in w[2:]]))
GZ=zs(-1.8,.62,.03,[v for w in WIN for v in w[:2]])
def ghrows(off): return [[ccGh(z,th,off) for z in GZ] for th in TH]
def inwin(j,i):
    t=(TH[j]+TH[j+1])/2; z=(GZ[i]+GZ[i+1])/2
    return any(w[0]<z<w[1] and w[2]<t<w[3] for w in WIN)
P0=ghrows(0); P1=ghrows(-.022)
gp=Grid('cg_skin',P0,flip=True); gp.label(lambda j,i,c: None if inwin(j,i) else 'gh|paint')
gl=Grid('cg_liner',P1,flip=False); gl.label(lambda j,i,c: None if inwin(j,i) else 'gh|cab')
seal=Mesh('cg_seal','gh|seal',smooth=40)
NJ,NI=len(TH)-1,len(GZ)-1
for j in range(NJ):
    for i in range(NI):
        if not inwin(j,i): continue
        for dj,di,e in ((-1,0,((j,i),(j,i+1))),(1,0,((j+1,i),(j+1,i+1))),(0,-1,((j,i),(j+1,i))),(0,1,((j,i+1),(j+1,i+1)))):
            jj,ii=j+dj,i+di
            if 0<=jj<NJ and 0<=ii<NI and not inwin(jj,ii):
                (a,b)=e; seal.f([P0[a[0]][a[1]],P0[b[0]][b[1]],P1[b[0]][b[1]],P1[a[0]][a[1]]])
for k,w in enumerate(WIN):
    zz=[z for z in GZ if w[0]-1e-6<=z<=w[1]+1e-6]; tt=[t for t in TH if w[2]-1e-6<=t<=w[3]+1e-6]
    round_glass('cg_glass%d'%k,ccGh,w,'gh|glass','gh|piano',r=.06 if w[2]<.1 else .14)   # rounded glass in a black frit band
