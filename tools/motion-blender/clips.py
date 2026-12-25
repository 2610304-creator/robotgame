# Motion clips for the robots, authored as Blender keyframes (bake.py keys them on the IK rig and samples the result).
#
# Channels (game space: robot faces +Z, side R = +x = side 1, side L = -x = side -1):
#   spine 'hips','waist','chest','neck','head': game Euler (x,y,z). x+ bends forward, y+ turns the +x side back, z+ raises the +x side
#   limbs 'shR','elR','thR','knR','ftR' (and ...L): (x, y_out, z_out), stored as (x, q*y_out, q*z_out); a number means (x,0,0)
#       sh x- = arm forward/up, z_out+ = arm out to the side; el x- = bend, el y_out = forearm twist; th x- = leg forward; kn x+ = bend
#   'hp': hips offset (x, y, z); 'fR'/'fL': IK ankle offset from the rest ankle (x_out, y, z, pitch, yaw_out), pitch = foot x (toe down +)
#       distances are in Chugo units (leg 2.79) and scale with the leg length
#   'ikR'/'ikL': 1 = leg follows its foot target (planted feet), 0 = FK thigh/knee/foot
# Attack and hurt clips are authored for the lead side s = +1 (R); the game mirrors them for s = -1.
# Keys: (t, overrides, ease). Unlisted channels hold their previous value. ease shapes the segment from this key to the next:
#   'B' bezier (smooth, eases at turning points), 'L' linear, 'I' accelerate (into an impact), 'O' decelerate, 'IO' slow in/out,
#   'K' overshoot and settle (back), 'C' hold
import math

PI = math.pi
SPINE = ['hips', 'waist', 'chest', 'neck', 'head']
LIMBS = ['sh', 'el', 'th', 'kn', 'ft']
FOOT_TOE, FOOT_HEEL, ANK = .5, .28, .13   # ankle to toe / heel, ankle height (Chugo units)

DEF = dict(hips=(0, 0, 0), waist=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), hp=(0, 0, 0),
           shR=(-.05, 0, .13), shL=(-.05, 0, .13), elR=-.25, elL=-.25, thR=0, thL=0, knR=.2, knL=.2, ftR=0, ftL=0,
           fR=(0, 0, 0, 0, 0), fL=(0, 0, 0, 0, 0), ikR=1, ikL=1)


def foot(x=0, z=0, p=0, yaw=0, y=0):
    """foot target with the sole on the ground: x out, z forward of the rest ankle; pitch p rolls over the toe (p>0, heel up)
    or the heel (p<0, toe up), so the ankle rises as the foot tips"""
    if p > 0:   # pivot on the toe
        ay = ANK * math.cos(p) + FOOT_TOE * math.sin(p); az = FOOT_TOE - FOOT_TOE * math.cos(p) + ANK * math.sin(p)
    elif p < 0:  # pivot on the heel
        q = -p; ay = ANK * math.cos(q) + FOOT_HEEL * math.sin(q); az = FOOT_HEEL * math.cos(q) - ANK * math.sin(q) - FOOT_HEEL
    else:
        ay, az = ANK, 0
    return (x, ay - ANK + y, z + az, p, yaw)


def both(x, zo, e, y=0, tw=0):
    return dict(shR=(x, y, zo), shL=(x, y, zo), elR=(e, tw, 0), elL=(e, tw, 0))


def arm(S, x, zo, e, y=0, tw=0):
    return {'sh' + S: (x, y, zo), 'el' + S: (e, tw, 0)}


def P(*ds, **kw):
    out = {}
    for d in ds: out.update(d)
    out.update(kw)
    return out


def clip(dur, keys, loop=False, lag=None, gaze=True, mirror=True, rate=60, hold=False, head=True):
    return dict(dur=dur, keys=keys, loop=loop, lag=lag or {}, gaze=gaze, mirror=mirror, rate=rate, hold=hold, head=head)


def expand(c):
    """full pose at every key (unlisted channels hold). gaze: the neck leans back against a forward-bent spine and the head takes
    most of the counter-turn (the neck turning or bending far would cut into the chest armour); head: the head keeps level"""
    cur = dict(DEF); out = []
    for t, ov, ease in c['keys']:
        cur = dict(cur); cur.update(ov)
        full = dict(cur)
        nog = ov.get('_nog')
        yaw = sum(full[b][1] for b in ('hips', 'waist', 'chest')); pit = full['waist'][0] + full['chest'][0]
        if c['gaze'] and 'neck' not in ov and not nog:
            n = full['neck']; full['neck'] = (max(-.45, min(.3, n[0] - .55 * pit)), max(-.1, min(.1, -.3 * yaw)), n[2])
        if c.get('head', True) and 'head' not in ov:
            n = full['neck']; tot = pit + n[0]
            hy = max(-.4, min(.4, -.85 * yaw - n[1])) if c['gaze'] and not nog else 0
            full['head'] = (max(-.35, min(.35, -.3 * tot)), hy, -.3 * (full['chest'][2] + full['waist'][2]))
        full.pop('_nog', None)
        out.append((t, full, ease))
    return out


# ---------------------------------------------------------------- locomotion (generated keys, IK feet planted on the ground)
# One model for every gait. Right foot strikes at c = 0, left at c = .5.
# - a planted foot moves back at exactly the body's speed (no skating) and rolls heel - sole - toe
# - the swinging leg is a curve of thigh and knee angles that starts and ends with the speed the planted leg has, so the foot is
#   already moving back when it touches down
# - the body is a spring on the ground (sinks into the standing leg) and a thrown weight in the air (parabola)
# - pelvis: turns with the legs, drops on the free side, shifts over the standing foot; the shoulders turn against it a little later;
#   the chest nods into every landing; the arms drive from the shoulder with the elbow behind the body at the back of the swing
GAITS = {
    # S stride (one cycle, two steps), beta share on the ground, zc strike ahead of the hip, pto / phs toe-off / strike pitch, y0 hip drop, dep sink
    # over the standing leg, bump flight height (walk: rise over the standing leg), th / kn swing knots (share of the swing, angle),
    # yaw / lst / sway pelvis, cc shoulders, lean = (hips, waist, chest), nod, af / ab_ arm swing forward / back, el elbow (mid, more in front, less behind), ab
    'walk':   dict(S=3.9, beta=.6, zc=.9, pto=.72, phs=-.28, y0=-.165, dep=.0, bump=.13, th=((.5, .28), (.8, .56)), kn=((.34, 1.02), (.72, .55)), trail=.0,
                   yaw=.1, lst=.055, sway=.1, cc=.15, lean=(.03, .04, .06), nod=.032, give=.05, af=.46, ab_=.36, a0=.0, el=(.42, .3, .2), ab=.2),
    'run':    dict(S=9.0, beta=.235, zc=.86, pto=.72, phs=-.12, y0=-.2, dep=.185, bump=.115, th=((.13, -.62), (.38, .02), (.66, .98), (.82, .86)), kn=((.16, .86), (.42, 1.58), (.62, 1.3), (.84, .5)), trail=1,
                   yaw=.12, lst=.055, sway=.062, cc=.2, lean=(.1, .17, .19), nod=.058, give=.08, af=.72, ab_=.62, a0=.06, el=(1.42, .28, .3), ab=.24),
    'sprint': dict(S=14.4, beta=.165, zc=.9, pto=.8, phs=-.06, y0=-.21, dep=.18, bump=.18, th=((.12, -.74), (.34, -.12), (.6, 1.12), (.8, 1.0)), kn=((.14, .8), (.38, 1.6), (.58, 1.42), (.82, .55)), trail=1,
                   yaw=.15, lst=.055, sway=.042, cc=.22, lean=(.17, .21, .21), nod=.06, give=.08, af=.95, ab_=.8, a0=.08, el=(1.5, .22, .38), ab=.25),
    # backwards: the run's cousin played the other way round - short steps, toe first, upright, arms open for balance
    'back':   dict(S=5.2, beta=.4, zc=.72, pto=.5, phs=-.08, y0=-.22, dep=.09, bump=.045, th=((.2, -.36), (.5, .24), (.76, .62)), kn=((.3, 1.05), (.6, .95), (.84, .5)), trail=1, rev=1,
                   yaw=.07, lst=.04, sway=.06, cc=.1, lean=(.03, .06, .08), nod=.034, give=.05, af=.36, ab_=.24, a0=-.12, el=(.95, .2, .15), ab=.34),
}
HEAVY = {  # slabshot: wide, short in the air, sinks deep into every step, the trunk rolls over the standing leg; arms held out over the drums
    'walk':   dict(S=3.8, beta=.64, zc=.92, y0=-.2, bump=.15, yaw=.07, lst=.055, sway=.145, cc=.09, lean=(.04, .02, .06), nod=.042, give=.05, af=.3, ab_=.22, el=(.36, .2, .1), ab=.25, fx=.12),
    'run':    dict(S=8.0, beta=.31, zc=.95, pto=.6, phs=-.16, y0=-.24, dep=.2, bump=.07, th=((.16, -.5), (.42, .05), (.7, .84), (.86, .74)), kn=((.2, .62), (.46, 1.08), (.66, .92), (.86, .46)),
                   yaw=.06, lst=.05, sway=.11, cc=.08, lean=(.14, .02, .1), nod=.066, give=.06, af=.5, ab_=.42, a0=.02, el=(1.3, .15, .2), ab=.28, fx=.14),
    'sprint': dict(S=11.2, beta=.225, zc=.95, pto=.68, phs=-.12, y0=-.27, dep=.215, bump=.115, th=((.14, -.58), (.38, -.02), (.66, .92), (.84, .82)), kn=((.18, .62), (.44, 1.12), (.64, .96), (.86, .48)),
                   yaw=.07, lst=.045, sway=.08, cc=.09, lean=(.23, .02, .11), nod=.074, give=.06, af=.68, ab_=.55, a0=.04, el=(1.35, .15, .25), ab=.28, fx=.14),
    'back':   dict(S=5.0, beta=.44, y0=-.17, dep=.04, bump=.03, kn=((.3, .86), (.6, .82), (.84, .5)), sway=.06, lst=.01, yaw=.03, lean=(.06, .02, .06), af=.26, ab_=.18, el=(.8, .15, .1), ab=.3, fx=.06),
}
TH, SH_ = 1.30, 1.49   # thigh and shin (Chugo units)


def smooth(x): return x * x * (3 - 2 * x)


def sink(a): return a + .4 * a * (1 - a)    # share of the stance -> share of the give: the weight drops in fast and is pushed up slowly


def leg_ik(z, h):
    """hip joint -> ankle offset (forward, down): thigh angle (forward +) and knee bend"""
    d = min(math.hypot(z, h), .9995 * (TH + SH_))
    kn = PI - math.acos(max(-1, min(1, (TH * TH + SH_ * SH_ - d * d) / (2 * TH * SH_))))
    return math.atan2(z, h) + math.acos(max(-1, min(1, (TH * TH + d * d - SH_ * SH_) / (2 * TH * d)))), kn


def spline(K, m0, m1):
    """C1 curve through the knots, given end slopes; inner slopes from the neighbours, flat at turning points (no overshoot)"""
    n = len(K); m = [m0] + [0] * (n - 2) + [m1]
    for i in range(1, n - 1):
        a = (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]); b = (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])
        m[i] = 0 if a * b <= 0 else 2 * a * b / (a + b)
    def f(x):
        i = 0
        while i < n - 2 and x > K[i + 1][0]: i += 1
        h = K[i + 1][0] - K[i][0]; t = max(0, min(1, (x - K[i][0]) / h)); t2 = t * t; t3 = t2 * t
        return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * m[i + 1]
    return f


