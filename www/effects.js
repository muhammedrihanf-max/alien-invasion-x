/**
 * Glow, rim light and nebula fog.
 *
 * Everything is drawn once to an offscreen canvas, then reused with drawImage().
 * Do not use shadowBlur or ctx.filter per frame: both are slow on phones.
 */
var Effects = new function() {
  var ENEMY_RIM = '#ff6a4d', FRIENDLY_RIM = '#5fd8ff';
  var FOG_TILE = 256;
  var RES = Game.SCALE; // baked pictures have this many pixels per game unit

  // One [far, near] pair per sector. Keep these cool and dark: pink and red belong to enemy fire.
  var FOG_COLORS = [
    ['#1d3f8f', '#1a6a8c'], // Outer Rim
    ['#1f5a6b', '#3a4a6e'], // Asteroid Belt
    ['#43309c', '#1f5fae'], // Nebula Core
    ['#14504a', '#22306b'], // Dark Matter
    ['#2b2f9e', '#125c78']  // Singularity
  ];

  this.enabled = true; // set to false to compare with the plain look

  // Player setting: no screen shake, softer hit flashes. Follows the system setting until changed.
  var saved = localStorage.getItem('alien_reduce_effects');
  this.reduced = saved !== null ? saved === 'true' :
    !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  this.setReduced = function(on) {
    this.reduced = on;
    localStorage.setItem('alien_reduce_effects', on);
  };

  var ready = {}, queue = [], tick = 0, glowCache = {}, noise = null, fog = [], fogSector = -1;

  function surface(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Finished pictures. Bosses and enemies need too much memory to keep them all, so each stage prepares its own (prepare).
  var MEMORY = 12e6; // bytes. Pictures that the current stage does not need are dropped above this
  function picture(key, name, make) {
    var p = ready[key];
    if(!p) {
      var canvas = make();
      p = ready[key] = { name: name, canvas: canvas, bytes: canvas.width * canvas.height * 4 };
    }
    p.used = tick;
    return p.canvas;
  }
  this.memory = function() {
    var sum = 0;
    for(var key in ready) sum += ready[key].bytes;
    return sum;
  };

  function plain(name, frame) {
    var s = SpriteSheet.map[name], c = surface(s.w * RES, s.h * RES), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.scale(RES, RES);
    SpriteSheet.draw(g, name, 0, 0, frame);
    return c;
  }

  // Sprite with its upper-left edge lit
  function bakeSprite(name, rimColor) {
    var s = SpriteSheet.map[name], shift = s.w > 80 ? 3 : 2;
    var base = plain(name), edge = surface(base.width, base.height), out = surface(base.width, base.height);

    // Cut a shifted copy out of the sprite, so that only the lit edge is left
    var e = edge.getContext('2d');
    e.drawImage(base, 0, 0);
    e.globalCompositeOperation = 'destination-out';
    e.drawImage(base, shift, shift);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = rimColor;
    e.fillRect(0, 0, edge.width, edge.height);

    var o = out.getContext('2d');
    o.drawImage(base, 0, 0);
    o.globalCompositeOperation = 'lighter';
    o.drawImage(edge, 0, 0);
    return out;
  }

  // Craft made from 3D models (lit) already have their edge light, so they are only scaled
  // size: another width and height than usual
  this.drawSprite = function(ctx, name, x, y, friendly, frame, size) {
    if(!this.enabled) { SpriteSheet.draw(ctx, name, x, y, frame); return; }
    var s = SpriteSheet.map[name], key = name + (s.lit ? '|' + (frame || 0) : (friendly ? '|f' : '|e'));
    ctx.drawImage(picture(key, name, function() { return s.lit ? plain(name, frame) : bakeSprite(name, friendly ? FRIENDLY_RIM : ENEMY_RIM); }), x, y, size || s.w, size || s.h);
  };

  // The player's shots: one picture for each shape and colour, with its light in it. All fly up, then they are turned.
  // Each has a white core and stays slim, so that it is never mistaken for enemy fire.
  var SHOTS = {
    bolt: { glow: [12, 26], draw: function(g) { g.fillRect(-1.6, -7, 3.2, 14); }, core: function(g) { g.fillRect(-0.7, -6, 1.4, 11); } },
    feather: { glow: [13, 28], draw: function(g) { poly(g, [0, -10, 2.8, -1, 1.6, 8, 0, 5, -1.6, 8, -2.8, -1]); }, core: function(g) { poly(g, [0, -8, 0.9, 0, 0, 4, -0.9, 0]); } },
    needle: { glow: [8, 28], draw: function(g) { poly(g, [0, -11, 1.2, 0, 0, 10, -1.2, 0]); }, core: function(g) { g.fillRect(-0.4, -8, 0.8, 14); } },
    slug: { glow: [16, 22], draw: function(g) { round(g, 3, 6); }, core: function(g) { g.translate(0, -2); round(g, 1.4, 2.6); } },
    dart: { glow: [13, 20], draw: function(g) { poly(g, [0, -8, 3.2, 5, 0, 2.6, -3.2, 5]); }, core: function(g) { poly(g, [0, -6, 1, 1.5, -1, 1.5]); } },
    blade: { glow: [22, 18], draw: function(g) { poly(g, [0, -6, 4.5, -3.4, 7.5, 3.6, 3.4, 0.4, 0, -0.6, -3.4, 0.4, -7.5, 3.6, -4.5, -3.4]); }, core: function(g) { poly(g, [0, -4.8, 3.8, -2.4, 0, -2, -3.8, -2.4]); } },
    spear: { glow: [24, 60], draw: function(g) { poly(g, [0, -21, 3.6, -9, 1.8, -5, 1.8, 14, 0, 19, -1.8, 14, -1.8, -5, -3.6, -9]); }, core: function(g) { poly(g, [0, -18, 1.5, -9, 0.7, 13, -0.7, 13, -1.5, -9]); } },
    ribbon: { glow: [13, 20], draw: function(g) { poly(g, [0, -7, 2.2, 0, 0, 7, -2.2, 0]); }, core: function(g) { poly(g, [0, -5, 1.1, 0, 0, 5, -1.1, 0]); } },
    tracer: { glow: [10, 32], draw: function(g) { poly(g, [-1.3, -10, 1.3, -10, 0.6, 12, -0.6, 12]); }, core: function(g) { g.fillRect(-0.6, -9, 1.2, 10); } },
    plasma: { glow: [40, 44], draw: function(g) { round(g, 7.5, 9); }, core: function(g) { round(g, 4.6, 5.8); } },
    crown: { glow: [17, 20], draw: function(g) { poly(g, [-4.6, -5, -2, -1.5, 0, -7.5, 2, -1.5, 4.6, -5, 3.4, 5, -3.4, 5]); }, core: function(g) { poly(g, [0, -5, 1.3, 2.6, -1.3, 2.6]); } }
  };
  function poly(g, p) {
    g.beginPath();
    for(var i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.fill();
  }
  function round(g, rx, ry) {
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, 7);
    g.fill();
  }
  var shots = {};
  this.drawShot = function(ctx, shape, rgb, x, y, size, angle) {
    var key = shape + rgb, p = shots[key], def = SHOTS[shape], w = Math.max(def.glow[0], 18) + 2, h = def.glow[1] + 2;
    if(!p) {
      p = shots[key] = surface(w * RES * 1.4, h * RES * 1.4); // sharp at the largest size too
      var g = p.getContext('2d');
      g.scale(RES * 1.4, RES * 1.4);
      g.translate(w / 2, h / 2);
      g.globalAlpha = 0.75;
      g.drawImage(glowCache[rgb] || (glowCache[rgb] = makeGlow(rgb)), -def.glow[0] / 2, -def.glow[1] / 2, def.glow[0], def.glow[1]);
      g.globalAlpha = 1;
      g.fillStyle = 'rgb(' + rgb + ')';
      def.draw(g);
      g.fillStyle = '#fff';
      def.core(g);
    }
    if(!angle) { ctx.drawImage(p, x - w * size / 2, y - h * size / 2, w * size, h * size); return; }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(p, -w * size / 2, -h * size / 2, w * size, h * size);
    ctx.restore();
  };
  // The path of a seeker or a wave. points: [x, y, x, y ...], the oldest first
  this.drawTrail = function(ctx, points, x, y, rgb) {
    ctx.strokeStyle = 'rgba(' + rgb + ',0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for(var i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  // Enemy shots. Brighter than anything else on purpose: this is what the player must dodge.
  // The shape tells how a shot flies (see ATTACKS in game.js). All are drawn flying to the right, then turned.
  var ORBS = {
    ball: [['#ff2e6d', 6.4, 6.4], ['#ffd3e0', 4.6, 4.6], ['#ffffff', 3, 3]],
    needle: [['#ff2e6d', 11.5, 4.6], ['#ffd3e0', 8.6, 2.9], ['#ffffff', 6.4, 1.7]],
    ring: [['#ff2e6d', 7.4, 7.4], ['#ffffff', 5.6, 5.6], ['#8f0f3c', 3.4, 3.4]],
    drop: [['#ff2e6d', 6.4, 6.4], ['#ffd3e0', 4.6, 4.6], ['#ffffff', 3, 3]]
  };
  var orbs = {};
  function makeOrb(shape) {
    var c = surface(38 * RES, 38 * RES), g = c.getContext('2d');
    g.scale(RES, RES);
    g.translate(19, 19);
    var fade = g.createRadialGradient(0, 0, 5, 0, 0, 17);
    fade.addColorStop(0, 'rgba(255,50,110,0.85)');
    fade.addColorStop(0.45, 'rgba(255,50,110,0.22)');
    fade.addColorStop(1, 'rgba(255,50,110,0)');
    g.fillStyle = fade;
    g.fillRect(-19, -19, 38, 38);
    ORBS[shape].forEach(function(layer) {
      g.fillStyle = layer[0];
      g.beginPath();
      if(shape === 'drop') { // a tail behind the ball
        g.moveTo(0, -layer[2]);
        g.quadraticCurveTo(-layer[1] * 1.4, -layer[2] * 0.7, -layer[1] * 2.7, 0);
        g.quadraticCurveTo(-layer[1] * 1.4, layer[2] * 0.7, 0, layer[2]);
        g.fill();
        g.beginPath(); // in one path the overlap would leave a hole
      }
      g.ellipse(0, 0, layer[1], layer[2], 0, 0, 7);
      g.fill();
    });
    return c;
  }
  this.drawOrb = function(ctx, x, y, shape, vx, vy) {
    shape = shape || 'ball';
    var orb = orbs[shape] || (orbs[shape] = makeOrb(shape));
    if(shape === 'ball' || shape === 'ring') { ctx.drawImage(orb, x - 19, y - 19, 38, 38); return; }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(vy, vx));
    ctx.drawImage(orb, -19, -19, 38, 38);
    ctx.restore();
  };

  // An Overdrive beam, from the ship to the top of the screen. width: 1 for the full beam
  this.drawBeam = function(ctx, x, y, timeLeft, rgb, width) {
    var k = Math.min(1, timeLeft / 0.25) * width, wave = this.reduced ? 1 : 1 + 0.07 * Math.sin(timeLeft * 45);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[34, 0.16], [24, 0.28], [15, 0.5]].forEach(function(layer) {
      ctx.fillStyle = 'rgba(' + rgb + ',' + layer[1] + ')';
      ctx.fillRect(x - layer[0] * k * wave, 0, layer[0] * 2 * k * wave, y);
    });
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 7 * k * wave, 0, 14 * k * wave, y);
    ctx.restore();
    this.drawGlow(ctx, rgb, x, y, 110 * k, 80 * k, 1);
  };
  // The Storm: a cone with waves that run outwards. wide: how much it opens per unit of height
  this.drawStorm = function(ctx, x, y, timeLeft, rgb, wide) {
    var k = Math.min(1, timeLeft / 0.25), far = 18 + y * wide, fade = ctx.createLinearGradient(0, y, 0, 0);
    fade.addColorStop(0, 'rgba(' + rgb + ',0.75)');
    fade.addColorStop(0.45, 'rgba(' + rgb + ',0.3)');
    fade.addColorStop(1, 'rgba(' + rgb + ',0.08)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = fade;
    for(var i = 1; i > 0.3; i -= 0.45) { // the whole cone, then a brighter core
      ctx.beginPath();
      ctx.moveTo(x - 18 * k * i, y);
      ctx.lineTo(x - far * k * i, 0);
      ctx.lineTo(x + far * k * i, 0);
      ctx.lineTo(x + 18 * k * i, y);
      ctx.fill();
    }
    for(var n = 0; n < 5; n++) {
      var way = ((this.reduced ? 0.6 : 2.2) * (10 - timeLeft) + n / 5) % 1, d = way * y, half = (18 + d * wide) * k;
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.6 * (1 - way) + ')';
      ctx.lineWidth = 2 + 5 * (1 - way);
      ctx.beginPath();
      ctx.moveTo(x - half, y - d);
      ctx.quadraticCurveTo(x, y - d - half * 0.6, x + half, y - d);
      ctx.stroke();
    }
    ctx.restore();
    this.drawGlow(ctx, rgb, x, y, 120 * k, 90 * k, 1);
  };

  function flashShape(name, frame) {
    var s = SpriteSheet.map[name];
    frame = frame || 0;
    if(s.small) frame = s.set ? CENTER : frame - frame % 3; // every third picture is close enough
    if(frame === s.freed || s.frames === 5 && s.set || s.level && frame > 8) frame = levelFrame(s);
    else if(s.set && frame % s.set > 4) frame += CENTER - frame % s.set; // poses are level: they share the flash of the level frame
    return picture(name + '|flash|' + frame, name, function() { return tint(plain(name, frame), '#fff'); });
  }

  // Small objects are finished on the title screen and stay
  var scratch = surface(1, 1).getContext('2d');
  this.prewarm = function() {
    for(var name in SpriteSheet.map) {
      var s = SpriteSheet.map[name];
      if(!s.small) continue;
      for(var frame = 0; frame < s.frames; frame++) {
        this.drawSprite(scratch, name, 0, 0, false, frame);
        if(/^(asteroid|treasure|orb)/.test(name)) flashShape(name, frame);
      }
    }
  };

  // The craft that come next. They are finished a few at a time (work), so that none of them causes a stutter.
  // freed: with the pictures of freed ships
  this.prepare = function(names, freed) {
    // Make room: the pictures that were not used for the longest time go first
    var sum = this.memory();
    Object.keys(ready).filter(function(key) { var s = SpriteSheet.map[ready[key].name]; return s.lit && !s.small && names.indexOf(ready[key].name) < 0; })
      .sort(function(a, b) { return ready[a].used - ready[b].used; })
      .forEach(function(key) {
        if(sum <= MEMORY) return;
        sum -= ready[key].bytes;
        ready[key].canvas.width = 0; // gives the memory back at once
        delete ready[key];
      });
    queue = [];
    var mine = queue;
    names.forEach(function(name) {
      var s = SpriteSheet.map[name], img = SpriteSheet.sheets[s.sheet];
      var add = function() { for(var frame = 0; frame < s.frames; frame++) if(frame !== s.freed || freed) mine.push([name, frame]); };
      if(img.decode) img.decode().then(add, add); else add(); // unpacked outside of the game loop
    });
  };
  // Called every frame
  this.work = function() {
    tick++;
    var start = performance.now();
    while(queue.length && performance.now() - start < 3) {
      var next = queue.shift();
      this.drawSprite(scratch, next[0], 0, 0, false, next[1]);
      if(!SpriteSheet.map[next[0]].noFlash) flashShape(next[0], next[1]);
    }
  };
  this.waiting = function() { return queue.length; };

  // White flash in the shape of the sprite. timeLeft is in seconds; the last 0.1 s fades out.
  this.drawHitFlash = function(ctx, name, x, y, timeLeft, frame) {
    var oldAlpha = ctx.globalAlpha;
    ctx.globalAlpha = oldAlpha * (this.reduced ? 0.25 : 0.8) * Math.min(1, timeLeft / 0.1);
    ctx.drawImage(flashShape(name, frame), x, y, SpriteSheet.map[name].w, SpriteSheet.map[name].h);
    ctx.globalAlpha = oldAlpha;
  };

  function makeGlow(rgb) {
    var c = surface(32, 32), g = c.getContext('2d');
    var fade = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, 'rgba(' + rgb + ',1)');
    fade.addColorStop(0.3, 'rgba(' + rgb + ',0.4)');
    fade.addColorStop(0.6, 'rgba(' + rgb + ',0.1)');
    fade.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  // Additive light centred on x, y. rgb is 'r,g,b'.
  this.drawGlow = function(ctx, rgb, x, y, w, h, alpha) {
    if(!this.enabled) return;
    var glow = glowCache[rgb] || (glowCache[rgb] = makeGlow(rgb));
    var oldAlpha = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(glow, x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = oldAlpha;
    ctx.globalCompositeOperation = 'source-over';
  };

  // A grey puff. Not light, so it darkens what is behind it
  this.drawSmoke = function(ctx, x, y, size, alpha) {
    var oldAlpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha;
    ctx.drawImage(SpriteSheet.sheets[SpriteSheet.map.puff.sheet], x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = oldAlpha;
  };

  // Seamless cloud pattern: white pixels with noisy alpha
  function makeNoise() {
    var size = FOG_TILE, c = surface(size, size), g = c.getContext('2d');
    var img = g.createImageData(size, size), sum = new Float32Array(size * size);
    for(var cells = 4, amp = 0.5; cells <= 32; cells *= 2, amp /= 2) {
      var lattice = [];
      for(var n = 0; n < cells * cells; n++) lattice.push(Math.random());
      for(var y = 0; y < size; y++) {
        var gy = y * cells / size, y0 = Math.floor(gy), fy = gy - y0, y1 = (y0 + 1) % cells;
        fy = fy * fy * (3 - 2 * fy);
        for(var x = 0; x < size; x++) {
          var gx = x * cells / size, x0 = Math.floor(gx), fx = gx - x0, x1 = (x0 + 1) % cells;
          fx = fx * fx * (3 - 2 * fx);
          var top = lattice[y0 * cells + x0] * (1 - fx) + lattice[y0 * cells + x1] * fx;
          var bottom = lattice[y1 * cells + x0] * (1 - fx) + lattice[y1 * cells + x1] * fx;
          sum[y * size + x] += amp * (top * (1 - fy) + bottom * fy);
        }
      }
    }
    for(var i = 0; i < sum.length; i++) {
      var v = Math.max(0, Math.min(1, (sum[i] / 0.9375 - 0.35) / 0.4)); // 0.9375 = sum of the amplitudes
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = v * v * 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function tint(source, color) {
    var c = surface(source.width, source.height), g = c.getContext('2d');
    g.drawImage(source, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Broken pieces: six grey pictures (art/fleet.mjs, WRECKS) in the colour of the ship
  var WRECK = 24, wrecks = {};
  this.wreck = function(color) {
    if(wrecks[color]) return wrecks[color];
    var c = wrecks[color] = surface(WRECK * RES * 6, WRECK * RES), g = c.getContext('2d'), img = SpriteSheet.sheets[SpriteSheet.map.wreck.sheet];
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  };
  this.drawWreck = function(ctx, color, piece, x, y, angle, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(this.wreck(color), piece * WRECK * RES, 0, WRECK * RES, WRECK * RES, -WRECK / 2, -WRECK / 2, WRECK, WRECK);
    ctx.restore();
  };

  // The clouds move down with the stars. offsetX shifts a layer sideways.
  // SHAKE extends them past the screen, so that a screen shake does not uncover a black edge.
  var SHAKE = 16;
  function drawLayer(ctx, tile, size, offsetX, offsetY, alpha) {
    ctx.globalAlpha = alpha;
    for(var y = Math.floor(offsetY % size) - size - SHAKE; y < Game.height + SHAKE; y += size) {
      for(var x = -offsetX; x < Game.width + SHAKE; x += size) ctx.drawImage(tile, x, y, size, size);
    }
  }

  // The sky of the sector: a planet or nebula that passes by slowly. It is dimmed during play, so that shots stand out.
  // Returns false until the picture is there; the plain stars are drawn then.
  var skies = {};
  this.drawSky = function(ctx, time) {
    var sector = Math.max(0, Math.min(4, Math.floor(((Game.stage || 1) - 1) / 10))), sky = skies[sector];
    if(!this.enabled) return false;
    if(!sky) {
      sky = skies[sector] = { img: new Image() };
      sky.img.src = 'images/scenes/sector' + (sector + 1) + '.webp';
    }
    if(!sky.img.complete || !sky.img.naturalWidth) return false;
    if(!sky.baked || sky.play !== !!Game.run || sky.height !== Game.height) {
      // A little taller than the screen: that is the way it travels
      var h = Game.height * 1.18 + SHAKE * 2, k = Math.max((Game.width + SHAKE * 2) / sky.img.naturalWidth, h / sky.img.naturalHeight), w = sky.img.naturalWidth * k;
      sky.baked = sky.baked || surface(1, 1);
      sky.baked.width = (Game.width + SHAKE * 2) * RES;
      sky.baked.height = h * RES;
      var g = sky.baked.getContext('2d', { alpha: false });
      g.imageSmoothingQuality = 'high';
      g.scale(RES, RES);
      g.drawImage(sky.img, (Game.width + SHAKE * 2 - w) / 2, 0, w, sky.img.naturalHeight * k);
      g.fillStyle = 'rgba(4,5,18,' + (Game.run ? 0.56 : 0.2) + ')';
      g.fillRect(0, 0, w, h * 2);
      sky.play = !!Game.run;
      sky.height = Game.height;
      sky.h = h;
    }
    var travel = this.reduced ? 0.5 : 1 - Math.exp(-time / 90);
    ctx.drawImage(sky.baked, -SHAKE, -SHAKE - Game.height * 0.18 * (1 - travel), Game.width + SHAKE * 2, sky.h);
    return true;
  };

  this.drawFog = function(ctx, time) {
    if(!this.enabled) return;
    var sector = Math.max(0, Math.min(4, Math.floor(((Game.stage || 1) - 1) / 10)));
    if(sector !== fogSector) {
      noise = noise || makeNoise();
      fog = [tint(noise, FOG_COLORS[sector][0]), tint(noise, FOG_COLORS[sector][1])];
      fogSector = sector;
    }
    ctx.save();
    drawLayer(ctx, fog[0], FOG_TILE * 2, 60, time * 8, 0.55);
    drawLayer(ctx, fog[1], FOG_TILE, 130, time * 18, 0.3);
    ctx.restore();
  };
};
