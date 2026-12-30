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
  // Explosions and smoke are painted (art/blast.py): 16 pictures, 4 by 4. They are drawn straight from the file
  blast_1: { sheet: 'images/props/blast_1.webp', w: 64, h: 64, raw: true },
  blast_2: { sheet: 'images/props/blast_2.webp', w: 64, h: 64, raw: true },
  puff: { sheet: 'images/props/puff.webp', w: 48, h: 48, raw: true }
};
// Small objects (art/props.mjs): [name, size on screen, picture size, pictures]. All stages use them, so they stay in memory
var prop = function(name, w, sw, frames) {
  sprites[name] = { sheet: 'images/props/' + name + '.webp', sx: 0, sy: 0, w: w, h: w, sw: sw, sh: sw, frames: frames, lit: true, small: true };
};
[['coin', 16, 40, 8], ['asteroid_1', 46, 92, 24], ['asteroid_2', 38, 76, 24], ['asteroid_3', 54, 108, 24], ['treasure', 58, 132, 6],
 ['mine', 29, 64, 2], ['sickle', 40, 80, 8], ['orb', 28, 56, 8], ['lava', 46, 92, 8], ['portal', 50, 104, 2], ['anchor', 24, 48, 1], ['leg', 48, 96, 2]
].forEach(function(p) { prop(p[0], p[1], p[2], p[3]); });
['power', 'rapid', 'shield', 'slow', 'nova', 'life'].forEach(function(name) { prop(name, 29, 64, 8); });
sprites.treasure.set = 6; // five banking pictures, then the hatch open
// The picture of a loop at time t. rate: pictures a second
var loopFrame = function(name, t, rate) { var n = sprites[name].frames, i = Math.floor(t * rate) % n; return i < 0 ? i + n : i; };
// The same, forwards and backwards
var swayFrame = function(name, t, rate) { var n = sprites[name].frames - 1, i = Math.floor(t * rate) % (n * 2); return i > n ? n * 2 - i : i; };

// Ships, enemies and bosses are pictures of 3D models (see art/fleet.mjs), so they have real light on them.
// A sheet of five shows the craft leaning from left (0) to right (4). Give the size on screen; the picture keeps its shape.
var model = function(name, w, sw, sh, frames) {
  sprites[name] = { sheet: 'images/craft/' + name + '.webp', sx: 0, sy: 0, w: w, h: Math.round(w * sh / sw), sw: sw, sh: sh, frames: frames, lit: true };
};
['ship', 'fighter_1', 'fighter_2', 'fighter_3', 'fighter_4', 'fighter_5', 'fighter_6', 'fighter_7', 'fighter_8', 'fighter_9', 'fighter_10']
  .forEach(function(name, i) {
    // Nine banking frames, three that open for Overdrive. The Pioneer also has one for each gun that slides back
    model(name, i ? 58 : 52, 208, 208, i ? 12 : 14);
    sprites[name].level = 4;
  });
model('pod', 23, 66, 66, 1); // the small gun of the first power-up
[['ship', 42, 176], ['purple', 46, 204], ['bee', 44, 192], ['circle', 43, 191], ['scout', 44, 191], ['heavy', 58, 161],
 ['interceptor', 43, 160], ['spider', 50, 200], ['sniper', 31, 108],
 ['warden', 54, 196], ['carrier', 57, 158], ['echo', 48, 179]].forEach(function(e) {
  // Five banking frames, three to charge, one to fire (also the dive), and the freed ship with green lights
  model('enemy_' + e[0], e[1], e[2], 184, 10);
  sprites['enemy_' + e[0]].set = 10;
  sprites['enemy_' + e[0]].freed = 9;
});
// The drones of the Carrier are small Hornets
sprites.enemy_drone = Object.assign({}, sprites.enemy_scout, { w: 28, h: 27 });
// The spinner turns in the game: level, three to charge, freed
model('enemy_spinner', 47, 194, 184, 5);
sprites.enemy_spinner.set = 10;
sprites.enemy_spinner.freed = 4;
// The heavy: five banking frames, three to charge, two to fire. Then the same ten with its armour gone, then freed.
sprites.enemy_heavy.frames = 21;
sprites.enemy_heavy.freed = 20;
model('wreck', 24, 96, 96, 6);
// Overlord, Dragon, Death Lord, Dark Star, The Void, Poseidon, Arachnis, Inferno, Comet King, Hive Mind
[[150, 465], [174, 506], [192, 629], [164, 512], [172, 548], [162, 493], [182, 560], [168, 513], [156, 472], [200, 584]]
  .forEach(function(b, i) { model('boss_' + (i + 1), b[0], b[1], 520, 1); });
// The Void in layers around its middle: spikes that turn and an iris that opens (four steps each), and the frame (whole, cracked)
[['ring', 192, 560, 4], ['door', 99, 288, 4], ['body', 118, 346, 2]].forEach(function(l) {
  model('boss_5_' + l[0], l[1], l[2], l[2], l[3]);
});
sprites.boss_5_ring.noFlash = true;
// The other bosses in parts: [name, width, picture width and height, where each picture belongs, from the middle of the boss].
// art/render-fleet.mjs prints the numbers. A pair has the left part first, then the right one.
[['boss_1_body', 92.9, 272, 480, [[0, 0], [0, 0]]], ['boss_1_pod', 44, 129, 410, [[-51.6, 3.8], [51.6, 3.8]]], ['boss_1_lid', 25.4, 74, 147, [[-10.5, 14.5], [10.5, 14.5]]],
 ['boss_2_tail', 26.6, 80, 200, [[0.9, -53.9]]], ['boss_2_wing', 77.9, 233, 232, [[-46, -3.4], [46, -3.4]]], ['boss_2_body', 66.4, 199, 296, [[0, 0.5], [0, 0.5]]],
 ['boss_2_head', 48.1, 144, 241, [[0, 46.6], [0, 49.1], [0, 51.3]]],
 ['boss_3_blade', 73.5, 199, 274, [[-57, 23.3], [57, 23.3]]], ['boss_3_body', 142.9, 386, 350, [[0, -13.2], [0, -13.2]]], ['boss_3_skull', 37.8, 102, 210, [[0, 36.7], [0, 42.7], [0, 46.3]]],
 ['boss_4_star', 77.8, 228, 228, [[0, 0], [0, 0], [0, 0]]], ['boss_4_cage', 160.4, 470, 501, [[0, 0]]], ['boss_4_halo', 96.7, 283, 285, [[-1, 0]]], ['boss_4_gun', 65, 190, 422, [[0, 1.7]]],
 // Bosses 30 to 50. The last picture of a body is the freed one
 ['boss_6_tail', 17.8, 56, 178, [[-0.9, -55.1]]], ['boss_6_fin', 71, 224, 213, [[-43.6, -1.5], [43.6, -1.5]]], ['boss_6_body', 58.3, 184, 339, [[0, -4.8], [0, -4.8], [0, -4.8]]],
 ['boss_6_trident', 49.9, 158, 171, [[0, 56.2]]],
 ['boss_7_legs', 177.8, 481, 422, [[-0.1, 4.9], [0.1, 4.9]]], ['boss_7_body', 44, 119, 228, [[0, 30.3], [0, 30.3], [0, 30.3]]], ['boss_7_abdomen', 64.1, 173, 245, [[0, -37.6], [0, -37.6], [0, -37.6]]],
 ['boss_8_body', 165.2, 426, 377, [[0, -10.5], [0, -10.5], [0, -10.5]]], ['boss_8_spikes', 21.4, 55, 283, [[0, -23.2]]], ['boss_8_jaw', 28.1, 72, 144, [[-18.4, 55.6], [18.4, 55.6]]],
 ['boss_9_body', 99.5, 273, 461, [[0, 0], [0, 0], [0, 0]]], ['boss_9_crown', 119.1, 326, 341, [[3.6, 15], [0, 13.2]]], ['boss_9_wing', 50.6, 139, 268, [[-51.3, 25.6], [51.3, 25.6]]],
 ['boss_10_arms', 174.7, 497, 444, [[2.9, 2.6]]], ['boss_10_body', 84.9, 241, 238, [[0, 0.1], [0, 0.1]]], ['boss_10_iris', 43, 122, 119, [[0, -2.4], [0, -2.4]]], ['boss_10_crowd', 184.9, 526, 495, [[-5, 0], [-5, 0]]]
].forEach(function(p) {
  model(p[0], p[1], p[2], p[3], p[4].length);
  sprites[p[0]].at = p[4];
  sprites[p[0]].noFlash = !/body|head|skull|star|abdomen/.test(p[0]);
});
model('button', 28, 139, 128, 5);
var CENTER = 2; // the frame of a craft that flies straight ahead
var levelFrame = function(s) { return s.level || (s.frames > 1 && s !== sprites.enemy_spinner ? CENTER : 0); };
var leanFrame = function(lean, s) { var side = s && s.level || CENTER; return Math.round(clamp(lean, -1, 1) * side) + side; };

var OBJECT_PLAYER = 1,
    OBJECT_PLAYER_PROJECTILE = 2,
    OBJECT_ENEMY = 4,
    OBJECT_ENEMY_PROJECTILE = 8,
    OBJECT_POWERUP = 16;

/**
 * The player's ships. One is unlocked by each boss, and every one shoots differently.
 * shots: [x offset, angle in degrees, damage, kind, delay (part of the reload time), look]. Damage 1 = the first ship's bolt.
 * look: the picture of its shots (Effects.drawShot). A single shot can have its own: [shape, colour].
 * recoil: units that the ship is pushed back. special: its Overdrive (OVERDRIVES). show: what moves on the ship, drawn around its middle.
 */
var GOLD = ['bolt', '255,205,110'];
var SHIPS = [
  { name: 'Pioneer', sprite: 'ship', glow: '70,190,255', reload: 0.20, style: 'Twin bolts', look: 'bolt', recoil: 0.7, special: 'beam', gun: 23,
    text: 'Reliable and small. Easy to dodge with.', shots: [[-13, 0, 1], [13, 0, 1, null, 0.5]] },
  { name: 'Falcon', sprite: 'fighter_1', glow: '90,210,255', reload: 0.20, style: 'Trident', look: 'feather', recoil: 0.8, special: 'trident',
    text: 'Three bolts side by side. Good against rows.', shots: [[0, 0, 1], [-16, 0, .65, null, 0.25], [16, 0, .65, null, 0.25]],
    show: function(ctx, p) { // the wing tips light up
      for(var i = -1; i < 2; i += 2) Effects.drawGlow(ctx, this.glow, i * 25, -9, 16, 24, p.kick * 0.9);
    } },
  { name: 'Viper', sprite: 'fighter_2', glow: '60,255,190', reload: 0.085, style: 'Needle stream', look: 'needle', recoil: 0.4, special: 'beam',
    text: 'A fast stream straight ahead. Aim matters.', shots: [[-5, 0, .5], [5, 0, .5]],
    show: function(ctx, p) { // the barrels get brighter the longer it fires
      for(var i = -1; i < 2; i += 2) Effects.drawGlow(ctx, this.glow, i * 3.5, -15, 10, 26, p.heat);
      Effects.drawGlow(ctx, '255,255,255', 0, -17, 8, 14, p.heat * 0.7);
    } },
  { name: 'Hammer', sprite: 'fighter_3', glow: '255,200,90', reload: 0.27, style: 'Scatter', look: 'slug', recoil: 2, special: 'storm',
    text: 'Five bolts in a fan. Get close for full damage.',
    shots: [[0, 0, 1.5], [-6, -9, .7], [6, 9, .7], [-10, -19, .55], [10, 19, .55]] },
  { name: 'Oracle', sprite: 'fighter_4', glow: '190,130,255', reload: 0.22, style: 'Seekers', look: 'dart', recoil: 0.6, special: 'swarm',
    text: 'Two bolts that hunt, so you can focus on dodging.',
    shots: [[0, 0, 1.1], [-16, -25, .7, 'seek'], [16, 25, .7, 'seek']],
    show: function(ctx, p) { // the gold eye opens and looks at the target
      var t = nearestEnemy(p.board, p.centerX(), p.y), a = t ? Math.atan2(t.x + t.w / 2 - p.centerX(), p.centerY() - t.y - t.h / 2) : 0;
      Effects.drawGlow(ctx, '255,215,120', 0, 1, 15 + 8 * p.kick, 15 + 8 * p.kick, 0.7);
      ctx.fillStyle = '#2a0f45';
      ctx.beginPath();
      ctx.arc(Math.sin(a) * 1.7, 0.8 - Math.cos(a) * 1.7, 1.5, 0, 7);
      ctx.fill();
    } },
  { name: 'Ember', sprite: 'fighter_5', glow: '255,170,90', reload: 0.21, style: 'Wide wings', look: 'blade', recoil: 1, special: 'trident',
    text: 'Covers four lanes at once.', shots: [[-8, 0, 1], [8, 0, 1], [-24, 0, .5, null, 0.25], [24, 0, .5, null, 0.25]] },
  { name: 'Glacier', sprite: 'fighter_6', glow: '130,220,255', reload: 0.30, style: 'Piercing lance', look: 'spear', recoil: 2.6, special: 'beam',
    text: 'One heavy shot that goes through everything.', shots: [[0, 0, 3.4, 'pierce']],
    show: function(ctx, p) { // the rings along the barrel light up one by one while it loads
      var lit = Math.floor((1 - clamp(p.reload / p.reloadTime, 0, 1)) * 4.99);
      for(var i = 0; i < lit; i++) Effects.drawGlow(ctx, '190,240,255', 0, -14 - i * 3.7, 15, 9, 1);
    } },
  { name: 'Phantom', sprite: 'fighter_7', glow: '220,235,255', reload: 0.20, style: 'Weaving waves', look: 'ribbon', recoil: 0.5, special: 'trident',
    text: 'Bolts that swing from side to side.', shots: [[0, 0, 1], [0, 0, .95, 'waveL'], [0, 0, .95, 'waveR']] },
  { name: 'Longbow', sprite: 'fighter_8', glow: '110,170,255', reload: 0.095, style: 'Rail stream', look: 'tracer', recoil: -0.8, special: 'beam',
    text: 'The fastest guns in the fleet. Every sixth shot is stronger.', shots: [[0, 0, .55], [-9, 0, .45], [9, 0, .45]], sixth: ['tracer', '255,255,255'],
    show: function(ctx, p) { // the rails spark
      for(var i = -1; i < 2; i += 2) Effects.drawGlow(ctx, '170,215,255', i * 4, -12 - 14 * (1 - p.kick), 9, 12, p.kick);
    } },
  { name: 'Titan', sprite: 'fighter_9', glow: '90,240,220', reload: 0.25, style: 'Plasma and fan', look: 'plasma', recoil: 1.4, special: 'storm',
    text: 'A piercing core with bolts to both sides.',
    shots: [[0, 0, 2.6, 'pierce'], [-14, -6, .6, null, 0, GOLD], [14, 6, .6, null, 0, GOLD], [-18, -15, .5, null, 0, GOLD], [18, 15, .5, null, 0, GOLD]],
    show: function(ctx, p) { Effects.drawGlow(ctx, this.glow, 0, 0, 24 + 22 * p.kick, 24 + 22 * p.kick, 0.5 + 0.5 * p.kick); } }, // its heart beats
  { name: 'Empress', sprite: 'fighter_10', glow: '225,120,255', reload: 0.22, style: 'Royal guard', look: 'bolt', recoil: 0.8, special: 'swarm', blades: true,
    text: 'Seekers and heavy bolts together.',
    shots: [[-7, 0, 1, null, 0, GOLD], [7, 0, 1, null, 0, GOLD], [-20, -30, .6, 'seek', 0, ['crown', '180,120,255']], [20, 30, .6, 'seek', 0, ['crown', '180,120,255']], [0, 0, .7]] }
];

