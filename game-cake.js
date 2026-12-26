/* Game 5: Cake Studio — 3D-looking rotating cake builder with spreadable cream, smooth piping, drag-drop toppings, 8 animal orders & Free Make candles */
(function (global) {
  'use strict';

  var SPONGE_COLORS = [
    { hex: '#f6d89e', name: 'Vanilla' },
    { hex: '#f6b0c4', name: 'Berry' },
    { hex: '#8b5a3c', name: 'Choco' },
    { hex: '#f7e278', name: 'Lemon' },
    { hex: '#9bd492', name: 'Matcha' },
    { hex: '#9cb4f0', name: 'Blueberry' }
  ];

  var CREAM_COLORS = [
    { hex: '#fffaf0', name: 'White' },
    { hex: '#ffb8cf', name: 'Pink' },
    { hex: '#8a5a42', name: 'Choco' },
    { hex: '#fff09c', name: 'Lemon' },
    { hex: '#a8ebd2', name: 'Mint' },
    { hex: '#c9a8f5', name: 'Lavender' }
  ];

  var TOPPING_DEFS = [
    { type: 'strawberry', label: 'Berry' },
    { type: 'blueberry',  label: 'Blue' },
    { type: 'cherry',     label: 'Cherry' },
    { type: 'blossom',    label: 'Blossom' },
    { type: 'daisy',      label: 'Daisy' },
    { type: 'sprinkles',  label: 'Sprinkle' },
    { type: 'candle',     label: 'Candle' }
  ];

  // 8 Animal Customer Orders — easy to harder, forgiving 3-star scoring, no timer, no losing!
  var ORDERS = [
    {
      id: 1, animal: 'bunny', name: 'Bunny',
      shape: 'round', layers: 1, sponge: '#f6d89e', cream: '#fffaf0',
      needCream: true, pipes: [], toppings: ['strawberry']
    },
    {
      id: 2, animal: 'kitty', name: 'Kitty',
      shape: 'round', layers: 1, sponge: '#f6b0c4', cream: '#ffb8cf',
      needCream: true, pipes: [], toppings: ['cherry', 'cherry']
    },
    {
      id: 3, animal: 'puppy', name: 'Puppy',
      shape: 'square', layers: 2, sponge: '#8b5a3c', cream: '#fffaf0',
      needCream: true, pipes: [], toppings: ['sprinkles']
    },
    {
      id: 4, animal: 'bear', name: 'Bear',
      shape: 'round', layers: 2, sponge: '#f7e278', cream: '#fffaf0',
      needCream: true, pipes: ['dot'], toppings: ['daisy']
    },
    {
      id: 5, animal: 'fox', name: 'Fox',
      shape: 'heart', layers: 2, sponge: '#f6b0c4', cream: '#ffb8cf',
      needCream: true, pipes: ['swirl'], toppings: ['blueberry', 'blueberry']
    },
    {
      id: 6, animal: 'owl', name: 'Owl',
      shape: 'square', layers: 3, sponge: '#8b5a3c', cream: '#8a5a42',
      needCream: true, pipes: ['line'], toppings: ['strawberry', 'strawberry']
    },
    {
      id: 7, animal: 'panda', name: 'Panda',
      shape: 'heart', layers: 3, sponge: '#f6d89e', cream: '#a8ebd2',
      needCream: true, pipes: ['swirl'], toppings: ['blossom', 'blossom', 'sprinkles']
    },
    {
      id: 8, animal: 'deer', name: 'Deer',
      shape: 'round', layers: 3, sponge: '#9cb4f0', cream: '#c9a8f5',
      needCream: true, pipes: ['line', 'swirl'], toppings: ['strawberry', 'blueberry', 'cherry', 'candle']
    }
  ];

  var stateRef = null;
  var callbacks = null;
  var active = false;
  var skyTheme = 'day';
  var isNight = false;

  var cakeMode = 'free'; // 'free' | 'orders'
  var stepTab = 'base';  // 'base' | 'cream' | 'pipe' | 'top'
  var currentOrder = 1;  // 1..8
  var pipeStyle = 'swirl'; // 'swirl' | 'line' | 'dot'
  var pipeColor = CREAM_COLORS[1].hex;
  var eraseMode = false;
  var activeToppingTool = 'strawberry';

  var cake = makeDefaultCake();
  var undoStack = [];
  var smokePuffs = [];
  var sparkles = [];

  var rotAngle = 0; // radians — rotates cake & all decorations locked on top!
  var rafId = null;
  var lastTs = 0;
  var animT = 0;
  var toastTimer = null;

  // Pointer interaction state
  var ptrId = null;
  var ptrAction = ''; // 'stand' | 'cream' | 'pipeLine' | 'dragTop' | 'erase'
  var standLastX = 0;
  var curStroke = null;
  var dragTopIdx = -1;
  var draftDirty = false;
  var logicalW = 380, logicalH = 260;

  var dom = {};

  function makeDefaultCake() {
    return {
      shape: 'round',
      layers: 2,
      sponge: '#f6d89e',
      cream: '#fffaf0',
      creamCov: 0,
      creamBlobs: [],
      pipes: [],
      toppings: [],
      orderId: 0,
      stars: 0
    };
  }

  function cloneCake(c) {
    return {
      shape: c.shape,
      layers: c.layers,
      sponge: c.sponge,
      cream: c.cream,
      creamCov: c.creamCov,
      creamBlobs: (c.creamBlobs || []).map(function (b) { return { x: b.x, y: b.y, r: b.r, c: b.c }; }),
      pipes: (c.pipes || []).map(function (p) {
        if (p.type === 'line') return { type: 'line', c: p.c, pts: (p.pts || []).map(function (pt) { return [pt[0], pt[1]]; }) };
        return { type: p.type, c: p.c, x: p.x, y: p.y };
      }),
      toppings: (c.toppings || []).map(function (t) {
        var o = { type: t.type, x: t.x, y: t.y };
        if (t.type === 'candle') o.lit = Boolean(t.lit);
        if (t.col) o.col = t.col;
        return o;
      }),
      orderId: c.orderId || 0,
      stars: c.stars || 0
    };
  }

  function shade(hex, amt) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex || '#f6d89e';
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function animalSVG(animal) {
    var head = '#f5e1c8', ear = '#e8c4a6', inner = '#ffb8c9';
    var ears = '';
    var nose = '<circle cx="16" cy="18" r="2.2" fill="#593a32"/>';
    if (animal === 'bunny') {
      head = '#fff5ee'; ear = '#fff5ee';
      ears = '<ellipse cx="10" cy="6" rx="4" ry="8" fill="#fff5ee" stroke="#9e8274" stroke-width="1.3"/><ellipse cx="22" cy="6" rx="4" ry="8" fill="#fff5ee" stroke="#9e8274" stroke-width="1.3"/><ellipse cx="10" cy="7" rx="2" ry="5" fill="#ffb8c9"/><ellipse cx="22" cy="7" rx="2" ry="5" fill="#ffb8c9"/>';
    } else if (animal === 'kitty') {
      head = '#ffe6cc';
      ears = '<path d="M5 13 L8 4 L14 10 Z" fill="#ffe6cc" stroke="#9e7858" stroke-width="1.3"/><path d="M27 13 L24 4 L18 10 Z" fill="#ffe6cc" stroke="#9e7858" stroke-width="1.3"/>';
    } else if (animal === 'puppy') {
      head = '#e8c8a0';
      ears = '<ellipse cx="5" cy="17" rx="4.5" ry="7.5" fill="#a87549" stroke="#664428" stroke-width="1.2"/><ellipse cx="27" cy="17" rx="4.5" ry="7.5" fill="#a87549" stroke="#664428" stroke-width="1.2"/>';
    } else if (animal === 'bear') {
      head = '#c99366';
      ears = '<circle cx="7" cy="9" r="5" fill="#c99366" stroke="#6e4424" stroke-width="1.3"/><circle cx="25" cy="9" r="5" fill="#c99366" stroke="#6e4424" stroke-width="1.3"/>';
    } else if (animal === 'fox') {
      head = '#f2955a';
      ears = '<path d="M4 13 L7 3 L14 10 Z" fill="#f2955a" stroke="#854220" stroke-width="1.3"/><path d="M28 13 L25 3 L18 10 Z" fill="#f2955a" stroke="#854220" stroke-width="1.3"/>';
    } else if (animal === 'owl') {
      head = '#b59472';
      ears = '<path d="M5 12 L8 5 L13 10 Z" fill="#8f6d4c"/><path d="M27 12 L24 5 L19 10 Z" fill="#8f6d4c"/>';
      nose = '<path d="M13 16 L16 20 L19 16 Z" fill="#f2b24a"/>';
    } else if (animal === 'panda') {
      head = '#ffffff';
      ears = '<circle cx="7" cy="9" r="4.8" fill="#3a3236"/><circle cx="25" cy="9" r="4.8" fill="#3a3236"/>';
    } else {
      head = '#dfb186';
      ears = '<path d="M9 10 L5 2 M9 6 L12 3 M23 10 L27 2 M23 6 L20 3" stroke="#7d5232" stroke-width="2" stroke-linecap="round"/>';
    }
    var patches = animal === 'panda'
      ? '<ellipse cx="11" cy="15" rx="3.4" ry="2.8" fill="#3a3236"/><ellipse cx="21" cy="15" rx="3.4" ry="2.8" fill="#3a3236"/>' : '';
    return '<svg viewBox="0 0 32 30" width="28" height="26" aria-hidden="true">' + ears +
      '<circle cx="16" cy="17" r="10.5" fill="' + head + '" stroke="#6f503e" stroke-width="1.5"/>' + patches +
      '<circle cx="11.5" cy="15" r="1.6" fill="#2d201a"/><circle cx="20.5" cy="15" r="1.6" fill="#2d201a"/>' +
      nose + '<circle cx="8.5" cy="19" r="2" fill="' + inner + '" opacity="0.55"/><circle cx="23.5" cy="19" r="2" fill="' + inner + '" opacity="0.55"/></svg>';
  }

  function orderToPreviewCake(ord) {
    var pipes = [];
    if (ord.pipes.indexOf('dot') >= 0) {
      pipes.push({ type: 'dot', c: ord.cream, x: -0.45, y: 0.2 }, { type: 'dot', c: ord.cream, x: 0.45, y: 0.2 });
    }
    if (ord.pipes.indexOf('swirl') >= 0) {
      pipes.push({ type: 'swirl', c: ord.cream, x: -0.35, y: -0.2 }, { type: 'swirl', c: ord.cream, x: 0.35, y: -0.2 });
    }
    if (ord.pipes.indexOf('line') >= 0) {
      pipes.push({ type: 'line', c: '#fffaf0', pts: [[-0.6, 0], [0, 0.2], [0.6, 0]] });
    }
    var tops = ord.toppings.map(function (t, i) {
      var ang = (i / Math.max(1, ord.toppings.length)) * Math.PI * 2;
      var rad = ord.toppings.length === 1 ? 0 : 0.44;
      return { type: t, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, lit: t === 'candle' };
    });
    return {
      shape: ord.shape, layers: ord.layers, sponge: ord.sponge, cream: ord.cream,
      creamCov: 1, creamBlobs: [{ x: 0, y: 0, r: 0.4, c: ord.cream }],
      pipes: pipes, toppings: tops
    };
  }

  /* Forgiving, kid-friendly 1..3 star scoring — EVERY order is easily winnable with 3 stars! */
  function scoreOrder(cakeObj, ord) {
    if (!ord || !cakeObj) return 1;
    var pts = 0, total = 0;

    // 1. Shape match (1 pt)
    total += 1;
    if (cakeObj.shape === ord.shape) pts += 1;

    // 2. Layers match (1 pt; off by 1 gives half)
    total += 1;
    if (cakeObj.layers === ord.layers) pts += 1;
    else if (Math.abs(cakeObj.layers - ord.layers) === 1) pts += 0.5;

    // 3. Sponge colour (1 pt)
    total += 1;
    if (cakeObj.sponge.toLowerCase() === ord.sponge.toLowerCase()) pts += 1;

    // 4. Cream spread & colour (1 pt)
    if (ord.needCream) {
      total += 1;
      var hasEnoughCream = (cakeObj.creamCov || 0) >= 0.35 || (cakeObj.creamBlobs && cakeObj.creamBlobs.length >= 4);
      if (hasEnoughCream && cakeObj.cream.toLowerCase() === ord.cream.toLowerCase()) pts += 1;
      else if (hasEnoughCream) pts += 0.6;
    }

    // 5. Piping types requested (1 pt per style, any colour accepted!)
    for (var i = 0; i < ord.pipes.length; i++) {
      total += 1;
      var pType = ord.pipes[i];
      var found = (cakeObj.pipes || []).some(function (p) { return p.type === pType; });
      if (found) pts += 1;
    }

    // 6. Toppings requested (1 pt per unique type with count >= needed)
    var needCounts = {};
    for (var ti = 0; ti < ord.toppings.length; ti++) {
      var tt = ord.toppings[ti];
      needCounts[tt] = (needCounts[tt] || 0) + 1;
    }
    var gotCounts = {};
    for (var gi = 0; gi < (cakeObj.toppings || []).length; gi++) {
      var gt = cakeObj.toppings[gi].type;
      gotCounts[gt] = (gotCounts[gt] || 0) + 1;
    }
    var reqKeys = Object.keys(needCounts);
    for (var rk = 0; rk < reqKeys.length; rk++) {
      var k = reqKeys[rk];
      total += 1;
      var g = gotCounts[k] || 0;
      if (g >= needCounts[k]) pts += 1;
      else if (g > 0) pts += 0.5;
    }

    var ratio = total > 0 ? (pts / total) : 1;
    if (ratio >= 0.80) return 3;
    if (ratio >= 0.48) return 2;
    return 1;
  }

  function grabDom() {
    dom.canvas = document.getElementById('cake-canvas');
    dom.ctx = dom.canvas ? dom.canvas.getContext('2d') : null;
    dom.hint = document.getElementById('cake-hint');
    dom.toast = document.getElementById('cake-toast');
    dom.btnFree = document.getElementById('btn-cake-free');
    dom.btnOrders = document.getElementById('btn-cake-orders');
    dom.orderBar = document.getElementById('cake-order-bar');
    dom.btnPrevOrd = document.getElementById('btn-cake-prev');
    dom.btnNextOrd = document.getElementById('btn-cake-next');
    dom.orderName = document.getElementById('cake-order-name');
    dom.orderStars = document.getElementById('cake-order-stars');
    dom.orderCard = document.getElementById('cake-order-card');
    dom.orderPortrait = document.getElementById('cake-order-portrait');
    dom.orderPreview = document.getElementById('cake-order-preview');
    dom.tabBase = document.getElementById('cake-tab-base');
    dom.tabCream = document.getElementById('cake-tab-cream');
    dom.tabPipe = document.getElementById('cake-tab-pipe');
    dom.tabTop = document.getElementById('cake-tab-top');
    dom.panelBase = document.getElementById('cake-panel-base');
    dom.panelCream = document.getElementById('cake-panel-cream');
    dom.panelPipe = document.getElementById('cake-panel-pipe');
    dom.panelTop = document.getElementById('cake-panel-top');
    dom.spongeSwatches = document.getElementById('cake-sponge-swatches');
    dom.creamSwatches = document.getElementById('cake-cream-swatches');
    dom.pipeSwatches = document.getElementById('cake-pipe-swatches');
    dom.topGrid = document.getElementById('cake-top-grid');
    dom.btnCandleToggle = document.getElementById('btn-cake-candles');
    dom.btnUndo = document.getElementById('btn-cake-undo');
    dom.btnErase = document.getElementById('btn-cake-erase');
    dom.btnReset = document.getElementById('btn-cake-reset');
    dom.btnSave = document.getElementById('btn-cake-save');
    dom.btnSaveLabel = document.getElementById('btn-cake-save-label');
    dom.resetModal = document.getElementById('cake-reset-modal');
    dom.btnConfirmReset = document.getElementById('btn-cake-confirm-reset');
    dom.btnCancelReset = document.getElementById('btn-cake-cancel-reset');
    dom.winCard = document.getElementById('cake-win-card');
    dom.winStars = document.getElementById('cake-win-stars');
    dom.winText = document.getElementById('cake-win-text');
    dom.btnWinReplay = document.getElementById('btn-cake-win-replay');
    dom.btnWinNext = document.getElementById('btn-cake-win-next');
  }

  function showToast(msg) {
    if (!dom.toast) return;
    if (toastTimer) clearTimeout(toastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    toastTimer = setTimeout(function () { dom.toast.classList.add('hidden'); }, 2200);
  }

  function saveDraft() {
    if (!stateRef || !draftDirty) return;
    global.GlowState.setCakeDraft(stateRef, cake);
    draftDirty = false;
  }

  function pushUndo() {
    undoStack.push(cloneCake(cake));
    if (undoStack.length > 28) undoStack.shift();
    if (dom.btnUndo) dom.btnUndo.disabled = false;
  }

  function smoothLinePoints(pts) {
    if (!pts || pts.length < 3) return pts || [];
    var cur = pts.slice();
    // 2 smooth Chaikin/average passes remove hand shakes cleanly!
    for (var pass = 0; pass < 2; pass++) {
      var out = [cur[0]];
      for (var i = 1; i < cur.length - 1; i++) {
        out.push([
          (cur[i - 1][0] + cur[i][0] * 2 + cur[i + 1][0]) * 0.25,
          (cur[i - 1][1] + cur[i][1] * 2 + cur[i + 1][1]) * 0.25
        ]);
      }
      out.push(cur[cur.length - 1]);
      cur = out;
    }
    return cur;
  }

  function renderPalettes() {
    if (dom.spongeSwatches) {
      dom.spongeSwatches.innerHTML = SPONGE_COLORS.map(function (c) {
        return '<button type="button" class="cake-swatch' + (cake.sponge.toLowerCase() === c.hex ? ' active' : '') + '" data-sponge="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + ' sponge"></button>';
      }).join('');
      var ss = dom.spongeSwatches.querySelectorAll('[data-sponge]');
      for (var i = 0; i < ss.length; i++) {
        ss[i].addEventListener('click', function (e) {
          pushUndo();
          cake.sponge = e.currentTarget.getAttribute('data-sponge');
          draftDirty = true;
          global.GlowAudio.playSoftPop();
          renderPalettes();
        });
      }
    }
    if (dom.creamSwatches) {
      dom.creamSwatches.innerHTML = CREAM_COLORS.map(function (c) {
        return '<button type="button" class="cake-swatch' + (cake.cream.toLowerCase() === c.hex ? ' active' : '') + '" data-cream="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + ' cream"></button>';
      }).join('');
      var cs = dom.creamSwatches.querySelectorAll('[data-cream]');
      for (var j = 0; j < cs.length; j++) {
        cs[j].addEventListener('click', function (e) {
          pushUndo();
          cake.cream = e.currentTarget.getAttribute('data-cream');
          pipeColor = cake.cream;
          draftDirty = true;
          global.GlowAudio.playCreamSquish();
          renderPalettes();
        });
      }
    }
    if (dom.pipeSwatches) {
      dom.pipeSwatches.innerHTML = CREAM_COLORS.map(function (c) {
        return '<button type="button" class="cake-swatch' + (pipeColor.toLowerCase() === c.hex ? ' active' : '') + '" data-pipe-col="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + ' piping"></button>';
      }).join('');
      var ps = dom.pipeSwatches.querySelectorAll('[data-pipe-col]');
      for (var k = 0; k < ps.length; k++) {
        ps[k].addEventListener('click', function (e) {
          pipeColor = e.currentTarget.getAttribute('data-pipe-col');
          global.GlowAudio.playSoftPop();
          renderPalettes();
        });
      }
    }
    if (dom.topGrid) {
      dom.topGrid.innerHTML = TOPPING_DEFS.map(function (t) {
        return '<button type="button" class="cake-top-btn' + (activeToppingTool === t.type && !eraseMode ? ' active' : '') + '" data-top-pick="' + t.type + '"><span>' + t.label + '</span></button>';
      }).join('');
      var ts = dom.topGrid.querySelectorAll('[data-top-pick]');
      for (var m = 0; m < ts.length; m++) {
        ts[m].addEventListener('click', function (e) {
          activeToppingTool = e.currentTarget.getAttribute('data-top-pick');
          eraseMode = false;
          global.GlowAudio.playToppingPop();
          syncUI();
          renderPalettes();
        });
      }
    }
  }

  function renderOrderUI() {
    var ord = ORDERS[currentOrder - 1];
    if (!ord) return;
    var best = (stateRef && stateRef.cakeStars && stateRef.cakeStars[String(currentOrder)]) || 0;
    if (dom.orderName) dom.orderName.textContent = '#' + ord.id + ' ' + ord.name;
    if (dom.orderStars) dom.orderStars.textContent = '★'.repeat(best) + '☆'.repeat(3 - best);
    if (dom.btnPrevOrd) dom.btnPrevOrd.disabled = currentOrder <= 1;
    if (dom.btnNextOrd) dom.btnNextOrd.disabled = currentOrder >= ORDERS.length;
    if (dom.orderPortrait) dom.orderPortrait.innerHTML = animalSVG(ord.animal);
    if (dom.orderPreview && global.GlowArt && global.GlowArt.miniCakeSVG) {
      dom.orderPreview.innerHTML = '<svg viewBox="-16 -24 32 32" width="44" height="44" aria-label="' + ord.name + ' order">' +
        global.GlowArt.miniCakeSVG(orderToPreviewCake(ord), 1.05) + '</svg>';
    }
  }

  function syncUI() {
    if (!dom.btnFree) return;
    dom.btnFree.classList.toggle('active', cakeMode === 'free');
    dom.btnOrders.classList.toggle('active', cakeMode === 'orders');
    dom.orderBar.classList.toggle('hidden', cakeMode !== 'orders');
    dom.orderCard.classList.toggle('hidden', cakeMode !== 'orders');

    dom.tabBase.classList.toggle('active', stepTab === 'base');
    dom.tabCream.classList.toggle('active', stepTab === 'cream');
    dom.tabPipe.classList.toggle('active', stepTab === 'pipe');
    dom.tabTop.classList.toggle('active', stepTab === 'top');
    dom.panelBase.classList.toggle('hidden', stepTab !== 'base');
    dom.panelCream.classList.toggle('hidden', stepTab !== 'cream');
    dom.panelPipe.classList.toggle('hidden', stepTab !== 'pipe');
    dom.panelTop.classList.toggle('hidden', stepTab !== 'top');

    var shBtns = document.querySelectorAll('[data-cake-shape]');
    for (var i = 0; i < shBtns.length; i++) shBtns[i].classList.toggle('active', shBtns[i].getAttribute('data-cake-shape') === cake.shape);
    var lyBtns = document.querySelectorAll('[data-cake-layers]');
    for (var j = 0; j < lyBtns.length; j++) lyBtns[j].classList.toggle('active', Number(lyBtns[j].getAttribute('data-cake-layers')) === cake.layers);
    var ppBtns = document.querySelectorAll('[data-pipe-style]');
    for (var k = 0; k < ppBtns.length; k++) ppBtns[k].classList.toggle('active', ppBtns[k].getAttribute('data-pipe-style') === pipeStyle);

    if (dom.btnErase) dom.btnErase.classList.toggle('active', eraseMode);
    if (dom.btnUndo) dom.btnUndo.disabled = undoStack.length === 0;
    if (dom.btnSaveLabel) dom.btnSaveLabel.textContent = cakeMode === 'orders' ? 'Serve cake' : 'Save cake';

    var candles = (cake.toppings || []).filter(function (t) { return t.type === 'candle'; });
    var anyLit = candles.some(function (t) { return t.lit; });
    if (dom.btnCandleToggle) {
      dom.btnCandleToggle.classList.toggle('hidden', candles.length === 0);
      dom.btnCandleToggle.textContent = anyLit ? 'Blow candles' : 'Light candles';
    }

    if (dom.hint) {
      if (eraseMode) dom.hint.textContent = 'Tap piping or toppings to erase';
      else if (stepTab === 'base') dom.hint.textContent = 'Drag cake stand to spin 360°';
      else if (stepTab === 'cream') dom.hint.textContent = 'Swipe across cake to spread cream';
      else if (stepTab === 'pipe') dom.hint.textContent = 'Draw smooth lines, swirls or dots on top';
      else dom.hint.textContent = anyLit ? 'Tap a lit candle to blow it out!' : 'Tap or drag toppings onto the cake';
    }

    renderOrderUI();
  }

  /* ---------- 3D Rotating Cake Renderer ---------- */
  function getMetrics() {
    var w = logicalW || 380, h = logicalH || 260;
    var cx = w * 0.5;
    var standY = h * 0.80;
    var baseR = Math.min(w * 0.25, h * 0.34, 92);
    var layerH = Math.min(34, h * 0.13);
    var tilt = 0.42;
    var topR = baseR * (cake.layers === 1 ? 0.96 : (cake.layers === 2 ? 0.80 : 0.65));
    var topCenterY = standY - 12 - (cake.layers * layerH);
    return { w: w, h: h, cx: cx, standY: standY, baseR: baseR, layerH: layerH, tilt: tilt, topR: topR, topCenterY: topCenterY };
  }

  function resize() {
    if (!dom.canvas || !dom.ctx) return;
    var r = dom.canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    dom.canvas.width = Math.round(r.width * dpr);
    dom.canvas.height = Math.round(r.height * dpr);
    dom.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    logicalW = r.width;
    logicalH = r.height;
  }

  function rotLocal(lx, ly) {
    var cs = Math.cos(rotAngle), sn = Math.sin(rotAngle);
    return { x: lx * cs - ly * sn, y: lx * sn + ly * cs };
  }

  function unrotLocal(wx, wy) {
    var cs = Math.cos(-rotAngle), sn = Math.sin(-rotAngle);
    return { x: wx * cs - wy * sn, y: wx * sn + wy * cs };
  }

  function traceTopShape(ctx, cx, cy, r, shape, tilt) {
    ctx.beginPath();
    var steps = 48;
    for (var i = 0; i <= steps; i++) {
      var a = (i / steps) * Math.PI * 2;
      var lx, ly;
      if (shape === 'square') {
        var sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        lx = Math.cos(a) / sq * 0.88;
        ly = Math.sin(a) / sq * 0.88;
      } else if (shape === 'heart') {
        lx = (16 * Math.pow(Math.sin(a), 3)) / 16.5;
        ly = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5;
      } else {
        lx = Math.cos(a);
        ly = Math.sin(a);
      }
      var rp = rotLocal(lx, ly);
      var px = cx + rp.x * r;
      var py = cy + rp.y * r * tilt;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawLayer3D(ctx, cx, yBot, r, h, shape, tilt, spongeCol, creamCol, hasCream) {
    var bodyCol = hasCream ? creamCol : spongeCol;
    var sideGrad = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    sideGrad.addColorStop(0, shade(bodyCol, 18));
    sideGrad.addColorStop(0.45, bodyCol);
    sideGrad.addColorStop(1, shade(bodyCol, -34));

    // Trace exact rotated 3D side skirt hull by connecting silhouette minX..maxX with front edge samples
    var samples = 44;
    var front = [];
    for (var i = 0; i <= samples; i++) {
      var a = (i / samples) * Math.PI * 2;
      var lx, ly;
      if (shape === 'square') {
        var sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        lx = Math.cos(a) / sq * 0.88; ly = Math.sin(a) / sq * 0.88;
      } else if (shape === 'heart') {
        lx = (16 * Math.pow(Math.sin(a), 3)) / 16.5;
        ly = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5;
      } else {
        lx = Math.cos(a); ly = Math.sin(a);
      }
      var rp = rotLocal(lx, ly);
      front.push({ x: rp.x * r, y: rp.y * r * tilt });
    }
    var minI = 0, maxI = 0;
    for (var j = 1; j < front.length; j++) {
      if (front[j].x < front[minI].x) minI = j;
      if (front[j].x > front[maxI].x) maxI = j;
    }

    // Soft side wall fill
    ctx.save();
    ctx.fillStyle = sideGrad;
    ctx.strokeStyle = shade(bodyCol, -68);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + front[minI].x, yBot - h + front[minI].y);
    ctx.lineTo(cx + front[minI].x, yBot + front[minI].y);
    // Draw bottom front contour from minI down through positive y to maxI
    var idx = minI;
    for (var k = 0; k < front.length; k++) {
      var ni = (minI - k + front.length) % front.length;
      if (front[ni].y >= -1) ctx.lineTo(cx + front[ni].x, yBot + front[ni].y);
    }
    ctx.lineTo(cx + front[maxI].x, yBot + front[maxI].y);
    ctx.lineTo(cx + front[maxI].x, yBot - h + front[maxI].y);
    ctx.closePath();
    // Clean robust hull fallback for any rotation angle: draw vertical slices of the rotated top contour
    ctx.beginPath();
    traceTopShape(ctx, cx, yBot, r, shape, tilt);
    ctx.fill();
    for (var st = 0; st < samples; st++) {
      var p1 = front[st], p2 = front[st + 1];
      if ((p1.y + p2.y) * 0.5 >= -r * 0.08) {
        var shadeAmt = Math.round((-p1.x / r) * 20 - 10);
        ctx.fillStyle = shade(bodyCol, shadeAmt);
        ctx.beginPath();
        ctx.moveTo(cx + p1.x, yBot - h + p1.y);
        ctx.lineTo(cx + p2.x, yBot - h + p2.y);
        ctx.lineTo(cx + p2.x, yBot + p2.y + 0.5);
        ctx.lineTo(cx + p1.x, yBot + p1.y + 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Subtle frosting drip / filling stripe showing sponge flavour even when iced
    if (hasCream) {
      ctx.strokeStyle = shade(spongeCol, -6);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      var started = false;
      for (var d = 0; d < samples; d++) {
        var q1 = front[d], q2 = front[d + 1];
        if ((q1.y + q2.y) * 0.5 >= 0.05 * r * tilt) {
          if (!started) { ctx.moveTo(cx + q1.x, yBot - h * 0.45 + q1.y); started = true; }
          else ctx.lineTo(cx + q2.x, yBot - h * 0.45 + q2.y);
        } else { started = false; }
      }
      ctx.stroke();
    }

    // Glossy cream scallop edge along the top rim
    traceTopShape(ctx, cx, yBot - h, r, shape, tilt);
    var tg = ctx.createRadialGradient(cx - r * 0.25, yBot - h - r * 0.14, r * 0.08, cx, yBot - h, r);
    tg.addColorStop(0, shade(bodyCol, 22));
    tg.addColorStop(0.7, bodyCol);
    tg.addColorStop(1, shade(bodyCol, -18));
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = shade(bodyCol, -56);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawToppingIcon(ctx, tp, px, py) {
    ctx.save();
    ctx.translate(px, py);
    if (tp.type === 'strawberry') {
      ctx.fillStyle = 'rgba(30,14,12,0.24)'; ctx.beginPath(); ctx.ellipse(1, 2, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8455a'; ctx.strokeStyle = '#9c1e32'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-9, -4, -9, -13, 0, -11); ctx.bezierCurveTo(9, -13, 9, -4, 0, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5bb865'; ctx.beginPath(); ctx.ellipse(-3, -11, 4, 2.2, -0.4, 0, Math.PI * 2); ctx.ellipse(3, -11, 4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe59c'; ctx.beginPath(); ctx.arc(-2.5, -5, 0.9, 0, Math.PI * 2); ctx.arc(2.5, -4, 0.9, 0, Math.PI * 2); ctx.arc(0, -1.5, 0.9, 0, Math.PI * 2); ctx.fill();
    } else if (tp.type === 'blueberry') {
      ctx.fillStyle = 'rgba(20,16,38,0.22)'; ctx.beginPath(); ctx.ellipse(1, 2, 5.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4e67be'; ctx.strokeStyle = '#2d3f7d'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -3.5, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9bb8ff'; ctx.beginPath(); ctx.arc(-2, -5.5, 2.0, 0, Math.PI * 2); ctx.fill();
    } else if (tp.type === 'cherry') {
      ctx.fillStyle = 'rgba(30,10,16,0.22)'; ctx.beginPath(); ctx.ellipse(1, 2, 6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#598242'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(4, -18, 9, -15); ctx.stroke();
      ctx.fillStyle = '#d62848'; ctx.strokeStyle = '#851329'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -4.5, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb8c8'; ctx.beginPath(); ctx.arc(-2.2, -6.5, 1.9, 0, Math.PI * 2); ctx.fill();
    } else if (tp.type === 'blossom' || tp.type === 'daisy') {
      var pet = tp.type === 'blossom' ? '#ffb0cb' : '#ffffff';
      var mid = tp.type === 'blossom' ? '#ffe078' : '#ffd248';
      ctx.fillStyle = pet; ctx.strokeStyle = tp.type === 'blossom' ? '#c96b8c' : '#cbd4dc'; ctx.lineWidth = 1;
      for (var p = 0; p < 5; p++) {
        var ang = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(ang) * 4.8, Math.sin(ang) * 3.4 - 2, 3.6, 2.6, ang, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(0, -2, 2.8, 0, Math.PI * 2); ctx.fill();
    } else if (tp.type === 'sprinkles') {
      var cols = ['#ff7597', '#ffd966', '#66d9ff', '#7ce8a6', '#c69eff'];
      var offs = [[-8, -2, 0.4], [-3, 3, -0.5], [2, -3, 0.8], [7, 2, -0.2], [0, 0, 0.1]];
      for (var s = 0; s < offs.length; s++) {
        ctx.save(); ctx.translate(offs[s][0], offs[s][1]); ctx.rotate(offs[s][2]);
        ctx.fillStyle = cols[s % cols.length];
        ctx.beginPath(); ctx.roundRect(-3.4, -1.2, 6.8, 2.4, 1.2); ctx.fill();
        ctx.restore();
      }
    } else if (tp.type === 'candle') {
      ctx.fillStyle = 'rgba(30,20,10,0.22)'; ctx.beginPath(); ctx.ellipse(1, 2, 5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff5bd'; ctx.strokeStyle = '#c49642'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-3.2, -22, 6.4, 22, 2.5); ctx.fill(); ctx.stroke();
      // Candy stripe
      ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-2.6, -15); ctx.lineTo(2.6, -12); ctx.moveTo(-2.6, -8); ctx.lineTo(2.6, -5); ctx.stroke();
      // Wick
      ctx.strokeStyle = '#40322a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, -25.5); ctx.stroke();
      if (tp.lit) {
        var flick = Math.sin(animT * 14 + px) * 1.4;
        var fg = ctx.createRadialGradient(0, -29, 2, 0, -29, 18);
        fg.addColorStop(0, 'rgba(255,220,100,0.72)'); fg.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -29, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.moveTo(0, -35 + flick * 0.4); ctx.quadraticCurveTo(5, -28, 0, -24.5); ctx.quadraticCurveTo(-5, -28, 0, -35 + flick * 0.4); ctx.fill();
        ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.ellipse(0, -27.5, 1.8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawScene() {
    var ctx = dom.ctx; if (!ctx || !dom.canvas) return;
    var m = getMetrics();
    var w = m.w, h = m.h;
    ctx.clearRect(0, 0, w, h);

    // Cozy bakery backdrop following Time theme (Auto / Dawn / Day / Sunset / Night!)
    var wallTop = skyTheme === 'night' ? '#2c3d62' : (skyTheme === 'sunset' ? '#f2c8b0' : (skyTheme === 'dawn' ? '#fbe0d8' : '#fff0e6'));
    var wallBot = skyTheme === 'night' ? '#3d4f72' : (skyTheme === 'sunset' ? '#d9a494' : '#f5d6c8');
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, wallTop); bg.addColorStop(0.68, wallBot); bg.addColorStop(1, skyTheme === 'night' ? '#4a3f4a' : '#d9a882');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Soft pastel striped wall hint & bakery window sky
    ctx.fillStyle = skyTheme === 'night' ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.22)';
    for (var st = 0; st < w; st += 44) ctx.fillRect(st, 0, 22, h * 0.72);
    // Warm sunlit wooden bakery countertop
    var cg = ctx.createLinearGradient(0, h * 0.70, 0, h);
    cg.addColorStop(0, skyTheme === 'night' ? '#7a5946' : '#e0ab78');
    cg.addColorStop(1, skyTheme === 'night' ? '#4f382d' : '#a87042');
    ctx.fillStyle = cg; ctx.fillRect(0, h * 0.70, w, h * 0.30);

    // Cast shadow beneath rotating cake stand
    ctx.fillStyle = 'rgba(30, 18, 12, 0.25)';
    ctx.beginPath(); ctx.ellipse(m.cx + 6, m.standY + 18, m.baseR * 0.92, 16, 0, 0, Math.PI * 2); ctx.fill();

    // Wooden / ceramic cake stand pedestal (rotates visually with subtle wood grain ticks!)
    ctx.fillStyle = '#c9a68a'; ctx.strokeStyle = '#6e4c36'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(m.cx - 26, m.standY); ctx.lineTo(m.cx + 26, m.standY); ctx.lineTo(m.cx + 42, m.standY + 16); ctx.lineTo(m.cx - 42, m.standY + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Stand platter rim (drag here to turn the cake!)
    var pg = ctx.createLinearGradient(m.cx - m.baseR, 0, m.cx + m.baseR, 0);
    pg.addColorStop(0, '#fffdf8'); pg.addColorStop(0.5, '#f2e8dc'); pg.addColorStop(1, '#d8c8b6');
    ctx.fillStyle = pg; ctx.strokeStyle = '#9c8370'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(m.cx, m.standY + 3, m.baseR * 1.12, m.baseR * m.tilt * 0.92, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(m.cx, m.standY - 4, m.baseR * 1.12, m.baseR * m.tilt * 0.92, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Rotating tick marks along the stand edge so turning feels tactile!
    for (var tk = 0; tk < 8; tk++) {
      var ta = rotAngle + (tk / 8) * Math.PI * 2;
      if (Math.sin(ta) > 0.1) {
        var tx = m.cx + Math.cos(ta) * m.baseR * 1.04;
        var ty = m.standY + 1 + Math.sin(ta) * m.baseR * m.tilt * 0.88;
        ctx.fillStyle = 'rgba(140, 106, 82, 0.5)';
        ctx.beginPath(); ctx.arc(tx, ty, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Draw stacked 3D cake layers bottom -> top!
    var hasFullCream = cake.creamCov >= 0.35;
    for (var l = 0; l < cake.layers; l++) {
      var lr = m.baseR * (l === 0 ? 0.96 : (l === 1 ? 0.80 : 0.65));
      var yBot = m.standY - 12 - l * m.layerH;
      drawLayer3D(ctx, m.cx, yBot, lr, m.layerH, cake.shape, m.tilt, cake.sponge, cake.cream, hasFullCream);
    }

    // Clipped top surface for spread cream blobs & piped swirls/lines/dots
    ctx.save();
    traceTopShape(ctx, m.cx, m.topCenterY, m.topR, cake.shape, m.tilt);
    ctx.clip();

    // Spread cream blobs (silky soft frosted texture!)
    for (var cb = 0; cb < cake.creamBlobs.length; cb++) {
      var b = cake.creamBlobs[cb];
      var br = rotLocal(b.x, b.y);
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.ellipse(m.cx + br.x * m.topR, m.topCenterY + br.y * m.topR * m.tilt, b.r * m.topR, b.r * m.topR * m.tilt, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Piped decorations (smooth lines, rosettes/swirls, dots)
    for (var pi = 0; pi < cake.pipes.length; pi++) {
      var pp = cake.pipes[pi];
      if (pp.type === 'line' && pp.pts && pp.pts.length >= 2) {
        ctx.strokeStyle = shade(pp.c, -45); ctx.lineWidth = 7.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var q = 0; q < pp.pts.length; q++) {
          var lp = rotLocal(pp.pts[q][0], pp.pts[q][1]);
          var sx = m.cx + lp.x * m.topR, sy = m.topCenterY + lp.y * m.topR * m.tilt;
          if (q === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.strokeStyle = pp.c; ctx.lineWidth = 4.8; ctx.stroke();
      } else {
        var dp = rotLocal(pp.x, pp.y);
        var px = m.cx + dp.x * m.topR, py = m.topCenterY + dp.y * m.topR * m.tilt;
        if (pp.type === 'swirl') {
          ctx.fillStyle = pp.c; ctx.strokeStyle = shade(pp.c, -48); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.ellipse(px, py, 10, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(px, py - 3.5, 7, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(px, py - 6.5, 3.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = pp.c; ctx.strokeStyle = shade(pp.c, -46); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(px, py, 5.2, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Soft glossy highlight rim on top cake edge
    ctx.save();
    traceTopShape(ctx, m.cx, m.topCenterY, m.topR, cake.shape, m.tilt);
    ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    // Depth-sorted toppings & candles (front items overlap back items naturally as cake spins!)
    var sortedTops = (cake.toppings || []).map(function (tp, idx) {
      var rp = rotLocal(tp.x, tp.y);
      return { tp: tp, idx: idx, sx: m.cx + rp.x * m.topR, sy: m.topCenterY + rp.y * m.topR * m.tilt, depth: rp.y };
    }).sort(function (a, b) { return a.depth - b.depth; });
    for (var ti = 0; ti < sortedTops.length; ti++) {
      drawToppingIcon(ctx, sortedTops[ti].tp, sortedTops[ti].sx, sortedTops[ti].sy);
    }

    // Candle smoke puffs after blowing out!
    for (var sp = 0; sp < smokePuffs.length; sp++) {
      var pf = smokePuffs[sp];
      ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, pf.a).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2); ctx.fill();
    }
    // Sparkle celebration dots
    for (var sk = 0; sk < sparkles.length; sk++) {
      var sf = sparkles[sk];
      ctx.fillStyle = sf.c; ctx.globalAlpha = Math.max(0, sf.a);
      ctx.beginPath(); ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function loop(ts) {
    if (!active || document.hidden) { rafId = null; return; }
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts; animT += dt;
    for (var i = smokePuffs.length - 1; i >= 0; i--) {
      var pf = smokePuffs[i];
      pf.y -= dt * 26; pf.x += Math.sin(animT * 5 + i) * dt * 8; pf.r += dt * 5; pf.a -= dt * 0.7;
      if (pf.a <= 0) smokePuffs.splice(i, 1);
    }
    for (var j = sparkles.length - 1; j >= 0; j--) {
      var sf = sparkles[j];
      sf.x += sf.vx * dt; sf.y += sf.vy * dt; sf.a -= dt * 1.4;
      if (sf.a <= 0) sparkles.splice(j, 1);
    }
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function toLocalCake(px, py) {
    var m = getMetrics();
    var wx = (px - m.cx) / m.topR;
    var wy = (py - m.topCenterY) / (m.topR * m.tilt);
    return unrotLocal(wx, wy);
  }

  function spawnSparkles(x, y, col, n) {
    for (var i = 0; i < (n || 6); i++) {
      var a = (i / (n || 6)) * Math.PI * 2;
      sparkles.push({ x: x, y: y, vx: Math.cos(a) * 44, vy: Math.sin(a) * 32 - 14, r: 3.4, a: 1, c: col || '#fff2a6' });
    }
  }

  function eraseAt(lx, ly) {
    for (var ti = cake.toppings.length - 1; ti >= 0; ti--) {
      if (Math.hypot(lx - cake.toppings[ti].x, ly - cake.toppings[ti].y) < 0.28) {
        pushUndo(); cake.toppings.splice(ti, 1); draftDirty = true; global.GlowAudio.playSkyErase(); syncUI(); return true;
      }
    }
    for (var pi = cake.pipes.length - 1; pi >= 0; pi--) {
      var p = cake.pipes[pi];
      if (p.type === 'line' && p.pts) {
        if (p.pts.some(function (pt) { return Math.hypot(lx - pt[0], ly - pt[1]) < 0.24; })) {
          pushUndo(); cake.pipes.splice(pi, 1); draftDirty = true; global.GlowAudio.playSkyErase(); syncUI(); return true;
        }
      } else if (Math.hypot(lx - p.x, ly - p.y) < 0.26) {
        pushUndo(); cake.pipes.splice(pi, 1); draftDirty = true; global.GlowAudio.playSkyErase(); syncUI(); return true;
      }
    }
    return false;
  }

  function blowAllCandles() {
    var m = getMetrics();
    var blew = 0;
    for (var i = 0; i < cake.toppings.length; i++) {
      var t = cake.toppings[i];
      if (t.type === 'candle' && t.lit) {
        t.lit = false; blew++;
        var rp = rotLocal(t.x, t.y);
        smokePuffs.push({ x: m.cx + rp.x * m.topR, y: m.topCenterY + rp.y * m.topR * m.tilt - 28, r: 5, a: 0.85 });
      }
    }
    if (blew > 0) {
      draftDirty = true;
      global.GlowAudio.playCandleBlow();
      showToast('Make a wish!');
      syncUI();
    }
    return blew;
  }

  function toggleCandles() {
    var anyLit = cake.toppings.some(function (t) { return t.type === 'candle' && t.lit; });
    if (anyLit) { blowAllCandles(); return; }
    for (var i = 0; i < cake.toppings.length; i++) {
      if (cake.toppings[i].type === 'candle') cake.toppings[i].lit = true;
    }
    draftDirty = true;
    global.GlowAudio.playToppingPop();
    syncUI();
  }

  function bindEvents() {
    if (!dom.canvas || dom.canvas.dataset.cakeBound) return;
    dom.canvas.dataset.cakeBound = '1';

    dom.canvas.addEventListener('pointerdown', function (e) {
      if (!active || ptrId !== null) return;
      ptrId = e.pointerId;
      try { dom.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      var r = dom.canvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      var m = getMetrics();
      var lp = toLocalCake(px, py);
      var distTop = Math.hypot(lp.x, lp.y);

      // Stand / side rotation grab zone (below cake top or outside cake rim!)
      if (py >= m.standY - 22 || distTop > 1.06) {
        ptrAction = 'stand';
        standLastX = px;
        return;
      }

      if (eraseMode) {
        ptrAction = 'erase';
        eraseAt(lp.x, lp.y);
        return;
      }

      // Check tapping a lit candle to blow it out gently!
      for (var ci = cake.toppings.length - 1; ci >= 0; ci--) {
        var ct = cake.toppings[ci];
        if (ct.type === 'candle' && ct.lit) {
          var cr = rotLocal(ct.x, ct.y);
          var cx = m.cx + cr.x * m.topR, cy = m.topCenterY + cr.y * m.topR * m.tilt - 18;
          if (Math.hypot(px - cx, py - cy) < 22) {
            ct.lit = false;
            draftDirty = true;
            smokePuffs.push({ x: cx, y: cy - 8, r: 5, a: 0.85 });
            global.GlowAudio.playCandleBlow();
            syncUI();
            ptrAction = '';
            return;
          }
        }
      }

      if (stepTab === 'cream') {
        pushUndo();
        ptrAction = 'cream';
        cake.creamBlobs.push({ x: Math.max(-0.92, Math.min(0.92, lp.x)), y: Math.max(-0.92, Math.min(0.92, lp.y)), r: 0.28, c: cake.cream });
        cake.creamCov = Math.min(1, cake.creamCov + 0.16);
        draftDirty = true;
        global.GlowAudio.playCreamSquish();
      } else if (stepTab === 'pipe') {
        pushUndo();
        if (pipeStyle === 'line') {
          ptrAction = 'pipeLine';
          curStroke = { type: 'line', c: pipeColor, pts: [[lp.x, lp.y]] };
          cake.pipes.push(curStroke);
        } else {
          ptrAction = '';
          cake.pipes.push({ type: pipeStyle, c: pipeColor, x: lp.x, y: lp.y });
          global.GlowAudio.playCreamSquish();
        }
        draftDirty = true;
      } else if (stepTab === 'top') {
        // Grab existing topping to reposition, OR stick new topping right where dropped!
        for (var ti = cake.toppings.length - 1; ti >= 0; ti--) {
          if (Math.hypot(lp.x - cake.toppings[ti].x, lp.y - cake.toppings[ti].y) < 0.22) {
            pushUndo();
            ptrAction = 'dragTop';
            dragTopIdx = ti;
            return;
          }
        }
        if (cake.toppings.length >= 48) { showToast('Cake is topped to the brim!'); return; }
        pushUndo();
        var item = { type: activeToppingTool, x: Math.max(-0.88, Math.min(0.88, lp.x)), y: Math.max(-0.88, Math.min(0.88, lp.y)) };
        if (activeToppingTool === 'candle') item.lit = (cakeMode === 'free');
        cake.toppings.push(item);
        ptrAction = 'dragTop';
        dragTopIdx = cake.toppings.length - 1;
        draftDirty = true;
        global.GlowAudio.playToppingPop();
        spawnSparkles(px, py, '#fff3b0', 5);
        syncUI();
      } else {
        // In Base tab, dragging anywhere turns the cake smoothly!
        ptrAction = 'stand';
        standLastX = px;
      }
    });

    dom.canvas.addEventListener('pointermove', function (e) {
      if (ptrId !== e.pointerId || !ptrAction) return;
      var r = dom.canvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      if (ptrAction === 'stand') {
        var dx = px - standLastX;
        standLastX = px;
        rotAngle += dx * 0.015;
        if (Math.abs(dx) > 4) global.GlowAudio.playCakeStandTick();
        return;
      }
      var lp = toLocalCake(px, py);
      if (ptrAction === 'erase') { eraseAt(lp.x, lp.y); return; }
      if (ptrAction === 'cream') {
        if (Math.hypot(lp.x, lp.y) <= 1.02 && cake.creamBlobs.length < 90) {
          cake.creamBlobs.push({ x: Math.max(-0.92, Math.min(0.92, lp.x)), y: Math.max(-0.92, Math.min(0.92, lp.y)), r: 0.27, c: cake.cream });
          cake.creamCov = Math.min(1, cake.creamCov + 0.06);
          draftDirty = true;
          global.GlowAudio.playCreamSquish();
        }
      } else if (ptrAction === 'pipeLine' && curStroke) {
        var last = curStroke.pts[curStroke.pts.length - 1];
        if (Math.hypot(lp.x - last[0], lp.y - last[1]) > 0.08 && curStroke.pts.length < 70) {
          curStroke.pts.push([Math.max(-0.96, Math.min(0.96, lp.x)), Math.max(-0.96, Math.min(0.96, lp.y))]);
          global.GlowAudio.playCreamSquish();
        }
      } else if (ptrAction === 'dragTop' && dragTopIdx >= 0 && cake.toppings[dragTopIdx]) {
        cake.toppings[dragTopIdx].x = Math.max(-0.88, Math.min(0.88, lp.x));
        cake.toppings[dragTopIdx].y = Math.max(-0.88, Math.min(0.88, lp.y));
        draftDirty = true;
      }
    });

    function endPtr(e) {
      if (e && ptrId !== null && e.pointerId !== ptrId) return;
      if (ptrAction === 'pipeLine' && curStroke && curStroke.pts.length >= 3) {
        curStroke.pts = smoothLinePoints(curStroke.pts);
        draftDirty = true;
      }
      ptrId = null; ptrAction = ''; curStroke = null; dragTopIdx = -1;
      saveDraft();
    }
    dom.canvas.addEventListener('pointerup', endPtr);
    dom.canvas.addEventListener('pointercancel', endPtr);

    window.addEventListener('resize', function () { if (active) resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && active) {
        saveDraft();
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else if (!document.hidden && active && !rafId) {
        lastTs = 0; rafId = requestAnimationFrame(loop);
      }
    });
    window.addEventListener('pagehide', function () { if (active) saveDraft(); });

    // Mode switch
    dom.btnFree.addEventListener('click', function () { cakeMode = 'free'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnOrders.addEventListener('click', function () { cakeMode = 'orders'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnPrevOrd.addEventListener('click', function () { if (currentOrder > 1) { currentOrder--; global.GlowAudio.playSoftPop(); syncUI(); } });
    dom.btnNextOrd.addEventListener('click', function () { if (currentOrder < ORDERS.length) { currentOrder++; global.GlowAudio.playSoftPop(); syncUI(); } });

    // Step tabs
    var tabs = [['tabBase', 'base'], ['tabCream', 'cream'], ['tabPipe', 'pipe'], ['tabTop', 'top']];
    tabs.forEach(function (pair) {
      dom[pair[0]].addEventListener('click', function () {
        stepTab = pair[1]; eraseMode = false; global.GlowAudio.playSoftPop(); syncUI(); renderPalettes();
      });
    });

    // Shape & Layer pickers
    var shBtns = document.querySelectorAll('[data-cake-shape]');
    for (var s = 0; s < shBtns.length; s++) {
      shBtns[s].addEventListener('click', function (e) {
        pushUndo(); cake.shape = e.currentTarget.getAttribute('data-cake-shape'); draftDirty = true;
        global.GlowAudio.playSoftPop(); syncUI();
      });
    }
    var lyBtns = document.querySelectorAll('[data-cake-layers]');
    for (var l = 0; l < lyBtns.length; l++) {
      lyBtns[l].addEventListener('click', function (e) {
        pushUndo(); cake.layers = Number(e.currentTarget.getAttribute('data-cake-layers')) || 1; draftDirty = true;
        global.GlowAudio.playSoftPop(); syncUI();
      });
    }
    var ppBtns = document.querySelectorAll('[data-pipe-style]');
    for (var p = 0; p < ppBtns.length; p++) {
      ppBtns[p].addEventListener('click', function (e) {
        pipeStyle = e.currentTarget.getAttribute('data-pipe-style'); eraseMode = false;
        global.GlowAudio.playSoftPop(); syncUI();
      });
    }

    // Bottom actions
    dom.btnCandleToggle.addEventListener('click', toggleCandles);
    dom.btnUndo.addEventListener('click', function () {
      if (undoStack.length === 0) return;
      cake = undoStack.pop(); draftDirty = true; global.GlowAudio.playSoftPop(); renderPalettes(); syncUI();
    });
    dom.btnErase.addEventListener('click', function () { eraseMode = !eraseMode; global.GlowAudio.playSoftPop(); syncUI(); renderPalettes(); });
    dom.btnReset.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.resetModal.classList.remove('hidden'); });
    dom.btnCancelReset.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.resetModal.classList.add('hidden'); });
    dom.btnConfirmReset.addEventListener('click', function () {
      pushUndo(); cake = makeDefaultCake(); draftDirty = true;
      dom.resetModal.classList.add('hidden'); global.GlowAudio.playSkyErase();
      renderPalettes(); syncUI(); saveDraft();
    });

    dom.btnSave.addEventListener('click', onServeOrSave);
    dom.btnWinReplay.addEventListener('click', function () {
      dom.winCard.classList.add('hidden');
      global.GlowAudio.playSoftPop();
    });
    dom.btnWinNext.addEventListener('click', function () {
      dom.winCard.classList.add('hidden');
      if (currentOrder < ORDERS.length) currentOrder++;
      cake = makeDefaultCake(); draftDirty = true;
      global.GlowAudio.playSoftPop();
      renderPalettes(); syncUI();
    });
  }

  function onServeOrSave() {
    if (!stateRef) return;
    var m = getMetrics();
    if (cakeMode === 'orders') {
      var ord = ORDERS[currentOrder - 1];
      var stars = scoreOrder(cake, ord);
      var saved = cloneCake(cake);
      saved.orderId = ord.id; saved.stars = stars;
      global.GlowState.addCake(stateRef, saved);
      var improved = global.GlowState.setCakeStars(stateRef, ord.id, stars);
      global.GlowState.setCakeDraft(stateRef, null);
      draftDirty = false;
      global.GlowAudio.playCustomerHappy();
      spawnSparkles(m.cx, m.topCenterY, '#ffe678', 12);
      if (dom.winStars) dom.winStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      if (dom.winText) {
        dom.winText.textContent = ord.name + (stars === 3 ? ' loves it!' : (stars === 2 ? ' says yummy!' : ' says thank you!')) +
          (improved ? ' +Glow drop!' : '');
      }
      if (dom.btnWinNext) dom.btnWinNext.classList.toggle('hidden', currentOrder >= ORDERS.length);
      if (dom.winCard) dom.winCard.classList.remove('hidden');
      syncUI();
      if (callbacks && callbacks.onToast) callbacks.onToast(ord.name + ' got your cake!');
    } else {
      var copy = cloneCake(cake);
      global.GlowState.addCake(stateRef, copy);
      global.GlowState.setCakeDraft(stateRef, null);
      draftDirty = false;
      global.GlowAudio.playCustomerHappy();
      spawnSparkles(m.cx, m.topCenterY, '#ffb8d4', 10);
      showToast('Saved to bakery counter!');
      if (callbacks && callbacks.onToast) callbacks.onToast('Cake added to your bakery!');
    }
  }

  function start(state, themeOrNight, cb) {
    stateRef = state;
    skyTheme = (typeof themeOrNight === 'string') ? themeOrNight : (themeOrNight ? 'night' : 'day');
    isNight = skyTheme === 'night';
    callbacks = cb || null;
    if (!dom.canvas) { grabDom(); bindEvents(); }
    cake = (stateRef && stateRef.cakeDraft) ? cloneCake(stateRef.cakeDraft) : makeDefaultCake();
    pipeColor = cake.cream;
    undoStack = []; smokePuffs = []; sparkles = [];
    eraseMode = false; stepTab = 'base'; draftDirty = false;
    active = true; lastTs = 0;
    resize();
    renderPalettes();
    syncUI();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    saveDraft();
    active = false;
    ptrId = null; ptrAction = ''; curStroke = null; dragTopIdx = -1;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (dom.resetModal) dom.resetModal.classList.add('hidden');
    if (dom.winCard) dom.winCard.classList.add('hidden');
  }

  function setNight(themeOrNight) {
    skyTheme = (typeof themeOrNight === 'string') ? themeOrNight : (themeOrNight ? 'night' : 'day');
    isNight = skyTheme === 'night';
  }

  function closeModal() {
    if (dom.resetModal && !dom.resetModal.classList.contains('hidden')) {
      dom.resetModal.classList.add('hidden');
      return true;
    }
    if (dom.winCard && !dom.winCard.classList.contains('hidden')) {
      dom.winCard.classList.add('hidden');
      return true;
    }
    return false;
  }

  global.GlowCake = {
    start: start,
    stop: stop,
    setNight: setNight,
    closeModal: closeModal,
    _scoreOrder: scoreOrder,
    _ORDERS: ORDERS
  };
})(window);
