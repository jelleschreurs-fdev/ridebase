"""Demo: Ridebase met synthetische ritten, een nep-Garmin en drie fietsen. `python tests/demo_server.py`"""
import gzip
import os
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

root = Path(tempfile.mkdtemp(prefix="ridebase-demo-"))
os.environ["M2G_HOME"] = str(root / "data")
os.environ["M2G_MYWHOOSH_DIR"] = str(root / "mywhoosh")
(root / "mywhoosh").mkdir()
sys.path.insert(0, str(Path(__file__).parent))

from make_fit import make_fit  # noqa: E402
from m2g import garmin, paths, server  # noqa: E402

paths.ensure_dirs()
utc = timezone.utc
now = datetime.now(utc).replace(hour=17, minute=0, second=0, microsecond=0)
make_fit(root / "mywhoosh" / "MyNewActivity-5.4.1.fit", now - timedelta(days=1), minutes=52, power=215, climb=True)
inbox = paths.INBOX / "strava_export" / "activities"
inbox.mkdir(parents=True)
history = [(3, 60, 205), (6, 60, 205), (9, 35, 240), (12, 75, 180), (15, 40, 210), (17, 45, 190)]
for i, (d, mins, w) in enumerate(history):
    tmp = root / f"h{i}.fit"
    make_fit(tmp, now - timedelta(days=d), minutes=mins, power=w)
    (inbox / f"{1000 + i}.fit.gz").write_bytes(gzip.compress(tmp.read_bytes()))
make_fit(inbox / "run.fit", now - timedelta(days=4, hours=10), minutes=30, power=0, manufacturer=1)


from m2g.ledger import Ledger  # noqa: E402


def a(gid, name, typ, start, dur, hr=None, dist=None, load=None):
    run = "run" in typ
    return {"id": gid, "name": name, "type": typ, "start": start, "duration_s": dur,
            "distance_m": dist, "avg_power": None, "avg_hr": hr, "training_load": load,
            "avg_speed": dist / dur if dist else None, "moving_s": dur - 20 if dist else None,
            "max_hr": hr + 18 if hr else None, "elev_gain": 14 if run and "treadmill" not in typ else None,
            "cadence": 166 if run else (88 if dist else None), "calories": round(dur / 60 * 11) if hr else None,
            "stride_m": 1.02 if run else None}


ACTS = [
    a("1", "Indoorfietsen", "indoor_cycling", now - timedelta(days=6, minutes=-2), 3550, 138, load=74),
    a("2", "Genk Lopen", "running", now - timedelta(days=4, hours=10), 1800, 151, 5600, load=41),
    a("3", "Zwemmen", "lap_swimming", now - timedelta(days=8, hours=9), 2100, None, 1800, load=22),
    a("4", "Indoorfietsen", "indoor_cycling", now - timedelta(days=12, minutes=-9), 4000, 131, load=58),
    # eerder geüpload: één met en één zonder trainingsbelasting
    a("5", "Fietsrit", "virtual_ride", now - timedelta(days=15), 2400, 140, 19200, load=None),
    a("6", "Fietsrit", "virtual_ride", now - timedelta(days=3), 3600, 140, 28800, load=63),
    # oudere weken voor de chronische belasting
    a("7", "Ochtendrit", "road_biking", now - timedelta(days=20, hours=9), 1680, 128, 10800, load=21),
    a("8", "Lange rit", "road_biking", now - timedelta(days=22, hours=8), 12600, 142, 92000, load=212),
    a("9", "Lopen", "running", now - timedelta(days=25, hours=10), 2700, 149, 8100, load=64),
    a("10", "Indoorfietsen", "indoor_cycling", now - timedelta(days=19), 3300, 139, None, load=70),
    a("11", "Ochtendrit", "road_biking", now - timedelta(days=13, hours=9), 1700, 127, 10900, load=19),
    a("12", "Ochtendrit", "road_biking", now - timedelta(days=2, hours=9), 1650, 126, 10700, load=18),
    a("13", "Loopband", "treadmill_running", now - timedelta(days=10, hours=7), 1500, 146, 4800, load=33),
    a("14", "Loopband", "treadmill_running", now - timedelta(days=17, hours=7), 1800, 148, 5600, load=38),
    a("15", "Loopband", "treadmill_running", now - timedelta(days=24, hours=7), 1620, 152, 5000, load=36),
    a("16", "Ochtendrit", "road_biking", now - timedelta(days=27, hours=9), 1750, 130, 10500, load=20),
]
import math  # noqa: E402
import random  # noqa: E402
random.seed(4)


