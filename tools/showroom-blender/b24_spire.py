# 24 기계 첨탑: a terraced metal tower; two-storey lobby a robot walks into, above it chamfered tiers with brass bands, ribs,
# red light lines and screens, slanted buttresses and a finned crown
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def cham(w,d,c):return [(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
def build():
    b=Bld('b24')
    b.box('conc',58,.3,46,0,.15,0,bev=0)
    b.house(36,26,0,.3,-4,floors=2,FL=12,m='gun',doors=(('f',0),),sides='fblr',use='lobby',uses=['lobby','office'],seed=241,trim='glowA',parapet=False)
    y=25.2
    for k,(w,d,h) in enumerate(((34,26,30),(28,21,28),(22,16,24),(15,11,18),(8,6,12))):
        b.prism('gun' if k%2==0 else 'dark',cham(w,d,w*.12),y,y+h,0,0,-4)
        b.prism('brass',cham(w+.8,d+.8,w*.12+.1),y+h-1.2,y+h,0,0,-4)
        n=max(2,int(w/4))
        for i in range(1,n):
            u=-w/2+w*.12+(w-w*.24)*i/n
            for zz in (-4-d/2-.35,-4+d/2+.35):b.box('steel',1.0,h-2.4,.7,u,y+h/2-.6,zz,bev=.05)
        for sx in (-1,1):b.box('glowR',.25,h-3,.25,sx*(w/2-w*.06),y+h/2-.6,-4-d/2+w*.06-.05,ry=sx*PI/4,bev=0)
        if k<2:
            b.box('dark',12,7,.6,0,y+h*.5,-4-d/2-.4,bev=.06);b.box('holo',10.6,5.8,.2,0,y+h*.5,-4-d/2-.75,bev=0)
        y+=h
    # slanted buttresses from the plinth to the first tier
    for sx in (-1,1):
        for zz in (-12,4):b.beam('gun',(sx*28,.3,zz),(sx*17.2,40,zz),2.2,2.2)
    # crown: angled fins and a mast
    for sx in (-1,1):b.box('steel',1.2,14,5,sx*2.6,y+5,-4,rz=sx*.35,bev=.05)
    b.box('glowA',3,.4,3,0,y+.2,-4,bev=0);b.antenna(0,y,-4,h=16)
    for x in (-24,24):b.lamp(x,.3,-20,h=9,ry=PI)
    b.meta={};return b
if __name__=='__main__':
    reset();export(build())
