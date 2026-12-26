/* Local saving for Little Glow World — stays on the phone, no internet needed */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'little-glow-world-save-v1';
  var MAX_DECORATIONS = 20;
  var MAX_POTS = 12;
  var VISITOR_ORDER = ['snail', 'ladybird', 'hedgehog'];
  var VALID_PATTERNS = ['none', 'stripes', 'dots', 'waves', 'zig'];
  var VALID_SKY_PIECES = ['windmill', 'bell', 'cloud', 'tunnel'];
  var SKY_SLOTS = 3;

  function defaultState() {
    return {
      muted: false,
      decorations: [], // { type: 'flower'|'mushroom'|'lantern', variant: 0|1|2, slot: 0..19 }
      homes: {
        snail: null,
        ladybird: null,
        hedgehog: null
      },
      pots: [],        // newest 12 finished pots for the garden shelf
      potteryStars: {}, // { shapeId: 1|2|3 }
      skyStars: {},     // { '1'..'8': 1|2|3 }
      skySlots: [null, null, null] // 3 Free Build saved paths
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

  function sanitizePot(pot) {
    if (!pot || typeof pot !== 'object') return null;
    if (!Array.isArray(pot.radii) || pot.radii.length !== 14) return null;
    var radii = [];
    for (var i = 0; i < 14; i++) {
      var r = Number(pot.radii[i]);
      if (!isFinite(r)) return null;
      radii.push(Math.max(0.24, Math.min(0.95, r)));
    }
    var height = Number(pot.height);
    if (!isFinite(height)) height = 1.0;
    height = Math.max(0.62, Math.min(1.32, height));

    var bands = [];
    for (var b = 0; b < 14; b++) {
      var col = (Array.isArray(pot.bands) && typeof pot.bands[b] === 'string' && /^#[0-9a-fA-F]{6}$/.test(pot.bands[b]))
        ? pot.bands[b]
        : '#c87d55';
      bands.push(col);
    }
    var pattern = VALID_PATTERNS.indexOf(pot.pattern) >= 0 ? pot.pattern : 'none';
    var finish = pot.finish === 'glossy' ? 'glossy' : 'matte';
    var shapeId = (typeof pot.shapeId === 'string' && pot.shapeId.length < 24) ? pot.shapeId : null;
    var stars = (typeof pot.stars === 'number' && pot.stars >= 1 && pot.stars <= 3) ? Math.floor(pot.stars) : 0;

    return {
      radii: radii,
      height: height,
      bands: bands,
      pattern: pattern,
      finish: finish,
      shapeId: shapeId,
      stars: stars
    };
  }

  function sanitizeSkySlot(slot) {
    if (!slot || typeof slot !== 'object') return null;
    var rails = [];
    if (Array.isArray(slot.rails)) {
      for (var r = 0; r < slot.rails.length && rails.length < 40; r++) {
        var rawPts = slot.rails[r];
        if (!Array.isArray(rawPts) || rawPts.length < 2) continue;
        var pts = [];
        for (var i = 0; i < rawPts.length && pts.length < 320; i++) {
          var p = rawPts[i];
          if (!Array.isArray(p) || p.length < 2) continue;
          var x = Number(p[0]), y = Number(p[1]);
          if (!isFinite(x) || !isFinite(y)) continue;
          pts.push([Math.round(Math.max(-200, Math.min(3000, x))), Math.round(Math.max(-200, Math.min(1600, y)))]);
        }
        if (pts.length >= 2) rails.push(pts);
      }
    }
    var pieces = [];
    if (Array.isArray(slot.pieces)) {
      for (var k = 0; k < slot.pieces.length && pieces.length < 36; k++) {
        var pc = slot.pieces[k];
        if (!pc || VALID_SKY_PIECES.indexOf(pc.type) === -1) continue;
        var px = Number(pc.x), py = Number(pc.y), pdir = Number(pc.dir);
        if (!isFinite(px) || !isFinite(py)) continue;
        if (!isFinite(pdir)) pdir = 0;
        pieces.push({
          type: pc.type,
          x: Math.round(Math.max(40, Math.min(2560, px))),
          y: Math.round(Math.max(40, Math.min(1160, py))),
          dir: pdir
        });
      }
    }
    if (rails.length === 0 && pieces.length === 0) return null;
    return { rails: rails, pieces: pieces };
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

      if (Array.isArray(parsed.pots)) {
        var cleanPots = [];
        for (var p = 0; p < parsed.pots.length; p++) {
          var cp = sanitizePot(parsed.pots[p]);
          if (cp) cleanPots.push(cp);
        }
        state.pots = cleanPots.slice(-MAX_POTS);
      }

      if (parsed.potteryStars && typeof parsed.potteryStars === 'object') {
        var keys = Object.keys(parsed.potteryStars);
        for (var k = 0; k < keys.length; k++) {
          var sv = parsed.potteryStars[keys[k]];
          if (typeof sv === 'number' && sv >= 1 && sv <= 3) {
            state.potteryStars[keys[k]] = Math.floor(sv);
          }
        }
      }

      if (parsed.skyStars && typeof parsed.skyStars === 'object') {
        var sKeys = Object.keys(parsed.skyStars);
        for (var sk = 0; sk < sKeys.length; sk++) {
          var lsv = parsed.skyStars[sKeys[sk]];
          if (/^[1-8]$/.test(sKeys[sk]) && typeof lsv === 'number' && lsv >= 1 && lsv <= 3) {
            state.skyStars[sKeys[sk]] = Math.floor(lsv);
          }
        }
      }

      if (Array.isArray(parsed.skySlots)) {
        for (var sl = 0; sl < SKY_SLOTS; sl++) {
          state.skySlots[sl] = sanitizeSkySlot(parsed.skySlots[sl]);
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

  function addPot(state, pot) {
    var clean = sanitizePot(pot);
    if (!clean) return null;
    if (!Array.isArray(state.pots)) state.pots = [];
    state.pots.push(clean);
    if (state.pots.length > MAX_POTS) {
      state.pots = state.pots.slice(state.pots.length - MAX_POTS);
    }
    if (clean.shapeId && clean.stars > 0) {
      var prev = state.potteryStars[clean.shapeId] || 0;
      if (clean.stars > prev) {
        state.potteryStars[clean.shapeId] = clean.stars;
      }
    }
    saveState(state);
    return clean;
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

  function setSkyStars(state, levelNum, stars) {
    var key = String(levelNum);
    if (!/^[1-8]$/.test(key)) return false;
    var val = Math.max(0, Math.min(3, Math.floor(Number(stars) || 0)));
    if (val <= 0) return false;
    if (!state.skyStars || typeof state.skyStars !== 'object') state.skyStars = {};
    var prev = state.skyStars[key] || 0;
    if (val > prev) {
      state.skyStars[key] = val;
      saveState(state);
      return true;
    }
    return false;
  }

  function saveSkySlot(state, slotIndex, data) {
    if (slotIndex < 0 || slotIndex >= SKY_SLOTS) return false;
    if (!Array.isArray(state.skySlots)) state.skySlots = [null, null, null];
    var clean = data ? sanitizeSkySlot(data) : null;
    state.skySlots[slotIndex] = clean;
    saveState(state);
    return true;
  }

  function resetAll() {
    var fresh = defaultState();
    var current = loadState();
    fresh.muted = current.muted;
    saveState(fresh);
    return fresh;
  }

  global.GlowState = {
    MAX_DECORATIONS: MAX_DECORATIONS,
    MAX_POTS: MAX_POTS,
    SKY_SLOTS: SKY_SLOTS,
    VISITOR_ORDER: VISITOR_ORDER,
    load: loadState,
    save: saveState,
    addDecoration: addDecoration,
    addPot: addPot,
    getNextVisitor: getNextVisitor,
    allHomesBuilt: allHomesBuilt,
    setHome: setHome,
    setSkyStars: setSkyStars,
    saveSkySlot: saveSkySlot,
    resetAll: resetAll
  };
})(window);
