# Orbit 1.0 — Premium Technology Platform

**Everything comes together.**

Orbit 1.0 is de volledige website, webshop, klantenomgeving en het Admin Center van het merk Orbit. Alles draait op je eigen Ubuntu-server in Docker: Next.js (frontend en backend-API's), PostgreSQL en een achtergrondworker. Je hebt geen betaalde externe diensten nodig.

> **Belangrijk:** alle producten zijn productconcepten met de status *In ontwikkeling*. Prijzen en specificaties zijn indicatief. Online betalen staat standaard **uit**. Juridische teksten zijn **sjablonen** die je zelf moet aanvullen en laten nakijken. Zie [Vóór de commerciële lancering](#vóór-de-commerciële-lancering).

---

## Inhoud

1. [Snelle installatie](#snelle-installatie)
2. [Toegang tot het Admin Center](#toegang-tot-het-admin-center)
3. [Architectuur en mappen](#architectuur-en-mappen)
4. [Geïmplementeerde functies](#geïmplementeerde-functies)
5. [Configuratie (.env)](#configuratie-env)
6. [Cloudflare Tunnel en reverse proxy](#cloudflare-tunnel-en-reverse-proxy)
7. [Online betalingen activeren (Stripe of Mollie)](#online-betalingen-activeren)
8. [E-mail (SMTP)](#e-mail-smtp)
9. [Orbit Intelligence koppelen aan Ollama](#orbit-intelligence-koppelen-aan-ollama)
10. [Back-ups en herstel](#back-ups-en-herstel)
11. [Updates](#updates)
12. [Tests](#tests)
13. [Beperkingen en wat nog configuratie vereist](#beperkingen-en-wat-nog-configuratie-vereist)
14. [Vóór de commerciële lancering](#vóór-de-commerciële-lancering)
15. [Probleemoplossing](#probleemoplossing)

---

## Snelle installatie

**Vereisten:** Ubuntu 22.04 of 24.04 (of een andere Linux met Docker), Docker Engine 24+ met de Compose v2-plugin, minstens 2 GB RAM, 5 GB vrije schijfruimte en internettoegang tijdens het bouwen (npm-register en Docker Hub).

```bash
unzip Orbit-1.0.zip -d ~/orbit-install
cd ~/orbit-install/Orbit-1.0
sudo bash install.sh
```

Het script stelt een paar vragen (poort, proxy/tunnel, publieke URL, e-mailadres en wachtwoord van de beheerder) en voert daarna de 12 stappen uit:

| # | Stap |
|---|------|
| 1 | Serververeisten controleren (Docker, Compose, geheugen, schijfruimte, conflicterende containers/volumes) |
| 2 | Controleren of de poort vrij is (standaard **8095**; bij een bezette poort wordt een andere gevraagd) |
| 3 | Mappen aanmaken in **/srv/orbit** (`backups/` met rechten 700) |
| 4 | `.env` genereren met willekeurige wachtwoorden en secrets (rechten 600) |
| 5 | Docker-images bouwen (`orbit-web`, `orbit-tools`) |
| 6 | PostgreSQL 16 starten en wachten tot de database gezond is |
| 7 | Database-migraties uitvoeren |
| 8 | Initiële producten, categorieën, landen/btw, juridische sjablonen en inhoud laden |
| 9 | Het eerste administratoraccount aanmaken (zelfgekozen of veilig gegenereerd wachtwoord) |
| 10 | De website en de worker starten (automatische herstart) |
| 11 | Healthchecks uitvoeren |
| 12 | De installatiegegevens tonen |

Niet-interactief installeren kan ook:

```bash
sudo ORBIT_NONINTERACTIVE=1 ORBIT_PORT=8095 ORBIT_BEHIND_PROXY=ja \
     ORBIT_SITE_URL=https://orbit.jouwdomein.be ORBIT_ADMIN_EMAIL=jij@jouwdomein.be \
     bash install.sh          # zonder ORBIT_ADMIN_PASSWORD wordt een sterk wachtwoord gegenereerd
```

**Veiligheid van de installatie.** Het script maakt uitsluitend resources aan met de naam `orbit…`: de containers `orbit-web`, `orbit-db`, `orbit-worker` en `orbit-migrate`, het netwerk `orbit_net`, de volumes `orbit_db` en `orbit_uploads`, en de map `/srv/orbit`. Het verwijdert of wijzigt niets anders. Bestaat er al een container of volume met die naam, dan stopt het script zonder iets te overschrijven.

## Toegang tot het Admin Center

- Adres: `https://jouw-domein/admin` (of `http://server-ip:8095/admin`)
- Log in met het beheerdersaccount uit stap 9. Beheerders komen na het inloggen automatisch in het Admin Center terecht.
- **Activeer meteen tweestapsverificatie:** Account → Beveiliging → *Tweestapsverificatie activeren*.
- Wachtwoord vergeten of extra beheerder nodig?

  ```bash
  cd /srv/orbit
  sudo bash scripts/reset-admin.sh jij@jouwdomein.be
  ```

**Rollen (RBAC).** De rollen Klant, Support, Redacteur, Manager en Beheerder hebben elk hun eigen rechten. Je beheert ze in *Admin → Gebruikers en rollen*, waar ook de volledige rechtentabel staat. Er blijft altijd minstens één beheerder over.

## Architectuur en mappen

| Onderdeel | Technologie |
|---|---|
| Frontend en backend | Next.js 15 (App Router, React 19, TypeScript), server-rendered en API-routes in één beveiligde applicatie |
| Styling en animatie | Tailwind CSS 3, Framer Motion 12, eigen variabel lettertype (Archivo, zelf gehost) |
| Database | PostgreSQL 16 met Prisma ORM 6 (migraties, geparametriseerde queries) |
| Achtergrondtaken | `orbit-worker`: e-mailoutbox (SMTP), opschoning van sessies, tokens en winkelmandjes |
| Opslag | Docker-volume `orbit_uploads`, achter een uitwisselbare `StorageProvider`-interface (S3 later mogelijk) |
| PDF | PDFKit (facturen) |
| Containers | Docker Compose: `orbit-web`, `orbit-db`, `orbit-worker` en `orbit-migrate` (eenmalig), op een eigen netwerk met eigen volumes |

De gevraagde mappenstructuur is aangepast aan Next.js, waar frontend en backend bewust in één beveiligde applicatie zitten:

```
Orbit-1.0/
├── web/                      ← frontend + backend (Next.js)
│   ├── src/app/(site)/       ← publieke website, webshop, account, support
│   ├── src/app/admin/        ← Admin Center
│   ├── src/app/api/          ← backend-API's (auth, cart, checkout, admin, …)
│   ├── src/lib/              ← domeinlogica: prijzen, btw, orders, sessies, RBAC, i18n, opslag, betalingen, AI
│   ├── src/components/       ← UI-componenten
│   ├── prisma/               ← databaseschema, migraties, initiële gegevens (seed)
│   ├── public/{images,products,logos,icons,fonts}
│   ├── worker/               ← achtergrondworker
│   ├── scripts/              ← create-admin.mjs, generate-assets.mjs
│   └── tests/unit/           ← unittests (Vitest)
├── database/                 ← uitleg over schema, migraties en back-ups
├── scripts/                  ← reset-admin.sh, Cloudflare Tunnel-voorbeeld, cron-voorbeeld, Nginx-/Caddy-voorbeeld
├── tests/e2e/                ← end-to-end-tests (Playwright)
├── docs/screenshots/         ← schermafbeeldingen van de opgeleverde versie
├── docker-compose.yml, .env.example
├── install.sh, update.sh, backup.sh, restore.sh
└── README.md, SECURITY.md, LICENSES.md, CHANGELOG.md, TESTRAPPORT.md
```

## Geïmplementeerde functies

**Merk en design.** Eigen Orbit-logo met orbitale ring, die als scrollvoortgang in de navigatie meedraait. Originele productrenders (SVG) voor alle 12 producten, 20 originele appiconen voor Orbit OS en Intelligence, en een palet in diepzwart, grafiet, zilver en elektrisch blauw. Donkere en lichte modus, volledig responsive, met respect voor `prefers-reduced-motion`.

**Website.**
- Premium navigatie met geanimeerde mega-dropdowns (met productafbeeldingen), zoekfunctie (ook `/` of Ctrl/Cmd+K), account, winkelmandje en een mobiel menu.
- Homepage met:
  - een cinematografische hero (de ring tekent zich rond de producten)
  - vijf schermvullende productpodia, elk met eigen achtergrond
  - een interactieve vergelijking en een geanimeerde ecosysteemvisual
  - uitgelichte producten, aankondigingen, een privacysectie, nieuwsbrief en premium footer
- Lijnpagina's (Home Server, Display), een exclusieve donkere Studio-pagina, een Ecosysteem-pagina met de 9 toekomstige categorieën, en Nieuws.
- **Productpagina's:**
  - galerij met zoom en panning, video (upload, YouTube of Vimeo), 3D-podium met muis-tilt
  - specificaties per taal, afmetingen, gewicht, aansluitingen en kleuren
  - **configurator** met live prijs, vergelijking met andere modellen, compatibele producten
  - FAQ, handleidingen, garantie, status, interesse registreren en offerte aanvragen
  - bestellen alleen wanneer het product bestelbaar is
- **Orbit OS-pagina** met 12 appiconen en een interactieve webdemo: dashboard, bestanden, CPU, geheugen, opslag, netwerk, apps, AI-chat, camera's en instellingen. Overal staat duidelijk het label *Demonstratiegegevens*.
- **Orbit Intelligence-pagina** met 9 modules en een demo-interface. De AI-backend is uitwisselbaar (demo of Ollama) en vereist geen betaalde API.
- Orbit AI Enterprise heeft een **offerteconfigurator** (GPU's, geheugen, opslag, netwerk, gebruikers, installatie, support) met indicatieve richtprijs.

**Productstatussen.** In ontwikkeling (standaard), Binnenkort beschikbaar, Beschikbaar voor interesselijst, Pre-order, Op voorraad, Tijdelijk uitverkocht, Niet meer beschikbaar en Alleen op aanvraag. Een bestelknop verschijnt alleen bij *Pre-order* of *Op voorraad* (met voorraad). De server dwingt dit ook af bij het toevoegen aan het winkelmandje en bij het afrekenen. Gaat een product naar Pre-order, Op voorraad of Binnenkort beschikbaar, dan krijgt de wachtlijst automatisch een e-mail.

**Webshop.**
- Catalogus met zoeken, filters en sorteren; favorieten (lokaal voor gasten, gesynchroniseerd in het account) en vergelijken (tot 4 producten).
- Winkelmandje met kortingscodes (percentage of vast bedrag, minimumbedrag, maximaal gebruik, geldigheid, eventueel per product).
- Dynamische prijzen per configuratie, **landafhankelijke btw** (BE, NL, LU, FR, DE vooraf ingesteld) en landafhankelijke verzendkosten met drempel voor gratis verzending.
- Voorraadbeheer met atomische reservering bij bestelling en terugzetten bij annulering.
- Checkout als gast of met account, bestelbevestiging en **PDF-facturen** met opeenvolgende nummering per jaar.
- Bestelgeschiedenis, verzendstatus met track-and-trace, retouraanvragen, offerteaanvragen en interesse- en wachtlijsten.
- Betalingsarchitectuur voor **Stripe** (Checkout + ondertekende webhook) en **Mollie** (Payments API + webhook met verificatie), standaard uitgeschakeld. Kaartgegevens worden nooit door Orbit verwerkt of opgeslagen.

**Orbit Account.** Registreren en inloggen, profiel, adressen, bestellingen met facturen en retouren, garanties, apparaten registreren via serienummer (**Mijn Orbit**), persoonlijke API-sleutels voor toekomstige Orbit-apparaten (`POST /api/devices/v1/heartbeat`), supporttickets, favorieten, offertes, notificaties, wachtwoordherstel, **tweestapsverificatie** (TOTP + herstelcodes), afmelden op alle apparaten, **gegevensexport (JSON)** en een aanvraag tot accountverwijdering.

**Admin Center.**
- **Dashboard:** omzet, bestellingen, klanten, voorraadwaarschuwingen, winstmarge, openstaande betalingen, offertes, wachtlijsten, tickets, populaire producten, anonieme bezoekersstatistieken, retouren en een **checklist voor de lancering**.
- **Producten:**
  - toevoegen, wijzigen en verwijderen; categorieën beheren
  - verkoopprijs, kostprijs en **automatische marge**; status, voorraad en specificaties per taal; vertalingen
  - configuratieopties met meerprijs en meerkost; kortingen; serienummers
  - media: **meerdere bestanden tegelijk uploaden, plakken met Ctrl/Cmd+V, slepen om te herschikken**, video's, alternatieve tekst
  - SEO-instellingen
- **Bestellingen:** status, betaling, verzending, track-and-trace, factuur genereren, annuleren (voorraad terug), terugbetalingen registreren; retouren en offertes behandelen.
- **Financieel:** kostprijzen excl. btw, verkoopprijzen incl. en excl. btw, brutowinst en marge per product, btw-overzicht per land en tarief, maand- en jaaromzet, financiële rapporten en **CSV-exports** (bestellingen, maandrapport, btw, producten, klanten, offertes, wachtlijst).
- **Website:** homepage (hero, banner, productsecties), navigatie (volgorde, labels, zichtbaarheid), footer, aankondigingen en nieuws, kennisbank en handleidingen, FAQ, juridische pagina's, e-mailtemplates, **onderhoudsmodus**, downloads en storingsmeldingen. Alle belangrijke inhoud is bewerkbaar in vier talen, zonder de broncode te wijzigen.
- **Systeem:** bedrijfsgegevens, btw/verzending per land, betalings- en e-mailstatus, gebruikers en rollen, **auditlog**.

**Support.** Kennisbank, FAQ, handleidingen, software- en firmwaredownloads (alleen echte, gepubliceerde bestanden), garantie- en serienummercontrole, supporttickets (ook voor gasten), contactformulier, **live systeemstatus** (alleen diensten die echt bestaan) en storingsmeldingen.

**Internationaal.** Nederlands (standaard), Engels, Frans en Duits via één centraal vertaalsysteem met afgedwongen volledigheid (TypeScript). Ook taal- en landkeuze, regionale datum- en valutanotatie, een valuta-architectuur per land en landafhankelijke btw en verzending.

**Technisch.** Healthchecks (web, database, worker), automatische herstart, gestructureerde JSON-logging met logrotatie, back-up en herstel, sitemap, robots.txt, Open Graph, *Product structured data* alleen voor bestelbare producten, beeldoptimalisatie (AVIF/WebP), lazy loading, cookieloze bezoekersstatistiek en een toegankelijkheidsscore van 100 (Lighthouse).

## Configuratie (.env)

Na de installatie staat alle configuratie in `/srv/orbit/.env` (rechten 600). Belangrijkste sleutels:

| Sleutel | Betekenis |
|---|---|
| `ORBIT_PORT`, `ORBIT_BIND` | Externe poort (8095) en bind-adres (`127.0.0.1` achter een proxy of tunnel) |
| `ORBIT_SITE_URL` | Publieke URL (voor e-mails, sitemap, betalingen). Gebruik `https://` in productie |
| `ORBIT_TRUST_PROXY` | `true` alleen achter Cloudflare Tunnel of een reverse proxy (dan wordt het bezoekers-IP uit de proxyheaders gelezen) |
| `ORBIT_PAYMENTS_PROVIDER` | `disabled` (standaard), `test`, `stripe` of `mollie` |
| `SMTP_*` | Uitgaande e-mail (optioneel) |
| `ORBIT_AI_PROVIDER`, `OLLAMA_URL`, `OLLAMA_MODEL` | AI-backend van de demo |

Toepassen na een wijziging:

```bash
cd /srv/orbit && sudo docker compose up -d
```

Eigen Compose-aanpassingen (extra netwerk voor Traefik, proxy-instellingen …) zet je in `docker-compose.override.yml`. Alle scripts nemen dat bestand automatisch mee, en updates overschrijven het nooit.

## Cloudflare Tunnel en reverse proxy

**Cloudflare Tunnel (aanbevolen, geen open poorten nodig):**

1. Installeer bij de installatievraag *Cloudflare Tunnel of reverse proxy?* met **ja**. Orbit luistert dan alleen op `127.0.0.1:8095`, en `ORBIT_TRUST_PROXY=true`.
2. Installeer `cloudflared` op de server en log in:

   ```bash
   cloudflared tunnel login
   cloudflared tunnel create orbit
   cloudflared tunnel route dns orbit orbit.jouwdomein.be
   ```

3. Gebruik het voorbeeld `scripts/cloudflared-config.example.yml` als `/etc/cloudflared/config.yml`:

   ```yaml
   tunnel: orbit
   credentials-file: /root/.cloudflared/<TUNNEL-ID>.json
   ingress:
     - hostname: orbit.jouwdomein.be
       service: http://127.0.0.1:8095
     - service: http_status:404
   ```

4. Start de tunnel als dienst: `sudo cloudflared service install && sudo systemctl enable --now cloudflared`
5. Zet in `/srv/orbit/.env` de waarde `ORBIT_SITE_URL=https://orbit.jouwdomein.be` en voer `sudo docker compose up -d` uit.

Draai je de tunnel al in een Docker-container? Laat die dan het Orbit-netwerk gebruiken (`docker network connect orbit_net <cloudflared-container>`) en verwijs naar `http://orbit-web:3000`.

**Nginx of Caddy:** zie `scripts/reverse-proxy.example.md`. Zet `ORBIT_BIND=127.0.0.1` en `ORBIT_TRUST_PROXY=true`, en geef `Host`, `X-Forwarded-For` en `X-Forwarded-Proto` door.

## Online betalingen activeren

Online betalingen worden **pas actief** wanneer alle drie de voorwaarden kloppen:
1. geldige API-sleutels in `.env`,
2. volledige bedrijfsgegevens (*Admin → Instellingen*),
3. een `https://`-URL.

Anders blijft de checkout bestellingen registreren zonder online betaling. *Admin → Instellingen → Betalingen* toont wat er nog ontbreekt.

**Stripe**
```
ORBIT_PAYMENTS_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_live_…
STRIPE_WEBHOOK_SECRET=whsec_…
```
Webhook-endpoint in het Stripe-dashboard: `https://jouw-domein/api/payments/stripe/webhook` met de events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` en `checkout.session.expired`.

**Mollie**
```
ORBIT_PAYMENTS_PROVIDER=mollie
MOLLIE_API_KEY=live_…
```
Orbit geeft de webhook-URL (`/api/payments/mollie/webhook`) automatisch mee bij elke betaling. De status wordt altijd opnieuw bij Mollie opgevraagd.

**Testmodus:** `ORBIT_PAYMENTS_PROVIDER=test` simuleert betalingen. Testbestellingen worden gemarkeerd, tellen niet mee in de omzet en hun facturen dragen de vermelding *TESTBESTELLING — GEEN GELDIGE FACTUUR*.

> De Stripe- en Mollie-koppelingen zijn geschreven volgens hun officiële API's, maar konden zonder echte accounts niet tegen de live diensten getest worden. Test ze eerst met testsleutels (`sk_test_…` / `test_…`).

## E-mail (SMTP)

Zonder SMTP komen alle e-mails in de **outbox** (status *LOGGED*). Dat zijn onder meer de welkomstmail, wachtwoordherstel, bestelbevestiging, statusupdates, wachtlijst, offertes, tickets en retouren. Er gaat dus niets verloren. Met SMTP verstuurt `orbit-worker` ze automatisch, met tot 5 nieuwe pogingen:

```
SMTP_HOST=smtp.jouwprovider.be
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=…
SMTP_PASSWORD=…
SMTP_FROM="Orbit <no-reply@jouwdomein.be>"
```

De teksten pas je aan in *Admin → E-mailtemplates*, in vier talen.

## Orbit Intelligence koppelen aan Ollama

```
ORBIT_AI_PROVIDER=ollama
OLLAMA_URL=http://host.docker.internal:11434   # Ollama op dezelfde server
OLLAMA_MODEL=llama3.1:8b
```

Ollama moet bereikbaar zijn vanuit Docker (`OLLAMA_HOST=0.0.0.0` op de host, of draai Ollama in een container op `orbit_net`). De systeemstatuspagina controleert de verbinding live. Een andere backend toevoegen kan via de interface `AiProvider` in `web/src/lib/ai/provider.ts`.

## Back-ups en herstel

```bash
sudo bash /srv/orbit/backup.sh          # database (pg_dump), uploads en .env, met SHA-256-controlesommen
sudo bash /srv/orbit/restore.sh         # toont beschikbare back-ups
sudo bash /srv/orbit/restore.sh orbit-20261129-031500
```

- Back-ups staan in `/srv/orbit/backups/` (rechten 700). Standaard worden de laatste 14 bewaard (`ORBIT_BACKUP_KEEP`).
- `restore.sh` controleert de controlesommen, maakt eerst een veiligheidsback-up en zet daarna database en uploads terug.
- **Dagelijkse back-up (aanbevolen):** zie `scripts/orbit-backup.cron`, of:

  ```bash
  echo '15 3 * * * root bash /srv/orbit/backup.sh >> /var/log/orbit-backup.log 2>&1' | sudo tee /etc/cron.d/orbit-backup
  ```

- Kopieer back-ups regelmatig naar een andere plaats (NAS, externe schijf, objectopslag). Een back-up op dezelfde schijf beschermt niet tegen schijfdefecten.

## Updates

```bash
unzip Orbit-1.x.zip -d ~/orbit-new
sudo bash ~/orbit-new/Orbit-1.x/update.sh
```

`update.sh` voert deze stappen uit:
1. een back-up maken,
2. de nieuwe bestanden kopiëren (`.env`, `backups/` en `docker-compose.override.yml` blijven ongemoeid),
3. nieuwe configuratiesleutels toevoegen,
4. de images herbouwen,
5. de **migraties** uitvoeren,
6. de **seed** uitvoeren (die voegt alleen ontbrekende gegevens toe en overschrijft nooit iets uit het Admin Center),
7. herstarten,
8. de healthcheck controleren.

Klanten, bestellingen, producten, afbeeldingen en instellingen blijven behouden in de volumes `orbit_db` en `orbit_uploads`. Mislukt er iets, dan herstel je met `restore.sh`.

In-place herbouwen (bijvoorbeeld na een wijziging aan de code): `sudo bash /srv/orbit/update.sh`.

## Tests

```bash
cd web && npm ci && npm test          # 25 unittests (prijzen, btw, kortingen, statusregels, TOTP, wachtwoorden, XSS, CSV)
# E2E tegen een draaiende installatie (vereist Playwright + Chromium)
BASE=http://localhost:8095 ADMIN_EMAIL=… ADMIN_PASSWORD=… node tests/e2e/orbit.e2e.cjs
```

Het volledige verslag van wat effectief getest is, staat in **[TESTRAPPORT.md](TESTRAPPORT.md)**.

## Beperkingen en wat nog configuratie vereist

- **Productafbeeldingen:** er waren geen Orbit-reclameafbeeldingen bijgevoegd. Alle renders en iconen zijn originele SVG-ontwerpen. Upload je eigen foto's of renders per product in het Admin Center; die vervangen de render automatisch.
- **Juridische teksten** zijn sjablonen. Bedrijfsgegevens zijn bewust leeg gelaten en worden overal gemarkeerd als *Nog in te vullen*. Laat de teksten juridisch nakijken.
- **Betalingen:** Stripe en Mollie zijn geïmplementeerd, maar niet tegen de live diensten getest (geen accounts beschikbaar). Standaard staan ze uit.
- **E-mail** wordt pas echt verzonden met een SMTP-server. De verzending zelf is getest met een lokale SMTP-testserver.
- **Btw:** de vooraf ingestelde tarieven (BE/NL 21 %, LU 17 %, FR 20 %, DE 19 %) en de OSS-regeling laat je best door je boekhouder bevestigen. B2B-verlegging (btw-verlegging bij een geldig btw-nummer) is nog niet geautomatiseerd.
- **Valuta:** de architectuur ondersteunt valuta per land, maar afgerekend wordt momenteel in EUR.
- **Orbit OS en Intelligence** zijn presentaties met demonstratiegegevens, geen werkend besturingssysteem.
- **Apparaatkoppeling:** de beveiligde API voor toekomstige Orbit-apparaten bestaat (`/api/devices/v1/heartbeat`), maar echte apparaten en firmware bestaan nog niet.
- **Rate limiting** werkt in het geheugen van één webcontainer. Voor meerdere webinstanties is een gedeelde store (bijvoorbeeld Redis) nodig.
- **Image-grootte:** de images zijn gebaseerd op de volledige `node:22-bookworm`-image (≈1,8 GB web en ≈2,7 GB tools). Dat is bewust gekozen, zodat de build geen apt-netwerktoegang nodig heeft.
- **Zoeken** gebruikt de database (geen aparte zoekmachine). Voldoende voor de catalogus, maar niet voor zeer grote kennisbanken.

## Vóór de commerciële lancering

Het dashboard toont deze checklist live:

- [ ] Bedrijfsgegevens invullen (naam, rechtsvorm, adres, ondernemingsnummer, btw-nummer, e-mail, IBAN)
- [ ] Alle juridische pagina's aanvullen, juridisch laten controleren en als *gecontroleerd* markeren
- [ ] Productspecificaties, prijzen, kostprijzen, afmetingen, gewicht en garantie technisch en commercieel valideren
- [ ] Productveiligheidsinformatie en conformiteitsverklaringen toevoegen
- [ ] HTTPS-domein instellen (Cloudflare Tunnel of reverse proxy)
- [ ] SMTP instellen en de e-mailtemplates nalezen
- [ ] Betalingen eerst met testsleutels, daarna met live sleutels activeren
- [ ] Tweestapsverificatie voor alle medewerkers
- [ ] Dagelijkse back-up via cron, plus een kopie naar een andere locatie
- [ ] Producten pas op *Pre-order* of *Op voorraad* zetten wanneer ze effectief leverbaar zijn

## Probleemoplossing

| Probleem | Oplossing |
|---|---|
| Website niet bereikbaar | `docker ps` (alle orbit-containers *healthy*?), `docker logs orbit-web --tail 100` |
| Poort bezet | `ORBIT_PORT` in `.env` wijzigen, daarna `docker compose up -d` |
| Login geblokkeerd | Na 5 foute pogingen wordt een account 15 minuten vergrendeld. Een beheerder kan dit deblokkeren in *Admin → Klanten*, of gebruik `scripts/reset-admin.sh` |
| E-mails komen niet aan | *Admin → Instellingen* toont de outbox-status; controleer de `SMTP_*`-waarden en `docker logs orbit-worker` |
| Build faalt achter een bedrijfsproxy | Zet de proxy-CA als BuildKit-secret `extra_ca` in `docker-compose.override.yml` (zie de commentaar in `web/Dockerfile`) |
| Alles opnieuw starten | `cd /srv/orbit && sudo docker compose restart` |
