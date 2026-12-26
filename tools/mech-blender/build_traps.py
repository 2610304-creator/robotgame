# Shoulder line round the neck (robot mode only): no ring round the head.
#  c_trap Chugo (frame: chest, .96 up): one clean low panel a side, lying on the bonnet, swept back like a car's body
#  g_trap mass-production units (frame: the plane of the bonnet, as g_yoke): dark lapped wedges and a ram climb from the shoulder to the neck, over them a long
#         folded blade down to a point beside the chin and a steeper one behind it
from armor_kit import *
def strip(st,L=.30):
    """folded sheet: st = [(ridge point, direction of the face on the one side (t < 0), of the face on the other)]; first axis along the ridge, second across it, metres"""
    R=np.array([a[0] for a in st],float);A=np.array([nrm(V(*a[1])) for a in st]);B=np.array([nrm(V(*a[2])) for a in st]);s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=1))])
    def f(S,T):
        q=lambda C:np.stack([np.interp(S,s,C[:,k]) for k in range(3)],-1);return q(R)+np.where(T[...,None]<0,-T[...,None]*q(A),T[...,None]*q(B))
    m=len(st)//2;K=Skin(f,(0,s[-1]),(-L,L),R[m]+(A[m]+B[m])*.2,n=(700,420));K.crease=[[(-1,0),(s[-1]+1,0)]]+[[(x,-1),(x,1)] for x in s[1:-1]];K.k=s
    # heights are measured from the true planes: a point on a fold moves along the mitre of the faces that meet there, so that every face stays flat
    d=np.diff(R,axis=0);N=np.stack([[nrm(np.cross(e,A[i]))*(-1 if K.flip else 1),nrm(np.cross(B[i],e))*(-1 if K.flip else 1)] for i,e in enumerate(d)])
    if (N[0,1]@K.nor(np.array(s[1]*.5),np.array(.1)))<0:N=-N
    def pt(S,T,h=0):
        S=np.atleast_1d(np.asarray(S,float));T=np.atleast_1d(np.asarray(T,float));h=np.broadcast_to(np.asarray(h,float),S.shape);o=np.zeros(S.shape+(3,))
        for k,(x,y) in enumerate(zip(S.ravel(),T.ravel())):
            I=[i for i in range(len(d)) if s[i]-4e-4<=x<=s[i+1]+4e-4] or [0 if x<0 else len(d)-1];J=[0,1] if abs(y)<4e-4 else [0] if y<0 else [1];o.reshape(-1,3)[k]=np.linalg.pinv(np.array([N[i,j] for i in I for j in J]),rcond=1e-3)@np.ones(len(I)*len(J))
        return f(S,T)+o*h[...,None]
    K.pt=pt;return K
def blade(M,st,P,t=.030,pal=PNT,e=.009,under=.016):
    # painted blade on a slightly smaller dark one
    K=strip(st);s=K.k;at=lambda u:float(np.interp(u,range(len(s)),s));Q=sg.Polygon([(at(u),v) for u,v in P]).intersection(sg.box(.001,-.29,s[-1]-.001,.29))
    solid(M,K,Q,t,t,pal,e,crease=K.crease,gs=.07,back=True)
    solid(M,K,Q.buffer(-.014,join_style='mitre'),-.001,under,GUN,.004,crease=K.crease,gs=.09,back=True)
def wedge(M,a,b,pal,r=.008):   # long block between two end faces, each a list of points
    M.hull(list(a)+list(b),pal,r)
def flip(M,s,y=0,z=0):M.M=np.diag([s,1.,1.,1.]);M.M[1,3]=y;M.M[2,3]=z
def trap(M,o):
    x0,x1,zf,zb,y=o['x0'],o['x1'],o['zf'],o['zb'],o['y'];h=o['h'];d=zf-zb
    for s in (1,-1):
        flip(M,s,o.get('up',0))
        face=lambda x,z0,z1,lo,hi,c=.018:[(x,lo,z0),(x,lo,z1),(x,hi-c,z1),(x,hi,z1-c),(x,hi,z0+c),(x,hi-c,z0)]
        # base plate on the bonnet, then the wedges: front, middle (lower, carries the ram), back (highest)
        M.hull([(x,v,z) for x,z in ((x0,zb),(x0,zf),(x1-.05,zf),(x1,zf-.06),(x1,zb+.05),(x1-.05,zb)) for v in (y,y+.026)],GUN,.006)
        f=lambda k:zb+d*k
        wedge(M,face(x0+.004,f(.70),f(.97),y+.02,y+h*.62),face(x1-.045,f(.66),f(.90),y+.02,y+.052),GRA)
        wedge(M,face(x0+.010,f(.40),f(.69),y+.02,y+h*.50),face(x1-.02,f(.38),f(.64),y+.02,y+.042),DRK)
        wedge(M,face(x0+.0,f(.12),f(.39),y+.02,y+h),face(x1-.035,f(.10),f(.36),y+.02,y+.085),GRA)
        wedge(M,face(x0+.055,f(.17),f(.34),y+h*.6,y+h*.98+.016),face(x0+(x1-x0)*.60,f(.16),f(.32),y+.05,y+h*.56+.018),GUN)
        a=V(x0+.055,y+h*.50+.030,f(.545));b=V(x1-.055,y+.070,f(.51));M.ram(a,b,.024,GUN,.55,seg=16)
        for p,q in ((a,.030),(b,.030)):M.hull([tuple(p+V(i*.020,j,k*.034)) for i in (1,-1) for k in (1,-1) for j in (-.045,.012)],GUN,.007)
        M.tube([(x0+.05,y+h*.55,f(.71)),(x0+(x1-x0)*.40,y+h*.52,f(.685)),(x0+(x1-x0)*.72,y+h*.33+.012,f(.66)),(x1-.06,y+.052,f(.65))],.0115,RUB,8,4)
        # post that carries the outer end of the long blade, bracket that carries its point
        for P in o['post']:M.hull(P,GUN,.008)
        for st,P in o['blades']:blade(M,st,P)
    M.M=np.eye(4)
