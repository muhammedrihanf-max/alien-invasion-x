/**
 * The ten bosses.
 *
 * A boss cycles through a list of attacks. Every phase has its own list and adds something new.
 * Each attack: { time, every, size(boss), start(boss), shot(boss, i, t) }. All parts but time are optional.
 * size: how many shots one beat adds. A beat that does not fit under the shot limit is left out.
 * layers: the pictures of a boss with moving parts, and paint(ctx, boss) that draws them, with 0, 0 in the middle of the boss.
 * boss.open goes from 0 to 1 before an attack, boss.turn grows all the time, faster with damage, and boss.kick is the recoil (1 to 0).
 * fly(boss, seconds since it arrived, dt): sets boss.homeX and boss.dy, its place. jumps: it moves by disappearing.
 * tough: more or less health than its stage asks for, to keep fights at 20 to 50 seconds.
 * hard: the move that has another form in the last phase (BOSS_ATTACKS[name + 'Hard']).
 * own: its own moves. After one of them its weak point ([x, y] from the middle) is open for a while and takes more damage.
 */
var part = function(ctx, name, frame, o) { // o: { x, y } moved, { angle, wide, size } turned, squeezed and scaled around the point { px, py }, flash
  var s = sprites[name], at = s.at[frame];
  o = o || {};
  var px = o.px || 0, py = o.py || 0;
  ctx.save(); // the flash is softer than on a ship: only some parts have one
  ctx.translate(px + (o.x || 0), py + (o.y || 0));
  if(o.angle) ctx.rotate(o.angle);
  if(o.wide || o.size) ctx.scale((o.wide || 1) * (o.size || 1), o.size || 1);
  Effects.drawSprite(ctx, name, at[0] - px - s.w / 2, at[1] - py - s.h / 2, false, frame);
  if(o.flash > 0) Effects.drawHitFlash(ctx, name, at[0] - px - s.w / 2, at[1] - py - s.h / 2, o.flash * 0.5, frame);
  ctx.restore();
};
// Bodies of bosses 30 to 50: whole, broken in the last phase, freed
var look = function(b) { return b.free ? 2 : b.last ? 1 : 0; };
// Draws only a slice of what follows, around the point x, y
var slice = function(ctx, x, y, from, to) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, 160, from, to);
  ctx.closePath();
  ctx.clip();
};
var smooth = function(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

var BOSSES = {
  5:  { name: 'Overlord',   phases: 2, power: 'Shield Matrix', tough: 1, color: '#b0452c',
        layers: ['boss_1_body', 'boss_1_pod', 'boss_1_lid'], weak: [0, 16], own: ['shieldMatrix', 'gate'],
        attacks: [['shieldMatrix', 'fan'], ['gate', 'shieldMatrix']],
        fly: function(b, t, dt) { // heavy: it stops at three places
          var goal = Game.width / 2 + [0, 62, 0, -62][Math.floor(t / 2.2) % 4];
          b.homeX += clamp((goal - b.homeX) * 2.2, -52, 52) * dt;
          b.dy = Math.sin(t * 1.1) * 4;
        },
        paint: function(ctx, b) { // the cannons kick in turn, the plates slide away from the eye
          part(ctx, 'boss_1_body', b.last ? 1 : 0, { flash: b.hitFlash });
          for(var i = 0; i < 2; i++) {
            part(ctx, 'boss_1_pod', i, { y: b.beats % 2 === i ? -6 * b.kick : 0 });
            part(ctx, 'boss_1_lid', i, { x: (i ? 17 : -17) * smooth(b.open) });
          }
        } },
  10: { name: 'Dragon',     phases: 2, power: 'Fire Breath', tough: 1.2, color: '#7a3aa8',
        layers: ['boss_2_tail', 'boss_2_wing', 'boss_2_body', 'boss_2_head'], weak: [0, 9], own: ['fireBreath', 'wingBeat'],
        attacks: [['fireBreath', 'fan'], ['wingBeat', 'fireBreath']],
        fly: function(b, t) { // like a snake
          b.homeX = Game.width / 2 + Math.sin(t * 0.78) * 72;
          b.dy = Math.sin(t * 1.56) * 14;
        },
        paint: function(ctx, b) {
          // The wings pull in slowly and beat out fast. fold: 0 = wide
          var fold = 0.14 + 0.14 * Math.sin(b.t * 3), beat = b.beatPart();
          if(b.doing === 'wingBeat') fold = beat < 0.18 ? 0.95 * (1 - beat / 0.18) : 0.95 * smooth((beat - 0.18) / 0.75);
          part(ctx, 'boss_2_tail', 0, { py: -26, angle: b.tail * 0.7 + Math.sin(b.t * 2.2) * 0.12 });
          for(var i = 0; i < 2; i++) part(ctx, 'boss_2_wing', i, { px: i ? 13 : -13, py: 17, wide: 1 - fold * 0.62, angle: (i ? -1 : 1) * fold * 0.55 });
          part(ctx, 'boss_2_body', b.last ? 1 : 0, { flash: b.hitFlash });
          var jaw = b.doing === 'wingBeat' ? 0 : b.open;
          part(ctx, 'boss_2_head', Math.round(jaw * 2), { py: 40, angle: -b.lean * 0.4, flash: b.hitFlash });
          if(b.doing === 'fireBreath') Effects.drawGlow(ctx, '255,150,50', b.lean * 14, 74, 70 * jaw, 70 * jaw, 0.8);
        } },
  15: { name: 'Death Lord', phases: 3, power: 'Reaper Sickles', tough: 1.35, color: '#5a6a78', jumps: true,
        layers: ['boss_3_blade', 'boss_3_body', 'boss_3_skull'], weak: [0, 29], own: ['sickles', 'harvest'],
        attacks: [['sickles', 'fan'], ['harvest', 'sickles'], ['sickles', 'harvest']],
        paint: function(ctx, b) { // the blades rise before an attack and swing when it comes
          var up = smooth(b.open) * 0.5 + Math.sin(b.t * 1.7) * 0.05;
          for(var i = 0; i < 2; i++) {
            var swing = b.doing === 'harvest' || b.beats % 2 === i || b.last ? b.kick * 1.1 : 0;
            part(ctx, 'boss_3_blade', i, { px: i ? 60 : -60, angle: (i ? -1 : 1) * (up - swing) });
          }
          part(ctx, 'boss_3_body', b.last ? 1 : 0, { flash: b.hitFlash });
          part(ctx, 'boss_3_skull', Math.round(b.open * 2), { flash: b.hitFlash });
        } },
  20: { name: 'Dark Star',  phases: 3, power: 'Gravity Well', tough: 1.08, color: '#8a4a34',
        layers: ['boss_4_star', 'boss_4_cage', 'boss_4_halo', 'boss_4_gun'], weak: [0, 36], own: ['gravityWell', 'collapse'],
        attacks: [['gravityWell', 'fan'], ['collapse', 'gravityWell'], ['gravityWell', 'collapse']],
        fly: function(b, t) { // it hardly moves; the cage does
          b.homeX = Game.width / 2 + Math.sin(t * 0.35) * 24;
          b.dy = Math.sin(t * 0.9) * 5;
        },
        paint: function(ctx, b) {
          var heat = b.phase, glow = 130 + 14 * Math.sin(b.t * 2.4) + heat * 24;
          Effects.drawGlow(ctx, '255,140,50', 0, 0, glow, glow, 0.35 + heat * 0.15);
          part(ctx, 'boss_4_star', heat, { flash: b.hitFlash });
          ctx.save();
          ctx.scale(1, 0.95);
          part(ctx, 'boss_4_halo', 0, { angle: -b.turn * 1.5 });
          part(ctx, 'boss_4_cage', 0, { angle: b.turn * 0.8 });
          ctx.restore();
          part(ctx, 'boss_4_gun', 0, { y: -5 * b.kick });
          Effects.drawGlow(ctx, '255,90,60', 0, 36, 60 * b.open, 60 * b.open, 0.9);
        } },
  25: { name: 'The Void',   phases: 3, power: 'Void Portals', tough: 1, color: '#5a4a9a', jumps: true, weak: [0, 0], own: ['portals', 'exchange'], layers: ['boss_5_ring', 'boss_5_door', 'boss_5_body'],
        paint: function(ctx, b) {
          var step = Math.round(b.open * 3), broken = b.last ? 1 : 0;
          ctx.save();
          ctx.scale(1, 0.95); // the ring lies flat like the rest of the ship, which is seen from a slight angle
          ctx.rotate(b.turn);
          paintLayer(ctx, 'boss_5_ring', step, 0);
          ctx.restore();
          paintLayer(ctx, 'boss_5_door', step, b.hitFlash);
          Effects.drawGlow(ctx, '140,90,255', 0, 0, 90 * b.open, 90 * b.open, 0.75);
          paintLayer(ctx, 'boss_5_body', broken, b.hitFlash);
        },
        attacks: [['portals', 'ring'], ['exchange', 'portals'], ['portals', 'exchange']] },
  30: { name: 'Poseidon',   phases: 4, power: 'Tidal Wave', tough: 1, color: '#2a6f8f',
        layers: ['boss_6_tail', 'boss_6_fin', 'boss_6_body', 'boss_6_trident'], weak: [0, 0], own: ['tidalWave', 'undertow'],
        attacks: [['tidalWave', 'fan'], ['undertow', 'ring'], ['tidalWave', 'undertow'], ['tidalWave', 'undertow']],
        fly: function(b, t) { // long glides from edge to edge
          b.homeX = Game.width / 2 + Math.sin(t * 0.5) * 74;
          b.dy = Math.sin(t * 1) * 7;
        },
        paint: function(ctx, b) {
          var flow = Math.sin(b.t * 2.4) * (b.doing === 'undertow' ? 0.17 : 0.08) + b.open * 0.1;
          part(ctx, 'boss_6_tail', 0, { py: -30, angle: b.tail * 0.6 + Math.sin(b.t * 2) * 0.16 });
          for(var i = 0; i < 2; i++) part(ctx, 'boss_6_fin', i, { px: i ? 12 : -12, wide: 1 - Math.abs(flow) * 0.7, angle: (i ? 1 : -1) * flow });
          part(ctx, 'boss_6_body', look(b), { flash: b.hitFlash });
          part(ctx, 'boss_6_trident', 0, { y: 7 * smooth(b.open) - 5 * b.kick });
          Effects.drawGlow(ctx, '255,205,90', 0, 84 + 7 * b.open, 66 * b.open, 66 * b.open, 0.9);
        } },
  35: { name: 'Arachnis',   phases: 4, power: 'Spider Web', tough: 1, color: '#4a4a5c',
        layers: ['boss_7_legs', 'boss_7_body', 'boss_7_abdomen'], weak: [0, -38], own: ['webs', 'legStrike'],
        attacks: [['webs', 'fan'], ['legStrike', 'ring'], ['webs', 'legStrike'], ['webs', 'legStrike']],
        fly: function(b, t) { // short quick steps, then still
          var X = [0, 32, 62, 36, 4, -30, -62, -34], Y = [0, 8, 3, 11, 2, 9, 0, 6], n = Math.floor(t / 1.15), k = smooth((t % 1.15) / 0.26);
          b.homeX = Game.width / 2 + X[n % 8] + (X[(n + 1) % 8] - X[n % 8]) * k;
          b.dy = Y[n % 8] + (Y[(n + 1) % 8] - Y[n % 8]) * k;
          b.stride = Math.sin(k * Math.PI) * (n % 2 ? 1 : -1);
        },
        paint: function(ctx, b) { // the legs move in two groups; the abdomen pulses before webs
          var rear = b.doing === 'legStrike' ? smooth(b.open) * 0.1 - b.kick * 0.2 : 0, step = (b.stride || 0) * 0.11;
          part(ctx, 'boss_7_legs', 0, { angle: step + rear + Math.sin(b.t * 1.3) * 0.012 });
          part(ctx, 'boss_7_legs', 1, { angle: -step - rear - Math.sin(b.t * 1.3) * 0.012 });
          part(ctx, 'boss_7_abdomen', look(b), { py: -4, flash: b.hitFlash, size: 1 + b.open * (0.05 + 0.05 * Math.sin(b.t * 13)) });
          part(ctx, 'boss_7_body', look(b), { flash: b.hitFlash });
        } },
  40: { name: 'Inferno',    phases: 4, power: 'Meteor Storm', tough: 1.1, color: '#6a2a18',
        layers: ['boss_8_body', 'boss_8_spikes', 'boss_8_jaw'], weak: [0, 46], own: ['meteors', 'eruption'],
        attacks: [['meteors', 'fan'], ['eruption', 'ring'], ['meteors', 'eruption'], ['meteors', 'eruption']],
        fly: function(b, t, dt) { // sinks a little lower in each phase and shakes before it erupts
          var shake = Effects.reduced ? 0 : 1.6 * b.open;
          b.sink = (b.sink || 0) + (b.phase * 9 - (b.sink || 0)) * Math.min(1, dt * 1.5);
          b.homeX = Game.width / 2 + Math.sin(t * 0.45) * 52 + Math.sin(t * 47) * shake;
          b.dy = Math.sin(t * 0.9) * 5 + b.sink;
        },
        paint: function(ctx, b) {
          var up = smooth(b.open), heat = 0.25 + b.phase * 0.15 + up * 0.25;
          Effects.drawGlow(ctx, '255,120,40', 0, -8, 230, 210, heat);
          part(ctx, 'boss_8_body', look(b), { flash: b.hitFlash });
          part(ctx, 'boss_8_spikes', 0, { py: 10, y: -5 * up, size: 1 + 0.28 * up });
          for(var i = 0; i < 2; i++) part(ctx, 'boss_8_jaw', i, { px: i ? 13 : -13, py: 38, angle: (i ? -1 : 1) * 0.5 * up });
          Effects.drawGlow(ctx, b.free ? '110,255,190' : '255,170,70', 0, 48, 80 * up, 70 * up, 0.9);
        } },
  45: { name: 'Comet King', phases: 4, power: 'Cosmic Ray', tough: 0.95, color: '#7fb4dc', hard: 'cosmicRay',
        layers: ['boss_9_body', 'boss_9_crown', 'boss_9_wing'], weak: [0, 25], own: ['cosmicRay', 'crownShards'],
        attacks: [['cosmicRay', 'ring'], ['crownShards', 'fan'], ['cosmicRay', 'crownShards'], ['cosmicRay', 'crownShards']],
        fly: function(b, t, dt) { // a dash, then a long rest
          var goal = Game.width / 2 + [0, 62, -56, 26, -64, 44][Math.floor(t / 2.5) % 6];
          b.homeX += (goal - b.homeX) * Math.min(1, dt * 6);
          b.dy = Math.sin(t * 1.2) * 5;
          if(b.points === undefined) b.points = 9;
          if(b.doing !== 'crownShards' || b.rest > 0) b.points = Math.min(9, b.points + dt * 8); // the points of the crown grow back
        },
        paint: function(ctx, b) {
          var turn = b.turn * 0.7, used = 9 - Math.floor(b.points === undefined ? 9 : b.points), step = Math.PI * 2 / 9;
          for(var i = 0; i < 2; i++) part(ctx, 'boss_9_wing', i, { x: (i ? 1 : -1) * 4 * smooth(b.open), y: Math.sin(b.t * 2 + i) * 2 - Math.abs(b.lean) * 6, angle: b.lean * 0.1 });
          part(ctx, 'boss_9_body', look(b), { flash: b.hitFlash });
          if(used) {
            part(ctx, 'boss_9_crown', 1, { py: 13.2, angle: turn });
            ctx.save();
            slice(ctx, 0, 13.2, Math.PI / 2 + turn + (used - 0.5) * step, Math.PI / 2 + turn + 8.5 * step);
          }
          if(used < 9) part(ctx, 'boss_9_crown', 0, { py: 13.2, angle: turn });
          if(used) ctx.restore();
        } },
  50: { name: 'Hive Mind',  phases: 4, power: 'Singularity Spiral', tough: 1.45, hard: 'spiral',
        layers: ['boss_10_crowd', 'boss_10_arms', 'boss_10_body', 'boss_10_iris'], weak: [0, -2], own: ['spiral', 'remember', 'rememberMore'],
        attacks: [['spiral', 'drones'], ['remember', 'rememberMore'], ['remember', 'spiral'], ['spiral']],
        fly: function(b, t, dt) { // still at first, then it drifts to the player's side
          var goal = b.phase === 0 || b.finale ? Game.width / 2 : clamp(Game.player.centerX(), 112, 208);
          b.homeX += clamp(goal - b.homeX, -20, 20) * dt;
          b.dy = Math.sin(t * 0.8) * 5;
        },
        paint: function(ctx, b) {
          var free = b.free || (b.finale && b.finale.shut > 0), green = b.greens(), lid = b.finale ? b.finale.lid : 1;
          part(ctx, 'boss_10_crowd', 0);
          if(green) { // the captured ships wake up one after the other
            ctx.save();
            var from = Math.PI - 0.19 + Math.PI / 16;
            slice(ctx, 0, 0, from - green * Math.PI / 8 + (green > 15 ? 0.001 : 0), from);
            part(ctx, 'boss_10_crowd', 1);
            ctx.restore();
          }
          part(ctx, 'boss_10_arms', 0, { angle: Math.sin(b.t * 1.1) * 0.09, size: 1 + Math.sin(b.t * 1.7) * 0.025 - b.open * 0.05 + b.kick * 0.03 });
          part(ctx, 'boss_10_body', free ? 1 : 0, { flash: b.hitFlash });
          if(lid > 0.04) { // the eye follows the player
            var p = Game.player, dx = p ? p.centerX() - b.cx() : 0, dy = p ? p.centerY() - b.cy() : 1, d = Math.hypot(dx, dy) || 1;
            ctx.save();
            ctx.translate(dx / d * 6, dy / d * 5 - 2.4);
            ctx.scale(1, lid);
            ctx.translate(0, 2.4);
            part(ctx, 'boss_10_iris', free ? 1 : 0);
            ctx.restore();
          }
          if(b.rest <= 0 && b.attack === BOSS_ATTACKS.spiralHard && b.attackTime > 1.95 && b.attackTime < 2.75) { // the arms are about to turn
            var w = (b.attackTime - 1.95) / 0.8;
            Effects.drawGlow(ctx, '255,70,120', 0, 0, 230 * w, 230 * w, 0.9);
            ctx.strokeStyle = 'rgba(255,190,210,0.9)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 62, -w * 5, -w * 5 + 1.6);
            ctx.moveTo(-62 * Math.cos(w * 5), 62 * Math.sin(w * 5));
            ctx.arc(0, 0, 62, Math.PI - w * 5, Math.PI - w * 5 + 1.6);
            ctx.stroke();
          }
        } }
};
// What the Hive Mind remembers in its second and third phase: [boss, its signature, its second move]
var MEMORIES = [null, [[10, 'fireBreath', 'wingBeat'], [15, 'sickles', 'harvest'], [20, 'gravityWell', 'collapse']],
  [[25, 'portals'], [30, 'tidalWave'], [45, 'cosmicRay']]];

var BOSS_ATTACKS = {
  fan: { time: 2.6, every: 0.75, size: function(b) { return b.stage < 15 ? 3 : (b.stage > 20 ? 7 : 5); }, shot: function(b) {
    var aim = angleToPlayer(b.cx(), b.muzzle()), n = b.stage < 15 ? 1 : (b.stage > 20 ? 3 : 2);
    for(var i = -n; i <= n; i++) spawnBullet(b.board, b.cx(), b.muzzle(), aim + i * 0.23, b.speed, NEEDLE);
  } },
  ring: { time: 2.6, every: 0.85, size: function(b) { return 9 + Math.floor(b.stage / 7); }, shot: function(b, k) {
    var n = 9 + Math.floor(b.stage / 7);
    for(var i = 0; i < n; i++) spawnBullet(b.board, b.cx(), b.cy(), (i + (k % 2) / 2) * Math.PI * 2 / n, b.speed * 0.8, RING_SHOT);
  } },
  rain: { time: 2.8, every: 0.15, size: function() { return 2; }, shot: function(b, k) { // two curtains that sweep in and out
    var x = Math.min(55, b.w * 0.5) * Math.abs(Math.sin(k * 0.33)) + 12;
    spawnBullet(b.board, b.cx() - x * 1.6, b.muzzle() - 30, Math.PI / 2, b.speed);
    spawnBullet(b.board, b.cx() + x * 1.6, b.muzzle() - 30, Math.PI / 2, b.speed);
  } },
  spiral: { time: 4, every: 0.13, size: function(b) { return b.stage >= 40 ? 3 : 2; }, shot: function(b, k) {
    if(b.stage === 50) this.look(b, k);
    var arms = b.stage >= 40 ? 3 : 2;
    for(var i = 0; i < arms; i++) spawnBullet(b.board, b.cx(), b.cy(), k * 0.27 + i * Math.PI * 2 / arms, b.speed * 0.75, RING_SHOT);
  }, look: function(b, k) { // the eye shoots where it looks, so that nobody can sit still in a gap
    if(k % 8 === 7) spawnBullet(b.board, b.cx(), b.cy(), angleToPlayer(b.cx(), b.cy()), b.speed * 1.15, NEEDLE);
  } },
  drones: { time: 1.6, start: function(b) {
    for(var i = 0; i < 3; i++) {
      var x = 50 + i * 110;
      b.board.add(new Enemy({ type: 'scout', small: true, slot: { x: x, y: 235 }, from: { x: b.cx(), y: b.cy() }, via: { x: x, y: 60 } }));
    }
  } },

  // Overlord: orbs circle the boss and stop shots until they are destroyed
  shieldMatrix: { time: 2.4, every: 1.25, start: function(b) {
    var have = 0;
    b.board.each(OBJECT_ENEMY, function(e) { if(e.orbit) have++; });
    if(!have) for(var i = 0; i < 5; i++) b.board.add(new ShieldOrb(b, i * Math.PI * 2 / 5));
  }, shot: function(b) { spawnBullet(b.board, b.cx(), b.muzzle(), angleToPlayer(b.cx(), b.muzzle()), b.speed, NEEDLE); } },

  // Dragon: a stream of fire that sweeps from side to side
  fireBreath: { time: 3.4, every: 0.11, start: function(b) { b.sweep = b.cx() > Game.player.centerX() ? 1 : -1; },
    shot: function(b, k, t) {
      if(b.stage === 10 && b.last) { // two fast sweeps with a pause between them
        if(t > 1.35 && t < 2.05) return;
        if(t >= 2.05) t -= 0.35;
        t = t * 1.26;
      }
      if(b.stage === 10 && k % 4 === 3) return; // holes in the stream of the first dragon
      var angle = Math.PI / 2 + b.sweep * Math.cos(t * 1.85) * 0.72;
      spawnBullet(b.board, b.cx(), b.muzzle(), angle + rand(-0.05, 0.05), b.speed * 1.25, DROP);
    } },

  // Each beat of the wings pushes one curved row outwards
  wingBeat: { time: 3.6, every: 1.15, size: function() { return 8; }, shot: function(b, k) {
    var n = k % 2 ? 7 : 8;
    for(var i = 0; i < n; i++) {
      var u = (i - (n - 1) / 2) / 4;
      spawnBullet(b.board, b.cx() + u * 74, b.cy() + 30 - Math.abs(u) * 26, Math.PI / 2 - u * 0.7, b.speed * 0.85);
    }
  } },

  // Overlord: two walls slide in from the sides and leave a lane of 70. The lane is marked first
  gate: { time: 4.1, every: 9, size: function() { return 20; }, shot: function(b) {
    var p = Game.player.centerX(), lane = clamp(p + (p < 110 ? 1 : p > Game.width - 110 ? -1 : pick([-1, 1])) * rand(20, 50), 62, Game.width - 62), top = Game.height * 0.46;
    b.board.add(new LaneMark(lane, top));
    [-1, 1].forEach(function(side) {
      var from = side < 0 ? 8 : Game.width - 8, to = lane + side * 41;
      for(var i = 0; i < 10; i++) {
        plan(b.board, from, top + i * (Game.height - 8 - top) / 9, 0.8, function(s, t, dt) {
          s.px = from + (to - from) * smooth((t - 0.8) / 1.7);
          if(t > 3.5) s.py += (t - 3.5) * 620 * dt;
        });
      }
    });
  } },

  // Death Lord: blades fly out, stop and come back. In the last phase they come in pairs
  sickles: { time: 3.2, every: 0.8, shot: function(b, k) {
    if(!b.last) b.board.add(new Sickle(b, k % 2 ? 1 : -1));
    else if(k % 2 === 0) for(var side = -1; side < 2; side += 2) b.board.add(new Sickle(b, side));
  } },
  // Rows cut across from left and right in turn. Each has one gap that is close enough to reach
  harvest: { time: 3.5, every: 1.2, size: function() { return 11; }, start: function(b) { b.gap = Game.player.centerY(); }, shot: function(b, k) {
    var h = Game.height, top = h * 0.44, from = k % 2 ? Game.width - 6 : 6, v = (k % 2 ? -1 : 1) * 118;
    var step = (b.gap < h * 0.6 ? 1 : b.gap > h - 95 ? -1 : pick([-1, 1])) * rand(35, 75);
    b.gap = clamp(b.gap + step, h * 0.52, h - 52);
    for(var i = 0; i < 13; i++) {
      var y = top + i * (h - 8 - top) / 12;
      if(Math.abs(y - b.gap) > 38) plan(b.board, from, y, 0.55, function(s, t, dt) { if(t > 0.55) s.px += v * dt; });
    }
  } },

  gravityWell: { time: 3.8, start: function(b) {
    b.board.add(new GravityWell(Game.width / 2 + (Game.player.centerX() > Game.width / 2 ? -75 : 75), Game.height * 0.5, b));
  } },
  // Dark Star: a curved row flies out, stops, and falls back in. The player starts in a gap
  collapse: { time: 3.7, every: 1.9, size: function() { return 13; }, shot: function(b) {
    var x = b.cx(), y = b.cy(), p = Game.player, far = clamp(Math.hypot(p.centerX() - x, p.centerY() - y) + 35, 200, Game.height - y - 20);
    var gap = 56 / far, aim = angleToPlayer(x, y);
    for(var i = -6; i <= 6; i++) (function(angle) {
      plan(b.board, x, y, 0, function(s, t) {
        var r = t < 1.2 ? far * (1 - Math.pow(1 - t / 1.2, 2)) : t < 1.8 ? far : far * (1 - Math.pow((t - 1.8) / 1, 2));
        if(t > 2.8) return false;
        s.px = x + Math.cos(angle) * r;
        s.py = y + Math.sin(angle) * r;
      }, RING_SHOT);
    })(aim + (i + 0.5) * gap);
  } },

  // The Void: in the last phase one of the three portals opens in the middle
  portals: { time: 3.2, start: function(b) {
    for(var i = 0; i < 3; i++) {
      var middle = i === 2 && b.stage === 25 && b.last;
      b.board.add(new Portal(middle ? (Game.player.centerX() < Game.width / 2 ? 225 : 95) : i % 2 ? Game.width - 28 : 28, middle ? Game.height * 0.4 : 175 + i * 55, 0.8 + i * 0.35, b));
    }
  } },
  // Shots enter one portal and leave another. The exit shines first
  exchange: { time: 4.1, every: 1, size: function() { return 3; }, start: function(b) {
    var left = Game.player.centerX() > Game.width / 2, h = Game.height, side = function(near) { return near === left ? 28 : Game.width - 28; };
    b.entry = b.board.add(new Exit(side(true), 205, b, false));
    b.exits = [b.board.add(new Exit(side(false), h * 0.42, b, true)), b.board.add(new Exit(side(true), h * 0.54, b, true))];
  }, shot: function(b, k) {
    var to = b.entry, exit = b.exits[k % 2], x = b.cx(), y = b.cy(), aim = Math.atan2(to.y - y, to.x - x);
    for(var i = 0; i < 3; i++) (function(late) {
      plan(b.board, x - Math.cos(aim) * late, y - Math.sin(aim) * late, 0, function(s, t, dt) {
        s.vx = Math.cos(aim) * 270;
        s.vy = Math.sin(aim) * 270;
        s.px += s.vx * dt;
        s.py += s.vy * dt;
        if(Math.hypot(to.x - s.px, to.y - s.py) > 9) return;
        if(!late) exit.shine();
        return false;
      }, NEEDLE);
    })(i * 17);
  } },

  // Poseidon: walls of shots with one gap. Each gap is close enough to reach from the last one.
  tidalWave: { time: 4.4, every: 1.45, size: function() { return 12; }, start: function() { this.gap = Game.player.centerX(); },
    shot: function(b) {
      this.gap = clamp(this.gap + (Math.random() < 0.5 ? -1 : 1) * rand(50, 95), 48, Game.width - 48);
      var second = b.stage === 30 && b.last ? this.gap + (this.gap < Game.width / 2 ? 1 : -1) * rand(110, 145) : 0;
      for(var x = 8; x < Game.width; x += 22) {
        if(Math.abs(x - this.gap) <= 40) continue;
        if(second && Math.abs(x - second) <= 40) this.close(b, x, second); // this gap closes on the way
        else b.board.add(new EnemyMissile(x, b.muzzle() - 40, 0, 125 + b.stage * 0.5));
      }
      Sound.play('alien_fire');
    }, close: function(b, x, middle) {
      var from = middle + (x < middle ? -50 : 50), v = 125 + b.stage * 0.5;
      plan(b.board, from, b.muzzle() - 40, 0, function(s, t, dt) {
        s.py += v * dt;
        s.px = from + (x - from) * smooth((t - 0.35) / 0.8);
      });
    } },
  // Three streams that weave like water. The lanes between them move slowly
  undertow: { time: 4.4, every: 0.32, size: function() { return 3; }, shot: function(b) {
    for(var i = 0; i < 3; i++) (function(base) {
      plan(b.board, base, b.muzzle() - 40, 0, function(s, t, dt) {
        s.py += 165 * dt;
        s.px = base + Math.sin(s.py / 85 - b.t * 1.1) * 26;
      }, DROP);
    })(55 + i * 105);
  } },

  // Arachnis: sticky webs that slow the ship, then aimed shots
  webs: { time: 3.2, every: 0.8, size: function() { return 3; }, start: function(b) {
    for(var i = 0, last; i < 3; i++) {
      var web = b.board.add(new Web(b, 55 + i * 105 + rand(-15, 15), Game.height * rand(0.6, 0.86)));
      if(last && b.stage === 35 && b.last) b.board.add(new Thread(last, web, b));
      last = web;
    }
  }, shot: function(b, k) {
    if(k < 1) return;
    var aim = angleToPlayer(b.cx(), b.muzzle());
    for(var i = -1; i <= 1; i++) spawnBullet(b.board, b.cx(), b.muzzle(), aim + i * 0.3, b.speed, NEEDLE);
  } },

  // Up to three legs mark a lane and stab down it
  legStrike: { time: 4.3, every: 1.35, size: function() { return 3; }, shot: function(b, k) {
    var x = clamp(Game.player.centerX(), 24, Game.width - 24), side = x < Game.width / 2 ? 1 : -1;
    for(var i = 0; i <= Math.min(k, 2); i++) b.board.add(new LegStrike(i < 2 ? x + side * 92 * i : (x - side * 92 > 18 && x - side * 92 < Game.width - 18 ? x - side * 92 : x + side * 184), 1 + i * 0.12, b));
  } },

  // Inferno: lava flies up and falls into marked places
  eruption: { time: 3.6, every: 0.75, size: function() { return 4; }, shot: function(b) {
    var h = Game.height, spots = [{ x: Game.player.centerX(), y: Game.player.centerY() }];
    for(var tries = 0; spots.length < 4 && tries < 30; tries++) {
      var s = { x: rand(24, Game.width - 24), y: rand(h * 0.52, h - 40) };
      if(spots.every(function(o) { return Math.hypot(o.x - s.x, o.y - s.y) > 98; })) spots.push(s);
    }
    spots.forEach(function(s) { b.board.add(new Lava(b.cx(), b.cy() - 20, s.x, s.y)); });
  } },

  meteors: { time: 3.6, every: 0.42, shot: function(b, k) {
    b.board.add(new Meteor(k % 3 === 0 ? Game.player.centerX() : rand(25, Game.width - 25), b));
  } },

  // Comet King: beams land where the player is, one after the other
  cosmicRay: { time: 3.6, every: 0.8, shot: function(b, k) {
    if(k > 3) return;
    var x = Game.player.centerX();
    b.board.add(new Laser(x, b.muzzle() - 20, 15, 0.8, 0.4, b));
    if(k % 2) b.board.add(new Laser(x + (x < Game.width / 2 ? 105 : -105), b.muzzle() - 20, 15, 0.8, 0.4, b));
  } },
  // Last phase: a clear rhythm of four. Three rays walk across the screen, the fourth and wide one lands on the player
  cosmicRayHard: { time: 4.5, every: 0.5, shot: function(b, k) {
    if(k > 7) return;
    if(k % 4 === 0) b.walk = Game.player.centerX() < Game.width / 2 ? 1 : -1;
    var x = k % 4 < 3 ? Game.width / 2 + b.walk * (k % 4 - 1) * 98 : Game.player.centerX();
    b.board.add(new Laser(x, b.muzzle() - 20, k % 4 < 3 ? 15 : 25, 0.8, 0.35, b));
  } },
  // Nine points of the crown leave one after the other, clockwise, and shoot at the player
  crownShards: { time: 3.6, every: 0.3, size: function() { return 3; }, shot: function(b, k) {
    if(k > 8) return;
    b.points = 8 - k;
    var a = Math.PI / 2 + k * Math.PI * 2 / 9 + b.turn * 0.7, x = b.cx(), y = b.cy() + 13, aim = null;
    plan(b.board, x + Math.cos(a) * 50, y + Math.sin(a) * 50, 0, function(s, t, dt) {
      if(t < 0.5) { // comes loose first: that is the warning
        s.px = x + Math.cos(a) * (50 + 26 * smooth(t / 0.4));
        s.py = y + Math.sin(a) * (50 + 26 * smooth(t / 0.4));
        return;
      }
      if(aim === null) {
        aim = angleToPlayer(s.px, s.py);
        if(k % 3 === 2) [-0.32, 0.32].forEach(function(o) { spawnBullet(b.board, s.px, s.py, aim + o, b.speed, NEEDLE); });
      }
      s.px += Math.cos(aim) * b.speed * 1.25 * dt;
      s.py += Math.sin(aim) * b.speed * 1.25 * dt;
    }, NEEDLE);
  } },
  // Hive Mind, last phase: the arms stop, glow, and turn the other way
  spiralHard: { time: 4.8, every: 0.13, size: function() { return 4; }, shot: function(b, k, t) {
    if(t > 1.95 && t < 2.75) return;
    BOSS_ATTACKS.spiral.look(b, k);
    var a = t < 2 ? k * 0.27 : 8.1 - k * 0.27;
    for(var i = 0; i < 4; i++) spawnBullet(b.board, b.cx(), b.cy(), a + i * Math.PI / 2, b.speed * 0.95, RING_SHOT);
  } }
};

// A layer around the middle of the boss
var paintLayer = function(ctx, name, frame, flash) {
  var s = sprites[name];
  Effects.drawSprite(ctx, name, -s.w / 2, -s.h / 2, false, frame);
  if(flash > 0) Effects.drawHitFlash(ctx, name, -s.w / 2, -s.h / 2, flash, frame);
};

var Boss = function(stage) {
  this.stage = stage;
  this.info = BOSSES[stage];
  this.setup('boss_' + stage / 5, { isBoss: true, t: 0, points: 5000, inset: 16 });
  // Tuned for a fight of about half a minute with the upgrades a player has by then
  this.health = this.maxHealth = (850 + 500 * Math.min(1, stage / 25)) * toughness(Game.stage) * (1 + this.info.phases * 0.08) * (this.info.tough || 1);
  this.speed = bulletSpeed(Game.stage) * (0.74 + 0.18 * Math.min(1, stage / 30)) * (stage < 15 ? 0.88 : 1); // the first bosses leave more time to react
  this.x = Game.width / 2 - this.w / 2;
  this.y = -this.h;
  this.phase = this.paid = this.open = this.turn = this.kick = this.beats = this.lean = this.tail = this.weak = this.dy = 0;
  this.homeX = Game.width / 2;
  this.jump = null; // { t, x }: on its way to another place
  this.seen = 1;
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
  // The parts move first, then it shoots: open is 1 before the rest is over
  var opening = (this.rest < 0.55 || this.weak > 0 || (this.locked && this.phase === 0 && this.y > -40)) && !Game.run.clearing;
  this.open = clamp(this.open + (opening ? dt / 0.4 : -dt / 0.5), 0, 1);
  this.turn += dt * (0.35 + 0.7 * (1 - this.health / this.maxHealth));
  this.kick = Math.max(0, this.kick - dt / 0.2);
  if(this.weak > 0) this.weak -= dt;
  var list = this.info.attacks[this.phase], homeY = 82, oldX = this.x;
  this.last = this.phase === this.info.phases - 1;
  this.doing = this.rest > 0 ? list[this.next % list.length] : this.name; // the parts move for what comes next

  if(this.arrived === undefined) {
    this.y += Math.max(30, (homeY - this.y) * 1.6) * dt;
    if(this.y >= homeY - 4) {
      this.locked = false;
      this.arrived = this.t;
      Story.bossLine(this.stage);
    }
    return;
  }
  var sway = this.t - this.arrived;
  if(this.info.fly) this.info.fly(this, sway, dt);
  else if(this.info.jumps) this.dy = Math.sin(sway * 1.3) * 7;
  else {
    this.homeX = Game.width / 2 + Math.sin(sway * 0.62) * 68;
    this.dy = Math.sin(sway * 1.3) * 9;
  }
  if(this.jump) this.leap(dt);
  this.x = this.homeX - this.w / 2 + (this.info.jumps ? Math.sin(sway * 0.8) * 12 : 0);
  this.y = this.seen > 0 ? homeY - 4 + this.dy : -900; // nothing can hit it while it is away
  if(dt > 0 && !this.jump) this.lean += (clamp((this.x - oldX) / dt / 60, -1, 1) - this.lean) * Math.min(1, dt * 6);
  this.tail += (this.lean - this.tail) * Math.min(1, dt * 2.5);
  if(this.finale) { this.wake(dt); return; }
  if(this.seen === 1 && this.board.collide(this, OBJECT_PLAYER)) Game.player.hit();
  if(Game.player.gone || Game.run.clearing) return;

  if(this.rest > 0) {
    this.rest -= dt;
    if(this.rest <= 0) {
      this.locked = false;
      this.name = list[this.next++ % list.length];
      this.attack = BOSS_ATTACKS[this.last && this.info.hard === this.name ? this.name + 'Hard' : this.name] || this.remember(this.name === 'rememberMore');
      this.attackTime = 0;
      this.shots = 0;
      if(this.attack.start) this.attack.start(this);
    }
    return;
  }
  this.attackTime += dt;
  while(this.attack.shot && this.shots * this.attack.every <= this.attackTime && this.attackTime < this.attack.time) {
    var beat = this.shots++;
    if(!roomFor(this.board, this.attack.size ? this.attack.size(this) : 1)) continue;
    this.attack.shot(this, beat, this.attackTime);
    this.kick = 1;
    this.beats++;
    Sound.play('alien_fire');
  }
  if(this.attackTime < this.attack.time) return;
  this.rest = Math.max(0.55, 1.15 - this.phase * 0.18 - heat() * 0.03);
  if(this.info.jumps && this.next % 2 === 0) { // every second attack ends with a jump, the others with an open weak point
    this.away();
    this.rest = LEAP + 0.6;
  } else if(this.info.weak && this.info.own.indexOf(this.name) >= 0) {
    this.weak = 1.2;
    this.rest = 1.2 + 0.55;
  }
  if(this.stage < 15) this.rest += 0.35; // the first two leave more time to breathe
};
// The Hive Mind repeats a move of an earlier boss, with that boss's name on the screen. more: the second move of the same one
Boss.prototype.remember = function(more) {
  var known = MEMORIES[this.phase], old = this.memory;
  if(!more || !old) this.memory = pick(known.filter(function(m) { return m !== old; }));
  popup(BOSSES[this.memory[0]].name.toUpperCase(), this.cx(), this.muzzle() + 34, '#d9b8ff', 17);
  return BOSS_ATTACKS[this.memory[more ? 2 : 1]];
};
// The music grows with the fight
Boss.prototype.mood = function() { return this.phase === 0 ? 1 : this.phase === this.info.phases - 1 ? 3 : 2; };

// --- The finale of the Hive Mind: nothing can go wrong here, it is the reward ---

// How many of the sixteen captured ships are green
Boss.prototype.greens = function() {
  if(this.free) return 16;
  return this.finale ? this.finale.green : Math.min(8, Math.floor((1 - this.health / this.maxHealth) / 0.9 * 8.01));
};
Boss.prototype.startFinale = function() {
  var board = this.board;
  this.finale = { t: 0, green: this.greens(), wait: 0, shots: 0, shut: 0, lid: 1 };
  this.health = this.maxHealth * 0.1;
  this.weak = 0;
  this.rest = 1;
  board.objects.forEach(function(o) {
    if(o.gone || o === Game.player) return;
    if(o.type === OBJECT_ENEMY_PROJECTILE || o instanceof Portal || o instanceof Exit || o instanceof Web || o instanceof LaneMark) board.remove(o);
  });
  this.freeCrew();
  board.add(new Shockwave(this.cx(), this.cy(), '140,255,205', 420));
  popup('SET THEM FREE', Game.width / 2, Game.height * 0.5, '#8dffd0', 20);
  Game.slowMotion(0.7, 0.35);
  Sound.music(null);
  Sound.play('boom');
};
// Shots do not hurt it any more: each one wakes a ship. Without shots they wake by themselves, so it always ends
Boss.prototype.wake = function(dt) {
  var f = this.finale;
  if(Game.player.gone) return; // goes on after a revive
  f.t += dt;
  f.wait += dt;
  if(f.t < 1.3) { // the red light flickers
    f.lid = 1 - 0.5 * Math.pow(Math.max(0, Math.sin(f.t * 9)), 4);
    return;
  }
  if(f.green < 16) {
    f.lid = 1 - 0.5 * (f.green - 8) / 8;
    if(f.wait > (f.shots ? 0.24 : 0.75)) {
      f.green++;
      f.wait = f.shots = 0;
      var a = Math.PI - 0.19 - (f.green - 1) * Math.PI / 8, x = this.cx() + Math.cos(a) * 68, y = this.cy() + Math.sin(a) * 64;
      burst(this.board, x, y, ['#8dffd0', '#ffffff'], 8, 110);
      Sound.play('star');
      this.health = this.maxHealth * 0.1 * (16 - f.green) / 8;
    }
    return;
  }
  f.shut += dt;
  f.lid = f.shut < 0.5 ? 0.5 : Math.max(0, 0.5 - (f.shut - 0.5) / 1.2);
  if(f.shut > 1.9 && this.board.remove(this)) this.die();
};
// Captured ships that fly with a boss go home with it
Boss.prototype.freeCrew = function() {
  var board = this.board, me = this;
  board.each(OBJECT_ENEMY, function(e) {
    if(e === me || !board.remove(e)) return;
    board.add(e instanceof Enemy ? new Freed(e) : new Explosion(e.x + e.w / 2, e.y + e.h / 2));
  });
};

// How far it is between two beats of an attack, 0 to 1
Boss.prototype.beatPart = function() {
  var every = this.attack && this.attack.every;
  return this.rest > 0 || !every ? 1 - clamp(this.rest / 0.55, 0, 1) * 0.99 : (this.attackTime / every) % 1;
};
Boss.prototype.away = function() {
  var here = this.homeX;
  this.jump = { t: 0, x: pick([110, 160, 210].filter(function(x) { return Math.abs(x - here) > 20; })) };
};
// Fades out, a mark grows at the new place, then it is there
var LEAP = 1.15;
Boss.prototype.leap = function(dt) {
  var j = this.jump;
  j.t += dt;
  this.seen = j.t < 0.35 ? 1 - j.t / 0.35 : j.t < 0.85 ? 0 : Math.min(1, (j.t - 0.85) / 0.3);
  if(j.t >= 0.35) this.homeX = j.x;
  if(j.t >= LEAP) {
    this.jump = null;
    this.seen = 1;
  }
};

// x: where the shot landed. The open weak point takes 30% more
Boss.prototype.hit = function(damage, x) {
  if(this.finale) { this.finale.shots++; return; }
  if(this.gone || this.locked || this.seen === 0) return;
  if(this.weak > 0 && x !== undefined && Math.abs(x - this.cx() - this.info.weak[0]) < 24) {
    damage *= 1.3;
    if(Math.random() < 0.5) spark(this.board, x, this.cy() + this.info.weak[1] + 10, '#ffe9a0', rand(-90, 90), rand(20, 120), 0.3, 3.5);
  }
  this.health -= damage;
  this.flash();
  Sound.play('tick');
  // Every tenth of its health pays out: a lost fight still brings the next upgrade closer. Every third drops a power-up.
  var paid = Math.min(10, Math.floor((1 - this.health / this.maxHealth) * 10));
  if(paid > this.paid) {
    dropCoins(this.board, this.cx(), this.muzzle(), 3 * (paid - this.paid));
    if(Math.floor(paid / 3) > Math.floor(this.paid / 3)) this.board.add(new Pickup(choosePowerup(Game.run), this.cx(), this.muzzle()));
    this.paid = paid;
  }
  if(this.stage === 50 && this.health <= this.maxHealth * 0.1) { // it does not die, it wakes up
    if(this.phase === this.info.phases - 1) this.startFinale(); else this.changePhase(this.phase + 1);
    return;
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
  this.weak = 0;
  this.jump = null;
  this.seen = 1;
  if(this.info.jumps) this.away();
  if(this.info.color) breakUp(board, { x: this.x, y: this.y, w: this.w, h: this.h, def: { color: this.info.color } }, Effects.reduced ? 3 : 6);
  this.health = this.maxHealth * (1 - phase / this.info.phases); // a strong hit cannot skip a phase
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) { board.remove(b); });
  board.add(new Shockwave(this.cx(), this.cy(), '255,120,150', 260));
  dropCoins(board, this.cx(), this.cy(), 6);
  Game.shake(0.5, 16);
  Game.slowMotion(0.35, 0.3);
  Sound.play('boom');
  Sound.setIntensity(this.mood());
};