/** hp 1 = about two bolts from the first ship. attack names are methods in ATTACKS. guns: where they are, sideways from the middle. color: its wreck. */
var ENEMIES = {
  straight:    { sprite: 'enemy_ship',        hp: 1,   points: 100, attack: 'shot',   since: 1, color: '#d8323a' },
  wiggle:      { sprite: 'enemy_bee',         hp: 1,   points: 120, attack: 'dive',   since: 2, color: '#5fae38' },
  ltr:         { sprite: 'enemy_purple',      hp: 1.4, points: 130, attack: 'twin',   since: 3, guns: 10, color: '#9448d0' },
  circle:      { sprite: 'enemy_circle',      hp: 1.2, points: 130, attack: 'aim',    since: 4, color: '#c6d0de' },
  scout:       { sprite: 'enemy_scout',       hp: 1.1, points: 150, attack: 'cross',  since: 6, color: '#f0c22c' },
  heavy:       { sprite: 'enemy_heavy',       hp: 6,   points: 400, attack: 'fan',    since: 9, big: true, guns: 17, color: '#d07a2c' },
  interceptor: { sprite: 'enemy_interceptor', hp: 2,   points: 180, attack: 'burst',  since: 11, color: '#6664e0' },
  spinner:     { sprite: 'enemy_spinner',     hp: 2.4, points: 220, attack: 'ring',   since: 16, spin: 2.5, color: '#3c78e6' },
  spider:      { sprite: 'enemy_spider',      hp: 2.2, points: 220, attack: 'mine',   since: 22, color: '#78829a' },
  sniper:      { sprite: 'enemy_sniper',      hp: 2.6, points: 260, attack: 'laser',  since: 27, color: '#c4a468' },
  // Guests: one of them joins a wave, on a place of its own. own: it does not wait for the director
  warden:      { sprite: 'enemy_warden',      hp: 3,   points: 350, attack: 'none',   since: 31, guest: true, own: true, shield: 2.8, color: '#2a7a80' },
  carrier:     { sprite: 'enemy_carrier',     hp: 7,   points: 500, attack: 'launch', since: 36, guest: true, own: true, big: true, guns: 18, doors: 2, color: '#6a7060' },
  echo:        { sprite: 'enemy_echo',        hp: 4,   points: 450, attack: 'echo',   since: 41, guest: true, own: true, big: true, guns: 22, color: '#dfe4ea' },
  drone:       { sprite: 'enemy_drone',       hp: 0.5, points: 60,  attack: 'cross',  since: Infinity, color: '#f0c22c' }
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
var WARNING = 0.45;   // seconds that every attack glows before it fires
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
  this.freed = 0; // ships that woke up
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
  }
};

Run.prototype.addCharge = function(amount) {
  if(this.overdrive > 0 || this.clearing) return;
  var before = this.charge;
  this.charge = Math.min(100, this.charge + amount * (1 + Progress.level('overdrive') * 0.1 + this.perk('charge') * 0.3));
  if(before < 100 && this.charge >= 100) {
    Sound.play('ready');
    Menus.overdriveReady(true);
    if(Progress.firstTime('overdrive')) popup('OVERDRIVE READY!', Game.width / 2, Game.height * 0.5, '#ffd75e', 22);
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
  Game.boss = Game.shield = null; // not the ones of the last try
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
    board.add(new Ally('falcon', -1));
    if(stage > 20) board.add(new Ally(stage > 25 ? 'button' : 'falcon', 1));
  }
  var level = board.add(new Level(mode === 'endless' ? endlessWave : campaignWave));
  var line = mode === 'campaign' ? Story.cardLine(stage) : '';
  if(line) level.pause = 2.8; // time to read it before anything flies in
  prepareCraft(mode);
  Game.setBoard(4, new Hud());

  Game.paused = false;
  Game.running = true;
  Sound.music(mode === 'campaign' && stage % 5 === 0 ? 'boss' : SECTORS[sectorOf(stage)].music);
  Sound.setIntensity(1);
  Menus.runStarted(Game.run, line);
};

