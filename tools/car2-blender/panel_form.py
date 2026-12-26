# Robot shape of the car panels. In car mode every panel stays as it is; while the robot unfolds, each panel bends into an armour plate that
# suits the limb it lands on: tapered ends, cut corners, edges folded round the limb. The bending is a Blender lattice with straight (linear)
# interpolation, so the folds are crisp and lie on the lattice lines. The lattice stands in the space of the bone that carries the panel
# (x to the robot's right side, y up, z forward); left panels use the mirrored lattice.
#   python3 panel_form.py dump.json ... [-- types]   reads the robots as they stand (tools: pdump.js), checks the bent panels against every
#   other part (triangles that cross, before -> after) and writes ../../src/08k-panel-data.js
import bpy,bmesh,json,sys,os,numpy as np
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__))
def pl(t,*K):
    """straight line through the points (t0, v0), (t1, v1) ..."""
    return float(np.interp(t,[k[0] for k in K],[k[1] for k in K]))
m4=lambda a:np.array(a,float).reshape(4,4).T
mul=lambda P,M:(np.c_[P,np.ones(len(P))]@M.T)[:,:3]
# ---- the shapes: f(tx, ty, tz, box) -> displacement; t runs 0..1 through the box of the panel, box = (min, size) in metres ----
def scale(t,b,axis,c,k):
    """move along an axis towards the line c (0..1) so that the width there becomes k times"""
    return (c-t)*(1-k)*b[1][axis]
def c_door(x,y,z,b):      # forearm blade: pointed at the wrist, rear corner drawn up past the elbow, both long edges folded round the arm
    e=abs(2*z-1);dz=scale(z,b,2,.46,pl(y,(0,.46),(.25,.84),(.5,1),(.75,1),(1,.62)))
    dy=pl(y,(0,1),(.25,.3),(.5,0))*e*.13+pl(y,(.75,0),(1,1))*(.10*(1-z)-.16*z)
    return (.022-pl(e,(0,0),(.5,.012),(1,.105)),dy,dz)
def c_quarter(x,y,z,b,q=.03,c=.62):   # calf plate: narrow at the ankle, front edge laid round the shin, upper rear corner cut
    dz=scale(z,b,2,c,pl(y,(0,.60),(.25,.84),(.5,1),(1,1)))+pl(y,(.75,0),(1,1))*pl(z,(0,.12),(.5,0))
    return ((1-x)*pl(y,(0,1),(.25,1),(.5,1),(.75,1),(1,0))*q,pl(y,(0,1),(.25,0))*abs(2*z-1)*.07-pl(y,(.75,0),(1,1))*pl(z,(0,.10),(.5,0)),dz)
def back(x,y,z,b,lo=.64,up=.05,top=.88,fo=.02):         # back plate: broad at the shoulders, drawn in to the waist, sides folded forward
    e=abs(2*x-1);return (scale(x,b,0,.5,pl(y,(0,lo),(.25,.80),(.5,.97),(.75,1),(1,top))),pl(y,(0,1),(.25,0))*e*.10-pl(y,(.75,0),(1,1))*pl(e,(.5,0),(1,up)),pl(e,(.5,0),(1,fo)))
def c_back(x,y,z,b):      # Chugo's back plate: its lower half folds in to the waist, so it lies on the body all the way down (BACK_L in tools/mech-blender/build_armor.py follows)
    v=back(x,y,z,b,.62,0,1,0);return (v[0],v[1],v[2]+pl(y,(0,.104),(.25,.064),(.5,-.014),(.75,-.012),(1,-.050)))
def g_back(x,y,z,b,q=0,P=-.55,e=((0,0),)):   # the back of the mass-production units: pressed onto the body (P: depth of the plate), closer still towards the waist; the car's side pillars, which would stand out behind, are pushed flat
    v=back(x,y,z,b,.64,.05,.88,0);Z=b[0][2]+z*b[1][2];return (v[0],v[1],v[2]-q+(P-Z)*.6+pl(b[0][1]+y*b[1][1],(-.35,.245),(.61,.110))+pl(y,*e))   # e: extra per car
