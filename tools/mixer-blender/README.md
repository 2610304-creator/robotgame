# mixer-blender

The truck and the robot's inner blocks. The robot armour is `am_*` in tools/mech-blender/build_armor.py, the whole head (eyes included) is in tools/mech-blender/build_heads.py.
Since V320 the truck has rounded edges again (`done`, `rnd`), a closed shutter grille, light bars instead of round lamps, camera arms instead of mirrors, a low wind deflector and wheel covers.
`python3 export_m.py && python3 mkjs_m.py`, then `python3 build.py` in the root.

Since V321 no two materials share a face: where one piece ends flush with another, the hidden one stops 2 to 3 mm short (rail and flanges, barrel and end rings, door glass and gasket, chrome and lamp housings). Keep it so when adding pieces: coplanar faces flicker.
