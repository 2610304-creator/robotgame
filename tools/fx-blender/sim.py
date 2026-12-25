# 3D gas solver for the effect flip-books (the pip build of Blender has no working Mantaflow).
# MAC grid, MacCormack advection, exact pressure solve by cosine/sine transforms, vorticity confinement, expansion of burning gas.
# python sim.py <boom|dust|puff|lick|jet> <outdir>   ->  frames f00.npy ... (float16, [x,y,z,2]: soot density, heat)
import sys,os,time,numpy as np
from numba import njit,prange
from scipy.fft import dstn,idstn,dct,idct,dst,idst
from scipy.ndimage import gaussian_filter,zoom
F=np.float32
@njit(fastmath=True,inline='always')
def smp(f,x,y,z):
    nx,ny,nz=f.shape
    x=min(max(x,0.),nx-1.001);y=min(max(y,0.),ny-1.001);z=min(max(z,0.),nz-1.001)
    i=int(x);j=int(y);k=int(z);a=x-i;b=y-j;c=z-k
    return ((f[i,j,k]*(1-a)+f[i+1,j,k]*a)*(1-b)+(f[i,j+1,k]*(1-a)+f[i+1,j+1,k]*a)*b)*(1-c)+((f[i,j,k+1]*(1-a)+f[i+1,j,k+1]*a)*(1-b)+(f[i,j+1,k+1]*(1-a)+f[i+1,j+1,k+1]*a)*b)*c
@njit(parallel=True,fastmath=True)
def adv(f,u,v,w,dt,ox,oy,oz):
    # f sits at (i+ox, j+oy, k+oz) in cell units; u at (i,j+.5,k+.5) ...
    nx,ny,nz=f.shape;A=np.empty_like(f);R=np.empty_like(f)
    for s in range(2):
        src=f if s==0 else A;sg=dt if s==0 else -dt;dst_=A if s==0 else R
        for i in prange(nx):
            for j in range(ny):
                for k in range(nz):
                    x=i+ox;y=j+oy;z=k+oz
                    a=smp(u,x,y-.5,z-.5);b=smp(v,x-.5,y,z-.5);c=smp(w,x-.5,y-.5,z)
                    x2=x-.5*sg*a;y2=y-.5*sg*b;z2=z-.5*sg*c
                    a=smp(u,x2,y2-.5,z2-.5);b=smp(v,x2-.5,y2,z2-.5);c=smp(w,x2-.5,y2-.5,z2)
                    dst_[i,j,k]=smp(src,x-sg*a-ox,y-sg*b-oy,z-sg*c-oz)
    O=np.empty_like(f)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                x=i+ox;y=j+oy;z=k+oz
                a=smp(u,x,y-.5,z-.5);b=smp(v,x-.5,y,z-.5);c=smp(w,x-.5,y-.5,z)
                X=min(max(x-dt*a-ox,0.),nx-1.001);Y=min(max(y-dt*b-oy,0.),ny-1.001);Z=min(max(z-dt*c-oz,0.),nz-1.001)
                p=int(X);q=int(Y);r=int(Z);lo=1e30;hi=-1e30
                for d in range(8):
                    g=f[p+(d&1),q+((d>>1)&1),r+(d>>2)]
                    if g<lo:lo=g
                    if g>hi:hi=g
                O[i,j,k]=min(max(A[i,j,k]+.5*(f[i,j,k]-R[i,j,k]),lo),hi)
    return O
