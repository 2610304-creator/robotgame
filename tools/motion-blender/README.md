# Motion clips
`clips.py` writes the poses, `rig.py` solves the legs, `bake.py` samples them in Blender into `motion.json`, `mkjs.py` packs that into
`src/08i-motion-clips.js`; `src/08j-motion-play.js` plays them.

## Stairs (V322)
`stairUp` / `stairDown` give trunk, arms and rhythm on a nominal slope of 0.6. On a real flight `src/19b-stair-walk.js` takes over the legs:
- it reads the treads round the robot (plaza rows, decks, box steps) along and across its way; two steps the same way switch it on
- each foot is set down on one tread and stays there; the swinging foot follows a string pulled tight over the nosings
- the body rides on the mean of the treads, the hips go down for the standing leg's reach and up when the raised foot needs room
- `STK` / `STH` cap knee and thigh where the leg panels would touch, `ANKLIM` the ankle: past it the heel or toe comes up
- the steps of the flight no longer count as walls (`stairSkip`), so robots walk up building stairs instead of hopping
- pace on a flight: 0.6 of the run going up, 0.66 going down

`mkjs.py` also adds the per-frame changes and turn room of `tools/overlap` (see its README), so no parts cross in any motion.

## Standing (V336)
Plain and upright, knees and arms straight, on purpose (the big hero / thug / villain poses were asked to go): `HERO`, `THUG`, `VILLAIN` in `clips.py` differ only slightly, `fight` is the same as `idle`. `python3 bake.py idle fight` bakes only these.
The joint covers (`chest|waist`) are measured against the standing pose; after a change of `idle` compare them with the older standing pose before trusting the number.

## Moving (V338)
`GAITS` / `HEAVY` in `clips.py` drive one model for walk, run, sprint and back: planted feet move at the body's speed and roll heel - sole - toe, the swinging leg is a curve that meets the planted leg's speed at both ends, the body sinks into the standing leg and flies in a parabola, pelvis and shoulders turn against each other, elbows drive back.
- `stop`: let go of the stick above 0.42 of the run speed; `F.stopM` mirrors it so the foot that was coming down brakes.
- `jump`, `leap`: run on the vertical speed, 0 = take-off, .5 = top, 1 = touch-down; `leap` comes in with the forward speed, and the run goes on with the foot that lands. `dip`: knees giving after a landing, mixed over standing or running.
- `src/19-pose-transform.js` tips the whole body about its feet towards the push it gets (`bodyLean`, `LEAN`): starts, stops, bends. Everything above the ankles moves as one, so it cannot make parts meet.
- `view/plot.py walk,run 0 out.png` stick figures and joint curves; `view/loco.js`, `view/act.js` filmstrips in the game.
- Slabshot's shoulder caps meet the chest beyond .4 of arm spread: keep `ab` low in `HEAVY`.

## Attacks (V339): the blow starts at the ground

- `clips.py` holds trunk, arms, pelvis and the kicking leg of every attack (side R strikes; mirrored for the other side): hips coil, fire first, trunk and
  fist follow, the body settles over the braced front leg.
- `src/19d-attack-feet.js` does the standing legs in the game. Table `AFP`: footwork of each move (step, push, pass, cut, kick, fly, leap, brace).
  `atkSide()` picks the striking hand or leg from the foot that is in front (called where an attack starts), `aftPlan()` lists the steps, `aftFoot()` moves
  a foot (planted = fixed to the ground), `aftCatch()` brings the rear foot through while the body still slides, `aftLegs()` solves the legs onto the feet.
- Walking under an ultimate uses the legs of the locomotion clips (`locoLegs` in `src/19-pose-transform.js`); standing uses the `brace` footwork.
- `view/atk.js page out.jpg type "jab+cross/dist/run/yaw/t0/t1,..." N`: film strips of chains through the game's own `stepFighter`; prints slip of planted feet.

## Weight and stairs down (V340)
- Moving clips: the body drops into each landing fast and is pushed up slowly (`sink`), `dep` / `nod` / `sway` a little up, forearms and trunk give after the landing (`give`). `LEAN` and the landing dip in `src/19-pose-transform.js` swing a little slower. Speeds and strides are unchanged.
- Stairs down: longer, fewer steps; the front foot lands ahead of the body, the rear foot follows at once (`f.a`), arms swing with bent elbows.
- Joint limits on stairs are measured with the present panels (`STK` knee, `STH` / `thMax` thigh; the mixer truck's knee depends on the thigh); the hips rise when a leg would need more. `stairArms` keeps a hanging hand clear of a raised knee.
- Check: `tools/overlap/fd.js page out.json type stair down_1_170` (case_speed_frames; up, down, side, diagd) records a robot on the plaza flight.

## Climbing (V365)

`climb.py` (called from `clips.py`) makes `climb` and `mantle`. Its table `ST` holds per body: metres gained in a cycle, how strongly the speed surges, wall distance, width of the grip, roll, turn, sink and the phases at which hands and feet strike. After a change: `bake.py climb mantle`, then `mkjs.py climb mantle`. Extra fields of the clips: `stride` (metres per cycle, for `mantle` the edge height at which it begins), `v` (speed curve), `wall` (distance of the wall), `grab` (phase, side, x, y of each strike).
