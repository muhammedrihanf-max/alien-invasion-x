# Alien Invasion X

Act as a senior AAA game developer on this project: judge changes by how they play (feel, readability, difficulty curve, frame time on mid-range phones), not only by whether the code runs.

## Skills

For any game-development task here, start with `gamedev:router` (from the `gamedev` plugin enabled in `.claude/settings.json`) and open the skill it picks before starting work.

This is a custom Canvas 2D engine, so keep it: no migration to Phaser, PixiJS or another engine unless asked. The most relevant skills are `game-feel`, `game-visuals`, `game-ui-ux`, `level-design`, `game-ai`, `input-systems`, `audio-design`, `save-systems`, `performance-optimization` and `web-game-playtest`.

For lighting, glow, fog, rim light and other visual upgrades, use the global `game-rendering-techniques` skill and its Canvas 2D reference (`references/canvas2d.md`). Pick only what helps the player read the action. The global `game-engine-libraries` skill (Jolt, Terrain3D, Voxel Tools, Effekseer, Recast) covers 3D and Godot games; do not add those libraries to this 2D game unless asked.

For new 3D-modelled art (ships, bosses, power-ups, icons), use the `sculta` skill. Its engine is the pinned dev dependency `sculta-3d`: run `npx --no-install sculta-3d`, not the `sculta` binary or `sculta-mcp` server its instructions mention. The game draws 2D sprites, so render models to transparent PNGs with the JS API: `session.exportViewPngBytes({ view: "top", size, scene: true, transparent: true, labels: false })` (the CLI has no transparency option). Keep model sources out of `www/`, which ships in the app; only final PNGs go in `www/images/`.

## Project

- Vanilla JavaScript space shooter in `www/`, wrapped for Android with Capacitor. There is no build step for the web code.
- Scripts load in this order: `engine.js`, `effects.js`, `sound.js`, `progress.js`, `game.js`, `bosses.js`, `story.js`, `scenes.js`, `ads.js`, `menus.js` (all in `www/`).
- `engine.js`: game loop, input, sprites, boards, collision.
- `effects.js`: glow, rim light and nebula fog, baked once and reused. Keep fog cool and dark; pink and red are for enemy fire.
- `sound.js`: sound effects and music, made in code (no audio files).
- `progress.js`: the versioned save, upgrades, missions, stars and records. Change the save format only with a migration.
- `game.js`: ships, enemies, attacks, waves, `Level`, player, pickups, HUD. Difficulty is set by `toughness`, `bulletSpeed`, `heat` (endless only) and `campaignWave`.
- `bosses.js`: the ten bosses. All bosses are drawn from parts; the Hive Mind has a finale (`startFinale`) that cannot be lost; `art/render-fleet.mjs` prints where each part belongs, for the table in `game.js`. `story.js`: Pip's lines in the menus, tips and boss words on the stage card, last words, Captain Mira's logs. Never put a message box over the fight: tips go on the stage card before the first enemy, and anything during play is a short `popup`.
- `scenes.js`: the story scenes (data) and their player. Each scene plays once (`Progress.firstTime('scene_' + id)`) and can be watched again in the Story menu. `STORY.md` is the readable script; keep both in step.
- `COMBAT-PLAN.md`: the plan for formations, attacks, weapons, bosses and model animation, with the build order. Update it when a step is built or a number changes.
- `ads.js`: AdMob, and Google's consent form for Europe (made in AdMob, Privacy & messaging). `privacy.html` is the public privacy policy (GitHub Pages); update it when the game or its ads use other data. No ad starts by itself; rewarded ads run only when the player asks. Never load the live ad IDs in tests.
- `menus.js`, `index.html`, `home.css`: all screens, as `<dialog>` elements.
- Release builds are shrunk by R8, debug builds are not. Test ads, saving and full screen in a release build before each upload. The Android Gradle plugin is version 9 with switches in `android/gradle.properties` for Capacitor 8; without `strictFullModeForKeepRules=false` the release build crashes when it opens.
- `www/fonts/`: Bangers and Outfit (one file for all weights), Latin letters only. The game must work offline, so never load fonts from the web. Another alphabet needs more font files.
- `art/banner.html`: the Play Store feature graphic; its first lines say how to export it.
- `art/props.mjs`: small models (coin, capsules, rocks, mine, sickle, orb, lava, portal, leg, treasure ship) and the menu icons (`icon_*`, packed without that prefix into `www/images/icons`). `art/blast.py`: explosions and smoke. All others go to `www/images/props`. They are `small` sprites: finished on the title screen, never dropped. Play their loops with `loopFrame` or `swayFrame`.
- `art/fleet.mjs` (3D models of all ships, enemies and bosses), `art/kit.mjs` (parts), `art/tracer.mjs` (path tracer), `art/scenes.mjs` (story scenes), `art/space.py` (skies). To change the art: `node art/render-fleet.mjs <folder> 1 "<name>"` or `node art/scenes.mjs <folder> 1 "<name>"` or `python art/space.py <folder>`, then `python art/pack.py <folder> www/images/craft` (or `www/images/scenes`). Use quality 0.3 for drafts.
- Models can take a pose and be split into layers (`COMBAT-PLAN.md` 7.1). Craft pictures are prepared per stage: a new sprite must be named by `prepareCraft` in `game.js`, or it is finished in the middle of play.
- Enemy sheets have five frames (banking left to right; `CENTER` is level), then three warning pictures, the shot and the freed ship (`sprites[name].freed`). The spinner has 5 and the heavy 21. Player ships have nine banking frames (`sprites[name].level` = 4), then three that open for Overdrive; the Pioneer has two more for its guns. Use `levelFrame(s)` and `leanFrame(lean, s)`, never a fixed number. Their light is in the picture, so the painted rim light skips them.
- Warden, Carrier and Echo (`own: true` in `ENEMIES`) act by themselves in `Enemy.act`, not through the director; `guestAt` decides where they fly. The Carrier's drones share the Hornet's pictures (`enemy_drone`). Allies are `Ally` with a formation from `ALLY_FORMS`.
- Each ship's shots, kick and Overdrive are in `SHIPS` and `OVERDRIVES` in `game.js`; shot pictures are in `SHOTS` in `effects.js`. The four Overdrives must stay within 10% of each other in damage (`COMBAT-PLAN.md` 5.3).
- The virtual canvas is 320 wide and 480 to 784 high (`Game.height`, set by `Game.fit()`), so never hard-code 480. Both touch and keyboard must keep working.
- Playtest gameplay changes in a browser at a phone viewport before calling them done.