def chest(x,y,z,b,lo=.80):        # chest: the car's front drawn in towards the waist, lower corners swept back
    X=b[0][0]+x*b[1][0];e=min(1,abs(X)/max(abs(b[0][0]),abs(b[0][0]+b[1][0])));l=pl(y,(0,1),(.5,.3),(1,0))
    return (-X*(1-lo)*l,pl(y,(0,1),(.5,0))*pl(e,(.5,0),(1,.07)),-pl(e,(.5,0),(1,.07))*l)
def g_fender(x,y,z,b):    # hip plate: long six-sided plate, front edge folded round the thigh; the rear edge is drawn in more: the calf's wheel swings up behind it
    e=abs(2*z-1);k=pl(y,(0,.50),(.25,.80),(.5,.96),(.75,.94),(1,.52));r=pl(y,(0,.10),(.25,.10),(.5,.05),(.75,.02),(1,0))*pl(z,(0,1),(.5,0))
    return (-.010-pl(e,(0,0),(.5,.003),(1,.03))*(1 if z>.5 else 0),pl(y,(0,1),(.25,0))*e*.12-pl(y,(.75,0),(1,1))*e*.14,scale(z,b,2,.55,k)+r)
def g_trunk(x,y,z,b,c=.74):     # shin guard: the edge that stood out beyond the shin drawn in, ridge down the middle, point towards the foot
    e=abs(2*x-1);w=min(1,b[1][1]/.5);k=1-w*(1-pl(y,(0,.50),(.25,.78),(.5,.90),(.75,.92),(1,.72)))-(1-w)*.2
    return (scale(x,b,0,c,k),w*(-pl(y,(0,1),(.25,0))*(1-e)*.05-pl(y,(.75,0),(1,1))*e*.05),.03-pl(e,(0,0),(.5,.012),(1,.03)))
def g_wing(x,y,z,b):      # door wing (own space: z runs down, y inwards): blade that sweeps up and out
    dy=pl(z,(0,-1),(.25,-.55),(.5,-.18),(.75,0),(1,0))*(y)*b[1][1]*.60
    return (0,dy,pl(z,(0,1),(.25,0))*y*b[1][2]*.17-pl(z,(.75,0),(1,1))*(1-y)*b[1][2]*.15)
def m_fender(x,y,z,b):    # shoulder: mudguard with cut upper corners, the top leaning in
    e=abs(2*z-1);return (0,-pl(y,(.5,0),(1,1))*pl(e,(.5,0),(1,.20)),0)
def m_guard(x,y,z,b):     # plates beside the arm and leg wheels: outer corners cut
    return (-pl(x,(.5,0),(1,1))*max(pl(y,(.75,0),(1,1)),pl(y,(0,1),(.25,0)))*b[1][0]*.16,0,0)
def m_thigh(x,y,z,b):     # thigh: the doors draw in towards the knee and a little at the hip
    k=pl(y,(0,.86),(.25,.94),(.5,1),(1,1));X=b[0][0]+x*b[1][0];Z=b[0][2]+z*b[1][2];return ((.05-X)*(1-k),0,max(0,-Z)*(1-k)*1.3)
def m_belly(x,y,z,b):     # lamp and bumper corner on the belly: stomach plates that taper straight to the hips, outer edges fall back, the lower outer corner is cut
    o=pl(x,(0,0),(.5,.30),(1,1));return (-pl(y,(0,.185),(.25,.095),(.5,.055),(.75,.025),(1,0))*o,pl(y,(0,1),(.25,0))*pl(x,(0,0),(.5,.015),(1,.080))-pl(y,(.75,0),(1,.040)),-z*(pl(x,(.5,0),(1,.070))+pl(y,(0,.085),(.25,.035),(.5,.010),(.75,0),(1,.0))))
def seam(I):              # half of the bumper (own space): its inner edge lies straight on the robot's middle plane, whatever way the half is turned
    A=np.linalg.inv(m4(I['B'][I['PB'][0]]))@m4(I['GM'][0]);return lambda x,y,z,b:(((-A[0,3]-A[0,1]*(b[0][1]+y*b[1][1])-A[0,2]*(b[0][2]+z*b[1][2]))/A[0,0]-b[0][0] if x==0 else 0),0,0)
