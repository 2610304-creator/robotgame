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
GAITS = {
    # stride S (one full cycle, two steps), duty (stance share), contact ahead of the hip, swing lift, toe-off/heel-strike pitch,
    # hip drop and bob, pelvis yaw / list / sway, chest counter-turn, forward lean, arm swing, elbow bend, shoulder abduction
    'walk':   dict(S=3.8, duty=.6, zc=.9, lift=.3, pto=.5, phs=-.22, h0=.07, bob=.05, yaw=.07, lst=.025, sway=.04, cc=.11, lean=.04, dmin=.86,
                   arm=.34, el=(.28, .22), ab=.2, knee=.15),
    'run':    dict(S=7.4, duty=.25, zc=.75, lift=.72, pto=.62, phs=-.05, h0=.14, bob=.06, yaw=.07, lst=.03, sway=.02, cc=.14, lean=.3, tmax=1.1, tland=.6, kmax=1.25,
                   arm=.62, el=(1.4, .15), ab=.22, knee=.3),
    'sprint': dict(S=10.2, duty=.2, zc=.8, lift=.92, pto=.72, phs=-.02, h0=.24, bob=.08, yaw=.08, lst=.03, sway=.015, cc=.16, lean=.32, tmax=.9, tland=.55, kmax=1.2,
                   arm=.95, el=(1.55, .1), ab=.22, knee=.38),
}
HEAVY = {  # slabshot: bigger, slower, wider; arms held out over the drums
    'walk':   dict(S=4.0, duty=.64, lift=.26, h0=.07, bob=.07, yaw=.05, lst=.035, sway=.07, cc=.08, arm=.22, ab=.24, lean=.06),
    'run':    dict(S=8.0, duty=.36, lift=.4, h0=.3, bob=.1, yaw=.03, lst=.03, sway=.04, cc=.05, arm=.45, ab=.26, lean=.14, tmax=.75, tland=.5, kmax=1.05, fx=.14),
    'sprint': dict(S=10.6, duty=.27, lift=.5, h0=.38, bob=.12, yaw=.03, lst=.03, sway=.03, cc=.06, arm=.7, ab=.26, lean=.24, tmax=.68, tland=.5, kmax=1.05, fx=.14),
}


def smooth(x): return x * x * (3 - 2 * x)


