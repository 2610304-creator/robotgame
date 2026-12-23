# room_*.json -> tools/overlap/room.json : per clip two letters a frame (turn to the left, to the right; a = 0, step .05), never more than the measured room, changing at most .15 a frame
import json,glob,re
from kit2 import *
O={}
for g,ks in(('speed',['speed']),('mixer',['mixer']),('g',['g1','g2','g3','g4','g5'])):
    C=clips(ks[0]);O[g]={};z=[]
    for c,cl in C.items():
        n=len(cl['d']);A=np.full((n,2),1.1)
        for k in ks:
            for f in glob.glob(S+'room_%s_*.json'%k):
                for i,v in json.load(open(f)).get(c,{}).items():
                    for j in(int(i)-1,int(i),int(i)+1):
                        if cl.get('loop'):j%=n
                        if 0<=j<n:A[j]=np.minimum(A[j],v)
        for _ in range(12):
            for i in range(n):
                for j in(i-1,i+1):
                    if cl.get('loop'):j%=n
                    if 0<=j<n:A[i]=np.minimum(A[i],A[j]+.15)
        z.append((round(float(A.min()),2),round(float(A.mean()),2),c))
        if A.min()<1.1:O[g][c]=''.join(chr(97+int(x/.05+1e-6)) for r in A for x in r)
    print(g,' '.join('%s:%.2f/%.2f'%(c,a,m) for a,m,c in sorted(z)))
json.dump(O,open('/home/user/robotgame/tools/overlap/room.json','w'),separators=(',',':'))