def ridge(a,b,*R):return [(r,a,b) for r in R]   # the same two directions all along: every face is really flat
def block(*H):
    """corners of the convex block a.p <= d for every (a, d) in H: slabs given by their planes, so that every face is really flat"""
    from itertools import combinations
    A=np.array([h[0] for h in H],float);D=np.array([h[1] for h in H],float);P=[]
    for i in combinations(range(len(H)),3):
        i=list(i)
        if abs(np.linalg.det(A[i]))<1e-6:continue
        p=np.linalg.solve(A[i],D[i])
        if (A@p<=D+1e-7).all() and not any(np.linalg.norm(p-q)<1e-5 for q in P):P.append(p)
    return [tuple(p) for p in P]
def under(p,sx,sz):   # below the plane through p that falls by sx per metre outwards and sz per metre forwards
    return ((sx,1.,sz),p[1]+sx*p[0]+sz*p[2])
def bonnet(x,z):
    X=(.32,.40,.50,.55,.60,.65);Z=(-.24,-.18,-.10,0,.06,.12,.16)
    H=((.938,.942,.942,.941,.933,.926),(.943,.947,.950,.951,.941,.933),(.950,.954,.960,.962,.952,.942),(.957,.961,.968,.971,.961,.950),(.957,.961,.967,.969,.959,.948),(.949,.953,.955,.955,.944,.932),(.940,.941,.941,.941,.937,.923))
    return float(np.interp(z,Z,[np.interp(x,X,h) for h in H]))-.96
def c_trap(M):
    """Chugo: a clean, low, fast trapezius, cut like a car's body. One flat panel a side falls in a single slope from the neck to the shoulder, its front edge swept back,
    parted by one dark line; nothing stands up beside the head. (Slabshot's is the opposite: square, stepped blocks, m_yoke.)"""
    for s in (1,-1):
        flip(M,s,.96);y=.014
        sweep=lambda x0,x1,z0,z1,lo,h,*more:block(under((.330,.158+h,-.245),.29,.06),((-1,.35,0),-x0+.35*y),((1,.15,0),x1+.15*y),((0,.25,-1),-z0+.25*y),((.62,.55,1),.62*.322+z1+.55*y),((.9,0,-1),.9*x1-z0-.075),((0,-1,0),-lo),*more)
        # dark foot: follows the bonnet (its height over the frame, measured in the game) 2 mm above it, so that no gap shows under the edge
        zf=lambda x:.146-.62*(x-.322);X=(.326,.40,.50,.55,.60,.645);W=(0,.42,.76,1)
        for a,b in zip(X,X[1:]):
            for u,v in zip(W,W[1:]):
                P=[(x,-.232+(zf(x)+.232)*w) for x in (a,b) for w in (u,v)];M.hull([(x,q,z) for x,z in P for q in (bonnet(x,z)+.002,.036)],GUN,.001)
        M.hull(sweep(.332,.655,-.234,.156,.027,-.022),GUN,.005)
        cut=.525   # the dark line runs with the slope of the front edge
        M.hull(sweep(.320,.672,-.246,.172,.027,.0,((1,0,.30),cut-.008)),PNT,.009)
        M.hull(sweep(.320,.672,-.246,.172,.027,.0,((-1,0,-.30),-cut-.008)),PNT,.009)
    M.M=np.eye(4)
    # under the chin: one plain dark plate
    flip(M,1,.96);M.hull([(s*x,v,z) for s in (1,-1) for x,z in ((.150,.150),(.120,.212),(.030,.262)) for v in (-.011,.007)],GUN,.004);M.M=np.eye(4)
    # hinge lugs that carry the raised halves of the bonnet (src/08c2-chest-open.js), foot set into the shoulder line
    for s in (1,-1):M.hull([(s*x,y,z) for x in (.415,.485) for y,z in ((1.03,-.050),(1.03,.030),(1.153,.064),(1.168,.046),(1.125,.0))],GRA,.004)
def g_trap(M):
    A=ridge((-.62,-.38,-.24),(.29,-.60,.66),(.640,.285,-.235),(.500,.215,.010),(.330,.125,.200),(.140,.055,.335))
    B=ridge((-.42,-.50,-.52),(.62,-.46,.42),(.515,.430,-.330),(.420,.300,-.175),(.330,.165,.015))
    trap(M,dict(x0=.312,x1=.655,zf=.215,zb=-.135,y=-.004,h=.195,
        blades=[(A,[(.02,.0),(.16,-.045),(1,-.055),(2,-.050),(2.98,.0),(2.1,.075),(1.0,.090),(.62,.128),(.26,.050)]),
                (B,[(.02,.0),(.55,-.052),(1.4,-.062),(1.97,-.035),(1.97,.050),(1.25,.090),(.72,.050)])],
        post=[[(x,.04,z) for x,z in ((.560,-.125),(.560,-.040),(.620,-.125),(.620,-.055))]+[(.575,.185,-.080),(.615,.200,-.125),(.560,.170,-.040),(.600,.185,-.090)]]))
