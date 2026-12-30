/**
 * Everything around the action: home, map, hangar, upgrades, missions, logs, settings,
 * pause, results and the radio messages. The story scenes are in scenes.js.
 *
 * Every button has data-do="..." and runs the action of that name.
 */
var Menus = new function() {
  var $ = function(id) { return document.getElementById(id); };
  var MOVES = matchMedia('(pointer: fine)').matches; // mouse and keyboard
  var clearedInARow = 0, selectedStage = 1, radioTimer = null, radioUntil = 0, countTimer = null, cardTimer = null;

  var PERKS = {
    damage:  ['Hot barrels', '+20% damage'],
    rate:    ['Quick hands', '+15% fire rate'],
    seekers: ['Seeker pod', 'Extra bolts that hunt'],
    charge:  ['Adrenaline', 'Overdrive charges 30% faster'],
    magnet:  ['Big magnet', 'Pull coins from far away'],
    heal:    ['Patch up', '+2 lives'],
    shield:  ['Double plating', '+2 shield charges']
  };

  // --- Small helpers ---------------------------------------------------------

  function escape(text) {
    return String(text).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  var number = function(n) { return Math.round(n).toLocaleString('en-US'); };
  var stars = function(count, max) {
    var html = '';
    for(var i = 0; i < (max || 3); i++) html += '<i class="star' + (i < count ? ' on' : '') + '"></i>';
    return html;
  };
  var coin = '<img class="coin" src="images/icons/coin.webp" alt="coins">';

  // Pip's face. The eyes and the antenna light show the mood.
  function pip(mood) {
    var eyes = {
      happy:   '<path d="M15 27q4-6 8 0M29 27q4-6 8 0"/>',
      wow:     '<circle cx="19" cy="25" r="4.500" fill="#0b1030"/><circle cx="33" cy="25" r="4.500" fill="#0b1030"/><circle cx="26" cy="33" r="2" fill="#0b1030"/>',
      worried: '<path d="M15 22l7 3-7 3M37 22l-7 3 7 3"/>',
      calm:    '<path d="M19 22v6M33 22v6"/>'
    }[mood] || '';
    var light = { happy: '#8dffbd', wow: '#ffd447', worried: '#ff5a5f', calm: '#7fdcff' }[mood];
    return '<svg viewBox="0 0 52 52" role="img" aria-label="Pip looks ' + (mood === 'wow' ? 'amazed' : mood) + '">' +
      '<path d="M26 11V5" stroke="#c9d4ff" stroke-width="3"/><circle cx="26" cy="5" r="4" fill="' + light + '"/>' +
      '<rect x="1" y="21" width="6" height="14" rx="3" fill="#ffd447"/><rect x="45" y="21" width="6" height="14" rx="3" fill="#ffd447"/>' +
      '<rect x="5" y="10" width="42" height="36" rx="15" fill="#e9eeff"/><rect x="9" y="15" width="34" height="23" rx="11" fill="#7fdcff"/>' +
      '<g fill="none" stroke="#0b1030" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + eyes + '</g></svg>';
  }
  var MIRA = '<svg viewBox="0 0 52 52" role="img" aria-label="Captain Mira"><circle cx="26" cy="24" r="19" fill="#1c6b46"/>' +
    '<path d="M9 52q2-14 17-14t17 14z" fill="#1c6b46"/><path d="M12 22q0-13 14-13t14 13v4q0 9-14 9T12 26z" fill="#8dffbd"/>' +
    '<path d="M17 21q3-5 9-6" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></svg>';

  // Ships and bosses come from the game's own sprites
  function paint(canvas, name, friendly) {
    var s = SpriteSheet.map[name], g = canvas.getContext('2d'), k = Math.min(canvas.width / s.w, canvas.height / s.h) * 0.94;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.save();
    g.translate(canvas.width / 2, canvas.height / 2);
    g.scale(k, k);
    // The full picture is sharper here than the small copy that the game uses
    if(s.lit) SpriteSheet.draw(g, name, -s.w / 2, -s.h / 2, levelFrame(s));
    else Effects.drawSprite(g, name, -s.w / 2, -s.h / 2, friendly);
    g.restore();
  }
  function paintAll(root) {
    root.querySelectorAll('canvas[data-ship]').forEach(function(c) {
      var id = c.dataset.ship === 'current' ? Progress.data.ship : +c.dataset.ship;
      paint(c, SHIPS[id].sprite, true);
    });
  }

  // --- Opening and closing ---------------------------------------------------

  function open(id) {
    var d = $(id);
    clearInterval(countTimer);
    $('count').hidden = true;
    if(!d.open) d.showModal();
    // A tap that was meant for the game must not press a button
    d.classList.add('fresh');
    setTimeout(function() { d.classList.remove('fresh'); }, 350);
  }
  this.openDialog = open;
  function closeAll() {
    document.querySelectorAll('dialog[open]').forEach(function(d) { d.close(); });
  }

  // What Esc and the Android back button do in the panels. Sheets just close.
  var BACK = { scene: 'scene-skip', pause: 'resume', revive: 'give-up', results: 'quit', defeat: 'quit', victory: 'quit' };

  function refresh() {
    var d = Progress.data;
    document.querySelectorAll('[data-show=coins]').forEach(function(el) { el.textContent = number(d.coins); });
    document.querySelectorAll('[data-show=stars]').forEach(function(el) { el.textContent = Progress.totalStars(); });
    var nav = $('home-nav'), dot = function(action, on) { nav.querySelector('[data-do=' + action + '] .dot').hidden = !on; };
    // The first launch shows one button. The rest arrives after the first cleared stage.
    nav.hidden = d.unlocked === 1 && !d.stars[1];
    dot('upgrades', Progress.canAfford());
    dot('missions', Progress.missionsDone() > 0);
    dot('logs', Story.logsFound() > (d.stats.logsRead || 0));
    $('play-now').textContent = 'Play stage ' + d.unlocked;
    nav.querySelector('[data-do=endless]').classList.toggle('locked', d.unlocked <= 5);
    paintAll(nav);
  }

  // --- Home ------------------------------------------------------------------

  // The current ship turns slowly from side to side: 24 views of its 3D model in a 6 x 4 grid (see art/render-fleet.mjs)
  var turns = {};
  function turnSheet(sprite) {
    if(!turns[sprite]) {
      turns = {}; // keep only the one in use: each takes 6 MB when it is unpacked
      (turns[sprite] = new Image()).src = 'images/craft/turn_' + sprite + '.webp';
    }
    return turns[sprite].complete && turns[sprite].naturalWidth ? turns[sprite] : null;
  }
  var HomeShip = function() { this.t = 0; };
  HomeShip.prototype.step = function(dt) { this.t += dt; };
  HomeShip.prototype.draw = function(ctx) {
    var ship = SHIPS[Progress.data.ship], calm = Effects.reduced ? 0 : 1, sheet = turnSheet(ship.sprite), size = 196;
    if(!sheet) return;
    var frame = Math.round(11.5 + Math.sin(this.t * 0.55) * 11.4 * calm), cell = sheet.naturalWidth / 6;
    var x = Game.width / 2, y = Game.height * 0.49 + Math.sin(this.t * 1.3) * 5 * calm;
    Effects.drawGlow(ctx, ship.glow, x, y + 24, 250, 190, 0.28);
    ctx.drawImage(sheet, frame % 6 * cell, Math.floor(frame / 6) * cell, cell, cell, x - size / 2, y - size / 2, size, size);
  };
  this.showHome = function(mood) {
    closeAll();
    this.radio();
    Game.run = null;
    Game.boss = null;
    Game.stage = Progress.data.unlocked;
    Game.fit();
    Game.setBoard(0, new Starfield(14, 0.5, 60, true));
    Game.setBoard(1, new Starfield(38, 0.75, 34));
    Game.setBoard(2, new Starfield(85, 1.0, 16));
    Game.setBoard(BOARD, new HomeShip());
    Game.setBoard(4, null);
    Game.paused = false;
    Game.running = true;
    $('home').hidden = false;
    $('hud').hidden = $('title-card').hidden = true;
    document.body.classList.remove('in-game');
    refresh();
    talk(mood);
    Sound.setIntensity(1);
    Sound.music('menu');
    // The very first launch begins with the story
    if(Progress.data.unlocked === 1 && !Progress.data.stars[1]) Scenes.once('prologue', function() { Sound.setIntensity(1); Sound.music('menu'); Ads.banner('home'); });
    else Ads.banner('home');
  };

  function talk(id) {
    var line = Progress.data.unlocked === 1 && !Progress.data.stars[1] ?
      { mood: 'worried', text: "I'm Pip. The fleet is gone, so it's you, me and this ship. Ready?" } : Story.line(id || 'home');
    $('home').querySelector('.face').innerHTML = pip(line.mood);
    $('home').querySelector('.bubble').textContent = line.text;
  }

  // --- During play -----------------------------------------------------------

  this.runStarted = function(run) {
    closeAll();
    this.radio();
    $('home').hidden = true;
    $('hud').hidden = false;
    document.body.classList.add('in-game');
    this.overdriveReady(false);
    shownCharge = -1;
    Ads.banner(null);

    var boss = run.mode === 'campaign' && BOSSES[run.stage], card = $('title-card');
    card.querySelector('strong').textContent = run.mode === 'endless' ? 'Endless flight' : (boss ? boss.name : 'Stage ' + run.stage);
    card.querySelector('span').textContent = run.mode === 'endless' ? 'Best: wave ' + (Progress.data.best.endless || 1) :
      (boss ? 'Beware of the ' + boss.power : SECTORS[sectorOf(run.stage)].name);
    card.hidden = false;
    card.classList.toggle('boss', !!boss);
    clearTimeout(cardTimer);
    cardTimer = setTimeout(function() { card.hidden = true; }, 1700);
    if(run.mode === 'campaign') Story.stageLine(run.stage);
  };

  var shownCharge = -1;
  this.updateCharge = function(run) {
    var charge = Math.round(run.overdrive > 0 ? run.overdrive / run.overdriveTime * 100 : run.charge);
    if(charge === shownCharge) return;
    shownCharge = charge;
    $('overdrive').style.setProperty('--charge', charge + '%');
  };
  this.overdriveReady = function(on) {
    $('overdrive').classList.toggle('ready', on);
    $('overdrive').disabled = !on;
  };
  Game.onSpecial = function() {
    if(!Game.run || Game.paused || !Game.player) return;
    if(!$('overdrive').disabled) Menus.radio(); // the hint is done, show the boss's health again
    Game.player.startOverdrive();
  };

  // A short message at the top of the screen. Without arguments: hide it.
  this.radio = function(who, mood, text, name) {
    var box = $('radio');
    clearTimeout(radioTimer);
    if(!who) { box.className = ''; return; }
    var face = who === 'pip' ? pip(mood) : (who === 'mira' ? MIRA : '<canvas width="104" height="104"></canvas>');
    box.innerHTML = '<span class="face">' + face + '</span><p>' + (name ? '<b>' + escape(name) + '</b> ' : '') + escape(text) + '</p>';
    if(who === 'boss') paint(box.querySelector('canvas'), Game.boss.sprite, false);
    box.className = 'on ' + who;
    radioTimer = setTimeout(function() { box.className = ''; }, 1800 + text.length * 42); // time enough to read it
  };

  function pause() {
    if(!Game.run || Game.paused || Game.run.clearing || Game.player.gone) return;
    Game.paused = true;
    Game.keys = {};
    $('pause-info').textContent = Game.run.mode === 'endless' ? 'Wave ' + Game.run.wave :
      'Stage ' + Game.run.stage + '. Third star: ' + starGoal(Game.run.stage).text.toLowerCase() + '.';
    $('refill-btn').hidden = !Ads.available || Game.run.refilled;
    open('pause');
    Ads.banner('pause');
  }

  // Count down, so that nobody is hit before their finger is back on the screen
  function resume() {
    closeAll();
    Ads.banner(null);
    var n = 3, box = $('count');
    clearInterval(countTimer);
    box.textContent = n;
    box.hidden = false;
    countTimer = setInterval(function() {
      n--;
      box.textContent = n;
      if(n > 0) return;
      clearInterval(countTimer);
      box.hidden = true;
      Game.paused = false;
    }, 450);
  }

  // Coins of a run that the player leaves are kept
  function leaveRun() {
    var run = Game.run;
    if(run && !run.banked) {
      Progress.data.coins += run.coins;
      if(run.mode === 'endless') Progress.record('endless', run.wave);
      Progress.record('score', run.score);
      Progress.record('combo', run.maxCombo);
      Progress.save();
      run.banked = true;
    }
  }

  function play(stage, assist) {
    selectedStage = stage;
    Ads.banner(null);
    Scenes.before(stage, function() { startRun('campaign', stage, assist); });
  }

  // --- After a run -----------------------------------------------------------

  function goal(text, done, i) {
    return '<li class="' + (done ? 'done' : '') + '" style="--i:' + i + '"><i class="star' + (done ? ' on' : '') + '"></i>' + escape(text) + '</li>';
  }
  function pipSays(id) {
    var line = Story.line(id);
    return '<div class="talk"><span class="face">' + pip(line.mood) + '</span><span class="bubble">' + escape(line.text) + '</span></div>';
  }

  this.showResults = function(run, result) {
    run.banked = true;
    Game.paused = true;
    clearedInARow++;
    var last = run.stage === 50, ship = result.ship && SHIPS[result.ship], earned = run.coins + result.starCoins;
    var html = '<h2 id="results-title">' + (result.boss ? BOSSES[run.stage].name + (run.stage > 20 ? ' is free' : ' defeated') : 'Stage ' + run.stage + ' clear') + '</h2>' +
      '<ul class="goals">' + goal('Clear the stage', true, 0) + goal('Take no damage', result.bits & 2, 1) +
      goal(starGoal(run.stage).text, result.bits & 4, 2) + '</ul>' +
      (result.boss ? '<p class="last-words">' + escape(Story.LAST_WORDS[run.stage]) + '</p>' : '') +
      '<p class="tally"><span>' + (result.isRecord ? 'New record: ' : 'Score ') + number(run.score) + '</span>' +
      '<span>' + coin + '+<b id="earned">' + number(earned) + '</b></span></p>';
    if(ship) {
      html += '<div class="unveil"><canvas data-ship="' + result.ship + '" width="160" height="160"></canvas>' +
        '<p><b>New ship: ' + ship.name + '</b><br>' + ship.style + '. ' + ship.text + '</p></div>';
    } else if(clearedInARow % 5 === 0) {
      html += '<div class="talk"><span class="face">' + pip('calm') + '</span><span class="bubble">' + clearedInARow +
        ' stages in a row! Everything is saved, so this is a good moment to stretch.</span></div>';
    } else {
      html += pipSays(run.hits === 0 ? 'perfect' : (result.boss ? 'boss' : 'clear'));
    }
    html += '<button class="big" data-do="' + (last ? 'victory' : 'play-after') + '" autofocus>' + (last ? 'Continue' : 'Next stage') + '</button>';
    if(Ads.available && earned >= 20) html += '<button data-do="double">Watch an ad to double the coins</button>';
    html += '<div class="pair"><button data-do="upgrades">Upgrades' + (Progress.canAfford() ? '<i class="dot"></i>' : '') + '</button>' +
      '<button data-do="replay">Play again</button></div><button class="quiet" data-do="quit">Go home</button>';
    $('results').innerHTML = html;
    $('results').dataset.coins = earned;
    paintAll($('results'));
    refresh();
    open('results');
    Ads.banner('home');
    [1, result.bits & 2, result.bits & 4].forEach(function(on, i) {
      if(on) setTimeout(function() { Sound.play('star', i); }, 450 + i * 320);
    });
    if(ship) setTimeout(function() { Sound.play('treasure'); }, 1500);
  };

  this.showRevive = function() {
    $('revive-btn').textContent = Ads.available ? 'Watch an ad to revive' : 'Revive';
    open('revive');
  };

  this.showDefeat = function(run, isRecord) {
    run.banked = true;
    clearedInARow = 0;
    var losses = Progress.data.losses[run.stage] || 0, endless = run.mode === 'endless', helps = !endless && losses >= (run.stage % 5 ? 3 : 2);
    var close = Game.boss ? Game.boss.health < Game.boss.maxHealth * 0.25 : run.waves > 1 && run.wave === run.waves; // say it only when it is true
    var html = '<h2 id="defeat-title">' + (endless ? 'You reached wave ' + run.wave : (close ? 'So close' : 'Shot down')) + '</h2>';
    if(!endless && run.waves > 1) html += '<p>You reached wave ' + run.wave + ' of ' + run.waves + '.</p>';
    else if(!endless && Game.boss) html += '<p>' + Game.boss.info.name + ' had ' + Math.max(1, Math.ceil(Game.boss.health / Game.boss.maxHealth * 100)) + '% health left.</p>';
    if(endless) html += '<p>' + (isRecord ? 'That is your new record!' : 'Your best is wave ' + Progress.data.best.endless + '.') + '</p>';
    html += '<p class="tally"><span>Score ' + number(run.score) + '</span><span>' + coin + '+<b>' + number(run.coins) + '</b></span></p>' +
      pipSays(endless ? 'endless' : (helps ? 'assist' : 'defeat')) +
      '<button class="big" data-do="replay" autofocus>' + (endless ? 'Fly again' : 'Try again') + '</button>';
    if(helps) html += '<button data-do="assist">Try again with 2 spare lives</button>';
    html += '<div class="pair"><button data-do="upgrades">Upgrades' + (Progress.canAfford() ? '<i class="dot"></i>' : '') + '</button>' +
      '<button data-do="hangar">Change ship</button></div><button class="quiet" data-do="quit">Go home</button>';
    $('defeat').innerHTML = html;
    refresh();
    open('defeat');
    Ads.banner('home');
  };

  // Endless mode: three boosts to choose from after every third wave
  this.choosePerk = function(run) {
    Game.paused = true;
    Game.keys = {};
    var ids = Object.keys(PERKS).filter(function(id) { return id !== 'heal' || run.lives < run.maxLives; });
    ids.sort(function() { return Math.random() - 0.5; });
    $('perk-list').innerHTML = ids.slice(0, 3).map(function(id) {
      return '<button data-do="perk" data-id="' + id + '"><b>' + PERKS[id][0] + '</b><span>' + PERKS[id][1] + '</span></button>';
    }).join('');
    open('perks');
  };

  // --- Sheets ----------------------------------------------------------------

  function buildMap() {
    var d = Progress.data, html = '';
    for(var s = 0; s < 5; s++) {
      var first = s * 10 + 1, known = d.unlocked >= first;
      html += '<section class="sector s' + s + (known ? '' : ' unknown') + '"><h3>' + (known ? SECTORS[s].name : 'Unknown space') + '</h3><div class="stages">';
      for(var n = first; n < first + 10; n++) {
        var open = n <= d.unlocked, boss = n % 5 === 0;
        html += '<button data-do="pick-stage" data-stage="' + n + '" class="' + (boss ? 'boss ' : '') + (n === d.unlocked ? 'now' : '') + '"' +
          (open ? '' : ' disabled') + ' aria-label="Stage ' + n + (boss ? ', boss' : '') + (open ? ', ' + Progress.starsFor(n) + ' of 3 stars' : ', locked') + '">' +
          '<b>' + n + '</b><span>' + (open ? stars(Progress.starsFor(n)) : '') + '</span></button>';
      }
      html += '</div></section>';
    }
    $('map-list').innerHTML = html;
  }

  function pickStage(stage) {
    selectedStage = stage;
    var bits = Progress.data.stars[stage] || 0, boss = BOSSES[stage];
    document.querySelectorAll('#map-list [data-stage]').forEach(function(b) {
      b.setAttribute('aria-pressed', +b.dataset.stage === stage);
    });
    $('map-detail').innerHTML = '<div><h3>' + (boss ? (bits ? boss.name : 'Something big') : 'Stage ' + stage) + '</h3><ul class="goals still">' +
      goal('Clear the stage', bits & 1, 0) + goal('Take no damage', bits & 2, 0) + goal(starGoal(stage).text, bits & 4, 0) +
      '</ul></div><button class="big" data-do="play-picked">Play</button>';
  }

  function buildHangar() {
    var d = Progress.data;
    $('ship-list').innerHTML = SHIPS.map(function(ship, i) {
      var owned = i <= d.ships, current = i === d.ship;
      return '<article class="ship' + (current ? ' current' : '') + (owned ? '' : ' locked') + '">' +
        '<canvas data-ship="' + i + '" width="144" height="144"></canvas><div><h3>' + (owned ? ship.name : 'Unknown ship') + '</h3>' +
        '<p>' + (owned ? '<b>' + ship.style + '.</b> ' + ship.text + ' <b>Overdrive:</b> ' + OVERDRIVES[ship.special].name + '.' : 'Beat the boss of stage ' + i * 5 + ' to find it.') + '</p></div>' +
        (owned ? '<button data-do="fly" data-id="' + i + '"' + (current ? ' disabled' : '') + '>' + (current ? 'Flying' : 'Fly') + '</button>' : '') + '</article>';
    }).join('');
    paintAll($('ship-list'));
  }

  function buildUpgrades() {
    $('upgrade-list').innerHTML = Object.keys(Progress.UPGRADES).map(function(id) {
      var u = Progress.UPGRADES[id], level = Progress.level(id), cost = Progress.upgradeCost(id), pips = '';
      for(var i = 0; i < u.max; i++) pips += '<i' + (i < level ? ' class="on"' : '') + '></i>';
      return '<article class="upgrade"><div><h3>' + u.name + '</h3><p>' + u.text + '</p><span class="pips" role="img" aria-label="Level ' + level + ' of ' + u.max + '">' + pips + '</span></div>' +
        (cost === null ? '<span class="max">Complete</span>' :
          '<button data-do="buy" data-id="' + id + '" class="' + (cost <= Progress.data.coins ? 'can' : 'short') + '" aria-label="Upgrade ' + u.name + ' for ' + cost + ' coins">' + coin + number(cost) + '</button>') + '</article>';
    }).join('');
  }

  function buildMissions() {
    $('mission-list').innerHTML = [0, 1, 2].map(function(slot) {
      var m = Progress.mission(slot);
      return '<article class="mission' + (m.done ? ' done' : '') + '"><div><h3>' + m.text + '</h3><progress max="' + m.goal + '" value="' + m.have + '"></progress>' +
        '<p>' + number(m.have) + ' of ' + number(m.goal) + '</p></div>' +
        (m.done ? '<button class="can" data-do="claim" data-id="' + slot + '">Collect ' + coin + m.coins + '</button>' : '<span class="prize">' + coin + m.coins + '</span>') + '</article>';
    }).join('');
  }

  function buildLogs() {
    Progress.data.stats.logsRead = Story.logsFound();
    Progress.save();
    var card = function(id, label, art) {
      var known = Scenes.known(id);
      return '<button data-do="watch" data-id="' + id + '"' + (known ? ' style="--sky:url(' + Scenes.file(SCENES[id].shots[0].sky) + ');--art:url(' + Scenes.file(art) + ')"' : ' disabled') + '>' +
        '<span>' + (known ? escape(label) : 'Not yet seen') + '</span></button>';
    };
    var chapters = Object.keys(SCENES).filter(function(id) { return !SCENES[id].boss && (SCENES[id].stage !== null || Scenes.known(id)); });
    $('log-list').innerHTML = '<h3>Scenes</h3><div class="album">' + chapters.map(function(id) {
      var shot = SCENES[id].shots.filter(function(s) { return s.art; })[id === 'reunion' ? 1 : 0];
      return card(id, SCENES[id].title, shot.art);
    }).join('') + '</div><h3>Voices of the Hive</h3><div class="album faces">' + Object.keys(BOSSES).map(function(stage) {
      return card('boss' + stage, BOSSES[stage].name, 'face_boss_' + stage / 5);
    }).join('') + '</div><h3>Mira\'s logs</h3><p class="lead">Captain Mira flew this way before you. She left green signals behind. You have found ' + Story.logsFound() + ' of 10.</p>' +
      Story.LOGS.map(function(log, i) {
        return Progress.data.logs[i] ? '<details><summary>' + log.title + '</summary><p>' + log.text + '</p></details>' :
          '<p class="missing">A signal is still blinking in the ' + (Progress.data.unlocked > sectorOf(log.stage) * 10 ? SECTORS[sectorOf(log.stage)].name : 'dark') + '.</p>';
      }).join('');
  }

  function buildSettings() {
    var b = Progress.data.best;
    $('music-volume').value = Sound.volumes.music;
    $('sfx-volume').value = Sound.volumes.sfx;
    $('mute').checked = Sound.muted;
    $('reduce-effects').checked = Effects.reduced;
    $('ad-privacy').hidden = !Ads.privacyOptions;
    $('records').innerHTML = [['Best score', number(b.score)], ['Longest combo', b.combo], ['Endless wave', b.endless], ['Stars', Progress.totalStars() + ' of 150']]
      .map(function(r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  }

  // --- Actions ---------------------------------------------------------------

  var actions = {
    'play-next': function() { play(Progress.data.unlocked); },
    'play-after': function() { play(Math.min(50, Game.run.stage + 1)); },
    'play-picked': function() { play(selectedStage); },
    replay: function() { if(Game.run.mode === 'endless') startRun('endless', 3); else play(Game.run.stage); },
    assist: function() { play(Game.run.stage, true); },
    endless: function() {
      if(Progress.data.unlocked > 5) { startRun('endless', 3); return; }
      Sound.play('deny');
      $('home').querySelector('.face').innerHTML = pip('calm');
      $('home').querySelector('.bubble').textContent = 'Endless flights open after the first boss, on stage 5.';
    },
    talk: function() { talk(); },
    'ad-privacy': function() { Ads.showPrivacyOptions(); },
    close: function(button) { button.closest('dialog').close(); },

    map: function() {
      buildMap();
      pickStage(Progress.data.unlocked);
      open('map');
      $('map-list').querySelector('.now').scrollIntoView({ block: 'center' });
    },
    'pick-stage': function(button) { pickStage(+button.dataset.stage); },
    hangar: function() {
      buildHangar();
      open('hangar');
      $('ship-list').querySelector('.current').scrollIntoView({ block: 'center' });
    },
    fly: function(button) {
      Progress.data.ship = +button.dataset.id;
      Progress.save();
      buildHangar();
      refresh();
      $('ship-list').querySelector('.current').scrollIntoView({ block: 'nearest' });
    },
    upgrades: function() { buildUpgrades(); open('upgrades'); },
    buy: function(button) {
      var id = button.dataset.id;
      if(!Progress.buyUpgrade(id)) { Sound.play('deny'); return; }
      Sound.play('buy');
      buildUpgrades();
      refresh();
      var again = $('upgrade-list').querySelector('[data-id=' + id + ']');
      if(again) { again.focus(); again.closest('.upgrade').classList.add('bought'); }
    },
    missions: function() { buildMissions(); open('missions'); },
    claim: function(button) {
      if(Progress.claimMission(+button.dataset.id)) Sound.play('treasure');
      buildMissions();
      refresh();
    },
    logs: function() { buildLogs(); open('logs'); refresh(); },
    watch: function(button) {
      Scenes.play(button.dataset.id, function() { Sound.setIntensity(1); Sound.music('menu'); });
    },
    'scene-next': function() { Scenes.next(); },
    'scene-skip': function() { Scenes.skip(); },
    settings: function() { buildSettings(); open('settings'); },

    pause: pause,
    resume: resume,
    restart: function() {
      var run = Game.run;
      leaveRun();
      if(run.mode === 'endless') startRun('endless', 3); else play(run.stage, run.assist);
    },
    quit: function() { leaveRun(); Menus.showHome(); },
    refill: function() {
      Ads.rewarded('bonus', function(earned) {
        if(!earned) return;
        Game.run.lives = Game.run.maxLives;
        Game.run.refilled = true;
        $('refill-btn').hidden = true;
      });
    },
    revive: function(button) {
      button.disabled = true;
      Ads.rewarded('revive', function(earned) {
        button.disabled = false;
        if(!earned) return; // the panel stays open, so the player can choose again
        rewardRevive();
        resume();
      });
    },
    'give-up': function() { $('revive').close(); endRun(); },
    double: function(button) {
      button.disabled = true;
      Ads.rewarded('bonus', function(earned) {
        if(!earned) { button.disabled = false; return; }
        var coins = +$('results').dataset.coins;
        Progress.data.coins += coins;
        Progress.save();
        refresh();
        $('earned').textContent = number(coins * 2);
        button.remove();
        Sound.play('treasure');
      });
    },
    perk: function(button) {
      var run = Game.run, id = button.dataset.id;
      if(id === 'heal') run.lives = Math.min(run.maxLives, run.lives + 2);
      else if(id === 'shield') run.shield += 2;
      else run.perks[id] = run.perk(id) + 1;
      Sound.play('powerup');
      resume();
    },
    victory: function() {
      Scenes.play(Story.complete() ? 'reunion' : 'signal', function() {
        $('results').close();
        $('ending').textContent = Story.ending();
        Sound.setIntensity(1);
        Sound.music('menu');
        open('victory');
      });
    }
  };

  function act(name, button) {
    Sound.unlock();
    if(name !== 'buy' && name !== 'claim' && name !== 'scene-next') Sound.play('click');
    actions[name](button);
  }

  document.addEventListener('click', function(e) {
    var button = e.target.closest('[data-do]');
    if(button) act(button.dataset.do, button);
  });
  // Overdrive reacts to the touch, not to its release
  $('overdrive').addEventListener('pointerdown', function() { Game.onSpecial(); });
  $('overdrive').addEventListener('keydown', function(e) { if(e.code === 'Enter') Game.onSpecial(); });

  document.querySelectorAll('dialog').forEach(function(d) {
    d.addEventListener('cancel', function(e) {
      if(e.target !== d || d.classList.contains('sheet')) return;
      e.preventDefault();
      if(BACK[d.id]) act(BACK[d.id]);
    });
    // A closed sheet may have changed what the panel under it shows
    if(d.classList.contains('sheet')) d.addEventListener('close', refresh);
  });

  window.addEventListener('keydown', function(e) {
    var dialogOpen = document.querySelector('dialog[open]');
    // A fire key that is still held must not press the button of a new panel
    if(dialogOpen && e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
    if(e.code === 'Enter' && !dialogOpen && !Game.run && !e.repeat && document.activeElement === document.body) {
      e.preventDefault();
      $('play-now').click();
      return;
    }
    if((e.code === 'Escape' || e.code === 'KeyP') && !dialogOpen && Game.run && !e.repeat) {
      e.preventDefault();
      pause();
    }
  }, true);
  window.addEventListener('pointerdown', function() { Sound.unlock(); }, true);
  window.addEventListener('keydown', function() { Sound.unlock(); }, true);
  document.addEventListener('visibilitychange', function() { if(document.hidden) pause(); });
  var resizeTimer = null;
  window.addEventListener('resize', function() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function() { if(!Game.run && !Scenes.isOpen()) Menus.showHome(); }, 200);
  });

  $('music-volume').addEventListener('input', function() { Sound.setVolume('music', +this.value); });
  $('sfx-volume').addEventListener('input', function() { Sound.setVolume('sfx', +this.value); Sound.play('coin', 2); });
  $('mute').addEventListener('change', function() { Sound.setMuted(this.checked); });
  $('reduce-effects').addEventListener('change', function() {
    Effects.setReduced(this.checked);
    document.body.classList.toggle('reduce-effects', this.checked);
  });

  document.body.classList.toggle('reduce-effects', Effects.reduced);
  document.body.classList.toggle('keyboard', MOVES);
  Ads.start();
  var self = this;
  Game.initialize('game', sprites, function() {
    Effects.prewarm();
    self.showHome();
  });
};
