/* Rich 3D-style storybook inline SVG art — consistent upper-left sunlight, layered cool green valleys, exact player-built homes, natural stream & flocks of birds */
(function (global) {
  'use strict';

  var WORLD_W = 1440;
  var WORLD_H = 720;

  var POND_POS       = { x: 720,  y: 428 };
  var PLOT_POS       = { x: 326,  y: 522 };
  var POTTERY_POS    = { x: 1126, y: 392 };
  var SHELF_POS      = { x: 1126, y: 556 };
  var BALLOON_POS    = { x: 970,  y: 448 };
  var MAGIC_TREE_POS = { x: 586,  y: 310 };
  var BAKERY_POS     = { x: 720,  y: 600 };

  // 20 cozy decoration slots framing the village, pond, stream, bridge, bakery, and pottery yard
  var DECORATION_SLOTS = [
    { x: 558,  y: 382, s: 0.94 }, { x: 882,  y: 378, s: 0.94 },
    { x: 580,  y: 526, s: 1.02 }, { x: 868,  y: 526, s: 1.02 },
    { x: 534,  y: 620, s: 1.04 }, { x: 474,  y: 584, s: 1.00 },
    { x: 970,  y: 580, s: 1.02 }, { x: 196,  y: 396, s: 0.96 },
    { x: 488,  y: 334, s: 0.90 }, { x: 162,  y: 576, s: 1.04 },
    { x: 404,  y: 626, s: 1.04 }, { x: 966,  y: 344, s: 0.92 },
    { x: 1288, y: 408, s: 0.96 }, { x: 1320, y: 544, s: 1.04 },
    { x: 1254, y: 622, s: 1.04 }, { x: 262,  y: 632, s: 1.04 },
    { x: 594,  y: 662, s: 1.04 }, { x: 878,  y: 652, s: 1.04 },
    { x: 524,  y: 454, s: 0.94 }, { x: 912,  y: 456, s: 0.94 }
  ];

  // Cozy nestled village homes (LEFT side, close and easy to tap!)
  var HOME_SLOTS = {
    snail:    { x: 288, y: 368, s: 0.56 },
    ladybird: { x: 444, y: 382, s: 0.54 },
    hedgehog: { x: 454, y: 514, s: 0.56 }
  };

  var RESIDENT_SLOTS = {
    snail:    { x: 348, y: 402, s: 0.38 },
    ladybird: { x: 496, y: 416, s: 0.38 },
    hedgehog: { x: 398, y: 544, s: 0.38 }
  };

  var _svgUid = 0;
  function nextPrefix() { _svgUid += 1; return 'u' + _svgUid + '-'; }

  function resolveTheme(themeOrNight) {
    if (themeOrNight === 'dawn' || themeOrNight === 'day' || themeOrNight === 'sunset' || themeOrNight === 'night') return themeOrNight;
    return themeOrNight ? 'night' : 'day';
  }

  function shadeHex(hex, amt) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex || '#e3b17e';
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function getPalette(theme) {
    if (theme === 'night') {
      // Bright, dreamy luminous twilight so everything stays clearly visible!
      return {
        sky: ['#20345c', '#355484', '#607fa8', '#8aa3bf'],
        orb: '#fff6cc', orbHalo: '#ffe49e', orbHaloOp: '0.68',
        ridge: ['#456680', '#324d63'],
        hillFar: ['#3f6c78', '#2d535c'],
        hillMid: ['#35665d', '#244b48'],
        meadow: ['#346956', '#265144', '#1d3e36'],
        meadowRim: '#4a856b',
        water: ['#74c3dc', '#3f84a8', '#245274'],
        stream: ['#74c4dc', '#3d82a4'],
        stone: ['#8298a2', '#4c6068'],
        leaf: ['#68ad88', '#3c7a64', '#234c44'],
        leafAlt: ['#7ec296', '#4a8d71', '#285a4b'],
        path: ['#7d8e88', '#566664'],
        cloudTop: '#d8e6f8', cloudBot: '#9ab0cc',
        isNight: true
      };
    }
    if (theme === 'dawn') {
      return {
        sky: ['#78b4e4', '#c2d8f0', '#f9d4cb', '#ffedd0'],
        orb: '#fff0ad', orbHalo: '#ffd4a0', orbHaloOp: '0.78',
        ridge: ['#9abca8', '#78a890'],
        hillFar: ['#89c49c', '#64a27b'],
        hillMid: ['#81c87e', '#589c60'],
        meadow: ['#86ca72', '#64ad5c', '#4a8a4b'],
        meadowRim: '#b2e48c',
        water: ['#b9f0f4', '#6bc4d8', '#3a86a8'],
        stream: ['#aeeaf4', '#60bcd4'],
        stone: ['#e8dfd0', '#a99d88'],
        leaf: ['#b2e686', '#6cb866', '#428047'],
        leafAlt: ['#ccefa0', '#7cc76e', '#4c8f4d'],
        path: ['#f6e9cc', '#d4be94'],
        cloudTop: '#fff7f2', cloudBot: '#e8c4c2',
        isNight: false
      };
    }
    if (theme === 'sunset') {
      return {
        sky: ['#5c74b0', '#b88ab4', '#f2a87e', '#ffe0a0'],
        orb: '#ffe694', orbHalo: '#ffb46e', orbHaloOp: '0.84',
        ridge: ['#849492', '#637a72'],
        hillFar: ['#7ea87e', '#588262'],
        hillMid: ['#7bb268', '#4f824e'],
        meadow: ['#7fb45e', '#5d924b', '#416c3c'],
        meadowRim: '#b8cc6e',
        water: ['#c4e8f4', '#66b2ca', '#386f8c'],
        stream: ['#a6dff0', '#5aa6be'],
        stone: ['#e6d5bd', '#9e8b74'],
        leaf: ['#c0d676', '#72a854', '#3f6e3a'],
        leafAlt: ['#d4e088', '#82b65e', '#4a7a42'],
        path: ['#f4dfc0', '#cba97d'],
        cloudTop: '#ffedd8', cloudBot: '#d99a8e',
        isNight: false
      };
    }
    return {
      sky: ['#56b4e8', '#8fd3f2', '#c8ecf7', '#f7f3da'],
      orb: '#ffef92', orbHalo: '#ffe484', orbHaloOp: '0.78',
      ridge: ['#9cccb4', '#74b294'],
      hillFar: ['#89cc9c', '#62ac7d'],
      hillMid: ['#78cc78', '#529e5c'],
      meadow: ['#82cf6a', '#60ae58', '#468a47'],
      meadowRim: '#b4ea86',
      water: ['#b6f3f7', '#5bc2da', '#2a82a6'],
      stream: ['#9febf7', '#52bad6'],
      stone: ['#e3ddc4', '#9e977b'],
      leaf: ['#aee87e', '#65ba61', '#3b7e44'],
      leafAlt: ['#c9f290', '#77ca68', '#478d4b'],
      path: ['#f4e7c6', '#cdb689'],
      cloudTop: '#ffffff', cloudBot: '#cfe6f2',
      isNight: false
    };
  }

  function sharedDefs(theme) {
    var p = getPalette(theme);
    return (
      '<defs>' +
        '<linearGradient id="gw-sky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.sky[0] + '"/>' +
          '<stop offset="38%" stop-color="' + p.sky[1] + '"/>' +
          '<stop offset="72%" stop-color="' + p.sky[2] + '"/>' +
          '<stop offset="100%" stop-color="' + p.sky[3] + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="gw-orb-halo" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="' + p.orbHalo + '" stop-opacity="' + p.orbHaloOp + '"/>' +
          '<stop offset="100%" stop-color="' + p.orbHalo + '" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="gw-ridge" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.ridge[0] + '"/><stop offset="100%" stop-color="' + p.ridge[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.hillFar[0] + '"/><stop offset="100%" stop-color="' + p.hillFar[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-hill-mid" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.hillMid[0] + '"/><stop offset="100%" stop-color="' + p.hillMid[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-meadow" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.meadow[0] + '"/><stop offset="48%" stop-color="' + p.meadow[1] + '"/><stop offset="100%" stop-color="' + p.meadow[2] + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="gw-water" cx="38%" cy="30%" r="72%">' +
          '<stop offset="0%" stop-color="' + p.water[0] + '"/><stop offset="45%" stop-color="' + p.water[1] + '"/><stop offset="100%" stop-color="' + p.water[2] + '"/>' +
        '</radialGradient>' +
        '<linearGradient id="gw-stream" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.stream[0] + '"/><stop offset="100%" stop-color="' + p.stream[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-stone-rim" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="' + p.stone[0] + '"/><stop offset="100%" stop-color="' + p.stone[1] + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="gw-tree-leaf" cx="30%" cy="24%" r="76%">' +
          '<stop offset="0%" stop-color="' + p.leaf[0] + '"/><stop offset="52%" stop-color="' + p.leaf[1] + '"/><stop offset="100%" stop-color="' + p.leaf[2] + '"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-tree-leaf-alt" cx="32%" cy="24%" r="74%">' +
          '<stop offset="0%" stop-color="' + p.leafAlt[0] + '"/><stop offset="52%" stop-color="' + p.leafAlt[1] + '"/><stop offset="100%" stop-color="' + p.leafAlt[2] + '"/>' +
        '</radialGradient>' +
        '<linearGradient id="gw-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9e714f"/><stop offset="42%" stop-color="#80573a"/><stop offset="100%" stop-color="#4e3322"/></linearGradient>' +
        '<linearGradient id="gw-wall-light" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4e0"/><stop offset="62%" stop-color="#ebd2b0"/><stop offset="100%" stop-color="#c6a27b"/></linearGradient>' +
        '<radialGradient id="gw-roof-terra" cx="32%" cy="24%" r="78%"><stop offset="0%" stop-color="#ec9670"/><stop offset="52%" stop-color="#cb6a4a"/><stop offset="100%" stop-color="#8a3d27"/></radialGradient>' +
        '<radialGradient id="gw-shadow" cx="46%" cy="50%" r="54%"><stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="72%" stop-color="rgba(16,38,26,0.14)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/></radialGradient>' +
        '<radialGradient id="gw-glow-amber" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="42%" stop-color="#ffd06b" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-glow-mint" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#d4fff0" stop-opacity="0.9"/><stop offset="42%" stop-color="#80ecc8" stop-opacity="0.38"/><stop offset="100%" stop-color="#80ecc8" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-glow-peach" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe7cc" stop-opacity="0.9"/><stop offset="42%" stop-color="#ffa97a" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffa97a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="gw-path" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.path[0] + '"/><stop offset="100%" stop-color="' + p.path[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-cloud" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.cloudTop + '"/><stop offset="100%" stop-color="' + p.cloudBot + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="hr-acorn" cx="34%" cy="26%" r="74%"><stop offset="0%" stop-color="#d69c66"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#693e20"/></radialGradient>' +
        '<radialGradient id="hr-leaf" cx="34%" cy="24%" r="74%"><stop offset="0%" stop-color="#aee886"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#367441"/></radialGradient>' +
        '<radialGradient id="hr-berry" cx="34%" cy="26%" r="72%"><stop offset="0%" stop-color="#faa59a"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#983b3a"/></radialGradient>' +
        '<linearGradient id="hr-rainbow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8599"/><stop offset="22%" stop-color="#ffbe66"/><stop offset="44%" stop-color="#fff078"/><stop offset="65%" stop-color="#7be8b0"/><stop offset="84%" stop-color="#72ccf7"/><stop offset="100%" stop-color="#c39eff"/></linearGradient>' +
        '<radialGradient id="gw-magic-aura" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/><stop offset="45%" stop-color="#9df2ff" stop-opacity="0.28"/><stop offset="100%" stop-color="#9df2ff" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-magic-leaf" cx="32%" cy="24%" r="76%"><stop offset="0%" stop-color="#e2fff4"/><stop offset="46%" stop-color="#78e2b2"/><stop offset="100%" stop-color="#34947e"/></radialGradient>' +
        '<linearGradient id="hw-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#e8ba8a"/><stop offset="45%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9b6a40"/></linearGradient>' +
        '<linearGradient id="hw-stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eef2ec"/><stop offset="100%" stop-color="#aeb8ae"/></linearGradient>' +
        '<linearGradient id="hw-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/></linearGradient>' +
        '<linearGradient id="hd-arch" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b67d50"/><stop offset="50%" stop-color="#8f5d38"/><stop offset="100%" stop-color="#5d3b22"/></linearGradient>' +
        '<radialGradient id="hd-round" cx="36%" cy="30%" r="70%"><stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/></radialGradient>' +
        '<linearGradient id="hd-petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/></linearGradient>' +
      '</defs>'
    );
  }

  function housePartDefs(p) {
    return (
      '<defs>' +
        '<radialGradient id="' + p + 'hr-acorn" cx="36%" cy="26%" r="74%"><stop offset="0%" stop-color="#d69c66"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#693e20"/></radialGradient>' +
        '<radialGradient id="' + p + 'hr-leaf" cx="36%" cy="24%" r="74%"><stop offset="0%" stop-color="#aee886"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#367441"/></radialGradient>' +
        '<radialGradient id="' + p + 'hr-berry" cx="35%" cy="26%" r="72%"><stop offset="0%" stop-color="#faa59a"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#983b3a"/></radialGradient>' +
        '<linearGradient id="' + p + 'hr-rainbow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8599"/><stop offset="22%" stop-color="#ffbe66"/><stop offset="44%" stop-color="#fff078"/><stop offset="65%" stop-color="#7be8b0"/><stop offset="84%" stop-color="#72ccf7"/><stop offset="100%" stop-color="#c39eff"/></linearGradient>' +
        '<linearGradient id="' + p + 'hw-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#e8ba8a"/><stop offset="45%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9b6a40"/></linearGradient>' +
        '<linearGradient id="' + p + 'hw-stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eef2ec"/><stop offset="100%" stop-color="#aeb8ae"/></linearGradient>' +
        '<linearGradient id="' + p + 'hw-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/></linearGradient>' +
        '<linearGradient id="' + p + 'hd-arch" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b67d50"/><stop offset="50%" stop-color="#8f5d38"/><stop offset="100%" stop-color="#5d3b22"/></linearGradient>' +
        '<radialGradient id="' + p + 'hd-round" cx="36%" cy="30%" r="70%"><stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/></radialGradient>' +
        '<linearGradient id="' + p + 'hd-petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/></linearGradient>' +
        '<radialGradient id="' + p + 'shadow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/></radialGradient>' +
        '<radialGradient id="' + p + 'glow-amber" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="40%" stop-color="#ffd06b" stop-opacity="0.42"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/></radialGradient>' +
      '</defs>'
    );
  }

  /* Soft 3D puffy cloud */
  function cloudSVG(x, y, s, delay) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
        '<g class="cloud-drift" style="animation-delay:' + delay + '" opacity="0.92">' +
          '<ellipse cx="0" cy="4" rx="46" ry="16" fill="url(#gw-cloud)"/>' +
          '<circle cx="-22" cy="-6" r="19" fill="url(#gw-cloud)"/>' +
          '<circle cx="18" cy="-8" r="21" fill="url(#gw-cloud)"/>' +
          '<circle cx="-2" cy="-16" r="23" fill="url(#gw-cloud)"/>' +
          '<ellipse cx="-10" cy="-22" rx="18" ry="8" fill="#ffffff" opacity="0.46"/>' +
        '</g>' +
      '</g>'
    );
  }

  /* Gentle gliding birds across the sky */
  function birdFlocksSVG() {
    return (
      '<g class="bird-flock" opacity="0.62">' +
        '<g transform="translate(0 92)">' +
          '<path class="bird-flap" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#3c5a6c" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path class="bird-flap" style="animation-delay:0.2s" transform="translate(22 -12) scale(0.85)" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#3c5a6c" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path class="bird-flap" style="animation-delay:0.4s" transform="translate(18 10) scale(0.75)" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#3c5a6c" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>' +
      '</g>' +
      '<g class="bird-flock bird-flock-slow" opacity="0.48">' +
        '<g transform="translate(0 132) scale(0.78)">' +
          '<path class="bird-flap" style="animation-delay:0.35s" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#48687a" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path class="bird-flap" style="animation-delay:0.55s" transform="translate(20 -8) scale(0.85)" d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#48687a" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>' +
      '</g>'
    );
  }

  /* 3D rounded tree (single upper-left sunlight, down-right ground shadow!) */
  function treeSVG(x, y, s, alt) {
    var crownGrad = alt ? 'url(#gw-tree-leaf-alt)' : 'url(#gw-tree-leaf)';
    return (
      '<g class="garden-tap-obj" data-tap="tree" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" style="cursor:pointer;">' +
        '<ellipse cx="10" cy="49" rx="38" ry="12" fill="url(#gw-shadow)"/>' +
        '<g class="tree-shake-target">' +
          '<path d="M-8 48 Q-7 22 -5 4 L5 4 Q7 22 9 48 Q0 52 -8 48 Z" fill="url(#gw-bark)"/>' +
          '<circle cx="-18" cy="2" r="21" fill="' + crownGrad + '"/>' +
          '<circle cx="19" cy="4" r="20" fill="' + crownGrad + '"/>' +
          '<circle cx="0" cy="-14" r="29" fill="' + crownGrad + '"/>' +
          '<ellipse cx="-12" cy="-26" rx="14" ry="8.5" fill="#f0ffd8" opacity="0.34" transform="rotate(-18 -12 -26)"/>' +
          '<circle cx="-14" cy="-6" r="2.8" fill="#ffe6f0" opacity="0.92"/>' +
          '<circle cx="12" cy="-19" r="2.5" fill="#fff4b8" opacity="0.92"/>' +
        '</g>' +
      '</g>'
    );
  }

  function windmillSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="windmill" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="10" cy="49" rx="38" ry="11" fill="url(#gw-shadow)"/>' +
        '<path d="M-21 48 L-12 -18 Q0 -26 12 -18 L21 48 Z" fill="url(#gw-wall-light)" stroke="#886d52" stroke-width="2.2"/>' +
        '<path d="M-17 -18 Q0 -45 17 -18 Z" fill="url(#gw-roof-terra)" stroke="#753622" stroke-width="2.2"/>' +
        '<ellipse cx="-6" cy="-29" rx="6" ry="3.2" fill="#ffd9c4" opacity="0.36" transform="rotate(-24 -6 -29)"/>' +
        '<path d="M-7 48 V32 A7 7 0 0 1 7 32 V48 Z" fill="url(#hd-arch)"/>' +
        '<circle cx="0" cy="-4" r="5" fill="#6b442b"/>' +
        '<g transform="translate(0 -4)">' +
          '<g class="windmill-spin sail-target">' +
            '<rect x="-4" y="-44" width="8" height="40" rx="3.5" fill="#f0dbb8" stroke="#855e3c" stroke-width="1.6"/>' +
            '<rect x="-4" y="4" width="8" height="40" rx="3.5" fill="#f0dbb8" stroke="#855e3c" stroke-width="1.6"/>' +
            '<rect x="-44" y="-4" width="40" height="8" rx="3.5" fill="#f0dbb8" stroke="#855e3c" stroke-width="1.6"/>' +
            '<rect x="4" y="-4" width="40" height="8" rx="3.5" fill="#f0dbb8" stroke="#855e3c" stroke-width="1.6"/>' +
            '<circle cx="0" cy="0" r="6.2" fill="url(#gw-roof-terra)" stroke="#633320" stroke-width="1.8"/>' +
          '</g>' +
        '</g>' +
      '</g>'
    );
  }

  function wishingWellSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="well" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="8" cy="25" rx="31" ry="9.5" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="-18" y="-22" width="5" height="32" rx="2" fill="url(#gw-bark)"/>' +
          '<rect x="13" y="-22" width="5" height="32" rx="2" fill="url(#gw-bark)"/>' +
          '<path d="M-27 -18 L0 -37 L27 -18 Z" fill="url(#gw-roof-terra)" stroke="#753622" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<rect x="-19" y="2" width="38" height="22" rx="8" fill="url(#gw-stone-rim)" stroke="#68726a" stroke-width="2"/>' +
          '<ellipse cx="0" cy="3" rx="17" ry="5.5" fill="url(#gw-water)" stroke="#68726a" stroke-width="1.8"/>' +
          '<g class="bucket-target"><line x1="0" y1="-16" x2="0" y2="1" stroke="#6b4b32" stroke-width="2"/><rect x="-6" y="-8" width="12" height="10" rx="2.5" fill="#a87549" stroke="#5d3c24" stroke-width="1.5"/></g>' +
        '</g>' +
      '</g>'
    );
  }

  function treeSwingSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="swing" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="12" cy="49" rx="38" ry="11" fill="url(#gw-shadow)"/>' +
        '<path d="M-12 48 Q-10 16 -8 -8 L6 -8 Q8 16 10 48 Z" fill="url(#gw-bark)"/>' +
        '<path d="M4 -8 Q34 -12 44 -4" stroke="#6e4b34" stroke-width="8" stroke-linecap="round" fill="none"/>' +
        '<circle cx="-18" cy="-16" r="24" fill="url(#gw-tree-leaf-alt)"/>' +
        '<circle cx="14" cy="-24" r="30" fill="url(#gw-tree-leaf)"/>' +
        '<circle cx="38" cy="-12" r="20" fill="url(#gw-tree-leaf-alt)"/>' +
        '<ellipse cx="-6" cy="-36" rx="16" ry="8.5" fill="#f0ffd8" opacity="0.34"/>' +
        '<g transform="translate(28 -6)">' +
          '<g class="swing-sway swing-target">' +
            '<line x1="-8" y1="0" x2="-8" y2="38" stroke="#7c563a" stroke-width="2"/>' +
            '<line x1="8" y1="0" x2="8" y2="38" stroke="#7c563a" stroke-width="2"/>' +
            '<rect x="-13" y="36" width="26" height="6" rx="3" fill="#c78a52" stroke="#6b4426" stroke-width="1.6"/>' +
          '</g>' +
        '</g>' +
      '</g>'
    );
  }

  function birdhouseSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="birdhouse" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="5" cy="31" rx="14" ry="4.2" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="-3" y="-6" width="6" height="36" rx="3" fill="url(#gw-bark)"/>' +
          '<rect x="-13" y="-24" width="26" height="22" rx="6" fill="#f4dd94" stroke="#8a6c34" stroke-width="1.9"/>' +
          '<path d="M-18 -22 L0 -36 L18 -22 Z" fill="url(#gw-roof-terra)" stroke="#753622" stroke-width="1.9" stroke-linejoin="round"/>' +
          '<circle cx="0" cy="-14" r="5" fill="#593c28"/>' +
          '<circle cx="0" cy="-13.5" r="2.8" fill="#6cc7e6"/>' +
          '<path d="M2.5 -14 L6 -13 L2.5 -12 Z" fill="#f49f46"/>' +
        '</g>' +
      '</g>'
    );
  }

  function sleepingCatSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="cat" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="5" cy="10" rx="23" ry="7.2" fill="url(#gw-shadow)"/>' +
        '<ellipse cx="0" cy="6" rx="20" ry="7" fill="#eca08e" opacity="0.82"/>' +
        '<g class="cat-breathe tap-bounce-target">' +
          '<ellipse cx="-2" cy="1" rx="15" ry="9.5" fill="#f4b674" stroke="#966134" stroke-width="1.7"/>' +
          '<path d="M-12 6 Q-20 8 -18 0" fill="none" stroke="#d9914e" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="10" cy="-2" r="8" fill="#f4b674" stroke="#966134" stroke-width="1.7"/>' +
          '<path d="M4 -8 L7 -14 L10 -8 M11 -8 L15 -14 L17 -7" fill="#f4b674" stroke="#966134" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<path d="M7 -2 Q9 -1 11 -2 M12 -2 Q14 -1 16 -2" stroke="#5b3a22" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="12" cy="1" r="1.4" fill="#e87a84"/>' +
        '</g>' +
      '</g>'
    );
  }

  function beeSVG(x, y, delay) {
    return (
      '<g class="garden-tap-obj" data-tap="bee" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<g class="bee-buzz tap-bounce-target" style="animation-delay:' + delay + '">' +
          '<ellipse cx="-2" cy="-5" rx="4.5" ry="2.8" fill="#e8f9ff" opacity="0.88"/>' +
          '<ellipse cx="3" cy="-5" rx="4.5" ry="2.8" fill="#e8f9ff" opacity="0.88"/>' +
          '<ellipse cx="0" cy="0" rx="6.5" ry="4.6" fill="#ffd94a" stroke="#593f16" stroke-width="1.2"/>' +
          '<line x1="-2" y1="-4.4" x2="-2" y2="4.4" stroke="#423015" stroke-width="2"/>' +
          '<line x1="2" y1="-4.4" x2="2" y2="4.4" stroke="#423015" stroke-width="2"/>' +
        '</g>' +
      '</g>'
    );
  }

  function butterflySVG(x, y, color, delay) {
    return (
      '<g class="garden-tap-obj" data-tap="butterfly" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<g class="firefly tap-bounce-target" style="animation-delay:' + delay + '">' +
          '<ellipse cx="-5" cy="-2" rx="6" ry="4" fill="' + color + '" transform="rotate(-24 -5 -2)"/>' +
          '<ellipse cx="5" cy="-2" rx="6" ry="4" fill="' + color + '" transform="rotate(24 5 -2)"/>' +
          '<ellipse cx="0" cy="0" rx="1.4" ry="4.8" fill="#5e4030"/>' +
        '</g>' +
      '</g>'
    );
  }

  function decorationSVG(type, variant) {
    if (type === 'flower') {
      var lightP = ['#ffd4e4', '#fff0a6', '#e0d6ff'][variant] || '#ffd4e4';
      var deepP = ['#ee83ab', '#f4be49', '#a691ea'][variant] || '#ee83ab';
      var center = ['#ffe47a', '#f2954d', '#fff0b3'][variant] || '#ffe47a';
      return '<g class="sway-soft"><ellipse cx="4" cy="3" rx="12" ry="4.2" fill="url(#gw-shadow)"/><path d="M0 0 Q-3 -14 0 -28" stroke="#47824d" stroke-width="4.2" stroke-linecap="round" fill="none"/><path d="M-1 -14 Q-13 -16 -14 -7 Q-6 -4 -1 -11 Z" fill="#6cc06d"/><path d="M0 -17 Q12 -20 14 -11 Q6 -7 0 -13 Z" fill="#7dcd76"/><g transform="translate(0 -29)"><circle cx="0" cy="-7.5" r="6.5" fill="' + deepP + '"/><circle cx="7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/><circle cx="4.4" cy="6.2" r="6.5" fill="' + deepP + '"/><circle cx="-4.4" cy="6.2" r="6.5" fill="' + deepP + '"/><circle cx="-7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/><circle cx="-1" cy="-6" r="4" fill="' + lightP + '" opacity="0.92"/><circle cx="0" cy="0" r="5" fill="' + center + '"/></g></g>';
    }
    if (type === 'mushroom') {
      var capTop = ['#ffaa99', '#ffd19c', '#f2c8e8'][variant] || '#ffaa99';
      var capBot = ['#c95347', '#d87a40', '#ab659b'][variant] || '#c95347';
      return '<g><ellipse cx="5" cy="3" rx="15" ry="5" fill="url(#gw-shadow)"/><path d="M-7 1 Q-6 -12 -4 -17 L4 -17 Q6 -12 7 1 Q0 4 -7 1 Z" fill="#f7ecda"/><ellipse cx="0" cy="-13" rx="14" ry="4.5" fill="#e3cfae"/><path d="M-18 -13 C-19 -33 19 -33 18 -13 Q0 -7 -18 -13 Z" fill="' + capBot + '"/><path d="M-16 -15 C-15 -31 12 -31 12 -18 Q-4 -10 -16 -15 Z" fill="' + capTop + '" opacity="0.78"/><circle cx="-7" cy="-18" r="2.9" fill="#fff9f0"/><circle cx="6" cy="-23" r="2.6" fill="#fff9f0"/></g>';
    }
    var glass = ['#ffe084', '#a8f7dc', '#ffc499'][variant] || '#ffe084';
    var haloUrl = ['url(#gw-glow-amber)', 'url(#gw-glow-mint)', 'url(#gw-glow-peach)'][variant] || 'url(#gw-glow-amber)';
    return '<g><ellipse cx="4" cy="4" rx="13" ry="4.5" fill="url(#gw-shadow)"/><path d="M0 2 L0 -34 Q0 -41 8 -39 L12 -36" stroke="#6c503d" stroke-width="4" fill="none" stroke-linecap="round"/><circle class="lantern-halo" cx="12" cy="-23" r="28" fill="' + haloUrl + '"/><g class="lantern-swing"><path d="M12 -36 L12 -31" stroke="#6c503d" stroke-width="2.2"/><rect x="5" y="-31" width="14" height="16" rx="6" fill="' + glass + '" stroke="#6f533e" stroke-width="1.8"/><rect x="8" y="-27" width="8" height="8" rx="4" fill="#fffef0" opacity="0.92"/></g></g>';
  }

  function potteryHutSVG(isNight) {
    return (
      '<g class="garden-tap-obj" data-tap="home" transform="translate(' + POTTERY_POS.x + ' ' + POTTERY_POS.y + ')" style="cursor:pointer;">' +
        '<ellipse cx="14" cy="65" rx="94" ry="20" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="42" y="-54" width="22" height="56" rx="6" fill="url(#gw-roof-terra)" stroke="#6e3e29" stroke-width="2.4"/>' +
          '<rect x="38" y="-60" width="30" height="10" rx="4" fill="#d98962" stroke="#6e3e29" stroke-width="2.2"/>' +
          '<circle class="float-slow" cx="53" cy="-74" r="9" fill="#fff5e8" opacity="0.58"/>' +
          '<rect x="-70" y="-12" width="140" height="76" rx="22" fill="url(#gw-wall-light)" stroke="#926c4b" stroke-width="2.6"/>' +
          '<path d="M-89 -4 C-82 -65 82 -65 89 -4 Q0 14 -89 -4 Z" fill="url(#gw-roof-terra)" stroke="#753622" stroke-width="2.8"/>' +
          '<ellipse cx="-32" cy="-34" rx="28" ry="10" fill="#ffdcc6" opacity="0.34" transform="rotate(-16 -32 -34)"/>' +
          '<circle cx="38" cy="24" r="24" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.96' : '0.45') + '"/>' +
          '<path d="M24 36 V20 A14 14 0 0 1 52 20 V36 Z" fill="#ffcf6e" stroke="#7a462b" stroke-width="2.2"/>' +
          '<path d="M-30 63 V26 A21 21 0 0 1 12 26 V63 Z" fill="url(#hd-arch)" stroke="#593520" stroke-width="2.4"/>' +
          '<circle cx="2" cy="40" r="3.4" fill="#ffe17d"/>' +
          '<g transform="translate(-50 10)"><g class="wheel-spin-mini"><circle cx="0" cy="6" r="12" fill="#e6be8c" stroke="#754c2e" stroke-width="2.2"/><circle cx="0" cy="6" r="4" fill="#c96d4e"/></g></g>' +
        '</g>' +
      '</g>'
    );
  }

  function hotAirBalloonSVG(x, y, isNight) {
    return (
      '<g class="garden-tap-obj" data-tap="balloon" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="10" cy="45" rx="30" ry="8.5" fill="url(#gw-shadow)"/>' +
        '<line x1="-18" y1="32" x2="-12" y2="10" stroke="#8a6544" stroke-width="1.8" opacity="0.78"/>' +
        '<rect x="-22" y="29" width="7" height="14" rx="3" fill="url(#gw-bark)" stroke="#54361f" stroke-width="1.4"/>' +
        '<g class="float-slow tap-bounce-target">' +
          '<circle cx="0" cy="3" r="16" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.96' : '0.42') + '"/>' +
          '<line x1="-9" y1="0" x2="-11" y2="14" stroke="#7d5a3b" stroke-width="1.8"/>' +
          '<line x1="9" y1="0" x2="11" y2="14" stroke="#7d5a3b" stroke-width="1.8"/>' +
          '<rect x="-15" y="13" width="30" height="17" rx="5" fill="#d89d60" stroke="#7c4e2a" stroke-width="2.1"/>' +
          '<line x1="-14" y1="20" x2="14" y2="20" stroke="#8e5a32" stroke-width="1.5" opacity="0.7"/>' +
          '<line x1="-14" y1="25" x2="14" y2="25" stroke="#8e5a32" stroke-width="1.5" opacity="0.7"/>' +
          '<rect x="-16" y="11" width="32" height="5" rx="2.5" fill="#b97b45" stroke="#6f4323" stroke-width="1.5"/>' +
          '<ellipse cx="0" cy="6" rx="3.4" ry="5" fill="#ffcf63"/>' +
          '<path d="M-12 2 C-35 -16 -37 -56 0 -64 C37 -56 35 -16 12 2 Z" fill="#ff8f8f" stroke="#994246" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<path d="M-8 2 C-20 -18 -20 -55 0 -64 C20 -55 20 -18 8 2 Z" fill="#ffe17d" opacity="0.96"/>' +
          '<path d="M-4 2 C-8 -20 -8 -56 0 -64 C8 -56 8 -20 4 2 Z" fill="#77d8f2" opacity="0.96"/>' +
          '<path d="M-29 -28 Q-14 -20 0 -27 Q14 -20 29 -28" fill="none" stroke="#fff9e8" stroke-width="3" stroke-linecap="round"/>' +
          '<ellipse cx="-14" cy="-42" rx="8" ry="13" fill="#ffffff" opacity="0.40" transform="rotate(18 -14 -42)"/>' +
          '<path d="M16 -52 C28 -38 26 -14 10 2 L12 2 C34 -16 36 -50 16 -52 Z" fill="#4a1d28" opacity="0.18"/>' +
          '<rect x="-12" y="-1" width="24" height="5" rx="2.5" fill="#d9a15d" stroke="#784f2b" stroke-width="1.5"/>' +
        '</g>' +
      '</g>'
    );
  }

  function magicTreeSVG(x, y, state, isNight) {
    var drops = (state && state.glowDrops) || 0;
    var stage = global.GlowState.getTreeStage(drops);
    var sc = [0.78, 0.86, 0.94, 1.02, 1.10, 1.18][stage] || 0.78;
    var auraR = [46, 58, 70, 84, 98, 116][stage] || 46;
    var auraOp = (isNight ? [0.62, 0.72, 0.82, 0.92, 0.98, 1.0] : [0.30, 0.42, 0.54, 0.66, 0.80, 0.94])[stage] || 0.3;

    var ornaments = '';
    if (stage >= 1) ornaments += '<circle cx="-18" cy="-8" r="4.2" fill="#ffe878"/><circle cx="16" cy="-12" r="4.0" fill="#ffe878"/>';
    if (stage >= 2) ornaments += '<circle cx="-24" cy="-22" r="5" fill="#ffa3b8"/><circle cx="-4" cy="-34" r="5.5" fill="#fff094"/><circle cx="20" cy="-26" r="5" fill="#92e6ff"/><circle cx="4" cy="-14" r="4.5" fill="#c79eff"/>';
    if (stage >= 3) ornaments += '<circle class="twinkle" cx="-36" cy="-28" r="3" fill="#fff7cc"/><circle class="twinkle" style="animation-delay:0.8s" cx="34" cy="-34" r="3.2" fill="#b8e8ff"/><circle class="twinkle" style="animation-delay:1.5s" cx="0" cy="-48" r="3.4" fill="#ffe0ff"/>';
    if (stage >= 4) ornaments += '<circle class="firefly" cx="-44" cy="-8" r="4" fill="#ffe680"/><circle class="firefly" style="animation-delay:1.3s" cx="42" cy="-14" r="4" fill="#ffe680"/><circle class="firefly" style="animation-delay:2.2s" cx="-22" cy="-50" r="3.6" fill="#fff5b8"/>';
    if (stage >= 5) ornaments += '<g class="lantern-swing"><line x1="-26" y1="-2" x2="-26" y2="8" stroke="#855a30" stroke-width="1.6"/><rect x="-31" y="8" width="10" height="12" rx="4.5" fill="#ffcf6e" stroke="#8f4c24" stroke-width="1.4"/></g><g class="lantern-swing" style="animation-delay:1.2s"><line x1="28" y1="-4" x2="28" y2="6" stroke="#855a30" stroke-width="1.6"/><rect x="23" y="6" width="10" height="12" rx="4.5" fill="#ffaa80" stroke="#8f4c24" stroke-width="1.4"/></g>';

    var trunkStroke = stage >= 4 ? '#f5cf7a' : '#5e3d28';
    return (
      '<g id="magic-tree-node" class="garden-tap-obj" data-tap="magictree" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="10" cy="41" rx="' + (40 * sc).toFixed(1) + '" ry="12" fill="url(#gw-shadow)"/>' +
        '<circle class="magic-aura-pulse" cx="0" cy="-14" r="' + auraR + '" fill="url(#gw-magic-aura)" opacity="' + auraOp + '"/>' +
        '<g class="tap-bounce-target" transform="translate(0 38) scale(' + sc.toFixed(3) + ') translate(0 -38)">' +
          '<path d="M-11 40 Q-8 14 -6 -6 L6 -6 Q8 14 11 40 Q0 44 -11 40 Z" fill="url(#gw-bark)" stroke="' + trunkStroke + '" stroke-width="1.6"/>' +
          '<ellipse cx="0" cy="18" rx="4.5" ry="6" fill="#fff2b0" opacity="' + (0.48 + stage * 0.1).toFixed(2) + '"/>' +
          '<circle cx="-22" cy="-6" r="24" fill="url(#gw-magic-leaf)"/>' +
          '<circle cx="22" cy="-6" r="23" fill="url(#gw-magic-leaf)"/>' +
          '<circle cx="0" cy="-24" r="31" fill="url(#gw-magic-leaf)"/>' +
          '<ellipse cx="-11" cy="-36" rx="16" ry="8.5" fill="#f0fffa" opacity="0.46" transform="rotate(-18 -11 -36)"/>' +
          ornaments +
        '</g>' +
      '</g>'
    );
  }

  function festivalLanternsSVG() {
    var coords = [
      [180, 180, 0.9, '0s', '#ffd070'], [360, 120, 0.72, '1.4s', '#ffaa80'],
      [510, 165, 0.85, '0.7s', '#ffe28c'], [690, 110, 1.0, '2.1s', '#ffbf7a'],
      [840, 150, 0.78, '1.1s', '#ffd878'], [1020, 125, 0.92, '0.4s', '#ffa888'],
      [1180, 175, 0.8, '1.9s', '#ffe696'], [1340, 130, 0.74, '2.7s', '#ffc875']
    ];
    var out = '<g class="festival-lantern-layer" opacity="0.96">';
    for (var i = 0; i < coords.length; i++) {
      var c = coords[i];
      out += '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')"><g class="festival-float" style="animation-delay:' + c[3] + '"><circle cx="0" cy="0" r="30" fill="url(#gw-glow-amber)" opacity="0.72"/><rect x="-10" y="-14" width="20" height="24" rx="8" fill="' + c[4] + '" stroke="#9e572b" stroke-width="1.6"/><rect x="-5" y="-6" width="10" height="10" rx="5" fill="#fffbe0" opacity="0.92"/></g></g>';
    }
    return out + '</g>';
  }

  function miniPotSVG(pot) {
    if (!pot || !Array.isArray(pot.radii)) return '';
    var ptsL = [], ptsR = [], h = (pot.height || 1.0) * 24;
    for (var i = 0; i < pot.radii.length; i++) {
      var y = -((i / (pot.radii.length - 1)) * h), x = pot.radii[i] * 11;
      ptsL.push((-x).toFixed(1) + ',' + y.toFixed(1));
      ptsR.unshift(x.toFixed(1) + ',' + y.toFixed(1));
    }
    var hasGalaxy = Array.isArray(pot.bands) && pot.bands.indexOf('galaxy') >= 0;
    var mainCol = (pot.bands && pot.bands[5] && pot.bands[5] !== 'galaxy') ? pot.bands[5] : (hasGalaxy ? '#46337a' : '#c97e54');
    var topCol = (pot.bands && pot.bands[11] && pot.bands[11] !== 'galaxy') ? pot.bands[11] : (hasGalaxy ? '#6d4fa8' : mainCol);
    var stars = hasGalaxy ? '<circle cx="-3" cy="' + (-h * 0.4).toFixed(1) + '" r="1.2" fill="#fff5b8"/><circle cx="3" cy="' + (-h * 0.65).toFixed(1) + '" r="1" fill="#c8f0ff"/>' : '';
    var shine = (pot.finish === 'glossy' || hasGalaxy)
      ? '<path d="M-3,' + (-h * 0.78).toFixed(1) + ' Q-4,' + (-h * 0.45).toFixed(1) + ' -2,' + (-h * 0.22).toFixed(1) + '" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.72"/>' : '';
    return '<g><polygon points="' + ptsL.concat(ptsR).join(' ') + '" fill="' + mainCol + '" stroke="rgba(55,34,20,0.4)" stroke-width="1.1"/><ellipse cx="0" cy="' + (-h).toFixed(1) + '" rx="' + (pot.radii[13] * 11).toFixed(1) + '" ry="2.2" fill="' + topCol + '"/>' + stars + shine + '</g>';
  }

  function potShelfSVG(pots) {
    var list = Array.isArray(pots) ? pots.slice(-12) : [];
    var potsHTML = '';
    for (var i = 0; i < list.length; i++) {
      var row = i < 6 ? 0 : 1, col = i % 6;
      potsHTML += '<g transform="translate(' + (-66 + col * 26.4).toFixed(1) + ' ' + (row === 0 ? -12 : 26) + ')">' + miniPotSVG(list[i]) + '</g>';
    }
    return (
      '<g transform="translate(' + SHELF_POS.x + ' ' + SHELF_POS.y + ')">' +
        '<ellipse cx="8" cy="41" rx="90" ry="11" fill="url(#gw-shadow)"/>' +
        '<rect x="-86" y="-22" width="9" height="62" rx="4" fill="url(#gw-bark)" stroke="#4f321e" stroke-width="1.6"/>' +
        '<rect x="77" y="-22" width="9" height="62" rx="4" fill="url(#gw-bark)" stroke="#4f321e" stroke-width="1.6"/>' +
        '<rect x="-90" y="-12" width="180" height="9" rx="4" fill="#d49d6a" stroke="#6d472c" stroke-width="1.6"/>' +
        '<rect x="-90" y="26" width="180" height="9" rx="4" fill="#c08a56" stroke="#6d472c" stroke-width="1.6"/>' +
        potsHTML +
      '</g>'
    );
  }

  function visitorSVG(type, hasSuitcase) {
    var suitcase = hasSuitcase
      ? '<g transform="translate(31 15)"><ellipse cx="3" cy="18" rx="12" ry="4" fill="rgba(20,40,30,0.22)"/><path d="M-5 -2 Q-5 -10 0 -10 Q5 -10 5 -2" fill="none" stroke="#6d482d" stroke-width="3"/><rect x="-13" y="-2" width="26" height="19" rx="5" fill="#dd9560" stroke="#7c5031" stroke-width="2"/><rect x="-6" y="-2" width="3" height="19" fill="#f7e0b2"/><rect x="3" y="-2" width="3" height="19" fill="#f7e0b2"/><circle cx="7.5" cy="9" r="2.3" fill="#ffe17d"/></g>'
      : '';
    if (type === 'snail') return '<svg viewBox="-48 -46 102 88"><ellipse cx="2" cy="31" rx="30" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-30 28 Q-20 12 2 14 Q16 15 20 7 Q24 1 29 7 Q31 18 22 29 Z" fill="#f7e2be" stroke="#9b7a54" stroke-width="2"/><line x1="21" y1="6" x2="27" y2="-9" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/><line x1="14" y1="8" x2="17" y2="-7" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/><circle cx="27" cy="-10" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/><circle cx="17" cy="-8" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/><circle cx="28" cy="-10" r="2" fill="#322722"/><circle cx="18" cy="-8" r="2" fill="#322722"/><circle cx="-8" cy="3" r="23" fill="#b96d3f" stroke="#7d4829" stroke-width="2.2"/><circle cx="-10" cy="1" r="20" fill="#eba771"/><path d="M-9 2 m-13 0 a13 13 0 1 1 26 0 a9 9 0 1 1 -18 0 a5 5 0 1 1 10 0" fill="none" stroke="#9f5830" stroke-width="3.2" stroke-linecap="round"/>' + suitcase + '</svg>';
    if (type === 'ladybird') return '<svg viewBox="-48 -46 102 88"><ellipse cx="2" cy="31" rx="27" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-16 24 L-22 30 M0 25 L-2 31 M14 23 L20 29" stroke="#362e34" stroke-width="3.2" stroke-linecap="round"/><circle cx="14" cy="4" r="12.5" fill="#463d46"/><path d="M16 -7 Q21 -17 26 -14 M11 -7 Q10 -17 4 -15" fill="none" stroke="#362e34" stroke-width="2.5"/><circle cx="19" cy="2" r="3.2" fill="#fff"/><circle cx="20" cy="2" r="1.6" fill="#201c1e"/><path d="M-25 22 C-29 -12 15 -18 15 22 Z" fill="#c73f45" stroke="#85272b" stroke-width="2"/><path d="M-22 16 C-24 -9 10 -14 12 15 Q-8 10 -22 16 Z" fill="#f06f6b"/><circle cx="-13" cy="6" r="3.8" fill="#3a3239"/><circle cx="-2" cy="-2" r="3.6" fill="#3a3239"/><circle cx="-1" cy="13" r="3.1" fill="#3a3239"/>' + suitcase + '</svg>';
    return '<svg viewBox="-48 -46 102 88"><ellipse cx="2" cy="31" rx="28" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-30 22 L-32 8 L-24 1 L-24 -10 L-13 -11 L-8 -21 L2 -15 L11 -20 L16 -7 L20 10 L14 27 Z" fill="#6f4c34" stroke="#4f3524" stroke-width="2"/><ellipse cx="6" cy="14" rx="19" ry="15.5" fill="#f7e3c6" stroke="#a6815c" stroke-width="1.8"/><circle cx="2" cy="-1" r="5" fill="#dfb98d"/><circle cx="23" cy="12" r="3.8" fill="#3a2a21"/><circle cx="14" cy="9" r="2.8" fill="#32241c"/><circle cx="13" cy="16.5" r="3.1" fill="#f29ea6" opacity="0.7"/>' + suitcase + '</svg>';
  }

  /* EXACT rounded-cell SVG path matching the Homes builder canvas! */
  function roundedCellPath(x, y, w, h, tl, tr, br, bl) {
    return 'M' + (x + tl).toFixed(1) + ' ' + y.toFixed(1) +
      ' L' + (x + w - tr).toFixed(1) + ' ' + y.toFixed(1) +
      (tr > 0 ? ' Q' + (x + w).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + (y + tr).toFixed(1) : '') +
      ' L' + (x + w).toFixed(1) + ' ' + (y + h - br).toFixed(1) +
      (br > 0 ? ' Q' + (x + w).toFixed(1) + ' ' + (y + h).toFixed(1) + ' ' + (x + w - br).toFixed(1) + ' ' + (y + h).toFixed(1) : '') +
      ' L' + (x + bl).toFixed(1) + ' ' + (y + h).toFixed(1) +
      (bl > 0 ? ' Q' + x.toFixed(1) + ' ' + (y + h).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + h - bl).toFixed(1) : '') +
      ' L' + x.toFixed(1) + ' ' + (y + tl).toFixed(1) +
      (tl > 0 ? ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + tl).toFixed(1) + ' ' + y.toFixed(1) : '') + ' Z';
  }

  /* Render player's EXACT custom outside design (blocks joined, exact positions, colours, roof above doors/windows, chimney!) */
  function customHomeSVG(customData, isNight) {
    if (!customData || !Array.isArray(customData.items) || customData.items.length === 0) return '';
    var items = customData.items;
    var c = 28; // matches 6x5 grid = 168x140 centered around (0, 0)
    var gx = -84, gy = -74;
    var blocks = items.filter(function (x) { return x.type === 'block'; });
    var hasB = function (col, row) {
      for (var i = 0; i < blocks.length; i++) if (blocks[i].col === col && blocks[i].row === row) return true;
      return false;
    };
    var rMax = c * 0.28;
    var out = '';

    // 1. Unified down-right ground shadow (one smooth ellipse under the wall!)
    if (blocks.length > 0) {
      var minSc = 99, maxSc = -1, maxSr = -1;
      for (var s = 0; s < blocks.length; s++) {
        if (blocks[s].col < minSc) minSc = blocks[s].col;
        if (blocks[s].col > maxSc) maxSc = blocks[s].col;
        if (blocks[s].row > maxSr) maxSr = blocks[s].row;
      }
      var shCx = gx + ((minSc + maxSc + 1) * 0.5) * c + 5;
      var shCy = gy + (maxSr + 1) * c + 3;
      var shRx = ((maxSc - minSc + 1) * 0.52) * c + 10;
      out += '<ellipse cx="' + shCx.toFixed(1) + '" cy="' + shCy.toFixed(1) + '" rx="' + shRx.toFixed(1) + '" ry="7.5" fill="url(#gw-shadow)"/>';
    } else {
      out += '<ellipse cx="6" cy="68" rx="54" ry="12" fill="url(#gw-shadow)"/>';
    }

    // 2. Unified continuous outer wall silhouette stroke
    var pad = 2.0;
    for (var o = 0; o < blocks.length; o++) {
      var ob = blocks[o];
      var ox = gx + ob.col * c, oy = gy + ob.row * c;
      var up = hasB(ob.col, ob.row - 1), dn = hasB(ob.col, ob.row + 1), lf = hasB(ob.col - 1, ob.row), rt = hasB(ob.col + 1, ob.row);
      out += '<path d="' + roundedCellPath(
        ox - (lf ? 0.5 : pad), oy - (up ? 0.5 : pad),
        c + (lf ? 0.5 : pad) + (rt ? 0.5 : pad), c + (up ? 0.5 : pad) + (dn ? 0.5 : pad),
        (!up && !lf) ? rMax : 0, (!up && !rt) ? rMax : 0, (!dn && !rt) ? rMax : 0, (!dn && !lf) ? rMax : 0
      ) + '" fill="#6b4d36"/>';
    }

    // 3. Joined painted wall blocks with subtle upper-left highlight
    for (var bi = 0; bi < blocks.length; bi++) {
      var b = blocks[bi];
      var bx = gx + b.col * c, by = gy + b.row * c;
      var u = hasB(b.col, b.row - 1), d = hasB(b.col, b.row + 1), l = hasB(b.col - 1, b.row), r = hasB(b.col + 1, b.row);
      var tl = (!u && !l) ? rMax - 1.4 : 0, tr = (!u && !r) ? rMax - 1.4 : 0, br = (!d && !r) ? rMax - 1.4 : 0, bl = (!d && !l) ? rMax - 1.4 : 0;
      out += '<path d="' + roundedCellPath(bx - (l ? 0.5 : 0), by - (u ? 0.5 : 0), c + (l ? 0.5 : 0) + (r ? 0.5 : 0), c + (u ? 0.5 : 0) + (d ? 0.5 : 0), tl, tr, br, bl) + '" fill="' + b.color + '"/>';
      if (!u) out += '<rect x="' + (bx + tl * 0.5).toFixed(1) + '" y="' + (by + 1).toFixed(1) + '" width="' + (c - tl * 0.5 - tr * 0.5).toFixed(1) + '" height="4" fill="#ffffff" opacity="0.26"/>';
      if (!d) out += '<rect x="' + (bx + bl * 0.5).toFixed(1) + '" y="' + (by + c - 4.5).toFixed(1) + '" width="' + (c - bl * 0.5 - br * 0.5).toFixed(1) + '" height="4.5" fill="#2a1a0c" opacity="0.14"/>';
    }

    // 4. Chimneys (behind roof)
    for (var ci = 0; ci < items.length; ci++) {
      var ch = items[ci];
      if (ch.type !== 'chimney') continue;
      var cx = gx + ch.col * c, cy = gy + ch.row * c;
      out +=
        '<rect x="' + (cx + c * 0.22).toFixed(1) + '" y="' + (cy - c * 0.16).toFixed(1) + '" width="' + (c * 0.56).toFixed(1) + '" height="' + (c * 1.12).toFixed(1) + '" rx="3.5" fill="' + ch.color + '" stroke="#5c3320" stroke-width="1.8"/>' +
        '<rect x="' + (cx + c * 0.14).toFixed(1) + '" y="' + (cy - c * 0.28).toFixed(1) + '" width="' + (c * 0.72).toFixed(1) + '" height="' + (c * 0.22).toFixed(1) + '" rx="3" fill="' + shadeHex(ch.color, 24) + '" stroke="#5c3320" stroke-width="1.6"/>' +
        '<circle class="float-slow" cx="' + (cx + c * 0.52).toFixed(1) + '" cy="' + (cy - c * 0.48).toFixed(1) + '" r="4.8" fill="#fffaf0" opacity="0.65"/>';
    }

    // 5. Roof (EXACT same span & height formula as game-homes.js — NEVER covers windows or doors!)
    for (var ri = 0; ri < items.length; ri++) {
      var rf = items[ri];
      if (rf.type.indexOf('roof_') !== 0) continue;
      var rw = c * 4.4, minC = 99, maxC = -1;
      for (var k = 0; k < blocks.length; k++) {
        if (blocks[k].row >= rf.row) {
          if (blocks[k].col < minC) minC = blocks[k].col;
          if (blocks[k].col > maxC) maxC = blocks[k].col;
        }
      }
      var rcx;
      if (maxC >= minC && rf.col >= minC && rf.col <= maxC) {
        rw = Math.max(c * 2.2, (maxC - minC + 1.56) * c);
        rcx = gx + ((minC + maxC + 1) * 0.5) * c;
      } else {
        rcx = gx + (rf.col + 0.5) * c;
      }
      var rx = rcx - rw * 0.5, ry = gy + (rf.row + 1.0) * c + 2, rh = c * 1.48;
      var rFill = rf.type === 'roof_rainbow' ? 'url(#hr-rainbow)' : rf.color;
      var rStroke = rf.type === 'roof_rainbow' ? '#70497d' : shadeHex(rf.color, -68);
      out += '<path d="M' + rx.toFixed(1) + ' ' + ry.toFixed(1) +
        ' C' + (rx + rw * 0.08).toFixed(1) + ' ' + (ry - rh * 1.18).toFixed(1) + ' ' +
        (rx + rw * 0.92).toFixed(1) + ' ' + (ry - rh * 1.18).toFixed(1) + ' ' +
        (rx + rw).toFixed(1) + ' ' + ry.toFixed(1) +
        ' Q' + (rx + rw * 0.5).toFixed(1) + ' ' + (ry + c * 0.08).toFixed(1) + ' ' +
        rx.toFixed(1) + ' ' + ry.toFixed(1) + ' Z" fill="' + rFill + '" stroke="' + rStroke + '" stroke-width="2.2"/>' +
        '<path d="M' + (rx + rw * 0.16).toFixed(1) + ' ' + (ry - rh * 0.34).toFixed(1) +
        ' Q' + (rx + rw * 0.36).toFixed(1) + ' ' + (ry - rh * 0.96).toFixed(1) + ' ' +
        (rx + rw * 0.68).toFixed(1) + ' ' + (ry - rh * 0.62).toFixed(1) +
        '" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.42"/>';
      if (rf.type === 'roof_berry') {
        out += '<circle cx="' + (rx + rw * 0.28).toFixed(1) + '" cy="' + (ry - rh * 0.34).toFixed(1) + '" r="4.2" fill="#fff8ee"/>' +
          '<circle cx="' + (rx + rw * 0.54).toFixed(1) + '" cy="' + (ry - rh * 0.62).toFixed(1) + '" r="4.8" fill="#fff8ee"/>' +
          '<circle cx="' + (rx + rw * 0.76).toFixed(1) + '" cy="' + (ry - rh * 0.30).toFixed(1) + '" r="3.8" fill="#fff8ee"/>';
      } else if (rf.type === 'roof_rainbow') {
        out += '<circle cx="' + (rx + rw * 0.30).toFixed(1) + '" cy="' + (ry - rh * 0.42).toFixed(1) + '" r="2.8" fill="#fffef0"/>' +
          '<circle cx="' + (rx + rw * 0.54).toFixed(1) + '" cy="' + (ry - rh * 0.68).toFixed(1) + '" r="3.2" fill="#fffef0"/>' +
          '<circle cx="' + (rx + rw * 0.74).toFixed(1) + '" cy="' + (ry - rh * 0.36).toFixed(1) + '" r="2.6" fill="#fffef0"/>';
      }
    }

    // 6. Doors & Windows (drawn ON TOP of roof so nothing is ever hidden!)
    for (var di = 0; di < items.length; di++) {
      var dr = items[di];
      if (dr.type.indexOf('door_') !== 0) continue;
      var dx = gx + dr.col * c, dy = gy + dr.row * c;
      if (dr.type === 'door_round') {
        out += '<circle cx="' + (dx + c * 0.5).toFixed(1) + '" cy="' + (dy + c * 0.54).toFixed(1) + '" r="' + (c * 0.36).toFixed(1) + '" fill="' + dr.color + '" stroke="' + shadeHex(dr.color, -68) + '" stroke-width="2"/>' +
          '<circle cx="' + (dx + c * 0.62).toFixed(1) + '" cy="' + (dy + c * 0.54).toFixed(1) + '" r="2.6" fill="#ffe582"/>';
      } else {
        out += '<path d="M' + (dx + c * 0.17).toFixed(1) + ' ' + (dy + c - 1).toFixed(1) +
          ' L' + (dx + c * 0.17).toFixed(1) + ' ' + (dy + c * 0.38).toFixed(1) +
          ' A' + (c * 0.33).toFixed(1) + ' ' + (c * 0.33).toFixed(1) + ' 0 0 1 ' + (dx + c * 0.83).toFixed(1) + ' ' + (dy + c * 0.38).toFixed(1) +
          ' L' + (dx + c * 0.83).toFixed(1) + ' ' + (dy + c - 1).toFixed(1) + ' Z" fill="' + dr.color + '" stroke="' + shadeHex(dr.color, -68) + '" stroke-width="2"/>' +
          '<circle cx="' + (dx + c * 0.66).toFixed(1) + '" cy="' + (dy + c * 0.64).toFixed(1) + '" r="2.5" fill="#ffe582"/>';
      }
    }
    for (var wi = 0; wi < items.length; wi++) {
      var wn = items[wi];
      if (wn.type !== 'window_round' && wn.type !== 'window_square') continue;
      var wx = gx + wn.col * c, wy = gy + wn.row * c, wcol = wn.color || '#ffe89c';
      if (isNight) {
        out += '<circle cx="' + (wx + c * 0.5).toFixed(1) + '" cy="' + (wy + c * 0.5).toFixed(1) + '" r="' + (c * 0.62).toFixed(1) + '" fill="url(#gw-glow-amber)" opacity="0.65"/>';
      }
      if (wn.type === 'window_square') {
        out += '<rect x="' + (wx + c * 0.18).toFixed(1) + '" y="' + (wy + c * 0.18).toFixed(1) + '" width="' + (c * 0.64).toFixed(1) + '" height="' + (c * 0.64).toFixed(1) + '" rx="5" fill="' + wcol + '" stroke="#6b482e" stroke-width="2.2"/>';
      } else {
        out += '<circle cx="' + (wx + c * 0.5).toFixed(1) + '" cy="' + (wy + c * 0.5).toFixed(1) + '" r="' + (c * 0.32).toFixed(1) + '" fill="' + wcol + '" stroke="#6b482e" stroke-width="2.2"/>';
      }
      out += '<line x1="' + (wx + c * 0.18).toFixed(1) + '" y1="' + (wy + c * 0.5).toFixed(1) + '" x2="' + (wx + c * 0.82).toFixed(1) + '" y2="' + (wy + c * 0.5).toFixed(1) + '" stroke="#6b482e" stroke-width="1.8"/>' +
        '<line x1="' + (wx + c * 0.5).toFixed(1) + '" y1="' + (wy + c * 0.18).toFixed(1) + '" x2="' + (wx + c * 0.5).toFixed(1) + '" y2="' + (wy + c * 0.82).toFixed(1) + '" stroke="#6b482e" stroke-width="1.8"/>';
    }

    return out;
  }

  function housePartSVG(part, index, p) {
    var pf = p || '';
    if (part === 'roof') {
      if (index === 0) return '<g><path d="M-9 10 Q-2 -20 11 -22" stroke="#684329" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M-90 9 C-86 -72 86 -72 90 9 Q0 30 -90 9 Z" fill="url(#' + pf + 'hr-acorn)" stroke="#5f3b21" stroke-width="2.8"/><path d="M-64 -10 Q-48 8 -34 -12 M-22 -24 Q0 0 22 -24 M34 -12 Q48 8 64 -10" stroke="#5f3b21" stroke-width="2.8" fill="none" stroke-linecap="round" opacity="0.5"/></g>';
      if (index === 1) return '<g><path d="M-96 13 C-88 -58 0 -80 30 -72 C78 -60 98 -12 96 17 Q0 28 -96 13 Z" fill="url(#' + pf + 'hr-leaf)" stroke="#33683b" stroke-width="2.8"/><path d="M-80 8 Q-4 -42 78 -4" fill="none" stroke="#c7f5ab" stroke-width="4.5" stroke-linecap="round" opacity="0.82"/></g>';
      if (index === 3) return '<g><path d="M-94 12 C-90 -72 90 -72 94 12 Q0 28 -94 12 Z" fill="url(#' + pf + 'hr-rainbow)" stroke="#7c508a" stroke-width="2.8"/><path d="M-76 6 C-70 -44 70 -44 76 6" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="5" stroke-linecap="round"/><circle cx="-38" cy="-22" r="4.5" fill="#fffef0"/><circle cx="8" cy="-36" r="5" fill="#fffef0"/><circle cx="48" cy="-16" r="4" fill="#fffef0"/></g>';
      return '<g><path d="M-92 12 C-90 -70 90 -70 92 12 Q0 26 -92 12 Z" fill="url(#' + pf + 'hr-berry)" stroke="#883333" stroke-width="2.8"/><circle cx="-46" cy="-16" r="10.5" fill="#fff7ec"/><circle cx="12" cy="-34" r="12.5" fill="#fff7ec"/><circle cx="54" cy="-12" r="9.5" fill="#fff7ec"/></g>';
    }
    if (part === 'walls') {
      if (index === 0) return '<g><rect x="-68" y="0" width="136" height="98" rx="23" fill="url(#' + pf + 'hw-wood)" stroke="#7c5030" stroke-width="2.8"/><path d="M-66 24 H66 M-66 48 H66 M-66 72 H66" stroke="#9b663d" stroke-width="2.6" opacity="0.65"/><circle class="window-glow" cx="39" cy="38" r="12" fill="#ffe799" stroke="#7c5030" stroke-width="2.6"/></g>';
      if (index === 1) return '<g><rect x="-68" y="0" width="136" height="98" rx="24" fill="url(#' + pf + 'hw-stone)" stroke="#6d786f" stroke-width="2.8"/><ellipse cx="-38" cy="24" rx="17" ry="10.5" fill="#aeb8ad"/><ellipse cx="38" cy="22" rx="15" ry="9.5" fill="#e6ebe4"/><ellipse cx="4" cy="37" rx="18" ry="11" fill="#bdc6bc"/><ellipse cx="-42" cy="64" rx="18" ry="11" fill="#dde4dc"/><ellipse cx="38" cy="68" rx="19" ry="12" fill="#b3bdb2"/></g>';
      return '<g><rect x="-68" y="0" width="136" height="98" rx="26" fill="url(#' + pf + 'hw-cream)" stroke="#b8a17d" stroke-width="2.8"/><rect x="-66" y="64" width="132" height="33" rx="16" fill="#dfcaa3" opacity="0.55"/><circle class="window-glow" cx="38" cy="38" r="14" fill="#ffea9c" stroke="#93714d" stroke-width="2.6"/></g>';
    }
    if (part === 'door') {
      if (index === 0) return '<g><path d="M-21 40 V12 A21 21 0 0 1 21 12 V40 Z" fill="url(#' + pf + 'hd-arch)" stroke="#553520" stroke-width="2.4"/><circle cx="11" cy="18" r="3.8" fill="#ffe078"/></g>';
      if (index === 1) return '<g><circle cx="0" cy="14" r="22.5" fill="url(#' + pf + 'hd-round)" stroke="#386649" stroke-width="2.4"/><circle cx="0" cy="14" r="4.5" fill="#ffe078"/></g>';
      return '<g><path d="M-21 40 V14 C-21 -7 21 -7 21 14 V40 Z" fill="url(#' + pf + 'hd-petal)" stroke="#954259" stroke-width="2.4"/><circle class="window-glow" cx="0" cy="12" r="7.5" fill="#fff3b5" stroke="#954259" stroke-width="2"/></g>';
    }
    if (index === 0) return '<g><ellipse cx="-26" cy="48" rx="13" ry="6.2" fill="#e6e2d5"/><ellipse cx="6" cy="52" rx="15" ry="6.6" fill="#f0ece0"/><ellipse cx="34" cy="46" rx="11" ry="5.6" fill="#dcded2"/></g>';
    if (index === 1) return '<g><rect x="-64" y="20" width="42" height="17" rx="5.5" fill="#9e6c44" stroke="#654126" stroke-width="2"/><circle cx="-55" cy="16" r="6.5" fill="#f99bc2"/><circle cx="-43" cy="13" r="7" fill="#ffe078"/><circle cx="-31" cy="17" r="6" fill="#a8e6be"/></g>';
    return '<g><path d="M52 -16 L66 -16 L66 1" fill="none" stroke="#614634" stroke-width="3.4"/><circle class="lantern-halo" cx="66" cy="12" r="24" fill="url(#' + pf + 'glow-amber)"/><rect x="58" y="0" width="16" height="19" rx="6.5" fill="#ffd970" stroke="#7d5e3b" stroke-width="2"/></g>';
  }

  function buildHouseSVG(config, isNight, highlightPart, useSharedGardenIds) {
    var cfg = config || {};
    var pf = useSharedGardenIds ? '' : nextPrefix();
    var defsHTML = useSharedGardenIds ? '' : housePartDefs(pf);
    var shadowId = useSharedGardenIds ? 'gw-shadow' : (pf + 'shadow');
    var glowId = useSharedGardenIds ? 'gw-glow-amber' : (pf + 'glow-amber');
    var wrapPart = function (part, tx, ty, content) {
      var inner = highlightPart === part ? '<g class="part-float-in">' + content + '</g>' : content;
      return '<g transform="translate(' + tx + ' ' + ty + ')">' + inner + '</g>';
    };
    var out = '<svg viewBox="-110 -96 220 214">' + defsHTML + '<ellipse cx="8" cy="96" rx="84" ry="18" fill="url(#' + shadowId + ')"/>';
    if (typeof cfg.walls === 'number') out += wrapPart('walls', 0, -4, housePartSVG('walls', cfg.walls, pf));
    else out += '<rect x="-64" y="0" width="128" height="92" rx="23" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.72)" stroke-width="3" stroke-dasharray="8 7"/>';
    if (isNight && typeof cfg.walls === 'number') out += '<circle cx="39" cy="34" r="26" fill="url(#' + glowId + ')" opacity="0.52"/>';
    if (typeof cfg.roof === 'number') out += wrapPart('roof', 0, -4, housePartSVG('roof', cfg.roof, pf));
    if (typeof cfg.door === 'number') out += wrapPart('door', -8, 52, housePartSVG('door', cfg.door, pf));
    if (typeof cfg.deco === 'number') out += wrapPart('deco', 0, 48, housePartSVG('deco', cfg.deco, pf));
    return out + '</svg>';
  }

  function partChoicePreviewSVG(part, index) {
    var pf = nextPrefix(), defs = housePartDefs(pf);
    if (part === 'roof') return '<svg viewBox="-100 -74 200 108">' + defs + housePartSVG('roof', index, pf) + '</svg>';
    if (part === 'walls') return '<svg viewBox="-80 -10 160 116">' + defs + housePartSVG('walls', index, pf) + '</svg>';
    if (part === 'door') return '<svg viewBox="-36 -18 72 68">' + defs + housePartSVG('door', index, pf) + '</svg>';
    if (index === 0) return '<svg viewBox="-52 32 104 36">' + defs + housePartSVG('deco', 0, pf) + '</svg>';
    if (index === 1) return '<svg viewBox="-72 2 58 42">' + defs + housePartSVG('deco', 1, pf) + '</svg>';
    return '<svg viewBox="42 -26 52 60">' + defs + housePartSVG('deco', 2, pf) + '</svg>';
  }

  // Rich 3D storybook village world (4 layered hills, readable night, natural hillside stream, birds, exact custom houses!)
  function renderGardenScene(container, state, themeOrNight) {
    var theme = resolveTheme(themeOrNight);
    var p = getPalette(theme);
    var isNight = p.isNight;
    var defs = sharedDefs(theme);

    var orbY = (theme === 'dawn' || theme === 'sunset') ? 168 : 96;
    var skyOrb = isNight
      ? '<g transform="translate(1060 94)"><g class="float-slow">' +
          '<circle cx="0" cy="0" r="96" fill="url(#gw-orb-halo)"/>' +
          '<circle cx="0" cy="0" r="30" fill="#fff6cf"/>' +
          '<circle cx="11" cy="-7" r="25" fill="#2c4875"/>' +
        '</g></g>' +
        '<circle class="twinkle" cx="190" cy="56" r="2.4" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:0.8s" cx="380" cy="78" r="2.1" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:1.5s" cx="560" cy="48" r="2.6" fill="#fffbe8"/>' +
        '<circle class="twinkle" style="animation-delay:0.4s" cx="780" cy="52" r="2.3" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:1.9s" cx="920" cy="84" r="2.0" fill="#d8eeff"/>' +
        '<circle class="twinkle" style="animation-delay:1.1s" cx="1220" cy="64" r="2.5" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:2.3s" cx="1350" cy="96" r="2.1" fill="#ffe6f5"/>' +
        cloudSVG(320, 118, 0.86, '0s') + cloudSVG(820, 112, 0.78, '5s')
      : '<g transform="translate(1060 ' + orbY + ')"><g class="float-slow">' +
          '<circle cx="0" cy="0" r="98" fill="url(#gw-orb-halo)"/>' +
          '<circle cx="0" cy="0" r="30" fill="' + p.orb + '"/>' +
          '<circle cx="-7" cy="-8" r="10" fill="#ffffff" opacity="0.42"/>' +
        '</g></g>' +
        cloudSVG(290, 104, 1.02, '0s') +
        cloudSVG(740, 86, 0.90, '4s') +
        cloudSVG(1260, 116, 0.84, '9s') +
        birdFlocksSVG();

    // Render homes: EXACT player custom build if saved, else fallback to classic saved house!
    var homesHTML = '';
    var visitors = ['snail', 'ladybird', 'hedgehog'];
    for (var v = 0; v < visitors.length; v++) {
      var vName = visitors[v], cfg = state.homes[vName];
      if (!cfg) continue;
      var custom = state.homeCustom && state.homeCustom[vName];
      var hs = HOME_SLOTS[vName], rs = RESIDENT_SLOTS[vName];
      var houseBody = (custom && Array.isArray(custom.items) && custom.items.length > 0)
        ? customHomeSVG(custom, isNight)
        : buildHouseSVG(cfg, isNight, null, true).replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      homesHTML +=
        '<g class="garden-tap-obj" data-tap="home" transform="translate(' + hs.x + ' ' + hs.y + ') scale(' + hs.s + ')" style="cursor:pointer;"><g class="tap-bounce-target">' +
          houseBody +
        '</g></g>' +
        '<g class="garden-tap-obj" data-tap="visitor" transform="translate(' + rs.x + ' ' + rs.y + ') scale(' + rs.s + ')" style="cursor:pointer;"><g class="bob-gentle tap-bounce-target">' +
          visitorSVG(vName, false).replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '') +
        '</g></g>';
    }

    var nextVisitor = global.GlowState.getNextVisitor(state);
    var plotHTML = nextVisitor
      ? '<g class="garden-tap-obj" data-tap="visitor" transform="translate(' + PLOT_POS.x + ' ' + PLOT_POS.y + ')" style="cursor:pointer;">' +
          '<ellipse cx="0" cy="18" rx="64" ry="24" fill="' + (isNight ? '#3d6e5e' : '#a4db82') + '" stroke="' + (isNight ? '#8fc4ad' : '#f4ebc4') + '" stroke-width="3" stroke-dasharray="9 7"/>' +
          '<g transform="translate(-30 -22) scale(0.76)"><g class="bob-gentle tap-bounce-target">' + visitorSVG(nextVisitor, true).replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '') + '</g></g>' +
          '<g transform="translate(38 -6)"><rect x="-3.5" y="-12" width="7" height="36" rx="3.5" fill="url(#gw-bark)"/><rect x="-20" y="-26" width="40" height="20" rx="7" fill="#e6ae73" stroke="#784f30" stroke-width="2.2"/><path d="M-9 -16 L0 -23 L9 -16 L6.5 -16 L6.5 -9 L-6.5 -9 L-6.5 -16 Z" fill="#fff7e2"/></g>' +
        '</g>'
      : '<g transform="translate(' + PLOT_POS.x + ' ' + (PLOT_POS.y + 12) + ')"><ellipse cx="0" cy="0" rx="54" ry="20" fill="rgba(255,244,210,0.22)" stroke="' + (isNight ? '#f2be72' : '#fff5c8') + '" stroke-width="2.6" stroke-dasharray="7 6"/></g>';

    var decosHTML = '';
    for (var i = 0; i < state.decorations.length; i++) {
      var d = state.decorations[i], pos = DECORATION_SLOTS[d.slot] || DECORATION_SLOTS[i % DECORATION_SLOTS.length];
      decosHTML += '<g class="garden-tap-obj" data-tap="' + d.type + '" transform="translate(' + pos.x + ' ' + pos.y + ') scale(' + pos.s + ')" style="cursor:pointer;"><g class="tap-bounce-target">' + decorationSVG(d.type, d.variant) + '</g></g>';
    }

    container.innerHTML =
      '<div id="garden-world-wrap" class="garden-world-wrap">' +
        '<svg class="garden-world-svg" viewBox="0 0 ' + WORLD_W + ' ' + WORLD_H + '" preserveAspectRatio="xMidYMid meet">' +
          defs +
          // 1. Rich multi-stop sky
          '<rect x="0" y="0" width="' + WORLD_W + '" height="420" fill="url(#gw-sky)"/>' +
          skyOrb +
          // 2. Four cool green layered valley hills for real picture-book depth!
          '<path d="M-30 226 Q180 144 430 212 Q700 132 980 214 Q1220 148 1470 220 L1470 720 L-30 720 Z" fill="url(#gw-ridge)"/>' +
          '<path d="M-30 264 Q220 184 480 248 Q730 186 1010 250 Q1240 198 1470 258 L1470 720 L-30 720 Z" fill="url(#gw-hill-far)"/>' +
          '<path d="M-30 300 Q260 236 520 282 Q780 226 1030 284 Q1250 238 1470 294 L1470 720 L-30 720 Z" fill="url(#gw-hill-mid)"/>' +
          '<path d="M-30 330 Q250 284 530 314 Q760 278 960 316 Q1210 288 1470 324 L1470 760 L-30 760 Z" fill="url(#gw-meadow)"/>' +
          // Subtle sunlit rim crest along the meadow curve
          '<path d="M-30 330 Q250 284 530 314 Q760 278 960 316 Q1210 288 1470 324" stroke="' + p.meadowRim + '" stroke-width="5" fill="none" opacity="0.28"/>' +

          // 3. Natural stream emerging from a rounded mossy spring alcove ON THE HILL (NOT hanging from the sky!)
          '<g id="garden-stream-group">' +
            // Soft grassy dark banks under stream so it sits firmly carved into the land
            '<path d="M806 294 Q774 316 774 340 Q774 360 736 376" stroke="rgba(26,58,42,0.28)" stroke-width="40" stroke-linecap="round" fill="none"/>' +
            '<path d="M806 292 Q774 314 774 338 Q774 358 736 374" stroke="url(#gw-stream)" stroke-width="29" stroke-linecap="round" fill="none"/>' +
            '<path d="M804 294 Q774 314 774 338 Q774 358 738 372" stroke="#eefdff" stroke-width="3.6" stroke-linecap="round" fill="none" opacity="0.62" stroke-dasharray="10 12" class="water-flow"/>' +
            // Mossy spring rock alcove covering the stream start seamlessly
            '<ellipse cx="812" cy="296" rx="28" ry="12" fill="url(#gw-shadow)"/>' +
            '<ellipse cx="798" cy="284" rx="24" ry="15" fill="url(#gw-stone-rim)"/>' +
            '<ellipse cx="820" cy="286" rx="18" ry="12" fill="url(#gw-stone-rim)"/>' +
            '<ellipse cx="808" cy="276" rx="16" ry="8" fill="' + p.leaf[0] + '" opacity="0.7"/>' +
          '</g>' +

          // 4. Proper connecting cobbled paths (village <-> pond <-> bridge <-> bakery <-> pottery yard)
          '<path d="M326 520 Q484 476 618 462 Q720 502 840 462 Q1000 448 1126 468" stroke="url(#gw-path)" stroke-width="30" stroke-linecap="round" fill="none" opacity="0.72"/>' +
          '<path d="M586 346 Q646 356 710 352 Q746 340 778 334 Q868 352 966 420" stroke="url(#gw-path)" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.58"/>' +
          '<path d="M720 486 L720 568" stroke="url(#gw-path)" stroke-width="26" stroke-linecap="round" fill="none" opacity="0.68"/>' +

          // 5. Charming arched wooden footbridge firmly seated on stone abutments over the stream!
          '<g transform="translate(772 338)">' +
            '<ellipse cx="2" cy="10" rx="44" ry="8" fill="rgba(18,46,42,0.28)"/>' +
            '<rect x="-42" y="0" width="14" height="14" rx="5" fill="url(#gw-stone-rim)"/>' +
            '<rect x="28" y="0" width="14" height="14" rx="5" fill="url(#gw-stone-rim)"/>' +
            '<path d="M-36 7 Q0 -15 36 7" stroke="#6c4529" stroke-width="11" stroke-linecap="round" fill="none"/>' +
            '<path d="M-34 5 Q0 -16 34 5" stroke="#d49b62" stroke-width="6.5" stroke-linecap="round" fill="none"/>' +
            '<path d="M-34 -8 Q0 -28 34 -8" stroke="#8f5d38" stroke-width="3.2" fill="none"/>' +
            '<line x1="-24" y1="0" x2="-24" y2="-11" stroke="#7c4f2e" stroke-width="3"/>' +
            '<line x1="0" y1="-7" x2="0" y2="-18" stroke="#7c4f2e" stroke-width="3"/>' +
            '<line x1="24" y1="0" x2="24" y2="-11" stroke="#7c4f2e" stroke-width="3"/>' +
          '</g>' +

          // Cozy village picket fence
          '<g transform="translate(152 356)" opacity="0.94"><ellipse cx="28" cy="10" rx="34" ry="4" fill="url(#gw-shadow)"/><rect x="0" y="-14" width="7" height="22" rx="3" fill="url(#gw-bark)"/><rect x="24" y="-16" width="7" height="24" rx="3" fill="url(#gw-bark)"/><rect x="48" y="-13" width="7" height="21" rx="3" fill="url(#gw-bark)"/><rect x="-4" y="-10" width="64" height="4.5" rx="2" fill="#c99568"/><rect x="-4" y="-2" width="64" height="4.5" rx="2" fill="#b47f52"/></g>' +

          // Framing trees
          treeSVG(110, 294, 0.94, false) + treeSVG(440, 266, 0.88, true) + treeSVG(906, 286, 0.92, false) + treeSVG(1338, 292, 1.02, true) +
          treeSVG(100, 526, 0.88, true) + treeSVG(1366, 560, 0.94, false) +

          // 6. CENTER: Glossy 3D Pond with mossy stone rim, inlet foam, pebbles, lily flowers & fish
          '<g transform="translate(' + POND_POS.x + ' ' + POND_POS.y + ')">' +
            '<ellipse cx="10" cy="16" rx="134" ry="77" fill="url(#gw-shadow)"/>' +
            '<ellipse cx="0" cy="8" rx="125" ry="69" fill="url(#gw-stone-rim)"/>' +
            '<ellipse cx="0" cy="4" rx="112" ry="59" fill="url(#gw-water)"/>' +
            // Glossy curved sky sheen upper-left
            '<ellipse cx="-32" cy="-22" rx="52" ry="18" fill="#ffffff" opacity="0.24" transform="rotate(-12 -32 -22)"/>' +
            // Soft inlet foam where stream meets pond
            '<ellipse class="shimmer-ring" cx="16" cy="-52" rx="22" ry="7" fill="none" stroke="#eefdff" stroke-width="2.2" opacity="0.68"/>' +
            '<ellipse class="shimmer-ring" cx="-22" cy="2" rx="32" ry="15" fill="none" stroke="#f0fdff" stroke-width="2" opacity="0.5"/>' +
            '<g transform="translate(-48 12)"><g class="bob-gentle"><ellipse cx="0" cy="0" rx="17" ry="9.5" fill="#5fb46b"/><path d="M0 0 L17 -3 L15 5 Z" fill="' + p.water[1] + '"/></g></g>' +
            '<g transform="translate(48 -10)"><g class="bob-gentle" style="animation-delay:1.2s"><ellipse cx="0" cy="0" rx="15" ry="8.5" fill="#68bf71"/><circle cx="1" cy="-4" r="5.5" fill="#f79ec0"/><circle cx="1" cy="-5" r="2.6" fill="#ffe17d"/></g></g>' +
            '<g transform="translate(-4 22)"><ellipse cx="0" cy="0" rx="10" ry="4.5" fill="#f9a45c"/><circle cx="6.5" cy="0" r="1.4" fill="#4f2d18"/></g>' +
          '</g>' +

          // Glowing Magic Tree connecting all 5 games!
          magicTreeSVG(MAGIC_TREE_POS.x, MAGIC_TREE_POS.y, state, isNight) +

          // Homes (exact custom builds!), plot, pottery hut & shelf, bakery & counter (newest 8 cakes!)
          homesHTML + plotHTML + potteryHutSVG(isNight) + potShelfSVG(state.pots) +
          bakerySVG(state.cakes, isNight) +

          // Hot-air balloon entrance to Sky Marble Path
          hotAirBalloonSVG(BALLOON_POS.x, BALLOON_POS.y, isNight) +

          // Tappable village surprises
          wishingWellSVG(224, 488) +
          birdhouseSVG(546, 392) +
          sleepingCatSVG(368, 434) +
          windmillSVG(1268, 326) +
          treeSwingSVG(966, 328) +

          // Decorations + bees + butterflies
          decosHTML +
          beeSVG(642, 492, '0s') + beeSVG(1002, 496, '1.6s') +
          butterflySVG(598, 378, '#ffd4e5', '0.4s') + butterflySVG(854, 412, '#ffe999', '2.1s') +
          (state.festivalOn && global.GlowState.hasReward(state, 'festival') ? festivalLanternsSVG() : '') +
        '</svg>' +

        '<button id="hotspot-pond" class="world-pill-btn" style="left:' + (POND_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POND_POS.y + 66) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Pond games"><span>Pond</span></button>' +
        '<button id="hotspot-homes" class="world-pill-btn" style="left:' + (PLOT_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((PLOT_POS.y + 38) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Visitor Homes"><span id="homes-pill-label">' + (global.GlowState.allHomesBuilt(state) ? 'Homes' : 'Build home') + '</span></button>' +
        '<button id="hotspot-pottery" class="world-pill-btn" style="left:' + (POTTERY_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POTTERY_POS.y + 68) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Magic Pottery Wheel"><span>Pottery</span></button>' +
        '<button id="hotspot-sky" class="world-pill-btn" style="left:' + (BALLOON_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((BALLOON_POS.y + 42) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Sky Marble Path"><span>Sky Path</span></button>' +
        '<button id="hotspot-cake" class="world-pill-btn" style="left:' + (BAKERY_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((BAKERY_POS.y + 72) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Cake Studio"><span>Bakery</span></button>' +
        '<button id="hotspot-tree" class="world-pill-btn tree-pill-btn" style="left:' + (MAGIC_TREE_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((MAGIC_TREE_POS.y + 34) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Magic Tree"><span>✦ ' + ((state && state.glowDrops) || 0) + '</span></button>' +

        '<div id="garden-fx" class="garden-fx" aria-hidden="true"></div>' +
      '</div>';
  }

  /* Exact miniature cake render used on the Bakery counter in the garden AND order preview pictures! */
  function miniCakeSVG(cake, scale) {
    if (!cake || typeof cake !== 'object') return '';
    var sc = scale || 1;
    var layers = Math.max(1, Math.min(3, cake.layers || 1));
    var shape = cake.shape || 'round';
    var sponge = cake.sponge || '#f6d89e';
    var cream = cake.cream || '#fffaf0';
    var hasCream = (typeof cake.creamCov === 'number' ? cake.creamCov : 0) >= 0.12 || (Array.isArray(cake.creamBlobs) && cake.creamBlobs.length > 0);
    var sideCol = hasCream ? cream : sponge;
    var sideDark = shadeHex(sideCol, -24);
    var topCol = hasCream ? cream : shadeHex(sponge, 10);
    var out = '<g transform="scale(' + sc.toFixed(2) + ')">';

    // Tiny plate shadow & ceramic rim
    out += '<ellipse cx="0" cy="4" rx="11" ry="4" fill="rgba(26,18,12,0.22)"/>' +
      '<ellipse cx="0" cy="2.5" rx="10.2" ry="3.4" fill="#fffaf2" stroke="#c8b6a0" stroke-width="0.9"/>';

    for (var l = 0; l < layers; l++) {
      var w = l === 0 ? 8.8 : (l === 1 ? 6.8 : 5.0);
      var h = 5.4;
      var yBot = 2 - l * 5.0;
      var yTop = yBot - h;
      if (shape === 'square') {
        out += '<rect x="' + (-w).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + (w * 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.6" fill="' + sideDark + '" stroke="rgba(68,42,26,0.45)" stroke-width="0.7"/>' +
          '<rect x="' + (-w).toFixed(1) + '" y="' + (yTop - 1.2).toFixed(1) + '" width="' + (w * 2).toFixed(1) + '" height="3.2" rx="1.4" fill="' + topCol + '" stroke="rgba(68,42,26,0.35)" stroke-width="0.6"/>';
      } else {
        out += '<rect x="' + (-w).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + (w * 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2.4" fill="' + sideDark + '" stroke="rgba(68,42,26,0.45)" stroke-width="0.7"/>' +
          '<ellipse cx="0" cy="' + yBot.toFixed(1) + '" rx="' + w.toFixed(1) + '" ry="2.2" fill="' + sideDark + '"/>' +
          '<ellipse cx="0" cy="' + yTop.toFixed(1) + '" rx="' + w.toFixed(1) + '" ry="' + (w * 0.34).toFixed(1) + '" fill="' + topCol + '" stroke="rgba(68,42,26,0.35)" stroke-width="0.6"/>';
        if (shape === 'heart') {
          out += '<path d="M0 ' + (yTop + 2.4).toFixed(1) + ' C-3 ' + (yTop + 0.5).toFixed(1) + ' -5 ' + (yTop - 1.6).toFixed(1) + ' -2.4 ' + (yTop - 2.4).toFixed(1) + ' C-1 ' + (yTop - 2.8).toFixed(1) + ' 0 ' + (yTop - 1.4).toFixed(1) + ' 0 ' + (yTop - 1.0).toFixed(1) + ' C0 ' + (yTop - 1.4).toFixed(1) + ' 1 ' + (yTop - 2.8).toFixed(1) + ' 2.4 ' + (yTop - 2.4).toFixed(1) + ' C5 ' + (yTop - 1.6).toFixed(1) + ' 3 ' + (yTop + 0.5).toFixed(1) + ' 0 ' + (yTop + 2.4).toFixed(1) + ' Z" fill="' + topCol + '" opacity="0.96"/>';
        }
      }
      // Subtle sponge strip peek when frosted so flavour colour shows cleanly!
      if (hasCream) {
        out += '<rect x="' + (-w + 0.8).toFixed(1) + '" y="' + (yBot - 2.6).toFixed(1) + '" width="' + (w * 2 - 1.6).toFixed(1) + '" height="1.3" fill="' + sponge + '" opacity="0.72"/>';
      }
    }

    var topY = 2 - (layers - 1) * 5.0 - 5.4;
    var topR = layers === 1 ? 8.2 : (layers === 2 ? 6.2 : 4.6);
    // Piped decorations peek
    if (Array.isArray(cake.pipes)) {
      for (var pi = 0; pi < Math.min(8, cake.pipes.length); pi++) {
        var pp = cake.pipes[pi];
        if (pp.type === 'line' && Array.isArray(pp.pts) && pp.pts.length >= 2) {
          var d = pp.pts.map(function (pt, idx) { return (idx === 0 ? 'M' : 'L') + (pt[0] * topR * 0.8).toFixed(1) + ' ' + (topY + pt[1] * topR * 0.3).toFixed(1); }).join(' ');
          out += '<path d="' + d + '" fill="none" stroke="' + pp.c + '" stroke-width="1.3" stroke-linecap="round"/>';
        } else {
          out += '<circle cx="' + ((pp.x || 0) * topR * 0.8).toFixed(1) + '" cy="' + (topY + (pp.y || 0) * topR * 0.32).toFixed(1) + '" r="' + (pp.type === 'swirl' ? '1.8' : '1.1') + '" fill="' + (pp.c || cream) + '" stroke="rgba(60,36,24,0.28)" stroke-width="0.4"/>';
        }
      }
    }

    // Exact toppings & lit candles
    if (Array.isArray(cake.toppings)) {
      for (var ti = 0; ti < Math.min(12, cake.toppings.length); ti++) {
        var tp = cake.toppings[ti];
        var tx = (tp.x || 0) * topR * 0.82;
        var ty = topY + (tp.y || 0) * topR * 0.32;
        if (tp.type === 'strawberry') out += '<circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.8).toFixed(1) + '" r="1.9" fill="#e64b5b"/>';
        else if (tp.type === 'blueberry') out += '<circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.5).toFixed(1) + '" r="1.4" fill="#4f66b5"/>';
        else if (tp.type === 'cherry') out += '<circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.9).toFixed(1) + '" r="1.7" fill="#c92c46"/>';
        else if (tp.type === 'blossom') out += '<circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.6).toFixed(1) + '" r="1.8" fill="#ffb8d2"/><circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.6).toFixed(1) + '" r="0.7" fill="#ffe878"/>';
        else if (tp.type === 'daisy') out += '<circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.6).toFixed(1) + '" r="1.8" fill="#ffffff"/><circle cx="' + tx.toFixed(1) + '" cy="' + (ty - 0.6).toFixed(1) + '" r="0.7" fill="#ffd44f"/>';
        else if (tp.type === 'sprinkles') out += '<circle cx="' + (tx - 1.1).toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="0.7" fill="#ff7ba0"/><circle cx="' + (tx + 1.0).toFixed(1) + '" cy="' + (ty - 0.5).toFixed(1) + '" r="0.7" fill="#78d8ff"/>';
        else if (tp.type === 'candle') {
          out += '<rect x="' + (tx - 0.8).toFixed(1) + '" y="' + (ty - 5.4).toFixed(1) + '" width="1.6" height="5.2" rx="0.6" fill="#fff09c" stroke="#b88438" stroke-width="0.4"/>';
          if (tp.lit) out += '<ellipse cx="' + tx.toFixed(1) + '" cy="' + (ty - 6.8).toFixed(1) + '" rx="1.1" ry="1.8" fill="#ffbf42"/>';
        }
      }
    }
    return out + '</g>';
  }

  /* Cute 3D-style pastel Bakery + wooden display counter showing newest 8 saved cakes! */
  function bakerySVG(cakes, isNight) {
    var list = Array.isArray(cakes) ? cakes.slice(-8) : [];
    var cakesHTML = '';
    for (var i = 0; i < list.length; i++) {
      var cx = -73.5 + i * 21.0;
      cakesHTML += '<g transform="translate(' + cx.toFixed(1) + ' 40)">' + miniCakeSVG(list[i], 0.92) + '</g>';
    }
    return (
      '<g class="garden-tap-obj" data-tap="bakery" transform="translate(' + BAKERY_POS.x + ' ' + BAKERY_POS.y + ')" style="cursor:pointer;">' +
        '<ellipse cx="10" cy="54" rx="102" ry="18" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          // Little cupcake chimney puff
          '<rect x="34" y="-50" width="16" height="28" rx="4" fill="#d99482" stroke="#7d4440" stroke-width="2"/>' +
          '<circle class="float-slow" cx="42" cy="-60" r="6.5" fill="#fff7f0" opacity="0.72"/>' +
          // Cozy cream walls with rounded top-left highlight
          '<rect x="-70" y="-22" width="140" height="58" rx="16" fill="url(#gw-wall-light)" stroke="#9e7464" stroke-width="2.4"/>' +
          // Warm glowing pastry window
          '<circle cx="-38" cy="10" r="18" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.92' : '0.42') + '"/>' +
          '<rect x="-56" y="-2" width="38" height="24" rx="9" fill="#ffe79e" stroke="#8f5c4e" stroke-width="2"/>' +
          '<line x1="-37" y1="-2" x2="-37" y2="22" stroke="#8f5c4e" stroke-width="1.6"/>' +
          // Cute pastel berry door
          '<path d="M22 36 V10 A15 15 0 0 1 52 10 V36 Z" fill="#f29cb4" stroke="#8a4459" stroke-width="2.2"/>' +
          '<circle cx="43" cy="21" r="2.6" fill="#ffe878"/>' +
          // Striped scalloped strawberry-and-cream awning
          '<path d="M-82 -14 C-78 -44 78 -44 82 -14 Z" fill="#ff9eb5" stroke="#8c4456" stroke-width="2.4"/>' +
          '<path d="M-54 -14 C-52 -40 -26 -40 -24 -14 Z" fill="#fff8ef"/>' +
          '<path d="M-12 -14 C-10 -41 10 -41 12 -14 Z" fill="#fff8ef"/>' +
          '<path d="M24 -14 C26 -40 52 -40 54 -14 Z" fill="#fff8ef"/>' +
          '<path d="M-82 -14 C-78 -44 78 -44 82 -14" fill="none" stroke="#8c4456" stroke-width="2.4"/>' +
          // Scalloped cream awning trim
          '<circle cx="-68" cy="-12" r="7" fill="#ff9eb5"/><circle cx="-54" cy="-12" r="7" fill="#fff8ef"/>' +
          '<circle cx="-40" cy="-12" r="7" fill="#ff9eb5"/><circle cx="-26" cy="-12" r="7" fill="#fff8ef"/>' +
          '<circle cx="-12" cy="-12" r="7" fill="#ff9eb5"/><circle cx="2" cy="-12" r="7" fill="#fff8ef"/>' +
          '<circle cx="16" cy="-12" r="7" fill="#ff9eb5"/><circle cx="30" cy="-12" r="7" fill="#fff8ef"/>' +
          '<circle cx="44" cy="-12" r="7" fill="#ff9eb5"/><circle cx="58" cy="-12" r="7" fill="#fff8ef"/>' +
          '<circle cx="72" cy="-12" r="7" fill="#ff9eb5"/>' +
          // Cute golden cupcake rooftop sign!
          '<g transform="translate(0 -44)">' +
            '<path d="M-12 6 L-9 -4 L9 -4 L12 6 Z" fill="#e0a672" stroke="#754c2e" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<path d="M-13 -3 C-14 -17 14 -17 13 -3 Z" fill="#ffb8cf" stroke="#8a4459" stroke-width="1.8"/>' +
            '<circle cx="0" cy="-16" r="3.8" fill="#e84a62"/>' +
          '</g>' +
        '</g>' +
        // Wooden bakery display counter holding the newest 8 exact cakes!
        '<g>' +
          '<rect x="-90" y="42" width="180" height="14" rx="5" fill="#c98e58" stroke="#6d472c" stroke-width="1.8"/>' +
          '<rect x="-86" y="38" width="172" height="7" rx="3.5" fill="#f7e6cf" stroke="#8a6144" stroke-width="1.6"/>' +
          cakesHTML +
        '</g>' +
      '</g>'
    );
  }

  function renderHomesBackdrop(container, themeOrNight) {
    if (!container) return;
    var theme = resolveTheme(themeOrNight);
    var p = getPalette(theme);
    var hbDefs =
      '<defs>' +
        '<linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.sky[0] + '"/><stop offset="48%" stop-color="' + p.sky[1] + '"/><stop offset="100%" stop-color="' + p.sky[3] + '"/>' +
        '</linearGradient>' +
        '<radialGradient id="hb-orb" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="' + p.orbHalo + '" stop-opacity="' + p.orbHaloOp + '"/><stop offset="100%" stop-color="' + p.orbHalo + '" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="hb-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.hillFar[0] + '"/><stop offset="100%" stop-color="' + p.hillFar[1] + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="hb-meadow" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + p.meadow[0] + '"/><stop offset="100%" stop-color="' + p.meadow[2] + '"/>' +
        '</linearGradient>' +
      '</defs>';
    var orb = p.isNight
      ? '<g transform="translate(220 96)"><circle cx="0" cy="0" r="64" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="#fff3c2"/><circle cx="9" cy="-6" r="20" fill="#2c4875"/></g>'
      : '<g transform="translate(220 96)"><circle cx="0" cy="0" r="68" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="' + p.orb + '"/></g>';
    container.innerHTML =
      '<svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice">' + hbDefs +
        '<rect x="0" y="0" width="800" height="420" fill="url(#hb-sky)"/>' + orb +
        '<path d="M-30 250 Q200 180 420 236 Q620 186 830 242 L830 440 L-30 440 Z" fill="url(#hb-hill-far)"/>' +
        '<path d="M-30 306 Q360 256 830 306 L830 440 L-30 440 Z" fill="url(#hb-meadow)"/>' +
      '</svg>';
  }

  function tabIconSVG(part) {
    if (part === 'roof') return '<svg viewBox="0 0 28 24"><path d="M2 14 L14 3 L26 14 Z" fill="currentColor" opacity="0.9"/></svg>';
    if (part === 'walls') return '<svg viewBox="0 0 28 24"><rect x="4" y="4" width="20" height="16" rx="4" fill="currentColor" opacity="0.9"/></svg>';
    if (part === 'door') return '<svg viewBox="0 0 28 24"><path d="M8 21 V11 A6 6 0 0 1 20 11 V21 Z" fill="currentColor" opacity="0.9"/></svg>';
    return '<svg viewBox="0 0 28 24"><path d="M14 2 L16.9 9.2 L24.5 9.8 L18.7 14.8 L20.5 22 L14 18 L7.5 22 L9.3 14.8 L3.5 9.8 L11.1 9.2 Z" fill="currentColor" opacity="0.9"/></svg>';
  }

  global.GlowArt = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    POND_POS: POND_POS,
    PLOT_POS: PLOT_POS,
    POTTERY_POS: POTTERY_POS,
    SHELF_POS: SHELF_POS,
    BALLOON_POS: BALLOON_POS,
    MAGIC_TREE_POS: MAGIC_TREE_POS,
    BAKERY_POS: BAKERY_POS,
    DECORATION_SLOTS: DECORATION_SLOTS,
    decorationSVG: decorationSVG,
    visitorSVG: visitorSVG,
    buildHouseSVG: buildHouseSVG,
    customHomeSVG: customHomeSVG,
    miniCakeSVG: miniCakeSVG,
    partChoicePreviewSVG: partChoicePreviewSVG,
    renderGardenScene: renderGardenScene,
    renderHomesBackdrop: renderHomesBackdrop,
    tabIconSVG: tabIconSVG
  };
})(window);
