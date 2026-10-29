# Wijzigingen

Versies volgen `0.minor.patch`. Ridebase vraagt een vaste minorversie van mywhoosh-sync ([ADR 0001](docs/adr/0001-bovenop-mywhoosh-sync.md)).

## 0.1.0 (2026-10-29)

Eerste versie als aparte repo.

- Schermen Vandaag, Training, Lichaam, Materiaal en Sync in Vue 3.
- Fietsen en onderdelen overgenomen uit mywhoosh-sync: km per onderdeel uit ritten, binnen/buiten, natte ritten, fiets per rit, vervangen met historiek, tips.
- Getekende fietsen met hotspots en inzoomen.
- Kwaliteit: Vitest op het rekenwerk, ESLint, ruff, CI met controle van de gebouwde app.
- Documentatie: architectuur, functionele beschrijving, beslissingen.
- Vereist mywhoosh-sync 0.2.x.
