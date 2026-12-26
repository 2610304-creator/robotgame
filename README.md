# 폐허 도시 파이트

플레이하는 파일은 `ruin-city.html` 하나예요. 이 파일은 `src/` 폴더의 조각들을 이어 붙여 만든 결과물이에요.

## 고치는 방법
1. `src/` 안에서 고칠 기능의 파일을 열어 고쳐요. 파일 이름의 번호 순서대로 이어 붙여져요.
2. `python3 build.py` 를 실행하면 `ruin-city.html` 이 다시 만들어져요.
3. `python3 build.py --check` 는 `ruin-city.html` 이 `src/` 와 같은지 확인해요. 다르면 1을 반환해요.

## 파일 지도
| 파일 | 내용 |
|---|---|
| 00-page-head.html | 화면(HTML/CSS)과 버튼 |
| 01-renderer-scene | 렌더러, 장면, 하늘 |
| 02-physics-rapier | Rapier 물리엔진 연결 (부품, 잔해, 차, 바닥 타일) |
| 03~07-world-* | 도시 생성: 지형, 도로, 블록, 지구, 고가도로, 청크 |
| 08-robot-model | 로봇 모델(뼈대, 외장, 자동차 모드) |
| 09-arena-props | 소품, 1대1 경기장 |
| 10-fx-audio-collision | 입자, 소리, 충돌 |
| 11-fighters-damage | 로봇 능력치, 피해, 부품 떨어짐 |
| 11a-crumple-data, 11b-crumple | 맞은 자리의 철판이 구겨지는 효과 (블렌더 `tools/fx-blender/crumple.py`) |
| 12-ult-flame-sword | 불꽃 효과, 예전 불꽃검(지금은 쓰지 않음) |
| 13-sparks-explosions | 스파크, 폭발, 그을림 |
| 14-dismemberment | 팔다리 절단, 잘린 단면 |
| 15-hero-moves-blades | 추고 격투 기술, 검술, 점프 내려찍기, 반 가르기 |
| 16-shots-cannons | 캐논 탄, 콘크리트 |
| 17-input-ai | 입력, CPU |
| 18-update-match | 매 프레임 갱신, 라운드, 부대전 |
| 19-pose-transform | 서기·걷기·기어가기 등 자세와 변신 |
| 20-camera-roster | 카메라, 로봇 선택 |
| 21-layout-map | 화면 배치, 지도 |
| 22-main-loop | 메인 루프 |
| 99-page-tail.html | 마무리 태그 |

## 유기적 도로 / 지역 (src/05c, 05d)
- `05c-organic-city.js`: 교외·신도시의 간선(1.5km) 셀 11개는 격자 소도로를 없애고 곡선 도로망으로 바꿈
  - `warp` 휘어진 격자, `radial` 원형 신도시(중앙 로터리 + 순환도로 + 방사형 도로), `loops` 굽은 간선 + 고리형 골목·막다른 길
  - 도로 사이 땅은 직사각형 부지로 채워 기존 건물 생성기(genBlock)로 지음 / 인도·가로등·가로수·로터리·교차로는 청크마다 그림
  - `orgPad`가 지면 높이(도로 0, 인도·부지 PAD)를 판정
- `05d-districts.js`: 지역 이름(`districtAt`), 지도 경계선·이름표, 지역 진입 배너

## 사이버 도시 쇼룸 (src/09b-cyber-showroom.js)
- 자유(오픈맵) 모드는 기존 도시 대신 x=30000의 투명 유리 바닥 쇼룸에서 시작(그 영역은 지면 0·벽 제한 없음)
- `SHP` 목록의 건물 13종이 x축으로 일렬 배치, 각 앞에 이름표 / 움직이는 부품은 `K.mov`
- 쇼룸에 있는 동안 밤하늘·조명으로 전환, 나가면 복구(`shTick`)

## Death and hits without a stall (V341)

- A hit only notes its dents (`crumple` in `src/11b-crumple.js`, see V380); `dentStep` works them out in slices of about 3.5 ms per frame, one
  after the other. The result is bit for bit what doing it at once gives. Only the touched stretch of each vertex buffer is uploaded (`upRange`).
- `meshCopy` makes the flying copies of torn-off parts, so a dent still on its way reaches the copy too. `dentFlush` finishes waiting dents
  before the scorch swap and before a panel is bent.
- The blast of a dead robot no longer sets `hitstop`.

## Gun mode of the mass-production units (V342)

- Clips `gunLow`, `gunCarry` (nothing to shoot at), `gunAim`, `gunMove` (firing), `gunKick` (one shot) in `tools/motion-blender/clips.py`. After `bake.py` run
  `python3 mkjs.py gun`: only these clips are replaced, all others stay bit for bit (another Blender version bakes some of them slightly differently).
- `src/19e-gun-pose.js`: `gunStep` trigger and how far the guns are up (`P.aimW`), `gunFace` heading, `gunTrunk` trunk, `gunArms` puts both barrels on the line of
  fire whatever the trunk does. The legs follow the way he goes; past about 100 degrees they run backwards (`F.gunRev`), speeds are unchanged.
- Standing and firing uses the footwork `gun` of `src/19d-attack-feet.js`: one foot steps ahead, afterwards both walk back under him.
- Overlap check: `tools/overlap/fdw.js page out.json g3 gun "90_1_1,0_0_2"` (angle_stick_fire). Film strips: `tools/motion-blender/view/gun.js`.

