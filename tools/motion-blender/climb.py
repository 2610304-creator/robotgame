# Wall climbing (V365): clips `climb` (loop) and `mantle` (over the edge), keyed on the Blender rig like all others (clips.py -> bake.py).
# The wall is the plane z = W in front of the hips. A hand that has struck the wall stays where it is: it moves down in the body's frame by exactly
# what the body rises. The body does not rise evenly: held back while the hand bites, hauled up, thrown, slowing before the next grip. That speed
# curve (mean 1) is baked into the clip as `v`, and the game drives the climb with it, so hands and feet do not slide.
# Units: the skeleton's own (feet at y = 0 when standing); x out to the side, y up, z to the wall.
import math, json, os
from mathutils import Quaternion, Matrix, Vector, Euler

PI = math.pi
SK = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skeleton.json')))

ST = {
    # Chugo: long athletic throws, one arm at a time, the body swings under the holding hand
    'speed': dict(rise=9.0, A=.62, d0=.07, W=1.42, hand=.30, hx=.98, low=-.72, roll=.24, yaw=.42, sway=.16, sink=.16, pit=(.02, .06), hips=.05,
                  R=dict(h=[0], f=[.53]), L=dict(h=[.5], f=[.03]), fx=.62, fhi=1.62, flo=2.52, wind=.42, up=.10, neck=-.24),
    # the mass-production units: machine-like, shorter, square to the wall, hard stops
    'g': dict(rise=7.8, A=.5, d0=.05, W=1.45, hand=.30, hx=1.08, low=-.68, roll=.15, yaw=.3, sway=.09, sink=.10, pit=(.04, .05), hips=.03,
              R=dict(h=[0], f=[.55]), L=dict(h=[.5], f=[.05]), fx=.66, fhi=1.66, flo=2.5, wind=.28, up=.05, neck=-.22),
    # Slabshot: both fists into the wall one after the other, a long haul, then the whole weight is thrown upwards
    'mixer': dict(rise=11.6, A=.7, d0=.10, W=1.80, hand=.40, hx=1.5, low=-.8, roll=.14, yaw=.34, sway=.07, sink=.36, pel=0, pit=(.03, .1), hips=.08,
                  R=dict(h=[0, .59], f=[.15, .62]), L=dict(h=[.09, .5], f=[.12, .65]), fx=.52, fhi=2.05, flo=3.2, wind=.75, up=.1, neck=-.2),
}


def smooth(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)


def vel(g, c): return 1 - g['A'] * math.cos(2 * PI * ((2 * c) % 1 - g['d0']))
def risen(g, c):  # body rise since c = 0
    a = 2 * PI
    return g['rise'] * (c - g['A'] / (2 * a) * (math.sin(a * (2 * c - g['d0'])) + math.sin(a * g['d0'])))


def rot(e): return Euler(e, 'ZYX').to_matrix()      # three.js XYZ


def solve2(A, T, l1, l2, pole, flexmax):
    """two bones from A to T: joint position (on the pole's side) and the reachable target"""
    d = T - A; L = d.length; lo = math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * math.cos(flexmax)); D = max(lo, min(.995 * (l1 + l2), L)); n = d / L
    p = pole - n * pole.dot(n); p.normalize(); a = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(0, l1 * l1 - a * a))
    return A + n * a + p * h, A + n * D, p, L - D


def limb(R, A, T, l1, l2, pole, flexmax, knee):
    """angles in the parent's frame R: upper bone Euler, hinge angle, world matrix of the lower bone"""
    J, E, p, miss = solve2(A, T, l1, l2, pole, flexmax)
    u = (J - A).normalized(); f = (E - J).normalized(); Y = -u; q = p if knee else -p; Z = (q - Y * q.dot(Y)).normalized(); X = Y.cross(Z)
    W = Matrix((X, Y, Z)).transposed(); e = (R.transposed() @ W).to_euler('ZYX'); fl = math.acos(max(-1, min(1, u.dot(f)))) * (1 if knee else -1)
    return (e.x, e.y, e.z), fl, W @ rot((fl, 0, 0)), miss


