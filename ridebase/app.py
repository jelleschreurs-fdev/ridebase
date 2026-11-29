"""Ridebase hangt zich aan de server van mywhoosh-sync: extra API's en de Vue-frontend.

De sync blijft een apart pakket. Alles wat hier staat, bouwt erop voort zonder het te kopiëren.
"""
import mimetypes
import os
import threading
import time
from datetime import date
from importlib import resources

from m2g import __version__ as m2g_version, audit, plan, server

from . import __version__, activity, gear, secure

_CACHE = {}


mimetypes.add_type("model/gltf-binary", ".glb")   # het 3D-model van de loopschoen
mimetypes.add_type("font/woff2", ".woff2")

# Ridebase host alles zelf (ook de lettertypes): niets van buiten laden, geen inline scripts.
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; "
       "img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'none'; object-src 'none'; "
       "base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
_HOUSE = {}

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
        if "shoe" in b:
            gear.assign_run(keys, b.get("shoe") or None)
        else:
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


def _splits(h, q):
    aid = (q.get("id") or [""])[0]
    try:
        laps = activity.splits(server.STATE.backend, aid)
    except ValueError as e:
        return h._send(400, {"error": str(e)})
    return h._send(200, {"id": aid, "splits": laps})


def _details(h, q):
    aid = (q.get("id") or [""])[0]
    try:
        data = activity.details(server.STATE.backend, aid)
    except ValueError as e:
        return h._send(400, {"error": str(e)})
    return h._send(200, {"id": aid, "details": data})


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


def _security(h, q):
    """Stand van de beveiligingsmaatregelen, voor de kaart Beveiliging (Sync) en het SOC 2-overzicht."""
    a = audit.verify()
    bind = os.environ.get("M2G_BIND", "127.0.0.1")
    return h._send(200, {
        "versions": {"ridebase": __version__, "mywhoosh_sync": m2g_version},
        "encryption": secure.status(),
        "retention_days": secure.RETENTION_DAYS,
        "housekeeping": _HOUSE,
        "audit": a,
        "network": {"bind": bind, "local_only": bind in ("127.0.0.1", "::1", "localhost"), "allowed_hosts": sorted(server.ALLOWED_HOSTS)},
        "headers": {"csp": server.CSP == CSP, "list": sorted(server.SECURITY_HEADERS)},
        "csrf": True,
    })


def _house():
    try:
        _HOUSE.update(activity.housekeeping())
        if _HOUSE.get("migrated") or _HOUSE.get("purged"):
            audit.record("housekeeping", count=_HOUSE["migrated"] + _HOUSE["purged"], detail=f"versleuteld {_HOUSE['migrated']}, gewist {_HOUSE['purged']}")
    except Exception as e:
        _HOUSE["error"] = type(e).__name__


def register():
    server.CSP = CSP
    server.EXTRA_GET["/api/security"] = _security
    threading.Thread(target=_house, daemon=True, name="opruimen").start()
    server.EXTRA_GET["/api/gear"] = _get_gear
    server.EXTRA_GET["/api/activity/splits"] = _splits
    server.EXTRA_GET["/api/activity/details"] = _details
    server.EXTRA_POST["/api/gear"] = _save_gear
    server.EXTRA_POST["/api/gear/assign"] = _assign
    server.EXTRA_POST["/api/gear/replace"] = _replace
    server.FRONTEND = frontend
    server.APP_NAME = "Ridebase"
