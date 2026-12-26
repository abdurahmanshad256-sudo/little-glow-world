/* My Fish Paint Studio — paint colours & spots on up to 6 pond fish with your finger! */
(function (global) {
  'use strict';

  var PALETTE = [
    ['#ff9860', '#c75a26'], // Coral koi
    ['#f56f82', '#b33852'], // Berry rose
    ['#ffd859', '#c48612'], // Sunny gold
    ['#68d4a0', '#2b8662'], // Mint jade
    ['#6dc4f7', '#2672b0'], // Sky sapphire
    ['#b98ff5', '#673da8'], // Lavender plum
    ['#fff6e6', '#c8b89d'], // Pearl ivory
    ['#546278', '#2a3342']  // Ink slate
  ];

  var modal = null, preview = null, pctx = null;
  var slotsEl = null, colorsEl = null, btnBody = null, btnSpot = null;
  var btnSave = null, btnDelete = null, btnClearSpots = null, btnClose = null;
  var stagePill = null;

  var stateRef = null;
  var onChanged = null;
  var activeId = null;
  var brushMode = 'spot'; // 'body' | 'spot'
  var selectedIdx = 0;
  var draft = null;
  var painting = false;
  var lastSpotX = -9, lastSpotY = -9;

  function grabDom() {
    modal = document.getElementById('modal-fish-studio');
    preview = document.getElementById('fish-paint-canvas');
    if (preview) pctx = preview.getContext('2d');
    slotsEl = document.getElementById('fish-studio-slots');
    colorsEl = document.getElementById('fish-studio-colors');
    btnBody = document.getElementById('btn-fish-body');
    btnSpot = document.getElementById('btn-fish-spot');
    btnSave = document.getElementById('btn-fish-save');
    btnDelete = document.getElementById('btn-fish-delete');
    btnClearSpots = document.getElementById('btn-fish-clear-spots');
    btnClose = document.getElementById('btn-fish-close');
    stagePill = document.getElementById('fish-stage-pill');
  }

  function newDraft() {
    var col = PALETTE[Math.floor(Math.random() * 5)];
    return {
      id: 'f' + Date.now().toString(36) + Math.floor(Math.random() * 999),
      body: col[0],
      shade: col[1],
      spots: [{ x: 0.12, y: -0.06, r: 0.14, c: '#fff6e6' }],
      feeds: 0,
      stage: 1
    };
  }

  function cloneFish(f) {
    return {
      id: f.id,
      body: f.body,
      shade: f.shade,
      spots: (f.spots || []).map(function (s) { return { x: s.x, y: s.y, r: s.r, c: s.c }; }),
      feeds: f.feeds || 0,
      stage: f.stage || 1
    };
  }

  function renderPreview() {
    if (!pctx || !preview || !draft) return;
    var w = preview.width, h = preview.height;
    pctx.clearRect(0, 0, w, h);

    // Glossy sunlit pond water panel
    var wg = pctx.createRadialGradient(w * 0.42, h * 0.35, 16, w * 0.5, h * 0.5, w * 0.65);
    wg.addColorStop(0, '#a8eef5'); wg.addColorStop(0.55, '#4eb4cf'); wg.addColorStop(1, '#266d8c');
    pctx.fillStyle = wg; pctx.fillRect(0, 0, w, h);

    var cx = w * 0.52, cy = h * 0.5, s = 68;
    pctx.save();
    pctx.translate(cx, cy);
    // Drop shadow
    pctx.fillStyle = 'rgba(10, 38, 52, 0.25)';
    pctx.beginPath(); pctx.ellipse(2, 14, s * 1.05, s * 0.48, 0, 0, Math.PI * 2); pctx.fill();
    // Tail & side fins
    pctx.fillStyle = 'rgba(255, 250, 236, 0.86)';
    pctx.beginPath(); pctx.moveTo(-s * 0.86, 0); pctx.quadraticCurveTo(-s * 1.5, -s * 0.62, -s * 1.82, -s * 0.44); pctx.quadraticCurveTo(-s * 1.32, 0, -s * 1.82, s * 0.44); pctx.quadraticCurveTo(-s * 1.5, s * 0.62, -s * 0.86, 0); pctx.fill();
    pctx.beginPath(); pctx.ellipse(s * 0.14, -s * 0.52, s * 0.38, s * 0.18, -0.5, 0, Math.PI * 2); pctx.fill();
    pctx.beginPath(); pctx.ellipse(s * 0.14, s * 0.52, s * 0.38, s * 0.18, 0.5, 0, Math.PI * 2); pctx.fill();
    // Smooth shaded 3D body
    var fg = pctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
    fg.addColorStop(0, draft.body); fg.addColorStop(1, draft.shade);
    pctx.fillStyle = fg;
    pctx.beginPath(); pctx.ellipse(0, 0, s * 1.06, s * 0.5, 0, 0, Math.PI * 2); pctx.fill();
    // Painted spots clipped inside fish body
    pctx.save();
    pctx.beginPath(); pctx.ellipse(0, 0, s * 1.02, s * 0.47, 0, 0, Math.PI * 2); pctx.clip();
    for (var i = 0; i < draft.spots.length; i++) {
      var sp = draft.spots[i];
      pctx.fillStyle = sp.c;
      pctx.beginPath(); pctx.arc(sp.x * s, sp.y * s, sp.r * s, 0, Math.PI * 2); pctx.fill();
    }
    pctx.restore();
    // Glossy highlight & eyes
    pctx.fillStyle = 'rgba(255,255,255,0.34)';
    pctx.beginPath(); pctx.ellipse(s * 0.1, -s * 0.22, s * 0.62, s * 0.14, -0.05, 0, Math.PI * 2); pctx.fill();
    pctx.fillStyle = '#2d201a';
    pctx.beginPath(); pctx.arc(s * 0.62, -s * 0.22, 4.5, 0, Math.PI * 2); pctx.arc(s * 0.62, s * 0.22, 4.5, 0, Math.PI * 2); pctx.fill();
    pctx.fillStyle = '#ffffff';
    pctx.beginPath(); pctx.arc(s * 0.64, -s * 0.24, 1.6, 0, Math.PI * 2); pctx.arc(s * 0.64, s * 0.20, 1.6, 0, Math.PI * 2); pctx.fill();
    pctx.restore();
  }

  function renderUI() {
    if (!slotsEl) return;
    var list = (stateRef && Array.isArray(stateRef.myFish)) ? stateRef.myFish : [];
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      html += '<button type="button" class="fish-slot-chip' + (f.id === activeId ? ' active' : '') + '" data-fid="' + f.id + '" style="background:' + f.body + '" aria-label="Edit fish ' + (i + 1) + '"><span>' + f.stage + '</span></button>';
    }
    if (list.length < global.GlowState.MAX_MY_FISH) {
      html += '<button type="button" class="fish-slot-chip add-chip' + (!isExisting() ? ' active' : '') + '" data-fid="__new" aria-label="Add new fish">+</button>';
    }
    slotsEl.innerHTML = html;
    var chips = slotsEl.querySelectorAll('.fish-slot-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener('click', function (e) {
        var fid = e.currentTarget.getAttribute('data-fid');
        global.GlowAudio.playSoftPop();
        if (fid === '__new') { draft = newDraft(); activeId = draft.id; }
        else {
          var found = list.find(function (x) { return x.id === fid; });
          if (found) { draft = cloneFish(found); activeId = found.id; }
        }
        renderUI(); renderPreview();
      });
    }

    if (colorsEl) {
      var ch = '';
      for (var c = 0; c < PALETTE.length; c++) {
        ch += '<button type="button" class="swatch-btn' + (c === selectedIdx ? ' active' : '') + '" data-ci="' + c + '" style="background:' + PALETTE[c][0] + '" aria-label="Fish colour ' + (c + 1) + '"></button>';
      }
      colorsEl.innerHTML = ch;
      var sws = colorsEl.querySelectorAll('.swatch-btn');
      for (var s = 0; s < sws.length; s++) {
        sws[s].addEventListener('click', function (ev) {
          selectedIdx = Number(ev.currentTarget.getAttribute('data-ci'));
          global.GlowAudio.playSoftPop();
          if (brushMode === 'body' && draft) {
            draft.body = PALETTE[selectedIdx][0];
            draft.shade = PALETTE[selectedIdx][1];
            renderPreview();
          }
          renderUI();
        });
      }
    }

    btnBody.classList.toggle('active', brushMode === 'body');
    btnSpot.classList.toggle('active', brushMode === 'spot');
    btnDelete.classList.toggle('hidden', !isExisting());
    if (stagePill) {
      var st = (draft && draft.stage) || 1;
      var label = st >= 3 ? 'Stage 3/3 · Big koi' : (st === 2 ? 'Stage 2/3 · Medium' : 'Stage 1/3 · Baby');
      stagePill.textContent = label;
    }
  }

  function isExisting() {
    if (!stateRef || !Array.isArray(stateRef.myFish)) return false;
    return stateRef.myFish.some(function (f) { return f.id === activeId; });
  }

  function applyPaint(clientX, clientY) {
    if (!preview || !draft) return;
    var rect = preview.getBoundingClientRect();
    var px = (clientX - rect.left) * (preview.width / rect.width);
    var py = (clientY - rect.top) * (preview.height / rect.height);
    var nx = (px - preview.width * 0.52) / 68;
    var ny = (py - preview.height * 0.5) / 68;
    if ((nx * nx) / 1.15 + (ny * ny) / 0.28 > 1.05) return; // outside fish body
    if (brushMode === 'body') {
      draft.body = PALETTE[selectedIdx][0];
      draft.shade = PALETTE[selectedIdx][1];
      global.GlowAudio.playBrushStroke();
      renderPreview();
    } else {
      if (Math.hypot(nx - lastSpotX, ny - lastSpotY) < 0.14) return;
      lastSpotX = nx; lastSpotY = ny;
      draft.spots.push({ x: nx, y: ny, r: 0.12 + (draft.spots.length % 3) * 0.02, c: PALETTE[selectedIdx][0] });
      if (draft.spots.length > 26) draft.spots.shift();
      global.GlowAudio.playWaterChime(0.65, false);
      renderPreview();
    }
  }

  function bindEvents() {
    if (!modal || modal.dataset.fsBound) return;
    modal.dataset.fsBound = '1';

    preview.addEventListener('pointerdown', function (e) { painting = true; lastSpotX = -9; lastSpotY = -9; applyPaint(e.clientX, e.clientY); });
    preview.addEventListener('pointermove', function (e) { if (painting) applyPaint(e.clientX, e.clientY); });
    function endP() { painting = false; }
    preview.addEventListener('pointerup', endP);
    preview.addEventListener('pointercancel', endP);

    btnBody.addEventListener('click', function () { brushMode = 'body'; global.GlowAudio.playSoftPop(); renderUI(); });
    btnSpot.addEventListener('click', function () { brushMode = 'spot'; global.GlowAudio.playSoftPop(); renderUI(); });
    btnClearSpots.addEventListener('click', function () { if (draft) { draft.spots = []; global.GlowAudio.playSoftPop(); renderPreview(); } });
    btnDelete.addEventListener('click', function () {
      if (!stateRef || !isExisting()) return;
      global.GlowState.deleteMyFish(stateRef, activeId);
      global.GlowAudio.playSkyErase();
      if (onChanged) onChanged('Fish removed');
      close();
    });
    btnSave.addEventListener('click', function () {
      if (!stateRef || !draft) return;
      var saved = global.GlowState.saveMyFish(stateRef, draft);
      if (saved) {
        global.GlowAudio.playCelebrate();
        if (onChanged) onChanged('Fish swimming in your pond!');
        close();
      }
    });
    btnClose.addEventListener('click', function () { global.GlowAudio.playSoftPop(); close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  }

  function open(state, cb) {
    stateRef = state; onChanged = cb || null;
    if (!modal) { grabDom(); bindEvents(); }
    var list = Array.isArray(stateRef.myFish) ? stateRef.myFish : [];
    if (list.length > 0 && list.length >= global.GlowState.MAX_MY_FISH) {
      draft = cloneFish(list[0]); activeId = list[0].id;
    } else {
      draft = newDraft(); activeId = draft.id;
    }
    brushMode = 'spot';
    renderUI();
    renderPreview();
    modal.classList.remove('hidden');
  }

  function close() { if (modal) modal.classList.add('hidden'); }

  global.GlowFishStudio = { open: open, close: close };
})(window);
