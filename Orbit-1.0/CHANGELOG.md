# Changelog

Alle noemenswaardige wijzigingen aan Orbit. De versies volgen [Semantic Versioning](https://semver.org/lang/nl/).

## [1.0.0] — 2026-11-29

Eerste volledige versie.

### Toegevoegd
- Merkidentiteit: Orbit-logo met orbitale ring, palet (diepzwart, grafiet, zilver, elektrisch blauw), zelf gehost variabel lettertype Archivo, 14 originele productrenders en 20 originele appiconen.
- Publieke website met cinematografische homepage, productlijnpagina's, exclusieve Studio-pagina, Ecosysteem, Orbit OS (met interactieve webdemo), Orbit Intelligence (met demo-interface en Ollama-koppeling) en Nieuws.
- Productpagina's met galerij (zoom, video), configurator met live prijs, vergelijking, compatibele producten, FAQ, downloads, garantie, interesselijst en offerte.
- 12 productconcepten in 4 productlijnen, 9 toekomstige categorieën en 8 productstatussen; bestellen kan alleen bij Pre-order of Op voorraad.
- Webshop: catalogus, filters, zoeken, favorieten, vergelijken, winkelmandje, kortingscodes, landafhankelijke btw en verzending, voorraadreservering, checkout, PDF-facturen, retouren, offertes en wachtlijsten.
- Betalingsarchitectuur voor Stripe en Mollie (standaard uitgeschakeld) plus een testmodus.
- Orbit Account met 2FA, adressen, bestellingen, Mijn Orbit (apparaatregistratie en API-sleutels), tickets, notificaties, gegevensexport en verwijderingsaanvraag.
- Admin Center: dashboard, productbeheer (meerdere uploads, plakken, herschikken, video), bestellingen, financieel (btw-overzicht, marges, CSV), CMS (homepage, navigatie, footer, nieuws, FAQ, juridisch, e-mailtemplates, onderhoudsmodus), support, gebruikers en rollen, auditlog.
- Supportcentrum met kennisbank, downloads, garantiecontrole, tickets, contact en live systeemstatus.
- Vier talen (NL standaard, EN, FR, DE) via een centraal vertaalsysteem.
- Docker Compose-stack (web, db, worker, migrate), `install.sh`, `update.sh`, `backup.sh`, `restore.sh`, healthchecks, logrotatie.
- Unittests (Vitest) en een end-to-end-testsuite (Playwright).
