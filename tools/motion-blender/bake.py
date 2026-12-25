# Key every clip of clips.py on the Blender rig (rig.py: IK legs, FK everything else), evaluate it and write the sampled
# game-space joint angles to motion.json.   python3 bake.py   (bpy module)   ->  then mkjs.py writes src/08i-motion-clips.js
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, rig, clips

FPK = 100.0          # keyframes: frames per second of clip time
FPS = 30             # samples per second for one-shot clips
NLOOP = 32           # samples per cycle for loops
EASE = {'B': ('BEZIER', None), 'L': ('LINEAR', None), 'I': ('CUBIC', 'EASE_IN'), 'O': ('CUBIC', 'EASE_OUT'),
        'IO': ('SINE', 'EASE_IN_OUT'), 'K': ('BACK', 'EASE_OUT'), 'C': ('CONSTANT', None)}
GB = ['hips', 'waist', 'chest', 'neck', 'head'] + [b + S for S in 'RL' for b in ('sh', 'el', 'th', 'kn', 'ft')]


def fcurves(ob):
    a = ob.animation_data.action
    if hasattr(a, 'fcurves'):
        try: return list(a.fcurves)
        except Exception: pass
    out = []
    for L in a.layers:
        for st in L.strips:
            for cb in st.channelbags: out += list(cb.fcurves)
    return out


def vec3(v): return (v, 0, 0) if isinstance(v, (int, float)) else tuple(v)


def key_pose(ob, full, f, k, lag):
    P = ob.pose.bones
    def fr(g): return (f + lag.get(g, 0) * FPK)
    for b in clips.SPINE:
        P[b].rotation_euler = rig.basis_euler(b, vec3(full[b])); P[b].keyframe_insert('rotation_euler', frame=fr(b))
    hp = full['hp']; P['hips'].location = (hp[0] * k, hp[1] * k, hp[2] * k); P['hips'].keyframe_insert('location', frame=fr('hp'))
    for S, q in (('R', 1), ('L', -1)):
        for b in ('sh', 'el', 'th', 'kn', 'ft'):
            x, yo, zo = vec3(full[b + S]); n = b + S
            P[n].rotation_euler = rig.basis_euler(n, (x, q * yo, q * zo)); P[n].keyframe_insert('rotation_euler', frame=fr(b))
        fx, fy, fz, fp, fyaw = full['f' + S]; ik = P['ikFoot' + S]
        ik.location = (q * fx * k, fy * k, fz * k); ik.keyframe_insert('location', frame=fr('f'))
        ik.rotation_euler = (fp, q * fyaw, 0); ik.keyframe_insert('rotation_euler', frame=fr('f'))
        w = float(full['ik' + S])
        for cn, bn in (('IK', 'kn' + S), ('FootRot', 'ft' + S)):
            c = P[bn].constraints[cn]; c.influence = w; c.keyframe_insert('influence', frame=fr('f'))


def group_of(path):
    """lag group of an fcurve data path"""
    if 'ikFoot' in path or 'constraints' in path: return 'f'
    b = path.split('"')[1]
    if b == 'hips' and path.endswith('location'): return 'hp'
    return b.rstrip('RL') if b not in clips.SPINE else b


def bake_clip(ob, c, k):
    ob.animation_data_clear()
    for pb in ob.pose.bones: pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
    keys = clips.expand(c); dur = c['dur']; lag = c['lag']
    reps = (-1, 0, 1) if c['loop'] else (0,)
    eases = {}
    for m in reps:
        for i, (t, full, e) in enumerate(keys):
            if c['loop'] and m != 0 and abs(t - dur) < 1e-6 and m == 1: continue
            f = (t + m * dur) * FPK
            key_pose(ob, full, f, k, lag); eases[round(f, 3)] = e
    for fc in fcurves(ob):
        g = group_of(fc.data_path); sh = lag.get(g, 0) * FPK
        for kp in fc.keyframe_points:
            e = eases.get(round(kp.co[0] - sh, 3), 'B'); it, es = EASE[e]
            kp.interpolation = it
            if es: kp.easing = es
        fc.update()
    n = NLOOP if c['loop'] else int(round(dur * FPS)) + 1
    ts = [dur * i / n for i in range(n)] if c['loop'] else [min(dur, i / FPS) for i in range(n)]
    data = []; prev = None; sc = bpy.context.scene
    for t in ts:
        f = t * FPK; sc.frame_set(int(math.floor(f)), subframe=f - math.floor(f))
        r, _ = rig.read_game(ob, GB, prev); prev = r
        hp = ob.pose.bones['hips'].location
        row = []
        for b in GB: row += [r[b][0], r[b][1], r[b][2]]
        row += [hp[0], hp[1], hp[2]]
        data.append([round(v, 4) for v in row])
    out = dict(dur=dur, loop=c['loop'], mirror=c['mirror'], hold=c['hold'], rate=c['rate'], n=n, d=data)
    for x in ('stride', 'v', 'wall', 'grab'):
        if x in c: out[x] = c[x]
    return out


def main():
    only = sys.argv[1:]  # optional clip names
    out = os.path.join(HERE, 'motion.json'); res = json.load(open(out)) if only else {}
    for skel, ty in (('base', 'speed'), ('base_g', 'g'), ('mixer', 'mixer')):
        ob, sk, W = rig.build('mixer' if skel == 'mixer' else 'base')
        C, k = clips.make('mixer' if skel == 'mixer' else 'base', ty)
        if skel == 'base_g': C = {n: c for n, c in C.items() if n in ('land', 'idle', 'fight', 'climb', 'mantle') or n.startswith('gun')}  # where the mass-production units differ from Chugo
        res.setdefault(skel, {})
        for n in only:
            if n not in C: res[skel].pop(n, None)     # named but no longer made: gone
        for name, c in C.items():
            if only and name not in only: continue
            res[skel][name] = bake_clip(ob, c, k)
            print(skel, name, res[skel][name]['n'], flush=True)
    json.dump(res, open(out, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    main()
