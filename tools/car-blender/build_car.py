import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'frame_kit.py')).read())
# Detail parts of Chugo's car, modelled in car space (x across, y up, z forward, ground y=0), both sides.
# The game adds them to the car before it is cut into the transforming panels, so every piece lands on its panel.
# Groups: front (lamp housings, projector lamps, 3D honeycomb grilles, splitter), rear (light bar, lamp clusters,
# diffuser, exhausts), side (mirrors, wing gills), hood (bonnet vent); wheel-local: wh (rim face, lip, hub, disc), wc (caliper).
def cG(z,c,s): return math.exp(-(((z-c)/s)**2))
def ccA(z):
    a=.9+.05*cG(z,1.45,.45)+.11*cG(z,-1.45,.55)-.02*cG(z,-.15,.55)
    rf=.16; ef=z-(2.3-rf)
    if ef>0: a-=rf-math.sqrt(max(0,rf*rf-ef*ef))
    rr=.12; er=(-2.28+rr)-z
    if er>0: a-=rr-math.sqrt(max(0,rr*rr-er*er))
    return a
def ccH(z):
    h=.95+.03*cG(z,1.45,.45)+.05*cG(z,-1.45,.5)
    if z>.55: h-=.07*math.pow(min(1,(z-.55)/1.75),1.3)
    if z<-1.7: h+=.035*min(1,(-z-1.7)/.5)
    rf=.08; ef=z-(2.3-rf)
    if ef>0: h-=rf-math.sqrt(max(0,rf*rf-ef*ef))
    rr=.05; er=(-2.28+rr)-z
    if er>0: h-=rr-math.sqrt(max(0,rr*rr-er*er))
    return h
def ccDent(z,y):
    yc=.5-.08*(z-.6)/1.5
    return .03*math.exp(-(((y-yc)/.08)**2))*min(1,max(0,(.75-z)/.2))*min(1,max(0,(z+.95)/.3))
def ccX(z,y):
    A=ccA(z)-ccDent(z,y); H=ccH(z)
    if y>=.66:
        t=min(1,(y-.66)/(H-.66)); return A*math.pow(max(0,1-t**5),.2)
    return A-.06*((.66-y)/(.66-.3))**2
# ---------- mesh accumulators (fast: thousands of small pieces go into one bmesh) ----------
class Acc:
    def __init__(s): s.bm=bmesh.new()
    def quad_box(s,c,ax,ay,az):  # box from centre c and three half-axis vectors (game coords)
        V=[]
        for i in (-1,1):
            for j in (-1,1):
                for k in (-1,1):
                    p=(c[0]+i*ax[0]+j*ay[0]+k*az[0],c[1]+i*ax[1]+j*ay[1]+k*az[1],c[2]+i*ax[2]+j*ay[2]+k*az[2])
                    V.append(s.bm.verts.new(G(*p)))
        F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        for f in F: s.bm.faces.new([V[q] for q in f])
    def quad(s,c,ax,ay):  # single quad (double-sided material) from centre and two half-axis vectors
        V=[s.bm.verts.new(G(c[0]+i*ax[0]+j*ay[0],c[1]+i*ax[1]+j*ay[1],c[2]+i*ax[2]+j*ay[2])) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        s.bm.faces.new(V)
    def obj(s,name='acc',recalc=True):
        if recalc: bmesh.ops.recalc_face_normals(s.bm,faces=s.bm.faces)
        return link(name,s.bm)
def lathe_x(prof,n=48,x0=0,cy=0,cz=0,closed=False):
    # surface of revolution about the game x axis through (cy,cz); prof = [(r, x)]
    bm=bmesh.new(); R=[]
    for r,x in prof:
        R.append([bm.verts.new(G(x0+x,cy+r*math.cos(2*math.pi*i/n),cz+r*math.sin(2*math.pi*i/n))) for i in range(n)])
    for a,b in zip(R,R[1:]):
        for i in range(n):
            j=(i+1)%n; bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=link('lathe',bm); o.data.shade_smooth(); return o
def lathe_z(prof,n=40,cx=0,cy=0,z0=0):
    # surface of revolution about the game z axis through (cx,cy); prof = [(r, dz)]
    bm=bmesh.new(); R=[]
    for r,dz in prof:
        if r<1e-5: R.append([bm.verts.new(G(cx,cy,z0+dz))]*n); continue
        R.append([bm.verts.new(G(cx+r*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n),z0+dz)) for i in range(n)])
    for a,b in zip(R,R[1:]):
        for i in range(n):
            j=(i+1)%n; vs=[a[i],a[j],b[j],b[i]]; u=[]
            for v in vs:
                if v not in u: u.append(v)
            if len(u)>=3: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=link('lathez',bm); o.data.shade_smooth(); return o