EDGE=((0,.237),(.3,.195),(.55,.163),(.65,.143),(.70,.133))   # rear edge of the bumper halves on the chest (x, z)
def bonnet(x,y,z,b):      # bonnet half on the chest: its front edge follows the bumper's rear edge and comes level with it instead of running into it
    X=abs(b[0][0]+x*b[1][0]);Z=b[0][2]+b[1][2];return (0,pl(z,(0,0),(.25,.003),(.5,.011),(.75,.023),(1,.040)),(pl(X,*EDGE)-.004-Z)*z+pl(X,(.41,0),(.50,.022),(.60,.046))*(1-z))   # (the rear corner clears the roof panel's folded side)
# one set for the mass-production robots; their cars differ, so the rear window's step back, the calf's and the shin's fixed line and how far its plate may go in are set per car
grunt=lambda rear=.03,c=.62,cap=.03,shin=.74,e2=((0,0),),e3=((0,0),):[dict(R=[6],L=[16],n=(2,5,5),f=g_fender),dict(R=[10],L=[20],n=(2,5,5),f=lambda x,y,z,b:c_quarter(x,y,z,b,.045,c),seat=(0,-1,cap)),dict(R=[11],L=[21],n=(5,5,2),f=lambda x,y,z,b:g_trunk(x,y,z,b,shin),seat=(2,-1,.16)),dict(R=[8],L=[18],n=(2,5,3),f=lambda x,y,z,b:g_wing(x,y,z,b),part=1,nn=(2,3,5),seat=(2,1,.03)),
      *[dict(R=[i],bx=[2,3],n=(5,5,2),f=lambda x,y,z,b,q=q,e=e:g_back(x,y,z,b,q,e=e)) for i,q,e in((2,0,e2),(3,rear,e3))],dict(R=[0],n=(5,3,2),f=chest)]
FORMS={
 # speed, parts 0/25: closed front; chest_open.py writes the open one over it (V391)
 'speed':[dict(R=[8],L=[18],n=(2,5,5),f=c_door,seat=(0,-1)),dict(R=[10],L=[20],n=(2,5,5),f=c_quarter),dict(R=[2,3],n=(5,5,2),f=c_back),
  dict(R=[0],L=[25],n=(4,2,2),part=1,mk=seam,s=1),dict(R=[5],L=[15],n=(5,2,5),f=bonnet,s=1)],
 'g':grunt(),'g2':grunt(rear=-.01,cap=0,shin=.3,e2=((0,-.022),),e3=((0,-.014),(.25,-.024),(.5,-.034),(.75,-.012),(1,.018))),'g4':grunt(c=.9),
 'mixer':[dict(R=[14],L=[23],n=(2,3,5),f=m_fender),dict(R=[17],L=[26],n=(3,5,2),f=m_guard),dict(R=[18],L=[27],n=(3,5,2),f=m_guard),dict(R=[13,33],L=[22,34],n=(3,5,3),f=m_thigh),dict(R=[1],L=[2],n=(3,5,2),f=m_belly)],
}
def lattice(name,f,box,n,off=(0,0,0)):
    lo,sz=box;L=bpy.data.lattices.new(name);L.points_u,L.points_v,L.points_w=n;L.interpolation_type_u=L.interpolation_type_v=L.interpolation_type_w='KEY_LINEAR'
    o=bpy.data.objects.new(name,L);bpy.context.scene.collection.objects.link(o);o.location=[lo[a]+sz[a]/2 for a in range(3)];o.scale=[sz[a]/(n[a]-1) for a in range(3)];D=[]# points stand one unit apart
    for k in range(n[2]):
        for j in range(n[1]):
            for i in range(n[0]):
                t=(i/(n[0]-1),j/(n[1]-1),k/(n[2]-1));d=tuple(np.add(f(*t,box),off));D.append(d);p=L.points[i+n[0]*(j+n[1]*k)];p.co_deform=[(t[a]-.5+d[a]/sz[a])*(n[a]-1) for a in range(3)]
    return o,D
