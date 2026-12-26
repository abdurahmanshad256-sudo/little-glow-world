/* Rich offline synthesized nature & cozy sound engine for Little Glow World */
(function (global) {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var breezeGain = null;
  var streamGain = null;
  var ambientTimer = null;
  var noiseBuffer = null;

  var isMuted = false;
  var isNightMode = false;
  var currentMood = 'garden'; // 'garden' | 'pond' | 'homes'
  var unlocked = false;

  // Soft pentatonic chime scale (C5, D5, E5, G5, A5, C6)
  var WATER_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function ensureContext() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : 0.78;
    masterGain.connect(ctx.destination);
    return ctx;
  }

  function makeNoiseBuffer(ac) {
    if (noiseBuffer) return noiseBuffer;
    var len = ac.sampleRate * 3;
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      data[i] = (last + 0.032 * white) / 1.032;
      last = data[i];
      data[i] *= 2.5;
    }
    noiseBuffer = buf;
    return buf;
  }

  function unlock() {
    var ac = ensureContext();
    if (!ac) return;
    if (ac.state === 'suspended') {
      ac.resume().catch(function () {});
    }
    if (!unlocked) {
      unlocked = true;
      startAmbience();
    }
  }

  function startAmbience() {
    var ac = ensureContext();
    if (!ac || breezeGain) return;
    var buf = makeNoiseBuffer(ac);

    // 1. Soft garden breeze bed
    var breezeSrc = ac.createBufferSource();
    breezeSrc.buffer = buf;
    breezeSrc.loop = true;

    var breezeFilter = ac.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 390;
    breezeFilter.Q.value = 0.7;

    var breezeLfo = ac.createOscillator();
    var breezeLfoGain = ac.createGain();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.value = 0.11;
    breezeLfoGain.gain.value = 140;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeFilter.frequency);
    breezeLfo.start();

    breezeGain = ac.createGain();
    breezeGain.gain.value = 0;
    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(masterGain);
    breezeSrc.start();

    // 2. Soft rippling pond water bed
    var streamSrc = ac.createBufferSource();
    streamSrc.buffer = buf;
    streamSrc.loop = true;

    var streamFilter = ac.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 820;
    streamFilter.Q.value = 0.9;

    var streamLfo = ac.createOscillator();
    var streamLfoGain = ac.createGain();
    streamLfo.type = 'sine';
    streamLfo.frequency.value = 0.24;
    streamLfoGain.gain.value = 260;
    streamLfo.connect(streamLfoGain);
    streamLfoGain.connect(streamFilter.frequency);
    streamLfo.start();

    streamGain = ac.createGain();
    streamGain.gain.value = 0;
    streamSrc.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(masterGain);
    streamSrc.start();

    applyMoodMix();
    scheduleMoodEvent();
  }

  function applyMoodMix() {
    if (!ctx || !breezeGain || !streamGain) return;
    var now = ctx.currentTime;
    var targetBreeze = currentMood === 'garden' ? 0.062 : (currentMood === 'homes' ? 0.025 : 0.02);
    var targetStream = currentMood === 'pond' ? 0.048 : 0.0;
    breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.35);
    streamGain.gain.setTargetAtTime(targetStream, now, 0.35);
  }

  function scheduleMoodEvent() {
    if (ambientTimer) clearTimeout(ambientTimer);
    var wait = currentMood === 'pond'
      ? (2800 + Math.random() * 2800)
      : (currentMood === 'garden'
        ? (isNightMode ? 4500 + Math.random() * 3800 : 3400 + Math.random() * 4200)
        : (6200 + Math.random() * 4200));

    ambientTimer = setTimeout(function () {
      if (!isMuted && ctx && ctx.state === 'running' && !document.hidden) {
        if (currentMood === 'garden') {
          if (isNightMode) playNightCricket();
          else playMelodicBird();
        } else if (currentMood === 'pond') {
          playAmbientDroplet();
        }
      }
      scheduleMoodEvent();
    }, wait);
  }

  // Natural gentle birdsong warble (robin / wren style, varied so it never feels repetitive)
  function playMelodicBird() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var phrases = [
      [1720, 2140, 1920],
      [1880, 2320],
      [1580, 1980, 2240],
      [2040, 1780]
    ];
    var seq = phrases[Math.floor(Math.random() * phrases.length)];
    var jitter = 0.92 + Math.random() * 0.16;

    for (var i = 0; i < seq.length; i++) {
      var t = now + i * 0.145;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      var f = seq[i] * jitter;
      osc.frequency.setValueAtTime(f * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(f * 0.98, t + 0.12);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.024, t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.135);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.145);
    }
  }

  function playNightCricket() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var freq = 2480 + Math.random() * 280;
    for (var i = 0; i < 3; i++) {
      var t = now + i * 0.085;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.009, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.068);
    }
  }

  function playAmbientDroplet() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var startF = 380 + Math.random() * 240;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 1.9, now + 0.07);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Lush water drop + soft splash puff + gentle chime for Pond Ripples taps
  function playWaterChime(pitchHint, withSplash) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var idx = typeof pitchHint === 'number'
      ? Math.max(0, Math.min(WATER_NOTES.length - 1, Math.floor(pitchHint * WATER_NOTES.length)))
      : Math.floor(Math.random() * WATER_NOTES.length);
    var freq = WATER_NOTES[idx];

    // 1. Rounded bubble drop bloop
    var drop = ac.createOscillator();
    var dg = ac.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(280 + idx * 45, now);
    drop.frequency.exponentialRampToValueAtTime(620 + idx * 80, now + 0.075);
    dg.gain.setValueAtTime(0.0001, now);
    dg.gain.linearRampToValueAtTime(0.075, now + 0.012);
    dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    drop.connect(dg);
    dg.connect(masterGain);
    drop.start(now);
    drop.stop(now + 0.16);

    // 2. Soft water chime harmonic
    var chime = ac.createOscillator();
    var cg = ac.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq, now + 0.01);
    cg.gain.setValueAtTime(0.0001, now + 0.01);
    cg.gain.linearRampToValueAtTime(0.085, now + 0.025);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    chime.connect(cg);
    cg.connect(masterGain);
    chime.start(now + 0.01);
    chime.stop(now + 0.76);

    // 3. Tiny filtered splash whisper
    if (withSplash !== false) {
      var splash = ac.createBufferSource();
      splash.buffer = makeNoiseBuffer(ac);
      var bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      bp.Q.value = 1.4;
      var sg = ac.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.045, now + 0.018);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      splash.connect(bp);
      bp.connect(sg);
      sg.connect(masterGain);
      splash.start(now);
      splash.stop(now + 0.2);
    }
  }

  // Warm wooden tap / cozy marimba click for House Building
  function playWoodTap(pitchHint) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var base = 260 + (typeof pitchHint === 'number' ? pitchHint : 0.4) * 260;

    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.09);

    var lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    // Subtle tiny cheerful bell sparkle on piece selection
    if (typeof pitchHint === 'number') {
      var bell = ac.createOscillator();
      var bg = ac.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(523.25 + pitchHint * 260, now + 0.02);
      bg.gain.setValueAtTime(0.0001, now + 0.02);
      bg.gain.linearRampToValueAtTime(0.042, now + 0.032);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      bell.connect(bg);
      bg.connect(masterGain);
      bell.start(now + 0.02);
      bell.stop(now + 0.36);
    }
  }

  // Happy warm little music-box melody when a visitor's house is completed!
  function playHouseTune() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var melody = [
      [523.25, 0.00], [659.25, 0.13], [783.99, 0.26],
      [659.25, 0.39], [880.00, 0.54], [1046.5, 0.72]
    ];
    for (var i = 0; i < melody.length; i++) {
      var freq = melody[i][0];
      var t = now + melody[i][1];
      var osc = ac.createOscillator();
      var over = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      over.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      over.frequency.setValueAtTime(freq * 2, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(g);
      over.connect(g);
      g.connect(masterGain);
      osc.start(t);
      over.start(t);
      osc.stop(t + 0.68);
      over.stop(t + 0.68);
    }
  }

  function playLilyBloom() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var notes = [523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.075;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.072, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.96);
    }
  }

  function playCelebrate() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < chord.length; i++) {
      var t = now + i * 0.095;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(chord[i], t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.072, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 1.1);
    }
  }

  // Distinct cozy sounds for tapping objects in the garden
  function playGardenTap(kind) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;

    if (kind === 'tree') {
      // Soft leaf rustle swoosh
      var src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac);
      var bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, now);
      bp.frequency.exponentialRampToValueAtTime(480, now + 0.34);
      bp.Q.value = 0.8;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 0.42);
      return;
    }

    if (kind === 'mushroom') {
      // Warm soft boop
      playWoodTap(0.18);
      return;
    }

    if (kind === 'lantern') {
      // Delicate shimmering glass chime
      var ch = ac.createOscillator();
      var cg = ac.createGain();
      ch.type = 'sine';
      ch.frequency.setValueAtTime(1046.5, now);
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.06, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
      ch.connect(cg);
      cg.connect(masterGain);
      ch.start(now);
      ch.stop(now + 0.92);
      return;
    }

    if (kind === 'flower') {
      // Soft dew-plucked harp note
      var note = WATER_NOTES[Math.floor(Math.random() * WATER_NOTES.length)];
      var fl = ac.createOscillator();
      var fg = ac.createGain();
      fl.type = 'sine';
      fl.frequency.setValueAtTime(note, now);
      fg.gain.setValueAtTime(0.0001, now);
      fg.gain.linearRampToValueAtTime(0.062, now + 0.014);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      fl.connect(fg);
      fg.connect(masterGain);
      fl.start(now);
      fl.stop(now + 0.48);
      return;
    }

    // Visitor or finished home — happy warm double chirp
    var notes = [587.33, 880.0];
    for (var i = 0; i < 2; i++) {
      var t = now + i * 0.095;
      var v = ac.createOscillator();
      var vg = ac.createGain();
      v.type = 'triangle';
      v.frequency.setValueAtTime(notes[i], t);
      vg.gain.setValueAtTime(0.0001, t);
      vg.gain.linearRampToValueAtTime(0.065, t + 0.018);
      vg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      v.connect(vg);
      vg.connect(masterGain);
      v.start(t);
      v.stop(t + 0.26);
    }
  }

  function playSoftPop() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.075);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playFrogPlop() {
    if (!ctx || ctx.state !== 'running' || isMuted) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.78, ctx.currentTime, 0.05);
    }
    if (!isMuted) {
      unlock();
    }
  }

  function setNightMode(night) {
    isNightMode = Boolean(night);
  }

  function setMood(mood) {
    if (mood !== 'garden' && mood !== 'pond' && mood !== 'homes') mood = 'garden';
    currentMood = mood;
    applyMoodMix();
    if (unlocked) scheduleMoodEvent();
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(function () {});
    } else if (!isMuted && unlocked) {
      ctx.resume().catch(function () {});
    }
  });

  global.GlowAudio = {
    unlock: unlock,
    setMuted: setMuted,
    setNightMode: setNightMode,
    setMood: setMood,
    playWaterChime: playWaterChime,
    playWoodTap: playWoodTap,
    playHouseTune: playHouseTune,
    playLilyBloom: playLilyBloom,
    playCelebrate: playCelebrate,
    playGardenTap: playGardenTap,
    playSoftPop: playSoftPop,
    playFrogPlop: playFrogPlop
  };
})(window);
