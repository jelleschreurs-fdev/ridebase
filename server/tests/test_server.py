"""Tests zonder netwerk: een eigen RSA-sleutel speelt Auth0, SQLite in het geheugen speelt MySQL."""
import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, update
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from ridebase_server import audit
from ridebase_server.auth import TokenVerifier
from ridebase_server.config import ConfigError, Settings
from ridebase_server.main import create_app
from ridebase_server.models import AuditEvent, Base
from ridebase_server.repo import UserData

ISS, AUD = "https://ridebase-test.eu.auth0.com/", "https://api.ridebase.test"
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class FakeJwks:
    def get_signing_key_from_jwt(self, token):
        return SimpleNamespace(key=KEY.public_key())


def token(sub="auth0|alice", key=KEY, alg="RS256", **over):
    now = int(time.time())
    claims = {"sub": sub, "iss": ISS, "aud": AUD, "iat": now, "exp": now + 600} | over
    return jwt.encode(claims, key, algorithm=alg)


def hdr(t):
    return {"Authorization": f"Bearer {t}"}


@pytest.fixture
def env():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    settings = Settings("sqlite://", "ridebase-test.eu.auth0.com", AUD, ("https://app.ridebase.test",), True)
    app = create_app(settings, TokenVerifier(ISS, AUD, FakeJwks()), engine)
    return TestClient(app), engine


def test_health_is_public_and_has_security_headers(env):
    c, _ = env
    r = c.get("/health")
    assert r.status_code == 200 and r.json()["ok"]
    for h in ("Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options", "Strict-Transport-Security"):
        assert h in r.headers
    assert c.get("/docs").status_code == 404  # geen API-documentatie in productie


@pytest.mark.parametrize("bad", [
    None,
    "Basic abc",
    "Bearer " + token(key=OTHER_KEY),                 # verkeerde handtekening
    "Bearer " + token(aud="https://andere.api"),       # verkeerde audience
    "Bearer " + token(iss="https://evil.auth0.com/"),  # verkeerde issuer
    "Bearer " + token(exp=int(time.time()) - 120),     # verlopen
    "Bearer " + token(alg="HS256", key="geheim"),      # algoritme-verwarring
])
def test_rejects_bad_tokens(env, bad):
    c, engine = env
    r = c.get("/api/me", headers={"Authorization": bad} if bad else {})
    assert r.status_code == 401
    with Session(engine) as s:
        assert s.query(AuditEvent).filter_by(action="account_created").count() == 0


def test_rejects_unsigned_token(env):
    c, _ = env
    unsigned = jwt.encode({"sub": "x", "iss": ISS, "aud": AUD, "iat": 1, "exp": 9999999999}, None, algorithm="none")
    assert c.get("/api/me", headers=hdr(unsigned)).status_code == 401


def test_users_cannot_see_or_touch_each_others_data(env):
    c, _ = env
    a, b = hdr(token("auth0|alice")), hdr(token("google-oauth2|bob"))
    r = c.post("/api/bikes", json={"name": "Ceepo", "type": "tt", "km": 1200}, headers=a)
    assert r.status_code == 201
    bike_id = r.json()["id"]
    assert c.get("/api/bikes", headers=b).json() == []
    assert c.delete(f"/api/bikes/{bike_id}", headers=b).status_code == 404
    assert [x["name"] for x in c.get("/api/bikes", headers=a).json()] == ["Ceepo"]
    assert c.get("/api/me/export", headers=b).json()["bikes"] == []


def test_validation(env):
    c, _ = env
    a = hdr(token())
    assert c.post("/api/bikes", json={"name": "x", "type": "raket"}, headers=a).status_code == 422
    assert c.post("/api/bikes", json={"name": "", "type": "road"}, headers=a).status_code == 422
    assert c.post("/api/bikes", json={"name": "x" * 61}, headers=a).status_code == 422
    assert c.post("/api/bikes", json={"name": "x", "km": -1}, headers=a).status_code == 422


def test_body_limit(env):
    c, _ = env
    r = c.post("/api/bikes", content=b"{}", headers=hdr(token()) | {"Content-Length": str(2 * 1024 * 1024)})
    assert r.status_code == 413


def test_export_and_delete_account(env):
    c, engine = env
    a = hdr(token())
    c.post("/api/bikes", json={"name": "Racefiets"}, headers=a)
    exp = c.get("/api/me/export", headers=a).json()
    assert exp["bikes"][0]["name"] == "Racefiets" and "auth0_sub" not in str(exp)
    assert c.delete("/api/me", headers=a).status_code == 204
    # na het wissen bestaat alleen een nieuw, leeg account
    assert c.get("/api/bikes", headers=a).json() == []
    with Session(engine) as s:
        actions = [e.action for e in s.query(AuditEvent).order_by(AuditEvent.id)]
        assert "account_deleted" in actions and audit.verify(s) is None


def test_audit_chain_detects_tampering(env):
    c, engine = env
    c.post("/api/bikes", json={"name": "A"}, headers=hdr(token()))
    c.get("/api/me", headers={"Authorization": "Bearer kapot"})
    with Session(engine) as s:
        assert audit.verify(s) is None
        first = s.query(AuditEvent).order_by(AuditEvent.id).first().id
        s.execute(update(AuditEvent).where(AuditEvent.id == first).values(result="denied"))
        s.commit()
        assert audit.verify(s) == first


def test_cors_only_for_configured_origin(env):
    c, _ = env
    pre = {"Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"}
    ok = c.options("/api/bikes", headers={"Origin": "https://app.ridebase.test"} | pre)
    bad = c.options("/api/bikes", headers={"Origin": "https://evil.example"} | pre)
    assert ok.headers.get("access-control-allow-origin") == "https://app.ridebase.test"
    assert "access-control-allow-origin" not in bad.headers


def test_userdata_refuses_missing_user():
    with pytest.raises(ValueError):
        UserData(None, None)
    with pytest.raises(ValueError):
        UserData(None, 0)


def test_settings_from_env():
    with pytest.raises(ConfigError):
        Settings.from_env({})
    with pytest.raises(ConfigError):
        Settings.from_env({"DATABASE_URL": "x", "AUTH0_DOMAIN": "d", "AUTH0_AUDIENCE": "a",
                           "RIDEBASE_ORIGINS": "http://onveilig.test"})
    s = Settings.from_env({"DATABASE_URL": "x", "AUTH0_DOMAIN": "https://t.eu.auth0.com/", "AUTH0_AUDIENCE": "a",
                           "RIDEBASE_ENV": "development", "RIDEBASE_ORIGINS": "http://localhost:5173"})
    assert s.issuer == "https://t.eu.auth0.com/" and not s.production