def loco(kind, heavy, k, legL=2.79):
    g = dict(GAITS[kind])
    if heavy: g.update(HEAVY[kind])
    S, beta = g['S'], g['beta']; D = beta * S; fx = g.get('fx', -.03); N = 32

    def hipy(c):
        d = c % .5
        if kind == 'walk':   # over the standing leg like a stilt: highest half way, falls quickly into the next step
            x = 2 * PI * ((d - (beta - .5) / 2) / .5)
            return g['y0'] + g['bump'] * (.5 - .5 * math.cos(x + .3 * math.sin(x)))
        if d < beta: return g['y0'] - g['dep'] * math.sin(PI * sink(d / beta))
        f = (d - beta) / (.5 - beta); return g['y0'] + g['bump'] * 4 * f * (1 - f)

    def stance(u):
        a = u / beta; z = g['zc'] - D * a
        if a < .16: p = g['phs'] * (1 - smooth(a / .16))
        elif a < .45: p = 0
        else: p = g['pto'] * smooth((a - .45) / .55) if kind == 'walk' else g['pto'] * ((a - .45) / .55) ** 1.6
        f = foot(fx, z, p); return f

    def ang(u, c):   # leg angles of the planted foot at local phase u, cycle phase c
        f = stance(u); return leg_ik(f[2], legL + hipy(c) - f[1])
    e = beta * .02
    f0, k0 = ang(beta, beta); fm, km = ang(beta - e, beta - e); f1, k1 = ang(0, 0); fp, kp = ang(e, e); T = 1 - beta
    kt = .45 if g['trail'] else .8
    phi = spline([(0, f0)] + list(g['th']) + [(1, f1)], kt * (f0 - fm) / e * T, .8 * (fp - f1) / e * T)
    knee = spline([(0, k0)] + list(g['kn']) + [(1, k1)], max(-1, min(6, .7 * (k0 - km) / e * T)), max(-4, min(2, (kp - k1) / e * T)))
    r0 = g['pto'] + (f0 - k0); r1 = g['phs'] + (f1 - k1)    # ankle: foot pitch seen from the shin
    rel = spline([(0, r0), (.16, max(r0, .16)), (.5, .02), (.82, -.2), (1, r1)], 0, 0)

    def footq(u, c):
        if u < beta: return stance(u)
        q = (u - beta) / T; a = phi(q); b = knee(q); ps = a - b; p = rel(q) - ps
        z = TH * math.sin(a) + SH_ * math.sin(ps); y = legL + hipy(c) - TH * math.cos(a) - SH_ * math.cos(ps)
        clr = foot(0, 0, p)[1] + (.05 if kind == 'walk' else .1) * math.sin(PI * q) ** .7
        w = .12                                   # toe and heel stay clear of the ground (soft)
        if y < clr + w: y = clr + w * math.exp((y - clr - w) / w) if y > clr - 1 else clr
        s = math.sin(PI * q); y = y if q > .04 else y + (stance(beta)[1] - y) * (1 - q / .04)
        return (fx + (.05 if heavy else .035) * s, y, z, p, 0)

    cs = beta / 2 - .25; keys = []
    for i in range(N):
        t = i / N; c = (beta - t) % 1 if g.get('rev') else t   # backwards: the same circle run the other way, the right foot touching down at t = 0
        fR = footq(c % 1, c); fL = footq((c - .5) % 1, (c - .5) % 1); hy = hipy(c)
        for f, u in ((fR, c % 1), (fL, (c - .5) % 1)):
            if u <= beta: r = .988 * legL; hy = min(hy, math.sqrt(max(0, r * r - f[2] * f[2])) - legL + f[1])
        sg = -1 if g.get('rev') else 1
        s = math.cos(2 * PI * (c - cs)); sl = math.cos(2 * PI * (c - cs - .035 * sg)); st = math.cos(2 * PI * (c - beta / 2)); stl = math.cos(2 * PI * (c - beta / 2 - .05 * sg))
        nod = g['nod'] * math.cos(4 * PI * (c - beta * .62)); gv = g.get('give', 0) * math.cos(4 * PI * (c - beta * .75))    # forearms drop after the landing
        hl, wl, cl = g['lean']; ch = g['yaw'] + g['cc']
        def arm_(x, xl):    # x: 1 = forward; the elbow follows a little later, folds in front and opens behind
            e0, ef, eb = g['el']; a = g['a0'] - (g['af'] * x if x > 0 else g['ab_'] * x)
            return a + gv * .4, -(e0 + (ef * xl if xl > 0 else eb * xl)) + gv, g['ab'] + .05 * max(0, -x)
        aR, eR, oR = arm_(-s, -sl); aL, eL, oL = arm_(s, sl)
        keys.append((t, dict(
            hp=(g['sway'] * st, hy, 0),
            hips=(hl, -g['yaw'] * s, g['lst'] * st),
            waist=(wl + nod * .4, ch * .45 * sl, -g['lst'] * .9 * stl),
            chest=(cl + nod * .6, ch * .55 * sl, -g['lst'] * .7 * stl),
            shR=(aR, 0, oR), shL=(aL, 0, oL), elR=eR, elL=eL,
            fR=fR, fL=fL, knR=.4, knL=.4, ikR=1, ikL=1), 'B'))
    ys = [p['hp'][1] for _, p, _ in keys]                       # where the reach held the hips down: eased in and out, never above
    for i, (t, p, e_) in enumerate(keys):
        w = [ys[(i + d) % N] for d in (-2, -1, 0, 1, 2)]; p['hp'] = (p['hp'][0], min(ys[i], (w[0] + 2 * w[1] + 3 * w[2] + 2 * w[3] + w[4]) / 9), 0)
    return clip(1.0, keys, loop=True, lag={'neck': .02}, mirror=False, rate=60) | dict(stride=S * k, kind=kind)


# ---------------------------------------------------------------- stairs (0.6 m up per metre); in the game 19b puts the feet on the real treads
STAIRS = {
    'stairUp':   dict(S=5.6, duty=.36, zc=1.32, h0=.1, bob=.07, yaw=.09, lst=.05, sway=.05, cc=.15, waist=.13, chest=.2, arm=.62, el=(1.1, .4), ab=.36, lift=.42, slope=.6),
    'stairDown': dict(S=7.2, duty=.21, zc=.8, h0=.27, bob=.0, dep=.14, bump=.1, nod=.06, give=.1, yaw=.09, lst=.055, sway=.06, cc=.13, waist=.03, chest=.07, arm=.48, a0=.14, el=(1.02, .3), ab=.3, lift=.3, slope=-.6),
}
STAIRS_HEAVY = {
    'stairUp':   dict(S=4.0, duty=.4, zc=.8, h0=.04, bob=.08, yaw=.05, lst=-.04, sway=.08, cc=.06, waist=.08, chest=.17, arm=.4, el=(.5, .3), ab=.36, lift=.34),
    'stairDown': dict(S=5.4, duty=.26, zc=.72, h0=.2, bob=.0, dep=.12, bump=.07, nod=.05, give=.06, yaw=.05, lst=.055, sway=.1, cc=.06, waist=.01, chest=.03, arm=.3, el=(.4, .15), ab=.32, lift=.26),
}


def stairs(kind, heavy, k, legL=2.79):
    """a flight at a run, two or three treads a step. Up: the trunk leans into the climb, the lead knee drives high and the foot is set down
    flat, the rear leg straightens and rolls off its toe, the arms pump. Down: upright, knees soft, toe first, arms held wide for balance."""
    g = dict(STAIRS[kind])
    if heavy: g.update(STAIRS_HEAVY[kind])
    S, beta, sl = g['S'], g['duty'], g['slope']; up = sl > 0; zc = g['zc']; zto = zc - beta * S; N = 24; keys = []; fx = .14 if heavy else -.02
    pto = .5 if up else .4

    def footq(u):
        if u < beta:
            a = u / beta; z = zc - beta * S * a
            p = pto * smooth(max(0, (a - .6) / .4)) + (0 if up else .3 * (1 - smooth(min(1, a / .2))))
            f = foot(fx, z, p); return (f[0], f[1] + sl * z, f[2], p, 0)
        s = (u - beta) / (1 - beta); f0 = footq(beta - 1e-6); f1 = footq(0)
        x = s - .6 * math.sin(2 * PI * s) / (2 * PI); e = smooth(min(1, s / .74)) if up else smooth(max(0, (s - .24) / .76))
        p = f0[3] * (1 - smooth(min(1, s * 2.6))) - (.18 if up else .05) * math.sin(PI * s) + f1[3] * smooth(max(0, (s - .5) / .5))
        return (fx + .05 * math.sin(PI * s), f0[1] + (f1[1] - f0[1]) * e + g['lift'] * math.sin(PI * s) ** 1.2, f0[2] + (f1[2] - f0[2]) * x, p, 0)

    for i in range(N):
        c = i / N; fR = footq(c); fL = footq((c - .5) % 1)
        # up: the hips rise over the straightening leg; down: they sink into the landing knee
        if up: hy = -g['h0'] + g['bob'] * math.cos(4 * PI * (c - beta * .85))
        else:   # drops onto the front leg, which gives, and floats a little between two steps
            d = c % .5; f = (d - beta) / (.5 - beta); hy = -g['h0'] - g['dep'] * math.sin(PI * sink(d / beta)) if d < beta else -g['h0'] + g['bump'] * 4 * f * (1 - f)
        im = math.cos(4 * PI * (c - beta * .8)); nod = g.get('nod', 0) * im; gv = g.get('give', 0) * im
        for f in (fR, fL):
            r = .985 * legL
            if f[1] < sl * f[2] + .1: hy = min(hy, math.sqrt(max(0, r * r - f[2] * f[2])) - legL + f[1])
        cs, sn = math.cos(2 * PI * c), math.sin(2 * PI * c); armR = math.cos(2 * PI * (c - .46)); armL = -armR
        keys.append((c, dict(
            hp=(g['sway'] * math.sin(2 * PI * (c - .04)), hy, 0),
            hips=((.05 if up else -.02), -g['yaw'] * cs, g['lst'] * sn),
            waist=(g['waist'] + nod * .4, (g['yaw'] + g['cc']) * .45 * cs, -g['lst'] * .6 * sn),
            chest=(g['chest'] + nod * .6 + .03 * abs(cs) * up, (g['yaw'] + g['cc']) * .55 * cs, -g['lst'] * .4 * sn),
            neck=((-.12 if up else .12), 0, 0),
            shR=(g.get('a0', -.06) - g['arm'] * armR * (1.1 if armR > 0 else .75), 0, g['ab']), shL=(g.get('a0', -.06) - g['arm'] * armL * (1.1 if armL > 0 else .75), 0, g['ab']),
            elR=-(g['el'][0] + g['el'][1] * max(0, armR)) + gv, elL=-(g['el'][0] + g['el'][1] * max(0, armL)) + gv,
            fR=fR, fL=fL, knR=.4, knL=.4, ikR=1, ikL=1), 'B'))
    return clip(1.0, keys, loop=True, lag={'el': .03, 'neck': .02}, mirror=False, rate=60) | dict(stride=S * k, kind=kind)


