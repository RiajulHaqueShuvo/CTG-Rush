# CTG Rush: full project handover

> **Read this first if you are a new Claude session or account.** It explains what the game is, how the code is organized, every system, what was built and when, the tools used, how to test, and the owner's rules. Keep it updated after every change. Add a line to the change log at the bottom.

Last updated: 2026-12-12

---

## 1. What the project is

- **CTG Rush** is an original open-world driving game (GTA-like gameplay, but original names, art, story and music). It is set in a Chattogram-style port city in Bangladesh and runs in any web browser on PC and phone.
- **Live site:** https://riajulhaqueshuvo.github.io/CTG-Rush/
- **Repo:** https://github.com/RiajulHaqueShuvo/CTG-Rush (branch `main`, published with GitHub Pages; a push goes live in about 1 to 3 minutes).
- **Local folder:** `%USERPROFILE%\OneDrive\Desktop\Business\CTG-Game\` (moved here on 2026-12-14), which is its own git repo. The game itself is in its `ctg-rush\` subfolder.
- **Docs folder:** `%USERPROFILE%\OneDrive\Desktop\Business\CTG-Game\game-dev-kit\`. It sits inside the repo folder but is not pushed (`.gitignore`). `map-redesign-preview\` is also kept there and ignored.
  - `GAME_SKILLS.md` is the playbook of skills and features, plus a change log.
  - `GITHUB_LINKS.md` holds the links.
  - It also has screenshot grids.

## 2. Owner's rules (always follow)

1. **Language:** the owner writes mixed Bangla and English (Banglish) with basic English. Reply in simple Banglish. Use short sentences, tables and honest ratings. When asked to rate work, be honest about weak points.
2. **Pushing:** always ask before `git push`. The owner answers "Yes, push it". Never push without that answer.
3. **Original designs only:** do not copy names, characters, art, music or levels from other games such as GTA.
4. **Downloads:** ask before downloading or installing anything from outside sites. Never run setup commands from someone else's README without asking.
5. **Docs after every game change:** update `game-dev-kit/GAME_SKILLS.md` (feature entry and change-log line) and `GITHUB_LINKS.md` if links change. Also update **this file**.
6. **Other sessions:** other Claude sessions may work in the same folder. Run `git fetch` and `git status` before committing.
7. **Commit message:** describe the change in one line, then end with:
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (or the current model's line).
8. **After a push:** check the live site with `curl` and `grep` until a new string from your change is served. Then tell the owner it is live.
9. **Proof:** test in headless Chrome (section 9) and show screenshots. Do not ask the owner to test by hand.

## 3. Tech used

| Part | What | Notes |
|---|---|---|
| Code | Plain JavaScript, no build step, no npm | Open `index.html` and it runs |
| 3D | **Three.js r149** in `lib/three.min.js` (MIT licence) | Classic `THREE` global |
| Textures | 5 photo detail textures from **Poly Haven** (CC0), made grey, 512 px | `tex/CREDITS.txt` |
| Everything else | Drawn in code with canvas textures and box/cylinder geometry | Buildings, vehicles, people, signs |
| Sound | Web Audio API, synthesized; short Bangla calls use `speechSynthesis` | No sound files |
| Save | `localStorage` | Money, progress, settings |
| Ads | `ads/ads.json` + `ads/README.txt` | Swappable billboard posters |
| Hosting | GitHub Pages | Free |
| Tests | Node.js + headless Google Chrome through the DevTools protocol | `tools/tests/` |

## 4. Files

Since 2026-12-14 the repo is a **game hub**. The root `index.html` is the hub page, which lists the games from `games.js`. Each game lives in its own folder; CTG Rush is in `ctg-rush/`. Paths in the table below are inside `ctg-rush/` unless they start with `/`.

| File | Lines (approx.) | What is in it |
|---|---|---|
| `index.html` | 3,400 | Everything except 3D: map generation, roads graph, vehicles, traffic AI, police, missions, story, sound, HUD, 2D drawing, big map, settings, touch controls, save. It is one classic `<script>` with global variables. |
| `render3d.js` | 870 | IIFE that creates `R3`: renderer, ground bake, buildings (`buildCity`), vehicle models, camera modes (including the driver's seat and cockpit), lights, effects, markers. It exports helpers in `R3.lib`. |
| `street3d.js` | 650 | IIFE that adds street details on top of R3: road decals, barricades, walls, bridges, airport/army/garments details, police station, signals, cop stands, people, wheels, vehicle decorations, street life. |
| `lib/three.min.js` | n/a | Three.js r149 |
| `tex/` | n/a | Poly Haven textures and credits |
| `ads/` | n/a | Billboard posters |
| `/index.html` | n/a | The hub page: one card per game, built from `/games.js` |
| `/games.js` | n/a | The game list: id, title, Bangla title, text, folder, picture, tags, status (`live` / `new` / `soon`) |
| `/tools/tests/` | n/a | Test scripts (see section 9). They open `http://127.0.0.1:8765/ctg-rush/index.html`; start the server in the repo root. |
| `/cng-run/index.html` | 920 | **CNG Run** v2, the second game: a city grid with junctions (see section 13). All code is in this one file. |
| `/cng-run/lib/three.min.js`, `/cng-run/og.jpg` | n/a | Its own copy of three.js r149 and its share picture (1200x630) |
| `README.md` | n/a | Player-facing readme with controls and features |
| `PROJECT_HANDOVER.md` | n/a | This file |

**Important link between files:** `street3d.js` gets render3d helpers only through `R3.lib`, which holds `B`, `boxesGeometry`, `buildingHeight`, `bLots`, `FLOOR`, `paintGeo` and `mergeGeos`.
- Any error inside `R3.buildStreet` is caught and logged as `console.warn('street', e)`.
- When that happens the rest of the street build silently stops: no signals, no people.
- After any change, check that `R3.scene.children.length` is about **103** and that there are no `WARN street` messages (use `errload.mjs`).

## 5. World, scale and map

### Scale
- `T=48` game units = one tile = 3.4 m (one lane wide).
- In 3D, 1 m = 14 units (`U=14`) and `FLOOR=42` (3 m per storey). The player is 24 units, which is 1.7 m.
- Game x maps to 3D X, game y maps to 3D Z, and height is 3D Y.

### Map size
- `MW=240` by `MH=240` tiles (square since 2026-12-13; before that 240×72).
- Arrays `map` and `colr` are `Uint8Array`, `part` (building id) is a `Uint32Array`, all of size MW*MH. Read tiles with `tileAt(x,y)` and `tileAtP(px,py)`.

### Tile types
| Value | Tile |
|---|---|
| 0 | GRASS |
| 1 | ROAD |
| 2 | SIDE (footpath) |
| 3 | BLD |
| 4 | WATER |
| 5 | SAND |
| 6 | TREE |
| 7 | BRIDGE |
| 8 | PORT (paved yard) |
| 9 | CONT (containers) |
| 10 | PARK |
| 11 | RAIL |
| 12 | AIRPORT |
| 13 | STALL |
| 14 | MARKET |
| 15 | FIELD |
| 16 | DROAD (diagonal road) |
| 17 | TUNNEL |
| 18 | ARMYT (army ground) |

### Grid
- Road lines are at x%10==6/7 and y%10==6/7, up to `RL_X=MW-3` and `RL_Y=MH-5`.
- Blocks are 8 tiles at `8+10*bx .. +7`.
- Main roads are 4 lanes (`WIDE_V`, `WIDE_H`, made by `widenMainRoads`).
- Hathazari Road is diagonal (`DROADS`).

### Geography
- `LAND` is the coastline polygon, which is spline-smoothed (`LAND_S`).
- Since 2026-12-14 the map follows real Chattogram geography (the owner sent a concept map; only its geography is used, never its name, logo or art):
  - The **Bay of Bengal** is on the west (coast x≈30 in the north, x≈61 at Patenga) and along the very south edge.
  - The **Karnaphuli** (`RIVER`, one channel) comes in from the east edge at y≈58 (Kalurghat side), runs south past the city at x≈158–170 (y 85–138), bends west at Sadarghat (y 146–168), then runs south past the port at x≈116 to the sea at y≈235. Its x is a function of y (`riverX(y)`), so `eastBank(x,y)` = "across the river" (Karnaphuli East: Boalkhali, Patiya, Anwara).
  - `riverHalf(y)` = 5.2 tiles, widening to 6.0 at the bend. `RIVER_E` (old branch), `peninsula()` and the Sangu are gone (kept as dummies where code still calls them).
  - North of y≈58 there is no river: the city, the hills, the army base, the garments zone, Hathazari and the university are one land mass.

### Block types (`blockType(bx,by)`)
| Type | What it is |
|---|---|
| `bld` | Dense houses |
| `village` | Small houses with gardens, in the south |
| `hill` | Trees |
| `hillpara` | Houses among the hill trees |
| `park` | Park |
| Specials | Market, port, stadium and others |

| `bostee` | Dense tin-roof sheds, one galli through the middle (east bank) |
| `colony` | Packed 1-2 storey houses with a 2-lane inner street and a side galli (both banks) |
| `pukur` | Houses round a pond (east bank) |

- Across the river (`eastBank`): hills east of x 205 (y<160), villages/ponds/woods south of y 195 (Anwara), otherwise `denseType()` (bostee 55%, colony 40%, pukur 5%) with 15% village.
- City side: Sitakunda hills (x<78, y<52), Foy's Lake / Tiger Pass / CRB hills (blocks bx 6–9, by 5–8), Patenga villages (y>176, x<100), Hathazari paras (y<58, x>140); everything else 70% colony, 30% bld, 5% park.
- Named blocks (`BLOCK_TYPES`): stadium 12,8 · lake 13,8 · CMCH 14,8 · park 15,8 · Circuit House 13,10 · park 14,10 · Agrabad towers 13,11 · Kotwali 14,11 · fire service 13,12 · New Market 14,12 · Chawkbazar market 10,10 · port 9,14–9,20 + 10,14 + 11,14 · Foy's Lake 6,6 and 7,6 · mazar 8,3 · university 17,1 · Patiya Bazar 19,12 · Anwara Bazar 14,19.
- Dense blocks keep open footpath corners at junctions so turning buses do not scrape houses.
- Dense homes: `part=30000+i`, `DENSE[i]` = 1/2/3 (bostee/colony/pukur), 2 homes per tile in 3D, built by `buildDense3()` in `street3d.js` (merged per 20x20-tile chunk, name `dense`).

### Building ids (`part[]`)
| Range | What |
|---|---|
| Below 5000 | Generic houses: `(by*20+bx)*36+p+1`. `bLots()` splits most 1-tile houses into 2 lots in 3D. |
| 5000 and up | Towers |
| 9001 to 9014 | Older specials, e.g. `P_TERM`, `P_TOWER`, `P_BARRACK`, `P_HANGAR`, `P_CAMPUS`=9013, `P_POLICE`=9014 |
| 9015 to 9019 | Garments: `P_GARM_A`, `P_GARM_B` (sewing halls, 5 storeys), `P_GARM_W` (warehouse), `P_GARM_O` (office), `P_GARM_C` (canteen) |
| 9020 to 9027 | Army: `P_ARMY_B1..B3` (barracks), `P_MESS`, `P_AMOSQ`, `P_MOTOR`, `P_AHQ`, `P_HANGAR2` |
| 9030 to 9032 | Airport: `P_AHANGAR` (maintenance hangar), `P_ARFF` (fire station), `P_CARGO` |
| 10000 and up | Village houses |
| 30000 and up | Dense para homes (`30000+tile index`) |

