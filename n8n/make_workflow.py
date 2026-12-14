#!/usr/bin/env python3
"""Erzeugt n8n/matthias-cereri.json (Import in n8n: Workflows → Import from file).
Enthält keine Schlüssel: die Credentials werden nach dem Import nur per Name ausgewählt."""
import json, uuid, pathlib

CRED_TG = {'telegramApi': {'id': 'ALEGE_CREDENTIAL', 'name': 'ANDREI_MATEI_BOT'}}
CRED_WH = {'httpHeaderAuth': {'id': 'ALEGE_CREDENTIAL', 'name': 'Header Auth ANDREI MATEI'}}
CHAT = "={{ $('Setări').first().json.chatId }}"
nodes, conns = [], {}

def node(name, type_, ver, params, pos, **kw):
    n = {'parameters': params, 'id': str(uuid.uuid5(uuid.NAMESPACE_URL, 'matthias/' + name)), 'name': name,
         'type': type_, 'typeVersion': ver, 'position': pos}
    n.update(kw); nodes.append(n); return name

def link(a, b, out=0):
    o = conns.setdefault(a, {'main': []})['main']
    while len(o) <= out: o.append([])
    o[out].append({'node': b, 'type': 'main', 'index': 0})

def cond(left, op_type, op, right=None):
    c = {'id': str(uuid.uuid4()), 'leftValue': left, 'operator': {'type': op_type, 'operation': op}}
    if right is None: c['operator']['singleValue'] = True; c['rightValue'] = ''
    else: c['rightValue'] = right
    return {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2},
            'conditions': [c], 'combinator': 'and'}

VERIFY = r"""// Verifică datele primite de la site și pregătește mesajul pentru Telegram
const wh = $('Webhook').first();
const body = wh.json.body || {};
let d;
try { d = typeof body.data === 'string' ? JSON.parse(body.data) : (body.data || body); } catch (e) { d = null; }
const errors = [];
if (!d || typeof d !== 'object') { d = {}; errors.push('date lipsă sau stricate'); }
const s = (k, max = 300) => String(d[k] ?? '').trim().slice(0, max);
const name = s('name', 120), tel = s('telefon', 40), adr = s('adresse', 200), obj = s('objekt', 20);
if (!name) errors.push('nume');
if (tel.replace(/[^0-9]/g, '').length < 6) errors.push('telefon');
if (!adr) errors.push('adresă');
if (!['haus', 'wohnung'].includes(obj)) errors.push('tip clădire');
if (s('einwilligung') !== 'ja') errors.push('acord DSGVO');

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const yn = (v) => v === 'ja' ? 'da' : v === 'nein' ? 'nu' : '–';
const n = (k) => Number(d[k] || 0);
const photoKeys = Object.keys(wh.binary || {}).filter((k) => /^foto_\d+$/.test(k))
  .sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1])).slice(0, 20);

let cladire, detalii = [];
if (obj === 'haus') {
  cladire = 'Casă';
  if (s('etagen')) detalii.push('Etaje: ' + s('etagen'));
  [['keller', 'Pivniță'], ['dachboden', 'Pod'], ['kellerabteil', 'Boxă'], ['garage', 'Garaj'], ['gartenhaus', 'Șopron'], ['sonstige', 'Altele']]
    .forEach(([k, l]) => { if (n(k) > 0) detalii.push(l + ': ' + n(k)); });
} else {
  cladire = 'Apartament';
  const et = s('wohnung_etage');
  if (et) detalii.push('Etaj: ' + (et === '0' ? 'parter' : et));
  detalii.push('Lift: ' + yn(s('aufzug')));
}
const termin = s('termin') === 'flexibel' ? 'flexibil' : (s('termin') ? new Date(s('termin') + 'T12:00:00').toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '–');
const primit = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });
const lat = s('lat', 20), lon = s('lon', 20);
const telLink = tel.replace(/[^0-9+]/g, '');
const waNum = telLink.replace(/^\+/, '').replace(/^00/, '').replace(/^0/, '49');
const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat && lon ? lat + ',' + lon : adr);

const lines = [
  '🏠 <b>Cerere nouă de ofertă</b>',
  '',
  '👤 <b>' + esc(name) + '</b>',
  '📞 <a href="tel:' + esc(telLink) + '">' + esc(tel) + '</a> · <a href="https://wa.me/' + esc(waNum) + '">WhatsApp</a>',
  '📍 ' + esc(adr) + ' · <a href="' + esc(maps) + '">hartă</a>' + (lat && lon ? ' (GPS)' : ''),
  '',
  '🏢 ' + cladire + (detalii.length ? ': ' + esc(detalii.join(', ')) : ''),
  '🚗 Parcare în apropiere: ' + yn(s('parken')),
  '📅 Data dorită: ' + esc(termin),
  '📷 Poze: ' + photoKeys.length,
];
const msg = s('nachricht', 1000);
if (msg) lines.push('', '💬 <i>' + esc(msg) + '</i>');
lines.push('', '🌐 ' + esc(s('sprache', 5).toUpperCase() || '–') + ' · primit ' + esc(primit));

return [{ json: {
  ok: errors.length === 0,
  errors,
  text: lines.join('\n').slice(0, 4000),
  caption: '📷 ' + esc(name) + ' · ' + esc(adr).slice(0, 200),
  photoKeys,
  row: {
    primit, nume: name, telefon: tel, adresa: adr, cladire, detalii: detalii.join(', '),
    parcare: yn(s('parken')), data_dorita: termin, mesaj: msg, limba: s('sprache', 5), poze: photoKeys.length,
    gps: lat && lon ? lat + ',' + lon : '', stare: 'nouă'
  }
} }];
"""