def loco(kind, heavy, k, legL=2.79):
    g = dict(GAITS[kind]);
    if heavy: g.update(HEAVY[kind])
    S, beta = g['S'], g['duty']; D = beta * S; zc = g['zc']; zto = zc - D
    N = 24; keys = []
    hipJ = 2.92  # hip joint height above the ground at rest (Chugo units)

    def footq(u):
        """ankle offset, pitch for a foot at local phase u (0 = heel strike)"""
        if u < beta:  # stance: the sole is fixed on the ground while the body moves over it
            a = u / beta; z = zc - D * a
            if a < .12: p = g['phs'] * (1 - smooth(a / .12))
            elif a < .62: p = 0
            else: p = g['pto'] * smooth((a - .62) / .38)
            return foot(-.03 + g.get('fx', 0), z, p)
        s = (u - beta) / (1 - beta)
        f0 = foot(-.03 + g.get('fx', 0), zto, g['pto']); f1 = foot(-.03 + g.get('fx', 0), zc, g['phs'])
        if kind == 'walk':
            zz = f0[2] + (f1[2] - f0[2]) * smooth(min(1, s * 1.08)); yy = g['lift'] * math.sin(PI * s) ** 1.3
            p = g['pto'] * (1 - smooth(min(1, s * 2.5))) - .1 * math.sin(PI * s) + g['phs'] * smooth(s)
        else:  # run swing laid out in joint space (thigh drives forward, knee folds then whips open), ankle from the leg's FK
            a = b = legL / 2; top = legL - g['h0']
            def fk(q):
                # hip keeps extending just after toe-off (rear leg trails), passes vertical at mid-swing, peaks late, paws back to contact
                ph = -.6 + (g['tmax'] + .6) * smooth(min(1, max(0, (q - .14) / .6))) - (g['tmax'] - g['tland']) * smooth(max(0, (q - .74) / .26))
                # knee: folds through early swing (heel rises behind), peaks at mid-swing, stays folded while the thigh drives, opens before contact
                kn = .4 + (g['kmax'] - .4) * smooth(min(1, q / .45)) if q < .6 else g['kmax'] + (.38 - g['kmax']) * smooth(min(1, (q - .6) / .32))
                ps = ph - kn
                return (a * math.sin(ph) + b * math.sin(ps), top - a * math.cos(ph) - b * math.cos(ps))
            A0, A1, A = fk(0), fk(1), fk(s); w = smooth(s)
            zz = A[0] + (1 - w) * (f0[2] - A0[0]) + w * (f1[2] - A1[0])
            yy = max(0, A[1] + (1 - w) * (f0[1] - A0[1]) + w * (f1[1] - A1[1])) - (f0[1] + (f1[1] - f0[1]) * s)
            p = g['pto'] * (1 - smooth(min(1, s * 3.0))) - .2 * math.sin(PI * s) + g['phs'] * smooth(s)  # toe comes up right after push-off
        y0 = f0[1] + (f1[1] - f0[1]) * s
        xo = -.03 + g.get('fx', 0) + .04 * math.sin(PI * s)
        return (xo, y0 + yy, zz, p, 0)

    for i in range(N):
        c = i / N; t = c
        fR = footq(c % 1); fL = footq((c - .5) % 1)
        # hips: walk is highest over the stance foot and lowest at double support; a run is lowest mid-stance, highest in flight
        if kind == 'walk': hy = -g['h0'] + g['bob'] * (.5 - .5 * math.cos(4 * PI * (c - beta / 2 + .5)))
        else: hy = -g['h0'] - g['bob'] * math.cos(4 * PI * (c - beta / 2))
        # stay within reach of the planted foot (no straight-knee pops)
        for f in (fR, fL):  # hip joint sits legL above the rest ankle (only a planted foot limits the hips; a swing foot just reaches)
            if kind != 'walk' and f[1] > .05: continue
            r = .985 * legL
            hy = min(hy, math.sqrt(max(0, r * r - f[2] * f[2])) - legL + f[1])
        # swing foot never tucks closer to the hip than dmin*legL (caps the knee bend: the shin plates must not fold into the thigh)
        if 'dmin' in g:
            dm = g['dmin'] * legL; fx = []
            for f in (fR, fL):
                top = legL + hy; dz = f[2]; d0 = math.sqrt(dz * dz + (top - f[1]) ** 2); w = .08 * legL
                if f[1] > .02 and d0 < dm + w:  # soft limit: eases into dmin instead of a hard stop
                    dn = dm + w * math.exp((d0 - dm - w) / w)
                    if dn > abs(dz): f = (f[0], max(0.0, min(f[1], top - math.sqrt(dn * dn - dz * dz))), f[2], f[3], f[4])
                fx.append(f)
            fR, fL = fx
        cs, sn = math.cos(2 * PI * c), math.sin(2 * PI * c)
        armR = math.cos(2 * PI * (c - .5 - .04)); armL = -armR   # 1 = arm forward (opposite the leg)
        fw = lambda a: max(0, a)
        el0, el1 = g['el']
        pose = dict(
            hp=(g['sway'] * math.sin(2 * PI * (c - .06)), hy, 0),
            hips=(.03 + g['lean'] * .25, -g['yaw'] * cs, g['lst'] * sn),
            waist=(g['lean'] * .35, (g['yaw'] + g['cc']) * .45 * cs, -g['lst'] * .6 * sn),
            chest=(g['lean'] * .45 + .02 * abs(cs), (g['yaw'] + g['cc']) * .55 * cs, -g['lst'] * .4 * sn),
            shR=(-.06 - g['arm'] * armR * (1.15 if armR > 0 else .8), 0, g['ab']), shL=(-.06 - g['arm'] * armL * (1.15 if armL > 0 else .8), 0, g['ab']),
            elR=-(el0 + el1 * fw(armR)), elL=-(el0 + el1 * fw(armL)),
            fR=fR, fL=fL, knR=g['knee'], knL=g['knee'], ikR=1, ikL=1)
        if kind != 'walk' and not heavy:  # run/sprint legs keyed as joint angles (runner key poses), hips set so the stance foot stays on the ground
            fk = run_legs(kind, c)
            for sd in 'RL':
                v = fk.pop('arm' + sd); sw = .55 * g['arm'] * (v - .1) / .65
                pose['sh' + sd] = (-.06 - sw * (1.15 if sw > 0 else .8), 0, g['ab']); pose['el' + sd] = -(g['el'][0] + g['el'][1] * max(0, sw))
            pose.update(fk); pose['hips'] = (0, pose['hips'][1], pose['hips'][2])
            pose['waist'] = (g['lean'] * .8, pose['waist'][1], pose['waist'][2]); pose['chest'] = (g['lean'] * .7, pose['chest'][1], pose['chest'][2])
        keys.append((t, pose, 'B'))
    if kind != 'walk' and not heavy:  # smooth the hip height around the loop (no per-frame jumps)
        ys = [k_[1]['hp'][1] for k_ in keys]; n_ = len(ys)
        for i, (t_, p_, e_) in enumerate(keys):
            y = .25 * ys[i - 1] + .5 * ys[i] + .25 * ys[(i + 1) % n_]
            p_['hp'] = (p_['hp'][0], min(ys[i], y), p_['hp'][2])
    return clip(1.0, keys, loop=True, lag={'el': .03, 'neck': .02}, mirror=False, rate=60) | dict(stride=S * k, kind=kind)


RUNK = {  # stance share, thigh forward at contact / back at toe-off, swing thigh peak, swing knee peak, stance knee give, flight bounce
    'run':    dict(beta=.36, tc=.42, tt=.42, tmax=.8, kmax=1.7, kst=.3, bump=.07),
    'sprint': dict(beta=.3, tc=.45, tt=.48, tmax=.95, kmax=1.8, kst=.34, bump=.09),
}


def run_leg(r, u):
    # one leg at local phase u (0 = foot strike): forward thigh angle phi, knee bend, foot pitch (toe down +), on-ground flag
    b = r['beta']
    if u < b:
        a = u / b
        phi = r['tc'] - (r['tc'] + r['tt']) * a
        kn = .4 + r['kst'] * math.sin(PI * a) - .12 * a
        push = .55 * smooth(max(0, (a - .55) / .45))
        return phi, kn, (phi - kn) + push, True, push
    q = (u - b) / (1 - b)
    phi = -r['tt'] - .1 * math.sin(PI * min(1, q / .3)) * (q < .3) 
    if q >= .15:
        phi = -r['tt'] + (r['tmax'] + r['tt']) * smooth(min(1, (q - .15) / .6)) - (r['tmax'] - r['tc']) * smooth(max(0, (q - .75) / .25))
    kn = .28 + (r['kmax'] - .28) * smooth(min(1, q / .42)) if q < .58 else r['kmax'] + (.4 - r['kmax']) * smooth(min(1, (q - .58) / .38))
    psi = phi - kn; w = smooth(max(0, (q - .55) / .45))  # relaxed foot through the swing, flat (heel a touch first) by contact
    ft = (1 - w) * (.45 * psi + .35 * (1 - smooth(min(1, q / .3)))) + w * (psi - .08)
    return phi, kn, ft, False, 0


