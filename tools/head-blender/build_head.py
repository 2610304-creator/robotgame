import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'head.py')).read())
# Metal Cardbot style hero head: red helmet with a centre plate pointing down onto the brow, gold side blades, gold V brow,
# glowing slit eyes in a dark recess (no pupils), grey V mask framed by a red V jaw guard, big round ear discs.
HC=[ # y, half-width, front z, back z (distance behind), exponent
 (.08,.16,.06,.22,2.8),(.2,.2,.1,.27,3.0),(.3,.215,.17,.29,3.2),(.38,.222,.22,.298,3.4),(.46,.218,.235,.294,3.2),
 (.53,.2,.215,.28,3.0),(.585,.17,.17,.25,2.8),(.62,.12,.11,.2,2.5),(.64,.06,.05,.12,2.2),(.648,.01,.01,.02,2.0)]
Y0,Y1=.08,.648
def offl(nm,h,nr=22,nu=60,ext=.0):
    # the helmet loft pushed out (h>0) or in (h<0) along its normals: a true offset surface
    o=loft(nm,HC,Y0-ext,Y1,nr=nr,nu=nu)
    if h:
        m=o.modifiers.new('d','DISPLACE'); m.direction='NORMAL'; m.strength=h; m.mid_level=0
        C.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def shell(h,inset=.01,nm='sh'):
    s=offl(nm,h); boolean(s,offl(nm+'i',-inset,22,60,.04)); return s
def raised(cutter,h):  # the part of a prism that lies on the helmet skin, raised h above it
    s=shell(h); boolean(s,cutter,'INTERSECT'); return s
# ---- helmet shell ----
helm=loft('helmet',HC,Y0,Y1,nr=26,nu=72)
# solid helmet: the dark core in front of it shows as the eye recess; no hidden inner skin
# front opening: everything in front of the ears below the brow line goes (brow, eyes, mask, jaw guard sit there)
boolean(helm,prism('c1',[(-.4,-.2),(.4,-.2),(.4,.41),(.2,.43),(.1,.42),(0,.4),(-.1,.42),(-.2,.43),(-.4,.41)],'z',-.02,.6))
# centre plate: raised band over the crown, coming down the forehead to a point on the brow
cpc=prism('cp',[(0,.352),(.07,.425),(.07,.9),(-.07,.9),(-.07,.425)],'z',-.34,.6)
bm=bmesh.new(); tp=[(.07,.6),(.07,-.06),(.035,-.2),(0,-.27),(-.035,-.2),(-.07,-.06),(-.07,.6)]
b0=[bm.verts.new(G(x,-.2,z)) for x,z in tp]; b1=[bm.verts.new(G(x,1.,z)) for x,z in tp]; bm.faces.new(b0); bm.faces.new(b1)
for i in range(len(tp)):
    j=(i+1)%len(tp); bm.faces.new((b0[i],b0[j],b1[j],b1[i]))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); boolean(cpc,link('tp',bm),'INTERSECT')
cp=raised(cpc,.016)
boolean(helm,cp,'UNION')
cpf=hull('cpf',[(0,.352,.262),(.07,.425,.252),(.07,.47,.255),(0,.47,.27),(0,.4,.25),(.06,.44,.2),(0,.36,.21)])
boolean(helm,cpf,'UNION')
# panel groove around the centre plate
# ---- red jaw guard: V frame around the mask, wrapping back to the ears ----
JG=[(0,-.005,.195),(.07,.03,.175),(.15,.12,.12),(.205,.22,.065),(.222,.33,.02),(.218,.41,-.02),(.19,.2,-.05),(.17,.1,-.12),(.13,.07,-.1),(0,.0,.05),(.12,.06,.04),(.2,.4,-.05),(.2,.42,.04),(.212,.38,.08)]
jaw=hull('jaw',JG)
boolean(jaw,prism('jm',[(0,.045),(.072,.082),(.142,.168),(.18,.27),(.2,.33),(.2,.6),(-.2,.6),(-.2,.33),(-.18,.27),(-.142,.168),(-.072,.082)],'z',-.02,.5))
boolean(jaw,hull('ji',[(0,.1,.1),(.14,.2,.0),(.16,.4,-.05),(.12,.12,-.08),(0,.4,.0)]))
boolean(helm,jaw,'UNION')
# ---- ears: big round discs with a raised outer ring and a recessed centre ----
def cyl(name,r,x0,x1,y,z,n=32):
    bm=bmesh.new()
    a=[bm.verts.new(G(x0,y+r*math.sin(2*math.pi*i/n),z+r*math.cos(2*math.pi*i/n))) for i in range(n)]
    b=[bm.verts.new(G(x1,y+r*math.sin(2*math.pi*i/n),z+r*math.cos(2*math.pi*i/n))) for i in range(n)]
    bm.faces.new(a);bm.faces.new(b)
    for i in range(n):
        j=(i+1)%n;bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return link(name,bm)