// Tells the effects which craft this stage needs, or the next waves of an endless flight
var prepareCraft = function(mode, index) {
  var names = [], boss = 0;
  var add = function(name) { if(name && sprites[name] && sprites[name].lit && names.indexOf(name) < 0) names.push(name); };
  var addType = function(type) {
    add(ENEMIES[type].sprite);
    if(type === 'carrier') add('enemy_drone');
    if(!Story.freed()) Effects.wreck(ENEMIES[type].color);
  };
  Game.getBoard(BOARD).objects.forEach(function(o) { add(o.sprite); }); // the player and the wingmen
  add('pod');
  if(mode === 'endless') {
    for(var type in ENEMIES) if(ENEMIES[type].since <= Game.stage + 12) addType(type);
    boss = Math.min(10, Math.floor((index || 0) / 6) + 1) * 5;
  } else {
    for(var i = 0, wave; (wave = campaignWave(i)); i++) {
      wave.units.forEach(function(u) { addType(u.type); });
      (wave.reserve || []).forEach(addType);
      boss = wave.boss || boss;
    }
  }
  if(boss) {
    (BOSSES[boss].layers || ['boss_' + boss / 5]).forEach(add);
    addType('scout'); // its drones
  }
  Effects.prepare(names, Story.freed());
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
  Game.player.enter = 0; // in its place at once, so that the countdown shows where it is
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

// Equal steps along an oval. part: 0 to 1 once around, starting on the right. Equal angles would bunch the ships up.
var Oval = function(rx, ry) {
  var length = [0], steps = 96, i, a, b;
  for(i = 1; i <= steps; i++) {
    a = (i - 1) / steps * Math.PI * 2;
    b = i / steps * Math.PI * 2;
    length.push(length[i - 1] + Math.hypot((Math.cos(b) - Math.cos(a)) * rx, (Math.sin(b) - Math.sin(a)) * ry));
  }
  this.at = function(part) {
    var want = (part - Math.floor(part)) * length[steps], n = 1;
    while(n < steps && length[n] < want) n++;
    var angle = (n - 1 + (want - length[n - 1]) / (length[n] - length[n - 1])) / steps * Math.PI * 2;
    return { x: Math.cos(angle) * rx, y: Math.sin(angle) * ry };
  };
};
var RING = new Oval(104, 56), CAROUSEL = new Oval(110, 50);

// count places in one row, centred
var rowOf = function(count, y, row) {
  var list = [];
  for(var i = 0; i < count; i++) list.push({ x: (i - (count - 1) / 2) * 54, y: y, row: row });
  return list;
};
// The same place on the left and on the right
var pairsOf = function(list) {
  var out = [];
  list.forEach(function(p) { out.push({ x: -p[0], y: p[1], row: p[2] }, { x: p[0], y: p[1], row: p[2] }); });
  return out;
};
var around = function(count) {
  var list = [];
  for(var i = 0; i < count; i++) list.push({ part: i / count, row: i % 2 });
  return list;
};

/**
 * The formations. x is measured from the middle of the screen. Ships of the same row are of the same type.
 *   since         first stage
 *   max, heavyMax ships that fit without and with a heavy; no heavyMax: a heavy does not fit
 *   places        (count, heavy) -> list of places, always in balance
 *   move          (place, time) -> where the place is now. All ships share the time, so that they move as one squad.
 *   heavy         place of the heavy
 * Every ship must stay on a screen of 320 x 480 and clear of the others while it moves (see COMBAT-PLAN.md, 3.1).
 */
var FORMATIONS = {
  wall: {
    since: 1, max: 12, heavyMax: 9, heavy: { x: 0, y: 60 },
    places: function(count, heavy) {
      var y = heavy ? 118 : 62;
      return rowOf(Math.min(5, count), y, 0).concat(rowOf(clamp(count - 5, 0, 4), y + 48, 1), rowOf(Math.max(0, count - 9), y + 96, 2));
    },
    move: function(p, t) { return { x: p.x + Math.sin(t * 0.9) * (p.row % 2 ? -9 : 9), y: p.y }; }
  },
  arrow: {
    since: 1, max: 10, heavyMax: 7, heavy: { x: 0, y: 85 },
    places: function(count, heavy) {
      var tip = [{ x: 0, y: 160, row: 0 }];
      if(count % 2 === 0) tip.push({ x: 0, y: 96, row: 1 });
      return tip.concat(pairsOf([[40, 128, 0], [80, 96, 1], [120, 64, 2], [40, 64, 1]])).slice(0, count);
    },
    move: function(p, t) { return { x: p.x + Math.sin(t * 0.8) * 13, y: p.y + Math.sin(t * 1.6) * 4 }; },
    heavyMoves: true
  },
  wings: {
    since: 1, max: 12, heavyMax: 12, heavy: { x: 0, y: 90 },
    places: function(count) {
      return (count % 2 ? [{ x: 0, y: 64, row: 0 }] : []).concat(
        pairsOf([[64, 64, 0], [114, 64, 0], [64, 113, 1], [114, 113, 1], [64, 162, 2], [114, 162, 2]])).slice(0, count);
    },
    move: function(p, t) { return { x: p.x + (p.x > 0 ? 1 : p.x < 0 ? -1 : 0) * Math.sin(t * 1.2) * 10, y: p.y }; }
  },
  stairs: {
    since: 3, max: 10,
    places: function(count) {
      var list = [];
      for(var i = 0; i < count; i++) list.push({ x: -112 + 56 * (i % 5), y: 58 + 18 * (i % 5) + (i > 4 ? 50 : 0), row: i % 5, step: i % 5 });
      return list;
    },
    move: function(p, t) { return { x: p.x, y: p.y + Math.sin(t * 1.7 - p.step * 0.9) * 8 }; }
  },
  ring: {
    since: 6, max: 8, heavyMax: 8, heavy: { x: 0, y: 118 },
    places: around,
    move: function(p, t) { var at = RING.at(p.part + t / 17); return { x: at.x, y: 118 + at.y }; }
  },
  gate: {
    since: 11, max: 11, heavyMax: 10, heavy: { x: 0, y: 60 },
    places: function(count) {
      return (count % 2 ? [{ x: 0, y: 48, row: 0 }] : []).concat(
        pairsOf([[118, 48, 0], [118, 96, 1], [118, 144, 2], [118, 192, 0], [58, 48, 1]])).slice(0, count);
    },
    move: function(p, t) { return { x: p.x + (Math.abs(p.x) > 100 ? (p.x > 0 ? 1 : -1) * Math.sin(t) * 10 : 0), y: p.y }; }
  },
  carousel: {
    since: 16, max: 8,
    places: around,
    move: function(p, t) { var at = CAROUSEL.at(p.part + t / 9); return { x: at.x, y: 112 + at.y }; }
  }
};

// One plain shot for a group attack. tilt: 0 = straight down, above 0 = towards the middle of the screen
var squadShot = function(tilt, speed) {
  var move = function(e, b, x, y, v) { 
    var angle = Math.PI / 2 - (x < Game.width / 2 ? tilt : -tilt);
    spawnBullet(b, x, y, angle, v * speed);
    // From stage 15 the darts fire twice. The second shot follows in the same lane
    if(e.def.attack === 'shot' && Game.stage >= 15) spawnBullet(b, x - Math.cos(angle) * 19, y - Math.sin(angle) * 19, angle, v * speed);
  };
  move.shots = 1;
  return move;
};
var STRAIGHT = squadShot(0, 0.9), INWARD = squadShot(0.24, 0.95), CROSS = squadShot(0.55, 0.95);
var SMALL_FAN = function(e, b, x, y, v) {
  for(var i = -1; i <= 1; i++) spawnBullet(b, x, y, Math.PI / 2 + i * 0.3, v * 0.9);
};
SMALL_FAN.shots = 3;

/**
 * The attack of each formation. ships: [{ e, x, y, row }] that hold their place, without the heavy.
 * Returns [{ e, at, move }]: who fires, and when. At least one lane stays silent.
 */
var SQUAD_ATTACKS = {
  arrow: function(ships) { // a volley from the tip outwards
    var silent = pick([-80, -40, 40, 80]);
    return ships.filter(function(s) { return s.x !== silent; }).map(function(s) { return { e: s.e, at: (160 - s.y) / 32 * 0.14, move: STRAIGHT }; });
  },
  wall: function(ships) { // one row after the other, each with a hole
    var list = [], rows = 1 + (Game.stage > 10) + (Game.stage > 30);
    [2, 1, 0].forEach(function(row) {
      var line = ships.filter(function(s) { return s.row === row; });
      if(line.length < 2 || rows <= 0) return;
      line.splice(Math.floor(Math.random() * line.length), 1);
      line.forEach(function(s) { list.push({ e: s.e, at: list.wave || 0, move: STRAIGHT }); });
      list.wave = (list.wave || 0) + 0.8;
      rows--;
    });
    return list;
  },
  wings: function(ships) { // one wing, then the other
    var first = pick([-1, 1]), n = {};
    return ships.filter(function(s) { return s.x !== 0; }).map(function(s) {
      var side = s.x > 0 ? 1 : -1;
      n[side] = (n[side] || 0) + 1;
      return { e: s.e, at: (side === first ? 0 : 1) + n[side] * 0.1, move: INWARD };
    });
  },
  ring: function(ships) { // around the clock
    var from = Math.floor(Math.random() * ships.length);
    return ships.map(function(s, i) { return { e: s.e, at: ((i - from + ships.length) % ships.length) * 0.17, move: STRAIGHT }; }).slice(0, 7);
  },
  stairs: function(ships) { // a sweep from one side to the other: walk behind it
    var back = Math.random() < 0.5;
    return ships.map(function(s) { return { e: s.e, at: (back ? 4 - s.row : s.row) * 0.24 + (s.y > 135 ? 0.05 : 0), move: STRAIGHT }; });
  },
  gate: function(ships) { // the columns shoot across the middle, from the top down
    var list = [];
    ships.forEach(function(s) {
      if(Math.abs(s.x) < 100) return;
      list.push({ e: s.e, at: (s.y - 48) / 48 * 0.3, move: CROSS });
    });
    return list;
  },
  carousel: function(ships, squad) { // only the lowest ship fires, one after the other
    var list = [];
    for(var k = 0; k < 3; k++) {
      var at = k * 1.15, best = null, least = 2;
      ships.forEach(function(s) {
        var part = squad.places[s.e.place].part + (squad.t + at + WARNING) / 9, off = Math.abs(part - Math.floor(part) - 0.25);
        if(off < least) { least = off; best = s; }
      });
      if(best) list.push({ e: best.e, at: at, move: SMALL_FAN });
    }
    return list;
  }
};

// The ships of one formation. The level moves its clock.
var Squad = function(name, count, heavy, flip) {
  this.form = FORMATIONS[name];
  this.name = name;
  this.t = 0;
  this.flip = flip ? -1 : 1;
  this.places = this.form.places(count, heavy);
  this.entry = 0;
};
Squad.prototype.at = function(place) {
  if(place === 'guest') { // in front of the others. In the Gate it stands in the opening
    var low = this.name === 'gate' ? 74 : Math.max.apply(null, this.places.map(function(p) { return p.y; }));
    return { x: Game.width / 2 + Math.sin(this.t * 0.7) * (this.name === 'gate' ? 18 : 44), y: Math.min(low + 46, 212) + (Game.height - 480) * 0.16 };
  }
  var form = this.form, still = place === 'heavy' && !form.heavyMoves;
  var p = still ? form.heavy : form.move(place === 'heavy' ? form.heavy : this.places[place], this.t);
  // Taller screens have room below: move away from the hearts and the pause button
  return { x: Game.width / 2 + p.x * this.flip, y: p.y + (Game.height - 480) * 0.16 };
};
// A new ship for a place. index sets the side it comes from.
Squad.prototype.unit = function(type, place, index, delay) {
  var slot = this.at(place), left = index % 2 === 0, middle = Game.width / 2;
  if(place === 'guest') return { type: type, squad: this, place: place, slot: slot, from: { x: middle, y: -70 }, via: { x: left ? 40 : 280, y: 120 }, delay: delay };
  if(place === 'heavy') return { type: type, squad: this, place: place, slot: slot, from: { x: middle, y: -70 }, via: { x: middle, y: 40 }, delay: delay };
  return {
    type: type, squad: this, place: place, slot: slot, delay: delay,
    from: this.entry === 0 ? { x: left ? -40 : Game.width + 40, y: 230 } : { x: this.entry === 1 ? slot.x : middle, y: -50 },
    via: this.entry === 0 ? { x: left ? 250 : 70, y: 260 } : this.entry === 1 ? { x: slot.x, y: 210 } : { x: left ? 20 : 300, y: 180 }
  };
};

// The formation of a wave. A new one is shown in the second wave of its first stage.
var chooseFormation = function(stage, w, random, heavy, count) {
  var names = Object.keys(FORMATIONS).filter(function(n) { return FORMATIONS[n].since <= stage; });
  var fits = function(n) { return (!heavy || FORMATIONS[n].heavyMax) && (n !== 'gate' || count >= 7); };
  if(Game.run && Game.run.mode === 'endless') return pick(names.filter(fits));

  // One order per stage. The heavy comes in the last wave and takes the last formation that has room for it.
  var order = seeded(stage * 131 + 7);
  var sorted = names.map(function(n) { return [order(), n]; }).sort(function(a, b) { return a[0] - b[0]; }).map(function(p) { return p[1]; });
  var last = sorted.filter(function(n) { return FORMATIONS[n].heavyMax; }).pop();
  if(heavy === 'carrier' && stage > 45) return sorted.filter(function(n) { return FORMATIONS[n].heavyMax; })[0]; // the wave before the last one
  if(heavy) return last;
  var fresh = names.filter(function(n) { return FORMATIONS[n].since === stage && stage > 1; })[0];
  if(fresh && w === 1) return fresh;
  sorted = sorted.filter(function(n) { return n !== fresh && (stage < 9 || n !== last); });
  for(var i = 0; i < sorted.length; i++) {
    var name = sorted[(w + i) % sorted.length];
    if(fits(name)) return name;
  }
  return 'wall';
};

// The enemy types of a stage: the newest one is always there, so that each arrival is noticed
var rosterFor = function(stage, random) {
  var known = Object.keys(ENEMIES).filter(function(t) { return ENEMIES[t].since <= stage && t !== 'heavy' && !ENEMIES[t].guest; });
  var newest = known[known.length - 1], list = [newest];
  var recent = known.slice(-5, -1);
  while(recent.length && list.length < 3) list.push(recent.splice(Math.floor(random() * recent.length), 1)[0]);
  return list;
};

var REST = [1.5, 1.2, 0.85, 0.5, 0.2]; // seconds between two attack cards, by sector

// One wave of ships that fly in, hold a formation and take turns to attack
var formationWave = function(stage, w, random, opts) {
  opts = opts || {};
  var roster = rosterFor(stage, random), units = [];
  var count = Math.min(12, 5 + Math.floor(stage / 9) + w);
  var name = opts.formation || chooseFormation(stage, w, random, opts.heavy, count), form = FORMATIONS[name];
  // With a heavy the middle is taken, so the ships come in pairs
  if(opts.heavy && count % 2 && (name === 'wings' || name === 'gate')) count++;
  var first = Math.min(count, opts.heavy ? form.heavyMax : form.max);
  var squad = new Squad(name, first, opts.heavy, name === 'stairs' && random() < 0.5);
  squad.entry = Math.floor(random() * 3);
  squad.places.forEach(function(p, i) { units.push(squad.unit(roster[p.row % roster.length], i, i, i * 0.16)); });
  if(opts.elite) { // the ship in front of the middle leads
    units.reduce(function(best, u) { return u.slot.y - Math.abs(u.slot.x - Game.width / 2) > best.slot.y - Math.abs(best.slot.x - Game.width / 2) ? u : best; }).elite = true;
  }
  if(opts.heavy) units.push(squad.unit(opts.heavy === 'carrier' ? 'carrier' : 'heavy', 'heavy', 0, 0.5));
  if(opts.guest) units.push(squad.unit(name === 'gate' ? 'warden' : opts.guest, 'guest', w, 1.2)); // the Echo needs the whole width
  units.sort(function(a, b) { return a.delay - b.delay; });
  // Ships that do not fit wait outside and fill the gaps later
  var reserve = [];
  for(var i = first; i < count; i++) reserve.push(roster[i % roster.length]);
  return {
    units: units, squad: squad, reserve: reserve, limit: 26 + reserve.length, hold: 0,
    // every: the rest after a card
    every: REST[sectorOf(stage)] * (opts.calm ? 1.35 : 1) / (1 + heat() * 0.05),
    tokens: Math.min(7, 2 + Math.floor(stage / 8)) + Math.floor(heat() / 5)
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
// Which newcomer joins this wave. Each one is met in a wall, a formation that the player knows, and comes back once in that stage.
// Later one joins every second wave, and the last four stages bring back all of them.
var guestAt = function(stage, index, total) {
  if(stage < 31 || index === 0) return null;
  var last = index === total - 1, guests = stage < 41 ? ['warden'] : ['warden', 'echo'];
  if(stage > 45) return last ? null : index === total - 2 ? 'carrier' : guests[index % 2];
  if(stage === 36) return index === 1 ? 'carrier' : null;
  if(stage === 31 || stage === 41) return index === 1 || index === 3 && !last ? guests[guests.length - 1] : null;
  if(last) return stage > 36 && stage % 2 === 0 ? 'carrier' : null;
  if(stage === 44 && index > 1) return null; // full of elites already
  return (stage + index) % 2 ? guests[(stage + index >> 1) % guests.length] : null;
};
var campaignWave = function(index) {
  var stage = Game.stage, random = seeded(stage * 7919 + index * 101), slot = stage % 5;
  if(slot === 0) return index === 0 ? { units: [], boss: stage, limit: Infinity, hold: 0, every: 9, tokens: 0 } : null;

  var total = stage === 1 ? 3 : Math.min(6, 3 + Math.floor((stage + 2) / 10) + (slot === 4 ? 1 : 0));
  if(index >= total) return null;
  var wave;
  if(slot === 3 && index === 1 && stage > 5) wave = asteroidWave(stage);
  else if((slot === 2 || slot === 3) && index === (slot === 2 ? 1 : 2)) wave = streamWave(stage, random);
  else {
    var last = index === total - 1, guest = guestAt(stage, index, total);
    wave = formationWave(stage, index, random, {
      calm: index === 0,
      formation: stage === 1 ? ['wall', 'arrow', 'wings'][index] : guest && index === 1 && (stage === 31 || stage === 36 || stage === 41) ? 'wall' : null,
      heavy: guest === 'carrier' ? guest : last && stage >= 9,
      guest: guest === 'carrier' ? null : guest,
      elite: slot === 4 && index >= 1
    });
  }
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
    formationWave(level, 1 + index % 3, random, {
      heavy: level >= 36 && kind === 5 && random() < 0.5 ? 'carrier' : level >= 9 && kind === 5, elite: kind === 3,
      guest: kind === 3 || kind === 1 ? level >= 41 && random() < 0.5 ? 'echo' : level >= 31 ? 'warden' : null : null
    });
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
  this.plan = []; // attacks of the current card: { e, at, move }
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
  if(run.mode === 'endless' && this.index % 6 === 1) { // the last boss is gone: get the next one ready
    prepareCraft('endless', this.index);
    Game.player.hurtSide = 0;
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
    if(this.pause < 0.6 && !Game.player.leaving) Game.player.leaving = 0.001; // off to the next stage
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
  if(this.wave.squad) this.wave.squad.t += dt * (run.slow > 0 ? 0.45 : 1);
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
    popup('GREEN SIGNAL!', Game.width / 2, Game.height * 0.36, '#8dffbd', 20);
  }

  var waiting = [], busy = 0, left = 0, last;
  board.each(OBJECT_ENEMY, function(e) {
    if(e.optional) return;
    left++;
    last = e;
    if(!e.canAttack) return;
    if(e.canAttack()) waiting.push(e); else if(e.busy()) busy++;
  });
  if(left === 1 && last.shield && !this.queue.length) last.shield.alone = true; // nobody left to protect
  this.direct(dt * (run.slow > 0 ? 0.45 : 1), waiting, busy);

  var reserve = this.wave.reserve;
  if(this.t > this.wave.limit && !this.leaving) {
    this.leaving = true;
    if(reserve) reserve.length = 0;
    board.each(OBJECT_ENEMY, function(e) { if(e.leave) e.leave(); });
  }
  if(reserve && reserve.length && !this.queue.length && this.reinforce(reserve)) return;
  if(left === 0 && !this.queue.length && this.t >= this.wave.hold) {
    this.pause = 0.9;
    if(run.mode === 'endless' && (this.index + 1) % 3 === 0) {
      this.pause = 0.3;
      Menus.choosePerk(run);
    }
  }
};

/**
 * The director. It plays one attack card at a time and rests in between, so that every danger has a beginning and an end.
 *   squad   the attack of the formation
 *   pair    two divers from both sides
 *   cover   one ship closes a part of the screen, another one aims
 *   solo    single ships, each with its own attack
 */
Level.prototype.direct = function(dt, waiting, busy) {
  var run = Game.run, wave = this.wave, self = this;
  this.plan = this.plan.filter(function(a) {
    a.at -= dt;
    if(a.at > 0) return !a.e.gone;
    if(!a.e.gone && a.e.ready()) a.e.attack(a.move);
    return false;
  });
  if(this.plan.length || run.clearing || Game.player.gone) return;
  this.attackIn -= dt;
  if(this.attackIn > 0 || !waiting.length || busy >= wave.tokens) return;

  var card = wave.squad ? this.chooseCard(waiting) : null;
  this.plan = card || this.solo(waiting, wave.tokens - busy);
  // Never plan more than fits in the air
  var shots = 0;
  this.plan = this.plan.filter(function(a) {
    var n = (a.move || ATTACKS[a.e.def.attack]).shots;
    if(!roomFor(self.board, shots + n)) return false;
    shots += n;
    return true;
  });
  this.attackIn = wave.every * rand(0.85, 1.15);
  if(run.hurtAt !== undefined && run.time - run.hurtAt < 2) this.attackIn *= 2; // time to recover
};
Level.prototype.solo = function(waiting, free) {
  var count = Math.min(free, this.wave.squad ? [1, 1, 2, 3, 4][sectorOf(Game.stage)] : 1), list = [];
  for(var i = 0; i < count && waiting.length; i++) {
    list.push({ e: waiting.splice(Math.floor(Math.random() * waiting.length), 1)[0], at: i * 0.35 });
  }
  return list;
};
Level.prototype.chooseCard = function(waiting) {
  var squad = this.wave.squad, stage = Game.stage, roll = Math.random(), ships = [];
  if(stage === 1 && this.index === 0) return null; // the very first wave: single shots only
  var by = function(attacks) { return waiting.filter(function(e) { return attacks.indexOf(e.def.attack) >= 0; }); };

  // From stage 38 two snipers fire at once. There are always at least 70 units between the beams
  var snipers = stage >= 38 ? by(['laser']) : [];
  if(snipers.length > 1 && Math.random() < 0.4) {
    snipers.sort(function(a, b) { return a.x - b.x; });
    var last = snipers[snipers.length - 1];
    if(last.x - snipers[0].x >= 98) return [{ e: snipers[0], at: 0 }, { e: last, at: 0 }];
  }

  if(roll < (stage < 4 ? 0.35 : 0.5)) {
    this.board.each(OBJECT_ENEMY, function(e) {
      if(e.squad !== squad || typeof e.place === 'string' || !e.ready()) return;
      var p = squad.places[e.place];
      ships.push({ e: e, x: p.x, y: p.y, row: p.row });
    });
    ships.sort(function(a, b) { return a.e.place - b.e.place; });
    if(ships.length >= 4) return SQUAD_ATTACKS[squad.name](ships, squad);
  } else if(roll < 0.65) {
    var divers = by(['dive', 'cross']), middle = Game.width / 2;
    var left = divers.filter(function(e) { return e.x + e.w / 2 < middle; }), right = divers.filter(function(e) { return e.x + e.w / 2 >= middle; });
    if(stage >= 4 && left.length && right.length) return [{ e: pick(left), at: 0 }, { e: pick(right), at: 0.5 }];
  } else if(roll < 0.8) {
    var gunners = by(['burst', 'laser', 'aim']), zoners = by(['ring', 'mine']);
    if(gunners.length && zoners.length) return [{ e: pick(zoners), at: 0 }, { e: pick(gunners), at: 0.5 }];
  }
  return null;
};

// Half of the squad is gone: the waiting ships take the empty places
Level.prototype.reinforce = function(reserve) {
  var squad = this.wave.squad, taken = {}, alive = 0, free = [], self = this;
  this.board.each(OBJECT_ENEMY, function(e) {
    if(e.squad !== squad || typeof e.place === 'string') return;
    taken[e.place] = true;
    alive++;
  });
  if(alive > squad.places.length / 2) return false;
  squad.places.forEach(function(p, i) { if(!taken[i]) free.push(i); });
  reserve.splice(0, free.length).forEach(function(type, i) {
    self.queue.push(squad.unit(type, free[i], i, self.t + i * 0.16));
  });
  return true;
};

// --- The player --------------------------------------------------------------

var ENTER = 0.8;
var PlayerShip = function() {
  var ship = this.ship = SHIPS[Progress.data.ship];
  this.setup(ship.sprite);
  this.x = Game.width / 2 - this.w / 2;
  this.y = Game.height - 105;
  // Only the middle of the ship can be hit. Near misses are part of the game.
  this.inset = (Math.min(this.w, this.h) - 14) / 2;
  this.reload = this.reloadTime = 0.7;
  this.safe = 1.5;
  this.lean = this.vx = this.vy = this.slowed = 0;
  this.side = 1;
  this.late = [];   // shots of this volley that leave a moment later
  this.muzzles = []; // guns that have just fired: { x, t }
  this.volleys = 0;
  this.kick = 0;    // 1 right after a shot
  this.heat = 0;    // 1 after three seconds of fire
  this.open = 0;    // 1 while the ship is open for Overdrive
  this.pod = 0;     // 1 when the small guns are out
  this.rise = 0;    // -1 flying down, 1 flying up
  this.tilt = 0;    // 1 right after a hit
  this.hurtSide = 0; // the side that was hit in this stage: -1, 1
  this.enter = ENTER; // flies in from below. Only the picture: the ship can be steered at once
  this.leaving = 0; // seconds since it left for the next stage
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
  var run = Game.run, keys = Game.keys, drag = Game.drag, oldX = this.x, oldY = this.y;
  run.step(dt);
  if(this.hitFlash > 0) this.hitFlash -= dt;
  if(this.safe > 0) this.safe -= dt;
  if(this.slowed > 0) this.slowed -= dt;
  this.animate(dt);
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
  if(dt > 0) {
    this.lean += (clamp((this.x - oldX) / dt / 260, -1, 1) - this.lean) * Math.min(1, dt * 12);
    this.rise += (clamp((oldY - this.y) / dt / 200, -1, 1) - this.rise) * Math.min(1, dt * 10);
  }

  if(Math.random() < dt * (34 + 14 * this.rise)) {
    spark(this.board, this.centerX() + rand(-4, 4), this.y + this.h - 5 + this.shift(), pick(['#00f2fe', '#4facfe', '#ffffff']),
          rand(-8, 8), rand(120, 170), rand(0.2, 0.4), rand(1.5, 3));
  }

  if(run.overdrive > 0) { this.overdrive(dt); return; }
  this.reload -= dt;
  for(var i = 0; i < this.late.length; i++) {
    if((this.late[i].at -= dt) > 0) continue;
    if(!run.clearing) this.fire(this.late[i].shot, this.late[i].damage);
    this.late.splice(i--, 1);
  }
  if(this.reload <= 0 && !run.clearing && (keys.fire || Game.mobile || drag.active)) this.shoot();
};

// Everything on the ship that moves by itself
PlayerShip.prototype.animate = function(dt) {
  var run = Game.run, self = this;
  this.kick = Math.max(0, this.kick - dt / 0.12);
  this.heat = clamp(this.heat + (this.kick > 0 ? dt / 3 : -dt), 0, 1);
  this.tilt = Math.max(0, this.tilt - dt / 0.5);
  this.enter = Math.max(0, this.enter - dt);
  if(this.leaving) this.leaving += dt;
  this.pod += ((run.weapon > 0 ? 1 : 0) - this.pod) * Math.min(1, dt * 9);
  this.open = clamp(this.open + (run.overdrive > 0 ? dt / 0.14 : -dt / 0.3), 0, 1);
  this.muzzles = this.muzzles.filter(function(m) { return (m.t -= dt) > 0; });
  if(this.near && (this.near.t -= dt) <= 0) this.near = null;
  if(this.hurtSide && Math.random() < dt * 30) { // damage that stays until the next stage
    spark(this.board, this.centerX() + this.hurtSide * rand(11, 17), this.centerY() + 8 + this.shift(), pick(['#ffb25c', '#ffe3a8']), self.hurtSide * rand(0, 14), rand(70, 130), rand(0.35, 0.65), rand(2.2, 3.6));
  }
};
// How far below its place the ship is drawn: arriving, leaving, pushed back by its guns
PlayerShip.prototype.shift = function() {
  var in_ = this.enter / ENTER;
  return Math.pow(in_, 1.6) * 135 - this.leaving * this.leaving * 1500 + this.kick * this.ship.recoil;
};

PlayerShip.prototype.shoot = function() {
  var run = Game.run, x = this.centerX(), y = this.y + 6, damage = this.damage(), ship = this.ship, self = this;
  this.reload = this.reloadTime = ship.reload / (1 + Progress.level('rate') * 0.06) / (run.rapid > 0 ? 1.7 : 1) / (1 + run.perk('rate') * 0.15);
  this.volleys++;
  ship.shots.forEach(function(s) {
    if(s[4]) self.late.push({ at: self.reload * s[4], shot: s, damage: damage }); else self.fire(s, damage);
  });
  // Each power pickup adds a pair of bolts at the wing tips
  for(var level = 1; level <= run.weapon; level++) {
    var dx = 12 + level * 7;
    this.board.add(new PlayerMissile(x - dx, y + 8, -level * 2, damage * 0.4, null, ship.glow));
    this.board.add(new PlayerMissile(x + dx, y + 8, level * 2, damage * 0.4, null, ship.glow));
  }
  if(run.perk('seekers')) {
    this.side = -this.side;
    this.board.add(new PlayerMissile(x + this.side * 14, y + 10, this.side * 40, damage * 0.4 * run.perk('seekers'), 'seek', ship.glow, 'dart'));
  }
  Sound.play('fire');
};
PlayerShip.prototype.fire = function(s, damage) {
  var ship = this.ship, look = s[5] || [ship.look, ship.glow], strong = ship.sixth && s === ship.shots[0] && this.volleys % 6 === 0;
  if(strong) { look = ship.sixth; damage *= 1.5; }
  var bolt = this.board.add(new PlayerMissile(this.centerX() + s[0], this.y + 6, s[1], damage * s[2], s[3], look[1], look[0]));
  if(strong) bolt.size = 1.35;
  if(ship.gun) bolt.from = (ship.gun - Math.abs(s[0])) * Math.sign(s[0]); // leaves the gun and slides into its lane
  this.kick = 1;
  this.muzzles.push({ x: s[0] + (bolt.from || 0), t: 0.07, side: Math.sign(s[0]), rgb: look[1] });
};

// --- Overdrive ---------------------------------------------------------------

/**
 * Four versions. All are made to do the same damage in the same time (see COMBAT-PLAN.md 5.3), so that none is simply better.
 * step(p, dt, damage, top): damage is what the beam does in this frame. Nothing can touch the ship while it lasts.
 */
var OVERDRIVE_POWER = 34; // damage per second, in bolts of the first ship
// Hits everything between two sides, and wipes the shots there
var sweep = function(board, x, half, top, damage) {
  board.each(OBJECT_ENEMY, function(e) {
    if(e.y < top && e.y + e.h > 0 && e.x < x + half && e.x + e.w > x - half) e.hit(damage, x);
  });
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    if(!b.beam && b.y < top && b.x < x + half + 2 && b.x + b.w > x - half - 2) board.remove(b);
  });
};
var OVERDRIVES = {
  beam: { name: 'Beam', step: function(p, dt, damage, top) { sweep(p.board, p.centerX(), 26, top, damage); },
    draw: function(ctx, p, y, time) { Effects.drawBeam(ctx, p.centerX(), y, time, p.ship.glow, 1); } },
  // Three narrow beams that open and close
  trident: { name: 'Trident', gap: function(time) { return 7 + 24 * (1 - Math.cos(time * 3.2)); }, step: function(p, dt, damage, top) {
      var gap = this.gap(Game.run.overdrive);
      for(var i = -1; i < 2; i++) sweep(p.board, p.centerX() + i * gap, 15, top, damage * 0.35);
    }, draw: function(ctx, p, y, time) {
      var gap = this.gap(time);
      for(var i = -1; i < 2; i++) Effects.drawBeam(ctx, p.centerX() + i * gap, i ? y + 10 : y, time, p.ship.glow, 0.42);
    } },
  // A cone that is strongest close to the ship. The ships in it share its power, or it would be the best one against crowds
  storm: { name: 'Storm', wide: 0.3, step: function(p, dt, damage, top) {
      var x = p.centerX(), wide = this.wide, board = p.board;
      var inside = function(o) { return o.y < top && o.y + o.h > 0 && Math.abs(o.x + o.w / 2 - x) < 18 + (top - o.y - o.h / 2) * wide + o.w / 2; };
      var hit = [];
      board.each(OBJECT_ENEMY, function(e) { if(inside(e)) hit.push(e); });
      damage /= Math.pow(hit.length, 0.72);
      hit.forEach(function(e) { e.hit(damage * clamp(1.72 - (top - e.y - e.h) / 420, 0.65, 1.6), clamp(x, e.x, e.x + e.w)); });
      board.each(OBJECT_ENEMY_PROJECTILE, function(b) { if(!b.beam && inside(b)) board.remove(b); });
    }, draw: function(ctx, p, y, time) { Effects.drawStorm(ctx, p.centerX(), y, time, p.ship.glow, this.wide); } },
  // Eight seekers at a time
  swarm: { name: 'Swarm', every: 0.32, step: function(p, dt, damage) {
      p.swarmIn = (p.swarmIn || 0) - dt;
      if(p.swarmIn <= 0) {
        p.swarmIn += this.every;
        var more = Game.boss ? 1 : 1.15; // against waves, some seekers arrive when their target is already gone
        for(var i = 0; i < 8; i++) {
          var side = i - 3.5, m = p.board.add(new PlayerMissile(p.centerX() + side * 5, p.y + 14 + Math.abs(side) * 2, side * 24, p.damage() * OVERDRIVE_POWER * this.every / 8 * more, 'seek', p.ship.glow, 'dart'));
          m.turn = 15;
          if(i < 5 && Game.boss && !Game.boss.gone && !Game.boss.locked) m.target = Game.boss; // most go for a boss, the others for its helpers
          else m.place = i >> 1; // two for each target
        }
        p.kick = 1;
        Sound.play('swarm');
      }
      p.board.each(OBJECT_ENEMY_PROJECTILE, function(b) { // it has no beam that wipes shots away, so it clears the air around the ship
        if(!b.beam && Math.hypot(b.x - p.centerX(), b.y - p.centerY()) < 60) p.board.remove(b);
      });
    }, draw: function(ctx, p, y, time) { Effects.drawGlow(ctx, p.ship.glow, p.centerX(), p.centerY(), 120 + 30 * p.kick, 120 + 30 * p.kick, 0.8 * Math.min(1, time / 0.25)); } }
};

PlayerShip.prototype.startOverdrive = function() {
  var run = Game.run, board = this.board, coins = 0;
  if(this.gone || run.charge < 100 || run.overdrive > 0 || run.clearing) return;
  run.charge = 0;
  run.overdrive = run.overdriveTime = 4 + Progress.level('overdrive') * 0.4;
  this.late.length = 0;
  this.swarmIn = 0;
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
  var run = Game.run, time = Math.min(dt, run.overdrive); // the last frame counts only as long as it lasts
  this.safe = Math.max(this.safe, 0.6);
  OVERDRIVES[this.ship.special].step(this, time, this.damage() * OVERDRIVE_POWER * time, this.y);
  run.overdrive -= dt;
  if(run.overdrive > 0) return;
  Sound.setIntensity(Game.boss && !Game.boss.gone ? Game.boss.mood() : 1);
  Sound.play('vent'); // the ship closes and lets off its heat
  for(var i = -1; i < 2; i += 2) for(var k = 0; k < (Effects.reduced ? 1 : 3); k++) {
    var puff = this.board.add(new Smoke(this.centerX() + i * (12 + k * 5), this.centerY() + k * 5));
    puff.vx = i * rand(30, 70);
    puff.vy = rand(10, 50);
    puff.size *= 0.7;
  }
};

PlayerShip.prototype.draw = function(ctx) {
  var run = Game.run, ship = this.ship, s = sprites[this.sprite], cx = this.centerX(), shift = this.shift(), cy = this.centerY() + shift, h = this.h, i;
  if(cy < -h) return; // on its way to the next stage
  if(run.overdrive > 0) OVERDRIVES[ship.special].draw(ctx, this, this.y + 6 + shift, run.overdrive);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(this.lean * 0.1 - this.hurtSide * this.tilt * 0.4);

  // Flames: longer on the way up, shorter on the way down. The third power-up adds a second pair
  var long = 40 * (1 + 0.4 * this.rise) * (this.leaving ? 2.4 : 1);
  Effects.drawGlow(ctx, ship.glow, 0, h / 2 - 6 + (long - 40) / 3, 30, long, 0.6);
  if(run.weapon > 2) for(i = -1; i < 2; i += 2) Effects.drawGlow(ctx, ship.glow, i * 11, h / 2 - 6 + long * 0.25, 13, long * 1.1, 0.85);

  if(this.safe > 0 && run.overdrive <= 0 && !run.clearing && !this.enter) {
    ctx.globalAlpha = Effects.reduced ? 0.6 : 0.65 + 0.3 * Math.sin(this.safe * 14);
  }
  var lean = this.lean, wide = 1, frame;
  if(this.enter > 0 && !Effects.reduced) { // a full roll on the way in
    var roll = (1 - this.enter / ENTER) * Math.PI * 2;
    lean = Math.sin(roll);
    wide = Math.cos(roll) / Math.cos(0.55 * lean);
    if(Math.abs(wide) < 0.14) wide = 0.14;
  }
  frame = leanFrame(lean, s);
  if(this.open > 0) frame = 8 + Math.ceil(this.open * 3);
  else if(ship.blades && this.kick > 0.35 && frame === s.level) frame = 9; // the blades of the Empress open and close
  else if(ship.gun && this.muzzles.length && frame === s.level) frame = this.muzzles[this.muzzles.length - 1].side < 0 ? 12 : 13;
  if(frame > 8) wide = Math.cos(lean * 0.55); // these pictures are level: a turn makes them narrower
  ctx.save();
  if(wide !== 1) ctx.scale(wide, 1);
  if(ship.look === 'ribbon' && !this.enter) { // the outline of the Phantom shimmers when its waves cross
    var cross = Math.pow(Math.abs(Math.cos(run.time * 11)), 6);
    ctx.save();
    ctx.scale(1.07, 1.05);
    Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -h / 2, 0.055 * cross, frame);
    ctx.restore();
  }
  Effects.drawSprite(ctx, this.sprite, -this.w / 2, -h / 2, true, frame);
  if(run.weapon > 1) for(i = -1; i < 2; i += 2) Effects.drawGlow(ctx, ship.glow, i * 14, 7, 20, 30, 0.8); // the second power-up lights the wings
  if(this.pod > 0.05) for(i = -1; i < 2; i += 2) { // the small guns slide out from the body
    ctx.save();
    ctx.translate(i * (8 + 11 * this.pod), 5 + 6 * (1 - this.pod));
    ctx.scale(this.pod, this.pod);
    Effects.drawSprite(ctx, 'pod', -11.5, -11.5, true, 0);
    ctx.restore();
  }
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -h / 2, this.hitFlash, frame);
  if(ship.show && this.open < 0.5 && !this.enter) ship.show(ctx, this);
  for(i = 0; i < this.muzzles.length; i++) {
    var m = this.muzzles[i];
    Effects.drawGlow(ctx, m.rgb, m.x, -h / 2 + (Math.abs(m.x) > 10 ? 14 : 5), 17, 22, m.t / 0.07);
  }
  if(this.near) { // a near miss runs along the wing
    var way = 1 - this.near.t / 0.25;
    Effects.drawGlow(ctx, '200,250,255', this.near.side * (5 + 22 * way), 2 + 6 * way, 34, 24, 1 - way * 0.4);
    Effects.drawGlow(ctx, '255,255,255', this.near.side * (5 + 22 * way), 2 + 6 * way, 16, 12, 1);
  }
  ctx.restore();
  ctx.restore();

  // The bright dot is the only part that can be hit
  cy -= this.kick * ship.recoil;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.6, 0, 7);
  ctx.fill();
  Effects.drawGlow(ctx, ship.glow, cx, cy, 16, 16, 0.9);

  if(run.shield > 0) {
    ctx.strokeStyle = 'rgba(110,210,255,' + (0.35 + 0.15 * run.shield) + ')';
    ctx.lineWidth = 1 + run.shield * 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, 7);
    ctx.stroke();
  }
};

