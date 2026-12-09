# Robot head (Blender)

The speed robot's head is modelled in Blender from script, then baked into `src/08b-head-mesh.js`.

    pip install bpy                     # Blender as a Python module (5.x)
    python render.py                    # Cycles preview renders v0..v3.png
    python export.py && python mkjs.py  # export meshes -> head.json -> src/08b-head-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_head.py` holds the model, proportioned on the golden ratio (top view length:width = 1.6, visor brim at 0.618 of the
head height): an angular hull helmet with a visor brim over deep-set pupil-less slit eyes, a crown rising and sweeping back over
the neck, twin top ridges ending in up-swept horns, a rim panel line, a small silver mouthplate between V-shaped cheek guards,
hexagonal ears with light slits and forward-pointing silver blades. No gold.
`head.py` the helpers. `robot-head.blend` is the built scene for opening in Blender.
