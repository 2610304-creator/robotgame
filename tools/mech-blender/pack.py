# out/*.npz -> out/mech.bin + mech.json (vertex 12 bytes: position int16x3, normal octahedral 2x12 bit, tone u8, ao u8, rim u8; j_* = glowing cabin parts: u8, v8 of the UI picture; index = full faces then the light version's)
# armour (a?_*.npz, build_armor.py) is split: its paint stays a group of its own (a?_*), its bare metal and lights go into the mechanics of the same bone (tone 40 = light -> 16)
# Slabshot's concrete round (build_shell.py) likewise: pack.py shell && node pack.mjs shell -> src/08b3c-shell-mesh.js
# Chugo's cannon (ac_g?) has a file of its own: python3 pack.py chugo && node pack.mjs chugo -> src/08b3b-chugo-cannon-mesh.js
import os,sys,json,numpy as np
OWNS={'chugo':{'ac_gb','ac_gr','ac_gs','ac_gf'},'shell':{'am_rb','am_r0','am_r1','am_r2','am_sp0','am_sp1','am_hg'}};CH=next((k for k in OWNS if k in sys.argv),None);OUT_=CH or 'mech';OWN=OWNS[CH] if CH else set().union(*OWNS.values())
D=os.path.dirname(os.path.abspath(__file__));O=os.path.join(D,'out');H=[];B=b'';Z={}
for f in sorted(os.listdir(O)):
    if f.endswith('.npz') and (f[:-4] in OWN)==bool(CH):z=np.load(os.path.join(O,f));Z[f[:-4]]={k:z[k] for k in z.files}
for z in Z.values():
    for q in 'fl':z.setdefault(q+'E',np.zeros(len(z[q+'P'])))
def octa(N):   # unit vectors -> 2 x 12 bit: high bytes, then the two low halves
    N=N/np.maximum(np.abs(N).sum(1,keepdims=True),1e-12);u=N[:,:2].copy();b=N[:,2]<0;u[b]=(1-np.abs(N[b][:,1::-1]))*np.where(N[b][:,:2]>=0,1,-1);k=np.round((u*.5+.5)*4095).astype(int);return np.stack([k[:,0]>>4,k[:,1]>>4,(k[:,0]&15)|(k[:,1]&15)<<4],1)
def sub(z,sel):
    r={}
    for q in 'fl':
        I=z[q+'I'].reshape(-1,3);I=I[sel(z[q+'C'][I[:,0]])];u,v=np.unique(I,return_inverse=True)
        for k in 'PNCAE':r[q+k]=z[q+k][u]
        r[q+'I']=v.reshape(-1,3)
    return r
def join(a,b):
    r={}
    for q in 'fl':
        for k in 'PNCAE':r[q+k]=np.concatenate([a[q+k],b[q+k]])
        r[q+'I']=np.concatenate([a[q+'I'].reshape(-1,3),b[q+'I'].reshape(-1,3)+len(a[q+'P'])])
    return r
for n in [n for n in Z if n[0]=='a']:
    z=Z[n];m=sub(z,lambda c:(c!=32)&(c!=33));Z[n]=sub(z,lambda c:(c==32)|(c==33))
    for q in 'fl':m[q+'C'][m[q+'C']==40]=16
    if not len(m['fI']):continue   # all paint
    t={'c':'c_','g':'s_','m':'m_'}[n[1]]+{'hand':'hb'}.get(n[3:],n[3:]);Z[t]=join(Z[t],m) if t in Z else m
Z={n:z for n,z in Z.items() if len(z['fI'])}   # nothing left (a piece without paint)
for n in sorted(Z):
    z=Z[n];P=np.concatenate([z['fP'],z['lP']]);s=float(np.abs(P).max());nf=len(z['fP'])
    a=np.zeros(len(P),dtype=[('p','<i2',3),('n','u1',3),('c','u1'),('a','u1'),('z','u1')])
    a['p']=np.round(P/s*32767);a['n']=octa(np.concatenate([z['fN'],z['lN']]));a['c']=np.concatenate([z['fC'],z['lC']]);A=np.clip(np.concatenate([z['fA'],z['lA']]),0,1);a['a']=np.round(A*255) if n[0]=='j' else np.round(A*31)*8
    if n[0]=='a':a['c']=0;a['z']=np.round(np.concatenate([z['fE'],z['lE']])*255)
    I=np.concatenate([z['fI'].ravel(),z['lI'].ravel()+nf]).astype('<u4');vb=a.tobytes();ib=I.tobytes();H.append(dict(n=n,s=round(s,5),nv=len(P),ni=len(I),nf=int(z['fI'].size),v=len(B),i=len(B)+len(vb)));B+=vb+ib
open(os.path.join(O,OUT_+'.bin'),'wb').write(B);json.dump(H,open(os.path.join(O,OUT_+'.json'),'w'));print(len(H),'groups',len(B)//1024,'KB')
