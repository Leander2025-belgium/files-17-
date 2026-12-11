# RailWorld Europe — permanente opleveringsregels (van de eigenaar, gelden voor elke update)

- Lever altijd **één** volledig ZIP-bestand: `RAILWORLD-EUROPE-<versie>-FULL.zip` (nu 9.0). Nooit meerdere ZIP's, nooit alleen patches of gewijzigde bestanden.
- Het ZIP bevat de volledige, zelfstandig speelbare game: routes, stations, treinen, interieurs, texturen, geluiden, geografische gegevens, wereldpakketten. Geen bestanden uit eerdere versies nodig.
- macOS-installatie en -start staan in `treinsimulator/INSTALL-macOS.md` (meegeleverd).
- Bouwen en verifiëren: `cd treinsimulator && python3 tools/package_full.py <uitvoer.zip> --version <versie>` (SHA-256-manifest, CRC- en SHA-controle na teruglezen, routes en treinmodellen compleet). Test daarna het uitgepakte spel (server starten, routes laden).
- Behoud alle bestaande werkende functionaliteit. Push alle wijzigingen naar dezelfde werkbranch.
- Maak na elke belangrijke ontwikkelfase een nieuwe volledige ZIP beschikbaar.
- Bestandsgrootte is geen beperking; verlaag nooit kwaliteit of verwijder geen gamebestanden om onder een limiet te blijven.
- Levering: altijd een werkende downloadlink naar het volledige ZIP. Directe bestandslevering in de chat is beperkt tot 500 MiB; GitHub Releases maken is vanuit Claude-sessies niet toegestaan. Gebruik daarom de handmatige workflow `.github/workflows/railworld-full-zip.yml` (Actions → "RailWorld full ZIP" → Run workflow), die de ZIP bouwt en als Release publiceert.