Boss.prototype.die = function() {
  var board = this.board, cx = this.cx(), cy = this.cy(), run = Game.run, w = this.w, h = this.h, free = this.stage >= 30;
  run.addKill(this);
  if(run.mode === 'campaign') run.clearing = true;
  board.each(OBJECT_ENEMY_PROJECTILE, function(b) { board.remove(b); });
  if(free) { // from Poseidon on they are freed: the light turns green and they fly home
    this.freeCrew();
    board.add(new FreedBoss(this));
  } else board.each(OBJECT_ENEMY, function(e) { if(!e.gone) { board.remove(e); board.add(new Explosion(e.x + e.w / 2, e.y + e.h / 2)); } });
  for(var i = 0; i < (free ? 0 : 9); i++) {
    board.add(new Delay(i * 0.11, function() {
      board.add(new Explosion(cx + rand(-w, w) * 0.4, cy + rand(-h, h) * 0.4, rand(1, 2.2)));
      Sound.play('explosion');
    }));
  }
  board.add(new Shockwave(cx, cy, free ? '140,255,205' : '255,220,150', 420));
  burst(board, cx, cy, free ? ['#8dffd0', '#ffffff', '#ffd75e'] : ['#FF3333', '#f2c94c', '#00f2fe', '#ffffff', '#9b51e0'], 70, 300);
  dropCoins(board, cx, cy, 18);
  popup(this.info.name.toUpperCase() + (this.stage > 20 ? ' IS FREE' : ' DESTROYED'), Game.width / 2, Game.height * 0.42, '#ffd75e', 20);
  Game.shake(1.1, 28);
  Game.vibrate(250);
  Game.slowMotion(1, 0.22);
  Sound.play('boom');
  if(run.mode === 'endless') {
    Progress.count('bosses');
    Sound.music(SECTORS[sectorOf(Game.stage)].music); // the finale stopped it
    Sound.setIntensity(1);
  }
};

