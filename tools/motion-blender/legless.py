# A robot that has lost a leg (V378, played in src/19): the right one is gone here, the game mirrors it for the left.
#   legOff  the cut: he is knocked round, topples to the side that holds nothing any more, the hand of that side catches him, the elbow gives, he gathers himself
#   legIdle down on the good knee, the fist of the empty side on the ground, the other arm ready, the head up at the enemy
#   legMove he throws himself forward: the fist comes down ahead, he pulls himself over it, the toe behind pushes off, a short flight; fist and toe stand still on the ground
#   legHit  off the leg into a blow with the free arm from above, falls forward and catches himself on the fist again
#   legHurt hit in this stance: the arm nearly gives way
# Points are in robot units from the spot under his hips (y up, z ahead, his right = +x); hv: Slabshot
import math
import numpy as np
import holds as ho

FIST = .375                                            # wrist to knuckles
LIM = {False: dict(sh=((-2.6, .9), (-.7, .7), (-.3, 1.4)), el=(-1.55, -.06)), True: dict(sh=((-2.15, .5), (-.35, .35), (.0, .26)), el=(-1.45, -.06))}


def plant(hv, tr, x, y, z, el=-.3, wt=.03):
    """right arm that puts the knuckles at (x, y, z), the elbow as near to `el` as that allows"""
    b = ho.B[hv]; L = LIM[hv]; lo = np.array([q[0] for q in L['sh']] + [L['el'][0]]); hi = np.array([q[1] for q in L['sh']] + [L['el'][1]]); s = b['s']; t = np.array([x, y, z]); best = None
    def val(q): return ho.grip_at(hv, tr, q, FIST)[0] / s
    M, p = ho.chest_frame(hv, tr); sh = p + M @ np.array(b['sh'])
    for a0 in (-.4, -1.1, -1.8):
        q = np.array([a0, 0, .2, el]); lam = 1e-2; R = np.array([.004, wt, wt * .5, wt]); q0 = np.array([a0, 0, .15, el])
        cost = lambda q: np.concatenate([val(q) - t, R * (q - q0) * (np.arange(4) != 0)])
        for _ in range(80):
            f = cost(q); J = np.stack([(cost(q + np.eye(4)[i] * 1e-4) - f) / 1e-4 for i in range(4)], 1); n = np.clip(q - np.linalg.solve(J.T @ J + lam * np.eye(4), J.T @ f), lo, hi)
            if np.linalg.norm(cost(n)) < np.linalg.norm(f): q = n; lam = max(1e-6, lam * .4)
            else: lam *= 4
        e = np.linalg.norm(cost(q))
        if best is None or e < best[0] - 1e-5: best = (e, q)
    q = best[1]; v = val(q); d = np.linalg.norm(v - t)
    if d > .04: print('   reach leg', 'mixer' if hv else 'base', np.round(t, 2), 'got', np.round(v, 2), 'shoulder', np.round(sh, 2), 'arm', np.round(q, 2))
    return dict(shR=tuple(float(v) for v in q[:3]), elR=float(q[3]))


def trunk(hv, pitch, roll, yaw=0, hp=(0, 0, 0), look=0.):
    """pitch and roll (+ to the right) of the shoulders, shared over the spine as each robot can; the head stays up"""
    if hv: h, w, c = (pitch - .1, 0, .1), (0, 0, 0), (roll - .1, 0, .1)
    else: w = min(.24, pitch * .3); cc = min(.42, pitch * .32); h, c = (pitch - w - cc, w, cc), (roll * .5, roll * .15, roll * .35)
    hy, cy = (yaw * .8, yaw * .2) if hv else (yaw * .6, yaw * .4)
    n = -min(.24 if not hv else .14, pitch * .35); return dict(hips=(h[0], hy, -c[0]), waist=(h[1], 0, -c[1] * (1 if hv else .5)), chest=(h[2], cy, -c[2]), neck=(n, -yaw * .2, roll * .15), head=(-min(.12 if hv else .20, pitch * .4) - look * (.3 if hv else .5), -yaw * .4, roll * .35), hp=hp, _nog=1)


