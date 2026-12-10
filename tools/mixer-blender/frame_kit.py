import os,sys,math
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head_kit.py')).read())
from mathutils import Matrix
# Inner frame of the sports-car robot (everything under the red armour), modelled in bone-local game coordinates
# (x, y up, z forward), right side only (the game mirrors it for the left). The outer forms keep the game's loft
# silhouettes; the detail is real geometry: recessed panels, vent pockets with louvres, piston channels with pistons,
# octagonal hinge barrels with stepped caps and pins between faceted clevis plates, segmented abdominal plates,
# a faceted waist bearing, trim rings at the wrists and ankles.
# Groups (one per bone): chest, waist, sh (shoulder + upper arm), el (elbow + forearm), th (thigh), kn (knee),
# sn (shin, on the knee bone), ft (foot). Parts are named <group>_<material>.
WHAT=os.environ.get('WHAT','all').split(',')
def want(g): return 'all' in WHAT or g in WHAT
FA,LK,LF=.88,1.3,1.48
BUCKET={}
def put(g,m,o): BUCKET.setdefault((g,m),[]).append(o); return o
def Rm(a,ax): return Matrix.Rotation(a,4,ax)
def Tm(x,y,z): return Matrix.Translation((x,y,z))
def TRS(x=0,y=0,z=0,rx=0,ry=0,rz=0): return Tm(x,y,z)@Rm(rx,'X')@Rm(ry,'Y')@Rm(rz,'Z')
def hl(pts,M=None):
    if M is not None: pts=[tuple(M@Vector(p)) for p in pts]
    return hull('p',pts,mirror=False)
def box(x0,x1,y0,y1,z0,z1,M=None): return hl([(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)],M)
def cbox(x0,x1,y0,y1,z0,z1,c=.01):  # chamfered box
    P=[]
    for x in (x0,x1):
        for y in (y0,y1):
            for z in (z0,z1):
                sx=1 if x==x0 else -1; sy=1 if y==y0 else -1; sz=1 if z==z0 else -1
                P+=[(x+sx*c,y,z),(x,y+sy*c,z),(x,y,z+sz*c)]
    return hl(P)
def ringpts(r):
    y,W,Dp=r[0],r[1]/2,r[2]/2
    c=min(r[3] if len(r)>3 and r[3] is not None else .03,W*.45,Dp*.45)
    kf=r[4] if len(r)>4 else 0; kb=r[5] if len(r)>5 else 0; zo=r[6] if len(r)>6 else 0; xo=r[7] if len(r)>7 else 0
    return [(xo,y,zo+Dp+kf),(xo-W+c,y,zo+Dp),(xo-W,y,zo+Dp-c),(xo-W,y,zo-Dp+c),(xo-W+c,y,zo-Dp),(xo,y,zo-Dp-kb),(xo+W-c,y,zo-Dp),(xo+W,y,zo-Dp+c),(xo+W,y,zo+Dp-c),(xo+W-c,y,zo+Dp)]
