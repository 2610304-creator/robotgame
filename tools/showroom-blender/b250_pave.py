# Pavement of map 2 (V357): src/09d2-ow2-ground.js lays these on every city block (the plaza of the golden tower keeps its deck modules).
#   python3 b250_pave.py   then   PAT='^b2[0-5]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# 24 m modules in true height: walking surface at T, module centre at the origin; b256 the kerb along x with its street side at -z, b257 the
# corner with its street sides at -x and -z. Nothing lies on top of anything: whatever is let into the paving fills a hole cut for it.
# Materials are names only, src/09d6h-street-floor.js draws them: conc slabs, panel setts, gun cast concrete, curb kerb stone, steel cast iron,
# dark pit, asph asphalt, paintW / paintY worn paint.
from b210_towers import *
T=.72
def q(b,m,x0,x1,z0,z1,y=T):quad4(b,m,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],(0,1,0))
def top(b,m,R,holes=(),y=T):
    # the rectangle R less the holes, as few quads as rows allow
    x0,x1,z0,z1=R;Z=sorted({z0,z1}|{v for h in holes for v in h[2:]});
    for a,c in zip(Z,Z[1:]):
        x=x0
        for h in sorted(h for h in holes if h[2]<=a+1e-6 and h[3]>=c-1e-6):
            if h[0]>x+1e-6:q(b,m,x,h[0],a,c,y)
            x=h[1]
        if x<x1-1e-6:q(b,m,x,x1,a,c,y)
def ring(b,m,h,w,y=T,up=.0):
    # frame of width w just inside the hole h
    x0,x1,z0,z1=h
    for r in((x0,x1,z0,z0+w),(x0,x1,z1-w,z1),(x0,x0+w,z0+w,z1-w),(x1-w,x1,z0+w,z1-w)):q(b,m,*r,y+up)
