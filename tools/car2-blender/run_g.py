import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'kit.py')).read())
clear_scene()
exec(open(os.path.join(D,'gcar_body.py')).read()); exec(open(os.path.join(D,'gcar_styles.py')).read())
ONLY=os.environ.get('ONLY','g1,g2,g3,g4,g5').split(',')
META={}
def make(key):
    P=STY[key]; c=Car(key+'_',P)
    build_body(c,scaledwin(c,P['win']),pillar=[(a*c.k,b*c.k) for a,b in P['pill']],dlo=P['dlo'],belt=P['belt'])
    rocker(c,P['rocker']); interior(c)
    mirror_pod(c,key+'_mir',c.zA-.16*c.k,'paint')
    for z in (.3*c.k,-.38*c.k): handle(c,key+'_hd%d'%int(z*100),z,c.yc-.035,'door',P['handle'])
    fr,rr=FR[key]; fr(c,proj(c,c.front,(0,0,1)),key+'_f'); rr(c,proj(c,c.rear,(0,0,-1)),key+'_r')
    lean(c,P.get('lean',.4),P.get('leanR',.12))
    return c
CARS={k:make(k) for k in ONLY}
for k in ONLY: wheel_parts('gw'+k[1]+'_',STY[k]['wheel'])
