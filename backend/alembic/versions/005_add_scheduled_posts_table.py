"""Add scheduled_posts table and campaign_metadata column to jobs

Revision ID: 005_add_scheduled_posts_table
Revises: 004_add_social_agent_fields
Create Date: 2026-12-01 18:00:00.000000
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "005_add_scheduled_posts_table"
down_revision: Union[str, None] = "004_add_social_agent_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- Add missing columns to jobs table ---
    with op.batch_alter_table("jobs") as batch_op:
        # campaign_metadata (added after the initial social agent migration)
        try:
            batch_op.add_column(
                sa.Column(
                    "campaign_metadata",
                    sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
                    nullable=True,
                )
            )
        except Exception:
            pass  # column may already exist

        try:
            batch_op.add_column(sa.Column("enhanced_prompt", sa.Text(), nullable=True))
        except Exception:
            pass

        try:
            batch_op.add_column(sa.Column("started_at", sa.DateTime(timezone=True), nullable=True))
        except Exception:
            pass

        try:
            batch_op.add_column(sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True))
        except Exception:
            pass

    # --- Create scheduled_posts table ---
    op.create_table(
        "scheduled_posts",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True),
        sa.Column("job_id", sa.Uuid(as_uuid=True), sa.ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True, index=True),
        sa.Column("image_url", sa.String(500), nullable=True),
        sa.Column(
            "platforms",
            sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
            nullable=False,
            server_default='["instagram","linkedin","facebook"]',
        ),
        sa.Column("caption", sa.Text(), nullable=False, server_default=""),
        sa.Column("hashtags", sa.Text(), nullable=True),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="scheduled", index=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "platform_post_ids",
            sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql"),
            nullable=False,
            server_default="{}",
        ),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )


def downgrade() -> None:
    op.drop_table("scheduled_posts")
