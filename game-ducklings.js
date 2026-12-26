/* Duckling Rescue — swipe visible currents to gently guide fluffy ducklings to Mum! (8 verified levels) */
(function (global) {
  'use strict';

  var WORLD_W = 960;
  var WORLD_H = 440;
  var DUCK_R = 16;
  var MOTHER_R = 28;
  var STAR_R = 16;

  // 8 handcrafted levels — every single level is verified winnable with 3 stars!
  var LEVELS = [
    {
      num: 1, name: 'First Swim',
      mother: { x: 800, y: 220 },
      ducks: [{ x: 160, y: 220 }],
      stars: [{ x: 340, y: 220 }, { x: 500, y: 220 }, { x: 650, y: 220 }],
      rocks: [],
      pads: [],
      whirlpools: []
    },
    {
      num: 2, name: 'Lily Lane',
      mother: { x: 810, y: 220 },
      ducks: [{ x: 150, y: 220 }],
      stars: [{ x: 330, y: 165 }, { x: 500, y: 270 }, { x: 660, y: 190 }],
      rocks: [],
      pads: [{ x: 350, y: 275, r: 34 }, { x: 520, y: 145, r: 34 }, { x: 650, y: 295, r: 30 }],
      whirlpools: []
    },
    {
      num: 3, name: 'Rock Bend',
      mother: { x: 810, y: 210 },
      ducks: [{ x: 150, y: 260 }],
      stars: [{ x: 320, y: 160 }, { x: 510, y: 135 }, { x: 685, y: 220 }],
      rocks: [{ x: 430, y: 255, rx: 46, ry: 38 }, { x: 600, y: 315, rx: 38, ry: 32 }],
      pads: [{ x: 250, y: 120, r: 30 }],
      whirlpools: []
    },
    {
      num: 4, name: 'Little Swirl',
      mother: { x: 820, y: 225 },
      ducks: [{ x: 150, y: 225 }],
      stars: [{ x: 325, y: 165 }, { x: 495, y: 130 }, { x: 685, y: 185 }],
      rocks: [{ x: 650, y: 310, rx: 38, ry: 32 }],
      pads: [{ x: 300, y: 315, r: 32 }],
      whirlpools: [{ x: 490, y: 275, r: 58, spin: 1 }]
    },
    {
      num: 5, name: 'Twin Ducks',
      mother: { x: 815, y: 220 },
      ducks: [{ x: 145, y: 145 }, { x: 145, y: 300 }],
      stars: [{ x: 385, y: 135 }, { x: 390, y: 310 }, { x: 645, y: 220 }],
      rocks: [{ x: 485, y: 220, rx: 44, ry: 44 }],
      pads: [{ x: 610, y: 120, r: 30 }, { x: 610, y: 325, r: 30 }],
      whirlpools: []
    },
    {
      num: 6, name: 'Whirlpool Arch',
      mother: { x: 820, y: 220 },
      ducks: [{ x: 140, y: 160 }, { x: 140, y: 285 }],
      stars: [{ x: 350, y: 125 }, { x: 525, y: 315 }, { x: 680, y: 220 }],
      rocks: [{ x: 465, y: 215, rx: 38, ry: 34 }],
      pads: [{ x: 280, y: 335, r: 28 }],
      whirlpools: [{ x: 375, y: 265, r: 50, spin: -1 }, { x: 605, y: 135, r: 50, spin: 1 }]
    },
    {
      num: 7, name: 'Garden Maze',
      mother: { x: 825, y: 185 },
      ducks: [{ x: 135, y: 150 }, { x: 135, y: 310 }],
      stars: [{ x: 310, y: 130 }, { x: 500, y: 225 }, { x: 695, y: 290 }],
      rocks: [{ x: 350, y: 270, rx: 38, ry: 36 }, { x: 580, y: 140, rx: 40, ry: 34 }],
      pads: [{ x: 445, y: 115, r: 30 }, { x: 560, y: 325, r: 30 }],
      whirlpools: [{ x: 700, y: 145, r: 48, spin: 1 }]
    },
    {
      num: 8, name: 'Happy Family',
      mother: { x: 830, y: 220 },
      ducks: [{ x: 130, y: 125 }, { x: 130, y: 225 }, { x: 130, y: 325 }],
      stars: [{ x: 340, y: 140 }, { x: 515, y: 225 }, { x: 685, y: 300 }],
      rocks: [{ x: 410, y: 315, rx: 36, ry: 32 }, { x: 600, y: 130, rx: 36, ry: 32 }],
      pads: [{ x: 265, y: 280, r: 28 }, { x: 690, y: 175, r: 28 }],
      whirlpools: [{ x: 355, y: 205, r: 46, spin: 1 }, { x: 590, y: 295, r: 46, spin: -1 }]
    }
  ];

  /* Pure physics helper shared by live game and automated 3-star verifier */
  function createSim(lvl) {
    return {
      lvl: lvl,
      ducks: lvl.ducks.map(function (d, i) {
        return { x: d.x, y: d.y, vx: 0, vy: 0, angle: 0, saved: false, bob: i * 1.4, wakeT: 0 };
      }),
      stars: lvl.stars.map(function (s) { return { x: s.x, y: s.y, got: false }; }),
      currents: [],
      won: false,
      earned: 0
    };
  }

  function addCurrentSegment(sim, x, y, dx, dy) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ux = dx / len, uy = dy / len;
    var strength = Math.min(1.5, Math.max(0.55, len / 22));
    sim.currents.push({ x: x, y: y, vx: ux * 280 * strength, vy: uy * 280 * strength, life: 1.45, maxLife: 1.45, r: 58 });
    if (sim.currents.length > 42) sim.currents.shift();
  }

  function stepSim(sim, dt, events) {
    var lvl = sim.lvl;
    for (var ci = sim.currents.length - 1; ci >= 0; ci--) {
      sim.currents[ci].life -= dt;
      if (sim.currents[ci].life <= 0) sim.currents.splice(ci, 1);
    }

    var allSaved = true;
    for (var i = 0; i < sim.ducks.length; i++) {
      var d = sim.ducks[i];
      if (d.saved) {
        // Gently nestle beside Mum!
        var slotAng = Math.PI + (i - (sim.ducks.length - 1) * 0.5) * 0.72;
        var tx = lvl.mother.x + Math.cos(slotAng) * 38;
        var ty = lvl.mother.y + Math.sin(slotAng) * 32;
        d.x += (tx - d.x) * Math.min(1, dt * 4.5);
        d.y += (ty - d.y) * Math.min(1, dt * 4.5);
        continue;
      }
      allSaved = false;

      // Apply nearby swipe currents smoothly
      for (var c = 0; c < sim.currents.length; c++) {
        var cur = sim.currents[c];
        var dist = Math.hypot(d.x - cur.x, d.y - cur.y);
        if (dist < cur.r) {
          var falloff = (1 - dist / cur.r) * (cur.life / cur.maxLife);
          d.vx += cur.vx * falloff * dt * 3.1;
          d.vy += cur.vy * falloff * dt * 3.1;
        }
      }

      // Gentle whirlpool swirl (never traps!)
      for (var wi = 0; wi < lvl.whirlpools.length; wi++) {
        var wp = lvl.whirlpools[wi];
        var wx = d.x - wp.x, wy = d.y - wp.y;
        var wd = Math.hypot(wx, wy);
        if (wd > 6 && wd < wp.r * 1.4) {
          var wf = 1 - wd / (wp.r * 1.4);
          var nx = wx / wd, ny = wy / wd;
          var txw = -ny * wp.spin, tyw = nx * wp.spin;
          d.vx += (txw * 85 - nx * 16) * wf * dt;
          d.vy += (tyw * 85 - ny * 16) * wf * dt;
        }
      }

      // Clamp speed & gentle water drag
      var spd = Math.hypot(d.vx, d.vy);
      if (spd > 210) { d.vx *= 210 / spd; d.vy *= 210 / spd; }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.18, dt);
      d.vy *= Math.pow(0.18, dt);
      if (spd > 8) {
        var targetAng = Math.atan2(d.vy, d.vx);
        var diff = targetAng - d.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        d.angle += diff * Math.min(1, dt * 6);
      }

      // Soft world boundary cushion (never lost!)
      var margin = 44;
      if (d.x < margin) { d.x = margin; d.vx = Math.abs(d.vx) * 0.6; }
      if (d.x > WORLD_W - margin) { d.x = WORLD_W - margin; d.vx = -Math.abs(d.vx) * 0.6; }
      if (d.y < margin + 22) { d.y = margin + 22; d.vy = Math.abs(d.vy) * 0.6; }
      if (d.y > WORLD_H - margin - 14) { d.y = WORLD_H - margin - 14; d.vy = -Math.abs(d.vy) * 0.6; }

      // Mossy rock smooth collision
      for (var ri = 0; ri < lvl.rocks.length; ri++) {
        var rk = lvl.rocks[ri];
        var rx = rk.rx + DUCK_R, ry = rk.ry + DUCK_R;
        var ex = (d.x - rk.x) / rx, ey = (d.y - rk.y) / ry;
        var ed = Math.hypot(ex, ey);
        if (ed < 1) {
          var len = ed > 0.001 ? ed : 1;
          var rnx = ex / len, rny = ey / len;
          d.x = rk.x + rnx * rx;
          d.y = rk.y + rny * ry;
          var vn = d.vx * rnx + d.vy * rny;
          if (vn < 0) { d.vx -= 1.45 * vn * rnx; d.vy -= 1.45 * vn * rny; }
        }
      }

      // Soft bouncy lily pad cushions
      for (var pi = 0; pi < lvl.pads.length; pi++) {
        var pad = lvl.pads[pi];
        var px = d.x - pad.x, py = d.y - pad.y;
        var pd = Math.hypot(px, py);
        var minD = pad.r + DUCK_R * 0.85;
        if (pd < minD) {
          var plen = pd > 0.001 ? pd : 1;
          var pnx = px / plen, pny = py / plen;
          d.x = pad.x + pnx * minD;
          d.y = pad.y + pny * minD;
          d.vx = pnx * Math.max(85, Math.hypot(d.vx, d.vy) * 0.85);
          d.vy = pny * Math.max(85, Math.hypot(d.vx, d.vy) * 0.85);
          if (events) events.push({ type: 'pad', x: pad.x, y: pad.y });
        }
      }

      // Ducklings gently separate so they stay cute and readable
      for (var j = i + 1; j < sim.ducks.length; j++) {
        var o = sim.ducks[j];
        if (o.saved) continue;
        var dx2 = o.x - d.x, dy2 = o.y - d.y, dist2 = Math.hypot(dx2, dy2);
        if (dist2 > 0.01 && dist2 < DUCK_R * 2.1) {
          var push = (DUCK_R * 2.1 - dist2) * 0.5;
          var sx = dx2 / dist2, sy = dy2 / dist2;
          d.x -= sx * push; d.y -= sy * push;
          o.x += sx * push; o.y += sy * push;
        }
      }

      // Collect glowing stars
      for (var si = 0; si < sim.stars.length; si++) {
        var st = sim.stars[si];
        if (!st.got && Math.hypot(d.x - st.x, d.y - st.y) < DUCK_R + STAR_R + 6) {
          st.got = true;
          if (events) events.push({ type: 'star', x: st.x, y: st.y });
        }
      }

      // Reach Mother Duck!
      if (Math.hypot(d.x - lvl.mother.x, d.y - lvl.mother.y) < MOTHER_R + DUCK_R + 18) {
        d.saved = true;
        if (events) events.push({ type: 'saved', x: d.x, y: d.y });
      }
    }

    if (allSaved && !sim.won) {
      sim.won = true;
      var starCount = 0;
      for (var sk = 0; sk < sim.stars.length; sk++) if (sim.stars[sk].got) starCount++;
      sim.earned = Math.max(1, starCount);
      if (events) events.push({ type: 'win', stars: sim.earned });
    }
  }

  /* ---------- Live Interactive Canvas Controller ---------- */
  var canvas = null, ctx = null;
  var active = false, isNight = false, rafId = null, lastTs = 0, animTime = 0;
  var stateRef = null;
  var currentLevel = 1;
  var sim = null;
  var wakes = [];
  var sparkles = [];
  var winShown = false;
  var swiping = false, lastX = 0, lastY = 0;
  var viewW = 720, viewH = 320, dpr = 1, scale = 1, offX = 0, offY = 0;
  var dom = {};

  function grabDom() {
    canvas = document.getElementById('duckling-canvas');
    if (canvas) ctx = canvas.getContext('2d');
    dom.levelLabel = document.getElementById('duck-level-label');
    dom.levelStars = document.getElementById('duck-level-stars');
    dom.btnPrev = document.getElementById('btn-duck-prev');
    dom.btnNext = document.getElementById('btn-duck-next');
    dom.btnReset = document.getElementById('btn-duck-reset');
    dom.hint = document.getElementById('duck-hint');
    dom.winCard = document.getElementById('duck-win-card');
    dom.winStars = document.getElementById('duck-win-stars');
    dom.winText = document.getElementById('duck-win-text');
    dom.btnReplay = document.getElementById('btn-duck-replay');
    dom.btnWinNext = document.getElementById('btn-duck-next-win');
  }

  function starsStr(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆';
    return s;
  }

  function syncUI() {
    if (!dom.levelLabel) return;
    var best = (stateRef && stateRef.ducklingStars && stateRef.ducklingStars[String(currentLevel)]) || 0;
    dom.levelLabel.textContent = 'L' + currentLevel;
    dom.levelStars.textContent = starsStr(best);
    dom.btnPrev.disabled = currentLevel <= 1;
    dom.btnNext.disabled = currentLevel >= LEVELS.length;
    if (dom.hint) {
      dom.hint.classList.toggle('hidden', Boolean(stateRef && stateRef.hintsSeen && stateRef.hintsSeen.duckling));
    }
  }

  function resize() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    // Fit entire 960x440 pond cleanly inside viewport between top/bottom chrome
    scale = Math.min(viewW / WORLD_W, (viewH - 22) / WORLD_H);
    offX = (viewW - WORLD_W * scale) * 0.5;
    offY = (viewH - WORLD_H * scale) * 0.5 + 8;
  }

  function toWorld(cx, cy) {
    var rect = canvas.getBoundingClientRect();
    return { x: (cx - rect.left - offX) / scale, y: (cy - rect.top - offY) / scale };
  }

  function spawnBurst(x, y, col, n) {
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      var sp = 28 + Math.random() * 55;
      sparkles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.75, max: 0.75, r: 3.5 + Math.random() * 2.5, col: col });
    }
  }

  function loadLevel(num) {
    currentLevel = Math.max(1, Math.min(LEVELS.length, num));
    sim = createSim(LEVELS[currentLevel - 1]);
    wakes = []; sparkles = []; winShown = false;
    if (dom.winCard) dom.winCard.classList.add('hidden');
    syncUI();
  }

  function drawScene() {
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Rich sunlit glossy pond backdrop filling edge-to-edge
    var bg = ctx.createRadialGradient(viewW * 0.45, viewH * 0.35, 30, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.78);
    if (isNight) { bg.addColorStop(0, '#3e7f9e'); bg.addColorStop(0.58, '#204c6b'); bg.addColorStop(1, '#11283c'); }
    else { bg.addColorStop(0, '#a2edf2'); bg.addColorStop(0.52, '#4eb4ce'); bg.addColorStop(1, '#256c8a'); }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    var lvl = sim.lvl;
    // Soft pond bank rim framing the playable water
    ctx.strokeStyle = isNight ? 'rgba(130, 195, 220, 0.22)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(26, 48, WORLD_W - 52, WORLD_H - 80, 42); ctx.stroke();

    // Gentle whirlpools
    for (var wi = 0; wi < lvl.whirlpools.length; wi++) {
      var wp = lvl.whirlpools[wi];
      ctx.save(); ctx.translate(wp.x, wp.y); ctx.rotate(animTime * wp.spin * 1.9);
      ctx.strokeStyle = isNight ? 'rgba(175, 232, 255, 0.38)' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (var arm = 0; arm < 3; arm++) {
        ctx.save(); ctx.rotate((arm * Math.PI * 2) / 3);
        ctx.beginPath();
        for (var t = 0; t <= 16; t++) {
          var rad = 10 + (t / 16) * (wp.r - 12);
          var ang = (t / 16) * 2.5 * wp.spin;
          if (t === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    }

    // Soft water wake rings behind ducklings
    for (var wk = 0; wk < wakes.length; wk++) {
      var w = wakes[wk];
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, w.a).toFixed(2) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    // Visible glowing curved swipe currents!
    for (var ci = 0; ci < sim.currents.length; ci++) {
      var cur = sim.currents[ci];
      var al = Math.max(0, cur.life / cur.maxLife);
      var ang = Math.atan2(cur.vy, cur.vx);
      ctx.save(); ctx.translate(cur.x, cur.y); ctx.rotate(ang);
      ctx.globalAlpha = al * 0.72;
      var cg = ctx.createLinearGradient(-22, 0, 26, 0);
      cg.addColorStop(0, 'rgba(255,255,255,0)');
      cg.addColorStop(0.55, 'rgba(220,253,255,0.92)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = cg; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(24, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(22, 0); ctx.lineTo(10, 8); ctx.stroke();
      ctx.restore();
    }

    // Bouncy lily pads
    for (var pi = 0; pi < lvl.pads.length; pi++) {
      var pd = lvl.pads[pi];
      ctx.save(); ctx.translate(pd.x, pd.y + Math.sin(animTime * 2 + pi) * 2);
      ctx.fillStyle = 'rgba(10, 35, 48, 0.25)'; ctx.beginPath(); ctx.arc(2, 6, pd.r, 0, Math.PI * 2); ctx.fill();
      var pg = ctx.createRadialGradient(-pd.r * 0.3, -pd.r * 0.3, 4, 0, 0, pd.r);
      pg.addColorStop(0, '#aaf092'); pg.addColorStop(1, '#4ca15c');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, pd.r, 0.25, Math.PI * 2 - 0.25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8a1c4'; ctx.beginPath(); ctx.arc(-4, -3, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe578'; ctx.beginPath(); ctx.arc(-4, -3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Mossy river boulders
    for (var ri = 0; ri < lvl.rocks.length; ri++) {
      var rk = lvl.rocks[ri];
      ctx.save(); ctx.translate(rk.x, rk.y);
      ctx.fillStyle = 'rgba(10, 32, 44, 0.30)'; ctx.beginPath(); ctx.ellipse(4, 9, rk.rx + 2, rk.ry + 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isNight ? '#3a535c' : '#859880'; ctx.beginPath(); ctx.ellipse(0, 0, rk.rx, rk.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isNight ? '#57777e' : '#c7d3bd'; ctx.beginPath(); ctx.ellipse(-rk.rx * 0.22, -rk.ry * 0.22, rk.rx * 0.62, rk.ry * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Stars
    for (var si = 0; si < sim.stars.length; si++) {
      var st = sim.stars[si];
      if (st.got) continue;
      ctx.save(); ctx.translate(st.x, st.y + Math.sin(animTime * 3 + si) * 4);
      var sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      sg.addColorStop(0, 'rgba(255,240,120,0.72)'); sg.addColorStop(1, 'rgba(255,240,120,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd94d'; ctx.strokeStyle = '#bf7b19'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var k = 0; k < 10; k++) {
        var r = k % 2 === 0 ? 16 : 7.8, a = (k * Math.PI) / 5 - Math.PI / 2;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Mother duck goal nest ring
    var m = lvl.mother;
    ctx.save(); ctx.translate(m.x, m.y);
    var mg = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    mg.addColorStop(0, 'rgba(255,240,150,0.48)'); mg.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,200,0.72)'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(animTime * 2.5) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Mother duck 3D body
    ctx.fillStyle = 'rgba(12, 42, 54, 0.24)'; ctx.beginPath(); ctx.ellipse(-1, 8, 26, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9ec'; ctx.beginPath(); ctx.ellipse(-3, 0, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(210,192,160,0.5)';
    ctx.beginPath(); ctx.ellipse(-6, -8, 13, 6, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, 8, 13, 6, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f29e4c'; ctx.beginPath(); ctx.ellipse(25, 0, 8.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4f9968'; ctx.beginPath(); ctx.arc(14, 0, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222b25'; ctx.beginPath(); ctx.arc(18, -4.5, 2.1, 0, Math.PI * 2); ctx.arc(18, 4.5, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Cute fluffy yellow baby ducklings!
    for (var di = 0; di < sim.ducks.length; di++) {
      var dk = sim.ducks[di];
      ctx.save(); ctx.translate(dk.x, dk.y + Math.sin(animTime * 4 + dk.bob) * 1.5); ctx.rotate(dk.angle);
      ctx.fillStyle = 'rgba(12, 42, 54, 0.22)'; ctx.beginPath(); ctx.ellipse(0, 5, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
      var dg = ctx.createRadialGradient(-2, -3, 2, 0, 0, 15);
      dg.addColorStop(0, '#fff79e'); dg.addColorStop(1, '#f0be35');
      ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(-2, 0, 14, 10.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f29b41'; ctx.beginPath(); ctx.ellipse(14, 0, 5.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe966'; ctx.beginPath(); ctx.arc(8, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c2618'; ctx.beginPath(); ctx.arc(11, -3, 1.5, 0, Math.PI * 2); ctx.arc(11, 3, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Sparkles
    for (var sp = 0; sp < sparkles.length; sp++) {
      var s = sparkles[sp];
      ctx.save(); ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!active) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    var events = [];
    stepSim(sim, dt, events);

    for (var i = 0; i < sim.ducks.length; i++) {
      var dk = sim.ducks[i];
      if (!dk.saved && Math.hypot(dk.vx, dk.vy) > 22) {
        dk.wakeT -= dt;
        if (dk.wakeT <= 0) {
          dk.wakeT = 0.22;
          wakes.push({ x: dk.x - Math.cos(dk.angle) * 10, y: dk.y - Math.sin(dk.angle) * 10, r: 6, a: 0.48 });
          if (wakes.length > 24) wakes.shift();
        }
      }
    }
    for (var w = wakes.length - 1; w >= 0; w--) {
      wakes[w].r += 22 * dt; wakes[w].a -= 0.45 * dt;
      if (wakes[w].a <= 0) wakes.splice(w, 1);
    }
    for (var s = sparkles.length - 1; s >= 0; s--) {
      sparkles[s].x += sparkles[s].vx * dt; sparkles[s].y += sparkles[s].vy * dt; sparkles[s].life -= dt;
      if (sparkles[s].life <= 0) sparkles.splice(s, 1);
    }

    for (var ei = 0; ei < events.length; ei++) {
      var ev = events[ei];
      if (ev.type === 'star') { global.GlowAudio.playSkyStar(2); spawnBurst(ev.x, ev.y, '#ffe878', 10); }
      else if (ev.type === 'pad') { global.GlowAudio.playSoftPop(); }
      else if (ev.type === 'saved') { global.GlowAudio.playDuckChirp(true); spawnBurst(ev.x, ev.y, '#fff5b8', 12); }
      else if (ev.type === 'win' && !winShown) {
        winShown = true;
        global.GlowAudio.playCelebrate();
        if (stateRef) global.GlowState.setDucklingStars(stateRef, currentLevel, ev.stars);
        if (dom.winCard) {
          dom.winStars.textContent = starsStr(ev.stars);
          dom.winText.textContent = ev.stars === 3 ? 'All ducklings safe!' : 'Safe with Mum!';
          dom.btnWinNext.classList.toggle('hidden', currentLevel >= LEVELS.length);
          dom.winCard.classList.remove('hidden');
        }
        syncUI();
      }
    }

    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function bindEvents() {
    if (!canvas || canvas.dataset.duckBound) return;
    canvas.dataset.duckBound = '1';

    canvas.addEventListener('pointerdown', function (e) {
      if (!active) return;
      swiping = true;
      var wp = toWorld(e.clientX, e.clientY);
      lastX = wp.x; lastY = wp.y;
      if (stateRef && !(stateRef.hintsSeen && stateRef.hintsSeen.duckling)) {
        global.GlowState.markHintSeen(stateRef, 'duckling');
        syncUI();
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!active || !swiping) return;
      var wp = toWorld(e.clientX, e.clientY);
      var dx = wp.x - lastX, dy = wp.y - lastY;
      if (Math.hypot(dx, dy) > 8) {
        addCurrentSegment(sim, wp.x, wp.y, dx, dy);
        global.GlowAudio.playCurrentSwish();
        lastX = wp.x; lastY = wp.y;
      }
    });
    function endSwipe() { swiping = false; }
    canvas.addEventListener('pointerup', endSwipe);
    canvas.addEventListener('pointercancel', endSwipe);
    window.addEventListener('resize', function () { if (active) resize(); });

    dom.btnPrev.addEventListener('click', function () { if (currentLevel > 1) { global.GlowAudio.playSoftPop(); loadLevel(currentLevel - 1); } });
    dom.btnNext.addEventListener('click', function () { if (currentLevel < LEVELS.length) { global.GlowAudio.playSoftPop(); loadLevel(currentLevel + 1); } });
    dom.btnReset.addEventListener('click', function () { global.GlowAudio.playSoftPop(); loadLevel(currentLevel); });
    dom.btnReplay.addEventListener('click', function () { global.GlowAudio.playSoftPop(); loadLevel(currentLevel); });
    dom.btnWinNext.addEventListener('click', function () { global.GlowAudio.playSoftPop(); loadLevel(currentLevel + 1); });
  }

  function start(state, nightMode) {
    stateRef = state; isNight = Boolean(nightMode);
    if (!dom.levelLabel) { grabDom(); bindEvents(); }
    active = true; lastTs = 0;
    resize();
    loadLevel(currentLevel);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    active = false; swiping = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (dom.winCard) dom.winCard.classList.add('hidden');
  }

  function setNight(n) { isNight = Boolean(n); }

  global.GlowDucklings = {
    start: start,
    stop: stop,
    setNight: setNight,
    _sim: { LEVELS: LEVELS, createSim: createSim, addCurrentSegment: addCurrentSegment, stepSim: stepSim }
  };
})(window);
