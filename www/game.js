/**
 * Alien Invasion X - Muhammed Rihan Edition
 *
 * A premium HTML5 Galaxy Defender.
 * Owned and Maintained by Muhammed Rihan.
 *
 * Based on the original Alien Invasion by cykod.
 * Released under the MIT License.
 *
 * Sprites, ships, enemies, stages and the rules of a run. Bosses are in bosses.js.
 */

var sprites = {
  ship: { sx: 0, sy: 0, w: 37, h: 42 },
  explosion: { sx: 0, sy: 64, w: 64, h: 64, frames: 12 },
  // Enemies
  enemy_ship: { sheet: 'images/new_sprite_1_4.png', sx: 0, sy: 0, w: 36, h: 43, sw: 236, sh: 284 },
  enemy_purple: { sheet: 'images/new_sprite_1_3.png', sx: 0, sy: 0, w: 38, h: 38, sw: 260, sh: 260 },
  enemy_bee: { sheet: 'images/new_sprite_0_1.png', sx: 0, sy: 0, w: 36, h: 38, sw: 189, sh: 202 },
  enemy_circle: { sheet: 'images/new_sprite_0_3.png', sx: 0, sy: 0, w: 42, h: 28, sw: 212, sh: 142 },
  enemy_scout: { sheet: 'images/new_sprite_3_6.png', sx: 0, sy: 0, w: 38, h: 38, sw: 259, sh: 260 },
  enemy_heavy: { sheet: 'images/new_sprite_1_0.png', sx: 0, sy: 0, w: 52, h: 62, sw: 236, sh: 284 },
  enemy_interceptor: { sheet: 'images/new_sprite_1_2.png', sx: 0, sy: 0, w: 42, h: 44, sw: 248, sh: 260 },
  enemy_spinner: { sheet: 'images/new_sprite_3_4.png', sx: 0, sy: 0, w: 44, h: 46, sw: 283, sh: 294 },
  enemy_spider: { sheet: 'images/new_sprite_1_5.png', sx: 0, sy: 0, w: 46, h: 40, sw: 248, sh: 212 },
  enemy_sniper: { sheet: 'images/new_sprite_3_3.png', sx: 0, sy: 0, w: 44, h: 46, sw: 248, sh: 259 },
  treasure: { sheet: 'images/treasure.png', sx: 0, sy: 0, w: 54, h: 54, sw: 160, sh: 160 },
  asteroid_1: { sheet: 'images/asteroid_1.png', sx: 0, sy: 0, w: 46, h: 46, sw: 128, sh: 128 },
  asteroid_2: { sheet: 'images/asteroid_2.png', sx: 0, sy: 0, w: 38, h: 38, sw: 128, sh: 128 },
  asteroid_3: { sheet: 'images/asteroid_3.png', sx: 0, sy: 0, w: 54, h: 54, sw: 128, sh: 128 },
  // Pickups
  coin: { sheet: 'images/coin.png', sx: 0, sy: 0, w: 15, h: 15, sw: 128, sh: 128 }
};
['power', 'rapid', 'shield', 'slow', 'nova', 'life'].forEach(function(name) {
  sprites[name] = { sheet: 'images/' + name + '.png', sx: 0, sy: 0, w: 27, h: 27, sw: 128, sh: 128 };
});
// Bosses: picture, its width and its height
[['0_0', 369, 659], ['0_1', 444, 654], ['0_2', 294, 668], ['0_3', 322, 594], ['1_0', 348, 650],
 ['1_1', 371, 703], ['1_2', 363, 589], ['1_3', 363, 588], ['2_0', 365, 609], ['2_3', 392, 626]].forEach(function(b, i) {
  var h = i === 9 ? 200 : 172;
  sprites['boss_' + (i + 1)] = {
    sheet: 'images/high_rank_boss_' + b[0] + '.png', sx: 0, sy: 0, w: Math.round(h * b[1] / b[2]), h: h, sw: b[1], sh: b[2]
  };
});
for(var f = 1; f <= 10; f++) {
  sprites['fighter_' + f] = { sheet: 'images/fighter_' + f + '.png', sx: 0, sy: 0, w: 52, h: 52, sw: 64, sh: 64 };
}
// This picture holds two small ships, one above the other. Use the lower one.
sprites.fighter_5 = { sheet: 'images/fighter_5.png', sx: 16, sy: 32, w: 50, h: 50, sw: 32, sh: 32 };

var OBJECT_PLAYER = 1,
    OBJECT_PLAYER_PROJECTILE = 2,
    OBJECT_ENEMY = 4,
    OBJECT_ENEMY_PROJECTILE = 8,
    OBJECT_POWERUP = 16;

/**
 * The player's ships. One is unlocked by each boss, and every one shoots differently.
 * shots: [x offset, angle in degrees, damage, kind]. Damage 1 = the first ship's bolt.
 */
var SHIPS = [
  { name: 'Pioneer', sprite: 'ship', glow: '70,190,255', reload: 0.20, style: 'Twin bolts',
    text: 'Reliable and small. Easy to dodge with.', shots: [[-13, 0, 1], [13, 0, 1]] },
  { name: 'Falcon', sprite: 'fighter_1', glow: '90,210,255', reload: 0.20, style: 'Trident',
    text: 'Three bolts side by side. Good against rows.', shots: [[0, 0, 1], [-16, 0, .65], [16, 0, .65]] },
  { name: 'Viper', sprite: 'fighter_2', glow: '60,255,190', reload: 0.085, style: 'Needle stream',
    text: 'A fast stream straight ahead. Aim matters.', shots: [[-5, 0, .5], [5, 0, .5]] },
  { name: 'Hammer', sprite: 'fighter_3', glow: '255,200,90', reload: 0.27, style: 'Scatter',
    text: 'Five bolts in a fan. Get close for full damage.',
    shots: [[0, 0, .75], [-6, -9, .7], [6, 9, .7], [-10, -19, .55], [10, 19, .55]] },
  { name: 'Oracle', sprite: 'fighter_4', glow: '190,130,255', reload: 0.22, style: 'Seekers',
    text: 'Two bolts that hunt, so you can focus on dodging.',
    shots: [[0, 0, 1.1], [-16, -25, .7, 'seek'], [16, 25, .7, 'seek']] },
  { name: 'Ember', sprite: 'fighter_5', glow: '255,170,90', reload: 0.21, style: 'Wide wings',
    text: 'Covers four lanes at once.', shots: [[-24, 0, .7], [-8, 0, .8], [8, 0, .8], [24, 0, .7]] },
  { name: 'Glacier', sprite: 'fighter_6', glow: '130,220,255', reload: 0.30, style: 'Piercing lance',
    text: 'One heavy shot that goes through everything.', shots: [[0, 0, 3.2, 'pierce']] },
  { name: 'Phantom', sprite: 'fighter_7', glow: '220,235,255', reload: 0.20, style: 'Weaving waves',
    text: 'Bolts that swing from side to side.', shots: [[0, 0, 1], [0, 0, .95, 'waveL'], [0, 0, .95, 'waveR']] },
  { name: 'Longbow', sprite: 'fighter_8', glow: '110,170,255', reload: 0.095, style: 'Rail stream',
    text: 'The fastest guns in the fleet.', shots: [[0, 0, .6], [-9, 0, .45], [9, 0, .45]] },
  { name: 'Titan', sprite: 'fighter_9', glow: '90,240,220', reload: 0.25, style: 'Plasma and fan',
    text: 'A piercing core with bolts to both sides.',
    shots: [[0, 0, 1.9, 'pierce'], [-14, -6, .6], [14, 6, .6], [-18, -15, .5], [18, 15, .5]] },
  { name: 'Empress', sprite: 'fighter_10', glow: '225,120,255', reload: 0.22, style: 'Royal guard',
    text: 'Seekers and heavy bolts together.',
    shots: [[-7, 0, 1], [7, 0, 1], [-20, -30, .6, 'seek'], [20, 30, .6, 'seek'], [0, 0, .7]] }
];

/** hp 1 = about two bolts from the first ship. attack names are methods in ATTACKS. */
var ENEMIES = {
  straight:    { sprite: 'enemy_ship',        hp: 1,   points: 100, attack: 'shot',   since: 1 },
  wiggle:      { sprite: 'enemy_bee',         hp: 1,   points: 120, attack: 'dive',   since: 2 },
  ltr:         { sprite: 'enemy_purple',      hp: 1.4, points: 130, attack: 'twin',   since: 3 },
  circle:      { sprite: 'enemy_circle',      hp: 1.2, points: 130, attack: 'aim',    since: 4 },
  scout:       { sprite: 'enemy_scout',       hp: 1.1, points: 150, attack: 'dive',   since: 6 },
  heavy:       { sprite: 'enemy_heavy',       hp: 6,   points: 400, attack: 'fan',    since: 9 },
  interceptor: { sprite: 'enemy_interceptor', hp: 2,   points: 180, attack: 'burst',  since: 11 },
  spinner:     { sprite: 'enemy_spinner',     hp: 2.4, points: 220, attack: 'ring',   since: 16, spin: 2.5 },
  spider:      { sprite: 'enemy_spider',      hp: 2.2, points: 220, attack: 'mine',   since: 22 },
  sniper:      { sprite: 'enemy_sniper',      hp: 2.6, points: 260, attack: 'laser',  since: 27 }
};

