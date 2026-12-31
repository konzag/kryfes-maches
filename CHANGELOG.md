# Changelog

## [Unreleased]

- KRYFES-OPEN-BAKE (games-hub Lighthouse phone budget, unchanged): while the page opens (`opening()`: title screen,
  first 3 s) no animation frame bakes a sprite (`Paint.budget` 0); the houses are baked in idle slots only (`bakeIdle`).
  A Playwright run with the CPU 4x slower showed the four title frames over 50 ms in the first 3 s each baking one
  house inside the frame (9-36 ms on top of its drawing). `bakeSlot()` replaces the bare `requestIdleCallback` calls:
  where the browser has none (Safari) a timer with an 8 ms deadline bakes them (before, only frames did there). After
  the 3 s and in every other mode the budget is `Paint.max` as before. The look, the game and the save are unchanged.
  Test: `tests/opening-bake.spec.ts` (no bake inside a frame while the page opens; without `requestIdleCallback` the
  houses near the view are ready within the 3 s; the budget comes back after).
- test(frametime): the frame-time gate measures 30 s per variant in 12 segments (was 10 s in 4), still interleaved
  ABBA in the same run. With 90-180 frames the p95 rested on 5-9 values: 4 of 15 CI runs on PRs that did not touch
  the page went red (2 on p95, 2 on the frame count). Locally, unchanged page: 10 s 1 of 5 red, 30 s 5 of 5 green
  (frame ratio 0.87-0.96). The limits (`maxGrowth` 0.10, `minFrameRatio` 0.8, `p95MaxMs` 20), the asserts and the
  timeouts are unchanged; the test takes about 155 s locally instead of 55 s (Chat 1 2026-12-31 20:00).
- ci(semgrep): pin `p/default` bd8d20d6 (upstream pack changed 29/12). `.semgrep/rules.lock`: 1106fd1b… → bd8d20d6…,
  the same value as the other game repos (Chat 1 2026-12-31 18:20). Semgrep SAST failed at `rules.py verify` on every
  PR since the upstream change. Signed commit; the bot's unsigned branch commit does not enter.
- KRYFES-PERF-2 (same Lighthouse budget, unchanged): for the first 3 s after the page starts, the title screen draws
  every second animation frame (30 per second; `opening()` in `frame`). Every frame is a main-thread task that
  Lighthouse counts as blocking time; the town behind the title drifts slowly, so the look is the same. Later frames,
  every other mode and the graphics-tier frame-time watch (not fed during the opening) are unchanged. Local Lighthouse
  13.6 through the real hub app, 3 runs: tablet 60-63 -> 73-86, phone 96-98 -> 98-100. Test: `tests/opening.spec.ts`.
- KRYFES-PERF (games-hub Lighthouse phone budget, /kryfes-maches/ >= 90: 90/90 on a quiet runner, 76-87 on a loaded
  one; budget unchanged): less main-thread work per title frame while the page opens. (1) Behind the title the main
  canvas is drawn at the scale the town's sprites are baked at (`CS`, `canvasScale()`: `Paint.R` over the title
  camera's zoom, never above DPR; about 1.45 instead of 2 on a phone), not finer: the sprites look the same, a title
  frame costs about 40% less software drawing and copying; the city, the house and the ending keep the full DPR
  (`setMode` switches it). A resize to the same size keeps the canvas's backing store. (2) Behind the title the meadow
  (colour + marks) is painted once into an opaque picture of the view plus a margin and copied 1:1 each frame
  (`grassTitle`; the city keeps `grassMarks` drawn directly). (3) The houses near the view are also baked between
  frames (`bakeIdle`, `bakeNext`, `bakeBuilding`, idle callbacks), nearest first, so opening frames seldom carry a bake;
  the frame's own bake budget is unchanged. Gameplay, the look of the city, texts and tests unchanged.

- COPYRIGHT (owner standing rule: the BugBusterOPS copyright in every app and game): the title screen has a
  `#copyright` line under the keys, Greek or English with the EN / ΕΛ button (I18N key `copyright`). lang.spec +1
  (x2 projects), README «Τι άλλαξε». Test-count floor 383 -> 385.

