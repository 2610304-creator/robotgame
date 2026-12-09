# Robot head (Blender)

The speed robot's head is modelled in Blender from script, then baked into `src/08b-head-mesh.js`.

    pip install bpy                     # Blender as a Python module (5.x)
    python render.py                    # Cycles preview renders v0..v3.png
    python export.py && python mkjs.py  # export meshes -> head.json -> src/08b-head-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_head.py` holds the model: an original angular hero head (helmet = a block cut by planes, with a keel crest and a rim panel line;
visor brow, dark eye band with pupil-less slit eyes, small silver mouthplate between V-shaped red cheek guards with intake slots,
hexagonal ear modules with light slits and swept-back fins). No gold, nothing round.
`head.py` the helpers. `robot-head.blend` is the built scene for opening in Blender.
