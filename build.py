#!/usr/bin/env python3
"""Erzeugt die statischen HTML-Seiten in public/ (DE / EN / RO).

Aufruf:  python3 build.py
Optional: GA_MEASUREMENT_ID=G-... python3 build.py   (schreibt die GA-ID in public/assets/config.js)
Das Formular sendet an /api/cerere (Vercel-Funktion in api/cerere.js); die n8n-Adresse und der
Schlüssel stehen NUR in Umgebungsvariablen der Funktion, nie in public/.
SITE_THEME=dark python3 build.py erzeugt die frühere dunkle Variante.

Nur Python-Standardbibliothek, keine weiteren Abhängigkeiten.
"""
import html
import json
import re
import os
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent / 'src'))
from pkg_icons import ICONS  # noqa: E402
import seo_content as SC  # noqa: E402

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'public'
TX = json.loads((SRC / 'texts.json').read_text(encoding='utf-8'))
SITE, OFFER, AREA = TX['site'], TX['offer'], TX['area']
MAP_SVG = (SRC / 'map.svg').read_text(encoding='utf-8')
MAP_CSS = (SRC / 'map.css').read_text(encoding='utf-8')

PHONE = '+49 176 41682227'
WA = 'https://wa.me/4917641682227'
TEL = 'tel:+4917641682227'
DOMAIN = 'matthias-entruempelung.de'
SITE_URL = 'https://www.matthias-entruempelung.de'  # Hauptadresse (ohne www leitet Vercel hierher um)
BRAND = 'Matthias Entrümpelung'
EMAIL = 'matthiasentrumpelung@outlook.com'
COMPANY = 'Matthias Entrümpelung und Dienstleistungen'
ADDR = 'Heuweg 8<br>71384 Weinstadt'
ADDR1 = 'Heuweg 8, 71384 Weinstadt'
LANGS = ['de', 'en', 'ro']
NAMES = {'de': 'Deutsch', 'en': 'English', 'ro': 'Română'}
# Seitenpfade je Sprache (relativ zum Wurzelordner der Website)
PATHS = {
    'de': {'home': '', 'offer': 'angebot/'},
    'en': {'home': 'en/', 'offer': 'en/quote/'},
    'ro': {'home': 'ro/', 'offer': 'ro/oferta/'},
}
LEGAL = {'imp': 'impressum/', 'ds': 'datenschutz/'}
OG_LOCALE = {'de': 'de_DE', 'en': 'en_GB', 'ro': 'ro_RO'}
OG_ALT = {'de': 'Matthias Entrümpelung Stuttgart: Garage vorher und nachher',
          'en': 'Matthias Entrümpelung Stuttgart: garage before and after',
          'ro': 'Matthias Entrümpelung Stuttgart: garaj înainte și după'}
# Google Search Console: nur nötig, wenn NICHT per DNS bestätigt wird. Z. B. GSC_VERIFY=abc123 python3 build.py
_gsc = os.environ.get('GSC_VERIFY', '').strip()
GSC_META = f'<meta name="google-site-verification" content="{html.escape(_gsc)}">\n' if _gsc else ''
STUTTGART = (48.7758, 9.1829)  # Mittelpunkt des Einsatzgebiets (Stuttgart, Stadtmitte)

e = html.escape
THEME = {'name': os.environ.get('SITE_THEME', 'light')}  # 'light' (Standard) oder 'dark'

FLAGS = {
    'de': '<svg class="flag" viewBox="0 0 5 3" preserveAspectRatio="none" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
    'en': '<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0 0 L60 30 M60 0 L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0 L60 30 M60 0 L0 30" stroke="#c8102e" stroke-width="2"/><path d="M30 0 V30 M0 15 H60" stroke="#fff" stroke-width="10"/><path d="M30 0 V30 M0 15 H60" stroke="#c8102e" stroke-width="6"/></svg>',
    'ro': '<svg class="flag" viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true"><rect width="1" height="2" fill="#002b7f"/><rect x="1" width="1" height="2" fill="#fcd116"/><rect x="2" width="1" height="2" fill="#ce1126"/></svg>',
}
WA_ICON = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.5 2 2 3.6 4 4.4l1.2-1.1 2 1-1 1.8c-3.4-.3-6.6-3.5-7-6.9l1.8-1 1 2z"/></svg>'
PHONE_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0a1222" stroke-width="2.2" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/></svg>'

PAIRS = [  # Datei, DE, EN, RO
    ('garage', 'Garage', 'Garage', 'Garaj'),
    ('wohnzimmer', 'Wohnzimmer', 'Living room', 'Living'),
    ('scheune', 'Scheune', 'Barn', 'Hambar'),
    ('gewoelbekeller', 'Gewölbekeller', 'Vaulted cellar', 'Pivniță boltită'),
    ('schlafzimmer', 'Schlafzimmer', 'Bedroom', 'Dormitor'),
    ('kellerabteil', 'Kellerabteil', 'Storage cage', 'Boxă pivniță'),
    ('arbeitszimmer', 'Arbeitszimmer', 'Home office', 'Birou'),
    ('abstellraum', 'Abstellraum', 'Storage room', 'Cămară'),
]