# ---------------------------------------------------------------- stances
STAND = dict(hp=(0, -.03, 0), fR=foot(.02, .1, yaw=.12), fL=foot(.02, -.08, yaw=.12), shR=(-.03, 0, .13), shL=(-.03, 0, .13), elR=-.12, elL=-.12)
# fist stances: HS side R (the striking one) is the rear side, HL side R is in front; fists up by the chin
HS = dict(hp=(0, -.2, 0), hips=(0, .2, 0), waist=(.04, .04, 0), chest=(.18, .08, 0),
          shR=(-1.15, 0, .12), elR=-2.0, shL=(-1.22, 0, .1), elL=-2.0,
          fR=foot(.26, -.62, yaw=.45), fL=foot(.18, .5, yaw=.12))
HL = P(HS, hips=(0, -.2, 0), waist=(.04, -.04, 0), chest=(.18, .1, 0), fR=foot(.18, .5, yaw=.12), fL=foot(.26, -.62, yaw=.45))
def _n(a):
    l = math.sqrt(sum(x * x for x in a)); return [x / l for x in a]


def _x(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def aim(S, u, f):
    """an arm from two directions in chest space (x out, y up, z front): upper arm u, forearm f"""
    u = _n(u); f = _n(f); c = sum(a * b for a, b in zip(u, f))
    Y = [-a for a in u]; Z = _n([f[i] - c * u[i] for i in range(3)]); X = _x(Y, Z)   # the elbow bends towards +Z
    return {'sh' + S: (math.atan2(-Z[1], Z[2]), math.asin(max(-1, min(1, Z[0]))), math.atan2(-Y[0], X[0])), 'el' + S: (-math.acos(max(-1, min(1, c))), 0, 0)}


# standing: plain and upright, knees straight (hips at full height, both feet level), feet at shoulder width, arms straight down at the sides; the same with an opponent near (fight). The arms
# open only as far as the panels need (door / fender on the elbow of the mass-production units, tank on Slabshot)
_ST = dict(hips=(0, 0, 0), waist=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0))
HERO = P(_ST, hp=(0, 0, 0), shR=(0, 0, .06), elR=-.04, shL=(0, 0, .06), elL=-.04, fR=foot(.12, 0, yaw=.16), fL=foot(.12, 0, yaw=.16))
THUG = P(_ST, hp=(0, 0, 0), shR=(0, 0, .09), elR=-.04, shL=(0, 0, .09), elL=-.04,
         fR=foot(.12, 0, yaw=.18), fL=foot(.12, 0, yaw=.18))
VILLAIN = P(_ST, hp=(0, 0, 0), shR=(0, 0, .09), elR=-.04, shL=(0, 0, .09), elL=-.04, fR=foot(.16, 0, yaw=.18), fL=foot(.16, 0, yaw=.18))
# blade stance: square to the enemy (either foot may be in front), low, blades crossed in an X in front of the chest
SB = dict(hp=(0, -.26, 0), hips=(0, 0, 0), waist=(.06, 0, 0), chest=(.18, 0, 0),
          shR=(-1.15, 0, -.5), elR=-1.0, shL=(-1.15, 0, -.5), elL=-1.0,
          fR=foot(.2, -.55, yaw=.4), fL=foot(.2, .55, yaw=.1))


def heel(f, p):
    """lift the heel of a planted foot (pivot on its toe)"""
    return foot(f[0], f[2], p, f[4])