Heights are set in `buildingHeight()` in `render3d.js`.

### Init order (must stay in this order)
`genMap(); widenMainRoads(); softenShores(); buildShores(); buildBridges(); buildWalls(); buildRoadGraph(); initSignals(); placeHelipads(); placeOnShore(); ...`
(`initSignals` also cuts the corners of the 7 police crossings; `placeHelipads` adds a helicopter SPECIAL on each pad.)

### Special zones (constants near the top of `index.html`)
- **Airport** `AIR {x0:64,x1:95,y0:148,y1:174}` sits at Patenga on the west coast, just north of the beach (moved +60,+120 tiles on 2026-12-14; every airport part moved together).
  - `RWY` is the runway from `a`=[68.6,171.6] to `b`=[84.6,149.3], width 2.8 tiles (about 95 m).
  - `TERM2` (x84-88, y169-172) is the domestic terminal with a sign, canopy, jet bridge and a parked blue airliner; `AHANGAR2` (x75-79, y170-172) a second hangar.
  - `TERM` is the terminal (x89-94, y152-159) with 3 jet bridges on its west side.
  - `TOWER` (91,163) is the control tower with a glass cab and a radar mast.
  - `AHANGAR`, `ARFF` and `CARGO` are extra buildings.
  - Also: a taxiway, an apron with stand lines, a car park, two fuel tanks, baggage carts, runway edge lights, approach lights, a windsock and 2 parked airliners.
  - The security fence has gates only on its east (land) side.
- **Army base / Chattogram Cantonment** `ARMY {x0:98,x1:137,y0:8,y1:25}`.
  - North part: airstrip, jet hangar(s), helipad, tanks and jets.
  - South part:
    - parade ground (x100-109, y17-22) with a flag pole and saluting dais
    - 3 barrack blocks (x112-119)
    - officers' mess
    - mosque with dome and minaret
    - motor pool with 3 army trucks
    - HQ
    - water tower
    - firing range (x130-137) with targets and an earth berm
  - Watchtowers stand at the 4 corners, a guard booth with a boom barrier at the south gates, and a sign reading "CHATTOGRAM CANTONMENT / চট্টগ্রাম সেনানিবাস".
  - `AX=ARMY.x0-58` shifts the older airstrip art.
- **Garments zone** `GARM {x0:128,x1:145,y0:28,y1:45}` is "Bornoayan Garments Ltd." (the name can be changed: search for `BORNOAYAN GARMENTS`).
  - Two 5-storey sewing halls, a warehouse with 4 loading bays and covered vans, an office and a canteen.
  - Two yellow staff buses, a generator room, water tanks and AC units on the roofs.
  - A brick boundary wall with a security booth.
  - 28 workers stand in the yard at shift change (07:00 to 09:30 and 17:00 to 19:30).
  - It has a 🏭 landmark.
- **Kotwali Thana (police station):** block (14,11), `POLICE_STN`, with 3 police cars.
- **Walls** (`buildWalls`): wall edges round the army, airport and garments zones. A gate is left wherever a grid road runs straight into the wall (`roadIn`). The airport keeps gates only on its east side.

### Bridges
- `buildBridges()` flood-fills BRIDGE tiles into `BRIDGES[]` and records the id per tile in `BRID`.
- Pre-passes fill gaps: lanes ending in water/grass are extended, and bridge tiles on road columns that meet a road become ground-level junctions. Holes in a deck are filled into `BRID`.
- Each bridge has land ramps of up to `RAMP_MAX`=16 tiles per side (`aw`/`ae`), with their own lengths `Rw`/`Re` (max 18 tiles).
- Since 2026-12-14 a ramp may run over small grid streets and inner streets. They are cut: the last road tile gets a barricade (`RAMP_CUT`, drawn by `roadEndsAtWater`), and `CUT_NODES` removes those north-south links from the road graph. A ramp never starts inside a junction and never runs near the flyover ramps.
- Height `b.H` = min(`DECK_H=72`, what keeps the slope under **`RAMP_DEG`=6.5°**). Now the bridges are 57-66 high (about 4-5 m), so speedboats pass under almost the whole width.
- `deckAt(b,px)` gives the height. `deckPose(v)` puts big vehicles on front and rear axles, so a bus tilts with the ramp instead of jumping.
- `BOAT_CLEAR=32`: boats pass where the deck is higher. The 5-6 big bridges let boats through; the short low ones do not (by design).
- In 3D, `buildBridges3` builds the deck strip, railings, lamps, piers (only over water) and embankment sides on the land ramps.
- There are 7 bridges (`BRIDGE_ROWS`): rows 86, 96 (Kalurghat), 106, 116 (BSRM), 136 (Karnaphuli) on the city stretch (row 126 Sadarghat has no bridge since 2026-12-14) and 186 (Shah Amanat), 216 (Patenga) on the port stretch. Bridges must cross a north-south part of the river: the deck is built along x only.

### Inner neighbourhood streets
- `innerDir(bx,by,bt)` and the `INNER` map (1 = horizontal, 2 = vertical) make a 2-lane street through the middle of most bld, village and hillpara blocks.
- **AI traffic uses them** (since 2026-12-12; see section 6).

### House count (honest numbers)
- Before the inner streets there were about 420 house lots. With the inner streets it was about 416.
- After the east expansion there were 695 lots, about 1.65x.
- Now (map 240 wide + dense paras): **3861 homes** (127 lots + 3734 dense homes), about **9.3x** the old 416.

### Flyover, rail gates, helipads, Sholoshahar (added 2026-12-12, 3rd update)
- **CDA Avenue flyover** `FLY {x:147T, z0:89T, z1:125T, H:80, R:11T, hw:T, col:14, j0:8, j1:12}` (index.html). A 2-lane road deck over the two middle lanes, with ramps (about 13°) at both ends and a median barrier. The metro now runs on top at height 150 on pillars in the median.
  - `flyH(x,y)` gives the deck height; `v.fly` marks a vehicle that is up on it; `vY()`/`deckPose()` use it; `levelH(v)` keeps ground and deck traffic from blocking or hitting each other (and the train passes underneath).
  - Player: you get on at a ramp foot (`updateFlyCar`), the railings and median keep you on the deck, you cannot get out up there, and the low part of each ramp is a solid wall for ground cars.
  - AI: a car in the inner lane of column `FLY.col` (14) between rows j0..j1 is on the flyover (`flyAI`). It goes straight at the middle crossings and ignores their signals; cars turning onto CDA Avenue under the deck use the outer lane; about 60% of cars entering at the two end crossings take the flyover.
  - 3D: `buildFlyover()` in street3d.js (deck strip, parapets, lamps, pillars, metro beam, stations).
- **রেলগেট (level-crossing gates)**: `railGateDown(x)` (same rule as AI waiting), `railGatePush(v)` stops the player's car at the boom; `buildRailGates()`/`updateRailGates()` draw striped booms on both sides of every crossing with flashing red lamps.
- **Helipads** `HELIPADS[]`: airport, Medical College (park next door) and the port yard. Each has a pad with an H, lights, windsock and a parked helicopter. Landing on one pays ৳100.
- **Sholoshahar Station** (`STATIONS[2]`): long platform shed, Bangla/English name boards, benches and 7 food carts (`SHOLO_CARTS`: চা, ফুচকা, ঝালমুড়ি, সিঙ্গারা, ভাপা পিঠা, ডাব, চটপটি). 34 students (`p.stu`) stand in groups chatting, sit on benches, drink tea; when the train stops they board and disappear, then new students arrive (`updateStation`).

### Player on foot
- **Shift** = sprint (3.1 vs 1.5 walk) with a stamina bar (`player.stam`, `player.tired`). **Space** = jump (`player.jz`/`player.jv`, about 1.3-1.6 m); while in the air you hop over dividers and barricades (`propPush(...,hop)`).
- **Angry crowd** (`MOB`, `startMob`, `updateMob`): crash a rickshaw/CNG, hit one, or (sometimes) hit a pedestrian, and 7 people come, pull you out of the vehicle and beat you (arms up). Run away (Shift) or wait 16 s. 40 s cooldown.

### Night and sound
- `buildNightLights()`: lamp heads on every other electric pole and on the flyover, plain lamps on the 30% of corners that lost their billboard, tube lights under every shop sign, additive light pools on the ground (instanced per chunk), and 4 real point lights that jump to the lamps nearest you (off on Low). People get a little emissive at night so you can always see them.
- Water: `splash()` makes droplets (`p.drop`, flying up and falling back) plus foam; it replaces the old rising "smoke" when you swim, when a car sinks, and when shells hit water.
- Tab in the background / window minimised: the game pauses AND the AudioContext is suspended (and speech cancelled); it resumes when you come back.

## 6. Traffic, police and signals

- **Road graph:** `GRAPH` is a `Map` keyed `"i,j"` mapping to a list of neighbour `[i,j]`, and `NODES` lists all nodes.
  - Grid crossings have whole-number i and j. `nodePos(i,j)=((7+10i)T,(7+10j)T)`.
  - **Inner-street ends are half nodes:** a horizontal street in block (bx,by) links `(bx,by+.5)` to `(bx+1,by+.5)`, splitting the grid edges at those points.
  - `neighbors(i,j)` returns the list. `bfsNext`, `fieldFrom` and `distField` (cop chase) use `nkey`-keyed Maps.
  - Diagonal roads link `DROADS[].na/.nb`.
  - All 114 nodes are reachable (31 of them are inner-street ends).
- **AI driving:** `updateTraffic` uses curved turns at junctions (`startTurn`, `bez`, `turnD`, `v.turn`, `v.pendingN`). Long vehicles (bus, truck) swing wider.
  - The player's long vehicles pivot on the rear axle.
- **Signals:** `SIGNALS` is a Set of `"i,j"` on busy crossings. Half nodes never get lights.
- **Traffic police** (`COPS`): **7 cops**, which is half of the earlier 14.
  - They are placed where jams build up. Every unsignalled 3-way or 4-way crossing gets a score from:
    - number of roads
    - main roads (+3 each)
    - near a bridge end (+3)
    - nearby landmarks such as markets, stations and factory gates (up to +4)
    - `JAM_NODES` (+5)
  - The top 7 get a cop.
  - A cop on a stand with an umbrella waves traffic through. Running his stop costs a ৳50 fine.
  - `ctrlAt(key)` is true for a signal or a cop.
- **Rush hour:** `rush`, `JAM_NODES`, `updateJam`.
- **Police chase:** stars (wanted level), cop cars use `copGoal` + `distField`, roadblocks at 4★ and a helicopter at 5★.

## 7. Vehicles and camera

- **Types:** cng, rickshaw, car, bus, truck, bike, police, ambulance, firetruck, boat, plane, heli, jet, tank and a train.
  - `makeVehicle(type,x,y,a)` creates one.
  - `SPECIALS[]` are parked vehicles that respawn. An optional `color` is allowed (army trucks, garments vans, staff buses, airliners).
