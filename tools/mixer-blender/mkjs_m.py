import json,os,math,re
D=os.path.dirname(os.path.abspath(__file__))
d=json.load(open(os.path.join(D,'mixer.json')))
import sys
if sys.argv[1:]:   # python3 mkjs_m.py r_chest r_neck  -> only these groups are taken from the new export, the others stay as they are in the game file
    J=os.path.join(D,'../../src/08b9-mixer-mesh.js');k=lambda n:n.startswith(tuple(q+'_' for q in sys.argv[1:]))
    d={**{n:json.loads('{'+re.sub(r'([{,])([a-z]):',r'\1"\2":',v)[1:]) for n,v in re.findall(r'^ (\w+):(\{.*\}),$',open(J).read(),re.M) if not k(n)},**{n:v for n,v in d.items() if k(n)}}
    d={n:d[n] for n in sorted(d)}
L=["// ---------- Slabshot (concrete mixer) modelled in Blender (tools/mixer-blender, build_mixer.py) ----------",
   "// t_<part>_<material>: truck pieces in each transforming part's car-mode frame; r_<bone>_<material>: robot body per bone",
   "// (limbs are the right side, mirrored at load).",
   "const MIXER_MESH={"]
for k,v in d.items():
    L.append(' %s:{m:"%s",s:%g,w:%d,p:"%s",n:"%s",i:"%s"},'%(k,v['m'],v.get('s',1),v['w'],v['p'],v['n'],v['i']))
L.append("};")
# ---- robot-mode layout (layout_m.py): every truck part's place on its robot bone, as bone-local position + quaternion ----
exec(open(os.path.join(D,'layout_m.py')).read())
def mm(A,B): return [[sum(A[r][k]*B[k][c] for k in range(4)) for c in range(4)] for r in range(4)]
def I4(): return [[float(r==c) for c in range(4)] for r in range(4)]
def T4(t): M=I4(); M[0][3],M[1][3],M[2][3]=t; return M
def R4(ax,deg):
    a=math.radians(deg); c,s=math.cos(a),math.sin(a); M=I4()
    i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax]; M[i][i]=c; M[i][j]=-s; M[j][i]=s; M[j][j]=c; return M
def lay(pos,steps):
    M=T4(pos)
    for ax,a in steps: M=mm(M,T4(a) if ax=='t' else R4(ax,a))
    return M
def mirror(M): S=I4(); S[0][0]=-1; return mm(mm(S,M),S)
def quat(M):
    m=M; tr=m[0][0]+m[1][1]+m[2][2]
    if tr>0: s=math.sqrt(tr+1)*2; w=s/4; x=(m[2][1]-m[1][2])/s; y=(m[0][2]-m[2][0])/s; z=(m[1][0]-m[0][1])/s
    elif m[0][0]>m[1][1] and m[0][0]>m[2][2]: s=math.sqrt(1+m[0][0]-m[1][1]-m[2][2])*2; w=(m[2][1]-m[1][2])/s; x=s/4; y=(m[0][1]+m[1][0])/s; z=(m[0][2]+m[2][0])/s
    elif m[1][1]>m[2][2]: s=math.sqrt(1+m[1][1]-m[0][0]-m[2][2])*2; w=(m[0][2]-m[2][0])/s; x=(m[0][1]+m[1][0])/s; y=s/4; z=(m[1][2]+m[2][1])/s
    else: s=math.sqrt(1+m[2][2]-m[0][0]-m[1][1])*2; w=(m[1][0]-m[0][1])/s; x=(m[0][2]+m[2][0])/s; y=(m[1][2]+m[2][1])/s; z=s/4
    return [x,y,z,w]
def entry(name,mir=False):
    b,p,st=LAYOUT[name]; M=lay(p,st)
    if mir: M=mirror(M); b=b[:-1]+'L' if b.endswith('R') else b
    f=lambda v:float('%.5f'%v)
    return {'b':b,'p':[f(M[0][3]),f(M[1][3]),f(M[2][3])],'q':[f(v) for v in quat(M)]}
OUT={};CUT={}
for n in LAYOUT:
    OUT[n]=entry(n)
    if n.endswith('R'):
        nL=n[:-1]+'L'
        if nL not in LAYOUT: OUT[nL]=entry(n,True)
        if n in CUTS: CUT[nL]=[[[-a[0] if a[0] else 0,a[1],a[2]],c] for a,c in CUTS[n]]
for n,pl in CUTS.items(): CUT[n]=[[list(a),c] for a,c in pl]
L.append("// robot mode: bone + bone-local place of each truck part (and of each chassis piece, cut by MIXER_CUTS: keep n.v>=c in truck space)")
L.append("const MIXER_LAYOUT="+json.dumps(OUT,separators=(',',':'))+";")
L.append("const MIXER_CUTS="+json.dumps(CUT,separators=(',',':'))+";")
open(os.path.join(D,'../../src/08b9-mixer-mesh.js'),'w').write('\n'.join(L)+'\n')
