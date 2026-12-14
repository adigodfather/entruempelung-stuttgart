/**
 * Server-Funktion für das Angebotsformular (Vercel Function): POST /api/cerere
 *
 * Nimmt das Formular vom Browser an, prüft es (Spam-Schutz, Pflichtfelder, Fotos),
 * hängt den geheimen Header an und leitet alles an den n8n-Webhook weiter.
 * Der Browser sieht weder die n8n-Adresse noch den Schlüssel.
 *
 * Umgebungsvariablen (NIE in Dateien im Repo eintragen):
 *   N8N_WEBHOOK_URL    Adresse des n8n-Webhooks (Production URL des Webhook-Knotens)
 *   N8N_HEADER_NAME    Name des Headers aus dem n8n-Credential „Header Auth ANDREI MATEI“
 *   N8N_HEADER_VALUE   Wert dieses Headers
 *   ALLOWED_ORIGINS    optional, Komma-Liste erlaubter Herkünfte, z. B. https://www.example.com
 * Lokal: Datei .env.local im Projektordner (steht in .gitignore). Online: Vercel → Project → Settings → Environment Variables.
 */

const MAX_PHOTOS = 25;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;   // pro Foto (im Browser schon verkleinert)
const MAX_BODY_BYTES = 4.5 * 1024 * 1024;  // Grenze von Vercel für Funktionen
const MIN_FILL_MS = 4000;                   // schneller ausgefüllt = wahrscheinlich ein Bot
const RATE_MAX = 5, RATE_WINDOW_MS = 10 * 60 * 1000;

const FIELDS = {
  sprache: 5, objekt: 20, etagen: 10, keller: 3, dachboden: 3, kellerabteil: 3, garage: 3, gartenhaus: 3, sonstige: 3,
  wohnung_etage: 10, aufzug: 10, parken: 10, name: 120, telefon: 40, adresse: 200, nachricht: 1000,
  lat: 20, lon: 20, termin: 20, zusammenfassung: 600, gesendet: 40, zimmer: 3
};

// Einfache Sperre pro IP (gilt je Server-Instanz; für harten Schutz zusätzlich eine Vercel-Firewall-Regel)
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > RATE_MAX;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

function originAllowed(request) {
  const env = cfg();
  const origin = request.headers.get('origin');
  if (!origin) return true; // manche Browser senden bei gleicher Herkunft keinen Origin
  let host = '';
  try { host = new URL(origin).host; } catch { return false; }
  const own = [request.headers.get('x-forwarded-host'), request.headers.get('host')];
  try { own.push(new URL(request.url).host); } catch { }
  const extra = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return own.includes(host) || extra.includes(origin);
}

// Werte bereinigen: Leerzeichen, Zeilenumbrüche und versehentlich mitkopierte Anführungszeichen entfernen
const clean = (v) => String(v || '').trim().replace(/^["']|["']$/g, '').trim();
function cfg() {
  const e = process.env;
  return { N8N_WEBHOOK_URL: clean(e.N8N_WEBHOOK_URL), N8N_HEADER_NAME: clean(e.N8N_HEADER_NAME), N8N_HEADER_VALUE: clean(e.N8N_HEADER_VALUE), ALLOWED_ORIGINS: e.ALLOWED_ORIGINS || '' };
}

export async function POST(request) {
  const env = cfg();
  if (!env.N8N_WEBHOOK_URL || !env.N8N_HEADER_NAME || !env.N8N_HEADER_VALUE) {
    return json({ ok: false, error: 'config', message: 'Server ist noch nicht eingerichtet (Umgebungsvariablen fehlen).' }, 500);
  }
  if (!originAllowed(request)) return json({ ok: false, error: 'origin' }, 403);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY_BYTES) return json({ ok: false, error: 'too_large' }, 413);
  const ip = (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  if (rateLimited(ip)) return json({ ok: false, error: 'limit' }, 429);

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'bad_request' }, 400); }

  // Spam-Schutz: verstecktes Feld ausgefüllt oder viel zu schnell → still „ok“, aber nichts weiterleiten
  const dauer = Number(form.get('dauer_ms') || 0);
  if ((form.get('website') || '').toString().trim() || dauer < MIN_FILL_MS) return json({ ok: true });

  const data = {};
  for (const [k, max] of Object.entries(FIELDS)) data[k] = (form.get(k) || '').toString().trim().slice(0, max);

  const missing = [];
  if (!data.name) missing.push('name');
  if (data.telefon.replace(/[^0-9]/g, '').length < 6) missing.push('telefon');
  if (!data.adresse) missing.push('adresse');
  if (!['haus', 'wohnung'].includes(data.objekt)) missing.push('objekt');
  if ((form.get('einwilligung') || '').toString() !== 'ja') missing.push('einwilligung');
  if (missing.length) return json({ ok: false, error: 'invalid', fields: missing }, 400);

  const photos = [];
  for (const [k, v] of form.entries()) {
    if (!/^foto_\d+$/.test(k) || typeof v === 'string') continue;
    if (!/^image\/(jpeg|png|webp)$/.test(v.type) || v.size > MAX_PHOTO_BYTES) continue;
    photos.push(v);
    if (photos.length >= MAX_PHOTOS) break;
  }
  // Zimmeranzahl in das Feld einfügen, das der n8n-Workflow schon in der Telegram-Nachricht zeigt
  // (Haus: „Etaje: 2 · Camere: 10“, Wohnung: „Etaj: 3 · Camere: 4“) – so muss der Workflow nicht geändert werden.
  const zimmer = data.zimmer.replace(/[^0-9]/g, '');
  if (zimmer) {
    if (data.objekt === 'haus') data.etagen = (data.etagen || '–') + ' · Camere: ' + zimmer;
    else data.wohnung_etage = (data.wohnung_etage === '0' ? 'parter' : (data.wohnung_etage || '–')) + ' · Camere: ' + zimmer;
  }
  data.fotos_anzahl = String(photos.length);
  data.einwilligung = 'ja';

  const out = new FormData();
  out.append('data', JSON.stringify(data));
  photos.forEach((f, i) => out.append('foto_' + (i + 1), f, 'foto_' + (i + 1) + (f.type === 'image/png' ? '.png' : f.type === 'image/webp' ? '.webp' : '.jpg')));

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(env.N8N_WEBHOOK_URL, {
      method: 'POST',
      body: out,
      headers: { [env.N8N_HEADER_NAME]: env.N8N_HEADER_VALUE },
      signal: ctrl.signal
    });
    const answer = await r.json().catch(() => ({}));
    if (!r.ok || answer.ok === false) {
      // Fehler von n8n sichtbar machen (ohne Adresse oder Schlüssel), damit man ihn im Browser/Log sieht
      const hint = r.status === 403 || r.status === 401 ? 'n8n lehnt den Header ab (Name/Wert prüfen)'
        : r.status === 404 ? 'Webhook nicht aktiv oder falsche Adresse (Production-URL, Workflow veröffentlicht?)'
        : r.status >= 500 ? 'Fehler im n8n-Workflow (n8n → Executions ansehen)' : '';
      console.error('n8n antwortet', r.status, answer.message || '', hint);
      return json({ ok: false, error: 'n8n', status: r.status, message: String(answer.message || '').slice(0, 300), hint }, 502);
    }
    return json({ ok: true });
  } catch (e) {
    console.error('n8n nicht erreichbar', e && e.name, e && e.message);
    return json({ ok: false, error: 'n8n_unreachable', message: e && e.name === 'AbortError' ? 'Zeitüberschreitung (25 s)' : String(e && e.message || '').slice(0, 200) }, 502);
  } finally {
    clearTimeout(timer);
  }
}

