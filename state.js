/* Local saving for Little Glow World — stays on the phone, no internet needed */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'little-glow-world-save-v1';
  var MAX_DECORATIONS = 20;
  var VISITOR_ORDER = ['snail', 'ladybird', 'hedgehog'];

  function defaultState() {
    return {
      muted: false,
      decorations: [], // { type: 'flower'|'mushroom'|'lantern', variant: 0|1|2, slot: 0..19 }
      homes: {
        snail: null,
        ladybird: null,
        hedgehog: null
      }
    };
  }

  function sanitizeHome(home) {
    if (!home || typeof home !== 'object') return null;
    var parts = ['roof', 'walls', 'door', 'deco'];
    var out = {};
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i];
      var v = home[k];
      if (typeof v !== 'number' || v < 0 || v > 2 || Math.floor(v) !== v) return null;
      out[k] = v;
    }
    return out;
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();

      var state = defaultState();
      state.muted = Boolean(parsed.muted);

      if (Array.isArray(parsed.decorations)) {
        var usedSlots = {};
        var clean = [];
        for (var i = 0; i < parsed.decorations.length && clean.length < MAX_DECORATIONS; i++) {
          var d = parsed.decorations[i];
          if (!d || (d.type !== 'flower' && d.type !== 'mushroom' && d.type !== 'lantern')) continue;
          var variant = (d.variant === 0 || d.variant === 1 || d.variant === 2) ? d.variant : 0;
          var slot = (typeof d.slot === 'number' && d.slot >= 0 && d.slot < MAX_DECORATIONS) ? Math.floor(d.slot) : i;
          while (usedSlots[slot] && slot < MAX_DECORATIONS) slot++;
          if (slot >= MAX_DECORATIONS) {
            for (var s = 0; s < MAX_DECORATIONS; s++) {
              if (!usedSlots[s]) { slot = s; break; }
            }
          }
          if (!usedSlots[slot]) {
            usedSlots[slot] = true;
            clean.push({ type: d.type, variant: variant, slot: slot });
          }
        }
        state.decorations = clean;
      }

      if (parsed.homes && typeof parsed.homes === 'object') {
        for (var vIdx = 0; vIdx < VISITOR_ORDER.length; vIdx++) {
          var name = VISITOR_ORDER[vIdx];
          state.homes[name] = sanitizeHome(parsed.homes[name]);
        }
      }
      return state;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota or private browsing errors gracefully
    }
  }

  function addDecoration(state) {
    if (state.decorations.length >= MAX_DECORATIONS) {
      return null;
    }
    var usedSlots = {};
    for (var i = 0; i < state.decorations.length; i++) {
      usedSlots[state.decorations[i].slot] = true;
    }
    var freeSlots = [];
    for (var s = 0; s < MAX_DECORATIONS; s++) {
      if (!usedSlots[s]) freeSlots.push(s);
    }
    if (freeSlots.length === 0) return null;

    var types = ['flower', 'mushroom', 'lantern'];
    // Gentle balance so the garden gets a lovely mix of all three
    var counts = { flower: 0, mushroom: 0, lantern: 0 };
    for (var j = 0; j < state.decorations.length; j++) {
      counts[state.decorations[j].type]++;
    }
    var minCount = Math.min(counts.flower, counts.mushroom, counts.lantern);
    var candidates = types.filter(function (t) { return counts[t] <= minCount + 1; });
    var type = candidates[Math.floor(Math.random() * candidates.length)];
    var variant = Math.floor(Math.random() * 3);
    var slot = freeSlots[0];

    var item = { type: type, variant: variant, slot: slot };
    state.decorations.push(item);
    saveState(state);
    return item;
  }

  function getNextVisitor(state) {
    for (var i = 0; i < VISITOR_ORDER.length; i++) {
      var v = VISITOR_ORDER[i];
      if (!state.homes[v]) return v;
    }
    return null;
  }

  function allHomesBuilt(state) {
    return getNextVisitor(state) === null;
  }

  function setHome(state, visitor, config) {
    var clean = sanitizeHome(config);
    if (!clean) return false;
    if (VISITOR_ORDER.indexOf(visitor) === -1) return false;
    state.homes[visitor] = clean;
    saveState(state);
    return true;
  }

  function resetAll() {
    var fresh = defaultState();
    // Preserve mute choice so resetting the garden doesn't surprise the user with sound
    var current = loadState();
    fresh.muted = current.muted;
    saveState(fresh);
    return fresh;
  }

  global.GlowState = {
    MAX_DECORATIONS: MAX_DECORATIONS,
    VISITOR_ORDER: VISITOR_ORDER,
    load: loadState,
    save: saveState,
    addDecoration: addDecoration,
    getNextVisitor: getNextVisitor,
    allHomesBuilt: allHomesBuilt,
    setHome: setHome,
    resetAll: resetAll
  };
})(window);
