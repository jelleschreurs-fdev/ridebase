# 0001 Ridebase bouwt verder op mywhoosh-sync via hooks

- Status: Aanvaard (2026-10-29)
- Herkomst: Eigen beslissing (twee aparte repo's, naam Ridebase)

## Context

De sync-tool groeide van "ritten naar Garmin" naar een volledige tool om materiaal en lichaam op te volgen. De sync moet apart blijven bestaan, omdat hij publiek wordt.

## Beslissing

Twee repo's. Ridebase is een Python-pakket dat `mywhoosh-sync` als afhankelijkheid heeft en zich aan de server hangt via vier hooks (`EXTRA_GET`, `EXTRA_POST`, `FRONTEND`, `APP_NAME`). Het gebruikt daarnaast `paths`, `plan` en de Garmin-leesfuncties van de sync. Het volledige contract staat in de sync-repo: ADR 0001 en `tests/test_contract.py`.

Ridebase gebruikt dezelfde datamap (`~/.mywhoosh-sync`), dezelfde `.env` en dezelfde logins. Eigen gegevens staan in `gear.json` en twee caches in die map.

## Gevolgen

- Geen gekopieerde code. Een fout in de sync los je één keer op.
- Ridebase vraagt `mywhoosh-sync>=0.2,<0.3`. Breekt de sync het contract, dan stijgt zijn minorversie en weigert pip de combinatie tot Ridebase is bijgewerkt.
- De sync staat niet op PyPI. Installeren gaat met `pipx --preinstall`, CI checkt de sync-repo mee uit.