var SECTORS = [
  { name: 'Outer Rim',     music: 'sector1' },
  { name: 'Asteroid Belt', music: 'sector2' },
  { name: 'Nebula Core',   music: 'sector3' },
  { name: 'Dark Matter',   music: 'sector4' },
  { name: 'Singularity',   music: 'sector5' }
];
var sectorOf = function(stage) { return Math.max(0, Math.min(4, Math.floor((stage - 1) / 10))); };

var BOARD = 3;       // the board that holds the ships and shots
var COMBO_TIME = 2.6; // seconds to make the next kill

// --- Helpers -----------------------------------------------------------------

var rand = function(min, max) { return min + Math.random() * (max - min); };
var pick = function(list) { return list[Math.floor(Math.random() * list.length)]; };
var clamp = function(v, min, max) { return Math.max(min, Math.min(max, v)); };

// Repeatable random numbers: a stage is the same on every try, so players can learn it
var seeded = function(seed) {
  return function() {
    seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

var bezier = function(p, t) {
  var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x,
           y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y };
};

// How strong enemies are at a stage. Upgrades are priced to keep up with this line.
// Endless flights add heat with every wave, without a limit, so that each one ends some day.
var heat = function() { return Game.run && Game.run.mode === 'endless' ? Game.run.wave - 1 : 0; };
var toughness = function(stage) { return (1 + 0.115 * (stage - 1)) * (1 + heat() * 0.05); };
var bulletSpeed = function(stage) { return Math.min(200, 118 + stage * 1.7) + Math.min(110, heat() * 3.2); };

// --- One run: a campaign stage or an endless flight --------------------------

var Run = function(mode, stage, assist) {
  this.mode = mode;
  this.stage = stage;
  this.assist = assist;
  this.score = this.coins = this.kills = this.hits = this.time = 0;
  this.combo = this.maxCombo = this.comboTime = 0;
  this.charge = this.overdrive = 0;
  this.weapon = this.rapid = this.slow = 0;
  this.sinceDrop = 0;
  this.wave = 1;
  this.perks = {};
  this.clearing = false;
  this.maxLives = 3 + Progress.level('hull') + (assist ? 2 : 0);
  this.lives = this.maxLives;
  this.shield = Progress.level('shield');
};
Run.prototype.multiplier = function() { return 1 + Math.min(4, Math.floor(this.combo / 8)); };
Run.prototype.perk = function(id) { return this.perks[id] || 0; };

Run.prototype.addKill = function(enemy) {
  var before = this.multiplier();
  this.kills++;
  this.combo++;
  this.maxCombo = Math.max(this.maxCombo, this.combo);
  this.comboTime = COMBO_TIME;
  this.score += (enemy.points || 100) * this.multiplier();
  this.addCharge(enemy.isBoss ? 0 : 2.2);
  Progress.count('kills');
  if(this.multiplier() > before) {
    Sound.play('combo', this.multiplier());
    popup('x' + this.multiplier() + ' COMBO', Game.width / 2, Game.height * 0.36, '#ffd75e', 22);
    if(this.multiplier() === 3) Story.say('combo');
  }
};

Run.prototype.addCharge = function(amount) {
  if(this.overdrive > 0 || this.clearing) return;
  var before = this.charge;
  this.charge = Math.min(100, this.charge + amount * (1 + Progress.level('overdrive') * 0.1 + this.perk('charge') * 0.3));
  if(before < 100 && this.charge >= 100) {
    Sound.play('ready');
    Menus.overdriveReady(true);
    if(Progress.firstTime('overdrive')) Story.say('overdrive', true);
  }
};

Run.prototype.step = function(dt) {
  this.time += dt;
  if(this.rapid > 0) this.rapid -= dt;
  if(this.slow > 0) this.slow -= dt;
  if(this.comboTime > 0 && !this.clearing) {
    this.comboTime -= dt;
    if(this.comboTime <= 0) this.combo = 0;
  }
};

var popup = function(text, x, y, color, size) {
  var board = Game.getBoard(BOARD);
  if(board) board.add(new Popup(text, x, y, color, size));
};

// --- Starting and ending a run -----------------------------------------------

var startRun = function(mode, stage, assist) {
  Game.fit();
  Game.stage = stage;
  Game.run = new Run(mode, stage, assist);
  Game.keys = {};
  Game.drag.active = false;
  Game.drag.dx = Game.drag.dy = 0;
  Game.setBoard(0, new Starfield(14, 0.5, 60, true));
  Game.setBoard(1, new Starfield(38, 0.75, 34));
  Game.setBoard(2, new Starfield(85, 1.0, 16));

  var board = new GameBoard();
  Game.setBoard(BOARD, board);
  Game.player = board.add(new PlayerShip());
  if(stage >= 5 || mode === 'endless') {
    board.add(new Ally(-34, 20));
    if(stage > 20) board.add(new Ally(34, 20));
  }
  board.add(new Level(mode === 'endless' ? endlessWave : campaignWave));
  Game.setBoard(4, new Hud());

  Game.paused = false;
  Game.running = true;
  Sound.music(mode === 'campaign' && stage % 5 === 0 ? 'boss' : SECTORS[sectorOf(stage)].music);
  Sound.setIntensity(1);
  Menus.runStarted(Game.run);
};

var winStage = function() {
  var run = Game.run, boss = run.stage % 5 === 0;
  var bits = 1 | (run.hits === 0 ? 2 : 0) | (starGoal(run.stage).test(run) ? 4 : 0);
  var bonus = 10 + run.stage;
  run.coins += bonus;
  if(run.hits === 0) Progress.count('perfect');
  if(boss) Progress.count('bosses');
  delete Progress.data.losses[run.stage];
  var isRecord = Progress.record('score', run.score);
  Progress.record('combo', run.maxCombo);
  var result = Progress.clearStage(run.stage, bits, run.coins);
  result.bits = bits;
  result.isRecord = isRecord;
  result.boss = boss;
  Sound.play('win');
  Sound.music('menu');
  Menus.showResults(run, result);
};

// Called when the last life is gone. The revive offer comes first.
var loseGame = function() {
  Game.paused = true;
  Sound.play('lose');
  if(Game.run.revived) endRun(); else Menus.showRevive();
};

var rewardRevive = function() {
  var run = Game.run;
  run.revived = true;
  run.lives = run.maxLives;
  run.charge = 100;
  var board = Game.getBoard(BOARD);
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) { board.remove(b); });
  Game.player = board.add(new PlayerShip());
  Game.player.safe = 3;
  Menus.overdriveReady(true);
};

// Defeat or the end of an endless flight. Coins are always kept.
var endRun = function() {
  var run = Game.run, d = Progress.data;
  d.coins += run.coins;
  if(run.mode === 'campaign') d.losses[run.stage] = (d.losses[run.stage] || 0) + 1;
  var isRecord = run.mode === 'endless' ? Progress.record('endless', run.wave) : false;
  Progress.record('score', run.score);
  Progress.record('combo', run.maxCombo);
  Progress.save();
  Sound.music('menu');
  Menus.showDefeat(run, isRecord);
};

// The third star asks for a different kind of play than the second one
var starGoal = function(stage) {
  if(stage % 5 === 0) {
    var limit = 60 + Math.floor(stage / 10) * 5;
    return { text: 'Win in ' + limit + ' seconds', test: function(run) { return run.time <= limit; } };
  }
  var combo = Math.min(30, 12 + Math.floor(stage / 3));
  return { text: 'Reach a ' + combo + ' combo', test: function(run) { return run.maxCombo >= combo; } };
};

// --- Stages ------------------------------------------------------------------

var getFormationLayout = function(formation, count, index) {
  var cx = Game.width / 2, side, i;
  if(formation === 'v_shape') {
    if(index === 0) return { x: cx, y: 150 };
    i = Math.floor((index - 1) / 2) + 1;
    side = index % 2 === 1 ? -1 : 1;
    return { x: cx + side * i * 34, y: 150 - i * 24 };
  }
  if(formation === 'grid') {
    var cols = count <= 4 ? 2 : (count <= 9 ? 3 : 4);
    return { x: cx - (cols - 1) * 29 + (index % cols) * 58, y: 84 + Math.floor(index / cols) * 46 };
  }
  if(formation === 'wings') {
    side = index % 2 === 0 ? -1 : 1;
    i = Math.floor(index / 2);
    return { x: cx + side * (58 + (i % 2) * 52), y: 86 + i * 32 };
  }
  if(formation === 'line') {
    return { x: 34 + (index + 0.5) * (Game.width - 68) / count, y: 96 + (index % 2) * 42 };
  }
  var angle = (index / count) * Math.PI * 2; // circle
  return { x: cx + Math.cos(angle) * 92, y: 138 + Math.sin(angle) * 52 };
};

// The enemy types of a stage: the newest one is always there, so that each arrival is noticed
var rosterFor = function(stage, random) {
  var known = Object.keys(ENEMIES).filter(function(t) { return ENEMIES[t].since <= stage && t !== 'heavy'; });
  var newest = known[known.length - 1], list = [newest];
  var recent = known.slice(-5, -1);
  while(recent.length && list.length < 3) list.push(recent.splice(Math.floor(random() * recent.length), 1)[0]);
  return list;
};

