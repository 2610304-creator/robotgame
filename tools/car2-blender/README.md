# car2-blender: Blender-built car bodies

Every car is built in Blender (bpy) in the game's car space, with x across, y up, z forward and the ground at y=0. Each one is a right half, and the game mirrors it for the left side.

Every piece carries one or more `panel|material` labels. The panel name (nose, hood, fender, door, window, quarter, trunk, tail, cabin, rearWin, floorF/M/R) says which transforming part the piece rides on.

## Files

| file | what it does |
|---|---|
| `kit.py` | Shared kit: grid pieces (points plus one label byte per cell), mesh pieces, preview materials, `build_objects`, and `export` to json. |
| `chugo_body.py`, `run_chugo.py` | Chugo's body skin with pressed shut lines, rolled arch lips, and the sealed greenhouse. Pieces are `cb_*` and `cg_*`. |
| `gcar_body.py` | The mass-production car generator. A `Car` holds the plan, side and roof profiles. `build_body` makes the skin (labelled into panels, with grooves), wells, floors, greenhouse, glass and seals. It also provides lamp, grille, mirror, handle and rocker builders. |
| `gcar_styles.py` | The five original designs `g1`..`g5`: proportions, window graphic, front and rear lamp and grille sets, and wheel styles `gw1`..`gw5`. |
| `run_g.py`, `run_gx.py` | Builds the cars (`ONLY=g1,g3`) and exports `gcars.json`. Set `SAVE=1` to also write `grunt-cars.blend`. |
| `rg.py`, `render_scene.py`, `rall.sh` | Cycles previews: wheels placed at the four corners, with a plain tyre. |
| `mkjs.py` | Converts json to `src/08b8-car2-mesh.js` (`CAR2_MESH` plus the `car2Geos` loader). |

## Rebuild

```
BPY=/path/to/python-with-bpy
$BPY run_chugo.py                                   # -> chugo.json
ONLY=g1,g2,g3,g4,g5 SAVE=1 $BPY run_gx.py           # -> gcars.json, grunt-cars.blend
python3 mkjs.py chugo.json gcars.json               # -> src/08b8-car2-mesh.js
cd ../.. && python3 build.py
```

## In the game

- `src/08c-chugo-car.js` (Chugo) loads the `cb_` and `cg_` pieces into its car, then cuts it into panels.
- `src/08d0-grunt-car.js` (`gruntCar`) puts each `gN_` piece straight onto its panel part.
  - The cabin interior (`tools/mech-blender/build_cabin.py`), wheel tubs and door mirrors are shown in car mode only.
  - It builds the wheels from a lathe tyre plus the `gwN_` rim pieces.

## Format and materials

- Grids store only their points. The game triangulates them and computes smooth normals.
- A grid with `r`/`o` is an offset copy of another grid: the roof liner is the roof moved along its normals.
- Grooves (`trim`) are unlit near-black. There is no ambient occlusion in the game, so a lit groove would catch the sky.

## Soft surfaces and a touch of the future (V320)
- `kit.py`: `soft`, `hinge` and `fillet` round the profiles, `archlo` gives a round wheel arch. The body section keeps its planes; the edges between them roll over. Chugo has the same functions twice: `chugo_surface.py` and `src/08c-chugo-car.js`, change both together.
- Mass-production cars: `led()` lays a thin light line in a black channel, `px()` makes a row of light pixels, `mirror_pod` is a rear-view camera, handles are flush, wheels have an aero ring. No bright chrome.
- `endshape` bends the nose and tail; on a short overhang (`g2`) it starts later (`LZ`, `ep`, `AR` in the style) so the arch stays clear of the tyre.

## Panels in robot shape (V324)
The car panels hang on the robot as armour, so while a panel moves to its place it bends into a plate that suits the limb: tapered ends, cut corners,
edges folded round the arm or leg. In car mode every panel keeps its exact shape.

- `panel_form.py dump.json ... [-- types]` holds the shapes as Blender lattices with straight interpolation (crisp folds) and writes
  `src/08k-panel-data.js`. Shapes stand in the space of the bone that carries the panel; left panels use the mirrored lattice. `seat` pushes a plate
  against the limb until just before it touches, so no gap stays behind it. For every panel it prints the crossings that are new against the
  same panel cut but not bent. Run it with all types when `panel_forms.json` is missing.
- `panel_dump.js` writes the dump: the triangles of each robot as it stands, with the bone and panel matrices. Take it from a build without the
  bending (it needs a test page that exposes `ALL` and `pose` as `window.__R`).
- `src/08l-panel-form.js` cuts the panels along the lattice lines at load, works out both shapes, and rewrites only panels in motion (20 steps);
  dents follow the same bending. Not bent: wheels, glass that only shows in the car, the bonnet halves, Chugo's nose.
- The new contacts allowed are the thigh clips set into the hip plates.

## Neck well, back armour and bumper halves (V325)
- Neck: the bonnet's inner halves (`p.slide`) stay folded away under the outer ones on the robot, so the neck stands in an open well. `build_armor.py`: `well` (ribbed walls, rams, struts, hoses round the bearing), `yoke` (U-shaped rim), used by `c_chest` and `g_chest`; the mass-production units share one rim, `ag_yoke`, set to each unit's bonnet by `YOKE` in `src/08d-grunt-bot.js` (height, pitch, width, length). The bearing ring is `collar` in `build_mech.py`.
- Chugo's back: `c_back` (spine, shoulder plates with vents, lower plates; they follow the roof panel, `BACK_U` / `BACK_L`) and `c_warm` (swing arm, damper, hub carrier of a front wheel; mirrored for the left).
- Chugo's bumper halves are exact mirror images; `seam` in `panel_form.py` draws their inner edges onto the middle plane, `bonnet` ends the bonnet halves at the bumper's rear edge.
- `src/08l-panel-form.js` rewrites only the triangles that move (they come first in the buffers).

## Slabshot's belly (V327)
- `m_belly` in `panel_form.py` bends the truck's lamps and bumper corners (parts 1 and 2) into stomach plates: they taper straight to the hips, the outer edges fall back, the lower outer corner is cut. Nothing is added between the halves, because the chest comes down there when the robot bends.

Back plates (parts 2, 3): `c_back` and `g_back` press them onto the torso in robot mode; `python3 panel_form.py --refit 2 3` recomputes only those lattices without a dump. The armour on them follows by `BACK_U`/`BACK_L` (tools/mech-blender/build_armor.py) and `GBACK` (src/08d-grunt-bot.js).
