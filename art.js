/* Rich 2.5D storybook inline SVG art — compact landscape Android village garden (NEVER stretched!) */
(function (global) {
  'use strict';

  var WORLD_W = 1440;
  var WORLD_H = 720;

  var POND_POS     = { x: 720,  y: 418 };
  var PLOT_POS     = { x: 326,  y: 522 };
  var POTTERY_POS  = { x: 1126, y: 392 };
  var SHELF_POS    = { x: 1126, y: 556 };
  var BALLOON_POS  = { x: 966,  y: 446 };
  var MAGIC_TREE_POS = { x: 598, y: 306 };

  // 20 cozy decoration slots framing the village, pond, stream, bridge, and pottery yard
  var DECORATION_SLOTS = [
    { x: 564,  y: 368, s: 0.94 }, { x: 878,  y: 368, s: 0.94 },
    { x: 582,  y: 516, s: 1.02 }, { x: 866,  y: 516, s: 1.02 },
    { x: 722,  y: 576, s: 1.04 }, { x: 472,  y: 580, s: 1.00 },
    { x: 968,  y: 578, s: 1.02 }, { x: 196,  y: 392, s: 0.96 },
    { x: 492,  y: 332, s: 0.90 }, { x: 162,  y: 576, s: 1.04 },
    { x: 404,  y: 626, s: 1.04 }, { x: 970,  y: 344, s: 0.92 },
    { x: 1288, y: 408, s: 0.96 }, { x: 1320, y: 544, s: 1.04 },
    { x: 1254, y: 622, s: 1.04 }, { x: 262,  y: 632, s: 1.04 },
    { x: 632,  y: 640, s: 1.04 }, { x: 824,  y: 640, s: 1.04 },
    { x: 528,  y: 446, s: 0.94 }, { x: 912,  y: 452, s: 0.94 }
  ];

  // Cozy nestled village homes (LEFT side, close and easy to tap!)
  var HOME_SLOTS = {
    snail:    { x: 298, y: 366, s: 0.48 },
    ladybird: { x: 448, y: 382, s: 0.46 },
    hedgehog: { x: 454, y: 512, s: 0.48 }
  };

  var RESIDENT_SLOTS = {
    snail:    { x: 348, y: 400, s: 0.38 },
    ladybird: { x: 494, y: 416, s: 0.38 },
    hedgehog: { x: 402, y: 542, s: 0.38 }
  };

  var _svgUid = 0;
  function nextPrefix() { _svgUid += 1; return 'u' + _svgUid + '-'; }

  function sharedDefs(isNight) {
    return (
      '<defs>' +
        '<linearGradient id="gw-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#172643"/><stop offset="52%" stop-color="#29436b"/><stop offset="100%" stop-color="#587490"/>'
                   : '<stop offset="0%" stop-color="#72c2ec"/><stop offset="52%" stop-color="#aadff4"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-orb-halo" cx="50%" cy="50%" r="50%">' +
          (isNight ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.58"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>'
                   : '<stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>' : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-hill-mid" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2d5750"/><stop offset="100%" stop-color="#1f3f3d"/>' : '<stop offset="0%" stop-color="#8cd07d"/><stop offset="100%" stop-color="#62a864"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="55%" stop-color="#214039"/><stop offset="100%" stop-color="#18302c"/>'
                   : '<stop offset="0%" stop-color="#85cc6e"/><stop offset="52%" stop-color="#68b05d"/><stop offset="100%" stop-color="#4e904d"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-water" cx="44%" cy="32%" r="68%">' +
          (isNight ? '<stop offset="0%" stop-color="#4e94b4"/><stop offset="50%" stop-color="#2d6386"/><stop offset="100%" stop-color="#1a3e5a"/>'
                   : '<stop offset="0%" stop-color="#aef0f5"/><stop offset="44%" stop-color="#5ec2d8"/><stop offset="100%" stop-color="#2c82a4"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-stream" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#559bbc"/><stop offset="100%" stop-color="#2d6386"/>'
                   : '<stop offset="0%" stop-color="#9feaf6"/><stop offset="100%" stop-color="#56bdd6"/>') +
        '</linearGradient>' +
        '<linearGradient id="gw-stone-rim" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#5b7078"/><stop offset="100%" stop-color="#33454d"/>' : '<stop offset="0%" stop-color="#dfd9bc"/><stop offset="100%" stop-color="#9e987b"/>') +
        '</linearGradient>' +
        '<radialGradient id="gw-tree-leaf" cx="35%" cy="28%" r="72%">' +
          (isNight ? '<stop offset="0%" stop-color="#4a8d71"/><stop offset="100%" stop-color="#1c3f38"/>'
                   : '<stop offset="0%" stop-color="#a8e27f"/><stop offset="56%" stop-color="#69ba64"/><stop offset="100%" stop-color="#3e8247"/>') +
        '</radialGradient>' +
        '<radialGradient id="gw-tree-leaf-alt" cx="38%" cy="28%" r="70%">' +
          (isNight ? '<stop offset="0%" stop-color="#559c7f"/><stop offset="100%" stop-color="#204940"/>'
                   : '<stop offset="0%" stop-color="#c2ee8e"/><stop offset="54%" stop-color="#79c86a"/><stop offset="100%" stop-color="#498f4d"/>') +
        '</radialGradient>' +
        '<linearGradient id="gw-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6e4b34"/><stop offset="40%" stop-color="#996b4a"/><stop offset="100%" stop-color="#5b3d2b"/></linearGradient>' +
        '<radialGradient id="gw-shadow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(16,38,26,0.34)"/><stop offset="100%" stop-color="rgba(16,38,26,0)"/></radialGradient>' +
        '<radialGradient id="gw-glow-amber" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe899" stop-opacity="0.92"/><stop offset="42%" stop-color="#ffd06b" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffd06b" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-glow-mint" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#d4fff0" stop-opacity="0.9"/><stop offset="42%" stop-color="#80ecc8" stop-opacity="0.38"/><stop offset="100%" stop-color="#80ecc8" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-glow-peach" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe7cc" stop-opacity="0.9"/><stop offset="42%" stop-color="#ffa97a" stop-opacity="0.4"/><stop offset="100%" stop-color="#ffa97a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="gw-path" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#536661"/><stop offset="100%" stop-color="#3a4a47"/>' : '<stop offset="0%" stop-color="#f2e6c2"/><stop offset="100%" stop-color="#cfb98c"/>') +
        '</linearGradient>' +
        '<radialGradient id="hr-acorn" cx="38%" cy="28%" r="72%"><stop offset="0%" stop-color="#cf925d"/><stop offset="55%" stop-color="#a66b3c"/><stop offset="100%" stop-color="#6e4223"/></radialGradient>' +
        '<radialGradient id="hr-leaf" cx="36%" cy="24%" r="74%"><stop offset="0%" stop-color="#a6e380"/><stop offset="52%" stop-color="#63b566"/><stop offset="100%" stop-color="#387743"/></radialGradient>' +
        '<radialGradient id="hr-berry" cx="35%" cy="26%" r="72%"><stop offset="0%" stop-color="#f79f95"/><stop offset="52%" stop-color="#de6d67"/><stop offset="100%" stop-color="#9e3e3d"/></radialGradient>' +
        '<linearGradient id="hr-rainbow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8599"/><stop offset="22%" stop-color="#ffbe66"/><stop offset="44%" stop-color="#fff078"/><stop offset="65%" stop-color="#7be8b0"/><stop offset="84%" stop-color="#72ccf7"/><stop offset="100%" stop-color="#c39eff"/></linearGradient>' +
        '<radialGradient id="gw-magic-aura" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/><stop offset="45%" stop-color="#9df2ff" stop-opacity="0.28"/><stop offset="100%" stop-color="#9df2ff" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="gw-magic-leaf" cx="38%" cy="28%" r="72%"><stop offset="0%" stop-color="#d8fff0"/><stop offset="45%" stop-color="#7de3b5"/><stop offset="100%" stop-color="#389882"/></radialGradient>' +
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
        '<linearGradient id="' + p + 'hr-rainbow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8599"/><stop offset="22%" stop-color="#ffbe66"/><stop offset="44%" stop-color="#fff078"/><stop offset="65%" stop-color="#7be8b0"/><stop offset="84%" stop-color="#72ccf7"/><stop offset="100%" stop-color="#c39eff"/></linearGradient>' +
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
      '<g class="garden-tap-obj" data-tap="tree" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" style="cursor:pointer;">' +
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

  // NEW TAPPABLE VILLAGE SURPRISES: Windmill, Wishing Well, Tree Swing, Birdhouse, Sleeping Cat, Bees, Butterflies!
  function windmillSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="windmill" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="48" rx="34" ry="10" fill="url(#gw-shadow)"/>' +
        '<path d="M-20 48 L-12 -18 Q0 -26 12 -18 L20 48 Z" fill="#efe2cd" stroke="#8f7458" stroke-width="2.4"/>' +
        '<path d="M-16 -18 Q0 -44 16 -18 Z" fill="#c96d4e" stroke="#7d3b27" stroke-width="2.4"/>' +
        '<path d="M-7 48 V32 A7 7 0 0 1 7 32 V48 Z" fill="#8f5b3a"/>' +
        '<circle cx="0" cy="-4" r="5" fill="#6b442b"/>' +
        '<g transform="translate(0 -4)">' +
          '<g class="windmill-spin sail-target">' +
            '<rect x="-4" y="-44" width="8" height="40" rx="3" fill="#e8cfa8" stroke="#8f6644" stroke-width="1.8"/>' +
            '<rect x="-4" y="4" width="8" height="40" rx="3" fill="#e8cfa8" stroke="#8f6644" stroke-width="1.8"/>' +
            '<rect x="-44" y="-4" width="40" height="8" rx="3" fill="#e8cfa8" stroke="#8f6644" stroke-width="1.8"/>' +
            '<rect x="4" y="-4" width="40" height="8" rx="3" fill="#e8cfa8" stroke="#8f6644" stroke-width="1.8"/>' +
            '<circle cx="0" cy="0" r="6" fill="#c96d4e" stroke="#6d3a26" stroke-width="2"/>' +
          '</g>' +
        '</g>' +
      '</g>'
    );
  }

  function wishingWellSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="well" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="24" rx="28" ry="9" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="-18" y="-22" width="5" height="32" rx="2" fill="#7c5334"/>' +
          '<rect x="13" y="-22" width="5" height="32" rx="2" fill="#7c5334"/>' +
          '<path d="M-26 -18 L0 -36 L26 -18 Z" fill="#cb7655" stroke="#7d3b27" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<rect x="-19" y="2" width="38" height="22" rx="8" fill="#c4ccc4" stroke="#6f7a72" stroke-width="2.2"/>' +
          '<ellipse cx="0" cy="3" rx="18" ry="6" fill="#63bdd6" stroke="#6f7a72" stroke-width="2"/>' +
          '<g class="bucket-target"><line x1="0" y1="-16" x2="0" y2="1" stroke="#6b4b32" stroke-width="2"/><rect x="-6" y="-8" width="12" height="10" rx="2" fill="#a87549" stroke="#5d3c24" stroke-width="1.6"/></g>' +
        '</g>' +
      '</g>'
    );
  }

  function treeSwingSVG(x, y) {
    return (
      '<g class="garden-tap-obj" data-tap="swing" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="48" rx="34" ry="11" fill="url(#gw-shadow)"/>' +
        // Sturdy wide oak branch supporting swing
        '<path d="M-12 48 Q-10 16 -8 -8 L6 -8 Q8 16 10 48 Z" fill="url(#gw-bark)"/>' +
        '<path d="M4 -8 Q34 -12 44 -4" stroke="#6e4b34" stroke-width="8" stroke-linecap="round" fill="none"/>' +
        '<circle cx="-18" cy="-16" r="24" fill="url(#gw-tree-leaf-alt)"/>' +
        '<circle cx="14" cy="-24" r="30" fill="url(#gw-tree-leaf)"/>' +
        '<circle cx="38" cy="-12" r="20" fill="url(#gw-tree-leaf-alt)"/>' +
        '<ellipse cx="-4" cy="-34" rx="16" ry="9" fill="#e8ffd1" opacity="0.28"/>' +
        // Swinging wooden seat!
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
        '<ellipse cx="0" cy="30" rx="12" ry="4" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="-3" y="-6" width="6" height="36" rx="3" fill="#8b623f"/>' +
          '<rect x="-13" y="-24" width="26" height="22" rx="5" fill="#f2d98d" stroke="#8a6c34" stroke-width="2"/>' +
          '<path d="M-18 -22 L0 -36 L18 -22 Z" fill="#e07b6e" stroke="#8a3e38" stroke-width="2" stroke-linejoin="round"/>' +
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
        '<ellipse cx="0" cy="9" rx="22" ry="7" fill="url(#gw-shadow)"/>' +
        '<ellipse cx="0" cy="6" rx="20" ry="7" fill="#e89c8a" opacity="0.72"/>' +
        '<g class="cat-breathe tap-bounce-target">' +
          '<ellipse cx="-2" cy="1" rx="15" ry="9.5" fill="#f2b270" stroke="#996436" stroke-width="1.8"/>' +
          '<path d="M-12 6 Q-20 8 -18 0" fill="none" stroke="#d9914e" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="10" cy="-2" r="8" fill="#f2b270" stroke="#996436" stroke-width="1.8"/>' +
          '<path d="M4 -8 L7 -14 L10 -8 M11 -8 L15 -14 L17 -7" fill="#f2b270" stroke="#996436" stroke-width="1.4" stroke-linejoin="round"/>' +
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
      return '<g class="sway-soft"><ellipse cx="0" cy="2" rx="11" ry="4" fill="url(#gw-shadow)"/><path d="M0 0 Q-3 -14 0 -28" stroke="#47824d" stroke-width="4.2" stroke-linecap="round" fill="none"/><path d="M-1 -14 Q-13 -16 -14 -7 Q-6 -4 -1 -11 Z" fill="#6cc06d"/><path d="M0 -17 Q12 -20 14 -11 Q6 -7 0 -13 Z" fill="#7dcd76"/><g transform="translate(0 -29)"><circle cx="0" cy="-7.5" r="6.5" fill="' + deepP + '"/><circle cx="7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/><circle cx="4.4" cy="6.2" r="6.5" fill="' + deepP + '"/><circle cx="-4.4" cy="6.2" r="6.5" fill="' + deepP + '"/><circle cx="-7.2" cy="-2.2" r="6.5" fill="' + deepP + '"/><circle cx="0" cy="-6" r="4" fill="' + lightP + '" opacity="0.9"/><circle cx="0" cy="0" r="5" fill="' + center + '"/></g></g>';
    }
    if (type === 'mushroom') {
      var capTop = ['#ffaa99', '#ffd19c', '#f2c8e8'][variant] || '#ffaa99';
      var capBot = ['#c95347', '#d87a40', '#ab659b'][variant] || '#c95347';
      return '<g><ellipse cx="0" cy="2" rx="14" ry="5" fill="url(#gw-shadow)"/><path d="M-7 1 Q-6 -12 -4 -17 L4 -17 Q6 -12 7 1 Q0 4 -7 1 Z" fill="#f7ecda"/><ellipse cx="0" cy="-13" rx="14" ry="4.5" fill="#e3cfae"/><path d="M-18 -13 C-19 -33 19 -33 18 -13 Q0 -7 -18 -13 Z" fill="' + capBot + '"/><path d="M-16 -15 C-15 -31 12 -31 12 -18 Q-4 -10 -16 -15 Z" fill="' + capTop + '" opacity="0.75"/><circle cx="-7" cy="-18" r="2.9" fill="#fff9f0"/><circle cx="6" cy="-23" r="2.6" fill="#fff9f0"/></g>';
    }
    var glass = ['#ffe084', '#a8f7dc', '#ffc499'][variant] || '#ffe084';
    var haloUrl = ['url(#gw-glow-amber)', 'url(#gw-glow-mint)', 'url(#gw-glow-peach)'][variant] || 'url(#gw-glow-amber)';
    return '<g><ellipse cx="0" cy="3" rx="12" ry="4.5" fill="url(#gw-shadow)"/><path d="M0 2 L0 -34 Q0 -41 8 -39 L12 -36" stroke="#6c503d" stroke-width="4" fill="none" stroke-linecap="round"/><circle class="lantern-halo" cx="12" cy="-23" r="28" fill="' + haloUrl + '"/><g class="lantern-swing"><path d="M12 -36 L12 -31" stroke="#6c503d" stroke-width="2.2"/><rect x="5" y="-31" width="14" height="16" rx="6" fill="' + glass + '" stroke="#6f533e" stroke-width="1.8"/><rect x="8" y="-27" width="8" height="8" rx="4" fill="#fffef0" opacity="0.92"/></g></g>';
  }

  function potteryHutSVG(isNight) {
    return (
      '<g class="garden-tap-obj" data-tap="home" transform="translate(' + POTTERY_POS.x + ' ' + POTTERY_POS.y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="64" rx="90" ry="20" fill="url(#gw-shadow)"/>' +
        '<g class="tap-bounce-target">' +
          '<rect x="42" y="-54" width="22" height="56" rx="6" fill="#b46a49" stroke="#6e3e29" stroke-width="2.6"/>' +
          '<rect x="38" y="-60" width="30" height="10" rx="4" fill="#c97b55" stroke="#6e3e29" stroke-width="2.4"/>' +
          '<circle class="float-slow" cx="53" cy="-74" r="9" fill="#fff5e8" opacity="0.58"/>' +
          '<rect x="-70" y="-12" width="140" height="76" rx="22" fill="#f0d9bc" stroke="#9e7652" stroke-width="2.8"/>' +
          '<path d="M-88 -4 C-82 -64 82 -64 88 -4 Q0 14 -88 -4 Z" fill="#cb6d4e" stroke="#7d3b27" stroke-width="3"/>' +
          '<ellipse cx="-30" cy="-32" rx="26" ry="10" fill="#ffd8c4" opacity="0.3" transform="rotate(-16 -30 -32)"/>' +
          '<circle cx="38" cy="24" r="22" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.92' : '0.45') + '"/>' +
          '<path d="M24 36 V20 A14 14 0 0 1 52 20 V36 Z" fill="#ffcf6e" stroke="#7a462b" stroke-width="2.4"/>' +
          '<path d="M-30 63 V26 A21 21 0 0 1 12 26 V63 Z" fill="#8f5a38" stroke="#593520" stroke-width="2.6"/>' +
          '<circle cx="2" cy="40" r="3.4" fill="#ffe17d"/>' +
          '<g transform="translate(-50 10)"><g class="wheel-spin-mini"><circle cx="0" cy="6" r="12" fill="#e6be8c" stroke="#754c2e" stroke-width="2.2"/><circle cx="0" cy="6" r="4" fill="#c96d4e"/></g></g>' +
        '</g>' +
      '</g>'
    );
  }

  function hotAirBalloonSVG(x, y, isNight) {
    return (
      '<g class="garden-tap-obj" data-tap="balloon" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="44" rx="28" ry="8" fill="url(#gw-shadow)"/>' +
        // Tether rope anchored to a cute little wooden mooring post
        '<line x1="-18" y1="32" x2="-12" y2="10" stroke="#8a6544" stroke-width="1.8" opacity="0.78"/>' +
        '<rect x="-22" y="29" width="7" height="14" rx="3" fill="#7d5333" stroke="#54361f" stroke-width="1.4"/>' +
        '<g class="float-slow tap-bounce-target">' +
          // Soft evening burner glow
          '<circle cx="0" cy="3" r="14" fill="url(#gw-glow-amber)" opacity="' + (isNight ? '0.9' : '0.42') + '"/>' +
          // Basket ropes
          '<line x1="-9" y1="0" x2="-11" y2="14" stroke="#7d5a3b" stroke-width="1.8"/>' +
          '<line x1="9" y1="0" x2="11" y2="14" stroke="#7d5a3b" stroke-width="1.8"/>' +
          // Cozy woven wicker basket
          '<rect x="-15" y="13" width="30" height="17" rx="5" fill="#d89d60" stroke="#7c4e2a" stroke-width="2.2"/>' +
          '<line x1="-14" y1="20" x2="14" y2="20" stroke="#8e5a32" stroke-width="1.6" opacity="0.7"/>' +
          '<line x1="-14" y1="25" x2="14" y2="25" stroke="#8e5a32" stroke-width="1.6" opacity="0.7"/>' +
          '<rect x="-16" y="11" width="32" height="5" rx="2.5" fill="#b97b45" stroke="#6f4323" stroke-width="1.6"/>' +
          // Burner flame peep
          '<ellipse cx="0" cy="6" rx="3.4" ry="5" fill="#ffcf63"/>' +
          // Rounded colorful 2.5D balloon envelope (rainbow pastel panels!)
          '<path d="M-12 2 C-34 -16 -36 -56 0 -64 C36 -56 34 -16 12 2 Z" fill="#ff8f8f" stroke="#994246" stroke-width="2.3" stroke-linejoin="round"/>' +
          '<path d="M-8 2 C-20 -18 -20 -55 0 -64 C20 -55 20 -18 8 2 Z" fill="#ffe17d" opacity="0.95"/>' +
          '<path d="M-4 2 C-8 -20 -8 -56 0 -64 C8 -56 8 -20 4 2 Z" fill="#77d8f2" opacity="0.95"/>' +
          // Scalloped cream garland ribbon across middle
          '<path d="M-29 -28 Q-14 -20 0 -27 Q14 -20 29 -28" fill="none" stroke="#fff9e8" stroke-width="3" stroke-linecap="round"/>' +
          // Glossy curved highlight
          '<ellipse cx="-14" cy="-42" rx="7" ry="12" fill="#ffffff" opacity="0.34" transform="rotate(18 -14 -42)"/>' +
          // Bottom brass ring collar
          '<rect x="-12" y="-1" width="24" height="5" rx="2.5" fill="#d9a15d" stroke="#784f2b" stroke-width="1.5"/>' +
        '</g>' +
      '</g>'
    );
  }

  // Beautiful glowing Magic Tree that grows bigger & brighter at each reward milestone (0..5)
  function magicTreeSVG(x, y, state, isNight) {
    var drops = (state && state.glowDrops) || 0;
    var stage = global.GlowState.getTreeStage(drops);
    var sc = [0.76, 0.84, 0.92, 1.00, 1.08, 1.16][stage] || 0.76;
    var auraR = [44, 56, 68, 82, 96, 114][stage] || 44;
    var auraOp = (isNight ? [0.55, 0.68, 0.80, 0.90, 0.96, 1.0] : [0.28, 0.40, 0.52, 0.65, 0.78, 0.92])[stage] || 0.3;

    var ornaments = '';
    if (stage >= 1) {
      // Stage 1 (5 drops): First golden glowing dewdrops
      ornaments +=
        '<circle cx="-18" cy="-8" r="4.2" fill="#ffe878"/>' +
        '<circle cx="16" cy="-12" r="4.0" fill="#ffe878"/>';
    }
    if (stage >= 2) {
      // Stage 2 (10 drops): Rainbow blossoms
      ornaments +=
        '<circle cx="-24" cy="-22" r="5" fill="#ffa3b8"/>' +
        '<circle cx="-4" cy="-34" r="5.5" fill="#fff094"/>' +
        '<circle cx="20" cy="-26" r="5" fill="#92e6ff"/>' +
        '<circle cx="4" cy="-14" r="4.5" fill="#c79eff"/>';
    }
    if (stage >= 3) {
      // Stage 3 (20 drops): Starry galaxy sparkles around crown
      ornaments +=
        '<circle class="twinkle" cx="-36" cy="-28" r="3" fill="#fff7cc"/>' +
        '<circle class="twinkle" style="animation-delay:0.8s" cx="34" cy="-34" r="3.2" fill="#b8e8ff"/>' +
        '<circle class="twinkle" style="animation-delay:1.5s" cx="0" cy="-48" r="3.4" fill="#ffe0ff"/>';
    }
    if (stage >= 4) {
      // Stage 4 (30 drops): Radiant orbiting golden fireflies
      ornaments +=
        '<circle class="firefly" cx="-44" cy="-8" r="4" fill="#ffe680"/>' +
        '<circle class="firefly" style="animation-delay:1.3s" cx="42" cy="-14" r="4" fill="#ffe680"/>' +
        '<circle class="firefly" style="animation-delay:2.2s" cx="-22" cy="-50" r="3.6" fill="#fff5b8"/>';
    }
    if (stage >= 5) {
      // Stage 5 (45 drops): Hanging glowing festival lantern charms!
      ornaments +=
        '<g class="lantern-swing"><line x1="-26" y1="-2" x2="-26" y2="8" stroke="#855a30" stroke-width="1.6"/><rect x="-31" y="8" width="10" height="12" rx="4.5" fill="#ffcf6e" stroke="#8f4c24" stroke-width="1.4"/></g>' +
        '<g class="lantern-swing" style="animation-delay:1.2s"><line x1="28" y1="-4" x2="28" y2="6" stroke="#855a30" stroke-width="1.6"/><rect x="23" y="6" width="10" height="12" rx="4.5" fill="#ffaa80" stroke="#8f4c24" stroke-width="1.4"/></g>';
    }

    var trunkStroke = stage >= 4 ? '#f5cf7a' : '#5e3d28';
    return (
      '<g id="magic-tree-node" class="garden-tap-obj" data-tap="magictree" transform="translate(' + x + ' ' + y + ')" style="cursor:pointer;">' +
        '<ellipse cx="0" cy="40" rx="' + (38 * sc).toFixed(1) + '" ry="12" fill="url(#gw-shadow)"/>' +
        '<circle class="magic-aura-pulse" cx="0" cy="-14" r="' + auraR + '" fill="url(#gw-magic-aura)" opacity="' + auraOp + '"/>' +
        '<g class="tap-bounce-target" transform="translate(0 38) scale(' + sc.toFixed(3) + ') translate(0 -38)">' +
          // Graceful curved ivory-brown trunk
          '<path d="M-11 40 Q-8 14 -6 -6 L6 -6 Q8 14 11 40 Q0 44 -11 40 Z" fill="url(#gw-bark)" stroke="' + trunkStroke + '" stroke-width="1.6"/>' +
          // Little glowing heart hollow inside trunk
          '<ellipse cx="0" cy="18" rx="4.5" ry="6" fill="#fff2b0" opacity="' + (0.45 + stage * 0.1).toFixed(2) + '"/>' +
          // Lush layered magical crown
          '<circle cx="-22" cy="-6" r="24" fill="url(#gw-magic-leaf)"/>' +
          '<circle cx="22" cy="-6" r="23" fill="url(#gw-magic-leaf)"/>' +
          '<circle cx="0" cy="-24" r="31" fill="url(#gw-magic-leaf)"/>' +
          '<ellipse cx="-10" cy="-35" rx="16" ry="9" fill="#f0fffa" opacity="0.42" transform="rotate(-18 -10 -35)"/>' +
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
      out +=
        '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')">' +
          '<g class="festival-float" style="animation-delay:' + c[3] + '">' +
            '<circle cx="0" cy="0" r="30" fill="url(#gw-glow-amber)" opacity="0.72"/>' +
            '<rect x="-10" y="-14" width="20" height="24" rx="8" fill="' + c[4] + '" stroke="#9e572b" stroke-width="1.6"/>' +
            '<rect x="-5" y="-6" width="10" height="10" rx="5" fill="#fffbe0" opacity="0.92"/>' +
          '</g>' +
        '</g>';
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
    var stars = hasGalaxy
      ? '<circle cx="-3" cy="' + (-h * 0.4).toFixed(1) + '" r="1.2" fill="#fff5b8"/><circle cx="3" cy="' + (-h * 0.65).toFixed(1) + '" r="1" fill="#c8f0ff"/>'
      : '';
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
        '<ellipse cx="0" cy="40" rx="88" ry="11" fill="url(#gw-shadow)"/>' +
        '<rect x="-86" y="-22" width="9" height="62" rx="4" fill="#7a5134" stroke="#4f321e" stroke-width="1.8"/>' +
        '<rect x="77" y="-22" width="9" height="62" rx="4" fill="#7a5134" stroke="#4f321e" stroke-width="1.8"/>' +
        '<rect x="-90" y="-12" width="180" height="9" rx="4" fill="#c99361" stroke="#6d472c" stroke-width="1.8"/>' +
        '<rect x="-90" y="26" width="180" height="9" rx="4" fill="#b88352" stroke="#6d472c" stroke-width="1.8"/>' +
        potsHTML +
      '</g>'
    );
  }

  function visitorSVG(type, hasSuitcase) {
    var suitcase = hasSuitcase
      ? '<g transform="translate(31 15)"><ellipse cx="0" cy="18" rx="12" ry="4" fill="rgba(20,40,30,0.22)"/><path d="M-5 -2 Q-5 -10 0 -10 Q5 -10 5 -2" fill="none" stroke="#6d482d" stroke-width="3"/><rect x="-13" y="-2" width="26" height="19" rx="5" fill="#dd9560" stroke="#7c5031" stroke-width="2"/><rect x="-6" y="-2" width="3" height="19" fill="#f7e0b2"/><rect x="3" y="-2" width="3" height="19" fill="#f7e0b2"/><circle cx="7.5" cy="9" r="2.3" fill="#ffe17d"/></g>'
      : '';
    if (type === 'snail') return '<svg viewBox="-48 -46 102 88"><ellipse cx="-4" cy="31" rx="30" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-30 28 Q-20 12 2 14 Q16 15 20 7 Q24 1 29 7 Q31 18 22 29 Z" fill="#f7e2be" stroke="#9b7a54" stroke-width="2"/><line x1="21" y1="6" x2="27" y2="-9" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/><line x1="14" y1="8" x2="17" y2="-7" stroke="#9b7a54" stroke-width="3.2" stroke-linecap="round"/><circle cx="27" cy="-10" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/><circle cx="17" cy="-8" r="4.5" fill="#fffdf6" stroke="#9b7a54" stroke-width="1.6"/><circle cx="28" cy="-10" r="2" fill="#322722"/><circle cx="18" cy="-8" r="2" fill="#322722"/><circle cx="-8" cy="3" r="23" fill="#b96d3f" stroke="#7d4829" stroke-width="2.2"/><circle cx="-10" cy="1" r="20" fill="#eba771"/><path d="M-9 2 m-13 0 a13 13 0 1 1 26 0 a9 9 0 1 1 -18 0 a5 5 0 1 1 10 0" fill="none" stroke="#9f5830" stroke-width="3.2" stroke-linecap="round"/>' + suitcase + '</svg>';
    if (type === 'ladybird') return '<svg viewBox="-48 -46 102 88"><ellipse cx="-2" cy="31" rx="27" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-16 24 L-22 30 M0 25 L-2 31 M14 23 L20 29" stroke="#362e34" stroke-width="3.2" stroke-linecap="round"/><circle cx="14" cy="4" r="12.5" fill="#463d46"/><path d="M16 -7 Q21 -17 26 -14 M11 -7 Q10 -17 4 -15" fill="none" stroke="#362e34" stroke-width="2.5"/><circle cx="19" cy="2" r="3.2" fill="#fff"/><circle cx="20" cy="2" r="1.6" fill="#201c1e"/><path d="M-25 22 C-29 -12 15 -18 15 22 Z" fill="#c73f45" stroke="#85272b" stroke-width="2"/><path d="M-22 16 C-24 -9 10 -14 12 15 Q-8 10 -22 16 Z" fill="#f06f6b"/><circle cx="-13" cy="6" r="3.8" fill="#3a3239"/><circle cx="-2" cy="-2" r="3.6" fill="#3a3239"/><circle cx="-1" cy="13" r="3.1" fill="#3a3239"/>' + suitcase + '</svg>';
    return '<svg viewBox="-48 -46 102 88"><ellipse cx="-2" cy="31" rx="28" ry="7" fill="rgba(18,38,28,0.24)"/><path d="M-30 22 L-32 8 L-24 1 L-24 -10 L-13 -11 L-8 -21 L2 -15 L11 -20 L16 -7 L20 10 L14 27 Z" fill="#6f4c34" stroke="#4f3524" stroke-width="2"/><ellipse cx="6" cy="14" rx="19" ry="15.5" fill="#f7e3c6" stroke="#a6815c" stroke-width="1.8"/><circle cx="2" cy="-1" r="5" fill="#dfb98d"/><circle cx="23" cy="12" r="3.8" fill="#3a2a21"/><circle cx="14" cy="9" r="2.8" fill="#32241c"/><circle cx="13" cy="16.5" r="3.1" fill="#f29ea6" opacity="0.7"/>' + suitcase + '</svg>';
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
    var out = '<svg viewBox="-110 -96 220 214">' + defsHTML + '<ellipse cx="0" cy="96" rx="80" ry="18" fill="url(#' + shadowId + ')"/>';
    if (typeof cfg.walls === 'number') out += wrapPart('walls', 0, -4, housePartSVG('walls', cfg.walls, pf));
    else out += '<rect x="-64" y="0" width="128" height="92" rx="23" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.72)" stroke-width="3" stroke-dasharray="8 7"/>';
    if (typeof cfg.door === 'number') out += wrapPart('door', -8, 52, housePartSVG('door', cfg.door, pf));
    if (isNight && typeof cfg.walls === 'number') out += '<circle cx="39" cy="34" r="26" fill="url(#' + glowId + ')" opacity="0.52"/>';
    if (typeof cfg.roof === 'number') out += wrapPart('roof', 0, 4, housePartSVG('roof', cfg.roof, pf));
    else out += '<path d="M-80 6 C-76 -54 76 -54 80 6 Z" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.68)" stroke-width="3" stroke-dasharray="8 7"/>';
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

  // Single uniform non-stretched village world (pan 2D + pinch to zoom!)
  function renderGardenScene(container, state, isNight) {
    var defs = sharedDefs(isNight);

    var skyOrb = isNight
      ? '<g transform="translate(1060 96)"><g class="float-slow"><circle cx="0" cy="0" r="82" fill="url(#gw-orb-halo)"/><circle cx="0" cy="0" r="28" fill="#fff4c4"/><circle cx="11" cy="-7" r="24" fill="#213457"/></g></g>' +
        '<circle class="twinkle" cx="220" cy="64" r="2.2" fill="#fff8dc"/><circle class="twinkle" style="animation-delay:0.9s" cx="460" cy="82" r="2.0" fill="#fff8dc"/>' +
        '<circle class="twinkle" style="animation-delay:1.5s" cx="780" cy="54" r="2.3" fill="#fff8dc"/><circle class="twinkle" style="animation-delay:0.4s" cx="1260" cy="76" r="2.0" fill="#fff8dc"/>'
      : '<g transform="translate(1060 98)"><g class="float-slow"><circle cx="0" cy="0" r="86" fill="url(#gw-orb-halo)"/><circle cx="0" cy="0" r="28" fill="#ffeb8a"/></g></g>' +
        '<g transform="translate(310 108)"><g class="cloud-drift" opacity="0.88"><ellipse cx="0" cy="0" rx="44" ry="18" fill="#fffef9"/><circle cx="-18" cy="-12" r="20" fill="#fffef9"/><circle cx="14" cy="-14" r="22" fill="#fffef9"/></g></g>' +
        '<g transform="translate(760 90)"><g class="cloud-drift" style="animation-delay:4s" opacity="0.84"><ellipse cx="0" cy="0" rx="38" ry="15" fill="#fffef9"/><circle cx="-14" cy="-10" r="16" fill="#fffef9"/><circle cx="12" cy="-12" r="19" fill="#fffef9"/></g></g>';

    var homesHTML = '';
    var visitors = ['snail', 'ladybird', 'hedgehog'];
    for (var v = 0; v < visitors.length; v++) {
      var vName = visitors[v], cfg = state.homes[vName];
      if (!cfg) continue;
      var hs = HOME_SLOTS[vName], rs = RESIDENT_SLOTS[vName];
      homesHTML +=
        '<g class="garden-tap-obj" data-tap="home" transform="translate(' + (hs.x - 45 * hs.s) + ' ' + (hs.y - 48 * hs.s) + ') scale(' + hs.s + ')" style="cursor:pointer;"><g class="tap-bounce-target" transform="translate(45 48)">' +
          buildHouseSVG(cfg, isNight, null, true).replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') +
        '</g></g>' +
        '<g class="garden-tap-obj" data-tap="visitor" transform="translate(' + rs.x + ' ' + rs.y + ') scale(' + rs.s + ')" style="cursor:pointer;"><g class="bob-gentle tap-bounce-target">' +
          visitorSVG(vName, false).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
        '</g></g>';
    }

    var nextVisitor = global.GlowState.getNextVisitor(state);
    var plotHTML = nextVisitor
      ? '<g class="garden-tap-obj" data-tap="visitor" transform="translate(' + PLOT_POS.x + ' ' + PLOT_POS.y + ')" style="cursor:pointer;">' +
          '<ellipse cx="0" cy="18" rx="64" ry="24" fill="' + (isNight ? '#355c4e' : '#9ed47e') + '" stroke="' + (isNight ? '#75a690' : '#f2e8c2') + '" stroke-width="3" stroke-dasharray="9 7"/>' +
          '<g transform="translate(-30 -22) scale(0.76)"><g class="bob-gentle tap-bounce-target">' + visitorSVG(nextVisitor, true).replace(/<svg[^>]*>/, '').replace('</svg>', '') + '</g></g>' +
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
          // Sky & hills
          '<rect x="0" y="0" width="' + WORLD_W + '" height="420" fill="url(#gw-sky)"/>' +
          skyOrb +
          '<path d="M-30 248 Q200 156 440 226 Q720 140 990 222 Q1220 158 1470 230 L1470 720 L-30 720 Z" fill="url(#gw-hill-far)"/>' +
          '<path d="M-30 288 Q240 218 490 274 Q740 198 1000 270 Q1240 216 1470 284 L1470 720 L-30 720 Z" fill="url(#gw-hill-mid)"/>' +
          // Continuous lush meadow ground
          '<path d="M-30 326 Q240 282 520 310 Q720 272 940 312 Q1200 282 1470 320 L1470 760 L-30 760 Z" fill="url(#gw-meadow)"/>' +
          // Stream winding down from upper hill right into the Pond!
          '<path d="M720 202 Q682 252 740 296 Q764 328 720 356" stroke="url(#gw-stream)" stroke-width="34" stroke-linecap="round" fill="none"/>' +
          '<path d="M720 208 Q686 252 738 296 Q758 326 720 352" stroke="#e8fcff" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.55" stroke-dasharray="14 14"/>' +
          // Cozy cobbled paths connecting village <-> pond <-> bridge <-> pottery yard
          '<path d="M326 520 Q480 468 620 456 Q720 492 840 456 Q1000 442 1126 468" stroke="url(#gw-path)" stroke-width="30" stroke-linecap="round" fill="none" opacity="0.62"/>' +
          '<path d="M580 398 Q720 364 860 398" stroke="url(#gw-path)" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.48"/>' +
          // Charming arching wooden footbridge over the stream!
          '<g transform="translate(720 322)">' +
            '<path d="M-38 8 Q0 -18 38 8" stroke="#6c4529" stroke-width="10" stroke-linecap="round" fill="none"/>' +
            '<path d="M-36 6 Q0 -18 36 6" stroke="#c9935f" stroke-width="6" stroke-linecap="round" fill="none"/>' +
            '<path d="M-36 -8 Q0 -30 36 -8" stroke="#8f5d38" stroke-width="3" fill="none"/>' +
            '<line x1="-26" y1="0" x2="-26" y2="-12" stroke="#7c4f2e" stroke-width="3"/>' +
            '<line x1="0" y1="-8" x2="0" y2="-20" stroke="#7c4f2e" stroke-width="3"/>' +
            '<line x1="26" y1="0" x2="26" y2="-12" stroke="#7c4f2e" stroke-width="3"/>' +
          '</g>' +
          // Cozy village picket fence
          '<g transform="translate(152 356)" opacity="0.92"><rect x="0" y="-14" width="7" height="22" rx="3" fill="url(#gw-bark)"/><rect x="24" y="-16" width="7" height="24" rx="3" fill="url(#gw-bark)"/><rect x="48" y="-13" width="7" height="21" rx="3" fill="url(#gw-bark)"/><rect x="-4" y="-10" width="64" height="4.5" rx="2" fill="#b9865b"/><rect x="-4" y="-2" width="64" height="4.5" rx="2" fill="#a8754b"/></g>' +
          // Framing trees (uniformly scaled — left tree shifted so Magic Tree has center stage!)
          treeSVG(110, 294, 0.94, false) + treeSVG(440, 266, 0.88, true) + treeSVG(894, 288, 0.92, false) + treeSVG(1338, 292, 1.02, true) +
          treeSVG(100, 526, 0.88, true) + treeSVG(1366, 560, 0.94, false) +
          // CENTER: Pond
          '<g transform="translate(' + POND_POS.x + ' ' + POND_POS.y + ')">' +
            '<ellipse cx="0" cy="14" rx="132" ry="76" fill="url(#gw-shadow)"/>' +
            '<ellipse cx="0" cy="8" rx="124" ry="68" fill="url(#gw-stone-rim)"/>' +
            '<ellipse cx="0" cy="4" rx="112" ry="59" fill="url(#gw-water)"/>' +
            '<ellipse class="shimmer-ring" cx="-22" cy="-2" rx="32" ry="15" fill="none" stroke="#f0fdff" stroke-width="2" opacity="0.5"/>' +
            '<g transform="translate(-48 12)"><g class="bob-gentle"><ellipse cx="0" cy="0" rx="17" ry="9.5" fill="#5fb46b"/><path d="M0 0 L17 -3 L15 5 Z" fill="' + (isNight ? '#2a5e80' : '#4faec6') + '"/></g></g>' +
            '<g transform="translate(48 -10)"><g class="bob-gentle" style="animation-delay:1.2s"><ellipse cx="0" cy="0" rx="15" ry="8.5" fill="#68bf71"/><circle cx="1" cy="-4" r="5.5" fill="#f79ec0"/><circle cx="1" cy="-5" r="2.6" fill="#ffe17d"/></g></g>' +
            '<g transform="translate(-4 22)"><ellipse cx="0" cy="0" rx="10" ry="4.5" fill="#f9a45c"/><circle cx="6.5" cy="0" r="1.4" fill="#4f2d18"/></g>' +
          '</g>' +
          // Glowing Magic Tree connecting all 4 games!
          magicTreeSVG(MAGIC_TREE_POS.x, MAGIC_TREE_POS.y, state, isNight) +
          // Homes, plot, pottery hut & shelf
          homesHTML + plotHTML + potteryHutSVG(isNight) + potShelfSVG(state.pots) +
          // Hot-air balloon entrance to Sky Marble Path!
          hotAirBalloonSVG(BALLOON_POS.x, BALLOON_POS.y, isNight) +
          // NEW TAPPABLE VILLAGE SURPRISES!
          wishingWellSVG(224, 488) +
          birdhouseSVG(546, 392) +
          sleepingCatSVG(368, 434) +
          windmillSVG(1268, 326) +
          treeSwingSVG(966, 328) +
          // Decorations + buzzing bees + butterflies
          decosHTML +
          beeSVG(642, 492, '0s') + beeSVG(1002, 496, '1.6s') +
          butterflySVG(598, 378, '#ffd4e5', '0.4s') + butterflySVG(854, 412, '#ffe999', '2.1s') +
          // Floating Night Lantern Festival sky lanterns (unlocked at 45 drops!)
          (state.festivalOn && global.GlowState.hasReward(state, 'festival') ? festivalLanternsSVG() : '') +
        '</svg>' +

        '<button id="hotspot-pond" class="world-pill-btn" style="left:' + (POND_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POND_POS.y + 66) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Pond Ripples"><span>Pond</span></button>' +
        '<button id="hotspot-homes" class="world-pill-btn" style="left:' + (PLOT_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((PLOT_POS.y + 38) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Visitor Homes"><span id="homes-pill-label">' + (global.GlowState.allHomesBuilt(state) ? 'Homes' : 'Build home') + '</span></button>' +
        '<button id="hotspot-pottery" class="world-pill-btn" style="left:' + (POTTERY_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((POTTERY_POS.y + 68) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Magic Pottery Wheel"><span>Pottery</span></button>' +
        '<button id="hotspot-sky" class="world-pill-btn" style="left:' + (BALLOON_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((BALLOON_POS.y + 42) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Sky Marble Path"><span>Sky Path</span></button>' +
        '<button id="hotspot-tree" class="world-pill-btn tree-pill-btn" style="left:' + (MAGIC_TREE_POS.x / WORLD_W * 100).toFixed(2) + '%;top:' + ((MAGIC_TREE_POS.y + 34) / WORLD_H * 100).toFixed(2) + '%;" type="button" aria-label="Open Magic Tree"><span>✦ ' + ((state && state.glowDrops) || 0) + '</span></button>' +

        '<div id="garden-fx" class="garden-fx" aria-hidden="true"></div>' +
      '</div>';
  }

  function renderHomesBackdrop(container, isNight) {
    if (!container) return;
    var hbDefs =
      '<defs>' +
        '<linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#172643"/><stop offset="50%" stop-color="#29436b"/><stop offset="100%" stop-color="#587490"/>' : '<stop offset="0%" stop-color="#72c2ec"/><stop offset="48%" stop-color="#b4e2f4"/><stop offset="100%" stop-color="#f7f1d5"/>') +
        '</linearGradient>' +
        '<radialGradient id="hb-orb" cx="50%" cy="50%" r="50%">' +
          (isNight ? '<stop offset="0%" stop-color="#fff0b8" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffe08f" stop-opacity="0"/>' : '<stop offset="0%" stop-color="#fff5b8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe285" stop-opacity="0"/>') +
        '</radialGradient>' +
        '<linearGradient id="hb-hill-far" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#355966"/><stop offset="100%" stop-color="#25424b"/>' : '<stop offset="0%" stop-color="#9ad0a8"/><stop offset="100%" stop-color="#74b587"/>') +
        '</linearGradient>' +
        '<linearGradient id="hb-meadow" x1="0" y1="0" x2="0" y2="1">' +
          (isNight ? '<stop offset="0%" stop-color="#2a5146"/><stop offset="100%" stop-color="#18302c"/>' : '<stop offset="0%" stop-color="#85cc6e"/><stop offset="100%" stop-color="#4e904d"/>') +
        '</linearGradient>' +
      '</defs>';
    var orb = isNight
      ? '<g transform="translate(220 96)"><circle cx="0" cy="0" r="64" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="#fff3c2"/><circle cx="9" cy="-6" r="20" fill="#213457"/></g>'
      : '<g transform="translate(220 96)"><circle cx="0" cy="0" r="68" fill="url(#hb-orb)"/><circle cx="0" cy="0" r="24" fill="#ffea85"/></g>';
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
