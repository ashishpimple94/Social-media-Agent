"""Add account-owned brand knowledge sources."""

import sqlalchemy as sa
from alembic import op

revision = "006_add_brand_knowledge"
down_revision = "005_add_scheduled_posts_table"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    for name in ("brand_guide", "product_faq"):
        if name not in columns:
            op.add_column("users", sa.Column(name, sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "product_faq")
    op.drop_column("users", "brand_guide")
