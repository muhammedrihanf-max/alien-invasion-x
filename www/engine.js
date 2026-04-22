/**
 * Alien Invasion Game Engine - Muhammed Rihan Edition
 * 
 * Core engine for the Alien Invasion game.
 * Maintained by Muhammed Rihan.
 * 
 * Released under the MIT License.
 */

(function() {
    var lastTime = 0;
    var vendors = ['ms', 'moz', 'webkit', 'o'];
    for(var x = 0; x < vendors.length && !window.requestAnimationFrame; ++x) {
        window.requestAnimationFrame = window[vendors[x]+'RequestAnimationFrame'];
        window.cancelAnimationFrame = 
          window[vendors[x]+'CancelAnimationFrame'] || window[vendors[x]+'CancelRequestAnimationFrame'];
    }
 
    if (!window.requestAnimationFrame)
        window.requestAnimationFrame = function(callback, element) {
            var currTime = new Date().getTime();
            var timeToCall = Math.max(0, 16 - (currTime - lastTime));
            var id = window.setTimeout(function() { callback(currTime + timeToCall); }, 
              timeToCall);
            lastTime = currTime + timeToCall;
            return id;
        };
 
    if (!window.cancelAnimationFrame)
        window.cancelAnimationFrame = function(id) {
            clearTimeout(id);
        };
}());
  

var Game = new function() {                                                                  
  var boards = [];
  this.paused = false;

  // Game Initialization
  this.initialize = function(canvasElementId,sprite_data,callback) {
    this.canvas = document.getElementById(canvasElementId);

    this.playerOffset = 80;
    this.canvasMultiplier = 1;

    // Detect Mobile
    this.mobile = !!('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    
    if(this.mobile) {
      this.setupMobile();
    }

    this.width = this.canvas.width;
    this.height= this.canvas.height;

    this.ctx = this.canvas.getContext && this.canvas.getContext('2d');
    if(!this.ctx) { return alert("Please upgrade your browser to play"); }

    this.setupInput();

    this.loop(); 

    if(this.mobile) {
      this.setBoard(4,new TouchControls());
    }

    SpriteSheet.load(sprite_data,callback);
  };
  

  // Handle Input
  var KEY_CODES = { 37:'left', 39:'right', 32 :'fire' };
  this.keys = {};

  this.setupInput = function() {
    window.addEventListener('keydown',function(e) {
      if(KEY_CODES[e.keyCode]) {
       Game.keys[KEY_CODES[e.keyCode]] = true;
       e.preventDefault();
      }
    },false);

    window.addEventListener('keyup',function(e) {
      if(KEY_CODES[e.keyCode]) {
       Game.keys[KEY_CODES[e.keyCode]] = false; 
       e.preventDefault();
      }
    },false);
  };


  var lastTime = new Date().getTime();
  var maxTime = 1/30;
  var shakeRemaining = 0;
  var shakeIntensity = 0;

  this.shake = function(duration, intensity) {
    shakeRemaining = duration;
    shakeIntensity = intensity;
    if(navigator.vibrate) {
      navigator.vibrate(duration * 1000);
    }
  };

  // Game Loop
  this.loop = function() { 
    var curTime = new Date().getTime();
    requestAnimationFrame(Game.loop);
    var dt = (curTime - lastTime)/1000;
    if(dt > maxTime) { dt = maxTime; }

    Game.ctx.save();
    if(shakeRemaining > 0) {
        var rx = (Math.random() - 0.5) * shakeIntensity;
        var ry = (Math.random() - 0.5) * shakeIntensity;
        Game.ctx.translate(rx, ry);
        shakeRemaining -= dt;
    }

    if (!Game.paused) {
      for(var i=0,len = boards.length;i<len;i++) {
        if(boards[i]) { 
          boards[i].step(dt);
          boards[i].draw(Game.ctx);
        }
      }
    } else {
        // Still draw but don't step
        for(var i=0,len = boards.length;i<len;i++) {
            if(boards[i]) { 
                boards[i].draw(Game.ctx);
            }
        }
    }

    Game.ctx.restore();
    lastTime = curTime;
  };
  
  // Change an active game board
  this.setBoard = function(num,board) { boards[num] = board; };
  this.getBoard = function(num) { return boards[num]; };

  // Audio Manager Logic
  var audioCtx = null;
  this.initAudio = function() {
    if(!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if(audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    this.masterGain = audioCtx.createGain();
    this.masterGain.connect(audioCtx.destination);
    this.updateVolume();
  };

  this.updateVolume = function() {
    if(this.masterGain) {
      var vol = localStorage.getItem('alien_volume');
      this.masterGain.gain.value = vol !== null ? parseFloat(vol) : 0.5;
    }
  };

  this.playSFX = function(type) {
    if(!audioCtx) return;
    this.initAudio();

    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.masterGain);

    var now = audioCtx.currentTime;

    if(type === 'fire') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if(type === 'alien_fire') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.2);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if(type === 'explosion') {
      // Noise buffer for explosion
      var bufferSize = audioCtx.sampleRate * 0.2;
      var buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i++) { data[i] = Math.random() * 2 - 1; }
      
      var noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      
      var filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, now);
      filter.frequency.exponentialRampToValueAtTime(100, now + 0.2);
      
      noise.connect(filter);
      filter.connect(gain);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.2);
      noise.start(now);
      noise.stop(now + 0.2);
    } else if(type === 'win') {
      osc.type = 'square';
      var notes = [440, 554, 659, 880];
      notes.forEach(function(f, i) {
        osc.frequency.setValueAtTime(f, now + i * 0.1);
      });
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if(type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.linearRampToValueAtTime(800, now + 0.05);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  };



  this.setupMobile = function() {
    var screenW = window.innerWidth;
    var screenH = window.innerHeight;
    
    // Set base width to 320 for coordinate consistency
    this.width = 320;
    // Calculate dynamic height based on device aspect ratio
    this.height = Math.round(320 * (screenH / screenW));
    
    // Ensure canvas attributes match dynamic virtual dimensions
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // Scaling factor for input mapping (CSS pixels -> Virtual pixels)
    this.canvasMultiplier = 320 / screenW;

    // Apply scaling to canvas via CSS to fill viewport
    this.canvas.style.width = screenW + "px";
    this.canvas.style.height = screenH + "px";
    this.canvas.style.position = "absolute";
    this.canvas.style.top = "0";
    this.canvas.style.left = "0";
    
    // Hide UI elements that might interfere
    var container = document.getElementById("game-container");
    if(container) {
      container.style.width = screenW + "px";
      container.style.height = screenH + "px";
      container.style.margin = "0";
      container.style.padding = "0";
    }
  };

};


