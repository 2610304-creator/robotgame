# how much of the background a cloud covers, worked out along straight rays: no grain at the thin edges, unlike a path traced alpha
import numpy as np
def cover(d,h,W,H,w,cam,el):
    # orthographic view w wide from cam, looking along +y and down by el; d: extinction [x,y,z] in a box centred at 0
    n=np.array(d.shape);u=((np.arange(W)+.5)/W-.5)*w;v=(.5-(np.arange(H)+.5)/H)*w*H/W;f=np.array([0,np.cos(el),-np.sin(el)]);up=np.array([0,np.sin(el),np.cos(el)])
    st=h*.8;R=np.linalg.norm(n*h)/2+.1;t=np.arange(9-R,9+R,st);A=np.zeros((H,W));px=(cam[0]+u)/h+n[0]/2-.5;x0=np.clip(np.floor(px).astype(int),0,n[0]-2);fx=px-x0;ox=(px>-.5)&(px<n[0]-.5);fx=np.clip(fx,0,1)
    for s in t:
        y=(cam[1]+v*up[1]+f[1]*s)/h+n[1]/2-.5;z=(cam[2]+v*up[2]+f[2]*s)/h+n[2]/2-.5;k=(y>0)&(y<n[1]-1)&(z>0)&(z<n[2]-1);y=y[k];z=z[k]
        if not len(y):continue
        j=y.astype(int);m=z.astype(int);a=(y-j)[:,None];b=(z-m)[:,None];L=(d[:,j,m].T*(1-a)+d[:,j+1,m].T*a)*(1-b)+(d[:,j,m+1].T*(1-a)+d[:,j+1,m+1].T*a)*b
        A[k]+=(L[:,x0]*(1-fx)+L[:,x0+1]*fx)*ox*st
    return (1-np.exp(-A)).astype(np.float32)
