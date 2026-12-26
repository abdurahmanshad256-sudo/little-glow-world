/* Main controller for Little Glow World — navigation, back gesture, clock sky, mute & reset */
(function () {
  'use strict';

  var state = window.GlowState.load();
  var currentScreen = 'garden';
  var isNight = false;
  var toastTimer = null;

  var screenGarden = document.getElementById('screen-garden');
  var screenPond = document.getElementById('screen-pond');
  var screenHomes = document.getElementById('screen-homes');

  var gardenScene = document.getElementById('garden-scene');
  var homesPillLabel = document.getElementById('homes-pill-label');
  var gardenToast = document.getElementById('garden-toast');

  var btnSettings = document.getElementById('btn-settings');
  var btnBack = document.getElementById('btn-back');
  var btnMute = document.getElementById('btn-mute');
  var iconSoundOn = document.getElementById('icon-sound-on');
  var iconSoundOff = document.getElementById('icon-sound-off');

  var hotspotPond = document.getElementById('hotspot-pond');
  var hotspotHomes = document.getElementById('hotspot-homes');

  var modalSettings = document.getElementById('modal-settings');
  var settingsMain = document.getElementById('settings-main');
  var settingsConfirm = document.getElementById('settings-confirm');
  var btnAskReset = document.getElementById('btn-ask-reset');
  var btnCloseSettings = document.getElementById('btn-close-settings');
  var btnConfirmReset = document.getElementById('btn-confirm-reset');
  var btnCancelReset = document.getElementById('btn-cancel-reset');

  var metaTheme = document.getElementById('meta-theme-color');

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
      metaTheme.setAttribute('content', isNight ? '#1f2f4d' : '#92d0ea');
    }
    window.GlowAudio.setNightMode(isNight);

    if (changed || !gardenScene.innerHTML) {
      renderGarden();
    }
    if (currentScreen === 'pond' && window.GlowPond) {
      window.GlowPond.setNight(isNight);
    }
    if (currentScreen === 'homes' && window.GlowHomes) {
      window.GlowHomes.setNight(isNight);
    }
  }

  function renderGarden() {
    window.GlowArt.renderGardenScene(gardenScene, state, isNight);
    if (window.GlowState.allHomesBuilt(state)) {
      homesPillLabel.textContent = 'Homes';
    } else {
      homesPillLabel.textContent = 'Build home';
    }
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

    // Close settings modal if open
    closeSettings();

    // Pause leaving game
    if (currentScreen === 'pond' && window.GlowPond) {
      window.GlowPond.stop();
    }
    if (currentScreen === 'homes' && window.GlowHomes) {
      window.GlowHomes.stop();
    }

    currentScreen = target;

    var isGarden = target === 'garden';
    screenGarden.hidden = !isGarden;
    screenPond.hidden = target !== 'pond';
    screenHomes.hidden = target !== 'homes';

    // Let CSS transitions kick in smoothly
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
          var label = item.type === 'lantern' ? 'lantern' : item.type;
          showToast('New ' + label + ' in your garden');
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

  // Unlock soft nature audio on first gentle touch anywhere
  function handleFirstGesture() {
    if (!state.muted) {
      window.GlowAudio.unlock();
    }
    document.removeEventListener('pointerdown', handleFirstGesture);
  }
  document.addEventListener('pointerdown', handleFirstGesture, { passive: true });

  // Events
  btnMute.addEventListener('click', function () {
    toggleMute();
  });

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
    window.GlowAudio.playSoftPop();
    showToast('Fresh garden ready');
  });

  btnBack.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    goBackToGarden();
  });

  hotspotPond.addEventListener('click', function () {
    window.GlowAudio.playWaterChime(0.45);
    showScreen('pond', true);
  });

  hotspotHomes.addEventListener('click', function () {
    window.GlowAudio.playSoftPop();
    showScreen('homes', true);
  });

  // Android back button / swipe back gesture returns cleanly to the garden
  window.addEventListener('popstate', function (e) {
    var target = (e.state && e.state.screen) ? e.state.screen : 'garden';
    if (target !== 'pond' && target !== 'homes') {
      target = 'garden';
    }
    if (target !== currentScreen) {
      showScreen(target, false);
    }
  });

  // Seed initial history entry as garden so back gesture returns cleanly
  if (window.history && window.history.replaceState) {
    try {
      window.history.replaceState({ screen: 'garden' }, '', '#garden');
    } catch (e) {}
  }

  // Initial paint
  applyMuteUI();
  applySkyTime();

  // Gently check phone clock every minute in case day turns to night (or vice versa)
  setInterval(applySkyTime, 60000);

  // Register Service Worker for offline use after the first visit
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