var SpriteSheet = new function() {
  this.map = { }; 
  this.sheets = { };
  this.loadingCount = 0;

  this.load = function(spriteData, callback) { 
    this.map = spriteData;
    var sheetsToLoad = { 'default': 'images/sprites.png' };
    
    // Collect all unique sheets or individual images
    for(var s in spriteData) {
      if(spriteData[s].sheet) {
        sheetsToLoad[spriteData[s].sheet] = spriteData[s].sheet;
      }
    }

    var self = this;
    var total = Object.keys(sheetsToLoad).length;
    var loaded = 0;

    function itemLoaded() {
      loaded++;
      if(loaded >= total && callback) callback();
    }

    for(var key in sheetsToLoad) {
      var img = new Image();
      img.onload = itemLoaded;
      img.src = sheetsToLoad[key];
      this.sheets[key] = img;
    }
    
    // Legacy support for this.image
    this.image = this.sheets['default'];
  };

  this.draw = function(ctx, sprite, x, y, frame) {
    var s = this.map[sprite];
    if(!s) return;
    if(!frame) frame = 0;
    
    var img = s.sheet ? this.sheets[s.sheet] : this.sheets['default'];
    
    if(!img) return;

    // Use sw/sh for source dimensions if available, otherwise fallback to w/h
    var sw = s.sw || s.w;
    var sh = s.sh || s.h;

    ctx.drawImage(img,
                     s.sx + frame * sw, 
                     s.sy, 
                     sw, sh, 
                     Math.floor(x), Math.floor(y),
                     s.w, s.h);
  };

  return this;
};

