import json
import threading
import urllib.request
import urllib.error
from datetime import date, datetime, timezone

import pytest


@pytest.fixture
def env(tmp_path, monkeypatch):
    monkeypatch.setenv("M2G_HOME", str(tmp_path / "data"))
    monkeypatch.setenv("M2G_MYWHOOSH_DIR", str(tmp_path / "mw"))
    (tmp_path / "mw").mkdir()
    import importlib
    from m2g import paths, plan, ledger
    importlib.reload(paths)
    importlib.reload(ledger)
    importlib.reload(plan)
    paths.ensure_dirs()
    return tmp_path, paths, plan, ledger


def test_gear_km_indoor_outdoor_and_replace(env, tmp_path):
    import importlib
    from ridebase import gear
    importlib.reload(gear)
    today = date(2026, 10, 28)
    tt = gear.new_bike("Tijdrit", [
        gear.new_component("tire_rear", "25 mm", date(2026, 9, 1)),            # alleen buiten
        gear.new_component("chain", "12-speed", date(2026, 9, 1)),             # allebei
        gear.new_component("trainer_cassette", "11-30", date(2026, 9, 1)),     # alleen binnen
    ], indoor=True, outdoor=True)
    cfg = gear.save({"bikes": [tt]})
    utc = timezone.utc
    rl = [{"keys": [], "start": datetime(2026, 10, d, 17, tzinfo=utc), "km": 30, "indoor": True, "src": "x"} for d in range(1, 21)] \
       + [{"keys": [], "start": datetime(2026, 10, 25, 9, tzinfo=utc), "km": 100, "indoor": False, "src": "x"},
          {"keys": [], "start": datetime(2026, 8, 1, 9, tzinfo=utc), "km": 500, "indoor": False, "src": "x"}]   # vóór montage
    st = gear.compute(cfg, rl, today)
    tire, chain, tc = (st[c["id"]] for c in cfg["bikes"][0]["components"])
    assert tire["km"] == 100 and tire["km_indoor"] == 0
    assert chain["km"] == 700 and chain["km_indoor"] == 600 and chain["km_outdoor"] == 100
    assert tc["km"] == 600 and tc["km_outdoor"] == 0
    assert chain["eta"] and chain["status"] == "ok"
    # vervangen: oud krijgt einddatum, nieuw start vandaag
    cfg, new_id = gear.replace(cfg, cfg["bikes"][0]["id"], cfg["bikes"][0]["components"][1]["id"], today)
    st = gear.compute(cfg, rl, today)
    assert st[new_id]["km"] == 0 and st[cfg["bikes"][0]["components"][1]["id"]]["status"] == "retired"
    # leeftijdsgrens: band van 4 jaar oud is aan vervanging toe, ook zonder km
    cfg = gear.save({"bikes": [gear.new_bike("Oud", [gear.new_component("tire_front", "oud", date(2022, 1, 1))])]})
    assert list(gear.compute(cfg, [], today).values())[0]["status"] == "due"


def test_gear_clean_look_import_and_no_photos(env, tmp_path):
    import importlib
    from ridebase import gear
    importlib.reload(gear)
    cfg = gear.save({"bikes": [{"name": "A", "indoor": 1, "components": [
        {"part": "chain", "limit_km": "4000", "counts": "x"}, {"part": "raket"}], "photo": {"evil": 1},
        "look": {"type": "rocket", "frame": "red", "accent": "#FFD400", "wheel_rear": "disc", "wheel_front": "disc", "accent_parts": ["fork", "x"]}}]})
    b = cfg["bikes"][0]
    assert len(b["components"]) == 1 and b["components"][0]["counts"] == "all" and "photo" not in b
    assert b["look"]["type"] == "road" and b["look"]["type_set"] is False   # standaard een racefiets, tot je zelf kiest
    assert gear._clean_look({"type": "tt", "type_set": True})["type_set"] is True
    assert b["look"]["frame"] == "#F2F4FB" and b["look"]["accent"] == "#FFD400"
    assert b["look"]["wheel_front"] == "deep" and b["look"]["accent_parts"] == ["fork"]
    gear.PHOTOS.mkdir(parents=True)
    (gear.PHOTOS / "x.png").write_bytes(b"x")
    cfg = gear.import_bikes({"bikes": [{"name": "a", "look": {"type": "road", "frame": "#EEEEEE"}},
                                       {"name": "Focus", "outdoor": True, "look": {"type": "road", "brakes": "disc"},
                                        "components": [{"part": "tire_front", "name": "GP"}]}]})
    assert [x["name"] for x in cfg["bikes"]] == ["A", "Focus"] and cfg["bikes"][0]["look"]["type"] == "road"
    assert cfg["bikes"][1]["outdoor"] and cfg["bikes"][1]["components"][0]["part"] == "tire_front"
    assert not gear.PHOTOS.exists()                 # oude foto's zijn opgeruimd
    gear.import_bikes({"bikes": [{"name": "Focus", "components": [{"part": "tire_front", "name": "GP"}]}]})
    assert len(gear.load()["bikes"][1]["components"]) == 1   # niet dubbel