def demo_health(d0, d1):
    out, d, i = [], d0, 0
    while d <= d1:
        late = (d1 - d).days < 3
        out.append({"date": d.isoformat(), "hrv": round(58 - (9 if late else 0) + random.uniform(-3, 3)),
                    "hrv_low": 52, "hrv_high": 66, "hrv_status": "UNBALANCED" if late else "BALANCED",
                    "rhr": round(49 + (4 if late else 0) + random.uniform(-1, 1)),
                    "sleep_score": round(78 + 8 * math.sin(i / 2) - (10 if late else 0)),
                    "sleep_s": 25200 + random.randint(-3600, 1800), "bb_max": round(82 - (20 if late else 0) + random.uniform(-5, 5))})
        d += timedelta(days=1)
        i += 1
    return out


class Reader:
    name, label, official = "personal_api", "Garmin Personal API", True
    def connected(self): return True
    def list_activities(self, a_, b_): return ACTS
    def health(self, d0, d1): return demo_health(d0, d1)
    def hr_zones(self): return {"floors": [100, 120, 138, 155, 170], "max": 186}
    def bike_gear(self): return [{"uuid": "g-road", "name": "Racefiets", "status": "active"}, {"uuid": "g-tt", "name": "Tijdritfiets", "status": "active"}]
    def shoe_gear(self): return [{"uuid": "g-shoe", "name": "Trailschoen", "status": "active", "max_km": 800}]
    def gear_activity_ids(self, uuid): return {"g-road": ["7", "8", "11", "12"], "g-shoe": ["9"]}.get(uuid, [])
    def activity_splits(self, aid):
        act = next((x for x in ACTS if x["id"] == aid), None)
        if not act or not act["distance_m"]:
            return []
        km, sp = act["distance_m"] / 1000, act["avg_speed"]
        laps = [{"distance_m": 1000, "duration_s": round(1000 / (sp * (1 + .05 * ((i * 7) % 5 - 2) / 2)), 1),
                 "avg_hr": (act["avg_hr"] or 140) - 6 + i * 2} for i in range(int(km))]
        rest = act["distance_m"] - 1000 * int(km)
        if rest > 50:
            laps.append({"distance_m": rest, "duration_s": round(rest / sp, 1), "avg_hr": act["avg_hr"]})
        for x in laps:
            x["avg_speed"] = x["distance_m"] / x["duration_s"]
        return laps

    def activity_details(self, aid):
        """Verzonnen verloop: een heuvel halfweg, een versnelling op 75% en hartslag die langzaam oploopt."""
        import math
        act = next((x for x in ACTS if x["id"] == aid), None)
        if not act or not act["distance_m"] or not act["duration_s"]:
            return None
        n, sp0, hr0 = 240, act["avg_speed"] or 3, act["avg_hr"] or 140
        indoor = "treadmill" in act["type"] or "indoor" in act["type"] or "virtual" in act["type"]
        t, dist, hr, speed, alt, cad = [], [], [], [], [], []
        d = 0.0
        for i in range(n):
            f = i / (n - 1)
            hill = 0 if indoor else math.exp(-((f - .45) / .07) ** 2)
            push = math.exp(-((f - .75) / .04) ** 2)
            v = sp0 * (1 - .14 * hill + .12 * push + .03 * math.sin(i / 5))
            dt = act["duration_s"] / n
            d += v * dt
            t.append(round(i * dt))
            dist.append(round(d))
            speed.append(round(v, 3))
            alt.append(round(30 + 0 * f + (0 if indoor else 28 * hill + 4 * math.sin(f * 9)), 1))
            hr.append(round(hr0 - 12 + 22 * (1 - math.exp(-f * 6)) + 6 * f + 8 * hill + 7 * push))
            cad.append(round((act.get("cadence") or 165) + 6 * push - 4 * hill))
        out = {"t": t, "dist": dist, "hr": hr, "speed": speed, "alt": alt}
        if "run" in act["type"]:
            out["cad"] = cad
        return out

    def activity_weather(self, aid):
        from m2g.garmin import weather_from_json
        return weather_from_json({"temp": 46, "weatherTypeDTO": {"desc": "Light Rain" if aid in ("8", "12") else "Cloudy"}, "windSpeed": 12})


