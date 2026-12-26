/* Soft synthesized nature sounds made entirely inside the app (Web Audio API) */
(function (global) {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var breezeSource = null;
  var breezeGain = null;
  var natureTimer = null;
  var isMuted = false;
  var isNightMode = false;
  var unlocked = false;

  // Pentatonic notes for soft relaxing water chimes (C5, D5, E5, G5, A5, C6)
  var WATER_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function ensureContext() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : 0.72;
    masterGain.connect(ctx.destination);
    return ctx;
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
    if (!ac || breezeSource) return;

    // Gentle breeze using soft filtered noise buffer (lightweight loop)
    var bufferSize = ac.sampleRate * 3;
    var buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    var data = buffer.getChannelData(0);
    var lastOut = 0;
    for (var i = 0; i < bufferSize; i++) {
      var white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    breezeSource = ac.createBufferSource();
    breezeSource.buffer = buffer;
    breezeSource.loop = true;

    var filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    // Slow gentle swell on breeze frequency
    var lfo = ac.createOscillator();
    var lfoGain = ac.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    breezeGain = ac.createGain();
    breezeGain.gain.value = 0.055;

    breezeSource.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(masterGain);
    breezeSource.start();

    scheduleNatureCall();
  }

  function scheduleNatureCall() {
    if (natureTimer) clearTimeout(natureTimer);
    var wait = isNightMode ? (4800 + Math.random() * 4500) : (4200 + Math.random() * 5200);
    natureTimer = setTimeout(function () {
      if (!isMuted && ctx && ctx.state === 'running' && !document.hidden) {
        if (isNightMode) {
          playNightCricket();
        } else {
          playSoftBird();
        }
      }
      scheduleNatureCall();
    }, wait);
  }

  function playSoftBird() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var chirps = Math.random() > 0.45 ? 2 : 1;
    var base = 1650 + Math.random() * 550;

    for (var i = 0; i < chirps; i++) {
      var t = now + i * 0.18;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.24, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, t + 0.13);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.026, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  function playNightCricket() {
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var pulses = 3;
    var freq = 2600 + Math.random() * 350;

    for (var i = 0; i < pulses; i++) {
      var t = now + i * 0.075;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  function playWaterChime(pitchHint) {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var idx = typeof pitchHint === 'number'
      ? Math.max(0, Math.min(WATER_NOTES.length - 1, Math.floor(pitchHint * WATER_NOTES.length)))
      : Math.floor(Math.random() * WATER_NOTES.length);
    var freq = WATER_NOTES[idx];

    // Gentle droplet tone
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.92, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.68);

    // Soft airy overtone
    var over = ac.createOscillator();
    var og = ac.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 2, now);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.024, now + 0.012);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    over.connect(og);
    og.connect(masterGain);
    over.start(now);
    over.stop(now + 0.38);
  }

  function playLilyBloom() {
    unlock();
    var ac = ensureContext();
    if (!ac || isMuted) return;
    var now = ac.currentTime;
    var notes = [523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var t = now + i * 0.07;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.94);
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
      gain.gain.linearRampToValueAtTime(0.075, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 1.1);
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
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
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
    gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.72, ctx.currentTime, 0.06);
    }
    if (!isMuted) {
      unlock();
    }
  }

  function setNightMode(night) {
    isNightMode = Boolean(night);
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
    playWaterChime: playWaterChime,
    playLilyBloom: playLilyBloom,
    playCelebrate: playCelebrate,
    playSoftPop: playSoftPop,
    playFrogPlop: playFrogPlop
  };
})(window);
