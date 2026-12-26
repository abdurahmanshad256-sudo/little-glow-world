/* Rich offline synthesized sound engine for Little Glow World — Garden, Pond, Houses & Pottery Wheel */
(function (global) {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var natureGain = null;
  var sfxGain = null;
  var musicGain = null;
  var breezeGain = null;
  var streamGain = null;
  var wheelGain = null;
  var skyBreezeGain = null;
  var rollGain = null;
  var rollFilter = null;
  var ambientTimer = null;
  var noiseBuffer = null;

  var isMuted = false;
  var isNightMode = false;
  var volumes = { nature: 0.85, sfx: 0.85, music: 0.85 };
  var currentMood = 'garden'; // 'garden' | 'pond' | 'homes' | 'pottery' | 'sky'
  var unlocked = false;
  var lastClaySound = 0;
  var lastBrushSound = 0;

  var WATER_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  var SKY_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  function ensureContext() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = (isMuted || document.hidden) ? 0 : 0.82;
    masterGain.connect(ctx.destination);
    natureGain = ctx.createGain();
    natureGain.gain.value = volumes.nature;
    natureGain.connect(masterGain);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = volumes.sfx;
    sfxGain.connect(masterGain);
    musicGain = ctx.createGain();
    musicGain.gain.value = volumes.music;
    musicGain.connect(masterGain);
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
    if (document.hidden) return;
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

    // 1. Soft garden breeze
    var breezeSrc = ac.createBufferSource();
    breezeSrc.buffer = buf;
    breezeSrc.loop = true;
    var breezeFilter = ac.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 390;
    breezeFilter.Q.value = 0.7;
    var breezeLfo = ac.createOscillator();
    var breezeLfoGain = ac.createGain();
    breezeLfo.frequency.value = 0.11;
    breezeLfoGain.gain.value = 130;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeFilter.frequency);
    breezeLfo.start();
    breezeGain = ac.createGain();
    breezeGain.gain.value = 0;
    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(natureGain);
    breezeSrc.start();

    // 2. Soft pond stream & gentle waterfall hush
    var streamSrc = ac.createBufferSource();
    streamSrc.buffer = buf;
    streamSrc.loop = true;
    var streamFilter = ac.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 760;
    streamFilter.Q.value = 0.85;
    streamGain = ac.createGain();
    streamGain.gain.value = 0;
    streamSrc.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(natureGain);
    streamSrc.start();

    // 3. Gentle warm pottery wheel hum (very calm low purr)
    var wheelOsc = ac.createOscillator();
    wheelOsc.type = 'sine';
    wheelOsc.frequency.value = 76;
    var wheelSub = ac.createOscillator();
    wheelSub.type = 'triangle';
    wheelSub.frequency.value = 114;
    var wheelLp = ac.createBiquadFilter();
    wheelLp.type = 'lowpass';
    wheelLp.frequency.value = 210;
    wheelGain = ac.createGain();
    wheelGain.gain.value = 0;
    wheelOsc.connect(wheelLp);
    wheelSub.connect(wheelLp);
    wheelLp.connect(wheelGain);
    wheelGain.connect(sfxGain);
    wheelOsc.start();
    wheelSub.start();

    // 4. Airy high-cloud sky breeze for Sky Marble Path
    var skySrc = ac.createBufferSource();
    skySrc.buffer = buf;
    skySrc.loop = true;
    var skyBp = ac.createBiquadFilter();
    skyBp.type = 'bandpass';
    skyBp.frequency.value = 1050;
    skyBp.Q.value = 0.65;
    skyBreezeGain = ac.createGain();
    skyBreezeGain.gain.value = 0;
    skySrc.connect(skyBp);
    skyBp.connect(skyBreezeGain);
    skyBreezeGain.connect(natureGain);
    skySrc.start();

    // 5. Soft rolling glass marble hum modulated by contact speed
    var rollSrc = ac.createBufferSource();
    rollSrc.buffer = buf;
    rollSrc.loop = true;
    rollFilter = ac.createBiquadFilter();
    rollFilter.type = 'bandpass';
    rollFilter.frequency.value = 460;
    rollFilter.Q.value = 2.0;
    rollGain = ac.createGain();
    rollGain.gain.value = 0;
    rollSrc.connect(rollFilter);
    rollFilter.connect(rollGain);
    rollGain.connect(sfxGain);
    rollSrc.start();

    applyMoodMix();
    scheduleMoodEvent();
  }

  function applyMoodMix() {
    if (!ctx || !breezeGain || !streamGain || !wheelGain) return;
    var now = ctx.currentTime;
    var targetBreeze = currentMood === 'garden' ? 0.06 : (currentMood === 'homes' || currentMood === 'cake' ? 0.022 : (currentMood === 'sky' ? 0.012 : 0.015));
    var targetStream = currentMood === 'pond' ? 0.056 : 0.0;
    var targetWheel = currentMood === 'pottery' ? 0.026 : 0.0;
    var targetSky = currentMood === 'sky' ? 0.042 : 0.0;
    breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.35);
    streamGain.gain.setTargetAtTime(targetStream, now, 0.35);
    wheelGain.gain.setTargetAtTime(targetWheel, now, 0.3);
    if (skyBreezeGain) skyBreezeGain.gain.setTargetAtTime(targetSky, now, 0.35);
    if (rollGain && currentMood !== 'sky') rollGain.gain.setTargetAtTime(0, now, 0.08);
  }

  function scheduleMoodEvent() {
    if (ambientTimer) clearTimeout(ambientTimer);
    var wait = currentMood === 'pond'
      ? (2900 + Math.random() * 2800)
      : (currentMood === 'garden'
        ? (isNightMode ? 4600 + Math.random() * 3800 : 3500 + Math.random() * 4200)
        : 6500 + Math.random() * 4000);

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

  function playMelodicBird() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var phrases = [[1720, 2140, 1920], [1880, 2320], [1580, 1980, 2240], [2040, 1780]];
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
      g.connect(natureGain);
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
      g.connect(natureGain);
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
    g.connect(natureGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playWaterChime(pitchHint, withSplash) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var idx = typeof pitchHint === 'number'
      ? Math.max(0, Math.min(WATER_NOTES.length - 1, Math.floor(pitchHint * WATER_NOTES.length)))
      : Math.floor(Math.random() * WATER_NOTES.length);
    var freq = WATER_NOTES[idx];

    var drop = ac.createOscillator();
    var dg = ac.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(280 + idx * 45, now);
    drop.frequency.exponentialRampToValueAtTime(620 + idx * 80, now + 0.075);
    dg.gain.setValueAtTime(0.0001, now);
    dg.gain.linearRampToValueAtTime(0.075, now + 0.012);
    dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    drop.connect(dg);
    dg.connect(sfxGain);
    drop.start(now);
    drop.stop(now + 0.16);

    var chime = ac.createOscillator();
    var cg = ac.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq, now + 0.01);
    cg.gain.setValueAtTime(0.0001, now + 0.01);
    cg.gain.linearRampToValueAtTime(0.085, now + 0.025);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    chime.connect(cg);
    cg.connect(musicGain);
    chime.start(now + 0.01);
    chime.stop(now + 0.76);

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
      sg.connect(sfxGain);
      splash.start(now);
      splash.stop(now + 0.2);
    }
  }

  // Soft velvety clay shaping sound
  function playClayTouch() {
    var nowMs = performance.now();
    if (nowMs - lastClaySound < 120) return;
    lastClaySound = nowMs;
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var lp = ac.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(340 + Math.random() * 140, now);
    lp.Q.value = 1.8;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.16);
  }

  // Soft feathery brush stroke sound
  function playBrushStroke() {
    var nowMs = performance.now();
    if (nowMs - lastBrushSound < 140) return;
    lastBrushSound = nowMs;
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
    bp.Q.value = 1.2;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.15);
  }

  // Warm happy glowing kiln chime
  function playKilnChime() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.11;
      var osc = ac.createOscillator();
      var over = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      over.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      over.frequency.setValueAtTime(notes[i] * 2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      osc.connect(g);
      over.connect(g);
      g.connect(musicGain);
      osc.start(t);
      over.start(t);
      osc.stop(t + 1.25);
      over.stop(t + 1.25);
    }
  }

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
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
    if (typeof pitchHint === 'number') {
      var bell = ac.createOscillator();
      var bg = ac.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(523.25 + pitchHint * 260, now + 0.02);
      bg.gain.setValueAtTime(0.0001, now + 0.02);
      bg.gain.linearRampToValueAtTime(0.04, now + 0.032);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      bell.connect(bg);
      bg.connect(musicGain);
      bell.start(now + 0.02);
      bell.stop(now + 0.36);
    }
  }

  function playHouseTune() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var melody = [[523.25, 0.00], [659.25, 0.13], [783.99, 0.26], [659.25, 0.39], [880.00, 0.54], [1046.5, 0.72]];
    for (var i = 0; i < melody.length; i++) {
      var t = now + melody[i][1];
      var osc = ac.createOscillator();
      var over = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      over.type = 'sine';
      osc.frequency.setValueAtTime(melody[i][0], t);
      over.frequency.setValueAtTime(melody[i][0] * 2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      over.connect(g);
      g.connect(musicGain);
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
      gain.connect(musicGain);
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
      gain.connect(musicGain);
      osc.start(t);
      osc.stop(t + 1.1);
    }
  }

  function playGardenTap(kind) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    if (kind === 'tree') {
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
      g.connect(sfxGain);
      src.start(now);
      src.stop(now + 0.42);
      return;
    }
    if (kind === 'mushroom') { playWoodTap(0.18); return; }
    if (kind === 'lantern') {
      var ch = ac.createOscillator();
      var cg = ac.createGain();
      ch.type = 'sine';
      ch.frequency.setValueAtTime(1046.5, now);
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.06, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
      ch.connect(cg);
      cg.connect(sfxGain);
      ch.start(now);
      ch.stop(now + 0.92);
      return;
    }
    if (kind === 'flower') {
      var note = WATER_NOTES[Math.floor(Math.random() * WATER_NOTES.length)];
      var fl = ac.createOscillator();
      var fg = ac.createGain();
      fl.type = 'sine';
      fl.frequency.setValueAtTime(note, now);
      fg.gain.setValueAtTime(0.0001, now);
      fg.gain.linearRampToValueAtTime(0.062, now + 0.014);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      fl.connect(fg);
      fg.connect(sfxGain);
      fl.start(now);
      fl.stop(now + 0.48);
      return;
    }
    if (kind === 'windmill' || kind === 'swing' || kind === 'balloon') {
      var ws = ac.createBufferSource(); ws.buffer = makeNoiseBuffer(ac);
      var wbp = ac.createBiquadFilter(); wbp.type = 'bandpass';
      wbp.frequency.setValueAtTime(kind === 'balloon' ? 420 : (kind === 'windmill' ? 520 : 680), now);
      wbp.frequency.exponentialRampToValueAtTime(kind === 'balloon' ? 680 : (kind === 'windmill' ? 320 : 480), now + 0.42);
      var wg = ac.createGain();
      wg.gain.setValueAtTime(0.0001, now); wg.gain.linearRampToValueAtTime(0.06, now + 0.08); wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      ws.connect(wbp); wbp.connect(wg); wg.connect(sfxGain); ws.start(now); ws.stop(now + 0.52);
      return;
    }
    if (kind === 'well') { playWaterChime(0.55, false); return; }
    if (kind === 'birdhouse') { playMelodicBird(); return; }
    if (kind === 'cat') {
      var co = ac.createOscillator(), cg2 = ac.createGain();
      co.type = 'sine'; co.frequency.setValueAtTime(190, now); co.frequency.exponentialRampToValueAtTime(160, now + 0.25);
      cg2.gain.setValueAtTime(0.0001, now); cg2.gain.linearRampToValueAtTime(0.045, now + 0.05); cg2.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      co.connect(cg2); cg2.connect(sfxGain); co.start(now); co.stop(now + 0.32);
      return;
    }
    if (kind === 'bee') {
      var bo = ac.createOscillator(), bg2 = ac.createGain();
      bo.type = 'triangle'; bo.frequency.setValueAtTime(220, now); bo.frequency.linearRampToValueAtTime(248, now + 0.14); bo.frequency.linearRampToValueAtTime(215, now + 0.26);
      bg2.gain.setValueAtTime(0.0001, now); bg2.gain.linearRampToValueAtTime(0.032, now + 0.04); bg2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      bo.connect(bg2); bg2.connect(sfxGain); bo.start(now); bo.stop(now + 0.3);
      return;
    }
    if (kind === 'butterfly') {
      var bch = ac.createOscillator(), bfg = ac.createGain();
      bch.type = 'sine'; bch.frequency.setValueAtTime(880, now); bch.frequency.exponentialRampToValueAtTime(1174.66, now + 0.16);
      bfg.gain.setValueAtTime(0.0001, now); bfg.gain.linearRampToValueAtTime(0.048, now + 0.02); bfg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      bch.connect(bfg); bfg.connect(sfxGain); bch.start(now); bch.stop(now + 0.42);
      return;
    }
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
      vg.connect(sfxGain);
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
    gain.connect(sfxGain);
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
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.17);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  function updateMarbleRoll(intensity) {
    if (!ctx || !rollGain || !rollFilter) return;
    var now = ctx.currentTime;
    var v = (currentMood === 'sky' && !isMuted && !document.hidden) ? Math.max(0, Math.min(1, Number(intensity) || 0)) : 0;
    rollGain.gain.setTargetAtTime(v * 0.055, now, 0.05);
    rollFilter.frequency.setTargetAtTime(320 + v * 520, now, 0.06);
  }

  function playSkyNote(freq, wave, vol, dur, delay) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = wave || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.65));
    osc.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + (dur || 0.65) + 0.04);
  }

  function playSkyBell(noteIdx) {
    var i = Math.abs(Math.floor(noteIdx || 0)) % SKY_NOTES.length;
    var f = SKY_NOTES[i];
    playSkyNote(f, 'sine', 0.09, 0.95, 0);
    playSkyNote(f * 2.0, 'sine', 0.04, 0.55, 0);
    playSkyNote(f * 3.0, 'sine', 0.018, 0.25, 0);
  }

  function playSkyBounce(noteIdx) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var i = Math.abs(Math.floor(noteIdx || 0)) % SKY_NOTES.length;
    var f = SKY_NOTES[i] * 0.5;
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.48, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.26);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
    playSkyNote(f * 2.0, 'sine', 0.04, 0.42, 0.01);
  }

  function playSkyFlick(noteIdx) {
    var i = Math.abs(Math.floor(noteIdx || 2)) % SKY_NOTES.length;
    playWoodTap(0.55);
    playSkyNote(SKY_NOTES[i], 'triangle', 0.06, 0.42, 0.03);
  }

  function playSkyWind() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(1480, now + 0.22);
    bp.Q.value = 1.6;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.35);
  }

  function playSkyStar(num) {
    var base = Math.max(0, Math.min(2, (num || 1) - 1)) * 2;
    playSkyNote(SKY_NOTES[base], 'sine', 0.08, 0.55, 0);
    playSkyNote(SKY_NOTES[Math.min(SKY_NOTES.length - 1, base + 2)], 'triangle', 0.06, 0.72, 0.07);
  }

  function playSkyFloatBack() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.42);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  function playSkyWin() {
    var chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < chord.length; i++) {
      playSkyNote(chord[i], 'triangle', 0.075, 0.98, i * 0.085);
      playSkyNote(chord[i] * 2, 'sine', 0.025, 0.55, i * 0.085);
    }
  }

  function playSkyErase() {
    playSkyNote(360, 'sine', 0.05, 0.14, 0);
  }

  function playGlowDropChime(count) {
    var n = Math.max(1, Math.min(4, count || 1));
    var scale = [659.25, 783.99, 987.77, 1174.66];
    for (var i = 0; i < n; i++) {
      playSkyNote(scale[i % scale.length], 'sine', 0.072, 0.72, i * 0.09);
      playSkyNote(scale[i % scale.length] * 1.5, 'triangle', 0.025, 0.42, i * 0.09 + 0.02);
    }
  }

  function playRewardFanfare() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    for (var i = 0; i < notes.length; i++) {
      playSkyNote(notes[i], 'triangle', 0.068, 0.96, i * 0.08);
      playSkyNote(notes[i] * 2, 'sine', 0.02, 0.55, i * 0.08 + 0.01);
    }
  }

  function playFestivalToggle(on) {
    var notes = on ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 523.25];
    for (var i = 0; i < notes.length; i++) {
      playSkyNote(notes[i], 'sine', 0.065, 0.65, i * 0.075);
    }
  }

  var lastSwishTime = 0;
  function playCurrentSwish() {
    var nowMs = performance.now();
    if (nowMs - lastSwishTime < 150) return;
    lastSwishTime = nowMs;
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1040, now + 0.14);
    bp.Q.value = 1.6;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    src.connect(bp); bp.connect(g); g.connect(sfxGain);
    src.start(now); src.stop(now + 0.2);
  }

  function playDuckChirp(happy) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var count = happy ? 2 : 1;
    for (var i = 0; i < count; i++) {
      var t = now + i * 0.11;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(happy ? 980 : 760, t);
      osc.frequency.exponentialRampToValueAtTime(happy ? 1380 : 1080, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(happy ? 1120 : 880, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.068, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      osc.connect(g); g.connect(sfxGain);
      osc.start(t); osc.stop(t + 0.18);
    }
  }

  function playFishGrow() {
    var notes = [659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      playSkyNote(notes[i], 'sine', 0.07, 0.55, i * 0.08);
    }
  }

  function playRoomTap(kind) {
    if (kind === 'lamp') { playSkyBell(5); return; }
    if (kind === 'plant') { playSkyNote(783.99, 'sine', 0.06, 0.45, 0); return; }
    if (kind === 'bed') { playSkyNote(392.0, 'sine', 0.055, 0.55, 0); playSkyNote(523.25, 'sine', 0.04, 0.65, 0.12); return; }
    if (kind === 'rug') { playSoftPop(); return; }
    playWoodTap(kind === 'chair' ? 0.52 : 0.42);
  }

  var lastCreamSound = 0;
  function playCreamSquish() {
    var nowMs = performance.now();
    if (nowMs - lastCreamSound < 120) return;
    lastCreamSound = nowMs;
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420 + Math.random() * 140, now);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.08);
    bp.Q.value = 1.6;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.022);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    src.connect(bp); bp.connect(g); g.connect(sfxGain);
    src.start(now); src.stop(now + 0.15);
  }

  function playToppingPop() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.065);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g); g.connect(sfxGain);
    osc.start(now); osc.stop(now + 0.14);
  }

  var lastTickSound = 0;
  function playCakeStandTick() {
    var nowMs = performance.now();
    if (nowMs - lastTickSound < 140) return;
    lastTickSound = nowMs;
    playWoodTap(0.72);
  }

  function playCandleBlow() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac);
    var bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    bp.Q.value = 1.1;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(bp); bp.connect(g); g.connect(sfxGain);
    src.start(now); src.stop(now + 0.3);
  }

  function playCustomerHappy() {
    var notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      playSkyNote(notes[i], 'triangle', 0.068, 0.72, i * 0.08);
      playSkyNote(notes[i] * 2, 'sine', 0.018, 0.42, i * 0.08 + 0.01);
    }
  }

  function setVolumes(v) {
    if (!v || typeof v !== 'object') return;
    var clamp = function (x) { var n = Number(x); return isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.85; };
    volumes.nature = clamp(v.nature);
    volumes.sfx = clamp(v.sfx);
    volumes.music = clamp(v.music);
    if (ctx && natureGain && sfxGain && musicGain) {
      var now = ctx.currentTime;
      natureGain.gain.setTargetAtTime(volumes.nature, now, 0.04);
      sfxGain.gain.setTargetAtTime(volumes.sfx, now, 0.04);
      musicGain.gain.setTargetAtTime(volumes.music, now, 0.04);
    }
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime((isMuted || document.hidden) ? 0 : 0.82, ctx.currentTime, 0.04);
    }
    if (isMuted && rollGain && ctx) {
      rollGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    }
    if (!isMuted && !document.hidden) unlock();
  }

  function setNightMode(night) { isNightMode = Boolean(night); }

  function setMood(mood) {
    if (mood !== 'garden' && mood !== 'pond' && mood !== 'homes' && mood !== 'pottery' && mood !== 'sky' && mood !== 'cake') mood = 'garden';
    currentMood = mood;
    applyMoodMix();
    if (unlocked && !document.hidden) scheduleMoodEvent();
  }

  function pauseAllAudio() {
    if (ambientTimer) { clearTimeout(ambientTimer); ambientTimer = null; }
    if (!ctx) return;
    var now = ctx.currentTime;
    try {
      if (rollGain) rollGain.gain.setValueAtTime(0, now);
      if (masterGain) masterGain.gain.setValueAtTime(0, now);
    } catch (e) {}
    ctx.suspend().catch(function () {});
  }

  function resumeAllAudio() {
    if (!ctx || document.hidden || isMuted || !unlocked) return;
    ctx.resume().then(function () {
      if (document.hidden || isMuted) { pauseAllAudio(); return; }
      if (masterGain) masterGain.gain.setTargetAtTime(0.82, ctx.currentTime, 0.08);
      applyMoodMix();
      scheduleMoodEvent();
    }).catch(function () {});
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseAllAudio();
    else resumeAllAudio();
  });
  window.addEventListener('pagehide', pauseAllAudio);
  window.addEventListener('freeze', pauseAllAudio);
  window.addEventListener('pageshow', resumeAllAudio);

  global.GlowAudio = {
    unlock: unlock,
    setMuted: setMuted,
    setVolumes: setVolumes,
    setNightMode: setNightMode,
    setMood: setMood,
    playWaterChime: playWaterChime,
    playClayTouch: playClayTouch,
    playBrushStroke: playBrushStroke,
    playKilnChime: playKilnChime,
    playWoodTap: playWoodTap,
    playHouseTune: playHouseTune,
    playLilyBloom: playLilyBloom,
    playCelebrate: playCelebrate,
    playGardenTap: playGardenTap,
    playSoftPop: playSoftPop,
    playFrogPlop: playFrogPlop,
    updateMarbleRoll: updateMarbleRoll,
    playSkyBell: playSkyBell,
    playSkyBounce: playSkyBounce,
    playSkyFlick: playSkyFlick,
    playSkyWind: playSkyWind,
    playSkyStar: playSkyStar,
    playSkyFloatBack: playSkyFloatBack,
    playSkyWin: playSkyWin,
    playSkyErase: playSkyErase,
    playGlowDropChime: playGlowDropChime,
    playRewardFanfare: playRewardFanfare,
    playFestivalToggle: playFestivalToggle,
    playCurrentSwish: playCurrentSwish,
    playDuckChirp: playDuckChirp,
    playFishGrow: playFishGrow,
    playRoomTap: playRoomTap,
    playCreamSquish: playCreamSquish,
    playToppingPop: playToppingPop,
    playCakeStandTick: playCakeStandTick,
    playCandleBlow: playCandleBlow,
    playCustomerHappy: playCustomerHappy
  };
})(window);
