# Renders the volumes of sim.py / pyro.py with Cycles (bpy): python render.py <kind> <voldir> <outdir> [frames] [px]
# Arrays a frame: *_l.npy the gas lit by the scene (premultiplied), *_f.npy its own fire and what the soot around it catches of that, *_a.npy how much it covers.
import bpy,sys,os,math,numpy as np
from ray import cover
kind,vd,out=sys.argv[1:4];os.makedirs(out,exist_ok=True);fr=sys.argv[4] if len(sys.argv)>4 else 'all';PX=int(sys.argv[5]) if len(sys.argv)>5 else 192
K={'boom':dict(s=2.9,dens=13,z=0,el=8),'dust':dict(s=4.6,dens=5.,z=0,el=14),'puff':dict(s=2.6,dens=4.5,z=0,el=4),'lick':dict(s=2,dens=5,z=0,el=0),'jet':dict(s=2.6,dens=5,z=0,el=0)}[kind]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=int(os.environ.get('SPP',{'lick':'220','jet':'160'}.get(kind,'56')));C.use_denoising=True;C.volume_bounces=5;C.max_bounces=6;C.use_adaptive_sampling=False
S.render.threads_mode='FIXED';S.render.threads=int(os.environ.get('TH','4'));S.render.film_transparent=True;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.image_settings.color_depth='32';S.view_settings.view_transform='Raw'
n=np.load(f'{vd}/f00.npy',mmap_mode='r').shape[:3];h=K['s']/n[0 if kind!='lick' else 2];D=[q*h for q in n];tc=math.ceil(math.sqrt(n[2]*n[1]/n[0]));tr=math.ceil(n[2]/tc);W,H=tc*n[0],tr*n[1]
im=bpy.data.images.new('v',W,H,alpha=False,float_buffer=True);im.colorspace_settings.name='Non-Color'
bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=D;bpy.ops.object.transform_apply(scale=True)
m=bpy.data.materials.new('v');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear()
def nd(t,**k):
    q=N.new(t)
    for a,b in k.items():setattr(q,a,b)
    return q
def M(op,a,b=None,c=None):
    q=nd('ShaderNodeMath',operation=op)
    for i,v in enumerate((a,b,c)):
        if v is None:continue
        if isinstance(v,(int,float)):q.inputs[i].default_value=v
        else:L.new(v,q.inputs[i])
    return q.outputs[0]
tx=nd('ShaderNodeTexCoord');sp=nd('ShaderNodeSeparateXYZ');L.new(tx.outputs['Generated'],sp.inputs[0]);gx,gy,gz=sp.outputs
zf=M('MINIMUM',M('MAXIMUM',M('SUBTRACT',M('MULTIPLY',gz,n[2]),.5),0),n[2]-1.001);z0=M('FLOOR',zf);fz=M('SUBTRACT',zf,z0)
cl=lambda g,q:M('MINIMUM',M('MAXIMUM',g,.5/q),1-.5/q);gx=cl(gx,n[0]);gy=cl(gy,n[1])
def sl(z):
    c=M('MODULO',M('ADD',z,.01),tc);c=M('FLOOR',c);r=M('FLOOR',M('DIVIDE',M('ADD',z,.01),tc));u=M('DIVIDE',M('ADD',c,gx),tc);v=M('DIVIDE',M('ADD',r,gy),tr)
    cb=nd('ShaderNodeCombineXYZ');L.new(u,cb.inputs[0]);L.new(v,cb.inputs[1]);t=nd('ShaderNodeTexImage',interpolation='Linear',extension='EXTEND');t.image=im;L.new(cb.outputs[0],t.inputs[0]);s=nd('ShaderNodeSeparateColor');L.new(t.outputs[0],s.inputs[0]);return s.outputs[0],s.outputs[1]
a,b=sl(z0),sl(M('ADD',z0,1));mix=lambda p,q:M('ADD',M('MULTIPLY',p,M('SUBTRACT',1,fz)),M('MULTIPLY',q,fz));den=mix(a[0],b[0]);hot=mix(a[1],b[1])
P=nd('ShaderNodeVolumePrincipled');P.inputs['Color'].default_value=(.74,.74,.74,1);P.inputs['Anisotropy'].default_value=.25;L.new(M('MULTIPLY',den,K['dens']),P.inputs['Density'])
em=M('MULTIPLY',M('POWER',M('MAXIMUM',hot,0),3.),1.);emk=nd('ShaderNodeMath',operation='MULTIPLY');L.new(em,emk.inputs[0]);L.new(emk.outputs[0],P.inputs['Emission Strength']);P.inputs['Emission Color'].default_value=(1,1,1,1)
O=nd('ShaderNodeOutputMaterial');L.new(P.outputs[0],O.inputs['Volume']);o.data.materials.append(m)
try:m.volume_intensity=1
except Exception:pass
C.volume_step_rate=1;C.volume_max_steps=512
try:C.volume_biased=True
except Exception as e:print('nb',e)
ca=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',ca);S.collection.objects.link(co);S.camera=co;ca.type='ORTHO'
asp={'boom':1,'dust':.5,'puff':1,'lick':n[2]/n[0],'jet':n[2]/n[0]}[kind];S.render.resolution_x=PX;S.render.resolution_y=round(PX*asp);w=D[0];ca.ortho_scale=max(w,w*asp)
el=math.radians(K['el']);cz={'dust':D[2]*0-D[2]/2+w*asp/2-.22}.get(kind,0.);co.location=(0,-9*math.cos(el),cz+9*math.sin(el));co.rotation_euler=(math.pi/2-el,0,0)
def sun(e,rx,ry,a):
    l=bpy.data.lights.new('s','SUN');l.energy=e;l.angle=a;q=bpy.data.objects.new('s',l);q.rotation_euler=(rx,ry,0);S.collection.objects.link(q);return l
