# gl.py dump-prefix... : every touching frame with its label (skips the allowed mounts)
import json,glob,sys
S='/tmp/claude-0/s/332850439474/scratchpad/'
for o in sys.argv[1:]:
    for f in sorted(glob.glob(S+'fc_%s_[0-9].json'%o)):
        for k,v in json.load(open(f))['O'].items():
            if '|ra' in k or 'arm' in k or 'ram' in k:continue
            for l,x in v:print(o[3:],k,l,x)