EY,EZ=.31,-.07
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    e=cyl('ear',.112,*xs(.17,.262),EY,EZ); boolean(e,cyl('eg',.085,*xs(.25,.3),EY,EZ))   # recess the centre
    boolean(e,cyl('eg2',.1,*xs(.255,.3),EY,EZ)); boolean(e,cyl('eg3',.092,*xs(.17,.3),EY,EZ),'UNION') if False else None
    boolean(helm,e,'UNION')
finish(helm,.004,1,30)
# ---- gold: side blades along the crown, V brow, ear centres ----
gold=None
for k in (1,-1):
    pts=[(.082,.29),(.155,.255),(.175,.12),(.16,-.02),(.125,-.12),(.09,-.06),(.085,.05)]
    pts=[(k*x,z) for x,z in pts]
    if k<0: pts.reverse()
    # top-view outline -> prism along y
    bm=bmesh.new(); b=[bm.verts.new(G(x,.39,z)) for x,z in pts]; t=[bm.verts.new(G(x,.9,z)) for x,z in pts]
    bm.faces.new(b);bm.faces.new(t)
    for i in range(len(pts)):
        j=(i+1)%len(pts);bm.faces.new((b[i],b[j],t[j],t[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pr=link('gp',bm)
    g=raised(pr,.018)
    if gold is None: gold=g
    else: boolean(gold,g,'UNION')
brow=prism('brow',[(-.205,.448),(-.1,.405),(0,.375),(.1,.405),(.205,.448),(.2,.398),(.1,.352),(0,.318),(-.1,.352),(-.2,.398)],'z',.06,.3)
boolean(brow,offl('bf',.022),'INTERSECT')
boolean(gold,brow,'UNION')
for k in (1,-1):
    xs=lambda a,b:(min(k*a,k*b),max(k*a,k*b))
    ec=cyl('ec',.086,*xs(.2,.252),EY,EZ)
    for i in range(7):  # slanted vent slots
        a=i/7*2*math.pi
        s=prism('sl',[(-.004,-.03),(.004,-.03),(.004,.03),(-.004,.03)],'x',*xs(.245,.27))
        s.rotation_euler=(a,0,0); s.location=G(0,EY+.05*math.sin(a),EZ+.05*math.cos(a)); C.view_layer.update()
        bpy.context.view_layer.objects.active=s; bpy.ops.object.select_all(action='DESELECT'); s.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=False)
        boolean(ec,s)
    boolean(gold,ec,'UNION')
gold.name='gold'
finish(gold,.003,1,30)
# ---- mask: grey V faceplate with a centre keel and two vertical panel lines ----
MK=[(0,.3,.215),(.06,.305,.205),(.172,.318,.13),(.18,.27,.12),(.145,.17,.12),(.075,.085,.15),(0,.045,.175),
    (0,.2,.232),(0,.12,.205),(.05,.25,.215),(.04,.12,.19),(.17,.31,.0),(.13,.15,.0),(.06,.07,.02),(0,.04,.05)]
mask=hull('mask',MK)
def fgroove(o,slab,sc=.96):
    c=o.copy(); c.data=o.data.copy(); S.collection.objects.link(c)
    cen=sum((v.co for v in c.data.vertices),Vector())/len(c.data.vertices)
    for v in c.data.vertices: v.co=cen+(v.co-cen)*sc
    boolean(slab,c,'DIFFERENCE'); boolean(o,slab)
for k in (1,-1):
    fgroove(mask,prism('mg',[(k*.024-.0028,.3),(k*.024+.0028,.3),(k*.02+.0028,.06),(k*.02-.0028,.06)],'z',-.5,.5))
finish(mask,.003,2,30)
# ---- eyes: angled glowing slits (no pupils) with a short outer stroke ----
eyes=None
for k in (1,-1):
    for poly in ([(.038,.308),(.14,.338),(.168,.362),(.158,.338),(.118,.312),(.05,.296)],[(.168,.372),(.18,.392),(.188,.388),(.176,.366)]):
        pts=[(k*x,y) for x,y in poly]
        if k<0: pts.reverse()
        e=prism('ey',pts,'z',.15,.212)
        if eyes is None: eyes=e
        else: boolean(eyes,e,'UNION')
eyes.name='eyes'
# ---- core: dark head block behind everything (shows as the eye recess) ----
core=hull('core',[(.16,.05,.0),(.16,.05,-.2),(.17,.45,.16),(.17,.45,-.24),(0,.55,-.1),(0,.03,-.05),(.1,.42,.17),(0,.32,.17),(.12,.28,.16)])
finish(core,.008,2,30)
PARTS={'helmet':'car','gold':'gold','mask':'silver','eyes':'eye','core':'dark'}
