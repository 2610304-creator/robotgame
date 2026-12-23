# Chugo's arm blades (right arm, forearm coordinates, modelled in the stowed position: everything between the forearm's outer face and the
# door shield, y -.86 .. +.12). Three pieces that slide in one another along y and never touch: c_br rail set into the forearm, c_bs sleeve
# (a channel, closed at the back), c_bb blade (its cutting edge looks out of the sleeve's open front). src/19c-arm-blades.js moves them.
from armor_kit import *
BX=.300                       # middle plane of the blade
def _line(p,q,d):             # edge p->q moved inwards (to the left of its direction) by d: (normal, offset)
    t=nrm(V(q[0]-p[0],q[1]-p[1]));n=V(-t[1],t[0]);return n,n@V(*p)+d
def inset(P,D):               # convex outline, every edge with its own inset
    L=[_line(P[i],P[(i+1)%len(P)],D[i]) for i in range(len(P))];R=[]
    for i in range(len(P)):
        a,b=L[i-1],L[i];R.append(tuple(np.linalg.solve(np.array([a[0],b[0]]),[a[1],b[1]])))
    return R
def knife(M,O,D,h0,h1,groove,depth):
    # ground blade: outline O (z, y; counter-clockwise), bevel width D per edge, half thickness h0 at the rim and h1 on the flat; groove: outline sunk into both flats
    I=inset(O,D);n=len(O);P=[];F=[];C=[]
    G2=inset(groove,[.010]*len(groove));m=len(groove)
    for s in (1,-1):
        b=len(P);P+=[(BX+s*h0,y,z) for z,y in O]+[(BX+s*h1,y,z) for z,y in I]+[(BX+s*h1,y,z) for z,y in groove]+[(BX+s*(h1-depth),y,z) for z,y in G2]
        def f(ix,c):
            q=[P[b+i] for i in ix];a=sum(np.cross(V(*q[i])-V(*q[0]),V(*q[(i+1)%len(q)])-V(*q[0])) for i in range(1,len(q)));F.append(tuple(b+i for i in (ix if a[0]*s>0 else ix[::-1])));C.append(c)
        for i in range(n):
            j=(i+1)%n
            if D[i]>1e-6:f((i,j,n+j,n+i),CHR if D[i]>.02 else EDG)
        for t in tessellate_polygon([[Vector((z,y,0)) for z,y in I],[Vector((z,y,0)) for z,y in groove][::-1]]):
            k=[n+i if i<n else 2*n+m-1-(i-n) for i in t];f(k,STL)
        for i in range(m):j=(i+1)%m;f((2*n+i,2*n+j,2*n+m+j,2*n+m+i),EDG)
        f(tuple(2*n+m+i for i in range(m)),DRK)
    w=2*n+2*m
    for i in range(n):
        j=(i+1)%n;q=(i,j,w+j,w+i);a=np.cross(V(*P[q[1]])-V(*P[q[0]]),V(*P[q[2]])-V(*P[q[0]]));e=_line(O[i],O[j],0)[0];F.append(q if -(a[2]*e[0]+a[1]*e[1])>0 else q[::-1]);C.append(CHR)
    M.add(P,F,C,ang=8)
def slab(M,Q,x0,x1,pal,r=.003,front=0.):   # plate parallel to the forearm's face; front: how far the outer face steps back along the front edge
    zf=max(z for z,_ in Q);M.hull([(x0,y,z) for z,y in Q]+[(x1,y,z-(front if z>zf-1e-6 else 0)) for z,y in Q],pal,r)
def c_bb(M):
    O=[(-.187,.12),(-.187,-.44),(.14,-.86),(.14,-.06),(.095,.0),(.095,.12)]
    knife(M,O,[.006,.052,.088,.05,.004,.004],.0014,.015,[(-.130,.06),(-.130,-.405),(-.060,-.495),(-.060,.06)],.006)
    for s in (1,-1):M.hull([(BX+s*x,y,z) for x in (.0085,.0105) for z,y in ((-.100,-.02),(-.100,-.40),(-.090,-.413),(-.090,-.02))],GLW,0)
def c_bs(M):
    lo=lambda z:-.60-(z+.205)*.92   # lower end cut along the blade's point
    Q=lambda a,b,t=.11,d=0.:[(a,t),(b,t),(b,lo(b)+d),(a,lo(a)+d)]
    slab(M,Q(-.192,.062),.318,.332,GRA,.0035,.014);slab(M,Q(-.192,.062),.282,.270,GRA,.0035,.010)
    M.hull([(x,y,z) for x in (.270,.332) for z,y in ((-.205,.11),(-.190,.11),(-.190,lo(-.19)),(-.205,lo(-.205)))],GUN,.004)
    slab(M,Q(-.165,.005,-.16,.045),.330,.340,PNT,.004,.004)
    slab(M,[(-.165,.09),(.005,.09),(.005,-.145),(-.165,-.145)],.330,.337,GUN,.003)
    slab(M,Q(.020,.034,-.20,.05),.330,.3345,DRK,.0008);slab(M,Q(.024,.030,-.22,.075),.333,.3355,GLW,0)
def c_br(M):
    M.hull([(x,y,z) for x in (.222,.266) for z,y in ((-.150,-.09),(.075,-.09),(.095,-.14),(.095,-.62),(.05,-.745),(-.150,-.745))],GUN,.006)
    M.hull([(x,y,z) for x in (.232,.264) for z,y in ((-.222,-.13),(-.145,-.13),(-.145,-.70),(-.222,-.70))],GUN,.005)
    M.hull([(x,y,z) for x in (.236,.330) for z,y in ((-.222,-.16),(-.2085,-.16),(-.2085,-.67),(-.222,-.67))],GRA,.004)
    for y in (-.24,-.42,-.60):M.box(.252,.2685,y-.03,y+.03,-.12,.05,STL,.002)