def hero_moves(hv):
    """The blow starts at the ground: weight onto the driving leg and the hips coiled, the hips fire first, trunk and fist follow, the
    body comes to rest over the braced front leg and settles once before it goes on. Side R strikes. The feet keyed here are the ones
    of an attack on the spot; in the game src/19d-attack-feet.js steps them as far as the body really travels."""
    C = {}
    hs, hl = HS, HL
    fRr, fRl = hs['fR'], hl['fR']
    pv = lambda f, p, yaw: foot(f[0], f[2], p, yaw)
    C['jab'] = clip(.3, [
        (0, P(hl), 'O'),
        (.045, dict(hips=(0, -.06, 0), chest=(.2, .24, 0), shR=(-1.0, 0, .18), elR=-2.2, hp=(-.04, -.25, -.08), fR=foot(.18, .55, -.1, .1, .05)), 'I'),
        (.09, dict(hips=(0, -.4, 0), waist=(.1, -.2, 0), chest=(.32, -.42, 0), shR=(-1.62, 0, .02), elR=-.04, shL=(-1.28, 0, .06), elL=-2.2,
                   hp=(.05, -.28, .2), fR=foot(.18, .62, yaw=.08), fL=heel(hl['fL'], .4)), 'L'),
        (.15, dict(chest=(.31, -.5, 0), hp=(.05, -.31, .22), shR=(-1.57, 0, .0), elR=-.1), 'IO'),
        (.3, P(hl), 'B')], lag={'el': .012, 'chest': -.006, 'hips': -.02})
    C['cross'] = clip(.36, [
        (0, P(hs), 'O'),
        (.07, dict(hips=(0, .42, 0), chest=(.18, .4, 0), shR=(-1.0, 0, .2), elR=-2.2, hp=(.08, -.3, -.14)), 'I'),
        (.12, dict(hips=(0, -.36, 0), waist=(.12, -.3, 0), chest=(.38, -.66, 0), shR=(-1.62, 0, -.02), elR=-.03, shL=(-1.3, 0, .08), elL=-2.2,
                   hp=(-.08, -.26, .26), fR=pv(fRr, .6, -.02), fL=foot(.18, .62, yaw=.1)), 'L'),
        (.2, dict(chest=(.38, -.74, 0), hp=(-.09, -.31, .29), shR=(-1.56, 0, -.04), elR=-.12), 'IO'),
        (.36, P(hs), 'B')], lag={'el': .015, 'chest': -.008, 'hips': -.028})
    C['hook'] = clip(.42, [
        (0, P(hl), 'O'),
        (.09, dict(hips=(0, .1, 0), chest=(.18, .6, 0), shR=(-1.25, 0, 1.05), elR=-1.4, hp=(.12, -.36, .06)), 'I'),
        (.13, dict(hips=(0, -.3, 0), chest=(.25, .1, 0), shR=(-1.5, 0, .6), elR=-1.32, fR=pv(fRl, .25, -.15)), 'L'),
        (.15, dict(hips=(0, -.52, 0), waist=(.1, -.3, 0), chest=(.3, -.68, 0), shR=(-1.55, 0, -.3), elR=-1.25, hp=(-.08, -.24, -.04),
                   fR=pv(fRl, .4, -.4)), 'O'),
        (.24, dict(chest=(.3, -.82, 0), hp=(-.1, -.28, -.05), shR=(-1.5, 0, -.45), elR=-1.3), 'IO'),
        (.42, P(hl), 'B')], lag={'el': .015, 'chest': -.006, 'hips': -.015})
    C['knee'] = clip(.44, [
        (0, P(hs), 'O'),
        (.08, P(both(-1.55, .05, -.5), chest=(.25, 0, 0), hp=(-.05, -.28, .04), ikR=0, thR=.45, knR=.9, ftR=.2, fL=foot(.1, .35, yaw=.3)), 'I'),
        (.16, P(both(-1.25, .3, -1.35), thR=(-1.5, 0, .08), knR=1.75, ftR=.35, chest=(.36, 0, 0), waist=(.04, 0, 0), hips=(-.2, -.16, 0),
                hp=(-.08, .03, .34), fL=foot(.1, .35, .4, .4)), 'L'),
        (.24, dict(thR=(-1.52, 0, .08), knR=1.7, hp=(-.08, .0, .36)), 'IO'),
        (.33, P(ikR=1, fR=foot(.2, -.4, .2), thR=-.2, knR=.6, hips=(0, .1, 0), chest=(.3, 0, 0), hp=(0, -.3, .1), fL=foot(.14, .45, yaw=.2)), 'B'),
        (.44, P(hs), 'B')], lag={'el': .02})
    C['upper'] = clip(.62, [
        (0, P(hs), 'O'),
        (.13, dict(hp=(.1, -.52, -.08), hips=(.05, .36, 0), chest=(.42, .34, 0), shR=(.22, 0, .22), elR=-1.9), 'I'),
        (.175, dict(hp=(.02, -.24, .06), hips=(0, -.1, 0), chest=(.1, 0, 0), shR=(-1.2, 0, .12), elR=-1.65, fR=pv(fRr, .35, .2)), 'L'),
        (.2, dict(hp=(-.06, .02, .2), hips=(-.08, -.34, 0), waist=(-.05, -.15, 0), chest=(-.28, -.32, 0), shR=(-2.8, 0, .05), elR=-1.25,
                  shL=(-1.05, 0, .34), fR=pv(fRr, .75, 0), fL=pv(hs['fL'], .25, .12)), 'O'),
        (.31, dict(chest=(-.34, -.4, 0), hp=(-.06, .05, .22), shR=(-2.92, 0, .08), elR=-1.2), 'IO'),
        (.43, dict(chest=(-.1, -.2, 0), hips=(0, -.05, 0), hp=(0, -.3, .1), shR=(-2.3, 0, .1), elR=-1.5, shL=(-1.1, 0, .28), fR=pv(fRr, .3, .3), fL=hs['fL']), 'B'),
        (.62, P(hs), 'B')], lag={'el': .015, 'chest': -.008, 'hp': -.018, 'hips': -.012})
    C['round'] = clip(.64, [
        (0, P(hs), 'O'),
        (.15, dict(ikR=0, thR=(-.9, 0, .6), knR=1.9, ftR=.3, hips=(0, .5, 0), chest=(.05, .45, 0), hp=(-.08, -.08, 0),
                   fL=foot(-.02, .42, yaw=.5)), 'I'),
        (.25, dict(thR=(-1.55, 0, 1.15), knR=.12, ftR=.4, hips=(0, -.9, 0), waist=(0, -.1, 0), chest=(-.1, -.5, -.45),
                   shR=(-.3, 0, .7), elR=-.6, shL=(-.9, 0, .6), elL=-1.0, hp=(-.15, -.05, 0), fL=foot(-.02, .42, yaw=1.0)), 'O'),
        (.4, dict(thR=(-1.0, 0, .8), knR=1.7, ftR=.3, hips=(0, -.4, 0), chest=(0, -.1, -.15)), 'B'),
        (.52, P(ikR=1, fR=foot(.08, -.4, yaw=.3), thR=0, knR=.3, ftR=0, hips=(0, .1, 0), hp=(0, -.12, 0), fL=foot(-.02, .42, yaw=.3)), 'B'),
        (.64, P(hs), 'B')], lag={'el': .02, 'chest': .01})
    C['lowkick'] = clip(.46, [
        (0, P(hs), 'O'),
        (.09, dict(ikR=0, thR=(.4, 0, .25), knR=1.1, ftR=.2, hips=(0, .3, 0), chest=(.16, .1, 0), hp=(-.06, -.3, -.02), fL=foot(.2, .45, yaw=.4)), 'I'),
        (.17, dict(thR=(-.8, 0, .42), knR=.12, ftR=.2, hips=(0, -.66, .06), waist=(.04, .1, 0), chest=(.14, .0, .05), shR=(-.75, 0, .4), elR=-1.2,
                   shL=(-1.25, 0, .14), fL=foot(.2, .45, .2, .8), hp=(-.16, -.27, .1)), 'O'),
        (.24, dict(thR=(-.86, 0, .24), knR=.2, hips=(0, -.76, .06)), 'B'),
        (.31, dict(thR=(-.7, 0, .2), knR=1.1, hips=(0, -.4, .03), shR=(-1.0, 0, .2), elR=-1.8), 'B'),
        (.38, P(ikR=1, fR=foot(.22, -.45, .15, .3), thR=0, knR=.3, ftR=0, hips=(0, .1, 0), chest=(.18, 0, 0), hp=(0, -.26, .04), fL=foot(.18, .5, yaw=.2)), 'B'),
        (.46, P(hs), 'B')], lag={'el': .02, 'hips': -.012})
    up = .5 if hv else .8
    C['smash'] = clip(.7, [
        (0, P(hs), 'O'),
        (.14, P(both(-2.6, .14, -1.0), chest=(-.2, 0, 0), waist=(-.08, 0, 0), hips=(0, .1, 0), hp=(-.05, -.2, -.1), fR=foot(.2, -.3, .5, .2, .2)), 'B'),
        (.24, P(both(-3.05, .12, -.75), chest=(-.38, 0, 0), waist=(-.15, 0, 0), hips=(-.05, .0, 0), hp=(-.08, .02, .1), fR=foot(.16, .3, .1, .1, up),
                fL=foot(.18, .5, .15, .2)), 'I'),
        (.32, P(both(-.95, .06, -.2), chest=(.75, 0, 0), waist=(.3, 0, 0), neck=(-.35, 0, 0), hips=(.05, -.1, 0), hp=(.02, -.46, .4),
                fR=foot(.18, .75, yaw=.08), fL=foot(.2, .3, .35, .3)), 'O'),
        (.41, P(both(-1.12, .1, -.2), chest=(.8, 0, 0), hp=(.02, -.52, .4)), 'B'),
        (.52, P(both(-1.32, .16, -.5), chest=(.58, 0, 0), hp=(0, -.4, .25), fR=foot(.18, .65, yaw=.1), fL=foot(.24, -.1, .1, .4, .14)), 'B'),
        (.62, dict(hp=(0, -.27, .08), fR=foot(.18, .55, yaw=.12), fL=foot(.26, -.55, yaw=.45)), 'B'),
        (.7, P(hl), 'B')], lag={'el': .02, 'chest': -.01, 'hp': -.015})
    C['stomp'] = clip(.56, [
        (0, P(hs), 'O'),
        (.16, P(fR=foot(.14, .25, -.1, .1, .6 if hv else 1.0), chest=(.12, 0, 0), waist=(0, 0, 0), hips=(-.1, 0, 0), hp=(-.1, .04, .06),
                fL=foot(.18, .5, .25, .2), **both(-.75, .5, -1.0)), 'I'),
        (.25, P(fR=foot(.16, .58), chest=(.6, 0, 0), waist=(.12, 0, 0), hips=(0, -.08, 0), hp=(.06, -.44, .34), fL=foot(.2, .3, .35, .3), **both(-.3, .5, -.8)), 'O'),
        (.34, dict(chest=(.62, 0, 0), hp=(.06, -.5, .35)), 'B'),
        (.45, dict(chest=(.35, 0, 0), hp=(.02, -.32, .18), fL=foot(.24, -.2, .1, .4, .12)), 'B'),
        (.56, P(hl), 'B')], lag={'el': .02, 'hp': -.012})
    C['drive'] = clip(.62, [
        (0, P(hs), 'O'),
        (.07, dict(hp=(0, -.42, -.02), hips=(0, .3, 0), chest=(.34, .3, 0), waist=(.1, .1, 0), shR=(-.4, 0, .22), elR=-1.95, shL=(-1.3, 0, .2), elL=-1.6), 'I'),
        (.14, dict(hp=(0, .24, .16), hips=(-.05, .22, 0), chest=(.16, .5, 0), waist=(.1, .2, 0), shR=(.45, 0, .25), elR=-1.75, shL=(-1.35, 0, .2), elL=-1.5,
                   ikR=0, thR=(-1.15, 0, .08), knR=1.6, ftR=.2, fL=foot(.16, .2, .5, .1, .5)), 'I'),
        (.22, dict(hp=(0, .06, .32), hips=(.08, -.3, 0), waist=(.05, -.3, 0), chest=(.22, -.66, 0), shR=(-1.62, 0, .06), elR=-.04,
                   shL=(-.7, 0, .5), elL=-1.5, thR=(.5, 0, .1), knR=1.0, ftR=.35, fL=foot(.18, .62, yaw=.1)), 'O'),
        (.3, dict(chest=(.26, -.74, 0), hp=(-.03, -.36, .34), thR=(.35, 0, .1), knR=.9), 'IO'),
        (.42, dict(chest=(.18, -.35, 0), hips=(0, -.05, 0), shR=(-1.2, 0, .1), elR=-.6, hp=(0, -.34, .14), ikR=1, thR=0, knR=.3, ftR=0, fR=foot(.26, -.5, .2, .4)), 'B'),
        (.62, P(hs), 'B')], lag={'el': .015, 'chest': -.008, 'hp': -.015, 'hips': -.015})
    # out of the car into the blow (V373, src/18b-transform-attack.js): only the part after the change of shape shows, so the first pose is the tuck
    if not hv:   # over the front in a somersault, tucked up, opens into the straight and slides on in a deep lunge
        tk = P(arm('R', .35, .3, -1.95), arm('L', -1.0, .3, -1.7), ikR=0, ikL=0, thR=(-1.35, 0, .1), knR=1.8, ftR=.2, thL=(-1.2, 0, .1), knL=1.75, ftL=.2,
               chest=(.42, .2, 0), waist=(.18, .05, 0), hp=(0, 0, 0))
        C['tfHit'] = clip(1.3, [
            (0, tk, 'L'), (.5, tk, 'B'),
            (.67, P(arm('R', .5, .3, -1.8), arm('L', -1.4, .15, -.9), hips=(-.1, .3, 0), chest=(-.05, .5, 0), waist=(.02, .2, 0), hp=(0, .1, .1),
                    thR=(.35, 0, .12), knR=1.25, ftR=.35, thL=(-1.15, 0, .1), knL=1.0, ftL=-.1), 'I'),
            (.8, P(arm('R', -1.86, .02, -.04), arm('L', -.35, .5, -1.5), hips=(.08, -.32, 0), waist=(.1, -.3, 0), chest=(.42, -.66, 0), hp=(0, -.5, .34),
                   ikL=1, fL=foot(.2, .82, yaw=.1), thR=(.55, 0, .12), knR=.85, ftR=.35), 'O'),
            (.9, P(chest=(.5, -.74, 0), hp=(-.02, -.62, .38), shR=(-1.8, 0, .0), elR=-.12, ikR=1, fR=foot(.26, -.92, .55, .3)), 'IO'),
            (1.02, P(chest=(.4, -.5, 0), hp=(-.02, -.52, .3), shR=(-1.2, 0, .12), elR=-.5), 'B'),
            (1.3, P(hs), 'B')], lag={'el': .012, 'chest': -.008, 'hips': -.015})
    else:        # rears up, both fists over the head at the top, the whole weight comes down with them
        tk = P(both(-1.5, .34, -1.3), ikR=0, ikL=0, thR=(-.9, 0, .2), knR=1.5, ftR=.1, thL=(-.9, 0, .2), knL=1.5, ftL=.1, chest=(.2, 0, 0), hp=(0, 0, 0))
        C['tfHit'] = clip(1.75, [
            (0, tk, 'L'), (.6, tk, 'B'),
            (.84, P(both(-2.95, .28, -.75), chest=(-.42, 0, 0), waist=(.12, 0, 0), hips=(-.14, 0, 0), thR=(-.38, 0, .06), knR=1.25, thL=(-.38, 0, .06), knL=1.25, hp=(0, .1, 0)), 'I'),
            (1.05, P(both(-1.1, .12, -.2), chest=(.6, 0, 0), waist=(.24, 0, 0), neck=(-.1, 0, 0), hips=(.05, 0, 0), hp=(0, -.42, .16), ikR=1, ikL=1,
                     fR=foot(.42, .55, yaw=.25), fL=foot(.46, -.3, .1, .4)), 'O'),
            (1.15, P(both(-.62, .14, -.12), chest=(.95, 0, 0), waist=(.42, 0, 0), neck=(-.05, 0, 0), hips=(.12, 0, 0), hp=(0, -.56, .16)), 'IO'),
            (1.36, P(both(-.8, .2, -.35), chest=(.72, 0, 0), waist=(.25, 0, 0), neck=(-.05, 0, 0), hips=(.03, 0, 0), hp=(0, -.46, .12)), 'B'),
            (1.75, P(hl), 'B')], lag={'el': .02, 'chest': -.012, 'hp': -.018})
    C['front'] = clip(.52, [
        (0, P(hs), 'O'),
        (.1, dict(ikR=0, thR=(-1.4, 0, 0), knR=2.0, ftR=0, chest=(.14, 0, 0), hips=(.02, .05, 0), hp=(-.08, -.2, -.02), fL=foot(.08, .25, yaw=.3)), 'I'),
        (.17, dict(thR=(-1.42, 0, 0), knR=.05, ftR=-.3 if hv else -.5, chest=(-.2, 0, 0), waist=(-.06, 0, 0), hips=(-.06 if hv else -.22, -.24, 0), hp=(-.1, -.06, .24),
                   fL=foot(.08, .15, .3, .5), **both(.2, .4, -1.1)), 'O'),
        (.25, dict(thR=(-1.4, 0, 0), knR=.12, hp=(-.1, -.09, .28)), 'B'),
        (.33, dict(thR=(-1.1, 0, .05), knR=1.3, chest=(.12, 0, 0), waist=(.04, 0, 0), hips=(0, -.1, 0), hp=(-.04, -.22, .24), fL=foot(.12, .0, yaw=.4)), 'B'),
        (.42, P(ikR=1, fR=foot(.18, .5, yaw=.1), thR=-.4, knR=.4, ftR=0, chest=(.24, 0, 0), hips=(0, -.15, 0), hp=(.02, -.34, .16), fL=foot(.2, -.3, .25, .45)), 'B'),
        (.52, P(hl), 'B')], lag={'el': .02, 'hips': -.01})
    C['air'] = clip(.6, [
        (0, P(both(-.5, .4, -1.2), ikR=0, ikL=0, thR=-1.3, knR=1.8, ftR=0, thL=-.5, knL=1.5, ftL=.2, chest=(.3, 0, 0), hp=(0, 0, 0)), 'I'),
        (.1, P(arm('R', .55, .6, -.6), arm('L', -.6, .7, -1.1), thR=-1.45, knR=.05, ftR=-.3 if hv else -.4, thL=(-.95, 0, .12), knL=1.75, chest=(-.12, .1, 0),
               waist=(-.05, 0, 0), hips=(-.12, -.3, 0)), 'O'),
        (.4, dict(thR=-1.42, knR=.1, chest=(-.16, .1, 0)), 'B'),
        (.6, dict(thR=-1.0, knR=.6, thL=(-.6, 0, .12), knL=1.2, chest=(.05, 0, 0), waist=(0, 0, 0), hips=(0, -.1, 0)), 'B')], lag={'el': .02})
    if hv:
        for t, ov, e in C['smash']['keys']:
            for S in ('shR', 'shL'):
                if S in ov and ov[S][0] < -1.6: ov[S] = (ov[S][0], ov[S][1], .26)
    if hv:  # slabshot keeps its arms wider (drums), its feet wider apart and its knees less folded (knee frames)
        for n in ('jab', 'cross', 'hook', 'drive', 'upper', 'lowkick'):
            for t, ov, e in C[n]['keys']:
                if 'shL' in ov and ov['shL'][0] < -.9: ov['shL'] = (ov['shL'][0], ov['shL'][1], max(ov['shL'][2], .2))
        for n, c in C.items():
            for t, ov, e in c['keys']:
                for S in 'RL':
                    f = ov.get('f' + S)
                    if f: ov['f' + S] = (f[0] + .12, f[1], max(-.38, f[2])) + tuple(f[3:])
                    kv = ov.get('kn' + S)
                    if isinstance(kv, (int, float)) and kv > 1.8: ov['kn' + S] = 1.8
                for b, k in (('hips', .3 if n == 'drive' else .7), ('waist', 0), ('chest', .85)):  # the drums/tank ride the waist: less twist there
                    if b in ov: v = ov[b]; ov[b] = (v[0], v[1] * k, v[2])
    return C