var TitleScreen = function TitleScreen(title,subtitle,callback) {
  var up = true;
  var blink = 0;
  
  this.step = function(dt) {
    blink += dt;
    if(Game.keys['fire'] && callback) {
       Game.keys['fire'] = false;
       callback();
    }
  };
  
  var _this = this;
  var startFunction = function() {
    Game.canvas.removeEventListener('click', startFunction);
    Game.canvas.removeEventListener('touchstart', startFunction);
    if(callback) callback();
  };
  Game.canvas.addEventListener('click', startFunction);
  Game.canvas.addEventListener('touchstart', startFunction);

  this.draw = function(ctx) {
    ctx.save();
    
    // Background glow/pulse
    var pulse = Math.abs(Math.sin(blink * 2)) * 0.2;
    ctx.fillStyle = "rgba(155, 81, 224, " + pulse + ")";
    ctx.fillRect(0, 0, Game.width, Game.height);

    ctx.fillStyle = "#FFFFFF";
    
    // Title with deep glow
    ctx.shadowColor = "#9b51e0";
    ctx.shadowBlur = 15 + Math.sin(blink * 4) * 10;
    ctx.font = "bold 44px Bangers";
    var measure = ctx.measureText(title);  
    ctx.fillText(title, Game.width/2 - measure.width/2, Game.height/2);

    // Subtitle with pulse
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#2d9cdb";
    ctx.globalAlpha = 0.7 + Math.sin(blink * 3) * 0.3;
    ctx.font = "18px Outfit";
    var measure2 = ctx.measureText(subtitle);
    ctx.fillText(subtitle, Game.width/2 - measure2.width/2, Game.height/2 + 45);
    ctx.globalAlpha = 1.0;

    // High Score - Permanent on Title
    var hs = localStorage.getItem('alien_high_score') || 0;
    var hs_txt = "GALAXY DEFENSE RECORD: " + hs;
    ctx.fillStyle = "rgba(242, 201, 76, 0.6)"; // Muted Gold
    ctx.font = "16px Outfit";
    var measureHS = ctx.measureText(hs_txt);
    ctx.fillText(hs_txt, Game.width/2 - measureHS.width/2, Game.height/2 + 85);
    
    // Creator credit - Premium
    ctx.fillStyle = "#f2c94c"; // Gold
    ctx.font = "bold 14px Outfit";
    var credit = "MUHAMMED RIHAN EDITION";
    var measure3 = ctx.measureText(credit);
    ctx.shadowColor = "rgba(242, 201, 76, 0.5)";
    ctx.shadowBlur = 10;
    ctx.fillText(credit, Game.width/2 - measure3.width/2, Game.height - 30);

    ctx.restore();
  };
};


var GameBoard = function() {
  var board = this;

  // The current list of objects
  this.objects = [];
  this.cnt = {};

  // Add a new object to the object list
  this.add = function(obj) { 
    obj.board=this; 
    this.objects.push(obj); 
    this.cnt[obj.type] = (this.cnt[obj.type] || 0) + 1;
    return obj; 
  };

  // Mark an object for removal
  this.remove = function(obj) { 
    var idx = this.removed.indexOf(obj);
    if(idx == -1) {
      this.removed.push(obj); 
      return true;
    } else {
      return false;
    }
  };

  // Reset the list of removed objects
  this.resetRemoved = function() { this.removed = []; };

  // Removed an objects marked for removal from the list
  this.finalizeRemoved = function() {
    for(var i=0,len=this.removed.length;i<len;i++) {
      var idx = this.objects.indexOf(this.removed[i]);
      if(idx != -1) {
        this.cnt[this.removed[i].type]--;
        this.objects.splice(idx,1);
      }
    }
  };

  // Call the same method on all current objects 
  this.iterate = function(funcName) {
     var args = Array.prototype.slice.call(arguments,1);
     for(var i=0,len=this.objects.length;i<len;i++) {
       var obj = this.objects[i];
       obj[funcName].apply(obj,args);
     }
  };

  // Find the first object for which func is true
  this.detect = function(func) {
    for(var i = 0,val=null, len=this.objects.length; i < len; i++) {
      if(func.call(this.objects[i])) return this.objects[i];
    }
    return false;
  };

  // Call step on all objects and them delete
  // any object that have been marked for removal
  this.step = function(dt) { 
    this.resetRemoved();
    this.iterate('step',dt);
    this.finalizeRemoved();
  };

  // Draw all the objects
  this.draw= function(ctx) {
    this.iterate('draw',ctx);
  };

  // Check for a collision between the 
  // bounding rects of two objects
  this.overlap = function(o1,o2) {
    return !((o1.y+o1.h-1<o2.y) || (o1.y>o2.y+o2.h-1) ||
             (o1.x+o1.w-1<o2.x) || (o1.x>o2.x+o2.w-1));
  };

  // Find the first object that collides with obj
  // match against an optional type
  this.collide = function(obj,type) {
    return this.detect(function() {
      if(obj != this) {
       var col = (!type || this.type & type) && board.overlap(obj,this);
       return col ? this : false;
      }
    });
  };


};

var Sprite = function() { };

Sprite.prototype.setup = function(sprite,props) {
  this.sprite = sprite;
  this.merge(props);
  this.frame = this.frame || 0;
  this.w =  SpriteSheet.map[sprite].w;
  this.h =  SpriteSheet.map[sprite].h;
  if(this.health !== undefined && this.maxHealth === undefined) {
    this.maxHealth = this.health;
  }
};

Sprite.prototype.merge = function(props) {
  if(props) {
    for (var prop in props) {
      this[prop] = props[prop];
    }
  }
};

