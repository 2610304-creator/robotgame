import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'frame_kit.py')).read())
# Slabshot (concrete mixer) modelled in Blender.
# TRUCK: one group per transforming part ('t_<part>'), authored in truck space (x across, y up, z forward, ground y=0);
#   the export moves each group to its part's car-mode origin (CP). Right-side parts only where the left is a mirror.
# ROBOT: one group per bone ('r_<bone>'), bone-local coordinates, right side for limbs (mirrored in the game).
# Materials: paint (purple), white (drum), black, frame, gun, silver, chrome, glass, dark, light, amber, tail, plate, yellow, rubber, eye.
CP={'cab':(0,1.15,2.72),'lampR':(.82,.85,2.72),'wind':(0,2.2,2.72),'roof':(0,2.72,2.0),'backU':(0,2.2,1.26),'backL':(0,1.2,1.28),
    'chassis':(0,.85,-.6),'drumR':(0,2.15,-.95),'chute':(0,0,0),'aframe':(0,1.8,-2.95),'doorR':(1.01,1.925,2.02),'fenderR':(1.04,.874,2.0),
    'tankR':(.78,1.15,.42),'tankL':(-.78,1.15,.42),'covFR':(.9,1.1,-1.45),'covRR':(.9,1.1,-2.5),'lbarR':(.55,.85,-3.08),
    'cabSR':(.82,1.15,2.7945),'windSR':(.82,2.2,2.6812),'backLSR':(.85,1.2,1.36),'chxA':(.9,.55,-.45),'chxB':(-.9,.55,-.45),'backUSR':(.862,2.2,1.2),'doorFR':(1.01,1.925,2.02)}
def sym(pts): return pts+[(-x,y,z) for x,y,z in pts if abs(x)>1e-6]
def done(g,m,o,bev=.006,seg=1): finish(o,bev,seg); put(g,m,o); return o
def rnd(o,w,seg=4,ang=30):
    # rounded (multi-segment) edges like the car bodies: applied before panel-line booleans so the seams stay crisp
    m=o.modifiers.new('rb','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(ang); m.use_clamp_overlap=True
    C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name); return o
def cyl(ax,c,r,a,b,n=20,r2=None,rot=None):
    # prism / cone along axis ax from a to b; c = the two other coordinates in order (x,y,z minus ax)
    r2=r if r2 is None else r2; rot=math.pi/n if rot is None else rot; P=[]
    for t,rr in ((a,r),(b,r2)):
        for i in range(n):
            th=2*math.pi*i/n+rot; u,v=rr*math.cos(th),rr*math.sin(th)
            if ax=='x': P.append((t,c[0]+u,c[1]+v))
            elif ax=='y': P.append((c[0]+u,t,c[1]+v))
            else: P.append((c[0]+u,c[1]+v,t))
    return hl(P)
