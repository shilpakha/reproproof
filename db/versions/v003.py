from pathlib import Path
from alembic import op

revision = "rp003"
down_revision = "rp002"


def upgrade():
    sql = Path(__file__).with_suffix(".sql").read_text()
    op.get_bind().exec_driver_sql(sql, execution_options={"no_parameters": True})


def downgrade():
    raise RuntimeError("Forward-only migration. Restore an approved snapshot to roll back.")