ALT_IMG = {
    'de': ('{} vor der Entrümpelung in der Region Stuttgart', '{} nach der Entrümpelung, leer und besenrein'),
    'en': ('{} before the clearance in the Stuttgart area', '{} after the clearance, empty and swept clean'),
    'ro': ('{} înainte de debarasare, zona Stuttgart', '{} după debarasare, gol și curat'),
}
HOUSE_T = {  # Phasen, Pause, Neu starten, Beschreibung der Animation
    'de': ['Vorher', 'Räumung', 'Reinigung', 'Nachher', 'Unser Team räumt ein volles Haus Etage für Etage aus, lädt alles in den Transporter, reinigt die Räume und übergibt das Haus leer und sauber.', 'Pause', 'Neu starten'],
    'en': ['Before', 'Clearing', 'Cleaning', 'After', 'Our team clears a full house floor by floor, loads everything into the van, cleans the rooms and hands the house over empty and clean.', 'Pause', 'Restart'],
    'ro': ['Înainte', 'Golire', 'Curățenie', 'După', 'Echipa noastră golește o casă plină etaj cu etaj, încarcă totul în dubă, curăță camerele și predă casa goală și curată.', 'Pauză', 'De la început'],
}
MAP_T = {
    'de': ['Karte von Deutschland mit Landkreisen: Einsatzgebiet im Umkreis von 150 km um Stuttgart', 'Landkreise in unserem Einsatzgebiet', '150 km um Stuttgart'],
    'en': ['Map of Germany with districts: service area within 150 km of Stuttgart', 'Districts in our service area', '150 km around Stuttgart'],
    'ro': ['Harta Germaniei cu districte: zona de lucru pe o rază de 150 km în jurul Stuttgartului', 'Districte din zona noastră', '150 km în jurul Stuttgartului'],
}
META = {
    'de': {'title': 'Entrümpelung & Haushaltsauflösung Stuttgart | Matthias Entrümpelung',
           'desc': 'Entrümpelung, Haushaltsauflösung, Keller- und Dachbodenräumung in Stuttgart und 150 km Umkreis, ab 15 € pro m². Schnelles Angebot per Formular oder WhatsApp.',
           'otitle': 'Angebot für Entrümpelung in Stuttgart anfordern | Matthias Entrümpelung',
           'odesc': 'Kostenloses Angebot für Ihre Entrümpelung oder Haushaltsauflösung in Stuttgart und 150 km Umkreis: Objekt angeben, Wunschtermin wählen, Fotos senden.', 'skip': 'Zum Inhalt springen', 'menu': 'Menü',
           'lang': 'Sprache', 'imp': 'Impressum', 'legalNote': '', 'waShort': 'WhatsApp', 'callLabel': 'Anrufen'},
    'en': {'title': 'House clearance & household removal Stuttgart | Matthias Entrümpelung',
           'desc': 'House clearance, household removal, basement and attic clearing in Stuttgart and within 150 km, from €15 per m². Quick quote via form or WhatsApp.',
           'otitle': 'Request a house clearance quote in Stuttgart | Matthias Entrümpelung',
           'odesc': 'Free quote for your house clearance in Stuttgart and within 150 km: describe the property, pick a date, send photos.', 'skip': 'Skip to content', 'menu': 'Menu',
           'lang': 'Language', 'imp': 'Legal notice (Impressum)', 'legalNote': ' (DE)', 'waShort': 'WhatsApp', 'callLabel': 'Call'},
    'ro': {'title': 'Debarasări și desființări de gospodării Stuttgart | Matthias Entrümpelung',
           'desc': 'Debarasări, desființări de gospodării, golire de pivnițe și poduri în Stuttgart și pe o rază de 150 km, de la 15 € pe m². Ofertă rapidă prin formular sau WhatsApp.',
           'otitle': 'Ofertă pentru debarasare în Stuttgart | Matthias Entrümpelung',
           'odesc': 'Ofertă gratuită pentru debarasare sau desființare de gospodărie în Stuttgart și pe o rază de 150 km: descrieți imobilul, alegeți data, trimiteți poze.', 'skip': 'Sari la conținut', 'menu': 'Meniu',
           'lang': 'Limba', 'imp': 'Date firmă (Impressum)', 'legalNote': ' (DE)', 'waShort': 'WhatsApp', 'callLabel': 'Sună'},
}
# Zusätzliche Texte für das Formular (Ergänzung zu texts.json)
OFFER_EXTRA = {
    'de': {'rooms': 'Wie viele Zimmer hat das Objekt?', 'roomsPh': 'z. B. 4', 'roomsW': 'Zimmer', 'errRooms': 'Bitte die Anzahl der Zimmer angeben (1–99).', 'msg': 'Nachricht (optional)', 'msgPh': 'z. B. was weg soll, Zugang, Wunschzeit', 'errLimit': 'Sie haben gerade schon mehrere Anfragen gesendet. Bitte versuchen Sie es später erneut oder schreiben Sie uns per WhatsApp.', 'preparing': 'Fotos werden vorbereitet …', 'sMsg': 'Nachricht', 'locale': 'de-DE', 'geoWait': 'Standort wird ermittelt …', 'geoFail': 'Standort nicht verfügbar, bitte Adresse eingeben', 'errPhone': 'Bitte eine gültige Telefonnummer angeben.',
           'tooMany': 'nur die ersten 25 werden gesendet', 'tooBig': 'zu groß, einige Fotos wurden weggelassen', 'sending': 'Wird gesendet …',
           'errSend': 'Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie uns per WhatsApp.',
           'waIntro': 'Hallo, ich möchte ein Angebot für eine Entrümpelung:', 'demoTitle': 'Fast geschafft!',
           'demoSub': 'Bitte senden Sie Ihre Angaben jetzt per WhatsApp an uns. Die Nachricht ist schon vorbereitet, Fotos können Sie direkt im Chat anhängen.',
           'demoBtn': 'Per WhatsApp senden', 'opt': 'optional', 'honeypot': 'Bitte leer lassen'},
    'en': {'rooms': 'How many rooms does the property have?', 'roomsPh': 'e.g. 4', 'roomsW': 'rooms', 'errRooms': 'Please enter the number of rooms (1–99).', 'msg': 'Message (optional)', 'msgPh': 'e.g. what should go, access, preferred time', 'errLimit': 'You have just sent several requests. Please try again later or message us on WhatsApp.', 'preparing': 'Preparing photos …', 'sMsg': 'Message', 'locale': 'en-GB', 'geoWait': 'Finding your location …', 'geoFail': 'Location not available, please enter the address', 'errPhone': 'Please enter a valid phone number.',
           'tooMany': 'only the first 25 will be sent', 'tooBig': 'too large, some photos were left out', 'sending': 'Sending …',
           'errSend': 'The request could not be sent. Please try again or message us on WhatsApp.',
           'waIntro': 'Hello, I would like a quote for a clearance:', 'demoTitle': 'Almost done!',
           'demoSub': 'Please send your details to us on WhatsApp now. The message is ready, and you can attach photos right in the chat.',
           'demoBtn': 'Send on WhatsApp', 'opt': 'optional', 'honeypot': 'Please leave empty'},
    'ro': {'rooms': 'Câte camere are locuința?', 'roomsPh': 'de ex. 4', 'roomsW': 'camere', 'errRooms': 'Introduceți numărul de camere (1–99).', 'msg': 'Mesaj (opțional)', 'msgPh': 'de ex. ce trebuie dus, acces, ora dorită', 'errLimit': 'Ați trimis deja mai multe cereri. Încercați mai târziu sau scrieți-ne pe WhatsApp.', 'preparing': 'Se pregătesc pozele …', 'sMsg': 'Mesaj', 'locale': 'ro-RO', 'geoWait': 'Se caută locația …', 'geoFail': 'Locația nu e disponibilă, introduceți adresa', 'errPhone': 'Introduceți un număr de telefon valid.',
           'tooMany': 'se trimit doar primele 25', 'tooBig': 'prea mari, unele poze au fost lăsate deoparte', 'sending': 'Se trimite …',
           'errSend': 'Cererea nu a putut fi trimisă. Încercați din nou sau scrieți-ne pe WhatsApp.',
           'waIntro': 'Bună ziua, aș dori o ofertă pentru o debarasare:', 'demoTitle': 'Aproape gata!',
           'demoSub': 'Trimiteți-ne acum datele pe WhatsApp. Mesajul este deja pregătit, iar pozele le puteți atașa direct în chat.',
           'demoBtn': 'Trimite pe WhatsApp', 'opt': 'opțional', 'honeypot': 'Lăsați gol'},
}


def rel(page, target):
    """Relativer Link von Seite `page` zu `target` (beides Pfade wie 'en/quote/')."""
    depth = page.count('/')
    return ('../' * depth) + target if (('../' * depth) + target) else './'


def alternates(key):
    """hreflang-Links für eine Seite, die es in allen Sprachen gibt (key = 'home' oder 'offer')."""
    out = ''.join(f'<link rel="alternate" hreflang="{c}" href="{SITE_URL}/{PATHS[c][key]}">\n' for c in LANGS)
    return out + f'<link rel="alternate" hreflang="x-default" href="{SITE_URL}/{PATHS["de"][key]}">\n'


def head(page, lang, title, desc, extra_css='', alt_key=None, robots='index, follow, max-image-preview:large', ld=''):
    p = rel(page, '')
    return f'''<!doctype html>
<html lang="{lang}"{' class="light"' if THEME['name'] == 'light' else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{SITE_URL}/{page}">
{alternates(alt_key) if alt_key else ''}<meta property="og:type" content="website">
<meta property="og:url" content="{SITE_URL}/{page}">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:locale" content="{OG_LOCALE[lang]}">
{''.join(f'<meta property="og:locale:alternate" content="{OG_LOCALE[c]}">' + chr(10) for c in LANGS if c != lang) if alt_key else ''}<meta property="og:image" content="{SITE_URL}/assets/img/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(OG_ALT[lang])}">
<meta name="twitter:card" content="summary_large_image">
{GSC_META}<meta name="theme-color" content="{'#ffffff' if THEME['name'] == 'light' else '#07090f'}">
<link rel="icon" href="{p}favicon.ico" sizes="48x48">
<link rel="icon" href="{p}favicon-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="{p}favicon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="{p}apple-touch-icon.png">
<link rel="preload" href="{p}assets/fonts/playfair-display-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{p}assets/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}assets/site.css">
{('<link rel="stylesheet" href="' + p + 'assets/site-light.css">') if THEME['name'] == 'light' else ''}
{('<style>' + extra_css + '</style>') if extra_css else ''}
{ld}</head>
<body>
'''


