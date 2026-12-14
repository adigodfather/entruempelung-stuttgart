/* Konzept A: Haus im Querschnitt, das Team räumt Etage für Etage, danach Reinigung und Übergabe. */
(function () {
  'use strict';
  var K = window.Kit, el = K.el, seg = K.seg, ease = K.ease, mix = K.mix, lerp = K.lerp;
  var svg = document.getElementById('scene');
  var hero = document.querySelector('.hero-a');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LIGHT = document.documentElement.classList.contains('light');
  var NIGHT = LIGHT ? ['#7d93b5', '#b3c3d8', '#ecd6bb'] : ['#070b16', '#152340', '#3a2f3a'];
  var FAR0 = LIGHT ? ['#8fa2bf', '#9cafc9', '#a7b8cf'] : ['#1a2742', '#1f2e4b', '#22324f'];

  // Geometrie
  var FL = [860, 700, 500, 300];            // Keller, EG, OG, Dachboden (Fußbodenhöhe)
  var HL = 380, HR = 1120, DOOR = 1120, VAN_X = 1236, STREET = 700;
  var STAIRS = { 1: { top: [1000, 700], bot: [860, 860] }, 2: { top: [420, 500], bot: [560, 700] }, 3: { top: [600, 300], bot: [740, 500] } };
  var ROOF_PEAK = 40, ROOF_L = 330, ROOF_R = 1170;
  // Hochformat (Telefon): L-förmiger Weg, der Wagen parkt vor dem Haus auf einer Straße darunter
  function portrait() { var w = svg.clientWidth || window.innerWidth, h = svg.clientHeight || window.innerHeight; return w / h < 1.25; }
  var MOBILE = portrait(), ROAD = 920, PARK = 1170, VAN_Y = STREET;
  if (MOBILE) { VAN_X = 1205; VAN_Y = 990; }

  var defs = el('defs', {}, svg);
  function grad(id, stops, vertical) {
    var g = el('linearGradient', { id: id, x1: 0, y1: 0, x2: vertical === false ? 1 : 0, y2: vertical === false ? 0 : 1 }, defs);
    return stops.map(function (s) { return el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] == null ? 1 : s[2] }, g); });
  }
  var sky = grad('aSky', [[0, '#070b16'], [.6, '#152340'], [1, '#3a2f3a']]);
  grad('aGlass', [[0, '#bfe0ff'], [1, '#7fb2e0']]);
  grad('aGlassD', [[0, '#3b4150'], [1, '#2a2e38']]);
  grad('aOak', [[0, '#d8b27a'], [1, '#b98d54']]);
  grad('aWarm', [[0, '#ffe3a0', .55], [1, '#ffe3a0', 0]]);
  var rg = el('radialGradient', { id: 'aLamp', cx: .5, cy: .2, r: .7 }, defs);
  el('stop', { offset: 0, 'stop-color': '#ffe7a8', 'stop-opacity': .55 }, rg);
  el('stop', { offset: 1, 'stop-color': '#ffe7a8', 'stop-opacity': 0 }, rg);
  var sunG = el('radialGradient', { id: 'aSun', cx: .5, cy: .5, r: .5 }, defs);
  el('stop', { offset: 0, 'stop-color': '#ffd98a', 'stop-opacity': 1 }, sunG);
  el('stop', { offset: .35, 'stop-color': '#ffc35c', 'stop-opacity': .55 }, sunG);
  el('stop', { offset: 1, 'stop-color': '#ffb347', 'stop-opacity': 0 }, sunG);

  // Himmel, Sonne, Sterne, Landschaft
  el('rect', { x: -3000, y: -2500, width: 7000, height: 3300, fill: 'url(#aSky)' }, svg);
  var stars = el('g', { fill: '#fff' }, svg);
  for (var i = 0; i < 90; i++) el('circle', { cx: -1600 + Math.random() * 3400, cy: -800 + Math.random() * 1150, r: Math.random() * 1.6 + .3, opacity: Math.random() * .7 + .2 }, stars);
  var sun = el('circle', { cx: -260, cy: 640, r: 260, fill: 'url(#aSun)' }, svg);
  // Stuttgart im Hintergrund: Hügel, Häuser, Fernsehturm
  var far = el('g', { fill: '#1a2742' }, svg);
  el('path', { d: 'M-1800 700 Q-1400 520 -1000 640 T-200 600 T600 640 T1400 600 T2200 640 V760 H-1800z' }, far);
  var tower = el('g', { fill: '#22324f' }, far);
  el('path', { d: 'M-470 640 L-462 330 h16 L-438 640z' }, tower);
  el('rect', { x: -476, y: 300, width: 44, height: 34, rx: 6 }, tower);
  el('rect', { x: -457, y: 210, width: 6, height: 92 }, tower);
  el('circle', { cx: -454, cy: 206, r: 3, fill: '#ff5a4a' }, tower);
  var town = el('g', { fill: FAR0[1] }, svg);
  [[-1100, 70, 90], [-1020, 50, 60], [-960, 80, 110], [-870, 60, 70], [-800, 90, 130], [-700, 70, 80], [-620, 60, 100], [-330, 60, 70], [-260, 90, 120], [-160, 70, 90], [-80, 60, 60], [160, 50, 60], [230, 70, 90], [1580, 80, 110], [1670, 60, 70], [1740, 90, 120]].forEach(function (b) {
    el('rect', { x: b[0], y: 700 - b[2], width: b[1], height: b[2] }, town);
    el('path', { d: 'M' + (b[0] - 4) + ' ' + (700 - b[2]) + ' l' + (b[1] / 2 + 4) + ' -24 l' + (b[1] / 2 + 4) + ' 24z' }, town);
  });
  var townWin = el('g', { fill: '#f6d27a' }, svg);
  for (i = 0; i < 40; i++) el('rect', { x: -1100 + Math.random() * 1400, y: 600 + Math.random() * 80, width: 5, height: 7, opacity: .7 }, townWin);
  function tree(x, s, p) {
    var g = el('g', { transform: 'translate(' + x + ',700) scale(' + s + ')' }, p || svg);
    el('rect', { x: -5, y: -40, width: 10, height: 40, fill: '#3b2c1a' }, g);
    el('circle', { cx: 0, cy: -70, r: 38, fill: '#1e3a2c' }, g);
    el('circle', { cx: -22, cy: -52, r: 26, fill: '#234434' }, g);
    el('circle', { cx: 22, cy: -50, r: 24, fill: '#1b3428' }, g);
  }
  [-1250, -720, -40, 260, 1600, 1830].forEach(function (x, i) { tree(x, .9 + (i % 3) * .2); });

  // Boden: Erde mit Keller-Ausschnitt, Straße
  el('rect', { x: -3000, y: 700, width: 7000, height: 2000, fill: LIGHT ? '#8a7458' : '#141c2c' }, svg);
  el('rect', { x: -3000, y: 700, width: 7000, height: 14, fill: LIGHT ? '#6f9a4f' : '#2a3b2a' }, svg);
  var dirt = el('g', { fill: LIGHT ? '#76624a' : '#1a2335' }, svg);
  for (i = 0; i < 70; i++) el('circle', { cx: -1500 + Math.random() * 3600, cy: 780 + Math.random() * 400, r: Math.random() * 6 + 2 }, dirt);
  var ASPH = LIGHT ? '#5c6470' : '#1c2433';
  if (!MOBILE) {
    el('rect', { x: 1130, y: 700, width: 3000, height: 70, fill: ASPH }, svg);
    for (i = 0; i < 12; i++) el('rect', { x: 1180 + i * 90, y: 732, width: 46, height: 5, fill: '#c9a24a', opacity: .35 }, svg);
  } else {
    // Gehweg von der Haustür hinunter, dann die Straße quer vor dem Haus
    el('rect', { x: 1166, y: 700, width: 78, height: ROAD - 700, fill: LIGHT ? '#b9ad98' : '#2a3346' }, svg);
    for (i = 0; i < 6; i++) el('rect', { x: 1166, y: 735 + i * 32, width: 78, height: 3, fill: LIGHT ? '#9c907b' : '#222a3a' }, svg);
    el('rect', { x: -3000, y: ROAD, width: 7000, height: 84, fill: ASPH }, svg);
    el('rect', { x: -3000, y: ROAD, width: 7000, height: 6, fill: LIGHT ? '#b9ad98' : '#2a3346' }, svg);
    for (i = 0; i < 40; i++) el('rect', { x: -1600 + i * 90, y: ROAD + 46, width: 46, height: 5, fill: '#c9a24a', opacity: .4 }, svg);
  }

  // Haus: Innenräume (schmutzig / sauber), Wände, Dach
  var house = el('g', {}, svg);
  var roomsDirty = el('g', {}, house), roomsClean = el('g', {}, house);
  function roofY(x) { return ROOF_PEAK + Math.abs(x - 750) * ((300 - ROOF_PEAK) / (750 - ROOF_L)); }
  var ROOMS = [
    { f: 0, d: 'M' + HL + ' 712 H' + HR + ' V' + FL[0] + ' H' + HL + 'z', top: 712 },
    { f: 1, d: 'M' + HL + ' 512 H' + HR + ' V700 H' + HL + 'z', top: 512 },
    { f: 2, d: 'M' + HL + ' 312 H' + HR + ' V500 H' + HL + 'z', top: 312 },
    { f: 3, d: 'M' + (ROOF_L + 62) + ' 300 L750 ' + (ROOF_PEAK + 36) + ' L' + (ROOF_R - 62) + ' 300z', top: 70 }
  ];
  var cleanClip = [];
  ROOMS.forEach(function (r) {
    var floorY = FL[r.f];
    // schmutzig
    var gd = el('g', {}, roomsDirty);
    el('path', { d: r.d, fill: '#4a4540' }, gd);
    var rc = el('clipPath', { id: 'aRoom' + r.f }, defs); el('path', { d: r.d }, rc);
    var blobs = el('g', { 'clip-path': 'url(#aRoom' + r.f + ')' }, gd);
    for (var s = 0; s < 7; s++) el('ellipse', { cx: HL + 40 + Math.random() * 660, cy: floorY - 40 - Math.random() * 110, rx: 20 + Math.random() * 40, ry: 12 + Math.random() * 25, fill: '#3a3530', opacity: .7 }, blobs);
    el('rect', { x: HL, y: floorY - 12, width: HR - HL, height: 12, fill: '#4b3a28' }, gd);
    // saubere Ebene (wird von links nach rechts freigelegt)
    var cp = el('clipPath', { id: 'aClip' + r.f }, defs);
    var cr = el('rect', { x: HL - 60, y: -100, width: 0, height: 1200 }, cp);
    cleanClip[r.f] = cr;
    var gc = el('g', { 'clip-path': 'url(#aClip' + r.f + ')' }, roomsClean);
    el('path', { d: r.d, fill: '#efe5d3' }, gc);
    el('rect', { x: HL, y: floorY - 12, width: HR - HL, height: 12, fill: 'url(#aOak)' }, gc);
    el('rect', { x: HL, y: floorY - 20, width: HR - HL, height: 8, fill: '#fbf6ec' }, gc);
    r.clean = gc; r.dirty = gd;
  });
  // Fenster (Rückwand) und Lampen
  var WINS = [[620, 560], [960, 560], [640, 360], [1000, 360], [880, 760], [470, 760]];
  var lampGlow = el('g', { opacity: 0 }, house);
  WINS.forEach(function (w) {
    var x = w[0], y = w[1];
    el('rect', { x: x, y: y, width: 70, height: 60, fill: 'url(#aGlassD)', stroke: '#2e2a26', 'stroke-width': 5 }, roomsDirty);
    el('path', { d: 'M' + x + ' ' + y + ' l18 16 l-6 10 l14 6 M' + (x + 70) + ' ' + y + ' l-14 12', stroke: '#8a8478', 'stroke-width': 1, fill: 'none', opacity: .7 }, roomsDirty);
    el('rect', { x: x, y: y, width: 70, height: 60, fill: 'url(#aGlass)', stroke: '#c9a24a', 'stroke-width': 5 }, roomsClean.childNodes[ROOMS.findIndex(function (r) { return y > r.top && y < FL[r.f]; })] || roomsClean);
  });
  [[560, 520], [930, 520], [560, 320], [930, 320], [720, 720], [990, 720], [750, 120]].forEach(function (l) {
    el('circle', { cx: l[0], cy: l[1] + 70, r: 120, fill: 'url(#aLamp)' }, lampGlow);
  });
  [[560, 512], [930, 512], [560, 312], [930, 312], [720, 712], [990, 712]].forEach(function (l) {
    el('line', { x1: l[0], y1: l[1], x2: l[0], y2: l[1] + 18, stroke: '#888', 'stroke-width': 2 }, house);
    el('path', { d: 'M' + (l[0] - 16) + ' ' + (l[1] + 30) + ' q16 -18 32 0z', fill: '#c9a24a' }, house);
  });
  // Spinnweben (nur vorher)
  var webs = el('g', { stroke: '#9a948a', 'stroke-width': 1, fill: 'none', opacity: .6 }, roomsDirty);
  [[HL, 512, 1], [HR, 312, -1], [HL, 712, 1], [HR, 712, -1]].forEach(function (w) {
    var x = w[0], y = w[1], d = w[2];
    el('path', { d: 'M' + x + ' ' + (y + 46) + ' L' + x + ' ' + y + ' L' + (x + 46 * d) + ' ' + y + ' M' + x + ' ' + y + ' L' + (x + 34 * d) + ' ' + (y + 34) + ' M' + x + ' ' + (y + 20) + ' Q' + (x + 12 * d) + ' ' + (y + 14) + ' ' + (x + 20 * d) + ' ' + y + ' M' + x + ' ' + (y + 36) + ' Q' + (x + 26 * d) + ' ' + (y + 26) + ' ' + (x + 36 * d) + ' ' + y }, webs);
  });

  // Treppen
  var stairG = el('g', {}, house);
  Object.keys(STAIRS).forEach(function (k) {
    var s = STAIRS[k], x1 = s.top[0], y1 = s.top[1], x2 = s.bot[0], y2 = s.bot[1], n = 9, d = '';
    var dir = x2 > x1 ? 1 : -1;
    for (var j = 0; j < n; j++) {
      var xa = x1 + (x2 - x1) * j / n, ya = y1 + (y2 - y1) * j / n, xb = x1 + (x2 - x1) * (j + 1) / n, yb = y1 + (y2 - y1) * (j + 1) / n;
      d += 'M' + xa + ' ' + ya + ' V' + yb + ' H' + xb;
    }
    el('path', { d: 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' L' + (x2 - 14 * dir) + ' ' + (y2 + 2) + ' L' + (x1 - 14 * dir) + ' ' + (y1 + 10) + 'z', fill: '#5a4430' }, stairG);
    el('path', { d: d, stroke: '#8a6a44', 'stroke-width': 4, fill: 'none' }, stairG);
    el('path', { d: 'M' + x1 + ' ' + (y1 - 50) + ' L' + x2 + ' ' + (y2 - 50) + ' M' + x1 + ' ' + (y1 - 50) + ' V' + y1 + ' M' + x2 + ' ' + (y2 - 50) + ' V' + y2, stroke: '#a88a52', 'stroke-width': 3, opacity: .7 }, stairG);
  });
  // Decken, Außenwände, Dach
  var frame = el('g', { stroke: '#c9a24a', 'stroke-linejoin': 'round' }, house);
  el('path', { d: 'M' + HL + ' 300 V700 M' + HR + ' 300 V' + (700 - 150), fill: 'none', 'stroke-width': 12 }, frame);
  [[300, 1], [500, 1], [700, 0]].forEach(function (c) {
    var y = c[0];
    var holes = y === 500 ? [[420, 520]] : y === 300 ? [[600, 690]] : [[860, 1000]];
    var d = 'M' + HL + ' ' + y, last = HL;
    holes.forEach(function (h) { d += ' H' + h[0] + ' M' + h[1] + ' ' + y; });
    d += ' H' + HR;
    el('path', { d: d, fill: 'none', 'stroke-width': 12 }, frame);
  });
  el('path', { d: 'M' + HL + ' 712 V' + (FL[0] + 6) + ' H' + HR + ' V712', fill: 'none', stroke: '#6b5a3a', 'stroke-width': 10, 'stroke-dasharray': '18 8' }, house);
  el('rect', { x: HR - 6, y: 550, width: 14, height: 150, fill: '#0a1222' }, house);
  var door = el('path', { d: 'M' + (HR + 8) + ' 552 l40 -10 v158 l-40 0z', fill: '#7a5a34', stroke: '#c9a24a', 'stroke-width': 3 }, house);
  el('path', { d: 'M' + ROOF_L + ' 300 L750 ' + ROOF_PEAK + ' L' + ROOF_R + ' 300', fill: 'none', stroke: '#c9a24a', 'stroke-width': 16, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, house);
  el('path', { d: 'M' + (ROOF_L + 20) + ' 300 L750 ' + (ROOF_PEAK + 14) + ' L' + (ROOF_R - 20) + ' 300', fill: 'none', stroke: '#16243d', 'stroke-width': 26, opacity: .9 }, house);
  el('rect', { x: 930, y: 60, width: 46, height: 110, fill: '#16243d', stroke: '#c9a24a', 'stroke-width': 6 }, house);
  var smoke = el('g', { fill: '#cfd6e2', opacity: 0 }, house);
  [0, 1, 2].forEach(function (j) { el('circle', { cx: 953 + j * 8, cy: 40 - j * 26, r: 10 + j * 5 }, smoke); });

  // Gegenstände
  var itemsG = el('g', {}, house);
  function item(f, x, draw) {
    var g = el('g', { transform: 'translate(' + x + ',' + FL[f] + ')' }, itemsG);
    var inner = el('g', {}, g);
    draw(inner);
    return { f: f, x: x, g: g, inner: inner };
  }
  var R = function (p, x, y, w, h, fill, extra) { var a = { x: x, y: y, width: w, height: h, fill: fill }; for (var k in extra) a[k] = extra[k]; return el('rect', a, p); };
  var C = function (p, cx, cy, r, fill, extra) { var a = { cx: cx, cy: cy, r: r, fill: fill }; for (var k in extra) a[k] = extra[k]; return el('circle', a, p); };
  var P = function (p, d, fill, extra) { var a = { d: d, fill: fill }; for (var k in extra) a[k] = extra[k]; return el('path', a, p); };
  var D = {
    wardrobe: function (g) { R(g, -45, -170, 90, 170, '#7a5a3a', { stroke: '#4e3822', 'stroke-width': 3 }); P(g, 'M0 -166 V-4', 'none', { stroke: '#4e3822', 'stroke-width': 3 }); C(g, -7, -88, 3, '#2e2014'); C(g, 7, -88, 3, '#2e2014'); R(g, -40, -196, 40, 26, '#9b7b4e'); R(g, 4, -188, 30, 18, '#a88c63'); },
    bed: function (g) { R(g, -80, -38, 160, 26, '#6d5034'); R(g, -88, -96, 14, 96, '#5a4029'); R(g, -74, -54, 150, 20, '#c8b8a0'); R(g, -70, -66, 40, 16, '#e4dccd', { rx: 6 }); P(g, 'M-30 -58 q40 -16 106 4 v8 h-106z', '#8e6f8a'); R(g, -80, -12, 8, 12, '#3d2b1a'); R(g, 72, -12, 8, 12, '#3d2b1a'); },
    desk: function (g) { R(g, -55, -66, 110, 8, '#6f5235'); R(g, -50, -58, 8, 58, '#4e3822'); R(g, 42, -58, 8, 58, '#4e3822'); R(g, -32, -110, 54, 36, '#1b1d22', { stroke: '#555', 'stroke-width': 3 }); R(g, -8, -74, 6, 8, '#555'); P(g, 'M30 -66 v-34 l14 -12', 'none', { stroke: '#c9a24a', 'stroke-width': 4 }); R(g, -40, -76, 20, 10, '#e9e1d0'); },
    sofa: function (g) { R(g, -85, -66, 170, 32, '#7d6a52', { rx: 10 }); R(g, -85, -42, 170, 34, '#8c785e', { rx: 8 }); R(g, -92, -54, 20, 48, '#6d5b45', { rx: 8 }); R(g, 72, -54, 20, 48, '#6d5b45', { rx: 8 }); R(g, -78, -8, 7, 8, '#3d2b1a'); R(g, 70, -8, 7, 8, '#3d2b1a'); P(g, 'M-40 -66 l18 -14 l12 14z', '#a49b8a'); },
    tv: function (g) { R(g, -45, -42, 90, 42, '#5c4630'); R(g, -40, -96, 80, 50, '#121418', { stroke: '#444', 'stroke-width': 3 }); R(g, -4, -46, 8, 6, '#444'); },
    plant: function (g) { P(g, 'M-14 0 l-6 -34 h40 l-6 34z', '#6d4a2e'); P(g, 'M0 -34 q-30 -40 -10 -80 M0 -34 q24 -36 6 -76 M0 -34 q-6 -50 4 -92', 'none', { stroke: '#4c6a3c', 'stroke-width': 7, 'stroke-linecap': 'round' }); C(g, -12, -100, 9, '#5b7a49'); C(g, 10, -104, 9, '#6f8f5a'); },
    washer: function (g) { R(g, -32, -84, 64, 84, '#cfcac0', { rx: 4 }); C(g, 0, -40, 20, '#46505e', { stroke: '#8f8a80', 'stroke-width': 4 }); R(g, -26, -78, 30, 8, '#8f8a80'); },
    bike: function (g) { C(g, -34, -22, 22, 'none', { stroke: '#8f8a80', 'stroke-width': 4 }); C(g, 34, -22, 22, 'none', { stroke: '#8f8a80', 'stroke-width': 4 }); P(g, 'M-34 -22 l26 -32 h26 l16 32 M-8 -54 l-6 -10 M18 -54 v-10 h10', 'none', { stroke: '#a33', 'stroke-width': 4, 'stroke-linejoin': 'round' }); },
    shelf: function (g) { R(g, -50, -130, 100, 130, 'none', { stroke: '#6d5034', 'stroke-width': 5 }); [-90, -48].forEach(function (y) { R(g, -50, y, 100, 5, '#6d5034'); }); R(g, -42, -126, 26, 34, '#b8874a'); R(g, -12, -118, 22, 26, '#9b8a6a'); R(g, 14, -122, 28, 30, '#7d6a52'); R(g, -40, -84, 36, 34, '#a07a4a'); R(g, 6, -78, 16, 28, '#5c6a7a'); R(g, -40, -40, 80, 36, '#8a6a44'); },
    boxes: function (g) { R(g, -50, -44, 50, 44, '#a07a4a', { stroke: '#7a5a34', 'stroke-width': 2 }); R(g, 2, -36, 44, 36, '#b08a58', { stroke: '#7a5a34', 'stroke-width': 2 }); R(g, -36, -82, 44, 38, '#9b7448', { stroke: '#7a5a34', 'stroke-width': 2 }); R(g, -2, -110, 30, 28, '#b8925e', { stroke: '#7a5a34', 'stroke-width': 2 }); },
    chair: function (g) { R(g, -22, -46, 44, 8, '#6d5034'); R(g, -22, -100, 8, 100, '#5a4029'); R(g, 14, -38, 8, 38, '#5a4029'); R(g, -20, -96, 6, 40, '#7d6a52'); P(g, 'M-16 -96 h30 v8 h-30z', '#6d5034'); },
    trunk: function (g) { R(g, -46, -52, 92, 52, '#5c4630', { rx: 6, stroke: '#c9a24a', 'stroke-width': 3 }); P(g, 'M-46 -30 h92', 'none', { stroke: '#3d2b1a', 'stroke-width': 4 }); R(g, -6, -38, 12, 14, '#c9a24a'); },
    carpet: function (g) { P(g, 'M-14 0 l40 -120 l18 6 l-40 118z', '#8a3f3f'); P(g, 'M-6 -4 l38 -112', 'none', { stroke: '#c9a24a', 'stroke-width': 3, 'stroke-dasharray': '6 6' }); C(g, 36, -116, 9, '#6d2e2e'); },
    junk: function (g) { P(g, 'M-50 0 q-6 -40 20 -46 q20 -10 30 6 q22 -6 26 18 q16 6 10 22z', '#262a30'); P(g, 'M0 0 q-2 -30 18 -34 q24 0 26 34z', '#30353c'); P(g, 'M-24 -46 l6 -10 l6 10', 'none', { stroke: '#555', 'stroke-width': 3 }); R(g, 30, -60, 6, 60, '#5a4029', { transform: 'rotate(20 30 0)' }); },
    lamp: function (g) { R(g, -3, -130, 6, 130, '#8a8478'); P(g, 'M-24 -130 l8 -30 h32 l8 30z', '#d8ccb0'); R(g, -16, -4, 32, 6, '#8a8478'); },
    mattress: function (g) { R(g, -16, -150, 34, 150, '#d8d0c0', { rx: 8, transform: 'rotate(-8 0 0)' }); P(g, 'M-8 -140 v130 M8 -140 v130', 'none', { stroke: '#bdb3a0', 'stroke-width': 2, transform: 'rotate(-8 0 0)' }); }
  };
  var ITEMS = [
    item(3, 660, D.boxes), item(3, 760, D.chair), item(3, 850, D.trunk), item(3, 940, D.carpet),
    item(2, 480, D.desk), item(2, 810, D.wardrobe), item(2, 950, D.bed), item(2, 1070, D.lamp),
    item(1, 640, D.sofa), item(1, 790, D.tv), item(1, 1050, D.plant), item(1, 760, D.junk),
    item(0, 450, D.washer), item(0, 560, D.bike), item(0, 670, D.shelf), item(0, 780, D.mattress)
  ];
  var puffs = el('g', { fill: '#cfc6b4' }, house);

  // Transporter
  var van = el('g', {}, svg);
  var vb = el('g', {}, van);
  R(vb, 0, -150, 210, 120, '#f3ebdd', { rx: 8, stroke: '#c9a24a', 'stroke-width': 4 });
  P(vb, 'M210 -128 h56 l40 48 v50 h-96z', '#f3ebdd', { stroke: '#c9a24a', 'stroke-width': 4 });
  P(vb, 'M220 -118 h40 l28 36 h-68z', '#1b2b47');
  R(vb, 0, -60, 306, 8, '#c9a24a');
  var vt = el('text', { x: 105, y: -106, 'text-anchor': 'middle', 'font-family': 'Playfair Display, Georgia, serif', 'font-weight': 700, 'font-size': 24, fill: '#0e1a2e' }, vb); vt.textContent = 'Matthias';
  var vt2 = el('text', { x: 105, y: -78, 'text-anchor': 'middle', 'font-family': 'Playfair Display, Georgia, serif', 'font-weight': 700, 'font-size': 24, fill: '#8a6a24' }, vb); vt2.textContent = 'Entrümpelung';
  var vanBoxes = el('g', {}, vb);
  var vdoor = R(vb, -4, -146, 12, 112, '#e2d6bd', { stroke: '#c9a24a', 'stroke-width': 2 });
  [40, 250].forEach(function (x) { C(vb, x, -26, 26, '#0a1222', { stroke: '#c9a24a', 'stroke-width': 5 }); C(vb, x, -26, 9, '#c9a24a'); });
  var vanLight = el('path', { d: 'M306 -66 l300 -40 v90z', fill: '#ffe7a8', opacity: .12 }, vb);
  // Monogramm ME links neben dem Schriftzug
  var ME_SRC = (function () { var s = document.currentScript && document.currentScript.src; return s ? new URL('../img/me-light.png', s).href : 'assets/img/me-light.png'; })();
  var vme = el('image', { href: ME_SRC, width: 58, height: 33, x: 12, y: -124 }, vb);
  [vt, vt2].forEach(function (t) { t.setAttribute('x', 142); t.setAttribute('font-size', 19); });
  if (MOBILE) {
    [vt, vt2].forEach(function (t) { t.setAttribute('x', -68); t.setAttribute('transform', 'scale(-1,1)'); });
    vme.setAttribute('x', -200); vme.setAttribute('transform', 'scale(-1,1)');
  }

  // Team
  var people = [
    new K.Person(svg, { skin: '#e0b089', hair: '#3b2a1a', scale: .82 }),
    new K.Person(svg, { skin: '#c68d5e', hair: '#1a1410', scale: .82 }),
    new K.Person(svg, { skin: '#f0c9a0', hair: '#8a5a2a', scale: .82 })
  ];
  // Haus-Elemente vor die Personen? Personen liegen darüber (Querschnitt), nur der Wagen ist hinten.
  svg.appendChild(van);
  people.forEach(function (p) { svg.appendChild(p.g); });

  // Wege berechnen
  function routeToVan(f, x) {
    var pts = [], cf = f, cx = x;
    while (cf !== 1) {
      if (cf > 1) { var s = STAIRS[cf]; pts.push([s.top[0], FL[cf]]); pts.push([s.bot[0], FL[cf - 1]]); cx = s.bot[0]; cf--; }
      else { var s0 = STAIRS[1]; pts.push([s0.bot[0], FL[0]]); pts.push([s0.top[0], FL[1]]); cx = s0.top[0]; cf = 1; }
    }
    pts.push([DOOR + 30, STREET]); pts.push([VAN_X, STREET]);
    if (MOBILE) pts.push([VAN_X, VAN_Y]);
    return pts;
  }
  var T0 = 3.0, SPEED = 620, CARRY = 540;
  var assign = [[0, 4, 8, 12, 1], [5, 9, 13, 2, 6], [10, 14, 3, 7, 11, 15]];
  // Reihenfolge: Dachboden zuerst verteilt; Gegenstände so wählen, dass Wege abwechslungsreich sind
  var paths = people.map(function (p, i) { return new K.Path().start(T0 + i * .45, VAN_X, VAN_Y); });
  ITEMS.forEach(function (it) { it.tPick = 1e9; });
  var drops = [];
  assign.forEach(function (list, wi) {
    var P0 = paths[wi];
    list.forEach(function (ii) {
      var it = ITEMS[ii], back = routeToVan(it.f, it.x), go = back.slice(0, -1).reverse();
      go.push([it.x - 30, FL[it.f]]);
      go.forEach(function (pt) { P0.to(pt[0], pt[1], SPEED); });
      it.tPick = P0.t; P0.wait(.45, 'idle');
      back.forEach(function (pt) { P0.to(pt[0], pt[1], CARRY, 'carry'); });
      drops.push(P0.t); P0.wait(.25, 'idle');
    });
  });
  var clearEnd = Math.max.apply(null, paths.map(function (p) { return p.t; }));
  // Reinigung: jede Person fegt eine Etage, Dachboden blendet mit
  var sweepPlan = [[1], [2, 3], [0]], sweepEnds = [], sweepFloors = {};
  paths.forEach(function (P0, wi) {
    P0.wait(Math.max(0, clearEnd - P0.t) + wi * .3);
    sweepPlan[wi].forEach(function (f) {
      if (f === 3) return;
      var back = routeToVan(f, HL + 20), go = back.slice(0, -1).reverse();
      go.forEach(function (pt) { P0.to(pt[0], pt[1], SPEED); });
      P0.to(HL + 20, FL[f], SPEED);
      var t1 = P0.t;
      P0.to(HR - 20, FL[f], 260, 'sweep');
      sweepFloors[f] = { t1: t1, t2: P0.t };
      if (f === 2) sweepFloors[3] = { t1: t1, t2: P0.t };
      var home = routeToVan(f, HR - 20);
      home.forEach(function (pt) { P0.to(pt[0], pt[1], SPEED); });
    });
    sweepEnds.push(P0.t);
  });
  var cleanEnd = Math.max.apply(null, sweepEnds);
  var VAN_IN = [0, 2.6], VAN_OUT = [cleanEnd + .8, cleanEnd + 3], HOLD_END = cleanEnd + 7.5, TOTAL = HOLD_END + 1;
  paths.forEach(function (P0) { P0.wait(Math.max(0, cleanEnd + .4 - P0.t)); });

  // Phasen-Anzeige
  var chips = Array.prototype.slice.call(document.querySelectorAll('.phase span'));
  var bar = document.querySelector('.phase-bar i');
  var faces = [1, 1, 1];

  function render(t) {
    // Himmel: Dämmerung → Morgen
    var day = ease(seg(t, cleanEnd - 6, cleanEnd + 2));
    sky[0].setAttribute('stop-color', mix(NIGHT[0], '#5d86b8', day));
    sky[1].setAttribute('stop-color', mix(NIGHT[1], '#a9c4de', day));
    sky[2].setAttribute('stop-color', mix(NIGHT[2], '#f5d9a6', day));
    stars.setAttribute('opacity', LIGHT ? 0 : 1 - day);
    sun.setAttribute('cy', lerp(900, 420, day)); sun.setAttribute('opacity', day);
    townWin.setAttribute('opacity', LIGHT ? 0 : 1 - day);
    far.setAttribute('fill', mix(FAR0[0], '#6f86a6', day)); town.setAttribute('fill', mix(FAR0[1], '#7d93b1', day));
    tower.setAttribute('fill', mix(FAR0[2], '#8aa0bd', day));
    smoke.setAttribute('opacity', seg(t, cleanEnd, cleanEnd + 2) * .5);
    // Gegenstände
    puffs.innerHTML = '';
    ITEMS.forEach(function (it) {
      var k = seg(t, it.tPick, it.tPick + .45);
      it.inner.setAttribute('transform', 'scale(' + (1 - ease(k)).toFixed(3) + ')');
      it.g.style.opacity = k >= 1 ? 0 : 1;
      if (k > 0 && k < 1) {
        for (var j = 0; j < 5; j++) el('circle', { cx: it.x + Math.cos(j * 1.3) * 40 * k, cy: FL[it.f] - 40 - Math.sin(j * 1.9) * 30 * k, r: 14 * (1 - k) + 4, opacity: (1 - k) * .7 }, puffs);
      }
    });
    // Reinigung freilegen
    [0, 1, 2, 3].forEach(function (f) {
      var s = sweepFloors[f], w = 0;
      if (s) w = (HR - HL + 120) * seg(t, s.t1, s.t2);
      cleanClip[f].setAttribute('width', w.toFixed(1));
    });
    lampGlow.setAttribute('opacity', seg(t, cleanEnd - .5, cleanEnd + 1.5));
    // Transporter
    if (MOBILE) {
      var mx = t < VAN_OUT[0] ? lerp(2100, PARK, ease(seg(t, VAN_IN[0], VAN_IN[1]))) : lerp(PARK, -900, ease(seg(t, VAN_OUT[0], VAN_OUT[1])));
      van.setAttribute('transform', 'translate(' + mx.toFixed(1) + ',' + VAN_Y + ') scale(-1,1)');
    } else {
      var vx = t < VAN_OUT[0] ? lerp(1900, VAN_X + 14, ease(seg(t, VAN_IN[0], VAN_IN[1]))) : lerp(VAN_X + 14, 2300, ease(seg(t, VAN_OUT[0], VAN_OUT[1])));
      van.setAttribute('transform', 'translate(' + vx.toFixed(1) + ',' + (STREET + 66) + ')');
    }
    var doorOpen = t > VAN_IN[1] && t < VAN_OUT[0] - .2;
    vdoor.setAttribute('transform', doorOpen ? 'translate(-4,0) scale(.2,1)' : '');
    vanLight.setAttribute('opacity', 1 - day > .1 ? .12 : 0);
    // Personen
    paths.forEach(function (P0, i) {
      var a = P0.at(t);
      if (a.moving) faces[i] = a.face;
      var visible = t > P0.k[0].t && !(a.x >= VAN_X - 2 && !a.moving && t > cleanEnd);
      people[i].set(a.x, a.y, faces[i], a.moving || a.mode === 'sweep' ? t * (a.mode === 'carry' ? 8 : 10) : 0, a.mode === 'carry' ? 'carry' : a.mode === 'sweep' ? 'sweep' : 'idle', visible);
    });
    // Phasen
    var ph = t < T0 ? 0 : t < clearEnd ? 1 : t < cleanEnd ? 2 : 3;
    chips.forEach(function (c, j) { c.classList.toggle('on', j === ph); });
    if (bar) bar.style.width = (Math.min(1, t / HOLD_END) * 100).toFixed(1) + '%';
    hero.dataset.phase = ph;
  }

  // Bildausschnitt je nach Bildschirm
  function fit() {
    var w = svg.clientWidth || window.innerWidth, h = svg.clientHeight || window.innerHeight, a = w / h, vbx;
    if (a >= 1.25) {
      var cp = hero.querySelector('.copy'), f = cp ? cp.offsetWidth / w : .4;
      var need = 1290 / Math.max(.3, 1 - f - .02), W = Math.max(1180 * a, need), H = W / a;
      vbx = [1600 - W, 900 - H * .84, W, H];
    }
    else {
      // Hochformat: Haus, Weg, Straße und ganzer Transporter zwischen Text und Phasen-Leiste
      var X0 = 300, X1 = 1256, Y0 = 24, Y1 = 1008, cw = X1 - X0, ch = Y1 - Y0;
      var cp2 = hero.querySelector('.copy'), ph = hero.querySelector('.phase');
      var top = cp2 ? cp2.offsetTop + cp2.offsetHeight - 14 : h * .3;
      var bot = ph ? ph.offsetTop - 6 : h - 60;
      if (bot - top < 160) top = bot - 160;
      var s = Math.min(w / cw, (bot - top) / ch), W2 = w / s, H2 = h / s;
      var cy = (Y0 + Y1) / 2 - ((top + bot) / 2) / s;
      vbx = [X0 + cw / 2 - W2 / 2, cy, W2, H2];
    }
    svg.setAttribute('viewBox', vbx.map(function (v) { return v.toFixed(1); }).join(' '));
  }
  fit(); window.addEventListener('resize', function () { if (portrait() !== MOBILE) location.reload(); else fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // Abspielen
  var start = null, paused = false, pausedAt = 0, running = false;
  function loop(now) {
    if (!running) return;
    if (start === null) start = now;
    var t = paused ? pausedAt : ((now - start) / 1000) % TOTAL;
    if (!paused) pausedAt = t;
    var fadeOut = seg(t, HOLD_END, TOTAL);
    svg.style.opacity = (1 - fadeOut * .85).toFixed(2);
    render(t);
    requestAnimationFrame(loop);
  }
  var qt = new URLSearchParams(location.search).get('t');
  if (qt !== null) { render(qt === 'end' ? HOLD_END - 1 : Number(qt)); }
  else if (reduce) { render(HOLD_END - 1); svg.style.opacity = 1; }
  else {
    var io = new IntersectionObserver(function (es) {
      var vis = es.some(function (e) { return e.isIntersecting; });
      if (vis && !running) { running = true; start = null; requestAnimationFrame(function (n) { start = n - pausedAt * 1000; loop(n); }); }
      if (!vis) running = false;
    }, { threshold: .1 });
    io.observe(hero);
  }
  var pb = document.querySelector('.ctl-pause'), rb = document.querySelector('.ctl-replay');
  if (pb) pb.addEventListener('click', function () { paused = !paused; pb.setAttribute('aria-pressed', paused); pb.textContent = paused ? '▶' : '❚❚'; if (!paused) start = performance.now() - pausedAt * 1000; });
  if (rb) rb.addEventListener('click', function () { paused = false; pb.textContent = '❚❚'; start = performance.now(); pausedAt = 0; });
  window.__sceneA = { render: render, total: TOTAL, clearEnd: clearEnd, cleanEnd: cleanEnd };
})();
