/* Game 3: Magic Pottery Wheel — real-time lightweight 3D lathe pot, soft clay shaping, painting, patterns, kiln bake & Match mode */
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
  var SEGS = 28; // Smooth real-3D cylinder silhouette, ultra-fast on Redmi 13C 5G
  var CLAY_BASE = '#c97e54';

  var GLAZE_COLORS = [
    '#c97e54', '#f2e6cf', '#6db8d9', '#77b37a', '#f2c15a',
    '#e8837e', '#a985c9', '#526e94', '#4d8a6e', '#f2a572'
  ];

  // 6 gentle Match the Shape targets (14 radii from bottom ring 0 to top rim ring 13)
  var TARGET_SHAPES = [
    {
      id: 'vase', name: 'Vase', height: 1.12,
      radii: [0.46, 0.56, 0.68, 0.76, 0.76, 0.68, 0.54, 0.42, 0.36, 0.35, 0.37, 0.42, 0.48, 0.52]
    },
    {
      id: 'bowl', name: 'Bowl', height: 0.72,
      radii: [0.40, 0.52, 0.64, 0.74, 0.80, 0.84, 0.86, 0.86, 0.85, 0.83, 0.80, 0.78, 0.76, 0.76]
    },
    {
      id: 'bottle', name: 'Bottle', height: 1.24,
      radii: [0.54, 0.64, 0.72, 0.74, 0.72, 0.62, 0.48, 0.36, 0.30, 0.28, 0.28, 0.29, 0.32, 0.35]
    },
    {
      id: 'cup', name: 'Cup', height: 0.88,
      radii: [0.48, 0.50, 0.52, 0.54, 0.56, 0.57, 0.58, 0.59, 0.60, 0.60, 0.61, 0.62, 0.63, 0.65]
    },
    {
      id: 'jar', name: 'Honey Jar', height: 0.96,
      radii: [0.48, 0.62, 0.74, 0.82, 0.84, 0.82, 0.76, 0.68, 0.58, 0.50, 0.48, 0.52, 0.58, 0.62]
    },
    {
      id: 'goblet', name: 'Goblet', height: 1.18,
      radii: [0.56, 0.44, 0.30, 0.26, 0.26, 0.32, 0.46, 0.58, 0.66, 0.70, 0.72, 0.73, 0.74, 0.75]
    }
  ];

  var running = false;
  var rafId = null;
  var lastTime = 0;
  var stateRef = null;
  var callbacks = null;
  var isNight = false;

  var width = 460;
  var height = 360;
  var dpr = 1;

  // Pot state
  var mode = 'free';        // 'free' | 'match'
  var step = 'shape';       // 'shape' | 'paint'
  var targetIdx = 0;
  var spinAngle = 0;
  var radii = [];
  var targetRadii = [];
  var potHeight = 0.98;
  var targetHeight = 0.98;
  var bands = [];
  var pattern = 'none';
  var finish = 'matte';
  var selectedColor = GLAZE_COLORS[2];
  var undoStack = [];
  var baking = false;
  var bakeTimer = null;
  var hintHidden = false;

  // Drag shaping / painting
  var pointerDown = false;
  var activeRing = -1;
  var dragHeightMode = false;
  var startDragX = 0;
  var startDragY = 0;
  var startRadiusSnap = [];
  var startHeightSnap = 1.0;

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
      var r = 0.56 + Math.sin((i / (RINGS - 1)) * Math.PI) * 0.08;
      radii.push(r);
      targetRadii.push(r);
      bands.push(CLAY_BASE);
    }
    potHeight = 0.96;
    targetHeight = 0.96;
    pattern = 'none';
    finish = 'matte';
    undoStack = [];
    syncControlUI();
  }

  function buildColorSwatches() {
    if (!colorsEl) return;
    var html = '';
    for (var i = 0; i < GLAZE_COLORS.length; i++) {
      var c = GLAZE_COLORS[i];
      html += '<button type="button" class="swatch-btn' + (c === selectedColor ? ' active' : '') + '" data-color="' + c + '" style="background:' + c + '" aria-label="Colour ' + (i + 1) + '"></button>';
    }
    colorsEl.innerHTML = html;
    var btns = colorsEl.querySelectorAll('.swatch-btn');
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener('click', function (e) {
        selectedColor = e.currentTarget.getAttribute('data-color');
        global.GlowAudio.playWoodTap(0.55);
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
    if (tabPaint) tabPaint.classList.toggle('active', step === 'paint');
    if (panelShape) panelShape.classList.toggle('hidden', step !== 'shape');
    if (panelPaint) panelPaint.classList.toggle('hidden', step !== 'paint');
    if (btnMatte) btnMatte.classList.toggle('active', finish === 'matte');
    if (btnGlossy) btnGlossy.classList.toggle('active', finish === 'glossy');

    if (hintEl) {
      hintEl.textContent = step === 'shape'
        ? 'Drag clay in, out, up or down'
        : 'Tap or slide across the pot to paint bands';
    }

    if (shapeTipEl) {
      shapeTipEl.textContent = mode === 'match'
        ? 'Shape your clay to match the faint outline, then paint and bake!'
        : 'Push in or pull out the sides. Drag the top up or down for height.';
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
    width = Math.max(240, rect.width || window.innerWidth * 0.56);
    height = Math.max(220, rect.height || window.innerHeight);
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

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shadeColor(hex, diff, spec, alpha) {
    var rgb = hexToRgb(hex);
    var r = Math.max(0, Math.min(255, Math.round(rgb[0] * diff + 255 * spec)));
    var g = Math.max(0, Math.min(255, Math.round(rgb[1] * diff + 255 * spec)));
    var b = Math.max(0, Math.min(255, Math.round(rgb[2] * diff + 255 * spec)));
    if (typeof alpha === 'number') return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function patternColorFor(hex, u, vIdx) {
    if (pattern === 'none') return null;
    // Wrap pattern cleanly around 3D surface using normalized angle u in [0, 1) and ring index vIdx
    if (pattern === 'stripes') {
      if (vIdx % 2 === 1 && vIdx > 0 && vIdx < RINGS - 1) return '#fff8eb';
      return null;
    }
    if (pattern === 'dots') {
      var dotU = (u * 10) % 1;
      if (vIdx >= 2 && vIdx <= RINGS - 3 && vIdx % 2 === 0 && Math.abs(dotU - 0.5) < 0.24) return '#fff8eb';
      return null;
    }
    if (pattern === 'waves') {
      var wave = Math.sin(u * Math.PI * 12) * 0.5 + 0.5;
      if (vIdx >= 3 && vIdx <= RINGS - 4 && Math.abs(vIdx - 6.5) < 2.2) {
        if ((wave > 0.55 && vIdx % 2 === 0) || (wave <= 0.45 && vIdx % 2 === 1)) return '#fff8eb';
      }
      return null;
    }
    if (pattern === 'zig') {
      var tri = Math.abs(((u * 8) % 1) - 0.5) * 2;
      if (vIdx >= 2 && vIdx <= RINGS - 3 && ((vIdx % 3 === 0 && tri > 0.5) || (vIdx % 3 === 1 && tri <= 0.5))) {
        return '#fff5e0';
      }
    }
    return null;
  }

  function drawWheel(m) {
    var wr = m.maxRpx * 1.24;
    var wy = m.baseY + 8;

    // Ground/bench shadow beneath wheel
    ctx.save();
    var sh = ctx.createRadialGradient(m.cx, wy + 22, wr * 0.2, m.cx, wy + 22, wr * 1.35);
    sh.addColorStop(0, 'rgba(30, 18, 10, 0.42)');
    sh.addColorStop(1, 'rgba(30, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(m.cx, wy + 22, wr * 1.25, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thick rim of the spinning wooden potter's wheel head
    var sideG = ctx.createLinearGradient(m.cx - wr, wy, m.cx + wr, wy);
    sideG.addColorStop(0, '#5a3f2f');
    sideG.addColorStop(0.3, '#9a7052');
    sideG.addColorStop(0.75, '#73513a');
    sideG.addColorStop(1, '#442f22');
    ctx.fillStyle = sideG;
    ctx.beginPath();
    ctx.ellipse(m.cx, wy + 13, wr, wr * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(m.cx - wr, wy, wr * 2, 13);

    // Top flat spinning wooden wheel surface
    var topG = ctx.createRadialGradient(m.cx - wr * 0.25, wy - wr * 0.08, 8, m.cx, wy, wr);
    topG.addColorStop(0, '#dfb88e');
    topG.addColorStop(0.55, '#b68961');
    topG.addColorStop(1, '#845f42');
    ctx.fillStyle = topG;
    ctx.beginPath();
    ctx.ellipse(m.cx, wy, wr, wr * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Concentric spinning grooves & subtle rotating marker tick so rotation feels real!
    ctx.strokeStyle = 'rgba(72, 46, 26, 0.28)';
    ctx.lineWidth = 1.6;
    for (var g = 1; g <= 3; g++) {
      ctx.beginPath();
      ctx.ellipse(m.cx, wy, wr * (0.45 + g * 0.16), wr * 0.21 * (0.45 + g * 0.16), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    var tx = m.cx + Math.cos(spinAngle) * wr * 0.86;
    var ty = wy + Math.sin(spinAngle) * wr * 0.21 * 0.86;
    ctx.fillStyle = 'rgba(255, 240, 210, 0.55)';
    ctx.beginPath();
    ctx.ellipse(tx, ty, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft cast contact shadow right under the pot base
    var baseR = radii[0] * m.maxRpx;
    ctx.fillStyle = 'rgba(38, 22, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(m.cx + 3, m.baseY + 6, baseR * 1.12, baseR * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Smooth silky real-looking 3D pottery renderer (zero blocky facets!)
  function drawPot3D(m) {
    var totalH = potHeight * m.maxHpx;
    var ringH = totalH / (RINGS - 1);
    var persp = 0.20;
    var isGlossy = finish === 'glossy';

    // Draw each horizontal curved band seamlessly with a smooth multi-stop studio gradient!
    for (var i = 0; i < RINGS - 1; i++) {
      var r0 = radii[i] * m.maxRpx;
      var r1 = radii[i + 1] * m.maxRpx;
      var y0 = m.baseY - i * ringH;
      var y1 = m.baseY - (i + 1) * ringH;
      var colBase = bands[i] || CLAY_BASE;
      var dr = (r1 - r0) / Math.max(1, ringH);
      var slopeLight = Math.max(0.78, Math.min(1.16, 1.0 - dr * 0.26));
      var ao = 0.80 + 0.20 * Math.min(1, i / 3.5);
      var maxW = Math.max(r0, r1);

      // Continuous soft 3D cylinder light wrap (left shadow -> bright studio key -> warm body -> deep right shadow -> cool rim)
      var g = ctx.createLinearGradient(m.cx - maxW, 0, m.cx + maxW, 0);
      g.addColorStop(0.00, shadeColor(colBase, 0.56 * slopeLight * ao, 0));
      g.addColorStop(0.18, shadeColor(colBase, 0.88 * slopeLight * ao, 0.05));
      g.addColorStop(0.32, shadeColor(colBase, 1.12 * slopeLight * ao, isGlossy ? 0.36 : 0.10));
      g.addColorStop(0.46, shadeColor(colBase, 1.04 * slopeLight * ao, isGlossy ? 0.12 : 0.03));
      g.addColorStop(0.76, shadeColor(colBase, 0.68 * slopeLight * ao, 0));
      g.addColorStop(0.92, shadeColor(colBase, 0.44 * slopeLight * ao, 0));
      g.addColorStop(1.00, shadeColor(colBase, 0.62 * slopeLight * ao, 0.04));

      // Smooth curved band path (front bottom arc -> right edge -> front top arc -> left edge)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(m.cx, y0, r0, r0 * persp, 0, 0, Math.PI, false);
      ctx.lineTo(m.cx - r1, y1);
      ctx.ellipse(m.cx, y1, r1, r1 * persp, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();

      // Subtle wet-clay horizontal throwing groove line
      if (pattern === 'none' && !isGlossy && i > 0) {
        ctx.strokeStyle = 'rgba(60, 32, 16, 0.09)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(m.cx, y0, r0, r0 * persp, 0, 0.08, Math.PI - 0.08, false);
        ctx.stroke();
      }

      // Wrapped 3D patterns clipped smoothly to this band!
      if (pattern !== 'none' && i > 0 && i < RINGS - 1) {
        ctx.clip();
        var midY = (y0 + y1) * 0.5 + (r0 + r1) * 0.5 * persp * 0.5;
        var midR = (r0 + r1) * 0.5;

        if (pattern === 'stripes' && i % 2 === 1) {
          ctx.fillStyle = 'rgba(255, 248, 234, 0.86)';
          ctx.beginPath();
          ctx.ellipse(m.cx, y0 - ringH * 0.35, midR * 1.04, midR * persp, 0, 0, Math.PI, false);
          ctx.ellipse(m.cx, y0 - ringH * 0.72, midR * 1.04, midR * persp, 0, Math.PI, 0, true);
          ctx.closePath();
          ctx.fill();
        } else if (pattern === 'dots' && i % 2 === 0 && i >= 2 && i <= RINGS - 3) {
          var countD = 10;
          for (var d = 0; d < countD; d++) {
            var da = (d / countD) * Math.PI * 2 + spinAngle;
            if (Math.sin(da) < 0.05) continue;
            var dx = m.cx + Math.cos(da) * midR * 0.98;
            var dy = (y0 + y1) * 0.5 + Math.sin(da) * midR * persp * 0.92;
            var foreshorten = Math.max(0.2, Math.sin(da));
            ctx.fillStyle = 'rgba(255, 248, 234, ' + (0.62 + foreshorten * 0.3) + ')';
            ctx.beginPath();
            ctx.ellipse(dx, dy, 4.8 * foreshorten, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (pattern === 'waves' && i >= 4 && i <= RINGS - 5) {
          ctx.strokeStyle = 'rgba(255, 248, 234, 0.82)';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (var ws = 0; ws <= 28; ws++) {
            var wa = (ws / 28) * Math.PI;
            var wx = m.cx + Math.cos(wa) * midR * 1.01;
            var wy = midY - ringH * 0.35 + Math.sin(wa + spinAngle) * 0 + Math.sin((wa + spinAngle) * 6) * 4.5;
            if (ws === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        } else if (pattern === 'zig' && i >= 3 && i <= RINGS - 4 && i % 3 === 0) {
          ctx.strokeStyle = 'rgba(255, 245, 224, 0.84)';
          ctx.lineWidth = 3;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var zs = 0; zs <= 16; zs++) {
            var za = (zs / 16) * Math.PI;
            var zx = m.cx + Math.cos(za) * midR * 1.01;
            var zy = midY - ringH * 0.4 + ((zs % 2 === 0) ? -5.5 : 5.5);
            if (zs === 0) ctx.moveTo(zx, zy); else ctx.lineTo(zx, zy);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Continuous smooth vertical glossy specular reflection ribbon!
    if (isGlossy) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var gl = 1; gl < RINGS - 1; gl++) {
        var gx = m.cx - radii[gl] * m.maxRpx * 0.42;
        var gy = m.baseY - gl * ringH + radii[gl] * m.maxRpx * persp * 0.88;
        if (gl === 1) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Thick rounded 3D top rim & shadowed hollow interior!
    var rimR = radii[RINGS - 1] * m.maxRpx;
    var rimY = m.baseY - totalH;
    var rimCol = bands[RINGS - 1] || CLAY_BASE;

    ctx.save();
    ctx.fillStyle = shadeColor(rimCol, 1.05, isGlossy ? 0.32 : 0.08);
    ctx.beginPath();
    ctx.ellipse(m.cx, rimY, rimR, rimR * persp, 0, 0, Math.PI * 2);
    ctx.fill();

    var inR = Math.max(8, rimR * 0.80);
    var inG = ctx.createLinearGradient(m.cx, rimY - inR * persp, m.cx, rimY + inR * persp);
    inG.addColorStop(0, shadeColor(rimCol, 0.34, 0));
    inG.addColorStop(0.6, shadeColor(rimCol, 0.56, 0));
    inG.addColorStop(1, shadeColor(rimCol, 0.28, 0));
    ctx.fillStyle = inG;
    ctx.beginPath();
    ctx.ellipse(m.cx, rimY + 1, inR, inR * persp * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isGlossy) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.66)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(m.cx, rimY, rimR * 0.92, rimR * persp * 0.92, 0, Math.PI * 1.15, Math.PI * 1.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMatchOutline(m) {
    if (mode !== 'match' || (doneCard && !doneCard.classList.contains('hidden'))) return;
    var sh = TARGET_SHAPES[targetIdx];
    var totalH = sh.height * m.maxHpx;
    var ringH = totalH / (RINGS - 1);

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = isNight ? 'rgba(255, 240, 178, 0.78)' : 'rgba(56, 98, 72, 0.68)';

    // Left silhouette
    ctx.beginPath();
    for (var i = 0; i < RINGS; i++) {
      var lx = m.cx - sh.radii[i] * m.maxRpx;
      var ly = m.baseY - i * ringH;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();

    // Right silhouette
    ctx.beginPath();
    for (var j = 0; j < RINGS; j++) {
      var rx = m.cx + sh.radii[j] * m.maxRpx;
      var ry = m.baseY - j * ringH;
      if (j === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    // Rim ellipse hint
    ctx.beginPath();
    ctx.ellipse(m.cx, m.baseY - totalH, sh.radii[RINGS - 1] * m.maxRpx, sh.radii[RINGS - 1] * m.maxRpx * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function computeMatchStars() {
    var sh = TARGET_SHAPES[targetIdx];
    var diffSum = 0;
    for (var i = 0; i < RINGS; i++) {
      diffSum += Math.abs(targetRadii[i] - sh.radii[i]);
    }
    var avgR = diffSum / RINGS;
    var hDiff = Math.abs(targetHeight - sh.height);
    var totalErr = avgR + hDiff * 0.35;
    if (totalErr < 0.09) return 3;
    if (totalErr < 0.17) return 2;
    return 1;
  }

  function update(dt) {
    spinAngle += dt * (baking ? 0.5 : 2.3);
    // Soft clay easing makes shaping feel buttery and alive
    for (var i = 0; i < RINGS; i++) {
      radii[i] += (targetRadii[i] - radii[i]) * Math.min(1, dt * 12);
    }
    potHeight += (targetHeight - potHeight) * Math.min(1, dt * 10);
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    var m = getMetrics();
    drawWheel(m);
    drawPot3D(m);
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
    var totalH = targetHeight * m.maxHpx;
    var norm = (m.baseY - py) / Math.max(40, totalH);
    var idx = Math.max(0, Math.min(RINGS - 1, Math.round(norm * (RINGS - 1))));
    bands[idx] = selectedColor;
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

    if (!hintHidden && hintEl) {
      hintHidden = true;
      hintEl.classList.add('fade-out');
    }

    if (step === 'paint') {
      paintAtY(p.y);
      return;
    }

    var totalH = targetHeight * m.maxHpx;
    var norm = (m.baseY - p.y) / Math.max(40, totalH);
    dragHeightMode = norm > 0.84;
    activeRing = Math.max(0, Math.min(RINGS - 1, Math.round(norm * (RINGS - 1))));
    startRadiusSnap = targetRadii.slice();
    startHeightSnap = targetHeight;
    global.GlowAudio.playClayTouch();
  }

  function onPointerMove(e) {
    if (!running || !pointerDown || baking) return;
    var p = getPointerPos(e);
    var m = getMetrics();

    if (step === 'paint') {
      paintAtY(p.y);
      return;
    }

    var dy = startDragY - p.y;
    if (dragHeightMode) {
      targetHeight = Math.max(0.62, Math.min(1.32, startHeightSnap + dy / m.maxHpx));
      global.GlowAudio.playClayTouch();
      return;
    }

    // Symmetrical push in / pull out relative to pot centerline
    var sideSign = startDragX >= m.cx ? 1 : -1;
    var outwardDelta = ((p.x - startDragX) * sideSign) / m.maxRpx;
    var totalH = targetHeight * m.maxHpx;
    var curNorm = (m.baseY - p.y) / Math.max(40, totalH);
    var centerRing = Math.max(0, Math.min(RINGS - 1, curNorm * (RINGS - 1)));

    // Smooth bell-curve brush affects nearby rings gently for soft clay contours
    for (var i = 0; i < RINGS; i++) {
      var dist = Math.abs(i - centerRing);
      if (dist > 3.6) continue;
      var w = Math.exp(-(dist * dist) / 3.4);
      targetRadii[i] = Math.max(0.24, Math.min(0.95, startRadiusSnap[i] + outwardDelta * w * 1.15));
    }
    // Slight vertical height nudge if dragging strongly up/down anywhere
    if (Math.abs(dy) > 26 && Math.abs(p.x - startDragX) < 34) {
      targetHeight = Math.max(0.62, Math.min(1.32, startHeightSnap + dy / (m.maxHpx * 1.4)));
    }
    global.GlowAudio.playClayTouch();
  }

  function onPointerUp() {
    pointerDown = false;
  }

  function startBake() {
    if (baking || !running) return;
    baking = true;
    if (doneCard) doneCard.classList.add('hidden');
    if (kilnEmbersEl) {
      var em = '';
      for (var i = 0; i < 9; i++) {
        em += '<span class="kiln-ember" style="left:' + (14 + Math.random() * 72) + '%;animation-delay:' + (i * 0.14) + 's"></span>';
      }
      kilnEmbersEl.innerHTML = em;
    }
    if (kilnTextEl) kilnTextEl.textContent = 'Baking your pot…';
    if (kilnEl) kilnEl.classList.remove('hidden');
    global.GlowAudio.playKilnChime();

    var stars = mode === 'match' ? computeMatchStars() : 0;
    var savedPot = global.GlowState.addPot(stateRef, {
      radii: targetRadii.slice(),
      height: targetHeight,
      bands: bands.slice(),
      pattern: pattern,
      finish: finish,
      shapeId: mode === 'match' ? TARGET_SHAPES[targetIdx].id : null,
      stars: stars
    });

    if (bakeTimer) clearTimeout(bakeTimer);
    bakeTimer = setTimeout(function () {
      baking = false;
      if (kilnEl) kilnEl.classList.add('hidden');
      syncControlUI();
      if (doneCard) {
        if (mode === 'match') {
          if (resultStarsEl) resultStarsEl.textContent = starString(stars);
          if (resultTextEl) resultTextEl.textContent = 'Saved to your garden shelf!';
        } else {
          if (resultStarsEl) resultStarsEl.textContent = '✦';
          if (resultTextEl) resultTextEl.textContent = 'Warm from the kiln & saved!';
        }
        doneCard.classList.remove('hidden');
      }
      if (callbacks && callbacks.onBaked && savedPot) {
        callbacks.onBaked(savedPot);
      }
    }, 1850);
  }

  function doUndo() {
    if (undoStack.length === 0 || baking) return;
    var prev = undoStack.pop();
    targetRadii = prev.radii;
    targetHeight = prev.height;
    bands = prev.bands;
    pattern = prev.pattern;
    finish = prev.finish;
    global.GlowAudio.playWoodTap(0.32);
    syncControlUI();
  }

  // Bind UI controls once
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

  if (btnModeFree) {
    btnModeFree.addEventListener('click', function () {
      mode = 'free';
      global.GlowAudio.playWoodTap(0.45);
      syncControlUI();
    });
  }
  if (btnModeMatch) {
    btnModeMatch.addEventListener('click', function () {
      mode = 'match';
      global.GlowAudio.playWoodTap(0.65);
      syncControlUI();
    });
  }
  if (tabShape) {
    tabShape.addEventListener('click', function () {
      step = 'shape';
      global.GlowAudio.playWoodTap(0.4);
      syncControlUI();
    });
  }
  if (tabPaint) {
    tabPaint.addEventListener('click', function () {
      step = 'paint';
      global.GlowAudio.playWoodTap(0.6);
      syncControlUI();
    });
  }
  for (var pb = 0; pb < patButtons.length; pb++) {
    patButtons[pb].addEventListener('click', function (e) {
      pushUndo();
      pattern = e.currentTarget.getAttribute('data-pat');
      global.GlowAudio.playBrushStroke();
      syncControlUI();
    });
  }
  if (btnMatte) {
    btnMatte.addEventListener('click', function () {
      pushUndo();
      finish = 'matte';
      global.GlowAudio.playWoodTap(0.38);
      syncControlUI();
    });
  }
  if (btnGlossy) {
    btnGlossy.addEventListener('click', function () {
      pushUndo();
      finish = 'glossy';
      global.GlowAudio.playWoodTap(0.72);
      syncControlUI();
    });
  }
  if (btnUndo) btnUndo.addEventListener('click', doUndo);
  if (btnUndoPaint) btnUndoPaint.addEventListener('click', doUndo);
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      if (baking) return;
      pushUndo();
      resetPot();
      global.GlowAudio.playWoodTap(0.22);
    });
  }
  if (btnBake) btnBake.addEventListener('click', startBake);
  if (btnShapePrev) {
    btnShapePrev.addEventListener('click', function () {
      targetIdx = (targetIdx - 1 + TARGET_SHAPES.length) % TARGET_SHAPES.length;
      global.GlowAudio.playWoodTap(0.42);
      syncControlUI();
    });
  }
  if (btnShapeNext) {
    btnShapeNext.addEventListener('click', function () {
      targetIdx = (targetIdx + 1) % TARGET_SHAPES.length;
      global.GlowAudio.playWoodTap(0.58);
      syncControlUI();
    });
  }
  if (btnPotNew) {
    btnPotNew.addEventListener('click', function () {
      if (doneCard) doneCard.classList.add('hidden');
      resetPot();
      step = 'shape';
      syncControlUI();
      global.GlowAudio.playWoodTap(0.5);
    });
  }
  if (btnPotGarden) {
    btnPotGarden.addEventListener('click', function () {
      if (doneCard) doneCard.classList.add('hidden');
      if (callbacks && callbacks.onExitToShelf) callbacks.onExitToShelf();
    });
  }

  buildColorSwatches();
  resetPot();

  function start(state, nightMode, cb) {
    stateRef = state;
    isNight = Boolean(nightMode);
    callbacks = cb || null;
    running = true;
    baking = false;
    lastTime = 0;
    if (kilnEl) kilnEl.classList.add('hidden');
    if (doneCard) doneCard.classList.add('hidden');
    if (hintEl && !hintHidden) hintEl.classList.remove('fade-out');
    step = 'shape';
    syncControlUI();
    resize();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    baking = false;
    pointerDown = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (bakeTimer) {
      clearTimeout(bakeTimer);
      bakeTimer = null;
    }
    if (kilnEl) kilnEl.classList.add('hidden');
    if (doneCard) doneCard.classList.add('hidden');
  }

  function setNight(nightMode) {
    isNight = Boolean(nightMode);
  }

  global.GlowPottery = {
    start: start,
    stop: stop,
    setNight: setNight
  };
})(window);
