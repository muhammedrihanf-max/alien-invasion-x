/**
 * Saved progress: coins, stars, unlocked stages, ships, upgrades and missions.
 *
 * One versioned JSON save in localStorage, with the previous good save kept as a backup.
 */
var Progress = new function() {
  var KEY = 'alien_save', BACKUP = 'alien_save_backup', VERSION = 1;
  var readOnly = false; // true when the save comes from a newer version of the game

  this.UPGRADES = {
    damage:    { name: 'Cannons',   max: 10, cost: 90,  growth: 1.36, text: '+12% damage per shot' },
    rate:      { name: 'Reactor',   max: 8,  cost: 110, growth: 1.42, text: '+6% fire rate' },
    hull:      { name: 'Hull',      max: 3,  cost: 260, growth: 2.2,  text: '+1 life each stage' },
    shield:    { name: 'Shield',    max: 3,  cost: 220, growth: 2.1,  text: 'Start with +1 shield charge' },
    magnet:    { name: 'Magnet',    max: 5,  cost: 70,  growth: 1.6,  text: 'Pull coins from further away' },
    overdrive: { name: 'Overdrive', max: 5,  cost: 140, growth: 1.6,  text: 'Charges faster, lasts longer' }
  };

  // Missions repeat with a higher goal each time they are finished
  this.MISSIONS = {
    kills:    { text: 'Destroy {n} enemies',               goals: [60, 150, 300, 600, 1000],  coins: 80 },
    graze:    { text: 'Fly close to {n} enemy shots',      goals: [25, 80, 200, 400, 800],    coins: 90 },
    overdrive:{ text: 'Use Overdrive {n} times',           goals: [3, 8, 20, 40, 80],         coins: 90 },
    treasure: { text: 'Destroy {n} treasure ships',        goals: [1, 3, 6, 12, 25],          coins: 110 },
    powerups: { text: 'Collect {n} power-ups',             goals: [8, 25, 60, 120, 250],      coins: 80 },
    stars:    { text: 'Earn {n} new stars',                goals: [4, 10, 20, 30, 40],        coins: 120 },
    bosses:   { text: 'Defeat {n} bosses',                 goals: [1, 3, 6, 12, 20],          coins: 150 },
    perfect:  { text: 'Clear {n} stages without a hit',    goals: [1, 3, 8, 15, 30],          coins: 130 }
  };

  var ONE = { bosses: 'boss', ships: 'ship', stages: 'stage' };

  function defaults() {
    return {
      version: VERSION, coins: 0, unlocked: 1, stars: {}, ship: 0, ships: 0, upgrades: {},
      best: { score: 0, combo: 0, endless: 0 }, stats: {}, hints: {}, logs: {}, losses: {},
      missions: ['kills', 'graze', 'stars'].map(function(id) { return { id: id, have: 0, level: 0 }; }),
      missionLevels: {}
    };
  }

  // Players of the older version keep their fighter tier and record, and get the stages that tier needed
  function fromLegacy() {
    var data = defaults();
    var tier = parseInt(localStorage.getItem('alien_fighter_tier'), 10) || 0;
    data.ships = data.ship = Math.max(0, Math.min(10, tier));
    data.unlocked = Math.min(50, data.ships * 5 + 1);
    data.best.score = parseInt(localStorage.getItem('alien_high_score'), 10) || 0;
    data.coins = data.ships * 150;
    return data;
  }

  // Repair anything missing or out of range, so that a damaged save cannot break the game
  function validate(data) {
    var clean = defaults(), id;
    function num(v, min, max, fallback) {
      return typeof v === 'number' && isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : fallback;
    }
    clean.coins = num(data.coins, 0, 9999999, 0);
    clean.unlocked = num(data.unlocked, 1, 50, 1);
    clean.ships = num(data.ships, 0, 10, 0);
    clean.ship = num(data.ship, 0, clean.ships, 0);
    for(var s = 1; s <= 50; s++) {
      var bits = num((data.stars || {})[s], 0, 7, 0); // one bit per star
      if(bits) clean.stars[s] = bits;
    }
    for(id in this.UPGRADES) clean.upgrades[id] = num((data.upgrades || {})[id], 0, this.UPGRADES[id].max, 0);
    for(id in clean.best) clean.best[id] = num((data.best || {})[id], 0, 999999999, 0);
    for(id in this.MISSIONS) {
      clean.stats[id] = num((data.stats || {})[id], 0, 999999999, 0);
      clean.missionLevels[id] = num((data.missionLevels || {})[id], 0, 99, 0);
    }
    for(id in data.hints || {}) clean.hints[id] = true;
    for(id in data.logs || {}) if(id >= 0 && id < 10) clean.logs[id] = true;
    for(id in data.losses || {}) if(id >= 1 && id <= 50) clean.losses[id] = num(data.losses[id], 0, 99, 0);
    var known = this.MISSIONS, used = {};
    var missions = (Array.isArray(data.missions) ? data.missions : []).filter(function(m) {
      if(!m || !known[m.id] || used[m.id]) return false;
      return used[m.id] = true;
    }).map(function(m) { return { id: m.id, have: num(m.have, 0, 99999, 0), level: num(m.level, 0, 99, 0) }; });
    if(missions.length === 3) clean.missions = missions;
    return clean;
  }

  function read(key) {
    try {
      var data = JSON.parse(localStorage.getItem(key));
      return data && typeof data.version === 'number' ? data : null;
    } catch(e) { return null; }
  }

  this.load = function() {
    var data = read(KEY) || read(BACKUP);
    if(data && data.version > VERSION) {
      readOnly = true; // do not overwrite progress that this version cannot understand
      data = null;
    }
    this.data = validate.call(this, data || fromLegacy());
  };

  this.save = function() {
    if(readOnly) return;
    try {
      if(read(KEY)) localStorage.setItem(BACKUP, localStorage.getItem(KEY));
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch(e) { console.warn('Progress could not be saved:', e); }
  };

  this.level = function(id) { return this.data.upgrades[id] || 0; };

  this.upgradeCost = function(id) {
    var u = this.UPGRADES[id], level = this.level(id);
    return level >= u.max ? null : Math.round(u.cost * Math.pow(u.growth, level) / 10) * 10;
  };

  this.buyUpgrade = function(id) {
    var cost = this.upgradeCost(id);
    if(cost === null || cost > this.data.coins) return false;
    this.data.coins -= cost;
    this.data.upgrades[id] = this.level(id) + 1;
    this.save();
    return true;
  };

  this.canAfford = function() {
    for(var id in this.UPGRADES) {
      var cost = this.upgradeCost(id);
      if(cost !== null && cost <= this.data.coins) return true;
    }
    return false;
  };

  function countBits(n) { return (n & 1) + (n >> 1 & 1) + (n >> 2 & 1); }
  this.starsFor = function(stage) { return countBits(this.data.stars[stage] || 0); };
  this.totalStars = function() {
    var total = 0;
    for(var s in this.data.stars) total += countBits(this.data.stars[s]);
    return total;
  };

  // Store a cleared stage. Returns what is new, for the results screen.
  this.clearStage = function(stage, bits, coins) {
    var d = this.data, before = d.stars[stage] || 0, fresh = countBits(bits & ~before);
    d.stars[stage] = before | bits;
    var result = { newStars: fresh, starCoins: fresh * (15 + stage * 2), ship: null };
    d.coins += coins + result.starCoins;
    d.unlocked = Math.max(d.unlocked, Math.min(50, stage + 1));
    if(stage % 5 === 0 && d.ships < stage / 5) {
      d.ships = stage / 5;
      d.ship = d.ships; // fly the new ship straight away
      result.ship = d.ships;
    }
    if(fresh) this.count('stars', fresh);
    this.save();
    return result;
  };

  this.record = function(name, value) {
    if(value <= this.data.best[name]) return false;
    this.data.best[name] = Math.floor(value);
    return true;
  };

  this.count = function(id, amount) {
    this.data.stats[id] = (this.data.stats[id] || 0) + (amount || 1);
    this.data.missions.forEach(function(m) { if(m.id === id) m.have += amount || 1; });
  };

  this.mission = function(slot) {
    var m = this.data.missions[slot], def = this.MISSIONS[m.id];
    var goal = def.goals[Math.min(m.level, def.goals.length - 1)];
    return {
      text: (goal === 1 ? def.text.replace(/bosses|ships|stages/, function(w) { return ONE[w]; }) : def.text).replace('{n}', goal),
      have: Math.min(m.have, goal), goal: goal, done: m.have >= goal,
      coins: def.coins * (Math.min(m.level, def.goals.length - 1) + 1)
    };
  };

  this.missionsDone = function() {
    var self = this;
    return this.data.missions.filter(function(m, i) { return self.mission(i).done; }).length;
  };

  // Pay out a finished mission and put a different one in its place
  this.claimMission = function(slot) {
    var info = this.mission(slot), d = this.data;
    if(!info.done) return 0;
    d.coins += info.coins;
    d.missionLevels[d.missions[slot].id] = d.missions[slot].level + 1;
    var active = d.missions.map(function(m) { return m.id; });
    var free = Object.keys(this.MISSIONS).filter(function(id) { return active.indexOf(id) === -1; });
    free.sort(function(a, b) { return (d.missionLevels[a] || 0) - (d.missionLevels[b] || 0); });
    d.missions[slot] = { id: free[0], have: 0, level: d.missionLevels[free[0]] || 0 };
    this.save();
    return info.coins;
  };

  // True the first time only
  this.firstTime = function(hint) {
    if(this.data.hints[hint]) return false;
    this.data.hints[hint] = true;
    this.save();
    return true;
  };

  this.load();
};
