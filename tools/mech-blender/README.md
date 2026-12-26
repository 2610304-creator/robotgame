# mech-blender

## Outer armour and heads (V318)
`armor_kit.py` + `build_armor.py`: every section of the body carries one or two large whole plates with flat faces, hard folds and chamfered rims; no cut lines inside a plate. Plates lap over each other at clearly different heights, metal guards show under and between them, and wide openings leave the mechanics visible.
`Fold` + `sl()` cut slabs from a folded sheet, `pn()` cuts panels from a smooth skin (`core`: the dark block that carries the plate on the frame). Sets: Chugo (`ac_*`), the five mass-production units (`ag_*`, one set), Slabshot (`am_*`).
`python3 build_armor.py [group ...] && python3 pack.py && node pack.mjs`, then `python3 build.py` in the root. `pack.py` merges the bare metal and the lights into the mechanics of the same bone, the paint stays its own group.

## Metal instead of clay, flat instead of round (V319)
Shape: `HARD=True` in `mech_kit.py` gives every solid flat faces, straight chamfers and clipped corners (cabins switch it off). In `armor_kit.py` `facet()` turns a smooth skin into flat facets with hard folds; `loaf(..., folds=, xs=)` places the folds of a helmet by hand. Plates that carry a block (`core`) or a hull must reach the body: no gaps.
Surface: `build_surface.py` bakes a tileable map in Blender (`out/surface.webp`: brushed grain, fine and broad unevenness); `metalSkin()` in `mech.js` lays it over steel and armour paint, so the gloss is never even. `rim` (one byte per vertex) marks the rolled edge of a plate, drawn as bare steel. Normals are octahedral, 12 bits per axis: flat faces mirror without waves.
Light: `src/20c-robot-env.js` gives robots in daylight a reflection with a dark ground, a bright horizon and buildings; the map's own pale one made paint look like clay. Car mode and the night maps keep theirs.

## Heads in the manner of film robots (V320)
`build_heads.py` (`c_head` Chugo, `g_head` mass-production units, `m_head` Slabshot) with the helpers in `head_kit.py`: `patch()` turns a small control cage into a plate (subdivision surface with chosen creases, thickness, bevelled rim marked as bare steel), `eye()` builds a camera eye (barrel, light ring, iris blades, lens) that sits deep under a brow and lids, `ear()` a turbine with a light ring, `blade()` fins. Dark `core()` hulls fill everything behind the plates. The eyes and their lights are part of the head group, so the old `HEAD_MESH` / `GRUNT_MESH` data is gone.
Chugo's head sits 3 cm higher and 2 cm further back than before: the chin must clear the chest panel when the head looks down (check the motions after changing a chin).

## Eyes (V321)

No eyeballs: `lens(M, U, L, pal, gap, rim)` in `head_kit.py` sets a flat light plate into a dark plate between the lids. `U` and `L` are its upper and lower edge; if `U` starts at x = 0 the plate runs across the face as one visor, otherwise there is one eye per side. Chugo has two slanted eyes, the mass-production units share a slim chevron visor, Slabshot has a heavy one.

## Mask faces (V322)
No human features: no nose, lips, cheekbones or chin pieces. Under the helmet's brow lies one dark eye slot with the lenses of V321, below it a
single plain mask with two side slats and flat cheek guards, open nowhere. `head_kit.py`: `prow()` makes the mask from faces that are really
planar (inner fold, outer edge, one depth), `flat()` a hard-faced plate, `louvre()` the side slats. The dark core behind reaches the temples, so
no light shows through beside the eyes.

## Closed-helmet faces (V323)
A bright mask that stood out in front of the eyes read as an ape's muzzle. The lower face is now a dark plate (GRA) that stands upright or slopes
back from the eyes to the foot, never in front of the lenses, and the painted cheek guards close in on it down to the foot. The dark cores must stay
2-3 cm behind the plate, and the lower corners of the side slats inside the cheek guards. Its top edge keeps clear of the dark plate round the lenses.

