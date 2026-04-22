/**
 * Alien Invasion X - Muhammed Rihan Edition
 * 
 * A premium HTML5 Galaxy Defender.
 * Owned and Maintained by Muhammed Rihan.
 * 
 * Based on the original Alien Invasion by cykod.
 * Released under the MIT License.
 */

var sprites = {
 ship: { sx: 0, sy: 0, w: 37, h: 42, frames: 1 },
 missile: { sx: 0, sy: 30, w: 2, h: 10, frames: 1 },
 enemy_purple: { sheet: 'images/new_sprite_1_3.png', sx: 0, sy: 0, w: 40, h: 40, sw: 260, sh: 260, frames: 1 },
 enemy_bee: { sheet: 'images/new_sprite_0_1.png', sx: 0, sy: 0, w: 38, h: 40, sw: 189, sh: 202, frames: 1 },
 enemy_ship: { sheet: 'images/new_sprite_1_4.png', sx: 0, sy: 0, w: 40, h: 48, sw: 236, sh: 284, frames: 1 },
 enemy_circle: { sheet: 'images/new_sprite_0_4.png', sx: 0, sy: 0, w: 45, h: 30, sw: 212, sh: 142, frames: 1 },
 explosion: { sx: 0, sy: 64, w: 64, h: 64, frames: 12 },
 enemy_missile: { sx: 9, sy: 42, w: 3, h: 20, frame: 1 },
 // New Enemies
 enemy_scout: { sheet: 'images/new_sprite_0_0.png', sx: 0, sy: 0, w: 40, h: 40, sw: 189, sh: 202, frames: 1 },
 enemy_heavy: { sheet: 'images/new_sprite_1_0.png', sx: 0, sy: 0, w: 55, h: 65, sw: 236, sh: 284, frames: 1 },
 enemy_interceptor: { sheet: 'images/new_sprite_1_2.png', sx: 0, sy: 0, w: 45, h: 45, sw: 248, sh: 260, frames: 1 },
 // Boss Sprites
 boss_1: { sheet: 'images/high_rank_boss_0_0.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_2: { sheet: 'images/high_rank_boss_0_1.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_3: { sheet: 'images/high_rank_boss_0_2.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_4: { sheet: 'images/high_rank_boss_0_3.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_5: { sheet: 'images/high_rank_boss_1_0.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_6: { sheet: 'images/high_rank_boss_1_1.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_7: { sheet: 'images/high_rank_boss_1_2.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_8: { sheet: 'images/high_rank_boss_1_3.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_9: { sheet: 'images/high_rank_boss_2_0.png', sx: 0, sy: 0, w: 120, h: 165, sw: 512, sh: 704, frames: 1 },
 boss_10: { sheet: 'images/high_rank_boss_2_3.png', sx: 0, sy: 0, w: 135, h: 185, sw: 512, sh: 704, frames: 1 },
 // Fighter Sprites (Rewards)
 fighter_1: { sheet: 'images/fighter_1.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_2: { sheet: 'images/fighter_2.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_3: { sheet: 'images/fighter_3.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_4: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_5: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 }, 
 fighter_6: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_7: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_8: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_9: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 },
 fighter_10: { sheet: 'images/fighter_4.png', sx: 0, sy: 0, w: 64, h: 64, frames: 1 }
};

var enemies = {
  straight: { x: 0,   y: -50, sprite: 'enemy_ship', health: 10, 
              E: 100 },
  ltr:      { x: 0,   y: -100, sprite: 'enemy_purple', health: 10, 
              B: 75, C: 1, E: 100, missiles: 2  },
  circle:   { x: 250,   y: -50, sprite: 'enemy_circle', health: 10, 
              A: 0,  B: -100, C: 1, E: 20, F: 100, G: 1, H: Math.PI/2 },
  wiggle:   { x: 100, y: -50, sprite: 'enemy_bee', health: 20, 
              B: 50, C: 4, E: 100, firePercentage: 0.001, missiles: 2 },
  step:     { x: 0,   y: -50, sprite: 'enemy_circle', health: 10,
              B: 150, C: 1.2, E: 75 },
  // New Enemy Behaviors
  scout:    { x: 100, y: -50, sprite: 'enemy_scout', health: 15, 
              A: 50, B: 150, C: 4, E: 200, firePercentage: 0.005 },
  heavy:    { x: 150, y: -100, sprite: 'enemy_heavy', health: 150, 
              E: 40, reloadTime: 1.5, missiles: 2, points: 500 },
  interceptor: { x: 0, y: -80, sprite: 'enemy_interceptor', health: 40, 
              A: 100, B: 100, C: 2, E: 120, reloadTime: 0.5, missiles: 1 },
  // Boss Definitions
  boss_base: { x: 96, y: -150, health: 1000, reloadTime: 0.7, missiles: 3, points: 5000, isBoss: true, E: 50 }
};

// Map stages to specific boss images
var bossMapping = [
  'boss_1', 'boss_2', 'boss_3', 'boss_4', 'boss_5',
  'boss_6', 'boss_7', 'boss_8', 'boss_9', 'boss_10'
];

// Map tiers to fighter images
var fighterMapping = [
  'ship', 'fighter_1', 'fighter_2', 'fighter_3', 'fighter_4',
  'fighter_5', 'fighter_6', 'fighter_7', 'fighter_8', 'fighter_9', 'fighter_10'
];

var OBJECT_PLAYER = 1,
    OBJECT_PLAYER_PROJECTILE = 2,
    OBJECT_ENEMY = 4,
    OBJECT_ENEMY_PROJECTILE = 8,
    OBJECT_POWERUP = 16;

var startGame = function() {
  var ua = navigator.userAgent.toLowerCase();

  // Only 1 row of stars
  if(ua.match(/android/)) {
    Game.setBoard(0,new Starfield(50,0.6,100,true));
  } else {
    Game.setBoard(0,new Starfield(20,0.4,100,true));
    Game.setBoard(1,new Starfield(50,0.6,100));
    Game.setBoard(2,new Starfield(100,1.0,50));
  }  
  Game.setBoard(3,new TitleScreen("Alien Invasion X", 
                                  "Press Space or Click to Start",
                                  playGame));
};

var level1 = [
 // Start,   End, Gap,  Type,   Override
  [ 0,      4000,  500, 'step' ],
  [ 6000,   13000, 800, 'ltr' ],
  [ 10000,  16000, 400, 'circle' ],
  [ 17800,  20000, 500, 'straight', { x: 50 } ],
  [ 18200,  20000, 500, 'straight', { x: 90 } ],
  [ 18200,  20000, 500, 'straight', { x: 10 } ],
  [ 22000,  25000, 400, 'wiggle', { x: 150 }],
  [ 22000,  25000, 400, 'wiggle', { x: 100 }]
];

var generateLevel = function(stageNum) {
  var data = [];
  var duration = 12000 + stageNum * 1000;
  var gap = Math.max(600, 1000 - stageNum * 10); // Rhythmic vertical spacing (800ms-600ms)
  var healthBonus = Math.floor(stageNum / 2) * 10;

  // Boss Every 5th Stage
  if(stageNum % 5 === 0) {
    var bossIndex = Math.floor((stageNum / 5) - 1) % 10;
    var bossSprite = bossMapping[bossIndex];
    
    // User Scaling Formula: bossHP = baseHP * (stage * 2)
    // Using baseHP = 500 to keep it challenging but fair
    var bossHealth = 500 * (stageNum * 2);
    
    // Attack Speed Scaling: increasing fireProb
    var fireProb = 0.02 + (stageNum * 0.001);
    
    data = [[ 0, 60000, 60000, 'boss_base', { 
      health: bossHealth, 
      sprite: bossSprite, 
      x: Game.width/2 - 80, 
      stage: stageNum,
      fireProb: fireProb
    }]];
    Game.bossTimer = 60 + (stageNum > 25 ? 60 : 0); // More time for later bosses
    Game.inBossFight = true;
    return data;
  }

  Game.inBossFight = false;

  // Retention Logic: Easy stage after each boss
  if((stageNum - 1) % 5 === 0 && stageNum > 1) {
    data.push([ 0, duration * 0.7, gap * 1.5, 'straight', { health: 5 + healthBonus/2 } ]);
    return data;
  }

  // Phased Progression Logic
  if(stageNum <= 5) {
    // Phase 1-5: Intro (Clean Lanes, Squad Spacing)
    var lanes_3 = [40, 160, 280];
    lanes_3.forEach((lx, i) => {
        var start = i * 400;
        if(stageNum <= 2) {
          data.push([ start, duration * 0.4, gap, 'straight', { x: lx, health: 10 + healthBonus, noFire: true } ]);
          data.push([ duration * 0.6 + start, duration, gap, 'straight', { x: lx, health: 10 + healthBonus, noFire: true } ]);
        } else {
          data.push([ start, duration * 0.5, gap * 1.2, 'wiggle', { x: lx, health: 15 + healthBonus, firePercentage: 0.001 } ]);
        }
    });
  } 
  else if(stageNum <= 10) {
    // Phase 6-10: Learning Patterns (Clean 4 Lanes)
    var lanes_4 = [40, 110, 180, 250];
    lanes_4.forEach((lx, i) => {
        data.push([ i * 600, duration * 0.4, gap, 'ltr', { x: lx, health: 20 + healthBonus } ]);
        data.push([ duration * 0.6 + i * 600, duration, gap, 'ltr', { x: lx, health: 20 + healthBonus } ]);
        if(stageNum >= 8 && i % 2 === 0) data.push([ 2000 + i*500, duration, gap, 'circle', { x: lx, health: 25 + healthBonus } ]);
    });
  }
  else if(stageNum <= 15) {
    // Phase 11-15: Pressure Begins (Rhythmic Groups)
    var lanes_4 = [50, 120, 190, 260];
    lanes_4.forEach((lx, i) => {
        data.push([ i * 400, duration * 0.5, gap, 'step', { x: lx, health: 30 + healthBonus } ]);
        data.push([ 5000 + i * 400, duration, gap, 'scout', { x: lx, health: 40 + healthBonus } ]);
    });
  }
  else if(stageNum <= 25) {
    // Phase 16-25: Complexity & Skill Check (Segmented lanes)
    var lanes_5 = [35, 95, 155, 215, 275];
    lanes_5.forEach((lx, i) => {
        data.push([ i * 300, duration * 0.4, gap, 'interceptor', { x: lx, health: 50 + healthBonus } ]);
        data.push([ duration * 0.6 + i * 300, duration, gap, 'interceptor', { x: lx, health: 50 + healthBonus } ]);
        if(stageNum > 20 && i === 2) data.push([ 3000, duration, gap * 2, 'heavy', { x: lx, health: 200 + healthBonus } ]);
    });
  }
  else if(stageNum <= 35) {
    // Phase 26-35: Intensity & Advanced (Double Wall Blocked)
    var lanes_4 = [40, 110, 190, 260];
    lanes_4.forEach((lx, i) => {
        data.push([ i * 400, 8000, gap, 'scout', { x: lx, health: 60 + healthBonus } ]);
        data.push([ 9000 + i * 400, duration, gap, 'interceptor', { x: Game.width - lx - 40, health: 60 + healthBonus } ]);
    });
  }
  else {
    // Phase 36-50: Chaos & Endgame (Extreme Grid Coverage)
    var lanes_all = [30, 80, 130, 180, 230, 280];
    lanes_all.forEach((lx, i) => {
        data.push([ i * 200, duration * 0.45, gap, 'interceptor', { x: lx, health: 100 + healthBonus } ]);
        data.push([ duration * 0.55 + i * 200, duration, gap, 'interceptor', { x: lx, health: 100 + healthBonus } ]);
        if(i % 2 === 0) data.push([ 1000 + i * 300, duration, gap * 1.5, 'heavy', { x: lx, health: 400 + healthBonus } ]);
        if(stageNum > 45 && i % 2 === 1) {
          data.push([ 2000 + i * 200, duration, gap * 0.4, 'scout', { x: lx, health: 150 + healthBonus } ]);
        }
    });
  }

  // Reduced Chaos for cleaner look (v1.20)
  var randomCount = Math.floor(stageNum / 4) + 2; 
  for(var i=0; i<randomCount; i++) {
    var randDelay = Math.random() * duration;
    var types = ['straight', 'wiggle'];
    var rType = types[Math.floor(Math.random() * types.length)];
    data.push([ randDelay, duration, gap * 4, rType, { x: Math.random() * (Game.width - 40), health: 10 + healthBonus/2 } ]);
  }

  return data;
};

var playGame = function() {
  Game.paused = false;
  var board = new GameBoard();
  if(!Game.stage) Game.stage = 1;
  if(Game.lives === undefined || Game.lives <= 0) {
      Game.lives = 4; 
      Game.points = 0;
      Game.hasRevived = false; 
  }
  
  board.add(new PlayerShip());
  board.add(new Level(generateLevel(Game.stage), winGame));
  Game.setBoard(3,board);
  Game.setBoard(5,new GamePoints());

  // Show pause button only after game starts
  var pauseBtn = document.getElementById('pause-game');
  if(pauseBtn) pauseBtn.style.display = 'flex';
};

var winGame = function() {
  Game.playSFX('win');
  
  if(Game.stage % 5 === 0) {
    if(typeof Game.showUpgrade === 'function') Game.showUpgrade();
  }

  if(Game.inBossFight) {
    var tier = parseInt(localStorage.getItem('alien_fighter_tier') || 0);
    if(tier < 10) {
      tier++;
      localStorage.setItem('alien_fighter_tier', tier);
    }
    Game.inBossFight = false;
    Game.bossTimer = 0;
  }

  Game.stage++;

  if (Game.stage > 50) {
      if(typeof showVictoryScreen === 'function') {
          showVictoryScreen();
      } else {
          Game.setBoard(3,new TitleScreen("ULTIMATE VICTORY!", 
                                          "You defeated all 50 waves! Galaxy is truly safe.",
                                          function() { Game.stage = 1; playGame(); }));
      }
  } else {
      if(typeof showStageClearOverlay === 'function') {
          showStageClearOverlay(Game.stage - 1, Game.stage);
      } else {
          Game.setBoard(3,new TitleScreen("STAGE " + (Game.stage-1) + " CLEAR!", 
                                          "Stage " + Game.stage + " incoming... Press Fire",
                                          playGame));
      }
  }
};

var loseGame = function() {
  Game.paused = true;
  document.getElementById('revive-dialog').style.display = 'flex';
};

var updateHighScoreDisplay = function() {
    // Logic moved to Canvas GamePoints.draw
};

var checkHighScore = function(score) {
    var hs = parseInt(localStorage.getItem('alien_high_score') || 0);
    if(score > hs) {
        localStorage.setItem('alien_high_score', score);
        updateHighScoreDisplay();
    }
};

var rewardRevive = function() {
    Game.lives = 4;
    
    var board = Game.getBoard(3);
    if(board && board.cnt[OBJECT_PLAYER] === 0) {
        board.add(new PlayerShip());
    }
};

var confirmGameOver = function() {
    showFinalGameOver();
};

var showFinalGameOver = function() {
  checkHighScore(Game.points);
  Game.setBoard(3,new TitleScreen("MISSION FAILED", 
                                  "Lost at Stage " + Game.stage + ". Press fire to retry.",
                                  function() { Game.stage = 1; playGame(); }));
  Game.stage = 1;
  Game.paused = false;
};

var Starfield = function(speed,opacity,numStars,clear) {
  var stars = document.createElement("canvas");
  stars.width = Game.width; 
  stars.height = Game.height;
  var starCtx = stars.getContext("2d");
  var offset = 0;

  if(clear) {
    starCtx.fillStyle = "#000";
    starCtx.fillRect(0,0,stars.width,stars.height);
  }

  starCtx.fillStyle = "#FFF";
  starCtx.globalAlpha = opacity;
  for(var i=0;i<numStars;i++) {
    starCtx.fillRect(Math.floor(Math.random()*stars.width),
                     Math.floor(Math.random()*stars.height),
                     2, 2);
  }

  this.draw = function(ctx) {
    var intOffset = Math.floor(offset);
    var remaining = stars.height - intOffset;
    if(intOffset > 0) {
      ctx.drawImage(stars, 0, remaining, stars.width, intOffset, 0, 0, stars.width, intOffset);
    }
    if(remaining > 0) {
      ctx.drawImage(stars, 0, 0, stars.width, remaining, 0, intOffset, stars.width, remaining);
    }
  };

  this.step = function(dt) {
    offset += dt * speed;
    offset = offset % stars.height;
  };
};

var PlayerShip = function() { 
  var tier = parseInt(localStorage.getItem('alien_fighter_tier') || 0);
  this.setup(fighterMapping[tier], { vx: 0, reloadTime: 0.25, maxVel: 200 });
  this.x = Game.width/2 - this.w / 2;
  this.y = Game.height - Game.playerOffset - this.h;
  this.tier = tier;
  
  if(tier >= 1) this.reloadTime = 0.20;
  if(tier >= 2) this.reloadTime = 0.15;
  if(tier >= 3) this.reloadTime = 0.10;
  this.reload = this.reloadTime;

  this.step = function(dt) {
    if(Game.mobile && Game.playerTargetX !== undefined) {
      // Direct drag feel
      var targetX = Game.playerTargetX - this.w / 2;
      // Constraint to screen width
      if(targetX < 0) targetX = 0;
      if(targetX > Game.width - this.w) targetX = Game.width - this.w;
      
      this.x = targetX; // Snap for direct drag feel
      this.vx = 0;
    } else {
      if(Game.keys['left']) this.vx = -this.maxVel;
      else if(Game.keys['right']) this.vx = this.maxVel;
      else this.vx = 0;
    }

    this.x += this.vx * dt;
    if(this.x < 0) this.x = 0;
    else if(this.x > Game.width - this.w) this.x = Game.width - this.w; 

    var stageNum = Game.stage || 1;
    var reloadTime = Math.max(0.12, 0.25 - (stageNum - 1) * 0.003);
    this.reload -= dt;
    if(Game.keys['fire'] && this.reload < 0) {
      Game.playSFX('fire');
      this.reload = reloadTime;
      if(this.tier === 0) {
        this.board.add(new PlayerMissile(this.x + 5, this.y));
        this.board.add(new PlayerMissile(this.x + this.w - 5, this.y));
      } else if(this.tier === 1) {
        this.board.add(new PlayerMissile(this.x + this.w/2, this.y - 5));
        this.board.add(new PlayerMissile(this.x, this.y));
        this.board.add(new PlayerMissile(this.x + this.w, this.y));
      } else if(this.tier === 2) {
        this.board.add(new PlayerMissile(this.x + this.w/2 - 10, this.y));
        this.board.add(new PlayerMissile(this.x + this.w/2 + 10, this.y));
        this.board.add(new PlayerMissile(this.x - 5, this.y + 10));
        this.board.add(new PlayerMissile(this.x + this.w + 5, this.y + 10));
      } else {
        this.board.add(new PlayerMissile(this.x + this.w/2, this.y - 15));
        this.board.add(new PlayerMissile(this.x - 10, this.y + 10));
        this.board.add(new PlayerMissile(this.x + this.w + 10, this.y + 10));
        this.board.add(new PlayerMissile(this.x + this.w/2, this.y + 20));
      }
    }
  };
};

PlayerShip.prototype = new Sprite();

PlayerShip.prototype.draw = function(ctx) {
  ctx.save();
  if(this.tier > 0) {
    ctx.shadowBlur = 10 + this.tier * 5;
    if(this.tier === 1) ctx.shadowColor = "#2d9cdb";
    else if(this.tier === 2) ctx.shadowColor = "#9b51e0";
    else ctx.shadowColor = "#f2c94c";
  }
  if(this.invulnerable && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.5;
  }
  SpriteSheet.draw(ctx,this.sprite,this.x,this.y,this.frame);
  ctx.restore();
};

PlayerShip.prototype.type = OBJECT_PLAYER;

PlayerShip.prototype.hit = function(damage) {
  if(this.invulnerable) return;
  this.invulnerable = true; 
  Game.lives = Math.max(-1, (Game.lives || 0) - 1);
  
  if(typeof Game.shake === "function") Game.shake(0.5, 25);
  Game.playSFX('explosion');
  
  var self = this;
  setTimeout(function() { self.invulnerable = false; }, 2000);

  if(Game.lives < 0) {
    if(this.board.remove(this)) {
      loseGame();
    }
  } else {
    this.board.add(new Explosion(this.x + this.w/2, this.y + this.h/2));
  }
};

var PlayerMissile = function(x,y) {
  var stage = Game.stage || 1;
  var damage = 10 + (stage - 1) * 2;
  var vy = -700 - (stage * 5);
  this.setup('missile',{ vy: vy, damage: damage });
  this.x = x - this.w/2;
  this.y = y - this.h; 
};
PlayerMissile.prototype = new Sprite();
PlayerMissile.prototype.type = OBJECT_PLAYER_PROJECTILE;
PlayerMissile.prototype.step = function(dt)  {
  this.y += this.vy * dt;
  var collision = this.board.collide(this,OBJECT_ENEMY);
  if(collision) {
    collision.hit(this.damage);
    this.board.remove(this);
  } else if(this.y < -this.h) { 
      this.board.remove(this); 
  }
};

var Enemy = function(blueprint,override) {
  this.merge(this.baseParameters);
  var sprite = override && override.sprite ? override.sprite : blueprint.sprite;
  this.setup(sprite,blueprint);
  this.merge(override);
};
Enemy.prototype = new Sprite();
Enemy.prototype.type = OBJECT_ENEMY;
Enemy.prototype.baseParameters = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0, H: 0, t: 0, reloadTime: 0.75, reload: 0 };
Enemy.prototype.step = function(dt) {
  this.t += dt;
  this.vx = this.A + this.B * Math.sin(this.C * this.t + this.D);
  this.vy = this.E + this.F * Math.sin(this.G * this.t + this.H);
  this.x += this.vx * dt;
  this.y += this.vy * dt;
  
  if (this.isBoss && this.y >= 50) {
      if (this.E > 0) {
          this.y = 50;
          this.E = 0; // Stop moving down
          // Start oscillating pattern - scales with stage
          this.B = 80 + (this.stage || 0);
          this.C = 1.5 + ((this.stage || 0) / 25);
          this.A = 0;
      }
      
      // Stop boss from moving outside standard bounds horizontally
      if (this.x < 0) { this.x = 0; }
      if (this.x > Game.width - this.w) { this.x = Game.width - this.w; }

      // Advanced Boss Mechanics
      var hpPct = this.health / this.maxHealth;
      
      // Phase 2 (HP < 50%)
      if(this.stage >= 25 && hpPct < 0.5 && !this.inPhase2) {
          this.inPhase2 = true;
          this.fireProb *= 1.5;
          this.reloadTime *= 0.8;
      }

      // Teleportation (Phantom Striker - Stage 30+)
      if(this.stage >= 30 && hpPct < 0.8) {
          if(!this.lastTeleport) this.lastTeleport = 0;
          if(this.t - this.lastTeleport > 3) {
              this.x = Math.random() * (Game.width - this.w);
              this.y = 50 + Math.random() * 100;
              this.lastTeleport = this.t;
              this.board.add(new Explosion(this.x + this.w/2, this.y + this.h/2));
          }
      }

      // Final Boss 5-Phase Logic (Stage 50)
      if(this.stage === 50) {
          if(hpPct < 0.2) this.fireSpiral = true; // Phase 5: Rage mode
          else if(hpPct < 0.4) this.fireProb = 0.1; // Phase 4: Bullet Hell
          else if(hpPct < 0.6) this.summonDrones = true; // Phase 3: Minions
          else if(hpPct < 0.8) this.B = 150; // Phase 2: High Speed
      }
  }

  var collision = this.board.collide(this,OBJECT_PLAYER);
  if(collision) { collision.hit(this.damage); this.board.remove(this); }
  
  var fireProb = this.fireProb || (this.isBoss ? 0.02 : (0.01 + Math.min(0.04, (Game.stage || 1) * 0.001)));
  
  if(Math.random() < fireProb && this.reload <= 0 && this.y > 0) {
    this.reload = this.reloadTime;
    
    // Feature: Spiral Fire
    if(this.fireSpiral) {
        var numBullets = 8;
        for(var i=0; i<numBullets; i++) {
            var angle = (i / numBullets) * Math.PI * 2 + (this.t * 2);
            var vx = Math.cos(angle) * 200;
            var vy = Math.sin(angle) * 200;
            this.board.add(new EnemyMissile(this.x + this.w/2, this.y + this.h/2, { vx: vx, vy: vy }));
        }
    } 
    // Feature: Summon Drones
    else if(this.summonDrones && Math.random() < 0.3) {
        this.board.add(new Enemy(enemies.scout, { x: this.x + this.w/2, y: this.y + this.h }));
    }
    else if(this.missiles == 2) {
      this.board.add(new EnemyMissile(this.x+this.w-2,this.y+this.h));
      this.board.add(new EnemyMissile(this.x+2,this.y+this.h));
    } else if (this.missiles >= 3) {
      this.board.add(new EnemyMissile(this.x+this.w/2,this.y+this.h));
      this.board.add(new EnemyMissile(this.x+20,this.y+this.h));
      this.board.add(new EnemyMissile(this.x+this.w-20,this.y+this.h));
    } else {
      this.board.add(new EnemyMissile(this.x+this.w/2,this.y+this.h));
    }
    Game.playSFX('alien_fire');
  }
  this.reload-=dt;
  if(this.y > Game.height || this.x < -this.w || this.x > Game.width) { this.board.remove(this); }
};
Enemy.prototype.hit = function(damage) {
  this.health -= (damage || 0);
  if(this.health <=0) {
    if(this.board.remove(this)) {
      Game.points += this.points || 100;
      this.board.add(new Explosion(this.x + this.w/2, this.y + this.h/2));
    }
  }
};

var EnemyMissile = function(x,y,override) {
  this.setup('enemy_missile',{ vy: 200, damage: 10 });
  this.x = x - this.w/2;
  this.y = y;
  this.merge(override);
};
EnemyMissile.prototype = new Sprite();
EnemyMissile.prototype.type = OBJECT_ENEMY_PROJECTILE;
EnemyMissile.prototype.step = function(dt)  {
  this.y += this.vy * dt;
  var collision = this.board.collide(this,OBJECT_PLAYER);
  if(collision) { collision.hit(this.damage); this.board.remove(this); }
  else if(this.y > Game.height) { this.board.remove(this); }
};

var Explosion = function(centerX,centerY) {
  this.setup('explosion', { frame: 0 });
  this.x = centerX - this.w/2;
  this.y = centerY - this.h/2;
  Game.playSFX('explosion');
};
Explosion.prototype = new Sprite();
Explosion.prototype.step = function(dt) {
  this.frame++;
  if(this.frame >= 12) { this.board.remove(this); }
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
    ctx.fillStyle = "#FFD700";
    ctx.fillText("STAGE: " + (Game.stage || 1), 10, 35);

    // Lives display
    var x = 10; var y = 60;
    for(var j=0; j<Game.lives; j++) {
       ctx.fillStyle = "#FF0000";
       ctx.fillRect(x + j*20, y, 6, 6); ctx.fillRect(x + j*20 + 8, y, 6, 6);
       ctx.fillRect(x + j*20, y + 6, 14, 6); ctx.fillRect(x + j*20 + 2, y + 12, 10, 6);
       ctx.fillRect(x + j*20 + 4, y + 18, 6, 6);
    }
    
    // Boss HUD
    if(Game.inBossFight && Game.bossTimer > 0) {
      // Timer
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 24px 'Bangers', Arial, sans-serif";
      var mins = Math.floor(Game.bossTimer / 60);
      var secs = Math.floor(Game.bossTimer % 60);
      var timerTxt = (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      ctx.textAlign = "right";
      ctx.fillText(timerTxt, Game.width - 10, 10);
      
      // Health Bar
      var boss = Game.getBoard(3).objects.find(o => o.isBoss);
      if(boss) {
        var barW = Game.width - 20;
        var barH = 8;
        var barX = 10;
        var barY = 35; // Put right below the score/timer line
        var pct = boss.health / boss.maxHealth;
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = "#FF3333";
        ctx.fillRect(barX, barY, barW * pct, barH);
        ctx.strokeStyle = "#FFFFFF";
        ctx.strokeRect(barX, barY, barW, barH);
      }
    }
    ctx.restore();
  };
  this.step = function(dt) {
    if(Game.inBossFight && !Game.paused) {
      Game.bossTimer -= dt;
      if(Game.bossTimer <= 0) {
          showFinalGameOver(); // Or boss escapes
      }
    }
  };
};

// TouchControls handled in engine.js

window.addEventListener("load", function() {
    updateHighScoreDisplay();
});