// side: where it was hit, -1 left, 1 right (any side if it is not known)
PlayerShip.prototype.hit = function(side) {
  var run = Game.run, board = this.board, cx = this.centerX(), cy = this.centerY();
  if(this.safe > 0 || run.clearing || this.gone) return;
  if(Game.boss && Game.boss.finale && !Game.boss.gone) return; // nothing can go wrong in the finale
  run.hurtAt = run.time;
  if(run.shield > 0) {
    run.shield--;
    this.safe = 1;
    board.add(new Shockwave(cx, cy, '110,210,255'));
    Sound.play('shield');
    Game.shake(0.25, 8);
    return;
  }
  this.hurtSide = side || (Math.random() < 0.5 ? -1 : 1);
  this.tilt = 1;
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
    popup('LAST LIFE!', cx, cy - 30, '#ff9db0', 18);
  }
};

// --- Player shots ------------------------------------------------------------

var PlayerMissile = function(x, y, angle, damage, kind, glow, look) {
  this.big = kind === 'pierce';
  this.size = !this.big && damage >= Game.player.damage() * 1.4 ? 1.4 : 1; // a strong bolt looks strong
  this.w = this.big ? 10 : 4;
  this.h = this.big ? 30 : 15;
  this.x = this.x0 = x - this.w / 2;
  this.y = y - this.h;
  this.kind = kind;
  this.glow = glow;
  this.look = look || 'bolt';
  this.damage = damage;
  this.angle = (angle || 0) * Math.PI / 180;
  this.t = 0;
  this.turn = 7; // how fast a seeker turns
  this.struck = this.big ? [] : null;
  this.trail = kind && !this.big ? [] : null; // seekers and waves draw their path
};
PlayerMissile.prototype = new Sprite();
PlayerMissile.prototype.type = OBJECT_PLAYER_PROJECTILE;
PlayerMissile.prototype.speed = 640;
PlayerMissile.prototype.draw = function(ctx) {
  var x = this.x + this.w / 2, y = this.y + this.h / 2, size = this.size;
  if(this.from) x += this.from * Math.max(0, 1 - this.t / 0.09);
  if(this.look === 'slug') size *= Math.max(0.55, 1.15 - this.t * 0.9); // weaker with distance: the fan has opened
  if(this.trail && this.trail.length > 3) Effects.drawTrail(ctx, this.trail, x, y, this.glow);
  Effects.drawShot(ctx, this.look, this.glow, x, y, size, this.angle);
};
PlayerMissile.prototype.step = function(dt) {
  var before = this.t;
  this.t += dt;
  if(this.trail && Math.floor(before * 40) !== Math.floor(this.t * 40)) {
    this.trail.push(this.x + this.w / 2, this.y + this.h / 2);
    if(this.trail.length > 10) this.trail.splice(0, 2);
  }
  if(this.look === 'spear' && !Effects.reduced && Math.random() < dt * 22) spark(this.board, this.x + rand(-2, 12), this.y + this.h, '#d6f3ff', rand(-14, 14), rand(-10, 25), rand(0.3, 0.5), rand(1.5, 3)); // frost
  if(this.kind === 'seek') this.seek(dt);
  if(this.kind === 'waveL' || this.kind === 'waveR') {
    this.x = this.x0 + Math.sin(this.t * 11) * 34 * (this.kind === 'waveL' ? -1 : 1);
  } else {
    this.x += Math.sin(this.angle) * this.speed * dt;
  }
  this.y -= Math.cos(this.angle) * this.speed * dt;

  // The shield of a Warden. Seekers fly around it, piercing shots go through
  if(Game.shield && !this.big && this.kind !== 'seek' && Game.shield.stops(this)) return;
  var target = this.board.collide(this, OBJECT_ENEMY);
  if(target && (!this.struck || this.struck.indexOf(target) === -1)) {
    target.hit(this.damage, this.x + this.w / 2);
    spark(this.board, this.x, this.y, '#ffffff', rand(-60, 60), rand(20, 90), 0.15, 2.5);
    if(this.struck) this.struck.push(target); else this.board.remove(this);
  }
  if(this.y < -this.h || this.x < -20 || this.x > Game.width + 20 || this.t > 3) this.board.remove(this);
};
// The best target above y. place: 0 for the nearest one, 1 for the next, and so on around
var nearestEnemy = function(board, x, y, place) {
  var list = [];
  board.each(OBJECT_ENEMY, function(e) {
    if(e.y >= 0 && e.y <= y) list.push({ e: e, d: Math.abs(e.x + e.w / 2 - x) + Math.abs(e.y - y) * 0.5 });
  });
  if(!list.length) return null;
  if(place) list.sort(function(a, b) { return a.d - b.d; });
  else return list.reduce(function(a, b) { return b.d < a.d ? b : a; }).e;
  return list[place % list.length].e;
};
PlayerMissile.prototype.seek = function(dt) {
  if(!this.target || this.target.gone) {
    this.target = nearestEnemy(this.board, this.x, this.y, this.place);
  }
  if(!this.target) return;
  var wanted = Math.atan2(this.target.x + this.target.w / 2 - this.x, this.y - this.target.y - this.target.h / 2);
  this.angle += clamp(wanted - this.angle, -this.turn * dt, this.turn * dt);
};

