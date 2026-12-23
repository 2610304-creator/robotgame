# mixer-blender

The truck and the robot's inner blocks. The robot armour is `am_*` in tools/mech-blender/build_armor.py, the whole head (eyes included) is in tools/mech-blender/build_heads.py.
Since V320 the truck has rounded edges again (`done`, `rnd`), a closed shutter grille, light bars instead of round lamps, camera arms instead of mirrors, a low wind deflector and wheel covers.
`python3 export_m.py && python3 mkjs_m.py`, then `python3 build.py` in the root.
