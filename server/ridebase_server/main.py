"""API van de online-modus. Start: `uvicorn ridebase_server.main:app` (leest de instellingen uit de omgeving)."""
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from . import __version__, audit
from .auth import AuthError, TokenVerifier
from .config import Settings
from .repo import UserData, user_for_sub

SECURITY_HEADERS = {
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
    "Cross-Origin-Resource-Policy": "same-site",
}


class BikeIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    type: Literal["road", "aero", "tt", "gravel", "mtb"] = "road"
    km: float = Field(default=0, ge=0, le=1_000_000)


def create_app(settings: Settings, verifier: TokenVerifier | None = None, engine=None) -> FastAPI:
    engine = engine or create_engine(settings.database_url, pool_pre_ping=True, pool_recycle=1800)
    make_session = sessionmaker(engine, expire_on_commit=False)
    verifier = verifier or TokenVerifier(settings.issuer, settings.auth0_audience)
    app = FastAPI(title="Ridebase", version=__version__,
                  docs_url=None if settings.production else "/docs", redoc_url=None, openapi_url=None
                  if settings.production else "/openapi.json")

    @app.middleware("http")
    async def guard(request: Request, call_next):
        if int(request.headers.get("content-length") or 0) > settings.max_body:
            return JSONResponse({"detail": "Verzoek te groot."}, status_code=413)
        try:
            resp = await call_next(request)
        except Exception:  # noqa: BLE001 - bewust: nooit interne details naar buiten
            resp = JSONResponse({"detail": "Interne fout."}, status_code=500)
        for k, v in SECURITY_HEADERS.items():
            resp.headers.setdefault(k, v)
        if settings.production:
            resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return resp

    if settings.origins:
        app.add_middleware(CORSMiddleware, allow_origins=list(settings.origins), allow_credentials=False,
                           allow_methods=["GET", "POST", "DELETE"], allow_headers=["Authorization", "Content-Type"],
                           max_age=600)

    def db():
        with make_session() as s:
            try:
                yield s
                s.commit()
            except Exception:
                s.rollback()
                raise

    def current_user_id(request: Request, s: Session = Depends(db)) -> int:
        scheme, _, token = request.headers.get("authorization", "").partition(" ")
        if scheme.lower() != "bearer" or not token:
            raise HTTPException(401, "Niet ingelogd.", headers={"WWW-Authenticate": "Bearer"})
        try:
            claims = verifier.verify(token)
        except AuthError:
            with make_session() as log:  # aparte sessie: de weigering blijft gelogd
                audit.record(log, "auth", None, "denied")
                log.commit()
            raise HTTPException(401, "Niet ingelogd.", headers={"WWW-Authenticate": "Bearer"}) from None
        user, new = user_for_sub(s, claims["sub"])
        if new:
            audit.record(s, "account_created", user.id)
        return user.id

    def data(user_id: int = Depends(current_user_id), s: Session = Depends(db)) -> UserData:
        return UserData(s, user_id)

    @app.get("/health")
    def health():
        return {"ok": True, "version": __version__}

    @app.get("/api/me")
    def me(d: UserData = Depends(data)):
        return d.export()["account"]

    @app.get("/api/me/export")
    def export(d: UserData = Depends(data)):
        audit.record(d.s, "export", d.user_id)
        return d.export()

    @app.delete("/api/me", status_code=204)
    def delete_me(d: UserData = Depends(data)):
        uid = d.user_id
        d.delete_account()
        audit.record(d.s, "account_deleted", uid)

    @app.get("/api/bikes")
    def list_bikes(d: UserData = Depends(data)):
        return [{"id": b.id, "name": b.name, "type": b.type, "km": b.km} for b in d.bikes()]

    @app.post("/api/bikes", status_code=201)
    def add_bike(body: BikeIn, d: UserData = Depends(data)):
        b = d.add_bike(body.name.strip(), body.type, body.km)
        audit.record(d.s, "bike_added", d.user_id)
        return {"id": b.id, "name": b.name, "type": b.type, "km": b.km}

    @app.delete("/api/bikes/{bike_id}", status_code=204)
    def delete_bike(bike_id: int, d: UserData = Depends(data)):
        if not d.delete_bike(bike_id):
            raise HTTPException(404, "Niet gevonden.")  # ook voor de fiets van een ander: geen bestaan verraden
        audit.record(d.s, "bike_deleted", d.user_id)

    return app


def __getattr__(name):  # `uvicorn ridebase_server.main:app` bouwt de app pas bij het starten
    if name == "app":
        return create_app(Settings.from_env())
    raise AttributeError(name)
