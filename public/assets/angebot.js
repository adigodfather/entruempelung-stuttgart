/* Entrümpelung Stuttgart – Angebotsformular (5 Schritte)
 * Versand: POST (multipart/form-data) an window.ANGEBOT_WEBHOOK (siehe assets/config.js).
 * Ist keine Adresse eingetragen, läuft das Formular im Testbetrieb und bietet den Versand per WhatsApp an.
 */
(function () {
  'use strict';
  var form = document.getElementById('of');
  if (!form) return;
  var T = JSON.parse(document.getElementById('of-t').textContent);
  var WA = '4917641682227';
  var MAX_PHOTOS = 10, MAX_MB = 25;
  var S = { step: 0, type: '', floors: '', ex: [0, 0, 0, 0, 0, 0], apt: '', more: '', lift: '', park: '', date: '', flex: false, mo: 0, lat: '', lon: '', photos: [] };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var errEl = $('.of-err'), back = $('.of-back'), fwd = $('.of-fwd');

  function setErr(m) { errEl.textContent = m || ''; errEl.hidden = !m; }

  function render() {
    $$('[data-step]', form).forEach(function (s) { s.hidden = Number(s.dataset.step) !== S.step; });
    $$('[data-show]', form).forEach(function (s) { s.hidden = s.dataset.show !== S.type; });
    $$('.bar li').forEach(function (li, i) {
      li.classList.toggle('done', i < S.step); li.classList.toggle('cur', i === S.step);
      if (i === S.step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $$('.type').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.type ? 'true' : 'false'); });
    $$('.chipset').forEach(function (c) {
      $$('button', c).forEach(function (b) { b.setAttribute('aria-pressed', S[c.dataset.key] === b.dataset.v ? 'true' : 'false'); });
    });
    $$('.ex').forEach(function (x, i) { $('.ex-n', x).textContent = S.ex[i]; x.classList.toggle('on', S.ex[i] > 0); });
    $('.more-wrap').hidden = S.apt !== 'more';
    $('.flex-btn').setAttribute('aria-pressed', S.flex ? 'true' : 'false');
    back.hidden = S.step === 0;
    fwd.textContent = S.step === 4 ? T.send : T.next + ' →';
    renderCal();
    renderSummary();
  }

  function fmtDate(k) {
    var p = k.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(T.locale, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function details() {
    var d = [];
    if (S.type === 'haus') {
      if (S.floors) d.push(S.floors + ' ' + T.floorsW);
      S.ex.forEach(function (n, i) { if (n) d.push(n + '× ' + T.extras[i]); });
    }
    if (S.type === 'wohnung') {
      if (S.apt) d.push(T.floorW + ' ' + (S.apt === 'more' ? (S.more || '13+') : (S.apt === '0' ? T.ground : S.apt)));
      if (S.lift) d.push(T.liftW + ': ' + (S.lift === 'ja' ? T.yes : T.no));
    }
    if (S.park) d.push(T.parkW + ': ' + (S.park === 'ja' ? T.yes : T.no));
    return d.join(', ');
  }

  function val(n) { return (form.elements[n].value || '').trim(); }

  function summaryRows() {
    return [
      [T.sType, S.type ? (S.type === 'haus' ? T.house : T.flat) : ''],
      [T.sDetails, details()],
      [T.sContact, [val('name'), val('phone'), val('place')].filter(Boolean).join(' · ')],
      [T.sDate, S.flex ? T.flexible : (S.date ? fmtDate(S.date) : '')],
      [T.sPhotos, S.photos.length ? String(S.photos.length) : '']
    ];
  }

  function renderSummary() {
    var dl = $('.sum');
    dl.innerHTML = '';
    summaryRows().forEach(function (r) {
      var w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = r[0]; dd.textContent = r[1] || '–';
      w.appendChild(dt); w.appendChild(dd); dl.appendChild(w);
    });
  }

  function renderCal() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var first = new Date(today.getFullYear(), today.getMonth() + S.mo, 1);
    var lead = (first.getDay() + 6) % 7, dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    $('.cal-m').textContent = first.toLocaleDateString(T.locale, { month: 'long', year: 'numeric' });
    $('.cal-prev').disabled = S.mo === 0;
    $('.cal-next').disabled = S.mo >= 11;
    var g = $('.cal-d');
    g.innerHTML = '';
    for (var i = 0; i < lead; i++) g.appendChild(document.createElement('span'));
    for (var d = 1; d <= dim; d++) {
      var dt = new Date(first.getFullYear(), first.getMonth(), d);
      var key = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = d; b.dataset.k = key;
      b.disabled = dt < today || dt.getDay() === 0;
      b.setAttribute('aria-label', dt.toLocaleDateString(T.locale, { weekday: 'long', day: 'numeric', month: 'long' }));
      b.setAttribute('aria-pressed', S.date === key ? 'true' : 'false');
      g.appendChild(b);
    }
  }

  function validate() {
    if (S.step === 0 && !S.type) return T.errType;
    if (S.step === 2) {
      if (!val('name') || !val('phone') || !val('place')) return T.errContact;
      if (val('phone').replace(/[^0-9]/g, '').length < 6) return T.errPhone;
    }
    if (S.step === 3 && !S.date && !S.flex) return T.errDate;
    if (S.step === 4 && !form.elements.consent.checked) return T.errConsent;
    return '';
  }

  function go(n) { S.step = n; setErr(''); render(); var top = $('.of-card'); if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' }); }

  // Klicks
  form.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('type')) { S.type = b.dataset.v; go(1); return; }
    var cs = b.closest('.chipset');
    if (cs) { S[cs.dataset.key] = b.dataset.v; if (cs.dataset.key === 'apt' && b.dataset.v === 'more') setTimeout(function () { form.elements.more.focus(); }, 0); render(); setErr(''); return; }
    var x = b.closest('.ex');
    if (x) { var i = Number(x.dataset.i); S.ex[i] = Math.max(0, Math.min(20, S.ex[i] + (b.classList.contains('ex-inc') ? 1 : -1))); render(); return; }
    if (b.closest('.cal-d')) { S.date = b.dataset.k; S.flex = false; setErr(''); render(); return; }
    if (b.classList.contains('cal-prev')) { S.mo = Math.max(0, S.mo - 1); render(); return; }
    if (b.classList.contains('cal-next')) { S.mo = Math.min(11, S.mo + 1); render(); return; }
    if (b.classList.contains('flex-btn')) { S.flex = !S.flex; if (S.flex) S.date = ''; setErr(''); render(); return; }
    if (b.classList.contains('geo-btn')) { locate(b); return; }
  });
  form.elements.more.addEventListener('input', function () { S.more = this.value; renderSummary(); });
  ['name', 'phone', 'place'].forEach(function (n) { form.elements[n].addEventListener('input', renderSummary); });

  function locate(b) {
    if (!navigator.geolocation) { b.textContent = T.geoFail; return; }
    b.textContent = T.geoWait;
    navigator.geolocation.getCurrentPosition(function (p) {
      S.lat = p.coords.latitude.toFixed(5); S.lon = p.coords.longitude.toFixed(5);
      b.textContent = T.geoOk + ' ✓';
    }, function () { b.textContent = T.geoFail; }, { enableHighAccuracy: true, timeout: 15000 });
  }

  var fileIn = form.elements.photos, info = $('.ph-info');
  fileIn.addEventListener('change', function () {
    var fs = Array.prototype.slice.call(fileIn.files || []).filter(function (f) { return /^image\//.test(f.type); });
    var msg = '';
    if (fs.length > MAX_PHOTOS) { fs = fs.slice(0, MAX_PHOTOS); msg = T.tooMany; }
    var tot = 0;
    fs = fs.filter(function (f) { tot += f.size; return tot <= MAX_MB * 1048576; });
    if (tot > MAX_MB * 1048576) msg = T.tooBig;
    S.photos = fs;
    info.textContent = fs.length ? fs.length + T.photosSel + (msg ? ' · ' + msg : '') : T.noPhotos;
    renderSummary();
  });

  back.addEventListener('click', function () { go(Math.max(0, S.step - 1)); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = validate();
    if (m) { setErr(m); return; }
    if (S.step < 4) { go(S.step + 1); return; }
    send();
  });

  function payload() {
    return {
      sprache: T.lang, objekt: S.type, etagen: S.floors,
      keller: S.ex[0], dachboden: S.ex[1], kellerabteil: S.ex[2], garage: S.ex[3], gartenhaus: S.ex[4], sonstige: S.ex[5],
      wohnung_etage: S.apt === 'more' ? (S.more || '13+') : S.apt, aufzug: S.lift, parken: S.park,
      name: val('name'), telefon: val('phone'), adresse: val('place'), lat: S.lat, lon: S.lon,
      termin: S.flex ? 'flexibel' : S.date, fotos_anzahl: S.photos.length, einwilligung: 'ja',
      zusammenfassung: details(), gesendet: new Date().toISOString()
    };
  }

  function waText() {
    var lines = [T.waIntro];
    summaryRows().forEach(function (r) { if (r[1]) lines.push(r[0] + ': ' + r[1]); });
    if (S.lat) lines.push('GPS: https://maps.google.com/?q=' + S.lat + ',' + S.lon);
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function finish(demo) {
    $('.of-flow').hidden = true;
    var d = $('.of-done');
    d.hidden = false;
    $('.done-ok', d).hidden = demo;
    $('.done-demo', d).hidden = !demo;
    $('.done-wa', d).href = waText();
    d.scrollIntoView({ block: 'start' });
    $('h2', d).focus();
  }

  function send() {
    if (form.elements.website.value) { finish(false); return; } // Spam-Schutz
    var url = (window.ANGEBOT_WEBHOOK || '').trim();
    if (!url) { finish(true); return; }
    var fd = new FormData(), p = payload();
    Object.keys(p).forEach(function (k) { fd.append(k, String(p[k])); });
    S.photos.forEach(function (f, i) { fd.append('foto_' + (i + 1), f, f.name); });
    fwd.disabled = true; fwd.textContent = T.sending;
    fetch(url, { method: 'POST', body: fd }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      finish(false);
    }).catch(function () {
      fwd.disabled = false; fwd.textContent = T.send;
      setErr(T.errSend);
      $('.of-err-wa').hidden = false; $('.of-err-wa').href = waText();
    });
  }

  render();
})();