def cyl_z(r,z0,z1,cx,cy,n=24): return hl([(cx+r*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n),z) for z in (z0,z1) for i in range(n)])
def cyl_x(r,x0,x1,cy,cz,n=24): return hl([(x,cy+r*math.cos(2*math.pi*i/n),cz+r*math.sin(2*math.pi*i/n)) for x in (x0,x1) for i in range(n)])
def hexgrid(acc,x0,x1,y0,y1,z0,z1,R=.02,t=.0016):
    # 3D honeycomb: every hex edge is a thin wall from z0 to z1; clipped to the rectangle, framed
    w=math.sqrt(3)*R; seen=set(); zc=(z0+z1)/2; hz=(z1-z0)/2
    j=0; cy=y0
    while cy<y1+R:
        cx=x0+(w/2 if j%2 else 0)
        while cx<x1+w:
            P=[(cx+R*math.cos(math.radians(30+60*k)),cy+R*math.sin(math.radians(30+60*k))) for k in range(6)]
            for k in range(6):
                a,b=P[k],P[(k+1)%6]
                key=tuple(sorted(((round(a[0],4),round(a[1],4)),(round(b[0],4),round(b[1],4)))))
                if key in seen: continue
                seen.add(key)
                # clip the edge to the rectangle
                ax,ay=a; bx,by=b
                def inside(px,py): return x0<=px<=x1 and y0<=py<=y1
                if not inside(ax,ay) and not inside(bx,by): continue
                for _ in range(20):
                    if inside(ax,ay) and inside(bx,by): break
                    if not inside(ax,ay): ax,ay=(ax*3+bx)/4,(ay*3+by)/4
                    if not inside(bx,by): bx,by=(bx*3+ax)/4,(by*3+ay)/4
                mx,my=(ax+bx)/2,(ay+by)/2; dx,dy=bx-ax,by-ay; L=math.hypot(dx,dy)
                if L<1e-4: continue
                ux,uy=dx/L,dy/L
                acc.quad((mx,my,zc),(ux*L/2,uy*L/2,0),(0,0,hz))
                acc.quad((mx,my,z1),(ux*L/2,uy*L/2,0),(-uy*t,ux*t,0))  # front lip of the wall, so edge-on walls still read
            cx+=w
        cy+=1.5*R; j+=1
    for (a0,a1,b0,b1) in ((x0,x1,y0,y0),(x0,x1,y1,y1),(x0,x0,y0,y1),(x1,x1,y0,y1)):
        acc.quad(((a0+a1)/2,(b0+b1)/2,zc),((a1-a0)/2+t,(b1-b0)/2+t,0),(0,0,hz))

