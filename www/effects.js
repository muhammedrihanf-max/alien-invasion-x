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

  var spriteCache = {}, flashCache = {}, glowCache = {}, noise = null, fog = [], fogSector = -1;

  function surface(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function plain(name) {
    var s = SpriteSheet.map[name], c = surface(s.w * RES, s.h * RES), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.scale(RES, RES);
    SpriteSheet.draw(g, name, 0, 0, 0);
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

  this.drawSprite = function(ctx, name, x, y, friendly) {
    if(!this.enabled) { SpriteSheet.draw(ctx, name, x, y, 0); return; }
    var s = SpriteSheet.map[name], key = name + (friendly ? '|f' : '|e');
    var baked = spriteCache[key] || (spriteCache[key] = bakeSprite(name, friendly ? FRIENDLY_RIM : ENEMY_RIM));
    ctx.drawImage(baked, x, y, s.w, s.h);
  };

  // Pickups: scaled once, without rim light
  this.drawPicture = function(ctx, name, x, y) {
    var s = SpriteSheet.map[name];
    ctx.drawImage(spriteCache[name] || (spriteCache[name] = plain(name)), x, y, s.w, s.h);
  };

  // The player's bolt: white core, coloured light
  this.drawBolt = function(ctx, rgb, x, y, size, angle) {
    this.drawGlow(ctx, rgb, x, y, 12 * size, 26 * size, 0.6);
    if(angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      x = y = 0;
    }
    ctx.fillStyle = 'rgb(' + rgb + ')';
    ctx.fillRect(x - 1.6 * size, y - 7 * size, 3.2 * size, 14 * size);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 0.7 * size, y - 6 * size, 1.4 * size, 11 * size);
    if(angle) ctx.restore();
  };

  // Enemy shot. Brighter than anything else on purpose: this is what the player must dodge.
  var orb = null;
  this.drawOrb = function(ctx, x, y) {
    if(!orb) {
      orb = surface(34 * RES, 34 * RES);
      var g = orb.getContext('2d');
      g.scale(RES, RES);
      var fade = g.createRadialGradient(17, 17, 5, 17, 17, 17);
      fade.addColorStop(0, 'rgba(255,50,110,0.85)');
      fade.addColorStop(0.45, 'rgba(255,50,110,0.22)');
      fade.addColorStop(1, 'rgba(255,50,110,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, 34, 34);
      [['#ff2e6d', 6.4], ['#ffd3e0', 4.6], ['#ffffff', 3]].forEach(function(ring) {
        g.fillStyle = ring[0];
        g.beginPath();
        g.arc(17, 17, ring[1], 0, 7);
        g.fill();
      });
    }
    ctx.drawImage(orb, x - 17, y - 17, 34, 34);
  };

  // The Overdrive beam, from the ship to the top of the screen
  this.drawBeam = function(ctx, x, y, timeLeft, rgb) {
    var k = Math.min(1, timeLeft / 0.25), wave = this.reduced ? 1 : 1 + 0.07 * Math.sin(timeLeft * 45);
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

  function flashShape(name) {
    if(!flashCache[name]) {
      flashCache[name] = tint(plain(name), '#fff');
    }
    return flashCache[name];
  }

  // Bake everything on the title screen, so that a new enemy or boss does not cause a stutter
  this.prewarm = function() {
    var scratch = surface(1, 1).getContext('2d');
    for(var name in SpriteSheet.map) {
      if(name === 'explosion') continue;
      if(!/^(enemy|boss|asteroid|treasure|fighter|ship)/.test(name)) { this.drawPicture(scratch, name, 0, 0); continue; }
      flashShape(name);
      this.drawSprite(scratch, name, 0, 0, /^(fighter|ship|treasure)/.test(name));
    }
  };

  // White flash in the shape of the sprite. timeLeft is in seconds; the last 0.1 s fades out.
  this.drawHitFlash = function(ctx, name, x, y, timeLeft) {
    var oldAlpha = ctx.globalAlpha;
    ctx.globalAlpha = oldAlpha * (this.reduced ? 0.25 : 0.8) * Math.min(1, timeLeft / 0.1);
    ctx.drawImage(flashShape(name), x, y, SpriteSheet.map[name].w, SpriteSheet.map[name].h);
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

  // The clouds move down with the stars. offsetX shifts a layer sideways.
  // SHAKE extends them past the screen, so that a screen shake does not uncover a black edge.
  var SHAKE = 16;
  function drawLayer(ctx, tile, size, offsetX, offsetY, alpha) {
    ctx.globalAlpha = alpha;
    for(var y = Math.floor(offsetY % size) - size - SHAKE; y < Game.height + SHAKE; y += size) {
      for(var x = -offsetX; x < Game.width + SHAKE; x += size) ctx.drawImage(tile, x, y, size, size);
    }
  }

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
