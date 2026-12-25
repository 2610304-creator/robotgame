# What is left where a limb was torn off (V378): 'body' sits on the robot's side of the joint, 'limb' on the end of the arm or leg that flew off,
# 'gear', 'rod', 'claw' are the small machine parts that fly about.   python stump.py <dest.js> [picture.png]
# Built along +Z (out of the body); in the file y is up: base plate at y = 0, about .45 across. Every vertex carries: metal it is made of, shade
# (rays into the hemisphere), heat (1 = the edge that was just torn).
import bpy, bmesh, sys, json, base64, zlib, math, random, numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
DARK, STEEL, CHROME, RUBBER, COPPER, TORN, PAINT, RED, HOLE = range(9)
TAU = 2 * math.pi


class B:
    def __init__(s, seed):
        s.bm = bmesh.new(); s.m = s.bm.faces.layers.int.new('m'); s.h = s.bm.verts.layers.float.new('h'); s.r = random.Random(seed); s.sd = seed

    def v(s, p, h=0.):
        a = s.bm.verts.new(p); a[s.h] = h; return a

    def f(s, vs, m):
        try: q = s.bm.faces.new(vs); q[s.m] = m; return q
        except ValueError: return None

    def lathe(s, prof, n, m, jag=None, heat=None, a0=0, a1=TAU, close=True, ox=0, oy=0):
        """profile (r, z) turned round the axis; jag(i, k) moves a point up or down, heat(k) for each point of the profile"""
        full = a1 - a0 > TAU - 1e-4; N = n if full else n + 1; R = []
        for i in range(N):
            a = a0 + (a1 - a0) * i / n; R.append([s.v((ox + math.cos(a) * r, oy + math.sin(a) * r, z + (jag(i, k) if jag else 0)), heat[k] if heat else 0) for k, (r, z) in enumerate(prof)])
        for i in range(n if full else n):
            A, C = R[i], R[(i + 1) % N]
            for k in range(len(prof) - (0 if close else 1)): q = (k + 1) % len(prof); s.f((A[k], C[k], C[q], A[q]), m)
        if not full and close: s.f(R[0][::1], m); s.f(R[-1][::-1], m)
        return R

    def tube(s, pts, rad, m, n=6, h0=0., h1=0., cap=True, tip=None):
        """tube along a smooth curve through the points; rad a number or one for each point"""
        P = [Vector(p) for p in pts]; T = []
        for i in range(len(P)): T.append((P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized())
        u = T[0].orthogonal().normalized(); R = []
        for i, (p, t) in enumerate(zip(P, T)):
            u = (u - t * u.dot(t)).normalized(); w = t.cross(u); r = rad[i] if isinstance(rad, (list, tuple)) else rad; k = i / (len(P) - 1)
            R.append([s.v(p + (u * math.cos(a) + w * math.sin(a)) * r, h0 + (h1 - h0) * k) for a in [TAU * j / n for j in range(n)]])
        for A, C in zip(R, R[1:]):
            for j in range(n): s.f((A[j], A[(j + 1) % n], C[(j + 1) % n], C[j]), m)
        if cap: s.f(R[-1], tip if tip is not None else m)
        return P[-1], T[-1]

    def box(s, M, x, y, z, m, bev=.0, heat=0.):
        """box of full size x y z standing on the origin of M (z up), edges cut off by bev"""
        X, Y = x / 2, y / 2; b = min(bev, X * .8, Y * .8); L = [(X - b, -Y), (X, -Y + b), (X, Y - b), (X - b, Y), (-X + b, Y), (-X, Y - b), (-X, -Y + b), (-X + b, -Y)] if b else [(X, -Y), (X, Y), (-X, Y), (-X, -Y)]
        A = [s.v(M @ Vector((q[0], q[1], 0)), 0) for q in L]; C = [s.v(M @ Vector((q[0], q[1], z)), heat) for q in L]; n = len(L)
        for i in range(n): s.f((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i]), m)
        s.f(C, m); s.f(A[::-1], m)

    def petal(s, a, r, z, w, L, bend, twist, m, th=.017, crease=0., hot=1.):
        """a piece of the armour wall that is still hanging on: straight for a while, then folded over on a line (+ outwards), broken off along straight lines"""
        R = s.r; e = Matrix.Rotation(a, 4, 'Z'); nu = 3; ts = (0, R.uniform(.34, .5), R.uniform(.72, .86), 1); G = []; sl = R.choice((-1, 1)) * R.uniform(.15, .55); notch = R.randrange(1, 3)
        for t in ts:
            row = []
            for i in range(nu + 1):
                u = i / nu * 2 - 1; tt = t * (1 + sl * u * (t > .5) * .55 + ((-.22 if i == notch else .12) if t == 1 else 0)); k = ts[1]; q = max(0, tt - k); l1 = L * min(tt, k); l2 = L * q
                b = bend * (.12 if t <= k else 1); W = w * (1 - .16 * max(0, t - k)); tw = twist * max(0, t - k)
                x = r - (1 - math.cos(u * w / r)) * r * .6 + l1 * math.sin(bend * .12) + l2 * math.sin(bend) + u * W * math.sin(tw) + crease * (abs(u) - .5) * (t > 0); up = l1 * math.cos(bend * .12) + l2 * math.cos(bend)
                row.append((Vector((x, u * W * math.cos(tw), z + up)), Vector((math.cos(b), 0, -math.sin(b))), t))
            G.append(row)
        H = lambda t: hot * (0 if t < .6 else .16 if t < 1 else 1.); F = [[s.v(e @ (p + n * th / 2), H(t)) for p, n, t in q] for q in G]; K = [[s.v(e @ (p - n * th / 2), H(t)) for p, n, t in q] for q in G]; nv = len(ts) - 1
        for j in range(nv):
            for i in range(nu): s.f((F[j][i], F[j][i + 1], F[j + 1][i + 1], F[j + 1][i]), m); s.f((K[j][i], K[j + 1][i], K[j + 1][i + 1], K[j][i + 1]), DARK)
            s.f((F[j][0], F[j + 1][0], K[j + 1][0], K[j][0]), TORN); s.f((F[j][nu], K[j][nu], K[j + 1][nu], F[j + 1][nu]), TORN)
        for i in range(nu): s.f((F[nv][i], F[nv][i + 1], K[nv][i + 1], K[nv][i]), TORN)

    def piston(s, a, r, z, tilt, side, Ls, Lr, rs, rr, bent=0., hollow=False):
        """hydraulic cylinder, torn in two: a sleeve with collars and the bright rod that was in it"""
        e = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r, 0, z)) @ Matrix.Rotation(tilt, 4, 'Y') @ Matrix.Rotation(side, 4, 'X'); q = len(s.bm.verts)
        s.bm.verts.ensure_lookup_table(); R = s.r; j = [R.uniform(-.014, .02) for _ in range(12)]
        s.lathe([(0.001, -.03), (rs * 1.25, -.03), (rs * 1.25, .03), (rs, .042), (rs, Ls * .72), (rs * 1.18, Ls * .74), (rs * 1.18, Ls * .9), (rs * 1.05, Ls), (rr * 1.1, Ls)], 10, DARK, close=False, jag=(lambda i, k: j[i] * (k > 6)) if hollow else None, heat=[0] * 7 + [.55 if hollow else 0] * 2)
        if hollow: s.lathe([(rr * 1.08, Ls), (rr * 1.05, Ls * .45), (.001, Ls * .45)], 10, HOLE, close=False)
        else:
            P = [(0, 0, Ls * .8)]; x = y = 0; z1 = Ls; d = 0
            n = 6
            for i in range(1, n + 1):
                P.append((x, 0, z1)); d = bent * max(0, i - n * .45) / (n * .55); x += math.sin(d) * Lr / n; z1 += math.cos(d) * Lr / n
            p, t = s.tube(P, rr, CHROME, 9, 0, .5, cap=False)
            s.stub_end(p, t, rr, .75)
        s.bm.verts.ensure_lookup_table()
        for v in s.bm.verts[q:]: v.co = e @ v.co

    def stub_end(s, p, t, r, h, n=9, m=TORN):
        """broken end of a bar: a rough slanted face"""
        u = t.orthogonal().normalized(); w = t.cross(u); sl = s.r.uniform(.3, .8); a0 = s.r.uniform(0, TAU); g = lambda a, q: r * q * (sl * math.cos(a - a0) + .5 * noise.noise(Vector((a * 1.7, q * 3, s.sd + p.x * 40))))
        A = [s.v(p + (u * math.cos(TAU * i / n) + w * math.sin(TAU * i / n)) * r, h * .7) for i in range(n)]; C = [s.v(p + (u * math.cos(TAU * i / n) + w * math.sin(TAU * i / n)) * r + t * (g(TAU * i / n, 1) + r * .5), h) for i in range(n)]
        D = [s.v(p + (u * math.cos(TAU * i / n) + w * math.sin(TAU * i / n)) * r * .5 + t * (g(TAU * i / n, .5) + r * .62), h) for i in range(n)]; c = s.v(p + t * r * .5, h)
        for i in range(n):
            k = (i + 1) % n; s.f((A[i], A[k], C[k], C[i]), m); s.f((C[i], C[k], D[k], D[i]), m); s.f((D[i], D[k], c), m)

    def cable(s, a, r, z, L, rad, m, out, frayed=True):
        """a hose or cable that snapped: curves away and ends in its copper strands"""
        R = s.r; e = Matrix.Rotation(a, 4, 'Z'); P = []; n = 6; k1, k2, ph = R.uniform(-.5, .5), R.uniform(-1.4, 1.4), R.uniform(0, 6)
        x, y, zz, d, sd = r, 0, z, 0, 0; st = L / n
        for i in range(n + 1):
            P.append(e @ Vector((x, y, zz))); t = i / n; d = out * t * 1.5 + .25 * math.sin(ph + t * 4); sd = k1 + k2 * t * t; x += math.sin(d) * st; y += math.sin(sd) * st * .8; zz += math.cos(d) * st
        p, t = s.tube(P, rad, m, 5, tip=HOLE)
        s.tube([P[0], P[0] + (P[1] - P[0]) * .55], rad * 1.5, STEEL, 5)
        if frayed:
            for k in range(4):
                q = (t + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * .55).normalized(); w = q.orthogonal() * R.uniform(-.4, .4); l = R.uniform(.022, .05)
                s.tube([p - t * .004, p + q * l * .5, p + (q + w) * l], [rad * .3, rad * .26, rad * .12], COPPER, 3)

    def channel(s, a, r, z, L, tilt, spin, w=.05, d=.028, th=.009, bend=.5):
        """a girder of folded plate (three walls), snapped and bent over"""
        e = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r, 0, z)) @ Matrix.Rotation(tilt, 4, 'Y') @ Matrix.Rotation(spin, 4, 'Z'); R = s.r; n = 4
        sec = [(0, -w / 2), (d, -w / 2), (d, -w / 2 + th), (th, -w / 2 + th), (th, w / 2 - th), (d, w / 2 - th), (d, w / 2), (0, w / 2)]; rows = []
        for j in range(n + 1):
            t = j / n; b = bend * t * t; row = []
            for i, (x, y) in enumerate(sec):
                up = L * t + (R.uniform(-.03, .035) if j == n else 0); row.append(s.v(e @ Vector((x * math.cos(b) + math.sin(b) * L * t * .35, y, up - x * math.sin(b))), max(0, t - .5) * 1.5))
            rows.append(row)
        for A, C in zip(rows, rows[1:]):
            for i in range(8): s.f((A[i], A[(i + 1) % 8], C[(i + 1) % 8], C[i]), STEEL if i in (0, 6, 7) else DARK)
        T = rows[-1]; s.f((T[0], T[1], T[2], T[3]), TORN); s.f((T[0], T[3], T[4], T[7]), TORN); s.f((T[4], T[5], T[6], T[7]), TORN)

    def gear(s, r, z, h, n, a0, a1, th=.03, tooth=.02, m=STEEL):
        k = n * 4; pr = []
        for i in range(k + 1): a = a0 + (a1 - a0) * i / k; pr.append((a, r + th + (tooth if i % 4 in (1, 2) else 0)))
        j = lambda i: (.012 * noise.noise(Vector((i, s.sd, 0))) if i in (0, k) else 0); ht = lambda i: .8 if i in (0, k) and a1 - a0 < TAU - .01 else 0.
        V = [[s.v((math.cos(a) * q, math.sin(a) * q, zz + j(i)), ht(i)) for q, zz in ((r, z), (R, z), (R, z + h), (r, z + h))] for i, (a, R) in enumerate(pr)]
        for A, C in zip(V, V[1:]):
            for q in range(4): s.f((A[q], A[(q + 1) % 4], C[(q + 1) % 4], C[q]), m)
        s.f(V[0][::-1], TORN); s.f(V[-1], TORN)

    def out(s, name, ang=34, rays=48):
        bm = s.bm; bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update(); tree = BVHTree.FromBMesh(bm)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        for q in bpy.context.selected_objects: q.select_set(False)
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang)); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
        mt = [d.value for d in me.attributes['m'].data]; ht = [d.value for d in me.attributes['h'].data]; D = []; g = (1 + 5 ** .5) / 2
        for i in range(rays): zc = 1 - (i + .5) / rays; a = TAU * i / g; D.append(Vector((math.sqrt(1 - zc * zc) * math.cos(a), math.sqrt(1 - zc * zc) * math.sin(a), zc)))
        # the file keeps one entry a vertex (place, shade, heat) and the triangles with their metal; the page makes the normals (stdGeo in 14)
        P = []; I = []; M = []; ids = {}
        nv = [v.normal.copy() for v in me.vertices]
        for t in sorted(me.loop_triangles, key=lambda t: t.index):
            for vi in t.vertices:
                if vi not in ids:
                    ids[vi] = len(P); c = me.vertices[vi].co; n = nv[vi]; q = Vector((0, 0, 1)).rotation_difference(n); hit = 0
                    for d in D:
                        w = q @ d; x = tree.ray_cast(c + n * .004 + w * .002, w, .30)
                        if x[0] is not None: hit += 1 - .6 * x[3] / .30
                    P.append((round(c.x * 4000), round(c.z * 4000), round(-c.y * 4000), round(max(0, 1 - hit / rays * 1.25) * 63) * 4, round(min(1, max(0, ht[vi])) * 31) * 8))
                I.append(ids[vi])
            M.append(mt[t.polygon_index])
        a = np.array(P, np.int32); d = np.diff(a, axis=0, prepend=0); zz = lambda v: np.where(v < 0, -2 * v - 1, 2 * v).astype(np.uint32)
        S = b''.join(bytes((zz(d[:, k]) >> b & 255).astype(np.uint8)) for k in range(3) for b in (0, 8)) + b''.join(bytes((d[:, k] & 255).astype(np.uint8)) for k in (3, 4))
        hi = -1; J = []                          # an index: how far it is behind the newest vertex so far
        for v in I: J.append(hi + 1 - v if v <= hi else 0); hi = max(hi, v)
        J = np.array(J, np.uint32); S += bytes((J & 255).astype(np.uint8)) + bytes((J >> 8).astype(np.uint8)) + bytes(M)
        c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(S) + c.flush()
        print(name, len(P), 'verts', len(M), 'tris', len(S), 'bytes', len(z), 'packed', (a[:, :3].min(0) / 4000).round(2), (a[:, :3].max(0) / 4000).round(2)); return dict(n=len(P), t=len(M), z=base64.b64encode(z).decode()), o