def run_legs(kind, c, a=1.395, b=1.395, legL=2.79):
    r = RUNK[kind]
    def height(phi, kn, push):  # hip joint height above the ankle's rest level when that foot is on the ground
        return a * math.cos(phi) + b * math.cos(phi - kn) + push * .55 - legL
    out = {}; hs = []
    for S, u in (('R', c % 1), ('L', (c - .5) % 1)):
        phi, kn, ft, on, push = run_leg(r, u)
        out['th' + S] = (-phi, 0, -.02); out['kn' + S] = kn; out['ft' + S] = ft; out['ik' + S] = 0
        if on: hs.append(height(phi, kn, push))
    if hs: hy = min(hs)
    else:  # flight: arc from the toe-off height to the next strike height
        f = ((c % .5) - r['beta']) / (.5 - r['beta'])
        p0 = run_leg(r, r['beta'] - 1e-4); p1 = run_leg(r, 0)
        h0 = height(p0[0], p0[1], p0[4]); h1 = height(p1[0], p1[1], 0)
        hy = h0 + (h1 - h0) * f + r['bump'] * math.sin(PI * f)
    # arms swing against the legs: an arm is forward while the opposite thigh is forward
    for S, o in (('R', 'L'), ('L', 'R')):
        out['arm' + S] = -out['th' + o][0]
    out['hp'] = (0, hy, 0)
    return out



