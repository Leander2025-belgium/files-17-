# Wheaterflow

Live weer, radar, waarschuwingen, community, persoonlijke klimaatdata en een professionele weerkaart.

## Hosting

- **Frontend + kleine API's:** Cloudflare Pages. De statische site staat in de root; de API-routes staan in `functions/api/` (Pages Functions):
  - `/api/alerts` — waarschuwingen (KV namespace `ALERTS`)
  - `/api/admin-login` — admin-login met sessiecookie (KV namespace `WHEATERFLOW_ADMIN_SECURITY`)
  - `/api/metar` — METAR-proxy (aviationweather.gov)
  - `/api/xweather-config`, `/api/xweather-conditions` — Xweather
- **Eigen server:** `backend/` draait op `https://api.wheaterflow.be` (accounts, community, push, bliksem, KMI/KNMI, weer-engine). De TV-koppeling via WebSocket draait met `server/tv-pairing-server.js`.

Headers en de `/tv`-route staan in `_headers` en `_redirects`.

## Cloudflare Pages instellen

Build command: `npm run build` — output directory: `dist`.

`npm run build` draait eerst de tests en maakt daarna `dist/` aan (`scripts/build.mjs`): een kopie van de website waarin alle JS en CSS met esbuild is omgezet naar ES2017/Chrome 61 en verkleind. Zo werkt de app ook op oudere tv-browsers (o.a. TCL) die `?.` en `??` niet kennen. De map `functions/` blijft in de root; Cloudflare vindt die daar zelf. Werk altijd in de bronbestanden, nooit in `dist/`.

Bindings (Settings → Functions):

```text
KV namespace  ALERTS
KV namespace  WHEATERFLOW_ADMIN_SECURITY
```

Variables & secrets (Settings → Environment variables):

```text
ADMIN_PASSWORD_HASH=      # pbkdf2$<iteraties>$<salt-base64>$<hash-base64>
ADMIN_SESSION_SECRET=
ADMIN_TOKEN=              # optioneel, Bearer-token als alternatief voor de login
XWEATHER_CLIENT_ID=           # server-side (observaties, bliksem)
XWEATHER_CLIENT_SECRET=
XWEATHER_MAPS_CLIENT_ID=      # publiek, voor de MapsGL-kaart in de browser
XWEATHER_MAPS_CLIENT_SECRET=
```

Secrets horen nooit in frontendcode of GitHub. Als Xweather niet geconfigureerd is of een laag niet in je abonnement zit, blijft de gewone radar werken.

### Xweather-sleutels beveiligen

MapsGL draait in de browser, dus de kaartsleutel is altijd zichtbaar in het netwerkverkeer. Daarom werk je met twee Xweather-applicaties (xweather.com → Account → Apps):

1. **Kaart (publiek):** namespace `wheaterflow.be,*.wheaterflow.be` (en eventueel `localhost`). Zet deze in `XWEATHER_MAPS_CLIENT_ID` / `XWEATHER_MAPS_CLIENT_SECRET`. Vreemde sites kunnen deze sleutel dan niet gebruiken.
2. **Server (geheim):** voor `backend/` en `/api/xweather-conditions`. Zet deze in `XWEATHER_CLIENT_ID` / `XWEATHER_CLIENT_SECRET`, zowel in Cloudflare als op de eigen server.

`/api/xweather-config` geeft de kaartsleutel alleen nog aan de eigen site (Origin/Referer-controle). Zolang de `XWEATHER_MAPS_*`-waarden ontbreken, valt het terug op de serversleutel.

## Build

```bash
npm run build
```

## Native iOS companion

De geïsoleerde SwiftUI/WidgetKit/ActivityKit companion staat in `ios/`. Open op macOS `ios/Wheaterflow.xcodeproj` en volg `ios/README.md` voor signing, App Group, widget-, Live Activity- en API-deploymentstappen.


## Wheaterflow Shop

De webshop staat in `shop/` en is direct bereikbaar via `https://wheaterflow.be/shop/` zodra de repository is gedeployed.
De shop bevat momenteel de complete storefront, productopties, lokaal winkelmandje en checkout-UI. Productfoto’s, live orderverwerking en een betaalprovider zijn bewust nog niet gekoppeld.

Belangrijk voor live verkoop: sluit eerst een server-side orderflow en betaalprovider aan en vervang de voorlopige juridische teksten in `shop/privacy.html` en `shop/voorwaarden.html` door definitieve bedrijfsinformatie.
