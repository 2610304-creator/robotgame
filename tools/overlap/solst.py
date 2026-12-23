import json,glob,sys
S='/tmp/claude-0/s/332850439474/scratchpad/sol/'
for g in sys.argv[1:]:
    t=d=b=0;bad=[]
    for f in sorted(glob.glob(S+g+'_*.json')):
        st=json.load(open(f));c=st['c'];t+=len(c);d+=sum(v is not None for v in c);k=[v for v in c if v];b+=len(k)
        if k:bad.append('%s:%d/%.0f'%(f.split(g+'_')[1][:-5],len(k),max(k)))
    print(g,'frames',t,'done',d,'left crossing',b,' '.join(bad))
