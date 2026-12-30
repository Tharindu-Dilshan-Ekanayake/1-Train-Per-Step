# +1 Train Per Step: project rules

Every step gives Strength. Strength gives levels, a bigger and more muscular body, and pulls
heavier loads: run up the road through 25 stages with a load on a rope and a car behind you, step on a
WIN pad for Wins, spend them on upgrade pads, eggs and items, rebirth. Built to match the reference
video in `reference/` (local only, never committed). React Three Fiber + three.js client (`client/`),
Colyseus server (`server/`), shared game rules (`shared/`). No physics engine.

## The goal

**The game must look good and run without lag on low-end PCs and low-end phones.** Every
change is judged against that first. Priority: performance, then gameplay, then visuals.

Design for these devices, not for the development machine:

- **Phone:** budget Android, 2-3 GB RAM, weak GPU, 4G connection.
- **PC:** integrated graphics, 2-4 cores, 4 GB RAM, no graphics card.

Target 60 FPS on both, and never a steady drop below 45.

## Budgets

Limits are for the LOW preset with a **full room of 16 players** (levels 4 to 60, auras, a pet each and three of yours),
all in sight. "Now" was measured on 2026-12-30.

| Metric                               | LOW limit | LOW now                         | MEDIUM / HIGH limit | MEDIUM / HIGH now |
|--------------------------------------|-----------|---------------------------------|---------------------|-------------------|
| Draw calls                           | 80        | 38                              | 150                 | 40 / 68           |
| Triangles on screen                  | 100k      | 72k                             | 300k                | 75k / 136k        |
| Largest texture side                 | 512 px    | 512 px                          | 1024 px             | 1024 px           |
| Download before playable             | 5 MB      | 0.46 MB, SDK and avatars excluded | 10 MB             | same              |
| Time to playable (4G, 4x slower CPU) | 5 s       | 5-6.5 s alone in a room, 6.7-7.8 s with 15 others (SDK, room, avatars) | -                   | -                 |

- Time to playable is the tight one: put nothing more in front of it. The scene itself is up after 3.7-4.7 s; the rest is
  the SDK, the room and the avatars, waited for on purpose.
- A stage costs less than the lobby.
- On a weak GPU the cost is pixels, not triangles: a cheaper shader or less overdraw helps
  more than a simpler shape.
- If a feature breaks a limit, simplify or remove the feature. Don't raise the limit.
- When a change moves a "Now" number, update it here.

## Looking good on LOW

Build and approve every visual on LOW first, then add extras for MEDIUM and HIGH. LOW must
look finished, not like something is missing. Use the cheap techniques already here:

- **Surface detail:** the `STYLE` patterns in `client/src/game/materials.js` (round studs, checker,
  lawn, planks...). They are drawn in the shader and use no texture memory. Add a style
  before adding a texture. **Studs are round**, in the world and in the HUD (`--studs`).
- **Words in the world:** `client/src/game/text/`. Every sign shares one letter texture and
  two draw calls (flat and facing the camera). Never a canvas per sign.
- **People:** `client/src/game/body/`. A player's Boxity avatar is baked into one mesh and one texture
  (`avatar.js`); `bodyMaterial.js` moves the limbs in the shader. **The body grows with the level**:
  `shape.js` bends the avatar's own shape into muscles, half of it by level 20 and still going past 100 (`bulkOf`), into a V. Pets, loads and the chaser are
  boxes in shared instanced meshes (`models.js`, `kit.js`); only the closest get auras, ribbons and all pets.
- **Every stage has a theme** (`THEMES` in `world/themes.js`): ground, road, sky, haze and the props along it
  (`world/props.js`), put together in `world/stage.js` in pieces of about 70 m. `Road.jsx` builds the pieces
  near you when the browser is idle and throws the others away.
- **Merged meshes are made with the `Pen`** (`world/pen.js`): boxes, tubes and shapes in one mesh. `shade()` puts
  flat shadows under them in the same mesh: darker, opaque, no extra draw call (HIGH has real ones instead).
- **What turns or glows** is one instanced mesh for all of it: windmill sails (`Blades.jsx`, told where by
  `Pen.axle`), the rings round treadmills (`MillGlow.jsx`) and round strong auras (`body/rings.js`).