// --- Enemies -----------------------------------------------------------------

// The most enemy shots in the air, by sector: normal waves and bosses. Past this nobody can read the screen.
var SHOT_LIMIT = [[10, 30], [16, 34], [24, 40], [32, 46], [38, 54]];
var shotLimit = function() {
  return SHOT_LIMIT[sectorOf(Game.stage)][Game.boss && !Game.boss.gone ? 1 : 0];
};
// Is there room for count more shots? A mine counts as the ring that it will become.
var roomFor = function(board, count) {
  var air = board.cnt[OBJECT_ENEMY_PROJECTILE] || 0;
  board.each(OBJECT_ENEMY, function(e) { if(e.ring) air += e.ring; });
  return air + count <= shotLimit();
};

var spawnBullet = function(board, x, y, angle, speed, opts) {
  if((board.cnt[OBJECT_ENEMY_PROJECTILE] || 0) >= shotLimit()) return;
  board.add(new EnemyMissile(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, opts));
};
var angleToPlayer = function(x, y) {
  var p = Game.player;
  return Math.atan2(p.centerY() - y, p.centerX() - x);
};

// The shape of a shot tells how it flies: ball = straight, needle = fast or aimed at you, ring = slow, part of a circle,
// drop = fire
var NEEDLE = { shape: 'needle' }, RING_SHOT = { shape: 'ring' }, DROP = { shape: 'drop' };

// What each enemy does after its warning. b = board, x and y = the muzzle, v = bullet speed. shots: how many it adds.
var ATTACKS = {
  shot: function(e, b, x, y, v) { spawnBullet(b, x, y, Math.PI / 2, v); },
  twin: function(e, b, x, y, v) {
    // They drift apart: the safe place is between them
    spawnBullet(b, x - e.def.guns, y, Math.PI / 2 + 0.07, v);
    spawnBullet(b, x + e.def.guns, y, Math.PI / 2 - 0.07, v);
  },
  aim: function(e, b, x, y, v) { spawnBullet(b, x, y, angleToPlayer(x, y), v * 0.95, NEEDLE); },
  lead: function(e, b, x, y, v) { // aims where the player will be
    var p = Game.player, time = Math.min(1.2, Math.hypot(p.centerX() - x, p.centerY() - y) / v);
    spawnBullet(b, x, y, Math.atan2(p.centerY() - y, clamp(p.centerX() + p.lean * 260 * time * 0.6, 12, Game.width - 12) - x), v * 0.95, NEEDLE);
  },
  fan: function(e, b, x, y, v) {
    // The heavy has a cannon on each side: the outer shots leave there
    for(var i = -2; i <= 2; i++) spawnBullet(b, x - Math.sign(i) * (e.def.guns || 0), y, Math.PI / 2 + i * 0.26, v * 0.85);
  },
  gaps: function(e, b, x, y, v) { // four slow shots through the gaps of the fan
    for(var i = -1.5; i <= 1.5; i++) spawnBullet(b, x - Math.sign(i) * (e.def.guns || 0), y, Math.PI / 2 + i * 0.26, v * 0.6);
  },
  burst: function(e, b, x, y, v) { // three in a row along one line: step aside once
    var angle = angleToPlayer(x, y);
    for(var i = 0; i < 3; i++) spawnBullet(b, x - Math.cos(angle) * i * 17, y - Math.sin(angle) * i * 17, angle, v * 1.1, NEEDLE);
  },
  ring: function(e, b, x, y, v) {
    e.ringAt = e.t;
    for(var i = 0; i < 7; i++) spawnBullet(b, x, y - 12, i * Math.PI * 2 / 7 + e.ringAt, v * 0.7, RING_SHOT);
  },
  ring2: function(e, b, x, y, v) { // through the gaps of the first ring
    for(var i = 0; i < 7; i++) spawnBullet(b, x, y - 12, (i + 0.5) * Math.PI * 2 / 7 + e.ringAt, v * 0.7, RING_SHOT);
  },
  mine: function(e, b, x, y) { // two mines and a thread
    x = clamp(x, 50, Game.width - 50);
    var one = b.add(new Mine(x - 32, y)), two = b.add(new Mine(x + 32, y));
    one.mate = two;
  },
  laser: function(e, b, x, y) {
    b.add(new Laser(x, y, 7, AIM, BEAM, e));
    e.beam = AIM + BEAM;
  },
  sting: function(e, b, x, y, v) { // sideways, in the middle of the crossing. Straight below is safe
    spawnBullet(b, x, y, Math.PI / 2 - 0.85, v * 0.9);
    spawnBullet(b, x, y, Math.PI / 2 + 0.85, v * 0.9);
  },
  none: function() {},
  launch: function(e) { // three drones, in turn from the doors that still work
    var side = Math.random() < 0.5 ? 0 : 1;
    e.launches = [0, 1, 2].map(function(i) { return { at: i * 0.35, side: (side + i) % 2 }; });
  },
  echo: function(e) { // the pattern of the player's own ship, as warning-pink shots
    var shots = Game.player.ship.shots, rounds = clamp(Math.floor(9 / shots.length), 2, 4);
    e.volley = [];
    for(var i = 0; i < rounds; i++) shots.forEach(function(s) { e.volley.push({ at: (i + (s[4] || 0)) * 0.3, shot: s, first: s === shots[0] }); });
  },
  dive: function(e) { e.dive(); },
  cross: function(e) { e.cross(); }
};
ATTACKS.shot.shots = ATTACKS.aim.shots = ATTACKS.laser.shots = 1;
ATTACKS.twin.shots = 2;
ATTACKS.burst.shots = 3;
ATTACKS.fan.shots = 5;
ATTACKS.gaps.shots = 4;
ATTACKS.mine.shots = 12;
ATTACKS.ring.shots = ATTACKS.ring2.shots = 7;
ATTACKS.lead.shots = 1;
ATTACKS.sting.shots = 2;
ATTACKS.dive.shots = ATTACKS.cross.shots = ATTACKS.none.shots = 0;
ATTACKS.launch.shots = 6;
ATTACKS.echo.shots = 10;
// The second half of an attack. It charges again first, so it has its own warning
ATTACKS.fan.then = { move: ATTACKS.gaps, since: 9 };
ATTACKS.ring.then = { move: ATTACKS.ring2, since: 16 };
ATTACKS.aim.then = { move: ATTACKS.lead, since: 18 };
var SECOND_BURST = function(e, b, x, y, v) { ATTACKS.burst(e, b, x, y, v); };
SECOND_BURST.shots = 3;
ATTACKS.burst.then = { move: SECOND_BURST, since: 24, slide: true };
var AIM = 0.75, BEAM = 0.45; // the sniper: seconds of thin line, seconds of beam

/** unit: { type, delay, slot, from, via, elite } for a formation or { type, stream } for a stream. */
var Enemy = function(unit) {
  var def = ENEMIES[unit.type];
  this.def = def;
  this.setup(def.sprite, { points: def.points, t: 0, inset: 5, lean: 0 });
  this.health = this.maxHealth = def.hp * 20 * toughness(Game.stage) * (unit.elite ? 2.6 : 1);
  this.elite = !!unit.elite;
  if(this.elite) this.points *= 3;
  this.reload = rand(0.3, 1.2);
  this.warning = 0;
  this.kick = 0; // seconds of recoil left
  this.turn = this.wobble = Math.random() * 6; // turn: the angle of a spinner
  this.rate = def.spin;
  this.beam = this.rest = this.slide = this.slideTo = 0;
  this.small = unit.small;
  this.ownIn = def.doors ? 2.5 : 1.8; // seconds until its next own move
  if(def.doors) this.doors = [1, 1].map(function() { return 1.6 * 20 * toughness(Game.stage); });
  if(def.shield) this.shield = Game.shield = new WardenShield(this, def.shield * (Game.stage === 31 ? 0.6 : 1) * 20 * toughness(Game.stage)); // the first one breaks sooner
  if(def.attack === 'echo') this.memory = []; // where the player was: { t, x, lean }
  if(unit.stream) {
    this.state = 'stream';
    this.stream = unit.stream;
    this.x = unit.stream.x;
    this.y = -this.h;
  } else if(unit.door) { // a drone: out of the door, to the side, then across the screen
    var edge = unit.door.side ? Game.width - 30 : 30;
    this.optional = true;
    this.follow([unit.door, { x: unit.door.x, y: unit.door.y + 50 }, { x: edge, y: unit.door.y }, { x: edge, y: Game.height * 0.28 }], 1.1, 'cross');
    this.diving = 'turn';
  } else {
    this.slot = unit.slot;
    this.squad = unit.squad; // the place moves with the squad; the drones of a boss have none
    this.place = unit.place;
    this.moveSlot();
    this.follow([unit.from, unit.via, { x: unit.slot.x, y: unit.slot.y + 50 }, unit.slot], 1.35, 'hold');
  }
};
Enemy.prototype = new Sprite();
Enemy.prototype.type = OBJECT_ENEMY;

