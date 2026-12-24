import sys,math;import os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))));sys.dont_write_bytecode=True
import clips
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
ks_=sys.argv[1].split(',');hv=int(sys.argv[2]);fig,ax=plt.subplots(len(ks_),2,figsize=(20,4.6*len(ks_)),squeeze=False,gridspec_kw=dict(width_ratios=[1,3.2]))
for r,kd in enumerate(ks_):
    c=clips.loco(kd,hv,1);K=c['keys'];n=len(K);X=[i/n for i in range(n)];a=[clips.leg_ik(p['fR'][2],2.79+p['hp'][1]-p['fR'][1]) for _,p,_ in K]
    ax[r][0].plot(X,[v[0] for v in a],label='thigh');ax[r][0].plot(X,[v[1] for v in a],label='knee');ax[r][0].plot(X,[p['fR'][3] for _,p,_ in K],label='foot pitch');ax[r][0].plot(X,[p['hp'][1]*3 for _,p,_ in K],label='hip x3');ax[r][0].legend(fontsize=7);ax[r][0].grid();ax[r][0].set_title(kd)
    A=ax[r][1];st=max(1,n//16)
    for i in range(0,n,st):
        p=K[i][1];x0=i/n*16*2.6;hy=2.92+p['hp'][1];lean=p['hips'][0]
        for S,col in(('L','#99a'),('R','#c22')):
            f=p['f'+S];ph,kn=clips.leg_ik(f[2],2.79+p['hp'][1]-f[1]);kx,ky=x0+1.3*math.sin(ph),hy-1.3*math.cos(ph);ax_,ay=x0+f[2],.13+f[1];P=f[3]
            R=lambda u,v:(ax_+u*math.cos(P)+v*math.sin(P)*1,ay+v*math.cos(P)-u*math.sin(P))
            t,h=R(.5,-.13),R(-.28,-.13);A.plot([x0,kx,ax_],[hy,ky,ay],c=col,lw=3);A.plot([ax_,t[0],h[0],ax_],[ay,t[1],h[1],ay],c=col,lw=2)
            q=p['hips'][0]+p['waist'][0]+p['chest'][0];sx,sy=x0+1.5*math.sin(q*.75),hy+1.5*math.cos(q*.75);a=q+p['sh'+S][0];ex,ey=sx-.8*math.sin(a),sy-.8*math.cos(a);a2=a+p['el'+S];A.plot([sx,ex,ex-.88*math.sin(a2)],[sy,ey,ey-.88*math.cos(a2)],c=col,lw=2)
            A.plot([x0,sx,sx+.4*math.sin(q*.5)],[hy,sy,sy+.6],c='#333',lw=2)
    A.axhline(0,c='k',lw=.5);A.set_aspect('equal');A.set_ylim(-.2,5.4)
plt.tight_layout();plt.savefig(sys.argv[3],dpi=70)
