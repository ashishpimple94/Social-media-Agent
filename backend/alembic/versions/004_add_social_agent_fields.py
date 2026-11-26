"""Add social media agent fields to jobs table

Revision ID: 004_add_social_agent_fields
Revises: 003_add_users_table
Create Date: 2026-11-22 20:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "004_add_social_agent_fields"
down_revision: Union[str, None] = "003_add_users_table"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("jobs") as batch_op:
        batch_op.add_column(
            sa.Column(
                "channels",
                sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
                server_default='["instagram", "linkedin", "facebook"]',
                nullable=False,
            )
        )
        batch_op.add_column(sa.Column("caption", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("hashtags", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True))
        batch_op.add_column(sa.Column("social_format", sa.String(length=50), server_default="square", nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("jobs") as batch_op:
        batch_op.drop_column("social_format")
        batch_op.drop_column("scheduled_at")
        batch_op.drop_column("hashtags")
        batch_op.drop_column("caption")
        batch_op.drop_column("channels")
