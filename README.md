# Ridebase

Training, lichaam en materiaal op één plek, op je eigen computer.

Ridebase bouwt verder op mywhoosh-sync. De sync blijft doen wat hij doet: MyWhoosh-ritten naast Garmin Connect zetten, zonder dubbels. Ridebase voegt een interface toe met:

- **Vandaag**: belasting, herstel, materiaal en sync in één blik, plus wat aandacht vraagt.
- **Training**: de ritkaart met vermogen, cadans, hartslagzones en weer, je belasting, en alle activiteiten van de periode met de fiets waarop je reed.
- **Lichaam**: HRV, rusthartslag, slaap en Body Battery uit de Garmin Personal API, naast je belasting.
- **Materiaal**: één fiets tegelijk, getekend op basis van zijn instellingen, nooit een foto of logo. Beweeg over een onderdeel voor de status, klik om in te zoomen op km, slijtage, historiek en tips (ketting meten, bandenspanning, welke band je best koopt op basis van wat je had).
- **Sync**: het scherm van mywhoosh-sync, met hetzelfde gedrag.

Slijtage komt uit je ritten. Elke rit hoort bij één fiets: zelf gekozen in de ritkaart, anders de fiets die Garmin aan de activiteit hangt, anders je binnen- of buitenfiets. Km binnen tellen voor de ketting en de cassette van de trainer, niet voor de banden. Natte buitenritten tellen zwaarder voor ketting, cassette en remblokken.

## Installeren

Python 3.12 of nieuwer. mywhoosh-sync staat niet op PyPI; installeer het mee:

```
pipx install ./ridebase --preinstall ./mywhoosh-sync
ridebase
```

Windows: `py -m pipx install .\ridebase --preinstall .\mywhoosh-sync`.

De app opent op http://ridebase.localhost:8787 (of http://127.0.0.1:8787), op dezelfde poort als de sync. Ridebase gebruikt dezelfde datamap (`~/.mywhoosh-sync`), dezelfde `.env` en dezelfde logins, dus een bestaande installatie werkt meteen. Fietsen die je al had, behouden hun km en historiek.

## Opdrachten

```
ridebase                          # app (standaard)
ridebase gear-import fietsen.json # fietsen en onderdelen toevoegen of bijwerken uit een bestand
ridebase daemon                   # app plus elk uur ophalen en uploaden (server, NAS)
ridebase <sync-opdracht>          # alles wat mywhoosh-sync kent: login, key, sync, status, schedule
```

## Ontwikkelen

```
pip install -e .[dev]        # met mywhoosh-sync al geïnstalleerd
pytest
ruff check .

cd web
npm ci
npm run dev                  # http://localhost:5173, API naar 127.0.0.1:8787
npm test
npm run lint
npm run build                # naar ridebase/static/app; commit die uitvoer
```

Een demo met verzonnen ritten, een nep-Garmin en drie fietsen: `PYTHONPATH=. python tests/demo_server.py` (poort 8787, of `PORT=...`).

Documentatie: [architectuur](docs/architectuur.md), [functionele beschrijving](docs/functioneel.md), [beslissingen](docs/adr/README.md), [wijzigingen](CHANGELOG.md).

## Privacy

Alles blijft op je computer. Logins staan alleen in `.env` of de tokenmap, nooit in deze repo. Fietsen worden getekend uit instellingen; er worden geen foto's bewaard.

## Licentie

GPL-3.0-or-later.
