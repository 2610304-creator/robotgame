# Robot inner frame and red armour (Blender)

Everything under the speed robot's red armour (the graphite / dark / silver frame) is modelled in Blender from script, then
baked into `src/08b3-frame-mesh.js` (decoded by `bakedMeshGeo` in `src/08b2-joint-mesh.js`).

    pip install bpy                     # Blender as a Python module (5.x)
    ./rj.sh el '[0,-.35,0]' '[[-1.9,-.2,.9],[1.9,-.1,.9],[.6,-.4,2.1],[-.9,-.9,-1.8]]' el.jpg   # preview one group
    python export.py && python mkjs.py  # export meshes -> frame.json -> src/08b3-frame-mesh.js
    python ../../build.py               # rebuild ruin-city.html

`build_frame.py` works in bone-local game coordinates (x, y up, z forward), right side only for the limbs (mirrored in the game).
The outer forms keep the game's loft silhouettes; the detail is real geometry:
- chest: rib block with stepped rib grooves, centre keel channel, silver V emblem; back vent with slots and louvres; faceted shoulder sockets
- waist: dark core, three rows of abdominal plates on a silver spine, side actuators, ribbed lumbar plate, octagonal waist bearing with lugs
- sh: shoulder hinge, inner block, upper arm with an inset front panel and centre rib, panel lines, piston in a back channel
- el: elbow hinge barrel between faceted clevis plates; gauntlet with a louvred vent, piston channel, panel lines, wrist trim ring
- th: hip block, core with an outer vent, inner inset with an actuator, hamstring piston pair at the back
- kn: knee hinge between clevis plates
- sn: calf with an inner vent, keeled calf plate, achilles piston, panel lines, ankle trim ring
- ft: ankle hinge and clevis plates, treaded sole with silver edges, ankle block with panel lines and a front step, ankle guards
Positions are stored at scale 2 (`s:2`) so the long leg parts fit the int16 range.

Shared helpers (boxes, lofts, hinges, clevises, pistons, vents, trim rings) live in `frame_kit.py`.
`saveblend.py` writes `robot-frame.blend`.

## Red armour

The red outer shell is built by `build_armor.py` and baked into `src/08b4-armor-mesh.js` as `ARMOR_MESH`.
In game it is added with `am('a_<group>', bone, mirror)` in `src/08c-chugo-car.js`.

    ./rja.sh sh '[0,0,0]' '[[1.6,.3,1.4],[-.4,.5,1.8]]' sh.jpg      # preview one armour group
    python export_a.py && python mkjs_a.py                        # armor.json -> src/08b4-armor-mesh.js
    python saveblend_a.py                                         # robot-armor.blend

Each plate keeps the old silhouette and gets real geometry detail: cut panel lines, inset panels, louvred vents, silver trim strips
and small bevels. Groups:
- shoulder shell with vents, a V line and a silver stripe, plus fin and bicep plate
- elbow cap and forearm armour
- thigh plates, knee cap with chevrons and a silver bar, shin guard
- toe and heel with a silver bar
- pelvis belt with a hex emblem, hip skirts, obliques
- chest shell with side vents and collar towers

Bevels are one segment, which keeps the file small (about 150 KB of mesh data).

Not used by the game since V317: the outer armour is built in tools/mech-blender/build_armor.py.