// Diagnose ohne Geheimnisse: /api/cerere?diag=1
// Zeigt, ob die drei Variablen gesetzt sind, ob die Adresse eine Production-URL ist und was n8n auf ein GET antwortet
// (ein GET startet den Workflow nicht; n8n meldet nur, ob der POST-Webhook aktiv ist).
export async function GET(request) {
  const env = process.env;
  if (new URL(request.url).searchParams.get('diag') !== '1') return json({ ok: false, error: 'method' }, 405);
  const url = env.N8N_WEBHOOK_URL || '';
  const out = {
    env: { N8N_WEBHOOK_URL: !!url, N8N_HEADER_NAME: !!env.N8N_HEADER_NAME, N8N_HEADER_VALUE: !!env.N8N_HEADER_VALUE },
    urlArt: /\/webhook-test\//.test(url) ? 'TEST-URL (falsch, Production-URL nehmen)' : /\/webhook\//.test(url) ? 'production' : url ? 'unbekannt' : 'fehlt',
    leerzeichenOderAnfuehrungszeichen: /^[\s"']|[\s"']$/.test(url) || /^[\s"']|[\s"']$/.test(env.N8N_HEADER_NAME || '') || /^[\s"']|[\s"']$/.test(env.N8N_HEADER_VALUE || ''),
    headerNameGueltig: /^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(clean(env.N8N_HEADER_NAME)),
    laengeHeaderWert: clean(env.N8N_HEADER_VALUE).length,
  };
  if (url) {
    try {
      const r = await fetch(clean(url), { method: 'GET', signal: AbortSignal.timeout(10000) });
      const t = (await r.text()).slice(0, 300);
      out.n8n = { status: r.status, antwort: t };
      out.webhookAktiv = /POST/i.test(t) ? 'ja (POST registriert)' : /not registered/i.test(t) ? 'NEIN: Workflow nicht veröffentlicht oder Pfad falsch' : 'unklar';
    } catch (e) { out.n8n = { fehler: String(e && e.message || e).slice(0, 200) }; }
    // Probe-POST mit absichtlich leeren Daten: n8n prüft den Header und lehnt die Daten ab (kein Telegram, keine Tabelle)
    try {
      const c = cfg(), fd = new FormData();
      fd.append('data', JSON.stringify({ diagnose: true }));
      const r = await fetch(c.N8N_WEBHOOK_URL, { method: 'POST', body: fd, headers: { [c.N8N_HEADER_NAME]: c.N8N_HEADER_VALUE }, signal: AbortSignal.timeout(15000) });
      const t = (await r.text()).slice(0, 300);
      out.probePost = { status: r.status, antwort: t,
        bedeutung: r.status === 400 ? 'OK: Header stimmt, n8n prüft die Daten' : r.status === 403 ? 'Header-Name oder -Wert passt nicht zum Credential' : r.status === 404 ? 'Webhook-Adresse falsch' : 'siehe Antwort' };
    } catch (e) { out.probePost = { fehler: String(e && e.message || e).slice(0, 200) }; }
  }
  return json(out);
}
