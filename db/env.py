import os
from alembic import context
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool

url = make_url(os.environ["DATABASE_URL"])
if url.get_backend_name() != "postgresql":
    raise ValueError("PostgreSQL required")
engine = create_engine(url.set(drivername="postgresql+psycopg"), poolclass=NullPool)
with engine.begin() as conn:
    conn.exec_driver_sql("SET LOCAL search_path = pg_catalog, public")
    context.configure(connection=conn, version_table_schema="public",
                      version_table="reproproof_version")
    context.run_migrations()
