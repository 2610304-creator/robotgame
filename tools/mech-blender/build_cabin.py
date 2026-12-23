# Cabins of the vehicles (seen through the glass in car mode), built with the same kit and packed with the robots' mechanics.
# The mass-production cars g1..g5 share one design: i_fs front seat, i_rs rear seat, i_yk yoke, i_cn console (one set, placed by CABIN_FIT) and
# i_g1..i_g5 = dash, door cards, floor and shelf fitted to each body (right half, the left is mirrored). i_m = Slabshot's truck cab, its own design.
# j_* = the parts that glow (screens, thin light lines): uv into the picture CABIN_UI draws (src/08b4-cabin.js). Everything is in car / truck space.
import os,sys,math,json
import numpy as np
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
import mech_kit;mech_kit.HARD=False
from mech_kit import *
SHL,SFT,LEA,PNO,CRP,ACC=range(10,16)   # light satin shell, dark suede, grey leather, piano black, carpet, satin accent metal
PI=math.pi
C2=os.path.join(D,'../car2-blender');NS={'__file__':C2+'/kit.py','__name__':'kit'}
exec(open(C2+'/kit.py').read(),NS);NS['__file__']=C2+'/gcar_body.py'
exec(open(C2+'/gcar_body.py').read(),NS);exec(open(C2+'/gcar_styles.py').read(),NS)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def crv(pts,n=24):
    # smooth curve through 2D/3D points, as a function of 0..1 (arc length)
    M=Mech('t');C=np.array(M.path([(*p,0)[:3] for p in pts],n));L=np.cumsum([0]+list(np.linalg.norm(np.diff(C,axis=0),axis=1)));L/=L[-1]
    return lambda t:np.array([np.interp(t,L,C[:,k]) for k in range(3)])
def tab(*p):
    x=[a for a,_ in p];y=[b for _,b in p];return lambda t:float(np.interp(t,x,y))
def mono(*p):
    f=NS['pchip'](list(p));return f
class Surf:
    # smooth patch f(u,v) -> point; n(u,v) its normal on the side given by sg
    def __init__(s,f,sg=1):s.f=f;s.sg=sg
    def p(s,u,v,h=0):
        P=np.asarray(s.f(u,v),float)
        return P+s.n(u,v)*h if h else P
    def n(s,u,v):
        e=2e-3;a=np.asarray(s.f(u+e,v))-np.asarray(s.f(u-e,v));b=np.asarray(s.f(u,v+e))-np.asarray(s.f(u,v-e));return nrm(np.cross(a,b))*s.sg
