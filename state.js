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
  var MAX_MY_FISH = 6;
  var MAX_CAKES = 8;
  var VALID_CAKE_SHAPES = ['round', 'heart', 'square'];
  var VALID_PIPE_TYPES = ['swirl', 'line', 'dot'];
  var VALID_TOPPINGS = ['strawberry', 'blueberry', 'cherry', 'blossom', 'daisy', 'sprinkles', 'candle'];
  var VALID_TIME_MODES = ['auto', 'dawn', 'day', 'sunset', 'night'];
  var VALID_HOME_OUT_TYPES = ['block', 'roof_acorn', 'roof_leaf', 'roof_berry', 'roof_rainbow', 'door_arch', 'door_round', 'door_petal', 'window_round', 'window_square', 'chimney'];
  var VALID_HOME_IN_TYPES = ['bed', 'chair', 'table', 'lamp', 'rug', 'plant'];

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
      timeMode: 'auto', // 'auto' | 'dawn' | 'day' | 'sunset' | 'night'
      volumes: {
        nature: 0.85,
        sfx: 0.85,
        music: 0.85
      },
      decorations: [], // { type: 'flower'|'mushroom'|'lantern', variant: 0|1|2, slot: 0..19 }
      homes: {
        snail: null,
        ladybird: null,
        hedgehog: null
      },
      homeCustom: {
        snail: null,
        ladybird: null,
        hedgehog: null
      },
      homeRooms: {
        snail: null,
        ladybird: null,
        hedgehog: null
      },
      pots: [],        // newest 12 finished pots for the garden shelf
      potteryStars: {}, // { shapeId: 1|2|3 }
      skyStars: {},     // { '1'..'8': 1|2|3 }
      skySlots: [null, null, null], // 3 Free Build saved paths
      ducklingStars: {}, // { '1'..'8': 1|2|3 }
      cakes: [],         // newest 8 finished cakes for the bakery counter
      cakeStars: {},     // { '1'..'8': 1|2|3 }
      cakeDraft: null,   // auto-saved unfinished cake
      myFish: [],        // up to 6 player-painted fish { id, body, shade, spots, feeds, stage }
      hintsSeen: {},     // { duckling, myfish, homeOut, homeIn, cake }
      glowDrops: 0,
      glowMigrated: false,
      glowCredits: {
        pondRounds: 0,
        homes: { snail: false, ladybird: false, hedgehog: false },
        potsBaked: 0,
        potteryStars: {},
        skyStars: {},
        ducklingStars: {},
        cakeStars: {}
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

  function sanitizeHex(val, fallback) {
    return (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val)) ? val : fallback;
  }

  function sanitizeMyFish(f) {
    if (!f || typeof f !== 'object') return null;
    var id = (typeof f.id === 'string' && f.id.length > 0 && f.id.length < 32) ? f.id : ('f' + Math.floor(Math.random() * 1e9));
    var body = sanitizeHex(f.body, '#ff9c5e');
    var shade = sanitizeHex(f.shade, '#cc5e2c');
    var feeds = Math.max(0, Math.min(999, Math.floor(Number(f.feeds) || 0)));
    var stage = feeds >= 6 ? 3 : (feeds >= 3 ? 2 : 1);
    var spots = [];
    if (Array.isArray(f.spots)) {
      for (var i = 0; i < f.spots.length && spots.length < 28; i++) {
        var sp = f.spots[i];
        if (!sp || typeof sp !== 'object') continue;
        var sx = Number(sp.x), sy = Number(sp.y), sr = Number(sp.r);
        if (!isFinite(sx) || !isFinite(sy)) continue;
        spots.push({
          x: Math.max(-0.9, Math.min(0.9, sx)),
          y: Math.max(-0.46, Math.min(0.46, sy)),
          r: isFinite(sr) ? Math.max(0.05, Math.min(0.24, sr)) : 0.12,
          c: sanitizeHex(sp.c, '#fff6dc')
        });
      }
    }
    return { id: id, body: body, shade: shade, spots: spots, feeds: feeds, stage: stage };
  }

  function sanitizeHomeCustom(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return null;
    var items = [];
    for (var i = 0; i < data.items.length && items.length < 28; i++) {
      var it = data.items[i];
      if (!it || VALID_HOME_OUT_TYPES.indexOf(it.type) === -1) continue;
      var col = Math.max(0, Math.min(5, Math.round(Number(it.col) || 0)));
      var row = Math.max(0, Math.min(4, Math.round(Number(it.row) || 0)));
      items.push({
        type: it.type,
        col: col,
        row: row,
        color: sanitizeHex(it.color, it.type === 'block' ? '#f3e5c7' : (it.type.indexOf('roof') === 0 ? '#de6d67' : '#a87046'))
      });
    }
    if (items.length === 0) {
      return data.cleared ? { items: [], cleared: true } : null;
    }
    return { items: items };
  }

  function sanitizeHomeRoom(data) {
    if (!data || typeof data !== 'object') return null;
    var wallColor = sanitizeHex(data.wallColor, '#f7ebd5');
    var floorColor = sanitizeHex(data.floorColor, '#c79260');
    var items = [];
    if (Array.isArray(data.items)) {
      for (var i = 0; i < data.items.length && items.length < 20; i++) {
        var it = data.items[i];
        if (!it || VALID_HOME_IN_TYPES.indexOf(it.type) === -1) continue;
        var nx = Number(it.x), ny = Number(it.y);
        if (!isFinite(nx) || !isFinite(ny)) continue;
        items.push({
          type: it.type,
          x: Math.max(0.08, Math.min(0.92, nx)),
          y: Math.max(0.32, Math.min(0.90, ny)),
          color: sanitizeHex(it.color, '#d88c72')
        });
      }
    }
    return { wallColor: wallColor, floorColor: floorColor, items: items };
  }

  function sanitizeCake(c) {
    if (!c || typeof c !== 'object') return null;
    var shape = VALID_CAKE_SHAPES.indexOf(c.shape) >= 0 ? c.shape : 'round';
    var layers = Math.max(1, Math.min(3, Math.round(Number(c.layers) || 1)));
    var sponge = sanitizeHex(c.sponge, '#f6d89e');
    var cream = sanitizeHex(c.cream, '#fffaf0');
    var creamCov = Number(c.creamCov);
    if (!isFinite(creamCov)) creamCov = 0;
    creamCov = Math.max(0, Math.min(1, creamCov));

    var creamBlobs = [];
    if (Array.isArray(c.creamBlobs)) {
      for (var cb = 0; cb < c.creamBlobs.length && creamBlobs.length < 90; cb++) {
        var b = c.creamBlobs[cb];
        if (!b || typeof b !== 'object') continue;
        var bx = Number(b.x), by = Number(b.y), br = Number(b.r);
        if (!isFinite(bx) || !isFinite(by)) continue;
        creamBlobs.push({
          x: Math.max(-1.05, Math.min(1.05, bx)),
          y: Math.max(-1.05, Math.min(1.05, by)),
          r: isFinite(br) ? Math.max(0.12, Math.min(0.45, br)) : 0.24,
          c: sanitizeHex(b.c, cream)
        });
      }
    }

    var pipes = [];
    if (Array.isArray(c.pipes)) {
      for (var p = 0; p < c.pipes.length && pipes.length < 60; p++) {
        var pp = c.pipes[p];
        if (!pp || VALID_PIPE_TYPES.indexOf(pp.type) === -1) continue;
        var pcol = sanitizeHex(pp.c, cream);
        if (pp.type === 'line' && Array.isArray(pp.pts)) {
          var pts = [];
          for (var pi = 0; pi < pp.pts.length && pts.length < 80; pi++) {
            var pt = pp.pts[pi];
            if (!Array.isArray(pt) || pt.length < 2) continue;
            var lx = Number(pt[0]), ly = Number(pt[1]);
            if (!isFinite(lx) || !isFinite(ly)) continue;
            pts.push([
              Math.round(Math.max(-1.05, Math.min(1.05, lx)) * 100) / 100,
              Math.round(Math.max(-1.05, Math.min(1.05, ly)) * 100) / 100
            ]);
          }
          if (pts.length >= 2) pipes.push({ type: 'line', c: pcol, pts: pts });
        } else {
          var px = Number(pp.x), py = Number(pp.y);
          if (!isFinite(px) || !isFinite(py)) continue;
          pipes.push({
            type: pp.type,
            c: pcol,
            x: Math.round(Math.max(-1.05, Math.min(1.05, px)) * 100) / 100,
            y: Math.round(Math.max(-1.05, Math.min(1.05, py)) * 100) / 100
          });
        }
      }
    }

    var toppings = [];
    if (Array.isArray(c.toppings)) {
      for (var t = 0; t < c.toppings.length && toppings.length < 48; t++) {
        var tp = c.toppings[t];
        if (!tp || VALID_TOPPINGS.indexOf(tp.type) === -1) continue;
        var tx = Number(tp.x), ty = Number(tp.y);
        if (!isFinite(tx) || !isFinite(ty)) continue;
        var obj = {
          type: tp.type,
          x: Math.round(Math.max(-1.0, Math.min(1.0, tx)) * 100) / 100,
          y: Math.round(Math.max(-1.0, Math.min(1.0, ty)) * 100) / 100
        };
        if (tp.type === 'candle') obj.lit = Boolean(tp.lit);
        if (tp.col) obj.col = sanitizeHex(tp.col, '#ff7ba0');
        toppings.push(obj);
      }
    }

    var orderId = (typeof c.orderId === 'number' && c.orderId >= 1 && c.orderId <= 8) ? Math.floor(c.orderId) : 0;
    var stars = (typeof c.stars === 'number' && c.stars >= 1 && c.stars <= 3) ? Math.floor(c.stars) : 0;

    return {
      shape: shape,
      layers: layers,
      sponge: sponge,
      cream: cream,
      creamCov: Math.round(creamCov * 100) / 100,
      creamBlobs: creamBlobs,
      pipes: pipes,
      toppings: toppings,
      orderId: orderId,
      stars: stars
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();

      var state = defaultState();
      state.muted = Boolean(parsed.muted);
      state.timeMode = VALID_TIME_MODES.indexOf(parsed.timeMode) >= 0 ? parsed.timeMode : 'auto';
      if (parsed.volumes && typeof parsed.volumes === 'object') {
        var clampVol = function (v, def) {
          var n = Number(v);
          return isFinite(n) ? Math.max(0, Math.min(1, n)) : def;
        };
        state.volumes = {
          nature: clampVol(parsed.volumes.nature, 0.85),
          sfx: clampVol(parsed.volumes.sfx, 0.85),
          music: clampVol(parsed.volumes.music, 0.85)
        };
      }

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

      if (parsed.ducklingStars && typeof parsed.ducklingStars === 'object') {
        var dKeys = Object.keys(parsed.ducklingStars);
        for (var dk = 0; dk < dKeys.length; dk++) {
          var dsv = parsed.ducklingStars[dKeys[dk]];
          if (/^[1-8]$/.test(dKeys[dk]) && typeof dsv === 'number' && dsv >= 1 && dsv <= 3) {
            state.ducklingStars[dKeys[dk]] = Math.floor(dsv);
          }
        }
      }

      if (Array.isArray(parsed.cakes)) {
        var cleanCakes = [];
        for (var ck = 0; ck < parsed.cakes.length; ck++) {
          var cck = sanitizeCake(parsed.cakes[ck]);
          if (cck) cleanCakes.push(cck);
        }
        state.cakes = cleanCakes.slice(-MAX_CAKES);
      }

      if (parsed.cakeStars && typeof parsed.cakeStars === 'object') {
        var cKeys = Object.keys(parsed.cakeStars);
        for (var cki = 0; cki < cKeys.length; cki++) {
          var csv = parsed.cakeStars[cKeys[cki]];
          if (/^[1-8]$/.test(cKeys[cki]) && typeof csv === 'number' && csv >= 1 && csv <= 3) {
            state.cakeStars[cKeys[cki]] = Math.floor(csv);
          }
        }
      }

      if (parsed.cakeDraft && typeof parsed.cakeDraft === 'object') {
        state.cakeDraft = sanitizeCake(parsed.cakeDraft);
      }

      if (Array.isArray(parsed.myFish)) {
        for (var mf = 0; mf < parsed.myFish.length && state.myFish.length < MAX_MY_FISH; mf++) {
          var cmf = sanitizeMyFish(parsed.myFish[mf]);
          if (cmf) state.myFish.push(cmf);
        }
      }

      if (parsed.homeCustom && typeof parsed.homeCustom === 'object') {
        for (var hc = 0; hc < VISITOR_ORDER.length; hc++) {
          var hv = VISITOR_ORDER[hc];
          state.homeCustom[hv] = sanitizeHomeCustom(parsed.homeCustom[hv]);
        }
      }

      if (parsed.homeRooms && typeof parsed.homeRooms === 'object') {
        for (var hr = 0; hr < VISITOR_ORDER.length; hr++) {
          var hrv = VISITOR_ORDER[hr];
          state.homeRooms[hrv] = sanitizeHomeRoom(parsed.homeRooms[hrv]);
        }
      }

      if (parsed.hintsSeen && typeof parsed.hintsSeen === 'object') {
        var hk = Object.keys(parsed.hintsSeen);
        for (var hi = 0; hi < hk.length; hi++) {
          if (parsed.hintsSeen[hk[hi]]) state.hintsSeen[hk[hi]] = true;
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
          if (gc.ducklingStars && typeof gc.ducklingStars === 'object') {
            var dck = Object.keys(gc.ducklingStars);
            for (var dci = 0; dci < dck.length; dci++) {
              state.glowCredits.ducklingStars[dck[dci]] = Math.max(0, Math.min(3, Math.floor(Number(gc.ducklingStars[dck[dci]]) || 0)));
            }
          }
          if (gc.cakeStars && typeof gc.cakeStars === 'object') {
            var cck2 = Object.keys(gc.cakeStars);
            for (var cci = 0; cci < cck2.length; cci++) {
              state.glowCredits.cakeStars[cck2[cci]] = Math.max(0, Math.min(3, Math.floor(Number(gc.cakeStars[cck2[cci]]) || 0)));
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

  function setDucklingStars(state, levelNum, stars) {
    var key = String(levelNum);
    if (!/^[1-8]$/.test(key)) return false;
    var val = Math.max(0, Math.min(3, Math.floor(Number(stars) || 0)));
    if (val <= 0) return false;
    if (!state.ducklingStars || typeof state.ducklingStars !== 'object') state.ducklingStars = {};
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    if (!state.glowCredits.ducklingStars) state.glowCredits.ducklingStars = {};
    var prev = state.ducklingStars[key] || 0;
    var prevCred = state.glowCredits.ducklingStars[key] || 0;
    var improved = false;
    if (val > prev) {
      state.ducklingStars[key] = val;
      improved = true;
    }
    if (val > prevCred) {
      earnDrops(state, val - prevCred);
      state.glowCredits.ducklingStars[key] = val;
      improved = true;
    }
    if (improved) saveState(state);
    return improved;
  }

  function saveMyFish(state, fishObj) {
    var clean = sanitizeMyFish(fishObj);
    if (!clean) return null;
    if (!Array.isArray(state.myFish)) state.myFish = [];
    for (var i = 0; i < state.myFish.length; i++) {
      if (state.myFish[i].id === clean.id) {
        clean.feeds = Math.max(clean.feeds, state.myFish[i].feeds || 0);
        clean.stage = clean.feeds >= 6 ? 3 : (clean.feeds >= 3 ? 2 : 1);
        state.myFish[i] = clean;
        saveState(state);
        return clean;
      }
    }
    if (state.myFish.length >= MAX_MY_FISH) return null;
    state.myFish.push(clean);
    saveState(state);
    return clean;
  }

  function deleteMyFish(state, fishId) {
    if (!Array.isArray(state.myFish)) return false;
    var before = state.myFish.length;
    state.myFish = state.myFish.filter(function (f) { return f.id !== fishId; });
    if (state.myFish.length !== before) {
      saveState(state);
      return true;
    }
    return false;
  }

  function feedMyFish(state, fishId) {
    if (!Array.isArray(state.myFish)) return { fed: false, grew: false, stage: 1 };
    for (var i = 0; i < state.myFish.length; i++) {
      var f = state.myFish[i];
      if (f.id === fishId) {
        var oldStage = f.stage || 1;
        f.feeds = (f.feeds || 0) + 1;
        f.stage = f.feeds >= 6 ? 3 : (f.feeds >= 3 ? 2 : 1);
        saveState(state);
        return { fed: true, grew: f.stage > oldStage, stage: f.stage };
      }
    }
    return { fed: false, grew: false, stage: 1 };
  }

  function setHomeCustom(state, visitor, data) {
    if (VISITOR_ORDER.indexOf(visitor) === -1) return false;
    if (!state.homeCustom || typeof state.homeCustom !== 'object') {
      state.homeCustom = { snail: null, ladybird: null, hedgehog: null };
    }
    state.homeCustom[visitor] = data ? sanitizeHomeCustom(data) : null;
    saveState(state);
    return true;
  }

  function setHomeRoom(state, visitor, data) {
    if (VISITOR_ORDER.indexOf(visitor) === -1) return false;
    if (!state.homeRooms || typeof state.homeRooms !== 'object') {
      state.homeRooms = { snail: null, ladybird: null, hedgehog: null };
    }
    state.homeRooms[visitor] = data ? sanitizeHomeRoom(data) : null;
    saveState(state);
    return true;
  }

  function markHintSeen(state, key) {
    if (!state || !key) return;
    if (!state.hintsSeen) state.hintsSeen = {};
    if (!state.hintsSeen[key]) {
      state.hintsSeen[key] = true;
      saveState(state);
    }
  }

  function setTimeMode(state, mode) {
    state.timeMode = VALID_TIME_MODES.indexOf(mode) >= 0 ? mode : 'auto';
    saveState(state);
    return state.timeMode;
  }

  function setVolume(state, kind, val) {
    if (!state.volumes || typeof state.volumes !== 'object') {
      state.volumes = { nature: 0.85, sfx: 0.85, music: 0.85 };
    }
    if (kind !== 'nature' && kind !== 'sfx' && kind !== 'music') return;
    var n = Number(val);
    state.volumes[kind] = isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.85;
    saveState(state);
  }

  // Selective clears — NEVER affect unrelated data and NEVER let replaying double-give glow drops unless Tree is reset!
  function clearHomes(state) {
    state.homes = { snail: null, ladybird: null, hedgehog: null };
    state.homeCustom = { snail: null, ladybird: null, hedgehog: null };
    state.homeRooms = { snail: null, ladybird: null, hedgehog: null };
    saveState(state);
    return state;
  }

  function clearFish(state) {
    state.myFish = [];
    saveState(state);
    return state;
  }

  function clearPottery(state) {
    state.pots = [];
    saveState(state);
    return state;
  }

  function addCake(state, cakeObj) {
    var clean = sanitizeCake(cakeObj);
    if (!clean) return null;
    if (!Array.isArray(state.cakes)) state.cakes = [];
    state.cakes.push(clean);
    if (state.cakes.length > MAX_CAKES) {
      state.cakes = state.cakes.slice(state.cakes.length - MAX_CAKES);
    }
    saveState(state);
    return clean;
  }

  function setCakeDraft(state, cakeObj) {
    state.cakeDraft = cakeObj ? sanitizeCake(cakeObj) : null;
    saveState(state);
    return state.cakeDraft;
  }

  function setCakeStars(state, orderNum, stars) {
    var key = String(orderNum);
    if (!/^[1-8]$/.test(key)) return false;
    var val = Math.max(0, Math.min(3, Math.floor(Number(stars) || 0)));
    if (val <= 0) return false;
    if (!state.cakeStars || typeof state.cakeStars !== 'object') state.cakeStars = {};
    if (!state.glowCredits) state.glowCredits = defaultState().glowCredits;
    if (!state.glowCredits.cakeStars) state.glowCredits.cakeStars = {};
    var prev = state.cakeStars[key] || 0;
    var prevCred = state.glowCredits.cakeStars[key] || 0;
    var improved = false;
    if (val > prev) {
      state.cakeStars[key] = val;
      improved = true;
    }
    if (val > prevCred) {
      earnDrops(state, val - prevCred);
      state.glowCredits.cakeStars[key] = val;
      improved = true;
    }
    if (improved) saveState(state);
    return improved;
  }

  function clearCakes(state) {
    state.cakes = [];
    state.cakeDraft = null;
    saveState(state);
    return state;
  }

  function clearStars(state) {
    state.ducklingStars = {};
    state.potteryStars = {};
    state.skyStars = {};
    state.cakeStars = {};
    saveState(state);
    return state;
  }

  function clearTreeRewards(state) {
    state.glowDrops = 0;
    state.glowMigrated = true;
    state.glowCredits = defaultState().glowCredits;
    state.rewardsSeen = {};
    state.festivalOn = false;
    state.skyUseGoldMarble = false;
    pendingFlight.drops = 0;
    pendingFlight.unlocked = [];
    saveState(state);
    return state;
  }

  function resetAll() {
    var fresh = defaultState();
    fresh.glowMigrated = true;
    var current = loadState();
    fresh.muted = current.muted;
    fresh.timeMode = current.timeMode;
    fresh.volumes = current.volumes;
    pendingFlight.drops = 0;
    pendingFlight.unlocked = [];
    saveState(fresh);
    return fresh;
  }

  global.GlowState = {
    MAX_DECORATIONS: MAX_DECORATIONS,
    MAX_POTS: MAX_POTS,
    MAX_CAKES: MAX_CAKES,
    SKY_SLOTS: SKY_SLOTS,
    MAX_MY_FISH: MAX_MY_FISH,
    VISITOR_ORDER: VISITOR_ORDER,
    VALID_TIME_MODES: VALID_TIME_MODES,
    REWARD_MILESTONES: REWARD_MILESTONES,
    load: loadState,
    save: saveState,
    addDecoration: addDecoration,
    recordPondRound: recordPondRound,
    addPot: addPot,
    addCake: addCake,
    setCakeDraft: setCakeDraft,
    setCakeStars: setCakeStars,
    getNextVisitor: getNextVisitor,
    allHomesBuilt: allHomesBuilt,
    setHome: setHome,
    setHomeCustom: setHomeCustom,
    setHomeRoom: setHomeRoom,
    setSkyStars: setSkyStars,
    saveSkySlot: saveSkySlot,
    setDucklingStars: setDucklingStars,
    saveMyFish: saveMyFish,
    deleteMyFish: deleteMyFish,
    feedMyFish: feedMyFish,
    markHintSeen: markHintSeen,
    hasReward: hasReward,
    isRewardNew: isRewardNew,
    markRewardSeen: markRewardSeen,
    getMilestone: getMilestone,
    getTreeStage: getTreeStage,
    getNextMilestone: getNextMilestone,
    takePendingFlight: takePendingFlight,
    setTimeMode: setTimeMode,
    setVolume: setVolume,
    clearHomes: clearHomes,
    clearFish: clearFish,
    clearPottery: clearPottery,
    clearCakes: clearCakes,
    clearStars: clearStars,
    clearTreeRewards: clearTreeRewards,
    resetAll: resetAll
  };
})(window);
