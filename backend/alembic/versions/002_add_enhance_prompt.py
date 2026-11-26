"""Add enhance_prompt and enhanced_prompt

Revision ID: 002_add_enhance_prompt
Revises: 001_initial_jobs
Create Date: 2026-10-06 23:10:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "002_add_enhance_prompt"
down_revision: Union[str, None] = "001_initial_jobs"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("jobs", sa.Column("enhance_prompt", sa.Boolean(), server_default="false", nullable=False))
    op.add_column("jobs", sa.Column("enhanced_prompt", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("jobs", "enhanced_prompt")
    op.drop_column("jobs", "enhance_prompt")
