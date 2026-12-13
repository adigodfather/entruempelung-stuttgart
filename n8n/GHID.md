# Formular → n8n → Telegram: ghid de instalare

Fluxul are drumul ăsta:
**site (formular)** → **funcția de pe Vercel** (`api/cerere.js`, care adaugă headerul secret) → **n8n „Matthias — cereri”** → **Telegram (botul lui Matthias)** + **Data Table „Matthias cereri”**.
Cheile nu stau nicăieri în cod. Le pui doar în n8n (credentiale) și în variabilele de mediu (local `.env.local`, online în Vercel).

## A. n8n

> Ai nevoie de o versiune n8n care are **Data tables**. Le are orice versiune de la sfârșitul lui 2025 încoace. Testat cu n8n 2.50.

1. **Creează tabelul.** Mergi la Overview → **Data tables** → *Create* și numește-l exact **`Matthias cereri`**.
   Adaugă coloanele de mai jos:
   - de tip *String*: `primit`, `nume`, `telefon`, `adresa`, `cladire`, `detalii`, `parcare`, `data_dorita`, `mesaj`, `limba`, `gps`, `stare`;
   - de tip *Number*: `poze`.
2. **Importă fluxul.** Mergi la Workflows → *Import from file* și alege `n8n/matthias-cereri.json`. Numele fluxului e „Matthias — cereri”. Pune-i și tagul `matthias`, dacă nu a venit odată cu importul.
3. **Alege credentialele în noduri.**
   - În nodul **Webhook** alegi **Header Auth ANDREI MATEI**.
   - În toate nodurile **Telegram** alegi **ANDREI_MATEI_BOT**. Nodurile sunt: „Telegram: mesaj”, „Telegram: o poză”, „Telegram: urcă pozele (temporar)”, „Telegram: șterge temporarele” și „Album 2 poze” … „Album 10 poze”.
   - Nodul **Salvează în Data Table** caută automat tabelul după nume. Dacă îl vezi cu roșu, alege tabelul din listă.
4. **Află chat ID-ul lui Matthias.**
   1. Matthias deschide botul în Telegram și îi scrie **/start**.
   2. În n8n faci un flux nou de test cu nodul **Telegram Trigger** (credential ANDREI_MATEI_BOT, Updates: *message*) și apeși *Listen for test event*.
   3. Matthias scrie din nou ceva botului, de exemplu „test”.
   4. În rezultat apare `message.chat.id`, un număr de felul `123456789`. Acela e chat ID-ul.
   5. Ștergi fluxul de test. Asta contează: atât timp cât un Telegram Trigger ascultă, el preia mesajele botului.
5. **Pune chat ID-ul în flux.** Deschide nodul **Setări** din „Matthias — cereri” și înlocuiește `PUNE_AICI_CHAT_ID` cu numărul aflat.
6. **Salvează și activează.** Apasă *Save*, apoi activează sau publică fluxul.
7. **Copiază adresa.** În nodul Webhook iei **Production URL**, care se termină în `/webhook/matthias-cereri`. Asta e valoarea pentru `N8N_WEBHOOK_URL`.

## B. Test cap-coadă pe calculatorul tău

Ai nevoie de Node.js 20 sau mai nou.

1. Clonează sau descarcă repo-ul `adigodfather/entruempelung-stuttgart` și intră în folder.
2. Copiază `env.local.example` cu numele **`.env.local`** și completează cele 3 valori:
   - `N8N_WEBHOOK_URL`: Production URL de la pasul A.7;
   - `N8N_HEADER_NAME`: numele headerului din credentialul „Header Auth ANDREI MATEI”;
   - `N8N_HEADER_VALUE`: valoarea headerului.
   `.env.local` e în `.gitignore`, deci nu ajunge niciodată pe GitHub.
3. Pornește serverul local: `node dev-server.js`.
4. Deschide **http://localhost:3000/angebot/** (sau `/ro/oferta/`), completează formularul, pune câteva poze și bifează acordul.
   Așteaptă câteva secunde înainte de trimitere: un formular trimis în mai puțin de 4 secunde e tratat ca spam.
5. Rezultatul așteptat:
   - pe site apare „Vă mulțumim! Vă contactăm în curând”;
   - Matthias primește pe Telegram mesajul cu datele, apoi pozele ca album;
   - în Data Table apare un rând nou cu stare „nouă”.
   Dacă ceva nu merge, deschide în n8n *Executions* la fluxul „Matthias — cereri” și vezi la care nod s-a oprit.

Dacă preferi CLI-ul Vercel, merge și `vercel dev`, după `vercel link`. Și el citește `.env.local`.

## C. Online pe Vercel

1. Vercel → **Add New → Project** → importă `adigodfather/entruempelung-stuttgart`. Setările vin din `vercel.json`: fără build, folderul `public`, funcția `api/cerere.js`.
2. Mergi la **Settings → Environment Variables** și adaugă `N8N_WEBHOOK_URL`, `N8N_HEADER_NAME` și `N8N_HEADER_VALUE`, bifate pentru Production și Preview. Apoi dă **Redeploy**.
3. După ce cumpărați domeniul, îl adaugi la Settings → Domains. Formularul merge automat pe domeniu.
4. De reținut: termenii Vercel spun că planul gratuit **Hobby** e doar pentru uz personal, necomercial. Pentru site-ul unei firme e nevoie de **Pro**, circa 20 $ pe lună.

Pe linkul de GitHub Pages formularul rămâne în varianta WhatsApp, pentru că acolo nu există funcție pe server.

## Ce protecții are

- Pozele: maximum 10, doar imagini, micșorate în browser ca să încapă în limita Vercel de 4,5 MB.
- Bifa de acord DSGVO e obligatorie și are link la Datenschutz. Funcția și n8n o verifică încă o dată.
- Anti-spam:
  - un câmp ascuns, iar cererile care îl completează sunt aruncate fără să ajungă la n8n;
  - un timp minim de completare de 4 secunde;
  - maximum 3 trimiteri pe oră din același browser;
  - maximum 5 trimiteri la 10 minute de pe același IP.
- Funcția acceptă cereri doar de pe propriul site (verifică Origin).
- n8n răspunde cu `{ok:true}` sau cu o eroare clară. În caz de eroare, clientului i se oferă WhatsApp.

Fluxul JSON se regenerează cu `python3 n8n/make_workflow.py`.
