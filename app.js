/* Main controller for Little Glow World — true fullscreen landscape, uniform non-stretched village, pinch zoom & surprises */
(function () {
  'use strict';

  var state = window.GlowState.load();
  var currentScreen = 'garden';
  var isNight = false;
  var hasRenderedGarden = false;
  var pendingShelfPan = false;
  var toastTimer = null;

  var screenGarden = document.getElementById('screen-garden');
  var screenPond = document.getElementById('screen-pond');
  var screenHomes = document.getElementById('screen-homes');
  var screenPottery = document.getElementById('screen-pottery');
  var screenSky = document.getElementById('screen-sky');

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

  function detectNight() {
    var hour = new Date().getHours();
    return hour >= 19 || hour < 6;
  }

  function updateThemeColor() {
    if (!metaTheme) return;
    var col = '#519450';
    if (currentScreen === 'pond') col = isNight ? '#132a40' : '#266f8f';
    else if (currentScreen === 'pottery') col = isNight ? '#2b2a36' : '#c8ad8d';
    else if (currentScreen === 'sky') col = isNight ? '#132242' : '#4ca9e8';
    else col = isNight ? '#172643' : '#72c2ec';
    metaTheme.setAttribute('content', col);
  }

  function applySkyTime() {
    var nextNight = detectNight();
    var changed = nextNight !== isNight;
    isNight = nextNight;
    document.body.classList.toggle('time-night', isNight);
    document.body.classList.toggle('time-day', !isNight);
    updateThemeColor();
    window.GlowAudio.setNightMode(isNight);

    if (!hasRenderedGarden || changed) renderGarden();
    if (currentScreen === 'pond' && window.GlowPond) window.GlowPond.setNight(isNight);
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.setNight(isNight);
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.setNight(isNight);
    if (currentScreen === 'sky' && window.GlowSky) window.GlowSky.setNight(isNight);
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

    if (hpPond) hpPond.addEventListener('click', function (e) { if (didMoveOrPinch) { e.preventDefault(); return; } window.GlowAudio.playWaterChime(0.45, true); showScreen('pond', true); });
    if (hpHomes) hpHomes.addEventListener('click', function (e) { if (didMoveOrPinch) { e.preventDefault(); return; } window.GlowAudio.playWoodTap(0.5); showScreen('homes', true); });
    if (hpPottery) hpPottery.addEventListener('click', function (e) { if (didMoveOrPinch) { e.preventDefault(); return; } window.GlowAudio.playWoodTap(0.65); showScreen('pottery', true); });
    if (hpSky) hpSky.addEventListener('click', function (e) { if (didMoveOrPinch) { e.preventDefault(); return; } window.GlowAudio.playSkyWind(); showScreen('sky', true); });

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
    if (didMoveOrPinch) return;
    e.stopPropagation();
    var target = e.currentTarget;
    var kind = target.getAttribute('data-tap');
    if (kind === 'balloon') {
      window.GlowAudio.playSkyWind();
      showScreen('sky', true);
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

  function showScreen(target, pushHistory) {
    if (target === currentScreen) return;
    closeSettings();
    stopGlide();
    if (currentScreen === 'pond' && window.GlowPond) window.GlowPond.stop();
    if (currentScreen === 'homes' && window.GlowHomes) window.GlowHomes.stop();
    if (currentScreen === 'pottery' && window.GlowPottery) window.GlowPottery.stop();
    if (currentScreen === 'sky' && window.GlowSky) window.GlowSky.stop();

    currentScreen = target;
    updateThemeColor();
    window.GlowAudio.setMood(target);

    var isGarden = target === 'garden';
    screenGarden.hidden = !isGarden;
    screenPond.hidden = target !== 'pond';
    screenHomes.hidden = target !== 'homes';
    screenPottery.hidden = target !== 'pottery';
    if (screenSky) screenSky.hidden = target !== 'sky';
    screenGarden.classList.toggle('active', isGarden);
    screenPond.classList.toggle('active', target === 'pond');
    screenHomes.classList.toggle('active', target === 'homes');
    screenPottery.classList.toggle('active', target === 'pottery');
    if (screenSky) screenSky.classList.toggle('active', target === 'sky');

    btnSettings.classList.toggle('hidden', !isGarden);
    btnCenter.classList.toggle('hidden', !isGarden);
    btnBack.classList.toggle('hidden', isGarden);

    if (pushHistory && window.history && window.history.pushState) {
      try { window.history.pushState({ screen: target }, '', '#' + target); } catch (e) {}
    }

    if (target === 'garden') {
      renderGarden();
      if (pendingShelfPan) {
        pendingShelfPan = false;
        animateCamToWorld(window.GlowArt.SHELF_POS.x, window.GlowArt.SHELF_POS.y - 36, 1.0);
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
    } else if (target === 'sky' && window.GlowSky) {
      window.GlowSky.start(state, isNight, {
        onToast: showToast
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

  function openSettings() { window.GlowAudio.playSoftPop(); settingsMain.classList.remove('hidden'); settingsConfirm.classList.add('hidden'); modalSettings.classList.remove('hidden'); }
  function closeSettings() { modalSettings.classList.add('hidden'); }

  // 2D drag + smooth gliding + Pinch-to-Zoom on the garden (never triggers accidental taps!)
  if (gardenScene) {
    gardenScene.addEventListener('pointerdown', function (e) {
      if (currentScreen !== 'garden') return;
      stopGlide();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        didMoveOrPinch = false;
        dragStartX = e.clientX; dragStartY = e.clientY;
        dragStartCamX = camX; dragStartCamY = camY;
        lastPX = e.clientX; lastPY = e.clientY; lastPT = performance.now();
        vx = 0; vy = 0;
      } else if (pointers.size === 2) {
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
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        gardenScene.classList.remove('dragging');
        if (didMoveOrPinch) {
          startGlide();
          setTimeout(function () { didMoveOrPinch = false; }, 70);
        }
      }
    }
    gardenScene.addEventListener('pointerup', endPtr);
    gardenScene.addEventListener('pointercancel', endPtr);
  }

  window.addEventListener('resize', function () {
    if (hasRenderedGarden) layoutGardenWorld();
  });

  // Gently enter / restore true fullscreen inside the installed Android app on tap (zero extra buttons!)
  var audioUnlockedOnce = false;
  function handleTapAudioAndFullscreen() {
    if (!audioUnlockedOnce) {
      audioUnlockedOnce = true;
      if (!state.muted) { window.GlowAudio.unlock(); window.GlowAudio.setMood(currentScreen); }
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
  btnCloseSettings.addEventListener('click', function () { window.GlowAudio.playSoftPop(); closeSettings(); });
  modalSettings.addEventListener('click', function (e) { if (e.target === modalSettings) closeSettings(); });
  btnAskReset.addEventListener('click', function () { window.GlowAudio.playSoftPop(); settingsMain.classList.add('hidden'); settingsConfirm.classList.remove('hidden'); });
  btnCancelReset.addEventListener('click', function () { window.GlowAudio.playSoftPop(); settingsConfirm.classList.add('hidden'); settingsMain.classList.remove('hidden'); });
  btnConfirmReset.addEventListener('click', function () {
    state = window.GlowState.resetAll(); closeSettings(); renderGarden();
    animateCamToWorld(window.GlowArt.POND_POS.x, window.GlowArt.POND_POS.y, 1.0);
    window.GlowAudio.playSoftPop(); showToast('Fresh garden ready');
  });
  btnBack.addEventListener('click', function () { window.GlowAudio.playSoftPop(); goBackToGarden(); });

  window.addEventListener('popstate', function (e) {
    var target = (e.state && e.state.screen) ? e.state.screen : 'garden';
    if (target !== 'pond' && target !== 'homes' && target !== 'pottery' && target !== 'sky') target = 'garden';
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
