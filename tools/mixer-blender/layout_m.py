# Slabshot robot-mode layout: where every truck part sits on the robot.
# name: (bone, position in the bone frame, rotation steps [(axis, degrees), ...] applied in order (R = R1 @ R2 @ ...)).
# Applied to the part's own frame (the truck group minus its car-mode origin CP). Right-hand entries are mirrored for the left.
# Chassis pieces: the chassis is cut at truck-space planes (CUTS) and every piece gets its own place.
# Drum: the two halves split apart and stand behind the shoulders like wings, open side facing in, head end up.
WING=[('x',33),('z',23),('x',-95.73)]
LAYOUT={
 'cab':   ('chest',(0,.43,.654),[]),
 'wind':  ('chest',(0,.42,.465),[]),
 'backL': ('chest',(0,.45,-.562),[]),
 'backU': ('chest',(0,.45,-.614),[]),
 'roof':  ('chest',(0,.62,-.843),[('x',-90)]),
 'aframe':('chest',(0,.55,-1.107),[]),
 'drumR': ('chest',(1.15,.25,-2.3),WING),
 'ped':   ('chest',(0,-.34,-3.5015),[]),
 'chute': ('chest',(.85,1.79,-.95),[]),
 'lampR': ('hips',(.3,.32,.48),[]),
 'doorR': ('thR',(.42,-.9,.37),[('x',180)]),
 'doorFR':('thR',(.47,-.9,.422),[('y',-90),('x',180)]),
 'cabSR': ('chest',(.82,.43,.7285),[('y',180)]),
 'backLSR':('chest',(.85,.45,-.4812),[('y',-90)]),
 'backUSR':('chest',(.862,.45,-.6905),[('y',180)]),
 'chxA':  ('chest',(.85,1.79,.367),[]),
 'chxB':  ('chest',(.85,1.79,1.019),[]),
 'windSR':('chest',(.82,.42,.4232),[('x',-6.71),('y',180),('x',6.71)]),
 'tankR': ('waist',(.37,-.422,-.786),[]),
 'tankL': ('waist',(-.37,-.452,-.755),[]),
 'fenderR':('shR',(.731,.394,.05),[]),
 'wheelFR':('shR',(.6,.02,0),[]),
 'wheelBR':('elR',(.6,-.5,0),[]),
 'covRR': ('elR',(.6,-.5,0),[('x',-90),('t',(0,.55,0))]),
 'wheelMR':('knR',(.62,-.75,.2),[]),
 'covFR': ('knR',(.62,-.75,.2),[('x',-90),('t',(0,.55,0))]),
 'lbarR': ('ftR',(0,.06,-.722),[]),
 'frameF':('chest',(0,-1.6,-.148),[('x',-90)]),
 'frameTR':('thR',(-.4,-.72,-.432),[('x',-90)]),
 'frameKR':('knR',(-.4,.4,-.4525),[('x',-90)]),
 'frameER':('elR',(-.4,-1.35,-.452),[('x',-90)]),
 'frameAR':('waist',(.01,.08,-.32),[('t',(2.5,0,0)),('y',90)]),
}
# chassis cut planes in truck space; the legs/arms get the right (x>=0) or left half
CUTS={'frameF':[((0,0,1),.55),((0,-1,0),-1.075)],'ped':[((0,1,0),1.075)],
      'frameER':[((0,0,-1),-.55),((0,0,1),-.3),((1,0,0),0)],
      'frameTR':[((0,0,-1),.3),((0,0,1),-1.35),((1,0,0),0)],
      'frameKR':[((0,0,-1),1.35),((0,0,1),-2.4),((1,0,0),0)],
      'frameAR':[((0,0,-1),2.4),((1,0,0),0)]}
