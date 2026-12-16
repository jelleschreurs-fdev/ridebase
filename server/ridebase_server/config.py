"""Instellingen uit de omgeving (.env bij lokaal werk, geheimen van de hoster online). Nooit in de repo."""
import os
from dataclasses import dataclass, field


class ConfigError(RuntimeError):
    pass


@dataclass(frozen=True)
class Settings:
    database_url: str
    auth0_domain: str
    auth0_audience: str
    origins: tuple = field(default_factory=tuple)
    production: bool = True
    max_body: int = 1024 * 1024  # 1 MB: de API krijgt alleen kleine JSON-verzoeken

    @property
    def issuer(self) -> str:
        return f"https://{self.auth0_domain}/"

    @classmethod
    def from_env(cls, env=None) -> "Settings":
        env = os.environ if env is None else env
        missing = [k for k in ("DATABASE_URL", "AUTH0_DOMAIN", "AUTH0_AUDIENCE") if not env.get(k)]
        if missing:
            raise ConfigError("Ontbrekende instellingen: " + ", ".join(missing))
        domain = env["AUTH0_DOMAIN"].strip().removeprefix("https://").rstrip("/")
        origins = tuple(o.strip().rstrip("/") for o in env.get("RIDEBASE_ORIGINS", "").split(",") if o.strip())
        production = env.get("RIDEBASE_ENV", "production") != "development"
        if production and any(not o.startswith("https://") for o in origins):
            raise ConfigError("In productie zijn alleen https-origins toegestaan (RIDEBASE_ORIGINS).")
        return cls(env["DATABASE_URL"], domain, env["AUTH0_AUDIENCE"], origins, production)
