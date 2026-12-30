/**
 * The story scenes: the script, and the player that shows it.
 *
 * A scene is a list of shots: { sky, art, who, text, y }.
 *   sky   the picture behind, art the 3D actors in front (both in images/scenes/)
 *   who   narrator, pip, voice, mira or boss
 *   y     how far down the actors stand, in percent. dim makes the sky dark.
 * A shot without sky or art keeps the picture of the shot before it.
 * Every scene plays by itself once. After that it waits in the Story menu.
 */
var SCENES = {
  prologue: { title: 'Please do not touch', stage: 0, music: 'sector3', shots: [
    { sky: 'earth', art: 'fleet', y: 6, who: 'narrator', text: 'At 2:14 in the morning, every warship above Earth went dark.' },
    { art: 'swarm', y: 0, who: 'narrator', text: 'Then the lights came back on. All of them red.' },
    { who: 'voice', text: 'Do not be afraid. You will only stop being alone.' },
    { sky: 'hangar', art: null, who: 'narrator', text: 'The voice took every ship that could hear it. One ship was too old to listen.' },
    { art: 'pip', dim: true, y: 16, who: 'pip', text: "Hi. I'm Pip. I repair things. The sign says do not touch." },
    { who: 'pip', text: 'I touched it. It works.' },
    { who: 'pip', text: 'My last pilot flew out to stop that voice. She never came back. I would like to ask her why.' },
    { sky: 'earth', art: 'launch', y: 10, dim: false, who: 'pip', text: 'You have hands. I have a ship. Shall we?' }
  ] },

  junk: { title: 'The junk drawer', stage: 11, music: 'sector2', shots: [
    { sky: 'sector2', art: 'wrecks', y: 8, who: 'narrator', text: "The Asteroid Belt. Captain Mira called it the galaxy's junk drawer." },
    { who: 'pip', text: 'These ships are ours. Engines cold. Hatches open. Nobody inside.' },
    { who: 'pip', text: 'Where did all the crews go?' },
    { who: 'voice', text: 'Nobody is missing, little machine. Everybody is here.' },
    { who: 'pip', text: "I don't like that it knows I'm little." }
  ] },

  beautiful: { title: 'Some things are rude to fly past', stage: 21, music: 'sector3', shots: [
    { sky: 'sector3', art: 'launch', y: 12, who: 'pip', text: 'Oh. Look at that. New stars, still warm.' },
    { who: 'pip', text: 'Mira always switched the engines off here. She said some things are rude to fly past.' },
    { who: 'narrator', text: 'For eleven seconds, nobody shoots at anybody.' },
    { who: 'voice', text: 'We remember beauty. We kept it. Come and see it with ten thousand eyes.' },
    { who: 'pip', text: 'Engines on. Now, please.' }
  ] },

  button: { title: 'Button', stage: 26, music: 'menu', shots: [
    { sky: 'sector3', art: 'button', y: 14, who: 'narrator', text: 'When The Void broke, one small ship did not fly away.' },
    { who: 'pip', text: "It's following us. Its eye was red a minute ago. Now it's green." },
    { who: 'pip', text: 'Hello? Are you going to shoot us?' },
    { who: 'narrator', text: 'The small ship blinks. Twice.' },
    { who: 'pip', text: 'It was never an enemy. It was a prisoner. Pilot, they all are.' },
    { who: 'pip', text: "When we break the red light, they wake up. We're not destroying them. We're letting them go." },
    { who: 'pip', text: "I'm calling it Button. Button flies with us now." }
  ] },

  seat: { title: 'The empty seat', stage: 31, music: 'sector4', shots: [
    { sky: 'sector4', art: 'seat', y: 0, who: 'narrator', text: 'Dark Matter. No stars and no maps. Only the voice, very close.' },
    { who: 'voice', text: 'She left you, little droid. She packed you in a box and sent you away.' },
    { who: 'voice', text: 'We never leave. Nobody here is ever alone.' },
    { who: 'pip', text: 'I kept her seat warm the whole way home. Which is silly. Nobody was coming back to it.' },
    { who: 'pip', text: "She forgot me. That's all. People forget things." },
    { who: 'pip', text: 'Keep flying. Please.' }
  ] },

  door: { title: 'The door', stage: 41, music: 'sector5', shots: [
    { sky: 'sector5', art: 'door', y: 0, dim: true, who: 'pip', text: "That's not a ship. That's everybody." },
    { who: 'narrator', text: 'Ten thousand ships, holding on to each other around one red eye.' },
    { who: 'pip', text: "There, near the middle. Green paint. That's her ship. That's Mira." },
    { who: 'voice', text: 'She came to the door, too. We let her in.' },
    { who: 'pip', text: "I counted asteroids all the way here. Four thousand and eleven. I'm not scared. I'm paying attention." }
  ] },

  // The end of the voice. What follows depends on the logs.
  reunion: { title: 'Took you long enough', stage: null, music: 'menu', shots: [
    { sky: 'sector5', art: 'free', y: 2, dim: true, who: 'narrator', text: 'The voice stops in the middle of a word.' },
    { who: 'narrator', text: 'One by one, ten thousand red lights turn green.' },
    { who: 'pip', text: "They're awake. Pilot, they're all awake!" },
    { art: 'mira', y: 10, who: 'narrator', text: 'Then one more light. Weak, green and very stubborn.' },
    { who: 'mira', text: 'Took you long enough.' },
    { who: 'pip', text: 'You forgot me.' },
    { who: 'mira', text: 'Never. Somebody had to teach the next one to fly close. Look at them, Pip. You did.' },
    { who: 'pip', text: 'I counted asteroids.' },
    { who: 'mira', text: 'So did I.' },
    { sky: 'dawn', art: 'home', y: 2, dim: false, who: 'narrator', text: 'They went home together: ten thousand ships, two pilots, one droid and Button.' },
    { who: 'pip', text: 'The museum wants its ship back. I told them the sign fell off.' }
  ] },
  signal: { title: 'Still blinking', stage: null, music: 'menu', shots: [
    { sky: 'sector5', art: 'free', y: 2, dim: true, who: 'narrator', text: 'The voice stops in the middle of a word.' },
    { who: 'narrator', text: 'One by one, ten thousand red lights turn green.' },
    { who: 'pip', text: "They're awake. Pilot, they're all awake!" },
    { sky: 'dawn', art: 'launch', y: 8, dim: false, who: 'narrator', text: 'Above Earth, the lights of the fleet come back on. Somebody rings every bell in the city.' },
    { sky: 'sector5', art: 'signal', y: 10, dim: true, who: 'pip', text: 'Pilot? There is a signal out here. Weak. Green. I know that signal.' },
    { who: 'pip', text: "It's in pieces. She left her logs along the way. If we find all ten, we can follow it." },
    { who: 'narrator', text: 'Far away, a small green light keeps blinking. It has had practice at waiting.' }
  ] }
};

