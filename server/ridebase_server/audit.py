"""Auditlog in de database, met een hashketen zodat gewijzigde of verwijderde regels opvallen.
Auth0 bewaart logs in de gratis versie maar 1 dag; dit logboek is het spoor dat blijft (ADR 0009, punt 6)."""
import hashlib

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import AuditEvent, now

GENESIS = "0" * 64


def _digest(prev, ts, user_id, action, result) -> str:
    raw = f"{prev}|{ts.isoformat()}|{user_id}|{action}|{result}"
    return hashlib.sha256(raw.encode()).hexdigest()


def record(session: Session, action: str, user_id: int | None = None, result: str = "ok") -> None:
    # FOR UPDATE: twee gelijktijdige schrijvers mogen niet op dezelfde vorige regel verder bouwen (MySQL/InnoDB)
    last = session.scalar(select(AuditEvent).order_by(AuditEvent.id.desc()).limit(1).with_for_update())
    prev = last.hash if last else GENESIS
    ts = now().replace(microsecond=0)
    session.add(AuditEvent(ts=ts, user_id=user_id, action=action, result=result, prev_hash=prev,
                           hash=_digest(prev, ts, user_id, action, result)))


def verify(session: Session) -> int | None:
    """Geeft de id van de eerste regel die niet klopt, of None als de keten heel is."""
    prev = GENESIS
    for ev in session.scalars(select(AuditEvent).order_by(AuditEvent.id)):
        ts = ev.ts if ev.ts.tzinfo else ev.ts.replace(tzinfo=now().tzinfo)  # SQLite geeft tijden zonder zone terug
        if ev.prev_hash != prev or ev.hash != _digest(prev, ts, ev.user_id, ev.action, ev.result):
            return ev.id
        prev = ev.hash
    return None
