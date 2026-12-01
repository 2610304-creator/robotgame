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


def box_mesh(w, h, d, bev=None):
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
        plates(bm, dims)
        width = clamp(mn * .36, .012, .16)
        if bev:
            width = max(width, bev)
        width = min(width, mn * .47)
        segs = 3 if mn > .18 else 2
        edges = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(50)]
        bmesh.ops.bevel(bm, geom=edges, offset=width, segments=segs, affect="EDGES", profile=.5, clamp_overlap=True)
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


idx, chunks, off = {}, [], 0
stats = {'b': 0, 'r': 0, 'c': 0, 'skip': 0, 'tris': 0}
for key, p in keys:
    t = p[0]
    if t == 'b':
        w, h, d = p[1:4]
        if max(w, h, d) < .12:
            stats['skip'] += 1; continue
        bm = box_mesh(w, h, d)
    elif t == 'r':
        w, h, d, b = p[1:5]
        bm = box_mesh(w, h, d, bev=b)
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
