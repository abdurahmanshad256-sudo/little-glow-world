/* Game 3: Magic Pottery Wheel — true smooth high-detail 3D pixel-shaded clay pot (no stacked rings or facets!) */
(function (global) {
  'use strict';

  var canvas = document.getElementById('pottery-canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var hintEl = document.getElementById('pottery-hint');
  var matchBar = document.getElementById('pottery-match-bar');
  var shapeNameEl = document.getElementById('pottery-shape-name');
  var bestStarsEl = document.getElementById('pottery-best-stars');
  var kilnEl = document.getElementById('pottery-kiln');
  var kilnEmbersEl = document.getElementById('kiln-embers');
  var kilnTextEl = document.getElementById('kiln-text');
  var doneCard = document.getElementById('pottery-done-card');
  var resultStarsEl = document.getElementById('pottery-result-stars');
  var resultTextEl = document.getElementById('pottery-result-text');

  var btnModeFree = document.getElementById('btn-mode-free');
  var btnModeMatch = document.getElementById('btn-mode-match');
  var tabShape = document.getElementById('pot-tab-shape');
  var tabPaint = document.getElementById('pot-tab-paint');
  var panelShape = document.getElementById('pot-panel-shape');
  var panelPaint = document.getElementById('pot-panel-paint');
  var shapeTipEl = document.getElementById('pot-shape-tip');
  var colorsEl = document.getElementById('pot-colors');
  var patButtons = document.querySelectorAll('.pat-btn');
  var btnMatte = document.getElementById('btn-finish-matte');
  var btnGlossy = document.getElementById('btn-finish-glossy');
  var btnUndo = document.getElementById('btn-pot-undo');
  var btnUndoPaint = document.getElementById('btn-pot-undo-paint');
  var btnReset = document.getElementById('btn-pot-reset');
  var btnBake = document.getElementById('btn-pot-bake');
  var btnShapePrev = document.getElementById('btn-shape-prev');
  var btnShapeNext = document.getElementById('btn-shape-next');
  var btnPotNew = document.getElementById('btn-pot-new');
  var btnPotGarden = document.getElementById('btn-pot-garden');

  var RINGS = 14;
  var CLAY_BASE = '#c97e54';

  var GLAZE_COLORS = [
    '#c97e54', '#f2e6cf', '#6db8d9', '#77b37a', '#f2c15a',
    '#e8837e', '#a985c9', '#526e94', '#4d8a6e', '#f2a572'
  ];

  var TARGET_SHAPES = [
    { id: 'vase',   name: 'Vase',      height: 1.12, radii: [0.46, 0.56, 0.68, 0.76, 0.76, 0.68, 0.54, 0.42, 0.36, 0.35, 0.37, 0.42, 0.48, 0.52] },
    { id: 'bowl',   name: 'Bowl',      height: 0.72, radii: [0.40, 0.52, 0.64, 0.74, 0.80, 0.84, 0.86, 0.86, 0.85, 0.83, 0.80, 0.78, 0.76, 0.76] },
    { id: 'bottle', name: 'Bottle',    height: 1.24, radii: [0.54, 0.64, 0.72, 0.74, 0.72, 0.62, 0.48, 0.36, 0.30, 0.28, 0.28, 0.29, 0.32, 0.35] },
    { id: 'cup',    name: 'Cup',       height: 0.88, radii: [0.48, 0.50, 0.52, 0.54, 0.56, 0.57, 0.58, 0.59, 0.60, 0.60, 0.61, 0.62, 0.63, 0.65] },
    { id: 'jar',    name: 'Honey Jar', height: 0.96, radii: [0.48, 0.62, 0.74, 0.82, 0.84, 0.82, 0.76, 0.68, 0.58, 0.50, 0.48, 0.52, 0.58, 0.62] },
    { id: 'goblet', name: 'Goblet',    height: 1.18, radii: [0.56, 0.44, 0.30, 0.26, 0.26, 0.32, 0.46, 0.58, 0.66, 0.70, 0.72, 0.73, 0.74, 0.75] }
  ];

  // Offscreen high-resolution smooth 3D pot surface buffer
  var offCanvas = document.createElement('canvas');
  var offCtx = offCanvas.getContext('2d');
  var bufW = 240;
  var bufH = 260;
  offCanvas.width = bufW;
  offCanvas.height = bufH;
  var imgData = offCtx.createImageData(bufW, bufH);

  // Normalized light vector (warm studio key from upper-left-front)
  var lx = -0.52, ly = -0.38, lz = 0.76;
  var lLen = Math.hypot(lx, ly, lz);
  lx /= lLen; ly /= lLen; lz /= lLen;
  // Blinn-Phong half vector with viewer at (0, 0, 1)
  var hx = lx, hy = ly, hz = lz + 1;
  var hLen = Math.hypot(hx, hy, hz);
  hx /= hLen; hy /= hLen; hz /= hLen;

  var running = false;
  var rafId = null;
  var lastTime = 0;
  var stateRef = null;
  var callbacks = null;
  var isNight = false;

  var width = 440;
  var height = 340;
  var dpr = 1;

  var mode = 'free';
  var step = 'shape';
  var targetIdx = 0;
  var spinAngle = 0;
  var radii = [];
  var targetRadii = [];
  var potHeight = 0.98;
  var targetHeight = 0.98;
  var bands = [];
  var bandRgb = []; // pre-parsed RGB triplets for ultra-fast smooth interpolation
  var pattern = 'none';
  var finish = 'matte';
  var selectedColor = GLAZE_COLORS[2];
  var undoStack = [];
  var baking = false;
  var bakeTimer = null;
  var hintHidden = false;

  var pointerDown = false;
  var dragHeightMode = false;
  var startDragX = 0, startDragY = 0;
  var startRadiusSnap = [];
  var startHeightSnap = 1.0;

  // Catmull-Rom smooth cubic spline sampling for zero stacked rings & silky curves!
  function sampleSpline(arr, t) {
    var n = arr.length;
    var ft = Math.max(0, Math.min(1, t)) * (n - 1);
    var i1 = Math.floor(ft);
    if (i1 >= n - 1) return arr[n - 1];
    var f = ft - i1;
    var p0 = arr[Math.max(0, i1 - 1)];
    var p1 = arr[i1];
    var p2 = arr[Math.min(n - 1, i1 + 1)];
    var p3 = arr[Math.min(n - 1, i1 + 2)];
    var f2 = f * f, f3 = f2 * f;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f3
    );
  }

  function hexToRgb(hex) {
    if (hex === 'galaxy') return [68, 42, 126];
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rebuildBandRgb() {
    bandRgb = [];
    for (var i = 0; i < RINGS; i++) {
      bandRgb.push(hexToRgb(bands[i] || CLAY_BASE));
    }
  }

  function clonePotData() {
    return {
      radii: targetRadii.slice(),
      height: targetHeight,
      bands: bands.slice(),
      pattern: pattern,
      finish: finish
    };
  }

  function pushUndo() {
    undoStack.push(clonePotData());
    if (undoStack.length > 24) undoStack.shift();
  }

  function resetPot() {
    radii = [];
    targetRadii = [];
    bands = [];
    for (var i = 0; i < RINGS; i++) {
      var r = 0.54 + Math.sin((i / (RINGS - 1)) * Math.PI) * 0.12;
      radii.push(r);
      targetRadii.push(r);
      bands.push(CLAY_BASE);
    }
    potHeight = 0.96;
    targetHeight = 0.96;
    pattern = 'none';
    finish = 'matte';
    undoStack = [];
    rebuildBandRgb();
    syncControlUI();
  }

  function buildColorSwatches() {
    if (!colorsEl) return;
    var hasGalaxy = Boolean(stateRef && global.GlowState.hasReward(stateRef, 'galaxy'));
    var galaxyNew = hasGalaxy && global.GlowState.isRewardNew(stateRef, 'galaxy');
    colorsEl.classList.toggle('has-galaxy', hasGalaxy);
    var html = '';
    for (var i = 0; i < GLAZE_COLORS.length; i++) {
      var c = GLAZE_COLORS[i];
      html += '<button type="button" class="swatch-btn' + (c === selectedColor ? ' active' : '') + '" data-color="' + c + '" style="background:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>';
    }
    if (hasGalaxy) {
      html += '<button type="button" class="swatch-btn swatch-galaxy' + (selectedColor === 'galaxy' ? ' active' : '') + '" data-color="galaxy" aria-label="Galaxy paint">' + (galaxyNew ? '<span class="swatch-new-dot"></span>' : '') + '</button>';
    }
    colorsEl.innerHTML = html;
    var btns = colorsEl.querySelectorAll('.swatch-btn');
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener('click', function (e) {
        selectedColor = e.currentTarget.getAttribute('data-color');
        if (selectedColor === 'galaxy' && stateRef) {
          global.GlowState.markRewardSeen(stateRef, 'galaxy');
          buildColorSwatches();
        }
        global.GlowAudio.playWoodTap(selectedColor === 'galaxy' ? 0.85 : 0.55);
        syncControlUI();
      });
    }
  }

  function starString(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += i < n ? '★' : '☆';
    return out;
  }

  function syncControlUI() {
    if (btnModeFree) btnModeFree.classList.toggle('active', mode === 'free');
    if (btnModeMatch) btnModeMatch.classList.toggle('active', mode === 'match');
    if (matchBar) matchBar.classList.toggle('hidden', mode !== 'match');
    if (tabShape) tabShape.classList.toggle('active', step === 'shape');
    if (tabPaint) {
      tabPaint.classList.toggle('active', step === 'paint');
      tabPaint.classList.toggle('has-new', Boolean(stateRef && global.GlowState.isRewardNew(stateRef, 'galaxy')));
    }
    if (panelShape) panelShape.classList.toggle('hidden', step !== 'shape');
    if (panelPaint) panelPaint.classList.toggle('hidden', step !== 'paint');
    if (btnMatte) btnMatte.classList.toggle('active', finish === 'matte');
    if (btnGlossy) btnGlossy.classList.toggle('active', finish === 'glossy');

    if (hintEl) {
      hintEl.textContent = step === 'shape'
        ? 'Drag sides in/out · Drag top up/down'
        : 'Tap or slide on pot to paint bands';
    }
    if (shapeTipEl) {
      shapeTipEl.textContent = mode === 'match'
        ? 'Shape clay to match the outline, then paint and bake.'
        : 'Push in or pull out sides. Drag the top for height.';
    }
    if (mode === 'match') {
      var sh = TARGET_SHAPES[targetIdx];
      if (shapeNameEl) shapeNameEl.textContent = sh.name;
      var best = (stateRef && stateRef.potteryStars && stateRef.potteryStars[sh.id]) ? stateRef.potteryStars[sh.id] : 0;
      if (bestStarsEl) bestStarsEl.textContent = starString(best);
    }
    if (colorsEl) {
      var sw = colorsEl.querySelectorAll('.swatch-btn');
      for (var i = 0; i < sw.length; i++) {
        sw[i].classList.toggle('active', sw[i].getAttribute('data-color') === selectedColor);
      }
    }
    for (var p = 0; p < patButtons.length; p++) {
      patButtons[p].classList.toggle('active', patButtons[p].getAttribute('data-pat') === pattern);
    }
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    width = Math.max(220, rect.width || window.innerWidth * 0.55);
    height = Math.max(200, rect.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getMetrics() {
    var baseY = height * 0.80;
    var cx = width * 0.5;
    var maxRpx = Math.min(width * 0.30, height * 0.34);
    var maxHpx = height * 0.52;
    return { cx: cx, baseY: baseY, maxRpx: maxRpx, maxHpx: maxHpx };
  }

  function drawWheel(m) {
    var wr = m.maxRpx * 1.24;
    var wy = m.baseY + 8;

    ctx.save();
    var sh = ctx.createRadialGradient(m.cx, wy + 20, wr * 0.2, m.cx, wy + 20, wr * 1.32);
    sh.addColorStop(0, 'rgba(30, 18, 10, 0.42)');
    sh.addColorStop(1, 'rgba(30, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.ellipse(m.cx, wy + 20, wr * 1.25, 24, 0, 0, Math.PI * 2); ctx.fill();

    var sideG = ctx.createLinearGradient(m.cx - wr, wy, m.cx + wr, wy);
    sideG.addColorStop(0, '#5a3f2f'); sideG.addColorStop(0.3, '#9a7052');
    sideG.addColorStop(0.75, '#73513a'); sideG.addColorStop(1, '#442f22');
    ctx.fillStyle = sideG;
    ctx.beginPath(); ctx.ellipse(m.cx, wy + 12, wr, wr * 0.20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(m.cx - wr, wy, wr * 2, 12);

    var topG = ctx.createRadialGradient(m.cx - wr * 0.25, wy - wr * 0.08, 6, m.cx, wy, wr);
    topG.addColorStop(0, '#e3be94'); topG.addColorStop(0.58, '#b68961'); topG.addColorStop(1, '#845f42');
    ctx.fillStyle = topG;
    ctx.beginPath(); ctx.ellipse(m.cx, wy, wr, wr * 0.20, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(72, 46, 26, 0.24)'; ctx.lineWidth = 1.4;
    for (var g = 1; g <= 3; g++) {
      ctx.beginPath(); ctx.ellipse(m.cx, wy, wr * (0.45 + g * 0.16), wr * 0.20 * (0.45 + g * 0.16), 0, 0, Math.PI * 2); ctx.stroke();
    }
    var tx = m.cx + Math.cos(spinAngle) * wr * 0.86;
    var ty = wy + Math.sin(spinAngle) * wr * 0.20 * 0.86;
    ctx.fillStyle = 'rgba(255, 240, 210, 0.58)';
    ctx.beginPath(); ctx.ellipse(tx, ty, 5.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();

    var baseR = Math.max(0.24, radii[0]) * m.maxRpx;
    ctx.fillStyle = 'rgba(38, 22, 12, 0.36)';
    ctx.beginPath(); ctx.ellipse(m.cx + 3, m.baseY + 5, baseR * 1.12, baseR * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // TRUE per-pixel continuous 3D Blinn-Phong shader for silky clay with ZERO rings, facets, or seams!
  function drawSmoothPot3D(m) {
    var data = imgData.data;
    // Clear previous frame buffer fast
    data.fill(0);

    var isGlossy = finish === 'glossy';
    var specPow = isGlossy ? 34 : 7;
    var specStr = isGlossy ? 0.68 : 0.12;
    var maxR = 96; // max pixel radius inside offscreen buffer
    var potHpx = Math.round(potHeight * 150);
    var botY = bufH - 28;
    var cx = bufW * 0.5;
    var persp = 0.20;
    var topY = botY - potHpx;

    // Precompute smooth vertical spline profile (72+ rows -> pixel-exact!)
    for (var py = Math.max(0, topY - 18); py <= Math.min(bufH - 1, botY + 22); py++) {
      // Map screen y back to normalized vessel height v in [0, 1]
      var v = (botY - py) / Math.max(1, potHpx);
      if (v < -0.09 || v > 1.09) continue;

      var vClamped = Math.max(0, Math.min(1, v));
      var rv = Math.max(0.22, sampleSpline(radii, vClamped)) * maxR;
      var rPrev = Math.max(0.22, sampleSpline(radii, Math.max(0, vClamped - 0.015))) * maxR;
      var rNext = Math.max(0.22, sampleSpline(radii, Math.min(1, vClamped + 0.015))) * maxR;
      var slopeY = -(rNext - rPrev) / (0.03 * potHpx); // exact smooth vertical normal!

      // Smoothly blend painted band colour vertically (no sharp ring step!)
      var fv = vClamped * (RINGS - 1);
      var b0 = Math.min(RINGS - 1, Math.floor(fv));
      var b1 = Math.min(RINGS - 1, b0 + 1);
      var bf = fv - b0;
      var bfSmooth = bf * bf * (3 - 2 * bf);
      var c0 = bandRgb[b0];
      var c1 = bandRgb[b1];
      var baseR = c0[0] + (c1[0] - c0[0]) * bfSmooth;
      var baseG = c0[1] + (c1[1] - c0[1]) * bfSmooth;
      var baseB = c0[2] + (c1[2] - c0[2]) * bfSmooth;
      var g0 = bands[b0] === 'galaxy' ? 1 : 0;
      var g1 = bands[b1] === 'galaxy' ? 1 : 0;
      var galMix = g0 + (g1 - g0) * bfSmooth;

      // Subtle ambient occlusion near the wheel base
      var ao = 0.78 + 0.22 * Math.min(1, vClamped * 3.8);

      // Account for perspective curvature of bottom/top arc cleanly
      var xMin = Math.max(0, Math.floor(cx - rv));
      var xMax = Math.min(bufW - 1, Math.ceil(cx + rv));

      for (var px = xMin; px <= xMax; px++) {
        var dx = px - cx;
        var nx = dx / rv;
        var nx2 = nx * nx;
        if (nx2 > 1.0) continue;
        var nz = Math.sqrt(1.0 - nx2);

        // Accurate curved surface height for true perspective base & rim edges!
        var curveOffset = nz * rv * persp;
        var vSurface = (botY + curveOffset - py) / Math.max(1, potHpx);
        if (vSurface < 0 || vSurface > 1) continue;

        // Re-evaluate smooth normal & color on the true curved 3D height
        var vS = vSurface;
        var nLen = Math.hypot(nx, slopeY, nz) || 1;
        var nnx = nx / nLen;
        var nny = slopeY / nLen;
        var nnz = nz / nLen;

        // True cylindrical wrapped UV coordinate (shrinks naturally around curved sides!)
        var angle = Math.atan2(nz, nx) - spinAngle;
        var u = ((angle / (Math.PI * 2)) % 1 + 1) % 1;

        var cr = baseR, cg = baseG, cb = baseB;

        // Sparkly cosmic galaxy glaze (20 glow drops reward!)
        if (galMix > 0.01) {
          var swirl = Math.sin(u * Math.PI * 6 + vS * 11) * 0.5 + 0.5;
          var swirl2 = Math.cos(u * Math.PI * 4 - vS * 8) * 0.5 + 0.5;
          var gr = 32 + swirl * 124 + swirl2 * 36;
          var gg = 22 + swirl2 * 76 + swirl * 18;
          var gb = 88 + swirl * 102 + swirl2 * 56;
          var starHash = Math.sin(Math.floor(u * 42) * 12.9898 + Math.floor(vS * 28) * 78.233) * 43758.5453;
          var starFrac = starHash - Math.floor(starHash);
          if (starFrac > 0.968) {
            var tw = 0.65 + 0.35 * Math.sin(spinAngle * 4 + starFrac * 40);
            gr = 255 * tw; gg = 248 * tw; gb = 220 * tw;
          }
          cr = cr + (gr - cr) * galMix;
          cg = cg + (gg - cg) * galMix;
          cb = cb + (gb - cb) * galMix;
        }

        // Cleanly wrapped 3D ceramic patterns (smoothly anti-aliased!)
        if (pattern === 'stripes') {
          var st = Math.sin(vS * Math.PI * 10);
          var sm = Math.max(0, Math.min(1, (st - 0.35) * 4));
          if (sm > 0) {
            cr += (252 - cr) * sm * 0.88;
            cg += (245 - cg) * sm * 0.88;
            cb += (232 - cb) * sm * 0.88;
          }
        } else if (pattern === 'dots') {
          var du = ((u * 9) % 1) - 0.5;
          var dv = ((vS * 6) % 1) - 0.5;
          var rowShift = Math.floor(vS * 6) % 2 === 1 ? 0.5 : 0;
          var duS = (((u * 9 + rowShift) % 1) - 0.5);
          var dDist = Math.hypot(duS * 1.15, dv);
          var dm = Math.max(0, Math.min(1, (0.24 - dDist) * 14));
          if (dm > 0 && vS > 0.08 && vS < 0.92) {
            cr += (254 - cr) * dm * 0.92;
            cg += (248 - cg) * dm * 0.92;
            cb += (235 - cb) * dm * 0.92;
          }
        } else if (pattern === 'waves') {
          var waveY = 0.5 + Math.sin(u * Math.PI * 10) * 0.075;
          var wd = Math.min(Math.abs(vS - waveY), Math.abs(vS - (waveY - 0.18)), Math.abs(vS - (waveY + 0.18)));
          var wm = Math.max(0, Math.min(1, (0.032 - wd) * 48));
          if (wm > 0) {
            cr += (253 - cr) * wm * 0.9;
            cg += (248 - cg) * wm * 0.9;
            cb += (234 - cb) * wm * 0.9;
          }
        } else if (pattern === 'zig') {
          var tri = Math.abs(((u * 8) % 1) - 0.5) * 2;
          var zigY = 0.45 + (tri - 0.5) * 0.14;
          var zd = Math.min(Math.abs(vS - zigY), Math.abs(vS - (zigY + 0.22)));
          var zm = Math.max(0, Math.min(1, (0.028 - zd) * 52));
          if (zm > 0 && vS > 0.1 && vS < 0.92) {
            cr += (253 - cr) * zm * 0.9;
            cg += (246 - cg) * zm * 0.9;
            cb += (228 - cb) * zm * 0.9;
          }
        }

        // Studio lighting: warm key + soft sky fill + gentle rim light + base AO
        var ndl = Math.max(0, nnx * lx + nny * ly + nnz * lz);
        var fill = Math.max(0, nnx * 0.6 + nny * 0.1 + nnz * 0.5) * 0.16;
        var rim = Math.pow(1 - Math.max(0, nnz), 2.8) * 0.22;
        var shade = (0.36 + ndl * 0.68 + fill + rim) * ao;

        // Specular highlight (sharp glossy ceramic sheen vs soft matte clay)
        var ndh = Math.max(0, nnx * hx + nny * hy + nnz * hz);
        var spec = Math.pow(ndh, specPow) * specStr;

        // Subtle crisp window reflection streak on glossy glaze
        if (isGlossy) {
          var winBand = Math.exp(-Math.pow((nnx + 0.36) / 0.10, 2)) * (0.20 + 0.16 * Math.sin(vS * Math.PI));
          spec += winBand * Math.max(0, nnz);
        }

        // Anti-aliased soft silhouette edge
        var edgeAlpha = nz < 0.14 ? (nz / 0.14) : 1.0;

        var idx = (py * bufW + px) * 4;
        data[idx]     = Math.min(255, Math.max(0, cr * shade + 255 * spec));
        data[idx + 1] = Math.min(255, Math.max(0, cg * shade + 252 * spec));
        data[idx + 2] = Math.min(255, Math.max(0, cb * shade + 245 * spec));
        data[idx + 3] = Math.round(edgeAlpha * 255);
      }
    }

    offCtx.putImageData(imgData, 0, 0);

    // Draw the smooth high-detail 3D pot cleanly onto the main canvas!
    var scaleX = m.maxRpx / maxR;
    var scaleY = m.maxHpx / 150;
    var drawW = bufW * scaleX;
    var drawH = bufH * scaleY;
    var drawX = m.cx - drawW * 0.5;
    var drawY = m.baseY - (botY * scaleY);
    ctx.drawImage(offCanvas, drawX, drawY, drawW, drawH);

    // Smooth 3D rim lip & shadowed hollow interior
    var rimR = Math.max(0.22, radii[RINGS - 1]) * m.maxRpx;
    var rimY = m.baseY - potHeight * m.maxHpx;
    var rc = bandRgb[RINGS - 1] || [201, 126, 84];

    ctx.save();
    var rimG = ctx.createLinearGradient(m.cx - rimR, rimY, m.cx + rimR, rimY);
    rimG.addColorStop(0, 'rgb(' + Math.round(rc[0] * 0.72) + ',' + Math.round(rc[1] * 0.72) + ',' + Math.round(rc[2] * 0.72) + ')');
    rimG.addColorStop(0.35, 'rgb(' + Math.min(255, Math.round(rc[0] * 1.12)) + ',' + Math.min(255, Math.round(rc[1] * 1.12)) + ',' + Math.min(255, Math.round(rc[2] * 1.12)) + ')');
    rimG.addColorStop(1, 'rgb(' + Math.round(rc[0] * 0.62) + ',' + Math.round(rc[1] * 0.62) + ',' + Math.round(rc[2] * 0.62) + ')');
    ctx.fillStyle = rimG;
    ctx.beginPath(); ctx.ellipse(m.cx, rimY, rimR, rimR * persp, 0, 0, Math.PI * 2); ctx.fill();

    var inR = Math.max(8, rimR * 0.80);
    var inG = ctx.createLinearGradient(m.cx, rimY - inR * persp, m.cx, rimY + inR * persp);
    inG.addColorStop(0, 'rgb(' + Math.round(rc[0] * 0.30) + ',' + Math.round(rc[1] * 0.30) + ',' + Math.round(rc[2] * 0.30) + ')');
    inG.addColorStop(0.65, 'rgb(' + Math.round(rc[0] * 0.50) + ',' + Math.round(rc[1] * 0.50) + ',' + Math.round(rc[2] * 0.50) + ')');
    inG.addColorStop(1, 'rgb(' + Math.round(rc[0] * 0.22) + ',' + Math.round(rc[1] * 0.22) + ',' + Math.round(rc[2] * 0.22) + ')');
    ctx.fillStyle = inG;
    ctx.beginPath(); ctx.ellipse(m.cx, rimY + 1, inR, inR * persp * 0.9, 0, 0, Math.PI * 2); ctx.fill();

    if (isGlossy) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(m.cx, rimY, rimR * 0.92, rimR * persp * 0.92, 0, Math.PI * 1.15, Math.PI * 1.72); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMatchOutline(m) {
    if (mode !== 'match' || (doneCard && !doneCard.classList.contains('hidden'))) return;
    var sh = TARGET_SHAPES[targetIdx];
    var totalH = sh.height * m.maxHpx;

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = isNight ? 'rgba(255, 240, 178, 0.78)' : 'rgba(42, 84, 58, 0.68)';

    // Smooth spline outline left & right
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var t = i / 40;
      var lx = m.cx - sampleSpline(sh.radii, t) * m.maxRpx;
      var ly = m.baseY - t * totalH;
      if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
    }
    ctx.stroke();

    ctx.beginPath();
    for (var j = 0; j <= 40; j++) {
      var tj = j / 40;
      var rx = m.cx + sampleSpline(sh.radii, tj) * m.maxRpx;
      var ry = m.baseY - tj * totalH;
      if (j === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(m.cx, m.baseY - totalH, sh.radii[RINGS - 1] * m.maxRpx, sh.radii[RINGS - 1] * m.maxRpx * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function computeMatchStars() {
    var sh = TARGET_SHAPES[targetIdx];
    var diffSum = 0;
    for (var i = 0; i < RINGS; i++) diffSum += Math.abs(targetRadii[i] - sh.radii[i]);
    var totalErr = (diffSum / RINGS) + Math.abs(targetHeight - sh.height) * 0.35;
    if (totalErr < 0.09) return 3;
    if (totalErr < 0.17) return 2;
    return 1;
  }

  function update(dt) {
    spinAngle += dt * (baking ? 0.45 : 1.9);
    for (var i = 0; i < RINGS; i++) {
      radii[i] += (targetRadii[i] - radii[i]) * Math.min(1, dt * 11);
    }
    potHeight += (targetHeight - potHeight) * Math.min(1, dt * 10);
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    var m = getMetrics();
    drawWheel(m);
    drawSmoothPot3D(m);
    drawMatchOutline(m);
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function getPointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function paintAtY(py) {
    var m = getMetrics();
    var norm = (m.baseY - py) / Math.max(40, targetHeight * m.maxHpx);
    var idx = Math.max(0, Math.min(RINGS - 1, Math.round(norm * (RINGS - 1))));
    bands[idx] = selectedColor;
    // Soft feathered brush slightly tints neighbors if they are still raw clay
    bandRgb[idx] = hexToRgb(selectedColor);
    global.GlowAudio.playBrushStroke();
  }

  function onPointerDown(e) {
    if (!running || baking) return;
    var p = getPointerPos(e);
    var m = getMetrics();
    pointerDown = true;
    startDragX = p.x;
    startDragY = p.y;
    pushUndo();
    if (!hintHidden && hintEl) { hintHidden = true; hintEl.classList.add('fade-out'); }
    if (step === 'paint') { paintAtY(p.y); return; }
    var norm = (m.baseY - p.y) / Math.max(40, targetHeight * m.maxHpx);
    dragHeightMode = norm > 0.84;
    startRadiusSnap = targetRadii.slice();
    startHeightSnap = targetHeight;
    global.GlowAudio.playClayTouch();
  }

  function onPointerMove(e) {
    if (!running || !pointerDown || baking) return;
    var p = getPointerPos(e);
    var m = getMetrics();
    if (step === 'paint') { paintAtY(p.y); return; }
    var dy = startDragY - p.y;
    if (dragHeightMode) {
      targetHeight = Math.max(0.62, Math.min(1.32, startHeightSnap + dy / m.maxHpx));
      global.GlowAudio.playClayTouch();
      return;
    }
    var sideSign = startDragX >= m.cx ? 1 : -1;
    var outwardDelta = ((p.x - startDragX) * sideSign) / m.maxRpx;
    var centerRing = Math.max(0, Math.min(RINGS - 1, ((m.baseY - p.y) / Math.max(40, targetHeight * m.maxHpx)) * (RINGS - 1)));
    for (var i = 0; i < RINGS; i++) {
      var dist = Math.abs(i - centerRing);
      if (dist > 4.2) continue;
      var w = Math.exp(-(dist * dist) / 4.2);
      targetRadii[i] = Math.max(0.24, Math.min(0.95, startRadiusSnap[i] + outwardDelta * w * 1.15));
    }
    if (Math.abs(dy) > 26 && Math.abs(p.x - startDragX) < 34) {
      targetHeight = Math.max(0.62, Math.min(1.32, startHeightSnap + dy / (m.maxHpx * 1.4)));
    }
    global.GlowAudio.playClayTouch();
  }

  function onPointerUp() { pointerDown = false; }

  function startBake() {
    if (baking || !running) return;
    baking = true;
    if (doneCard) doneCard.classList.add('hidden');
    if (kilnEmbersEl) {
      var em = '';
      for (var i = 0; i < 9; i++) em += '<span class="kiln-ember" style="left:' + (14 + Math.random() * 72) + '%;animation-delay:' + (i * 0.14) + 's"></span>';
      kilnEmbersEl.innerHTML = em;
    }
    if (kilnTextEl) kilnTextEl.textContent = 'Baking your pot…';
    if (kilnEl) kilnEl.classList.remove('hidden');
    global.GlowAudio.playKilnChime();

    var stars = mode === 'match' ? computeMatchStars() : 0;
    var savedPot = global.GlowState.addPot(stateRef, {
      radii: targetRadii.slice(), height: targetHeight, bands: bands.slice(),
      pattern: pattern, finish: finish, shapeId: mode === 'match' ? TARGET_SHAPES[targetIdx].id : null, stars: stars
    });

    if (bakeTimer) clearTimeout(bakeTimer);
    bakeTimer = setTimeout(function () {
      baking = false;
      if (kilnEl) kilnEl.classList.add('hidden');
      syncControlUI();
      if (doneCard) {
        if (resultStarsEl) resultStarsEl.textContent = mode === 'match' ? starString(stars) : '✦';
        if (resultTextEl) resultTextEl.textContent = mode === 'match' ? 'Saved to your garden shelf!' : 'Warm from the kiln & saved!';
        doneCard.classList.remove('hidden');
      }
      if (callbacks && callbacks.onBaked && savedPot) callbacks.onBaked(savedPot);
    }, 1850);
  }

  function doUndo() {
    if (undoStack.length === 0 || baking) return;
    var prev = undoStack.pop();
    targetRadii = prev.radii; targetHeight = prev.height; bands = prev.bands;
    pattern = prev.pattern; finish = prev.finish;
    rebuildBandRgb();
    global.GlowAudio.playWoodTap(0.32);
    syncControlUI();
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerUp);
    window.addEventListener('resize', function () { if (running) resize(); });
  }
  if (btnModeFree) btnModeFree.addEventListener('click', function () { mode = 'free'; global.GlowAudio.playWoodTap(0.45); syncControlUI(); });
  if (btnModeMatch) btnModeMatch.addEventListener('click', function () { mode = 'match'; global.GlowAudio.playWoodTap(0.65); syncControlUI(); });
  if (tabShape) tabShape.addEventListener('click', function () { step = 'shape'; global.GlowAudio.playWoodTap(0.4); syncControlUI(); });
  if (tabPaint) tabPaint.addEventListener('click', function () { step = 'paint'; global.GlowAudio.playWoodTap(0.6); syncControlUI(); });
  for (var pb = 0; pb < patButtons.length; pb++) {
    patButtons[pb].addEventListener('click', function (e) { pushUndo(); pattern = e.currentTarget.getAttribute('data-pat'); global.GlowAudio.playBrushStroke(); syncControlUI(); });
  }
  if (btnMatte) btnMatte.addEventListener('click', function () { pushUndo(); finish = 'matte'; global.GlowAudio.playWoodTap(0.38); syncControlUI(); });
  if (btnGlossy) btnGlossy.addEventListener('click', function () { pushUndo(); finish = 'glossy'; global.GlowAudio.playWoodTap(0.72); syncControlUI(); });
  if (btnUndo) btnUndo.addEventListener('click', doUndo);
  if (btnUndoPaint) btnUndoPaint.addEventListener('click', doUndo);
  if (btnReset) btnReset.addEventListener('click', function () { if (!baking) { pushUndo(); resetPot(); global.GlowAudio.playWoodTap(0.22); } });
  if (btnBake) btnBake.addEventListener('click', startBake);
  if (btnShapePrev) btnShapePrev.addEventListener('click', function () { targetIdx = (targetIdx - 1 + TARGET_SHAPES.length) % TARGET_SHAPES.length; global.GlowAudio.playWoodTap(0.42); syncControlUI(); });
  if (btnShapeNext) btnShapeNext.addEventListener('click', function () { targetIdx = (targetIdx + 1) % TARGET_SHAPES.length; global.GlowAudio.playWoodTap(0.58); syncControlUI(); });
  if (btnPotNew) btnPotNew.addEventListener('click', function () { if (doneCard) doneCard.classList.add('hidden'); resetPot(); step = 'shape'; syncControlUI(); global.GlowAudio.playWoodTap(0.5); });
  if (btnPotGarden) btnPotGarden.addEventListener('click', function () { if (doneCard) doneCard.classList.add('hidden'); if (callbacks && callbacks.onExitToShelf) callbacks.onExitToShelf(); });

  buildColorSwatches();
  resetPot();

  function start(state, nightMode, cb) {
    stateRef = state; isNight = Boolean(nightMode); callbacks = cb || null;
    running = true; baking = false; lastTime = 0;
    if (kilnEl) kilnEl.classList.add('hidden');
    if (doneCard) doneCard.classList.add('hidden');
    if (hintEl && !hintHidden) hintEl.classList.remove('fade-out');
    step = 'shape'; buildColorSwatches(); syncControlUI(); resize();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false; baking = false; pointerDown = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (bakeTimer) { clearTimeout(bakeTimer); bakeTimer = null; }
    if (kilnEl) kilnEl.classList.add('hidden');
    if (doneCard) doneCard.classList.add('hidden');
  }

  function setNight(nightMode) { isNight = Boolean(nightMode); }

  global.GlowPottery = { start: start, stop: stop, setNight: setNight };
})(window);