// One wave of ships that fly in, hold a formation and take turns to attack
var formationWave = function(stage, w, random, opts) {
  opts = opts || {};
  var roster = rosterFor(stage, random), units = [];
  var count = Math.min(12, 5 + Math.floor(stage / 9) + w);
  var formation = opts.formation || ['v_shape', 'grid', 'circle', 'wings', 'line'][Math.floor(random() * 5)];
  var entry = Math.floor(random() * 3);
  for(var i = 0; i < count; i++) {
    var slot = getFormationLayout(formation, count, i), left = i % 2 === 0;
    var from = entry === 0 ? { x: left ? -40 : Game.width + 40, y: 230 } :
               entry === 1 ? { x: slot.x, y: -50 } : { x: Game.width / 2, y: -50 };
    var via = entry === 0 ? { x: left ? 250 : 70, y: 260 } :
              entry === 1 ? { x: slot.x, y: 210 } : { x: left ? 20 : 300, y: 180 };
    units.push({ type: roster[i % 3 === 0 ? 0 : (i % roster.length)], slot: slot, from: from, via: via, delay: i * 0.16 });
  }
  if(opts.heavy) {
    units.push({ type: 'heavy', slot: { x: Game.width / 2, y: 62 }, from: { x: Game.width / 2, y: -70 },
                 via: { x: Game.width / 2, y: 40 }, delay: 0.5 });
  }
  if(opts.elite) units[0].elite = true;
  return {
    units: units, limit: 26, hold: 0,
    every: Math.max(0.4, 1.35 - stage * 0.022) * (opts.calm ? 1.35 : 1) / (1 + heat() * 0.05),
    tokens: Math.min(6, 2 + Math.floor(stage / 8)) + Math.floor(heat() / 5)
  };
};

// Ships that stream past in waves without stopping: a chance for long combos
var streamWave = function(stage, random) {
  var units = [], known = ['straight', 'wiggle', 'scout'].filter(function(t) { return ENEMIES[t].since <= stage; });
  for(var lane = 0; lane < 2 + (stage > 12 ? 1 : 0); lane++) {
    var type = known[Math.floor(random() * known.length)];
    var x = 70 + random() * (Game.width - 140), amp = 30 + random() * 45, phase = random() * 6;
    for(var i = 0; i < 7; i++) {
      units.push({ type: type, delay: lane * 3.1 + i * 0.32,
                   stream: { x: x, amp: amp, phase: phase, speed: 105 + stage * 1.3 } });
    }
  }
  return { units: units, limit: 22, hold: 0, every: 1.5, tokens: 1 };
};

var asteroidWave = function(stage) {
  return { units: [], asteroids: Math.max(0.42, 0.85 - stage * 0.009), limit: 13, hold: 11, every: 9, tokens: 0 };
};

/**
 * The waves of a campaign stage, or null after the last one.
 * Every block of five has its own rhythm: learn, dive, storm, elite, boss.
 */
var campaignWave = function(index) {
  var stage = Game.stage, random = seeded(stage * 7919 + index * 101), slot = stage % 5;
  if(slot === 0) return index === 0 ? { units: [], boss: stage, limit: Infinity, hold: 0, every: 9, tokens: 0 } : null;

  var total = stage === 1 ? 3 : Math.min(6, 3 + Math.floor((stage + 2) / 10) + (slot === 4 ? 1 : 0));
  if(index >= total) return null;
  var wave;
  if(slot === 3 && index === 1 && stage > 5) wave = asteroidWave(stage);
  else if((slot === 2 || slot === 3) && index === (slot === 2 ? 1 : 2)) wave = streamWave(stage, random);
  else wave = formationWave(stage, index, random, {
    calm: index === 0,
    formation: stage === 1 ? ['line', 'v_shape', 'grid'][index] : null,
    heavy: stage >= 9 && index === total - 1,
    elite: slot === 4 && index >= 1
  });
  wave.total = total;
  wave.treasure = stage >= 2 && index === 1 && random() < 0.6;
  // The logs of the lost pilot are hidden in ten of the stages
  wave.beacon = index === total - 2 && Story.logAt(stage) !== null;
  return wave;
};

var endlessWave = function(index) {
  var run = Game.run, level = 6 + index * 2, random = Math.random;
  Game.stage = Math.min(50, Math.floor(level));
  run.wave = index + 1;
  if(index > 0 && index % 6 === 0) return { units: [], boss: Math.min(10, index / 6) * 5, limit: Infinity, hold: 0, every: 9, tokens: 0 };
  var kind = index % 6, wave =
    kind === 2 ? streamWave(level, random) :
    kind === 4 ? asteroidWave(level) :
    formationWave(level, 1 + index % 3, random, { heavy: level >= 9 && kind === 5, elite: kind === 3 });
  wave.treasure = kind === 1;
  return wave;
};

// Runs the waves and decides who attacks. Only a few enemies may attack at once, so there is always a way out.
var Level = function(source) {
  this.source = source;
  this.index = -1;
  this.pause = 1.6;
  this.wave = null;
};
Level.prototype.type = 0;
Level.prototype.draw = function() {};

Level.prototype.next = function() {
  this.index++;
  this.wave = this.source(this.index);
  var run = Game.run, wave = this.wave;
  if(!wave) { this.finish(); return; }
  this.t = 0;
  this.queue = wave.units.slice();
  this.attackIn = 1.6;
  this.nextRock = 0;
  this.rocks = 0;
  this.leaving = false;
  this.treasureAt = wave.treasure ? 3 : Infinity;
  this.beaconAt = wave.beacon ? 1.5 : Infinity;
  if(run.mode === 'campaign') { run.wave = this.index + 1; run.waves = wave.total || 1; }
  if(wave.boss) {
    this.board.add(new Boss(wave.boss));
    Sound.play('warning');
    if(run.mode === 'endless') Sound.music('boss');
  } else if(run.mode === 'endless') {
    Sound.music(SECTORS[sectorOf(Game.stage)].music);
  }
  if(wave.asteroids) popup('ASTEROIDS!', Game.width / 2, Game.height * 0.36, '#ffc27a', 22);
};

Level.prototype.finish = function() {
  var run = Game.run, board = this.board;
  this.done = true;
  run.clearing = true; // pickups fly to the player and nothing can hurt any more
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    board.remove(b);
    board.add(new Pickup('coin', b.x, b.y));
  });
  this.pause = 1.9;
};

Level.prototype.step = function(dt) {
  var run = Game.run, board = this.board, self = this;
  if(this.done) {
    this.pause -= dt;
    if(this.pause <= 0 && !this.reported) {
      this.reported = true;
      winStage();
    }
    return;
  }
  if(this.pause > 0) {
    this.pause -= dt;
    if(this.pause <= 0) this.next();
    return;
  }

  this.t += dt;
  while(this.queue.length && this.queue[0].delay <= this.t) board.add(new Enemy(this.queue.shift()));
  if(this.wave.asteroids && this.t < this.wave.hold - 1.5) {
    this.nextRock -= dt;
    if(this.nextRock <= 0) {
      this.nextRock = this.wave.asteroids;
      // Every fourth rock is aimed at the player, so that staying still is never safe
      board.add(new Asteroid(++this.rocks % 4 === 0 ? Game.player.centerX() : rand(20, Game.width - 20)));
    }
  }
  if(this.t >= this.treasureAt) {
    this.treasureAt = Infinity;
    board.add(new Treasure());
  }
  if(this.t >= this.beaconAt) {
    this.beaconAt = Infinity;
    board.add(new Beacon(Story.logAt(run.stage)));
    Story.say('signal', true);
  }

  var waiting = [], busy = 0, left = 0;
  board.each(OBJECT_ENEMY, function(e) {
    if(e.optional) return;
    left++;
    if(!e.canAttack) return;
    if(e.canAttack()) waiting.push(e); else if(e.busy()) busy++;
  });
  this.attackIn -= dt * (run.slow > 0 ? 0.5 : 1);
  if(this.attackIn <= 0 && waiting.length && busy < this.wave.tokens && !run.clearing) {
    pick(waiting).attack();
    this.attackIn = this.wave.every * rand(0.8, 1.2);
  }

  if(this.t > this.wave.limit && !this.leaving) {
    this.leaving = true;
    board.each(OBJECT_ENEMY, function(e) { if(e.leave) e.leave(); });
  }
  if(left === 0 && !this.queue.length && this.t >= this.wave.hold) {
    this.pause = 0.9;
    if(run.mode === 'endless' && (this.index + 1) % 3 === 0) {
      this.pause = 0.3;
      Menus.choosePerk(run);
    }
  }
};

// --- The player --------------------------------------------------------------

var PlayerShip = function() {
  var ship = this.ship = SHIPS[Progress.data.ship];
  this.setup(ship.sprite);
  this.x = Game.width / 2 - this.w / 2;
  this.y = Game.height - 105;
  // Only the middle of the ship can be hit. Near misses are part of the game.
  this.inset = (Math.min(this.w, this.h) - 14) / 2;
  this.reload = 0.4;
  this.safe = 1.5;
  this.lean = this.vx = this.vy = this.slowed = 0;
  this.side = 1;
};
PlayerShip.prototype = new Sprite();
PlayerShip.prototype.type = OBJECT_PLAYER;
PlayerShip.prototype.layer = 1;
PlayerShip.prototype.centerX = function() { return this.x + this.w / 2; };
PlayerShip.prototype.centerY = function() { return this.y + this.h / 2; };
PlayerShip.prototype.damage = function() {
  return 10 * (1 + Progress.level('damage') * 0.12) * (1 + Game.run.perk('damage') * 0.2);
};