def lang_switch(page, lang, targets):
    m = META[lang]
    items = ''.join(
        f'<a href="{rel(page, targets[c])}" hreflang="{c}" lang="{c}">{FLAGS[c]}{NAMES[c]}</a>'
        for c in LANGS if c != lang)
    return (f'<div class="lng"><button type="button" aria-haspopup="true" aria-expanded="false" aria-label="{e(m["lang"])}: {NAMES[lang]}">'
            f'{FLAGS[lang]}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#e6c877" stroke-width="3" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'
            f'<div class="lngm">{items}</div></div>')


def header(page, lang, targets, nav=True):
    t, m = SITE[lang], META[lang]
    home = rel(page, PATHS[lang]['home'])
    navhtml = (f'<nav class="nav" aria-label="{e(m["menu"])}"><a href="{home}#arbeiten">{e(t["navWorks"])}</a>'
               f'<a href="{home}#leistungen">{e(t["navServices"])}</a><a href="{home}#gebiet">{e(t["navArea"])}</a></nav>') if nav else '<span class="spacer"></span>'
    return f'''<a class="skip" href="#inhalt">{e(m['skip'])}</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="{home}" aria-label="{BRAND}"><img class="logo-me" src="{rel(page, "")}assets/img/me-{"light" if THEME["name"] == "light" else "dark"}.png" width="160" height="85" alt=""><span class="logo-t"><span>Matthias</span><span>Entrümpelung</span></span></a>
{navhtml}
<span class="spacer-m"></span>
{lang_switch(page, lang, targets)}
<a class="wa-pill" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=22)}<span><small>WhatsApp</small><b>{PHONE}</b></span></a>
<a class="btn btn-gold" href="{rel(page, PATHS[lang]['offer'])}">{e(t['offer'])}</a>
<a class="call-btn" href="{TEL}" aria-label="{e(m['callLabel'])} {PHONE}">{PHONE_ICON}</a>
</div></header>
'''


def footer(page, lang, offer_bar=True):
    t, m, c = SITE[lang], META[lang], COOKIE[lang]
    home = rel(page, PATHS[lang]['home'])
    bar = (f'<div class="mbar"><a class="btn btn-gold" href="{rel(page, PATHS[lang]["offer"])}">{e(t["offer"])}</a>'
           f'<a class="btn btn-wa" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=22)}<span>WhatsApp<b>{PHONE}</b></span></a></div>') if offer_bar else ''
    seo = ''
    if lang == 'de':
        seo = ('<div class="ftr-seo wrap"><div><p class="ftr-h">Leistungen</p><ul>'
               + ''.join(f'<li><a href="{rel(page, "leistungen/" + x["slug"] + "/")}">{e(x["name"])} Stuttgart</a></li>' for x in SC.SERVICES)
               + '</ul></div><div><p class="ftr-h">Entrümpelung in der Region</p><ul class="ftr-cities">'
               + ''.join(f'<li><a href="{rel(page, "entruempelung/" + c["slug"] + "/")}">{e(c["name"])}</a></li>' for c in SC.CITIES)
               + '</ul></div></div>\n')
    return f'''<footer class="ftr">{seo}<div class="wrap">
<div><a class="logo" href="{home}"><img class="logo-me" src="{rel(page, "")}assets/img/me-dark.png" width="160" height="85" alt=""><span class="logo-t"><span>Matthias</span><span>Entrümpelung</span></span></a><p class="co">{COMPANY}{"<br>" + DOMAIN if DOMAIN else ""}</p></div>
<div><p>WhatsApp / Tel.: <a href="{WA}" target="_blank" rel="noopener">{PHONE}</a></p><p>E-Mail: <a href="mailto:{EMAIL}">{EMAIL}</a></p><p>{ADDR1}</p><p>{e(t["open247"])}</p></div>
<div class="links"><a href="{rel(page, LEGAL['imp'])}" hreflang="de">{e(m['imp'])}</a><a href="{rel(page, LEGAL['ds'])}" hreflang="de">{e(t['privacy'])}{m['legalNote']}</a><button type="button" class="ck-open">{e(c['settings'])}</button></div>
</div></footer>
{bar}
<div class="ck" id="ck" hidden role="dialog" aria-live="polite" aria-label="{e(c['title'])}"><div class="ck-in">
<p class="ck-t">{e(c['title'])}</p>
<p>{e(c['text'])} <a href="{rel(page, LEGAL['ds'])}">{e(t['privacy'])}</a></p>
<div class="ck-b"><button type="button" class="btn btn-line ck-no">{e(c['no'])}</button><button type="button" class="btn btn-gold ck-yes">{e(c['yes'])}</button></div>
</div></div>
<script src="{rel(page, '')}assets/config.js"></script>
<script src="{rel(page, '')}assets/consent.js" defer></script>
'''


def jsonld(lang):
    """Strukturierte Daten (schema.org) für die Startseiten. Nur echte Angaben, nichts erfunden."""
    t = SITE[lang]
    home = f'{SITE_URL}/{PATHS[lang]["home"]}'
    biz = {
        '@type': 'LocalBusiness',
        '@id': f'{SITE_URL}/#business',
        'name': BRAND,
        'legalName': COMPANY,
        'url': f'{SITE_URL}/',
        'logo': f'{SITE_URL}/assets/img/logo-512.png',
        'image': [f'{SITE_URL}/assets/img/og-image.jpg'] + [f'{SITE_URL}/assets/img/{f[0]}-nachher.jpg' for f in PAIRS[:3]],
        'description': META[lang]['desc'],
        'telephone': PHONE.replace(' ', ''),
        'email': EMAIL,
        'priceRange': 'ab 15 € pro m²',
        'founder': {'@type': 'Person', 'name': 'Andrei Matei'},
        'address': {'@type': 'PostalAddress', 'streetAddress': 'Heuweg 8', 'postalCode': '71384',
                    'addressLocality': 'Weinstadt', 'addressRegion': 'Baden-Württemberg', 'addressCountry': 'DE'},
        'areaServed': [{'@type': 'GeoCircle', 'geoMidpoint': {'@type': 'GeoCoordinates', 'latitude': STUTTGART[0], 'longitude': STUTTGART[1]},
                        'geoRadius': 150000}] + [{'@type': 'City', 'name': n} for n in SITE['de']['cities']],
        'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification',
                                       'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                                       'opens': '00:00', 'closes': '23:59'}],
        'contactPoint': [{'@type': 'ContactPoint', 'telephone': PHONE.replace(' ', ''), 'contactType': 'customer service',
                          'availableLanguage': ['German', 'English', 'Romanian'], 'areaServed': 'DE'}],
        'knowsLanguage': ['de', 'en', 'ro'],
        'hasOfferCatalog': {'@type': 'OfferCatalog', 'name': t['servicesTitle'], 'itemListElement': [
            {'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': k[0], 'description': k[1],
                                               'areaServed': {'@type': 'City', 'name': 'Stuttgart'}}} for k in t['packages']]},
    }
    site = {'@type': 'WebSite', '@id': f'{SITE_URL}/#website', 'url': f'{SITE_URL}/', 'name': BRAND,
            'inLanguage': ['de', 'en', 'ro'], 'publisher': {'@id': f'{SITE_URL}/#business'}}
    page = {'@type': 'WebPage', '@id': home + '#webpage', 'url': home, 'name': META[lang]['title'], 'inLanguage': lang,
            'isPartOf': {'@id': f'{SITE_URL}/#website'}, 'about': {'@id': f'{SITE_URL}/#business'},
            'primaryImageOfPage': f'{SITE_URL}/assets/img/og-image.jpg'}
    data = json.dumps({'@context': 'https://schema.org', '@graph': [biz, site, page]}, ensure_ascii=False, indent=1)
    return '<script type="application/ld+json">\n' + data.replace('</', '<\\/') + '\n</script>\n'


