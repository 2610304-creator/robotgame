# joint angles in the frames where a pair touches: ang.py dump type "a|b" bones
import sys,json,glob;run,typ,pr_,bs_=sys.argv[1:5];S0='/tmp/claude-0/s/332850439474/scratchpad/'
import numpy as np
from ovk import PAR
D=json.load(open(S0+run));F={f[0]:{n:(np.array(m).reshape(4,4).T if m else None) for n,m in f[1].items()} for f in D['FR']}
def eul(W,b):
    M=np.linalg.inv(W[PAR[b]])@W[b];R=M[:3,:3]/np.linalg.norm(M[:3,:3],axis=0);return [round(float(v),2) for v in(np.arctan2(-R[1,2],R[2,2]),np.arcsin(np.clip(R[0,2],-1,1)),np.arctan2(-R[0,1],R[0,0]))]
for f in sorted(glob.glob(S0+'fc_%s_[0-9].json'%run[:-5])):
    for l,x in json.load(open(f))['O'].get(pr_,[]):print(l,x,{b:eul(F[l],b) for b in bs_.split(',')})
