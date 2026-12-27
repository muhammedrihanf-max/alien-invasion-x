/**
 * The ten bosses.
 *
 * A boss cycles through a list of attacks. Every phase has its own list and adds something new.
 * Each attack: { time, every, start(boss), shot(boss, i, t), step(boss, dt, t) }. All parts but time are optional.
 */
var BOSSES = {
  5:  { name: 'Overlord',   phases: 2, power: 'Shield Matrix',
        attacks: [['fan', 'shieldMatrix'], ['shieldMatrix', 'ring', 'fan']] },
  10: { name: 'Dragon',     phases: 2, power: 'Fire Breath',
        attacks: [['fireBreath', 'fan'], ['fireBreath', 'ring', 'rain']] },
  15: { name: 'Death Lord', phases: 3, power: 'Reaper Sickles',
        attacks: [['sickles', 'fan'], ['sickles', 'ring'], ['sickles', 'spiral']] },
  20: { name: 'Dark Star',  phases: 3, power: 'Gravity Well',
        attacks: [['gravityWell', 'fan'], ['gravityWell', 'rain'], ['gravityWell', 'spiral']] },
  25: { name: 'The Void',   phases: 3, power: 'Void Portals',
        attacks: [['portals', 'fan'], ['portals', 'ring'], ['portals', 'drones', 'spiral']] },
  30: { name: 'Poseidon',   phases: 4, power: 'Tidal Wave',
        attacks: [['tidalWave', 'fan'], ['tidalWave', 'rain'], ['tidalWave', 'drones', 'ring'], ['tidalWave', 'spiral']] },
  35: { name: 'Arachnis',   phases: 4, power: 'Spider Web',
        attacks: [['webs', 'fan'], ['webs', 'ring'], ['webs', 'drones', 'rain'], ['webs', 'spiral']] },
  40: { name: 'Inferno',    phases: 4, power: 'Meteor Storm',
        attacks: [['meteors', 'fan'], ['meteors', 'fireBreath'], ['meteors', 'drones', 'ring'], ['meteors', 'spiral']] },
  45: { name: 'Comet King', phases: 4, power: 'Cosmic Ray',
        attacks: [['cosmicRay', 'ring'], ['cosmicRay', 'meteors'], ['cosmicRay', 'drones', 'fan'], ['cosmicRay', 'spiral']] },
  50: { name: 'Hive Mind',  phases: 4, power: 'Singularity Spiral',
        attacks: [['spiral', 'drones'], ['portals', 'gravityWell', 'fan'], ['cosmicRay', 'tidalWave', 'drones'],
                  ['spiral', 'cosmicRay', 'gravityWell']] }
};