def sword_moves():
    C = {}
    sb = SB; fRf, fLr = sb['fR'], sb['fL']
    pv = lambda f, p, yaw: foot(f[0], f[2], p, yaw)
    FLAT = -1.45   # forearm twist that lays the blade flat when the arm is out to the side or forward
    C['slashL'] = clip(.56, [
        (0, P(sb), 'O'),
        (.13, P(arm('R', -1.25, 1.2, -.12, tw=FLAT), arm('L', -1.3, -.75, -.4, tw=-FLAT * .6), hp=(.12, -.36, -.12), hips=(0, .34, 0), waist=(.05, .34, 0),
                chest=(.12, .9, 0)), 'I'),
        (.2, P(arm('R', -1.45, .35, -.08, tw=FLAT), arm('L', -1.35, .2, -.25, tw=-FLAT), hips=(0, -.18, 0), waist=(.08, 0, 0), chest=(.2, .12, 0),
               hp=(0, -.44, .12), fR=heel(fRf, .3)), 'L'),
        (.28, P(arm('R', -1.4, -.6, -.06, tw=FLAT), arm('L', -1.25, 1.15, -.1, tw=-FLAT), hips=(0, -.45, 0), waist=(.1, -.42, 0), chest=(.25, -.98, 0),
                hp=(-.1, -.46, .26), fR=pv(fRf, .5, .1)), 'O'),
        (.38, P(arm('R', -1.3, -.75, -.15, tw=FLAT), arm('L', -1.15, 1.3, -.15, tw=-FLAT), chest=(.25, -1.08, 0), hp=(-.1, -.42, .24)), 'IO'),
        (.56, P(sb), 'B')], lag={'el': .015, 'chest': -.004, 'hips': -.022})
    C['slashDown'] = clip(.8, [
        (0, P(sb), 'O'),
        (.12, P(both(.55, .46, -.3), hp=(0, -.5, 0), chest=(.45, 0, 0), fL=heel(fLr, .2), fR=heel(fRf, .4)), 'B'),
        (.24, P(both(-1.8, .2, -.3), ikR=0, ikL=0, thR=(-.75, 0, .12), knR=1.2, ftR=.2, thL=(.25, 0, .12), knL=.7, ftL=.4, hp=(0, -.05, 0),
                chest=(-.1, 0, 0), hips=(-.05, 0, 0)), 'B'),
        (.38, P(both(-2.85, .15, -.25), chest=(-.35, 0, 0), waist=(-.12, 0, 0), thR=(-1.2, 0, .12), knR=1.5, thL=(.2, 0, .12), knL=1.3, ftL=.4), 'I'),
        (.46, P(both(-.7, .14, -.05), ikR=1, ikL=1, fR=foot(.2, .7), fL=heel(foot(.24, -.6, yaw=.4), .4), chest=(.85, 0, 0), waist=(.35, 0, 0),
                neck=(-.35, 0, 0), hp=(0, -.55, .14), hips=(.04, -.08, 0)), 'O'),
        (.58, P(both(-.8, .2, -.15), chest=(.65, 0, 0), hp=(0, -.62, .16)), 'B'),
        (.8, P(sb, fR=foot(.2, .55, yaw=.1), fL=foot(.2, -.55, yaw=.4)), 'B')], lag={'el': .02, 'chest': -.01})
    # spinning wheel: coil against the turn, then both arms snap out level with the blades lying flat (edges leading) and stay
    # level for the whole turn; the body turns with the facing (the game spins it)
    # both arms the same, mirrored about the line of sight: neither forearm is turned over, the trunk faces straight ahead
    out = dict(shR=(-.12, 0, 1.52), shL=(-.12, 0, 1.52), elR=(0, 0, 0), elL=(0, 0, 0))
    # the standing foot turns on its ball under him, the other leg is held out and skims round like a compass
    piv, out_ = foot(-.12, .02, .22, .1), foot(1.4, -.1, .12, .35, .05)
    C['sweep'] = clip(.95, [
        (0, P(sb), 'O'),
        (.12, P(arm('R', -1.3, -.42, -.42), arm('L', .35, .5, -1.25), hp=(.02, -.46, 0), hips=(0, -.24, 0), waist=(.06, -.15, 0), chest=(.38, -.35, 0),
                fR=foot(.3, -.35, .2, .2), fL=foot(.2, .35, yaw=.1)), 'I'),
        (.24, P(out, hp=(-.34, -.56, 0), hips=(0, 0, 0), waist=(.04, 0, 0), chest=(.12, 0, 0), fR=out_, fL=piv), 'L'),
        (.6, P(out, chest=(.12, 0, 0), hp=(-.34, -.52, 0)), 'O'),
        (.72, P(arm('R', -.3, 1.0, -.25), arm('L', -.3, 1.0, -.25), hp=(-.05, -.42, 0), chest=(.15, 0, 0), fR=foot(.4, -.3, yaw=.3),
                fL=foot(.1, .3, yaw=.1)), 'B'),
        (.95, P(sb), 'B')], lag={'el': .02}, gaze=True)
    C['heart'] = clip(1.0, [
        (0, P(sb), 'O'),
        (.2, P(both(.35, .22, -1.9), hp=(0, -.42, -.1), chest=(.16, .12, 0), hips=(0, .12, 0), fR=foot(.2, .1, .1, .2, .14), fL=foot(.2, .5, yaw=.1)), 'I'),
        (.3, P(both(-1.5, -.06, -.02), chest=(.44, 0, 0), waist=(.14, 0, 0), hp=(0, -.6, .42), hips=(.04, -.12, 0), fR=foot(.2, .9, yaw=.05),
               fL=foot(.22, -.45, .75, .25)), 'O'),
        (.42, P(both(-2.1, .05, -.1), chest=(-.22, 0, 0), waist=(0, 0, 0), neck=(.15, 0, 0), hips=(0, -.05, 0), hp=(0, -.24, .3), fL=foot(.22, -.4, .4, .3)), 'B'),
        (.6, P(both(-2.15, .06, -.12), chest=(-.25, 0, 0), hp=(0, -.3, .28)), 'B'),
        (.74, P(both(-2.05, .05, -.1), chest=(-.18, 0, 0), hp=(0, -.36, .3)), 'I'),
        (.86, P(both(-.6, .65, -.95), chest=(.15, 0, 0), neck=(0, 0, 0), hp=(0, -.36, -.08), fL=foot(.22, -.6, yaw=.4)), 'O'),
        (1.0, P(sb, fR=foot(.2, .55, yaw=.1), fL=foot(.2, -.55, yaw=.4)), 'B')], lag={'el': .02, 'chest': -.01})
    C['limb'] = clip(.6, [
        (0, P(sb), 'O'),
        (.17, P(arm('R', -.35, .95, -.4), arm('L', -.9, -.3, -.7), hp=(.1, -.56, -.08), hips=(0, .26, 0), chest=(.45, .5, 0), waist=(.15, .16, 0)), 'I'),
        (.24, P(arm('R', -1.85, -.3, -.05, tw=FLAT * .8), arm('L', -.4, .9, -.1, tw=-FLAT * .8), hp=(-.06, -.84, .24), hips=(.05, -.2, 0), chest=(.76, -.52, 0),
                waist=(.28, -.16, 0), fR=foot(.24, -.75, .8, .25), fL=foot(.22, .62, yaw=.1)), 'O'),
        (.34, P(arm('R', -1.8, -.5, -.1, tw=FLAT * .8), arm('L', -.45, 1.05, -.12, tw=-FLAT * .8), chest=(.78, -.62, 0), hp=(-.06, -.86, .26)), 'B'),
        (.43, P(arm('R', -1.5, -.2, -.4), arm('L', -.8, .6, -.3), hp=(0, -.62, .12), chest=(.55, -.2, 0), waist=(.2, -.1, 0), hips=(0, -.1, 0),
                fR=foot(.24, -.75, .5, .3)), 'B'),
        (.6, P(sb), 'B')], lag={'el': .02, 'chest': -.004, 'hips': -.015})
    C['cleave'] = clip(1.1, [
        (0, P(sb), 'O'),
        (.14, P(both(.5, .46, -.3), hp=(0, -.5, 0), chest=(.45, 0, 0), fR=heel(fRf, .4), fL=heel(fLr, .2)), 'B'),
        (.28, P(both(-2.3, -.05, -.4), ikR=0, ikL=0, thR=(-1.0, 0, .12), knR=1.4, ftR=.2, thL=(.1, 0, .12), knL=.8, ftL=.3, hp=(0, .05, 0),
               chest=(-.4, 0, 0), waist=(-.15, 0, 0)), 'B'),
        (.42, P(both(-2.85, -.12, -.3), chest=(-.5, 0, 0), waist=(-.18, 0, 0), neck=(.2, 0, 0), ikR=1, ikL=1, fR=foot(.2, .68), fL=heel(foot(.24, -.62, yaw=.4), .2),
                hp=(0, -.3, .04), thR=0, knR=.3, ftR=0, thL=0, knL=.3, ftL=0), 'B'),
        (.5, P(both(-2.85, -.12, -.3), chest=(-.58, 0, 0), waist=(-.2, 0, 0), hp=(0, -.18, .1)), 'I'),
        (.57, P(both(-.55, .35, -.05), fL=heel(foot(.24, -.62, yaw=.4), .5), chest=(1.0, 0, 0), waist=(.45, 0, 0),
                neck=(-.45, 0, 0), hp=(0, -.64, .2)), 'O'),
        (.72, P(both(-.6, .4, -.1), chest=(.95, 0, 0), hp=(0, -.68, .2)), 'B'),
        (.86, P(both(-.75, .45, -.25), chest=(.55, 0, 0), waist=(.2, 0, 0), neck=(0, 0, 0), hp=(0, -.45, .1)), 'B'),
        (1.1, P(sb, fR=foot(.2, .55, yaw=.1), fL=foot(.2, -.55, yaw=.4)), 'B')], lag={'el': .02, 'chest': -.01})
    # air slam: blades cocked high behind the head on the way up (A), then the landing hit, one knee down (B, time since the hit)
    C['airSlamA'] = clip(.4, [
        (0, P(both(-2.6, .18, -.5), ikR=0, ikL=0, thR=(-.9, 0, .18), knR=1.5, ftR=-.2, thL=(-1.0, 0, .18), knL=1.6, ftL=-.3, chest=(-.3, 0, 0),
              waist=(-.1, 0, 0), neck=(.2, 0, 0), hp=(0, 0, 0)), 'B'),
        (.4, P(both(-2.9, .18, -.35), chest=(-.4, 0, 0), waist=(-.15, 0, 0), thR=(-1.0, 0, .18), knR=1.6), 'B')], hold=True)
    C['airSlamB'] = clip(.6, [
        (0, P(both(-1.05, .12, -.05), ikR=0, ikL=1, thR=(-1.35, 0, .15), knR=2.0, ftR=-.55, fL=foot(.12, -.75, .7), chest=(.85, 0, 0), waist=(.35, 0, 0),
              neck=(-.4, 0, 0), hp=(0, -.95, 0)), 'O'),
        (.12, P(both(-1.0, .14, -.08), chest=(.8, 0, 0), hp=(0, -.9, 0)), 'B'),
        (.6, P(both(-1.0, .16, -.1), chest=(.7, 0, 0), hp=(0, -.85, 0)), 'B')], hold=True)
    return C