def bend(T,lat,box,n):
    """triangles cut along the lattice lines, then bent by the lattice modifier"""
    me=bpy.data.meshes.new('p');P=T.reshape(-1,3);me.from_pydata(P.tolist(),[],[(3*i,3*i+1,3*i+2) for i in range(len(T))]);bm=bmesh.new();bm.from_mesh(me)
    for a in range(3):
        for i in range(1,n[a]-1):
            no=[0,0,0];no[a]=1;co=[0,0,0];co[a]=box[0][a]+box[1][a]*i/(n[a]-1);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=1e-6,plane_co=co,plane_no=no)
    bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('p',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('l','LATTICE');m.object=lat
    bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());q=e.to_mesh();V=np.array([v.co[:] for v in q.vertices]);F=[tuple(p.vertices) for p in q.polygons];R=V[np.array(F)] if F else np.zeros((0,3,3));e.to_mesh_clear()
    bpy.data.objects.remove(o);bpy.data.meshes.remove(me);return R
tree=lambda T:BVHTree.FromPolygons([tuple(p) for p in T.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(T))],epsilon=0)
def main(files,types):
    D={};[D.update(json.load(open(f))) for f in files];out={}
    for k in types or list(D):
        L=D[k];I=L[-1];G={}
        for m in L[:-1]:G.setdefault(m['n'],[]).append(np.array(m['t'],float).reshape(-1,3,3))
        G={n:np.concatenate(v) for n,v in G.items()};c=np.concatenate(list(G.values())).reshape(-1,3).mean(0);new=dict(G);cut=dict(G);res=[];own=set()
        for fi,fm in enumerate(FORMS.get(k) or FORMS['g']):
            if 'mk' in fm:fm=dict(fm,f=fm['mk'](I))
            n=fm.get('nn') or fm['n'];sides=[(1,fm['R'])]+([(-1,fm['L'])] if 'L' in fm else []);box=None
            for s,ids in sides:
                ids=[i for i in ids if 'part%d'%i in G]
                if not ids:continue
                M=m4(I['GM'][ids[0]] if fm.get('part') else I['B'][I['PB'][ids[0]]])@np.diag([s,1,1,1.]);Mi=np.linalg.inv(M);Q={i:mul(G['part%d'%i].reshape(-1,3),Mi).reshape(-1,3,3) for i in ids}
                if s>0:
                    A=np.concatenate([mul(G['part%d'%i].reshape(-1,3),Mi) for i in fm.get('bx',ids) if 'part%d'%i in G]);lo=A.min(0)-(.002 if 'mk' not in fm else np.array([0,.002,.002]));box=(lo.round(4).tolist(),(A.max(0)+.002-lo).round(4).tolist());
                    off=np.zeros(3)
                    if 'seat' in fm:# push the plate against the limb until it is about to touch (3 mm left), so that no gap stays behind it
                        a,sg=fm['seat'][:2];ax=M[:3,a]*sg;W=np.concatenate([G['part%d'%i] for i in ids]).reshape(-1,3);wl,wh=W.min(0)-.25,W.max(0)+.25;rest=[tree(t[near]-c) for q,t in G.items() if q not in ['part%d'%i for i in ids] for near in [((t.max(1)>wl)&(t.min(1)<wh)).all(1)] if near.any()];l0=lattice('seat',fm['f'],box,n)[0];z0=lattice('z',lambda *a:(0,0,0),box,n)[0]
                        P=[mul(bend(Q[i],l0,box,n).reshape(-1,3),M).reshape(-1,3,3) for i in ids];Z=[mul(bend(Q[i],z0,box,n).reshape(-1,3),M).reshape(-1,3,3) for i in ids];hits=lambda P,d:sum(len(tree(t+ax*d-c).overlap(r)) for t in P for r in rest);base=hits(Z,0);d=0
                        while d<(fm['seat']+(.12,))[2] and hits(P,d+.006)<=base:d+=.003
                        off[a]=sg*d;print(k,'part%s'%ids,'seated by %.3f'%d)
                    lat,disp=lattice('%s%d'%(k,fi),fm['f'],box,n,off);flat=lattice('flat',lambda *a:(0,0,0),box,n)[0]
                for i in ids:cut['part%d'%i]=mul(bend(Q[i],flat,box,n).reshape(-1,3),M).reshape(-1,3,3);new['part%d'%i]=mul(bend(Q[i],lat,box,n).reshape(-1,3),M).reshape(-1,3,3);own.add('part%d'%i)
            res.append(dict(r=fm['R'],l=fm.get('L',0),m=None if fm.get('part') else {str(i):[round(float(v),5) for v in (np.linalg.inv(m4(I['B'][I['PB'][i]]))@m4(I['GM'][i]))[:3].T.ravel()] for i in fm['R']+fm.get('L',[]) if 'part%d'%i in G},b=[v for q in box for v in q],n=list(n),d=[int(round(v*1e4)) for d in disp for v in d],**({'s':1} if fm.get('s') else {})))
        out[k]=res;TO={n:tree(t-c) for n,t in cut.items()};TN={n:tree(t-c) for n,t in new.items()};seen=set()
        for a in sorted(own,key=lambda n:int(n[4:])):
            r=[]
            for b in G:
                if a==b or (b,a) in seen:continue
                seen.add((a,b));o=len(TO[a].overlap(TO[b]));w=len(TN[a].overlap(TN[b]))
                if w>o:# where: middles of the crossing triangles in bone space (metres)
                    was=set(TO[a].overlap(TO[b]));h=[v for v in TN[a].overlap(TN[b]) if v not in was];Bi=np.linalg.inv(m4(I['B'][I['PB'][int(a[4:])]]));z=mul(new[a if len(new[a])>len(new[b]) else b][[v[0 if len(new[a])>len(new[b]) else 1] for v in h]].mean(1),Bi)
                    r.append('%s %d->%d at %s..%s'%(b,o,w,z.min(0).round(2).tolist(),z.max(0).round(2).tolist()))
            bo=I['PB'][int(a[4:])];print(k,a,bo,'contact with it',*((len(TO[a].overlap(TO[bo])),len(TN[a].overlap(TN[bo]))) if bo in TO else '-'),'| more:',', '.join(r) or '-')
    return out
