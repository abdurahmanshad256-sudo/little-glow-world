/* Game 1: Richer Pond — no mystery ovals, soft duck water trails, natural waterfall, press-and-hold fish food & pinch zoom */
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

  var viewW = 844, viewH = 390;
  var worldW = 1220, worldH = 580;
  var zoom = 1.0;
  var minZoom = 0.86, maxZoom = 1.85;
  var camX = 0, camY = 0;
  var dpr = 1;

  var ripples = [];
  var splashDrops = [];
  var sparkles = [];
  var duckWakes = []; // Soft fading oval water trails behind ducks!
  var foodCrumbs = []; // Dropped on press-and-hold!
  var buds = [];
  var fish = [];
  var ducks = [];
  var target = null;
  var roundCelebrating = false;
  var roundResetTimer = null;
  var hintDismissed = false;

  var hiddenFrog = { nx: 0.14, ny: 0.34, hop: 0, blink: 1.5 };
  var waterfall = { nx: 0.50, ny: 0.12, w: 104 };

  // Multi-pointer tracking (drag + pinch zoom + press-and-hold fish food — NONE count as tap!)
  var pointers = new Map();
  var didMoveOrPinch = false;
  var didHoldFood = false;
  var holdTimer = null;
  var startX = 0, startY = 0;
  var startCamX = 0, startCamY = 0;
  var pinchStartDist = 0, pinchStartZoom = 1, pinchMidWorldX = 0, pinchMidWorldY = 0;

  var BUD_SPOTS = [
    { nx: 0.25, ny: 0.44, r: 32, rot: -0.6 },
    { nx: 0.43, ny: 0.72, r: 33, rot: 0.9 },
    { nx: 0.56, ny: 0.40, r: 34, rot: 2.1 },
    { nx: 0.70, ny: 0.70, r: 32, rot: -1.7 },
    { nx: 0.79, ny: 0.42, r: 31, rot: 0.4 }
  ];

  var BLOOM_COLORS = [
    ['#ffe0eb', '#f58ab0', '#d85f8a'],
    ['#fff6cc', '#ffd366', '#e0a538'],
    ['#ffe8f0', '#f499b8', '#d26b90'],
    ['#eee6ff', '#bfa8f5', '#8c72d2'],
    ['#ffe2d4', '#f4a17e', '#d17552']
  ];

  function clampCamera() {
    var maxX = Math.max(0, worldW - viewW / zoom);
    var maxY = Math.max(0, worldH - viewH / zoom);
    camX = Math.max(0, Math.min(maxX, camX));
    camY = Math.max(0, Math.min(maxY, camY));
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);
    worldW = Math.round(viewW * 1.44);
    worldH = Math.round(viewH * 1.44);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    minZoom = Math.max(viewW / worldW, viewH / worldH);
    zoom = Math.max(minZoom, Math.min(maxZoom, 1.0));
    camX = (worldW - viewW / zoom) * 0.5;
    camY = Math.max(0, (worldH - viewH / zoom) * 0.08);
    clampCamera();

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

  function stageSize(stage) {
    if (stage >= 3) return 26;
    if (stage === 2) return 19;
    return 13.5;
  }

  function initCreatures() {
    fish = [
      { x: worldW * 0.34, y: worldH * 0.58, angle: 0.4, speed: 58, size: 20, body: '#fa9e59', shade: '#c76430', spot: '#fff5e0', phase: 0 },
      { x: worldW * 0.64, y: worldH * 0.48, angle: 2.5, speed: 50, size: 17, body: '#f57e77', shade: '#bd4a46', spot: '#ffe8de', phase: 2.1 },
      { x: worldW * 0.48, y: worldH * 0.80, angle: -1.2, speed: 46, size: 15, body: '#ffd166', shade: '#cc8f2e', spot: '#fffbe8', phase: 4.0 }
    ];
    if (stateRef && global.GlowState.hasReward(stateRef, 'fish')) {
      fish.push({ x: worldW * 0.50, y: worldH * 0.54, angle: -0.35, speed: 56, size: 22, body: '#ffe866', shade: '#cf8e16', spot: '#fffef0', phase: 1.0, golden: true });
    }
    if (stateRef && Array.isArray(stateRef.myFish)) {
      for (var i = 0; i < stateRef.myFish.length; i++) {
        var mf = stateRef.myFish[i];
        var st = mf.stage || 1;
        fish.push({
          myId: mf.id,
          x: worldW * (0.28 + ((i * 0.13) % 0.5)),
          y: worldH * (0.36 + ((i * 0.17) % 0.4)),
          angle: i * 1.1,
          speed: 52 + (i % 3) * 5,
          size: stageSize(st),
          stage: st,
          body: mf.body,
          shade: mf.shade,
          spots: mf.spots || [],
          phase: i * 0.9
        });
      }
    }
    ducks = [
      { x: worldW * 0.36, y: worldH * 0.42, angle: 0.2, speed: 54, scale: 1.0, body: '#fff8ea', head: '#4f9968', phase: 0, wakeT: 0 },
      { x: worldW * 0.63, y: worldH * 0.58, angle: 2.9, speed: 48, scale: 0.86, body: '#fff2cf', head: '#d99e52', phase: 1.8, wakeT: 0.25 }
    ];
    hiddenFrog = { nx: 0.14, ny: 0.34, hop: 0, blink: 1.6 };
    foodCrumbs = [];
    duckWakes = [];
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

  function spawnRipple(wx, wy, withSound, maxR) {
    ripples.push({ x: wx, y: wy, r: 8, maxR: maxR || 260, alpha: 0.9, hitBuds: {} });
    if (ripples.length > 18) ripples.shift();
    target = { x: wx, y: wy, life: 4.0 };

    if (withSound) {
      for (var d = 0; d < 6; d++) {
        var ang = (Math.PI * 2 * d) / 6 + (Math.random() - 0.5) * 0.5;
        var spd = 28 + Math.random() * 34;
        splashDrops.push({ x: wx, y: wy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, z: 2, vz: 58 + Math.random() * 36, size: 2.6 + Math.random() * 2.2 });
      }
      global.GlowAudio.playWaterChime(1 - Math.max(0, Math.min(1, wy / worldH)), true);
    }
    if (!hintDismissed && hintEl) { hintDismissed = true; hintEl.classList.add('fade-out'); }
  }

  function dropFishFood(wx, wy) {
    for (var i = 0; i < 7; i++) {
      var a = Math.random() * Math.PI * 2;
      var dist = Math.random() * 22;
      foodCrumbs.push({
        x: wx + Math.cos(a) * dist,
        y: wy + Math.sin(a) * dist,
        size: 3.2 + Math.random() * 2,
        life: 16
      });
    }
    if (foodCrumbs.length > 28) foodCrumbs.splice(0, foodCrumbs.length - 28);
    spawnRipple(wx, wy, false, 120);
    global.GlowAudio.playWaterChime(0.68, false);
    spawnBurst(wx, wy, '#ffe285', 8);
    if (!hintDismissed && hintEl) { hintDismissed = true; hintEl.classList.add('fade-out'); }
  }

  function spawnBurst(wx, wy, color, count) {
    for (var i = 0; i < count; i++) {
      var a = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      var spd = 28 + Math.random() * 44;
      sparkles.push({ x: wx, y: wy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.9, maxLife: 0.9, size: 3.4 + Math.random() * 2.2, color: i % 2 === 0 ? '#fff6cf' : color });
    }
  }

  function completeRound() {
    roundCelebrating = true;
    global.GlowAudio.playCelebrate();
    var reward = global.GlowState.addDecoration(stateRef);
    global.GlowState.recordPondRound(stateRef);
    var iconHTML = reward
      ? '<svg viewBox="-26 -46 52 54">' + global.GlowArt.decorationSVG(reward.type, reward.variant) + '</svg>'
      : '<svg viewBox="-24 -24 48 48"><circle cx="0" cy="0" r="10" fill="#ffe878"/><circle cx="0" cy="0" r="5" fill="#fffef0"/></svg>';
    var text = reward ? ('+1 Glow Drop & new ' + reward.type + '!') : '+1 Glow Drop for the Magic Tree!';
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
    // Ripples spread & gently nudge lily pads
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
          bud.vx += (dxB / dist) * push; bud.vy += (dyB / dist) * push; bud.wobble = 1.0;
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

    // Fish eagerly swim toward dropped fish food first, otherwise follow finger taps!
    for (var f = 0; f < fish.length; f++) {
      var fi = fish[f];
      fi.phase += dt * 7.2;
      var goal = target;
      var eatingIdx = -1;
      if (foodCrumbs.length > 0) {
        var bestD = Infinity;
        for (var fc = 0; fc < foodCrumbs.length; fc++) {
          var fd = Math.hypot(foodCrumbs[fc].x - fi.x, foodCrumbs[fc].y - fi.y);
          if (fd < bestD) { bestD = fd; eatingIdx = fc; }
        }
        goal = foodCrumbs[eatingIdx];
        if (bestD < 18) {
          var fxEat = foodCrumbs[eatingIdx].x, fyEat = foodCrumbs[eatingIdx].y;
          spawnRipple(fxEat, fyEat, false, 60);
          spawnBurst(fxEat, fyEat, '#ffe599', 5);
          foodCrumbs.splice(eatingIdx, 1);
          if (fi.myId && stateRef) {
            var fedRes = global.GlowState.feedMyFish(stateRef, fi.myId);
            if (fedRes.grew) {
              fi.stage = fedRes.stage;
              fi.size = stageSize(fedRes.stage);
              spawnBurst(fi.x, fi.y, '#fff5a6', 14);
              global.GlowAudio.playFishGrow();
              if (callbacks && callbacks.onToast) callbacks.onToast('Your fish grew bigger!');
            } else {
              global.GlowAudio.playWaterChime(0.82, false);
            }
          } else {
            global.GlowAudio.playWaterChime(0.82, false);
          }
        }
      }
      var desired = fi.angle + Math.sin(nowSec * 0.55 + f * 2.2) * 0.25;
      var spd = fi.speed * 0.58;
      if (goal) {
        var dx = goal.x - fi.x, dy = goal.y - fi.y, d = Math.hypot(dx, dy);
        if (d > 14) { desired = Math.atan2(dy, dx); spd = fi.speed * (d > 120 ? 1.8 : 1.18); }
      } else if (fi.x < 70 || fi.x > worldW - 70 || fi.y < 140 || fi.y > worldH - 70) {
        desired = Math.atan2(worldH * 0.54 - fi.y, worldW * 0.5 - fi.x);
      }
      var diff = desired - fi.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      fi.angle += diff * Math.min(1, dt * 3.8);
      fi.x += Math.cos(fi.angle) * spd * dt;
      fi.y += Math.sin(fi.angle) * spd * dt;
    }

    // Soft food aging
    for (var fi2 = foodCrumbs.length - 1; fi2 >= 0; fi2--) {
      foodCrumbs[fi2].life -= dt;
      if (foodCrumbs[fi2].life <= 0) foodCrumbs.splice(fi2, 1);
    }

    // Ducks glide peacefully & leave soft fading oval water trails (no stiff straight lines!)
    for (var n = 0; n < ducks.length; n++) {
      var dk = ducks[n];
      dk.phase += dt * 5.2;
      dk.wakeT -= dt;
      if (dk.wakeT <= 0) {
        dk.wakeT = 0.22;
        duckWakes.push({ x: dk.x - Math.cos(dk.angle) * 14, y: dk.y - Math.sin(dk.angle) * 14, r: 8 * dk.scale, alpha: 0.48 });
        if (duckWakes.length > 26) duckWakes.shift();
      }
      var dDes = dk.angle + Math.sin(nowSec * 0.5 + n * 2.5) * 0.25;
      var dSpd = dk.speed * 0.55;
      if (target) {
        var ddx = target.x - dk.x, ddy = target.y - dk.y, dd = Math.hypot(ddx, ddy);
        if (dd > 48) { dDes = Math.atan2(ddy, ddx); dSpd = dk.speed * (dd > 150 ? 1.5 : 1.05); }
        else { dDes = Math.atan2(ddy, ddx) + Math.PI * 0.55; dSpd = dk.speed * 0.65; }
      } else if (dk.x < 90 || dk.x > worldW - 90 || dk.y < 160 || dk.y > worldH - 80) {
        dDes = Math.atan2(worldH * 0.54 - dk.y, worldW * 0.5 - dk.x);
      }
      var dDiff = dDes - dk.angle;
      while (dDiff > Math.PI) dDiff -= Math.PI * 2;
      while (dDiff < -Math.PI) dDiff += Math.PI * 2;
      dk.angle += dDiff * Math.min(1, dt * 2.2);
      dk.x += Math.cos(dk.angle) * dSpd * dt;
      dk.y += Math.sin(dk.angle) * dSpd * dt;
    }

    for (var wk = duckWakes.length - 1; wk >= 0; wk--) {
      duckWakes[wk].r += 24 * dt;
      duckWakes[wk].alpha -= 0.28 * dt;
      if (duckWakes[wk].alpha <= 0) duckWakes.splice(wk, 1);
    }

    if (hiddenFrog.hop > 0) hiddenFrog.hop = Math.max(0, hiddenFrog.hop - dt * 2.6);
    hiddenFrog.blink -= dt;
    if (hiddenFrog.blink < -0.15) hiddenFrog.blink = 2.0 + Math.random() * 1.4;

    for (var s = sparkles.length - 1; s >= 0; s--) {
      var sp = sparkles[s];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 0.94; sp.vy *= 0.94; sp.life -= dt;
      if (sp.life <= 0) sparkles.splice(s, 1);
    }
  }

  function drawShorelineStone(x, y, rx, ry, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = isNight ? '#344c54' : '#96a88f';
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isNight ? '#4f6d74' : '#cad4bf';
    ctx.beginPath(); ctx.ellipse(-rx * 0.22, -ry * 0.22, rx * 0.62, ry * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWaterfall(nowSec) {
    var wx = waterfall.nx * worldW, wy = waterfall.ny * worldH, fw = waterfall.w, fh = 92;
    ctx.save();
    // Natural layered mossy cliff boulders framing the waterfall (no blocky rectangle!)
    drawShorelineStone(wx - fw * 0.62, wy + 2, 54, 34, -0.18);
    drawShorelineStone(wx + fw * 0.62, wy + 4, 56, 36, 0.16);
    drawShorelineStone(wx - fw * 0.22, wy - 14, 46, 28, -0.08);
    drawShorelineStone(wx + fw * 0.26, wy - 12, 48, 30, 0.12);
    drawShorelineStone(wx - fw * 0.88, wy + 26, 40, 28, -0.28);
    drawShorelineStone(wx + fw * 0.86, wy + 24, 44, 30, 0.24);
    drawShorelineStone(wx - fw * 0.54, wy + 48, 28, 19, 0.35);
    drawShorelineStone(wx + fw * 0.54, wy + 46, 30, 20, -0.32);

    // Little mossy grass tufts peeking between the rocks
    ctx.strokeStyle = isNight ? '#3d7455' : '#529b54';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx - fw * 0.82, wy + 6); ctx.quadraticCurveTo(wx - fw * 0.90, wy - 12, wx - fw * 0.78, wy - 20);
    ctx.moveTo(wx + fw * 0.80, wy + 4); ctx.quadraticCurveTo(wx + fw * 0.88, wy - 14, wx + fw * 0.76, wy - 22);
    ctx.stroke();

    // Cascading glossy water ribbons
    var wg = ctx.createLinearGradient(wx, wy, wx, wy + fh);
    wg.addColorStop(0, isNight ? '#8ad2eb' : '#c4f7ff');
    wg.addColorStop(0.65, isNight ? '#3d83a8' : '#58c0da');
    wg.addColorStop(1, 'rgba(225, 252, 255, 0.14)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(wx - fw * 0.40, wy - 6);
    ctx.quadraticCurveTo(wx, wy - 12, wx + fw * 0.40, wy - 6);
    ctx.quadraticCurveTo(wx + fw * 0.48, wy + fh * 0.5, wx + fw * 0.46, wy + fh);
    ctx.lineTo(wx - fw * 0.46, wy + fh);
    ctx.quadraticCurveTo(wx - fw * 0.48, wy + fh * 0.5, wx - fw * 0.40, wy - 6);
    ctx.closePath();
    ctx.fill();

    // Animated falling water streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.70)'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
    for (var s = 0; s < 6; s++) {
      var sx = wx - fw * 0.34 + s * (fw * 0.136);
      var off = ((nowSec * 96 + s * 20) % fh);
      ctx.beginPath(); ctx.moveTo(sx, wy + off * 0.58); ctx.lineTo(sx, wy + Math.min(fh, off * 0.58 + 26)); ctx.stroke();
    }

    // Soft foamy plunge pool & mist puffs
    var pulse = Math.sin(nowSec * 4) * 5;
    ctx.fillStyle = 'rgba(240, 253, 255, 0.66)';
    ctx.beginPath(); ctx.ellipse(wx, wy + fh - 4, fw * 0.54 + pulse * 0.5, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(wx, wy + fh + 2, fw * 0.78 + pulse, 19 + pulse * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawHiddenFrog() {
    var fx = hiddenFrog.nx * worldW, fy = hiddenFrog.ny * worldH - Math.sin(hiddenFrog.hop * Math.PI) * 26;
    var blink = hiddenFrog.blink < 0;
    ctx.save();
    // Cozy shoreline reeds hiding the frog
    ctx.strokeStyle = isNight ? '#34664a' : '#4a8e56'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx - 28, fy + 28); ctx.quadraticCurveTo(fx - 36, fy - 12, fx - 22, fy - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fx + 26, fy + 28); ctx.quadraticCurveTo(fx + 34, fy - 10, fx + 20, fy - 32); ctx.stroke();
    ctx.fillStyle = isNight ? '#3c7a52' : '#5db068';
    ctx.beginPath(); ctx.ellipse(fx, hiddenFrog.ny * worldH + 10, 28, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Cute plump frog with legs & shiny eyes
    ctx.fillStyle = '#4e9647';
    ctx.beginPath(); ctx.ellipse(fx - 12, fy + 6, 7, 5, -0.4, 0, Math.PI * 2); ctx.ellipse(fx + 12, fy + 6, 7, 5, 0.4, 0, Math.PI * 2); ctx.fill();
    var fg = ctx.createRadialGradient(fx - 4, fy - 4, 2, fx, fy, 18);
    fg.addColorStop(0, '#aaf08c'); fg.addColorStop(1, '#4b9444');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(fx, fy, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dcf2bd'; ctx.beginPath(); ctx.ellipse(fx, fy + 5, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6ec25c'; ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 5.6, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = blink ? '#589e4b' : '#fffdf5'; ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 3.6, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 3.6, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.fillStyle = '#243526'; ctx.beginPath(); ctx.arc(fx - 7, fy - 10, 1.8, 0, Math.PI * 2); ctx.arc(fx + 7, fy - 10, 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function drawDuck(dk, nowSec) {
    ctx.save();
    ctx.translate(dk.x, dk.y);
    ctx.rotate(dk.angle);
    ctx.scale(dk.scale, dk.scale);
    var bob = Math.sin(nowSec * 3.6 + dk.phase) * 1.2;
    ctx.translate(0, bob);

    // Soft water reflection glow under duck
    ctx.fillStyle = 'rgba(12, 42, 54, 0.22)';
    ctx.beginPath(); ctx.ellipse(-1, 5, 19, 12.5, 0, 0, Math.PI * 2); ctx.fill();
    // Cute tail puff
    ctx.fillStyle = dk.body;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-24, -4); ctx.lineTo(-22, 4); ctx.closePath(); ctx.fill();
    // Plump shaded body
    var bg = ctx.createRadialGradient(-2, -4, 3, -2, 0, 19);
    bg.addColorStop(0, '#fffef7'); bg.addColorStop(1, dk.body === '#fff8ea' ? '#dfd4b8' : '#e0cc98');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(-2, 0, 18.5, 12.5, 0, 0, Math.PI * 2); ctx.fill();
    // Layered wings
    ctx.fillStyle = 'rgba(182, 166, 138, 0.48)';
    ctx.beginPath(); ctx.ellipse(-4, -5.5, 10.5, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, 5.5, 10.5, 5, -0.2, 0, Math.PI * 2); ctx.fill();
    // Orange bill
    ctx.fillStyle = '#f29e4c'; ctx.beginPath(); ctx.ellipse(21.5, 0, 6.8, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    // Glossy head
    ctx.fillStyle = dk.head; ctx.beginPath(); ctx.arc(12, 0, 9.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(10, -3.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222b25'; ctx.beginPath(); ctx.arc(15, -3.6, 1.8, 0, Math.PI * 2); ctx.arc(15, 3.6, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawRipple3D(rp) {
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(8, 24, 38, ' + (rp.alpha * 0.55) + ')' : 'rgba(18, 86, 112, ' + (rp.alpha * 0.4) + ')';
    ctx.lineWidth = 4.2; ctx.beginPath(); ctx.arc(rp.x, rp.y + 1.8, rp.r + 2.2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isNight ? 'rgba(180, 226, 250, ' + (rp.alpha * 0.65) + ')' : 'rgba(225, 252, 255, ' + (rp.alpha * 0.72) + ')';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (rp.alpha * 0.92) + ')';
    ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(rp.x, rp.y, Math.max(1, rp.r - 1), Math.PI * 0.92, Math.PI * 1.92); ctx.stroke();
    ctx.restore();
  }

  function drawFish(fi) {
    ctx.save(); ctx.translate(fi.x, fi.y); ctx.rotate(fi.angle);
    var wag = Math.sin(fi.phase) * 0.34, s = fi.size;
    if (fi.golden) {
      var halo = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 2.1);
      halo.addColorStop(0, 'rgba(255, 244, 150, 0.58)');
      halo.addColorStop(1, 'rgba(255, 224, 90, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, s * 2.1, 0, Math.PI * 2); ctx.fill();
    }
    // Translucent swaying tail (extra long flowing veil tail at Stage 3!)
    var tailLen = fi.stage >= 3 ? 1.32 : (fi.stage === 2 ? 1.12 : 1.0);
    ctx.save(); ctx.translate(-s * 0.88, 0); ctx.rotate(wag);
    ctx.fillStyle = fi.spot || 'rgba(255,250,235,0.88)'; ctx.globalAlpha = 0.86;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-s * 0.75 * tailLen, -s * 0.62 * tailLen, -s * 1.05 * tailLen, -s * 0.44 * tailLen); ctx.quadraticCurveTo(-s * 0.52, 0, -s * 1.05 * tailLen, s * 0.44 * tailLen); ctx.quadraticCurveTo(-s * 0.75 * tailLen, s * 0.62 * tailLen, 0, 0); ctx.fill(); ctx.restore();
    // Side pectoral fins
    ctx.fillStyle = fi.spot || 'rgba(255,250,235,0.8)'; ctx.globalAlpha = 0.72;
    ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.52, s * 0.38 * (fi.stage >= 3 ? 1.25 : 1), s * 0.18, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.14, s * 0.52, s * 0.38 * (fi.stage >= 3 ? 1.25 : 1), s * 0.18, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Shaded koi body
    var fg = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
    fg.addColorStop(0, fi.body); fg.addColorStop(1, fi.shade);
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.06, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    // Painted custom spots (clipped neatly inside fish body!)
    if (fi.spots && fi.spots.length > 0) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, s * 1.02, s * 0.47, 0, 0, Math.PI * 2); ctx.clip();
      for (var sp = 0; sp < fi.spots.length; sp++) {
        var pt = fi.spots[sp];
        ctx.fillStyle = pt.c;
        ctx.beginPath(); ctx.arc(pt.x * s, pt.y * s, pt.r * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (fi.spot) {
      ctx.fillStyle = fi.spot; ctx.beginPath(); ctx.ellipse(s * 0.16, -s * 0.08, s * 0.4, s * 0.22, 0.25, 0, Math.PI * 2); ctx.fill();
    }
    if (fi.golden || fi.stage >= 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.12, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#33241d'; ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.22, 2, 0, Math.PI * 2); ctx.arc(s * 0.62, s * 0.22, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLilyBud(bud, nowSec) {
    var bob = Math.sin(nowSec * 1.65 + bud.bobPhase) * 2.4;
    var scale = 1 + Math.sin(bud.wobble * Math.PI * 2) * 0.08 * bud.wobble;
    ctx.save(); ctx.translate(bud.x, bud.y + bob); ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(8, 28, 38, 0.26)'; ctx.beginPath(); ctx.arc(2, 7, bud.padR + 1, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.rotate(bud.rot);
    var pg = ctx.createRadialGradient(-bud.padR * 0.3, -bud.padR * 0.3, 4, 0, 0, bud.padR);
    pg.addColorStop(0, isNight ? '#6cb582' : '#aae88f'); pg.addColorStop(1, isNight ? '#38704e' : '#4fa25d');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, bud.padR, 0.28, Math.PI * 2 - 0.28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220, 255, 200, 0.42)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.72, 0); ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.44, -bud.padR * 0.56); ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.44, bud.padR * 0.56); ctx.stroke();
    ctx.restore();
    var open = bud.openAmt, reach = 4 + open * 13, pLen = 11 + open * 11, pWid = 7 + open * 4;
    for (var p = 0; p < 6; p++) {
      ctx.save(); ctx.rotate((Math.PI * 2 * p) / 6 + open * 0.25);
      ctx.fillStyle = p % 2 === 0 ? bud.colorMid : bud.colorLight;
      ctx.beginPath(); ctx.ellipse(reach, 0, pLen * 0.55, pWid * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (open > 0.22) {
      for (var ip = 0; ip < 6; ip++) {
        ctx.save(); ctx.rotate((Math.PI * 2 * ip) / 6 + 0.52 + open * 0.25);
        ctx.fillStyle = bud.colorLight; ctx.beginPath(); ctx.ellipse(reach * 0.62, 0, pLen * 0.38, pWid * 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#ffe06b'; ctx.beginPath(); ctx.arc(0, 0, 3 + open * 5.6, 0, Math.PI * 2); ctx.fill();
    } else { ctx.fillStyle = bud.colorMid; ctx.beginPath(); ctx.arc(0, 0, 8.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function render(nowSec) {
    ctx.save();
    var grad = ctx.createRadialGradient(viewW * 0.45, viewH * 0.3, 24, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
    if (isNight) { grad.addColorStop(0, '#4482a3'); grad.addColorStop(0.5, '#265474'); grad.addColorStop(1, '#132a40'); }
    else { grad.addColorStop(0, '#a6eef4'); grad.addColorStop(0.45, '#50b6cf'); grad.addColorStop(1, '#266f8f'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Camera zoom & pan transform
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // Natural shoreline corner stones (NO floating mystery dark ovals!)
    drawShorelineStone(18, 22, 64, 42, 0.2);
    drawShorelineStone(worldW - 16, 20, 68, 44, -0.2);
    drawShorelineStone(22, worldH - 18, 62, 42, -0.15);
    drawShorelineStone(worldW - 18, worldH - 18, 66, 44, 0.25);

    drawWaterfall(nowSec);

    // Soft expanding duck water trails
    for (var wk = 0; wk < duckWakes.length; wk++) {
      var w = duckWakes[wk];
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + Math.max(0, w.alpha) + ')';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (var i = 0; i < ripples.length; i++) drawRipple3D(ripples[i]);
    for (var f = 0; f < fish.length; f++) drawFish(fish[f]);

    // Floating golden fish food crumbs
    for (var fc = 0; fc < foodCrumbs.length; fc++) {
      var cr = foodCrumbs[fc];
      ctx.fillStyle = '#e5a94c'; ctx.beginPath(); ctx.arc(cr.x, cr.y, cr.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff0b3'; ctx.beginPath(); ctx.arc(cr.x - 1, cr.y - 1, cr.size * 0.45, 0, Math.PI * 2); ctx.fill();
    }

    for (var b = 0; b < buds.length; b++) drawLilyBud(buds[b], nowSec);
    drawHiddenFrog();
    for (var dk = 0; dk < ducks.length; dk++) drawDuck(ducks[dk], nowSec);

    for (var d = 0; d < splashDrops.length; d++) {
      var dr = splashDrops[d];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'; ctx.beginPath(); ctx.arc(dr.x, dr.y - dr.z * 0.55, dr.size, 0, Math.PI * 2); ctx.fill();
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

  function clearHold() { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }

  function screenToWorld(sx, sy) {
    var rect = canvas.getBoundingClientRect();
    return { x: (sx - rect.left) / zoom + camX, y: (sy - rect.top) / zoom + camY };
  }

  function onPointerDown(e) {
    if (!running) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      didMoveOrPinch = false; didHoldFood = false;
      startX = e.clientX; startY = e.clientY;
      startCamX = camX; startCamY = camY;
      clearHold();
      holdTimer = setTimeout(function () {
        if (pointers.size === 1 && !didMoveOrPinch) {
          didHoldFood = true;
          var wp = screenToWorld(startX, startY);
          dropFishFood(wp.x, wp.y);
        }
      }, 380);
    } else if (pointers.size === 2) {
      clearHold();
      didMoveOrPinch = true;
      var pts = Array.from(pointers.values());
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchStartZoom = zoom;
      var mid = screenToWorld((pts[0].x + pts[1].x) * 0.5, (pts[0].y + pts[1].y) * 0.5);
      pinchMidWorldX = mid.x; pinchMidWorldY = mid.y;
    }
  }

  function onPointerMove(e) {
    if (!running || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      var pts = Array.from(pointers.values());
      var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      zoom = Math.max(minZoom, Math.min(maxZoom, pinchStartZoom * (dist / pinchStartDist)));
      var rect = canvas.getBoundingClientRect();
      var mx = (pts[0].x + pts[1].x) * 0.5 - rect.left;
      var my = (pts[0].y + pts[1].y) * 0.5 - rect.top;
      camX = pinchMidWorldX - mx / zoom;
      camY = pinchMidWorldY - my / zoom;
      clampCamera();
      return;
    }
    var dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 10) {
      didMoveOrPinch = true; clearHold();
      if (canvas) canvas.classList.add('dragging');
      camX = startCamX - dx / zoom;
      camY = startCamY - dy / zoom;
      clampCamera();
    }
  }

  function onPointerUp(e) {
    clearHold();
    var wasSingle = pointers.size === 1;
    pointers.delete(e.pointerId);
    if (pointers.size === 0 && canvas) canvas.classList.remove('dragging');
    // Tap ONLY if it was a single clean tap — NEVER after drag, hold, or pinch!
    if (!running || !wasSingle || didMoveOrPinch || didHoldFood) return;
    var wp = screenToWorld(e.clientX, e.clientY);
    var fx = hiddenFrog.nx * worldW, fy = hiddenFrog.ny * worldH;
    if (Math.hypot(wp.x - fx, wp.y - fy) < 38) {
      hiddenFrog.hop = 1.0;
      global.GlowAudio.playFrogPlop();
      spawnBurst(fx, fy - 8, '#a6ea88', 12);
      return;
    }
    spawnRipple(wp.x, wp.y, true);
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', function (e) { clearHold(); pointers.delete(e.pointerId); if (canvas) canvas.classList.remove('dragging'); });
    window.addEventListener('resize', function () { if (running) resize(); });
  }

  function start(state, nightMode, cb) {
    stateRef = state; isNight = Boolean(nightMode); callbacks = cb || null;
    running = true; lastTime = 0; roundCelebrating = false;
    ripples = []; splashDrops = []; sparkles = []; pointers.clear();
    if (celebEl) celebEl.classList.add('hidden');
    if (hintEl && !hintDismissed) hintEl.classList.remove('fade-out');
    var newFishEl = document.getElementById('pond-new-badge');
    if (newFishEl) {
      if (global.GlowState.isRewardNew(state, 'fish')) {
        newFishEl.classList.remove('hidden');
        setTimeout(function () {
          newFishEl.classList.add('hidden');
          global.GlowState.markRewardSeen(state, 'fish');
        }, 4200);
      } else {
        newFishEl.classList.add('hidden');
      }
    }
    resize(); initBuds(); initCreatures();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false; clearHold(); pointers.clear();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (roundResetTimer) { clearTimeout(roundResetTimer); roundResetTimer = null; }
    if (celebEl) celebEl.classList.add('hidden');
  }

  function refreshFish() {
    initCreatures();
  }

  function setNight(nightMode) { isNight = Boolean(nightMode); }

  global.GlowPond = { start: start, stop: stop, setNight: setNight, refreshFish: refreshFish };
})(window);