# ---------------------------------------------------------------- idle, guard, reactions, landing, air
# ---------------------------------------------------------------- arm cannons of the mass-production units (forearm = barrel); played by src/19e-gun-pose.js
def gun_moves(k):
    """gunLow: weapon out, nothing to shoot at: plain stand, upper arms down, muzzles low. gunCarry: the same on the run, the forearms ride the steps.
    gunAim: braced over the front foot, elbows bent under the shoulders, barrels level. gunMove: the trunk over running legs while it fires: it soaks
    up the steps so that the barrels stay quiet. gunKick: one shot of side R (played as the difference to its first frame).
    Arms of gunAim / gunMove / gunKick are given in the space of the line of fire (z = towards the target), those of gunLow / gunCarry in chest space."""
    C = {}
    low = lambda d=0, o=0: P(aim('R', (.17 + o, -1, .0 + d), (.05, -.52, .85)), aim('L', (.17 + o, -1, .0 + d), (.05, -.52, .85)))
    lv = lambda d=0, r=0: P(aim('R', (.26, -.74 + d, .6), (-.03, 0 + r, 1)), aim('L', (.26, -.74 + d, .6), (-.03, 0 + r, 1)))
    C['gunLow'] = clip(4.0, [(0, P(THUG, low(), chest=(.03, 0, 0), _nog=1), 'B'), (1.0, P(low(-.02, .01), chest=(.012, .02, 0), _nog=1), 'B'),
                             (2.0, P(low(), chest=(.03, 0, 0), _nog=1), 'B'), (3.0, P(low(-.02, .01), chest=(.012, -.02, 0), _nog=1), 'B'),
                             (4.0, P(low(), chest=(.03, 0, 0), _nog=1), 'B')], loop=True, mirror=False, lag={'chest': .1, 'el': .2, 'neck': .15})
    st = P(THUG, lv(), hp=(0, -.17, .04), waist=(.07, 0, 0), chest=(.15, 0, 0), fR=foot(.1, .38, yaw=.12), fL=foot(.14, -.46, yaw=.42))
    C['gunAim'] = clip(2.4, [(0, P(st), 'B'), (1.2, P(lv(-.015), hp=(0, -.185, .045), chest=(.165, 0, 0)), 'B'), (2.4, P(st), 'B')], loop=True, mirror=False)
    N = 16; ca = []; mv = []
    for i in range(N + 1):
        c = i / N; s = math.cos(2 * PI * (c + .13)); b = math.cos(4 * PI * (c - .15))    # s = 1: right leg in front; b = 1: just after a landing
        fa = lambda x: (.2, -1, -.02 - .24 * x + .03 * b)
        fo = lambda x: (.06, -.02 - .1 * b - .06 * x, 1)
        ca.append((c, P(THUG, aim('R', fa(s), fo(-s)), aim('L', fa(-s), fo(s)), _nog=1), 'B'))
        mv.append((c, P(THUG, lv(.03 * b, -.012 * b), waist=(.11 + .02 * b, .05 * s, 0), chest=(.13 + .035 * b, .07 * s, 0)), 'B'))
    C['gunCarry'] = clip(1.0, ca, loop=True, mirror=False, lag={'el': .02})
    C['gunMove'] = clip(1.0, mv, loop=True, mirror=False)
    kc = lambda bk, up: aim('R', (.27, -.8 - bk * .25, .6 - bk), (-.03, up, 1))
    C['gunKick'] = clip(.34, [(0, P(st), 'O'), (.034, P(kc(.36, .17), chest=(.1, .1, 0), waist=(.05, .04, 0), hp=(0, -.19, -.03)), 'O'),
                              (.1, P(kc(.27, .1), chest=(.12, .07, 0), hp=(0, -.2, -.01)), 'B'),
                              (.22, P(kc(-.02, -.02), chest=(.158, -.012, 0), waist=(.072, 0, 0), hp=(0, -.172, .045)), 'B'), (.34, P(st), 'B')], mirror=True)
    return C


def can_fire():
    """Slabshot's shoulder cannon (side R), 1.9 s: a long lunge. The leg under the cannon is stretched far back and dug in, the front knee is bent over its
    foot, one line runs from the rear heel through the trunk to the head; the free fist is thrust out ahead against the weight of the cannon. .7 the shot: he
    is driven back over the rear leg, the chest whips back, the free arm flies out; then he pushes forward into the lunge again and is in the aim at 1.65,
    where the next round starts over at .6. The feet and the tip of the pelvis in the game: `brace` / LUNGE in src/19d-attack-feet.js."""
    st = lambda **k: P(dict(fR=foot(.68, -1.3, yaw=.8), fL=foot(.6, .6, yaw=.2)), **k)
    hold = lambda u=(.06, -.3, .95), f=(-.02, 1, -.1): aim('R', u, f)
    free = lambda u=(.9, -.34, .22), f=(.68, .12, .72): aim('L', u, f)
    aimed = P(VILLAIN, st(), hold(), free(), hp=(-.04, -.84, .34), hips=(.12, .28, 0), waist=(.06, -.06, 0), chest=(-.1, -.14, 0), neck=(-.08, 0, 0), head=(-.08, 0, 0))
    tense = P(aimed, free((.92, -.36, .12), (.64, .1, .76)), hp=(-.04, -.88, .4), hips=(.14, .28, 0))
    return clip(1.9, [
        (0, P(VILLAIN), 'B'),
        (.2, P(aimed, aim('R', (.3, -.7, .6), (.1, .35, .9)), free((.5, -.8, .3), (.0, -.3, .95)), hp=(0, -.34, .1), hips=(.05, .1, 0), waist=(.08, -.05, 0), chest=(.06, -.05, 0)), 'B'),
        (.42, P(aimed, hold((.08, -.34, .94), (-.02, 1, -.06)), hp=(-.04, -.92, .36)), 'B'),
        (.6, P(aimed), 'B'), (.7, P(tense), 'O'),
        (.755, P(aimed, hold((.1, -.24, .97), (-.02, 1, -.1)), free((.97, -.08, .02), (.72, .3, .62)), hp=(.05, -.64, -.26), hips=(-.17, .38, 0), chest=(-.06, -.07, 0), neck=(.06, -.1, 0), head=(.06, -.12, 0)), 'O'),
        (.88, P(aimed, hold(), free((.96, -.2, .06), (.66, .16, .74)), hp=(.05, -.76, -.22), hips=(-.13, .36, 0), chest=(-.06, -.1, 0), neck=(.04, -.06, 0), head=(.02, -.08, 0)), 'B'),
        (1.18, P(aimed, free((.88, -.4, .2), (.62, .02, .78)), hp=(-.04, -.82, .4), hips=(.14, .28, 0)), 'B'),
        (1.42, P(aimed, hp=(-.04, -.85, .34)), 'B'),
        (1.65, P(aimed), 'B'), (1.9, P(aimed, hold((.16, -.62, .77), (.02, .6, .8)), hp=(0, -.5, .1)), 'B')], mirror=False, rate=60, lag={'neck': .02, 'head': .03})