// The first meeting with each boss: its words and Pip's answer
(function() {
  var ANSWERS = {
    5:  "Home is behind us. It's this gate that is in the way.",
    10: "That's the toaster. I'm fixing it.",
    15: 'We will not be holding still.',
    20: "It's pulling the screws out of my shelf. Stay near the edges!",
    25: "There's still a left and a right. Use those.",
    30: 'Every wave has a gap. Mira taught me that.',
    35: "Don't stop near the webs. Don't stop anywhere, really.",
    40: 'Poor moon. Watch the red lanes. That is where it rains.',
    45: "I can't kneel. I don't have knees. Fly!",
    50: 'Mira? If you can hear me, I came back. Pilot, one last time: fly close.'
  };
  for(var stage in ANSWERS) {
    SCENES['boss' + stage] = { title: BOSSES[stage].name, boss: +stage, stage: +stage, music: 'boss', shots: [
      { sky: 'sector' + (sectorOf(+stage) + 1), art: 'face_boss_' + stage / 5, y: 8, dim: true, who: 'boss', text: Story.BOSS_LINES[stage] },
      { who: 'pip', text: ANSWERS[stage] }
    ] };
  }
})();

var Scenes = new function() {
  var $ = function(id) { return document.getElementById(id); };
  var dialog = $('scene'), scene = null, index = 0, look = {}, then = null, typing = null, wasRunning = false;
  var NAMES = { narrator: '', pip: 'Pip', voice: 'The Voice', mira: 'Captain Mira' };
  var PITCH = { pip: 1.7, mira: 1.1, voice: 0.45, boss: 0.5 };

  var file = function(name) { return 'images/scenes/' + name + '.webp'; };
  this.file = file;
  this.isOpen = function() { return !!scene; };

  function picture(name, className) {
    var img = new Image();
    img.className = className;
    img.alt = '';
    img.src = file(name);
    return img;
  }

  // Keeps the picture while only the speaker changes; otherwise fades to the new one
  function showPicture(shot) {
    var next = {};
    ['sky', 'art', 'y', 'dim'].forEach(function(k) { next[k] = shot[k] === undefined ? look[k] : shot[k]; });
    if(look.box && next.sky === look.sky && next.art === look.art && next.dim === look.dim) return;
    var box = document.createElement('div'), old = look.box;
    box.className = 'shot' + (next.dim ? ' dim' : '');
    box.appendChild(picture(next.sky, 'sky'));
    if(next.art) {
      var art = picture(next.art, 'art');
      art.style.top = next.y + '%';
      box.appendChild(art);
    }
    $('scene-view').appendChild(box);
    if(old) setTimeout(function() { old.remove(); }, 700);
    next.box = box;
    look = next;
  }

  function finishTyping() {
    clearInterval(typing);
    typing = null;
    $('scene-text').textContent = scene.shots[index].text;
    dialog.classList.add('told');
  }

  function show() {
    var shot = scene.shots[index], box = $('scene-text'), at = 0;
    showPicture(shot);
    $('scene-caption').className = shot.who;
    $('scene-name').textContent = shot.who === 'boss' ? BOSSES[scene.boss].name : NAMES[shot.who];
    $('scene-live').textContent = ($('scene-name').textContent ? $('scene-name').textContent + ': ' : '') + shot.text; // the whole line for screen readers
    clearInterval(typing);
    if(Effects.reduced) { finishTyping(); return; }
    dialog.classList.remove('told');
    // The rest of the line is there but invisible, so that no word jumps to the next row
    var rest = document.createElement('span');
    rest.className = 'rest';
    typing = setInterval(function() {
      at++;
      box.textContent = shot.text.slice(0, at);
      rest.textContent = shot.text.slice(at);
      box.appendChild(rest);
      if(PITCH[shot.who] && at % 3 === 1) Sound.play('talk', PITCH[shot.who]);
      if(at >= shot.text.length) finishTyping();
    }, shot.who === 'voice' || shot.who === 'boss' ? 34 : 22);
    box.textContent = '';
  }

  function end() {
    if(!scene) return;
    var after = then;
    clearInterval(typing);
    scene = then = typing = null;
    look = {};
    if(dialog.open) dialog.close();
    $('scene-view').textContent = '';
    Game.running = wasRunning;
    if(after) after();
  }

  this.play = function(id, after) {
    scene = SCENES[id];
    then = after;
    index = 0;
    look = {};
    Progress.firstTime('scene_' + id);
    $('scene-view').textContent = '';
    dialog.classList.toggle('reveal', !!scene.boss);
    $('scene-title').innerHTML = '';
    if(scene.boss) {
      var name = document.createElement('strong'), power = document.createElement('span');
      name.textContent = scene.title;
      power.textContent = BOSSES[scene.boss].power;
      $('scene-title').append(name, power);
    }
    // Load the later pictures while the first line is read
    scene.shots.forEach(function(s) { [s.sky, s.art].forEach(function(n) { if(n) new Image().src = file(n); }); });
    wasRunning = Game.running;
    Game.running = false; // nothing moves behind the scene
    Sound.setIntensity(scene.boss ? 1 : 0);
    Sound.music(scene.music);
    Menus.openDialog('scene');
    show();
  };
  // Only the first time. after always runs.
  this.once = function(id, after) {
    if(!SCENES[id] || Progress.data.hints['scene_' + id]) after(); else this.play(id, after);
  };
  // The scene that belongs before a stage
  this.before = function(stage, after) {
    for(var id in SCENES) if(SCENES[id].stage === stage && stage) { this.once(id, after); return; }
    after();
  };
  // Can it be watched again from the Story menu?
  this.known = function(id) {
    var s = SCENES[id];
    return s.stage === 0 || !!Progress.data.hints['scene_' + id] || (s.stage !== null && Progress.data.unlocked > s.stage);
  };

  this.next = function() {
    if(!scene) return;
    if(typing) { finishTyping(); return; } // the first tap shows the whole line
    if(++index < scene.shots.length) show(); else end();
  };
  this.skip = end;
  dialog.addEventListener('close', function() { if(!dialog.open) end(); });
};
