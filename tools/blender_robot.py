"""Remodel the robot's box / rounded-box / cylinder parts in Blender (bpy 5.3) and write them as a compact JS table.

usage:  python tools/blender_robot.py rbkeys.json src/07z-robot-blender-meshes.js
  rbkeys.json: [[key, ['b',w,h,d] | ['r',w,h,d,bevel] | ['c',r,h,segments]], ...]  (collected from the game's RBK map)

Every part keeps its exact size (so the rig, transform keys, collisions and damage code stay valid); Blender adds
what the procedural boxes lacked:
  * rounded multi-segment bevels (convex profile) instead of hard 90-degree edges or single chamfers
  * a raised armour plate on every large face (inset + lift), the panel seam around it
  * cylinders: rounded cap edges, more segments on the bigger ones
Coordinates are written exactly as three.js uses them (box: x=w, y=h, z=d centred; cylinder along y).
"""
import sys, json, base64, struct, math
import bpy, bmesh

src, out = sys.argv[-2], sys.argv[-1]
keys = json.load(open(src))
Q = 12000.0  # int16 quantisation: 1/12000 m, range +-2.73 m


def clamp(v, a, b):
    return a if v < a else b if v > b else v


def plates(bm, dims, min_face=0.5):
    """raised armour plate on large faces: inset the face, lift the inner part a little"""
    faces = [f for f in bm.faces if len(f.verts) == 4]
    big = []
    for f in faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        if abs(n[ax]) < .99:
            continue
        ext = [dims[i] for i in range(3) if i != ax]
        if min(ext) >= min_face:
            big.append((f, min(ext)))
    for f, e in big:
        if not f.is_valid:
            continue
        th = clamp(e * .1, .02, .09)
        r = bmesh.ops.inset_individual(bm, faces=[f], thickness=th, depth=0)
        lift = clamp(e * .018, .006, .02)
        for v in f.verts:
            v.co += f.normal * lift
        # a thin seam: inset the lifted plate once more and push it back a hair
        r2 = bmesh.ops.inset_individual(bm, faces=[f], thickness=clamp(e * .02, .006, .02), depth=0)
        for v in f.verts:
            v.co -= f.normal * lift * .35


def bulge(bm, dims):
    """curve big faces outward like pressed body panels: subdivide, then push the middle of each face out"""
    hx, hy, hz = dims[0] / 2, dims[1] / 2, dims[2] / 2
    H = (hx, hy, hz)
    for v in bm.verts:
        co = v.co
        ax = max(range(3), key=lambda i: abs(co[i]) / H[i])
        o = [i for i in range(3) if i != ax]
        u, w = co[o[0]] / H[o[0]], co[o[1]] / H[o[1]]
        ext = min(2 * H[o[0]], 2 * H[o[1]])
        amt = clamp(ext * .045, 0, .05) * max(0.0, 1 - u * u) * max(0.0, 1 - w * w)
        if amt > 0:
            co[ax] += amt if co[ax] > 0 else -amt


def ribs(bm, dims):
    """machined ribs on the biggest face pair of mechanical parts: thin raised strips (added after the bevel, so they
    stay sharp and cheap: 12 triangles each)"""
    order = sorted(range(3), key=lambda i: dims[i])
    thin, mid, long_ = order
    if dims[mid] < .4 or dims[long_] < .6:
        return
    n = max(3, min(6, int(dims[long_] / .14)))
    step = dims[long_] / (n + 1)
    h = clamp(dims[thin] * .06, .006, .018)
    wid = step * .42
    span = dims[mid] - 2 * clamp(min(dims) * .22, .01, .16) - .04
    for sg in (-1, 1):
        for k in range(1, n + 1):
            g = bmesh.ops.create_cube(bm, size=1)
            for v in g['verts']:
                c = [0, 0, 0]
                c[long_] = -dims[long_] / 2 + k * step + v.co[long_] * wid
                c[mid] = v.co[mid] * span
                c[thin] = sg * (dims[thin] / 2 + h / 2) + v.co[thin] * h
                v.co = c


