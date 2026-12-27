/**
 * Characters and story: Pip the co-pilot, the bosses' words and the hidden logs of the lost pilot.
 */
var Story = new function() {
  // What Pip says. mood picks the face: happy, worried, wow or calm.
  var PIP = {
    graze:     ['wow',   ['Whoa, close! Near misses charge Overdrive. Stay brave!']],
    overdrive: ['wow',   ["Overdrive is ready! Tap the button and hold on to something."]],
    danger:    ['worried', ["One life left. Slow down, you've got this.", 'Ouch. Breathe. Watch the gaps, not the shots.',
                            "I'm holding the hull together with tape. Careful!"]],
    combo:     ['wow',   ['Look at you go!', 'Are you even human?', "I'm telling everyone about this."]],
    treasure:  ['happy', ['Treasure ship! Shiny, shiny, shiny!', 'Gold on the radar. Get it!']],
    signal:    ['calm',  ["That green signal... someone left it here. Fly to it?"]],
    // Results
    perfect:   ['wow',   ['Not a scratch! I had nothing to repair.', 'Zero damage. I polished the hull just to feel useful.']],
    clear:     ['happy', ['Nice flying! Stage saved. Good spot for a break, if you need one.', 'We did it! One step closer to home.',
                          'All clear. I saved your progress.', 'That was fun. Well, I had my eyes closed.']],
    boss:      ['wow',   ['We beat THAT? With THIS ship?', 'They will be telling stories about this one.']],
    defeat:    ['calm',  ["We learn something every time. Your coins are safe.", "Shaken, not broken. I kept every coin we found.",
                          'Even Mira lost a few. Want to change something and try again?']],
    assist:    ['happy', ["Tough one! I can bolt on 2 spare lives, if you like. No shame in it."]],
    endless:   ['calm',  ['What a flight. I logged every wave.']],
    // Home screen
    home:      ['happy', ['Ready when you are, pilot.', 'I tidied the cockpit. You are welcome.', 'Take your time. The galaxy will wait.',
                          'Try a new ship today? They all fly differently.', 'Welcome back! Everything is just where you left it.']]
  };

  // The first stage of each sector, and the first stage with something new
  var STAGE_LINES = {
    1:  ['happy',   "Hi, I'm Pip! I fix things. Mostly you. Drag to fly, I'll do the shooting."],
    2:  ['worried', 'The green ones dive at you. Step aside at the last moment.'],
    4:  ['calm',    'Golden glow means an elite. Tough, but it always drops something good.'],
    6:  ['calm',    'Past the Overlord! Nobody has flown this far since Captain Mira.'],
    8:  ['worried', 'Rocks ahead. They do not dodge, so we have to.'],
    11: ['wow',     'The Asteroid Belt. Mira called it "the galaxy\'s junk drawer".'],
    16: ['worried', 'New signal: they spin and shoot in circles. Look for the gaps.'],
    21: ['wow',     "The Nebula Core. It's beautiful. Why does everything here want to eat us?"],
    22: ['worried', 'Spider ships drop mines. Pop them before they pop you.'],
    27: ['worried', 'Snipers! When you see the thin line, move.'],
    31: ['calm',    "Dark Matter. My sensors are guessing. I'll guess loudly."],
    41: ['calm',    'The Singularity. Whatever happens, I am glad it is you flying.'],
    49: ['worried', 'The Hive Mind is next. Mira was here. I can feel it.']
  };

  var BOSS_LINES = {
    5:  'My shield has never been broken. Little ship, go home.',
    10: 'You smell like smoke already.',
    15: 'Every pilot is a harvest. Hold still.',
    20: 'Come closer. Everything does, in the end.',
    25: 'There is no ahead of you. There is no behind.',
    30: 'The tide does not argue with a pebble.',
    35: 'So few visitors. So many threads.',
    40: 'I burned a moon this morning. I am still hungry.',
    45: 'Kneel, and I will make it quick, as light is quick.',
    50: 'We were many. We are one. You flew with one, too. She is quiet now.'
  };

  this.LOGS = [
    { stage: 3,  title: 'Leaving port',     text: "Captain Mira Sol, first log. They gave me a ship, a map with no edges and a repair droid that won't stop talking. I named it Pip. We're going to find out where the invaders come from." },
    { stage: 8,  title: 'Rocks',            text: "Pip counts asteroids to calm down. We're at four thousand. I told it that being scared just means you're paying attention." },
    { stage: 13, title: 'The pattern',      text: "They don't fight like an army. They take turns. One moves, the others watch. As if each of them is waiting for permission." },
    { stage: 18, title: 'Close calls',      text: "Engineers say never to fly near their fire. They're wrong. Our engine drinks the energy. The closer I get, the stronger we are. I call it Overdrive. Pip calls it 'please stop'." },
    { stage: 23, title: 'A quiet one',      text: 'Found one of their small ships drifting, cut off from the rest. It did not attack. It followed us for an hour like a lost dog. Alone, they are not cruel at all.' },
    { stage: 28, title: 'One voice',        text: 'It is a signal. One mind, speaking through all of them. The bosses only repeat it louder. Break the voice and the rest go free.' },
    { stage: 33, title: 'For Pip',          text: "I'm sending Pip back with the maps. It will say I forgot it. I didn't. Someone has to teach the next pilot how to fly close." },
    { stage: 38, title: 'Alone',            text: 'It is loud without Pip, which makes no sense. I talk to the empty seat. Yesterday I counted asteroids.' },
    { stage: 43, title: 'The door',         text: 'I can see it. The Hive Mind is not a ship. It is a crowd, holding on to each other so hard that they forgot how to let go.' },
    { stage: 48, title: 'To whoever comes', text: "I shut down half of it. That's as far as one ship gets. If you are hearing this, Pip found you. Good. Fly close, and don't do it alone. Finish it for both of us." }
  ];

  // The index of a log that is hidden in this stage and still missing, or null
  this.logAt = function(stage) {
    for(var i = 0; i < this.LOGS.length; i++) {
      if(this.LOGS[i].stage === stage && !Progress.data.logs[i]) return i;
    }
    return null;
  };
  this.found = function(index) {
    Progress.data.logs[index] = true;
    Progress.save();
    Menus.radio('mira', 'calm', 'Log found: "' + this.LOGS[index].title + '". Read it in the Logs.');
  };
  this.logsFound = function() { return Object.keys(Progress.data.logs).length; };

  var lastSaid = {}, lastTime = -99;
  function line(id) {
    var list = PIP[id][1], i = Math.floor(Math.random() * list.length);
    if(list.length > 1 && i === lastSaid[id]) i = (i + 1) % list.length; // no line twice in a row
    lastSaid[id] = i;
    return { mood: PIP[id][0], text: list[i] };
  }
  this.line = line;

  // During play Pip speaks rarely, so that it stays welcome. important lines always play.
  this.say = function(id, important) {
    var now = performance.now() / 1000;
    if(!important && now - lastTime < 14) return;
    lastTime = now;
    var l = line(id);
    Menus.radio('pip', l.mood, l.text);
  };
  this.stageLine = function(stage) {
    var l = STAGE_LINES[stage];
    // Each stage line is told once; a retry goes straight to the action
    if(!l || !Progress.firstTime('stage' + stage)) return;
    lastTime = performance.now() / 1000;
    var keys = stage === 1 && matchMedia('(pointer: fine)').matches;
    Menus.radio('pip', l[0], keys ? l[1].replace(/Drag.*/, 'Arrow keys to fly, Space to shoot. Or just drag.') : l[1]);
  };
  this.bossLine = function(stage) {
    lastTime = performance.now() / 1000;
    Menus.radio('boss', 'calm', BOSS_LINES[stage], BOSSES[stage].name);
  };
  this.ending = function() {
    return this.logsFound() === this.LOGS.length ?
      "The voice falls silent. One by one, the ships turn their lights back on and drift apart, free. In the quiet, Pip picks up a weak green signal. 'Took you long enough,' says Captain Mira Sol." :
      "The voice falls silent and the ships drift apart, free. Far away, a weak green signal is still blinking. Pip will not stop looking at it. Find all of Mira's logs to follow it.";
  };
};
