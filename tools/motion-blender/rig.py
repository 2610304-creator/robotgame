# Blender rig matching the game skeleton (tools/motion-blender/skeleton.json), built in game space (Y up, robot faces +Z).
# Legs have IK (foot target + knee pole, ankle copies the foot target's rotation); everything else is FK.
# Game bone rotations are three.js Euler 'XYZ' on world-aligned rest frames; Blender Euler 'ZYX' is the same matrix.
import bpy, json, math, os
from mathutils import Matrix, Vector, Euler, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
SK = json.load(open(os.path.join(HERE, 'skeleton.json')))
SIDES = {1: 'R', -1: 'L'}
SPINE = ['hips', 'waist', 'chest', 'neck', 'head']
LIMB = ['sh', 'el', 'hand', 'th', 'kn', 'ft']


def bname(k, s=None):
    return k if s is None else k + SIDES[s]


def world_rest(sk):
    """rest world position (rig space) of every game bone"""
    B = sk['bones']
    W = {}
    def w(n):
        if n in W: return W[n]
        b = B[n]; p = Vector(b['p'])
        W[n] = p if b['parent'] is None else w(b['parent']) + p
        return W[n]
    for n in B: w(n)
    return W


def build(skel='base'):
    sk = SK['mixer' if skel == 'mixer' else 'speed']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    W = world_rest(sk)
    arm = bpy.data.armatures.new('rig'); ob = bpy.data.objects.new('rig', arm)
    bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    E = arm.edit_bones
    def add(n, head, tail, parent=None):
        b = E.new(n); b.head = head; b.tail = tail; b.roll = 0
        if parent: b.parent = E[parent]; b.use_connect = False
        return b
    add('root', (0, 0, 0), (0, .3, 0))
    up = Vector((0, .25, 0))
    add('hips', W['hips'], W['hips'] + up, 'root')
    add('waist', W['waist'], W['waist'] + up, 'hips')
    add('chest', W['chest'], W['chest'] + up, 'waist')
    add('neck', W['neck'], W['neck'] + up, 'chest')
    add('head', W['head'], W['head'] + up, 'neck')
    for s, S in SIDES.items():
        add('sh' + S, W['sh' + S], W['el' + S], 'chest')
        add('el' + S, W['el' + S], W['hand' + S], 'sh' + S)
        add('hand' + S, W['hand' + S], W['hand' + S] + up, 'el' + S)
        add('th' + S, W['th' + S], W['kn' + S], 'hips')
        add('kn' + S, W['kn' + S], W['ft' + S], 'th' + S)
        add('ft' + S, W['ft' + S], W['ft' + S] + up, 'kn' + S)
        add('ikFoot' + S, W['ft' + S], W['ft' + S] + up, 'root')
        add('pole' + S, W['kn' + S] + Vector((0, 0, 4)), W['kn' + S] + Vector((0, .3, 4)), 'hips')
    bpy.ops.object.mode_set(mode='POSE')
    P = ob.pose.bones
    for pb in P:
        pb.rotation_mode = 'ZYX'  # Blender ZYX == three.js XYZ, so keys interpolate like the game's euler targets
    for S in SIDES.values():
        c = P['kn' + S].constraints.new('IK'); c.name = 'IK'
        c.target = ob; c.subtarget = 'ikFoot' + S; c.pole_target = ob; c.pole_subtarget = 'pole' + S
        c.chain_count = 2; c.use_stretch = False; c.iterations = 200; c.pole_angle = math.pi / 2  # knee points forward (+Z)
        P['kn' + S].lock_ik_y = True; P['kn' + S].lock_ik_z = True
        r = P['ft' + S].constraints.new('COPY_ROTATION'); r.name = 'FootRot'
        r.target = ob; r.subtarget = 'ikFoot' + S; r.target_space = 'POSE'; r.owner_space = 'POSE'
    return ob, sk, W


def calib_pole(ob):
    """pick the pole angle that leaves the leg straight at rest (knee then bends forward toward the pole)"""
    P = ob.pose.bones
    best = None
    for a in [0, math.pi / 2, -math.pi / 2, math.pi]:
        for S in SIDES.values(): P['kn' + S].constraints['IK'].pole_angle = a
        bpy.context.view_layer.update()
        err = sum((P['th' + S].matrix.to_3x3() - ob.data.bones['th' + S].matrix_local.to_3x3()).median_scale if False else
                  (P['th' + S].matrix.to_quaternion().rotation_difference(ob.data.bones['th' + S].matrix_local.to_quaternion()).angle) for S in SIDES.values())
        if best is None or err < best[0]: best = (err, a)
    for S in SIDES.values(): P['kn' + S].constraints['IK'].pole_angle = best[1]
    bpy.context.view_layer.update()
    return best


def game_to_basis(ob, n, e):
    """game local Euler (three XYZ) -> pose-bone basis quaternion"""
    B = ob.data.bones[n].matrix_local.to_3x3()
    R = Euler(e, 'ZYX').to_matrix()
    return (B.inverted() @ R @ B).to_quaternion()


DOWN = {'sh', 'el', 'th', 'kn'}


def basis_euler(n, e):
    """game local Euler -> pose-bone basis Euler (ZYX). Bones that point down have rest Rz(pi): x and y flip sign"""
    k = n.rstrip('RL') if n not in SPINE else n
    return (-e[0], -e[1], e[2]) if k in DOWN else (e[0], e[1], e[2])


def read_game(ob, names, prev=None):
    """evaluated pose -> game local Euler per bone (three XYZ), hips position"""
    P = ob.pose.bones; D = ob.data.bones
    G = {}
    def g(n):
        if n not in G:
            G[n] = P[n].matrix.to_3x3() @ D[n].matrix_local.to_3x3().inverted()
        return G[n]
    out = {}
    for n in names:
        par = D[n].parent.name if D[n].parent else None
        L = (g(par).inverted() @ g(n)) if par and par != 'root' else g(n)
        out[n] = L.to_euler('ZYX', prev[n]) if prev and n in prev else L.to_euler('ZYX')
    return out, P['hips'].matrix.translation.copy()
