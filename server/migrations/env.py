"""Alembic: schema-migraties. URL uit DATABASE_URL, zodat geen wachtwoord in een bestand van de repo staat."""
import os

from alembic import context
from sqlalchemy import create_engine

from ridebase_server.models import Base

url = os.environ.get("DATABASE_URL")
if not url:
    raise SystemExit("DATABASE_URL ontbreekt.")

if context.is_offline_mode():
    context.configure(url=url, target_metadata=Base.metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    with create_engine(url).connect() as conn:
        context.configure(connection=conn, target_metadata=Base.metadata, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()
