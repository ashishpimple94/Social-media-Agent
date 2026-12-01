"""Add scheduled_posts table and missing job columns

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
    conn = op.get_bind()

    # Add missing columns to jobs using IF NOT EXISTS (safe to run multiple times)
    missing_job_cols = [
        "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS campaign_metadata JSONB",
        "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS enhanced_prompt TEXT",
        "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE",
        "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS finished_at TIMESTAMP WITH TIME ZONE",
    ]
    for stmt in missing_job_cols:
        try:
            conn.execute(sa.text(stmt))
        except Exception:
            pass

    # Create scheduled_posts table only if it doesn't exist
    conn.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS scheduled_posts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID REFERENCES users(id) ON DELETE SET NULL,
            job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
            image_url VARCHAR(500),
            platforms JSONB NOT NULL DEFAULT '["instagram","linkedin","facebook"]',
            caption TEXT NOT NULL DEFAULT '',
            hashtags TEXT,
            scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
            published_at TIMESTAMP WITH TIME ZONE,
            platform_post_ids JSONB NOT NULL DEFAULT '{}',
            error_message TEXT,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
        )
    """))

    # Create indexes if they don't exist
    for idx_sql in [
        "CREATE INDEX IF NOT EXISTS ix_scheduled_posts_user_id ON scheduled_posts(user_id)",
        "CREATE INDEX IF NOT EXISTS ix_scheduled_posts_job_id ON scheduled_posts(job_id)",
        "CREATE INDEX IF NOT EXISTS ix_scheduled_posts_scheduled_at ON scheduled_posts(scheduled_at)",
        "CREATE INDEX IF NOT EXISTS ix_scheduled_posts_status ON scheduled_posts(status)",
    ]:
        try:
            conn.execute(sa.text(idx_sql))
        except Exception:
            pass


def downgrade() -> None:
    op.drop_table("scheduled_posts")