def box_mesh(w, h, d, bev=None, mech=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w; v.co.y *= h; v.co.z *= d
    dims = (w, h, d)
    mn, mx = min(dims), max(dims)
    if mx >= .12:
        if mx >= .8:  # enough faces to curve the big panels
            cuts = 2 if mx >= 1.6 else 1
            bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
            bulge(bm, dims)
        if not mech:
            plates(bm, dims)
        width = clamp(mn * (.22 if mech else .36), .01, .16)
        if bev:
            width = max(width, bev)
        width = min(width, mn * .47)
        segs = 2
        edges = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(50)]
        bmesh.ops.bevel(bm, geom=edges, offset=width, segments=segs, affect="EDGES", profile=.5, clamp_overlap=True)
        if mech:
            ribs(bm, dims)
    return bm


def cyl_mesh(r, h, n):
    bm = bmesh.new()
    seg = n
    if r >= .1:
        seg = max(n, 20)
    elif r >= .05:
        seg = max(n, 14)
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h)
    # blender cone runs along z; three.js cylinders run along y
    for v in bm.verts:
        x, y, z = v.co
        v.co = (x, z, -y)
    if r >= .03 and h >= .02:
        width = clamp(min(r, h) * .3, .004, .08)
        caps = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(60)]
        bmesh.ops.bevel(bm, geom=caps, offset=width, segments=2, affect="EDGES", profile=.6, clamp_overlap=True)
    return bm




# ---------- internals kit (unit sized; the game scales / aims them on the bones) ----------
def kit_gear():
    bm = bmesh.new(); T = 12
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=T * 2, radius1=1, radius2=1, depth=.3)
    side = [f for f in bm.faces if abs(f.normal.z) < .1]
    side.sort(key=lambda f: math.atan2(f.calc_center_median().y, f.calc_center_median().x))
    teeth = side[::2]
    r = bmesh.ops.extrude_discrete_faces(bm, faces=teeth)
    for f in r['faces']:
        c = f.calc_center_median(); n = c.copy(); n.z = 0; n.normalize()
        for v in f.verts:
            v.co += n * .2
            v.co.x -= n.x * 0; v.co.y -= n.y * 0
        bmesh.ops.scale(bm, vec=(.72, .72, 1), space=__import__('mathutils').Matrix.Translation(-c), verts=f.verts)
    caps = [f for f in bm.faces if abs(f.normal.z) > .9 and len(f.verts) > 8]
    for f in caps:
        a = bmesh.ops.inset_region(bm, faces=[f], thickness=.22, depth=-.07)
        c = bmesh.ops.inset_region(bm, faces=[f], thickness=.38, depth=.12)
    for v in bm.verts:
        x, y, z = v.co; v.co = (x, z, -y)
    return bm

def kit_spring():
    bm = bmesh.new(); turns, segc, segt, rt = 5, 10, 5, .085
    rings = []
    N = turns * segc
    for i in range(N + 1):
        t = i / N; a = t * turns * 2 * math.pi; y = -.5 + t
        cx, cz = math.cos(a), math.sin(a)
        tx, tz = -math.sin(a), math.cos(a)
        ring = []
        for j in range(segt):
            b = j / segt * 2 * math.pi
            # tube cross-section in the plane spanned by radial (cx,0,cz) and up (0,1,0)
            ox = math.cos(b) * rt; oy = math.sin(b) * rt
            ring.append(bm.verts.new((cx * (1 + ox), y + oy, cz * (1 + ox))))
        rings.append(ring)
    for i in range(N):
        for j in range(segt):
            a, b = rings[i][j], rings[i][(j + 1) % segt]
            c, d = rings[i + 1][(j + 1) % segt], rings[i + 1][j]
            bm.faces.new((a, b, c, d))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    # end plates
    for y in (-.5, .5):
        g = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=1.15, radius2=1.15, depth=.06)
        for v in g['verts']:
            x, yy, z = v.co; v.co = (x, z + y, -yy)
    return bm

def kit_cyl(bm, r, y0, y1, seg=16, bev=0):
    g = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=y1 - y0)
    for v in g['verts']:
        x, y, z = v.co; v.co = (x, z + (y0 + y1) / 2, -y)
    return g

def kit_piston():
    bm = bmesh.new()
    kit_cyl(bm, 1, -.5, .02, 16); kit_cyl(bm, 1.18, -.08, .02, 16); kit_cyl(bm, 1.12, -.5, -.42, 16)
    kit_cyl(bm, .52, .02, .5, 12); kit_cyl(bm, .8, .44, .5, 12)
    return bm

