/**
 * Alien Invasion Game Engine - Muhammed Rihan Edition
 *
 * Core engine for the Alien Invasion game: loop, input, sprites, boards, collision.
 * Maintained by Muhammed Rihan.
 *
 * Released under the MIT License.
 */

var Game = new function() {
  var boards = [];
  var MAX_DT = 1/30;

  this.SCALE = 2;       // canvas pixels per game unit, so that sprites stay sharp on phones
  this.width = 320;     // game units
  this.height = 480;    // game units; fit() makes it taller on tall screens, up to 22:9
  this.paused = false;
  this.running = false; // false while a menu covers the whole game
  this.keys = {};
  this.drag = { active: false, dx: 0, dy: 0 };

  this.initialize = function(canvasElementId, sprite_data, callback) {
    this.canvas = document.getElementById(canvasElementId);
    this.ctx = this.canvas.getContext && this.canvas.getContext('2d');
    if(!this.ctx) { return alert("Please upgrade your browser to play"); }
    this.mobile = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

    this.fit();
    this.setupInput();
    requestAnimationFrame(Game.loop);
    SpriteSheet.load(sprite_data, callback);
  };

  // Use the whole screen on tall phones. Call it between stages only: boards depend on the height.
  this.fit = function() {
    this.height = Math.round(Math.max(480, Math.min(784, this.width * window.innerHeight / window.innerWidth)));
    this.canvas.width = this.width * this.SCALE;
    this.canvas.height = this.height * this.SCALE;
    this.canvas.parentNode.style.setProperty('--aspect', this.width / this.height);
  };

  // Input: arrows or WASD to move, space to fire, X for Overdrive, or drag anywhere
  var KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'fire', KeyX: 'special', ShiftLeft: 'special', ShiftRight: 'special'
  };

  this.setupInput = function() {
    window.addEventListener('keydown', function(e) {
      var key = KEYS[e.code];
      if(!key || !Game.run || Game.paused) return; // menus need these keys for themselves
      if(key === 'special' && !e.repeat && Game.onSpecial) Game.onSpecial();
      Game.keys[key] = true;
      e.preventDefault();
    });
    window.addEventListener('keyup', function(e) {
      if(KEYS[e.code]) Game.keys[KEYS[e.code]] = false;
    });
    window.addEventListener('blur', function() { Game.keys = {}; });

    // Drag from anywhere: the ship moves with the finger instead of jumping under it
    var pointer = null, lastX = 0, lastY = 0, canvas = this.canvas;
    canvas.addEventListener('pointerdown', function(e) {
      if(pointer !== null) return;
      pointer = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      Game.drag.active = true;
      try { canvas.setPointerCapture(pointer); } catch(err) { /* the finger is already up */ }
    });
    canvas.addEventListener('pointermove', function(e) {
      if(e.pointerId !== pointer) return;
      var unit = Game.width / canvas.getBoundingClientRect().width;
      Game.drag.dx += (e.clientX - lastX) * unit;
      Game.drag.dy += (e.clientY - lastY) * unit;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    function release(e) {
      if(e.pointerId !== pointer) return;
      pointer = null;
      Game.drag.active = false;
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  };

  var lastTime = 0;
  var shakeRemaining = 0, shakeDuration = 1, shakeIntensity = 0;
  var slowRemaining = 0, slowScale = 1;

  this.shake = function(duration, intensity) {
    // A small shake must not cut a big one short
    if(shakeRemaining > 0 && intensity < shakeIntensity * shakeRemaining / shakeDuration) return;
    shakeRemaining = duration;
    shakeDuration = duration;
    shakeIntensity = intensity;
  };

  this.vibrate = function(ms) {
    if(navigator.vibrate && !Effects.reduced) navigator.vibrate(ms);
  };

  // Hit-stop and slow motion. duration is in real seconds.
  this.slowMotion = function(duration, scale) {
    if(slowRemaining > 0 && scale > slowScale) return;
    slowRemaining = duration;
    slowScale = scale;
  };

  this.loop = function(now) {
    requestAnimationFrame(Game.loop);
    var realDt = Math.min(MAX_DT, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if(Game.running) {
      Effects.work();
      Game.frame(realDt, now);
    }
  };

  this.frame = function(realDt, now) {
    var ctx = Game.ctx, dt = realDt, i;
    if(!Game.paused && slowRemaining > 0) {
      slowRemaining -= realDt;
      dt = realDt * slowScale;
    }

    ctx.setTransform(Game.SCALE, 0, 0, Game.SCALE, 0, 0);
    // Clear first, so that a screen shake does not leave old pixels along the edges
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, Game.width, Game.height);

    ctx.save();
    if(shakeRemaining > 0) {
      // Smooth waves that fade out. Random jumps every frame look like static.
      var left = shakeRemaining / shakeDuration;
      var amount = Effects.reduced ? 0 : shakeIntensity / 2 * left * left;
      ctx.translate(Math.sin(now * 0.051) * amount, Math.sin(now * 0.069) * amount);
      shakeRemaining -= realDt;
    }
    for(i = 0; i < boards.length; i++) {
      if(!boards[i]) continue;
      if(!Game.paused) boards[i].step(dt);
      if(boards[i]) boards[i].draw(ctx);
    }
    ctx.restore();
  };

  this.setBoard = function(num, board) { boards[num] = board; };
  this.getBoard = function(num) { return boards[num]; };
};


var SpriteSheet = new function() {
  this.map = { };
  this.sheets = { };

  this.load = function(spriteData, callback) {
    this.map = spriteData;
    var sheetsToLoad = {};

    // Collect all unique sheets or individual images
    for(var s in spriteData) {
      if(spriteData[s].sheet) sheetsToLoad[spriteData[s].sheet] = spriteData[s].sheet;
    }

    var total = Object.keys(sheetsToLoad).length;
    var loaded = 0;
    function itemLoaded() {
      loaded++;
      if(loaded === total && callback) callback();
    }

    for(var key in sheetsToLoad) {
      var img = new Image();
      img.onload = img.onerror = itemLoaded; // one missing picture must not block the game
      img.src = sheetsToLoad[key];
      this.sheets[key] = img;
    }
  };

  this.draw = function(ctx, sprite, x, y, frame) {
    var s = this.map[sprite];
    var img = s && this.sheets[s.sheet];
    if(!img || !img.naturalWidth) return;

    // Use sw/sh for source dimensions if available, otherwise fallback to w/h
    var sw = s.sw || s.w, sh = s.sh || s.h;
    ctx.drawImage(img, s.sx + (frame || 0) * sw, s.sy, sw, sh, x, y, s.w, s.h);
  };
};


var GameBoard = function() {
  var board = this;

  // The current list of objects
  this.objects = [];
  this.removed = [];
  this.cnt = {};

  // Add a new object to the object list
  this.add = function(obj) {
    obj.board = this;
    this.objects.push(obj);
    this.cnt[obj.type] = (this.cnt[obj.type] || 0) + 1;
    return obj;
  };

  // Mark an object for removal. Returns false if it was already marked.
  this.remove = function(obj) {
    if(obj.gone) return false;
    obj.gone = true;
    this.removed.push(obj);
    return true;
  };

  // Call step on all objects, then delete the ones that have been marked for removal
  this.step = function(dt) {
    for(var i = 0, len = this.objects.length; i < len; i++) {
      if(!this.objects[i].gone) this.objects[i].step(dt);
    }
    if(this.removed.length) {
      for(i = 0; i < this.removed.length; i++) this.cnt[this.removed[i].type]--;
      this.objects = this.objects.filter(function(o) { return !o.gone; });
      this.removed = [];
    }
  };

  // Draw all the objects, lowest layer first
  this.draw = function(ctx) {
    for(var layer = -1; layer < 3; layer++) {
      for(var i = 0; i < this.objects.length; i++) {
        var obj = this.objects[i];
        if((obj.layer || 0) === layer) obj.draw(ctx);
      }
    }
  };

  // Bounding boxes, made smaller by each object's inset
  this.overlap = function(a, b) {
    var ia = a.inset || 0, ib = b.inset || 0;
    return a.x + ia < b.x + b.w - ib && a.x + a.w - ia > b.x + ib &&
           a.y + ia < b.y + b.h - ib && a.y + a.h - ia > b.y + ib;
  };

  // Find the first object of a type that collides with obj
  this.collide = function(obj, type) {
    for(var i = 0; i < this.objects.length; i++) {
      var other = this.objects[i];
      if(other !== obj && !other.gone && (other.type & type) && board.overlap(obj, other)) return other;
    }
    return false;
  };

  this.each = function(type, func) {
    for(var i = 0, len = this.objects.length; i < len; i++) {
      var obj = this.objects[i];
      if(!obj.gone && (obj.type & type)) func(obj);
    }
  };
};


var Sprite = function() { };
Sprite.prototype.type = 0;

Sprite.prototype.setup = function(sprite, props) {
  this.sprite = sprite;
  this.merge(props);
  this.frame = this.frame || 0;
  this.w = SpriteSheet.map[sprite].w;
  this.h = SpriteSheet.map[sprite].h;
};

Sprite.prototype.merge = function(props) {
  for(var prop in props) this[prop] = props[prop];
};

Sprite.prototype.step = function(dt) { };

Sprite.prototype.draw = function(ctx) {
  SpriteSheet.draw(ctx, this.sprite, this.x, this.y, this.frame);
};

Sprite.prototype.hit = function(damage) {
  this.board.remove(this);
};
