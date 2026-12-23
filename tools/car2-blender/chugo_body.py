# Chugo's car body in Blender on the surface of chugo_surface.py: smooth faces with soft-edged body lines, pressed panel shut lines
# (V-grooves), round wheel arches with a raised band and wells, and window openings with depth (rubber seal, glass inside it).
# Pieces: cb_* (region 'body') and cg_* (region 'gh'); the game cuts them into its transforming panels.
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kit.py')).read()) if 'PIECES' not in dir() else None
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'chugo_surface.py')).read())
zF,zR=2.3,-2.28; AR=CC_AR
# ---------------- body skin ----------------
GW,GD=.004,.004          # groove half-width and depth
NV=len(ccSc(0))-2+2      # flank rows: the rounded section with one more row in the middle of the two tall faces
FT=[.804,.8,.796,.735,.60,.48,.36,.18,0]; XB=(.735,.60,.48,.36,.18)     # XB: rows at fixed widths (wing crest and bonnet valley)
ZL=[(.48,'side'),(-.52,'side'),(1.96,'all'),(-1.96,'all'),(.66,'in'),(-1.82,'in')]   # vertical shut lines
ex=[zF-q for q in (.003,.012,.024,.034,.06,.10,.15,.20)]+[zR+q for q in (.003,.012,.024,.034,.06,.09,.13)]
for ac in (1.45,-1.45): ex+=archcols(ac,AR)
for z0,_ in ZL: ex+=[z0-GW,z0,z0+GW]
ZS=columns(zR,zF,.075,ex)
def sec(z):
    lo=ccLo(z); r0=ccSc(z)[:-1]; n1=1+CC_NF[0]; n2=n1+1+CC_NF[1]; mid=lambda i: tuple((r0[i][q]+r0[i+1][q])/2 for q in (0,1))
    r0=r0[:n1+1]+[mid(n1)]+r0[n1+1:n2+1]+[mid(n2)]+r0[n2+1:]; r=[(ccX(z,lo) if y<lo else x,max(y,lo),z) for x,y in r0]; A=ccA(z)
    for f in FT: x=min(f,.7955*A) if f in XB else A*f; r.append((x,ccY(z,x),z))
    return r
cols=[sec(z) for z in ZS]; rows=[[c[j] for c in cols] for j in range(len(cols[0]))]
NR=len(rows); NZ=len(ZS); JF=NV+1+FT.index(.8)        # row index of the bonnet / boot-lid line
def hole(j,i):
    if j<NV: return False
    q=[rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]]; z=(q[0][2]+q[1][2])/2
    if z<-1.78 or z>.6: return False
    wb=ccX(z,ccH(z)-.045)-.045
    return all(abs(p[0])<wb and p[1]>ccH(z)-.1 for p in q)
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
            if (k=='side' and (j<=JF-1)) or k=='all' or (k=='in' and j>=JF):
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
            if (k=='side' and j<=JF-2) or k=='all' or (k=='in' and j>=JF): return 'body|trim'
    if (JF-1<=j<=JF) and ((.66<=z<=2.27) or (-2.26<=z<=-1.82)): return 'body|trim'
    return 'body|paint'
body.crease=32; body.label(lab)
# end caps (flat, as before)
cap=Mesh('cb_caps','body|paint',smooth=False)
for z in (zF,zR):
    s=sec(z); c=(0,(s[0][1]+s[-1][1])/2,z)
    ring=s+[(0,s[0][1],z)]
    for a,b in zip(ring,ring[1:]):
        cap.f([c,a,b] if z>0 else [c,b,a])
for nm,ac in (('F',1.45),('R',-1.45)): arch('cb_',nm,'body|lip','body|well',ccX,lambda z: ccPts(z)[3][1],ccA(ac),ac,CC_AC,AR,CC_SILL,CC_AH)
# ---------------- greenhouse ----------------
WIN=[(.12,.62,.155*PI,.5*PI),(-1.7,-1.02,.155*PI,.5*PI),(-.48,.48,.012*PI,.14*PI),(-1.34,-.56,.012*PI,.13*PI)]
TH=sorted(set([round(q*PI,6) for q in (0,.05,.10,.155,.166,.1775,.189,.200,.25,.32,.41,.5)]+[round(v,6) for w in WIN for v in w[2:]]))
GZ=zs(-1.8,.62,.06,[v for w in WIN for v in w[:2]]+[q[0]+d for q in CC_R for d in (-.12,0,.12)])
def ghrows(off): return [[ccGh(z,th,off) for z in GZ] for th in TH]
def inwin(j,i):
    t=(TH[j]+TH[j+1])/2; z=(GZ[i]+GZ[i+1])/2
    return any(w[0]<z<w[1] and w[2]<t<w[3] for w in WIN)
P0=ghrows(0); P1=ghrows(-.022)
gp=Grid('cg_skin',P0,flip=True); gp.crease=32; gp.label(lambda j,i,c: None if inwin(j,i) else 'gh|paint')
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
    round_glass('cg_glass%d'%k,ccGh,w,'gh|glass','gh|piano',r=.03 if w[2]<.1 else .05)   # rounded glass in a black frit band