def kit_hose():
    bm = bmesh.new(); n = 9
    for k in range(n):
        y0 = -.5 + k / n; kit_cyl(bm, 1, y0, y0 + .5 / n, 10); kit_cyl(bm, .8, y0 + .5 / n, y0 + 1 / n, 10)
    return bm

def kit_vert():
    bm = bmesh.new(); kit_cyl(bm, 1, -.18, .18, 16); kit_cyl(bm, .55, -.32, .32, 12)
    for k in range(4):
        a = k / 4 * 2 * math.pi + math.pi / 4
        g = bmesh.ops.create_cube(bm, size=1)
        for v in g['verts']:
            x, y, z = v.co; x *= .5; y *= .16; z *= .26; x += 1.15
            ca, sa = math.cos(a), math.sin(a); v.co = (x * ca - z * sa, y, x * sa + z * ca)
    return bm

def kit_servo():
    bm = bmesh.new(); kit_cyl(bm, 1, -.7, .7, 16)
    for k in range(5):
        y = -.55 + k * .26; kit_cyl(bm, 1.18, y, y + .1, 16)
    g = bmesh.ops.create_cube(bm, size=1)
    for v in g['verts']:
        x, y, z = v.co; v.co = (x * 1.6, y * 1.5, z * 1.1 - 1.2)
    kit_cyl(bm, .35, .7, 1.1, 10)
    return bm

def kit_cable():
    bm = bmesh.new()
    for k in range(3):
        a = k / 3 * 2 * math.pi
        g = kit_cyl(bm, .42, -.5, .5, 8)
        for v in g['verts']:
            v.co.x += math.cos(a) * .5; v.co.z += math.sin(a) * .5
    return bm

KIT = {'kgear': kit_gear, 'kspring': kit_spring, 'kpiston': kit_piston, 'khose': kit_hose, 'kvert': kit_vert, 'kservo': kit_servo, 'kcable': kit_cable}

idx, chunks, off = {}, [], 0
stats = {'b': 0, 'r': 0, 'c': 0, 'k': 0, 'skip': 0, 'tris': 0}
for ent in list(keys) + [[k, ['k']] for k in KIT]:
    key, p = ent[0], ent[1]
    mech = (ent[2] if len(ent) > 2 else 2) == 2
    t = p[0]
    if t == 'k':
        bm = KIT[key]()
    elif t == 'b':
        w, h, d = p[1:4]
        if max(w, h, d) < .12:
            stats['skip'] += 1; continue
        bm = box_mesh(w, h, d, mech=mech)
    elif t == 'r':
        w, h, d, b = p[1:5]
        bm = box_mesh(w, h, d, bev=b, mech=mech)
    else:
        r, h, n = p[1:4]
        if r < .03:
            stats['skip'] += 1; continue
        bm = cyl_mesh(r, h, int(n))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    V = [v.co for v in bm.verts]
    I = [v.index for f in bm.faces for v in f.verts]
    bm.free()
    if len(V) > 65535:
        stats['skip'] += 1; continue
    pos = b''.join(struct.pack('<3h', *(int(round(clamp(c * Q, -32767, 32767))) for c in co)) for co in V)
    ind = struct.pack('<%dH' % len(I), *I)
    vo = off; chunks.append(pos); off += len(pos)
    if off % 4:
        pad = 4 - off % 4; chunks.append(b'\0' * pad); off += pad
    io = off; chunks.append(ind); off += len(ind)
    if off % 4:
        pad = 4 - off % 4; chunks.append(b'\0' * pad); off += pad
    idx[key] = [vo, len(V), io, len(I)]
    stats[t] += 1; stats['tris'] += len(I) // 3

data = base64.b64encode(b''.join(chunks)).decode()
js = open(out).read()
head = js.split('const BLEND_MESH=')[0]
tail = js.split('\n', js.split('const BLEND_MESH=')[0].count('\n') + 1)[-1]
line = 'const BLEND_MESH={q:%d,idx:%s,data:"%s"};// %s\n' % (Q, json.dumps(idx, separators=(',', ':')), data, json.dumps(stats))
open(out, 'w').write(head + line + tail)
print(json.dumps(stats), 'bytes', off, 'b64', len(data))
