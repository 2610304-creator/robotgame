# Robot head (Blender)

The speed robot's head is modelled in Blender from script, then baked into `src/08b-head-mesh.js`.

    pip install bpy                     # Blender as a Python module (5.x)
    python render.py                    # Cycles preview renders v0..v3.png
    python export.py && python mkjs.py  # export meshes -> head.json -> src/08b-head-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_head.py` holds the model, built in stages (`./stage.sh N` renders stage N):
1 proportion blockout (brow on the golden section), 2 primary masses (inner head, helmet shell, V brow, faceplate, V jaw guard,
ears, eyes), 3 plate split and layering (centre plate pointing onto the brow, side/back split, stepped back plates, faceplate
border line, stepped ears), 4 details (turbine ears with light rings and forward blades, forehead sensor, crown light lines,
side panel line, back vents, cheek intakes). Studied from Metal Cardbot faces (Red Blitz, Sky Gallop, Heavy Iron W, Blue Cop).
`head.py` the helpers. `robot-head.blend` is the built scene for opening in Blender.

Since V320 nothing in the game comes from here: the whole head is in tools/mech-blender/build_heads.py. Kept as the source of the old head.