def fit(hv, roll, yaw, hp, at, look=0., slack=.965, most=1.5):
    """the least bend forward at which the arm reaches the ground at `at`"""
    b = ho.B[hv]; A = b['el'] + b['ha'] + FIST; lo, hi = .2, most
    def d(p):
        M, q = ho.chest_frame(hv, trunk(hv, p, roll, yaw, hp)); return np.linalg.norm(q + M @ np.array(b['sh']) - np.array(at))
    if d(hi) > A * slack: print('   fit', 'mixer' if hv else 'base', np.round(at, 2), 'short by %.2f' % (d(hi) - A * slack), 'hips', np.round(hp, 2), 'yaw %.2f' % yaw); return hi
    for _ in range(30):
        m = (lo + hi) / 2
        if d(m) > A * slack: lo = m
        else: hi = m
    return hi


GONE = dict(ikR=0, thR=(-.12, 0, .12), knR=.15, ftR=0)                                              # what would be the lost leg: out of the way


def clips(hv, C):
    clip, P = C.clip, C.P; k = 3.4 / 2.79 if hv else 1.; hip = ho.B[hv]['hip']; out = {}
    H = lambda y, x=0, z=0: (x / k, (y - hip) / k, z / k)                                           # hips at height y
    A = lambda x, y, z, p, yaw=.1: dict(fL=((x - .4) / k, (y - .13) / k, z / k, p, yaw), ikL=1)       # ankle of the good leg
    free = (lambda x, z, e: dict(shL=(x, 0, max(.1, min(.24, z))), elL=e)) if hv else (lambda x, z, e: dict(shL=(x, 0, z), elL=e))
    # the stance (heights: knee and shin guards lie on the ground, the toe is set up)
    D = dict(r=.40, y=1.98, hx=1.62, hz=1.12, ax=1.02, ay=.915, az=-2.36, ap=1.56) if hv else dict(r=.58, y=1.80, hx=1.46, hz=.72, ax=.58, ay=.78, az=-1.74, ap=1.42)
    S = dict(sh=(-.75, .3, -1.1)) if hv else dict(sh=(-.40, .3, -1.25))
    def down(dy=0, dr=0, yaw=0, look=0, dx=0, dz=0, hz=0, el=None, dp=0):
        hp = H(D['y'] + dy, dx, dz); at = (D['hx'], .015, D['hz'] + hz); t = trunk(hv, fit(hv, D['r'] + dr, yaw, hp, at, slack=el or (.965 if hv else .945)) + dp, D['r'] + dr, yaw, hp, look); return P(t, plant(hv, t, *at, -.3), A(D['ax'], D['ay'], D['az'], D['ap']), GONE)
    def st(*a, arm=(0, 0, 0), **kw): return P(down(*a, **kw), free(S['sh'][0] + arm[0], S['sh'][1] + arm[1], S['sh'][2] + arm[2]))
    w = .6 if hv else 1.
    out['legIdle'] = clip(2.6, [(0, st(), 'IO'), (.65, st(-.012, .03 * w, .04 * w, .02, .02, .02, arm=(-.06, .03, -.08)), 'IO'), (1.3, st(-.03, -.02 * w, 0, -.02, -.02, .035, arm=(-.1, .05, -.12)), 'IO'), (1.95, st(-.01, -.04 * w, -.04 * w, .02, -.03, 0, arm=(-.04, .02, -.05)), 'IO'), (2.6, st(), 'IO')],
        loop=True, mirror=False, gaze=False, head=False, rate=40)
    # the way he moves: c = 0 the fist comes down
    N = 32; sm = lambda x: x * x * (3 - 2 * x); SL, bh, zh, c0, bf, z0, z1 = (4.3, .32, 1.36, .42, .16, -2.16, -2.55) if hv else (4.4, .26, .74, .40, .16, -1.76, -2.46); y0 = 2.14 if hv else 1.86
    z1 = z0 - SL * bf; W = lambda c: 2 * math.pi * c
    rol = lambda c: (.38 if hv else .56) + (.05 if hv else .08) * math.cos(W(c - .16)); yaw = lambda c: (.08 if hv else .10) * math.cos(W(c - .02)); y = lambda c: y0 + (.085 if hv else .10) * math.cos(W(c - .72)) + .035 * math.cos(2 * W(c - .86)); hx = 1.62 if hv else 1.40
    st_ = [i for i in range(N) if i / N < bh + 1e-6]; pit = {i: fit(hv, rol(i / N), yaw(i / N), H(y(i / N), .05 * math.cos(W(i / N - .15))), (hx, .015, zh - SL * i / N), slack=.975) for i in st_}
    i0, i1 = st_[-1], N; s0 = (pit[i0] - pit[i0 - 2]) / 2; s1 = (pit[2] - pit[0]) / 2                  # in the air: a smooth way back to the reach
    for i in range(i0 + 1, N): u = (i - i0) / (i1 - i0); L = i1 - i0; pit[i] = (2 * u ** 3 - 3 * u * u + 1) * pit[i0] + (u ** 3 - 2 * u * u + u) * L * s0 + (3 * u * u - 2 * u ** 3) * pit[0] + (u ** 3 - u * u) * L * s1
    print('   legMove', 'mixer' if hv else 'base', 'bend %.2f - %.2f' % (min(pit.values()), max(pit.values()))); keys = []
    for i in range(N + 1):
        c = (i % N) / N; t = trunk(hv, pit[i % N], rol(c), yaw(c), H(y(c), .05 * math.cos(W(c - .15))), .06 * math.sin(W(c - .1)))
        if c < bh + 1e-6: a = plant(hv, t, hx, .015, zh - SL * c, -.25)
        else:                                                                                      # the fist leaves the ground, swings through beside him and reaches out
            u = (c - bh) / (1 - bh); e = zh - SL * bh; m = -SL * (1 - bh); z = (2 * u ** 3 - 3 * u * u + 1) * e + (u ** 3 - 2 * u * u + u) * m * .8 + (3 * u * u - 2 * u ** 3) * zh + (u ** 3 - u * u) * m * .7
            a = plant(hv, t, hx + .05 * math.sin(math.pi * u), .015 + (.50 if hv else .44) * math.sin(math.pi * u) ** 1.1, z, -.25 - .9 * math.sin(math.pi * u), .05)
        q = (c - c0) % 1; ay, ap = D['ay'], D['ap']; hl, lf = (.04, .04) if hv else (.30, .07)
        if q < bf: u = q / bf; az = z0 - SL * q; ay += -.04 * u; pp = ap - hl * u                      # the toe stands, the heel goes up and back
        else: u = (q - bf) / (1 - bf); m = -SL * (1 - bf); az = (2 * u ** 3 - 3 * u * u + 1) * z1 + (u ** 3 - 2 * u * u + u) * m * .35 + (3 * u * u - 2 * u ** 3) * z0 + (u ** 3 - u * u) * m * .35; ay += -.04 * (1 - sm(u)) + lf * math.sin(math.pi * u); pp = ap - hl + hl * sm(u) + .25 * math.sin(math.pi * u)
        sw = math.cos(W(c - .62)); keys.append((i / N, P(t, a, A(D['ax'], ay, az, pp), free(-.75 - .55 * sw, .32 - .05 * sw, -1.05 + .35 * sw), GONE), 'L'))
    out['legMove'] = clip(1.0, keys, loop=True, mirror=False, gaze=False, head=False, rate=60) | dict(stride=SL)
    # the leg is cut
    f0 = dict(fL=C.foot(.1, -.02, 0), ikL=1); zc = .24 if hv else .9; T = lambda p, r, yw, y, x=0, z=0, lk=0: trunk(hv, p, r, yw, H(y, x, z), lk)
    out['legOff'] = clip(1.5, [
        (0, P(T(.04, 0, 0, hip - .03), f0, GONE, dict(shR=(-.1, 0, .15), elR=-.3, shL=(-.1, 0, .15), elL=-.3)), 'O'),
        (.12, P(T(-.12 if not hv else -.02, .08, -.28, hip - .06, 0, -.08, .1), f0, dict(shR=(-.7, 0, min(zc, .75)), elR=-.8, shL=(-.9, 0, zc), elL=-.7)), 'B'),
        (.28, P(T(.35, .34 if not hv else .2, .05, hip - .62, .18, -.05), dict(fL=C.foot(.14 / k, -.75 / k, .62), ikL=1), dict(shR=(-.95, 0, min(zc, .5)), elR=-.3, shL=(-.4, 0, zc), elL=-.5)), 'I'),
        (.44, P(down(.06, .08 * w, .1, -.1, .08, .03), free(.15, .8, -.6)), 'O'),                      # knee and fist strike the ground
        (.60, P(down(-.03, .15 * w, .12, -.26, .12, .05, el=.80 if hv else .88), free(.25, .5, -.95)), 'B'),            # the elbow gives
        (.84, P(down(-.02, .09 * w, .05, -.30, .06, .02, el=.86 if hv else .91), free(-.1, .38, -1.05)), 'IO'), (1.08, P(down(-.02, .06 * w, -.08, -.14, .02, .02, el=.90 if hv else .94), free(-.2, .34, -1.1)), 'IO'), (1.5, st(), 'IO')],
        hold=True, mirror=False, gaze=False, head=False, rate=50)
    # hit in the stance
    out['legHurt'] = clip(.5, [(0, st(), 'O'), (.09, P(down(0, .12 * w, .16 * w, .10, .06, -.05, el=.95), free(.1, .5, -.8)), 'B'), (.24, P(down(-.03, .12 * w, .08 * w, -.16, .06, .02, el=.92), free(-.1, .4, -1.0)), 'IO'), (.5, st(), 'IO')], hold=True, mirror=False, gaze=False, head=False, rate=50)
    # the blow: drawn back, off the toe, from above with the free arm, down on the fist again (hits at .36)
    toe = lambda z, y=0, p=0: A(D['ax'], D['ay'] + y, D['az'] + z, D['ap'] + (p if not hv else .06))
    out['legHit'] = clip(.84, [(0, st(), 'O'), (.17, P(down(-.04, .02, .12 if not hv else .2, 0, .04, .06, el=.95), free(.5 if not hv else .3, .55, -1.5)), 'IO'),
        (.27, P(T(.42 if not hv else .95, .06, -.05, D['y'] + (.30 if not hv else .22), -.04, .16), dict(shR=(-.4, 0, min(zc, .6)), elR=-.7), toe(.0, -.03, -.1), dict(shL=(-1.9 if hv else -2.3, 0, .3), elL=-1.2)), 'I'),
        (.36, P(T(.72 if not hv else 1.05, .10, -.46 if not hv else -.26, D['y'] + (.34 if not hv else .24), .0, .42 if not hv else .30), dict(shR=(.1, 0, min(zc, .7)), elR=-.9), toe(.02, -.06, -.3), dict(shL=(-1.40, 0, .12), elL=-.25)), 'O'),
        (.45, P(T(.90 if not hv else 1.15, .20, -.42 if not hv else -.24, D['y'] + (.18 if not hv else .10), .03, .40 if not hv else .28), dict(shR=(-.7, 0, min(zc, .5)), elR=-.6), toe(.10, .06, -.2), dict(shL=(-1.0, 0, .10), elL=-.2)), 'B'),
        (.58, P(down(0, -.03, -.26 * w, -.04, .05, .10, hz=.12), free(-.55, .25, -.6)), 'O'), (.84, st(), 'IO')], hold=True, mirror=False, gaze=False, head=False, rate=60)
    return out