# ---------------------------------------------------------------- stairs (0.6 m up per metre); in the game 19b puts the feet on the real treads
STAIRS = {
    'stairUp':   dict(S=5.6, duty=.36, zc=1.32, h0=.1, bob=.07, yaw=.09, lst=.05, sway=.05, cc=.15, waist=.13, chest=.2, arm=.62, el=(1.1, .4), ab=.36, lift=.42, slope=.6),
    'stairDown': dict(S=5.0, duty=.4, zc=.42, h0=.28, bob=.08, yaw=.05, lst=.045, sway=.05, cc=.07, waist=-.02, chest=.02, arm=.34, el=(.75, .2), ab=.42, lift=.3, slope=-.6),
}
STAIRS_HEAVY = {
    'stairUp':   dict(S=4.0, duty=.4, zc=.8, h0=.04, bob=.08, yaw=.05, lst=-.04, sway=.08, cc=.06, waist=.08, chest=.17, arm=.4, el=(.5, .3), ab=.36, lift=.34),
    'stairDown': dict(S=4.0, duty=.3, zc=.5, h0=.12, bob=.06, yaw=.03, lst=.055, sway=.08, cc=.04, waist=0, chest=0, arm=.2, el=(.45, .12), ab=.34, lift=.26),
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
        hy = -g['h0'] + g['bob'] * math.cos(4 * PI * (c - beta * (.85 if up else .0) - (0 if up else -.08)))
        for f in (fR, fL):
            r = .985 * legL
            if f[1] < sl * f[2] + .1: hy = min(hy, math.sqrt(max(0, r * r - f[2] * f[2])) - legL + f[1])
        cs, sn = math.cos(2 * PI * c), math.sin(2 * PI * c); armR = math.cos(2 * PI * (c - .46)); armL = -armR
        keys.append((c, dict(
            hp=(g['sway'] * math.sin(2 * PI * (c - .04)), hy, 0),
            hips=((.05 if up else -.02), -g['yaw'] * cs, g['lst'] * sn),
            waist=(g['waist'], (g['yaw'] + g['cc']) * .45 * cs, -g['lst'] * .6 * sn),
            chest=(g['chest'] + .03 * abs(cs), (g['yaw'] + g['cc']) * .55 * cs, -g['lst'] * .4 * sn),
            neck=((-.12 if up else .12), 0, 0),
            shR=(-.06 - g['arm'] * armR * (1.1 if armR > 0 else .75), 0, g['ab']), shL=(-.06 - g['arm'] * armL * (1.1 if armL > 0 else .75), 0, g['ab']),
            elR=-(g['el'][0] + g['el'][1] * max(0, armR)), elL=-(g['el'][0] + g['el'][1] * max(0, armL)),
            fR=fR, fL=fL, knR=.4, knL=.4, ikR=1, ikL=1), 'B'))
    return clip(1.0, keys, loop=True, lag={'el': .03, 'neck': .02}, mirror=False, rate=60) | dict(stride=S * k, kind=kind)


# ---------------------------------------------------------------- stances
STAND = dict(hp=(0, -.03, 0), fR=foot(.02, .1, yaw=.12), fL=foot(.02, -.08, yaw=.12), shR=(-.03, 0, .13), shL=(-.03, 0, .13), elR=-.12, elL=-.12)
# fist stance: side R is the rear side (power hand); hips turned so R sits back, fists up by the chin
HS = dict(hp=(0, -.26, 0), hips=(0, .18, 0), waist=(.04, .04, 0), chest=(.18, .1, 0),
          shR=(-1.15, 0, .12), elR=-2.0, shL=(-1.22, 0, .1), elL=-2.0,
          fR=foot(.3, -.78, yaw=.45), fL=foot(.2, .58, yaw=.12))
def _n(a):
    l = math.sqrt(sum(x * x for x in a)); return [x / l for x in a]


def _x(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def aim(S, u, f):
    """an arm from two directions in chest space (x out, y up, z front): upper arm u, forearm f"""
    u = _n(u); f = _n(f); c = sum(a * b for a, b in zip(u, f))
    Y = [-a for a in u]; Z = _n([f[i] - c * u[i] for i in range(3)]); X = _x(Y, Z)   # the elbow bends towards +Z
    return {'sh' + S: (math.atan2(-Z[1], Z[2]), math.asin(max(-1, min(1, Z[0]))), math.atan2(-Y[0], X[0])), 'el' + S: (-math.acos(max(-1, min(1, c))), 0, 0)}


# how each character stands (idle) and waits in a fight: legs wide with the toes out, hips and shoulders turned against each other,
# the arms clear of the body and each with something to do (nothing half bent), pushed far enough to read at game size
HERO = P(dict(hp=(0, -.20, .03), hips=(0, .22, 0), waist=(-.03, .05, 0), chest=(-.10, .16, 0), neck=(.02, -.10, 0), head=(.10, -.32, 0),
              fR=foot(.60, -.45, yaw=.65), fL=foot(.52, .42, yaw=.18)), aim('R', (.55, -.83, -.10), (.50, -.83, .24)), aim('L', (.48, -.87, .06), (.42, -.84, .36)))
HEROF = P(dict(hp=(0, -.42, .05), hips=(0, .32, 0), waist=(.02, .08, 0), chest=(.02, .22, 0), neck=(.02, -.10, 0), head=(.02, -.38, 0),
               fR=foot(.62, -.75, yaw=.75), fL=foot(.45, .70, yaw=.1)), aim('R', (.50, -.62, -.62), (-.15, .05, 1)), aim('L', (.42, -.42, .80), (-.12, .80, .58)))
THUG = P(dict(hp=(.20, -.22, 0), hips=(0, -.15, .13), waist=(.02, 0, -.08), chest=(.05, -.05, -.16), neck=(-.02, 0, .05), head=(-.10, .15, .12),
              fR=foot(.10, -.05, yaw=.25), fL=foot(.70, .40, yaw=.65)), aim('R', (.60, -.78, .0), (-.30, -.35, .88)), aim('L', (.45, -.88, .05), (.15, -.95, .28)))
THUGF = P(dict(hp=(0, -.40, .02), hips=(0, .20, 0), waist=(.17, .02, 0), chest=(.34, .03, 0), neck=(-.30, 0, 0), head=(-.22, -.18, 0),
               fR=foot(.66, -.50, yaw=.65), fL=foot(.60, .35, yaw=.3)), aim('R', (.70, -.62, -.25), (.15, .10, .98)), aim('L', (.60, -.40, .68), (-.10, .35, .93)))
VILLAIN = P(dict(hp=(0, -.28, 0), hips=(0, .14, 0), waist=(0, 0, 0), chest=(0, .08, 0), neck=(.08, -.04, 0), head=(.20, -.20, 0),
                 fR=foot(.80, -.35, yaw=.5), fL=foot(.74, .40, yaw=.3)), aim('R', (.50, -.86, .05), (.50, -.76, .42)), aim('L', (.50, -.86, .05), (.50, -.76, .42)))
# blade stance: lead side R forward, low and wide, blades crossed in an X in front of the chest
SB = dict(hp=(0, -.3, 0), hips=(0, -.15, 0), waist=(.06, .05, 0), chest=(.18, .25, 0),
          shR=(-1.15, 0, -.5), elR=-1.0, shL=(-1.15, 0, -.5), elL=-1.0,
          fR=foot(.14, .55, yaw=.05), fL=foot(.14, -.5, yaw=.4))


def heel(f, p):
    """lift the heel of a planted foot (pivot on its toe)"""
    return foot(f[0], f[2], p, f[4])


def hero_moves(hv):
    C = {}
    hs = HS
    fRr = hs['fR']
    C['jab'] = clip(.3, [
        (0, P(hs), 'O'),
        (.05, dict(hips=(0, .3, 0), chest=(.2, .36, 0), shR=(-.98, 0, .18), elR=-2.2, hp=(0, -.14, -.05)), 'I'),
        (.09, dict(hips=(0, -.14, 0), waist=(.1, -.22, 0), chest=(.35, -.55, 0), shR=(-1.62, 0, .02), elR=-.04, shL=(-1.28, 0, .06), elL=-2.2,
                   hp=(0, -.17, .13), fR=heel(fRr, .35)), 'L'),
        (.15, dict(chest=(.33, -.62, 0), shR=(-1.57, 0, .0), elR=-.1), 'IO'),
        (.3, P(hs), 'B')], lag={'el': .012, 'chest': -.01, 'hips': -.02})
    C['cross'] = clip(.36, [
        (0, P(hs), 'O'),
        (.08, dict(hips=(0, .34, 0), chest=(.18, .45, 0), shR=(-1.0, 0, .2), elR=-2.2, hp=(-.03, -.15, -.06)), 'I'),
        (.12, dict(hips=(0, -.3, 0), waist=(.12, -.3, 0), chest=(.38, -.72, 0), shR=(-1.62, 0, -.02), elR=-.03, shL=(-1.3, 0, .08), elL=-2.2,
                   hp=(.05, -.2, .2), fR=heel(fRr, .55)), 'L'),
        (.2, dict(chest=(.36, -.78, 0), shR=(-1.56, 0, -.04), elR=-.12), 'IO'),
        (.36, P(hs), 'B')], lag={'el': .015, 'chest': -.012, 'hips': -.025})
    C['hook'] = clip(.42, [
        (0, P(hs), 'O'),
        (.1, dict(hips=(0, .32, 0), chest=(.15, .65, 0), shR=(-1.25, 0, 1.05), elR=-1.4, hp=(.06, -.16, 0)), 'I'),
        (.13, dict(hips=(0, .05, 0), chest=(.25, .05, 0), shR=(-1.5, 0, .6), elR=-1.32), 'L'),
        (.15, dict(hips=(0, -.3, 0), waist=(.1, -.35, 0), chest=(.3, -.85, 0), shR=(-1.55, 0, -.3), elR=-1.25, hp=(-.06, -.19, .08), fR=heel(fRr, .5),
                   fL=foot(-.02, .42, yaw=.35)), 'O'),
        (.24, dict(chest=(.3, -.98, 0), shR=(-1.5, 0, -.45), elR=-1.3), 'IO'),
        (.42, P(hs), 'B')], lag={'el': .015, 'chest': -.01})
    C['knee'] = clip(.44, [
        (0, P(hs), 'O'),
        (.1, P(both(-1.55, .05, -.5), chest=(.25, 0, 0), hp=(0, -.12, .05), thR=.35, knR=.6, ftR=.2), 'I'),
        (.16, P(both(-1.25, .3, -1.35), ikR=0, thR=(-1.5, 0, .08), knR=1.75, ftR=.35, chest=(.4, 0, 0), hips=(.05, 0, 0), hp=(0, -.02, .16)), 'L'),
        (.25, dict(thR=(-1.45, 0, .08), knR=1.72), 'IO'),
        (.33, P(ikR=1, fR=foot(.06, -.15), thR=-.4, knR=.6, hips=(0, .1, 0), chest=(.3, 0, 0), hp=(0, -.12, .05)), 'B'),
        (.44, P(hs), 'B')], lag={'el': .02})
    C['upper'] = clip(.62, [
        (0, P(hs), 'O'),
        (.14, dict(hp=(0, -.4, -.06), hips=(0, .28, 0), chest=(.42, .36, 0), shR=(.22, 0, .22), elR=-1.9), 'I'),
        (.175, dict(hp=(0, -.2, .06), hips=(0, .0, 0), chest=(.1, 0, 0), shR=(-1.2, 0, .12), elR=-1.65), 'L'),
        (.2, dict(hp=(0, .05, .13), hips=(0, -.16, 0), waist=(-.05, -.15, 0), chest=(-.3, -.4, 0), shR=(-2.8, 0, .05), elR=-1.25,
                  shL=(-1.05, 0, .34), fR=heel(fRr, .5)), 'O'),
        (.32, dict(chest=(-.36, -.46, 0), shR=(-2.92, 0, .08), elR=-1.2), 'IO'),
        (.42, dict(chest=(-.2, -.3, 0), shR=(-2.5, 0, .1), elR=-1.5, shL=(-1.1, 0, .28)), 'B'),
        (.62, P(hs), 'B')], lag={'el': .015, 'chest': -.01, 'hp': -.015})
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
        (.1, dict(ikR=0, thR=(.4, 0, .25), knR=.9, ftR=.2, hips=(0, .35, 0), hp=(0, -.15, -.04)), 'I'),
        (.17, dict(thR=(-.85, 0, .45), knR=.15, ftR=.2, hips=(0, -.55, 0), chest=(.1, -.35, 0), fL=foot(-.02, .42, yaw=.5), hp=(-.05, -.14, .05)), 'O'),
        (.26, dict(thR=(-.95, 0, .5), knR=.25), 'B'),
        (.36, P(ikR=1, fR=foot(.08, -.38, yaw=.3), thR=0, knR=.3, ftR=0, hips=(0, .1, 0), chest=(.15, 0, 0)), 'B'),
        (.46, P(hs), 'B')], lag={'el': .02})
    C['smash'] = clip(.7, [
        (0, P(hs), 'O'),
        (.16, P(both(-2.6, .14, -1.0), chest=(-.25, 0, 0), waist=(-.1, 0, 0), hp=(0, -.06, -.06)), 'B'),
        (.24, P(both(-3.05, .12, -.75), chest=(-.38, 0, 0), waist=(-.15, 0, 0), hips=(0, .05, 0), hp=(0, .0, .05), fR=foot(.08, .05, y=.3)), 'I'),
        (.32, P(both(-.95, .06, -.2), chest=(.75, 0, 0), waist=(.3, 0, 0), neck=(-.35, 0, 0), hips=(0, -.05, 0), hp=(0, -.36, .2),
                fR=foot(.08, .62, yaw=.05)), 'O'),
        (.42, P(both(-.82, .08, -.25), chest=(.82, 0, 0)), 'B'),
        (.52, P(both(-.95, .1, -.5), chest=(.6, 0, 0), hp=(0, -.36, .15)), 'B'),
        (.62, dict(fR=foot(.08, -.2, y=.2), hp=(0, -.2, .05)), 'B'),
        (.7, P(hs), 'B')], lag={'el': .02, 'chest': -.01})
    C['stomp'] = clip(.56, [
        (0, P(hs), 'O'),
        (.17, P(ikR=0, thR=(-1.5, 0, .05), knR=2.0, ftR=.3, chest=(.35, 0, 0), hips=(0, 0, 0), hp=(0, .0, 0), **both(-.5, .45, -1.0)), 'I'),
        (.25, P(ikR=1, fR=foot(.06, .48), chest=(.6, 0, 0), hp=(0, -.3, .12), **both(-.3, .5, -.8)), 'O'),
        (.38, dict(chest=(.55, 0, 0), hp=(0, -.27, .1)), 'B'),
        (.47, dict(fR=foot(.08, -.1, y=.22), hp=(0, -.18, 0)), 'B'),
        (.56, P(hs), 'B')], lag={'el': .02})
    C['drive'] = clip(.62, [
        (0, P(hs), 'O'),
        (.15, dict(hp=(0, -.34, -.06), chest=(.3, .55, 0), waist=(.1, .2, 0), shR=(.45, 0, .25), elR=-1.75, shL=(-1.35, 0, .2), elL=-1.5), 'I'),
        (.22, dict(hp=(0, .08, .26), hips=(0, -.2, 0), waist=(.05, -.3, 0), chest=(.2, -.75, 0), shR=(-1.62, 0, .06), elR=-.04,
                   shL=(-.7, 0, .5), elL=-1.5, fR=heel(fRr, .6)), 'O'),
        (.32, dict(chest=(.22, -.82, 0), hp=(0, .02, .22)), 'IO'),
        (.44, dict(chest=(.15, -.35, 0), shR=(-1.2, 0, .1), elR=-.6, hp=(0, -.14, .08), fR=fRr), 'B'),
        (.62, P(hs), 'B')], lag={'el': .015, 'chest': -.012, 'hp': -.02})
    C['front'] = clip(.52, [
        (0, P(hs), 'O'),
        (.11, dict(ikR=0, thR=(-1.4, 0, 0), knR=2.0, ftR=0, chest=(-.05, 0, 0), hp=(0, -.06, -.04)), 'I'),
        (.17, dict(thR=(-1.6, 0, 0), knR=.05, ftR=-.5, chest=(-.35, 0, 0), hp=(0, -.04, -.1), **both(.3, .4, -.9)), 'O'),
        (.28, dict(thR=(-1.55, 0, 0), knR=.15), 'B'),
        (.38, P(ikR=1, fR=foot(.08, -.3), thR=0, knR=.3, ftR=0, chest=(.1, 0, 0), hp=(0, -.12, 0)), 'B'),
        (.52, P(hs), 'B')], lag={'el': .02})
    C['air'] = clip(.6, [
        (0, P(both(-.5, .4, -1.2), ikR=0, ikL=0, thR=-1.2, knR=1.8, ftR=0, thL=-1.0, knL=1.6, ftL=0, chest=(.1, 0, 0), hp=(0, 0, 0)), 'I'),
        (.1, P(both(.55, .6, -.5), thR=-1.45, knR=.05, ftR=-.4, thL=-1.3, knL=2.1, chest=(-.2, 0, 0)), 'B'),
        (.45, dict(thR=-1.4, knR=.12), 'B'),
        (.6, dict(thR=-1.2, knR=.5, chest=(-.1, 0, 0)), 'B')], lag={'el': .02})
    if hv:  # slabshot keeps its arms wider (drums), its feet wider apart and its knees less folded (knee frames)
        for n in ('jab', 'cross', 'hook', 'drive', 'upper'):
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
    FLAT = -1.45   # forearm twist that lays the blade flat when the arm is out to the side or forward
    C['slashL'] = clip(.56, [
        (0, P(sb), 'O'),
        (.14, P(arm('R', -1.25, 1.2, -.12, tw=FLAT), arm('L', -1.3, -.75, -.4, tw=-FLAT * .6), hp=(.06, -.38, -.05), hips=(0, .25, 0), waist=(.05, .4, 0),
                chest=(.12, .95, 0)), 'I'),
        (.2, P(arm('R', -1.45, .35, -.08, tw=FLAT), arm('L', -1.35, .2, -.25, tw=-FLAT), hips=(0, -.05, 0), waist=(.08, 0, 0), chest=(.2, .05, 0),
               hp=(0, -.42, .06)), 'L'),
        (.28, P(arm('R', -1.4, -.6, -.06, tw=FLAT), arm('L', -1.25, 1.15, -.1, tw=-FLAT), hips=(0, -.35, 0), waist=(.1, -.45, 0), chest=(.25, -1.05, 0),
                hp=(-.06, -.44, .12), fL=heel(fLr, .4)), 'O'),
        (.38, P(arm('R', -1.3, -.75, -.15, tw=FLAT), arm('L', -1.15, 1.3, -.15, tw=-FLAT), chest=(.25, -1.15, 0)), 'IO'),
        (.56, P(sb), 'B')], lag={'el': .015, 'chest': -.01, 'hips': -.02})
    C['slashDown'] = clip(.8, [
        (0, P(sb), 'O'),
        (.14, P(both(.35, .25, -.35), hp=(0, -.55, 0), chest=(.45, 0, 0), fL=heel(fLr, .3)), 'B'),
        (.24, P(both(-1.8, .2, -.3), ikR=0, ikL=0, thR=(-.6, 0, .12), knR=1.1, ftR=.2, thL=(-.4, 0, .12), knL=1.0, ftL=.3, hp=(0, -.1, 0),
                chest=(-.1, 0, 0), hips=(0, 0, 0)), 'B'),
        (.4, P(both(-2.85, .15, -.25), chest=(-.35, 0, 0), waist=(-.12, 0, 0), thR=(-.7, 0, .12), knR=1.25, thL=(-.75, 0, .12), knL=1.3), 'I'),
        (.46, P(both(-.7, .14, -.05), ikR=1, ikL=1, fR=foot(.14, .65), fL=heel(foot(.14, -.6, yaw=.4), .35), chest=(.85, 0, 0), waist=(.35, 0, 0),
                neck=(-.35, 0, 0), hp=(0, -.58, .12), hips=(0, -.1, 0)), 'O'),
        (.6, P(both(-.8, .2, -.15), chest=(.65, 0, 0)), 'B'),
        (.8, P(sb), 'B')], lag={'el': .02, 'chest': -.01})
    # spinning wheel: coil against the turn, then both arms snap out level with the blades lying flat (edges leading) and stay
    # level for the whole turn; the body turns with the facing (the game spins it)
    # both arms the same, mirrored about the line of sight: neither forearm is turned over, the trunk faces straight ahead
    out = dict(shR=(-.12, 0, 1.52), shL=(-.12, 0, 1.52), elR=(0, 0, 0), elL=(0, 0, 0))
    C['sweep'] = clip(.95, [
        (0, P(sb), 'O'),
        (.12, P(arm('R', -1.3, -.42, -.42), arm('L', .35, .5, -1.25), hp=(0, -.46, 0), hips=(0, -.3, 0), waist=(.06, -.15, 0), chest=(.38, -.35, 0),
                fR=foot(.3, .3, yaw=.1), fL=foot(.3, -.3, yaw=.2)), 'I'),
        (.24, P(out, hp=(0, -.42, 0), hips=(0, 0, 0), waist=(.04, 0, 0), chest=(.12, 0, 0), fR=heel(foot(.3, .3, yaw=.1), .2),
                fL=heel(foot(.3, -.3, yaw=.2), .2)), 'L'),
        (.66, P(out, chest=(.12, 0, 0)), 'O'),
        (.78, P(arm('R', -.3, 1.0, -.25), arm('L', -.3, 1.0, -.25), hp=(0, -.36, 0), chest=(.15, 0, 0), fR=foot(.3, .3, yaw=.1),
                fL=foot(.3, -.3, yaw=.2)), 'B'),
        (.95, P(sb), 'B')], lag={'el': .02}, gaze=True)
    C['heart'] = clip(1.0, [
        (0, P(sb), 'O'),
        (.22, P(both(.35, .22, -1.9), hp=(0, -.4, -.12), chest=(.12, .15, 0), hips=(0, .0, 0)), 'I'),
        (.3, P(both(-1.5, -.06, -.02), chest=(.4, 0, 0), waist=(.12, 0, 0), hp=(0, -.5, .26), hips=(0, -.15, 0), fL=heel(fLr, .45)), 'O'),
        (.42, P(both(-2.1, .05, -.1), chest=(-.22, 0, 0), waist=(0, 0, 0), neck=(.15, 0, 0), hp=(0, -.26, .12)), 'B'),
        (.6, P(both(-2.15, .06, -.12), chest=(-.25, 0, 0), hp=(0, -.3, .1)), 'B'),
        (.74, P(both(-2.05, .05, -.1), chest=(-.18, 0, 0), hp=(0, -.27, .1)), 'I'),
        (.86, P(both(-.6, .65, -.95), chest=(.15, 0, 0), neck=(0, 0, 0), hp=(0, -.32, -.12), fL=fLr), 'O'),
        (1.0, P(sb), 'B')], lag={'el': .02, 'chest': -.01})
    C['limb'] = clip(.6, [
        (0, P(sb), 'O'),
        (.18, P(arm('R', .3, .6, -.4), arm('L', -.6, -.5, -.6), hp=(0, -.58, 0), chest=(.45, .6, 0), waist=(.15, .2, 0)), 'I'),
        (.24, P(arm('R', -.7, -.55, -.05, tw=FLAT * .8), arm('L', -.4, .9, -.1, tw=-FLAT * .8), hp=(0, -.86, .08), chest=(.8, -.6, 0), waist=(.3, -.2, 0),
                fL=heel(foot(.14, -1.45, yaw=.3), .7), fR=foot(.16, .62)), 'O'),
        (.34, P(arm('R', -.75, -.7, -.1, tw=FLAT * .8), arm('L', -.45, 1.05, -.12, tw=-FLAT * .8), chest=(.82, -.7, 0)), 'B'),
        (.42, P(arm('R', -.8, -.3, -.3), arm('L', -.6, .6, -.3), hp=(0, -.7, .04), chest=(.55, -.2, 0), fL=heel(foot(.14, -1.2, yaw=.35), .55)), 'B'),
        (.6, P(sb), 'B')], lag={'el': .02, 'chest': -.01})
    C['cleave'] = clip(1.1, [
        (0, P(sb), 'O'),
        (.14, P(both(.2, .2, -.5), hp=(0, -.55, 0), chest=(.45, 0, 0)), 'B'),
        (.3, P(both(-2.3, -.05, -.4), ikR=0, ikL=0, thR=(-.5, 0, .12), knR=1.0, ftR=.2, thL=(-.5, 0, .12), knL=1.0, ftL=.3, hp=(0, .05, 0),
               chest=(-.4, 0, 0), waist=(-.15, 0, 0)), 'B'),
        (.5, P(both(-2.85, -.12, -.3), chest=(-.58, 0, 0), waist=(-.2, 0, 0), neck=(.2, 0, 0), thR=(-.6, 0, .12), knR=1.1, thL=(-.55, 0, .12), knL=1.0), 'I'),
        (.57, P(both(-.55, .35, -.05), ikR=1, ikL=1, fR=foot(.14, .68), fL=heel(foot(.14, -.62, yaw=.4), .4), chest=(1.0, 0, 0), waist=(.45, 0, 0),
                neck=(-.45, 0, 0), hp=(0, -.62, .14)), 'O'),
        (.72, P(both(-.6, .4, -.1), chest=(.95, 0, 0)), 'B'),
        (.86, P(both(-.75, .45, -.25), chest=(.55, 0, 0), waist=(.2, 0, 0), neck=(0, 0, 0), hp=(0, -.45, .08)), 'B'),
        (1.1, P(sb), 'B')], lag={'el': .02, 'chest': -.01})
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
def misc(hv, ty, k=1.0):
    C = {}
    st = STAND if not hv else P(STAND, fR=foot(.1, .1, yaw=.15), fL=foot(.1, -.08, yaw=.15), shR=(-.03, 0, .24), shL=(-.03, 0, .24), hp=(0, -.06, 0))
    # standing, one character each: `a` the pose, then breath (b), a slow weight shift (w) and looks to the sides (y)
    def stand(a, dur, b, w, y, up=0, tilt=0):
        n0 = a['neck']; c0 = a['chest']; h0 = a['hips']; p0 = a['hp']; r0, l0 = a['shR'], a['shL']; hd = a['head']
        def q(sx, br, yw):
            return dict(hp=(p0[0] + sx * w, p0[1] - br * .015 - abs(sx) * .01, p0[2]), hips=(h0[0], h0[1] + sx * .02, h0[2] - sx * tilt),
                        chest=(c0[0] - br * b, c0[1] + sx * .02, c0[2] + sx * tilt), neck=(n0[0] + br * b * .5, n0[1] + yw * .3, n0[2]),
                        head=(hd[0], hd[1] + yw * .7, hd[2]), shR=(r0[0], r0[1], r0[2] + br * up), shL=(l0[0], l0[1], l0[2] + br * up), _nog=1)
        return clip(dur, [(0, P(a, q(0, 0, 0)), 'B'), (dur * .25, q(1, 1, y), 'B'), (dur * .5, q(0, 0, y * .4), 'B'),
                          (dur * .75, q(-1, 1, -y), 'B'), (dur, q(0, 0, 0), 'B')], loop=True, mirror=False, gaze=False, head=False,
                    lag={'chest': .15, 'sh': .25, 'neck': .3, 'head': .35})
    if hv:       # Slabshot, the villain: planted wider than anyone, arms spread, claws open, looking down on the other one
        C['idle'] = stand(VILLAIN, 5.0, .02, .05, .1, up=.03, tilt=.01)
    elif ty == 'speed':  # Chugo, the hero: a wide A, chest up, both fists straight down
        C['idle'] = stand(HERO, 4.5, .03, .02, .12, up=.02)
    else:        # mass-production units, the thugs: leaning on one leg, fist on the hip, head askew
        C['idle'] = stand(THUG, 3.6, .03, .03, .16, up=.015, tilt=.015)
    # fight idle: a light bounce; the hero with the lead arm out and the other fist drawn back, the thugs ducked behind wide low fists
    F = HEROF if ty == 'speed' else THUGF
    def bob(d, sR, sL):
        h = F['hp']; r, l, c0 = F['shR'], F['shL'], F['chest']
        return dict(hp=(h[0], h[1] - d * .04, h[2]), chest=(c0[0] + d * .03, c0[1], c0[2]), shR=(r[0] + sR, r[1], r[2] + d * .015), shL=(l[0] + sL, l[1], l[2] + d * .015))
    C['fight'] = clip(1.0 if ty == 'speed' else .8, [], loop=True, mirror=False, gaze=False, head=False, lag={'el': .05, 'sh': .03})
    D = C['fight']['dur']
    C['fight']['keys'] = [(0, P(F, bob(0, 0, 0)), 'B'), (D * .25, bob(1, .03, .03), 'B'), (D * .5, bob(0, 0, 0), 'B'), (D * .75, bob(1, -.02, .02), 'B'), (D, bob(0, 0, 0), 'B')]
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
    # jump: rising - lead knee drives up, arms swing up loosely; falling - legs reach for the ground, arms out for balance
    C['jumpUp'] = clip(.2, [(0, P(both(-.15, .3, -.75), arm('R', -.55, .3, -.75), arm('L', .25, .3, -.75), ikR=0, ikL=0, thR=-1.05, knR=1.35, ftR=-.3,
                                   thL=.25, knL=.55, ftL=.25, chest=(.08, 0, 0), neck=(-.05, 0, 0), _nog=1), 'B'),
                              (.2, dict(thR=-1.1, knR=1.4), 'B')], hold=True, gaze=False)
    C['jumpUpB'] = clip(.2, [(0, P(C['jumpUp']['keys'][0][1], arm('R', -.35, .38, -.25), arm('L', -.05, .38, -.25)), 'B'),
                               (.2, dict(thR=-1.1, knR=1.4), 'B')], hold=True, gaze=False)
    C['jumpFall'] = clip(.2, [(0, P(both(-.3, .55, -.45), ikR=0, ikL=0, thR=(-.55, 0, .1), knR=.6, ftR=-.15, thL=(-.2, 0, .1), knL=.4, ftL=-.1,
                                     chest=(.05, 0, 0), _nog=1), 'B'), (.2, dict(thR=(-.5, 0, .1)), 'B')], hold=True, gaze=False)
    C['jumpFallB'] = clip(.2, [(0, P(C['jumpFall']['keys'][0][1], both(-.1, .5, -.2)), 'B'), (.2, dict(thR=(-.5, 0, .1)), 'B')], hold=True, gaze=False)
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
    for kind in ('walk', 'run', 'sprint'):
        C[kind] = loco(kind, hv, k, 2.79)
    for kind in STAIRS: C[kind] = stairs(kind, hv, k, 2.79)
    C.update(hero_moves(hv))
    if not hv: C.update(sword_moves())
    C.update(misc(hv, ty, k))
    if not hv and ty == 'speed':
        pass
    return C, k
