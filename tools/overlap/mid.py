# the moments half way between two samples (60 fps): mid.py group i/n round -> clears them by moving both neighbours the same way; clips done are listed in S/mid/<group>_<clip>
import sys;src=open('solve.py').read();G=sys.argv[1];IN=sys.argv[2]
ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None;sys.argv=['solve.py',G,IN,'1e9','4'];exec(src[:src.index("for c in order:")])
if ONLY:order=[c for c in ONLY if c in C][i0::n0]
os.makedirs(S+'mid',exist_ok=True);tot=0
FR_=[.25,.5,.75] if ONLY else [.5]
for c in order:
    fn=D+g+'_'+c+'.json';mk=S+'mid/%s_%s'%(g,c)
    if os.path.exists(mk) and not ONLY:continue
    cl=C[c];st=json.load(open(fn));R=np.array([limrow(q,g) for q in cl['d']]);n=len(R);MIRQ=not cl.get('loop') and c!='idle';X=np.array(st['x']);lp=cl.get('loop');left={}
    for rnd in range(6):
        bad={}
        for i in range(n if lp else n-1):
            if rnd and not (i in chg or (i+1)%n in chg):continue
            j=(i+1)%n
            for w in FR_:
                a=R[i]*(1-w)+R[j]*w;x=X[i]*(1-w)+X[j]*w;k,_=ev(a+x@AT)
                if k>0 and k>bad.get(i,(0,0,0))[2]:bad[i]=(a,x,k)
        chg=set();left=bad
        if not bad:break
        for i,(a,x,k) in bad.items():
            j=(i+1)%n;y,k2=solve(a,x);d=y-x
            if not d.any():continue
            for q in(i,j):
                z=X[q]+d;kz,_=ev(R[q]+z@AT)
                if kz>0:z,kz=solve(R[q],z)
                if kz==0:X[q]=z;chg.add(q)
    c_=[round(float(ev(R[i]+X[i]@AT)[0]),1) for i in range(n)]
    json.dump(dict(st,x=X.round(4).tolist(),c=c_),open(fn,'w'));open(mk,'w').write(json.dumps({int(i):round(float(v[2]),1) for i,v in left.items()}))
    if left:print(g,c,'half frames left',{i:round(v[2]) for i,v in left.items()},'frames',sum(v>0 for v in c_),flush=True)