def home_page(lang):
    page = PATHS[lang]['home']
    t, m, li = SITE[lang], META[lang], {'de': 1, 'en': 2, 'ro': 3}[lang]
    ht, mt = HOUSE_T[lang], MAP_T[lang]
    p = rel(page, '')
    targets = {c: PATHS[c]['home'] for c in LANGS}
    offer = rel(page, PATHS[lang]['offer'])
    cards = ''.join(f'''<button type="button" class="wk" data-before="{p}assets/img/{f[0]}-vorher.jpg" data-after="{p}assets/img/{f[0]}-nachher.jpg" data-label="{e(f[li])}" aria-label="{e(f[li])}: {e(t['before'])} / {e(t['after'])}">
<span class="pics"><img src="{p}assets/img/{f[0]}-vorher-klein.jpg" alt="{e(ALT_IMG[lang][0].format(f[li]))}" width="300" height="400" loading="lazy" decoding="async"><img src="{p}assets/img/{f[0]}-nachher-klein.jpg" alt="{e(ALT_IMG[lang][1].format(f[li]))}" width="300" height="400" loading="lazy" decoding="async"><span class="tag tag-b">{e(t['before'])}</span><span class="tag tag-a">{e(t['after'])}</span></span>
<span class="cap"><span>{e(f[li])}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c9a24a" stroke-width="2.2" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span></button>''' for f in PAIRS)
    services = ''.join(f'''<li class="pkg"><div class="pkg-ico"><svg viewBox="0 0 96 96" width="88" height="88" aria-hidden="true">{ICONS[i]}</svg><span class="pkg-n">{i + 1:02d}</span></div>
<div class="pkg-body"><h3>{e(k[0])}</h3><p>{e(k[1])}</p><ul>''' + ''.join(f'<li>{e(x)}</li>' for x in k[2]) + '</ul></div></li>' for i, k in enumerate(t['packages']))
    groups = (f'<h3>{e(t["citiesTitle"])}</h3><ul class="chips cities">' + ''.join(f'<li>{e(n)}</li>' for n in t['cities']) + '</ul>'
              f'<p class="more-places">{e(t["citiesMore"])}</p>')
    facts = ''.join(f'<li><b data-count="{e(f[0])}">{e(f[0])}</b><span>{e(f[1])}</span></li>' for f in t['facts'])
    steps = ''.join(f'<li><span class="n">{i + 1}</span><span><b>{e(s[0])}</b><p>{e(s[1])}</p></span></li>' for i, s in enumerate(t['steps']))
    mp = MAP_SVG.replace('{aria}', e(mt[0]))
    faq = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in SC.FAQ[lang])
    city_slugs = {c['name']: c['slug'] for c in SC.CITIES}
    city_slugs.update({'Esslingen': 'esslingen', 'Kirchheim': 'kirchheim-teck'})
    svc_links = ''
    if lang == 'de':
        groups = (f'<h3>{e(t["citiesTitle"])}</h3><ul class="chips cities">'
                  + ''.join((f'<li><a href="{p}entruempelung/{city_slugs[n]}/">{e(n)}</a></li>' if n in city_slugs else f'<li>{e(n)}</li>') for n in t['cities'])
                  + '</ul><h3>Alle Stuttgarter Stadtbezirke</h3><ul class="chips">' + ''.join(f'<li>{e(b)}</li>' for b in SC.STUTTGART_BEZIRKE) + '</ul>'
                  + f'<p class="more-places">{e(t["citiesMore"])}</p>')
        svc_links = ('<p class="svc-links">Mehr zu: ' + ' · '.join(f'<a href="{p}leistungen/{x["slug"]}/">{e(x["name"])}</a>' for x in SC.SERVICES) + '</p>')
    body = f'''{header(page, lang, targets)}
<main id="inhalt">
<section id="top" class="hero-a" data-phase="0">
<svg id="scene" role="img" aria-label="{e(ht[4])}" preserveAspectRatio="xMidYMid slice"></svg>
<div class="copy">
<p class="slogan">{e(t['slogan'])}</p>
<h1>{e(t['h1'])}</h1>
<div class="ctas"><a class="btn btn-gold btn-lg" href="{offer}">{e(t['offer'])}</a><a class="btn btn-wa btn-lg" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=22)}{e(t['waText'])}</a></div>
</div>
<div class="phase" aria-hidden="true">
<div class="phase-row">{''.join('<span>' + e(x) + '</span>' for x in ht[:4])}<button type="button" class="ctl-pause" aria-pressed="false" title="{e(ht[5])}">❚❚</button><button type="button" class="ctl-replay" title="{e(ht[6])}">↺</button></div>
<div class="phase-bar"><i></i></div>
</div>
</section>

<section class="facts" aria-label="{e(t['open247'])}"><div class="wrap"><ul>{facts}</ul></div></section>

<section id="arbeiten" class="pad bg2"><div class="wrap">
<h2 class="sec">{e(t['worksTitle'])}</h2>
<p class="sub">{e(t['worksSub'])}</p>
<div class="works">{cards}</div>
</div></section>

<section id="leistungen" class="pad"><div class="wrap">
<h2 class="sec">{e(t['servicesTitle'])}</h2>
<p class="sub">{e(t['servicesSub'])}</p>
<ul class="pkgs">{services}</ul>
{svc_links}
</div></section>

<section id="gebiet" class="pad bg2"><div class="wrap area">
<div class="mapcol"><div class="mp">{mp}
<div class="map-legend"><span><span class="lg-in"></span>{e(mt[1])}</span><span><span class="lg-ring"></span>{e(mt[2])}</span></div></div></div>
<div class="listcol">
<h2 class="sec">{e(t['areaTitle'])}</h2>
<p style="margin:0 0 22px;color:#d6dbe4;font-size:17px;line-height:1.55">{e(t['areaSub'])}</p>
{groups}
<p style="margin:8px 0 0;color:#b9c2d0;font-size:15px">{e(t['areaMore'])} <a href="{offer}">{e(t['offer'])} →</a></p>
</div>
</div></section>

<section class="pad"><div class="wrap">
<h2 class="sec" style="margin-bottom:30px">{e(t['stepsTitle'])}</h2>
<ol class="steps">{steps}</ol>
<div class="cta"><div><h2>{e(t['ctaTitle'])}</h2><p>{e(t['ctaSub'])}</p></div><a class="btn" href="{offer}">{e(t['offer'])} →</a></div>
</div></section>

<section id="fragen" class="pad bg2"><div class="wrap faq">
<h2 class="sec">{e(SC.FAQ_TITLE[lang])}</h2>
{faq}
</div></section>
</main>

{footer(page, lang)}
<div class="lb" id="lb" hidden role="dialog" aria-modal="true" aria-labelledby="lb-t" data-before="{e(t['before'])}" data-after="{e(t['after'])}">
<div class="lb-in">
<div class="lb-top"><span class="lb-title"><span class="lb-t" id="lb-t" style="color:inherit;font-size:inherit;font-weight:inherit;margin:0"></span><span class="lb-n"></span></span><button type="button" class="lb-x" aria-label="{e(t['close'])}">×</button></div>
<div class="ba"><img class="ba-a" alt=""><img class="ba-b" alt=""><div class="ba-line"></div><span class="t1">{e(t['before'])}</span><span class="t2">{e(t['after'])}</span>
<input type="range" min="0" max="100" value="50" aria-label="{e(t['before'])} / {e(t['after'])}"></div>
<div class="lb-nav"><button type="button" class="btn btn-line lb-prev">← {e(t['prev'])}</button><button type="button" class="btn btn-line lb-next">{e(t['next'])} →</button></div>
</div></div>
<script src="{p}assets/site.js" defer></script>
<script src="{p}assets/hero/kit.js" defer></script>
<script src="{p}assets/hero/scene.js" defer></script>
</body>
</html>
'''
    return page, head(page, lang, m['title'], m['desc'], MAP_CSS + LP_CSS, alt_key='home', ld=jsonld(lang) + ld_script(faq_ld(SC.FAQ[lang]))) + body


