# Chugo's car details (Blender)

The car body itself (paint skin, glasshouse, cabin) is still lofted in `src/08c-chugo-car.js`. The detail parts on it are
modelled in Blender from script and baked into `src/08b5-car-mesh.js` as `CAR_MESH`:

- front: lamp band with four projector lamps (stepped chrome bezel, reflector bowl, lens, emitter, LED halo), 3D honeycomb
  grille bay, hex badge, lower honeycomb intake with slats, carbon splitter with end fences and dive planes
- rear: LED light bar in a recessed channel, chevron lamp clusters under smoked lenses, finned carbon diffuser,
  quad double-wall exhaust tips
- side: aero mirror pods on blade stalks, louvred wing gills that follow the body skin
- hood: louvred bonnet vent with a chrome surround
- wh / wc (wheel-local, mirrored for the left wheels): 10-spoke face with grooved spokes, polished lip, hub boss, cap and
  lug nuts, cross-drilled disc, four-piston caliper

The car-space parts are added to the car before it is cut into its transforming panels, so each piece follows its panel
into robot mode (the lamps and grille end up on the chest).

    pip install bpy                       # Blender as a Python module (5.x)
    python export_c.py && python mkjs_c.py   # car.json -> src/08b5-car-mesh.js
    python saveblend_c.py                 # robot-car.blend
    python ../../build.py                 # rebuild ruin-city.html

`build_car.py` ports the body surface functions (`ccA`, `ccH`, `ccX`) so the gills and the bonnet vent sit on the skin.
Positions are stored at scale 4 (`s:4`).
