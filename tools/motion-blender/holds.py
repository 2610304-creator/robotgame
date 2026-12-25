# Paired moves (V374, src/18c-holds.js): he seizes the enemy, and from then on the enemy's body follows his hands or blades in the game.
# The arms are solved here so that both hands go where the enemy is (points in metres from the spot under his hips, game space: y up, z ahead).
#   hSwing Chugo: strikes the chest, catches the legs that whip up, one turn on the spot, lets go      hSkew: lifts the enemy on the blades over his head
#   hSlam  Slabshot: the same catch, then the enemy is his hammer, twice                              hBlast: by the shoulders up to the cannon
#   vLegs / vGrip / vSkew: the enemy in it (time from the start of the hold)
import math
import numpy as np

B = {False: dict(s=1.0, hip=3.08, wa=.26, ch=.45, sh=(1.07, .72, .01), el=.8, ha=.88, grip=.2),
     True: dict(s=1.4, hip=3.69, wa=.378, ch=.45, sh=(1.243, .736, .01), el=.918, ha=1.086, grip=.2)}


def rot(e):
    x, y, z = e; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def chest_frame(hv, tr):
    """chest matrix and place in metres, with what the game's pose() does to the spine (shares the chest's bend with waist and hips, limits)"""
    b = B[hv]; k = 3.4 / 2.79 if hv else 1.; c = tr.get('chest', (0, 0, 0)); w = tr.get('waist', (0, 0, 0)); h = tr.get('hips', (0, 0, 0)); hp = tr.get('hp', (0, 0, 0))
    wy = 0 if hv else .2
    w = [w[0] + c[0] * .14, w[1] + c[1] * wy, w[2] + c[2] * .15]; h = [h[0], h[1] + c[1] * .07, h[2]]; c = [c[0] * .86, c[1] * (1 - wy - .07), c[2] * .85]
    if hv: w = [max(-.06, min(.06, v)) for v in w]; c = [max(-.08, min(.2, c[0])), max(-.36, min(.36, c[1])), max(-.15, min(.15, c[2]))]
    else: w[0] = max(-.3, min(.33, w[0]))
    M = rot(h); p = np.array([hp[0] * k, b['hip'] + hp[1] * k, hp[2] * k]); p = p + M @ np.array([0, b['wa'], 0]); M = M @ rot(w); p = p + M @ np.array([0, b['ch'], 0]); M = M @ rot(c)
    return M, p


def grip_at(hv, tr, q, d=None):
    """arm (shoulder x, y, z, elbow) -> palm in metres, and how far the forearm points inwards (sine)"""
    b = B[hv]; M, p = chest_frame(hv, tr); sh = p + M @ np.array(b['sh']); A = M @ rot((q[0], q[1], q[2])); e = sh + A @ np.array([0, -b['el'], 0]); H = A @ rot((q[3], 0, 0)); f = H @ np.array([0, -1, 0])
    return (e + f * (b['ha'] + (b['grip'] if d is None else d))) * b['s'], -f[0]


def reach(hv, tr, x, y, z, b=.25, d=None):
    """arm angles (both sides alike) that put the palm at (x, y, z) with the forearm turned inwards by b, so that only the hand touches what it
    holds; the nearest it gets when that is too far"""
    zl = (.0, .4) if hv else (-.3, .45); ty = .3 if hv else 1.5     # Slabshot's shoulder armour turns with the arm and meets the cannon: hardly any twist
    lo = np.array([-3.0 if not hv else -2.2, -ty, zl[0], -1.5]); hi = np.array([.5, ty, zl[1], -.03]); best = None; t = np.array([x, y, z, .35 * math.sin(b)])
    def val(q):
        g, n = grip_at(hv, tr, q, d); return np.array([g[0], g[1], g[2], .35 * n])
    for a0 in (-.6, -1.3, -2.0):
        for y0 in (-.25, .25):
            q = np.array([a0, y0, .2, -.6]); lam = 2e-2
            for _ in range(70):
                f = val(q) - t; J = np.stack([(val(q + np.eye(4)[i] * 1e-4) - t - f) / 1e-4 for i in range(4)], 1)
                n = np.clip(q - np.linalg.solve(J.T @ J + lam * np.eye(4), J.T @ f), lo, hi)
                if np.linalg.norm(val(n) - t) < np.linalg.norm(f): q = n; lam = max(1e-5, lam * .4)
                else: lam *= 4
            e = np.linalg.norm(val(q) - t) + .02 * abs(q[1]) + .03 * abs(q[2])   # the arm low at the side rather than winged out: the shoulder armour moves for that
            if best is None or e < best[0] - 1e-4: best = (e, q)
    e, q = best; v = val(q)
    if np.linalg.norm(v[:3] - t[:3]) > .05 or abs(v[3] - t[3]) > .03: print('   reach', 'mixer' if hv else 'base', (round(x, 2), round(y, 2), round(z, 2), b), 'at', np.round(v[:3], 2), 'inwards %.2f' % math.asin(max(-1, min(1, v[3] / .35))))
    q = [float(v) for v in q]
    return dict(shR=(q[0], q[1], q[2]), shL=(q[0], q[1], q[2]), elR=q[3], elL=q[3])