def offer_page(lang):
    page = PATHS[lang]['offer']
    t = dict(OFFER[lang]); t.update(OFFER_EXTRA[lang]); t['lang'] = lang
    st, m = SITE[lang], META[lang]
    p = rel(page, '')
    targets = {c: PATHS[c]['offer'] for c in LANGS}
    chips = lambda key, vals: f'<div class="chipset" data-key="{key}" role="group">' + ''.join(f'<button type="button" data-v="{v}" aria-pressed="false">{e(l)}</button>' for v, l in vals) + '</div>'
    yn = [('ja', t['yes']), ('nein', t['no'])]
    apt = [('0', t['ground'])] + [(str(i), str(i)) for i in range(1, 13)] + [('more', t['more'])]
    def counter(k, label, start):
        # gleicher +/- Zähler wie bei Keller, Garage usw. (keine Eingabe per Tastatur)
        return (f'<div class="ex" data-k="{k}"><span>{e(label)}</span><span><button type="button" class="ex-dec" aria-label="− {e(label)}">−</button>'
                f'<span class="ex-n" aria-live="polite">{start}</span><button type="button" class="ex-inc" aria-label="+ {e(label)}">+</button></span></div>')
    extras = ''.join(f'<div class="ex" data-i="{i}"><span>{e(x)}</span><span><button type="button" class="ex-dec" aria-label="− {e(x)}">−</button><span class="ex-n" aria-live="polite">0</span><button type="button" class="ex-inc" aria-label="+ {e(x)}">+</button></span></div>' for i, x in enumerate(t['extras']))
    bar = ''.join(f'<li><small>{i + 1}/5</small>{e(s)}</li>' for i, s in enumerate(t['steps']))
    wd = ''.join(f'<span>{e(w)}</span>' for w in t['wd'])
    ds = rel(page, LEGAL['ds'])
    consent = e(t['consent']).replace(e(t['consent'].split('(')[-1].rstrip(')')), f'<a href="{ds}" target="_blank">{e(t["consent"].split("(")[-1].rstrip(")"))}</a>')
    tjson = json.dumps(t, ensure_ascii=False).replace('</', '<\\/')
    body = f'''{header(page, lang, targets, nav=False)}
<main id="inhalt" class="of"><div class="wrap">
<h1>{e(t['title'])}</h1>
<p class="sub" style="margin-bottom:24px">{e(t['sub'])}</p>
<div class="of-flow">
<ol class="bar" aria-label="{e(t['progress'])}">{bar}</ol>
<div class="of-grid">
<form id="of" class="of-card" novalidate>
<section data-step="0">
<h2>{e(t['q1'])}</h2>
<div class="types">
<button type="button" class="type" data-v="haus" aria-pressed="false"><svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="#c9a24a" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="M8 30 L32 10 L56 30"/><path d="M14 26 V54 H50 V26"/><rect x="27" y="38" width="10" height="16"/><rect x="18" y="32" width="8" height="8"/><rect x="38" y="32" width="8" height="8"/></svg>{e(t['house'])}</button>
<button type="button" class="type" data-v="wohnung" aria-pressed="false"><svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="#c9a24a" stroke-width="3" aria-hidden="true"><rect x="14" y="6" width="36" height="52"/><path d="M22 14h6M36 14h6M22 24h6M36 24h6M22 34h6M36 34h6"/><rect x="28" y="44" width="8" height="14"/></svg>{e(t['flat'])}</button>
</div>
</section>
<section data-step="1" hidden>
<div data-show="haus">
<h2>{e(t['hFloors'])}</h2>
{chips('floors', [('1', '1'), ('2', '2'), ('3', '3'), ('4+', '4+')])}
<h2>{e(t['hExtras'])}</h2>
<p class="hint">{e(t['hExtrasHint'])}</p>
<div class="extras">{extras}</div>
</div>
<div data-show="wohnung">
<h2>{e(t['fFloor'])}</h2>
{chips('apt', apt)}
<div class="more-wrap" hidden>{counter('more', t['moreLabel'], '13')}</div>
<h2>{e(t['lift'])}</h2>
{chips('lift', yn)}
</div>
<h2>{e(t['rooms'])}</h2>
<div class="ex-solo">{counter('rooms', t['roomsW'][:1].upper() + t['roomsW'][1:], '0')}</div>
<h2>{e(t['park'])}</h2>
{chips('park', yn)}
</section>
<section data-step="2" hidden>
<h2>{e(t['q4'])}</h2>
<div class="fields">
<label>{e(t['name'])} *<input class="fld" type="text" name="name" autocomplete="name" required maxlength="120"></label>
<label>{e(t['phone'])} *<input class="fld" type="tel" name="phone" autocomplete="tel" inputmode="tel" required maxlength="40"></label>
<label class="full">{e(t['place'])} *<input class="fld" type="text" name="place" autocomplete="street-address" required maxlength="200"></label>
<label class="full">{e(t['msg'])}<textarea class="fld" name="msg" rows="3" maxlength="1000" placeholder="{e(t['msgPh'])}"></textarea></label>
</div>
<label class="hp" aria-hidden="true">{e(t['honeypot'])}<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
<button type="button" class="geo-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e6c877" stroke-width="2" aria-hidden="true"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>{e(t['geoBtn'])}</button>
</section>
<section data-step="3" hidden>
<h2>{e(t['q5'])}</h2>
<p class="hint">{e(t['q5hint'])}</p>
<div class="cal">
<div class="cal-h"><button type="button" class="cal-prev" aria-label="{e(t['prevMonth'])}">‹</button><span class="cal-m" aria-live="polite"></span><button type="button" class="cal-next" aria-label="{e(t['nextMonth'])}">›</button></div>
<div class="cal-w" aria-hidden="true">{wd}</div>
<div class="cal-d"></div>
</div>
<button type="button" class="flex-btn" aria-pressed="false">{e(t['flexible'])}</button>
</section>
<section data-step="4" hidden>
<h2>{e(t['q6'])} <span style="font-weight:400;color:#b9c2d0;font-size:15px">({e(t['opt'])})</span></h2>
<p class="hint">{e(t['q6hint'])}</p>
<label class="drop"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#c9a24a" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/></svg><b>{e(t['photos'])}</b><span class="ph-info">{e(t['noPhotos'])}</span><input type="file" name="photos" accept="image/*" multiple></label>
<label class="consent"><input type="checkbox" name="consent" required><span>{consent} *</span></label>
</section>
<p class="of-err" role="alert" hidden></p>
<a class="btn btn-wa of-err-wa" href="{WA}" target="_blank" rel="noopener" hidden>{WA_ICON.format(s=20)}WhatsApp</a>
<div class="of-nav"><button type="button" class="btn btn-line of-back" hidden>← {e(t['back'])}</button><span class="spacer"></span><button type="submit" class="btn btn-gold of-fwd">{e(t['next'])} →</button></div>
</form>
<aside class="of-aside"><h2>{e(t['summary'])}</h2><dl class="sum"></dl>
<p>{e(t['asideWa'])} <a href="{WA}" target="_blank" rel="noopener">{PHONE}</a></p></aside>
</div>
</div>
<section class="of-done" hidden>
<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#c9a24a" stroke-width="2" aria-hidden="true" style="margin:0 auto"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3 3 7-7"/></svg>
<div class="done-ok"><h2 tabindex="-1">{e(t['thanks'])}</h2><p>{e(t['thanksSub'])}</p></div>
<div class="done-demo" hidden><h2 tabindex="-1">{e(t['demoTitle'])}</h2><p>{e(t['demoSub'])}</p></div>
<div class="btns"><a class="btn btn-wa btn-lg done-wa" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=22)}{e(t['demoBtn'])}</a><a class="btn btn-line" href="{rel(page, PATHS[lang]['home'])}">{e(t['home'])}</a></div>
</section>
</div></main>
{footer(page, lang, offer_bar=False)}
<script type="application/json" id="of-t">{tjson}</script>
<script src="{p}assets/angebot.js" defer></script>
</body>
</html>
'''
    return page, head(page, lang, m['otitle'], m['odesc'], alt_key='offer') + body