// A freed boss: green lights, a slow start, then up and away
var FreedBoss = function(boss) {
  this.boss = boss;
  this.t = 0;
  boss.free = true;
  boss.hitFlash = boss.kick = boss.weak = 0;
  boss.rest = 1;
  boss.doing = '';
};
FreedBoss.prototype = new Sprite();
FreedBoss.prototype.layer = -1;
FreedBoss.prototype.step = function(dt) {
  var b = this.boss;
  this.t += dt;
  b.t += dt;
  b.turn += dt;
  b.open = Math.max(0, b.open - dt * 2);
  b.lean *= 0.95;
  b.y -= Math.pow(Math.max(0, this.t - 0.5), 2) * 260 * dt;
  if(b.y < -b.h - 30) this.board.remove(this);
};
FreedBoss.prototype.draw = function(ctx) {
  var b = this.boss, a = Math.min(1, this.t * 2);
  Effects.drawGlow(ctx, '110,255,190', b.cx(), b.cy(), b.w * 1.9, b.h * 1.6, 0.4 * a);
  ctx.save();
  ctx.translate(b.cx(), b.cy());
  b.info.paint(ctx, b);
  ctx.restore();
};

Boss.prototype.draw = function(ctx) {
  var hurt = 1 - this.health / this.maxHealth;
  if(this.jump) this.drawMark(ctx);
  if(this.seen === 0) return;
  Effects.drawGlow(ctx, '255,70,90', this.cx(), this.cy(), this.w * 2, this.h * 1.6, (0.18 + hurt * 0.3) * this.seen * (this.finale ? this.finale.lid : 1));
  if(this.info.paint) {
    ctx.save();
    ctx.translate(this.cx(), this.cy());
    if(this.seen < 1) { // The Void closes like a door, the Death Lord is torn into a thin shadow
      ctx.globalAlpha = Math.min(1, this.seen * 1.5);
      if(this.stage === 25) ctx.scale(this.seen, this.seen); else ctx.scale(0.35 + 0.65 * this.seen, 1.25 - 0.25 * this.seen);
    }
    this.info.paint(ctx, this);
    if(this.weak > 0) { // gold: this is good for the player
      var pulse = 0.5 + 0.5 * Math.sin(this.t * 11), w = this.info.weak, fade = Math.min(1, this.weak * 4);
      Effects.drawGlow(ctx, '255,215,95', w[0], w[1], 74 + pulse * 14, 74 + pulse * 14, fade);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#ffe9a0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w[0], w[1], 19 + pulse * 3, 0, 7);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    Effects.drawSprite(ctx, this.sprite, this.x, this.y, false);
    if(this.hitFlash > 0) Effects.drawHitFlash(ctx, this.sprite, this.x, this.y, this.hitFlash);
  }
  if(this.rest > 0 && this.rest < 0.55 && !this.finale) { // the next attack is coming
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

// Where a boss that jumps will be next. It does not hurt, so it is violet
Boss.prototype.drawMark = function(ctx) {
  var t = this.jump.t, grow = smooth((t - 0.2) / 0.5) * clamp((LEAP - t) * 5, 0, 1), y = 78 + this.h / 2;
  if(grow <= 0) return;
  Effects.drawGlow(ctx, '150,100,255', this.jump.x, y, 190 * grow, 170 * grow, 0.9);
  ctx.fillStyle = 'rgba(8,4,18,' + 0.75 * grow + ')';
  ctx.strokeStyle = 'rgba(200,170,255,' + grow + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(this.jump.x, y, 52 * grow, 44 * grow, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
};

// --- Things that bosses use --------------------------------------------------

// A shot that follows a plan. For the first `wait` seconds it is faint and harmless.
// move(shot, t, dt) changes px and py (the middle of the shot). It returns false when the shot is over.
var PlannedShot = function(x, y, wait, move, opts) {
  EnemyMissile.call(this, x, y, 0, 0, opts);
  this.px = x;
  this.py = y;
  this.wait = wait;
  this.move = move;
};
PlannedShot.prototype = Object.create(EnemyMissile.prototype);
PlannedShot.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  var fromX = this.px, fromY = this.py;
  if(this.move(this, this.t, dt) === false || this.py > Game.height + 12 || this.px < -200 || this.px > Game.width + 200 || (this.wait && (this.px < -12 || this.px > Game.width + 12))) {
    this.board.remove(this);
    return;
  }
  this.x = this.px - 6;
  this.y = this.py - 6;
  if(dt > 0) {
    this.vx = (this.px - fromX) / dt;
    this.vy = (this.py - fromY) / dt;
  }
  if(this.t >= this.wait) hurtOrGraze(this);
};
PlannedShot.prototype.draw = function(ctx) {
  var old = ctx.globalAlpha;
  if(this.t < this.wait) ctx.globalAlpha = old * (0.25 + 0.4 * this.t / this.wait);
  EnemyMissile.prototype.draw.call(this, ctx);
  ctx.globalAlpha = old;
};
var plan = function(board, x, y, wait, move, opts) {
  if((board.cnt[OBJECT_ENEMY_PROJECTILE] || 0) < shotLimit()) board.add(new PlannedShot(x, y, wait, move, opts));
};

// The lane that the closing gate leaves free
var LaneMark = function(x, top) {
  this.x = x;
  this.y = top;
  this.t = 0;
};
LaneMark.prototype = new Sprite();
LaneMark.prototype.layer = -1;
LaneMark.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.t > 3.9 || Game.run.clearing) this.board.remove(this);
};
LaneMark.prototype.draw = function(ctx) {
  var a = Math.min(1, this.t * 5, (3.9 - this.t) * 4), h = Game.height - this.y;
  ctx.fillStyle = 'rgba(120,220,255,' + 0.13 * a + ')';
  ctx.fillRect(this.x - 35, this.y, 70, h);
  ctx.fillStyle = 'rgba(170,235,255,' + 0.75 * a + ')';
  ctx.fillRect(this.x - 35, this.y, 1.5, h);
  ctx.fillRect(this.x + 33.5, this.y, 1.5, h);
};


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
  var out = this.boss.last ? 1 + 0.3 * Math.sin(this.t * 1.8) : 1; // in the last phase the ring breathes
  this.x = this.boss.cx() + Math.cos(this.angle) * 88 * out - 13;
  this.y = this.boss.cy() + 34 + Math.sin(this.angle) * 74 * out - 13;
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
  Effects.drawSprite(ctx, 'orb', cx - 14, cy - 14, false, loopFrame('orb', this.t, 12));
  if(this.hitFlash > 0) Effects.drawHitFlash(ctx, 'orb', cx - 14, cy - 14, this.hitFlash, loopFrame('orb', this.t, 12));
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
  Effects.drawSprite(ctx, 'sickle', this.x - 5, this.y - 5, false, loopFrame('sickle', this.t, 16)); // two turns a second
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
  this.wander = boss.stage === 20 && boss.last ? (x < Game.width / 2 ? 1 : -1) : 0;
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
  if(this.wander) { // Dark Star, last phase: slowly to the other side
    this.cx += this.wander * 42 * dt;
    this.x = this.cx - 15;
  }
  var p = Game.player, dx = this.cx - p.centerX(), dy = this.cy - p.centerY(), d = Math.hypot(dx, dy) || 1;
  p.x += dx / d * 74 * dt;
  p.y += dy / d * 74 * dt;
  if(this.board.overlap(this, p)) p.hit();
  if(this.t > this.nextRing) {
    this.nextRing += 1;
    for(var i = 0; i < 8; i++) spawnBullet(this.board, this.cx, this.cy, i * Math.PI / 4 + this.t, 100, RING_SHOT);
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

// A door seen from the side: a dark hole in a rim that turns. frame: 0 violet, 1 red
var drawPortal = function(ctx, x, y, grow, t, frame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.58 * grow, grow);
  ctx.fillStyle = '#10051c';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, 7);
  ctx.fill();
  ctx.rotate(t * 1.5);
  Effects.drawSprite(ctx, 'portal', -25, -25, false, frame);
  ctx.restore();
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
  for(var i = -1; i <= 1; i++) spawnBullet(this.board, this.x, this.y, aim + i * 0.22, this.boss.speed * 0.9, NEEDLE);
  Sound.play('alien_fire');
};
Portal.prototype.draw = function(ctx) {
  var grow = Math.min(1, this.t / 0.6);
  Effects.drawGlow(ctx, '255,70,120', this.x, this.y, 80 * grow, 80 * grow, 0.8);
  drawPortal(ctx, this.x, this.y, grow, this.t, 1);
};

