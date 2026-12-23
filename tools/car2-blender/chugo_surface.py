# Chugo's body surface, shared by chugo_body.py (skin) and ../car-blender/build_car.py (details that sit on it).
# The game has the same formulas in src/08c-chugo-car.js (ccA .. ccGh): change both together.
# Every section is a chain of flat faces with corners at the same rows all along the car, so the corners join into sharp lines:
#   sill -> rocker line -> door crease (rises to the rear) -> shoulder line -> chamfer -> bonnet edge -> wing crest -> bonnet valley
import math
def cplin(p,x):
    if x<=p[0][0]: return p[0][1]
    for a,b in zip(p,p[1:]):
        if x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0]) or 1)
    return p[-1][1]
def crmp(a,b,x): t=(x-a)/(b-a); return 0 if t<0 else 1 if t>1 else t
CC_A=[(-2.28,.77),(-2.22,.86),(-2.08,.925),(-1.75,.982),(-1.15,.982),(-.90,.925),(-.60,.885),(.50,.885),(.95,.915),(1.12,.930),(1.78,.930),(2.10,.900),(2.24,.835),(2.30,.745)]
CC_H=[(-2.28,.945),(-2.20,.990),(-1.86,.978),(-1.20,.985),(-.72,.946),(.60,.946),(1.10,.950),(1.70,.942),(2.12,.876),(2.22,.858),(2.30,.795)]
CC_R=[(-1.80,.965),(-.98,1.270),(-.62,1.296),(-.10,1.286),(.06,1.258),(.66,.912)]          # roof line
CC_CR=[(.52,0),(.90,.016),(1.45,.026),(2.05,.010),(2.24,0)]                                   # height of the wing crests along the car
CC_SILL=.30; CC_AC=.42-.426*.05; CC_AR=.47*.95; CC_AT=CC_AR*math.tan(math.pi/8); CC_AH=.424      # half width, half of the top edge and height of the wheel arch over the axle
def ccA(z): return cplin(CC_A,z)
def ccH(z): return cplin(CC_H,z)
def ccRL(z): return cplin(CC_R,z)
def ccPts(z):
    A,H=ccA(z),ccH(z); w=1-crmp(.80,.95,abs(z)); y2=.545-.035*max(-1.2,min(1.2,z))
    sh=.14-.05*crmp(.45,1.0,abs(z))*crmp(2.2,1.95,abs(z))      # the shoulder line lifts over the wheels
    return [(A-.055,.30),(A-.018,.40),(A-.012-.038*w,y2),(A-.002,H-sh),(A-.060,H-.045),(A-.15,H-.018)]
def ccX(z,y):
    p=ccPts(z)
    if y<=p[0][1]: return p[0][0]
    for a,b in zip(p,p[1:]):
        if y<=b[1]: return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])
    return p[-1][0]*(1-min(1,(y-p[-1][1])/.018))
def ccY(z,x):
    p=ccPts(z); x=abs(x)
    if x<=p[5][0]: return p[5][1]+.018*crmp(p[5][0],p[5][0]-.10,x)+cplin(CC_CR,z)*(1 if z>.52 else 0)*cplin([(.36,0),(.60,1),(.735,0)],x)
    for a,b in ((p[5],p[4]),(p[4],p[3])):
        if x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
    return p[3][1]
def ccLo(z):
    for ac in (1.45,-1.45):
        d=abs(z-ac)
        if d<=CC_AR+1e-6: return CC_AC+(CC_AR-max(0,d-CC_AT))*CC_AH/CC_AR
    return CC_SILL
CC_TE,CC_TR=.155*math.pi,.165*math.pi
def ccGh(z,th,off=0):
    """glasshouse: flat side glass leaning in, a chamfered roof rail, a nearly flat roof"""
    hb=ccH(z)-.045; wf=ccX(z,hb)-.02; h=max(0,ccRL(z)-hb); q=min(1,h/.36); wr=wf+(.60-.09*crmp(-.4,-1.2,z)-wf)*q; c=.05*q
    if th<=CC_TE: t=th/CC_TE; return (wf+(wr-wf)*t+off,hb+(h-c)*t+off*.35*t,z)
    if th<=CC_TR: t=(th-CC_TE)/(CC_TR-CC_TE); return (wr-c*1.15*t+off*(1-t*.6),hb+h-c+(c-.004*q)*t+off*(.35+.65*t),z)
    u=1-(th-CC_TR)/(math.pi/2-CC_TR); u=0 if u<1e-4 else u; return ((wr-c*1.15+off*.4)*u,hb+h-.004*q+.018*q*(1-u*u)+off,z)
