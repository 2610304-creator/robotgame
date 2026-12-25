# The rendered books -> one grey WebP sheet (light, fire and cover of every frame beside each other) + tables, written to src/12a-fx-data.js
# python pack.py <renderdir> <dest.js> [quality]
import sys,os,json,base64,io,numpy as np
from PIL import Image
rd,dst=sys.argv[1:3];Q=int(sys.argv[3]) if len(sys.argv)>3 else 58
# name, frames, cell w, h, planes, place in the texture (2048 x 1304), cells a row
BK=[('boom',36,168,168,'lfa',0,0,12),('puff',28,144,144,'la',0,504,14),('dust',27,224,112,'la',0,792,9),('lick',12,96,170,'f',0,1130,12),('jet',10,168,84,'f',1160,1130,5)]
W=2048;T=[];X=Y=0;P=[];S={}
for n,N,w,h,pl,ox,oy,row in BK:
    bx=np.array(json.load(open(f'{rd}/{n}/box.json')))[:N];S[n]=dict(n=N,w=w,h=h,x=ox,y=oy,r=row,s=[round(float(v),3) for v in bx[:,0]/bx[-1,0]],z=[round(float(v),3) for v in bx[:,1]/bx[-1,0]],p=[])
    for p in pl:
        rows=-(-N//row);a=np.zeros((rows*h,row*w),np.float32)
        for f in range(N):
            q=f'{rd}/{n}/{f:02d}_{p}.npy';v=np.load(q) if os.path.exists(q) else np.zeros((h,w),np.float32)
            v=np.asarray(Image.fromarray(np.maximum(v,0).astype(np.float32)).resize((w,h),Image.BOX if v.shape[0]>=2*h else Image.LANCZOS));v=np.clip(v,0,1)
            if p=='l':v=np.sqrt(np.clip(v*{'boom':1.,'puff':1.,'dust':1.}[n],0,1))
            if p=='f':v=np.sqrt(v)
            # nothing may touch the frame's border (the foot of the dust may)
            e=np.minimum.reduce(np.broadcast_arrays(np.arange(w)[None,:],np.arange(w)[::-1][None,:],np.arange(h)[:,None],(np.arange(h)[::-1][:,None] if n!='dust' else np.full((h,1),99))))if n!='jet' else np.minimum.reduce(np.broadcast_arrays(np.arange(w)[::-1][None,:]*1,np.arange(h)[:,None],np.arange(h)[::-1][:,None]))
            v=v*np.clip(e/4.,0,1);y,x=(f//row)*h,(f%row)*w;a[y:y+h,x:x+w]=v
        if X+a.shape[1]>W or not P:X=0;Y=sum(z for z in{q[1]+q[2].shape[0] for q in P} if z==max(q[1]+q[2].shape[0] for q in P)) if P else 0
        P.append((X,Y,a));S[n]['p'].append(['lfa'.index(p),X,Y,row*w,rows*h]);X+=a.shape[1]
H=max(y+a.shape[0] for _,y,a in P);A=np.zeros((H,W),np.float32)
for x,y,a in P:A[y:y+a.shape[0],x:x+a.shape[1]]=a
im=Image.fromarray((A*255+.5).astype(np.uint8));im.save(rd+'/sheet.png');b=io.BytesIO();im.convert('RGB').save(b,'WEBP',quality=Q,method=6);b=b.getvalue()
open(dst,'w').write('// Effect flip-books (tools/fx-blender: volumes simulated in 3D, rendered with Blender Cycles). One grey sheet; per book: frames n, cell w h, place x y in the texture,\n// cells a row r, half width s and height of the middle z per frame (share of the last frame\'s half width), planes p [channel, x, y, w, h in the sheet]\nconst FXB=%s;\nconst FXB_IMG="%s";\n'%(json.dumps(S,separators=(',',':')),base64.b64encode(b).decode()))
print('sheet',W,H,'webp',len(b),'in page ~',int(len(b)*1.2308),'left',16777216-os.path.getsize(os.path.dirname(os.path.dirname(os.path.abspath(dst)))+'/ruin-city.html'))