def test_gear_bike_per_ride_and_wet_weather(env):
    import importlib
    from ridebase import gear
    from m2g import garmin
    importlib.reload(gear)
    today = date(2026, 10, 28)
    tt = gear.new_bike("Tijdrit", [gear.new_component("chain", "tt", date(2026, 10, 1), limit_km=1000)], indoor=True, outdoor=True)
    road = gear.new_bike("Race", [gear.new_component("chain", "race", date(2026, 10, 1), limit_km=1000),
                                  gear.new_component("tire_rear", "gp", date(2026, 10, 1))], indoor=False, outdoor=False)
    cfg = gear.save({"bikes": [tt, road]})
    utc = timezone.utc
    wet = garmin.weather_from_json({"temp": 50, "weatherTypeDTO": {"desc": "Light Rain"}, "windSpeed": 10})
    assert wet["wet"] and wet["temp_c"] == 10.0 and wet["wind_kmh"] == 16
    rl = [
        {"keys": ["g:1"], "start": datetime(2026, 10, 5, 9, tzinfo=utc), "km": 100, "indoor": False, "garmin_bike": road["id"], "weather": wet},
        {"keys": ["g:2"], "start": datetime(2026, 10, 6, 9, tzinfo=utc), "km": 50, "indoor": False, "garmin_bike": None, "weather": None},
        {"keys": ["g:3", "2026-10-07T17:00:00Z"], "start": datetime(2026, 10, 7, 17, tzinfo=utc), "km": 40, "indoor": True, "garmin_bike": None, "weather": None},
    ]
    cfg["assign"] = {"2026-10-07T17:00:00Z": road["id"]}       # zelf gekozen wint, ook via de lokale sleutel
    st = gear.compute(cfg, rl, today)
    tt_chain, race_chain, race_tire = cfg["bikes"][0]["components"][0], *cfg["bikes"][1]["components"]
    assert st[tt_chain["id"]]["km"] == 50                       # regel: buiten -> tijdritfiets
    assert st[race_chain["id"]]["km"] == 140                    # Garmin-fiets + zelf gekozen binnenrit
    assert st[race_chain["id"]]["km_wet"] == 100 and st[race_chain["id"]]["wear_km"] == 240   # natte km tellen dubbel
    assert st[race_tire["id"]]["km"] == 100                     # band telt de binnenrit niet
    assert [r["by"] for r in rl] == ["garmin", "regel", "zelf"]


