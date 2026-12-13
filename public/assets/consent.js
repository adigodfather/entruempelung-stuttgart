/* Cookie-Hinweis: Google Analytics wird nur nach ausdrücklicher Zustimmung geladen (DSGVO / TDDDG). */
(function () {
  'use strict';
  var KEY = 'ck-consent', id = (window.GA_ID || '').trim();
  var box = document.getElementById('ck');
  var preview = /[?&]cookies=1/.test(location.search);
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function loadGA() {
    if (!id || window.__gaLoaded) return;
    window.__gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function clearGA() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga/.test(n)) {
        document.cookie = n + '=; Max-Age=0; path=/';
        document.cookie = n + '=; Max-Age=0; path=/; domain=' + location.hostname.replace(/^www\./, '.');
      }
    });
  }
  function show() { if (box) { box.hidden = false; var y = box.querySelector('.ck-yes'); if (y) y.focus({ preventScroll: true }); } }
  function hide() { if (box) box.hidden = true; }
  if (box) {
    box.querySelector('.ck-yes').addEventListener('click', function () { set('yes'); hide(); loadGA(); });
    box.querySelector('.ck-no').addEventListener('click', function () {
      var was = get() === 'yes';
      set('no'); hide(); clearGA();
      if (was && window.__gaLoaded) location.reload();
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.ck-open'), function (b) {
    if (!id && !preview) { b.hidden = true; return; }
    b.addEventListener('click', show);
  });
  var c = get();
  if (c === 'yes') loadGA();
  else if ((id && !c) || preview) show();
})();
