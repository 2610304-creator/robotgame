import json,sys,glob,os
S='/tmp/claude-0/s/332850439474/scratchpad/';TOP=int(os.environ.get('TOP',12))
for d in sys.argv[1:]:
    R={};n=0;B=set()
    for p in sorted(glob.glob(S+'fc_%s_[0-9].json'%d)):
        q=json.load(open(p));n=q['n'];r=q['rest']
        for k,v in q['O'].items():R.setdefault(k,[]).extend(v);B|={x[0] for x in v}
    print('##',d,'frames',n,'with overlap',len(B),'pairs',len(R),'| across bones at rest',r)
    for k,v in sorted(R.items(),key=lambda t:-sum(x[1] for x in t[1]))[:TOP]:
        c={}
        for l,x in v:
            l=l.split(':')[0];c[l]=(max(c.get(l,(0,0))[0],x),c.get(l,(0,0))[1]+1)
        print('  %-20s fr %3d  '%(k,len(v)),' '.join('%s:%d(%d)'%(a,b[0],b[1]) for a,b in sorted(c.items(),key=lambda t:-t[1][0]))[:150])
