# Licenties

## Orbit 1.0

De broncode, teksten, productrenders, het Orbit-logo en de appiconen in dit pakket zijn voor Orbit gemaakt en eigendom van de eigenaar van het merk Orbit. Alle rechten voorbehouden, tenzij de eigenaar anders bepaalt (`"license": "UNLICENSED"` in `web/package.json`).

Het logo, de 14 productrenders (`web/public/products/renders`) en de 20 appiconen (`web/public/icons/apps`) zijn originele ontwerpen, programmatisch gegenereerd met `web/scripts/generate-assets.mjs`. Ze zijn niet overgenomen van andere merken.

> **Merkrechten:** controleer vóór de commerciële lancering of de naam *Orbit* en het logo in je markten als merk beschikbaar zijn of geregistreerd kunnen worden. Dat is niet onderzocht.

## Lettertype

| Naam | Licentie | Bron |
|---|---|---|
| Archivo (variabel, wdth 62–125, wght 100–900) | SIL Open Font License 1.1 | Omnibus-Type, via Google Fonts; zelf gehost in `web/public/fonts` |

## Software van derden (runtime)

| Pakket | Versie | Licentie |
|---|---|---|
| Next.js | 15.5.29 | MIT |
| React / React DOM | 19.2.4 | MIT |
| Prisma ORM (@prisma/client, prisma) | 6.19.3 | Apache-2.0 |
| Framer Motion | 12.43 | MIT |
| Zod | 4.6.7 | MIT |
| PDFKit | 0.17.2 | MIT (bevat de standaard Adobe AFM-metrieken voor Helvetica) |
| node-qrcode | 1.5.4 | MIT |
| Nodemailer | 10.6.1 | MIT-0 |
| sharp | 0.35.6 | Apache-2.0 (gebruikt libvips: LGPL-3.0-or-later, dynamisch gelinkt via prebuilt binaries) |
| server-only | 0.0.1 | MIT |

## Ontwikkelhulpmiddelen

| Pakket | Licentie |
|---|---|
| TypeScript | Apache-2.0 |
| Tailwind CSS 3.4, PostCSS, Autoprefixer | MIT |
| Vitest | MIT |
| Playwright (E2E-tests, optioneel) | Apache-2.0 |

## Container-images

| Image | Licentie |
|---|---|
| `node:22-bookworm` (Node.js + Debian 12) | Node.js: MIT; Debian-pakketten: hun respectieve vrije licenties |
| `postgres:16-alpine` | PostgreSQL License (vergelijkbaar met MIT/BSD) |

De volledige licentieteksten van npm-pakketten staan in hun map onder `web/node_modules/<pakket>/` na `npm ci`.
