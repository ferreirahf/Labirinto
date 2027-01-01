# Labirinto handover

Helder Ferreira is continuing an existing game. Start with README.md and run the smoke test before editing. The original baseline is v1.7.0, commit 9bbc7f26b0fd5223eefc59196fed9faedfa2ed85. v1.7.1 moved the game from dist to the root. Keep visible game copy in European Portuguese and preserve the author credit.

## Project map

- `index.html` contains markup, CSS, touch controls, landscape layout and safe-area handling. It loads engine.js before game.js as classic scripts. Both share global bindings. Inline UI handlers call global functions.
- `game.js` owns the menus, settings, difficulty, audio, input, procedural maps, persistence, chase logic, mini-map, overhead view and CPU fallback renderer. The main loop is tick(). The shared chase position comes from pursuit().
- `engine.js` contains the first-person WebGL 2 renderer. It builds maze geometry, GLSL shaders, dynamic resolution, jointed procedural monsters and animation. The models are generated in code. The roster index maps to breeds, headshots, the sprite sheet and the renderer's face framing arrays. Keep those indices aligned.
- `manifest.webmanifest`, `sw.js`, the yellow maze SVG and PNG icons implement installation and offline updates.
- `hall.webp` and `tall.webp` are the splash backgrounds. `beast.webp` is the default monster. `chasers.webp` contains 16 additional creatures in a 4×4 grid. `gallery.webp` contains 256 px tiles in eight columns, including portraits, wanted posters, graffiti, windows and surface textures. Inspect pictures() and furnish() before changing tile order.
- `music.mp3` loops during play and speeds up to 1.3× during pursuit. `win.mp3` and `lose.mp3` are result cues.

## Gameplay and saves

There are 20 unlockable mazes. Easy starts at 60 seconds and adds five seconds per level. Advanced and Expert use 80% and 60% of Easy. Difficulty changes preserve the fraction of time remaining. The monster moves one tile every 0.54 seconds once released. The mini-map shows the chase and the real exit. The game supports an overhead view via pause.

Saves use localStorage key `lab1`. Preserve the existing schema, especially level, run, seed, trail, tried doors, difficulty, chaser, top and mute. Maze layouts are deterministic by level. Furnishings depend on the saved seed. Changing generation can invalidate saved positions. Plan a migration before altering these. Saves belong to the device and origin. Moving to a different host will start with separate storage.

## Before releasing changes

1. Edit the game files in the repository root directly. Run `node tests/smoke.cjs` from the package root. The test uses DOM stubs for game logic. It does not exercise real WebGL, audio hardware, service workers or touch input.
2. Update the displayed and cache versions together in index.html, game.js and sw.js. Add any new runtime assets to the precache list in sw.js and adjust the expected cache count in checkOffline(). The cache currently contains the root URL plus 16 files. During development, stale service workers can hide edits. Use a fresh localhost port for a clean test without deleting existing saves.
3. Deploy the game files in the root together on a dedicated HTTPS origin. Serve sw.js as JavaScript and allow revalidation. Avoid hosting unrelated apps under its scope. The previous host's deployment settings are separate from this portable package.
4. Test Safari and Home Screen mode on iPhone and iPad in both orientations. Check first launch, settings, movement, pause/resume, level unlocks, capture, win audio, reduced motion, offline launch and **Procurar atualizações**. Verify that updates retain progress. Measure frame rate and battery use on actual devices. These device checks remain outstanding.
