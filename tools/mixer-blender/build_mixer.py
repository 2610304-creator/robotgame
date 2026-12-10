import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'frame_kit.py')).read())
# Slabshot (concrete mixer) modelled in Blender.
# TRUCK: one group per transforming part ('t_<part>'), authored in truck space (x across, y up, z forward, ground y=0);
#   the export moves each group to its part's car-mode origin (CP). Right-side parts only where the left is a mirror.
# ROBOT: one group per bone ('r_<bone>'), bone-local coordinates, right side for limbs (mirrored in the game).
# Materials: paint (purple), white (drum), black, frame, gun, chrome, glass, dark, light, amber, tail, plate, yellow, rubber, eye.
CP={'cab':(0,1.15,2.72),'lampR':(.82,.85,2.72),'wind':(0,2.2,2.72),'roof':(0,2.72,2.0),'backU':(0,2.2,1.26),'backL':(0,1.2,1.28),
    'chassis':(0,.85,-.6),'drumR':(0,2.15,-.95),'chute':(0,0,0),'aframe':(0,1.8,-2.95),'doorR':(1.01,1.925,2.02),'fenderR':(1.04,.874,2.0),
    'tankR':(.78,1.15,.42),'tankL':(-.78,1.15,.42),'covFR':(.9,1.1,-1.45),'covRR':(.9,1.1,-2.5),'lbarR':(.55,.85,-3.08)}
