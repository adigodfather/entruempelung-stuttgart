/* Konzept B: Ein großes Wohnzimmer, gesteuert durch Scrollen: vorher → Räumung → Reinigung → nachher. */
(function () {
  'use strict';
  var K = window.Kit, el = K.el, seg = K.seg, ease = K.ease, mix = K.mix, lerp = K.lerp;
  var svg = document.getElementById('room');
  var track = document.querySelector('.scrolly');
  var defs = el('defs', {}, svg);
  function lg(id, stops, x2, y2) {
    var g = el('linearGradient', { id: id, x1: 0, y1: 0, x2: x2 || 0, y2: y2 == null ? 1 : y2 }, defs);
    return stops.map(function (s) { return el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] == null ? 1 : s[2] }, g); });
  }
  var skyS = lg('bSky', [[0, '#3c4558'], [1, '#6a6f7a']]);
  lg('bWallD', [[0, '#5a534a'], [1, '#4a443c']]);
  lg('bWallC', [[0, '#f6efe2'], [1, '#ece2cf']]);
  lg('bSideD', [[0, '#3e3a34'], [1, '#4c463e']], 1, 0);
  lg('bSideC', [[0, '#e3d7c1'], [1, '#efe6d6']], 1, 0);
  lg('bFloorD', [[0, '#4a3826'], [1, '#2e2318']]);
  lg('bFloorC', [[0, '#d9b47c'], [1, '#b8894f']]);
  lg('bRay', [[0, '#fff1c4', .55], [1, '#fff1c4', 0]]);

  var BACK = { l: 230, r: 1370, t: 110, b: 640 };
  var FRONT = { l: -880, r: 2480, b: 1500 };
  var wallPath = 'M' + BACK.l + ' ' + BACK.t + ' H' + BACK.r + ' V' + BACK.b + ' H' + BACK.l + 'z';
  var leftPath = 'M-1500 -700 L' + BACK.l + ' ' + BACK.t + ' V' + BACK.b + ' L' + FRONT.l + ' ' + FRONT.b + 'z';
  var rightPath = 'M3100 -700 L' + BACK.r + ' ' + BACK.t + ' V' + BACK.b + ' L' + FRONT.r + ' ' + FRONT.b + 'z';
  var floorPath = 'M' + BACK.l + ' ' + BACK.b + ' H' + BACK.r + ' L' + FRONT.r + ' ' + FRONT.b + ' H' + FRONT.l + 'z';
  var ceilPath = 'M-1500 -700 H3100 L' + BACK.r + ' ' + BACK.t + ' H' + BACK.l + 'z';

  // Fenster-Ausblick (Stuttgart)
  var WIN = { x: 560, y: 190, w: 380, h: 300 };
  var view = el('g', {}, svg);
  el('rect', { x: WIN.x, y: WIN.y, width: WIN.w, height: WIN.h, fill: 'url(#bSky)' }, view);
  var sunB = el('circle', { cx: WIN.x + 290, cy: WIN.y + 240, r: 40, fill: '#ffd98a', opacity: 0 }, view);
  var hills = el('path', { d: 'M' + WIN.x + ' ' + (WIN.y + 230) + ' q90 -50 190 -10 t190 -20 V' + (WIN.y + WIN.h) + ' H' + WIN.x + 'z', fill: '#3f4b5e' }, view);
  var tw = el('g', { fill: '#4a566a' }, view);
  el('path', { d: 'M' + (WIN.x + 120) + ' ' + (WIN.y + 230) + ' l4 -120 h8 l4 120z' }, tw);
  el('rect', { x: WIN.x + 114, y: WIN.y + 98, width: 28, height: 20, rx: 4 }, tw);
  el('rect', { x: WIN.x + 126, y: WIN.y + 60, width: 4, height: 40 }, tw);

  // Raum vorher
  var dirty = el('g', {}, svg);
  el('path', { d: ceilPath, fill: '#2f2c28' }, dirty);
  el('path', { d: wallPath + ' M' + WIN.x + ' ' + WIN.y + ' v' + WIN.h + ' h' + WIN.w + ' v-' + WIN.h + 'z', fill: 'url(#bWallD)', 'fill-rule': 'evenodd' }, dirty);
  el('path', { d: leftPath, fill: 'url(#bSideD)' }, dirty);
  el('path', { d: rightPath, fill: 'url(#bSideD)' }, dirty);
  el('path', { d: floorPath, fill: 'url(#bFloorD)' }, dirty);
  var stains = el('g', { fill: '#3a352e', opacity: .8 }, dirty);
  [[330, 250, 60, 40], [1200, 200, 70, 50], [450, 520, 50, 30], [1100, 470, 80, 40], [1280, 560, 40, 30]].forEach(function (s) { el('ellipse', { cx: s[0], cy: s[1], rx: s[2], ry: s[3] }, stains); });
  var planks = el('g', { stroke: '#22190f', 'stroke-width': 2, opacity: .6 }, dirty);
  for (var i = 0; i <= 24; i++) el('line', { x1: BACK.l + (BACK.r - BACK.l) * i / 24, y1: BACK.b, x2: FRONT.l + (FRONT.r - FRONT.l) * i / 24, y2: FRONT.b }, planks);
  el('rect', { x: WIN.x, y: WIN.y, width: WIN.w, height: WIN.h, fill: '#8a8f99', opacity: .35 }, dirty);
  el('path', { d: 'M' + (WIN.x + 40) + ' ' + (WIN.y + 20) + ' l60 70 l-20 30 l50 40 M' + (WIN.x + 300) + ' ' + (WIN.y + 30) + ' l-40 50', stroke: '#c8c8c8', 'stroke-width': 2, fill: 'none', opacity: .6 }, dirty);
  var webs = el('g', { stroke: '#a8a294', 'stroke-width': 1.5, fill: 'none', opacity: .7 }, dirty);
  [[BACK.l, BACK.t, 1], [BACK.r, BACK.t, -1]].forEach(function (w) {
    var x = w[0], y = w[1], d = w[2];
    el('path', { d: 'M' + x + ' ' + (y + 90) + ' L' + x + ' ' + y + ' L' + (x + 90 * d) + ' ' + y + ' M' + x + ' ' + y + ' L' + (x + 64 * d) + ' ' + (y + 64) + ' M' + x + ' ' + (y + 40) + ' Q' + (x + 24 * d) + ' ' + (y + 28) + ' ' + (x + 40 * d) + ' ' + y + ' M' + x + ' ' + (y + 72) + ' Q' + (x + 52 * d) + ' ' + (y + 52) + ' ' + (x + 72 * d) + ' ' + y }, webs);
  });
  // schiefe Bilder
  el('rect', { x: 300, y: 220, width: 120, height: 90, fill: '#6a5a44', stroke: '#3a2c1c', 'stroke-width': 6, transform: 'rotate(-7 360 265)' }, dirty);
  el('rect', { x: 1060, y: 230, width: 90, height: 120, fill: '#5a4a6a', stroke: '#3a2c1c', 'stroke-width': 6, transform: 'rotate(5 1105 290)' }, dirty);
  el('path', { d: 'M1240 130 h40 v40', stroke: '#6a5f50', 'stroke-width': 3, fill: 'none' }, dirty);

  // Raum nachher (wird freigelegt)
  var cp = el('clipPath', { id: 'bClean' }, defs);
  var cleanRect = el('rect', { x: 2200, y: -400, width: 3000, height: 2000 }, cp);
  var clean = el('g', { 'clip-path': 'url(#bClean)' }, svg);
  el('path', { d: ceilPath, fill: '#fbf7ef' }, clean);
  el('path', { d: wallPath + ' M' + WIN.x + ' ' + WIN.y + ' v' + WIN.h + ' h' + WIN.w + ' v-' + WIN.h + 'z', fill: 'url(#bWallC)', 'fill-rule': 'evenodd' }, clean);
  el('path', { d: leftPath, fill: 'url(#bSideC)' }, clean);
  el('path', { d: rightPath, fill: 'url(#bSideC)' }, clean);
  el('path', { d: floorPath, fill: 'url(#bFloorC)' }, clean);
  var planksC = el('g', { stroke: '#a77a44', 'stroke-width': 1.5, opacity: .5 }, clean);
  for (i = 0; i <= 24; i++) el('line', { x1: BACK.l + (BACK.r - BACK.l) * i / 24, y1: BACK.b, x2: FRONT.l + (FRONT.r - FRONT.l) * i / 24, y2: FRONT.b }, planksC);
  el('path', { d: 'M' + BACK.l + ' ' + (BACK.b - 14) + ' H' + BACK.r + ' V' + BACK.b + ' H' + BACK.l + 'z', fill: '#fffaf0' }, clean);
  var shine = el('g', { fill: '#fff', opacity: .0 }, clean);
  el('path', { d: 'M520 720 l200 -20 l60 260 l-300 30z', opacity: .25 }, shine);
  el('path', { d: 'M1000 700 l120 -10 l80 280 l-170 20z', opacity: .18 }, shine);

  // Fensterrahmen (immer)
  var frame = el('g', {}, svg);
  el('rect', { x: WIN.x - 10, y: WIN.y - 10, width: WIN.w + 20, height: WIN.h + 20, fill: 'none', stroke: '#c9a24a', 'stroke-width': 14 }, frame);
  el('path', { d: 'M' + (WIN.x + WIN.w / 2) + ' ' + WIN.y + ' v' + WIN.h + ' M' + WIN.x + ' ' + (WIN.y + WIN.h / 2) + ' h' + WIN.w, stroke: '#c9a24a', 'stroke-width': 8 }, frame);
  el('rect', { x: WIN.x - 30, y: WIN.y + WIN.h + 6, width: WIN.w + 60, height: 14, fill: '#d8c08a' }, frame);
  // Tür rechts (zur Wohnungstür)
  var doorway = el('path', { d: 'M1490 300 L1600 260 V880 L1490 760z', fill: '#16110b' }, svg);
  el('path', { d: 'M1490 300 L1600 260 V880 L1490 760z', fill: 'none', stroke: '#c9a24a', 'stroke-width': 8 }, svg);
  // Licht durch das Fenster (nachher)
  var rays = el('path', { d: 'M' + WIN.x + ' ' + WIN.y + ' h' + WIN.w + ' L1400 1300 H-40z', fill: 'url(#bRay)', opacity: 0 }, svg);
  // Deckenlampe
  el('line', { x1: 800, y1: -60, x2: 800, y2: 30, stroke: '#888', 'stroke-width': 3 }, svg);
  var lampShade = el('path', { d: 'M760 70 q40 -50 80 0z', fill: '#c9a24a' }, svg);

  // Möbel: hintere Reihe (y 660), vordere Reihe (y 900)
  var itemsG = el('g', {}, svg);
  var R = function (p, x, y, w, h, fill, ex) { var a = { x: x, y: y, width: w, height: h, fill: fill }; for (var k in ex) a[k] = ex[k]; return el('rect', a, p); };
  var C = function (p, cx, cy, r, fill, ex) { var a = { cx: cx, cy: cy, r: r, fill: fill }; for (var k in ex) a[k] = ex[k]; return el('circle', a, p); };
  var P = function (p, d, fill, ex) { var a = { d: d, fill: fill }; for (var k in ex) a[k] = ex[k]; return el('path', a, p); };
  var D = {
    shelf: function (g) { R(g, -90, -300, 180, 300, '#5c4630', { stroke: '#3d2b1a', 'stroke-width': 5 }); [-230, -160, -90].forEach(function (y) { R(g, -86, y, 172, 7, '#3d2b1a'); });
      [['#8a3f3f', -80, -296, 18, 64], ['#3f5a7a', -60, -290, 16, 58], ['#c9a24a', -42, -300, 20, 68], ['#6f8f5a', -20, -284, 14, 52], ['#a88c63', 0, -296, 22, 64], ['#5a4a6a', 26, -288, 16, 56]].forEach(function (b) { R(g, b[1], b[2], b[3], b[4], b[0]); });
      R(g, -78, -222, 60, 54, '#b8874a', { stroke: '#7a5a34', 'stroke-width': 2 }); R(g, -6, -214, 70, 46, '#a07a4a', { stroke: '#7a5a34', 'stroke-width': 2 });
      C(g, -40, -120, 22, '#d8d0c0'); R(g, 10, -150, 60, 58, '#3f5a7a'); R(g, -80, -80, 160, 72, '#4a3826'); },
    wardrobe: function (g) { R(g, -80, -330, 160, 330, '#7a5a3a', { stroke: '#4e3822', 'stroke-width': 5 }); P(g, 'M0 -326 V-6', 'none', { stroke: '#4e3822', 'stroke-width': 4 }); C(g, -12, -170, 5, '#2e2014'); C(g, 12, -170, 5, '#2e2014'); R(g, -76, -380, 70, 50, '#9b7b4e', { stroke: '#7a5a34', 'stroke-width': 2 }); R(g, 0, -366, 56, 36, '#a88c63', { stroke: '#7a5a34', 'stroke-width': 2 }); },
    tv: function (g) { R(g, -90, -90, 180, 90, '#5c4630'); R(g, -80, -80, 74, 70, '#4a3826'); R(g, 6, -80, 74, 70, '#4a3826'); P(g, 'M-70 -96 h140 l-10 -110 h-120z', '#2a2c30', { stroke: '#555', 'stroke-width': 4 }); R(g, -56, -196, 112, 90, '#3b4a5a'); },
    sofa: function (g) { R(g, -190, -150, 380, 80, '#7d6a52', { rx: 18 }); R(g, -190, -96, 380, 80, '#8c785e', { rx: 16 }); R(g, -210, -126, 44, 116, '#6d5b45', { rx: 16 }); R(g, 166, -126, 44, 116, '#6d5b45', { rx: 16 }); R(g, -170, -18, 14, 18, '#3d2b1a'); R(g, 156, -18, 14, 18, '#3d2b1a'); R(g, -120, -140, 80, 50, '#a49b8a', { rx: 10, transform: 'rotate(-8 -80 -115)' }); P(g, 'M40 -98 l40 -40 l30 40z', '#c8b8a0'); R(g, -40, -112, 90, 18, '#5a4a6a', { rx: 6 }); },
    boxes: function (g) { R(g, -110, -96, 110, 96, '#a07a4a', { stroke: '#7a5a34', 'stroke-width': 3 }); R(g, 4, -80, 96, 80, '#b08a58', { stroke: '#7a5a34', 'stroke-width': 3 }); R(g, -80, -180, 96, 84, '#9b7448', { stroke: '#7a5a34', 'stroke-width': 3 }); R(g, 20, -150, 70, 70, '#b8925e', { stroke: '#7a5a34', 'stroke-width': 3 }); P(g, 'M-80 -180 l20 -20 h56 l20 20', 'none', { stroke: '#7a5a34', 'stroke-width': 3 }); },
    bags: function (g) { P(g, 'M-120 0 q-14 -90 40 -100 q40 -24 64 10 q50 -10 56 40 q30 16 20 50z', '#25292f'); P(g, 'M-10 0 q-6 -70 40 -76 q54 2 56 76z', '#30353c'); P(g, 'M-70 -100 l12 -20 l12 20 M40 -76 l10 -16 l10 16', 'none', { stroke: '#555', 'stroke-width': 4 }); },
    armchair: function (g) { R(g, -90, -170, 180, 100, '#6d5034', { rx: 20 }); R(g, -90, -90, 180, 70, '#7d6040', { rx: 14 }); R(g, -104, -120, 36, 100, '#5a4029', { rx: 14 }); R(g, 68, -120, 36, 100, '#5a4029', { rx: 14 }); R(g, -76, -20, 12, 20, '#3d2b1a'); R(g, 64, -20, 12, 20, '#3d2b1a'); P(g, 'M-30 -170 l20 26 l30 -20', 'none', { stroke: '#4a3020', 'stroke-width': 3 }); },
    table: function (g) { R(g, -110, -70, 220, 14, '#6f5235'); R(g, -100, -56, 12, 56, '#4e3822'); R(g, 88, -56, 12, 56, '#4e3822'); R(g, -80, -110, 60, 40, '#d8d0c0', { transform: 'rotate(-6 -50 -90)' }); C(g, 30, -86, 16, '#8a8478'); R(g, 50, -96, 40, 26, '#a88c63'); P(g, 'M-20 -70 l16 -30 l14 30z', '#c8b8a0'); },
    lamp: function (g) { R(g, -5, -280, 10, 280, '#8a8478'); P(g, 'M-50 -280 l16 -60 h68 l16 60z', '#d8ccb0'); R(g, -36, -8, 72, 10, '#8a8478', { rx: 4 }); },
    plantD: function (g) { P(g, 'M-30 0 l-12 -70 h84 l-12 70z', '#6d4a2e'); P(g, 'M0 -70 q-40 -60 -30 -130 M0 -70 q50 -60 20 -140 M0 -70 q-10 -80 6 -160', 'none', { stroke: '#6b6a3a', 'stroke-width': 9, 'stroke-linecap': 'round' }); C(g, -28, -190, 14, '#7a7244'); C(g, 22, -200, 12, '#8a7a4a'); },
    rug: function (g) { P(g, 'M-40 0 l110 -250 l36 12 l-110 240z', '#8a3f3f'); P(g, 'M-26 -6 l104 -232', 'none', { stroke: '#c9a24a', 'stroke-width': 4, 'stroke-dasharray': '10 8' }); C(g, 88, -244, 18, '#6d2e2e'); }
  };
  var BACKY = 670, FRONTY = 940, WALKY = 800;
  function item(x, y, sc, draw) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ') scale(' + sc + ')' }, itemsG);
    var inner = el('g', {}, g); draw(inner);
    return { x: x, y: y, g: g, inner: inner };
  }
  var ITEMS = [
    item(330, BACKY, .8, D.wardrobe), item(1180, BACKY, .8, D.shelf), item(760, BACKY, .8, D.tv), item(500, BACKY, .8, D.plantD), item(1310, BACKY, .8, D.rug),
    item(660, FRONTY, 1, D.sofa), item(1080, FRONTY, 1, D.armchair), item(210, FRONTY, 1, D.boxes), item(1380, FRONTY, 1, D.bags), item(900, FRONTY - 40, .9, D.table), item(1000, BACKY, .8, D.lamp)
  ];
  // Hintere Reihe soll hinter den Personen liegen, vordere davor
  var peopleLayer = el('g', {}, svg), frontLayer = el('g', {}, svg);
  ITEMS.forEach(function (it) { if (it.y > WALKY) frontLayer.appendChild(it.g); });
  var puffs = el('g', { fill: '#d8cfbd' }, svg);
  var dust = el('g', { fill: '#e8dcc0' }, svg);
  var motes = [];
  for (i = 0; i < 40; i++) motes.push(el('circle', { cx: 0, cy: 0, r: Math.random() * 2.5 + 1, opacity: .4 }, dust));

  // Team
  var people = [new K.Person(peopleLayer, { skin: '#e0b089', hair: '#3b2a1a', scale: 1.55 }), new K.Person(peopleLayer, { skin: '#c68d5e', hair: '#1a1410', scale: 1.55 })];
  var EXIT = 1760, SPEED = 700, CARRY = 600;
  var order = [[7, 5, 0, 9, 2, 4], [8, 6, 1, 10, 3]];
  var paths = people.map(function (p, i) { return new K.Path().start(i * .6, EXIT, WALKY + i * 14); });
  ITEMS.forEach(function (it) { it.tPick = 1e9; });
  order.forEach(function (list, wi) {
    var P0 = paths[wi], y = WALKY + wi * 14;
    list.forEach(function (ii) {
      var it = ITEMS[ii];
      P0.to(it.x + (it.x > 900 ? -60 : 60), y, SPEED);
      it.tPick = P0.t; P0.wait(.5);
      P0.to(EXIT, y, CARRY, 'carry'); P0.wait(.3);
    });
  });
  var clearEnd = Math.max.apply(null, paths.map(function (p) { return p.t; }));
  // Reinigung: Person 1 fegt von rechts nach links, Person 2 putzt hinterher
  var sw = paths[0]; sw.wait(Math.max(0, clearEnd - sw.t) + .2);
  sw.to(1500, WALKY, SPEED); var s1 = sw.t; sw.to(140, WALKY, 340, 'sweep'); var s2 = sw.t; sw.to(EXIT, WALKY, SPEED);
  var p2 = paths[1]; p2.wait(Math.max(0, clearEnd - p2.t) + 1.2); p2.to(1500, WALKY + 14, SPEED); p2.to(160, WALKY + 14, 340, 'sweep'); p2.to(EXIT, WALKY + 14, SPEED);
  var END = Math.max(sw.t, p2.t);
  // Scroll-Bereiche
  var A0 = .08, A1 = .64, B1 = .84;
  function tAt(p) {
    if (p < A0) return 0;
    if (p < A1) return lerp(0, clearEnd, (p - A0) / (A1 - A0));
    if (p < B1) return lerp(clearEnd, END, (p - A1) / (B1 - A1));
    return END;
  }

  var caps = Array.prototype.slice.call(document.querySelectorAll('.cap-b'));
  var steps = Array.prototype.slice.call(document.querySelectorAll('.steps-b li'));
  var counter = document.querySelector('.count-b b');
  var faces = [-1, -1];
  function render(p) {
    var t = tAt(p);
    var after = ease(seg(p, B1 - .04, .95));
    // Gegenstände
    puffs.innerHTML = '';
    var gone = 0;
    ITEMS.forEach(function (it) {
      var k = seg(t, it.tPick, it.tPick + .45);
      if (k >= 1) gone++;
      it.inner.setAttribute('transform', 'scale(' + (1 - ease(k)).toFixed(3) + ')');
      it.g.style.opacity = k >= 1 ? 0 : 1;
      if (k > 0 && k < 1) for (var j = 0; j < 6; j++) el('circle', { cx: it.x + Math.cos(j * 1.1) * 90 * k, cy: it.y - 80 - Math.sin(j * 1.7) * 60 * k, r: 26 * (1 - k) + 6, opacity: (1 - k) * .7 }, puffs);
    });
    if (counter) counter.textContent = gone + ' / ' + ITEMS.length;
    // Reinigung (Wischlinie folgt der fegenden Person)
    var sx = 2200;
    if (t > s1) sx = t >= s2 ? -400 : lerp(1500, 140, (t - s1) / (s2 - s1)) + 40;
    if (p >= B1) sx = -400;
    cleanRect.setAttribute('x', sx.toFixed(1));
    shine.setAttribute('opacity', after);
    rays.setAttribute('opacity', (after * .9).toFixed(2));
    skyS[0].setAttribute('stop-color', mix('#3c4558', '#7fb2e8', ease(seg(p, A1, B1))));
    skyS[1].setAttribute('stop-color', mix('#6a6f7a', '#dbeaf7', ease(seg(p, A1, B1))));
    hills.setAttribute('fill', mix('#3f4b5e', '#7d9a76', ease(seg(p, A1, B1))));
    tw.setAttribute('fill', mix('#4a566a', '#8aa0bd', ease(seg(p, A1, B1))));
    sunB.setAttribute('opacity', after);
    sunB.setAttribute('cy', lerp(WIN.y + 260, WIN.y + 80, after));
    dust.setAttribute('opacity', (1 - ease(seg(p, A1, B1))) * .9);
    motes.forEach(function (m, j) {
      m.setAttribute('cx', (200 + (j * 137) % 1200 + Math.sin(p * 20 + j) * 30).toFixed(1));
      m.setAttribute('cy', (150 + (j * 89) % 700 + Math.cos(p * 16 + j) * 30).toFixed(1));
    });
    // Personen
    paths.forEach(function (P0, i) {
      var a = P0.at(t);
      if (a.moving) faces[i] = a.face;
      var vis = t > 0 && p < B1 + .02 && a.x < EXIT - 2;
      people[i].set(a.x, a.y, faces[i], a.moving ? t * 9 : 0, a.mode === 'carry' ? 'carry' : a.mode === 'sweep' ? 'sweep' : 'idle', vis);
    });
    var ph = p < A0 ? 0 : p < A1 ? 1 : p < B1 ? 2 : 3;
    caps.forEach(function (c, j) { c.classList.toggle('on', j === ph); });
    steps.forEach(function (s, j) { s.classList.toggle('on', j === ph); s.classList.toggle('done', j < ph); });
    document.querySelector('.scrolly').dataset.phase = ph;
  }

  function fit() {
    var w = svg.clientWidth || innerWidth, h = svg.clientHeight || innerHeight, a = w / h, vbx;
    if (a >= 1) { var H = Math.max(900, 1600 / a), W = H * a; vbx = [800 - W / 2, 1000 - H, W, H]; }
    else { var W2 = 920, H2 = W2 / a; vbx = [840 - W2 / 2, 1000 - H2 * .78, W2, H2]; }
    svg.setAttribute('viewBox', vbx.map(function (v) { return v.toFixed(1); }).join(' '));
  }
  fit(); addEventListener('resize', fit);

  function progress() {
    var r = track.getBoundingClientRect(), total = r.height - innerHeight;
    return K.clamp(-r.top / Math.max(1, total), 0, 1);
  }
  var qp = new URLSearchParams(location.search).get('p');
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; render(qp !== null ? Number(qp) : progress()); }); } }
  addEventListener('scroll', onScroll, { passive: true });
  render(qp !== null ? Number(qp) : progress());
  window.__sceneB = { render: render };
})();