PlayerShip.prototype.step = function(dt) {
  var run = Game.run, keys = Game.keys, drag = Game.drag, oldX = this.x;
  run.step(dt);
  if(this.hitFlash > 0) this.hitFlash -= dt;
  if(this.safe > 0) this.safe -= dt;
  if(this.slowed > 0) this.slowed -= dt;
  var grip = this.slowed > 0 ? 0.5 : 1;

  // Time may run slowly, but the ship always answers at full speed
  var ease = Math.min(1, dt * 16);
  this.vx += (((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 235 * grip - this.vx) * ease;
  this.vy += (((keys.down ? 1 : 0) - (keys.up ? 1 : 0)) * 210 * grip - this.vy) * ease;
  this.x += this.vx * dt + drag.dx * 1.15 * grip;
  this.y += this.vy * dt + drag.dy * 1.15 * grip;
  drag.dx = drag.dy = 0;
  this.x = clamp(this.x, -this.w * 0.2, Game.width - this.w * 0.8);
  this.y = clamp(this.y, Game.height * 0.42, Game.height - this.h - 14);
  if(dt > 0) this.lean += (clamp((this.x - oldX) / dt / 260, -1, 1) - this.lean) * Math.min(1, dt * 12);

  if(Math.random() < dt * 34) {
    spark(this.board, this.centerX() + rand(-4, 4), this.y + this.h - 5, pick(['#00f2fe', '#4facfe', '#ffffff']),
          rand(-8, 8), rand(120, 170), rand(0.2, 0.4), rand(1.5, 3));
  }

  if(run.overdrive > 0) { this.overdrive(dt); return; }
  this.reload -= dt;
  if(this.reload <= 0 && !run.clearing && (keys.fire || Game.mobile || drag.active)) this.shoot();
};

PlayerShip.prototype.shoot = function() {
  var run = Game.run, x = this.centerX(), y = this.y + 6, damage = this.damage(), ship = this.ship;
  this.reload = ship.reload / (1 + Progress.level('rate') * 0.06) / (run.rapid > 0 ? 1.7 : 1) / (1 + run.perk('rate') * 0.15);
  for(var i = 0; i < ship.shots.length; i++) {
    var s = ship.shots[i];
    this.board.add(new PlayerMissile(x + s[0], y, s[1], damage * s[2], s[3], ship.glow));
  }
  // Each power pickup adds a pair of bolts at the wing tips
  for(var level = 1; level <= run.weapon; level++) {
    var dx = 12 + level * 7;
    this.board.add(new PlayerMissile(x - dx, y + 8, -level * 2, damage * 0.4, null, ship.glow));
    this.board.add(new PlayerMissile(x + dx, y + 8, level * 2, damage * 0.4, null, ship.glow));
  }
  if(run.perk('seekers')) {
    this.side = -this.side;
    this.board.add(new PlayerMissile(x + this.side * 14, y + 10, this.side * 40, damage * 0.4 * run.perk('seekers'), 'seek', ship.glow));
  }
  Sound.play('fire');
};

// Overdrive: a wide beam straight up, while nothing can touch the ship
PlayerShip.prototype.startOverdrive = function() {
  var run = Game.run, board = this.board, coins = 0;
  if(this.gone || run.charge < 100 || run.overdrive > 0 || run.clearing) return;
  run.charge = 0;
  run.overdrive = run.overdriveTime = 4 + Progress.level('overdrive') * 0.4;
  Menus.overdriveReady(false);
  Progress.count('overdrive');
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    board.remove(b);
    if(!b.beam && coins++ < 30) board.add(new Pickup('coin', b.x, b.y, true));
  });
  board.add(new Shockwave(this.centerX(), this.centerY(), '120,230,255'));
  Sound.play('overdrive');
  Sound.setIntensity(3);
  Game.shake(0.5, 14);
  Game.vibrate(60);
  Game.slowMotion(0.25, 0.25);
};

PlayerShip.prototype.overdrive = function(dt) {
  var run = Game.run, x = this.centerX(), damage = this.damage() * 34 * dt, top = this.y, board = this.board;
  run.overdrive -= dt;
  this.safe = Math.max(this.safe, 0.6);
  board.each(OBJECT_ENEMY, function(e) {
    if(e.y < top && e.y + e.h > 0 && e.x < x + 26 && e.x + e.w > x - 26) e.hit(damage, true);
  });
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    if(!b.beam && b.y < top && b.x < x + 28 && b.x + b.w > x - 28) board.remove(b);
  });
  if(run.overdrive <= 0) Sound.setIntensity(1);
};

PlayerShip.prototype.draw = function(ctx) {
  var run = Game.run, cx = this.centerX(), cy = this.centerY();
  if(run.overdrive > 0) Effects.drawBeam(ctx, cx, this.y + 6, run.overdrive, this.ship.glow);
  ctx.save();
  Effects.drawGlow(ctx, this.ship.glow, cx, this.y + this.h, 26, 34, 0.45); // engine
  if(this.safe > 0 && run.overdrive <= 0 && !run.clearing) {
    ctx.globalAlpha = Effects.reduced ? 0.6 : 0.65 + 0.3 * Math.sin(this.safe * 14);
  }
  ctx.translate(cx, cy);
  ctx.rotate(this.lean * 0.16);
  ctx.scale(1 - Math.abs(this.lean) * 0.14, 1);
  Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, true);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -this.h / 2, this.hitFlash);
  ctx.restore();

  // The bright dot is the only part that can be hit
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.6, 0, 7);
  ctx.fill();
  Effects.drawGlow(ctx, this.ship.glow, cx, cy, 16, 16, 0.9);

  if(run.shield > 0) {
    ctx.strokeStyle = 'rgba(110,210,255,' + (0.35 + 0.15 * run.shield) + ')';
    ctx.lineWidth = 1 + run.shield * 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, 7);
    ctx.stroke();
  }
};

PlayerShip.prototype.hit = function() {
  var run = Game.run, board = this.board, cx = this.centerX(), cy = this.centerY();
  if(this.safe > 0 || run.clearing || this.gone) return;
  if(run.shield > 0) {
    run.shield--;
    this.safe = 1;
    board.add(new Shockwave(cx, cy, '110,210,255'));
    Sound.play('shield');
    Game.shake(0.25, 8);
    return;
  }
  run.lives--;
  run.hits++;
  run.combo = Math.floor(run.combo / 2); // a mistake costs half the combo, not all of it
  run.weapon = Math.max(0, run.weapon - 1);
  this.safe = 2;
  this.hitFlash = 0.2;
  Game.shake(0.5, 22);
  Game.vibrate(120);
  Game.slowMotion(0.35, 0.3);
  Sound.play('hurt');
  board.add(new Shockwave(cx, cy, '255,120,90'));
  // Clear the air around the ship, so that one mistake does not lead straight to the next
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    if(!b.beam && Math.abs(b.x - cx) < 90 && Math.abs(b.y - cy) < 90) board.remove(b);
  });
  burst(board, cx, cy, ['#FF3333', '#FF9933', '#FFFF33', '#00f2fe'], 26, 210);
  if(run.lives <= 0) {
    board.remove(this);
    board.add(new Explosion(cx, cy, 1.6));
    board.add(new Delay(1, loseGame));
  } else if(run.lives === 1) {
    Story.say('danger');
  }
};

// --- Player shots ------------------------------------------------------------

var PlayerMissile = function(x, y, angle, damage, kind, glow) {
  this.big = kind === 'pierce';
  this.w = this.big ? 10 : 4;
  this.h = this.big ? 30 : 15;
  this.x = this.x0 = x - this.w / 2;
  this.y = y - this.h;
  this.kind = kind;
  this.glow = glow;
  this.damage = damage;
  this.angle = (angle || 0) * Math.PI / 180;
  this.t = 0;
  this.struck = this.big ? [] : null;
};
PlayerMissile.prototype = new Sprite();
PlayerMissile.prototype.type = OBJECT_PLAYER_PROJECTILE;
PlayerMissile.prototype.speed = 640;
PlayerMissile.prototype.draw = function(ctx) {
  Effects.drawBolt(ctx, this.glow, this.x + this.w / 2, this.y + this.h / 2, this.big ? 2 : 1, this.angle);
};
PlayerMissile.prototype.step = function(dt) {
  this.t += dt;
  if(this.kind === 'seek') this.seek(dt);
  if(this.kind === 'waveL' || this.kind === 'waveR') {
    this.x = this.x0 + Math.sin(this.t * 11) * 34 * (this.kind === 'waveL' ? -1 : 1);
  } else {
    this.x += Math.sin(this.angle) * this.speed * dt;
  }
  this.y -= Math.cos(this.angle) * this.speed * dt;

  var target = this.board.collide(this, OBJECT_ENEMY);
  if(target && (!this.struck || this.struck.indexOf(target) === -1)) {
    target.hit(this.damage);
    spark(this.board, this.x, this.y, '#ffffff', rand(-60, 60), rand(20, 90), 0.15, 2.5);
    if(this.struck) this.struck.push(target); else this.board.remove(this);
  }
  if(this.y < -this.h || this.x < -20 || this.x > Game.width + 20 || this.t > 3) this.board.remove(this);
};
PlayerMissile.prototype.seek = function(dt) {
  if(!this.target || this.target.gone) {
    var best = null, bestDistance = 1e9, self = this;
    this.board.each(OBJECT_ENEMY, function(e) {
      if(e.y < 0 || e.y > self.y) return;
      var d = Math.abs(e.x + e.w / 2 - self.x) + Math.abs(e.y - self.y) * 0.5;
      if(d < bestDistance) { best = e; bestDistance = d; }
    });
    this.target = best;
  }
  if(!this.target) return;
  var wanted = Math.atan2(this.target.x + this.target.w / 2 - this.x, this.y - this.target.y - this.target.h / 2);
  this.angle += clamp(wanted - this.angle, -7 * dt, 7 * dt);
};