# shoulder angles (x, y, z) at which the upper arm and the forearm stay clear of the chest (measured with the triangle test); the elbow swivels to stay in there
FREE = {'mixer': ((-2.2, .5), (.05, .6), (.2, .4)), 'speed': ((-2.7, .6), (-.5, .3), (-.3, .6)), 'g': ((-2.7, .6), (-.5, .3), (-.3, .6))}
ELB = {'mixer': 1.2, 'speed': 1.5, 'g': 1.5}


def arm(ty, Rc, A, T, l1, l2, pole, q):
    """limb() for an arm: turns the elbow about the line shoulder - wrist as little as needed to keep the shoulder angles inside FREE"""
    n = (T - A).normalized(); best = None
    for i in range(-46, 47):
        a = i * .03; e, fl, _, mh = limb(Rc, A, T, l1, l2, Quaternion(n, a) @ pole, ELB[ty], False); v = (e[0], q * e[1], q * e[2])
        c = .02 * a * a + sum(max(0, lo - x, x - hi) ** 2 for x, (lo, hi) in zip(v, FREE[ty]))
        if best is None or c < best[0]: best = (c, e, fl, mh)
    return best[1:]


def body(ty): return SK['mixer' if ty == 'mixer' else 'speed']['bones']


def frame(ty, k, hp, hips, waist, chest, neck, T, stat=None):
    """a full pose dict from the trunk and the four end targets: T['hR'] = (wrist, pole), T['fR'] = (ankle, pole, sole pitch)"""
    B = body(ty); V = lambda n: Vector(B[n]['p']); Rh = rot(hips); Ph = V('hips') + Vector(hp)
    Rw = Rh @ rot(waist); Pw = Ph + Rh @ V('waist'); Rc = Rw @ rot(chest); Pc = Pw + Rw @ V('chest')
    o = dict(hp=tuple(v / k for v in hp), hips=hips, waist=waist, chest=chest, neck=neck, ikR=0, ikL=0)
    for S, q in (('R', 1), ('L', -1)):
        w, pole = T['h' + S]; m = lambda v: Vector((v[0] * q, v[1], v[2]))
        A = Pc + Rc @ V('sh' + S); e, fl, mh = arm(ty, Rc, A, m(w), abs(B['el' + S]['p'][1]), abs(B['hand' + S]['p'][1]), m(pole), q)
        o['sh' + S] = (e[0], q * e[1], q * e[2]); o['el' + S] = fl
        a, pole, sole = T['f' + S]; A = Ph + Rh @ V('th' + S)
        e, fl, Ws, mf = limb(Rh, A, m(a), abs(B['kn' + S]['p'][1]), abs(B['ft' + S]['p'][1]), m(pole), 1.3 if ty == 'mixer' else 1.42, True)
        o['th' + S] = (e[0], q * e[1], q * e[2]); o['kn' + S] = fl; fe = (Ws.transposed() @ rot((sole, 0, 0))).to_euler('ZYX')
        o['ft' + S] = (max(-.42, min(.5, fe.x)), 0, 0)
        if stat is not None: stat.append((S, mh, mf))
    return o


def hermite(K, u):
    """C1 curve through (u, value, slope or None)"""
    i = 0
    while i < len(K) - 2 and u > K[i + 1][0]: i += 1
    def sl(j):
        if K[j][2] is not None: return K[j][2]
        a = (K[j][1] - K[j - 1][1]) / (K[j][0] - K[j - 1][0]); b = (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]); return 0 if a * b <= 0 else 2 * a * b / (a + b)
    h = K[i + 1][0] - K[i][0]; t = max(0, min(1, (u - K[i][0]) / h)); t2 = t * t; t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * sl(i) + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * sl(i + 1)


def contact(g, c0, n, hi, lo):
    """phase length of a contact that starts at c0 with height hi and ends at lo; n = room until the next contact"""
    u = 0
    while u < n * .8 and risen(g, c0 + u) - risen(g, c0) < hi - lo: u += .001
    return u