PHOTOS = r"""// O poză pe item (maximum 10), cu datele binare din Webhook
const v = $('Verifică datele').first().json;
const bin = $('Webhook').first().binary || {};
const keys = v.photoKeys.filter((k) => bin[k]);
return keys.map((k, i) => ({
  json: { i: i + 1, n: keys.length, caption: v.caption },
  binary: { data: bin[k] },
}));
"""

COLLECT = r"""// Adună file_id-urile pozelor urcate (pentru album) și mesajele temporare de șters
const items = $input.all();
const ids = [], msgIds = [];
for (const it of items) {
  const r = it.json.result || it.json;
  const p = (r.photo || []);
  if (p.length) ids.push(p[p.length - 1].file_id);
  if (r.message_id) msgIds.push(r.message_id);
}
return [{ json: { ids, msgIds, n: ids.length, caption: $('Poze câte una').first().json.caption } }];
"""
SPLIT_DEL = r"""// Un item pentru fiecare mesaj temporar
return $input.first().json.msgIds.map((m) => ({ json: { messageId: String(m) } }));
"""
BACK = r"""// Albume: primul cu primele 10 poze, apoi restul câte 10 (limita Telegram), fiecare cu titlu „Restul pozelor de la cererea …”
const all = $('Adună ID-uri').first().json;
const v = $('Verifică datele').first().json;
const cerere = v.row.nume + ' · ' + v.row.adresa + ' · ' + v.row.primit;
const ids = all.ids, groups = Math.ceil(ids.length / 10), out = [];
for (let g = 0; g < groups; g++) {
  const part = ids.slice(g * 10, g * 10 + 10);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const caption = g === 0
    ? all.caption + (groups > 1 ? ' (1/' + groups + ')' : '')
    : '📷 <b>Restul pozelor de la cererea</b> ' + esc(cerere) + ' (' + (g + 1) + '/' + groups + ')';
  out.push({ json: { ids: part, n: part.length, caption } });
}
return out;
"""

x = 0
node('Webhook', 'n8n-nodes-base.webhook', 2, {
    'httpMethod': 'POST', 'path': 'matthias-cereri', 'authentication': 'headerAuth',
    'responseMode': 'responseNode', 'options': {}}, [x, 300], webhookId=str(uuid.uuid5(uuid.NAMESPACE_URL, 'matthias/webhook')), credentials=CRED_WH)