// --- Enemies -----------------------------------------------------------------

var spawnBullet = function(board, x, y, angle, speed, opts) {
  board.add(new EnemyMissile(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, opts));
};
var angleToPlayer = function(x, y) {
  var p = Game.player;
  return Math.atan2(p.centerY() - y, p.centerX() - x);
};

// What each enemy does after its warning. b = board, x and y = the muzzle, v = bullet speed.
var ATTACKS = {
  shot: function(e, b, x, y, v) { spawnBullet(b, x, y, Math.PI / 2, v); },
  twin: function(e, b, x, y, v) {
    spawnBullet(b, x - 13, y, Math.PI / 2, v);
    spawnBullet(b, x + 13, y, Math.PI / 2, v);
  },
  aim: function(e, b, x, y, v) { spawnBullet(b, x, y, angleToPlayer(x, y), v * 0.95); },
  fan: function(e, b, x, y, v) {
    for(var i = -2; i <= 2; i++) spawnBullet(b, x, y, Math.PI / 2 + i * 0.26, v * 0.85);
  },
  burst: function(e, b, x, y, v) { // three in a row along one line: step aside once
    var angle = angleToPlayer(x, y);
    for(var i = 0; i < 3; i++) spawnBullet(b, x - Math.cos(angle) * i * 17, y - Math.sin(angle) * i * 17, angle, v * 1.1);
  },
  ring: function(e, b, x, y, v) {
    for(var i = 0; i < 9; i++) spawnBullet(b, x, y - 12, i * Math.PI * 2 / 9 + e.t, v * 0.7);
  },
  mine: function(e, b, x, y) { b.add(new Mine(x, y)); },
  laser: function(e, b, x, y) { b.add(new Laser(x, y, 7, 0.75, 0.45, e)); },
  dive: function(e) { e.dive(); }
};

/** unit: { type, delay, slot, from, via, elite } for a formation or { type, stream } for a stream. */
var Enemy = function(unit) {
  var def = ENEMIES[unit.type];
  this.def = def;
  this.setup(def.sprite, { points: def.points, t: 0, inset: 4 });
  this.health = this.maxHealth = def.hp * 20 * toughness(Game.stage) * (unit.elite ? 2.6 : 1);
  this.elite = !!unit.elite;
  if(this.elite) this.points *= 3;
  this.reload = rand(0.3, 1.2);
  this.warning = 0;
  this.wobble = Math.random() * 6;
  this.small = unit.small;
  if(unit.stream) {
    this.state = 'stream';
    this.stream = unit.stream;
    this.x = unit.stream.x;
    this.y = -this.h;
  } else {
    this.slot = unit.slot;
    this.follow([unit.from, unit.via, { x: unit.slot.x, y: unit.slot.y + 50 }, unit.slot], 1.35, 'hold');
  }
};
Enemy.prototype = new Sprite();
Enemy.prototype.type = OBJECT_ENEMY;

Enemy.prototype.follow = function(path, time, then) {
  this.state = 'path';
  this.path = path;
  this.pathTime = time;
  this.pathT = 0;
  this.then = then;
  this.x = path[0].x - this.w / 2;
  this.y = path[0].y - this.h / 2;
};

Enemy.prototype.canAttack = function() {
  return this.reload <= 0 && this.warning <= 0 && this.y > 10 &&
    (this.state === 'hold' || (this.state === 'stream' && this.y < Game.height * 0.4 && this.def.attack !== 'dive'));
};
Enemy.prototype.busy = function() { return this.warning > 0 || this.then === 'return'; };

// Every attack starts with a visible charge, so that the player can react
Enemy.prototype.attack = function() {
  this.warning = 0.45;
  Sound.play('charge');
};

Enemy.prototype.dive = function() {
  var p = Game.player, x = this.x + this.w / 2, y = this.y + this.h / 2, side = x < Game.width / 2 ? -1 : 1;
  this.follow([{ x: x, y: y }, { x: x + side * 90, y: y - 70 }, { x: p.centerX(), y: Game.height * 0.45 },
               { x: p.centerX() - side * 40, y: Game.height + 60 }], Math.max(1.5, 2.3 - Game.stage * 0.016), 'return');
};

Enemy.prototype.leave = function() {
  if(this.state === 'stream') return;
  var x = this.x + this.w / 2, y = this.y + this.h / 2;
  this.warning = 0;
  this.follow([{ x: x, y: y }, { x: x, y: y + 50 }, { x: x < 160 ? -60 : 380, y: y }, { x: x < 160 ? -80 : 400, y: -80 }], 1.6, 'gone');
};

Enemy.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  this.reload -= dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;

  if(this.state === 'path') {
    this.pathT += dt / this.pathTime;
    var p = bezier(this.path, Math.min(1, this.pathT));
    this.x = p.x - this.w / 2;
    this.y = p.y - this.h / 2;
    if(this.pathT >= 1) {
      if(this.then === 'gone') { this.board.remove(this); return; }
      if(this.then === 'return') { // back to its place from the top
        this.follow([{ x: this.slot.x, y: -50 }, { x: this.slot.x, y: 0 }, { x: this.slot.x, y: 30 }, this.slot], 1.1, 'hold');
        this.reload = rand(1, 2.5);
      } else {
        this.state = 'hold';
        this.heldAt = this.t;
      }
    }
  } else if(this.state === 'hold') {
    // Ease into the sway, so that the ship does not jump when it arrives
    var sway = Math.min(1, (this.t - this.heldAt) * 1.5);
    this.x = this.slot.x - this.w / 2 + (Math.sin(this.t * 1.1) * 9 + Math.sin(this.t * 2.3 + this.wobble) * 4) * sway;
    this.y = this.slot.y - this.h / 2 + Math.sin(this.t * 1.7 + this.wobble) * 5 * sway;
  } else {
    var s = this.stream;
    this.y += s.speed * dt;
    this.x = clamp(s.x + Math.sin(this.y / 62 + s.phase) * s.amp, 22, Game.width - 22) - this.w / 2;
    if(this.y > Game.height) { this.board.remove(this); return; }
  }

  if(this.warning > 0) {
    this.warning -= dt;
    if(this.warning <= 0) {
      this.warning = 0;
      this.reload = rand(1.2, 2.4);
      if(!Game.run.clearing && !Game.player.gone) {
        ATTACKS[this.def.attack](this, this.board, this.x + this.w / 2, this.y + this.h - 4, bulletSpeed(Game.stage));
        if(this.def.attack !== 'dive') Sound.play('alien_fire');
      }
    }
  }

  var player = this.board.collide(this, OBJECT_PLAYER);
  if(player) {
    player.hit();
    this.hit(60);
  }
};

Enemy.prototype.draw = function(ctx) {
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  if(this.elite) Effects.drawGlow(ctx, '255,205,80', cx, cy, this.w * 2, this.h * 2, 0.5 + 0.15 * Math.sin(this.t * 4));
  if(this.def.spin) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.t * this.def.spin);
    Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, false);
    if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -this.h / 2, this.hitFlash);
    ctx.restore();
  } else {
    Effects.drawSprite(ctx, this.sprite, this.x, this.y, false);
    if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash);
  }
  if(this.warning > 0) {
    var size = 14 + (0.45 - this.warning) * 75;
    Effects.drawGlow(ctx, '255,70,120', cx, this.y + this.h - 4, size, size, 1);
  }
  if(this.maxHealth > 90 && this.health < this.maxHealth) drawBar(ctx, cx - 17, this.y - 6, 34, 3, this.health / this.maxHealth, '#ff6a4d');
};

Enemy.prototype.flash = function() {
  // At most three flashes a second per enemy: faster flashing can trigger seizures
  if(this.lastFlash === undefined || this.t - this.lastFlash >= 0.34) {
    this.hitFlash = 0.1;
    this.lastFlash = this.t;
  }
};

Enemy.prototype.hit = function(damage) {
  if(this.gone) return;
  this.health -= damage || 0;
  this.flash();
  if(this.health > 0) { Sound.play('tick'); return; }
  if(this.board.remove(this)) this.die();
};