- **Colour and mood:** `sceneStyle.js` and the themes, plus fog and sky (`Haze.jsx` runs from one stage's to the next).
- **Shadows:** blob shadows. Realtime shadows are HIGH only.
- No bloom or other post-processing on LOW. Keep see-through areas small: large overlapping
  ones are what weak GPUs handle worst.

## Rendering rules

- **Everyone starts on LOW**, on strong PCs too; MEDIUM and HIGH are picked in Settings.
- **Presets decide.** Every visual feature reads its settings from
  `client/src/store/quality.js`: `useQuality` in React, `getQuality()` in frame loops. Add a
  field to all three presets instead of checking for a device inside a component.
- **No separate meshes for repeated objects.** Static boxes go in a `BlockSet` (`blocks.js`), other static
  shapes in a `Pen`, moving copies in one `InstancedMesh`.
- **No two surfaces in one plane, or they flicker.** Flat decoration stands at least `PROUD`
  (0.04) off what it's on, boxes never share a face, and coloured floors
  are cut to fit each other with `pave()` (`world/paving.js`) instead of being stacked.
- **Labels over pads and treadmills stay small and fade early** (`buildSigns` in `lobby.js`), or they pile up.
- **Draw order:** people first, then the world, the ground, and the sky last, so nothing
  hidden is shaded.
- **Share materials** through `sharedMaterials()`. A new shader must be compiled before it is
  first drawn (`ShaderWarmup.jsx`, or `compileAsync` then `linkPrograms`), or it causes a
  visible freeze on weak GPUs.
- **Nothing allocated per frame.** No `new Vector3/Color/Matrix4...`, `.clone()`, `.map()`,
  `.filter()` or object spread inside `useFrame`. Use module-level scratch objects (`_m`,
  `_q`, `_p`, as the existing files do).
- **No React or store updates inside `useFrame`.** Per-frame state lives in
  `game/runtime.js`. The 10 Hz loop in `game/ticker.js` copies slow-changing state to the
  store, and only when it changed.
- **Fixed pools** for particles and popups. Reuse the oldest when full.
- **LOW gets no particles.**
- **Dispose** geometries, materials and textures on unmount. A change of graphics level
  rebuilds the whole 3D view.

## Loading and weak networks

- **The loading screen stays until you stand in a room and you and the 4 nearest others have your avatars on**
  (`arrived` in the store, `entered` in `App.jsx`, `body/turns.js`), for 4 s at most (`AVATARS_MS`). Nobody sees
  "Connecting…" in the lobby. The networking code is fetched meanwhile; the panels only after it.
- **The other avatars come on in the game**, nearest first, 3 downloads at a time, and put together one step a frame
  (`assembleSteps` in `avatar.js`): a new step there must stay under about 5 ms on a fast laptop.
- The lobby loads first. The road (`world/Road.jsx`) and every panel stay in their own
  chunks; the networking code loads next to the game, not in front of it.
- Work not needed for the first frame waits until the game is playable, then runs in
  `requestIdleCallback`.
- **Every `lazy()` component and every remote asset needs an `ErrorBoundary` or a fallback.**
  `Suspense` does not catch a failed download, and one uncaught failure removes the whole
  game from the screen.
- State the bundle size of any new dependency before adding it. Prefer writing 50 lines to
  adding a library.
- Models: GLB, compressed, at most 1 MB. Images: WebP, within the texture limit.

## HUD and controls

- Every feature works by touch and by keyboard/mouse from the first version.
- **Touchscreen laptops use fingers, mouse and keys in one game.** `useTouch` goes by the last one used.
  The joystick takes fingers only (`TouchControls.jsx`); the mouse turns the camera anywhere.
- Check the HUD at 844x390 and **724x319** (phone landscape, without and with the browser's bars), 390x844 (phone portrait) and 1366x768 (small
  laptop): no overlaps, no cut-off text.
- Animate only `transform` and `opacity`. No `backdrop-filter`, and no animated `filter`,
  `box-shadow` or layout properties.
- **No gradients on boxes, no conic gradients, no masks.** The browser builds a GPU shader
  the first time each kind shows up, and the game freezes for 200-500 ms meanwhile. Use
  `brick(COLORS.x)` from `ui/hud/style.js`, and flat SVG shapes for light. Cards slide in;
  they never scale in. Gradient lettering (`StrokeText`) is fine.
- Values that change every frame are written through refs, not React state.

## Game rules and network

- `shared/` runs on both sides: `balance.js` (every number), `logic.js`, `session.js` (one
  player's game), `world.js` (where everything stands, the stages), `mover.js` (walking), `run.js` (a run:
  the load, stamina, the chaser, items), `emotes.js`, `knobs.js`.
- **Everything is sold for Wins.** No coins, no Bloxity Gems, though the video has Robux there. Prices are in
  `balance.js` (`PRODUCTS`, `UPGRADES`, `EGGS`, `ITEMS`). The client sends `buy({ sku })`.
- **The guide runs once** (`TUTORIAL`): train, cross the line, reach a WIN pad, open the free egg, step on an
  upgrade pad. No "skip" buttons. The HUD's offers wait until it's over.
- **Stages get longer** (`LONG` in `world.js`): 80 m to 240 m over the first seven, timed from the video, then 4 m
  more each. Over the road between a stage's WIN pads stands the Strength the next one takes, green once you have it, red if not.
- **Every run starts at the start line**, and a WIN pad sends you home. Too little Strength for a stage's load
  makes you slow, and the chaser gets you.
- **The chaser drives straight at you, on the road or off it** (`drive` in `run.js`; `chaser` is where its front bumper
  is), and once it has you it hits you: `ram` brings it the last bit, `Player.jsx` throws you, the "Second Chance"
  button comes 0.65 s later so the hit is seen.
- **The boost** (Shift, or the button on a phone) is what stamina is for, as in the video: `SPRINT` faster while it's held,
  gone sooner under a heavy load, back when you let go. The hold goes along with the position (`s`); the server runs the same sums.
- **Second Chance** costs Wins and is there once a run.
- **Free things** (chest, gifts, wheel) pay in runs of your best stage and in your own steps (`giftOf`), so
  they stay worth it.
- **Mini games** (`ui/minigames/`) are for while you train: they give nothing.
- **Sound is made in code, no files** (`client/src/audio/`). Your feet are a soft brush with a small wooden
  knock in it, wandering over five notes of the music's key, lighter when you run (`steps.js`): whatever is heard
  often stays well under the music, with nothing low and nothing strictly in time (that's a drum).
- **Emotes** (keys G and 1-8): a pose in `body/poses.js`, a sound in `sfx.js`, a face in `icons.js`. The id goes
  along with the position (`e`), and the server passes on only ids it knows.
- The server decides everything; the client only sends intents (`net/actions.js`). The server checks each
  position against how fast you can be and runs the same `run.js`.
- 16 players a room: `MAX_CLIENTS` in `GameRoom.js` and `ROOM_SIZE` in `deploy.yml`.
- **Saves are version 3** (`runners` in Mongo, `data/train.db`, `tps.save.v1`): the centipede game's are left alone.
- **Boxity events** change the game through the knobs in `shared/knobs.js`, and nothing else does. Every
  Win or Strength earned in play goes through `earned()`; things bought never do. Keys are permanent (that's why
  stamina's is `gripBoost` and the wheel's `bubbleRush`), every value in a range must work, and Boxity draws all
  event news: build none here.
- **Boxity draws banner ads round four popups only**: Shop, Rebirth, Teleport and Pets (`AD_PANELS` in
  `bloxity/integration.js`). Never while a mini game is open, never round Items or in play. A popup leaves room at
  both sides and the bottom for them (`.pp-panel-room` in `index.css`), and new popups go through `Panel.jsx`; its
  `foot` keeps the main button in sight on a phone. The game draws no ads of its own; the shop also has two
  rewarded videos.
- A token Boxity refuses makes a guest, never the account the client names (`bloxityApi.js`).
- Position updates stay at 10 Hz with interpolation. Never send from `useFrame`.
- After changing `balance.js`, run `node scripts/balance-sim.mjs` to see the pacing. Aim: the end after about 12 hours.

## Before calling a change done

1. In `client/`: `npm run lint` and `npm run build`. Report chunk sizes that grew.
   In `server/`, if `shared/` or `server/` changed: `npm test`.
2. `npm run preview`, then open `/?debug&offline`. Set the level with
   `__pp.useQuality.getState().setLevel('LOW')` and read `__ppPerf`: `maxCalls`,
   `maxTriangles`, `fps`, `textures`. The offline save is `tps.save.v1` in localStorage.
3. Measure the lobby and a stage with a full room: `__pp.upsertRemotePlayer(id, state)` adds
   pretend players, fifteen of them.
4. In Chrome DevTools, repeat with CPU 4x slowdown and Fast 4G for load time and stutter. Use
   a fresh browser profile: shaders are cached, so a freeze shows only the first time.
5. Look at it on LOW, with a screenshot.
6. Report the budget table with real numbers. FPS from a fast PC says nothing about a
   low-end device: say which device it came from, and say so if no low-end device was tried.

## Known gaps

Remove each line once it is fixed.

- No low-end phone or PC has been tried yet; every number above comes from a fast laptop.
- `docs/` and `promo/` are from older games built on this template.
- The treadmill, upgrade and stage numbers past Stage 10 are guesses: the video stops before them.
