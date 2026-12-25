# Pyroclastic volumes for the blast, the ground dust and the smoke puff: clusters of rolling balls whose surface is pushed out by billowed noise
# (the cauliflower look of film explosions). python pyro.py <boom|dust|puff|jet> <outdir> -> f00.npy ... (float16, [x,y,z,2]: density, heat)
import sys,os,time,numpy as np
from numba import njit,prange
from scipy.ndimage import zoom
F=np.float32
PM=np.random.default_rng(1).permutation(256).astype(np.int32);PM=np.concatenate([PM,PM])
@njit(fastmath=True,inline='always')
def gr(h,x,y,z):
    h&=15;u=x if h<8 else y;v=y if h<4 else(x if h==12 or h==14 else z)
    return (u if h&1==0 else -u)+(v if h&2==0 else -v)
@njit(fastmath=True,inline='always')
def pn(P,x,y,z):
    i=int(np.floor(x));j=int(np.floor(y));k=int(np.floor(z));x-=i;y-=j;z-=k;i&=255;j&=255;k&=255
    u=x*x*x*(x*(x*6-15)+10);v=y*y*y*(y*(y*6-15)+10);w=z*z*z*(z*(z*6-15)+10)
    A=P[i]+j;B=P[i+1]+j;a0=P[A&255]+k;a1=P[(A+1)&255]+k;b0=P[B&255]+k;b1=P[(B+1)&255]+k
    l=lambda t,a,b:a+t*(b-a)
    return l(w,l(v,l(u,gr(P[a0&255],x,y,z),gr(P[b0&255],x-1,y,z)),l(u,gr(P[a1&255],x,y-1,z),gr(P[b1&255],x-1,y-1,z))),l(v,l(u,gr(P[(a0+1)&255],x,y,z-1),gr(P[(b0+1)&255],x-1,y,z-1)),l(u,gr(P[(a1+1)&255],x,y-1,z-1),gr(P[(b1+1)&255],x-1,y-1,z-1))))