def ragged(s, amp, n, k0):
    j = [s.r.uniform(-1, 1) for _ in range(n + 1)]; j = [(j[i] * .6 + (.9 if i % 3 == 0 else -.4) * s.r.uniform(.3, 1)) for i in range(n + 1)]; j[n] = j[0]
    return lambda i, k: amp * j[i % n] if k in k0 else 0


def body():
    s = B(11); R = s.r
    s.lathe([(.150, 0), (.212, 0), (.226, .014), (.226, .058), (.208, .074), (.205, .098), (.158, .098)], 28, DARK, close=False)          # mount ring
    for i in range(9): s.box(Matrix.Rotation(TAU * i / 9 + .1, 4, 'Z') @ Matrix.Translation((.222, 0, .036)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), .040, .062, .020, STEEL, .008)
    n = 26; s.lathe([(.134, .10), (.158, .10), (.158, .155), (.151, .165), (.151, .205), (.158, .215), (.158, .25), (.142, .25), (.134, .19)], n, STEEL, jag=ragged(s, .022, n, (6, 7)), heat=[0, 0, 0, 0, .05, .3, 1, 1, .1])   # torn sleeve
    s.lathe([(.136, .188), (.10, .192), (.074, .192)], 20, HOLE, close=False)
    s.lathe([(.078, .19), (.078, .225), (.066, .235), (.066, .30)], 12, STEEL, close=False, heat=[0, 0, .1, .5]); s.stub_end(Vector((0, 0, .30)), Vector((.12, .05, 1)).normalized(), .066, .8, 12)     # the shaft, broken off
    s.gear(.160, .112, .034, 15, .5, 4.6, .022, .016)
    for a, L, b, w in ((.2, .22, .75, .075), (1.15, .15, .3, .085), (2.05, .25, .95, .07), (2.95, .13, -.35, .08), (3.8, .23, .6, .085), (4.85, .16, .85, .075), (5.6, .11, .2, .07)): s.petal(a, .200, .084, w, L, b, R.uniform(-.35, .35), PAINT if L > .14 else DARK, crease=R.uniform(-.012, .03))
    s.piston(.70, .172, .10, .16, .10, .15, .17, .031, .018, .8); s.piston(2.5, .170, .10, .24, -.2, .12, .10, .029, .017, 0, True); s.piston(4.35, .172, .10, .10, .15, .19, .22, .033, .020, -.3); s.piston(5.3, .172, .10, .3, -.1, .10, .14, .027, .015, .4)
    s.channel(1.1, .165, .10, .27, .34, .1, bend=.9); s.channel(3.95, .170, .10, .20, .18, 3.0, bend=-.5); s.channel(5.9, .168, .1, .16, .45, .3, w=.04)
    for a, r, z, L, q, m, o in ((.0, .10, .19, .20, 0.0098, RUBBER, .8), (.95, .115, .19, .27, 0.0078, RED, .9), (1.8, .10, .19, .17, 0.0113, RUBBER, .5), (2.6, .11, .19, .31, 0.0090, RUBBER, 1.1), (3.3, .105, .19, .15, 0.0078, COPPER, .3), (3.45, .11, .19, .24, 0.0094, RUBBER, .9), (4.4, .10, .19, .21, 0.0082, RED, .6), (5.2, .11, .19, .29, 0.0105, RUBBER, 1.2), (5.75, .10, .19, .14, 0.0078, RUBBER, .4)): s.cable(a, r, z, L, q, m, o)
    return s