// The two ends of an exchange. The entry is violet, an exit turns pink and shines before it shoots
var Exit = function(x, y, boss, out) {
  this.x = x;
  this.y = y;
  this.boss = boss;
  this.out = out;
  this.t = 0;
  this.queue = [];
};
Exit.prototype = new Sprite();
Exit.prototype.shine = function() { this.queue.push(0.55); };
Exit.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.boss.gone || this.boss.locked || Game.run.clearing || (this.t > 4.6 && !this.queue.length)) { this.board.remove(this); return; }
  for(var i = 0; i < this.queue.length; i++) this.queue[i] -= dt;
  if(!this.queue.length || this.queue[0] > 0) return;
  this.queue.shift();
  var p = Game.player;
  if(p.gone || Math.hypot(p.centerX() - this.x, p.centerY() - this.y) < 75) return;
  var aim = angleToPlayer(this.x, this.y);
  for(i = -1; i <= 1; i++) spawnBullet(this.board, this.x, this.y, aim + i * 0.25, this.boss.speed, NEEDLE);
  Sound.play('alien_fire');
};
Exit.prototype.draw = function(ctx) {
  var grow = Math.min(1, this.t / 0.5), soon = this.queue.length ? 1 - Math.max(0, this.queue[0]) / 0.55 : 0;
  Effects.drawGlow(ctx, soon ? '255,70,120' : '150,100,255', this.x, this.y, (70 + soon * 60) * grow, (70 + soon * 60) * grow, 0.7 + soon * 0.3);
  drawPortal(ctx, this.x, this.y, grow, this.t, soon ? 1 : 0);
};

