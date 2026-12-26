/* Game 1: Livelier Pond — bigger draggable water world, 3D ripples, ducks, hidden frog, waterfall & 5 lily buds */
(function (global) {
  'use strict';

  var canvas = document.getElementById('pond-canvas');
  var dotsEl = document.getElementById('pond-bloom-dots');
  var hintEl = document.getElementById('pond-hint');
  var celebEl = document.getElementById('pond-celebration');
  var ctx = canvas ? canvas.getContext('2d') : null;

  var running = false;
  var rafId = null;
  var lastTime = 0;
  var stateRef = null;
  var callbacks = null;
  var isNight = false;

  var viewW = 844;
  var viewH = 390;
  var worldW = 1200;
  var worldH = 560;
  var camX = 0;
  var camY = 0;
  var dpr = 1;

  var ripples = [];
  var splashDrops = [];
  var sparkles = [];
  var buds = [];
  var fish = [];
  var ducks = [];
  var bedPebbles = [];
  var target = null;
  var roundCelebrating = false;
  var roundResetTimer = null;
  var hintDismissed = false;

  // Hidden frog tucked cozy near the reeds — tap to find & hop!
  var hiddenFrog = { nx: 0.14, ny: 0.30, hop: 0, blink: 1.5, found: false };

  // Waterfall at top-center stone embankment
  var waterfall = { nx: 0.50, ny: 0.11, w: 96 };

  // Drag vs tap tracking
  var pointerDown = false;
  var didDrag = false;
  var startX = 0, startY = 0;
  var startCamX = 0, startCamY = 0;

  var BUD_SPOTS = [
    { nx: 0.25, ny: 0.40, r: 30, rot: -0.6 },
    { nx: 0.44, ny: 0.68, r: 32, rot: 0.9 },
    { nx: 0.53, ny: 0.36, r: 33, rot: 2.1 },
    { nx: 0.69, ny: 0.68, r: 31, rot: -1.7 },
    { nx: 0.78, ny: 0.40, r: 30, rot: 0.4 }
  ];

  var BLOOM_COLORS = [
    ['#ffe0eb', '#f58ab0', '#d85f8a'],
    ['#fff6cc', '#ffd366', '#e0a538'],
    ['#ffe8f0', '#f499b8', '#d26b90'],
    ['#eee6ff', '#bfa8f5', '#8c72d2'],
    ['#ffe2d4', '#f4a17e', '#d17552']
  ];

  function initBedPebbles() {
    bedPebbles = [
      { nx: 0.16, ny: 0.28, rx: 32, ry: 20, rot: 0.3 },
      { nx: 0.84, ny: 0.26, rx: 34, ry: 22, rot: -0.4 },
      { nx: 0.22, ny: 0.80, rx: 36, ry: 22, rot: 0.2 },
      { nx: 0.78, ny: 0.82, rx: 32, ry: 20, rot: -0.25 },
      { nx: 0.54, ny: 0.32, rx: 24, ry: 14, rot: 0.6 },
      { nx: 0.42, ny: 0.76, rx: 26, ry: 16, rot: -0.5 }
    ];
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);
    worldW = Math.round(viewW * 1.42);
    worldH = Math.round(viewH * 1.42);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    camX = Math.max(0, Math.min(worldW - viewW, (worldW - viewW) * 0.5));
    camY = Math.max(0, Math.min(worldH - viewH, (worldH - viewH) * 0.08));

    for (var i = 0; i < buds.length; i++) {
      buds[i].bx = BUD_SPOTS[i].nx * worldW;
      buds[i].by = BUD_SPOTS[i].ny * worldH;
      buds[i].x = buds[i].bx;
      buds[i].y = buds[i].by;
    }
  }

  function initBuds() {
    buds = [];
    for (var i = 0; i < BUD_SPOTS.length; i++) {
      var s = BUD_SPOTS[i];
      buds.push({
        id: i, bx: s.nx * worldW, by: s.ny * worldH, x: s.nx * worldW, y: s.ny * worldH,
        vx: 0, vy: 0, padR: s.r, rot: s.rot, hits: 0, openAmt: 0, targetOpen: 0,
        wobble: 0, bobPhase: i * 1.35,
        colorLight: BLOOM_COLORS[i][0], colorMid: BLOOM_COLORS[i][1], colorDeep: BLOOM_COLORS[i][2]
      });
    }
    renderBloomDots();
  }

  function initCreatures() {
    fish = [
      { x: worldW * 0.34, y: worldH * 0.56, angle: 0.4, speed: 56, size: 19, body: '#fa9e59', shade: '#c76430', spot: '#fff5e0', phase: 0 },
      { x: worldW * 0.64, y: worldH * 0.46, angle: 2.5, speed: 48, size: 16, body: '#f57e77', shade: '#bd4a46', spot: '#ffe8de', phase: 2.1 },
      { x: worldW * 0.48, y: worldH * 0.78, angle: -1.2, speed: 44, size: 14, body: '#ffd166', shade: '#cc8f2e', spot: '#fffbe8', phase: 4.0 }
    ];
    ducks = [
      { x: worldW * 0.36, y: worldH * 0.42, angle: 0.2, speed: 58, scale: 1.0, body: '#fff7e6', head: '#5d9e72', phase: 0 },
      { x: worldW * 0.62, y: worldH * 0.58, angle: 2.9, speed: 52, scale: 0.86, body: '#fff2cc', head: '#d9a45b', phase: 1.8 }
    ];
    hiddenFrog = { nx: 0.14, ny: 0.25, hop: 0, blink: 1.6, found: false };
  }

  function renderBloomDots() {
    if (!dotsEl) return;
    var html = '';
    for (var i = 0; i < buds.length; i++) {
      var cls = 'bloom-dot';
      if (buds[i].hits >= 2) cls += ' full';
      else if (buds[i].hits === 1) cls += ' half';
      html += '<span class="' + cls + '"></span>';
    }
    dotsEl.innerHTML = html;
  }

  function spawnRipple(wx, wy, withSound) {
    ripples.push({ x: wx, y: wy, r: 8, maxR: 280, alpha: 0.9, hitBuds: {} });
    if (ripples.length > 16) ripples.shift();
    target = { x: wx, y: wy, life: 4.0 };

    if (withSound) {
      for (var d = 0; d < 6; d++) {
        var ang = (Math.PI * 2 * d) / 6 + (Math.random() - 0.5) * 0.5;
        var spd = 28 + Math.random() * 34;
        splashDrops.push({ x: wx, y: wy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, z: 2, vz: 58 + Math.random() * 36, size: 2.6 + Math.random() * 2.2 });
      }
      global.GlowAudio.playWaterChime(1 - Math.max(0, Math.min(1, wy / worldH)), true);
    }

    for (var i = 0; i < 4; i++) {
      var a = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
      sparkles.push({ x: wx, y: wy, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, life: 0.6, maxLife: 0.6, size: 2.6, color: '#fffef5' });
    }

    if (!hintDismissed && hintEl) {
      hintDismissed = true;
      hintEl.classList.add('fade-out');
    }
  }

  function spawnBurst(wx, wy, color, count) {
    for (var i = 0; i < count; i++) {
      var a = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      var spd = 30 + Math.random() * 48;
      sparkles.push({ x: wx, y: wy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.95, maxLife: 0.95, size: 3.6 + Math.random() * 2.4, color: i % 2 === 0 ? '#fff6cf' : color });
    }
  }

  function completeRound() {
    roundCelebrating = true;
    global.GlowAudio.playCelebrate();
    var reward = global.GlowState.addDecoration(stateRef);
    var iconHTML = reward
      ? '<svg viewBox="-26 -46 52 54">' + global.GlowArt.decorationSVG(reward.type, reward.variant) + '</svg>'
      : '<svg viewBox="-24 -24 48 48"><circle cx="0" cy="0" r="10" fill="#f9a9c4"/><circle cx="0" cy="0" r="5" fill="#ffe17d"/></svg>';
    var text = reward ? ('Added a ' + reward.type + ' to your garden') : 'Your garden is full of blooms';
    if (reward && callbacks && callbacks.onReward) callbacks.onReward(reward);

    if (celebEl) {
      celebEl.innerHTML = '<div class="pond-celebration-icon">' + iconHTML + '</div><div class="pond-celebration-text">' + text + '</div>';
      celebEl.classList.remove('hidden');
    }
    if (roundResetTimer) clearTimeout(roundResetTimer);
    roundResetTimer = setTimeout(function () {
      if (celebEl) celebEl.classList.add('hidden');
      roundCelebrating = false;
      for (var i = 0; i < buds.length; i++) { buds[i].hits = 0; buds[i].targetOpen = 0; }
      renderBloomDots();
    }, 2200);
  }

  function update(dt, nowSec) {
    // Ripples spread & push lily pads
    for (var i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      rp.r += 126 * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.88;
      for (var b = 0; b < buds.length; b++) {
        var bud = buds[b];
        var dxB = bud.x - rp.x, dyB = bud.y - rp.y;
        var dist = Math.hypot(dxB, dyB) || 1;
        if (Math.abs(dist - rp.r) < 18 && !rp.hitBuds[bud.id]) {
          rp.hitBuds[bud.id] = true;
          var push = Math.max(24, 62 * rp.alpha);
          bud.vx += (dxB / dist) * push;
          bud.vy += (dyB / dist) * push;
          bud.wobble = 1.0;
          if (!roundCelebrating && bud.hits < 2) {
            bud.hits += 1;
            bud.targetOpen = bud.hits === 1 ? 0.5 : 1.0;
            renderBloomDots();
            if (bud.hits === 2) {
              global.GlowAudio.playLilyBloom();
              spawnBurst(bud.x, bud.y, bud.colorMid, 12);
              var allFull = true;
              for (var k = 0; k < buds.length; k++) if (buds[k].hits < 2) allFull = false;
              if (allFull) completeRound();
            } else {
              spawnBurst(bud.x, bud.y, '#fff8db', 8);
            }
          }
        }
      }
      if (rp.r >= rp.maxR) ripples.splice(i, 1);
    }

    for (var j = 0; j < buds.length; j++) {
      var bd = buds[j];
      bd.vx = (bd.vx + (bd.bx - bd.x) * 14 * dt) * 0.88;
      bd.vy = (bd.vy + (bd.by - bd.y) * 14 * dt) * 0.88;
      bd.x += bd.vx * dt; bd.y += bd.vy * dt;
      bd.openAmt += (bd.targetOpen - bd.openAmt) * Math.min(1, dt * 4.2);
      bd.wobble = Math.max(0, bd.wobble - dt * 2.0);
    }

    for (var sd = splashDrops.length - 1; sd >= 0; sd--) {
      var dr = splashDrops[sd];
      dr.x += dr.vx * dt; dr.y += dr.vy * dt; dr.vz -= 220 * dt; dr.z += dr.vz * dt;
      if (dr.z <= 0) splashDrops.splice(sd, 1);
    }

    if (target) { target.life -= dt; if (target.life <= 0) target = null; }

    // Steer fish & ducks smoothly toward taps!
    var steerGroup = function (list, turnRate, stopDist, minY) {
      for (var n = 0; n < list.length; n++) {
        var c = list[n];
        c.phase += dt * 6.5;
        var desired = c.angle + Math.sin(nowSec * 0.55 + n * 2.2) * 0.25;
        var spd = c.speed * 0.58;
        if (target) {
          var dx = target.x - c.x, dy = target.y - c.y;
          var d = Math.hypot(dx, dy);
          if (d > stopDist) { desired = Math.atan2(dy, dx); spd = c.speed * (d > 140 ? 1.65 : 1.08); }
          else { desired = Math.atan2(dy, dx) + Math.PI * 0.52; spd = c.speed * 0.72; }
        } else if (c.x < 70 || c.x > worldW - 70 || c.y < minY || c.y > worldH - 70) {
          desired = Math.atan2(worldH * 0.54 - c.y, worldW * 0.5 - c.x);
        }
        var diff = desired - c.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.angle += diff * Math.min(1, dt * turnRate);
        c.x += Math.cos(c.angle) * spd * dt;
        c.y += Math.sin(c.angle) * spd * dt;
      }
    };
    steerGroup(fish, 3.2, 26, 130);
    steerGroup(ducks, 2.4, 44, 150);

    // Hidden frog hop & blink
    if (hiddenFrog.hop > 0) hiddenFrog.hop = Math.max(0, hiddenFrog.hop - dt * 2.8);
    hiddenFrog.blink -= dt;
    if (hiddenFrog.blink < -0.15) hiddenFrog.blink = 2.0 + Math.random() * 1.4;

    for (var s = sparkles.length - 1; s >= 0; s--) {
      var sp = sparkles[s];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 0.94; sp.vy *= 0.94; sp.life -= dt;
      if (sp.life <= 0) sparkles.splice(s, 1);
    }
  }

  function drawWaterfall(nowSec) {
    var wx = waterfall.nx * worldW;
    var wy = waterfall.ny * worldH;
    var fw = waterfall.w;
    var fh = 86;

    // Stone cliff embankment on top edge
    ctx.save();
    ctx.fillStyle = isNight ? '#334d52' : '#859c7e';
    ctx.beginPath(); ctx.ellipse(wx - fw * 0.68, wy + 22, 46, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(wx + fw * 0.68, wy + 20, 50, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isNight ? '#283f46' : '#738b6f';
    ctx.beginPath(); ctx.roundRect(wx - fw * 0.72, -10, fw * 1.44, wy + 18, 22); ctx.fill();

    // Flowing cascade water ribbons
    var wg = ctx.createLinearGradient(wx, wy, wx, wy + fh);
    wg.addColorStop(0, isNight ? '#73bdd9' : '#aef2ff');
    wg.addColorStop(0.7, isNight ? '#3b7fa1' : '#58c0da');
    wg.addColorStop(1, 'rgba(220, 250, 255, 0.2)');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.roundRect(wx - fw * 0.45, wy - 4, fw * 0.9, fh, 16); ctx.fill();

    // Animated falling white streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (var s = 0; s < 5; s++) {
      var sx = wx - fw * 0.34 + s * (fw * 0.17);
      var off = ((nowSec * 90 + s * 22) % fh);
      ctx.beginPath(); ctx.moveTo(sx, wy + off * 0.6); ctx.lineTo(sx, wy + Math.min(fh, off * 0.6 + 26)); ctx.stroke();
    }

    // Soft plunge-pool splash foam & mist rings
    var pulse = Math.sin(nowSec * 4) * 5;
    ctx.fillStyle = 'rgba(240, 253, 255, 0.65)';
    ctx.beginPath(); ctx.ellipse(wx, wy + fh - 4, fw * 0.56 + pulse * 0.6, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(wx, wy + fh + 2, fw * 0.8 + pulse, 20 + pulse * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawHiddenFrog() {
    var fx = hiddenFrog.nx * worldW;
    var fy = hiddenFrog.ny * worldH - Math.sin(hiddenFrog.hop * Math.PI) * 24;
    var blink = hiddenFrog.blink < 0;
    ctx.save();
    // Cozy hiding reeds framing the frog so it's playful to spot!
    ctx.strokeStyle = isNight ? '#34664a' : '#4a8e56';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx - 26, fy + 26); ctx.quadraticCurveTo(fx - 34, fy - 12, fx - 20, fy - 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fx + 24, fy + 26); ctx.quadraticCurveTo(fx + 32, fy - 10, fx + 18, fy - 30); ctx.stroke();

    // Lily leaf seat
    ctx.fillStyle = isNight ? '#3c7a52' : '#5db068';
    ctx.beginPath(); ctx.ellipse(fx, hiddenFrog.ny * worldH + 10, 26, 14, 0, 0, Math.PI * 2); ctx.fill();

    // Cute plump peeking frog
    var fg = ctx.createRadialGradient(fx - 4, fy - 4, 2, fx, fy, 18);
    fg.addColorStop(0, '#a6ea88'); fg.addColorStop(1, '#4b9444');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(fx, fy, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dcf2bd';
    ctx.beginPath(); ctx.ellipse(fx, fy + 5, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6ec25c';
    ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 5.6, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = blink ? '#589e4b' : '#fffdf5';
    ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 3.6, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 3.6, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.fillStyle = '#243526';
      ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 1.8, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawDuck(dk) {
    ctx.save();
    ctx.translate(dk.x, dk.y);
    ctx.rotate(dk.angle);
    ctx.scale(dk.scale, dk.scale);

    // Subtle V-shaped wake rings behind duck
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-34, -20); ctx.moveTo(-12, 8); ctx.lineTo(-34, 20); ctx.stroke();

    // Soft shadow on water
    ctx.fillStyle = 'rgba(10, 34, 44, 0.25)';
    ctx.beginPath(); ctx.ellipse(-1, 5, 19, 12, 0, 0, Math.PI * 2); ctx.fill();

    // Plump 2.5D body
    ctx.fillStyle = dk.body;
    ctx.beginPath(); ctx.ellipse(-2, 0, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
    // Cute shaded folded wing
    ctx.fillStyle = 'rgba(195, 180, 152, 0.52)';
    ctx.beginPath(); ctx.ellipse(-4, -5, 10, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, 5, 10, 5, -0.2, 0, Math.PI * 2); ctx.fill();
    // Duck orange bill
    ctx.fillStyle = '#f29e4c';
    ctx.beginPath(); ctx.ellipse(21, 0, 6.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    // Cute rounded head
    ctx.fillStyle = dk.head;
    ctx.beginPath(); ctx.arc(12, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222b25';
    ctx.beginPath(); ctx.arc(15, -3.5, 1.8, 0, Math.PI * 2); ctx.arc(15, 3.5, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawRipple3D(rp) {
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(8, 24, 38, ' + (rp.alpha * 0.55) + ')' : 'rgba(18, 86, 112, ' + (rp.alpha * 0.4) + ')';
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.arc(rp.x, rp.y + 1.8, rp.r + 2.2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isNight ? 'rgba(180, 226, 250, ' + (rp.alpha * 0.65) + ')' : 'rgba(225, 252, 255, ' + (rp.alpha * 0.72) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (rp.alpha * 0.9) + ')';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, Math.max(1, rp.r - 1), Math.PI * 0.92, Math.PI * 1.92); ctx.stroke();
    ctx.restore();
  }

  function drawFish(fi) {
    ctx.save();
    ctx.translate(fi.x, fi.y);
    ctx.rotate(fi.angle);
    var wag = Math.sin(fi.phase) * 0.3, s = fi.size;
    ctx.fillStyle = 'rgba(8, 28, 40, 0.22)';
    ctx.beginPath(); ctx.ellipse(-2, 9, s * 1.1, s * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(-s * 0.88, 0); ctx.rotate(wag);
    ctx.fillStyle = fi.spot; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-s * 0.72, -s * 0.56, -s, -s * 0.4); ctx.quadraticCurveTo(-s * 0.55, 0, -s, s * 0.4); ctx.quadraticCurveTo(-s * 0.72, s * 0.56, 0, 0); ctx.fill(); ctx.restore();
    ctx.fillStyle = fi.body; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fi.spot; ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.1, s * 0.38, s * 0.22, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33241d'; ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.22, 2, 0, Math.PI * 2); ctx.arc(s * 0.62, s * 0.22, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLilyBud(bud, nowSec) {
    var bob = Math.sin(nowSec * 1.65 + bud.bobPhase) * 2.4;
    var scale = 1 + Math.sin(bud.wobble * Math.PI * 2) * 0.08 * bud.wobble;
    ctx.save();
    ctx.translate(bud.x, bud.y + bob); ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(8, 28, 38, 0.28)'; ctx.beginPath(); ctx.arc(2, 8, bud.padR + 1, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.rotate(bud.rot);
    ctx.fillStyle = isNight ? '#3d7854' : '#58ad64';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, bud.padR, 0.28, Math.PI * 2 - 0.28); ctx.closePath(); ctx.fill();
    ctx.restore();
    var open = bud.openAmt, reach = 4 + open * 13, pLen = 11 + open * 11, pWid = 7 + open * 4;
    for (var p = 0; p < 6; p++) {
      ctx.save(); ctx.rotate((Math.PI * 2 * p) / 6 + open * 0.25);
      ctx.fillStyle = p % 2 === 0 ? bud.colorMid : bud.colorLight;
      ctx.beginPath(); ctx.ellipse(reach, 0, pLen * 0.55, pWid * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (open > 0.2) { ctx.fillStyle = '#ffe06b'; ctx.beginPath(); ctx.arc(0, 0, 3 + open * 5.6, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = bud.colorMid; ctx.beginPath(); ctx.arc(0, 0, 8.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function render(nowSec) {
    ctx.save();
    // Background water fills entire screen edge-to-edge
    var grad = ctx.createRadialGradient(viewW * 0.45, viewH * 0.3, 24, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
    if (isNight) { grad.addColorStop(0, '#4482a3'); grad.addColorStop(0.5, '#265474'); grad.addColorStop(1, '#132a40'); }
    else { grad.addColorStop(0, '#a6eef4'); grad.addColorStop(0.45, '#50b6cf'); grad.addColorStop(1, '#266f8f'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Apply pond camera pan!
    ctx.translate(-camX, -camY);

    // Submerged pebbles
    for (var p = 0; p < bedPebbles.length; p++) {
      var pb = bedPebbles[p];
      ctx.save(); ctx.translate(pb.nx * worldW, pb.ny * worldH); ctx.rotate(pb.rot);
      ctx.fillStyle = isNight ? 'rgba(20, 48, 66, 0.36)' : 'rgba(28, 94, 114, 0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0, pb.rx, pb.ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    drawWaterfall(nowSec);
    for (var i = 0; i < ripples.length; i++) drawRipple3D(ripples[i]);
    for (var f = 0; f < fish.length; f++) drawFish(fish[f]);
    for (var b = 0; b < buds.length; b++) drawLilyBud(buds[b], nowSec);
    drawHiddenFrog();
    for (var dk = 0; dk < ducks.length; dk++) drawDuck(ducks[dk]);

    for (var d = 0; d < splashDrops.length; d++) {
      var dr = splashDrops[d];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath(); ctx.arc(dr.x, dr.y - dr.z * 0.55, dr.size, 0, Math.PI * 2); ctx.fill();
    }
    for (var s = 0; s < sparkles.length; s++) {
      var sp = sparkles[s];
      ctx.save(); ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt, ts / 1000);
    render(ts / 1000);
    rafId = requestAnimationFrame(loop);
  }

  function onPointerDown(e) {
    if (!running) return;
    pointerDown = true;
    didDrag = false;
    startX = e.clientX;
    startY = e.clientY;
    startCamX = camX;
    startCamY = camY;
  }

  function onPointerMove(e) {
    if (!running || !pointerDown) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 10) {
      didDrag = true;
      if (canvas) canvas.classList.add('dragging');
      camX = Math.max(0, Math.min(worldW - viewW, startCamX - dx));
      camY = Math.max(0, Math.min(worldH - viewH, startCamY - dy));
    }
  }

  function onPointerUp(e) {
    if (!running || !pointerDown) return;
    pointerDown = false;
    if (canvas) canvas.classList.remove('dragging');
    if (didDrag) return; // Drag moved the view — never make accidental ripples!

    var rect = canvas.getBoundingClientRect();
    var wx = (e.clientX - rect.left) + camX;
    var wy = (e.clientY - rect.top) + camY;

    // Check if the user spotted & tapped the hidden frog!
    var fx = hiddenFrog.nx * worldW;
    var fy = hiddenFrog.ny * worldH;
    if (Math.hypot(wx - fx, wy - fy) < 36) {
      hiddenFrog.hop = 1.0;
      hiddenFrog.found = true;
      global.GlowAudio.playFrogPlop();
      spawnBurst(fx, fy - 8, '#a6ea88', 12);
      return;
    }

    spawnRipple(wx, wy, true);
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', function () { pointerDown = false; if (canvas) canvas.classList.remove('dragging'); });
    window.addEventListener('resize', function () { if (running) resize(); });
  }

  initBedPebbles();

  function start(state, nightMode, cb) {
    stateRef = state; isNight = Boolean(nightMode); callbacks = cb || null;
    running = true; lastTime = 0; roundCelebrating = false;
    ripples = []; splashDrops = []; sparkles = [];
    if (celebEl) celebEl.classList.add('hidden');
    if (hintEl && !hintDismissed) hintEl.classList.remove('fade-out');
    resize(); initBuds(); initCreatures();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false; pointerDown = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (roundResetTimer) { clearTimeout(roundResetTimer); roundResetTimer = null; }
    if (celebEl) celebEl.classList.add('hidden');
  }

  function setNight(nightMode) { isNight = Boolean(nightMode); }

  global.GlowPond = { start: start, stop: stop, setNight: setNight };
})(window);
