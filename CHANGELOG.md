# Wijzigingen

Versies volgen `0.minor.patch`. Ridebase vraagt een vaste minorversie van mywhoosh-sync ([ADR 0001](docs/adr/0001-bovenop-mywhoosh-sync.md)).

## 0.1.2 (2026-10-29)

### Gewijzigd
- Inzoomen draait de fiets licht in 3D: de kant met het onderdeel komt naar voren en steekt uit de kaart (achteraan links, vooraan rechts), de andere kant verdwijnt achter de kaartrand. Bij een onderdeel vooraan staat het detailpaneel links.

## 0.1.1 (2026-10-29)

### Gewijzigd
- Inzoomen op een onderdeel vergroot de hele fiets matig in plaats van sterk in te zoomen binnen de kaart. De fiets mag links en boven uit de kaart steken; op gsm wordt de kaart hoger zodat fiets en detail allebei passen.
- De sluitknop van het detailpaneel ligt niet langer onder de titel.

## 0.1.0 (2026-10-29)

Eerste versie als aparte repo.

- Schermen Vandaag, Training, Lichaam, Materiaal en Sync in Vue 3.
- Fietsen en onderdelen overgenomen uit mywhoosh-sync: km per onderdeel uit ritten, binnen/buiten, natte ritten, fiets per rit, vervangen met historiek, tips.
- Getekende fietsen met hotspots en inzoomen.
- Kwaliteit: Vitest op het rekenwerk, ESLint, ruff, CI met controle van de gebouwde app.
- Documentatie: architectuur, functionele beschrijving, beslissingen.
- Vereist mywhoosh-sync 0.2.x.
