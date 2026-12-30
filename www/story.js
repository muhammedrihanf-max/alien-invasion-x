/**
 * Characters and story: Pip the co-pilot, the bosses' words and the hidden logs of the lost pilot.
 */
var Story = new function() {
  // From stage 26 on the player knows that the ships are prisoners. Beating them sets them free.
  this.freed = function() { return Progress.data.unlocked > 25; };

  // What Pip says. mood picks the face: happy, worried, wow or calm.
  var PIP = {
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

  // Shown once on the stage card, before the first enemy arrives. Nothing may cover the fight itself.
  var TIPS = {
    1:  'Drag to fly. Your ship shoots by itself.',
    2:  'Green ones dive at you. Step aside at the last moment.',
    4:  'A golden glow means tough, with a good prize inside.',
    8:  'Rocks do not dodge, so you have to.',
    11: 'New ones fire three shots along one line. Step aside once.',
    16: 'New ones spin and shoot in circles. Look for the gaps.',
    22: 'Spider ships drop mines. Pop them first.',
    27: 'Snipers! When you see the thin line, move.',
    31: 'A shield ship hides the others. Hit it when it opens.',
    36: 'A flying hangar! Shoot its yellow doors.',
    41: 'Echo flies and shoots like you. Free the pilot.'
  };

  // What a boss says at the first meeting (see scenes.js)
  this.BOSS_LINES = {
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

  // A few words on the stage card before the fight
  var BARKS = {
    5: 'The gate stays shut.', 10: 'Come and get warm.', 15: 'Row by row by row.', 20: 'Fall.', 25: 'Where would you go?',
    30: 'Here comes the tide.', 35: 'Do stay a while.', 40: 'Let it rain.', 45: 'Kneel.', 50: 'Join us.'
  };

  // Once the red light breaks, each boss is somebody again. Shown on the results screen.
  this.LAST_WORDS = {
    5:  'The gate was only ever a gate. Go through.',
    10: 'So much fire. I only wanted to be warm.',
    15: 'I counted every pilot I took. Give them their names back.',
    20: 'You let go. I did not know that was allowed.',
    25: 'It is quiet. Is this what one voice sounds like?',
    30: 'I had a sea once. Thank you. I remember the sea.',
    35: 'I was not holding you here, little one. I was holding on.',
    40: 'It is going out. Good. I was so tired of burning.',
    45: 'A king of nobody. Go. She is waiting behind the last door.',
    50: 'Who am I? Which one of us was I?'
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
  };
  this.logsFound = function() { return Object.keys(Progress.data.logs).length; };

  var lastSaid = {};
  function line(id) {
    var list = PIP[id][1], i = Math.floor(Math.random() * list.length);
    if(list.length > 1 && i === lastSaid[id]) i = (i + 1) % list.length; // no line twice in a row
    lastSaid[id] = i;
    return { mood: PIP[id][0], text: list[i] };
  }
  this.line = line;

  // The extra line on the stage card: a boss's words, or a tip the first time. A retry has no tip.
  this.cardLine = function(stage) {
    if(BARKS[stage]) return '\u201c' + BARKS[stage] + '\u201d';
    if(!TIPS[stage] || !Progress.firstTime('stage' + stage)) return '';
    return stage === 1 && matchMedia('(pointer: fine)').matches ? 'Arrow keys to fly, Space to shoot. Or just drag.' : TIPS[stage];
  };
  this.complete = function() { return this.logsFound() === this.LOGS.length; };
  this.ending = function() {
    return this.complete() ? 'You broke the voice, found all ten logs and brought Captain Mira home.' :
      'You broke the voice, and every ship is free. Mira is still out there. You have ' + this.logsFound() +
      ' of her 10 logs. Find the rest, then come back to the Hive Mind and follow her signal.';
  };
};