def loft(R,M=None,zaxis=False):
    # the game's lofG (rings of 10 points joined in order, capped); zaxis: lofZ (rings along z: [z, width, height, ...])
    bm=bmesh.new(); rings=[]
    for r in R:
        if zaxis:
            pts=[(x,z,-y) for x,y,z in ringpts([-r[0]]+list(r[1:]))]
        else: pts=ringpts(r)
        if M is not None: pts=[tuple(M@Vector(p)) for p in pts]
        rings.append([bm.verts.new(G(*p)) for p in pts])
    for a,b in zip(rings,rings[1:]):
        for k in range(10):
            k1=(k+1)%10; bm.faces.new((a[k],a[k1],b[k1],b[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    bmesh.ops.triangulate(bm,faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return link('loft',bm)
def dup(o):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c); return c
def groove_y(o,y,w,d,ctr=(0,0)):
    # a panel line running round a part at height y: the slab y +- w/2 minus the part shrunk inward by d
    vs=[v.co for v in o.data.vertices]; xs_=[v.x for v in vs]; zs_=[-v.y for v in vs]
    wx=max(xs_)-min(xs_); wz=max(zs_)-min(zs_); cx,cz=ctr
    sl=box(cx-2,cx+2,y-w/2,y+w/2,cz-2,cz+2); inn=dup(o)
    for v in inn.data.vertices:
        gx,gy,gz=v.co.x,v.co.z,-v.co.y
        v.co=G(cx+(gx-cx)*(1-2*d/wx),gy,cz+(gz-cz)*(1-2*d/wz))
    boolean(sl,inn); boolean(o,sl)
def octx(r,x0,x1,cy,cz,rot=math.pi/8):  # octagonal prism along x
    return [(x,cy+r*math.cos(i*math.pi/4+rot),cz+r*math.sin(i*math.pi/4+rot)) for x in (x0,x1) for i in range(8)]
def octz_(r,z0,z1,cx,cy,rot=math.pi/8):
    return [(cx+r*math.cos(i*math.pi/4+rot),cy+r*math.sin(i*math.pi/4+rot),z) for z in (z0,z1) for i in range(8)]
def octy(r,y0,y1,cx,cz,rz=None,rot=math.pi/8):
    rz=rz or r
    return [(cx+r*math.cos(i*math.pi/4+rot),y,cz+rz*math.sin(i*math.pi/4+rot)) for y in (y0,y1) for i in range(8)]
def hingeX(g,cy,cz,r,L,capx=None):
    # octagonal barrel along x with chamfered ends, stepped caps and a silver pin
    h=L/2; o=hl(octx(r*.9,-h,-h+.015,cy,cz)+octx(r,-h+.015,h-.015,cy,cz)+octx(r*.9,h-.015,h,cy,cz)); finish(o,.003,1); put(g,'dark',o)
    for k in (1,-1):
        c=hl(octx(r*.78,k*h,k*(h+.022),cy,cz)); finish(c,.003,1); put(g,'graphite',c)
        p=hl(octx(r*.36,k*(h+.022),k*(h+.04),cy,cz)); put(g,'silver',p)
def hingeZ(g,cx,cy,r,L):
    h=L/2; o=hl(octz_(r*.9,-h,-h+.015,cx,cy)+octz_(r,-h+.015,h-.015,cx,cy)+octz_(r*.9,h-.015,h,cx,cy)); finish(o,.003,1); put(g,'dark',o)
    for k in (1,-1):
        c=hl(octz_(r*.78,k*h,k*(h+.022),cx,cy)); put(g,'graphite',c)
        p=hl(octz_(r*.36,k*(h+.022),k*(h+.04),cx,cy)); put(g,'silver',p)
def clevis(g,x0,x1,cy,cz,R,yb,zh):
    # faceted clevis plate in the yz plane between x0..x1: an octagon round the pin at (cy, cz), squared off down to yb
    P=[]
    for x in (x0,x1):
        for i in range(8):
            a=i*math.pi/4+math.pi/8
            yy=cy+R*math.cos(a); zz=cz+R*math.sin(a)
            if yy>=cy-1e-6: P.append((x,yy,zz))
        P+=[(x,yb,cz+zh),(x,yb,cz-zh),(x,yb+.03,cz+zh+.0),(x,cy-.02,cz+zh),(x,cy-.02,cz-zh)]
    o=hl(P); finish(o,.004,1); put(g,'graphite',o)
    return o
def piston(g,a,b,r,sleeve='dark',M=None):
    # hex rod (silver) from a to b, a hex sleeve over the top 45%, octagonal end lugs across x
    a=Vector(a); b=Vector(b); d=b-a; L=d.length
    R=Tm(*a)@(Vector((0,1,0)).rotation_difference(d.normalized()).to_matrix().to_4x4())
    if M is not None: R=M@R
    hexr=lambda rr,y0,y1,rot=0:[(rr*math.cos(i*math.pi/3+rot),y,rr*math.sin(i*math.pi/3+rot)) for y in (y0,y1) for i in range(6)]
    put(g,'silver',hl(hexr(r,0,L),R))
    s=hl(hexr(r*1.8,L*.5,L*.97,math.pi/6),R); finish(s,.003,1); put(g,sleeve,s)
    for y in (0,L):
        e=hl([(x,y+r*1.5*math.cos(i*math.pi/4+math.pi/8),r*1.5*math.sin(i*math.pi/4+math.pi/8)) for x in (-r*1.6,r*1.6) for i in range(8)],R); put(g,'graphite',e)
def vent_pocket(g,host,face_x,sgn,y0,y1,z0,z1,n,depth=.035):
    # a vent cut into the side of host (face at x = face_x, outward sign sgn): pocket, dark floor, angled silver louvres
    xo=face_x+sgn*.1; xi=face_x-sgn*depth
    boolean(host,box(min(xo,xi),max(xo,xi),y0,y1,z0,z1))
    fl=box(min(xi,xi+sgn*.006),max(xi,xi+sgn*.006),y0,y1,z0,z1); put(g,'dark',fl)
    h=(y1-y0)/n
    for i in range(n):
        yc=y0+h*(i+.5)
        sl=hl([(xi+sgn*.004,yc-h*.32,z0+.008),(xi+sgn*.004,yc-h*.32,z1-.008),(xi+sgn*.004,yc-h*.1,z0+.008),(xi+sgn*.004,yc-h*.1,z1-.008),
               (face_x-sgn*.004,yc+h*.08,z0+.008),(face_x-sgn*.004,yc+h*.08,z1-.008),(face_x-sgn*.004,yc+h*.3,z0+.008),(face_x-sgn*.004,yc+h*.3,z1-.008)])
        put(g,'silver',sl)
def recess(host,x0,x1,y0,y1,z0,z1,c=.008): boolean(host,cbox(x0,x1,y0,y1,z0,z1,c))
def trim_ring(g,y0,y1,W,Dp,w,c=.03,zo=0):
    # flat ring (silver) round a part: octagon-cornered outline W x Dp minus the same inset by w
    o=hl([(x,y,z) for y in (y0,y1) for x,z in ((W/2-c,Dp/2),(W/2,Dp/2-c),(W/2,-Dp/2+c),(W/2-c,-Dp/2),(-W/2+c,-Dp/2),(-W/2,-Dp/2+c),(-W/2,Dp/2-c),(-W/2+c,Dp/2))],Tm(0,0,zo))
    i=hl([(x,y,z) for y in (y0-.01,y1+.01) for x,z in ((W/2-w-c,Dp/2-w),(W/2-w,Dp/2-w-c),(W/2-w,-Dp/2+w+c),(W/2-w-c,-Dp/2+w),(-W/2+w+c,-Dp/2+w),(-W/2+w,-Dp/2+w+c),(-W/2+w,Dp/2-w-c),(-W/2+w+c,Dp/2-w))],Tm(0,0,zo))
    boolean(o,i); finish(o,.002,1); put(g,'silver',o)
def strip(pts,w):  # strip polygon of width w along a 2D polyline (mitred offsets both sides)
    import math as m
    L=[];R=[]
    for i,(x,y) in enumerate(pts):
        d=[]
        if i>0: d.append((x-pts[i-1][0],y-pts[i-1][1]))
        if i<len(pts)-1: d.append((pts[i+1][0]-x,pts[i+1][1]-y))
        ns=[(-b/m.hypot(a,b),a/m.hypot(a,b)) for a,b in d]
        nx=sum(n[0] for n in ns);ny=sum(n[1] for n in ns);l=m.hypot(nx,ny);nx/=l;ny/=l
        c=max(.3,sum(n[0]*nx+n[1]*ny for n in ns)/len(ns)); h=w/2/c
        L.append((x+nx*h,y+ny*h));R.append((x-nx*h,y-ny*h))
    return L+R[::-1]