def save(out):
    p=os.path.join(HERE,'panel_forms.json');old=json.load(open(p)) if os.path.exists(p) else {}
    old.update(out);json.dump(old,open(p,'w'));open(os.path.join(HERE,'../../src/08k-panel-data.js'),'w').write('// robot shape of the car panels: lattices from tools/car2-blender/panel_form.py (r, l: parts right / left, m: panel -> bone matrices, columns, null = own space of the panel, b: box, n: points, d: shifts in 0.1 mm, s: shading unchanged)\nconst PFORM='+json.dumps(old,separators=(',',':'))+';\n')
def refit(parts):         # new shape of single panels in the stored boxes, without a dump (nothing else changes): panel_form.py --refit 2 3
    old=json.load(open(os.path.join(HERE,'panel_forms.json')))
    for k in old:
        for e in old[k]:
            if k=='mixer' or not set(e['r'])<=parts:continue
            f=next(d['f'] for d in FORMS.get(k) or FORMS['g'] if d['R']==e['r']);n=e['n'];box=(e['b'][:3],e['b'][3:])
            e['d']=[int(round(v*1e4)) for c in range(n[2]) for j in range(n[1]) for i in range(n[0]) for v in f(i/(n[0]-1),j/(n[1]-1),c/(n[2]-1),box)];print(k,e['r'],'refit')
    save(old)
if sys.argv[1:2]==['--refit']:refit(set(map(int,sys.argv[2:])));sys.exit()
if __name__=='__main__':# one process per robot type, three at a time
    a=sys.argv[1:];t=a[a.index('--')+1:] if '--' in a else [];f=a[:a.index('--')] if '--' in a else a
    if os.environ.get('PF_ONE'):json.dump(main(f,t),open(os.environ['PF_ONE'],'w'));sys.exit()
    import subprocess,tempfile;t=t or [k for q in f for k in json.load(open(q))];d=tempfile.mkdtemp();out={}
    from concurrent.futures import ThreadPoolExecutor
    def one(k):return k,subprocess.run([sys.executable,__file__,*f,'--',k],env={**os.environ,'PF_ONE':d+'/'+k},capture_output=True,text=True)
    for k,r in ThreadPoolExecutor(3).map(one,t):
        print(r.stdout,end='')
        if r.returncode:print(r.stderr)
        out.update(json.load(open(d+'/'+k)))
    save(out)