Slabshot's head (`m_head`, V326): a wide bucket helmet with a square brim, a broad block crest, one level visor and a flat mouth plate in two tiers that stays behind the visor. `bar(M, x, w, h, path, pal)` lays a raised rail over the shell along (y, z, share of height); the two rails run into the collars of the exhaust stacks. The dark blocks under the brim and behind the side guards close every slit, look from behind and from the side after a change.

Mass-production units, back (V327): `g_back` is one slim set of plates (spine, vented upper plates, tapering lower plates) modelled on a flat back at z = -.60. `gBackFit` in `src/08d-grunt-bot.js` lays it onto each unit's own rear window and roof with the three depths in `GBACK`; it folds once, along the seam between the upper and the lower plates, so no piece may run across that seam. If a unit's rear window or roof changes, measure the depths again. `g_axle` is the boxed arm that carries a back wheel.

Slabshot's drum shield (V328): `m_d*` in `build_armor.py` are the pieces one drum half opens into in guard: `dc` front plate, `dw` side plate, `dt` + `dh` upper end and its painted cap, `db` + `dp` lower end (front and side petal), `dk` the frame inside. They are drawn in the drum's own frame (z along the axis, mouth at -z, x away from the robot, y to the outer side) on the same profile as the drum in `tools/mixer-blender/build_mixer.py`; change both together. `src/08d2-drum-open.js` moves them (`DRUM_OPEN`: how far) and swaps them for the plain shell while `P.dop` > 0; the truck and the robot's back never show them. The hands reach into the drum up to x = .57, so the frame starts at x = .60 there. Every slide rod must still reach into its sleeve when open.
`metalSkin()` works out the logarithmic depth with `centroid`: without it hidden walls seen edge-on showed through the plates as single dots.

## Chugo's arm blades
`build_blades.py`: `c_br` rail with the scabbard (set into the forearm), `c_bb` the blade, one piece from the root to the point, modelled drawn. `src/19c-arm-blades.js` (`BAY`) opens the door shield and draws the blade out over the back of the fist; stowed it is shorter along y (`k0`), so it fits the bay without a second sliding piece. In the dash the trailing arm swings wider while a weapon is out (`19-pose-transform.js`), so blade and cannon pass outside knee and wheel.

## Arm cannons of the mass-production units
`build_cannon.py`: `g_gb` collar, receiver, armour and charging tube, `g_gr` barrel and muzzle, one design for g1-g5. `src/19d-arm-cannons.js` folds the hand flat into the wrist, then draws the receiver and out of it the barrel; `CNG.muz` is where shots and the flash start. Checked with `tools/overlap/fdw.js`.


## Chugo's arm cannons (V342)
`build_chugo_cannon.py`: `c_gb` receiver (collar, folded cheek armour, energy cell, sight, power pack), `c_gr` two rails held by three coils, muzzle with jaws, `c_gs` three barrels round a glowing core (turn while he shoots), `c_gf` one fin. Everything in front of the collar is drawn at 1 : `K` (1.2 stouter).
Own data file, so the big one stays as it is: `python3 build_armor.py ac_gb ac_gr ac_gs ac_gf && python3 pack.py chugo && node pack.mjs chugo` -> `src/08b3b-chugo-cannon-mesh.js`; without `chugo` both leave these pieces out.
`src/19f-chugo-cannon.js`: hand folds into the wrist, receiver comes out and spreads (only once it is past the door shield, so the cheeks never touch it), rails run out, fins open. `CGN.muz` is the muzzle. Checked with `CN=1 node tools/overlap/fdw.js page out.json speed open | gun ... | live ... | dashr`; only the set-in mounts touch (collar in the wrist, barrels in the receiver, fin pins).
In his gun mode the off-side arm may turn further in (`GUN.inC` .72 instead of .24, aim error 25 -> about 7 degrees when he runs sideways) and the shoulders slide out by `GUN.shx` .04, otherwise they graze the doors with both arms up.

