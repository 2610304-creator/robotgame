# crossing of a pair over a grid of one joint's x and z: grid.py dump type label "a|b" bone
import sys;run,typ,lab_,pr_,bo_=sys.argv[1:6];XS_=[float(v) for v in sys.argv[6].split(',')] if len(sys.argv)>6 else [-1,-.7,-.5,-.35,-.2,-.1,0,.1,.2,.3,.45,.6]
sys.argv=['fchk.py',run,typ,'0/1'];src=open('fchk.py').read();exec(src[:src.index('C={};O={}')])
W0=W_({f[0]:f for f in FR}[lab_]);X,Y=pr_.split('|');X=[n for n in K if N[n]==X or n==X][0];Y=[n for n in K if N[n]==Y or n==Y][0]
def R(a,ax):
    c,s=np.cos(a),np.sin(a);M=np.eye(4);i,j=[(1,2),(2,0),(0,1)][ax];M[i,i]=M[j,j]=c;M[i,j]=-s;M[j,i]=s;return M
P=W0[PAR[bo_]];L=np.linalg.inv(P)@W0[bo_];sc=np.linalg.norm(L[:3,:3],axis=0).mean();T=np.eye(4);T[:3,3]=L[:3,3]
sg=-1 if bo_[-1]=='L' else 1
def anc(n):
    q=o.B[n]
    while q:
        if q==bo_:return True
        q=PAR.get(q)
zs=[0,.06,.12,.18,.24,.3,.4,.5];print('x\\z',zs)
XS=[float(v) for v in sys.argv[6].split(',')] if 0 else XS_
for x in XS:
    r=[]
    for z in zs:
        W=dict(W0);M=P@T@R(x,0)@R(sg*z,2)*1.0;D=M@np.linalg.inv(W0[bo_])
        for n in(X,Y):
            if anc(n):W[n]=D@W0[n]
        q=pair(W,X,Y);r.append(q[0] if q else 0)
    print(x,r)
