"""Persist account-scoped brand identity."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "007_workspace_brand_profile"
down_revision = "006_add_brand_knowledge"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "brand_profile" not in columns:
        op.add_column("users", sa.Column("brand_profile", sa.JSON().with_variant(JSONB, "postgresql"), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "brand_profile")