Enemy.prototype.moveSlot = function() {
  if(!this.squad) return;
  var at = this.squad.at(this.place);
  this.slot.x = at.x; // paths end in this object, so ships arrive where the place is by then
  this.slot.y = at.y;
};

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
  return !this.def.own && this.reload <= 0 && this.warning <= 0 && this.y > 10 &&
    (this.state === 'hold' || (this.state === 'stream' && this.y < Game.height * 0.4 && this.def.attack !== 'dive' && this.def.attack !== 'cross'));
};
// Free to take part in a group attack
Enemy.prototype.ready = function() { return this.warning <= 0 && this.y > 0 && (this.state === 'hold' || this.state === 'stream'); };
Enemy.prototype.busy = function() { return this.warning > 0 || this.then === 'return' || this.then === 'cross'; };

// Every attack starts with a visible charge, so that the player can react
// move: a group attack instead of its own one
Enemy.prototype.attack = function(move) {
  this.warning = WARNING;
  this.move = move || ATTACKS[this.def.attack];
  Sound.play('charge');
};

Enemy.prototype.dive = function() {
  var p = Game.player, x = this.x + this.w / 2, y = this.y + this.h / 2, side = x < Game.width / 2 ? -1 : 1;
  this.follow([{ x: x, y: y }, { x: x + side * 90, y: y - 70 }, { x: p.centerX(), y: Game.height * 0.45 },
               { x: p.centerX() - side * 40, y: Game.height + 60 }], Math.max(1.5, 2.3 - Game.stage * 0.016), 'return');
  this.diving = 'dive';
  this.drops = 0;
};
// The hornet flies to the side, then crosses the screen in a flat S and shoots in the middle
Enemy.prototype.cross = function() {
  var x = this.x + this.w / 2, y = this.y + this.h / 2, side = x < Game.width / 2 ? 30 : Game.width - 30;
  this.follow([{ x: x, y: y }, { x: x, y: y - 50 }, { x: side, y: Game.height * 0.12 }, { x: side, y: Game.height * 0.28 }], 0.75, 'cross');
  this.diving = 'turn';
};
Enemy.prototype.crossOver = function() {
  var h = Game.height, x = this.x + this.w / 2, left = x < Game.width / 2;
  this.follow([{ x: x, y: h * 0.28 }, { x: Game.width - x + (left ? 10 : -10), y: h * 0.28 }, { x: left ? 20 : Game.width - 20, y: h * 0.6 }, { x: left ? Game.width + 60 : -60, y: h * 0.6 }],
              Math.max(1.8, 2.4 - Game.stage * 0.012), this.slot ? 'return' : 'gone');
  this.diving = 'cross';
};

Enemy.prototype.leave = function() {
  if(this.state === 'stream') return;
  var x = this.x + this.w / 2, y = this.y + this.h / 2;
  this.warning = 0;
  this.launches = this.volley = null;
  if(this.shield) this.shield.alone = true;
  this.follow([{ x: x, y: y }, { x: x, y: y + 50 }, { x: x < 160 ? -60 : 380, y: y }, { x: x < 160 ? -80 : 400, y: -80 }], 1.6, 'gone');
};

Enemy.prototype.step = function(dt) {
  var oldX = this.x, oldY = this.y;
  this.fly(dt);
  if(this.diving === 'dive' && this.y > oldY) this.dropStings();
  if(dt > 0) this.lean += (clamp((this.x - oldX) / dt / 150, -1, 1) - this.lean) * Math.min(1, dt * 9);
};

// Warden, Carrier and Echo do not wait for the director
var LAUNCH_EVERY = 6, ECHO_EVERY = 3.2, ECHO_DELAY = 0.4;
Enemy.prototype.act = function(dt) {
  var board = this.board, self = this, held = this.state === 'hold', v = bulletSpeed(Game.stage), p = Game.player;
  if(this.shield) this.shield.step(dt, held);
  if(this.memory) {
    this.memory.push({ t: this.t, x: p.centerX(), lean: p.lean });
    while(this.memory[1] && this.memory[1].t <= this.t - ECHO_DELAY) this.memory.shift();
  }
  if(held && this.warning <= 0 && !Game.run.clearing && !p.gone) this.ownIn -= dt;
  if(this.ownIn <= 0) {
    if(this.doors && (this.doors[0] > 0 || this.doors[1] > 0)) { this.ownIn = LAUNCH_EVERY; this.attack(); }
    if(this.memory) { this.ownIn = ECHO_EVERY; this.attack(); }
  }
  if(this.launches) {
    this.launches = this.launches.filter(function(l) {
      if((l.at -= dt) > 0) return true;
      if(self.doors[l.side] <= 0) return false; // this door is gone
      board.add(new Enemy({ type: 'drone', small: true, door: { x: self.x + self.w / 2 + (l.side ? 1 : -1) * self.def.guns, y: self.y + self.h * 0.5, side: l.side } }));
      Sound.play('launch');
      return false;
    });
    if(!this.launches.length) this.launches = null;
  }
  if(this.volley) {
    this.volley = this.volley.filter(function(l) {
      if((l.at -= dt) > 0) return true;
      var s = l.shot, x = self.x + self.w / 2 + s[0], y = self.y + self.h - 6, kind = s[3];
      var angle = Math.PI / 2 - s[1] * Math.PI / 180 + (kind === 'waveL' ? 0.12 : kind === 'waveR' ? -0.12 : 0);
      if(!Game.run.clearing && !p.gone && Math.hypot(p.centerX() - x, p.centerY() - y) > 70) spawnBullet(board, x, y, angle, v * 0.72, kind === 'pierce' ? NEEDLE : null);
      if(l.first) { self.kick = KICK; Sound.play('alien_fire'); }
      return false;
    });
    if(!this.volley.length) this.volley = null;
  }
  // A lost door burns
  if(this.doors && Math.random() < dt * (Effects.reduced ? 3 : 8)) for(var side = 0; side < 2; side++) {
    if(this.doors[side] <= 0 && (board.cnt[0] || 0) <= MAX_PARTICLES) board.add(new Smoke(this.x + this.w / 2 + (side ? 1 : -1) * this.def.guns, this.y + this.h * 0.45));
  }
};
// 0 left, 1 right: the door that is hit at x, or undefined
Enemy.prototype.doorAt = function(x) {
  var dx = x - this.x - this.w / 2;
  if(this.doors && Math.abs(dx) > 9) return dx > 0 ? 1 : 0;
};

/**
 * The shield of a Warden: a bow of light in front of it. It stops everything that comes from below, until it breaks.
 * It has to open from time to time, and it stays open when there is nobody left to protect. Only one Warden flies at a time.
 */
var SHIELD_SIZE = 41, SHIELD_WIDE = 1.12, SHIELD_CLOSED = 4, SHIELD_OPEN = 1.8;
var WardenShield = function(owner, health) {
  this.owner = owner;
  this.health = this.max = health;
  this.open = 1; // 0 closed, 1 folded back
  this.t = this.glow = this.lastSound = 0;
};
WardenShield.prototype.up = function() { return !this.owner.gone && this.health > 0 && this.open < 0.3; };
WardenShield.prototype.step = function(dt, held) {
  this.t = held ? (this.t + dt) % (SHIELD_CLOSED + SHIELD_OPEN) : 0;
  var closed = held && !this.alone && this.health > 0 && this.t < SHIELD_CLOSED;
  this.open = clamp(this.open + (closed ? -dt : dt) / 0.4, 0, 1);
  this.glow = Math.max(0, this.glow - dt * 6);
};
WardenShield.prototype.stops = function(m) {
  if(!this.up()) return false;
  var e = this.owner, dx = m.x + m.w / 2 - e.x - e.w / 2, dy = m.y + m.h / 2 - e.y - e.h / 2, d = Math.hypot(dx, dy);
  if(d > SHIELD_SIZE + 9 || d < SHIELD_SIZE - 17 || Math.abs(Math.atan2(dx, dy)) > SHIELD_WIDE) return false;
  this.health -= m.damage;
  this.glow = 1;
  m.board.remove(m);
  spark(m.board, m.x, m.y, '#ffd79a', dx * 3 + rand(-30, 30), rand(30, 90), 0.2, 2.5);
  Sound.play('deflect');
  if(this.health <= 0) {
    burst(m.board, e.x + e.w / 2, e.y + e.h, ['#ffd79a', '#ffffff', '#ffb35c'], 18, 170);
    Sound.play('shield');
    popup('SHIELD BROKEN', e.x + e.w / 2, e.y + e.h + 16, '#ffd79a', 13);
  }
  return true;
};
WardenShield.prototype.draw = function(ctx, cx, cy) {
  if(this.health <= 0 || this.open >= 1) return;
  var show = 1 - this.open, left = this.health / this.max, wide = SHIELD_WIDE * show, down = Math.PI / 2;
  ctx.save();
  ctx.lineCap = 'round';
  [[9, 0.16 + 0.2 * this.glow], [4, 0.4 + 0.3 * this.glow], [1.6, 0.95]].forEach(function(line, i) {
    ctx.strokeStyle = 'rgba(' + (i === 2 ? '255,240,214,' : '255,176,84,') + line[1] * show + ')';
    ctx.lineWidth = line[0];
    ctx.beginPath();
    ctx.arc(cx, cy, SHIELD_SIZE, down - wide, down + wide);
    ctx.stroke();
  });
  // Cracks: the damage can be seen from far away
  ctx.strokeStyle = 'rgba(20,14,30,' + 0.9 * show + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for(var i = 0; i < Math.floor((1 - left) * 6); i++) {
    var a = down + [0.15, -0.45, 0.7, -0.85, 0.42][i] * show, r = SHIELD_SIZE;
    ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.lineTo(cx + Math.cos(a + 0.05) * r, cy + Math.sin(a + 0.05) * r);
    ctx.lineTo(cx + Math.cos(a - 0.03) * (r + 6), cy + Math.sin(a - 0.03) * (r + 6));
  }
  ctx.stroke();
  ctx.restore();
};

Enemy.prototype.fly = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  this.reload -= dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;
  if(this.kick > 0) this.kick -= dt;
  if(this.rest > 0) this.rest -= dt;
  if(this.beam > 0) this.beam -= dt;
  if(this.def.attack === 'fan') this.wear(dt);
  if(this.rate) { // the spinner: its speed is the warning
    this.rate += ((this.warning > 0 ? 15 : this.rest > 0 ? 0.6 : this.def.spin) - this.rate) * Math.min(1, dt * 7);
    this.turn += this.rate * dt;
  }
  this.slide += (this.slideTo - this.slide) * Math.min(1, dt * 7);
  if(this.def.own) this.act(dt);

  if(this.slot) this.moveSlot();
  if(this.state === 'path') {
    this.pathT += dt / this.pathTime;
    var p = bezier(this.path, Math.min(1, this.pathT));
    this.x = p.x - this.w / 2;
    this.y = p.y - this.h / 2;
    if(this.diving === 'cross' && !this.stung && this.pathT > 0.5 - WARNING / this.pathTime) {
      this.stung = true;
      this.attack(ATTACKS.sting);
    }
    if(this.pathT >= 1) {
      if(this.then === 'cross') { this.crossOver(); return; }
      this.diving = this.stung = null;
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
    this.x = this.slot.x - this.w / 2 + Math.sin(this.t * 2.3 + this.wobble) * 2 * sway + this.slide;
    this.y = this.slot.y - this.h / 2 + Math.sin(this.t * 1.7 + this.wobble) * sway;
    if(this.memory) { // the Echo flies above the place where the player was. It stands still to shoot: one step aside is enough
      if(this.echoX === undefined) this.echoX = this.x;
      if(this.warning <= 0 && !this.volley) this.echoX += (clamp(this.memory[0].x, 32, Game.width - 32) - this.w / 2 - this.echoX) * Math.min(1, dt * 5);
      this.x = this.echoX;
    }
  } else {
    var s = this.stream;
    this.y += s.speed * dt;
    this.x = clamp(s.x + Math.sin(this.y / 62 + s.phase) * s.amp, 22, Game.width - 22) - this.w / 2;
    if(this.y > Game.height) { this.board.remove(this); return; }
  }

  if(this.warning > 0) {
    this.warning -= dt;
    if(this.warning <= 0) this.fire();
  }

  var player = this.board.collide(this, OBJECT_PLAYER);
  if(player) {
    player.hit();
    this.hit(60);
  }
};

Enemy.prototype.fire = function() {
  var x = this.x + this.w / 2, y = this.y + this.h - 4, move = this.move, p = Game.player;
  this.warning = 0;
  this.reload = rand(1.2, 2.4);
  if(Game.run.clearing || p.gone) return;
  if(!roomFor(this.board, move.shots)) { this.warning = 0.12; return; } // too much in the air: hold the glow a little longer
  // No shot in the face: nobody can dodge from this close
  var flies = move === ATTACKS.dive || move === ATTACKS.cross, next = move.then;
  this.slideTo = 0;
  if(!flies && Math.hypot(p.centerX() - x, p.centerY() - y) < 70) return;
  move(this, this.board, x, y, bulletSpeed(Game.stage));
  if(flies) return;
  this.kick = this.def.attack === 'fan' ? KICK * 2 : KICK;
  this.rest = 0.8;
  if(move !== ATTACKS.laser && !this.def.own) Sound.play('alien_fire'); // the beam makes its own sound, when it fires
  if(!next || Game.stage < next.since || !roomFor(this.board, next.move.shots)) return;
  if(next.slide) this.slideTo = this.freeSide() * 24;
  this.attack(next.move);
};
// -1 or 1: a side with room for a step. 0: neighbours on both sides
Enemy.prototype.freeSide = function() {
  var self = this, sides = this.x + this.w / 2 < Game.width / 2 ? [1, -1] : [-1, 1];
  return sides.filter(function(side) {
    var free = true, x = self.x + side * 26;
    if(x < 4 || x + self.w > Game.width - 4) return false;
    self.board.each(OBJECT_ENEMY, function(e) {
      if(e !== self && Math.abs(e.y - self.y) < 38 && Math.abs(e.x + e.w / 2 - x - self.w / 2) < (e.w + self.w) / 2) free = false;
    });
    return free;
  })[0] || 0;
};
// From stage 14 the wasp leaves three slow drops behind it when it dives
Enemy.prototype.dropStings = function() {
  var p = Game.player, x = this.x + this.w / 2;
  if(Game.stage < 14 || this.def.attack !== 'dive' || this.drops > 2 || this.pathT < 0.42 + this.drops * 0.11 || Game.run.clearing || p.gone) return;
  this.drops++;
  if(Math.hypot(p.centerX() - x, p.centerY() - this.y) > 90) spawnBullet(this.board, x, this.y, Math.PI / 2, 95, DROP);
};