node('Setări', 'n8n-nodes-base.set', 3.4, {
    'assignments': {'assignments': [{'id': str(uuid.uuid4()), 'name': 'chatId', 'value': 'PUNE_AICI_CHAT_ID', 'type': 'string'}]},
    'options': {}}, [x + 220, 300], notes='Aici pui chat ID-ul lui Matthias (îl afli după ce scrie /start botului).', notesInFlow=True)
node('Verifică datele', 'n8n-nodes-base.code', 2, {'jsCode': VERIFY}, [x + 440, 300])
node('Date corecte?', 'n8n-nodes-base.if', 2.2, {'conditions': cond('={{ $json.ok }}', 'boolean', 'true'), 'options': {}}, [x + 660, 300])
node('Răspuns: eroare', 'n8n-nodes-base.respondToWebhook', 1.1, {
    'respondWith': 'json', 'responseBody': "={{ JSON.stringify({ ok: false, error: 'invalid', message: 'Date lipsă sau greșite: ' + $json.errors.join(', ') }) }}",
    'options': {'responseCode': 400}}, [x + 880, 500])
node('Telegram: mesaj', 'n8n-nodes-base.telegram', 1.2, {
    'resource': 'message', 'operation': 'sendMessage', 'chatId': CHAT, 'text': "={{ $('Verifică datele').first().json.text }}",
    'additionalFields': {'appendAttribution': False, 'parse_mode': 'HTML', 'disable_web_page_preview': True}}, [x + 880, 200], credentials=CRED_TG)
row = ['primit', 'nume', 'telefon', 'adresa', 'cladire', 'detalii', 'parcare', 'data_dorita', 'mesaj', 'limba', 'poze', 'gps', 'stare']
node('Salvează în Data Table', 'n8n-nodes-base.dataTable', 1.1, {
    'resource': 'row', 'operation': 'insert',
    'dataTableId': {'__rl': True, 'mode': 'name', 'value': 'Matthias cereri'},
    'columns': {'mappingMode': 'defineBelow',
                'value': {k: "={{ $('Verifică datele').first().json.row." + k + " }}" for k in row},
                'matchingColumns': [],
                'schema': [{'id': k, 'displayName': k, 'required': False, 'defaultMatch': False, 'display': True,
                            'type': 'number' if k == 'poze' else 'string', 'canBeUsedToMatch': True} for k in row]},
    'options': {}}, [x + 1100, 200], onError='continueRegularOutput')
node('Răspuns: ok', 'n8n-nodes-base.respondToWebhook', 1.1, {
    'respondWith': 'json', 'responseBody': '={{ JSON.stringify({ ok: true }) }}', 'options': {'responseCode': 200}}, [x + 1320, 200])
node('Poze câte una', 'n8n-nodes-base.code', 2, {'jsCode': PHOTOS}, [x + 1540, 200], alwaysOutputData=False)
node('Mai multe poze?', 'n8n-nodes-base.if', 2.2, {'conditions': cond('={{ $json.n }}', 'number', 'gt', 1), 'options': {}}, [x + 1760, 200])
node('Telegram: o poză', 'n8n-nodes-base.telegram', 1.2, {
    'resource': 'message', 'operation': 'sendPhoto', 'chatId': CHAT, 'binaryData': True, 'binaryPropertyName': 'data',
    'additionalFields': {'caption': '={{ $json.caption }}', 'parse_mode': 'HTML'}}, [x + 1980, 400], credentials=CRED_TG)
node('Telegram: urcă pozele (temporar)', 'n8n-nodes-base.telegram', 1.2, {
    'resource': 'message', 'operation': 'sendPhoto', 'chatId': CHAT, 'binaryData': True, 'binaryPropertyName': 'data',
    'additionalFields': {'disable_notification': True}}, [x + 1980, 100], credentials=CRED_TG, retryOnFail=True, maxTries=3, waitBetweenTries=5000)
