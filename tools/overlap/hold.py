# one robot against the other in a paired move (18c): hold.py dump.json i/n   (dump: fd.js mode 'hold')
# wanted contact: the palms on the limb they hold (hand | shin, foot, forearm) and Chugo's blades through the trunk. Prints pairs of pieces: time:triangles
from ovk import *
f=sys.argv[1];i0,n0=map(int,(sys.argv[2] if len(sys.argv)>2 else '0/1').split('/'));A=json.load(open(S+f));T=json.load(open(S+f.replace('.json','_t.json')));m4=lambda a:np.array(a).reshape(4,4).T
def body(D):
    o=Body();o.F={n:np.array(v).reshape(-1,3,3) for n,v in D['G'].items() if len(v)};o.T={n:tree(v) for n,v in o.F.items()};o.bb={n:(v.reshape(-1,3).min(0),v.reshape(-1,3).max(0)) for n,v in o.F.items()};return o
a=body(A);t=body(T);o=Body();o.F={**{'A '+n:v for n,v in a.F.items()},**{'T '+n:v for n,v in t.F.items()}};o.T={**{'A '+n:v for n,v in a.T.items()},**{'T '+n:v for n,v in t.T.items()}};o.bb={**{'A '+n:v for n,v in a.bb.items()},**{'T '+n:v for n,v in t.bb.items()}}
O={};PA=A['PB'];PT=T['PB'];lab=lambda n,B:n+('('+B[n]+')' if n in B else '')
def ball(b,n,W):l,h=b.bb[n];s=np.linalg.norm(W[:3,:3],axis=0).max();return W[:3,:3]@((l+h)/2)+W[:3,3],np.linalg.norm(h-l)/2*s
for i in range(1,len(A['FR'])):
    if i%n0!=i0:continue
    X=m4(A['X'][i]);WA={n:m4(m) for n,m in A['FR'][i][1].items() if m and n in a.F};WT={n:X@m4(m) for n,m in T['FR'][i][1].items() if m and n in t.F};BA={n:ball(a,n,w) for n,w in WA.items()};BT={n:ball(t,n,w) for n,w in WT.items()}
    for x in WA:
        for y in WT:
            if ((BA[x][0]-BT[y][0])**2).sum()>(BA[x][1]+BT[y][1])**2:continue
            p,q,wp,wq=('A '+x,'T '+y,WA[x],WT[y])
            if len(o.F[p])>len(o.F[q]):p,q,wp,wq=q,p,wq,wp
            r=cross(o,p,q,np.linalg.inv(wq)@wp,False)
            if r:O.setdefault(lab(x,PA)+' | '+lab(y,PT),[]).append((A['FR'][i][0].split(':')[1],int(r[0])))
json.dump(O,open(S+'hold_%s_%d.json'%(f[:-5],i0),'w'))