def limb_path(g, c, starts, hi, lo, zc, zoff, xc, xoff, top, peel=0):
    """end point (x, y, z) of a hand or foot at phase c, whether it holds, and the phase since it struck"""
    c %= 1; st = max([s for s in starts if s <= c + 1e-9], default=max(starts) - 1); nx = min([s + m for s in starts for m in (0, 1) if s + m > c + 1e-9 and s + m > st + 1e-9]); n = nx - st; u = c - st
    r = lambda x: risen(g, x) if x >= 0 else risen(g, x + 1) - g['rise']
    uc = contact(g, st % 1, n, hi, lo)
    if u <= uc: return xc, hi - (r(c) - r(st)), zc - peel * smooth((u / uc - .5) / .5), True, u      # peel: low down the wrist comes off the wall, the fingers last
    ze = zc - peel
    v1 = -g['rise'] * vel(g, (st + uc) % 1); v2 = -g['rise'] * vel(g, nx % 1); a, b = uc, n; m = lambda f: a + (b - a) * f; ylo = hi - (r(st + uc) - r(st))
    y = hermite([(a, ylo, v1 * .8), (m(.22), ylo - .16 * (b - a) / .3, 0), (m(.8), hi + top, 0), (b, hi, v2 * 1.0)], u)
    z = hermite([(a, ze, -2.2 * zoff / (b - a)), (m(.3), min(ze, zc - zoff) - .02, None), (m(.72), zc - zoff * .95, None), (b, zc, 1.5 * zoff / (b - a))], u)
    x = hermite([(a, xc, 0), (m(.45), xc + xoff, 0), (b, xc, 0)], u)
    return x, y, z, False, u


def n_hold(g, S, two, hi, lo): return max(contact(g, s, .5 if two else 1, hi, lo) for s in g[S]['h'])


def climb(ty, k, clip, report=False):
    """two passes: the first finds how far the body has to stay off the wall for the arms (an elbow bends only so far) and what is mounted on them,
    the second swings it out and in again by that"""
    need = [0.0] * 32; _climb(ty, k, clip, need, None, False); M = 3
    wide = [max(need[(i + d) % 32] for d in range(-M, M + 1)) for i in range(32)]; ker = [math.exp(-(d / 2.0) ** 2) for d in range(-4, 5)]; sk = sum(ker)
    off = [sum(ker[d + 4] * wide[(i + d) % 32] for d in range(-4, 5)) / sk for i in range(32)]
    return _climb(ty, k, clip, None, off, report)


