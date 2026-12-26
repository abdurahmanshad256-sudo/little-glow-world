/* Hand-drawn inline SVG art for Little Glow World — zero external images */
(function (global) {
  'use strict';

  // 20 curated garden slots around the pond & hills so decorations frame homes nicely
  var DECORATION_SLOTS = [
    { x: 34,  y: 382, s: 0.9  },
    { x: 122, y: 346, s: 0.85 },
    { x: 168, y: 332, s: 0.82 },
    { x: 214, y: 332, s: 0.82 },
    { x: 326, y: 386, s: 0.9  },
    { x: 34,  y: 446, s: 0.96 },
    { x: 328, y: 448, s: 0.98 },
    { x: 46,  y: 516, s: 1.0  },
    { x: 322, y: 518, s: 1.02 },
    { x: 184, y: 572, s: 0.96 },
    { x: 326, y: 604, s: 1.02 },
    { x: 204, y: 644, s: 1.04 },
    { x: 298, y: 662, s: 1.06 },
    { x: 34,  y: 662, s: 1.0  },
    { x: 180, y: 696, s: 1.06 },
    { x: 248, y: 706, s: 1.08 },
    { x: 324, y: 702, s: 1.06 },
    { x: 122, y: 716, s: 1.04 },
    { x: 56,  y: 712, s: 1.06 },
    { x: 164, y: 368, s: 0.86 }
  ];

  // Spots where the 3 finished visitor homes live forever in the garden (clear of the waiting plot!)
  var HOME_SLOTS = {
    snail:    { x: 266, y: 590, s: 0.42 },
    ladybird: { x: 80,  y: 342, s: 0.36 },
    hedgehog: { x: 274, y: 344, s: 0.38 }
  };

  function decorationSVG(type, variant) {
    if (type === 'flower') {
      var petals = ['#f9a9c4', '#ffe17d', '#c7b8f8'][variant] || '#f9a9c4';
      var center = ['#fff3b0', '#f09c5a', '#fff6d6'][variant] || '#fff3b0';
      return (
        '<g class="sway-soft">' +
          '<path d="M0 0 Q-2 -14 0 -26" stroke="#53915a" stroke-width="4" stroke-linecap="round" fill="none"/>' +
          '<ellipse cx="-7" cy="-10" rx="6" ry="3.5" transform="rotate(-28 -7 -10)" fill="#6cb46f"/>' +
          '<ellipse cx="7" cy="-12" rx="6" ry="3.5" transform="rotate(28 7 -12)" fill="#6cb46f"/>' +
          '<g transform="translate(0 -27)">' +
            '<circle cx="0" cy="-7" r="6" fill="' + petals + '"/>' +
            '<circle cx="6.5" cy="-2" r="6" fill="' + petals + '"/>' +
            '<circle cx="4" cy="5.5" r="6" fill="' + petals + '"/>' +
            '<circle cx="-4" cy="5.5" r="6" fill="' + petals + '"/>' +
            '<circle cx="-6.5" cy="-2" r="6" fill="' + petals + '"/>' +
            '<circle cx="0" cy="0" r="4.5" fill="' + center + '"/>' +
          '</g>' +
        '</g>'
      );
    }
    if (type === 'mushroom') {
      var caps = ['#e57c6c', '#efaa76', '#d8a7c7'][variant] || '#e57c6c';
      return (
        '<g>' +
          '<ellipse cx="0" cy="1" rx="11" ry="3.5" fill="rgba(20,40,30,0.18)"/>' +
          '<path d="M-6 0 Q-5 -12 -3 -16 L3 -16 Q5 -12 6 0 Z" fill="#f7eedd"/>' +
          '<path d="M-16 -14 C-16 -30 16 -30 16 -14 Q0 -9 -16 -14 Z" fill="' + caps + '"/>' +
          '<circle cx="-6" cy="-20" r="2.7" fill="#fff7ec" opacity="0.9"/>' +
          '<circle cx="5" cy="-22" r="2.2" fill="#fff7ec" opacity="0.9"/>' +
          '<circle cx="1" cy="-16" r="1.8" fill="#fff7ec" opacity="0.85"/>' +
        '</g>'
      );
    }
    // Lantern
    var glows = ['#ffd479', '#9ef0d6', '#ffb98c'][variant] || '#ffd479';
    return (
      '<g>' +
        '<ellipse cx="0" cy="2" rx="9" ry="3" fill="rgba(20,40,30,0.2)"/>' +
        '<path d="M0 1 L0 -32 Q0 -38 7 -36 L10 -34" stroke="#6c5848" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
        '<circle class="lantern-halo" cx="10" cy="-23" r="22" fill="' + glows + '" opacity="0.55"/>' +
        '<path d="M10 -34 L10 -30" stroke="#6c5848" stroke-width="2"/>' +
        '<rect x="4" y="-30" width="12" height="14" rx="5" fill="' + glows + '" stroke="#7d644d" stroke-width="1.6"/>' +
        '<rect x="6" y="-26" width="8" height="6" rx="3" fill="#fff8de" opacity="0.88"/>' +
        '<rect x="5" y="-31" width="10" height="3" rx="1.5" fill="#7d644d"/>' +
        '<rect x="5" y="-17" width="10" height="2.6" rx="1.2" fill="#7d644d"/>' +
      '</g>'
    );
  }

  function visitorSVG(type, hasSuitcase) {
    var suitcase = hasSuitcase
      ? '<g transform="translate(30 16)">' +
          '<path d="M-5 -2 Q-5 -9 0 -9 Q5 -9 5 -2" fill="none" stroke="#805b3c" stroke-width="2.6"/>' +
          '<rect x="-12" y="-2" width="24" height="18" rx="4" fill="#d99766" stroke="#805b3c" stroke-width="2"/>' +
          '<rect x="-5" y="-2" width="2.6" height="18" fill="#f3d8a8"/>' +
          '<rect x="2.4" y="-2" width="2.6" height="18" fill="#f3d8a8"/>' +
          '<circle cx="7" cy="9" r="2.2" fill="#f9d26b"/>' +
        '</g>'
      : '';

    if (type === 'snail') {
      return (
        '<svg viewBox="-46 -46 98 86" aria-label="Snail">' +
          '<ellipse cx="-4" cy="30" rx="28" ry="6" fill="rgba(20,40,30,0.18)"/>' +
          // Body
          '<path d="M-28 28 Q-20 14 2 16 Q16 16 20 8 Q24 2 28 8 Q30 18 22 28 Z" fill="#f5deb9" stroke="#9e7f5a" stroke-width="2"/>' +
          // Eye stalks
          '<line x1="21" y1="7" x2="26" y2="-8" stroke="#9e7f5a" stroke-width="3" stroke-linecap="round"/>' +
          '<line x1="15" y1="8" x2="17" y2="-6" stroke="#9e7f5a" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="26" cy="-9" r="4" fill="#fffaf0" stroke="#9e7f5a" stroke-width="1.5"/>' +
          '<circle cx="17" cy="-7" r="4" fill="#fffaf0" stroke="#9e7f5a" stroke-width="1.5"/>' +
          '<circle cx="27" cy="-9" r="1.8" fill="#3a2f28"/>' +
          '<circle cx="18" cy="-7" r="1.8" fill="#3a2f28"/>' +
          // Cheek & smile
          '<circle cx="20" cy="18" r="2.8" fill="#f5a6ab" opacity="0.65"/>' +
          '<path d="M22 22 Q25 24 27 21" fill="none" stroke="#6f533a" stroke-width="1.6" stroke-linecap="round"/>' +
          // Shell
          '<circle cx="-8" cy="4" r="22" fill="#e9a977" stroke="#8f5a38" stroke-width="2.2"/>' +
          '<path d="M-8 4 m-13 0 a13 13 0 1 1 26 0 a9 9 0 1 1 -18 0 a5 5 0 1 1 10 0" fill="none" stroke="#b66f46" stroke-width="3.2" stroke-linecap="round"/>' +
          suitcase +
        '</svg>'
      );
    }

    if (type === 'ladybird') {
      return (
        '<svg viewBox="-46 -46 98 86" aria-label="Ladybird">' +
          '<ellipse cx="-2" cy="30" rx="25" ry="6" fill="rgba(20,40,30,0.18)"/>' +
          // Little legs
          '<path d="M-16 24 L-22 30 M0 25 L-2 31 M14 23 L20 29" stroke="#3c3438" stroke-width="3" stroke-linecap="round"/>' +
          // Head
          '<circle cx="14" cy="4" r="12" fill="#3d363c"/>' +
          '<path d="M16 -7 Q21 -16 26 -14 M11 -7 Q10 -16 4 -15" fill="none" stroke="#3d363c" stroke-width="2.4" stroke-linecap="round"/>' +
          '<circle cx="19" cy="2" r="2.8" fill="#fff"/>' +
          '<circle cx="20" cy="2" r="1.4" fill="#231f20"/>' +
          '<circle cx="17" cy="9" r="2.4" fill="#f7a0b0" opacity="0.75"/>' +
          // Red round shell
          '<path d="M-24 22 C-28 -10 14 -16 14 22 Z" fill="#e86262" stroke="#993434" stroke-width="2"/>' +
          '<circle cx="-12" cy="6" r="3.6" fill="#3d363c"/>' +
          '<circle cx="-2" cy="-2" r="3.4" fill="#3d363c"/>' +
          '<circle cx="-15" cy="17" r="2.6" fill="#3d363c"/>' +
          '<circle cx="-1" cy="13" r="3" fill="#3d363c"/>' +
          // Smile
          '<path d="M16 11 Q20 13 22 10" fill="none" stroke="#ffe5e5" stroke-width="1.5" stroke-linecap="round"/>' +
          suitcase +
        '</svg>'
      );
    }

    // Hedgehog
    return (
      '<svg viewBox="-46 -46 98 86" aria-label="Hedgehog">' +
        '<ellipse cx="-2" cy="30" rx="27" ry="6" fill="rgba(20,40,30,0.18)"/>' +
        // Spiky cozy back
        '<path d="M-28 22 L-30 8 L-22 2 L-22 -9 L-12 -10 L-7 -19 L2 -14 L10 -18 L15 -6 L19 10 L14 26 Z" fill="#8b6548" stroke="#5d412d" stroke-width="2" stroke-linejoin="round"/>' +
        // Soft tummy / face
        '<ellipse cx="6" cy="14" rx="18" ry="15" fill="#f4dfc2" stroke="#a6815c" stroke-width="1.8"/>' +
        // Little ear
        '<circle cx="2" cy="-1" r="4.6" fill="#d9b68c" stroke="#8b6548" stroke-width="1.6"/>' +
        // Little feet
        '<ellipse cx="-8" cy="28" rx="6" ry="3.5" fill="#c99f77"/>' +
        '<ellipse cx="8" cy="28" rx="6" ry="3.5" fill="#c99f77"/>' +
        // Nose & eye
        '<circle cx="22" cy="12" r="3.4" fill="#3e2d24"/>' +
        '<circle cx="14" cy="9" r="2.6" fill="#3e2d24"/>' +
        '<circle cx="15" cy="8" r="0.9" fill="#fff"/>' +
        '<circle cx="13" cy="16" r="2.8" fill="#f2a2a8" opacity="0.65"/>' +
        '<path d="M16 19 Q19 21 22 18" fill="none" stroke="#6f5038" stroke-width="1.6" stroke-linecap="round"/>' +
        suitcase +
      '</svg>'
    );
  }

  function housePartSVG(part, index, isPreview) {
    if (part === 'roof') {
      if (index === 0) {
        // Acorn cap roof
        return (
          '<g>' +
            '<path d="M-8 10 Q-2 -18 10 -20" stroke="#6e4b30" stroke-width="7" stroke-linecap="round" fill="none"/>' +
            '<path d="M-88 8 C-84 -68 84 -68 88 8 Q0 28 -88 8 Z" fill="#a87043" stroke="#6e4527" stroke-width="3"/>' +
            '<path d="M-64 -10 Q-48 8 -34 -12 M-22 -24 Q0 0 22 -24 M34 -12 Q48 8 64 -10 M-48 -32 Q-28 -18 -10 -36 M10 -36 Q28 -18 48 -32" stroke="#85532e" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.65"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        // Big leafy roof
        return (
          '<g>' +
            '<path d="M-94 12 C-86 -54 0 -76 28 -68 C74 -58 96 -12 94 16 Q0 26 -94 12 Z" fill="#6ab56c" stroke="#3f7846" stroke-width="3"/>' +
            '<path d="M-78 8 Q-4 -40 76 -4" fill="none" stroke="#9be08a" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
            '<path d="M-32 -12 L-16 8 M2 -24 L18 12 M34 -18 L48 10" fill="none" stroke="#4f9454" stroke-width="2.5" stroke-linecap="round"/>' +
            '<ellipse cx="-42" cy="-28" rx="9" ry="5" fill="#c7f2ff" opacity="0.65"/>' +
          '</g>'
        );
      }
      // Berry/mushroom cap roof
      return (
        '<g>' +
          '<path d="M-90 10 C-88 -66 88 -66 90 10 Q0 24 -90 10 Z" fill="#df7a72" stroke="#9b433e" stroke-width="3"/>' +
          '<circle cx="-44" cy="-16" r="10" fill="#fff4e6" opacity="0.9"/>' +
          '<circle cx="12" cy="-32" r="12" fill="#fff4e6" opacity="0.9"/>' +
          '<circle cx="52" cy="-12" r="9" fill="#fff4e6" opacity="0.9"/>' +
          '<circle cx="-8" cy="-4" r="6" fill="#fff4e6" opacity="0.85"/>' +
        '</g>'
      );
    }

    if (part === 'walls') {
      if (index === 0) {
        // Warm wood log cottage
        return (
          '<g>' +
            '<rect x="-66" y="0" width="132" height="96" rx="22" fill="#d9a574" stroke="#8c5e3c" stroke-width="3"/>' +
            '<path d="M-64 24 H64 M-64 48 H64 M-64 72 H64" stroke="#b67f51" stroke-width="2.5" opacity="0.7"/>' +
            '<circle cx="-42" cy="36" r="4" fill="#b67f51" opacity="0.5"/>' +
            '<circle cx="42" cy="60" r="4" fill="#b67f51" opacity="0.5"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        // Cozy pebble-stone walls
        return (
          '<g>' +
            '<rect x="-66" y="0" width="132" height="96" rx="24" fill="#cfd6cf" stroke="#7c877f" stroke-width="3"/>' +
            '<ellipse cx="-38" cy="24" rx="16" ry="10" fill="#b9c2b8"/>' +
            '<ellipse cx="38" cy="22" rx="14" ry="9" fill="#e1e6e0"/>' +
            '<ellipse cx="4" cy="36" rx="18" ry="11" fill="#bdc5bc"/>' +
            '<ellipse cx="-42" cy="62" rx="17" ry="11" fill="#dde3dc"/>' +
            '<ellipse cx="38" cy="68" rx="18" ry="12" fill="#b5beb4"/>' +
            '<ellipse cx="-14" cy="80" rx="14" ry="8" fill="#c6cec5"/>' +
          '</g>'
        );
      }
      // Cream plaster cottage
      return (
        '<g>' +
          '<rect x="-66" y="0" width="132" height="96" rx="26" fill="#fbf1dd" stroke="#c7b28f" stroke-width="3"/>' +
          '<rect x="-66" y="64" width="132" height="32" rx="16" fill="#eedbb9" opacity="0.65"/>' +
          // Little glowing window (lights up warmly at night!)
          '<circle class="window-glow" cx="38" cy="36" r="13" fill="#ffe799" stroke="#9e7b56" stroke-width="2.5"/>' +
          '<path d="M38 23 V49 M25 36 H51" stroke="#9e7b56" stroke-width="2"/>' +
        '</g>'
      );
    }

    if (part === 'door') {
      if (index === 0) {
        // Arched wooden door
        return (
          '<g>' +
            '<path d="M-22 40 V12 A22 22 0 0 1 22 12 V40 Z" fill="#9c6a45" stroke="#623f27" stroke-width="2.8"/>' +
            '<path d="M-7 -6 V40 M7 -6 V40" stroke="#7c5032" stroke-width="2"/>' +
            '<circle cx="12" cy="18" r="3.4" fill="#f7d56c"/>' +
          '</g>'
        );
      }
      if (index === 1) {
        // Round hobbit door
        return (
          '<g>' +
            '<circle cx="0" cy="14" r="24" fill="#68aa7d" stroke="#427252" stroke-width="3"/>' +
            '<circle cx="0" cy="14" r="18" fill="none" stroke="#8fd1a0" stroke-width="2"/>' +
            '<circle cx="0" cy="14" r="4" fill="#f9d872"/>' +
          '</g>'
        );
      }
      // Petal pink/yellow cottage door
      return (
        '<g>' +
          '<path d="M-22 40 V14 C-22 -8 22 -8 22 14 V40 Z" fill="#f095ad" stroke="#a65269" stroke-width="2.8"/>' +
          '<circle class="window-glow" cx="0" cy="12" r="7" fill="#fff0ad" stroke="#a65269" stroke-width="2"/>' +
          '<circle cx="12" cy="24" r="3" fill="#ffe17d"/>' +
        '</g>'
      );
    }

    // Decorations (extra)
    if (index === 0) {
      // Pebbles path
      var xOff = isPreview ? 0 : 0;
      return (
        '<g transform="translate(' + xOff + ' 0)">' +
          '<ellipse cx="-26" cy="48" rx="14" ry="7" fill="#d9d7cc" stroke="#9b9a8e" stroke-width="2"/>' +
          '<ellipse cx="6" cy="52" rx="16" ry="7.5" fill="#e6e2d4" stroke="#9b9a8e" stroke-width="2"/>' +
          '<ellipse cx="34" cy="46" rx="12" ry="6.5" fill="#c7c9be" stroke="#9b9a8e" stroke-width="2"/>' +
        '</g>'
      );
    }
    if (index === 1) {
      // Tiny flower box
      return (
        '<g>' +
          '<rect x="-62" y="20" width="38" height="16" rx="5" fill="#a8754e" stroke="#6f4a2e" stroke-width="2"/>' +
          '<circle cx="-54" cy="16" r="6" fill="#f7a1c4"/>' +
          '<circle cx="-43" cy="14" r="6.5" fill="#ffe17d"/>' +
          '<circle cx="-32" cy="17" r="5.5" fill="#b7e4c7"/>' +
          '<circle cx="-54" cy="16" r="2.2" fill="#fff"/>' +
          '<circle cx="-43" cy="14" r="2.2" fill="#f09c5a"/>' +
        '</g>'
      );
    }
    // Hanging little lantern
    return (
      '<g>' +
        '<path d="M52 -16 L66 -16 L66 0" fill="none" stroke="#6b513d" stroke-width="3" stroke-linecap="round"/>' +
        '<circle class="lantern-halo" cx="66" cy="12" r="20" fill="#ffd97d" opacity="0.72"/>' +
        '<rect x="59" y="0" width="14" height="18" rx="6" fill="#ffd46e" stroke="#856540" stroke-width="2"/>' +
        '<rect x="62" y="5" width="8" height="8" rx="3" fill="#fffbe4"/>' +
      '</g>'
    );
  }

  function buildHouseSVG(config, isNight, highlightPart) {
    var cfg = config || {};
    var roof = typeof cfg.roof === 'number' ? cfg.roof : null;
    var walls = typeof cfg.walls === 'number' ? cfg.walls : null;
    var door = typeof cfg.door === 'number' ? cfg.door : null;
    var deco = typeof cfg.deco === 'number' ? cfg.deco : null;

    var wrapPart = function (part, tx, ty, content) {
      var inner = highlightPart === part
        ? '<g class="part-float-in">' + content + '</g>'
        : content;
      return '<g transform="translate(' + tx + ' ' + ty + ')">' + inner + '</g>';
    };

    var out = '<svg viewBox="-108 -94 216 210" class="' + (isNight ? 'house-night' : 'house-day') + '">';
    // Soft shadow under house
    out += '<ellipse cx="0" cy="94" rx="74" ry="15" fill="rgba(22,42,32,0.2)"/>';

    // Walls (or soft dotted outline if not chosen yet)
    if (walls !== null) {
      out += wrapPart('walls', 0, -4, housePartSVG('walls', walls));
    } else {
      out += '<rect x="-62" y="0" width="124" height="90" rx="22" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.72)" stroke-width="3" stroke-dasharray="8 7"/>';
    }

    // Door
    if (door !== null) {
      out += wrapPart('door', -8, 52, housePartSVG('door', door));
    }

    // Window glow accent on roof/wall when night
    if (isNight && walls !== null) {
      out += '<circle cx="38" cy="32" r="20" fill="#ffe188" opacity="0.32"/>';
    }

    // Roof
    if (roof !== null) {
      out += wrapPart('roof', 0, 4, housePartSVG('roof', roof));
    } else {
      out += '<path d="M-78 6 C-74 -52 74 -52 78 6 Z" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.68)" stroke-width="3" stroke-dasharray="8 7"/>';
    }

    // Decoration
    if (deco !== null) {
      out += wrapPart('deco', 0, 48, housePartSVG('deco', deco));
    }

    out += '</svg>';
    return out;
  }

  function partChoicePreviewSVG(part, index) {
    if (part === 'roof') {
      return '<svg viewBox="-100 -74 200 108">' + housePartSVG('roof', index, true) + '</svg>';
    }
    if (part === 'walls') {
      return '<svg viewBox="-80 -10 160 116">' + housePartSVG('walls', index, true) + '</svg>';
    }
    if (part === 'door') {
      return '<svg viewBox="-36 -18 72 68">' + housePartSVG('door', index, true) + '</svg>';
    }
    // Deco zoomed nicely per choice
    if (index === 0) {
      return '<svg viewBox="-52 30 104 38">' + housePartSVG('deco', 0, true) + '</svg>';
    }
    if (index === 1) {
      return '<svg viewBox="-72 2 58 42">' + housePartSVG('deco', 1, true) + '</svg>';
    }
    return '<svg viewBox="42 -26 52 60">' + housePartSVG('deco', 2, true) + '</svg>';
  }

  function renderGardenScene(container, state, isNight) {
    var skyGradTop = isNight ? '#1f2f4d' : '#92d0ea';
    var skyGradMid = isNight ? '#334a70' : '#cdebf5';
    var skyGradLow = isNight ? '#536885' : '#f4efcf';
    var hillFar = isNight ? '#2b4752' : '#96cf8e';
    var hillMid = isNight ? '#244140' : '#7ebd74';
    var lawn = isNight ? '#1f3936' : '#6baf63';
    var waterA = isNight ? '#2c5b7c' : '#67bfd6';
    var waterB = isNight ? '#3e7797' : '#8ed6e3';
    var rim = isNight ? '#445864' : '#c6bf9e';

    var skyExtra = '';
    if (isNight) {
      // Soft storybook crescent moon & twinkling stars
      skyExtra +=
        '<g transform="translate(248 136)">' +
          '<g class="float-slow">' +
            '<circle cx="0" cy="0" r="46" fill="#ffe9ad" opacity="0.16"/>' +
            '<circle cx="0" cy="0" r="28" fill="#fff0b8"/>' +
            '<circle cx="11" cy="-7" r="24" fill="#253858"/>' +
          '</g>' +
        '</g>';
      var stars = [
        [44, 118, 2.4, '0s'], [92, 92, 1.8, '0.8s'], [148, 128, 2.2, '1.6s'],
        [204, 96, 1.9, '0.4s'], [318, 168, 2.3, '1.2s'], [62, 174, 2.0, '2s'],
        [182, 164, 1.6, '0.9s'], [246, 198, 2.1, '1.7s'], [304, 110, 1.8, '2.3s']
      ];
      for (var s = 0; s < stars.length; s++) {
        skyExtra += '<circle class="twinkle" style="animation-delay:' + stars[s][3] + '" cx="' + stars[s][0] + '" cy="' + stars[s][1] + '" r="' + stars[s][2] + '" fill="#fff7d6"/>';
      }
      // Cozy night fireflies
      var flies = [[94, 412, '0s'], [264, 438, '1.5s'], [148, 520, '2.7s'], [290, 560, '0.8s']];
      for (var f = 0; f < flies.length; f++) {
        skyExtra += '<circle class="firefly" style="animation-delay:' + flies[f][2] + '" cx="' + flies[f][0] + '" cy="' + flies[f][1] + '" r="3" fill="#ffe57f"/>';
      }
    } else {
      // Warm gentle sun + fluffy drifting clouds
      skyExtra +=
        '<g transform="translate(248 136)">' +
          '<g class="float-slow">' +
            '<circle cx="0" cy="0" r="46" fill="#fff0ad" opacity="0.34"/>' +
            '<circle cx="0" cy="0" r="28" fill="#ffe484"/>' +
          '</g>' +
        '</g>' +
        '<g transform="translate(96 154)">' +
          '<g class="cloud-drift" opacity="0.88">' +
            '<ellipse cx="0" cy="0" rx="28" ry="14" fill="#fffdf6"/>' +
            '<circle cx="-12" cy="-8" r="14" fill="#fffdf6"/>' +
            '<circle cx="10" cy="-10" r="16" fill="#fffdf6"/>' +
          '</g>' +
        '</g>' +
        '<g transform="translate(226 206)">' +
          '<g class="cloud-drift-slow" opacity="0.8">' +
            '<ellipse cx="0" cy="0" rx="22" ry="10" fill="#fffdf6"/>' +
            '<circle cx="-8" cy="-6" r="10" fill="#fffdf6"/>' +
            '<circle cx="8" cy="-7" r="12" fill="#fffdf6"/>' +
          '</g>' +
        '</g>';
    }

    // Decorations (flowers, mushrooms, lanterns)
    var decosHTML = '';
    for (var i = 0; i < state.decorations.length; i++) {
      var d = state.decorations[i];
      var pos = DECORATION_SLOTS[d.slot] || DECORATION_SLOTS[i % DECORATION_SLOTS.length];
      decosHTML +=
        '<g transform="translate(' + pos.x + ' ' + pos.y + ') scale(' + pos.s + ')">' +
          decorationSVG(d.type, d.variant) +
        '</g>';
    }

    // Finished visitor homes stay forever around the garden!
    var homesHTML = '';
    var visitors = ['snail', 'ladybird', 'hedgehog'];
    for (var v = 0; v < visitors.length; v++) {
      var vName = visitors[v];
      var cfg = state.homes[vName];
      if (!cfg) continue;
      var slot = HOME_SLOTS[vName];
      homesHTML +=
        '<g transform="translate(' + (slot.x - 45 * slot.s) + ' ' + (slot.y - 48 * slot.s) + ') scale(' + slot.s + ')">' +
          '<g transform="translate(45 48)">' +
            buildHouseSVG(cfg, isNight, null).replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') +
          '</g>' +
        '</g>';
    }

    // House plot: if homes remain, show waiting visitor with tiny suitcase!
    var nextVisitor = global.GlowState.getNextVisitor(state);
    var plotHTML = '';
    if (nextVisitor) {
      plotHTML =
        '<g transform="translate(94 606)">' +
          '<ellipse cx="0" cy="18" rx="64" ry="24" fill="' + (isNight ? '#35584b' : '#96c978') + '" stroke="' + (isNight ? '#5f8b77' : '#d8cf9f') + '" stroke-width="3" stroke-dasharray="9 7"/>' +
          '<g transform="translate(-32 -22) scale(0.76)">' +
            '<g class="bob-gentle">' +
              visitorSVG(nextVisitor, true).replace(/<svg[^>]*>/, '').replace('</svg>', '') +
            '</g>' +
          '</g>' +
          // Little cozy wooden signpost
          '<g transform="translate(36 -8)">' +
            '<rect x="-3" y="-12" width="6" height="32" rx="3" fill="#8b623f"/>' +
            '<rect x="-18" y="-22" width="36" height="16" rx="6" fill="#d9a570" stroke="#7c5332" stroke-width="2"/>' +
            '<path d="M-8 -14 L0 -20 L8 -14 L6 -14 L6 -8 L-6 -8 L-6 -14 Z" fill="#fff3dc"/>' +
          '</g>' +
        '</g>';
    } else {
      // All 3 homes built — show a gentle cozy garden mat inviting redecorating!
      plotHTML =
        '<g transform="translate(94 624)">' +
          '<ellipse cx="0" cy="0" rx="54" ry="18" fill="rgba(255,244,210,0.22)" stroke="' + (isNight ? '#f2be72' : '#fff3c4') + '" stroke-width="2.5" stroke-dasharray="6 6"/>' +
        '</g>';
    }

    var svg =
      '<svg viewBox="0 0 360 760" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + skyGradTop + '"/>' +
            '<stop offset="56%" stop-color="' + skyGradMid + '"/>' +
            '<stop offset="100%" stop-color="' + skyGradLow + '"/>' +
          '</linearGradient>' +
          '<radialGradient id="pondGrad" cx="46%" cy="40%" r="62%">' +
            '<stop offset="0%" stop-color="' + waterB + '"/>' +
            '<stop offset="100%" stop-color="' + waterA + '"/>' +
          '</radialGradient>' +
        '</defs>' +

        // Sky
        '<rect x="0" y="0" width="360" height="760" fill="url(#skyGrad)"/>' +
        skyExtra +

        // Soft rolling storybook hills
        '<path d="M-20 315 Q90 232 195 288 Q295 228 380 305 L380 760 L-20 760 Z" fill="' + hillFar + '"/>' +
        '<path d="M-20 362 Q105 292 224 338 Q305 295 380 348 L380 760 L-20 760 Z" fill="' + hillMid + '"/>' +
        '<path d="M-20 426 Q180 365 380 422 L380 760 L-20 760 Z" fill="' + lawn + '"/>' +

        // Soft winding stepping path between pond and house plot
        '<g opacity="0.65">' +
          '<ellipse cx="148" cy="540" rx="14" ry="7" fill="' + rim + '"/>' +
          '<ellipse cx="132" cy="566" rx="12" ry="6" fill="' + rim + '"/>' +
          '<ellipse cx="184" cy="546" rx="11" ry="5.5" fill="' + rim + '"/>' +
        '</g>' +

        // Little background trees for depth
        '<g transform="translate(36 286)">' +
          '<rect x="-5" y="18" width="10" height="32" rx="4" fill="#7c5b43"/>' +
          '<circle cx="0" cy="4" r="24" fill="' + (isNight ? '#2d574c' : '#6cb06d') + '"/>' +
          '<circle cx="-12" cy="10" r="16" fill="' + (isNight ? '#356657' : '#80c47a') + '"/>' +
        '</g>' +
        '<g transform="translate(328 292)">' +
          '<rect x="-5" y="18" width="10" height="32" rx="4" fill="#7c5b43"/>' +
          '<circle cx="0" cy="4" r="22" fill="' + (isNight ? '#2d574c' : '#6cb06d') + '"/>' +
          '<circle cx="11" cy="12" r="15" fill="' + (isNight ? '#356657' : '#80c47a') + '"/>' +
        '</g>' +

        // Decorative garden pond (centerpiece!)
        '<g transform="translate(180 442)">' +
          // Stone rim
          '<ellipse cx="0" cy="6" rx="118" ry="66" fill="' + rim + '" opacity="0.72"/>' +
          '<ellipse cx="0" cy="4" rx="108" ry="58" fill="url(#pondGrad)"/>' +
          // Subtle ripple shimmer
          '<ellipse class="shimmer-ring" cx="-18" cy="-4" rx="34" ry="16" fill="none" stroke="#fffdf2" stroke-width="2" opacity="0.5"/>' +
          '<ellipse class="shimmer-ring" style="animation-delay:2.1s" cx="26" cy="10" rx="28" ry="13" fill="none" stroke="#fffdf2" stroke-width="2" opacity="0.45"/>' +
          // Cute lily pads + tiny lotus bud
          '<g transform="translate(-44 10)">' +
            '<g class="bob-gentle">' +
              '<circle cx="0" cy="0" r="15" fill="#5da86a"/>' +
              '<path d="M0 0 L15 -4 L15 5 Z" fill="' + waterA + '"/>' +
            '</g>' +
          '</g>' +
          '<g transform="translate(46 -12)">' +
            '<g class="bob-gentle" style="animation-delay:1.1s">' +
              '<circle cx="0" cy="0" r="13" fill="#63b06f"/>' +
              '<path d="M0 0 L-13 -4 L-13 5 Z" fill="' + waterA + '"/>' +
              '<circle cx="2" cy="-3" r="5" fill="#f7a2c2"/>' +
            '</g>' +
          '</g>' +
          // Tiny goldfish silhouette gliding
          '<ellipse cx="-4" cy="14" rx="9" ry="4" fill="#f8a762" opacity="0.88"/>' +
          '<circle cx="4" cy="14" r="1.4" fill="#4f2d18"/>' +
          // Swaying pond reeds
          '<g transform="translate(-100 -18)">' +
            '<g class="sway-soft">' +
              '<path d="M0 0 Q-4 -22 -2 -34 M6 2 Q10 -18 14 -28" stroke="#4d8a55" stroke-width="3.5" stroke-linecap="round" fill="none"/>' +
              '<ellipse cx="-2" cy="-36" rx="3.4" ry="7" fill="#7c563a"/>' +
            '</g>' +
          '</g>' +
          '<g transform="translate(96 -14)">' +
            '<g class="sway-soft" style="animation-delay:1.4s">' +
              '<path d="M0 0 Q5 -20 4 -32" stroke="#4d8a55" stroke-width="3.5" stroke-linecap="round" fill="none"/>' +
            '</g>' +
          '</g>' +
        '</g>' +

        // Finished homes & house plot
        homesHTML +
        plotHTML +

        // Garden decorations (up to 20)
        decosHTML +
      '</svg>';

    container.innerHTML = svg;
  }

  function renderHomesBackdrop(container, isNight) {
    if (!container) return;
    var extra = '';
    if (isNight) {
      extra =
        '<g transform="translate(262 118)">' +
          '<circle cx="0" cy="0" r="24" fill="#fff0b8"/>' +
          '<circle cx="10" cy="-6" r="20" fill="#1f2f4d"/>' +
        '</g>' +
        '<circle class="twinkle" cx="82" cy="96" r="2.2" fill="#fff7d6"/>' +
        '<circle class="twinkle" style="animation-delay:1s" cx="176" cy="72" r="2" fill="#fff7d6"/>' +
        '<circle class="twinkle" style="animation-delay:2s" cx="222" cy="140" r="2.2" fill="#fff7d6"/>';
    } else {
      extra =
        '<circle cx="262" cy="118" r="26" fill="#ffe484" opacity="0.9"/>' +
        '<g transform="translate(96 122)">' +
          '<g class="cloud-drift" opacity="0.85">' +
            '<ellipse cx="0" cy="0" rx="26" ry="12" fill="#fffdf6"/>' +
            '<circle cx="-8" cy="-8" r="12" fill="#fffdf6"/>' +
            '<circle cx="10" cy="-9" r="14" fill="#fffdf6"/>' +
          '</g>' +
        '</g>';
    }
    container.innerHTML =
      '<svg viewBox="0 0 360 320" preserveAspectRatio="xMidYMid slice">' +
        extra +
        '<path d="M-20 230 Q100 164 210 212 Q310 170 380 220 L380 340 L-20 340 Z" fill="' + (isNight ? '#2c4c47' : '#8ec683') + '" opacity="0.82"/>' +
      '</svg>';
  }

  function tabIconSVG(part) {
    if (part === 'roof') {
      return '<svg viewBox="0 0 28 24"><path d="M2 14 L14 3 L26 14 Z" fill="currentColor" opacity="0.88"/></svg>';
    }
    if (part === 'walls') {
      return '<svg viewBox="0 0 28 24"><rect x="4" y="4" width="20" height="16" rx="4" fill="currentColor" opacity="0.88"/></svg>';
    }
    if (part === 'door') {
      return '<svg viewBox="0 0 28 24"><path d="M8 21 V11 A6 6 0 0 1 20 11 V21 Z" fill="currentColor" opacity="0.88"/></svg>';
    }
    return '<svg viewBox="0 0 28 24"><path d="M14 2 L16.9 9.2 L24.5 9.8 L18.7 14.8 L20.5 22 L14 18 L7.5 22 L9.3 14.8 L3.5 9.8 L11.1 9.2 Z" fill="currentColor" opacity="0.88"/></svg>';
  }

  global.GlowArt = {
    DECORATION_SLOTS: DECORATION_SLOTS,
    HOME_SLOTS: HOME_SLOTS,
    decorationSVG: decorationSVG,
    visitorSVG: visitorSVG,
    buildHouseSVG: buildHouseSVG,
    partChoicePreviewSVG: partChoicePreviewSVG,
    renderGardenScene: renderGardenScene,
    renderHomesBackdrop: renderHomesBackdrop,
    tabIconSVG: tabIconSVG
  };
})(window);
