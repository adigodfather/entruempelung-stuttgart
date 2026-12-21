/* Matthias Entrümpelung – Angebotsformular (5 Schritte)
 * Versand: POST (multipart/form-data) an die eigene Server-Funktion window.ANGEBOT_ENDPOINT (/api/cerere).
 * Die Funktion hängt den geheimen Header an und leitet an n8n weiter; der Browser kennt n8n nicht.
 * Ohne Funktion (leer oder auf *.github.io) läuft das Formular im Testbetrieb und bietet WhatsApp an.
 * Fotos: höchstens 25, nur Bilder, im Browser verkleinert (JPEG, zuerst 1600 px; wird es zusammen zu groß, kleiner).
 */
(function () {
  'use strict';
  var form = document.getElementById('of');
  if (!form) return;
  var T = JSON.parse(document.getElementById('of-t').textContent);
  var WA = '4917641682227';
  var MAX_PHOTOS = 25, MAX_MB = 150, T0 = Date.now();
  var BUDGET = 3.9 * 1048576; // alle Fotos zusammen (Server-Grenze 4,5 MB)
  var S = { step: 0, type: '', floors: '', ex: [0, 0, 0, 0, 0, 0], apt: '', more: 13, rooms: 0, lift: '', park: '', date: '', flex: false, mo: 0, lat: '', lon: '', photos: [] };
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
    $$('.ex[data-i]').forEach(function (x, i) { $('.ex-n', x).textContent = S.ex[i]; x.classList.toggle('on', S.ex[i] > 0); });
    $$('.ex[data-k]').forEach(function (x) { var v = S[x.dataset.k]; $('.ex-n', x).textContent = v; x.classList.toggle('on', v > 0); });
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
      if (S.apt) d.push(T.floorW + ' ' + (S.apt === 'more' ? S.more : (S.apt === '0' ? T.ground : S.apt)));
      if (S.lift) d.push(T.liftW + ': ' + (S.lift === 'ja' ? T.yes : T.no));
    }
    if (S.rooms) d.push(S.rooms + ' ' + T.roomsW);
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
      [T.sMsg, val('msg')],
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
    if (S.step === 1) { if (!(S.rooms >= 1 && S.rooms <= 99)) return T.errRooms; }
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
    if (cs) { S[cs.dataset.key] = b.dataset.v; render(); setErr(''); return; }
    var x = b.closest('.ex');
    // +/- Zähler: Extras (0–20), Zimmer (0–99), Etage ab 13 (13–60)
    var LIM = { rooms: [0, 99], more: [13, 60] }, d = b.classList.contains('ex-inc') ? 1 : -1;
    if (x && x.dataset.k) { var k = x.dataset.k; S[k] = Math.max(LIM[k][0], Math.min(LIM[k][1], S[k] + d)); if (k === 'rooms') setErr(''); render(); return; }
    if (x) { var i = Number(x.dataset.i); S.ex[i] = Math.max(0, Math.min(20, S.ex[i] + d)); render(); return; }
    if (b.closest('.cal-d')) { S.date = b.dataset.k; S.flex = false; setErr(''); render(); return; }
    if (b.classList.contains('cal-prev')) { S.mo = Math.max(0, S.mo - 1); render(); return; }
    if (b.classList.contains('cal-next')) { S.mo = Math.min(11, S.mo + 1); render(); return; }
    if (b.classList.contains('flex-btn')) { S.flex = !S.flex; if (S.flex) S.date = ''; setErr(''); render(); return; }
    if (b.classList.contains('geo-btn')) { locate(b); return; }
  });
  ['name', 'phone', 'place', 'msg'].forEach(function (n) { form.elements[n].addEventListener('input', renderSummary); });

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
      wohnung_etage: S.apt === 'more' ? String(S.more) : S.apt, aufzug: S.lift, parken: S.park, zimmer: String(S.rooms),
      name: val('name'), telefon: val('phone'), adresse: val('place'), nachricht: val('msg'), lat: S.lat, lon: S.lon,
      termin: S.flex ? 'flexibel' : S.date, fotos_anzahl: S.photos.length, einwilligung: form.elements.consent.checked ? 'ja' : 'nein',
      zusammenfassung: details(), gesendet: new Date().toISOString(), dauer_ms: Date.now() - T0, website: form.elements.website.value
    };
  }

  // Foto verkleinern (längste Seite side, JPEG). Klappt das nicht, wird das Original nur bis 3 MB genommen.
  function shrink(f, side, q) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b ? { blob: b, name: f.name.replace(/\.[^.]+$/, '') + '.jpg' } : fallback(f)); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(fallback(f)); };
      img.src = url;
    });
  }
  function fallback(f) { return /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 3 * 1048576 ? { blob: f, name: f.name } : null; }
  // so lange kleiner rechnen, bis alle Fotos zusammen ins Budget passen
  function shrinkAll(fs) {
    var steps = [[1600, .82], [1280, .78], [1024, .72], [900, .7], [800, .66], [700, .62], [600, .58]];
    function attempt(n) {
      return Promise.all(fs.map(function (f) { return shrink(f, steps[n][0], steps[n][1]); })).then(function (imgs) {
        imgs = imgs.filter(Boolean);
        var tot = imgs.reduce(function (a, x) { return a + x.blob.size; }, 0);
        if (tot <= BUDGET) return imgs;
        if (n < steps.length - 1) return attempt(n + 1);
        while (imgs.length && tot > BUDGET) tot -= imgs.pop().blob.size;
        return imgs;
      });
    }
    return fs.length ? attempt(0) : Promise.resolve([]);
  }

  // einfache Sperre im Browser: höchstens 3 Anfragen pro Stunde
  function limited() {
    try {
      var now = Date.now(), l = JSON.parse(localStorage.getItem('of-sent') || '[]').filter(function (x) { return now - x < 3600e3; });
      return l.length >= 3;
    } catch (e) { return false; }
  }
  function remember() {
    try {
      var now = Date.now(), l = JSON.parse(localStorage.getItem('of-sent') || '[]').filter(function (x) { return now - x < 3600e3; });
      l.push(now); localStorage.setItem('of-sent', JSON.stringify(l));
    } catch (e) { }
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

  function endpoint() {
    var u = (window.ANGEBOT_ENDPOINT || '').trim();
    if (!u || /\.github\.io$/.test(location.hostname) || location.protocol === 'file:') return '';
    return u;
  }

  function fail(msg) {
    fwd.disabled = false; fwd.textContent = T.send;
    setErr(msg || T.errSend);
    $('.of-err-wa').hidden = false; $('.of-err-wa').href = waText();
  }

  function send() {
    if (form.elements.website.value) { finish(false); return; } // Spam-Schutz: verstecktes Feld ausgefüllt
    var url = endpoint();
    if (!url) { finish(true); return; }
    if (limited()) { fail(T.errLimit); return; }
    fwd.disabled = true; fwd.textContent = S.photos.length ? T.preparing : T.sending;
    shrinkAll(S.photos).then(function (imgs) {
      var fd = new FormData(), p = payload();
      p.fotos_anzahl = imgs.length;
      Object.keys(p).forEach(function (k) { fd.append(k, String(p[k])); });
      imgs.forEach(function (x, i) { fd.append('foto_' + (i + 1), x.blob, x.name); });
      fwd.textContent = T.sending;
      return fetch(url, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 429) throw new Error('limit');
        if (!r.ok || !j.ok) throw new Error((j.error || 'http') + ' ' + (j.status || r.status) + (j.hint ? ': ' + j.hint : ''));
        remember();
        finish(false);
      });
    }).catch(function (err) {
      var m = err && err.message || '';
      if (window.console) console.warn('Formular-Fehler:', m);
      fail(m === 'limit' ? T.errLimit : T.errSend + (m ? ' (' + m + ')' : ''));
    });
  }

  render();
})();