def test_app_serves_frontend_and_gear_api(env, tmp_path, monkeypatch):
    import importlib
    from http.server import ThreadingHTTPServer
    from m2g import server
    from ridebase import app, gear
    importlib.reload(server)
    importlib.reload(gear)
    importlib.reload(app)
    monkeypatch.setattr(app, "_app_file", lambda rel: {"index.html": b"<div id=app></div>", "assets/x.js": b"1"}.get(rel))
    server.STATE = type("S", (), {"lock": threading.Lock(), "backend": None})()
    app.register()
    srv = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    try:
        assert urllib.request.urlopen(base + "/").read() == b"<div id=app></div>"
        assert urllib.request.urlopen(base + "/materiaal").read() == b"<div id=app></div>"   # navigatie in de app
        r = urllib.request.urlopen(base + "/assets/x.js")
        assert r.read() == b"1" and "javascript" in r.headers["Content-Type"]
        req = urllib.request.Request(base + "/api/gear", data=json.dumps({"bikes": [{"name": "TT", "indoor": True}]}).encode(),
                                     headers={"X-M2G": "1", "Content-Type": "application/json"})
        assert json.loads(urllib.request.urlopen(req).read())["bikes"][0]["name"] == "TT"
        assert json.loads(urllib.request.urlopen(base + "/api/gear").read())["bikes"][0]["look"]["type"] == "road"
        r = urllib.request.urlopen(base + "/")
        assert "frame-ancestors 'none'" in r.headers["Content-Security-Policy"] and "googleapis" not in r.headers["Content-Security-Policy"]
        assert r.headers["X-Content-Type-Options"] == "nosniff"
        sec = json.loads(urllib.request.urlopen(base + "/api/security").read())
        assert sec["audit"]["ok"] and sec["audit"]["count"] >= 1 and sec["headers"]["csp"] and sec["encryption"]["on"]
        bad = urllib.request.Request(base + "/api/gear", data=b"{}", headers={"Content-Type": "application/json"})
        try:
            urllib.request.urlopen(bad)
            raise AssertionError("POST zonder X-M2G mag niet")
        except urllib.error.HTTPError as e:
            assert e.code == 403
        log = (env[1].HOME / "audit.log").read_text()
        assert '"reason":"csrf"' in log and '"path":"/api/gear"' in log
    finally:
        srv.shutdown()


def test_shoes_km_indoor_outdoor_and_assignment(env):
    import importlib
    from ridebase import gear
    importlib.reload(gear)
    today = date(2026, 11, 10)
    utc = timezone.utc
    old = gear.new_shoe("Oud", date(2026, 1, 1), start_km=600, limit_km=700)
    band = gear.new_shoe("Loopband", date(2026, 9, 1), indoor=True, outdoor=False)
    weg = gear.new_shoe("Weg", date(2026, 10, 1), indoor=False, outdoor=True)
    old["retired"] = "2026-10-01"
    cfg = gear.save({"shoes": [old, band, weg]})
    assert gear.load()["bikes"] == []                       # schoenen bewaren raakt de fietsen niet
    gear.save({"bikes": [gear.new_bike("TT")]})
    cfg = gear.load()
    assert len(cfg["shoes"]) == 3                           # fietsen bewaren raakt de schoenen niet
    assert gear.is_run_type("treadmill_running") and gear.is_indoor_type("treadmill_running")
    assert not gear.is_run_type("indoor_cycling")
    rl = [{"keys": ["g:1"], "start": datetime(2026, 9, 15, 7, tzinfo=utc), "km": 8, "indoor": False},   # buiten, vóór "Weg": oude schoen
          {"keys": ["g:2"], "start": datetime(2026, 10, 5, 7, tzinfo=utc), "km": 10, "indoor": False},
          {"keys": ["g:3"], "start": datetime(2026, 10, 6, 7, tzinfo=utc), "km": 6, "indoor": True},
          {"keys": ["g:4"], "start": datetime(2026, 11, 1, 7, tzinfo=utc), "km": 12, "indoor": False, "garmin_shoe": band["id"]},
          {"keys": ["g:5"], "start": datetime(2026, 11, 2, 7, tzinfo=utc), "km": 5, "indoor": True}]
    cfg["assign_shoe"] = {"g:5": weg["id"]}
    st = gear.compute_shoes(cfg, rl, today)
    assert [r["by"] for r in rl] == ["regel", "regel", "regel", "garmin", "zelf"]
    assert st[old["id"]]["km"] == 608 and st[old["id"]]["status"] == "retired"
    assert st[band["id"]]["km_indoor"] == 6 and st[band["id"]]["km_outdoor"] == 12
    assert st[weg["id"]]["km"] == 15 and st[weg["id"]]["km_indoor"] == 5 and st[weg["id"]]["runs"] == 2
    assert st[weg["id"]]["pct"] == round(15 / gear.SHOE_LIMIT_KM, 3) and st[weg["id"]]["status"] == "ok"
    gear.assign_run(["g:3"], weg["id"])
    assert gear.load()["assign_shoe"]["g:3"] == weg["id"]
    gear.assign_run(["g:3"], None)
    assert "g:3" not in gear.load()["assign_shoe"]
    gear.save({"shoes": [{**weg, "brand": " Merk ", "model": "Racer 3"}]})
    assert gear.load()["shoes"][0]["brand"] == "Merk" and gear.load()["shoes"][0]["model"] == "Racer 3"
    gear.save({"shoes": [{**weg, "colors": {"rim": "#FFFFFF", "panel": "#123abc", "accent": "#ff0000"}}]})
    assert gear.load()["shoes"][0]["colors"] == {"rim": "#ffffff", "panel": "#123abc", "accent": "#ff0000"}
    gear.save({"shoes": [{**weg, "colors": {"rim": "red", "panel": "#123abc", "accent": "#ff0000"}}]})
    assert gear.load()["shoes"][0]["colors"] is None