var BOSS_ATTACKS = {
  fan: { time: 2.6, every: 0.75, shot: function(b) {
    var aim = angleToPlayer(b.cx(), b.muzzle()), n = b.stage < 15 ? 1 : (b.stage > 20 ? 3 : 2);
    for(var i = -n; i <= n; i++) spawnBullet(b.board, b.cx(), b.muzzle(), aim + i * 0.23, b.speed);
  } },
  ring: { time: 2.6, every: 0.85, shot: function(b, k) {
    var n = 9 + Math.floor(b.stage / 7);
    for(var i = 0; i < n; i++) spawnBullet(b.board, b.cx(), b.cy(), (i + (k % 2) / 2) * Math.PI * 2 / n, b.speed * 0.8);
  } },
  rain: { time: 2.8, every: 0.15, shot: function(b, k) { // two curtains that sweep in and out
    var x = b.w * 0.5 * Math.abs(Math.sin(k * 0.33)) + 12;
    spawnBullet(b.board, b.cx() - x * 1.6, b.muzzle() - 30, Math.PI / 2, b.speed);
    spawnBullet(b.board, b.cx() + x * 1.6, b.muzzle() - 30, Math.PI / 2, b.speed);
  } },
  spiral: { time: 4, every: 0.13, shot: function(b, k) {
    var arms = b.stage >= 40 ? 3 : 2;
    for(var i = 0; i < arms; i++) spawnBullet(b.board, b.cx(), b.cy(), k * 0.27 + i * Math.PI * 2 / arms, b.speed * 0.75);
  } },
  drones: { time: 1.6, start: function(b) {
    for(var i = 0; i < 3; i++) {
      var x = 50 + i * 110;
      b.board.add(new Enemy({ type: 'scout', small: true, slot: { x: x, y: 235 }, from: { x: b.cx(), y: b.cy() }, via: { x: x, y: 60 } }));
    }
  } },

  // Overlord: orbs circle the boss and stop shots until they are destroyed
  shieldMatrix: { time: 2.4, every: 0.9, start: function(b) {
    var have = 0;
    b.board.each(OBJECT_ENEMY, function(e) { if(e.orbit) have++; });
    if(!have) for(var i = 0; i < 5; i++) b.board.add(new ShieldOrb(b, i * Math.PI * 2 / 5));
  }, shot: function(b) { spawnBullet(b.board, b.cx(), b.muzzle(), angleToPlayer(b.cx(), b.muzzle()), b.speed); } },

  // Dragon: a stream of fire that sweeps from side to side
  fireBreath: { time: 3.4, every: 0.075, start: function(b) { b.sweep = b.cx() > Game.player.centerX() ? 1 : -1; },
    shot: function(b, k, t) {
      var angle = Math.PI / 2 + b.sweep * Math.cos(t * 1.85) * 0.72;
      spawnBullet(b.board, b.cx(), b.muzzle(), angle + rand(-0.05, 0.05), b.speed * 1.25);
    } },

  // Death Lord: blades fly out, stop and come back
  sickles: { time: 3.2, every: 0.8, shot: function(b, k) {
    b.board.add(new Sickle(b, k % 2 ? 1 : -1));
  } },

  gravityWell: { time: 3.8, start: function(b) {
    b.board.add(new GravityWell(Game.width / 2 + (Game.player.centerX() > Game.width / 2 ? -75 : 75), Game.height * 0.5, b));
  } },

  portals: { time: 3.2, start: function(b) {
    for(var i = 0; i < 3; i++) b.board.add(new Portal(i % 2 ? Game.width - 28 : 28, 175 + i * 55, 0.8 + i * 0.35, b));
  } },

  // Poseidon: walls of shots with one gap. Each gap is close enough to reach from the last one.
  tidalWave: { time: 4.4, every: 1.45, start: function() { this.gap = Game.player.centerX(); },
    shot: function(b) {
      this.gap = clamp(this.gap + (Math.random() < 0.5 ? -1 : 1) * rand(50, 95), 48, Game.width - 48);
      for(var x = 8; x < Game.width; x += 22) {
        if(Math.abs(x - this.gap) > 40) b.board.add(new EnemyMissile(x, b.muzzle() - 40, 0, 125 + b.stage * 0.5));
      }
      Sound.play('alien_fire');
    } },

  // Arachnis: sticky webs that slow the ship, then aimed shots
  webs: { time: 3.2, every: 0.8, start: function(b) {
    for(var i = 0; i < 3; i++) b.board.add(new Web(b, 55 + i * 105 + rand(-15, 15), Game.height * rand(0.6, 0.86)));
  }, shot: function(b, k) {
    if(k < 1) return;
    var aim = angleToPlayer(b.cx(), b.muzzle());
    for(var i = -1; i <= 1; i++) spawnBullet(b.board, b.cx(), b.muzzle(), aim + i * 0.3, b.speed);
  } },

  meteors: { time: 3.6, every: 0.42, shot: function(b, k) {
    b.board.add(new Meteor(k % 3 === 0 ? Game.player.centerX() : rand(25, Game.width - 25)));
  } },

  // Comet King: beams land where the player is, one after the other
  cosmicRay: { time: 3.6, every: 0.8, shot: function(b, k) {
    if(k > 3) return;
    var x = Game.player.centerX();
    b.board.add(new Laser(x, b.muzzle() - 20, 15, 0.8, 0.4, b));
    if(k % 2) b.board.add(new Laser(x + (x < Game.width / 2 ? 105 : -105), b.muzzle() - 20, 15, 0.8, 0.4, b));
  } }
};