A=[sun(4.2,math.radians(12),math.radians(-52),.25)];w_=bpy.data.worlds.new('w');S.world=w_;w_.use_nodes=True;bg=w_.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,1,1,1)
def frames():
    R=[]
    for f in range(len(fl)):
        v=np.load(f'{vd}/f{f:02d}.npy',mmap_mode='r');d=np.asarray(v[...,0 if kind not in('lick','jet') else 1],np.float32);d=d>(.04 if kind!='lick' else .12)
        a=np.where(d.any((1,2)))[0];b=np.where(d.any((0,2)))[0];c=np.where(d.any((0,1)))[0]
        if not len(a):R.append(R[-1]);continue
        q=lambda i,k:(i/n[k]-.5)*D[k];R.append((q(a[0],0),q(a[-1]+1,0),q(b[0],1),q(b[-1]+1,1),q(c[0],2),q(c[-1]+1,2)))
    return np.array(R)
fl=sorted(x for x in os.listdir(vd) if x.endswith('.npy'));
B_=frames();w0=[];pr=0
for a in B_:# half width that holds it, never shrinking; where its middle is
    zc=(a[4]+a[5])/2*math.cos(el)
    if kind=='dust':q=max(abs(a[0]),abs(a[1]),(a[5]+D[2]/2)*.97)
    elif kind=='jet':q=(a[1]+D[0]/2)/2;q=max(q,max(abs(a[4]),abs(a[5]))*2)
    elif kind=='lick':q=max(abs(a[0]),abs(a[1]),(a[5]-a[4])/2/asp)
    else:q=max(abs(a[0]),abs(a[1]),(a[5]-a[4])/2*math.cos(el)+(a[3]-a[2])/2*math.sin(el))
    pr=max(pr,q*1.05);w0.append([pr,zc])
w0=np.array(w0)
for _ in range(2):
    q=np.pad(w0,((1,1),(0,0)),'edge');w0=np.maximum(np.stack([w0[:,0],w0[:,1]*0-9],1),(q[:-2]+2*q[1:-1]+q[2:])/4)
import json;json.dump([[round(float(v),4) for v in a] for a in w0],open(f'{out}/box.json','w'))
fr=range(len(fl)) if fr=='all' else [int(x) for x in fr.split(',')]
for f in fr:
    v=np.load(f'{vd}/f{f:02d}.npy').astype(np.float32);B=np.zeros((H,W,4),np.float32);B[...,3]=1
    for k in range(n[2]):y,x=(k//tc)*n[1],(k%tc)*n[0];B[y:y+n[1],x:x+n[0],:2]=v[:,:,k].transpose(1,0,2)
    im.pixels.foreach_set(B.ravel());im.update();im.update_tag()
    s_,zc=w0[f];ca.ortho_scale=2*s_*max(1,asp)
    if kind=='dust':co.location=(0,-9*math.cos(el),-D[2]/2+s_*.5-.05*s_+9*math.sin(el)-0*zc)
    elif kind=='jet':co.location=(-D[0]/2+s_,-9,0)
    else:co.location=(0,-9*math.cos(el),zc/math.cos(el)+9*math.sin(el))
    hotf=v[...,1].max()>.02
    np.save(f'{out}/{f:02d}_a.npy',cover(v[...,0]*K['dens'],h,S.render.resolution_x,S.render.resolution_y,ca.ortho_scale/max(1,asp),np.array(co.location),el))
    for ps in('l','f'):
        if ps=='f' and not hotf or ps=='l' and kind in('lick','jet'):continue
        li=ps=='l';A[0].energy=4.2 if li else 0;bg.inputs[1].default_value=.16 if li else 0;emk.inputs[1].default_value=0 if li else {'boom':6,'lick':2.2,'jet':5}.get(kind,0)
        p=f'{out}/{f:02d}_{ps}.exr';S.render.filepath=p;bpy.ops.render.render(write_still=True)
        q=bpy.data.images.load(p,check_existing=False);z=np.empty(q.size[0]*q.size[1]*4,np.float32);q.pixels.foreach_get(z);np.save(p[:-3]+'npy',z.reshape(q.size[1],q.size[0],4)[::-1,:,0]);bpy.data.images.remove(q);os.remove(p)# premultiplied: a PNG would divide by the grainy alpha
