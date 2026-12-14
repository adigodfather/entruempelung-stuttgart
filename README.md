# Entrümpelung Stuttgart – Website

Statische Website für **Matthias Entrümpelungen & Dienstleistungen** (Stuttgart + 150 km), in drei Sprachen:

| Sprache | Startseite | Angebot |
|---|---|---|
| Deutsch | `/` | `/angebot/` |
| English | `/en/` | `/en/quote/` |
| Română | `/ro/` | `/ro/oferta/` |

Dazu `/impressum/` und `/datenschutz/` (nur Deutsch, mit Feldern `[...]` zum Ausfüllen).

## Lokal ansehen

Python 3 genügt:

```bash
python3 -m http.server 8000 -d public
```

Dann im Browser öffnen: http://localhost:8000

## Ändern

- Texte: `src/texts.json` (Startseite und Formular) und `build.py` (Seitentitel, Impressum, Datenschutz).
- Aussehen: `public/assets/site.css`. Animation: `src/house.svg` + `src/house.css`. Karte: `src/map.svg`.
- Logik: `public/assets/site.js` (Sprache, Animation, Vorher/Nachher) und `public/assets/angebot.js` (Formular).
- Nach Änderungen an `src/` oder `build.py`: `python3 build.py` ausführen und `public/` mit committen.

## Formular → n8n

Das Formular sendet per `POST` (multipart/form-data) an die Adresse in `public/assets/config.js`.
Ist sie leer (aktuell), läuft es im Testbetrieb: Am Ende wird eine fertige WhatsApp-Nachricht mit allen Angaben angeboten.

Adresse setzen: `N8N_WEBHOOK_URL=https://… python3 build.py` (oder `config.js` direkt bearbeiten).
Keine Schlüssel oder Passwörter in dieses Repository legen.

Gesendete Felder: `sprache, objekt, etagen, keller, dachboden, kellerabteil, garage, gartenhaus, sonstige, wohnung_etage, aufzug, parken, name, telefon, adresse, lat, lon, termin, fotos_anzahl, einwilligung, zusammenfassung, gesendet` sowie Fotos als `foto_1 … foto_10`.

## Veröffentlichung

Bei jedem Push auf `main` veröffentlicht GitHub Actions den Ordner `public/` auf GitHub Pages.
Hauptadresse ist **https://www.matthias-entruempelung.de** (Vercel). Die Kopie auf GitHub Pages und die Adresse `*.vercel.app` sind für Suchmaschinen gesperrt (`noindex`), damit es keinen doppelten Inhalt gibt.

## SEO

`build.py` erzeugt pro Seite Titel, Beschreibung, Canonical, `hreflang` (DE/EN/RO + x-default), Open Graph (Bild `assets/img/og-image.jpg`), strukturierte Daten (`LocalBusiness`, nur auf den Startseiten) sowie `sitemap.xml` und `robots.txt`.

- Google Analytics: `GA_MEASUREMENT_ID=G-XXXXXXXXXX python3 build.py` (wird erst nach Zustimmung im Cookie-Hinweis geladen).
- Search Console per HTML-Tag statt DNS: `GSC_VERIFY=<code> python3 build.py`.
- Unterseiten (nur Deutsch): 7 Leistungen unter `/leistungen/…/` und 24 Orte unter `/entruempelung/<ort>/`. Texte in `src/seo_content.py` (Leistungen, Orte, häufige Fragen), Aussehen in `src/lp.css`. Neue Stadt = neuer Eintrag in `CITIES`, dann `python3 build.py`.
- Häufige Fragen stehen auf der Startseite (DE/EN/RO) und auf jeder Unterseite, jeweils mit `FAQPage`-Daten.
- Steuernummer kommt später ins Impressum (`build.py`, Funktion `legal_page`).
