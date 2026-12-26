/* Main controller for Little Glow World — true fullscreen landscape, uniform non-stretched village, pinch zoom & surprises */
(function () {
  'use strict';

  var state = window.GlowState.load();
  var currentScreen = 'garden';
  var currentTheme = 'day'; // 'dawn' | 'day' | 'sunset' | 'night'
  var isNight = false;
  var hasRenderedGarden = false;
  var pendingShelfPan = false;
  var toastTimer = null;
  var navLocked = false;
  var holdTimer = null;
  var didHold = false;
  var pendingClearCat = null;

  var screenGarden = document.getElementById('screen-garden');
  var screenPond = document.getElementById('screen-pond');
  var screenHomes = document.getElementById('screen-homes');
  var screenPottery = document.getElementById('screen-pottery');
  var screenSky = document.getElementById('screen-sky');
  var screenCake = document.getElementById('screen-cake');

  var gardenScene = document.getElementById('garden-scene');
  var dragHint = document.getElementById('garden-drag-hint');
  var gardenToast = document.getElementById('garden-toast');

  var btnSettings = document.getElementById('btn-settings');
  var btnFestival = document.getElementById('btn-festival');
  var btnCenter = document.getElementById('btn-center');
  var btnBack = document.getElementById('btn-back');
  var btnMute = document.getElementById('btn-mute');
  var iconSoundOn = document.getElementById('icon-sound-on');
  var iconSoundOff = document.getElementById('icon-sound-off');

  var festivalGlow = document.getElementById('garden-festival-glow');
  var dropFxLayer = document.getElementById('garden-drop-fx');

  var modalTree = document.getElementById('modal-tree');
  var treeDropsPill = document.getElementById('tree-drops-pill');
  var treeProgressFill = document.getElementById('tree-progress-fill');
  var treeNextText = document.getElementById('tree-next-text');
  var treeRewardsRow = document.getElementById('tree-rewards-row');
  var btnCloseTree = document.getElementById('btn-close-tree');

  var modalReward = document.getElementById('modal-reward');
  var rewardTitleEl = document.getElementById('reward-title');
  var rewardDescEl = document.getElementById('reward-desc');
  var btnCloseReward = document.getElementById('btn-close-reward');

  var modalSettings = document.getElementById('modal-settings');
  var btnCloseSettings = document.getElementById('btn-close-settings');
  var setTabTime = document.getElementById('set-tab-time');
  var setTabSound = document.getElementById('set-tab-sound');
  var setTabClear = document.getElementById('set-tab-clear');
  var setPanelTime = document.getElementById('set-panel-time');
  var setPanelSound = document.getElementById('set-panel-sound');
  var setPanelClear = document.getElementById('set-panel-clear');
  var volNature = document.getElementById('vol-nature');
  var volSfx = document.getElementById('vol-sfx');
  var volMusic = document.getElementById('vol-music');
  var volNaturePct = document.getElementById('vol-nature-pct');
  var volSfxPct = document.getElementById('vol-sfx-pct');
  var volMusicPct = document.getElementById('vol-music-pct');
  var btnSettingsMute = document.getElementById('btn-settings-mute');
  var clearGrid = document.getElementById('clear-grid');
  var clearSafeNote = document.querySelector('.clear-safe-note');
  var confirmStep1 = document.getElementById('settings-confirm-step1');
  var confirmStep2 = document.getElementById('settings-confirm-step2');
  var clearStep1Text = document.getElementById('clear-step1-text');
  var btnClearCancel1 = document.getElementById('btn-clear-cancel1');
  var btnClearNext = document.getElementById('btn-clear-next');
  var btnClearCancel2 = document.getElementById('btn-clear-cancel2');
  var btnClearFinal = document.getElementById('btn-clear-final');
  var metaTheme = document.getElementById('meta-theme-color');

  // Uniform non-stretched 2D garden camera (~2 screens wide x 1.5 tall + pinch to zoom!)
  var worldWrap = null;
  var viewW = 844, viewH = 390;
  var baseScale = 1;
  var zoom = 1.0;
  var minZoom = 0.72, maxZoom = 1.85;
  var camX = 0, camY = 0; // world offset in CSS px at current scale
  var cameraInitialized = false;
  var hintDismissed = false;

  // Multi-pointer drag + pinch zoom tracking
  var pointers = new Map();
  var didMoveOrPinch = false;
  var dragStartX = 0, dragStartY = 0;
  var dragStartCamX = 0, dragStartCamY = 0;
  var lastPX = 0, lastPY = 0, lastPT = 0;
  var vx = 0, vy = 0;
  var glideRaf = null;
  var pinchStartDist = 0, pinchStartZoom = 1, pinchWorldX = 0, pinchWorldY = 0;

  function detectSkyTheme() {
    var mode = state.timeMode || 'auto';
    if (mode !== 'auto') return mode;
    var hour = new Date().getHours();
    if (hour >= 5 && hour < 8) return 'dawn';
    if (hour >= 8 && hour < 17) return 'day';
    if (hour >= 17 && hour < 20) return 'sunset';
    return 'night';
  }

  function updateThemeColor() {
    if (!metaTheme) return;
    var col = '#468a47';
    if (currentScreen === 'pond') col = isNight ? '#132a40' : (currentTheme === 'sunset' ? '#3d6b86' : '#266f8f');
    else if (currentScreen === 'pottery') col = isNight ? '#2b2a36' : (currentTheme === 'dawn' ? '#e8c7b8' : '#c8ad8d');
    else if (currentScreen === 'sky') col = isNight ? '#132242' : (currentTheme === 'sunset' ? '#6b7ab2' : '#4ca9e8');
    else if (currentScreen === 'cake') col = isNight ? '#2c3d62' : (currentTheme === 'sunset' ? '#f2c8b0' : '#fff0e6');
    else col = isNight ? '#20345c' : (currentTheme === 'dawn' ? '#78b4e4' : (currentTheme === 'sunset' ? '#5c74b0' : '#56b4e8'));
    metaTheme.setAttribute('content', col);
  }

  function applySkyTime() {
    var nextTheme = detectSkyTheme();
    var changed = nextTheme !== currentTheme;
    currentTheme = nextTheme;
    isNight = (currentTheme === 'night');
    document.body.classList.toggle('time-dawn', currentTheme === 'dawn');
    document.body.classList.toggle('time-day', currentTheme === 'day');
    document.body.classList.toggle('time-sunset', currentTheme === 'sunset');
    document.body.classList.toggle('time-night', isNight);
    updateThemeColor();
    window.GlowAudio.setNightMode(isNight);

    if (!hasRenderedGarden || changed) renderGarden();
    if (currentScreen === 'pond' && window.GlowPond) window.GlowPond.setNight(isNight);
    if (currentScreen === 'pond' && window.GlowDucklings) window.GlowDucklings.setNight(isNight);
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.setNight(currentTheme);
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.setNight(isNight);
    if (currentScreen === 'sky' && window.GlowSky) window.GlowSky.setNight(isNight);
    if (currentScreen === 'cake' && window.GlowCake) window.GlowCake.setNight(currentTheme);
  }

  function getScaledDims() {
    var s = baseScale * zoom;
    return { s: s, w: window.GlowArt.WORLD_W * s, h: window.GlowArt.WORLD_H * s };
  }

  function clampCamera() {
    var d = getScaledDims();
    var maxX = Math.max(0, d.w - viewW);
    var maxY = Math.max(0, d.h - viewH);
    camX = Math.max(0, Math.min(maxX, camX));
    camY = Math.max(0, Math.min(maxY, camY));
  }

  function applyCamera() {
    if (!worldWrap) return;
    var d = getScaledDims();
    // Uniform scale — NEVER stretches circles, houses, or trees!
    worldWrap.style.transform = 'translate3d(' + (-camX).toFixed(1) + 'px, ' + (-camY).toFixed(1) + 'px, 0) scale(' + d.s.toFixed(4) + ')';
  }

  function layoutGardenWorld() {
    if (!gardenScene) return;
    var rect = gardenScene.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);

    worldWrap = document.getElementById('garden-world-wrap');
    if (!worldWrap) return;
    worldWrap.style.width = window.GlowArt.WORLD_W + 'px';
    worldWrap.style.height = window.GlowArt.WORLD_H + 'px';

    // Exact uniform scale so 1.0x zoom is ~2 screens wide x ~1.5 screens tall (normal cozy village view!)
    var sx = (viewW * 2.0) / window.GlowArt.WORLD_W;
    var sy = (viewH * 1.55) / window.GlowArt.WORLD_H;
    baseScale = Math.max(sx, sy);
    minZoom = Math.max(viewW / (window.GlowArt.WORLD_W * baseScale), viewH / (window.GlowArt.WORLD_H * baseScale));

    if (!cameraInitialized) {
      cameraInitialized = true;
      zoom = 1.0;
      centerCameraImmediate();
    } else {
      zoom = Math.max(minZoom, Math.min(maxZoom, zoom));
      clampCamera();
    }
    applyCamera();
  }

  function centerCameraImmediate() {
    var d = getScaledDims();
    camX = (window.GlowArt.POND_POS.x * d.s) - viewW * 0.5;
    camY = (window.GlowArt.POND_POS.y * d.s) - viewH * 0.52;
    clampCamera();
  }

  function stopGlide() { if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = null; } }

  function startGlide() {
    stopGlide();
    function step() {
      if (Math.abs(vx) < 0.35 && Math.abs(vy) < 0.35) { vx = 0; vy = 0; glideRaf = null; return; }
      var d = getScaledDims();
      var maxX = Math.max(0, d.w - viewW);
      var maxY = Math.max(0, d.h - viewH);
      camX += vx; camY += vy;
      vx *= 0.91; vy *= 0.91;
      if (camX < 0) { camX = 0; vx = 0; } else if (camX > maxX) { camX = maxX; vx = 0; }
      if (camY < 0) { camY = 0; vy = 0; } else if (camY > maxY) { camY = maxY; vy = 0; }
      applyCamera();
      glideRaf = requestAnimationFrame(step);
    }
    glideRaf = requestAnimationFrame(step);
  }

  function animateCamToWorld(wx, wy, targetZoom) {
    stopGlide();
    var startX = camX, startY = camY, startZ = zoom;
    var goalZ = typeof targetZoom === 'number' ? Math.max(minZoom, Math.min(maxZoom, targetZoom)) : zoom;
    var gs = baseScale * goalZ;
    var maxX = Math.max(0, window.GlowArt.WORLD_W * gs - viewW);
    var maxY = Math.max(0, window.GlowArt.WORLD_H * gs - viewH);
    var goalX = Math.max(0, Math.min(maxX, wx * gs - viewW * 0.5));
    var goalY = Math.max(0, Math.min(maxY, wy * gs - viewH * 0.52));
    var t0 = performance.now(), dur = 480;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      zoom = startZ + (goalZ - startZ) * e;
      camX = startX + (goalX - startX) * e;
      camY = startY + (goalY - startY) * e;
      applyCamera();
      if (k < 1) glideRaf = requestAnimationFrame(step);
      else glideRaf = null;
    }
    glideRaf = requestAnimationFrame(step);
  }

  function bindGardenWorldEvents() {
    var hpPond = document.getElementById('hotspot-pond');
    var hpHomes = document.getElementById('hotspot-homes');
    var hpPottery = document.getElementById('hotspot-pottery');
    var hpSky = document.getElementById('hotspot-sky');
    var hpCake = document.getElementById('hotspot-cake');
    var hpTree = document.getElementById('hotspot-tree');

    if (hpPond) hpPond.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } window.GlowAudio.playWaterChime(0.45, true); showScreen('pond', true); });
    if (hpHomes) hpHomes.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } window.GlowAudio.playWoodTap(0.5); showScreen('homes', true); });
    if (hpPottery) hpPottery.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } window.GlowAudio.playWoodTap(0.65); showScreen('pottery', true); });
    if (hpSky) hpSky.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } window.GlowAudio.playSkyWind(); showScreen('sky', true); });
    if (hpCake) hpCake.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } window.GlowAudio.playToppingPop(); showScreen('cake', true); });
    if (hpTree) hpTree.addEventListener('click', function (e) { if (didMoveOrPinch || didHold) { e.preventDefault(); return; } openTreeModal(); });

    var interactive = gardenScene.querySelectorAll('[data-tap]');
    for (var i = 0; i < interactive.length; i++) {
      interactive[i].addEventListener('click', onGardenObjectTap);
    }
  }

  function spawnGardenFx(kind, wx, wy) {
    var fxLayer = document.getElementById('garden-fx');
    if (!fxLayer) return;
    if (kind === 'tree') {
      var cols = ['#ffd9e6', '#fff2b3', '#b8f0a8', '#ffe3d1'];
      for (var p = 0; p < 8; p++) {
        var el = document.createElement('span'); el.className = 'fx-petal';
        el.style.left = (wx + (Math.random() - 0.5) * 34) + 'px'; el.style.top = (wy + (Math.random() - 0.5) * 18) + 'px';
        el.style.background = cols[p % cols.length];
        el.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 58) + 'px');
        el.style.setProperty('--dy', Math.round(48 + Math.random() * 44) + 'px');
        fxLayer.appendChild(el); setTimeout(removeNode, 1600, el);
      }
      return;
    }
    if (kind === 'well') {
      for (var d = 0; d < 5; d++) {
        var dr = document.createElement('span'); dr.className = 'fx-drop';
        dr.style.left = wx + 'px'; dr.style.top = wy + 'px';
        dr.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 38) + 'px');
        dr.style.setProperty('--dy', Math.round(-18 - Math.random() * 24) + 'px');
        fxLayer.appendChild(dr); setTimeout(removeNode, 820, dr);
      }
      return;
    }
    if (kind === 'visitor' || kind === 'home' || kind === 'cat') {
      for (var h = 0; h < 3; h++) {
        var ht = document.createElement('span'); ht.className = 'fx-heart'; ht.textContent = '♥';
        ht.style.left = (wx + (h - 1) * 15) + 'px'; ht.style.top = (wy - 10) + 'px';
        ht.style.setProperty('--dx', ((h - 1) * 12) + 'px');
        fxLayer.appendChild(ht); setTimeout(removeNode, 1200, ht);
      }
      return;
    }
    var spCols = kind === 'lantern' ? ['#fff6b8', '#ffd466'] : ['#fff8d6', '#ffb8d4', '#d8f7d0'];
    for (var s = 0; s < 6; s++) {
      var sp = document.createElement('span'); sp.className = 'fx-sparkle';
      var ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.4, dist = 22 + Math.random() * 18;
      sp.style.left = wx + 'px'; sp.style.top = wy + 'px';
      sp.style.color = spCols[s % spCols.length]; sp.style.background = spCols[s % spCols.length];
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 10) + 'px');
      fxLayer.appendChild(sp); setTimeout(removeNode, 900, sp);
    }
  }

  function removeNode(n) { if (n && n.parentNode) n.parentNode.removeChild(n); }
  function replayClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  }

  function onGardenObjectTap(e) {
    if (didMoveOrPinch || didHold) return;
    e.stopPropagation();
    var target = e.currentTarget;
    var kind = target.getAttribute('data-tap');
    if (kind === 'balloon') {
      window.GlowAudio.playSkyWind();
      showScreen('sky', true);
      return;
    }
    if (kind === 'bakery') {
      window.GlowAudio.playToppingPop();
      showScreen('cake', true);
      return;
    }
    if (kind === 'magictree') {
      openTreeModal();
      return;
    }
    window.GlowAudio.playGardenTap(kind);

    var d = getScaledDims();
    var rect = worldWrap ? worldWrap.getBoundingClientRect() : { left: 0, top: 0 };
    var wx = (e.clientX - rect.left) / d.s;
    var wy = (e.clientY - rect.top) / d.s;

    if (kind === 'tree') replayClass(target.querySelector('.tree-shake-target'), 'react-shake', 650);
    else if (kind === 'windmill') replayClass(target.querySelector('.sail-target'), 'windmill-fast', 2400);
    else if (kind === 'swing') replayClass(target.querySelector('.swing-target'), 'swing-push', 1750);
    else if (kind === 'lantern') { replayClass(target.querySelector('.lantern-halo'), 'react-glow', 920); replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580); }
    else replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580);

    spawnGardenFx(kind, wx, wy);
  }

  function syncFestivalUI() {
    var hasFest = window.GlowState.hasReward(state, 'festival');
    var festOn = hasFest && Boolean(state.festivalOn);
    if (btnFestival) {
      btnFestival.classList.toggle('hidden', currentScreen !== 'garden' || !hasFest);
      btnFestival.classList.toggle('is-on', festOn);
      btnFestival.classList.toggle('has-new', hasFest && window.GlowState.isRewardNew(state, 'festival'));
      btnFestival.setAttribute('aria-pressed', festOn ? 'true' : 'false');
    }
    if (festivalGlow) {
      festivalGlow.classList.toggle('hidden', !festOn);
    }
  }

  function renderGarden() {
    hasRenderedGarden = true;
    window.GlowArt.renderGardenScene(gardenScene, state, currentTheme);
    bindGardenWorldEvents();
    layoutGardenWorld();
    syncFestivalUI();
  }

  function rewardGlyph(id) {
    if (id === 'fish') return '<svg viewBox="0 0 28 24" width="24" height="21" aria-hidden="true"><path d="M5 12 L0 7 V17 Z" fill="#ffd859" stroke="#a66c0a" stroke-width="1.2"/><ellipse cx="15" cy="12" rx="10" ry="6.2" fill="#ffe66b" stroke="#a66c0a" stroke-width="1.2"/><circle cx="20.5" cy="10.5" r="1.4" fill="#4f3306"/></svg>';
    if (id === 'roof') return '<svg viewBox="0 0 28 24" width="24" height="21" aria-hidden="true"><path d="M2 18 C3 5 25 5 26 18 Z" fill="url(#hr-rainbow)" stroke="#7c508a" stroke-width="1.3"/></svg>';
    if (id === 'galaxy') return '<svg viewBox="0 0 28 24" width="24" height="21" aria-hidden="true"><circle cx="14" cy="12" r="9.5" fill="#3a2370" stroke="#c99bff" stroke-width="1.4"/><circle cx="10" cy="9" r="1.6" fill="#fff8c8"/><circle cx="18" cy="14" r="1.3" fill="#b8f0ff"/><circle cx="16" cy="7.5" r="1.1" fill="#ffd6ff"/></svg>';
    if (id === 'marble') return '<svg viewBox="0 0 28 24" width="24" height="21" aria-hidden="true"><circle cx="14" cy="12" r="9" fill="#f5b822" stroke="#965d08" stroke-width="1.3"/><ellipse cx="11" cy="9" rx="3" ry="1.9" fill="#fff9c4" transform="rotate(-28 11 9)"/></svg>';
    return '<svg viewBox="0 0 28 24" width="24" height="21" aria-hidden="true"><rect x="8" y="4" width="12" height="16" rx="5.5" fill="#ffbe66" stroke="#9e572b" stroke-width="1.4"/><rect x="11" y="8" width="6" height="8" rx="3" fill="#fffbe0"/></svg>';
  }

  function openTreeModal() {
    if (!modalTree) return;
    window.GlowAudio.playGlowDropChime(2);
    var drops = state.glowDrops || 0;
    var next = window.GlowState.getNextMilestone(drops);
    if (treeDropsPill) treeDropsPill.textContent = '✦ ' + drops + (drops === 1 ? ' drop' : ' drops');
    if (treeProgressFill) {
      var pct = next ? Math.min(100, Math.round((drops / next.drops) * 100)) : 100;
      treeProgressFill.style.width = pct + '%';
    }
    if (treeNextText) {
      treeNextText.textContent = next
        ? ('Next: ' + next.title + ' · ' + (next.drops - drops) + ' more ' + ((next.drops - drops) === 1 ? 'drop' : 'drops'))
        : 'All 5 Magic Tree rewards unlocked!';
    }
    if (treeRewardsRow) {
      var ms = window.GlowState.REWARD_MILESTONES;
      var html = '';
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        var won = drops >= m.drops;
        var isNew = won && window.GlowState.isRewardNew(state, m.id);
        html +=
          '<div class="tree-reward-tile' + (won ? ' won' : '') + '">' +
            (isNew ? '<span class="tile-new-dot"></span>' : '') +
            '<span class="tree-reward-icon">' + rewardGlyph(m.id) + '</span>' +
            '<span class="tree-reward-name">' + m.title + '</span>' +
            '<span class="tree-reward-cost">' + (won ? 'Won ✓' : (m.drops + ' ✦')) + '</span>' +
          '</div>';
      }
      treeRewardsRow.innerHTML = html;
    }
    modalTree.classList.remove('hidden');
  }

  function closeTreeModal() {
    if (modalTree) modalTree.classList.add('hidden');
  }

  function showRewardCelebration(unlockedIds) {
    if (!modalReward || !unlockedIds || unlockedIds.length === 0) return;
    var first = window.GlowState.getMilestone(unlockedIds[0]);
    if (!first) return;
    if (rewardTitleEl) rewardTitleEl.textContent = first.title + ' unlocked!';
    if (rewardDescEl) {
      rewardDescEl.textContent = unlockedIds.length > 1
        ? ('+' + (unlockedIds.length - 1) + ' more reward ready! Open the Magic Tree to see.')
        : ('Look in ' + first.where + ' for your new mark!');
    }
    window.GlowAudio.playRewardFanfare();
    modalReward.classList.remove('hidden');
  }

  function flyDropsToTree(count, unlockedIds) {
    if (!dropFxLayer || count <= 0) {
      if (unlockedIds && unlockedIds.length) showRewardCelebration(unlockedIds);
      return;
    }
    var orbs = Math.min(8, Math.max(1, count));
    var treeBtn = document.getElementById('magic-tree-node');
    var rect = treeBtn ? treeBtn.getBoundingClientRect() : null;
    var tx = (rect && rect.width > 0) ? (rect.left + rect.width * 0.5) : (window.innerWidth * 0.42);
    var ty = (rect && rect.height > 0) ? (rect.top + rect.height * 0.42) : (window.innerHeight * 0.36);

    window.GlowAudio.playGlowDropChime(orbs);
    for (var i = 0; i < orbs; i++) {
      (function (idx) {
        var orb = document.createElement('span');
        orb.className = 'flying-glow-drop';
        var sx = window.innerWidth * (0.28 + Math.random() * 0.44);
        var sy = window.innerHeight * (0.72 + Math.random() * 0.14);
        orb.style.left = sx + 'px';
        orb.style.top = sy + 'px';
        orb.style.setProperty('--tx', Math.round(tx - sx) + 'px');
        orb.style.setProperty('--ty', Math.round(ty - sy) + 'px');
        orb.style.animationDelay = (idx * 90) + 'ms';
        dropFxLayer.appendChild(orb);
        setTimeout(removeNode, 1100 + idx * 90, orb);
      })(i);
    }

    setTimeout(function () {
      var treeEl = document.getElementById('magic-tree-node');
      if (treeEl) replayClass(treeEl.querySelector('.tap-bounce-target'), 'react-bounce', 620);
      showToast('+' + count + (count === 1 ? ' Glow Drop' : ' Glow Drops') + ' for the Magic Tree!');
      if (unlockedIds && unlockedIds.length) {
        setTimeout(function () { showRewardCelebration(unlockedIds); }, 380);
      }
    }, 680 + Math.min(4, orbs) * 60);
  }

  function showToast(msg) {
    if (!gardenToast) return;
    if (toastTimer) clearTimeout(toastTimer);
    gardenToast.textContent = msg;
    gardenToast.classList.remove('hidden');
    toastTimer = setTimeout(function () { gardenToast.classList.add('hidden'); }, 2800);
  }

  function applyMuteUI() {
    window.GlowAudio.setVolumes(state.volumes || { nature: 0.85, sfx: 0.85, music: 0.85 });
    window.GlowAudio.setMuted(state.muted);
    btnMute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    btnMute.setAttribute('aria-label', state.muted ? 'Sound off' : 'Sound on');
    iconSoundOn.classList.toggle('hidden', state.muted);
    iconSoundOff.classList.toggle('hidden', !state.muted);
    if (btnSettingsMute) {
      btnSettingsMute.textContent = state.muted ? 'Mute all: On' : 'Mute all: Off';
      btnSettingsMute.classList.toggle('is-muted', state.muted);
    }
  }

  function showScreen(target, pushHistory) {
    if (target === currentScreen) return;
    if (pushHistory && navLocked) return;
    if (pushHistory) {
      navLocked = true;
      setTimeout(function () { navLocked = false; }, 280);
    }
    closeSettings();
    closeTreeModal();
    stopGlide();
    if (currentScreen === 'pond') {
      if (window.GlowPond) window.GlowPond.stop();
      if (window.GlowDucklings) window.GlowDucklings.stop();
      if (window.GlowFishStudio) window.GlowFishStudio.close();
    }
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.stop();
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.stop();
    if (currentScreen === 'sky' && window.GlowSky) window.GlowSky.stop();
    if (currentScreen === 'cake' && window.GlowCake) window.GlowCake.stop();

    currentScreen = target;
    updateThemeColor();
    window.GlowAudio.setMood(target);

    var isGarden = target === 'garden';
    screenGarden.hidden = !isGarden;
    screenPond.hidden = target !== 'pond';
    screenHomes.hidden = target !== 'homes';
    screenPottery.hidden = target !== 'pottery';
    if (screenSky) screenSky.hidden = target !== 'sky';
    if (screenCake) screenCake.hidden = target !== 'cake';
    screenGarden.classList.toggle('active', isGarden);
    screenPond.classList.toggle('active', target === 'pond');
    screenHomes.classList.toggle('active', target === 'homes');
    screenPottery.classList.toggle('active', target === 'pottery');
    if (screenSky) screenSky.classList.toggle('active', target === 'sky');
    if (screenCake) screenCake.classList.toggle('active', target === 'cake');

    btnSettings.classList.toggle('hidden', !isGarden);
    btnCenter.classList.toggle('hidden', !isGarden);
    btnBack.classList.toggle('hidden', isGarden);
    syncFestivalUI();

    if (pushHistory && window.history && window.history.pushState) {
      try { window.history.pushState({ screen: target }, '', '#' + target); } catch (e) {}
    }

    if (target === 'garden') {
      renderGarden();
      if (pendingShelfPan) {
        pendingShelfPan = false;
        animateCamToWorld(window.GlowArt.SHELF_POS.x, window.GlowArt.SHELF_POS.y - 36, 1.0);
      }
      var flight = window.GlowState.takePendingFlight();
      if (flight && flight.drops > 0) {
        setTimeout(function () { flyDropsToTree(flight.drops, flight.unlocked); }, 220);
      }
    } else if (target === 'pond') {
      openPondModePicker();
    } else if (target === 'homes' && window.GlowHomes) {
      window.GlowHomes.start(state, currentTheme, {
        onDone: function (visitor, isRedecorate) {
          var pretty = visitor.charAt(0).toUpperCase() + visitor.slice(1);
          showToast(isRedecorate ? pretty + ' home updated' : pretty + ' moved in');
          goBackToGarden();
        }
      });
    } else if (target === 'pottery' && window.GlowPottery) {
      window.GlowPottery.start(state, isNight, {
        onExitToShelf: function () {
          pendingShelfPan = true;
          showToast('New pot on your shelf!');
          goBackToGarden();
        }
      });
    } else if (target === 'sky' && window.GlowSky) {
      window.GlowSky.start(state, isNight, {
        onToast: showToast
      });
    } else if (target === 'cake' && window.GlowCake) {
      window.GlowCake.start(state, currentTheme, {
        onToast: showToast
      });
    }
  }

  var pondToastTimer = null;
  function showPondToast(msg) {
    var el = document.getElementById('pond-toast');
    if (!el) return;
    if (pondToastTimer) clearTimeout(pondToastTimer);
    el.textContent = msg;
    el.classList.remove('hidden');
    pondToastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2200);
  }

  function openPondModePicker() {
    var picker = document.getElementById('pond-mode-picker');
    var topBar = document.getElementById('pond-top-bar');
    var duckSub = document.getElementById('pond-rescue-sub');
    var fishSub = document.getElementById('pond-fish-sub');
    if (duckSub) {
      var sum = 0;
      if (state.ducklingStars) {
        Object.keys(state.ducklingStars).forEach(function (k) { sum += state.ducklingStars[k] || 0; });
      }
      duckSub.textContent = '8 levels · ★ ' + sum + '/24';
    }
    if (fishSub) {
      var fc = Array.isArray(state.myFish) ? state.myFish.length : 0;
      fishSub.textContent = fc > 0 ? (fc + '/6 painted · Lilies') : 'Paint & feed · Lilies';
    }
    if (topBar) topBar.classList.add('hidden');
    if (picker) picker.classList.remove('hidden');
    // Render calm ambient pond backdrop behind the picker
    if (window.GlowPond) window.GlowPond.start(state, isNight, { onToast: showPondToast });
    if (window.GlowDucklings) window.GlowDucklings.stop();
  }

  function setPondMode(mode) {
    var picker = document.getElementById('pond-mode-picker');
    var topBar = document.getElementById('pond-top-bar');
    var duckView = document.getElementById('pond-duck-view');
    var fishView = document.getElementById('pond-fish-view');
    var duckBar = document.getElementById('duck-level-bar');
    var btnR = document.getElementById('btn-pond-mode-rescue');
    var btnF = document.getElementById('btn-pond-mode-fish');

    if (picker) picker.classList.add('hidden');
    if (topBar) topBar.classList.remove('hidden');
    if (btnR) btnR.classList.toggle('active', mode === 'rescue');
    if (btnF) btnF.classList.toggle('active', mode === 'fish');
    if (duckBar) duckBar.classList.toggle('hidden', mode !== 'rescue');
    if (duckView) duckView.classList.toggle('hidden', mode !== 'rescue');
    if (fishView) fishView.classList.toggle('hidden', mode !== 'fish');

    if (mode === 'rescue') {
      if (window.GlowPond) window.GlowPond.stop();
      if (window.GlowDucklings) window.GlowDucklings.start(state, isNight);
    } else {
      if (window.GlowDucklings) window.GlowDucklings.stop();
      if (window.GlowPond) window.GlowPond.start(state, isNight, { onToast: showPondToast });
    }
  }

  (function bindPondModeUI() {
    var pr = document.getElementById('btn-pick-rescue');
    var pf = document.getElementById('btn-pick-fish');
    var mr = document.getElementById('btn-pond-mode-rescue');
    var mf = document.getElementById('btn-pond-mode-fish');
    var bp = document.getElementById('btn-open-fish-studio');
    if (pr) pr.addEventListener('click', function () { window.GlowAudio.playDuckChirp(true); setPondMode('rescue'); });
    if (pf) pf.addEventListener('click', function () { window.GlowAudio.playWaterChime(0.6, true); setPondMode('fish'); });
    if (mr) mr.addEventListener('click', function () { window.GlowAudio.playSoftPop(); setPondMode('rescue'); });
    if (mf) mf.addEventListener('click', function () { window.GlowAudio.playSoftPop(); setPondMode('fish'); });
    if (bp) bp.addEventListener('click', function () {
      window.GlowAudio.playSoftPop();
      if (window.GlowFishStudio) {
        window.GlowFishStudio.open(state, function (msg) {
          if (window.GlowPond) window.GlowPond.refreshFish();
          if (msg) showPondToast(msg);
        });
      }
    });
  })();

  function goBackToGarden() {
    if (currentScreen === 'garden') return;
    if (window.history && window.history.state && window.history.state.screen && window.history.state.screen !== 'garden') {
      window.history.back();
    } else {
      showScreen('garden', false);
    }
  }

  /* ---------- COMPACT 3-TAB SETTINGS (Time | Sound | Clear with 2-step confirm) ---------- */
  function showSettingsTab(tab) {
    if (setTabTime) { setTabTime.classList.toggle('active', tab === 'time'); setTabTime.setAttribute('aria-selected', tab === 'time' ? 'true' : 'false'); }
    if (setTabSound) { setTabSound.classList.toggle('active', tab === 'sound'); setTabSound.setAttribute('aria-selected', tab === 'sound' ? 'true' : 'false'); }
    if (setTabClear) { setTabClear.classList.toggle('active', tab === 'clear'); setTabClear.setAttribute('aria-selected', tab === 'clear' ? 'true' : 'false'); }
    if (setPanelTime) setPanelTime.classList.toggle('hidden', tab !== 'time');
    if (setPanelSound) setPanelSound.classList.toggle('hidden', tab !== 'sound');
    if (setPanelClear) setPanelClear.classList.toggle('hidden', tab !== 'clear');
    resetClearFlow();
  }

  function syncSettingsUI() {
    var mode = state.timeMode || 'auto';
    var timeBtns = document.querySelectorAll('[data-time-mode]');
    for (var i = 0; i < timeBtns.length; i++) {
      timeBtns[i].classList.toggle('active', timeBtns[i].getAttribute('data-time-mode') === mode);
    }
    var vols = state.volumes || { nature: 0.85, sfx: 0.85, music: 0.85 };
    var setSlider = function (el, pctEl, v) {
      var p = Math.round((typeof v === 'number' ? v : 0.85) * 100);
      if (el) el.value = String(p);
      if (pctEl) pctEl.textContent = p + '%';
    };
    setSlider(volNature, volNaturePct, vols.nature);
    setSlider(volSfx, volSfxPct, vols.sfx);
    setSlider(volMusic, volMusicPct, vols.music);
    if (btnSettingsMute) {
      btnSettingsMute.textContent = state.muted ? 'Mute all: On' : 'Mute all: Off';
      btnSettingsMute.classList.toggle('is-muted', state.muted);
    }
  }

  function resetClearFlow() {
    pendingClearCat = null;
    if (clearGrid) clearGrid.classList.remove('hidden');
    if (clearSafeNote) clearSafeNote.classList.remove('hidden');
    if (confirmStep1) confirmStep1.classList.add('hidden');
    if (confirmStep2) confirmStep2.classList.add('hidden');
  }

  function getClearMessage(cat) {
    if (cat === 'homes') return 'Erase all saved visitor homes and inside rooms? Your glow drops, fish, pottery, cakes, and stars stay safe. Rebuilding homes will not give those glow drops twice.';
    if (cat === 'fish') return 'Erase all your painted fish in the pond? Your lily decorations, duckling stars, golden fish reward, and glow drops stay safe.';
    if (cat === 'pottery') return 'Erase all finished pots from your garden shelf? Your pottery stars and glow drops stay safe. Baking again will not give those glow drops twice.';
    if (cat === 'cakes') return 'Erase all saved cakes on your bakery counter and any unfinished cake? Your cake order stars, glow drops, homes, fish, and pots stay safe.';
    if (cat === 'stars') return 'Erase your best stars in Duckling Rescue, Pottery Match, Sky Path, and Cake Orders? Your glow drops and rewards stay safe. Replaying will not give those glow drops twice.';
    if (cat === 'tree') return 'Reset the Magic Tree to 0 glow drops and clear unlocked rewards (golden fish, rainbow roof, galaxy paint, golden marble, lantern festival)? Your homes, fish, pots, cakes, and stars stay safe.';
    return 'Erase everything (homes, rooms, fish, pots, cakes, decorations, sky paths, stars, and Magic Tree rewards)? Your sky time and sound settings stay safe.';
  }

  function runClearCategory(cat) {
    if (cat === 'homes') {
      window.GlowState.clearHomes(state);
      renderGarden();
      showToast('Homes cleared');
    } else if (cat === 'fish') {
      window.GlowState.clearFish(state);
      if (window.GlowPond && window.GlowPond.refreshFish) window.GlowPond.refreshFish();
      showToast('Painted fish cleared');
    } else if (cat === 'pottery') {
      window.GlowState.clearPottery(state);
      renderGarden();
      showToast('Pottery shelf cleared');
    } else if (cat === 'cakes') {
      window.GlowState.clearCakes(state);
      renderGarden();
      showToast('Cakes cleared');
    } else if (cat === 'stars') {
      window.GlowState.clearStars(state);
      showToast('Game stars cleared');
    } else if (cat === 'tree') {
      window.GlowState.clearTreeRewards(state);
      renderGarden();
      showToast('Magic Tree reset');
    } else {
      state = window.GlowState.resetAll();
      renderGarden();
      animateCamToWorld(window.GlowArt.POND_POS.x, window.GlowArt.POND_POS.y, 1.0);
      showToast('Fresh garden ready');
    }
    closeSettings();
    window.GlowAudio.playSoftPop();
  }

  function openSettings() {
    window.GlowAudio.playSoftPop();
    syncSettingsUI();
    showSettingsTab('time');
    modalSettings.classList.remove('hidden');
  }
  function closeSettings() {
    if (modalSettings) modalSettings.classList.add('hidden');
    resetClearFlow();
  }

  // Bind Settings controls
  if (setTabTime) setTabTime.addEventListener('click', function () { window.GlowAudio.playSoftPop(); showSettingsTab('time'); });
  if (setTabSound) setTabSound.addEventListener('click', function () { window.GlowAudio.playSoftPop(); showSettingsTab('sound'); });
  if (setTabClear) setTabClear.addEventListener('click', function () { window.GlowAudio.playSoftPop(); showSettingsTab('clear'); });

  var timePillBtns = document.querySelectorAll('[data-time-mode]');
  for (var tp = 0; tp < timePillBtns.length; tp++) {
    timePillBtns[tp].addEventListener('click', function (e) {
      var mode = e.currentTarget.getAttribute('data-time-mode');
      window.GlowState.setTimeMode(state, mode);
      applySkyTime();
      syncSettingsUI();
      window.GlowAudio.playSoftPop();
    });
  }

  function bindVolSlider(el, pctEl, key) {
    if (!el) return;
    el.addEventListener('input', function () {
      var v = Math.max(0, Math.min(100, Number(el.value) || 0)) / 100;
      if (pctEl) pctEl.textContent = Math.round(v * 100) + '%';
      window.GlowState.setVolume(state, key, v);
      window.GlowAudio.setVolumes(state.volumes);
    });
    el.addEventListener('change', function () {
      if (key === 'music') window.GlowAudio.playGlowDropChime(1);
      else if (key === 'sfx') window.GlowAudio.playSoftPop();
    });
  }
  bindVolSlider(volNature, volNaturePct, 'nature');
  bindVolSlider(volSfx, volSfxPct, 'sfx');
  bindVolSlider(volMusic, volMusicPct, 'music');

  if (btnSettingsMute) {
    btnSettingsMute.addEventListener('click', function () {
      state.muted = !state.muted; window.GlowState.save(state); applyMuteUI();
      if (!state.muted) window.GlowAudio.playSoftPop();
    });
  }

  var clearCatBtns = document.querySelectorAll('[data-clear-cat]');
  for (var cc = 0; cc < clearCatBtns.length; cc++) {
    clearCatBtns[cc].addEventListener('click', function (e) {
      pendingClearCat = e.currentTarget.getAttribute('data-clear-cat');
      window.GlowAudio.playSoftPop();
      if (clearStep1Text) clearStep1Text.textContent = getClearMessage(pendingClearCat);
      if (clearGrid) clearGrid.classList.add('hidden');
      if (clearSafeNote) clearSafeNote.classList.add('hidden');
      if (confirmStep1) confirmStep1.classList.remove('hidden');
      if (confirmStep2) confirmStep2.classList.add('hidden');
    });
  }
  if (btnClearCancel1) btnClearCancel1.addEventListener('click', function () { window.GlowAudio.playSoftPop(); resetClearFlow(); });
  if (btnClearNext) btnClearNext.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    if (confirmStep1) confirmStep1.classList.add('hidden');
    if (confirmStep2) confirmStep2.classList.remove('hidden');
  });
  if (btnClearCancel2) btnClearCancel2.addEventListener('click', function () { window.GlowAudio.playSoftPop(); resetClearFlow(); });
  if (btnClearFinal) btnClearFinal.addEventListener('click', function () {
    if (!pendingClearCat) return;
    runClearCategory(pendingClearCat);
  });

  // 2D drag + smooth gliding + Pinch-to-Zoom + Long-press suppression on the garden (NEVER triggers accidental taps!)
  function clearHoldTimer() { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
  if (gardenScene) {
    gardenScene.addEventListener('pointerdown', function (e) {
      if (currentScreen !== 'garden') return;
      stopGlide();
      clearHoldTimer();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        didMoveOrPinch = false;
        didHold = false;
        dragStartX = e.clientX; dragStartY = e.clientY;
        dragStartCamX = camX; dragStartCamY = camY;
        lastPX = e.clientX; lastPY = e.clientY; lastPT = performance.now();
        vx = 0; vy = 0;
        holdTimer = setTimeout(function () {
          holdTimer = null;
          if (pointers.size === 1) didHold = true;
        }, 440);
      } else if (pointers.size === 2) {
        clearHoldTimer();
        didMoveOrPinch = true;
        var pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        pinchStartZoom = zoom;
        var d = getScaledDims();
        pinchWorldX = ((pts[0].x + pts[1].x) * 0.5 + camX) / d.s;
        pinchWorldY = ((pts[0].y + pts[1].y) * 0.5 + camY) / d.s;
      }
    });

    gardenScene.addEventListener('pointermove', function (e) {
      if (currentScreen !== 'garden' || !pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        clearHoldTimer();
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        zoom = Math.max(minZoom, Math.min(maxZoom, pinchStartZoom * (dist / pinchStartDist)));
        var s = baseScale * zoom;
        camX = pinchWorldX * s - (pts[0].x + pts[1].x) * 0.5;
        camY = pinchWorldY * s - (pts[0].y + pts[1].y) * 0.5;
        clampCamera();
        applyCamera();
        return;
      }
      var dx = e.clientX - dragStartX, dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 10) {
        clearHoldTimer();
        didMoveOrPinch = true;
        gardenScene.classList.add('dragging');
        if (!hintDismissed && dragHint) { hintDismissed = true; dragHint.classList.add('fade-out'); }
      }
      if (!didMoveOrPinch) return;
      var now = performance.now(), dt = Math.max(8, now - lastPT);
      vx = ((lastPX - e.clientX) / dt) * 16;
      vy = ((lastPY - e.clientY) / dt) * 16;
      lastPX = e.clientX; lastPY = e.clientY; lastPT = now;
      camX = dragStartCamX - dx; camY = dragStartCamY - dy;
      clampCamera();
      applyCamera();
    });

    function endPtr(e) {
      clearHoldTimer();
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        gardenScene.classList.remove('dragging');
        if (didMoveOrPinch || didHold) {
          if (didMoveOrPinch) startGlide();
          setTimeout(function () { didMoveOrPinch = false; didHold = false; }, 90);
        }
      }
    }
    gardenScene.addEventListener('pointerup', endPtr);
    gardenScene.addEventListener('pointercancel', endPtr);
  }

  window.addEventListener('resize', function () {
    if (hasRenderedGarden) layoutGardenWorld();
  });

  // Gently enter / restore true fullscreen inside the installed Android app on tap
  var audioUnlockedOnce = false;
  function handleTapAudioAndFullscreen() {
    if (!audioUnlockedOnce) {
      audioUnlockedOnce = true;
      if (!state.muted && !document.hidden) { window.GlowAudio.unlock(); window.GlowAudio.setMood(currentScreen); }
    }
    var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
                       (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                       window.navigator.standalone;
    if (isStandalone && !document.fullscreenElement && document.documentElement.requestFullscreen && window.innerWidth > window.innerHeight) {
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
    }
  }
  document.addEventListener('pointerdown', handleTapAudioAndFullscreen, { passive: true });

  btnMute.addEventListener('click', function () {
    state.muted = !state.muted; window.GlowState.save(state); applyMuteUI();
    if (!state.muted) window.GlowAudio.playSoftPop();
  });
  btnCenter.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    animateCamToWorld(window.GlowArt.POND_POS.x, window.GlowArt.POND_POS.y, 1.0);
  });
  btnSettings.addEventListener('click', openSettings);
  if (btnFestival) {
    btnFestival.addEventListener('click', function () {
      if (!window.GlowState.hasReward(state, 'festival')) return;
      state.festivalOn = !state.festivalOn;
      window.GlowState.markRewardSeen(state, 'festival');
      window.GlowState.save(state);
      window.GlowAudio.playFestivalToggle(state.festivalOn);
      renderGarden();
      showToast(state.festivalOn ? 'Lantern festival on!' : 'Lantern festival off');
    });
  }
  if (btnCloseTree) btnCloseTree.addEventListener('click', function () { window.GlowAudio.playSoftPop(); closeTreeModal(); });
  if (modalTree) modalTree.addEventListener('click', function (e) { if (e.target === modalTree) closeTreeModal(); });
  if (btnCloseReward) btnCloseReward.addEventListener('click', function () { window.GlowAudio.playSoftPop(); modalReward.classList.add('hidden'); });
  if (modalReward) modalReward.addEventListener('click', function (e) { if (e.target === modalReward) modalReward.classList.add('hidden'); });
  btnCloseSettings.addEventListener('click', function () { window.GlowAudio.playSoftPop(); closeSettings(); });
  modalSettings.addEventListener('click', function (e) { if (e.target === modalSettings) closeSettings(); });
  btnBack.addEventListener('click', function () { window.GlowAudio.playSoftPop(); goBackToGarden(); });

  // Phone back gesture goes cleanly back ONE screen (closing any open popup first!)
  window.addEventListener('popstate', function (e) {
    if (modalSettings && !modalSettings.classList.contains('hidden')) {
      closeSettings();
      if (window.history && window.history.pushState) { try { window.history.pushState({ screen: currentScreen }, '', '#' + currentScreen); } catch (err) {} }
      return;
    }
    if (modalTree && !modalTree.classList.contains('hidden')) {
      closeTreeModal();
      if (window.history && window.history.pushState) { try { window.history.pushState({ screen: currentScreen }, '', '#' + currentScreen); } catch (err) {} }
      return;
    }
    if (currentScreen === 'homes' && window.GlowHomes && window.GlowHomes.closeModal && window.GlowHomes.closeModal()) {
      if (window.history && window.history.pushState) { try { window.history.pushState({ screen: currentScreen }, '', '#' + currentScreen); } catch (err) {} }
      return;
    }
    if (currentScreen === 'cake' && window.GlowCake && window.GlowCake.closeModal && window.GlowCake.closeModal()) {
      if (window.history && window.history.pushState) { try { window.history.pushState({ screen: currentScreen }, '', '#' + currentScreen); } catch (err) {} }
      return;
    }
    var target = (e.state && e.state.screen) ? e.state.screen : 'garden';
    if (target !== 'pond' && target !== 'homes' && target !== 'pottery' && target !== 'sky' && target !== 'cake') target = 'garden';
    if (target !== currentScreen) showScreen(target, false);
  });
  if (window.history && window.history.replaceState) {
    try { window.history.replaceState({ screen: 'garden' }, '', '#garden'); } catch (e) {}
  }

  applyMuteUI();
  window.GlowAudio.setMood('garden');
  applySkyTime();
  setInterval(applySkyTime, 60000);

  if ('serviceWorker' in navigator) {
    var hadController = Boolean(navigator.serviceWorker.controller);
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !refreshing) { refreshing = true; window.location.reload(); }
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () {});
    });
  }
})();