def _climb(ty, k, clip, need, off, report):
    g = ST[ty]; N = 32; fm = ELB[ty]; B = body(ty); two = len(g['R']['h']) > 1; sy = sum(B[n]['p'][1] for n in ('hips', 'waist', 'chest', 'shR')); hipy = B['hips']['p'][1] + B['thR']['p'][1]
    zw = g['W'] - g['hand']; L = abs(B['elR']['p'][1]) + abs(B['handR']['p'][1]); dx = g['hx'] - B['shR']['p'][0]
    reach = math.sqrt((.97 * L) ** 2 - (zw - (.0 if two else .25)) ** 2 - dx * dx); hi = sy + reach + (.0 if two else .16); lo = sy + g['low']
    keys = []; stat = []
    for i in range(N):
        c = i / N; w = 2 * PI * c; d = (2 * c) % 1; bite = math.exp(-((min(d, 1 - d) if d > .5 else d) - .06) ** 2 / .012)   # the weight drops into the grip
        s = math.cos(w - 2 * PI * .02); sl = math.cos(w - 2 * PI * .06); hv = math.sin(2 * PI * (d - .18))   # s: +1 = right hand high; hv: haul (+) and throw (-)
        hp = (g['sway'] * math.cos(w - .5), -g['sink'] * (.55 * bite + .45 * math.cos(2 * PI * (d - .08))), -.05 * hv - (off[i] if off else 0))
        pel = g.get('pel', 1); hips = (g['hips'] * hv, -g['yaw'] * .22 * s * pel, -g['roll'] * .45 * sl * pel)      # Slabshot's pelvis stays square: his thighs have no room sideways
        waist = (g['pit'][0] + g['pit'][1] * .3 * hv, -g['yaw'] * .15 * s, g['roll'] * (.22 if pel else .3) * sl)
        chest = (g['pit'][0] + g['pit'][1] * hv, -g['yaw'] * .67 * sl, g['roll'] * .85 * sl)
        T = {}
        for S, q in (('R', 1), ('L', -1)):
            x, y, z, on, u = limb_path(g, c, g[S]['h'], hi, lo, zw, g['wind'], g['hx'], .16 if not two else .1, g['up'], .27 if not two else .12)
            rel = max(-1, min(1, (y - sy) / 1.2)); T['h' + S] = ((x, y, z), ((.75, -.55, .35 * rel - .35 * (1 - rel) / 2) if pel else (.42, -.8, .3 * rel - .1)))
            if need is not None and u < n_hold(g, S, two, hi, lo) + .05:      # shoulder of this frame -> the least distance the bent arm allows, plus room for what sits on the forearm
                Rw = rot(hips) @ rot(waist); P0 = Vector(B['hips']['p']) + Vector(hp) + rot(hips) @ Vector(B['waist']['p']) + Rw @ Vector(B['chest']['p']); A = P0 + Rw @ rot(chest) @ Vector(B['sh' + S]['p'])
                l1 = abs(B['el' + S]['p'][1]); l2 = abs(B['hand' + S]['p'][1]); lo2 = l1 * l1 + l2 * l2 + 2 * l1 * l2 * math.cos(fm - .06); e2 = lo2 - (y - A.y) ** 2 - (x - q * A.x) ** 2
                need[i] = max(need[i], (math.sqrt(e2) if e2 > 0 else 0) - (z - A.z) + (g.get('room', 0) * max(0, 1 - abs(y - A.y) / 1.2)))
            fh = hipy - g['fhi']; fl = hipy - g['flo']
            x, y, z, on, u = limb_path(g, c, g[S]['f'], fh, fl, g['W'] - .58 * k, .5, g['fx'], .1, .06); T['f' + S] = ((x, y, z), (.8, .1, .8) if pel else (.06, .1, 1), -.55 if on else -.3)
        neck = (g['neck'], .25 * g['yaw'] * s * .4, 0)
        keys.append((c, dict(frame(ty, k, hp, hips, waist, chest, neck, T, stat), head=(-.12, .3 * g['yaw'] * sl, -.5 * g['roll'] * sl)), 'B'))
    if report: print(ty, 'reach', round(hi - sy, 2), 'hold', [round(contact(g, s, 1 if not two else .5, hi, lo), 3) for s in g['R']['h']], 'foot', [round(contact(g, s, 1 if not two else .5, hipy - g['fhi'], hipy - g['flo']), 3) for s in g['R']['f']],
                     'miss hand', round(max(m[1] for m in stat), 2), round(min(m[1] for m in stat), 2), 'foot', round(max(m[2] for m in stat), 2), round(min(m[2] for m in stat), 2))
    if report:
        for n in ('shR', 'elR', 'thR', 'knR'):
            v = [q[1][n] if isinstance(q[1][n], tuple) else (q[1][n],) for q in keys]; print('  ', n, [(round(min(a[j] for a in v), 2), round(max(a[j] for a in v), 2)) for j in range(len(v[0]))])
    grabs = sorted(((s, 1 if S == 'R' else -1) for S in 'RL' for s in g[S]['h']))
    return clip(1.0, keys, loop=True, mirror=False, rate=60, gaze=False, head=False) | dict(stride=g['rise'], v=[round(vel(g, i / N), 4) for i in range(N)],
        wall=g['W'], grab=[[s, q, round(g['hx'], 3), round(hi, 3)] for s, q in grabs])