@njit(parallel=True,fastmath=True)
def field(P,n,lo,h,B,ev,amp,st):
    # B: x,y,z,r, seed, axis x,y,z, angle, heat   (world units); returns the outer field (0 at the undisplaced surface, up to 1 at a centre), crease 0..1 and heat of the ball on top
    O=np.full(n,-9.,np.float32);C=np.zeros(n,np.float32);H=np.zeros(n,np.float32);nb=B.shape[0]
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]):
                X=lo[0]+(i+.5)*h;Y=lo[1]+(j+.5)*h;Z=lo[2]+(k+.5)*h
                for q in range(nb):
                    r=B[q,3];a=(X-B[q,0])/(r*st);b=(Y-B[q,1])/r;c=(Z-B[q,2])/r;d=np.sqrt(a*a+b*b+c*c)
                    if d>1.75 or 1.-d+amp*1.2<O[i,j,k]:continue
                    ax=B[q,5];ay=B[q,6];az=B[q,7];co=np.cos(B[q,8]);si=np.sin(B[q,8]);dt=(ax*a+ay*b+az*c)*(1-co)
                    x=a*co+(ay*c-az*b)*si+ax*dt;y=b*co+(az*a-ax*c)*si+ay*dt;z=c*co+(ax*b-ay*a)*si+az*dt
                    s=0.;w=.56;f=1.55;sd=B[q,4]
                    for o in range(4):
                        m=pn(P,x*f+sd+7.3*o,y*f+sd*1.7,z*f-sd+ev*(.5+.35*o));s+=w*(1-min(1.,abs(m)*2.6));w*=.47;f*=2.13# round bulges, sharp creases between them
                    s=1-s# 0 in a crease .. 1 on a bulge
                    v=1.-d+amp*(s-.45)
                    if v>O[i,j,k]:O[i,j,k]=v;C[i,j,k]=s;H[i,j,k]=B[q,9]
    return O,C,H
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def run(kind,out,only=None):
    os.makedirs(out,exist_ok=True);rng=np.random.default_rng({'boom':11,'dust':4,'puff':9,'jet':2}[kind]);t0=time.time()
    N,h,lo,n={'boom':(36,2.9/136,(-1.45,-1.45,-1.15),(136,136,136)),'dust':(28,4.6/176,(-2.3,-2.3,0.),(176,176,72)),'puff':(28,2.6/120,(-1.3,-1.3,-1.3),(120,120,120)),'jet':(12,2.6/176,(-.15,-.65,-.65),(176,88,88))}[kind]
    m={'boom':26,'dust':34,'puff':11,'jet':22}[kind];L=[]
    for q in range(m):
        s=rng.uniform(0,90);a=rng.normal(size=3);a/=np.linalg.norm(a);g=(q+.5)/m;ph=q*2.39996
        if kind=='dust':ph=q/m*2*np.pi+rng.uniform(-.1,.1);L.append(dict(s=s,d=(np.cos(ph),np.sin(ph)),v=rng.uniform(.66,1.18),r=rng.uniform(.6,1.4),k=q%3));continue
        c=1-1.55*g;w=np.sqrt(1-c*c);L.append(dict(s=s,d=np.array([np.cos(ph)*w,np.sin(ph)*w,c]),a=a,v=rng.uniform(*((.45,1.22) if kind=='boom' else (.6,1.12))),r=rng.uniform(.7,1.3),h=rng.uniform(-.12,.12)))
    for f in range(N):
        if only is not None and f not in only:continue
        u=f/(N-1);B=[]
        for q,b in enumerate(L):
            if kind=='boom':
                e=1-np.exp(-u*9.5);D=.06+.60*e+.16*u;p=b['d']*D*b['v'];r=(.17+.30*e+.10*u)*b['r'];z=p[2]*.92-.25+.50*u**1.35+(.10*e)
                B.append((p[0],p[1],z,r,b['s'],*b['a'],u*1.1,b['h']))
            elif kind=='jet':# out along +x: a long tapering flame, two short ones from the sides of the brake at its root
                e=1-np.exp(-(u*11/3.2+.35)*1.5);g=(q+.5)/m;lat=b['a']*.085*(.5+g)
                B.append((.05+1.75*e*g*b['v']**.5+.2*u,lat[1],lat[2]+.10*u*g,(.05+.17*np.sin(np.pi*min(1,g*.96+.03)**.55))*(.8+.5*u)*b['r'],b['s'],1.,0.,0.,u*2,b['h']))
            elif kind=='puff':
                e=1-np.exp(-u*5);D=(.14+.46*e+.19*u)*b['v'];p=b['d']*D;r=(.21+.19*e+.12*u)*b['r'];B.append((p[0],p[1],p[2]*.85-.3+.5*u,r,b['s'],*b['a'],u*1.3,0.))
            else:
                e=1-np.exp(-u*4.6);R=(.34+1.22*e+.25*u)*b['v'] if b['k'] else (.16+.72*e+.2*u)*b['v'];r=(.12+.19*e+.11*u)*b['r'];z=r*(.45+.45*u);d=b['d']
                B.append((d[0]*R,d[1]*R,z,r,b['s'],-d[1],d[0],0.,-(1.5*e+.7*u),0.))
        O,C,H=field(PM,n,np.array(lo,F),h,np.array(B,F),u*{'boom':1.6,'dust':1.8,'puff':1.5,'jet':3.}[kind],{'boom':.66,'dust':.78,'puff':.72,'jet':1.05}[kind],1.9 if kind=='jet' else 1.)
        # the edge gets soft and holes open as it thins out
        er=ss(.45,1.,u);D=np.clip((O-.02-.62*er*(1-C)-.25*er)*(9-7*ss(.05,.8,u)) if kind=='boom' else (O-.02-.7*er*(1-C)-.2*er)*(5-3.4*ss(.05,.7,u)),0,1);D*=1-.86*ss(.45,1,u)
        T=np.zeros(n,F)
        if kind=='boom':# hot inside and in the creases; the bulges cool to soot first
            T=np.clip(1.02-1.5*u-(.52+1.6*u)*C+(.75-.2*u)*np.clip(O,0,.8)+H,0,1.15)*np.clip(D*3,0,1)*ss(.78,.45,u)
        if kind=='jet':T=np.clip(.55-.4*u-(.35+.5*u)*C+1.5*np.clip(O,0,.6)+H,0,1.2)*np.clip(O*4,0,1)*ss(1.1,.4,u)
        np.save(f'{out}/f{f:02d}.npy',np.stack([D,T],-1).astype(np.float16))
    print(kind,'%.0fs'%(time.time()-t0),flush=True)
if __name__=='__main__':run(sys.argv[1],sys.argv[2],[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None)