def ld_script(obj):
    data = json.dumps(dict({'@context': 'https://schema.org'}, **obj), ensure_ascii=False)
    return '<script type="application/ld+json">' + data.replace('</', '<\\/') + '</script>\n'


def faq_ld(items):
    return {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]}


def crumbs_ld(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': f'{SITE_URL}/{u}'} for i, (n, u) in enumerate(items)]}


def slugify(s):
    """„Großheppach“ -> „grossheppach“ (für Anker und Adressen)."""
    for a, z in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        s = s.lower().replace(a, z)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def km_from_base(ll):
    """Luftlinie in km von unserem Sitz in Weinstadt."""
    import math
    a, b = (48.8114, 9.3797), ll
    dlat, dlon = math.radians(b[0] - a[0]), math.radians(b[1] - a[1])
    h = math.sin(dlat / 2) ** 2 + math.cos(math.radians(a[0])) * math.cos(math.radians(b[0])) * math.sin(dlon / 2) ** 2
    return round(2 * 6371 * math.asin(math.sqrt(h)))


LP_CSS = (SRC / 'lp.css').read_text(encoding='utf-8')


def lp_page(kind, item):
    """Landingpage für eine Leistung (kind='svc') oder einen Ort (kind='city'), nur Deutsch."""
    lang = 'de'
    t = SITE[lang]
    if kind == 'svc':
        page = f'leistungen/{item["slug"]}/'
        crumbs = [('Startseite', ''), ('Leistungen', '#leistungen'), (item['name'], page)]
        title, desc, h1, intro = item['title'], item['desc'], item['h1'], item['intro']
        photo = item['photo']
    else:
        page = f'entruempelung/{item["slug"]}/'
        n = item['name']
        crumbs = [('Startseite', ''), ('Einsatzgebiet', '#gebiet'), (f'Entrümpelung {n}', page)]
        title = f'Haushaltsauflösung & Entrümpelung {n} | Matthias Entrümpelung'
        desc = (f'Haushaltsauflösung und Entrümpelung in {n} ({item["kreis"]}): Wohnungen, Häuser, Keller und Garagen, '
                f'besenrein übergeben. Ab 15 € pro m², rund um die Uhr erreichbar, Angebot per Foto.')
        h1 = f'Haushaltsauflösung und Entrümpelung in {n}'
        intro = item['text']
        photo = PAIRS[sum(map(ord, item['slug'])) % len(PAIRS)][0]
    p = rel(page, '')
    offer = rel(page, PATHS['de']['offer'])
    targets = {'de': page, 'en': PATHS['en']['home'], 'ro': PATHS['ro']['home']}
    label = next(x[1] for x in PAIRS if x[0] == photo)
    crumb_html = ' <span>›</span> '.join(
        (f'<a href="{p}{u}">{e(nm)}</a>' if i < len(crumbs) - 1 else f'<b aria-current="page">{e(nm)}</b>')
        for i, (nm, u) in enumerate(crumbs))
    hero = (f'<section class="lp-hero"><div class="wrap">\n'
            f'<div><nav class="crumbs" aria-label="Brotkrümel">{crumb_html}</nav>\n<h1>{e(h1)}</h1>\n<p class="lead">{e(intro)}</p>\n<p class="lp-price">Preise ab <b>15 € pro m²</b>, Endpreis je nach Objekt</p>\n'
            f'<div class="ctas"><a class="btn btn-gold btn-lg" href="{offer}">{e(t["offer"])}</a>'
            f'<a class="btn btn-wa btn-lg" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=22)}{e(t["waText"])}</a></div></div>\n'
            f'<div class="lp-ba"><figure><img src="{p}assets/img/{photo}-vorher.jpg" srcset="{p}assets/img/{photo}-vorher-klein.jpg 300w, {p}assets/img/{photo}-vorher.jpg 600w" sizes="(max-width:900px) 50vw, 300px" alt="{e(ALT_IMG["de"][0].format(label))}" width="600" height="800" fetchpriority="high"><figcaption>Vorher</figcaption></figure>'
            f'<figure><img src="{p}assets/img/{photo}-nachher.jpg" srcset="{p}assets/img/{photo}-nachher-klein.jpg 300w, {p}assets/img/{photo}-nachher.jpg 600w" sizes="(max-width:900px) 50vw, 300px" alt="{e(ALT_IMG["de"][1].format(label))}" width="600" height="800" loading="lazy" decoding="async"><figcaption>Nachher</figcaption></figure></div>\n'
            f'</div></section>')
    svc_items = ''.join(f'<li><a href="{p}leistungen/{x["slug"]}/">{e(x["name"])}</a></li>' for x in SC.SERVICES if x is not item)
    if kind == 'svc':
        main = ('<h2>Das übernehmen wir</h2><ul class="checks">' + ''.join(f'<li>{e(x)}</li>' for x in item['scope']) + '</ul>'
                + ''.join(f'<h2>{e(h)}</h2><p>{e(tx)}</p>' for h, tx in item['sections'])
                + '<h2>Im Einsatz in Stuttgart und Umgebung</h2><p>Unser Sitz ist in Weinstadt. Wir arbeiten in allen Stuttgarter Stadtbezirken '
                'und im Umkreis von 150 km, zum Beispiel in '
                + ', '.join(f'<a href="{p}entruempelung/{c["slug"]}/">{e(c["name"])}</a>' for c in SC.CITIES[:12]) + ' und vielen weiteren Orten.</p>'
                + ('<h2>Haushaltsauflösung in Ihrer Stadt</h2><ul class="chips cities">'
                   + ''.join(f'<li><a href="{p}entruempelung/{c["slug"]}/">Haushaltsauflösung {e(c["name"])}</a></li>' for c in SC.CITIES)
                   + '</ul>' if item['slug'] == 'haushaltsaufloesung-stuttgart' else ''))
        extra = [SC.FAQ['de'][1], SC.FAQ['de'][3]] if 'Was kostet' in item['faq'][-1][0] else [SC.FAQ['de'][0], SC.FAQ['de'][3]]
        faq_items = item['faq'] + extra
        side_h, side = 'Weitere Leistungen', svc_items
        svc_ld = {'@type': 'Service', 'name': f'{item["name"]} Stuttgart', 'serviceType': item['name'], 'description': desc,
                  'provider': {'@id': f'{SITE_URL}/#business'}, 'url': f'{SITE_URL}/{page}',
                  'areaServed': {'@type': 'GeoCircle', 'geoMidpoint': {'@type': 'GeoCoordinates', 'latitude': STUTTGART[0], 'longitude': STUTTGART[1]},
                                 'geoRadius': 150000}}
    else:
        n = item['name']
        km = km_from_base(item['ll'])
        dist = ('Hier ist unser Sitz, wir sind also in wenigen Minuten bei Ihnen.' if km < 3 else
                f'Von unserem Sitz in Weinstadt sind es in Luftlinie etwa {km} km bis {n}.')
        near = [c for c in SC.CITIES if c['slug'] in item['near']]
        main = (f'<h2>Wohnungen, Häuser, Keller und Garagen in {e(n)}</h2><p>{e(dist)} Wir räumen Wohnungen, Häuser, Keller, Dachböden und Garagen '
                f'im ganzen Gebiet von {e(n)} ({e(item["kreis"])}) und übergeben so, wie Sie es brauchen: besenrein, gereinigt oder gestrichen.</p>'
                + ''.join(f'<h2>{e(h)}</h2><p>{e(tx)}</p>' for h, tx in SC.LOCAL.get(item['slug'], []))
                + (f'<h2>Haushaltsauflösung in allen Ortsteilen von {e(n)}</h2>'
                   + ''.join(f'<h3 id="{slugify(o)}">Haushaltsauflösung und Entrümpelung in {e(o)}</h3><p>{e(tx)}</p>'
                             for o, tx in SC.ORTSTEILE[item['slug']]) if item['slug'] in SC.ORTSTEILE else '')
                + f'<h2>Das übernehmen wir in {e(n)}</h2><ul class="checks">'
                + ''.join(f'<li><a href="{p}leistungen/{x["slug"]}/">{e(x["name"])}</a></li>' for x in SC.SERVICES)
                + '<li>Rückbau, Bodenbeläge, Bauschutt</li><li>Reinigung, Streichen, Rasenmähen</li></ul>'
                f'<h2>Zugang, Treppen und Parken</h2><p>{e(item["access"])}</p>'
                f'<h2>Stadtteile von {e(n)}</h2><ul class="chips">' + ''.join((f'<li><a href="#{slugify(x)}">{e(x)}</a></li>' if x in dict(SC.ORTSTEILE.get(item['slug'], [])) else f'<li>{e(x)}</li>')
                          for x in item['parts']) + '</ul>'
                f'<p>Wir kommen in alle Stadtteile von {e(n)} und in die umliegenden Gemeinden.</p>'
                '<h2>In der Nähe</h2><p>Auch in ' + ', '.join(f'<a href="{p}entruempelung/{c["slug"]}/">{e(c["name"])}</a>' for c in near)
                + f' und in <a href="{p}">Stuttgart</a> sind wir regelmäßig im Einsatz.</p>')
        faq_items = [
            (f'Entrümpeln Sie auch in {n}?', f'Ja. {n} liegt in unserem Einsatzgebiet. Wir kommen in alle Stadtteile, zum Beispiel {", ".join(item["parts"][:3])}.'),
            (f'Was kostet eine Haushaltsauflösung in {n}?', 'Unsere Preise beginnen bei 15 € pro Quadratmeter. Der endgültige Preis hängt vom jeweiligen Objekt ab. '
             'Schicken Sie uns Fotos per WhatsApp oder über das Formular, dann bekommen Sie ein unverbindliches Angebot.'),
            (f'Wie schnell können Sie in {n} sein?', 'Wir sind rund um die Uhr erreichbar und melden uns schnellstmöglich. '
             'Den Termin vereinbaren wir mit Ihnen, einen Wunschtermin können Sie direkt im Formular wählen.'),
            SC.FAQ['de'][3]]
        side_h = 'Unsere Leistungen'
        side = ''.join(f'<li><a href="{p}leistungen/{x["slug"]}/">{e(x["name"])}</a></li>' for x in SC.SERVICES)
        svc_ld = {'@type': 'Service', 'name': f'Entrümpelung {n}', 'serviceType': 'Entrümpelung und Haushaltsauflösung', 'description': desc,
                  'provider': {'@id': f'{SITE_URL}/#business'}, 'url': f'{SITE_URL}/{page}',
                  'areaServed': {'@type': 'City', 'name': n, 'containedInPlace': {'@type': 'AdministrativeArea', 'name': item['kreis']}}}
    faq = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in faq_items)
    steps = ''.join(f'<li><span class="n">{i + 1}</span><span><b>{e(s[0])}</b><p>{e(s[1])}</p></span></li>' for i, s in enumerate(t['steps']))
    body = (f'{header(page, lang, targets)}\n<main id="inhalt">\n{hero}\n'
            f'<section class="pad"><div class="wrap lp-body">\n<div>{main}</div>\n'
            f'<aside class="lp-side"><h2>{e(side_h)}</h2><ul>{side}</ul>\n'
            f'<p style="margin:0 0 6px;font-size:15px">Rund um die Uhr erreichbar:</p>\n'
            f'<a class="btn btn-wa" href="{WA}" target="_blank" rel="noopener">{WA_ICON.format(s=20)}{PHONE}</a>\n'
            f'<a class="btn btn-gold" href="{offer}">{e(t["offer"])}</a></aside>\n</div></section>\n'
            f'<section class="pad bg2"><div class="wrap">\n<h2 class="sec" style="margin-bottom:30px">{e(t["stepsTitle"])}</h2>\n'
            f'<ol class="steps">{steps}</ol>\n</div></section>\n'
            f'<section class="pad"><div class="wrap faq">\n<h2 class="sec">Häufige Fragen</h2>\n{faq}\n'
            f'<div class="cta"><div><h2>{e(t["ctaTitle"])}</h2><p>{e(t["ctaSub"])}</p></div><a class="btn" href="{offer}">{e(t["offer"])} →</a></div>\n'
            f'</div></section>\n</main>\n{footer(page, lang)}\n<script src="{p}assets/site.js" defer></script>\n</body>\n</html>\n')
    ld = ld_script({'@graph': [svc_ld, faq_ld(faq_items), crumbs_ld([(nm, '' if u.startswith('#') else u) for nm, u in crumbs])]})
    return page, head(page, lang, title, desc, LP_CSS, ld=ld) + body


