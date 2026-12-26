# Writes src/11f-chest-parts.js data: a net over the car front on the chest in which every lamp, grille, bumper and number plate is a field of its own (V390).
# run: python3 tools/chest-parts.py > data.txt   (numbers of the parts: frame of the chest, x0,x1,y0,y1,z)
import math,json
import numpy as np
import triangle # pip install triangle: a net that keeps the edges of the parts
cr=lambda a,b:a[0]*b[1]-a[1]*b[0]
A=.3;S,C=math.sin(A),math.cos(A);Y=lambda y,z:C*y-S*z
both=lambda k,x0,x1,*r:[(k,x0,x1,*r),(k,-x1,-x0,*r)]
T={
'speed':dict(z=.5,top=(.95,-.09),bon=(.70,.5),bot=(.23,.36),w=.86,c=[('f',-.32,.32,.535,.645,.5),*both('r',.43,.71,.52,.64,.43),('r',-.17,.17,.425,.485,.44),('f',-.58,.58,.33,.40,.4),('f',-.72,.72,.245,.295,.33)]),
'g1':dict(z=.72,top=(.8,.28),bon=(.62,.68),bot=(.06,.6),w=.92,c=[('f',-.39,.39,.385,.545,.71),*both('r',.44,.74,.475,.54,.62),('f',-.37,.37,.205,.32,.72),*both('r',.43,.68,.21,.34,.63),('f',-.55,.55,.065,.125,.62)]),
'g2':dict(z=.49,top=(.71,.23),bon=(.57,.47),bot=(.05,.4),w=.89,c=[('f',-.39,.39,.44,.54,.47),*both('r',.45,.76,.44,.54,.42),('f',-.38,.38,.2,.32,.49),*both('r',.45,.69,.215,.325,.42),('f',-.57,.57,.06,.125,.4)]),
'g3':dict(z=.72,top=(.72,.29),bon=(.55,.69),bot=(.06,.6),w=.9,c=[('f',-.35,.35,.385,.49,.71),*both('r',.43,.72,.395,.505,.63),('f',-.37,.37,.2,.33,.71),*both('r',.42,.67,.2,.33,.63),('f',-.54,.54,.065,.125,.62)]),
'g4':dict(z=.73,top=(.75,.28),bon=(.6,.68),bot=(.04,.6),w=.92,c=[('f',-.38,.38,.38,.49,.71),*both('r',.44,.73,.425,.515,.63),('f',-.37,.37,.19,.30,.72),*both('r',.45,.65,.205,.305,.62),('f',-.55,.55,.045,.105,.61)]),
'g5':dict(z=.74,top=(.75,.28),bon=(.61,.69),bot=(.06,.6),w=.92,c=[('f',-.37,.37,.37,.54,.72),*both('r',.44,.74,.465,.535,.63),('f',-.36,.36,.205,.33,.73),*both('r',.43,.67,.21,.33,.64),('f',-.55,.55,.065,.125,.62)])}
out={}
for k,t in T.items():
    P=[];G=[];E=[]
    def add(x,y,g):P.append((x,y));G.append(g)
    lo,hi=Y(*t['bot'])-.16,Y(*t['top'])+.13;mid=(lo+hi)/2;W=.985;R=[]
    for i,(kind,x0,x1,y0,y1,z) in enumerate(t['c']):
        a,b=Y(y0,z),Y(y1,z);R.append((x0,x1,a,b))
        # a fold a little off the middle for grilles and bumpers; the points between only keep the net to the edges
        n=max(1,round((x1-x0)/.17));n+=n%2 if kind=='f' else 0
        for j in range(n+1):
            x=x0+(x1-x0)*j/n
            add(x,a,i);add(x,b,i);q=len(P)
            if j:E+=[(q-4,q-2),(q-3,q-1)]
            if j in(0,n):E.append((q-2,q-1))
    nb=len(R);y0,y1=Y(*t['bon'])+.03,Y(*t['top'])-.05
    for q,(x,f) in enumerate([(-.66,.12),(-.3,0),(.08,.1),(.42,0),(.7,.15),(-.52,.55),(-.12,.5),(.27,.6),(.58,.55),(-.3,.95),(.1,1),(.45,.92)]):add(x*t['w']/.86,y0+(y1-y0)*f,-1)# the bonnet: every point by itself
    for s in(-1,1):
        for f in(.3,.62):add(s*(t['w']-.035),lo+(hi-lo)*f,-2)
    for x in np.linspace(-W,W,9):add(x,lo,-3);add(x,hi,-3)
    for y in np.linspace(lo,hi,6)[1:-1]:add(-W,y,-3);add(W,y,-3)
    p=np.array(P);t3=triangle.triangulate(dict(vertices=p,segments=E),'pc');assert len(t3['vertices'])==len(p),(k,'parts cross');F=[[int(v) for v in s] for s in t3['triangles']]
    F=[f for f in F if abs(cr(p[f[1]]-p[f[0]],p[f[2]]-p[f[0]]))>1e-7]
    for i,(x0,x1,a,b) in enumerate(R):
        ar=sum(abs(cr(p[f[1]]-p[f[0]],p[f[2]]-p[f[0]]))/2 for f in F if all(G[v]==i for v in f))
        assert abs(ar-(x1-x0)*(b-a))<1e-6,(k,i,ar,(x1-x0)*(b-a))
    # inside a part the net is only its two halves left and right of the fold (a stiff one: one piece): what moves as one is not cut. The points along its edges stay, on straight lines
    F=[f for f in F if not(G[f[0]]>=0 and G[f[0]]==G[f[1]]==G[f[2]])];fo=[]
    for i,(kind,*_) in enumerate(t['c']):
        q=[v for v in range(len(G)) if G[v]==i];n=len(q)//2-1;m=0 if kind=='r' else max(1,min(n-1,n//2+(1 if i%2 else -1)*(n>3)));fo.append(m)
        for a,b in ([(0,n)] if not m else [(0,m),(m,n)]):F+=[[q[2*a],q[2*b],q[2*b+1]],[q[2*a],q[2*b+1],q[2*a+1]]]
    f2=[]
    for f in F:# counter-clockwise with x to the right and y down (the way in, as the third axis, needs that)
        q=[(p[v][0],-(p[v][1]-mid)) for v in f];d=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);f2+=f if d>0 else [f[0],f[2],f[1]]
    out[k]=dict(m=round(mid,3),z=t['z'],k=''.join(c[0] for c in t['c']),x=fo,d=[round((-S*(y0+y1)/2-C*z)+S*(mid+S*t['z'])/C+C*t['z'],3) for (_,_,_,y0,y1,z) in t['c']],v=[n for (x,y),g in zip(P,G) for n in(round(x*1000),round(-(y-mid)*1000),g)],f=f2)
    import sys;print(k,len(P),len(f2)//3,round((hi-lo)/2,2),file=sys.stderr)
import re
print(re.sub(r'"(\w+)":',r'\1:',json.dumps(out,separators=(',',':'))))