- KM-TOUCH-CLICK (issue #62, acceptance KM-12, nightly 01/12 red): a finger on 👆 «Μπες» at the house door entered the
  house, then the click Chrome sends after the same tap landed on «🚪 Βγες στην πόλη» and took the hero straight back.
  The touch pads still act on `pointerdown`; each pad now also cancels its own `touchend`, which stops that follow-up
  click. `tests/touch-click.spec.ts` (tablet; red before: `{mode: 'city', outClicks: 1}`), README KM-12 and «Τι
  άλλαξε». Test-count floor 381 -> 383.

- PERF-TIER-B (games-hub Lighthouse phone budget, /kryfes-maches/ >= 90: 79 with 77df72f, 89 with 23c6251): the tier Β
  materials (775c4e7, ce0ffc4) were made in the first frame and drawn from the first frames of the title, which about
  doubled the software drawing of every title frame while the page loads (total blocking time ~200 -> ~600-1500 ms).
  The tiles are now made `CONFIG.gfxDelayMs` (3 s) after the load event, one per idle slot (`matSoon`, `matBuild`,
  `MAT_PX`), or at once when the player presses «🎨 Γραφικά»; surfaces keep their plain colour until `Mat.ready`.
  «Αυτόματα» measures tier Β only while it is on the screen (`watchTier` waits for `Mat.ready`); the fall-back, the
  choices and the stored key are unchanged. `__kmDebug().graphics.ready`; tier.spec +1 (x2 projects); graphics.spec and
  the pixel check of tier.spec wait for the materials; frametime.spec runs with `gfxDelayMs: 0` (gates unchanged).
  README KM-73. Test-count floor 375 -> 381.
- «🎨 Γραφικά: Αυτόματα / Κανονικά / Πλούσια» with an automatic fall-back of tier Β (owner decision 16/11 §2, option b):
  `#bGfx` in the settings row of the title and pause screens (EL + EN, same wording as magic-islands). «Αυτόματα» (the
  default) = tier Β until the median frame gap stays over `CONFIG.gfxSlowMs` (20 ms) for `gfxSlowSec` (3 s) on the
  title screen or while playing (not paused or hidden), then tier Α, remembered per device in `kryfes-maches.gfx.v1`
  (JSON `{pick, slow}`, try/catch); «Κανονικά» = tier Α, «Πλούσια» = tier Β, never overruled. Pure decision functions
  (`tierTrack`, `tierSlow`, `tierOf`, `tierPick`) between `tier:pure` markers, with node unit tests
  (`tests/unit/gfx-tier.unit.mjs`, CI step `npm run test:unit`; K9 `unit-tests` present, allowlist entry removed). New
  `tests/tier.spec.ts` (test hook `fakeFrameMs`); the frame-time gate now runs the candidate as a new device and asserts
  the fall-back when its median frame gap is over the limit. README KM-72.
- EL + EN shell (owner 02/11, Block 7): `I18N` (`el` / `en`), `tr()`, `applyLang()`; «EN» / «ΕΛ» button (`#bLang`) in the
  settings row of the title and pause screens; the menus (title, slots, create, intro heading, pause, lost, end
  buttons), theme / «Λιγότερα εφέ» labels, the shell and touch-pad aria-labels, the wardrobe bar and the rotate message
  follow it, and `<html lang>`. Story texts stay Greek. Key `games.lang` (shared with the hub; only 'en' counts,
  try/catch), never in the save. New `tests/lang.spec.ts`; README KM-70; K9 `el-en-strings` present, allowlist entry removed.
- GAMES-GRAPHICS tier Β, code-made materials (L1-26 step 3): 128x128 tileable tiles (value noise that wraps) for
  asphalt, paving stones, sand and grass, made once at the first ground draw (`matTiles`, `GFX.texMs`; ~35-40 ms at
  CPU 4x, budget 300). Roads, parking, promenade, plaza, park, the beaches (rings only) and the island's lawn are
  filled once with a pattern of their material over their own colour (`matFill`), instead of the flat colour. The
  open meadow and open water keep their look: a full-screen pattern cost too much frame time in software drawing.
  graphics.spec +2 (x2 projects), frametime.spec +1 (materials budget, @frametime); README KM-71.

- GAMES-GRAPHICS tier Α, light and shadow (L1-26 step 2): the lake takes the key light (sun / sunset / moon glow on
  the far top-left water, the near bottom-right water in the shade, the island's soft shadow on the water along the
  light, the island lit from the top left); the fountain and the boats get `castShadow` like the houses. Gradients
  made again only when the mood changes (`Lit`). `GFX` flags; test config `gfx` ('base' / 'a') only to compare.
  New `tests/graphics.spec.ts` (3), `__kmDebug().graphics`; README KM-69. Save key and format unchanged.

- GAMES-GRAPHICS step 1 (L1-26, «before»): `tests/frametime.spec.ts` (@frametime, tablet project, CPU 4x slower via
  CDP, 10 s in the city per variant, ABBA-interleaved): candidate p95 <= reference p95 + 10 %, and <= 20 ms where the
  reference meets it; thresholds and the «before» numbers in `tests/frametime.json`. CI runs it alone in its own step.
  Reference = test config `gfx: 'base'` (the look before GAMES-GRAPHICS; no effect until tier Α). The game does not
  change. Test-count floor 341 -> 342.

- NIGHT-2 (2026-11-10): CodeQL (`.github/workflows/codeql.yml`: javascript-typescript, which reads the inline
  script of index.html, and actions; buildless, security-extended, GitHub-hosted, actions pinned by SHA) next to
  Semgrep + Gitleaks; `tests/codeql-workflow.spec.ts` keeps it that way. README row KM-68 for the page head and noindex.
  The game does not change.

### Fixed
- HUD bar labels «100/100» and «★ Space!» / «★ ΣΟΥΠΕΡ!» were smudged (owner 2026-11-08): dark text inside the dark
  ≥3 px outline. `hudStroke(fill, size)` picks an outline that contrasts with the fill (light fill: dark ink,
  `max(2, size/5)`; dark fill: thin light rim, `max(1, size/10)`); `TextCache` keys include it. The two bar labels
  are 12 px (`HUD_BAR_TEXT`, was 11). New `tests/hud-text.spec.ts`; README KM-67.

### Added
- GAME-STANDARD v1.3 §5a (L1-34): every slot gets the `hub` object (`schema`, `completed`, `completedAt`,
  `milestones` = `bosses-1`..`bosses-5`), rebuilt at every save from `finished` and `bosses`, for the games-hub badge
  «Ολοκλήρωσες». Old slots get it at the next save (already finished: completed on the upgrade day); a malformed object
  is cleaned; `completedAt` never changes. Key and SCHEMA 1 unchanged. New `tests/hub-progress.spec.ts`; README
  «Αποθήκευση» + «Badges», KM-66.
- GAMES-GFX storybook look (art direction v1, owner «ναι» 2026-10-27), KM-62..KM-64:
  - `PALETTE` (day / sunset / night tokens: key, shade, rim, ink, shadow length, vignette, grain, leaves); the mood
    follows the game clock (`moodOf()` from `Sky`).
  - `paintHero` / `paintBuilding`: people and houses are baked once into offscreen sprites (`finish()`: key/shade
    overlay, rim light, varied ink outline; houses also get paper grain, glass highlights and their soft cast shadow)
    and copied every frame. People: frames per look (`lookKey`), facing, walk step, breath, attack step, expression and
    pose; bob, squash, fall, blink, aura and shadow stay live. The player's old look is dropped when the wardrobe
    changes it; the player's frame set (112: the city's «happy» and the fight's «grit» face) is pre-baked in spare
    frames. At most one bake per frame, and only every third frame while frames run over 20 ms; meanwhile the
    nearest painted frame, else the live vector drawing. Sprites are baked at up to 2 px per world unit (at 3 a
    tablet held ~70 MB of sprites after a minute; now ~37 MB). Houses and tree crowns are repainted per mood; people keep the day finish under the hour's tint.
  - Soft cast shadows along the key light (`castShadow`), sparkle sprites with additive glow (`sparkSprite`), a
    foreground leaf layer at 1.7x the camera (`foreLayer`, explore only), a night vignette carried by the hour's tint
    fill (`vignetteFill`, only while frames stay under ~17.5 ms on average).
  - «Λιγότερα εφέ» keeps the plain vector drawing (no sprites, leaves or vignette).
  - Debug state `__kmDebug().paint` (test hook only). Tests: `tests/gfx.spec.ts` «storybook paint …» and ««Λιγότερα
    εφέ»: the plain vector art …», the big-hits test checks the sparkle sprites, `tests/dressup.spec.ts` «wardrobe →
    town: the hero's sprite cache is keyed per look …» (all red on staging 1e264b4). `tests/perf.spec.ts`: optional
    `PERF_WARM`. Gameplay, controls, world, save key `game.kryfes-maches.v1`, `SCHEMA` 1 and the hub contract unchanged.
    Test-count floor 271 -> 286.

### Fixed
- KM-BOAT (owner bug 27/10): after «Βάρκα για την πόλη» the hero could not walk. `boat()` set the hero on
  `DOCK.main`, which `blocked()` counts as lake (the lake ellipse widened by the hero's 12 px), so every step was
  refused until pause → home → town. The boat now lands on `boatLanding(to)`: the dock itself if the hero can
  stand there, else the nearest such point (rings of 4 px). Tests: new `tests/boat.spec.ts` (town → Νησάκι → town
  by keys and by finger, from a save, every landing walkable), red on staging 76235f3. README KM-65.
- Port of the games-template fixes (games-template d1aa5fc, T5 + T3), GAME-STANDARD §5 / §3a:
  - T5: a 401 from `/api/save` (PUT in `Server.push`, GET in `Server.pull`) sets `Server.state = 'locked'`, so the
    slot screen asks for the family PIN again and shows the device slots; `syncPending` stops after it. The unsent
    slot stays in `dirty` and is sent after the PIN; the device save is untouched. Before, the 401 was ignored and
    the profile list stayed. Tests: `tests/save.spec.ts` «level B: a 401 from /api/save (PUT of the queued save |
    GET of a slot) …» (fake hub knob `saveStatus`), red before, green now.
  - T3: portrait on a touch device: the rotate hint covers the screen only while playing (no menu open); on the
    menus `#rotate.strip` is a bottom strip with `pointer-events: none` (`checkRotate()` now also runs from
    `showScreen` / `hideScreen`, and only auto-pauses when no menu is open). Tests: `tests/layout.spec.ts` §3a
    portrait touch 820x1180 / 360x740 (red before), plus a guard that the full cover stays while playing.
  - `#screen` uses `align-items: safe center` and every menu opens scrolled to its top: a card taller than the
    window (slots at 780x360 or 360x740) was cut off above the window. Test: `tests/layout.spec.ts` «a slot screen
    taller than the window starts at its heading and scrolls» (red before).
  - Review fix: `hideScreen()` calls `checkRotate(true)` (look only, no auto-pause), so «🏡 Πήγαινε σπίτι» from the
    pause menu (or «Πάμε σπίτι» after a lost fight) in portrait no longer leaves a pause card over the house. Test:
    `tests/layout.spec.ts` «portrait touch: «🏡 Πήγαινε σπίτι» from the pause menu lands in the house …» (red before).
  - T2 checked, no change: `tests/layout.spec.ts` «360x740: the shell buttons fit …» passes as is.
  - Save key `game.kryfes-maches.v1`, `SCHEMA` 1 and the save format unchanged. Test-count floor 247 -> 265.
- KM-14 (PR #22): the ● marks on the wardrobe chips and the «ΝΕΟ» cards go away again after the next trip to the city.
  The G1-GFX change (#18) put its portrait-cache reset in front of `goCity()`'s first line, so the trailing comment
  swallowed `S.seenUnlock = battlesWon(S); saveGame(false);`. Restored on its own line; graphics, save keys and save
  format unchanged. New test `tests/flow.spec.ts` «new marks in the wardrobe go away after the next trip to the city
  (KM-14)» (red on 6b5f923, green now).
- KRYFES-MACHES-T1/T2 (PR #22): a save `Store.read()` cannot use (unparsable JSON, or `v` other than `SCHEMA`, e.g. a
  newer build's `v: 2`) is copied once to `game.kryfes-maches.v1.bak` (`.bak.<time>` if that key holds another one)
  before the next `Store.write()` replaces it. If that copy cannot be written, `write()` keeps to memory and leaves the
  save alone. Key `game.kryfes-maches.v1`, `SCHEMA` 1 and the v1 format unchanged. The two `test.fail` markers in
  `tests/save.spec.ts` are gone (both tests pass); new test for the failed-backup case. Test-count floor 245 -> 247.

### Changed
- **CI on every PR** (owner decision D21, rulesets with required checks): `.github/workflows/ci.yml` now runs on
  `pull_request` into staging/main, on `push` to staging/main only (a PR branch commit runs CI once, not twice) and
  on `workflow_dispatch`. Before, CI ran on push only, so a PR whose branch moved through GITHUB_TOKEN showed no
  checks. Job ids / check names stay `test` and `gitleaks`.
  - Tests: new `tests/ci-workflow.spec.ts` (file check, desktop project): triggers and branches, no paths filter,
    workflow name `CI`, required jobs present, unconditioned and keeping their check names, no `${{ }}` inside a
    `run:` script. Red on the old ci.yml. Test-count floor 265 → 271.
- G1-GFX-2026-10-22 (PR #18): a clearly better look with the same gameplay, controls, difficulty, texts, save keys and save
  format.
  - **Ink and shadows:** clean ink outlines (buildings, roofs, trees, boats, cars, docks, hero and NPC bodies) and
    contact shadows.
  - **Ground:**
    - a meadow of tufts and flowers, stamped from pre-rendered sprites on a hashed 32-unit grid;
    - curbs on the roads, plank docks, foam on the lake shore and a deeper middle of the lake.
  - **Static ground:** every part is drawn only where the view is (culling). A tile cache was measured and dropped:
    drawing a new tile while walking cost more than copying tiles saved.
  - **Tree crowns** are sprites per radius and green.
  - **Ambient life** (`CONFIG.ambientMax` = 60, one pool, delta time):
    - drifting cloud shadows;
    - a high layer of clouds and birds with 1.35x parallax (never over a fight);
    - leaves and lake glints by day;
    - fireflies by night.
  - **Characters:**
    - squash and stretch on steps and an idle breath for the hero and NPCs;
    - monsters bounce with a squash, blink, have rosy cheeks and softer brows.
  - **No more `ctx.filter` or per-frame `shadowBlur` in fights:**
    - the hit flash is a white additive glow and the frost a pale-blue shell;
    - eye, bag-light and projectile glows use the glow sprites;
    - fights run at about 48 fps instead of 29-33 on the same machine (see the PR for all the numbers).
  - **HUD and dialogs:**
    - outlined icons (heart, pies, star, ability icons as sprites, outlined touch pads);
    - toasts become speech bubbles with the hero's portrait;
    - the boss intro becomes a ribbon with the monster's portrait;
    - an «E» key cap in the prompt;
    - HUD labels and the portrait are cached sprites;
    - narrow windows (< 480 px) start the HUD under the shell buttons.
  - **Screens:**
    - an animated title logo (letters pop in, a slow wave, a neon underline, sparkles);
    - card pop and house veil transitions with no opacity on the card, so text contrast holds from the first frame;
    - a short canvas fade into the town and the ending;
    - the ending gets layered clouds and hills;
    - a mirror glint sweeps in the wardrobe.
  - **Reduced motion and «Λιγότερα εφέ»:** no particles, no high layer, no drift, a static logo and no shake.
    «Λιγότερα εφέ» (also the automatic switch on slow devices) also drops the ink outlines (`INK` becomes
    see-through, so the browser skips those strokes) and the meadow marks.
  - **Night tint:** the hour's tint is a plain see-through fill computed from the old multiply colour (exact on
    white, within a few percent elsewhere) instead of a `'multiply'` fill, which re-reads the whole screen.
  - `calm()` caches the reduced-motion media query (updated on its change event).
  - **Tests and tools:**
    - new `tests/look.spec.ts`: every screen at 4 sizes x light/dark with 0 console errors and axe 0 serious, the new
      layers, reduced motion and low effects, no `ctx.filter`, and the old save fixture. The feature tests fail on
      the old code.
    - `tests/perf.spec.ts` (PERF=1) and `tests/evidence.spec.ts` (EVIDENCE=dir) for before/after numbers and
      screenshots;
    - README KM-51 to KM-58, before/after images in `docs/screens/gfx/`.

### Security
- KM-SECRET-02: the whole intro line of boss 5's fight (every word of it, not only the name) is no longer
  in the page source: `index.html` keeps it as two more code-point constants (`SECRET_C`, `SECRET_D`) that
  `secretWords()` decodes with the name when that fight starts; the banner text is unchanged (same SHA-256).
  `tests/secret-scan.mjs` also fails on any two consecutive words of that line in any covered spelling (it holds
  only SHA-256 of the folded word pairs and of the folded line); `tests/secret.spec.ts` checks the repo, the served
  responses and the DOM before the fight for fragments. README KM-50. Save keys and format unchanged.
- KM-SECRET-01: boss 5's name is no longer in the page source (the repo is public and the kids must not read it
  before the fight). `index.html` keeps it only as two code-point constants (`SECRET_A`, `SECRET_B`) that
  `secretWords()` decodes when that fight starts; the texts shown in the fight are unchanged. New
  `tests/secret-scan.mjs` (folds every line of every repo file: escapes decoded, case, tonos, final sigma, Greek to
  Latin; compares a SHA-256, never the name) as a CI step and in `tests/secret.spec.ts` (repo scan, spellings,
  served responses and DOM before the fight, decoded texts by SHA-256, fixture save). README KM-49. Save keys
  `game.kryfes-maches.v1`, `game.kryfes-maches.settings.v1`, save format and server save paths are unchanged.
  The old history still holds the name until the separate history scrub.

### Added
- GAMES-KM-GFX-01 (OPEN-28, PR #10): neon-80s seaside look chosen with the family. Pastel city, palm trees along the
  lake, street lamps, a fountain in the square, Greek neon shop signs (no brands). A day/night cycle by itself
  (`CONFIG.dayLengthSec` = 300, sky keyframes from the approved style preview): a multiply light tint per hour,
  then a lit pass with windows, lamps, sign letters switching on one by one, the six places of the kids' list
  (each with its own colour and shape cue), lake reflections, a small light around the hero and a lit fight arena.
  Glow = pre-rendered 64x64 radial sprites with additive blending; neon lettering pre-rendered per scale; no
  per-frame `shadowBlur` in the new code (arena ring and beam telegraph moved off it too).
- Comic words «ΜΠΑΜ!», «ΖΑΠ!», «ΚΡΑΚ!» on big hits and «ΠΟΥΦ!» when an enemy turns into sparks; 1-3 px shake on
  big hits, never with `prefers-reduced-motion` or «Λιγότερα εφέ».
- Light + dark shell (GAME-STANDARD v1.2 §3a): CSS tokens for both, `prefers-color-scheme` with a remembered
  toggle («🌗 Θέμα») and «✨ Λιγότερα εφέ» (fewer particles, no glow sprites or halos, no shake; switches on by
  itself once after 3 s of frames over 25 ms) on the title and pause screens, stored in the new key
  `game.kryfes-maches.settings.v1`. Particle cap 260 (80 with fewer effects). Translucent plates behind HUD text.
- `tests/gfx.spec.ts` (16 runs over 4 sizes, test hook `window.__KM_TEST__`, debug state `window.__kmDebug()`),
  `tests/fixtures/save-v1.json` (a save written by the previous version), `tests/shots.spec.ts` (README images,
  only with `SHOTS=1`), `docs/screens/*.jpg`.

### Changed
- Save keys, save format, progression, combat rules, controls and the touch layout are unchanged. The clock tower
  shows the game hour. `button.danger` darker (white text now passes AA).
- README pass 02 (GAME-STANDARD v1.2 §2a): the README is also the owner's manual-test guide. New sections
  «Οθόνες και ροή» (title, «Ποιος παίζει;», hero, story, the mirror / dress-up screen, city, battle, defeat, pause,
  ending, rotate hint, unlocks), a rewritten «Αποθήκευση» (it still described device-only saves: since WP-K2 the
  family PIN, hub profile, 3 slots per profile, «Μόνο σε αυτή τη συσκευή» and the silent device fallback),
  «Λίστα χειροκίνητων δοκιμών» KM-01..KM-39 (sizes from `tests/dressup.spec.ts`, TEST profile only),
  «Τι άλλαξε», «Γνωστοί περιορισμοί», «Ασφαλής δοκιμή», «Αναφορά προβλήματος». The story no longer reveals the
  secret monster. Issue forms `bug.yml` / `update.yml`, PR template checkbox, `tests/readme.spec.ts` (sections,
  KM ids, issue forms, no hostnames). `GAME-STANDARD.md` synced to v1.2. No game code change; save key and
  save format unchanged.

## [2026-10-19] FIX-2 (PR #6, release PR #7)

### Fixed
- Dress-up / mirror screen on phones (FIX-2).
  - Category tabs and sub-category chips are single scrollable rows with scroll-snap, an edge fade and ‹ › buttons
    while more is hidden. The selected tab/chip stays in view.
  - Options are cards of ≥ 72 px with a preview, a short name, «ΝΕΟ» and 🔒 (locked = greyed preview).
    The selected card is marked (`aria-pressed`).
  - Short screens (≤ 500 px high, e.g. a 780×360 phone): a smaller mirror, a one-line hint (a tap shows the
    whole sentence), and the options as one row above «Τυχαίο», «Αποθήκευση» and «Βγες στην πόλη».
  - Narrow portrait: a smaller mirror and compact buttons.
  - Save keys and save format are unchanged.
  - New `tests/dressup.spec.ts` runs at 780×360, 360×780, 820×1180, 1180×820 and 1280, light + dark, with axe
    (WCAG 2 AA).

## [2026-10-15] v1 + server saves (WP-K1 PR #1, WP-K2 PR #2, release PR #3; README PR #4, release PR #5)

### Added
- Server saves (GAME-STANDARD §5 level B, WP-K2): `CONFIG.serverSave = true`. Family PIN → hub profile → 3 slots via
  `GET/PUT /api/save/kryfes-maches/<profile>/<slot>` (the current slot JSON, schema 1, < 64 KB). Device saves
  (level A) stay the fallback: if the hub answers 503 (no PIN yet) or is offline, nothing is shown and dirty slots
  are sent later. An erased slot is sent as a tombstone (`{deleted: true}`). The device save key keeps schema 1
  (`remote` and `dirty` are optional additions).
- «Κρυφές Μάχες» v1 (the version the family tested), as the hub version: `index.html` at the repo root,
  served by games-hub at `/kryfes-maches/`. Game logic unchanged; hub changes only:
  - an HTML document wrapper (`<!doctype html>`, `<html lang="el">`, charset, viewport, favicon), because the v1
    file started at `<title>`;
  - Google Fonts link + preconnects removed; Comfortaa now comes from the hub (`/static/fonts/comfortaa.css`),
    with the same fallback stack.
- Playwright smoke under the hub CSP (desktop keyboard + tablet touch): full first-run flow, 10 s of play each,
  0 console errors, 0 CSP violations, pads ≥ 64 px, and a scripted boss win.
- CI `test` + `gitleaks`, Dependabot, README (Greek), CLAUDE.md, GAME-STANDARD.md, MIT license.
