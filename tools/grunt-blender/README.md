# Mass-production units' robot kit (Blender)

The five mass-production units (g1–g5) now share Chugo's skeleton and height (head at about 4.7) and are rebuilt the
same way Chugo was: Chugo's Blender inner frame and joints (`FRAME_MESH`, `JOINT_MESH`) in dark gunmetal, plus their
own armour kit modelled here and baked into `src/08b6-grunt-mesh.js` as `GRUNT_MESH`.

Style: an original live-action "movie drone" look: lean and predatory rather than a boxy toy. Thin layered shard plates
in the unit's paint over a graphite under-frame, spikes and fins sweeping back, silver teeth and claws, red eye cluster.

- g_head: dark skull, graphite muzzle with a mouth slot and silver teeth, mandibles, painted brow visor, two slanted main
  eye slits plus two small eyes, crest blade, swept horns, cheek fins, cables
- g_chest / g_waist / g_hips: pec shards, collar spikes, back spines, oblique plates, crotch plate and skirts
- g_sh / g_el: three-shard pauldron with a spike, bicep shard, elbow spike, forearm blade with teeth, chevron top plate
- g_th / g_kn / g_sn / g_ft: thigh plates, knee spike, shin guard with calf fins, three talon toes, heel spur

Each group is bone-local (the right limb; `gruntBot` in `src/08d-grunt-bot.js` mirrors it for the left). Parts are named
`<group>_<material>`: car = the unit's paint, graphite, dark, silver, eye.

    pip install bpy                         # Blender as a Python module (5.x)
    python export_g.py && python mkjs_g.py  # grunt.json -> src/08b6-grunt-mesh.js
    python saveblend_g.py                   # robot-grunt.blend
    python ../../build.py                   # rebuild ruin-city.html

`frame_kit.py` / `head_kit.py` are the shared helpers from `tools/frame-blender`.

The car panels' robot-mode layout is in the `if(VR)` block of `src/08-robot-model.js`: car front on the chest, bonnet
halves flat on the chest top, roof hunched on the back, doors raised behind the shoulders as wings, front wheels behind
the shoulders, rear wheels on the outer calves, rear bumper sliding into the pelvis.

Since V317 only `g_head_eye` comes from here; the body armour and the rest of the head are `ag_*` in tools/mech-blender/build_armor.py.