// A leg that stabs down a marked lane
var LegStrike = function(x, warn, boss) {
  Laser.call(this, x, 0, 16, warn, 0.35, boss);
  this.all = warn;
};
LegStrike.prototype = Object.create(Laser.prototype);
LegStrike.prototype.draw = function(ctx) {
  var x = this.x + 16, h = Game.height, k = 1 - Math.max(0, this.warn) / this.all, tip;
  ctx.fillStyle = 'rgba(255,80,110,' + (0.08 + 0.16 * k) + ')';
  ctx.fillRect(this.x, 0, 32, h);
  ctx.fillStyle = 'rgba(255,125,156,' + (0.3 + 0.5 * k) + ')';
  ctx.fillRect(this.x, 0, 1.5, h);
  ctx.fillRect(this.x + 30.5, 0, 1.5, h);
  // The leg waits at the top, pulls back, then stabs and is pulled up again
  if(this.warn > 0) tip = 70 + 26 * k - 60 * smooth((k - 0.75) * 4);
  else tip = 36 + (h - 30) * Math.min(1, (0.35 - this.fire) / 0.07) * Math.min(1, this.fire / 0.1);
  if(this.warn <= 0) Effects.drawGlow(ctx, '255,70,120', x, tip - 14, 90, 90, 1);
  for(var y = tip - 72; y > -48; y -= 46) Effects.drawSprite(ctx, 'leg', x - 24, y - 24, false, 0); // as many pieces as the leg is long
  Effects.drawSprite(ctx, 'leg', x - 24, tip - 47, false, 1);
};