## Shoulder line round the neck (V342)
`build_traps.py`: no ring round the head any more, and every type has its own style. `c_trap` Chugo (V344): clean and low, one flat panel a side that falls from the neck to the shoulder with its front edge swept back and one dark line across; its dark foot follows the bonnet 2 mm above it (`bonnet()`: heights measured in the game). `block()` gives the corners of a slab from its planes. `g_trap` mass-production units: on each side dark lapped wedges and a ram climb from the shoulder to the neck; a long folded blade sweeps from high outside and behind down to a point beside the chin, a steeper one stands behind it next to the head, so both sides form a V. `strip()` makes the folded sheet: one pair of directions along the whole ridge keeps every face flat, heights are mitred at the folds. The rim of the well (`yoke`) is bare metal now. `throat()` in `build_mech.py` gives both necks lapped straps and nape guards. The pieces are drawn in the robot only (`kin` .84-.93). Room for them: the head sweeps x < .28 up to .2 above the bonnet and x < .34 up to .4; the shoulders start at x = .86 (Chugo) and .72 (mass-production units).
Slabshot's neck: the neck bone sits at the centre of a ball low in the chest (0, .935, 0) and the head .10 above it (closed truck: still .14, key 0 in 08-robot-model.js). `m_neck` in `build_mech.py` is the hollow cup that rides on the ball; `neckwell()` in `build_armor.py` (part of `am_chest`) holds the ball, the pit with its throat rams, the throat chevrons and the steps at the nape. `m_yoke` is the right half of the trapezius (mirrored in the game): heavy square blocks stepped like a tank's (V344), a tall one beside the head and a lower one outside, each a massive painted cap on a dark body, and a thick dark buffer slab in front. It is a group of its own (08d1-mixer-blender.js, `kin` .80-.92) that grows out of the shoulder after the cab panels have passed. The top deck is cut open in tools/mixer-blender (`r_chest`; `python3 mkjs_m.py r_chest r_neck` takes over only these groups). The head nods -.47 .. +.37 and turns up to .5 in the clips: keep the pit below y .94, the throat behind z .36 below 1.0, and beside the head stay outside x .44 above y 1.1. The raised shoulder housings need the outer edge inside x .85 at y 1.12 and .80 at y 1.2.

## Slabshot's concrete round and gripping hand (V347)
`build_shell.py`: `m_rb` pointed cannon shell (lathe; tip along +z), `m_hg` fingers closed round the barrel, and set liquid concrete (`flow`: Blender metaballs run together, uneven skin, decimated; no steel in it): `m_sp0/1` a splash on a wall (x, y the wall, z how far it stands off, open at the back), `m_r0..2` flying splashes. The game lays the splash over the target itself (V349, `16a`): `skinBuild` measures the skin of every robot and car once as a distance grid, `crustHit` looks for the broadest piece of skin near the hit and bends the splash onto it, only on the side that was hit; nothing goes round to the back. Since V350 the skin of a robot is measured in its cast pose (`castPose`, clip `concA`) with arms and legs, so the splash runs over them too; triangles that would hang in open air are left out and the rim is smoothed (`L.rim`). `python3 build_armor.py am_rb am_r0 am_r1 am_r2 am_sp0 am_sp1 am_hg && python3 pack.py shell && node pack.mjs shell` -> `src/08b3c-shell-mesh.js`. Tones 17/18 of `MECH_PAL` are cast concrete.

## Chugo's open chest (V391)
`c_keel` in `build_armor.py` (`ac_keel`): the steel column that stands in the gap between the two halves of the car front: dark core that narrows downwards, spine with bearing, two rams, the seat with the whole hexagon emblem, a prow in two pieces. The old strut in `c_chest` went for it. `c_trap` in `build_traps.py` has two lugs a side that carry the raised bonnet halves.
The pose is `CHV` in `src/08c2-chest-open.js`, the bent edges come from `tools/car2-blender/chest_open.py`. `python3 build_armor.py ac_keel ac_trap && python3 pack.py && node pack.mjs`.
`mech.js` is the frame that `pack.mjs` fills in for `src/08b3-mech-mesh.js`: whoever changes the code in that file must change it here too, or the next pack brings the old code back.
