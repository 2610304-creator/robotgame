# out/*.npz -> out/mech.bin + mech.json (vertex 12 bytes: position int16x3, normal int8x3, tone u8, ao u8, 0; j_* = glowing cabin parts: u8, v8 of the UI picture; index = full faces then the light version's)
import os,json,numpy as np
D=os.path.dirname(os.path.abspath(__file__));O=os.path.join(D,'out');H=[];B=b''
for f in sorted(os.listdir(O)):
    if not f.endswith('.npz'):continue
    z=np.load(os.path.join(O,f));P=np.concatenate([z['fP'],z['lP']]);s=float(np.abs(P).max());n=len(z['fP'])
    a=np.zeros(len(P),dtype=[('p','<i2',3),('n','i1',3),('c','u1'),('a','u1'),('z','u1',3)][:4]+[('z','u1')])
    a['p']=np.round(P/s*32767);a['n']=np.round(np.concatenate([z['fN'],z['lN']])*127);a['c']=np.concatenate([z['fC'],z['lC']]);A=np.clip(np.concatenate([z['fA'],z['lA']]),0,1);a['a']=np.round(A*255) if f[0]=='j' else np.round(A*31)*8
    I=np.concatenate([z['fI'].ravel(),z['lI'].ravel()+n]).astype('<u4');vb=a.tobytes();ib=I.tobytes();H.append(dict(n=f[:-4],s=round(s,5),nv=len(P),ni=len(I),nf=int(z['fI'].size),v=len(B),i=len(B)+len(vb)));B+=vb+ib
open(os.path.join(O,'mech.bin'),'wb').write(B);json.dump(H,open(os.path.join(O,'mech.json'),'w'));print(len(H),'groups',len(B)//1024,'KB')