def misc(hv, ty, k=1.0):
    C = {}
    st = STAND if not hv else P(STAND, fR=foot(.1, .1, yaw=.15), fL=foot(.1, -.08, yaw=.15), shR=(-.03, 0, .24), shL=(-.03, 0, .24), hp=(0, -.06, 0))
    # standing, one character each: `a` the pose, then breath (b), a slow weight shift (w) and looks to the sides (y)
    def stand(a, dur, b, w, y, up=0, tilt=0):
        n0 = a['neck']; c0 = a['chest']; h0 = a['hips']; p0 = a['hp']; r0, l0 = a['shR'], a['shL']; hd = a['head']
        def q(sx, br, yw):
            return dict(hp=p0, hips=h0,
                        chest=(c0[0] - br * b, c0[1] + sx * .02, c0[2] + sx * tilt), neck=(n0[0] + br * b * .5, n0[1] + yw * .3, n0[2]),
                        head=(hd[0], hd[1] + yw * .7, hd[2]), shR=(r0[0], r0[1], r0[2] + br * up), shL=(l0[0], l0[1], l0[2] + br * up), _nog=1)
        return clip(dur, [(0, P(a, q(0, 0, 0)), 'B'), (dur * .25, q(1, 1, y), 'B'), (dur * .5, q(0, 0, y * .4), 'B'),
                          (dur * .75, q(-1, 1, -y), 'B'), (dur, q(0, 0, 0), 'B')], loop=True, mirror=False, gaze=False, head=False,
                    lag={'chest': .15, 'sh': .25, 'neck': .3, 'head': .35})
    if hv: C['idle'] = stand(VILLAIN, 5.0, .012, .025, .06, up=.01)
    elif ty == 'speed': C['idle'] = stand(HERO, 4.5, .015, .02, .06, up=.01)
    else: C['idle'] = stand(THUG, 4.0, .015, .025, .08, up=.01)
    C['fight'] = C['idle']
    if not hv and ty != 'speed': C.update(gun_moves(k))
    if hv: C['canFire'] = can_fire()
    # guard (arms come from the game's tuned GUARD table): weight low, feet staggered, a slow sway
    gs = dict(hp=(0, -.28, 0), fR=foot(.1, -.35, yaw=.2), fL=foot(.06, .35, yaw=.05), hips=(0, .1, 0), chest=(.12, -.05, 0))
    C['guard'] = clip(1.6, [(0, P(gs), 'B'), (.8, dict(hp=(.03, -.31, -.02), hips=(0, .13, .01)), 'B'), (1.6, dict(hp=(0, -.28, 0), hips=(0, .1, 0)), 'B')],
                      loop=True, mirror=False)
    # guard shuffle (step-drag): the lead foot steps, then the rear foot follows; both slide back while planted, never crossing
    gk = []; E = 1.3; gs2 = P(gs, fR=foot(.1, -.45, yaw=.2), fL=foot(.06, .45, yaw=.05))
    def sd(u, a0):  # relative z (-E/2..E/2) and lift of a foot that steps during [a0, a0+.3] of the cycle
        a = (u - a0) % 1
        if a < .3: s = smooth(a / .3); return E * (s - .5), math.sin(PI * s) * .14
        return E * (.5 - (a - .3) / .7), 0
    for i in range(16):
        c = i / 16; zL, yL = sd(c, 0); zR, yR = sd(c, .4)
        gk.append((c, P(gs2, fR=foot(.1, -.45 + zR, yaw=.2, y=yR), fL=foot(.06, .45 + zL, yaw=.05, y=yL),
                        hp=(0, -.3 + .02 * math.cos(4 * PI * c), .0)), 'B'))
    C['guardWalk'] = clip(1.0, gk, loop=True, mirror=False) | dict(stride=E / .7 * k)
    # hurt: recoil -> overlap -> recover (authored for 0.4 s; the game stretches it over the hit stun). side R is hit side
    hb = P(HS, hp=(0, -.12, 0))
    C['hurt_head'] = clip(.4, [
        (0, P(hb), 'O'),
        (.06, P(both(.55, .65, -.35), chest=(-.5, .12, 0), waist=(-.2, 0, 0), neck=(-.75, .3, 0), hp=(0, -.06, -.16), fR=heel(HS['fR'], .2)), 'O'),
        (.16, P(both(.25, .5, -.5), chest=(-.38, .2, 0), neck=(-.5, .4, 0), hp=(0, -.12, -.14)), 'B'),
        (.4, P(hb), 'B')], lag={'el': .03, 'neck': .025, 'sh': .015})
    C['hurt_body'] = clip(.4, [
        (0, P(hb), 'O'),
        (.07, P(both(-.8, .22, -1.85), chest=(.75, 0, 0), waist=(.35, 0, 0), neck=(.25, 0, 0), hp=(0, -.36, -.14)), 'O'),
        (.18, P(both(-.75, .22, -1.8), chest=(.62, 0, 0), waist=(.28, 0, 0), neck=(.18, 0, 0), hp=(0, -.32, -.12)), 'B'),
        (.4, P(hb), 'B')], lag={'el': .02, 'neck': .03})
    C['hurt_side'] = clip(.4, [
        (0, P(hb), 'O'),
        (.06, P(both(.25, .85, -.3), chest=(-.1, .8, .25), waist=(0, .3, 0), neck=(-.2, .6, 0), hp=(-.14, -.14, -.05), fL=heel(HS['fL'], .25)), 'O'),
        (.17, P(both(.1, .7, -.45), chest=(-.05, .62, .18), neck=(-.15, .5, 0), hp=(-.12, -.14, -.04)), 'B'),
        (.4, P(hb), 'B')], lag={'el': .03, 'neck': .03, 'sh': .015})
    C['hurt'] = clip(.4, [
        (0, P(hb), 'O'),
        (.06, P(both(.3, .5, -.6), chest=(-.35, 0, 0), waist=(-.15, 0, 0), neck=(-.25, 0, 0), hp=(0, -.12, -.1)), 'O'),
        (.16, P(both(.1, .4, -.75), chest=(-.25, 0, 0), neck=(-.15, 0, 0), hp=(0, -.14, -.08)), 'B'),
        (.4, P(hb), 'B')], lag={'el': .03, 'neck': .03})
    # stun: dazed, guard sagging, the body drifting in a slow circle
    sn = P(HS, hp=(0, -.15, 0), hips=(0, 0, 0), waist=(0, 0, 0), shR=(-1.0, 0, .3), elR=-1.6, shL=(-1.0, 0, .3), elL=-1.6, chest=(.15, 0, 0))
    C['stun'] = clip(1.6, [
        (0, P(sn, chest=(.15, 0, 0), neck=(-.04, 0, 0)), 'B'), (.4, dict(hp=(.05, -.18, .02), chest=(.16, .08, .05), shR=(-.85, 0, .32), neck=(-.04, .04, .02), head=(0, .06, .04), _nog=1), 'B'),
        (.8, dict(hp=(0, -.2, .04), chest=(.17, 0, 0), neck=(-.03, 0, 0), head=(.04, 0, 0), shR=(-.95, 0, .3), shL=(-.85, 0, .32), _nog=1), 'B'),
        (1.2, dict(hp=(-.05, -.18, .02), chest=(.16, -.08, -.05), neck=(-.04, -.04, -.02), head=(0, -.06, -.04), shL=(-1.0, 0, .3), _nog=1), 'B'),
        (1.6, dict(hp=(0, -.15, 0), chest=(.15, 0, 0), neck=(-.04, 0, 0), head=(0, 0, 0), shR=(-1.0, 0, .3), _nog=1), 'B')], loop=True, mirror=False, gaze=False)
    # cast in concrete (V350): concA thrown back by the hit and held fast; concB he gathers his strength, three heaves, each harder than the last, the head down
    # between the shoulders; concC he bursts out of it: trunk up, arms thrown wide, legs apart, then back to the stance. In concA and concB trunk and limbs
    # hardly move against each other, for the set concrete sits on all of them.
    ao = .3 if hv else .42
    ca = P(DEF, st, hp=(0, -.34, -.04), hips=(0, 0, 0), waist=(0, 0, 0), chest=(.06, 0, 0), neck=(0, 0, 0), head=(.05, 0, 0), fR=foot(.34, -.22, yaw=.3), fL=foot(.34, .26, yaw=.2),
           shR=(-.22, 0, ao), shL=(-.22, 0, ao), elR=-.62, elL=-.62, _nog=1)
    C['concA'] = clip(.4, [(0, P(ca), 'B'), (.4, P(ca), 'B')], hold=True, mirror=False, gaze=False, head=False)
    hq = .8 if hv else .36; hd_ = lambda x, y=0, z=0: dict(neck=(x * hq * .15, 0, 0), head=(x * hq * .85, y, z), _nog=1)   # further down the chin meets the bonnet
    C['concB'] = clip(1.2, [
        (0, P(ca), 'B'), (.22, dict(hp=(0, -.40, -.02), **hd_(.42)), 'B'), (.36, dict(hp=(0, -.36, 0), **hd_(.3, .05, .05)), 'B'),
        (.52, dict(hp=(0, -.42, -.02), **hd_(.48, .02, .02)), 'B'), (.66, dict(hp=(0, -.36, 0), **hd_(.24, -.07, -.06)), 'B'),
        (.86, dict(hp=(0, -.46, -.02), **hd_(.55)), 'B'), (1.2, dict(hp=(0, -.44, 0), **hd_(.5)), 'B')], hold=True, mirror=False, gaze=False, head=False)
    ow = .21 if hv else .72 if ty == 'speed' else .92
    wide = dict(shR=(.12, 0, ow), shL=(.12, 0, ow), elR=-.5, elL=-.5)
    C['concC'] = clip(.75, [
        (0, P(ca, hp=(0, -.44, 0), **hd_(.5)), 'O'),
        (.09, P(ca, wide, hp=(0, -.16, .05), waist=(-.05, 0, 0), chest=(-.1 if hv else -.13, 0, 0), neck=(-.12, 0, 0), head=(-.16, 0, 0)), 'O'),
        (.34, P(ca, wide, hp=(0, -.2, .04), waist=(-.04, 0, 0), chest=(-.08 if hv else -.11, 0, 0), neck=(-.1, 0, 0), head=(-.12, 0, 0)), 'B'),
        (.75, P(ca, hp=(0, -.12, 0), chest=(.04, 0, 0), fR=foot(.2, -.1, yaw=.2), fL=foot(.2, .1, yaw=.2), shR=(-.05, 0, .16), shL=(-.05, 0, .16), elR=-.15, elL=-.15), 'B')], hold=True, mirror=False, gaze=False, head=False)
    # dash: lunge forward behind the lead shoulder
    C['dash'] = clip(.45, [
        (0, P(HS), 'I'),
        (.08, P(arm('R', -1.3, .1, -1.7), arm('L', .4, -.3, -.5), chest=(.45, 0, 0), waist=(.2, 0, 0), hp=(0, -.25, .1), ikR=0, ikL=0,
                thR=-1.0, knR=.9, ftR=-.1, thL=.5, knL=.6, ftL=.3), 'B'),
        (.45, P(chest=(.4, 0, 0), thR=-.9, knR=.95, thL=.45, knL=.7), 'B')], hold=True, mirror=False)
    # win: fist up, settle into a proud stance
    C['win'] = clip(1.4, [
        (0, P(STAND), 'O'),
        (.35, P(st, arm('R', -2.9, .35, -.4), arm('L', -.2, -.3 * -1, -.9), chest=(-.12, 0, 0), neck=(-.2, 0, 0), hp=(0, .0, 0)), 'K'),
        (.9, P(arm('R', -2.95, .3, -.3), chest=(-.1, 0, 0)), 'B'),
        (1.4, P(arm('R', -2.9, .35, -.4), chest=(-.12, 0, 0)), 'B')], hold=True, mirror=False, gaze=False)
    # jump, on a clock of the vertical speed (0 = leaving the ground, .5 = the top, 1 = touching down): push off the straight legs, one knee
    # drives up, both fold at the top, then the legs reach for the ground while the arms open. The lead side is R.
    def J(t, aR, aL, tR, tL, sp, e='B', **kw):   # arms (x, out, elbow), legs (thigh, knee, foot), spine (hips, waist, chest) bends
        h_, w_, c_ = sp
        if hv: h_, w_, c_ = h_ + w_ * .8, 0, min(.15, c_ * .7)
        ln = lambda q: ((q[0] * (.85 if hv else 1), 0, .08 if hv else .02), q[1] * (.8 if hv else 1), q[2])
        (a, b, c), (d, g, h) = ln(tR), ln(tL); m = (lambda v: min(.38, v * .8)) if hv else (lambda v: v)   # slabshot's shoulder caps meet the chest beyond .4
        return (t, P(arm('R', aR[0], m(aR[1]), aR[2]), arm('L', aL[0], m(aL[1]), aL[2]), ikR=0, ikL=0, thR=a, knR=b, ftR=c, thL=d, knL=g, ftL=h,
                     hips=(h_, 0, 0), waist=(w_, 0, 0), chest=(c_, 0, 0), **kw), e)
    C['jump'] = clip(1.0, [
        J(0, (-.75, .3, -1.15), (-.55, .3, -1.05), (-.55, .75, .1), (.3, .18, .5), (.04, .0, .02)),
        J(.2, (-.95, .34, -1.3), (.1, .32, -.8), (-1.12, 1.4, .05), (.24, .5, .4), (.06, .05, .08)),
        J(.5, (-.35, .5, -.95), (-.1, .5, -.9), (-.95, 1.35, .0), (-.45, 1.05, .2), (.08, .12, .16)),
        J(.78, (-.2, .62, -.7), (-.05, .62, -.7), (-.6, .72, -.1), (-.3, .62, -.05), (.05, .08, .1)),
        J(1, (-.4, .55, -.75), (-.3, .55, -.75), (-.42, .42, -.12), (-.2, .34, -.1), (.03, .05, .06))], hold=True, mirror=False)
    # a jump off a run: a long leap with the legs split, the rear leg folds through while the lead leg reaches out to land on
    C['leap'] = clip(1.0, [
        J(0, (.6, .28, -1.2), (-.95, .26, -1.6), (-1.1, 1.3, .0), (.55, .3, .6), (.14, .14, .14)),
        J(.3, (.5, .36, -1.1), (-.85, .34, -1.45), (-1.15, 1.15, -.05), (.62, .62, .5), (.14, .15, .16)),
        J(.6, (.2, .46, -1.0), (-.5, .46, -1.2), (-1.05, .85, -.15), (.4, 1.0, .4), (.12, .14, .16)),
        J(1, (-.3, .4, -1.25), (.1, .4, -1.1), (-.7, .5, -.15), (-.05, 1.25, .2), (.1, .12, .14))], hold=True, mirror=False)
    C['jumpB'] = clip(1.0, [(t, P(p, arm('R', *q), arm('L', *q)), e) for (t, p, e), q in zip(C['jump']['keys'],   # blades out: the arms hang wide of the legs
                      [(-.15, .4, -.25), (-.2, .42, -.25), (-.1, .5, -.2), (-.1, .5, -.2), (-.12, .48, -.2)])], hold=True, mirror=False)
    # pulling up out of a run: the lead foot digs in ahead of the body, the trunk stays behind, sinks, comes over the foot, and the rear
    # foot steps up beside it into the standing pose. The feet move back at the speed the game's robot runs out.
    fx_ = .12 if hv else .03; ko = 11.0; zr = lambda t: .1 + (.85 if hv else 1.0) * math.exp(-ko * (t - .06)); bk = (0, 0, 0)
    sp = lambda a, b, c: dict(hips=(a + (b * .8 if hv else 0), 0, 0), waist=(0 if hv else b, 0, 0), chest=((min(.15, c * .7) if hv else c), 0, 0))
    ab = .28 if hv else .3
    fin = P(C['idle']['keys'][0][1]); keep = {q: fin[q] for q in ('hp', 'hips', 'waist', 'chest', 'shR', 'shL', 'elR', 'elL', 'fR', 'fL') if q in fin}
    C['stop'] = clip(.62, [
        (0, P(STAND, sp(.05, .12, .12), arm('R', .2, ab, -1.2), arm('L', -.6, ab, -1.4), hp=(0, -.24, -.05), fR=foot(fx_, zr(.06) + .12, -.3, y=.1), fL=foot(fx_, -1.05, .6)), 'O'),
        (.06, P(sp(-.08, -.02, .02), arm('R', -.1, ab + .04, -1.15), arm('L', -.55, ab + .04, -1.3), hp=(.03, -.34, -.12), fR=foot(fx_, zr(.06), -.24), fL=foot(fx_, -.98, .7, y=.05)), 'O'),
        (.13, P(sp(-.12, -.04, .04), arm('R', -.4, ab + .08, -1.1), arm('L', -.45, ab + .08, -1.1), hp=(.05, -.46, -.14), fR=foot(fx_, zr(.13)), fL=foot(fx_, -.72, .5, y=.16)), 'B'),
        (.24, P(sp(.04, .08, .16), arm('R', -.35, ab + .06, -.95), arm('L', -.35, ab + .06, -.95), hp=(.05, -.42, -.04), fR=foot(fx_, zr(.24)), fL=foot(fx_, -.36, .15, y=.17)), 'B'),
        (.36, P(sp(.05, .07, .12), arm('R', -.1, ab, -.6), arm('L', -.12, ab, -.6), hp=(.02, -.24, .0), fR=foot(fx_, .1), fL=foot(fx_, -.1, 0, y=.03)), 'B'),
        (.62, P(keep), 'B')], hold=True, mirror=False)
    # knees and trunk giving under a landing (blended over standing or running by the game)
    C['dip'] = clip(.1, [(0, P(STAND, sp(.1, .14, .16), arm('R', .1, ab + (.1 if hv else .16), -.75), arm('L', .1, ab + (.1 if hv else .16), -.75), hp=(0, -.6, -.03),
                               fR=foot(.2 if hv else .1, .2, yaw=.12), fL=foot(.2 if hv else .1, -.14, yaw=.12)), 'B'), (.1, dict(hp=(0, -.6, -.03)), 'B')], hold=True, mirror=False)
    # landing (time normalised to the landing stun; the game blends back to moving at 0.62)
    if hv:   # slabshot: wide deep stomp, torso upright, fists in front, head down into the impact
        lp = P(both(-.75, .6, -1.45), fR=foot(.42, .1, yaw=.25), fL=foot(.42, -.1, yaw=.25), chest=(.1, 0, 0), waist=(.05, 0, 0))
        C['land'] = clip(1.0, [(0, P(lp, hp=(0, -.15, 0)), 'O'), (.08, P(hp=(0, -.7, 0), neck=(.3, 0, 0), _nog=1), 'B'),
                               (.25, P(hp=(0, -.66, 0), neck=(.05, 0, 0), _nog=1), 'B'), (.62, P(hp=(0, -.4, 0), chest=(.05, 0, 0)), 'B'),
                               (1.0, P(st), 'B')], mirror=False)
    elif ty == 'speed':  # hero landing: L knee and R fist on the ground, R foot planted, L arm back
        C['land'] = clip(1.0, [
            (0, P(arm('R', -.6, .1, -.5), arm('L', .2, .5, -.4), fR=foot(.06, .55), fL=foot(.08, -.4), hp=(0, -.2, 0), chest=(.3, 0, 0)), 'O'),
            (.08, P(arm('R', -.95, .1, -.05), arm('L', .55, .75, -.45), ikL=0, thL=(-1.55, 0, -.12 * -1), knL=2.3, ftL=-.75, ikR=1, fR=foot(.08, .75),
                    chest=(.8, -.15, 0), waist=(.45, 0, 0), neck=(-.6, 0, 0), hp=(0, -.9, 0), _nog=1), 'B'),
            (.4, P(chest=(.75, -.12, 0), neck=(-.45, 0, 0), hp=(0, -.88, 0), _nog=1), 'B'),
            (.62, P(arm('R', -.6, .15, -.4), arm('L', .2, .5, -.5), ikL=1, fL=foot(.08, -.45), chest=(.4, 0, 0), waist=(.15, 0, 0), hp=(0, -.45, 0)), 'B'),
            (1.0, P(STAND), 'B')], mirror=False)
    else:  # mass-production: both palms on the ground in front
        lp = P(both(-1.2, .22, -.08), fR=foot(.15, .1), fL=foot(.15, -.1))
        C['land'] = clip(1.0, [(0, P(lp, hp=(0, -.2, 0), chest=(.4, 0, 0)), 'O'),
                               (.08, P(chest=(1.0, 0, 0), waist=(.7, 0, 0), neck=(-.7, 0, 0), hp=(0, -.68, 0), _nog=1), 'B'),
                               (.4, P(chest=(.95, 0, 0), hp=(0, -.65, 0), _nog=1), 'B'),
                               (.62, P(both(-.6, .2, -.3), chest=(.4, 0, 0), waist=(.2, 0, 0), hp=(0, -.35, 0)), 'B'),
                               (1.0, P(STAND), 'B')], mirror=False)
    # knocked down (root pitches back in the game): flail, hit the ground, settle; then lying still
    C['down'] = clip(1.0, [
        (0, P(both(-2.3, .6, -.5), ikR=0, ikL=0, thR=(-.7, 0, .15), knR=1.0, ftR=.3, thL=(-.7, 0, .15), knL=1.0, ftL=.3, chest=(-.35, 0, 0),
              neck=(-.45, 0, 0), waist=(-.2, 0, 0), hp=(0, 0, 0), _nog=1), 'B'),
        (.25, P(both(-1.6, .9, -.35), thR=(-.6, 0, .2), knR=.9, thL=(-.5, 0, .2), knL=.8, chest=(-.3, 0, 0), neck=(-.2, 0, 0), _nog=1), 'O'),
        (.36, P(both(-.4, 1.35, -.15), thR=(-.2, 0, .3), knR=.5, thL=(-.25, 0, .3), knL=.4, ftR=.2, ftL=.2, chest=(-.05, 0, 0), neck=(.35, 0, 0),
                waist=(0, .1, 0), _nog=1), 'K'),
        (.55, P(both(-.35, 1.35, -.2), thR=(-.25, 0, .3), knR=.7, thL=(-.25, 0, .3), knL=.4, chest=(-.05, 0, 0), neck=(.3, 0, 0), waist=(0, .15, 0), _nog=1), 'B'),
        (1.0, P(neck=(.28, 0, 0), _nog=1), 'B')], hold=True, mirror=False, gaze=False, head=False)
    C['down_sweep'] = clip(.5, [(0, P(both(-.4, .9, -.3), ikR=0, ikL=0, thR=(-1.55, 0, .25), knR=.25, ftR=0, thL=(-1.55, 0, .25), knL=.25, ftL=0,
                                       chest=(-.6, 0, 0), neck=(.3, 0, 0), _nog=1), 'B'),
                                 (.5, P(both(-.4, 1.2, -.2), thR=(-.9, 0, .3), knR=.4, thL=(-.8, 0, .3), knL=.3, chest=(-.3, 0, 0), _nog=1), 'B')],
                           hold=True, mirror=False, gaze=False, head=False)
    C['down_launch'] = clip(.5, [(0, P(both(-2.7, .7, -.2), ikR=0, ikL=0, thR=(.35, 0, .2), knR=.6, ftR=.2, thL=(.35, 0, .2), knL=.6, ftL=.2,
                                        chest=(-.7, 0, 0), neck=(-.85, 0, 0), _nog=1), 'B'),
                                  (.5, P(both(-2.2, .9, -.3), thR=(.1, 0, .25), knR=.7, thL=(.0, 0, .25), knL=.6, chest=(-.5, 0, 0), neck=(-.5, 0, 0), _nog=1), 'B')],
                            hold=True, mirror=False, gaze=False, head=False)
    C['down_push'] = clip(.5, [(0, P(both(-1.3, .3, -.2), ikR=0, ikL=0, thR=-1.0, knR=.5, ftR=0, thL=-1.0, knL=.5, ftL=0, chest=(.9, 0, 0),
                                      waist=(.4, 0, 0), neck=(.3, 0, 0), _nog=1), 'B'),
                                (.5, P(both(-1.0, .6, -.3), thR=-.7, knR=.6, thL=-.6, knL=.5, chest=(.5, 0, 0), waist=(.2, 0, 0), _nog=1), 'B')],
                          hold=True, mirror=False, gaze=False, head=False)
    # get up (progress 0..1 while the body pitches back upright): roll forward over the legs, push off a hand, rise
    C['getup'] = clip(1.0, [
        (0, P(both(-.35, 1.35, -.2), ikR=0, ikL=0, thR=(-.25, 0, .3), knR=.7, ftR=.2, thL=(-.25, 0, .3), knL=.4, ftL=.2, neck=(.3, 0, 0),
              hp=(0, 0, 0), _nog=1), 'B'),
        (.3, P(arm('R', .5, .45, -.2), arm('L', -.9, .5, -.4), thR=(-1.4, 0, .2), knR=2.1, ftR=.4, thL=(-1.3, 0, .2), knL=1.9, ftL=.4, chest=(.6, 0, 0),
               waist=(.3, 0, 0), neck=(-.2, 0, 0), hp=(0, -.8, 0), _nog=1), 'B'),
        (.7, P(arm('R', -.6, .5, -.25), arm('L', -.7, .55, -.25), thR=(-1.45, 0, .2), knR=2.0, ftR=.4, thL=(-1.45, 0, .2), knL=2.0, ftL=.4,
               chest=(.55, 0, 0), waist=(.3, 0, 0), neck=(-.3, 0, 0), hp=(0, -1.0, 0), _nog=1), 'B'),
        (1.0, P(arm('R', -.4, .3, -.4), arm('L', -.4, .3, -.4), thR=(-.9, 0, .15), knR=1.3, ftR=.2, thL=(-.9, 0, .15), knL=1.3, ftL=.2,
                chest=(.35, 0, 0), waist=(.15, 0, 0), neck=(-.15, 0, 0), hp=(0, -.55, 0), _nog=1), 'B')], mirror=False, gaze=False, head=False)
    return C


def make(skel, ty='speed'):
    hv = skel == 'mixer'
    legL = 3.4 if hv else 2.79; k = legL / 2.79
    C = {}
    for kind in GAITS:
        C[kind] = loco(kind, hv, k, 2.79)
    for kind in STAIRS: C[kind] = stairs(kind, hv, k, 2.79)
    C.update(hero_moves(hv))
    if not hv: C.update(sword_moves())
    C.update(misc(hv, ty, k))
    import climb as cl     # walls (V365)
    C['climb'] = cl.climb(ty, k, clip); C['mantle'] = cl.mantle(ty, k, clip)
    import holds as ho, sys as _s     # paired moves (V374)
    C.update(ho.attack(hv, _s.modules[__name__])); C.update({} if hv else ho.victim(_s.modules[__name__]))   # nobody holds Slabshot
    import legless as ll     # one leg lost (V378)
    C.update(ll.clips(hv, _s.modules[__name__]))
    return C, k