# ============================ FRONT ============================
ZF=2.326  # the lamp band stands proud of the nose cap (z 2.30), so no body paint shows inside the lamps and grille bays
if want('front'):
    g='front'
    # upper lamp band: chamfered black housing with four lamp pockets and a recessed grille bay
    hb=cbox(-.75,.75,.58,.75,ZF-.035,ZF+.016,.012)
    for s in (1,-1):
        for x in (.5,.65): boolean(hb,cyl_z(.064,ZF-.02,ZF+.05,s*x,.665,24))
    boolean(hb,cbox(-.335,.335,.607,.723,ZF-.012,ZF+.05,.006))
    finish(hb,.004,1); put(g,'black',hb)
    a=Acc(); hexgrid(a,-.33,.33,.61,.72,ZF-.012,ZF-.002); put(g,'trim',a.obj())
    bp=box(-.335,.335,.607,.723,ZF-.014,ZF-.012); put(g,'black',bp)
    # four projector lamps: stepped chrome bezel, reflector bowl, projector lens, LED emitter, halo ring
    for s in (1,-1):
        for x in (.5,.65):
            cx=s*x
            put(g,'chrome',lathe_z([(.066,.0),(.066,.004),(.061,.009),(.055,.009),(.053,.004),(.05,-.004)],24,cx,.665,ZF+.012))
            put(g,'chrome',lathe_z([(.05,-.004),(.046,-.012),(.036,-.022),(.022,-.03),(0,-.031)],24,cx,.665,ZF+.012))
            put(g,'black',lathe_z([(.03,-.02),(.031,-.008),(.031,-.004),(.026,-.004)],32,cx,.665,ZF+.012))
            put(g,'lens',lathe_z([(.027,-.004),(.025,.004),(.019,.010),(.01,.0135),(0,.0145)],32,cx,.665,ZF+.012))
            put(g,'light',lathe_z([(.016,-.006),(0,-.006)],24,cx,.665,ZF+.012))
            put(g,'drl',lathe_z([(.0585,.0105),(.0555,.0105),(.0555,.012),(.0585,.012)],32,cx,.665,ZF+.012))
    # hex badge between the lamps
    bd=hl([(.032*math.cos(math.pi/6+k*math.pi/3),.665+.032*math.sin(math.pi/6+k*math.pi/3),z) for z in (ZF-.006,ZF+.01) for k in range(6)]); finish(bd,.003,1); put(g,'chrome',bd)
    # LED strips under the outer lamps
    for s in (1,-1): put(g,'drl',cbox(s*.575-.13,s*.575+.13,.594,.606,ZF+.006,ZF+.02,.004))
    # lower intake: housing, honeycomb, two cross slats
    lb=cbox(-.65,.65,.38,.48,ZF-.03,ZF+.02,.01); boolean(lb,cbox(-.6,.6,.395,.465,ZF-.01,ZF+.05,.006)); finish(lb,.004,1); put(g,'black',lb)
    a=Acc(); hexgrid(a,-.595,.595,.398,.462,ZF-.01,ZF); put(g,'trim',a.obj())
    put(g,'black',box(-.6,.6,.395,.465,ZF-.012,ZF-.01))
    for s in (1,-1): sl=cbox(s*.36-.2,s*.36+.2,.425,.435,ZF-.004,ZF+.014,.004); put(g,'piano',sl)
    # carbon splitter with end fences and small dive planes
    sp=hl([(x,y,z) for x in (-.81,.81) for (y,z) in ((.303,ZF-.18),(.328,ZF-.18),(.328,ZF+.02),(.31,ZF+.05),(.303,ZF+.04))]); finish(sp,.004,1); put(g,'carbon',sp)
    for s in (1,-1):
        put(g,'black',hl([(s*x,y,z) for x in (.79,.81) for (y,z) in ((.31,ZF-.16),(.36,ZF-.12),(.36,ZF+.02),(.31,ZF+.05))]))
        cn=hl([(s*x,y,z) for x in (.66,.78) for (y,z) in ((.5,ZF-.07),(.507,ZF-.07),(.515,ZF+.01),(.508,ZF+.01))]); put(g,'carbon',cn)

# ============================ REAR ============================
ZR=-2.284
if want('rear'):
    g='rear'
    lb=cbox(-.78,.78,.765,.835,ZR-.02,ZR+.025,.01)
    boolean(lb,cbox(-.5,.5,.787,.813,ZR-.05,ZR-.006,.004))
    for s in (1,-1): boolean(lb,cbox(s*.645-.135,s*.645+.135,.772,.828,ZR-.05,ZR-.008,.008))
    finish(lb,.004,1); put(g,'black',lb)
    # light bar: a row of LED blades in the centre channel
    a=Acc()
    for k in range(41):
        x=-.49+k*.0245; a.quad((x,.8,ZR-.0075),(-.009,0,0),(0,.011,0))
    put(g,'tail',a.obj(recalc=False))
    put(g,'piano',box(-.5,.5,.787,.813,ZR-.007,ZR-.006))
    # lamp clusters: chevron blades stacked in each end, smoked lens over them
    for s in (1,-1):
        a=Acc()
        for k in range(7):
            x=s*(.53+k*.038)
            for e in (1,-1):
                a.quad((x+s*.006,.8+e*.0125,ZR-.0095),(-.006,-e*.004,0),(0,.0105,0))
        o=a.obj(recalc=False); put(g,'tail',o)
        put(g,'piano',box(s*.645-.135,s*.645+.135,.772,.828,ZR-.009,ZR-.008))
        ln=cbox(s*.645-.134,s*.645+.134,.773,.827,ZR-.024,ZR-.016,.006); put(g,'lens',ln)
    # diffuser: carbon body, seven swept fins, exhaust cut-outs
    df=cbox(-.7,.7,.28,.44,ZR-.03,ZR+.09,.02)
    for s in (1,-1):
        for x in (.42,.54): boolean(df,cyl_z(.05,ZR-.2,ZR+.2,s*x,.36,24))
    finish(df,.005,1); put(g,'carbon',df)
    for k in range(-3,4):
        x=k*.12
        if any(abs(abs(x)-q)<.07 for q in (.42,.54)): continue
        f=hl([(x+e,y,z) for e in (-.005,.005) for (y,z) in ((.28,ZR+.08),(.42,ZR+.04),(.42,ZR-.04),(.3,ZR-.09),(.28,ZR-.09))]); put(g,'carbon',f)
    put(g,'black',box(-.62,.62,.282,.29,ZR-.08,ZR+.08))
    # quad exhausts: double-wall chrome tips, dark inner pipe with a baffle ring
    for s in (1,-1):
        for x in (.42,.54):
            cx=s*x
            put(g,'chrome',lathe_z([(.035,.15),(.042,.15),(.046,.0),(.046,-.11),(.043,-.123),(.037,-.123),(.035,-.115)],20,cx,.36,ZR))
            put(g,'black',lathe_z([(.035,-.115),(.029,-.09),(.029,.1)],16,cx,.36,ZR))
            put(g,'chrome',lathe_z([(.029,-.085),(.024,-.085),(.024,-.078),(.029,-.078)],16,cx,.36,ZR))