// The heavy shows its damage: at half health the armour flies off, below a quarter it smokes
Enemy.prototype.wear = function(dt) {
  var left = this.health / this.maxHealth, x = this.x + this.w / 2, y = this.y + this.h / 2;
  if(left <= 0.5 && !this.broken) {
    this.broken = true;
    burst(this.board, x, y, ['#3a3d46', '#8f98a8', '#c26a1c', '#ffb36b'], 14, 150);
  }
  if(left > 0.25) return;
  this.smoke = (this.smoke || 0) - dt;
  if(this.smoke > 0) return;
  this.smoke = Effects.reduced ? 0.2 : 0.09;
  if((this.board.cnt[0] || 0) <= MAX_PARTICLES) this.board.add(new Smoke(x + rand(-9, 9), y - 14)); // above the eye and the cannons
};
// Which picture: charge in three steps, then the shot. The two cannons of the heavy kick one after the other
var KICK = 0.12;
Enemy.prototype.pose = function() {
  var charge = clamp(Math.floor((WARNING - this.warning) / (WARNING / 3)), 0, 2), heavy = this.def.attack === 'fan';
  if(this.rate) return this.warning > 0 ? 1 + charge : this.kick > 0 ? 3 : 0;
  var frame = leanFrame(this.memory && this.memory[0] ? this.memory[0].lean : this.lean);
  if(this.shield) return this.shield.open <= 0 ? frame : this.shield.open < 1 ? 5 + Math.floor(this.shield.open * 3) : 8;
  if(this.launches) return 8;
  if(this.kick > 0) frame = heavy && this.kick <= KICK ? 9 : 8;
  else if(this.diving) frame = 8;
  else if(this.warning > 0) frame = 5 + charge;
  if(this.beam > 0) frame = this.beam > BEAM ? 7 : 8;
  return frame + (this.broken ? 10 : 0);
};

Enemy.prototype.draw = function(ctx) {
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2, guns = this.def.guns, launch = this.move === ATTACKS.dive || this.move === ATTACKS.cross;
  var frame = this.pose(), angle = this.rate ? this.turn : this.diving ? -this.lean * 0.55 : 0, up = 0;
  if(this.elite) Effects.drawGlow(ctx, '255,205,80', cx, cy, this.w * 2, this.h * 2, 0.5 + 0.15 * Math.sin(this.t * 4));
  if(this.memory) { // its colour flickers to the one of the player's ship
    var flicker = Effects.reduced ? 0.5 : 0.4 + 0.3 * Math.sin(this.t * 5) * Math.sin(this.t * 1.7);
    Effects.drawGlow(ctx, Game.player.ship.glow, cx, cy, this.w * 1.9, this.h * 1.9, flicker);
  }
  // Only the picture moves, not the place that can be hit
  if(this.kick > 0) up += 3 * (this.kick % KICK) / KICK;
  if(this.hitFlash > 0) up += 2 * this.hitFlash / 0.1;
  if(this.warning > 0 && launch) up += 6 * (1 - this.warning / WARNING); // it draws back before it dives
  if(angle) {
    ctx.save();
    ctx.translate(cx, cy - up);
    ctx.rotate(angle);
    Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, false, frame);
    if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, -this.w / 2, -this.h / 2, this.hitFlash, frame);
    ctx.restore();
  } else {
    Effects.drawSprite(ctx, this.sprite, this.x, this.y - up, false, frame);
    if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y - up, this.hitFlash, frame);
  }
  if(this.shield) this.shield.draw(ctx, cx, cy);
  if(this.doors) for(var d = 0; d < 2; d++) if(this.doors[d] <= 0) { // a hole with burning edges
    ctx.fillStyle = 'rgba(12,8,10,0.92)';
    ctx.beginPath();
    ctx.ellipse(cx + (d ? 1 : -1) * guns, cy - up, 7, 13, 0, 0, 7);
    ctx.fill();
    Effects.drawGlow(ctx, '255,140,60', cx + (d ? 1 : -1) * guns, cy - up, 20, 30, 0.6);
  }
  if(this.warning > 0) {
    // The light is where the danger comes from: the guns, the belly of the spider, the whole spinner, or the engine of a ship that will dive
    var size = 14 + (WARNING - this.warning) * 75, own = this.move !== STRAIGHT && this.move !== INWARD && this.move !== CROSS && this.move !== SMALL_FAN;
    var y = !own ? this.y + this.h - 4 : launch ? this.y + 4 - up : this.rate ? cy : this.def.attack === 'mine' ? cy - 9 : this.y + this.h - 4;
    if(!own || !guns || this.def.attack === 'fan') Effects.drawGlow(ctx, '255,70,120', cx, y, size, size, 1);
    if(own && guns) for(var side = -1; side < 2; side += 2) {
      if(this.doors && this.doors[side < 0 ? 0 : 1] <= 0) continue;
      Effects.drawGlow(ctx, '255,70,120', cx + side * guns, this.doors ? cy : this.y + this.h - 8, size, size, 1);
    }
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

Enemy.prototype.hit = function(damage, x) {
  if(this.gone) return;
  this.health -= damage || 0;
  var door = x === undefined ? undefined : this.doorAt(x);
  if(door !== undefined && this.doors[door] > 0 && (this.doors[door] -= damage) <= 0) {
    burst(this.board, x, this.y + this.h / 2, ['#f0c22c', '#ff9933', '#3a3d46'], 12, 140);
    Sound.play('explosion');
    popup('DOOR DOWN', x, this.y + this.h + 10, '#ffd75e', 13);
  }
  this.flash();
  if(this.health > 0) { Sound.play('tick'); return; }
  if(this.board.remove(this)) this.die();
};

Enemy.prototype.die = function() {
  var run = Game.run, board = this.board, cx = this.x + this.w / 2, cy = this.y + this.h / 2, big = this.maxHealth > 90;
  run.addKill(this);
  var free = Story.freed();
  board.add(new Explosion(cx, cy, (big ? 1.4 : 0.9) * (free ? 0.55 : 1)));
  Sound.play('explosion');
  if(free) { // not destroyed: the ship wakes up and flies home
    if(!this.small) run.freed++;
    // Every 20th one stays for a while, and so does each Echo: it is a pilot who remembers how to fly
    if(!this.small && (run.freed % 20 === 0 || this.memory) && escorts(board).length < 2) {
      board.add(new Ally('escort', escorts(board).some(function(a) { return a.side > 0; }) ? -1 : 1, this));
      if(Progress.firstTime('escort')) popup('A NEW FRIEND!', cx, cy, '#8dffc8', 16);
    } else board.add(new Freed(this));
    burst(board, cx, cy, ['#8dffc8', '#ffffff', '#5fe0a8'], big ? 16 : 8, big ? 150 : 110);
  } else {
    burst(board, cx, cy, ['#FF3333', '#FF9933', '#FFFF33', '#E0E0E0'], big ? 24 : 11, big ? 170 : 120);
    breakUp(board, this, Effects.reduced ? 2 : big ? 5 : 3);
  }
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
  this.merge(opts); // { gravity, life, shape }
};
EnemyMissile.prototype = new Sprite();
EnemyMissile.prototype.type = OBJECT_ENEMY_PROJECTILE;
EnemyMissile.prototype.layer = 2; // always on top: this is what the player must see
EnemyMissile.prototype.draw = function(ctx) { Effects.drawOrb(ctx, this.x + 6, this.y + 6, this.shape, this.vx, this.vy); };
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
      p.hit(Math.sign(dx));
      shot.board.remove(shot);
    }
  } else if(!shot.grazed && p.safe <= 0 && dx * dx + dy * dy < 30 * 30) {
    shot.grazed = true;
    p.near = { side: dx < 0 ? -1 : 1, t: 0.25 };
    var run = Game.run;
    run.addCharge(4);
    run.score += 20 * run.multiplier();
    Progress.count('graze');
    Sound.play('graze');
    spark(shot.board, shot.x + 6, shot.y + 6, '#aef4ff', dx * 3, dy * 3, 0.3, 3);
    spark(shot.board, shot.x + 6, shot.y + 6, '#ffffff', dx * 4, dy * 2, 0.25, 2);
    if(!Progress.data.hints.graze && run.charge > 8 && Progress.firstTime('graze')) popup('CLOSE! OVERDRIVE UP', Game.width / 2, p.y - 24, '#aef4ff', 15);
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
  this.ring = 6; // the shots it will become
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
    for(var i = 0; i < 6; i++) spawnBullet(this.board, this.x + 10, this.y + 10, (i + 0.5) * Math.PI / 3, 115, RING_SHOT);
    Sound.play('alien_fire');
    return;
  }
  // The thread to the other mine hurts too. It is gone as soon as one of them is shot
  if(this.mate && this.mate.gone) this.mate = null;
  if(this.mate && !Game.player.gone && this.board.overlap({ x: this.x + 14, y: this.y + 8, w: this.mate.x - this.x - 8, h: 4 }, Game.player)) Game.player.hit();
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
  var lit = Math.sin(this.t * (4 + this.t * 2.5)) > 0.2, cx = this.x + 10, cy = this.y + 10; // blinks faster before it bursts, three times a second at most
  if(this.mate && !this.mate.gone) {
    ctx.strokeStyle = 'rgba(255,70,120,0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.x + 10, this.y + 10);
    ctx.lineTo(this.mate.x + 10, this.mate.y + 10);
    ctx.stroke();
    ctx.strokeStyle = '#ffd3e0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  Effects.drawGlow(ctx, '255,70,120', cx, cy, 46, 46, lit ? 1 : 0.6);
  Effects.drawSprite(ctx, 'mine', cx - 14.5, cy - 14.5, false, lit ? 1 : 0);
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
  this.spin = rand(8, 14) * pick([-1, 1]); // pictures a second, 24 for a whole turn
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
  var frame = loopFrame(this.sprite, this.t, this.spin);
  Effects.drawSprite(ctx, this.sprite, this.x, this.y, false, frame);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash, frame);
};
Asteroid.prototype.hit = function(damage) {
  this.health -= damage;
  this.flash();
  if(this.health > 0 || !this.board.remove(this)) return;
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  Game.run.addKill(this);
  burst(this.board, cx, cy, ['#a08c7c', '#6e5f55', '#d8c8b8'], 10, 120);
  for(var i = 0; i < 3; i++) if((this.board.cnt[0] || 0) <= MAX_PARTICLES) this.board.add(new Chip(cx, cy, this.sprite, i * 2.1 + this.t));
  this.board.add(new Smoke(cx, cy));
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
  this.spill = 5; // coins that fall out while it is hit; the others come at the end
  this.open = 0;
  Sound.play('treasure');
  popup('TREASURE!', Game.width / 2, Game.height * 0.36, '#ffd75e', 22);
};
Treasure.prototype = new Sprite();
Treasure.prototype.type = OBJECT_ENEMY;
Treasure.prototype.flash = Enemy.prototype.flash;
Treasure.prototype.step = function(dt) {
  this.t += dt;
  this.open -= dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;
  this.x += this.dir * 56 * dt;
  this.y = 205 + Math.sin(this.t * 2) * 16;
  if(Math.random() < dt * 14) spark(this.board, this.x + this.w / 2, this.y + this.h / 2, '#ffd75e', rand(-20, 20), rand(10, 50), 0.5, 2.5);
  if(this.x < -this.w - 5 || this.x > Game.width + 5) this.board.remove(this);
};
Treasure.prototype.draw = function(ctx) {
  Effects.drawGlow(ctx, '255,205,80', this.x + this.w / 2, this.y + this.h / 2, 110, 110, 0.6);
  var frame = this.open > 0 ? 5 : clamp(Math.round(CENTER + this.dir + Math.sin(this.t * 2) * 1.4), 0, 4);
  Effects.drawSprite(ctx, this.sprite, this.x, this.y, true, frame);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash, frame);
  drawBar(ctx, this.x + 8, this.y - 5, this.w - 16, 3, this.health / this.maxHealth, '#ffd75e');
};
Treasure.prototype.hit = function(damage) {
  this.health -= damage;
  this.flash();
  var cx = this.x + this.w / 2, cy = this.y + this.h / 2;
  if(this.health > 0) {
    Sound.play('tick');
    if(this.spill && this.health < this.maxHealth * this.spill / 6) { // the hatch opens and a coin falls out
      this.spill--;
      this.open = 0.35;
      dropCoins(this.board, cx, cy + 6, 1);
    }
    return;
  }
  if(!this.board.remove(this)) return;
  Game.run.addKill(this);
  Progress.count('treasure');
  this.board.add(new Explosion(cx, cy, 1.4));
  this.board.add(new Shockwave(cx, cy, '255,205,80'));
  Sound.play('explosion');
  Sound.play('treasure');
  Game.slowMotion(0.1, 0.15);
  Game.shake(0.3, 9);
  dropCoins(this.board, cx, cy, 11 + this.spill);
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
    popup('LOG FOUND!', this.x + 13, this.y, '#8dffbd', 18);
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
  if(this.kind === 'coin') Effects.drawSprite(ctx, 'coin', this.x, this.y, true, loopFrame('coin', this.t, 12)); // turns around its axis
  else {
    Effects.drawGlow(ctx, '190,240,255', cx, cy, 58 + Math.sin(this.t * 5) * 6, 58, 0.55);
    Effects.drawSprite(ctx, this.kind, this.x, this.y, true, swayFrame(this.kind, this.t, 10));
  }
};

// --- Wingman -----------------------------------------------------------------

/**
 * The ships that fly with the player. kind: 'falcon'; 'button', the freed ship from the story; 'escort', a freed enemy that stays for a while.
 * side: -1 left, 1 right. There is no spare thumb for commands, so they change their formation by themselves:
 * where: the place beside the ship { x from its middle, y from its nose }.
 */
