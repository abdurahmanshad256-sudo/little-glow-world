/* Game 2: Homes for Little Visitors — snail, ladybird, hedgehog with suitcase & redecorating */
(function (global) {
  'use strict';

  var pickerEl = document.getElementById('visitor-picker');
  var backdropEl = document.getElementById('homes-backdrop');
  var houseWrap = document.getElementById('homes-house-wrap');
  var visitorWrap = document.getElementById('homes-visitor-wrap');
  var sparklesEl = document.getElementById('homes-sparkles');
  var choiceRow = document.getElementById('choice-row');
  var btnDone = document.getElementById('btn-home-done');
  var btnDoneLabel = document.getElementById('btn-home-done-label');
  var tabButtons = document.querySelectorAll('.part-tab');

  var LABELS = {
    roof:  ['Acorn', 'Leaf', 'Berry', 'Rainbow'],
    walls: ['Wood', 'Pebble', 'Cream'],
    door:  ['Arch', 'Round', 'Petal'],
    deco:  ['Pebbles', 'Flowers', 'Lantern']
  };

  var stateRef = null;
  var callbacks = null;
  var isNight = false;
  var isRedecorate = false;
  var currentVisitor = 'snail';
  var activePart = 'roof';
  var draft = { roof: null, walls: null, door: null, deco: null };
  var celebrating = false;
  var celebTimer = null;

  function initTabIcons() {
    var parts = ['roof', 'walls', 'door', 'deco'];
    for (var i = 0; i < parts.length; i++) {
      var el = document.getElementById('tab-icon-' + parts[i]);
      if (el) el.innerHTML = global.GlowArt.tabIconSVG(parts[i]);
    }
  }

  function burstSparkles(cx, cy, count) {
    if (!sparklesEl) return;
    var colors = ['#ffe17d', '#ffb3cc', '#b8f2e6', '#fff8d9', '#f7b267'];
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      dot.className = 'sparkle-piece';
      var angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      var dist = 42 + Math.random() * 58;
      dot.style.left = cx + '%';
      dot.style.top = cy + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
      sparklesEl.appendChild(dot);
      setTimeout(function (node) {
        if (node && node.parentNode) node.parentNode.removeChild(node);
      }, 950, dot);
    }
  }

  function renderVisitor(hasSuitcase, modeClass) {
    if (!visitorWrap) return;
    visitorWrap.innerHTML = global.GlowArt.visitorSVG(currentVisitor, hasSuitcase);
    visitorWrap.classList.remove('entering', 'celebrating');
    // Force reflow so animation replays cleanly
    void visitorWrap.offsetWidth;
    if (modeClass) visitorWrap.classList.add(modeClass);
  }

  function renderHouse(highlightPart) {
    if (!houseWrap) return;
    houseWrap.innerHTML = global.GlowArt.buildHouseSVG(draft, isNight, highlightPart || null);
  }

  function isComplete() {
    return (
      draft.roof !== null &&
      draft.walls !== null &&
      draft.door !== null &&
      draft.deco !== null
    );
  }

  function updateTabs() {
    for (var i = 0; i < tabButtons.length; i++) {
      var btn = tabButtons[i];
      var part = btn.getAttribute('data-part');
      var active = part === activePart;
      btn.classList.toggle('active', active);
      btn.classList.toggle('picked', draft[part] !== null);
      btn.classList.toggle('has-new', part === 'roof' && Boolean(stateRef && global.GlowState.isRewardNew(stateRef, 'roof')));
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }

    if (btnDone) {
      if (isComplete()) {
        btnDone.classList.remove('hidden');
        if (btnDoneLabel) {
          btnDoneLabel.textContent = isRedecorate ? 'Save home' : 'Place home';
        }
      } else {
        btnDone.classList.add('hidden');
      }
    }
  }

  function renderChoices() {
    if (!choiceRow) return;
    var hasRainbow = activePart === 'roof' && Boolean(stateRef && global.GlowState.hasReward(stateRef, 'roof'));
    var count = hasRainbow ? 4 : 3;
    choiceRow.classList.toggle('four-choices', hasRainbow);
    var html = '';
    var names = LABELS[activePart];
    for (var i = 0; i < count; i++) {
      var selected = draft[activePart] === i;
      var isNew = activePart === 'roof' && i === 3 && stateRef && global.GlowState.isRewardNew(stateRef, 'roof');
      html +=
        '<button type="button" class="choice-card' + (selected ? ' selected' : '') + (isNew ? ' has-new-badge' : '') + '" data-choice="' + i + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
          (isNew ? '<span class="new-badge">NEW</span>' : '') +
          global.GlowArt.partChoicePreviewSVG(activePart, i) +
          '<span>' + names[i] + '</span>' +
        '</button>';
    }
    choiceRow.innerHTML = html;

    var cards = choiceRow.querySelectorAll('.choice-card');
    for (var j = 0; j < cards.length; j++) {
      cards[j].addEventListener('click', onChoiceTap);
    }
  }

  function onChoiceTap(e) {
    if (celebrating) return;
    var choice = Number(e.currentTarget.getAttribute('data-choice'));
    draft[activePart] = choice;
    if (activePart === 'roof' && choice === 3 && stateRef) {
      global.GlowState.markRewardSeen(stateRef, 'roof');
    }
    global.GlowAudio.playWoodTap(0.25 + choice * 0.25);
    renderHouse(activePart);
    renderChoices();
    updateTabs();
    burstSparkles(52, 54, 9);
    // Give the visitor a happy little hop on every piece picked!
    if (visitorWrap) {
      visitorWrap.classList.remove('entering', 'hop', 'celebrating');
      void visitorWrap.offsetWidth;
      visitorWrap.classList.add('hop');
    }
  }

  function renderPicker() {
    if (!pickerEl) return;
    if (!isRedecorate) {
      pickerEl.classList.add('hidden');
      pickerEl.innerHTML = '';
      return;
    }

    var order = global.GlowState.VISITOR_ORDER;
    var html = '';
    for (var i = 0; i < order.length; i++) {
      var name = order[i];
      var selected = name === currentVisitor;
      html +=
        '<button type="button" class="visitor-chip' + (selected ? ' selected' : '') + '" data-visitor="' + name + '" aria-label="Redecorate ' + name + ' home">' +
          global.GlowArt.visitorSVG(name, false) +
        '</button>';
    }
    pickerEl.innerHTML = html;
    pickerEl.classList.remove('hidden');

    var chips = pickerEl.querySelectorAll('.visitor-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener('click', function (ev) {
        if (celebrating) return;
        var chosen = ev.currentTarget.getAttribute('data-visitor');
        if (chosen === currentVisitor) return;
        global.GlowAudio.playWoodTap(0.6);
        loadVisitor(chosen, true);
      });
    }
  }

  function loadVisitor(visitorName, redecorateMode) {
    currentVisitor = visitorName;
    isRedecorate = redecorateMode;
    activePart = 'roof';
    celebrating = false;

    if (redecorateMode && stateRef.homes[visitorName]) {
      var saved = stateRef.homes[visitorName];
      draft = {
        roof: saved.roof,
        walls: saved.walls,
        door: saved.door,
        deco: saved.deco
      };
    } else {
      draft = { roof: null, walls: null, door: null, deco: null };
    }

    renderPicker();
    renderHouse(null);
    renderVisitor(!redecorateMode, 'entering');
    renderChoices();
    updateTabs();
  }

  function finishHome() {
    if (celebrating || !isComplete()) return;
    celebrating = true;

    global.GlowState.setHome(stateRef, currentVisitor, draft);
    global.GlowAudio.playHouseTune();

    // Visitor celebrates joyfully without suitcase (home is ready!)
    renderVisitor(false, 'celebrating');
    burstSparkles(52, 48, 18);
    burstSparkles(26, 68, 12);

    if (btnDone) btnDone.classList.add('hidden');

    if (celebTimer) clearTimeout(celebTimer);
    celebTimer = setTimeout(function () {
      celebrating = false;
      if (callbacks && callbacks.onDone) {
        callbacks.onDone(currentVisitor, isRedecorate);
      }
    }, 1650);
  }

  // Hook tab clicks once
  for (var t = 0; t < tabButtons.length; t++) {
    tabButtons[t].addEventListener('click', function (ev) {
      if (celebrating) return;
      var part = ev.currentTarget.getAttribute('data-part');
      if (part === activePart) return;
      activePart = part;
      global.GlowAudio.playWoodTap();
      renderChoices();
      updateTabs();
    });
  }

  if (btnDone) {
    btnDone.addEventListener('click', finishHome);
  }

  initTabIcons();

  function start(state, nightMode, cb) {
    stateRef = state;
    isNight = Boolean(nightMode);
    callbacks = cb || null;
    celebrating = false;
    global.GlowArt.renderHomesBackdrop(backdropEl, isNight);

    var next = global.GlowState.getNextVisitor(state);
    if (next) {
      loadVisitor(next, false);
    } else {
      // All 3 already have homes — open in gentle redecorate mode
      loadVisitor('snail', true);
    }
  }

  function stop() {
    celebrating = false;
    if (celebTimer) {
      clearTimeout(celebTimer);
      celebTimer = null;
    }
    if (sparklesEl) sparklesEl.innerHTML = '';
  }

  function setNight(nightMode) {
    isNight = Boolean(nightMode);
    global.GlowArt.renderHomesBackdrop(backdropEl, isNight);
    renderHouse(null);
  }

  global.GlowHomes = {
    start: start,
    stop: stop,
    setNight: setNight
  };
})(window);
