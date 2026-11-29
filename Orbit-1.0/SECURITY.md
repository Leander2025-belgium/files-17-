# Beveiliging — Orbit 1.0

## Een kwetsbaarheid melden

Meld beveiligingsproblemen vertrouwelijk aan het e-mailadres dat in *Admin → Instellingen → Bedrijfsgegevens* staat (nog in te vullen door de eigenaar), niet via publieke kanalen. Vermeld de stappen om het probleem te reproduceren en de mogelijke impact.

## Geïmplementeerde maatregelen

| Onderwerp | Implementatie |
|---|---|
| Wachtwoorden | scrypt (N=16384, r=8, p=1, 64-byte sleutel, unieke salt), vergelijking in constante tijd, minstens 10 tekens (beheerders bij installatie: 12) |
| Sessies | Willekeurig token van 256 bit; in de database alleen de SHA-256-hash. Cookie `HttpOnly`, `SameSite=Lax`, `Secure` bij HTTPS. 30 dagen geldig; wachtwoordwijziging en rolwijziging trekken alle sessies in |
| Tweestapsverificatie | TOTP (RFC 6238, getest met RFC 4226-vectoren), 8 eenmalige herstelcodes (gehasht opgeslagen), aparte *pending-2FA*-sessie die nergens toegang geeft |
| Inlogbeveiliging | Account 15 minuten vergrendeld na 5 foute pogingen; rate limiting per IP en per e-mailadres; gelijke foutmeldingen en responstijden, zodat niet te achterhalen is of een account bestaat |
| Autorisatie (RBAC) | Rollen Klant, Support, Redacteur, Manager en Beheerder; elk admin-endpoint en elke adminpagina controleert server-side een expliciet recht. Prijzen wijzigen vereist een apart recht. De laatste beheerder kan niet gedegradeerd worden |
| IDOR | Klantgegevens (bestellingen, facturen, adressen, apparaten, tickets, retouren) worden altijd opgevraagd met de eigenaar in de query |
| CSRF | Elke state-wijzigende API-aanvraag vereist een `Origin`/`Referer` die overeenkomt met de host, in combinatie met `SameSite=Lax`-cookies |
| SQL-injectie | Prisma ORM met geparametriseerde queries; de enkele raw queries gebruiken getagde, geparametriseerde templates |
| XSS | React escapet alle uitvoer; CMS-Markdown wordt eerst volledig ge-escaped en ondersteunt alleen veilige links (`https`, relatief, `mailto`); strikte Content-Security-Policy; JSON-LD wordt ge-escaped |
| Invoervalidatie | Elke API valideert server-side met zod-schema's en lengtelimieten. Alle beheervelden staan op een allowlist (geen mass assignment). Prijzen worden altijd server-side herberekend |
| Bestandsuploads | Alleen voor rechten `products.manage`. Het type wordt bepaald op basis van magic bytes (niet van de bestandsnaam). Afbeeldingen worden opnieuw gecodeerd met sharp (verwijdert EXIF/GPS en neutraliseert polyglot-bestanden). SVG en HTML worden geweigerd. Er gelden limieten voor grootte en pixels, opslagnamen zijn willekeurig, en de padtraversal-controle zit in de opslaglaag |
| Rate limiting | Op login, registratie, 2FA, wachtwoordherstel, formulieren, checkout, AI-demo, zoeken en apparaat-API. Zonder vertrouwde proxy wordt alleen het echte TCP-adres gebruikt: vervalste `X-Forwarded-For`-headers worden verwijderd door `orbit-server.cjs` |
| Beveiligingsheaders | CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`; geen `X-Powered-By` |
| Betalingen | Orbit verwerkt of bewaart nooit kaartgegevens (Stripe Checkout en de Mollie-betaalpagina). Stripe-webhooks worden met HMAC en een tijdstolerantie geverifieerd, Mollie-statussen altijd opnieuw bij de API opgevraagd, en bedragen gecontroleerd tegen de bestelling |
| Secrets | Er zijn geen hardgecodeerde wachtwoorden of sleutels. `install.sh` genereert willekeurige secrets in `.env` (rechten 600); betaalsleutels staan alleen in `.env` en nooit in de database |
| Auditlog | Logins (ook mislukte), vergrendelingen, 2FA-wijzigingen, exports, beheerwijzigingen en anonimiseringen worden gelogd met een gepseudonimiseerd IP-adres (HMAC) |
| Privacy (AVG/GDPR) | Gegevensexport (JSON), verwijderingsaanvraag en anonimisering door de beheerder (facturen worden wettelijk bewaard maar losgekoppeld), cookieloze bezoekersstatistiek, uitsluitend functionele cookies |
| CSV-export | Bescherming tegen formule-injectie (`=`, `+`, `-`, `@`) |
| Containers | De app draait als niet-root-gebruiker (uid 1001), met een eigen netwerk, een database die niet extern gepubliceerd wordt, en healthchecks |
| Apparaat-API | Per apparaat een API-sleutel (`orb_…`, alleen gehasht opgeslagen, intrekbaar), met rate limiting |

## Aanbevelingen voor beheer

1. Activeer tweestapsverificatie voor elk account met beheerrechten.
2. Draai Orbit achter HTTPS (Cloudflare Tunnel of reverse proxy) en zet `ORBIT_BIND=127.0.0.1`.
3. Zet `ORBIT_TRUST_PROXY=true` **alleen** als er effectief een vertrouwde proxy vóór Orbit staat.
4. Houd de server en Docker up-to-date en installeer Orbit-updates met `update.sh`.
5. Bewaar back-ups ook buiten de server. Back-ups bevatten persoonsgegevens en `.env`: versleutel ze bij externe opslag.
6. Controleer de auditlog regelmatig (*Admin → Auditlog*).
7. Beperk SSH-toegang en gebruik een firewall (bijvoorbeeld `ufw`): alleen 22, plus 8095 als je geen tunnel of proxy gebruikt.

## Afhankelijkheden

Bij de oplevering gaf `npm audit --omit=dev` **0 bekende kwetsbaarheden**. Daarvoor zijn sharp 0.35.6, nodemailer 10.6.1 en zod 4.6.7 gebruikt, met npm-overrides voor postcss 8.5.34, effect 3.22.5 en deepmerge-ts 8.0.2. Controleer dit periodiek opnieuw met `cd web && npm audit`.