// Joins two webs. White while it is being spun, pink when it hurts
var Thread = function(a, b, boss) {
  this.a = a;
  this.b = b;
  this.boss = boss;
  this.t = 0;
  this.x = this.y = this.w = this.h = 0;
  this.beam = true;
};
Thread.prototype = new Sprite();
Thread.prototype.type = OBJECT_ENEMY_PROJECTILE;
Thread.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  if(this.t > 3.9 || this.a.gone || this.b.gone || this.boss.gone || Game.run.clearing) { this.board.remove(this); return; }
  var a = this.a, b = this.b, p = Game.player, dx = b.x - a.x, dy = b.y - a.y;
  if(this.t < 1.7 || p.gone) return;
  var k = clamp(((p.centerX() - a.x) * dx + (p.centerY() - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  if(Math.hypot(a.x + dx * k - p.centerX(), a.y + dy * k - p.centerY()) < 8) p.hit();
};
Thread.prototype.draw = function(ctx) {
  if(this.t < 0.7) return;
  var hot = this.t >= 1.7;
  ctx.lineWidth = hot ? 7 : 1.5;
  ctx.strokeStyle = hot ? 'rgba(255,70,120,0.35)' : 'rgba(225,232,255,0.8)';
  if(!hot) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(this.a.x, this.a.y);
  ctx.lineTo(this.b.x, this.b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  if(!hot) return;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd3e0';
  ctx.stroke();
};

// A lump of lava: up from the volcano, then down into a marked place
var LAVA_TIME = 1.7;
var Lava = function(x, y, tx, ty) {
  this.w = this.h = 26;
  this.inset = 5;
  this.from = { x: x, y: y };
  this.tx = tx;
  this.ty = ty;
  this.t = 0;
  this.beam = true;
  this.x = x - 13;
  this.y = y - 13;
};
Lava.prototype = new Sprite();
Lava.prototype.type = OBJECT_ENEMY_PROJECTILE;
Lava.prototype.layer = 1;
Lava.prototype.step = function(dt) {
  if(Game.run.slow > 0) dt *= 0.45;
  this.t += dt;
  var u = Math.min(1, this.t / LAVA_TIME), p = Game.player;
  this.x = this.from.x + (this.tx - this.from.x) * u - 13;
  this.y = this.from.y + (this.ty - this.from.y) * u - 1240 * u * (1 - u) - 13;
  if(u === 1 && !this.down) {
    this.down = true;
    burst(this.board, this.tx, this.ty, ['#ff8a3c', '#ffd75e'], 7, 110);
  }
  if(this.t > LAVA_TIME + 0.22) { this.board.remove(this); return; }
  if(p.gone) return;
  if(this.down ? Math.hypot(this.tx - p.centerX(), this.ty - p.centerY()) < 27 : u > 0.6 && this.board.overlap(this, p)) p.hit();
};
Lava.prototype.draw = function(ctx) {
  var k = Math.min(1, this.t / LAVA_TIME);
  ctx.strokeStyle = 'rgba(255,110,140,' + (0.35 + 0.55 * k) + ')';
  ctx.fillStyle = 'rgba(255,80,110,' + 0.22 * k + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(this.tx, this.ty, 22, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(this.tx, this.ty, 22 + 26 * (1 - k), 0, 7); // closes in on the place until it lands
  ctx.stroke();
  if(this.down) { Effects.drawGlow(ctx, '255,120,60', this.tx, this.ty, 120, 120, 1); return; }
  Effects.drawGlow(ctx, '255,130,50', this.x + 13, this.y + 13, 74, 74, 1);
  Effects.drawSprite(ctx, 'lava', this.x, this.y, false, loopFrame('lava', this.t, 12), 26);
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
  Effects.drawSprite(ctx, 'anchor', -12, -12, false, 0);
  ctx.restore();
};

// A marked lane, then a burning rock falls down it
var Meteor = function(x, boss) {
  this.sheds = boss && boss.stage === 40 && boss.last; // leaves slow embers behind
  this.setup('lava', { t: 0 });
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
  if(this.sheds && this.y > Game.height * 0.5) {
    this.sheds = false;
    for(var i = -1; i < 2; i += 2) spawnBullet(this.board, this.x + this.w / 2, this.y, Math.PI / 2 + i * 1.1, 62, { shape: RING_SHOT.shape, life: 2.4 });
  }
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
  Effects.drawSprite(ctx, this.sprite, this.x, this.y, false, loopFrame(this.sprite, this.t, 14));
};
