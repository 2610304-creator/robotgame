import os,sys,base64,json
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'build_mixer.py')).read())
import numpy as np
dg=C.evaluated_depsgraph_get(); out={}; SC=4
for n,mt in sorted(PARTS.items()):
    grp=n.rsplit('_',1)[0]; off=(0,0,0)
    if grp.startswith('t_'): off=CP[grp[2:]]
    o=bpy.data.objects[n]; me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); cn=me.corner_normals
    V={};P=[];N=[];I=[]
    for t in me.loop_triangles:
        for li,vi in zip(t.loops,t.vertices):
            co=me.vertices[vi].co; nn=cn[li].vector
            g=(co.x-off[0],co.z-off[1],-co.y-off[2]); gn=(nn.x,nn.z,-nn.y)
            q=(round(g[0]*32767/SC),round(g[1]*32767/SC),round(g[2]*32767/SC),round(gn[0]*127),round(gn[1]*127),round(gn[2]*127))
            k=V.get(q)
            if k is None: k=V[q]=len(V); P.extend(q[:3]); N.extend(q[3:])
            I.append(k)
    nv=len(V); idx=np.array(I,dtype=np.uint16 if nv<65536 else np.uint32)
    out[n]={'m':mt,'p':base64.b64encode(np.array(P,dtype=np.int16).tobytes()).decode(),'n':base64.b64encode(np.array(N,dtype=np.int8).tobytes()).decode(),
            'i':base64.b64encode(idx.tobytes()).decode(),'w':4 if nv>=65536 else 2,'s':SC}
    print(n,'verts',nv,'tris',len(I)//3)
json.dump(out,open(os.path.join(D,'mixer.json'),'w'))
print('size',os.path.getsize(os.path.join(D,'mixer.json')))