### Chugo's weapons and Slabshot's cannon (V345)
No ultimates and no gauge any more. Chugo has two buttons: attack 2 (K) takes the blades out or puts them away, the button on the left (L, `bS`) the guns; also straight from one to the other (`setWeapon`, `P.blade` / `P.gun`). The old weapon is stowed first, never both out.
`src/19g-chugo-gun-mode.js` (`CGUN`): holding attack 1 fires, every eighth round bursts; running speed stays full. The car, concrete and the loss of both arms put the guns away. The CPU takes the guns from afar (> 15) and the blades close by (< 9). Poses and aiming are those of `19e-gun-pose.js`.
Slabshot's `bS` fires the concrete cannon whenever he likes (state `ult`); pressed again while it is up he keeps it on the shoulder and fires about one round a second. Whoever has just been encased cannot be encased again for 4 s after breaking free (`P.concT`), the rounds only stagger him. The set concrete (V350, `16a-concrete-round.js`) covers most of the side that was hit (`CKZ`: spread for robot and car), never the back. A cast robot stands in the clip `concA`, strains against it for the last `CBR.t` s (`concB`, crumbs and dust) and bursts out of it (`crustBurst`, `concC` for `CBR.out` s, untouchable meanwhile); `crustPieces` cuts the very shape that lay on him into the flying slabs. Enemies are held 3 s, the player 1.3 s. The CPU waits `ucd` seconds between two shots.