var Boss = function(stage) {
  this.stage = stage;
  this.info = BOSSES[stage];
  this.setup('boss_' + stage / 5, { isBoss: true, t: 0, points: 5000, inset: 16 });
  // Tuned for a fight of about half a minute with the upgrades a player has by then
  this.health = this.maxHealth = (850 + 500 * Math.min(1, stage / 25)) * toughness(Game.stage) * (1 + this.info.phases * 0.08);
  this.speed = bulletSpeed(Game.stage) * (0.74 + 0.18 * Math.min(1, stage / 30)); // the first bosses leave more time to react
  this.x = Game.width / 2 - this.w / 2;
  this.y = -this.h;
  this.phase = this.paid = 0;
  this.next = 0;
  this.rest = 1.2;
  this.locked = true; // cannot be hurt while it flies in
  Game.boss = this;
};
Boss.prototype = new Sprite();
Boss.prototype.type = OBJECT_ENEMY;
Boss.prototype.flash = Enemy.prototype.flash;
Boss.prototype.cx = function() { return this.x + this.w / 2; };
Boss.prototype.cy = function() { return this.y + this.h / 2; };
Boss.prototype.muzzle = function() { return this.y + this.h * 0.86; };

Boss.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.hitFlash > 0) this.hitFlash -= dt;

  var homeY = 82;
  if(this.y < homeY - 4 && this.locked) {
    this.y += Math.max(30, (homeY - this.y) * 1.6) * dt;
    if(this.y >= homeY - 4) {
      this.locked = false;
      this.arrived = this.t;
      Story.bossLine(this.stage);
    }
    return;
  }
  var sway = this.t - this.arrived;
  this.x = Game.width / 2 - this.w / 2 + Math.sin(sway * 0.62) * 68;
  this.y = homeY - 4 + Math.sin(sway * 1.3) * 9;
  if(this.board.collide(this, OBJECT_PLAYER)) Game.player.hit();
  if(Game.player.gone || Game.run.clearing) return;

  if(this.rest > 0) {
    this.rest -= dt;
    if(this.rest <= 0) {
      this.locked = false;
      var list = this.info.attacks[this.phase];
      this.attack = BOSS_ATTACKS[list[this.next++ % list.length]];
      this.attackTime = 0;
      this.shots = 0;
      if(this.attack.start) this.attack.start(this);
    }
    return;
  }
  this.attackTime += dt;
  while(this.attack.shot && this.shots * this.attack.every <= this.attackTime && this.attackTime < this.attack.time) {
    this.attack.shot(this, this.shots++, this.attackTime);
    Sound.play('alien_fire');
  }
  if(this.attackTime >= this.attack.time) this.rest = Math.max(0.55, 1.15 - this.phase * 0.18 - heat() * 0.03);
};

Boss.prototype.hit = function(damage) {
  if(this.gone || this.locked) return;
  this.health -= damage;
  this.flash();
  Sound.play('tick');
  // Every tenth of its health pays out: a lost fight still brings the next upgrade closer. Every third drops a power-up.
  var paid = Math.floor((1 - this.health / this.maxHealth) * 10);
  if(paid > this.paid) {
    dropCoins(this.board, this.cx(), this.muzzle(), 3 * (paid - this.paid));
    if(Math.floor(paid / 3) > Math.floor(this.paid / 3)) this.board.add(new Pickup(choosePowerup(Game.run), this.cx(), this.muzzle()));
    this.paid = paid;
  }
  if(this.health <= 0) {
    if(this.board.remove(this)) this.die();
    return;
  }
  var phase = Math.floor((1 - this.health / this.maxHealth) * this.info.phases);
  if(phase > this.phase) this.changePhase(phase);
};

// A short break: the air clears and the next set of attacks begins
Boss.prototype.changePhase = function(phase) {
  var board = this.board;
  this.phase = phase;
  this.next = 0;
  this.rest = 1.5;
  this.locked = true;
  this.health = this.maxHealth * (1 - phase / this.info.phases); // a strong hit cannot skip a phase
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) { board.remove(b); });
  board.add(new Shockwave(this.cx(), this.cy(), '255,120,150', 260));
  dropCoins(board, this.cx(), this.cy(), 6);
  Game.shake(0.5, 16);
  Game.slowMotion(0.35, 0.3);
  Sound.play('boom');
  Sound.setIntensity(2);
};