# ============================ SIDES ============================
if want('side'):
    g='side'
    for s in (1,-1):
        # mirror: aero pod on a blade stalk, glass facing back
        z=.4; y=ccH(z)+.03; x=ccX(z,ccH(z)-.06)-.03
        st=hl([(s*xx,yy,zz) for (xx,yy) in ((x-.05,y-.035),(x+.07,y+.005)) for zz in (z-.015,z+.03)]+[(s*(x-.05),y-.02,z+.04),(s*(x+.07),y+.015,z+.01)])
        finish(st,.004,1); put(g,'black',st)
        pts=[]
        for i in range(16):
            a=2*math.pi*i/16
            for zz,sc in ((z+.05,.35),(z+.03,.85),(z,1.0),(z-.03,1.0)):
                pts.append((s*(x+.115+.07*sc*math.cos(a)),y+.02+.042*sc*math.sin(a),zz))
        pod=hl(pts); boolean(pod,box(s*(x+.115)-.06,s*(x+.115)+.06,y-.03,y+.07,z-.08,z-.028)); finish(pod,.004,1); put(g,'paint',pod)
        gl=hl([(s*(x+.115+.064*math.cos(2*math.pi*i/20)),y+.02+.037*math.sin(2*math.pi*i/20),zz) for zz in (z-.032,z-.028) for i in range(20)]); put(g,'chrome',gl)
        # wing gills: a black insert following the skin, three angled louvres
        a=Acc(); zs=[.8+i*.01 for i in range(25)]
        bm=a.bm; L=[]
        for zz in zs:
            row=[]
            for yy in (.585,.735):
                row.append(bm.verts.new(G(s*(ccX(zz,yy)+.0015),yy,zz)))
            L.append(row)
        for r0,r1 in zip(L,L[1:]): bm.faces.new((r0[0],r1[0],r1[1],r0[1]))
        for k in range(3):
            zz=.85+k*.07; xs=ccX(zz,.66)
            a.quad_box((s*(xs+.004),.66,zz),(s*.004,0,-.012),(0,.058,0),(s*.007,0,.006))
        put(g,'black',a.obj())

# ============================ BONNET VENT ============================
if want('hood'):
    g='hood'
    a=Acc(); bm=a.bm
    # recessed black tray following the bonnet, chrome surround, five angled louvres
    zs=[1.1+i*.02 for i in range(20)]; R=[]
    for zz in zs: R.append([bm.verts.new(G(x,ccH(zz)+.0015,zz)) for x in (-.2,.2)])
    for r0,r1 in zip(R,R[1:]): bm.faces.new((r0[0],r0[1],r1[1],r1[0]))
    put(g,'black',a.obj())
    a=Acc()
    for k in range(6):
        zz=1.14+k*.06; yy=ccH(zz)+.008
        a.quad_box((0,yy,zz),(.18,0,0),(0,.003,.0),(0,.006,-.02))
    put(g,'piano',a.obj())
    a=Acc()
    for zz in (1.1,1.48):
        a.quad_box((0,ccH(zz)+.004,zz),(.205,0,0),(0,.004,0),(0,0,.005))
    put(g,'chrome',a.obj())
    a=Acc(); bm=a.bm
    for s in (1,-1):
        R2=[[bm.verts.new(G(x,ccH(zz)+.007,zz)) for x in (s*.2,s*.21)] for zz in zs]
        for r0,r1 in zip(R2,R2[1:]): bm.faces.new((r0[0],r0[1],r1[1],r1[0]))
    put(g,'chrome',a.obj())