Enemy.prototype.die = function() {
  var run = Game.run, board = this.board, cx = this.x + this.w / 2, cy = this.y + this.h / 2, big = this.maxHealth > 90;
  run.addKill(this);
  board.add(new Explosion(cx, cy, big ? 1.4 : 0.9));
  Sound.play('explosion');
  burst(board, cx, cy, ['#FF3333', '#FF9933', '#FFFF33', '#E0E0E0'], big ? 24 : 11, big ? 170 : 120);
  if(big) {
    Game.shake(0.25, 9);
    Game.slowMotion(0.06, 0.1);
    popup('+' + this.points * run.multiplier(), cx, cy, '#ffffff', 14);
  }
  if(this.small) return;
  dropCoins(board, cx, cy, this.elite ? 6 : (big ? 4 : (Math.random() < 0.55 ? 1 : 0)));

  // A power-up comes at a steady pace, never by luck alone
  run.sinceDrop++;
  if(this.elite || run.sinceDrop >= 13 || (run.sinceDrop > 6 && Math.random() < 0.12)) {
    run.sinceDrop = 0;
    board.add(new Pickup(choosePowerup(run), cx, cy));
  }
};

var dropCoins = function(board, x, y, count) {
  for(var i = 0; i < count; i++) board.add(new Pickup('coin', x + rand(-16, 16), y + rand(-12, 12)));
};

// Give what helps now: a life when the player is hurt, firepower when it is low
var choosePowerup = function(run) {
  if(run.lives === 1 && Math.random() < 0.4) return 'life';
  var list = ['rapid', 'shield', 'slow', 'nova'];
  if(run.weapon < 3) list.push('power', 'power', 'power');
  return pick(list);
};

var EnemyMissile = function(x, y, vx, vy, opts) {
  this.w = this.h = 12;
  this.inset = 3;
  this.x = x - 6;
  this.y = y - 6;
  this.vx = vx;
  this.vy = vy;
  this.t = 0;
  this.merge(opts); // { gravity, life, turn }
};
EnemyMissile.prototype = new Sprite();
EnemyMissile.prototype.type = OBJECT_ENEMY_PROJECTILE;
EnemyMissile.prototype.layer = 2; // always on top: this is what the player must see
EnemyMissile.prototype.draw = function(ctx) { Effects.drawOrb(ctx, this.x + 6, this.y + 6); };
EnemyMissile.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.gravity) this.vy += this.gravity * dt;
  this.x += this.vx * dt;
  this.y += this.vy * dt;
  if(this.y > Game.height + 10 || this.y < -160 || this.x < -30 || this.x > Game.width + 30 || (this.life && this.t > this.life)) {
    this.board.remove(this);
    return;
  }
  hurtOrGraze(this);
};

// Touching the ship hurts. Passing close by charges Overdrive, once per shot.
var hurtOrGraze = function(shot) {
  var p = Game.player;
  if(p.gone) return;
  var dx = shot.x + shot.w / 2 - p.centerX(), dy = shot.y + shot.h / 2 - p.centerY();
  if(dx > 34 || dx < -34 || dy > 34 || dy < -34) return;
  if(shot.board.overlap(shot, p)) {
    if(p.safe <= 0) {
      p.hit();
      shot.board.remove(shot);
    }
  } else if(!shot.grazed && p.safe <= 0 && dx * dx + dy * dy < 30 * 30) {
    shot.grazed = true;
    var run = Game.run;
    run.addCharge(4);
    run.score += 20 * run.multiplier();
    Progress.count('graze');
    Sound.play('graze');
    spark(shot.board, shot.x + 6, shot.y + 6, '#aef4ff', dx * 3, dy * 3, 0.3, 3);
    spark(shot.board, shot.x + 6, shot.y + 6, '#ffffff', dx * 4, dy * 2, 0.25, 2);
    if(!Progress.data.hints.graze && run.charge > 8 && Progress.firstTime('graze')) Story.say('graze', true);
  }
};

// Drifts down and bursts into a ring. Shoot it first.
var Mine = function(x, y) {
  this.w = this.h = 20;
  this.x = x - 10;
  this.y = y - 10;
  this.t = 0;
  this.health = 24 * toughness(Game.stage);
  this.optional = true;
};
Mine.prototype = new Sprite();
Mine.prototype.type = OBJECT_ENEMY;
Mine.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  this.y += 62 * dt;
  var player = this.board.collide(this, OBJECT_PLAYER);
  if(player || this.t > 2.6) {
    if(player) player.hit();
    this.board.remove(this);
    for(var i = 0; i < 8; i++) spawnBullet(this.board, this.x + 10, this.y + 10, i * Math.PI / 4, 115);
    Sound.play('alien_fire');
  }
};
Mine.prototype.hit = function(damage) {
  this.health -= damage;
  if(this.health <= 0 && this.board.remove(this)) {
    burst(this.board, this.x + 10, this.y + 10, ['#ff5c93', '#ffffff'], 8, 110);
    Sound.play('explosion');
    Game.run.addCharge(1);
  }
};
Mine.prototype.draw = function(ctx) {
  var r = 7 + Math.sin(this.t * (4 + this.t * 5)) * 1.5; // pulses faster before it bursts
  Effects.drawGlow(ctx, '255,70,120', this.x + 10, this.y + 10, 44, 44, 0.8);
  ctx.fillStyle = '#3b1022';
  ctx.strokeStyle = '#ff5c93';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(this.x + 10, this.y + 10, r, 0, 7);
  ctx.fill();
  ctx.stroke();
};

// A thin line shows where the beam will be, then it fires. owner: the beam stops when it dies.
var Laser = function(x, y, halfWidth, warn, fire, owner) {
  this.x = x - halfWidth;
  this.y = y;
  this.w = halfWidth * 2;
  this.h = Game.height - y;
  this.warn = warn;
  this.fire = this.fireTime = fire;
  this.owner = owner;
  this.beam = true;
};
Laser.prototype = new Sprite();
Laser.prototype.type = OBJECT_ENEMY_PROJECTILE;
Laser.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  if((this.owner && this.owner.gone) || Game.run.clearing) { this.board.remove(this); return; }
  if(this.warn > 0) {
    this.warn -= dt;
    if(this.warn <= 0) Sound.play('alien_fire');
    return;
  }
  this.fire -= dt;
  if(this.fire <= 0) { this.board.remove(this); return; }
  if(!Game.player.gone && this.board.overlap(this, Game.player)) Game.player.hit();
};
Laser.prototype.draw = function(ctx) {
  var cx = this.x + this.w / 2;
  if(this.warn > 0) {
    ctx.fillStyle = 'rgba(255,80,130,0.16)';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.fillStyle = 'rgba(255,120,160,0.9)';
    ctx.fillRect(cx - 0.5, this.y, 1, this.h);
  } else {
    var k = Math.min(1, this.fire / 0.12);
    ctx.fillStyle = 'rgba(255,60,120,0.45)';
    ctx.fillRect(cx - this.w * k, this.y, this.w * 2 * k, this.h);
    ctx.fillStyle = '#ffd9e6';
    ctx.fillRect(cx - this.w * 0.45 * k, this.y, this.w * 0.9 * k, this.h);
  }
};

var Asteroid = function(x) {
  var kind = 1 + Math.floor(Math.random() * 3);
  this.setup('asteroid_' + kind, { optional: true, inset: 8, points: 60, t: Math.random() * 6 });
  this.x = x - this.w / 2;
  this.y = -this.h;
  this.vy = rand(105, 165) + Game.stage * 0.8;
  this.vx = rand(-18, 18);
  this.spin = rand(-1.6, 1.6);
  this.health = 26 * toughness(Game.stage);
};
Asteroid.prototype = new Sprite();
Asteroid.prototype.type = OBJECT_ENEMY;
Asteroid.prototype.flash = Enemy.prototype.flash;
Asteroid.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;
  this.x += this.vx * dt;
  this.y += this.vy * dt;
  var player = this.board.collide(this, OBJECT_PLAYER);
  if(player) { player.hit(); this.hit(999999); return; }
  if(this.y > Game.height) this.board.remove(this);
};
Asteroid.prototype.draw = function(ctx) {
  ctx.save();
  ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
  ctx.rotate(this.t * this.spin);
  Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, false);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -this.h / 2, this.hitFlash);
  ctx.restore();
};
Asteroid.prototype.hit = function(damage) {
  this.health -= damage;
  this.flash();
  if(this.health > 0 || !this.board.remove(this)) return;
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  Game.run.addKill(this);
  burst(this.board, cx, cy, ['#a08c7c', '#6e5f55', '#d8c8b8'], 12, 120);
  Sound.play('explosion');
  if(Math.random() < 0.5) dropCoins(this.board, cx, cy, 1);
};

