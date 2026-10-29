"""Ridebase hangt zich aan de server van mywhoosh-sync: extra API's en de Vue-frontend.

De sync blijft een apart pakket. Alles wat hier staat, bouwt erop voort zonder het te kopiëren.
"""
import mimetypes
import time
from datetime import date
from importlib import resources

from m2g import plan, server

from . import gear

_CACHE = {}


def gear_summary(force=False):
    """Kilometers per onderdeel. Garmin wordt hooguit elke 10 minuten opnieuw gelezen."""
    stamp = (gear.FILE.stat().st_mtime if gear.FILE.exists() else 0, date.today(), len(plan.scan()))
    hit = _CACHE.get("v")
    if not force and hit and hit[0] == stamp and time.time() - hit[1] < 600:
        return hit[2]
    res = gear.summary(server.STATE.backend)
    _CACHE["v"] = (stamp, time.time(), res)
    return res


def _get_gear(h, q):
    with server.STATE.lock:
        return h._send(200, gear_summary())


def _save_gear(h, b):
    with server.STATE.lock:
        gear.save(b)
        _CACHE.clear()
        return h._send(200, gear_summary())


def _assign(h, b):
    keys = [str(k) for k in (b.get("rides") or [])][:4]
    with server.STATE.lock:
        gear.assign_ride(keys, b.get("bike") or None)
        _CACHE.clear()
        return h._send(200, gear_summary())


def _replace(h, b):
    with server.STATE.lock:
        try:
            _, new_id = gear.replace(gear.load(), b.get("bike"), b.get("component"))
        except KeyError as e:
            return h._send(404, {"error": str(e)})
        _CACHE.clear()
        return h._send(200, {**gear_summary(), "new_id": new_id})


def _app_file(rel):
    try:
        f = resources.files("ridebase").joinpath("static", "app", *rel.split("/"))
        return f.read_bytes() if f.is_file() else None
    except (FileNotFoundError, OSError):
        return None


def frontend(path):
    """Vue-build serveren; onbekende paden krijgen index.html (de app regelt zelf de navigatie)."""
    rel = path.lstrip("/")
    if ".." in rel.split("/"):
        return None
    if rel and "." in rel.rsplit("/", 1)[-1]:
        data = _app_file(rel)
        if data is None:
            return None
        ctype = mimetypes.guess_type(rel)[0] or "application/octet-stream"
        return data, ctype + ("; charset=utf-8" if ctype.startswith("text/") or ctype.endswith("javascript") else "")
    data = _app_file("index.html")
    return (data, "text/html; charset=utf-8") if data else None


def register():
    server.EXTRA_GET["/api/gear"] = _get_gear
    server.EXTRA_POST["/api/gear"] = _save_gear
    server.EXTRA_POST["/api/gear/assign"] = _assign
    server.EXTRA_POST["/api/gear/replace"] = _replace
    server.FRONTEND = frontend
    server.APP_NAME = "Ridebase"
