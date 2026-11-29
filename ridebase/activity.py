"""Details per activiteit die niet in de lijst zitten: de rondes (splits) en het verloop (tijdreeks) uit Garmin,
één keer opgehaald en versleuteld bewaard (secure.py), één bestand per activiteit en soort.
Hartslag over de tijd is een gezondheidsgegeven: daarom versleuteld en met een bewaartermijn."""
import json
import logging
import re

from m2g import paths

from . import secure

log = logging.getLogger(__name__)
STORE = paths.HOME / "activity"
LEGACY_SPLITS = paths.HOME / "splits_cache.json"   # tot 0.2.24: leesbaar, alle rondes in één bestand
LEGACY_DETAILS = paths.HOME / "details"            # tot 0.2.24: leesbaar, één JSON per activiteit


def _id(activity_id):
    aid = str(activity_id)
    if not re.fullmatch(r"\d{1,20}", aid):
        raise ValueError("ongeldige activiteit")
    return aid


def _reader(backend, name):
    reader = getattr(backend, "reader", None)
    if reader is None or not hasattr(reader, name) or not backend.connected():
        return None
    return reader


def _cached(kind, backend, activity_id, method):
    aid = _id(activity_id)
    f = STORE / f"{aid}.{kind}"
    hit = secure.read_json(f)
    if hit is not None:
        return hit["v"]
    reader = _reader(backend, method)
    if reader is None:
        return None
    try:
        data = getattr(reader, method)(aid)
    except Exception as e:
        log.info("%s van %s niet leesbaar: %s", kind, aid, e)
        return None
    if data is not None:
        secure.write_json(f, {"v": data})
    return data


def details(backend, activity_id):
    """Verloop van een Garmin-activiteit ({t, dist, hr, speed, alt, cad, power}); None als het niet kan."""
    return _cached("details", backend, activity_id, "activity_details")


def splits(backend, activity_id):
    """Rondes van een Garmin-activiteit; None als Garmin ze niet kan geven (bv. niet gekoppeld)."""
    return _cached("splits", backend, activity_id, "activity_splits")


def migrate():
    """Oude leesbare caches versleuteld overzetten en daarna wissen. Geeft het aantal overgezette items."""
    n = 0
    try:
        old = json.loads(LEGACY_SPLITS.read_text())
        for aid, laps in old.items():
            if re.fullmatch(r"\d{1,20}", aid):
                secure.write_json(STORE / f"{aid}.splits", {"v": laps})
                n += 1
        LEGACY_SPLITS.unlink()
    except (OSError, ValueError, AttributeError):
        pass
    if LEGACY_DETAILS.is_dir():
        for f in LEGACY_DETAILS.glob("*.json"):
            try:
                if re.fullmatch(r"\d{1,20}", f.stem):
                    secure.write_json(STORE / f"{f.stem}.details", {"v": json.loads(f.read_text())})
                    n += 1
                f.unlink()
            except (OSError, ValueError):
                pass
        try:
            LEGACY_DETAILS.rmdir()
        except OSError:
            pass
    return n


def housekeeping():
    """Bij het starten: oude caches overzetten en wat ouder is dan de bewaartermijn wissen."""
    moved = migrate()
    purged = secure.purge(STORE)
    return {"migrated": moved, "purged": purged}