Boss.prototype.die = function() {
  var board = this.board, cx = this.cx(), cy = this.cy(), run = Game.run, w = this.w, h = this.h;
  run.addKill(this);
  if(run.mode === 'campaign') run.clearing = true;
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) { board.remove(b); });
  board.each(OBJECT_ENEMY, function(e) { if(!e.gone) { board.remove(e); board.add(new Explosion(e.x + e.w / 2, e.y + e.h / 2)); } });
  for(var i = 0; i < 9; i++) {
    board.add(new Delay(i * 0.11, function() {
      board.add(new Explosion(cx + rand(-w, w) * 0.4, cy + rand(-h, h) * 0.4, rand(1, 2.2)));
      Sound.play('explosion');
    }));
  }
  board.add(new Shockwave(cx, cy, '255,220,150', 420));
  burst(board, cx, cy, ['#FF3333', '#f2c94c', '#00f2fe', '#ffffff', '#9b51e0'], 70, 300);
  dropCoins(board, cx, cy, 18);
  popup(this.info.name.toUpperCase() + ' DESTROYED', Game.width / 2, Game.height * 0.42, '#ffd75e', 20);
  Game.shake(1.1, 28);
  Game.vibrate(250);
  Game.slowMotion(1, 0.22);
  Sound.play('boom');
  if(run.mode === 'endless') Progress.count('bosses');
};

Boss.prototype.draw = function(ctx) {
  var hurt = 1 - this.health / this.maxHealth;
  Effects.drawGlow(ctx, '255,70,90', this.cx(), this.cy(), this.w * 2, this.h * 1.6, 0.18 + hurt * 0.3);
  Effects.drawSprite(ctx, this.sprite, this.x, this.y, false);
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash);
  if(this.rest > 0 && this.rest < 0.55) { // the next attack is coming
    var size = (0.55 - this.rest) * 170;
    Effects.drawGlow(ctx, '255,70,120', this.cx(), this.muzzle(), size, size, 1);
  }
  if(this.locked && this.phase > 0) {
    ctx.strokeStyle = 'rgba(255,170,190,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(this.cx(), this.cy(), this.w * 0.62, this.h * 0.58, 0, 0, 7);
    ctx.stroke();
  }
};

// --- Things that bosses use --------------------------------------------------

var ShieldOrb = function(boss, angle) {
  this.boss = boss;
  this.angle = angle;
  this.orbit = this.optional = true;
  this.w = this.h = 26;
  this.t = 0;
  this.health = 95 * toughness(Game.stage);
  this.place();
};
ShieldOrb.prototype = new Sprite();
ShieldOrb.prototype.type = OBJECT_ENEMY;
ShieldOrb.prototype.flash = Enemy.prototype.flash;
ShieldOrb.prototype.place = function() {
  this.x = this.boss.cx() + Math.cos(this.angle) * 88 - 13;
  this.y = this.boss.cy() + 34 + Math.sin(this.angle) * 74 - 13;
};
ShieldOrb.prototype.step = function(dt) {
  this.t += dt;
  this.angle += dt * 1.3;
  if(this.hitFlash > 0) this.hitFlash -= dt;
  this.place();
  if(this.board.collide(this, OBJECT_PLAYER)) Game.player.hit();
};
ShieldOrb.prototype.hit = function(damage) {
  this.health -= damage;
  this.flash();
  if(this.health > 0 || !this.board.remove(this)) return;
  Game.run.addCharge(5);
  burst(this.board, this.x + 13, this.y + 13, ['#ffb36b', '#ffffff'], 12, 130);
  dropCoins(this.board, this.x + 13, this.y + 13, 1);
  Sound.play('explosion');
};
ShieldOrb.prototype.draw = function(ctx) {
  var cx = this.x + 13, cy = this.y + 13;
  Effects.drawGlow(ctx, '255,150,70', cx, cy, 60, 60, 0.9);
  ctx.fillStyle = this.hitFlash > 0 ? '#ffe6cc' : '#c65a1e';
  ctx.strokeStyle = '#ffd2a1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, 7);
  ctx.fill();
  ctx.stroke();
};