Sprite.prototype.draw = function(ctx) {
  SpriteSheet.draw(ctx,this.sprite,this.x,this.y,this.frame);
};

Sprite.prototype.hit = function(damage) {
  this.board.remove(this);
};


var Level = function(levelData,callback) {
  this.levelData = [];
  for(var i =0; i<levelData.length; i++) {
    this.levelData.push(Object.create(levelData[i]));
  }
  this.t = 0;
  this.callback = callback;
};

Level.prototype.step = function(dt) {
  var idx = 0, remove = [], curShip = null;

  // Update the current time offset
  this.t += dt * 1000;

  //   Start, End,  Gap, Type,   Override
  // [ 0,     4000, 500, 'step', { x: 100 } ]
  while((curShip = this.levelData[idx]) && 
        (curShip[0] < this.t + 2000)) {
    // Check if we've passed the end time 
    if(this.t > curShip[1]) {
      remove.push(curShip);
    } else if(curShip[0] < this.t) {
      // Get the enemy definition blueprint
      var enemy = enemies[curShip[3]],
          override = curShip[4];

      // Add a new enemy with the blueprint and override
      this.board.add(new Enemy(enemy,override));

      // Increment the start time by the gap
      curShip[0] += curShip[2];
    }
    idx++;
  }

  // Remove any objects from the levelData that have passed
  for(var i=0,len=remove.length;i<len;i++) {
    var remIdx = this.levelData.indexOf(remove[i]);
    if(remIdx != -1) this.levelData.splice(remIdx,1);
  }

  // If in boss fight and boss dies (0 enemies), clear the level immediately
  if(Game.inBossFight && !this.board.cnt[OBJECT_ENEMY] && this.t > 1000) {
    this.levelData = [];
  }

  // If there are no more enemies on the board or in 
  // levelData, this level is done
  if(this.levelData.length === 0 && !this.board.cnt[OBJECT_ENEMY]) {
    if(this.callback) {
        var cb = this.callback;
        this.callback = null; // Prevent double calling
        cb();
    }
  }

};

Level.prototype.draw = function(ctx) { };


var TouchControls = function() {
  var unitWidth = Game.width/5;
  
  this.draw = function(ctx) {
    // Hint for dragging if needed, but keeping it clean for now
  };

  this.step = function(dt) {
    // Mobile always has auto-fire on
    Game.keys['fire'] = true;
  };

  this.trackTouch = function(e) {
    if(e.targetTouches.length > 0) {
      e.preventDefault();
      var touch = e.targetTouches[0];
      var tx = (touch.pageX - Game.canvas.offsetLeft) * Game.canvasMultiplier;
      var ty = (touch.pageY - Game.canvas.offsetTop) * Game.canvasMultiplier;

      // Allow dragging anywhere, but we set the target X
      Game.playerTargetX = tx;
      // Note: Full direct drag (including Y) could be added here if needed, 
      // but shmup gameplay is traditionally horizontal only for the player.
    }
  };

  Game.canvas.addEventListener('touchstart', this.trackTouch, true);
  Game.canvas.addEventListener('touchmove', this.trackTouch, true);
  Game.canvas.addEventListener('touchend', function(e) {
    // Maybe keep firing or something? 
  }, true);
  
  Game.canvas.addEventListener('dblclick', function(e) { e.preventDefault(); }, true);
  Game.canvas.addEventListener('click', function(e) { e.preventDefault(); }, true);

  Game.playerOffset = 60;
};


var GamePoints = function() {
  var pointsLength = 8;

  this.draw = function(ctx) {
    ctx.save();
    ctx.font = "bold 18px 'Outfit', Arial, sans-serif";
    ctx.fillStyle= "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 4;

    var txt = "" + Game.points;
    var i = pointsLength - txt.length, zeros = "";
    while(i-- > 0) { zeros += "0"; }

    ctx.fillText("SCORE: " + zeros + txt, 10, 10);
    
    // Stage display
    ctx.fillStyle = "#FFD700";
    ctx.fillText("STAGE: " + (Game.stage || 1), 10, 35);

    // Lives display
    var x = 10;
    var y = 60;
    for(var j=0; j<Game.lives; j++) {
       // Draw a hard-edged pixel heart
       ctx.fillStyle = "#FF0000";
       ctx.fillRect(x + j*20, y, 6, 6);
       ctx.fillRect(x + j*20 + 8, y, 6, 6);
       ctx.fillRect(x + j*20, y + 6, 14, 6);
       ctx.fillRect(x + j*20 + 2, y + 12, 10, 6);
       ctx.fillRect(x + j*20 + 4, y + 18, 6, 6);
    }

    ctx.restore();
  };

  this.step = function(dt) { };
};
