# The street lamp of map 2 (V356): src/09d6g-street-light.js puts one every 80 m or so along the streets, the ring roads and the avenues.
#   python3 b240_lamp.py   then   PAT='^b2[0-4]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs
# y = 0 the ground, the road lies towards +x, z along it. Two flat blades stand side by side with a slit of light between them, bend over
# the road and hold a long bar that is lit below. glowA is white here: the game gives every lamp the colour of its district.
import sys
from b210_towers import *
TOP=15.6
def b240(b):
    b.box('gun',1.9,1.7,1.7,0,.45,0,bev=.12);b.box('steel',1.5,.35,1.3,0,1.45,0,bev=.05)
    # a blade: upright to 10.6 m, then leaning over the road
    A=[(-.55,1.2),(.45,1.2),(.3,10.6),(-.35,10.8)];B=[(-.35,10.8),(.3,10.6),(2.55,TOP-.12),(2.0,TOP+.14)]
    for s in(-1,1):
        for P in(A,B):b.hull('gun',[(x,y,s*z) for x,y in P for z in(.17,.36)])
    # what joins them, and the slit
    for y in(1.9,9.9):bx(b,'steel',.5,.5,.34,-.08,y,0,'lrtu')
    bx(b,'dark',.16,7.5,.34,-.2,2.4,0,'lr');bx(b,'glowA',.1,7.3,.2,.02,2.5,0,'lr')
    # the head: a bar along the road, thin at its ends
    b.hull('gun',[(x,y,z) for z,w,h in((-2.9,.34,.12),(-1.1,.62,.3),(1.1,.62,.3),(2.9,.34,.12)) for x in(2.45-w,2.45+w) for y in(TOP,TOP+h)])
    quad4(b,'glowA',[(2.05,TOP-.02,-2.6),(2.85,TOP-.02,-2.6),(2.85,TOP-.02,2.6),(2.05,TOP-.02,2.6)],(0,-1,0))
    bx(b,'glowA',.05,.09,5.2,3.02,TOP+.02,0,'r')
def b240_l(b):
    bx(b,'gun',1.6,1.6,1.4,0,0,0,'fklrt');b.hull('gun',[(x,y,z) for x,y in((-.5,1),(.42,1),(.3,10.6),(-.35,10.8)) for z in(-.34,.34)])
    b.hull('gun',[(x,y,z) for x,y in((-.35,10.8),(.3,10.6),(2.55,TOP),(2.0,TOP+.14)) for z in(-.34,.34)])
    bx(b,'gun',1.,.24,5.6,2.45,TOP,0,'fklrt');quad4(b,'glowA',[(1.95,TOP,-2.8),(2.95,TOP,-2.8),(2.95,TOP,2.8),(1.95,TOP,2.8)],(0,-1,0));bx(b,'glowA',.05,.14,5.2,2.97,TOP+.02,0,'r')
    bx(b,'glowA',.98,7.3,.2,-.03,2.5,0,'lr')
if __name__=='__main__':
    for nm in('b240','b240_l'):
        reset();b=Bld(nm);globals()[nm](b);b.meta={};export(b,lod=False)
