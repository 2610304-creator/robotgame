# Tileable surface map of the robots' metal, baked in Blender (Cycles): python3 build_surface.py -> out/surface.webp (three grey squares side by side, one per channel: colour compression would mix them)
#  red: fine orange peel of the paint / casting skin of the metal, green: brushed grain, blue: broad, soft change of gloss (no scratches, no spots)
import bpy,os,math,numpy as np;D=os.path.dirname(os.path.abspath(__file__));N=256
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.device='CPU'
bpy.ops.mesh.primitive_plane_add(size=2);o=bpy.context.object
im=bpy.data.images.new('s',N,N,float_buffer=True);im.colorspace_settings.name='Non-Color'
m=bpy.data.materials.new('s');m.use_nodes=True;T=m.node_tree;T.nodes.clear();n=T.nodes.new;L=T.links.new;o.data.materials.append(m)
def math_(op,a,b=None):
    q=n('ShaderNodeMath');q.operation=op
    for i,v in enumerate((a,b)):
        if v is None:continue
        if hasattr(v,'node'):L(v,q.inputs[i])
        else:q.inputs[i].default_value=v
    return q.outputs[0]
uv=n('ShaderNodeSeparateXYZ');L(n('ShaderNodeTexCoord').outputs['UV'],uv.inputs[0])
def torus(ru,rv,sc,det,rough,off=0.):   # noise on a torus in 4D: repeats without a seam in both directions
    A=math_('MULTIPLY',uv.outputs[0],2*math.pi);B=math_('MULTIPLY',uv.outputs[1],2*math.pi);c=n('ShaderNodeCombineXYZ')
    L(math_('ADD',math_('MULTIPLY',math_('COSINE',A),ru),off),c.inputs[0]);L(math_('MULTIPLY',math_('SINE',A),ru),c.inputs[1]);L(math_('MULTIPLY',math_('COSINE',B),rv),c.inputs[2])
    q=n('ShaderNodeTexNoise');q.noise_dimensions='4D';L(c.outputs[0],q.inputs['Vector']);L(math_('MULTIPLY',math_('SINE',B),rv),q.inputs['W']);q.inputs['Scale'].default_value=sc;q.inputs['Detail'].default_value=det;q.inputs['Roughness'].default_value=rough;return q.outputs[0]
c=n('ShaderNodeCombineColor');L(torus(1,1,7,2,.5),c.inputs[0]);L(torus(5,.12,5,4,.7,3.),c.inputs[1]);L(torus(.16,.16,4,3,.5,9.),c.inputs[2])
e=n('ShaderNodeEmission');L(c.outputs[0],e.inputs[0]);O=n('ShaderNodeOutputMaterial');L(e.outputs[0],O.inputs[0])
t=n('ShaderNodeTexImage');t.image=im;T.nodes.active=t;o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='EMIT',margin=0)
a=np.array(im.pixels[:]).reshape(N,N,4)[::-1,:,:3]
for k in range(3):   # full range, the same mean everywhere: .5 = no change
    q=a[...,k];r=np.argsort(np.argsort(q,axis=None)).reshape(q.shape)/(q.size-1.);s=(q-q.mean())/q.std();a[...,k]=np.clip(.5+s*.17,0,1)
from PIL import Image
Image.fromarray(np.round(np.concatenate([a[...,k] for k in range(3)],1)*255).astype('u1')).save(os.path.join(D,'out','surface.webp'),quality=82,method=6);print(os.path.getsize(os.path.join(D,'out','surface.webp'))>>10,'KB')
# seam check: step across the border against the mean step inside
for ax in (0,1):print('seam',np.abs(np.take(a,0,ax)-np.take(a,-1,ax)).mean().round(3),'inside',np.abs(np.diff(a,axis=ax)).mean().round(3))
