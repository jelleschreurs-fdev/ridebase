# Ridebase

Training, body and gear in one place, on your own computer.

Ridebase builds on [mywhoosh-sync](../mywhoosh-sync): the sync keeps doing what it does (MyWhoosh rides next to Garmin Connect, no duplicates), and Ridebase adds an interface with:

- **Vandaag**: load, recovery, gear and sync at a glance, plus what needs attention.
- **Training**: the ride card with power, cadence, heart rate zones and weather, your weekly load, and every activity in the period with the bike it was ridden on.
- **Lichaam**: HRV, resting heart rate, sleep and Body Battery from the Garmin Personal API, next to your load.
- **Materiaal**: one bike at a time, drawn from its look settings (never a photo or a logo). Hover a part for its status, click to zoom in for km, wear, history and tips (chain measuring, tyre pressure, which tyre to buy next based on what you had).
- **Sync**: the mywhoosh-sync view, unchanged in behaviour.

Gear wear comes from your rides. Each ride is linked to a bike: chosen by you in the ride card, else the bike Garmin has on the activity, else your indoor or outdoor bike. Indoor km count for the chain and the trainer cassette, not for tyres. Wet outdoor rides count heavier for chain, cassette and brake pads.

## Install

Python 3.12+. mywhoosh-sync is not on PyPI, so install it alongside:

```
pipx install ./ridebase --preinstall ./mywhoosh-sync
ridebase
```

Windows: `py -m pipx install .\ridebase --preinstall .\mywhoosh-sync`.

This opens http://127.0.0.1:8787, the same address as the sync tool. Ridebase uses the same data folder (`~/.mywhoosh-sync`), `.env` and Garmin/MyWhoosh logins, so an existing setup carries over. Bikes you already set up keep their km and history.

## Command line

```
ridebase                          # app (default)
ridebase gear-import bikes.json   # add or update bikes and parts from a file
ridebase daemon                   # app plus hourly fetch and upload (server, NAS)
ridebase <sync command>           # anything mywhoosh-sync understands: login, key, sync, status, schedule
```

## Developing

The interface is Vue 3 + Vite in `web/`. The build goes into `ridebase/static/app` and is committed, so installing needs no Node.

```
cd web
npm install
npm run dev        # http://localhost:5173, API proxied to 127.0.0.1:8787
npm run build
```

A demo with synthetic rides, a fake Garmin and three bikes: `PYTHONPATH=. python tests/demo_server.py` (port 8787, or `PORT=...`). Tests: `pytest`.

## Privacy

Everything stays on your computer. Logins live only in `.env` or the token folder, never in this repo. Bikes are drawn from settings, no photos are stored.

## License

GPL-3.0-or-later.