His firing pose is the Blender clip `canFire` (`can_fire()` in `tools/motion-blender/clips.py`, 1.9 s on the clock of state `ult`; .6 and 1.65 are the same pose, so rounds chain): wide stance (`brace` in `19d`, the leg under the cannon behind), recoil through trunk and hips. The stance (V348) is a long lunge: feet `BRF`, wider joint limits `LUNGE` in `19d-attack-feet.js`, also while the stick is held (`braceFeet` steps the feet round when he turns); the rear ankle and front shin may overlap a little here (the user's wish). `canRecoil` tilts the cannon on its bed so that the barrel stands level (`CNR.up`, `CNR.max`), runs it forward by `CNR.run` (.31: less folds the arm so far that its two wheels meet) and back by `CNR.back` with the shot; `canGrip` solves the arm so that the hand stays closed round the front barrel piece (`m_hg`). The round (V347) is a glowing ball of concrete plates (`tools/mech-blender/build_shell.py`, `src/16a-concrete-round.js`), aimed at the chest; `concBlast` covers the target in a blue-white cloud; what is left is `makeCrust` / `crustPose` (V348): one piece of concrete that hit as a liquid, ran over robot (`m_xr`) or car (`m_xc`), and sets in about .7 s from dark and wet to pale and matt. Damage and firing rate are as before.
The flame sword (`12-ult-flame-sword.js`) is still in the source (its fire effects are used elsewhere) but nothing starts it.

## Map 2: the golden beacon and the air (V343, src/09d6a data, src/09d6b code)
First step towards the reference pictures (a golden tower in a dense hazy machine city; no buildings hanging from a ceiling). `tools/showroom-blender/b200_beacon.py` models a quarter turn of the tower in three modules; `PAT='^b20' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs` packs it into a file of its own. `bcMetal` adds the floodlight by height (`BCN.H`: the steps), `bcBuild` the tower, its glow, the shafts of light and the painted far skyline; `bcCols` the colliders. Sky, fog (`BCN.FOG`, shown as it is) and sun are set in `ow2Set`. The tower is 1000 m high since V351 (1770 m before; `BCN.H` and the module heights in `09d6b` must follow the script).

**Real towers (V351, `src/09d6c-towers.js`, models `b210_towers.py`: `PAT='^b2[01]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs`).** Eight models in four height classes (`meta.cls`, about 130 / 240 / 380 / 550 m). `twPlan` fills only ground the map left open: first big ones and rows round the foot of the stands, then the gaps out to 5.5 km; every footprint is tested against roads, decks, ramps, canals, shafts, landmarks, buildings and the other towers, so nothing old moves. `twTick` keeps one instanced mesh per model and material, full model within `TW.R0`, light one out to `TW.R1`; `twWin` draws the far windows as lights on a grid that gets coarser with the distance (no flicker). `twCols` adds the colliders. Parallel faces of a model must not share a plane (z-fighting).

**Grand avenue (V352, `src/09d6d-avenue.js`, parts `b220_avenue.py`: `PAT='^b2[0-2]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs`).** On the avenue the visitor starts over (k = 1, towards +x +z) a road 106 m wide runs level from the steps at the tower's foot between two petals and over the stands, then down to the skyway at r = 3300, whose first stretch it replaces (`k===1` in `09d`). 70 bays of 44 m (sheared on the slope), 138 black pylons and two larger ones at the lower end, 13 piers in the median of the road below. `GAV_PY` / `GAV_RD` work out the floodlight on slabs and paving in the shader; no real lights. The obelisk that stood in the way is 119 m to the side; the tower is turned by 45 degrees (`bcBuild`, `bcCols`) so that a gate faces the road. `gavCols` adds floor and colliders.

**City battle (V353, `src/21d-city-battle.js`).** The squad fight on the avenue (`CB.on`; place picker in the fight menu, the arena is still there). `cbStart` sets it up, `cbIntro` stages three camera cuts (enemy column from the tower, the hero arrives and transforms, the enemies transform; a tap skips), then the ordinary squad fight, then a slow last blow. "액션씬 보기" (`CB.mov`) lets the CPU play the hero while `cbCam` cuts between camera angles. Pylons between r 300 and 1600 have `CBK.hp`; `breakNear` hands blows to `cbHit`, `cbFall` topples them inwards (models cut by planes in `cbBuild`, at most `CBK.n`, never both of one bay), `cbLand` adds colliders, `cbMend` puts everything back. Abandoned cars are ordinary `props` (real model within 55 m, light one beyond). While it runs `groundAt` answers from `cbFloor` on the level part. Test: step `update` by hand and read `CB`, `CBK`, `G`.

Signs and air traffic (V354, `src/09d6e-signs-air.js`, models `tools/showroom-blender/b230_signs.py`): about 11,300 small coloured signs hang on
the towers. Their places are measured in Blender by rays against the near and the light model (`meta.slots`), so the whole back meets the wall
and no rib comes through; the lit faces are two still instanced meshes, bodies and rims are drawn within 480 m. The picture on a sign is plain
bars from its shader, no letters. 2,180 cars fly in 38 rows (`AIR`): four pairs over the open avenues and round the plaza, two circles round the
tower just above the avenue's pylons, fourteen straight pairs. A row is a table of points, a car a place on it that moves with the clock; no
colliders. Rows keep clear of everything built (at least 22 m) and at least 15 m of height where two cross; check again after moving either.

Wet ground (V355, `src/09d6f-wet-ground.js`): `wetMat(material,{k,low,av})` wraps the materials of everything that looks up on map 2 (map pieces,
roads, deck modules, yards at a building's foot, the grand avenue). Dry colour darker, the low sun's grey sheen off, and a mirror image worked out
in the shader, with nothing drawn twice: the golden tower through the gaps of the plaza wall, the avenue's pylon lamps, the fighters as dark shapes
(`wetTick`). If the tower, the petals or the pylons change, change `wetW`/`wetE` and the numbers in `wetMirror` too. Broken pylons keep their
mirror image. The stands' stairs are dark stone now.

Street light (V356, `src/09d6g-street-light.js`, model `tools/showroom-blender/b240_lamp.py`: `PAT='^b2[0-4]' DEST=09d6a-city-data.js NAME=CT_DATA
node pack.mjs`): lamps of one own design along the streets, ring roads and avenues of map 2, one colour per kind of district (`ST_COL`). No light
source of three.js is used. The light of lamps, low signs and tower gates is drawn from above into two pictures (`stDraw`: 1.5 m a texel round the
camera, and the whole city once); ground and walls read them through `stFace`. `stMat(material,{dark,top,sign})` gives a material this light: `dark`
holds pale colours down (old buildings), `sign` adds the light of a tower's own signs from a small picture per tower (`stAtlas`). Mirror images of
the lamps in the wet road are flat streaks lifted a little off the floor; the alpha of the near picture holds the ground plans of towers and old
buildings, so a streak fades before it meets a wall. `stPlan` keeps lamps off roads, piers, buildings, shafts and canals; `stCols` makes them solid
on foot. The golden avenue takes none of this light.

Street floor (V357, `src/09d6h-street-floor.js`, models `tools/showroom-blender/b250_pave.py`: `PAT='^b2[0-5]' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs`): roads and pavements of map 2 have a surface of their own. `flRoad` works it out from the road piece's length and width: rolled stones (a 512 px texture made at load), wheel tracks, sealed repairs, round covers, a stone gutter with gratings, worn paint, and by the kind in the instance colour (0 two-way, 1 plain, 2 one-way, 3 street with zebras, stop lines and arrows at its crossings, 5 kerb or median). Alpha of the near light map's right half counts the roads that cover a place (`flX`), so markings stop where another road runs through. Pavements are eight modules, b250-b255 of 24 m, b256 the kerb, b257 the rounded corner, drawn by `flPave`, each stone with a tone of its own; `flYard` does the ground at a building's foot. All three only fill flA (dry colour), flW (standing water) and flN (slope); `wetMat(m,{fl:1})` lights and wets them. The medians and kerbs of the wide roads are laid after the streets and open at every crossing (`MD`). The golden plaza (above 300 m) keeps the deck modules b90-b97 and the grand avenue its own floor (09d6d). Walkers stand at 0.73 m on the pavement and 0.33 m on the road. In a fragment shader three r128 defines USE_COLOR for instance colours, never USE_INSTANCING_COLOR.

Speed (V358). Measure first (calls, triangles, time without drawing, uploads per frame), then change one thing at a time and compare the pictures.
- Depth (`RZ`, `src/01-renderer-scene.js`): reversed 32 bit float depth through `EXT_clip_control` in a buffer of our own (`RZ.fit`, `RZ.show`), so hidden pixels
  are thrown away before they are shaded. A small test at load decides; without it the logarithmic depth buffer is used as before. `polygonOffset` does nothing here.
- Order (`09c2-draw-order.js`): solid things are drawn from near to far in rings. `insOwn` (`09c3-instanced-state.js`) keeps the buffer set-up of instanced meshes: call
  it on every new group of them that stays. Chunks of map 2 with few boxes are put together two by two.
- Robots (`RB`, `20d-robot-batch.js`): parts with one material are one draw call, the shadow a few more. The meshes stay the truth: change them as ever, only their layer
  mask is taken away. A part that no longer looks as copied falls out of its group; dented panels are copied into a second store; panels that bend (08l) bend in the
  vertex shader. `RB.hold=1` draws everything one by one, which is the way to compare pictures. Never dispose a geometry whose attributes others use.


Streets with fronts (V359, `src/09d3a-ow2-rows.js`, gates `09d3b-ow2-gates.js`, models `tools/showroom-blender/b260_row.py`: `PAT='^b2[0-6]' DEST=09d6a-city-data.js
NAME=CT_DATA node pack.mjs`): `ow2BldPlan` still sets one exhibit into the middle of a block and the towers are planned round that, so nothing outside the changed places
moves; then `ow2RowPlan` changes single places. (1) Road and track pieces that joined no street (`OW2R.OUT`: b06, b12, b08) give way to buildings; six round gates stand
across real streets instead (`OW2_GATES`, the model without its own road, checked again at load, result in `OW2BL.gates`). (2) Trial district, the industrial one at the grand
avenue: corner buildings first (b260, its cut corner to the crossing), then rows 7 m behind the kerb with 1.6-3 m between buildings, gateways into the yard, one block in seven
open on one side; loose towers move up to the building line. Kerb with a front within 20 m there: 6 -> 73 %. All of it is tested against roads, buildings, towers,
skyways, bridges, canals and shafts. (3) Buildings stand on the pavement again (0.7 m; they hovered 0.4 m since V357).

**V360, a city robots live in.** Roads: `src/09d2a-road-net.js` looks at all ground roads together (the plan `OW2.rd` is unchanged) so junctions end cleanly at any angle; robots get a 4 m walking lane and turning zones (`09d6h`); bars are painted only where roads meet at more than about 50 degrees. Buildings: b271-b273, b275-b277 replace b37, b17, b38, b34, b35, b18 in map 2 through `OW2ALT` (`09d6i-inside.js`), b260-b262 and the towers b210-b217 have open ground floors; gates are at least 8 m wide. `meta.box` is the box the plan uses, `meta.col` the colliders. Structures: `09d6j-robot-life.js` places b280-b289 (turning gate, charging, repair, parts, tanks, signal, stop, containers, statue, walls) on free pavement only. Colliders: `09d4a-ow2-solid.js` notes every solid piece of the map kit (piers, frames, parapets, canal walls) and makes its boxes when a robot comes near. Data strings are stored in 91 signs (`txU8`, `src/01a-text-data.js`). Models: `b210_towers.py`+`tower_foot.py`, `b260_row.py`+`row_hall.py`, `b270_street.py`, `b275_blocks.py`, `b280_life.py`; pack with `PAT='^b2' DEST=09d6a-city-data.js NAME=CT_DATA node pack.mjs`.

**V361, laid out like a real city.** One street net for the whole of map 2 (`src/09d-open-world2.js`): eight wedges, each round its avenue; streets run along the avenue (lines U) or along the rings (lines VL, shared by all wedges, bending at the wedge borders), so every crossing is square, nothing ends blind, and the old slanted districts are gone (districts only say what is built). Every second line is a main street (30 m), one line is a ring canal that all streets cross. `OW2.cells` describes the blocks (kerbs `P`, building lines `u0..v1`, road widths `sd`, `seam` halves of bent blocks, `svc` corner lots). Bridges join platform and skyway squarely, with the parapet open. Buildings (`09d3a`, `09d6c`): rows along every building line, corner buildings, gateways and yards, 3 models per block and height level, towers square to the blocks; far houses are plain lit boxes in one draw call. Aerial train (`09d6k-train.js`, `b290_train.py`): girders over the medians of ring 2200 and the four even avenues, 20 stations robots can walk up to, 24 trains. Service stations (`b280_life.py`, `09d6j`): charging, repair and turning ring together on corner lots at main streets, symbols instead of letters; bus stops, lone stands and painted turning zones are gone.

**V362, stations at the crossings, riding and fighting on the trains.** The 28 stations of the aerial train stand beside main crossings (`tnPlan` in `src/09d6k-train.js`: gaps of the median, chosen near `TN.LO` / the odd avenues on the ring and near `TN.RS` on the avenues) and both stairs come down next to the zebra stripes; for that one half of a station is mirrored (`p.m`, `tnGeo(b, true)`). The bridge over the tracks is gone: from the bridge to the pavement a second flight leads to a boarding deck at the height of the trains' roofs (`b292`), the cars have flat roofs at 20.85 m (`b291`, `b293`, their colliders in `meta.box`), and the lower deck of the ring expressway is at 34 m so that a robot on the roof passes below. `src/09d6k2-train-ride.js` moves the cars near a robot as solid boxes (`TR.A`), carries whoever belongs to a car (`F.tn`), with the camera, shots and most sparks, and throws clear whoever stands on the track; the trains run on `TN.clk`, which advances with the game's steps. `src/21e-train-battle.js` is the third battle place "공중열차 위" (`CB.tr`): the squad fight on an express train (`q.bx`, no stops), walking ends at the roof's edge, blows and jumps go over it, a fall costs strength (`tbKeep`), `tbCam` films it.

**V363, low ledges are walked over.** A robot on its feet no longer hops onto everything higher than its soles: up to `LDG` (1.05 m, `src/19b2-ledge-walk.js`) kerbs, slabs and sills neither stop it nor lift it off the ground, and it keeps its speed. `ledgeStep` lets the seen body rise over the edge along a smooth line (`F.ledge.off`, also used by the camera), `ledgeLegs` keeps the clip's own steps and raises or lowers each foot to the surface below it, within the knee and hip limits of 19b. Higher ledges are still hopped onto; `P.hop` carries a slow walker far enough in to stand on them (before, he hopped on the spot for ever). Flights of steps stay with 19b, which now takes over from the height he was seen at.

**V364, walls are climbed only on purpose.** Pushing the stick against a wall no longer sends a robot up it: he stops, or slides along when he only brushes it. The rule is in `src/18-update-match.js` (`CLH`): tops up to 1.05 m are walked over, up to `CLH.hop` (1.6 m) above the ground he hops on by himself, and anything higher takes a press of the jump button. The press arms the climb (`P.arm`) until he lands, is hit or changes state; while he then pushes within 45 degrees of straight at the wall he pulls himself over the edge or, after `CLH.touch` seconds, goes up hand over hand. Letting go of the stick drops him, pushing again takes hold again. The side of a train (above 15.5 m) is caught without a press. A hop that got him nowhere is not repeated until he walks on or lets go. CPU robots jump and climb what is up to `CLH.cpu` (8 m) high and otherwise try the other way round. `climbCol` (`src/10-fx-audio-collision.js`) now uses the direction of the push, which it used to ignore. While he climbs the camera no longer turns by itself. The planning of the stations (`src/09d6k-train.js`) looked for free ground on the wrong side of the line, so street lamps stood in some stairs; it now checks where the stairs really are, and the stations moved 12 m.

**V365, a heavy climb made in Blender.** `tools/motion-blender/climb.py` builds two clips for each of the three bodies: `climb` (one cycle: strike the wall, sink into the grip, haul, throw the other hand up) and `mantle` (over the edge: hands on it, pull, press, a knee over, stand up), the second as a function of how far the edge still is above the feet. Arms and legs are solved from the end targets; the elbow is turned about the line shoulder - wrist so that the shoulder keeps to the angles at which arm and chest stay clear of each other (`FREE`), and the body swings away from the wall as far as the bent arm needs. The climb clip carries its own speed curve (`v`, mean 1) and `climbGo` in `src/18-update-match.js` moves the robot by it, so a hand that has struck stays on its spot; the way up takes no longer than before. `climbBack` keeps the wall at the distance the clip was made for, `climbHands` (`src/19-pose-transform.js`) lays the palms on wall and edge, `climbHit` gives thud, sparks and, for Slabshot, a short shake. Chugo and the mass units go hand over hand, Slabshot hauls with both arms one shortly after the other.

**V366, a bigger train 60 m up, lifts and four main stations.** The girders of the aerial train now lie at 60 m (above the upper deck of the ring expressways at 54 m), the cars are 40 m long, 12.6 m wide and about 18 m from the girder's underside to the roof, so that every robot, Slabshot included (10 m across, 10.8 m high while he walks), goes in through the doors. All models are new: `tools/showroom-blender/b290_train.py` (`YM` / `XM` / `stretch` give the measures their final size). The shell of a car and what is inside it are two models; the leaves of the doors carry an attribute `lf` (how far they slide) and `tnDoor(q)` says how far they are open from the timetable. While the player is inside, `TN.inq` leaves the shells of that train out and the shader drops whatever stands between him and the camera. `trStand` (`src/09d6k2-train-ride.js`) carries everybody on the floor as well as on the roof and keeps arms off the walls while the doors are shut. Lifts: `src/09d6k3-lift.js`; one tower per half of a station with the stops pavement, platform (62 m) and roof deck (75.6 m). A cabin comes when somebody waits at a gate, sets off by itself about a second after he is in, and rides on to the next stop if he stays; its floor, ceiling and gates are moving colliders, the shaft's walls belong to the station (`nv`: the camera looks through them). Main stations (`b299`, a quarter, set four times) stand over the crossings of the ring line with the odd avenues, on four lift towers at the corners; the skyway piers beside them moved to 84 m from the crossing (`src/09d-open-world2.js`). The 24 other stations (`b292`) stay beside main crossings, their piers have a wide head (`b296`). The battle on the train uses the new roof (`TB`).

**V367, lifts that let everybody in; one floor per station.** Robots could be held off by the canopy over a lift door, 14 m up: `F.H._bh` (the height for collisions, `src/18-update-match.js`) was measured from `P.pos.y` to the top of the model still drawn at its old place, so after a jump from a high place it stayed at 20 m for good. It is now measured against `root.position` and only while standing or walking. Lifts have two stops (pavement, platform) and ground doors at the front and the back (`b297`, `b298`); doors open when a robot comes near, whoever stands in the doorway is drawn inside (`elIn`), a cabin left above comes down again. The upper deck of the small stations is now a plain roof, the main stations lost their gallery and stairs, and the turning rings (`b280`) beside the lifts are no longer set.

**V368, the city ends at the sea; mended roads, halls and estates.** The city is cut at the octagon `OW2E` = 8690 m (`src/09d6l-sea.js`): a quay with a parapet all round, calm water and the far skyline across it, a few cranes beside factory blocks, avenue ends as quay squares, closed gates on the four skyways whose bridges run on into the haze. The frontier lots, outer shafts, tether and the drawing of ring 11000 are gone; `OW2H` stays 12500 because the plan's random draws and chunks hang on it. Whoever falls into the water is put back on the quay (`seaMove`, `seaBack`). Ring expressways (`xway`): mitred corners, tapering exits with parapets, columns at long spans, beams inside the upper slab so that Slabshot fits below. Buildings: the skirting of b271 no longer shares a plane with the corner pier, b261/b262 have no slit at the corners, slab rims are as dark as the ground (`09d6f`), b46 is a works hall one can walk through (`b46_works.py`; pack with `PAT='^b(2|46)'`). `09d3a`: estates mix two or three models, b46 stands once per plant, most small parks are ordinary blocks. Yards (`09d6j`) draw from their own place, so a change elsewhere does not move them.

**V369, film effects made in Blender.** Smoke, dust, fire, blasts, muzzle flames, sparks, splashes and flying debris are new. `tools/fx-blender` makes them: `pyro.py <boom|dust|puff|jet> <dir>` builds billowing volumes frame by frame, `sim.py lick <dir>` is a small gas solver of our own for a tongue of flame (Mantaflow is broken in the bpy wheel used here), `render.py <kind> <volumes> <out>` renders them with Cycles (light, fire and cover apart, cover free of grain through `ray.py`), `pack.py <renders> src/12a-fx-data.js 72` packs the five films into one grey WebP sheet, and `debris.py src/12a2-debris-data.js` models a lump of broken concrete and a torn plate. `src/12b-fx-engine.js` plays them: every cloud is a card with two blended frames, coloured in the shader from the light of the place and a fire ramp, all cards one draw call, all sparks and drops a second one (about 0.1 ms of script for 126 cards and 213 sparks). `fxBlast`, `fxMuzzle`, `fxHit`, `fxImpact`, `fxDust`, `fxWave`, `fxSplash`, `fxTrail` are the effects; the old names `burst` and `puff` call them. `fxLight` is the one point light that a flash throws on street, walls, robots and nearby smoke (weaker on map 1, whose floor is pale). `src/12c-debris.js` throws the stones. Clouds fade when the camera is inside them, and `fxQ` halves their number on slow devices.

**V370, bigger blasts, softer flashes.** `deathBoom` is a third larger (6.3 instead of 4.7), while `fxFlash` and `fxLight` of blasts, guns and the concrete round are weaker and fade a little slower, so that they do not hurt the eyes.

**V371, the concrete round flies far.** With nobody in front (`fireConcrete`, `src/16-shots-cannons.js`) it leaves straight ahead at `CONC_V` = 100 m/s along the view instead of falling 28 m away, and bursts on the first thing in its way; `updBlobs` checks the whole path of a frame so that it does not pass through walls.

**V372, throws and a squad that takes turns** (avenue fight; `src/18a-throws.js`). A killing blow, and a blow that knocks back (not more often than every 3 s), throws the enemy: Chugo about 28 m, flat; Slabshot about 38 m, high. The body (`P.thr`, `thrTick`) slides in sparks, staggers one of its own side (`thrShove` keeps bodies apart), shoves cars and strikes walls and pylons with a second blow; a dead one bursts there. A lying body has a longer footprint (`lieFP`). `squadTurn` sends the nearest enemy in when nobody attacks, shooters cover while the fist fighters are down, and an enemy's first punch is drawn back .3 s. Ramming hits any enemy, a floored enemy is no longer the first target, the chop reaches him. Blasts light their surroundings less.

**V373, the transform attack** (`src/18b-transform-attack.js`, clip `tfHit`). The transform button in a driving car (over 10 m/s) with an enemy 8–36 m ahead within 30° does not just change shape: he leaps out of it into a blow (state `atkT`, `P.tfa`); the button turns orange while it would. Chugo corkscrews over the road, opens into a straight and slides on in the lunge (130, throws); Slabshot rears up and comes down with both fists (150 on the one in front, who is driven into the road, 70 and a throw for the others within 7). `K` runs faster than in the plain transformation (.56 / .8 s), the whole body turns as one piece (`tfaTurn`), the feet land and skid through `19d` (`AFP.tfHit`). Measured: 29 of 29 and 23 of 23 attacks hit in random starts; overlaps in robot shape 0 (`tools/overlap/fd.js` mode `tfa`; `tf` = the plain transformation to compare).

**V374, holds** (`src/18c-holds.js`, clips `hSwing hSkew hSlam` for him, `vLegs vSkew` for the enemy, `tools/motion-blender/holds.py`). The hero seizes the enemy and both play one clock (`P.st`; states `atkG` with `P.hold`, `held` with `P.held`); `hldPlace` puts the enemy's body into the palms or on the blades after both are posed. Chugo: the last blow of a fist chain catches the legs, swings the enemy once round (whoever stands in the circle is mown down) and lets go towards another enemy; a blade thrust that lands lifts him over the head and drops him behind. Slabshot: the last blow of a fist chain catches the legs and strikes the road with him twice. Only for the player, not on the train, 12 s apart (`HGAP`), and only where there is room (`hldRoom`). In `holds.py` the arms are solved to points in front of him (`reach`: palm and how far the forearms turn inwards), `roll` lifts the heel where the ankle could not bend enough. Check one robot against the other: `tools/overlap/fd.js` mode `hold` (`swing_g1`), then `hold.py`; only palms on the held limb and the blades in the trunk may touch.


**V375, fights of one against one to three** (`src/18d-small-fights.js`). The menu offers 1, 2 or 3 enemies. `balSet` lays a strength over each robot's own figures for the fight (`F.bal`, merged into `F.S` by `setArena`): the fewer enemies, the more each one takes and deals out, a lone light robot lasts about as long as a heavy one, and whichever robot the player picks fights as a hero. `balPick`: never a lone shooter, at most one shooter and one other hero. An enemy under blows shakes them off at times and strikes back (`balHit`, `P.psT`), and one trodden on twice throws the foot off and gets up (`balStomp`; before, a floored enemy never got up again). `squadTurn` lets one fist fighter at a time attack while the others stand off at the hero's sides (`ai.fl`); while the hero holds somebody they wait; the last shooter left comes close. The player's robot loses one limb at most, below 35 % strength. With nobody else near, a hold throws the enemy at a pylon or a car (`hldAim`). Small bars under the target's show every enemy (`balHud`). Close to the enemy the camera goes to one side and looks between the two (`balCam`, `balMid`), so that the hero does not hide him. Measured with a player who only presses the attack button (12 fights, both heroes, 1-3 enemies): all won, 26-43 s, 41-73 % strength left. The cannon hold of V374 is gone.

**V376, the transform attack made easy.** An enemy within 45 m (Slabshot 50) is enough: no minimum speed or distance, any direction, also one lying on the ground. Pressed while he is still turning into the car the button waits (`P.tfW`), so two taps from the robot do it. 159 of 160 random attempts hit.

**V377, whole arms and legs come off** (`src/14-dismemberment.js`). The cut is at the shoulder or the hip instead of the elbow or the knee. `LIMB_P` is the chance for a blow that could cut: arms .3, legs .04, one leg at most; a dead robot that bursts loses an arm at .4, a leg at .1. In 24 test fights 5 arms and 1 leg came off 48 enemies. No part is left floating (gap of every part to the rest measured before and after a cut, mass robots and Slabshot).

**V378, the cut, the torn joint and the robot on one leg.**
- `LIMB_P.arm` is .42 (was .3); legs stay at .04.
- Torn joints are Blender models (`tools/fx-blender/stump.py` -> `src/12a3-stump-data.js`): sleeve, broken shaft, gear, folded plates, pistons, cables. `src/14a-torn-limbs.js` sets one on the body
  and one on the limb (`STP`), lets the torn edges glow and cool, hangs swinging cables from them and runs the moment of the cut: sparks, small arcs, oil, machine parts, the fall of the limb.
- One leg gone (`src/19a2-one-leg.js`, clips `leg*` from `tools/motion-blender/legless.py`): `legOff` he topples and catches himself on the fist of the empty side, `legIdle` knee and fist on the ground, `legMove`
  throws himself forward at the same speed as before, `legHit` a blow with the free arm, `legHurt`. The clips have the right leg gone, the left is mirrored. `legPlant` brings the knuckles to the ground.
  Knocked down he gets up no further than that (`legRise`). Without the arm of that side he hops as before. On one leg he does not use the arm cannons. Overlap check: `tools/overlap/fd.js page out.json g1|mixer leg 1|-1`, then `fchk.py`.
- `tools/motion-blender/mkjs.py` packs the clips (a channel that never moves is stored once); the values are bit for bit the same.

**V379, field of view by speed** (`spdFov` in `src/20-camera-roster.js`). 60 degrees standing, .3 more per m/s above 4 (the map's own speed factor taken out), 25 more at most, robot and car alike; it opens faster than it closes.

**V380, crumpled metal** (`src/11b-crumple.js`, sheets in `src/11a-crumple-data.js` from `tools/fx-blender/crumple.py`). A blow folds the plates into flat facets with sharp creases. The eight fold patterns
are a steel sheet pressed in with Blender's cloth solver; a pattern is laid over the place that was hit, the triangles are cut along its creases and the points only ever go inwards, no fold steeper than
`CRU.slope`: the area of the metal stays the same or shrinks by up to 3 %, so nothing looks drawn out. Facets are scuffed darker by different amounts, on car panels some are scraped a little towards the steel.
- Armour, frame and panels of one bone (`DM.bone`; the neck counts as chest, sliding panels of 19a each by themselves) are bent by one and the same field, so they never pass through each other: the movement is made of flat pieces (`crH`, `CRU.k`) and every triangle is cut where they meet. Wheels,
  head, hands and cabin (`DM.O`) are never bent. Whatever belongs to another piece below the dent is measured on a small grid, for a sliding panel along its whole way. It gives every spot a floor (`K.Z`): nothing at or below it moves, so joints and mounts
  keep their hold, and metal above goes at most `CRU.k` of its way down to it. So the outer plates cave in even where the frame deep below them rests on something.
- The trunk gives way widely (`CRU.body`). A thin limb gets smaller and shallower dents, three at most (`CRU.limb`): it keeps its shape, only its plates are folded.
- Hits are aimed at the middle of the robot, `crumple` spreads them over its width; strong ones leave two or three dents. Where the metal cannot give way (another piece right below it) the blow tells on a place
  beside it (`crumpleJob`, `CRU.try` places at most).
- `crBalls`: a ball round every 48 triangles, kept with the geometry, lets a dent pass over everything that is far away. The shape is the same as without.
- Seen along the blow the metal must cover the same area before and after; check that after every change here (a sliver that left no piece once took other triangles away: holes). Small triangles are only cut
  where a fold would otherwise be missed by more than `CRU.eps`. Coarser means layers that cross (plates of one panel lie 1-5 mm apart), finer means more triangles; `CRU.max` dents on the trunk also keep the number down.

**V381, only what is seen is drawn** (`src/09d6m-occlusion.js`, tools in `tools/occluder`). On map 2 whatever stands wholly behind buildings is left out: buildings, towers, signs, paving, beacon, avenue, stations, map pieces.
- `occTick`, at the start of `renderFrame` (after the camera has moved), draws the solid cores of the 110 largest-looking buildings into a picture of 160 x 90 in memory; `occHid` asks it about an outline. The fill lists (`ow2BldTick`, `twTick`, ...)
  put what is hidden aside (`pend`); the moment it comes into sight it is added in the same frame (`xxPut(n,up)`), so nothing pops up late.
- `OCC_D` comes from the models: `cores.js` in two halves, then `bake.py`. Bake again whenever a building's shape changes, above all when a hall or gate is opened: a core that is too large hides things that can be seen. The foot of a tower is worked out by itself in cells of 1 m.
- Check with `compare.js` (`OCC.on=false` draws everything) on streets, inside halls, on stations and on the avenue: a few pixels at the edge of glass at most. `moving.js` does the same in motion.
- Plaza modules are drawn without their undersides (`owLid`); lit signs belong to the list of their tower, wreck chips draw only as many as there are. What is seen stays exactly as it was: no coarser models for the sake of speed.
- About half the triangles in the streets (0.96 -> 0.45 million), a fifth less on the avenue (1.8 -> 1.4 million), 80 to 100 calls less, .1 ms more to work out. Robots are not part of this.

**V382, the city's own colours again.** V378 had a second function called `stMat` (torn metal); all files share one scope, so it took the place of the city's (`09d6g`) and every building was drawn in bare white metal from V378 to V381. It is
called `stumpMat` now, and `build.py` stops when two functions have the same name. After any change compare pictures of the map with the version before it, not only the new version with itself.

**V383, the slope round the plaza keeps its colour.** The eight parts of the stands are drawn as steps within 400 m and as plain slopes further out, and the slopes were two to four times as bright (a slope takes light and wetness unlike treads and risers), so
each part changed colour as the camera moved. `stepMat` (`09d6f`) shades a slope twice, as tread and as riser, and mixes them by how much of each is seen from there: it matches the steps to within one step of 255 from every side.

**V384, robots: no hitch when a dented one transforms, no empty triangles.** `formDent` (`08l`) bends each distinct point once, without lists, and stops searching when the value stands still: 6 to 8 times as fast, every number the same bit for bit.
The dent stores (`20d`) draw through lists (`rbIx`) of the real triangles of the panels that are shown: the spare room behind a panel and copies that were hidden or replaced are neither drawn (about a third of the dented triangles, in the picture and
in the shadow) nor copied, and only attributes that changed are sent again. Checked old against new in one frozen battle frame, fought, transforming, turned back, torn, cut, repaired: no pixel differs. (Views differ by a distant robot's level of
detail, which depends on where the camera was before: the old code does the same.) Known and left as it looks: the stores keep `rim` as a whole number, so the worn edge of a dented plate is lost.

**V385, the fallen stay where they fell, and corners that agree are one point.** Two things made a dead robot vanish: a wreck sank and shrank away a second after landing, and since V358 a robot cut in two was copied with its batched parts switched off, so nearly nothing of the halves was drawn.
Now `bisect` (`15`) switches them on first, and wrecks and halves stay until the robot is reset. `lieRoll` (`13`) lays a body down by its own weight: `hullPts` samples its shape, it rolls until its middle is as low as it gets, slides clear of walls and other fallen robots (`lieClear`) and shoves cars away, then costs nothing.
The living go round it (`corpseKeep`); whoever is held up for a second climbs over. On a train a wreck rides along, on its roof. Burnt robots stay in their groups (`rbChar`) and each half gets groups of its own (`rbAdd` with `half`), their shaders are linked in the warm-up (`fxVariants`).
In the groups (`20d`) points of a part that agree in every number are joined (`rbSame`) and triangles without area dropped: 2.0 to 1.15 million points for four robots, their shadows 1.2 to 0.4 million. What belongs together is worked out while the start screen is up (`rbPrep`, stage `join` in `21c`), so a fight is ready as soon as before.
Checked old against new in one frozen frame, transforming, turned back, settled: no pixel differs.

**V386, limbs that were cut off are drawn in groups too.** `sever` (`14`) gives a limb groups of its own (`rbAdd` with `half`), 3 to 36 draw calls fewer per limb. A loose body (limb or half) that has not stirred for 90 frames is no longer worked out each frame (`rbQuiet`, `20d`).
Grouped against drawn singly in one frame: 0 to 5 pixels of 129,600 differ, by at most 5 of 255.

**V387, paint scraped off, fewer dents.** The old wear shader (`scrapMat`) hardly showed, and every dented plate lost its surface: `clone()` drops `onBeforeCompile` and `redetail` did not put it back. The wear is now part of the robots' surface
(`WEAR_V`, `wearCol` in `08b3`): dark undercoat and bare steel where a blow landed and along the edges (`rim` on armour, the curve of the surface on car panels), dirt in the recesses. Nothing of it is worked out while a robot is unhurt.
- `src/11c-wear.js`: each part keeps two places that were hit (`userData.wr`), packed into the free three numbers of its texel in the group's texture (`20d`); `H.wear` is the robot as a whole and follows its health, the player's a little earlier. Dented copies, cut-off limbs, torn-off plates and halves take the numbers along; `resetDamage` clears them.
- Only grouped parts can show it, so a part that is alone in its material gets a group too (`rbOne`).
- Dents (`CRU`): one for a blow (two above 140), 40 % shallower, at most 3 on a body part, 2 on a limb; the light sees only 55 % of a fold (`turn`), so the facets look less like paper.
