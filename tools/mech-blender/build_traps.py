# Shoulder line round the neck (robot mode only): no ring round the head. On each side a dark mass of long lapped wedges and a ram climbs from the shoulder to the
# neck; over it one long folded blade sweeps from high outside and behind down to a point beside the chin, a second, steeper one stands behind it next to the head.
#  c_trap Chugo (frame: chest, .96 up)   g_trap mass-production units (frame: the plane of the bonnet, as g_yoke)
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
def c_trap(M):
    A=ridge((-.62,-.38,-.26),(.27,-.60,.68),(.685,.300,-.270),(.530,.232,-.060),(.345,.130,.110),(.150,.058,.232))
    B=ridge((-.42,-.50,-.52),(.62,-.46,.42),(.560,.465,-.330),(.440,.325,-.200),(.330,.180,-.040))
    trap(M,dict(up=.96,x0=.312,x1=.700,zf=.120,zb=-.245,y=.014,h=.205,
        blades=[(A,[(.02,.0),(.10,-.045),(1,-.060),(2,-.052),(2.98,.0),(2.1,.080),(1.35,.070),(1.05,.112),(.30,.105)]),
                (B,[(.02,.0),(.35,-.050),(1.2,-.065),(1.97,-.035),(1.97,.050),(1.1,.095),(.45,.070)])],
        post=[[(x,v,z) for x,z in ((.600,-.215),(.600,-.120),(.660,-.225),(.660,-.140)) for v in (.06,)]+[(x,v,z) for x,v,z in ((.610,.215,-.170),(.650,.228,-.215),(.600,.205,-.130),(.640,.215,-.180))]]))
    front(M,.96,.150,.150,.262,.001)
def front(M,up,w,z0,z1,y):
    # under the chin: two lapped dark plates that run to a point between the blades
    flip(M,1,up)
    M.hull([(s*x,v,z) for s in (1,-1) for x,z in ((w,z0),(w*.80,z0+(z1-z0)*.55),(.018,z1)) for v in (y-.012,y+.004)],GUN,.004)
    M.hull([(s*x,v,z) for s in (1,-1) for x,z in ((w*.70,z0),(w*.52,z0+(z1-z0)*.40),(.014,z0+(z1-z0)*.74)) for v in (y,y+.014)],STL,.005)
    M.M=np.eye(4)
def g_trap(M):
    A=ridge((-.62,-.38,-.24),(.29,-.60,.66),(.640,.285,-.235),(.500,.215,.010),(.330,.125,.200),(.140,.055,.335))
    B=ridge((-.42,-.50,-.52),(.62,-.46,.42),(.515,.430,-.330),(.420,.300,-.175),(.330,.165,.015))
    trap(M,dict(x0=.312,x1=.655,zf=.215,zb=-.135,y=-.004,h=.195,
        blades=[(A,[(.02,.0),(.16,-.045),(1,-.055),(2,-.050),(2.98,.0),(2.1,.075),(1.0,.090),(.62,.128),(.26,.050)]),
                (B,[(.02,.0),(.55,-.052),(1.4,-.062),(1.97,-.035),(1.97,.050),(1.25,.090),(.72,.050)])],
        post=[[(x,.04,z) for x,z in ((.560,-.125),(.560,-.040),(.620,-.125),(.620,-.055))]+[(.575,.185,-.080),(.615,.200,-.125),(.560,.170,-.040),(.600,.185,-.090)]]))
