"""De enige weg naar gebruikersdata. Elke query filtert op user_id; routes krijgen nooit een kale sessie.
MySQL heeft geen row-level security, dus deze laag is de isolatie tussen gebruikers (ADR 0009, punt 5)."""
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .models import Bike, User


class UserData:
    def __init__(self, session: Session, user_id: int):
        if not isinstance(user_id, int) or user_id <= 0:
            raise ValueError("UserData vraagt een geldige user_id.")
        self.s = session
        self.user_id = user_id

    # ---------- fietsen ----------
    def bikes(self) -> list[Bike]:
        return list(self.s.scalars(select(Bike).where(Bike.user_id == self.user_id).order_by(Bike.id)))

    def bike(self, bike_id: int) -> Bike | None:
        return self.s.scalar(select(Bike).where(Bike.id == bike_id, Bike.user_id == self.user_id))

    def add_bike(self, name: str, type_: str, km: float) -> Bike:
        b = Bike(user_id=self.user_id, name=name, type=type_, km=km)
        self.s.add(b)
        self.s.flush()
        return b

    def delete_bike(self, bike_id: int) -> bool:
        res = self.s.execute(delete(Bike).where(Bike.id == bike_id, Bike.user_id == self.user_id))
        return res.rowcount > 0

    # ---------- AVG: inzage en wissen ----------
    def export(self) -> dict:
        user = self.s.get(User, self.user_id)
        return {
            "account": {"id": user.id, "created_at": user.created_at.isoformat()},
            "bikes": [{"id": b.id, "name": b.name, "type": b.type, "km": b.km} for b in self.bikes()],
        }

    def delete_account(self) -> None:
        # expliciet per tabel, zodat het ook werkt waar de database geen cascade afdwingt (SQLite in tests)
        self.s.execute(delete(Bike).where(Bike.user_id == self.user_id))
        self.s.execute(delete(User).where(User.id == self.user_id))


def user_for_sub(session: Session, sub: str) -> tuple[User, bool]:
    """Zoekt de gebruiker bij een Auth0-id of maakt hem aan. Geeft (gebruiker, nieuw) terug."""
    user = session.scalar(select(User).where(User.auth0_sub == sub))
    if user:
        return user, False
    user = User(auth0_sub=sub)
    session.add(user)
    session.flush()
    return user, True
