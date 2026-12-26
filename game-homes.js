/* Game 2: Homes for Little Visitors — 3D Outside Builder (drag & snap, finger paint) + Inside Room Decorator */
(function (global) {
  'use strict';

  var PAINT_SWATCHES = [
    '#f3e5c7', '#e3b17e', '#b8c4b8', '#f5b3c4',
    '#ffd97d', '#9ee0c2', '#89ccf2', '#c8a6f2'
  ];

  var OUT_GRID_COLS = 6;
  var OUT_GRID_ROWS = 5;

  var ROOM_DEFAULT_ITEMS = [
    { type: 'rug', x: 0.50, y: 0.78, color: '#f5b3c4' },
    { type: 'bed', x: 0.24, y: 0.62, color: '#9ee0c2' },
    { type: 'lamp', x: 0.78, y: 0.56, color: '#ffd97d' }
  ];

  var stateRef = null;
  var callbacks = null;
  var isNight = false;
  var currentVisitor = 'snail';
  var homeMode = 'outside'; // 'outside' | 'inside'
  var activeTool = 'move';  // 'move' | 'paint' | 'erase'
  var paintTarget = 'piece'; // outside: 'piece'; inside: 'wall' | 'floor' | 'piece'
  var selectedColor = PAINT_SWATCHES[0];

  var outItems = []; // { type, col, row, color }
  var outUndo = [];
  var roomWall = '#f7ebd5';
  var roomFloor = '#c79260';
  var roomItems = []; // { type, x, y, color }
  var roomUndo = [];

  var selectedIdx = -1;
  var dragIdx = -1;
  var dragMoved = false;
  var dragStartX = 0, dragStartY = 0;
  var pointerActive = false;
  var visitorState = { x: 0.5, y: 0.78, tx: 0.5, ty: 0.78, action: '', actionT: 0 };
  var roomAnimId = null;
  var animTime = 0;
  var lastTs = 0;
  var itemFx = {}; // { idx: { glow, bounce, lampOn } }
  var toastTimer = null;

  var dom = {};

  function grabDom() {
    dom.picker = document.getElementById('visitor-picker');
    dom.backdrop = document.getElementById('homes-backdrop');
    dom.btnModeOut = document.getElementById('btn-home-mode-out');
    dom.btnModeIn = document.getElementById('btn-home-mode-in');
    dom.outsideView = document.getElementById('home-outside-view');
    dom.insideView = document.getElementById('home-inside-view');
    dom.outCanvas = document.getElementById('home-out-canvas');
    dom.outCtx = dom.outCanvas ? dom.outCanvas.getContext('2d') : null;
    dom.inCanvas = document.getElementById('home-in-canvas');
    dom.inCtx = dom.inCanvas ? dom.inCanvas.getContext('2d') : null;
    dom.outPalette = document.getElementById('home-out-palette');
    dom.inPalette = document.getElementById('home-in-palette');
    dom.paintRow = document.getElementById('home-paint-row');
    dom.swatches = document.getElementById('home-swatches');
    dom.btnToolMove = document.getElementById('btn-home-tool-move');
    dom.btnToolPaint = document.getElementById('btn-home-tool-paint');
    dom.btnToolErase = document.getElementById('btn-home-tool-erase');
    dom.paintTargetWrap = document.getElementById('home-paint-targets');
    dom.btnPtPiece = document.getElementById('btn-home-pt-piece');
    dom.btnPtWall = document.getElementById('btn-home-pt-wall');
    dom.btnPtFloor = document.getElementById('btn-home-pt-floor');
    dom.btnUndo = document.getElementById('btn-home-undo');
    dom.btnClear = document.getElementById('btn-home-clear');
    dom.btnSave = document.getElementById('btn-home-done');
    dom.btnSaveLabel = document.getElementById('btn-home-done-label');
    dom.hint = document.getElementById('home-hint');
    dom.clearModal = document.getElementById('home-clear-modal');
    dom.btnConfirmClear = document.getElementById('btn-home-confirm-clear');
    dom.btnCancelClear = document.getElementById('btn-home-cancel-clear');
    dom.toast = document.getElementById('home-toast');
  }

  function showHomeToast(msg) {
    if (!dom.toast) return;
    if (toastTimer) clearTimeout(toastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    toastTimer = setTimeout(function () { dom.toast.classList.add('hidden'); }, 2000);
  }

  /* Convert any existing saved classic home into snapped cottage blocks so NOTHING is lost! */
  function seedFromClassicHome(cfg) {
    var wallCols = ['#e3b17e', '#cfd6ce', '#fff5dc'];
    var roofTypes = ['roof_acorn', 'roof_leaf', 'roof_berry', 'roof_rainbow'];
    var roofCols = ['#a66b3c', '#63b566', '#de6d67', '#ff8599'];
    var doorTypes = ['door_arch', 'door_round', 'door_petal'];
    var doorCols = ['#a66f46', '#67b07b', '#f28eb2'];
    var wCol = cfg ? (wallCols[cfg.walls] || '#e3b17e') : '#e3b17e';
    var rType = cfg ? (roofTypes[cfg.roof] || 'roof_acorn') : 'roof_acorn';
    var rCol = cfg ? (roofCols[cfg.roof] || '#a66b3c') : '#a66b3c';
    var dType = cfg ? (doorTypes[cfg.door] || 'door_arch') : 'door_arch';
    var dCol = cfg ? (doorCols[cfg.door] || '#a66f46') : '#a66f46';
    return [
      { type: 'block', col: 1, row: 3, color: wCol },
      { type: 'block', col: 2, row: 3, color: wCol },
      { type: 'block', col: 3, row: 3, color: wCol },
      { type: 'block', col: 4, row: 3, color: wCol },
      { type: 'block', col: 1, row: 2, color: wCol },
      { type: 'block', col: 2, row: 2, color: wCol },
      { type: 'block', col: 3, row: 2, color: wCol },
      { type: 'block', col: 4, row: 2, color: wCol },
      { type: dType, col: 2, row: 3, color: dCol },
      { type: 'window_round', col: 3, row: 2, color: '#ffe89c' },
      { type: 'chimney', col: 4, row: 1, color: '#c46c50' },
      { type: rType, col: 2, row: 1, color: rCol }
    ];
  }

  function loadVisitor(name) {
    currentVisitor = name;
    var savedCustom = stateRef && stateRef.homeCustom && stateRef.homeCustom[name];
    var savedClassic = stateRef && stateRef.homes && stateRef.homes[name];
    if (savedCustom && Array.isArray(savedCustom.items) && savedCustom.items.length > 0) {
      outItems = savedCustom.items.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; });
    } else if (savedClassic) {
      outItems = seedFromClassicHome(savedClassic);
    } else {
      // Friendly welcoming cottage starter frame for brand-new visitors!
      outItems = seedFromClassicHome(null);
    }
    outUndo = [];

    var savedRoom = stateRef && stateRef.homeRooms && stateRef.homeRooms[name];
    if (savedRoom) {
      roomWall = savedRoom.wallColor || '#f7ebd5';
      roomFloor = savedRoom.floorColor || '#c79260';
      roomItems = (savedRoom.items || []).map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; });
    } else {
      roomWall = '#f7ebd5';
      roomFloor = '#c79260';
      roomItems = ROOM_DEFAULT_ITEMS.map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; });
    }
    roomUndo = [];
    selectedIdx = -1;
    dragIdx = -1;
    visitorState = { x: 0.5, y: 0.78, tx: 0.5, ty: 0.78, action: '', actionT: 0 };
    itemFx = {};
    renderPicker();
    renderPalettes();
    syncUI();
    drawOutside();
    drawInside();
  }

  function pushUndo() {
    if (homeMode === 'outside') {
      outUndo.push(outItems.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; }));
      if (outUndo.length > 24) outUndo.shift();
    } else {
      roomUndo.push({
        wall: roomWall, floor: roomFloor,
        items: roomItems.map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; })
      });
      if (roomUndo.length > 24) roomUndo.shift();
    }
  }

  function renderPicker() {
    if (!dom.picker) return;
    var order = global.GlowState.VISITOR_ORDER;
    var html = '';
    for (var i = 0; i < order.length; i++) {
      var nm = order[i];
      html += '<button type="button" class="visitor-chip' + (nm === currentVisitor ? ' selected' : '') + '" data-visitor="' + nm + '" aria-label="' + nm + ' home">' + global.GlowArt.visitorSVG(nm, false) + '</button>';
    }
    dom.picker.innerHTML = html;
    dom.picker.classList.remove('hidden');
    var chips = dom.picker.querySelectorAll('.visitor-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener('click', function (ev) {
        var chosen = ev.currentTarget.getAttribute('data-visitor');
        if (chosen === currentVisitor) return;
        global.GlowAudio.playWoodTap(0.55);
        loadVisitor(chosen);
      });
    }
  }

  function renderPalettes() {
    var hasRainbow = Boolean(stateRef && global.GlowState.hasReward(stateRef, 'roof'));
    var rainbowNew = hasRainbow && global.GlowState.isRewardNew(stateRef, 'roof');

    if (dom.outPalette) {
      var outDefs = [
        { type: 'block', label: 'Block' },
        { type: 'roof_acorn', label: 'Acorn' },
        { type: 'roof_leaf', label: 'Leaf' },
        { type: 'roof_berry', label: 'Berry' }
      ];
      if (hasRainbow) outDefs.push({ type: 'roof_rainbow', label: 'Rainbow', isNew: rainbowNew });
      outDefs.push(
        { type: 'door_arch', label: 'Door' },
        { type: 'window_round', label: 'Window' },
        { type: 'chimney', label: 'Chimney' }
      );
      dom.outPalette.innerHTML = outDefs.map(function (d) {
        return '<button type="button" class="home-part-btn' + (d.isNew ? ' has-new-badge' : '') + '" data-add-out="' + d.type + '">' +
          (d.isNew ? '<span class="new-badge">NEW</span>' : '') +
          '<span>' + d.label + '</span></button>';
      }).join('');
      var obs = dom.outPalette.querySelectorAll('[data-add-out]');
      for (var i = 0; i < obs.length; i++) {
        obs[i].addEventListener('click', function (e) {
          var t = e.currentTarget.getAttribute('data-add-out');
          if (t === 'roof_rainbow' && stateRef) {
            global.GlowState.markRewardSeen(stateRef, 'roof');
            renderPalettes();
          }
          addOutsidePiece(t);
        });
      }
    }

    if (dom.inPalette) {
      var inDefs = [
        { type: 'bed', label: 'Bed' },
        { type: 'chair', label: 'Chair' },
        { type: 'table', label: 'Table' },
        { type: 'lamp', label: 'Lamp' },
        { type: 'rug', label: 'Rug' },
        { type: 'plant', label: 'Plant' }
      ];
      dom.inPalette.innerHTML = inDefs.map(function (d) {
        return '<button type="button" class="home-part-btn" data-add-in="' + d.type + '"><span>' + d.label + '</span></button>';
      }).join('');
      var ibs = dom.inPalette.querySelectorAll('[data-add-in]');
      for (var j = 0; j < ibs.length; j++) {
        ibs[j].addEventListener('click', function (e) { addRoomItem(e.currentTarget.getAttribute('data-add-in')); });
      }
    }

    if (dom.swatches) {
      dom.swatches.innerHTML = PAINT_SWATCHES.map(function (c) {
        return '<button type="button" class="swatch-btn' + (c === selectedColor ? ' active' : '') + '" data-hc="' + c + '" style="background:' + c + '" aria-label="Colour"></button>';
      }).join('');
      var sws = dom.swatches.querySelectorAll('.swatch-btn');
      for (var k = 0; k < sws.length; k++) {
        sws[k].addEventListener('click', function (e) {
          selectedColor = e.currentTarget.getAttribute('data-hc');
          global.GlowAudio.playSoftPop();
          if (homeMode === 'inside' && activeTool === 'paint') {
            if (paintTarget === 'wall') { pushUndo(); roomWall = selectedColor; drawInside(); }
            else if (paintTarget === 'floor') { pushUndo(); roomFloor = selectedColor; drawInside(); }
          }
          syncUI();
        });
      }
    }
  }

  function addOutsidePiece(type) {
    if (outItems.length >= 28) { showHomeToast('House is full!'); return; }
    pushUndo();
    var col = 2, row = 2;
    if (type.indexOf('roof_') === 0) {
      // Replace existing roof neatly at center row 1 (or place above tallest block!)
      for (var i = outItems.length - 1; i >= 0; i--) {
        if (outItems[i].type.indexOf('roof_') === 0) outItems.splice(i, 1);
      }
      row = 1; col = 2;
    } else if (type === 'chimney') {
      col = 4; row = 1;
    } else if (type.indexOf('door_') === 0) {
      col = 2; row = 3;
    } else if (type === 'window_round') {
      col = 3; row = 2;
    } else {
      // Smart open spot on grid
      var found = false;
      for (var r = 3; r >= 1 && !found; r--) {
        for (var c = 1; c <= 4 && !found; c++) {
          if (!outItems.some(function (x) { return x.type === 'block' && x.col === c && x.row === r; })) {
            col = c; row = r; found = true;
          }
        }
      }
    }
    var defaultCol = type === 'block' ? '#f3e5c7' : (type === 'roof_leaf' ? '#63b566' : (type === 'roof_berry' ? '#de6d67' : (type === 'roof_acorn' ? '#a66b3c' : (type === 'chimney' ? '#c46c50' : '#ffd97d'))));
    outItems.push({ type: type, col: col, row: row, color: defaultCol });
    activeTool = 'move';
    global.GlowAudio.playWoodTap(0.55);
    syncUI();
    drawOutside();
  }

  function addRoomItem(type) {
    if (roomItems.length >= 20) { showHomeToast('Room is cozy & full!'); return; }
    pushUndo();
    var defaultCols = { bed: '#9ee0c2', chair: '#f5b3c4', table: '#c79260', lamp: '#ffd97d', rug: '#c8a6f2', plant: '#78c97e' };
    var y = type === 'rug' ? 0.78 : (type === 'lamp' ? 0.56 : 0.66);
    var x = 0.28 + ((roomItems.length * 0.17) % 0.48);
    roomItems.push({ type: type, x: x, y: y, color: defaultCols[type] || '#f5b3c4' });
    activeTool = 'move';
    global.GlowAudio.playWoodTap(0.6);
    syncUI();
    drawInside();
  }

  function syncUI() {
    if (!dom.btnModeOut) return;
    dom.btnModeOut.classList.toggle('active', homeMode === 'outside');
    dom.btnModeIn.classList.toggle('active', homeMode === 'inside');
    dom.outsideView.classList.toggle('hidden', homeMode !== 'outside');
    dom.insideView.classList.toggle('hidden', homeMode !== 'inside');
    dom.outPalette.classList.toggle('hidden', homeMode !== 'outside' || activeTool === 'paint');
    dom.inPalette.classList.toggle('hidden', homeMode !== 'inside' || activeTool === 'paint');
    dom.paintRow.classList.toggle('hidden', activeTool !== 'paint');
    dom.paintTargetWrap.classList.toggle('hidden', homeMode !== 'inside');
    dom.btnToolMove.classList.toggle('active', activeTool === 'move');
    dom.btnToolPaint.classList.toggle('active', activeTool === 'paint');
    dom.btnToolErase.classList.toggle('active', activeTool === 'erase');
    dom.btnPtPiece.classList.toggle('active', paintTarget === 'piece');
    dom.btnPtWall.classList.toggle('active', paintTarget === 'wall');
    dom.btnPtFloor.classList.toggle('active', paintTarget === 'floor');
    dom.btnUndo.disabled = homeMode === 'outside' ? outUndo.length === 0 : roomUndo.length === 0;

    var hasRoofNew = Boolean(stateRef && global.GlowState.isRewardNew(stateRef, 'roof'));
    dom.btnModeOut.classList.toggle('has-new', hasRoofNew);

    if (dom.btnSaveLabel) {
      if (homeMode === 'inside') dom.btnSaveLabel.textContent = 'Save room';
      else dom.btnSaveLabel.textContent = (stateRef && stateRef.homes && stateRef.homes[currentVisitor]) ? 'Save home' : 'Place home';
    }
    if (dom.swatches) {
      var sw = dom.swatches.querySelectorAll('.swatch-btn');
      for (var i = 0; i < sw.length; i++) sw[i].classList.toggle('active', sw[i].getAttribute('data-hc') === selectedColor);
    }
    if (dom.hint) {
      var key = homeMode === 'outside' ? 'homeOut' : 'homeIn';
      var seen = Boolean(stateRef && stateRef.hintsSeen && stateRef.hintsSeen[key]);
      dom.hint.classList.toggle('hidden', seen);
      dom.hint.textContent = homeMode === 'outside'
        ? 'Drag pieces to snap · Tap Paint to colour'
        : 'Drag furniture · Tap items so ' + currentVisitor + ' uses them!';
    }
  }

  /* ---------- 3D Front Cottage Builder Canvas ---------- */
  function getOutMetrics() {
    var w = dom.outCanvas.width, h = dom.outCanvas.height;
    var cell = Math.min((w - 36) / OUT_GRID_COLS, (h - 52) / OUT_GRID_ROWS);
    var gx = (w - cell * OUT_GRID_COLS) * 0.5;
    var gy = h - cell * OUT_GRID_ROWS - 26;
    return { w: w, h: h, cell: cell, gx: gx, gy: gy };
  }

  function resizeCanvases() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (dom.outCanvas) {
      var r1 = dom.outCanvas.getBoundingClientRect();
      if (r1.width > 10 && r1.height > 10) {
        dom.outCanvas.width = Math.round(r1.width * dpr);
        dom.outCanvas.height = Math.round(r1.height * dpr);
        dom.outCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dom.outLogicalW = r1.width; dom.outLogicalH = r1.height;
      }
    }
    if (dom.inCanvas) {
      var r2 = dom.inCanvas.getBoundingClientRect();
      if (r2.width > 10 && r2.height > 10) {
        dom.inCanvas.width = Math.round(r2.width * dpr);
        dom.inCanvas.height = Math.round(r2.height * dpr);
        dom.inCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        dom.inLogicalW = r2.width; dom.inLogicalH = r2.height;
      }
    }
  }

  function getLogicalOut() {
    var w = dom.outLogicalW || 380, h = dom.outLogicalH || 250;
    var cell = Math.min((w - 28) / OUT_GRID_COLS, (h - 38) / OUT_GRID_ROWS);
    var gx = (w - cell * OUT_GRID_COLS) * 0.5;
    var gy = h - cell * OUT_GRID_ROWS - 18;
    return { w: w, h: h, cell: cell, gx: gx, gy: gy };
  }

  function drawOutside() {
    var ctx = dom.outCtx; if (!ctx || !dom.outCanvas) return;
    var m = getLogicalOut(), c = m.cell;
    ctx.clearRect(0, 0, m.w, m.h);

    // Lush soft rounded ground mound & cast shadow
    ctx.fillStyle = isNight ? 'rgba(18, 42, 38, 0.72)' : 'rgba(92, 168, 86, 0.62)';
    ctx.beginPath(); ctx.ellipse(m.w * 0.5, m.gy + c * 4.2, m.w * 0.44, 24, 0, 0, Math.PI * 2); ctx.fill();

    // Subtle snap grid dots when dragging
    if (dragIdx >= 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      for (var r = 0; r < OUT_GRID_ROWS; r++) {
        for (var cl = 0; cl < OUT_GRID_COLS; cl++) {
          ctx.beginPath(); ctx.arc(m.gx + (cl + 0.5) * c, m.gy + (r + 0.5) * c, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Draw layers cleanly: blocks -> chimney -> doors/windows -> roofs!
    var order = ['block', 'chimney', 'door', 'window', 'roof'];
    for (var o = 0; o < order.length; o++) {
      for (var i = 0; i < outItems.length; i++) {
        var it = outItems[i];
        var cat = it.type.indexOf('roof_') === 0 ? 'roof' : (it.type.indexOf('door_') === 0 ? 'door' : (it.type.indexOf('window_') === 0 ? 'window' : it.type));
        if (cat !== order[o]) continue;
        var x = m.gx + it.col * c, y = m.gy + it.row * c;
        ctx.save();
        if (it.type === 'block') {
          // 3D beveled cottage block with soft side shadow & top light
          ctx.fillStyle = 'rgba(30,20,12,0.18)'; ctx.fillRect(x + 4, y + 4, c, c);
          ctx.fillStyle = it.color; ctx.strokeStyle = 'rgba(70,48,32,0.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x + 1, y + 1, c - 2, c - 2, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x + 3, y + 3, c - 6, 6);
          ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(x + 3, y + c - 8, c - 6, 5);
        } else if (it.type === 'chimney') {
          ctx.fillStyle = it.color; ctx.strokeStyle = '#633722'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x + c * 0.2, y - c * 0.35, c * 0.56, c * 1.1, 5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e09a7a'; ctx.beginPath(); ctx.roundRect(x + c * 0.12, y - c * 0.45, c * 0.72, c * 0.24, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,252,240,0.68)'; ctx.beginPath(); ctx.arc(x + c * 0.48, y - c * 0.65, 6, 0, Math.PI * 2); ctx.arc(x + c * 0.62, y - c * 0.85, 8, 0, Math.PI * 2); ctx.fill();
        } else if (it.type.indexOf('door_') === 0) {
          ctx.fillStyle = it.color; ctx.strokeStyle = '#4f3220'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + c * 0.18, y + c - 2);
          ctx.lineTo(x + c * 0.18, y + c * 0.38);
          ctx.arc(x + c * 0.5, y + c * 0.38, c * 0.32, Math.PI, 0);
          ctx.lineTo(x + c * 0.82, y + c - 2);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffe582'; ctx.beginPath(); ctx.arc(x + c * 0.66, y + c * 0.62, 3.2, 0, Math.PI * 2); ctx.fill();
        } else if (it.type === 'window_round') {
          ctx.fillStyle = it.color || '#ffe89c'; ctx.strokeStyle = '#6b482e'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(x + c * 0.5, y + c * 0.5, c * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + c * 0.18, y + c * 0.5); ctx.lineTo(x + c * 0.82, y + c * 0.5);
          ctx.moveTo(x + c * 0.5, y + c * 0.18); ctx.lineTo(x + c * 0.5, y + c * 0.82); ctx.stroke();
        } else if (it.type.indexOf('roof_') === 0) {
          var rx = m.gx + c * 0.68, rw = c * 4.64, ry = y + c * 1.15;
          if (it.type === 'roof_rainbow') {
            var rg = ctx.createLinearGradient(rx, 0, rx + rw, 0);
            rg.addColorStop(0, '#ff8599'); rg.addColorStop(0.22, '#ffbe66'); rg.addColorStop(0.44, '#fff078');
            rg.addColorStop(0.65, '#7be8b0'); rg.addColorStop(0.84, '#72ccf7'); rg.addColorStop(1, '#c39eff');
            ctx.fillStyle = rg;
          } else {
            ctx.fillStyle = it.color;
          }
          ctx.strokeStyle = '#5a3a28'; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.bezierCurveTo(rx + rw * 0.08, ry - c * 1.85, rx + rw * 0.92, ry - c * 1.85, rx + rw, ry);
          ctx.quadraticCurveTo(rx + rw * 0.5, ry + c * 0.34, rx, ry);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(rx + rw * 0.18, ry - c * 0.42); ctx.quadraticCurveTo(rx + rw * 0.5, ry - c * 1.38, rx + rw * 0.82, ry - c * 0.42); ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  /* ---------- 3D Cozy Cutaway Room Decorator Canvas ---------- */
  function drawInside() {
    var ctx = dom.inCtx; if (!ctx || !dom.inCanvas) return;
    var w = dom.inLogicalW || 380, h = dom.inLogicalH || 250;
    ctx.clearRect(0, 0, w, h);

    var wallH = h * 0.56;
    // Back wall (smooth 3D lighting)
    var wg = ctx.createLinearGradient(0, 0, 0, wallH);
    wg.addColorStop(0, roomWall); wg.addColorStop(1, 'rgba(210,190,165,0.92)');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, w, wallH);

    // Cozy window showing live day/night sky!
    ctx.save();
    ctx.fillStyle = isNight ? '#213a66' : '#8ed6f4';
    ctx.strokeStyle = '#8b613c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(w * 0.45, wallH * 0.18, w * 0.28, wallH * 0.48, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isNight ? '#fff5c2' : '#ffeb82';
    ctx.beginPath(); ctx.arc(w * 0.54, wallH * 0.34, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.59, wallH * 0.18); ctx.lineTo(w * 0.59, wallH * 0.66); ctx.stroke();
    ctx.restore();

    // Baseboard trim
    ctx.fillStyle = '#a87d56'; ctx.fillRect(0, wallH - 8, w, 10);

    // Warm 3D wood floor with perspective plank lines
    var fg = ctx.createLinearGradient(0, wallH, 0, h);
    fg.addColorStop(0, roomFloor); fg.addColorStop(1, 'rgba(92,58,32,0.9)');
    ctx.fillStyle = fg; ctx.fillRect(0, wallH, w, h - wallH);
    ctx.strokeStyle = 'rgba(65,38,18,0.18)'; ctx.lineWidth = 1.5;
    for (var pl = 1; pl < 6; pl++) {
      var lx = (w / 6) * pl;
      ctx.beginPath(); ctx.moveTo(lx, wallH); ctx.lineTo(lx + (lx - w * 0.5) * 0.35, h); ctx.stroke();
    }

    // Draw room items (rugs underneath furniture!)
    var layers = ['rug', 'other'];
    for (var l = 0; l < layers.length; l++) {
      for (var i = 0; i < roomItems.length; i++) {
        var it = roomItems[i];
        if ((it.type === 'rug') !== (layers[l] === 'rug')) continue;
        var fx = itemFx[i] || {};
        var bounce = (fx.bounce || 0) * Math.sin(animTime * 18) * 5;
        var ix = it.x * w, iy = it.y * h + bounce;
        ctx.save(); ctx.translate(ix, iy);
        if (it.type === 'rug') {
          ctx.fillStyle = it.color; ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, 0, 42, 13, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (it.type === 'bed') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(0, 20, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8b5c3a'; ctx.beginPath(); ctx.roundRect(-42, -16, 84, 34, 8); ctx.fill();
          ctx.fillStyle = '#fff9ee'; ctx.beginPath(); ctx.roundRect(-36, -12, 24, 16, 6); ctx.fill();
          ctx.fillStyle = it.color; ctx.beginPath(); ctx.roundRect(-14, -10, 52, 24, 7); ctx.fill();
        } else if (it.type === 'chair') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(0, 20, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = it.color; ctx.strokeStyle = '#6d452d'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-16, -24, 32, 26, 8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect(-20, -2, 40, 14, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#6d452d'; ctx.fillRect(-14, 12, 5, 10); ctx.fillRect(9, 12, 5, 10);
        } else if (it.type === 'table') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(0, 20, 32, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6d452d'; ctx.fillRect(-20, 2, 6, 18); ctx.fillRect(14, 2, 6, 18);
          ctx.fillStyle = it.color; ctx.strokeStyle = '#5e3c24'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-32, -8, 64, 12, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff5e0'; ctx.beginPath(); ctx.roundRect(-6, -20, 12, 12, 4); ctx.fill();
        } else if (it.type === 'lamp') {
          var on = fx.lampOn !== false;
          if (on) {
            var lg = ctx.createRadialGradient(0, -28, 4, 0, -28, 56);
            lg.addColorStop(0, 'rgba(255,235,130,0.68)'); lg.addColorStop(1, 'rgba(255,235,130,0)');
            ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -28, 56, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#735038'; ctx.fillRect(-2.5, -20, 5, 38); ctx.beginPath(); ctx.ellipse(0, 18, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = on ? '#ffe580' : it.color; ctx.strokeStyle = '#805730'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(-12, -38); ctx.lineTo(12, -38); ctx.lineTo(18, -18); ctx.lineTo(-18, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (it.type === 'plant') {
          ctx.fillStyle = 'rgba(25,14,8,0.20)'; ctx.beginPath(); ctx.ellipse(0, 18, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cb7755'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(9, 18); ctx.lineTo(-9, 18); ctx.closePath(); ctx.fill();
          ctx.fillStyle = it.color;
          ctx.beginPath(); ctx.ellipse(-10, -10, 12, 6, -0.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(10, -10, 12, 6, 0.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(0, -18, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    // Friendly walking visitor using the furniture!
    var vx = visitorState.x * w, vy = visitorState.y * h + Math.sin(animTime * 4) * (visitorState.action === 'rug' ? 6 : 2);
    ctx.save();
    ctx.translate(vx, vy);
    ctx.fillStyle = 'rgba(20,12,8,0.22)'; ctx.beginPath(); ctx.ellipse(0, 16, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (currentVisitor === 'snail') {
      ctx.fillStyle = '#f5dfb8'; ctx.beginPath(); ctx.ellipse(2, 10, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d98a55'; ctx.strokeStyle = '#7d4829'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-4, -2, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#33251e'; ctx.beginPath(); ctx.arc(17, 2, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (currentVisitor === 'ladybird') {
      ctx.fillStyle = '#d9484d'; ctx.strokeStyle = '#752328'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-2, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#362e34'; ctx.beginPath(); ctx.arc(12, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-6, -5, 3, 0, Math.PI * 2); ctx.arc(-2, 6, 2.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#6e4b34'; ctx.beginPath(); ctx.arc(-2, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5dfc0'; ctx.beginPath(); ctx.ellipse(6, 4, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#32241c'; ctx.beginPath(); ctx.arc(14, 2, 2.2, 0, Math.PI * 2); ctx.arc(9, 1, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (visitorState.action === 'bed' && visitorState.actionT > 0) {
      ctx.fillStyle = '#fff9d6'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('z', 14, -18 - Math.sin(animTime * 3) * 6);
    } else if ((visitorState.action === 'chair' || visitorState.action === 'table' || visitorState.action === 'rug') && visitorState.actionT > 0) {
      ctx.fillStyle = '#ff7fa0'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('♥', -4, -22 - Math.sin(animTime * 4) * 5);
    }
    ctx.restore();
  }

  function roomLoop(ts) {
    if (homeMode !== 'inside' || !dom.inCanvas) { roomAnimId = null; return; }
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts; animTime += dt;
    visitorState.x += (visitorState.tx - visitorState.x) * Math.min(1, dt * 3.5);
    visitorState.y += (visitorState.ty - visitorState.y) * Math.min(1, dt * 3.5);
    if (visitorState.actionT > 0) visitorState.actionT -= dt;
    Object.keys(itemFx).forEach(function (k) {
      if (itemFx[k].bounce > 0) itemFx[k].bounce = Math.max(0, itemFx[k].bounce - dt * 2.4);
    });
    drawInside();
    roomAnimId = requestAnimationFrame(roomLoop);
  }

  /* ---------- Pointer Events ---------- */
  function hitOutsideItem(px, py) {
    var m = getLogicalOut(), c = m.cell;
    for (var i = outItems.length - 1; i >= 0; i--) {
      var it = outItems[i];
      if (it.type.indexOf('roof_') === 0) {
        var rx = m.gx + c * 0.68, rw = c * 4.64, ry = m.gy + (it.row + 1.15) * c;
        if (px >= rx && px <= rx + rw && py >= ry - c * 1.6 && py <= ry + c * 0.25) return i;
      } else {
        var x = m.gx + it.col * c, y = m.gy + it.row * c;
        if (px >= x && px <= x + c && py >= y - (it.type === 'chimney' ? c * 0.4 : 0) && py <= y + c) return i;
      }
    }
    return -1;
  }

  function bindCanvasEvents() {
    if (!dom.outCanvas || dom.outCanvas.dataset.hBound) return;
    dom.outCanvas.dataset.hBound = '1';

    // Outside canvas pointer handling
    dom.outCanvas.addEventListener('pointerdown', function (e) {
      var r = dom.outCanvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      pointerActive = true;
      var idx = hitOutsideItem(px, py);
      if (stateRef && !(stateRef.hintsSeen && stateRef.hintsSeen.homeOut)) {
        global.GlowState.markHintSeen(stateRef, 'homeOut'); syncUI();
      }
      if (activeTool === 'erase' && idx >= 0) {
        pushUndo(); outItems.splice(idx, 1); global.GlowAudio.playSkyErase(); syncUI(); drawOutside(); return;
      }
      if (activeTool === 'paint' && idx >= 0) {
        pushUndo(); outItems[idx].color = selectedColor; global.GlowAudio.playBrushStroke(); drawOutside(); return;
      }
      if (activeTool === 'move' && idx >= 0) {
        dragIdx = idx; dragMoved = false; dragStartX = px; dragStartY = py; drawOutside();
      }
    });
    dom.outCanvas.addEventListener('pointermove', function (e) {
      if (!pointerActive) return;
      var r = dom.outCanvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      if (activeTool === 'paint') {
        var hit = hitOutsideItem(px, py);
        if (hit >= 0 && outItems[hit].color !== selectedColor) {
          outItems[hit].color = selectedColor; global.GlowAudio.playBrushStroke(); drawOutside();
        }
        return;
      }
      if (dragIdx >= 0) {
        if (!dragMoved && Math.hypot(px - dragStartX, py - dragStartY) > 6) { dragMoved = true; pushUndo(); }
        var m = getLogicalOut();
        outItems[dragIdx].col = Math.max(0, Math.min(OUT_GRID_COLS - 1, Math.floor((px - m.gx) / m.cell)));
        outItems[dragIdx].row = Math.max(0, Math.min(OUT_GRID_ROWS - 1, Math.floor((py - m.gy) / m.cell)));
        drawOutside();
      }
    });
    function endOut() { pointerActive = false; if (dragIdx >= 0) { global.GlowAudio.playWoodTap(0.5); dragIdx = -1; drawOutside(); } }
    dom.outCanvas.addEventListener('pointerup', endOut);
    dom.outCanvas.addEventListener('pointercancel', endOut);

    // Inside canvas pointer handling
    dom.inCanvas.addEventListener('pointerdown', function (e) {
      var r = dom.inCanvas.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      pointerActive = true;
      if (stateRef && !(stateRef.hintsSeen && stateRef.hintsSeen.homeIn)) {
        global.GlowState.markHintSeen(stateRef, 'homeIn'); syncUI();
      }
      var idx = -1;
      for (var i = roomItems.length - 1; i >= 0; i--) {
        if (Math.hypot(nx - roomItems[i].x, ny - roomItems[i].y) < 0.13) { idx = i; break; }
      }
      if (activeTool === 'erase' && idx >= 0) {
        pushUndo(); roomItems.splice(idx, 1); global.GlowAudio.playSkyErase(); syncUI(); return;
      }
      if (activeTool === 'paint') {
        pushUndo();
        if (paintTarget === 'wall') roomWall = selectedColor;
        else if (paintTarget === 'floor') roomFloor = selectedColor;
        else if (idx >= 0) roomItems[idx].color = selectedColor;
        else if (ny < 0.56) roomWall = selectedColor;
        else roomFloor = selectedColor;
        global.GlowAudio.playBrushStroke(); return;
      }
      if (idx >= 0) {
        dragIdx = idx; dragMoved = false; dragStartX = nx; dragStartY = ny;
      }
    });
    dom.inCanvas.addEventListener('pointermove', function (e) {
      if (!pointerActive || dragIdx < 0) return;
      var r = dom.inCanvas.getBoundingClientRect();
      var nx = Math.max(0.10, Math.min(0.90, (e.clientX - r.left) / r.width));
      var ny = Math.max(0.36, Math.min(0.88, (e.clientY - r.top) / r.height));
      if (Math.hypot(nx - dragStartX, ny - dragStartY) > 0.03) {
        if (!dragMoved) pushUndo();
        dragMoved = true;
        roomItems[dragIdx].x = nx; roomItems[dragIdx].y = ny;
      }
    });
    function endIn() {
      pointerActive = false;
      if (dragIdx >= 0) {
        var it = roomItems[dragIdx];
        if (!dragMoved && it) {
          // Friendly tap reaction + visitor walks over & uses the furniture!
          itemFx[dragIdx] = itemFx[dragIdx] || {};
          itemFx[dragIdx].bounce = 1.0;
          if (it.type === 'lamp') itemFx[dragIdx].lampOn = itemFx[dragIdx].lampOn === false;
          visitorState.tx = it.x; visitorState.ty = Math.min(0.84, it.y + 0.02);
          visitorState.action = it.type; visitorState.actionT = 3.0;
          global.GlowAudio.playRoomTap(it.type);
        } else {
          global.GlowAudio.playWoodTap(0.52);
        }
        dragIdx = -1;
      }
    }
    dom.inCanvas.addEventListener('pointerup', endIn);
    dom.inCanvas.addEventListener('pointercancel', endIn);

    window.addEventListener('resize', function () {
      if (dom.outCanvas && !dom.outsideView.classList.contains('hidden')) { resizeCanvases(); drawOutside(); }
      if (dom.inCanvas && !dom.insideView.classList.contains('hidden')) { resizeCanvases(); drawInside(); }
    });

    // Controls
    dom.btnModeOut.addEventListener('click', function () {
      homeMode = 'outside'; activeTool = 'move'; global.GlowAudio.playSoftPop();
      if (roomAnimId) { cancelAnimationFrame(roomAnimId); roomAnimId = null; }
      syncUI(); resizeCanvases(); drawOutside();
    });
    dom.btnModeIn.addEventListener('click', function () {
      homeMode = 'inside'; activeTool = 'move'; global.GlowAudio.playSoftPop();
      syncUI(); resizeCanvases();
      if (!roomAnimId) { lastTs = 0; roomAnimId = requestAnimationFrame(roomLoop); }
    });
    dom.btnToolMove.addEventListener('click', function () { activeTool = 'move'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnToolPaint.addEventListener('click', function () { activeTool = 'paint'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnToolErase.addEventListener('click', function () { activeTool = 'erase'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnPtPiece.addEventListener('click', function () { paintTarget = 'piece'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnPtWall.addEventListener('click', function () { paintTarget = 'wall'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnPtFloor.addEventListener('click', function () { paintTarget = 'floor'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnUndo.addEventListener('click', function () {
      if (homeMode === 'outside' && outUndo.length > 0) { outItems = outUndo.pop(); global.GlowAudio.playSoftPop(); syncUI(); drawOutside(); }
      else if (homeMode === 'inside' && roomUndo.length > 0) {
        var s = roomUndo.pop(); roomWall = s.wall; roomFloor = s.floor; roomItems = s.items;
        global.GlowAudio.playSoftPop(); syncUI(); drawInside();
      }
    });
    dom.btnClear.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.clearModal.classList.remove('hidden'); });
    dom.btnCancelClear.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.clearModal.classList.add('hidden'); });
    dom.btnConfirmClear.addEventListener('click', function () {
      pushUndo();
      if (homeMode === 'outside') { outItems = []; drawOutside(); }
      else { roomItems = []; drawInside(); }
      dom.clearModal.classList.add('hidden');
      global.GlowAudio.playSkyErase(); syncUI();
    });
    dom.btnSave.addEventListener('click', saveCurrent);
  }

  function saveCurrent() {
    if (!stateRef) return;
    if (homeMode === 'outside') {
      // Save custom outside layout AND keep classic garden home config synced (earning 2 glow drops on first build!)
      var isFirst = !(stateRef.homes && stateRef.homes[currentVisitor]);
      var roofItem = outItems.find(function (x) { return x.type.indexOf('roof_') === 0; });
      var roofIdx = roofItem ? ({ roof_acorn: 0, roof_leaf: 1, roof_berry: 2, roof_rainbow: 3 }[roofItem.type] || 0) : 0;
      var prevHome = stateRef.homes[currentVisitor] || { roof: roofIdx, walls: 0, door: 0, deco: 0 };
      global.GlowState.setHome(stateRef, currentVisitor, {
        roof: roofIdx, walls: prevHome.walls, door: prevHome.door, deco: prevHome.deco
      });
      global.GlowState.setHomeCustom(stateRef, currentVisitor, { items: outItems });
      global.GlowAudio.playHouseTune();
      var vName = currentVisitor.charAt(0).toUpperCase() + currentVisitor.slice(1);
      showHomeToast(isFirst ? (vName + ' moved in! +2 ✦') : 'Home saved!');
      if (isFirst && callbacks && callbacks.onDone) {
        setTimeout(function () { callbacks.onDone(currentVisitor, false); }, 950);
      }
    } else {
      global.GlowState.setHomeRoom(stateRef, currentVisitor, {
        wallColor: roomWall, floorColor: roomFloor, items: roomItems
      });
      global.GlowAudio.playHouseTune();
      showHomeToast('Room saved!');
    }
  }

  function start(state, nightMode, cb) {
    stateRef = state; isNight = Boolean(nightMode); callbacks = cb || null;
    if (!dom.btnModeOut) { grabDom(); bindCanvasEvents(); }
    global.GlowArt.renderHomesBackdrop(dom.backdrop, isNight);
    var next = global.GlowState.getNextVisitor(state);
    homeMode = 'outside'; activeTool = 'move';
    loadVisitor(next || 'snail');
    setTimeout(function () { resizeCanvases(); drawOutside(); }, 20);
  }

  function stop() {
    if (roomAnimId) { cancelAnimationFrame(roomAnimId); roomAnimId = null; }
    if (dom.clearModal) dom.clearModal.classList.add('hidden');
  }

  function setNight(nightMode) {
    isNight = Boolean(nightMode);
    if (dom.backdrop) global.GlowArt.renderHomesBackdrop(dom.backdrop, isNight);
    if (homeMode === 'outside') drawOutside();
    else drawInside();
  }

  global.GlowHomes = { start: start, stop: stop, setNight: setNight };
})(window);
