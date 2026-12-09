# Robot neck and hands (Blender)

The speed robot's neck and hands are modelled in Blender from script, then baked into `src/08b2-joint-mesh.js`.

    pip install bpy                     # Blender as a Python module (5.x)
    WHAT=neck ./rj.sh neck '[0,.12,-.04]' '[[0,.35,1.6],[1.1,.45,1.1],[1.6,.3,-.04],[-.8,.7,-1.3]]' neck.jpg   # preview renders
    HIDE=hf ./rj.sh hand '[0,-.22,0]' '[[2,0,.9],[-2,-.1,.6],[.5,-.5,2.1],[1.6,.9,-1.4]]' hand.jpg          # open hand (HIDE=ho: fist)
    python export.py && python mkjs.py  # export meshes -> joints.json -> src/08b2-joint-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_joints.py` holds the model, in game coordinates (x, y up, z forward):
- neck: a faceted socket collar with a silver lip and a front V notch rising out of the chest top (fixed to the chest), and a
  neck column with three vertebra rings, overlapping chevron throat plates, a back spine block and side struts (moves with the
  neck bone). The collar stays low so the head sits down on the chest with the neck tucked in.
- hand (right; the game mirrors it for the left): faceted palm with a raised pad, thumb root block, keeled red back armour,
  silver knuckle guard with a cap over each knuckle, wrist stem with an octagonal hinge barrel. Fingers reuse the game's own
  joint chains for the open hand and the fist; every phalanx is a faceted segment with a keeled back, with a hinge barrel at
  each knuckle.
Parts are named `<group>_<material>`: collar, neck, hb (hand base), ho (open fingers), hf (fist fingers).
`head_kit.py` the shared helpers (same as the head's). `robot-joints.blend` is the built scene for opening in Blender.
