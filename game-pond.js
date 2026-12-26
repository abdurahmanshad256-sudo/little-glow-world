/* Game 1: Pond Ripples — glossy 2.5D water, 3D raised ripples, splash drops, moving lily pads & gentle fish */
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

  var width = 360;
  var height = 740;
  var dpr = 1;

  var ripples = [];
  var splashDrops = [];
  var sparkles = [];
  var buds = [];
  var fish = [];
  var bedPebbles = [];
  var target = null;
  var roundCelebrating = false;
  var roundResetTimer = null;
  var lastTapTime = 0;
  var lastDragRipple = 0;
  var hintDismissed = false;
  var isPointerDown = false;

  var visitor = null;
  var nextVisitorIn = 6.0;

  var BUD_SPOTS_PORTRAIT = [
    { nx: 0.28, ny: 0.30, r: 32, rot: -0.6 },
    { nx: 0.72, ny: 0.32, r: 30, rot: 0.9 },
    { nx: 0.50, ny: 0.52, r: 35, rot: 2.1 },
    { nx: 0.26, ny: 0.72, r: 32, rot: -1.7 },
    { nx: 0.74, ny: 0.73, r: 33, rot: 0.4 }
  ];

  var BUD_SPOTS_LANDSCAPE = [
    { nx: 0.20, ny: 0.36, r: 30, rot: -0.6 },
    { nx: 0.40, ny: 0.66, r: 32, rot: 0.9 },
    { nx: 0.52, ny: 0.34, r: 32, rot: 2.1 },
    { nx: 0.70, ny: 0.66, r: 31, rot: -1.7 },
    { nx: 0.82, ny: 0.38, r: 30, rot: 0.4 }
  ];

  var BLOOM_COLORS = [
    ['#ffe0eb', '#f58ab0', '#d85f8a'],
    ['#fff6cc', '#ffd366', '#e0a538'],
    ['#ffe8f0', '#f499b8', '#d26b90'],
    ['#eee6ff', '#bfa8f5', '#8c72d2'],
    ['#ffe2d4', '#f4a17e', '#d17552']
  ];

  function getSpots() {
    return width > height * 1.12 ? BUD_SPOTS_LANDSCAPE : BUD_SPOTS_PORTRAIT;
  }

  function initBedPebbles() {
    bedPebbles = [
      { nx: 0.16, ny: 0.24, rx: 28, ry: 18, rot: 0.3 },
      { nx: 0.84, ny: 0.22, rx: 32, ry: 20, rot: -0.4 },
      { nx: 0.22, ny: 0.80, rx: 34, ry: 22, rot: 0.2 },
      { nx: 0.78, ny: 0.82, rx: 30, ry: 19, rot: -0.25 },
      { nx: 0.54, ny: 0.28, rx: 20, ry: 13, rot: 0.6 },
      { nx: 0.42, ny: 0.76, rx: 24, ry: 15, rot: -0.5 }
    ];
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    width = Math.max(240, rect.width || window.innerWidth);
    height = Math.max(220, rect.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var spots = getSpots();
    for (var i = 0; i < buds.length; i++) {
      var spot = spots[i];
      buds[i].bx = spot.nx * width;
      buds[i].by = spot.ny * height;
      buds[i].x = buds[i].bx;
      buds[i].y = buds[i].by;
      buds[i].padR = spot.r;
    }
  }

  function initBuds() {
    var spots = getSpots();
    buds = [];
    for (var i = 0; i < spots.length; i++) {
      var s = spots[i];
      buds.push({
        id: i,
        bx: s.nx * width,
        by: s.ny * height,
        x: s.nx * width,
        y: s.ny * height,
        vx: 0,
        vy: 0,
        padR: s.r,
        rot: s.rot,
        hits: 0,
        openAmt: 0,
        targetOpen: 0,
        wobble: 0,
        bobPhase: i * 1.35,
        colorLight: BLOOM_COLORS[i][0],
        colorMid: BLOOM_COLORS[i][1],
        colorDeep: BLOOM_COLORS[i][2]
      });
    }
    renderBloomDots();
  }

  function initFish() {
    fish = [
      { x: width * 0.30, y: height * 0.56, angle: 0.4, speed: 54, size: 19, body: '#fa9e59', shade: '#c76430', spot: '#fff5e0', phase: 0 },
      { x: width * 0.68, y: height * 0.44, angle: 2.5, speed: 48, size: 16, body: '#f57e77', shade: '#bd4a46', spot: '#ffe8de', phase: 2.1 },
      { x: width * 0.48, y: height * 0.78, angle: -1.2, speed: 44, size: 14, body: '#ffd166', shade: '#cc8f2e', spot: '#fffbe8', phase: 4.0 }
    ];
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

  function spawnRipple(x, y, withSound) {
    ripples.push({
      x: x,
      y: y,
      r: 8,
      maxR: Math.max(width, height) * 0.36,
      alpha: 0.9,
      hitBuds: {}
    });
    if (ripples.length > 14) ripples.shift();

    target = { x: x, y: y, life: 3.4 };

    // Tiny glossy 3D splash drops arcing outward and landing back on the water!
    if (withSound) {
      for (var d = 0; d < 6; d++) {
        var ang = (Math.PI * 2 * d) / 6 + (Math.random() - 0.5) * 0.5;
        var spd = 28 + Math.random() * 34;
        splashDrops.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          z: 2,
          vz: 58 + Math.random() * 36,
          size: 2.6 + Math.random() * 2.2
        });
      }
      var pitch = 1 - Math.max(0, Math.min(1, y / height));
      global.GlowAudio.playWaterChime(pitch, true);
    }

    // Gentle water glint sparkles
    for (var i = 0; i < 4; i++) {
      var a = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
      sparkles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * (16 + Math.random() * 20),
        vy: Math.sin(a) * (16 + Math.random() * 20),
        life: 0.6,
        maxLife: 0.6,
        size: 2.2 + Math.random() * 1.8,
        color: '#fffef5'
      });
    }

    if (!hintDismissed && hintEl) {
      hintDismissed = true;
      hintEl.classList.add('fade-out');
    }
  }

  function spawnBloomBurst(x, y, color) {
    for (var i = 0; i < 14; i++) {
      var a = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
      var spd = 30 + Math.random() * 48;
      sparkles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.95,
        maxLife: 0.95,
        size: 3.6 + Math.random() * 2.6,
        color: i % 2 === 0 ? '#fff6cf' : color
      });
    }
  }

  function spawnVisitor() {
    if (buds.length === 0) return;
    if (Math.random() < 0.52) {
      var bud = buds[Math.floor(Math.random() * buds.length)];
      visitor = {
        kind: 'frog',
        padIdx: bud.id,
        life: 5.5,
        maxLife: 5.5,
        blinkTimer: 1.8
      };
      global.GlowAudio.playFrogPlop();
    } else {
      var fromLeft = Math.random() > 0.5;
      var hoverBud = buds[Math.floor(Math.random() * buds.length)];
      visitor = {
        kind: 'dragonfly',
        x: fromLeft ? -30 : width + 30,
        y: height * (0.28 + Math.random() * 0.42),
        tx: hoverBud.x,
        ty: hoverBud.y,
        endX: fromLeft ? width + 40 : -40,
        endY: height * (0.22 + Math.random() * 0.5),
        age: 0,
        duration: 6.2,
        wingPhase: 0
      };
    }
  }

  function completeRound() {
    roundCelebrating = true;
    global.GlowAudio.playCelebrate();

    var reward = global.GlowState.addDecoration(stateRef);
    var iconHTML = '';
    var text = 'All lilies bloomed';

    if (reward) {
      iconHTML =
        '<svg viewBox="-26 -46 52 54">' +
          global.GlowArt.decorationSVG(reward.type, reward.variant) +
        '</svg>';
      text = 'Added a ' + reward.type + ' to your garden';
      if (callbacks && callbacks.onReward) callbacks.onReward(reward);
    } else {
      iconHTML =
        '<svg viewBox="-24 -24 48 48">' +
          '<circle cx="0" cy="-8" r="8" fill="#f9a9c4"/>' +
          '<circle cx="8" cy="-2" r="8" fill="#f9a9c4"/>' +
          '<circle cx="5" cy="7" r="8" fill="#f9a9c4"/>' +
          '<circle cx="-5" cy="7" r="8" fill="#f9a9c4"/>' +
          '<circle cx="-8" cy="-2" r="8" fill="#f9a9c4"/>' +
          '<circle cx="0" cy="0" r="6" fill="#ffe17d"/>' +
        '</svg>';
      text = 'Your garden is full of blooms';
    }

    if (celebEl) {
      celebEl.innerHTML =
        '<div class="pond-celebration-icon">' + iconHTML + '</div>' +
        '<div class="pond-celebration-text">' + text + '</div>';
      celebEl.classList.remove('hidden');
    }

    if (roundResetTimer) clearTimeout(roundResetTimer);
    roundResetTimer = setTimeout(function () {
      if (celebEl) celebEl.classList.add('hidden');
      roundCelebrating = false;
      for (var i = 0; i < buds.length; i++) {
        buds[i].hits = 0;
        buds[i].targetOpen = 0;
      }
      renderBloomDots();
    }, 2200);
  }

  function update(dt, nowSec) {
    // Ripples spread and physically nudge lily pads away like real waves!
    for (var i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      rp.r += 126 * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.88;

      for (var b = 0; b < buds.length; b++) {
        var bud = buds[b];
        var dxB = bud.x - rp.x;
        var dyB = bud.y - rp.y;
        var dist = Math.hypot(dxB, dyB) || 1;
        if (Math.abs(dist - rp.r) < 18) {
          if (!rp.hitBuds[bud.id]) {
            rp.hitBuds[bud.id] = true;
            // Gentle physical ripple push!
            var push = Math.max(26, 66 * rp.alpha);
            bud.vx += (dxB / dist) * push;
            bud.vy += (dyB / dist) * push;
            bud.wobble = 1.0;

            if (!roundCelebrating && bud.hits < 2) {
              bud.hits += 1;
              bud.targetOpen = bud.hits === 1 ? 0.5 : 1.0;
              renderBloomDots();
              if (bud.hits === 2) {
                global.GlowAudio.playLilyBloom();
                spawnBloomBurst(bud.x, bud.y, bud.colorMid);
                var allFull = true;
                for (var k = 0; k < buds.length; k++) {
                  if (buds[k].hits < 2) { allFull = false; break; }
                }
                if (allFull) completeRound();
              } else {
                spawnBloomBurst(bud.x, bud.y, '#fff8db');
              }
            }
          }
        }
      }

      if (rp.r >= rp.maxR) ripples.splice(i, 1);
    }

    // Spring-back physics for floating lily pads
    for (var j = 0; j < buds.length; j++) {
      var bd = buds[j];
      var springX = (bd.bx - bd.x) * 14;
      var springY = (bd.by - bd.y) * 14;
      bd.vx = (bd.vx + springX * dt) * 0.88;
      bd.vy = (bd.vy + springY * dt) * 0.88;
      bd.x += bd.vx * dt;
      bd.y += bd.vy * dt;
      bd.openAmt += (bd.targetOpen - bd.openAmt) * Math.min(1, dt * 4.2);
      bd.wobble = Math.max(0, bd.wobble - dt * 2.0);
    }

    // Splash droplets arc up & fall back into the water
    for (var sd = splashDrops.length - 1; sd >= 0; sd--) {
      var drop = splashDrops[sd];
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vz -= 220 * dt;
      drop.z += drop.vz * dt;
      if (drop.z <= 0) {
        // Tiny delicate micro-ring where the drop lands
        if (ripples.length < 18) {
          ripples.push({
            x: drop.x, y: drop.y, r: 2, maxR: 28, alpha: 0.42, hitBuds: { 0: true, 1: true, 2: true, 3: true, 4: true }
          });
        }
        splashDrops.splice(sd, 1);
      }
    }

    if (target) {
      target.life -= dt;
      if (target.life <= 0) target = null;
    }

    // Fish glide toward finger
    for (var f = 0; f < fish.length; f++) {
      var fi = fish[f];
      fi.phase += dt * 7.2;

      var desiredAngle = fi.angle + Math.sin(nowSec * 0.6 + f * 2) * 0.25;
      var moveSpeed = fi.speed * 0.65;

      if (target) {
        var dx = target.x - fi.x;
        var dy = target.y - fi.y;
        var d = Math.hypot(dx, dy);
        if (d > 26) {
          desiredAngle = Math.atan2(dy, dx);
          moveSpeed = fi.speed * (d > 110 ? 1.75 : 1.12);
        } else {
          desiredAngle = Math.atan2(dy, dx) + Math.PI * 0.55;
          moveSpeed = fi.speed * 0.85;
        }
      } else {
        var pad = 54;
        if (fi.x < pad || fi.x > width - pad || fi.y < 96 || fi.y > height - 60) {
          desiredAngle = Math.atan2(height * 0.52 - fi.y, width * 0.5 - fi.x);
        }
      }

      var diff = desiredAngle - fi.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      fi.angle += diff * Math.min(1, dt * 3.2);
      fi.x += Math.cos(fi.angle) * moveSpeed * dt;
      fi.y += Math.sin(fi.angle) * moveSpeed * dt;
    }

    // Sparkles
    for (var s = sparkles.length - 1; s >= 0; s--) {
      var sp = sparkles[s];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      sp.life -= dt;
      if (sp.life <= 0) sparkles.splice(s, 1);
    }

    // Frog or dragonfly visitor
    if (visitor) {
      if (visitor.kind === 'frog') {
        visitor.life -= dt;
        visitor.blinkTimer -= dt;
        if (visitor.blinkTimer < -0.15) visitor.blinkTimer = 1.9 + Math.random() * 1.4;
        if (visitor.life <= 0) {
          visitor = null;
          nextVisitorIn = 7 + Math.random() * 6;
        }
      } else {
        visitor.age += dt;
        visitor.wingPhase += dt * 38;
        var t = visitor.age / visitor.duration;
        if (t < 0.35) {
          visitor.x += (visitor.tx - visitor.x) * Math.min(1, dt * (2.6 + t / 0.35));
          visitor.y += (visitor.ty - visitor.y) * Math.min(1, dt * (2.6 + t / 0.35));
        } else if (t < 0.65) {
          visitor.x += Math.sin(nowSec * 3.2) * 14 * dt;
          visitor.y += Math.cos(nowSec * 4.4) * 10 * dt;
        } else {
          visitor.x += (visitor.endX - visitor.x) * Math.min(1, dt * 2.2);
          visitor.y += (visitor.endY - visitor.y) * Math.min(1, dt * 2.2);
        }
        if (visitor.age >= visitor.duration) {
          visitor = null;
          nextVisitorIn = 7 + Math.random() * 6;
        }
      }
    } else {
      nextVisitorIn -= dt;
      if (nextVisitorIn <= 0) spawnVisitor();
    }
  }

  function drawBackground(nowSec) {
    // Rich deep glossy pond water gradient
    var grad = ctx.createRadialGradient(
      width * 0.44, height * 0.30, 26,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.78
    );
    if (isNight) {
      grad.addColorStop(0, '#4482a3');
      grad.addColorStop(0.45, '#265474');
      grad.addColorStop(1, '#132a40');
    } else {
      grad.addColorStop(0, '#a6eef4');
      grad.addColorStop(0.42, '#50b6cf');
      grad.addColorStop(1, '#266f8f');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Submerged smooth rounded pebbles on the pond bed for 2.5D depth
    ctx.save();
    for (var p = 0; p < bedPebbles.length; p++) {
      var pb = bedPebbles[p];
      ctx.save();
      ctx.translate(pb.nx * width, pb.ny * height);
      ctx.rotate(pb.rot);
      ctx.fillStyle = isNight ? 'rgba(20, 48, 66, 0.36)' : 'rgba(28, 94, 114, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, pb.rx, pb.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? 'rgba(130, 194, 218, 0.08)' : 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(-pb.rx * 0.22, -pb.ry * 0.22, pb.rx * 0.48, pb.ry * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Soft glowing dappled caustics drifting gently
    ctx.save();
    ctx.globalAlpha = isNight ? 0.09 : 0.18;
    ctx.fillStyle = isNight ? '#d6f0ff' : '#ffffff';
    for (var i = 0; i < 4; i++) {
      var cx = width * (0.18 + i * 0.22) + Math.sin(nowSec * 0.35 + i) * 20;
      var cy = height * (0.24 + (i % 2) * 0.46) + Math.cos(nowSec * 0.4 + i) * 16;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 26, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glossy diagonal sky sheen sweeping softly across the pond
    ctx.save();
    var sheen = ctx.createLinearGradient(0, 0, width * 0.85, height * 0.75);
    sheen.addColorStop(0, isNight ? 'rgba(210, 236, 255, 0.12)' : 'rgba(255, 255, 255, 0.26)');
    sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // Soft sculpted mossy boulders tucked in the far corners
    drawCornerStone(4, 8, 52, isNight ? '#2b474f' : '#65996f', isNight ? '#44686e' : '#96c993');
    drawCornerStone(width - 4, 12, 46, isNight ? '#2d4951' : '#70a677', isNight ? '#4a7074' : '#a8d99a');
    drawCornerStone(6, height - 8, 50, isNight ? '#27424a' : '#5e9268', isNight ? '#3f6268' : '#8ec28b');
    drawCornerStone(width - 4, height - 6, 58, isNight ? '#2a454d' : '#689d72', isNight ? '#44676b' : '#9cd094');
  }

  function drawCornerStone(x, y, r, shade, light) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 28, 36, 0.22)';
    ctx.beginPath(); ctx.arc(x, y + 6, r + 2, 0, Math.PI * 2); ctx.fill();
    var g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r);
    g.addColorStop(0, light);
    g.addColorStop(1, shade);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 3D-looking raised water ripple: outer shadow trough + bright glossy specular crest!
  function drawRipple3D(rp) {
    ctx.save();
    // 1. Dark recessed shadow trough outside/below wave
    ctx.strokeStyle = isNight
      ? 'rgba(8, 24, 38, ' + (rp.alpha * 0.55) + ')'
      : 'rgba(18, 86, 112, ' + (rp.alpha * 0.42) + ')';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y + 1.8, rp.r + 2.2, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Main raised translucent ridge
    ctx.strokeStyle = isNight
      ? 'rgba(180, 226, 250, ' + (rp.alpha * 0.65) + ')'
      : 'rgba(225, 252, 255, ' + (rp.alpha * 0.72) + ')';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Crisp bright specular top-left highlight arc
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (rp.alpha * 0.92) + ')';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, Math.max(1, rp.r - 1), Math.PI * 0.92, Math.PI * 1.92);
    ctx.stroke();

    // 4. Soft trailing inner echo wave
    if (rp.r > 26) {
      var ir = rp.r - 18;
      ctx.strokeStyle = isNight
        ? 'rgba(16, 42, 62, ' + (rp.alpha * 0.34) + ')'
        : 'rgba(20, 92, 118, ' + (rp.alpha * 0.24) + ')';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y + 1.2, ir + 1.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (rp.alpha * 0.56) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, ir, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFish(fi) {
    ctx.save();
    ctx.translate(fi.x, fi.y);
    ctx.rotate(fi.angle);

    var wag = Math.sin(fi.phase) * 0.3;
    var s = fi.size;

    // Deep soft floor shadow displaced below fish
    ctx.save();
    ctx.translate(-2, 10);
    ctx.fillStyle = 'rgba(8, 28, 40, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.12, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Flowing translucent tail fin
    ctx.save();
    ctx.translate(-s * 0.88, 0);
    ctx.rotate(wag);
    ctx.fillStyle = fi.spot;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-s * 0.72, -s * 0.58, -s * 1.0, -s * 0.42);
    ctx.quadraticCurveTo(-s * 0.55, 0, -s * 1.0, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.72, s * 0.58, 0, 0);
    ctx.fill();
    ctx.restore();

    // Side fins
    ctx.fillStyle = fi.spot;
    ctx.globalAlpha = 0.78;
    ctx.beginPath(); ctx.ellipse(s * 0.12, -s * 0.48, s * 0.36, s * 0.17, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.12, s * 0.48, s * 0.36, s * 0.17, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // 2.5D shaded koi body
    var bg = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
    bg.addColorStop(0, fi.body);
    bg.addColorStop(1, fi.shade);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.06, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pearly koi pattern + dorsal highlight
    ctx.fillStyle = fi.spot;
    ctx.beginPath();
    ctx.ellipse(s * 0.18, -s * 0.1, s * 0.38, s * 0.22, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(s * 0.25, -s * 0.2, s * 0.48, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy eyes
    ctx.fillStyle = '#33241d';
    ctx.beginPath();
    ctx.arc(s * 0.62, -s * 0.22, 2.0, 0, Math.PI * 2);
    ctx.arc(s * 0.62, s * 0.22, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s * 0.66, -s * 0.25, 0.7, 0, Math.PI * 2);
    ctx.arc(s * 0.66, s * 0.19, 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLilyBud(bud, nowSec) {
    var bob = Math.sin(nowSec * 1.65 + bud.bobPhase) * 2.4;
    var scale = 1 + Math.sin(bud.wobble * Math.PI * 2) * 0.08 * bud.wobble;

    ctx.save();
    ctx.translate(bud.x, bud.y + bob);
    ctx.scale(scale, scale);

    // Deep soft water drop shadow
    ctx.fillStyle = 'rgba(8, 28, 38, 0.28)';
    ctx.beginPath();
    ctx.arc(2, 8, bud.padR + 1, 0, Math.PI * 2);
    ctx.fill();

    // 2.5D thick lily pad rim underside
    ctx.save();
    ctx.rotate(bud.rot);
    ctx.fillStyle = isNight ? '#28563c' : '#3d824b';
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.arc(0, 3, bud.padR, 0.28, Math.PI * 2 - 0.28);
    ctx.closePath();
    ctx.fill();

    // Top shaded lily leaf surface
    var pg = ctx.createRadialGradient(-bud.padR * 0.3, -bud.padR * 0.3, 4, 0, 0, bud.padR);
    pg.addColorStop(0, isNight ? '#69b07d' : '#a8e88d');
    pg.addColorStop(1, isNight ? '#3d7854' : '#4fa25d');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, bud.padR, 0.28, Math.PI * 2 - 0.28);
    ctx.closePath();
    ctx.fill();

    // Soft leaf veins
    ctx.strokeStyle = isNight ? 'rgba(170, 232, 185, 0.35)' : 'rgba(220, 255, 200, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.72, 0);
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.45, -bud.padR * 0.55);
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.45, bud.padR * 0.55);
    ctx.stroke();
    ctx.restore();

    // Warm radiant bloom glow behind opening lotus
    if (bud.openAmt > 0.14) {
      var gg = ctx.createRadialGradient(0, 0, 4, 0, 0, bud.padR * (0.7 + bud.openAmt * 0.6));
      gg.addColorStop(0, bud.colorLight);
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = bud.openAmt * (isNight ? 0.58 : 0.38);
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(0, 0, bud.padR * (0.7 + bud.openAmt * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Layered 2.5D lotus petals (outer shaded row + inner bright highlight row)
    var open = bud.openAmt;
    var outerCount = 6;
    var reach = 4 + open * 13;
    var pLen = 11 + open * 11;
    var pWid = 7 + open * 4;

    for (var p = 0; p < outerCount; p++) {
      var ang = (Math.PI * 2 * p) / outerCount + open * 0.25;
      ctx.save();
      ctx.rotate(ang);
      var lg = ctx.createLinearGradient(reach - pLen * 0.5, 0, reach + pLen * 0.5, 0);
      lg.addColorStop(0, bud.colorDeep);
      lg.addColorStop(0.55, bud.colorMid);
      lg.addColorStop(1, bud.colorLight);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(reach, 0, pLen * 0.55, pWid * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (open > 0.22) {
      for (var ip = 0; ip < 6; ip++) {
        var iang = (Math.PI * 2 * ip) / 6 + 0.52 + open * 0.25;
        ctx.save();
        ctx.rotate(iang);
        ctx.fillStyle = bud.colorLight;
        ctx.beginPath();
        ctx.ellipse(reach * 0.62, 0, pLen * 0.38, pWid * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Glowing golden center
      var cg = ctx.createRadialGradient(-1, -1, 1, 0, 0, 4 + open * 6);
      cg.addColorStop(0, '#fffce0');
      cg.addColorStop(0.6, '#ffe06b');
      cg.addColorStop(1, '#e89c2e');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, 3 + open * 5.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Shaded plump closed bud
      var bg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 9);
      bg.addColorStop(0, bud.colorLight);
      bg.addColorStop(0.6, bud.colorMid);
      bg.addColorStop(1, bud.colorDeep);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawVisitor(v) {
    if (v.kind === 'frog') {
      var pad = buds[v.padIdx];
      if (!pad) return;
      var alpha = Math.min(1, v.life * 1.4, (v.maxLife - v.life) * 2.2);
      var blink = v.blinkTimer < 0;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(pad.x + 12, pad.y - 6);

      ctx.fillStyle = 'rgba(12,38,24,0.24)';
      ctx.beginPath(); ctx.ellipse(0, 8, 12, 5, 0, 0, Math.PI * 2); ctx.fill();

      var fg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
      fg.addColorStop(0, '#a6ea88');
      fg.addColorStop(1, '#4d9646');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#dcf2bd';
      ctx.beginPath(); ctx.ellipse(0, 4.5, 7.5, 4.8, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#6ec25c';
      ctx.beginPath(); ctx.arc(-6, -8.5, 5.2, 0, Math.PI * 2); ctx.arc(6, -8.5, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = blink ? '#589e4b' : '#fffdf5';
      ctx.beginPath(); ctx.arc(-6, -8.5, 3.4, 0, Math.PI * 2); ctx.arc(6, -8.5, 3.4, 0, Math.PI * 2); ctx.fill();
      if (!blink) {
        ctx.fillStyle = '#243526';
        ctx.beginPath(); ctx.arc(-6, -8.5, 1.7, 0, Math.PI * 2); ctx.arc(6, -8.5, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else {
      var flap = Math.sin(v.wingPhase) * 0.25;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(Math.sin(v.age * 2) * 0.2);

      // Soft translucent iridescent wings
      ctx.fillStyle = isNight ? 'rgba(202, 246, 255, 0.72)' : 'rgba(255, 255, 255, 0.82)';
      ctx.save(); ctx.rotate(flap);
      ctx.beginPath(); ctx.ellipse(-11, -4, 13, 4.2, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11, -4, 13, 4.2, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.rotate(-flap);
      ctx.beginPath(); ctx.ellipse(-9, 4, 10.5, 3.4, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9, 4, 10.5, 3.4, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#6fe6d6';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 14); ctx.stroke();

      ctx.fillStyle = '#2d8b8c';
      ctx.beginPath(); ctx.arc(0, -10, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function render(nowSec) {
    drawBackground(nowSec);

    // 3D raised ripples
    for (var i = 0; i < ripples.length; i++) {
      drawRipple3D(ripples[i]);
    }

    // Friendly 2.5D fish swimming underneath
    for (var f = 0; f < fish.length; f++) {
      drawFish(fish[f]);
    }

    // 5 floating lily pads with layered blooms
    for (var b = 0; b < buds.length; b++) {
      drawLilyBud(buds[b], nowSec);
    }

    if (visitor) drawVisitor(visitor);

    // Arcing splash droplets with shadows!
    for (var d = 0; d < splashDrops.length; d++) {
      var dr = splashDrops[d];
      ctx.fillStyle = 'rgba(12, 48, 66, 0.2)';
      ctx.beginPath(); ctx.arc(dr.x, dr.y + 3, dr.size * 0.75, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = isNight ? 'rgba(218, 246, 255, 0.88)' : 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath(); ctx.arc(dr.x, dr.y - dr.z * 0.55, dr.size, 0, Math.PI * 2); ctx.fill();
    }

    // Soft sparkles
    for (var s = 0; s < sparkles.length; s++) {
      var sp = sparkles[s];
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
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

  function getPointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e) {
    if (!running) return;
    isPointerDown = true;
    var p = getPointerPos(e);
    var now = performance.now();
    if (now - lastTapTime < 75) return;
    lastTapTime = now;
    spawnRipple(p.x, p.y, true);
  }

  function onPointerMove(e) {
    if (!running || !isPointerDown) return;
    var now = performance.now();
    if (now - lastDragRipple < 185) return;
    lastDragRipple = now;
    var p = getPointerPos(e);
    spawnRipple(p.x, p.y, false);
  }

  function onPointerUp() {
    isPointerDown = false;
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerUp);
    window.addEventListener('resize', function () {
      if (running) resize();
    });
  }

  initBedPebbles();

  function start(state, nightMode, cb) {
    stateRef = state;
    isNight = Boolean(nightMode);
    callbacks = cb || null;
    running = true;
    lastTime = 0;
    roundCelebrating = false;
    ripples = [];
    splashDrops = [];
    sparkles = [];
    visitor = null;
    nextVisitorIn = 5.5 + Math.random() * 4;
    if (celebEl) celebEl.classList.add('hidden');
    if (hintEl && !hintDismissed) hintEl.classList.remove('fade-out');

    resize();
    initBuds();
    initFish();

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    isPointerDown = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (roundResetTimer) {
      clearTimeout(roundResetTimer);
      roundResetTimer = null;
    }
    if (celebEl) celebEl.classList.add('hidden');
  }

  function setNight(nightMode) {
    isNight = Boolean(nightMode);
  }

  global.GlowPond = {
    start: start,
    stop: stop,
    setNight: setNight
  };
})(window);
