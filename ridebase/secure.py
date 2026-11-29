"""Versleuteling van wat Ridebase zelf bewaart aan gezondheidsgegevens (verloop en rondes per activiteit), en
de bewaartermijn daarvan.

Sleutel: in de sleutelbos van het besturingssysteem (Windows Referentiebeheer, macOS Sleutelhanger), apart van
de gegevens. Is die er niet (bv. een server zonder sleutelbos), dan in een bestand naast de gegevens, alleen
leesbaar voor de eigenaar; de status meldt dat, want dan beschermt de versleuteling minder.
Versleuteld met Fernet (AES-128-CBC + HMAC-SHA256): wie een bestand wijzigt, krijgt een fout en geen
verkeerde gegevens.
"""
import json
import logging
import os
import time

from m2g import paths

log = logging.getLogger(__name__)
SERVICE, ACCOUNT = "ridebase", "data-key"
RETENTION_DAYS = int(os.environ.get("RIDEBASE_RETENTION_DAYS", "730") or 730)
_KEY = None
_STORE = None


def _keyfile():
    return paths.HOME / ".ridebase.key"


def _load_key():
    """Sleutel ophalen of één keer aanmaken. Geeft (sleutel, waar) terug."""
    from cryptography.fernet import Fernet
    try:
        import keyring
        from keyring.backends import fail
        if not isinstance(keyring.get_keyring(), fail.Keyring):
            k = keyring.get_password(SERVICE, ACCOUNT)
            if not k:
                k = Fernet.generate_key().decode()
                keyring.set_password(SERVICE, ACCOUNT, k)
            return k.encode(), "sleutelbos"
    except Exception as e:   # sleutelbos niet bruikbaar: terugvallen op een bestand
        log.info("Sleutelbos niet bruikbaar: %s", e)
    f = _keyfile()
    if f.exists():
        return f.read_bytes().strip(), "bestand"
    paths.HOME.mkdir(parents=True, exist_ok=True)
    k = Fernet.generate_key()
    fd = os.open(f, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as fh:
        fh.write(k)
    return k, "bestand"


def _fernet():
    global _KEY, _STORE
    from cryptography.fernet import Fernet
    if _KEY is None:
        _KEY, _STORE = _load_key()
    return Fernet(_KEY)


def write_json(path, data):
    """JSON versleuteld wegschrijven (eerst naar een tijdelijk bestand, dan vervangen)."""
    token = _fernet().encrypt(json.dumps(data, separators=(",", ":")).encode())
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(token)
    os.replace(tmp, path)


def read_json(path):
    """Versleutelde JSON lezen; None als het bestand ontbreekt of niet te ontcijferen is."""
    from cryptography.fernet import InvalidToken
    try:
        return json.loads(_fernet().decrypt(path.read_bytes()))
    except FileNotFoundError:
        return None
    except (InvalidToken, ValueError, OSError) as e:
        log.warning("%s niet te lezen (%s); wordt opnieuw opgehaald.", path.name, type(e).__name__)
        return None


def purge(folder, days=None):
    """Bestanden ouder dan de bewaartermijn verwijderen. Geeft het aantal terug."""
    days = RETENTION_DAYS if days is None else days
    if days <= 0 or not folder.exists():
        return 0
    limit, n = time.time() - days * 86400, 0
    for f in folder.iterdir():
        try:
            if f.is_file() and f.stat().st_mtime < limit:
                f.unlink()
                n += 1
        except OSError:
            pass
    return n


def status():
    try:
        _fernet()
        return {"on": True, "key_store": _STORE, "algorithm": "Fernet (AES-128-CBC + HMAC-SHA256)"}
    except Exception as e:
        return {"on": False, "key_store": None, "error": type(e).__name__}
