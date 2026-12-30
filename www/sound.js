/**
 * All game audio, made with the Web Audio API: there are no sound files.
 *
 * Mix: sounds -> sfx bus -\
 *      notes  -> music bus -> duck bus -> master -> limiter -> speakers
 * The music has layers. setIntensity() adds drums and melody as the action grows.
 */
var Sound = new function() {
  var ctx = null, master, sfxBus, musicBus, duckBus, noise;
  var track = null, step = 0, nextNote = 0, timer = null, intensity = 1, lastPlayed = {};

  function setting(key, fallback) {
    var v = parseFloat(localStorage.getItem(key));
    return isNaN(v) ? fallback : Math.max(0, Math.min(1, v));
  }

  this.volumes = { music: setting('alien_music', 0.6), sfx: setting('alien_sfx', 0.7) };
  this.muted = localStorage.getItem('alien_muted') === 'true';

  // Squared, so that the slider sounds even over its whole length
  function applyVolumes() {
    if(!ctx) return;
    var now = ctx.currentTime;
    master.gain.setTargetAtTime(Sound.muted ? 0 : 0.8, now, 0.02);
    musicBus.gain.setTargetAtTime(Sound.volumes.music * Sound.volumes.music, now, 0.02);
    sfxBus.gain.setTargetAtTime(Sound.volumes.sfx * Sound.volumes.sfx, now, 0.02);
  }

  this.setVolume = function(bus, value) {
    this.volumes[bus] = Math.max(0, Math.min(1, value));
    localStorage.setItem('alien_' + bus, this.volumes[bus]);
    applyVolumes();
  };

  this.setMuted = function(on) {
    this.muted = on;
    localStorage.setItem('alien_muted', on);
    applyVolumes();
  };

  // Browsers allow sound only after a tap or key press
  this.unlock = function() {
    if(!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if(!AudioCtx) return;
      ctx = new AudioCtx();
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      master = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus = ctx.createGain();
      duckBus = ctx.createGain();
      master.gain.value = sfxBus.gain.value = musicBus.gain.value = 0;
      sfxBus.connect(master);
      musicBus.connect(duckBus);
      duckBus.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);
      this.output = limiter;

      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var data = noise.getChannelData(0);
      for(var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      applyVolumes();
    }
    if(ctx.state === 'suspended' && !document.hidden) ctx.resume();
    if(track && !timer) startClock();
  };
  this.context = function() { return ctx; };

  document.addEventListener('visibilitychange', function() {
    if(!ctx) return;
    if(document.hidden) ctx.suspend(); else ctx.resume();
  });

  // --- Building blocks -------------------------------------------------------

  // One note that slides from one pitch to another and fades out
  function tone(bus, type, from, to, time, length, volume, filterHz) {
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    if(to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + length);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    if(filterHz) {
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterHz;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + length + 0.02);
  }

  function hiss(bus, filterType, from, to, time, length, volume) {
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noise;
    filter.type = filterType;
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), time + length);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time, Math.random() * 0.5);
    src.stop(time + length + 0.02);
  }

  function duck(time, amount, length) {
    duckBus.gain.cancelScheduledValues(time);
    duckBus.gain.setTargetAtTime(amount, time, 0.02);
    duckBus.gain.setTargetAtTime(1, time + length, 0.25);
  }

  // --- Sound effects ---------------------------------------------------------

  // gap: shortest time between two plays, so that a crowd of the same sound does not turn to noise
  var SFX = {
    fire:       { gap: 0.09, play: function(t, p) { tone(sfxBus, 'square', 760 * p, 180, t, 0.07, 0.045, 2600); } },
    alien_fire: { gap: 0.07, play: function(t, p) { tone(sfxBus, 'triangle', 420 * p, 130, t, 0.16, 0.13); } },
    charge:     { gap: 0.15, play: function(t, p) { tone(sfxBus, 'sine', 300 * p, 700, t, 0.25, 0.05); } },
    tick:       { gap: 0.05, play: function(t, p) { hiss(sfxBus, 'highpass', 3500 * p, 2500, t, 0.03, 0.06); } },
    explosion:  { gap: 0.05, play: function(t, p) {
      hiss(sfxBus, 'lowpass', 1500 * p, 90, t, 0.28, 0.4);
      tone(sfxBus, 'sine', 150 * p, 45, t, 0.2, 0.35);
    } },
    boom:       { gap: 0.2, play: function(t) {
      hiss(sfxBus, 'lowpass', 2400, 50, t, 1.3, 0.75);
      tone(sfxBus, 'sine', 120, 28, t, 1.0, 0.7);
      duck(t, 0.35, 0.7);
    } },
    hurt:       { gap: 0.1, play: function(t) {
      tone(sfxBus, 'sawtooth', 320, 60, t, 0.35, 0.3, 1200);
      hiss(sfxBus, 'lowpass', 1800, 120, t, 0.35, 0.5);
      duck(t, 0.3, 0.5);
    } },
    // Each coin in a quick row plays one step higher up the scale
    coin:       { gap: 0.04, play: function(t, p, n) {
      var f = 880 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n || 0)] / 12);
      tone(sfxBus, 'sine', f, f, t, 0.12, 0.13);
      tone(sfxBus, 'sine', f * 1.5, f * 1.5, t + 0.04, 0.12, 0.09);
    } },
    graze:      { gap: 0.05, play: function(t, p) { tone(sfxBus, 'sine', 1700 * p, 2500, t, 0.08, 0.08); } },
    powerup:    { gap: 0.1, play: function(t) {
      [523, 659, 784, 1047].forEach(function(f, i) { tone(sfxBus, 'triangle', f, f, t + i * 0.055, 0.16, 0.2); });
    } },
    shield:     { gap: 0.1, play: function(t) {
      tone(sfxBus, 'sine', 900, 220, t, 0.4, 0.3);
      hiss(sfxBus, 'bandpass', 3000, 700, t, 0.25, 0.25);
    } },
    combo:      { gap: 0.2, play: function(t, p, n) {
      var f = 392 * Math.pow(2, Math.min(5, n || 0) * 2 / 12);
      tone(sfxBus, 'square', f, f, t, 0.09, 0.09, 3000);
      tone(sfxBus, 'square', f * 1.5, f * 1.5, t + 0.08, 0.16, 0.09, 3000);
    } },
    ready:      { gap: 1, play: function(t) {
      [659, 988, 1319].forEach(function(f, i) { tone(sfxBus, 'triangle', f, f, t + i * 0.09, 0.3, 0.2); });
    } },
    overdrive:  { gap: 0.5, play: function(t) {
      tone(sfxBus, 'sawtooth', 70, 900, t, 0.55, 0.3, 3000);
      hiss(sfxBus, 'bandpass', 300, 5000, t, 0.6, 0.4);
      tone(sfxBus, 'sine', 90, 35, t + 0.5, 0.7, 0.6);
    } },
    swarm:      { gap: 0.2, play: function(t, p) { tone(sfxBus, 'triangle', 1100 * p, 420, t, 0.16, 0.12); } },
    deflect:    { gap: 0.09, play: function(t, p) { tone(sfxBus, 'triangle', 1500 * p, 900, t, 0.07, 0.07); } },
    launch:     { gap: 0.1, play: function(t, p) { hiss(sfxBus, 'bandpass', 700 * p, 1900, t, 0.22, 0.18); } },
    notice:     { gap: 0.4, play: function(t) { tone(sfxBus, 'sine', 1250, 1250, t, 0.08, 0.12); tone(sfxBus, 'sine', 1250, 1250, t + 0.26, 0.08, 0.12); } },
    vent:       { gap: 0.5, play: function(t) { hiss(sfxBus, 'bandpass', 2600, 500, t, 0.5, 0.22); } },
    warning:    { gap: 1, play: function(t) {
      for(var i = 0; i < 3; i++) {
        tone(sfxBus, 'sawtooth', 330, 330, t + i * 0.55, 0.26, 0.16, 1400);
        tone(sfxBus, 'sawtooth', 247, 247, t + i * 0.55 + 0.27, 0.24, 0.16, 1400);
      }
    } },
    treasure:   { gap: 1, play: function(t) {
      [1047, 1319, 1568, 2093, 1568, 2093].forEach(function(f, i) { tone(sfxBus, 'sine', f, f, t + i * 0.07, 0.18, 0.14); });
    } },
    star:       { gap: 0.1, play: function(t, p, n) {
      var f = [784, 988, 1319][n || 0];
      tone(sfxBus, 'triangle', f, f, t, 0.5, 0.25);
      tone(sfxBus, 'sine', f * 2, f * 2, t, 0.3, 0.1);
    } },
    win:        { gap: 1, play: function(t) {
      [523, 659, 784, 1047, 784, 1047].forEach(function(f, i) { tone(sfxBus, 'square', f, f, t + i * 0.12, 0.22, 0.12, 3200); });
      duck(t, 0.3, 1);
    } },
    lose:       { gap: 1, play: function(t) {
      [392, 370, 330, 262].forEach(function(f, i) { tone(sfxBus, 'triangle', f, f, t + i * 0.2, 0.35, 0.22); });
    } },
    talk:       { gap: 0.05, play: function(t, p, n) { tone(sfxBus, 'triangle', 330 * n * p, 300 * n, t, 0.05, 0.07, 1800); } },
    click:      { gap: 0.03, play: function(t) { tone(sfxBus, 'sine', 1100, 760, t, 0.05, 0.16); } },
    buy:        { gap: 0.05, play: function(t) {
      tone(sfxBus, 'triangle', 660, 660, t, 0.1, 0.22);
      tone(sfxBus, 'triangle', 1320, 1320, t + 0.08, 0.25, 0.22);
    } },
    deny:       { gap: 0.1, play: function(t) { tone(sfxBus, 'square', 160, 120, t, 0.14, 0.12, 900); } }
  };

  this.play = function(name, n) {
    var fx = SFX[name];
    if(!fx || !ctx || ctx.state !== 'running' || this.muted) return;
    var now = ctx.currentTime;
    if(now - (lastPlayed[name] || -9) < fx.gap) return;
    lastPlayed[name] = now;
    fx.play(now + 0.002, 0.94 + Math.random() * 0.12, n);
  };

  // --- Music -----------------------------------------------------------------

  // chords: semitones above the root, one chord per bar. bass and arp: 16 steps per bar, -1 = rest.
  var MINOR = [0, 3, 7, 12], MAJOR = [0, 4, 7, 12];
  var TRACKS = {
    menu:    { bpm: 92,  root: 45, chords: [[0, MINOR], [-4, MAJOR], [3, MAJOR], [-2, MAJOR]],
               bass: '0-------0---0---', arp: '0-1-2-3-2-1-2-1-', lead: null },
    sector1: { bpm: 118, root: 45, chords: [[0, MINOR], [-4, MAJOR], [3, MAJOR], [-2, MAJOR]],
               bass: '0-0-0-0-0-0-0-0-', arp: '0-2-1-3-0-2-1-3-', lead: '7---8---7-5-3---' },
    sector2: { bpm: 124, root: 43, chords: [[0, MINOR], [3, MAJOR], [-2, MAJOR], [5, MINOR]],
               bass: '0--0--0-0--0--0-', arp: '3-2-1-0-3-2-1-0-', lead: '3---5---7---10--' },
    sector3: { bpm: 112, root: 40, chords: [[0, MINOR], [1, MAJOR], [0, MINOR], [-2, MAJOR]],
               bass: '0-----0-0-----0-', arp: '0-1-2-3-3-2-1-0-', lead: '12------10--7---' },
    sector4: { bpm: 130, root: 41, chords: [[0, MINOR], [-4, MAJOR], [-2, MAJOR], [-5, MINOR]],
               bass: '0-00-00-0-00-00-', arp: '0-3-0-2-0-3-0-1-', lead: '7-7---5-3---5---' },
    sector5: { bpm: 136, root: 38, chords: [[0, MINOR], [3, MAJOR], [5, MINOR], [-2, MAJOR]],
               bass: '0000000000000000', arp: '0-2-3-2-0-2-3-2-', lead: '12--10--7---3-5-' },
    boss:    { bpm: 142, root: 40, chords: [[0, MINOR], [0, MINOR], [1, MAJOR], [-1, MAJOR]],
               bass: '0-000-000-000-00', arp: '3-0-3-0-2-0-2-0-', lead: '12-----11-----7-' }
  };

  function hz(note) { return 440 * Math.pow(2, (note - 69) / 12); }

  // Read '0-3-12--' style patterns: numbers separated by rests, one entry per step
  function parse(pattern, single) {
    var out = [], i = 0;
    while(out.length < 16 && i < pattern.length) {
      if(pattern[i] === '-') { out.push(-1); i++; continue; }
      var two = !single && /^1[0-2]/.test(pattern.slice(i));
      out.push(parseInt(pattern.slice(i, i + (two ? 2 : 1)), 10));
      if(two) out.push(-1);
      i += two ? 2 : 1;
    }
    while(out.length < 16) out.push(-1);
    return out;
  }
  Object.keys(TRACKS).forEach(function(name) {
    var t = TRACKS[name];
    t.bassSteps = parse(t.bass, true);
    t.arpSteps = parse(t.arp, true);
    t.leadSteps = t.lead ? parse(t.lead) : null;
  });

  function playStep(time) {
    var t = track, sixteenth = 60 / t.bpm / 4, s = step % 16, bar = Math.floor(step / 16);
    var chord = t.chords[bar % t.chords.length], root = t.root + chord[0];

    if(t.bassSteps[s] >= 0) tone(musicBus, 'sawtooth', hz(root), hz(root), time, sixteenth * 1.7, 0.3, 420);
    if(s === 0) { // soft chord under everything
      chord[1].slice(0, 3).forEach(function(n) {
        tone(musicBus, 'triangle', hz(root + 12 + n), hz(root + 12 + n), time, sixteenth * 15, 0.09, 1200);
      });
    }
    if(t.arpSteps[s] >= 0 && (intensity >= 1 || t === TRACKS.menu)) {
      var arp = hz(root + 24 + chord[1][t.arpSteps[s]]);
      tone(musicBus, 'square', arp, arp, time, sixteenth * 1.4, 0.05, 2200);
    }
    if(intensity >= 3 && s % 4 === 2) { // the last phase of a boss: a high pulse against the beat
      var high = hz(root + 36 + chord[1][s % 3]);
      tone(musicBus, 'triangle', high, high, time, sixteenth * 1.2, 0.09, 4000);
    }
    if(t !== TRACKS.menu && intensity >= 1) {
      if(s % 8 === 0 || (intensity >= 2 && s === 10)) tone(musicBus, 'sine', 140, 42, time, 0.16, 0.75);
      if(s % 8 === 4) hiss(musicBus, 'bandpass', 2000, 1100, time, 0.14, 0.4);
      if(s % (intensity >= 2 ? 2 : 4) === 2 % (intensity >= 2 ? 2 : 4)) hiss(musicBus, 'highpass', 8000, 7000, time, 0.03, 0.13);
    }
    // The melody rests every other pair of bars
    if(t.leadSteps && t.leadSteps[s] >= 0 && (intensity >= 2 || bar % 4 >= 2) && intensity >= 1) {
      var lead = hz(t.root + 24 + t.leadSteps[s]);
      tone(musicBus, 'sawtooth', lead, lead, time, sixteenth * 3.2, 0.075, 1900);
    }
  }

  function tickClock() {
    if(!ctx || ctx.state !== 'running' || !track) return;
    if(nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.05; // after a pause, do not rush to catch up
    while(nextNote < ctx.currentTime + 0.2) {
      if(!Sound.muted && Sound.volumes.music > 0) playStep(nextNote);
      nextNote += 60 / track.bpm / 4;
      step++;
    }
  }

  function startClock() {
    nextNote = ctx.currentTime + 0.05;
    timer = setInterval(tickClock, 60);
  }

  this.music = function(name) {
    var next = TRACKS[name] || null;
    if(next === track) return;
    track = next;
    step = 0;
    if(ctx && track && !timer) startClock();
  };

  this.setIntensity = function(level) { intensity = level; };
};