- **Camera modes** (`R3.camMode`, V key / tbar button):
  - 0 to 2: chase / far / top
  - 3: **driver's seat view**. `driverEye(v)` gives the eye position, and `cockpit(v)` builds the interior.
    - Closed cabs hide their own body model and draw a custom cockpit: dashboard, steering wheel, pillars and roof, two dials with red needles, AC vents, sun visors, wipers, outside mirrors and a small marigold garland (car, CNG, bus).
    - The car also gets a centre console and gear stick.
    - The bus gets a grab pole, driver's fan and ticket box.
    - The truck gets a painted "truck art" header.
    - Cockpit rewritten: `wheel()` is a tilted group with a `spin` child that turns with `v.steerIn` (bus/truck x2.6, car x1.7, CNG x0.5). Bus/truck have a big flat wheel (tilt about 64°) with a spinner knob, engine hump and long gear lever.
    - `cluster()` is a real gauge panel (canvas speedometer 0-120 + fuel/temp, CNG 0-80) with a live needle.
    - The eye uses `o.localToWorld`, so the view tilts with the vehicle on ramps.
    - `OPEN_SEAT` vehicles (bike, rickshaw, boat, tank) keep their model.

## 8. Other gameplay systems (all in index.html)

- Missions and jobs (green ৳ markers)
- Free Ride / Mission choice per vehicle
- Story mode "Road to Legend" (8 chapters, original characters Rafi, Mama and Nila)
- Street races
- Fishing
- Houses (buy, sleep, save)
- Fuel and mechanics
- Mod Shop
- Daily challenges and hidden shutki packets
- Fires and the Fire Service
- Tank and jet weapons
- Monsoon weather and floods
- Day and night
- Synthesized sound and voices
- Settings (quality, volume, season, time)
- Touch controls
- The big paper-style map (M) with waypoint, stats, challenges and controls

The function list with line numbers can be found with:
`grep -n "^function" index.html render3d.js street3d.js`

## 9. Testing (do this after every change)

Scripts are in `tools/tests/`; see `tools/tests/README.md`.
1. Start the local server. In the desktop app, use preview name `ctg-rush`, which runs `python -m http.server 8765` in the ctg-rush folder.
2. Copy the scripts to a scratch folder, or run them in place. Give a throw-away Chrome profile folder as the first argument.
3. Run these and check the results:

| Check | Last result (2026-12-12) |
|---|---|
| `errload` PC 900x600 and phone 844x390 | No errors, kids 477 |
| `perf3` PC 1280x720 (median render, gl.finish) | high about 13-20 ms vs 15-26 ms before; about 250k triangles vs 520k |
| `perf3` phone 844x390 | high 11-15 ms vs 11-25 ms before |
| `traffic2` | avgSpeed 2.55, stuck 0 |
| `boatpass` | 6 PASSED (big bridges); short low bridges block boats by design; a car crossed |
| `crash` | 0 of 450 head-on runs went through a prop |
| `aiprop` | AI overlapping props: 12 in 24000 samples (was 97) |
| `flyt` | car, bus, truck: up to 80, tilt about 13°, down the other end |
| `feat` | jump about 19, drops > 0 and no smoke, students board (34 → 8), crowd after a CNG crash |
| `perf3n` (night) | same as the pushed version (about 17 ms high on PC) |
| `bridgebus` | bus + truck, both ways, every bridge: all PASS, tilt ≤ 9.9° |
| `turn3` | OK except node 9,2 car right (stop 311, dmg tile3) and the old 4,2 left stop |

perf timings are noisy; run each 2 times and compare with the pushed version on another port.

4. Take screenshots with `shots.mjs` and send a grid to the owner. Also save the grid into `game-dev-kit/`.

## 10. Commit history (what was built)

| Commit | What |
|---|---|
| 9e8f7d5 | First version: 2D open-world game |
| 15e099a | Map rebuilt on real Chattogram geography |
| 3d12a5e | Army Base, military vehicles, Fire Service |
| ff40144 | New map layout and paper-style map screen |
| f50c13e | Vehicle missions with Free Ride / Mission choice |
| 8548302 | Story mode, sound, day/night, weather, racing, fishing, houses, mod shop, mobile controls |
| bb7ea3b | Start vehicle pick, mission choice, rooftop details |
| 4a39aa5 | Full 3D low-poly city with Three.js and detailed streets |
| 2cd60fe | Launch polish: mobile buttons, loading screen, auto-pause, icon, share preview |
| 482c09b | Wider main roads, realistic vehicles, new building designs |
| 669b71b | Settings, driving feel, traffic signals, denser city, sounds |
| 7e8e9e0 | Better mobile controls, slower realistic speeds |
| 078751c | Reflections, photo textures, rounder people |
| 9e876e3 | Billboards with swappable posters, weather/time settings |
| 3f966bd | Bridges on every river crossing, sea barricades |
| f51a7ea | Curved river banks and beach, denser neighbourhoods, army/airport walls |
| 21b584f | Real-world scale (1 m = 14 units) |
| d8e4566 | Driver view, Kotwali Thana, traffic police, inner streets, raised bridges, curved AI turns |
| (next) | Map 160 wide with a new east district, wider river and long gentle bridges, AI on inner streets, 7 traffic police at jam spots, cockpit details, garments factory, big airport and cantonment, this handover doc and the test scripts |

## 11. Known limits and ideas for next time

- three.js r149 never frustum-culls an InstancedMesh by itself. Use `R3.lib.chunkInst()` for any new static instanced objects (it splits them per 20x20 chunk with a bounding sphere).
- Shadow map updates every 2nd frame; the shadow pass is still the biggest cost.
- Two trucks take small damage (dmg 6) on the short low bridges 67-73 and 70-76.
- `turn3`: car right turn at node 9,2 gets stuck at a corner (stop 311).
- Flyover ramps are about 13° (steeper than the 10° bridges) because the ramps must clear the crossings.
- The crowd and students are simple: no real pathfinding round buildings.
- The `turn3` left turn at node 4,2 stops about 14 tiles north (old, not turn-related).
- The traffic `longOverlap` metric is noisy.
- Ideas:
  - more cockpit details per vehicle type (bus fare conductor)
  - planes taxiing on the taxiway
  - army trucks driving round the base
  - a garments shift-change rush on nearby roads
  - Patenga beach promenade

## 13. CNG Run (`cng-run/`, added 2026-12-14, rebuilt as v2 the same day)

A small, original city-driving game. You drive a CNG auto-rickshaw anywhere in a Chattogram city grid and earn money day by day. All code is in `cng-run/index.html`: one inline script (globals, `'use strict'`) after a home-check script. The v1 endless straight road was replaced by v2 because the owner wanted free driving, left/right turns and 3+3 lanes.

**City and roads**
- 1 unit = 1 metre, x = east, z = south. We drive on the LEFT.
- Grid of `NL`=7 road lines each way, `SP`=150 m apart → 49 junctions (`NODES`), 6×6 inner blocks plus 4 outer bands of buildings.
- Lines 0, 3 and 6 are avenues: **3 lanes each way + a raised median** (`medH`=0.7). The others are 2+2 streets with a double yellow line. `LW`=3.3 m lanes, `FOOT`=4.5 m footpath.
- Each road segment is two directed edges (`mkEdge` → `EDGES`, `EMAP['a>b']`). Edge left vector `L=(dz,-dx)`. Lane offset `laneOff(e,m)=med+(m+0.5)*LW`; m=0 is next to the median, m=n-1 is the kerb lane. `s0`/`s1` = start / stop line of an edge.
- Block corners are rounded (`RC`=5 m): `roundPave` makes the pavement shape and the curved kerb, and `rectPush` uses rounded rectangles, so a left turn from the kerb lane does not scrape the corner.
- Signals: junctions with 3+ roads and at least one avenue (`ctrl`). `sig(node,axis)` → G/Y/R on a 27 s cycle with a random offset per junction. Bulbs are one InstancedMesh (`updateBulbs`).
- Road names (`H_NAMES`, `V_NAMES`) and area names (`AREAS`, per block, `areaAt`).

**Player** (`PL`, `updatePlayer`)
- Bicycle steering model: heading `PL.h`, forward `(-sin h, -cos h)`. W/↑ gas, S/↓ brake then reverse (to −4.5 m/s), Space brake, A/D steer (less steering at speed).
- Collisions: two circles on the CNG against `RECTS` (blocks and medians) and against every AI vehicle (circles along its length). Hard hits cost health (`hurt`).
- R (or the pause menu) puts the CNG back in the kerb lane (`resetToRoad`). C changes camera. The camera is pulled in so it never goes inside a building, and AI vehicles right next to the camera are hidden.

**Traffic AI** (`AG[]`, `agentStep`)
- Vehicles follow edges and lanes, pick the next edge at a junction (`chooseNext`, straight is more likely), move to the right lane early (kerb lane for left, lane 0 for right/U-turn) and drive a Bezier curve through the junction (`startTurn`).
- `lead()` keeps the gap to whoever is ahead (the player too). They stop at red/yellow. If one is stuck for 4.5 s without a reason it becomes a "ghost" for 2.5 s and drives through (a deadlock breaker; about 2 per 4 game minutes).
- Types: car, bus, truck, rickshaw (always kerb lane, slow), bike, CNG, leguna. Avenues get more buses/trucks (`W_MAIN`), side streets more rickshaws (`W_SEC`). 56 vehicles on HIGH, 34 on LOW, most spawned within 240 m of the player.

**Features** (placed with a fixed seed, `sd=777`)
- 10 ☕ tea stalls, 3 🚓 police checkposts (on avenues), 4 😠 chandabaj spots, and 9 🟩 passenger stops that keep respawning near you.
- Police: stop in the zone (< 1.6 m/s). Expired papers → official fine ৳250 each, or a ৳100 bribe with a 30% chance of being filmed (+৳600). Driving through without stopping = ৳300 fine. Warning toast 40–150 m before.
- Chandabaj: one man walks into the kerb lane as you come. Stop → pay ৳60 / bargain ৳30 (55%, else they want ৳90) / refuse (50% they hit the CNG, −15 hp) / call 999 (40% police come, +1 star; else ৳100). Drive past → a brick: −8 hp in the outer lanes, 40% chance otherwise.
- Passengers: same as v1 (bargain, meter, odd passengers, stars). Destinations are 400–1500 m by road (`pickDest`).

**Navigation**
- `whereAmI` finds your edge; `findRoute` runs Dijkstra on the junction grid every 0.6 s. The yellow route shows on the minimap, a 3D arrow floats over the CNG and `navText()` says "↰ Bame ghuro / ↱ Dane ghuro / ↑ Soja / ↻ U-turn" with the distance.
- Minimap: round, heading-up. M (or the 🗺 button) opens the big map: north-up, whole city.

**Graphics**
- Each block is built into a few merged meshes (`Acc`, `pushBox`, `pushTpl`, `pushQuadV`, `pushFlat`, `accMesh`): window-textured buildings, shutters, a Bengali shop-sign atlas, awnings, balconies, AC units, water tanks, billboards, mosques, trees, electric poles with sagging wires, street lamps.
- Sky gradient shader, fog, day → evening → night. At night windows glow (`TEX_GLOW` emissive map), lamps light up and the CNG gets a headlight.
- Graphics HIGH/LOW button on the start screen (`localStorage['cngrun.gfx']`): HIGH = shadows + antialias + more traffic. About 180–230 draw calls on HIGH.

**Days, garage and saving** — the same as v1: a day is 420 s (08:00–20:00); `endDay`, `openGarage` (repair, licence ৳250/+5 days, fitness ৳200/+4 days, upgrades `UP`, paint, fleet ৳3500 + ৳2000 per CNG owned). Save: `localStorage['cngrun.v1']` (v1 saves still load).

**Protection** — the same as CTG Rush: `HOME_OK`/`showNotHome` (home URL `/CTG-Rush/cng-run/`) and the hidden char-code host check in `frame()` (stops after 1800 frames on a foreign host).