def walls(b,m,h,y0,y1=T):
    x0,x1,z0,z1=h
    quad4(b,m,[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)],(0,0,1));quad4(b,m,[(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],(0,0,-1))
    quad4(b,m,[(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)],(1,0,0));quad4(b,m,[(x1,y0,z0),(x1,y0,z1),(x1,y1,z1),(x1,y1,z0)],(-1,0,0))
def rect(b,lo,h,fill='conc'):
    # an inspection cover: iron frame, a tray filled with the paving round it, two lifting keys
    x0,x1,z0,z1=h
    if lo:q(b,'steel',*h);return
    ring(b,'steel',h,.07);i=(x0+.07,x1-.07,z0+.07,z1-.07);ring(b,'dark',i,.03,T-.02);j=(i[0]+.03,i[1]-.03,i[2]+.03,i[3]-.03);ring(b,'steel',j,.05)
    k=(j[0]+.05,j[1]-.05,j[2]+.05,j[3]-.05);zm=(k[2]+k[3])/2;H=[(k[0]+.15,k[0]+.4,zm-.09,zm+.09),(k[1]-.4,k[1]-.15,zm-.09,zm+.09)];top(b,fill,k,H)
    for a in H:q(b,'dark',*a,T-.05);walls(b,'steel',a,T-.05)
def disc(b,lo,x,z,r,e):
    # a round iron cover in a cast square of half side e
    n=12 if lo else 28;P=[(math.cos(i*TAU/n),math.sin(i*TAU/n)) for i in range(n)]
    S=[]
    for c,s in P:
        k=e/max(abs(c),abs(s));S.append((c*k,s*k))
    def band(m,A,B,ya=T,yb=T,out=(0,1,0)):
        for i in range(n):
            j=(i+1)%n;quad4(b,m,[(x+A[i][0],ya,z+A[i][1]),(x+A[j][0],ya,z+A[j][1]),(x+B[j][0],yb,z+B[j][1]),(x+B[i][0],yb,z+B[i][1])],out)
    C=lambda f:[(c*r*f,s*r*f) for c,s in P]
    # the square's corners are cut by the straight run between two points: put them in
    band('gun',S,C(1.16))
    for sx in(-1,1):
        for sz in(-1,1):
            i=min(range(n),key=lambda k:-min(S[k][0]*sx,S[k][1]*sz));a=S[i]
            for j in((i-1)%n,(i+1)%n):
                c=S[j]
                if abs(abs(a[0])-abs(a[1]))<1e-6:break
            else:
                j=max(((i-1)%n,(i+1)%n),key=lambda k:min(S[k][0]*sx,S[k][1]*sz));c=S[j];f=b._f([b.bm.verts.new(b.M@Vector((x+p[0],T,z+p[1]))) for p in(a,c,(sx*e,sz*e))],MIN['gun']);f.normal_update()
                if f.normal.y<0:f.normal_flip()
    if lo:band('steel',C(1.16),C(.0001));return
    band('steel',C(1.16),C(1.02));band('dark',C(1.02),C(.98),T-.02,T-.02);band('steel',C(.98),C(.86));band('steel',C(.86),C(.0001),T-.02,T-.02)
    # raised blocks in two rings and a badge
    for f0,f1,k in((.28,.5,8),(.56,.8,16)):
        for i in range(k):
            a0=(i+.14)*TAU/k;a1=(i+.86)*TAU/k;Q=[(x+math.cos(a)*r*f,T,z+math.sin(a)*r*f) for a,f in((a0,f0),(a1,f0),(a1,f1),(a0,f1))];quad4(b,'steel',Q,(0,1,0))
            for u in range(4):
                p,s=Q[u],Q[(u+1)%4];m=((p[0]+s[0])/2-sum(v[0] for v in Q)/4,0,(p[2]+s[2])/2-sum(v[2] for v in Q)/4);quad4(b,'steel',[p,s,(s[0],T-.02,s[2]),(p[0],T-.02,p[2])],m)
MIN=dict((m,m) for m in MATS)
F=(-12,12,-12,12)
def skirt(b):bx(b,'gun',24,T,24,0,0,0,'fklr')
# ---- 0: slabs, a pair of covers, a small round one ----
def b250(b,lo=False):
    H=[(-4.8,-2.4,1.2,3.6),(-2.4,0,1.2,3.6)];S=(6,7.2,-7.2,-6);skirt(b);top(b,'conc',F,H+[S])
    for h in H:rect(b,lo,h)
    disc(b,lo,6.6,-6.6,.42,.6)
# ---- 1: two long ventilation gratings ----
def b251(b,lo=False):
    H=[(-9.6,0,-6,-3.6),(0,9.6,3.6,6)];skirt(b);top(b,'conc',F,H)
    for h in H:
        x0,x1,z0,z1=h;ring(b,'steel',h,.12);i=(x0+.12,x1-.12,z0+.12,z1-.12);q(b,'dark',*i,T-(.05 if lo else .6))
        if lo:continue
        walls(b,'gun',i,T-.6);n=34
        for k in range(1,n):x=i[0]+(i[1]-i[0])*k/n;bx(b,'steel',.08,.14,i[3]-i[2],x,T-.15,(z0+z1)/2,'lrt')
        for k in(1,2,3):x=i[0]+(i[1]-i[0])*k/4;bx(b,'steel',.12,.3,i[3]-i[2],x,T-.46,(z0+z1)/2,'lrt')
# ---- 2: utilities: two round covers, a row of telephone covers, a repaired field ----
def b252(b,lo=False):
    A=(-7.2,-4.8,-4.8,-2.4);B=(2.4,4.8,-8.4,-6);C=[(x,x+1.2,4.8,7.2) for x in(4.8,6,7.2,8.4)];D=(-9.6,-2.4,2.4,7.2);skirt(b);top(b,'conc',F,[A,B,D]+C)
    disc(b,lo,-6,-3.6,1.,1.2);disc(b,lo,3.6,-7.2,.8,1.2);q(b,'gun',*D)
    for h in C:rect(b,lo,h,'steel')
# ---- 3: cast concrete bay with worn lines ----
def b253(b,lo=False):
    D=(-9.6,9.6,-8.4,8.4);skirt(b);top(b,'conc',F,[D]);L=[(x-.12,x+.12,-7.2,2.4) for x in(-7.2,-2.4,2.4,7.2)]+[(-7.32,7.32,2.4,2.64)];M=[(-.6,.6,4.8,6)]
    top(b,'gun',D,L+M)
    for h in L:q(b,'paintW',*h)
    disc(b,lo,0,5.4,.45,.6)
# ---- 4: cable duct under heavy plates, setts on both sides ----
def b254(b,lo=False):
    z0,z1=-1.2,1.2;H=[(-12,12,z0,z1),(-12,12,z0-1.2,z0),(-12,12,z1,z1+1.2)];skirt(b);top(b,'conc',F,H)
    for h in H[1:]:q(b,'panel',*h)
    if lo:q(b,'gun',*H[0]);return
    q(b,'dark',*H[0],T-.04)
    for k in range(20):
        x=-11.4+k*1.2;bx(b,'gun',1.16,.04,2.34,x,T-.04,0,'tfklr')
# ---- 5: a field of setts, a drain channel round it ----
def b255(b,lo=False):
    D=(-7.2,7.2,-7.2,7.2);i=(-6.8,6.8,-6.8,6.8);skirt(b);top(b,'conc',F,[D]);q(b,'panel',*i)
    if lo:ring(b,'dark',D,.4,T-.02);return
    ring(b,'steel',D,.05);ring(b,'dark',(-7.15,7.15,-7.15,7.15),.12,T-.12);ring(b,'steel',(-7.03,7.03,-7.03,7.03),.06);ring(b,'dark',(-6.97,6.97,-6.97,6.97),.12,T-.12);ring(b,'steel',(-6.85,6.85,-6.85,6.85),.05)
# ---- the kerb: 3 m stones, a storm inlet, a strip of setts behind it ----
K=.9
def b256(b,lo=False):
    z=-1.5;c=.09;zi=z+K
    if lo:
        quad4(b,'curb',[(-12,0,z),(12,0,z),(12,T,z),(-12,T,z)],(0,0,-1));q(b,'curb',-12,12,z,zi);q(b,'panel',-12,12,zi,1.5);return
    w=1.2;y0,y1=.36,T-.13
    for a,e in((-12,-w),(w,12)):
        quad4(b,'curb',[(a,0,z),(e,0,z),(e,T-c,z),(a,T-c,z)],(0,0,-1));quad4(b,'curb',[(a,T-c,z),(e,T-c,z),(e,T,z+c),(a,T,z+c)],(0,1,-1));q(b,'curb',a,e,z+c,zi)
    quad4(b,'curb',[(-w,0,z),(w,0,z),(w,y0,z),(-w,y0,z)],(0,0,-1));quad4(b,'steel',[(-w,y1,z),(w,y1,z),(w,T-c,z),(-w,T-c,z)],(0,0,-1));quad4(b,'steel',[(-w,T-c,z),(w,T-c,z),(w,T,z+c),(-w,T,z+c)],(0,1,-1))
    quad4(b,'dark',[(-w,y0,z),(w,y0,z),(w,y0,zi),(-w,y0,zi)],(0,1,0));quad4(b,'dark',[(-w,y0,zi),(w,y0,zi),(w,y1,zi),(-w,y1,zi)],(0,0,-1))
    for s in(-1,1):quad4(b,'dark',[(s*w,y0,z),(s*w,y0,zi),(s*w,y1,zi),(s*w,y1,z)],(-s,0,0))
    rect(b,lo,(-w,w,z+c,zi),'steel');q(b,'panel',-12,12,zi,1.5)
def b257(b,lo=False):
    n=3 if lo else 9;R=2.4;c=.09;o=.9;A=[PI+PI/2*i/n for i in range(n+1)];P=lambda r,a,y:(o+math.cos(a)*r,y,o+math.sin(a)*r)
    # straight ends to the edge of the module, the arc between them
    L=[[(-1.5,1.5),(-1.5+c,1.5),(-1.5+K,1.5)]]+[[P(r,a,0)[::2] for r in(R,R-c,R-K)] for a in A]+[[(1.5,-1.5),(1.5,-1.5+c),(1.5,-1.5+K)]]
    for p,s in zip(L,L[1:]):
        out=((p[0][0]+s[0][0])/2-1.5,0,(p[0][1]+s[0][1])/2-1.5);g=lambda t,y:(t[0],y,t[1])
        quad4(b,'curb',[g(p[0],0),g(s[0],0),g(s[0],T-c),g(p[0],T-c)],out);quad4(b,'curb',[g(p[0],T-c),g(s[0],T-c),g(s[1],T),g(p[1],T)],(out[0],3,out[2]));quad4(b,'curb',[g(p[1],T),g(s[1],T),g(s[2],T),g(p[2],T)],(0,1,0))
        f=b._f([b.bm.verts.new(b.M@Vector(g(t,T))) for t in(p[2],s[2],(1.5,1.5))],'panel');f.normal_update()
        if f.normal.y<0:f.normal_flip()
        if abs(p[0][0]+1.5)+abs(s[0][0]+1.5)>1e-6 and abs(p[0][1]+1.5)+abs(s[0][1]+1.5)>1e-6:
            f=b._f([b.bm.verts.new(b.M@Vector(g(t,.29))) for t in(p[0],s[0],(-1.5,-1.5))],'asph');f.normal_update()
            if f.normal.y<0:f.normal_flip()
if __name__=='__main__':
    for nm in('b250','b251','b252','b253','b254','b255','b256','b257'):
        for lo in(False,True):
            reset();b=Bld(nm+('_l' if lo else ''));globals()[nm](b,lo);b.meta={};export(b,lod=False)
