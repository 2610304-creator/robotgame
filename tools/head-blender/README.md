# Robot head (Blender)

The speed robot's head is modelled in Blender from script, then baked into `src/08b-head-mesh.js`.

    pip install bpy                     # Blender as a Python module (5.x)
    python render.py                    # Cycles preview renders v0..v3.png
    python export.py && python mkjs.py  # export meshes -> head.json -> src/08b-head-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_head.py` holds the model (Metal Cardbot style: helmet loft + booleans, raised centre plate and gold blades, gold V brow, V mask, red V jaw guard, round ears with vented gold centres, slit eyes);
`head.py` the helpers. `robot-head.blend` is the built scene for opening in Blender.
