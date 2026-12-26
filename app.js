/* Main controller for Little Glow World — instant first open, 3-screen parallax gliding, interactive taps & sound moods */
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

  var gardenScene = document.getElementById('garden-scene');
  var dragHint = document.getElementById('garden-drag-hint');
  var gardenToast = document.getElementById('garden-toast');

  var btnSettings = document.getElementById('btn-settings');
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

  // 3-screen parallax camera state
  var camX = 0;
  var maxCamX = 0;
  var worldWidth = 1080;
  var viewW = 390;
  var viewH = 844;
  var cameraInitialized = false;
  var hintDismissed = false;

  var dragging = false;
  var didDrag = false;
  var dragPointerId = null;
  var dragStartX = 0;
  var dragStartCamX = 0;
  var lastPointerX = 0;
  var lastPointerTime = 0;
  var velocityX = 0;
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
    if (metaTheme) {
      metaTheme.setAttribute('content', isNight ? '#172643' : '#76c4ec');
    }
    window.GlowAudio.setNightMode(isNight);

    // ALWAYS render garden on first open regardless of day/night!
    if (!hasRenderedGarden || changed) {
      renderGarden();
    }
    if (currentScreen === 'pond' && window.GlowPond) {
      window.GlowPond.setNight(isNight);
    }
    if (currentScreen === 'homes' && window.GlowHomes) {
      window.GlowHomes.setNight(isNight);
    }
  }

  function layoutParallaxWorld() {
    if (!gardenScene) return;
    var rect = gardenScene.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(220, rect.height || window.innerHeight);

    var isLandscape = viewW > viewH * 1.1;
    var worldSvg = gardenScene.querySelector('.garden-world-svg');
    var pondBtn = document.getElementById('hotspot-pond');
    var homesBtn = document.getElementById('hotspot-homes');

    // Exact viewBox framing:
    // Portrait (~3 screens wide to drag left & right)
    // Landscape (panoramic full garden — zero vertical clipping of sky, roofs, trees, pond, or plot!)
    var vbY = isLandscape ? 215 : 0;
    var vbH = isLandscape ? 510 : window.GlowArt.WORLD_H;
    var vbW = window.GlowArt.WORLD_W;

    if (worldSvg) {
      worldSvg.setAttribute('viewBox', '0 ' + vbY + ' ' + vbW + ' ' + vbH);
      worldSvg.setAttribute('preserveAspectRatio', isLandscape ? 'xMidYMid meet' : 'xMidYMax slice');
    }

    var naturalW = Math.round(viewH * (vbW / vbH));
    if (isLandscape) {
      worldWidth = Math.max(viewW, naturalW);
    } else {
      worldWidth = Math.max(naturalW, Math.round(viewW * 2.85));
    }

    // Keep Pond and Build home buttons pixel-glued right beneath their artwork in EVERY orientation!
    if (pondBtn) {
      pondBtn.style.left = ((window.GlowArt.POND_POS.x / vbW) * 100).toFixed(2) + '%';
      pondBtn.style.top = (((window.GlowArt.POND_POS.y + 62 - vbY) / vbH) * 100).toFixed(2) + '%';
    }
    if (homesBtn) {
      homesBtn.style.left = ((window.GlowArt.PLOT_POS.x / vbW) * 100).toFixed(2) + '%';
      homesBtn.style.top = (((window.GlowArt.PLOT_POS.y + 34 - vbY) / vbH) * 100).toFixed(2) + '%';
    }

    var oldRatio = maxCamX > 0 ? camX / maxCamX : 0.5;
    maxCamX = Math.max(0, worldWidth - viewW);

    if (dragHint) {
      dragHint.classList.toggle('hidden', maxCamX < 20);
    }

    layerNodes = gardenScene.querySelectorAll('.garden-layer');
    for (var i = 0; i < layerNodes.length; i++) {
      var node = layerNodes[i];
      var p = parseFloat(node.getAttribute('data-parallax')) || 1;
      if (node.classList.contains('layer-world')) {
        node.style.width = worldWidth + 'px';
      } else {
        node.style.width = Math.round(viewW + maxCamX * p + 24) + 'px';
      }
    }

    if (!cameraInitialized) {
      cameraInitialized = true;
      camX = maxCamX * 0.5; // Open centered nicely on the middle Pond!
    } else {
      camX = Math.max(0, Math.min(maxCamX, oldRatio * maxCamX));
    }
    applyCameraTransform();
  }

  function applyCameraTransform() {
    for (var i = 0; i < layerNodes.length; i++) {
      var node = layerNodes[i];
      var p = parseFloat(node.getAttribute('data-parallax')) || 1;
      var tx = -(camX * p);
      node.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, 0, 0)';
    }
  }

  function stopGlide() {
    if (glideRaf) {
      cancelAnimationFrame(glideRaf);
      glideRaf = null;
    }
  }

  function startGlide() {
    stopGlide();
    function step() {
      if (Math.abs(velocityX) < 0.35) {
        velocityX = 0;
        glideRaf = null;
        return;
      }
      camX += velocityX;
      velocityX *= 0.92;
      if (camX < 0) {
        camX = 0;
        velocityX = 0;
      } else if (camX > maxCamX) {
        camX = maxCamX;
        velocityX = 0;
      }
      applyCameraTransform();
      glideRaf = requestAnimationFrame(step);
    }
    glideRaf = requestAnimationFrame(step);
  }

  function bindGardenWorldEvents() {
    var hotspotPond = document.getElementById('hotspot-pond');
    var hotspotHomes = document.getElementById('hotspot-homes');

    if (hotspotPond) {
      hotspotPond.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        window.GlowAudio.playWaterChime(0.45, true);
        showScreen('pond', true);
      });
    }

    if (hotspotHomes) {
      hotspotHomes.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        window.GlowAudio.playWoodTap(0.5);
        showScreen('homes', true);
      });
    }

    // Bind playful tap reactions to flowers, trees, mushrooms, lanterns, visitors, and finished homes!
    var interactive = gardenScene.querySelectorAll('[data-tap]');
    for (var i = 0; i < interactive.length; i++) {
      interactive[i].addEventListener('click', onGardenObjectTap);
    }
  }

  function spawnGardenFx(kind, worldX, worldY) {
    var fxLayer = document.getElementById('garden-fx');
    if (!fxLayer) return;

    if (kind === 'tree') {
      var petalColors = ['#ffd9e6', '#fff2b3', '#b8f0a8', '#ffe3d1'];
      for (var p = 0; p < 8; p++) {
        var el = document.createElement('span');
        el.className = 'fx-petal';
        el.style.left = (worldX + (Math.random() - 0.5) * 34) + 'px';
        el.style.top = (worldY + (Math.random() - 0.5) * 20) + 'px';
        el.style.background = petalColors[p % petalColors.length];
        el.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 58) + 'px');
        el.style.setProperty('--dy', Math.round(54 + Math.random() * 48) + 'px');
        el.style.animationDelay = (p * 0.05) + 's';
        fxLayer.appendChild(el);
        setTimeout(removeNode, 1800, el);
      }
      return;
    }

    if (kind === 'visitor' || kind === 'home') {
      for (var h = 0; h < 3; h++) {
        var heart = document.createElement('span');
        heart.className = 'fx-heart';
        heart.textContent = '♥';
        heart.style.left = (worldX + (h - 1) * 16) + 'px';
        heart.style.top = (worldY - 12) + 'px';
        heart.style.setProperty('--dx', ((h - 1) * 14) + 'px');
        heart.style.animationDelay = (h * 0.08) + 's';
        fxLayer.appendChild(heart);
        setTimeout(removeNode, 1300, heart);
      }
      return;
    }

    // Soft glowing sparkles for flowers, mushrooms, and lanterns
    var sparkColors = kind === 'lantern'
      ? ['#fff6b8', '#ffd466', '#ffe699']
      : (kind === 'mushroom' ? ['#ffe3d6', '#fff8e0', '#f7b8cc'] : ['#fff8d6', '#ffb8d4', '#d8f7d0']);
    for (var s = 0; s < 6; s++) {
      var sp = document.createElement('span');
      sp.className = 'fx-sparkle';
      var ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.4;
      var dist = 24 + Math.random() * 22;
      sp.style.left = worldX + 'px';
      sp.style.top = worldY + 'px';
      sp.style.color = sparkColors[s % sparkColors.length];
      sp.style.background = sparkColors[s % sparkColors.length];
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 10) + 'px');
      fxLayer.appendChild(sp);
      setTimeout(removeNode, 950, sp);
    }
  }

  function removeNode(node) {
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function replayClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () {
      el.classList.remove(cls);
    }, ms);
  }

  function onGardenObjectTap(e) {
    if (didDrag) return;
    e.stopPropagation();
    var target = e.currentTarget;
    var kind = target.getAttribute('data-tap');
    window.GlowAudio.playGardenTap(kind);

    var worldLayer = gardenScene.querySelector('.layer-world');
    var rect = worldLayer ? worldLayer.getBoundingClientRect() : { left: 0, top: 0 };
    var wx = e.clientX - rect.left;
    var wy = e.clientY - rect.top;

    if (kind === 'tree') {
      replayClass(target.querySelector('.tree-shake-target'), 'react-shake', 650);
    } else if (kind === 'lantern') {
      replayClass(target.querySelector('.lantern-halo'), 'react-glow', 920);
      replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580);
    } else if (kind === 'mushroom') {
      replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580);
    } else {
      replayClass(target.querySelector('.tap-bounce-target'), 'react-bounce', 580);
    }

    spawnGardenFx(kind, wx, wy);
  }

  function renderGarden() {
    hasRenderedGarden = true;
    window.GlowArt.renderGardenScene(gardenScene, state, isNight);
    bindGardenWorldEvents();
    layoutParallaxWorld();
  }

  function panToZone(zone) {
    if (zone === 'homes') camX = 0;
    else if (zone === 'pond') camX = maxCamX * 0.5;
    else if (zone === 'right') camX = maxCamX;
    applyCameraTransform();
  }

  function showToast(message) {
    if (!gardenToast) return;
    if (toastTimer) clearTimeout(toastTimer);
    gardenToast.textContent = message;
    gardenToast.classList.remove('hidden');
    toastTimer = setTimeout(function () {
      gardenToast.classList.add('hidden');
    }, 2800);
  }

  function applyMuteUI() {
    window.GlowAudio.setMuted(state.muted);
    btnMute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
    btnMute.setAttribute('aria-label', state.muted ? 'Sound off' : 'Sound on');
    iconSoundOn.classList.toggle('hidden', state.muted);
    iconSoundOff.classList.toggle('hidden', !state.muted);
  }

  function toggleMute() {
    state.muted = !state.muted;
    window.GlowState.save(state);
    applyMuteUI();
    if (!state.muted) {
      window.GlowAudio.playSoftPop();
    }
  }

  function showScreen(target, pushHistory) {
    if (target === currentScreen) return;

    closeSettings();
    stopGlide();

    if (currentScreen === 'pond' && window.GlowPond) {
      window.GlowPond.stop();
    }
    if (currentScreen === 'homes' && window.GlowHomes) {
      window.GlowHomes.stop();
    }

    currentScreen = target;
    window.GlowAudio.setMood(target);

    var isGarden = target === 'garden';
    screenGarden.hidden = !isGarden;
    screenPond.hidden = target !== 'pond';
    screenHomes.hidden = target !== 'homes';

    screenGarden.classList.toggle('active', isGarden);
    screenPond.classList.toggle('active', target === 'pond');
    screenHomes.classList.toggle('active', target === 'homes');

    btnSettings.classList.toggle('hidden', !isGarden);
    btnBack.classList.toggle('hidden', isGarden);

    if (pushHistory && window.history && window.history.pushState) {
      try {
        window.history.pushState({ screen: target }, '', '#' + target);
      } catch (e) {}
    }

    if (target === 'garden') {
      renderGarden();
    } else if (target === 'pond' && window.GlowPond) {
      window.GlowPond.start(state, isNight, {
        onReward: function (item) {
          showToast('New ' + item.type + ' in your garden');
        }
      });
    } else if (target === 'homes' && window.GlowHomes) {
      window.GlowHomes.start(state, isNight, {
        onDone: function (visitor, isRedecorate) {
          var pretty = visitor.charAt(0).toUpperCase() + visitor.slice(1);
          showToast(isRedecorate ? pretty + ' home updated' : pretty + ' moved in');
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

  function closeSettings() {
    modalSettings.classList.add('hidden');
  }

  // Smooth horizontal drag & glide on the 3-screen garden (with clean drag-vs-tap guard!)
  if (gardenScene) {
    gardenScene.addEventListener('pointerdown', function (e) {
      if (currentScreen !== 'garden') return;
      stopGlide();
      dragging = true;
      didDrag = false;
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartCamX = camX;
      lastPointerX = e.clientX;
      lastPointerTime = performance.now();
      velocityX = 0;
    });

    gardenScene.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== dragPointerId) return;
      var dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 10) {
        didDrag = true;
        gardenScene.classList.add('dragging');
        if (!hintDismissed && dragHint) {
          hintDismissed = true;
          dragHint.classList.add('fade-out');
        }
      }
      if (!didDrag) return;

      var now = performance.now();
      var dt = Math.max(8, now - lastPointerTime);
      var stepDx = lastPointerX - e.clientX;
      velocityX = (stepDx / dt) * 16; // Smooth gliding speed per frame
      lastPointerX = e.clientX;
      lastPointerTime = now;

      camX = Math.max(0, Math.min(maxCamX, dragStartCamX - dx));
      applyCameraTransform();
    });

    function endDrag(e) {
      if (!dragging || (e && dragPointerId !== null && e.pointerId !== dragPointerId)) return;
      dragging = false;
      dragPointerId = null;
      gardenScene.classList.remove('dragging');
      if (didDrag) {
        startGlide();
        // Reset didDrag right after the click event loop finishes so buttons never fire from a drag
        setTimeout(function () {
          didDrag = false;
        }, 60);
      }
    }

    gardenScene.addEventListener('pointerup', endDrag);
    gardenScene.addEventListener('pointercancel', endDrag);
    gardenScene.addEventListener('pointerleave', endDrag);
  }

  // Re-layout cleanly on phone rotation / resize (portrait ↔ landscape)
  window.addEventListener('resize', function () {
    if (hasRenderedGarden) {
      layoutParallaxWorld();
    }
  });

  // Unlock soft nature audio on first gentle touch anywhere
  function handleFirstGesture() {
    if (!state.muted) {
      window.GlowAudio.unlock();
      window.GlowAudio.setMood(currentScreen);
    }
    document.removeEventListener('pointerdown', handleFirstGesture);
  }
  document.addEventListener('pointerdown', handleFirstGesture, { passive: true });

  // Persistent controls
  btnMute.addEventListener('click', toggleMute);
  btnSettings.addEventListener('click', openSettings);
  btnCloseSettings.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    closeSettings();
  });
  modalSettings.addEventListener('click', function (e) {
    if (e.target === modalSettings) closeSettings();
  });

  btnAskReset.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    settingsMain.classList.add('hidden');
    settingsConfirm.classList.remove('hidden');
  });

  btnCancelReset.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    settingsConfirm.classList.add('hidden');
    settingsMain.classList.remove('hidden');
  });

  btnConfirmReset.addEventListener('click', function () {
    state = window.GlowState.resetAll();
    closeSettings();
    renderGarden();
    panToZone('pond');
    window.GlowAudio.playSoftPop();
    showToast('Fresh garden ready');
  });

  btnBack.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    goBackToGarden();
  });

  // Android back button / swipe back gesture returns cleanly to the garden
  window.addEventListener('popstate', function (e) {
    var target = (e.state && e.state.screen) ? e.state.screen : 'garden';
    if (target !== 'pond' && target !== 'homes') target = 'garden';
    if (target !== currentScreen) showScreen(target, false);
  });

  if (window.history && window.history.replaceState) {
    try {
      window.history.replaceState({ screen: 'garden' }, '', '#garden');
    } catch (e) {}
  }

  // Initial paint — GUARANTEED on first open, refresh, day or night!
  applyMuteUI();
  window.GlowAudio.setMood('garden');
  applySkyTime();

  // Gently check phone clock every minute in case day turns to night (or vice versa)
  setInterval(applySkyTime, 60000);

  // Register Service Worker & quietly check for updates so phones with old versions always get fixes!
  if ('serviceWorker' in navigator) {
    var hadController = Boolean(navigator.serviceWorker.controller);
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () {});
    });
  }
})();
