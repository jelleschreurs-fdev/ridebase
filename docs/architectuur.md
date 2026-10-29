# Architectuur

Technisch overzicht van Ridebase. Waarom iets zo gebouwd is, staat in [adr/](adr/README.md). Wat de gebruiker ziet en welke regels gelden, staat in [functioneel.md](functioneel.md).

## Context

```mermaid
flowchart LR
  B[Browser] --> A
  subgraph proc[één proces op 127.0.0.1:8787]
    A[Ridebase<br/>routes + Vue-app] -- hooks --> S[mywhoosh-sync<br/>server, plan, Garmin]
  end
  S -- lezen: Personal API --> G[(Garmin Connect)]
  S -- uploaden: login --> G
  S --> D[(~/.mywhoosh-sync<br/>ledger, archief, gear.json)]
  A --> D
```

Ridebase start de server van de sync (`ridebase` roept `m2g.cli.main` op) nadat `app.register()` de eigen routes en de frontend heeft ingehangen. Zie [ADR 0001](adr/0001-bovenop-mywhoosh-sync.md).

## Backend (`ridebase/`)

| Module | Taak |
|---|---|
| `cli.py` | `ridebase gear-import`; alle andere opdrachten gaan door naar de sync |
| `app.py` | Routes `/api/gear*`, de Vue-app serveren met terugval op `index.html` voor navigatie, cache van 10 minuten op de samenvatting |
| `gear.py` | Fietsen en onderdelen bewaren, ritten verzamelen, fiets per rit, slijtage en vervangdatum, Garmin-fietsen en weer met cache |

`gear.py` is opgedeeld in: opslag (`load`, `save`, `import_bikes`, `replace`, `assign_ride`), Garmin lezen (`garmin_bikes`, `_gear_links`, `_weather`), ritten (`rides`, `assign`) en rekenen (`compute`, `_counts_for`). `compute` is puur en de kern van de tests.

### API

| Route | |
|---|---|
| `GET /api/gear` | fietsen, onderdeeltypes, cijfers per onderdeel en per fiets, fiets en weer per rit (laatste 62 dagen), fietsen in Garmin |
| `POST /api/gear` | alle fietsen bewaren (`{ bikes }`) |
| `POST /api/gear/assign` | fiets kiezen voor een rit (`{ rides: [sleutels], bike }`, `bike: null` = automatisch) |
| `POST /api/gear/replace` | onderdeel vervangen: het oude krijgt een einddatum, een nieuw begint vandaag (`new_id` in het antwoord) |

Alle andere `/api/*`-routes komen van de sync.

## Frontend (`web/`)

```
src/
  main.js          router: / training lichaam materiaal sync
  App.vue          bovenbalk, schermen, dialogen, meldingen
  store.js         gedeelde toestand en API-aanroepen
  lib/             pure functies, getest (ADR 0006)
    format.js      opmaak, lijntypes, weken
    gear.js        fiets per rit, slijtage, volgorde
    ride.js        ritkaart: groot getal, kerncijfers, status, zones, verloop
    sync.js        diff, weekgroepen, uitleg, meldingen
    today.js       samenvattingen en aandachtspunten
    training.js    totalen en ritregels
    tips.js        tips per onderdeel
    bikeArt.js     getekende fiets en schoen (SVG)
    zoom.js        vergroting, 3D-draaiing en verschuiving bij inzoomen
  components/      tonen alleen; BikeStage doet hotspots en inzoomen; BottomNav is de gsm-navigatie
  styles/          base.css (oorspronkelijk), app.css (schermen), mobile.css (alles voor gsm)
  views/           één bestand per scherm
tests/             Vitest, met een vaste set fietsen in fixtures/
```

## Kwaliteit

| | Lokaal | CI (`.github/workflows/ci.yml`) |
|---|---|---|
| Python-tests | `pytest` | Windows en Linux, Python 3.12 en 3.13, met de sync-repo mee uitgecheckt |
| Python-lint | `ruff check .` | idem |
| Frontend-lint | `npm run lint` (ESLint + Vue) | ja |
| Frontend-tests | `npm test` (Vitest) | ja |
| Kwetsbaarheden | `npm audit` | faalt vanaf "high" |
| Gebouwde app | `npm run build` | faalt als `ridebase/static/app` afwijkt van de broncode |
| Handmatig | `PYTHONPATH=. python tests/demo_server.py` | nee |

## Gegevens

Alles staat in de datamap van de sync (`M2G_HOME`, standaard `~/.mywhoosh-sync`):

| Bestand | Inhoud |
|---|---|
| `gear.json` | fietsen, onderdelen, uitzicht, zelf gekozen fiets per rit, eventueel `wet_factors` |
| `gear_links.json` | Garmin-activiteit naar fiets (cache) |
| `weather_cache.json` | weer per Garmin-activiteit (cache, één keer opgehaald) |
