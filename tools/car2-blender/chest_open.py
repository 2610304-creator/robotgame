# Chugo's chest opens into a V (V391): the lattice of the two nose halves (parts 0 and 25), written into src/08k-panel-data.js.
# It draws their inner edges back to a gap that narrows downwards and leads their rear end round the frame inside. The numbers of the pose come from CHV in src/08c2-chest-open.js.
# Run it after each change of CHV and after panel_form.py (which still writes the old, closed seam): python3 tools/car2-blender/chest_open.py && python3 build.py
import json,re,os,numpy as np,math
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src')
s=open(SRC+'/08c2-chest-open.js').read();m=re.search(r'n:\{p:\[(.*?)\],r:\[(.*?)\],d:\[(.*?)\]\}',s);p0,r0,d0=[np.array([float(x) for x in g.split(',')]) for g in m.groups()];TW,BW=[float(x) for x in re.search(r'gap:\[(.*?)\]',s).group(1).split(',')]
f=SRC+'/08k-panel-data.js';s=open(f).read();i=s.index('const PFORM=')+12
d,e=json.JSONDecoder().raw_decode(s[i:]);q=d['speed'][3];b=q['b']
def R(x,y,z,o):
    c,k=math.cos,math.sin;M={'X':np.array([[1,0,0],[0,c(x),-k(x)],[0,k(x),c(x)]]),'Y':np.array([[c(y),0,k(y)],[0,1,0],[-k(y),0,c(y)]]),'Z':np.array([[c(z),-k(z),0],[k(z),c(z),0],[0,0,1]])};r=np.eye(3)
    for a in o:r=r@M[a]
    return r
def T(R,t):m=np.eye(4);m[:3,:3]=R;m[:3,3]=t;return m
I=np.eye(3);R0=R(.37,.14,0,'ZYX');pv=np.array([0,-.1,.16]);p=np.array([0,.66,.37])+R(.37,0,0,'XYZ')@pv-R0@pv;W=T(I,p0+d0)@T(R(*r0,'YXZ'),[0,0,0])@T(I,-p0)@T(R0,p);D=[]
# rear nodes, shift in the chest's axes (right half) per column: over the shelf and round the side shell of the inner frame, over the rib block below
RT=[(0,0,0),(0,.01,0),(0,.03,0),(.05,.04,0),(.185,.045,.0)];RB=[(0,0,0),(0,.045,0),(0,.06,0),(.04,.04,0),(.135,.0,0)];Wi=np.linalg.inv(W[:3,:3])
for k in range(2):
  for j in range(2):
    for a in range(5):
        y,z=b[1]+b[4]*j,b[2]+b[5]*k;g={0:1,1:.5}.get(a,0);u=W@[0,y,z,1];v=np.array([g*(BW+(TW-BW)*(u[1]-.22)/.7-u[0])/W[0,0],0,0])
        if k==0:v=v+Wi@np.array((RT if j else RB)[a],float)
        D+=[int(round(c*1e4)) for c in v]
q['n']=[5,2,2];q['d']=D;old=s[i:i+e];m=re.search(r'\{"r": ?\[0\], ?"l": ?\[25\].*?\}',old)
open(f,'w').write(s[:i]+old[:m.start()]+json.dumps(q,separators=(',',':'))+old[m.end():]+s[i+e:])
