# Chugo's arm blades (right arm, forearm coordinates). c_br: rail set into the forearm's outer face with the scabbard that holds the blade's back,
# in the bay between the forearm and the door shield. c_bb: the blade, one piece from the root to the point, modelled drawn (y -.42 .. -2.45);
# stowed it is drawn shorter along y (src/19c-arm-blades.js), so it always fits the bay and never touches scabbard, shield or hand.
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
    # back, clipped point, long ground edge; one groove with a light line along the whole flat, nothing across the blade
    O=[(-.187,-.42),(-.187,-1.99),(.14,-2.45),(.14,-.60),(.100,-.52),(.100,-.42)]
    knife(M,O,[.011,.060,.098,.05,.004,.004],.0014,.0185,[(-.122,-.50),(-.122,-1.86),(-.070,-1.935),(-.070,-.50)],.008)
    for s in (1,-1):M.hull([(BX+s*x,y,z) for x in (.0100,.0125) for z,y in ((-.0995,-.60),(-.0995,-1.80),(-.0925,-1.811),(-.0925,-.60))],GLW,0)
def c_br(M):
    M.hull([(x,y,z) for x in (.222,.262) for z,y in ((-.150,-.09),(.075,-.09),(.095,-.14),(.095,-.62),(.05,-.745),(-.150,-.745))],GUN,.006)
    # scabbard: two cheeks and a closed back, open in front where the edge looks out
    Q=[(-.192,-.12),(.030,-.12),(.056,-.20),(.056,-.70),(-.02,-.80),(-.192,-.80)]
    slab(M,Q,.323,.335,GRA,.0035,.010);slab(M,Q,.277,.258,GRA,.0035)
    M.hull([(x,y,z) for x in (.258,.335) for z,y in ((-.206,-.12),(-.1905,-.12),(-.1905,-.80),(-.206,-.80))],GUN,.004)
    slab(M,[(-.165,-.16),(.010,-.16),(.030,-.22),(.030,-.665),(-.035,-.755),(-.165,-.755)],.333,.342,PNT,.004,.004)
