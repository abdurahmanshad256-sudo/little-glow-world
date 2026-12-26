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

  var REWARD_MILESTONES = [
    { id: 'fish',     drops: 5,  title: 'Golden fish',      where: 'Pond' },
    { id: 'roof',     drops: 10, title: 'Rainbow roof',     where: 'Homes' },
    { id: 'galaxy',   drops: 20, title: 'Galaxy paint',     where: 'Pottery' },
    { id: 'marble',   drops: 30, title: 'Golden marble',    where: 'Sky Path' },
    { id: 'festival', drops: 45, title: 'Lantern festival', where: 'Garden' }
  ];

  // In-memory queue of drops earned inside a game so they fly into the Magic Tree when returning to the garden
  var pendingFlight = { drops: 0, unlocked: [] };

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
      skySlots: [null, null, null], // 3 Free Build saved paths
      glowDrops: 0,
      glowMigrated: false,
      glowCredits: {
        pondRounds: 0,
        homes: { snail: false, ladybird: false, hedgehog: false },
        potsBaked: 0,
        potteryStars: {},
        skyStars: {}
      },
      rewardsSeen: {},
      festivalOn: false,
      skyUseGoldMarble: false
    };
  }

  function sanitizeHome(home) {
    if (!home || typeof home !== 'object') return null;
    var parts = ['roof', 'walls', 'door', 'deco'];
    var out = {};
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i];
      var v = home[k];
      var maxV = k === 'roof' ? 3 : 2;
      if (typeof v !== 'number' || v < 0 || v > maxV || Math.floor(v) !== v) return null;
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
      var rawCol = Array.isArray(pot.bands) ? pot.bands[b] : null;
      var col = (rawCol === 'galaxy' || (typeof rawCol === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawCol)))
        ? rawCol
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

      if (parsed.rewardsSeen && typeof parsed.rewardsSeen === 'object') {
        var rKeys = Object.keys(parsed.rewardsSeen);
        for (var rk = 0; rk < rKeys.length; rk++) {
          if (parsed.rewardsSeen[rKeys[rk]]) state.rewardsSeen[rKeys[rk]] = true;
        }
      }
      state.festivalOn = Boolean(parsed.festivalOn);
      state.skyUseGoldMarble = Boolean(parsed.skyUseGoldMarble);

      // Load existing glow drops progress OR run a one-time migration from already-saved games!
      if (parsed.glowMigrated) {
        state.glowMigrated = true;
        state.glowDrops = Math.max(0, Math.floor(Number(parsed.glowDrops) || 0));
        if (parsed.glowCredits && typeof parsed.glowCredits === 'object') {
          var gc = parsed.glowCredits;
          state.glowCredits.pondRounds = Math.max(0, Math.floor(Number(gc.pondRounds) || 0));
          state.glowCredits.potsBaked = Math.max(0, Math.min(10, Math.floor(Number(gc.potsBaked) || 0)));
          if (gc.homes && typeof gc.homes === 'object') {
            for (var vh = 0; vh < VISITOR_ORDER.length; vh++) {
              state.glowCredits.homes[VISITOR_ORDER[vh]] = Boolean(gc.homes[VISITOR_ORDER[vh]]);
            }
          }
          if (gc.potteryStars && typeof gc.potteryStars === 'object') {
            var pk = Object.keys(gc.potteryStars);
            for (var pi = 0; pi < pk.length; pi++) {
              state.glowCredits.potteryStars[pk[pi]] = Math.max(0, Math.min(3, Math.floor(Number(gc.potteryStars[pk[pi]]) || 0)));
            }
          }
          if (gc.skyStars && typeof gc.skyStars === 'object') {
            var sk2 = Object.keys(gc.skyStars);
            for (var si = 0; si < sk2.length; si++) {
              state.glowCredits.skyStars[sk2[si]] = Math.max(0, Math.min(3, Math.floor(Number(gc.skyStars[sk2[si]]) || 0)));
            }
          }
        }
      } else {
        // Count already-saved progress ONCE ONLY (never double-counted on later opens!)
        var total = 0;
        var pondCount = state.decorations.length;
        total += pondCount;
        state.glowCredits.pondRounds = pondCount;

        for (var mv = 0; mv < VISITOR_ORDER.length; mv++) {
          var vn = VISITOR_ORDER[mv];
          if (state.homes[vn]) {
            total += 2;
            state.glowCredits.homes[vn] = true;
          }
        }

        var bakedCount = Math.min(10, state.pots.length);
        total += bakedCount;
        state.glowCredits.potsBaked = bakedCount;

        var psk = Object.keys(state.potteryStars);
        for (var mp = 0; mp < psk.length; mp++) {
          var pv = state.potteryStars[psk[mp]];
          total += pv;
          state.glowCredits.potteryStars[psk[mp]] = pv;
        }

        var ssk = Object.keys(state.skyStars);
        for (var ms = 0; ms < ssk.length; ms++) {
          var sv2 = state.skyStars[ssk[ms]];
          total += sv2;
          state.glowCredits.skyStars[ssk[ms]] = sv2;
        }

        state.glowDrops = total;
        state.glowMigrated = true;
        saveState(state);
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

  function earnDrops(state, amount) {
    var add = Math.max(0, Math.floor(Number(amount) || 0));
    if (add <= 0) return { earned: 0, unlocked: [] };
    var before = state.glowDrops || 0;
    state.glowDrops = before + add;
    var newly = [];
    for (var i = 0; i < REWARD_MILESTONES.length; i++) {
      var m = REWARD_MILESTONES[i];
      if (before < m.drops && state.glowDrops >= m.drops) {
        newly.push(m);
      }
    }
    pendingFlight.drops += add;
    for (var u = 0; u < newly.length; u++) {
      if (pendingFlight.unlocked.indexOf(newly[u].id) === -1) {
        pendingFlight.unlocked.push(newly[u].id);
      }
    }
    return { earned: add, unlocked: newly };
  }

  function recordPondRound(state) {
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    state.glowCredits.pondRounds = (state.glowCredits.pondRounds || 0) + 1;
    var res = earnDrops(state, 1);
    saveState(state);
    return res;
  }

  function getMilestone(id) {
    for (var i = 0; i < REWARD_MILESTONES.length; i++) {
      if (REWARD_MILESTONES[i].id === id) return REWARD_MILESTONES[i];
    }
    return null;
  }

  function hasReward(state, id) {
    var m = getMilestone(id);
    return Boolean(m && state && (state.glowDrops || 0) >= m.drops);
  }

  function isRewardNew(state, id) {
    return hasReward(state, id) && !(state.rewardsSeen && state.rewardsSeen[id]);
  }

  function markRewardSeen(state, id) {
    if (!state || !hasReward(state, id)) return;
    if (!state.rewardsSeen) state.rewardsSeen = {};
    if (!state.rewardsSeen[id]) {
      state.rewardsSeen[id] = true;
      saveState(state);
    }
  }

  function getTreeStage(drops) {
    var d = Math.max(0, Number(drops) || 0);
    if (d >= 45) return 5;
    if (d >= 30) return 4;
    if (d >= 20) return 3;
    if (d >= 10) return 2;
    if (d >= 5) return 1;
    return 0;
  }

  function getNextMilestone(drops) {
    var d = Math.max(0, Number(drops) || 0);
    for (var i = 0; i < REWARD_MILESTONES.length; i++) {
      if (d < REWARD_MILESTONES[i].drops) return REWARD_MILESTONES[i];
    }
    return null;
  }

  function takePendingFlight() {
    var out = { drops: pendingFlight.drops, unlocked: pendingFlight.unlocked.slice() };
    pendingFlight.drops = 0;
    pendingFlight.unlocked = [];
    return out;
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
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    var dropGain = 0;
    if ((state.glowCredits.potsBaked || 0) < 10) {
      state.glowCredits.potsBaked = (state.glowCredits.potsBaked || 0) + 1;
      dropGain += 1;
    }
    if (clean.shapeId && clean.stars > 0) {
      var prev = state.potteryStars[clean.shapeId] || 0;
      if (clean.stars > prev) {
        state.potteryStars[clean.shapeId] = clean.stars;
      }
      var prevCred = state.glowCredits.potteryStars[clean.shapeId] || 0;
      if (clean.stars > prevCred) {
        dropGain += (clean.stars - prevCred);
        state.glowCredits.potteryStars[clean.shapeId] = clean.stars;
      }
    }
    if (dropGain > 0) earnDrops(state, dropGain);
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
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    if (!state.glowCredits.homes[visitor]) {
      state.glowCredits.homes[visitor] = true;
      earnDrops(state, 2);
    }
    saveState(state);
    return true;
  }

  function setSkyStars(state, levelNum, stars) {
    var key = String(levelNum);
    if (!/^[1-8]$/.test(key)) return false;
    var val = Math.max(0, Math.min(3, Math.floor(Number(stars) || 0)));
    if (val <= 0) return false;
    if (!state.skyStars || typeof state.skyStars !== 'object') state.skyStars = {};
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    var prev = state.skyStars[key] || 0;
    var prevCred = state.glowCredits.skyStars[key] || 0;
    var improved = false;
    if (val > prev) {
      state.skyStars[key] = val;
      improved = true;
    }
    if (val > prevCred) {
      earnDrops(state, val - prevCred);
      state.glowCredits.skyStars[key] = val;
      improved = true;
    }
    if (improved) saveState(state);
    return improved;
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
    fresh.glowMigrated = true;
    var current = loadState();
    fresh.muted = current.muted;
    pendingFlight.drops = 0;
    pendingFlight.unlocked = [];
    saveState(fresh);
    return fresh;
  }

  global.GlowState = {
    MAX_DECORATIONS: MAX_DECORATIONS,
    MAX_POTS: MAX_POTS,
    SKY_SLOTS: SKY_SLOTS,
    VISITOR_ORDER: VISITOR_ORDER,
    REWARD_MILESTONES: REWARD_MILESTONES,
    load: loadState,
    save: saveState,
    addDecoration: addDecoration,
    recordPondRound: recordPondRound,
    addPot: addPot,
    getNextVisitor: getNextVisitor,
    allHomesBuilt: allHomesBuilt,
    setHome: setHome,
    setSkyStars: setSkyStars,
    saveSkySlot: saveSkySlot,
    hasReward: hasReward,
    isRewardNew: isRewardNew,
    markRewardSeen: markRewardSeen,
    getMilestone: getMilestone,
    getTreeStage: getTreeStage,
    getNextMilestone: getNextMilestone,
    takePendingFlight: takePendingFlight,
    resetAll: resetAll
  };
})(window);