var Sickle = function(boss, side) {
  this.w = this.h = 30;
  this.inset = 6;
  this.x = boss.cx() - 15 + side * 34;
  this.y = boss.muzzle() - 30;
  var aim = angleToPlayer(this.x + 15, this.y + 15);
  this.vx = Math.cos(aim) * 270 + side * 55;
  this.vy = Math.sin(aim) * 270;
  this.back = { x: -this.vx * 0.62, y: -this.vy * 0.62 };
  this.t = 0;
};
Sickle.prototype = new Sprite();
Sickle.prototype.type = OBJECT_ENEMY_PROJECTILE;
Sickle.prototype.layer = 2;
Sickle.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  var k = clamp(this.t / 1.9, 0, 1); // eases from forwards to backwards
  this.x += (this.vx * (1 - k) + this.back.x * k) * dt;
  this.y += (this.vy * (1 - k) + this.back.y * k) * dt;
  if(this.y < -40 || this.t > 5) { this.board.remove(this); return; }
  hurtOrGraze(this);
};
Sickle.prototype.draw = function(ctx) {
  Effects.drawGlow(ctx, '255,60,120', this.x + 15, this.y + 15, 62, 62, 0.75);
  ctx.save();
  ctx.translate(this.x + 15, this.y + 15);
  ctx.rotate(this.t * 13);
  ctx.fillStyle = '#ffe3ec';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0.2, Math.PI + 0.5);
  ctx.arc(0, -5, 12, Math.PI + 0.2, 0.25, true);
  ctx.fill();
  ctx.restore();
};

