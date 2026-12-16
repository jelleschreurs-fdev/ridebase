# Beveiligingsregels: Ridebase

Laatst bijgewerkt: 2026-12-16 · Aanleiding: geheimen waterdicht afschermen

Ridebase is een laag bovenop de server van mywhoosh-sync. Regels die de basisserver betreffen (bind, host-check, CSRF-header, maximale grootte), staan in `mywhoosh-sync/docs/security/security-rules.md`. Hier staan alleen de regels van de Ridebase-laag. Stand tegenover SOC 2: [soc2.md](soc2.md).

| # | Regel | Waarom | Hoe testen |
|---|---|---|---|
| S1 | Geheimen (Garmin, MyWhoosh) staan alleen in `.env` of in de gegevensmap, nooit in de repo, in logs of in testdata | De repo is publiek | Drie lagen: `.gitignore` (ook `*.p8`, `*.pem`, `.env.*`), pre-commit-hook `.githooks/pre-commit` die gevoelige bestanden en ingevulde geheimen blokkeert, en gitleaks op GitHub bij elke push (`.github/workflows/secrets.yml`). Geschiedenis gescand op 2026-12-16: schoon |
| S2 | De CSP van Ridebase is strenger dan die van de basisserver: `script-src 'self'`, lettertypes alleen lokaal | Geen inline scripts, dus geen XSS via ingevoegde markup | `/api/security` meldt `csp: true`; test in `tests/test_ridebase.py` |
| S3 | De browser doet geen externe verzoeken: lettertypes (`@fontsource`) en 3D-modellen worden lokaal geserveerd | Geen lekken naar derden, ook geen IP-adres | Netwerktabblad bij een Playwright-run: alleen `127.0.0.1` |
| S4 | Elke tekst uit Garmin of van de gebruiker die in SVG of HTML terechtkomt (`v-html` in `BikeStage.vue`), gaat eerst door `esc()` | `bikeArt.js` bouwt markup als string | Unittest met `<script>` en `"` in een fietsnaam (open, zie de dreigingskaart T4) |
| S5 | Wijzigende API-routes (`/api/gear*`) lopen via `EXTRA_POST` van de basisserver en erven zo de host-check en de `X-M2G`-header | Eén plek voor CSRF-bescherming | Test zonder header geeft 403 |
| S6 | Invoer van `/api/gear` wordt opgeschoond in `gear._clean_*`: bekende velden, types en lengtes; de rest wordt weggegooid | Geen willekeurige JSON op schijf | `tests/test_ridebase.py` |
| S7 | Gezondheidscaches (verloop, rondes) worden versleuteld opgeslagen (Fernet), met de sleutel in de sleutelbos van het besturingssysteem | Hartslag en vermogen zijn gezondheidsgegevens | `secure.status()`; test op manipulatie |
| S8 | Foutmeldingen naar de browser bevatten geen paden, stacktraces of tokens | Geen interne details lekken | Review bij elke nieuwe route |
| S9 | Afhankelijkheden vastgepind (`package-lock.json`, `pyproject.toml`); `npm run audit` vóór elke release | Toeleveringsketen | `npm run audit` geeft 0 |
| S10 | `pip-audit` vóór elke release | Python-keten wordt nu niet gescand | **open** (soc2.md, CC6.8) |
| S11 | 3D-modellen (`*.glb`) worden niet gecommit | Licentie onbekend | `.gitignore` |
| S12 | HTTPS | n.v.t. zolang de server alleen op `127.0.0.1` luistert; verplicht zodra Ridebase online gaat | |