def mantle(ty, k, clip, report=False):
    """over the edge, a function of how far the edge is above the feet (u, falling from U to -.6): hands on the edge, the body hauled up and pressed out,
    one foot set on the edge, the body stood up over it"""
    g = ST[ty]; B = body(ty); hvy = ty == 'mixer'; sy = sum(B[n]['p'][1] for n in ('hips', 'waist', 'chest', 'shR')); hipy = B['hips']['p'][1] + B['thR']['p'][1]; W = g['W']
    L = abs(B['elR']['p'][1]) + abs(B['handR']['p'][1]); lg = abs(B['knR']['p'][1]) + abs(B['ftR']['p'][1]); U = sy + .86 * L; N = 30; keys = []; stat = []; E = .6
    for i in range(N + 1):
        t = i / N; u = U - t * (U + E); a = smooth((U - u) / (U - sy + .4)); b = smooth((sy - .2 - u) / 2.0); r = smooth((1.3 * k - u) / (1.3 * k + .3))  # pulled up / pressed out / standing up
        ln = (.16 if hvy else .5) * b * (1 - r); hp = (.08 * b * (1 - r), -.1 * k * (1 - a) - .12 * k * b * (1 - r), .12 * a - .1 * b * (1 - r))
        hips = (.35 * ln + (.12 * b * (1 - r) if hvy else 0), 0 if hvy else -.12 * b * (1 - r), 0); waist = (min(.1, .2 * ln) if not hvy else .05 * b, 0, .0); chest = (.8 * ln if not hvy else ln, .1 * b * (1 - r), 0); T = {}
        hy = u + (.34 - .14 * smooth((t - .13) / .12)) * k; on = hy > sy - .93 * L - .25 * k
        for S, q in (('R', 1), ('L', -1)):
            rl = smooth((sy - .55 * L - hy) / (.8 * k))     # let go: arms come down beside the body
            in_ = smooth((t - .13) / .12); hz = W - .42 + .5 * in_; x = g['hx'] * (.98 if S == 'R' else 1.0)
            T['h' + S] = ((x + .3 * rl + .1 * b, hy + (sy - .7 * L - hy) * rl, hz + (.95 * k - hz) * rl), (.45, -.8 + .5 * b, -.4 * b) if hvy else (1.0, .1 - .5 * (1 - b), -.45 * b - .1))
        # right knee driven up in front of the wall as high as hip and knee allow, over the edge as it sinks past the sole, the foot set down on it; the
        # left foot pushes off the wall and is drawn up behind
        az = W - .62 * k; yh = 1.12 if not hvy else 1.2; hang = hipy - .93 * lg; p = smooth((3.4 * k - u) / (2.1 * k)); q_ = smooth((1.0 - u) / .5); of = smooth((.1 - u) / .7)
        y = hang + (yh - hang) * p; y += (max(u, 0) + .15 * k - y) * q_; z = az - .12 * math.sin(PI * p) + (W + .2 * k - az) * q_; T['fR'] = ((.52 if hvy else .5, y, z + (.35 * k - z) * of), (.06 if hvy else .5, .1, 1), .15 * math.sin(PI * p) - .05)
        p = smooth((1.5 * k - u) / (1.9 * k)); y1 = hipy - lg * (.8 + .17 * a); y = y1 + (.75 * k - y1) * p; T['fL'] = ((.52, y, az + (.0 - az) * p), (.06 if hvy else .5, .1, 1), .45 * p)
        neck = (-.2 * a + .1 * b * (1 - r), 0, 0); keys.append((t, dict(frame(ty, k, hp, hips, waist, chest, neck, T, stat), head=(-.1 + .2 * b * (1 - r), 0, 0)), 'B'))
    if report: print(ty, 'mantle U', round(U, 2), 'miss hand', round(max(m[1] for m in stat), 2), 'foot', round(max(m[2] for m in stat), 2))
    if report:
        for n in ('shR', 'elR', 'thR', 'knR', 'thL', 'knL'):
            v = [q[1][n] if isinstance(q[1][n], tuple) else (q[1][n],) for q in keys]; print('  ', n, [(round(min(a[j] for a in v), 2), round(max(a[j] for a in v), 2)) for j in range(len(v[0]))])
    return clip(1.0, keys, mirror=False, rate=60, gaze=False, head=False) | dict(stride=round(U, 4), wall=W)