// Pulls the ship in and throws out rings
var GravityWell = function(x, y, boss) {
  this.cx = x;
  this.cy = y;
  this.x = x - 15;
  this.y = y - 15;
  this.w = this.h = 30;
  this.inset = 7;
  this.t = 0;
  this.nextRing = 1.1;
  this.boss = boss;
  this.beam = true; // Overdrive does not turn it into a coin
};
GravityWell.prototype = new Sprite();
GravityWell.prototype.type = OBJECT_ENEMY_PROJECTILE;
GravityWell.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.t > 3.8 || this.boss.gone) { this.board.remove(this); return; }
  if(this.t < 0.7 || Game.player.gone) return;
  var p = Game.player, dx = this.cx - p.centerX(), dy = this.cy - p.centerY(), d = Math.hypot(dx, dy) || 1;
  p.x += dx / d * 74 * dt;
  p.y += dy / d * 74 * dt;
  if(this.board.overlap(this, p)) p.hit();
  if(this.t > this.nextRing) {
    this.nextRing += 1;
    for(var i = 0; i < 8; i++) spawnBullet(this.board, this.cx, this.cy, i * Math.PI / 4 + this.t, 100);
    Sound.play('alien_fire');
  }
};
GravityWell.prototype.draw = function(ctx) {
  var grow = Math.min(1, this.t / 0.7) * Math.min(1, (3.8 - this.t) * 3);
  Effects.drawGlow(ctx, '255,70,120', this.cx, this.cy, 130 * grow, 130 * grow, 0.7);
  for(var i = 0; i < 3; i++) { // rings that shrink towards the middle show the pull
    var r = (1 - (this.t * 0.8 + i / 3) % 1) * 78;
    ctx.strokeStyle = 'rgba(255,150,185,' + 0.55 * grow * (1 - r / 90) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, r, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#05030c';
  ctx.beginPath();
  ctx.arc(this.cx, this.cy, 13 * grow, 0, 7);
  ctx.fill();
};

// Opens at the side of the screen, then shoots at the player
var Portal = function(x, y, warn, boss) {
  this.x = x;
  this.y = y;
  this.warn = warn;
  this.left = 3;
  this.t = 0;
  this.boss = boss;
};
Portal.prototype = new Sprite();
Portal.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.boss.gone || Game.run.clearing || this.left <= 0) { this.board.remove(this); return; }
  if(this.t < this.warn || Game.player.gone) return;
  this.warn += 0.5;
  this.left--;
  var aim = angleToPlayer(this.x, this.y);
  for(var i = -1; i <= 1; i++) spawnBullet(this.board, this.x, this.y, aim + i * 0.22, this.boss.speed * 0.9);
  Sound.play('alien_fire');
};
Portal.prototype.draw = function(ctx) {
  var grow = Math.min(1, this.t / 0.6);
  Effects.drawGlow(ctx, '255,70,120', this.x, this.y, 80 * grow, 80 * grow, 0.8);
  ctx.strokeStyle = '#ff9dbb';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#10051c';
  ctx.beginPath();
  ctx.ellipse(this.x, this.y, 11 * grow, 20 * grow, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
};

var Web = function(boss, x, y) {
  this.from = { x: boss.cx(), y: boss.muzzle() };
  this.tx = x;
  this.ty = y;
  this.t = 0;
  this.x = this.from.x;
  this.y = this.from.y;
};
Web.prototype = new Sprite();
Web.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  var k = Math.min(1, this.t / 0.7), p = Game.player;
  this.x = this.from.x + (this.tx - this.from.x) * k;
  this.y = this.from.y + (this.ty - this.from.y) * k;
  if(this.t > 4.6 || Game.run.clearing) { this.board.remove(this); return; }
  if(k === 1 && !p.gone && Math.hypot(p.centerX() - this.x, p.centerY() - this.y) < 44) p.slowed = 0.12;
};
Web.prototype.draw = function(ctx) {
  var size = this.t < 0.7 ? 10 : 44 * Math.min(1, (this.t - 0.7) * 6 + 0.25), i;
  ctx.save();
  ctx.translate(this.x, this.y);
  ctx.globalAlpha = Math.min(1, (4.6 - this.t) * 2) * 0.75;
  ctx.strokeStyle = '#dfe6ff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for(i = 0; i < 8; i++) {
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(i * Math.PI / 4) * size, Math.sin(i * Math.PI / 4) * size);
  }
  for(var r = 1; r <= 3; r++) {
    for(i = 0; i <= 8; i++) ctx[i ? 'lineTo' : 'moveTo'](Math.cos(i * Math.PI / 4) * size * r / 3.2, Math.sin(i * Math.PI / 4) * size * r / 3.2);
  }
  ctx.stroke();
  ctx.restore();
};

// A marked lane, then a burning rock falls down it
var Meteor = function(x) {
  this.setup('asteroid_1', { t: 0 });
  this.x = x - this.w / 2;
  this.y = -this.h - 10;
  this.inset = 9;
};
Meteor.prototype = new Sprite();
Meteor.prototype.type = OBJECT_ENEMY_PROJECTILE;
Meteor.prototype.layer = 1;
Meteor.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.t < 0.75) return;
  this.y += 330 * dt;
  if(Math.random() < dt * 30) spark(this.board, this.x + this.w / 2, this.y + 6, pick(['#ff8a3c', '#ffd75e']), rand(-20, 20), -60, 0.4, 4);
  if(this.y > Game.height) { this.board.remove(this); return; }
  hurtOrGraze(this);
};
Meteor.prototype.draw = function(ctx) {
  var cx = this.x + this.w / 2;
  if(this.t < 0.75) {
    ctx.fillStyle = 'rgba(255,80,110,' + 0.22 * (0.4 + this.t) + ')';
    ctx.fillRect(cx - 14, 0, 28, Game.height);
    ctx.fillStyle = '#ff7d9c';
    ctx.beginPath();
    ctx.moveTo(cx - 8, 96);
    ctx.lineTo(cx + 8, 96);
    ctx.lineTo(cx, 108);
    ctx.fill();
    return;
  }
  Effects.drawGlow(ctx, '255,120,60', cx, this.y + this.h / 2 - 8, 92, 110, 1);
  ctx.save();
  ctx.translate(cx, this.y + this.h / 2);
  ctx.rotate(this.t * 4);
  Effects.drawSprite(ctx, this.sprite, -this.w / 2, -this.h / 2, false);
  ctx.restore();
};