node('Adună ID-uri', 'n8n-nodes-base.code', 2, {'jsCode': COLLECT}, [x + 2200, 100])
node('Mesaje temporare', 'n8n-nodes-base.code', 2, {'jsCode': SPLIT_DEL}, [x + 2420, 100])
node('Telegram: șterge temporarele', 'n8n-nodes-base.telegram', 1.2, {
    'resource': 'message', 'operation': 'deleteMessage', 'chatId': CHAT, 'messageId': '={{ $json.messageId }}'},
    [x + 2640, 100], credentials=CRED_TG, onError='continueRegularOutput')
node('Albume de câte 10', 'n8n-nodes-base.code', 2, {'jsCode': BACK}, [x + 2860, 100])
rules = []
for k in range(1, 11):
    c = cond('={{ $json.n }}', 'number', 'equals', k)
    rules.append({'conditions': c, 'renameOutput': True, 'outputKey': f'{k} poze'})
node('Telegram: o poză (rest)', 'n8n-nodes-base.telegram', 1.2, {
    'resource': 'message', 'operation': 'sendPhoto', 'chatId': CHAT, 'binaryData': False, 'file': '={{ $json.ids[0] }}',
    'additionalFields': {'caption': '={{ $json.caption }}', 'parse_mode': 'HTML'}}, [x + 3320, 800], credentials=CRED_TG, retryOnFail=True, maxTries=3, waitBetweenTries=5000)
node('Câte poze?', 'n8n-nodes-base.switch', 3.2, {'rules': {'values': rules}, 'options': {}}, [x + 3080, 100])
for k in range(2, 11):
    media = []
    for j in range(k):
        m = {'type': 'photo', 'media': '={{ $json.ids[%d] }}' % j}
        m['additionalFields'] = {'caption': '={{ $json.caption }}', 'parse_mode': 'HTML'} if j == 0 else {}
        media.append(m)
    node(f'Album {k} poze', 'n8n-nodes-base.telegram', 1.2, {
        'resource': 'message', 'operation': 'sendMediaGroup', 'chatId': CHAT, 'media': {'media': media}, 'additionalFields': {}},
        [x + 3320, -300 + (10 - k) * 110], credentials=CRED_TG, retryOnFail=True, maxTries=3, waitBetweenTries=5000)

link('Webhook', 'Setări'); link('Setări', 'Verifică datele'); link('Verifică datele', 'Date corecte?')
link('Date corecte?', 'Telegram: mesaj', 0); link('Date corecte?', 'Răspuns: eroare', 1)
link('Telegram: mesaj', 'Salvează în Data Table'); link('Salvează în Data Table', 'Răspuns: ok'); link('Răspuns: ok', 'Poze câte una')
link('Poze câte una', 'Mai multe poze?')
link('Mai multe poze?', 'Telegram: urcă pozele (temporar)', 0); link('Mai multe poze?', 'Telegram: o poză', 1)
link('Telegram: urcă pozele (temporar)', 'Adună ID-uri'); link('Adună ID-uri', 'Mesaje temporare')
link('Mesaje temporare', 'Telegram: șterge temporarele'); link('Telegram: șterge temporarele', 'Albume de câte 10')
link('Albume de câte 10', 'Câte poze?')
link('Câte poze?', 'Telegram: o poză (rest)', 0)
for k in range(2, 11): link('Câte poze?', f'Album {k} poze', k - 1)

# (Code-Knoten laufen im Modus „einmal für alle Items“)
for n in nodes:
    pass

wf = {'name': 'Matthias — cereri', 'nodes': nodes, 'connections': conns, 'active': False,
      'settings': {'executionOrder': 'v1', 'timezone': 'Europe/Berlin', 'saveDataErrorExecution': 'all', 'saveDataSuccessExecution': 'none', 'saveManualExecutions': False, 'saveExecutionProgress': False},
      'tags': [{'name': 'matthias'}], 'pinData': {}, 'meta': {'templateCredsSetupCompleted': False}}
out = pathlib.Path(__file__).with_name('matthias-cereri.json')
out.write_text(json.dumps(wf, ensure_ascii=False, indent=2), encoding='utf-8')
print('ok', out, len(nodes), 'noduri')