// Crosses the screen once, unarmed and full of coins
var Treasure = function() {
  this.setup('treasure', { optional: true, inset: 5, points: 1000, t: 0 });
  this.dir = Math.random() < 0.5 ? 1 : -1;
  this.x = this.dir > 0 ? -this.w : Game.width;
  this.y = 200;
  this.health = this.maxHealth = 170 * toughness(Game.stage);
  Sound.play('treasure');
  Story.say('treasure');
};
Treasure.prototype = new Sprite();
Treasure.prototype.type = OBJECT_ENEMY;
Treasure.prototype.flash = Enemy.prototype.flash;
Treasure.prototype.step = function(dt) {
  this.t += dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;
  this.x += this.dir * 56 * dt;
  this.y = 205 + Math.sin(this.t * 2) * 16;
  if(Math.random() < dt * 14) spark(this.board, this.x + this.w / 2, this.y + this.h / 2, '#ffd75e', rand(-20, 20), rand(10, 50), 0.5, 2.5);
  if(this.x < -this.w - 5 || this.x > Game.width + 5) this.board.remove(this);
};
Treasure.prototype.draw = function(ctx) {
  Effects.drawGlow(ctx, '255,205,80', this.x + this.w / 2, this.y + this.h / 2, 110, 110, 0.6);
  Effects.drawSprite(ctx, this.sprite, this.x, this.y, true);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash);
  drawBar(ctx, this.x + 8, this.y - 5, this.w - 16, 3, this.health / this.maxHealth, '#ffd75e');
};
Treasure.prototype.hit = function(damage) {
  this.health -= damage;
  this.flash();
  if(this.health > 0) { Sound.play('tick'); return; }
  if(!this.board.remove(this)) return;
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  Game.run.addKill(this);
  Progress.count('treasure');
  this.board.add(new Explosion(cx, cy, 1.4));
  this.board.add(new Shockwave(cx, cy, '255,205,80'));
  Sound.play('explosion');
  Sound.play('treasure');
  Game.slowMotion(0.1, 0.15);
  Game.shake(0.3, 9);
  dropCoins(this.board, cx, cy, 16);
  popup('JACKPOT!', cx, cy, '#ffd75e', 20);
};

// A faint signal at the edge of the screen. Fly to it to find a log of the lost pilot.
var Beacon = function(log) {
  this.log = log;
  this.t = 0;
  this.w = this.h = 26;
  this.x = Math.random() < 0.5 ? 10 : Game.width - 36;
  this.y = -26;
};
Beacon.prototype = new Sprite();
Beacon.prototype.layer = 1;
Beacon.prototype.step = function(dt) {
  this.t += dt;
  this.y += (this.y < Game.height * 0.55 ? 48 : 22) * dt;
  if(this.y > Game.height) { this.board.remove(this); return; }
  if(!Game.player.gone && Math.hypot(Game.player.centerX() - this.x - 13, Game.player.centerY() - this.y - 13) < 34) {
    this.board.remove(this);
    this.board.add(new Shockwave(this.x + 13, this.y + 13, '140,255,190'));
    Sound.play('powerup');
    Story.found(this.log);
  }
};
Beacon.prototype.draw = function(ctx) {
  var cx = this.x + 13, cy = this.y + 13, ring = (this.t * 0.7) % 1;
  Effects.drawGlow(ctx, '140,255,190', cx, cy, 50, 50, 0.6);
  ctx.strokeStyle = 'rgba(140,255,190,' + (1 - ring) + ')';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 5 + ring * 20, 0, 7);
  ctx.stroke();
  ctx.fillStyle = '#d8ffe9';
  ctx.fillRect(cx - 4, cy - 5, 8, 10);
  ctx.fillStyle = '#1c6b46';
  ctx.fillRect(cx - 2, cy - 3, 4, 2);
  ctx.fillRect(cx - 2, cy + 1, 4, 2);
};

// --- Pickups -----------------------------------------------------------------

var POWERUPS = {
  power:  { text: 'FIREPOWER UP', use: function(run) { run.weapon = Math.min(3, run.weapon + 1); } },
  rapid:  { text: 'RAPID FIRE',   use: function(run) { run.rapid = 8; } },
  shield: { text: 'SHIELD',       use: function(run) { run.shield = Math.min(3, run.shield + 1); } },
  slow:   { text: 'TIME SLOWED',  use: function(run) { run.slow = 5; } },
  life:   { text: 'EXTRA LIFE',   use: function(run) { run.lives = Math.min(run.maxLives, run.lives + 1); } },
  nova:   { text: 'NOVA BLAST',   use: function(run, board, player) {
    board.each(OBJECT_ENEMY_PROJECTILE, function(b) { if(!b.beam) board.remove(b); });
    board.each(OBJECT_ENEMY, function(e) { if(e.y > -20) e.hit(player.damage() * 9); });
    board.add(new Shockwave(player.centerX(), player.centerY(), '90,255,235', 460));
    Game.shake(0.4, 12);
    Sound.play('boom');
  } }
};

// rush: fly to the player at once
var Pickup = function(kind, x, y, rush) {
  this.setup(kind, { t: Math.random() * 6, vx: rand(-40, 40), vy: rand(-90, -30), rush: rush });
  this.kind = kind;
  this.x = x - this.w / 2;
  this.y = y - this.h / 2;
};
Pickup.prototype = new Sprite();
Pickup.prototype.type = OBJECT_POWERUP;
Pickup.prototype.layer = 1;
var coinRow = 0, lastCoin = 0;
Pickup.prototype.step = function(dt) {
  var run = Game.run, p = Game.player;
  this.t += dt;
  this.vx *= 1 - 2 * dt;
  this.vy += (72 - this.vy) * Math.min(1, 2.2 * dt);
  if(!p.gone) {
    var dx = p.centerX() - this.x - this.w / 2, dy = p.centerY() - this.y - this.h / 2, d = Math.hypot(dx, dy);
    var reach = this.kind === 'coin' ? 46 + (Progress.level('magnet') + run.perk('magnet') * 2) * 24 : 62;
    if(this.rush || run.clearing || d < reach) {
      this.pull = Math.min(620, (this.pull || 120) + 900 * dt);
      this.x += dx / (d || 1) * this.pull * dt;
      this.y += dy / (d || 1) * this.pull * dt;
      if(d < 20) { this.collect(run, p); return; }
    }
  }
  if(!this.pull) {
    this.x = clamp(this.x + this.vx * dt, 2, Game.width - this.w - 2);
    this.y += this.vy * dt;
  }
  if(this.y > Game.height) this.board.remove(this);
};
Pickup.prototype.collect = function(run, player) {
  this.board.remove(this);
  if(this.kind === 'coin') {
    coinRow = run.time - lastCoin < 0.45 && run.time >= lastCoin ? coinRow + 1 : 0;
    lastCoin = run.time;
    run.coins++;
    run.score += 10;
    Sound.play('coin', coinRow);
    return;
  }
  var power = POWERUPS[this.kind];
  Sound.play('powerup');
  popup(power.text, player.centerX(), player.y - 14, '#ffffff', 15);
  Progress.count('powerups');
  run.addCharge(6);
  power.use(run, this.board, player);
};
Pickup.prototype.draw = function(ctx) {
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  if(this.kind === 'coin') { // turns around its axis
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(this.t * 4)), 1);
    Effects.drawPicture(ctx, 'coin', -this.w / 2, -this.h / 2);
    ctx.restore();
  } else {
    Effects.drawGlow(ctx, '190,240,255', cx, cy, 58 + Math.sin(this.t * 5) * 6, 58, 0.55);
    Effects.drawPicture(ctx, this.kind, this.x, this.y);
  }
};

// --- Wingman -----------------------------------------------------------------

var Ally = function(offsetX, offsetY) {
  this.setup('fighter_1');
  this.w = this.h = 26;
  this.offsetX = offsetX;
  this.offsetY = offsetY;
  this.reload = 1;
  this.x = Game.width / 2;
  this.y = Game.height;
};
Ally.prototype = new Sprite();
Ally.prototype.layer = 1;
Ally.prototype.draw = function(ctx) {
  ctx.save();
  ctx.translate(this.x, this.y);
  ctx.scale(0.5, 0.5);
  Effects.drawSprite(ctx, 'fighter_1', 0, 0, true);
  ctx.restore();
};
Ally.prototype.step = function(dt) {
  var p = Game.player;
  if(p.gone) return;
  this.x += (p.centerX() - 13 + this.offsetX - this.x) * Math.min(1, 7 * dt);
  this.y += (p.y + this.offsetY - this.y) * Math.min(1, 7 * dt);
  this.reload -= dt;
  if(this.reload <= 0 && !Game.run.clearing) {
    this.reload = 0.4;
    this.board.add(new PlayerMissile(this.x + 13, this.y, 0, p.damage() * 0.5, null, '90,210,255'));
  }
};

// --- Small effects -----------------------------------------------------------

var MAX_PARTICLES = 170, particles = 0;

var Particle = function(x, y, color, vx, vy, life, size) {
  this.x = x;
  this.y = y;
  this.color = color;
  this.vx = vx;
  this.vy = vy;
  this.life = this.maxLife = life;
  this.size = size;
};
Particle.prototype.type = 0;
Particle.prototype.step = function(dt) {
  this.x += this.vx * dt;
  this.y += this.vy * dt;
  this.life -= dt;
  if(this.life <= 0) this.board.remove(this);
};
Particle.prototype.draw = function(ctx) {
  ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
  ctx.fillStyle = this.color;
  ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
  ctx.globalAlpha = 1;
};

