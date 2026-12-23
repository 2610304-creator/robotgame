# Chugo's body surface, shared by chugo_body.py (skin) and ../car-blender/build_car.py (details that sit on it).
# The game has the same formulas in src/08c-chugo-car.js (ccA .. ccGh): change both together.
# Every section is a polygon with corners at the same rows all along the car, rounded with small arcs, so the surface runs smoothly and only soft-edged lines stay:
#   sill -> rocker line -> door crease (rises to the rear) -> shoulder line -> chamfer -> bonnet edge -> wing crest -> bonnet valley
import math
def cplin(p,x):
    if x<=p[0][0]: return p[0][1]
    for a,b in zip(p,p[1:]):
        if x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0]) or 1)
    return p[-1][1]
def crmp(a,b,x): t=(x-a)/(b-a); t=0 if t<0 else 1 if t>1 else t; return t*t*(3-2*t)
def csoft(p,r):
    """straight lines through the points with a parabolic blend of up to +-r at the corners (at most half a segment)"""
    K=[]
    for a,b,c in zip(p,p[1:],p[2:]): K.append((b[0],min(r,(b[0]-a[0])*.5,(c[0]-b[0])*.5),(c[1]-b[1])/(c[0]-b[0])-(b[1]-a[1])/(b[0]-a[0])))
    x0,y0=p[0]; m=(p[1][1]-y0)/(p[1][0]-x0); x1=p[-1][0]
    def f(x):
        x=min(x1,max(x0,x)); y=y0+m*(x-x0)
        for k,q,d in K:
            t=x-k
            if t>=q: y+=d*t
            elif t>-q: y+=d*(t+q)*(t+q)/(4*q)
        return y
    return f
def cfil(p,R,N):
    """polygon with rounded inner corners: cut R[i] along both edges, N[i] segments"""
    o=[p[0]]
    for i in range(1,len(p)-1):
        a,b,c=p[i-1],p[i],p[i+1]; la=math.hypot(a[0]-b[0],a[1]-b[1]); lb=math.hypot(c[0]-b[0],c[1]-b[1]); r=min(R[i-1],la*.48,lb*.48)
        u=[b[q]+(a[q]-b[q])/la*r for q in (0,1)]; v=[b[q]+(c[q]-b[q])/lb*r for q in (0,1)]
        for k in range(N[i-1]+1): t=k/N[i-1]; o.append(tuple(u[q]*(1-t)**2+2*b[q]*t*(1-t)+v[q]*t*t for q in (0,1)))
    return o+[p[-1]]
CC_A=[(-2.28,.77),(-2.22,.86),(-2.08,.925),(-1.75,.982),(-1.15,.982),(-.90,.925),(-.60,.885),(.50,.885),(.95,.915),(1.12,.930),(1.78,.930),(2.10,.900),(2.24,.835),(2.30,.745)]
CC_H=[(-2.28,.945),(-2.20,.990),(-1.86,.978),(-1.20,.985),(-.72,.946),(.60,.946),(1.10,.950),(1.70,.942),(2.12,.876),(2.22,.858),(2.30,.795)]
CC_R=[(-1.80,.965),(-.98,1.270),(-.62,1.296),(-.10,1.286),(.06,1.258),(.66,.912)]          # roof line
CC_CR=[(.52,0),(.90,.016),(1.45,.026),(2.05,.010),(2.24,0)]                                   # height of the wing crests along the car
CC_SILL=.30; CC_AC=.42-.426*.05; CC_AR=.47*.95; CC_AH=.424      # half width and height of the round wheel arch over the axle
CC_RF=(.045,.05,.020,.032,.04); CC_NF=(2,3,4,3,2)      # rounding of the section's corners, segments of each arc
_A,_H,_R=csoft(CC_A,.22),csoft(CC_H,.25),csoft(CC_R,.24); _C=csoft(CC_CR,.2); _W=csoft([(.30,0),(.36,0),(.60,1),(.735,0),(.80,0)],.07)
def crnd(z,r=.032): d=min(2.3-z,z+2.28); return r-math.sqrt(max(0,r*r-(r-d)**2)) if d<r else 0      # rolled edge round the front and rear face
def ccA(z): return _A(z)-crnd(z)
def ccH(z): return _H(z)-crnd(z)
def ccRL(z): return _R(z)
def ccPts(z):
    A,H=ccA(z),ccH(z); w=1-crmp(.62,1.02,abs(z)); y2=.545-.035*max(-1.2,min(1.2,z))
    sh=.14-.05*crmp(.40,1.0,abs(z))*crmp(2.2,1.85,abs(z))      # the shoulder line lifts over the wheels
    return [(A-.055,.30),(A-.018,.40),(A-.012-.038*w,y2),(A-.002,H-sh),(A-.060,H-.045),(A-.15,H-.018),(A-.27,H)]
_S={}
def ccSc(z):
    """rounded section: polyline from the sill to the edge of the bonnet"""
    z=round(z,6); r=_S.get(z)
    if r is None: p=ccPts(z); r=_S[z]=cfil(p,CC_RF[:4]+(max(.002,min(.04,(p[5][0]-.806*ccA(z))*.9)),),CC_NF)
    return r
def ccX(z,y):
    r=ccSc(z)
    if y<=r[0][1]: return r[0][0]
    for a,b in zip(r,r[1:]):
        if y<=b[1]: return a[0]+(b[0]-a[0])*(y-a[1])/((b[1]-a[1]) or 1)
    return r[-1][0]*max(0,1-(y-r[-1][1])/.012)
def ccY(z,x):
    r=ccSc(z); x=abs(x); m=max(range(len(r)),key=lambda i:r[i][0]); y=r[m][1]
    if x<=r[-1][0]: y=r[-1][1]
    else:
        for a,b in zip(r[m:],r[m+1:]):
            if b[0]<=x<=a[0]: y=a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0]) or 1); break
    return y+(_C(z)*_W(x) if z>.52 else 0)
def ccLo(z):
    for ac in (1.45,-1.45):
        d=abs(z-ac)
        if d<=CC_AR+1e-6: return CC_AC+CC_AH*math.sqrt(max(0,1-(d/CC_AR)**2))
    return CC_SILL
CC_TE,CC_TR=.155*math.pi,.200*math.pi
def ccGh(z,th,off=0):
    """glasshouse: side glass leaning in, a rounded roof rail, a gently crowned roof"""
    hb=ccH(z)-.045; wf=ccX(z,hb)-.02; h=max(0,ccRL(z)-hb); q=min(1,h/.36); wr=wf+(.60-.09*crmp(-.4,-1.2,z)-wf)*q; c=.05*q
    if th<=CC_TE: t=th/CC_TE; return (wf+(wr-wf)*t+off,hb+(h-c)*t+off*.35*t,z)
    if th<=CC_TR: t=(th-CC_TE)/(CC_TR-CC_TE); m=wr+(wr-wf)/max(.05,h-c)*c*.8; b=2*t*(1-t); return (wr*(1-t)**2+m*b+(wr-c*1.15)*t*t+off*(1-t*.6),hb+h-c*(1-t)**2-.004*q*(b+t*t)+off*(.35+.65*t),z)
    u=1-(th-CC_TR)/(math.pi/2-CC_TR); u=0 if u<1e-4 else u; return ((wr-c*1.15+off*.4)*u,hb+h-.004*q+.018*q*(1-u*u)+off,z)