# ============================ WHEEL (wheel-local: axle along x, face toward +x; scaled by the game) ============================
if want('wh'):
    g='wh'; FX=.074
    # 10 sculpted spokes: chamfered top, concave dish (hub stands proud), split by a centre groove near the lip
    for i in range(10):
        a0=(i+.5)*math.pi/5
        def P(r,dt,dx):
            a=a0+dt/r; return (FX+dx,r*math.cos(a),r*math.sin(a))
        pts=[]
        for r,wb,wt,xt in ((.1,.036,.026,.044),(.2,.024,.016,.022),(.286,.03,.02,.004)):
            for e in (-1,1):
                pts+= [P(r,e*wb,-.012),P(r,e*wt,xt)]
        sp=hl(pts); finish(sp,.003,1); put(g,'alloy',sp)
        gv=hl([P(r,e*.003,xt+.001) for r,xt in ((.17,.03),(.27,.008)) for e in (-1,1)]+[P(r,e*.003,xt-.006) for r,xt in ((.17,.03),(.27,.008)) for e in (-1,1)])
        put(g,'rec',gv)
    # hub boss, outer lip (polished), inner barrel step
    put(g,'alloy',lathe_x([(.0,.062),(.06,.062),(.075,.054),(.1,.046),(.108,.03),(.108,-.01)],32,FX))
    put(g,'chrome',lathe_x([(.28,-.012),(.286,.006),(.3,.012),(.307,.008),(.309,-.004),(.304,-.014),(.29,-.016)],48,FX))
    put(g,'alloy',lathe_x([(.29,-.016),(.288,-.03),(.27,-.034)],64,FX))
    # centre cap and five lug nuts
    put(g,'chrome',lathe_x([(.04,.062),(.04,.068),(.034,.076),(.02,.081),(0,.082)],32,FX))
    put(g,'black',lathe_x([(.012,.0821),(0,.0822)],16,FX))
    for k in range(5):
        a=k*2*math.pi/5+.3; cy,cz=.058*math.cos(a),.058*math.sin(a)
        n=hl([(FX+x,cy+.0095*math.cos(j*math.pi/3),cz+.0095*math.sin(j*math.pi/3)) for x in (.056,.07) for j in range(6)]); finish(n,.002,1); put(g,'chrome',n)
    # ventilated, cross-drilled brake disc and its hat
    dk=lathe_x([(.13,.011),(.24,.011),(.24,-.011),(.13,-.011),(.13,.011)],48,0)
    put(g,'disc',dk)
    a=Acc()
    for k in range(36):
        an=k*2*math.pi/36+.05; r=.16+(k%3)*.028
        for e in (-1,1): a.quad((e*.0118,r*math.cos(an),r*math.sin(an)),(0,.0042,0),(0,0,.0042))
    put(g,'black',a.obj())
    put(g,'disc',lathe_x([(.13,.03),(.06,.03),(.06,.05),(0,.05)],40,0))

if want('wc'):
    g='wc'
    # four-piston caliper hugging the disc edge (top rear), bridged over the rim of the disc
    bm=bmesh.new(); R=[]
    a0=math.atan2(-.1,.19); n=14
    for i in range(n+1):
        a=a0-.55+1.1*i/n; c,s_=math.cos(a),math.sin(a)
        ring=[(x,r) for (x,r) in ((-.05,.17),(-.05,.262),(-.036,.276),(.036,.276),(.05,.262),(.05,.17),(.03,.162),(-.03,.162))]
        R.append([bm.verts.new(G(x,r*c,r*s_)) for x,r in ring])
    for A,B in zip(R,R[1:]):
        for k in range(8):
            k1=(k+1)%8; bm.faces.new((A[k],A[k1],B[k1],B[k]))
    bm.faces.new(R[0]); bm.faces.new(list(reversed(R[-1])))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    cal=link('cal',bm); finish(cal,.006,1); put(g,'cal',cal)
    for e in (-1,1):
        a=a0+e*.3; c,s_=math.cos(a),math.sin(a)
        put(g,'black',hl([(x,r*c+dt*-s_,r*s_+dt*c) for x in (.05,.054) for r in (.19,.24) for dt in (-.018,.018)]))

PARTS={}
for (g,m_),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m_; PARTS[g+'_'+m_]=m_
print('PARTS',PARTS)