def roll(hv, C, d):
    """a foot whose ankle would have to bend further than it can (game: ANKLIM) goes up on its toes, else the toe digs in and the game lifts the
    whole body, other foot and all"""
    lim = .22 if hv else .42
    for n in ('fR', 'fL'):
        x, y, z, q, yaw = d[n]
        if q: continue
        for i in range(60):
            f = C.foot(x, z, .015 * i, yaw, y); a, kn = C.leg_ik(f[2] - d['hp'][2], 2.79 + d['hp'][1] - f[1])
            if kn - a - f[3] <= lim: break
        d[n] = f
    return d


def attack(hv, C):
    clip, foot, P, both = C.clip, C.foot, C.P, C.both
    def key(t, tr, xyz, ease, b=.25, **kw): return (t, P(tr, reach(hv, tr, *xyz, b=b), **kw), ease)
    out = {}
    if not hv:
        st = lambda f, b, yf=0, yb=0: dict(fL=foot(.22, f, yaw=.15, y=yf), fR=foot(.26, b, yaw=.4, y=yb))
        T = lambda y, z, hx, w, c, **k: dict(hp=(0, y, z), hips=(hx, 0, 0), waist=(w, 0, 0), chest=(c, 0, 0), **k)
        x = 1.13; spin = lambda t, a, b, e='IO': key(t, T(-.42, -.3, -.24, -.06, -.02), (x, 3.38, 1.06), e, b=.12, **st(.45, -.35, a, b))
        out['hSwing'] = clip(1.95, [
            (0, P(C.HS), 'O'),
            (.07, P(T(-.3, -.12, 0, -.02, 0), both(-.35, .22, -1.55), **st(.5, -.62)), 'I'),
            key(.15, T(-.36, .3, .1, .1, .22), (.62, 4.1, 2.0), 'O', b=.1, **st(.75, -.62)),                    # both fists into the chest
            key(.2, T(-.38, .32, .12, .12, .24), (.62, 4.05, 2.05), 'O', b=.1, **st(.75, -.62)),
            key(.31, T(-.5, .1, .06, .12, .2), (1.8, 2.9, 1.2), 'IO', b=.1, **st(.7, -.62)),
            key(.42, T(-.54, -.05, .02, .08, .1), (x + .02, 2.85, 1.4), 'IO', b=.18, **st(.7, -.62)),                        # the legs come up into the hands
            key(.55, T(-.5, -.1, 0, .02, .05), (x, 2.95, 1.4), 'I', b=.14, **st(.55, -.5)),
            spin(.75, 0, .25), spin(.92, .25, 0), spin(1.07, 0, .25), spin(1.2, .25, 0),
            key(1.32, T(-.4, -.2, -.14, -.02, .0), (x, 3.35, 1.3), 'I', b=.1, **st(.55, -.5)),
            key(1.42, T(-.38, .2, .08, .1, .15), (x, 3.55, 1.75), 'O', b=.2, **st(.7, -.6)),                   # lets go
            key(1.55, T(-.42, .28, .12, .14, .22), (1.5, 3.6, 1.75), 'B', b=0, **st(.7, -.6)),
            (1.95, P(C.HS), 'B')], gaze=False, mirror=False)
        # the blades go through and up over his head: the enemy leaves them behind him. Starts where the thrust of 'heart' lands.
        # The forearms turn inwards, so that both blades meet in the narrow waist
        fr = lambda t, y, z, hx, w, c, xyz, e, b=.45, **k: key(t, dict(hp=(0, y, z), hips=(hx, 0, 0), waist=(w, 0, 0), chest=(c, 0, 0)), xyz, e, b=b, **k)
        out['hSkew'] = clip(1.2, [
            fr(0, -.6, .42, .04, .1, .2, (.66, 3.3, 1.95), 'B', fR=foot(.2, .8, yaw=.05), fL=foot(.22, -.5, .6, .25)),
            fr(.12, -.72, .3, .04, .1, .2, (.66, 3.25, 1.85), 'I', fR=foot(.2, .8, yaw=.05), fL=foot(.22, -.5, .6, .25)),
            fr(.3, -.3, .12, -.08, -.05, -.1, (.68, 5.2, 1.3), 'L', fR=foot(.2, .8, yaw=.05), fL=foot(.22, -.5, .3, .25)),
            fr(.44, -.22, .02, -.2, -.14, -.25, (.72, 5.95, .2), 'O', fR=foot(.2, .6, -.12, .05), fL=foot(.24, -.55, yaw=.35)),
            fr(.56, -.26, -.04, -.24, -.14, -.3, (.85, 5.6, -.75), 'B', b=.3, fR=foot(.2, .6, -.12, .05), fL=foot(.24, -.55, yaw=.35)),
            (.78, P(both(-1.9, .7, -.55), hips=(-.05, 0, 0), waist=(0, 0, 0), chest=(.05, 0, 0), hp=(0, -.36, 0), fR=foot(.2, .55, yaw=.1)), 'B'),
            (1.2, P(C.SB, fR=foot(.2, .55, yaw=.1), fL=foot(.2, -.55, yaw=.4)), 'B')], gaze=False, mirror=False)
    else:
        st = lambda f, b, yf=0, yb=0: dict(fR=foot(.4, f, yaw=.2, y=yf), fL=foot(.38, b, yaw=.35, y=yb))
        T = lambda y, z, hx, c=.23, **k: dict(hp=(0, y, z), hips=(hx, 0, 0), waist=(.05 if c > 0 else -.05, 0, 0), chest=(c, 0, 0), **k)
        x = 1.64; up = lambda t, e, a=.0: key(t, T(-.14, -.02, -.1, -.08), (x, 8.55, 1.95), e, b=.15, **st(.35, -.3, a, 0))
        out['hSlam'] = clip(2.35, [
            (0, P(C.HS), 'O'),
            (.08, P(T(-.25, -.1, 0, 0), both(-.25, .2, -1.4), **st(.16, -.5)), 'I'),
            key(.18, T(-.36, .22, .28), (1.5, 4.7, 3.1), 'O', b=.12, **st(.16, -.5)),                            # both fists into the chest
            key(.23, T(-.38, .24, .3), (1.5, 4.45, 2.95), 'O', b=.12, **st(.16, -.5)),
            key(.36, T(-.38, .1, .3), (2.2, 4.1, 2.7), 'IO', b=.15, **st(.16, -.5)),
            key(.5, T(-.34, .06, .32), (x + .06, 4.05, 2.7), 'IO', b=.2, **st(.16, -.5)),                               # catches the legs
            key(.66, T(-.46, .0, .32, .1), (x, 4.6, 2.8), 'L', b=.15, **st(.35, -.35)),
            up(.92, 'B', .3), up(1.02, 'I'),
            key(1.17, T(-.35, .08, .34), (x + .06, 3.95, 2.7), 'O', b=.2, **st(.16, -.5)),                            # first blow
            key(1.27, T(-.36, .08, .34), (x + .06, 3.95, 2.7), 'IO', b=.2, **st(.16, -.5)),
            key(1.42, T(-.42, .0, .26, .1), (x, 5.2, 2.8), 'L', b=.15, **st(.35, -.35, 0, .3)),
            up(1.62, 'B'), up(1.7, 'I'),
            key(1.84, T(-.36, .08, .34), (x + .06, 3.95, 2.7), 'O', b=.2, **st(.16, -.5)),                           # second blow
            key(1.96, T(-.35, .08, .32), (2.0, 3.6, 2.6), 'B', b=.2, **st(.16, -.5)),
            (2.35, P(C.HL), 'B')], gaze=False, mirror=False)
        x = 1.8
        out['hBlast'] = clip(1.75, [
            (0, P(C.HL), 'O'),
            key(.16, T(-.3, .0, .2), (1.95, 5.0, 2.5), 'IO', b=.05, **st(.4, -.4)),
            key(.28, T(-.36, .15, .3), (x, 4.6, 3.05), 'O', b=.1, **st(.4, -.4)),                              # takes him by both arms
            key(.36, T(-.38, .12, .3), (x, 4.6, 3.05), 'I', b=.1, **st(.4, -.4)),
            key(.62, T(-.16, -.05, -.08, -.06), (x, 7.9, 2.5), 'O', b=.1, **st(.4, -.4)),
            key(.82, T(-.18, .02, .02, .1), (x + .06, 7.95, 3.0), 'IO', b=.05, **st(.4, -.4)),                        # the muzzle against his chest
            key(1.0, T(-.2, .04, .05, .14), (x + .06, 7.9, 3.02), 'L', b=.05, **st(.4, -.4)),                          # fires
            key(1.06, T(-.3, -.2, -.16, -.08), (2.1, 7.6, 2.0), 'O', b=.15, **st(.4, -.4)),
            key(1.25, T(-.34, -.12, -.1, 0), (2.4, 6.2, 2.4), 'B', b=0, **st(.4, -.4)),
            (1.75, P(C.HL), 'B')], gaze=False, mirror=False)
    for c in out.values():
        for _, d, _e in c['keys']:
            if 'fR' in d and 'fL' in d and 'hp' in d: roll(hv, C, d)
    return out


