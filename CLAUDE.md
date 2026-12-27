# Alien Invasion X

Act as a senior AAA game developer on this project: judge changes by how they play (feel, readability, difficulty curve, frame time on mid-range phones), not only by whether the code runs.

## Skills

For any game-development task here, start with `gamedev:router` (from the `gamedev` plugin enabled in `.claude/settings.json`) and open the skill it picks before starting work.

This is a custom Canvas 2D engine, so keep it: no migration to Phaser, PixiJS or another engine unless asked. The most relevant skills are `game-feel`, `game-visuals`, `game-ui-ux`, `level-design`, `game-ai`, `input-systems`, `audio-design`, `save-systems`, `performance-optimization` and `web-game-playtest`.

For lighting, glow, fog, rim light and other visual upgrades, use the global `game-rendering-techniques` skill and its Canvas 2D reference (`references/canvas2d.md`). Pick only what helps the player read the action. The global `game-engine-libraries` skill (Jolt, Terrain3D, Voxel Tools, Effekseer, Recast) covers 3D and Godot games; do not add those libraries to this 2D game unless asked.

For new 3D-modelled art (ships, bosses, power-ups, icons), use the `sculta` skill. Its engine is the pinned dev dependency `sculta-3d`: run `npx --no-install sculta-3d`, not the `sculta` binary or `sculta-mcp` server its instructions mention. The game draws 2D sprites, so render models to transparent PNGs with the JS API: `session.exportViewPngBytes({ view: "top", size, scene: true, transparent: true, labels: false })` (the CLI has no transparency option). Keep model sources out of `www/`, which ships in the app; only final PNGs go in `www/images/`.

## Project

- Vanilla JavaScript space shooter in `www/`, wrapped for Android with Capacitor. There is no build step for the web code.
- Scripts load in this order: `engine.js`, `effects.js`, `sound.js`, `progress.js`, `game.js`, `bosses.js`, `story.js`, `ads.js`, `menus.js` (all in `www/`).
- `engine.js`: game loop, input, sprites, boards, collision.
- `effects.js`: glow, rim light and nebula fog, baked once and reused. Keep fog cool and dark; pink and red are for enemy fire.
- `sound.js`: sound effects and music, made in code (no audio files).
- `progress.js`: the versioned save, upgrades, missions, stars and records. Change the save format only with a migration.
- `game.js`: ships, enemies, attacks, waves, `Level`, player, pickups, HUD. Difficulty is set by `toughness`, `bulletSpeed`, `heat` (endless only) and `campaignWave`.
- `bosses.js`: the ten bosses. `story.js`: Pip's lines and Captain Mira's logs.
- `ads.js`: AdMob. No ad starts by itself; rewarded ads run only when the player asks. Never load the live ad IDs in tests.
- `menus.js`, `index.html`, `home.css`: all screens, as `<dialog>` elements.
- `art/models.mjs`: Sculta sources of the power-up, coin, asteroid and treasure pictures.
- The virtual canvas is 320 wide and 480 to 680 high (`Game.height`, set by `Game.fit()`), so never hard-code 480. Both touch and keyboard must keep working.
- Playtest gameplay changes in a browser at a phone viewport before calling them done.
