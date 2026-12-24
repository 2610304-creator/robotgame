# Slabshot's concrete round and the hand that holds his cannon.
# m_rb: the round, a ball (radius .62) of 24 cast concrete plates over a glowing core, the light stands in the joints between them.
# m_r0..m_r2: what is left of it after the hit: slabs of concrete with broken corners and stubs of reinforcing steel.
# m_hg: fingers and thumb of his hand closed round the barrel (hand coordinates; the barrel runs along z through GRIP, radius .165).
# Own data file: python3 build_armor.py am_rb am_r0 am_r1 am_r2 am_hg && python3 pack.py shell && node pack.mjs shell -> src/08b3c-shell-mesh.js
from armor_kit import *
import build_mech as _BM
CON,CO2=17,18   # cast concrete, its darker broken faces
def m_rb(M):
    M.ball((0,0,0),.585,GLW,(0,0,1),20)
    g=.115;E=[(-1+g,-g),(g,1-g)]
    for ax in range(3):
        for sg in (1,-1):
            for u0,u1 in E:
                for v0,v1 in E:
                    um,vm=(u0+u1)/2,(v0+v1)/2;P=[]
                    for f,r0,r1 in ((1,.50,.585),(.78,.60,.625)):   # skirt, then the raised face
                        for u in (um+(u0-um)*f,um+(u1-um)*f):
                            for v in (vm+(v0-vm)*f,vm+(v1-vm)*f):
                                d=nrm(V(1,math.tan(u*math.pi/4),math.tan(v*math.pi/4)));d=np.roll(d*V(sg,1,1),ax)
                                P+=[tuple(d*r0),tuple(d*r1)]
                    M.hull(P,CON,.010)
GRIP=(-.270,-.285);GR=.165
def m_hg(M):
    c=np.array(GRIP)
    def seg(p,a,L):q=np.array(p)+L*np.array((-math.sin(a),-math.cos(a)));return q
    def far(p,q):
        d=q-p;t=np.clip(((c-p)@d)/(d@d),0,1);return np.linalg.norm(p+t*d-c)
    FZ=[.16,.053,-.053,-.16];FL=[[.12,.095,.08],[.13,.1,.085],[.125,.095,.08],[.105,.08,.07]]
    for f,z in enumerate(FZ):   # each joint bends as far as the barrel lets it
        p=np.array((-.01,-.3));A=_BM.mat((-.01,-.3,z));a0=0
        for i,L in enumerate(FL[f]):
            w=.085*(1-.07*i);R=GR+w/2+.004;a=a0
            while a<a0+1.5 and far(p,seg(p,a+.01,L))>R:a+=.01
            J=A@_BM.mat(R=_BM.rot('Z',-(a-a0)));_BM.phalanx(M,J,L,w,(.08 if f==3 else .092)*(1-.07*i),i==2,'m');A=J@_BM.mat((0,-L,0));p=seg(p,a,L);a0=a
    # thumb: round the other way, under the barrel
    p=np.array((-.075,-.165));a=2.75;b=0
    for i,L in enumerate((.13,.11)):
        w=.08*(1-.07*i);R=GR+w/2+.004
        while a>1.0 and far(p,seg(p,a-.01,L))>R:a-=.01
        J=_BM.mat((*p,.175))@_BM.mat(R=_BM.rot('Z',-a))@_BM.mat(R=_BM.rot('Y',math.pi));_BM.phalanx(M,J,L,w,.085,i==1,'m');p=seg(p,a,L)
    M.M=np.eye(4)
def slab(M,P,bars):
    M.hull(P,CON,.012)
    for a,b in bars:M.cyl(a,b,.030,GRA,8)
def m_r0(M):slab(M,[(-.62,-.34,-.17),(.50,-.42,-.17),(.66,.05,-.15),(.34,.44,-.17),(-.50,.38,-.15),(-.58,-.30,.17),(.40,-.40,.19),(.56,.02,.17),(.24,.40,.14),(-.54,.30,.17)],[((.4,.12,.0),(.86,.2,.04)),((.4,-.16,.0),(.80,-.19,-.03))])
def m_r1(M):slab(M,[(-.40,-.40,-.30),(.42,-.34,-.26),(.36,.40,-.30),(-.28,.36,-.24),(-.44,-.26,.26),(.12,-.42,.34),(.42,.02,.22),(.22,.38,.28),(-.36,.22,.34)],[((0,.1,.2),(.05,.14,.62))])
def m_r2(M):slab(M,[(-.50,-.20,-.13),(.36,-.26,-.13),(.52,.12,-.10),(-.12,.34,-.13),(-.46,-.16,.13),(.30,-.24,.11),(.40,.10,.13),(-.16,.26,.13)],[((-.3,0,0),(-.74,.03,.02))])
