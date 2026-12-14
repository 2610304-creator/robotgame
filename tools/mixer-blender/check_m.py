# Robot-mode layout check: builds the truck parts and robot body, poses them on the game's idle robot skeleton
# (pose.json dumped from the game: root-local bone matrices), runs a triangle-triangle overlap test between every pair
# and writes the posed triangles for a quick viewer.  usage: python check_m.py pose.json out.json
import os,sys,json,math
D=os.path.dirname(os.path.abspath(__file__))
POSE=json.load(open(sys.argv[1])); OUTJ=sys.argv[2]
__file__=os.path.join(D,'build_mixer.py'); exec(open(__file__).read())
exec(open(os.path.join(D,'layout_m.py')).read())
from mathutils import Matrix,Vector,Quaternion
from mathutils.bvhtree import BVHTree
import bmesh
def gm(e): return Matrix([[e[c*4+r] for c in range(4)] for r in range(4)])
BM={k:gm(v) for k,v in POSE['B'].items()}
def group_tris(grp,off=(0,0,0),mirror=False,scale=1.0):
    out={}
    for n,mt in PARTS.items():
        if n.rsplit('_',1)[0]!=grp: continue
        o=bpy.data.objects[n]; me=o.data; me.calc_loop_triangles()
        V=[Vector(((v.co.x-off[0])*scale*(-1 if mirror else 1),(v.co.z-off[1])*scale,(-v.co.y-off[2])*scale)) for v in me.vertices]
        T=[tuple(t.vertices) if not mirror else tuple(reversed(t.vertices)) for t in me.loop_triangles]
        out.setdefault(mt,[]).append((V,T))
    return out
def rotm(steps):
    R=Matrix.Identity(4)
    for ax,a in steps:
        if ax=='t': R=R@Matrix.Translation(a)
        else: R=R@Matrix.Rotation(math.radians(a),4,ax.upper())
    return R
def mirrorM(M):
    S=Matrix.Diagonal((-1,1,1,1)); return S@M@S
def cut(geo,planes):
    out={}
    for mt,L in geo.items():
        for V,T in L:
            bm=bmesh.new(); vv=[bm.verts.new(v) for v in V]
            for t in T:
                try: bm.faces.new([vv[i] for i in t])
                except ValueError: pass
            for n,c in planes:
                n=Vector(n); geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
                # keep n.v >= c (truck space -> part frame: subtract the chassis origin)
                co=n*c-Vector(CP['chassis']) if False else None
                p0=Vector(n)*c; p0=p0-Vector(CP['chassis'])
                bmesh.ops.bisect_plane(bm,geom=geom,plane_co=p0,plane_no=n,clear_inner=True)
            bmesh.ops.triangulate(bm,faces=bm.faces)
            V2=[v.co.copy() for v in bm.verts]; idx={v:i for i,v in enumerate(bm.verts)}
            T2=[tuple(idx[v] for v in f.verts) for f in bm.faces]; bm.free()
            if T2: out.setdefault(mt,[]).append((V2,T2))
    return out
ITEMS={}  # name -> (geo, matrix)
def add(name,geo,M): ITEMS[name]=(geo,M)
def lay(name):
    b,p,st=LAYOUT[name]; return BM[b]@Matrix.Translation(p)@rotm(st)
def layL(name):
    b,p,st=LAYOUT[name]; bL=b[:-1]+'L' if b.endswith('R') else b
    return BM[bL]@mirrorM(Matrix.Translation(p)@rotm(st))
for n in ('cab','wind','backL','backU','roof','aframe','chute','chxA','chxB'): add(n,group_tris('t_'+n,CP[n]),lay(n))
add('drumR',group_tris('t_drumR',CP['drumR']),lay('drumR')); add('drumL',group_tris('t_drumR',CP['drumR'],True),layL('drumR'))
add('lampR',group_tris('t_lampR',CP['lampR']),lay('lampR')); add('lampL',group_tris('t_lampR',CP['lampR'],True),layL('lampR'))
for n in ('doorR','doorFR','cabSR','windSR','backLSR','backUSR','fenderR','covFR','covRR','lbarR'):
    add(n,group_tris('t_'+n,CP[n]),lay(n)); add(n[:-1]+'L',group_tris('t_'+n,CP[n],True),layL(n))
add('tankR',group_tris('t_tankR',CP['tankR']),lay('tankR')); add('tankL',group_tris('t_tankL',CP['tankL']),lay('tankL'))
for n in ('wheelFR','wheelMR','wheelBR'):
    w=group_tris('w_truck',scale=1.2); add(n,w,lay(n)); add(n[:-1]+'L',group_tris('w_truck',scale=1.2,mirror=True),layL(n))
