/* Kleines Animations-Werkzeug für die Konzept-Animationen (SVG, ohne Bibliotheken). */
(function (W) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  // Abschnitt-Fortschritt: 0 vor a, 1 nach b
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }

  /* Ein Mitarbeiter: Arbeitskleidung in Marineblau mit goldenem Streifen und Kappe. */
  function Person(parent, o) {
    o = o || {};
    var skin = o.skin || '#e0b089', hair = o.hair || '#3b2a1a', s = o.scale || 1;
    var g = el('g', { 'class': 'person' }, parent);
    var inner = el('g', {}, g);
    this.g = g; this.inner = inner; this.s = s;
    el('ellipse', { cx: 0, cy: 0, rx: 22, ry: 5, fill: '#000', opacity: .25 }, inner);
    var legB = el('g', {}, inner), legF = el('g', {}, inner);
    [legB, legF].forEach(function (lg, i) {
      el('rect', { x: -6, y: -58, width: 12, height: 56, rx: 5, fill: i ? '#1d2c4a' : '#16223a' }, lg);
      el('rect', { x: -7, y: -6, width: 18, height: 8, rx: 3, fill: '#111' }, lg);
    });
    var armB = el('g', {}, inner);
    el('rect', { x: -5, y: 0, width: 10, height: 44, rx: 5, fill: '#1a2843' }, armB);
    el('circle', { cx: 0, cy: 46, r: 5.5, fill: skin }, armB);
    var torso = el('g', {}, inner);
    el('rect', { x: -16, y: -112, width: 32, height: 58, rx: 10, fill: '#1f3157' }, torso);
    el('rect', { x: -16, y: -84, width: 32, height: 6, fill: '#c9a24a' }, torso);
    el('rect', { x: -16, y: -60, width: 32, height: 8, rx: 3, fill: '#16223a' }, torso);
    var head = el('g', {}, inner);
    el('rect', { x: -5, y: -120, width: 10, height: 10, fill: skin }, head);
    el('circle', { cx: 0, cy: -133, r: 14, fill: skin }, head);
    el('path', { d: 'M-14 -134 q0 -16 14 -16 q15 0 15 16 z', fill: hair }, head);
    el('path', { d: 'M-15 -137 q1 -15 15 -15 q15 0 15 15 h9 v4 h-39 z', fill: '#c9a24a' }, head); // Kappe
    el('circle', { cx: 6, cy: -132, r: 1.8, fill: '#1a1a1a' }, head);
    var box = el('g', { opacity: 0 }, inner);
    el('rect', { x: -4, y: -112, width: 50, height: 40, rx: 3, fill: '#b8874a', stroke: '#8d6431', 'stroke-width': 2 }, box);
    el('rect', { x: 17, y: -112, width: 8, height: 40, fill: '#d7b46a' }, box);
    var broom = el('g', { opacity: 0 }, inner);
    el('line', { x1: 8, y1: -96, x2: 44, y2: -2, stroke: '#c8a46e', 'stroke-width': 5, 'stroke-linecap': 'round' }, broom);
    el('rect', { x: 30, y: -6, width: 34, height: 9, rx: 3, fill: '#c9a24a' }, broom);
    var armF = el('g', {}, inner);
    el('rect', { x: -5, y: 0, width: 10, height: 44, rx: 5, fill: '#24375f' }, armF);
    el('circle', { cx: 0, cy: 46, r: 5.5, fill: skin }, armF);
    this.p = { legB: legB, legF: legF, armB: armB, armF: armF, box: box, broom: broom, torso: torso, head: head };
  }
  Person.prototype.set = function (x, y, face, phase, mode, visible) {
    var p = this.p, sw = Math.sin(phase) * 26, carry = mode === 'carry', sweep = mode === 'sweep';
    this.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + (face < 0 ? -this.s : this.s) + ',' + this.s + ')');
    this.g.style.opacity = visible === false ? 0 : 1;
    var bob = Math.abs(Math.cos(phase)) * 2.5;
    this.inner.setAttribute('transform', 'translate(0,' + (-bob).toFixed(1) + ')');
    p.legF.setAttribute('transform', 'rotate(' + sw.toFixed(1) + ',0,-56)');
    p.legB.setAttribute('transform', 'rotate(' + (-sw).toFixed(1) + ',0,-56)');
    if (carry) {
      p.armF.setAttribute('transform', 'translate(0,-104) rotate(-78)');
      p.armB.setAttribute('transform', 'translate(0,-104) rotate(-70)');
    } else if (sweep) {
      var b = Math.sin(phase * 1.6) * 14;
      p.armF.setAttribute('transform', 'translate(0,-104) rotate(' + (-38 + b).toFixed(1) + ')');
      p.armB.setAttribute('transform', 'translate(0,-104) rotate(' + (-30 + b).toFixed(1) + ')');
      p.broom.setAttribute('transform', 'rotate(' + (b * .6).toFixed(1) + ',8,-96)');
    } else {
      p.armF.setAttribute('transform', 'translate(0,-104) rotate(' + (-sw * .8).toFixed(1) + ')');
      p.armB.setAttribute('transform', 'translate(0,-104) rotate(' + (sw * .8).toFixed(1) + ')');
    }
    p.box.setAttribute('opacity', carry ? 1 : 0);
    p.broom.setAttribute('opacity', sweep ? 1 : 0);
  };

  /* Weg aus Wegpunkten mit Zeiten: [{t,x,y,mode}] */
  function Path() { this.k = []; this.t = 0; this.x = 0; this.y = 0; this.mode = 'walk'; }
  Path.prototype.start = function (t, x, y) { this.t = t; this.x = x; this.y = y; this.k.push({ t: t, x: x, y: y, mode: 'idle' }); return this; };
  Path.prototype.to = function (x, y, speed, mode) {
    var d = Math.hypot(x - this.x, y - this.y), dt = d / (speed || 300);
    this.t += dt; this.x = x; this.y = y;
    this.k.push({ t: this.t, x: x, y: y, mode: mode || 'walk' });
    return this;
  };
  Path.prototype.wait = function (dt, mode) { this.t += dt; this.k.push({ t: this.t, x: this.x, y: this.y, mode: mode || 'idle' }); return this; };
  Path.prototype.at = function (t) {
    var k = this.k;
    if (t <= k[0].t) return { x: k[0].x, y: k[0].y, moving: false, face: 1, mode: 'idle', dist: 0 };
    for (var i = 1; i < k.length; i++) {
      if (t <= k[i].t) {
        var a = k[i - 1], b = k[i], f = (t - a.t) / Math.max(1e-6, b.t - a.t);
        var moving = a.x !== b.x || a.y !== b.y;
        return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), moving: moving, face: b.x < a.x ? -1 : 1, mode: b.mode, seg: i };
      }
    }
    var l = k[k.length - 1];
    return { x: l.x, y: l.y, moving: false, face: 1, mode: 'idle' };
  };

  W.Kit = { el: el, clamp: clamp, ease: ease, lerp: lerp, mix: mix, seg: seg, Person: Person, Path: Path };
})(window);
