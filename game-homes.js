/* Game 2: Homes for Little Visitors — 3D Outside Builder (zero-lag drag & snap, rounded joined walls, finger paint) + Inside Room Decorator + Auto-Save */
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
  var isActive = false;
  var isNight = false;
  var skyTheme = 'day'; // 'dawn' | 'day' | 'sunset' | 'night'
  var currentVisitor = 'snail';
  var homeMode = 'outside'; // 'outside' | 'inside'
  var activeTool = 'move';  // 'move' | 'paint' | 'erase'
  var paintTarget = 'piece'; // outside: 'piece'; inside: 'wall' | 'floor' | 'piece'
  var selectedColor = PAINT_SWATCHES[0];

  var outItems = []; // { type, col, row, color }
  var outCleared = false;
  var outUndo = [];
  var outDirty = false;
  var roomWall = '#f7ebd5';
  var roomFloor = '#c79260';
  var roomItems = []; // { type, x, y, color }
  var roomUndo = [];
  var roomDirty = false;

  var dragIdx = -1;
  var dragMoved = false;
  var dragStartX = 0, dragStartY = 0;
  var dragCurX = 0, dragCurY = 0;
  var dragGrabOx = 0, dragGrabOy = 0;
  var hoverCol = 0, hoverRow = 0;
  var activePtrId = null;
  var paintStrokePushed = false;
  var savingRedirect = false;
  var saveTimer = null;

  var visitorState = { x: 0.5, y: 0.78, tx: 0.5, ty: 0.78, action: '', actionT: 0 };
  var roomAnimId = null;
  var animTime = 0;
  var lastTs = 0;
  var itemFx = {}; // { idx: { bounce, lampOn } }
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

  function prettyVisitor(v) {
    return v ? (v.charAt(0).toUpperCase() + v.slice(1)) : '';
  }

  function showHomeToast(msg) {
    if (!dom.toast) return;
    if (toastTimer) clearTimeout(toastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    toastTimer = setTimeout(function () { dom.toast.classList.add('hidden'); }, 2000);
  }

  function shadeColor(hex, amt) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex || '#d8b48a';
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  /* Convert any existing saved classic home into snapped cottage blocks so NOTHING is lost */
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
      { type: 'block', col: 1, row: 4, color: wCol },
      { type: 'block', col: 2, row: 4, color: wCol },
      { type: 'block', col: 3, row: 4, color: wCol },
      { type: 'block', col: 4, row: 4, color: wCol },
      { type: 'block', col: 1, row: 3, color: wCol },
      { type: 'block', col: 2, row: 3, color: wCol },
      { type: 'block', col: 3, row: 3, color: wCol },
      { type: 'block', col: 4, row: 3, color: wCol },
      { type: dType, col: 2, row: 4, color: dCol },
      { type: 'window_round', col: 3, row: 3, color: '#ffe89c' },
      { type: 'chimney', col: 4, row: 2, color: '#c46c50' },
      { type: rType, col: 2, row: 2, color: rCol }
    ];
  }

  /* Auto-save unfinished edits quietly (never marks an unplaced visitor as "moved in") */
  function autoSaveCurrent(force) {
    if (!stateRef || !currentVisitor) return;
    if (outDirty || force) {
      var roofItem = outItems.find(function (x) { return x.type.indexOf('roof_') === 0; });
      if (stateRef.homes && stateRef.homes[currentVisitor] && roofItem) {
        var rIdx = { roof_acorn: 0, roof_leaf: 1, roof_berry: 2, roof_rainbow: 3 }[roofItem.type];
        if (typeof rIdx === 'number') stateRef.homes[currentVisitor].roof = rIdx;
      }
      global.GlowState.setHomeCustom(stateRef, currentVisitor, {
        items: outItems.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; }),
        cleared: outItems.length === 0 && outCleared
      });
      outDirty = false;
    }
    if (roomDirty || force) {
      global.GlowState.setHomeRoom(stateRef, currentVisitor, {
        wallColor: roomWall,
        floorColor: roomFloor,
        items: roomItems.map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; })
      });
      roomDirty = false;
    }
  }

  function loadVisitor(name) {
    currentVisitor = name;
    var savedCustom = stateRef && stateRef.homeCustom && stateRef.homeCustom[name];
    var savedClassic = stateRef && stateRef.homes && stateRef.homes[name];
    if (savedCustom && Array.isArray(savedCustom.items) && (savedCustom.items.length > 0 || savedCustom.cleared)) {
      outItems = savedCustom.items.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; });
      outCleared = Boolean(savedCustom.cleared && outItems.length === 0);
    } else if (savedClassic) {
      outItems = seedFromClassicHome(savedClassic);
      outCleared = false;
    } else {
      outItems = seedFromClassicHome(null);
      outCleared = false;
    }
    outUndo = [];
    outDirty = false;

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
    roomDirty = false;
    dragIdx = -1;
    activePtrId = null;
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
      outUndo.push({
        cleared: outCleared,
        items: outItems.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; })
      });
      if (outUndo.length > 30) outUndo.shift();
    } else {
      roomUndo.push({
        wall: roomWall,
        floor: roomFloor,
        items: roomItems.map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; })
      });
      if (roomUndo.length > 30) roomUndo.shift();
    }
  }

  function renderPicker() {
    if (!dom.picker) return;
    var order = global.GlowState.VISITOR_ORDER;
    var html = '';
    for (var i = 0; i < order.length; i++) {
      var nm = order[i];
      var built = Boolean(stateRef && stateRef.homes && stateRef.homes[nm]);
      html += '<button type="button" class="visitor-chip' + (nm === currentVisitor ? ' selected' : '') + (built ? ' is-built' : '') + '" data-visitor="' + nm + '" aria-label="' + prettyVisitor(nm) + ' home">' + global.GlowArt.visitorSVG(nm, false) + '</button>';
    }
    dom.picker.innerHTML = html;
    dom.picker.classList.remove('hidden');
    var chips = dom.picker.querySelectorAll('.visitor-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener('click', function (ev) {
        var chosen = ev.currentTarget.getAttribute('data-visitor');
        if (chosen === currentVisitor || savingRedirect) return;
        autoSaveCurrent(false);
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
            if (paintTarget === 'wall') { pushUndo(); roomWall = selectedColor; roomDirty = true; drawInside(); }
            else if (paintTarget === 'floor') { pushUndo(); roomFloor = selectedColor; roomDirty = true; drawInside(); }
          }
          syncUI();
        });
      }
    }
  }

  function findWallTopRow() {
    var minR = OUT_GRID_ROWS;
    for (var i = 0; i < outItems.length; i++) {
      if (outItems[i].type === 'block' && outItems[i].row < minR) minR = outItems[i].row;
    }
    return minR < OUT_GRID_ROWS ? minR : 3;
  }

  function addOutsidePiece(type) {
    if (savingRedirect) return;
    if (outItems.length >= 28 && type.indexOf('roof_') !== 0) { showHomeToast('House is full!'); return; }
    pushUndo();
    var col = 2, row = 3;
    var wallTop = findWallTopRow();
    if (type.indexOf('roof_') === 0) {
      for (var i = outItems.length - 1; i >= 0; i--) {
        if (outItems[i].type.indexOf('roof_') === 0) outItems.splice(i, 1);
      }
      row = Math.max(1, wallTop - 1);
      col = 2;
    } else if (type === 'chimney') {
      row = Math.max(1, wallTop - 1);
      col = 4;
    } else if (type.indexOf('door_') === 0) {
      row = 4; col = 2;
      for (var di = 0; di < outItems.length; di++) {
        if (outItems[di].type === 'block' && outItems[di].row === 4) { row = 4; break; }
      }
    } else if (type === 'window_round') {
      row = Math.max(1, Math.min(4, wallTop));
      col = 3;
      if (outItems.some(function (x) { return x.type === 'window_round' && x.col === col && x.row === row; })) {
        col = 1;
      }
    } else {
      var found = false;
      for (var r = 4; r >= 1 && !found; r--) {
        for (var c = 1; c <= 4 && !found; c++) {
          if (!outItems.some(function (x) { return x.type === 'block' && x.col === c && x.row === r; })) {
            col = c; row = r; found = true;
          }
        }
      }
      if (!found) {
        for (var r2 = 4; r2 >= 0 && !found; r2--) {
          for (var c2 = 0; c2 < OUT_GRID_COLS && !found; c2++) {
            if (!outItems.some(function (x) { return x.type === 'block' && x.col === c2 && x.row === r2; })) {
              col = c2; row = r2; found = true;
            }
          }
        }
      }
    }
    var defaultCol = type === 'block' ? '#f3e5c7'
      : (type === 'roof_leaf' ? '#63b566'
      : (type === 'roof_berry' ? '#de6d67'
      : (type === 'roof_acorn' ? '#a66b3c'
      : (type === 'chimney' ? '#c46c50'
      : (type === 'door_arch' ? '#a66f46' : '#ffe89c')))));
    outItems.push({ type: type, col: col, row: row, color: defaultCol });
    outCleared = false;
    outDirty = true;
    activeTool = 'move';
    global.GlowAudio.playWoodTap(0.55);
    syncUI();
    drawOutside();
  }

  function addRoomItem(type) {
    if (savingRedirect) return;
    if (roomItems.length >= 20) { showHomeToast('Room is cozy & full!'); return; }
    pushUndo();
    var defaultCols = { bed: '#9ee0c2', chair: '#f5b3c4', table: '#c79260', lamp: '#ffd97d', rug: '#c8a6f2', plant: '#78c97e' };
    var y = type === 'rug' ? 0.78 : (type === 'lamp' ? 0.56 : 0.66);
    var x = 0.24 + ((roomItems.length * 0.16) % 0.56);
    roomItems.push({ type: type, x: x, y: y, color: defaultCols[type] || '#f5b3c4' });
    roomDirty = true;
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
        : 'Drag furniture · Tap items so ' + prettyVisitor(currentVisitor) + ' uses them!';
    }
  }

  /* ---------- 3D Front Cottage Builder Canvas (shared geometry with Garden SVG!) ---------- */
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
    var w = dom.outLogicalW || 380, h = dom.outLogicalH || 242;
    var cell = Math.min((w - 30) / OUT_GRID_COLS, (h - 32) / OUT_GRID_ROWS);
    var gx = (w - cell * OUT_GRID_COLS) * 0.5;
    var gy = h - cell * OUT_GRID_ROWS - 18;
    return { w: w, h: h, cell: cell, gx: gx, gy: gy };
  }

  /* Compute exact roof rectangle centered cleanly on roofItem.col so the roof sits ABOVE windows/doors */
  function computeRoofBox(roofItem, m) {
    var c = m.cell;
    // Match connected wall span when roof is centered over it, else cozy 4-cell span centered on col
    var rw = c * 4.4;
    var minC = 99, maxC = -1;
    for (var i = 0; i < outItems.length; i++) {
      var b = outItems[i];
      if (b.type === 'block' && b.row >= roofItem.row) {
        if (b.col < minC) minC = b.col;
        if (b.col > maxC) maxC = b.col;
      }
    }
    var cx;
    if (maxC >= minC && roofItem.col >= minC && roofItem.col <= maxC) {
      rw = Math.max(c * 2.2, (maxC - minC + 1.56) * c);
      cx = m.gx + ((minC + maxC + 1) * 0.5) * c;
    } else {
      cx = m.gx + (roofItem.col + 0.5) * c;
    }
    var rx = cx - rw * 0.5;
    // Bottom rim of roof sits cleanly at top edge of the row BELOW (NEVER drooping onto windows!)
    var ry = m.gy + (roofItem.row + 1.0) * c + 2;
    var rh = c * 1.48;
    return { rx: rx, ry: ry, rw: rw, rh: rh, cx: cx };
  }

  function hasBlockAt(blocks, col, row) {
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].col === col && blocks[i].row === row) return true;
    }
    return false;
  }

  function drawRoundedCell(ctx, x, y, w, h, tl, tr, br, bl) {
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br);
    if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  function drawSinglePiece(ctx, it, x, y, m, isGhost, isLifted) {
    var c = m.cell;
    ctx.save();
    if (isGhost) ctx.globalAlpha = 0.42;
    if (isLifted) {
      ctx.shadowColor = 'rgba(20,38,28,0.28)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 6;
    }

    if (it.type === 'block') {
      var r = c * 0.24;
      var wg = ctx.createLinearGradient(x, y, x + c, y + c);
      wg.addColorStop(0, shadeColor(it.color, 18));
      wg.addColorStop(0.55, it.color);
      wg.addColorStop(1, shadeColor(it.color, -22));
      drawRoundedCell(ctx, x, y, c, c, r, r, r, r);
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = shadeColor(it.color, -68);
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (it.type === 'chimney') {
      var cg = ctx.createLinearGradient(x + c * 0.22, 0, x + c * 0.78, 0);
      cg.addColorStop(0, shadeColor(it.color, 18));
      cg.addColorStop(0.45, it.color);
      cg.addColorStop(1, shadeColor(it.color, -28));
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#5c3320';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + c * 0.22, y - c * 0.16, c * 0.56, c * 1.12, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shadeColor(it.color, 26);
      ctx.beginPath(); ctx.roundRect(x + c * 0.14, y - c * 0.28, c * 0.72, c * 0.22, 4); ctx.fill(); ctx.stroke();
      if (!isGhost) {
        ctx.fillStyle = 'rgba(255,252,240,0.68)';
        ctx.beginPath();
        ctx.arc(x + c * 0.48, y - c * 0.46, 5.5, 0, Math.PI * 2);
        ctx.arc(x + c * 0.62, y - c * 0.66, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (it.type.indexOf('door_') === 0) {
      var dg = ctx.createLinearGradient(x + c * 0.18, y, x + c * 0.82, y);
      dg.addColorStop(0, shadeColor(it.color, 20));
      dg.addColorStop(0.55, it.color);
      dg.addColorStop(1, shadeColor(it.color, -26));
      ctx.fillStyle = dg;
      ctx.strokeStyle = shadeColor(it.color, -72);
      ctx.lineWidth = 2.2;
      if (it.type === 'door_round') {
        ctx.beginPath(); ctx.arc(x + c * 0.5, y + c * 0.54, c * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe582'; ctx.beginPath(); ctx.arc(x + c * 0.62, y + c * 0.54, 3.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(x + c * 0.17, y + c - 1);
        ctx.lineTo(x + c * 0.17, y + c * 0.38);
        ctx.arc(x + c * 0.5, y + c * 0.38, c * 0.33, Math.PI, 0);
        ctx.lineTo(x + c * 0.83, y + c - 1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe582'; ctx.beginPath(); ctx.arc(x + c * 0.66, y + c * 0.64, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (it.type === 'window_round' || it.type === 'window_square') {
      var winCol = it.color || '#ffe89c';
      if (isNight && !isGhost) {
        var wg2 = ctx.createRadialGradient(x + c * 0.5, y + c * 0.5, 4, x + c * 0.5, y + c * 0.5, c * 0.68);
        wg2.addColorStop(0, 'rgba(255,232,140,0.58)');
        wg2.addColorStop(1, 'rgba(255,232,140,0)');
        ctx.fillStyle = wg2;
        ctx.beginPath(); ctx.arc(x + c * 0.5, y + c * 0.5, c * 0.68, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = winCol;
      ctx.strokeStyle = '#6b482e';
      ctx.lineWidth = 2.6;
      if (it.type === 'window_square') {
        ctx.beginPath(); ctx.roundRect(x + c * 0.18, y + c * 0.18, c * 0.64, c * 0.64, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + c * 0.18, y + c * 0.5); ctx.lineTo(x + c * 0.82, y + c * 0.5);
        ctx.moveTo(x + c * 0.5, y + c * 0.18); ctx.lineTo(x + c * 0.5, y + c * 0.82); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x + c * 0.5, y + c * 0.5, c * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + c * 0.18, y + c * 0.5); ctx.lineTo(x + c * 0.82, y + c * 0.5);
        ctx.moveTo(x + c * 0.5, y + c * 0.18); ctx.lineTo(x + c * 0.5, y + c * 0.82); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath(); ctx.ellipse(x + c * 0.38, y + c * 0.34, c * 0.08, c * 0.05, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (it.type.indexOf('roof_') === 0) {
      var rb = computeRoofBox(it, m);
      var dx = x - (m.gx + it.col * c);
      var dy = y - (m.gy + it.row * c);
      var rx = rb.rx + dx, ry = rb.ry + dy, rw = rb.rw, rh = rb.rh;
      if (it.type === 'roof_rainbow') {
        var rg = ctx.createLinearGradient(rx, 0, rx + rw, 0);
        rg.addColorStop(0, '#ff8599'); rg.addColorStop(0.22, '#ffbe66'); rg.addColorStop(0.44, '#fff078');
        rg.addColorStop(0.65, '#7be8b0'); rg.addColorStop(0.84, '#72ccf7'); rg.addColorStop(1, '#c39eff');
        ctx.fillStyle = rg;
      } else {
        var rf = ctx.createLinearGradient(rx, ry - rh, rx + rw * 0.8, ry);
        rf.addColorStop(0, shadeColor(it.color, 28));
        rf.addColorStop(0.55, it.color);
        rf.addColorStop(1, shadeColor(it.color, -32));
        ctx.fillStyle = rf;
      }
      ctx.strokeStyle = it.type === 'roof_rainbow' ? '#70497d' : shadeColor(it.color, -72);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.bezierCurveTo(rx + rw * 0.08, ry - rh * 1.18, rx + rw * 0.92, ry - rh * 1.18, rx + rw, ry);
      ctx.quadraticCurveTo(rx + rw * 0.5, ry + c * 0.08, rx, ry);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Upper-left glossy roof highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.44)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.14, ry - rh * 0.34);
      ctx.quadraticCurveTo(rx + rw * 0.36, ry - rh * 0.96, rx + rw * 0.68, ry - rh * 0.62);
      ctx.stroke();
      // Roof trim details (leaf vein, acorn dots, berry spots, rainbow sparkles)
      if (it.type === 'roof_acorn') {
        ctx.strokeStyle = 'rgba(72,42,18,0.42)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx + rw * 0.24, ry - rh * 0.28); ctx.quadraticCurveTo(rx + rw * 0.34, ry - rh * 0.05, rx + rw * 0.44, ry - rh * 0.30);
        ctx.moveTo(rx + rw * 0.46, ry - rh * 0.34); ctx.quadraticCurveTo(rx + rw * 0.56, ry - rh * 0.10, rx + rw * 0.66, ry - rh * 0.34);
        ctx.stroke();
      } else if (it.type === 'roof_berry') {
        ctx.fillStyle = '#fff8ee';
        ctx.beginPath();
        ctx.arc(rx + rw * 0.28, ry - rh * 0.34, 5.5, 0, Math.PI * 2);
        ctx.arc(rx + rw * 0.54, ry - rh * 0.62, 6.2, 0, Math.PI * 2);
        ctx.arc(rx + rw * 0.76, ry - rh * 0.30, 5.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.type === 'roof_rainbow') {
        ctx.fillStyle = '#fffef0';
        ctx.beginPath();
        ctx.arc(rx + rw * 0.30, ry - rh * 0.42, 3.2, 0, Math.PI * 2);
        ctx.arc(rx + rw * 0.54, ry - rh * 0.68, 3.6, 0, Math.PI * 2);
        ctx.arc(rx + rw * 0.74, ry - rh * 0.36, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawJoinedWalls(ctx, blocks, m) {
    var c = m.cell;
    var rMax = c * 0.28;
    // Pass 1: Unified soft ground shadow down-right (single smooth ellipse — no per-block bumps!)
    ctx.save();
    if (blocks.length > 0) {
      var minC = 99, maxC = -1, maxR = -1;
      for (var s = 0; s < blocks.length; s++) {
        if (blocks[s].col < minC) minC = blocks[s].col;
        if (blocks[s].col > maxC) maxC = blocks[s].col;
        if (blocks[s].row > maxR) maxR = blocks[s].row;
      }
      var shCx = m.gx + ((minC + maxC + 1) * 0.5) * c + 5;
      var shCy = m.gy + (maxR + 1) * c + 3;
      var shRx = ((maxC - minC + 1) * 0.52) * c + 8;
      ctx.fillStyle = 'rgba(18, 42, 28, 0.22)';
      ctx.beginPath(); ctx.ellipse(shCx, shCy, shRx, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Pass 2: Crisp continuous outer stroke silhouette (no grid seams inside!)
    var pad = 2.2;
    ctx.save();
    ctx.fillStyle = '#6b4d36';
    for (var o = 0; o < blocks.length; o++) {
      var ob = blocks[o];
      var ox = m.gx + ob.col * c, oy = m.gy + ob.row * c;
      var up = hasBlockAt(blocks, ob.col, ob.row - 1);
      var dn = hasBlockAt(blocks, ob.col, ob.row + 1);
      var lf = hasBlockAt(blocks, ob.col - 1, ob.row);
      var rt = hasBlockAt(blocks, ob.col + 1, ob.row);
      drawRoundedCell(
        ctx,
        ox - (lf ? 0.5 : pad),
        oy - (up ? 0.5 : pad),
        c + (lf ? 0.5 : pad) + (rt ? 0.5 : pad),
        c + (up ? 0.5 : pad) + (dn ? 0.5 : pad),
        (!up && !lf) ? rMax : 0,
        (!up && !rt) ? rMax : 0,
        (!dn && !rt) ? rMax : 0,
        (!dn && !lf) ? rMax : 0
      );
      ctx.fill();
    }
    ctx.restore();

    // Pass 3: Smooth rounded wall fills with soft consistent shading & sunlit upper-left bevel
    ctx.save();
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var x = m.gx + b.col * c, y = m.gy + b.row * c;
      var hasU = hasBlockAt(blocks, b.col, b.row - 1);
      var hasD = hasBlockAt(blocks, b.col, b.row + 1);
      var hasL = hasBlockAt(blocks, b.col - 1, b.row);
      var hasR = hasBlockAt(blocks, b.col + 1, b.row);
      var tl = (!hasU && !hasL) ? rMax - 1.5 : 0;
      var tr = (!hasU && !hasR) ? rMax - 1.5 : 0;
      var br = (!hasD && !hasR) ? rMax - 1.5 : 0;
      var bl = (!hasD && !hasL) ? rMax - 1.5 : 0;
      var wg = ctx.createLinearGradient(x, y, x + c, y + c);
      wg.addColorStop(0, shadeColor(b.color, hasL ? 4 : 16));
      wg.addColorStop(0.55, b.color);
      wg.addColorStop(1, shadeColor(b.color, hasR ? -8 : -20));
      drawRoundedCell(ctx, x - (hasL ? 0.5 : 0), y - (hasU ? 0.5 : 0), c + (hasL ? 0.5 : 0) + (hasR ? 0.5 : 0), c + (hasU ? 0.5 : 0) + (hasD ? 0.5 : 0), tl, tr, br, bl);
      ctx.fillStyle = wg;
      ctx.fill();
      if (!hasU) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x + tl * 0.5, y + 1.5, c - tl * 0.5 - tr * 0.5, 5);
      }
      if (!hasD) {
        ctx.fillStyle = 'rgba(42,26,12,0.12)';
        ctx.fillRect(x + bl * 0.5, y + c - 6, c - bl * 0.5 - br * 0.5, 5.5);
      }
    }
    ctx.restore();
  }

  function drawOutside() {
    var ctx = dom.outCtx; if (!ctx || !dom.outCanvas) return;
    var m = getLogicalOut(), c = m.cell;
    ctx.clearRect(0, 0, m.w, m.h);

    // Lush soft rounded ground mound matching sky theme
    var gCol = skyTheme === 'night' ? 'rgba(22, 54, 52, 0.78)'
      : (skyTheme === 'sunset' ? 'rgba(116, 138, 72, 0.72)'
      : (skyTheme === 'dawn' ? 'rgba(104, 158, 92, 0.68)' : 'rgba(92, 168, 86, 0.68)'));
    ctx.fillStyle = gCol;
    ctx.beginPath(); ctx.ellipse(m.w * 0.5, m.gy + c * 5.02, m.w * 0.44, 24, 0, 0, Math.PI * 2); ctx.fill();

    // Subtle snap grid dots + highlighted landing target while dragging!
    if (dragIdx >= 0 && dragMoved) {
      for (var r = 0; r < OUT_GRID_ROWS; r++) {
        for (var cl = 0; cl < OUT_GRID_COLS; cl++) {
          var isTarget = (cl === hoverCol && r === hoverRow);
          ctx.fillStyle = isTarget ? 'rgba(255,244,176,0.95)' : 'rgba(255,255,255,0.48)';
          ctx.beginPath();
          ctx.arc(m.gx + (cl + 0.5) * c, m.gy + (r + 0.5) * c, isTarget ? 5 : 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(255,248,196,0.92)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(m.gx + hoverCol * c + 2, m.gy + hoverRow * c + 2, c - 4, c - 4, 8); ctx.stroke();
      ctx.restore();
    }

    // Separate static vs actively dragged piece so the dragged piece floats right under the finger with zero delay!
    var staticBlocks = [];
    for (var b = 0; b < outItems.length; b++) {
      if (b === dragIdx && dragMoved) continue;
      if (outItems[b].type === 'block') staticBlocks.push(outItems[b]);
    }

    // Layer 1: Joined rounded cottage walls
    drawJoinedWalls(ctx, staticBlocks, m);

    // Layer 2+: chimney -> roof -> doors & windows (SO ROOF NEVER HIDES WINDOWS OR DOORS!)
    var order = ['chimney', 'roof', 'door', 'window'];
    for (var o = 0; o < order.length; o++) {
      for (var i = 0; i < outItems.length; i++) {
        if (i === dragIdx && dragMoved) continue;
        var it = outItems[i];
        var cat = it.type.indexOf('roof_') === 0 ? 'roof' : (it.type.indexOf('door_') === 0 ? 'door' : (it.type.indexOf('window_') === 0 ? 'window' : it.type));
        if (cat !== order[o]) continue;
        drawSinglePiece(ctx, it, m.gx + it.col * c, m.gy + it.row * c, m, false, false);
      }
    }

    // Snapped ghost preview + floating live finger piece while dragging!
    if (dragIdx >= 0 && dragMoved && outItems[dragIdx]) {
      var dit = outItems[dragIdx];
      drawSinglePiece(ctx, dit, m.gx + hoverCol * c, m.gy + hoverRow * c, m, true, false);
      drawSinglePiece(ctx, dit, dragCurX - dragGrabOx, dragCurY - dragGrabOy, m, false, true);
    }

    if (outItems.length === 0) {
      ctx.save();
      ctx.fillStyle = isNight ? 'rgba(255,248,220,0.68)' : 'rgba(38,68,52,0.62)';
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap Block on the right to start building', m.w * 0.5, m.h * 0.52);
      ctx.restore();
    }
  }

  /* ---------- 3D Cozy Cutaway Room Decorator Canvas ---------- */
  function drawInside() {
    var ctx = dom.inCtx; if (!ctx || !dom.inCanvas) return;
    var w = dom.inLogicalW || 380, h = dom.inLogicalH || 242;
    ctx.clearRect(0, 0, w, h);

    var wallH = h * 0.56;
    var wg = ctx.createLinearGradient(0, 0, 0, wallH);
    wg.addColorStop(0, shadeColor(roomWall, 14));
    wg.addColorStop(1, shadeColor(roomWall, -24));
    ctx.fillStyle = wg; ctx.fillRect(0, 0, w, wallH);

    // Cozy window reflecting Time setting (Auto / Dawn / Day / Sunset / Night!)
    var winSky = skyTheme === 'night' ? '#243c6a'
      : (skyTheme === 'dawn' ? '#f5b8a4'
      : (skyTheme === 'sunset' ? '#f09464' : '#8ed6f4'));
    var winOrb = skyTheme === 'night' ? '#fff4c8' : (skyTheme === 'sunset' ? '#ffe08a' : '#ffeb82');
    ctx.save();
    ctx.fillStyle = winSky;
    ctx.strokeStyle = '#8b613c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(w * 0.36, wallH * 0.16, w * 0.28, wallH * 0.50, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = winOrb;
    ctx.beginPath(); ctx.arc(w * 0.45, wallH * (skyTheme === 'sunset' || skyTheme === 'dawn' ? 0.50 : 0.32), 10, 0, Math.PI * 2); ctx.fill();
    if (skyTheme === 'night') {
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath(); ctx.arc(w * 0.56, wallH * 0.28, 2, 0, Math.PI * 2); ctx.arc(w * 0.58, wallH * 0.44, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(w * 0.5, wallH * 0.16); ctx.lineTo(w * 0.5, wallH * 0.66); ctx.stroke();
    ctx.restore();

    // Baseboard trim
    ctx.fillStyle = '#a87d56'; ctx.fillRect(0, wallH - 8, w, 10);

    // Warm 3D wood floor with perspective plank lines
    var fg = ctx.createLinearGradient(0, wallH, 0, h);
    fg.addColorStop(0, shadeColor(roomFloor, 10));
    fg.addColorStop(1, shadeColor(roomFloor, -34));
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
        if (i === dragIdx && dragMoved) {
          ctx.scale(1.06, 1.06);
          ctx.shadowColor = 'rgba(20,12,6,0.28)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6;
        }
        if (it.type === 'rug') {
          ctx.fillStyle = it.color; ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, 0, 42, 13, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (it.type === 'bed') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(4, 21, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8b5c3a'; ctx.beginPath(); ctx.roundRect(-42, -16, 84, 34, 8); ctx.fill();
          ctx.fillStyle = '#fff9ee'; ctx.beginPath(); ctx.roundRect(-36, -12, 24, 16, 6); ctx.fill();
          ctx.fillStyle = it.color; ctx.beginPath(); ctx.roundRect(-14, -10, 52, 24, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.beginPath(); ctx.roundRect(-12, -8, 46, 8, 4); ctx.fill();
        } else if (it.type === 'chair') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(3, 21, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = it.color; ctx.strokeStyle = '#6d452d'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-16, -24, 32, 26, 8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect(-20, -2, 40, 14, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#6d452d'; ctx.fillRect(-14, 12, 5, 10); ctx.fillRect(9, 12, 5, 10);
        } else if (it.type === 'table') {
          ctx.fillStyle = 'rgba(25,14,8,0.22)'; ctx.beginPath(); ctx.ellipse(4, 21, 32, 9, 0, 0, Math.PI * 2); ctx.fill();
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
          ctx.fillStyle = 'rgba(25,14,8,0.20)'; ctx.beginPath(); ctx.ellipse(3, 19, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cb7755'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(9, 18); ctx.lineTo(-9, 18); ctx.closePath(); ctx.fill();
          ctx.fillStyle = it.color;
          ctx.beginPath(); ctx.ellipse(-10, -10, 12, 6, -0.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(10, -10, 12, 6, 0.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(0, -18, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    // Friendly walking visitor using the furniture
    var vx = visitorState.x * w, vy = visitorState.y * h + Math.sin(animTime * 4) * (visitorState.action === 'rug' ? 6 : 2);
    ctx.save();
    ctx.translate(vx, vy);
    ctx.fillStyle = 'rgba(20,12,8,0.22)'; ctx.beginPath(); ctx.ellipse(3, 16, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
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
    if (!isActive || homeMode !== 'inside' || !dom.inCanvas) { roomAnimId = null; return; }
    if (document.hidden) { roomAnimId = null; return; }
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

  /* ---------- Exact Hit Testing matching Draw Order (topmost visible piece wins!) ---------- */
  function hitOutsideItem(px, py) {
    var m = getLogicalOut(), c = m.cell;
    var hitOrder = ['window', 'door', 'roof', 'chimney', 'block'];
    for (var o = 0; o < hitOrder.length; o++) {
      for (var i = outItems.length - 1; i >= 0; i--) {
        var it = outItems[i];
        var cat = it.type.indexOf('roof_') === 0 ? 'roof' : (it.type.indexOf('door_') === 0 ? 'door' : (it.type.indexOf('window_') === 0 ? 'window' : it.type));
        if (cat !== hitOrder[o]) continue;
        if (cat === 'roof') {
          var rb = computeRoofBox(it, m);
          if (px >= rb.rx && px <= rb.rx + rb.rw && py >= rb.ry - rb.rh && py <= rb.ry + 6) return i;
        } else {
          var x = m.gx + it.col * c, y = m.gy + it.row * c;
          if (px >= x && px <= x + c && py >= y - (it.type === 'chimney' ? c * 0.28 : 0) && py <= y + c) return i;
        }
      }
    }
    return -1;
  }

  function bindCanvasEvents() {
    if (!dom.outCanvas || dom.outCanvas.dataset.hBound) return;
    dom.outCanvas.dataset.hBound = '1';

    // Outside canvas pointer handling (single pointer capture, zero-delay finger tracking!)
    dom.outCanvas.addEventListener('pointerdown', function (e) {
      if (activePtrId !== null || savingRedirect) return;
      activePtrId = e.pointerId;
      try { dom.outCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      var r = dom.outCanvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      paintStrokePushed = false;
      var idx = hitOutsideItem(px, py);
      if (stateRef && !(stateRef.hintsSeen && stateRef.hintsSeen.homeOut)) {
        global.GlowState.markHintSeen(stateRef, 'homeOut'); syncUI();
      }
      if (activeTool === 'erase' && idx >= 0) {
        pushUndo(); outItems.splice(idx, 1); outDirty = true; outCleared = outItems.length === 0;
        global.GlowAudio.playSkyErase(); syncUI(); drawOutside(); return;
      }
      if (activeTool === 'paint' && idx >= 0) {
        if (outItems[idx].color !== selectedColor) {
          pushUndo(); paintStrokePushed = true;
          outItems[idx].color = selectedColor; outDirty = true;
          global.GlowAudio.playBrushStroke(); syncUI(); drawOutside();
        }
        return;
      }
      if (activeTool === 'move' && idx >= 0) {
        var m = getLogicalOut();
        dragIdx = idx; dragMoved = false;
        dragStartX = px; dragStartY = py;
        dragCurX = px; dragCurY = py;
        dragGrabOx = px - (m.gx + outItems[idx].col * m.cell);
        dragGrabOy = py - (m.gy + outItems[idx].row * m.cell);
        hoverCol = outItems[idx].col;
        hoverRow = outItems[idx].row;
        drawOutside();
      }
    });
    dom.outCanvas.addEventListener('pointermove', function (e) {
      if (activePtrId !== e.pointerId) return;
      var r = dom.outCanvas.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      if (activeTool === 'paint') {
        var hit = hitOutsideItem(px, py);
        if (hit >= 0 && outItems[hit].color !== selectedColor) {
          if (!paintStrokePushed) { pushUndo(); paintStrokePushed = true; }
          outItems[hit].color = selectedColor; outDirty = true;
          global.GlowAudio.playBrushStroke(); syncUI(); drawOutside();
        }
        return;
      }
      if (dragIdx >= 0) {
        dragCurX = px; dragCurY = py;
        if (!dragMoved && Math.hypot(px - dragStartX, py - dragStartY) > 5) {
          dragMoved = true;
        }
        var m = getLogicalOut();
        var centerPx = px - dragGrabOx + m.cell * 0.5;
        var centerPy = py - dragGrabOy + m.cell * 0.5;
        hoverCol = Math.max(0, Math.min(OUT_GRID_COLS - 1, Math.floor((centerPx - m.gx) / m.cell)));
        hoverRow = Math.max(0, Math.min(OUT_GRID_ROWS - 1, Math.floor((centerPy - m.gy) / m.cell)));
        drawOutside();
      }
    });
    function endOut(e) {
      if (e && activePtrId !== null && e.pointerId !== activePtrId) return;
      activePtrId = null;
      paintStrokePushed = false;
      if (dragIdx >= 0) {
        var moved = dragMoved;
        var it = outItems[dragIdx];
        if (moved && it && (it.col !== hoverCol || it.row !== hoverRow)) {
          pushUndo();
          it.col = hoverCol;
          it.row = hoverRow;
          outDirty = true;
          global.GlowAudio.playWoodTap(0.54);
        }
        dragIdx = -1;
        dragMoved = false;
        syncUI();
        drawOutside();
      }
    }
    dom.outCanvas.addEventListener('pointerup', endOut);
    dom.outCanvas.addEventListener('pointercancel', endOut);

    // Inside canvas pointer handling
    dom.inCanvas.addEventListener('pointerdown', function (e) {
      if (activePtrId !== null || savingRedirect) return;
      activePtrId = e.pointerId;
      try { dom.inCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      var r = dom.inCanvas.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      if (stateRef && !(stateRef.hintsSeen && stateRef.hintsSeen.homeIn)) {
        global.GlowState.markHintSeen(stateRef, 'homeIn'); syncUI();
      }
      var idx = -1;
      for (var i = roomItems.length - 1; i >= 0; i--) {
        if (Math.hypot(nx - roomItems[i].x, ny - roomItems[i].y) < 0.13) { idx = i; break; }
      }
      if (activeTool === 'erase' && idx >= 0) {
        pushUndo(); roomItems.splice(idx, 1); roomDirty = true;
        global.GlowAudio.playSkyErase(); syncUI(); drawInside(); return;
      }
      if (activeTool === 'paint') {
        pushUndo();
        if (paintTarget === 'wall') roomWall = selectedColor;
        else if (paintTarget === 'floor') roomFloor = selectedColor;
        else if (idx >= 0) roomItems[idx].color = selectedColor;
        else if (ny < 0.56) roomWall = selectedColor;
        else roomFloor = selectedColor;
        roomDirty = true;
        global.GlowAudio.playBrushStroke(); syncUI(); drawInside(); return;
      }
      if (idx >= 0) {
        dragIdx = idx; dragMoved = false; dragStartX = nx; dragStartY = ny;
        dragGrabOx = nx - roomItems[idx].x; dragGrabOy = ny - roomItems[idx].y;
      }
    });
    dom.inCanvas.addEventListener('pointermove', function (e) {
      if (activePtrId !== e.pointerId || dragIdx < 0) return;
      var r = dom.inCanvas.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      if (!dragMoved && Math.hypot(nx - dragStartX, ny - dragStartY) > 0.025) {
        pushUndo(); dragMoved = true; roomDirty = true;
      }
      if (dragMoved) {
        roomItems[dragIdx].x = Math.max(0.10, Math.min(0.90, nx - dragGrabOx));
        roomItems[dragIdx].y = Math.max(0.36, Math.min(0.88, ny - dragGrabOy));
        drawInside();
      }
    });
    function endIn(e) {
      if (e && activePtrId !== null && e.pointerId !== activePtrId) return;
      activePtrId = null;
      if (dragIdx >= 0) {
        var it = roomItems[dragIdx];
        if (!dragMoved && it) {
          itemFx[dragIdx] = itemFx[dragIdx] || {};
          itemFx[dragIdx].bounce = 1.0;
          if (it.type === 'lamp') itemFx[dragIdx].lampOn = itemFx[dragIdx].lampOn === false;
          visitorState.tx = it.x; visitorState.ty = Math.min(0.84, it.y + 0.02);
          visitorState.action = it.type; visitorState.actionT = 3.0;
          global.GlowAudio.playRoomTap(it.type);
        } else if (dragMoved) {
          roomDirty = true;
          global.GlowAudio.playWoodTap(0.52);
        }
        dragIdx = -1;
        dragMoved = false;
        syncUI();
      }
    }
    dom.inCanvas.addEventListener('pointerup', endIn);
    dom.inCanvas.addEventListener('pointercancel', endIn);

    window.addEventListener('resize', function () {
      if (!isActive) return;
      if (dom.outCanvas && !dom.outsideView.classList.contains('hidden')) { resizeCanvases(); drawOutside(); }
      if (dom.inCanvas && !dom.insideView.classList.contains('hidden')) { resizeCanvases(); drawInside(); }
    });

    // Auto-save when app is minimised, closed, or backgrounded!
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && isActive) {
        autoSaveCurrent(false);
        if (roomAnimId) { cancelAnimationFrame(roomAnimId); roomAnimId = null; }
      } else if (!document.hidden && isActive && homeMode === 'inside' && !roomAnimId) {
        lastTs = 0; roomAnimId = requestAnimationFrame(roomLoop);
      }
    });
    window.addEventListener('pagehide', function () { if (isActive) autoSaveCurrent(false); });
    window.addEventListener('beforeunload', function () { if (isActive) autoSaveCurrent(false); });

    // Controls
    dom.btnModeOut.addEventListener('click', function () {
      if (homeMode === 'outside') return;
      autoSaveCurrent(false);
      homeMode = 'outside'; activeTool = 'move'; global.GlowAudio.playSoftPop();
      if (roomAnimId) { cancelAnimationFrame(roomAnimId); roomAnimId = null; }
      syncUI(); resizeCanvases(); drawOutside();
    });
    dom.btnModeIn.addEventListener('click', function () {
      if (homeMode === 'inside') return;
      autoSaveCurrent(false);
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
      if (homeMode === 'outside' && outUndo.length > 0) {
        var prev = outUndo.pop();
        outItems = prev.items;
        outCleared = prev.cleared;
        outDirty = true;
        global.GlowAudio.playSoftPop(); syncUI(); drawOutside();
      } else if (homeMode === 'inside' && roomUndo.length > 0) {
        var s = roomUndo.pop();
        roomWall = s.wall; roomFloor = s.floor; roomItems = s.items;
        roomDirty = true;
        global.GlowAudio.playSoftPop(); syncUI(); drawInside();
      }
    });
    dom.btnClear.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.clearModal.classList.remove('hidden'); });
    dom.btnCancelClear.addEventListener('click', function () { global.GlowAudio.playSoftPop(); dom.clearModal.classList.add('hidden'); });
    dom.btnConfirmClear.addEventListener('click', function () {
      pushUndo();
      if (homeMode === 'outside') {
        outItems = []; outCleared = true; outDirty = true; drawOutside();
      } else {
        roomItems = []; roomDirty = true; drawInside();
      }
      autoSaveCurrent(false);
      dom.clearModal.classList.add('hidden');
      global.GlowAudio.playSkyErase(); syncUI();
    });
    dom.btnSave.addEventListener('click', saveCurrent);
  }

  function saveCurrent() {
    if (!stateRef || savingRedirect) return;
    if (homeMode === 'outside') {
      if (outItems.length === 0) { showHomeToast('Add a piece first!'); return; }
      var isFirst = !(stateRef.homes && stateRef.homes[currentVisitor]);
      var roofItem = outItems.find(function (x) { return x.type.indexOf('roof_') === 0; });
      var roofIdx = roofItem ? ({ roof_acorn: 0, roof_leaf: 1, roof_berry: 2, roof_rainbow: 3 }[roofItem.type] || 0) : 0;
      var prevHome = stateRef.homes[currentVisitor] || { roof: roofIdx, walls: 0, door: 0, deco: 0 };
      global.GlowState.setHome(stateRef, currentVisitor, {
        roof: roofIdx, walls: prevHome.walls, door: prevHome.door, deco: prevHome.deco
      });
      global.GlowState.setHomeCustom(stateRef, currentVisitor, {
        items: outItems.map(function (it) { return { type: it.type, col: it.col, row: it.row, color: it.color }; })
      });
      outCleared = false;
      outDirty = false;
      global.GlowAudio.playHouseTune();
      renderPicker();
      syncUI();
      showHomeToast(isFirst ? (prettyVisitor(currentVisitor) + ' moved in! +2 ✦') : 'Home saved!');
      if (callbacks && callbacks.onDone) {
        savingRedirect = true;
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          saveTimer = null;
          savingRedirect = false;
          if (isActive && callbacks && callbacks.onDone) callbacks.onDone(currentVisitor, !isFirst);
        }, 780);
      }
    } else {
      global.GlowState.setHomeRoom(stateRef, currentVisitor, {
        wallColor: roomWall, floorColor: roomFloor,
        items: roomItems.map(function (it) { return { type: it.type, x: it.x, y: it.y, color: it.color }; })
      });
      roomDirty = false;
      global.GlowAudio.playHouseTune();
      showHomeToast('Room saved!');
    }
  }

  function start(state, nightOrTheme, cb) {
    stateRef = state;
    skyTheme = (typeof nightOrTheme === 'string') ? nightOrTheme : (nightOrTheme ? 'night' : 'day');
    isNight = skyTheme === 'night';
    callbacks = cb || null;
    isActive = true;
    savingRedirect = false;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (!dom.btnModeOut) { grabDom(); bindCanvasEvents(); }
    global.GlowArt.renderHomesBackdrop(dom.backdrop, skyTheme);
    var next = global.GlowState.getNextVisitor(state);
    homeMode = 'outside'; activeTool = 'move';
    loadVisitor(next || 'snail');
    setTimeout(function () { if (isActive) { resizeCanvases(); drawOutside(); } }, 20);
  }

  function stop() {
    autoSaveCurrent(false);
    isActive = false;
    savingRedirect = false;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (roomAnimId) { cancelAnimationFrame(roomAnimId); roomAnimId = null; }
    if (dom.clearModal) dom.clearModal.classList.add('hidden');
  }

  function setNight(nightOrTheme) {
    skyTheme = (typeof nightOrTheme === 'string') ? nightOrTheme : (nightOrTheme ? 'night' : 'day');
    isNight = skyTheme === 'night';
    if (dom.backdrop) global.GlowArt.renderHomesBackdrop(dom.backdrop, skyTheme);
    if (homeMode === 'outside') drawOutside();
    else drawInside();
  }

  global.GlowHomes = { start: start, stop: stop, setNight: setNight, autoSave: autoSaveCurrent, closeModal: function () {
    if (dom.clearModal && !dom.clearModal.classList.contains('hidden')) {
      dom.clearModal.classList.add('hidden');
      return true;
    }
    return false;
  }};
})(window);