**Testing (2026-12-14, v2)**
- Traffic only, 4 game minutes: no errors, no overlapping vehicles, 1351 junction turns, 2 deadlock breaks.
- Scripted driving: forward, brake, reverse, left/right steering all work; the player cannot drive through blocks or medians.
- Teleport tests: tea, police (expired papers), chandabaj dialogs open; driving through a checkpost fines ৳300; passing chandabaj throws a brick (−8 hp); pickup → route → drop-off pays correctly.
- Autopilot that follows the GPS route: picks up a passenger, makes real turns and finishes the trip.
- Phone view (375×812) checked; nav text moved so it does not cover the minimap.

**v2.1 additions (2026-12-14, 9th change)**
- **Chandabaj that stops you + chase.** Coming near a chandabaj spot on its side, one man walks into YOUR lane and the CNG is forced to stop in front of him (`features`, chanda branch). Dialog as before. After any payment he jumps on a bike with a 💰 bag (paid amount + ৳260–720) and flees (`startChase`): an AI bike that ignores other vehicles and red lights, 12.3 m/s. Ram him (relative speed > 1 m/s) → `catchChanda`: bike falls, all his money is yours, +1 star. He escapes if 170 m away or after 75 s (`chaseTick`). Red arrow + flashing map dot + HUD timer during the chase.
- **Repair shops** (`repair`, 4): mistri shed with a CNG on blocks. Stop → full repair ৳3 per missing hp, or joda-tali +30% for ৳70 (`openRepair`).
- **CNG stands / syndicate** (`stand`, 3, on avenues): line card ৳600 (`save.card`, once). With card: pay ৳20, wait 6 s in line next to the stand (drive away = lose it, `standQueue`), then a premium passenger (fare ×1.4). Picking up a normal passenger within 70 m of a stand without a card costs ৳50.
- **More vehicles**: ambulance (siren sound near you), microbus, pickup, van-rickshaw, bicycle. `VT.kerb` marks slow kerb-lane types (rickshaw, van, cycle).
- **Roadside rubbish** (`rubbish`): garbage piles, bins, sacks, brick/sand heaps, boxes, big green garbage containers on side streets, plastic in the gutter. **Parked** rickshaws/vans/cycles/bikes on footpaths (`PARK`, one merged group).
- **Goli shortcuts** (`ALLEY_BLOCKS`, `buildAlley`): 6 blocks are split by a 6 m brick lane with a khal and a bamboo bridge (the khal is solid except over the bridge). Speed cap 10 m/s, bumpy, bridge creaks. Brown on the map. Only the player uses them.
- **Radio** (N key / 📻 button, `RADIO`, `radioTick`): Chattala-FM (pop loop) and Baul-FM made with WebAudio, and Traffic-FM, which reads real news every 11 s: where police / chandabaj / mistri are, jams, weather.
- **Day events** (`dayEvent`, `EVT`): day%7==0 Eid (fare ×1.5, 13 stops), day%5==3 rain (rain streaks, grey sky, wet dark road, grip 0.62, fare ×1.3), day%9==4 Pohela Boishakh (rickshaws ×2.5, fare ×1.25). A banner shows at the start of the day.
- Tests: chase caught in ~17 s with a scripted chaser (৳580); 4 min traffic with the new types: no errors, no overlaps, no deadlock; a full Eid day by autopilot: no errors; stand queue, repair and radio checked; phone view checked. About 220 draw calls on HIGH (same as before).

**Ideas not built yet**: nothing from the owner's first list of 10.

## 12. Change log (add a line for every change)

- 2026-12-12: Map grew from 120 to 160 tiles wide.
  - New east district.
  - River widened to about 35 to 39 m, with bridges 10 to 20 tiles long and 4-tile land ramps (about 13°).
  - AI traffic now drives on the inner streets (half nodes).
  - Traffic police cut from 14 to 7, placed at jam spots.
  - Cockpit details added, and the bus/truck steering wheel is now visible.
  - New: Bornoayan Garments zone, bigger airport (Patenga peninsula), bigger cantonment.
  - Wall gates now follow the roads.
  - The ground texture is capped by GPU size (4096 px on phones).
  - Added this handover doc and `tools/tests/`.
- 2026-12-12 (2nd): Map 160 → 240 wide. New dense paras (bostee, colony, pukur), about 9.3x the old house count.
  - Bridges: gap/hole fixes, ramps up to 8 tiles, slope capped at 10°, `deckPose` axle tilt for buses/trucks; new `bridgebus.mjs` test.
  - Cockpit rewritten: turning steering wheel, real gauge cluster with live needle, bus/truck big flat wheel.
  - Speed: city meshes chunked, camera far plane follows fog, shadows every 2nd frame, trees/shrubs/billboards/posters/barricades instanced per chunk (triangles about halved).
- 2026-12-12 (3rd): AI no longer drives through dividers at side streets or through metro legs; police crossings have cut corners and turns bend round the stand.
  - CDA Avenue flyover (2-lane road + ramps, metro on top), রেলগেট at every level crossing, 30% fewer billboards (street lamps instead), bigger airport (domestic terminal, second hangar, longer runway), helipads at airport / medical / port.
  - Buildings: colony houses are one proper 2-4 storey building per tile (balconies, sunshades, plinth, parapet, stair room); fewer thin split lots, balconies on city buildings.
  - On foot: sprint with stamina, jump. Angry crowd after rickshaw/CNG crashes. Sholoshahar station with food carts and students who board the shuttle.
  - Night lights (pole lamps, shop tube lights, light pools, 4 real lights near you); sound stops when the tab is in the background; water splashes instead of smoke.
- 2026-12-12 (4th): safety net `sanePositions()` (end of `update()`): a vehicle or the player with a NaN position is put back to its last good spot, and `deckY` ignores NaN (a rare NaN froze the game during a police chase). New 38 s intro reel `CTG-Rush-Intro-Reel.mp4` (made with `tools/reel/director2.js`).
- 2026-12-12 (5th): vehicles about 25% slower (car max 4.3, bus 3.0, CNG 3.4, rickshaw 1.7, police 4.8, bike 4.6); the HUD now shows real km/h (`speed*15.4`, since 1 m = 14 units at 60 updates/s); mission time is `d*0.7+15` s.
  - AI cars no longer drive into each other: `wouldHit(v,tg)` checks the space just ahead with the car's real shape, and the car waits if another vehicle is there. When two AI cars see each other, the older one (`uid`) goes first. The old 'blocked 200 frames, then drive through' fallback can no longer pass through a car.
  - A car blocked by a parked car or the player switches to the other lane after 4 s. A car stuck for 15 s far from the player (`hold`/`block` > 900) is removed (`v.gone`), and a new one spawns.
  - `overlap.mjs`: AI-AI overlaps went from 187 to 5 (none deep); `traffic2` avgSpeed 1.69 (lower max), longOverlap 55 → 3; update cost about +1 ms.
- 2026-12-12 (6th): gameplay reel `CTG-Rush-Gameplay-Reel.mp4` (55 s, 9:16, with the HUD, 16 shots incl. rickshaw, speedboat, plane take-off, tank, fire truck); tools in `tools/reel` (director3).
- 2026-12-13: 3 bug fixes.
  - Flyover: only the player's car can drive up a ramp (`updateFlyCar`). Before, police, fire trucks and ambulances that crossed a ramp foot got `v.fly` and then circled on the deck, trying to reach ground goals, or left it. Now they stay below; a fire truck pinned against the ramp embankment within about 7 tiles of a fire stops and sprays from there (`v.wallT`). AI traffic lane changes can no longer switch a car onto or off the flyover.
  - Garments: up to 56 workers now walk along yard lanes (between the sewing halls, beside the parked staff buses, behind the vans, the west strip and the gate path). There are 56 at shift change, 34 in the daytime and 8 at night, on top of the 28 who stand (`street3d.js`, `R3.garmWalk`).
  - HUD titles: toasts were drawn left-aligned from the centre (`textAlign` left over from earlier drawing), so the text ran out of its box. They are now centred; a long toast breaks into two lines and shrinks if still too wide. On a phone it stays clear of the right-hand buttons and drops below the place name and clock if it would cover them. The mission pill on narrow screens moved below the minimap block, and the bottom vehicle line shrinks to fit.
- 2026-12-13 (2nd): **square world, 240×240** (was 240×72). The old city is rows 0–71, unchanged.
  - New south land across the Karnaphuli mouth (`LAND` coast points y 67–236): Anwara (villages, ponds, coastal woods, west of the river), Patiya town, Chandanaish/Satkania, and the Banskhali hills (SE).
  - New **Sangu River** (`RIVER2`, `inSangu`), with 8 bridges on rows 86…226 (`BRIDGE_ROWS`). The other road rows end at barricades. New landmarks: Boalkhali, Patiya Bazar, Anwara Bazar, Chandanaish, Lohagara, Satkania, Banskhali Hills, Anwara/Patiya Bridge. `locName` and the big-map labels cover the south.
  - Block types for y>70 are in `blockType`. Named south blocks: markets 17,9 and 9,12; lakes 14,13 and 12,18; park 19,16.
  - `part` is now a `Uint32Array`. Use `PK(id)` for the building kind instead of number ranges: 1 plain, 2 tower, 3 named, 4 village/low, 5 dense. The south uses ids 1e6+ (block houses) and 2e6+i (village houses); the old city keeps its old ids, so it looks the same.
  - `peninsula()` is limited to y<68. Before, its extrapolation turned the south coast into forest.
  - Traffic: about 16–40 cars, kept within `TRAFFIC_R`=3600 of the player (far ones are removed). `trafficWant()` keeps the cars per crossing the same as the old city had.
  - Ground texture is capped at 48M px on PC (6928² ≈ 29 px/tile) and 13M px on phones.
  - Cost: load about +17%, JS heap 46 → 126 MB, render at least as fast (perf3 high about 17–21 ms for both versions; it varies). A bridge with a negative height (78,57, already there before) is clamped to 0.
- 2026-12-14: **map redesign to real Chattogram geography** (same 240×240). Replaces the south land and Sangu River of the entry above.
  - The owner sent a concept map. Only the geography is copied; no name, logo or art from it.
  - Coast: Bay of Bengal on the west (`LAND`), Patenga beach at y 176–226, sea strip along the south edge.
  - Karnaphuli (`RIVER`): in from the east at y≈58, south past the city (x 158–170), west at Sadarghat (y 146–168), south past the port (x≈116) to the sea. `RIVER_E`, `peninsula`, `RIVER2`/`inSangu` removed or made dummies.
  - The old city centre moved **+100 x, +80 y** as one piece (blocks bx+10, by+8): stadium, CMCH, Circuit House, Agrabad towers, GEC, Kotwali, fire service, New Market, flyover (`FLY.col` 14, j 8–12), rail (`RAIL_ROW` 101, x 121–164, `RAIL_BY` 9, `railBlk()`), stations, flood zones, race route, showroom, mod shop, houses, specials, 2D roof texts, 3D hospital cross.
  - Airport moved **+60, +120** to Patenga (`AIR` x 64–95, y 148–174).
  - The port is now on the river's west bank (blocks 9,14–9,20 plus 10,14 and 11,14), with cargo ships tied up along the bank. There are no `PIERS`.
  - Army base and garments zone stay where they were (north).
  - Hills: Sitakunda (NW), Foy's Lake / Tiger Pass / CRB (blocks 6–9, 5–8) and the Boalkhali hills (east, across the river).
  - Bridges: 8 (`BRIDGE_ROWS` 86, 96, 106, 116, 126, 136, 186, 216).
  - A bridge lane that ends at a footpath tile next to a road is now decked through (`buildBridges` pre-pass). Before, bridge 135 westbound ran into a kerb.
  - New/renamed landmarks: Chawkbazar, Pahartali, Patenga, Naval Academy, Shah Amanat Bridge, Karnaphuli East, Boalkhali, Patiya Bazar, Anwara Bazar. `locName` and the big-map labels follow the new areas.
  - Test scripts updated to the new places: `shots.mjs` (air, plus new agra and port), `flyt.mjs` (reads `FLY`) and `turn3.mjs` (city nodes 13,10 · 12,9 · 11,12; the first two are next to the rail, so a stop at the rail gate is normal).
