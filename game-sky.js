/* Sky Marble Path — 3D storybook side-view sky marble game for Little Glow World */
(function (global) {
  'use strict';

  var MARBLE_R = 14;
  var RAIL_RADIUS = 10;
  var HIT_R = MARBLE_R + RAIL_RADIUS; // 24
  var GRAVITY = 490;
  var MAX_SPEED = 680;
  var SUBSTEPS = 8;
  var FIXED_DT = 1 / 60;

  var MARBLE_THEMES = [
    { core: '#ff8a8a', mid: '#e24364', deep: '#87183c', swirl: '#ffe8d2' },
    { core: '#8be8ff', mid: '#2f9ae2', deep: '#174880', swirl: '#e8fcff' },
    { core: '#fff19a', mid: '#f2a72f', deep: '#965110', swirl: '#ffffff' },
    { core: '#9bf5c4', mid: '#38b57d', deep: '#196646', swirl: '#eafff2' },
    { core: '#e3b5ff', mid: '#9e62e0', deep: '#4f2885', swirl: '#fbf2ff' }
  ];
  var GOLDEN_THEME = { core: '#fff7a8', mid: '#f5b822', deep: '#9c6205', swirl: '#ffffff', gold: true };

  var WINDMILL_ANGLES = [-0.24, -0.68, Math.PI + 0.24, Math.PI + 0.68]; // right-up, steep right-up, left-up, steep left-up
  var TUNNEL_ANGLES = [0, -0.52, -1.05, -1.57, -2.09, -2.62, Math.PI, 0.52];

  // 8 handcrafted levels (1600 x 800 sky world), escalating smoothly from easy to joyful finale
  var LEVELS = [
    {
      num: 1,
      name: 'Gentle Slide',
      worldW: 1600,
      worldH: 800,
      start: { x: 190, y: 205 },
      goal: { x: 960, y: 525 },
      stars: [
        { x: 390, y: 296 },
        { x: 590, y: 392 },
        { x: 785, y: 468 }
      ],
      hint: [[190, 232], [350, 305], [560, 405], [770, 488], [945, 512]],
      fixedPieces: [
        { type: 'bell', x: 675, y: 430, dir: 0 }
      ]
    },
    {
      num: 2,
      name: 'Twin Bells',
      worldW: 1600,
      worldH: 800,
      start: { x: 185, y: 185 },
      goal: { x: 1120, y: 535 },
      stars: [
        { x: 400, y: 288 },
        { x: 690, y: 395 },
        { x: 950, y: 492 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'bell', x: 515, y: 342, dir: 0 },
        { type: 'bell', x: 830, y: 446, dir: 0 }
      ]
    },
    {
      num: 3,
      name: 'Cloud Hop',
      worldW: 1600,
      worldH: 800,
      start: { x: 180, y: 195 },
      goal: { x: 1160, y: 525 },
      stars: [
        { x: 350, y: 310 },
        { x: 670, y: 265 },
        { x: 985, y: 445 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'cloud', x: 505, y: 465, dir: 0 },
        { type: 'bell', x: 675, y: 232, dir: 0 }
      ]
    },
    {
      num: 4,
      name: 'Pinwheel Boost',
      worldW: 1600,
      worldH: 800,
      start: { x: 180, y: 215 },
      goal: { x: 1220, y: 535 },
      stars: [
        { x: 345, y: 316 },
        { x: 715, y: 392 },
        { x: 1030, y: 492 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'windmill', x: 495, y: 392, dir: 0 },
        { type: 'bell', x: 635, y: 360, dir: 0 }
      ]
    },
    {
      num: 5,
      name: 'Breeze Ride',
      worldW: 1600,
      worldH: 800,
      start: { x: 175, y: 405 },
      goal: { x: 1210, y: 515 },
      stars: [
        { x: 330, y: 460 },
        { x: 690, y: 372 },
        { x: 1015, y: 468 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'tunnel', x: 465, y: 458, dir: 1 },
        { type: 'bell', x: 800, y: 392, dir: 0 }
      ]
    },
    {
      num: 6,
      name: 'Double Bounce',
      worldW: 1600,
      worldH: 800,
      start: { x: 160, y: 190 },
      goal: { x: 1290, y: 465 },
      stars: [
        { x: 295, y: 300 },
        { x: 615, y: 240 },
        { x: 965, y: 195 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'cloud', x: 430, y: 455, dir: 0 },
        { type: 'cloud', x: 790, y: 445, dir: 0 },
        { type: 'bell', x: 615, y: 242, dir: 0 },
        { type: 'bell', x: 1125, y: 345, dir: 0 }
      ]
    },
    {
      num: 7,
      name: 'Sky Orchestra',
      worldW: 1600,
      worldH: 800,
      start: { x: 160, y: 205 },
      goal: { x: 1340, y: 525 },
      stars: [
        { x: 300, y: 305 },
        { x: 645, y: 374 },
        { x: 1125, y: 412 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'windmill', x: 440, y: 390, dir: 0 },
        { type: 'bell', x: 575, y: 356, dir: 0 },
        { type: 'bell', x: 695, y: 398, dir: 0 },
        { type: 'tunnel', x: 800, y: 472, dir: 1 }
      ]
    },
    {
      num: 8,
      name: 'Rainbow Finale',
      worldW: 1600,
      worldH: 800,
      start: { x: 145, y: 185 },
      goal: { x: 1400, y: 535 },
      stars: [
        { x: 280, y: 305 },
        { x: 840, y: 276 },
        { x: 1200, y: 418 }
      ],
      hint: null,
      fixedPieces: [
        { type: 'cloud', x: 410, y: 455, dir: 0 },
        { type: 'windmill', x: 685, y: 318, dir: 0 },
        { type: 'tunnel', x: 1005, y: 432, dir: 1 },
        { type: 'bell', x: 585, y: 238, dir: 0 },
        { type: 'bell', x: 1170, y: 396, dir: 0 }
      ]
    }
  ];

  var FREE_CONFIG = {
    worldW: 2600,
    worldH: 1200,
    start: { x: 260, y: 240 },
    goal: null,
    stars: [],
    hint: null,
    fixedPieces: []
  };

  /* ---------- Path Smoothing (Chaikin + Resampling — removes hand shakes!) ---------- */
  function chaikinPass(pts) {
    if (pts.length < 3) return pts.slice();
    var out = [pts[0]];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function gaussianSmooth(pts) {
    if (pts.length < 3) return pts.slice();
    var out = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      out.push([p0[0] * 0.2 + p1[0] * 0.6 + p2[0] * 0.2, p0[1] * 0.2 + p1[1] * 0.6 + p2[1] * 0.2]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function resamplePath(pts, step) {
    if (pts.length < 2) return pts.slice();
    var out = [pts[0]];
    var acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var x0 = pts[i - 1][0], y0 = pts[i - 1][1];
      var x1 = pts[i][0], y1 = pts[i][1];
      var dx = x1 - x0, dy = y1 - y0;
      var seg = Math.hypot(dx, dy);
      if (seg < 0.001) continue;
      if (acc + seg >= step) {
        var t = (step - acc) / seg;
        var nx = x0 + dx * t, ny = y0 + dy * t;
        out.push([nx, ny]);
        var rem = seg - (step - acc);
        while (rem >= step) {
          t += step / seg;
          out.push([x0 + dx * t, y0 + dy * t]);
          rem -= step;
        }
        acc = rem;
      } else {
        acc += seg;
      }
    }
    var last = pts[pts.length - 1];
    var tail = out[out.length - 1];
    if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > 4) {
      out.push([last[0], last[1]]);
    }
    return out;
  }

  function smoothPoints(rawPts) {
    if (!rawPts || rawPts.length < 2) return [];
    var s = resamplePath(rawPts, 18);
    if (s.length >= 3) {
      s = gaussianSmooth(s);
      s = gaussianSmooth(s);
      s = chaikinPass(s);
      s = chaikinPass(s);
      s = resamplePath(s, 14);
    }
    return s;
  }

  /* ---------- Pure Physics Helper (shared by live game & verification script!) ---------- */
  function getPieceAngle(pc) {
    if (pc.type === 'windmill') return WINDMILL_ANGLES[((pc.dir || 0) % WINDMILL_ANGLES.length + WINDMILL_ANGLES.length) % WINDMILL_ANGLES.length];
    if (pc.type === 'tunnel') return TUNNEL_ANGLES[((pc.dir || 0) % TUNNEL_ANGLES.length + TUNNEL_ANGLES.length) % TUNNEL_ANGLES.length];
    return 0;
  }

  function closestPointOnSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var lenSq = dx * dx + dy * dy;
    var t = lenSq > 0.0001 ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var cx = ax + dx * t, cy = ay + dy * t;
    var ex = px - cx, ey = py - cy;
    return { x: cx, y: cy, dx: ex, dy: ey, dist: Math.hypot(ex, ey) };
  }

  function createMarble(x, y, themeIdx) {
    return {
      x: x,
      y: y,
      vx: 22, // gentle nudge forward out of the brass chute
      vy: 0,
      angle: 0,
      theme: themeIdx % MARBLE_THEMES.length,
      onRail: false,
      contactSpeed: 0,
      floating: false,
      floatT: 0,
      floatFromX: x,
      floatFromY: y,
      stuckTime: 0,
      inGoal: false,
      goalTimer: 0,
      cooldowns: {},
      trail: []
    };
  }

  function stepMarblePhysics(m, rails, allPieces, levelCfg, dt, events) {
    if (m.inGoal) {
      m.goalTimer += dt;
      // Gently cradle inside the wicker basket
      if (levelCfg.goal) {
        m.x += (levelCfg.goal.x - m.x) * Math.min(1, dt * 8);
        m.y += (levelCfg.goal.y - 2 - m.y) * Math.min(1, dt * 8);
        m.vx *= 0.8; m.vy *= 0.8;
      }
      return;
    }

    if (m.floating) {
      m.floatT += dt / 1.15;
      if (m.floatT >= 1) {
        m.floating = false;
        m.x = levelCfg.start.x;
        m.y = levelCfg.start.y;
        m.vx = 24;
        m.vy = 0;
        m.stuckTime = 0;
        m.trail = [];
        m.cooldowns = {};
      } else {
        var e = 1 - Math.pow(1 - m.floatT, 3);
        var arc = Math.sin(m.floatT * Math.PI) * 90;
        m.x = m.floatFromX + (levelCfg.start.x - m.floatFromX) * e;
        m.y = m.floatFromY + (levelCfg.start.y - m.floatFromY) * e - arc;
      }
      return;
    }

    // Cool down piece triggers
    var cdKeys = Object.keys(m.cooldowns);
    for (var ck = 0; ck < cdKeys.length; ck++) {
      var k = cdKeys[ck];
      m.cooldowns[k] -= dt;
      if (m.cooldowns[k] <= 0) delete m.cooldowns[k];
    }

    var subDt = dt / SUBSTEPS;
    var touchedRail = false;
    var maxContactSpeed = 0;
    var inWind = false;

    for (var step = 0; step < SUBSTEPS; step++) {
      m.vy += GRAVITY * subDt;

      // Check Wind Tunnels smoothly each substep
      for (var ti = 0; ti < allPieces.length; ti++) {
        var tpc = allPieces[ti];
        if (tpc.type !== 'tunnel') continue;
        var ang = getPieceAngle(tpc);
        var ux = Math.cos(ang), uy = Math.sin(ang);
        var rx = m.x - tpc.x, ry = m.y - tpc.y;
        var along = rx * ux + ry * uy;
        var perp = -rx * uy + ry * ux;
        if (Math.abs(along) <= 72 && Math.abs(perp) <= 42) {
          inWind = true;
          // Push smoothly along tunnel heading
          var alongSpeed = m.vx * ux + m.vy * uy;
          var targetSpeed = 540;
          if (alongSpeed < targetSpeed) {
            var boost = Math.min(980 * subDt, targetSpeed - alongSpeed);
            m.vx += ux * boost;
            m.vy += uy * boost;
          }
          // Counter gravity softly inside tunnel & center marble smoothly
          m.vy -= GRAVITY * 0.55 * subDt;
          var pSpeed = -m.vx * uy + m.vy * ux;
          m.vx -= (-uy) * pSpeed * 0.08;
          m.vy -= ux * pSpeed * 0.08;
          m.x -= (-uy) * perp * 0.045;
          m.y -= ux * perp * 0.045;
          if (!m.cooldowns['t' + ti] && events) {
            m.cooldowns['t' + ti] = 0.55;
            events.push({ type: 'tunnel', piece: tpc, idx: ti });
          }
        }
      }

      // Clamp speed so tunneling is mathematically impossible
      var spd = Math.hypot(m.vx, m.vy);
      if (spd > MAX_SPEED) {
        var sc = MAX_SPEED / spd;
        m.vx *= sc; m.vy *= sc;
      }

      m.x += m.vx * subDt;
      m.y += m.vy * subDt;

      // Two positional relaxation passes against all rail segments
      for (var iter = 0; iter < 2; iter++) {
        for (var r = 0; r < rails.length; r++) {
          var pts = rails[r];
          if (!pts || pts.length < 2) continue;
          for (var i = 0; i < pts.length - 1; i++) {
            var ax = pts[i][0], ay = pts[i][1];
            var bx = pts[i + 1][0], by = pts[i + 1][1];
            // Fast bounding-box reject
            if (m.x < Math.min(ax, bx) - HIT_R - 2 || m.x > Math.max(ax, bx) + HIT_R + 2 ||
                m.y < Math.min(ay, by) - HIT_R - 2 || m.y > Math.max(ay, by) + HIT_R + 2) {
              continue;
            }
            var cp = closestPointOnSeg(m.x, m.y, ax, ay, bx, by);
            if (cp.dist < HIT_R) {
              var nx = cp.dist > 0.0001 ? cp.dx / cp.dist : 0;
              var ny = cp.dist > 0.0001 ? cp.dy / cp.dist : -1;
              var overlap = HIT_R - cp.dist;
              m.x += nx * overlap;
              m.y += ny * overlap;

              var vn = m.vx * nx + m.vy * ny;
              if (vn < 0) {
                var rest = Math.abs(vn) > 135 ? 0.22 : 0.0;
                m.vx -= (1 + rest) * vn * nx;
                m.vy -= (1 + rest) * vn * ny;
              }
              // Gentle rolling damping along tangent
              var tx = -ny, ty = nx;
              var vt = m.vx * tx + m.vy * ty;
              m.vx -= tx * vt * 0.0014;
              m.vy -= ty * vt * 0.0014;
              touchedRail = true;
              if (Math.abs(vt) > maxContactSpeed) maxContactSpeed = Math.abs(vt);
              m.angle += (vt / MARBLE_R) * subDt * 0.5;
            }
          }
        }
      }

      // Check pieces: Windmill, Bell, Bouncy Cloud
      for (var pi = 0; pi < allPieces.length; pi++) {
        var pc = allPieces[pi];
        if (pc.type === 'bell') {
          if (Math.hypot(m.x - pc.x, m.y - pc.y) < MARBLE_R + 28) {
            if (!m.cooldowns['b' + pi]) {
              m.cooldowns['b' + pi] = 0.48;
              if (events) events.push({ type: 'bell', piece: pc, idx: pi });
            }
          }
        } else if (pc.type === 'windmill') {
          if (Math.hypot(m.x - pc.x, m.y - pc.y) < MARBLE_R + 36) {
            if (!m.cooldowns['w' + pi]) {
              m.cooldowns['w' + pi] = 0.42;
              var wang = getPieceAngle(pc);
              var wx = Math.cos(wang), wy = Math.sin(wang);
              var curSpd = Math.hypot(m.vx, m.vy);
              var launchSpd = Math.max(460, Math.min(600, curSpd * 1.15 + 140));
              m.vx = wx * launchSpd;
              m.vy = wy * launchSpd;
              if (events) events.push({ type: 'windmill', piece: pc, idx: pi });
            }
          }
        } else if (pc.type === 'cloud') {
          var crx = 48 + MARBLE_R, cry = 22 + MARBLE_R;
          var ex = (m.x - pc.x) / crx, ey = (m.y - pc.y) / cry;
          var ed = Math.hypot(ex, ey);
          if (ed < 1.0) {
            var enLen = ed > 0.0001 ? ed : 1;
            var enx = (ex / enLen), eny = (ey / enLen);
            // Push clearly outside the puffy cloud ellipse
            m.x = pc.x + enx * crx;
            m.y = pc.y + eny * cry;
            if (!m.cooldowns['c' + pi]) {
              m.cooldowns['c' + pi] = 0.22;
              var bounceUp = Math.max(440, Math.min(540, Math.abs(m.vy) * 1.12 + 150));
              if (eny <= 0.25) {
                m.vy = -bounceUp;
                // Preserve gentle forward flow or nudge right if nearly still
                if (Math.abs(m.vx) < 95) m.vx = m.vx >= 0 ? 155 : -155;
                else m.vx *= 1.05;
              } else {
                m.vx += enx * 260;
                m.vy += eny * 260;
              }
              if (events) events.push({ type: 'cloud', piece: pc, idx: pi });
            } else {
              var cvn = m.vx * enx + m.vy * eny;
              if (cvn < 0) {
                m.vx -= 1.4 * cvn * enx;
                m.vy -= 1.4 * cvn * eny;
              }
            }
          }
        }
      }

      // Air drag (tiny, very smooth!)
      if (!inWind) {
        m.vx *= 0.9997;
        m.vy *= 0.99985;
      }

      // Goal basket check
      if (levelCfg.goal) {
        var gx = m.x - levelCfg.goal.x;
        var gy = m.y - levelCfg.goal.y;
        if (Math.abs(gx) < 42 && gy > -26 && gy < 32) {
          m.inGoal = true;
          m.goalTimer = 0;
          if (events) events.push({ type: 'goal', marble: m });
          break;
        }
      }
    }

    m.onRail = touchedRail;
    m.contactSpeed = maxContactSpeed;
    if (!touchedRail) m.angle += (m.vx / MARBLE_R) * dt * 0.25;

    // Gentle fall detection -> bubble float back to start!
    if (m.y > levelCfg.worldH + 90 || m.x < -140 || m.x > levelCfg.worldW + 140) {
      m.floating = true;
      m.floatT = 0;
      m.floatFromX = Math.max(-40, Math.min(levelCfg.worldW + 40, m.x));
      m.floatFromY = Math.min(levelCfg.worldH + 60, Math.max(40, m.y));
      if (events) events.push({ type: 'floatback', marble: m });
      return;
    }

    // Never stuck forever
    if (Math.hypot(m.vx, m.vy) < 16) {
      m.stuckTime += dt;
      if (m.stuckTime > 2.6) {
        m.floating = true;
        m.floatT = 0;
        m.floatFromX = m.x;
        m.floatFromY = m.y;
        m.stuckTime = 0;
        if (events) events.push({ type: 'floatback', marble: m });
      }
    } else {
      m.stuckTime = 0;
    }
  }

  /* ---------- Live Interactive Canvas Game Controller ---------- */
  var canvas = null, ctx = null;
  var rafId = null, lastTs = 0, animTime = 0, accum = 0;
  var active = false;
  var isNight = false;
  var appState = null;
  var callbacks = {};

  var mode = 'levels'; // 'levels' | 'free'
  var currentLevel = 1;
  var activeSlot = 0;
  var tool = 'draw'; // 'draw' | 'erase'
  var isRolling = false;

  var rails = [];       // player-drawn smoothed polylines
  var userPieces = [];  // player-placed movable pieces
  var undoStack = [];
  var marbles = [];
  var collectedStars = {};
  var pieceFx = {};     // { key: { swing, spin, squash, glow } }
  var particles = [];
  var winShown = false;
  var selectedPieceIdx = -1;

  // Camera
  var viewW = 720, viewH = 320, dpr = 1;
  var camX = 0, camY = 0, zoom = 0.65, minZoom = 0.4, maxZoom = 1.6;
  var userMovedCamTimer = 0;

  // Multi-pointer gestures (1 finger draw/drag/erase, 2 fingers pan+zoom)
  var pointers = new Map();
  var activeStroke = null;
  var draggingPieceIdx = -1;
  var draggingPieceMoved = false;
  var pieceDragOffX = 0, pieceDragOffY = 0;
  var dragPieceOriginSnap = null;
  var pinchStartDist = 0, pinchStartZoom = 1, pinchWorldX = 0, pinchWorldY = 0;
  var trayDrag = null; // { type, wx, wy, clientX, clientY, startX, startY, moved }

  // Cached cloud clusters for lush parallax 3D sky
  var clouds = [];

  // DOM refs
  var dom = {};

  function grabDom() {
    canvas = document.getElementById('sky-canvas');
    if (canvas) ctx = canvas.getContext('2d');
    dom.modeLevels = document.getElementById('btn-sky-levels');
    dom.modeFree = document.getElementById('btn-sky-free');
    dom.levelBar = document.getElementById('sky-level-bar');
    dom.levelPrev = document.getElementById('btn-sky-prev');
    dom.levelNext = document.getElementById('btn-sky-next');
    dom.levelLabel = document.getElementById('sky-level-label');
    dom.levelStars = document.getElementById('sky-level-stars');
    dom.slotBar = document.getElementById('sky-slot-bar');
    dom.slotBtns = document.querySelectorAll('.sky-slot-btn');
    dom.saveSlotBtn = document.getElementById('btn-sky-save-slot');
    dom.pieceTray = document.getElementById('sky-piece-tray');
    dom.pieceBtns = document.querySelectorAll('.sky-piece-btn');
    dom.pieceActions = document.getElementById('sky-piece-actions');
    dom.btnPieceTurn = document.getElementById('btn-sky-turn');
    dom.btnPieceDel = document.getElementById('btn-sky-del');
    dom.btnDraw = document.getElementById('btn-sky-draw');
    dom.btnErase = document.getElementById('btn-sky-erase');
    dom.btnUndo = document.getElementById('btn-sky-undo');
    dom.btnClear = document.getElementById('btn-sky-clear');
    dom.btnRoll = document.getElementById('btn-sky-roll');
    dom.btnStop = document.getElementById('btn-sky-stop');
    dom.clearModal = document.getElementById('sky-clear-modal');
    dom.btnConfirmClear = document.getElementById('btn-sky-confirm-clear');
    dom.btnCancelClear = document.getElementById('btn-sky-cancel-clear');
    dom.winCard = document.getElementById('sky-win-card');
    dom.winStars = document.getElementById('sky-win-stars');
    dom.winText = document.getElementById('sky-win-text');
    dom.btnWinReplay = document.getElementById('btn-sky-replay');
    dom.btnWinNext = document.getElementById('btn-sky-next-win');
    dom.hint = document.getElementById('sky-hint');
    dom.toast = document.getElementById('sky-toast');
    dom.btnGold = document.getElementById('btn-sky-gold');
  }

  var skyToastTimer = null;
  function showSkyToast(msg) {
    if (!dom.toast) return;
    if (skyToastTimer) clearTimeout(skyToastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    skyToastTimer = setTimeout(function () {
      if (dom.toast) dom.toast.classList.add('hidden');
    }, 2100);
  }

  function getConfig() {
    if (mode === 'free') return FREE_CONFIG;
    return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, currentLevel - 1))];
  }

  function getAllPieces() {
    var cfg = getConfig();
    var out = [];
    for (var i = 0; i < cfg.fixedPieces.length; i++) {
      var fp = cfg.fixedPieces[i];
      out.push({ type: fp.type, x: fp.x, y: fp.y, dir: fp.dir || 0, fixed: true, id: 'f' + i });
    }
    for (var j = 0; j < userPieces.length; j++) {
      var up = userPieces[j];
      out.push({ type: up.type, x: up.x, y: up.y, dir: up.dir || 0, fixed: false, userIdx: j, id: 'u' + j });
    }
    return out;
  }

  function initClouds() {
    clouds = [];
    var seeds = [
      [140, 120, 1.15, 0.14], [520, 90, 0.9, 0.12], [960, 130, 1.3, 0.16], [1420, 100, 1.0, 0.14], [1900, 150, 1.25, 0.14], [2380, 110, 1.1, 0.12],
      [260, 340, 0.85, 0.25], [760, 310, 1.1, 0.28], [1260, 360, 0.95, 0.24], [1780, 320, 1.15, 0.26], [2280, 380, 0.9, 0.24],
      [420, 580, 1.2, 0.42], [1080, 620, 1.05, 0.4], [1640, 600, 1.3, 0.45], [2180, 660, 1.1, 0.42], [680, 860, 1.35, 0.3], [1560, 920, 1.2, 0.28]
    ];
    for (var i = 0; i < seeds.length; i++) {
      clouds.push({ x: seeds[i][0], y: seeds[i][1], s: seeds[i][2], p: seeds[i][3], drift: (i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 2) });
    }
  }

  function cloneSnapshot() {
    return {
      rails: rails.map(function (r) { return r.map(function (pt) { return [pt[0], pt[1]]; }); }),
      pieces: userPieces.map(function (p) { return { type: p.type, x: p.x, y: p.y, dir: p.dir || 0 }; })
    };
  }

  function pushUndo() {
    undoStack.push(cloneSnapshot());
    if (undoStack.length > 30) undoStack.shift();
  }

  function resizeCanvas() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    viewW = Math.max(240, rect.width || window.innerWidth);
    viewH = Math.max(200, rect.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    var cfg = getConfig();
    minZoom = Math.max(viewW / cfg.worldW, viewH / cfg.worldH) * 0.85;
    zoom = Math.max(minZoom, Math.min(maxZoom, zoom));
    clampCamera();
  }

  function fitLevelView() {
    var cfg = getConfig();
    if (mode === 'levels') {
      // Frame the whole level cleanly between the top bar, bottom bar, and side tray!
      var usableW = Math.max(240, viewW - 96);
      var usableH = Math.max(180, viewH - 104);
      var maxX = cfg.goal ? Math.max(cfg.goal.x + 150, 1180) : 1300;
      var minX = Math.max(0, cfg.start.x - 110);
      var spanX = maxX - minX;
      var spanY = Math.max(480, cfg.worldH - 130);
      zoom = Math.max(minZoom, Math.min(1.15, Math.min(usableW / spanX, usableH / spanY)));
      var cx = (minX + maxX) * 0.5;
      var cy = (cfg.start.y + (cfg.goal ? cfg.goal.y : 420)) * 0.52;
      camX = cx - (usableW * 0.5) / zoom;
      camY = cy - (viewH * 0.5) / zoom;
    } else {
      zoom = Math.max(minZoom, Math.min(0.85, viewH / 700));
      camX = cfg.start.x - 108 / zoom;
      camY = cfg.start.y - 122 / zoom;
    }
    clampCamera();
  }

  function clampCamera() {
    var cfg = getConfig();
    var vw = viewW / zoom, vh = viewH / zoom;
    var maxX = Math.max(0, cfg.worldW - vw + 160);
    var maxY = Math.max(0, cfg.worldH - vh + 100);
    camX = Math.max(-80, Math.min(maxX, camX));
    camY = Math.max(-60, Math.min(maxY, camY));
  }

  function screenToWorld(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: camX + (clientX - rect.left) / zoom,
      y: camY + (clientY - rect.top) / zoom
    };
  }

  function spawnSparkles(x, y, col, count, isNote) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 45 + Math.random() * 115;
      particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isNote ? 60 : 25),
        life: 0,
        maxLife: isNote ? 0.95 : (0.45 + Math.random() * 0.4),
        r: isNote ? 12 : (3.5 + Math.random() * 4),
        col: col,
        note: isNote
      });
    }
  }

  function spawnRing(x, y, col) {
    particles.push({ x: x, y: y, ring: true, life: 0, maxLife: 0.65, r: 16, col: col });
  }

  /* ---------- Controls & UI Sync ---------- */
  function syncUI() {
    if (!dom.modeLevels) return;
    dom.modeLevels.classList.toggle('active', mode === 'levels');
    dom.modeFree.classList.toggle('active', mode === 'free');
    dom.levelBar.classList.toggle('hidden', mode !== 'levels');
    dom.slotBar.classList.toggle('hidden', mode !== 'free');

    if (mode === 'levels') {
      var cfg = getConfig();
      dom.levelLabel.textContent = 'L' + cfg.num;
      var best = (appState && appState.skyStars && appState.skyStars[String(cfg.num)]) || 0;
      dom.levelStars.textContent = starsText(best);
      dom.levelPrev.disabled = currentLevel <= 1;
      dom.levelNext.disabled = currentLevel >= LEVELS.length;
    } else {
      for (var i = 0; i < dom.slotBtns.length; i++) {
        var btn = dom.slotBtns[i];
        var idx = Number(btn.getAttribute('data-slot'));
        var hasData = Boolean(appState && appState.skySlots && appState.skySlots[idx]);
        btn.classList.toggle('active', idx === activeSlot);
        btn.classList.toggle('has-save', hasData);
      }
    }

    dom.btnDraw.classList.toggle('active', tool === 'draw');
    dom.btnErase.classList.toggle('active', tool === 'erase');
    dom.btnUndo.disabled = undoStack.length === 0;
    dom.btnRoll.classList.toggle('is-rolling', isRolling);
    dom.btnRoll.textContent = (mode === 'free' && isRolling && marbles.length < 3) ? '+ Marble' : 'Roll';
    dom.btnStop.disabled = !isRolling;

    // Show tiny Turn/Remove pill only when a user-placed piece is selected (replaces hint pill cleanly)
    var sel = selectedPieceIdx >= 0 ? userPieces[selectedPieceIdx] : null;
    var showingPieceActs = Boolean(sel && !isRolling);
    if (showingPieceActs) {
      dom.pieceActions.classList.remove('hidden');
      dom.btnPieceTurn.classList.toggle('hidden', sel.type !== 'windmill' && sel.type !== 'tunnel');
    } else {
      dom.pieceActions.classList.add('hidden');
    }

    if (dom.hint) {
      dom.hint.classList.toggle('hidden', showingPieceActs);
      if (isRolling) dom.hint.textContent = 'Tap Stop to tweak your path';
      else if (tool === 'erase') dom.hint.textContent = 'Tap rails or pieces to erase';
      else if (mode === 'levels' && currentLevel === 1 && rails.length === 0) dom.hint.textContent = 'Trace along the dotted line, then tap Roll!';
      else dom.hint.textContent = 'One finger draws · Two fingers move/zoom';
    }
  }

  function starsText(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += i < n ? '★' : '☆';
    return out;
  }

  function loadLevel(num) {
    currentLevel = Math.max(1, Math.min(LEVELS.length, num));
    stopRolling();
    rails = [];
    userPieces = [];
    undoStack = [];
    collectedStars = {};
    selectedPieceIdx = -1;
    winShown = false;
    pieceFx = {};
    particles = [];
    if (dom.winCard) dom.winCard.classList.add('hidden');
    resizeCanvas();
    fitLevelView();
    syncUI();
  }

  function loadFreeSlot(slotIdx) {
    activeSlot = Math.max(0, Math.min(2, slotIdx));
    stopRolling();
    var saved = (appState && appState.skySlots && appState.skySlots[activeSlot]) || null;
    if (saved) {
      rails = saved.rails.map(function (r) { return r.map(function (p) { return [p[0], p[1]]; }); });
      userPieces = saved.pieces.map(function (p) { return { type: p.type, x: p.x, y: p.y, dir: p.dir || 0 }; });
      showSkyToast('Loaded Slot ' + (activeSlot + 1));
    } else {
      rails = [];
      userPieces = [];
    }
    undoStack = [];
    selectedPieceIdx = -1;
    winShown = false;
    pieceFx = {};
    particles = [];
    if (dom.winCard) dom.winCard.classList.add('hidden');
    resizeCanvas();
    fitLevelView();
    syncUI();
  }

  function saveCurrentFreeSlot() {
    if (!appState) return;
    var ok = global.GlowState.saveSkySlot(appState, activeSlot, {
      rails: rails,
      pieces: userPieces
    });
    if (ok) {
      global.GlowAudio.playSkyStar(2);
      showSkyToast(rails.length || userPieces.length ? 'Saved to Slot ' + (activeSlot + 1) + '!' : 'Cleared Slot ' + (activeSlot + 1));
      syncUI();
    }
  }

  function startRolling() {
    var cfg = getConfig();
    if (mode === 'free' && isRolling && marbles.length < 3) {
      marbles.push(createMarble(cfg.start.x, cfg.start.y, marbles.length));
      global.GlowAudio.playSoftPop();
      spawnSparkles(cfg.start.x, cfg.start.y, '#fff5ba', 7, false);
      syncUI();
      return;
    }
    winShown = false;
    selectedPieceIdx = -1;
    if (dom.winCard) dom.winCard.classList.add('hidden');
    collectedStars = {};
    marbles = [createMarble(cfg.start.x, cfg.start.y, mode === 'levels' ? currentLevel - 1 : 0)];
    isRolling = true;
    userMovedCamTimer = 0;
    global.GlowAudio.playSoftPop();
    spawnSparkles(cfg.start.x, cfg.start.y, '#fff5ba', 8, false);
    syncUI();
  }

  function stopRolling() {
    isRolling = false;
    marbles = [];
    collectedStars = {};
    winShown = false;
    if (global.GlowAudio && global.GlowAudio.updateMarbleRoll) global.GlowAudio.updateMarbleRoll(0);
    if (dom.winCard) dom.winCard.classList.add('hidden');
    syncUI();
  }

  function eraseAt(wx, wy) {
    // Check user-placed pieces first
    for (var pi = userPieces.length - 1; pi >= 0; pi--) {
      if (Math.hypot(wx - userPieces[pi].x, wy - userPieces[pi].y) < 36) {
        pushUndo();
        spawnSparkles(userPieces[pi].x, userPieces[pi].y, '#fff8e2', 7, false);
        userPieces.splice(pi, 1);
        if (selectedPieceIdx === pi) selectedPieceIdx = -1;
        global.GlowAudio.playSkyErase();
        syncUI();
        return true;
      }
    }
    // Check player-drawn rails
    for (var r = rails.length - 1; r >= 0; r--) {
      var pts = rails[r];
      for (var i = 0; i < pts.length - 1; i++) {
        if (closestPointOnSeg(wx, wy, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]).dist < 26) {
          pushUndo();
          var mid = pts[Math.floor(pts.length / 2)];
          spawnSparkles(mid[0], mid[1], '#ffe9f0', 8, false);
          rails.splice(r, 1);
          global.GlowAudio.playSkyErase();
          syncUI();
          return true;
        }
      }
    }
    return false;
  }

  function findUserPieceAt(wx, wy) {
    for (var i = userPieces.length - 1; i >= 0; i--) {
      if (Math.hypot(wx - userPieces[i].x, wy - userPieces[i].y) < 34) return i;
    }
    return -1;
  }

  /* ---------- Simulation Tick ---------- */
  function tick(dt) {
    animTime += dt;
    if (userMovedCamTimer > 0) userMovedCamTimer -= dt;

    // Decay piece animations
    var fk = Object.keys(pieceFx);
    for (var i = 0; i < fk.length; i++) {
      var fx = pieceFx[fk[i]];
      if (fx.spin > 0) fx.spin = Math.max(0, fx.spin - dt * 2.2);
      if (fx.swing > 0) fx.swing = Math.max(0, fx.swing - dt * 1.4);
      if (fx.squash > 0) fx.squash = Math.max(0, fx.squash - dt * 2.8);
      if (fx.glow > 0) fx.glow = Math.max(0, fx.glow - dt * 2.2);
    }

    // Update particles
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.life += dt;
      if (pt.life >= pt.maxLife) { particles.splice(p, 1); continue; }
      if (pt.ring) {
        pt.r += dt * 76;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (!pt.note) pt.vy += 120 * dt;
      }
    }

    if (!isRolling || marbles.length === 0) {
      if (global.GlowAudio && global.GlowAudio.updateMarbleRoll) global.GlowAudio.updateMarbleRoll(0);
      return;
    }

    var cfg = getConfig();
    var allPieces = getAllPieces();
    var events = [];
    var strongestRoll = 0;

    for (var mi = 0; mi < marbles.length; mi++) {
      var m = marbles[mi];
      stepMarblePhysics(m, rails, allPieces, cfg, dt, events);

      // Update soft glowing trail
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();

      if (m.onRail && !m.floating && !m.inGoal) {
        strongestRoll = Math.max(strongestRoll, Math.min(1, m.contactSpeed / 360));
      }

      // Check star pickups in Levels mode
      if (mode === 'levels' && !m.floating && !m.inGoal) {
        for (var si = 0; si < cfg.stars.length; si++) {
          if (collectedStars[si]) continue;
          var st = cfg.stars[si];
          if (Math.hypot(m.x - st.x, m.y - st.y) < MARBLE_R + 24) {
            collectedStars[si] = true;
            var count = Object.keys(collectedStars).length;
            global.GlowAudio.playSkyStar(count);
            spawnSparkles(st.x, st.y, '#ffe46a', 14, false);
            spawnRing(st.x, st.y, '#fff09c');
          }
        }
      }
    }

    if (global.GlowAudio && global.GlowAudio.updateMarbleRoll) {
      global.GlowAudio.updateMarbleRoll(strongestRoll);
    }

    // Play event FX & musical sounds
    for (var ei = 0; ei < events.length; ei++) {
      var ev = events[ei];
      if (ev.type === 'bell') {
        var bkey = ev.piece.id || ('p' + ev.idx);
        pieceFx[bkey] = pieceFx[bkey] || {};
        pieceFx[bkey].swing = 1.0;
        pieceFx[bkey].glow = 1.0;
        var noteIdx = Math.max(0, Math.min(7, Math.round((1 - ev.piece.y / cfg.worldH) * 7)));
        global.GlowAudio.playSkyBell(noteIdx);
        spawnRing(ev.piece.x, ev.piece.y, '#ffe899');
        spawnSparkles(ev.piece.x, ev.piece.y - 8, '#fff4b0', 2, true);
      } else if (ev.type === 'windmill') {
        var wkey = ev.piece.id || ('p' + ev.idx);
        pieceFx[wkey] = pieceFx[wkey] || {};
        pieceFx[wkey].spin = 1.0;
        pieceFx[wkey].glow = 0.9;
        global.GlowAudio.playSkyFlick(2 + (ev.idx % 4));
        spawnSparkles(ev.piece.x, ev.piece.y, '#d6f5ff', 10, false);
      } else if (ev.type === 'cloud') {
        var ckey = ev.piece.id || ('p' + ev.idx);
        pieceFx[ckey] = pieceFx[ckey] || {};
        pieceFx[ckey].squash = 1.0;
        var cn = Math.max(0, Math.min(7, Math.round((1 - ev.piece.y / cfg.worldH) * 6)));
        global.GlowAudio.playSkyBounce(cn);
        spawnSparkles(ev.piece.x, ev.piece.y - 10, '#ffffff', 9, false);
      } else if (ev.type === 'tunnel') {
        var tkey = ev.piece.id || ('p' + ev.idx);
        pieceFx[tkey] = pieceFx[tkey] || {};
        pieceFx[tkey].glow = 0.9;
        global.GlowAudio.playSkyWind();
        spawnSparkles(ev.piece.x, ev.piece.y, '#e4fbff', 5, false);
      } else if (ev.type === 'floatback') {
        global.GlowAudio.playSkyFloatBack();
      } else if (ev.type === 'goal' && !winShown) {
        winShown = true;
        var earned = Math.max(1, Object.keys(collectedStars).length);
        global.GlowAudio.playSkyWin();
        spawnSparkles(cfg.goal.x, cfg.goal.y - 16, '#ffe57a', 20, false);
        spawnSparkles(cfg.goal.x, cfg.goal.y - 24, '#ffb5d8', 12, false);
        spawnRing(cfg.goal.x, cfg.goal.y - 10, '#fff4b8');
        if (appState) global.GlowState.setSkyStars(appState, currentLevel, earned);
        showWinCard(earned);
        syncUI();
      }
    }

    // Smooth camera follow on the active marble
    if (userMovedCamTimer <= 0) {
      var lead = marbles[0];
      var usableW = Math.max(240, viewW - 88);
      var targetX = lead.x - (usableW * 0.45) / zoom;
      var targetY = lead.y - (viewH * 0.48) / zoom;
      camX += (targetX - camX) * Math.min(1, dt * 4.5);
      camY += (targetY - camY) * Math.min(1, dt * 4.5);
      clampCamera();
    }
  }

  function showWinCard(earned) {
    if (!dom.winCard) return;
    dom.winStars.textContent = starsText(earned);
    if (earned === 3) dom.winText.textContent = 'Rainbow perfection!';
    else if (earned === 2) dom.winText.textContent = 'Lovely path!';
    else dom.winText.textContent = 'Made it to the basket!';
    dom.btnWinNext.classList.toggle('hidden', currentLevel >= LEVELS.length);
    dom.winCard.classList.remove('hidden');
  }

  /* ---------- Rich 3D Storybook Rendering ---------- */
  function drawBackground() {
    var grad = ctx.createLinearGradient(0, 0, 0, viewH);
    if (isNight) {
      grad.addColorStop(0, '#132242');
      grad.addColorStop(0.55, '#273e6c');
      grad.addColorStop(1, '#4b5f8c');
    } else {
      grad.addColorStop(0, '#4ca9e8');
      grad.addColorStop(0.55, '#9edcf7');
      grad.addColorStop(1, '#ffeecd');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Sun or Moon
    var orbX = viewW * 0.78, orbY = viewH * 0.24;
    var halo = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, 96);
    if (isNight) {
      halo.addColorStop(0, 'rgba(255,244,196,0.52)');
      halo.addColorStop(1, 'rgba(255,244,196,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(orbX, orbY, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff5cc'; ctx.beginPath(); ctx.arc(orbX, orbY, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b2e56'; ctx.beginPath(); ctx.arc(orbX + 10, orbY - 7, 22, 0, Math.PI * 2); ctx.fill();
      // Twinkling stars
      for (var st = 0; st < 22; st++) {
        var sx = ((st * 137) % 100) / 100 * viewW;
        var sy = ((st * 61) % 68) / 100 * viewH;
        var al = 0.35 + 0.55 * Math.sin(animTime * 2.2 + st);
        ctx.fillStyle = 'rgba(255,248,220,' + al.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, (st % 3 === 0) ? 2.1 : 1.3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      halo.addColorStop(0, 'rgba(255,248,195,0.75)');
      halo.addColorStop(1, 'rgba(255,240,165,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(orbX, orbY, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffed8f'; ctx.beginPath(); ctx.arc(orbX, orbY, 28, 0, Math.PI * 2); ctx.fill();
    }

    // Parallax fluffy layered 3D clouds
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      var cx = ((c.x + animTime * c.drift - camX * c.p) % (viewW + 460)) - 180;
      if (cx < -200) cx += viewW + 460;
      var cy = (c.y - camY * c.p * 0.65);
      if (cy < -120 || cy > viewH + 120) continue;
      drawPuffyCloud(cx, cy, 48 * c.s, isNight ? 0.35 + c.p * 0.25 : 0.6 + c.p * 0.32);
    }
  }

  function drawPuffyCloud(x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0.55, Math.min(1, alpha + 0.14));
    // Soft underside shadow silhouette (single smooth shape — zero circle seams!)
    ctx.fillStyle = isNight ? '#445982' : '#d2ecfa';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.18, size * 1.05, size * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Main fluffy top cloud puffs merged as one unified filled shape (no inner overlaps!)
    var puffGrad = ctx.createLinearGradient(0, -size * 0.72, 0, size * 0.38);
    if (isNight) {
      puffGrad.addColorStop(0, '#9fb5de');
      puffGrad.addColorStop(0.68, '#738bb8');
      puffGrad.addColorStop(1, '#556c98');
    } else {
      puffGrad.addColorStop(0, '#ffffff');
      puffGrad.addColorStop(0.68, '#f4fbff');
      puffGrad.addColorStop(1, '#d8eef9');
    }
    ctx.fillStyle = puffGrad;
    ctx.beginPath();
    ctx.arc(-size * 0.56, size * 0.04, size * 0.40, 0, Math.PI * 2);
    ctx.moveTo(size * 0.96, size * 0.06);
    ctx.arc(size * 0.58, size * 0.06, size * 0.38, 0, Math.PI * 2);
    ctx.moveTo(size * 0.38, -size * 0.22);
    ctx.arc(-size * 0.14, -size * 0.22, size * 0.52, 0, Math.PI * 2);
    ctx.moveTo(size * 0.70, -size * 0.14);
    ctx.arc(size * 0.28, -size * 0.14, size * 0.42, 0, Math.PI * 2);
    ctx.moveTo(size * 0.94, size * 0.10);
    ctx.ellipse(0, size * 0.10, size * 0.94, size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRainbowRail(pts, isPreview) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var trace = function () {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
    };

    if (isPreview) ctx.globalAlpha = 0.72;

    // 1. Soft drop shadow underneath
    ctx.save();
    ctx.translate(0, 7);
    ctx.strokeStyle = isNight ? 'rgba(10,16,38,0.34)' : 'rgba(42,92,135,0.22)';
    ctx.lineWidth = RAIL_RADIUS * 2.15;
    trace(); ctx.stroke();
    ctx.restore();

    // 2. Dark underside depth rim (makes the tube feel truly 3D!)
    ctx.strokeStyle = isNight ? '#3c3468' : '#7a5f98';
    ctx.lineWidth = RAIL_RADIUS * 2.15;
    trace(); ctx.stroke();

    // 3. Glossy vibrant rainbow body sweeping across the rail bounds
    var minX = pts[0][0], maxX = pts[0][0], minY = pts[0][1], maxY = pts[0][1];
    for (var k = 1; k < pts.length; k++) {
      if (pts[k][0] < minX) minX = pts[k][0];
      if (pts[k][0] > maxX) maxX = pts[k][0];
      if (pts[k][1] < minY) minY = pts[k][1];
      if (pts[k][1] > maxY) maxY = pts[k][1];
    }
    var rg = ctx.createLinearGradient(minX, minY, maxX + 1, maxY + 1);
    rg.addColorStop(0.0, '#ff808e');
    rg.addColorStop(0.2, '#ffb56b');
    rg.addColorStop(0.4, '#ffe975');
    rg.addColorStop(0.6, '#7be3a6');
    rg.addColorStop(0.8, '#6dcbf7');
    rg.addColorStop(1.0, '#c09bff');
    ctx.strokeStyle = rg;
    ctx.lineWidth = RAIL_RADIUS * 1.84;
    trace(); ctx.stroke();

    // 4. Crisp upper glossy highlight stripe
    ctx.save();
    ctx.translate(0, -3.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 4.6;
    trace(); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawHintPath(pts) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(255,244,185,0.68)' : 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 16]);
    ctx.lineDashOffset = -animTime * 42;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawStartChute(start) {
    ctx.save();
    ctx.translate(start.x, start.y);
    // Soft plush cloud pad holding the start chute
    drawPuffyCloud(-8, 12, 34, 0.96);
    // Brass curved dispenser tube
    var bg = ctx.createLinearGradient(-28, -28, 28, 22);
    bg.addColorStop(0, '#ffe399'); bg.addColorStop(0.55, '#d69745'); bg.addColorStop(1, '#8c5a26');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#633c18';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-34, -22, 46, 30, 14);
    ctx.fill(); ctx.stroke();
    // Mouth opening
    ctx.fillStyle = '#472814';
    ctx.beginPath(); ctx.ellipse(10, -7, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    // Preview marble gently waiting before rolling
    if (!isRolling) {
      drawMarble({ x: 0, y: 0, angle: animTime * 0.6, theme: mode === 'levels' ? currentLevel - 1 : 0, trail: [], floating: false });
    }
    ctx.restore();
  }

  function drawGoalBasket(goal) {
    if (!goal) return;
    ctx.save();
    ctx.translate(goal.x, goal.y);
    // Golden celebratory halo
    var g = ctx.createRadialGradient(0, -10, 8, 0, -10, 74);
    g.addColorStop(0, 'rgba(255,235,140,0.48)');
    g.addColorStop(1, 'rgba(255,235,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -10, 74, 0, Math.PI * 2); ctx.fill();
    // Cute fluttering ribbons under basket
    var sway = Math.sin(animTime * 3.2) * 5;
    ctx.strokeStyle = '#ff8ba7'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, 26); ctx.quadraticCurveTo(-24 + sway, 46, -18 + sway * 1.4, 58); ctx.stroke();
    ctx.strokeStyle = '#7de0f5';
    ctx.beginPath(); ctx.moveTo(22, 26); ctx.quadraticCurveTo(24 + sway, 44, 18 + sway * 1.3, 56); ctx.stroke();
    // Bouncy woven wicker basket
    var wg = ctx.createLinearGradient(-38, -10, 38, 28);
    wg.addColorStop(0, '#f0bb7d'); wg.addColorStop(0.55, '#cf8d4e'); wg.addColorStop(1, '#8c5326');
    ctx.fillStyle = wg; ctx.strokeStyle = '#693c1c'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, -14);
    ctx.lineTo(38, -14);
    ctx.lineTo(28, 28);
    ctx.quadraticCurveTo(0, 35, -28, 28);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Weave cross lines
    ctx.strokeStyle = 'rgba(105,60,28,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-35, 0); ctx.lineTo(35, 0);
    ctx.moveTo(-32, 14); ctx.lineTo(32, 14);
    ctx.moveTo(-14, -14); ctx.lineTo(-10, 29);
    ctx.moveTo(14, -14); ctx.lineTo(10, 29);
    ctx.stroke();
    // Soft plush basket rim
    ctx.fillStyle = '#a86734';
    ctx.beginPath(); ctx.roundRect(-42, -20, 84, 12, 6); ctx.fill(); ctx.stroke();
    // Floating little downward arrow sparkle inviting the marble!
    var bob = Math.sin(animTime * 4) * 5;
    ctx.fillStyle = '#fff5b0';
    ctx.beginPath(); ctx.moveTo(0, -34 + bob); ctx.lineTo(-10, -48 + bob); ctx.lineTo(10, -48 + bob); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawStar(st, collected) {
    if (collected) return;
    ctx.save();
    ctx.translate(st.x, st.y + Math.sin(animTime * 3 + st.x * 0.02) * 5);
    ctx.rotate(Math.sin(animTime * 2 + st.y * 0.01) * 0.14);
    var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,235,120,0.72)');
    glow.addColorStop(1, 'rgba(255,235,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#c47b1d'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? 19 : 9.2;
      var a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath(); ctx.arc(-4, -5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPiece(pc, isSelected, fx) {
    fx = fx || {};
    ctx.save();
    ctx.translate(pc.x, pc.y);

    if (isSelected) {
      ctx.strokeStyle = '#fff59c';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    if (pc.type === 'windmill') {
      var wang = getPieceAngle(pc);
      // Direction indicator arrow
      ctx.save();
      ctx.rotate(wang);
      ctx.fillStyle = 'rgba(255,250,210,0.82)';
      ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(42, -9); ctx.lineTo(42, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
      // Spinning 4 curved pastel sails
      var speed = 2.1 + (fx.spin || 0) * 14;
      ctx.save();
      ctx.rotate(animTime * speed);
      var sailCols = ['#ff9ea8', '#ffe382', '#82e6ba', '#82d4ff'];
      for (var s = 0; s < 4; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 2);
        ctx.fillStyle = sailCols[s];
        ctx.strokeStyle = '#735048'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-7, -38, 14, 34, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.roundRect(-4, -34, 5, 22, 3); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.fillStyle = '#c9784c'; ctx.strokeStyle = '#633722'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe5a3'; ctx.beginPath(); ctx.arc(-2, -2, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (pc.type === 'bell') {
      var swing = Math.sin(animTime * 16) * (fx.swing || 0) * 0.42;
      if ((fx.glow || 0) > 0) {
        ctx.fillStyle = 'rgba(255,238,140,' + ((fx.glow || 0) * 0.55).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
      }
      // Cute top bracket pin
      ctx.fillStyle = '#9e724a'; ctx.beginPath(); ctx.roundRect(-14, -26, 28, 7, 3.5); ctx.fill();
      ctx.rotate(swing);
      var bgr = ctx.createLinearGradient(-18, -18, 18, 18);
      bgr.addColorStop(0, '#fff3ab'); bgr.addColorStop(0.55, '#f2ba3d'); bgr.addColorStop(1, '#ad6d17');
      ctx.fillStyle = bgr; ctx.strokeStyle = '#754812'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.quadraticCurveTo(0, -24, 11, -18);
      ctx.bezierCurveTo(16, -2, 22, 10, 23, 15);
      ctx.lineTo(-23, 15);
      ctx.bezierCurveTo(-22, 10, -16, -2, -11, -18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Gloss dot & clapper
      ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.beginPath(); ctx.ellipse(-7, -4, 4, 8, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff98b6'; ctx.strokeStyle = '#754812'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 19, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (pc.type === 'cloud') {
      var sq = fx.squash || 0;
      ctx.scale(1 + sq * 0.22, 1 - sq * 0.24);
      // Rosy soft springy bouncy cloud!
      ctx.fillStyle = 'rgba(255,150,185,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 10, 52, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffeaf2'; ctx.strokeStyle = '#e089ad'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-28, 2, 18, 0, Math.PI * 2);
      ctx.arc(28, 2, 18, 0, Math.PI * 2);
      ctx.arc(0, -8, 22, 0, Math.PI * 2);
      ctx.ellipse(0, 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cute golden bounce swirl chevron
      ctx.strokeStyle = '#f28eb5'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(0, -7); ctx.lineTo(12, 2); ctx.stroke();
    } else if (pc.type === 'tunnel') {
      var tang = getPieceAngle(pc);
      ctx.rotate(tang);
      // Translucent glass sky-breeze hoop
      var tg = ctx.createLinearGradient(0, -32, 0, 32);
      tg.addColorStop(0, 'rgba(205,248,255,0.72)');
      tg.addColorStop(0.5, 'rgba(130,224,250,0.28)');
      tg.addColorStop(1, 'rgba(195,244,255,0.68)');
      ctx.fillStyle = tg;
      ctx.strokeStyle = (fx.glow || 0) > 0 ? '#ffffff' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(-64, -28, 128, 56, 28); ctx.fill(); ctx.stroke();
      // Animated rushing breeze ribbons
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (var w = 0; w < 3; w++) {
        var wy = -13 + w * 13;
        var off = ((animTime * 115 + w * 40) % 92) - 46;
        ctx.beginPath(); ctx.moveTo(off - 14, wy); ctx.lineTo(off + 14, wy); ctx.stroke();
      }
      // Friendly chevron arrow at exit
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath(); ctx.moveTo(74, 0); ctx.lineTo(58, -11); ctx.lineTo(58, 11); ctx.closePath(); ctx.fill();
    }

    // Subtle tiny brass pin marks fixed puzzle landmarks
    if (pc.fixed) {
      ctx.fillStyle = '#f4ca72';
      ctx.strokeStyle = '#734d1d';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  function drawMarble(m) {
    var useGold = Boolean(appState && global.GlowState.hasReward(appState, 'marble') && appState.skyUseGoldMarble);
    var th = useGold ? GOLDEN_THEME : MARBLE_THEMES[m.theme % MARBLE_THEMES.length];
    // Soft glowing ribbon trail
    if (m.trail && m.trail.length > 1) {
      ctx.save();
      for (var t = 0; t < m.trail.length - 1; t++) {
        var al = (t / m.trail.length) * (useGold ? 0.5 : 0.32);
        ctx.fillStyle = th.core;
        ctx.globalAlpha = al;
        ctx.beginPath();
        ctx.arc(m.trail[t].x, m.trail[t].y, MARBLE_R * (0.28 + 0.55 * (t / m.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(m.x, m.y);
    if (useGold) {
      var gh = ctx.createRadialGradient(0, 0, MARBLE_R * 0.4, 0, 0, MARBLE_R * 2.15);
      gh.addColorStop(0, 'rgba(255, 240, 130, 0.56)');
      gh.addColorStop(1, 'rgba(255, 220, 80, 0)');
      ctx.fillStyle = gh;
      ctx.beginPath(); ctx.arc(0, 0, MARBLE_R * 2.15, 0, Math.PI * 2); ctx.fill();
    }
    // Drop shadow
    ctx.fillStyle = 'rgba(20,38,65,0.22)';
    ctx.beginPath(); ctx.ellipse(2, MARBLE_R + 3, MARBLE_R * 0.9, 5, 0, 0, Math.PI * 2); ctx.fill();
    // 3D glossy glass sphere
    var rg = ctx.createRadialGradient(-MARBLE_R * 0.38, -MARBLE_R * 0.4, 2, 0, 0, MARBLE_R * 1.15);
    rg.addColorStop(0, '#ffffff');
    rg.addColorStop(0.28, th.core);
    rg.addColorStop(0.72, th.mid);
    rg.addColorStop(1, th.deep);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, MARBLE_R, 0, Math.PI * 2); ctx.fill();
    // Rotating inner glass swirl
    ctx.save();
    ctx.rotate(m.angle);
    ctx.strokeStyle = th.swirl;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, MARBLE_R * 0.52, -0.7, 1.5); ctx.stroke();
    ctx.restore();
    // Crisp specular shine dot
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.ellipse(-5, -5.5, 4.5, 2.8, -0.55, 0, Math.PI * 2); ctx.fill();
    // Floating rescue bubble when returning gently to start!
    if (m.floating) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.fillStyle = 'rgba(210,248,255,0.24)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, MARBLE_R + 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    drawBackground();

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    var cfg = getConfig();
    if (mode === 'levels' && cfg.hint && rails.length === 0) {
      drawHintPath(cfg.hint);
    }

    // Player-drawn rainbow rails
    for (var r = 0; r < rails.length; r++) drawRainbowRail(rails[r], false);
    if (activeStroke && activeStroke.length >= 2) drawRainbowRail(activeStroke, true);

    // Stars (Levels mode)
    if (mode === 'levels') {
      for (var s = 0; s < cfg.stars.length; s++) drawStar(cfg.stars[s], Boolean(collectedStars[s]));
    }

    // Start & Goal
    drawStartChute(cfg.start);
    if (cfg.goal) drawGoalBasket(cfg.goal);

    // Pieces
    var allPieces = getAllPieces();
    for (var p = 0; p < allPieces.length; p++) {
      var pc = allPieces[p];
      var isSel = !pc.fixed && pc.userIdx === selectedPieceIdx;
      drawPiece(pc, isSel, pieceFx[pc.id]);
    }

    // Floating ghost piece dragged from side tray
    if (trayDrag) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      drawPiece({ type: trayDrag.type, x: trayDrag.wx, y: trayDrag.wy, dir: 0 }, false, {});
      ctx.restore();
    }

    // Marbles
    for (var m = 0; m < marbles.length; m++) drawMarble(marbles[m]);

    // Sparkles, rings & floating musical notes
    for (var k = 0; k < particles.length; k++) {
      var pt = particles[k];
      var al = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = al;
      if (pt.ring) {
        ctx.strokeStyle = pt.col;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.stroke();
      } else if (pt.note) {
        ctx.fillStyle = pt.col;
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('♪', pt.x, pt.y);
      } else {
        ctx.fillStyle = pt.col;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * al, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  function loop(ts) {
    if (!active) return;
    if (!lastTs) lastTs = ts;
    var elapsed = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    accum += elapsed;
    while (accum >= FIXED_DT) {
      tick(FIXED_DT);
      accum -= FIXED_DT;
    }
    render();
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Pointer Events (1 finger draw/drag/erase, 2 fingers pan+zoom) ---------- */
  function bindEvents() {
    if (!canvas || canvas.dataset.skyBound) return;
    canvas.dataset.skyBound = '1';

    canvas.addEventListener('pointerdown', function (e) {
      if (!active) return;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        // Cancel any in-progress single-finger draw/drag so pinching NEVER leaves a stray line!
        activeStroke = null;
        draggingPieceIdx = -1;
        var pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        pinchStartZoom = zoom;
        var midX = (pts[0].x + pts[1].x) * 0.5;
        var midY = (pts[0].y + pts[1].y) * 0.5;
        var mw = screenToWorld(midX, midY);
        pinchWorldX = mw.x;
        pinchWorldY = mw.y;
        userMovedCamTimer = 3.0;
        return;
      }

      if (pointers.size !== 1) return;
      var w = screenToWorld(e.clientX, e.clientY);

      if (tool === 'erase') {
        selectedPieceIdx = -1;
        eraseAt(w.x, w.y);
        return;
      }

      // Check if user tapped/dragged one of their own placed pieces
      var hitIdx = findUserPieceAt(w.x, w.y);
      if (hitIdx >= 0 && !isRolling) {
        draggingPieceIdx = hitIdx;
        draggingPieceMoved = false;
        pieceDragOffX = userPieces[hitIdx].x - w.x;
        pieceDragOffY = userPieces[hitIdx].y - w.y;
        dragPieceOriginSnap = cloneSnapshot();
        selectedPieceIdx = hitIdx;
        syncUI();
        return;
      }

      selectedPieceIdx = -1;
      syncUI();
      if (!isRolling) {
        activeStroke = [[w.x, w.y]];
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!active || !pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        zoom = Math.max(minZoom, Math.min(maxZoom, pinchStartZoom * (dist / pinchStartDist)));
        var rect = canvas.getBoundingClientRect();
        var midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
        var midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
        camX = pinchWorldX - midX / zoom;
        camY = pinchWorldY - midY / zoom;
        clampCamera();
        userMovedCamTimer = 3.0;
        return;
      }

      var w = screenToWorld(e.clientX, e.clientY);
      if (tool === 'erase') {
        eraseAt(w.x, w.y);
        return;
      }
      if (draggingPieceIdx >= 0) {
        var nx = w.x + pieceDragOffX, ny = w.y + pieceDragOffY;
        if (Math.hypot(nx - userPieces[draggingPieceIdx].x, ny - userPieces[draggingPieceIdx].y) > 4) {
          draggingPieceMoved = true;
        }
        var cfg = getConfig();
        userPieces[draggingPieceIdx].x = Math.max(50, Math.min(cfg.worldW - 50, nx));
        userPieces[draggingPieceIdx].y = Math.max(50, Math.min(cfg.worldH - 50, ny));
        return;
      }
      if (activeStroke) {
        var last = activeStroke[activeStroke.length - 1];
        if (Math.hypot(w.x - last[0], w.y - last[1]) >= 9) {
          activeStroke.push([w.x, w.y]);
        }
      }
    });

    function endPtr(e) {
      pointers.delete(e.pointerId);
      if (draggingPieceIdx >= 0) {
        if (draggingPieceMoved && dragPieceOriginSnap) {
          undoStack.push(dragPieceOriginSnap);
          if (undoStack.length > 30) undoStack.shift();
          global.GlowAudio.playWoodTap(0.5);
        } else {
          global.GlowAudio.playSoftPop();
        }
        draggingPieceIdx = -1;
        dragPieceOriginSnap = null;
        syncUI();
      }
      if (activeStroke) {
        if (activeStroke.length >= 2) {
          var sm = smoothPoints(activeStroke);
          if (sm.length >= 2) {
            pushUndo();
            rails.push(sm);
            global.GlowAudio.playWoodTap(0.35 + Math.random() * 0.3);
          }
        }
        activeStroke = null;
        syncUI();
      }
    }
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    // Wheel zoom support for desktop previews
    canvas.addEventListener('wheel', function (e) {
      if (!active) return;
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      var before = screenToWorld(e.clientX, e.clientY);
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      zoom = Math.max(minZoom, Math.min(maxZoom, zoom * factor));
      camX = before.x - (e.clientX - rect.left) / zoom;
      camY = before.y - (e.clientY - rect.top) / zoom;
      clampCamera();
      userMovedCamTimer = 3.0;
    }, { passive: false });

    // Drag or tap pieces from side tray!
    for (var i = 0; i < dom.pieceBtns.length; i++) {
      (function (btn) {
        var pType = btn.getAttribute('data-piece');
        btn.addEventListener('pointerdown', function (e) {
          if (!active) return;
          e.preventDefault();
          var w = screenToWorld(e.clientX, e.clientY);
          trayDrag = { type: pType, wx: w.x, wy: w.y, startX: e.clientX, startY: e.clientY, moved: false };
          var onMove = function (ev) {
            if (!trayDrag) return;
            var nw = screenToWorld(ev.clientX, ev.clientY);
            trayDrag.wx = nw.x; trayDrag.wy = nw.y;
            if (Math.hypot(ev.clientX - trayDrag.startX, ev.clientY - trayDrag.startY) > 12) trayDrag.moved = true;
          };
          var onUp = function (ev) {
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            document.removeEventListener('pointercancel', onUp);
            if (!trayDrag) return;
            var cfg = getConfig();
            var px, py;
            if (trayDrag.moved) {
              var rw = screenToWorld(ev.clientX, ev.clientY);
              // Drop cleanly inside sky area (ignore if dropped back on right tray)
              if (ev.clientX > viewW - 88) { trayDrag = null; return; }
              px = rw.x; py = rw.y;
            } else {
              // Simple tap drops piece in open center of current view!
              px = camX + ((viewW - 92) * 0.5) / zoom;
              py = camY + (viewH * 0.48) / zoom;
            }
            pushUndo();
            userPieces.push({
              type: trayDrag.type,
              x: Math.max(60, Math.min(cfg.worldW - 60, px)),
              y: Math.max(60, Math.min(cfg.worldH - 60, py)),
              dir: 0
            });
            selectedPieceIdx = userPieces.length - 1;
            tool = 'draw';
            trayDrag = null;
            global.GlowAudio.playWoodTap(0.6);
            syncUI();
          };
          document.addEventListener('pointermove', onMove);
          document.addEventListener('pointerup', onUp);
          document.addEventListener('pointercancel', onUp);
        });
      })(dom.pieceBtns[i]);
    }

    // Toolbar buttons
    dom.modeLevels.addEventListener('click', function () {
      if (mode === 'levels') return;
      mode = 'levels';
      global.GlowAudio.playSoftPop();
      loadLevel(currentLevel);
    });
    dom.modeFree.addEventListener('click', function () {
      if (mode === 'free') return;
      mode = 'free';
      global.GlowAudio.playSoftPop();
      loadFreeSlot(activeSlot);
    });
    dom.levelPrev.addEventListener('click', function () {
      if (currentLevel > 1) { global.GlowAudio.playSoftPop(); loadLevel(currentLevel - 1); }
    });
    dom.levelNext.addEventListener('click', function () {
      if (currentLevel < LEVELS.length) { global.GlowAudio.playSoftPop(); loadLevel(currentLevel + 1); }
    });
    for (var sb = 0; sb < dom.slotBtns.length; sb++) {
      dom.slotBtns[sb].addEventListener('click', function (e) {
        var idx = Number(e.currentTarget.getAttribute('data-slot'));
        global.GlowAudio.playSoftPop();
        loadFreeSlot(idx);
      });
    }
    dom.saveSlotBtn.addEventListener('click', function () { saveCurrentFreeSlot(); });

    dom.btnDraw.addEventListener('click', function () { tool = 'draw'; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnErase.addEventListener('click', function () { tool = 'erase'; selectedPieceIdx = -1; global.GlowAudio.playSoftPop(); syncUI(); });
    dom.btnUndo.addEventListener('click', function () {
      if (undoStack.length === 0) return;
      var snap = undoStack.pop();
      rails = snap.rails;
      userPieces = snap.pieces;
      selectedPieceIdx = -1;
      global.GlowAudio.playSoftPop();
      syncUI();
    });
    dom.btnClear.addEventListener('click', function () {
      if (rails.length === 0 && userPieces.length === 0) return;
      global.GlowAudio.playSoftPop();
      dom.clearModal.classList.remove('hidden');
    });
    dom.btnCancelClear.addEventListener('click', function () {
      global.GlowAudio.playSoftPop();
      dom.clearModal.classList.add('hidden');
    });
    dom.btnConfirmClear.addEventListener('click', function () {
      pushUndo();
      rails = [];
      userPieces = [];
      selectedPieceIdx = -1;
      stopRolling();
      dom.clearModal.classList.add('hidden');
      global.GlowAudio.playSkyErase();
      syncUI();
    });
    dom.btnRoll.addEventListener('click', startRolling);
    dom.btnStop.addEventListener('click', function () { global.GlowAudio.playSoftPop(); stopRolling(); });

    dom.btnPieceTurn.addEventListener('click', function () {
      if (selectedPieceIdx < 0 || !userPieces[selectedPieceIdx]) return;
      pushUndo();
      var p = userPieces[selectedPieceIdx];
      var len = p.type === 'windmill' ? WINDMILL_ANGLES.length : TUNNEL_ANGLES.length;
      p.dir = ((p.dir || 0) + 1) % len;
      global.GlowAudio.playSoftPop();
      syncUI();
    });
    dom.btnPieceDel.addEventListener('click', function () {
      if (selectedPieceIdx < 0 || !userPieces[selectedPieceIdx]) return;
      pushUndo();
      spawnSparkles(userPieces[selectedPieceIdx].x, userPieces[selectedPieceIdx].y, '#fff6df', 8, false);
      userPieces.splice(selectedPieceIdx, 1);
      selectedPieceIdx = -1;
      global.GlowAudio.playSkyErase();
      syncUI();
    });

    dom.btnWinReplay.addEventListener('click', function () {
      dom.winCard.classList.add('hidden');
      startRolling();
    });
    dom.btnWinNext.addEventListener('click', function () {
      global.GlowAudio.playSoftPop();
      loadLevel(currentLevel + 1);
    });
    if (dom.btnGold) {
      dom.btnGold.addEventListener('click', function () {
        if (!appState || !global.GlowState.hasReward(appState, 'marble')) return;
        appState.skyUseGoldMarble = !appState.skyUseGoldMarble;
        global.GlowState.markRewardSeen(appState, 'marble');
        global.GlowState.save(appState);
        global.GlowAudio.playGlowDropChime(appState.skyUseGoldMarble ? 2 : 1);
        showSkyToast(appState.skyUseGoldMarble ? 'Golden marble on!' : 'Rainbow marbles on');
        syncUI();
      });
    }

    window.addEventListener('resize', function () { if (active) { resizeCanvas(); } });
  }

  function start(state, nightMode, opts) {
    appState = state;
    isNight = Boolean(nightMode);
    callbacks = opts || {};
    if (!dom.modeLevels) {
      grabDom();
      initClouds();
      bindEvents();
    }
    active = true;
    lastTs = 0;
    accum = 0;
    if (mode === 'levels') loadLevel(currentLevel);
    else loadFreeSlot(activeSlot);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    active = false;
    stopRolling();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (dom.clearModal) dom.clearModal.classList.add('hidden');
    if (dom.winCard) dom.winCard.classList.add('hidden');
  }

  function setNight(nightMode) {
    isNight = Boolean(nightMode);
  }

  global.GlowSky = {
    start: start,
    stop: stop,
    setNight: setNight,
    _physics: {
      LEVELS: LEVELS,
      MARBLE_R: MARBLE_R,
      RAIL_RADIUS: RAIL_RADIUS,
      smoothPoints: smoothPoints,
      createMarble: createMarble,
      stepMarblePhysics: stepMarblePhysics
    }
  };
})(window);
