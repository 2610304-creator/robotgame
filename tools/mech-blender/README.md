# mech-blender

## Outer armour and heads (V317)
`armor_kit.py` + `build_armor.py`: painted plates with real gaps, metal under-plates, louvres and light slots, plus the helmets, for Chugo (`ac_*`), the five mass-production units (`ag_*`, one set) and Slabshot (`am_*`).
`python3 build_armor.py [group ...] && python3 pack.py && node pack.mjs`, then `python3 build.py` in the root. `pack.py` merges the bare metal and the lights into the mechanics of the same bone, the paint stays its own group.