def lp_pages():
    return [lp_page('svc', x) for x in SC.SERVICES] + [lp_page('city', c) for c in SC.CITIES]


PH = lambda s: f'<span class="ph">[{e(s)}]</span>'


def legal_page(kind):
    page = LEGAL[kind]
    targets = {c: PATHS[c]['home'] for c in LANGS}
    if kind == 'imp':
        title = 'Impressum'
        desc = f'Impressum von {COMPANY}, Inhaber Andrei Matei, {ADDR1}. Entrümpelung in Stuttgart und 150 km Umkreis.'
        robots = 'index, follow'
        content = f'''<h1>Impressum</h1>
<p class="note">Noch zu ergänzen: die Steuernummer (beantragt).</p>
<h2>Angaben gemäß § 5 DDG</h2>
<p>{COMPANY}<br>Inhaber: Andrei Matei<br>{ADDR}<br>Deutschland</p>
<h2>Kontakt</h2>
<p>Telefon / WhatsApp: <a href="{TEL}">{PHONE}</a><br>E-Mail: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
<h2>Umsatzsteuer</h2>
<p>Kleinunternehmer gemäß § 19 UStG: Es wird keine Umsatzsteuer berechnet und ausgewiesen.<br>Steuernummer: {PH('wird nachgereicht')}</p>
<h2>Gewerbe</h2>
<p>Gewerbe angemeldet bei der Stadt Weinstadt.</p>
<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
<p>Andrei Matei, {ADDR1}</p>
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Haftung für Inhalte und Links</h2>
<p>Die Inhalte dieser Website wurden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität können wir jedoch keine Gewähr übernehmen. Für Inhalte externer Links sind ausschließlich deren Betreiber verantwortlich.</p>
<h2>Bildnachweis</h2>
<p>Fotos: eigene Aufnahmen von {COMPANY}.</p>'''
    else:
        title = 'Datenschutzerklärung'
        desc = f'Datenschutzerklärung von {COMPANY}: Hosting, Cookies, Google Analytics, Angebotsformular, WhatsApp.'
        robots = 'noindex, follow'
        content = f'''<h1>Datenschutzerklärung</h1>
<p class="note">Entwurf: Die markierten Felder müssen ausgefüllt und der Text vor der Veröffentlichung geprüft werden, besonders sobald Formular-Versand (Server/Automatisierung) und Hosting feststehen.</p>
<h2>1. Verantwortlicher</h2>
<p>{COMPANY}, Inhaber Andrei Matei, {ADDR1}<br>Telefon / WhatsApp: {PHONE}, E-Mail: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
<h2>2. Hosting und Server-Logdateien</h2>
<p>Diese Website wird bei Vercel (Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA) betrieben. Beim Aufruf werden technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser) vom Anbieter verarbeitet, um die Website auszuliefern und abzusichern. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren Betrieb).</p>
<h2>3. Cookies und Google Analytics</h2>
<p>Technisch notwendige Cookies setzen wir nicht. Ihre Auswahl im Cookie-Hinweis speichern wir nur lokal in Ihrem Browser (Local Storage).</p>
<p>Nur wenn Sie im Cookie-Hinweis auf „Akzeptieren“ klicken, nutzen wir Google Analytics 4, einen Webanalysedienst der Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Google Analytics setzt Cookies und verarbeitet Nutzungsdaten (z. B. aufgerufene Seiten, Verweildauer, Gerät, Browser, ungefährer Standort auf Basis der gekürzten IP-Adresse), damit wir die Nutzung unserer Website auswerten und verbessern können. Eine Übermittlung an Google LLC in den USA ist möglich; Google ist nach dem EU-US Data Privacy Framework zertifiziert.</p>
<p>Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO und § 25 Abs. 1 TDDDG. Sie können die Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen, über den Link „Cookie-Einstellungen“ unten auf jeder Seite. Die Analysedaten werden nach 14 Monaten gelöscht.</p>
<p>Schriftarten werden von unserem eigenen Server geladen; es werden keine Daten an Google Fonts übertragen.</p>
<h2>4. Angebotsformular</h2>
<p>Wenn Sie das Formular nutzen, verarbeiten wir Ihre Angaben zum Objekt, Ihren Namen, Ihre Telefonnummer, Adresse bzw. Ort, auf Wunsch Ihren Standort (GPS), Ihren Wunschtermin und die Fotos, die Sie hochladen. Zweck ist die Erstellung eines Angebots und die Kontaktaufnahme mit Ihnen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen) sowie Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO für Fotos und Standort. Die Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen.</p>
<p>Die Anfrage (Formulardaten, Nachricht und Fotos) wird verschlüsselt über eine Server-Funktion unseres Hosters Vercel (siehe Abschnitt 2) an unser Automatisierungssystem n8n {PH('Betreiber/Standort des n8n-Servers')} weitergeleitet. Dort wird sie in einer Tabelle gespeichert und als Nachricht mit den Fotos an den Telegram-Messenger des Inhabers (Telegram Messenger Inc.) gesendet, damit wir uns schnell bei Ihnen melden können. {PH('Angaben zu Auftragsverarbeitungsverträgen und zur Übermittlung in Drittländer (z. B. EU-US Data Privacy Framework bzw. Standardvertragsklauseln)')}</p>
<p>Kommt kein Auftrag zustande, löschen wir Ihre Anfrage samt Fotos spätestens 6 Monate nach Eingang. Kommt ein Auftrag zustande, gelten die gesetzlichen Aufbewahrungsfristen (z. B. 6 bzw. 10 Jahre für Geschäftsunterlagen).</p>
<h2>5. Kontakt per WhatsApp oder Telefon</h2>
<p>Wenn Sie uns über WhatsApp schreiben, verarbeitet die WhatsApp Ireland Ltd. (Meta) Ihre Daten nach deren eigenen Datenschutzbestimmungen; dabei kann eine Übermittlung in die USA erfolgen. Wir nutzen Ihre Nachrichten nur zur Bearbeitung Ihrer Anfrage. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Alternativ erreichen Sie uns telefonisch.</p>
<h2>6. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21 DSGVO). Wenden Sie sich dazu an die oben genannten Kontaktdaten.</p>
<p>Sie können sich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg.</p>
<h2>7. Stand</h2>
<p>Dezember 2026</p>'''
    body = f'''{header(page, 'de', targets, nav=False)}
<main id="inhalt" class="legal">{content}</main>
{footer(page, 'de')}
<script src="{rel(page, '')}assets/site.js" defer></script>
</body>
</html>
'''
    return page, head(page, 'de', title + ' | Matthias Entrümpelung', desc, robots=robots) + body