def victim(C):
    clip, P, both, arm = C.clip, C.P, C.both, C.arm
    fk = dict(ikR=0, ikL=0); kw = dict(hold=True, mirror=False, gaze=False, head=False)
    leg = lambda a, k, f=0, z=.06: dict(thR=(a, 0, z), thL=(a, 0, z), knR=k, knL=k, ftR=f, ftL=f)
    return {
        'vLegs': clip(2.4, [                                                                                   # struck in the chest, over backwards, hangs from his legs
            (0, P(both(-.35, .3, -.4), leg(0, .15), fk, chest=(0, 0, 0), _nog=1), 'O'),
            (.17, P(both(-.4, .75, -.5), leg(0, .2)), 'O'),
            (.27, P(both(-1.1, 1.0, -.35), leg(-.35, .25), chest=(.55, 0, 0), waist=(.2, 0, 0), neck=(.2, 0, 0)), 'B'),
            (.45, P(both(-1.8, .95, -.4), leg(-.12, .06), chest=(.1, 0, 0), waist=(.05, 0, 0), neck=(-.1, 0, 0)), 'B'),
            (.8, P(both(-2.6, .55, -.3), leg(0, .04), chest=(-.12, 0, 0), waist=(-.06, 0, 0), neck=(-.2, 0, 0)), 'B'),
            (1.3, P(both(-2.75, .45, -.2), leg(0, .04), chest=(-.16, 0, 0)), 'B'),
            (1.8, P(both(-2.55, .6, -.35), leg(0, .04), chest=(-.08, 0, 0)), 'B'),
            (2.4, P(both(-2.6, .55, -.3), leg(0, .04)), 'B')], **kw),
        'vGrip': clip(1.5, [                                                                                   # caught by the arms he throws up, then hangs from them
            (0, P(both(-.5, .1, -.7), leg(0, .15), fk, _nog=1), 'O'),
            (.2, P(both(-1.2, .06, -.35), leg(-.05, .25), chest=(.08, 0, 0)), 'O'),
            (.34, P(both(-1.45, .06, -.12), leg(-.1, .3), chest=(.05, 0, 0)), 'B'),
            (.55, P(both(-1.3, .06, -.1), dict(thR=(.3, 0, .1), thL=(.1, 0, .1), knR=.7, knL=.9, ftR=.3, ftL=.3), chest=(.12, 0, 0), neck=(.1, 0, 0)), 'B'),
            (.75, P(both(-1.2, .06, -.1), dict(thR=(-.35, 0, .1), thL=(.25, 0, .1), knR=.8, knL=.6), chest=(-.05, 0, 0), neck=(-.1, 0, 0)), 'B'),
            (.95, P(both(-1.2, .06, -.1), dict(thR=(.2, 0, .1), thL=(-.3, 0, .1), knR=.6, knL=.8), chest=(.02, 0, 0)), 'B'),
            (1.5, P(both(-.7, .2, -.4), dict(thR=(0, 0, .1), thL=(0, 0, .1), knR=.5, knL=.5)), 'B')], **kw),
        'vSkew': clip(.9, [                                                                                    # run through, folds round the blades, trails behind them
            (0, P(both(-.35, .95, -.5), leg(-.2, .4), fk, chest=(.3, 0, 0), waist=(.1, 0, 0), neck=(.2, 0, 0), _nog=1), 'O'),
            (.14, P(both(-.6, 1.05, -.5), leg(-.45, .5), chest=(.35, 0, 0)), 'B'),
            (.32, P(both(-.4, 1.0, -.4), leg(.35, .5, .3), chest=(.1, 0, 0), waist=(0, 0, 0), neck=(-.2, 0, 0)), 'B'),
            (.5, P(both(-1.2, 1.1, -.35), leg(.3, .8, .3), chest=(-.1, 0, 0)), 'B'),
            (.9, P(both(-1.6, .9, -.3), leg(-.3, .7, .2), chest=(.2, 0, 0)), 'B')], **kw)}
