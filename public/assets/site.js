/* Entrümpelung Stuttgart – Startseite: Sprache, Animation, Vorher/Nachher */
(function () {
  'use strict';

  // Sprachauswahl: auf Touch-Geräten per Tippen öffnen
  document.querySelectorAll('.lng').forEach(function (l) {
    var b = l.querySelector('button');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var o = l.classList.toggle('open');
      b.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
    document.addEventListener('click', function () { l.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); });
  });

  // Haus-Animation: startet, wenn sie sichtbar wird
  var hs = document.querySelector('.hs');
  if (hs) {
    var svg = hs.querySelector('svg');
    var mq = window.matchMedia('(max-width: 760px)');
    var fit = function () { svg.setAttribute('viewBox', mq.matches ? '250 50 950 550' : '0 0 1200 600'); };
    fit();
    if (mq.addEventListener) mq.addEventListener('change', fit);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { hs.classList.remove('wait'); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(hs);
    } else { hs.classList.remove('wait'); }
    var rp = hs.querySelector('.hs-replay');
    if (rp) rp.addEventListener('click', function () {
      hs.classList.remove('wait'); hs.classList.add('off');
      void hs.offsetWidth;
      setTimeout(function () { hs.classList.remove('off'); }, 60);
    });
  }

  // Vorher/Nachher-Lightbox
  var lb = document.getElementById('lb');
  if (!lb) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.wk'));
  var imgB = lb.querySelector('.ba-b'), imgA = lb.querySelector('.ba-a'), line = lb.querySelector('.ba-line');
  var range = lb.querySelector('input[type=range]'), title = lb.querySelector('.lb-t'), cnt = lb.querySelector('.lb-n');
  var cur = 0, last = null;
  var setPos = function (p) {
    imgB.style.clipPath = 'inset(0 ' + (100 - p) + '% 0 0)';
    line.style.left = p + '%';
    range.value = p;
  };
  var show = function (i) {
    cur = (i + cards.length) % cards.length;
    var c = cards[cur];
    imgB.src = c.dataset.before; imgB.alt = c.dataset.label + ', ' + lb.dataset.before;
    imgA.src = c.dataset.after; imgA.alt = c.dataset.label + ', ' + lb.dataset.after;
    title.textContent = c.dataset.label;
    cnt.textContent = (cur + 1) + ' / ' + cards.length;
    setPos(50);
  };
  var open = function (i) {
    last = document.activeElement;
    show(i); lb.hidden = false; document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-x').focus();
  };
  var close = function () {
    lb.hidden = true; document.body.style.overflow = '';
    if (last) last.focus();
  };
  cards.forEach(function (c, i) { c.addEventListener('click', function () { open(i); }); });
  range.addEventListener('input', function () { setPos(Number(range.value)); });
  lb.querySelector('.lb-x').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' && e.target !== range) show(cur - 1);
    if (e.key === 'ArrowRight' && e.target !== range) show(cur + 1);
  });
})();

/* Kennzahlen: zählen hoch, sobald sie sichtbar werden */
(function () {
  'use strict';
  var box = document.querySelector('.facts');
  if (!box) return;
  var nums = Array.prototype.slice.call(box.querySelectorAll('[data-count]'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  box.classList.add('anim');
  nums.forEach(function (n) {
    var m = n.dataset.count.match(/^(\d+)(.*)$/);
    n.dataset.to = m ? m[1] : '0'; n.dataset.suf = m ? m[2] : n.dataset.count;
    n.textContent = (m ? '0' : '') + n.dataset.suf;
  });
  function run() {
    box.classList.add('in');
    var t0 = performance.now(), dur = 1800;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      nums.forEach(function (n, i) {
        var to = Number(n.dataset.to), d = Math.min(1, Math.max(0, (e * 1.15) - i * .05));
        n.textContent = Math.max(k > 0 ? 1 : 0, Math.round(to * Math.min(1, d))) + n.dataset.suf;
      });
      if (k < 1) requestAnimationFrame(step); else nums.forEach(function (n) { n.textContent = n.dataset.count; });
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); }
  }, { threshold: .4 });
  io.observe(box);
})();