ch=group_tris('t_chassis',CP['chassis'])
add('frameF',cut(ch,CUTS['frameF']),lay('frameF')); add('ped',cut(ch,CUTS['ped']),lay('ped'))
for n in ('frameTR','frameKR','frameAR','frameER'):
    add(n,cut(ch,CUTS[n]),lay(n))
    pl=[((-a[0],a[1],a[2]) if a[0] else a,c) for a,c in CUTS[n]]; pl=[(n_,c) if n_!=(-1,0,0) else (n_,c) for n_,c in pl]
    add(n[:-1]+'L',cut(ch,pl),layL(n))
for b in ('hips','waist','chest','neck','head'): add('B_'+b,group_tris('r_'+b),BM[b])
for b in ('sh','el','th','kn','ft'):
    add('B_'+b+'R',group_tris('r_'+b),BM[b+'R']); add('B_'+b+'L',group_tris('r_'+b,mirror=True),BM[b+'L'])
for s,nm in ((1,'R'),(-1,'L')):
    V=[];T=[]
    for h in POSE['hand']:
        if h['s']!=s: continue
        t=h['t']; k0=len(V)
        for i in range(0,len(t),3): V.append(Vector(t[i:i+3]))
        T+=[(k0+i,k0+i+1,k0+i+2) for i in range(0,len(t)//3,3)]
    add('hand'+nm,{'gun':[(V,T)]},BM['hand'+nm])
# world triangles
W={}
for name,(geo,M) in ITEMS.items():
    VV=[];TT=[];per={}
    for mt,L in geo.items():
        for V,T in L:
            k0=len(VV); VV+=[M@v for v in V]; TT+=[tuple(k0+i for i in t) for t in T]
            per.setdefault(mt,[]).append((k0,T))
    W[name]=(VV,TT,per)
skip=set(os.environ.get('SKIP','').split(','))
names=[n for n in W if n not in skip]
trees={};bbs={}
for n in names:
    VV,TT,_=W[n]
    if not TT: continue
    trees[n]=BVHTree.FromPolygons(VV,TT,epsilon=0.0)
    xs=[v.x for v in VV];ys=[v.y for v in VV];zs=[v.z for v in VV]; bbs[n]=(min(xs),max(xs),min(ys),max(ys),min(zs),max(zs))
res=[]
for i,a in enumerate(names):
    for b in names[i+1:]:
        if a not in trees or b not in trees: continue
        A=bbs[a];B=bbs[b]
        if A[1]<B[0] or B[1]<A[0] or A[3]<B[2] or B[3]<A[2] or A[5]<B[4] or B[5]<A[4]: continue
        ov=trees[a].overlap(trees[b])
        if ov:
            VV=W[a][0];TT=W[a][1]; c=Vector((0,0,0))
            for ia,ib in ov[:50]: c+=VV[TT[ia][0]]
            c/=min(len(ov),50); res.append((len(ov),a,b,c))
res.sort(key=lambda r:-r[0])
for n,a,b,c in res: print('HIT %-9s x %-9s %5d @ %.2f %.2f %.2f'%(a,b,n,c.x,c.y,c.z))
print('HITS',len(res))
for n in names:
    if n in bbs: print('BB %-9s'%n,' '.join('%.2f'%x for x in bbs[n]))
# viewer dump: per material flat triangle soup
dump=[]
for n,(VV,TT,per) in W.items():
    for mt,L in per.items():
        P=[]
        for k0,T in L:
            for t in T:
                for i in t: v=VV[k0+i]; P+= [round(v.x,4),round(v.y,4),round(v.z,4)]
        dump.append({'n':n,'m':mt,'p':P})
json.dump(dump,open(OUTJ,'w'))
if os.environ.get('DETAIL'):
    def sub(n):
        VV,TT,per=W[n]; out=[]
        for mt,L in per.items():
            for j,(k0,T) in enumerate(L):
                tt=[tuple(k0+i for i in t) for t in T]
                if tt: out.append((mt+str(j),BVHTree.FromPolygons(VV,tt,epsilon=0.0),VV,tt))
        return out
    for _,a,b,_c in res:
        for ma,ta,VA,TA in sub(a):
            for mb,tb,VB,TB in sub(b):
                ov=ta.overlap(tb)
                if ov:
                    xs=[VA[TA[i][k]] for i,_ in ov for k in range(3)]
                    print('  %s.%s x %s.%s %d'%(a,ma,b,mb,len(ov)),'A bbox',' '.join('%.2f'%f(getattr(v,c) for v in xs) for c in 'xyz' for f in (min,max)))
