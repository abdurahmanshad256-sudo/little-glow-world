/* Rich 2.5D storybook inline SVG art for Little Glow World — 2x wide x 1.5x tall garden with Pottery Hut & Pot Shelf */
(function (global) {
  'use strict';

  var WORLD_W = 1600;
  var WORLD_H = 720;

  var POND_POS    = { x: 800,  y: 410 };
  var PLOT_POS    = { x: 300,  y: 510 };
  var POTTERY_POS = { x: 1264, y: 374 };
  var SHELF_POS   = { x: 1264, y: 560 };

  // 20 spread-out decoration slots across left village, center pond, right pottery meadow & upper/lower groves
  var DECORATION_SLOTS = [
    { x: 640,  y: 358, s: 0.96 },
    { x: 966,  y: 362, s: 0.96 },
    { x: 668,  y: 512, s: 1.04 },
    { x: 942,  y: 516, s: 1.04 },
    { x: 802,  y: 590, s: 1.08 },
    { x: 540,  y: 582, s: 1.04 },
    { x: 1054, y: 584, s: 1.04 },
    { x: 144,  y: 382, s: 0.96 },
    { x: 468,  y: 352, s: 0.92 },
    { x: 116,  y: 592, s: 1.08 },
    { x: 444,  y: 626, s: 1.06 },
    { x: 1102, y: 366, s: 0.94 },
    { x: 1448, y: 392, s: 0.98 },
    { x: 1472, y: 542, s: 1.06 },
    { x: 1368, y: 618, s: 1.06 },
    { x: 244,  y: 636, s: 1.08 },
    { x: 696,  y: 648, s: 1.08 },
    { x: 918,  y: 648, s: 1.08 },
    { x: 546,  y: 448, s: 0.96 },
    { x: 1028, y: 452, s: 0.98 }
  ];

  // Spacious village spots for finished visitor homes in the LEFT zone
  var HOME_SLOTS = {
    snail:    { x: 274, y: 356, s: 0.48 },
    ladybird: { x: 438, y: 378, s: 0.46 },
    hedgehog: { x: 434, y: 518, s: 0.48 }
  };

  var RESIDENT_SLOTS = {
    snail:    { x: 326, y: 392, s: 0.40 },
    ladybird: { x: 486, y: 412, s: 0.38 },
    hedgehog: { x: 380, y: 548, s: 0.40 }
  };

  var _svgUid = 0;
  function nextPrefix() {
    _svgUid += 1;
    return 'u' + _svgUid + '-';
  }

  function sharedDefs(isNight) {
    return (
      '<defs>' +
        '<linearGradient id="gw-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#172643"/><stop offset="50%" stop-color="#29436b"/><stop offset="100%" stop-color="#587490"/>'
            : '<stop offset="0%" stop-color="#76c4ec"/><stop offset="48%" stop-color="#a8ddf2"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-orb-halo" cx="50%" cy="50%" r="50%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.58"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>'
            : '<stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>' : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-hill-mid" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2d5750"/><stop offset="100%" stop-color="#1f3f3d"/>' : '<stop offset="0%" stop-color="#8cd07d"/><stop offset="100%" stop-color="#62a864"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="56%" stop-color="#214039"/><stop offset="100%" stop-color="#18302c"/>' : '<stop offset="0%" stop-color="#84ca6d"/><stop offset="52%" stop-color="#69b05d"/><stop offset="100%" stop-color="#519450"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-water" cx="44%" cy="32%" r="68%">' +
          (isNight ? '<stop offset="0%" stop-color="#4e94b4"/><stop offset="50%" stop-color="#2d6386"/><stop offset="100%" stop-color="#1a3e5a"/>' : '<stop offset="0%" stop-color="#aef0f5"/><stop offset="44%" stop-color="#5ec2d8"/><stop offset="100%" stop-color="#2f85a6"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-stone-rim" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#5b7078"/><stop offset="100%" stop-color="#33454d"/>' : '<stop offset="0%" stop-color="#dfd9bc"/><stop offset="100%" stop-color="#9e987b"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-tree-leaf" cx="35%" cy="28%" r="72%">' +
          (isNight ? '<stop offset="0%" stop-color="#4a8d71"/><stop offset="100%" stop-color="#1c3f38"/>' : '<stop offset="0%" stop-color="#a8e27f"/><stop offset="56%" stop-color="#69ba64"/><stop offset="100%" stop-color="#3e8247"/>') +
        '</radialGradient>' +
        '<radialGradient id="gw-tree-leaf-alt" cx="38%" cy="28%" r="70%">' +
          (isNight ? '<stop offset="0%" stop-color="#559c7f"/><stop offset="100%" stop-color="#204940"/>' : '<stop offset="0%" stop-color="#c2ee8e"/><stop offset="54%" stop-color="#79c86a"/><stop offset="100%" stop-color="#498f4d"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-bark" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#6e4b34"/><stop offset="40%" stop-color="#996b4a"/><stop offset="100%" stop-color="#5b3d2b"/>' +
        '</linearGradient>' +
        '<radialGradient id="gw-shadow" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-glow-amber" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="42%" stop-color="#ffd06b" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-glow-mint" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#d4fff0" stop-opacity="0.9"/><stop offset="42%" stop-color="#80ecc8" stop-opacity="0.38"/><stop offset="100%" stop-color="#80ecc8" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-glow-peach" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffe7cc" stop-opacity="0.9"/><stop offset="42%" stop-color="#ffa97a" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffa97a" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="gw-path" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#536661"/><stop offset="100%" stop-color="#3a4a47"/>' : '<stop offset="0%" stop-color="#efe3be"/><stop offset="100%" stop-color="#d2c093"/>') +
        '</linearGradient>' +
        '<radialGradient id="hr-acorn" cx="38%" cy="28%" r="72%"><stop offset="0%" stop-color="#cf925d"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#6e4223"/></radialGradient>' +
        '<radialGradient id="hr-leaf" cx="36%" cy="24%" r="74%"><stop offset="0%" stop-color="#a6e380"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#387743"/></radialGradient>' +
        '<radialGradient id="hr-berry" cx="35%" cy="26%" r="72%"><stop offset="0%" stop-color="#f79f95"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#9e3e3d"/></radialGradient>' +
        '<linearGradient id="hw-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b98354"/><stop offset="28%" stop-color="#e3b17e"/><stop offset="76%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9e6d43"/></linearGradient>' +
        '<linearGradient id="hw-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e4e9e2"/><stop offset="100%" stop-color="#b4beb4"/></linearGradient>' +
        '<linearGradient id="hw-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/></linearGradient>' +
        '<linearGradient id="hd-arch" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#7c5132"/><stop offset="38%" stop-color="#b1784d"/><stop offset="100%" stop-color="#6c4529"/></linearGradient>' +
        '<radialGradient id="hd-round" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/></radialGradient>' +
        '<linearGradient id="hd-petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/></linearGradient>' +
      '</defs>'
    );
  }

  function housePartDefs(p) {
    return (
      '<defs>' +
        '<radialGradient id="' + p + 'hr-acorn" cx="38%" cy="28%" r="72%"><stop offset="0%" stop-color="#cf925d"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#6e4223"/></radialGradient>' +
        '<radialGradient id="' + p + 'hr-leaf" cx="36%" cy="24%" r="74%"><stop offset="0%" stop-color="#a6e380"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#387743"/></radialGradient>' +
        '<radialGradient id="' + p + 'hr-berry" cx="35%" cy="26%" r="72%"><stop offset="0%" stop-color="#f79f95"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#9e3e3d"/></radialGradient>' +
        '<linearGradient id="' + p + 'hw-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b98354"/><stop offset="28%" stop-color="#e3b17e"/><stop offset="76%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9e6d43"/></linearGradient>' +
        '<linearGradient id="' + p + 'hw-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e4e9e2"/><stop offset="100%" stop-color="#b4beb4"/></linearGradient>' +
        '<linearGradient id="' + p + 'hw-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/></linearGradient>' +
        '<linearGradient id="' + p + 'hd-arch" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#7c5132"/><stop offset="38%" stop-color="#b1784d"/><stop offset="100%" stop-color="#6c4529"/></linearGradient>' +
        '<radialGradient id="' + p + 'hd-round" cx="38%" cy="32%" r="70%"><stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/></radialGradient>' +
        '<linearGradient id="' + p + 'hd-petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/></linearGradient>' +
        '<radialGradient id="' + p + 'shadow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/></radialGradient>' +
        '<radialGradient id="' + p + 'glow-amber" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="40%" stop-color="#ffd06b" stop-opacity="0.42"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/></radialGradient>' +
      '</defs>'
    );
  }

  function treeSVG(x, y, s, alt) {
    var crownGrad = alt ? 'url(#gw-tree-leaf-alt)' : 'url(#gw-tree-leaf)';
    return (
      '<g class="garden-tap-tree" data-tap="tree" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" style="cursor:pointer;">' +
        '<ellipse cx="2" cy="48" rx="34" ry="11" fill="url(#gw-shadow)"/>' +
        '<g class="tree-shake-target">' +
          '<path d="M-8 48 Q-7 22 -5 4 L5 4 Q7 22 9 48 Q0 52 -8 48 Z" fill="url(#gw-bark)"/>' +
          '<circle cx="-18" cy="0" r="21" fill="' + crownGrad + '"/>' +
          '<circle cx="18" cy="2" r="20" fill="' + crownGrad + '"/>' +
          '<circle cx="0" cy="-14" r="28" fill="' + crownGrad + '"/>' +
          '<ellipse cx="-10" cy="-24" rx="14" ry="9" fill="#e8ffd1" opacity="0.28" transform="rotate(-18 -10 -24)"/>' +
          '<circle cx="-14" cy="-6" r="2.8" fill="#ffe6f0" opacity="0.9"/>' +
          '<circle cx="12" cy="-19" r="2.5" fill="#fff3b5" opacity="0.9"/>' +
        '</g>' +
      '</g>'
    );
  }

  function decorationSVG(type, variant) {
    if (type === 'flower') {
      var lightP = ['#ffd4e4', '#fff0a6', '#e0d6ff'][variant] || '#ffd4e4';
      var deepP = ['#ee83ab', '#f4be49', '#a691ea'][variant] || '#ee83ab';
      var center = ['#ffe47a', '#f2954d', '#fff0b3'][variant] || '#ffe47a';
      return (
        '<g class="sway-soft">' +
          '<ellipse cx="0" cy="2" rx="11" ry="4" fill="url(#gw-shadow)"/>' +
          '<path d="M0 0 Q-3 -14 0 -28" stroke="#47824d" stroke-width="4.2" stroke-linecap="round" fill="none"/>' +
          '<path d="M-1 -14 Q-13 -16 -14 -7 Q-6 -4 -1 -11 Z" fill="#6cc06d" stroke="#3f7c46" stroke-width="1"/>' +
          '<path d="M0 -17 Q12 -20 14 -11 Q6 -7 0 -13 Z" fill="#7dcd76" stroke="#3f7c46" stroke-width="1"/>' +
          '<g transform="translate(0 -29)">' +
            '<circle cx="0" cy="-7.5" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="4.4" cy="6.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="-4.4" cy="6.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="-7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="0" cy="-6" r="4" fill="' + lightP + '" opacity="0.9"/>' +
            '<circle cx="0" cy="0" r="5" fill="' + center + '"/>' +
            '<circle cx="-1.6" cy="-1.6" r="2" fill="#fffdf2" opacity="0.85"/>' +
          '</g>' +
        '</g>'
      );
    }
    if (type === 'mushroom') {
      var capTop = ['#ffaa99', '#ffd19c', '#f2c8e8'][variant] || '#ffaa99';
      var capBot = ['#c95347', '#d87a40', '#ab659b'][variant] || '#c95347';
      return (
        '<g>' +
          '<ellipse cx="0" cy="2" rx="14" ry="5" fill="url(#gw-shadow)"/>' +
          '<path d="M-7 1 Q-6 -12 -4 -17 L4 -17 Q6 -12 7 1 Q0 4 -7 1 Z" fill="#f7ecda"/>' +
          '<ellipse cx="0" cy="-13" rx="14" ry="4.5" fill="#e3cfae"/>' +
          '<path d="M-18 -13 C-19 -33 19 -33 18 -13 Q0 -7 -18 -13 Z" fill="' + capBot + '"/>' +
          '<path d="M-16 -15 C-15 -31 12 -31 12 -18 Q-4 -10 -16 -15 Z" fill="' + capTop + '" opacity="0.75"/>' +
          '<ellipse cx="-7" cy="-24" rx="5.5" ry="2.8" fill="#fffaf2" opacity="0.55" transform="rotate(-24 -7 -24)"/>' +
          '<circle cx="-7" cy="-18" r="2.9" fill="#fff9f0" opacity="0.95"/>' +
          '<circle cx="6" cy="-23" r="2.6" fill="#fff9f0" opacity="0.95"/>' +
          '<circle cx="2" cy="-15" r="2.0" fill="#fff9f0" opacity="0.9"/>' +
        '</g>'
      );
    }
    var glass = ['#ffe084', '#a8f7dc', '#ffc499'][variant] || '#ffe084';
    var haloUrl = ['url(#gw-glow-amber)', 'url(#gw-glow-mint)', 'url(#gw-glow-peach)'][variant] || 'url(#gw-glow-amber)';
    return (
      '<g>' +
        '<ellipse cx="0" cy="3" rx="12" ry="4.5" fill="url(#gw-shadow)"/>' +
        '<path d="M0 2 L0 -34 Q0 -41 8 -39 L12 -36" stroke="#6c503d" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<circle class="lantern-halo" cx="12" cy="-23" r="28" fill="' + haloUrl + '"/>' +
        '<g class="lantern-swing">' +
          '<path d="M12 -36 L12 -31" stroke="#6c503d" stroke-width="2.2"/>' +
          '<rect x="5" y="-31" width="14" height="16" rx="6" fill="' + glass + '" stroke="#6f533e" stroke-width="1.8"/>' +
          '<rect x="8" y="-27" width="8" height="8" rx="4" fill="#fffef0" opacity="0.92"/>' +
          '<rect x="6" y="-33" width="12" height="3.5" rx="1.7" fill="#6f533e"/>' +
          '<rect x="6" y="-16" width="12" height="3" rx="1.5" fill="#6f533e"/>' +
        '</g>' +
      '</g>'
    );
  }

  // Cozy 2.5D Pottery Workshop Hut in the RIGHT garden zone
  function potteryHutSVG(isNight) {
    return (
      '<g class="garden-tap-pottery" data-tap="home" transform="translate(' + POTTERY_POS.x + ' ' + POTTERY_POS.y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="64" rx="92" ry="22" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          // Little brick kiln chimney
          '<rect x="44" y="-56" width="22" height="58" rx="6" fill="#b46a49" stroke="#6e3e29" stroke-width="2.6"/>' +
          '<rect x="40" y="-62" width="30" height="10" rx="4" fill="#c97b55" stroke="#6e3e29" stroke-width="2.4"/>' +
          // Soft puff of kiln smoke
          '<circle class="float-slow" cx="55" cy="-76" r="9" fill="#fff5e8" opacity="0.58"/>' +
          '<circle class="float-slow" style="animation-delay:1.4s" cx="68" cy="-90" r="7" fill="#fff5e8" opacity="0.42"/>' +
          // Warm clay cottage walls
          '<rect x="-72" y="-12" width="144" height="76" rx="22" fill="#f0d9bc" stroke="#9e7652" stroke-width="2.8"/>' +
          '<rect x="-70" y="34" width="140" height="28" rx="14" fill="#d9b790" opacity="0.55"/>' +
          // Curved terracotta tiled roof
          '<path d="M-92 -4 C-86 -66 86 -66 92 -4 Q0 14 -92 -4 Z" fill="#cb6d4e" stroke="#7d3b27" stroke-width="3"/>' +
          '<ellipse cx="-32" cy="-34" rx="28" ry="11" fill="#ffd8c4" opacity="0.3" transform="rotate(-16 -32 -34)"/>' +
          '<path d="M-64 -20 Q-38 -8 -16 -24 M0 -30 Q26 -14 58 -24" stroke="#8f4530" stroke-width="2.6" fill="none" opacity="0.5"/>' +
          // Warm arched kiln window glowing softly!
          '<circle cx="40" cy="24" r="22" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.92' : '0.45') + '"/>' +
          '<path d="M26 36 V20 A14 14 0 0 1 54 20 V36 Z" fill="#ffcf6e" stroke="#7a462b" stroke-width="2.4"/>' +
          '<circle cx="40" cy="22" r="5" fill="#fff7c9" opacity="0.85"/>' +
          // Cozy arched wooden workshop door
          '<path d="M-32 63 V26 A22 22 0 0 1 12 26 V63 Z" fill="#8f5a38" stroke="#593520" stroke-width="2.6"/>' +
          '<circle cx="2" cy="40" r="3.4" fill="#ffe17d"/>' +
          // Cute spinning wooden pottery wheel sign hanging out front
          '<g transform="translate(-52 10)">' +
            '<rect x="-2" y="-12" width="4" height="14" fill="#6d482d"/>' +
            '<g class="wheel-spin-mini">' +
              '<circle cx="0" cy="6" r="12" fill="#e6be8c" stroke="#754c2e" stroke-width="2.2"/>' +
              '<circle cx="0" cy="6" r="4" fill="#c96d4e"/>' +
              '<line x1="-10" y1="6" x2="10" y2="6" stroke="#8a5f3d" stroke-width="1.6"/>' +
            '</g>' +
          '</g>' +
        '</g>' +
      '</g>'
    );
  }

  // Mini SVG drawing of a single saved finished pot on the garden shelf!
  function miniPotSVG(pot) {
    if (!pot || !Array.isArray(pot.radii)) return '';
    var ptsL = [];
    var ptsR = [];
    var h = (pot.height || 1.0) * 24;
    for (var i = 0; i < pot.radii.length; i++) {
      var y = -((i / (pot.radii.length - 1)) * h);
      var x = pot.radii[i] * 11;
      ptsL.push((-x).toFixed(1) + ',' + y.toFixed(1));
      ptsR.unshift(x.toFixed(1) + ',' + y.toFixed(1));
    }
    var mainCol = (pot.bands && pot.bands[5]) ? pot.bands[5] : '#c97e54';
    var topCol = (pot.bands && pot.bands[11]) ? pot.bands[11] : mainCol;
    var shine = pot.finish === 'glossy'
      ? '<path d="M-3,' + (-h * 0.78).toFixed(1) + ' Q-4,' + (-h * 0.45).toFixed(1) + ' -2,' + (-h * 0.22).toFixed(1) + '" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.72"/>'
      : '';
    var stripe = pot.pattern && pot.pattern !== 'none'
      ? '<line x1="' + (-pot.radii[6] * 10).toFixed(1) + '" y1="' + (-h * 0.46).toFixed(1) + '" x2="' + (pot.radii[6] * 10).toFixed(1) + '" y2="' + (-h * 0.46).toFixed(1) + '" stroke="#fff8eb" stroke-width="2.2" opacity="0.85"/>'
      : '';
    return (
      '<g>' +
        '<polygon points="' + ptsL.concat(ptsR).join(' ') + '" fill="' + mainCol + '" stroke="rgba(55,34,20,0.45)" stroke-width="1.2"/>' +
        '<ellipse cx="0" cy="' + (-h).toFixed(1) + '" rx="' + (pot.radii[13] * 11).toFixed(1) + '" ry="2.2" fill="' + topCol + '" stroke="rgba(55,34,20,0.35)" stroke-width="0.9"/>' +
        stripe + shine +
      '</g>'
    );
  }

  // Cozy wooden garden shelf beside the Pottery Hut displaying the newest 12 finished pots!
  function potShelfSVG(pots) {
    var list = Array.isArray(pots) ? pots.slice(-12) : [];
    var potsHTML = '';
    for (var i = 0; i < list.length; i++) {
      var row = i < 6 ? 0 : 1; // Top shelf (0..5), lower shelf (6..11)
      var col = i % 6;
      var px = -66 + col * 26.4;
      var py = row === 0 ? -12 : 26;
      potsHTML += '<g transform="translate(' + px.toFixed(1) + ' ' + py + ')">' + miniPotSVG(list[i]) + '</g>';
    }

    return (
      '<g transform="translate(' + SHELF_POS.x + ' ' + SHELF_POS.y + ')">' +
        '<ellipse cx="0" cy="40" rx="88" ry="11" fill="url(#gw-shadow)"/>' +
        // Side posts
        '<rect x="-86" y="-22" width="9" height="62" rx="4" fill="#7a5134" stroke="#4f321e" stroke-width="1.8"/>' +
        '<rect x="77" y="-22" width="9" height="62" rx="4" fill="#7a5134" stroke="#4f321e" stroke-width="1.8"/>' +
        // Two warm rounded wooden shelves
        '<rect x="-90" y="-12" width="180" height="9" rx="4" fill="#c99361" stroke="#6d472c" stroke-width="1.8"/>' +
        '<rect x="-90" y="26" width="180" height="9" rx="4" fill="#b88352" stroke="#6d472c" stroke-width="1.8"/>' +
        potsHTML +
      '</g>'
    );
  }

  function visitorSVG(type, hasSuitcase) {
    var suitcase = hasSuitcase
      ? '<g transform="translate(31 15)">' +
          '<ellipse cx="0" cy="18" rx="12" ry="4" fill="rgba(20,40,30,0.22)"/>' +
          '<path d="M-5 -2 Q-5 -10 0 -10 Q5 -10 5 -2" fill="none" stroke="#6d482d" stroke-width="3" stroke-linecap="round"/>' +
          '<rect x="-13" y="-2" width="26" height="19" rx="5" fill="#dd9560" stroke="#7c5031" stroke-width="2"/>' +
          '<rect x="-6" y="-2" width="3" height="19" fill="#f7e0b2"/>' +
          '<rect x="3" y="-2" width="3" height="19" fill="#f7e0b2"/>' +
          '<circle cx="7.5" cy="9" r="2.3" fill="#ffe17d"/>' +
        '</g>'
      : '';

    if (type === 'snail') {
      return (
        '<svg viewBox="-48 -46 102 88" aria-label="Snail">' +
          '<ellipse cx="-4" cy="31" rx="30" ry="7" fill="rgba(18,38,28,0.24)"/>' +
          '<path d="M-30 28 Q-20 12 2 14 Q16 15 20 7 Q24 1 29 7 Q31 18 22 29 Z" fill="#f7e2be" stroke="#9b7a54" stroke-width="2"/>' +
          '<line x1="21" y1="6" x2="27" y2="-9" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/>' +
          '<line x1="14" y1="8" x2="17" y2="-7" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="27" cy="-10" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/>' +
          '<circle cx="17" cy="-8" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/>' +
          '<circle cx="28" cy="-10" r="2" fill="#322722"/><circle cx="18" cy="-8" r="2" fill="#322722"/>' +
          '<circle cx="21" cy="18" r="3.2" fill="#f79da6" opacity="0.7"/>' +
          '<circle cx="-8" cy="3" r="23" fill="#b96d3f" stroke="#7d4829" stroke-width="2.2"/>' +
          '<circle cx="-10" cy="1" r="20" fill="#eba771"/>' +
          '<ellipse cx="-16" cy="-8" rx="8" ry="4.5" fill="#ffe6c9" opacity="0.65" transform="rotate(-35 -16 -8)"/>' +
          '<path d="M-9 2 m-13 0 a13 13 0 1 1 26 0 a9 9 0 1 1 -18 0 a5 5 0 1 1 10 0" fill="none" stroke="#9f5830" stroke-width="3.2" stroke-linecap="round"/>' +
          suitcase +
        '</svg>'
      );
    }
    if (type === 'ladybird') {
      return (
        '<svg viewBox="-48 -46 102 88" aria-label="Ladybird">' +
          '<ellipse cx="-2" cy="31" rx="27" ry="7" fill="rgba(18,38,28,0.24)"/>' +
          '<path d="M-16 24 L-22 30 M0 25 L-2 31 M14 23 L20 29" stroke="#362e34" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="14" cy="4" r="12.5" fill="#463d46"/>' +
          '<path d="M16 -7 Q21 -17 26 -14 M11 -7 Q10 -17 4 -15" fill="none" stroke="#362e34" stroke-width="2.5" stroke-linecap="round"/>' +
          '<circle cx="19" cy="2" r="3.2" fill="#fff"/><circle cx="20" cy="2" r="1.6" fill="#201c1e"/>' +
          '<path d="M-25 22 C-29 -12 15 -18 15 22 Z" fill="#c73f45" stroke="#85272b" stroke-width="2"/>' +
          '<path d="M-22 16 C-24 -9 10 -14 12 15 Q-8 10 -22 16 Z" fill="#f06f6b"/>' +
          '<ellipse cx="-10" cy="-2" rx="9" ry="4.5" fill="#ffd1cc" opacity="0.52" transform="rotate(-24 -10 -2)"/>' +
          '<circle cx="-13" cy="6" r="3.8" fill="#3a3239"/><circle cx="-2" cy="-2" r="3.6" fill="#3a3239"/>' +
          '<circle cx="-15" cy="17" r="2.7" fill="#3a3239"/><circle cx="-1" cy="13" r="3.1" fill="#3a3239"/>' +
          suitcase +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="-48 -46 102 88" aria-label="Hedgehog">' +
        '<ellipse cx="-2" cy="31" rx="28" ry="7" fill="rgba(18,38,28,0.24)"/>' +
        '<path d="M-30 22 L-32 8 L-24 1 L-24 -10 L-13 -11 L-8 -21 L2 -15 L11 -20 L16 -7 L20 10 L14 27 Z" fill="#6f4c34" stroke="#4f3524" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M-25 14 L-25 4 L-17 -3 L-15 -11 L-5 -14 L1 -11 L9 -13 L13 -2 L14 10 Z" fill="#9a7252"/>' +
        '<ellipse cx="6" cy="14" rx="19" ry="15.5" fill="#f7e3c6" stroke="#a6815c" stroke-width="1.8"/>' +
        '<circle cx="2" cy="-1" r="5" fill="#dfb98d" stroke="#855e40" stroke-width="1.6"/>' +
        '<circle cx="23" cy="12" r="3.8" fill="#3a2a21"/><circle cx="14" cy="9" r="2.8" fill="#32241c"/>' +
        '<circle cx="13" cy="16.5" r="3.1" fill="#f29ea6" opacity="0.7"/>' +
        suitcase +
      '</svg>'
    );
  }

  function housePartSVG(part, index, p) {
    var pf = p || '';
    if (part === 'roof') {
      if (index === 0) {
        return '<g><path d="M-9 10 Q-2 -20 11 -22" stroke="#684329" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M-90 9 C-86 -72 86 -72 90 9 Q0 30 -90 9 Z" fill="url(#' + pf + 'hr-acorn)" stroke="#5f3b21" stroke-width="2.8"/><path d="M-64 -10 Q-48 8 -34 -12 M-22 -24 Q0 0 22 -24 M34 -12 Q48 8 64 -10" stroke="#5f3b21" stroke-width="2.8" fill="none" stroke-linecap="round" opacity="0.5"/><ellipse cx="-34" cy="-32" rx="22" ry="10" fill="#ffe1bf" opacity="0.28" transform="rotate(-18 -34 -32)"/></g>';
      }
      if (index === 1) {
        return '<g><path d="M-96 13 C-88 -58 0 -80 30 -72 C78 -60 98 -12 96 17 Q0 28 -96 13 Z" fill="url(#' + pf + 'hr-leaf)" stroke="#33683b" stroke-width="2.8"/><path d="M-80 8 Q-4 -42 78 -4" fill="none" stroke="#c7f5ab" stroke-width="4.5" stroke-linecap="round" opacity="0.82"/><ellipse cx="-44" cy="-28" rx="11" ry="6" fill="#e1fbff" opacity="0.65" transform="rotate(-16 -44 -28)"/></g>';
      }
      return '<g><path d="M-92 12 C-90 -70 90 -70 92 12 Q0 26 -92 12 Z" fill="url(#' + pf + 'hr-berry)" stroke="#883333" stroke-width="2.8"/><circle cx="-46" cy="-16" r="10.5" fill="#fff7ec"/><circle cx="12" cy="-34" r="12.5" fill="#fff7ec"/><circle cx="54" cy="-12" r="9.5" fill="#fff7ec"/></g>';
    }
    if (part === 'walls') {
      if (index === 0) {
        return '<g><rect x="-68" y="0" width="136" height="98" rx="23" fill="url(#' + pf + 'hw-wood)" stroke="#7c5030" stroke-width="2.8"/><path d="M-66 24 H66 M-66 48 H66 M-66 72 H66" stroke="#9b663d" stroke-width="2.6" opacity="0.65"/><circle class="window-glow" cx="39" cy="38" r="12" fill="#ffe799" stroke="#7c5030" stroke-width="2.6"/><path d="M39 26 V50 M27 38 H51" stroke="#7c5030" stroke-width="2"/></g>';
      }
      if (index === 1) {
        return '<g><rect x="-68" y="0" width="136" height="98" rx="24" fill="url(#' + pf + 'hw-stone)" stroke="#6d786f" stroke-width="2.8"/><ellipse cx="-38" cy="24" rx="17" ry="10.5" fill="#aeb8ad"/><ellipse cx="38" cy="22" rx="15" ry="9.5" fill="#e6ebe4"/><ellipse cx="4" cy="37" rx="18" ry="11" fill="#bdc6bc"/><ellipse cx="-42" cy="64" rx="18" ry="11" fill="#dde4dc"/><ellipse cx="38" cy="68" rx="19" ry="12" fill="#b3bdb2"/></g>';
      }
      return '<g><rect x="-68" y="0" width="136" height="98" rx="26" fill="url(#' + pf + 'hw-cream)" stroke="#b8a17d" stroke-width="2.8"/><rect x="-66" y="64" width="132" height="33" rx="16" fill="#dfcaa3" opacity="0.55"/><circle class="window-glow" cx="38" cy="38" r="14" fill="#ffea9c" stroke="#93714d" stroke-width="2.6"/><path d="M38 24 V52 M24 38 H52" stroke="#93714d" stroke-width="2"/></g>';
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
    var out = '<svg viewBox="-110 -96 220 214">';
    out += defsHTML;
    out += '<ellipse cx="0" cy="96" rx="80" ry="18" fill="url(#' + shadowId + ')"/>';
    if (typeof cfg.walls === 'number') out += wrapPart('walls', 0, -4, housePartSVG('walls', cfg.walls, pf));
    else out += '<rect x="-64" y="0" width="128" height="92" rx="23" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.72)" stroke-width="3" stroke-dasharray="8 7"/>';
    if (typeof cfg.door === 'number') out += wrapPart('door', -8, 52, housePartSVG('door', cfg.door, pf));
    if (isNight && typeof cfg.walls === 'number') out += '<circle cx="39" cy="34" r="26" fill="url(#' + glowId + ')" opacity="0.52"/>';
    if (typeof cfg.roof === 'number') out += wrapPart('roof', 0, 4, housePartSVG('roof', cfg.roof, pf));
    else out += '<path d="M-80 6 C-76 -54 76 -54 80 6 Z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.68)" stroke-width="3" stroke-dasharray="8 7"/>';
    if (typeof cfg.deco === 'number') out += wrapPart('deco', 0, 48, housePartSVG('deco', cfg.deco, pf));
    out += '</svg>';
    return out;
  }

  function partChoicePreviewSVG(part, index) {
    var pf = nextPrefix();
    var defs = housePartDefs(pf);
    if (part === 'roof') return '<svg viewBox="-100 -74 200 108">' + defs + housePartSVG('roof', index, pf) + '</svg>';
    if (part === 'walls') return '<svg viewBox="-80 -10 160 116">' + defs + housePartSVG('walls', index, pf) + '</svg>';
    if (part === 'door') return '<svg viewBox="-36 -18 72 68">' + defs + housePartSVG('door', index, pf) + '</svg>';
    if (index === 0) return '<svg viewBox="-52 32 104 36">' + defs + housePartSVG('deco', 0, pf) + '</svg>';
    if (index === 1) return '<svg viewBox="-72 2 58 42">' + defs + housePartSVG('deco', 1, pf) + '</svg>';
    return '<svg viewBox="42 -26 52 60">' + defs + housePartSVG('deco', 2, pf) + '</svg>';
  }

  function renderGardenScene(container, state, isNight) {
    var defs = sharedDefs(isNight);

    // Sky + Sun/Moon
    var skyItems = isNight
      ? '<g transform="translate(360 108)"><g class="float-slow"><circle cx="0" cy="0" r="82" fill="url(#gw-orb-halo)"/><circle cx="0" cy="0" r="28" fill="#fff4c4"/><circle cx="11" cy="-7" r="24" fill="#213457"/></g></g>' +
        '<circle class="twinkle" cx="120" cy="72" r="2.2" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:0.8s" cx="250" cy="54" r="1.9" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:1.6s" cx="510" cy="84" r="2.3" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:0.4s" cx="690" cy="64" r="2.0" fill="#fff8dc"/>'
      : '<g transform="translate(360 112)"><g class="float-slow"><circle cx="0" cy="0" r="88" fill="url(#gw-orb-halo)"/><circle cx="0" cy="0" r="28" fill="#ffeb8a"/></g></g>' +
        '<g transform="translate(180 120)"><g class="cloud-drift" opacity="0.88"><ellipse cx="0" cy="0" rx="44" ry="18" fill="#fffef9"/><circle cx="-18" cy="-12" r="20" fill="#fffef9"/><circle cx="14" cy="-14" r="22" fill="#fffef9"/></g></g>' +
        '<g transform="translate(590 96)"><g class="cloud-drift-slow" opacity="0.84"><ellipse cx="0" cy="0" rx="38" ry="15" fill="#fffef9"/><circle cx="-14" cy="-10" r="16" fill="#fffef9"/><circle cx="12" cy="-12" r="19" fill="#fffef9"/></g></g>';

    var skyHTML =
      '<div class="garden-layer layer-sky" data-parallax="0.1">' +
        '<svg viewBox="0 0 840 420" preserveAspectRatio="xMidYMin slice">' +
          defs + '<rect x="0" y="0" width="840" height="420" fill="url(#gw-sky)"/>' + skyItems +
        '</svg>' +
      '</div>';

    // Far hills filling upper panorama cleanly
    var farHTML =
      '<div class="garden-layer layer-far" data-parallax="0.3">' +
        '<svg viewBox="0 0 1100 540" preserveAspectRatio="xMidYMax slice">' +
          defs + '<path d="M-40 248 Q160 162 360 228 Q560 144 760 220 Q950 156 1140 232 L1140 540 L-40 540 Z" fill="url(#gw-hill-far)"/>' +
        '</svg>' +
      '</div>';

    // Mid rolling hills
    var midHTML =
      '<div class="garden-layer layer-mid" data-parallax="0.55">' +
        '<svg viewBox="0 0 1280 620" preserveAspectRatio="xMidYMax slice">' +
          defs + '<path d="M-40 296 Q200 218 420 278 Q640 202 860 276 Q1080 214 1320 288 L1320 620 L-40 620 Z" fill="url(#gw-hill-mid)"/>' +
          '<g opacity="' + (isNight ? '0.68' : '0.84') + '">' +
            treeSVG(190, 266, 0.54, true) + treeSVG(540, 258, 0.50, false) + treeSVG(890, 260, 0.54, true) + treeSVG(1140, 268, 0.54, false) +
          '</g>' +
        '</svg>' +
      '</div>';

    // Finished visitor homes + residents
    var homesHTML = '';
    var visitors = ['snail', 'ladybird', 'hedgehog'];
    for (var v = 0; v < visitors.length; v++) {
      var vName = visitors[v];
      var cfg = state.homes[vName];
      if (!cfg) continue;
      var hs = HOME_SLOTS[vName];
      var rs = RESIDENT_SLOTS[vName];
      homesHTML +=
        '<g class="garden-tap-home" data-tap="home" transform="translate(' + (hs.x - 45 * hs.s) + ' ' + (hs.y - 48 * hs.s) + ') scale(' + hs.s + ')" style="cursor:pointer;">' +
          '<g class="tap-bounce-target" transform="translate(45 48)">' +
            buildHouseSVG(cfg, isNight, null, true).replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') +
          '</g>' +
        '</g>' +
        '<g class="garden-tap-visitor" data-tap="visitor" transform="translate(' + rs.x + ' ' + rs.y + ') scale(' + rs.s + ')" style="cursor:pointer;">' +
          '<g class="bob-gentle tap-bounce-target">' +
            visitorSVG(vName, false).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
          '</g>' +
        '</g>';
    }

    // House plot
    var nextVisitor = global.GlowState.getNextVisitor(state);
    var plotHTML = nextVisitor
      ? '<g class="garden-tap-visitor" data-tap="visitor" transform="translate(' + PLOT_POS.x + ' ' + PLOT_POS.y + ')" style="cursor:pointer;">' +
          '<ellipse cx="0" cy="18" rx="68" ry="26" fill="' + (isNight ? '#355c4e' : '#9ed47e') + '" stroke="' + (isNight ? '#75a690' : '#f2e8c2') + '" stroke-width="3.2" stroke-dasharray="9 7"/>' +
          '<g transform="translate(-32 -22) scale(0.80)"><g class="bob-gentle tap-bounce-target">' +
            visitorSVG(nextVisitor, true).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
          '</g></g>' +
          '<g transform="translate(40 -6)"><rect x="-3.5" y="-12" width="7" height="36" rx="3.5" fill="url(#gw-bark)"/><rect x="-20" y="-26" width="40" height="20" rx="7" fill="#e6ae73" stroke="#784f30" stroke-width="2.2"/><path d="M-9 -16 L0 -23 L9 -16 L6.5 -16 L6.5 -9 L-6.5 -9 L-6.5 -16 Z" fill="#fff7e2"/></g>' +
        '</g>'
      : '<g transform="translate(' + PLOT_POS.x + ' ' + (PLOT_POS.y + 12) + ')"><ellipse cx="0" cy="0" rx="58" ry="21" fill="rgba(255,244,210,0.22)" stroke="' + (isNight ? '#f2be72' : '#fff5c8') + '" stroke-width="2.8" stroke-dasharray="7 6"/></g>';

    // Decorations
    var decosHTML = '';
    for (var i = 0; i < state.decorations.length; i++) {
      var d = state.decorations[i];
      var pos = DECORATION_SLOTS[d.slot] || DECORATION_SLOTS[i % DECORATION_SLOTS.length];
      decosHTML += '<g class="garden-tap-deco" data-tap="' + d.type + '" transform="translate(' + pos.x + ' ' + pos.y + ') scale(' + pos.s + ')" style="cursor:pointer;"><g class="tap-bounce-target">' + decorationSVG(d.type, d.variant) + '</g></g>';
    }

    var worldHTML =
      '<div class="garden-layer layer-world" data-parallax="1">' +
        '<svg class="garden-world-svg" viewBox="0 0 ' + WORLD_W + ' ' + WORLD_H + '" preserveAspectRatio="none">' +
          defs +
          // Continuous lush ground meadow filling the whole 2D draggable area
          '<path d="M-40 318 Q240 278 520 306 Q800 264 1080 306 Q1360 276 1640 312 L1640 760 L-40 760 Z" fill="url(#gw-meadow)"/>' +
          // Winding stone garden path connecting Village <-> Pond <-> Pottery Hut
          '<path d="M290 510 Q480 460 660 448 Q800 486 960 452 Q1140 436 1270 460" stroke="url(#gw-path)" stroke-width="32" stroke-linecap="round" fill="none" opacity="0.54"/>' +
          // Cozy village fence
          '<g transform="translate(88 338)" opacity="0.9"><rect x="0" y="-16" width="8" height="24" rx="3" fill="url(#gw-bark)"/><rect x="30" y="-18" width="8" height="26" rx="3" fill="url(#gw-bark)"/><rect x="60" y="-15" width="8" height="23" rx="3" fill="url(#gw-bark)"/><rect x="-4" y="-12" width="76" height="5" rx="2.5" fill="#b9865b"/><rect x="-4" y="-3" width="76" height="5" rx="2.5" fill="#a8754b"/></g>' +
          // Lush 2.5D trees filling every edge & corner
          treeSVG(90, 276, 1.0, false) + treeSVG(560, 272, 0.96, true) + treeSVG(1020, 274, 0.94, false) +
          treeSVG(1490, 286, 1.12, true) + treeSVG(68, 536, 0.88, true) + treeSVG(1526, 560, 0.95, false) +
          // CENTER: Glossy 2.5D Pond with tiny waterfall glint!
          '<g transform="translate(' + POND_POS.x + ' ' + POND_POS.y + ')">' +
            '<ellipse cx="0" cy="14" rx="142" ry="82" fill="url(#gw-shadow)"/>' +
            '<ellipse cx="0" cy="9" rx="134" ry="74" fill="url(#gw-stone-rim)"/>' +
            // Small charming waterfall lip at top edge of garden pond
            '<rect x="-20" y="-76" width="40" height="28" rx="10" fill="#82d8ec"/>' +
            '<rect x="-13" y="-74" width="10" height="24" rx="5" fill="#e6fbff" opacity="0.65"/>' +
            '<ellipse cx="0" cy="-48" rx="24" ry="8" fill="#f0fdff" opacity="0.72"/>' +
            '<ellipse cx="0" cy="4" rx="120" ry="64" fill="url(#gw-water)"/>' +
            '<ellipse class="shimmer-ring" cx="-24" cy="0" rx="34" ry="16" fill="none" stroke="#f0fdff" stroke-width="2.2" opacity="0.5"/>' +
            '<ellipse class="shimmer-ring" style="animation-delay:2.1s" cx="30" cy="14" rx="28" ry="13" fill="none" stroke="#f0fdff" stroke-width="2.2" opacity="0.45"/>' +
            '<g transform="translate(-52 14)"><g class="bob-gentle"><ellipse cx="0" cy="0" rx="18" ry="10" fill="#5fb46b"/><path d="M0 0 L18 -3 L16 5 Z" fill="' + (isNight ? '#2a5e80' : '#4faec6') + '"/></g></g>' +
            '<g transform="translate(52 -12)"><g class="bob-gentle" style="animation-delay:1.2s"><ellipse cx="0" cy="0" rx="16" ry="9" fill="#68bf71"/><circle cx="1" cy="-5" r="6" fill="#f79ec0"/><circle cx="1" cy="-6" r="2.8" fill="#ffe17d"/></g></g>' +
            '<g transform="translate(-4 24)"><ellipse cx="0" cy="0" rx="11" ry="4.8" fill="#f9a45c"/><circle cx="7" cy="0" r="1.4" fill="#4f2d18"/></g>' +
          '</g>' +
          homesHTML + plotHTML + potteryHutSVG(isNight) + potShelfSVG(state.pots) + decosHTML +
        '</svg>' +

        // World-glued zone buttons (always sit right beneath their landmark!)
        '<button id="hotspot-pond" class="world-pill-btn" style="left:' + (POND_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POND_POS.y + 72) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Pond Ripples"><span>Pond</span></button>' +
        '<button id="hotspot-homes" class="world-pill-btn" style="left:' + (PLOT_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((PLOT_POS.y + 38) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Visitor Homes"><span id="homes-pill-label">' + (global.GlowState.allHomesBuilt(state) ? 'Homes' : 'Build home') + '</span></button>' +
        '<button id="hotspot-pottery" class="world-pill-btn" style="left:' + (POTTERY_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POTTERY_POS.y + 66) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Magic Pottery Wheel"><span>Pottery</span></button>' +

        '<div id="garden-fx" class="garden-fx" aria-hidden="true"></div>' +
      '</div>';

    container.innerHTML = skyHTML + farHTML + midHTML + worldHTML;
  }

  function renderHomesBackdrop(container, isNight) {
    if (!container) return;
    var hbDefs =
      '<defs>' +
        '<linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#172643"/><stop offset="50%" stop-color="#29436b"/><stop offset="100%" stop-color="#587490"/>' : '<stop offset="0%" stop-color="#76c4ec"/><stop offset="48%" stop-color="#b4e2f4"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        '<radialGradient id="hb-orb" cx="50%" cy="50%" r="50%">' +
          (isNight ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>' : '<stop offset="0%" stop-color="#fff5b8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        '<linearGradient id="hb-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>' : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="hb-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="100%" stop-color="#18302c"/>' : '<stop offset="0%" stop-color="#84ca6d"/><stop offset="100%" stop-color="#4e914e"/>') +
        '</linearGradient>' +
      '</defs>';
    var orb = isNight
      ? '<g transform="translate(220 96)"><circle cx="0" cy="0" r="64" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="#fff3c2"/><circle cx="9" cy="-6" r="20" fill="#213457"/></g>'
      : '<g transform="translate(220 96)"><circle cx="0" cy="0" r="68" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="#ffea85"/></g>';
    container.innerHTML =
      '<svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice">' +
        hbDefs + '<rect x="0" y="0" width="800" height="420" fill="url(#hb-sky)"/>' + orb +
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
    DECORATION_SLOTS: DECORATION_SLOTS,
    decorationSVG: decorationSVG,
    visitorSVG: visitorSVG,
    buildHouseSVG: buildHouseSVG,
    partChoicePreviewSVG: partChoicePreviewSVG,
    renderGardenScene: renderGardenScene,
    renderHomesBackdrop: renderHomesBackdrop,
    tabIconSVG: tabIconSVG
  };
})(window);