var ALLY_FORMS = {
  wings:  { x: 34, y: 33 },
  focus:  { x: 27, y: 2 },   // a boss or a large ship is there: they aim at it, 25% stronger
  guard:  { x: 30, y: -24 }, // the last life: each one stops a shot
  parade: { x: 15, y: 46 }   // the stage is clear: close behind the ship, still on the screen
};
var ALLY_POWER = 1.25, GUARD_REST = 6, ESCORT_TIME = 8;
var escorts = function(board) { return board.objects.filter(function(o) { return o instanceof Ally && o.kind === 'escort' && !o.gone; }); };
// The large ship that the allies aim at
var bigTarget = function(board) {
  if(Game.boss && !Game.boss.gone && !Game.boss.locked && !Game.boss.finale && Game.boss.board === board) return Game.boss;
  var best = null;
  board.each(OBJECT_ENEMY, function(e) { if((e.elite || e.def && e.def.big) && e.y > 0 && (!best || e.y > best.y)) best = e; });
  return best;
};
var Ally = function(kind, side, ship) {
  this.kind = kind;
  this.side = side;
  this.setup(ship ? ship.sprite : kind === 'button' ? 'button' : 'fighter_1');
  this.pw = this.w;
  this.ph = this.h;
  this.scale = 26 / this.w;
  this.glow = kind === 'falcon' ? '90,210,255' : '120,255,190';
  this.w = this.h = 26;
  this.t = this.lean = this.flash = this.flare = this.spin = this.blink = this.recover = 0;
  this.reload = 1;
  this.shots = 0;   // the volleys of the player that it has seen
  this.lastPair = 0;
  this.combo = 1;
  this.form = 'wings';
  this.move = 1;    // 0 to 1: the way to a new place
  this.at = this.old = this.place();
  this.x = ship ? ship.x + ship.w / 2 - 13 : Game.width / 2;
  this.y = ship ? ship.y + ship.h / 2 - 13 : Game.height;
};
Ally.prototype = new Sprite();
Ally.prototype.layer = 1;
Ally.prototype.place = function() {
  var f = ALLY_FORMS[this.form], line = this.form === 'parade';
  if(this.kind === 'escort') return { x: this.side * (line ? 42 : 62), y: line ? 40 : 44 };
  return { x: this.side * f.x, y: f.y };
};
Ally.prototype.choose = function(target) {
  var run = Game.run, form = run.clearing ? 'parade' : run.lives === 1 && run.maxLives > 1 ? 'guard' : target ? 'focus' : 'wings';
  if(form === this.form) return;
  this.old = { x: this.at.x, y: this.at.y };
  this.form = form;
  this.move = 0;
  this.flare = 0.4;
};
Ally.prototype.step = function(dt) {
  var p = Game.player, run = Game.run, board = this.board, self = this, cx = this.x + 13, cy = this.y + 13;
  if(p.gone) return;
  this.t += dt;
  this.flash = Math.max(0, this.flash - dt);
  this.flare = Math.max(0, this.flare - dt);
  this.spin = Math.max(0, this.spin - dt / 0.6);
  this.blink = Math.max(0, this.blink - dt);
  this.recover = Math.max(0, this.recover - dt);
  if(this.form === 'parade' && this.move >= 1) this.rolled = Math.min(1, (this.rolled || 0) + dt / 0.6); // one roll of joy before they leave
  var target = bigTarget(board);
  this.choose(target);

  // To the new place in 0.4 s, slow at both ends
  this.move = Math.min(1, this.move + dt / 0.4);
  var k = this.move * this.move * (3 - 2 * this.move), to = this.place(), oldX = this.at.x;
  this.at = { x: this.old.x + (to.x - this.old.x) * k, y: this.old.y + (to.y - this.old.y) * k };
  var follow = Math.min(1, (this.kind === 'escort' ? 4 : 7) * dt), bob = this.kind === 'button' ? Math.sin(this.t * 3) * 2.5 : 0;
  this.x += (p.centerX() - 13 + this.at.x - this.x) * follow;
  this.y += (p.y - 13 + this.at.y + bob - this.y) * follow;
  this.lean += (clamp(p.lean + (this.at.x - oldX) / (dt || 1) / 120, -1, 1) - this.lean) * Math.min(1, dt * 6); // banks a moment later than the player

  // An enemy shot is close: step back, so that it can be seen
  this.dim = false;
  var danger = null, near = 120;
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) {
    var d = Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy);
    if(d < 40) self.dim = true;
    if(d < near) { near = d; danger = b; }
    // Guard: it stops one shot, then it has to recover
    if(self.form === 'guard' && self.recover <= 0 && !b.beam && d < 19 && b instanceof EnemyMissile) {
      self.recover = GUARD_REST;
      board.remove(b);
      board.add(new Shockwave(cx, cy, self.glow, 60));
      Sound.play('shield');
    }
  });
  if(this.kind === 'button') this.careful(danger, dt);
  if(this.kind === 'escort' && this.t > ESCORT_TIME && !run.clearing) { // time to go home
    board.remove(this);
    board.add(new Freed({ sprite: this.sprite, w: this.pw * this.scale, h: this.ph * this.scale, x: this.x, y: this.y, lean: 0 }));
    return;
  }
  if(!run.clearing) this.shoot(dt, target);
};
// Button: coins, warnings and joy
Ally.prototype.careful = function(danger, dt) {
  var self = this, combo = Game.run.multiplier(), cx = this.x + 13, cy = this.y + 13;
  if(danger) this.lean = clamp((danger.x + danger.w / 2 - cx) / 50, -1, 1);
  if(combo > this.combo) this.spin = 1;
  this.combo = combo;
  this.board.each(OBJECT_POWERUP, function(c) {
    if(c.kind === 'coin' && !c.rush && Math.hypot(c.x + c.w / 2 - cx, c.y + c.h / 2 - cy) < 52) c.rush = true;
  });
  this.board.each(OBJECT_ENEMY, function(e) { // something will cross from the side
    if(e.diving !== 'turn' || e.told || e.pathT * e.pathTime < e.pathTime - 0.6) return;
    e.told = true;
    self.blink = 0.7;
    self.blinkSide = e.x + e.w / 2 < Game.width / 2 ? -1 : 1;
    Sound.play('notice');
  });
};
Ally.prototype.shoot = function(dt, target) {
  var p = Game.player, x = this.x + 13, power = p.damage() * (this.form === 'focus' ? 1.25 : 1), angle = 0;
  if(this.form === 'focus' && target) angle = clamp(Math.atan2(target.x + target.w / 2 - x, this.y - target.y - target.h / 2) * 180 / Math.PI, -50, 50);
  this.reload -= dt;
  if(this.kind === 'falcon') { // a pair of bolts with every fifth volley of the player. The same damage per second for every ship
    this.lastPair += dt;
    if(p.volleys !== this.seen) { this.seen = p.volleys; this.shots++; }
    if((this.shots < 5 || this.lastPair < 0.35) && this.lastPair < 1.6) return;
    var damage = power * ALLY_POWER * Math.min(this.lastPair, 1.6) / 2;
    this.shots = this.lastPair = 0;
    this.flash = 0.12;
    for(var i = -1; i < 2; i += 2) this.board.add(new PlayerMissile(x + i * 5, this.y, angle, damage, null, this.glow, 'feather')).size = 0.8;
  } else if(this.reload <= 0) {
    this.reload = 0.4;
    this.flash = 0.08;
    this.board.add(new PlayerMissile(x, this.y, angle, power * ALLY_POWER * 0.4, null, this.glow)).size = 1;
  }
};
Ally.prototype.draw = function(ctx) {
  var s = sprites[this.sprite], cx = this.x + 13, cy = this.y + 13 - Math.pow(Game.player.leaving, 2) * 1300, old = ctx.globalAlpha, frame;
  ctx.save();
  if(this.dim) ctx.globalAlpha = old * 0.7;
  if(this.flare > 0) Effects.drawGlow(ctx, this.glow, cx, cy + 14, 18, 34, this.flare / 0.4);
  if(this.form === 'guard') { // a small shield: bright when it is ready
    ctx.strokeStyle = 'rgba(' + this.glow + ',' + (this.recover > 0 ? 0.15 : 0.85) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }
  ctx.translate(cx, cy);
  ctx.save();
  if(this.kind === 'escort') { // it turns around first. Its picture looks down
    Effects.drawGlow(ctx, this.glow, 0, 0, 44, 44, 0.45 + 0.2 * Math.sin(this.t * 4));
    ctx.rotate(Math.PI * Math.min(1, this.t / 0.4));
    frame = s.freed;
  } else {
    if(this.spin > 0 && !Effects.reduced) ctx.rotate((1 - this.spin) * (1 - this.spin) * Math.PI * 2);
    frame = leanFrame(this.lean, s);
  }
  var wide = 1;
  if(this.rolled && !Effects.reduced) {
    wide = Math.cos(this.rolled * Math.PI * 2);
    if(Math.abs(wide) < 0.12) wide = 0.12;
  }
  ctx.scale(this.scale * wide, this.scale);
  Effects.drawSprite(ctx, this.sprite, -this.pw / 2, -this.ph / 2, true, frame);
  ctx.restore();
  if(this.flash > 0) for(var i = -1; i < 2; i += 2) Effects.drawGlow(ctx, this.glow, this.kind === 'falcon' ? i * 9 : 0, -8, 12, 16, this.flash / 0.12);
  if(this.blink > 0) { // twice, then something comes from that side
    var on = this.blink > 0.5 || this.blink < 0.35 && this.blink > 0.12;
    if(on || Effects.reduced) {
      Effects.drawGlow(ctx, '255,225,120', 0, 0, 46, 46, 0.9);
      ctx.fillStyle = '#ffe38a';
      ctx.beginPath();
      ctx.moveTo(this.blinkSide * 28, 0);
      ctx.lineTo(this.blinkSide * 19, -7);
      ctx.lineTo(this.blinkSide * 19, 7);
      ctx.fill();
    }
  }
  ctx.restore();
};

// A ship that wakes up: its light turns green and it drifts away upwards
// The ship rights itself, its lights turn green, and it flies home. Drawn below everything, so it never hides a shot
var Freed = function(ship) {
  this.sprite = ship.sprite;
  this.w = ship.w;
  this.h = ship.h;
  this.x = ship.x + ship.w / 2;
  this.y = ship.y + ship.h / 2;
  this.angle = ship.rate ? (ship.turn % 1.57) : -ship.lean * 0.6;
  this.t = 0;
};
Freed.prototype = new Sprite();
Freed.prototype.layer = -1;
Freed.prototype.step = function(dt) {
  this.t += dt;
  this.angle -= this.angle * Math.min(1, dt * 6);
  this.y -= (12 + this.t * this.t * 380) * dt;
  if(this.t > 1.2) this.board.remove(this);
};
Freed.prototype.draw = function(ctx) {
  var s = sprites[this.sprite], a = Math.min(1, (1.2 - this.t) * 3) * (0.65 + 0.35 * Math.max(0, 1 - this.t * 4)), old = ctx.globalAlpha;
  Effects.drawGlow(ctx, '120,255,190', this.x, this.y, this.w * 1.7, this.h * 1.7, 0.6 * a);
  ctx.save();
  ctx.globalAlpha = old * a;
  ctx.translate(this.x, this.y);
  ctx.rotate(this.angle);
  Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, false, this.t < 0.12 ? levelFrame(s) : s.freed);
  ctx.restore();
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

// Rises, grows and fades
var Smoke = function(x, y) {
  Particle.call(this, x, y, '', rand(-10, 10), rand(-55, -30), rand(0.8, 1.2), rand(13, 18));
};
Smoke.prototype = Object.create(Particle.prototype);
Smoke.prototype.draw = function(ctx) {
  var left = Math.max(0, this.life / this.maxLife);
  Effects.drawSmoke(ctx, this.x, this.y, this.size * (2 - left), left * 0.8);
};

// A small piece of a rock
var Chip = function(x, y, sprite, angle) {
  Particle.call(this, x, y, '', Math.cos(angle) * 85, Math.sin(angle) * 85 + 40, rand(0.45, 0.65), rand(13, 19));
  this.sprite = sprite;
  this.turn = rand(0, 1);
};
Chip.prototype = Object.create(Particle.prototype);
Chip.prototype.layer = -1;
Chip.prototype.draw = function(ctx) {
  var left = Math.max(0, this.life / this.maxLife), size = this.size * (0.6 + 0.4 * left);
  ctx.globalAlpha = Math.min(1, left * 3);
  Effects.drawSprite(ctx, this.sprite, this.x - size / 2, this.y - size / 2, false, loopFrame(this.sprite, this.turn + this.life, 26), size);
  ctx.globalAlpha = 1;
};

// A broken piece that spins away
var Wreck = function(x, y, color, piece, angle, speed) {
  Particle.call(this, x, y, color, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(0.55, 0.75), 0);
  this.piece = piece;
  this.angle = rand(0, 6);
  this.spin = rand(5, 10) * pick([-1, 1]);
};
Wreck.prototype = Object.create(Particle.prototype);
Wreck.prototype.layer = -1;
Wreck.prototype.draw = function(ctx) {
  var left = Math.max(0, this.life / this.maxLife);
  Effects.drawWreck(ctx, this.color, this.piece, this.x, this.y, this.angle + this.spin * (1 - left), Math.min(1, left * 2.5));
};
var breakUp = function(board, ship, count) {
  if((board.cnt[0] || 0) > MAX_PARTICLES) return;
  var first = Math.floor(rand(0, 6)), from = rand(0, 6);
  for(var i = 0; i < count; i++) {
    board.add(new Wreck(ship.x + ship.w / 2, ship.y + ship.h / 2, ship.def.color, (first + i) % 6, from + i * Math.PI * 2 / count, rand(70, 130)));
  }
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

// Two kinds, turned at random, so that two kills in a row never look the same. Big ones leave smoke behind
var BLAST_TIME = 0.5;
var Explosion = function(centerX, centerY, scale) {
  this.size = 78 * (scale || 1);
  this.x = centerX;
  this.y = centerY;
  this.t = 0;
  this.kind = pick(['blast_1', 'blast_2']);
  this.angle = Math.floor(Math.random() * 8) * Math.PI / 4;
  this.smoke = scale > 1.2 && !Effects.reduced ? 3 : 0;
};
Explosion.prototype = new Sprite();
Explosion.prototype.step = function(dt) {
  this.t += dt;
  if(this.smoke && this.t > BLAST_TIME * 0.45) {
    while(this.smoke--) if((this.board.cnt[0] || 0) <= MAX_PARTICLES) this.board.add(new Smoke(this.x + rand(-0.2, 0.2) * this.size, this.y + rand(-0.2, 0.2) * this.size));
    this.smoke = 0;
  }
  if(this.t >= BLAST_TIME) this.board.remove(this);
};
Explosion.prototype.draw = function(ctx) {
  var frame = Math.min(15, Math.floor(this.t / BLAST_TIME * 16)), size = this.size;
  Effects.drawGlow(ctx, '255,170,80', this.x, this.y, size * 1.4, size * 1.4, 0.7 * Math.max(0, 1 - this.t / 0.34));
  ctx.save();
  ctx.translate(this.x, this.y);
  ctx.rotate(this.angle);
  ctx.drawImage(SpriteSheet.sheets[sprites[this.kind].sheet], frame % 4 * 128, Math.floor(frame / 4) * 128, 128, 128, -size / 2, -size / 2, size, size);
  ctx.restore();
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
    // The painted sky of the sector takes the place of the far stars once it is loaded
    if(!clear || !Effects.drawSky(ctx, time)) {
      ctx.drawImage(stars, 0, offset - Game.height, Game.width, Game.height);
      ctx.drawImage(stars, 0, offset, Game.width, Game.height);
      if(clear) Effects.drawFog(ctx, time); // behind the nearer star layers
    }
    if(clear && Game.run && Game.player && Game.player.open > 0) { // Overdrive takes the colour out of the background
      ctx.fillStyle = 'rgba(46,50,62,' + 0.62 * Game.player.open + ')';
      ctx.fillRect(-16, -16, Game.width + 32, Game.height + 32);
    }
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
    Effects.drawSprite(ctx, 'coin', 11.5, top + 18.5, true, 0);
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
      drawBar(ctx, 40, top + 64, Game.width - 80, 5, boss.health / boss.maxHealth, boss.finale ? '#6dffc0' : '#ff4d6d');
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