@njit(parallel=True,fastmath=True)
def confine(u,v,w,eps,dt):
    nx=u.shape[0]-1;ny=v.shape[1]-1;nz=w.shape[2]-1
    W=np.zeros((nx,ny,nz,4),np.float32);C=np.zeros((nx,ny,nz,3),np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):C[i,j,k,0]=.5*(u[i,j,k]+u[i+1,j,k]);C[i,j,k,1]=.5*(v[i,j,k]+v[i,j+1,k]);C[i,j,k,2]=.5*(w[i,j,k]+w[i,j,k+1])
    for i in prange(1,nx-1):
        for j in range(1,ny-1):
            for k in range(1,nz-1):
                a=.5*(C[i,j+1,k,2]-C[i,j-1,k,2]-C[i,j,k+1,1]+C[i,j,k-1,1]);b=.5*(C[i,j,k+1,0]-C[i,j,k-1,0]-C[i+1,j,k,2]+C[i-1,j,k,2]);c=.5*(C[i+1,j,k,1]-C[i-1,j,k,1]-C[i,j+1,k,0]+C[i,j-1,k,0])
                W[i,j,k,0]=a;W[i,j,k,1]=b;W[i,j,k,2]=c;W[i,j,k,3]=np.sqrt(a*a+b*b+c*c)
    for i in prange(2,nx-2):
        for j in range(2,ny-2):
            for k in range(2,nz-2):
                a=W[i+1,j,k,3]-W[i-1,j,k,3];b=W[i,j+1,k,3]-W[i,j-1,k,3];c=W[i,j,k+1,3]-W[i,j,k-1,3];l=1/np.sqrt(a*a+b*b+c*c+1e-9);a*=l;b*=l;c*=l
                C[i,j,k,0]=b*W[i,j,k,2]-c*W[i,j,k,1];C[i,j,k,1]=c*W[i,j,k,0]-a*W[i,j,k,2];C[i,j,k,2]=a*W[i,j,k,1]-b*W[i,j,k,0]
    e=eps*dt*.5
    for i in prange(3,nx-3):
        for j in range(3,ny-3):
            for k in range(3,nz-3):
                u[i,j,k]+=e*(C[i,j,k,0]+C[i-1,j,k,0]);v[i,j,k]+=e*(C[i,j,k,1]+C[i,j-1,k,1]);w[i,j,k]+=e*(C[i,j,k,2]+C[i,j,k-1,2])
class Sim:
    def __init__(s,n,floor):
        s.n=n;nx,ny,nz=n;s.floor=floor;s.u=np.zeros((nx+1,ny,nz),F);s.v=np.zeros((nx,ny+1,nz),F);s.w=np.zeros((nx,ny,nz+1),F)
        s.D=np.zeros(n,F);s.T=np.zeros(n,F);s.Q=np.zeros(n,F);s.C=None
        l=lambda m,o:(2-2*np.cos(np.pi*(np.arange(m)+o)/m)).astype(F)
        s.L=l(nx,1)[:,None,None]+l(ny,1)[None,:,None]+l(nz,.5 if floor else 1)[None,None,:]
    def project(s,div=None):
        u,v,w=s.u,s.v,s.w
        if s.floor:w[:,:,0]=0
        d=(u[1:]-u[:-1])+(v[:,1:]-v[:,:-1])+(w[:,:,1:]-w[:,:,:-1])
        if div is not None:d-=div
        if s.floor:q=dstn(d,type=2,axes=(0,1),workers=4);q=dct(q,type=4,axis=2,workers=4)/-s.L;p=idstn(idct(q,type=4,axis=2,workers=4),type=2,axes=(0,1),workers=4)
        else:p=idstn(dstn(d,type=2,workers=4)/-s.L,type=2,workers=4)
        p=p.astype(F);g=lambda a,ax:np.diff(np.concatenate([-np.take(a,[0],ax),a,-np.take(a,[-1],ax)],ax),axis=ax)
        s.u-=g(p,0);s.v-=g(p,1)
        if s.floor:G=np.zeros_like(w);G[:,:,1:-1]=p[:,:,1:]-p[:,:,:-1];G[:,:,-1]=-2*p[:,:,-1];s.w-=G;s.w[:,:,0]=0
        else:s.w-=g(p,2)
    def step(s,dt,eps,div=None):
        confine(s.u,s.v,s.w,eps,dt);s.project(div);u,v,w=s.u,s.v,s.w
        U=adv(u,u,v,w,dt,0.,.5,.5);V=adv(v,u,v,w,dt,.5,0.,.5);W=adv(w,u,v,w,dt,.5,.5,0.)
        s.D=adv(s.D,u,v,w,dt,.5,.5,.5);s.T=adv(s.T,u,v,w,dt,.5,.5,.5);s.Q=adv(s.Q,u,v,w,dt,.5,.5,.5);s.C=None if s.C is None else adv(s.C,u,v,w,dt,.5,.5,.5);s.u,s.v,s.w=U,V,W
