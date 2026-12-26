/* Rich 2.5D soft picture-book inline SVG art for Little Glow World — zero external images */
(function (global) {
  'use strict';

  var WORLD_W = 1080;
  var WORLD_H = 760;

  // 20 spacious decoration slots spread nicely across all 3 garden zones (Left Village, Middle Pond, Right Meadow)
  var DECORATION_SLOTS = [
    // Middle zone around pond (x: 360..720) — first rewards appear right near where you open!
    { x: 404, y: 408, s: 0.98 },
    { x: 676, y: 406, s: 0.98 },
    { x: 412, y: 556, s: 1.06 },
    { x: 668, y: 560, s: 1.06 },
    { x: 540, y: 626, s: 1.04 },
    { x: 378, y: 628, s: 1.02 },
    { x: 702, y: 624, s: 1.02 },
    // Left village borders (x: 0..360)
    { x: 44,  y: 424, s: 0.96 },
    { x: 244, y: 396, s: 0.92 },
    { x: 318, y: 472, s: 1.0  },
    { x: 66,  y: 664, s: 1.08 },
    { x: 288, y: 668, s: 1.06 },
    { x: 146, y: 396, s: 0.90 },
    // Right peaceful meadow (x: 720..1080)
    { x: 766, y: 432, s: 0.98 },
    { x: 842, y: 536, s: 1.05 },
    { x: 966, y: 468, s: 1.0  },
    { x: 1022, y: 576, s: 1.06 },
    { x: 804, y: 656, s: 1.08 },
    { x: 928, y: 666, s: 1.08 },
    { x: 874, y: 408, s: 0.92 }
  ];

  // Spacious cozy hillside spots for the 3 finished visitor homes in the LEFT zone
  var HOME_SLOTS = {
    snail:    { x: 120, y: 468, s: 0.50 },
    ladybird: { x: 266, y: 452, s: 0.46 },
    hedgehog: { x: 268, y: 602, s: 0.50 }
  };

  // Where each visitor happily stands outside their finished home (tappable to wave!)
  var RESIDENT_SLOTS = {
    snail:    { x: 170, y: 506, s: 0.42 },
    ladybird: { x: 312, y: 486, s: 0.40 },
    hedgehog: { x: 214, y: 632, s: 0.42 }
  };

  var PLOT_POS = { x: 112, y: 598 };

  var POND_POS = { x: 540, y: 484 };

  // Shared 2.5D SVG gradients used across garden & house parts
  function sharedDefs(isNight) {
    return (
      '<defs>' +
        // Sky
        '<linearGradient id="gw-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#172643"/><stop offset="46%" stop-color="#29436b"/><stop offset="78%" stop-color="#456185"/><stop offset="100%" stop-color="#607b94"/>'
            : '<stop offset="0%" stop-color="#76c4ec"/><stop offset="44%" stop-color="#a8ddf2"/><stop offset="76%" stop-color="#dcf2eb"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        // Sun / moon glow
        '<radialGradient id="gw-orb-halo" cx="50%" cy="50%" r="50%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.58"/><stop offset="48%" stop-color="#ffe08f" stop-opacity="0.18"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>'
            : '<stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/><stop offset="50%" stop-color="#ffe285" stop-opacity="0.25"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        // Far, mid, near hill gradients
        '<linearGradient id="gw-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>'
            : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-hill-mid" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#2d5750"/><stop offset="100%" stop-color="#1f3f3d"/>'
            : '<stop offset="0%" stop-color="#8cd07d"/><stop offset="100%" stop-color="#62a864"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="52%" stop-color="#214039"/><stop offset="100%" stop-color="#18302c"/>'
            : '<stop offset="0%" stop-color="#84ca6d"/><stop offset="48%" stop-color="#69b05d"/><stop offset="100%" stop-color="#519450"/>') +
        '</linearGradient>' +
        // Pond water & rim gradients
        '<radialGradient id="gw-water" cx="44%" cy="32%" r="68%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#4e94b4"/><stop offset="45%" stop-color="#2d6386"/><stop offset="100%" stop-color="#1a3e5a"/>'
            : '<stop offset="0%" stop-color="#aef0f5"/><stop offset="40%" stop-color="#5ec2d8"/><stop offset="100%" stop-color="#2f85a6"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-water-sheen" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity="' + (isNight ? '0.24' : '0.45') + '"/>' +
          '<stop offset="50%" stop-color="#ffffff" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#c9f7ff" stop-opacity="' + (isNight ? '0.14' : '0.22') + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="gw-stone-rim" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#5b7078"/><stop offset="100%" stop-color="#33454d"/>'
            : '<stop offset="0%" stop-color="#dfd9bc"/><stop offset="100%" stop-color="#9e987b"/>') +
        '</linearGradient>' +
        // Tree canopy gradients (2.5D rounded volume)
        '<radialGradient id="gw-tree-leaf" cx="35%" cy="28%" r="72%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#4a8d71"/><stop offset="55%" stop-color="#2d6153"/><stop offset="100%" stop-color="#1c3f38"/>'
            : '<stop offset="0%" stop-color="#a8e27f"/><stop offset="52%" stop-color="#69ba64"/><stop offset="100%" stop-color="#3e8247"/>') +
        '</radialGradient>' +
        '<radialGradient id="gw-tree-leaf-alt" cx="38%" cy="28%" r="70%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#559c7f"/><stop offset="55%" stop-color="#336e5c"/><stop offset="100%" stop-color="#204940"/>'
            : '<stop offset="0%" stop-color="#c2ee8e"/><stop offset="52%" stop-color="#79c86a"/><stop offset="100%" stop-color="#498f4d"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-bark" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#6e4b34"/><stop offset="40%" stop-color="#996b4a"/><stop offset="100%" stop-color="#5b3d2b"/>' +
        '</linearGradient>' +
        // Soft ground shadow
        '<radialGradient id="gw-shadow" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/>' +
        '</radialGradient>' +
        // Lantern volumetric halo
        '<radialGradient id="gw-glow-amber" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="40%" stop-color="#ffd06b" stop-opacity="0.42"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-glow-mint" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#d4fff0" stop-opacity="0.9"/><stop offset="40%" stop-color="#80ecc8" stop-opacity="0.38"/><stop offset="100%" stop-color="#80ecc8" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="gw-glow-peach" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffe7cc" stop-opacity="0.9"/><stop offset="40%" stop-color="#ffa97a" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffa97a" stop-opacity="0"/>' +
        '</radialGradient>' +
        // Winding path gradient
        '<linearGradient id="gw-path" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#536661"/><stop offset="100%" stop-color="#3a4a47"/>'
            : '<stop offset="0%" stop-color="#efe3be"/><stop offset="100%" stop-color="#d2c093"/>') +
        '</linearGradient>' +
        // Soft glass reflection for clouds
        '<linearGradient id="gw-cloud" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#fffef9"/><stop offset="100%" stop-color="#e3eef3"/>' +
        '</linearGradient>' +
        // House roof 2.5D gradients
        '<radialGradient id="hr-acorn" cx="38%" cy="28%" r="72%">' +
          '<stop offset="0%" stop-color="#cf925d"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#6e4223"/>' +
        '</radialGradient>' +
        '<radialGradient id="hr-leaf" cx="36%" cy="24%" r="74%">' +
          '<stop offset="0%" stop-color="#a6e380"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#387743"/>' +
        '</radialGradient>' +
        '<radialGradient id="hr-berry" cx="35%" cy="26%" r="72%">' +
          '<stop offset="0%" stop-color="#f79f95"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#9e3e3d"/>' +
        '</radialGradient>' +
        // Wall 2.5D gradients
        '<linearGradient id="hw-wood" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#b98354"/><stop offset="28%" stop-color="#e3b17e"/><stop offset="76%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9e6d43"/>' +
        '</linearGradient>' +
        '<linearGradient id="hw-stone" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#e4e9e2"/><stop offset="100%" stop-color="#b4beb4"/>' +
        '</linearGradient>' +
        '<linearGradient id="hw-cream" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/>' +
        '</linearGradient>' +
        // Door gradients
        '<linearGradient id="hd-arch" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#7c5132"/><stop offset="38%" stop-color="#b1784d"/><stop offset="100%" stop-color="#6c4529"/>' +
        '</linearGradient>' +
        '<radialGradient id="hd-round" cx="38%" cy="32%" r="70%">' +
          '<stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/>' +
        '</radialGradient>' +
        '<linearGradient id="hd-petal" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/>' +
        '</linearGradient>' +
      '</defs>'
    );
  }

  var _svgUid = 0;
  function nextPrefix() {
    _svgUid += 1;
    return 'u' + _svgUid + '-';
  }

  function housePartDefs(p) {
    return (
      '<defs>' +
        '<radialGradient id="' + p + 'hr-acorn" cx="38%" cy="28%" r="72%">' +
          '<stop offset="0%" stop-color="#cf925d"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#6e4223"/>' +
        '</radialGradient>' +
        '<radialGradient id="' + p + 'hr-leaf" cx="36%" cy="24%" r="74%">' +
          '<stop offset="0%" stop-color="#a6e380"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#387743"/>' +
        '</radialGradient>' +
        '<radialGradient id="' + p + 'hr-berry" cx="35%" cy="26%" r="72%">' +
          '<stop offset="0%" stop-color="#f79f95"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#9e3e3d"/>' +
        '</radialGradient>' +
        '<linearGradient id="' + p + 'hw-wood" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#b98354"/><stop offset="28%" stop-color="#e3b17e"/><stop offset="76%" stop-color="#cf9864"/><stop offset="100%" stop-color="#9e6d43"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + 'hw-stone" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#e4e9e2"/><stop offset="100%" stop-color="#b4beb4"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + 'hw-cream" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#fff9eb"/><stop offset="70%" stop-color="#f3e5c7"/><stop offset="100%" stop-color="#dec8a0"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + p + 'hd-arch" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#7c5132"/><stop offset="38%" stop-color="#b1784d"/><stop offset="100%" stop-color="#6c4529"/>' +
        '</linearGradient>' +
        '<radialGradient id="' + p + 'hd-round" cx="38%" cy="32%" r="70%">' +
          '<stop offset="0%" stop-color="#8cd19b"/><stop offset="60%" stop-color="#5da373"/><stop offset="100%" stop-color="#3b6e4e"/>' +
        '</radialGradient>' +
        '<linearGradient id="' + p + 'hd-petal" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#ffb8cb"/><stop offset="100%" stop-color="#dc7592"/>' +
        '</linearGradient>' +
        '<radialGradient id="' + p + 'shadow" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/>' +
        '</radialGradient>' +
        '<radialGradient id="' + p + 'glow-amber" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="40%" stop-color="#ffd06b" stop-opacity="0.42"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/>' +
        '</radialGradient>' +
      '</defs>'
    );
  }

  function treeSVG(x, y, s, alt) {
    var crownGrad = alt ? 'url(#gw-tree-leaf-alt)' : 'url(#gw-tree-leaf)';
    return (
      '<g class="garden-tap-tree" data-tap="tree" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" style="cursor:pointer;">' +
        '<ellipse cx="2" cy="48" rx="34" ry="11" fill="url(#gw-shadow)"/>' +
        '<g class="tree-shake-target">' +
          // Textured 2.5D trunk with tiny root flare
          '<path d="M-8 48 Q-7 22 -5 4 L5 4 Q7 22 9 48 Q0 52 -8 48 Z" fill="url(#gw-bark)"/>' +
          '<path d="M-3 10 Q-4 28 -5 44" stroke="#b98b66" stroke-width="2" opacity="0.45" stroke-linecap="round" fill="none"/>' +
          // Back rounded foliage puffs
          '<circle cx="-18" cy="0" r="21" fill="' + crownGrad + '"/>' +
          '<circle cx="18" cy="2" r="20" fill="' + crownGrad + '"/>' +
          // Main plump rounded crown
          '<circle cx="0" cy="-14" r="28" fill="' + crownGrad + '"/>' +
          // Front highlight puff for soft 3D volume
          '<ellipse cx="-10" cy="-24" rx="14" ry="9" fill="#e8ffd1" opacity="0.28" transform="rotate(-18 -10 -24)"/>' +
          '<circle cx="11" cy="-8" r="14" fill="' + crownGrad + '" opacity="0.92"/>' +
          // Tiny dew blossom dots
          '<circle cx="-14" cy="-6" r="2.8" fill="#ffe6f0" opacity="0.9"/>' +
          '<circle cx="12" cy="-19" r="2.5" fill="#fff3b5" opacity="0.9"/>' +
          '<circle cx="0" cy="-2" r="2.2" fill="#ffe6f0" opacity="0.85"/>' +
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
          // Curved 2.5D stem & glossy leaves
          '<path d="M0 0 Q-3 -14 0 -28" stroke="#47824d" stroke-width="4.2" stroke-linecap="round" fill="none"/>' +
          '<path d="M-1 -14 Q-13 -16 -14 -7 Q-6 -4 -1 -11 Z" fill="#6cc06d" stroke="#3f7c46" stroke-width="1"/>' +
          '<path d="M0 -17 Q12 -20 14 -11 Q6 -7 0 -13 Z" fill="#7dcd76" stroke="#3f7c46" stroke-width="1"/>' +
          // Layered flower petals
          '<g transform="translate(0 -29)">' +
            '<circle cx="0" cy="-7.5" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="4.4" cy="6.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="-4.4" cy="6.2" r="6.5" fill="' + deepP + '"/>' +
            '<circle cx="-7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/>' +
            // Inner bright highlight layer
            '<circle cx="0" cy="-6" r="4.2" fill="' + lightP + '" opacity="0.9"/>' +
            '<circle cx="5.6" cy="-1.6" r="4.2" fill="' + lightP + '" opacity="0.9"/>' +
            '<circle cx="3.4" cy="4.6" r="4.2" fill="' + lightP + '" opacity="0.9"/>' +
            '<circle cx="-3.4" cy="4.6" r="4.2" fill="' + lightP + '" opacity="0.9"/>' +
            '<circle cx="-5.6" cy="-1.6" r="4.2" fill="' + lightP + '" opacity="0.9"/>' +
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
          // Plump cream stalk with soft side shade
          '<path d="M-7 1 Q-6 -12 -4 -17 L4 -17 Q6 -12 7 1 Q0 4 -7 1 Z" fill="#f7ecda"/>' +
          '<path d="M2 -16 Q5 -10 6 1 L3 2 Q2 -9 0 -16 Z" fill="#e2cfb1" opacity="0.7"/>' +
          // Soft underside rim
          '<ellipse cx="0" cy="-13" rx="14" ry="4.5" fill="#e3cfae"/>' +
          // Domed glossy mushroom cap
          '<path d="M-18 -13 C-19 -33 19 -33 18 -13 Q0 -7 -18 -13 Z" fill="' + capBot + '"/>' +
          '<path d="M-16 -15 C-15 -31 12 -31 12 -18 Q-4 -10 -16 -15 Z" fill="' + capTop + '" opacity="0.75"/>' +
          // Glossy top-left shine & soft spots
          '<ellipse cx="-7" cy="-24" rx="5.5" ry="2.8" fill="#fffaf2" opacity="0.55" transform="rotate(-24 -7 -24)"/>' +
          '<circle cx="-7" cy="-18" r="2.9" fill="#fff9f0" opacity="0.95"/>' +
          '<circle cx="6" cy="-23" r="2.6" fill="#fff9f0" opacity="0.95"/>' +
          '<circle cx="2" cy="-15" r="2.0" fill="#fff9f0" opacity="0.9"/>' +
          '<circle cx="11" cy="-16" r="1.8" fill="#fff9f0" opacity="0.88"/>' +
        '</g>'
      );
    }

    // Glowing garden lantern
    var glass = ['#ffe084', '#a8f7dc', '#ffc499'][variant] || '#ffe084';
    var haloUrl = ['url(#gw-glow-amber)', 'url(#gw-glow-mint)', 'url(#gw-glow-peach)'][variant] || 'url(#gw-glow-amber)';
    return (
      '<g>' +
        '<ellipse cx="0" cy="3" rx="12" ry="4.5" fill="url(#gw-shadow)"/>' +
        // Carved curved wooden post
        '<path d="M0 2 L0 -34 Q0 -41 8 -39 L12 -36" stroke="#6c503d" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<path d="M-1 0 L-1 -33 Q-1 -38 7 -37" stroke="#a67e5f" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.65"/>' +
        // Volumetric halo
        '<circle class="lantern-halo" cx="12" cy="-23" r="28" fill="' + haloUrl + '"/>' +
        // Swinging glass lantern body
        '<g class="lantern-swing">' +
          '<path d="M12 -36 L12 -31" stroke="#6c503d" stroke-width="2.2"/>' +
          '<rect x="5" y="-31" width="14" height="16" rx="6" fill="' + glass + '" stroke="#6f533e" stroke-width="1.8"/>' +
          '<rect x="8" y="-27" width="8" height="8" rx="4" fill="#fffef0" opacity="0.92"/>' +
          '<ellipse cx="8.5" cy="-28" rx="2" ry="4" fill="#ffffff" opacity="0.55"/>' +
          '<rect x="6" y="-33" width="12" height="3.5" rx="1.7" fill="#6f533e"/>' +
          '<rect x="6" y="-16" width="12" height="3" rx="1.5" fill="#6f533e"/>' +
        '</g>' +
      '</g>'
    );
  }

  function visitorSVG(type, hasSuitcase) {
    var suitcase = hasSuitcase
      ? '<g transform="translate(31 15)">' +
          '<ellipse cx="0" cy="18" rx="12" ry="4" fill="rgba(20,40,30,0.22)"/>' +
          '<path d="M-5 -2 Q-5 -10 0 -10 Q5 -10 5 -2" fill="none" stroke="#6d482d" stroke-width="3" stroke-linecap="round"/>' +
          '<rect x="-13" y="-2" width="26" height="19" rx="5" fill="#dd9560" stroke="#7c5031" stroke-width="2"/>' +
          '<rect x="-11" y="0" width="22" height="5" rx="2.5" fill="#f3b684" opacity="0.65"/>' +
          '<rect x="-6" y="-2" width="3" height="19" fill="#f7e0b2"/>' +
          '<rect x="3" y="-2" width="3" height="19" fill="#f7e0b2"/>' +
          '<circle cx="7.5" cy="9" r="2.3" fill="#ffe17d" stroke="#8a6532" stroke-width="0.9"/>' +
        '</g>'
      : '';

    if (type === 'snail') {
      return (
        '<svg viewBox="-48 -46 102 88" aria-label="Snail">' +
          '<ellipse cx="-4" cy="31" rx="30" ry="7" fill="rgba(18,38,28,0.24)"/>' +
          // Plump cream body with top highlight & under-shade
          '<path d="M-30 28 Q-20 12 2 14 Q16 15 20 7 Q24 1 29 7 Q31 18 22 29 Z" fill="#f7e2be" stroke="#9b7a54" stroke-width="2"/>' +
          '<path d="M-24 27 Q0 24 22 28" stroke="#d9be92" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>' +
          // Eye stalks
          '<line x1="21" y1="6" x2="27" y2="-9" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/>' +
          '<line x1="14" y1="8" x2="17" y2="-7" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="27" cy="-10" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/>' +
          '<circle cx="17" cy="-8" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/>' +
          '<circle cx="28" cy="-10" r="2" fill="#322722"/>' +
          '<circle cx="18" cy="-8" r="2" fill="#322722"/>' +
          '<circle cx="28.6" cy="-11" r="0.8" fill="#ffffff"/>' +
          '<circle cx="18.6" cy="-9" r="0.8" fill="#ffffff"/>' +
          // Cheek & smile
          '<circle cx="21" cy="18" r="3.2" fill="#f79da6" opacity="0.7"/>' +
          '<path d="M22 22 Q25 24 28 21" fill="none" stroke="#6f5036" stroke-width="1.7" stroke-linecap="round"/>' +
          // 2.5D glossy spiral shell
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
          // Legs
          '<path d="M-16 24 L-22 30 M0 25 L-2 31 M14 23 L20 29" stroke="#362e34" stroke-width="3.2" stroke-linecap="round"/>' +
          // Head
          '<circle cx="14" cy="4" r="12.5" fill="#463d46"/>' +
          '<circle cx="12" cy="0" r="5" fill="#6d626d" opacity="0.5"/>' +
          '<path d="M16 -7 Q21 -17 26 -14 M11 -7 Q10 -17 4 -15" fill="none" stroke="#362e34" stroke-width="2.5" stroke-linecap="round"/>' +
          '<circle cx="19" cy="2" r="3.2" fill="#fff"/>' +
          '<circle cx="20" cy="2" r="1.6" fill="#201c1e"/>' +
          '<circle cx="20.7" cy="1.2" r="0.7" fill="#fff"/>' +
          '<circle cx="17" cy="9" r="2.8" fill="#f79eb0" opacity="0.8"/>' +
          '<path d="M16 11 Q20 13.5 23 10.5" fill="none" stroke="#ffe5e5" stroke-width="1.6" stroke-linecap="round"/>' +
          // Glossy 2.5D domed crimson shell
          '<path d="M-25 22 C-29 -12 15 -18 15 22 Z" fill="#c73f45" stroke="#85272b" stroke-width="2"/>' +
          '<path d="M-22 16 C-24 -9 10 -14 12 15 Q-8 10 -22 16 Z" fill="#f06f6b"/>' +
          '<ellipse cx="-10" cy="-2" rx="9" ry="4.5" fill="#ffd1cc" opacity="0.52" transform="rotate(-24 -10 -2)"/>' +
          '<circle cx="-13" cy="6" r="3.8" fill="#3a3239"/>' +
          '<circle cx="-2" cy="-2" r="3.6" fill="#3a3239"/>' +
          '<circle cx="-15" cy="17" r="2.7" fill="#3a3239"/>' +
          '<circle cx="-1" cy="13" r="3.1" fill="#3a3239"/>' +
          suitcase +
        '</svg>'
      );
    }

    // Hedgehog
    return (
      '<svg viewBox="-48 -46 102 88" aria-label="Hedgehog">' +
        '<ellipse cx="-2" cy="31" rx="28" ry="7" fill="rgba(18,38,28,0.24)"/>' +
        // Layered 2.5D spiky cozy back
        '<path d="M-30 22 L-32 8 L-24 1 L-24 -10 L-13 -11 L-8 -21 L2 -15 L11 -20 L16 -7 L20 10 L14 27 Z" fill="#6f4c34" stroke="#4f3524" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M-25 14 L-25 4 L-17 -3 L-15 -11 L-5 -14 L1 -11 L9 -13 L13 -2 L14 10 Z" fill="#9a7252"/>' +
        // Soft velvety cream face & tummy
        '<ellipse cx="6" cy="14" rx="19" ry="15.5" fill="#f7e3c6" stroke="#a6815c" stroke-width="1.8"/>' +
        '<ellipse cx="4" cy="7" rx="11" ry="6" fill="#fff7ea" opacity="0.65"/>' +
        // Cozy ear
        '<circle cx="2" cy="-1" r="5" fill="#dfb98d" stroke="#855e40" stroke-width="1.6"/>' +
        '<circle cx="2" cy="-1" r="2.6" fill="#f3b2b6" opacity="0.7"/>' +
        // Little paws
        '<ellipse cx="-8" cy="28" rx="6.5" ry="3.8" fill="#c99f77"/>' +
        '<ellipse cx="8" cy="28" rx="6.5" ry="3.8" fill="#c99f77"/>' +
        // Glossy button nose & bright eye
        '<circle cx="23" cy="12" r="3.8" fill="#3a2a21"/>' +
        '<circle cx="22" cy="10.8" r="1.2" fill="#fff" opacity="0.7"/>' +
        '<circle cx="14" cy="9" r="2.8" fill="#32241c"/>' +
        '<circle cx="15" cy="8" r="1" fill="#fff"/>' +
        '<circle cx="13" cy="16.5" r="3.1" fill="#f29ea6" opacity="0.7"/>' +
        '<path d="M16 19 Q19.5 21.5 22.5 18" fill="none" stroke="#6f5038" stroke-width="1.7" stroke-linecap="round"/>' +
        suitcase +
      '</svg>'
    );
  }

  function housePartSVG(part, index, p) {
    var pf = p || '';
    if (part === 'roof') {
      if (index === 0) {
        // 2.5D Acorn cap roof
        return (
          '<g>' +
            '<path d="M-9 10 Q-2 -20 11 -22" stroke="#684329" stroke-width="8" stroke-linecap="round" fill="none"/>' +
            '<path d="M-7 8 Q0 -16 9 -19" stroke="#a6724b" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.6"/>' +
            '<path d="M-90 9 C-86 -72 86 -72 90 9 Q0 30 -90 9 Z" fill="url(#' + pf + 'hr-acorn)" stroke="#5f3b21" stroke-width="2.8"/>' +
            '<path d="M-64 -10 Q-48 8 -34 -12 M-22 -24 Q0 0 22 -24 M34 -12 Q48 8 64 -10 M-48 -34 Q-28 -18 -10 -38 M10 -38 Q28 -18 48 -34" stroke="#5f3b21" stroke-width="2.8" fill="none" stroke-linecap="round" opacity="0.5"/>' +
            '<ellipse cx="-34" cy="-32" rx="22" ry="10" fill="#ffe1bf" opacity="0.28" transform="rotate(-18 -34 -32)"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        // 2.5D Big glossy leafy roof
        return (
          '<g>' +
            '<path d="M-96 13 C-88 -58 0 -80 30 -72 C78 -60 98 -12 96 17 Q0 28 -96 13 Z" fill="url(#' + pf + 'hr-leaf)" stroke="#33683b" stroke-width="2.8"/>' +
            '<path d="M-80 8 Q-4 -42 78 -4" fill="none" stroke="#c7f5ab" stroke-width="4.5" stroke-linecap="round" opacity="0.82"/>' +
            '<path d="M-32 -12 L-16 10 M2 -24 L18 14 M34 -18 L50 12" fill="none" stroke="#3f8048" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>' +
            '<ellipse cx="-44" cy="-28" rx="11" ry="6" fill="#e1fbff" opacity="0.65" transform="rotate(-16 -44 -28)"/>' +
            '<circle cx="-50" cy="-24" r="3" fill="#ffffff" opacity="0.85"/>' +
          '</g>'
        );
      }
      // 2.5D Berry / mushroom cap roof
      return (
        '<g>' +
          '<path d="M-92 12 C-90 -70 90 -70 92 12 Q0 26 -92 12 Z" fill="url(#' + pf + 'hr-berry)" stroke="#883333" stroke-width="2.8"/>' +
          '<ellipse cx="-36" cy="-30" rx="24" ry="10" fill="#ffdfd9" opacity="0.32" transform="rotate(-16 -36 -30)"/>' +
          '<circle cx="-46" cy="-16" r="10.5" fill="#fff7ec" opacity="0.94"/>' +
          '<circle cx="12" cy="-34" r="12.5" fill="#fff7ec" opacity="0.94"/>' +
          '<circle cx="54" cy="-12" r="9.5" fill="#fff7ec" opacity="0.94"/>' +
          '<circle cx="-8" cy="-3" r="6.5" fill="#fff7ec" opacity="0.9"/>' +
        '</g>'
      );
    }

    if (part === 'walls') {
      if (index === 0) {
        return (
          '<g>' +
            '<rect x="-68" y="0" width="136" height="98" rx="23" fill="url(#' + pf + 'hw-wood)" stroke="#7c5030" stroke-width="2.8"/>' +
            '<path d="M-66 24 H66 M-66 48 H66 M-66 72 H66" stroke="#9b663d" stroke-width="2.6" opacity="0.65"/>' +
            '<path d="M-64 26 H64 M-64 50 H64 M-64 74 H64" stroke="#f7cf9c" stroke-width="1.4" opacity="0.45"/>' +
            '<rect x="-66" y="0" width="132" height="18" rx="10" fill="rgba(68,38,18,0.22)"/>' +
            '<circle class="window-glow" cx="39" cy="38" r="12" fill="#ffe799" stroke="#7c5030" stroke-width="2.6"/>' +
            '<path d="M39 26 V50 M27 38 H51" stroke="#7c5030" stroke-width="2"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        return (
          '<g>' +
            '<rect x="-68" y="0" width="136" height="98" rx="24" fill="url(#' + pf + 'hw-stone)" stroke="#6d786f" stroke-width="2.8"/>' +
            '<ellipse cx="-38" cy="24" rx="17" ry="10.5" fill="#aeb8ad" stroke="#8b968a" stroke-width="1.2"/>' +
            '<ellipse cx="-41" cy="21" rx="8" ry="4" fill="#edf2eb" opacity="0.65"/>' +
            '<ellipse cx="38" cy="22" rx="15" ry="9.5" fill="#e6ebe4" stroke="#a6b0a5" stroke-width="1.2"/>' +
            '<ellipse cx="4" cy="37" rx="18" ry="11" fill="#bdc6bc" stroke="#8b968a" stroke-width="1.2"/>' +
            '<ellipse cx="-42" cy="64" rx="18" ry="11" fill="#dde4dc" stroke="#9aa499" stroke-width="1.2"/>' +
            '<ellipse cx="38" cy="68" rx="19" ry="12" fill="#b3bdb2" stroke="#879186" stroke-width="1.2"/>' +
            '<ellipse cx="-14" cy="81" rx="14" ry="8" fill="#c6cec5"/>' +
            '<rect x="-66" y="0" width="132" height="17" rx="10" fill="rgba(48,60,52,0.18)"/>' +
          '</g>'
        );
      }
      return (
        '<g>' +
          '<rect x="-68" y="0" width="136" height="98" rx="26" fill="url(#' + pf + 'hw-cream)" stroke="#b8a17d" stroke-width="2.8"/>' +
          '<rect x="-66" y="64" width="132" height="33" rx="16" fill="#dfcaa3" opacity="0.55"/>' +
          '<rect x="-66" y="0" width="132" height="17" rx="10" fill="rgba(120,92,58,0.16)"/>' +
          '<circle class="window-glow" cx="38" cy="38" r="14" fill="#ffea9c" stroke="#93714d" stroke-width="2.6"/>' +
          '<circle cx="34" cy="34" r="4" fill="#fffdf0" opacity="0.8"/>' +
          '<path d="M38 24 V52 M24 38 H52" stroke="#93714d" stroke-width="2"/>' +
        '</g>'
      );
    }

    if (part === 'door') {
      if (index === 0) {
        return (
          '<g>' +
            '<path d="M-24 41 V11 A24 24 0 0 1 24 11 V41 Z" fill="#5b3922"/>' +
            '<path d="M-21 40 V12 A21 21 0 0 1 21 12 V40 Z" fill="url(#' + pf + 'hd-arch)" stroke="#553520" stroke-width="2.2"/>' +
            '<path d="M-7 -6 V40 M7 -6 V40" stroke="#6c4529" stroke-width="2"/>' +
            '<circle cx="11" cy="18" r="3.8" fill="#ffe078" stroke="#85622a" stroke-width="1"/>' +
            '<circle cx="10" cy="16.8" r="1.2" fill="#fff"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        return (
          '<g>' +
            '<circle cx="0" cy="14" r="25" fill="#325b41"/>' +
            '<circle cx="0" cy="14" r="22.5" fill="url(#' + pf + 'hd-round)" stroke="#386649" stroke-width="2.2"/>' +
            '<circle cx="0" cy="14" r="16.5" fill="none" stroke="#9ee0ae" stroke-width="2" opacity="0.75"/>' +
            '<circle cx="0" cy="14" r="4.5" fill="#ffe078" stroke="#806229" stroke-width="1"/>' +
          '</g>'
        );
      }
      return (
        '<g>' +
          '<path d="M-24 41 V14 C-24 -10 24 -10 24 14 V41 Z" fill="#9a465d"/>' +
          '<path d="M-21 40 V14 C-21 -7 21 -7 21 14 V40 Z" fill="url(#' + pf + 'hd-petal)" stroke="#954259" stroke-width="2.2"/>' +
          '<circle class="window-glow" cx="0" cy="12" r="7.5" fill="#fff3b5" stroke="#954259" stroke-width="2"/>' +
          '<circle cx="12" cy="24" r="3.4" fill="#ffe17d" stroke="#8a622a" stroke-width="0.9"/>' +
        '</g>'
      );
    }

    if (index === 0) {
      return (
        '<g>' +
          '<ellipse cx="-26" cy="50" rx="14" ry="7" fill="#c9c6b9"/>' +
          '<ellipse cx="-26" cy="48" rx="13" ry="6.2" fill="#e6e2d5"/>' +
          '<ellipse cx="6" cy="54" rx="16" ry="7.6" fill="#bfbcb0"/>' +
          '<ellipse cx="6" cy="52" rx="15" ry="6.6" fill="#f0ece0"/>' +
          '<ellipse cx="34" cy="48" rx="12" ry="6.5" fill="#b7b9ad"/>' +
          '<ellipse cx="34" cy="46" rx="11" ry="5.6" fill="#dcded2"/>' +
        '</g>'
      );
    }
    if (index === 1) {
      return (
        '<g>' +
          '<rect x="-64" y="20" width="42" height="17" rx="5.5" fill="#9e6c44" stroke="#654126" stroke-width="2"/>' +
          '<rect x="-62" y="21" width="38" height="4" rx="2" fill="#cf996d" opacity="0.6"/>' +
          '<circle cx="-55" cy="16" r="6.5" fill="#f99bc2"/>' +
          '<circle cx="-43" cy="13" r="7" fill="#ffe078"/>' +
          '<circle cx="-31" cy="17" r="6" fill="#a8e6be"/>' +
          '<circle cx="-55" cy="16" r="2.5" fill="#fff"/>' +
          '<circle cx="-43" cy="13" r="2.5" fill="#f29248"/>' +
          '<circle cx="-31" cy="17" r="2.2" fill="#fff"/>' +
        '</g>'
      );
    }
    return (
      '<g>' +
        '<path d="M52 -16 L66 -16 L66 1" fill="none" stroke="#614634" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle class="lantern-halo" cx="66" cy="12" r="24" fill="url(#' + pf + 'glow-amber)"/>' +
        '<rect x="58" y="0" width="16" height="19" rx="6.5" fill="#ffd970" stroke="#7d5e3b" stroke-width="2"/>' +
        '<rect x="62" y="5" width="8" height="9" rx="3.5" fill="#fffef0"/>' +
      '</g>'
    );
  }

  function buildHouseSVG(config, isNight, highlightPart, useSharedGardenIds) {
    var cfg = config || {};
    var roof = typeof cfg.roof === 'number' ? cfg.roof : null;
    var walls = typeof cfg.walls === 'number' ? cfg.walls : null;
    var door = typeof cfg.door === 'number' ? cfg.door : null;
    var deco = typeof cfg.deco === 'number' ? cfg.deco : null;

    var pf = useSharedGardenIds ? '' : nextPrefix();
    var defsHTML = useSharedGardenIds ? '' : housePartDefs(pf);
    var shadowId = useSharedGardenIds ? 'gw-shadow' : (pf + 'shadow');
    var glowId = useSharedGardenIds ? 'gw-glow-amber' : (pf + 'glow-amber');

    var wrapPart = function (part, tx, ty, content) {
      var inner = highlightPart === part
        ? '<g class="part-float-in">' + content + '</g>'
        : content;
      return '<g transform="translate(' + tx + ' ' + ty + ')">' + inner + '</g>';
    };

    var out = '<svg viewBox="-110 -96 220 214" class="' + (isNight ? 'house-night' : 'house-day') + '">';
    out += defsHTML;
    out += '<ellipse cx="0" cy="96" rx="80" ry="18" fill="url(#' + shadowId + ')"/>';

    if (walls !== null) {
      out += wrapPart('walls', 0, -4, housePartSVG('walls', walls, pf));
    } else {
      out += '<rect x="-64" y="0" width="128" height="92" rx="23" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.72)" stroke-width="3" stroke-dasharray="8 7"/>';
    }

    if (door !== null) {
      out += wrapPart('door', -8, 52, housePartSVG('door', door, pf));
    }

    if (isNight && walls !== null) {
      out += '<circle cx="39" cy="34" r="26" fill="url(#' + glowId + ')" opacity="0.52"/>';
    }

    if (roof !== null) {
      out += wrapPart('roof', 0, 4, housePartSVG('roof', roof, pf));
    } else {
      out += '<path d="M-80 6 C-76 -54 76 -54 80 6 Z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.68)" stroke-width="3" stroke-dasharray="8 7"/>';
    }

    if (deco !== null) {
      out += wrapPart('deco', 0, 48, housePartSVG('deco', deco, pf));
    }

    out += '</svg>';
    return out;
  }

  function partChoicePreviewSVG(part, index) {
    var pf = nextPrefix();
    var defs = housePartDefs(pf);
    if (part === 'roof') {
      return '<svg viewBox="-100 -74 200 108">' + defs + housePartSVG('roof', index, pf) + '</svg>';
    }
    if (part === 'walls') {
      return '<svg viewBox="-80 -10 160 116">' + defs + housePartSVG('walls', index, pf) + '</svg>';
    }
    if (part === 'door') {
      return '<svg viewBox="-36 -18 72 68">' + defs + housePartSVG('door', index, pf) + '</svg>';
    }
    if (index === 0) {
      return '<svg viewBox="-52 32 104 36">' + defs + housePartSVG('deco', 0, pf) + '</svg>';
    }
    if (index === 1) {
      return '<svg viewBox="-72 2 58 42">' + defs + housePartSVG('deco', 1, pf) + '</svg>';
    }
    return '<svg viewBox="42 -26 52 60">' + defs + housePartSVG('deco', 2, pf) + '</svg>';
  }

  // Render the 5-layer 2.5D parallax garden (~3 screens wide: Left=Homes, Middle=Pond, Right=Future open meadow)
  function renderGardenScene(container, state, isNight) {
    var defs = sharedDefs(isNight);

    // Layer 1: Sky + Sun/Moon + twinkling stars
    var skyItems = '';
    if (isNight) {
      skyItems +=
        '<g transform="translate(275 130)">' +
          '<g class="float-slow">' +
            '<circle cx="0" cy="0" r="82" fill="url(#gw-orb-halo)"/>' +
            '<circle cx="0" cy="0" r="30" fill="#fff4c4"/>' +
            '<circle cx="11" cy="-7" r="26" fill="#213457"/>' +
          '</g>' +
        '</g>';
      var starPts = [
        [62, 110, 2.4, '0s'], [134, 84, 1.8, '0.7s'], [196, 152, 2.1, '1.5s'],
        [244, 72, 1.6, '0.3s'], [356, 114, 2.2, '1.2s'], [412, 86, 1.7, '2s'],
        [468, 168, 2.4, '0.9s'], [324, 202, 1.9, '1.7s'], [102, 184, 2.0, '2.2s']
      ];
      for (var s = 0; s < starPts.length; s++) {
        skyItems += '<circle class="twinkle" style="animation-delay:' + starPts[s][3] + '" cx="' + starPts[s][0] + '" cy="' + starPts[s][1] + '" r="' + starPts[s][2] + '" fill="#fff8dc"/>';
      }
    } else {
      skyItems +=
        '<g transform="translate(278 134)">' +
          '<g class="float-slow">' +
            '<circle cx="0" cy="0" r="90" fill="url(#gw-orb-halo)"/>' +
            '<circle cx="0" cy="0" r="30" fill="#ffeb8a"/>' +
            '<circle cx="-7" cy="-8" r="11" fill="#fffbe0" opacity="0.65"/>' +
          '</g>' +
        '</g>';
    }

    var skyHTML =
      '<div class="garden-layer layer-sky" data-parallax="0.08">' +
        '<svg viewBox="0 0 540 760" preserveAspectRatio="xMidYMid slice">' +
          defs +
          '<rect x="0" y="0" width="540" height="760" fill="url(#gw-sky)"/>' +
          skyItems +
        '</svg>' +
      '</div>';

    // Layer 2: Far hills & drifting fluffy clouds (slow parallax 0.26x)
    var clouds = isNight ? '' : (
      '<g transform="translate(148 156)"><g class="cloud-drift" opacity="0.9">' +
        '<ellipse cx="0" cy="0" rx="44" ry="18" fill="url(#gw-cloud)"/>' +
        '<circle cx="-18" cy="-12" r="20" fill="url(#gw-cloud)"/>' +
        '<circle cx="14" cy="-14" r="23" fill="url(#gw-cloud)"/>' +
      '</g></g>' +
      '<g transform="translate(490 128)"><g class="cloud-drift-slow" opacity="0.86">' +
        '<ellipse cx="0" cy="0" rx="38" ry="15" fill="url(#gw-cloud)"/>' +
        '<circle cx="-14" cy="-10" r="16" fill="url(#gw-cloud)"/>' +
        '<circle cx="12" cy="-12" r="19" fill="url(#gw-cloud)"/>' +
      '</g></g>' +
      '<g transform="translate(760 176)"><g class="cloud-drift" opacity="0.82">' +
        '<ellipse cx="0" cy="0" rx="34" ry="14" fill="url(#gw-cloud)"/>' +
        '<circle cx="-12" cy="-9" r="15" fill="url(#gw-cloud)"/>' +
        '<circle cx="10" cy="-11" r="17" fill="url(#gw-cloud)"/>' +
      '</g></g>'
    );

    var farHTML =
      '<div class="garden-layer layer-far" data-parallax="0.26">' +
        '<svg viewBox="0 0 900 760" preserveAspectRatio="xMinYMax slice">' +
          defs + clouds +
          '<path d="M-40 318 Q120 218 290 290 Q460 198 630 286 Q770 212 940 292 L940 760 L-40 760 Z" fill="url(#gw-hill-far)" opacity="0.92"/>' +
        '</svg>' +
      '</div>';

    // Layer 3: Mid hills & distant soft trees (parallax 0.52x)
    var midHTML =
      '<div class="garden-layer layer-mid" data-parallax="0.52">' +
        '<svg viewBox="0 0 960 760" preserveAspectRatio="xMinYMax slice">' +
          defs +
          '<path d="M-40 368 Q150 278 330 338 Q510 264 690 342 Q820 286 1000 356 L1000 760 L-40 760 Z" fill="url(#gw-hill-mid)"/>' +
          '<path d="M-40 368 Q150 278 330 338 Q510 264 690 342 Q820 286 1000 356" fill="none" stroke="' + (isNight ? '#58947e' : '#c9f2a4') + '" stroke-width="3" opacity="0.45"/>' +
          // Distant soft rounded tree silhouettes
          '<g opacity="' + (isNight ? '0.68' : '0.82') + '">' +
            treeSVG(118, 296, 0.54, true) +
            treeSVG(422, 278, 0.48, false) +
            treeSVG(602, 290, 0.52, true) +
            treeSVG(830, 304, 0.56, false) +
          '</g>' +
        '</svg>' +
      '</div>';

    // Layer 4: Main interactive world (1080 wide = 3 zones!)
    // Finished visitor homes + residents waving outside
    var homesHTML = '';
    var visitors = ['snail', 'ladybird', 'hedgehog'];
    for (var v = 0; v < visitors.length; v++) {
      var vName = visitors[v];
      var cfg = state.homes[vName];
      if (!cfg) continue;
      var hs = HOME_SLOTS[vName];
      var rs = RESIDENT_SLOTS[vName];
      homesHTML +=
        '<g class="garden-tap-home" data-tap="home" data-visitor="' + vName + '" transform="translate(' + (hs.x - 45 * hs.s) + ' ' + (hs.y - 48 * hs.s) + ') scale(' + hs.s + ')" style="cursor:pointer;">' +
          '<g class="tap-bounce-target" transform="translate(45 48)">' +
            buildHouseSVG(cfg, isNight, null, true).replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') +
          '</g>' +
        '</g>' +
        '<g class="garden-tap-visitor" data-tap="visitor" data-visitor="' + vName + '" transform="translate(' + rs.x + ' ' + rs.y + ') scale(' + rs.s + ')" style="cursor:pointer;">' +
          '<g class="bob-gentle tap-bounce-target">' +
            visitorSVG(vName, false).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
          '</g>' +
        '</g>';
    }

    // House plot in left zone
    var nextVisitor = global.GlowState.getNextVisitor(state);
    var plotHTML = '';
    if (nextVisitor) {
      plotHTML =
        '<g class="garden-tap-visitor" data-tap="visitor" data-visitor="' + nextVisitor + '" transform="translate(' + PLOT_POS.x + ' ' + PLOT_POS.y + ')" style="cursor:pointer;">' +
          '<ellipse cx="0" cy="18" rx="68" ry="26" fill="' + (isNight ? '#355c4e' : '#9ed47e') + '" stroke="' + (isNight ? '#75a690' : '#f2e8c2') + '" stroke-width="3.2" stroke-dasharray="9 7"/>' +
          '<g transform="translate(-32 -22) scale(0.80)">' +
            '<g class="bob-gentle tap-bounce-target">' +
              visitorSVG(nextVisitor, true).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
            '</g>' +
          '</g>' +
          // Cozy 2.5D wooden signpost
          '<g transform="translate(40 -6)">' +
            '<ellipse cx="0" cy="24" rx="12" ry="4" fill="url(#gw-shadow)"/>' +
            '<rect x="-3.5" y="-12" width="7" height="36" rx="3.5" fill="url(#gw-bark)"/>' +
            '<rect x="-20" y="-26" width="40" height="20" rx="7" fill="#e6ae73" stroke="#784f30" stroke-width="2.2"/>' +
            '<path d="M-9 -16 L0 -23 L9 -16 L6.5 -16 L6.5 -9 L-6.5 -9 L-6.5 -16 Z" fill="#fff7e2"/>' +
          '</g>' +
        '</g>';
    } else {
      plotHTML =
        '<g transform="translate(' + PLOT_POS.x + ' ' + (PLOT_POS.y + 12) + ')">' +
          '<ellipse cx="0" cy="0" rx="58" ry="21" fill="rgba(255,244,210,0.22)" stroke="' + (isNight ? '#f2be72' : '#fff5c8') + '" stroke-width="2.8" stroke-dasharray="7 6"/>' +
        '</g>';
    }

    // Decorations spread across all 3 zones (with tap reactions!)
    var decosHTML = '';
    for (var i = 0; i < state.decorations.length; i++) {
      var d = state.decorations[i];
      var pos = DECORATION_SLOTS[d.slot] || DECORATION_SLOTS[i % DECORATION_SLOTS.length];
      decosHTML +=
        '<g class="garden-tap-deco" data-tap="' + d.type + '" transform="translate(' + pos.x + ' ' + pos.y + ') scale(' + pos.s + ')" style="cursor:pointer;">' +
          '<g class="tap-bounce-target">' +
            decorationSVG(d.type, d.variant) +
          '</g>' +
        '</g>';
    }

    // Cozy ambient fireflies (night) or fluttering butterflies (day)
    var crittersHTML = '';
    if (isNight) {
      var flies = [
        [184, 424, '0s'], [398, 464, '1.1s'], [642, 434, '2.2s'],
        [520, 562, '0.6s'], [810, 488, '1.8s'], [948, 540, '2.9s']
      ];
      for (var f = 0; f < flies.length; f++) {
        crittersHTML +=
          '<g transform="translate(' + flies[f][0] + ' ' + flies[f][1] + ')">' +
            '<circle class="firefly" style="animation-delay:' + flies[f][2] + '" cx="0" cy="0" r="8" fill="url(#gw-glow-amber)"/>' +
            '<circle class="firefly" style="animation-delay:' + flies[f][2] + '" cx="0" cy="0" r="2.6" fill="#fff6b8"/>' +
          '</g>';
      }
    } else {
      crittersHTML +=
        '<g transform="translate(468 418)"><g class="firefly">' +
          '<ellipse cx="-4" cy="-2" rx="5" ry="3.5" fill="#ffd4e5" transform="rotate(-24 -4 -2)"/>' +
          '<ellipse cx="4" cy="-2" rx="5" ry="3.5" fill="#ffd4e5" transform="rotate(24 4 -2)"/>' +
          '<ellipse cx="0" cy="0" rx="1.4" ry="4.5" fill="#6b4b38"/>' +
        '</g></g>' +
        '<g transform="translate(886 462)"><g class="firefly" style="animation-delay:1.8s">' +
          '<ellipse cx="-4" cy="-2" rx="5" ry="3.5" fill="#ffe999" transform="rotate(-24 -4 -2)"/>' +
          '<ellipse cx="4" cy="-2" rx="5" ry="3.5" fill="#ffe999" transform="rotate(24 4 -2)"/>' +
          '<ellipse cx="0" cy="0" rx="1.4" ry="4.5" fill="#6b4b38"/>' +
        '</g></g>';
    }

    // Little cozy grass tufts across the meadow for texture
    var tufts = [
      [88, 526], [336, 540], [454, 592], [634, 608], [768, 588],
      [902, 578], [998, 514], [744, 496], [194, 560], [608, 412]
    ];
    var tuftsHTML = '';
    for (var tf = 0; tf < tufts.length; tf++) {
      tuftsHTML +=
        '<g transform="translate(' + tufts[tf][0] + ' ' + tufts[tf][1] + ')">' +
          '<path d="M-6 2 Q-8 -6 -10 -9 M0 2 Q0 -8 2 -11 M6 2 Q9 -6 11 -8" stroke="' + (isNight ? '#3d705c' : '#9ee07a') + '" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.72"/>' +
        '</g>';
    }

    var worldHTML =
      '<div class="garden-layer layer-world" data-parallax="1">' +
        '<svg class="garden-world-svg" viewBox="0 0 ' + WORLD_W + ' ' + WORLD_H + '" preserveAspectRatio="xMidYMax slice">' +
          defs +

          // Lush rolling foreground meadow spanning all 3 zones
          '<path d="M-30 412 Q160 368 360 398 Q540 360 720 402 Q900 368 1110 408 L1110 780 L-30 780 Z" fill="url(#gw-meadow)"/>' +
          '<path d="M-30 412 Q160 368 360 398 Q540 360 720 402 Q900 368 1110 408" fill="none" stroke="' + (isNight ? '#4f856e' : '#bef097') + '" stroke-width="3.5" opacity="0.5"/>' +

          // Winding cozy path linking Left Village -> Middle Pond -> Right Open Meadow
          '<path d="M126 600 Q245 556 382 528 Q465 516 540 546 Q650 568 796 520 Q898 486 986 520" stroke="url(#gw-path)" stroke-width="30" stroke-linecap="round" fill="none" opacity="0.52"/>' +
          '<ellipse cx="220" cy="566" rx="18" ry="8" fill="url(#gw-stone-rim)" opacity="0.8"/>' +
          '<ellipse cx="328" cy="538" rx="16" ry="7.5" fill="url(#gw-stone-rim)" opacity="0.78"/>' +
          '<ellipse cx="732" cy="542" rx="17" ry="7.5" fill="url(#gw-stone-rim)" opacity="0.72"/>' +
          '<ellipse cx="832" cy="508" rx="15" ry="7" fill="url(#gw-stone-rim)" opacity="0.65"/>' +

          // Cute cozy village wooden fence snippet in left zone
          '<g transform="translate(22 418)" opacity="0.92">' +
            '<rect x="0" y="-16" width="8" height="24" rx="3" fill="url(#gw-bark)"/>' +
            '<rect x="28" y="-18" width="8" height="26" rx="3" fill="url(#gw-bark)"/>' +
            '<rect x="56" y="-15" width="8" height="23" rx="3" fill="url(#gw-bark)"/>' +
            '<rect x="-4" y="-12" width="72" height="5" rx="2.5" fill="#b9865b"/>' +
            '<rect x="-4" y="-3" width="72" height="5" rx="2.5" fill="#a8754b"/>' +
          '</g>' +

          // Tappable big 2.5D trees framing all 3 zones (tap to drop petals!)
          treeSVG(44, 344, 0.96, false) +
          treeSVG(348, 348, 0.92, true) +
          treeSVG(714, 344, 0.95, false) +
          treeSVG(948, 376, 1.18, true) +

          tuftsHTML +

          // MIDDLE ZONE: Glossy 2.5D Garden Pond
          '<g id="world-pond-art" transform="translate(' + POND_POS.x + ' ' + POND_POS.y + ')">' +
            // Soft outer mossy ground shadow
            '<ellipse cx="0" cy="14" rx="134" ry="76" fill="url(#gw-shadow)"/>' +
            // Thick sculpted stone embankment rim
            '<ellipse cx="0" cy="9" rx="126" ry="70" fill="url(#gw-stone-rim)"/>' +
            // Mossy rounded rim boulders
            '<ellipse cx="-106" cy="-12" rx="18" ry="12" fill="' + (isNight ? '#58706e' : '#cdc7aa') + '"/>' +
            '<ellipse cx="104" cy="20" rx="20" ry="13" fill="' + (isNight ? '#4f6664' : '#bdb79b') + '"/>' +
            '<ellipse cx="88" cy="-42" rx="15" ry="10" fill="' + (isNight ? '#607975' : '#dad5bc') + '"/>' +
            // Deep recessed glossy water surface
            '<ellipse cx="0" cy="4" rx="114" ry="61" fill="url(#gw-water)"/>' +
            '<ellipse cx="0" cy="4" rx="114" ry="61" fill="url(#gw-water-sheen)"/>' +
            // Specular curved sky reflection highlight
            '<path d="M-76 -16 Q-28 -44 46 -32" stroke="#ffffff" stroke-width="5" stroke-linecap="round" fill="none" opacity="' + (isNight ? '0.2' : '0.42') + '"/>' +
            // Subtle spreading shimmer rings
            '<ellipse class="shimmer-ring" cx="-22" cy="-2" rx="34" ry="16" fill="none" stroke="#f0fdff" stroke-width="2.2" opacity="0.5"/>' +
            '<ellipse class="shimmer-ring" style="animation-delay:2.2s" cx="28" cy="12" rx="28" ry="13" fill="none" stroke="#f0fdff" stroke-width="2.2" opacity="0.45"/>' +
            // Shaded lily pads & blooming pink lotus
            '<g transform="translate(-48 12)">' +
              '<g class="bob-gentle">' +
                '<ellipse cx="2" cy="5" rx="17" ry="10" fill="rgba(12,42,52,0.28)"/>' +
                '<ellipse cx="0" cy="0" rx="17" ry="10" fill="#5fb46b"/>' +
                '<path d="M0 0 L17 -3 L16 5 Z" fill="' + (isNight ? '#2a5e80' : '#4faec6') + '"/>' +
                '<ellipse cx="-6" cy="-3" rx="6" ry="2.6" fill="#aef0a2" opacity="0.5"/>' +
              '</g>' +
            '</g>' +
            '<g transform="translate(50 -14)">' +
              '<g class="bob-gentle" style="animation-delay:1.2s">' +
                '<ellipse cx="2" cy="5" rx="15" ry="9" fill="rgba(12,42,52,0.28)"/>' +
                '<ellipse cx="0" cy="0" rx="15" ry="9" fill="#68bf71"/>' +
                '<path d="M0 0 L-15 -3 L-14 5 Z" fill="' + (isNight ? '#2a5e80' : '#4faec6') + '"/>' +
                '<circle cx="1" cy="-5" r="6" fill="#f79ec0"/>' +
                '<circle cx="1" cy="-6" r="2.8" fill="#ffe17d"/>' +
              '</g>' +
            '</g>' +
            // Shaded koi fish silhouette gliding
            '<g transform="translate(-4 22)">' +
              '<ellipse cx="0" cy="4" rx="11" ry="4" fill="rgba(12,38,50,0.22)"/>' +
              '<ellipse cx="0" cy="0" rx="11" ry="4.8" fill="#f9a45c"/>' +
              '<ellipse cx="-2" cy="-1" rx="5" ry="2.2" fill="#ffe6c4" opacity="0.8"/>' +
              '<circle cx="7" cy="0" r="1.4" fill="#4f2d18"/>' +
            '</g>' +
            // Swaying cattails & reeds
            '<g transform="translate(-108 -16)"><g class="sway-soft">' +
              '<path d="M0 0 Q-5 -24 -2 -38 M7 2 Q11 -20 15 -30" stroke="#47824e" stroke-width="4" stroke-linecap="round" fill="none"/>' +
              '<ellipse cx="-2" cy="-40" rx="4" ry="8" fill="#7c5236"/>' +
            '</g></g>' +
            '<g transform="translate(104 -14)"><g class="sway-soft" style="animation-delay:1.4s">' +
              '<path d="M0 0 Q6 -22 5 -34" stroke="#47824e" stroke-width="3.8" stroke-linecap="round" fill="none"/>' +
            '</g></g>' +
          '</g>' +

          homesHTML +
          plotHTML +
          decosHTML +
          crittersHTML +
        '</svg>' +

        // Interactive zone buttons placed right inside world coordinates so they stay glued to the pond & house plot!
        '<button id="hotspot-pond" class="world-pill-btn world-pond-btn" type="button" aria-label="Open Pond Ripples">' +
          '<span>Pond</span>' +
        '</button>' +
        '<button id="hotspot-homes" class="world-pill-btn world-homes-btn" type="button" aria-label="Open Visitor Homes">' +
          '<span id="homes-pill-label">' + (global.GlowState.allHomesBuilt(state) ? 'Homes' : 'Build home') + '</span>' +
        '</button>' +

        // Effect overlay for falling tree petals, glowing sparkles, floating hearts on tap
        '<div id="garden-fx" class="garden-fx" aria-hidden="true"></div>' +
      '</div>';

    // Layer 5: Subtle soft foreground grass tufts at far bottom (1.12x parallax for lovely 2.5D depth!)
    var foreHTML =
      '<div class="garden-layer layer-fore" data-parallax="1.12">' +
        '<svg viewBox="0 0 1200 180" preserveAspectRatio="xMinYMax slice">' +
          '<path d="M18 180 Q28 132 10 112 Q36 130 44 180 M44 180 Q58 140 72 118 Q62 148 64 180" fill="' + (isNight ? '#112420' : '#3a743b') + '" opacity="0.55"/>' +
          '<path d="M410 180 Q422 146 408 130 Q432 144 436 180" fill="' + (isNight ? '#112420' : '#3a743b') + '" opacity="0.4"/>' +
          '<path d="M770 180 Q784 138 768 118 Q798 138 804 180" fill="' + (isNight ? '#112420' : '#3a743b') + '" opacity="0.46"/>' +
          '<path d="M1110 180 Q1124 128 1146 106 Q1132 142 1142 180" fill="' + (isNight ? '#112420' : '#3a743b') + '" opacity="0.55"/>' +
        '</svg>' +
      '</div>';

    container.innerHTML = skyHTML + farHTML + midHTML + worldHTML + foreHTML;
  }

  // Seamless rolling storybook sky & hills for House Building (zero hard straight edge above the choices panel!)
  function renderHomesBackdrop(container, isNight) {
    if (!container) return;
    var hbDefs =
      '<defs>' +
        '<linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight
            ? '<stop offset="0%" stop-color="#172643"/><stop offset="50%" stop-color="#29436b"/><stop offset="100%" stop-color="#587490"/>'
            : '<stop offset="0%" stop-color="#76c4ec"/><stop offset="48%" stop-color="#b4e2f4"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        '<radialGradient id="hb-orb" cx="50%" cy="50%" r="50%">' +
          (isNight
            ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>'
            : '<stop offset="0%" stop-color="#fff5b8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        '<linearGradient id="hb-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>' : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="hb-hill-mid" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2d5750"/><stop offset="100%" stop-color="#1f3f3d"/>' : '<stop offset="0%" stop-color="#8cd07d"/><stop offset="100%" stop-color="#62a864"/>') +
        '</linearGradient>' +
        '<linearGradient id="hb-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="100%" stop-color="#18302c"/>' : '<stop offset="0%" stop-color="#84ca6d"/><stop offset="100%" stop-color="#4e914e"/>') +
        '</linearGradient>' +
      '</defs>';

    var extra = '';
    if (isNight) {
      extra =
        '<g transform="translate(274 96)">' +
          '<circle cx="0" cy="0" r="64" fill="url(#hb-orb)"/>' +
          '<circle cx="0" cy="0" r="24" fill="#fff3c2"/>' +
          '<circle cx="9" cy="-6" r="20" fill="#213457"/>' +
        '</g>' +
        '<circle class="twinkle" cx="84" cy="74" r="2.2" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:1s" cx="176" cy="54" r="2" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:2s" cx="222" cy="128" r="2.2" fill="#fff8dc"/>';
    } else {
      extra =
        '<g transform="translate(274 96)">' +
          '<circle cx="0" cy="0" r="68" fill="url(#hb-orb)"/>' +
          '<circle cx="0" cy="0" r="24" fill="#ffea85"/>' +
        '</g>' +
        '<g transform="translate(106 102)"><g class="cloud-drift" opacity="0.88">' +
          '<ellipse cx="0" cy="0" rx="28" ry="12" fill="#fffef9"/>' +
          '<circle cx="-10" cy="-8" r="13" fill="#fffef9"/>' +
          '<circle cx="10" cy="-10" r="14" fill="#f5fafc"/>' +
        '</g></g>';
    }

    container.innerHTML =
      '<svg viewBox="0 0 400 720" preserveAspectRatio="xMidYMid slice">' +
        hbDefs +
        '<rect x="0" y="0" width="400" height="720" fill="url(#hb-sky)"/>' +
        extra +
        // Layered rolling hills extending continuously behind the rounded tray so no hard edge ever shows!
        '<path d="M-30 288 Q100 220 220 272 Q325 224 430 278 L430 740 L-30 740 Z" fill="url(#hb-hill-far)"/>' +
        '<path d="M-30 338 Q125 276 260 326 Q350 286 430 332 L430 740 L-30 740 Z" fill="url(#hb-hill-mid)"/>' +
        '<path d="M-30 392 Q200 342 430 392 L430 740 L-30 740 Z" fill="url(#hb-meadow)"/>' +
        // Subtle soft foreground wildflowers framing the cozy building plot
        '<circle cx="42" cy="404" r="4" fill="#ffd4e4" opacity="0.8"/>' +
        '<circle cx="352" cy="396" r="4.5" fill="#fff0a6" opacity="0.8"/>' +
      '</svg>';
  }

  function tabIconSVG(part) {
    if (part === 'roof') {
      return '<svg viewBox="0 0 28 24"><path d="M2 14 L14 3 L26 14 Z" fill="currentColor" opacity="0.9"/></svg>';
    }
    if (part === 'walls') {
      return '<svg viewBox="0 0 28 24"><rect x="4" y="4" width="20" height="16" rx="4" fill="currentColor" opacity="0.9"/></svg>';
    }
    if (part === 'door') {
      return '<svg viewBox="0 0 28 24"><path d="M8 21 V11 A6 6 0 0 1 20 11 V21 Z" fill="currentColor" opacity="0.9"/></svg>';
    }
    return '<svg viewBox="0 0 28 24"><path d="M14 2 L16.9 9.2 L24.5 9.8 L18.7 14.8 L20.5 22 L14 18 L7.5 22 L9.3 14.8 L3.5 9.8 L11.1 9.2 Z" fill="currentColor" opacity="0.9"/></svg>';
  }

  global.GlowArt = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    DECORATION_SLOTS: DECORATION_SLOTS,
    HOME_SLOTS: HOME_SLOTS,
    RESIDENT_SLOTS: RESIDENT_SLOTS,
    PLOT_POS: PLOT_POS,
    POND_POS: POND_POS,
    decorationSVG: decorationSVG,
    visitorSVG: visitorSVG,
    buildHouseSVG: buildHouseSVG,
    partChoicePreviewSVG: partChoicePreviewSVG,
    renderGardenScene: renderGardenScene,
    renderHomesBackdrop: renderHomesBackdrop,
    tabIconSVG: tabIconSVG
  };
})(window);