COOKIE = {
    'de': {'title': 'Cookies & Statistik', 'text': 'Mit Ihrer Zustimmung nutzen wir Google Analytics, um zu verstehen, wie unsere Website genutzt wird. Ohne Zustimmung werden keine Statistik-Cookies gesetzt. Sie können Ihre Wahl jederzeit unter „Cookie-Einstellungen“ ändern.', 'yes': 'Akzeptieren', 'no': 'Ablehnen', 'settings': 'Cookie-Einstellungen'},
    'en': {'title': 'Cookies & statistics', 'text': 'With your consent we use Google Analytics to understand how our website is used. Without consent no statistics cookies are set. You can change your choice at any time under “Cookie settings”.', 'yes': 'Accept', 'no': 'Decline', 'settings': 'Cookie settings'},
    'ro': {'title': 'Cookie-uri și statistici', 'text': 'Cu acordul dvs. folosim Google Analytics ca să înțelegem cum este folosit site-ul. Fără acord nu se setează cookie-uri de statistică. Puteți schimba oricând alegerea din „Setări cookie”.', 'yes': 'Accept', 'no': 'Refuz', 'settings': 'Setări cookie'},
}
THEME_LABEL = {'de': ('Design', 'Dunkel', 'Hell'), 'en': ('Theme', 'Dark', 'Light'), 'ro': ('Temă', 'Închis', 'Alb')}
LIGHT = 'hell/'


def build_pages():
    return [home_page(l) for l in LANGS] + [offer_page(l) for l in LANGS] + [legal_page('imp'), legal_page('ds')] + lp_pages()


def theme_badge(page, base, lang, light):
    lab = THEME_LABEL[lang]
    dark_url = rel(page, base)
    light_url = rel(page, LIGHT + base)
    return (f'<nav class="tbadge" aria-label="{lab[0]}">{lab[0]}: '
            f'<a href="{dark_url}"{' class="on" aria-current="true"' if not light else ''}>{lab[1]}</a>'
            f'<a href="{light_url}"{' class="on" aria-current="true"' if light else ''}>{lab[2]}</a></nav>\n')


def main():
    pages = build_pages()
    for path, doc in pages:
        f = OUT / path / 'index.html'
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(doc, encoding='utf-8')
    cfg = OUT / 'assets' / 'config.js'
    cur = cfg.read_text(encoding='utf-8') if cfg.exists() else ''
    def keep(name):
        import re
        mm = re.search(r'window\.' + name + r' = ("[^"]*");', cur)
        return json.loads(mm.group(1)) if mm else ''
    endpoint = os.environ.get('FORM_ENDPOINT', '').strip() or keep('ANGEBOT_ENDPOINT') or '/api/cerere'
    ga = os.environ.get('GA_MEASUREMENT_ID', '').strip() or keep('GA_ID')
    cfg.write_text('// Server-Funktion für das Angebotsformular (nie die n8n-Adresse hier eintragen!).\n'
                   '// Auf *.github.io gibt es keine Server-Funktion: dort läuft das Formular im Testbetrieb (WhatsApp).\n'
                   f'window.ANGEBOT_ENDPOINT = {json.dumps(endpoint)};\n'
                   '// Google-Analytics-4-Messungs-ID, z. B. "G-XXXXXXXXXX". Leer = kein Analytics und kein Cookie-Hinweis.\n'
                   f'window.GA_ID = {json.dumps(ga)};\n', encoding='utf-8')
    (OUT / '.nojekyll').write_text('', encoding='utf-8')
    write_sitemap()
    print('Erzeugt:', ', '.join('/' + p for p, _ in pages))


def write_sitemap():
    import datetime
    today = datetime.date.today().isoformat()
    urls = []
    for key, prio in (('home', '1.0'), ('offer', '0.8')):
        alts = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{c}" href="{SITE_URL}/{PATHS[c][key]}"/>' for c in LANGS)
        alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE_URL}/{PATHS["de"][key]}"/>'
        for c in LANGS:
            urls.append(f'  <url>\n    <loc>{SITE_URL}/{PATHS[c][key]}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>{prio}</priority>{alts}\n  </url>')
    for pg, _ in lp_pages():
        urls.append(f'  <url>\n    <loc>{SITE_URL}/{pg}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>{"0.8" if pg.startswith("leistungen") else "0.7"}</priority>\n  </url>')
    urls.append(f'  <url>\n    <loc>{SITE_URL}/{LEGAL["imp"]}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>0.2</priority>\n  </url>')
    (OUT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + '\n'.join(urls) + '\n</urlset>\n', encoding='utf-8')
    (OUT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE_URL}/sitemap.xml\n', encoding='utf-8')


if __name__ == '__main__':
    main()
