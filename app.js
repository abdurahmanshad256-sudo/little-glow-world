/* Main controller for Little Glow World — landscape fullscreen, 2D draggable garden, Pond, Homes & Magic Pottery Wheel */
(function () {
  'use strict';

  var state = window.GlowState.load();
  var currentScreen = 'garden';
  var isNight = false;
  var hasRenderedGarden = false;
  var toastTimer = null;

  var screenGarden = document.getElementById('screen-garden');
  var screenPond = document.getElementById('screen-pond');
  var screenHomes = document.getElementById('screen-homes');
  var screenPottery = document.getElementById('screen-pottery');

  var gardenScene = document.getElementById('garden-scene');
  var dragHint = document.getElementById('garden-drag-hint');
  var gardenToast = document.getElementById('garden-toast');

  var btnSettings = document.getElementById('btn-settings');
  var btnCenter = document.getElementById('btn-center');
  var btnBack = document.getElementById('btn-back');
  var btnMute = document.getElementById('btn-mute');
  var iconSoundOn = document.getElementById('icon-sound-on');
  var iconSoundOff = document.getElementById('icon-sound-off');

  var modalSettings = document.getElementById('modal-settings');
  var settingsMain = document.getElementById('settings-main');
  var settingsConfirm = document.getElementById('settings-confirm');
  var btnAskReset = document.getElementById('btn-ask-reset');
  var btnCloseSettings = document.getElementById('btn-close-settings');
  var btnConfirmReset = document.getElementById('btn-confirm-reset');
  var btnCancelReset = document.getElementById('btn-cancel-reset');

  var metaTheme = document.getElementById('meta-theme-color');

  // 2D camera state (~2 screens wide x 1.5 screens tall)
  var camX = 0, camY = 0;
  var maxCamX = 0, maxCamY = 0;
  var worldW = 1600, worldH = 600;
  var viewW = 844, viewH = 390;
  var cameraInitialized = false;
  var hintDismissed = false;

  var dragging = false, didDrag = false, dragPointerId = null;
  var dragStartX = 0, dragStartY = 0;
  var dragStartCamX = 0, dragStartCamY = 0;
  var lastPX = 0, lastPY = 0, lastPT = 0;
  var vx = 0, vy = 0;
  var glideRaf = null;
  var layerNodes = [];

  function detectNight() {
    var hour = new Date().getHours();
    return hour >= 19 || hour < 6;
  }

  function applySkyTime() {
    var nextNight = detectNight();
    var changed = nextNight !== isNight;
    isNight = nextNight;
    document.body.classList.toggle('time-night', isNight);
    document.body.classList.toggle('time-day', !isNight);
    if (metaTheme) metaTheme.setAttribute('content', isNight ? '#172643' : '#76c4ec');
    window.GlowAudio.setNightMode(isNight);

    if (!hasRenderedGarden || changed) renderGarden();
    if (currentScreen === 'pond' && window.GlowPond) window.GlowPond.setNight(isNight);
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.setNight(isNight);
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.setNight(isNight);
  }

  function layoutGardenWorld() {
    if (!gardenScene) return;
    var rect = gardenScene.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);

    // ~2 screens wide x 1.5 screens tall, lush in every direction with zero empty edges!
    worldW = Math.round(viewW * 2.0);
    worldH = Math.round(viewH * 1.5);

    var oldRX = maxCamX > 0 ? camX / maxCamX : 0.5;
    var oldRY = maxCamY > 0 ? camY / maxCamY : 0.52;
    maxCamX = Math.max(0, worldW - viewW);
    maxCamY = Math.max(0, worldH - viewH);

    layerNodes = gardenScene.querySelectorAll('.garden-layer');
    for (var i = 0; i < layerNodes.length; i++) {
      var node = layerNodes[i];
      var p = parseFloat(node.getAttribute('data-parallax')) || 1;
      node.style.width = Math.round(viewW + maxCamX * p) + 'px';
      node.style.height = Math.round(viewH + maxCamY * p) + 'px';
    }

    if (!cameraInitialized) {
      cameraInitialized = true;
      camX = maxCamX * 0.5;
      camY = maxCamY * 0.52;
    } else {
      camX = Math.max(0, Math.min(maxCamX, oldRX * maxCamX));
      camY = Math.max(0, Math.min(maxCamY, oldRY * maxCamY));
    }
    applyCamera();
  }

  function applyCamera() {
    for (var i = 0; i < layerNodes.length; i++) {
      var node = layerNodes[i];
      var p = parseFloat(node.getAttribute('data-parallax')) || 1;
      node.style.transform = 'translate3d(' + (-(camX * p)).toFixed(1) + 'px, ' + (-(camY * p)).toFixed(1) + 'px, 0)';
    }
  }

  function stopGlide() {
    if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = null; }
  }

  function startGlide() {
    stopGlide();
    function step() {
      if (Math.abs(vx) < 0.35 && Math.abs(vy) < 0.35) { vx = 0; vy = 0; glideRaf = null; return; }
      camX += vx; camY += vy;
      vx *= 0.91; vy *= 0.91;
      if (camX < 0) { camX = 0; vx = 0; } else if (camX > maxCamX) { camX = maxCamX; vx = 0; }
      if (camY < 0) { camY = 0; vy = 0; } else if (camY > maxCamY) { camY = maxCamY; vy = 0; }
      applyCamera();
      glideRaf = requestAnimationFrame(step);
    }
    glideRaf = requestAnimationFrame(step);
  }

  function animateCamTo(tx, ty) {
    stopGlide();
    var startX = camX, startY = camY;
    var goalX = Math.max(0, Math.min(maxCamX, tx));
    var goalY = Math.max(0, Math.min(maxCamY, ty));
    var t0 = performance.now();
    var dur = 480;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - k, 3);
      camX = startX + (goalX - startX) * ease;
      camY = startY + (goalY - startY) * ease;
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

    if (hpPond) {
      hpPond.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        window.GlowAudio.playWaterChime(0.45, true);
        showScreen('pond', true);
      });
    }
    if (hpHomes) {
      hpHomes.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        window.GlowAudio.playWoodTap(0.5);
        showScreen('homes', true);
      });
    }
    if (hpPottery) {
      hpPottery.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        window.GlowAudio.playWoodTap(0.65);
        showScreen('pottery', true);
      });
    }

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
        var el = document.createElement('span');
        el.className = 'fx-petal';
        el.style.left = (wx + (Math.random() - 0.5) * 34) + 'px';
        el.style.top = (wy + (Math.random() - 0.5) * 20) + 'px';
        el.style.background = cols[p % cols.length];
        el.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 58) + 'px');
        el.style.setProperty('--dy', Math.round(52 + Math.random() * 44) + 'px');
        el.style.animationDelay = (p * 0.05) + 's';
        fxLayer.appendChild(el);
        setTimeout(removeNode, 1800, el);
      }
      return;
    }
    if (kind === 'visitor' || kind === 'home') {
      for (var h = 0; h < 3; h++) {
        var ht = document.createElement('span');
        ht.className = 'fx-heart';
        ht.textContent = '♥';
        ht.style.left = (wx + (h - 1) * 16) + 'px';
        ht.style.top = (wy - 12) + 'px';
        ht.style.setProperty('--dx', ((h - 1) * 14) + 'px');
        ht.style.animationDelay = (h * 0.08) + 's';
        fxLayer.appendChild(ht);
        setTimeout(removeNode, 1300, ht);
      }
      return;
    }
    var spCols = kind === 'lantern' ? ['#fff6b8', '#ffd466'] : ['#fff8d6', '#ffb8d4', '#d8f7d0'];
    for (var s = 0; s < 6; s++) {
      var sp = document.createElement('span');
      sp.className = 'fx-sparkle';
      var ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.4;
      var dist = 24 + Math.random() * 20;
      sp.style.left = wx + 'px'; sp.style.top = wy + 'px';
      sp.style.color = spCols[s % spCols.length]; sp.style.background = spCols[s % spCols.length];
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 10) + 'px');
      fxLayer.appendChild(sp);
      setTimeout(removeNode, 950, sp);
    }
  }

  function removeNode(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }
  function replayClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  }

  function onGardenObjectTap(e) {
    if (didDrag) return;
    e.stopPropagation();
    var target = e.currentTarget;
    var kind = target.getAttribute('data-tap');
    window.GlowAudio.playGardenTap(kind);
    var wl = gardenScene.querySelector('.layer-world');
    var rect = wl ? wl.getBoundingClientRect() : { left: 0, top: 0 };
    if (kind === 'tree') replayClass(target.querySelector('.tree-shake-target'), 'react-shake', 650);
    else if (kind === 'lantern') { replayClass(target.querySelector('.lantern-halo'), 'react-glow', 920); replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580); }
    else replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580);
    spawnGardenFx(kind, e.clientX - rect.left, e.clientY - rect.top);
  }

  function renderGarden() {
    hasRenderedGarden = true;
    window.GlowArt.renderGardenScene(gardenScene, state, isNight);
    bindGardenWorldEvents();
    layoutGardenWorld();
  }

  function showToast(msg) {
    if (!gardenToast) return;
    if (toastTimer) clearTimeout(toastTimer);
    gardenToast.textContent = msg;
    gardenToast.classList.remove('hidden');
    toastTimer = setTimeout(function () { gardenToast.classList.add('hidden'); }, 2800);
  }

  function applyMuteUI() {
    window.GlowAudio.setMuted(state.muted);
    btnMute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    btnMute.setAttribute('aria-label', state.muted ? 'Sound off' : 'Sound on');
    iconSoundOn.classList.toggle('hidden', state.muted);
    iconSoundOff.classList.toggle('hidden', !state.muted);
  }

  var pendingShelfPan = false;

  function showScreen(target, pushHistory, panToShelf) {
    if (target === currentScreen) return;
    closeSettings();
    stopGlide();

    if (currentScreen === 'pond' && window.GlowPond) window.GlowPond.stop();
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.stop();
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.stop();

    currentScreen = target;
    window.GlowAudio.setMood(target);

    var isGarden = target === 'garden';
    screenGarden.hidden = !isGarden;
    screenPond.hidden = target !== 'pond';
    screenHomes.hidden = target !== 'homes';
    screenPottery.hidden = target !== 'pottery';

    screenGarden.classList.toggle('active', isGarden);
    screenPond.classList.toggle('active', target === 'pond');
    screenHomes.classList.toggle('active', target === 'homes');
    screenPottery.classList.toggle('active', target === 'pottery');

    btnSettings.classList.toggle('hidden', !isGarden);
    btnCenter.classList.toggle('hidden', !isGarden);
    btnBack.classList.toggle('hidden', isGarden);

    if (pushHistory && window.history && window.history.pushState) {
      try { window.history.pushState({ screen: target }, '', '#' + target); } catch (e) {}
    }

    if (target === 'garden') {
      renderGarden();
      if (panToShelf || pendingShelfPan) {
        pendingShelfPan = false;
        animateCamTo(maxCamX * 0.85, maxCamY * 0.58);
      }
    } else if (target === 'pond' && window.GlowPond) {
      window.GlowPond.start(state, isNight, {
        onReward: function (item) { showToast('New ' + item.type + ' in your garden'); }
      });
    } else if (target === 'homes' && window.GlowHomes) {
      window.GlowHomes.start(state, isNight, {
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
    }
  }

  function goBackToGarden() {
    if (currentScreen === 'garden') return;
    if (window.history && window.history.state && window.history.state.screen && window.history.state.screen !== 'garden') {
      window.history.back();
    } else {
      showScreen('garden', false);
    }
  }

  function openSettings() {
    window.GlowAudio.playSoftPop();
    settingsMain.classList.remove('hidden');
    settingsConfirm.classList.add('hidden');
    modalSettings.classList.remove('hidden');
  }
  function closeSettings() { modalSettings.classList.add('hidden'); }

  // 2D drag & glide in all directions (clean drag-vs-tap guard)
  if (gardenScene) {
    gardenScene.addEventListener('pointerdown', function (e) {
      if (currentScreen !== 'garden') return;
      stopGlide();
      dragging = true; didDrag = false; dragPointerId = e.pointerId;
      dragStartX = e.clientX; dragStartY = e.clientY;
      dragStartCamX = camX; dragStartCamY = camY;
      lastPX = e.clientX; lastPY = e.clientY; lastPT = performance.now();
      vx = 0; vy = 0;
    });
    gardenScene.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== dragPointerId) return;
      var dx = e.clientX - dragStartX, dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 10) {
        didDrag = true;
        gardenScene.classList.add('dragging');
        if (!hintDismissed && dragHint) { hintDismissed = true; dragHint.classList.add('fade-out'); }
      }
      if (!didDrag) return;
      var now = performance.now(), dt = Math.max(8, now - lastPT);
      vx = ((lastPX - e.clientX) / dt) * 16;
      vy = ((lastPY - e.clientY) / dt) * 16;
      lastPX = e.clientX; lastPY = e.clientY; lastPT = now;
      camX = Math.max(0, Math.min(maxCamX, dragStartCamX - dx));
      camY = Math.max(0, Math.min(maxCamY, dragStartCamY - dy));
      applyCamera();
    });
    function endDrag(e) {
      if (!dragging || (e && dragPointerId !== null && e.pointerId !== dragPointerId)) return;
      dragging = false; dragPointerId = null;
      gardenScene.classList.remove('dragging');
      if (didDrag) {
        startGlide();
        setTimeout(function () { didDrag = false; }, 60);
      }
    }
    gardenScene.addEventListener('pointerup', endDrag);
    gardenScene.addEventListener('pointercancel', endDrag);
    gardenScene.addEventListener('pointerleave', endDrag);
  }

  window.addEventListener('resize', function () {
    if (hasRenderedGarden) layoutGardenWorld();
  });

  function handleFirstGesture() {
    if (!state.muted) { window.GlowAudio.unlock(); window.GlowAudio.setMood(currentScreen); }
    document.removeEventListener('pointerdown', handleFirstGesture);
  }
  document.addEventListener('pointerdown', handleFirstGesture, { passive: true });

  btnMute.addEventListener('click', function () {
    state.muted = !state.muted;
    window.GlowState.save(state);
    applyMuteUI();
    if (!state.muted) window.GlowAudio.playSoftPop();
  });
  btnCenter.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    animateCamTo(maxCamX * 0.5, maxCamY * 0.52);
  });
  btnSettings.addEventListener('click', openSettings);
  btnCloseSettings.addEventListener('click', function () { window.GlowAudio.playSoftPop(); closeSettings(); });
  modalSettings.addEventListener('click', function (e) { if (e.target === modalSettings) closeSettings(); });
  btnAskReset.addEventListener('click', function () { window.GlowAudio.playSoftPop(); settingsMain.classList.add('hidden'); settingsConfirm.classList.remove('hidden'); });
  btnCancelReset.addEventListener('click', function () { window.GlowAudio.playSoftPop(); settingsConfirm.classList.add('hidden'); settingsMain.classList.remove('hidden'); });
  btnConfirmReset.addEventListener('click', function () {
    state = window.GlowState.resetAll();
    closeSettings();
    renderGarden();
    animateCamTo(maxCamX * 0.5, maxCamY * 0.52);
    window.GlowAudio.playSoftPop();
    showToast('Fresh garden ready');
  });
  btnBack.addEventListener('click', function () { window.GlowAudio.playSoftPop(); goBackToGarden(); });

  window.addEventListener('popstate', function (e) {
    var target = (e.state && e.state.screen) ? e.state.screen : 'garden';
    if (target !== 'pond' && target !== 'homes' && target !== 'pottery') target = 'garden';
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
