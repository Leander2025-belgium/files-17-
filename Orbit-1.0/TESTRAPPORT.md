# Testrapport — Orbit 1.0

Datum: 29 november 2026. Alle onderstaande tests zijn **effectief uitgevoerd**. Wat niet getest kon worden, staat in [Niet getest](#niet-getest).

## Testomgeving

| | |
|---|---|
| Besturingssysteem | Ubuntu 24.04.5 LTS (x86-64), 4 vCPU, 16 GB RAM |
| Docker | Engine 29.9.3, Compose 5.7.1 |
| Browser (E2E) | Chromium (Playwright), headless |
| Installatie | `/srv/orbit`, poort 8095, zonder proxy (`ORBIT_TRUST_PROXY=false`) |

> In de testomgeving liep het bouwen via een uitgaande HTTPS-proxy. Daarvoor gebruikte ik een lokaal `docker-compose.override.yml`, dat niet in het ZIP-bestand zit. Op een gewone server met internettoegang is dat niet nodig.

## 1. Installatie vanuit een schone omgeving

Ik verwijderde alle Orbit-containers, volumes, images, de Docker-buildcache en `/srv/orbit`. Daarna:

```
unzip Orbit-1.0.zip -d ~/orbit-install && cd ~/orbit-install/Orbit-1.0 && sudo bash install.sh
```

| Controle | Resultaat |
|---|---|
| Alle 12 installatiestappen | ✅ Geslaagd in 2 min 50 s (met lege buildcache) |
| Veilig gegenereerd beheerderswachtwoord, eenmalig getoond | ✅ |
| Containers `orbit-web`, `orbit-db`, `orbit-worker`: *healthy* | ✅ |
| Eigen netwerk `orbit_net`, volumes `orbit_db` en `orbit_uploads` | ✅ |
| Weigert te installeren bij een bestaande `.env` of containers/volumes met dezelfde naam | ✅ (werd getriggerd bij een eerdere, onderbroken poging) |
| `.env` met willekeurige secrets, rechten 600 | ✅ |

## 2. Unittests (Vitest) — 25/25 geslaagd

Prijzen en configurator (standaardopties, ongeldige of onbeschikbare opties genegeerd, meerdere accessoires), btw per land (nettobedrag constant, geen afrondingsverschil, netto + btw = totaal over 18 combinaties), verzending en drempels, kortingen (percentage, vast bedrag, minimum, nooit onder nul), regels voor productstatussen, scrypt-hashing, TOTP (officiële RFC 4226-testvectoren, ±1 tijdstap), herstelcodes, XSS-veilige Markdown (`<script>`, `<img onerror>`, `javascript:`-links), placeholders voor bedrijfsgegevens en bescherming tegen CSV-formule-injectie.

## 3. End-to-endtests (Playwright) — 53/53 + 3/3 geslaagd

Uitgevoerd tegen de schone installatie uit punt 1 (en opnieuw na de laatste codewijziging).

| Domein | Tests |
|---|---|
| Navigatie | 49–52 unieke links (header, footer, inhoud, extra routes) geven allemaal een status onder 400 |
| Homepage | Alle productlijnen, slogans, standaardtaal `nl`, mega-dropdown met productbeelden, zoekoverlay |
| Meertaligheid | NL, EN, FR, DE: vertaalde teksten en `<html lang>`; landwissel naar DE toont 19 % btw |
| Productstatus | Standaard *In ontwikkeling*, geen bestelknop, geen structured data; server weigert het toevoegen aan het winkelmandje (409) |
| Interesse en offertes | Wachtlijstformulier; Enterprise-configurator (richtprijs past zich aan, offertenummer `QUO-…`) |
| Demo's | Orbit OS-webdemo (alle 10 onderdelen, label *Demonstratiegegevens*, AI-chat); Orbit Intelligence-demo |
| Juridisch en support | Markering *Nog in te vullen* en sjabloonmelding; systeemstatus toont alleen echte diensten; downloads standaard leeg; contactformulier; gastticket |
| SEO | Sitemap met producten, robots.txt, Open Graph |
| Accounts | Registratie, dubbele registratie geweigerd, uitloggen en inloggen, foute login zonder te verraden of het account bestaat, profiel, adres, notificaties, wachtwoordherstel, gegevensexport zonder wachtwoordhash |
| 2FA | Instellen (QR), activeren met TOTP, login vereist code, *pending*-sessie geeft geen toegang, foute code geweigerd, herstelcode werkt |
| Productbeheer | Product aanmaken, opties en prijzen, kostprijs; statuswijziging naar *Op voorraad* verwittigt de wachtlijst automatisch (1 e-mail) |
| Uploads | Meerdere afbeeldingen, herencodering naar WebP, alternatieve tekst, herschikken, verwijderen, afbeelding zichtbaar op de productpagina |
| Configurator en winkelmandje | Live prijs na optiekeuze, toevoegen aan winkelmandje, badge; kortingscode (−10 %), totaal **€ 326,70** correct; ongeldige code geweigerd |
| Checkout (betalingen uit) | Bestelling `ORB-…` geregistreerd als *Wacht op betaling*; voorraad 5 → 4 |
| Checkout (testmodus) | Gast bestelt, gesimuleerde betaling *Betaald*, gemarkeerd als test in de admin, gast kan de eigen factuur downloaden |
| PDF-facturen | Geldige PDF; bedragen gecontroleerd (€ 300 + 21 % = € 363, korting → € 326,70); concept- en testvermelding |
| Bestelbeheer | Betaald → verzonden met track-and-trace, factuurnummer `INV-…`, te hoge terugbetaling geweigerd, terugbetaling geregistreerd, klant ziet tracking en notificatie |
| Retouren, serienummers, apparaten | Retouraanvraag zichtbaar in de admin; serienummer aanmaken, garantiecontrole, apparaat registreren (dubbel geweigerd), *Mijn Orbit*; apparaat-API-sleutel en heartbeat (ongeldige sleutel → 401) |
| Admin | Dashboard, financieel, CSV-export, banner live aangepast, `javascript:`-link geweigerd, onderhoudsmodus (bezoekers zien de onderhoudspagina, medewerkers de site), gedeeltelijke update zet geen standaardwaarden terug, 28 adminpagina's renderen, alle tabbladen van de producteditor werken in de browser |
| Beveiliging | RBAC (klant → geen admin, API 403/401), CSRF (vreemde of ontbrekende `Origin` → 403), beveiligingsheaders, sessiecookie `HttpOnly` + `SameSite=Lax`, IDOR (een ander account kan bestelling of factuur niet openen → 404), XSS in de naam ge-escaped, SVG/HTML-upload geweigerd, padtraversal → 404, lockout na 5 pogingen, rate limiting, **vervalste `X-Forwarded-For` omzeilt de rate limit niet** |
| Privacy | Verwijderingsaanvraag → anonimisering door de beheerder → inloggen niet meer mogelijk |
| Responsive | 9 pagina's op telefoon (390 px), tablet (820 px) en desktop (1440 px): geen horizontale overflow |
| Kwaliteit | Geen JavaScript-fouten in de browser op de bezochte pagina's |

## 4. Beheer en bedrijfscontinuïteit

| Test | Resultaat |
|---|---|
| **Back-up** (`backup.sh`): database (pg_dump), uploads, `.env`, SHA-256-controlesommen | ✅ |
| **Herstel** (`restore.sh`): wijziging na de back-up verdwijnt, verwijderde afbeelding komt terug, controlesommen gecontroleerd, healthcheck OK | ✅ |
| **Herstart** (`docker compose restart` en `down` + `up` zonder volumes te wissen): alle gebruikers en bestellingen behouden | ✅ |
| **Crash**: proces in `orbit-web` gekild → automatisch herstart (`restart: unless-stopped`) en weer *healthy* | ✅ |
| **Update** (`update.sh` vanuit een opnieuw uitgepakte ZIP, en vijf keer in-place): back-up vooraf, migraties, seed voegt niets dubbel toe, klanten, bestellingen, producten en afbeeldingen behouden | ✅ |
| **E-mail**: zonder SMTP in de outbox (*LOGGED*); met een lokale SMTP-testserver (Mailpit) werd de welkomstmail echt afgeleverd (*SENT*) | ✅ |

## 5. Kwaliteitsmetingen

**Lighthouse 12.8.2** (mobiele emulatie met vertraging, productie-installatie):

| Pagina | Performance | Toegankelijkheid | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Homepage | 84 | 100 | 100 | 100 | 3,4 s | 0 |
| Studio (product) | 87 | 100 | 100 | 100 | 3,0 s | 0,01 |
| Store | 88 | 100 | 100 | 100 | 2,0 s | 0,006 |
| Home Pro (product) | 89 | 100 | 100 | 100 | 2,7 s | 0,005 |

**Afhankelijkheden:** `npm audit --omit=dev` gaf **0 kwetsbaarheden**. **TypeScript** (`tsc --noEmit`, strict) heeft geen fouten. **Productiebuild** (`next build`) slaagt.

## 6. Gevonden en opgeloste fouten tijdens de QA

| Fout | Oplossing |
|---|---|
| Afronding: €1.099 werd getoond als €1.098,99 | De prijsberekening rekent nu vanuit brutoprijzen; nieuwe unittest |
| Rate limiting zonder proxy: alle bezoekers deelden één IP ("local"), en `X-Forwarded-For` kon vervalst worden | Nieuwe `orbit-server.cjs` stempelt het echte TCP-adres en verwijdert onbetrouwbare forward-headers; nieuwe E2E-test |
| AI- en OS-demo crashten in recente Chromium-versies (`scrollIntoView` geeft daar een Promise terug, die React als opruimfunctie zag) | Alle effects omgezet naar block bodies |
| Horizontale overflow op telefoon en tablet (3D-ring, ecosysteemknopen) | `overflow-x: clip` op `main` (sticky blijft werken), kleinere ecosysteemstraal |
| Contrast van knoppen (3,7:1) en links die alleen aan hun kleur herkenbaar waren | Donkerder knopblauw (≈5,4:1), onderstreepte links → toegankelijkheid 100 |
| Layout shift in de Store (CLS 0,33) | Filters krijgen hun waarden van de server (geen client-side bailout) |
| Kopvolgorde (h1 → h3) | h2's toegevoegd |
| Ongeldige kortingscode zonder bestaand winkelmandje gaf 200 | Code wordt altijd eerst gevalideerd |
| `backup.sh` voerde `.env` uit als shellscript (faalde op `<` in `SMTP_FROM`) | Sleutels worden veilig uitgelezen zonder het bestand uit te voeren |
| Kwetsbare afhankelijkheden (sharp/libvips, nodemailer, zod, postcss, effect) | Geüpgraded of via overrides gepatcht; aangepast aan de gedragswijzigingen van zod 4 (`partialRecord`; gedeeltelijke updates zetten geen standaardwaarden terug), met nieuwe regressietest |
| Docker-build afhankelijk van apt-netwerktoegang | Volledige `node:22-bookworm`-basis (OpenSSL aanwezig), `init: true` in plaats van tini |

## Niet getest

- **Stripe en Mollie live**: geen accounts of sleutels beschikbaar. De code volgt de officiële API's (Checkout Session, ondertekende webhook; Payments API met statuscontrole). Test met testsleutels vóór de lancering.
- **Cloudflare Tunnel en reverse proxy in de praktijk**: niet beschikbaar in de testomgeving. De headerverwerking voor `ORBIT_TRUST_PROXY=true` is in de code aanwezig, maar niet end-to-end getest.
- **Echte SMTP-provider**: alleen getest met Mailpit (lokaal).
- **Ollama-koppeling** met een echt model (de demomodus is getest; de Ollama-provider en de statuscheck niet tegen een draaiende Ollama).
- **Andere browsers** (Safari, Firefox) en echte mobiele toestellen; getest met Chromium-emulatie.
- **Handmatige test met schermlezer**; automatische toegankelijkheidsaudit = 100.
- **ARM-servers** (bijvoorbeeld Raspberry Pi of Ampere); getest op x86-64.
- **Belastingstests** (veel gelijktijdige gebruikers).