def limb():
    s = B(29); R = s.r; n = 28
    s.lathe([(.168, 0), (.214, 0), (.222, .012), (.222, .05), (.205, .064), (.205, .12), (.186, .12), (.168, .05)], n, DARK, jag=ragged(s, .024, n, (5, 6)), heat=[0, 0, 0, 0, .1, 1, 1, .1])       # the ring that held it, torn all round
    s.lathe([(.170, .035), (.10, .04), (.02, .04)], 18, HOLE, close=False)
    # half of the ball joint is still in its cup
    s.lathe([(.125, .03), (.125, .10), (.112, .118), (.098, .118), (.09, .08)], 18, STEEL, close=False, a0=.6, a1=5.2, heat=[0, .1, .6, .7, .2])
    P = [(.094 * math.cos(t), .06 + .094 * math.sin(t)) for t in [-.3 + 1.25 * i / 6 for i in range(7)]]; s.lathe(P, 16, CHROME, close=False, heat=[0, 0, 0, 0, .1, .3, .7]); s.stub_end(Vector((0, 0, P[-1][1])), Vector((-.25, .1, 1)).normalized(), P[-1][0], .8, 16)
    for a, L, b, w in ((.3, .20, .55, .085), (1.25, .24, .85, .075), (2.1, .13, .15, .08), (3.0, .25, .7, .08), (3.95, .15, -.3, .085), (4.8, .22, .9, .07), (5.6, .17, .45, .08)): s.petal(a, .198, .05, w, L, b, R.uniform(-.35, .35), PAINT if L > .16 else DARK, crease=R.uniform(-.012, .03))
    s.piston(1.25, .150, .05, .20, -.12, .15, .17, .031, .018, -.7); s.piston(3.4, .150, .05, .14, .2, .17, .1, .033, .019, 0, True); s.piston(5.3, .150, .05, .26, .1, .13, .21, .028, .016, .45)
    s.channel(2.0, .150, .045, .22, .3, .2, bend=.8); s.channel(4.6, .150, .045, .25, .22, 3.3, bend=-.6)
    for a, r, L, q, m, o in ((.1, .145, .23, 0.0094, RUBBER, .7), (.75, .15, .16, 0.0082, RED, .5), (1.55, .145, .29, 0.0101, RUBBER, 1.1), (2.65, .15, .19, 0.0090, RUBBER, .5), (3.1, .14, .27, 0.0078, RED, .9), (4.0, .15, .22, 0.0109, RUBBER, .8), (4.75, .145, .13, 0.0078, COPPER, .3), (5.85, .145, .26, 0.0094, RUBBER, 1.0)): s.cable(a, r, .04, L, q, m, o)
    return s


