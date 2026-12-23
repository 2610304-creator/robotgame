# mech-blender

## Outer armour and heads (V318)
`armor_kit.py` + `build_armor.py`: every section of the body carries one or two large whole plates with flat faces, hard folds and chamfered rims; no cut lines inside a plate. Plates lap over each other at clearly different heights, metal guards show under and between them, and wide openings leave the mechanics visible.
`Fold` + `sl()` cut slabs from a folded sheet, `pn()` cuts panels from a smooth skin (`core`: the dark block that carries the plate on the frame). Sets: Chugo (`ac_*`), the five mass-production units (`ag_*`, one set), Slabshot (`am_*`).
`python3 build_armor.py [group ...] && python3 pack.py && node pack.mjs`, then `python3 build.py` in the root. `pack.py` merges the bare metal and the lights into the mechanics of the same bone, the paint stays its own group.
