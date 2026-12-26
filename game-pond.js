/* Game 1: Pond Ripples — gentle water rings, friendly fish, 5 lily buds, occasional frog or dragonfly */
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
  var sparkles = [];
  var buds = [];
  var fish = [];
  var target = null; // { x, y, life }
  var roundCelebrating = false;
  var roundResetTimer = null;
  var lastTapTime = 0;
  var lastDragRipple = 0;
  var hintDismissed = false;

  // Occasional visitor: frog or dragonfly
  var visitor = null;
  var nextVisitorIn = 6.5;

  // Balanced normalized coordinates for 5 lily buds (clear of top bar & easy for one hand)
  var BUD_SPOTS = [
    { nx: 0.28, ny: 0.28, r: 30, rot: -0.6 },
    { nx: 0.72, ny: 0.30, r: 28, rot: 0.9 },
    { nx: 0.50, ny: 0.49, r: 33, rot: 2.1 },
    { nx: 0.26, ny: 0.70, r: 30, rot: -1.7 },
    { nx: 0.73, ny: 0.71, r: 31, rot: 0.4 }
  ];

  var BLOOM_COLORS = [
    ['#ffd1e2', '#f79ab9'],
    ['#fff0c2', '#ffd175'],
    ['#ffe0ea', '#f4a2be'],
    ['#e6dcff', '#c2b0f5'],
    ['#ffd9c7', '#f5a989']
  ];

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    width = Math.max(240, rect.width || window.innerWidth);
    height = Math.max(360, rect.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Reposition existing buds gently to match size
    for (var i = 0; i < buds.length; i++) {
      var spot = BUD_SPOTS[i];
      buds[i].x = spot.nx * width;
      buds[i].y = spot.ny * height;
    }
  }

  function initBuds() {
    buds = [];
    for (var i = 0; i < BUD_SPOTS.length; i++) {
      var s = BUD_SPOTS[i];
      buds.push({
        id: i,
        x: s.nx * width,
        y: s.ny * height,
        padR: s.r,
        rot: s.rot,
        hits: 0, // 0 = closed bud, 1 = half open, 2 = full bloom
        openAmt: 0,
        targetOpen: 0,
        wobble: 0,
        bobPhase: i * 1.3,
        colorLight: BLOOM_COLORS[i][0],
        colorDeep: BLOOM_COLORS[i][1]
      });
    }
    renderBloomDots();
  }

  function initFish() {
    fish = [
      { x: width * 0.32, y: height * 0.56, angle: 0.4, speed: 52, size: 17, body: '#f8a567', spot: '#fff3de', phase: 0 },
      { x: width * 0.66, y: height * 0.44, angle: 2.5, speed: 46, size: 15, body: '#f48980', spot: '#ffe5d9', phase: 2.1 },
      { x: width * 0.48, y: height * 0.80, angle: -1.2, speed: 42, size: 13, body: '#ffd27a', spot: '#fff9e6', phase: 4.0 }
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
      maxR: Math.max(width, height) * 0.34,
      alpha: 0.78,
      hitBuds: {}
    });
    // Cap ripples so Redmi 13C 5G stays silky smooth
    if (ripples.length > 14) {
      ripples.shift();
    }

    target = { x: x, y: y, life: 3.4 };

    // Tiny soft water droplet sparkles
    for (var i = 0; i < 4; i++) {
      var a = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
      sparkles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * (18 + Math.random() * 24),
        vy: Math.sin(a) * (18 + Math.random() * 24),
        life: 0.65,
        maxLife: 0.65,
        size: 2.5 + Math.random() * 2,
        color: '#fffdf2'
      });
    }

    if (withSound) {
      var pitch = 1 - Math.max(0, Math.min(1, y / height));
      global.GlowAudio.playWaterChime(pitch);
    }

    if (!hintDismissed && hintEl) {
      hintDismissed = true;
      hintEl.classList.add('fade-out');
    }
  }

  function spawnBloomBurst(x, y, color) {
    for (var i = 0; i < 12; i++) {
      var a = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      var spd = 28 + Math.random() * 44;
      sparkles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.95,
        maxLife: 0.95,
        size: 3.5 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#fff6cf' : color
      });
    }
  }

  function spawnVisitor() {
    if (buds.length === 0) return;
    if (Math.random() < 0.52) {
      // Friendly little frog sits on a lily pad
      var bud = buds[Math.floor(Math.random() * buds.length)];
      visitor = {
        kind: 'frog',
        x: bud.x + 10,
        y: bud.y - 6,
        padIdx: bud.id,
        life: 5.5,
        maxLife: 5.5,
        blinkTimer: 1.8
      };
      global.GlowAudio.playFrogPlop();
    } else {
      // Shimmering dragonfly glides gracefully from one side to the other
      var fromLeft = Math.random() > 0.5;
      var hoverBud = buds[Math.floor(Math.random() * buds.length)];
      visitor = {
        kind: 'dragonfly',
        x: fromLeft ? -30 : width + 30,
        y: height * (0.25 + Math.random() * 0.45),
        tx: hoverBud.x,
        ty: hoverBud.y,
        endX: fromLeft ? width + 40 : -40,
        endY: height * (0.2 + Math.random() * 0.5),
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
      var niceName = reward.type === 'lantern' ? 'lantern' : reward.type;
      text = 'Added a ' + niceName + ' to your garden';
      if (callbacks && callbacks.onReward) {
        callbacks.onReward(reward);
      }
    } else {
      // Garden already holds the gentle limit of 20 decorations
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
    // Ripples expand and nudge lily buds
    for (var i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      rp.r += 118 * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.72;

      if (!roundCelebrating) {
        for (var b = 0; b < buds.length; b++) {
          var bud = buds[b];
          if (bud.hits >= 2 || rp.hitBuds[bud.id]) continue;
          var dist = Math.hypot(rp.x - bud.x, rp.y - bud.y);
          if (Math.abs(dist - rp.r) < 16) {
            rp.hitBuds[bud.id] = true;
            bud.hits += 1;
            bud.targetOpen = bud.hits === 1 ? 0.48 : 1.0;
            bud.wobble = 1.0;
            renderBloomDots();

            if (bud.hits === 2) {
              global.GlowAudio.playLilyBloom();
              spawnBloomBurst(bud.x, bud.y, bud.colorDeep);
              // Check if all 5 bloomed
              var allFull = true;
              for (var k = 0; k < buds.length; k++) {
                if (buds[k].hits < 2) { allFull = false; break; }
              }
              if (allFull) completeRound();
            }
          }
        }
      }

      if (rp.r >= rp.maxR) {
        ripples.splice(i, 1);
      }
    }

    // Smooth bud opening & wobble
    for (var j = 0; j < buds.length; j++) {
      var bd = buds[j];
      bd.openAmt += (bd.targetOpen - bd.openAmt) * Math.min(1, dt * 4.2);
      bd.wobble = Math.max(0, bd.wobble - dt * 2.2);
    }

    // Target decay
    if (target) {
      target.life -= dt;
      if (target.life <= 0) target = null;
    }

    // Fish swim gently toward finger (or drift peacefully)
    for (var f = 0; f < fish.length; f++) {
      var fi = fish[f];
      fi.phase += dt * 7.2;

      var desiredAngle = fi.angle + Math.sin(nowSec * 0.6 + f * 2) * 0.25;
      var moveSpeed = fi.speed * 0.65;

      if (target) {
        var dx = target.x - fi.x;
        var dy = target.y - fi.y;
        var d = Math.hypot(dx, dy);
        if (d > 24) {
          desiredAngle = Math.atan2(dy, dx);
          moveSpeed = fi.speed * (d > 110 ? 1.75 : 1.1);
        } else {
          // Gentle circle near finger
          desiredAngle = Math.atan2(dy, dx) + Math.PI * 0.55;
          moveSpeed = fi.speed * 0.85;
        }
      } else {
        // Softly steer away from pond edges
        var pad = 54;
        if (fi.x < pad || fi.x > width - pad || fi.y < 100 || fi.y > height - 60) {
          desiredAngle = Math.atan2(height * 0.52 - fi.y, width * 0.5 - fi.x);
        }
      }

      var diff = desiredAngle - fi.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      fi.angle += diff * Math.min(1, dt * 3.1);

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

    // Occasional frog or dragonfly visitor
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
          var p1 = t / 0.35;
          visitor.x += (visitor.tx - visitor.x) * Math.min(1, dt * (2.6 + p1));
          visitor.y += (visitor.ty - visitor.y) * Math.min(1, dt * (2.6 + p1));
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
      if (nextVisitorIn <= 0) {
        spawnVisitor();
      }
    }
  }

  function drawBackground(nowSec) {
    var grad = ctx.createRadialGradient(
      width * 0.45, height * 0.32, 30,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.72
    );
    if (isNight) {
      grad.addColorStop(0, '#366987');
      grad.addColorStop(0.55, '#254a66');
      grad.addColorStop(1, '#1a3349');
    } else {
      grad.addColorStop(0, '#8dd6e3');
      grad.addColorStop(0.55, '#59b0c8');
      grad.addColorStop(1, '#3e8ca8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle soft dappled water caustic circles
    ctx.save();
    ctx.globalAlpha = isNight ? 0.08 : 0.14;
    ctx.fillStyle = isNight ? '#d8f1ff' : '#fffdf0';
    for (var i = 0; i < 4; i++) {
      var cx = width * (0.2 + i * 0.22) + Math.sin(nowSec * 0.35 + i) * 18;
      var cy = height * (0.24 + (i % 2) * 0.46) + Math.cos(nowSec * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 26, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Soft mossy stones framing the far corners of the pond screen
    var rimColor = isNight ? '#355059' : '#79ad7a';
    var rimLight = isNight ? '#446368' : '#96c98e';
    ctx.fillStyle = rimColor;
    ctx.beginPath(); ctx.arc(8, 12, 54, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(width - 6, height - 8, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rimLight;
    ctx.beginPath(); ctx.arc(width - 14, 18, 42, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, height - 10, 48, 0, Math.PI * 2); ctx.fill();
  }

  function drawFish(fi) {
    ctx.save();
    ctx.translate(fi.x, fi.y);
    ctx.rotate(fi.angle);

    var wag = Math.sin(fi.phase) * 0.28;
    var s = fi.size;

    // Soft shadow beneath fish
    ctx.save();
    ctx.translate(0, 6);
    ctx.fillStyle = 'rgba(10, 30, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.1, s * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tail fin
    ctx.save();
    ctx.translate(-s * 0.9, 0);
    ctx.rotate(wag);
    ctx.fillStyle = fi.spot;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-s * 0.7, -s * 0.55, -s * 0.95, -s * 0.4);
    ctx.quadraticCurveTo(-s * 0.55, 0, -s * 0.95, s * 0.4);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.55, 0, 0);
    ctx.fill();
    ctx.restore();

    // Side fins
    ctx.fillStyle = fi.spot;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(s * 0.1, -s * 0.45, s * 0.34, s * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s * 0.1, s * 0.45, s * 0.34, s * 0.16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Body
    ctx.fillStyle = fi.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.05, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cozy koi spot
    ctx.fillStyle = fi.spot;
    ctx.beginPath();
    ctx.ellipse(s * 0.18, -s * 0.08, s * 0.36, s * 0.22, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#382a24';
    ctx.beginPath();
    ctx.arc(s * 0.62, -s * 0.2, 1.8, 0, Math.PI * 2);
    ctx.arc(s * 0.62, s * 0.2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLilyBud(bud, nowSec) {
    var bob = Math.sin(nowSec * 1.6 + bud.bobPhase) * 2.5;
    var scale = 1 + Math.sin(bud.wobble * Math.PI * 2) * 0.07 * bud.wobble;

    ctx.save();
    ctx.translate(bud.x, bud.y + bob);
    ctx.scale(scale, scale);

    // Pad shadow
    ctx.fillStyle = 'rgba(10, 32, 42, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 5, bud.padR, 0, Math.PI * 2);
    ctx.fill();

    // Lily pad with cozy notch
    ctx.save();
    ctx.rotate(bud.rot);
    ctx.fillStyle = isNight ? '#44825b' : '#63b36e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, bud.padR, 0.28, Math.PI * 2 - 0.28);
    ctx.closePath();
    ctx.fill();

    // Soft leaf veins
    ctx.strokeStyle = isNight ? '#5fa374' : '#85cc83';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.7, 0);
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.45, -bud.padR * 0.55);
    ctx.moveTo(0, 0); ctx.lineTo(-bud.padR * 0.45, bud.padR * 0.55);
    ctx.stroke();
    ctx.restore();

    // Soft glow behind bloomed lily (especially magical at night!)
    if (bud.openAmt > 0.15) {
      ctx.save();
      ctx.globalAlpha = bud.openAmt * (isNight ? 0.45 : 0.28);
      ctx.fillStyle = bud.colorLight;
      ctx.beginPath();
      ctx.arc(0, 0, bud.padR * (0.65 + bud.openAmt * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lotus petals open smoothly from bud (0) -> half (0.48) -> full bloom (1)
    var open = bud.openAmt;
    var petalCount = 6;
    var reach = 4 + open * 13;
    var pLen = 10 + open * 10;
    var pWid = 6 + open * 4;

    for (var p = 0; p < petalCount; p++) {
      var ang = (Math.PI * 2 * p) / petalCount + open * 0.25;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = p % 2 === 0 ? bud.colorDeep : bud.colorLight;
      ctx.beginPath();
      ctx.ellipse(reach, 0, pLen * 0.55, pWid * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Warm golden flower center when opening
    if (open > 0.12) {
      ctx.fillStyle = '#ffe078';
      ctx.beginPath();
      ctx.arc(0, 0, 3 + open * 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cute closed bud tip
      ctx.fillStyle = bud.colorDeep;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bud.colorLight;
      ctx.beginPath();
      ctx.arc(-2, -2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawVisitor(v) {
    if (v.kind === 'frog') {
      var alpha = Math.min(1, v.life * 1.4, (v.maxLife - v.life) * 2.2);
      var blink = v.blinkTimer < 0;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(v.x, v.y);

      // Cute plump green body
      ctx.fillStyle = '#73be65';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Belly glow
      ctx.fillStyle = '#cfe8b0';
      ctx.beginPath();
      ctx.ellipse(0, 4, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes on top
      ctx.fillStyle = '#73be65';
      ctx.beginPath();
      ctx.arc(-6, -8, 5, 0, Math.PI * 2);
      ctx.arc(6, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = blink ? '#5a9c4e' : '#fffdf5';
      ctx.beginPath();
      ctx.arc(-6, -8, 3.2, 0, Math.PI * 2);
      ctx.arc(6, -8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (!blink) {
        ctx.fillStyle = '#243526';
        ctx.beginPath();
        ctx.arc(-6, -8, 1.6, 0, Math.PI * 2);
        ctx.arc(6, -8, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Shimmering dragonfly
      var flap = Math.sin(v.wingPhase) * 0.25;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(Math.sin(v.age * 2) * 0.2);

      // Translucent wings
      ctx.fillStyle = isNight ? 'rgba(202, 245, 255, 0.72)' : 'rgba(255, 255, 255, 0.78)';
      ctx.save();
      ctx.rotate(flap);
      ctx.beginPath(); ctx.ellipse(-10, -4, 12, 4, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -4, 12, 4, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.rotate(-flap);
      ctx.beginPath(); ctx.ellipse(-8, 4, 10, 3.2, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, 4, 10, 3.2, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Slender turquoise body
      ctx.strokeStyle = '#6fe2d4';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 14);
      ctx.stroke();

      ctx.fillStyle = '#389e9c';
      ctx.beginPath();
      ctx.arc(0, -10, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render(nowSec) {
    drawBackground(nowSec);

    // Draw expanding water ripples beneath fish & lilies
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      ctx.save();
      ctx.strokeStyle = isNight ? 'rgba(220, 244, 255, ' + rp.alpha + ')' : 'rgba(255, 253, 244, ' + rp.alpha + ')';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();

      if (rp.r > 24) {
        ctx.strokeStyle = isNight ? 'rgba(200, 236, 255, ' + (rp.alpha * 0.5) + ')' : 'rgba(255, 253, 244, ' + (rp.alpha * 0.5) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r - 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Friendly fish swim under the lily pads
    for (var f = 0; f < fish.length; f++) {
      drawFish(fish[f]);
    }

    // 5 lily buds
    for (var b = 0; b < buds.length; b++) {
      drawLilyBud(buds[b], nowSec);
    }

    // Frog or dragonfly visitor
    if (visitor) {
      drawVisitor(visitor);
    }

    // Soft water & bloom sparkles
    for (var s = 0; s < sparkles.length; s++) {
      var sp = sparkles[s];
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    var nowSec = ts / 1000;

    update(dt, nowSec);
    render(nowSec);
    rafId = requestAnimationFrame(loop);
  }

  function getPointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  var isPointerDown = false;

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
    if (now - lastDragRipple < 190) return;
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

  function start(state, nightMode, cb) {
    stateRef = state;
    isNight = Boolean(nightMode);
    callbacks = cb || null;
    running = true;
    lastTime = 0;
    roundCelebrating = false;
    ripples = [];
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