def _activity():
    import importlib
    from ridebase import activity, secure
    importlib.reload(secure)
    importlib.reload(activity)
    return activity, secure


def test_splits_cached_encrypted_and_validated(env):
    import pytest
    activity, _ = _activity()
    calls = []

    class R:
        def activity_splits(self, aid):
            calls.append(aid)
            return [{"distance_m": 1000, "duration_s": 300, "avg_hr": 151}]

    class B:
        reader = R()
        def connected(self):
            return True
    assert activity.splits(B(), "42")[0]["duration_s"] == 300
    assert activity.splits(B(), 42)[0]["distance_m"] == 1000 and calls == ["42"]
    raw = (activity.STORE / "42.splits").read_bytes()
    assert b"avg_hr" not in raw and b"151" not in raw      # versleuteld op schijf
    with pytest.raises(ValueError):
        activity.splits(B(), "../x")
    class Off(B):
        def connected(self):
            return False
    assert activity.splits(Off(), "7") is None


def test_details_cached_and_tamper_refetched(env):
    activity, _ = _activity()
    calls = []

    class R:
        def activity_details(self, aid):
            calls.append(aid)
            return {"t": [0, 10], "hr": [120, 130]}

    class B:
        reader = R()
        def connected(self):
            return True
    assert activity.details(B(), "9")["hr"] == [120, 130]
    assert activity.details(B(), 9)["t"] == [0, 10] and calls == ["9"]
    f = activity.STORE / "9.details"
    f.write_bytes(f.read_bytes()[:-4] + b"AAAA")             # gewijzigd: niet vertrouwen, opnieuw ophalen
    assert activity.details(B(), "9")["hr"] == [120, 130] and calls == ["9", "9"]


def test_legacy_caches_migrated_and_retention(env):
    import json
    import os
    import time
    activity, secure = _activity()
    activity.LEGACY_SPLITS.write_text(json.dumps({"5": [{"distance_m": 1000}]}))
    activity.LEGACY_DETAILS.mkdir()
    (activity.LEGACY_DETAILS / "6.json").write_text(json.dumps({"t": [0]}))
    assert activity.migrate() == 2
    assert not activity.LEGACY_SPLITS.exists() and not activity.LEGACY_DETAILS.exists()
    assert secure.read_json(activity.STORE / "6.details") == {"v": {"t": [0]}}
    old = activity.STORE / "5.splits"
    os.utime(old, (time.time() - 800 * 86400,) * 2)
    assert secure.purge(activity.STORE, 730) == 1 and not old.exists()
    assert secure.status()["on"] is True


def test_version_matches_pyproject():
    import re
    from pathlib import Path
    from ridebase import __version__
    toml = (Path(__file__).parent.parent / "pyproject.toml").read_text()
    assert re.search(r'^version = "([^"]+)"', toml, re.M).group(1) == __version__