def noise(n,rng,cells,oct=3,gain=.55):
    o=np.zeros(n,F);a=1.
    for k in range(oct):
        c=cells*2**k;m=[max(3,int(np.ceil(c*q/max(n)))+3) for q in n];g=rng.standard_normal(m).astype(F);z=zoom(g,[(q+8)/(r-1) for q,r in zip(n,m)],order=3,mode='nearest')[:n[0],:n[1],:n[2]];o+=a*z;a*=gain
    return o/o.std()
def curl(n,rng,cells,oct=3):
    A=[noise([q+2 for q in n],rng,cells,oct) for _ in range(3)];d=lambda a,x:np.diff(a,axis=x)
    c=[d(A[2],1)[:n[0]+1,:n[1],:n[2]]-d(A[1],2)[:n[0]+1,:n[1],:n[2]],d(A[0],2)[:n[0],:n[1]+1,:n[2]]-d(A[2],0)[:n[0],:n[1]+1,:n[2]],d(A[1],0)[:n[0],:n[1],:n[2]+1]-d(A[0],1)[:n[0],:n[1],:n[2]+1]]
    k=1/np.sqrt(np.mean(c[0]**2));return[q*k for q in c]
def run(kind,out):
    os.makedirs(out,exist_ok=True);rng=np.random.default_rng({'boom':7,'dust':21,'puff':5,'lick':12,'jet':3}[kind]);t0=time.time()
    N={'boom':(112,112,120),'dust':(144,144,72),'puff':(100,100,110),'lick':(72,72,128),'jet':(136,72,72)}[kind];s=Sim(N,kind=='dust')
    X,Y,Z=np.meshgrid(*[np.arange(q)+.5 for q in N],indexing='ij');cx,cy=N[0]/2,N[1]/2
    X=X.astype(F);Y=Y.astype(F);Z=Z.astype(F);frames,sub={'boom':(36,4),'dust':(28,3),'puff':(28,3),'lick':(20,3),'jet':(16,3)}[kind]
    n1=noise(N,rng,7);n2=noise(N,rng,16)
    if kind=='boom':
        R=np.zeros(N,F)
        for k in range(9):# several charges, not one round ball
            d=rng.normal(size=3);d/=np.linalg.norm(d);r=0 if k==0 else 6.5;q=np.sqrt((X-cx-d[0]*r)**2+(Y-cy-d[1]*r)**2+(Z-34-abs(d[2])*r)**2);R=np.maximum(R,1-q/((8.5 if k==0 else 5.5)*(1+.22*n1+.12*n2)))
        s.Q=np.clip(R*4,0,1).astype(F);s.T=s.Q*1.;c=curl(N,rng,6,2);s.C=np.clip(.5+.42*noise(N,rng,13,2),0,1).astype(F);s.u+=c[0]*.3;s.v+=c[1]*.3;s.w+=c[2]*.3
    if kind=='puff':
        q=np.sqrt((X-cx)**2+(Y-cy)**2+((Z-30)*1.1)**2)/(15*(1+.2*n1+.1*n2));s.D=np.clip((1-q)*4,0,1).astype(F);s.T=s.D*.45;c=curl(N,rng,5,2);s.u+=c[0]*.55;s.v+=c[1]*.55;s.w+=c[2]*.55
    if kind=='dust':
        r=np.hypot(X-cx,Y-cy);th=np.arctan2(Y-cy,X-cx);wob=1+.16*np.sin(5*th+1)+.12*np.sin(9*th+2)+.1*n1
        m=np.clip((1-np.abs(r-15*wob)/7)*3,0,1)*np.clip((7+2.5*n1-Z)/3,0,1);s.D=m.astype(F);c=curl(N,rng,8,2);sp=np.exp(-((r-15)/12)**2)*np.exp(-Z/9)
        s.u[1:]+=(X-cx)/(r+1e-3)*sp*8.5*(1+.3*n1);s.v[:,1:]+=(Y-cy)/(r+1e-3)*sp*8.5*(1+.3*n1);s.w[:,:,1:]+=sp*1.7*(1+.5*n1);s.u+=c[0]*.4;s.v+=c[1]*.4;s.w+=c[2]*.3
    if kind=='jet':Rj=np.hypot(Y-cy,Z-N[2]/2)
    for f in range(frames):
        for q in range(sub):
            dv=None;t=(f+q/sub)
            if kind=='boom':
                b=s.Q*(.2 if t>1 else .3);s.Q=s.Q-b;dv=(b*(3.1+1.6*n1*.5)).astype(F);s.D=np.maximum(s.D,np.minimum(1,s.D+b*1.5));s.T=np.maximum(s.T,np.minimum(1,s.T+b*1.4))
                s.w[:,:,1:]+=s.T*.085;s.T-=(.0035+.019*s.T**2)*(.35+1.6*s.C);s.T=np.maximum(s.T,0)
                k=.978 if t<4 else .988;s.u*=k;s.v*=k;s.w*=k;s.D*=.999 if t<22 else .982;s.step(1.,.13,dv)
            if kind=='puff':
                s.w[:,:,1:]+=s.T*.05;s.T*=.98;k=.988;s.u*=k;s.v*=k;s.w*=k;s.D*=.999-.03*max(0,(t-9)/19)
                dv=(np.clip(s.D,0,1)*.075*max(0,1-t/9)*(1+.5*n1)).astype(F);s.step(1.,.12,dv)
            if kind=='dust':
                k=.984;s.u*=k;s.v*=k;s.w*=k;s.w[:,:,1:]+=s.D*.022;s.D*=.999-.032*max(0,(t-9)/19);s.step(1.,.15,(np.clip(s.D,0,1)*.07*max(0,1-t/7)*(1+.5*n1)).astype(F))
            if kind=='lick':
                if t<9:# fuel at the foot, dying away
                    a=1 if t<5 else 1-(t-5)/4;r=np.hypot(X-cx-4*np.sin(t*.9),Y-cy)/(8.5*(1+.3*np.roll(n1,int(t*7),2)));m=np.clip((1-r)*3,0,1)*np.clip((14-np.abs(Z-12)*2)/5,0,1)*a;s.Q=np.maximum(s.Q,m.astype(F));s.T=np.maximum(s.T,(m*.95).astype(F))
                b=s.Q*.13;s.Q-=b;s.T=np.minimum(1.1,s.T+b*.9);s.D+=b*.35;s.w[:,:,1:]+=s.T*.46;s.T-=.009+.024*s.T**2;s.T=np.maximum(s.T,0);s.D*=.965
                c=curl(N,rng,6,2) if q==0 else c;k=.15;s.u+=c[0]*k;s.v+=c[1]*k;s.w+=c[2]*k*.6;s.u*=.985;s.v*=.985;s.w*=.985;s.step(1.,.25,(b*.35).astype(F))
            if kind=='jet':
                if t<2.4:
                    m=np.clip((1-Rj/(5.2*(1+.25*n2)))*3,0,1)*np.clip((9-X)/2,0,1);s.u[1:]=s.u[1:]*(1-m)+m*13*(1+.3*n1);s.T=np.maximum(s.T,m.astype(F)*1.1);s.Q=np.maximum(s.Q,m.astype(F));dv=(m*.6).astype(F)
                b=s.Q*.3;s.Q-=b;s.D+=b*.5;s.T-=.02+.045*s.T**1.6;s.T=np.maximum(s.T,0);dv=(b*1.6).astype(F) if dv is None else dv+(b*1.6).astype(F)
                c=curl(N,rng,8,2) if q==0 else c;k=.35;s.u+=c[0]*k;s.v+=c[1]*k;s.w+=c[2]*k;k=.955;s.u*=k;s.v*=k;s.w*=k;s.w[:,:,1:]+=s.T*.05;s.D*=.975;s.step(1.,.4,dv)
        np.save(f'{out}/f{f:02d}.npy',np.stack([s.D,s.T],-1).astype(np.float16))
    print(kind,'%.0fs'%(time.time()-t0),'maxD %.2f maxT %.2f'%(s.D.max(),s.T.max()),flush=True)
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