def sym(pts): return pts+[(-x,y,z) for x,y,z in pts if abs(x)>1e-6]
def done(g,m,o,bev=.006): finish(o,bev,1); put(g,m,o); return o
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
def bar(a,b,r,n=6):
    a=Vector(a); b=Vector(b); d=b-a; R=Tm(*a)@(Vector((0,1,0)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    return hl([(r*math.cos(i*2*math.pi/n),y,r*math.sin(i*2*math.pi/n)) for y in (0,d.length) for i in range(n)],R)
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
    # ---------------- cab face -> chest: wrap-around corners, heavy grille, emblem, centre bumper ----------------
    g='t_cab'
    f=chopped('cf',(-1.06,1.06,.52,1.70,2.62,2.9),symm([((1.06,1,2.78),(1,0,1.1)),((0,1.70,2.9),(0,1,1.6)),((1.06,1.7,2.8),(1,1,.4))]))
    boolean(f,chopped('gr',(-.66,.66,.8,1.4,2.84,3.0),symm([((.66,1.4,0),(1,-.18,0))])))
    boolean(f,box(-.3,.3,1.5,1.6,2.885,3.0))
    done(g,'paint',f,.008)
    put(g,'dark',box(-.66,.66,.8,1.4,2.835,2.85))
    for i in range(7):
        y=.84+i*.083; w=.6+.012*i
        b=hl([(-w,y,2.85),(w,y,2.85),(-w,y+.04,2.85),(w,y+.04,2.85),(-w,y+.012,2.895),(w,y+.012,2.895),(-w,y+.03,2.895),(w,y+.03,2.895)]); done(g,'chrome',b,.003)
    for x in (-.22,.22): put(g,'gun',box(x-.02,x+.02,.8,1.4,2.84,2.9))
    # emblem: an original angular shield in the plate recess
    put(g,'dark',box(-.3,.3,1.5,1.6,2.88,2.886))
    em=hl([(x,y,z) for z in (2.886,2.9) for x,y in ((-.16,1.585),(.16,1.585),(.06,1.515),(0,1.505),(-.06,1.515))]); done(g,'chrome',em,.002)
    # bumper centre: black step with plate and tow eye
    bb=chopped('bb',(-.56,.56,.52,.76,2.66,2.97),[((0,.76,2.97),(0,1,1.2))]); done(g,'black',bb,.01)
    put(g,'plate',box(-.26,.26,.57,.7,2.968,2.975))
    put(g,'gun',cyl('z',(0,.6),.05,2.9,3.0,10))
    # ---------------- headlight units with the bumper corners -> hip lights ----------------
    g='t_lampR'
    bc=chopped('bc',(.56,1.08,.42,.74,2.68,2.98),[((1.08,.6,2.98),(1,0,1.3)),((.8,.42,2.98),(0,-1,.6))]); done(g,'black',bc,.01)
    put(g,'gun',box(.6,1.0,.42,.46,2.72,2.9))
    hh=chopped('hh',(.58,1.07,.76,1.08,2.7,2.92),[((1.07,.9,2.92),(1,0,1.2)),((.58,1.08,2.92),(0,1,.5))]); done(g,'paint',hh,.008)
    put(g,'dark',hl([(.62,.8,2.9),(1.0,.8,2.9),(.62,1.03,2.9),(.98,1.03,2.9),(.62,.8,2.925),(.98,.8,2.925),(.62,1.0,2.925),(.96,1.0,2.925)]))
    put(g,'light',box(.64,.97,.99,1.015,2.9,2.93))
    for x in (.72,.86): put(g,'light',cyl('z',(x,.89),.055,2.9,2.935,16)); put(g,'chrome',cyl('z',(x,.89),.07,2.9,2.927,16))
    put(g,'amber',box(.6,.68,.82,.86,2.9,2.93))
    put(g,'light',cyl('z',(.92,.56),.04,2.95,2.99,12))
    # ---------------- windshield frame -> folds inside the cab ----------------
    g='t_wind'
    fr=hl([(x,y,z) for x in (-1.06,1.06) for (y,z) in ((1.70,2.80),(2.72,2.68),(1.70,2.74),(2.72,2.62))])
    boolean(fr,hl([(x,y,z) for x in (-.93,.93) for (y,z) in ((1.8,2.85),(2.6,2.75),(1.8,2.6),(2.6,2.5))])); done(g,'paint',fr,.008)
    put(g,'glass',hl([(x,y,z) for x in (-.94,.94) for (y,z) in ((1.79,2.78),(2.61,2.7),(1.79,2.765),(2.61,2.685))]))
    put(g,'chrome',box(-.01,.01,1.8,2.6,2.74,2.79))
    for x in (-.5,.4):
        put(g,'dark',hl([(x-.3,1.83,2.79),(x+.3,1.9,2.795),(x-.3,1.85,2.79),(x+.3,1.92,2.795)]+[(x-.3,1.83,2.80),(x+.3,1.9,2.805)]))
    # ---------------- roof -> back plate: sun visor, marker lamps, hatch, beacon ----------------
    g='t_roof'
    rf=chopped('rf',(-1.06,1.06,2.67,2.8,1.22,2.78),symm([((0,2.8,2.78),(0,1,1.4)),((1.06,2.8,0),(1,1,0))])); done(g,'paint',rf,.01)
    put(g,'dark',hl([(x,y,z) for x in (-1.0,1.0) for (y,z) in ((2.69,2.78),(2.73,2.86),(2.7,2.78),(2.74,2.86))]))
    for x in (-.6,-.3,0,.3,.6): put(g,'amber',box(x-.06,x+.06,2.73,2.77,2.8,2.86))
    put(g,'frame',box(-.45,.45,2.8,2.83,1.6,2.2)); put(g,'gun',box(-.38,.38,2.83,2.85,1.68,2.12))
    for x in (-.8,.8): put(g,'amber',cyl('y',(x,1.45),.06,2.8,2.9,12)); put(g,'gun',cyl('y',(x,1.45),.08,2.79,2.82,12))
    # ---------------- cab back walls ----------------
    g='t_backU'
    w=box(-1.05,1.05,1.75,2.65,1.2,1.3); done(g,'paint',w,.006)
    put(g,'dark',box(-.34,.34,2.15,2.45,1.19,1.205)); put(g,'glass',box(-.32,.32,2.17,2.43,1.188,1.2))
    for x in (-.8,.8): put(g,'frame',box(x-.06,x+.06,1.8,2.6,1.185,1.2))
    g='t_backL'
    w=box(-1.05,1.05,.62,1.7,1.28,1.36); done(g,'paint',w,.006)
    for y in (.8,1.05,1.3,1.55): put(g,'frame',box(-.95,.95,y,y+.06,1.27,1.28))
    # ---------------- chassis (cut into the legs in robot mode) ----------------
    g='t_chassis'
    for s in (1,-1):
        r=box(s*.48,s*.62,.72,.98,-3.1,1.9) if s>0 else box(-.62,-.48,.72,.98,-3.1,1.9); done(g,'frame',r,.006)
        for y in (.72,.95): put(g,'gun',box(min(s*.48,s*.7),max(s*.48,s*.7),y,y+.03,-3.1,1.9))
    for k in range(6): put(g,'gun',box(-.5,.5,.76,.92,-2.9+k*.95,-2.8+k*.95))
    dk=box(-.6,.6,1.0,1.06,-2.38,.42); done(g,'gun',dk,.008)
    for k in range(9): put(g,'dark',box(-.58,.58,1.06,1.07,-2.3+k*.3,-2.2+k*.3))
    # front pedestal + reducer that carries the drum
    pd=chopped('pd',(-.74,.74,1.06,2.32,1.28,1.6),symm([((.74,2.32,0),(1,.8,0))])); done(g,'paint',pd,.01)
    put(g,'gun',box(-.5,.5,1.5,2.1,1.22,1.28))
    put(g,'frame',cyl('z',(0,2.3),.34,.95,1.3,16)); put(g,'gun',cyl('z',(0,2.3),.24,.82,.95,16))
    for a in range(8): put(g,'chrome',cyl('z',(.27*math.cos(a*math.pi/4),2.3+.27*math.sin(a*math.pi/4)),.025,.93,.97,6))
    # side under-run guards and air tanks (front section only, under the cab back)
    for s_ in (1,-1):
        for y in (.44,.66): put(g,'black',box(min(s_*.86,s_*.9),max(s_*.86,s_*.9),y,y+.08,.58,1.38))
        for z in (.75,1.3): put(g,'gun',box(min(s_*.62,s_*.86),max(s_*.62,s_*.86),.42,.76,z-.03,z+.03))
        put(g,'chrome',cyl('z',(s_*.76,.58),.09,.6,1.1,14))
        for z in (.7,1.0): put(g,'black',cyl('z',(s_*.76,.58),.095,z-.02,z+.02,14))
    # ---------------- drum halves: white with the purple spiral band, roller track, drive flange ----------------
    for side in ('drumR',):
        g='t_'+side
        M=Tm(0,2.15,-.95)@Rm(.1,'X')
        prof=[(-1.94,.5),(-1.8,.52),(-1.3,.75),(-.8,.97),(.8,.97),(1.075,.85),(1.35,.72),(1.47,.7)]
        sh=solid_rev('drum',prof,-math.pi/2,math.pi/2,24,.03,M); finish(sh,0,1); put(g,'white',sh)
        def rz(z):
            for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
                if z0<=z<=z1: return r0+(r1-r0)*(z-z0)/(z1-z0)
            return prof[-1][1]
        # spiral paint band (two starts), only the part on this half
        for st in (0,math.pi):
            for k in range(60):
                z0=-1.75+k*.052; z1=z0+.052
                a0=st+z0*2.4; a1=st+z1*2.4
                am=math.atan2(math.sin((a0+a1)/2),math.cos((a0+a1)/2))
                if abs(am)>math.pi/2-.08: continue
                P=[]
                for z,a in ((z0,a0),(z1,a1)):
                    for dz in (-.09,.09):
                        for dr in (.002,.012):
                            r=rz(z+dz)+dr; P.append(tuple(M@Vector((r*math.cos(a),r*math.sin(a),z+dz))))
                put(g,'paint',hl(P))
        # roller track ring and seam rings (half rings)
        for z,r,w,m_ in ((-.55,1.005,.1,'gun'),(.55,.985,.03,'frame'),(-.95,.93,.03,'frame')):
            o=solid_rev('rg',[(z-w/2,r),(z+w/2,r)],-math.pi/2,math.pi/2,24,.05,M); put(g,m_,o)
        # front head with drive flange and the rear neck ring
        o=solid_rev('fh',[(1.47,.7),(1.52,.66),(1.56,.4)],-math.pi/2,math.pi/2,24,.04,M); put(g,'paint',o)
        o=solid_rev('rn',[(-1.98,.54),(-1.9,.54)],-math.pi/2,math.pi/2,24,.06,M); put(g,'gun',o)
    # ---------------- discharge chute + hopper = back cannon (authored in the part's own frame) ----------------
    g='t_chute'
    put(g,'paint',cyl('z',(0,0),.21,-.3,.86,16)); put(g,'gun',cyl('z',(0,0),.27,.82,.98,16)); put(g,'dark',cyl('z',(0,0),.15,.9,.99,12))
    for z in (-.05,.3,.6): put(g,'frame',cyl('z',(0,0),.225,z-.03,z+.03,16))
    tr=hl([(x,y,z) for z in (-.1,.95) for x,y in ((-.27,-.06),(.27,-.06),(-.23,-.24),(.23,-.24))]); done(g,'gun',tr,.006)
    for s in (1,-1):
        for k in range(4): put(g,'yellow' if k%2==0 else 'dark',box(min(s*.2,s*.23),max(s*.2,s*.23),-.18,.18,-.05+k*.25,.2+k*.25))
    hp=cyl('y',(0,-.35),.46,.6,.12,16,.18); hi=cyl('y',(0,-.35),.41,.62,.15,16,.14); boolean(hp,hi); done(g,'paint',hp,.004)
    put(g,'gun',cyl('y',(0,-.35),.48,.58,.64,16)); put(g,'dark',cyl('y',(0,-.35),.16,.1,.14,12))
    for a in range(4): put(g,'frame',bar((.44*math.cos(a*math.pi/2+.4),.58,-.35+.44*math.sin(a*math.pi/2+.4)),(.2*math.cos(a*math.pi/2+.4),.14,-.35+.2*math.sin(a*math.pi/2+.4)),.025))
    put(g,'gun',box(-.16,.16,-.16,.16,-.48,-.14))
    # ---------------- rear A-frame + ladder ----------------
    g='t_aframe'
    for s in (1,-1):
        put(g,'paint',bar((s*.74,.88,-2.98),(s*.36,2.72,-2.98),.065,8))
        put(g,'chrome',box(min(s*.2,s*.24),max(s*.2,s*.24),.9,2.5,-3.14,-3.1))
    put(g,'paint',box(-.5,.5,2.25,2.36,-3.04,-2.92)); put(g,'paint',box(-.7,.7,1.2,1.3,-3.04,-2.92))
    for k in range(6): put(g,'chrome',cyl('x',(1.0+k*.27,-3.12),.02,-.2,.2,8))
    # ---------------- door with mirror arm, grab rail and step -> upper-arm shield ----------------
    g='t_doorR'
    dr=chopped('dr',(.96,1.06,1.2,2.67,1.26,2.78),[((1.06,2.67,2.78),(0,1,.5)),((1.06,1.2,2.78),(0,-1,.4))])
    boolean(dr,box(1.04,1.1,1.95,2.55,1.55,2.62)); done(g,'paint',dr,.006)
    put(g,'glass',box(1.04,1.045,1.95,2.55,1.55,2.62)); put(g,'dark',box(1.045,1.052,1.95,1.98,1.55,2.62))
    for y in (1.55,1.75): put(g,'frame',box(1.058,1.064,y,y+.012,1.35,2.65))
    put(g,'chrome',box(1.06,1.08,1.7,1.74,1.55,1.75))
    put(g,'chrome',cyl('y',(1.09,1.32),.018,1.3,2.5,8)); [put(g,'chrome',box(1.06,1.09,y,y+.02,1.31,1.33)) for y in (1.3,2.48)]
    put(g,'black',box(1.0,1.18,1.2,1.25,1.5,2.0))
    put(g,'dark',bar((1.06,2.42,2.55),(1.32,2.32,2.6),.022)); put(g,'dark',bar((1.06,2.0,2.55),(1.32,2.08,2.6),.022))
    mh=chopped('mh',(1.28,1.41,1.95,2.5,2.48,2.7),[((1.41,2.5,2.48),(1,0,-1))]); done(g,'black',mh,.01)
    put(g,'glass',box(1.3,1.38,2.0,2.45,2.47,2.48))
    # ---------------- cab fender with the front arch -> shoulder pad ----------------
    g='t_fenderR'
    fd=box(.95,1.1,.5,1.19,1.26,2.78); boolean(fd,cyl('x',(.5,1.95),.6,.9,1.2,28)); done(g,'black',fd,.008)
    lp=cyl('x',(.5,1.95),.66,1.06,1.12,28); boolean(lp,cyl('x',(.5,1.95),.6,1.0,1.2,28)); boolean(lp,box(1.0,1.2,-.3,.5,0,3)); done(g,'black',lp,.006)
    put(g,'amber',box(1.09,1.11,.95,1.0,2.55,2.7))
    for y in (.58,.86): put(g,'chrome',box(1.0,1.12,y,y+.04,1.27,1.39))
    # ---------------- side tanks: water tank (right), fuel tank (left) -> thigh armour ----------------
    g='t_tankR'
    tk=cyl('z',(.78,1.15),.32,-.02,.86,24); done(g,'paint',tk,.012)
    for z in (-.08,.92): put(g,'paint',cyl('z',(.78,1.15),.26,z,z+.06 if z<0 else z-.06,24,.3))
    for z in (.12,.72): put(g,'black',cyl('z',(.78,1.15),.335,z-.04,z+.04,24))
    put(g,'chrome',cyl('y',(.78,.42),.07,1.44,1.52,12)); put(g,'chrome',box(1.09,1.11,.95,1.35,.38,.46))
    g='t_tankL'
    ft=chopped('ft',(-1.06,-.5,.84,1.48,-.04,.88),[((-1.06,.84,0),(-1,-1,0)),((-1.06,1.48,0),(-1,1,0))]); done(g,'chrome',ft,.02)
    for z in (.1,.7): put(g,'black',box(-1.08,-.48,.82,1.5,z-.04,z+.04))
    put(g,'gun',cyl('y',(-.78,.35),.07,1.48,1.53,12))
    # ---------------- rear mudguards: ribbed covers over the tandem wheels ----------------
    for gn,cz,front in (('t_covFR',-1.45,True),('t_covRR',-2.5,False)):
        g=gn
        # flat guard over the tyre with thin sloped end flaps (clear of the tread)
        done(g,'black',hl([(x,y,z) for x in (.64,1.16) for (y,z) in ((1.08,cz-.5),(1.12,cz-.5),(1.12,cz+.5),(1.08,cz+.5))]),.01)
        for e in ((1,.62 if front else .52),(-1,.52 if front else .62)):
            sg,L=e; done(g,'black',hl([(x,y,cz+sg*z) for x in (.64,1.16) for (y,z) in ((1.08,.5),(1.12,.5),(1.0,L),(.96,L-.03))]),.006)
        for k in range(5): put(g,'gun',box(.66,1.14,1.12,1.13,cz-.4+k*.2,cz-.34+k*.2))
        put(g,'chrome',box(1.16,1.18,1.06,1.1,cz-.5,cz+.5))
        if front: put(g,'amber',box(1.16,1.18,1.0,1.04,cz+.4,cz+.52))
        else: put(g,'rubber',box(.66,1.14,.55,1.08,cz-.74,cz-.7))
    # ---------------- rear lamp bar -> heel ----------------
    g='t_lbarR'
    lb=chopped('lb',(.1,1.0,.7,1.0,-3.16,-3.02),[((1.0,1.0,-3.16),(1,0,-1))]); done(g,'black',lb,.01)
    put(g,'tail',box(.62,.92,.78,.94,-3.17,-3.16)); put(g,'amber',box(.44,.58,.78,.94,-3.17,-3.16)); put(g,'light',box(.28,.4,.82,.92,-3.17,-3.16))
    put(g,'chrome',box(.12,.98,.7,.73,-3.18,-3.15))

    # ---------------- truck wheel (wheel frame: axle along x, before the game's 1.2 scale): tyre with lugs, steel disc ----------------
    g='w_truck'
    WM=Rm(math.pi/2,'Y')
    ty=lathe('ty',[(-.15,.27),(-.162,.32),(-.16,.38),(-.148,.41),(-.12,.418),(.12,.418),(.148,.41),(.16,.38),(.162,.32),(.15,.27),(.12,.262),(-.12,.262)],40,WM); finish(ty,0,1); put(g,'rubber',ty)
    for k in range(28):
        a=2*math.pi*k/28; sd=1 if k%2 else -1
        P=[]
        for da in (-.06,.06):
            for (z0,z1) in ((sd*.02,sd*.15),):
                for z in (z0,z1):
                    for r in (.415,.44): P.append(tuple(WM@Vector((r*math.cos(a+da+z*.4),r*math.sin(a+da+z*.4),z))))
        put(g,'rubber',hl(P))
    rim=lathe('rm',[(-.13,.262),(-.13,.24),(-.06,.22),(-.05,.12),(.05,.12),(.06,.22),(.13,.24),(.13,.262)],32,WM); finish(rim,0,1); put(g,'white',rim)
    put(g,'chrome',cyl('x',(0,0),.12,-.09,.09,20)); put(g,'gun',cyl('x',(0,0),.07,-.13,.13,12)); put(g,'chrome',cyl('x',(0,0),.045,-.15,.15,8))
    for k in range(10):
        a=2*math.pi*k/10; y,z=.095*math.cos(a),.095*math.sin(a)
        put(g,'gun',cyl('x',(y,z),.014,-.105,.105,6))
    for k in range(8):
        a=2*math.pi*(k+.5)/8; y,z=.175*math.cos(a),.175*math.sin(a)
        put(g,'dark',cyl('x',(y,z),.03,-.07,.07,10))


# =====================================================================================================================
# ROBOT body (bone-local; limbs right side, mirrored in the game). Car parts ride on it per layout_m.py.
# =====================================================================================================================
def sph(r,cx=0,cy=0,cz=0,n=10):
    P=[(cx,cy+r,cz),(cx,cy-r,cz)]
    for i in range(1,n//2):
        t=math.pi*i/(n//2); rr=r*math.sin(t); y=r*math.cos(t)
        for k in range(n): a=2*math.pi*k/n; P.append((cx+rr*math.cos(a),cy+y,cz+rr*math.sin(a)))
    return hl(P)
HEAD_SC=1.3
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
    # ---------------- waist: abdomen drum with ribs ----------------
    g='r_waist'
    done(g,'gun',hl(octy(.36,.0,.31,0,-.01,.28)))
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
        done(g,'gun',cbox(*X(.72,.88),.62,.95,-.28,.28,.02))
        put(g,'gun',hl(octx(.17,*X(.9,1.0),.74,0)))
        # trapezius armour rising round the sunk head
        done(g,'paint',chopped('tz',(*X(.6,.92),1.0,1.4,-.46,.24),[((s*.6,1.4,.24),(0,1,.9)),((s*.92,1.18,0),(s*1,1.5,0)),((s*.6,1.4,-.46),(0,1,-1.2))]))
        put(g,'gun',box(*X(.62,.88),1.0,1.06,.24,.27))
        # door hinge arm: from the chest side round the back plates to the wing hinge post
        done(g,'gun',cbox(*X(.82,1.14),.52,.64,-.48,-.36,.015))
        done(g,'gun',cbox(*X(1.07,1.14),.52,.64,-.96,-.36,.015))
        done(g,'frame',cbox(*X(1.07,1.14),.15,1.3,-.97,-.79,.02))
        for y in (.3,.75,1.15): put(g,'chrome',hl(octy(.045,y,y+.1,s*1.105,-.88)))
    # chute turret on the right shoulder blade
    done(g,'gun',cbox(.62,1.02,1.04,1.47,-.71,-.49,.02)); put(g,'frame',hl(octy(.15,1.4,1.47,.82,-.6)))
    # ---------------- neck ----------------
    g='r_neck'
    put(g,'gun',hl(octy(.13,0,.05,0,0))); put(g,'dark',hl(octy(.1,.05,.07,0,0)))
    # ---------------- head: crested helmet, heavy V brow, slit eyes, battle mask, swept horns ----------------
    g='r_head'
    hm=chopped('hm',(-.3,.3,.1,.5,-.3,.18),symm([((.3,.5,0),(1,1.1,0)),((0,.5,.18),(0,1,.7)),((.3,.3,.18),(1,0,.9)),((0,.1,-.3),(0,-.4,-1))]))
    done(g,'paint',hm,.012)
    done(g,'paint',chopped('cr',(-.035,.035,.38,.64,-.28,.22),[((0,.64,-.2),(0,1,.35)),((0,.5,.22),(0,.6,1)),((0,.38,-.28),(0,-1,-1))]),.006)
    done(g,'gun',chopped('fc',(-.2,.2,-.03,.26,-.12,.22),symm([((.2,-.03,.22),(1,-.6,.6)),((0,-.03,.22),(0,-1,.5))])),.006)
    done(g,'dark',chopped('mk',(-.17,.17,-.02,.18,.2,.25),symm([((.17,-.02,.25),(1,-.4,.8)),((0,-.02,.25),(0,-1,.4))])),.004)
    for k in range(-2,3): put(g,'gun',box(k*.05-.012,k*.05+.012,.0,.12,.245,.262))
    for s in (1,-1):
        # heavy brow, angry slanted eye slits (lower at the centre)
        done(g,'gun',chopped('br',(min(s*.015,s*.31),max(s*.015,s*.31),.27,.38,.06,.28),[((s*.015,.29,0),(-s*.55,1,0)),((0,.27,.28),(0,-.5,1)),((s*.31,.38,.28),(s*1,0,.7))]),.006)
        put(g,'eye',hl([(s*x,y,z) for x,y in ((.045,.2),(.19,.235),(.19,.265),(.045,.235)) for z in (.2,.235)]))
        put(g,'dark',hl([(s*x,y,z) for x,y in ((.035,.19),(.2,.225),(.2,.275),(.035,.245)) for z in (.19,.215)]))
        done(g,'paint',chopped('ck',(min(s*.2,s*.31),max(s*.2,s*.31),-.02,.3,-.16,.2),[((s*.31,-.02,.2),(s*1,-.5,.7)),((s*.31,.3,.2),(s*1,0,.5))]),.006)
        done(g,'gun',chopped('hn',(min(s*.28,s*.37),max(s*.28,s*.37),.18,.62,-.34,.02),[((s*.37,.62,-.34),(0,1,-1.1)),((s*.37,.18,.02),(0,-1,.9)),((s*.37,.4,0),(s*1,0,.4))]),.006)
        put(g,'eye',box(min(s*.355,s*.37),max(s*.355,s*.37),.33,.36,-.12,-.04))
    # ---------------- shoulder (sh): ball, pauldron top, upper arm, elbow clevis, wheel axle ----------------
    g='r_sh'
    put(g,'gun',sph(.2))
    done(g,'frame',cbox(-.15,.4,.2,.66,-.3,.3,.03)); done(g,'frame',cbox(.4,.64,.55,.66,-.3,.3,.02))
    done(g,'paint',chopped('pd',(-.17,.63,.66,.74,-.34,.34),[((.63,.74,.34),(1,1,0)),((0,.74,.34),(0,1,1.2)),((0,.74,-.34),(0,1,-1.2))]),.01)
    put(g,'yellow',box(-.1,.5,.68,.7,.3,.33)); put(g,'dark',box(-.1,.5,.7,.72,.3,.33))
    done(g,'frame',cbox(-.25,.25,-.54,-.24,-.28,.28,.03))
    done(g,'paint',cbox(-.2,.2,-.52,-.26,.28,.32,.015))
    for s in (1,-1): done(g,'gun',cbox(min(s*.21,s*.25),max(s*.21,s*.25),-.86,-.5,-.15,.15,.02))
    put(g,'gun',hl(octx(.06,.18,.4,.02,0))); put(g,'chrome',hl(octx(.035,.17,.41,.02,0)))
    # ---------------- forearm (el): elbow barrel, massive gauntlet, wrist cuff, wheel axle ----------------
    g='r_el'
    put(g,'gun',hl(octx(.17,-.2,.2,0,0))); put(g,'chrome',hl(octx(.07,-.205,.205,0,0)))
    done(g,'frame',chopped('fa',(-.3,.3,-.88,-.2,-.32,.3),[((.3,-.88,.3),(1,-.3,.5)),((-.3,-.88,.3),(-1,-.3,.5)),((0,-.2,.3),(0,1,.6))]),.02)
    done(g,'paint',chopped('fp',(-.26,.26,-.8,-.28,.3,.38),[((0,-.28,.38),(0,1,.6)),((.26,-.8,.38),(1,-.2,.6)),((-.26,-.8,.38),(-1,-.2,.6))]),.01)
    for k in range(3): put(g,'dark',box(-.18,.18,-.72+k*.1,-.69+k*.1,.37,.39))
    done(g,'paint',chopped('fi',(-.34,-.3,-.82,-.3,-.25,.25),[((-.34,-.82,.25),(-1,0,.8)),((-.34,-.82,-.25),(-1,0,-.8))]),.006)
    done(g,'gun',cbox(-.26,.26,-.9,-.84,-.28,.28,.015))
    put(g,'gun',hl(octx(.07,.3,.4,-.45,0))); put(g,'chrome',hl(octx(.04,.29,.41,-.45,0)))
    # ---------------- thigh (th): hip ball, heavy thigh armour, knee clevis ----------------
    g='r_th'
    put(g,'gun',sph(.19))
    done(g,'frame',chopped('tg',(-.28,.28,-1.0,-.2,-.3,.3),[((.28,-.2,0),(1,1,0)),((-.28,-.2,0),(-1,1,0))]),.02)
    done(g,'paint',chopped('tf',(-.24,.24,-.95,-.32,.3,.37),[((0,-.32,.37),(0,1,.8)),((.24,-.95,.37),(1,-.4,.4)),((-.24,-.95,.37),(-1,-.4,.4))]),.01)
    done(g,'paint',chopped('to',(.28,.36,-.9,-.3,-.24,.26),[((.36,-.3,.26),(1,.5,.4)),((.36,-.9,.26),(1,-.5,.4))]),.01)
    for k in range(4): put(g,'dark',box(.355,.365,-.78+k*.1,-.74+k*.1,-.14,.14))
    for s in (1,-1): done(g,'gun',cbox(min(s*.23,s*.3),max(s*.23,s*.3),-1.32,-.95,-.16,.16,.02))
    # ---------------- knee + shin (kn): barrel, lamp mount, flared shin, wheel axle ----------------
    g='r_kn'
    put(g,'gun',hl(octx(.18,-.22,.22,0,0))); put(g,'chrome',hl(octx(.07,-.225,.225,0,0)))
    done(g,'gun',cbox(-.22,.22,-.42,.1,.2,.29,.02))
    done(g,'frame',chopped('sn',(-.34,.34,-1.06,-.22,-.32,.28),[((.34,-.22,0),(1,.25,0)),((-.34,-.22,0),(-1,.25,0)),((0,-.22,.28),(0,.6,1))]),.02)
    done(g,'paint',chopped('sf',(-.28,.28,-.92,-.52,.28,.36),[((0,-.52,.36),(0,1,.5)),((.28,-.92,.36),(1,0,.7)),((-.28,-.92,.36),(-1,0,.7))]),.01)
    for k in range(3): put(g,'dark',box(-.14,.14,-.86+k*.1,-.83+k*.1,.35,.37))
    put(g,'gun',hl(octx(.07,.3,.39,-.55,.2))); put(g,'chrome',hl(octx(.04,.29,.4,-.55,.2)))
    # ---------------- foot (ft): sole, armoured toe, low heel, ankle guards ----------------
    g='r_ft'
    done(g,'gun',cbox(-.4,.4,-.09,.04,-.66,.92,.02))
    done(g,'paint',chopped('toe',(-.4,.4,.04,.26,.4,.92),[((0,.26,.5),(0,1,.55)),((.4,.04,.92),(1,0,.7)),((-.4,.04,.92),(-1,0,.7))]),.012)
    done(g,'frame',cbox(-.36,.36,.04,.05,-.66,.4,.01))
    for k in range(4): put(g,'dark',box(-.38+k*.2,-.3+k*.2,-.09,-.08,-.6,.86))
    # bigger, more imposing head: scale the whole head group about the head joint
    for (g_,m_),objs in BUCKET.items():
        if g_=='r_head':
            for o in objs:
                for v in o.data.vertices: v.co*=HEAD_SC

# =====================================================================================================================
PARTS={}
for (g,m_),objs in BUCKET.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=g+'_'+m_; PARTS[g+'_'+m_]=m_
print('PARTS',len(PARTS))
