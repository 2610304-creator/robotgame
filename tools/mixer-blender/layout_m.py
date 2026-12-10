# Slabshot robot-mode layout: where every truck part sits on the robot.
# name: (bone, position in the bone frame, rotation steps [(axis, degrees), ...] applied in order (R = R1 @ R2 @ ...)).
# Applied to the part's own frame (the truck group minus its car-mode origin CP). Right-hand entries are mirrored for the left.
# Chassis pieces: the chassis is cut at truck-space planes (CUTS) and every piece gets its own place.
LAYOUT={
 'cab':   ('chest',(0,.43,.61),[]),
 'wind':  ('chest',(0,.42,.40),[]),
 'backL': ('chest',(0,.45,-.57),[]),
 'backU': ('chest',(0,.45,-.67),[]),
 'roof':  ('chest',(0,.62,-.82),[('x',-90)]),
 'aframe':('chest',(0,.55,-1.08),[]),
 'drumR': ('chest',(.012,.2,-2.46),[('x',64.3)]),
 'ped':   ('chest',(0,.2,-2.46),[('x',64.3),('x',5.73),('y',90),('t',(0,-1.0,-1.81))]),
 'chute': ('chest',(.85,1.79,-.95),[]),
 'lampR': ('knR',(0,-.05,.34),[]),
 'doorR': ('chest',(1.38,.75,-1.7),[('y',-20)]),
 'tankR': ('chest',(1.3,-.75,-1.75),[('x',90)]),
 'tankL': ('chest',(-1.3,-.75,-1.75),[('x',90)]),
 'fenderR':('shR',(.74,.394,.05),[]),
 'wheelFR':('shR',(.6,.02,0),[]),
 'wheelBR':('elR',(.6,-.45,0),[]),
 'covRR': ('elR',(.6,-.45,0),[('x',-90),('t',(0,.6,0))]),
 'wheelMR':('knR',(.6,-.55,.2),[]),
 'covFR': ('knR',(.6,-.55,.2),[('x',-90),('t',(0,.6,0))]),
 'lbarR': ('ftR',(0,.06,-.76),[]),
 'frameF':('chest',(0,-1.6,-.13),[('x',-90)]),
 'frameTR':('thR',(-.4,-.35,-.47),[('x',-90)]),
 'frameKR':('knR',(-.4,.67,-.47),[('x',-90)]),
 'frameER':('elR',(-.4,-1.25,-.47),[('x',-90)]),
 'frameAR':('waist',(.01,.08,-.32),[('t',(2.5,0,0)),('y',90)]),
}
# chassis cut planes in truck space; the legs/arms get the right (x>=0) or left half
CUTS={'frameF':[((0,0,1),.55),((0,-1,0),-1.075)],'ped':[((0,1,0),1.075)],
      'frameER':[((0,0,-1),-.55),((0,0,1),-.3),((1,0,0),0)],
      'frameTR':[((0,0,-1),.3),((0,0,1),-1.35),((1,0,0),0)],
      'frameKR':[((0,0,-1),1.35),((0,0,1),-2.4),((1,0,0),0)],
      'frameAR':[((0,0,-1),2.4),((1,0,0),0)]}
