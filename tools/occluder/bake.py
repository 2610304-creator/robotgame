# bake.py half0.txt half1.txt: the two printed halves of cores.js -> occ-data.js, the table OCC_D of src/09d6m-occlusion.js
import json,sys
D={}
for i in '01':
    t=open(sys.argv[1+int(i)]).read().strip().split('\n')[-1]
    try:d=json.loads(json.loads(t))
    except Exception as e:print(t[:600]);sys.exit(1)
    print(d['ms']);D.update(d['out']);print('\n'.join(r for r in d['rows'] if int(r.split()[1])>30))
o=[];n=0
import math
for k in sorted(D):
    N,F=[[[int(round(v*2)) for v in b] for b in S if b[5]>8 and b[5]-b[4]>=3 and max(b[1]-b[0],b[3]-b[2])>=3] for S in D[k][:2]]
    T=[[math.floor(b[0]*2),math.ceil(b[1]*2),math.floor(b[2]*2),math.ceil(b[3]*2),b[4]*2,b[5]*2] for b in D[k][2] if b[1]>b[0]]
    fl=lambda S:'['+','.join(str(int(v)) for b in S for v in b)+']'
    o.append(f"{k}:[{fl(N)},{0 if N==F else fl(F)},{fl(T)}]");n+=len(N)
open('occ-data.js','w').write('const OCC_D={'+',\n'.join(o)+'};');print(len(o),n,sum(map(len,o)))