- 2026-12-14 (2nd): **higher bridges, gentler ramps** (owner's request: speedboats should pass easily, cars should climb easily).
  - `DECK_H` 46 → 72 and the slope limit 10° → 6.5° (`RAMP_DEG`). Ramps run up to 16 land tiles (`RAMP_MAX`) and cut the small streets they cross (barricades plus `CUT_NODES` in the road graph).
  - Bridge heights are now 57-66 (before 29-43).
  - Airport Road is no longer a 4-lane avenue, so the port-side bridges get long ramps.
  - The Sadarghat bridge (row 126) was removed. Its west ramp would have hit the flyover. There are 7 bridges now.
  - Tests: bridgebus all PASS; crash 0 through for car and CNG, 1 for the bus at 173,15 (near the army base, not a bridge); traffic2 avgSpeed 1.58, stuck 3; errload clean.
  - boatpass reports bridge 135 "blocked": the test boat drives straight south, but the river bends west there. A boat that follows the bend passes under at deck 63-65.
  - `shots.mjs` has a new `bside` view (side of the Kalurghat bridge).
- 2026-12-14 (3rd): **game hub**. The site front page is now a hub that lists the games, and CTG Rush moved into the `ctg-rush/` folder (`git mv`, so history is kept).
  - Hub: `/index.html` and `/games.js`. To add a game, make a folder with its own `index.html` and add one entry to `GAMES`. A `soon` entry shows greyed out.
  - The game's start screen has a "← All games" link (`#hub-link`) back to `../`.
  - The game's address is now https://riajulhaqueshuvo.github.io/CTG-Rush/ctg-rush/ (og:url and og:image updated). The old address opens the hub, which has a CTG Rush card.
  - The test scripts and the reel tools point at `/ctg-rush/index.html`. `.claude/launch.json` still serves the repo root on 8765.
- 2026-12-14 (4th): the whole project moved from `Business\Bornoayan\ctg-rush\` to `Business\CTG-Game\` (repo, `.git` and `.claude` included). `game-dev-kit\` and `map-redesign-preview\` moved in too and are git-ignored. The Claude session now opens in `CTG-Game`.
- 2026-12-14 (5th): **copy protection** (owner's request; the author is Riajul Haque, and Bornoayan is a separate sub-brand).
  - `LICENSE` (repo root): all rights reserved. Players may play at the official address and read the code; copying, re-hosting, re-branding or selling needs written permission. three.js (MIT) and Poly Haven textures (CC0) keep their own licenses. README has an "Author and license" section.
  - Branding: "Made by Riajul Haque · © 2026" on the game start screen (`.credit`), under the big-map title (`drawMapTitle`), in the hub footer, in `<meta name="author">` and as a console message.
  - Domain lock 1 (`ctg-rush/index.html`, first inline script): `HOME_OK` is true only on the official host (`HOME_HOST`, stored base64), localhost, 127.0.0.1, ::1, *.localhost or file://. It is false inside another site's frame. Anywhere else, `showNotHome()` covers the page with "This is a copied version… Play the original", and the PLAY button stays disabled.
  - Domain lock 2 (hidden, `render3d.js`, top of `R3.render`): the host is rebuilt from char codes. On a foreign host, after 1800 rendered frames (about 30 s) it stops rendering and shows a "Play the original" screen. This still works if someone deletes lock 1.
  - Tested: copy on 127.0.0.2 → blocked by lock 1; with lock 1 removed by hand → lock 2 stopped it after 1800 frames; 127.0.0.1 → plays normally; errload clean.
  - Minify was NOT done (owner chose to wait). It needs terser in GitHub Actions and Pages source set to "GitHub Actions". It only helps much once the repo is private.
  - To add a new official address (own domain, Cloudflare Pages…), update BOTH `HOME_HOST` in `ctg-rush/index.html` and the char codes in `render3d.js`.
- 2026-12-14 (6th): **new game CNG Run** in `cng-run/` (see section 13) and a hub card in `games.js` (status `new`). The game covers six of the owner's ten ideas: bargaining and meter, odd passengers, police checkpost and papers, garage and fleet, tea and energy, and slow-motion close calls. Roads have 4 or 6 lanes a side. README has a short CNG Run line.
- 2026-12-14 (7th): the hub loads `games.js?v=2`. Browsers had kept the old game list for up to 10 minutes, so the CNG Run card did not show. **Raise the `?v=` number in `/index.html` every time `games.js` changes.**
- 2026-12-14 (8th): **CNG Run v2** — rebuilt as a city grid: free driving (reverse, turns), 7×7 roads with 49 junctions and signals, avenues 3+3 lanes with a median, side streets 2+2, rounded corners, junction-following traffic AI, chandabaj spots, police checkposts on avenues, GPS route + minimap + big map, night window glow, Graphics HIGH/LOW. New og.jpg. Hub `games.js` text updated and the hub now loads `games.js?v=3`.
- 2026-12-14 (9th): **CNG Run v2.1** — chandabaj stops the CNG, then flees with his money bag (ram him to take it all); 4 repair shops; 3 CNG stands with line card and queue; ambulance, microbus, pickup, van-rickshaw, bicycle; roadside rubbish and parked rickshaws; 6 brick goli shortcuts with khal and bamboo bridge; radio (N); Eid / rain / Boishakh days. All 10 of the owner's CNG ideas are now in.

## 14. CNG Run real map: this is now the main game in `cng-run/`
- **2026-12-15: the real map replaced the old grid city in `cng-run/`** (the grid version of section 13 is only in git history, commit bfe5bf1 and before). `cng-run-map/` is now only a redirect page for people who have the old test link: keep it. Saves: `cngrun.v1`; a save from the test page (`cngmap.v1`) is taken over once if it is further ahead. Raise `map-data.js?v=` in `cng-run/index.html` when the map data changes, and `og.jpg?v=` when the picture changes.
- Real road lines from OpenStreetMap at 60% of real length: Bayezid / Muradpur, 2 No. Gate, GEC, WASA, Lalkhan Bazar, Tiger Pass, Dewanhat, Choumuhani, Agrabad, Barik Building, plus O.R. Nizam, Mehedibag, Zakir Hossain, CRB, Pologround, DT, Station, Strand and Agrabad Access roads. `map-data.js` holds nodes, 30 roads and 309 places; made with `tools/map/`.
- Credit "Map data (c) OpenStreetMap contributors" is on the start screen and the big map. The licence (ODbL) needs it: never remove it.
- Code (`index.html`, started as a copy of `cng-run/`, loads three.js from `lib/`): a `Seg` is a curved road between two nodes; edges are its two directions; `frameAt(e,s)` gives position and direction, `lanePos(e,s,off)` a lane point. Corners are fillet circles (`nd.cor`). Kerbs and medians are `WALLS` (`wallPush`). Signals are per arm (`sig(e)`, opposite arms share a phase). Scenery is built in 160 m chunks.
- Flyovers: 2 segs with `fly:1` between `foot1`-`foot2` (Akhtaruzzaman) and `foot3`-`foot4` (expressway). `segMed` widens the ground road round a ramp; `PL.fly`, `PL.y`, `flyTick`, `flyPush` keep the CNG on the deck. Anything that compares vehicles must also compare `y`.
- `followRoute` moves along the yellow line and searches again only when the driver leaves it.
- Places (hospital, mosque, school, bank, fuel...) stand at their real positions with general names only, no real brands.
- Crash rules (owner's, `hitCar`): `VT.light` (rickshaw, van, cycle, motorcycle) -> `smash`: the vehicle breaks and its people fall, then stand up; same-size vehicles -> `bump`: damage by speed; `big` (bus, BRTC, truck) at 4.5 m/s or more -> `blast`: state 'blast' for 3.4 s, then rebuild for 500 taka or end the shift, slower only scratches. `FX` holds all crash pieces, `WRECK` what other drivers must stop for, `damageLook` shows dents and smoke at low health.
- Crossing people: the first `XN` of `peds` (`cr`) use `crossPed`; `XP` lists those on the road so traffic stops; `knock(p)` makes one fall and stand up again.
- Vehicles: one model function each (`cngModel` ... `brtcModel`), `{empty:1}` = no riders (parked).
- Golis: `planAlleys` finds up to 10 straight gaps between two roads (they are NOT real golis), `e.gaps` cuts the kerbs, all have a bamboo bridge (`a.canal`). Only the player uses them; the guide line does not.
- Landmarks: `buildLandmarks` (Tiger statue, stadium, old railway station), simple shapes, not exact copies.
- Night: `POOLS` are light circles under lamps, `PL.beam` the headlight. Touching a kerb at an angle now turns the CNG along it (`updatePlayer`); before, it stuck there.
- Phone: `#h-mid` holds trip and guide pills; the big map has the real map's shape; touch buttons hide while it is open.
- Not there yet: the GEC / 2 No. Gate side ramps and the Dewanhat rail overpass; not tried on a real phone.
- 2026-12-15: first version of the real map made and tested.
- 2026-12-15: new vehicles with BRTC double-decker, crash rules, crossing people, golis, landmarks, night light, phone layout. Tests: 23 of 24 autopilot trips finished, no traffic jams, 6 of 6 chases caught.

### Trouble on the road (2026-12-16, owner's ideas; block `trouble` in `cng-run/index.html`)
- Hunters: traffic agents with `o.hunt` ('police' | 'mob' | 'chanda') moved by `huntStep`; they follow `TRAIL` (where the player drove). `toRoad(o)` makes one normal traffic again. `clearTrouble()` removes everything (new day, end of day, blast). `busy()` = somebody is after the player: no new events, no shops or offers, only the drop-off works.
- Police: missing a checkpost -> `startHeat('post')`, 60 s; hitting the VIP car or its escort -> `startHeat('vip')`, 45 s. Caught (police within 7 m while slower than 3.2 m/s for 3 s) = `POLICE_FINE` 500 taka. Time over = case cancelled.
- Crowd: `startMob` after hitting a light vehicle, CNG, tomtom or a person; 24 s; caught = `beat`, about 50-60 health lost, never below 12.
- Surprise chandabaj: `gangTick`, a motorbike about every 85-145 s, stops the CNG, then the normal dialog and chase. Ramming him before he stops you also gives his bag.
- VIP: `spawnVip`, three agents share `vip.path`; they ignore signals.
- Rickshaws: `rickTraits` (wander, stop suddenly, 16% drive the wrong way), `spawnJam` (opens by itself in 14-20 s, sooner with the horn). New types: battery, tomtom, thela.
- `o.push`: a driver who has waited 5 s for a standing player creeps past; without it whole junctions locked up.
- Mirror (`MIR`, `mirrorDraw`): a rear-view picture under the HUD while police, crowd, chandabaj or VIP come from behind. Drawn into a small target every 3rd (low: 4th) frame. Never hide `PL.mesh` for it: the headlight is a scene light, and changing the number of lights rebuilds all shaders (0.2 s freeze). `mirrorWarm` builds them on the title screen.
- `copGlow`: soft red/blue screen edges when police are within 45 m.
- Traffic: 78 vehicles (46 on low), new ones appear mostly ahead on the player's road; `poolMesh(type)` shares ready-made meshes. Drivers more than 130 m away think every second frame. Vehicles that stand too long are removed (`o.idle`: 20 s behind, 55 s in front).
- `setInst` replaces three's `setMatrixAt` for people (it became very slow after mesh cloning).
- Tests after the review: autopilot escaped the police 16 of 24 and the crowd 11 of 24 times (police 12 of 24 in an earlier run); 6 of 6 long trips finished; six 14-minute runs without a traffic lock. About 15 ms a frame on this computer on high (about 13.5 before the review). The real-phone speed is still untested.

### Meme sounds (2026-12-16, clips given by the owner)
- Files: `cng-run/snd/*.mp3` (15 clips, 400 KB, trimmed, same loudness). Code: `MEME` table, `meme(k)`, `memeLoad` (after the first click), `memeToggle`. One voice at a time; a more important one replaces it. ON/OFF button on the start screen and in Pause (`localStorage cngrun.meme`).
- Events: day start = kemonaso, passenger boards = chalo, chandabaj = salam, chandabaj runs = pothombar, chandabaj caught or police escaped = catlaugh, police chase = arebaap, crowd = moron, crowd hits = slap, crash = faaah, person hit = ahh, blast = chicken, end of day = hisab, person hit and every 3rd crowd hit = bone, fare refused or chandabaj angry = rag, VIP car near = hilevel.
- Horn: `cng-run/snd/horn.mp3` (owner's file) played by `hornPlay`, also when meme sounds are off; the pressure horn upgrade plays it deeper and louder.
- The clips belong to other people (film dialogue, internet memes). The owner was told and chose to use all of them. If a claim comes: delete the file and its line in `MEME` and its `meme()` calls.

### New areas, leaderboard and rooms (2026-12-16)
- **Map**: 28 km of road. New: Bahaddarhat, Bus Terminal, Muradpur to Panchlaish, Chawkbazar, Anderkilla, Laldighi, Kotwali, New Market, Sadarghat, Customs, Port, EPZ, Steel Mill, Kathgar, North Patenga, Patenga beach, Naval, Airport. 8 landmarks. Everything south of Barik Building is squeezed to about 25% of real length (the rest is 60%), otherwise a trip to Patenga takes about 8 minutes. Tools: `tools/map/net2.py` and `mk2.py`.
- The sea side of the beach roads has sand, stalls and boats (`planSea`, `buildSea`, `e.sea`, `onSea`). Random spots use `nearS()`/`nearF()` near the player, not the whole map. `pickDest` takes roads within 1500 m.
- **Record**: `save.run` = seconds on the move since the last blast or broken CNG. Best values and the player id are in localStorage `cngrun.net`.
- **Online** (block `leaderboard and play with friends`): Firebase Realtime Database by plain REST and EventSource, no library. Address in `cng-run/online.js`; **empty = all online buttons are hidden**. Raise `online.js?v=` when it changes. Rules: `cng-run/firebase-rules.json`. Owner's steps: `cng-run/ONLINE_SETUP.md`.
  - Data: `scores/<id>` {n,t,m,d}; `rooms/<code>/<pid>` {n,c,p,t}, where p = "x,z,y,heading,speed,money,horn count,driving,sender clock". Sent 4 times a second on the move, every 3 s when still. Room limit 6.
  - Each player has their own traffic and passengers: friends are seen, heard (horn) and on the map, but there is no crash between friends.
  - No login, so a person who writes code can send a false score inside the rule limits.
- Speed: parked vehicles are now in 300 m groups; about 165k triangles a frame near GEC on high (was 240k before this update). Memory about 250 MB (was 140 MB). Load about 1.1 to 1.4 times the old time on this computer.
- Tests: `tools/tests/cng-online/` has a small copy of the database that runs the real rules file (`mockdb.mjs`) and a two-browser test (`two.mjs`). On localhost only, `localStorage['cngrun.db']='http://127.0.0.1:8798'` turns online on. **Not tested yet: a real Firebase project and a real phone.**

### Footpath, jumps, gas, booster, andolon (2026-12-16 evening, owner's ideas; block `footpath, jumps, speed breakers...`)
- **Footpath**: the kerb is now only a step. `kerbLine(P,2)` puts the kerb in `KERBS` and the real wall at `FWALL` (house line). `onFoot(x,z)` = behind the nearest kerb. Trees, poles, huts and pumps stop the CNG through `POSTS/addPost/postTick`. People jump aside 85% (`footPeds`), else they fall and a crowd comes. Speed x0.72 there.
- **Height**: `airTick` owns `PL.yy` (height), `PL.vy`, `PL.air`. Do not set `PL.y` directly. Above 1.3 m small vehicles can be jumped over.
- **Speed breakers**: `buildBumps` (58 places, both directions, own small meshes because the road chunks hide thin boxes), `bumpTick`. Below 6.5 m/s soft, above = jump, damage, and 2 or more on a trip cost 1 star. Traffic slows to 4.5.
- **Andolon**: `planBlocks/buildBlocks/setBlocks/blockTick` at Sholoshahar, 2 No. Gate and Tiger Pass; 2 or 3 are closed each day. Slide in the kerb lane for both directions: about 33 km/h is enough, the sign says 40+. Good jump = +50 taka. Hitting the crowd = damage and angry people. Traffic does not enter those roads (`blkOn`), route cost +120. Slogans are neutral, no political party.
- **Gas**: `save.gas`, 0.021% per metre, x2.2 with booster. 24 stations at real OpenStreetMap "fuel" places (`GASP` -> `buildGas`); furthest road point is about 1 km from one. Empty = 1.9 m/s or 30% by phone for 90 taka.
- **Booster**: `boostTick`, E/B or the rocket button, x1.42 top speed, upgrade `UP.nos`.
- **Refuse the chandabaj**: `beatUp/beatTick/robAmt`: 3 men beat the CNG and take 35% of the day's money (120/150 to 400), then `startChase` so the bag can be won back.
- **Sound**: all sound goes through `MO` (gain + compressor); effects were 5-10x quieter than the voices. `audio()` runs on every click, touch and key, so sound returns after a phone lock or call, and failed clips load again.
- **Second round (same day)**: gas station = `special` kind `fuel` (big roof, pumps, strip lights) plus `buildGas` extras (line of CNGs, men, price tower); no tree in front. Booster fire = `FLAME`/`flameTick` (two jets and a wider camera view). Trees: leaves have their own chunk part `lf` and material `M_LF`, whose shader makes them see-through between the camera and the CNG (`SEE`). Speed breaker jump 0.8 m at 43 km/h, 1.9 m at 86 km/h. Engine = loop buffer made in `audio()`. Crowd slogans = `snd/chant1-3.mp3` (made with edge-tts Bangla voices, 18 layers mixed by ffmpeg), `chantPlay`.
- **Mirror on phones**: while it shows (`body.mir`) it sits at the top of the screen (upright: under the money, the day pill is hidden; on its side: top middle, the road name is hidden) with the texts under it, so nothing covers the road. Owner asked for this. Check with a chase on 375x700 and 780x360.
- **Area board**: `areaTick` (in `hud`) shows `#h-area`, a green road sign with the Bangla and English area name, for about 3.4 s when a new area starts (waits 0.6 s, not during a chase). On phones it sits at the left, above the road. `areaBoards()` also puts 100+ real green boards where areas meet. The road pill now starts with the area name.
- **Billboards**: 48 places, at least one on each of the 33 roads, two faces each (`planAds`, `buildAd`). The land is claimed before the houses are built. Posters come from **`cng-run/ads/ads.js`** (how-to is in that file); raise `ads/ads.js?v=` in `index.html` after a change. The owner will send brand posters. Lamps (`M_BL`), light on the poster (`M_SPOT`) and ground pools go on from the evening and in rain.
- **Corner holes**: at sharp junction corners two walls could leave a gap and the CNG fell out of the map (57 of 2100 hard tries). `airTick` now has a last guard with `roadGap`; 0 of 2100 after.

### Big update 2026-12-19 (owner's list: race, real cars, driver seat, map, hang, settings, visitor count)
- **Build**: `cng-run/index.html` is made by a patch script from the old file (owner rule: never hand-edit it in pieces). The main script is cut into stages (`<script type="text/x-cng">`); a small loader runs one stage, waits a frame and shows `LOADING n%` on the PLAY button. If a stage fails it shows `LOAD ERROR — please reload`.
- **Hang fix (phones slow from the start)**: one 10 s freeze is now many short steps. Geometry is stored small (normals Int8, colours Uint8, no uv unless the material has a picture) and the CPU copy is freed after upload (`packGeo`, `freeArr`, block stores in `class Acc`). Heap after load 265 MB -> 125 MB, load 10.4 s -> 7.7 s (phone emulation on the dev PC), play heap 860 MB -> 150 MB, fps the same. `webglcontextlost` / restored -> reload.
- **Driver seat camera**: `camMode` 3 (C key or the 🎥 button, saved in `cngrun.cam`). The CNG body is moved to layer 1 and a cockpit (roof, pillars, dash, meter, handlebar with hands, wiper) is built on the camera (`seatBuild`, `seatLayout`, `seatGlass`). Shadows and the mirror still see the CNG.
- **Real cars**: `cng-run/kcars.js` = 10 models from Kenney "Car Kit" (CC0, kenney.nl), wheels taken out, colours baked per vertex, body paint marked so any colour works (`kGeo`, `kModel`, `kCar`, `kPolice`, `kVip`). Used for car, police, VIP, ambulance, micro (van), pickup (truck). CNG, rickshaw, bus, BRTC, truck, tempu stay our own. Credit on the title. To redo: converter scripts were in the session scratchpad (GLB -> json), not in the repo.
- **Settings** (title ⚙ and Pause -> ⚙): button size, button see-through, HUD size, mini map size; on phones "drag the buttons" mode (Pause -> Settings) saved per upright/side screen in `cngrun.ui` (`UI`, `uiApply`, `openSettings`).
- **Map**: new landmarks Court Building on its hill (Kotwali), Batali Hill (Tiger Pass/Lalkhan Bazar), Zia Smriti Museum (Kazir Dewri). Map icons for 12 landmarks, road names when zoomed, zoom buttons / wheel / pinch and drag on the big map (`MZM`, `mapZoom`, `LMICON`, `RNAMES`). Not done yet: Oxygen and Halishahar roads (need new OpenStreetMap data), Karnaphuli bridge (no river in the map there).
- **Race in a room** (needs the database): Pause -> 👥 -> 🏁 Race shuru koro. Random A->B from `RACES`, `races/CODE` holds the race, `rr/CODE/PID` each finish time. Everyone is put at the start, 10 s countdown, cyan route + 🏁 on the map, live order by distance in the friends box, results in the room panel (`raceStart`, `raceGot`, `racePoll`, `raceTick`).
- **Visitor count** (needs the database): title shows "Aj X jon khelse · Mot Y jon"; one count per phone per day and once ever (`stats/d/YYYYMMDD`, `stats/all`, server increment). **firebase-rules.json changed**: the owner must paste it again in Firebase Rules.
- **Real CNG model** (owner gave `cng.glb`, "CNG" by asrafullislamsiam on Sketchfab, **CC BY 4.0: the credit on the title must stay**). Was 45 MB, 271k triangles, 51 textures (about 270 MB graphics memory). Made light with gltf-transform (weld + simplify) and a Python baker (texture colour per vertex, glass set to blue-grey, tyres/bolts/leaves removed, our own turning wheels): `cng-hi` 20k triangles (player and friends), `cng-lo` 4k (traffic), both appended to `cng-run/kcars.js` (now 640 KB, `kcars.js?v=2`). `cngModel(col,driver,hi)` uses it; the old box CNG is `cngModelOld` (used if the data is missing). Paint colour works through the paint mask. Heap after load +21 MB (146 MB).
- **Real rickshaw model** (owner gave `rickshaw.zip`, "Rickshaw" by Indian theft auto on Sketchfab, **CC BY 4.0: credit on the title must stay**). 52k -> 2.1k triangles (glTF colours are linear, so they were turned to sRGB), hood is the paint part (random colours), own spoke wheels (`spokeWheel`, torus + 4 bars + hub, shared geometry). Stored as `KCARS.rick` in `kcars.js` (`?v=3`, 672 KB). `rickshawModel` uses it, `rickshawOld` is the fallback.
- **New areas Oxygen and Halishahar** (map 28 -> 36 km, 65 roads, `map-data.js?v=3`). New nodes `oxygen` (Oxygen Moor), `boropul` (Boropul), `halishahar`. New roads: bayezid-oxygen (Bayezid Bostami Road, A), muradpur-oxygen (Hathazari Road, A), access-boropul (Agrabad Access Road, B), boropul-halishahar (Halishahar Road, B), boropul-pahartali (Port Connecting Road, A). Made from a new OpenStreetMap download with the same tools as before (net.py path finder, both-way average, smooth, 60% scale); no new road comes close to an old one. Heap after load 162 -> 199 MB because the city is bigger.
- **Karnaphuli River and Shah Amanat Bridge** (map 37 km, `map-data.js?v=4`). River water comes from OpenStreetMap (relation Karnaphuli River plus river ways, clipped to x 2700-8200, z 4300-7600) and is stored as `MAPD.water` (flat rings). New nodes `notunbr` (Notun Bridge) and `karnas` (Karnaphuli South Bank). Roads: kotwali-notunbr (Notun Bridge Road, B) and notunbr-karnas (Shah Amanat Bridge, A). The bridge road has `e.sea` over its whole length so no houses are put on it. It is built in v9.py section 16: parapets, lamps, three white pylons with red caps and a fan of cables (one LineSegments). River is drawn on the big map too, with a bridge icon. The bridge deck is at ground level over the water (not raised). Build data: scratchpad `osm/map3/net4.py`, `riv.py`, `mk4.py`.
- **Speed 15% lower** (owner asked): `SPD=0.85` multiplies the player's top speed (engine levels) and every traffic vehicle's cruise speed (v9.py section 15).
- **Live player count and stats page.** Each open game PUTs `live/<ID>` = `{t: server time}` every 45 s while the tab is visible (ID is 10 chars in localStorage `cngrun.lid`) and DELETEs it on `pagehide`. Title line `#vis` shows `🟢 Ekhon N jon online · 👀 Aj X jon khelse · Mot Y jon`; N = entries with t in the last 150 s (`orderBy="t"&startAt=…&limitToLast=1000`). New page `cng-run/stats.html` (noindex) shows online now, today, total and a 14-day bar chart, refreshes every 20 s; on localhost it also reads localStorage `cngrun.db` for testing. Rules got a `live` block (read only with orderByChild t and limitToLast<=1000, `.indexOn: t`, t must equal now). Old live entries are never removed; they just stop being counted. v9.py section 17. Test: scratchpad `osm/live.mjs` with `mockdb.mjs` (now supports orderByChild/startAt).
- **More real vehicles** (`kcars.js?v=5`, ~872 KB). Kenney Car Kit (CC0) added: `delivery` (new kind `covan` Covered van, w2.3 l5.8), `truck-flat` (half of the `truck` kind; other half is still the old painted truckModel), `garbage-truck` (new kind `garbage` Moylar gari), `firetruck` (new kind `fire`). City bus = "Bus" by Poly by Google (https://poly.pizza/m/4CPpvEmrMoF, CC BY 3.0, credit on the title), painted in 7 local bus colours; busModel stays as fallback. Converter: scratchpad `conv/ex2.py` (Kenney) and `conv4/bus.py` + `bus2.py` (the bus has one mesh with a palette texture and no normals: flat normals made, then welded). v9.py sections 18 and 19. Still our own box design: BRTC double-decker, battery rickshaw, tomtom, thela (no free model exists). Owner's traffic_rider_npc_vehicles.zip was NOT used: CC BY-NC (no commercial use, the game has ads) and ripped from the Traffic Rider game.
- **Day summary shows only what changed** (owner asked): in `endDay` (also the screen after a blast) the rows Trips, Fares, Tips, Close calls, Tea, Fines, Chanda are left out when 0; Today, Savings and the run timer always show. Trip receipt hides Tip when 0. v9.py section 20.
- **Memory cut** (owner asked; heap after load 208 -> 142 MB, while driving ~269 -> ~195 MB, same look and fps). (1) `packGeo` stores positions as 16-bit numbers inside each mesh's own box (`g.userData.qc`), and `qBox(mesh)` gives the mesh that box as position+scale; normals are bent to match. Used by accMesh (city chunks) and mergeGroup. mergeGroup turns 16-bit/8-bit attributes back into normal numbers before merging a mesh again. (2) Parked CNGs (CNG stands, gas station lines, sheds) use `cng-xlo` (1,340 tris) via `cngModel(col,driver,-1)`; traffic CNGs stay `cng-lo`, player/friends `cng-hi`. `kcars.js?v=6`. v9.py sections 3, 21, 23. Tried and dropped: drawing the whole city once at load to free the CPU copies (JS heap 41 MB but GPU memory is the same phone RAM, and load took 7 s longer).
- **New driver seat view** (owner sent a real CNG cockpit photo). Code lives in scratchpad `osm/src/seat.js`, pulled in by v9.py section 6. The cockpit is painted on canvases that hang on the camera: one screen-sized picture (green frame with rounded windshield, rubber edge, wiper, grey dashboard, speedometer + gas gauge, green LCDs, vents, switches, key tag, fare slip, mirror arms), redrawn when the screen size or paint changes; a handle bar picture (chrome bar, grips, switch blocks, brass bell, hands, khaki sleeves) on a pivot that turns with steering; an orange speed needle (0-60 km/h); two rounded side mirrors that show the MIR render target, which is drawn every 3rd/4th frame from behind the CNG. Cockpit brightness follows the hemisphere light (darker at night). The top chase mirror is off in seat view. Fix: the player CNG's lights now stay on layer 0 when the CNG goes to layer 1; before, switching to the seat view dropped the headlight and rebuilt every shader (about 2 s freeze, it was there in the old version too). Known: in landscape the right mirror sits under the HUD panel.
- **Firebase is set (2026-12-20).** Database `https://cng-run-default-rtdb.firebaseio.com` (project cng-run, region us-central1) is in `cng-run/online.js` (online.js?v=2). The owner pasted `firebase-rules.json` and published it. Checked against the real database: stats, scores, rooms, races, race results and live count all read/write; whole-db read, a stats jump, junk live data, a too-big score and an unlimited scores read are all refused. Test data was removed. The first real visit (the laptop test) counted as 1. Goes live with the weekly push.
- **Hub renamed (2026-12-20):** the hub is now **SR GAME** (was Bornoayan Games): `index.html` title, og:title and logo, plus the CNG Run house ad in `cng-run/ads/ads.js` (ads.js?v=2). "Bornoayan Garments" inside CTG Rush is a map place, not the hub name, and was left as it is.
- **Dhar (debt) display (2026-12-20):** savings can go below 0 (for example a blast costs ৳500 with ৳300 saved). v9 section 27 adds `savTxt()` and `savRow()`: the day summary and garage show a red "🔴 Dhar (dena) ৳200" row with a note that it is paid back from the next day's income and nothing can be bought while in debt; the HUD shows "Dhar ৳200" in red. The money rules did not change: the next day's income pays it back on its own.
- **Update (2026-12-21), pushed 2026-12-21 after the owner pasted the new Firebase rules.** v9 sections 28-29, JS in scratchpad `osm/src/mp.js`.
  - **Name first:** PLAY asks "👤 Tomar naam ki?" when no name is saved (`askName`/`needName`); empty name is refused. The title shows the name with "✏ Naam bodlao". The name is saved on the phone (`cngrun.net`) and to `players/<LIVE.id>` = {n, k (days played), t} once a day and on every name change (also from the room/leaderboard name box, `takeName`). `stats.html` lists players (last 500, newest first, 🟢 if online now, days played).
  - **Multiplayer:** quick chat (💬 Kotha in the friends box, or key T): 10 fixed lines, sent as `q` with the room position PATCH, shown as a toast and a bubble over the sender's CNG for 4.5 s. Race prize 🥇 ৳300 · 🥈 ৳150 · 🥉 ৳75 when 2+ finish (`racePrize`, day summary row "Race prize", prize shown in the room results).
  - **Andolon:** 9 more places (Muradpur, Dewanhat, Agrabad, Bandar, New Market, Oxygen Road, Halishahar, Chawkbazar, Jamal Khan): 12 in all, 5-7 closed each day.
  - **Hunters vs cars:** `huntStep` now pushes police/chandabaj/crowd vehicles out of every other vehicle (3 circles along the hunter vs the other car's box). Test (3 chases each): old build 145 police + 76 chandabaj frames overlapping a car, new build 0.
  - `firebase-rules.json` changed: `rooms/$code/$pid/q` (chat) and a new `players` block. **Until the owner pastes the new rules, do not push**: a chat line would make the room position write fail.
- **Map: place picker and turned map (2026-12-21), pushed 2026-12-21.** v9 section 30, JS in scratchpad `osm/src/wp.js`.
  - **Pick a place:** on the big map, tap any spot (a tap = finger moves under 10 px and lifts within 0.45 s), or press 🔎 for a list of all areas and landmarks (69). The spot snaps to the nearest road (`whereAmI`), becomes `WP` {x,z,de,ds,n} and gets a 📍 pin with its name. `followRoute`/`navText` now use `trip||WP`, so the route line (green), the 3D arrow (green), the turn-by-turn text and the "📍 → place · m" pill all work for it. Within 28 m: "📍 Pouche gecho!". Tap the pin again or press ✖ to clear it. A passenger trip clears it, and a place cannot be picked during a trip.
  - **Turned map:** the map is taller than wide, so on a touch screen held sideways the big map turns 90° (`MROT`, north to the right) to fill the screen; held upright it stays north-up. 🧭 in the map buttons turns on "CNG direction up" (`MHEAD`): the big map follows the CNG and turns with it (drag is off in this mode, zoom still works).
  - Test: 390x844, 844x390 and 1280x720: no errors; tap → route → drove there and got "Pouche gecho" in 14.7 s; fps 59.
- 2026-12-22 (pushed): BRTC double-decker rebuilt (rounded body, destination sign, roof vents); roadside stalls (VT.stall, STZ zones near markets, static agents in the kerb lane, traffic queues or changes lane, hit = smash + mob); 9 special passengers (SPECIAL: Medical emergency, airport, station, stadium, port, court, beach couple, mezbani deg, wedding shopping) with fixed landmark destinations, timers, fragile/careful rules and a special bonus; garage: tank and body upgrades, CNG sajano (DECO: back sticker, LED underglow, jhalor, flags, chrome horn, chrome mirror) with a turning 3D preview. Built by v9 section 31 (sr.js).
- 2026-12-23 (pushed 2026-12-26): two fixes found while recording a reel: the passenger sat too high (head came out of the CNG roof), and the river was drawn over the far part of the Karnaphuli bridge road (v9 sections 32 and 33). Gameplay reel: videos/ampata/ (not in git).
- 2026-12-25 (pushed 2026-12-26): **3D look upgrade** (v9 sections 34, 35). Look: shader pieces patched into the normal Lambert materials (`gx(mat,kind)`: car, wall, road, pave, sea, ground, plain, leaf), so no extra drawing pass: sun-side haze, clouds, sky reflections on paint/glass/river, dirt and grain. Models: `cng-run/models.js` (1.3 MB, ~466 KB gzip) made by our own Blender scripts in `tools/blender/` (own work, no credit needed): sedan, SUV, micro, ambulance, pickup, police, bus, BRTC, truck, covered van, leguna, tomtom, people (man, lungi, woman, sit, ride; `-l` = light copies for LOW), plus baked soft shade (`a`) for the CNG, rickshaw and Kenney trucks. Rebuild: `blender --background --factory-startup --python cars.py -- <dir>` (also people.py, heavy.py; blob.py takes kcars.js), then `python -I pack.py <dir> cng-run/models.js`, and raise `models.js?v=`. If models.js is missing the older models are used. Walkers are 3 InstancedMeshes, legs swing in the shader. Test PC: LOW 60 fps, HIGH 58-59 fps, heap unchanged (~172 MB); one frame costs ~2 ms more on LOW and ~6 ms more on HIGH. Not tested on a real phone. Blender 5.3.1 portable is in `C:/Users/shuvo/Apps/`.
- 2026-12-25, second round (pushed 2026-12-26, v9 section 36): rounder car, bus and truck bodies (`shell()` in tools/blender/lib.py); buildings get depth from `faceDetail` (sunshades, pipes, AC, washing, parapet), four kinds of windows, open shops (`openShop`, material M_OP); fuller trees, pink flower bushes. These use their own small random `hs()`, so the city plan did not change. LOW gets fewer parts. `WALLN` skips box sides that touch a wall. Measured alone on the test PC against the live version: LOW 60.1 vs 60.1 fps, heap 176 vs 150 MB; HIGH 45 vs 48 fps, heap 220 vs 151 MB. Measure fps with nothing else running.
- 2026-12-25, third round (pushed 2026-12-26, v9 section 37): calmer natural colours, worn kerbs (`GX_K.kerb`), stained and broken footpath, oil and dust on the road, loose lower cables. Footpath life: parked motorbikes, tea stalls with customers, fruit carts, transformers, flower pots, torn posters on shutters; real leaf cards on bushes and trees, grass on the median. Models `p-*` come from tools/blender/props.py. All of it is ONE pool near the player: `propAdd(type,x,y,z,ry,s)` stores places in `PROPG`, `propTick` fills the instanced meshes in `PRM`. Placement uses `hs()`, so the city plan did not change; stalls, carts, bikes and transformers also call `addPost`, so they stop the CNG. Measured alone: LOW 60 fps, heap 182 MB; HIGH 52 vs 54 fps (live version), heap 225 vs 151 MB.
- 2026-12-26, fourth round (pushed 2026-12-26, v9 sections 38 to 42): memory cut by drawing repeated city parts as instances per map chunk, joining equal corners, and freeing sign canvases after upload (`inst.js`). Graphics: `hq.js` (HIGH only: road, footpath, kerb and wall relief lit by the sun, buildings reflected in car paint), warmer light and cooler shade in `gxGrade`, shadow box 68 m placed 26 m ahead of the CNG. New Blender faces, hair and shoulders, rounder car edges and wheels (`models.js?v=4`). Pedestrians use the light copy; in HIGH the nearest 8 of each kind within 22 m get the full model (`pedH`). Automatic sharpness (`autoRes`): a slow device draws fewer pixels, never under 82% in HIGH or 66% in LOW. Far detail: small instanced parts are cut beyond 105 m and 200 m (55 m and 115 m in LOW, `farTick`); vehicles beyond about 40 m (20 m in LOW) use a light copy the game makes itself by joining close points (`lowGeo`, `FARG`, linked in `poolMesh`); people behind the camera are not drawn.
- 2026-12-26, fifth round (pushed 2026-12-26, v9 section 43; sources prm43.js, plan43.js, play.js): **Driver level** (`save.xp`, `LEVELS`, 10 levels, +2% fare per level, 5 paints unlocked by level; old saves get XP from their trips). **Newspaper card** after a shift (`newsPick` headlines, `newsDraw` 1080x1350 canvas with a picture of the game, share or save). **Jolabaddho** on rain days (`FLOODS`: Muradpur, Chawkbazar, Agrabad, Halishahar, Bahaddarhat; `floodTick`: driving fast in deep water stops the engine, pay 30 taka for a push). **Broken road** (`HOLES`, ~940 potholes, warning signs), **dustbins and garbage heaps** (`HEAPS`), all drawn by the `propAdd` pool (types 16 to 21). **Two solo races** (`MODE`, v9 section 44): the title has three small cards (normal game, police jeep race, chandabaj bike race; pictures in `cng-run/cards/`), also in the garage. The rival is a hunter agent with its own route (`o.rv`, `rivalAim`), drives round traffic, and slows or speeds up a little to stay close. The owner asked to drop the ghost race. A race works on a copy: `store()` does nothing while MODE is set and `modeEnd` puts the saved game back; prize once per game day and mode. **Police vs CNG** in a room (`PVC`): sent through the race record with `b:'P:'+police id`, results through `rr`, so NO new Firebase rules. The runner's own phone decides if he is caught (police within 8 m for about 2 s, because positions arrive half a second late). Races now start on the road that leads towards the finish (`startEdge`).
- 2026-12-26 (same round): the police siren was painful: now a soft sine tone, lower, about a quarter as loud and every 1.8 s; whistle also softer. Title no longer cuts off its top on short screens.
- 2026-12-29 (pushed 2026-12-29, v9 section 45; sources art45.js, bus45.js, s45.py): owner's list. Fares never below 310 (`meterFare`, offers), about twice as many passengers (`stopN`), XP divisor raised to match. Damage 40% lower. Direction arrow 40% size. Paintings on flyover pillars, beams and underside: our own canvas drawings in one shared picture (`M_MU`, chunk key `mu`). University bus `v-uni` from tools/blender/unibus.py (vehicle type `iiuc`; name only, no copied crest), drives all over the city. `BSTOPS`: 10 main junctions; before 13:00 students wait and board, later the bus drops them (`busStops`, `busWant`). A day is now 06:00 to 24:00 in 10 minutes (`DAY_LEN` 600, `clockH`): sunrise, day, sunset, night, with moving sun, moon and stars (`SKYB`).
- 2026-12-29, second round (pushed 2026-12-29, v9 section 46; news46.js): paintings take real light (`GX_K.mural`, almost no own light, darker near deck and ground, cast and receive shadows); motorbikes, tea stalls and fruit carts stood 20 cm too low, now on the footpath (0.2); rickshaw-jam bells removed (they were the 'ting ting'); IIUC, local and BRTC buses rebuilt with `tools/blender/busparts.py` (framed windows, curtains, passengers, driver, wipers, hub wheels, arches); newspaper card is a colour front page written like a real report (`newsPick` gives kicker, headline, sub-headline, report).
- 2026-12-29, IMPORTANT bug: the version pushed 2026-12-26 (f57ed27) shows LOAD ERROR for every returning player with a saved name (`nameShow` used `lvTag` before its script part had run). Fixed in v9 section 46. Every test used an empty browser, so it was missed. ALWAYS also test with a saved name and an old save (`saved.mjs`) before a push.
- 2026-12-30 (pushed 2026-12-31, v9 section 47): dark patches slid along with the car (owner's video). Cause: three.js r149 does not send `cameraPosition` to Lambert materials, so every shader piece in `GX_K` thought the camera was at 0,0,0 and all dirt, oil and cracks moved with the view. Now our own uniform `gxCam`, set in `scene.onBeforeRender`. The same mistake had hidden most roadside trees (see-through test in `M_LF`); they show again. Sun shadows are calmer: `sunPlace` moves the sun in small steps and lays the shadow picture on fixed ground points. Road cracks are thinner.
- 2026-12-31 (pushed 2026-12-31, v9 section 48; rail_a.js, rail_b.js, rail_c.js, region.js): **bigger map**: A.K. Khan, City Gate, Bhatiari (lake, ship yard), Kumira, IIUC campus, Boro Dighir Par, Chattogram University (gate, halls, Shaheed Minar): 37 to 51 km. Roads are real OSM lines; outside the city they are shortened to about a third. **Railway**: real lines Chattogram-Kumira and the university shuttle line, two tracks, 5 stations, 8 level crossings with arms, lights and waiting traffic (`XOB`). Trains (`trainList`) follow the clock (`srvNow`), so friends see the same train; standing on the track means a blast. Models `v-loco`, `v-coach` from tools/blender/train.py. Map tools in tools/map/grow-2026-12-31/. New special passengers: IIUC student, CU student, picnic. `REG`/`regionTick`: far parts of the city are taken out of the scene (7600 to 1900 objects), which paid for the bigger map.

## 15. CTG Rush new look (2027-01-02, pushed 2027-01-02)
Owner asked: bring CTG Rush to the level of CNG Run, make every vehicle realistic and present-day, and make the game light.
- **Files:** `ctg-rush/models.js` (`window.KM`, packed Blender models), `models2.js` (detailed player CNG, loaded on computers only), `look3d.js` (global `LK`: shaders, models, people, trees, sky, memory work). Load order: three, models, look3d, render3d, street3d. If one is missing the page loads itself once more (`ctgrush_retry` in sessionStorage), then falls back to 2D.
- **Vehicles:** `tools/blender/modern.py` (sedan, SUV, micro, ambulance, pickup, police: one smooth skin from cross sections, wheel arches cut with the FLOAT boolean solver; EXACT silently cuts nothing here) and `army.py` (fire engine, motorbike, boat, tank, helicopter, jet, airliner). Run `blender -b -P modern.py -- <out> sedan,suv`. Models with `-l` are the light copies used beyond about 330-390 units. `LK.modelOf` picks the model; collision sizes (`VT`) did not change. Police vehicles are blue now.
- **Lighter:** ground picture 6928 to 5440 px (phones 3072) in 16 bit colour and its canvas is dropped after upload; `LK.pack` stores colours/normals in one byte; `LK.free` drops the normal-memory copy after upload (so never read `.array` of city geometry after start); repeated things share one shape (`chunkInst`); `LK.split` / `LK.cull`; sharpness steps 1 / 0.85 / 0.72 (`R3.rs`) before the quality level falls.
- **Measured on the owner's PC, old then new, one after the other, HIGH 1280x720:** load 10.4 s to 5.8 s, memory 180 to 48 MB, fps 50/46/47 to 52/50/50, triangles 1.02 M to 0.75 M. The map is the same (map/part/colr hashes equal).
- **Other fixes:** upright phone layout (buttons no longer cover the vehicle, health box on screen), camera stays under shop awnings on foot and looks over a wall right behind you, softer siren, model credits on the title, save and reload if the graphics card drops the page.
- **Not done:** no visitor count or leaderboard in CTG Rush (would need new Firebase rules); not tested on a real phone.
