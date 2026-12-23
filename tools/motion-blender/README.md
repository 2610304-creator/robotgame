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

## Standing (V333)
Each side has its own stance in `clips.py`: `HERO` / `HEROF` Chugo, `THUG` / `THUGF` mass-production units, `VILLAIN` Slabshot (idle also in a fight). `aim(side, upper, forearm)` sets an arm from two directions in chest space. Rules: legs wide with the toes out, hips against shoulders, arms clear of the body and never half bent without a reason. `python3 bake.py idle fight` bakes only these.
The joint covers (`chest|waist`) are measured against the standing pose; after a change of `idle` compare them with the older standing pose before trusting the number.