var spark = function(board, x, y, color, vx, vy, life, size) {
  if((board.cnt[0] || 0) > MAX_PARTICLES) return;
  board.add(new Particle(x, y, color, vx, vy, life, size));
};
var burst = function(board, x, y, colors, count, speed) {
  if(Effects.reduced) count = Math.ceil(count / 2);
  for(var i = 0; i < count; i++) {
    var angle = Math.random() * Math.PI * 2, v = rand(speed * 0.3, speed);
    spark(board, x, y, pick(colors), Math.cos(angle) * v, Math.sin(angle) * v, rand(0.35, 0.8), rand(2, 4));
  }
};

var Explosion = function(centerX, centerY, scale) {
  this.size = 64 * (scale || 1);
  this.x = centerX;
  this.y = centerY;
  this.t = 0;
};
Explosion.prototype = new Sprite();
Explosion.prototype.step = function(dt) {
  this.t += dt;
  if(this.t >= 0.34) this.board.remove(this);
};
Explosion.prototype.draw = function(ctx) {
  var img = SpriteSheet.sheets['default'], frame = Math.min(11, Math.floor(this.t / 0.34 * 12));
  Effects.drawGlow(ctx, '255,170,80', this.x, this.y, this.size * 1.5, this.size * 1.5, 0.7 * (1 - this.t / 0.34));
  ctx.drawImage(img, frame * 64, 64, 64, 64, this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
};

var Shockwave = function(x, y, rgb, radius) {
  this.x = x;
  this.y = y;
  this.rgb = rgb;
  this.radius = radius || 130;
  this.t = 0;
};
Shockwave.prototype = new Sprite();
Shockwave.prototype.step = function(dt) {
  this.t += dt * 2;
  if(this.t >= 1) this.board.remove(this);
};
Shockwave.prototype.draw = function(ctx) {
  var out = 1 - Math.pow(1 - this.t, 3);
  ctx.strokeStyle = 'rgba(' + this.rgb + ',' + (1 - this.t) + ')';
  ctx.lineWidth = 7 * (1 - this.t) + 1;
  ctx.beginPath();
  ctx.arc(this.x, this.y, out * this.radius, 0, 7);
  ctx.stroke();
};

var Popup = function(text, x, y, color, size) {
  this.text = text;
  this.x = clamp(x, 60, Game.width - 60);
  this.y = y;
  this.color = color;
  this.size = size;
  this.t = 0;
};
Popup.prototype = new Sprite();
Popup.prototype.layer = 2;
Popup.prototype.step = function(dt) {
  this.t += dt;
  if(this.t > 1) this.board.remove(this);
};
Popup.prototype.draw = function(ctx) {
  var pop = this.t < 0.15 ? 0.6 + this.t / 0.15 * 0.6 : Math.max(1, 1.2 - (this.t - 0.15) * 2); // overshoot, then settle
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - this.t) * 3);
  ctx.translate(this.x, this.y - this.t * 22);
  ctx.scale(pop, pop);
  ctx.font = this.size + "px Bangers, Impact, 'Arial Black', sans-serif";
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(5,8,30,0.8)';
  ctx.strokeText(this.text, 0, 0);
  ctx.fillStyle = this.color;
  ctx.fillText(this.text, 0, 0);
  ctx.restore();
};

// Calls a function after some game time
var Delay = function(time, callback) { this.time = time; this.callback = callback; };
Delay.prototype = new Sprite();
Delay.prototype.draw = function() {};
Delay.prototype.step = function(dt) {
  this.time -= dt;
  if(this.time <= 0 && this.board.remove(this)) this.callback();
};

var drawBar = function(ctx, x, y, w, h, part, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(part, 0, 1), h);
};

// --- Background --------------------------------------------------------------

var Starfield = function(speed, opacity, numStars, clear) {
  var S = Game.SCALE, stars = document.createElement("canvas");
  stars.width = Game.width * S;
  stars.height = Game.height * S;
  var starCtx = stars.getContext("2d");
  var offset = 0, time = 0;
  starCtx.scale(S, S);

  if(clear) {
    starCtx.fillStyle = "#04050f";
    starCtx.fillRect(0, 0, Game.width, Game.height);
  }
  for(var i = 0; i < numStars; i++) {
    var size = rand(0.7, speed > 30 ? 2 : 1.3);
    starCtx.globalAlpha = opacity * rand(0.4, 1);
    starCtx.fillStyle = pick(['#ffffff', '#cfe4ff', '#fff1d6']);
    starCtx.fillRect(Math.random() * Game.width, Math.random() * Game.height, size, size * (speed > 60 ? 3 : 1));
  }

  this.draw = function(ctx) {
    ctx.drawImage(stars, 0, offset - Game.height, Game.width, Game.height);
    ctx.drawImage(stars, 0, offset, Game.width, Game.height);
    if(clear) Effects.drawFog(ctx, time); // behind the nearer star layers
  };
  this.step = function(dt) {
    var rate = Game.run && Game.run.overdrive > 0 ? 3 : (Game.run && Game.run.clearing ? 4 : 1);
    time += dt * rate;
    offset = (offset + dt * speed * rate) % Game.height;
  };
};

// --- Heads-up display --------------------------------------------------------

var Hud = function() {
  // Keep clear of the notch
  var box = Game.canvas.getBoundingClientRect();
  var inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top-px')) || 0;
  var top = 10 + Math.max(0, inset - box.top) * Game.width / (box.width || Game.width);
  var shownScore = 0, bump = 0, lastCombo = 0;
  var FONT = "Outfit, 'Segoe UI', Roboto, sans-serif", TITLE = "Bangers, Impact, 'Arial Black', sans-serif";

  this.step = function(dt) {
    var run = Game.run;
    shownScore += (run.score - shownScore) * Math.min(1, dt * 12);
    if(run.score - shownScore < 1) shownScore = run.score;
    if(run.combo > lastCombo) bump = 1;
    lastCombo = run.combo;
    bump = Math.max(0, bump - dt * 6);
    Menus.updateCharge(run);
  };

  this.draw = function(ctx) {
    var run = Game.run, i;
    ctx.save();
    ctx.textBaseline = 'top';

    // Lives
    for(i = 0; i < run.maxLives; i++) {
      ctx.globalAlpha = i < run.lives ? 1 : 0.25;
      heart(ctx, 12 + i * Math.min(17, 95 / run.maxLives), top + 1, i < run.lives ? '#ff4d6d' : '#8a93b8');
    }
    ctx.globalAlpha = 1;

    // Score and coins
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '19px ' + TITLE;
    ctx.fillText(Math.round(shownScore).toLocaleString('en-US'), Game.width / 2 + 12, top - 1);
    Effects.drawPicture(ctx, 'coin', 12, top + 19);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(run.coins, 31, top + 21);

    // Combo, with the time left to keep it going
    if(run.combo >= 3) {
      ctx.textAlign = 'center';
      ctx.font = (14 + bump * 4) + 'px ' + TITLE;
      ctx.fillStyle = run.multiplier() >= 3 ? '#ffd75e' : '#9fe8ff';
      ctx.fillText(run.combo + ' COMBO  x' + run.multiplier(), Game.width / 2 + 12, top + 21 - bump * 2);
      drawBar(ctx, Game.width / 2 - 18, top + 39, 60, 2, run.comboTime / COMBO_TIME, '#9fe8ff');
    }

    // Active power-ups
    var y = top + 40;
    [['rapid', run.rapid, 8], ['slow', run.slow, 5]].forEach(function(p) {
      if(p[1] <= 0) return;
      drawBar(ctx, 12, y, 40, 4, p[1] / p[2], p[0] === 'rapid' ? '#d8f04a' : '#b58cff');
      ctx.font = 'bold 8px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      ctx.fillText(p[0].toUpperCase(), 56, y - 2);
      y += 11;
    });

    // Boss health or wave progress
    var boss = Game.boss;
    if(boss && !boss.gone && boss.board === Game.getBoard(BOARD)) {
      ctx.textAlign = 'center';
      ctx.font = '13px ' + TITLE;
      ctx.fillStyle = '#ffb3c0';
      ctx.fillText(boss.info.name.toUpperCase(), Game.width / 2, top + 48);
      drawBar(ctx, 40, top + 64, Game.width - 80, 5, boss.health / boss.maxHealth, '#ff4d6d');
      ctx.fillStyle = '#04050f';
      for(i = 1; i < boss.info.phases; i++) ctx.fillRect(40 + (Game.width - 80) * i / boss.info.phases - 1, top + 64, 2, 5);
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    var label = run.mode === 'endless' ? 'WAVE ' + run.wave : 'STAGE ' + run.stage;
    ctx.fillText(label, 12, Game.height - 20);
    if(run.mode === 'campaign' && run.waves > 1) {
      for(i = 0; i < run.waves; i++) {
        ctx.fillStyle = i < run.wave - 1 || run.clearing ? '#5fe0ff' : (i === run.wave - 1 ? '#fff' : 'rgba(255,255,255,0.25)');
        ctx.fillRect(66 + i * 13, Game.height - 16, 9, 3);
      }
    }
    ctx.restore();
  };

  function heart(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 6.5, y + 12);
    ctx.bezierCurveTo(x - 4, y + 5, x + 1, y - 3, x + 6.5, y + 2.5);
    ctx.bezierCurveTo(x + 12, y - 3, x + 17, y + 5, x + 6.5, y + 12);
    ctx.fill();
  }
};