def patch(M,G,pal,out,ang=60):
    # open grid of points, out = direction the middle of it faces; pal = index or f(row,col)
    nr=len(G);nc=len(G[0]);P=[p for r in G for p in r];F=[];C=[]
    for i in range(nr-1):
        for j in range(nc-1):F.append((i*nc+j,i*nc+j+1,(i+1)*nc+j+1,(i+1)*nc+j));C.append(pal(i,j) if callable(pal) else pal)
    k=((nr-1)//2)*(nc-1)+(nc-1)//2;q=[np.asarray(P[i],float) for i in F[k]]
    if np.cross(q[2]-q[0],q[3]-q[1])@np.asarray(out,float)<0:F=[f[::-1] for f in F]
    M._raw(P,F,C,None,ang)
def edge(n,e):
    # -1..1 with extra lines near both ends (e = rounding as a share of the half length)
    a=[-1,-1+e*.24,-1+e*.9];m=[-1+e*.9+(2-1.8*e)*i/n for i in range(1,n)];return a+m+[-x for x in a[::-1]]
def pillow(M,S,u0,u1,v0,v1,h,pal,e=.02,rc=.35,crown=.0,nu=4,nv=4,sink=.006,cr=False):   # cr: extra rows for well rounded corners
    # padded panel on a surface: raised by h with a rounded rim of width e, corners rounded, slightly crowned
    lu=np.linalg.norm(S.p(u1,(v0+v1)/2)-S.p(u0,(v0+v1)/2))/2;lv=sum(np.linalg.norm(S.p((u0+u1)/2,v0+(v1-v0)*(i+1)/6)-S.p((u0+u1)/2,v0+(v1-v0)*i/6)) for i in range(6))/2
    if not M.fine:nu=max(2,nu//2);nv=max(1,nv//2)
    eu=min(.45,e/lu);ev=min(.45,e/lv);A=edge(nu,eu) if M.fine else [-1,-1+eu*.6]+[-1+eu*.6+(2-1.2*eu)*i/nu for i in range(1,nu)]+[1-eu*.6,1];B=edge(nv,ev) if M.fine else [-1,-1+ev*.6]+[-1+ev*.6+(2-1.2*ev)*i/nv for i in range(1,nv)]+[1-ev*.6,1]
    q=lambda x,e:math.sqrt(max(0,1-(1-min(1,(1-abs(x))/e))**2));rb=min(.9,rc*min(lu,lv)/lv);G=[]
    if cr and M.fine:B=sorted(set([round(b,4) for b in B]+[round(k*(1-rb*j),4) for k in (1,-1) for j in (.12,.35,.65,1)]))
    for b in B:
        t=max(0,(abs(b)-(1-rb))/rb);w=1-rc*min(lu,lv)/lu*(1-math.sqrt(max(0,1-t*t)));r=[]
        for a in A:
            u=(u0+u1)/2+(u1-u0)/2*a*w;v=(v0+v1)/2+(v1-v0)/2*b;hh=h*q(a,eu)*q(b,ev)+crown*(1-a*a)*(1-b*b)-sink*(1-min(q(a,eu),q(b,ev)));r.append(S.p(u,v,hh))
        G.append(r)
    patch(M,G,pal,S.n((u0+u1)/2,(v0+v1)/2),75)
def slab(M,S,u0,u1,v0,v1,t,pal,rc=.3,nu=10,nv=16,back=None,rim=None,extra=()):
    # shell of thickness t behind the surface, with a rounded rim and rounded corners
    if not M.fine:nu=max(4,nu//2);nv=max(4,nv//2)
    lu=np.linalg.norm(S.p(u1,(v0+v1)/2)-S.p(u0,(v0+v1)/2))/2;lv=sum(np.linalg.norm(S.p((u0+u1)/2,v0+(v1-v0)*(i+1)/8)-S.p((u0+u1)/2,v0+(v1-v0)*i/8)) for i in range(8))/2;rr=rc*min(lu,lv);rb=min(.95,rr/lv)
    B=sorted(set([round(x,5) for i in range(nv+1) for x in [-1+2*i/nv]]+([-1+rb*k for k in (.06,.25,.55)]+[1-rb*k for k in (.06,.25,.55)]+[2*(x-v0)/(v1-v0)-1 for x in extra] if M.fine else [])))
    def pt(a,b,h):
        x=max(0,(abs(b)-(1-rb))/rb);w=1-rr/lu*(1-math.sqrt(max(0,1-x*x)));return S.p((u0+u1)/2+(u1-u0)/2*a*w,(v0+v1)/2+(v1-v0)/2*b,h)
    A=[-1+2*i/nu for i in range(nu+1)];n=S.n((u0+u1)/2,(v0+v1)/2);patch(M,[[pt(a,b,0) for a in A] for b in B],pal,n,75);patch(M,[[pt(a,b,-t) for a in A] for b in B],back if back is not None else pal,-n,75)
    R=[(a,-1) for a in A]+[(1,b) for b in B[1:]]+[(a,1) for a in A[-2::-1]]+[(-1,b) for b in B[-2:0:-1]];cen=pt(0,0,0);G=[];K=((0,0),(-.15,.36),(-.5,.5),(-.85,.36),(-1,0)) if M.fine else ((0,0),(-1,0));m=len(R)
    T=[pt(a,b,0) for a,b in R]
    for h,o in K:
        r=[]
        for i,(a,b) in enumerate(R):
            tg=nrm(T[(i+1)%m]-T[i-1]);r.append(pt(a,b,h*t)+nrm(np.cross(tg,S.n(max(-.98,min(.98,(u0+u1)/2+(u1-u0)/2*a*.98)),(v0+v1)/2+(v1-v0)/2*b*.99)))*o*t)
        G.append(r)
    s=1 if (G[len(G)//2][0]-T[0])@(T[0]-cen)>=0 or len(K)==2 else -1
    if s<0:G=[[2*T[i]+(S.n(0,0)*0)-g[i]+2*(pt(*R[i],K[k][0]*t)-T[i]) for i in range(m)] for k,g in enumerate(G)]
    G=[r+[r[0]] for r in G];o=G[len(G)//2][m//8]-cen;j=m//8;q=[G[len(G)//2-1 if len(G)>2 else 0][j],G[len(G)//2-1 if len(G)>2 else 0][j+1],G[len(G)//2 if len(G)>2 else 1][j+1]]
    P=[p for r in G for p in r];w=m+1;F=[(i*w+k,i*w+k+1,(i+1)*w+k+1,(i+1)*w+k) for i in range(len(G)-1) for k in range(m)]
    if np.cross(q[1]-q[0],q[2]-q[0])@o<0:F=[f[::-1] for f in F]
    M._raw(P,F,rim if rim is not None else pal,None,80)
def loft(M,secs,pal,ang=55,cap=True):
    # closed solid through rings of points
    n=len(secs[0]);P=[p for r in secs for p in r];F=[];C=[]
    for i in range(len(secs)-1):
        for k in range(n):k1=(k+1)%n;F.append((i*n+k,i*n+k1,(i+1)*n+k1,(i+1)*n+k));C.append(pal(i,k) if callable(pal) else pal)
    if cap:F+=[tuple(range(n))[::-1],tuple((len(secs)-1)*n+k for k in range(n))];c=pal(0,0) if callable(pal) else pal;C+=[c,c]
    M.add(P,F,C,ang=ang)
def rrect(w,h,r,q=4):
    # outline of a rectangle with round corners (half sizes w, h)
    r=min(r,w*.98,h*.98);P=[]
    for sx,sy,a0 in ((1,1,0),(-1,1,1),(-1,-1,2),(1,-1,3)):
        for i in range(q+1):a=(a0+i/q)*PI/2;P.append((sx*(w-r)+r*math.cos(a),sy*(h-r)+r*math.sin(a)))
    return P
class Glow:
    # glowing surfaces: points with a place in the UI picture (pixels of 2048 x 512, y down)
    def __init__(s,fine=True):s.P=[];s.U=[];s.F=[];s.fine=fine
    SW=dict(blue=0,white=1,violet=2,amber=3,dim=4,black=5)
    def line(s,pts,r,c='blue',n=3,seg=5):
        # thin light line (round section) through the points
        if not s.fine:n=max(1,n//2);seg=3
        C=Mech('t').path(pts,n);b=len(s.P);t0=nrm(C[1]-C[0]);u=nrm(np.cross(t0,V(0,1,0) if abs(t0[1])<.9 else V(1,0,0)));m=len(C);k=s.SW[c]
        for i,p in enumerate(C):
            t=nrm(C[min(i+1,m-1)]-C[max(i-1,0)]);u=nrm(u-t*(u@t));w=np.cross(t,u)
            for j in range(seg):a=2*PI*j/seg;s.P.append(p+(u*math.cos(a)+w*math.sin(a))*r);s.U.append((k*32+16,16))
        for i in range(m-1):
            for j in range(seg):j1=(j+1)%seg;x=[b+i*seg+j,b+i*seg+j1,b+(i+1)*seg+j1,b+(i+1)*seg+j];s.F+=[(x[0],x[1],x[2]),(x[0],x[2],x[3])]
    def screen(s,f,rect,nu,nv,out):
        # f(a,b) with a,b in 0..1 (left to right, top to bottom as the reader sees it)
        if not s.fine:nu=max(1,nu//3);nv=1
        x0,y0,x1,y1=rect;b=len(s.P)
        for j in range(nv+1):
            for i in range(nu+1):s.P.append(np.asarray(f(i/nu,j/nv),float));s.U.append((x0+(x1-x0)*i/nu,y0+(y1-y0)*j/nv))
        w=nu+1;F=[]
        for j in range(nv):
            for i in range(nu):a=b+j*w+i;F+=[(a,a+1,a+w+1),(a,a+w+1,a+w)]
        t=F[len(F)//2];q=[s.P[i] for i in t]
        if np.cross(q[1]-q[0],q[2]-q[0])@np.asarray(out,float)<0:F=[x[::-1] for x in F]
        s.F+=F
    def out(s):
        P=np.array(s.P);U=np.array(s.U,float);I=np.array(s.F);N=np.zeros_like(P);T=P[I];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])
        for k in range(3):np.add.at(N,I[:,k],n)
        N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None];return dict(P=P,N=N,C=np.round(U[:,0]/2048*255).astype(int),A=U[:,1]/512,I=I)
def bake(M,body,rays=48,low=.42):   # low: light left where no window shines in
    # like Mech.done, with the car body around the cabin: near contact shadow x light that reaches the spot through the windows; faces no window shows are left out
    if not M.fine:rays=20
    T=np.concatenate(M.T);N=np.concatenate(M.N);C=np.array(M.C);P=T.reshape(-1,3);nn=N.reshape(-1,3);col=np.repeat(C,3)
    key=np.concatenate([np.round(P*8192).astype(int),np.round(nn*40).astype(int),col[:,None]],1);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);VP=P[fi];VN=nn[fi];VC=col[fi]
    X=[tuple(p) for p in P];fs=[(i,i+1,i+2) for i in range(0,len(P),3)];b=len(X);X+=[tuple(p) for p in body.reshape(-1,3)];fs+=[(b+i,b+i+1,b+i+2) for i in range(0,len(body)*3,3)];bv=BVHTree.FromPolygons(X,fs)
    def hemi(k,seed):
        Z=np.random.RandomState(seed).rand(k,2);ph=2*np.pi*Z[:,0];rr=np.sqrt(Z[:,1]);return np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-Z[:,1])],1)
    def frame(n):a=nrm(np.cross(n,V(1,0,0) if abs(n[0])<.7 else V(0,1,0)));return a,np.cross(n,a),n
    H=hemi(rays,3);ao=np.zeros(len(VP));D=.22
    for i in range(len(VP)):
        a,b,n=frame(nrm(VN[i]));R=H[:,:1]*a+H[:,1:2]*b+H[:,2:]*n;o=Vector(VP[i]+n*.004);q=0;w=0
        for d in R:
            h=bv.ray_cast(o,Vector(d),6)
            if h[0] is None:q+=1;w+=1
            else:q+=min(1,(h[3]/D))**.8
        ao[i]=(q/rays)*(low+(1-low)*min(1,(w/rays)*2.6)**.6)
    I=inv.reshape(-1,3);H=hemi(420 if M.fine else 120,5);B=np.random.RandomState(9).rand(len(H),2);q_=np.sqrt(B[:,0]);B=np.stack([1-q_,q_*(1-B[:,1]),q_*B[:,1]],1)*.96+.04/3;keep=np.ones(len(I),bool)
    for t in range(len(I)):
        A=P[t*3:t*3+3];g=np.cross(A[1]-A[0],A[2]-A[0])
        a,b,n=frame(nrm(g));Q=B@A;R=H[:,:1]*a+H[:,1:2]*b+H[:,2:]*n;see=False
        for j,d in enumerate(R):
            if bv.ray_cast(Vector(Q[j]+n*.0015),Vector(d),8)[0] is None:see=True;break
        keep[t]=see
    # a face that touches a visible one stays, so no edge is left ragged where thin faces were missed
    _,vi=np.unique(np.round(P*4096).astype(int),axis=0,return_inverse=True);vi=vi.reshape(-1,3);on=np.zeros(vi.max()+1,int);np.add.at(on,vi[keep].reshape(-1),1);keep|=((on[vi]>0).sum(1)>=2)
    I=I[keep];us,iv=np.unique(I,return_inverse=True);return dict(P=VP[us],N=VN[us],C=VC[us],A=ao[us],I=iv.reshape(-1,3)),int((~keep).sum())
# ---------------------------------------------------------------- shared furniture ----------------------------------------------------------------
def seat_surf(k=1,B=1,h=1,wd=1):
    # one line from the front lip of the cushion over the hip point up to the shoulders; the sides rise into bolsters
    sp=crv([(.25*k,.082),(.215*k,.112),(.12*k,.11),(0,.094),(-.09,.083),(-.155,.096),(-.198,.15),(-.225,.235*h),(-.25,.345*h),(-.277,.46*h),(-.297,.555*h)]);W=mono((-.1,.175),(0,.19),(.1,.213),(.3,.226),(.45,.21),(.6,.222),(.8,.232),(.92,.205),(1,.16),(1.1,.13));Bo=mono((-.1,.012),(0,.02),(.2,.05),(.4,.048),(.55,.066),(.78,.082),(.92,.05),(1,.028),(1.1,.02))
    def nn(v):
        a=sp(min(1,v+.01));b=sp(max(0,v-.01));t=nrm(a-b);return V(0,t[0],-t[1])*-1   # normal in (y,z), towards the sitter
    def f(u,v):
        s=sp(min(1,max(0,v)));d=nn(min(1,max(0,v)));a=abs(u);return V(u*W(v)*wd,s[1],s[0])+d*(Bo(v)*B*a**3)
    return Surf(f,1),sp,nn
def seat(M,rear=False,truck=False):
    k,B,h,wd=(.9,.35,.94,1.08) if rear else (1.05,1.15,1.1,1.06) if truck else (1,1,1,1);S,sp,nn=seat_surf(k,B,h,wd);n=S.n(0,.2)
    if n[1]<0:S.sg=-1
    sh,pd,sd,tr=(SHL,LEA,SFT,BRS) if truck else (SHL,SFT,LEA,ACC)
    slab(M,S,-1,1,0,1,.024,sh,.42,8 if rear else 10,14 if rear else 18,extra=(.34,.355,.385,.4,.415,.43,.445,.475,.49,.52,.535))   # close rows round the bend at the hip
    # cushion and back pads, side bolsters
    for a,b in ((.035,.185),(.2,.345)):pillow(M,S,-.6,.6,a,b,.024,pd,.02,.3,.008,4,3)
    pillow(M,S,-.58,.58,.362,.474,.02,sd,.016,.3,0,3,8)
    for a,b in ((.49,.6),(.613,.735),(.748,.89)) if not truck else ((.49,.565),(.578,.655),(.668,.76),(.773,.9)):pillow(M,S,-.58,.58,a,b,.026,pd,.02,.3,.008,4,2)
    if not rear:
        for s in (1,-1):
            pillow(M,S,s*.67,s*.95,.06,.35,.02,sd,.016,.5,.006,2,6);pillow(M,S,s*.67,s*.95,.49,.9,.022,sd,.016,.5,.008,2,8)
    # head rest on two flat struts
    t=sp(1);y0,z0=t[1],t[0];hy=y0+(.078 if rear else .092);hz=z0-.012;w,hh,dp=(.105,.05,.03) if rear else (.118,.062,.034) if not truck else (.15,.075,.036)
    for s in (1,-1):M.box(s*.055-.012,s*.055+.012,y0-.05,hy-hh*.3,hz-.012,hz+.004,tr,.004)
    HS=Surf(lambda u,v:V(u*w*(1-.12*v*v),hy+v*hh,hz+.012+.026*u*u-.014*v-.018*v*v),1)
    if HS.n(0,0)[2]<0:HS.sg=-1
    slab(M,HS,-1,1,-1,1,dp*.75,sh,.5,8,6,extra=(-.98,-.8,.8,.98));pillow(M,HS,-.88,.88,-.84,.84,.026,pd,.022,.45,.008,4,2,cr=True)
    # back of the seat: dark inlay
    if not rear:
        Bk=Surf(lambda u,v:S.p(u,v,-.024),-S.sg);pillow(M,Bk,-.55,.55,.56,.9,.006,PNO,.01,.3,0,4,3,.003,True);M.fine and pillow(M,Bk,-.4,.4,.63,.79,.012,sd,.01,.3,0,3,2,.003,True)
    # base: one swept column on two floor rails
    if not truck:
        y=-.075;loft(M,[[(x*a,yy,z*b+dz) for x,z in rrect(.15,.16,.06,4 if M.fine else 1)] for yy,a,b,dz in ((y,1.05,1.1,0),(y+.03,1.0,1.02,0),(y+.07,.8,.8,.01),(.06,.85,.85,.02),(.085,1.0,1.0,.02))],GUN)
        for s in (1,-1):M.box(s*.15-.016,s*.15+.016,y-.004,y+.02,-.2,.22,DRK,.006)
    return S,sp,hy
def seat_lines(G,o,c='blue',rear=False,truck=False,k=1):
    # light line along the edge of the shell, shoulder to shoulder over the back
    a,B,h,wd=(.9,.35,.94,1.08) if rear else (1.05,1.15,1.1,1.06) if truck else (1,1,1,1);S,sp,nn=seat_surf(a,B,h,wd)
    if S.n(0,.2)[1]<0:S.sg=-1
    if rear:return
    for s in (1,-1):G.line([np.asarray(o)+k*S.p(s*1.005*q,v,-.03) for v,q in ((.52,.98),(.62,.985),(.72,.985),(.8,.975),(.87,.93))],.0042*k,c)
def yoke(M,truck=False):
    # aircraft-style yoke: slim closed grip, wide spoke with a display, column to the dash (local: +z towards the dash, leaning back)
    w,h=(.2,.125) if truck else (.175,.1);n=28 if M.fine else 12;P=[];g=[]
    for i in range(n+1):
        a=2*PI*i/n+PI/2;c,s=math.cos(a),math.sin(a);e=.42;P.append((w*math.copysign(abs(c)**e,c),h*math.copysign(abs(s)**e,s)+(-.012 if s>0 else 0)*(1-abs(c)),0))
    seg=8 if M.fine else 5;R=[]
    for i,p in enumerate(P[:-1]):
        p=V(*p);t=nrm(V(*P[(i+1)%n])-V(*P[i-1]));u=V(0,0,1);q=np.cross(t,u);side=abs(p[0])>w*.86;r=.0185 if side else .0135
        R.append([p+(u*math.cos(2*PI*k/seg)+q*math.sin(2*PI*k/seg))*r for k in range(seg)])
    F=[];C=[]
    for i in range(n):
        for k in range(seg):k1=(k+1)%seg;j=(i+1)%n;F.append((i*seg+k,i*seg+k1,j*seg+k1,j*seg+k));C.append(LEA if truck and abs(P[i][0])>w*.8 else SFT if abs(P[i][0])>w*.8 else PNO)
    M.add([p for r in R for p in r],F,C,ang=70)
    S=Surf(lambda u,v:V(u*w*.96,-.006+v*.034*(1+.55*(1-u*u)**2),-.008-.012*(1-u*u)),1)
    if S.n(0,0)[2]>0:S.sg=-1
    slab(M,S,-1,1,-1,1,.02,PNO,.3,12,4)
    for s in (1,-1):pillow(M,S,s*.56-.17,s*.56+.17,-.55,.55,.006,ACC if not truck else BRS,.008,.5,0,3,2,.002)
    M.turn((0,-.006,.0),(0,-.006,.2),[(0,.045,PNO),(.03,.05,GRA),(.05,.036,GRA),(.1,.034,GUN),(.12,.042,GUN),(.2,.046,GUN)],18,.006)
def console(M):
    # floating bridge between the seats: comes down from the dash, carries the pad, the selector and two arm pads (local: z=0 at the dash, y=0 at its lower tier)
    A=crv([(.06,.0),(-.06,-.045),(-.2,-.115),(-.34,-.155),(-.5,-.168),(-.68,-.172),(-.83,-.176)]);nq=5 if M.fine else 2;n=22 if M.fine else 9;R=[]
    top=lambda t:A(t)
    for i in range(n+1):
        t=i/n;a=A(t);b=A(min(1,t+.02));c=A(max(0,t-.02));d=nrm(b-c);N=V(0,-d[0],d[1])*1.0;N=N if N[1]>0 else -N;tt=nrm(V(0,d[1],d[0]));w=.092-.01*math.sin(PI*min(1,t*1.4));h=.026;e=1-.55*sm(.93,1,t)
        R.append([V(x*(1-.12*sm(.94,1,t)),a[1],a[0])+N*(y*e-h) for x,y in rrect(w,h,.022,nq)])
    loft(M,R,SHL,50)
    CS=Surf(lambda u,v:(lambda a:V(u*.092,a[1],a[0]))(A(v)),1)
    if CS.n(0,.8)[1]<0:CS.sg=-1
    pillow(M,CS,-.86,.86,.08,.565,.004,PNO,.006,.2,0,4,10,.003)
    for s in (1,-1):pillow(M,CS,s*.46-.4,s*.46+.4,.62,.965,.026,LEA,.018,.3,.006,3,5)
    # selector: a low faceted knob in a ring; two flush holders
    a=A(.4);M.turn((0,a[1]+.001,a[0]),(0,a[1]+.03,a[0]),[(0,.034,ACC),(.008,.034,ACC),(.01,.026,PNO),(.02,.022,ACC),(.03,.02,ACC)],20,.003)
    if M.fine:
        for v in (.49,.54):a=A(v);M.turn((.0 if v<.5 else .0,a[1]+.002,a[0]),(0,a[1]+.007,a[0]),[(0,.001,ACC),(.005,.001,ACC)],6)
    # lower spine on the floor under the bridge
    loft(M,[[V(x,y0+y,z) for x,y in rrect(.045,.035,.02,3 if M.fine else 1)] for z,y0 in ((-.05,-.43),(-.3,-.44),(-.6,-.445),(-.8,-.45))],GUN)
    for z in (-.42,-.74):loft(M,[[V(x*k,yy,z+q*k) for x,q in rrect(.03,.055,.02,3 if M.fine else 1)] for yy,k in ((-.44,1.25),(-.36,.9),(-.24,.95),(-.2,1.25))],GUN)
# ---------------------------------------------------------------- mass-production cars ----------------------------------------------------------------
class Fit:
    # inside of one car body: xs(z) half width at the belt, yb(z) belt height, floor
    def __init__(s,key):
        c=s.c=NS['Car'](key+'_',NS['STY'][key]);s.key=key;s.zA=c.zA;s.zC=c.zC;s.fl=.43;s.yA=c.foot(c.zA)[1];s.xs=lambda z:c.foot(min(c.zA,max(c.zC,z)))[0];s.yb=lambda z:c.foot(min(c.zA,max(c.zC,z)))[1]
        s.sx=min(.37,s.xs(-.2)-.45);s.zf=c.zA-.80;s.zr=max(c.zA-1.5,c.zC+.62);s.sy=.505+.7*(s.yA-.975);s.ry=s.sy-.012
        s.WIN=[(w[0],w[1],w[2],w[3]) for w in NS['scaledwin'](c,c.P['win'])]
    def body(s):
        # body shell round the cabin with open windows (for the light bake)
        c=s.c;T=[];TH=[PI*i/40 for i in range(41)];Z=list(np.linspace(c.zC,c.zA,50));op=lambda z,t:any(w[0]<z<w[1] and w[2]<min(t,PI-t)<w[3]+(.01 if w[3]>1.5 else 0) for w in s.WIN)
        q=lambda a,b,c_,d:T.extend([(a,b,c_),(a,c_,d)])
        for i in range(40):
            for j in range(49):
                if not op((Z[j]+Z[j+1])/2,(TH[i]+TH[i+1])/2):q(*[c.gh(Z[b],TH[a],-.01) for a,b in ((i,j),(i+1,j),(i+1,j+1),(i,j+1))])
        for sg in (1,-1):
            for j in range(49):
                a,b=Z[j],Z[j+1];Y=[.3,.6,.8,None]
                for y0,y1 in zip(Y,Y[1:]):q(*[(sg*(c.X(z,y) if y else c.foot(z)[0]),y or c.foot(z)[1],z) for z,y in ((a,y0),(b,y0),(b,y1),(a,y1))])
        w=1.0;q((-w,.29,c.zC),(w,.29,c.zC),(w,.29,c.zA),(-w,.29,c.zA))
        for z in (c.zA,c.zC):q((-w,.29,z),(w,.29,z),(w,c.foot(z)[1],z),(-w,c.foot(z)[1],z))
        return np.array(T,float)
    # ---- dash: rear edge d(x) behind the windscreen base; it curves back at the sides into the door cards
    def wrap(s,x):return .105*(abs(x)/s.xs(s.zA))**3.2
    def dash_pt(s,x,d,y):
        X=s.xs(s.zA-d)-.03;return V(x*X,s.yA+y,s.zA-d)
    def parts(s):
        zA=s.zA;return [['fs',0,s.sx,s.sy,s.zf],['fs',1,-s.sx,s.sy,s.zf],['rs',0,s.sx*.98,s.ry,s.zr],['rs',1,-s.sx*.98,s.ry,s.zr],['yk',0,s.sx,s.yA-.055,zA-.485],['cn',0,0,s.yA-.115,zA-.36],[s.key,0,0,0,0],[s.key,1,0,0,0]]
PR=[(.02,-.05),(.1,-.022),(.2,-.004),(.29,.002),(.335,-.003),(.352,-.014),(.348,-.028),(.325,-.036),(.312,-.044),(.318,-.056),(.35,-.066),(.372,-.082),(.374,-.105),(.362,-.15),(.33,-.19),(.28,-.225),(.23,-.3),(.19,-.42),(.17,-.54)]
def dash_surf(F):
    p=crv(PR)
    def f(u,v):
        q=p(min(1,max(0,v)));a=abs(u);w=F.wrap(a*F.xs(F.zA))*sm(.05,.25,q[0]);k=1-.25*sm(.75,1,a)*sm(-.05,-.2,q[1]);return F.dash_pt(u,q[0]*(1 if q[1]>-.2 else k)+w,q[1]-.012*a**4*sm(.0,.1,v))
    return Surf(f,1)
def screen_surf(F):
    # curved display standing on the dash, door to door: u -1..1, v 0 bottom .. 1 top
    x=.84
    return Surf(lambda u,v:F.dash_pt(u*x,.285+F.wrap(u*x*F.xs(F.zA))*1.0-.018*v,.0+.098*v-.008*u**4),1)
def card_surf(F):
    # door card / side trim: u 0 rear .. 1 front (z), v 0 top .. 1 floor
    z0=F.zC+.065;z1=F.zA-.2;zf,zr=F.zf,F.zr;Hy=None
    arm=lambda z:max(sm(zf-.3,zf-.16,z)*(1-sm(zf+.36,zf+.5,z)),sm(zr-.22,zr-.1,z)*(1-sm(zr+.3,zr+.42,z)))
    pro=crv([(.022,-.004),(.045,.004),(.068,-.004),(.08,-.03),(.075,-.058),(.058,-.078),(.054,-.1),(.06,-.135),(.066,-.17),(.07,-.24),(.066,-.33),(.06,-.44),(.058,-.58)])
    def f(u,v):
        z=z0+(z1-z0)*u;q=pro(min(1,max(0,v)));y=q[1];yb=F.yb(z);room=F.xs(z)-F.sx-.285;b=min(.085,max(.0,room))*arm(z);bump=b*math.exp(-((y+.215)/.045)**2)+b*.35*sm(-.2,-.26,y)*(1-sm(-.3,-.5,y))*0
        yy=max(F.fl-.01,yb+y);x=min(F.xs(z),F.c.X(z,max(.31,yy))-.02)-q[0]-bump;return V(x,yy,z)
    return Surf(f,1),z0,z1,arm
def fitted(M,F):
    # right half (x>0): dash, display slab, firewall, door card, floor, rear shelf and bulkhead
    fine=M.fine;D_=dash_surf(F);n=D_.n(.4,.3)
    if n[1]<0:D_.sg=-1
    U=list(np.linspace(0,1,15 if fine else 6));Vv=list(np.linspace(0,1,44 if fine else 15));tone=lambda v:SFT if v<.335 else DRK if v<.445 else SHL if v<.6 else LEA if v<.74 else CRP
    patch(M,[[D_.p(u,v) for u in U] for v in Vv],lambda i,j:tone((Vv[i]+Vv[i+1])/2),V(0,.2,-1),50)
    # slim air outlets in the lower tier, a leather-topped knee pad below
    if fine:
        for a,b in ((.13,.42),(.52,.86)):pillow(M,D_,a,b,.475,.53,.0035,PNO,.006,.45,0,5,2,.002);pillow(M,D_,a+.02,b-.02,.493,.512,.0065,ACC,.004,.45,0,5,1,.002)
    S=screen_surf(F);n=S.n(0,.5)
    if n[2]>0:S.sg=-1
    # half of the display slab: closed at the outer end only
    nu=12 if fine else 5;t=.014;r=.05;a=[i/nu*(1-r) for i in range(nu+1)]+([1-r*k for k in (.62,.3,.1,.02,0)] if fine else [1]);pro=[(0,0),(1,0),(1.02,-.5),(1,-1),(0,-1),(-.02,-.5),(0,0)]
    e=lambda u:1-max(0,(u-(1-r))/r)**2.6*.62;patch(M,[[S.p(u,.5+(v-.5)*e(u),h*t) for u in a] for v,h in pro],lambda i,j:PNO if i==0 else GRA,V(0,.3,1),35)
    q=[S.p(1,.5+(v-.5)*e(1),h*t) for v,h in pro];patch(M,[[q[0],q[4]],[q[5],q[5]*.5+q[2]*.5],[q[1],q[3]]] if 0 else [[q[0],q[4]],[q[1],q[3]]],GRA,V(1,0,0))
    if fine:Bk=Surf(lambda u,v:S.p(u,v,-t),-S.sg);pillow(M,Bk,.03,.9,.3,.74,.004,PNO,.008,.45,0,9,1,.002)
    K,z0,z1,arm=card_surf(F);n=K.n(.5,.8)
    if n[0]>0:K.sg=-1
    U=list(np.linspace(0,1,34 if fine else 12));Vv=[0,.03,.065,.1,.135,.165,.195,.225,.26,.3,.335,.365,.395,.42,.445,.475,.51,.56,.64,.76,.88,1] if fine else [0,.07,.15,.22,.33,.41,.5,.7,1]
    patch(M,[[K.p(u,v) for u in U] for v in Vv],lambda i,j:(lambda v:SFT if v<.15 else DRK if v<.2 else SHL if v<.36 else LEA if v<.47 else SFT if v<.72 else CRP)((Vv[i]+Vv[i+1])/2),V(-1,0,0),50)
    zu=lambda z:(z-z0)/(z1-z0)
    if fine:
        # pull handle and switch strip on each arm rest
        for zc in (F.zf+.1,F.zr+.1):pillow(M,K,zu(zc-.02),zu(zc+.17),.335,.36,.005,PNO,.006,.5,0,4,2,.002);pillow(M,K,zu(zc-.14),zu(zc+.2),.235,.285,.006,ACC,.008,.5,0,5,2,.002)
    # floor, firewall
    zz=[F.zC+.05,F.zr+.2,F.zf+.1,F.zA-.18];patch(M,[[V(0,F.fl,z),V(F.xs(z)*.5,F.fl,z),V(F.xs(z)-.05,F.fl,z)] for z in zz],CRP,V(0,1,0))
    # rear shelf: from the seat backs to the glass, a raised centre panel; bulkhead below its front edge
    zs=F.zr-.335;ze=F.zC+.045
    if zs-ze>.08:
        R=[]
        for i in range(7):
            t=i/6;z=zs+(ze-zs)*t;R.append([V(x*(F.xs(z)-.03),F.yb(z)-.03+.012*math.sin(PI*t)*(1-x**6)-.012*(t<.01),z) for x in (0,.2,.4,.55,.7,.85,1)])
        patch(M,R,SFT,V(0,1,0));SS=Surf(lambda u,v:V(u*(F.xs(zs+(ze-zs)*v)-.03),F.yb(zs+(ze-zs)*v)-.03+.012*math.sin(PI*min(1,max(0,v)))*(1-abs(u)**6),zs+(ze-zs)*v),1)
        if SS.n(.3,.5)[1]<0:SS.sg=-1
        pillow(M,SS,.42,.88,.2,.8,.008,PNO,.012,.35,0,4,3,.003)
        if fine:
            for q in (.32,.44,.56,.68):pillow(M,SS,.47,.83,q-.03,q+.03,.011,GRA,.006,.5,0,4,1,.002)
    zb=zs+.005;yt=F.yb(zb)-.04;patch(M,[[V(0,y,zb),V(.5,y,zb),V(F.xs(zb)-.04,y,zb)] for y in (F.fl,.7,yt)],SFT,V(0,0,1))
    # centre arm rest between the rear seats
    AS=Surf(lambda u,v:V(u*.075,F.ry+.16-.02*v*v,F.zr+.02+v*.2),1)
    if AS.n(0,0)[1]<0:AS.sg=-1
    a=[i/4 for i in range(5)];hw=F.sx-.255
    if hw>.05:
        A2=Surf(lambda u,v:V(u*hw,F.ry+.17,F.zr-.18+.4*v),1);A2.sg=1 if A2.n(0,.5)[1]>0 else -1
        R=[[V(x,F.ry+.17+y,z) for x,y in ((0,.0),(hw*.7,0),(hw*.93,-.008),(hw,-.028),(hw,-.09),(0,-.09))] for z in np.linspace(F.zr-.2,F.zr+.2,5)];patch(M,R,LEA,V(.3,1,0),45);patch(M,[[V(0,F.ry+.17,F.zr+.2),V(hw*.9,F.ry+.165,F.zr+.2)],[V(0,F.ry+.08,F.zr+.2),V(hw,F.ry+.08,F.zr+.2)]],PNO,V(0,0,1))
def glow_g(G,F):
    S=screen_surf(F);n=S.n(0,.5)
    if n[2]>0:S.sg=-1
    m=.965;G.screen(lambda a,b:S.p((1-2*a)*m,.955-.9*b,.0025),(0,32,2048,224),42,2,V(0,0,-1))
    # one thin line in the shadow gap of the dash that runs on into the doors
    D_=dash_surf(F);D_.sg=1 if D_.n(.4,.3)[1]>0 else -1;w=.4;L=[D_.p(u,w,.004) for u in np.linspace(-.97,.97,15)];G.line(L,.0055,'blue',2)
    K,z0,z1,arm=card_surf(F);K.sg=1 if K.n(.5,.8)[0]<0 else -1
    for s in (1,-1):G.line([K.p(u,.185,.003)*V(s,1,1) for u in np.linspace(.06,.97,12)],.005,'blue',2)
    for x,q in ((F.sx,1),(-F.sx,1)):seat_lines(G,(x,F.sy,F.zf))
    # hub display, console pad and the lines under the bridge
    yk=V(F.sx,F.yA-.055,F.zA-.485);R=np.array(Matrix.Rotation(YT,3,'X'));G.screen(lambda a,b:yk+R@V((.5-a)*.1,.03-.066*b,-.0235),(0,400,176,512),2,1,V(0,0,-1))
    c=V(0,F.yA-.115,F.zA-.36);pad(G,c)
    return G
YT=.38
def pad(G,c):
    A=crv([(.06,.0),(-.06,-.045),(-.2,-.115),(-.34,-.155),(-.5,-.168),(-.68,-.172),(-.83,-.176)])
    def f(a,b):v=.36-.25*b;v=.11+.25*(1-b);q=A(.36-.25*(b));return c+V((.5-a)*.13,q[1]+.0065,q[0])
    # reader looks forward: the far end of the pad is its top
    def g(a,b):q=A(.11+.25*b);return c+V((.5-a)*.13,q[1]+.0065,q[0])
    G.screen(g,(176,400,352,512),1,6,V(0,1,0));q=A(.4);G.line([c+V(.0295*math.cos(t),q[1]+.0105,q[0]+.0295*math.sin(t)) for t in np.linspace(0,2*PI,13)],.0025,'blue',1,4)
    for s in (1,-1):G.line([c+V(s*.0935,A(t)[1]-.028,A(t)[0]) for t in np.linspace(.1,.96,10)],.004,'blue',2)
# ---------------------------------------------------------------- Slabshot: truck cab ----------------------------------------------------------------
MX=.95;MFL=1.22;MZF=2.585;MYD=1.765;MSX=.46;MSY=1.545;MSZ=1.8;MSK=1.08
def m_edge(x):
    # how far the dash reaches back: wraps round the driver (x>0) on both sides, shallow in front of the passenger
    return .34+.2*math.exp(-((x-.0)/.13)**2)+.2*sm(.62,.93,x)+.12*sm(.6,.93,-x)
def m_dash():
    p=crv([(0,-.03),(.12,-.005),(.28,.01),(.7,.012),(.93,.004),(.995,-.014),(.985,-.036),(.93,-.046),(.9,-.058),(.93,-.074),(1.0,-.09),(1.03,-.12),(1.02,-.17),(.93,-.24),(.8,-.3),(.7,-.4),(.64,-.54)])
    def f(u,v):
        q=p(min(1,max(0,v)));x=u*MX;d=m_edge(x);return V(x,MYD+q[1]+.012*math.exp(-((x-.46)/.3)**2)*sm(.1,.5,q[0]),MZF-.02-q[0]*d)
    return Surf(f,1)
MSCR=[  # displays on the dash: centre x, half width, yaw (towards the driver), height, tilt, picture
    (.46,.185,.0,.165,(0,224,640,400)),(.095,.15,-.62,.17,(640,224,1280,400)),(.815,.1,.72,.16,(1280,224,1600,400)),(-.46,.2,.0,.12,(1600,224,2048,400))]
def m_scr(i):
    x,w,yaw,h,r=MSCR[i];z=MZF-.02-m_edge(x)*(.62 if i in (0,3) else .66 if i==1 else .72);y=MYD+.012;c,s=math.cos(yaw),math.sin(yaw)
    return Surf(lambda u,v:V(x+u*w*c-(.03*u*u)*s*0,y+v*h,z+.05*v+u*w*s-.03*u*u*(1 if i in (0,3) else .5)),1),r
def m_cab(M):
    fine=M.fine;D_=m_dash();D_.sg=1 if D_.n(.4,.25)[1]>0 else -1
    U=list(np.linspace(-1,1,35 if fine else 13));Vv=list(np.linspace(0,1,40 if fine else 14));tone=lambda v:SFT if v<.4 else DRK if v<.5 else SHL if v<.66 else LEA if v<.8 else CRP
    patch(M,[[D_.p(u,v) for u in U] for v in Vv],lambda i,j:tone((Vv[i]+Vv[i+1])/2),V(0,.2,-1),50)
    if fine:
        for a,b in ((-.86,-.62),(-.56,-.2),(.24,.4),(.56,.7)):pillow(M,D_,a,b,.545,.6,.005,PNO,.007,.45,0,4,2,.002);pillow(M,D_,a+.012,b-.012,.566,.58,.009,BRS,.004,.45,0,4,1,.002)
    for i in range(4):
        S,_=m_scr(i);S.sg=1 if S.n(0,.5)[2]<0 else -1;slab(M,S,-1,1,0,1,.018,PNO,.16,8,4,GRA,GRA);p=S.p(0,.1,-.012)
        M.tube([p,p+V(0,-.05,.02),p+V(0,-.1,.03)],.022,GUN,10,3)
    # seats on a telescopic column
    for s in (1,-1):
        M.M=np.eye(4);M.M[:3,:3]*=MSK;M.M[:3,3]=V(s*MSX,MSY,MSZ);S,sp,hy=seat(M,False,True);M.M=np.eye(4)
        M.turn((s*MSX,MFL,MSZ-.01),(s*MSX,MSY+.085,MSZ-.01),[(0,.17,GUN),(.03,.175,GUN),(.05,.1,GRA),(.18,.1,GRA),(.19,.078,STL),(.29,.078,STL),(.3,.12,GUN),(.42,.13,GUN)],24,.01)
        for q in (1,-1):   # arm rests on slim swing arms
            x=s*MSX+q*.262;M.tube([(x-q*.02,MSY+.2,MSZ-.23),(x,MSY+.235,MSZ-.18),(x,MSY+.245,MSZ-.08)],.016,GRA,8,3);AS=Surf(lambda u,v,x=x:V(x+u*.032,MSY+.262,MSZ-.18+.3*v),1);AS.sg=1 if AS.n(0,.5)[1]>0 else -1;slab(M,AS,-1,1,0,1,.022,GRA,.5,3,6);pillow(M,AS,-.9,.9,.03,.97,.014,LEA,.012,.45,.004,3,5)
    # yoke
    M.M=np.eye(4);M.M[:3,:3]=np.array(Matrix.Rotation(YT+.12,3,'X'))*1.08;M.M[:3,3]=V(MSX,MYD+.0,MZF-.56);yoke(M,True);M.M=np.eye(4)
    # centre tower: slanted top with the pad and the selector, two drawers below
    T=[(2.16,1.2,.0),(2.16,1.5,.0),(2.12,1.575,.0),(1.98,1.56,.0),(1.7,1.5,0),(1.52,1.49,0),(1.49,1.46,0),(1.49,1.2,0)];w=.115;R=[]
    for x,k in ((-w,.93),(-w*.96,.975),(-w*.86,1),(w*.86,1),(w*.96,.975),(w,.93)):R.append([V(x,1.2+(y-1.2)*(k if y>1.3 else 1),1.83+(z-1.83)*(.5+.5*k)) for z,y,_ in T])
    loft(M,[r for r in R],lambda i,k:GRA,35);TS=Surf(lambda u,v:V(u*w,np.interp(v,(0,1),(1.565,1.5)),np.interp(v,(0,1),(1.99,1.7))),1);TS.sg=1 if TS.n(0,.5)[1]>0 else -1
    pillow(M,TS,-.78,.78,.04,.96,.006,PNO,.008,.2,0,3,4,.004);RS_=Surf(lambda u,v:V(u*w,1.23+v*.22,1.49),1);RS_.sg=1 if RS_.n(0,.5)[2]<0 else -1
    for a,b in ((.04,.47),(.53,.96)):pillow(M,RS_,-.8,.8,a,b,.008,LEA,.012,.2,0,3,3)
    # door cards
    for s in (1,-1):
        pro=crv([(.0,.0),(.03,.008),(.06,-.004),(.07,-.035),(.06,-.07),(.046,-.095),(.045,-.13),(.056,-.18),(.062,-.26),(.056,-.4),(.05,-.55),(.05,-.72)]);arm=lambda z:sm(1.5,1.62,z)*(1-sm(2.1,2.25,z))
        def f(u,v):z=1.375+(2.612-1.375)*u;q=pro(min(1,max(0,v)));b=.075*arm(z)*math.exp(-((q[1]+.235)/.05)**2);return V(s*(MX-q[0]*.9-b),max(MFL-.01,1.942+q[1]),z)
        K=Surf(f,1);K.sg=1 if K.n(.5,.7)[0]*s<0 else -1;U=list(np.linspace(0,1,20 if fine else 8));Vv=[0,.03,.06,.09,.12,.16,.2,.25,.29,.32,.35,.38,.42,.5,.62,.8,1] if fine else [0,.06,.12,.2,.3,.36,.45,.7,1]
        patch(M,[[K.p(u,v) for u in U] for v in Vv],lambda i,j:(lambda v:SFT if v<.115 else DRK if v<.17 else SHL if v<.28 else LEA if v<.4 else SFT)((Vv[i]+Vv[i+1])/2),V(-s,0,0),50)
        pillow(M,K,.25,.62,.3,.335,.006,BRS,.007,.5,0,5,2,.002)
        # pillar trims beside the windscreen with a grab bar, rear corner trims
        M.hull([(s*x,y,z) for x,y,z in ((MX,1.95,1.375),(MX,1.95,1.548),(MX,2.63,1.375),(MX,2.63,1.548),(MX-.055,1.95,1.375),(MX-.026,1.95,1.548),(MX-.055,2.63,1.375),(MX-.026,2.63,1.548))],SFT,.012)
        M.hull([(s*x,y,z) for x,y,z in ((MX+.004,2.552,1.5),(MX+.004,2.64,1.5),(MX-.03,2.565,1.5),(MX-.04,2.64,1.5),(MX+.004,2.552,2.6),(MX+.004,2.64,2.6),(MX-.03,2.565,2.6),(MX-.04,2.64,2.6))],SFT,.012)
        zp=lambda y:2.74-.1176*(y-1.7)-.004;M.hull([(s*x,y,zp(y)-d) for y,k in ((1.79,.1),(2.64,.035)) for x,d in ((.905,0),(MX+.004,0),(.92,.042),(MX+.004,k))],SFT,.012)
        M.tube([(s*(MX-.02),2.0,1.52),(s*(MX-.065),2.04,1.525),(s*(MX-.07),2.2,1.525),(s*(MX-.065),2.36,1.525),(s*(MX-.02),2.4,1.52)],.014,BRS,8,4)
    zp=lambda y:2.74-.1176*(y-1.7)-.004;patch(M,[[V(x,y-.012*math.exp(-((x-.46)/.3)**2)*0,z) for x in np.linspace(-MX,MX,9)] for y,z in ((MYD-.028,MZF-.03),(MYD+.0,MZF+.05),(MYD+.03,zp(MYD+.03)))],SFT,V(0,1,0))
    # floor and roof lining with a sculpted overhead console along the windscreen
    patch(M,[[V(x,MFL,z) for x in (-MX+.03,0,MX-.03)] for z in (1.37,1.9,MZF-.02)],CRP,V(0,1,0));patch(M,[[V(x,2.655,z) for x in (-MX,0,MX)] for z in (1.31,1.9,2.6)],SFT,V(0,-1,0))
    q=crv([(2.6,2.6),(2.6,2.53),(2.575,2.49),(2.5,2.475),(2.4,2.5),(2.3,2.56),(2.22,2.65)]);n=17 if fine else 7
    OS=Surf(lambda u,v:(lambda p:V(u*(MX-.02),p[1]+.03*abs(u)**3*(1-sm(.75,1,v)),p[0]))(q(min(1,max(0,v)))),1);OS.sg=1 if OS.n(0,.6)[1]<0 else -1
    patch(M,[[OS.p(u,v) for u in np.linspace(-1,1,n)] for v in np.linspace(0,1,13 if fine else 6)],lambda i,j:GRA,V(0,-1,-.2),55)
    for a,b in ((-.86,-.4),(.4,.86)):pillow(M,OS,a,b,.5,.86,.012,LEA,.014,.35,.004,5,3,.02)
    pillow(M,OS,-.33,.33,.42,.9,.008,PNO,.01,.25,0,5,3,.02)
    # rear wall: padded panels, lockers with a bronze pull line on both sides
    W=Surf(lambda u,v:V(u*MX,MFL+v*(2.65-MFL),1.366),1);W.sg=1 if W.n(0,.5)[2]>0 else -1;vv=lambda y:(y-MFL)/(2.65-MFL)
    patch(M,[[W.p(p,q_) for p in np.linspace(-1,1,5)] for q_ in np.linspace(0,1,5)],SFT,V(0,0,1))
    for s in (1,-1):
        a,b=sorted((s*.43,s*.94))
        pillow(M,W,a,b,vv(2.2),vv(2.6),.055,SHL,.03,.25,.004,5,4);pillow(M,W,a,b,vv(1.72),vv(2.17),.04,LEA,.03,.2,.006,5,4);pillow(M,W,a,b,vv(1.26),vv(1.69),.05,GRA,.03,.2,.004,4,3)
        if fine:L_=Surf(lambda u,v:W.p(u,v,.058),W.sg);pillow(M,L_,min(s*.52,s*.85),max(s*.52,s*.85),vv(2.262),vv(2.282),.008,BRS,.006,.5,0,4,1,.004)
    pillow(M,W,-.4,.4,vv(1.72),vv(2.17),.04,LEA,.025,.2,.006,6,4);pillow(M,W,-.4,.4,vv(2.2),vv(2.6),.03,GRA,.03,.2,.004,6,4)
def m_body():
    # truck cab walls with open windows, for the light bake
    T=[];q=lambda *p:T.extend([(p[0],p[1],p[2]),(p[0],p[2],p[3])]);b=lambda x0,x1,y0,y1,z0,z1:[q(*[(x0 if i<0 else x1,y,z) if False else (x0,y,z) for i,y,z in ()])] if 0 else None
    def wall(ax,c,a0,a1,b0,b1):
        P=[(a0,b0),(a1,b0),(a1,b1),(a0,b1)];q(*[(c,a,b) if ax=='x' else (a,c,b) if ax=='y' else (a,b,c) for a,b in P])
    for s in (1,-1):
        for a in ((1.2,1.95,1.26,2.78),(2.55,2.67,1.26,2.78),(1.95,2.55,1.26,1.55),(1.95,2.55,2.62,2.78)):wall('x',s*1.0,*a)
    wall('y',2.67,-1.06,1.06,1.22,2.78);wall('y',1.15,-1.06,1.06,1.22,2.78);wall('z',2.75,-1.06,1.06,1.1,1.8);wall('z',2.66,-1.06,1.06,2.6,2.72)
    for a in ((-1.06,-.93),(.93,1.06)):wall('z',2.72,*a,1.8,2.6)
    wall('z',1.29,-1.06,1.06,1.1,2.17);wall('z',1.29,-1.06,1.06,2.43,2.7)
    for a in ((-1.06,-.32),(.32,1.06)):wall('z',1.29,*a,2.17,2.43)
    return np.array(T,float)
def glow_m(G):
    for i in range(4):
        S,r=m_scr(i);S.sg=1 if S.n(0,.5)[2]<0 else -1;G.screen(lambda a,b,S=S:S.p((1-2*a)*.95,.955-.91*b,.0025),r,10,2,V(0,0,-1))
    D_=m_dash();D_.sg=1 if D_.n(.4,.25)[1]>0 else -1;G.line([D_.p(u,.452,.004) for u in np.linspace(-.97,.97,23)],.0065,'violet',2)
    for s in (1,-1):
        G.line([(s*(MX-.05),1.862,z) for z in np.linspace(1.42,MZF-.2,5)],.006,'violet',1);seat_lines(G,(s*MSX,MSY,MSZ),'violet',False,True,MSK);G.line([(s*.43*MX+s*.0,y,1.375) for y in (1.3,1.6,1.9,2.15)],.005,'violet',1)
    R=np.array(Matrix.Rotation(YT+.12,3,'X'))*1.08;yk=V(MSX,MYD,MZF-.56);G.screen(lambda a,b:yk+R@V((.5-a)*.11,.032-.072*b,-.0245),(352,400,528,512),2,1,V(0,0,-1))
    G.screen(lambda a,b:V((.5-a)*.15,1.5655-.0647*(b*.9+.05)+.0075,1.99-.29*(b*.9+.05)),(528,400,704,512),1,1,V(0,1,0))
    q=crv([(2.6,2.6),(2.6,2.53),(2.575,2.49),(2.5,2.475),(2.4,2.5),(2.3,2.56),(2.22,2.65)]);OS=Surf(lambda u,v:(lambda p:V(u*(MX-.02),p[1]+.03*abs(u)**3*(1-sm(.75,1,v)),p[0]))(q(min(1,max(0,v)))),1);OS.sg=1 if OS.n(0,.6)[1]<0 else -1
    G.screen(lambda a,b:OS.p((.5-a)*.6,.86-.4*b,.0105),(704,400,1408,512),8,3,V(0,-1,-.6));G.line([(x,2.648,1.55) for x in (-.7,-.3,.3,.7)],.008,'white',1);return G
# ---------------------------------------------------------------- build ----------------------------------------------------------------
def shift(T,o):return T-np.asarray(o,float)
def build(n):
    r={}
    for q,fine in (('f',True),('l',False)):
        M=Mech(n,fine);G=Glow(fine)
        if n[0]=='j':
            o=(glow_m(G) if n=='j_m' else glow_g(G,Fit(n[2:]))).out();cut=0
        else:
            F=Fit('g3');k=n[2:];pl={p[0]:p[2:] for p in F.parts()[::-1]}
            if k=='fs':seat(M)
            elif k=='rs':seat(M,True)
            elif k=='yk':M.M[:3,:3]=np.array(Matrix.Rotation(YT,3,'X'));yoke(M)
            elif k=='cn':console(M)
            elif k=='m':m_cab(M)
            else:F=Fit(k);fitted(M,F)
            body=m_body() if k=='m' else F.body()
            if k in pl and k in ('fs','rs','yk','cn'):body=shift(body,pl[k])
            o,cut=bake(M,body,low=.72 if k=='m' else .5)
        for k,v in o.items():r[q+k]=v
        r['cut'+q]=cut
    np.savez(os.path.join(D,'out',n+'.npz'),**{k:v for k,v in r.items() if k[0]!='c'});print(n,'tris',len(r['fI']),'light',len(r['lI']),'cut',r['cutf'],'box',r['fP'].min(0).round(2),r['fP'].max(0).round(2),flush=True)
if __name__=='__main__':
    os.makedirs(os.path.join(D,'out'),exist_ok=True)
    for n in sys.argv[1:]:build(n)
    json.dump({k:[[p[0],p[1]]+[round(float(x),4) for x in p[2:]] for p in Fit(k).parts()] for k in ('g1','g2','g3','g4','g5')},open(os.path.join(D,'out','cabin_fit.json'),'w'))