class DemoGarmin:
    reader = Reader()
    name, can_upload = "personal_api", True

    def connected(self):
        return True

    def list_activities(self, a_, b_):
        return ACTS

    def upload(self, p):
        from m2g import fitio
        s = fitio.summarize(fitio.read_fit(p))
        gid = f"u{len(ACTS)}"
        ACTS.append(a(gid, "Fietsrit", "virtual_ride", s["start"], s["duration_s"], 140, s["distance_m"]))
        return "uploaded", gid, None

    def status(self):
        return {"read": {"source": "personal_api", "label": "Garmin Personal API", "official": True, "connected": True},
                "upload": {"target": "garmin", "label": "Garmin-login", "error": None},
                "has_personal_key": True, "has_csv": False}



from ridebase import app, gear  # noqa: E402
_d = lambda days: (now - timedelta(days=days)).date()
C = gear.new_component
gear.save({"bikes": [
    {**gear.new_bike("Tijdritfiets", [
        C("tire_front", "25 mm tubeless race", _d(400)), C("tire_rear", "28 mm tubeless race", _d(30), limit_km=120),
        C("chain", "12-speed, gewaxt", _d(26), limit_km=500), C("cassette", "11-30", _d(26)),
        C("trainer_cassette", "11-28 op de trainer", _d(26), limit_km=800), C("crankset", "170 mm, 54/40, vermogensmeter", _d(26)),
        C("wheel_rear", "Dichte schijf", _d(26)), C("brake_pads", "Velgremblokken", _d(200)), C("trainer", "Smart trainer", _d(26)),
    ], indoor=True, outdoor=False), "id": "tt01",
     "look": {"type": "tt", "type_set": True, "frame_style": "beam", "stays": "none", "cockpit": "tt", "frame": "#2A2C33", "accent": "#E8402F",
              "brakes": "disc", "wheel_front": "mid", "wheel_rear": "disc", "accent_parts": ["decal", "fork"]}},
    {**gear.new_bike("Aero racefiets", [C("chain", "11-speed", _d(90)), C("tire_rear", "26 mm allround", _d(90))], indoor=False, outdoor=False),
     "look": {"type": "aero", "type_set": True, "stays": "dropped", "cockpit": "drop", "frame": "#1C1F26", "accent": "#F2D21B", "tape": "#E8C81E",
              "brakes": "rim", "wheel_front": "deep", "wheel_rear": "deep", "rim_decal": "#FFFFFF", "accent_parts": ["decal"]}},
    {**gear.new_bike("Racefiets", [
        C("tire_front", "28 mm 4-season", _d(120)), C("tire_rear", "28 mm 4-season", _d(120)), C("chain", "12-speed", _d(120), limit_km=150),
        C("brake_pads", "Schijfremblokken, organisch", _d(120)), C("cassette", "11-34", _d(300)),
    ], indoor=False, outdoor=True), "garmin_uuid": "g-road",
     "look": {"type": "road", "type_set": True, "stays": "high", "cockpit": "drop", "frame": "#E9ECF2", "accent": "#5B3FD0", "tape": "#1A1C21",
              "brakes": "disc", "wheel_front": "shallow", "wheel_rear": "shallow", "accent_parts": ["seatpost"]}},
]})
gear.save({"shoes": [
    {**gear.new_shoe("Dagelijkse loopschoen", _d(200), start_km=380, limit_km=600)},
    {**gear.new_shoe("Oude loopschoen", _d(700), start_km=0), "retired": _d(200).isoformat(), "start_km": 640},
]})
app.register()
L = Ledger()
L.set((now - timedelta(days=15)).strftime("%Y-%m-%dT%H:%M:%SZ"), "uploaded", "demo", "5")
L.set((now - timedelta(days=3)).strftime("%Y-%m-%dT%H:%M:%SZ"), "uploaded", "demo", "6")
L.set((now - timedelta(days=9)).strftime("%Y-%m-%dT%H:%M:%SZ"), "uploaded", "demo", "x9")
garmin.make_backend = lambda prefer="auto", uploader=None: DemoGarmin()
port = int(os.environ.get("PORT", 8787))
server.serve(port=port, open_browser=False)