def gear():
    s = B(5); s.gear(.30, -.14, .28, 11, 0, 4.9, .34, .22); s.lathe([(.18, -.2), (.34, -.2), (.34, .2), (.18, .2)], 12, DARK, a0=0, a1=4.9)
    return s


def rod():
    s = B(6); s.lathe([(.001, -.95), (.17, -.95), (.2, -.9), (.2, -.62), (.15, -.58), (.15, .1), (.19, .14), (.19, .3), (.12, .34)], 9, DARK, close=False); s.tube([(0, 0, .3), (0, 0, .55), (.05, 0, .78), (.17, 0, .97)], .09, CHROME, 8, 0, .6); return s


def claw():
    s = B(7); s.channel(0, 0, -.8, 1.7, 0, 0, w=.62, d=.36, th=.1, bend=.55); s.box(Matrix.Translation((.05, 0, -.75)), .5, .8, .3, STEEL, .1)
    return s


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); R = {}; O = {}
    for n, f in (('body', body), ('limb', limb), ('gear', gear), ('rod', rod), ('claw', claw)): R[n], O[n] = f().out(n)
    open(sys.argv[1], 'w').write('// torn joints and machine parts (tools/fx-blender/stump.py): n vertices, t triangles; deflated: x y z /4000, shade, heat (differences, low bytes then high bytes), indices behind the newest vertex, metal of each triangle\nconst STD=%s;\n' % json.dumps(R, separators=(',', ':'))); print(sum(len(v['z']) for v in R.values()), 'signs')