def bar(a,b,r,n=6,rot=0):
    a=Vector(a); b=Vector(b); d=b-a; R=Tm(*a)@(Vector((0,1,0)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    return hl([(r*math.cos(i*2*math.pi/n+rot),y,r*math.sin(i*2*math.pi/n+rot)) for y in (0,d.length) for i in range(n)],R)
def mirror_x(o):
    for v in o.data.vertices: v.co.x=-v.co.x
    o.data.flip_normals(); return o
def solid_rev(name,prof,a0,a1,n,t,M):
    # half (or partial) shell of revolution around the local z axis: prof [(z,r)], angles a0..a1 (x=r cos a, y=r sin a),
    # thickness t inward; closed solid. M maps local game coords -> part game coords.
    bm=bmesh.new(); O=[];I=[]
    for k in range(n+1):
        a=a0+(a1-a0)*k/n; ro=[];ri=[]
        for z,r in prof:
            for rr,L in ((r,ro),(r-t,ri)):
                p=M@Vector((rr*math.cos(a),rr*math.sin(a),z)); L.append(bm.verts.new(G(*p)))
        O.append(ro); I.append(ri)
    m=len(prof)
    for k in range(n):
        for j in range(m-1):
            bm.faces.new((O[k][j],O[k+1][j],O[k+1][j+1],O[k][j+1])); bm.faces.new((I[k][j],I[k][j+1],I[k+1][j+1],I[k+1][j]))
        bm.faces.new((O[k][0],I[k][0],I[k+1][0],O[k+1][0])); bm.faces.new((O[k][m-1],O[k+1][m-1],I[k+1][m-1],I[k][m-1]))
    for k in (0,n):
        for j in range(m-1): bm.faces.new((O[k][j],O[k][j+1],I[k][j+1],I[k][j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)

def lathe(name,prof,n,M):
    # closed profile [(z,r)] revolved all the way round the local z axis; M maps local -> part game coords
    bm=bmesh.new(); R=[]
    for k in range(n):
        a=2*math.pi*k/n; R.append([bm.verts.new(G(*(M@Vector((r*math.cos(a),r*math.sin(a),z))))) for z,r in prof])
    m=len(prof)
    for k in range(n):
        A=R[k];B=R[(k+1)%n]
        for j in range(m):
            j1=(j+1)%m; bm.faces.new((A[j],B[j],B[j1],A[j1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link(name,bm)

# =====================================================================================================================
# TRUCK
# =====================================================================================================================
if want('truck'):
    NS=36   # segments per drum half (72 round)
    # ---------------- cab face -> chest: wrap-around corners, tilt-cab panel lines, chrome-framed grille, fog lamps ----------------
    g='t_cab'
    f=chopped('cf',(-1.06,1.06,.52,1.70,2.62,2.9),symm([((1.06,1,2.78),(1,0,1.1)),((0,1.70,2.9),(0,1,1.6)),((1.06,1.7,2.8),(1,1,.4))]))
    rnd(f,.07,5)
    boolean(f,chopped('gr',(-.66,.66,.8,1.4,2.84,3.0),symm([((.66,1.4,0),(1,-.18,0))])))
    boolean(f,box(-.3,.3,1.5,1.6,2.885,3.0))
    boolean(f,box(-1.2,1.2,1.615,1.627,2.893,3.0))                       # tilt-cab seam under the windscreen
    for s in (1,-1): boolean(f,box(min(s*.79,s*.802),max(s*.79,s*.802),.78,1.6,2.893,3.0))   # seams beside the grille
    # outer strips (outside the grille seams) fold 180 deg on a vertical hinge into a pocket behind the cab face (robot mode):
    # the strip is a thin skin (front + corner), the centre keeps its face and gets the pocket, open at the side and back
    sk=f.copy(); sk.data=f.data.copy(); [c.objects.link(sk) for c in f.users_collection]
    boolean(sk,box(.82,1.3,.3,2.0,2.76,3.1),'INTERSECT')
    boolean(sk,chopped('sc',(.7,1.026,.3,2.0,2.4,2.845),[((1.0365,1,2.754),(1,0,1.1))]))
    for s_ in (1,-1):
        boolean(f,box(min(s_*.82,s_*1.3),max(s_*.82,s_*1.3),.3,2.0,2.4,3.1))
        boolean(f,box(min(s_*.575,s_*.83),max(s_*.575,s_*.83),.4,1.85,2.5,2.83))
    done(g,'paint',f,.014); done('t_cabSR','paint',sk,.008)
    put(g,'dark',box(-.66,.66,.8,1.4,2.835,2.85))
    # chrome grille surround (follows the grille's flare) and heavy louvres
    sr=chopped('gs',(-.72,.72,.75,1.45,2.885,2.915),symm([((.72,1.45,0),(1,-.18,0))]))
    boolean(sr,chopped('gi',(-.66,.66,.8,1.4,2.8,3.0),symm([((.66,1.4,0),(1,-.18,0))]))); done(g,'chrome',sr,.004)
    for i in range(7):
        y=.84+i*.083; w=.6+.012*i
        b=hl([(-w,y,2.85),(w,y,2.85),(-w,y+.04,2.85),(w,y+.04,2.85),(-w,y+.012,2.895),(w,y+.012,2.895),(-w,y+.03,2.895),(w,y+.03,2.895)]); done(g,'chrome',b,.003)
    for x in (-.22,.22): done(g,'gun',cbox(x-.025,x+.025,.8,1.4,2.84,2.905,.008),.003)
    # emblem: an original angular shield in the plate recess
    put(g,'dark',box(-.3,.3,1.5,1.6,2.88,2.886))
    em=hl([(x,y,z) for z in (2.886,2.9) for x,y in ((-.16,1.585),(.16,1.585),(.06,1.515),(0,1.505),(-.06,1.515))]); done(g,'chrome',em,.002)
    # bumper centre: black step with tread plates, plate, tow eye, fog lamps
    bb=chopped('bb',(-.56,.56,.52,.76,2.66,2.97),[((0,.76,2.97),(0,1,1.2))]); done(g,'black',bb,.04,4)
    for k in range(5): put(g,'gun',box(-.5+k*.2,-.36+k*.2,.755,.765,2.68,2.8))
    put(g,'plate',box(-.26,.26,.57,.7,2.968,2.975))
    put(g,'gun',cyl('z',(0,.6),.05,2.9,3.0,12)); put(g,'dark',cyl('z',(0,.6),.025,2.95,3.002,8))
    for x in (-.42,.42):
        put(g,'chrome',cyl('z',(x,.63),.068,2.955,2.982,18)); put(g,'light',cyl('z',(x,.63),.05,2.96,2.988,18))
    # ---------------- headlight units with the bumper corners -> knee lamps ----------------
    g='t_lampR'
    bc=chopped('bc',(.56,1.08,.42,.74,2.68,2.98),[((1.08,.6,2.98),(1,0,1.3)),((.8,.42,2.98),(0,-1,.6))]); done(g,'black',bc,.04,4)
    put(g,'gun',box(.6,1.0,.42,.46,2.72,2.9))
    hh=chopped('hh',(.58,1.07,.735,1.08,2.7,2.92),[((1.07,.9,2.92),(1,0,1.2)),((.58,1.08,2.92),(0,1,.5))]); done(g,'paint',hh,.04,4)
    put(g,'dark',hl([(.62,.8,2.9),(1.0,.8,2.9),(.62,1.03,2.9),(.98,1.03,2.9),(.62,.8,2.925),(.98,.8,2.925),(.62,1.0,2.925),(.96,1.0,2.925)]))
    put(g,'light',box(.64,.97,.99,1.015,2.9,2.93))
    for x in (.72,.86):
        put(g,'chrome',cyl('z',(x,.89),.07,2.9,2.927,20)); put(g,'light',cyl('z',(x,.89),.055,2.9,2.935,20)); put(g,'chrome',cyl('z',(x,.89),.012,2.93,2.94,8))
    put(g,'amber',box(.6,.68,.82,.86,2.9,2.93))
    put(g,'light',cyl('z',(.92,.56),.04,2.95,2.99,12)); put(g,'chrome',cyl('z',(.92,.56),.052,2.945,2.985,12))
    # ---------------- windshield frame -> folds inside the cab: glass, rubber gasket, centre post, parked wipers ----------------
    g='t_wind'
    fr=hl([(x,y,z) for x in (-1.06,1.06) for (y,z) in ((1.70,2.80),(2.72,2.68),(1.70,2.74),(2.72,2.62))])
    boolean(fr,hl([(x,y,z) for x in (-.93,.93) for (y,z) in ((1.8,2.85),(2.6,2.75),(1.8,2.6),(2.6,2.5))])); done(g,'paint',fr,.015,3)
    put(g,'glass',hl([(x,y,z) for x in (-.94,.94) for (y,z) in ((1.79,2.78),(2.61,2.7),(1.79,2.765),(2.61,2.685))]))
    gz=lambda y,o=0:2.78-.0976*(y-1.79)+o
    gk=hl([(x,y,gz(y,o)) for x in (-.93,.93) for y in (1.8,2.6) for o in (0,.008)])
    boolean(gk,hl([(x,y,gz(y,o)) for x in (-.9,.9) for y in (1.83,2.57) for o in (-.01,.02)])); put(g,'dark',gk)
    put(g,'chrome',box(-.012,.012,1.8,2.6,2.735,2.79))
    for xp in (-.78,.08):
        z0=gz(1.84,.018); put(g,'gun',cyl('z',(xp,1.84),.03,z0-.012,z0+.012,10))
        put(g,'dark',bar((xp,1.84,z0+.004),(xp+.64,1.9,gz(1.9,.02)),.011,6))
        put(g,'dark',box(xp+.1,xp+.68,1.885,1.905,gz(1.9,.014),gz(1.9,.03)))
    # ---------------- roof -> back plate: sun visor, marker lamps, hatch, beacons, air horns ----------------
    g='t_roof'
    rf=chopped('rf',(-1.06,1.06,2.67,2.8,1.22,2.78),symm([((0,2.8,2.78),(0,1,1.4)),((1.06,2.8,0),(1,1,0))])); done(g,'paint',rf,.05,5)
    put(g,'dark',hl([(x,y,z) for x in (-1.0,1.0) for (y,z) in ((2.69,2.78),(2.73,2.86),(2.7,2.78),(2.74,2.86))]))
    for x in (-.6,-.3,0,.3,.6): put(g,'amber',cbox(x-.06,x+.06,2.73,2.77,2.8,2.86,.008))
    put(g,'frame',cbox(-.45,.45,2.8,2.83,1.6,2.2,.01)); put(g,'gun',cbox(-.38,.38,2.83,2.85,1.68,2.12,.008))
    for k in range(4): put(g,'dark',box(-.3,.3,2.85,2.853,1.75+k*.1,1.78+k*.1))
    for x in (-.8,.8): put(g,'amber',cyl('y',(x,1.45),.06,2.8,2.9,14)); put(g,'gun',cyl('y',(x,1.45),.08,2.79,2.82,14))
    for x in (-.58,.58):
        put(g,'chrome',cyl('z',(x,2.845),.028,1.3,1.62,12,.068)); put(g,'gun',box(x-.02,x+.02,2.8,2.82,1.4,1.5))
    # ---------------- cab back walls ----------------
    g='t_backU'
    w=box(-1.05,1.05,1.75,2.65,1.2,1.3); done(g,'paint',w,.035,4)
    put(g,'dark',box(-.34,.34,2.15,2.45,1.19,1.205)); put(g,'glass',box(-.32,.32,2.17,2.43,1.188,1.2))
    for x in (-.8,.8): put(g,'frame',box(x-.06,x+.06,1.8,2.6,1.185,1.2))
    g='t_backL'
    w=box(-1.05,1.05,.62,1.7,1.28,1.36); done(g,'paint',w,.03,4)
    for y in (.8,1.05,1.3,1.55): put(g,'frame',box(-.95,.95,y,y+.06,1.27,1.28))
    # ---------------- chassis: ladder frame + mixer subframe (cut into the legs in robot mode) ----------------
    g='t_chassis'
    for s in (1,-1):
        X=lambda a,b_:(min(s*a,s*b_),max(s*a,s*b_))
        done(g,'frame',box(*X(.48,.62),.72,.98,-3.1,1.9),.008)
        for y in (.72,.95): put(g,'gun',box(*X(.48,.7),y,y+.03,-3.1,1.9))
        for z in [-2.9+k*.35 for k in range(14)]: put(g,'chrome',cyl('x',(.85,z),.014,*X(.62,.635),6))   # frame bolts
        # mixer subframe sill on top of the rail
        done(g,'gun',box(*X(.46,.6),.98,1.06,-2.38,.42),.006)
        # side toolbox hung off the rail under the drum (behind the thigh in robot mode)
        done(g,'gun',box(*X(.62,.885),.812,1.058,-.8,-.33),.012)
        put(g,'paint',cbox(*X(.884,.9),.83,1.04,-.785,-.345,.01)); put(g,'black',box(*X(.899,.903),1.0,1.006,-.775,-.355))
        for z in (-.7,-.43): put(g,'chrome',cbox(*X(.9,.915),.97,1.0,z-.025,z+.025,.005))
        for y in (.87,.93): put(g,'dark',box(*X(.899,.902),y,y+.01,-.74,-.39))
        # floor: chequer-plate deck between the rails behind the cab (legs/forearms/waist back plates in robot mode)
        done(g,'gun',box(*X(.03,.48),.72,.745,-3.08,.53),.004)
        for k in range(72):
            z=-3.02+k*.0495; a=.25 if k%2 else -.25
            for x0 in (.07,.19,.31):
                cx=s*(x0+.04); put(g,'frame',hl([(cx+dx*math.cos(a)-dz*math.sin(a),y,z+dx*math.sin(a)+dz*math.cos(a)) for dx in (-.04,.04) for dz in (-.007,.007) for y in (.745,.751)]))
    for k in range(6): put(g,'gun',box(-.5,.5,.76,.92,-2.9+k*.95,-2.8+k*.95))
    for z in (-2.3,-1.85,-1.4,-.95,-.5,-.05,.36): done(g,'frame',box(-.46,.46,1.0,1.06,z-.04,z+.04),.004)
    # front pedestal + planetary gearbox that drives the drum
    pd=chopped('pd',(-.74,.74,1.06,2.32,1.28,1.6),symm([((.74,2.32,0),(1,.8,0))])); done(g,'paint',pd,.05,4)
    put(g,'gun',box(-.5,.5,1.5,2.1,1.22,1.28))
    gb=cyl('z',(0,2.3),.34,.95,1.3,24); done(g,'frame',gb,.012)
    for a in range(12):
        c,s_=math.cos(a*math.pi/6),math.sin(a*math.pi/6)
        put(g,'frame',hl([(c*r-s_*t,2.3+s_*r+c*t,z) for r in (.33,.37) for t in (-.018,.018) for z in (.98,1.27)]))
    put(g,'gun',cyl('z',(0,2.3),.24,.82,.95,20))
    for a in range(8): put(g,'chrome',cyl('z',(.27*math.cos(a*math.pi/4),2.3+.27*math.sin(a*math.pi/4)),.025,.93,.97,8))
    put(g,'gun',cyl('x',(2.05,1.12),.09,.3,.46,12)); put(g,'dark',bar((.38,2.05,1.2),(.44,1.3,1.22),.025))
    # side under-run guards and air tanks (front section only, under the cab back)
    for s_ in (1,-1):
        X=lambda a,b_:(min(s_*a,s_*b_),max(s_*a,s_*b_))
        for y in (.44,.66): done(g,'black',box(*X(.86,.9),y,y+.08,.58,1.38),.006)
        for z in (.75,1.3): put(g,'gun',box(*X(.62,.86),.42,.76,z-.03,z+.03))
        put(g,'chrome',cyl('z',(s_*.76,.58),.09,.6,1.1,16))
        for z in (.7,1.0): put(g,'black',cyl('z',(s_*.76,.58),.095,z-.02,z+.02,16))
        put(g,'gun',cyl('z',(s_*.76,.58),.02,1.1,1.14,8))
    # ---------------- drum halves: smooth plain shell, weld seams, roller ring, mixing fins in the mouth ----------------
    for side in ('drumR',):
        g='t_'+side
        M=Tm(0,2.15,-.95)@Rm(.1,'X')
        prof0=[(-1.94,.5),(-1.8,.52),(-1.3,.75),(-.8,.97),(.8,.97),(1.075,.85),(1.35,.72),(1.47,.7)]
        def r0(z):
            for (z0,r0_),(z1,r1) in zip(prof0,prof0[1:]):
                if z0<=z<=z1: return r0_+(r1-r0_)*(z-z0)/(z1-z0)
            return prof0[-1][1]
        # dense profile with the cone/barrel kinks rounded off (a few smoothing passes, ends kept)
        zs=[-1.94,-1.9,-1.86]+[-1.82+k*.06 for k in range(55) if -1.82+k*.06<1.45]+[1.47]
        rs=[r0(z) for z in zs]
        for _ in range(6): rs=[rs[0]]+[(rs[i-1]+2*rs[i]+rs[i+1])/4 for i in range(1,len(rs)-1)]+[rs[-1]]
        rs=[min(r,.97) for r in rs]
        prof=list(zip(zs,rs))
        sh=solid_rev('drum',prof,-math.pi/2,math.pi/2,NS,.03,M); finish(sh,0,1); put(g,'white',sh)
        def rz(z):
            for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
                if z0<=z<=z1: return r0+(r1-r0)*(z-z0)/(z1-z0)
            return prof[-1][1]
        def helix(st,z0,z1,turn,w,h0,h1,rad=False,step=.03):
            # ribbon along a=st+z*turn on the drum (rad=False: band lying on the surface, w along z, h0..h1 above it;
            # rad=True: blade standing inward from the inner wall, w thick, from radius-h0 down to radius-h1); clipped to x>=0
            bm=bmesh.new(); rows=[]; n=max(2,int((z1-z0)/step))
            for k in range(n+1):
                z=z0+(z1-z0)*k/n; a=st+z*turn; R=[]
                Q=((-w/2,h0),(w/2,h0),(w/2,h1),(-w/2,h1))
                for dz,dh in Q:
                    r=rz(z+dz)+dh if not rad else rz(z+dz)-.03-dh
                    R.append(bm.verts.new(G(*(M@Vector((r*math.cos(a),r*math.sin(a),z+dz))))))
                rows.append(R)
            for A,B in zip(rows,rows[1:]):
                for i in range(4): j=(i+1)%4; bm.faces.new((A[i],A[j],B[j],B[i]))
            bm.faces.new(rows[0]); bm.faces.new(list(reversed(rows[-1])))
            bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=Vector((.0015,0,0)),plane_no=Vector((1,0,0)),clear_inner=True)
            bmesh.ops.holes_fill(bm,edges=bm.edges,sides=0)
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            return link('hx',bm)
        for st in (0,math.pi):
            o=helix(st+1.0,-1.98,-1.62,4.0,.025,0,.16,rad=True,step=.02); put(g,'gun',o)   # mixing fins seen in the mouth
        # weld seams and the roller ring
        for z,r,w,t,m_ in ((-.8,.975,.025,.012,'frame'),(.8,.975,.025,.012,'frame'),(-1.3,.755,.02,.01,'frame'),(1.075,.855,.02,.01,'frame')):
            put(g,m_,solid_rev('sm',[(z-w/2,r),(z+w/2,r)],-math.pi/2,math.pi/2,NS,t+.02,M))
        put(g,'gun',solid_rev('rg',[(-.6,1.005),(-.5,1.005)],-math.pi/2,math.pi/2,NS,.05,M))
        put(g,'chrome',solid_rev('rg2',[(-.59,1.012),(-.51,1.012)],-math.pi/2,math.pi/2,NS,.01,M))
        # front head with drive flange and bolt ring; rear neck ring; dark drum interior behind the mouth
        put(g,'paint',solid_rev('fh',[(1.47,.7),(1.52,.66),(1.56,.4)],-math.pi/2,math.pi/2,NS,.04,M))
        put(g,'gun',solid_rev('fc',[(1.54,.41),(1.56,.41)],-math.pi/2,math.pi/2,NS,.4,M))
        for k in range(6):
            a=-math.pi/2+math.pi*(k+.5)/6; put(g,'chrome',hl([tuple(M@Vector((rr*math.cos(a+da),rr*math.sin(a+da),z))) for rr in (.5,.53) for da in (-.04,.04) for z in (1.5,1.53)]))
        put(g,'gun',solid_rev('rn',[(-1.98,.545),(-1.9,.545)],-math.pi/2,math.pi/2,NS,.065,M))
        put(g,'dark',solid_rev('in',[(-1.64,.6),(-1.62,.6)],-math.pi/2,math.pi/2,NS,.59,M))
    # ---------------- discharge chute + charge hopper = back cannon (authored in the part's own frame) ----------------
    g='t_chute'
    put(g,'paint',cyl('z',(0,0),.21,-.3,.86,24)); put(g,'gun',cyl('z',(0,0),.27,.82,.98,24)); put(g,'bore',cyl('z',(0,0),.15,.9,.99,16))
    put(g,'chrome',cyl('z',(0,0),.245,.97,.985,24))
    for z in (-.05,.3,.6): put(g,'frame',cyl('z',(0,0),.225,z-.03,z+.03,24))
    tr=hl([(x,y,z) for z in (-.1,.95) for x,y in ((-.27,-.06),(.27,-.06),(-.23,-.24),(.23,-.24))]); done(g,'gun',tr,.025,3)
    for z in (.1,.45,.8): put(g,'frame',box(-.25,.25,-.25,-.06,z-.02,z+.02))
    for s in (1,-1):
        for k in range(4): put(g,'yellow' if k%2==0 else 'dark',box(min(s*.2,s*.23),max(s*.2,s*.23),-.18,.18,-.05+k*.25,.2+k*.25))
    hp=cyl('y',(0,-.35),.46,.6,.12,28,.18); hi=cyl('y',(0,-.35),.41,.62,.15,28,.14); boolean(hp,hi); done(g,'paint',hp,.012,3)
    rm_=cyl('y',(0,-.35),.48,.58,.64,28); boolean(rm_,cyl('y',(0,-.35),.43,.5,.7,28)); done(g,'gun',rm_,.006)
    rc_=cyl('y',(0,-.35),.49,.6,.62,28); boolean(rc_,cyl('y',(0,-.35),.47,.5,.7,28)); put(g,'chrome',rc_)
    put(g,'dark',cyl('y',(0,-.35),.16,.1,.14,16))
    for a in range(4): put(g,'frame',bar((.44*math.cos(a*math.pi/2+.4),.58,-.35+.44*math.sin(a*math.pi/2+.4)),(.2*math.cos(a*math.pi/2+.4),.14,-.35+.2*math.sin(a*math.pi/2+.4)),.025))
    done(g,'gun',cbox(-.16,.16,-.16,.16,-.48,-.14,.02),.004)
    put(g,'frame',cyl('z',(0,0),.19,-.32,-.26,24))                       # swivel ring
    # ---------------- spare chute extensions hung under the drum (both sides) -> slide onto the shoulder cannon in robot mode ----------------
    for g,sx,r in (('t_chxA',1,.19),('t_chxB',-1,.165)):
        cx=sx*.9
        # hollow barrel: open bore at both ends, dark baffle deep inside so the muzzle reads as a hole
        tb=cyl('z',(cx,.55),r,-.77,-.13,24); boolean(tb,cyl('z',(cx,.55),r-.04,-.8,-.1,24)); done(g,'paint',tb,.008)
        for z0,z1 in ((-.77,-.72),(-.18,-.13)):
            rg=cyl('z',(cx,.55),r+.022,z0,z1,24); boolean(rg,cyl('z',(cx,.55),r-.02,z0-.03,z1+.03,24)); done(g,'gun',rg,.006)
        ln=cyl('z',(cx,.55),r-.04,-.765,-.135,24); boolean(ln,cyl('z',(cx,.55),r-.06,-.8,-.1,24)); put(g,'bore',ln)   # bore liner
        put(g,'bore',cyl('z',(cx,.55),r-.06,-.47,-.43,20))
        cr=cyl('z',(cx,.55),r+.008,-.3,-.28,24); boolean(cr,cyl('z',(cx,.55),r-.02,-.33,-.25,24)); put(g,'chrome',cr)
        for z in (-.62,-.26): put(g,'gun',box(cx-.035,cx+.035,.55+r-.02,.811,z-.03,z+.03))
    # ---------------- rear pedestal: box-section A-frame, crossmembers, ladder, work lamp ----------------
    g='t_aframe'
    for s in (1,-1):
        done(g,'paint',bar((s*.74,.88,-2.98),(s*.36,2.72,-2.98),.075,4,math.pi/4),.025,3)
        put(g,'gun',hl([(s*x,y,z) for x,y in ((.62,.88),(.86,.88),(.7,1.18)) for z in (-2.93,-3.03)]))     # foot gusset
        put(g,'chrome',box(min(s*.2,s*.24),max(s*.2,s*.24),.9,2.5,-3.14,-3.1))
        put(g,'gun',box(min(s*.22,s*.4),max(s*.22,s*.4),2.42,2.46,-3.12,-3.02))                           # ladder top hooks
    done(g,'paint',cbox(-.52,.52,2.25,2.36,-3.05,-2.91,.015),.02,3); done(g,'paint',cbox(-.72,.72,1.2,1.3,-3.05,-2.91,.015),.02,3)
    for k in range(6): put(g,'gun',cyl('x',(1.0+k*.27,-3.12),.022,-.2,.2,8))
    put(g,'gun',cbox(-.12,.12,2.36,2.42,-3.04,-2.94,.01)); put(g,'light',box(-.09,.09,2.37,2.41,-3.045,-3.04))
    # ---------------- door: window with vent pane, handle recess, mirror arms, west-coast mirror and spot mirror ----------------
    g='t_doorR'
    dr=chopped('dr',(.96,1.06,1.2,2.67,1.26,2.78),[((1.06,2.67,2.78),(0,1,.5)),((1.06,1.2,2.78),(0,-1,.4))])
    rnd(dr,.035,4)
    boolean(dr,box(1.04,1.1,1.95,2.55,1.55,2.62))
    # door shut lines (rear quarter panel behind, front corner ahead) and a recessed lower entry step
    DG=[(1.25,2.6,1.468,1.48),(1.25,2.6,2.655,2.667),(2.588,2.6,1.468,2.667),(1.25,1.262,1.468,2.667)]
    for y0,y1,z0,z1 in DG: boolean(dr,box(1.05,1.1,y0,y1,z0,z1))
    boolean(dr,box(1.0,1.1,1.29,1.39,1.56,1.96)); done(g,'paint',dr,.01)
    for y0,y1,z0,z1 in DG: put(g,'black',box(1.05,1.052,y0,y1,z0,z1))
    put(g,'gun',box(1.0,1.002,1.29,1.39,1.56,1.96)); put(g,'gun',box(1.0,1.058,1.29,1.302,1.56,1.96))
    for z in (1.6,1.68,1.76,1.84,1.92): put(g,'frame',box(1.004,1.054,1.302,1.307,z,z+.02))
    put(g,'chrome',box(1.052,1.06,1.29,1.296,1.56,1.96))
    # window rubber gasket
    for y0,y1,z0,z1 in ((1.95,1.966,1.55,2.62),(2.534,2.55,1.55,2.62),(1.95,2.55,1.55,1.566),(1.95,2.55,2.604,2.62)): put(g,'black',box(1.04,1.058,y0,y1,z0,z1))
    put(g,'glass',box(1.04,1.045,1.95,2.55,1.55,2.62)); put(g,'dark',box(1.045,1.052,1.95,1.98,1.55,2.62))
    put(g,'dark',box(1.045,1.05,1.95,2.55,2.31,2.33))
    for y in (1.55,1.75): put(g,'frame',box(1.058,1.064,y,y+.012,1.35,2.65))
    put(g,'dark',box(1.056,1.06,1.67,1.77,1.53,1.77)); put(g,'chrome',cbox(1.058,1.08,1.7,1.74,1.55,1.75,.008)); put(g,'chrome',cyl('x',(1.72,1.8),.012,1.058,1.068,8))
    put(g,'chrome',cyl('y',(1.09,1.32),.018,1.3,2.5,10)); [put(g,'chrome',box(1.06,1.09,y,y+.02,1.31,1.33)) for y in (1.3,2.48)]
    put(g,'black',box(1.0,1.18,1.2,1.25,1.5,2.0)); put(g,'gun',box(1.02,1.16,1.25,1.255,1.52,1.98))
    for a,b_ in (((1.06,2.42,2.55),(1.3,2.32,2.6)),((1.06,2.0,2.55),(1.3,2.08,2.6))):
        put(g,'chrome',bar(a,b_,.02,8)); put(g,'gun',cbox(1.055,1.08,a[1]-.04,a[1]+.04,2.51,2.59,.008))
    mh=chopped('mh',(1.28,1.41,1.95,2.5,2.48,2.7),[((1.41,2.5,2.48),(1,0,-1))]); done(g,'black',mh,.025)
    put(g,'glass',box(1.3,1.39,2.0,2.45,2.47,2.48))
    put(g,'chrome',bar((1.06,1.86,2.55),(1.26,1.84,2.6),.016,8))
    put(g,'black',cyl('z',(1.32,1.84),.075,2.56,2.64,16)); put(g,'glass',cyl('z',(1.32,1.84),.062,2.552,2.56,16))
    # ---------------- cab fender with the front arch -> shoulder pad ----------------
    g='t_fenderR'
    fd=box(.95,1.1,.5,1.19,1.26,2.78); rnd(fd,.04,4); boolean(fd,cyl('x',(.5,1.95),.6,.9,1.2,36)); done(g,'black',fd,.01)
    lp=cyl('x',(.5,1.95),.66,1.06,1.12,36); boolean(lp,cyl('x',(.5,1.95),.6,1.0,1.2,36)); boolean(lp,box(1.0,1.2,-.3,.5,0,3)); done(g,'black',lp,.008)
    put(g,'amber',box(1.09,1.11,.95,1.0,2.55,2.7))
    for y in (.58,.86):
        put(g,'black',box(1.0,1.115,y,y+.04,1.27,1.39)); put(g,'chrome',box(1.105,1.12,y,y+.04,1.27,1.39))
        for k in range(3): put(g,'gun',box(1.0,1.1,y+.04,y+.045,1.29+k*.035,1.305+k*.035))
    # ---------------- side tanks: water tank (right), fuel tank (left) -> thigh armour ----------------
    g='t_tankR'
    tk=cyl('z',(.78,1.15),.32,-.02,.86,32); done(g,'paint',tk,.05,5)
    for z in (-.08,.92): put(g,'paint',cyl('z',(.78,1.15),.26,z,z+.06 if z<0 else z-.06,32,.3))
    for z in (.12,.72): put(g,'black',cyl('z',(.78,1.15),.335,z-.04,z+.04,32)); put(g,'chrome',box(1.1,1.125,1.1,1.2,z-.03,z+.03))
    put(g,'chrome',cyl('y',(.78,.42),.07,1.44,1.52,14)); put(g,'chrome',box(1.09,1.11,.95,1.35,.38,.46))
    put(g,'glass',box(1.088,1.11,1.08,1.22,.3,.34)); put(g,'chrome',box(1.085,1.112,1.07,1.08,.29,.35)); put(g,'chrome',box(1.085,1.112,1.22,1.23,.29,.35))
    g='t_tankL'
    ft=chopped('ft',(-1.06,-.5,.84,1.48,-.04,.88),[((-1.06,.84,0),(-1,-1,0)),((-1.06,1.48,0),(-1,1,0))]); done(g,'chrome',ft,.05,5)
    for z in (.1,.7): put(g,'black',box(-1.08,-.48,.82,1.5,z-.04,z+.04)); put(g,'gun',box(-1.085,-1.075,1.1,1.22,z-.025,z+.025))
    put(g,'gun',cyl('y',(-.78,.35),.07,1.48,1.53,14)); put(g,'chrome',cyl('y',(-.78,.35),.05,1.53,1.55,14))
    # ---------------- rear mudguards: ribbed covers over the tandem wheels ----------------
    for gn,cz,front in (('t_covFR',-1.45,True),('t_covRR',-2.5,False)):
        g=gn
        done(g,'black',hl([(x,y,z) for x in (.64,1.16) for (y,z) in ((1.08,cz-.5),(1.12,cz-.5),(1.12,cz+.5),(1.08,cz+.5))]),.015,3)
        for e in ((1,.62 if front else .52),(-1,.52 if front else .62)):
            sg,L=e; done(g,'black',hl([(x,y,cz+sg*z) for x in (.64,1.16) for (y,z) in ((1.08,.5),(1.12,.5),(1.0,L),(.96,L-.03))]),.006)
        for k in range(5): put(g,'gun',box(.66,1.14,1.12,1.13,cz-.4+k*.2,cz-.34+k*.2))
        put(g,'chrome',box(1.16,1.18,1.06,1.1,cz-.5,cz+.5))
        if front: put(g,'amber',box(1.18,1.19,1.065,1.095,cz+.34,cz+.46))
        else: put(g,'gun',box(.66,1.14,.93,1.0,cz-.63,cz-.58)); put(g,'rubber',box(.68,1.12,.55,.935,cz-.615,cz-.59))
    # ---------------- rear lamp bar -> heel ----------------
    g='t_lbarR'
    lb=chopped('lb',(.1,1.0,.7,1.0,-3.16,-3.02),[((1.0,1.0,-3.16),(1,0,-1))]); done(g,'black',lb,.04,4)
    put(g,'tail',box(.62,.92,.78,.94,-3.17,-3.16)); put(g,'amber',box(.44,.58,.78,.94,-3.17,-3.16)); put(g,'light',box(.28,.4,.82,.92,-3.17,-3.16))
    for x0,x1 in ((.62,.92),(.44,.58),(.28,.4)): put(g,'chrome',box(x0-.01,x1+.01,.765,.775,-3.172,-3.158))
    put(g,'chrome',box(.12,.98,.7,.73,-3.18,-3.15))

    # ---------------- truck wheel (wheel frame: axle along x, before the game's 1.2 scale): tyre with chevron lugs, steel disc ----------------
    g='w_truck'
    WM=Rm(math.pi/2,'Y')
    ty=lathe('ty',[(-.15,.27),(-.162,.32),(-.16,.38),(-.148,.41),(-.12,.418),(.12,.418),(.148,.41),(.16,.38),(.162,.32),(.15,.27),(.12,.262),(-.12,.262)],56,WM); finish(ty,0,1); put(g,'rubber',ty)
    for k in range(32):
        a=2*math.pi*k/32; sd=1 if k%2 else -1
        P=[]
        for da in (-.055,.055):
            for z in (sd*.015,sd*.155):
                for r in (.415,.44): P.append(tuple(WM@Vector((r*math.cos(a+da+z*.5),r*math.sin(a+da+z*.5),z))))
        put(g,'rubber',hl(P))
    put(g,'dark',lathe('sw',[(.161,.33),(.165,.33),(.165,.35),(.161,.35)],48,WM))
    rim=lathe('rm',[(-.13,.262),(-.13,.24),(-.06,.22),(-.05,.12),(.05,.12),(.06,.22),(.13,.24),(.13,.262)],40,WM); finish(rim,0,1); put(g,'white',rim)
    put(g,'chrome',cyl('x',(0,0),.12,-.09,.09,24)); put(g,'gun',cyl('x',(0,0),.07,-.13,.13,16)); put(g,'chrome',cyl('x',(0,0),.045,-.15,.15,12))
    for k in range(10):
        a=2*math.pi*k/10; y,z=.095*math.cos(a),.095*math.sin(a)
        put(g,'gun',cyl('x',(y,z),.014,-.105,.105,6))
    for k in range(8):
        a=2*math.pi*(k+.5)/8; y,z=.175*math.cos(a),.175*math.sin(a)
        put(g,'dark',cyl('x',(y,z),.03,-.07,.07,12))
    put(g,'chrome',cyl('x',(.2,.06),.008,.05,.11,6))                       # valve stem


# =====================================================================================================================
# ROBOT body (bone-local; limbs right side, mirrored in the game). Car parts ride on it per layout_m.py.
# =====================================================================================================================
def sph(r,cx=0,cy=0,cz=0,n=10):
    P=[(cx,cy+r,cz),(cx,cy-r,cz)]
    for i in range(1,n//2):
        t=math.pi*i/(n//2); rr=r*math.sin(t); y=r*math.cos(t)
        for k in range(n): a=2*math.pi*k/n; P.append((cx+rr*math.cos(a),cy+y,cz+rr*math.sin(a)))
    return hl(P)
HEAD_SC=1.12
WB,WT,NB,AK,AKS,CH=[float(v) for v in os.environ.get('JT','-.158,.312,-.003,.148,.1,1.539').split(',')]
if want('robot'):
    # ---------------- hips: pelvis block, crotch, codpiece, hip sockets ----------------
    g='r_hips'
    done(g,'gun',cbox(-.62,.62,.06,.2,-.28,.36,.03))
    done(g,'frame',chopped('cr',(-.08,.08,-.36,.07,-.28,.34),[((0,-.36,.34),(0,-1,1)),((0,-.36,-.28),(0,-1,-1))]))
    done(g,'paint',chopped('cp',(-.19,.19,-.3,.22,.35,.43),[((0,-.3,.43),(0,-1,.8)),((.19,.22,.43),(1,0,.6)),((-.19,.22,.43),(-1,0,.6))]))
    put(g,'yellow',box(-.12,.12,.08,.13,.43,.44)); put(g,'dark',box(-.12,.12,.13,.15,.43,.44))
    for s in (1,-1):
        done(g,'frame',cbox(min(s*.61,s*.7),max(s*.61,s*.7),-.3,.2,-.22,.22,.02))
        put(g,'gun',hl(octx(.09,min(s*.7,s*.74),max(s*.7,s*.74),-.12,0)))
        done(g,'paint',chopped('hp',(min(s*.38,s*.62),max(s*.38,s*.62),.06,.2,.36,.42),[((s*.62,.06,.42),(s*1,-.6,.6))]))
        done(g,'gun',cbox(min(s*.22,s*.36),max(s*.22,s*.36),0,.19,.3,.4395,.01))           # belly lamp mount
        done(g,'frame',cbox(min(s*.27,s*.53),max(s*.27,s*.53),.0315,.08,-.15,.15,.015))     # hip socket cup over the ball
        put(g,'chrome',hl(octx(.065,min(s*.5915,s*.62),max(s*.5915,s*.62),-.16,0))); put(g,'gun',hl(octx(.09,min(s*.6,s*.612),max(s*.6,s*.612),-.16,0)))
    # ---------------- waist: abdomen drum with ribs ----------------
    g='r_waist'
    done(g,'gun',hl(octy(.36,-.12,.31,0,-.01,.28)))
    put(g,'frame',hl(octy(.3,WB,-.11,0,0))); put(g,'chrome',hl(octy(.32,WB+.02,-.12,0,0)))
    put(g,'frame',hl(octy(.3,.28,WT,0,0))); put(g,'chrome',hl(octy(.32,.28,WT-.01,0,0)))
    for k in range(3): put(g,'frame',hl(octy(.4,.03+k*.1,.08+k*.1,0,-.01,.3)))
    done(g,'paint',chopped('ab',(-.24,.24,.02,.29,.2,.31),[((0,.02,.31),(0,-1,.5))]))
    # ---------------- chest: built around the chassis front section (rails, crossmembers, guards, air tanks) ----------------
    g='r_chest'
    done(g,'frame',cbox(-.84,.84,-.12,1.0,-.48,-.28,.03))          # back wall behind the rails
    done(g,'gun',cbox(-.46,.46,.02,.83,-.28,.28,.02))              # centre between rails and crossmembers
    done(g,'gun',cbox(-.46,.46,-.12,.02,-.02,.28,.02))
    done(g,'frame',cbox(-.88,.88,.97,1.0,-.48,.28,.02))             # top deck over the frame
    for s in (1,-1):
        X=lambda a,b_:(min(s*a,s*b_),max(s*a,s*b_))
        done(g,'gun',cbox(*X(.72,.88),.62,.95,-.28,.2995,.02))
        put(g,'gun',hl(octx(.17,*X(.875,1.0),.74,0))); put(g,'frame',hl(octx(.2,*X(.875,.93),.74,0)))
        put(g,'chrome',hl(octx(.13,*X(.99,1.04),.74,0))); put(g,'gun',hl(octx(.185,*X(.96,.985),.74,0)))   # shoulder socket on the ball
        done(g,'gun',cyl('x',(.74,0),.26,*X(.885,.955),32),.01,2)                                         # heavy bolted collar
        for k in range(8):
            a=2*math.pi*k/8+.39; put(g,'chrome',cyl('x',(.74+.215*math.cos(a),.215*math.sin(a)),.024,*X(.95,.968),6))
        # trapezius armour rising round the sunk head
        done(g,'paint',chopped('tz',(*X(.6,.92),1.0,1.4,-.46,.24),[((s*.6,1.4,.24),(0,1,.9)),((s*.92,1.18,0),(s*1,1.5,0)),((s*.6,1.4,-.46),(0,1,-1.2))]))
        put(g,'gun',box(*X(.62,.88),1.0,1.06,.24,.27))
        # flush side cladding closing the cab-face stack against the chest sides
        done(g,'paint',cbox(*X(.821,.88),-.2,.975,.3,.83,.015))
        put(g,'dark',box(*X(.879,.884),.1,.7,.45,.47)); put(g,'dark',box(*X(.879,.884),-.1,.9,.68,.7))
        # drum-wing mount: knuckle on the back corner, arm running back outside the cab walls, end shaped to the drum shell
        done(g,'gun',cbox(*X(.8,1.2),.84,1.04,-.47,-.36,.015))
        put(g,'chrome',hl(octy(.035,.82,1.06,s*1.13,-.42)))
        done(g,'frame',chopped('wa',(*X(1.07,1.19),.86,1.02,-1.2,-.36),[((s*1.07,.86,-1.026),(-.3*s,-.06,-1))]),.008)
        for z in (-.6,-.85): put(g,'chrome',hl(octx(.02,*X(1.185,1.2),.94,z)))
    # chute turret on the right shoulder blade
    done(g,'gun',cbox(.62,1.02,.98,1.47,-.71,-.45,.02)); put(g,'frame',hl(octy(.15,1.4,CH,.82,-.6)))
    # ---------------- neck ----------------
    g='r_neck'
    put(g,'gun',hl(octy(.13,0,.05,0,0))); put(g,'dark',hl(octy(.1,.05,.07,0,0))); put(g,'frame',hl(octy(.17,NB,0,0,0)))
    # ---------------- head (heavy villain style): armoured dome helmet with a spiked crest ridge, exhaust stacks, a heavy
    #                  scowling brow over narrow red eyes, recessed gunmetal face, protruding jaw with a toothed grille,
    #                  angled cheek guards and ear cylinders with red lenses
    g='r_head'
    hm=chopped('hm',(-.28,.28,.12,.55,-.3,.1),symm([((.28,.55,0),(1,1.3,0)),((0,.55,.1),(0,1,.7)),((0,.55,-.3),(0,1,-.8)),((0,.12,-.3),(0,-.6,-1))]))
    rnd(hm,.04,4); done(g,'paint',hm,.004)
    done(g,'gun',cbox(-.1,.1,-.0615,.12,-.15,-.03,.01),.004)                      # neck socket under the helmet
    fc=chopped('fc',(-.2,.2,-.04,.33,-.08,.17),symm([((0,0,.17),(.3,0,1))])); rnd(fc,.006,2); done(g,'gun',fc,.003)
    done(g,'silver',chopped('ns',(-.03,.03,.14,.31,.1,.2),[((0,.14,.2),(0,-.5,1)),((.03,.2,.2),(1,0,.6)),((-.03,.2,.2),(-1,0,.6))]),.004,2)
    jw=chopped('jw',(-.17,.17,-.055,.15,-.06,.23),symm([((0,-.02,.23),(0,-1,1)),((.17,0,.23),(1,0,.6)),((.17,-.055,0),(1,-1,0))]))
    rnd(jw,.008,2); done(g,'gun',jw,.003)
    put(g,'dark',box(-.12,.12,.015,.13,.2,.234))
    for k in range(6): x=-.1+k*.04; put(g,'silver',box(x-.007,x+.007,.025,.12,.226,.242))
    put(g,'chrome',box(-.125,.125,.128,.142,.2,.238))
    done(g,'gun',chopped('rg',(-.05,.05,.48,.6,-.29,.1),[((0,.6,.1),(0,1,.9)),((.05,.6,0),(1,1,0)),((-.05,.6,0),(-1,1,0))]),.006,2)
    for z,h in ((.05,.17),(-.05,.24),(-.15,.24),(-.24,.17)): put(g,'silver',hl([(x,.57,z+dz) for x in (-.04,.04) for dz in (-.045,.045)]+[(0,.57+h,z-.09),(0,.57+h-.02,z-.08)]))
    for s in (1,-1):
        X=lambda a,b_:(min(s*a,s*b_),max(s*a,s*b_))
        br=chopped('br',(*X(0,.27),.27,.42,.02,.27),[((0,.29,0),(s*.4,-1,0)),((0,.42,0),(-s*.1,1,0)),((0,.3,.27),(s*.25,-.3,1)),((s*.27,.33,.2),(s*1,0,.4))])
        rnd(br,.008,2); done(g,'paint',br,.003)
        zf=lambda x,o: .17-.3*x+o
        put(g,'dark',hl([(s*x,y,zf(x,o)) for x,y in ((.035,.245),(.185,.29),(.185,.335),(.04,.3)) for o in (-.004,.005)]))
        put(g,'eye',hl([(s*x,y,zf(x,o)) for x,y in ((.05,.262),(.17,.296),(.17,.318),(.055,.288)) for o in (.004,.009)]))
        ck=chopped('ck',(*X(.19,.3),-.02,.3,-.2,.17),[((s*.3,.1,.17),(s*1,0,.8)),((s*.19,-.02,.17),(s*.4,-1,0)),((s*.19,.3,.17),(s*.4,0,1))])
        rnd(ck,.008,2); done(g,'paint',ck,.003)
        done(g,'gun',cyl('x',(.2,-.08),.09,*X(.27,.35),16),.006,2)
        put(g,'tail',cyl('x',(.2,-.08),.05,*X(.349,.357),16)); put(g,'chrome',cyl('x',(.2,-.08),.062,*X(.347,.353),16))
        put(g,'gun',cyl('y',(s*.13,-.1),.045,.35,.82,16)); put(g,'chrome',cyl('y',(s*.13,-.1),.052,.82,.85,16)); put(g,'dark',cyl('y',(s*.13,-.1),.03,.85,.853,12))
        put(g,'chrome',cyl('y',(s*.13,-.1),.05,.6,.63,16))
    # ---------------- shoulder (sh): ball, pauldron top, long upper arm, elbow clevis, wheel axle ----------------
    g='r_sh'
    # heavy shoulder rotator: smooth ball with a chrome band, a big geared drum on the outer side, armoured face ring,
    # recessed hub with bolt circle round the wheel axle
    put(g,'gun',sph(.2,n=28)); put(g,'chrome',cyl('x',(0,0),.205,-.075,-.035,32))
    done(g,'frame',cyl('x',(0,0),.255,.0,.27,32),.012,2)
    for k in range(14):
        a=2*math.pi*k/14; ca,sa=math.cos(a),math.sin(a); t=lambda r,w: (r*ca-w*sa, r*sa+w*ca)
        done(g,'gun',hl([(x,*t(r,w)) for x in (.03,.24) for r in (.24,.3) for w in (-.028,.028)]),.006)
    done(g,'gun',cyl('x',(0,0),.275,.27,.305,32),.008,2)
    put(g,'chrome',cyl('x',(0,0),.2,.305,.318,32)); put(g,'dark',cyl('x',(0,0),.14,.318,.322,24))
    done(g,'gun',cyl('x',(0,0),.085,.322,.36,16),.006)
    for k in range(6):
        a=2*math.pi*k/6+.3; put(g,'chrome',cyl('x',(.235*math.cos(a),.235*math.sin(a)),.022,.305,.325,6))
    done(g,'frame',cbox(-.15,.4,.2,.66,-.3,.3,.03)); done(g,'frame',cbox(.4,.64,.55,.66,-.3,.3,.02))
    done(g,'paint',chopped('pd',(-.17,.63,.66,.74,-.34,.34),[((.63,.74,.34),(1,1,0)),((0,.74,.34),(0,1,1.2)),((0,.74,-.34),(0,1,-1.2))]),.025,3)
    put(g,'yellow',box(-.1,.5,.68,.7,.33,.346)); put(g,'dark',box(-.1,.5,.7,.72,.33,.346))
    done(g,'frame',cbox(-.25,.25,-.72,-.17,-.28,.28,.03))                       # upper-arm armour seated on the shoulder ball
    done(g,'paint',cbox(-.2,.2,-.68,-.28,.28,.32,.015),.012,3)
    for k in range(3): put(g,'dark',box(-.13,.13,-.6+k*.09,-.58+k*.09,.315,.325))
    for s in (1,-1): done(g,'gun',cbox(min(s*.21,s*.25),max(s*.21,s*.25),-1.04,-.68,-.15,.15,.02))
    put(g,'gun',hl(octx(.06,.18,.4,.02,0))); put(g,'chrome',hl(octx(.035,.17,.41,.02,0)))
    # ---------------- forearm (el): elbow barrel, long gauntlet, wrist cuff, wheel axle ----------------
    g='r_el'
    put(g,'gun',hl(octx(.17,-.2,.2,0,0))); put(g,'chrome',hl(octx(.07,-.205,.205,0,0)))
    done(g,'frame',chopped('fa',(-.3,.3,-1.03,-.14,-.32,.3),[((.3,-1.03,.3),(1,-.3,.5)),((-.3,-1.03,.3),(-1,-.3,.5)),((0,-.16,.3),(0,1,.6))]),.02)
    done(g,'paint',chopped('fp',(-.26,.26,-.95,-.28,.3,.38),[((0,-.28,.38),(0,1,.6)),((.26,-.95,.38),(1,-.2,.6)),((-.26,-.95,.38),(-1,-.2,.6))]),.025,3)
    for k in range(3): put(g,'dark',box(-.18,.18,-.86+k*.1,-.83+k*.1,.37,.39))
    done(g,'paint',chopped('fi',(-.34,-.3,-.97,-.3,-.25,.25),[((-.34,-.97,.25),(-1,0,.8)),((-.34,-.97,-.25),(-1,0,-.8))]),.006)
    done(g,'gun',cbox(-.26,.26,-1.05,-.99,-.28,.28,.015))
    put(g,'gun',hl(octx(.07,.3,.418,-.5,0))); put(g,'chrome',hl(octx(.04,.29,.418,-.5,0)))
    # ---------------- thigh (th): hip ball, long thigh armour, knee clevis ----------------
    g='r_th'
    put(g,'gun',sph(.19))
    done(g,'frame',chopped('tg',(-.28,.28,-1.45,-.16,-.3,.3),[((.28,-.25,0),(1,1,0)),((-.28,-.25,0),(-1,1,0))]),.02)
    done(g,'paint',chopped('tf',(-.24,.24,-1.4,-.32,.3,.37),[((0,-.32,.37),(0,1,.8)),((.24,-1.4,.37),(1,-.4,.4)),((-.24,-1.4,.37),(-1,-.4,.4))]),.025,3)
    done(g,'paint',chopped('to',(.28,.36,-1.35,-.3,-.24,.26),[((.36,-.3,.26),(1,.5,.4)),((.36,-1.35,.26),(1,-.5,.4))]),.015,3)
    for k in range(6): put(g,'dark',box(.355,.365,-1.14+k*.12,-1.1+k*.12,-.14,.14))
    for s in (1,-1): done(g,'gun',cbox(min(s*.23,s*.3),max(s*.23,s*.3),-1.73,-1.4,-.16,.16,.02))
    # ---------------- knee + shin (kn): barrel, lamp mount, long flared shin, wheel axle ----------------
    g='r_kn'
    put(g,'gun',hl(octx(.18,-.22,.22,0,0))); put(g,'chrome',hl(octx(.07,-.225,.225,0,0)))
    done(g,'gun',cbox(-.22,.22,-.42,.1,.2,.29,.02))
    done(g,'frame',chopped('sn',(-.34,.34,-1.59,-.15,-.32,.28),[((.34,-.17,0),(1,.25,0)),((-.34,-.17,0),(-1,.25,0)),((0,-.19,.28),(0,.6,1))]),.02)
    done(g,'paint',chopped('sf',(-.28,.28,-1.45,-.52,.28,.36),[((0,-.52,.36),(0,1,.5)),((.28,-1.45,.36),(1,0,.7)),((-.28,-1.45,.36),(-1,0,.7))]),.025,3)
    for k in range(5): put(g,'dark',box(-.14,.14,-1.37+k*.1,-1.34+k*.1,.35,.37))
    put(g,'gun',hl(octx(.07,.3,.438,-.75,.2))); put(g,'chrome',hl(octx(.04,.29,.438,-.75,.2)))
    # ---------------- foot (ft): sole, armoured toe, low heel, ankle guards ----------------
    g='r_ft'
    done(g,'gun',cbox(-.4,.4,-.09,.04,-.66,.92,.02))
    done(g,'paint',chopped('toe',(-.4,.4,.04,.26,.4,.92),[((0,.26,.5),(0,1,.55)),((.4,.04,.92),(1,0,.7)),((-.4,.04,.92),(-1,0,.7))]),.03,3)
    done(g,'frame',cbox(-.36,.36,.04,.05,-.66,.4,.01))
    done(g,'gun',chopped('ak',(-.24,.24,.045,.25,-.3,.26),[((0,AK,0),(0,1,AKS)),((0,.1,.26),(0,.5,1)),((0,.1,-.3),(0,.5,-1))]),.008)   # ankle housing
    for s in (1,-1): put(g,'chrome',hl(octx(.05,min(s*.24,s*.27),max(s*.24,s*.27),.09,0))); put(g,'gun',hl(octx(.035,min(s*.27,s*.28),max(s*.27,s*.28),.09,0)))
    for k in range(4): put(g,'dark',box(-.38+k*.2,-.3+k*.2,-.09,-.08,-.6,.86))
    # bigger, more imposing head: scale the whole head group about the head joint
    for (g_,m_),objs in BUCKET.items():
        if g_=='r_head':
            for o in objs:
                for v in o.data.vertices: v.co*=HEAD_SC

def split_bucket(src,dst,co,no):
    # move the part of every src object on the side n.(p-co)>0 into group dst (cut faces filled)
    Gco=Vector(G(*co)); Gno=Vector(G(*no))
    for (g_,m_),objs in list(BUCKET.items()):
        if g_!=src: continue
        keep=[]
        for o in objs:
            ds=[Gno.dot(v.co-Gco) for v in o.data.vertices]
            if min(ds)>=-1e-6: put(dst,m_,o); continue
            if max(ds)<=1e-6: keep.append(o); continue
            o2=o.copy(); o2.data=o.data.copy(); [c.objects.link(o2) for c in o.users_collection]
            for ob,ci in ((o,False),(o2,True)):
                bm=bmesh.new(); bm.from_mesh(ob.data)
                bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=Gco,plane_no=Gno,clear_inner=ci,clear_outer=not ci)
                cap=bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary])['faces']
                bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
                # cut caps are flat with sharp rims so the panel shading doesn't bend at the split
                for fc in cap:
                    fc.smooth=False
                    for e in fc.edges: e.smooth=False
                bm.to_mesh(ob.data); bm.free()
            keep.append(o); put(dst,m_,o2)
        if keep: BUCKET[(g_,m_)]=keep
        else: del BUCKET[(g_,m_)]
if any(k[0]=='t_doorR' for k in BUCKET): split_bucket('t_doorR','t_doorFR',(0,0,2.02),(0,0,-1))
if any(k[0]=='t_wind' for k in BUCKET):
    # windscreen frame: outer strips (outside the cab-corner seam line) fold flat onto the frame's back face
    split_bucket('t_wind','t_windSR',(.82,0,0),(1,0,0)); split_bucket('t_wind','t_windX',(-.82,0,0),(-1,0,0))
    for k in [k for k in BUCKET if k[0]=='t_windX']:
        for o in BUCKET.pop(k): bpy.data.objects.remove(o,do_unlink=True)
if any(k[0]=='t_backL' for k in BUCKET):
    # cab back walls: lower wall's outer strips (below the drum-mount knuckles) fold forward along the chest sides,
    # upper wall's outer strips fold flat onto its back face
    split_bucket('t_backL','t_backLSR',(.85,0,0),(1,0,0)); split_bucket('t_backLSR','t_backL',(0,1.58,0),(0,1,0))
    split_bucket('t_backL','t_backLX',(-.85,0,0),(-1,0,0)); split_bucket('t_backLX','t_backL',(0,1.58,0),(0,1,0))
    split_bucket('t_backU','t_backUSR',(.862,0,0),(1,0,0)); split_bucket('t_backU','t_backUX',(-.862,0,0),(-1,0,0))
    for k in [k for k in BUCKET if k[0] in ('t_backLX','t_backUX')]:
        for o in BUCKET.pop(k): bpy.data.objects.remove(o,do_unlink=True)
# =====================================================================================================================
PARTS={}
for (g,m_),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m_; PARTS[g+'_'+m_]=m_
print('PARTS',len(PARTS))
